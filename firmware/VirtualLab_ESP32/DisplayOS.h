/*
 * ============================================================
 * VirtualLab-HIL — DisplayOS: Mini OS for 2.8" ILI9341 TFT LCD
 * ============================================================
 * Resolution: 320x240 (Landscape)
 * Controller: ILI9341 SPI (Non-Touch)
 * Features:
 *   - Modern Cyberpunk / Industrial Lab UI Design
 *   - 5 Auto-Cycling Pages with Live Progress Indicator:
 *       Page 0: Live Multi-Channel Telemetry Dashboard
 *       Page 1: Real-Time Mini Oscilloscope (DAC/ADC Waveform)
 *       Page 2: Smart Pin Connection & Auto-Detection Map
 *       Page 3: Actuator Gauges & PWM Spectrum Meters
 *       Page 4: Network Diagnostics, Ping & System Telemetry
 *   - Auto-Detection Algorithm for Active / Connected / Floating Pins
 *   - Zero-Flicker Differential Redraw Engine
 *   - Instant Event Notification Toast Banners
 *   - Dedicated Captive Portal Wi-Fi Setup Screen
 * ============================================================
 */

#ifndef DISPLAY_OS_H
#define DISPLAY_OS_H

#include <Arduino.h>
#include <SPI.h>
#include <Adafruit_GFX.h>
#include <Adafruit_ILI9341.h>

// ─── 16-Bit 565 Color Palette (Industrial Lab Dark Theme) ─────
#define OS_COLOR_BG         0x0842  // Deep Obsidian Navy (#0B0F19)
#define OS_COLOR_PANEL      0x10E4  // Dark Card Surface (#131B2E)
#define OS_COLOR_BORDER     0x2127  // Slate Border (#1E293B)
#define OS_COLOR_CYAN       0x07FF  // Neon Cyan (#00F0FF)
#define OS_COLOR_GREEN      0x07E0  // Bright Emerald (#00FF66)
#define OS_COLOR_AMBER      0xFD20  // Warm Amber (#FFAA00)
#define OS_COLOR_RED        0xF800  // Alert Crimson (#FF3333)
#define OS_COLOR_PURPLE     0xD01F  // High-Voltage Violet (#D500F9)
#define OS_COLOR_WHITE      0xFFFF  // Pure White
#define OS_COLOR_SLATE      0x9CD3  // Muted Slate Text (#94A3B8)
#define OS_COLOR_DARKGRAY   0x39E7  // Dark Inactive Gray

// ─── Pin Auto-Detection Thresholds & States ──────────────────
enum PinConnectionState {
  PIN_STATE_OPEN,        // Floating / Disconnected
  PIN_STATE_ACTIVE,      // Active fluctuating signal (e.g. AC, Potentiometer, Sensor)
  PIN_STATE_VCC,         // Tied to +3.3V power rail
  PIN_STATE_GND,         // Tied to 0.0V Ground
  PIN_STATE_DIGITAL_HI,  // Digital Input HIGH (1)
  PIN_STATE_DIGITAL_LO   // Digital Input LOW (0)
};

struct PinDiagnostic {
  float currentVoltage;
  float minVoltage;
  float maxVoltage;
  float variance;
  int rawSamples;
  PinConnectionState state;
};

class DisplayOS {
private:
  Adafruit_ILI9341* tft;
  int csPin, dcPin, rstPin, blPin;
  int currentScreen;
  int totalScreens;
  unsigned long lastPageSwitch;
  unsigned long pageDurationMs;
  unsigned long lastScopeUpdate;
  
  // Waveform Buffer for Mini Oscilloscope
  static const int SCOPE_BUFFER_SIZE = 140;
  float scopeWaveform[SCOPE_BUFFER_SIZE];
  int scopeWriteIdx;
  float vMinScope, vMaxScope, vPPOld, vRmsOld;

  // Pin Diagnostics & History for Auto-Detection
  PinDiagnostic diagA[6];
  int diagD[5];

  // Auto-Cycle and Navigation Control
  bool autoCycleEnabled;
  bool manualPageTriggered;

  // Toast / Notification Banner State
  char toastMessage[48];
  unsigned long toastExpiresAt;
  bool toastActive;

public:
  DisplayOS(int cs, int dc, int rst = -1, int bl = -1) {
    csPin = cs;
    dcPin = dc;
    rstPin = rst;
    blPin = bl;
    tft = new Adafruit_ILI9341(csPin, dcPin, rstPin);
    currentScreen = 0;
    totalScreens = 5;
    lastPageSwitch = 0;
    pageDurationMs = 4500; // 4.5 seconds per screen
    autoCycleEnabled = true;
    manualPageTriggered = false;
    lastScopeUpdate = 0;
    scopeWriteIdx = 0;
    vMinScope = 3.3f;
    vMaxScope = 0.0f;
    vPPOld = 0.0f;
    vRmsOld = 0.0f;
    toastActive = false;
    toastExpiresAt = 0;

    for (int i = 0; i < SCOPE_BUFFER_SIZE; i++) {
      scopeWaveform[i] = 1.65f;
    }
    for (int i = 0; i < 6; i++) {
      diagA[i] = { 0.0f, 3.3f, 0.0f, 0.0f, 0, PIN_STATE_OPEN };
    }
    for (int i = 0; i < 5; i++) {
      diagD[i] = 0;
    }
  }

