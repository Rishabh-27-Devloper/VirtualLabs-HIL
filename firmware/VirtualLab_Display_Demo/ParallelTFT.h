/*
 * ==============================================================================
 * VirtualLab-HIL — ParallelTFT.h
 * Self-contained High-Speed 8-Bit Parallel (MCU8080) TFT Driver for ESP32
 * Supports BOTH ILI9341 (8-bit cmd) and SPFD5408 / ILI9325 (16-bit reg) shields!
 * Inherits directly from Adafruit_GFX for drop-in DisplayOS compatibility.
 * ==============================================================================
 */

#ifndef PARALLEL_TFT_H
#define PARALLEL_TFT_H

#include <Arduino.h>
#include <Adafruit_GFX.h>

#if defined(ESP32) || defined(ARDUINO_ARCH_ESP32)
  #include <soc/gpio_reg.h>
#endif

// Set to 1 if Red and Blue colors appear swapped on your specific shield panel
#ifndef TFT_SWAP_RB
  #define TFT_SWAP_RB 0
#endif

// 0 = Auto-detect via LCD_RD (falls back to ILI9341 if LCD_RD is tied to 3.3V)
// 1 = Force ILI9341 / ST7789 / ILI9340 family (0x2A/0x2B/0x2C)
// 2 = Force SPFD5408 / ILI9325 / ILI9328 family (0x0020/0x0021/0x0022)
#ifndef TFT_FORCE_FAMILY
  #define TFT_FORCE_FAMILY 0
#endif

class ParallelTFT : public Adafruit_GFX {
private:
  int _cs, _rs, _wr, _rst, _rd;
  int _d[8];

  uint32_t _dataMaskAll;
  uint32_t _dataSetLut[256];
  uint32_t _dataClrLut[256];
  bool _allDataBelow32;

  bool _isIli932x; // true for SPFD5408 (0x5408) / ILI9325 (0x9325) / ILI9328
  uint16_t _detectedId;

  inline void delayShort() {
    // ~100ns @ 240MHz so 74HC245 buffers at 3.3V and Dupont wires settle cleanly
    __asm__ __volatile__(
      "nop; nop; nop; nop; nop; nop; nop; nop;"
      "nop; nop; nop; nop; nop; nop; nop; nop;"
      "nop; nop; nop; nop; nop; nop; nop; nop;"
    );
  }

  inline void setPinHigh(int pin) {
#if defined(CONFIG_IDF_TARGET_ESP32)
    if (pin < 32) {
      REG_WRITE(GPIO_OUT_W1TS_REG, (1UL << pin));
    } else {
      REG_WRITE(GPIO_OUT1_W1TS_REG, (1UL << (pin - 32)));
    }
#else
    digitalWrite(pin, HIGH);
#endif
  }

  inline void setPinLow(int pin) {
#if defined(CONFIG_IDF_TARGET_ESP32)
    if (pin < 32) {
      REG_WRITE(GPIO_OUT_W1TC_REG, (1UL << pin));
    } else {
      REG_WRITE(GPIO_OUT1_W1TC_REG, (1UL << (pin - 32)));
    }
#else
    digitalWrite(pin, LOW);
#endif
  }

  inline void wrStrobe() {
    delayShort(); // Setup time before WR falling edge
    setPinLow(_wr);
    delayShort(); // Hold WR LOW (~100ns)
    setPinHigh(_wr);
    delayShort(); // Recovery before next byte
  }

  inline void writeBus8(uint8_t val) {
#if defined(CONFIG_IDF_TARGET_ESP32)
    if (_allDataBelow32) {
      REG_WRITE(GPIO_OUT_W1TC_REG, _dataClrLut[val]);
      REG_WRITE(GPIO_OUT_W1TS_REG, _dataSetLut[val]);
      wrStrobe();
      return;
    }
#endif
    for (int i = 0; i < 8; i++) {
      if ((val >> i) & 1) setPinHigh(_d[i]);
      else setPinLow(_d[i]);
    }
    wrStrobe();
  }

  inline void writeCmd(uint8_t cmd) {
    setPinLow(_rs);
    writeBus8(cmd);
    setPinHigh(_rs);
  }

  inline void writeData8(uint8_t data) {
    setPinHigh(_rs);
    writeBus8(data);
  }

  inline void writeData16(uint16_t data) {
    setPinHigh(_rs);
    writeBus8(data >> 8);
    writeBus8(data & 0xFF);
  }

  inline void writeReg16(uint16_t reg, uint16_t val) {
    setPinLow(_rs);
    writeBus8(reg >> 8);
    writeBus8(reg & 0xFF);
    setPinHigh(_rs);
    writeBus8(val >> 8);
    writeBus8(val & 0xFF);
  }

