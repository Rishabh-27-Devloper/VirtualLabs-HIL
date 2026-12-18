# Changelog

All notable changes to **VirtualLab-HIL** are documented in this file.
The project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.4.1] - 2026-12-18
### Changed — Clean 3-Pin ESP32 HIL Ingress (`A0 = 34`, `D0 = 13`, `D1 = 2`) & 2.4" Parallel Touch TFT Polish
- **Removed Noisy `VP` (`GPIO 36`), `VN` (`GPIO 39`) & `GPIO 35` ADC Channels**: Eliminated noisy/unneeded `GPIO 36`, `GPIO 39`, and `GPIO 35` inputs across ESP32 firmware, `DisplayOS.h`, Web UI selectors, simulator, and documentation.
- **Canonical 3-Input ESP32 HIL Pinout**:
  - `A0`: `GPIO 34` (`ADC1_CH6` — sole dedicated Analog Ingress channel)
  - `D0`: `GPIO 13` (Digital In, Internal Pulldown)
  - `D1`: `GPIO 2` (Digital In, Internal Pulldown)
- **Web App & Simulator Sync**: Updated `ComponentInspector.tsx`, `HILBridgeBar.tsx`, `DocumentationModal.tsx`, `backend/esp32_simulator.py`, `VirtualLab_Display_Demo`, and pinout docs (`README.md`, `DELIVERABLE_DEVICE_TFT_GUIDE.md`) to reflect the 3-pin ingress mapping (`A0`, `D0`, `D1`).
- **2.4" Parallel Touch TFT Integration**: Includes 4-wire resistive touchscreen navigation (bottom tabs `[IN]`, `[SCOPE]`, `[OUT]`, `[SET]`, horizontal swipe, scope tap-to-hold, portrait/landscape orientation, and true Light/Dark polarity).

## [1.4.0] - 2026-09-13

### Added
- **Custom Component (Black Box IC) Sub-Circuit Builder**:
  - Full support for packaging any arbitrary circuit or sub-system into reusable multi-pin IC packages.
  - Exposed pins configuration with custom terminal labels, package sides (Left, Right, Top, Bottom), pin kinds, and terminal mapping.
  - Predefined IC icon presets: Dual-in-line IC Chip, Black Box (`[?]`), Op-Amp, Gain Amplifier, Frequency Filter, Digital Logic Block, MCU Core, and Power Module.
  - Color themes: Cyan, Emerald, Amber, Purple, Blue, and Rose.
  - Live interactive visual IC preview with top notch, color accents, and pins.
  - Browser local storage persistence (`virtuallab_custom_components`).
  - Single-click JSON export and import for sharing custom modules with other users.
  - Edit mode allowing users to reconfigure and update custom components after creation.
  - Component Palette integration: "Custom Components (IC)" section with drag-and-drop and canvas placement.
  - Mathematical sub-circuit flattening in `computeNetlist` so the MNA solver executes internal analog and digital components natively without approximation.

### Changed & Redesigned
- **Characteristic Curve Plotter (Complete Architectural Overhaul)**:
  - Redesigned into a professional Two-Panel Layout with a 288px fixed sidebar for sweep controls and an expansive right canvas for plots.
  - Interactive Legend Panel below the chart with color swatches and per-series Show/Hide eye toggles.
  - Statistical summary bar displaying X-range, Y-range, and sampled point count.
  - High-contrast empty state with clean call-to-action when no sweep has been run.
  - Smart circuit preset detection (BJT Output/Transfer, Diode I-V, MOSFET Curves) tailored to active canvas components.
  - Synchronized X-axis parameter sweeper with `__swept__` variable tracking.
- **Current Flow Animation Direction**:
  - Replaced artificial heuristic terminal potential scoring with actual signed branch currents from the MNA matrix solution (`srcBranchCurrent >= 0`), guaranteeing accurate current flow direction in AC and non-trivial transistor circuits.

### Fixed
- **Speaker Sound Output**:
  - Rewrote Web Audio API audio synthesis engine using `playTone()`, replacing broken zero-crossing frequency detection on virtual simulation time steps.
  - AudioContext auto-unlocks on user gesture; frequency and amplitude are directly tied to connected AC and signal sources with smooth ramping and ear-safe compression.
- **OhmMeter Measurement Accuracy**:
  - Fixed resistance calculation using proper MNA test current excitation ($R = \frac{V}{I_{\text{test}}} = \frac{V_{\text{diff}}}{0.001}$).
  - Displays "OFF" when the simulation is stopped and "O.L." when disconnected or over-range.
- **Live Physical Telemetry Decimal Precision**:
  - Enforced a strict maximum of 2 decimal places across all telemetry indicators (voltage, current, power, energy, component readouts) to prevent card resizing and visual jitter.
- **Top Navigation Bar Overflow**:
  - Made instruments toolbar horizontally scrollable on smaller screens (`overflow-x-auto`) and locked brand logo with `shrink-0 min-w-0`, preventing UI controls from clipping beyond the viewport.
- **Wire Junction Removal**:
  - Fully removed the wire junction feature and `+ Junction` button across solver, store, and UI files for a cleaner, unified wire management experience.

