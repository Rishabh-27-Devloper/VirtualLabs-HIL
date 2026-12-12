/*
 * ============================================================
 * VirtualLab-HIL — Standalone Deliverable ESP32 Node Firmware
 * With 2.4" Parallel Touch TFT Shield Mini OS (DisplayOS)
 * ============================================================
 * Hardware:
 *   - ESP32 WROOM-32 / ESP32 DevKit v1
 *   - 2.4" TFT LCD Shield (240x320, ILI9341/SPFD5408 8-bit Parallel + 4-Wire Resistive Touch)
 *
 * Electrical Safety Rules (Zero Damage Guarantee):
 *   - Shield 5V  -> ESP32 VIN (5V)    | Shield GND -> ESP32 GND
 *   - Shield 3V3 -> LEAVE DISCONNECTED (onboard LDO generates 3.3V internally)
 *   - LCD_RD     -> ESP32 3.3V        (write-only bus; prevents 5V/bus-fight on D0-D7)
 *
 * Deliverable Device Pinout (Conflict-Free ESP32 DevKit v1):
 *   [2.4" Parallel TFT & Resistive Touch Shield]
 *     LCD_CS      -> GPIO 33  (ADC1_CH5 — Shared with Touch YP, Wi-Fi safe)
 *     LCD_RST     -> GPIO 4   (or ESP32 EN)
 *     LCD_RS / DC -> GPIO 32  (ADC1_CH4 — Shared with Touch XM, Wi-Fi safe)
 *     LCD_WR      -> GPIO 15  (Write Strobe — held HIGH to lock bus during touch)
 *     LCD_RD      -> 3.3V     (Tied HIGH)
 *     LCD_D0..D7  -> GPIO 14, 27, 16, 17, 18, 19, 21, 22 (D0=14 Touch XP, D1=27 Touch YM)
 *
 *   [Analog Ingress (ADC1 Channels - 100% safe with Wi-Fi)]
 *     A0 (36 / VP), A1 (39 / VN), A2 (34), A3 (35)
 *
 *   [Digital Ingress (Internal Pulldown)]
 *     D0 (13), D1 (2)
 *
 *   [Actuator Egress]
 *     DAC0 (25), DAC1 (26) -> True 8-bit Continuous Analog Outputs
 *     PWM0 (5),  PWM1 (23) -> High-Speed Hardware PWM
 * ============================================================
 */

#include <WiFi.h>
#include <WebServer.h>
#include <DNSServer.h>
#include <Preferences.h>
#include <WebSocketsClient.h>
#include <ArduinoJson.h>
#include <time.h>
#if __has_include(<esp_arduino_version.h>)
#include <esp_arduino_version.h>
#endif

// ─── TFT Display Configuration (2.4" 8-Bit Parallel + Touch) ────────────────
#define ENABLE_TFT_DISPLAY 1

#if ENABLE_TFT_DISPLAY
#include "DisplayOS.h"
const int TFT_CS   = 33; // Chip Select        + Touch YP (ADC1_CH5)
const int TFT_RS   = 32; // Register Select    + Touch XM (ADC1_CH4)
const int TFT_WR   = 15; // Write Strobe (Idle HIGH locks bus during touch)
const int TFT_RST  = 4;  // Reset
const int TFT_D0   = 14; // Shared with Touch XP
const int TFT_D1   = 27; // Shared with Touch YM
const int TFT_D2   = 16;
const int TFT_D3   = 17;
const int TFT_D4   = 18;
const int TFT_D5   = 19;
const int TFT_D6   = 21;
const int TFT_D7   = 22;
const int HW_BTN_NAV = 0; // Backup GPIO 0 BOOT button
const int TFT_ORIENTATION = 1; // 0 = Portrait (240x320), 1 = Landscape (320x240)

DisplayOS display(
  TFT_CS, TFT_RS, TFT_WR, TFT_RST,
  TFT_D0, TFT_D1, TFT_D2, TFT_D3, TFT_D4, TFT_D5, TFT_D6, TFT_D7,
  -1, // LCD_RD tied to 3.3V
  TFT_D0, TFT_RS, TFT_CS, TFT_D1 // Touch: XP(D0), XM(RS=32), YP(CS=33), YM(D1)
);

// Thread-safe command pipeline from Web Server (Core 0) to DisplayOS (Core 1)
struct DisplayCommand {
  bool pendingTheme;
  bool themeIsDark;
  bool pendingOrientation;
  int newOrientation;
  bool pendingScreen;
  int newScreen;
  bool pendingInvert;
  bool invertColors;
  bool pendingCalibrate;
} displayCmd = { false, true, false, 1, false, 0, false, true, false };

// Clean Single-Click Navigation Push Button Engine (GPIO 0 backup)
int hwBtnLastReading = HIGH;
bool hwBtnIsPressed = false;
unsigned long hwBtnDebounceTime = 0;
const unsigned long HW_BTN_DEBOUNCE_MS = 40;