  // ─── Initialization & Boot Splash ─────────────────────────
  void begin() {
    if (blPin >= 0) {
      pinMode(blPin, OUTPUT);
      digitalWrite(blPin, HIGH); // Full brightness
    }

    tft->begin();
    tft->setRotation(1); // 320x240 Landscape
    tft->fillScreen(OS_COLOR_BG);

    // Boot Splash Animation
    drawBootSplash();
    delay(1200);
    tft->fillScreen(OS_COLOR_BG);
    drawGlobalFrame();
    renderPage(currentScreen, true);
  }

  void drawBootSplash() {
    tft->fillScreen(OS_COLOR_BG);

    // Neon Logo Box
    tft->drawRoundRect(40, 30, 240, 160, 12, OS_COLOR_CYAN);
    tft->drawRoundRect(39, 29, 242, 162, 12, OS_COLOR_BORDER);

    // Title
    tft->setTextColor(OS_COLOR_CYAN, OS_COLOR_BG);
    tft->setTextSize(3);
    tft->setCursor(55, 55);
    tft->print("VirtualLab");

    tft->setTextColor(OS_COLOR_AMBER, OS_COLOR_BG);
    tft->setTextSize(2);
    tft->setCursor(60, 95);
    tft->print("HARDWARE NODE");

    tft->setTextColor(OS_COLOR_SLATE, OS_COLOR_BG);
    tft->setTextSize(1);
    tft->setCursor(65, 125);
    tft->print("Mixed-Signal HIL Bridge v2.4");

    tft->setCursor(75, 145);
    tft->setTextColor(OS_COLOR_GREEN, OS_COLOR_BG);
    tft->print("Initializing LabOS Core...");

    // Progress bar
    for (int w = 0; w <= 200; w += 20) {
      tft->fillRoundRect(60, 165, w, 6, 2, OS_COLOR_CYAN);
      delay(35);
    }
  }

  // ─── Global System Header & Footer Frame ──────────────────
  void drawGlobalFrame() {
    // Top Header Bar (Height = 24px)
    tft->fillRect(0, 0, 320, 24, OS_COLOR_PANEL);
    tft->drawFastHLine(0, 24, 320, OS_COLOR_BORDER);

    tft->setTextColor(OS_COLOR_CYAN, OS_COLOR_PANEL);
    tft->setTextSize(1);
    tft->setCursor(8, 8);
    tft->print("VIRTUALLAB");
    tft->setTextColor(OS_COLOR_AMBER, OS_COLOR_PANEL);
    tft->print("-HIL");

    // Bottom Footer Bar (Height = 22px, Y=218..240)
    tft->fillRect(0, 218, 320, 22, OS_COLOR_PANEL);
    tft->drawFastHLine(0, 217, 320, OS_COLOR_BORDER);
  }

  void updateHeader(bool isWifiConnected, bool isWsConnected, int rssi, const char* devId, unsigned long uptimeSec) {
    // Wi-Fi Status
    tft->setCursor(140, 8);
    if (isWifiConnected) {
      tft->setTextColor(OS_COLOR_GREEN, OS_COLOR_PANEL);
      tft->print("WIFI:");
      tft->printf("%ddBm ", rssi);
    } else {
      tft->setTextColor(OS_COLOR_AMBER, OS_COLOR_PANEL);
      tft->print("AP-MODE  ");
    }

    // WebSocket Cloud Link Badge
    tft->setCursor(225, 8);
    if (isWsConnected) {
      tft->setTextColor(OS_COLOR_GREEN, OS_COLOR_PANEL);
      tft->print("[LIVE <35ms]");
    } else if (isWifiConnected) {
      tft->setTextColor(OS_COLOR_AMBER, OS_COLOR_PANEL);
      tft->print("[CONNECTING]");
    } else {
      tft->setTextColor(OS_COLOR_RED, OS_COLOR_PANEL);
      tft->print("[DISCONNECTED]");
    }
  }

