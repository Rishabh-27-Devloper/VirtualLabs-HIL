// ============================================================
// VirtualLab-HIL — Digital Logic Solver
// ============================================================
// Handles: AND, OR, NOT, NAND, NOR, XOR, XNOR gates
//          SR Latch, D Latch, JK Latch, D Flip-Flop,
//          T Flip-Flop, 4-bit Binary Counter, 2-to-4 Decoder

import type {
  ComponentInstance, LogicLevel, SimulationConfig,
} from '@/types/circuit';

// ─── Logic helpers ───────────────────────────────────────────

export function voltageToLogic(v: number, config: SimulationConfig): LogicLevel {
  if (v >= config.vih) return 1;
  if (v <= config.vil) return 0;
  return 'X'; // metastable / unknown
}

export function logicToVoltage(l: LogicLevel, config: SimulationConfig): number {
  if (l === 1) return config.voh;
  if (l === 0) return config.vol;
  if (l === 'Z') return 0; // hi-Z — no drive, treat as 0
  return (config.voh + config.vol) / 2; // X — midpoint
}

function land(a: LogicLevel, b: LogicLevel): LogicLevel {
  if (a === 0 || b === 0) return 0;
  if (a === 1 && b === 1) return 1;
  return 'X';
}
function lor(a: LogicLevel, b: LogicLevel): LogicLevel {
  if (a === 1 || b === 1) return 1;
  if (a === 0 && b === 0) return 0;
  return 'X';
}
function lnot(a: LogicLevel): LogicLevel {
  if (a === 1) return 0;
  if (a === 0) return 1;
  return 'X';
}
function lxor(a: LogicLevel, b: LogicLevel): LogicLevel {
  if (a === 'X' || b === 'X') return 'X';
  return (a === b) ? 0 : 1;
}

// ─── Propagation Delay Queue ───────────────────────────────

export interface DelayedEvent {
  targetCompId: string;
  pinId: string;
  value: LogicLevel;
  fireTime: number;
}

let delayQueue: DelayedEvent[] = [];

export function clearDelayQueue() {
  delayQueue = [];
}

export function cancelDelayedOutput(compId: string, pinId: string) {
  delayQueue = delayQueue.filter(
    (evt) => !(evt.targetCompId === compId && evt.pinId === pinId)
  );
}

export function getScheduledDelayedOutput(compId: string, pinId: string): DelayedEvent | undefined {
  return delayQueue.find((evt) => evt.targetCompId === compId && evt.pinId === pinId);
}

export function scheduleDelayedOutput(
  compId: string,
  pinId: string,
  value: LogicLevel,
  currentTime: number,
  delaySeconds: number,
) {
  if (delaySeconds <= 0) return; // no delay, applied immediately

  const existingIdx = delayQueue.findIndex(
    (evt) => evt.targetCompId === compId && evt.pinId === pinId
  );

  if (existingIdx >= 0) {
    const existing = delayQueue[existingIdx];
    // If an event targeting the exact same value is already queued, preserve original fireTime!
    if (existing.value === value) {
      return;
    }
    // Target changed before the delay expired (inertial delay model): reschedule for new value
    delayQueue[existingIdx] = {
      targetCompId: compId,
      pinId,
      value,
      fireTime: currentTime + delaySeconds,
    };
  } else {
    delayQueue.push({
      targetCompId: compId,
      pinId,
      value,
      fireTime: currentTime + delaySeconds,
    });
  }
}

export function processDelayQueue(currentTime: number): Record<string, Record<string, LogicLevel>> {
  const ready: Record<string, Record<string, LogicLevel>> = {};
  const remaining: DelayedEvent[] = [];
  const threshold = currentTime + 1e-9; // Robust against floating point accumulation
  for (const evt of delayQueue) {
    if (evt.fireTime <= threshold) {
      if (!ready[evt.targetCompId]) ready[evt.targetCompId] = {};
      ready[evt.targetCompId][evt.pinId] = evt.value;
    } else {
      remaining.push(evt);
    }
  }
  delayQueue = remaining;
  return ready;
}

// ─── Flip-Flop & Latch State Storage ─────────────────────────

const latchState: Record<string, { Q: LogicLevel; Qbar: LogicLevel; prevClk: LogicLevel; count: number }> = {};

function getState(id: string) {
  if (!latchState[id]) {
    latchState[id] = { Q: 0, Qbar: 1, prevClk: 0, count: 0 };
  }
  return latchState[id];
}

export function resetDigitalState(componentId?: string) {
  if (componentId) {
    delete latchState[componentId];
  } else {
    Object.keys(latchState).forEach(k => delete latchState[k]);
  }
}

// ─── Main Gate / Storage Solver ───────────────────────────────

/**
 * Evaluates a digital component's output given its input logic levels.
 * Returns a record of pin-id -> LogicLevel for all outputs.
 */
