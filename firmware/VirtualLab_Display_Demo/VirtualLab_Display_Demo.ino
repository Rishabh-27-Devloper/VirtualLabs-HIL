/*
 * ==============================================================================
 * VirtualLab-HIL — Standalone 2.4" Parallel Touch TFT Demo & Control Sketch
 * ==============================================================================
 * Hardware:    2.4" Arduino TFT LCD Shield (240x320, ILI9341 / SPFD5408)
 *              with 8-bit Parallel Interface + 4-Wire Resistive Touchscreen
 * Micro:       ESP32-WROOM-32 / NodeMCU-32S / ESP32 DevKit v1
 *
 * PURPOSE:
 *   Standalone test & demo script to immediately verify your 2.4" parallel LCD
 *   and resistive touchscreen controls before running full Wi-Fi/HIL firmware:
 *   - NO Wi-Fi connection required
 *   - NO WebSocket server or breadboard sensors required
 *   - Full touch navigation, swipe gestures, Scope HOLD, and 3-point Calibration
 *
 * ==============================================================================
 * SAFE HARDWARE WIRING GUIDE (ESP32 DevKit v1 -> 2.4" TFT LCD Shield):
 * ==============================================================================
 *   Shield Pin      ESP32 Pin       Function / Safety Note
 *   ----------------------------------------------------------------------------
 *   5V              VIN (5V)        Backlight + Shield power
 *   GND             GND             Common Ground
 *   3V3             3.3V            Powers LCD / 74HC245 / Backlight if <2.8V unloaded
 *   LCD_RD  (J3)    GPIO 2 (or 3.3V) Chip ID read (or tied HIGH)
 *   LCD_RST (J3)    GPIO 4          Hardware Reset (or tie to ESP32 EN)
 *   LCD_CS  (J3)    GPIO 33         Chip Select + Touch YP (ADC1_CH5, Wi-Fi safe)
 *   LCD_RS  (J3)    GPIO 32         Data/Command + Touch XM (ADC1_CH4, Wi-Fi safe)
 *   LCD_WR  (J3)    GPIO 15         Write Strobe (Held HIGH to lock bus during touch)
 *   LCD_D0  (J1)    GPIO 14         Parallel Data Bus Bit 0 (+ Touch XP)
 *   LCD_D1  (J1)    GPIO 27         Parallel Data Bus Bit 1 (+ Touch YM)
 *   LCD_D2  (J2)    GPIO 16         Parallel Data Bus Bit 2
 *   LCD_D3  (J2)    GPIO 17         Parallel Data Bus Bit 3
 *   LCD_D4  (J2)    GPIO 18         Parallel Data Bus Bit 4
 *   LCD_D5  (J2)    GPIO 19         Parallel Data Bus Bit 5
 *   LCD_D6  (J2)    GPIO 21         Parallel Data Bus Bit 6
 *   LCD_D7  (J2)    GPIO 22         Parallel Data Bus Bit 7
 *   ----------------------------------------------------------------------------
 *   microSD (J1)    UNCONNECTED     Leave SD_CS/DI/DO/SCK disconnected
 *   BOOT Button     GPIO 0          Optional backup hardware page switcher
 * ==============================================================================
 *
 * TOUCHSCREEN CONTROLS:
 *   1. Tap Bottom Tabs [IN], [SCOPE], [OUT], [SET] to jump straight to any page.
 *   2. Swipe Left -> Next Screen | Swipe Right -> Previous Screen.
 *   3. On [SCOPE]: Tap strictly inside the graph box to toggle HOLD / LIVE.
 *   4. On [SET]:   Tap [LIGHT MODE / DARK MODE] or [PORTRAIT / LANDSCAPE].
 *   5. Theme & Orientation persist to NVS Flash (shared with VirtualLab_ESP32).
 * ==============================================================================
 */

// Set to 0 = Auto-detect (requires LCD_RD -> GPIO 2)
// Set to 1 = Force ILI9341 / ST7789 (0x2A/0x2B/0x2C)
// Set to 2 = Force SPFD5408 / ILI9325 (if screen stays solid white on mode 0/1!)
#define TFT_FORCE_FAMILY 0

