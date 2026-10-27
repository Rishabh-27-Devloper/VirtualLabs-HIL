# VirtualLab Architecture & Codebase Sitemap

> **Pre-computed Architectural Sitemap & Symbol Index**  
> *Use this document to locate subsystems, responsibilities, and symbol definitions in $O(1)$ lookups without exploratory iterative grepping.*

---

## 1. High-Level Architectural Flow

```mermaid
flowchart TD
    UI[React Canvas & Inspector] -->|Node/Edge Mutations| Store[Zustand Store: circuitStore.ts]
    Store -->|Compile Layout| Compiler[Layout Compiler: circuitLayoutCompiler.ts]
    Compiler -->|Netlist Model| Dispatcher[Simulation Dispatcher: simulationDispatcher.ts]
    
    subgraph Simulation Loop [_step subDt]
        Dispatcher -->|1. Process Timers| DelayQ[Digital Delay Queue: digitalSolver.ts]
        Dispatcher -->|2. Multi-Pass Logic| DigSolver[Digital Logic Solver: digitalSolver.ts]
        Dispatcher -->|3. Totem-Pole 50Ω Drive| MNASolver[Analog MNA Solver: mnaSolver.ts]
        Dispatcher -->|4. Analog-to-Logic Feedback| Feedback[Threshold Logic Feeder]
        Dispatcher -->|5. Telemetry & Probes| Scope[Waveform Buffer & Probes]
    end

    Dispatcher <-->|WebSocket JSON Packets| Bridge[FastAPI / Python Gateway: backend/bridge.py]
    Bridge <-->|Hardware Telemetry & Control| ESP32[ESP32 Firmware: firmware/VirtualLab_ESP32/]
```

---

## 2. Pre-computed Architectural Sitemap

