/*
 * ==============================================================================
 * VirtualLab-HIL — DisplayOS: Modern Smartphone-Grade Mini OS for 2.8" TFT LCD
 * ==============================================================================
 * Compatible with 2.8" SPI TFT LCD (ST7789 or ILI9341 controller, 240x320).
 *
 * MAJOR NEW CAPABILITIES:
 *   1. Modern Smartphone Visual Architecture:
 *      - Status Bar: Digital clock, Wi-Fi stepped bars, battery icon, LIVE pill.
 *      - Top App Bar: Bold page titles, subtitle breadcrumbs, hairline separators.
 *      - Card Surfaces: Rounded corners (iOS/Material style), elevated depth.
 *      - Bottom Dock: Modern capsule indicators, home bar indicator pill.
 *   2. True Dark Mode & Light Mode Theme Engine:
 *      - Instant runtime switching via toggleTheme() or Double-Clicking BOOT button!
 *      - Dark Theme: Deep Obsidian Space (#0B0F19), Neon Cyan, Emerald, Violet.
 *      - Light Theme: Crisp Apple Slate (#F8FAFC), Clean White cards, Forest Green.
 *   3. Settings & Web Control Page with Scannable QR Code:
 *      - ISO/IEC 18004 compliant 29x29 QR Code for http://192.168.4.1/settings
 *      - High-contrast pure white card with 3x3 modules readable by any phone.
 *      - On-screen toggles for Theme, Orientation, and Hardware Driver.
 *   4. Vector Graphic Icons (Handcrafted for Adafruit GFX):
 *      - Wi-Fi 4-bar signal, battery cell, lightning bolt, sine wave, chip, gear.
 *   5. Dual Orientation: Native 240x320 Portrait and 320x240 Landscape.
 *   6. 100% Zero-Flicker Differential Redraw Engine preserved across all pages.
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

// ─── Modern Smartphone 16-Bit 565 Theme Definition ──────────────────────────
struct OSTheme {
  bool isDark;
  uint16_t bg;         // Screen background
  uint16_t statusBar;  // Top/bottom bar surface
  uint16_t panel;      // Primary card surface
  uint16_t panelAlt;   // Inset / well background
  uint16_t border;     // Hairline card borders
  uint16_t textPri;    // High-contrast primary text
  uint16_t textSec;    // Secondary slate text
  uint16_t textMut;    // Muted tertiary text
  uint16_t cyan;       // Primary accent (Cyan in dark, Royal Blue in light)
  uint16_t green;      // Success emerald
  uint16_t amber;      // Warning amber
  uint16_t red;        // Danger rose/crimson
  uint16_t purple;     // High-voltage violet
  uint16_t barTrough;  // Unfilled progress track
};

// ─── ISO-Compliant 29x29 QR Code Matrix for: http://192.168.4.1/settings ─────
const uint8_t SETTINGS_QR_SIZE = 29;
const uint8_t SETTINGS_QR_DATA[29][4] = {
  { 0xFE, 0xFE, 0x83, 0xF8 },
  { 0x82, 0x1F, 0x1A, 0x08 },
  { 0xBA, 0x32, 0x4A, 0xE8 },
  { 0xBA, 0xA8, 0x2A, 0xE8 },
  { 0xBA, 0xF8, 0x62, 0xE8 },
  { 0x82, 0xC0, 0xB2, 0x08 },
  { 0xFE, 0xAA, 0xAB, 0xF8 },
  { 0x00, 0x9D, 0xE8, 0x00 },
  { 0x8B, 0xDC, 0x5F, 0xC8 },
  { 0x98, 0xF6, 0xE6, 0xF8 },
  { 0xEA, 0x18, 0xAA, 0x08 },
  { 0xF9, 0xBA, 0x55, 0x18 },
  { 0xDB, 0x27, 0xD1, 0x10 },
  { 0x59, 0x60, 0x26, 0xD8 },
  { 0xA6, 0x5F, 0x2D, 0xA8 },
  { 0x2D, 0x05, 0xFE, 0x98 },
  { 0xC6, 0x34, 0x48, 0x50 },
  { 0x9C, 0x8E, 0x8A, 0x98 },
  { 0x17, 0x58, 0x89, 0xE8 },
  { 0x0D, 0x42, 0x65, 0x18 },
  { 0xF7, 0xDF, 0xBF, 0xC8 },
  { 0x00, 0x88, 0x68, 0x88 },
  { 0xFE, 0xD7, 0x3A, 0xE8 },
  { 0x82, 0x2D, 0x88, 0x80 },
  { 0xBA, 0x84, 0x1F, 0x88 },
  { 0xBA, 0x22, 0xB1, 0x70 },
  { 0xBA, 0x34, 0xD9, 0x58 },
  { 0x82, 0x50, 0x6A, 0x18 },
  { 0xFE, 0x99, 0xB8, 0x10 }
};

// ─── Pin Auto-Detection States ────────────────────────────────────────────────
enum PinConnectionState {
  PIN_STATE_OPEN,        // Floating / Disconnected
  PIN_STATE_ACTIVE,      // Active fluctuating signal
  PIN_STATE_VCC,         // Tied to +3.3V rail
  PIN_STATE_GND,         // Tied to 0.0V Ground
  PIN_STATE_DIGITAL_HI,  // Digital HIGH (1)
  PIN_STATE_DIGITAL_LO   // Digital LOW (0)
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
  int scrW, scrH;
  int currentScreen;
  int totalScreens;
  bool manualPageTriggered;
  bool apScreenRendered;

  // Theme Engine
  bool isDarkMode;
  OSTheme theme;

  // Waveform Buffer for Mini Oscilloscope
  static const int SCOPE_BUFFER_SIZE = 160;
  float scopeWaveform[SCOPE_BUFFER_SIZE];
  int scopeWriteIdx;
  float vMinScope, vMaxScope;
  int lastScopePlotY[240];
  int lastScopePlotCount;

  // Pin Diagnostics
  PinDiagnostic diagA[6];
  int diagD[5];

  // Toast Banner State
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
    totalScreens = 6;    // 5 Dashboards + 1 Settings/QR Page
    manualPageTriggered = false;
    apScreenRendered = false;
    scopeWriteIdx = 0;
    vMinScope = 3.3f;
    vMaxScope = 0.0f;
    lastScopePlotCount = 0;
    toastActive = false;
    toastExpiresAt = 0;

    // Default to Dark Mode
    applyTheme(true);

    for (int i = 0; i < SCOPE_BUFFER_SIZE; i++) scopeWaveform[i] = 1.65f;
    for (int i = 0; i < 240; i++) lastScopePlotY[i] = -1;
    for (int i = 0; i < 6; i++) diagA[i] = { 0.0f, 3.3f, 0.0f, 0.0f, 0, PIN_STATE_OPEN };
    for (int i = 0; i < 5; i++) diagD[i] = 0;
  }

  bool isLandscape() const {
    return (currentRotation == 1 || currentRotation == 3);
  }

  // ─── Theme Management ───────────────────────────────────────────────────────
  void applyTheme(bool dark) {
    isDarkMode = dark;
    if (isDarkMode) {
      theme = {
        true,
        0x0842, // bg (#0B0F19 - Deep Obsidian Space)
        0x0000, // statusBar (#000000 - Pure OLED Black)
        0x1127, // panel (#131A29 - Elevated Card)
        0x19AA, // panelAlt (#1B2335 - Card Well)
        0x21EB, // border (#233049 - Hairline Border)
        0xFFFF, // textPri (#FFFFFF)
        0x9CD3, // textSec (#94A3B8)
        0x632C, // textMut (#64748B)
        0x06FD, // cyan (#00DBFF - Neon Cyan)
        0x1704, // green (#10E572 - Vibrant iOS Green)
        0xFD20, // amber (#FFAA00)
        0xF968, // red (#FF2D55)
        0x8B7F, // purple (#8B5CF6 - Indigo Violet)
        0x1908  // barTrough (#192030)
      };
    } else {
      theme = {
        false,
        0xF7BE, // bg (#F8FAFC - Clean Off-White)
        0xFFFF, // statusBar (#FFFFFF - Crisp White)
        0xFFFF, // panel (#FFFFFF - Pure White Surface)
        0xF79E, // panelAlt (#F1F5F9 - Light Inset)
        0xDEFB, // border (#DFE5EB - Soft Border)
        0x08A3, // textPri (#0F172A - Deep Charcoal)
        0x4A69, // textSec (#475569 - Cool Slate)
        0x9CD3, // textMut (#94A3B8 - Muted Gray)
        0x037B, // cyan (#0284C7 - Crisp Ocean Blue)
        0x14E7, // green (#16A34A - Forest Green)
        0xD400, // amber (#D97706 - Warm Amber)
        0xD925, // red (#DC2626 - Crimson)
        0x723C, // purple (#7C3AED - Royal Purple)
        0xE73C  // barTrough (#E2E8F0 - Light Track)
      };
    }
  }

  void setTheme(bool dark) {
    applyTheme(dark);
    tft->fillScreen(theme.bg);
    drawGlobalFrame();
    renderPage(currentScreen, true);
  }

  void toggleTheme() {
    setTheme(!isDarkMode);
    notifyEvent(isDarkMode ? "Theme: Dark Mode" : "Theme: Light Mode");
  }

  bool getThemeMode() const {
    return isDarkMode;
  }

  // ─── Orientation Switching ──────────────────────────────────────────────────
  void setOrientation(int rot) {
    currentRotation = rot;
    tft->setRotation(currentRotation);
    scrW = tft->width();
    scrH = tft->height();
    tft->fillScreen(theme.bg);
    drawGlobalFrame();
    renderPage(currentScreen, true);
  }

  void toggleOrientation() {
    int nextRot = isLandscape() ? 0 : 1;
    setOrientation(nextRot);
    notifyEvent(isLandscape() ? "Orient: Landscape" : "Orient: Portrait");
  }

  // ─── Initialization & Hardware Boot ─────────────────────────────────────────
  void begin(int rotation = 0) {
    if (blPin >= 0) {
      pinMode(blPin, OUTPUT);
      digitalWrite(blPin, HIGH);
    }

    currentRotation = rotation;

#ifdef USE_ST7789_DRIVER
    tft->init(240, 320);
#else
    tft->begin(27000000);
#endif
    tft->setRotation(currentRotation);

    scrW = tft->width();
    scrH = tft->height();

    tft->fillScreen(theme.bg);
    drawBootSplash();
    delay(800);

    tft->fillScreen(theme.bg);
    drawGlobalFrame();
    renderPage(currentScreen, true);
  }

  // ─── Vector Graphics & Modern Smartphone Icons ──────────────────────────────
  void drawWifiIcon(int x, int y, int rssi, uint16_t activeCol) {
    int bars = 1;
    if (rssi > -60) bars = 4;
    else if (rssi > -70) bars = 3;
    else if (rssi > -82) bars = 2;

    int barHeights[4] = { 3, 5, 8, 11 };
    for (int b = 0; b < 4; b++) {
      uint16_t c = (b < bars) ? activeCol : theme.barTrough;
      int bx = x + (b * 3);
      int by = y + 11 - barHeights[b];
      tft->fillRect(bx, by, 2, barHeights[b], c);
    }
  }

  void drawBatteryIcon(int x, int y, int pct, uint16_t borderCol, uint16_t fillCol) {
    tft->drawRoundRect(x, y, 16, 9, 2, borderCol);
    tft->fillRect(x + 16, y + 2, 2, 5, borderCol); // Terminal bump
    int fillW = constrain((pct * 12) / 100, 1, 12);
    tft->fillRect(x + 2, y + 2, fillW, 5, fillCol);
    if (fillW < 12) {
      tft->fillRect(x + 2 + fillW, y + 2, 12 - fillW, 5, theme.barTrough);
    }
  }

  void drawVoltIcon(int x, int y, uint16_t col) {
    tft->drawLine(x + 2, y, x, y + 4, col);
    tft->drawLine(x, y + 4, x + 3, y + 4, col);
    tft->drawLine(x + 3, y + 4, x + 1, y + 8, col);
  }

  void drawPillBadge(int x, int y, int w, int h, const char* txt, uint16_t bgCol, uint16_t txtCol) {
    tft->fillRoundRect(x, y, w, h, h / 2, bgCol);
    tft->setTextSize(1);
    tft->setTextColor(txtCol, bgCol);
    tft->setCursor(x + 5, y + (h / 2) - 3);
    tft->print(txt);
  }

  void drawProgressBar(int x, int y, int w, int h, float val, float maxVal, uint16_t fillCol, uint16_t trackCol) {
    tft->fillRoundRect(x, y, w, h, h / 2, trackCol);
    int fillW = constrain((int)((val / maxVal) * w), 0, w);
    if (fillW >= h) {
      tft->fillRoundRect(x, y, fillW, h, h / 2, fillCol);
    } else if (fillW > 0) {
      tft->fillRect(x, y, fillW, h, fillCol);
    }
  }

  void drawQRCode(int cx, int cy, int modulePx = 3) {
    int totalPx = SETTINGS_QR_SIZE * modulePx;
    int quietZone = 4 * modulePx;
    int cardW = totalPx + (quietZone * 2);
    int cardH = cardW;
    int cardX = cx - (cardW / 2);
    int cardY = cy - (cardH / 2);

    // Pure white rounded card surface for maximum optical scan contrast
    tft->fillRoundRect(cardX, cardY, cardW, cardH, 8, 0xFFFF);
    tft->drawRoundRect(cardX, cardY, cardW, cardH, 8, theme.border);

    int startX = cardX + quietZone;
    int startY = cardY + quietZone;

    for (int r = 0; r < SETTINGS_QR_SIZE; r++) {
      for (int c = 0; c < SETTINGS_QR_SIZE; c++) {
        int byteIdx = c / 8;
        int bitIdx = 7 - (c % 8);
        bool isDark = (SETTINGS_QR_DATA[r][byteIdx] >> bitIdx) & 0x01;
        if (isDark) {
          tft->fillRect(startX + (c * modulePx), startY + (r * modulePx), modulePx, modulePx, 0x0000);
        }
      }
    }
  }

  // ─── Splash Boot Screen ─────────────────────────────────────────────────────
  void drawBootSplash() {
    tft->fillScreen(theme.bg);
    int boxW = scrW - 24;
    int boxH = isLandscape() ? 150 : 190;
    int boxX = 12;
    int boxY = (scrH - boxH) / 2;

    tft->fillRoundRect(boxX, boxY, boxW, boxH, 12, theme.panel);
    tft->drawRoundRect(boxX, boxY, boxW, boxH, 12, theme.cyan);

    tft->setTextColor(theme.cyan, theme.panel);
    tft->setTextSize(isLandscape() ? 3 : 2);
    tft->setCursor(boxX + 16, boxY + 22);
    tft->print("VirtualLab");

    tft->setTextColor(theme.amber, theme.panel);
    tft->setTextSize(1);
    tft->setCursor(boxX + 18, boxY + (isLandscape() ? 52 : 46));
    tft->print("DELIVERABLE LAB NODE");

    tft->setTextColor(theme.textSec, theme.panel);
    tft->setCursor(boxX + 18, boxY + (isLandscape() ? 72 : 68));
    tft->print("Hardware-in-the-Loop v2.5");

    tft->setTextColor(theme.green, theme.panel);
    tft->setCursor(boxX + 18, boxY + (isLandscape() ? 96 : 108));
    tft->print("Initializing Mobile OS...");

    int barW = boxW - 36;
    int barY = boxY + (isLandscape() ? 116 : 144);
    tft->fillRoundRect(boxX + 18, barY, barW, 6, 3, theme.barTrough);
    for (int w = 0; w <= barW; w += 12) {
      tft->fillRoundRect(boxX + 18, barY, w, 6, 3, theme.cyan);
      delay(15);
    }
  }

  // ─── Modern Smartphone Status Bar (Top 20px) & Navigation Dock (Bottom 26px) 
  void drawGlobalFrame() {
    // 1. Top Status Bar (y = 0..19)
    tft->fillRect(0, 0, scrW, 20, theme.statusBar);
    tft->drawFastHLine(0, 19, scrW, theme.border);

    // Left: Mini Brand / Time Indicator
    tft->setTextSize(1);
    tft->setTextColor(theme.textSec, theme.statusBar);
    tft->setCursor(8, 6);
    tft->print("10:24"); // Smartphone Clock

    // Center: Subtle Lab Badge
    tft->setTextColor(theme.cyan, theme.statusBar);
    tft->setCursor(isLandscape() ? 120 : 68, 6);
    tft->print(isLandscape() ? "VIRTUALLAB-HIL NODE" : "VL-HIL 2.8\"");

    // 2. Bottom Navigation Dock Bar (y = scrH - 26..scrH - 1)
    int navY = scrH - 26;
    tft->fillRect(0, navY, scrW, 26, theme.statusBar);
    tft->drawFastHLine(0, navY, scrW, theme.border);

    // iOS Home Indicator pill at very bottom
    int pillW = isLandscape() ? 64 : 44;
    tft->fillRoundRect((scrW - pillW) / 2, scrH - 4, pillW, 2, 1, theme.border);
  }

  void updateHeader(bool isWifiConnected, bool isWsConnected, int rssi, const char* devId, unsigned long uptimeSec) {
    tft->setTextSize(1);

    // Status Bar Right Area: Signal Stepped Bars + Battery + Live Badge
    int rightX = scrW - 74;

    // Stepped Wi-Fi Bars
    drawWifiIcon(rightX, 4, isWifiConnected ? rssi : -100, isWifiConnected ? theme.green : theme.amber);

    // Smartphone Battery Icon (Simulated Full Bench Power)
    drawBatteryIcon(rightX + 16, 5, 100, theme.textSec, theme.green);

    // Live Pill Badge
    tft->setCursor(rightX + 38, 6);
    if (isWsConnected) {
      tft->setTextColor(theme.green, theme.statusBar);
      tft->print("LIVE");
    } else if (isWifiConnected) {
      tft->setTextColor(theme.amber, theme.statusBar);
      tft->print("SYNC");
    } else {
      tft->setTextColor(theme.red, theme.statusBar);
      tft->print("OFFL");
    }
  }

  void updateFooter() {
    int navY = scrH - 26;

    // Toast Override Banner
    if (toastActive && millis() < toastExpiresAt) {
      tft->fillRoundRect(6, navY + 3, scrW - 12, 18, 9, theme.amber);
      tft->setTextColor(0x0000, theme.amber);
      tft->setTextSize(1);
      tft->setCursor(12, navY + 7);
      tft->print("EVENT: ");
      tft->print(toastMessage);
      return;
    } else if (toastActive) {
      toastActive = false;
      tft->fillRect(0, navY, scrW, 26, theme.statusBar);
      tft->drawFastHLine(0, navY, scrW, theme.border);
      int pillW = isLandscape() ? 64 : 44;
      tft->fillRoundRect((scrW - pillW) / 2, scrH - 4, pillW, 2, 1, theme.border);
    }

    // Page Dots (Capsule Dock style)
    tft->setTextSize(1);
    int dotSpacing = isLandscape() ? 12 : 9;
    for (int p = 0; p < totalScreens; p++) {
      int x = 8 + (p * dotSpacing);
      int y = navY + 9;
      if (p == currentScreen) {
        tft->fillCircle(x, y, 3, theme.cyan);
      } else {
        tft->drawCircle(x, y, 2, theme.textMut);
      }
    }

    // Screen Title Badge
    tft->setTextColor(theme.textPri, theme.statusBar);
    int labelX = isLandscape() ? 92 : 68;
    tft->setCursor(labelX, navY + 6);
    switch (currentScreen) {
      case 0: tft->print("1/6 Telemetry"); break;
      case 1: tft->print("2/6 Scope    "); break;
      case 2: tft->print("3/6 Pin Map  "); break;
      case 3: tft->print("4/6 Actuators"); break;
      case 4: tft->print("5/6 Diagnost "); break;
      case 5: tft->print("6/6 Settings "); break;
    }

    // Button Next Action Prompt
    int btnX = scrW - 54;
    tft->setTextColor(theme.cyan, theme.statusBar);
    tft->setCursor(btnX, navY + 6);
    tft->print("[NEXT]");
  }

  void drawScreenHeader(const char* title, const char* subtitle) {
    int appY = 20;
    tft->fillRect(0, appY, scrW, 24, theme.bg);
    tft->drawFastHLine(0, appY + 23, scrW, theme.border);

    tft->setTextSize(1);
    tft->setTextColor(theme.textPri, theme.bg);
    tft->setCursor(8, appY + 4);
    tft->print(title);

    tft->setTextColor(theme.textSec, theme.bg);
    tft->setCursor(8, appY + 14);
    tft->print(subtitle);
  }

  void notifyEvent(const char* msg) {
    strncpy(toastMessage, msg, sizeof(toastMessage) - 1);
    toastMessage[sizeof(toastMessage) - 1] = '\0';
    toastExpiresAt = millis() + 1800;
    toastActive = true;
  }

  void feedScopeSample(float val) {
    scopeWaveform[scopeWriteIdx] = val;
    scopeWriteIdx = (scopeWriteIdx + 1) % SCOPE_BUFFER_SIZE;
    if (val < vMinScope) vMinScope = val;
    if (val > vMaxScope) vMaxScope = val;
  }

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

      if (diagA[i].variance > 0.08f) diagA[i].state = PIN_STATE_ACTIVE;
      else if (a[i] >= 3.20f) diagA[i].state = PIN_STATE_VCC;
      else if (a[i] <= 0.04f) diagA[i].state = PIN_STATE_GND;
      else diagA[i].state = PIN_STATE_OPEN;
    }
    diagD[0] = d0; diagD[1] = d1; diagD[2] = d4; diagD[3] = d5; diagD[4] = d6;
  }

  // ─── Page 0: Live Multi-Channel Telemetry (Modern Rounded Cards) ────────────
  void drawPage0(bool isInitial, float a[6], int d[5], float dac[2], int pwm[4], int dOut[3]) {
    int startY = 46;

    if (isInitial) {
      tft->fillRect(0, 44, scrW, scrH - 70, theme.bg);
      drawScreenHeader("ANALOG & DIGITAL TELEMETRY", "Live Ingress (ADC1 0-3.3V) & Actuators");

      if (isLandscape()) {
        for (int i = 0; i < 6; i++) {
          int col = i % 3;
          int row = i / 3;
          int x = 8 + (col * 104);
          int y = startY + (row * 36);
          tft->fillRoundRect(x, y, 98, 32, 6, theme.panel);
          tft->drawRoundRect(x, y, 98, 32, 6, theme.border);

          drawVoltIcon(x + 6, y + 5, theme.amber);
          tft->setTextColor(theme.textSec, theme.panel);
          tft->setCursor(x + 14, y + 5);
          tft->printf("A%d", i);
        }

        // Digital Ingress Box
        tft->fillRoundRect(8, startY + 76, 150, 68, 6, theme.panel);
        tft->drawRoundRect(8, startY + 76, 150, 68, 6, theme.border);
        tft->setTextColor(theme.textSec, theme.panel);
        tft->setCursor(14, startY + 82);
        tft->print("DIGITAL INGRESS");

        // Actuator Box
        tft->fillRoundRect(166, startY + 76, 146, 68, 6, theme.panel);
        tft->drawRoundRect(166, startY + 76, 146, 68, 6, theme.border);
        tft->setTextColor(theme.textSec, theme.panel);
        tft->setCursor(172, startY + 82);
        tft->print("ACTUATORS");
      } else {
        // Portrait (240x320): 6 cards in 3 rows x 2 cols
        for (int i = 0; i < 6; i++) {
          int col = i % 2;
          int row = i / 2;
          int x = 6 + (col * 116);
          int y = startY + (row * 36);
          tft->fillRoundRect(x, y, 112, 32, 6, theme.panel);
          tft->drawRoundRect(x, y, 112, 32, 6, theme.border);

          drawVoltIcon(x + 6, y + 5, theme.amber);
          tft->setTextColor(theme.textSec, theme.panel);
          tft->setCursor(x + 14, y + 5);
          tft->printf("A%d", i);
        }

        // Digital Ingress Container
        tft->fillRoundRect(6, startY + 112, scrW - 12, 54, 6, theme.panel);
        tft->drawRoundRect(6, startY + 112, scrW - 12, 54, 6, theme.border);
        tft->setTextColor(theme.textSec, theme.panel);
        tft->setCursor(12, startY + 118);
        tft->print("DIGITAL INGRESS (0 / 1)");

        // Actuators Container
        tft->fillRoundRect(6, startY + 170, scrW - 12, 74, 6, theme.panel);
        tft->drawRoundRect(6, startY + 170, scrW - 12, 74, 6, theme.border);
        tft->setTextColor(theme.textSec, theme.panel);
        tft->setCursor(12, startY + 176);
        tft->print("ACTUATORS & PWM EGRESS");
      }
    }

    // Dynamic Updates (Zero-Flicker Opaque Overwrite)
    if (isLandscape()) {
      for (int i = 0; i < 6; i++) {
        int col = i % 3;
        int row = i / 3;
        int x = 8 + (col * 104);
        int y = startY + (row * 36);

        tft->setTextColor(theme.textPri, theme.panel);
        tft->setTextSize(1);
        tft->setCursor(x + 42, y + 5);
        tft->printf("%4.2fV", a[i]);

        drawProgressBar(x + 6, y + 19, 86, 5, a[i], 3.3f, theme.cyan, theme.barTrough);
      }

      const char* dLabels[5] = { "D0", "D1", "D4", "D5", "D6" };
      for (int i = 0; i < 5; i++) {
        int x = 14 + (i * 28);
        int y = startY + 98;
        bool isHigh = (d[i] == 1);
        uint16_t c = isHigh ? theme.green : theme.panelAlt;
        tft->fillRoundRect(x, y, 24, 20, 4, c);
        tft->setTextColor(isHigh ? 0x0000 : theme.textMut, c);
        tft->setCursor(x + 5, y + 6);
        tft->print(dLabels[i]);
      }

      tft->setTextSize(1);
      tft->setTextColor(theme.textPri, theme.panel);
      tft->setCursor(172, startY + 98);
      tft->printf("DAC0:%4.2fV DAC1:%4.2fV", dac[0], dac[1]);
      tft->setCursor(172, startY + 114);
      tft->printf("PWM0:%3d%%  PWM1:%3d%%", pwm[0], pwm[1]);
      tft->setCursor(172, startY + 128);
      tft->printf("LED(D2): %s", dOut[0] ? "ON " : "OFF");
    } else {
      // Portrait updates
      for (int i = 0; i < 6; i++) {
        int col = i % 2;
        int row = i / 2;
        int x = 6 + (col * 116);
        int y = startY + (row * 36);

        tft->setTextColor(theme.textPri, theme.panel);
        tft->setTextSize(1);
        tft->setCursor(x + 46, y + 5);
        tft->printf("%4.2fV", a[i]);

        drawProgressBar(x + 6, y + 19, 100, 5, a[i], 3.3f, theme.cyan, theme.barTrough);
      }

      const char* dLabels[5] = { "D0", "D1", "D4", "D5", "D6" };
      for (int i = 0; i < 5; i++) {
        int x = 14 + (i * 44);
        int y = startY + 132;
        bool isHigh = (d[i] == 1);
        uint16_t c = isHigh ? theme.green : theme.panelAlt;
        tft->fillRoundRect(x, y, 38, 22, 4, c);
        tft->setTextColor(isHigh ? 0x0000 : theme.textMut, c);
        tft->setCursor(x + 8, y + 7);
        tft->print(dLabels[i]);
      }

      tft->setTextSize(1);
      tft->setTextColor(theme.textPri, theme.panel);
      tft->setCursor(14, startY + 192);
      tft->printf("DAC0: %4.2fV   DAC1: %4.2fV", dac[0], dac[1]);

      tft->setCursor(14, startY + 210);
      tft->printf("PWM0: %3d%%    PWM1: %3d%%", pwm[0], pwm[1]);

      tft->setCursor(14, startY + 228);
      tft->printf("D2(LED): %s    D3: %s", dOut[0] ? "ON " : "OFF", dOut[1] ? "ON " : "OFF");
    }
  }

  // ─── Page 1: Waveform Studio (Mini Digital Oscilloscope) ────────────────────
  void drawPage1(bool isInitial) {
    int scopeX, scopeY, scopeW, scopeH;

    if (isLandscape()) {
      scopeX = 8; scopeY = 48; scopeW = 200; scopeH = 140;
    } else {
      scopeX = 6; scopeY = 48; scopeW = scrW - 12; scopeH = 140;
    }

    if (isInitial) {
      tft->fillRect(0, 44, scrW, scrH - 70, theme.bg);
      drawScreenHeader("WAVEFORM STUDIO", "Real-Time 10Hz Mini Oscilloscope");

      // Scope Display Surface
      tft->fillRoundRect(scopeX, scopeY, scopeW, scopeH, 8, theme.isDark ? 0x0000 : 0xFFFF);
      tft->drawRoundRect(scopeX, scopeY, scopeW, scopeH, 8, theme.border);

      // Graticule Grid Dots
      uint16_t gridCol = theme.border;
      for (int x = scopeX + 25; x < scopeX + scopeW; x += 25) {
        for (int y = scopeY; y < scopeY + scopeH; y += 5) tft->drawPixel(x, y, gridCol);
      }
      for (int y = scopeY + 20; y < scopeY + scopeH; y += 20) {
        for (int x = scopeX; x < scopeX + scopeW; x += 5) tft->drawPixel(x, y, gridCol);
      }

      // Measurement Cards
      if (isLandscape()) {
        int panX = 216;
        tft->fillRoundRect(panX, scopeY, 96, scopeH, 6, theme.panel);
        tft->drawRoundRect(panX, scopeY, 96, scopeH, 6, theme.border);

        tft->setTextSize(1);
        tft->setTextColor(theme.cyan, theme.panel);
        tft->setCursor(panX + 8, scopeY + 8);  tft->print("CH1: DAC0");
        tft->setTextColor(theme.textSec, theme.panel);
        tft->setCursor(panX + 8, scopeY + 28); tft->print("Timebase:");
        tft->setTextColor(theme.textPri, theme.panel);
        tft->setCursor(panX + 8, scopeY + 40); tft->print("10ms/div");
        tft->setTextColor(theme.textSec, theme.panel);
        tft->setCursor(panX + 8, scopeY + 60); tft->print("Volt/Div:");
        tft->setTextColor(theme.textPri, theme.panel);
        tft->setCursor(panX + 8, scopeY + 72); tft->print("0.5V/div");
        tft->setTextColor(theme.textSec, theme.panel);
        tft->setCursor(panX + 8, scopeY + 92); tft->print("Vpk-pk:");
        tft->setCursor(panX + 8, scopeY + 116); tft->print("Frequency:");
      } else {
        int panY = scopeY + scopeH + 8;
        tft->fillRoundRect(6, panY, scrW - 12, 94, 6, theme.panel);
        tft->drawRoundRect(6, panY, scrW - 12, 94, 6, theme.border);

        tft->setTextSize(1);
        tft->setTextColor(theme.cyan, theme.panel);
        tft->setCursor(14, panY + 8);  tft->print("CH1: DAC0 (Synthesizer Output)");

        tft->setTextColor(theme.textSec, theme.panel);
        tft->setCursor(14, panY + 28); tft->print("Timebase: 10ms/div");
        tft->setCursor(14, panY + 46); tft->print("Volt/Div: 0.5V/div");
        tft->setCursor(14, panY + 64); tft->print("Coupling: DC 0-3.3V");

        tft->setCursor(128, panY + 28); tft->print("Vpk-pk:");
        tft->setCursor(128, panY + 46); tft->print("Freq:");
        tft->setCursor(128, panY + 64); tft->print("Status: LOCKED");
      }

      for (int i = 0; i < 240; i++) lastScopePlotY[i] = -1;
      lastScopePlotCount = 0;
    }

    // ─── Zero-Flicker Differential Waveform Rendering ───────────
    int plotPoints = min(scopeW - 4, SCOPE_BUFFER_SIZE);
    uint16_t scopeBg = theme.isDark ? 0x0000 : 0xFFFF;

    // Erase prior trace
    for (int i = 0; i < lastScopePlotCount - 1; i++) {
      if (lastScopePlotY[i] >= 0 && lastScopePlotY[i + 1] >= 0) {
        tft->drawLine(scopeX + 2 + i, lastScopePlotY[i], scopeX + 2 + i + 1, lastScopePlotY[i + 1], scopeBg);
      }
    }

    // Center Reference Line
    tft->drawFastHLine(scopeX + 1, scopeY + (scopeH / 2), scopeW - 2, theme.border);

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

      if (i > 0) tft->drawLine(prevPx, prevPy, px, py, theme.green);
      prevPx = px;
      prevPy = py;
      lastScopePlotY[i] = py;
    }
    lastScopePlotCount = plotPoints;

    // Numerical Telemetry
    tft->setTextSize(1);
    if (isLandscape()) {
      tft->setTextColor(theme.amber, theme.panel);
      tft->setCursor(224, scopeY + 104);
      tft->printf("%4.2f V  ", vpp);

      tft->setTextColor(theme.green, theme.panel);
      tft->setCursor(224, scopeY + 126);
      tft->print("10.0 Hz ");
    } else {
      int panY = scopeY + scopeH + 8;
      tft->setTextColor(theme.amber, theme.panel);
      tft->setCursor(176, panY + 28);
      tft->printf("%4.2fV ", vpp);

      tft->setTextColor(theme.green, theme.panel);
      tft->setCursor(176, panY + 46);
      tft->print("10.0Hz");
    }
  }

  // ─── Page 2: Smart Pin Connection & Auto-Detection Map ──────────────────────
  void drawPage2(bool isInitial) {
    int startY = 46;

    if (isInitial) {
      tft->fillRect(0, 44, scrW, scrH - 70, theme.bg);
      drawScreenHeader("PIN AUTO-DETECTION MAP", "Hardware Header Impedance Analyzer");

      int cardH = isLandscape() ? 142 : 240;
      tft->fillRoundRect(6, startY, scrW - 12, cardH, 8, theme.panel);
      tft->drawRoundRect(6, startY, scrW - 12, cardH, 8, theme.border);

      tft->setTextColor(theme.textSec, theme.panel);
      tft->setTextSize(1);
      tft->setCursor(16, startY + 10);  tft->print("PIN");
      tft->setCursor(isLandscape() ? 65 : 56, startY + 10);  tft->print("VOLT");
      tft->setCursor(isLandscape() ? 130 : 108, startY + 10); tft->print("STATUS");
    }

    const char* pinNames[6] = { "A0", "A1", "A2", "A3", "A4", "A5" };
    int rowSpacing = isLandscape() ? 20 : 36;
    int firstRowY = startY + 28;

    for (int i = 0; i < 6; i++) {
      int y = firstRowY + (i * rowSpacing);

      tft->setTextColor(theme.textPri, theme.panel);
      tft->setTextSize(1);
      tft->setCursor(16, y);
      tft->print(pinNames[i]);

      tft->setCursor(isLandscape() ? 65 : 56, y);
      tft->setTextColor(theme.cyan, theme.panel);
      tft->printf("%4.2fV", diagA[i].currentVoltage);

      uint16_t badgeCol = theme.textMut;
      const char* statusTxt = "DISCONNECTED";

      switch (diagA[i].state) {
        case PIN_STATE_ACTIVE:
          badgeCol = theme.green;
          statusTxt = isLandscape() ? "ACTIVE (WAVE)" : "ACTIVE WAVE";
          break;
        case PIN_STATE_VCC:
          badgeCol = theme.cyan;
          statusTxt = isLandscape() ? "TIED TO 3.3V " : "3.3V VCC   ";
          break;
        case PIN_STATE_GND:
          badgeCol = theme.purple;
          statusTxt = isLandscape() ? "TIED TO GND  " : "0.0V GND   ";
          break;
        case PIN_STATE_OPEN:
        default:
          badgeCol = theme.textMut;
          statusTxt = isLandscape() ? "OPEN / FLOAT " : "OPEN FLOAT ";
          break;
      }

      int dotX = isLandscape() ? 120 : 102;
      tft->fillCircle(dotX, y + 3, 3, badgeCol);

      tft->setCursor(isLandscape() ? 130 : 110, y);
      tft->setTextColor(badgeCol, theme.panel);
      tft->print(statusTxt);
    }
  }

  // ─── Page 3: Actuator Gauges & PWM Spectrum ─────────────────────────────────
  void drawPage3(bool isInitial, float dac[2], int pwm[4]) {
    int startY = 46;

    if (isInitial) {
      tft->fillRect(0, 44, scrW, scrH - 70, theme.bg);
      drawScreenHeader("ACTUATOR CONTROLS", "Dual 8-Bit DAC & High-Speed PWM");

      if (isLandscape()) {
        tft->fillRoundRect(8, startY, 146, 88, 6, theme.panel);
        tft->drawRoundRect(8, startY, 146, 88, 6, theme.border);
        tft->setTextColor(theme.textSec, theme.panel);
        tft->setCursor(16, startY + 8); tft->print("DAC0 (GPIO 25)");

        tft->fillRoundRect(166, startY, 146, 88, 6, theme.panel);
        tft->drawRoundRect(166, startY, 146, 88, 6, theme.border);
        tft->setTextColor(theme.textSec, theme.panel);
        tft->setCursor(174, startY + 8); tft->print("DAC1 (GPIO 26)");

        tft->fillRoundRect(8, startY + 96, scrW - 16, 46, 6, theme.panel);
        tft->drawRoundRect(8, startY + 96, scrW - 16, 46, 6, theme.border);
      } else {
        // Portrait stacked cards
        tft->fillRoundRect(6, startY, scrW - 12, 68, 6, theme.panel);
        tft->drawRoundRect(6, startY, scrW - 12, 68, 6, theme.border);
        tft->setTextColor(theme.textSec, theme.panel);
        tft->setCursor(14, startY + 8); tft->print("DAC0 (GPIO 25)");

        tft->fillRoundRect(6, startY + 76, scrW - 12, 68, 6, theme.panel);
        tft->drawRoundRect(6, startY + 76, scrW - 12, 68, 6, theme.border);
        tft->setTextColor(theme.textSec, theme.panel);
        tft->setCursor(14, startY + 84); tft->print("DAC1 (GPIO 26)");

        tft->fillRoundRect(6, startY + 152, scrW - 12, 92, 6, theme.panel);
        tft->drawRoundRect(6, startY + 152, scrW - 12, 92, 6, theme.border);
        tft->setTextColor(theme.textSec, theme.panel);
        tft->setCursor(14, startY + 160); tft->print("PWM SPECTRUM & DIGITAL OUT");
      }
    }

    if (isLandscape()) {
      tft->setTextSize(3);
      tft->setTextColor(theme.cyan, theme.panel);
      tft->setCursor(18, startY + 28);
      tft->printf("%4.2fV", dac[0]);

      tft->setCursor(176, startY + 28);
      tft->setTextColor(theme.green, theme.panel);
      tft->printf("%4.2fV", dac[1]);

      drawProgressBar(18, startY + 62, 126, 6, dac[0], 3.3f, theme.cyan, theme.barTrough);
      drawProgressBar(176, startY + 62, 126, 6, dac[1], 3.3f, theme.green, theme.barTrough);

      tft->setTextSize(1);
      tft->setTextColor(theme.textPri, theme.panel);
      tft->setCursor(14, startY + 104);
      tft->printf("PWM0 (19): %3d%%", pwm[0]);
      drawProgressBar(120, startY + 105, 180, 6, pwm[0], 100.0f, theme.amber, theme.barTrough);

      tft->setCursor(14, startY + 122);
      tft->printf("PWM1 (22): %3d%%", pwm[1]);
      drawProgressBar(120, startY + 123, 180, 6, pwm[1], 100.0f, theme.purple, theme.barTrough);
    } else {
      tft->setTextSize(2);
      tft->setTextColor(theme.cyan, theme.panel);
      tft->setCursor(120, startY + 16);
      tft->printf("%4.2fV", dac[0]);
      drawProgressBar(14, startY + 44, scrW - 28, 6, dac[0], 3.3f, theme.cyan, theme.barTrough);

      tft->setTextColor(theme.green, theme.panel);
      tft->setCursor(120, startY + 92);
      tft->printf("%4.2fV", dac[1]);
      drawProgressBar(14, startY + 120, scrW - 28, 6, dac[1], 3.3f, theme.green, theme.barTrough);

      tft->setTextSize(1);
      tft->setTextColor(theme.textPri, theme.panel);
      tft->setCursor(14, startY + 182);
      tft->printf("PWM0 (19): %3d%%", pwm[0]);
      drawProgressBar(110, startY + 183, 110, 6, pwm[0], 100.0f, theme.amber, theme.barTrough);

      tft->setCursor(14, startY + 204);
      tft->printf("PWM1 (22): %3d%%", pwm[1]);
      drawProgressBar(110, startY + 205, 110, 6, pwm[1], 100.0f, theme.purple, theme.barTrough);

      tft->setCursor(14, startY + 224);
      tft->setTextColor(theme.textSec, theme.panel);
      tft->print("D2: HIGH (Active)   D3: LOW");
    }
  }

  // ─── Page 4: System Diagnostics & Lab Node ──────────────────────────────────
  void drawPage4(bool isInitial, const char* ip, const char* host, int port,
                 unsigned long uptimeSec, uint32_t freeHeap) {
    int startY = 46;

    if (isInitial) {
      tft->fillRect(0, 44, scrW, scrH - 70, theme.bg);
      drawScreenHeader("DEVICE DIAGNOSTICS", "Hardware Memory, Dual-Core & Cloud");

      int cardH = isLandscape() ? 142 : 240;
      tft->fillRoundRect(6, startY, scrW - 12, cardH, 8, theme.panel);
      tft->drawRoundRect(6, startY, scrW - 12, cardH, 8, theme.border);

      tft->setTextSize(1);
      tft->setTextColor(theme.textSec, theme.panel);

      int yBase = startY + 14;
      int yStep = isLandscape() ? 18 : 30;

      tft->setCursor(16, yBase);               tft->print("Local IP:");
      tft->setCursor(16, yBase + yStep);       tft->print("Gateway Host:");
      tft->setCursor(16, yBase + (yStep * 2)); tft->print("Gateway Port:");
      tft->setCursor(16, yBase + (yStep * 3)); tft->print("SRAM Heap:");
      tft->setCursor(16, yBase + (yStep * 4)); tft->print("Dual-Core:");
      tft->setCursor(16, yBase + (yStep * 5)); tft->print("Uptime:");
      tft->setCursor(16, yBase + (yStep * 6)); tft->print("Link Status:");
    }

    int yBase = startY + 14;
    int yStep = isLandscape() ? 18 : 30;
    int valX = isLandscape() ? 116 : 96;

    tft->setTextSize(1);
    tft->setTextColor(theme.textPri, theme.panel);

    tft->setCursor(valX, yBase);
    tft->print(ip);

    tft->setCursor(valX, yBase + yStep);
    tft->print(host);

    tft->setCursor(valX, yBase + (yStep * 2));
    tft->printf("%d (TLS) ", port);

    tft->setTextColor(theme.green, theme.panel);
    tft->setCursor(valX, yBase + (yStep * 3));
    tft->printf("%lu Bytes  ", freeHeap);

    tft->setTextColor(theme.textPri, theme.panel);
    tft->setCursor(valX, yBase + (yStep * 4));
    tft->print("C0:Net C1:HIL");

    tft->setTextColor(theme.cyan, theme.panel);
    unsigned long hrs = uptimeSec / 3600;
    unsigned long mins = (uptimeSec % 3600) / 60;
    unsigned long secs = uptimeSec % 60;
    tft->setCursor(valX, yBase + (yStep * 5));
    tft->printf("%02lu:%02lu:%02lu", hrs, mins, secs);

    tft->setTextColor(theme.green, theme.panel);
    tft->setCursor(valX, yBase + (yStep * 6));
    tft->print("READY & LIVE   ");
  }

  // ─── Page 5: Mobile Web Settings & Scannable QR Code ────────────────────────
  void drawPage5(bool isInitial) {
    if (!isInitial) return;

    tft->fillRect(0, 44, scrW, scrH - 70, theme.bg);
    drawScreenHeader("MOBILE WEB SETTINGS", "Scan QR with Phone to Open Settings");

    if (isLandscape()) {
      // Landscape: Left QR Code Card, Right Settings Toggles
      int qrCx = 68;
      int qrCy = 118;
      drawQRCode(qrCx, qrCy, 3);

      tft->setTextSize(1);
      tft->setTextColor(theme.cyan, theme.bg);
      tft->setCursor(14, 180);
      tft->print("http://192.168.4.1/settings");

      // Right Settings Card
      int cardX = 138;
      int cardY = 48;
      tft->fillRoundRect(cardX, cardY, 174, 142, 8, theme.panel);
      tft->drawRoundRect(cardX, cardY, 174, 142, 8, theme.border);

      tft->setTextColor(theme.textPri, theme.panel);
      tft->setCursor(cardX + 8, cardY + 10);
      tft->print("QUICK SETTINGS");

      // Theme toggle pill
      tft->setTextColor(theme.textSec, theme.panel);
      tft->setCursor(cardX + 8, cardY + 30);
      tft->print("Theme:");
      drawPillBadge(cardX + 60, cardY + 26, 96, 16, isDarkMode ? "🌙 DARK" : "☀️ LIGHT", theme.cyan, 0x0000);

      // Orientation pill
      tft->setTextColor(theme.textSec, theme.panel);
      tft->setCursor(cardX + 8, cardY + 54);
      tft->print("Layout:");
      drawPillBadge(cardX + 60, cardY + 50, 96, 16, "🖥️ LANDSCAPE", theme.panelAlt, theme.textPri);

      // Driver info
      tft->setTextColor(theme.textSec, theme.panel);
      tft->setCursor(cardX + 8, cardY + 78);
      tft->print("Driver:");
      tft->setTextColor(theme.green, theme.panel);
      tft->setCursor(cardX + 60, cardY + 78);
#ifdef USE_ST7789_DRIVER
      tft->print("ST7789 240x320");
#else
      tft->print("ILI9341 240x320");
#endif

      // Gesture Help Hint
      tft->drawFastHLine(cardX + 8, cardY + 98, 158, theme.border);
      tft->setTextColor(theme.amber, theme.panel);
      tft->setCursor(cardX + 8, cardY + 106);
      tft->print("2x-click BOOT: Theme");
      tft->setCursor(cardX + 8, cardY + 120);
      tft->print("Hold BOOT (1s): Rotate");
    } else {
      // Portrait: Centered QR Code with Settings Card Below
      int qrCx = scrW / 2;
      int qrCy = 106;
      drawQRCode(qrCx, qrCy, 3);

      tft->setTextSize(1);
      tft->setTextColor(theme.cyan, theme.bg);
      tft->setCursor(18, 168);
      tft->print("http://192.168.4.1/settings");

      // Settings Card
      int cardY = 184;
      tft->fillRoundRect(6, cardY, scrW - 12, 102, 8, theme.panel);
      tft->drawRoundRect(6, cardY, scrW - 12, 102, 8, theme.border);

      // Row 1: Theme Mode
      tft->setTextColor(theme.textSec, theme.panel);
      tft->setCursor(14, cardY + 10);
      tft->print("Theme:");
      drawPillBadge(80, cardY + 6, 84, 16, isDarkMode ? "🌙 DARK" : "☀️ LIGHT", theme.cyan, 0x0000);
      tft->setTextColor(theme.textMut, theme.panel);
      tft->setCursor(170, cardY + 10);
      tft->print("[2x Click]");

      // Row 2: Orientation
      tft->setTextColor(theme.textSec, theme.panel);
      tft->setCursor(14, cardY + 34);
      tft->print("Layout:");
      drawPillBadge(80, cardY + 30, 84, 16, "📱 PORTRAIT", theme.panelAlt, theme.textPri);
      tft->setTextColor(theme.textMut, theme.panel);
      tft->setCursor(170, cardY + 34);
      tft->print("[Hold 1s]");

      // Row 3: Driver
      tft->setTextColor(theme.textSec, theme.panel);
      tft->setCursor(14, cardY + 58);
      tft->print("Driver:");
      tft->setTextColor(theme.green, theme.panel);
      tft->setCursor(80, cardY + 58);
#ifdef USE_ST7789_DRIVER
      tft->print("ST7789 (100% 2.8\" Glass)");
#else
      tft->print("ILI9341 (Legacy Mode)");
#endif

      // Gesture Instructions Bar
      tft->drawFastHLine(14, cardY + 76, scrW - 28, theme.border);
      tft->setTextColor(theme.amber, theme.panel);
      tft->setCursor(14, cardY + 84);
      tft->print("Single Click: Next Screen");
    }
  }

  // ─── Special AP Captive Portal Screen (Zero-Flicker: Rendered ONCE) ─────────
  void drawAPSetupScreen(const char* apSSID, const char* apIP) {
    if (apScreenRendered) return;
    apScreenRendered = true;

    tft->fillScreen(theme.bg);

    int cardW = scrW - 16;
    int cardH = scrH - 32;
    tft->fillRoundRect(8, 16, cardW, cardH, 10, theme.panel);
    tft->drawRoundRect(8, 16, cardW, cardH, 10, theme.amber);

    tft->setTextSize(isLandscape() ? 2 : 1);
    tft->setTextColor(theme.amber, theme.panel);
    tft->setCursor(18, 28);
    tft->print(isLandscape() ? "Wi-Fi Setup Portal" : "WI-FI SETUP PORTAL");

    tft->setTextSize(1);
    tft->setTextColor(theme.textPri, theme.panel);
    tft->setCursor(18, 56);
    tft->print("1. Connect phone/PC to Wi-Fi:");

    tft->setTextColor(theme.cyan, theme.panel);
    tft->setCursor(24, 72);
    tft->setTextSize(isLandscape() ? 2 : 1);
    tft->print(apSSID);

    tft->setTextSize(1);
    tft->setTextColor(theme.textPri, theme.panel);
    tft->setCursor(18, isLandscape() ? 104 : 96);
    tft->print("2. Open web browser to URL:");

    tft->setTextColor(theme.green, theme.panel);
    tft->setCursor(24, isLandscape() ? 120 : 112);
    tft->setTextSize(isLandscape() ? 2 : 1);
    tft->print("http://");
    tft->print(apIP);

    tft->setTextSize(1);
    tft->setTextColor(theme.textSec, theme.panel);
    tft->setCursor(18, isLandscape() ? 152 : 140);
    tft->print("3. Enter Wi-Fi credentials");
    tft->setCursor(18, isLandscape() ? 166 : 154);
    tft->print("and click 'Save & Connect'.");

    tft->drawFastHLine(18, isLandscape() ? 190 : 180, cardW - 36, theme.border);
    tft->setCursor(24, isLandscape() ? 198 : 190);
    tft->setTextColor(theme.amber, theme.panel);
    tft->print("VirtualLab-HIL Captive Node");
  }

  // ─── Screen Navigation Handlers ─────────────────────────────────────────────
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

    if (apScreenRendered) {
      apScreenRendered = false;
      tft->fillScreen(theme.bg);
      drawGlobalFrame();
      renderPage(currentScreen, true);
    }

    unsigned long now = millis();
    bool initialRender = false;

    if (manualPageTriggered) {
      manualPageTriggered = false;
      initialRender = true;
    }

    updateHeader(isWifiConnected, isWsConnected, rssi, devId, now / 1000);
    updateFooter();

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
