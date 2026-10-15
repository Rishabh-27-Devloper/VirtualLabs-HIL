/*
 * ==============================================================================
 * VirtualLab-HIL — Standalone 2.8" ILI9341 SPI TFT LCD Simulation & Test Sketch
 * ==============================================================================
 * Model:       2.8-inch TFT LCD (240x320 resolution, non-touch)
 * Controller:  ILI9341 SPI Interface
 * Micro:       ESP32-WROOM-32 / NodeMCU-32S / ESP32 DevKit
 *
 * PURPOSE:
 *   This is a 100% standalone dummy test sketch designed to immediately test and
 *   verify your physical TFT display before wiring the full hardware circuit.
 *   - NO Wi-Fi connection required
 *   - NO WebSocket server or internet required
 *   - NO external circuit components or breadboard sensors required
 *
 * WHAT IT SIMULATES:
 *   1. Splash Boot Screen with glowing neon lab card and progress bar
 *   2. 5 Industrial Lab Dashboards (Permanent manual switch on button press):
 *      - Page 0: Multi-Channel Telemetry (ADC voltages, Digital I/O, Actuators)
 *      - Page 1: Real-Time Mini Oscilloscope (10Hz sine wave trace & measurements)
 *      - Page 2: Smart Pin Connection & Auto-Detection Map (Active, VCC, GND, Open)
 *      - Page 3: Analog Actuator Gauges (Live dual dials & PWM spectrum meters)
 *      - Page 4: System Telemetry & Diagnostics (Uptime, Free SRAM Heap, Cores)
 *   3. Auto-carousel is permanently stopped; display stays solid on active dashboard
 *   4. Zero-Flicker differential UI rendering
 *
 * ==============================================================================
 * HARDWARE WIRING GUIDE (ESP32 VSPI Hardware Bus & Push Button):
 * ==============================================================================
 *   TFT Pin Name     ESP32 Pin     Description / Function
 *   ----------------------------------------------------------------------------
 *   VCC              3.3V (or 5V)  Module Power (3.3V recommended)
 *   GND              GND           Common Ground
 *   CS               GPIO 15       SPI Chip Select
 *   RESET (RST)      GPIO 4        Display Reset (or tie to ESP32 EN)
 *   DC / RS          GPIO 2        Data / Command Selection
 *   SDI / MOSI       GPIO 23       Hardware VSPI MOSI (Master Out Slave In)
 *   SCK / CLK        GPIO 18       Hardware VSPI SCK (Serial Clock)
 *   LED / BL         GPIO 21       Backlight Control (or tie directly to 3.3V)
 *   SDO / MISO       Not Connected Display is write-only
 *   ----------------------------------------------------------------------------
 *   Push Button      GPIO 0 (BOOT) Press to switch to next screen.
 *                                  (Works with onboard BOOT button or external button -> GND)
 * ==============================================================================
 * REQUIRED ARDUINO LIBRARIES:
 *   1. "Adafruit ST7735 and ST7789 Library" by Adafruit (Required for ST7789)
 *   2. "Adafruit ILI9341" by Adafruit (For ILI9341 modules)
 *   3. "Adafruit GFX Library" by Adafruit
 *   (Install via Arduino IDE -> Sketch -> Include Library -> Manage Libraries)
 * ==============================================================================
 */

// ─── Display Driver Controller Selection ─────────────────────────────────────
// Set to 1 if you see a ~80px corrupted / snow / random pixel band on one edge!
// 0 = ILI9341 (Standard legacy controller)
// 1 = ST7789  (Fixes the 80px corrupted noise band on modern 2.8" SPI panels!)
#define TFT_DRIVER_TYPE 1

#if TFT_DRIVER_TYPE == 1
  #define USE_ST7789_DRIVER
  #include <Adafruit_ST7789.h>
#else
  #include <Adafruit_ILI9341.h>
#endif
#include "DisplayOS.h"

// ─── TFT Hardware Pinout Configuration ────────────────────────────────────────
#define TFT_CS    15  // Chip Select
#define TFT_DC     2  // Data/Command (RS)
#define TFT_RST    4  // Reset (-1 if hardwired to ESP32 EN pin)
#define TFT_LED   21  // Backlight LED (or hardwired to 3.3V)