#include <Preferences.h>
#include "DisplayOS.h"

// ─── Parallel TFT & Touch Pin Configuration ───────────────────────────────────
#define TFT_CS    33  // ADC1_CH5 (Shared with Touch YP)
#define TFT_RS    32  // ADC1_CH4 (Shared with Touch XM)
#define TFT_WR    15  // Write Strobe (Idle HIGH locks bus while CS scans touch)
#define TFT_RST    4
#define TFT_RD    -1  // -1 if tied to 3.3V; set to 2 and wire LCD_RD -> GPIO 2 for chip ID read!

#define TFT_D0    14  // Shared with Touch XP
#define TFT_D1    27  // Shared with Touch YM
#define TFT_D2    16
#define TFT_D3    17
#define TFT_D4    18
#define TFT_D5    19
#define TFT_D6    21
#define TFT_D7    22

#define TFT_ORIENTATION    1  // 0 = Portrait (240x320), 1 = Landscape (320x240) [DEFAULT]
#define PIN_BUTTON_NAV     0  // Onboard ESP32 BOOT button (backup switcher)
#define DEBUG_TOUCH_SERIAL 1  // 1 = Print raw touch & screen events to Serial Monitor

DisplayOS display(
  TFT_CS, TFT_RS, TFT_WR, TFT_RST,
  TFT_D0, TFT_D1, TFT_D2, TFT_D3, TFT_D4, TFT_D5, TFT_D6, TFT_D7,
  TFT_RD,
  TFT_D0, TFT_RS, TFT_CS, TFT_D1 // Touch: XP(D0), XM(RS=32), YP(CS=33), YM(D1)
);

Preferences prefs;

// ─── Backup Single-Click Navigation Button (GPIO 0) ───────────────────────────
int btnLastState = HIGH;
bool buttonIsPressed = false;
unsigned long lastDebounceTime = 0;
const unsigned long DEBOUNCE_DELAY_MS = 40;

void handleNavButton() {
  int reading = digitalRead(PIN_BUTTON_NAV);
  if (reading != btnLastState) {
    lastDebounceTime = millis();
    btnLastState = reading;
  }
  if ((millis() - lastDebounceTime) > DEBOUNCE_DELAY_MS) {
    if (reading == LOW && !buttonIsPressed) {
      buttonIsPressed = true;
      display.nextScreen();
      Serial.printf("[BUTTON] Switched to Screen %d/4\n", display.getScreen() + 1);
    } else if (reading == HIGH && buttonIsPressed) {
      buttonIsPressed = false;
    }
  }
}

// ─── Synthetic Signal Generators (4 ADC1 + 2 Digital + 2 DAC + 2 PWM) ──────────
float aChannels[4]  = { 1.65f, 3.30f, 0.00f, 1.50f };
int   dChannels[2]  = { 0, 1 };
float dacValues[2]  = { 1.65f, 2.10f };
int   pwmValues[4]  = { 75, 45, 0, 0 };
int   dOutValues[3] = { 0, 0, 0 };

unsigned long lastScopeSampleMicros = 0;
const unsigned long SCOPE_SAMPLE_INTERVAL_US = 5000; // 200 Hz sampling

unsigned long lastTouchPollMillis = 0;
const unsigned long TOUCH_POLL_INTERVAL_MS = 20;   // 50 Hz touch polling

unsigned long lastTickMillis = 0;
const unsigned long TICK_INTERVAL_MS = 50;         // 20 FPS UI refresh

int lastLoggedScreen = -1;