  uint8_t readBus8() {
    if (_rd < 0) return 0xFF;
    for (int i = 0; i < 8; i++) pinMode(_d[i], INPUT);
    setPinLow(_rd);
    delayMicroseconds(2);
    uint8_t val = 0;
    for (int i = 0; i < 8; i++) {
      if (digitalRead(_d[i])) val |= (1 << i);
    }
    setPinHigh(_rd);
    delayMicroseconds(1);
    for (int i = 0; i < 8; i++) pinMode(_d[i], OUTPUT);
    return val;
  }

  uint16_t readReg16(uint16_t reg) {
    setPinLow(_cs);
    setPinLow(_rs);
    writeBus8(reg >> 8);
    writeBus8(reg & 0xFF);
    setPinHigh(_rs);
    uint8_t hi = readBus8();
    uint8_t lo = readBus8();
    setPinHigh(_cs);
    return ((uint16_t)hi << 8) | lo;
  }

  void initILI9341() {
    setPinLow(_cs);
    writeCmd(0x01); delay(120); // Software Reset

    writeCmd(0xCB); writeData8(0x39); writeData8(0x2C); writeData8(0x00); writeData8(0x34); writeData8(0x02);
    writeCmd(0xCF); writeData8(0x00); writeData8(0xC1); writeData8(0x30);
    writeCmd(0xE8); writeData8(0x85); writeData8(0x00); writeData8(0x78);
    writeCmd(0xEA); writeData8(0x00); writeData8(0x00);
    writeCmd(0xED); writeData8(0x64); writeData8(0x03); writeData8(0x12); writeData8(0x81);
    writeCmd(0xF7); writeData8(0x20);

    writeCmd(0xC0); writeData8(0x23);
    writeCmd(0xC1); writeData8(0x10);
    writeCmd(0xC5); writeData8(0x3E); writeData8(0x28);
    writeCmd(0xC7); writeData8(0x86);

    writeCmd(0x36); writeData8(TFT_SWAP_RB ? 0x40 : 0x48);
    writeCmd(0x3A); writeData8(0x55);
    writeCmd(0xB1); writeData8(0x00); writeData8(0x18);
    writeCmd(0xB6); writeData8(0x08); writeData8(0x82); writeData8(0x27);

    writeCmd(0xF2); writeData8(0x00);
    writeCmd(0x26); writeData8(0x01);

    writeCmd(0xE0);
    writeData8(0x0F); writeData8(0x31); writeData8(0x2B); writeData8(0x0C); writeData8(0x0E);
    writeData8(0x08); writeData8(0x4E); writeData8(0xF1); writeData8(0x37); writeData8(0x07);
    writeData8(0x10); writeData8(0x03); writeData8(0x0E); writeData8(0x09); writeData8(0x00);

    writeCmd(0xE1);
    writeData8(0x00); writeData8(0x0E); writeData8(0x14); writeData8(0x03); writeData8(0x11);
    writeData8(0x07); writeData8(0x31); writeData8(0xC1); writeData8(0x48); writeData8(0x08);
    writeData8(0x0F); writeData8(0x0C); writeData8(0x31); writeData8(0x36); writeData8(0x0F);

    writeCmd(0x11); delay(120);
    writeCmd(0x29); // Display On
    setPinHigh(_cs);
  }

