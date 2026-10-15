# VirtualLab-HIL — 2.8" SPI TFT LCD Deliverable Device Guide

This guide details the **Mobile OS (DisplayOS)** firmware architecture for the 2.8-inch SPI TFT LCD (240x320) connected to an ESP32 Hardware-in-the-Loop (HIL) node.

---

## 1. Hardware Pinout & Wiring

Connect the 2.8" SPI TFT display and navigation button to the ESP32 VSPI hardware bus:

| TFT Display Pin | ESP32 GPIO Pin | Description / Electrical Spec |
|:---|:---|:---|
| **VCC** | `3.3V` (or `5V`) | Module power (onboard 3.3V LDO regulator) |
| **GND** | `GND` | System common ground |
| **CS** | `GPIO 15` | SPI Chip Select |
| **RESET (RST)** | `GPIO 4` | Display hardware reset (or tied to ESP32 EN) |
| **DC / RS** | `GPIO 2` | Data / Command register select |
| **MOSI / SDI** | `GPIO 23` | Hardware VSPI MOSI (Master Out Slave In) |
| **SCK / CLK** | `GPIO 18` | Hardware VSPI SCK (Serial Clock up to 40MHz) |
| **LED / BL** | `GPIO 21` | Backlight LED control (or tied to 3.3V) |
| **MISO / SDO** | *Not Connected* | Display is write-only |
| **Push Button** | `GPIO 0 (BOOT)` | Single-click screen switcher (Active LOW to GND) |

> [!TIP]
> **Noise / Snow Band Fix (`ST7789` vs `ILI9341`)**:
> If you observe an ~80px band of corrupted static/snow pixels on one edge of the screen, your module uses an **ST7789** controller. In both `VirtualLab_Display_Demo.ino` and `VirtualLab_ESP32.ino`, set:
> ```cpp
> #define TFT_DRIVER_TYPE 1  // 1 = ST7789 (Fixes 80px noise band), 0 = ILI9341
> ```

---

## 2. DisplayOS Architecture & Key Updates

### A. Simple, Clean Single-Click Button
- The physical push button on **GPIO 0 (BOOT)** has been restored to a **pure, instantaneous single-click screen switcher**.
- Multi-click gestures, double-clicks, and 1-second long-presses have been **completely eliminated**.
- **No Popup Spam**: The intrusive "EVENT" popup toast banner that fired on every button press has been removed. Screen transitions are clean and silent, tracked smoothly by the capsule dots in the bottom navigation dock.

### B. Web Settings UI & Dynamic QR Code
All device configuration (Theme, Orientation, HIL Pin Mapping) is managed via the **Mobile Web Settings UI**:
- **Dynamic Scannable QR Code**:
  - The QR Code on Page 6 is **not** hardcoded. It uses the embedded `ricmoo/QRCode` engine to dynamically generate an ISO-compliant QR matrix for the active network configuration:
    ```text
    http://<current_ip>/settings
    ```
  - In Wi-Fi Station Mode, it dynamically encodes the assigned DHCP IP (e.g., `http://192.168.1.105/settings`).
  - In AP Mode, it encodes `http://192.168.4.1/settings`.
- **On-Screen Instructions**:
  ```text
  To change settings, Connect to Wi-Fi:
  "<active_SSID>"
  and scan the QR Code to open Settings:
  ```
- **Live Mobile Web Controls**:
  Opening `http://<current_ip>/settings` on your phone allows you to:
  - Toggle **🌙 Dark Mode** / **☀️ Light Mode** with instant live display update.
  - Rotate screen between **📱 Portrait (240x320)** and **🖥️ Landscape (320x240)**.
  - Switch active dashboard pages directly from your phone.
  - Configure Wi-Fi credentials and FastAPI WebSocket Gateway parameters.
  - All settings are saved to non-volatile flash (`Preferences`) and persist across power cycles.

### C. Live Real-Time Clock
- The static `10:24` clock has been replaced with an active real-time clock:
  - When connected to Wi-Fi, it synchronizes via NTP (`configTime(19800, 0, "pool.ntp.org")`) and displays live wall-clock time (`HH:MM`).
  - During boot or offline mode, it displays live ticking elapsed uptime (`MM:SS`), updating every second.

### D. Color-Coded Connection Status Indicator Dot
- The meaningless full-charge battery icon has been replaced with a real-time connection status dot:
  - **● Green `LIVE`**: Active WebSocket stream connected to Cloud Gateway (<35ms latency).
  - **● Amber `SYNC`**: Wi-Fi connected to local AP, synchronizing with backend.
  - **● Red `OFFL`**: Disconnected from network or running in Captive Portal AP mode.

### E. Stabilized Pin Auto-Detection DSP (Zero Flapping)
- **Problem**: Floating ESP32 ADC pins have ~10 MΩ input impedance and act as antennae picking up 50Hz mains hum (100mV–350mV peak-to-peak). The previous 0.08V variance threshold combined with a periodic 60-sample reset caused pins to dance erratically between `TIED TO GND`, `ACTIVE WAVE`, and `OPEN FLOAT`.
- **Solution**:
  1. **Higher Active Threshold**: Active signals require $\Delta V \ge 0.45\text{V}$, safely above breadboard electromagnetic noise.
  2. **Solid DC Rails**:
     - `TIED TO GND`: Requires $V < 0.08\text{V}$ AND $\Delta V < 0.06\text{V}$.
     - `TIED TO 3.3V`: Requires $V > 3.15\text{V}$ AND $\Delta V < 0.06\text{V}$.
  3. **Continuous 30-Sample Sliding Window**: Eliminated the periodic reset that dropped variance to zero.
  4. **10-Sample Hysteresis Latch**: Requires a candidate state to remain consistent for 10 consecutive ticks (100ms) before updating the display.
  - **Result**: Open pins stay rock-solidly `OPEN / FLOAT`. Grounded pins stay solidly `0.0V GND`. Signal pins stay solidly `ACTIVE WAVE`.

---

## 3. The 6 Modern Dashboard Pages

1. **Page 1/6 — Overview Telemetry**: All 6 analog ADC ingress channels (with voltage bars), 5 digital inputs, dual DAC outputs, and PWM duty cycle meters.
2. **Page 2/6 — Waveform Studio**: Real-time 10Hz digital oscilloscope trace with graticule grid, $V_{pp}$ measurement, and lock indicator.
3. **Page 3/6 — Pin Auto-Detection Map**: Real-time impedance and state analyzer for pins A0–A5 with color-coded status badges.
4. **Page 4/6 — Actuator Controls**: Dual continuous DAC output gauges and high-speed PWM spectrum bars.
5. **Page 5/6 — Device Diagnostics**: IP address, Gateway host, TLS port, free SRAM heap, dual-core allocation, and uptime counter.
6. **Page 6/6 — Mobile Web Settings & Dynamic QR Code**: Dynamic QR code pointing to `http://<current_ip>/settings` with active Wi-Fi instructions.

---

## 4. Required Arduino Libraries

Install these libraries via **Arduino IDE -> Tools -> Manage Libraries**:
1. `Adafruit GFX Library` by Adafruit
2. `Adafruit ST7735 and ST7789 Library` by Adafruit (Required for ST7789)
3. `Adafruit ILI9341` by Adafruit (Required for ILI9341)
4. `WebSockets` by Markus Sattler (for `VirtualLab_ESP32.ino`)
5. `ArduinoJson` (v6.x) by Benoit Blanchon (for `VirtualLab_ESP32.ino`)

> [!NOTE]
> The QR code generator (`qrcode.h` and `qrcode.c`) is already vendored directly inside the sketch folders — no external QR library installation is needed.