// ==============================================================================
// SETUP
// ==============================================================================
void setup() {
  Serial.begin(115200);
  delay(400);

  Serial.println();
  Serial.println(F("======================================================"));
  Serial.println(F("  VirtualLab-HIL — 2.4\" Parallel Touch Screen Demo   "));
  Serial.println(F("======================================================"));

  pinMode(PIN_BUTTON_NAV, INPUT_PULLUP);

  // Load saved Touch Calibration & Theme/Orientation from NVS Flash
  prefs.begin("hil_cfg", false);
  if (!prefs.getBool("v24_init3", false)) {
    prefs.putBool("v24_init3", true);
    prefs.putInt("rotation", TFT_ORIENTATION);
    prefs.putBool("invert", true);
    prefs.putBool("ts_cal_ok", false);
  }
  bool savedDark = prefs.getBool("theme_dark", true);
  int savedRot   = prefs.getInt("rotation", TFT_ORIENTATION);
  bool savedInv  = prefs.getBool("invert", true);
  bool hasCalib  = prefs.getBool("ts_cal_ok", false);
  if (hasCalib) {
    TouchCalibration cal;
    cal.minA   = prefs.getInt("ts_minA", 500);
    cal.maxA   = prefs.getInt("ts_maxA", 3550);
    cal.minB   = prefs.getInt("ts_minB", 500);
    cal.maxB   = prefs.getInt("ts_maxB", 3550);
    cal.swapXY = prefs.getBool("ts_swap", false);
    cal.invX   = prefs.getBool("ts_invX", true);
    cal.invY   = prefs.getBool("ts_invY", false);
    display.getTouch()->setCalibration(cal);
    Serial.printf("[TOUCH] Loaded Flash Calibration: A[%d..%d] B[%d..%d] swap=%d invX=%d invY=%d\n",
                  cal.minA, cal.maxA, cal.minB, cal.maxB, cal.swapXY, cal.invX, cal.invY);
  }
  prefs.end();

  display.applyTheme(savedDark);
  display.begin(savedRot);
  display.setDisplayInversion(savedInv);
  lastLoggedScreen = display.getScreen();

  // Auto-detect which D0..D7 pins share the 4-wire resistive touch plates with RS & CS
  const int busDataPins[8] = { TFT_D0, TFT_D1, TFT_D2, TFT_D3, TFT_D4, TFT_D5, TFT_D6, TFT_D7 };
  if (display.getTouch()->autoDetectTouchPins(busDataPins) && !hasCalib) {
    display.startTouchCalibration();
  }

  Serial.println(F("[OK] Parallel DisplayOS + Touch Ready!"));
  Serial.println(F("  - Tap tabs [IN] [SCOPE] [OUT] [SET] at bottom"));
  Serial.println(F("  - Swipe Left -> Next Screen | Swipe Right -> Prev Screen"));
  Serial.println(F("  - On [SCOPE], tap inside graph box to toggle HOLD / LIVE"));
  Serial.println(F("  - On [SET], tap LIGHT/DARK or PORTRAIT/LANDSCAPE"));
}