  void initILI932x() {
    // Initialization for SPFD5408 (0x5408), ILI9325 (0x9325), ILI9328 (0x9328)
    setPinLow(_cs);
    writeReg16(0x00E5, 0x78F0);
    writeReg16(0x0001, 0x0100);
    writeReg16(0x0002, 0x0700);
    writeReg16(0x0003, TFT_SWAP_RB ? 0x0030 : 0x1030);
    writeReg16(0x0004, 0x0000);
    writeReg16(0x0008, 0x0207);
    writeReg16(0x0009, 0x0000);
    writeReg16(0x000A, 0x0000);
    writeReg16(0x000C, 0x0001);
    writeReg16(0x000D, 0x0000);
    writeReg16(0x000F, 0x0000);
    // Power On sequence
    writeReg16(0x0010, 0x0000);
    writeReg16(0x0011, 0x0007);
    writeReg16(0x0012, 0x0000);
    writeReg16(0x0013, 0x0000);
    writeReg16(0x0007, 0x0001);
    delay(50);
    writeReg16(0x0010, 0x1690);
    writeReg16(0x0011, 0x0227);
    delay(50);
    writeReg16(0x0012, 0x009D);
    delay(50);
    writeReg16(0x0013, 0x1900);
    writeReg16(0x0029, 0x0025);
    writeReg16(0x002B, 0x000D);
    delay(50);
    // Gamma
    writeReg16(0x0030, 0x0007);
    writeReg16(0x0031, 0x0303);
    writeReg16(0x0032, 0x0003);
    writeReg16(0x0035, 0x0206);
    writeReg16(0x0036, 0x0008);
    writeReg16(0x0037, 0x0406);
    writeReg16(0x0038, 0x0304);
    writeReg16(0x0039, 0x0007);
    writeReg16(0x003C, 0x0602);
    writeReg16(0x003D, 0x0008);
    // GRAM window
    writeReg16(0x0050, 0x0000);
    writeReg16(0x0051, 0x00EF);
    writeReg16(0x0052, 0x0000);
    writeReg16(0x0053, 0x013F);
    writeReg16(0x0060, 0xA700);
    writeReg16(0x0061, 0x0001);
    writeReg16(0x006A, 0x0000);
    writeReg16(0x0080, 0x0000);
    writeReg16(0x0081, 0x0000);
    writeReg16(0x0082, 0x0000);
    writeReg16(0x0083, 0x0000);
    writeReg16(0x0084, 0x0000);
    writeReg16(0x0085, 0x0000);
    writeReg16(0x0090, 0x0010);
    writeReg16(0x0092, 0x0600);
    writeReg16(0x0007, 0x0133); // Display ON
    setPinHigh(_cs);
  }

public:
  ParallelTFT(int cs, int rs, int wr, int rst,
              int d0, int d1, int d2, int d3,
              int d4, int d5, int d6, int d7,
              int rd = -1)
    : Adafruit_GFX(240, 320),
      _cs(cs), _rs(rs), _wr(wr), _rst(rst), _rd(rd) {
    _d[0] = d0; _d[1] = d1; _d[2] = d2; _d[3] = d3;
    _d[4] = d4; _d[5] = d5; _d[6] = d6; _d[7] = d7;
    _isIli932x = false;
    _detectedId = 0x9341;

    _allDataBelow32 = true;
    _dataMaskAll = 0;
    for (int i = 0; i < 8; i++) {
      if (_d[i] >= 32 || _d[i] < 0) _allDataBelow32 = false;
      else _dataMaskAll |= (1UL << _d[i]);
    }

    if (_allDataBelow32) {
      for (int v = 0; v < 256; v++) {
        uint32_t s = 0;
        for (int b = 0; b < 8; b++) {
          if ((v >> b) & 1) s |= (1UL << _d[b]);
        }
        _dataSetLut[v] = s;
        _dataClrLut[v] = _dataMaskAll & (~s);
      }
    }
  }

  uint16_t readID() {
    if (_rd < 0) return 0x9341;
    // Try ILI9341 Reg 0xD3 first (4 bytes: XX, 00, 93, 41)
    setPinLow(_cs);
    writeCmd(0xD3);
    setPinHigh(_rs);
    readBus8(); // dummy
    readBus8(); // 0x00
    uint8_t b2 = readBus8();
    uint8_t b3 = readBus8();
    setPinHigh(_cs);
    uint16_t id9341 = ((uint16_t)b2 << 8) | b3;
    if (id9341 == 0x9341 || id9341 == 0x9486 || id9341 == 0x9488) {
      return id9341;
    }
    // Try 16-bit Reg 0x0000 (SPFD5408 = 0x5408, ILI9325 = 0x9325, ILI9328 = 0x9328)
    uint16_t id932x = readReg16(0x0000);
    if (id932x != 0x0000 && id932x != 0xFFFF) {
      return id932x;
    }
    return id9341;
  }

  uint16_t getDetectedId() const { return _detectedId; }
  bool isIli932xFamily() const { return _isIli932x; }

  // Must be called immediately after any TouchScreen scan on shared pins
  void restoreBusPins() {
    pinMode(_cs, OUTPUT);
    pinMode(_rs, OUTPUT);
    pinMode(_wr, OUTPUT);
    setPinHigh(_cs);
    setPinHigh(_rs);
    setPinHigh(_wr);
    if (_rd >= 0) {
      pinMode(_rd, OUTPUT);
      setPinHigh(_rd);
    }
    for (int i = 0; i < 8; i++) {
      pinMode(_d[i], OUTPUT);
    }
  }

  void begin() {
    restoreBusPins();
    if (_rst >= 0) {
      pinMode(_rst, OUTPUT);
      setPinHigh(_rst);
      delay(10);
      setPinLow(_rst);
      delay(40);
      setPinHigh(_rst);
      delay(150);
    }

#if TFT_FORCE_FAMILY == 2
    _isIli932x = true;
    _detectedId = 0x5408;
#elif TFT_FORCE_FAMILY == 1
    _isIli932x = false;
    _detectedId = 0x9341;
#else
    _detectedId = readID();
    if (_detectedId == 0x5408 || _detectedId == 0x9325 || _detectedId == 0x9328 ||
        _detectedId == 0x9320 || _detectedId == 0x7783 || _detectedId == 0x4535) {
      _isIli932x = true;
    } else {
      _isIli932x = false;
    }
#endif

    Serial.printf("[ParallelTFT] Controller ID=0x%04X (%s)\n",
                  _detectedId, _isIli932x ? "SPFD5408/ILI932x" : "ILI9341");

    if (_isIli932x) {
      initILI932x();
    } else {
      initILI9341();
    }
    setRotation(0);
  }

