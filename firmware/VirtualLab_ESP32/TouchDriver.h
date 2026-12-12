/*
 * ==============================================================================
 * VirtualLab-HIL — TouchDriver.h
 * Wi-Fi-Safe 4-Wire Resistive Touchscreen Engine for Parallel 2.4" TFT Shields
 *
 * Includes:
 *   - Hardware plate continuity check (eliminates phantom touches on floating pins)
 *   - Auto-discovery of which D0..D7 pins pair with RS (GPIO 32) and WR (GPIO 33)
 *   - Mandatory restoration of shared TFT bus pins after every scan
 * ==============================================================================
 */

#ifndef TOUCH_DRIVER_H
#define TOUCH_DRIVER_H

#include <Arduino.h>
#include "ParallelTFT.h"

struct TouchCalibration {
  int minA;
  int maxA;
  int minB;
  int maxB;
  bool swapXY;
  bool invX;
  bool invY;
};

struct TouchEvent {
  bool isPressed;
  bool justPressed;
  bool justTapped; // True on finger release ONLY if not consumed by a swipe
  int x;
  int y;
  int tapX;        // Touch-down X (stable coordinate for button/tab hit testing)
  int tapY;        // Touch-down Y
  int rawA;
  int rawB;
  int z;
  int swipeDir;    // -1 = swipe left, +1 = swipe right, 0 = none
};

class TouchDriver {
private:
  ParallelTFT* _tft;
  int _guardPin; // Bus-lock pin held HIGH during touch scan (TFT_WR when CS is shared, or TFT_CS)
  int _xpPin;    // Digital-capable shared pin (auto-detected, e.g. LCD_D0 or LCD_D6)
  int _xmPin;    // Bidirectional ADC1 shared pin (LCD_RS = GPIO 32)
  int _ypPin;    // Bidirectional ADC1 shared pin (LCD_CS or LCD_WR = GPIO 33)
  int _ymPin;    // Digital-capable shared pin (auto-detected, e.g. LCD_D1 or LCD_D7)

  bool _touchEnabled;
  TouchCalibration _cal;

  bool _wasPressed;
  unsigned long _lastTapMs;
  int _dragStartX;
  int _dragStartY;
  int _dragStartRawA;
  int _dragStartRawB;
  int _lastValidX;
  int _lastValidY;
  bool _swipeConsumed;

  int readMedianAdc(int pin) {
    int s[5];
    for (int i = 0; i < 5; i++) {
      s[i] = analogRead(pin);
      delayMicroseconds(12);
    }
    for (int i = 1; i < 5; i++) {
      int k = s[i];
      int j = i - 1;
      while (j >= 0 && s[j] > k) {
        s[j + 1] = s[j];
        j--;
      }
      s[j + 1] = k;
    }
    return s[2];
  }

  // Checks if driving `drivePin` HIGH vs LOW swings `adcPin` cleanly (proves plate connection)
  bool testPairConnection(int drivePin, int adcPin) {
    pinMode(_guardPin, OUTPUT);
    digitalWrite(_guardPin, HIGH);
    pinMode(adcPin, INPUT);

    pinMode(drivePin, OUTPUT);
    digitalWrite(drivePin, HIGH);
    delayMicroseconds(60);
    int vHi = readMedianAdc(adcPin);

    digitalWrite(drivePin, LOW);
    delayMicroseconds(60);
    int vLo = readMedianAdc(adcPin);

    return (vHi > 3300 && vLo < 600);
  }

public:
  TouchDriver(ParallelTFT* tft, int guardPin, int xpPin, int xmPin, int ypPin, int ymPin)
    : _tft(tft), _guardPin(guardPin), _xpPin(xpPin), _xmPin(xmPin), _ypPin(ypPin), _ymPin(ymPin) {
    _touchEnabled = true;
    // Tuned bounds & polarity for 2.4" ILI9341 CS/RS/D0/D1 shield across all 4 rotations
    _cal = { 500, 3550, 500, 3550, false, true, false };
    _wasPressed = false;
    _lastTapMs = 0;
    _dragStartX = 0;
    _dragStartY = 0;
    _dragStartRawA = 0;
    _dragStartRawB = 0;
    _lastValidX = 0;
    _lastValidY = 0;
    _swipeConsumed = false;
  }