void handleHardwareNavButton() {
  int reading = digitalRead(HW_BTN_NAV);

  if (reading != hwBtnLastReading) {
    hwBtnDebounceTime = millis();
    hwBtnLastReading = reading;
  }

  if ((millis() - hwBtnDebounceTime) > HW_BTN_DEBOUNCE_MS) {
    if (reading == LOW && !hwBtnIsPressed) {
      hwBtnIsPressed = true;
      if (display.isCalibratingActive()) {
        display.cancelCalibration();
      } else {
        display.nextScreen();
        Serial.printf("[BUTTON] Switched to Screen %d/4\n", display.getScreen() + 1);
      }
    } else if (reading == HIGH && hwBtnIsPressed) {
      hwBtnIsPressed = false;
    }
  }
}
#endif

// ─── Hardware Pin Definitions ────────────────────────────────
// Ingress (Sensors / Inputs -> Virtual Canvas)
const int HW_ADC0 = 36; // VP (ADC1_CH0)
const int HW_ADC1 = 39; // VN (ADC1_CH3)
const int HW_ADC2 = 34; // ADC1_CH6
const int HW_ADC3 = 35; // ADC1_CH7

const int HW_D0   = 13; // GPIO input (pulldown)
const int HW_D1   = 2;  // GPIO input (pulldown)

// Egress (Virtual Canvas -> Physical Actuators)
const int HW_DAC0 = 25; // True 8-bit DAC1 (0..3.3V)
const int HW_DAC1 = 26; // True 8-bit DAC2 (0..3.3V)
const int HW_PWM0 = 5;  // LEDC PWM 0
const int HW_PWM1 = 23; // LEDC PWM 1

// ─── Configuration & Storage ─────────────────────────────────
Preferences prefs;
WebServer server(80);
DNSServer dnsServer;
WebSocketsClient webSocket;
SemaphoreHandle_t dataMutex;

String cfg_ssid       = "ShuklaG";
String cfg_password   = "@n@nd$hukl@";
String cfg_serverHost = "virtuallabs-hil.onrender.com";
int    cfg_serverPort = 443;
String cfg_deviceId   = "esp32_lab_01";
int    cfg_interval   = 33; // ms (~30 Hz)

bool isAPMode = false;

struct TelemetryInputs {
  float a0, a1, a2, a3;
  int d0, d1;
} latestInputs;

struct ActuatorOutputs {
  float dac0, dac1;
  int pwm0, pwm1;
} latestOutputs;

struct ActiveEgressFlags {
  bool dac0;
  bool dac1;
  bool pwm0;
  bool pwm1;
} activeEgress = { false, false, false, false };