// ─── Display Orientation Setting ──────────────────────────────────────────────
// 0 = Portrait (240x320)  — Native Vertical / Handheld Instrument [DEFAULT]
// 1 = Landscape (320x240) — Horizontal Benchtop View (Full wide 2.8" display)
// 2 = Portrait Inverted (240x320)
// 3 = Landscape Inverted (320x240)
#define TFT_ORIENTATION 0

// ─── Push Button Screen Navigation Configuration ──────────────────────────────
// GPIO 0 connects to the onboard "BOOT" button present on almost every ESP32 board.
// You can also connect an external tactile push button between GPIO 0 and GND!
#define PIN_BUTTON_NAV 0

// Instantiate DisplayOS Engine
DisplayOS display(TFT_CS, TFT_DC, TFT_RST, TFT_LED);

// ─── Smartphone Gesture Engine for Single Push Button (GPIO 0) ────────────────
// - Single Click:   Advance to Next Screen
// - Double Click:   Toggle Theme Mode (Dark Mode <-> Light Mode)
// - Long Press (1s): Toggle Orientation (Portrait <-> Landscape)
bool buttonIsDown = false;
unsigned long btnDownTime = 0;
unsigned long btnUpTime = 0;
int clickCount = 0;
const unsigned long DOUBLE_CLICK_GAP_MS = 320;
const unsigned long LONG_PRESS_MS = 1000;

void setupNavButton() {
  pinMode(PIN_BUTTON_NAV, INPUT_PULLUP);
}

void handleNavButton() {
  int reading = digitalRead(PIN_BUTTON_NAV);
  unsigned long now = millis();

  // Button pressed down (Active LOW)
  if (reading == LOW && !buttonIsDown) {
    buttonIsDown = true;
    btnDownTime = now;
  }
  // Button released (Transition back to HIGH)
  else if (reading == HIGH && buttonIsDown) {
    buttonIsDown = false;
    unsigned long pressDuration = now - btnDownTime;

    if (pressDuration >= LONG_PRESS_MS) {
      // ── Long Press Gesture: Toggle Orientation ──
      display.toggleOrientation();
      clickCount = 0;
      Serial.println(F("[GESTURE] Long Press (1s) -> Toggled Screen Orientation (Portrait <-> Landscape)!"));
    } else if (pressDuration > 30) { // Debounce filter
      clickCount++;
      btnUpTime = now;
    }
  }

  // Evaluate clicks after double-click detection window expires
  if (clickCount > 0 && !buttonIsDown && (now - btnUpTime) > DOUBLE_CLICK_GAP_MS) {
    if (clickCount == 1) {
      // ── Single Click Gesture: Next Screen ──
      display.nextScreen();

      const char* screenNames[] = {
        "Page 1/6: Overview Telemetry",
        "Page 2/6: Waveform Studio (Mini Scope)",
        "Page 3/6: Pin Auto-Detection Map",
        "Page 4/6: Actuator Gauges & PWM",
        "Page 5/6: Device Diagnostics",
        "Page 6/6: Settings & QR Web Portal"
      };
      display.notifyEvent(screenNames[display.getScreen()]);
      Serial.printf("[GESTURE] Single Click -> Switched to %s\n", screenNames[display.getScreen()]);
    } else if (clickCount >= 2) {
      // ── Double Click Gesture: Toggle Dark/Light Theme ──
      display.toggleTheme();
      Serial.printf("[GESTURE] Double Click -> Toggled Theme to %s!\n", display.getThemeMode() ? "DARK MODE" : "LIGHT MODE");
    }
    clickCount = 0;
  }
}

// ─── Simulation State & Synthetic Data Generators ─────────────────────────────
float aChannels[6] = { 0.0f, 3.3f, 0.0f, 1.5f, 1.45f, 2.50f };
int   dChannels[5] = { 0, 1, 0, 1, 0 };
float dacValues[2] = { 1.65f, 2.10f };
int   pwmValues[4] = { 75, 45, 90, 20 };
int   dOutValues[3] = { 1, 0, 1 };

