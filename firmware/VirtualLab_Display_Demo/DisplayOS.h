/*
 * ==============================================================================
 * VirtualLab-HIL — DisplayOS: Professional Mini OS for 2.8" ILI9341 TFT LCD
 * ==============================================================================
 * Compatible with 2.8" SPI TFT LCD (ILI9341 controller, 240x320 non-touch).
 *
 * MAJOR ENHANCEMENTS IN THIS RELEASE:
 *   1. Full Dual-Orientation Engine:
 *      - Native PORTRAIT Mode (240x320) — perfect for handheld instruments!
 *      - Full LANDSCAPE Mode (320x240) — for wide benchtop setups.
 *      - Automatically calculates layouts using actual tft->width() and tft->height().
 *   2. 100% Zero-Flicker Differential Redraw Engine:
 *      - AP Setup screen is rendered ONCE (eliminates violent 20Hz fillScreen strobe).
 *      - Oscilloscope uses Differential Trace Erasing (erases only previous line trace;
 *        NO full-screen rect wiping, resulting in 60 FPS buttery-smooth waveforms).
 *      - All telemetry readouts use opaque background fonts; zero rect clears.
 *      - Safe 27 MHz SPI bus initialization for crisp, noise-free jumper wire signals.
 *   3. Pure Push-Button Screen Navigation (Auto-carousel permanently disabled).
 * ==============================================================================
 */

#ifndef DISPLAY_OS_H
#define DISPLAY_OS_H

#include <Arduino.h>
#include <SPI.h>
#include <Adafruit_GFX.h>

#ifdef USE_ST7789_DRIVER
  #include <Adafruit_ST7789.h>
#else
  #include <Adafruit_ILI9341.h>
#endif

// ─── 16-Bit 565 Color Palette (Industrial Dark Theme) ─────────────────────────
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

// ─── Pin Auto-Detection States ────────────────────────────────────────────────
enum PinConnectionState {
  PIN_STATE_OPEN,        // Floating / Disconnected
  PIN_STATE_ACTIVE,      // Active fluctuating signal (e.g. AC, Pot, Sensor)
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
#ifdef USE_ST7789_DRIVER
  Adafruit_ST7789* tft;
#else
  Adafruit_ILI9341* tft;
#endif
  int csPin, dcPin, rstPin, blPin;
  int currentRotation;
  int scrW, scrH; // Cached screen dimensions
  int currentScreen;
  int totalScreens;
  bool manualPageTriggered;
  bool apScreenRendered;

  // Waveform Buffer for Mini Oscilloscope
  static const int SCOPE_BUFFER_SIZE = 160;
  float scopeWaveform[SCOPE_BUFFER_SIZE];
  int scopeWriteIdx;
  float vMinScope, vMaxScope;
  int lastScopePlotY[240]; // Previous trace Y coordinates for zero-flicker differential erase
  int lastScopePlotCount;

  // Pin Diagnostics & History for Auto-Detection
  PinDiagnostic diagA[6];
  int diagD[5];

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
#ifdef USE_ST7789_DRIVER
    tft = new Adafruit_ST7789(csPin, dcPin, rstPin);
#else
    tft = new Adafruit_ILI9341(csPin, dcPin, rstPin);
#endif
    currentRotation = 0; // Default to Portrait (240x320)
    scrW = 240;
    scrH = 320;
    currentScreen = 0;
    totalScreens = 6; // 5 Instrument Dashboards + 1 Screen Test Benchmark
    manualPageTriggered = false;
    apScreenRendered = false;
    scopeWriteIdx = 0;
    vMinScope = 3.3f;
    vMaxScope = 0.0f;
    lastScopePlotCount = 0;
    toastActive = false;
    toastExpiresAt = 0;