export function solveDigitalComponent(
  comp: ComponentInstance,
  inputs: Record<string, LogicLevel>,
  config: SimulationConfig,
  risingEdge = false,
): Record<string, LogicLevel> {
  const { kind, id } = comp;

  // Resolve defaults for unconnected or hi-Z pins (from comp.params.pinDefaults or smart standards)
  const rawInputs = inputs;
  const pinDefaults = comp.params.pinDefaults || {};
  const getPinVal = (pinName: string): LogicLevel => {
    // 1. Direct wire input
    if (rawInputs[pinName] !== undefined && rawInputs[pinName] !== 'Z') {
      return rawInputs[pinName];
    }
    // 2. Case-insensitive lookup in wire inputs
    const lower = pinName.toLowerCase();
    for (const [k, v] of Object.entries(rawInputs)) {
      if (k.toLowerCase() === lower && v !== undefined && v !== 'Z') {
        return v;
      }
    }
    // 3. User-configured pinDefault on this component
    if (pinDefaults[pinName] !== undefined) {
      return pinDefaults[pinName] as LogicLevel;
    }
    for (const [k, v] of Object.entries(pinDefaults)) {
      if (k.toLowerCase() === lower) {
        return v as LogicLevel;
      }
    }
    // 4. Intelligent standard defaults:
    // Enable pins (EN, en, enable) default to 1 (active-high enabled)
    if (lower === 'en' || lower === 'enable') {
      return 1;
    }
    return 0;
  };

  const resolvedInputs = new Proxy(rawInputs, {
    get(target, prop: string) {
      if (typeof prop !== 'string') return Reflect.get(target, prop);
      return getPinVal(prop);
    },
  });

  const letters = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
  const inputCount = Math.max(2, Math.min(8, comp.params.inputCount ?? 2));
  const activeInputs: LogicLevel[] = [];
  for (let i = 0; i < inputCount; i++) {
    const key = letters[i];
    activeInputs.push(resolvedInputs[key] ?? resolvedInputs[`in${i}`] ?? 0);
  }

  const A = activeInputs[0] ?? 0;
  const B = activeInputs[1] ?? 0;
  inputs = resolvedInputs;

  switch (kind) {
    // ─── Basic Gates (2 to 8 Inputs) ─────────────────────────
    case 'gate_and': {
      const out = activeInputs.reduce((acc, val) => land(acc, val), 1 as LogicLevel);
      return { out };
    }
    case 'gate_or': {
      const out = activeInputs.reduce((acc, val) => lor(acc, val), 0 as LogicLevel);
      return { out };
    }
    case 'gate_not': return { out: lnot(A) };
    case 'gate_nand': {
      const out = lnot(activeInputs.reduce((acc, val) => land(acc, val), 1 as LogicLevel));
      return { out };
    }
    case 'gate_nor': {
      const out = lnot(activeInputs.reduce((acc, val) => lor(acc, val), 0 as LogicLevel));
      return { out };
    }
    case 'gate_xor': {
      const out = activeInputs.reduce((acc, val) => lxor(acc, val), 0 as LogicLevel);
      return { out };
    }
    case 'gate_xnor': {
      const out = lnot(activeInputs.reduce((acc, val) => lxor(acc, val), 0 as LogicLevel));
      return { out };
    }

function isClockTriggered(
  st: { prevClk: LogicLevel },
  clk: LogicLevel,
  triggerType: 'rising_edge' | 'falling_edge' | 'level_high' | 'level_low' = 'rising_edge',
  risingEdge = false,
): boolean {
  switch (triggerType) {
    case 'rising_edge':
      return (st.prevClk === 0 && clk === 1) || (risingEdge && clk === 1 && st.prevClk === 0);
    case 'falling_edge':
      return st.prevClk === 1 && clk === 0;
    case 'level_high':
      return clk === 1;
    case 'level_low':
      return clk === 0;
    default:
      return (st.prevClk === 0 && clk === 1) || (risingEdge && clk === 1 && st.prevClk === 0);
  }
}

    // ─── SR Latch (NOR-based / Level / Edge) ──────────────────
    case 'latch_sr': {
      const S = inputs['S'] ?? 0;
      const R = inputs['R'] ?? 0;
      const EN = inputs['EN'] ?? inputs['en'] ?? inputs['CLK'] ?? inputs['clk'] ?? 1;
      const trigger = comp.params.triggerType ?? 'level_high';
      const st = getState(id);

      const isTriggered = (trigger === 'level_high' && EN === 1) ||
                          (trigger === 'level_low' && EN === 0) ||
                          isClockTriggered(st, EN, trigger, risingEdge);

      if (isTriggered) {
        if (S === 1 && R === 0) { st.Q = 1; st.Qbar = 0; }
        else if (S === 0 && R === 1) { st.Q = 0; st.Qbar = 1; }
        else if (S === 1 && R === 1) { st.Q = 'X'; st.Qbar = 'X'; } // forbidden
      }
      st.prevClk = EN;
      return { Q: st.Q, Qbar: st.Qbar };
    }

    // ─── D Latch (Level-sensitive / Configurable) ─────────────
    case 'latch_d': {
      const D = inputs['D'] ?? 0;
      const EN = inputs['EN'] ?? inputs['en'] ?? inputs['CLK'] ?? inputs['clk'] ?? 0;
      const trigger = comp.params.triggerType ?? 'level_high';
      const st = getState(id);

      const isTriggered = (trigger === 'level_high' && EN === 1) ||
                          (trigger === 'level_low' && EN === 0) ||
                          isClockTriggered(st, EN, trigger, risingEdge);

      if (isTriggered) { st.Q = D; st.Qbar = lnot(D); }
      st.prevClk = EN;
      return { Q: st.Q, Qbar: st.Qbar };
    }

    // ─── JK Latch ────────────────────────────────────────────
    case 'latch_jk': {
      const J = inputs['J'] ?? 0;
      const K = inputs['K'] ?? 0;
      const EN = inputs['EN'] ?? inputs['en'] ?? inputs['CLK'] ?? inputs['clk'] ?? 1;
      const trigger = comp.params.triggerType ?? 'level_high';
      const st = getState(id);

      const isTriggered = (trigger === 'level_high' && EN === 1) ||
                          (trigger === 'level_low' && EN === 0) ||
                          isClockTriggered(st, EN, trigger, risingEdge);

      if (isTriggered) {
        if (J === 1 && K === 0) { st.Q = 1; st.Qbar = 0; }
        else if (J === 0 && K === 1) { st.Q = 0; st.Qbar = 1; }
        else if (J === 1 && K === 1) { st.Q = lnot(st.Q); st.Qbar = lnot(st.Qbar); }
      }
      st.prevClk = EN;
      return { Q: st.Q, Qbar: st.Qbar };
    }

    // ─── D Flip-Flop (Configurable Trigger, Async CLR/SET) ───
    case 'ff_d': {
      const D = inputs['D'] ?? 0;
      const CLK = inputs['CLK'] ?? inputs['clk'] ?? 0;
      const CLR = inputs['CLR'] ?? inputs['clr'] ?? 0; // async clear
      const SET = inputs['SET'] ?? inputs['set'] ?? inputs['PRE'] ?? inputs['pre'] ?? 0; // async preset
      const trigger = comp.params.triggerType ?? 'rising_edge';
      const st = getState(id);

      if (CLR === 1) {
        st.Q = 0; st.Qbar = 1;
      } else if (SET === 1) {
        st.Q = 1; st.Qbar = 0;
      } else if (isClockTriggered(st, CLK, trigger, risingEdge)) {
        st.Q = D; st.Qbar = lnot(D);
      }
      st.prevClk = CLK;
      return { Q: st.Q, Qbar: st.Qbar };
    }

    // ─── T Flip-Flop (Configurable Trigger, Async CLR/SET) ───
    case 'ff_t': {
      const T = inputs['T'] ?? 0;
      const CLK = inputs['CLK'] ?? inputs['clk'] ?? 0;
      const CLR = inputs['CLR'] ?? inputs['clr'] ?? 0;
      const SET = inputs['SET'] ?? inputs['set'] ?? inputs['PRE'] ?? inputs['pre'] ?? 0;
      const trigger = comp.params.triggerType ?? 'rising_edge';
      const st = getState(id);

      if (CLR === 1) {
        st.Q = 0; st.Qbar = 1;
      } else if (SET === 1) {
        st.Q = 1; st.Qbar = 0;
      } else if (isClockTriggered(st, CLK, trigger, risingEdge) && T === 1) {
        st.Q = lnot(st.Q); st.Qbar = lnot(st.Qbar);
      }
      st.prevClk = CLK;
      return { Q: st.Q, Qbar: st.Qbar };
    }

    // ─── JK Flip-Flop (Clock Controlled, Configurable Trigger, Async CLR/SET) ───
    case 'ff_jk': {
      const J = inputs['J'] ?? 0;
      const K = inputs['K'] ?? 0;
      const CLK = inputs['CLK'] ?? inputs['clk'] ?? 0;
      const CLR = inputs['CLR'] ?? inputs['clr'] ?? 0;
      const SET = inputs['SET'] ?? inputs['set'] ?? inputs['PRE'] ?? inputs['pre'] ?? 0;
      const trigger = comp.params.triggerType ?? 'rising_edge';
      const st = getState(id);

      if (CLR === 1 && SET === 0) {
        st.Q = 0; st.Qbar = 1;
      } else if (SET === 1 && CLR === 0) {
        st.Q = 1; st.Qbar = 0;
      } else if (SET === 1 && CLR === 1) {
        st.Q = 'X'; st.Qbar = 'X'; // unstable/forbidden
      } else if (isClockTriggered(st, CLK, trigger, risingEdge)) {
        if (J === 1 && K === 0) { st.Q = 1; st.Qbar = 0; }
        else if (J === 0 && K === 1) { st.Q = 0; st.Qbar = 1; }
        else if (J === 1 && K === 1) { st.Q = lnot(st.Q); st.Qbar = lnot(st.Qbar); }
        // else: hold
      }
      st.prevClk = CLK;
      return { Q: st.Q, Qbar: st.Qbar };
    }

    // ─── SR Flip-Flop (Clock Controlled, Configurable Trigger, Async CLR/SET) ───
    case 'ff_sr': {
      const S = inputs['S'] ?? 0;
      const R = inputs['R'] ?? 0;
      const CLK = inputs['CLK'] ?? inputs['clk'] ?? 0;
      const CLR = inputs['CLR'] ?? inputs['clr'] ?? 0;
      const SET = inputs['SET'] ?? inputs['set'] ?? inputs['PRE'] ?? inputs['pre'] ?? 0;
      const trigger = comp.params.triggerType ?? 'rising_edge';
      const st = getState(id);

      if (CLR === 1 && SET === 0) {
        st.Q = 0; st.Qbar = 1;
      } else if (SET === 1 && CLR === 0) {
        st.Q = 1; st.Qbar = 0;
      } else if (SET === 1 && CLR === 1) {
        st.Q = 'X'; st.Qbar = 'X'; // forbidden
      } else if (isClockTriggered(st, CLK, trigger, risingEdge)) {
        if (S === 1 && R === 0) { st.Q = 1; st.Qbar = 0; }
        else if (S === 0 && R === 1) { st.Q = 0; st.Qbar = 1; }
        else if (S === 1 && R === 1) { st.Q = 'X'; st.Qbar = 'X'; } // forbidden
        // else: hold
      }
      st.prevClk = CLK;
      return { Q: st.Q, Qbar: st.Qbar };
    }

    // ─── 4-bit Binary Counter (Rising edge) ──────────────────
    case 'counter_4bit': {
      const CLK = inputs['CLK'] ?? inputs['clk'] ?? 0;
      const CLR = inputs['CLR'] ?? 0;
      const EN = inputs['EN'] ?? inputs['en'] ?? 1;
      const st = getState(id);
      if (CLR === 1) { st.count = 0; }
      else if (risingEdge && st.prevClk === 0 && CLK === 1 && EN === 1) {
        st.count = (st.count + 1) % 16;
      }
      st.prevClk = CLK;
      const c = st.count;
      return {
        Q0: (c & 1) ? 1 : 0,
        Q1: (c & 2) ? 1 : 0,
        Q2: (c & 4) ? 1 : 0,
        Q3: (c & 8) ? 1 : 0,
        TC: c === 15 ? 1 : 0,
      };
    }

    // ─── 2-to-4 Decoder ──────────────────────────────────────
    case 'decoder_2to4': {
      const A0 = inputs['A0'] ?? 0;
      const A1 = inputs['A1'] ?? 0;
      const EN = inputs['EN'] ?? inputs['en'] ?? 1;
      const idx = ((A1 as number) * 2 + (A0 as number)) as number;
      const outs: Record<string, LogicLevel> = { Y0: 0, Y1: 0, Y2: 0, Y3: 0 };
      if (EN === 1 && (A0 === 0 || A0 === 1) && (A1 === 0 || A1 === 1)) {
        outs[`Y${idx}`] = 1;
      }
      return outs;
    }

    // ─── 3-to-8 Decoder ──────────────────────────────────────
    case 'decoder_3to8': {
      const A0 = inputs['A0'] ?? inputs['a0'] ?? 0;
      const A1 = inputs['A1'] ?? inputs['a1'] ?? 0;
      const A2 = inputs['A2'] ?? inputs['a2'] ?? 0;
      const EN = inputs['EN'] ?? inputs['en'] ?? 1;
      const outs: Record<string, LogicLevel> = {
        Y0: 0, Y1: 0, Y2: 0, Y3: 0, Y4: 0, Y5: 0, Y6: 0, Y7: 0,
      };
      if (EN === 1 && (A0 === 0 || A0 === 1) && (A1 === 0 || A1 === 1) && (A2 === 0 || A2 === 1)) {
        const idx = (A2 as number) * 4 + (A1 as number) * 2 + (A0 as number);
        outs[`Y${idx}`] = 1;
      }
      return outs;
    }

    // ─── BCD to 7-Segment Decoder ─────────────────────────────
    case 'decoder_bcd_to_7seg': {
      const A = inputs['A'] ?? inputs['a'] ?? inputs['A0'] ?? 0;
      const B = inputs['B'] ?? inputs['b'] ?? inputs['A1'] ?? 0;
      const C = inputs['C'] ?? inputs['c'] ?? inputs['A2'] ?? 0;
      const D = inputs['D'] ?? inputs['d'] ?? inputs['A3'] ?? 0;
      const bcd = ((D === 1 ? 1 : 0) * 8 + (C === 1 ? 1 : 0) * 4 + (B === 1 ? 1 : 0) * 2 + (A === 1 ? 1 : 0));
      const patterns: Record<number, Record<string, LogicLevel>> = {
        0: { a: 1, b: 1, c: 1, d: 1, e: 1, f: 1, g: 0 },
        1: { a: 0, b: 1, c: 1, d: 0, e: 0, f: 0, g: 0 },
        2: { a: 1, b: 1, c: 0, d: 1, e: 1, f: 0, g: 1 },
        3: { a: 1, b: 1, c: 1, d: 1, e: 0, f: 0, g: 1 },
        4: { a: 0, b: 1, c: 1, d: 0, e: 0, f: 1, g: 1 },
        5: { a: 1, b: 0, c: 1, d: 1, e: 0, f: 1, g: 1 },
        6: { a: 1, b: 0, c: 1, d: 1, e: 1, f: 1, g: 1 },
        7: { a: 1, b: 1, c: 1, d: 0, e: 0, f: 0, g: 0 },
        8: { a: 1, b: 1, c: 1, d: 1, e: 1, f: 1, g: 1 },
        9: { a: 1, b: 1, c: 1, d: 1, e: 0, f: 1, g: 1 },
      };
      return patterns[bcd] ?? { a: 0, b: 0, c: 0, d: 0, e: 0, f: 0, g: 0 };
    }

    // ─── Multiplexers (MUX) ──────────────────────────────────
    case 'mux_2to1': {
      const EN = inputs['EN'] ?? inputs['en'] ?? 1;
      const S = inputs['S'] ?? inputs['s'] ?? 0;
      const I0 = inputs['I0'] ?? inputs['i0'] ?? 0;
      const I1 = inputs['I1'] ?? inputs['i1'] ?? 0;
      if (EN === 0) return { Y: 0, Ybar: 1 };
      const out = S === 1 ? I1 : I0;
      const yVal = out === 1 ? 1 : 0;
      return { Y: yVal as LogicLevel, Ybar: (yVal === 1 ? 0 : 1) as LogicLevel };
    }

    case 'mux_4to1': {
      const EN = inputs['EN'] ?? inputs['en'] ?? 1;
      const S0 = inputs['S0'] ?? inputs['s0'] ?? 0;
      const S1 = inputs['S1'] ?? inputs['s1'] ?? 0;
      const I = [
        inputs['I0'] ?? inputs['i0'] ?? 0,
        inputs['I1'] ?? inputs['i1'] ?? 0,
        inputs['I2'] ?? inputs['i2'] ?? 0,
        inputs['I3'] ?? inputs['i3'] ?? 0,
      ];
      if (EN === 0) return { Y: 0, Ybar: 1 };
      const sel = ((S1 === 1 ? 1 : 0) * 2 + (S0 === 1 ? 1 : 0));
      const out = I[sel];
      const yVal = out === 1 ? 1 : 0;
      return { Y: yVal as LogicLevel, Ybar: (yVal === 1 ? 0 : 1) as LogicLevel };
    }

    case 'mux_8to1': {
      const EN = inputs['EN'] ?? inputs['en'] ?? 1;
      const S0 = inputs['S0'] ?? inputs['s0'] ?? 0;
      const S1 = inputs['S1'] ?? inputs['s1'] ?? 0;
      const S2 = inputs['S2'] ?? inputs['s2'] ?? 0;
      const I = [
        inputs['I0'] ?? inputs['i0'] ?? 0,
        inputs['I1'] ?? inputs['i1'] ?? 0,
        inputs['I2'] ?? inputs['i2'] ?? 0,
        inputs['I3'] ?? inputs['i3'] ?? 0,
        inputs['I4'] ?? inputs['i4'] ?? 0,
        inputs['I5'] ?? inputs['i5'] ?? 0,
        inputs['I6'] ?? inputs['i6'] ?? 0,
        inputs['I7'] ?? inputs['i7'] ?? 0,
      ];
      if (EN === 0) return { Y: 0, Ybar: 1 };
      const sel = ((S2 === 1 ? 1 : 0) * 4 + (S1 === 1 ? 1 : 0) * 2 + (S0 === 1 ? 1 : 0));
      const out = I[sel];
      const yVal = out === 1 ? 1 : 0;
      return { Y: yVal as LogicLevel, Ybar: (yVal === 1 ? 0 : 1) as LogicLevel };
    }

    // ─── Demultiplexers (DEMUX) ───────────────────────────────
    case 'demux_1to2': {
      const EN = inputs['EN'] ?? inputs['en'] ?? 1;
      const S = inputs['S'] ?? inputs['s'] ?? 0;
      const IN = inputs['IN'] ?? inputs['in'] ?? 0;
      if (EN === 0) return { Y0: 0, Y1: 0 };
      const inVal = IN === 1 ? 1 : 0;
      return {
        Y0: (S === 0 ? inVal : 0) as LogicLevel,
        Y1: (S === 1 ? inVal : 0) as LogicLevel,
      };
    }

    case 'demux_1to4': {
      const EN = inputs['EN'] ?? inputs['en'] ?? 1;
      const S0 = inputs['S0'] ?? inputs['s0'] ?? 0;
      const S1 = inputs['S1'] ?? inputs['s1'] ?? 0;
      const IN = inputs['IN'] ?? inputs['in'] ?? 0;
      const outs: Record<string, LogicLevel> = { Y0: 0, Y1: 0, Y2: 0, Y3: 0 };
      if (EN === 0) return outs;
      const sel = ((S1 === 1 ? 1 : 0) * 2 + (S0 === 1 ? 1 : 0));
      const inVal = IN === 1 ? 1 : 0;
      outs[`Y${sel}`] = inVal as LogicLevel;
      return outs;
    }

    // ─── Encoders ─────────────────────────────────────────────
    case 'encoder_4to2': {
      const EN = inputs['EN'] ?? inputs['en'] ?? 1;
      if (EN === 0) return { Y0: 0, Y1: 0, V: 0 };
      const D = [
        inputs['D0'] ?? inputs['d0'] ?? 0,
        inputs['D1'] ?? inputs['d1'] ?? 0,
        inputs['D2'] ?? inputs['d2'] ?? 0,
        inputs['D3'] ?? inputs['d3'] ?? 0,
      ];
      for (let i = 3; i >= 0; i--) {
        if (D[i] === 1) {
          return {
            Y1: (i & 2 ? 1 : 0) as LogicLevel,
            Y0: (i & 1 ? 1 : 0) as LogicLevel,
            V: 1,
          };
        }
      }
      return { Y0: 0, Y1: 0, V: 0 };
    }

    case 'encoder_8to3': {
      const EN = inputs['EN'] ?? inputs['en'] ?? 1;
      if (EN === 0) return { Y0: 0, Y1: 0, Y2: 0, V: 0 };
      const D = [
        inputs['D0'] ?? inputs['d0'] ?? 0,
        inputs['D1'] ?? inputs['d1'] ?? 0,
        inputs['D2'] ?? inputs['d2'] ?? 0,
        inputs['D3'] ?? inputs['d3'] ?? 0,
        inputs['D4'] ?? inputs['d4'] ?? 0,
        inputs['D5'] ?? inputs['d5'] ?? 0,
        inputs['D6'] ?? inputs['d6'] ?? 0,
        inputs['D7'] ?? inputs['d7'] ?? 0,
      ];
      for (let i = 7; i >= 0; i--) {
        if (D[i] === 1) {
          return {
            Y2: (i & 4 ? 1 : 0) as LogicLevel,
            Y1: (i & 2 ? 1 : 0) as LogicLevel,
            Y0: (i & 1 ? 1 : 0) as LogicLevel,
            V: 1,
          };
        }
      }
      return { Y0: 0, Y1: 0, Y2: 0, V: 0 };
    }

    // ─── Digital I/O & Clock ─────────────────────────────────
    case 'clock_source': {
      // Output is computed based on simulation time - handled by dispatcher
      // The simState.logicState.out is set externally by the simulation dispatcher
      const currentOut = comp.simState?.logicState?.['out'] ?? 0;
      return { out: currentOut as LogicLevel };
    }
    case 'digital_input': {
      const state = (comp.params.logicState ?? 0) as LogicLevel;
      return { out: state === 1 ? 1 : 0 };
    }
    case 'digital_output': {
      // Read-only probe — just reads its input, stores for display
      const inVal = inputs['in'] ?? inputs['IN'] ?? 'Z';
      return { display: inVal };
    }
    case 'adc': {
      // Analog-to-Digital Converter
      const rawIn = comp.simState?.nodeVoltages?.['in'] ?? (inputs['in'] === 1 ? 5.0 : 0.0);
      const vMin = comp.params.vMin ?? 0.0;
      const vMax = comp.params.vMax ?? 5.0;
      const bits = Math.max(1, Math.min(16, comp.params.resolution ?? 4));
      const maxCode = (1 << bits) - 1;
      const vSpan = vMax - vMin || 1.0;
      const vClamped = Math.max(vMin, Math.min(vMax, rawIn));
      const code = Math.round(((vClamped - vMin) / vSpan) * maxCode);

      const outputs: Record<string, LogicLevel> = {};
      for (let b = 0; b < bits; b++) {
        outputs[`d${b}`] = ((code >> b) & 1) as LogicLevel;
      }
      return outputs;
    }
    case 'dac': {
      // Digital-to-Analog Converter
      const bits = Math.max(1, Math.min(16, comp.params.resolution ?? 4));
      let code = 0;
      for (let b = 0; b < bits; b++) {
        const bitVal = inputs[`d${b}`] ?? 0;
        if (bitVal === 1) {
          code |= (1 << b);
        }
      }
      const vMin = comp.params.vMin ?? 0.0;
      const vMax = comp.params.vMax ?? 5.0;
      const maxCode = (1 << bits) - 1;
      const vOut = vMin + (code / (maxCode || 1)) * (vMax - vMin);
      // simState logicState stores vOut and code for MNA buffer
      return { out: (vOut >= (vMin + vMax) / 2 ? 1 : 0) as LogicLevel };
    }

    default:
      return {};
  }
}