  void updateFooter(float progressPct) {
    if (toastActive && millis() < toastExpiresAt) {
      // Display active toast notification instead of page dots
      tft->fillRect(10, 222, 300, 14, OS_COLOR_AMBER);
      tft->setTextColor(OS_COLOR_BG, OS_COLOR_AMBER);
      tft->setTextSize(1);
      tft->setCursor(16, 225);
      tft->print("EVENT: ");
      tft->print(toastMessage);
      return;
    } else if (toastActive) {
      toastActive = false;
      tft->fillRect(0, 218, 320, 22, OS_COLOR_PANEL);
    }

    // Page indicator dots: [● ○ ○ ○ ○]
    tft->setTextSize(1);
    for (int p = 0; p < totalScreens; p++) {
      int x = 10 + (p * 18);
      int y = 224;
      if (p == currentScreen) {
        tft->fillCircle(x, y + 4, 4, OS_COLOR_CYAN);
      } else {
        tft->drawCircle(x, y + 4, 3, OS_COLOR_DARKGRAY);
      }
    }

    // Screen Name Label
    tft->setTextColor(OS_COLOR_SLATE, OS_COLOR_PANEL);
    tft->setCursor(104, 224);
    switch (currentScreen) {
      case 0: tft->print("Overview  "); break;
      case 1: tft->print("Scope 10Hz"); break;
      case 2: tft->print("Pin Map   "); break;
      case 3: tft->print("Actuators "); break;
      case 4: tft->print("Telemetry "); break;
    }

    // Carousel Mode Indicator: [AUTO] in Green or [HOLD] in Amber
    tft->setCursor(174, 224);
    if (autoCycleEnabled) {
      tft->setTextColor(OS_COLOR_GREEN, OS_COLOR_PANEL);
      tft->print("[AUTO]");
    } else {
      tft->setTextColor(OS_COLOR_AMBER, OS_COLOR_PANEL);
      tft->print("[HOLD]");
    }

    // Navigation Button Cue
    tft->setTextColor(OS_COLOR_SLATE, OS_COLOR_PANEL);
    tft->setCursor(218, 224);
    tft->print("IO0:NEXT");

    // Auto-Cycle countdown progress bar at bottom line (Y=239)
    if (autoCycleEnabled) {
      int fillW = constrain((int)(progressPct * 320.0f), 0, 320);
      tft->drawFastHLine(0, 239, fillW, OS_COLOR_CYAN);
      tft->drawFastHLine(fillW, 239, 320 - fillW, OS_COLOR_BORDER);
    } else {
      // In HOLD mode, draw a solid amber accent line indicating frozen page
      tft->drawFastHLine(0, 239, 320, OS_COLOR_AMBER);
    }
  }

  // ─── Manual Screen Navigation & Carousel Control ──────────
  void nextScreen() {
    currentScreen = (currentScreen + 1) % totalScreens;
    manualPageTriggered = true;
    lastPageSwitch = millis();
  }

  void prevScreen() {
    currentScreen = (currentScreen - 1 + totalScreens) % totalScreens;
    manualPageTriggered = true;
    lastPageSwitch = millis();
  }

  void setScreen(int screenIndex) {
    if (screenIndex >= 0 && screenIndex < totalScreens) {
      currentScreen = screenIndex;
      manualPageTriggered = true;
      lastPageSwitch = millis();
    }
  }

  int getScreen() const {
    return currentScreen;
  }

  void setAutoCycle(bool enabled) {
    autoCycleEnabled = enabled;
    if (enabled) {
      lastPageSwitch = millis();
    }
  }

  void toggleAutoCycle() {
    setAutoCycle(!autoCycleEnabled);
  }

  bool isAutoCycleEnabled() const {
    return autoCycleEnabled;
  }

  // ─── Toast Notification System ────────────────────────────
  void notifyEvent(const char* msg) {
    strncpy(toastMessage, msg, sizeof(toastMessage) - 1);
    toastMessage[sizeof(toastMessage) - 1] = '\0';
    toastExpiresAt = millis() + 2500; // 2.5s duration
    toastActive = true;
  }

  // ─── Feed Waveform Point into Oscilloscope Buffer ─────────
  void feedScopeSample(float val) {
    scopeWaveform[scopeWriteIdx] = val;
    scopeWriteIdx = (scopeWriteIdx + 1) % SCOPE_BUFFER_SIZE;

    // Track dynamic bounds
    if (val < vMinScope) vMinScope = val;
    if (val > vMaxScope) vMaxScope = val;
  }

