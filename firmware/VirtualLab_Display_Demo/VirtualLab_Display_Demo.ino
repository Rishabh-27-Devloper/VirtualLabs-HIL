/*
 * ==============================================================================
 * VirtualLab-HIL — Standalone 2.8" SPI TFT LCD Simulation & Test Sketch
 * ==============================================================================
 * Model:       2.8-inch TFT LCD (240x320 resolution, non-touch)
 * Controller:  ST7789 or ILI9341 SPI Interface
 * Micro:       ESP32-WROOM-32 / NodeMCU-32S / ESP32 DevKit
 *
 * PURPOSE:
 *   This is a 100% standalone dummy test sketch designed to immediately test and
 *   verify your physical TFT display before wiring the full hardware circuit.
 *   - NO Wi-Fi connection required
 *   - NO WebSocket server or internet required
 *   - NO external circuit components or breadboard sensors required
 *
 * WHAT IT DEMONSTRATES:
 *   1. Splash Boot Screen with glowing lab badge and progress indicator
 *   2. 6 Smartphone-Grade Industrial Lab Dashboards:
 *      - Page 0: Multi-Channel Telemetry (ADC voltages, Digital I/O, Actuators)
 *      - Page 1: Waveform Studio (10Hz sine wave trace & mini oscilloscope)
 *      - Page 2: Smart Pin Auto-Detection Map (Active, VCC, GND, Open Floating)
 *      - Page 3: Analog Actuator Gauges (Live dual dials & PWM spectrum meters)
 *      - Page 4: System Telemetry & Diagnostics (Uptime, Free SRAM Heap, Cores)
 *      - Page 5: Mobile Web Settings & Dynamic Scannable QR Code
 *   3. Simple, Instant Push Button Navigation:
 *      - Single-click GPIO 0 (BOOT button) immediately advances to next screen
 *      - NO annoying popup toast banners on button press
 *      - Settings (Dark/Light mode, Orientation) are configured via Web Settings
 *   4. Live ticking clock / uptime in status bar
 *   5. Connection status indicator dot (● LIVE / ● SYNC / ● OFFLINE)
 *   6. Rock-solid Pin Auto-Detection DSP (Zero flapping or bouncing)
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
 */

// ─── Display Driver Controller Selection ─────────────────────────────────────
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
#define TFT_ORIENTATION 0

// ─── Push Button Screen Navigation Configuration ──────────────────────────────
// GPIO 0 connects to the onboard "BOOT" button present on almost every ESP32 board.
#define PIN_BUTTON_NAV 0

// Instantiate DisplayOS Engine
DisplayOS display(TFT_CS, TFT_DC, TFT_RST, TFT_LED);

// ─── Clean, Instant Single-Click Navigation Button Engine ─────────────────────
// Single Click: Advance to next screen immediately without delays or gestures.
int btnLastState = HIGH;
bool buttonIsPressed = false;
unsigned long lastDebounceTime = 0;
const unsigned long DEBOUNCE_DELAY_MS = 40;

void setupNavButton() {
  pinMode(PIN_BUTTON_NAV, INPUT_PULLUP);
}

void handleNavButton() {
  int reading = digitalRead(PIN_BUTTON_NAV);

  if (reading != btnLastState) {
    lastDebounceTime = millis();
    btnLastState = reading;
  }

  if ((millis() - lastDebounceTime) > DEBOUNCE_DELAY_MS) {
    // Active LOW when button is pressed down
    if (reading == LOW && !buttonIsPressed) {
      buttonIsPressed = true;
      display.nextScreen();
      Serial.printf("[BUTTON] Clicked -> Switched to Screen %d/5\n", display.getScreen() + 1);
    } else if (reading == HIGH && buttonIsPressed) {
      buttonIsPressed = false;
    }
  }
}

// ─── Simulation State & Synthetic Data Generators ─────────────────────────────
float aChannels[6] = { 1.65f, 3.30f, 0.00f, 1.50f, 1.42f, 0.85f };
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
  Serial.println(F("Single-Click Button Navigation:"));
  Serial.println(F("  - Press GPIO 0 (BOOT) to switch to the next screen."));
  Serial.println(F("  - Theme and orientation are controlled via the Web Settings UI."));
  Serial.println(F("------------------------------------------------------"));
  Serial.println(F("5 Interactive Modern Dashboard Screens:"));
  Serial.println(F("  [0] Overview Telemetry (ADC Voltages, Digital Ingress)"));
  Serial.println(F("  [1] Waveform Studio (Mini Oscilloscope Dual-Trace: DAC0 & PWM0)"));
  Serial.println(F("  [2] Pin Auto-Detection Map (Active/VCC/GND/Open Impedance Map)"));
  Serial.println(F("  [3] Actuators & Dials (Dual DAC Dials & PWM Spectrum Meters)"));
  Serial.println(F("  [4] Mobile Web Settings & Dynamic QR Code (Uptime & SRAM Heap)"));
  Serial.println(F("======================================================"));
}

// ==============================================================================
// LOOP: Real-Time Signal Synthesis & Zero-Flicker Screen Refresh
// ==============================================================================
void loop() {
  // Service Navigation Push Button (Single Click = Switch Screen)
  handleNavButton();

  unsigned long nowMillis = millis();
  unsigned long nowMicros = micros();
  float t = nowMillis / 1000.0f; // Current simulation time in seconds

  // ─── 1. High-Speed Oscilloscope Waveform Generator (200 Hz) ────────────────
  if (nowMicros - lastScopeSampleMicros >= SCOPE_SAMPLE_INTERVAL_US) {
    lastScopeSampleMicros = nowMicros;

    // Dual-Trace Active Output Simulation:
    // Ch 1: DAC0 (10 Hz Sine Wave: 0.20V .. 3.10V)
    float sineScope = 1.65f + 1.45f * sinf(2.0f * PI * 10.0f * t);
    // Ch 2: PWM0 (5 Hz Sawtooth: 0.50V .. 2.80V)
    float sawScope = 0.50f + 2.30f * fmodf(t * 5.0f, 1.0f);

    display.setActiveScopePins("DAC0 (25)", sineScope, "PWM0 (19)", sawScope);
    display.feedScopeSample(sineScope, sawScope);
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

  // A4: High-impedance floating antenna noise (~1.42V with micro 0.04V fluctuations) -> stays solid PIN_STATE_OPEN
  aChannels[4] = 1.42f + 0.04f * sinf(t * 7.3f);

  // A5: Disconnected floating pin with small ambient 50Hz hum -> stays solid PIN_STATE_OPEN
  aChannels[5] = 0.85f + 0.05f * sinf(2.0f * PI * 50.0f * t);

  // Digital Inputs: Toggling periodically to demonstrate live logic level detection
  dChannels[0] = ((int)t % 2 == 0) ? 1 : 0;          // Toggles every 1s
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
    // IP: "192.168.1.105"
    // Gateway: "virtuallabs-hil.onrender.com"
    display.tick(
      true,                                // isWifiConnected
      true,                                // isWsConnected
      -52,                                 // RSSI dBm
      aChannels, dChannels, dacValues, pwmValues, dOutValues,
      "DEMO-ESP32",                        // Device ID
      "192.168.1.105",                     // Local IP (Dynamically encoded into QR code)
      "virtuallabs-hil.onrender.com",      // Server Host
      443,                                 // TLS Port
      false,                               // isAPMode
      "ShuklaG"                            // Active Wi-Fi SSID
    );
  }
}
