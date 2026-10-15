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
 *   2. 5 Auto-Cycling Industrial Dashboards (4.5s cycle with progress bar):
 *      - Page 0: Multi-Channel Telemetry (ADC voltages, Digital I/O, Actuators)
 *      - Page 1: Real-Time Mini Oscilloscope (10Hz sine wave trace & measurements)
 *      - Page 2: Smart Pin Connection & Auto-Detection Map (Active, VCC, GND, Open)
 *      - Page 3: Analog Actuator Gauges (Live dual dials & PWM spectrum meters)
 *      - Page 4: System Telemetry & Diagnostics (Uptime, Free SRAM Heap, Cores)
 *   3. Periodic Event Notification Toast Banners (Yellow top-priority badges)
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
 *   Push Button      GPIO 0 (BOOT) Press to Switch Screen & HOLD (Freeze Carousel)
 *                                  Hold 1 sec to Resume Auto-Carousel.
 *                                  (Works with onboard BOOT button or external button -> GND)
 * ==============================================================================
 * REQUIRED ARDUINO LIBRARIES:
 *   1. "Adafruit ILI9341" by Adafruit
 *   2. "Adafruit GFX Library" by Adafruit
 *   (Install via Arduino IDE -> Sketch -> Include Library -> Manage Libraries)
 * ==============================================================================
 */

#include <Arduino.h>
#include <SPI.h>
#include <Adafruit_GFX.h>
#include <Adafruit_ILI9341.h>
#include "DisplayOS.h"

// ─── TFT Hardware Pinout Configuration ────────────────────────────────────────
#define TFT_CS    15  // Chip Select
#define TFT_DC     2  // Data/Command (RS)
#define TFT_RST    4  // Reset (-1 if hardwired to ESP32 EN pin)
#define TFT_LED   21  // Backlight LED (or hardwired to 3.3V)

// ─── Push Button Screen Navigation Configuration ──────────────────────────────
// GPIO 0 connects to the onboard "BOOT" button present on almost every ESP32 board.
// You can also connect an external tactile push button between GPIO 0 and GND!
#define PIN_BUTTON_NAV 0

// Instantiate DisplayOS Engine
DisplayOS display(TFT_CS, TFT_DC, TFT_RST, TFT_LED);

// ─── Button Debounce & Long-Press State Machine ────────────────────────────────
bool lastButtonReading = HIGH;
bool buttonState = HIGH;
unsigned long lastDebounceTime = 0;
unsigned long buttonPressStartTime = 0;
bool buttonHeld = false;
const unsigned long DEBOUNCE_DELAY_MS = 35;
const unsigned long LONG_PRESS_MS = 1000; // 1.0 second for Long Press

void setupNavButton() {
  pinMode(PIN_BUTTON_NAV, INPUT_PULLUP);
}