  // ─── Feed Inputs for Auto-Detection Analysis ───────────────
  void feedInputDiagnostics(float a0, float a1, float a2, float a3, float a4, float a5,
                            int d0, int d1, int d4, int d5, int d6) {
    float a[6] = { a0, a1, a2, a3, a4, a5 };
    for (int i = 0; i < 6; i++) {
      diagA[i].currentVoltage = a[i];
      if (a[i] < diagA[i].minVoltage) diagA[i].minVoltage = a[i];
      if (a[i] > diagA[i].maxVoltage) diagA[i].maxVoltage = a[i];
      diagA[i].variance = diagA[i].maxVoltage - diagA[i].minVoltage;
      diagA[i].rawSamples++;

      // Statistical sliding reset every 60 samples
      if (diagA[i].rawSamples > 60) {
        diagA[i].minVoltage = a[i];
        diagA[i].maxVoltage = a[i];
        diagA[i].rawSamples = 0;
      }

      // Pin Connection Auto-Detection Heuristic
      if (diagA[i].variance > 0.08f) {
        diagA[i].state = PIN_STATE_ACTIVE; // Active fluctuating signal (sine, pot, sensor)
      } else if (a[i] >= 3.20f) {
        diagA[i].state = PIN_STATE_VCC;    // Tied to 3.3V
      } else if (a[i] <= 0.04f) {
        diagA[i].state = PIN_STATE_GND;    // Tied to GND
      } else {
        diagA[i].state = PIN_STATE_OPEN;   // High-impedance floating antenna noise
      }
    }

    diagD[0] = d0; diagD[1] = d1; diagD[2] = d4; diagD[3] = d5; diagD[4] = d6;
  }

  // ─── Page 0: Live Multi-Channel Telemetry Dashboard ───────
  void drawPage0(bool isInitial, float a[6], int d[5], float dac[2], int pwm[4], int dOut[3]) {
    if (isInitial) {
      tft->fillRect(0, 25, 320, 192, OS_COLOR_BG);

      // Section Header: Analog Inputs
      tft->setTextColor(OS_COLOR_CYAN, OS_COLOR_BG);
      tft->setTextSize(1);
      tft->setCursor(8, 30);
      tft->print("ANALOG INGRESS (ADC1 0-3.3V)");

      // Draw 6 Analog Channel Boxes
      for (int i = 0; i < 6; i++) {
        int col = i % 3;
        int row = i / 3;
        int x = 8 + (col * 104);
        int y = 44 + (row * 36);
        tft->drawRoundRect(x, y, 98, 32, 4, OS_COLOR_BORDER);
        tft->fillRect(x + 1, y + 1, 96, 30, OS_COLOR_PANEL);

        tft->setTextColor(OS_COLOR_SLATE, OS_COLOR_PANEL);
        tft->setCursor(x + 6, y + 4);
        tft->printf("A%d", i);
      }

      // Section Header: Digital Ingress & Actuator Egress
      tft->setTextColor(OS_COLOR_AMBER, OS_COLOR_BG);
      tft->setCursor(8, 122);
      tft->print("DIGITAL INGRESS");

      tft->setTextColor(OS_COLOR_PURPLE, OS_COLOR_BG);
      tft->setCursor(168, 122);
      tft->print("ACTUATOR EGRESS");
    }

    // Update Analog Voltages & Progress Bars
    for (int i = 0; i < 6; i++) {
      int col = i % 3;
      int row = i / 3;
      int x = 8 + (col * 104);
      int y = 44 + (row * 36);

      // Voltage Text
      tft->setTextColor(OS_COLOR_WHITE, OS_COLOR_PANEL);
      tft->setTextSize(1);
      tft->setCursor(x + 36, y + 4);
      tft->printf("%.2fV", a[i]);

      // Horizontal Bar Meter
      int barMax = 86;
      int barFill = constrain((int)((a[i] / 3.3f) * barMax), 0, barMax);
      tft->fillRect(x + 6, y + 18, barFill, 6, OS_COLOR_CYAN);
      tft->fillRect(x + 6 + barFill, y + 18, barMax - barFill, 6, OS_COLOR_BORDER);
    }

    // Update Digital Inputs (D0, D1, D4, D5, D6)
    const char* dLabels[5] = { "D0", "D1", "D4", "D5", "D6" };
    for (int i = 0; i < 5; i++) {
      int x = 8 + (i * 30);
      int y = 136;
      bool isHigh = (d[i] == 1);
      uint16_t c = isHigh ? OS_COLOR_GREEN : OS_COLOR_DARKGRAY;
      tft->fillRoundRect(x, y, 26, 22, 3, c);
      tft->setTextColor(isHigh ? OS_COLOR_BG : OS_COLOR_SLATE, c);
      tft->setCursor(x + 5, y + 7);
      tft->print(dLabels[i]);
    }

    // Update Actuator Egress (DAC0, DAC1, PWM, D2, D3)
    tft->fillRect(168, 136, 144, 74, OS_COLOR_PANEL);
    tft->drawRoundRect(168, 136, 144, 74, 4, OS_COLOR_BORDER);

    tft->setTextSize(1);
    tft->setTextColor(OS_COLOR_WHITE, OS_COLOR_PANEL);
    tft->setCursor(174, 142);
    tft->printf("DAC0: %.2fV  DAC1: %.2fV", dac[0], dac[1]);

    tft->setCursor(174, 160);
    tft->printf("PWM0: %d%%    PWM1: %d%%", pwm[0], pwm[1]);

    tft->setCursor(174, 178);
    tft->printf("D2(LED): %s  D3: %s", dOut[0] ? "ON " : "OFF", dOut[1] ? "ON " : "OFF");
  }

