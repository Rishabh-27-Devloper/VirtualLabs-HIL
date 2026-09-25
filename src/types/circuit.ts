// ============================================================
// VirtualLab-HIL — Core Type Definitions
// ============================================================

export type ComponentKind =
  // Passives & Wiring
  | 'resistor' | 'capacitor' | 'inductor' | 'ground'
  | 'transformer' | 'transformer_ct'
  // Sources
  | 'dc_voltage' | 'ac_voltage' | 'current_source'
  // Semiconductors & ICs
  | 'diode' | 'zener' | 'bjt_npn' | 'bjt_pnp'
  | 'mosfet_n_enh' | 'mosfet_p_enh' | 'mosfet_n_dep' | 'mosfet_p_dep'
  | 'opamp' | 'ic555'
  // Digital Gates
  | 'gate_and' | 'gate_or' | 'gate_not' | 'gate_nand'
  | 'gate_nor' | 'gate_xor' | 'gate_xnor'
  // Digital Storage & Flip-Flops
  | 'latch_sr' | 'latch_d' | 'latch_jk'
  | 'ff_d' | 'ff_t' | 'ff_jk' | 'ff_sr'
  | 'counter_4bit'
  // Digital Combinational (MUX, DEMUX, Encoders, Decoders)
  | 'mux_2to1' | 'mux_4to1' | 'mux_8to1'
  | 'demux_1to2' | 'demux_1to4'
  | 'encoder_4to2' | 'encoder_8to3'
  | 'decoder_2to4' | 'decoder_3to8' | 'decoder_bcd_to_7seg'
  // Digital I/O & Clock
  | 'clock_source' | 'digital_input' | 'digital_output'
  // Virtual Instruments & Output Transducers
  | 'oscilloscope' | 'logic_analyzer' | 'multimeter' | 'voltmeter' | 'ammeter'
  | 'signal_generator' | 'ohmmeter' | 'speaker'
  // Interactive
  | 'switch' | 'pushbutton' | 'led' | 'potentiometer'
  // Data Converters
  | 'adc' | 'dac'
  // HIL I/O
  | 'hil_ingress' | 'hil_egress'
  // Custom User-Defined Components
  | string; // custom_<uuid> format for Custom Components

export type PinKind =
  | 'analog'
  | 'power'
  | 'ground'
  | 'digital_in'
  | 'digital_out'
  | 'clock'
  | 'control'
  | 'hil';

export interface PinDefinition {
  id: string;
  label: string;
  kind: PinKind;
  x: number;
  y: number;
}

export interface ComponentParams {
  resistance?: number;
  capacitance?: number;
  inductance?: number;
  voltage?: number;
  frequency?: number;
  phase?: number;
  offset?: number;
  current?: number;
  waveform?: WaveformType;
  amplitude?: number;
  dutyCycle?: number;
  saturationCurrent?: number;
  thermalVoltage?: number;
  ideality?: number;
  zenerVoltage?: number;
  zenerImpedance?: number;
  beta?: number;
  earlyVoltage?: number;
  vth?: number;
  kn?: number;
  lambda?: number;
  color?: string;
  wiper?: number;
  hilPin?: string;
  hilPinType?: HilPinType;
  closed?: boolean;
  rotation?: number;
  scopeChannel?: 1 | 2 | 3 | 4;
  openLoopGain?: number;
  gbw?: number;
  vcc?: number;
  vee?: number;
  // Transformers
  turnsRatio?: number;
  turnsRatio1?: number;
  turnsRatio2?: number;
  primaryInductance?: number;
  coupling?: number;
  primaryResistance?: number;
  secondaryResistance?: number;
  rout?: number;
  timerState?: number;
  inputCount?: number;
  // Digital I/O & Clock
  propagationDelay?: number;
  pulsePeriod?: number;
  logicState?: number;
  inputMode?: 'toggle' | 'momentary' | 'external';
  isTruthTableInput?: boolean;
  isTruthTableOutput?: boolean;
  truthTableLabel?: string;
  triggerType?: 'rising_edge' | 'falling_edge' | 'level_high' | 'level_low';
  logicAnalyzerChannel?: number;
  // Data Converters (ADC / DAC)
  resolution?: number; // 2, 4, 8, 12, 16 bits
  vMin?: number;       // Min analog voltage (V)
  vMax?: number;       // Max analog voltage / Vref (V)
  // Speaker & OhmMeter
  speakerVolume?: number; // 0 to 100%
  speakerMuted?: boolean;
  ohmmeterRange?: 'auto' | '200' | '2k' | '20k' | '200k' | '2M' | '20M';
  // High-Frequency Parasitic Capacitances
  cbe?: number; // BJT Base-Emitter capacitance (F)
  cbc?: number; // BJT Base-Collector Miller capacitance (F)
  cgs?: number; // MOSFET Gate-Source capacitance (F)
  cgd?: number; // MOSFET Gate-Drain Miller capacitance (F)
  cds?: number; // MOSFET Drain-Source capacitance (F)
  cj?: number;  // Diode / Zener / LED junction capacitance (F)
  cp?: number;  // Component parallel parasitic capacitance (F)
  // Analog Circuit Variable Marker (Truth Table style)
  analogMarker?: {
    label: string;      // e.g., 'Vi', 'Vo', 'Vcc', 'Vce', 'Ic', 'f'
    variableKey: string;// e.g., 'voltage', 'v_drop', 'vce', 'ic', 'amplitude', 'frequency'
  };
  // Custom Component ID reference
  customComponentId?: string;
  // Default logic states for unconnected digital pins (0 or 1)
  pinDefaults?: Record<string, 0 | 1>;
}

