// ============================================================
// VirtualLab-HIL — Custom Component (Black Box IC) Service
// ============================================================

import type {
  CustomComponentDefinition,
  CustomComponentIconId,
  CustomComponentPin,
  ComponentInstance,
  PinKind,
} from '@/types/circuit';
import type { Node, Edge } from '@xyflow/react';

export interface IconPreset {
  id: CustomComponentIconId;
  label: string;
  description: string;
}

export const ICON_PRESETS: IconPreset[] = [
  { id: 'ic_chip', label: 'IC Chip', description: 'Dual in-line integrated circuit chip package' },
  { id: 'black_box', label: 'Black Box', description: 'Generic modular black-box functional block' },
  { id: 'opamp_sym', label: 'Op-Amp', description: 'Operational amplifier / analog active module' },
  { id: 'amplifier', label: 'Gain Amp', description: 'Signal pre-amp or power amplifier stage' },
  { id: 'filter', label: 'Filter', description: 'Active or passive analog frequency filter block' },
  { id: 'logic_block', label: 'Digital Logic', description: 'Digital logic combinational or sequential block' },
  { id: 'mcu', label: 'MCU Core', description: 'Microcontroller or DSP processing unit' },
  { id: 'power_module', label: 'Power Module', description: 'DC-DC regulator or power distribution module' },
];

export const COLOR_PRESETS = [
  { id: 'cyan', label: 'Cyan', border: 'border-cyan-500', bg: 'bg-cyan-950/40', text: 'text-cyan-400', accent: '#06b6d4' },
  { id: 'emerald', label: 'Emerald', border: 'border-emerald-500', bg: 'bg-emerald-950/40', text: 'text-emerald-400', accent: '#10b981' },
  { id: 'amber', label: 'Amber', border: 'border-amber-500', bg: 'bg-amber-950/40', text: 'text-amber-400', accent: '#f59e0b' },
  { id: 'purple', label: 'Purple', border: 'border-purple-500', bg: 'bg-purple-950/40', text: 'text-purple-400', accent: '#a855f7' },
  { id: 'blue', label: 'Blue', border: 'border-blue-500', bg: 'bg-blue-950/40', text: 'text-blue-400', accent: '#3b82f6' },
  { id: 'rose', label: 'Rose', border: 'border-rose-500', bg: 'bg-rose-950/40', text: 'text-rose-400', accent: '#f43f5e' },
];

/**
 * Scans candidate pins from the canvas components to suggest exposed I/O pins
 */
export function extractCandidatePins(
  components: Record<string, ComponentInstance>,
  getComponentPinsFn: (kind: any, params?: any) => { id: string; label: string; kind: PinKind }[]
): { componentId: string; pinId: string; label: string; kind: PinKind; compName: string }[] {
  const result: { componentId: string; pinId: string; label: string; kind: PinKind; compName: string }[] = [];

  for (const [compId, comp] of Object.entries(components)) {
    const pins = getComponentPinsFn(comp.kind, comp.params);
    for (const pin of pins) {
      result.push({
        componentId: compId,
        pinId: pin.id,
        label: `${comp.label || compId} [${pin.label}]`,
        kind: pin.kind,
        compName: comp.label || comp.kind,
      });
    }
  }

  return result;
}

/**
 * Download a custom component as a JSON file
 */
export function downloadCustomComponentJson(def: CustomComponentDefinition) {
  const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(def, null, 2));
  const downloadAnchor = document.createElement('a');
  downloadAnchor.setAttribute("href", dataStr);
  downloadAnchor.setAttribute("download", `${def.name.toLowerCase().replace(/[^a-z0-9]/g, '_')}_component.json`);
  document.body.appendChild(downloadAnchor);
  downloadAnchor.click();
  downloadAnchor.remove();
}

/**
 * Validates an imported JSON object as a CustomComponentDefinition
 */
export function validateCustomComponentJson(jsonStr: string): { valid: boolean; data?: CustomComponentDefinition; error?: string } {
  try {
    const parsed = JSON.parse(jsonStr);
    if (!parsed || typeof parsed !== 'object') {
      return { valid: false, error: 'File is not a valid JSON object' };
    }
    if (!parsed.name || typeof parsed.name !== 'string') {
      return { valid: false, error: 'Missing or invalid "name" field' };
    }
    if (!Array.isArray(parsed.pins)) {
      return { valid: false, error: 'Missing or invalid "pins" array' };
    }
    return { valid: true, data: parsed as CustomComponentDefinition };
  } catch (e: any) {
    return { valid: false, error: e?.message || 'JSON parse error' };
  }
}