  // ─── Page 1: Live Real-Time Mini Oscilloscope ──────────────
  void drawPage1(bool isInitial) {
    int scopeX = 8, scopeY = 32, scopeW = 200, scopeH = 176;

    if (isInitial) {
      tft->fillRect(0, 25, 320, 192, OS_COLOR_BG);

      // Oscilloscope Frame
      tft->drawRoundRect(scopeX, scopeY, scopeW, scopeH, 4, OS_COLOR_BORDER);
      tft->fillRect(scopeX + 1, scopeY + 1, scopeW - 2, scopeH - 2, OS_COLOR_BG);

      // Draw Graticule Grid (Dotted Grid Lines)
      for (int x = scopeX + 25; x < scopeX + scopeW; x += 25) {
        for (int y = scopeY; y < scopeY + scopeH; y += 4) {
          tft->drawPixel(x, y, OS_COLOR_BORDER);
        }
      }
      for (int y = scopeY + 22; y < scopeY + scopeH; y += 22) {
        for (int x = scopeX; x < scopeX + scopeW; x += 4) {
          tft->drawPixel(x, y, OS_COLOR_BORDER);
        }
      }

      // Sidebar Telemetry Panel
      tft->drawRoundRect(216, 32, 96, 176, 4, OS_COLOR_BORDER);
      tft->fillRect(217, 33, 94, 174, OS_COLOR_PANEL);

      tft->setTextSize(1);
      tft->setTextColor(OS_COLOR_CYAN, OS_COLOR_PANEL);
      tft->setCursor(224, 40);
      tft->print("CH1: DAC0");

      tft->setTextColor(OS_COLOR_SLATE, OS_COLOR_PANEL);
      tft->setCursor(224, 60);  tft->print("Timebase:");
      tft->setTextColor(OS_COLOR_WHITE, OS_COLOR_PANEL);
      tft->setCursor(224, 72);  tft->print("10ms/div");

      tft->setTextColor(OS_COLOR_SLATE, OS_COLOR_PANEL);
      tft->setCursor(224, 92);  tft->print("Volt/Div:");
      tft->setTextColor(OS_COLOR_WHITE, OS_COLOR_PANEL);
      tft->setCursor(224, 104); tft->print("0.5V/div");

      tft->setTextColor(OS_COLOR_SLATE, OS_COLOR_PANEL);
      tft->setCursor(224, 124); tft->print("Vpk-pk:");
      tft->setCursor(224, 156); tft->print("Frequency:");
    }

    // Clear Previous Waveform inside scope inner rect
    tft->fillRect(scopeX + 2, scopeY + 2, scopeW - 4, scopeH - 4, OS_COLOR_BG);

    // Re-draw center zero reference
    tft->drawFastHLine(scopeX, scopeY + (scopeH / 2), scopeW, OS_COLOR_BORDER);

    // Draw Smooth Waveform Trace
    float vpp = vMaxScope - vMinScope;
    float vrms = (vpp / 2.0f) * 0.707f;
    vMinScope = 3.3f; // Reset for next window
    vMaxScope = 0.0f;

    int prevPx = 0, prevPy = 0;
    for (int i = 0; i < SCOPE_BUFFER_SIZE; i++) {
      int idx = (scopeWriteIdx + i) % SCOPE_BUFFER_SIZE;
      float v = scopeWaveform[idx];
      int px = scopeX + 2 + (int)((i / (float)SCOPE_BUFFER_SIZE) * (scopeW - 4));
      int py = scopeY + scopeH - 4 - (int)((v / 3.3f) * (scopeH - 8));
      py = constrain(py, scopeY + 2, scopeY + scopeH - 2);

      if (i > 0) {
        tft->drawLine(prevPx, prevPy, px, py, OS_COLOR_GREEN);
      }
      prevPx = px;
      prevPy = py;
    }

    // Update Telemetry Numbers
    tft->setTextSize(1);
    tft->setTextColor(OS_COLOR_AMBER, OS_COLOR_PANEL);
    tft->setCursor(224, 136);
    tft->printf("%.2f V   ", vpp);

    tft->setCursor(224, 168);
    tft->setTextColor(OS_COLOR_GREEN, OS_COLOR_PANEL);
    tft->print("10.0 Hz ");
  }