  // Safely probes D0..D7 to discover which digital pins pair with XM (32) and YP (33).
  // Disables touch automatically if no valid resistive plate pair responds (zero phantom clicks!).
  bool autoDetectTouchPins(const int dataPins[8]) {
    int foundX = -1;
    int foundY = -1;

    // Put all other data pins in Hi-Z during probe
    for (int i = 0; i < 8; i++) pinMode(dataPins[i], INPUT);
    pinMode(_xmPin, INPUT);
    pinMode(_ypPin, INPUT);

    for (int i = 0; i < 8; i++) {
      if (testPairConnection(dataPins[i], _xmPin)) {
        foundX = dataPins[i];
      }
      pinMode(dataPins[i], INPUT);
    }

    for (int i = 0; i < 8; i++) {
      if (dataPins[i] == foundX) continue;
      if (testPairConnection(dataPins[i], _ypPin)) {
        foundY = dataPins[i];
      }
      pinMode(dataPins[i], INPUT);
    }

    if (_tft) _tft->restoreBusPins();

    if (foundX >= 0 && foundY >= 0) {
      _xpPin = foundX;
      _ymPin = foundY;
      _touchEnabled = true;
      Serial.printf("[TOUCH] Auto-detected pairs: XM(%d)<->XP(%d), YP(%d)<->YM(%d)\n",
                    _xmPin, _xpPin, _ypPin, _ymPin);
      return true;
    }

    _touchEnabled = false;
    Serial.printf("[TOUCH] WARNING: Touch pair not found on RS(%d)/WR(%d) (foundX=%d, foundY=%d). Touch disabled to prevent phantom taps.\n",
                  _xmPin, _ypPin, foundX, foundY);
    return false;
  }

  bool isEnabled() const { return _touchEnabled; }
  void setEnabled(bool en) { _touchEnabled = en; }

  void setCalibration(const TouchCalibration& cal) {
    _cal = cal;
  }

  TouchCalibration getCalibration() const {
    return _cal;
  }

  // Raw 12-bit ADC scan; always restores shared TFT bus pins before returning
  bool readRaw(int& outA, int& outB, int& outZ) {
    if (!_touchEnabled) return false;

    pinMode(_guardPin, OUTPUT);
    digitalWrite(_guardPin, HIGH);

    // 1. Pressure (Z) Check: XP = LOW, YM = HIGH, XM = ADC, YP = ADC
    pinMode(_xpPin, OUTPUT);
    digitalWrite(_xpPin, LOW);
    pinMode(_ymPin, OUTPUT);
    digitalWrite(_ymPin, HIGH);
    pinMode(_xmPin, INPUT);
    pinMode(_ypPin, INPUT);
    delayMicroseconds(50);

    int z1 = readMedianAdc(_xmPin);
    int z2 = readMedianAdc(_ypPin);
    int pressure = 4095 - (z2 - z1);

    // Real press pulls XM up (>180) and YP down (<3850) simultaneously
    if (pressure < 750 || z1 < 150 || z2 > 3850) {
      if (_tft) _tft->restoreBusPins();
      outZ = 0;
      return false;
    }

    // 2. Read Plate A (XP = HIGH, XM = LOW, YM = Hi-Z, YP = ADC)
    pinMode(_ymPin, INPUT);
    pinMode(_xpPin, OUTPUT);
    digitalWrite(_xpPin, HIGH);
    pinMode(_xmPin, OUTPUT);
    digitalWrite(_xmPin, LOW);
    pinMode(_ypPin, INPUT);
    delayMicroseconds(50);
    int rawA = readMedianAdc(_ypPin);

    // 3. Read Plate B (YP = HIGH, YM = LOW, XP = Hi-Z, XM = ADC)
    pinMode(_xpPin, INPUT);
    pinMode(_ypPin, OUTPUT);
    digitalWrite(_ypPin, HIGH);
    pinMode(_ymPin, OUTPUT);
    digitalWrite(_ymPin, LOW);
    pinMode(_xmPin, INPUT);
    delayMicroseconds(50);
    int rawB = readMedianAdc(_xmPin);

    // 4. Re-verify pressure to reject release bounce
    pinMode(_xpPin, OUTPUT);
    digitalWrite(_xpPin, LOW);
    pinMode(_ymPin, OUTPUT);
    digitalWrite(_ymPin, HIGH);
    pinMode(_xmPin, INPUT);
    pinMode(_ypPin, INPUT);
    delayMicroseconds(35);
    int zCheck1 = readMedianAdc(_xmPin);
    int zCheck2 = readMedianAdc(_ypPin);
    int pressure2 = 4095 - (zCheck2 - zCheck1);

    // CRITICAL: Immediately restore TFT bus pins to OUTPUT mode
    if (_tft) _tft->restoreBusPins();

    if (pressure2 < 750 || zCheck1 < 150 || zCheck2 > 3850 || rawA < 100 || rawB < 100) {
      outZ = 0;
      return false;
    }

    outA = rawA;
    outB = rawB;
    outZ = pressure2;
    return true;
  }