// Timing Controllers
unsigned long lastScopeSampleMicros = 0;
const unsigned long SCOPE_SAMPLE_INTERVAL_US = 5000; // 5ms = 200 Hz sampling

unsigned long lastTickMillis = 0;
const unsigned long TICK_INTERVAL_MS = 50;           // 50ms = 20 FPS UI refresh

// ==============================================================================
// SETUP: Hardware Init & Serial Telemetry
// ==============================================================================
void setup() {
  Serial.begin(115200);
  delay(500);

  Serial.println();
  Serial.println(F("======================================================"));
  Serial.println(F("   VirtualLab-HIL — 2.8\" TFT Smartphone DisplayOS    "));
  Serial.println(F("======================================================"));
  Serial.println(F("TFT Pinout Configured:"));
  Serial.printf ("  TFT_CS:   GPIO %d\n", TFT_CS);
  Serial.printf ("  TFT_DC:   GPIO %d\n", TFT_DC);
  Serial.printf ("  TFT_RST:  GPIO %d\n", TFT_RST);
  Serial.printf ("  TFT_LED:  GPIO %d\n", TFT_LED);
  Serial.println(F("  TFT_MOSI: GPIO 23 (Hardware VSPI)"));
  Serial.println(F("  TFT_SCK:  GPIO 18 (Hardware VSPI)"));
  Serial.println(F("------------------------------------------------------"));
  Serial.println(F("Booting DisplayOS Graphic Engine..."));

  // Configure Push Button Navigation
  setupNavButton();

  // Initialize DisplayOS (Starts SPI, clears screen, renders splash screen)
  display.begin(TFT_ORIENTATION);

  Serial.println(F("DisplayOS Initialized successfully!"));
  Serial.printf ("Display Mode: %s\n", (TFT_ORIENTATION == 1 || TFT_ORIENTATION == 3) ? "LANDSCAPE (320x240)" : "PORTRAIT (240x320)");
  Serial.printf ("Active Theme: %s\n", display.getThemeMode() ? "DARK MODE" : "LIGHT MODE");
  Serial.println(F("------------------------------------------------------"));
  Serial.println(F("Smartphone Button Gestures (GPIO 0 / BOOT Button):"));
  Serial.println(F("  - Single Click:    Switch to Next Screen"));
  Serial.println(F("  - Double Click:    Toggle Theme Mode (Dark Mode <-> Light Mode)"));
  Serial.println(F("  - Long Press (1s): Toggle Orientation (Portrait <-> Landscape)"));
  Serial.println(F("------------------------------------------------------"));
  Serial.println(F("6 Interactive Modern Dashboard Screens:"));
  Serial.println(F("  [0] Overview Telemetry (ADC Voltages, Digital Ingress, Actuators)"));
  Serial.println(F("  [1] Waveform Studio (Mini Oscilloscope with 10Hz Sine Trace)"));
  Serial.println(F("  [2] Pin Auto-Detection Map (Active/VCC/GND/Open Impedance Map)"));
  Serial.println(F("  [3] Actuators & Dials (Dual DAC Dials & PWM Spectrum Meters)"));
  Serial.println(F("  [4] Device Diagnostics (Uptime, Free SRAM Heap, Dual-Cores)"));
  Serial.println(F("  [5] Mobile Web Settings & Scannable QR Code (http://192.168.4.1/settings)"));
  Serial.println(F("======================================================"));
}