export interface CurvePoint {
  x: number;
  y: number;
}

export interface CurveSeries {
  id: string;
  name: string;
  color: string;
  points: CurvePoint[];
  secondaryVal?: number;
}

export interface CurveAnalysisConfig {
  sweepVar: string;
  sweepStart: number;
  sweepStop: number;
  sweepSteps: number;
  sweepScale: 'linear' | 'logarithmic';
  secondaryVar?: string;
  secondaryValues?: number[];
  xExpression: string;
  yExpression: string;
}

export interface DerivedVariable {
  id: string;
  name: string;        // e.g., 'Gv', 'Av_dB', 'P_diss'
  formula: string;     // e.g., 'Vo / Vi', '20 * log10(abs(Vo / Vi))'
  unit: string;        // e.g., 'V/V', 'dB', 'W'
  description?: string;
}

export type WaveformType = 'sine' | 'cosine' | 'square' | 'triangle' | 'sawtooth' | 'pulse' | 'dc';
export type HilPinType = 'adc' | 'gpio_in' | 'dac' | 'pwm' | 'gpio_out';

// ── Custom User-Defined Components ──────────────────────────────────────────
export type CustomComponentIconId =
  | 'ic_chip'       // Black IC rectangle (default)
  | 'black_box'     // Black box with ? mark
  | 'opamp_sym'     // Op-amp triangle
  | 'filter'        // Filter block (f symbol)
  | 'amplifier'     // Amplifier triangle (A)
  | 'logic_block'   // Digital logic block
  | 'mcu'           // Microcontroller
  | 'power_module'; // Power module

export interface CustomComponentPin {
  id: string;       // e.g., 'in1', 'out', 'gnd', 'vcc'
  label: string;    // Display label, e.g., 'IN+', 'OUT', 'GND'
  side: 'left' | 'right' | 'top' | 'bottom';
  index: number;    // Position index on that side (0-based)
  kind: PinKind;
}

export interface CustomComponentDefinition {
  id: string;               // 'custom_<uuid>'
  name: string;             // User-given name, e.g., 'Voltage Divider'
  description: string;
  iconId: CustomComponentIconId;
  iconColor: string;        // Tailwind color name, e.g., 'cyan', 'purple', 'amber'
  pins: CustomComponentPin[];
  // Internal sub-circuit snapshot
  internalNodes: any[];     // React Flow nodes
  internalEdges: any[];     // React Flow edges
  internalComponents: Record<string, any>; // ComponentInstance map
  exposedPinMap: Record<string, string>;   // pinId → 'componentId:pinId'
  createdAt: number;        // Date.now()
  updatedAt: number;
  version: number;
}

export interface ComponentInstance {
  id: string;
  kind: ComponentKind;
  label: string;
  params: ComponentParams;
  simState?: ComponentSimState;
}

export interface ComponentSimState {
  nodeVoltages: Record<string, number>;
  nodeRmsVoltages?: Record<string, number>;
  branchCurrents: Record<string, number>;
  power?: number;
  logicState?: Record<string, LogicLevel>;
}