  // Maps raw ADC values to screen pixels in the active TFT rotation (0..3)
  void mapRawToScreen(int rawA, int rawB, int rotation, int scrW, int scrH, int& outX, int& outY) const {
    int aNorm = constrain(map(rawA, _cal.minA, _cal.maxA, 0, 1000), 0, 1000);
    int bNorm = constrain(map(rawB, _cal.minB, _cal.maxB, 0, 1000), 0, 1000);

    int natXNorm = _cal.swapXY ? bNorm : aNorm;
    int natYNorm = _cal.swapXY ? aNorm : bNorm;

    if (_cal.invX) natXNorm = 1000 - natXNorm;
    if (_cal.invY) natYNorm = 1000 - natYNorm;

    int xNorm = natXNorm;
    int yNorm = natYNorm;
    switch (rotation & 3) {
      case 0: // Portrait
        xNorm = natXNorm;
        yNorm = natYNorm;
        break;
      case 1: // Landscape
        xNorm = natYNorm;
        yNorm = 1000 - natXNorm;
        break;
      case 2: // Portrait Inverted
        xNorm = 1000 - natXNorm;
        yNorm = 1000 - natYNorm;
        break;
      case 3: // Landscape Inverted
        xNorm = 1000 - natYNorm;
        yNorm = natXNorm;
        break;
    }

    outX = (xNorm * scrW) / 1000;
    outY = (yNorm * scrH) / 1000;
  }

  TouchEvent poll(int rotation, int scrW, int scrH) {
    TouchEvent evt = { false, false, false, _lastValidX, _lastValidY, _dragStartX, _dragStartY, 0, 0, 0, 0 };
    if (!_touchEnabled) return evt;

    int rawA = 0, rawB = 0, rawZ = 0;
    bool pressed = readRaw(rawA, rawB, rawZ);

    if (pressed) {
      int px = 0, py = 0;
      mapRawToScreen(rawA, rawB, rotation, scrW, scrH, px, py);
      evt.isPressed = true;
      evt.x = px;
      evt.y = py;
      evt.rawA = rawA;
      evt.rawB = rawB;
      evt.z = rawZ;
      _lastValidX = px;
      _lastValidY = py;

      if (!_wasPressed) {
        _wasPressed = true;
        _dragStartX = px;
        _dragStartY = py;
        _dragStartRawA = rawA;
        _dragStartRawB = rawB;
        _swipeConsumed = false;
        evt.justPressed = true;
        evt.tapX = px;
        evt.tapY = py;
      } else if (!_swipeConsumed) {
        int dx = px - _dragStartX;
        int dy = abs(py - _dragStartY);
        if (abs(dx) >= 44 && dy < 65) {
          _swipeConsumed = true;
          evt.swipeDir = (dx < 0) ? -1 : 1;
        }
      }
    } else if (_wasPressed) {
      // Finger just released: fire justTapped unless consumed by a horizontal swipe
      unsigned long now = millis();
      if (!_swipeConsumed && (now - _lastTapMs > 160)) {
        evt.justTapped = true;
        evt.tapX = _dragStartX;
        evt.tapY = _dragStartY;
        evt.rawA = _dragStartRawA;
        evt.rawB = _dragStartRawB;
        _lastTapMs = now;
      }
      _wasPressed = false;
      _swipeConsumed = false;
    }

    return evt;
  }
};

#endif // TOUCH_DRIVER_H
