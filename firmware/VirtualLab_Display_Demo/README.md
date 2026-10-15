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
| **Push Button** | **GPIO 0 (BOOT)** | Press to advance to the next screen. Auto-carousel is permanently stopped. (Works with onboard BOOT button or external button -> GND) |

> **Tip:** If your display module has an `LED` or `BL` pin, you can connect it directly to the ESP32's **3.3V** pin for 100% constant brightness, or connect it to **GPIO 21** as configured in this sketch.

---

## 2. Display Orientation Setting (`TFT_ORIENTATION`)

Standard 2.8-inch TFT LCD modules are natively manufactured as **240x320 Portrait** displays. You can configure the orientation directly at the top of the sketch:

```cpp
#define TFT_ORIENTATION 0  // 0 = Portrait (240x320)  — Native Vertical / Handheld Instrument [DEFAULT]
                           // 1 = Landscape (320x240) — Horizontal Benchtop View
                           // 2 = Portrait Inverted (240x320)
                           // 3 = Landscape Inverted (320x240)
```

- **Portrait Mode (`0` or `2`)**: Custom designed for the vertical 240x320 form factor. All 6 ADC cards, digital tiles, oscilloscope frame, pin auto-detection table, and dials fit inside the 240-pixel screen width with zero clipping!
- **Landscape Mode (`1` or `3`)**: Reconfigures the UI into the wide 320x240 benchtop layout.

---

## 3. Push-Button Screen Navigation (No Auto-Carousel)

Auto-carousel is **permanently disabled**. The display acts like a professional lab benchtop instrument (oscilloscope or multimeter) where the screen **only** switches when you press the button:
- **Onboard Button**: The ESP32's onboard **BOOT** button (GPIO 0) is ready to use out of the box with zero extra wiring.
- **External Enclosure Button**: Connect any tactile push button between **GPIO 0** and **GND**.

### Operation:
- Press the button to instantly switch to the next dashboard (`1/5` $\to$ `2/5` $\to$ `3/5` $\to$ `4/5` $\to$ `5/5` $\to$ `1/5`).
- The display stays rock-solid on the selected screen and updates live waveforms, voltages, and dials with zero flicker.
- The footer displays the current page index (`1/5: Overview`), the button cue (`[BTN:NEXT]`), and highlights the active page segment along the bottom cyan indicator line.

---

## 3. Arduino IDE Setup Instructions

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

## 4. 5 Interactive Lab Dashboards

1. **Boot Splash Screen**:
   - Glowing Cyberpunk card with `"VirtualLab HARDWARE NODE"`.
   - Cyan animated initialization progress bar.
2. **5 Dashboards (Switch on Button Press)**:
   - **Page 0: Dashboard Overview**: Live ADC voltages (A0–A5), Digital I/O states, and Actuators.
   - **Page 1: Real-Time Mini Oscilloscope**: Real-time $10\text{ Hz}$ sine wave waveform, grid reticle, $V_{\text{pk-pk}}$, and frequency readout.
   - **Page 2: Smart Pin Auto-Detection Map**: Color-coded badges showing active signal detection (`ACTIVE SENSING`, `TIED TO 3.3V VCC`, `TIED TO 0.0V GND`, `DISCONNECTED`).
   - **Page 3: Actuator Gauges & PWM Meters**: Live dual analog voltmeters for DAC0/DAC1 and dynamic PWM duty bars.
   - **Page 4: System Telemetry & Diagnostics**: Live uptime counter, available Free SRAM heap, and dual-core status.