// ==============================================================================
// LOOP: Real-Time Signal Synthesis & Zero-Flicker Screen Refresh
// ==============================================================================
void loop() {
  // Service Navigation Push Button (Press = Switch Screen)
  handleNavButton();

  unsigned long nowMillis = millis();
  unsigned long nowMicros = micros();
  float t = nowMillis / 1000.0f; // Current simulation time in seconds

  // ─── 1. High-Speed Oscilloscope Waveform Generator (200 Hz) ────────────────
  if (nowMicros - lastScopeSampleMicros >= SCOPE_SAMPLE_INTERVAL_US) {
    lastScopeSampleMicros = nowMicros;

    // Generate pure 10 Hz AC Sine Wave on DAC0 / Probe:
    // v(t) = 1.65V + 1.45V * sin(2 * pi * 10.0 * t)  ->  range: 0.20V to 3.10V
    float sineScope = 1.65f + 1.45f * sinf(2.0f * PI * 10.0f * t);
    display.feedScopeSample(sineScope);
  }

  // ─── 2. Multi-Channel Signal Synthesis (Analog, Digital, Actuators) ─────────
  // A0: Active 10 Hz AC signal fluctuating between 0.45V and 2.85V -> PIN_STATE_ACTIVE
  aChannels[0] = 1.65f + 1.20f * sinf(2.0f * PI * 10.0f * t);

  // A1: Hardwired 3.3V Power Rail -> PIN_STATE_VCC
  aChannels[1] = 3.30f;

  // A2: Hardwired Ground 0.0V -> PIN_STATE_GND
  aChannels[2] = 0.00f;

  // A3: Simulating a moving potentiometer dial (triangle wave 0.4V .. 2.9V) -> PIN_STATE_ACTIVE
  float triangleWave = fmodf(t * 0.4f, 1.0f);
  if (triangleWave > 0.5f) triangleWave = 1.0f - triangleWave;
  aChannels[3] = 0.4f + (triangleWave * 2.0f * 2.5f);

  // A4: High-impedance floating antenna noise (~1.42V with micro fluctuations) -> PIN_STATE_OPEN
  aChannels[4] = 1.42f + 0.03f * sinf(t * 7.3f);

  // A5: Stable 2.50V precision analog reference
  aChannels[5] = 2.50f;

  // Digital Inputs: Toggling periodically to demonstrate live logic level detection
  dChannels[0] = ((int)t % 2 == 0) ? 1 : 0;        // Toggles every 1s
  dChannels[1] = ((int)(t * 0.5f) % 2 == 0) ? 1 : 0; // Toggles every 2s
  dChannels[2] = ((int)(t * 0.33f) % 2 == 0) ? 1 : 0;// Toggles every 3s
  dChannels[3] = 1;
  dChannels[4] = 0;

  // DAC Actuator Voltages (Smooth sweeps for gauge meters on Page 3)
  dacValues[0] = 1.65f + 1.40f * sinf(2.0f * PI * 0.25f * t); // Slow 0.25Hz sweep
  dacValues[1] = 2.10f + 0.90f * cosf(2.0f * PI * 0.15f * t); // Slow 0.15Hz sweep

  // PWM Duty Cycles (Pulsing bars)
  pwmValues[0] = (int)(50.0f + 45.0f * sinf(t * 1.5f));
  pwmValues[1] = 65;
  pwmValues[2] = (int)(50.0f + 35.0f * cosf(t * 2.1f));
  pwmValues[3] = 85;

  // Digital Outputs (Simulated LEDs & Relays)
  dOutValues[0] = ((int)t % 2 == 0) ? 1 : 0; // Blinking LED
  dOutValues[1] = 0;
  dOutValues[2] = 1;

  // Feed simulated diagnostic voltages into auto-detection engine
  display.feedInputDiagnostics(
    aChannels[0], aChannels[1], aChannels[2],
    aChannels[3], aChannels[4], aChannels[5],
    dChannels[0], dChannels[1], dChannels[2], dChannels[3], dChannels[4]
  );

  // ─── 3. Periodic UI Render Tick (20 FPS) ────────────────────────────────────
  if (nowMillis - lastTickMillis >= TICK_INTERVAL_MS) {
    lastTickMillis = nowMillis;

    // Simulate online network telemetry parameters:
    // Wi-Fi: Connected (-52 dBm)
    // Cloud WebSocket: Connected (Live <22ms latency)
    // Device ID: "DEMO-ESP32"
    // IP: "192.168.1.100"
    // Gateway: "virtuallabs-hil.onrender.com"
    display.tick(
      true,                                // isWifiConnected
      true,                                // isWsConnected
      -52,                                 // RSSI dBm
      aChannels, dChannels, dacValues, pwmValues, dOutValues,
      "DEMO-ESP32",                        // Device ID
      "192.168.1.100",                     // Local IP
      "virtuallabs-hil.onrender.com",      // Server Host
      443,                                 // TLS Port
      false                                // isAPMode
    );
  }
}