## [1.3.1] - 2026-09-05

### Fixed
- **Characteristic Curve Analyzer Plot Axes & Small-Signal Ticks**:
  - Implemented adaptive SI-unit prefix formatting (`p`, `n`, `µ`, `m`, `k`, `M`) and step-sensitive dynamic decimal precision for uPlot axis ticks and cursor hover inspection. Resolves issue where sub-millivolt or microamp splits (such as $< 0.001\text{V}$) were truncated to `"0"` by default integer/fixed formatter.
  - Added non-zero range fallback in uPlot scales to prevent zero-span singularities when series data is completely flat.
  - Automatically synchronized `xAxisVarId` when selecting swept component or parameter in Section 1 to prevent variable desynchronization.
  - Added dedicated `⚡ Swept Parameter` option in X-axis variable selector for instant mapping to swept source values.
  - Added automatic fallback to swept values when selected X-axis variable produces degenerate flat data during sweep.

## [1.3.0] - 2026-09-05

### Added
- **Textbook-Feel Live Component Readouts & Operating Modes**:
  - Live, physical engineering readouts rendered directly on all canvas component cards during simulation execution.
  - **BJTs (NPN & PNP)**:
    - Real-time voltage displays: $V_{be}, V_{ce}$ (or $V_{eb}, V_{ec}$ for PNP) with auto-scaling (mV / V).
    - Branch currents: $I_b, I_c, I_e$ with auto-scaling ($\text{nA} / \mu\text{A} / \text{mA} / \text{A}$).
    - Operating Mode pill indicators: `● FORWARD ACTIVE` (linear amplification), `● SATURATION (ON)` (fully turned on switch), `● CUTOFF (OFF)`, and `● REVERSE ACTIVE`.
  - **MOSFETs (N-Channel & P-Channel, Enhancement & Depletion)**:
    - Terminal voltages & overdrive: $V_{gs}, V_{ds}, V_{ov} = (V_{gs} - V_{th})$ (or $V_{sg}, V_{sd}, V_{ov}$ for P-MOS).
    - Conduction current $I_d$ and channel power dissipation $P_{diss}$.
    - Operating Mode pill indicators: `● CUTOFF (OFF)`, `● TRIODE (Linear / Ohmic)`, and `● SATURATION (Pinch-off / Active)`.
  - **Diodes & LEDs**:
    - Forward drop $V_D$, branch current $I_D$, and power dissipation $P_D$.
    - Operating Mode pill indicators: `● FORWARD (ON)`, `● REVERSE BIASED`, and `● BREAKDOWN`.
  - **Zener Diodes**:
    - Differential voltage $V_D$, reverse regulating current $I_Z$, and clamp power $P_Z$.
    - Operating Mode pill indicators: `● ZENER REGULATING` (active reverse breakdown clamping with cyan glow), `● FORWARD (ON)`, and `● REVERSE BLOCKED`.
  - **Operational Amplifiers (Op-Amps)**:
    - Differential input offset $\Delta V_{in} = (V_+ - V_-)$, output voltage $V_{out}$, output current $I_{out}$, and supply rail limits ($\pm V_{cc}/V_{ee}$).
    - Operating Mode pill indicators: `● LINEAR (V-Short)` (virtual short under negative feedback), `● +SAT (+Vcc)` (positive saturation), `● -SAT (-Vee)` (negative saturation), and `● OPEN-LOOP`.
  - **Passive Components**:
    - Resistors: $\Delta V_R, I_R, P_{diss}$.
    - Capacitors: $V_C, I_C, E_{stored}$ ($\frac{1}{2} C V^2$).
    - Inductors: $V_L, I_L, E_{stored}$ ($\frac{1}{2} L I^2$).
    - Sources: Output terminal voltage $V_{out}$ and delivered load current $I_{load}$.
- **Physically Accurate Active Device Branch Currents**:
  - Refined branch current dispatcher equations for Zener breakdown reverse conduction ($I_Z = (V_K - V_A - V_Z) / R_Z$), MOSFET triode & saturation with channel-length modulation $\lambda$, and BJT Early voltage effect ($V_A$).

---

## [1.2.0] - 2026-09-05

### Added
- **Physical Wire Current Direction with RMS Potential Gradient**:
  - Accurate wire flow animation for both AC and DC circuits evaluated using terminal RMS energy gradients ($V_{rms}$) and conventional source-to-ground physics.
  - Automatic detection of active sources, grounds, and passive device drops ($|V_{rms}(p) - V_{rms}(n)|$), ensuring current never animates backwards into power sources.
- **Primary Analog Variable Markers (Truth Table Logic)**:
  - Component variable markers (`Vi`, `Vo`, `Vcc`, `Vce`, `Ic`, `f`) displaying canvas badges `📈 [Label]`.
  - 1-click "Auto-Tag" tool that intelligently labels input sources, output loads, and transistor terminals.
- **Formulas & Derived Variables Engine**:
  - Section to manage secondary/tertiary variables ($G_v = V_o / V_i$, $A_v\text{ (dB)} = 20\log_{10}(|V_o/V_i|)$, $P = V_o \times I_o$, $P_{bjt} = V_{ce} \times I_c$).
  - Full variable scope mapping allowing marked labels to be evaluated directly in custom math formulas with `log10`, `abs`, and `sqrt`.
