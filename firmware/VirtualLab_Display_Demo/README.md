# VirtualLab-HIL — Standalone 2.8" ILI9341 TFT Display Demo

This sketch runs **completely standalone** on an ESP32 connected to a **2.8-inch SPI TFT LCD (ILI9341 controller, 240x320, non-touch)**.

It requires **no Wi-Fi credentials**, **no server connection**, and **no external sensors/breadboard circuit**. It is specifically designed for you to plug in your screen, upload the code, and immediately verify the display hardware, wiring, contrast, and graphics engine on your desk.

---

## 1. Hardware Pinout (VSPI SPI Bus)

| 2.8" TFT Pin Name | ESP32 GPIO Pin | Function / Notes |
|:---|:---|:---|
| **VCC** | **3.3V** (or 5V if module has AMS1117 regulator) | Module Power |
| **GND** | **GND** | Ground |
| **CS** | **GPIO 15** | SPI Chip Select |
| **RESET / RST** | **GPIO 4** | Display Reset (or wire to ESP32 `EN`) |
| **DC / RS** | **GPIO 2** | Data / Command Selection |
| **SDI / MOSI** | **GPIO 23** | Hardware VSPI Master Out |
| **SCK / CLK** | **GPIO 18** | Hardware VSPI Clock |
| **LED / BL** | **GPIO 21** (or 3.3V) | Backlight LED (Active HIGH) |
| **SDO / MISO** | *Leave Disconnected* | Write-only display |

> **Tip:** If your display module has an `LED` or `BL` pin, you can connect it directly to the ESP32's **3.3V** pin for 100% constant brightness, or connect it to **GPIO 21** as configured in this sketch.

---

## 2. Arduino IDE Setup Instructions

### Step 1: Install Required Libraries
Open Arduino IDE and navigate to:
**Sketch** $\to$ **Include Library** $\to$ **Manage Libraries...**
Search for and install:
1. **`Adafruit ILI9341`** by Adafruit
2. **`Adafruit GFX Library`** by Adafruit

### Step 2: Open the Sketch
Open the file:
`firmware/VirtualLab_Display_Demo/VirtualLab_Display_Demo.ino`
*(Arduino IDE requires the `.ino` file and its containing folder to share the exact same name, which is already configured).*

### Step 3: Select Board & Port
- **Board**: `ESP32 Dev Module` (or `NodeMCU-32S`)
- **Port**: Select the COM port corresponding to your connected ESP32.
- **Upload Speed**: `921600` (or `115200` if flashing fails).

### Step 4: Click Upload
Press the **Upload** arrow ($\to$). Once flashing completes, open the Serial Monitor at **115200 baud** to see live boot telemetry.

---

## 3. What You Will See on the Screen

1. **Boot Splash Screen**:
   - Glowing Cyberpunk card with `"VirtualLab HARDWARE NODE"`.
   - Cyan animated initialization progress bar.
2. **Auto-Cycling Dashboards (Cycles every 4.5 seconds with countdown line)**:
   - **Page 0: Dashboard Overview**: Live ADC voltages (A0–A5), Digital I/O states, and Actuators.
   - **Page 1: Real-Time Mini Oscilloscope**: Real-time $10\text{ Hz}$ sine wave waveform, grid reticle, $V_{\text{pk-pk}}$, and frequency readout.
   - **Page 2: Smart Pin Auto-Detection Map**: Color-coded badges showing active signal detection (`ACTIVE SENSING`, `TIED TO 3.3V VCC`, `TIED TO 0.0V GND`, `DISCONNECTED`).
   - **Page 3: Actuator Gauges & PWM Meters**: Live dual analog voltmeters for DAC0/DAC1 and dynamic PWM duty bars.
   - **Page 4: System Telemetry & Diagnostics**: Live uptime counter, available Free SRAM heap, and dual-core status.
3. **Event Notification Toast Banners**:
   - Every 9 seconds, an alert pops up at the bottom footer displaying real-time events.
