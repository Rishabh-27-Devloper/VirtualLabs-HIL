# VirtualLab-HIL — 2.4" Parallel Touch TFT Shield Deliverable Device Guide

This guide details the **Mobile OS (DisplayOS)** firmware architecture, safe ESP32 wiring, and touchscreen integration for the **2.4-inch Arduino TFT LCD Shield (ILI9341 / SPFD5408, 240x320, 8-Bit Parallel + 4-Wire Resistive Touch)**.

---

## 1. Electrical Safety Rules (Read Before Wiring!)

1. **Power**: Connect Shield `5V` → ESP32 `VIN (5V)` and Shield `GND` → ESP32 `GND`. Measure the shield's `3V3` pin with a multimeter first: if it reads `< 2.8V` (no onboard 3.3V LDO output feeding that rail), connect **ESP32 `3.3V` → Shield `3V3`** so the backlight and `74HC245` buffers get full `3.3V` power. (If `3V3` already reads `3.30V`, leave it disconnected.)
2. **Write-Only Read Guard (`LCD_RD`)**: Connect Shield `LCD_RD` (`J3` pin 5) directly to **ESP32 `3.3V`**. Holding `LCD_RD` HIGH prevents the display from driving the data bus back toward the ESP32.
3. **Wi-Fi + ADC1 Rule**: On ESP32 WROOM-32, Wi-Fi disables `ADC2`, and `GPIO 34–39` are input-only. `GPIO 32` (`ADC1_CH4`) and `GPIO 33` (`ADC1_CH5`) are the **only** bidirectional `ADC1` pins and are dedicated to Touch `XM` (`LCD_RS`) and `YP` (`LCD_WR`).
4. **`microSD` Slot**: Leave `SD_CS`, `SD_DI`, `SD_DO`, and `SD_SCK` (`J1`) disconnected to preserve GPIOs for VirtualLab HIL.

---

## 2. Conflict-Free ESP32 WROOM-32 Wiring Table

### A. 2.4" Parallel TFT Shield & Resistive Touch
| Shield Header & Pin | Arduino Uno Pin | ESP32 GPIO | Function |
| :--- | :---: | :---: | :--- |
| **J4** `5V` | `5V` | **`VIN / 5V`** | Backlight + Onboard 3.3V LDO input |
| **J4** `GND` | `GND` | **`GND`** | Common ground |
| **J3** `LCD_RST` | `A4` | **`GPIO 4`** | Hardware Reset |
| **J3** `LCD_CS` | `A3` | **`GPIO 33`** | Chip Select + **Touch `YP` (`ADC1_CH5`)** |
| **J3** `LCD_RS` | `A2` | **`GPIO 32`** | Data/Command + **Touch `XM` (`ADC1_CH4`)** |
| **J3** `LCD_WR` | `A1` | **`GPIO 15`** | Write Strobe *(held HIGH during touch)* |
| **J3** `LCD_RD` | `A0` | **`3.3V`** | Tied HIGH (write-only bus) |
| **J1** `LCD_D0` | `D8` | **`GPIO 14`** | Parallel Data Bit 0 + **Touch `XP`** |
| **J1** `LCD_D1` | `D9` | **`GPIO 27`** | Parallel Data Bit 1 + **Touch `YM`** |
| **J2** `LCD_D2` | `D2` | **`GPIO 16`** | Parallel Data Bus Bit 2 |
| **J2** `LCD_D3` | `D3` | **`GPIO 17`** | Parallel Data Bus Bit 3 |
| **J2** `LCD_D4` | `D4` | **`GPIO 18`** | Parallel Data Bus Bit 4 |
| **J2** `LCD_D5` | `D5` | **`GPIO 19`** | Parallel Data Bus Bit 5 |
| **J2** `LCD_D6` | `D6` | **`GPIO 21`** | Parallel Data Bus Bit 6 |
| **J2** `LCD_D7` | `D7` | **`GPIO 22`** | Parallel Data Bus Bit 7 |

### B. VirtualLab-HIL Sensor & Actuator Pins
| VirtualLab Pin | ESP32 GPIO | Mode |
| :--- | :---: | :--- |
| **`A0`, `A1`, `A2`, `A3`** | `36 (VP)`, `39 (VN)`, `34`, `35` | 12-bit ADC1 Analog Ingress (0–3.3V) |
| **`D0`, `D1`** | `GPIO 13`, `GPIO 2` | Digital Ingress (Internal Pulldown) |
| **`DAC0`, `DAC1`** | `GPIO 25`, `GPIO 26` | True 8-bit Analog Egress (0–3.3V) |
| **`PWM0`, `PWM1`** | `GPIO 5`, `GPIO 23` | High-Speed Hardware LEDC PWM (5 kHz) |
| **Backup Button** | `GPIO 0 (BOOT)` | Physical single-click tab switcher |

---

## 3. Touchscreen Control & DisplayOS Features

- **Direct Bottom Tab Bar Tapping**: Tap **`[IN]`**, **`[SCOPE]`**, **`[OUT]`**, or **`[SET]`** directly on the bottom dock to jump to any screen.
- **Horizontal Swipe Navigation**: Swipe left or right across the content area to cycle between screens.
- **Scope Tap-to-Freeze (`HOLD` / `LIVE`)**: Tap anywhere on the Waveform Studio screen (`SCOPE`) to freeze or resume the live trace capture.
- **On-Screen Quick Controls (`SET`)**: Tap **`DARK`/`LIGHT`**, **`PORT`/`LAND`**, or **`CALIB`** right on Page 4 (`SYSTEM SETTINGS`).
- **3-Point Interactive Touch Calibration**:
  - Trigger from the **`CALIB`** button on the Settings screen or **`🎯 Calibrate 2.4" Touchscreen`** in the Web Settings UI (`http://<ip>/settings`).
  - Tap the 3 targets as instructed — `DisplayOS` automatically solves axis swap/inversion (`swapXY`, `invX`, `invY`) and saves bounds to non-volatile NVS flash.
- **Zero Library Config Headaches**: `ParallelTFT.h` and `TouchDriver.h` are vendored directly inside `firmware/VirtualLab_ESP32/` and use standard `Adafruit_GFX` (no `TFT_eSPI` `User_Setup.h` editing required).

> [!TIP]
> **If Red and Blue Colors Appear Swapped**:
> Open `firmware/VirtualLab_ESP32/ParallelTFT.h` and change `#define TFT_SWAP_RB 0` to `#define TFT_SWAP_RB 1`.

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
