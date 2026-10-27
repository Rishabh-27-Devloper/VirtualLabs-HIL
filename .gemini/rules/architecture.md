---
description: Pre-computed Architectural Sitemap and Symbol Index for VirtualLab-HIL codebase
globs: ["**/*"]
always_on: true
---

# Pre-computed Architectural Sitemap & Symbol Index

When working on this codebase, skip exploratory directory searches and grep loops. Use this pre-computed index to jump directly to target files and functions:

## 1. Subsystem Responsibilities
- **Time-step & Simulation Loop**: `src/engine/simulationDispatcher.ts` (`_step`, `_virtualLoop`, `start`, `stop`, `pause`, `DEFAULT_CONFIG`)
- **Digital Logic & Propagation Delay Queue**: `src/engine/digitalSolver.ts` (`scheduleDelayedOutput`, `processDelayQueue`, `solveDigitalComponent`, `propagateDigitalNetwork`)
- **Analog Physics & MNA Matrix Solver**: `src/engine/mnaSolver.ts` (`solveMNA`, `stampConductance`, `stampCurrentSource`, `stampCapacitor`)
- **Circuit Validator & Topology Diagnostics**: `src/engine/circuitValidator.ts` (`validateCircuitTopology`)
- **State Management & Undo/Redo**: `src/store/circuitStore.ts` (`useCircuitStore`, `addComponent`, `removeComponent`, `updateComponentParams`)
- **Layout to Netlist Compiler**: `src/services/circuitLayoutCompiler.ts` (`compileCircuitLayout`)
- **Canvas & Interaction**: `src/components/canvas/CircuitCanvas.tsx`
- **Component Definitions & Registry**: `src/components/canvas/componentDefs.ts` (`COMPONENT_REGISTRY`)
- **Schematic SVG & Dynamic Pin Badges**: `src/components/nodes/CustomComponentNode.tsx` (`CustomComponentNode`)
- **Animated Wire & Current Visualization**: `src/components/canvas/CircuitEdge.tsx` (`CircuitEdge`)
- **Component Parameter Tuning & Presets**: `src/components/inspector/ComponentInspector.tsx` (`ComponentInspector`)
- **Virtual Oscilloscope**: `src/components/instruments/OscilloscopeModal.tsx`
- **Digital Logic Analyzer**: `src/components/instruments/LogicAnalyzerModal.tsx`
- **Signal Generator**: `src/components/instruments/SignalGeneratorModal.tsx`
- **Truth Table & K-Map Solver**: `src/components/instruments/TruthTableModal.tsx`
- **Characteristic Curve Tracer**: `src/components/instruments/CharacteristicCurveModal.tsx`
- **HIL Web UI Bar**: `src/components/hil/HILBridgeBar.tsx`
- **HIL Gateway Bridge (Python FastAPI)**: `backend/bridge.py`, `backend/main.py`
- **ESP32 Simulator**: `backend/esp32_simulator.py`
- **ESP32 Arduino Firmware**: `firmware/VirtualLab_ESP32/VirtualLab_ESP32.ino` (FreeRTOS dual-core tasks, ADC/DAC, WiFi WebSocket, zero-voltage safety fallback)
- **ESP32 4-Screen Display OS**: `firmware/VirtualLab_ESP32/DisplayOS.h` (4 screens: Ingress, Dual Scope, Dynamic QR Settings, System Health)
- **Core Types & Interfaces**: `src/types/circuit.ts` (`Netlist`, `ComponentInstance`, `ComponentParams`, `SimulationConfig`, `SimulationState`, `LogicLevel`)

## 2. Invariant Rules & Patterns
1. **Inertial Delay Model**: Digital gates transition through `scheduleDelayedOutput` with active `fireTime` checks in `processDelayQueue`.
2. **50Ω Thevenin Totem-Pole Drive**: In MNA, all active digital outputs are stamped with a 50Ω source resistance connected to rail voltage (`voh`/`vol`).
3. **Hardware Fallback Protection**: When the simulation pauses or stops, all HIL egress pins are immediately driven to `0V` to prevent hardware actuator latch-up.
4. **Preserve Documentation & Comments**: Always maintain architectural comments, pin mapping diagrams, and docstrings.