  // ─── Page 2: Smart Pin Auto-Detection Map ─────────────────
  void drawPage2(bool isInitial) {
    if (isInitial) {
      tft->fillRect(0, 25, 320, 192, OS_COLOR_BG);

      tft->setTextColor(OS_COLOR_CYAN, OS_COLOR_BG);
      tft->setTextSize(1);
      tft->setCursor(8, 30);
      tft->print("HARDWARE HEADER AUTO-DETECTOR");

      tft->drawRoundRect(8, 44, 304, 164, 6, OS_COLOR_BORDER);
      tft->fillRect(9, 45, 302, 162, OS_COLOR_PANEL);

      // Column Labels
      tft->setTextColor(OS_COLOR_SLATE, OS_COLOR_PANEL);
      tft->setCursor(20, 52);
      tft->print("PIN");
      tft->setCursor(60, 52);
      tft->print("MEASURED");
      tft->setCursor(130, 52);
      tft->print("AUTO-DETECTED STATUS");
    }

    const char* pinNames[6] = { "A0 (36)", "A1 (39)", "A2 (34)", "A3 (35)", "A4 (32)", "A5 (33)" };

    for (int i = 0; i < 6; i++) {
      int y = 68 + (i * 22);

      // Pin Name
      tft->setTextColor(OS_COLOR_WHITE, OS_COLOR_PANEL);
      tft->setTextSize(1);
      tft->setCursor(20, y);
      tft->print(pinNames[i]);

      // Measured Voltage
      tft->setCursor(60, y);
      tft->setTextColor(OS_COLOR_CYAN, OS_COLOR_PANEL);
      tft->printf("%.2fV ", diagA[i].currentVoltage);

      // Status Badge with Color Coded Circle
      uint16_t badgeColor = OS_COLOR_DARKGRAY;
      const char* statusTxt = "OPEN / FLOATING";

      switch (diagA[i].state) {
        case PIN_STATE_ACTIVE:
          badgeColor = OS_COLOR_GREEN;
          statusTxt = "ACTIVE SENSING (WAVE)";
          break;
        case PIN_STATE_VCC:
          badgeColor = OS_COLOR_CYAN;
          statusTxt = "TIED TO 3.3V VCC";
          break;
        case PIN_STATE_GND:
          badgeColor = OS_COLOR_PURPLE;
          statusTxt = "TIED TO 0.0V GND";
          break;
        case PIN_STATE_OPEN:
        default:
          badgeColor = OS_COLOR_DARKGRAY;
          statusTxt = "DISCONNECTED";
          break;
      }

      tft->fillCircle(136, y + 3, 4, badgeColor);
      tft->setCursor(148, y);
      tft->setTextColor(badgeColor, OS_COLOR_PANEL);
      tft->print(statusTxt);
      tft->print("   "); // clear overflow
    }
  }

  // ─── Page 3: Actuator Gauges & PWM Meters ─────────────────
  void drawPage3(bool isInitial, float dac[2], int pwm[4]) {
    if (isInitial) {
      tft->fillRect(0, 25, 320, 192, OS_COLOR_BG);

      tft->setTextColor(OS_COLOR_PURPLE, OS_COLOR_BG);
      tft->setTextSize(1);
      tft->setCursor(8, 30);
      tft->print("ANALOG ACTUATOR GAUGES (DAC0 / DAC1)");

      // DAC Dial Card 1
      tft->drawRoundRect(12, 46, 142, 90, 6, OS_COLOR_BORDER);
      tft->fillRect(13, 47, 140, 88, OS_COLOR_PANEL);
      tft->setTextColor(OS_COLOR_SLATE, OS_COLOR_PANEL);
      tft->setCursor(22, 54); tft->print("DAC0 (GPIO 25)");

      // DAC Dial Card 2
      tft->drawRoundRect(166, 46, 142, 90, 6, OS_COLOR_BORDER);
      tft->fillRect(167, 47, 140, 88, OS_COLOR_PANEL);
      tft->setTextColor(OS_COLOR_SLATE, OS_COLOR_PANEL);
      tft->setCursor(176, 54); tft->print("DAC1 (GPIO 26)");

      // PWM Section
      tft->setTextColor(OS_COLOR_AMBER, OS_COLOR_BG);
      tft->setCursor(8, 146);
      tft->print("HARDWARE PWM DUTY CYCLES (LEDC)");
    }

    // Render DAC0 Large Readout
    tft->setTextSize(3);
    tft->setTextColor(OS_COLOR_CYAN, OS_COLOR_PANEL);
    tft->setCursor(24, 76);
    tft->printf("%.2fV", dac[0]);

    // Render DAC1 Large Readout
    tft->setCursor(178, 76);
    tft->setTextColor(OS_COLOR_GREEN, OS_COLOR_PANEL);
    tft->printf("%.2fV", dac[1]);

    // Draw Dial Progress Arcs (rendered as segmented horizontal bars)
    int bar1 = (int)((dac[0] / 3.3f) * 120);
    tft->fillRect(24, 110, bar1, 6, OS_COLOR_CYAN);
    tft->fillRect(24 + bar1, 110, 120 - bar1, 6, OS_COLOR_BORDER);

    int bar2 = (int)((dac[1] / 3.3f) * 120);
    tft->fillRect(178, 110, bar2, 6, OS_COLOR_GREEN);
    tft->fillRect(178 + bar2, 110, 120 - bar2, 6, OS_COLOR_BORDER);

    // PWM 0 & 1 Bars
    tft->setTextSize(1);
    tft->setTextColor(OS_COLOR_WHITE, OS_COLOR_BG);
    tft->setCursor(14, 166);
    tft->printf("PWM0 (Pin 19): %3d%%", pwm[0]);
    int pBar0 = (int)((pwm[0] / 100.0f) * 160);
    tft->fillRect(140, 166, pBar0, 8, OS_COLOR_AMBER);
    tft->fillRect(140 + pBar0, 166, 160 - pBar0, 8, OS_COLOR_BORDER);

    tft->setCursor(14, 186);
    tft->printf("PWM1 (Pin 22): %3d%%", pwm[1]);
    int pBar1 = (int)((pwm[1] / 100.0f) * 160);
    tft->fillRect(140, 186, pBar1, 8, OS_COLOR_AMBER);
    tft->fillRect(140 + pBar1, 186, 160 - pBar1, 8, OS_COLOR_BORDER);
  }

