// ============================================================
// VirtualLab-HIL — Gemini AI Circuit Service
// Handles communication with Python backend failover pool + browser fallback
// ============================================================

import type { AICircuitSpec } from './circuitLayoutCompiler';

export interface KeyStatusInfo {
  total_keys: number;
  keys: Array<{
    index: number;
    masked: string;
    status: 'ready' | 'cooling_down';
    cooldown_remaining_sec: number;
  }>;
  has_keys: boolean;
}

export interface AIGenerationResponse {
  success: boolean;
  circuit: AICircuitSpec;
  model_used: string;
  key_index_used?: number;
  total_attempts?: number;
  failover_occurred?: boolean;
  source: 'backend' | 'browser_direct';
}

const LOCAL_STORAGE_KEY_POOL = 'virtuallab_gemini_key_pool';
const DEFAULT_RENDER_HTTP = 'https://virtuallabs-hil.onrender.com';

export function getBackendHttpUrl(): string {
  try {
    const savedWs = localStorage.getItem('virtuallab_hil_server');
    if (savedWs) {
      return savedWs.replace(/^wss:\/\//i, 'https://').replace(/^ws:\/\//i, 'http://').replace(/\/ws\/ui\/?$/i, '');
    }
  } catch {}
  return DEFAULT_RENDER_HTTP;
}

export function getLocalStoredKeys(): string[] {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY_POOL);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [parsed];
  } catch (e) {
    return [];
  }
}

export function saveLocalStoredKeys(keys: string[]) {
  try {
    const clean = keys.map((k) => k.trim()).filter((k) => k.length > 0);
    localStorage.setItem(LOCAL_STORAGE_KEY_POOL, JSON.stringify(clean));
  } catch (e) {
    console.error('Failed to save keys to localStorage:', e);
  }
}

export async function fetchBackendKeyStatus(): Promise<KeyStatusInfo | null> {
  try {
    const res = await fetch(`${getBackendHttpUrl()}/api/ai/keys-status`, { method: 'GET' });
    if (!res.ok) return null;
    return await res.json();
  } catch (e) {
    return null; // Backend not running
  }
}

export async function saveKeysToBackend(keys: string[]): Promise<boolean> {
  try {
    const res = await fetch(`${getBackendHttpUrl()}/api/ai/save-keys`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ keys }),
    });
    return res.ok;
  } catch (e) {
    return false;
  }
}

/**
 * Generate circuit using Python backend failover pool.
 * If backend is unavailable, gracefully falls back to browser direct call.
 */
