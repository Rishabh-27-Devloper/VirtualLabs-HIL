# VirtualLab — Development & Architectural Guidelines

## Pre-computed Architectural Sitemap
Skip exploratory searching. Responsibilities live in these canonical locations:

- **Time-step & Simulation Loop**: `src/engine/simulationDispatcher.ts`
- **Digital Logic & Propagation Delay Queue**: `src/engine/digitalSolver.ts`
- **Analog Physics & MNA Matrix Solver**: `src/engine/mnaSolver.ts`
- **Circuit Validator & Topology Diagnostics**: `src/engine/circuitValidator.ts`
- **State Management & Undo/Redo**: `src/store/circuitStore.ts`
- **Layout to Netlist Compiler**: `src/services/circuitLayoutCompiler.ts`
- **Canvas & Interaction**: `src/components/canvas/CircuitCanvas.tsx`
- **Component Definitions & Registry**: `src/components/canvas/componentDefs.ts`
- **Schematic SVG & Dynamic Pin Badges**: `src/components/nodes/CustomComponentNode.tsx`
- **Animated Wire & Current Visualization**: `src/components/canvas/CircuitEdge.tsx`
- **Component Parameter Tuning & Presets**: `src/components/inspector/ComponentInspector.tsx`
- **Virtual Oscilloscope**: `src/components/instruments/OscilloscopeModal.tsx`
- **Digital Logic Analyzer**: `src/components/instruments/LogicAnalyzerModal.tsx`
- **Signal Generator**: `src/components/instruments/SignalGeneratorModal.tsx`
- **Truth Table & K-Map Solver**: `src/components/instruments/TruthTableModal.tsx`
- **Characteristic Curve Tracer**: `src/components/instruments/CharacteristicCurveModal.tsx`
- **HIL Web UI Bar**: `src/components/hil/HILBridgeBar.tsx`
- **HIL Gateway Bridge (Python FastAPI)**: `backend/bridge.py`, `backend/main.py`
- **ESP32 Simulator**: `backend/esp32_simulator.py`
- **ESP32 Arduino Firmware**: `firmware/VirtualLab_ESP32/VirtualLab_ESP32.ino`
- **ESP32 4-Screen Display OS**: `firmware/VirtualLab_ESP32/DisplayOS.h`
- **Core Types & Interfaces**: `src/types/circuit.ts`

For the complete symbol index and structural architecture, see [ARCHITECTURE.md](file:///c:/Users/Anand%20Shukla/Documents/VirtualLab/ARCHITECTURE.md).