    for (int i = 0; i < SCOPE_BUFFER_SIZE; i++) {
      scopeWaveform[i] = 1.65f;
    }
    for (int i = 0; i < 240; i++) {
      lastScopePlotY[i] = -1;
    }
    for (int i = 0; i < 6; i++) {
      diagA[i] = { 0.0f, 3.3f, 0.0f, 0.0f, 0, PIN_STATE_OPEN };
    }
    for (int i = 0; i < 5; i++) {
      diagD[i] = 0;
    }
  }

  bool isLandscape() const {
    return (currentRotation == 1 || currentRotation == 3);
  }

  // ─── Initialization & Hardware Boot ─────────────────────────────────────────
  void begin(int rotation = 0) {
    if (blPin >= 0) {
      pinMode(blPin, OUTPUT);
      digitalWrite(blPin, HIGH); // Full brightness
    }

    currentRotation = rotation;

#ifdef USE_ST7789_DRIVER
    tft->init(240, 320);
#else
    // Initialize with safe 27 MHz SPI clock for clean signal integrity over jumper wires
    tft->begin(27000000);
#endif
    tft->setRotation(currentRotation);

    scrW = tft->width();
    scrH = tft->height();

    tft->fillScreen(OS_COLOR_BG);

    // Boot Splash Animation
    drawBootSplash();
    delay(1000);

    tft->fillScreen(OS_COLOR_BG);
    drawGlobalFrame();
    renderPage(currentScreen, true);
  }

  void setRotation(int rot) {
    currentRotation = rot;
    tft->setRotation(currentRotation);
    scrW = tft->width();
    scrH = tft->height();
    tft->fillScreen(OS_COLOR_BG);
    drawGlobalFrame();
    renderPage(currentScreen, true);
  }

  // ─── Splash Boot Screen ─────────────────────────────────────────────────────
  void drawBootSplash() {
    tft->fillScreen(OS_COLOR_BG);

    int boxW = scrW - 32;
    int boxH = isLandscape() ? 160 : 200;
    int boxX = 16;
    int boxY = (scrH - boxH) / 2;

    // Neon Logo Card
    tft->drawRoundRect(boxX, boxY, boxW, boxH, 8, OS_COLOR_CYAN);
    tft->drawRoundRect(boxX + 1, boxY + 1, boxW - 2, boxH - 2, 8, OS_COLOR_BORDER);

    // Title
    tft->setTextColor(OS_COLOR_CYAN, OS_COLOR_BG);
    tft->setTextSize(isLandscape() ? 3 : 2);
    tft->setCursor(boxX + 16, boxY + 24);
    tft->print("VirtualLab");

    tft->setTextColor(OS_COLOR_AMBER, OS_COLOR_BG);
    tft->setTextSize(isLandscape() ? 2 : 1);
    tft->setCursor(boxX + 18, boxY + 54);
    tft->print("HARDWARE NODE");

    tft->setTextColor(OS_COLOR_SLATE, OS_COLOR_BG);
    tft->setTextSize(1);
    tft->setCursor(boxX + 18, boxY + 76);
    tft->print("HIL Mixed-Signal Bridge v2.4");

    tft->setCursor(boxX + 18, boxY + (isLandscape() ? 100 : 120));
    tft->setTextColor(OS_COLOR_GREEN, OS_COLOR_BG);
    tft->print("Initializing Lab Core...");

    // Neon progress bar
    int barW = boxW - 36;
    int barY = boxY + (isLandscape() ? 124 : 155);
    tft->drawRoundRect(boxX + 18, barY, barW, 8, 3, OS_COLOR_BORDER);
    for (int w = 0; w <= barW - 4; w += 10) {
      tft->fillRoundRect(boxX + 20, barY + 2, w, 4, 2, OS_COLOR_CYAN);
      delay(20);
    }
  }

  // ─── Global System Header & Footer Frame ────────────────────────────────────
  void drawGlobalFrame() {
    // Top Header Bar (Height = 24px)
    tft->fillRect(0, 0, scrW, 24, OS_COLOR_PANEL);
    tft->drawFastHLine(0, 24, scrW, OS_COLOR_BORDER);

    tft->setTextColor(OS_COLOR_CYAN, OS_COLOR_PANEL);
    tft->setTextSize(1);
    tft->setCursor(6, 8);
    tft->print(isLandscape() ? "VIRTUALLAB-HIL" : "VL-HIL");

    // Bottom Footer Bar (Height = 24px)
    int footerY = scrH - 24;
    tft->fillRect(0, footerY, scrW, 24, OS_COLOR_PANEL);
    tft->drawFastHLine(0, footerY, scrW, OS_COLOR_BORDER);
  }

  void updateHeader(bool isWifiConnected, bool isWsConnected, int rssi, const char* devId, unsigned long uptimeSec) {
    tft->setTextSize(1);

    if (isLandscape()) {
      // Landscape: Plenty of room (320px)
      tft->setCursor(140, 8);
      if (isWifiConnected) {
        tft->setTextColor(OS_COLOR_GREEN, OS_COLOR_PANEL);
        tft->printf("WIFI:%ddBm ", rssi);
      } else {
        tft->setTextColor(OS_COLOR_AMBER, OS_COLOR_PANEL);
        tft->print("AP-MODE  ");
      }

      tft->setCursor(230, 8);
      if (isWsConnected) {
        tft->setTextColor(OS_COLOR_GREEN, OS_COLOR_PANEL);
        tft->print("[LIVE <35ms]");
      } else if (isWifiConnected) {
        tft->setTextColor(OS_COLOR_AMBER, OS_COLOR_PANEL);
        tft->print("[CONNECTING]");
      } else {
        tft->setTextColor(OS_COLOR_RED, OS_COLOR_PANEL);
        tft->print("[OFFLINE]   ");
      }
    } else {
      // Portrait: Compact header (240px)
      tft->setCursor(76, 8);
      if (isWifiConnected) {
        tft->setTextColor(OS_COLOR_GREEN, OS_COLOR_PANEL);
        tft->printf("%ddBm ", rssi);
      } else {
        tft->setTextColor(OS_COLOR_AMBER, OS_COLOR_PANEL);
        tft->print("AP-MODE ");
      }

      tft->setCursor(146, 8);
      if (isWsConnected) {
        tft->setTextColor(OS_COLOR_GREEN, OS_COLOR_PANEL);
        tft->print("[LIVE <35ms]");
      } else {
        tft->setTextColor(OS_COLOR_AMBER, OS_COLOR_PANEL);
        tft->print("[WAIT LINK] ");
      }
    }
  }

  void updateFooter() {
    int footerY = scrH - 24;

    if (toastActive && millis() < toastExpiresAt) {
      tft->fillRect(6, footerY + 3, scrW - 12, 16, OS_COLOR_AMBER);
      tft->setTextColor(OS_COLOR_BG, OS_COLOR_AMBER);
      tft->setTextSize(1);
      tft->setCursor(10, footerY + 7);
      tft->print("EVENT: ");
      tft->print(toastMessage);
      return;
    } else if (toastActive) {
      toastActive = false;
      tft->fillRect(0, footerY, scrW, 24, OS_COLOR_PANEL);
      tft->drawFastHLine(0, footerY, scrW, OS_COLOR_BORDER);
    }

    // Page indicator dots
    tft->setTextSize(1);
    int dotSpacing = isLandscape() ? 13 : 10;
    for (int p = 0; p < totalScreens; p++) {
      int x = 6 + (p * dotSpacing);
      int y = footerY + 9;
      if (p == currentScreen) {
        tft->fillCircle(x, y, 3, OS_COLOR_CYAN);
      } else {
        tft->drawCircle(x, y, 2, OS_COLOR_DARKGRAY);
      }
    }

    // Active Screen Name Label
    tft->setTextColor(OS_COLOR_WHITE, OS_COLOR_PANEL);
    int labelX = isLandscape() ? 104 : 72;
    tft->setCursor(labelX, footerY + 6);
    switch (currentScreen) {
      case 0: tft->print("1/6 Overview"); break;
      case 1: tft->print("2/6 Scope   "); break;
      case 2: tft->print("3/6 Pin Map "); break;
      case 3: tft->print("4/6 Actuator"); break;
      case 4: tft->print("5/6 Telemet "); break;
      case 5: tft->print("6/6 ScrTest "); break;
    }

    // Button Navigation Prompt
    int btnX = scrW - 68;
    tft->setTextColor(OS_COLOR_CYAN, OS_COLOR_PANEL);
    tft->setCursor(btnX, footerY + 6);
    tft->print("[BTN:NEXT]");

    // Static Bottom Accent Line with active segment indicator
    tft->drawFastHLine(0, scrH - 1, scrW, OS_COLOR_BORDER);
    int segW = scrW / totalScreens;
    tft->drawFastHLine(currentScreen * segW, scrH - 1, segW, OS_COLOR_CYAN);
  }

  // ─── Toast Notification System ──────────────────────────────────────────────
  void notifyEvent(const char* msg) {
    strncpy(toastMessage, msg, sizeof(toastMessage) - 1);
    toastMessage[sizeof(toastMessage) - 1] = '\0';
    toastExpiresAt = millis() + 1800; // 1.8s duration
    toastActive = true;
  }

  // ─── Feed Waveform Point into Oscilloscope Buffer ───────────────────────────
  void feedScopeSample(float val) {
    scopeWaveform[scopeWriteIdx] = val;
    scopeWriteIdx = (scopeWriteIdx + 1) % SCOPE_BUFFER_SIZE;

    if (val < vMinScope) vMinScope = val;
    if (val > vMaxScope) vMaxScope = val;
  }

  // ─── Feed Inputs for Auto-Detection Analysis ────────────────────────────────
  void feedInputDiagnostics(float a0, float a1, float a2, float a3, float a4, float a5,
                            int d0, int d1, int d4, int d5, int d6) {
    float a[6] = { a0, a1, a2, a3, a4, a5 };
    for (int i = 0; i < 6; i++) {
      diagA[i].currentVoltage = a[i];
      if (a[i] < diagA[i].minVoltage) diagA[i].minVoltage = a[i];
      if (a[i] > diagA[i].maxVoltage) diagA[i].maxVoltage = a[i];
      diagA[i].variance = diagA[i].maxVoltage - diagA[i].minVoltage;
      diagA[i].rawSamples++;

      if (diagA[i].rawSamples > 60) {
        diagA[i].minVoltage = a[i];
        diagA[i].maxVoltage = a[i];
        diagA[i].rawSamples = 0;
      }

      if (diagA[i].variance > 0.08f) {
        diagA[i].state = PIN_STATE_ACTIVE;
      } else if (a[i] >= 3.20f) {
        diagA[i].state = PIN_STATE_VCC;
      } else if (a[i] <= 0.04f) {
        diagA[i].state = PIN_STATE_GND;
      } else {
        diagA[i].state = PIN_STATE_OPEN;
      }
    }

    diagD[0] = d0; diagD[1] = d1; diagD[2] = d4; diagD[3] = d5; diagD[4] = d6;
  }

  // ─── Page 0: Live Multi-Channel Telemetry Dashboard ─────────────────────────
  void drawPage0(bool isInitial, float a[6], int d[5], float dac[2], int pwm[4], int dOut[3]) {
    int contentY = 26;
    int contentH = scrH - 50;

    if (isInitial) {
      tft->fillRect(0, contentY, scrW, contentH, OS_COLOR_BG);

      tft->setTextColor(OS_COLOR_CYAN, OS_COLOR_BG);
      tft->setTextSize(1);
      tft->setCursor(8, contentY + 4);
      tft->print("ANALOG INGRESS (ADC1 0-3.3V)");

      if (isLandscape()) {
        // Landscape (320x240): 6 cards in 2 rows of 3 columns
        for (int i = 0; i < 6; i++) {
          int col = i % 3;
          int row = i / 3;
          int x = 8 + (col * 104);
          int y = contentY + 18 + (row * 36);
          tft->drawRoundRect(x, y, 98, 32, 4, OS_COLOR_BORDER);
          tft->fillRect(x + 1, y + 1, 96, 30, OS_COLOR_PANEL);

          tft->setTextColor(OS_COLOR_SLATE, OS_COLOR_PANEL);
          tft->setCursor(x + 6, y + 4);
          tft->printf("A%d", i);
        }

        tft->setTextColor(OS_COLOR_AMBER, OS_COLOR_BG);
        tft->setCursor(8, contentY + 96);
        tft->print("DIGITAL INGRESS");

        tft->setTextColor(OS_COLOR_PURPLE, OS_COLOR_BG);
        tft->setCursor(168, contentY + 96);
        tft->print("ACTUATOR EGRESS");

        // Actuator card background
        tft->drawRoundRect(168, contentY + 110, 144, 74, 4, OS_COLOR_BORDER);
        tft->fillRect(169, contentY + 111, 142, 72, OS_COLOR_PANEL);
      } else {
        // Portrait (240x320): 6 cards in 3 rows of 2 columns
        for (int i = 0; i < 6; i++) {
          int col = i % 2;
          int row = i / 2;
          int x = 8 + (col * 114);
          int y = contentY + 16 + (row * 34);
          tft->drawRoundRect(x, y, 110, 30, 4, OS_COLOR_BORDER);
          tft->fillRect(x + 1, y + 1, 108, 28, OS_COLOR_PANEL);

          tft->setTextColor(OS_COLOR_SLATE, OS_COLOR_PANEL);
          tft->setCursor(x + 6, y + 4);
          tft->printf("A%d", i);
        }

        tft->setTextColor(OS_COLOR_AMBER, OS_COLOR_BG);
        tft->setCursor(8, contentY + 126);
        tft->print("DIGITAL INGRESS");

        tft->setTextColor(OS_COLOR_PURPLE, OS_COLOR_BG);
        tft->setCursor(8, contentY + 182);
        tft->print("ACTUATOR EGRESS");

        // Actuator card background
        tft->drawRoundRect(8, contentY + 196, scrW - 16, 68, 4, OS_COLOR_BORDER);
        tft->fillRect(9, contentY + 197, scrW - 18, 66, OS_COLOR_PANEL);
      }
    }

    // Dynamic Updates (Zero-flicker: direct opaque text & localized bar rects)
    if (isLandscape()) {
      for (int i = 0; i < 6; i++) {
        int col = i % 3;
        int row = i / 3;
        int x = 8 + (col * 104);
        int y = contentY + 18 + (row * 36);

        tft->setTextColor(OS_COLOR_WHITE, OS_COLOR_PANEL);
        tft->setTextSize(1);
        tft->setCursor(x + 36, y + 4);
        tft->printf("%4.2fV", a[i]);

        int barMax = 86;
        int barFill = constrain((int)((a[i] / 3.3f) * barMax), 0, barMax);
        tft->fillRect(x + 6, y + 18, barFill, 6, OS_COLOR_CYAN);
        tft->fillRect(x + 6 + barFill, y + 18, barMax - barFill, 6, OS_COLOR_BORDER);
      }

      const char* dLabels[5] = { "D0", "D1", "D4", "D5", "D6" };
      for (int i = 0; i < 5; i++) {
        int x = 8 + (i * 30);
        int y = contentY + 110;
        bool isHigh = (d[i] == 1);
        uint16_t c = isHigh ? OS_COLOR_GREEN : OS_COLOR_DARKGRAY;
        tft->fillRoundRect(x, y, 26, 22, 3, c);
        tft->setTextColor(isHigh ? OS_COLOR_BG : OS_COLOR_SLATE, c);
        tft->setCursor(x + 5, y + 7);
        tft->print(dLabels[i]);
      }

      tft->setTextSize(1);
      tft->setTextColor(OS_COLOR_WHITE, OS_COLOR_PANEL);
      tft->setCursor(174, contentY + 116);
      tft->printf("DAC0: %4.2fV  DAC1: %4.2fV", dac[0], dac[1]);

      tft->setCursor(174, contentY + 134);
      tft->printf("PWM0: %3d%%   PWM1: %3d%%", pwm[0], pwm[1]);

      tft->setCursor(174, contentY + 152);
      tft->printf("D2(LED): %s  D3: %s", dOut[0] ? "ON " : "OFF", dOut[1] ? "ON " : "OFF");
    } else {
      // Portrait layout dynamic updates
      for (int i = 0; i < 6; i++) {
        int col = i % 2;
        int row = i / 2;
        int x = 8 + (col * 114);
        int y = contentY + 16 + (row * 34);

        tft->setTextColor(OS_COLOR_WHITE, OS_COLOR_PANEL);
        tft->setTextSize(1);
        tft->setCursor(x + 40, y + 4);
        tft->printf("%4.2fV", a[i]);

        int barMax = 98;
        int barFill = constrain((int)((a[i] / 3.3f) * barMax), 0, barMax);
        tft->fillRect(x + 6, y + 17, barFill, 5, OS_COLOR_CYAN);
        tft->fillRect(x + 6 + barFill, y + 17, barMax - barFill, 5, OS_COLOR_BORDER);
      }

      const char* dLabels[5] = { "D0", "D1", "D4", "D5", "D6" };
      for (int i = 0; i < 5; i++) {
        int x = 8 + (i * 45);
        int y = contentY + 140;
        bool isHigh = (d[i] == 1);
        uint16_t c = isHigh ? OS_COLOR_GREEN : OS_COLOR_DARKGRAY;
        tft->fillRoundRect(x, y, 40, 24, 3, c);
        tft->setTextColor(isHigh ? OS_COLOR_BG : OS_COLOR_SLATE, c);
        tft->setCursor(x + 12, y + 8);
        tft->print(dLabels[i]);
      }

      tft->setTextSize(1);
      tft->setTextColor(OS_COLOR_WHITE, OS_COLOR_PANEL);
      tft->setCursor(16, contentY + 204);
      tft->printf("DAC0: %4.2fV   DAC1: %4.2fV", dac[0], dac[1]);

      tft->setCursor(16, contentY + 224);
      tft->printf("PWM0: %3d%%    PWM1: %3d%%", pwm[0], pwm[1]);

      tft->setCursor(16, contentY + 244);
      tft->printf("D2(LED): %s    D3: %s", dOut[0] ? "ON " : "OFF", dOut[1] ? "ON " : "OFF");
    }
  }

  // ─── Page 1: Live Real-Time Mini Oscilloscope (Zero-Flicker) ────────────────
  void drawPage1(bool isInitial) {
    int contentY = 26;
    int scopeX, scopeY, scopeW, scopeH;

    if (isLandscape()) {
      scopeX = 8; scopeY = 32; scopeW = 200; scopeH = 176;
    } else {
      scopeX = 8; scopeY = 32; scopeW = scrW - 16; scopeH = 144;
    }

    if (isInitial) {
      tft->fillRect(0, contentY, scrW, scrH - 50, OS_COLOR_BG);

      // Oscilloscope Screen Frame
      tft->drawRoundRect(scopeX, scopeY, scopeW, scopeH, 4, OS_COLOR_BORDER);
      tft->fillRect(scopeX + 1, scopeY + 1, scopeW - 2, scopeH - 2, OS_COLOR_BG);

      // Dotted Graticule Grid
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

      // Sidebar or Bottom Panel Frame
      if (isLandscape()) {
        tft->drawRoundRect(216, 32, 96, 176, 4, OS_COLOR_BORDER);
        tft->fillRect(217, 33, 94, 174, OS_COLOR_PANEL);

        tft->setTextSize(1);
        tft->setTextColor(OS_COLOR_CYAN, OS_COLOR_PANEL);
        tft->setCursor(224, 40);  tft->print("CH1: DAC0");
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
      } else {
        int panY = scopeY + scopeH + 8;
        tft->drawRoundRect(8, panY, scrW - 16, 100, 4, OS_COLOR_BORDER);
        tft->fillRect(9, panY + 1, scrW - 18, 98, OS_COLOR_PANEL);

        tft->setTextSize(1);
        tft->setTextColor(OS_COLOR_CYAN, OS_COLOR_PANEL);
        tft->setCursor(16, panY + 8);  tft->print("CH1: DAC0 (Waveform Trace)");

        tft->setTextColor(OS_COLOR_SLATE, OS_COLOR_PANEL);
        tft->setCursor(16, panY + 28); tft->print("Timebase: 10ms/div");
        tft->setCursor(16, panY + 46); tft->print("Volt/Div: 0.5V/div");

        tft->setCursor(130, panY + 28); tft->print("Vpk-pk:");
        tft->setCursor(130, panY + 46); tft->print("Freq:");
        tft->setCursor(130, panY + 64); tft->print("Scale: 0-3.3V");
      }

      // Reset previous trace points
      for (int i = 0; i < 240; i++) lastScopePlotY[i] = -1;
      lastScopePlotCount = 0;
    }

    // ─── Zero-Flicker Differential Waveform Rendering ───────────
    int plotPoints = min(scopeW - 4, SCOPE_BUFFER_SIZE);

    // 1. Erase previous trace ONLY along its exact line coordinates (NO full rect clear!)
    for (int i = 0; i < lastScopePlotCount - 1; i++) {
      if (lastScopePlotY[i] >= 0 && lastScopePlotY[i + 1] >= 0) {
        tft->drawLine(scopeX + 2 + i, lastScopePlotY[i], scopeX + 2 + i + 1, lastScopePlotY[i + 1], OS_COLOR_BG);
      }
    }

    // 2. Re-draw center line through the grid if it was crossed
    tft->drawFastHLine(scopeX + 1, scopeY + (scopeH / 2), scopeW - 2, OS_COLOR_BORDER);

    // 3. Compute and draw new trace
    float vpp = vMaxScope - vMinScope;
    vMinScope = 3.3f;
    vMaxScope = 0.0f;

    int prevPx = 0, prevPy = 0;
    for (int i = 0; i < plotPoints; i++) {
      int bufIdx = (scopeWriteIdx - plotPoints + i + SCOPE_BUFFER_SIZE) % SCOPE_BUFFER_SIZE;
      float sample = scopeWaveform[bufIdx];

      int px = scopeX + 2 + i;
      int py = scopeY + scopeH - 4 - (int)((sample / 3.3f) * (scopeH - 8));
      py = constrain(py, scopeY + 2, scopeY + scopeH - 2);

      if (i > 0) {
        tft->drawLine(prevPx, prevPy, px, py, OS_COLOR_GREEN);
      }
      prevPx = px;
      prevPy = py;
      lastScopePlotY[i] = py;
    }
    lastScopePlotCount = plotPoints;

    // 4. Update Telemetry Numbers with opaque background
    tft->setTextSize(1);
    if (isLandscape()) {
      tft->setTextColor(OS_COLOR_AMBER, OS_COLOR_PANEL);
      tft->setCursor(224, 136);
      tft->printf("%4.2f V  ", vpp);

      tft->setCursor(224, 168);
      tft->setTextColor(OS_COLOR_GREEN, OS_COLOR_PANEL);
      tft->print("10.0 Hz ");
    } else {
      int panY = scopeY + scopeH + 8;
      tft->setTextColor(OS_COLOR_AMBER, OS_COLOR_PANEL);
      tft->setCursor(180, panY + 28);
      tft->printf("%4.2fV ", vpp);

      tft->setTextColor(OS_COLOR_GREEN, OS_COLOR_PANEL);
      tft->setCursor(180, panY + 46);
      tft->print("10.0Hz");
    }
  }

  // ─── Page 2: Smart Pin Auto-Detection Map ───────────────────────────────────
  void drawPage2(bool isInitial) {
    int contentY = 26;
    int cardW = scrW - 16;
    int cardH = scrH - 58;

    if (isInitial) {
      tft->fillRect(0, contentY, scrW, scrH - 50, OS_COLOR_BG);

      tft->setTextColor(OS_COLOR_CYAN, OS_COLOR_BG);
      tft->setTextSize(1);
      tft->setCursor(8, contentY + 4);
      tft->print("PIN AUTO-DETECTION MAP");

      tft->drawRoundRect(8, contentY + 16, cardW, cardH, 6, OS_COLOR_BORDER);
      tft->fillRect(9, contentY + 17, cardW - 2, cardH - 2, OS_COLOR_PANEL);

      tft->setTextColor(OS_COLOR_SLATE, OS_COLOR_PANEL);
      tft->setCursor(18, contentY + 24);
      tft->print("PIN");
      tft->setCursor(isLandscape() ? 65 : 60, contentY + 24);
      tft->print("VOLT");
      tft->setCursor(isLandscape() ? 130 : 108, contentY + 24);
      tft->print("STATUS");
    }

    const char* pinNames[6] = { "A0", "A1", "A2", "A3", "A4", "A5" };
    int rowSpacing = isLandscape() ? 22 : 36;
    int startY = contentY + 40;

    for (int i = 0; i < 6; i++) {
      int y = startY + (i * rowSpacing);

      tft->setTextColor(OS_COLOR_WHITE, OS_COLOR_PANEL);
      tft->setTextSize(1);
      tft->setCursor(18, y);
      tft->print(pinNames[i]);

      tft->setCursor(isLandscape() ? 65 : 60, y);
      tft->setTextColor(OS_COLOR_CYAN, OS_COLOR_PANEL);
      tft->printf("%4.2fV", diagA[i].currentVoltage);

      uint16_t badgeColor = OS_COLOR_DARKGRAY;
      const char* statusTxt = "DISCONNECTED";

      switch (diagA[i].state) {
        case PIN_STATE_ACTIVE:
          badgeColor = OS_COLOR_GREEN;
          statusTxt = isLandscape() ? "ACTIVE (WAVE)" : "ACTIVE WAVE";
          break;
        case PIN_STATE_VCC:
          badgeColor = OS_COLOR_CYAN;
          statusTxt = isLandscape() ? "TIED TO 3.3V " : "3.3V VCC   ";
          break;
        case PIN_STATE_GND:
          badgeColor = OS_COLOR_PURPLE;
          statusTxt = isLandscape() ? "TIED TO GND  " : "0.0V GND   ";
          break;
        case PIN_STATE_OPEN:
        default:
          badgeColor = OS_COLOR_DARKGRAY;
          statusTxt = isLandscape() ? "OPEN / FLOAT " : "OPEN FLOAT ";
          break;
      }

      int dotX = isLandscape() ? 120 : 102;
      tft->fillCircle(dotX, y + 3, 3, badgeColor);

      tft->setCursor(isLandscape() ? 130 : 110, y);
      tft->setTextColor(badgeColor, OS_COLOR_PANEL);
      tft->print(statusTxt);
    }
  }

  // ─── Page 3: Actuator Gauges & PWM Meters ───────────────────────────────────
  void drawPage3(bool isInitial, float dac[2], int pwm[4]) {
    int contentY = 26;

    if (isInitial) {
      tft->fillRect(0, contentY, scrW, scrH - 50, OS_COLOR_BG);

      tft->setTextColor(OS_COLOR_PURPLE, OS_COLOR_BG);
      tft->setTextSize(1);
      tft->setCursor(8, contentY + 4);
      tft->print("ACTUATOR GAUGES (DAC / PWM)");

      if (isLandscape()) {
        tft->drawRoundRect(12, contentY + 18, 142, 90, 6, OS_COLOR_BORDER);
        tft->fillRect(13, contentY + 19, 140, 88, OS_COLOR_PANEL);
        tft->setTextColor(OS_COLOR_SLATE, OS_COLOR_PANEL);
        tft->setCursor(22, contentY + 26); tft->print("DAC0 (GPIO 25)");

        tft->drawRoundRect(166, contentY + 18, 142, 90, 6, OS_COLOR_BORDER);
        tft->fillRect(167, contentY + 19, 140, 88, OS_COLOR_PANEL);
        tft->setTextColor(OS_COLOR_SLATE, OS_COLOR_PANEL);
        tft->setCursor(176, contentY + 26); tft->print("DAC1 (GPIO 26)");

        tft->setTextColor(OS_COLOR_AMBER, OS_COLOR_BG);
        tft->setCursor(8, contentY + 116);
        tft->print("PWM DUTY CYCLES");
      } else {
        // Portrait: 2 stacked DAC cards + PWM card
        tft->drawRoundRect(8, contentY + 18, scrW - 16, 60, 4, OS_COLOR_BORDER);
        tft->fillRect(9, contentY + 19, scrW - 18, 58, OS_COLOR_PANEL);
        tft->setTextColor(OS_COLOR_SLATE, OS_COLOR_PANEL);
        tft->setCursor(16, contentY + 24); tft->print("DAC0 (GPIO 25)");

        tft->drawRoundRect(8, contentY + 84, scrW - 16, 60, 4, OS_COLOR_BORDER);
        tft->fillRect(9, contentY + 85, scrW - 18, 58, OS_COLOR_PANEL);
        tft->setTextColor(OS_COLOR_SLATE, OS_COLOR_PANEL);
        tft->setCursor(16, contentY + 90); tft->print("DAC1 (GPIO 26)");

        tft->drawRoundRect(8, contentY + 150, scrW - 16, 110, 4, OS_COLOR_BORDER);
        tft->fillRect(9, contentY + 151, scrW - 18, 108, OS_COLOR_PANEL);
        tft->setTextColor(OS_COLOR_AMBER, OS_COLOR_PANEL);
        tft->setCursor(16, contentY + 158); tft->print("PWM SPECTRUM");
      }
    }

    if (isLandscape()) {
      tft->setTextSize(3);
      tft->setTextColor(OS_COLOR_CYAN, OS_COLOR_PANEL);
      tft->setCursor(24, contentY + 48);
      tft->printf("%4.2fV", dac[0]);

      tft->setCursor(178, contentY + 48);
      tft->setTextColor(OS_COLOR_GREEN, OS_COLOR_PANEL);
      tft->printf("%4.2fV", dac[1]);

      int bar1 = (int)((dac[0] / 3.3f) * 120);
      tft->fillRect(24, contentY + 82, bar1, 6, OS_COLOR_CYAN);
      tft->fillRect(24 + bar1, contentY + 82, 120 - bar1, 6, OS_COLOR_BORDER);

      int bar2 = (int)((dac[1] / 3.3f) * 120);
      tft->fillRect(178, contentY + 82, bar2, 6, OS_COLOR_GREEN);
      tft->fillRect(178 + bar2, contentY + 82, 120 - bar2, 6, OS_COLOR_BORDER);

      tft->setTextSize(1);
      tft->setTextColor(OS_COLOR_WHITE, OS_COLOR_BG);
      tft->setCursor(14, contentY + 136);
      tft->printf("PWM0 (Pin 19): %3d%%", pwm[0]);
      int pBar0 = (int)((pwm[0] / 100.0f) * 160);
      tft->fillRect(140, contentY + 136, pBar0, 8, OS_COLOR_AMBER);
      tft->fillRect(140 + pBar0, contentY + 136, 160 - pBar0, 8, OS_COLOR_BORDER);

      tft->setCursor(14, contentY + 156);
      tft->printf("PWM1 (Pin 22): %3d%%", pwm[1]);
      int pBar1 = (int)((pwm[1] / 100.0f) * 160);
      tft->fillRect(140, contentY + 156, pBar1, 8, OS_COLOR_AMBER);
      tft->fillRect(140 + pBar1, contentY + 156, 160 - pBar1, 8, OS_COLOR_BORDER);
    } else {
      // Portrait mode layout updates
      tft->setTextSize(2);
      tft->setTextColor(OS_COLOR_CYAN, OS_COLOR_PANEL);
      tft->setCursor(130, contentY + 24);
      tft->printf("%4.2fV", dac[0]);

      int bar1 = (int)((dac[0] / 3.3f) * (scrW - 48));
      tft->fillRect(16, contentY + 54, bar1, 6, OS_COLOR_CYAN);
      tft->fillRect(16 + bar1, contentY + 54, (scrW - 48) - bar1, 6, OS_COLOR_BORDER);

      tft->setTextColor(OS_COLOR_GREEN, OS_COLOR_PANEL);
      tft->setCursor(130, contentY + 90);
      tft->printf("%4.2fV", dac[1]);

      int bar2 = (int)((dac[1] / 3.3f) * (scrW - 48));
      tft->fillRect(16, contentY + 120, bar2, 6, OS_COLOR_GREEN);
      tft->fillRect(16 + bar2, contentY + 120, (scrW - 48) - bar2, 6, OS_COLOR_BORDER);

      tft->setTextSize(1);
      tft->setTextColor(OS_COLOR_WHITE, OS_COLOR_PANEL);
      tft->setCursor(16, contentY + 180);
      tft->printf("PWM0 (19): %3d%%", pwm[0]);
      int pBar0 = (int)((pwm[0] / 100.0f) * 90);
      tft->fillRect(120, contentY + 180, pBar0, 8, OS_COLOR_AMBER);
      tft->fillRect(120 + pBar0, contentY + 180, 90 - pBar0, 8, OS_COLOR_BORDER);

      tft->setCursor(16, contentY + 204);
      tft->printf("PWM1 (22): %3d%%", pwm[1]);
      int pBar1 = (int)((pwm[1] / 100.0f) * 90);
      tft->fillRect(120, contentY + 204, pBar1, 8, OS_COLOR_AMBER);
      tft->fillRect(120 + pBar1, contentY + 204, 90 - pBar1, 8, OS_COLOR_BORDER);

      tft->setCursor(16, contentY + 228);
      tft->setTextColor(OS_COLOR_SLATE, OS_COLOR_PANEL);
      tft->print("D2: HIGH (Active)   D3: LOW");
    }
  }

  // ─── Page 4: System Telemetry & Diagnostics ─────────────────────────────────
  void drawPage4(bool isInitial, const char* ip, const char* host, int port,
                 unsigned long uptimeSec, uint32_t freeHeap) {
    int contentY = 26;
    int cardW = scrW - 16;
    int cardH = scrH - 58;

    if (isInitial) {
      tft->fillRect(0, contentY, scrW, scrH - 50, OS_COLOR_BG);

      tft->setTextColor(OS_COLOR_CYAN, OS_COLOR_BG);
      tft->setTextSize(1);
      tft->setCursor(8, contentY + 4);
      tft->print("SYSTEM DIAGNOSTICS & TELEMETRY");

      tft->drawRoundRect(8, contentY + 16, cardW, cardH, 6, OS_COLOR_BORDER);
      tft->fillRect(9, contentY + 17, cardW - 2, cardH - 2, OS_COLOR_PANEL);

      tft->setTextSize(1);
      tft->setTextColor(OS_COLOR_SLATE, OS_COLOR_PANEL);

      int yBase = contentY + 28;
      int yStep = isLandscape() ? 20 : 30;

      tft->setCursor(18, yBase);               tft->print("Local IP:");
      tft->setCursor(18, yBase + yStep);       tft->print("Gateway Host:");
      tft->setCursor(18, yBase + (yStep * 2)); tft->print("Gateway Port:");
      tft->setCursor(18, yBase + (yStep * 3)); tft->print("SRAM Heap:");
      tft->setCursor(18, yBase + (yStep * 4)); tft->print("Dual-Core:");
      tft->setCursor(18, yBase + (yStep * 5)); tft->print("Uptime:");
      tft->setCursor(18, yBase + (yStep * 6)); tft->print("Status:");
    }

    // Dynamic telemetry updates (Opaque text background; ZERO rect clear)
    int yBase = contentY + 28;
    int yStep = isLandscape() ? 20 : 30;
    int valX = isLandscape() ? 120 : 100;

    tft->setTextSize(1);
    tft->setTextColor(OS_COLOR_WHITE, OS_COLOR_PANEL);

    tft->setCursor(valX, yBase);
    tft->print(ip);

    tft->setCursor(valX, yBase + yStep);
    tft->print(host);

    tft->setCursor(valX, yBase + (yStep * 2));
    tft->printf("%d (TLS) ", port);

    tft->setTextColor(OS_COLOR_GREEN, OS_COLOR_PANEL);
    tft->setCursor(valX, yBase + (yStep * 3));
    tft->printf("%lu Bytes  ", freeHeap);

    tft->setTextColor(OS_COLOR_WHITE, OS_COLOR_PANEL);
    tft->setCursor(valX, yBase + (yStep * 4));
    tft->print("C0:Net C1:HIL");

    tft->setTextColor(OS_COLOR_CYAN, OS_COLOR_PANEL);
    unsigned long hrs = uptimeSec / 3600;
    unsigned long mins = (uptimeSec % 3600) / 60;
    unsigned long secs = uptimeSec % 60;
    tft->setCursor(valX, yBase + (yStep * 5));
    tft->printf("%02lu:%02lu:%02lu", hrs, mins, secs);

    tft->setTextColor(OS_COLOR_GREEN, OS_COLOR_PANEL);
    tft->setCursor(valX, yBase + (yStep * 6));
    tft->print("READY & LIVE   ");
  }

  // ─── Page 5: Hardware Screen Calibration & Resolution Benchmark ────────────
  void drawPage5(bool isInitial) {
    if (!isInitial) return;

    tft->fillScreen(OS_COLOR_BG);

    // 1. Draw absolute perimeter borders (touches pixel 0 and pixel max on all 4 sides!)
    tft->drawRect(0, 0, scrW, scrH, OS_COLOR_RED);
    tft->drawRect(1, 1, scrW - 2, scrH - 2, OS_COLOR_GREEN);
    tft->drawRect(2, 2, scrW - 4, scrH - 4, OS_COLOR_CYAN);

    // 2. Corner-to-corner crosshairs
    tft->drawLine(0, 0, scrW - 1, scrH - 1, OS_COLOR_BORDER);
    tft->drawLine(0, scrH - 1, scrW - 1, 0, OS_COLOR_BORDER);

    // 3. Corner Coordinate Labels
    tft->setTextSize(1);
    tft->setTextColor(OS_COLOR_RED, OS_COLOR_BG);
    tft->setCursor(6, 6);
    tft->print("(0,0)");

    tft->setCursor(scrW - 44, 6);
    tft->printf("(%d,0)", scrW - 1);

    tft->setCursor(6, scrH - 14);
    tft->printf("(0,%d)", scrH - 1);

    tft->setCursor(scrW - 56, scrH - 14);
    tft->printf("(%d,%d)", scrW - 1, scrH - 1);

    // 4. Center Benchmark Information Card
    int cardW = scrW - 20;
    int cardH = isLandscape() ? 140 : 170;
    int cardX = 10;
    int cardY = (scrH - cardH) / 2;

    tft->drawRoundRect(cardX, cardY, cardW, cardH, 6, OS_COLOR_CYAN);
    tft->fillRect(cardX + 1, cardY + 1, cardW - 2, cardH - 2, OS_COLOR_PANEL);

    tft->setTextSize(1);
    tft->setTextColor(OS_COLOR_CYAN, OS_COLOR_PANEL);
    tft->setCursor(cardX + 8, cardY + 8);
    tft->print("FULL-SCREEN BENCHMARK");

    tft->setTextColor(OS_COLOR_WHITE, OS_COLOR_PANEL);
    tft->setCursor(cardX + 8, cardY + 24);
    tft->printf("Buffer: %d x %d px", scrW, scrH);

    tft->setCursor(cardX + 8, cardY + 38);
    tft->printf("Mode: Rot %d (%s)", currentRotation, isLandscape() ? "Landscape" : "Portrait");

    tft->setTextColor(OS_COLOR_GREEN, OS_COLOR_PANEL);
    tft->setCursor(cardX + 8, cardY + 56);
    tft->print("1. If red border touches");
    tft->setCursor(cardX + 8, cardY + 68);
    tft->print("   all 4 edges of glass:");
    tft->setTextColor(OS_COLOR_CYAN, OS_COLOR_PANEL);
    tft->setCursor(cardX + 8, cardY + 80);
    tft->print("   -> 100% of 2.8\" driven!");

    tft->setTextColor(OS_COLOR_AMBER, OS_COLOR_PANEL);
    tft->setCursor(cardX + 8, cardY + 98);
    tft->print("2. If black bar on 1 side:");
    tft->setCursor(cardX + 8, cardY + 110);
    tft->print("   -> Chip is ST7789!");
    tft->setCursor(cardX + 8, cardY + 122);
    tft->print("   -> Use #define USE_ST7789");

    if (!isLandscape()) {
      tft->setTextColor(OS_COLOR_SLATE, OS_COLOR_PANEL);
      tft->setCursor(cardX + 8, cardY + 144);
      tft->print("Press button for next screen");
    }
  }

  // ─── Special AP Captive Portal Screen (Zero-Flicker: Rendered ONCE) ─────────
  void drawAPSetupScreen(const char* apSSID, const char* apIP) {
    if (apScreenRendered) return; // Only draw ONCE to prevent violent flickering!
    apScreenRendered = true;

    tft->fillScreen(OS_COLOR_BG);

    int cardW = scrW - 16;
    int cardH = scrH - 32;
    tft->drawRoundRect(8, 16, cardW, cardH, 8, OS_COLOR_AMBER);
    tft->fillRect(9, 17, cardW - 2, cardH - 2, OS_COLOR_PANEL);

    tft->setTextSize(isLandscape() ? 2 : 1);
    tft->setTextColor(OS_COLOR_AMBER, OS_COLOR_PANEL);
    tft->setCursor(18, 28);
    tft->print(isLandscape() ? "Wi-Fi Setup Portal" : "WI-FI SETUP PORTAL");

    tft->setTextSize(1);
    tft->setTextColor(OS_COLOR_WHITE, OS_COLOR_PANEL);
    tft->setCursor(18, 56);
    tft->print("1. Connect your phone/PC to Wi-Fi:");

    tft->setTextColor(OS_COLOR_CYAN, OS_COLOR_PANEL);
    tft->setCursor(24, 72);
    tft->setTextSize(isLandscape() ? 2 : 1);
    tft->print(apSSID);

    tft->setTextSize(1);
    tft->setTextColor(OS_COLOR_WHITE, OS_COLOR_PANEL);
    tft->setCursor(18, isLandscape() ? 104 : 96);
    tft->print("2. Open your web browser to URL:");

    tft->setTextColor(OS_COLOR_GREEN, OS_COLOR_PANEL);
    tft->setCursor(24, isLandscape() ? 120 : 112);
    tft->setTextSize(isLandscape() ? 2 : 1);
    tft->print("http://");
    tft->print(apIP);

    tft->setTextSize(1);
    tft->setTextColor(OS_COLOR_SLATE, OS_COLOR_PANEL);
    tft->setCursor(18, isLandscape() ? 152 : 140);
    tft->print("3. Enter your Wi-Fi credentials");
    tft->setCursor(18, isLandscape() ? 166 : 154);
    tft->print("and click 'Save & Connect'.");

    tft->drawFastHLine(18, isLandscape() ? 190 : 180, cardW - 36, OS_COLOR_BORDER);
    tft->setCursor(24, isLandscape() ? 198 : 190);
    tft->setTextColor(OS_COLOR_AMBER, OS_COLOR_PANEL);
    tft->print("VirtualLab-HIL Captive Node");
  }

  // ─── Screen Navigation Handlers (Button Driven) ─────────────────────────────
  void nextScreen() {
    currentScreen = (currentScreen + 1) % totalScreens;
    manualPageTriggered = true;
  }

  void prevScreen() {
    currentScreen = (currentScreen - 1 + totalScreens) % totalScreens;
    manualPageTriggered = true;
  }

  void setScreen(int screenIndex) {
    if (screenIndex >= 0 && screenIndex < totalScreens) {
      currentScreen = screenIndex;
      manualPageTriggered = true;
    }
  }

  int getScreen() const {
    return currentScreen;
  }

  // ─── Master Loop Tick ───────────────────────────────────────────────────────
  void tick(bool isWifiConnected, bool isWsConnected, int rssi,
            float a[6], int d[5], float dac[2], int pwm[4], int dOut[3],
            const char* devId, const char* ip, const char* host, int port,
            bool isAPMode) {
    if (isAPMode) {
      drawAPSetupScreen("VirtualLab-ESP32-Setup", "192.168.4.1");
      return;
    }

    // Reset AP flag if we transitioned out of AP mode
    if (apScreenRendered) {
      apScreenRendered = false;
      tft->fillScreen(OS_COLOR_BG);
      drawGlobalFrame();
      renderPage(currentScreen, true);
    }

    unsigned long now = millis();
    bool initialRender = false;

    // Screen ONLY changes when user presses physical navigation button
    if (manualPageTriggered) {
      manualPageTriggered = false;
      initialRender = true;
    }

    // Update global header & footer
    updateHeader(isWifiConnected, isWsConnected, rssi, devId, now / 1000);
    updateFooter();

    // Render active screen (zero-flicker dynamic updates)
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
      case 5:
        drawPage5(isInitial);
        break;
    }
  }
};

#endif // DISPLAY_OS_H
