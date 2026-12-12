/*
 * ==============================================================================
 * VirtualLab-HIL — DisplayOS: Modern Smartphone-Grade Mini OS for 2.4" TFT Shield
 * ==============================================================================
 * Compatible with 2.4" 8-Bit Parallel TFT LCD Shield (ILI9341 / SPFD5408, 240x320)
 * with Wi-Fi-Safe 4-Wire Resistive Touchscreen Control.
 *
 * MAJOR CAPABILITIES:
 *   1. Touch-Interactive Smartphone Tab Bar Navigation:
 *      - 4 dedicated tabs: [IN], [SCOPE], [OUT], [SET]
 *      - Tap any tab directly, swipe left/right across content, or click BOOT
 *      - Tap Oscilloscope screen to freeze/resume (HOLD / LIVE)
 *      - Interactive [Theme], [Rotate], and [Calibrate] touch buttons on Settings
 *   2. Active ADC Ingress Pin Mechanism:
 *      - Automatically discovers and displays ONLY the active ADC sensor pins (A0-A3)
 *      - Maximum 2 pins displayed with large, high-visibility voltages (Size 3 / 4)
 *      - Digital sensor inputs (D0, D1) displayed in high-contrast pills
 *   3. Zero-Flicker Differential Redraw Engine:
 *      - High-speed 8-bit parallel GPIO register bus via ParallelTFT.h
 *      - Differential progress bars, opaque text overwrites, state-cached pills
 *   4. Web-Driven & Touch-Driven Theme, Orientation & Calibration:
 *      - Genuine High-Contrast Dark Mode & Crisp Light Mode
 *      - 3-point interactive touchscreen calibration persisted to NVS Flash
 *      - Dynamic Scannable QR Code on Settings page (http://<ip>/settings)
 * ==============================================================================
 */

#ifndef DISPLAY_OS_H
#define DISPLAY_OS_H

#include <Arduino.h>
#include <Adafruit_GFX.h>
#include <time.h>
#include "qrcode.h"
#include "ParallelTFT.h"
#include "TouchDriver.h"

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

// ─── Pin Auto-Detection States ────────────────────────────────────────────────
enum PinConnectionState {
  PIN_STATE_OPEN,        // Floating / Disconnected
  PIN_STATE_ACTIVE,      // Active fluctuating signal (sine, pwm, sensor wave)
  PIN_STATE_VCC,         // Tied to +3.3V rail
  PIN_STATE_GND,         // Tied to 0.0V Ground
  PIN_STATE_DIGITAL_HI,  // Digital HIGH (1)
  PIN_STATE_DIGITAL_LO   // Digital LOW (0)
};

struct PinDiagnostic {
  float currentVoltage;
  float samples[30];
  int sampleIdx;
  int sampleCount;
  float minVoltage;
  float maxVoltage;
  float variance;
  PinConnectionState state;
  PinConnectionState candidateState;
  int candidateCount;
};

struct ActiveAdcPin {
  int index;
  char label[16];
  char subLabel[24];
  float voltage;
};

class DisplayOS {
private:
  ParallelTFT* tft;
  TouchDriver* touch;
  int csPin, rsPin, wrPin, rstPin;
  int currentRotation;
  int scrW, scrH;
  int currentScreen;
  int totalScreens;
  bool manualPageTriggered;
  bool apScreenRendered;

  // Interactive Touch UI & Calibration States
  bool scopePaused;
  bool isCalibrating;
  int calibStep;
  int calibSavedRot;
  int calibPts[3][2];
  bool touchSettingsChanged;
  bool touchCalibUpdated;

  // Theme & Inversion Engine
  bool isDarkMode;
  bool displayInverted;
  OSTheme theme;

  // Waveform Buffers for Mini Oscilloscope (Dual-Trace: Max 2 Active Channels)
  static const int SCOPE_BUFFER_SIZE = 160;
  float scopeWaveform1[SCOPE_BUFFER_SIZE];
  float scopeWaveform2[SCOPE_BUFFER_SIZE];
  int scopeWriteIdx;
  int lastScopePlotY1[240];
  int lastScopePlotY2[240];
  int lastScopePlotCount;
  char activeScopePin1[16];
  float activeScopeVal1;
  char activeScopePin2[16];
  float activeScopeVal2;
  bool hasScopeCh2;

  // Pin Diagnostics & Active Ingress Cache (A0-A3 on ADC1, D0-D1 Digital)
  PinDiagnostic diagA[4];
  int diagD[2];
  int lastActiveAdcCount;
  int lastActiveAdcIdx0;
  int lastActiveAdcIdx1;
  int lastRenderedD[2];

  // Zero-Flicker Header & Footer State Caching
  unsigned long lastHeaderUptime;
  int lastHeaderStatus;
  int lastRenderedFooterScreen;

  // Toast Banner State (Reserved for system alerts)
  char toastMessage[48];
  unsigned long toastExpiresAt;
  bool toastActive;

  // Active Connection Metadata for Dynamic QR
  char currentSSID[48];
  char currentIP[32];

public:
  DisplayOS(int cs, int rs, int wr, int rst,
            int d0, int d1, int d2, int d3,
            int d4, int d5, int d6, int d7,
            int rd = -1,
            int xpPin = 21, int xmPin = 32, int ypPin = 33, int ymPin = 22) {
    csPin = cs;
    rsPin = rs;
    wrPin = wr;
    rstPin = rst;
    tft = new ParallelTFT(cs, rs, wr, rst, d0, d1, d2, d3, d4, d5, d6, d7, rd);
    int guardPin = (ypPin == cs || xmPin == cs) ? wr : cs;
    touch = new TouchDriver(tft, guardPin, xpPin, xmPin, ypPin, ymPin);

    currentRotation = 1; // Default to Landscape (320x240)
    scrW = 320;
    scrH = 240;
    currentScreen = 0;
    totalScreens = 4;    // 0: Ingress, 1: Scope, 2: Actuators, 3: Settings/QR
    manualPageTriggered = false;
    apScreenRendered = false;

    scopePaused = false;
    isCalibrating = false;
    calibStep = 0;
    calibSavedRot = 1;
    touchSettingsChanged = false;
    touchCalibUpdated = false;

    scopeWriteIdx = 0;
    lastScopePlotCount = 0;
    toastActive = false;
    toastExpiresAt = 0;
    displayInverted = true; // 2.4" ILI9341 REV=1 panels require INVON (0x21) for true Dark/Light polarity

    lastActiveAdcCount = -1;
    lastActiveAdcIdx0 = -1;
    lastActiveAdcIdx1 = -1;
    for (int i = 0; i < 2; i++) lastRenderedD[i] = -1;
    lastHeaderUptime = 9999999;
    lastHeaderStatus = -1;
    lastRenderedFooterScreen = -1;

    strncpy(currentSSID, "VirtualLab-WiFi", sizeof(currentSSID) - 1);
    currentSSID[sizeof(currentSSID) - 1] = '\0';
    strncpy(currentIP, "192.168.4.1", sizeof(currentIP) - 1);
    currentIP[sizeof(currentIP) - 1] = '\0';

    // Default to Dark Mode
    applyTheme(true);

    for (int i = 0; i < SCOPE_BUFFER_SIZE; i++) {
      scopeWaveform1[i] = 1.65f;
      scopeWaveform2[i] = -1.0f;
    }
    for (int i = 0; i < 240; i++) {
      lastScopePlotY1[i] = -1;
      lastScopePlotY2[i] = -1;
    }
    strcpy(activeScopePin1, "A0 (VP)");
    activeScopeVal1 = 0.0f;
    activeScopePin2[0] = '\0';
    activeScopeVal2 = -1.0f;
    hasScopeCh2 = false;

    for (int i = 0; i < 4; i++) {
      diagA[i].currentVoltage = 0.0f;
      for (int s = 0; s < 30; s++) diagA[i].samples[s] = 0.0f;
      diagA[i].sampleIdx = 0;
      diagA[i].sampleCount = 0;
      diagA[i].minVoltage = 0.0f;
      diagA[i].maxVoltage = 0.0f;
      diagA[i].variance = 0.0f;
      diagA[i].state = PIN_STATE_OPEN;
      diagA[i].candidateState = PIN_STATE_OPEN;
      diagA[i].candidateCount = 0;
    }
    for (int i = 0; i < 2; i++) diagD[i] = 0;
  }