// ==============================================================================
// LOOP
// ==============================================================================
void loop() {
  handleNavButton();

  unsigned long nowMillis = millis();
  unsigned long nowMicros = micros();
  float t = nowMillis / 1000.0f;

  // 1. Poll Resistive Touchscreen at 50 Hz (always restores TFT bus pins safely)
  if (nowMillis - lastTouchPollMillis >= TOUCH_POLL_INTERVAL_MS) {
    lastTouchPollMillis = nowMillis;
    display.pollTouch();

    if (display.getScreen() != lastLoggedScreen) {
      lastLoggedScreen = display.getScreen();
      Serial.printf("[SCREEN] Active Tab -> %d/4\n", lastLoggedScreen + 1);
    }

    if (display.consumeSettingsChanged()) {
      prefs.begin("hil_cfg", false);
      prefs.putBool("theme_dark", display.getThemeMode());
      prefs.putInt("rotation", display.isLandscape() ? 1 : 0);
      prefs.end();
      Serial.printf("[SETTINGS] Saved Theme=%s, Orientation=%s\n",
                    display.getThemeMode() ? "DARK" : "LIGHT",
                    display.isLandscape() ? "LANDSCAPE" : "PORTRAIT");
    }

    if (display.consumeCalibrationUpdated()) {
      TouchCalibration cal = display.getTouch()->getCalibration();
      prefs.begin("hil_cfg", false);
      prefs.putBool("ts_cal_ok", true);
      prefs.putInt("ts_minA", cal.minA);
      prefs.putInt("ts_maxA", cal.maxA);
      prefs.putInt("ts_minB", cal.minB);
      prefs.putInt("ts_maxB", cal.maxB);
      prefs.putBool("ts_swap", cal.swapXY);
      prefs.putBool("ts_invX", cal.invX);
      prefs.putBool("ts_invY", cal.invY);
      prefs.end();
      Serial.printf("[TOUCH] Saved New Calibration: A[%d..%d] B[%d..%d] swap=%d invX=%d invY=%d\n",
                    cal.minA, cal.maxA, cal.minB, cal.maxB, cal.swapXY, cal.invX, cal.invY);
    }

#if DEBUG_TOUCH_SERIAL
    // Optional non-intrusive debug print once per second if someone holds screen
    static unsigned long lastRawPrint = 0;
    if (!display.isCalibratingActive() && nowMillis - lastRawPrint > 150) {
      int rA = 0, rB = 0, rZ = 0;
      if (display.getTouch()->readRaw(rA, rB, rZ)) {
        lastRawPrint = nowMillis;
        int sx = 0, sy = 0;
        display.getTouch()->mapRawToScreen(rA, rB, display.isLandscape() ? 1 : 0,
                                           display.isLandscape() ? 320 : 240,
                                           display.isLandscape() ? 240 : 320, sx, sy);
        Serial.printf("[TOUCH RAW] A=%d B=%d Z=%d -> Screen(%d, %d)\n", rA, rB, rZ, sx, sy);
      }
    }
#endif
  }

  // 2. High-Speed Synthetic Waveform Feed (200 Hz)
  if (nowMicros - lastScopeSampleMicros >= SCOPE_SAMPLE_INTERVAL_US) {
    lastScopeSampleMicros = nowMicros;

    float sineScope = 1.65f + 1.45f * sinf(2.0f * PI * 10.0f * t);
    float sawScope  = 0.50f + 2.30f * fmodf(t * 5.0f, 1.0f);

    display.setActiveScopePins("DAC0 (25)", sineScope, "PWM0 (5)", sawScope);
    display.feedScopeSample(sineScope, sawScope);
  }

  // 3. Multi-Channel Synthetic Telemetry (A0-A3, D0-D1, DAC0-1, PWM0-1)
  aChannels[0] = 1.65f + 1.20f * sinf(2.0f * PI * 10.0f * t); // Active 10 Hz sine
  aChannels[1] = 3.30f;                                        // Constant 3.3V rail
  aChannels[2] = 0.00f;                                        // Constant 0.0V GND
  float tri = fmodf(t * 0.4f, 1.0f);
  if (tri > 0.5f) tri = 1.0f - tri;
  aChannels[3] = 0.4f + (tri * 2.0f * 2.5f);                   // Active triangle ramp

  dChannels[0] = ((int)t % 2 == 0) ? 1 : 0;
  dChannels[1] = ((int)(t * 0.5f) % 2 == 0) ? 1 : 0;

  dacValues[0] = 1.65f + 1.40f * sinf(2.0f * PI * 0.25f * t);
  dacValues[1] = 2.10f + 0.90f * cosf(2.0f * PI * 0.15f * t);

  pwmValues[0] = (int)(50.0f + 45.0f * sinf(t * 1.5f));
  pwmValues[1] = (int)(50.0f + 35.0f * cosf(t * 2.1f));

  display.feedInputDiagnostics(
    aChannels[0], aChannels[1], aChannels[2], aChannels[3],
    dChannels[0], dChannels[1]
  );

  // 4. DisplayOS Refresh (20 FPS)
  if (nowMillis - lastTickMillis >= TICK_INTERVAL_MS) {
    lastTickMillis = nowMillis;
    display.tick(
      true,                                // Wi-Fi simulated connected
      true,                                // WebSocket simulated LIVE
      -52,                                 // RSSI
      aChannels, dChannels, dacValues, pwmValues, dOutValues,
      "DEMO-2.4-TOUCH",
      "192.168.1.105",
      "virtuallabs-hil.onrender.com",
      443,
      false,
      "VirtualLab-Demo"
    );
  }
}