// ─── Digital Propagation Engine ───────────────────────────────

export interface DigitalNetworkState {
  /** componentId -> pinId -> current logic level */
  nodeLogic: Record<string, Record<string, LogicLevel>>;
}

/**
 * One-pass propagation of logic levels through the digital component graph.
 * Multiple passes may be needed for combinational loops; call this N times
 * until stable or max iterations reached.
 */
export function getComponentPropagationDelay(comp: ComponentInstance): number {
  if (comp.params.propagationDelay !== undefined && comp.params.propagationDelay !== null) {
    return Math.max(0, comp.params.propagationDelay);
  }
  if (comp.kind.startsWith('gate_')) {
    return 0.0001; // default 0.1ms (100 µs)
  }
  return 0;
}

/**
 * One-pass propagation of logic levels through the digital component graph.
 * If currentTime is provided, evaluates dynamic delay and schedules events.
 * If currentTime is undefined, evaluates statically for DC initial condition.
 */
export function propagateDigitalNetwork(
  components: Record<string, ComponentInstance>,
  wireMap: Map<string, string>,       // 'compId:pinId' -> netId
  netLogic: Record<string, LogicLevel>, // netId -> current logic level
  config: SimulationConfig,
  risingEdge = false,
  currentTime?: number,               // simulation time in seconds (if undefined, static evaluation)
): Record<string, LogicLevel> {
  const updated = { ...netLogic };
  const isDynamic = currentTime !== undefined;

  for (const comp of Object.values(components)) {
    if (!isDigitalComponent(comp.kind)) continue;
    if (comp.kind === 'clock_source' || comp.kind === 'digital_input') continue;

    // Gather input logic levels from net nodes
    const inputs: Record<string, LogicLevel> = {};
    for (const pin of getDigitalInputPins(comp.kind)) {
      const netId = wireMap.get(`${comp.id}:${pin}`);
      inputs[pin] = netId !== undefined ? (updated[netId] ?? 0) : 0;
    }

    // Solve output
    const outputs = solveDigitalComponent(comp, inputs, config, risingEdge);
    const delay = isDynamic ? getComponentPropagationDelay(comp) : 0;

    for (const [pin, targetVal] of Object.entries(outputs)) {
      const netId = wireMap.get(`${comp.id}:${pin}`);

      if (delay > 0 && isDynamic) {
        // Dynamic simulation with propagation delay:
        // Current output is what this component is actively driving
        const currentVal = comp.simState?.logicState?.[pin] ?? (netId !== undefined ? (updated[netId] ?? 0) : 0);
        if (targetVal === currentVal) {
          // Output target matches current output: cancel any pending transition to opposite value
          cancelDelayedOutput(comp.id, pin);
        } else {
          // Output target differs from current output: schedule transition if not already in flight
          scheduleDelayedOutput(comp.id, pin, targetVal, currentTime!, delay);
        }
        // Delayed outputs do not immediately modify updated[netId];
        // they take effect when fireTime is reached in processDelayQueue().
      } else {
        // Zero delay or static evaluation: immediate update
        if (netId !== undefined) {
          updated[netId] = targetVal;
        }
        if (!comp.simState) comp.simState = { nodeVoltages: {}, branchCurrents: {}, logicState: {} };
        if (!comp.simState.logicState) comp.simState.logicState = {};
        comp.simState.logicState[pin] = targetVal;
      }
    }
  }

  return updated;
}