export type LogicLevel = 0 | 1 | 'X' | 'Z';

export interface NetNode {
  id: string;
  connectedPins: { componentId: string; pinId: string }[];
  voltage?: number;
  rmsVoltage?: number;
  current?: number;
  isGround?: boolean;
}

export interface Wire {
  id: string;
  sourceComponentId: string;
  sourcePinId: string;
  targetComponentId: string;
  targetPinId: string;
  netNodeId: string;
}

export interface Netlist {
  components: Record<string, ComponentInstance>;
  wires: Wire[];
  netNodes: Record<string, NetNode>;
}

export type SimulationMode = 'virtual' | 'hil';
export type SimulationStatus = 'stopped' | 'running' | 'paused' | 'error';

export interface SimulationConfig {
  mode: SimulationMode;
  timeStep: number;
  subSteps: number;
  speedMultiplier: number;
  maxIterations: number;
  tolerance: number;
  vil: number;
  vih: number;
  vol: number;
  voh: number;
  performanceMode?: boolean;
  recordProbes?: boolean;
}

export interface SimulationState {
  status: SimulationStatus;
  mode: SimulationMode;
  currentTime: number;
  stepCount: number;
  config: SimulationConfig;
  probeData: Record<string, ProbeTimeSeries>;
  logicTraces: Record<string, LogicTrace>;
  componentStates?: Record<string, ComponentSimState>;
  netRmsVoltages?: Record<string, number>;
}

export interface ProbeTimeSeries {
  label: string;
  times: Float64Array;
  values: Float32Array;
  maxPoints: number;
  head: number;
  count: number;
}

export interface LogicTrace {
  label: string;
  times: number[];
  values: LogicLevel[];
}

export interface MNAMatrix {
  A: number[][];
  z: number[];
  nodeIndex: Record<string, number>;
  vsourceIndex: Record<string, number>;
  x?: number[];
}

export interface HilIngressPacket {
  device_id: string;
  timestamp_ms: number;
  inputs: Record<string, number | 0 | 1>;
}

export interface HilEgressPacket {
  device_id: string;
  timestamp_ms: number;
  outputs: Record<string, number | 0 | 1>;
}

export interface HilPacketLog {
  id: string;
  time: string;
  type: 'rx_ingress' | 'tx_egress' | 'system';
  summary: string;
  raw: Record<string, any>;
}

export interface HilConnectionState {
  connected: boolean;
  hardwareConnected?: boolean;
  activeDevices?: string[];
  deviceId: string | null;
  serverUrl: string;
  lastPacketMs: number | null;
  roundtripMs: number | null;
  packetsPerSecond: number;
  ingressPinMap: Record<string, string>;
  egressPinMap: Record<string, string>;
  lastIngressData?: Record<string, number>;
  lastEgressData?: Record<string, number>;
  packetLogs?: HilPacketLog[];
}

export interface OscilloscopeSettings {
  channel1NodeId: string | null;
  channel2NodeId: string | null;
  channel3NodeId: string | null;
  channel4NodeId: string | null;
  enabled1: boolean;
  enabled2: boolean;
  enabled3: boolean;
  enabled4: boolean;
  timeDiv: number;
  voltDiv1: number;
  voltDiv2: number;
  voltDiv3: number;
  voltDiv4: number;
  offset1: number;
  offset2: number;
  offset3: number;
  offset4: number;
  triggerLevel: number;
  triggerChannel: 1 | 2 | 3 | 4;
  coupling1: 'DC' | 'AC' | 'GND';
  coupling2: 'DC' | 'AC' | 'GND';
  coupling3: 'DC' | 'AC' | 'GND';
  coupling4: 'DC' | 'AC' | 'GND';
  displayMode: 'overlay' | 'split_2ch' | 'split_4ch' | 'signal_analysis';
  running: boolean;
}

export interface LogicAnalyzerSettings {
  channels: (string | null)[];
  timeDiv: number;
  running: boolean;
  channelCount?: number;
}

export interface CircuitNodeData {
  componentId: string;
  kind: ComponentKind;
  label: string;
  params: ComponentParams;
  simState?: ComponentSimState;
}

export interface CircuitEdgeData {
  wireId: string;
  netNodeId: string;
  voltage?: number;
  current?: number;
}