void handleNavButton() {
  int reading = digitalRead(PIN_BUTTON_NAV);

  if (reading != lastButtonReading) {
    lastDebounceTime = millis();
  }

  if ((millis() - lastDebounceTime) > DEBOUNCE_DELAY_MS) {
    if (reading != buttonState) {
      buttonState = reading;

      // Button just pressed down (active LOW)
      if (buttonState == LOW) {
        buttonPressStartTime = millis();
        buttonHeld = false;
      } 
      // Button just released
      else {
        unsigned long pressDuration = millis() - buttonPressStartTime;
        if (!buttonHeld && pressDuration >= DEBOUNCE_DELAY_MS && pressDuration < LONG_PRESS_MS) {
          // --- SHORT PRESS: Switch to next screen & pause auto-carousel ---
          display.nextScreen();
          display.setAutoCycle(false);
          display.notifyEvent("[HOLD] Auto-Cycle Paused");
          Serial.printf("[BUTTON] Short Press: Switched to Screen %d (HOLD mode)\n", display.getScreen());
        }
      }
    }
  }

  // Check for Long Press while button is held down
  if (buttonState == LOW && !buttonHeld) {
    if (millis() - buttonPressStartTime >= LONG_PRESS_MS) {
      buttonHeld = true; // Mark as handled so release doesn't trigger short press

      // --- LONG PRESS: Toggle Auto-Carousel On/Off ---
      bool newState = !display.isAutoCycleEnabled();
      display.setAutoCycle(newState);
      if (newState) {
        display.notifyEvent("[AUTO] Auto-Cycle Resumed");
        Serial.println(F("[BUTTON] Long Press: Auto-Cycle RESUMED"));
      } else {
        display.notifyEvent("[HOLD] Auto-Cycle Paused");
        Serial.println(F("[BUTTON] Long Press: Auto-Cycle PAUSED"));
      }
    }
  }

  lastButtonReading = reading;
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

unsigned long lastToastMillis = 0;
const unsigned long TOAST_INTERVAL_MS = 9000;        // Toast banner every 9s
int toastSequenceIndex = 0;

const char* DEMO_TOASTS[] = {
  "DAC0: 10Hz Sine Waveform Engaged",
  "Pin A0 Detected: Active Analog Wave",
  "Pin A1 Verified: Tied to 3.3V VCC",
  "Pin A2 Verified: Tied to 0.0V GND",
  "PWM0 Actuator Duty: 75% Active",
  "HIL Dual-Core Engine Synchronized",
  "ADC Sampling Active @ 200 Hz"
};
const int TOTAL_TOASTS = sizeof(DEMO_TOASTS) / sizeof(DEMO_TOASTS[0]);

// ==============================================================================
// SETUP: Hardware Init & Serial Telemetry
// ==============================================================================
void setup() {
  Serial.begin(115200);
  delay(500);

  Serial.println();
  Serial.println(F("======================================================"));
  Serial.println(F("   VirtualLab-HIL — 2.8\" ILI9341 TFT Display Demo    "));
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
  display.begin();

  Serial.println(F("DisplayOS Initialized successfully!"));
  Serial.println(F("Navigation Controls:"));
  Serial.println(F("  - Short Press (BOOT / GPIO 0): Switch to Next Screen & Freeze Auto-Carousel (HOLD Mode)"));
  Serial.println(F("  - Long Press (1s): Toggle / Resume Auto-Carousel"));
  Serial.println(F("------------------------------------------------------"));
  Serial.println(F("Now cycling through 5 interactive dashboard screens:"));
  Serial.println(F("  [0] Overview Telemetry (ADC, Digital, Actuators)"));
  Serial.println(F("  [1] Real-Time Mini Oscilloscope (10Hz Sine Wave)"));
  Serial.println(F("  [2] Pin Auto-Detection Map (Active/VCC/GND/Open)"));
  Serial.println(F("  [3] Actuators & Dials (DAC Gauges & PWM Bars)"));
  Serial.println(F("  [4] System Telemetry (Uptime, Free SRAM, Cores)"));
  Serial.println(F("======================================================"));
}

// ==============================================================================
// LOOP: Real-Time Signal Synthesis & Zero-Flicker Screen Refresh
// ==============================================================================
void loop() {
  // Service Navigation Push Button (Short press = Next Screen/HOLD, Long press = Auto-Cycle)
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

  // ─── 3. Event Notification Toast Banner Simulator ───────────────────────────
  // Fire periodic mock toasts only during auto-cycle so manual HOLD view isn't interrupted
  if (display.isAutoCycleEnabled() && (nowMillis - lastToastMillis >= TOAST_INTERVAL_MS)) {
    lastToastMillis = nowMillis;
    display.notifyEvent(DEMO_TOASTS[toastSequenceIndex]);
    Serial.printf("[EVENT TOAST] %s\n", DEMO_TOASTS[toastSequenceIndex]);
    toastSequenceIndex = (toastSequenceIndex + 1) % TOTAL_TOASTS;
  }

  // ─── 4. Periodic UI Render Tick (20 FPS) ────────────────────────────────────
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