- **High-Frequency Parasitic Capacitance Modeling**:
  - MNA solver companion stamping for $C_{be}, C_{bc}$ (BJTs - base-emitter and base-collector Miller junctions), $C_{gs}, C_{gd}, C_{ds}$ (MOSFETs), $C_j$ (Diodes/LEDs), and $C_p$ (Resistors).
  - Configurable high-frequency parasitics in Component Inspector with picofarad (pF) inputs.
- **Bode Frequency Sweeper & uPlot Resilience**:
  - Small-signal reactive companion impedance scaling ($h = \frac{1}{2\pi f}$) and sinusoidal peak excitation for AC frequency response sweeps.
  - Guaranteed monotonically ascending X-axis sanitization preventing blank charts or uPlot crashes.

### Fixed
- **Oscilloscope Background Execution**:
  - Fixed background probe recording so sampling and circular buffer updates only run when instrument modals are open.
  - Fully halted background calculation and animation loops when paused or tripped by circuit auto-cut / error.
- **Inductor Pin Identification in MNA Solver**:
  - Fixed pin matching for inductors supporting both `p`/`n` and `1`/`2` identifiers.

---

## [1.1.0] - 2026-09-04

### Added
- **Characteristic Curve Analyzer & X-Y Plotter**:
  - Interactive parameter sweeper powered by high-performance hardware-accelerated \uPlot\.
  - Primary variable selector: auto-extracts component currents (, I_B, I_D, I_R$), branch voltages (, V_D, V_{CE}, V_{BE}, V_{DS}$), source signals, and node potentials.
  - Secondary/derived expression builder ( = V_o/V_i$, \log_{10}(G_v)$,  = V \times I$, $\beta = I_C/I_B$).
  - One-click presets: Diode I-V Curve, Transistor Output Family ($ vs {CE}$ for multiple $), Transfer Characteristics ($ vs {BE}$), Frequency Response (Bode magnitude), and Resistive Dividers.
  - Safety & performance protections: automatic real-time simulation pause during sweeps, asynchronous chunked time-slicing via \equestAnimationFrame\, and asymptote/singularity clamping to prevent browser freezes.
  - Export plotted curves to high-resolution PNG or CSV data.
- **OhmMeter Virtual Equipment**:
  - Benchtop digital meter with automatic loop testing to measure equivalent network resistance.
  - Autoranging high-contrast LCD readout (.00\,\Omega \to \text{k}\Omega \to \text{M}\Omega \to \text{O.L.}$ for open loop).
- **Web Audio Speaker Equipment**:
  - Audio transducer with configurable voice-coil resistance (4Ω, 8Ω, 16Ω, 32Ω).
  - Real-time Web Audio API sound synthesis playing the incoming electrical waveform frequencies.
  - Interactive volume control, mute switch, soft limiting, and canvas cone pulse animation.
- **Wire-to-Wire Junctions**:
  - Dedicated \junction\ solder-dot component in the palette.
  - Automatic wire splicing when dropping or connecting a wire onto an existing wire.
- **Current-Direction-Aware Wire Flow**:
  - Real-time comparison of pin potentials ({source} - V_{target}$) to animate flow dashes in the physical direction of conventional current ({high} \to V_{low}$).
  - Solid wire rendering when branch current is zero.
- **Version Tracking & Documentation**:
  - Centralized application version constant in \src/version.ts\.
  - Comprehensive changelog tracking in \CHANGELOG.md\.

---

## [1.0.0] - 2026-08-26

### Added
- **Hardware-in-the-Loop (HIL) Integration**:
  - Real-time bidirectional WebSocket bridge connecting ESP32 microcontroller pins directly to simulated analog/digital circuits.
  - Zero-Order Sample-and-Hold (ZOH) interpolation in simulation dispatcher to prevent waveform drops across internet jitter.
  - Firmware with robust TLS handshake, buffer-pooling, and FreeRTOS task isolation.
- **Circuit Simulation Engine**:
  - Modified Nodal Analysis (MNA) solver for analog devices (BJTs, MOSFETs, OpAmps, Diodes, Zener, Passives).
  - Digital logic gate solver with propagation delay modeling.
- **Virtual Instruments**:
  - 4-Channel Oscilloscope with auto-scaling, split views, and PNG export.
  - 4-Channel Logic Analyzer Pod.
  - Function / Signal Generator.
  - Digital Multimeter.
  - Combinational Logic Truth Table Analyzer with Quine-McCluskey SOP minimization.
- **Gemini AI Circuit Synthesis**:
  - Natural-language circuit generator with automatic key rotation and netlist compiler.
  - Active circuit modification mode allowing AI to iteratively update existing circuits.
- **Mobile & Multi-Screen Responsiveness**:
  - Responsive header with slide-down action drawer.
  - Floating mobile quick-action dock (\MobileBottomBar\).
  - Slide-over component palette and inspector drawers.
  - Adaptive modal sizing for smartphones and tablets.