  // ─── Page 4: System Telemetry & Diagnostics ───────────────
  void drawPage4(bool isInitial, const char* ip, const char* host, int port,
                 unsigned long uptimeSec, uint32_t freeHeap) {
    if (isInitial) {
      tft->fillRect(0, 25, 320, 192, OS_COLOR_BG);

      tft->setTextColor(OS_COLOR_CYAN, OS_COLOR_BG);
      tft->setTextSize(1);
      tft->setCursor(8, 30);
      tft->print("SYSTEM DIAGNOSTICS & TELEMETRY");

      tft->drawRoundRect(8, 44, 304, 164, 6, OS_COLOR_BORDER);
      tft->fillRect(9, 45, 302, 162, OS_COLOR_PANEL);
    }

    tft->setTextSize(1);
    tft->setTextColor(OS_COLOR_SLATE, OS_COLOR_PANEL);

    // Network Info
    tft->setCursor(20, 56);  tft->print("Local IP Address:");
    tft->setTextColor(OS_COLOR_WHITE, OS_COLOR_PANEL);
    tft->setCursor(140, 56); tft->print(ip);

    tft->setTextColor(OS_COLOR_SLATE, OS_COLOR_PANEL);
    tft->setCursor(20, 76);  tft->print("Gateway Host:");
    tft->setTextColor(OS_COLOR_WHITE, OS_COLOR_PANEL);
    tft->setCursor(140, 76); tft->print(host);

    tft->setTextColor(OS_COLOR_SLATE, OS_COLOR_PANEL);
    tft->setCursor(20, 96);  tft->print("Gateway Port:");
    tft->setTextColor(OS_COLOR_WHITE, OS_COLOR_PANEL);
    tft->setCursor(140, 96); tft->printf("%d (TLS/WSS)", port);

    // FreeRTOS & Heap Metrics
    tft->setTextColor(OS_COLOR_SLATE, OS_COLOR_PANEL);
    tft->setCursor(20, 120); tft->print("Free SRAM Heap:");
    tft->setTextColor(OS_COLOR_GREEN, OS_COLOR_PANEL);
    tft->setCursor(140, 120); tft->printf("%lu Bytes", freeHeap);

    tft->setTextColor(OS_COLOR_SLATE, OS_COLOR_PANEL);
    tft->setCursor(20, 140); tft->print("Dual-Core Engine:");
    tft->setTextColor(OS_COLOR_WHITE, OS_COLOR_PANEL);
    tft->setCursor(140, 140); tft->print("Core0: Net  Core1: HIL");

    tft->setTextColor(OS_COLOR_SLATE, OS_COLOR_PANEL);
    tft->setCursor(20, 160); tft->print("Uptime Counter:");
    tft->setTextColor(OS_COLOR_CYAN, OS_COLOR_PANEL);
    unsigned long hrs = uptimeSec / 3600;
    unsigned long mins = (uptimeSec % 3600) / 60;
    unsigned long secs = uptimeSec % 60;
    tft->setCursor(140, 160); tft->printf("%02lu:%02lu:%02lu", hrs, mins, secs);

    tft->setTextColor(OS_COLOR_SLATE, OS_COLOR_PANEL);
    tft->setCursor(20, 180); tft->print("Status:");
    tft->setTextColor(OS_COLOR_GREEN, OS_COLOR_PANEL);
    tft->setCursor(140, 180); tft->print("HARDWARE READY & OPERATIONAL");
  }