  TouchDriver* getTouch() { return touch; }
  bool isCalibratingActive() const { return isCalibrating; }
  bool consumeSettingsChanged() {
    bool v = touchSettingsChanged;
    touchSettingsChanged = false;
    return v;
  }
  bool consumeCalibrationUpdated() {
    bool v = touchCalibUpdated;
    touchCalibUpdated = false;
    return v;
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
        0x0842, // bg (#0B0F19 - Deep Space Obsidian)
        0x0000, // statusBar (#000000 - True OLED Black)
        0x1127, // panel (#131B2E - Dark Slate Card Surface)
        0x19AA, // panelAlt (#1B2335 - Dark Inset Well)
        0x29CA, // border (#283548 - Hairline Slate Border)
        0xFFFF, // textPri (#FFFFFF - Crisp Pure White)
        0x9CD3, // textSec (#94A3B8 - Slate 400 Text)
        0x632C, // textMut (#64748B - Slate 500 Muted)
        0x06FD, // cyan (#00DBFF - Neon Cyan)
        0x1704, // green (#10E572 - Vibrant iOS Emerald)
        0xFD20, // amber (#FFAA00 - Amber Accent)
        0xF968, // red (#FF2D55 - Rose / Crimson)
        0x8B7F, // purple (#8B5CF6 - Indigo Violet)
        0x1908  // barTrough (#192030 - Dark Track)
      };
    } else {
      theme = {
        false,
        0xF7BE, // bg (#F8FAFC - Crisp Off-White Canvas)
        0xFFFF, // statusBar (#FFFFFF - Pure Crisp White)
        0xFFFF, // panel (#FFFFFF - Pure White Surface Card)
        0xE73C, // panelAlt (#E2E8F0 - Soft Light Gray Inset Well)
        0xCE79, // border (#CBD5E1 - Distinct Slate 300 Border)
        0x08A3, // textPri (#0F172A - Deep Charcoal Slate 900)
        0x4A69, // textSec (#475569 - Slate 600 Text)
        0x9CD3, // textMut (#94A3B8 - Slate 400 Muted)
        0x037B, // cyan (#0284C7 - Royal Blue)
        0x14E7, // green (#16A34A - Forest Emerald)
        0xD400, // amber (#D97706 - Warm Amber)
        0xD925, // red (#DC2626 - Crimson)
        0x723C, // purple (#7C3AED - Royal Purple)
        0xDEFB  // barTrough (#DFE5EB - Soft Light Track)
      };
    }
  }

  void setTheme(bool dark) {
    applyTheme(dark);
    tft->fillScreen(theme.bg);
    lastRenderedFooterScreen = -1;
    lastActiveAdcCount = -1;
    drawGlobalFrame();
    renderPage(currentScreen, true, nullptr, nullptr, nullptr, nullptr, nullptr, "esp32", currentIP, "localhost", 443, currentSSID);
  }

  void toggleTheme() {
    setTheme(!isDarkMode);
  }

  bool getThemeMode() const {
    return isDarkMode;
  }

  void setDisplayInversion(bool invert) {
    displayInverted = invert;
    tft->invertDisplay(displayInverted);
  }

  bool getDisplayInversion() const {
    return displayInverted;
  }

  // ─── Orientation Switching ──────────────────────────────────────────────────
  void setOrientation(int rot) {
    currentRotation = rot;
    tft->setRotation(currentRotation);
    scrW = tft->width();
    scrH = tft->height();
    tft->fillScreen(theme.bg);
    lastRenderedFooterScreen = -1;
    lastActiveAdcCount = -1;
    drawGlobalFrame();
    renderPage(currentScreen, true, nullptr, nullptr, nullptr, nullptr, nullptr, "esp32", currentIP, "localhost", 443, currentSSID);
  }

  void toggleOrientation() {
    int nextRot = isLandscape() ? 0 : 1;
    setOrientation(nextRot);
  }

  // ─── Initialization & Hardware Boot ─────────────────────────────────────────
  void begin(int rotation = 1) {
    currentRotation = rotation;

    tft->begin();
    tft->invertDisplay(displayInverted);
    tft->setRotation(currentRotation);

    scrW = tft->width();
    scrH = tft->height();

    tft->fillScreen(theme.bg);
    drawBootSplash();
    delay(2000);

    tft->fillScreen(theme.bg);
    drawGlobalFrame();
    renderPage(currentScreen, true);
  }

  // ─── Vector Graphics & Icons ────────────────────────────────────────────────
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

  // ─── Zero-Flicker Differential Progress Bar ─────────────────────────────────
  // Fills up to fillW and updates remainder with trackCol without erasing the track
  void drawProgressBar(int x, int y, int w, int h, float val, float maxVal, uint16_t fillCol, uint16_t trackCol) {
    int fillW = constrain((int)((val / (maxVal > 0 ? maxVal : 1.0f)) * w), 0, w);
    if (fillW > 0) {
      tft->fillRect(x, y, fillW, h, fillCol);
    }
    if (fillW < w) {
      tft->fillRect(x + fillW, y, w - fillW, h, trackCol);
    }
  }

  // ─── Dynamic QR Code Generator ──────────────────────────────────────────────
  void drawDynamicQRCode(const char* url, int cx, int cy, int modulePx = 3) {
    QRCode qrcode;
    uint8_t qrcodeBytes[140];
    int8_t err = qrcode_initText(&qrcode, qrcodeBytes, 3, ECC_LOW, url);
    if (err != 0) {
      err = qrcode_initText(&qrcode, qrcodeBytes, 4, ECC_LOW, url);
    }
    if (err != 0) {
      tft->fillRect(cx - 40, cy - 40, 80, 80, theme.panel);
      tft->setTextColor(theme.red, theme.panel);
      tft->setTextSize(1);
      tft->setCursor(cx - 26, cy - 4);
      tft->print("QR Too Long");
      return;
    }

    int qrSize = qrcode.size;
    int totalPx = qrSize * modulePx;
    int quietZone = 3 * modulePx;
    int cardW = totalPx + (quietZone * 2);
    int cardH = cardW;
    int cardX = cx - (cardW / 2);
    int cardY = cy - (cardH / 2);

    // Pure white rounded card surface for optimal optical scanner read rate
    tft->fillRoundRect(cardX, cardY, cardW, cardH, 6, 0xFFFF);
    tft->drawRoundRect(cardX, cardY, cardW, cardH, 6, theme.border);

    int startX = cardX + quietZone;
    int startY = cardY + quietZone;

    for (uint8_t r = 0; r < qrSize; r++) {
      for (uint8_t c = 0; c < qrSize; c++) {
        if (qrcode_getModule(&qrcode, c, r)) {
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
    tft->print("Hardware-in-the-Loop v2.6");

    tft->setTextColor(theme.green, theme.panel);
    tft->setCursor(boxX + 18, boxY + (isLandscape() ? 96 : 108));
    tft->print("Initializing Mobile OS...");

    int barW = boxW - 36;
    int barY = boxY + (isLandscape() ? 116 : 144);
    tft->fillRoundRect(boxX + 18, barY, barW, 6, 3, theme.barTrough);
    for (int w = 0; w <= barW; w += 8) {
      tft->fillRoundRect(boxX + 18, barY, w, 6, 3, theme.cyan);
      delay(35);
    }
  }

  // ─── Modern Smartphone Status Bar (Top 20px) ────────────────────────────────
  void drawGlobalFrame() {
    tft->fillRect(0, 0, scrW, 20, theme.statusBar);
    tft->drawFastHLine(0, 19, scrW, theme.border);

    tft->setTextSize(1);
    tft->setTextColor(theme.textPri, theme.statusBar);
    tft->setCursor(8, 6);
    tft->print("00:00");

    tft->setTextColor(theme.cyan, theme.statusBar);
    tft->setCursor(isLandscape() ? 120 : 66, 6);
    tft->print(isLandscape() ? "VIRTUALLAB-HIL NODE" : "VL-HIL 2.4\"");

    // Force draw tab bar on frame init
    updateFooter(true);
  }

  void updateHeader(bool isWifiConnected, bool isWsConnected, int rssi, const char* devId, unsigned long uptimeSec) {
    int currentStatus = isWsConnected ? 2 : (isWifiConnected ? 1 : 0);

    // Zero-Flicker: Only update clock when second changes, and status dot when state changes
    if (uptimeSec == lastHeaderUptime && currentStatus == lastHeaderStatus) {
      return;
    }
    lastHeaderUptime = uptimeSec;
    lastHeaderStatus = currentStatus;

    tft->setTextSize(1);

    // 1. Live Real-Time Clock / Uptime Ticker
    time_t nowTime = time(nullptr);
    struct tm timeinfo;
    char timeBuf[12];
    if (nowTime > 1600000000 && localtime_r(&nowTime, &timeinfo)) {
      snprintf(timeBuf, sizeof(timeBuf), "%02d:%02d   ", timeinfo.tm_hour, timeinfo.tm_min);
    } else {
      unsigned long m = (uptimeSec / 60) % 60;
      unsigned long s = uptimeSec % 60;
      snprintf(timeBuf, sizeof(timeBuf), "%02lu:%02lu   ", m, s);
    }
    tft->setTextColor(theme.textPri, theme.statusBar);
    tft->setCursor(8, 6);
    tft->print(timeBuf);

    // 2. Wi-Fi Signal Bars + Connection Status Dot
    int rightX = scrW - 68;
    drawWifiIcon(rightX, 4, isWifiConnected ? rssi : -100, isWifiConnected ? theme.green : theme.amber);

    uint16_t statusCol;
    const char* statusTxt;
    if (isWsConnected) {
      statusCol = theme.green;
      statusTxt = "LIVE";
    } else if (isWifiConnected) {
      statusCol = theme.amber;
      statusTxt = "SYNC";
    } else {
      statusCol = theme.red;
      statusTxt = "OFFL";
    }

    int dotX = rightX + 22;
    tft->fillCircle(dotX, 9, 3, statusCol);

    tft->setTextColor(statusCol, theme.statusBar);
    tft->setCursor(dotX + 6, 6);
    tft->print(statusTxt);
  }

  // ─── Modern Smartphone Tab Icons ────────────────────────────────────────────
  void drawTabIconIngress(int cx, int cy, uint16_t col) {
    // Sensor input probe arrow ->|
    tft->drawFastVLine(cx + 4, cy - 4, 9, col);
    tft->drawFastHLine(cx - 5, cy, 7, col);
    tft->drawLine(cx - 1, cy - 3, cx + 2, cy, col);
    tft->drawLine(cx - 1, cy + 3, cx + 2, cy, col);
  }

  void drawTabIconScope(int cx, int cy, uint16_t col) {
    // Waveform trace _/\_/\_
    tft->drawLine(cx - 6, cy + 2, cx - 3, cy - 3, col);
    tft->drawLine(cx - 3, cy - 3, cx, cy + 3, col);
    tft->drawLine(cx, cy + 3, cx + 3, cy - 3, col);
    tft->drawLine(cx + 3, cy - 3, cx + 6, cy + 2, col);
  }

  void drawTabIconActuator(int cx, int cy, uint16_t col) {
    // Output actuator arrow |->
    tft->drawFastVLine(cx - 5, cy - 4, 9, col);
    tft->drawFastHLine(cx - 3, cy, 7, col);
    tft->drawLine(cx + 1, cy - 3, cx + 4, cy, col);
    tft->drawLine(cx + 1, cy + 3, cx + 4, cy, col);
  }

  void drawTabIconSettings(int cx, int cy, uint16_t col) {
    // 2x2 QR / Settings grid icon
    tft->drawRect(cx - 5, cy - 5, 4, 4, col);
    tft->drawRect(cx + 1, cy - 5, 4, 4, col);
    tft->drawRect(cx - 5, cy + 1, 4, 4, col);
    tft->fillRect(cx + 1, cy + 1, 4, 4, col);
  }

  void drawTabIcon(int tabIndex, int cx, int cy, uint16_t col) {
    switch (tabIndex) {
      case 0: drawTabIconIngress(cx, cy, col); break;
      case 1: drawTabIconScope(cx, cy, col); break;
      case 2: drawTabIconActuator(cx, cy, col); break;
      case 3: drawTabIconSettings(cx, cy, col); break;
    }
  }

  // ─── Modern Smartphone Bottom Tab Bar (Height: 28px) ────────────────────────
  void updateFooter(bool forceRedraw = false) {
    int navY = scrH - 28;

    // Toast Override Banner (Only when active system toast exists)
    if (toastActive && millis() < toastExpiresAt) {
      tft->fillRoundRect(6, navY + 3, scrW - 12, 22, 6, theme.amber);
      tft->setTextColor(0x0000, theme.amber);
      tft->setTextSize(1);
      tft->setCursor(12, navY + 9);
      tft->print(toastMessage);
      lastRenderedFooterScreen = -2;
      return;
    } else if (toastActive) {
      toastActive = false;
      forceRedraw = true;
    }

    // Zero-Flicker: Only redraw tab bar when switching tabs or forced!
    if (!forceRedraw && currentScreen == lastRenderedFooterScreen) {
      return;
    }
    lastRenderedFooterScreen = currentScreen;

    tft->fillRect(0, navY, scrW, 28, theme.statusBar);
    tft->drawFastHLine(0, navY, scrW, theme.border);

    int tabW = scrW / totalScreens; // 60px in Portrait, 80px in Landscape
    const char* tabLabels[4] = { "IN", "SCOPE", "OUT", "SET" };

    for (int p = 0; p < totalScreens; p++) {
      int tabX = p * tabW;
      int cx = tabX + (tabW / 2);
      int cy = navY + 14;
      bool isActive = (p == currentScreen);

      if (isActive) {
        // Active Tab: Connected pill with top accent line
        tft->fillRoundRect(tabX + 3, navY + 3, tabW - 6, 22, 6, theme.panelAlt);
        tft->drawRoundRect(tabX + 3, navY + 3, tabW - 6, 22, 6, theme.border);
        tft->drawFastHLine(tabX + 8, navY, tabW - 16, theme.cyan);
        tft->drawFastHLine(tabX + 8, navY + 1, tabW - 16, theme.cyan);

        int iconOffset = (tabW > 65) ? 18 : 12;
        drawTabIcon(p, cx - iconOffset, cy, theme.cyan);

        tft->setTextSize(1);
        tft->setTextColor(theme.textPri, theme.panelAlt);
        tft->setCursor(cx - (iconOffset - 12), cy - 3);
        tft->print(tabLabels[p]);
      } else {
        // Inactive Tab: Centered muted icon
        drawTabIcon(p, cx, cy, theme.textMut);
      }
    }
  }

  // ─── Clean Header (Single Title, No Subheadings) ────────────────────────────
  void drawScreenHeader(const char* title) {
    int appY = 20;
    int h = 22;
    tft->fillRect(0, appY, scrW, h, theme.bg);
    tft->drawFastHLine(0, appY + h - 1, scrW, theme.border);

    tft->setTextSize(1);
    tft->setTextColor(theme.cyan, theme.bg);
    tft->setCursor(8, appY + 6);
    tft->print("● ");
    tft->setTextColor(theme.textPri, theme.bg);
    tft->print(title);
  }

  void notifyEvent(const char* msg) {
    strncpy(toastMessage, msg, sizeof(toastMessage) - 1);
    toastMessage[sizeof(toastMessage) - 1] = '\0';
    toastExpiresAt = millis() + 2000;
    toastActive = true;
  }

  void feedScopeSample(float val1, float val2 = -1.0f) {
    if (scopePaused) return;
    scopeWaveform1[scopeWriteIdx] = constrain(val1, 0.0f, 3.3f);
    scopeWaveform2[scopeWriteIdx] = (val2 >= 0.0f) ? constrain(val2, 0.0f, 3.3f) : -1.0f;
    scopeWriteIdx = (scopeWriteIdx + 1) % SCOPE_BUFFER_SIZE;
  }

  void toggleScopePause() {
    scopePaused = !scopePaused;
    if (currentScreen == 1) {
      renderPage(1, true);
    }
  }

  bool isScopePaused() const {
    return scopePaused;
  }

  void setActiveScopePins(const char* pin1, float val1, const char* pin2 = nullptr, float val2 = -1.0f) {
    if (pin1 && pin1[0]) {
      strncpy(activeScopePin1, pin1, sizeof(activeScopePin1) - 1);
      activeScopePin1[sizeof(activeScopePin1) - 1] = '\0';
    } else {
      strcpy(activeScopePin1, "A0 (VP)");
    }
    activeScopeVal1 = val1;

    if (pin2 && pin2[0] && val2 >= 0.0f) {
      hasScopeCh2 = true;
      strncpy(activeScopePin2, pin2, sizeof(activeScopePin2) - 1);
      activeScopePin2[sizeof(activeScopePin2) - 1] = '\0';
      activeScopeVal2 = val2;
    } else {
      hasScopeCh2 = false;
      activeScopePin2[0] = '\0';
      activeScopeVal2 = -1.0f;
    }
  }

  // ─── Rock-Solid Pin Diagnostics DSP (No Flapping or Bouncing) ──────────────
  void feedInputDiagnostics(float a0, float a1, float a2, float a3, int d0, int d1) {
    float a[4] = { a0, a1, a2, a3 };
    for (int i = 0; i < 4; i++) {
      diagA[i].currentVoltage = a[i];
      diagA[i].samples[diagA[i].sampleIdx] = a[i];
      diagA[i].sampleIdx = (diagA[i].sampleIdx + 1) % 30;
      if (diagA[i].sampleCount < 30) diagA[i].sampleCount++;

      float vMin = diagA[i].samples[0];
      float vMax = diagA[i].samples[0];
      for (int s = 1; s < diagA[i].sampleCount; s++) {
        if (diagA[i].samples[s] < vMin) vMin = diagA[i].samples[s];
        if (diagA[i].samples[s] > vMax) vMax = diagA[i].samples[s];
      }
      diagA[i].minVoltage = vMin;
      diagA[i].maxVoltage = vMax;
      diagA[i].variance = vMax - vMin;

      PinConnectionState rawCandidate = PIN_STATE_OPEN;
      if (diagA[i].sampleCount >= 10) {
        if (vMax < 0.08f && diagA[i].variance < 0.06f) {
          rawCandidate = PIN_STATE_GND;
        } else if (vMin > 3.15f && diagA[i].variance < 0.06f) {
          rawCandidate = PIN_STATE_VCC;
        } else if (diagA[i].variance >= 0.45f) {
          rawCandidate = PIN_STATE_ACTIVE;
        } else {
          rawCandidate = PIN_STATE_OPEN;
        }
      }

      if (rawCandidate == diagA[i].candidateState) {
        diagA[i].candidateCount++;
        if (diagA[i].candidateCount >= 10) {
          diagA[i].state = rawCandidate;
        }
      } else {
        diagA[i].candidateState = rawCandidate;
        diagA[i].candidateCount = 1;
      }
    }
    diagD[0] = d0; diagD[1] = d1;
  }

  // ─── Active ADC Ingress Pin Detection Algorithm ─────────────────────────────
  // Discovers up to 2 actively connected/driven ADC1 pins (A0-A3). Falls back to A0.
  int getActiveAdcPins(float a[4], ActiveAdcPin activePins[2]) {
    const char* pinNames[4]   = { "A0 (VP)", "A1 (VN)", "A2 (34)", "A3 (35)" };
    const char* pinDetails[4] = { "GPIO 36 / ADC1_0", "GPIO 39 / ADC1_3", "GPIO 34 / ADC1_6", "GPIO 35 / ADC1_7" };
    int count = 0;

    for (int i = 0; i < 4; i++) {
      bool isActive = (diagA[i].state == PIN_STATE_ACTIVE ||
                       diagA[i].state == PIN_STATE_VCC ||
                       (a[i] > 0.18f && diagA[i].state != PIN_STATE_OPEN) ||
                       (diagA[i].variance >= 0.25f));
      if (isActive) {
        activePins[count].index = i;
        strncpy(activePins[count].label, pinNames[i], sizeof(activePins[count].label) - 1);
        activePins[count].label[sizeof(activePins[count].label) - 1] = '\0';
        strncpy(activePins[count].subLabel, pinDetails[i], sizeof(activePins[count].subLabel) - 1);
        activePins[count].subLabel[sizeof(activePins[count].subLabel) - 1] = '\0';
        activePins[count].voltage = a[i];
        count++;
        if (count >= 2) break; // Maximum 2 active ADC pins
      }
    }

    if (count == 0) {
      activePins[0].index = 0;
      strncpy(activePins[0].label, pinNames[0], sizeof(activePins[0].label) - 1);
      activePins[0].label[sizeof(activePins[0].label) - 1] = '\0';
      strncpy(activePins[0].subLabel, pinDetails[0], sizeof(activePins[0].subLabel) - 1);
      activePins[0].subLabel[sizeof(activePins[0].subLabel) - 1] = '\0';
      activePins[0].voltage = a[0];
      count = 1;
    }
    return count;
  }

  // ─── Page 0: Sensor Ingress Inputs (Active ADC Pins Only, Max 2 + D0/D1)
  void drawPage0(bool isInitial, float a[4], int d[2]) {
    ActiveAdcPin activePins[2];
    int activeCount = getActiveAdcPins(a, activePins);

    bool layoutChanged = false;
    if (activeCount != lastActiveAdcCount ||
        activePins[0].index != lastActiveAdcIdx0 ||
        (activeCount > 1 && activePins[1].index != lastActiveAdcIdx1)) {
      layoutChanged = true;
      lastActiveAdcCount = activeCount;
      lastActiveAdcIdx0 = activePins[0].index;
      lastActiveAdcIdx1 = (activeCount > 1) ? activePins[1].index : -1;
    }

    if (isInitial || layoutChanged) {
      tft->fillRect(0, 42, scrW, scrH - 70, theme.bg);
      drawScreenHeader("SENSOR INGRESS");

      if (isLandscape()) {
        int leftW = 166;
        if (activeCount == 1) {
          tft->fillRoundRect(6, 46, leftW, 160, 6, theme.panel);
          tft->drawRoundRect(6, 46, leftW, 160, 6, theme.border);
          tft->setTextSize(1);
          tft->setTextColor(theme.cyan, theme.panel);
          tft->setCursor(14, 56);
          tft->print(activePins[0].label);
          tft->setTextColor(theme.textSec, theme.panel);
          tft->setCursor(14, 68);
          tft->print(activePins[0].subLabel);
        } else {
          for (int c = 0; c < 2; c++) {
            int cy = 46 + (c * 82);
            tft->fillRoundRect(6, cy, leftW, 76, 6, theme.panel);
            tft->drawRoundRect(6, cy, leftW, 76, 6, theme.border);
            tft->setTextSize(1);
            tft->setTextColor(c == 0 ? theme.cyan : theme.green, theme.panel);
            tft->setCursor(14, cy + 8);
            tft->print(activePins[c].label);
          }
        }

        int rightX = 178;
        int rightW = scrW - 184;
        tft->fillRoundRect(rightX, 46, rightW, 160, 6, theme.panel);
        tft->drawRoundRect(rightX, 46, rightW, 160, 6, theme.border);
        tft->setTextSize(1);
        tft->setTextColor(theme.textSec, theme.panel);
        tft->setCursor(rightX + 10, 56);
        tft->print("DIGITAL INPUTS");
      } else {
        if (activeCount == 1) {
          tft->fillRoundRect(6, 46, scrW - 12, 126, 8, theme.panel);
          tft->drawRoundRect(6, 46, scrW - 12, 126, 8, theme.border);

          drawVoltIcon(14, 56, theme.amber);
          tft->setTextSize(1);
          tft->setTextColor(theme.cyan, theme.panel);
          tft->setCursor(26, 56);
          tft->print(activePins[0].label);

          tft->setTextColor(theme.textSec, theme.panel);
          tft->setCursor(26, 68);
          tft->print(activePins[0].subLabel);

          drawPillBadge(scrW - 84, 52, 70, 16, "ACTIVE IN", theme.green, 0x0000);
        } else {
          for (int c = 0; c < 2; c++) {
            int cy = 46 + (c * 66);
            tft->fillRoundRect(6, cy, scrW - 12, 60, 6, theme.panel);
            tft->drawRoundRect(6, cy, scrW - 12, 60, 6, theme.border);

            drawVoltIcon(14, cy + 10, theme.amber);
            tft->setTextSize(1);
            tft->setTextColor(c == 0 ? theme.cyan : theme.green, theme.panel);
            tft->setCursor(26, cy + 10);
            tft->print(activePins[c].label);

            tft->setTextColor(theme.textSec, theme.panel);
            tft->setCursor(26, cy + 22);
            tft->print(activePins[c].subLabel);
          }
        }

        int digY = (activeCount == 1) ? 178 : 182;
        int digH = 104;
        tft->fillRoundRect(6, digY, scrW - 12, digH, 6, theme.panel);
        tft->drawRoundRect(6, digY, scrW - 12, digH, 6, theme.border);

        tft->setTextSize(1);
        tft->setTextColor(theme.textSec, theme.panel);
        tft->setCursor(14, digY + 8);
        tft->print("DIGITAL SENSOR INPUTS (0 / 1)");
      }

      for (int i = 0; i < 2; i++) lastRenderedD[i] = -1;
    }

    // Dynamic Zero-Flicker Overwrite
    if (isLandscape()) {
      int leftW = 166;
      if (activeCount == 1) {
        tft->setTextSize(4);
        tft->setTextColor(theme.textPri, theme.panel);
        tft->setCursor(14, 96);
        tft->printf("%4.2fV", activePins[0].voltage);
        drawProgressBar(14, 150, leftW - 28, 8, activePins[0].voltage, 3.3f, theme.cyan, theme.barTrough);
      } else {
        for (int c = 0; c < 2; c++) {
          int cy = 46 + (c * 82);
          tft->setTextSize(3);
          tft->setTextColor(theme.textPri, theme.panel);
          tft->setCursor(14, cy + 26);
          tft->printf("%4.2fV", activePins[c].voltage);
          drawProgressBar(14, cy + 56, leftW - 28, 6, activePins[c].voltage, 3.3f, c == 0 ? theme.cyan : theme.green, theme.barTrough);
        }
      }

      const char* dLabels[2] = { "D0 (13)", "D1 (2)" };
      int rightX = 178;
      int rightW = scrW - 184;
      for (int i = 0; i < 2; i++) {
        if (d[i] != lastRenderedD[i] || isInitial || layoutChanged) {
          lastRenderedD[i] = d[i];
          int dx = rightX + 10;
          int dy = 74 + (i * 62);
          bool isHigh = (d[i] == 1);
          uint16_t c = isHigh ? theme.green : theme.panelAlt;
          tft->fillRoundRect(dx, dy, rightW - 20, 52, 6, c);
          tft->setTextColor(isHigh ? 0x0000 : theme.textMut, c);
          tft->setTextSize(1);
          tft->setCursor(dx + 10, dy + 8);
          tft->print(dLabels[i]);
          tft->setTextSize(3);
          tft->setCursor(dx + 44, dy + 18);
          tft->print(isHigh ? "1" : "0");
        }
      }
    } else {
      // Portrait Mode
      if (activeCount == 1) {
        tft->setTextSize(4);
        tft->setTextColor(theme.textPri, theme.panel);
        tft->setCursor(34, 88);
        tft->printf("%4.2fV", activePins[0].voltage);
        drawProgressBar(14, 136, scrW - 28, 8, activePins[0].voltage, 3.3f, theme.cyan, theme.barTrough);
      } else {
        for (int c = 0; c < 2; c++) {
          int cy = 46 + (c * 66);
          tft->setTextSize(3);
          tft->setTextColor(theme.textPri, theme.panel);
          tft->setCursor(96, cy + 18);
          tft->printf("%4.2fV", activePins[c].voltage);
          drawProgressBar(14, cy + 48, scrW - 28, 6, activePins[c].voltage, 3.3f, c == 0 ? theme.cyan : theme.green, theme.barTrough);
        }
      }

      const char* dLabels[2] = { "D0 (GPIO 13)", "D1 (GPIO 2)" };
      int digY = (activeCount == 1) ? 178 : 182;
      int cardW = (scrW - 32) / 2;
      for (int i = 0; i < 2; i++) {
        if (d[i] != lastRenderedD[i] || isInitial || layoutChanged) {
          lastRenderedD[i] = d[i];
          int dx = 12 + (i * (cardW + 8));
          int dy = digY + 26;
          bool isHigh = (d[i] == 1);
          uint16_t c = isHigh ? theme.green : theme.panelAlt;
          tft->fillRoundRect(dx, dy, cardW, 66, 6, c);

          tft->setTextColor(isHigh ? 0x0000 : theme.textMut, c);
          tft->setTextSize(1);
          tft->setCursor(dx + 10, dy + 8);
          tft->print(dLabels[i]);

          tft->setTextSize(3);
          tft->setCursor(dx + (cardW / 2) - 8, dy + 28);
          tft->print(isHigh ? "1" : "0");
        }
      }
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
      tft->fillRect(0, 42, scrW, scrH - 70, theme.bg);
      drawScreenHeader("WAVEFORM STUDIO");
      drawPillBadge(scrW - 56, 23, 48, 15, scopePaused ? "HOLD" : "LIVE",
                    scopePaused ? theme.amber : theme.green, 0x0000);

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

      // Measurement Cards (Channel & Pin Badges only)
      if (isLandscape()) {
        int panX = 216;
        tft->fillRoundRect(panX, scopeY, 96, scopeH, 6, theme.panel);
        tft->drawRoundRect(panX, scopeY, 96, scopeH, 6, theme.border);
      } else {
        int panY = scopeY + scopeH + 8;
        tft->fillRoundRect(6, panY, scrW - 12, 94, 6, theme.panel);
        tft->drawRoundRect(6, panY, scrW - 12, 94, 6, theme.border);
      }

      for (int i = 0; i < 240; i++) {
        lastScopePlotY1[i] = -1;
        lastScopePlotY2[i] = -1;
      }
      lastScopePlotCount = 0;
    }

    if (scopePaused && !isInitial) {
      return; // Waveform frozen on screen until user taps again
    }

    int plotPoints = min(scopeW - 4, SCOPE_BUFFER_SIZE);
    uint16_t scopeBg = theme.isDark ? 0x0000 : 0xFFFF;

    // Erase prior traces
    for (int i = 0; i < lastScopePlotCount - 1; i++) {
      if (lastScopePlotY1[i] >= 0 && lastScopePlotY1[i + 1] >= 0) {
        tft->drawLine(scopeX + 2 + i, lastScopePlotY1[i], scopeX + 2 + i + 1, lastScopePlotY1[i + 1], scopeBg);
      }
      if (lastScopePlotY2[i] >= 0 && lastScopePlotY2[i + 1] >= 0) {
        tft->drawLine(scopeX + 2 + i, lastScopePlotY2[i], scopeX + 2 + i + 1, lastScopePlotY2[i + 1], scopeBg);
      }
    }

    // Center Reference Line
    tft->drawFastHLine(scopeX + 1, scopeY + (scopeH / 2), scopeW - 2, theme.border);

    int prevPx1 = 0, prevPy1 = 0;
    int prevPx2 = 0, prevPy2 = 0;

    for (int i = 0; i < plotPoints; i++) {
      int bufIdx = (scopeWriteIdx - plotPoints + i + SCOPE_BUFFER_SIZE) % SCOPE_BUFFER_SIZE;
      int px = scopeX + 2 + i;

      // Plot Channel 1 (Green)
      float s1 = scopeWaveform1[bufIdx];
      int py1 = scopeY + scopeH - 4 - (int)((s1 / 3.3f) * (scopeH - 8));
      py1 = constrain(py1, scopeY + 2, scopeY + scopeH - 2);
      if (i > 0) tft->drawLine(prevPx1, prevPy1, px, py1, theme.green);
      prevPx1 = px;
      prevPy1 = py1;
      lastScopePlotY1[i] = py1;

      // Plot Channel 2 (Amber) if active
      float s2 = scopeWaveform2[bufIdx];
      if (hasScopeCh2 && s2 >= 0.0f) {
        int py2 = scopeY + scopeH - 4 - (int)((s2 / 3.3f) * (scopeH - 8));
        py2 = constrain(py2, scopeY + 2, scopeY + scopeH - 2);
        if (i > 0) tft->drawLine(prevPx2, prevPy2, px, py2, theme.amber);
        prevPx2 = px;
        prevPy2 = py2;
        lastScopePlotY2[i] = py2;
      } else {
        lastScopePlotY2[i] = -1;
      }
    }
    lastScopePlotCount = plotPoints;

    // Display Channel Info & Pin Names
    if (isLandscape()) {
      int panX = 216;
      if (!hasScopeCh2) {
        tft->fillRoundRect(panX + 8, scopeY + 12, 80, 22, 4, theme.green);
        tft->setTextColor(0x0000, theme.green);
        tft->setTextSize(1);
        tft->setCursor(panX + 16, scopeY + 19);
        tft->print("CH1 ACTIVE");

        tft->setTextColor(theme.cyan, theme.panel);
        tft->setTextSize(1);
        tft->setCursor(panX + 8, scopeY + 44);
        tft->print(activeScopePin1);

        tft->setTextColor(theme.textPri, theme.panel);
        tft->setTextSize(2);
        tft->setCursor(panX + 8, scopeY + 68);
        tft->printf("%4.2fV", activeScopeVal1);
      } else {
        // Ch 1
        tft->fillRoundRect(panX + 6, scopeY + 8, 42, 16, 3, theme.green);
        tft->setTextColor(0x0000, theme.green);
        tft->setTextSize(1);
        tft->setCursor(panX + 10, scopeY + 12);
        tft->print("CH 1");

        tft->setTextColor(theme.cyan, theme.panel);
        tft->setCursor(panX + 6, scopeY + 28);
        tft->print(activeScopePin1);

        tft->setTextColor(theme.textPri, theme.panel);
        tft->setTextSize(2);
        tft->setCursor(panX + 6, scopeY + 40);
        tft->printf("%4.2fV", activeScopeVal1);

        // Ch 2
        tft->fillRoundRect(panX + 6, scopeY + 74, 42, 16, 3, theme.amber);
        tft->setTextColor(0x0000, theme.amber);
        tft->setTextSize(1);
        tft->setCursor(panX + 10, scopeY + 78);
        tft->print("CH 2");

        tft->setTextColor(theme.amber, theme.panel);
        tft->setCursor(panX + 6, scopeY + 94);
        tft->print(activeScopePin2);

        tft->setTextColor(theme.textPri, theme.panel);
        tft->setTextSize(2);
        tft->setCursor(panX + 6, scopeY + 106);
        tft->printf("%4.2fV", activeScopeVal2);
      }
    } else {
      // Portrait Mode
      int panY = scopeY + scopeH + 8;
      if (!hasScopeCh2) {
        tft->fillRoundRect(14, panY + 12, 54, 22, 4, theme.green);
        tft->setTextColor(0x0000, theme.green);
        tft->setTextSize(1);
        tft->setCursor(22, panY + 19);
        tft->print("CH 1");

        tft->setTextColor(theme.cyan, theme.panel);
        tft->setTextSize(2);
        tft->setCursor(76, panY + 15);
        tft->print(activeScopePin1);

        tft->setTextColor(theme.textPri, theme.panel);
        tft->setTextSize(3);
        tft->setCursor(56, panY + 46);
        tft->printf("%4.2fV", activeScopeVal1);
      } else {
        // Row 1: Ch 1
        tft->fillRoundRect(14, panY + 10, 48, 18, 4, theme.green);
        tft->setTextColor(0x0000, theme.green);
        tft->setTextSize(1);
        tft->setCursor(20, panY + 15);
        tft->print("CH 1");

        tft->setTextColor(theme.cyan, theme.panel);
        tft->setTextSize(1);
        tft->setCursor(70, panY + 15);
        tft->print(activeScopePin1);

        tft->setTextColor(theme.textPri, theme.panel);
        tft->setTextSize(2);
        tft->setCursor(154, panY + 11);
        tft->printf("%4.2fV", activeScopeVal1);

        tft->drawFastHLine(14, panY + 46, scrW - 28, theme.border);

        // Row 2: Ch 2
        tft->fillRoundRect(14, panY + 56, 48, 18, 4, theme.amber);
        tft->setTextColor(0x0000, theme.amber);
        tft->setTextSize(1);
        tft->setCursor(20, panY + 61);
        tft->print("CH 2");

        tft->setTextColor(theme.amber, theme.panel);
        tft->setTextSize(1);
        tft->setCursor(70, panY + 61);
        tft->print(activeScopePin2);

        tft->setTextColor(theme.textPri, theme.panel);
        tft->setTextSize(2);
        tft->setCursor(154, panY + 57);
        tft->printf("%4.2fV", activeScopeVal2);
      }
    }
  }

  // ─── Page 2: Actuator Outputs (Large, Distance-Visible Displays) ────────────
  void drawPage2(bool isInitial, float dac[2], int pwm[4]) {
    int startY = 46;

    if (isInitial) {
      tft->fillRect(0, 42, scrW, scrH - 70, theme.bg);
      drawScreenHeader("ACTUATOR OUTPUTS");

      if (isLandscape()) {
        tft->fillRoundRect(8, startY, 146, 88, 6, theme.panel);
        tft->drawRoundRect(8, startY, 146, 88, 6, theme.border);
        tft->setTextColor(theme.textSec, theme.panel);
        tft->setTextSize(1);
        tft->setCursor(16, startY + 8); tft->print("DAC0 (GPIO 25)");

        tft->fillRoundRect(166, startY, 146, 88, 6, theme.panel);
        tft->drawRoundRect(166, startY, 146, 88, 6, theme.border);
        tft->setTextColor(theme.textSec, theme.panel);
        tft->setCursor(174, startY + 8); tft->print("DAC1 (GPIO 26)");

        tft->fillRoundRect(8, startY + 96, scrW - 16, 46, 6, theme.panel);
        tft->drawRoundRect(8, startY + 96, scrW - 16, 46, 6, theme.border);
      } else {
        // Portrait stacked cards with large displays
        tft->fillRoundRect(6, startY, scrW - 12, 68, 6, theme.panel);
        tft->drawRoundRect(6, startY, scrW - 12, 68, 6, theme.border);
        tft->setTextColor(theme.textSec, theme.panel);
        tft->setTextSize(1);
        tft->setCursor(14, startY + 8); tft->print("DAC0 (GPIO 25)");

        tft->fillRoundRect(6, startY + 76, scrW - 12, 68, 6, theme.panel);
        tft->drawRoundRect(6, startY + 76, scrW - 12, 68, 6, theme.border);
        tft->setTextColor(theme.textSec, theme.panel);
        tft->setCursor(14, startY + 84); tft->print("DAC1 (GPIO 26)");

        tft->fillRoundRect(6, startY + 152, scrW - 12, 92, 6, theme.panel);
        tft->drawRoundRect(6, startY + 152, scrW - 12, 92, 6, theme.border);
        tft->setTextColor(theme.textSec, theme.panel);
        tft->setCursor(14, startY + 160); tft->print("PWM ACTUATOR SIGNALS");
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
      tft->printf("PWM0 (5):  %3d%%", pwm[0]);
      drawProgressBar(120, startY + 105, 180, 6, pwm[0], 100.0f, theme.amber, theme.barTrough);

      tft->setCursor(14, startY + 122);
      tft->printf("PWM1 (23): %3d%%", pwm[1]);
      drawProgressBar(120, startY + 123, 180, 6, pwm[1], 100.0f, theme.purple, theme.barTrough);
    } else {
      // Portrait: High-visibility Size 3 Voltages
      tft->setTextSize(3);
      tft->setTextColor(theme.cyan, theme.panel);
      tft->setCursor(100, startY + 12);
      tft->printf("%4.2fV", dac[0]);
      drawProgressBar(14, startY + 44, scrW - 28, 6, dac[0], 3.3f, theme.cyan, theme.barTrough);

      tft->setTextColor(theme.green, theme.panel);
      tft->setCursor(100, startY + 88);
      tft->printf("%4.2fV", dac[1]);
      drawProgressBar(14, startY + 120, scrW - 28, 6, dac[1], 3.3f, theme.green, theme.barTrough);

      // PWM in prominent Size 2
      tft->setTextSize(2);
      tft->setTextColor(theme.textPri, theme.panel);
      tft->setCursor(14, startY + 178);
      tft->printf("PWM0: %3d%%", pwm[0]);
      drawProgressBar(144, startY + 182, 80, 8, pwm[0], 100.0f, theme.amber, theme.barTrough);

      tft->setCursor(14, startY + 204);
      tft->printf("PWM1: %3d%%", pwm[1]);
      drawProgressBar(144, startY + 208, 80, 8, pwm[1], 100.0f, theme.purple, theme.barTrough);
    }
  }

  // ─── Page 3: Mobile Web Settings, Touch Controls, Dynamic QR & Telemetry ─────
  void drawPage3(bool isInitial, const char* activeSSID = "VirtualLab-WiFi", const char* activeIP = "192.168.4.1",
                 unsigned long uptimeSec = 0, uint32_t freeHeap = 0, uint32_t totalHeap = 327680) {
    if (activeSSID && activeSSID[0]) {
      strncpy(currentSSID, activeSSID, sizeof(currentSSID) - 1);
      currentSSID[sizeof(currentSSID) - 1] = '\0';
    }
    if (activeIP && activeIP[0]) {
      strncpy(currentIP, activeIP, sizeof(currentIP) - 1);
      currentIP[sizeof(currentIP) - 1] = '\0';
    }

    char settingsUrl[64];
    snprintf(settingsUrl, sizeof(settingsUrl), "http://%s/settings", currentIP);

    unsigned long hrs = uptimeSec / 3600;
    unsigned long mins = (uptimeSec % 3600) / 60;
    unsigned long secs = uptimeSec % 60;
    uint32_t freeKb = freeHeap / 1024;
    uint32_t totalKb = totalHeap / 1024;
    int freePercent = constrain((int)((freeHeap * 100) / (totalHeap ? totalHeap : 1)), 0, 100);

    if (isInitial) {
      tft->fillRect(0, 42, scrW, scrH - 70, theme.bg);
      drawScreenHeader("SYSTEM SETTINGS");

      if (isLandscape()) {
        // Landscape (320x240): Left QR Card, Right Info Card + Touch Controls
        int qrCx = 66;
        int qrCy = 108;
        drawDynamicQRCode(settingsUrl, qrCx, qrCy, 3);

        tft->setTextSize(1);
        tft->setTextColor(theme.cyan, theme.bg);
        tft->setCursor(6, 170);
        tft->print(settingsUrl);

        int cardX = 134;
        int cardY = 46;
        int cardW = 180;
        int cardH = 114;
        tft->fillRoundRect(cardX, cardY, cardW, cardH, 8, theme.panel);
        tft->drawRoundRect(cardX, cardY, cardW, cardH, 8, theme.border);

        tft->setTextSize(1);
        tft->setTextColor(theme.amber, theme.panel);
        tft->setCursor(cardX + 8, cardY + 8);
        tft->print("WI-FI & WEB PORTAL:");

        tft->fillRoundRect(cardX + 8, cardY + 20, cardW - 16, 18, 4, theme.panelAlt);
        tft->setTextColor(theme.cyan, theme.panelAlt);
        tft->setCursor(cardX + 12, cardY + 25);
        tft->print(currentSSID);

        tft->drawFastHLine(cardX + 8, cardY + 46, cardW - 16, theme.border);

        tft->setTextColor(theme.textSec, theme.panel);
        tft->setCursor(cardX + 8, cardY + 54);
        tft->print("Uptime:");

        tft->setCursor(cardX + 8, cardY + 70);
        tft->print("SRAM:");

        // 2 Touch Action Buttons below Info Card (y=166..196)
        const char* btnLbls[2] = { isDarkMode ? "LIGHT MODE" : "DARK MODE", isLandscape() ? "PORTRAIT" : "LANDSCAPE" };
        uint16_t btnCols[2] = { theme.cyan, theme.purple };
        for (int b = 0; b < 2; b++) {
          int bx = cardX + (b * 94);
          tft->fillRoundRect(bx, 166, 86, 28, 5, theme.panelAlt);
          tft->drawRoundRect(bx, 166, 86, 28, 5, btnCols[b]);
          tft->setTextColor(btnCols[b], theme.panelAlt);
          int lblLen = strlen(btnLbls[b]);
          tft->setCursor(bx + max(4, (86 - (lblLen * 6)) / 2), 176);
          tft->print(btnLbls[b]);
        }
      } else {
        // Portrait (240x320): Compact Wi-Fi Card, QR, Touch Buttons, Telemetry Card
        int topY = 44;
        tft->fillRoundRect(6, topY, scrW - 12, 36, 6, theme.panel);
        tft->drawRoundRect(6, topY, scrW - 12, 36, 6, theme.border);

        tft->setTextSize(1);
        tft->setTextColor(theme.textSec, theme.panel);
        tft->setCursor(12, topY + 5);
        tft->print("Wi-Fi:");
        tft->setTextColor(theme.amber, theme.panel);
        tft->setCursor(52, topY + 5);
        tft->print(currentSSID);

        tft->setTextColor(theme.textPri, theme.panel);
        tft->setCursor(12, topY + 20);
        tft->print("Scan QR or tap controls below:");

        // Center Dynamic QR Code
        int qrCx = scrW / 2;
        int qrCy = 134;
        drawDynamicQRCode(settingsUrl, qrCx, qrCy, 3);

        tft->setTextSize(1);
        tft->setTextColor(theme.cyan, theme.bg);
        int urlLen = strlen(settingsUrl);
        int urlX = max(6, (scrW - (urlLen * 6)) / 2);
        tft->setCursor(urlX, 190);
        tft->print(settingsUrl);

        // 2 Touch Action Buttons Row (y=203..227)
        const char* btnLbls[2] = { isDarkMode ? "LIGHT MODE" : "DARK MODE", isLandscape() ? "PORTRAIT" : "LANDSCAPE" };
        uint16_t btnCols[2] = { theme.cyan, theme.purple };
        for (int b = 0; b < 2; b++) {
          int bx = 6 + (b * 118);
          tft->fillRoundRect(bx, 203, 110, 24, 5, theme.panelAlt);
          tft->drawRoundRect(bx, 203, 110, 24, 5, btnCols[b]);
          tft->setTextColor(btnCols[b], theme.panelAlt);
          int lblLen = strlen(btnLbls[b]);
          tft->setCursor(bx + max(4, (110 - (lblLen * 6)) / 2), 211);
          tft->print(btnLbls[b]);
        }

        // Compact System & SRAM Telemetry Card (y=233..286)
        int botY = 233;
        tft->fillRoundRect(6, botY, scrW - 12, 52, 6, theme.panel);
        tft->drawRoundRect(6, botY, scrW - 12, 52, 6, theme.border);

        tft->setTextSize(1);
        tft->setTextColor(theme.textSec, theme.panel);
        tft->setCursor(14, botY + 8);
        tft->print("Uptime:");

        tft->setCursor(14, botY + 22);
        tft->print("SRAM:");
      }
    }

    // Dynamic Opaque Updates (Zero-Flicker: Uptime & SRAM Heap)
    tft->setTextSize(1);
    if (isLandscape()) {
      int cardX = 134;
      int cardY = 46;
      tft->setTextColor(theme.green, theme.panel);
      tft->setCursor(cardX + 56, cardY + 54);
      tft->printf("%02luh %02lum %02lus  ", hrs, mins, secs);

      tft->setTextColor(theme.textPri, theme.panel);
      tft->setCursor(cardX + 46, cardY + 70);
      tft->printf("%luK/%luK (%d%%) ", freeKb, totalKb, freePercent);

      drawProgressBar(cardX + 8, cardY + 90, 180 - 16, 6, totalKb - freeKb, totalKb, theme.cyan, theme.barTrough);
    } else {
      int botY = 233;
      tft->setTextColor(theme.green, theme.panel);
      tft->setCursor(68, botY + 8);
      tft->printf("%02luh %02lum %02lus  ", hrs, mins, secs);

      tft->setTextColor(theme.textPri, theme.panel);
      tft->setCursor(54, botY + 22);
      tft->printf("%lu KB / %lu KB (%d%% Free)   ", freeKb, totalKb, freePercent);

      drawProgressBar(14, botY + 38, scrW - 28, 6, totalKb - freeKb, totalKb, theme.cyan, theme.barTrough);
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

  // ─── Interactive 3-Point Touch Calibration Wizard ───────────────────────────
  void drawCalibCrosshair(int cx, int cy, uint16_t col) {
    tft->drawCircle(cx, cy, 10, col);
    tft->drawFastHLine(cx - 15, cy, 31, col);
    tft->drawFastVLine(cx, cy - 15, 31, col);
    tft->fillCircle(cx, cy, 3, col);
  }

  void drawCalibScreen() {
    tft->fillScreen(theme.bg);
    tft->setTextSize(2);
    tft->setTextColor(theme.cyan, theme.bg);
    tft->setCursor(16, 120);
    tft->print("TOUCH CALIBRATION");

    tft->setTextSize(1);
    tft->setTextColor(theme.textPri, theme.bg);
    tft->setCursor(24, 150);
    tft->printf("Step %d of 3: Tap crosshair", calibStep + 1);
    tft->setTextColor(theme.textSec, theme.bg);
    tft->setCursor(24, 166);
    tft->print("Hold briefly then release.");

    const int tx[3] = { 28, 212, 28 };
    const int ty[3] = { 28, 28, 292 };
    drawCalibCrosshair(tx[calibStep], ty[calibStep], theme.amber);
  }

  void startTouchCalibration() {
    calibSavedRot = currentRotation;
    isCalibrating = true;
    calibStep = 0;
    tft->setRotation(0); // Always calibrate in native 240x320 coordinates
    scrW = tft->width();
    scrH = tft->height();
    drawCalibScreen();
  }

  void cancelCalibration() {
    if (!isCalibrating) return;
    isCalibrating = false;
    setOrientation(calibSavedRot);
  }

  void finishTouchCalibration() {
    int dA = abs(calibPts[1][0] - calibPts[0][0]);
    int dB = abs(calibPts[1][1] - calibPts[0][1]);

    TouchCalibration cal;
    if (dA >= dB) {
      cal.swapXY = false;
      int x1 = calibPts[0][0], x2 = calibPts[1][0];
      int y1 = calibPts[0][1], y2 = calibPts[2][1];
      cal.invX = (x2 < x1);
      cal.invY = (y2 < y1);
      int loX = min(x1, x2), hiX = max(x1, x2);
      int loY = min(y1, y2), hiY = max(y1, y2);
      float spanX = max(200, hiX - loX) / 0.7667f;
      float spanY = max(200, hiY - loY) / 0.8250f;
      cal.minA = constrain((int)(loX - spanX * 0.1167f), 0, 4095);
      cal.maxA = constrain((int)(hiX + spanX * 0.1167f), 0, 4095);
      cal.minB = constrain((int)(loY - spanY * 0.0875f), 0, 4095);
      cal.maxB = constrain((int)(hiY + spanY * 0.0875f), 0, 4095);
    } else {
      cal.swapXY = true;
      int x1 = calibPts[0][1], x2 = calibPts[1][1];
      int y1 = calibPts[0][0], y2 = calibPts[2][0];
      cal.invX = (x2 < x1);
      cal.invY = (y2 < y1);
      int loX = min(x1, x2), hiX = max(x1, x2);
      int loY = min(y1, y2), hiY = max(y1, y2);
      float spanX = max(200, hiX - loX) / 0.7667f;
      float spanY = max(200, hiY - loY) / 0.8250f;
      cal.minB = constrain((int)(loX - spanX * 0.1167f), 0, 4095);
      cal.maxB = constrain((int)(hiX + spanX * 0.1167f), 0, 4095);
      cal.minA = constrain((int)(loY - spanY * 0.0875f), 0, 4095);
      cal.maxA = constrain((int)(hiY + spanY * 0.0875f), 0, 4095);
    }

    touch->setCalibration(cal);
    touchCalibUpdated = true;
    isCalibrating = false;

    Serial.printf("[TOUCH CALIB] Solved: A[%d..%d] B[%d..%d] swap=%d invX=%d invY=%d\n",
                  cal.minA, cal.maxA, cal.minB, cal.maxB, cal.swapXY, cal.invX, cal.invY);

    setOrientation(calibSavedRot);
    notifyEvent("Touch Calibrated!");
  }

  void pollTouch() {
    if (!touch) return;

    if (isCalibrating) {
      static bool waitingRelease = false;
      static int holdSamples = 0;
      int rawA = 0, rawB = 0, rawZ = 0;
      bool pressed = touch->readRaw(rawA, rawB, rawZ);

      if (pressed) {
        holdSamples++;
        if (!waitingRelease || holdSamples <= 4) {
          // Latch steady reading after initial contact settles
          calibPts[calibStep][0] = rawA;
          calibPts[calibStep][1] = rawB;
        }
        waitingRelease = true;
      } else if (waitingRelease) {
        waitingRelease = false;
        holdSamples = 0;
        calibStep++;
        if (calibStep >= 3) {
          finishTouchCalibration();
        } else {
          drawCalibScreen();
        }
      }
      return;
    }

    TouchEvent evt = touch->poll(currentRotation, scrW, scrH);

    // 1. Horizontal swipe across content area (Swipe Left -> Next, Swipe Right -> Prev)
    if (evt.swipeDir == -1) {
      Serial.printf("[TOUCH SWIPE] LEFT -> Next Screen (from %d)\n", currentScreen);
      nextScreen();
      return;
    } else if (evt.swipeDir == 1) {
      Serial.printf("[TOUCH SWIPE] RIGHT -> Prev Screen (from %d)\n", currentScreen);
      prevScreen();
      return;
    }

    // Wait for finger release without swipe before triggering taps (prevents swipe blocking!)
    if (!evt.justTapped) return;

    int tx = evt.tapX;
    int ty = evt.tapY;
    Serial.printf("[TOUCH TAP] x=%d y=%d (rawA=%d rawB=%d) scr=%dx%d rot=%d page=%d\n",
                  tx, ty, evt.rawA, evt.rawB, scrW, scrH, currentRotation, currentScreen);

    // 2. Direct Bottom Smartphone Tab Bar Tap (y >= scrH - 36, clear of Page 3 buttons)
    if (ty >= scrH - 36) {
      int tabW = scrW / totalScreens;
      int tappedTab = constrain(tx / max(1, tabW), 0, totalScreens - 1);
      if (tappedTab != currentScreen) {
        setScreen(tappedTab);
      }
      return;
    }

    // 3. Page-Specific Interactive Controls
    if (currentScreen == 1) {
      // Strictly limit HOLD / LIVE toggle to the Graph Area only
      int scopeX = isLandscape() ? 8 : 6;
      int scopeY = 48;
      int scopeW = isLandscape() ? 200 : (scrW - 12);
      int scopeH = 140;
      if (tx >= scopeX && tx <= (scopeX + scopeW) && ty >= scopeY && ty <= (scopeY + scopeH)) {
        toggleScopePause();
      }
    } else if (currentScreen == 3) {
      int tappedBtn = -1;
      if (isLandscape()) {
        if (ty >= 158 && ty <= 198) {
          for (int b = 0; b < 2; b++) {
            int bx = 134 + (b * 94);
            if (tx >= bx - 4 && tx <= bx + 90) tappedBtn = b;
          }
        }
      } else {
        if (ty >= 196 && ty <= 234) {
          for (int b = 0; b < 2; b++) {
            int bx = 6 + (b * 118);
            if (tx >= bx - 4 && tx <= bx + 114) tappedBtn = b;
          }
        }
      }

      if (tappedBtn == 0) {
        toggleTheme();
        touchSettingsChanged = true;
      } else if (tappedBtn == 1) {
        toggleOrientation();
        touchSettingsChanged = true;
      }
    }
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
            float a[4], int d[2], float dac[2], int pwm[4], int dOut[3],
            const char* devId, const char* ip, const char* host, int port,
            bool isAPMode, const char* ssid = "VirtualLab-WiFi") {
    if (isCalibrating) {
      return; // Yield full display surface to calibration target wizard
    }

    if (isAPMode) {
      drawAPSetupScreen("VirtualLab-ESP32-Setup", "192.168.4.1");
      return;
    }

    if (apScreenRendered) {
      apScreenRendered = false;
      tft->fillScreen(theme.bg);
      drawGlobalFrame();
      renderPage(currentScreen, true, a, d, dac, pwm, dOut, devId, ip, host, port, ssid);
    }

    unsigned long now = millis();
    bool initialRender = false;

    if (manualPageTriggered) {
      manualPageTriggered = false;
      initialRender = true;
    }

    updateHeader(isWifiConnected, isWsConnected, rssi, devId, now / 1000);
    updateFooter(initialRender);

    renderPage(currentScreen, initialRender, a, d, dac, pwm, dOut, devId, ip, host, port, ssid);
  }

  void renderPage(int screen, bool isInitial,
                  float a[4] = nullptr, int d[2] = nullptr,
                  float dac[2] = nullptr, int pwm[4] = nullptr,
                  int dOut[3] = nullptr,
                  const char* devId = "esp32", const char* ip = "0.0.0.0",
                  const char* host = "localhost", int port = 443,
                  const char* ssid = "VirtualLab-WiFi") {
    float defaultA[4] = {0,0,0,0};
    int defaultD[2] = {0,0};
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
        drawPage0(isInitial, a, d);
        break;
      case 1:
        drawPage1(isInitial);
        break;
      case 2:
        drawPage2(isInitial, dac, pwm);
        break;
      case 3:
        drawPage3(isInitial, ssid, ip, millis() / 1000, ESP.getFreeHeap(), 327680);
        break;
    }
  }
};

#endif // DISPLAY_OS_H