// ─── Modern Smartphone-Friendly HTML Web Settings Dashboard ───
const char HTML_CONFIG_PAGE[] PROGMEM = R"rawliteral(
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>VirtualLab-HIL Node Settings</title>
  <style>
    * { box-sizing: border-box; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; }
    body { background: #0b0f19; color: #e2e8f0; margin: 0; padding: 16px; display: flex; justify-content: center; }
    .card { background: #131b2e; border: 1px solid #1e293b; border-radius: 14px; max-width: 500px; width: 100%; padding: 22px; box-shadow: 0 10px 30px rgba(0,0,0,0.6); }
    h1 { font-size: 20px; margin: 0 0 4px 0; color: #f97316; display: flex; align-items: center; gap: 8px; }
    .sub { font-size: 12px; color: #94a3b8; margin-bottom: 20px; }
    .sec-title { font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; color: #38bdf8; margin: 20px 0 10px 0; border-bottom: 1px solid #1e293b; padding-bottom: 6px; }
    .btn-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-bottom: 14px; }
    .btn-screen-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(90px, 1fr)); gap: 8px; margin-bottom: 14px; }
    .btn-ctrl { background: #1e293b; color: #f8fafc; border: 1px solid #334155; padding: 12px 10px; border-radius: 8px; font-size: 13px; font-weight: 600; cursor: pointer; transition: 0.15s; display: flex; align-items: center; justify-content: center; gap: 6px; }
    .btn-ctrl:hover { background: #334155; border-color: #0284c7; }
    .btn-ctrl:active { transform: scale(0.97); }
    .btn-primary { background: #f97316; color: #0b0f19; border: none; padding: 12px; border-radius: 8px; font-weight: bold; width: 100%; margin-top: 18px; cursor: pointer; font-size: 14px; transition: 0.2s; }
    .btn-primary:hover { background: #ea580c; }
    .btn-reset { background: #ef444420; color: #ef4444; border: 1px solid #ef444450; margin-top: 10px; }
    .btn-reset:hover { background: #ef444440; }
    label { display: block; font-size: 11px; font-weight: 600; text-transform: uppercase; color: #94a3b8; margin-top: 12px; margin-bottom: 4px; }
    input { width: 100%; background: #0b0f19; border: 1px solid #334155; color: #f8fafc; padding: 10px; border-radius: 6px; font-size: 13px; font-family: monospace; outline: none; }
    input:focus { border-color: #38bdf8; }
    .row { display: flex; gap: 10px; }
    .toast { display: none; background: #10b981; color: #000; padding: 8px 12px; border-radius: 6px; font-size: 12px; font-weight: 600; text-align: center; margin-bottom: 14px; }
    .badge { display: inline-block; padding: 2px 8px; border-radius: 4px; font-size: 10px; font-weight: bold; background: #0284c720; color: #38bdf8; border: 1px solid #0284c740; }
  </style>
</head>
<body>
  <div class="card">
    <h1><span>⚡</span> VirtualLab Node</h1>
    <div class="sub">Hardware-in-the-Loop Web Settings <span class="badge">Deliverable Mini OS</span></div>

    <div id="toast" class="toast">Action updated on physical display!</div>

    <!-- 1. LIVE DISPLAY MINI OS CONTROLS -->
    <div class="sec-title">🖥️ 2.4" Parallel Touch Mini OS Controls</div>
    
    <label>Theme Mode</label>
    <div class="btn-grid">
      <button class="btn-ctrl" onclick="setTheme('dark')">🌙 Dark Mode</button>
      <button class="btn-ctrl" onclick="setTheme('light')">☀️ Light Mode</button>
    </div>

    <label>Screen Orientation</label>
    <div class="btn-grid">
      <button class="btn-ctrl" onclick="setOrient('portrait')">📱 Portrait</button>
      <button class="btn-ctrl" onclick="setOrient('landscape')">🖥️ Landscape</button>
    </div>

    <label>Active Dashboard Switcher</label>
    <div class="btn-screen-grid" style="grid-template-columns: repeat(4, 1fr);">
      <button class="btn-ctrl" onclick="setScreen(0)">1. Ingress</button>
      <button class="btn-ctrl" onclick="setScreen(1)">2. Scope</button>
      <button class="btn-ctrl" onclick="setScreen(2)">3. Actuators</button>
      <button class="btn-ctrl" onclick="setScreen(3)">4. Settings</button>
    </div>

    <label>Touchscreen & Color Panel Setup</label>
    <div class="btn-grid">
      <button class="btn-ctrl" onclick="setInvert(false)">Standard Colors</button>
      <button class="btn-ctrl" onclick="setInvert(true)">Inverted Colors</button>
    </div>
    <button class="btn-ctrl" style="width:100%; margin-top:6px; border-color:#f59e0b80; color:#fbbf24;" onclick="startCalib()">🎯 Calibrate 2.4" Touchscreen (3-Point)</button>

    <!-- 2. NETWORK & GATEWAY CONFIGURATION -->
    <div class="sec-title">🌐 Wi-Fi & Gateway Settings</div>
    <form method="POST" action="/save">
      <label>Wi-Fi Network Name (SSID)</label>
      <input type="text" name="ssid" value="%SSID%" required>

      <label>Wi-Fi Password</label>
      <input type="password" name="password" value="%PASSWORD%">

      <div class="row">
        <div style="flex: 2;">
          <label>FastAPI Backend Host</label>
          <input type="text" name="host" value="%HOST%" required>
        </div>
        <div style="flex: 1;">
          <label>Port</label>
          <input type="number" name="port" value="%PORT%" required>
        </div>
      </div>

      <label>Device Identifier</label>
      <input type="text" name="device_id" value="%DEVICE_ID%" required>

      <label>Telemetry Stream Rate (ms)</label>
      <input type="number" name="interval" value="%INTERVAL%" min="10" max="500" required>

      <button type="submit" class="btn-primary">💾 Save Settings & Reboot</button>
    </form>

    <form method="POST" action="/reset" onsubmit="return confirm('Factory reset all saved settings?');">
      <button type="submit" class="btn-primary btn-reset">⚠️ Factory Reset</button>
    </form>
  </div>

  <script>
    function showToast(msg) {
      const t = document.getElementById('toast');
      t.innerText = msg;
      t.style.display = 'block';
      setTimeout(() => { t.style.display = 'none'; }, 2200);
    }
    async function setTheme(mode) {
      const res = await fetch('/api/theme?mode=' + mode);
      if (res.ok) showToast('Theme set to ' + mode.toUpperCase() + ' on display!');
    }
    async function setOrient(mode) {
      const res = await fetch('/api/orientation?mode=' + mode);
      if (res.ok) showToast('Screen rotated to ' + mode.toUpperCase() + '!');
    }
    async function setScreen(id) {
      const res = await fetch('/api/screen?id=' + id);
      if (res.ok) showToast('Switched to Screen ' + (id + 1) + ' on display!');
    }
    async function setInvert(val) {
      const res = await fetch('/api/invert?mode=' + val);
      if (res.ok) showToast('Color mode set to ' + (val ? 'INVERTED' : 'STANDARD') + '!');
    }
    async function startCalib() {
      const res = await fetch('/api/calibrate');
      if (res.ok) showToast('Touch calibration started — tap the 3 targets on the LCD!');
    }
  </script>
</body>
</html>
)rawliteral";

// ─── Web Server Handlers ─────────────────────────────────────
void handleRoot() {
  String html = FPSTR(HTML_CONFIG_PAGE);
  html.replace("%SSID%", cfg_ssid);
  html.replace("%PASSWORD%", cfg_password);
  html.replace("%HOST%", cfg_serverHost);
  html.replace("%PORT%", String(cfg_serverPort));
  html.replace("%DEVICE_ID%", cfg_deviceId);
  html.replace("%INTERVAL%", String(cfg_interval));
  server.send(200, "text/html", html);
}

void handleApiTheme() {
  String mode = server.arg("mode");
  bool dark = (mode != "light");

  prefs.begin("hil_cfg", false);
  prefs.putBool("theme_dark", dark);
  prefs.end();

#if ENABLE_TFT_DISPLAY
  if (xSemaphoreTake(dataMutex, (TickType_t)100)) {
    displayCmd.pendingTheme = true;
    displayCmd.themeIsDark = dark;
    xSemaphoreGive(dataMutex);
  }
#endif

  server.send(200, "application/json", "{\"status\":\"ok\",\"theme\":\"" + mode + "\"}");
}

void handleApiOrientation() {
  String mode = server.arg("mode");
  int rot = (mode == "landscape") ? 1 : 0;

  prefs.begin("hil_cfg", false);
  prefs.putInt("rotation", rot);
  prefs.end();

#if ENABLE_TFT_DISPLAY
  if (xSemaphoreTake(dataMutex, (TickType_t)100)) {
    displayCmd.pendingOrientation = true;
    displayCmd.newOrientation = rot;
    xSemaphoreGive(dataMutex);
  }
#endif

  server.send(200, "application/json", "{\"status\":\"ok\",\"orientation\":\"" + mode + "\"}");
}

void handleApiScreen() {
  int screenId = server.arg("id").toInt();

#if ENABLE_TFT_DISPLAY
  if (screenId >= 0 && screenId < 4) {
    if (xSemaphoreTake(dataMutex, (TickType_t)100)) {
      displayCmd.pendingScreen = true;
      displayCmd.newScreen = screenId;
      xSemaphoreGive(dataMutex);
    }
  }
#endif

  server.send(200, "application/json", "{\"status\":\"ok\",\"screen\":" + String(screenId) + "}");
}

void handleApiInvert() {
  String mode = server.arg("mode");
  bool inv = (mode == "true" || mode == "1");

  prefs.begin("hil_cfg", false);
  prefs.putBool("invert", inv);
  prefs.end();

#if ENABLE_TFT_DISPLAY
  if (xSemaphoreTake(dataMutex, (TickType_t)100)) {
    displayCmd.pendingInvert = true;
    displayCmd.invertColors = inv;
    xSemaphoreGive(dataMutex);
  }
#endif

  server.send(200, "application/json", "{\"status\":\"ok\",\"invert\":" + String(inv ? "true" : "false") + "}");
}

void handleApiCalibrate() {
#if ENABLE_TFT_DISPLAY
  if (xSemaphoreTake(dataMutex, (TickType_t)100)) {
    displayCmd.pendingCalibrate = true;
    xSemaphoreGive(dataMutex);
  }
#endif
  server.send(200, "application/json", "{\"status\":\"ok\",\"calibrating\":true}");
}

void handleApiStatus() {
  String json = "{";
  json += "\"device_id\":\"" + cfg_deviceId + "\",";
  json += "\"ip\":\"" + (isAPMode ? WiFi.softAPIP().toString() : WiFi.localIP().toString()) + "\",";
  json += "\"ssid\":\"" + (isAPMode ? "VirtualLab-ESP32-Setup" : WiFi.SSID()) + "\",";
  json += "\"rssi\":" + String(WiFi.status() == WL_CONNECTED ? WiFi.RSSI() : 0) + ",";
  json += "\"ws_connected\":" + String(webSocket.isConnected() ? "true" : "false") + ",";
  json += "\"uptime_sec\":" + String(millis() / 1000) + ",";
  json += "\"free_heap\":" + String(ESP.getFreeHeap());
  json += "}";
  server.send(200, "application/json", json);
}

void handleSave() {
  if (server.hasArg("ssid")) cfg_ssid = server.arg("ssid");
  if (server.hasArg("password")) cfg_password = server.arg("password");
  if (server.hasArg("host")) cfg_serverHost = server.arg("host");
  if (server.hasArg("port")) cfg_serverPort = server.arg("port").toInt();
  if (server.hasArg("device_id")) cfg_deviceId = server.arg("device_id");
  if (server.hasArg("interval")) cfg_interval = server.arg("interval").toInt();

  prefs.begin("hil_cfg", false);
  prefs.putString("ssid", cfg_ssid);
  prefs.putString("pass", cfg_password);
  prefs.putString("host", cfg_serverHost);
  prefs.putInt("port", cfg_serverPort);
  prefs.putString("dev_id", cfg_deviceId);
  prefs.putInt("interval", cfg_interval);
  prefs.end();

  server.send(200, "text/html", "<html><body style='background:#0b0f19;color:#22c55e;font-family:sans-serif;text-align:center;padding:40px;'><h2>✅ Settings Saved Successfully!</h2><p>Rebooting ESP32 and connecting to Gateway...</p></body></html>");
  delay(1500);
  ESP.restart();
}

void handleReset() {
  prefs.begin("hil_cfg", false);
  prefs.clear();
  prefs.end();
  server.send(200, "text/html", "<html><body style='background:#0b0f19;color:#ef4444;font-family:sans-serif;text-align:center;padding:40px;'><h2>⚠️ Factory Reset Done!</h2><p>Rebooting into setup mode...</p></body></html>");
  delay(1500);
  ESP.restart();
}

// ─── WebSocket Event Handler (Core 0) ────────────────────────
void webSocketEvent(WStype_t type, uint8_t * payload, size_t length) {
  switch (type) {
    case WStype_DISCONNECTED:
      Serial.println("[WS] Disconnected from Gateway. Fallback: Zeroing all physical outputs.");
      if (xSemaphoreTake(dataMutex, (TickType_t)10)) {
        activeEgress = { false, false, false, false };
        latestOutputs = { 0.0f, 0.0f, 0, 0 };
        xSemaphoreGive(dataMutex);
      }
      break;
    case WStype_ERROR:
      Serial.printf("[WS ERROR] SSL / Socket error: %s\n", (payload != NULL) ? (char*)payload : "Handshake Rejected");
      break;
    case WStype_CONNECTED:
      Serial.println("[WS] Connected to VirtualLab-HIL Gateway! Telemetry streaming active.");
      break;
    case WStype_TEXT:
      {
        StaticJsonDocument<768> doc;
        DeserializationError error = deserializeJson(doc, payload);
        if (error) {
          Serial.printf("[WS RX] JSON parse error: %s\n", error.c_str());
          break;
        }

        if (doc.containsKey("outputs")) {
          JsonObject out = doc["outputs"];
          if (xSemaphoreTake(dataMutex, (TickType_t)10)) {
            // DAC0: True analog output (0..3.3V). Falls back to 0.0V if not active in canvas
            bool hasDac0 = out.containsKey("DAC0") || out.containsKey("dac0");
            activeEgress.dac0 = hasDac0;
            latestOutputs.dac0 = hasDac0 ? (out.containsKey("DAC0") ? (float)out["DAC0"] : (float)out["dac0"]) : 0.0f;

            // DAC1: True analog output (0..3.3V). Falls back to 0.0V if not active in canvas
            bool hasDac1 = out.containsKey("DAC1") || out.containsKey("dac1");
            activeEgress.dac1 = hasDac1;
            latestOutputs.dac1 = hasDac1 ? (out.containsKey("DAC1") ? (float)out["DAC1"] : (float)out["dac1"]) : 0.0f;

            // PWM0: High-speed PWM (0..100%). Falls back to 0 if not active in canvas
            bool hasPwm0 = out.containsKey("PWM0") || out.containsKey("pwm0");
            activeEgress.pwm0 = hasPwm0;
            latestOutputs.pwm0 = hasPwm0 ? (out.containsKey("PWM0") ? (int)out["PWM0"] : (int)out["pwm0"]) : 0;

            // PWM1: High-speed PWM (0..100%). Falls back to 0 if not active in canvas
            bool hasPwm1 = out.containsKey("PWM1") || out.containsKey("pwm1");
            activeEgress.pwm1 = hasPwm1;
            latestOutputs.pwm1 = hasPwm1 ? (out.containsKey("PWM1") ? (int)out["PWM1"] : (int)out["pwm1"]) : 0;

            xSemaphoreGive(dataMutex);
          }
        }
      }
      break;
    default:
      break;
  }
}

// ─── Task 1: Wi-Fi, Web Portal & WebSockets Streamer (Core 0) ──
void TaskNetwork(void * pvParameters) {
  // Load network configuration from Flash NVS (display & touch prefs loaded in setup)
  if (xSemaphoreTake(dataMutex, (TickType_t)100)) {
    prefs.begin("hil_cfg", true);
    cfg_ssid       = prefs.getString("ssid", cfg_ssid);
    cfg_password   = prefs.getString("pass", cfg_password);
    cfg_serverHost = prefs.getString("host", cfg_serverHost);
    cfg_serverPort = prefs.getInt("port", cfg_serverPort);
    cfg_deviceId   = prefs.getString("dev_id", cfg_deviceId);
    cfg_interval   = prefs.getInt("interval", cfg_interval);
    prefs.end();
    xSemaphoreGive(dataMutex);
  }

  // Try connecting to configured Wi-Fi for 8 seconds
  Serial.printf("\n[Network] Connecting to Wi-Fi SSID: %s ...\n", cfg_ssid.c_str());
  WiFi.mode(WIFI_STA);
  WiFi.begin(cfg_ssid.c_str(), cfg_password.c_str());

  unsigned long startAttempt = millis();
  while (WiFi.status() != WL_CONNECTED && millis() - startAttempt < 8000) {
    delay(500);
    Serial.print(".");
  }

  if (WiFi.status() == WL_CONNECTED) {
    isAPMode = false;
    Serial.printf("\n[Wi-Fi] Connected! IP Address: %s\n", WiFi.localIP().toString().c_str());
    Serial.printf("[Web UI] Settings Dashboard available at http://%s/settings\n", WiFi.localIP().toString().c_str());

    // Sync NTP time (19800 sec = GMT+5:30 IST)
    configTime(19800, 0, "pool.ntp.org", "time.google.com");
    Serial.println("[Time] NTP real-time synchronization initialized.");
  } else {
    // Launch Captive Portal AP Mode
    isAPMode = true;
    Serial.println("\n[Wi-Fi] Connection failed. Launching Access Point Setup Portal...");
    WiFi.mode(WIFI_AP);
    WiFi.softAP("VirtualLab-ESP32-Setup");
    dnsServer.start(53, "*", WiFi.softAPIP());
    Serial.printf("[AP] Connect to SSID 'VirtualLab-ESP32-Setup' -> Open http://%s/settings\n", WiFi.softAPIP().toString().c_str());
  }

  // Web Server Routes
  server.on("/", handleRoot);
  server.on("/settings", handleRoot);
  server.on("/api/theme", handleApiTheme);
  server.on("/api/orientation", handleApiOrientation);
  server.on("/api/screen", handleApiScreen);
  server.on("/api/invert", handleApiInvert);
  server.on("/api/calibrate", handleApiCalibrate);
  server.on("/api/status", handleApiStatus);
  server.on("/save", HTTP_POST, handleSave);
  server.on("/reset", HTTP_POST, handleReset);
  server.onNotFound(handleRoot); // Captive portal redirect
  server.begin();

  if (!isAPMode) {
    String cleanHost = cfg_serverHost;
    cleanHost.trim();
    cleanHost.replace("https://", "");
    cleanHost.replace("http://", "");
    cleanHost.replace("wss://", "");
    cleanHost.replace("ws://", "");
    int slashIdx = cleanHost.indexOf('/');
    if (slashIdx != -1) cleanHost = cleanHost.substring(0, slashIdx);
    int colonIdx = cleanHost.indexOf(':');
    if (colonIdx != -1) {
      cfg_serverPort = cleanHost.substring(colonIdx + 1).toInt();
      cleanHost = cleanHost.substring(0, colonIdx);
    }

    if (cfg_serverPort == 443 || cleanHost.endsWith(".onrender.com")) {
      Serial.printf("[WS] Connecting via WSS (SSL 443) to: %s/ws/esp32\n", cleanHost.c_str());
      webSocket.beginSSL(cleanHost.c_str(), 443, "/ws/esp32", "", "");
      String originHeader = "Origin: https://" + cleanHost;
      webSocket.setExtraHeaders(originHeader.c_str());
    } else {
      Serial.printf("[WS] Connecting via Plain WS to: %s:%d/ws/esp32\n", cleanHost.c_str(), cfg_serverPort);
      webSocket.begin(cleanHost.c_str(), cfg_serverPort, "/ws/esp32", "");
      webSocket.setExtraHeaders("Origin: http://localhost");
    }
    webSocket.onEvent(webSocketEvent);
    webSocket.setReconnectInterval(2000);
    webSocket.enableHeartbeat(15000, 4000, 2);
  }

  unsigned long lastSend = 0;

  for (;;) {
    if (isAPMode) {
      dnsServer.processNextRequest();
    }
    server.handleClient();

    if (!isAPMode) {
      webSocket.loop();

      unsigned long now = millis();
      if (webSocket.isConnected() && (now - lastSend >= (unsigned long)cfg_interval)) {
        lastSend = now;

        float a0 = 0, a1 = 0, a2 = 0, a3 = 0;
        int d0 = 0, d1 = 0;

        if (xSemaphoreTake(dataMutex, (TickType_t)5)) {
          a0 = latestInputs.a0;
          a1 = latestInputs.a1;
          a2 = latestInputs.a2;
          a3 = latestInputs.a3;

          d0 = latestInputs.d0;
          d1 = latestInputs.d1;
          xSemaphoreGive(dataMutex);
        }

        char jsonBuf[320];
        int len = snprintf(
          jsonBuf, sizeof(jsonBuf),
          "{\"device_id\":\"%s\",\"timestamp_ms\":%lu,\"inputs\":{\"A0\":%.2f,\"A1\":%.2f,\"A2\":%.2f,\"A3\":%.2f,\"D0\":%d,\"D1\":%d}}",
          cfg_deviceId.c_str(),
          now,
          a0, a1, a2, a3,
          d0, d1
        );

        if (len > 0 && len < (int)sizeof(jsonBuf)) {
          webSocket.sendTXT((uint8_t*)jsonBuf, len);
        }
      }
    }
    vTaskDelay(pdMS_TO_TICKS(5));
  }
}

// ─── Task 2: Hardware Sampling, Actuation & DisplayOS (Core 1) ──
void TaskHardware(void * pvParameters) {
  // Digital Input Setup
  pinMode(HW_D0, INPUT_PULLDOWN);
  pinMode(HW_D1, INPUT_PULLDOWN);

  // High-Speed Hardware PWM Setup (LEDC Channels: 5kHz, 8-bit resolution 0..255)
#if defined(ESP_ARDUINO_VERSION_MAJOR) && (ESP_ARDUINO_VERSION_MAJOR >= 3)
  ledcAttach(HW_PWM0, 5000, 8);
  ledcAttach(HW_PWM1, 5000, 8);
#else
  ledcSetup(0, 5000, 8);
  ledcAttachPin(HW_PWM0, 0);
  ledcSetup(1, 5000, 8);
  ledcAttachPin(HW_PWM1, 1);
#endif

#if ENABLE_TFT_DISPLAY
  pinMode(HW_BTN_NAV, INPUT_PULLUP);
#endif

  unsigned long lastDisplayTick = 0;
  unsigned long lastTouchTick = 0;

  for (;;) {
#if ENABLE_TFT_DISPLAY
    // 1. Process asynchronous Web Settings commands from Core 0
    if (xSemaphoreTake(dataMutex, (TickType_t)2)) {
      if (displayCmd.pendingTheme) {
        displayCmd.pendingTheme = false;
        display.setTheme(displayCmd.themeIsDark);
      }
      if (displayCmd.pendingOrientation) {
        displayCmd.pendingOrientation = false;
        display.setOrientation(displayCmd.newOrientation);
      }
      if (displayCmd.pendingScreen) {
        displayCmd.pendingScreen = false;
        display.setScreen(displayCmd.newScreen);
      }
      if (displayCmd.pendingInvert) {
        displayCmd.pendingInvert = false;
        display.setDisplayInversion(displayCmd.invertColors);
      }
      if (displayCmd.pendingCalibrate) {
        displayCmd.pendingCalibrate = false;
        display.startTouchCalibration();
      }
      xSemaphoreGive(dataMutex);
    }

    // 2. Service 4-Wire Resistive TouchScreen (50 Hz) & Backup BOOT Button
    unsigned long touchNow = millis();
    if (touchNow - lastTouchTick >= 20) {
      lastTouchTick = touchNow;
      display.pollTouch();

      if (display.consumeSettingsChanged()) {
        if (xSemaphoreTake(dataMutex, (TickType_t)20)) {
          prefs.begin("hil_cfg", false);
          prefs.putBool("theme_dark", display.getThemeMode());
          prefs.putInt("rotation", display.isLandscape() ? 1 : 0);
          prefs.end();
          xSemaphoreGive(dataMutex);
        }
      }
      if (display.consumeCalibrationUpdated()) {
        TouchCalibration cal = display.getTouch()->getCalibration();
        if (xSemaphoreTake(dataMutex, (TickType_t)20)) {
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
          xSemaphoreGive(dataMutex);
        }
      }
    }
    handleHardwareNavButton();
#endif

    // 3. Read Analog ADC1 Inputs (12-bit: 0..4095 -> 0..3.3V, 100% Wi-Fi safe)
    float v0 = (analogRead(HW_ADC0) / 4095.0f) * 3.3f;
    float v1 = (analogRead(HW_ADC1) / 4095.0f) * 3.3f;
    float v2 = (analogRead(HW_ADC2) / 4095.0f) * 3.3f;
    float v3 = (analogRead(HW_ADC3) / 4095.0f) * 3.3f;

    // Read Digital Inputs
    int d0 = digitalRead(HW_D0);
    int d1 = digitalRead(HW_D1);

    float curDac0 = 0.0f, curDac1 = 0.0f;
    int curPwm0 = 0, curPwm1 = 0;
    ActiveEgressFlags curActiveEgress = { false, false, false, false };

    if (xSemaphoreTake(dataMutex, (TickType_t)5)) {
      latestInputs.a0 = v0;
      latestInputs.a1 = v1;
      latestInputs.a2 = v2;
      latestInputs.a3 = v3;

      latestInputs.d0 = d0;
      latestInputs.d1 = d1;

      // 4. Actuate Hardware Outputs
      int dacVal0 = constrain((int)((latestOutputs.dac0 / 3.3f) * 255.0f), 0, 255);
      int dacVal1 = constrain((int)((latestOutputs.dac1 / 3.3f) * 255.0f), 0, 255);
      dacWrite(HW_DAC0, dacVal0);
      dacWrite(HW_DAC1, dacVal1);

      // Hardware PWM (LEDC): map duty cycle (0..100% or 0..255) to 8-bit register
      int p0 = latestOutputs.pwm0;
      int pwmDuty0 = (p0 <= 100 && p0 >= 0) ? (p0 * 255) / 100 : p0;
      int p1 = latestOutputs.pwm1;
      int pwmDuty1 = (p1 <= 100 && p1 >= 0) ? (p1 * 255) / 100 : p1;

#if defined(ESP_ARDUINO_VERSION_MAJOR) && (ESP_ARDUINO_VERSION_MAJOR >= 3)
      ledcWrite(HW_PWM0, constrain(pwmDuty0, 0, 255));
      ledcWrite(HW_PWM1, constrain(pwmDuty1, 0, 255));
#else
      ledcWrite(0, constrain(pwmDuty0, 0, 255));
      ledcWrite(1, constrain(pwmDuty1, 0, 255));
#endif

      curDac0 = latestOutputs.dac0;
      curDac1 = latestOutputs.dac1;
      curPwm0 = latestOutputs.pwm0;
      curPwm1 = latestOutputs.pwm1;
      curActiveEgress = activeEgress;

      xSemaphoreGive(dataMutex);
    }

#if ENABLE_TFT_DISPLAY
    // ─── Active Output PIN Algorithm & Dual-Trace Mini Oscilloscope ───
    struct ActivePinTrace {
      const char* name;
      float val;
    };
    ActivePinTrace activePins[4];
    int activePinCount = 0;

    if (curActiveEgress.dac0) {
      activePins[activePinCount++] = { "DAC0 (25)", curDac0 };
    }
    if (curActiveEgress.dac1) {
      activePins[activePinCount++] = { "DAC1 (26)", curDac1 };
    }
    if (curActiveEgress.pwm0) {
      float pwm0V = (curPwm0 <= 100 && curPwm0 >= 0) ? (curPwm0 / 100.0f) * 3.3f : (curPwm0 / 255.0f) * 3.3f;
      activePins[activePinCount++] = { "PWM0 (5)", pwm0V };
    }
    if (curActiveEgress.pwm1) {
      float pwm1V = (curPwm1 <= 100 && curPwm1 >= 0) ? (curPwm1 / 100.0f) * 3.3f : (curPwm1 / 255.0f) * 3.3f;
      activePins[activePinCount++] = { "PWM1 (23)", pwm1V };
    }

    if (activePinCount == 0) {
      // No active egress outputs: Fall back to monitoring primary analog input A0
      display.setActiveScopePins("A0 (VP)", v0);
      display.feedScopeSample(v0);
    } else if (activePinCount == 1) {
      display.setActiveScopePins(activePins[0].name, activePins[0].val);
      display.feedScopeSample(activePins[0].val);
    } else {
      display.setActiveScopePins(activePins[0].name, activePins[0].val, activePins[1].name, activePins[1].val);
      display.feedScopeSample(activePins[0].val, activePins[1].val);
    }

    // Feed raw voltages into rock-solid auto-detection DSP engine
    display.feedInputDiagnostics(v0, v1, v2, v3, d0, d1);

    // Update DisplayOS screen at smooth 20 FPS (every 50 ms)
    unsigned long now = millis();
    if (now - lastDisplayTick >= 50) {
      lastDisplayTick = now;
      float aArr[4] = { v0, v1, v2, v3 };
      int dArr[2] = { d0, d1 };
      float dacArr[2] = { curDac0, curDac1 };
      int pwmArr[4] = { curPwm0, curPwm1, 0, 0 };
      int dOutArr[3] = { 0, 0, 0 };

      const char* activeSSID = isAPMode ? "VirtualLab-ESP32-Setup" : cfg_ssid.c_str();
      String activeIPStr = isAPMode ? WiFi.softAPIP().toString() : WiFi.localIP().toString();

      display.tick(
        WiFi.status() == WL_CONNECTED,
        webSocket.isConnected(),
        WiFi.status() == WL_CONNECTED ? WiFi.RSSI() : 0,
        aArr, dArr, dacArr, pwmArr, dOutArr,
        cfg_deviceId.c_str(),
        activeIPStr.c_str(),
        cfg_serverHost.c_str(),
        cfg_serverPort,
        isAPMode,
        activeSSID
      );
    }
#endif

    vTaskDelay(pdMS_TO_TICKS(10)); // 100 Hz hardware loop
  }
}

// ─── Arduino Setup ───────────────────────────────────────────
void setup() {
  Serial.begin(115200);
  dataMutex = xSemaphoreCreateMutex();

#if ENABLE_TFT_DISPLAY
  // Ensure clean v2.4 migration & load persisted touch/theme prefs before tasks start
  prefs.begin("hil_cfg", false);
  if (!prefs.getBool("v24_init3", false)) {
    prefs.putBool("v24_init3", true);
    prefs.putInt("rotation", TFT_ORIENTATION);
    prefs.putBool("invert", true);
    prefs.putBool("ts_cal_ok", false);
  }
  bool bootDark   = prefs.getBool("theme_dark", true);
  int  bootRot    = prefs.getInt("rotation", TFT_ORIENTATION);
  bool bootInvert = prefs.getBool("invert", true);
  bool hasCalib   = prefs.getBool("ts_cal_ok", false);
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
  }
  prefs.end();

  // Initialize 2.4" Parallel Touch DisplayOS
  display.applyTheme(bootDark);
  display.begin(bootRot);
  display.setDisplayInversion(bootInvert);

  // Auto-detect which D0..D7 pins pair with RS (32) and CS (33) for Touch
  const int busDataPins[8] = { TFT_D0, TFT_D1, TFT_D2, TFT_D3, TFT_D4, TFT_D5, TFT_D6, TFT_D7 };
  if (display.getTouch()->autoDetectTouchPins(busDataPins) && !hasCalib) {
    // First-time boot calibration (3 quick taps, persisted to NVS Flash)
    display.startTouchCalibration();
  }
#endif

  // Create Core 0 Task (Network, Web Server & WebSocket TLS Client)
  xTaskCreatePinnedToCore(
    TaskNetwork,
    "TaskNetwork",
    16384,
    NULL,
    1,
    NULL,
    0 // Core 0
  );

  // Create Core 1 Task (Hardware ADC/DAC Actuation & DisplayOS Engine)
  xTaskCreatePinnedToCore(
    TaskHardware,
    "TaskHardware",
    8192,
    NULL,
    2,
    NULL,
    1 // Core 1
  );
}

void loop() {
  // FreeRTOS tasks handle all processing
  vTaskDelete(NULL);
}