export function isDigitalComponent(kind: string): boolean {
  return [
    'gate_and', 'gate_or', 'gate_not', 'gate_nand', 'gate_nor', 'gate_xor', 'gate_xnor',
    'latch_sr', 'latch_d', 'latch_jk', 'ff_d', 'ff_t', 'ff_jk', 'ff_sr', 'counter_4bit',
    'mux_2to1', 'mux_4to1', 'mux_8to1',
    'demux_1to2', 'demux_1to4',
    'encoder_4to2', 'encoder_8to3',
    'decoder_2to4', 'decoder_3to8', 'decoder_bcd_to_7seg',
    'clock_source', 'digital_input', 'digital_output', 'adc', 'dac',
  ].includes(kind);
}

export function getDigitalInputPins(kind: string): string[] {
  switch (kind) {
    case 'gate_not': return ['A'];
    case 'gate_and': case 'gate_or': case 'gate_nand':
    case 'gate_nor': case 'gate_xor': case 'gate_xnor':
      return ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
    case 'latch_sr': return ['S', 'R', 'EN', 'CLK'];
    case 'latch_d': return ['D', 'EN', 'CLK'];
    case 'latch_jk': return ['J', 'K', 'EN', 'CLK'];
    case 'ff_d': return ['D', 'CLK', 'CLR', 'SET', 'PRE'];
    case 'ff_t': return ['T', 'CLK', 'CLR', 'SET', 'PRE'];
    case 'ff_jk': return ['J', 'K', 'CLK', 'CLR', 'SET', 'PRE'];
    case 'ff_sr': return ['S', 'R', 'CLK', 'CLR', 'SET', 'PRE'];
    case 'counter_4bit': return ['CLK', 'CLR', 'EN'];
    case 'decoder_2to4': return ['A0', 'A1', 'EN'];
    case 'decoder_3to8': return ['A0', 'A1', 'A2', 'EN'];
    case 'decoder_bcd_to_7seg': return ['A', 'B', 'C', 'D'];
    case 'mux_2to1': return ['I0', 'I1', 'S', 'EN'];
    case 'mux_4to1': return ['I0', 'I1', 'I2', 'I3', 'S0', 'S1', 'EN'];
    case 'mux_8to1': return ['I0', 'I1', 'I2', 'I3', 'I4', 'I5', 'I6', 'I7', 'S0', 'S1', 'S2', 'EN'];
    case 'demux_1to2': return ['IN', 'S', 'EN'];
    case 'demux_1to4': return ['IN', 'S0', 'S1', 'EN'];
    case 'encoder_4to2': return ['D0', 'D1', 'D2', 'D3', 'EN'];
    case 'encoder_8to3': return ['D0', 'D1', 'D2', 'D3', 'D4', 'D5', 'D6', 'D7', 'EN'];
    case 'digital_output': return ['in'];
    case 'adc': return ['in'];
    case 'dac':
      return ['d0', 'd1', 'd2', 'd3', 'd4', 'd5', 'd6', 'd7', 'd8', 'd9', 'd10', 'd11', 'd12', 'd13', 'd14', 'd15'];
    case 'clock_source':
    case 'digital_input':
      return [];
    default: return [];
  }
}

