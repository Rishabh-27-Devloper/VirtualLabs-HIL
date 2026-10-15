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

## 2. Driver Selection: Fix for 80px Corrupted / Static Band (`TFT_DRIVER_TYPE`)

Many modern 2.8" SPI TFT modules sold as "ILI9341" actually feature an **ST7789V** driver IC. When an ST7789 display is driven with ILI9341 commands, the panel cannot map the full memory window and leaves an **~80-pixel band of corrupted static / random pixels** along one edge!

To resolve this, select your driver at the top of the sketch:

```cpp
#define TFT_DRIVER_TYPE 1  // 0 = ILI9341 (Legacy)
                           // 1 = ST7789  (Fixes the 80px corrupted noise band on modern panels!) [DEFAULT]
```

### Required Library for ST7789:
In Arduino IDE, go to **Sketch** $\to$ **Include Library** $\to$ **Manage Libraries...** and install:
- **`Adafruit ST7735 and ST7789 Library`** by Adafruit.

---

## 3. Display Orientation Setting (`TFT_ORIENTATION`)

Standard 2.8-inch TFT LCD modules are natively manufactured as **240x320 Portrait** displays. You can configure the orientation directly at the top of the sketch:

```cpp
#define TFT_ORIENTATION 0  // 0 = Portrait (240x320)  — Native Vertical / Handheld Instrument [DEFAULT]
                           // 1 = Landscape (320x240) — Horizontal Benchtop View (Full wide 2.8" display)
                           // 2 = Portrait Inverted (240x320)
                           // 3 = Landscape Inverted (320x240)
```

- **Portrait Mode (`0` or `2`)**: Custom designed for the vertical 240x320 form factor. All 6 ADC cards, digital tiles, oscilloscope frame, pin auto-detection table, and dials fit inside the 240-pixel screen width with zero clipping!
- **Landscape Mode (`1` or `3`)**: Reconfigures the UI into the wide 320x240 benchtop layout.

---

## 4. Push-Button Screen Navigation (No Auto-Carousel)

Auto-carousel is **permanently disabled**. The display acts like a professional lab benchtop instrument (oscilloscope or multimeter) where the screen **only** switches when you press the button:
- **Onboard Button**: The ESP32's onboard **BOOT** button (GPIO 0) is ready to use out of the box with zero extra wiring.
- **External Enclosure Button**: Connect any tactile push button between **GPIO 0** and **GND**.

### Modern Button Gestures:
- **Single Click**: Advance to next screen (`1/6` $\to$ `2/6` $\to$ `3/6` $\to$ `4/6` $\to$ `5/6` $\to$ `6/6` $\to$ `1/6`).
- **Double Click (Quick)**: **Toggle Theme** instantly (**Dark Mode** $\leftrightarrow$ **Light Mode**)!
- **Long Press (Hold 1s)**: **Toggle Orientation** (**Portrait** $\leftrightarrow$ **Landscape**)!

---

## 5. Arduino IDE Setup Instructions

### Step 1: Install Required Libraries
Open Arduino IDE and navigate to:
**Sketch** $\to$ **Include Library** $\to$ **Manage Libraries...**
Search for and install:
1. **`Adafruit ST7735 and ST7789 Library`** by Adafruit (Required for ST7789 driver)
2. **`Adafruit ILI9341`** by Adafruit (For legacy ILI9341)
3. **`Adafruit GFX Library`** by Adafruit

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

## 6. 6 Modern Smartphone-Grade Dashboards

1. **Top Status Bar (Every Screen)**:
   - Digital clock, brand pill badge (`VL-HIL 2.8"`), 4-bar stepped Wi-Fi signal icon, battery level icon, and live link badge (`● LIVE`).
2. **Top App Bar**:
   - Bold screen titles, subtitle breadcrumbs, and hairline border dividers.
3. **6 Dashboards (Switch on Button Press)**:
   - **Page 0: Telemetry Overview**: Rounded ADC voltage cards with level bars, 5 Digital tiles, and Actuator egress.
   - **Page 1: Waveform Studio**: Real-time $10\text{ Hz}$ sine wave waveform, soft grid reticle, $V_{\text{pk-pk}}$, and frequency readout.
   - **Page 2: Smart Pin Map**: Color-coded badges showing active signal detection (`ACTIVE SENSING`, `TIED TO 3.3V`, `TIED TO GND`, `FLOATING`).
   - **Page 3: Actuator Controls**: Live dual analog voltmeters for DAC0/DAC1 and dynamic PWM duty bars.
   - **Page 4: Device Diagnostics**: Grouped iOS-style card showing Local IP, Free SRAM heap with progress bar, and uptime.
   - **Page 5: Mobile Web Settings & Scannable QR Code**:
     - High-contrast pure white card with a **scannable 29x29 QR code** pointing to `http://192.168.4.1/settings`.
     - Point your smartphone camera at the screen to instantly open the mobile control panel.
     - On-screen toggles for Dark/Light Theme, Screen Orientation, and Driver.