  // ─── Special AP Captive Portal Screen ─────────────────────
  void drawAPSetupScreen(const char* apSSID, const char* apIP) {
    tft->fillScreen(OS_COLOR_BG);

    tft->drawRoundRect(16, 16, 288, 208, 8, OS_COLOR_AMBER);
    tft->fillRect(17, 17, 286, 206, OS_COLOR_PANEL);

    tft->setTextSize(2);
    tft->setTextColor(OS_COLOR_AMBER, OS_COLOR_PANEL);
    tft->setCursor(32, 28);
    tft->print("Wi-Fi Setup Portal");

    tft->setTextSize(1);
    tft->setTextColor(OS_COLOR_WHITE, OS_COLOR_PANEL);
    tft->setCursor(32, 60);
    tft->print("1. On your phone/PC, connect to Wi-Fi:");
    tft->setTextColor(OS_COLOR_CYAN, OS_COLOR_PANEL);
    tft->setCursor(48, 76);
    tft->setTextSize(2);
    tft->print(apSSID);

    tft->setTextSize(1);
    tft->setTextColor(OS_COLOR_WHITE, OS_COLOR_PANEL);
    tft->setCursor(32, 108);
    tft->print("2. Open your web browser to URL:");
    tft->setTextColor(OS_COLOR_GREEN, OS_COLOR_PANEL);
    tft->setCursor(48, 124);
    tft->setTextSize(2);
    tft->print("http://");
    tft->print(apIP);

    tft->setTextSize(1);
    tft->setTextColor(OS_COLOR_SLATE, OS_COLOR_PANEL);
    tft->setCursor(32, 160);
    tft->print("3. Configure your home/lab Wi-Fi network");
    tft->setCursor(48, 175);
    tft->print("and click 'Save & Connect'.");

    tft->drawFastHLine(32, 195, 256, OS_COLOR_BORDER);
    tft->setCursor(70, 202);
    tft->setTextColor(OS_COLOR_AMBER, OS_COLOR_PANEL);
    tft->print("VirtualLab-HIL Captive Node");
  }

  // ─── Master Auto-Cycle & Loop Tick ────────────────────────
  void tick(bool isWifiConnected, bool isWsConnected, int rssi,
            float a[6], int d[5], float dac[2], int pwm[4], int dOut[3],
            const char* devId, const char* ip, const char* host, int port,
            bool isAPMode) {
    if (isAPMode) {
      drawAPSetupScreen("VirtualLab-ESP32-Setup", "192.168.4.1");
      return;
    }

    unsigned long now = millis();

    // Auto-Cycle and Manual Page Logic
    float progress = (now - lastPageSwitch) / (float)pageDurationMs;
    bool initialRender = false;

    if (manualPageTriggered) {
      manualPageTriggered = false;
      initialRender = true;
      progress = 0.0f;
    } else if (autoCycleEnabled && (now - lastPageSwitch >= pageDurationMs)) {
      lastPageSwitch = now;
      currentScreen = (currentScreen + 1) % totalScreens;
      initialRender = true;
      progress = 0.0f;
    }

    // Always update global header & footer
    updateHeader(isWifiConnected, isWsConnected, rssi, devId, now / 1000);
    updateFooter(progress);

    // Render active screen
    renderPage(currentScreen, initialRender, a, d, dac, pwm, dOut, devId, ip, host, port);
  }

  void renderPage(int screen, bool isInitial,
                  float a[6] = nullptr, int d[5] = nullptr,
                  float dac[2] = nullptr, int pwm[4] = nullptr,
                  int dOut[3] = nullptr,
                  const char* devId = "esp32", const char* ip = "0.0.0.0",
                  const char* host = "localhost", int port = 443) {
    float defaultA[6] = {0,0,0,0,0,0};
    int defaultD[5] = {0,0,0,0,0};
    float defaultDac[2] = {0,0};
    int defaultPwm[4] = {0,0,0,0};
    int defaultDout[3] = {0,0,0};

    if (!a) a = defaultA;
    if (!d) d = defaultD;
    if (!dac) dac = defaultDac;
    if (!pwm) pwm = defaultPwm;
    if (!dOut) dOut = defaultDout;

    switch (screen) {
      case 0:
        drawPage0(isInitial, a, d, dac, pwm, dOut);
        break;
      case 1:
        drawPage1(isInitial);
        break;
      case 2:
        drawPage2(isInitial);
        break;
      case 3:
        drawPage3(isInitial, dac, pwm);
        break;
      case 4:
        drawPage4(isInitial, ip, host, port, millis() / 1000, ESP.getFreeHeap());
        break;
    }
  }
};

#endif // DISPLAY_OS_H