export async function requestAICircuitGeneration(
  prompt: string,
  model: string = 'gemini-3.6-flash',
  clientKeys: string[] = [],
  currentCircuitContext?: {
    components: Array<{ id: string; kind: string; label?: string; params?: Record<string, any> }>;
    connections: Array<{ from: string; to: string }>;
  },
): Promise<AIGenerationResponse> {
  const localKeys = clientKeys.length > 0 ? clientKeys : getLocalStoredKeys();

  let finalPrompt = prompt;
  if (currentCircuitContext && currentCircuitContext.components.length > 0) {
    finalPrompt = `EXISTING CIRCUIT CONTEXT TO MODIFY:\nComponents: ${JSON.stringify(currentCircuitContext.components, null, 2)}\nConnections: ${JSON.stringify(currentCircuitContext.connections, null, 2)}\n\nUSER MODIFICATION REQUEST:\n${prompt}\n\nMODIFICATION INSTRUCTIONS:\n- Apply the requested modifications (add, delete, or modify components and reconnect wires).\n- Ensure the modified circuit is a complete, closed-loop, working schematic.\n- Return the complete updated circuit JSON.`;
  }

  // 1. Try Python Backend First (Secure on device + automatic failover)
  try {
    const res = await fetch(`${getBackendHttpUrl()}/api/ai/generate-circuit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        prompt: finalPrompt,
        model,
        client_keys: localKeys.length > 0 ? localKeys : undefined,
      }),
    });

    if (res.ok) {
      const data = await res.json();
      return {
        ...data,
        source: 'backend',
      };
    } else {
      const errJson = await res.json().catch(() => null);
      const detail = errJson?.detail || res.statusText;
      console.warn(`[GeminiService] Backend error: ${detail}. Trying direct browser fallback...`);
    }
  } catch (e) {
    console.info('[GeminiService] Backend unreachable on port 8000. Using direct browser Gemini API...');
  }

  // 2. Browser Direct Fallback (Rotating local keys and fallback models)
  if (localKeys.length === 0) {
    throw new Error(
      'No Gemini API key provided. Please configure an API key in the AI Circuit dialog or start the Python backend with GEMINI_API_KEYS.'
    );
  }

  const fallbackModels = [model, 'gemini-3.6-flash', 'gemini-1.5-flash', 'gemini-2.5-flash', 'gemini-1.5-pro'].filter(
    (v, i, a) => a.indexOf(v) === i
  );

  let lastErr: Error | null = null;
  let attempts = 0;

  for (const currModel of fallbackModels) {
    for (let idx = 0; idx < localKeys.length; idx++) {
      const apiKey = localKeys[idx];
      attempts++;
      try {
        const circuit = await callGeminiBrowserDirect(apiKey, finalPrompt, currModel);
        return {
          success: true,
          circuit,
          model_used: currModel,
          key_index_used: idx,
          total_attempts: attempts,
          failover_occurred: attempts > 1,
          source: 'browser_direct',
        };
      } catch (err: any) {
        lastErr = err;
        console.warn(`[GeminiService] Key #${idx} on ${currModel} failed: ${err.message}.`);
        if (err.message?.includes('404')) {
          break; // Try next fallback model
        }
      }
    }
  }

  throw new Error(`All ${attempts} Gemini API keys failed. ${lastErr?.message || ''}`);
}

/**
 * Direct browser call to Gemini REST API
 */