  void setRotation(uint8_t r) override {
    Adafruit_GFX::setRotation(r);
    setPinLow(_cs);
    if (_isIli932x) {
      uint16_t bgr = TFT_SWAP_RB ? 0x0000 : 0x1000;
      uint16_t gs = 0xA700, ss = 0x0100, entry = 0x0030;
      switch (rotation & 3) {
        case 0: gs = 0xA700; ss = 0x0100; entry = bgr | 0x0030; break;
        case 1: gs = 0xA700; ss = 0x0000; entry = bgr | 0x0038; break;
        case 2: gs = 0x2700; ss = 0x0000; entry = bgr | 0x0030; break;
        case 3: gs = 0x2700; ss = 0x0100; entry = bgr | 0x0038; break;
      }
      writeReg16(0x0001, ss);
      writeReg16(0x0060, gs);
      writeReg16(0x0003, entry);
    } else {
      uint8_t bgr = TFT_SWAP_RB ? 0x00 : 0x08;
      uint8_t madctl = 0x40 | bgr;
      switch (rotation & 3) {
        case 0: madctl = 0x40 | bgr; break;
        case 1: madctl = 0x20 | bgr; break;
        case 2: madctl = 0x80 | bgr; break;
        case 3: madctl = 0xE0 | bgr; break;
      }
      writeCmd(0x36);
      writeData8(madctl);
    }
    setPinHigh(_cs);
  }

  void invertDisplay(bool i) override {
    setPinLow(_cs);
    if (_isIli932x) {
      writeReg16(0x0061, i ? 0x0000 : 0x0001);
    } else {
      writeCmd(i ? 0x21 : 0x20);
    }
    setPinHigh(_cs);
  }

  void setAddrWindow(int16_t x0, int16_t y0, int16_t x1, int16_t y1) {
    if (_isIli932x) {
      int16_t x = (rotation & 1) ? y0 : x0;
      int16_t x2 = (rotation & 1) ? y1 : x1;
      int16_t y = (rotation & 1) ? x0 : y0;
      int16_t y2 = (rotation & 1) ? x1 : y1;
      writeReg16(0x0050, x);
      writeReg16(0x0051, x2);
      writeReg16(0x0052, y);
      writeReg16(0x0053, y2);
      writeReg16(0x0020, x);
      writeReg16(0x0021, y);
      setPinLow(_rs);
      writeBus8(0x00);
      writeBus8(0x22);
      setPinHigh(_rs);
    } else {
      writeCmd(0x2A);
      writeBus8(x0 >> 8); writeBus8(x0 & 0xFF);
      writeBus8(x1 >> 8); writeBus8(x1 & 0xFF);

      writeCmd(0x2B);
      writeBus8(y0 >> 8); writeBus8(y0 & 0xFF);
      writeBus8(y1 >> 8); writeBus8(y1 & 0xFF);

      writeCmd(0x2C);
    }
  }

  void drawPixel(int16_t x, int16_t y, uint16_t color) override {
    if (x < 0 || y < 0 || x >= _width || y >= _height) return;
    setPinLow(_cs);
    setAddrWindow(x, y, x, y);
    writeData16(color);
    setPinHigh(_cs);
  }

  void fillRect(int16_t x, int16_t y, int16_t w, int16_t h, uint16_t color) override {
    if (w <= 0 || h <= 0) return;
    if (x >= _width || y >= _height) return;
    if (x < 0) { w += x; x = 0; }
    if (y < 0) { h += y; y = 0; }
    if (x + w > _width) w = _width - x;
    if (y + h > _height) h = _height - y;
    if (w <= 0 || h <= 0) return;

    uint32_t total = (uint32_t)w * (uint32_t)h;
    uint8_t hi = color >> 8;
    uint8_t lo = color & 0xFF;

    setPinLow(_cs);
    setAddrWindow(x, y, x + w - 1, y + h - 1);
    setPinHigh(_rs);

    for (uint32_t i = 0; i < total; i++) {
      writeBus8(hi);
      writeBus8(lo);
    }
    setPinHigh(_cs);
  }

  void drawFastVLine(int16_t x, int16_t y, int16_t h, uint16_t color) override {
    fillRect(x, y, 1, h, color);
  }

  void drawFastHLine(int16_t x, int16_t y, int16_t w, uint16_t color) override {
    fillRect(x, y, w, 1, color);
  }

  void fillScreen(uint16_t color) override {
    fillRect(0, 0, _width, _height, color);
  }
};

#endif // PARALLEL_TFT_H