### Core Simulation & Physics Engine (`src/engine/`)
| Responsibility | File Path | Key Symbols / Exports |
| :--- | :--- | :--- |
| **Simulation Loop & Sub-Stepping** | [`src/engine/simulationDispatcher.ts`](file:///c:/Users/Anand%20Shukla/Documents/VirtualLab/src/engine/simulationDispatcher.ts) | `SimulationDispatcher`, `_step`, `_virtualLoop`, `start`, `stop`, `pause`, `DEFAULT_CONFIG` |
| **MNA Analog Matrix Solver** | [`src/engine/mnaSolver.ts`](file:///c:/Users/Anand%20Shukla/Documents/VirtualLab/src/engine/mnaSolver.ts) | `solveMNA`, `stampConductance`, `stampCurrentSource`, `stampCapacitor`, `evaluateWaveform` |
| **Digital Logic & Propagation** | [`src/engine/digitalSolver.ts`](file:///c:/Users/Anand%20Shukla/Documents/VirtualLab/src/engine/digitalSolver.ts) | `solveDigitalComponent`, `propagateDigitalNetwork`, `voltageToLogic`, `logicToVoltage` |
| **Inertial Delay Queue Engine** | [`src/engine/digitalSolver.ts`](file:///c:/Users/Anand%20Shukla/Documents/VirtualLab/src/engine/digitalSolver.ts) | `scheduleDelayedOutput`, `processDelayQueue`, `cancelDelayedOutput`, `getComponentPropagationDelay` |
| **Topology & Diagnostic Rules** | [`src/engine/circuitValidator.ts`](file:///c:/Users/Anand%20Shukla/Documents/VirtualLab/src/engine/circuitValidator.ts) | `validateCircuitTopology`, `CircuitDiagnosticError` |

### State Management & Data Pipeline (`src/store/`, `src/services/`, `src/types/`)
| Responsibility | File Path | Key Symbols / Exports |
| :--- | :--- | :--- |
| **Global State & Undo/Redo** | [`src/store/circuitStore.ts`](file:///c:/Users/Anand%20Shukla/Documents/VirtualLab/src/store/circuitStore.ts) | `useCircuitStore`, `addComponent`, `removeComponent`, `updateComponentParams`, `pushSnapshot` |
| **Layout to Netlist Compiler** | [`src/services/circuitLayoutCompiler.ts`](file:///c:/Users/Anand%20Shukla/Documents/VirtualLab/src/services/circuitLayoutCompiler.ts) | `compileCircuitLayout`, `buildNetlistFromFlow` |
| **Core Type Definitions** | [`src/types/circuit.ts`](file:///c:/Users/Anand%20Shukla/Documents/VirtualLab/src/types/circuit.ts) | `Netlist`, `ComponentInstance`, `ComponentParams`, `SimulationConfig`, `SimulationState`, `LogicLevel` |
| **AI Circuit Synthesis** | [`src/services/geminiCircuitService.ts`](file:///c:/Users/Anand%20Shukla/Documents/VirtualLab/src/services/geminiCircuitService.ts) | `generateCircuitFromPrompt` |
| **Web Audio Generator** | [`src/services/audioService.ts`](file:///c:/Users/Anand%20Shukla/Documents/VirtualLab/src/services/audioService.ts) | `AudioService`, `playTone`, `stopTone` |
| **I-V Curve Analysis** | [`src/services/curveAnalysisService.ts`](file:///c:/Users/Anand%20Shukla/Documents/VirtualLab/src/services/curveAnalysisService.ts) | `traceCharacteristicCurve` |
| **Subsystem Logger** | [`src/utils/logger.ts`](file:///c:/Users/Anand%20Shukla/Documents/VirtualLab/src/utils/logger.ts) | `logger` (categories: `engine`, `solver`, `hil`, `canvas`) |

### Canvas & Schematic Rendering (`src/components/canvas/`, `src/components/nodes/`)
| Responsibility | File Path | Key Symbols / Exports |
| :--- | :--- | :--- |
| **Canvas & Interaction** | [`src/components/canvas/CircuitCanvas.tsx`](file:///c:/Users/Anand%20Shukla/Documents/VirtualLab/src/components/canvas/CircuitCanvas.tsx) | `CircuitCanvas`, drag-and-drop, wiring callbacks |
| **Component Specifications** | [`src/components/canvas/componentDefs.ts`](file:///c:/Users/Anand%20Shukla/Documents/VirtualLab/src/components/canvas/componentDefs.ts) | `COMPONENT_REGISTRY`, `getComponentDef`, `defaultParams` |
| **Dynamic Pin Schematic Node** | [`src/components/nodes/CustomComponentNode.tsx`](file:///c:/Users/Anand%20Shukla/Documents/VirtualLab/src/components/nodes/CustomComponentNode.tsx) | `CustomComponentNode`, SVG gate symbols, micro pin badges |
| **Animated Wire Rendering** | [`src/components/canvas/CircuitEdge.tsx`](file:///c:/Users/Anand%20Shukla/Documents/VirtualLab/src/components/canvas/CircuitEdge.tsx) | `CircuitEdge`, particle current animation, voltage color heat-map |
| **Component Sidebar Palette** | [`src/components/palette/ComponentPalette.tsx`](file:///c:/Users/Anand%20Shukla/Documents/VirtualLab/src/components/palette/ComponentPalette.tsx) | `ComponentPalette`, categories: Passive, Active, Digital, Instruments |

### Inspector & Instruments (`src/components/inspector/`, `src/components/instruments/`)
| Responsibility | File Path | Key Symbols / Exports |
| :--- | :--- | :--- |
| **Component Inspector & Tuning** | [`src/components/inspector/ComponentInspector.tsx`](file:///c:/Users/Anand%20Shukla/Documents/VirtualLab/src/components/inspector/ComponentInspector.tsx) | `ComponentInspector`, delay presets, frequency preview, sync all |
| **Virtual Oscilloscope** | [`src/components/instruments/OscilloscopeModal.tsx`](file:///c:/Users/Anand%20Shukla/Documents/VirtualLab/src/components/instruments/OscilloscopeModal.tsx) | `OscilloscopeModal`, µPlot waveform canvas, volts/div, trigger |
| **Digital Logic Analyzer** | [`src/components/instruments/LogicAnalyzerModal.tsx`](file:///c:/Users/Anand%20Shukla/Documents/VirtualLab/src/components/instruments/LogicAnalyzerModal.tsx) | `LogicAnalyzerModal`, multi-trace timing chart |
| **Signal Function Generator** | [`src/components/instruments/SignalGeneratorModal.tsx`](file:///c:/Users/Anand%20Shukla/Documents/VirtualLab/src/components/instruments/SignalGeneratorModal.tsx) | `SignalGeneratorModal`, sine/square/triangle modulation |
| **Combinational Truth Table** | [`src/components/instruments/TruthTableModal.tsx`](file:///c:/Users/Anand%20Shukla/Documents/VirtualLab/src/components/instruments/TruthTableModal.tsx) | `TruthTableModal`, automated matrix solver |
| **Semiconductor Curve Tracer** | [`src/components/instruments/CharacteristicCurveModal.tsx`](file:///c:/Users/Anand%20Shukla/Documents/VirtualLab/src/components/instruments/CharacteristicCurveModal.tsx) | `CharacteristicCurveModal`, I-V curve plotting |

### Hardware-in-the-Loop (HIL) & Firmware (`src/components/hil/`, `backend/`, `firmware/`)
| Responsibility | File Path | Key Symbols / Exports |
| :--- | :--- | :--- |
| **HIL UI Connection Bar** | [`src/components/hil/HILBridgeBar.tsx`](file:///c:/Users/Anand%20Shukla/Documents/VirtualLab/src/components/hil/HILBridgeBar.tsx) | `HILBridgeBar`, device status dot, packet telemetry |
| **FastAPI WebSocket Gateway** | [`backend/bridge.py`](file:///c:/Users/Anand%20Shukla/Documents/VirtualLab/backend/bridge.py) / [`main.py`](file:///c:/Users/Anand%20Shukla/Documents/VirtualLab/backend/main.py) | WebSocket relay, client routing, packet serialization |
| **ESP32 Software Emulator** | [`backend/esp32_simulator.py`](file:///c:/Users/Anand%20Shukla/Documents/VirtualLab/backend/esp32_simulator.py) | Mock hardware signal generator for browser testing |
| **ESP32 Main Firmware** | [`firmware/VirtualLab_ESP32/VirtualLab_ESP32.ino`](file:///c:/Users/Anand%20Shukla/Documents/VirtualLab/firmware/VirtualLab_ESP32/VirtualLab_ESP32.ino) | FreeRTOS tasks (`TaskHardware`, `TaskNetwork`), ADC/DAC, safe fallback |
| **ESP32 Display OS Engine** | [`firmware/VirtualLab_ESP32/DisplayOS.h`](file:///c:/Users/Anand%20Shukla/Documents/VirtualLab/firmware/VirtualLab_ESP32/DisplayOS.h) | 4-screen layout, tab bar, dynamic QR settings, mini scope |

---

## 3. Fast $O(1)$ Symbol Lookup Guide

When modifying or investigating features, jump directly to the target file and symbol:

| Task / Feature | Primary Target | Secondary / Related Target |
| :--- | :--- | :--- |
| **Modify Gate Delay / Ring Osc** | [`src/engine/digitalSolver.ts`](file:///c:/Users/Anand%20Shukla/Documents/VirtualLab/src/engine/digitalSolver.ts#L49-L125) (`scheduleDelayedOutput`) | [`src/components/inspector/ComponentInspector.tsx`](file:///c:/Users/Anand%20Shukla/Documents/VirtualLab/src/components/inspector/ComponentInspector.tsx#L1588-L1675) |
| **Adjust Simulation Timestep / FPS** | [`src/engine/simulationDispatcher.ts`](file:///c:/Users/Anand%20Shukla/Documents/VirtualLab/src/engine/simulationDispatcher.ts#L22-L35) (`DEFAULT_CONFIG`, `_virtualLoop`) | [`src/engine/simulationDispatcher.ts`](file:///c:/Users/Anand%20Shukla/Documents/VirtualLab/src/engine/simulationDispatcher.ts#L668-L790) (`_step`) |
| **Add New Analog Component Physics** | [`src/engine/mnaSolver.ts`](file:///c:/Users/Anand%20Shukla/Documents/VirtualLab/src/engine/mnaSolver.ts#L220-L830) (stamp section in `solveMNA`) | [`src/components/canvas/componentDefs.ts`](file:///c:/Users/Anand%20Shukla/Documents/VirtualLab/src/components/canvas/componentDefs.ts) |
| **Add New Digital Gate / Flip-Flop** | [`src/engine/digitalSolver.ts`](file:///c:/Users/Anand%20Shukla/Documents/VirtualLab/src/engine/digitalSolver.ts#L168-L615) (`solveDigitalComponent`) | [`src/engine/digitalSolver.ts`](file:///c:/Users/Anand%20Shukla/Documents/VirtualLab/src/engine/digitalSolver.ts#L710-L796) (`getDigitalOutputPins`) |
| **Modify Component Schematic SVG** | [`src/components/nodes/CustomComponentNode.tsx`](file:///c:/Users/Anand%20Shukla/Documents/VirtualLab/src/components/nodes/CustomComponentNode.tsx#L680-L1050) | [`src/components/canvas/componentDefs.ts`](file:///c:/Users/Anand%20Shukla/Documents/VirtualLab/src/components/canvas/componentDefs.ts) (`pins`, `width`, `height`) |
| **Change Circuit State / Actions** | [`src/store/circuitStore.ts`](file:///c:/Users/Anand%20Shukla/Documents/VirtualLab/src/store/circuitStore.ts#L650-L850) | [`src/types/circuit.ts`](file:///c:/Users/Anand%20Shukla/Documents/VirtualLab/src/types/circuit.ts) |
| **HIL Hardware Pin Mapping / Safe Fallback** | [`firmware/VirtualLab_ESP32/VirtualLab_ESP32.ino`](file:///c:/Users/Anand%20Shukla/Documents/VirtualLab/firmware/VirtualLab_ESP32/VirtualLab_ESP32.ino#L40-L120) | [`src/engine/simulationDispatcher.ts`](file:///c:/Users/Anand%20Shukla/Documents/VirtualLab/src/engine/simulationDispatcher.ts#L560-L585) |
| **ESP32 Screen UI / Layout / Themes** | [`firmware/VirtualLab_ESP32/DisplayOS.h`](file:///c:/Users/Anand%20Shukla/Documents/VirtualLab/firmware/VirtualLab_ESP32/DisplayOS.h#L180-L600) | [`firmware/VirtualLab_ESP32/DisplayOS.h`](file:///c:/Users/Anand%20Shukla/Documents/VirtualLab/firmware/VirtualLab_ESP32/DisplayOS.h#L60-L110) (`THEMES`) |

---

## 4. Key Rules for Agent Modification
1. **Never Bypass Inertial Delay**: Digital gate outputs must transition through `scheduleDelayedOutput` with active `fireTime` checks in `processDelayQueue`.
2. **50Ω Thevenin Totem-Pole Drive**: In MNA, all active digital outputs are stamped with a 50Ω source resistance connected to rail voltage (`voh`/`vol`).
3. **Hardware Fallback Protection**: When the simulation pauses or stops, all HIL egress pins are immediately driven to `0V` to prevent hardware actuator latch-up.
4. **Preserve Documentation & Comments**: Always maintain architectural comments, pin mapping diagrams, and docstrings.