async function callGeminiBrowserDirect(
  apiKey: string,
  prompt: string,
  model: string = 'gemini-3.6-flash',
): Promise<AICircuitSpec> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

  const systemInstruction = `You are an expert Electronic Circuit Synthesis Engine for VirtualLab-HIL.
Generate a 100% complete, fully wired, closed-loop circuit JSON.

COMPONENTS & PIN IDENTIFIERS:
- "bjt_npn", "bjt_pnp": pins are "base", "collector", "emitter" (params: {"beta": 100})
- "mosfet_n_enh", "mosfet_p_enh", "mosfet_n_dep", "mosfet_p_dep": pins are "gate", "drain", "source"
- "resistor", "capacitor", "inductor", "diode", "zener", "led": pins are "p" (pin 1 / anode), "n" (pin 2 / cathode)
- "transformer": pins are "p1", "p2" (primary), "s1", "s2" (secondary) (params: {"turnsRatio": 1.0, "primaryInductance": 0.01})
- "transformer_ct": pins are "p1", "p2" (primary), "s1", "ct", "s2" (center-tapped secondary) (params: {"turnsRatio1": 1.0, "turnsRatio2": 1.0})
- "potentiometer": pins are "p", "n", "wiper" (params: {"resistance": 10000, "wiper": 0.5})
- "switch", "pushbutton": pins are "p", "n"
- "opamp": pins are "inp" (non-inverting), "inn" (inverting), "out", "vcc", "vee"
- "ic555": pins are "gnd", "trig", "out", "rst", "ctrl", "thres", "disch", "vcc"
- "dc_voltage": pins are "p" (V+), "n" (GND) (params: {"voltage": 5})
- "ac_voltage": pins are "p" (SIG), "n" (GND) (params: {"voltage": 5, "frequency": 10})
- "signal_generator": pins are "out", "gnd" (params: {"waveform": "sine", "frequency": 10, "amplitude": 5})
- "ground": pins are "p" (GND reference 0V)
- "oscilloscope": pins are "p" (PROBE), "n" (GND)
- "voltmeter", "ammeter", "multimeter": pins are "p", "n"
- "logic_analyzer": pins are "ch1", "ch2", "ch3", "ch4"
- "gate_and", "gate_or", "gate_nand", "gate_nor", "gate_xor", "gate_xnor": pins are "A", "B", "out"
- "gate_not": pins are "A", "out"
- "clock_source": pins are "out" (CLK) (params: {"pulsePeriod": 0.01, "dutyCycle": 50})
- "digital_input": pins are "out" (params: {"logicState": 0 | 1})
- "digital_output": pins are "in"
- "ff_d": pins are "D", "CLK", "CLR", "Q", "Qbar"
- "ff_t": pins are "T", "CLK", "CLR", "Q", "Qbar"
- "ff_jk": pins are "J", "K", "CLK", "CLR", "SET", "Q", "Qbar"
- "ff_sr": pins are "S", "R", "CLK", "CLR", "SET", "Q", "Qbar"
- "latch_d": pins are "D", "EN", "Q", "Qbar"
- "latch_sr": pins are "S", "R", "Q", "Qbar"
- "counter_4bit": pins are "CLK", "CLR", "EN", "Q0", "Q1", "Q2", "Q3", "TC"
- "mux_2to1": pins are "I0", "I1", "EN", "S", "Y", "Ybar"
- "mux_4to1": pins are "I0", "I1", "I2", "I3", "EN", "S0", "S1", "Y", "Ybar"
- "mux_8to1": pins are "I0".."I7", "EN", "S0".."S2", "Y", "Ybar"
- "demux_1to2": pins are "IN", "EN", "S", "Y0", "Y1"
- "demux_1to4": pins are "IN", "EN", "S0", "S1", "Y0".."Y3"
- "encoder_4to2": pins are "D0".."D3", "EN", "Y0", "Y1", "V"
- "encoder_8to3": pins are "D0".."D7", "EN", "Y0".."Y2", "V"
- "decoder_2to4": pins are "A0", "A1", "EN", "Y0".."Y3"
- "decoder_3to8": pins are "A0".."A2", "EN", "Y0".."Y7"
- "decoder_bcd_to_7seg": pins are "A", "B", "C", "D", "a", "b", "c", "d", "e", "f", "g"

RULES:
1. ALWAYS provide a complete, working closed loop. Every component pin involved in the circuit must have explicit connections.
2. For analog circuits, ALWAYS connect reference points (power supply negative, AC source ground, oscilloscope ground, bias pull-downs, emitter/source resistors) to "ground:p".
3. Digital ICs and MSI blocks (MUX, DEMUX, Encoders, Decoders) support pin defaults (e.g. EN defaults to active). For unassigned control/input pins, the engine handles defaults.
4. Return ONLY pure JSON matching:
{
  "title": "Circuit Title",
  "description": "Short explanation",
  "components": [
    { "id": "id", "kind": "kind", "label": "Label", "params": { ... } }
  ],
  "connections": [
    { "from": "comp_id:pin_id", "to": "comp_id:pin_id" }
  ]
}`;

  const payload = {
    contents: [
      {
        role: 'user',
        parts: [{ text: `${systemInstruction}\n\nUSER REQUEST: ${prompt}\n\nPlease generate the JSON now:` }],
      },
    ],
    generationConfig: {
      responseMimeType: 'application/json',
      temperature: 0.2,
    },
  };

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const errBody = await response.text();
    throw new Error(`Gemini API HTTP ${response.status}: ${errBody}`);
  }

  const result = await response.json();
  const rawText = result.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawText) throw new Error('Empty response from Gemini API.');

  let cleaned = rawText.trim();
  if (cleaned.startsWith('```json')) cleaned = cleaned.slice(7);
  if (cleaned.startsWith('```')) cleaned = cleaned.slice(3);
  if (cleaned.endsWith('```')) cleaned = cleaned.slice(0, -3);

  return JSON.parse(cleaned.trim());
}