export function getDigitalOutputPins(kind: string): string[] {
  switch (kind) {
    case 'gate_not':
    case 'gate_and':
    case 'gate_or':
    case 'gate_nand':
    case 'gate_nor':
    case 'gate_xor':
    case 'gate_xnor':
      return ['out'];
    case 'latch_sr':
    case 'latch_d':
    case 'latch_jk':
    case 'ff_d':
    case 'ff_t':
    case 'ff_jk':
    case 'ff_sr':
      return ['Q', 'Qbar'];
    case 'counter_4bit':
      return ['Q0', 'Q1', 'Q2', 'Q3', 'TC'];
    case 'decoder_2to4':
      return ['Y0', 'Y1', 'Y2', 'Y3'];
    case 'decoder_3to8':
      return ['Y0', 'Y1', 'Y2', 'Y3', 'Y4', 'Y5', 'Y6', 'Y7'];
    case 'decoder_bcd_to_7seg':
      return ['a', 'b', 'c', 'd', 'e', 'f', 'g'];
    case 'mux_2to1':
    case 'mux_4to1':
    case 'mux_8to1':
      return ['Y', 'Ybar'];
    case 'demux_1to2':
      return ['Y0', 'Y1'];
    case 'demux_1to4':
      return ['Y0', 'Y1', 'Y2', 'Y3'];
    case 'encoder_4to2':
      return ['Y0', 'Y1', 'V'];
    case 'encoder_8to3':
      return ['Y0', 'Y1', 'Y2', 'V'];
    case 'clock_source':
    case 'digital_input':
      return ['out'];
    case 'dac':
      return ['out'];
    case 'adc':
      return ['d0', 'd1', 'd2', 'd3', 'd4', 'd5', 'd6', 'd7', 'd8', 'd9', 'd10', 'd11', 'd12', 'd13', 'd14', 'd15'];
    case 'digital_output':
    default:
      return [];
  }
}
