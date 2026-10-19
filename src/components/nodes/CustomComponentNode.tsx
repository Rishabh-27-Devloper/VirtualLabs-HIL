// ============================================================
// VirtualLab-HIL — Custom Component Node Renderer (With Rotation & Live Meters)
// ============================================================

import React, { memo, useEffect } from 'react';
import { Handle, Position, type NodeProps } from '@xyflow/react';
import { useCircuitStore } from '@/store/circuitStore';
import {
  COMPONENT_REGISTRY,
  PIN_COLOR_MAP,
  getComponentPins,
  getComponentDimensions,
  convertCustomPinsToPinDefs,
} from '@/components/canvas/componentDefs';
import type { ComponentKind, ComponentParams, PinDefinition } from '@/types/circuit';
import {
  Zap, Activity, Cpu, Sliders, ToggleLeft, ToggleRight,
  Radio, Trash2, Gauge, RotateCw, Volume2, VolumeX,
  Box, Filter, Layers,
} from 'lucide-react';
import { audioService } from '@/services/audioService';
import { logger } from '@/utils/logger';

interface NodeData {
  componentId: string;
  kind: ComponentKind;
  label: string;
  params: ComponentParams;
}

function getRotatedPin(pin: PinDefinition, rotation = 0): { x: number; y: number; pos: Position } {
  const rot = ((rotation % 360) + 360) % 360;
  let x = pin.x;
  let y = pin.y;

  if (rot === 90) {
    x = 1 - pin.y;
    y = pin.x;
  } else if (rot === 180) {
    x = 1 - pin.x;
    y = 1 - pin.y;
  } else if (rot === 270) {
    x = pin.y;
    y = 1 - pin.x;
  }

  let pos = Position.Left;
  if (x === 1) pos = Position.Right;
  else if (x === 0) pos = Position.Left;
  else if (y === 0) pos = Position.Top;
  else if (y === 1) pos = Position.Bottom;

  return { x, y, pos };
}

function formatVolts(v: number): string {
  if (!isFinite(v) || isNaN(v)) return '0.00 V';
  const abs = Math.abs(v);
  if (abs < 1e-6) return '0.00 V';
  if (abs < 1e-3) return `${(v * 1e6).toFixed(2)} µV`;
  if (abs < 1) return `${(v * 1000).toFixed(2)} mV`;
  if (abs < 1000) return `${v.toFixed(2)} V`;
  return `${(v / 1000).toFixed(2)} kV`;
}

function formatCurrent(i: number): string {
  if (!isFinite(i) || isNaN(i)) return '0.00 A';
  const abs = Math.abs(i);
  if (abs < 1e-9) return '0.00 nA';
  if (abs < 1e-6) return `${(i * 1e9).toFixed(2)} nA`;
  if (abs < 1e-3) return `${(i * 1e6).toFixed(2)} µA`;
  if (abs < 1) return `${(i * 1000).toFixed(2)} mA`;
  return `${i.toFixed(2)} A`;
}

function formatPower(p: number): string {
  if (!isFinite(p) || isNaN(p)) return '0.00 mW';
  const abs = Math.abs(p);
  if (abs < 1e-6) return `${(p * 1e6).toFixed(2)} µW`;
  if (abs < 1e-3) return `${(p * 1e3).toFixed(2)} mW`;
  if (abs < 1000) return `${p.toFixed(2)} W`;
  return `${(p / 1000).toFixed(2)} kW`;
}

function formatEnergy(j: number): string {
  if (!isFinite(j) || isNaN(j)) return '0.00 nJ';
  const abs = Math.abs(j);
  if (abs < 1e-9) return `${(j * 1e12).toFixed(2)} pJ`;
  if (abs < 1e-6) return `${(j * 1e9).toFixed(2)} nJ`;
  if (abs < 1e-3) return `${(j * 1e6).toFixed(2)} µJ`;
  if (abs < 1) return `${(j * 1e3).toFixed(2)} mJ`;
  return `${j.toFixed(2)} J`;
}

export const CustomComponentNode: React.FC<NodeProps> = memo(({ id, data, selected }) => {
  const nodeData = data as unknown as NodeData;
  const components = useCircuitStore((s) => s.components);
  const comp = components[id];
  const kind = (comp?.kind || nodeData.kind) as ComponentKind;
  const meta = COMPONENT_REGISTRY[kind] || COMPONENT_REGISTRY.resistor;
  const params: ComponentParams = {
    ...(meta.defaultParams || {}),
    ...(nodeData.params || {}),
    ...(comp?.params || {}),
  };
  const customComponents = useCircuitStore((s) => s.customComponents);
  const isCustom = kind.startsWith('custom_') || !!params.customComponentId;
  const customDef = isCustom ? customComponents.find((c) => c.id === (params.customComponentId || kind)) : null;
  const compName = customDef ? customDef.name : meta.name;
  const rotation = params.rotation ?? 0;
  const edges = useCircuitStore((s) => s.edges);
  const selectComponent = useCircuitStore((s) => s.selectComponent);
  const setShowInspector = useCircuitStore((s) => s.setShowInspector);
  const setShowOscilloscope = useCircuitStore((s) => s.setShowOscilloscope);
  const updateComponentParams = useCircuitStore((s) => s.updateComponentParams);
  const removeComponent = useCircuitStore((s) => s.removeComponent);
  const theme = useCircuitStore((s) => s.theme);
  const isDark = theme === 'dark';

  const compSimState = useCircuitStore((s) => s.simulationState.componentStates?.[id]) || comp?.simState;
  const vP = compSimState?.nodeVoltages?.['p'] ?? 0;
  const vN = compSimState?.nodeVoltages?.['n'] ?? 0;
  const vDiff = vP - vN;
  const currentA = vDiff / 1e-5; // For ammeter shunt

  const probeEdge = edges.find(e => (e.source === id && (e.sourceHandle === 'p' || !e.sourceHandle)) || (e.target === id && (e.targetHandle === 'p' || !e.targetHandle)));
  const gndEdge = edges.find(e => (e.source === id && e.sourceHandle === 'n') || (e.target === id && e.targetHandle === 'n'));
  const posComp = probeEdge ? (probeEdge.source === id ? components[probeEdge.target] : components[probeEdge.source]) : null;
  const posPin = probeEdge ? (probeEdge.source === id ? (probeEdge.targetHandle || 'p') : (probeEdge.sourceHandle || 'p')) : null;
  const refComp = gndEdge ? (gndEdge.source === id ? components[gndEdge.target] : components[gndEdge.source]) : null;
  const refPin = gndEdge ? (gndEdge.source === id ? (gndEdge.targetHandle || 'n') : (gndEdge.sourceHandle || 'n')) : null;

  const isRunning = useCircuitStore((s) => s.simulationState.status === 'running');

  // Web Audio speaker synthesis hook
  // Finds the connected AC/signal source and reads its frequency + amplitude directly.
  useEffect(() => {
    if (kind !== 'speaker') return;
    if (!isRunning) {
      audioService.silenceSpeaker(id);
      return;
    }

    // Look for a source component connected to the speaker's 'p' pin
    const connectedSourceEdge = edges.find(e =>
      (e.target === id && (e.targetHandle === 'p' || !e.targetHandle)) ||
      (e.source === id && (e.sourceHandle === 'p' || !e.sourceHandle))
    );
    const sourceId = connectedSourceEdge
      ? (connectedSourceEdge.target === id ? connectedSourceEdge.source : connectedSourceEdge.target)
      : null;
    const sourceComp = sourceId ? components[sourceId] : null;

    let frequency = 0;
    let amplitude = 0;

    if (sourceComp) {
      const sk = sourceComp.kind;
      if (sk === 'ac_voltage' || sk === 'signal_generator') {
        frequency = sourceComp.params.frequency ?? 10;
        amplitude = sourceComp.params.amplitude ?? (sourceComp.params.voltage ?? 5);
      } else if (sk === 'dc_voltage') {
        // DC drives a speaker with a click (DC offset), not really useful but allow it
        frequency = 0;
        amplitude = Math.abs(sourceComp.params.voltage ?? 0);
      }
    }

    // Unlock audio context on simulation start (simulation start = user gesture was pressed)
    audioService.unlockContext();

    if (frequency >= 20 && frequency <= 20000 && amplitude > 0.01) {
      audioService.playTone(
        id,
        frequency,
        amplitude,
        params.speakerVolume ?? 50,
        params.speakerMuted ?? false
      );
    } else {
      audioService.silenceSpeaker(id);
    }

    return () => {
      audioService.removeSpeaker(id);
    };
  }, [id, kind, isRunning, edges, components, params.speakerVolume, params.speakerMuted]);


  // Keyboard shortcut 'R' to rotate when component is selected
  useEffect(() => {
    if (!selected) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (['INPUT', 'SELECT', 'TEXTAREA'].includes((e.target as HTMLElement)?.tagName)) return;
      if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        const nextRot = (rotation + 90) % 360;
        updateComponentParams(id, { rotation: nextRot });
        logger.info('canvas', `Rotated component "${meta.name}" to ${nextRot}°`);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selected, rotation, id, meta.name, updateComponentParams]);

  const handleRotate = (e: React.MouseEvent) => {
    e.stopPropagation();
    const nextRot = (rotation + 90) % 360;
    updateComponentParams(id, { rotation: nextRot });
    logger.info('canvas', `Rotated component "${meta.name}" to ${nextRot}°`);
  };

  const formatVal = (val?: number, unit = '') => {
    if (val === undefined) return '';
    const abs = Math.abs(val);
    if (abs >= 1e6) return `${(val / 1e6).toFixed(2)}M${unit}`;
    if (abs >= 1e3) return `${(val / 1e3).toFixed(2)}k${unit}`;
    if (abs < 1e-9) return `${(val * 1e12).toFixed(2)}p${unit}`;
    if (abs < 1e-6) return `${(val * 1e9).toFixed(2)}n${unit}`;
    if (abs < 1e-3) return `${(val * 1e6).toFixed(2)}µ${unit}`;
    if (abs < 1) return `${(val * 1e3).toFixed(2)}m${unit}`;
    return `${val.toFixed(2)}${unit}`;
  };

  const renderSymbol = () => {
    return (
      <div
        style={{ transform: `rotate(${rotation}deg)` }}
        className="transition-transform duration-200 flex items-center justify-center"
      >
        {kind === 'resistor' && (
          <svg className={`w-16 h-8 stroke-2 fill-none ${isDark ? 'stroke-cyan-400' : 'stroke-cyan-700'}`} viewBox="0 0 80 30">
            <path d="M 0 15 L 15 15 L 20 5 L 30 25 L 40 5 L 50 25 L 60 5 L 65 15 L 80 15" />
          </svg>
        )}
        {kind === 'capacitor' && (
          <svg className={`w-16 h-8 stroke-2 fill-none ${isDark ? 'stroke-cyan-400' : 'stroke-cyan-700'}`} viewBox="0 0 80 30">
            <path d="M 0 15 L 35 15 M 35 3 L 35 27 M 45 3 L 45 27 M 45 15 L 80 15" />
          </svg>
        )}
        {kind === 'inductor' && (
          <svg className={`w-16 h-8 stroke-2 fill-none ${isDark ? 'stroke-cyan-400' : 'stroke-cyan-700'}`} viewBox="0 0 80 30">
            <path d="M 0 15 L 15 15 C 15 5, 25 5, 25 15 C 25 5, 35 5, 35 15 C 35 5, 45 5, 45 15 C 45 5, 55 5, 55 15 C 55 5, 65 5, 65 15 L 80 15" />
          </svg>
        )}
        {kind === 'transformer' && (
          <svg className={`w-20 h-14 stroke-2 fill-none ${isDark ? 'stroke-cyan-400' : 'stroke-cyan-700'}`} viewBox="0 0 100 70">
            {/* Primary Coil (Left side) */}
            <path d="M 0 18 L 25 18 C 35 18, 35 28, 25 28 C 35 28, 35 38, 25 38 C 35 38, 35 48, 25 48 L 0 48" />
            {/* Iron Core Dual Parallel Bars */}
            <line x1="45" y1="12" x2="45" y2="54" className={`${isDark ? 'stroke-slate-500' : 'stroke-slate-400'} stroke-[1.8]`} />
            <line x1="55" y1="12" x2="55" y2="54" className={`${isDark ? 'stroke-slate-500' : 'stroke-slate-400'} stroke-[1.8]`} />
            {/* Secondary Coil (Right side) */}
            <path d="M 100 18 L 75 18 C 65 18, 65 28, 75 28 C 65 28, 65 38, 75 38 C 65 38, 65 48, 75 48 L 100 48" />
            {/* Polarity Dots */}
            <circle cx="20" cy="14" r="2.5" className={isDark ? 'fill-cyan-400' : 'fill-cyan-700'} stroke="none" />
            <circle cx="80" cy="14" r="2.5" className={isDark ? 'fill-cyan-400' : 'fill-cyan-700'} stroke="none" />
          </svg>
        )}
        {kind === 'transformer_ct' && (
          <svg className={`w-22 h-16 stroke-2 fill-none ${isDark ? 'stroke-cyan-400' : 'stroke-cyan-700'}`} viewBox="0 0 110 80">
            {/* Primary Coil (Left side) */}
            <path d="M 0 20 L 25 20 C 35 20, 35 30, 25 30 C 35 30, 35 40, 25 40 C 35 40, 35 50, 25 50 C 35 50, 35 60, 25 60 L 0 60" />
            {/* Iron Core Dual Parallel Bars */}
            <line x1="48" y1="10" x2="48" y2="70" className={`${isDark ? 'stroke-slate-500' : 'stroke-slate-400'} stroke-[1.8]`} />
            <line x1="58" y1="10" x2="58" y2="70" className={`${isDark ? 'stroke-slate-500' : 'stroke-slate-400'} stroke-[1.8]`} />
            {/* Secondary Coil Upper & Lower with Center Tap */}
            <path d="M 110 16 L 82 16 C 72 16, 72 28, 82 28 C 72 28, 72 40, 82 40" />
            <line x1="82" y1="40" x2="110" y2="40" />
            <path d="M 82 40 C 72 40, 72 52, 82 52 C 72 52, 72 64, 82 64 L 110 64" />
            {/* Polarity Dots */}
            <circle cx="20" cy="14" r="2.5" className={isDark ? 'fill-cyan-400' : 'fill-cyan-700'} stroke="none" />
            <circle cx="88" cy="10" r="2.5" className={isDark ? 'fill-cyan-400' : 'fill-cyan-700'} stroke="none" />
          </svg>
        )}
        {kind === 'ground' && (
          <svg className={`w-10 h-8 stroke-2 fill-none ${isDark ? 'stroke-slate-400' : 'stroke-slate-700'}`} viewBox="0 0 40 30">
            <path d="M 20 0 L 20 12 M 5 12 L 35 12 M 10 18 L 30 18 M 15 24 L 25 24" />
          </svg>
        )}
        {kind === 'current_source' && (
          <svg className={`w-14 h-12 stroke-2 fill-none ${isDark ? 'stroke-amber-400' : 'stroke-amber-600'}`} viewBox="0 0 50 50">
            <circle cx="25" cy="25" r="18" className={isDark ? 'stroke-amber-400' : 'stroke-amber-600'} />
            <line x1="25" y1="35" x2="25" y2="15" className={isDark ? 'stroke-amber-300 stroke-2' : 'stroke-amber-700 stroke-2'} />
            <polygon points="25,12 21,18 29,18" className={isDark ? 'fill-amber-300 stroke-none' : 'fill-amber-700 stroke-none'} />
          </svg>
        )}
        {kind === 'dc_voltage' && (
          <svg className={`w-14 h-12 stroke-2 fill-none ${isDark ? 'stroke-yellow-400' : 'stroke-amber-600'}`} viewBox="0 0 50 50">
            <circle cx="25" cy="25" r="18" className={isDark ? 'stroke-yellow-400' : 'stroke-amber-600'} />
            <text x="25" y="21" textAnchor="middle" className={`${isDark ? 'fill-yellow-400' : 'fill-amber-700'} text-[12px] font-bold font-mono stroke-none`}>+</text>
            <text x="25" y="36" textAnchor="middle" className={`${isDark ? 'fill-yellow-400' : 'fill-amber-700'} text-[14px] font-bold font-mono stroke-none`}>-</text>
          </svg>
        )}
        {(kind === 'ac_voltage' || kind === 'signal_generator') && (
          <svg className={`w-14 h-12 stroke-2 fill-none ${isDark ? 'stroke-purple-400' : 'stroke-purple-600'}`} viewBox="0 0 50 50">
            <circle cx="25" cy="25" r="18" className={isDark ? 'stroke-purple-400' : 'stroke-purple-600'} />
            <path d="M 14 25 Q 19 14 25 25 T 36 25" className={isDark ? 'stroke-purple-300 stroke-2' : 'stroke-purple-700 stroke-2'} />
          </svg>
        )}
        {kind === 'opamp' && (
          <svg className={`w-20 h-14 stroke-2 fill-none ${isDark ? 'stroke-cyan-400 fill-cyan-950/30' : 'stroke-cyan-700 fill-cyan-50/80'}`} viewBox="0 0 100 70">
            <polygon points="20,10 20,60 80,35" className={isDark ? 'stroke-cyan-400 fill-cyan-950/30' : 'stroke-cyan-700 fill-cyan-100/50'} />
            <line x1="0" y1="22" x2="20" y2="22" />
            <line x1="0" y1="48" x2="20" y2="48" />
            <text x="24" y="27" className={`${isDark ? 'fill-cyan-400' : 'fill-cyan-800'} text-[12px] font-bold font-mono stroke-none`}>+</text>
            <text x="25" y="52" className={`${isDark ? 'fill-cyan-400' : 'fill-cyan-800'} text-[14px] font-bold font-mono stroke-none`}>-</text>
            <line x1="80" y1="35" x2="100" y2="35" />
            <line x1="50" y1="0" x2="50" y2="23" className="stroke-slate-500 stroke-1 stroke-dasharray-[2,2]" />
            <line x1="50" y1="47" x2="50" y2="70" className="stroke-slate-500 stroke-1 stroke-dasharray-[2,2]" />
          </svg>
        )}
        {kind === 'ic555' && (
          <div className={`w-24 h-14 rounded-lg border-2 p-1 flex flex-col items-center justify-between shadow-inner ${
            isDark ? 'bg-slate-950 border-amber-500/80' : 'bg-slate-900 border-amber-500 text-white'
          }`}>
            <div className="w-3 h-1 rounded-full bg-slate-700 mx-auto" />
            <div className="text-[10px] font-mono font-black text-amber-400 tracking-wider">NE555</div>
            <div className="text-[8px] font-mono text-slate-300">TIMER IC</div>
          </div>
        )}
        {(kind === 'diode' || kind === 'zener') && (
          <svg className={`w-16 h-8 stroke-2 fill-none ${isDark ? 'stroke-amber-400 fill-amber-950/30' : 'stroke-amber-600 fill-amber-100/60'}`} viewBox="0 0 80 30">
            <path d="M 0 15 L 30 15 M 30 5 L 30 25 L 50 15 Z M 50 5 L 50 25 M 50 15 L 80 15" />
            {kind === 'zener' && <path d="M 45 5 L 50 5 M 50 25 L 55 25" />}
          </svg>
        )}
        {/* NPN BJT (Outward emitter arrow) */}
        {kind === 'bjt_npn' && (
          <svg className={`w-14 h-12 stroke-2 fill-none ${isDark ? 'stroke-purple-400' : 'stroke-purple-700'}`} viewBox="0 0 60 50">
            <circle cx="30" cy="25" r="22" className={isDark ? 'stroke-purple-500/40' : 'stroke-purple-300'} />
            <path d="M 10 25 L 25 25 M 25 10 L 25 40 M 25 18 L 45 8 M 25 32 L 45 42" />
            <polygon points="45,42 37,39 42,46" className={isDark ? 'fill-purple-400 stroke-none' : 'fill-purple-700 stroke-none'} />
          </svg>
        )}

        {/* PNP BJT (Inward emitter arrow pointing to Base) */}
        {kind === 'bjt_pnp' && (
          <svg className={`w-14 h-12 stroke-2 fill-none ${isDark ? 'stroke-purple-400' : 'stroke-purple-700'}`} viewBox="0 0 60 50">
            <circle cx="30" cy="25" r="22" className={isDark ? 'stroke-purple-500/40' : 'stroke-purple-300'} />
            <path d="M 10 25 L 25 25 M 25 10 L 25 40 M 25 18 L 45 8 M 25 32 L 45 42" />
            <polygon points="26,18 34,14 31,23" className={isDark ? 'fill-purple-400 stroke-none' : 'fill-purple-700 stroke-none'} />
          </svg>
        )}

        {/* N-Channel Enhancement MOSFET (3 broken channel segments + Inward arrow) */}
        {kind === 'mosfet_n_enh' && (
          <svg className={`w-14 h-12 stroke-2 fill-none ${isDark ? 'stroke-indigo-400' : 'stroke-indigo-700'}`} viewBox="0 0 60 50">
            <circle cx="30" cy="25" r="22" className={isDark ? 'stroke-indigo-500/30' : 'stroke-indigo-300'} />
            {/* Gate */}
            <line x1="8" y1="25" x2="20" y2="25" />
            <line x1="20" y1="12" x2="20" y2="38" />
            {/* 3 Broken Channel Segments */}
            <line x1="26" y1="10" x2="26" y2="18" />
            <line x1="26" y1="21" x2="26" y2="29" />
            <line x1="26" y1="32" x2="26" y2="40" />
            {/* Drain & Source leads */}
            <path d="M 26 14 L 46 14 L 46 8 M 26 36 L 46 36 L 46 42 M 26 25 L 46 25 L 46 36" />
            {/* Inward Arrow */}
            <polygon points="26,25 34,21 34,29" className={isDark ? 'fill-indigo-400 stroke-none' : 'fill-indigo-700 stroke-none'} />
          </svg>
        )}

        {/* P-Channel Enhancement MOSFET (3 broken channel segments + Outward arrow) */}
        {kind === 'mosfet_p_enh' && (
          <svg className={`w-14 h-12 stroke-2 fill-none ${isDark ? 'stroke-indigo-400' : 'stroke-indigo-700'}`} viewBox="0 0 60 50">
            <circle cx="30" cy="25" r="22" className={isDark ? 'stroke-indigo-500/30' : 'stroke-indigo-300'} />
            {/* Gate */}
            <line x1="8" y1="25" x2="20" y2="25" />
            <line x1="20" y1="12" x2="20" y2="38" />
            {/* 3 Broken Channel Segments */}
            <line x1="26" y1="10" x2="26" y2="18" />
            <line x1="26" y1="21" x2="26" y2="29" />
            <line x1="26" y1="32" x2="26" y2="40" />
            {/* Drain & Source leads */}
            <path d="M 26 14 L 46 14 L 46 42 M 26 36 L 46 36 L 46 8 M 26 25 L 46 25 L 46 8" />
            {/* Outward Arrow */}
            <polygon points="38,25 30,21 30,29" className={isDark ? 'fill-indigo-400 stroke-none' : 'fill-indigo-700 stroke-none'} />
          </svg>
        )}

        {/* N-Channel Depletion MOSFET (Solid continuous channel bar + Inward arrow) */}
        {kind === 'mosfet_n_dep' && (
          <svg className={`w-14 h-12 stroke-2 fill-none ${isDark ? 'stroke-teal-400' : 'stroke-teal-700'}`} viewBox="0 0 60 50">
            <circle cx="30" cy="25" r="22" className={isDark ? 'stroke-teal-500/30' : 'stroke-teal-300'} />
            {/* Gate */}
            <line x1="8" y1="25" x2="20" y2="25" />
            <line x1="20" y1="12" x2="20" y2="38" />
            {/* Solid Channel Bar */}
            <line x1="26" y1="10" x2="26" y2="40" strokeWidth="3.5" />
            {/* Drain & Source leads */}
            <path d="M 26 14 L 46 14 L 46 8 M 26 36 L 46 36 L 46 42 M 26 25 L 46 25 L 46 36" />
            {/* Inward Arrow */}
            <polygon points="26,25 34,21 34,29" className={isDark ? 'fill-teal-400 stroke-none' : 'fill-teal-700 stroke-none'} />
          </svg>
        )}

        {/* P-Channel Depletion MOSFET (Solid continuous channel bar + Outward arrow) */}
        {kind === 'mosfet_p_dep' && (
          <svg className={`w-14 h-12 stroke-2 fill-none ${isDark ? 'stroke-teal-400' : 'stroke-teal-700'}`} viewBox="0 0 60 50">
            <circle cx="30" cy="25" r="22" className={isDark ? 'stroke-teal-500/30' : 'stroke-teal-300'} />
            {/* Gate */}
            <line x1="8" y1="25" x2="20" y2="25" />
            <line x1="20" y1="12" x2="20" y2="38" />
            {/* Solid Channel Bar */}
            <line x1="26" y1="10" x2="26" y2="40" strokeWidth="3.5" />
            {/* Drain & Source leads */}
            <path d="M 26 14 L 46 14 L 46 42 M 26 36 L 46 36 L 46 8 M 26 25 L 46 25 L 46 8" />
            {/* Outward Arrow */}
            <polygon points="38,25 30,21 30,29" className={isDark ? 'fill-teal-400 stroke-none' : 'fill-teal-700 stroke-none'} />
          </svg>
        )}

        {/* Logic Analyzer Pod Symbol */}
        {kind === 'logic_analyzer' && (
          <div className="flex flex-col items-center gap-1 w-full py-0.5">
            <div className={`w-full px-2 py-1 rounded-lg border flex flex-col gap-0.5 shadow-inner ${
              isDark ? 'bg-slate-950/90 border-green-500/40 text-green-400' : 'bg-slate-900 border-green-600 text-green-300'
            }`}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1 font-mono text-[8px] font-bold">
                  <Cpu className="w-2.5 h-2.5 text-green-400" />
                  <span>LOGIC POD</span>
                </div>
                <span className="text-[7px] font-mono px-1 rounded bg-green-950 border border-green-800 text-green-400">4-CH</span>
              </div>
              <svg viewBox="0 0 80 18" className="w-full h-4">
                <path d="M 2 14 L 15 14 L 15 4 L 35 4 L 35 14 L 55 14 L 55 4 L 78 4" fill="none" stroke="#22c55e" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
          </div>
        )}
        {kind === 'clock_source' && (() => {
          const period = params.pulsePeriod ?? 0.001;
          const duty = params.dutyCycle ?? 50;
          const freq = period > 0 ? (1 / period) : 1000;
          const freqLabel = freq >= 1000 ? `${(freq/1000).toFixed(1)}kHz` : `${freq.toFixed(1)}Hz`;
          const isHigh = compSimState?.logicState?.['out'] === 1;
          return (
            <div className="flex flex-col items-center gap-0.5 w-full">
              <svg viewBox="0 0 60 26" className="w-full h-7 mt-0.5">
                <path d={`M2,20 L2,6 L15,6 L15,20 L28,20 L28,6 L41,6 L41,20 L54,20 L54,6`}
                  fill="none" stroke={isHigh ? '#c084fc' : (isDark ? '#7c3aed' : '#a78bfa')} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <div className="flex items-center gap-1 font-mono text-[8px]">
                <span className={`px-1 py-0.2 rounded font-bold transition-all duration-75 ${isHigh ? 'bg-purple-500 text-white shadow-sm ring-1 ring-purple-400' : 'bg-slate-800 text-slate-400'}`}>
                  {isHigh ? 'CLK=1' : 'CLK=0'}
                </span>
                <span className={isDark ? 'text-purple-300' : 'text-purple-700'}>{freqLabel}</span>
              </div>
            </div>
          );
        })()}
        {kind === 'digital_input' && (() => {
          const liveOut = compSimState?.logicState?.['out'];
          const logicVal = liveOut !== undefined ? liveOut : (params.logicState ?? 0);
          const isHigh = logicVal === 1;
          const isTTInput = params.isTruthTableInput;
          return (
            <div className="flex flex-col items-center gap-1 py-1">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  updateComponentParams(id, { logicState: isHigh ? 0 : 1 });
                }}
                className={`w-12 h-12 rounded-lg border-2 font-bold text-xl transition-all duration-150 shadow-md ${
                  isHigh
                    ? 'bg-emerald-500 border-emerald-300 text-white shadow-emerald-500/50 ring-2 ring-emerald-400/40'
                    : isDark ? 'bg-slate-700 border-slate-600 text-slate-400 hover:bg-slate-650' : 'bg-slate-200 border-slate-300 text-slate-500'
                }`}
              >
                {isHigh ? '1' : '0'}
              </button>
              {isTTInput && (
                <span className="text-[8px] font-mono px-1.5 py-0.5 rounded bg-blue-500/20 text-blue-400 border border-blue-500/30">
                  📊 {params.truthTableLabel || 'IN'}
                </span>
              )}
            </div>
          );
        })()}
        {kind === 'digital_output' && (() => {
          const logicState = compSimState?.logicState;
          const vIn = compSimState?.nodeVoltages?.['in'];
          const inVal =
            logicState?.['in'] !== undefined
              ? logicState['in']
              : logicState?.['display'] !== undefined
              ? logicState['display']
              : vIn !== undefined && vIn >= 2.0
              ? 1
              : vIn !== undefined && vIn <= 0.8 && vIn >= -0.5
              ? 0
              : 'Z';
          const isHigh = inVal === 1;
          const isLow = inVal === 0;
          const isX = inVal === 'X';
          const isTTOutput = params.isTruthTableOutput;
          return (
            <div className="flex flex-col items-center gap-1 py-1">
              <div className={`w-12 h-12 rounded-full border-2 flex items-center justify-center font-bold text-lg transition-all duration-100 ${
                isHigh
                  ? 'bg-emerald-500 border-emerald-300 text-white shadow-[0_0_20px_rgba(16,185,129,0.8)] ring-2 ring-emerald-400/60 scale-105'
                  : isX
                  ? 'bg-yellow-500 border-yellow-400 text-white shadow-lg shadow-yellow-500/30'
                  : isLow
                  ? isDark ? 'bg-slate-800 border-slate-700 text-slate-400' : 'bg-slate-300 border-slate-400 text-slate-600'
                  : 'border-slate-600 text-slate-500 ' + (isDark ? 'bg-slate-900' : 'bg-slate-200')
              }`}>
                {isHigh ? '1' : isLow ? '0' : isX ? 'X' : 'Z'}
              </div>
              {isTTOutput && (
                <span className="text-[8px] font-mono px-1.5 py-0.5 rounded bg-green-500/20 text-green-400 border border-green-500/30">
                  📊 {params.truthTableLabel || 'OUT'}
                </span>
              )}
            </div>
          );
        })()}

        {/* ── ADC (Analog-to-Digital Converter) ── */}
        {kind === 'adc' && (() => {
          const rawIn = compSimState?.nodeVoltages?.['in'] ?? 0;
          const vMin = params.vMin ?? 0.0;
          const vMax = params.vMax ?? 5.0;
          const bits = Math.max(1, Math.min(16, params.resolution ?? 4));
          const maxCode = (1 << bits) - 1;
          const vSpan = vMax - vMin || 1.0;
          const vClamped = Math.max(vMin, Math.min(vMax, rawIn));
          const code = Math.round(((vClamped - vMin) / vSpan) * maxCode);
          const percent = Math.max(0, Math.min(100, ((vClamped - vMin) / vSpan) * 100));

          return (
            <div className="flex flex-col gap-1.5 w-full px-2 py-1 text-center select-none font-mono">
              <div className="flex items-center justify-between text-[9px] text-slate-400 font-bold border-b border-slate-700/50 pb-1">
                <span className="text-cyan-400">ADC {bits}-BIT</span>
                <span className="text-slate-300 font-extrabold">{rawIn.toFixed(2)}V</span>
              </div>

              {/* Mini Voltage Gauge Bar */}
              <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden border border-slate-700">
                <div
                  className="h-full bg-gradient-to-r from-cyan-500 to-emerald-400 transition-all duration-100"
                  style={{ width: `${percent}%` }}
                />
              </div>

              {/* Bit Indicators (D_{N-1} ... D0) */}
              <div className="flex items-center justify-center gap-0.5 py-0.5">
                {Array.from({ length: bits }).map((_, i) => {
                  const bitIdx = bits - 1 - i;
                  const isHigh = ((code >> bitIdx) & 1) === 1;
                  return (
                    <div
                      key={bitIdx}
                      className={`w-3.5 h-4 rounded flex items-center justify-center text-[8px] font-bold transition-all ${
                        isHigh
                          ? 'bg-emerald-500 text-slate-950 shadow-[0_0_8px_rgba(16,185,129,0.7)]'
                          : isDark
                          ? 'bg-slate-800 text-slate-500 border border-slate-700'
                          : 'bg-slate-200 text-slate-400 border border-slate-300'
                      }`}
                      title={`D${bitIdx}: ${isHigh ? '1' : '0'}`}
                    >
                      {isHigh ? '1' : '0'}
                    </div>
                  );
                })}
              </div>

              <div className="flex justify-between items-center text-[8px] text-slate-400 pt-0.5">
                <span className="text-slate-500">{vMin}V</span>
                <span className="text-amber-300 font-bold">0x{code.toString(16).toUpperCase()} ({code})</span>
                <span className="text-slate-500">{vMax}V</span>
              </div>
            </div>
          );
        })()}

        {/* ── DAC (Digital-to-Analog Converter) ── */}
        {kind === 'dac' && (() => {
          const bits = Math.max(1, Math.min(16, params.resolution ?? 4));
          let code = 0;
          for (let b = 0; b < bits; b++) {
            const bitVal = compSimState?.logicState?.[`d${b}`] ?? 0;
            if (bitVal === 1) code |= (1 << b);
          }
          const vMin = params.vMin ?? 0.0;
          const vMax = params.vMax ?? 5.0;
          const maxCode = (1 << bits) - 1;
          const vOut = vMin + (code / (maxCode || 1)) * (vMax - vMin);
          const percent = Math.max(0, Math.min(100, ((vOut - vMin) / (vMax - vMin || 1)) * 100));

          return (
            <div className="flex flex-col gap-1.5 w-full px-2 py-1 text-center select-none font-mono">
              <div className="flex items-center justify-between text-[9px] text-slate-400 font-bold border-b border-slate-700/50 pb-1">
                <span className="text-purple-400">DAC {bits}-BIT</span>
                <span className="text-emerald-400 font-extrabold">{vOut.toFixed(2)}V</span>
              </div>

              {/* Bit Indicators (D_{N-1} ... D0) */}
              <div className="flex items-center justify-center gap-0.5 py-0.5">
                {Array.from({ length: bits }).map((_, i) => {
                  const bitIdx = bits - 1 - i;
                  const isHigh = ((code >> bitIdx) & 1) === 1;
                  return (
                    <div
                      key={bitIdx}
                      className={`w-3.5 h-4 rounded flex items-center justify-center text-[8px] font-bold transition-all ${
                        isHigh
                          ? 'bg-purple-500 text-white shadow-[0_0_8px_rgba(168,85,247,0.7)]'
                          : isDark
                          ? 'bg-slate-800 text-slate-500 border border-slate-700'
                          : 'bg-slate-200 text-slate-400 border border-slate-300'
                      }`}
                      title={`D${bitIdx}: ${isHigh ? '1' : '0'}`}
                    >
                      {isHigh ? '1' : '0'}
                    </div>
                  );
                })}
              </div>

              {/* Mini Voltage Gauge Bar */}
              <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden border border-slate-700">
                <div
                  className="h-full bg-gradient-to-r from-purple-500 to-emerald-400 transition-all duration-100"
                  style={{ width: `${percent}%` }}
                />
              </div>

              <div className="flex justify-between items-center text-[8px] text-slate-400 pt-0.5">
                <span className="text-slate-500">{vMin}V</span>
                <span className="text-purple-300 font-bold">0x{code.toString(16).toUpperCase()} ({code})</span>
                <span className="text-slate-500">{vMax}V</span>
              </div>
            </div>
          );
        })()}

        {/* ── HIL INGRESS (ESP32 Hardware → Canvas) ── */}
        {kind === 'hil_ingress' && (() => {
          const pinName = params.hilPin || 'A0';
          const pinType = params.hilPinType || 'adc';
          const v = compSimState?.nodeVoltages?.['out'] ?? 0;
          const logic = compSimState?.logicState?.['out'] ?? (v >= 2.5 ? 1 : 0);
          const isDigital = pinType === 'gpio_in';

          return (
            <div className="flex flex-col gap-1 w-full px-2 py-1 select-none font-mono text-center">
              <div className="flex items-center justify-between text-[9px] text-orange-400 font-bold border-b border-orange-500/20 pb-0.5">
                <span className="flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-orange-400 animate-ping" />
                  <span>RX INGRESS</span>
                </span>
                <span className="px-1 py-0.2 rounded bg-orange-500/20 text-orange-300 border border-orange-500/40 text-[8px]">
                  {pinName}
                </span>
              </div>

              <div className="flex items-center justify-center py-1">
                <div className={`px-2.5 py-1 rounded-md border font-bold text-xs shadow-inner flex items-center gap-1.5 ${
                  isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-100 border-slate-300'
                }`}>
                  <span className="text-[10px] text-slate-500">{pinType.toUpperCase()}:</span>
                  <span className={isDigital ? (logic === 1 ? 'text-emerald-400 font-extrabold' : 'text-slate-400') : 'text-cyan-400 font-extrabold'}>
                    {isDigital ? (logic === 1 ? '1 (HIGH)' : '0 (LOW)') : `${v.toFixed(2)} V`}
                  </span>
                </div>
              </div>

              <div className="text-[8px] text-slate-400 truncate">
                ESP32 → Canvas Output
              </div>
            </div>
          );
        })()}

        {/* ── HIL EGRESS (Canvas → ESP32 Hardware) ── */}
        {kind === 'hil_egress' && (() => {
          const pinName = params.hilPin || 'DAC0';
          const pinType = params.hilPinType || 'dac';
          const v = compSimState?.nodeVoltages?.['in'] ?? 0;
          const logic = compSimState?.logicState?.['in'] ?? (v >= 2.5 ? 1 : 0);
          const isDigital = pinType === 'gpio_out';
          const isPwm = pinType === 'pwm';
          const maxV = 3.3;
          const duty = Math.round(Math.max(0, Math.min(100, (v / maxV) * 100)));

          return (
            <div className="flex flex-col gap-1 w-full px-2 py-1 select-none font-mono text-center">
              <div className="flex items-center justify-between text-[9px] text-orange-400 font-bold border-b border-orange-500/20 pb-0.5">
                <span className="flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
                  <span>TX EGRESS</span>
                </span>
                <span className="px-1 py-0.2 rounded bg-orange-500/20 text-orange-300 border border-orange-500/40 text-[8px]">
                  {pinName}
                </span>
              </div>

              <div className="flex items-center justify-center py-1">
                <div className={`px-2.5 py-1 rounded-md border font-bold text-xs shadow-inner flex items-center gap-1.5 ${
                  isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-100 border-slate-300'
                }`}>
                  <span className="text-[10px] text-slate-500">{pinType.toUpperCase()}:</span>
                  <span className={
                    isDigital
                      ? (logic === 1 ? 'text-emerald-400 font-extrabold' : 'text-slate-400')
                      : isPwm
                      ? 'text-amber-400 font-extrabold'
                      : 'text-orange-400 font-extrabold'
                  }>
                    {isDigital
                      ? (logic === 1 ? '1 (HIGH)' : '0 (LOW)')
                      : isPwm
                      ? `${duty}% (${v.toFixed(1)}V)`
                      : `${Math.min(3.3, Math.max(0, v)).toFixed(2)} V`}
                  </span>
                </div>
              </div>

              <div className="text-[8px] text-slate-400 truncate">
                Canvas → ESP32 Pin
              </div>
            </div>
          );
        })()}
        {/* ── DIGITAL LOGIC GATES (Dynamic N-Input Lead Rendering) ── */}
        {kind === 'gate_and' && (
          <svg className={`w-16 h-10 stroke-2 fill-none ${isDark ? 'stroke-emerald-400 fill-emerald-950/20' : 'stroke-emerald-700 fill-emerald-50'}`} viewBox="0 0 80 40">
            {compPins.filter(p => p.kind === 'digital_in').map((p, idx, arr) => {
              const y = arr.length === 1 ? 20 : 8 + (idx * 24) / (arr.length - 1);
              return <line key={p.id} x1="0" y1={y} x2="20" y2={y} />;
            })}
            <path d="M 20 5 L 42 5 C 56 5, 56 35, 42 35 L 20 35 Z" />
            <line x1="56" y1="20" x2="80" y2="20" />
          </svg>
        )}
        {kind === 'gate_or' && (
          <svg className={`w-16 h-10 stroke-2 fill-none ${isDark ? 'stroke-blue-400 fill-blue-950/20' : 'stroke-blue-700 fill-blue-50'}`} viewBox="0 0 80 40">
            {compPins.filter(p => p.kind === 'digital_in').map((p, idx, arr) => {
              const y = arr.length === 1 ? 20 : 8 + (idx * 24) / (arr.length - 1);
              return <line key={p.id} x1="0" y1={y} x2="22" y2={y} />;
            })}
            <path d="M 18 5 C 28 15, 28 25, 18 35 C 35 35, 52 28, 58 20 C 52 12, 35 5, 18 5 Z" />
            <line x1="58" y1="20" x2="80" y2="20" />
          </svg>
        )}
        {kind === 'gate_not' && (
          <div className="flex flex-col items-center">
            <svg className={`w-16 h-10 stroke-2 fill-none ${isDark ? 'stroke-purple-400 fill-purple-950/20' : 'stroke-purple-700 fill-purple-50'}`} viewBox="0 0 80 40">
              <line x1="0" y1="20" x2="25" y2="20" />
              <polygon points="25,8 25,32 50,20" />
              <circle cx="54" cy="20" r="4" />
              <line x1="58" y1="20" x2="80" y2="20" />
            </svg>
            {params.propagationDelay !== undefined && params.propagationDelay > 0 && (
              <span className="text-[8px] font-mono font-semibold text-purple-400/90 -mt-1 select-none">
                {params.propagationDelay >= 1
                  ? `${params.propagationDelay}s`
                  : params.propagationDelay >= 0.001
                  ? `${params.propagationDelay * 1000}ms`
                  : `${(params.propagationDelay * 1e6).toFixed(0)}µs`}
              </span>
            )}
          </div>
        )}
        {kind === 'gate_nand' && (
          <svg className={`w-16 h-10 stroke-2 fill-none ${isDark ? 'stroke-rose-400 fill-rose-950/20' : 'stroke-rose-700 fill-rose-50'}`} viewBox="0 0 80 40">
            {compPins.filter(p => p.kind === 'digital_in').map((p, idx, arr) => {
              const y = arr.length === 1 ? 20 : 8 + (idx * 24) / (arr.length - 1);
              return <line key={p.id} x1="0" y1={y} x2="18" y2={y} />;
            })}
            <path d="M 18 5 L 38 5 C 50 5, 50 35, 38 35 L 18 35 Z" />
            <circle cx="54" cy="20" r="4" />
            <line x1="58" y1="20" x2="80" y2="20" />
          </svg>
        )}
        {kind === 'gate_nor' && (
          <svg className={`w-16 h-10 stroke-2 fill-none ${isDark ? 'stroke-indigo-400 fill-indigo-950/20' : 'stroke-indigo-700 fill-indigo-50'}`} viewBox="0 0 80 40">
            {compPins.filter(p => p.kind === 'digital_in').map((p, idx, arr) => {
              const y = arr.length === 1 ? 20 : 8 + (idx * 24) / (arr.length - 1);
              return <line key={p.id} x1="0" y1={y} x2="20" y2={y} />;
            })}
            <path d="M 16 5 C 26 15, 26 25, 16 35 C 33 35, 48 28, 52 20 C 48 12, 33 5, 16 5 Z" />
            <circle cx="56" cy="20" r="4" />
            <line x1="60" y1="20" x2="80" y2="20" />
          </svg>
        )}
        {kind === 'gate_xor' && (
          <svg className={`w-16 h-10 stroke-2 fill-none ${isDark ? 'stroke-cyan-400 fill-cyan-950/20' : 'stroke-cyan-700 fill-cyan-50'}`} viewBox="0 0 80 40">
            {compPins.filter(p => p.kind === 'digital_in').map((p, idx, arr) => {
              const y = arr.length === 1 ? 20 : 8 + (idx * 24) / (arr.length - 1);
              return <line key={p.id} x1="0" y1={y} x2="18" y2={y} />;
            })}
            <path d="M 14 5 C 24 15, 24 25, 14 35" />
            <path d="M 20 5 C 30 15, 30 25, 20 35 C 37 35, 54 28, 60 20 C 54 12, 37 5, 20 5 Z" />
            <line x1="60" y1="20" x2="80" y2="20" />
          </svg>
        )}
        {kind === 'gate_xnor' && (
          <svg className={`w-16 h-10 stroke-2 fill-none ${isDark ? 'stroke-teal-400 fill-teal-950/20' : 'stroke-teal-700 fill-teal-50'}`} viewBox="0 0 80 40">
            {compPins.filter(p => p.kind === 'digital_in').map((p, idx, arr) => {
              const y = arr.length === 1 ? 20 : 8 + (idx * 24) / (arr.length - 1);
              return <line key={p.id} x1="0" y1={y} x2="16" y2={y} />;
            })}
            <path d="M 12 5 C 22 15, 22 25, 12 35" />
            <path d="M 18 5 C 28 15, 28 25, 18 35 C 35 35, 48 28, 54 20 C 48 12, 35 5, 18 5 Z" />
            <circle cx="58" cy="20" r="4" />
            <line x1="62" y1="20" x2="80" y2="20" />
          </svg>
        )}
        {(kind === 'latch_sr' || kind === 'latch_d' || kind === 'latch_jk') && (() => {
          const qVal = compSimState?.logicState?.['Q'] ?? 0;
          const qBarVal = compSimState?.logicState?.['Qbar'] ?? (qVal === 1 ? 0 : 1);
          return (
            <div className={`w-24 h-14 rounded-lg border p-1 flex flex-col justify-between font-mono text-[9px] ${isDark ? 'bg-slate-950 border-cyan-500/60' : 'bg-slate-50 border-cyan-700'}`}>
              <div className="flex justify-between font-bold">
                <span className="text-cyan-400">{kind === 'latch_sr' ? 'S' : kind === 'latch_d' ? 'D' : 'J'}</span>
                <span className={`px-1 py-0.2 rounded font-bold transition-all duration-75 ${qVal === 1 ? 'bg-cyan-500 text-white shadow-sm ring-1 ring-cyan-400' : 'text-slate-400 bg-slate-800'}`}>
                  Q={qVal}
                </span>
              </div>
              <div className="flex justify-between font-bold">
                <span className="text-cyan-400">{kind === 'latch_sr' ? 'R' : kind === 'latch_d' ? 'EN' : 'K'}</span>
                <span className={`px-1 py-0.2 rounded font-bold transition-all duration-75 ${qBarVal === 1 ? 'bg-slate-700 text-slate-200' : 'text-slate-500'}`}>
                  Q̄={qBarVal}
                </span>
              </div>
              <div className="text-[7px] text-cyan-500/80 text-center font-bold">
                {params.triggerType === 'level_low' ? 'Active-Low' : 'Level Latch'}
              </div>
            </div>
          );
        })()}
        {(kind === 'ff_d' || kind === 'ff_t' || kind === 'ff_jk' || kind === 'ff_sr') && (() => {
          const qVal = compSimState?.logicState?.['Q'] ?? 0;
          const qBarVal = compSimState?.logicState?.['Qbar'] ?? (qVal === 1 ? 0 : 1);
          return (
            <div className={`w-24 h-16 rounded-lg border p-1.5 flex flex-col justify-between font-mono text-[9px] ${isDark ? 'bg-slate-950 border-purple-500/60' : 'bg-slate-50 border-purple-700'}`}>
              <div className="flex justify-between font-bold">
                <span className="text-purple-400">{kind === 'ff_d' ? 'D' : kind === 'ff_t' ? 'T' : kind === 'ff_jk' ? 'J' : 'S'}</span>
                <span className={`px-1 py-0.2 rounded font-bold transition-all duration-75 ${qVal === 1 ? 'bg-emerald-500 text-white shadow-sm ring-1 ring-emerald-400' : 'text-slate-400 bg-slate-800'}`}>
                  Q={qVal}
                </span>
              </div>
              <div className="flex justify-between items-center text-[8px] font-bold">
                <span className="text-blue-400 flex items-center gap-0.5">
                  {params.triggerType === 'falling_edge' ? '⍡CLK' : '▶CLK'}
                </span>
                <span className={`px-1 py-0.2 rounded font-bold transition-all duration-75 ${qBarVal === 1 ? 'bg-slate-700 text-slate-200' : 'text-slate-500'}`}>
                  Q̄={qBarVal}
                </span>
              </div>
              <div className="flex justify-between font-bold text-[8px]">
                <span className="text-purple-400">{kind === 'ff_jk' ? 'K' : kind === 'ff_sr' ? 'R' : 'CLR'}</span>
                <span className="text-[7px] text-purple-400/90 font-mono">
                  {params.triggerType === 'falling_edge'
                    ? '↓Fall'
                    : params.triggerType === 'level_high'
                    ? '▔Lvl-H'
                    : params.triggerType === 'level_low'
                    ? ' Lvl-L'
                    : '↑Rise'}
                </span>
              </div>
            </div>
          );
        })()}
        {/* Digital MSI Blocks (Counters, Decoders, Encoders, MUX, DEMUX) */}
        {(kind.startsWith('mux_') || kind.startsWith('demux_') || kind.startsWith('encoder_') || kind.startsWith('decoder_') || kind === 'counter_4bit') && (() => {
          let title = 'DIGITAL';
          let inLabel = 'IN';
          let outLabel = 'OUT';
          if (kind === 'mux_2to1') { title = '2:1 MUX'; inLabel = 'I0,I1'; outLabel = 'Y,Ȳ'; }
          else if (kind === 'mux_4to1') { title = '4:1 MUX'; inLabel = 'I0..I3'; outLabel = 'Y,Ȳ'; }
          else if (kind === 'mux_8to1') { title = '8:1 MUX'; inLabel = 'I0..I7'; outLabel = 'Y,Ȳ'; }
          else if (kind === 'demux_1to2') { title = '1:2 DEMUX'; inLabel = 'IN'; outLabel = 'Y0,Y1'; }
          else if (kind === 'demux_1to4') { title = '1:4 DEMUX'; inLabel = 'IN'; outLabel = 'Y0..Y3'; }
          else if (kind === 'encoder_4to2') { title = '4:2 ENC'; inLabel = 'D0..D3'; outLabel = 'Y[1:0],V'; }
          else if (kind === 'encoder_8to3') { title = '8:3 ENC'; inLabel = 'D0..D7'; outLabel = 'Y[2:0],V'; }
          else if (kind === 'decoder_2to4') { title = '2:4 DEC'; inLabel = 'A[1:0]'; outLabel = 'Y[3:0]'; }
          else if (kind === 'decoder_3to8') { title = '3:8 DEC'; inLabel = 'A[2:0]'; outLabel = 'Y[7:0]'; }
          else if (kind === 'decoder_bcd_to_7seg') { title = 'BCD->7SEG'; inLabel = 'BCD'; outLabel = 'a..g'; }
          else if (kind === 'counter_4bit') { title = '4-BIT CNT'; inLabel = 'CLK,CLR'; outLabel = 'Q[3:0]'; }

          return (
            <div className={`w-24 h-16 rounded-lg border-2 p-1.5 flex flex-col justify-between font-mono text-[9px] shadow-sm ${
              isDark ? 'bg-slate-950/90 border-emerald-500/70 text-slate-200' : 'bg-slate-50 border-emerald-600 text-slate-800'
            }`}>
              <div className="font-extrabold text-center text-emerald-400 text-[10px] tracking-wider border-b border-emerald-500/30 pb-0.5">{title}</div>
              <div className="flex justify-between items-center text-[8px] font-bold px-0.5 text-slate-400">
                <span className="text-emerald-500/90">{inLabel}</span>
                <span className="text-cyan-400">{outLabel}</span>
              </div>
            </div>
          );
        })()}
        {kind === 'led' && (() => {
          const vP = compSimState?.nodeVoltages?.['p'] ?? 0;
          const vN = compSimState?.nodeVoltages?.['n'] ?? 0;
          const ledV = Math.max(0, vP - vN, params.voltage ?? 0);
          const isLit = ledV >= 1.5;
          const ledColor = params.color || '#22c55e';
          return (
            <div className="flex items-center justify-center p-2">
              <div
                className={`w-8 h-8 rounded-full border-2 transition-all duration-100 flex items-center justify-center ${
                  isLit
                    ? 'ring-4 scale-105'
                    : 'opacity-30 border-slate-700 bg-slate-900'
                }`}
                style={{
                  backgroundColor: isLit ? ledColor : `${ledColor}22`,
                  borderColor: isLit ? '#ffffff' : '#475569',
                  boxShadow: isLit ? `0 0 24px ${ledColor}, 0 0 8px ${ledColor}` : undefined,
                }}
              >
                {isLit && <span className="w-2 h-2 rounded-full bg-white/90 animate-ping" />}
              </div>
            </div>
          );
        })()}
        {/* ── Custom Component (Black Box IC) Symbol ── */}
        {isCustom && customDef && (() => {
          const cIconId = customDef.iconId || 'ic_chip';
          const accent = customDef.iconColor === 'emerald' ? '#10b981' :
                         customDef.iconColor === 'amber' ? '#f59e0b' :
                         customDef.iconColor === 'purple' ? '#a855f7' :
                         customDef.iconColor === 'rose' ? '#f43f5e' :
                         customDef.iconColor === 'blue' ? '#3b82f6' : '#06b6d4';
          return (
            <div className="flex flex-col items-center justify-center gap-1 py-1 w-full text-center select-none">
              {/* Top Notch of Dual-in-Line Package */}
              <div className="w-8 h-1.5 bg-slate-950 border-b border-x border-slate-700 rounded-b-sm mb-0.5" />
              <div
                className="w-10 h-10 rounded-xl border flex items-center justify-center shadow-inner"
                style={{ backgroundColor: `${accent}15`, borderColor: `${accent}50` }}
              >
                {cIconId === 'ic_chip' && <Cpu className="w-5 h-5" style={{ color: accent }} />}
                {cIconId === 'black_box' && <Box className="w-5 h-5" style={{ color: accent }} />}
                {cIconId === 'opamp_sym' && <Zap className="w-5 h-5" style={{ color: accent }} />}
                {cIconId === 'amplifier' && <Activity className="w-5 h-5" style={{ color: accent }} />}
                {cIconId === 'filter' && <Filter className="w-5 h-5" style={{ color: accent }} />}
                {cIconId === 'logic_block' && <Layers className="w-5 h-5" style={{ color: accent }} />}
                {cIconId === 'mcu' && <Radio className="w-5 h-5" style={{ color: accent }} />}
                {cIconId === 'power_module' && <Sliders className="w-5 h-5" style={{ color: accent }} />}
              </div>
              <div className="text-[10px] font-mono font-bold text-slate-200 truncate max-w-[130px]">
                {customDef.name}
              </div>
              <div className="text-[8px] font-mono text-slate-400">
                {customDef.pins.length} PIN IC
              </div>
            </div>
          );
        })()}
      </div>
    );
  };

  const compPins = isCustom && customDef?.pins
    ? convertCustomPinsToPinDefs(customDef.pins)
    : getComponentPins(kind, params);
  const compDims = getComponentDimensions(kind, params);


  return (
    <div
      onClick={() => selectComponent(id)}
      style={{
        width: compDims.width,
        minWidth: compDims.width,
        minHeight: compDims.height,
      }}
      className={`relative rounded-xl border-2 shadow-lg transition-all duration-150 cursor-pointer ${
        isDark
          ? 'bg-slate-900/95 text-slate-100 backdrop-blur-md'
          : 'bg-white text-slate-950 shadow-slate-300/80 border-slate-300'
      } ${
        selected
          ? 'border-cyan-500 shadow-[0_0_22px_rgba(6,182,212,0.4)] ring-2 ring-cyan-500'
          : isDark
          ? 'border-slate-800 hover:border-slate-600'
          : 'border-slate-300 hover:border-cyan-600 hover:shadow-xl'
      }`}
    >
      {/* ── Node Header ── */}
      <div
        className={`flex items-center justify-between px-2.5 py-1.5 border-b rounded-t-xl gap-1 ${
          isDark ? 'bg-slate-950/80 border-slate-800' : 'bg-slate-100 border-slate-300 text-slate-900'
        }`}
      >
        <div className="flex items-center gap-1.5 min-w-0 flex-1">
          {isCustom && <Box className="w-3.5 h-3.5 text-cyan-400 shrink-0" />}
          {!isCustom && meta.category === 'digital' && <Cpu className="w-3.5 h-3.5 text-green-500 shrink-0" />}
          {!isCustom && meta.category === 'sources' && <Zap className="w-3.5 h-3.5 text-amber-500 shrink-0" />}
          {!isCustom && meta.category === 'instruments' && <Activity className="w-3.5 h-3.5 text-cyan-500 shrink-0" />}
          {!isCustom && meta.category === 'hil' && <Radio className="w-3.5 h-3.5 text-orange-500 shrink-0" />}
          {!isCustom && meta.category === 'controls' && <Sliders className="w-3.5 h-3.5 text-purple-500 shrink-0" />}
          {!isCustom && meta.category === 'passives' && <Gauge className="w-3.5 h-3.5 text-blue-500 shrink-0" />}
          <span className={`text-[11px] font-bold tracking-tight truncate ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>{compName}</span>
          {params.logicAnalyzerChannel !== undefined && (
            <span className="text-[8px] font-mono px-1 py-0.2 rounded bg-cyan-500/25 text-cyan-300 border border-cyan-500/50 font-bold shrink-0 shadow-sm">
              ⚡ CH{params.logicAnalyzerChannel}
            </span>
          )}
          {params.truthTableLabel && (
            <span className="text-[8px] font-mono px-1 py-0.2 rounded bg-blue-500/25 text-blue-300 border border-blue-500/50 font-bold shrink-0">
              📊 {params.truthTableLabel}
            </span>
          )}
          {params.analogMarker && (
            <span
              title={`Primary Variable Marker: [${params.analogMarker.label}] (${params.analogMarker.variableKey})`}
              className="text-[8px] font-mono px-1.5 py-0.5 rounded bg-emerald-500/25 text-emerald-300 border border-emerald-500/50 font-bold shrink-0 shadow-sm flex items-center gap-0.5"
            >
              📈 [{params.analogMarker.label}]
            </span>
          )}
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {/* Settings / Inspector Button */}
          <button
            onClick={(e) => {
              e.stopPropagation();
              selectComponent(id);
              setShowInspector(true);
            }}
            className={`p-0.5 rounded transition ${isDark ? 'text-slate-400 hover:text-cyan-400' : 'text-slate-500 hover:text-slate-950 hover:bg-slate-200'}`}
            title="Open Component Settings & Parameters"
          >
            <Sliders className="w-3 h-3" />
          </button>
          {/* Rotate Button */}
          <button
            onClick={handleRotate}
            className={`p-0.5 rounded transition ${isDark ? 'text-slate-400 hover:text-cyan-400' : 'text-slate-500 hover:text-slate-950 hover:bg-slate-200'}`}
            title="Rotate Component (or press 'R')"
          >
            <RotateCw className="w-3 h-3" />
          </button>
          {/* Delete Button */}
          <button
            onClick={(e) => {
              e.stopPropagation();
              removeComponent(id);
              logger.info('canvas', `Removed component "${meta.name}" (${id})`);
            }}
            className={`p-0.5 rounded transition ${isDark ? 'text-slate-400 hover:text-red-400' : 'text-slate-500 hover:text-red-600 hover:bg-slate-200'}`}
            title="Delete component"
          >
            <Trash2 className="w-3 h-3" />
          </button>
        </div>
      </div>

      {/* ── Node Body & Inline Value Modifiers / Instrument Screens ── */}
      <div className="p-2 flex flex-col items-center justify-center min-h-[50px] gap-1.5">
        {renderSymbol()}

        {/* ── TEXTBOOK LIVE SIMULATION READOUTS & OPERATING MODES ── */}
        {compSimState && (
          <>
            {/* 1. RESISTOR */}
            {kind === 'resistor' && (() => {
              const iR = compSimState.branchCurrents?.['p'] ?? (params.resistance ? vDiff / params.resistance : 0);
              const pR = Math.abs(vDiff * iR);
              return (
                <div className={`w-full flex flex-col gap-0.5 px-1.5 py-1 rounded-md text-[9px] font-mono border ${
                  isDark ? 'bg-slate-950/70 border-slate-800 text-slate-300' : 'bg-slate-50 border-slate-200 text-slate-700'
                }`}>
                  <div className="flex items-center justify-between">
                    <span>V<sub className="text-[7px]">R</sub>: <b className={isDark ? 'text-cyan-300 font-bold' : 'text-blue-700 font-extrabold'}>{formatVolts(vDiff)}</b></span>
                    <span>I<sub className="text-[7px]">R</sub>: <b className={isDark ? 'text-amber-300 font-bold' : 'text-amber-800 font-extrabold'}>{formatCurrent(iR)}</b></span>
                  </div>
                  <div className="flex items-center justify-between text-[8px] text-slate-400 border-t border-slate-800/40 pt-0.5">
                    <span>P<sub className="text-[6.5px]">diss</sub>: <b className={isDark ? 'text-purple-300 font-bold' : 'text-purple-700 font-bold'}>{formatPower(pR)}</b></span>
                    <span className="text-[7.5px] opacity-75">{params.resistance ? `${params.resistance >= 1e6 ? `${(params.resistance/1e6).toFixed(1)}MΩ` : params.resistance >= 1e3 ? `${(params.resistance/1e3).toFixed(1)}kΩ` : `${params.resistance}Ω`}` : ''}</span>
                  </div>
                </div>
              );
            })()}

            {/* 2. CAPACITOR */}
            {kind === 'capacitor' && (() => {
              const iC = compSimState.branchCurrents?.['p'] ?? 0;
              const C = params.capacitance ?? 1e-6;
              const energy = 0.5 * C * vDiff * vDiff;
              return (
                <div className={`w-full flex flex-col gap-0.5 px-1.5 py-1 rounded-md text-[9px] font-mono border ${
                  isDark ? 'bg-slate-950/70 border-slate-800 text-slate-300' : 'bg-slate-50 border-slate-200 text-slate-700'
                }`}>
                  <div className="flex items-center justify-between">
                    <span>V<sub className="text-[7px]">C</sub>: <b className={isDark ? 'text-cyan-300 font-bold' : 'text-blue-700 font-extrabold'}>{formatVolts(vDiff)}</b></span>
                    <span>I<sub className="text-[7px]">C</sub>: <b className={isDark ? 'text-amber-300 font-bold' : 'text-amber-800 font-extrabold'}>{formatCurrent(iC)}</b></span>
                  </div>
                  <div className="flex items-center justify-between text-[8px] text-slate-400 border-t border-slate-800/40 pt-0.5">
                    <span>E<sub className="text-[6.5px]">stored</sub>: <b className={isDark ? 'text-emerald-300 font-bold' : 'text-emerald-700 font-bold'}>{formatEnergy(energy)}</b></span>
                    <span className="text-[7.5px] opacity-75">{C >= 1e-6 ? `${(C*1e6).toFixed(1)}µF` : C >= 1e-9 ? `${(C*1e9).toFixed(1)}nF` : `${(C*1e12).toFixed(1)}pF`}</span>
                  </div>
                </div>
              );
            })()}

            {/* 3. INDUCTOR */}
            {kind === 'inductor' && (() => {
              const iL = compSimState.branchCurrents?.['p'] ?? 0;
              const L = params.inductance ?? 0.01;
              const energy = 0.5 * L * iL * iL;
              return (
                <div className={`w-full flex flex-col gap-0.5 px-1.5 py-1 rounded-md text-[9px] font-mono border ${
                  isDark ? 'bg-slate-950/70 border-slate-800 text-slate-300' : 'bg-slate-50 border-slate-200 text-slate-700'
                }`}>
                  <div className="flex items-center justify-between">
                    <span>V<sub className="text-[7px]">L</sub>: <b className={isDark ? 'text-cyan-300 font-bold' : 'text-blue-700 font-extrabold'}>{formatVolts(vDiff)}</b></span>
                    <span>I<sub className="text-[7px]">L</sub>: <b className={isDark ? 'text-amber-300 font-bold' : 'text-amber-800 font-extrabold'}>{formatCurrent(iL)}</b></span>
                  </div>
                  <div className="flex items-center justify-between text-[8px] text-slate-400 border-t border-slate-800/40 pt-0.5">
                    <span>E<sub className="text-[6.5px]">stored</sub>: <b className={isDark ? 'text-emerald-300 font-bold' : 'text-emerald-700 font-bold'}>{formatEnergy(energy)}</b></span>
                    <span className="text-[7.5px] opacity-75">{L >= 1 ? `${L.toFixed(2)}H` : L >= 1e-3 ? `${(L*1e3).toFixed(1)}mH` : `${(L*1e6).toFixed(1)}µH`}</span>
                  </div>
                </div>
              );
            })()}

            {/* 4. DIODE & LED */}
            {(kind === 'diode' || kind === 'led') && (() => {
              const vA = compSimState.nodeVoltages?.['p'] ?? compSimState.nodeVoltages?.['A'] ?? 0;
              const vK = compSimState.nodeVoltages?.['n'] ?? compSimState.nodeVoltages?.['K'] ?? 0;
              const vD = vA - vK;
              const iD = compSimState.branchCurrents?.['p'] ?? compSimState.branchCurrents?.['A'] ?? 0;
              const pD = Math.max(0, vD * iD);
              const vfThres = kind === 'led' ? 1.5 : 0.55;

              let mode = 'REVERSE BIASED';
              let badgeStyle = isDark ? 'bg-slate-800 text-slate-400 border-slate-700' : 'bg-slate-200 text-slate-700 border-slate-300';
              let dotStyle = 'bg-slate-400';

              if (vD <= -50) {
                mode = 'BREAKDOWN';
                badgeStyle = isDark ? 'bg-rose-500/20 text-rose-300 border-rose-500/40 animate-pulse' : 'bg-rose-100 text-rose-800 border-rose-300 font-bold';
                dotStyle = 'bg-rose-400';
              } else if (vD >= vfThres && iD > 1e-6) {
                mode = 'FORWARD (ON)';
                badgeStyle = isDark ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40' : 'bg-emerald-100 text-emerald-800 border-emerald-300 font-bold';
                dotStyle = 'bg-emerald-400 animate-pulse';
              }

              return (
                <div className={`w-full flex flex-col gap-1 p-1.5 rounded-lg border text-[9px] font-mono shadow-sm ${
                  isDark ? 'bg-slate-950/70 border-slate-800' : 'bg-slate-50 border-slate-300'
                }`}>
                  <div className="flex items-center justify-between">
                    <span className="text-[7.5px] font-bold text-slate-500 uppercase tracking-wider">Mode:</span>
                    <span className={`px-1.5 py-0.2 rounded-full text-[8px] font-extrabold border flex items-center gap-1 ${badgeStyle}`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${dotStyle}`} />
                      {mode}
                    </span>
                  </div>
                  <div className="flex items-center justify-between pt-0.5 border-t border-slate-800/40">
                    <span>V<sub className="text-[7px]">D</sub>: <b className={isDark ? 'text-cyan-300 font-bold' : 'text-blue-700 font-extrabold'}>{formatVolts(vD)}</b></span>
                    <span>I<sub className="text-[7px]">D</sub>: <b className={isDark ? 'text-amber-300 font-bold' : 'text-amber-800 font-extrabold'}>{formatCurrent(iD)}</b></span>
                    <span>P<sub className="text-[7px]">D</sub>: <b className={isDark ? 'text-purple-300 font-bold' : 'text-purple-700 font-bold'}>{formatPower(pD)}</b></span>
                  </div>
                </div>
              );
            })()}

            {/* 5. ZENER DIODE */}
            {kind === 'zener' && (() => {
              const vA = compSimState.nodeVoltages?.['p'] ?? 0;
              const vK = compSimState.nodeVoltages?.['n'] ?? 0;
              const vD = vA - vK;
              const vz = params.zenerVoltage ?? 5.1;
              const iD = compSimState.branchCurrents?.['p'] ?? 0;
              const iZ = -iD; // positive in reverse breakdown
              const pZ = Math.abs(vD * iD);

              let mode = 'REVERSE BLOCKED';
              let badgeStyle = isDark ? 'bg-slate-800 text-slate-400 border-slate-700' : 'bg-slate-200 text-slate-700 border-slate-300';
              let dotStyle = 'bg-slate-400';

              if (vD <= -vz + 0.05) {
                mode = 'ZENER REGULATING';
                badgeStyle = isDark ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/50 shadow-[0_0_8px_rgba(6,182,212,0.3)]' : 'bg-cyan-100 text-cyan-800 border-cyan-300 font-bold';
                dotStyle = 'bg-cyan-400 animate-pulse';
              } else if (vD >= 0.55) {
                mode = 'FORWARD (ON)';
                badgeStyle = isDark ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40' : 'bg-emerald-100 text-emerald-800 border-emerald-300 font-bold';
                dotStyle = 'bg-emerald-400';
              }

              return (
                <div className={`w-full flex flex-col gap-1 p-1.5 rounded-lg border text-[9px] font-mono shadow-sm ${
                  isDark ? 'bg-slate-950/70 border-slate-800' : 'bg-slate-50 border-slate-300'
                }`}>
                  <div className="flex items-center justify-between">
                    <span className="text-[7.5px] font-bold text-slate-500 uppercase tracking-wider">Mode:</span>
                    <span className={`px-1.5 py-0.2 rounded-full text-[8px] font-extrabold border flex items-center gap-1 ${badgeStyle}`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${dotStyle}`} />
                      {mode}
                    </span>
                  </div>
                  <div className="flex items-center justify-between pt-0.5 border-t border-slate-800/40">
                    <span>V<sub className="text-[7px]">D</sub>: <b className={isDark ? 'text-cyan-300 font-bold' : 'text-blue-700 font-extrabold'}>{formatVolts(vD)}</b></span>
                    <span>I<sub className="text-[7px]">{vD <= -vz + 0.05 ? 'Z' : 'D'}</sub>: <b className={isDark ? 'text-amber-300 font-bold' : 'text-amber-800 font-extrabold'}>{formatCurrent(vD <= -vz + 0.05 ? iZ : iD)}</b></span>
                    <span>P<sub className="text-[7px]">Z</sub>: <b className={isDark ? 'text-purple-300 font-bold' : 'text-purple-700 font-bold'}>{formatPower(pZ)}</b></span>
                  </div>
                </div>
              );
            })()}

            {/* 6. BJT NPN */}
            {kind === 'bjt_npn' && (() => {
              const vB = compSimState.nodeVoltages?.['base'] ?? 0;
              const vC = compSimState.nodeVoltages?.['collector'] ?? 0;
              const vE = compSimState.nodeVoltages?.['emitter'] ?? 0;
              const vBe = vB - vE;
              const vCe = vC - vE;
              const vBc = vB - vC;

              const iB = compSimState.branchCurrents?.['base'] ?? 0;
              const iC = compSimState.branchCurrents?.['collector'] ?? 0;
              const iE = compSimState.branchCurrents?.['emitter'] ?? -(iB + iC);

              let mode = 'CUTOFF (OFF)';
              let badgeStyle = isDark ? 'bg-slate-800 text-slate-400 border-slate-700' : 'bg-slate-200 text-slate-700 border-slate-300';
              let dotStyle = 'bg-slate-400';

              if (vBe >= 0.55 && vCe >= 0.2) {
                mode = 'FORWARD ACTIVE';
                badgeStyle = isDark ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40' : 'bg-emerald-100 text-emerald-800 border-emerald-300 font-bold';
                dotStyle = 'bg-emerald-400 animate-pulse';
              } else if (vBe >= 0.55 && vCe < 0.2) {
                mode = 'SATURATION (ON)';
                badgeStyle = isDark ? 'bg-amber-500/20 text-amber-300 border-amber-500/40' : 'bg-amber-100 text-amber-800 border-amber-300 font-bold';
                dotStyle = 'bg-amber-400';
              } else if (vBc >= 0.55 && vBe < 0.55) {
                mode = 'REVERSE ACTIVE';
                badgeStyle = isDark ? 'bg-purple-500/20 text-purple-300 border-purple-500/40' : 'bg-purple-100 text-purple-800 border-purple-300 font-bold';
                dotStyle = 'bg-purple-400';
              }

              return (
                <div className={`w-full flex flex-col gap-1 p-1.5 rounded-lg border text-[9px] font-mono shadow-sm ${
                  isDark ? 'bg-slate-950/70 border-slate-800' : 'bg-slate-50 border-slate-300'
                }`}>
                  <div className="flex items-center justify-between">
                    <span className="text-[7.5px] font-bold text-slate-500 uppercase tracking-wider">BJT Mode:</span>
                    <span className={`px-1.5 py-0.2 rounded-full text-[8px] font-extrabold border flex items-center gap-1 ${badgeStyle}`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${dotStyle}`} />
                      {mode}
                    </span>
                  </div>
                  <div className="flex items-center justify-between pt-0.5 border-t border-slate-800/40">
                    <span>V<sub className="text-[7px]">be</sub>: <b className={isDark ? 'text-cyan-300 font-bold' : 'text-blue-700 font-extrabold'}>{formatVolts(vBe)}</b></span>
                    <span>V<sub className="text-[7px]">ce</sub>: <b className={isDark ? 'text-cyan-300 font-bold' : 'text-blue-700 font-extrabold'}>{formatVolts(vCe)}</b></span>
                  </div>
                  <div className="flex items-center justify-between text-[8.5px]">
                    <span>I<sub className="text-[7px]">b</sub>: <b className={isDark ? 'text-amber-300 font-bold' : 'text-amber-800 font-extrabold'}>{formatCurrent(iB)}</b></span>
                    <span>I<sub className="text-[7px]">c</sub>: <b className={isDark ? 'text-amber-300 font-bold' : 'text-amber-800 font-extrabold'}>{formatCurrent(iC)}</b></span>
                    <span>I<sub className="text-[7px]">e</sub>: <b className={isDark ? 'text-amber-300 font-bold' : 'text-amber-800 font-extrabold'}>{formatCurrent(Math.abs(iE))}</b></span>
                  </div>
                </div>
              );
            })()}

            {/* 7. BJT PNP */}
            {kind === 'bjt_pnp' && (() => {
              const vB = compSimState.nodeVoltages?.['base'] ?? 0;
              const vC = compSimState.nodeVoltages?.['collector'] ?? 0;
              const vE = compSimState.nodeVoltages?.['emitter'] ?? 0;
              const vEb = vE - vB;
              const vEc = vE - vC;
              const vCb = vC - vB;

              const iB = Math.abs(compSimState.branchCurrents?.['base'] ?? 0);
              const iC = Math.abs(compSimState.branchCurrents?.['collector'] ?? 0);
              const iE = Math.abs(compSimState.branchCurrents?.['emitter'] ?? (iB + iC));

              let mode = 'CUTOFF (OFF)';
              let badgeStyle = isDark ? 'bg-slate-800 text-slate-400 border-slate-700' : 'bg-slate-200 text-slate-700 border-slate-300';
              let dotStyle = 'bg-slate-400';

              if (vEb >= 0.55 && vEc >= 0.2) {
                mode = 'FORWARD ACTIVE';
                badgeStyle = isDark ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40' : 'bg-emerald-100 text-emerald-800 border-emerald-300 font-bold';
                dotStyle = 'bg-emerald-400 animate-pulse';
              } else if (vEb >= 0.55 && vEc < 0.2) {
                mode = 'SATURATION (ON)';
                badgeStyle = isDark ? 'bg-amber-500/20 text-amber-300 border-amber-500/40' : 'bg-amber-100 text-amber-800 border-amber-300 font-bold';
                dotStyle = 'bg-amber-400';
              } else if (vCb >= 0.55 && vEb < 0.55) {
                mode = 'REVERSE ACTIVE';
                badgeStyle = isDark ? 'bg-purple-500/20 text-purple-300 border-purple-500/40' : 'bg-purple-100 text-purple-800 border-purple-300 font-bold';
                dotStyle = 'bg-purple-400';
              }

              return (
                <div className={`w-full flex flex-col gap-1 p-1.5 rounded-lg border text-[9px] font-mono shadow-sm ${
                  isDark ? 'bg-slate-950/70 border-slate-800' : 'bg-slate-50 border-slate-300'
                }`}>
                  <div className="flex items-center justify-between">
                    <span className="text-[7.5px] font-bold text-slate-500 uppercase tracking-wider">PNP Mode:</span>
                    <span className={`px-1.5 py-0.2 rounded-full text-[8px] font-extrabold border flex items-center gap-1 ${badgeStyle}`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${dotStyle}`} />
                      {mode}
                    </span>
                  </div>
                  <div className="flex items-center justify-between pt-0.5 border-t border-slate-800/40">
                    <span>V<sub className="text-[7px]">eb</sub>: <b className={isDark ? 'text-cyan-300 font-bold' : 'text-blue-700 font-extrabold'}>{formatVolts(vEb)}</b></span>
                    <span>V<sub className="text-[7px]">ec</sub>: <b className={isDark ? 'text-cyan-300 font-bold' : 'text-blue-700 font-extrabold'}>{formatVolts(vEc)}</b></span>
                  </div>
                  <div className="flex items-center justify-between text-[8.5px]">
                    <span>I<sub className="text-[7px]">b</sub>: <b className={isDark ? 'text-amber-300 font-bold' : 'text-amber-800 font-extrabold'}>{formatCurrent(iB)}</b></span>
                    <span>I<sub className="text-[7px]">c</sub>: <b className={isDark ? 'text-amber-300 font-bold' : 'text-amber-800 font-extrabold'}>{formatCurrent(iC)}</b></span>
                    <span>I<sub className="text-[7px]">e</sub>: <b className={isDark ? 'text-amber-300 font-bold' : 'text-amber-800 font-extrabold'}>{formatCurrent(iE)}</b></span>
                  </div>
                </div>
              );
            })()}

            {/* 8. MOSFET N-CHANNEL */}
            {(kind === 'mosfet_n_enh' || kind === 'mosfet_n_dep') && (() => {
              const vG = compSimState.nodeVoltages?.['gate'] ?? 0;
              const vD = compSimState.nodeVoltages?.['drain'] ?? 0;
              const vS = compSimState.nodeVoltages?.['source'] ?? 0;
              const vGs = vG - vS;
              const vDs = vD - vS;
              const vTh = params.vth ?? (kind === 'mosfet_n_dep' ? -1.5 : 2.0);
              const vOv = vGs - vTh;
              const iD = Math.abs(compSimState.branchCurrents?.['drain'] ?? 0);
              const pD = Math.max(0, vDs * iD);

              let mode = 'CUTOFF (OFF)';
              let badgeStyle = isDark ? 'bg-slate-800 text-slate-400 border-slate-700' : 'bg-slate-200 text-slate-700 border-slate-300';
              let dotStyle = 'bg-slate-400';

              if (vOv <= 0) {
                mode = 'CUTOFF (OFF)';
                badgeStyle = isDark ? 'bg-slate-800 text-slate-400 border-slate-700' : 'bg-slate-200 text-slate-700 border-slate-300';
                dotStyle = 'bg-slate-400';
              } else if (vDs < vOv) {
                mode = 'TRIODE (Linear)';
                badgeStyle = isDark ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40' : 'bg-cyan-100 text-cyan-800 border-cyan-300 font-bold';
                dotStyle = 'bg-cyan-400';
              } else {
                mode = 'SATURATION (Pinch)';
                badgeStyle = isDark ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40' : 'bg-emerald-100 text-emerald-800 border-emerald-300 font-bold';
                dotStyle = 'bg-emerald-400 animate-pulse';
              }

              return (
                <div className={`w-full flex flex-col gap-1 p-1.5 rounded-lg border text-[9px] font-mono shadow-sm ${
                  isDark ? 'bg-slate-950/70 border-slate-800' : 'bg-slate-50 border-slate-300'
                }`}>
                  <div className="flex items-center justify-between">
                    <span className="text-[7.5px] font-bold text-slate-500 uppercase tracking-wider">MOSFET:</span>
                    <span className={`px-1.5 py-0.2 rounded-full text-[8px] font-extrabold border flex items-center gap-1 ${badgeStyle}`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${dotStyle}`} />
                      {mode}
                    </span>
                  </div>
                  <div className="flex items-center justify-between pt-0.5 border-t border-slate-800/40">
                    <span>V<sub className="text-[7px]">gs</sub>: <b className={isDark ? 'text-cyan-300 font-bold' : 'text-blue-700 font-extrabold'}>{formatVolts(vGs)}</b></span>
                    <span>V<sub className="text-[7px]">ds</sub>: <b className={isDark ? 'text-cyan-300 font-bold' : 'text-blue-700 font-extrabold'}>{formatVolts(vDs)}</b></span>
                    <span>V<sub className="text-[7px]">ov</sub>: <b className={isDark ? 'text-cyan-300 font-bold' : 'text-blue-700 font-extrabold'}>{formatVolts(vOv)}</b></span>
                  </div>
                  <div className="flex items-center justify-between text-[8.5px]">
                    <span>I<sub className="text-[7px]">d</sub>: <b className={isDark ? 'text-amber-300 font-bold' : 'text-amber-800 font-extrabold'}>{formatCurrent(iD)}</b></span>
                    <span>P<sub className="text-[7px]">diss</sub>: <b className={isDark ? 'text-purple-300 font-bold' : 'text-purple-700 font-bold'}>{formatPower(pD)}</b></span>
                  </div>
                </div>
              );
            })()}

            {/* 9. MOSFET P-CHANNEL */}
            {(kind === 'mosfet_p_enh' || kind === 'mosfet_p_dep') && (() => {
              const vG = compSimState.nodeVoltages?.['gate'] ?? 0;
              const vD = compSimState.nodeVoltages?.['drain'] ?? 0;
              const vS = compSimState.nodeVoltages?.['source'] ?? 0;
              const vSg = vS - vG;
              const vSd = vS - vD;
              const vThp = Math.abs(params.vth ?? (kind === 'mosfet_p_dep' ? 1.5 : -2.0));
              const vOv = vSg - vThp;
              const iD = Math.abs(compSimState.branchCurrents?.['source'] ?? compSimState.branchCurrents?.['drain'] ?? 0);
              const pD = Math.max(0, vSd * iD);

              let mode = 'CUTOFF (OFF)';
              let badgeStyle = isDark ? 'bg-slate-800 text-slate-400 border-slate-700' : 'bg-slate-200 text-slate-700 border-slate-300';
              let dotStyle = 'bg-slate-400';

              if (vOv <= 0) {
                mode = 'CUTOFF (OFF)';
                badgeStyle = isDark ? 'bg-slate-800 text-slate-400 border-slate-700' : 'bg-slate-200 text-slate-700 border-slate-300';
                dotStyle = 'bg-slate-400';
              } else if (vSd < vOv) {
                mode = 'TRIODE (Linear)';
                badgeStyle = isDark ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40' : 'bg-cyan-100 text-cyan-800 border-cyan-300 font-bold';
                dotStyle = 'bg-cyan-400';
              } else {
                mode = 'SATURATION (Pinch)';
                badgeStyle = isDark ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40' : 'bg-emerald-100 text-emerald-800 border-emerald-300 font-bold';
                dotStyle = 'bg-emerald-400 animate-pulse';
              }

              return (
                <div className={`w-full flex flex-col gap-1 p-1.5 rounded-lg border text-[9px] font-mono shadow-sm ${
                  isDark ? 'bg-slate-950/70 border-slate-800' : 'bg-slate-50 border-slate-300'
                }`}>
                  <div className="flex items-center justify-between">
                    <span className="text-[7.5px] font-bold text-slate-500 uppercase tracking-wider">P-MOS:</span>
                    <span className={`px-1.5 py-0.2 rounded-full text-[8px] font-extrabold border flex items-center gap-1 ${badgeStyle}`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${dotStyle}`} />
                      {mode}
                    </span>
                  </div>
                  <div className="flex items-center justify-between pt-0.5 border-t border-slate-800/40">
                    <span>V<sub className="text-[7px]">sg</sub>: <b className={isDark ? 'text-cyan-300 font-bold' : 'text-blue-700 font-extrabold'}>{formatVolts(vSg)}</b></span>
                    <span>V<sub className="text-[7px]">sd</sub>: <b className={isDark ? 'text-cyan-300 font-bold' : 'text-blue-700 font-extrabold'}>{formatVolts(vSd)}</b></span>
                    <span>V<sub className="text-[7px]">ov</sub>: <b className={isDark ? 'text-cyan-300 font-bold' : 'text-blue-700 font-extrabold'}>{formatVolts(vOv)}</b></span>
                  </div>
                  <div className="flex items-center justify-between text-[8.5px]">
                    <span>I<sub className="text-[7px]">d</sub>: <b className={isDark ? 'text-amber-300 font-bold' : 'text-amber-800 font-extrabold'}>{formatCurrent(iD)}</b></span>
                    <span>P<sub className="text-[7px]">diss</sub>: <b className={isDark ? 'text-purple-300 font-bold' : 'text-purple-700 font-bold'}>{formatPower(pD)}</b></span>
                  </div>
                </div>
              );
            })()}

            {/* 10. OP-AMP */}
            {kind === 'opamp' && (() => {
              const vInP = compSimState.nodeVoltages?.['inp'] ?? 0;
              const vInN = compSimState.nodeVoltages?.['inn'] ?? 0;
              const vOut = compSimState.nodeVoltages?.['out'] ?? 0;
              const hasInternalVcc = params.vcc !== undefined && params.vcc !== null;
              const hasInternalVee = params.vee !== undefined && params.vee !== null;
              const vcc = hasInternalVcc ? params.vcc! : (compSimState.nodeVoltages?.['vcc'] ?? 15.0);
              const vee = hasInternalVee ? params.vee! : (compSimState.nodeVoltages?.['vee'] ?? -15.0);
              const deltaVin = vInP - vInN;
              const iOut = compSimState.branchCurrents?.['out'] ?? 0;

              let mode = 'LINEAR (V-Short)';
              let badgeStyle = isDark ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40' : 'bg-emerald-100 text-emerald-800 border-emerald-300 font-bold';
              let dotStyle = 'bg-emerald-400 animate-pulse';

              if (vOut >= vcc - 0.15) {
                mode = '+SAT (+Vcc)';
                badgeStyle = isDark ? 'bg-amber-500/20 text-amber-300 border-amber-500/40' : 'bg-amber-100 text-amber-800 border-amber-300 font-bold';
                dotStyle = 'bg-amber-400';
              } else if (vOut <= vee + 0.15) {
                mode = '-SAT (-Vee)';
                badgeStyle = isDark ? 'bg-rose-500/20 text-rose-300 border-rose-500/40' : 'bg-rose-100 text-rose-800 border-rose-300 font-bold';
                dotStyle = 'bg-rose-400';
              } else if (Math.abs(deltaVin) >= 0.005) {
                mode = 'OPEN-LOOP';
                badgeStyle = isDark ? 'bg-blue-500/20 text-blue-300 border-blue-500/40' : 'bg-blue-100 text-blue-800 border-blue-300 font-bold';
                dotStyle = 'bg-blue-400';
              }

              return (
                <div className={`w-full flex flex-col gap-1 p-1.5 rounded-lg border text-[9px] font-mono shadow-sm ${
                  isDark ? 'bg-slate-950/70 border-slate-800' : 'bg-slate-50 border-slate-300'
                }`}>
                  <div className="flex items-center justify-between">
                    <span className="text-[7.5px] font-bold text-slate-500 uppercase tracking-wider">OpAmp:</span>
                    <span className={`px-1.5 py-0.2 rounded-full text-[8px] font-extrabold border flex items-center gap-1 ${badgeStyle}`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${dotStyle}`} />
                      {mode}
                    </span>
                  </div>
                  <div className="flex items-center justify-between pt-0.5 border-t border-slate-800/40">
                    <span>ΔV<sub className="text-[7px]">in</sub>: <b className={isDark ? 'text-cyan-300 font-bold' : 'text-blue-700 font-extrabold'}>{formatVolts(deltaVin)}</b></span>
                    <span>V<sub className="text-[7px]">out</sub>: <b className={isDark ? 'text-cyan-300 font-bold' : 'text-blue-700 font-extrabold'}>{formatVolts(vOut)}</b></span>
                  </div>
                  <div className="flex items-center justify-between text-[8px] text-slate-400">
                    <span>I<sub className="text-[6.5px]">out</sub>: <b className={isDark ? 'text-amber-300 font-bold' : 'text-amber-800 font-extrabold'}>{formatCurrent(iOut)}</b></span>
                    <span>Rails: <b className={isDark ? 'text-slate-300' : 'text-slate-700 font-semibold'}>{hasInternalVcc && hasInternalVee ? `Int (±${Math.abs(vcc).toFixed(0)}V)` : `${Math.round(vcc)}V / ${Math.round(vee)}V`}</b></span>
                  </div>
                </div>
              );
            })()}

            {/* 11. POWER SOURCES */}
            {(kind === 'dc_voltage' || kind === 'ac_voltage') && (() => {
              const vP = compSimState.nodeVoltages?.['p'] ?? 0;
              const vN = compSimState.nodeVoltages?.['n'] ?? 0;
              const vSrc = vP - vN;
              const iSrc = compSimState.branchCurrents?.['p'] ?? 0;
              return (
                <div className={`w-full flex flex-col gap-0.5 px-1.5 py-1 rounded-md text-[9px] font-mono border ${
                  isDark ? 'bg-slate-950/70 border-slate-800 text-slate-300' : 'bg-slate-50 border-slate-200 text-slate-700'
                }`}>
                  <div className="flex items-center justify-between">
                    <span>V<sub className="text-[7px]">out</sub>: <b className={isDark ? 'text-cyan-300 font-bold' : 'text-blue-700 font-extrabold'}>{formatVolts(vSrc)}</b></span>
                    <span>I<sub className="text-[7px]">load</sub>: <b className={isDark ? 'text-amber-300 font-bold' : 'text-amber-800 font-extrabold'}>{formatCurrent(iSrc)}</b></span>
                  </div>
                </div>
              );
            })()}
          </>
        )}

        {/* ── DIGITAL MULTIMETER DISPLAY ── */}
        {kind === 'multimeter' && (
          <div className="w-full flex flex-col items-center gap-1.5">
            <div className="w-full bg-[#041014] border-2 border-cyan-800/80 rounded-lg p-2 flex flex-col items-center shadow-inner">
              <div className="w-full flex justify-between items-center text-[9px] font-mono text-cyan-400/80 mb-0.5">
                <span>DC VOLTS</span>
                <span className="text-amber-400 font-bold">AUTO</span>
              </div>
              <div className="text-xl font-mono font-black text-cyan-300 tracking-wider drop-shadow-[0_0_8px_rgba(34,211,238,0.7)]">
                {Math.abs(vDiff) < 0.001
                  ? '0.00 V'
                  : Math.abs(vDiff) < 1
                  ? `${(vDiff * 1000).toFixed(2)} mV`
                  : `${vDiff >= 0 ? '+' : ''}${vDiff.toFixed(2)} V`}
              </div>
            </div>
          </div>
        )}

        {/* ── DC VOLTMETER GAUGE ── */}
        {kind === 'voltmeter' && (
          <div className="flex flex-col items-center gap-1">
            <div className="px-3 py-1 rounded bg-[#041118] border border-cyan-700 text-cyan-300 font-mono font-extrabold text-sm shadow-inner">
              {Math.abs(vDiff) < 0.001
                ? '0.00 V'
                : `${vDiff >= 0 ? '+' : ''}${vDiff.toFixed(2)} V`}
            </div>
          </div>
        )}

        {/* ── DC AMMETER GAUGE ── */}
        {kind === 'ammeter' && (
          <div className="flex flex-col items-center gap-1">
            <div className="px-3 py-1 rounded bg-[#130704] border border-amber-700 text-amber-300 font-mono font-extrabold text-sm shadow-inner">
              {Math.abs(currentA) < 0.0001
                ? '0.00 mA'
                : Math.abs(currentA) < 1
                ? `${(currentA * 1000).toFixed(2)} mA`
                : `${currentA.toFixed(2)} A`}
            </div>
          </div>
        )}

        {/* ── OHMMETER BENCH DISPLAY ── */}
        {kind === 'ohmmeter' && (() => {
          // Ohmmeter MNA stamps Itest = 1mA. So R_measured = Vdiff / Itest = Vdiff / 0.001
          const vOhm = (compSimState?.nodeVoltages?.['p'] ?? 0) - (compSimState?.nodeVoltages?.['n'] ?? 0);
          const measuredR = Math.abs(vOhm) / 1e-3;

          let rLabel = '--- Ω';
          if (!isRunning) {
            rLabel = 'OFF';
          } else if (Math.abs(vOhm) > 20) {
            rLabel = 'O.L.';
          } else if (measuredR >= 1e6) {
            rLabel = `${(measuredR / 1e6).toFixed(2)} MΩ`;
          } else if (measuredR >= 1e3) {
            rLabel = `${(measuredR / 1e3).toFixed(2)} kΩ`;
          } else if (measuredR >= 1) {
            rLabel = `${measuredR.toFixed(2)} Ω`;
          } else {
            rLabel = `${(measuredR * 1000).toFixed(2)} mΩ`;
          }
          return (
            <div className="w-full flex flex-col items-center gap-1.5">
              <div className="w-full bg-[#05110d] border-2 border-emerald-800/80 rounded-lg p-2 flex flex-col items-center shadow-inner">
                <div className="w-full flex justify-between items-center text-[9px] font-mono text-emerald-400/80 mb-0.5">
                  <span>OHMMETER</span>
                  <span className={`font-bold ${isRunning ? 'text-amber-400' : 'text-slate-500'}`}>
                    {isRunning ? 'AUTO' : '◼ OFF'}
                  </span>
                </div>
                <div className={`text-xl font-mono font-black tracking-wider ${
                  isRunning
                    ? 'text-emerald-300 drop-shadow-[0_0_8px_rgba(52,211,153,0.7)]'
                    : 'text-slate-600'
                }`}>
                  {rLabel}
                </div>
              </div>
            </div>
          );
        })()}

        {/* ── AUDIO SPEAKER DISPLAY ── */}
        {kind === 'speaker' && (
          <div className="w-full flex flex-col items-center gap-1.5 p-1">
            <div className="flex items-center justify-between w-full text-[10px] font-mono">
              <span className="text-cyan-400 font-bold">
                {params.resistance ?? 8}Ω Coil
              </span>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  updateComponentParams(id, { speakerMuted: !params.speakerMuted });
                }}
                className={`p-1 rounded transition ${
                  params.speakerMuted
                    ? 'bg-red-950 text-red-400 border border-red-800'
                    : 'bg-slate-800 text-emerald-400 hover:bg-slate-700'
                }`}
                title={params.speakerMuted ? 'Unmute Speaker' : 'Mute Speaker'}
              >
                {params.speakerMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
              </button>
            </div>

            {/* Animated Speaker Graphic */}
            <div className="relative flex items-center justify-center w-full py-0.5">
              <svg className={`w-14 h-8 transition-all ${
                Math.abs(vDiff) > 0.05 && !params.speakerMuted ? 'animate-pulse scale-105' : 'opacity-80'
              }`} viewBox="0 0 60 30">
                <path d="M 12 8 L 22 8 L 32 2 L 32 28 L 22 22 L 12 22 Z" fill={isDark ? '#334155' : '#94a3b8'} stroke={isDark ? '#64748b' : '#64748b'} strokeWidth="1.5" />
                {Math.abs(vDiff) > 0.05 && !params.speakerMuted && (
                  <>
                    <path d="M 37 8 A 10 10 0 0 1 37 22" fill="none" stroke="#22d3ee" strokeWidth="2" strokeLinecap="round" />
                    <path d="M 43 4 A 16 16 0 0 1 43 26" fill="none" stroke="#38bdf8" strokeWidth="1.5" strokeLinecap="round" />
                  </>
                )}
              </svg>
            </div>

            <div className="w-full flex items-center justify-between text-[9px] font-mono text-slate-400">
              <span>Vol: {params.speakerMuted ? 'Muted' : `${params.speakerVolume ?? 50}%`}</span>
              <span className="text-cyan-300 font-bold">{Math.abs(vDiff).toFixed(2)}V</span>
            </div>
          </div>
        )}

        {/* ── OSCILLOSCOPE PROBE CONNECTION DISPLAY ── */}
        {kind === 'oscilloscope' && (
          <div className="w-full flex flex-col gap-2 p-0.5 overflow-hidden">
            {/* Channel Header / Selector */}
            <div className="flex items-center justify-between gap-1.5 text-[10px] w-full min-w-0">
              <span className={`font-bold uppercase tracking-tight shrink-0 ${isDark ? 'text-slate-400' : 'text-slate-700 font-bold'}`}>Channel:</span>
              <select
                value={params.scopeChannel ?? 1}
                onChange={(e) => {
                  const ch = parseInt(e.target.value) as 1 | 2 | 3 | 4;
                  updateComponentParams(id, { scopeChannel: ch });
                  logger.info('canvas', `Oscilloscope probe (${id}) mapped to CH ${ch}`);
                }}
                className={`w-32 max-w-[130px] px-2 py-0.5 rounded font-mono font-bold text-[10px] border outline-none cursor-pointer truncate ${
                  (params.scopeChannel ?? 1) === 1 ? (isDark ? 'bg-cyan-950 text-cyan-300 border-cyan-700' : 'bg-cyan-100 text-cyan-900 border-cyan-600') :
                  (params.scopeChannel ?? 1) === 2 ? (isDark ? 'bg-amber-950 text-amber-300 border-amber-700' : 'bg-amber-100 text-amber-900 border-amber-600') :
                  (params.scopeChannel ?? 1) === 3 ? (isDark ? 'bg-emerald-950 text-emerald-300 border-emerald-700' : 'bg-emerald-100 text-emerald-900 border-emerald-600') :
                  (isDark ? 'bg-purple-950 text-purple-300 border-purple-700' : 'bg-purple-100 text-purple-900 border-purple-600')
                }`}
              >
                {[
                  { ch: 1, name: 'CH 1 (Cyan)' },
                  { ch: 2, name: 'CH 2 (Amber)' },
                  { ch: 3, name: 'CH 3 (Emerald)' },
                  { ch: 4, name: 'CH 4 (Purple)' },
                ].map(({ ch, name }) => (
                  <option key={ch} value={ch} className="bg-slate-900 text-white font-mono">
                    {name}
                  </option>
                ))}
              </select>
            </div>

            {/* Sensed Connection Breakdown Box */}
            <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800 flex flex-col gap-1.5 text-[10px] font-mono shadow-inner text-white">
              <div className="flex justify-between items-center text-slate-300">
                <span className="text-cyan-400 font-bold">(+) Sensing:</span>
                <span className="truncate max-w-[110px] text-right font-medium text-white">
                  {posComp ? `${posComp.label} (${posPin})` : 'Disconnected'}
                </span>
              </div>
              <div className="flex justify-between items-center text-slate-400">
                <span className="text-slate-500 font-bold">(-) Ground:</span>
                <span className="truncate max-w-[110px] text-right text-slate-300">
                  {refComp ? `${refComp.label} (${refPin})` : '0V Ref'}
                </span>
              </div>
              <div className="flex justify-between items-center pt-1 border-t border-slate-800/80">
                <span className="text-slate-400">Measured V:</span>
                <span className="font-bold text-cyan-300">
                  {Math.abs(vDiff) < 0.001 ? '0.00 V' : `${vDiff >= 0 ? '+' : ''}${vDiff.toFixed(2)} V`}
                </span>
              </div>
            </div>

            {/* Quick Open Scope Button */}
            <button
              onClick={() => setShowOscilloscope(true)}
              className={`w-full py-1.5 rounded-lg font-bold text-[10px] transition flex items-center justify-center gap-1.5 shadow-sm ${
                isDark
                  ? 'bg-cyan-600/20 hover:bg-cyan-600/30 border border-cyan-500/40 text-cyan-300'
                  : 'bg-cyan-600 hover:bg-cyan-700 text-white font-bold'
              }`}
            >
              <Activity className="w-3.5 h-3.5" /> View On Scope
            </button>
          </div>
        )}

        {/* ── OP-AMP LIVE STATUS ── */}
        {kind === 'opamp' && (
          <div className="flex flex-col items-center gap-1 text-[10px] font-mono w-full">
            <div className={`flex justify-between w-full px-1 ${isDark ? 'text-slate-400' : 'text-slate-700 font-semibold'}`}>
              <span>V(out):</span>
              <span className={isDark ? 'text-cyan-400 font-bold' : 'text-blue-700 font-extrabold'}>
                {compSimState?.nodeVoltages?.['out'] !== undefined
                  ? `${compSimState.nodeVoltages['out'] >= 0 ? '+' : ''}${compSimState.nodeVoltages['out'].toFixed(2)} V`
                  : '0.00 V'}
              </span>
            </div>
            <div className={`flex justify-between w-full px-1 ${isDark ? 'text-slate-400' : 'text-slate-700 font-semibold'}`}>
              <span>V_diff:</span>
              <span className={isDark ? 'text-slate-200' : 'text-slate-900 font-bold'}>
                {((compSimState?.nodeVoltages?.['inp'] ?? 0) - (compSimState?.nodeVoltages?.['inn'] ?? 0)).toFixed(2)} V
              </span>
            </div>
          </div>
        )}

        {/* ── NE555 TIMER STATUS ── */}
        {kind === 'ic555' && (
          <div className="flex flex-col items-center gap-1 text-[10px] font-mono w-full">
            <div className="flex justify-between w-full px-1">
              <span className={isDark ? 'text-slate-400' : 'text-slate-700 font-semibold'}>OUT (Pin 3):</span>
              <span className={`font-bold ${params.timerState === 1 ? (isDark ? 'text-green-400' : 'text-green-700') : (isDark ? 'text-slate-400' : 'text-slate-600')}`}>
                {params.timerState === 1 ? 'HIGH (VCC)' : 'LOW (0V)'}
              </span>
            </div>
            <div className={`flex justify-between w-full px-1 ${isDark ? 'text-slate-400' : 'text-slate-700 font-semibold'}`}>
              <span>Discharge:</span>
              <span className={isDark ? 'text-amber-400' : 'text-amber-700 font-bold'}>
                {params.timerState === 1 ? 'OFF (High-Z)' : 'ON (0Ω GND)'}
              </span>
            </div>
          </div>
        )}

        {/* RESISTOR */}
        {kind === 'resistor' && (
          <div className={`flex items-center justify-center gap-1 text-[11px] font-mono font-semibold ${isDark ? 'text-cyan-400' : 'text-cyan-900'}`}>
            <span className={isDark ? 'text-slate-400' : 'text-slate-700 font-bold'}>R:</span>
            <input
              type="number"
              className={`w-16 px-1 py-0.5 border rounded text-center text-xs outline-none focus:border-cyan-500 font-bold ${
                isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-100 border-2 border-slate-300 text-slate-900'
              }`}
              value={params.resistance ?? 1000}
              onChange={(e) => updateComponentParams(id, { resistance: Math.max(0.1, parseFloat(e.target.value) || 1) })}
            />
            <span className={`text-[10px] font-bold ${isDark ? 'text-cyan-300' : 'text-cyan-700'}`}>({formatVal(params.resistance ?? 1000, 'Ω')})</span>
          </div>
        )}

        {/* CAPACITOR */}
        {kind === 'capacitor' && (
          <div className={`flex items-center justify-center gap-1.5 text-[11px] font-mono font-semibold ${isDark ? 'text-cyan-400' : 'text-cyan-900'}`}>
            <span className={isDark ? 'text-slate-400' : 'text-slate-700 font-bold'}>C:</span>
            <input
              type="number"
              step="any"
              className={`w-20 px-1 py-0.5 border rounded text-center text-[10px] outline-none focus:border-cyan-500 font-bold ${
                isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-100 border-2 border-slate-300 text-slate-900'
              }`}
              value={params.capacitance ?? 10e-6}
              onChange={(e) => updateComponentParams(id, { capacitance: Math.max(1e-15, parseFloat(e.target.value) || 1e-6) })}
            />
            <span className={`text-[10px] font-bold ${isDark ? 'text-cyan-300' : 'text-cyan-700'}`}>({formatVal(params.capacitance, 'F')})</span>
          </div>
        )}

        {/* INDUCTOR */}
        {kind === 'inductor' && (
          <div className={`flex items-center justify-center gap-1.5 text-[11px] font-mono font-semibold ${isDark ? 'text-cyan-400' : 'text-cyan-900'}`}>
            <span className={isDark ? 'text-slate-400' : 'text-slate-700 font-bold'}>L:</span>
            <input
              type="number"
              step="any"
              className={`w-20 px-1 py-0.5 border rounded text-center text-[10px] outline-none focus:border-cyan-500 font-bold ${
                isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-100 border-2 border-slate-300 text-slate-900'
              }`}
              value={params.inductance ?? 10e-3}
              onChange={(e) => updateComponentParams(id, { inductance: Math.max(1e-12, parseFloat(e.target.value) || 1e-3) })}
            />
            <span className={`text-[10px] font-bold ${isDark ? 'text-cyan-300' : 'text-cyan-700'}`}>({formatVal(params.inductance, 'H')})</span>
          </div>
        )}

        {/* DC VOLTAGE */}
        {kind === 'dc_voltage' && (
          <div className={`flex items-center justify-center gap-1.5 text-[11px] font-mono font-semibold ${isDark ? 'text-yellow-400' : 'text-amber-800'}`}>
            <span className={isDark ? 'text-slate-400' : 'text-slate-700 font-bold'}>V:</span>
            <input
              type="number"
              step="0.5"
              className={`w-16 px-1.5 py-0.5 border rounded text-center text-xs outline-none focus:border-yellow-500 font-bold ${
                isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-100 border-2 border-slate-300 text-slate-900'
              }`}
              value={params.voltage ?? 5.0}
              onChange={(e) => updateComponentParams(id, { voltage: parseFloat(e.target.value) || 0 })}
            />
            <span>V</span>
          </div>
        )}

        {/* TRANSFORMERS */}
        {(kind === 'transformer' || kind === 'transformer_ct') && (
          <div className={`flex flex-col gap-1 text-[10px] font-mono w-full px-2 ${isDark ? 'text-cyan-400' : 'text-cyan-800 font-semibold'}`}>
            <div className="flex items-center justify-between w-full">
              <span className={isDark ? 'text-slate-400' : 'text-slate-700 font-bold'}>Ratio (n):</span>
              <div className="flex items-center gap-1">
                <input
                  type="number"
                  step="0.1"
                  min="0.01"
                  max="100"
                  className={`w-14 px-1 py-0.5 border rounded text-center text-[10px] outline-none focus:border-cyan-500 font-bold ${
                    isDark ? 'bg-slate-950 border-slate-750 text-white' : 'bg-slate-100 border-2 border-slate-300 text-slate-900'
                  }`}
                  value={params.turnsRatio ?? (kind === 'transformer_ct' ? 2.0 : 1.0)}
                  onChange={(e) => {
                    const r = Math.max(0.01, parseFloat(e.target.value) || 1.0);
                    updateComponentParams(id, { turnsRatio: r, turnsRatio1: r / 2, turnsRatio2: r / 2 });
                  }}
                />
              </div>
            </div>
            {compSimState?.nodeRmsVoltages && (
              <div className="flex justify-between text-[9px] text-slate-400 font-bold pt-0.5">
                <span>Vp: {formatVolts(Math.abs((compSimState.nodeRmsVoltages['p1'] ?? 0) - (compSimState.nodeRmsVoltages['p2'] ?? 0)))}</span>
                <span>Vs: {formatVolts(Math.abs((compSimState.nodeRmsVoltages['s1'] ?? 0) - (compSimState.nodeRmsVoltages[kind === 'transformer_ct' ? 'ct' : 's2'] ?? 0)))}</span>
              </div>
            )}
          </div>
        )}

        {/* CURRENT SOURCE */}
        {kind === 'current_source' && (
          <div className={`flex items-center justify-center gap-1 text-[11px] font-mono font-semibold ${isDark ? 'text-amber-400' : 'text-amber-800'}`}>
            <span className={isDark ? 'text-slate-400' : 'text-slate-700 font-bold'}>I:</span>
            <input
              type="number"
              step="1"
              className={`w-14 px-1 py-0.5 border rounded text-center text-xs outline-none focus:border-amber-500 font-bold ${
                isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-100 border-2 border-slate-300 text-slate-900'
              }`}
              value={Math.round((params.current ?? 0.01) * 1000)}
              onChange={(e) => updateComponentParams(id, { current: (parseFloat(e.target.value) || 1) / 1000 })}
            />
            <span>mA</span>
          </div>
        )}

        {/* AC VOLTAGE & FUNCTION GENERATOR */}
        {(kind === 'ac_voltage' || kind === 'signal_generator') && (
          <div className={`flex flex-col gap-1 text-[10px] font-mono w-full px-2 ${isDark ? 'text-yellow-400' : 'text-amber-800 font-semibold'}`}>
            <div className="flex items-center justify-between w-full">
              <span className={isDark ? 'text-slate-400' : 'text-slate-700 font-bold'}>Amp:</span>
              <div className="flex items-center gap-1">
                <input
                  type="number"
                  step="0.5"
                  className={`w-14 px-1 py-0.5 border rounded text-center text-[10px] outline-none focus:border-yellow-500 font-bold ${
                    isDark ? 'bg-slate-950 border-slate-750 text-white' : 'bg-slate-100 border-2 border-slate-300 text-slate-900'
                  }`}
                  value={params.voltage ?? params.amplitude ?? 5.0}
                  onChange={(e) => {
                    const v = parseFloat(e.target.value) || 0;
                    updateComponentParams(id, { voltage: v, amplitude: v });
                  }}
                />
                <span>V</span>
              </div>
            </div>
            <div className="flex items-center justify-between w-full">
              <span className={isDark ? 'text-slate-400' : 'text-slate-700 font-bold'}>Freq:</span>
              <div className="flex items-center gap-1">
                <input
                  type="number"
                  step="1"
                  className={`w-14 px-1 py-0.5 border rounded text-center text-[10px] outline-none focus:border-yellow-500 font-bold ${
                    isDark ? 'bg-slate-950 border-slate-755 text-white' : 'bg-slate-100 border-2 border-slate-300 text-slate-900'
                  }`}
                  value={params.frequency ?? 10}
                  onChange={(e) => updateComponentParams(id, { frequency: Math.max(0.1, parseFloat(e.target.value) || 1) })}
                />
                <span>Hz</span>
              </div>
            </div>
          </div>
        )}

        {/* BJT (NPN / PNP) */}
        {(kind === 'bjt_npn' || kind === 'bjt_pnp') && (
          <div className={`flex items-center gap-1 text-[11px] font-mono font-semibold ${isDark ? 'text-purple-400' : 'text-purple-800'}`}>
            <span className={isDark ? 'text-slate-400' : 'text-slate-700 font-bold'}>Beta (β):</span>
            <input
              type="number"
              step="10"
              className={`w-14 px-1 py-0.5 border rounded text-center text-xs outline-none focus:border-purple-500 font-bold ${
                isDark ? 'bg-slate-950 border-slate-750 text-white' : 'bg-slate-100 border-2 border-slate-300 text-slate-900'
              }`}
              value={params.beta ?? 100}
              onChange={(e) => updateComponentParams(id, { beta: parseInt(e.target.value) || 100 })}
            />
          </div>
        )}

        {/* ZENER DIODE */}
        {kind === 'zener' && (
          <div className={`flex items-center gap-1 text-[11px] font-mono font-semibold ${isDark ? 'text-amber-400' : 'text-amber-800'}`}>
            <span className={isDark ? 'text-slate-400' : 'text-slate-700 font-bold'}>Vz:</span>
            <input
              type="number"
              step="0.5"
              className={`w-12 px-1 py-0.5 border rounded text-center text-xs outline-none focus:border-amber-500 font-bold ${
                isDark ? 'bg-slate-950 border-slate-750 text-white' : 'bg-slate-100 border-2 border-slate-300 text-slate-900'
              }`}
              value={params.zenerVoltage ?? 5.1}
              onChange={(e) => updateComponentParams(id, { zenerVoltage: parseFloat(e.target.value) || 5.1 })}
            />
            <span>V</span>
          </div>
        )}

        {/* SWITCH */}
        {kind === 'switch' && (
          <button
            onClick={() => {
              const nextClosed = !params.closed;
              updateComponentParams(id, { closed: nextClosed });
            }}
            className={`flex items-center gap-2 px-3 py-1.5 rounded text-xs font-mono border-2 transition font-bold ${
              isDark ? 'bg-slate-800 text-cyan-300 border-slate-600' : 'bg-slate-100 text-cyan-800 border-slate-300 hover:bg-slate-200'
            }`}
          >
            {params.closed ? (
              <>
                <ToggleRight className="w-4 h-4 text-green-500" /> CLOSED (0Ω)
              </>
            ) : (
              <>
                <ToggleLeft className="w-4 h-4 text-slate-400" /> OPEN (∞Ω)
              </>
            )}
          </button>
        )}

        {/* PUSHBUTTON */}
        {kind === 'pushbutton' && (
          <button
            onMouseDown={() => updateComponentParams(id, { closed: true })}
            onMouseUp={() => updateComponentParams(id, { closed: false })}
            onMouseLeave={() => updateComponentParams(id, { closed: false })}
            className={`px-3 py-1.5 rounded text-xs font-mono border-2 transition select-none font-bold ${
              params.closed
                ? 'bg-green-600/40 text-green-300 border-green-500 font-bold'
                : isDark ? 'bg-slate-800 text-slate-300 border-slate-600' : 'bg-slate-100 text-slate-800 border-slate-300 hover:bg-slate-200'
            }`}
          >
            {params.closed ? 'PRESSED' : 'HOLD TO PRESS'}
          </button>
        )}

        {/* POTENTIOMETER */}
        {kind === 'potentiometer' && (
          <div className="w-full flex flex-col gap-1 px-1">
            <div className="flex justify-between text-[10px] font-mono">
              <span className={isDark ? 'text-slate-400' : 'text-slate-700 font-bold'}>Wiper</span>
              <span className={isDark ? 'text-cyan-400 font-bold' : 'text-cyan-800 font-bold'}>{Math.round((params.wiper ?? 0.5) * 100)}%</span>
            </div>
            <input
              type="range"
              min="0"
              max="1"
              step="0.01"
              value={params.wiper ?? 0.5}
              onChange={(e) => updateComponentParams(id, { wiper: parseFloat(e.target.value) })}
              className="w-full h-1.5 bg-slate-400 rounded-lg appearance-none cursor-pointer accent-cyan-600"
            />
          </div>
        )}
      </div>

      {/* ── Color-Coded High-Contrast Terminal Handles (Rotated) ── */}
      {compPins.map((pin: PinDefinition) => {
        const rotPin = getRotatedPin(pin, rotation);
        const colorInfo = PIN_COLOR_MAP[pin.kind] || PIN_COLOR_MAP.analog;

        // Digital device unconnected input pin default value toggle
        const isDigital =
          meta?.category === 'digital' ||
          kind.startsWith('gate_') ||
          kind.startsWith('mux_') ||
          kind.startsWith('demux_') ||
          kind.startsWith('encoder_') ||
          kind.startsWith('decoder_') ||
          kind.startsWith('latch_') ||
          kind.startsWith('ff_') ||
          kind === 'counter_4bit' ||
          kind === 'clock_source' ||
          kind === 'digital_input' ||
          kind === 'digital_output' ||
          (isCustom && customDef?.pins?.some((p) => p.kind === 'digital_in' || p.kind === 'digital_out'));

        const isInputPin =
          pin.kind === 'digital_in' ||
          (isDigital &&
            pin.kind !== 'digital_out' &&
            pin.id !== 'out' &&
            pin.id !== 'y' &&
            !pin.id.startsWith('y') &&
            pin.id !== 'display');

        const isPinConnected = edges.some(
          (e) =>
            (e.source === id && (e.sourceHandle === pin.id || (!e.sourceHandle && pin.id === 'out'))) ||
            (e.target === id && (e.targetHandle === pin.id || (!e.targetHandle && pin.id === 'in')))
        );

        const lowerPinId = pin.id.toLowerCase();
        const currentPinDefault =
          params.pinDefaults?.[pin.id] ?? (lowerPinId === 'en' || lowerPinId === 'enable' ? 1 : 0);

        return (
          <div
            key={pin.id}
            style={{
              position: 'absolute',
              left: `${rotPin.x * 100}%`,
              top: `${rotPin.y * 100}%`,
              transform: 'translate(-50%, -50%)',
              pointerEvents: 'none',
            }}
            className="z-30"
          >
            {/* Terminal Handle */}
            <Handle
              id={pin.id}
              type="source"
              position={rotPin.pos}
              isConnectable={true}
              style={{
                borderColor: colorInfo.border,
                backgroundColor: colorInfo.border,
                boxShadow: `0 0 10px ${colorInfo.border}`,
                pointerEvents: 'all',
              }}
              className="w-4 h-4 rounded-full border-2 hover:scale-150 transition-all duration-150 cursor-crosshair !static"
              title={`${pin.label} [${colorInfo.label}] — Drag to connect wire`}
            />

            {/* High-Contrast Bold Micro Pin Badge */}
            <span
              style={{
                backgroundColor: colorInfo.badgeBg,
                color: colorInfo.badgeText,
                borderColor: '#ffffff50',
                pointerEvents: isDigital && isInputPin && !isPinConnected ? 'all' : 'none',
              }}
              className={`absolute text-[10px] font-mono font-black select-none whitespace-nowrap px-1.5 py-0.5 rounded-md border shadow-lg flex items-center gap-1 ${
                rotPin.x === 1 ? 'left-full ml-2 top-1/2 -translate-y-1/2' :
                rotPin.x === 0 ? 'right-full mr-2 top-1/2 -translate-y-1/2' :
                rotPin.y === 0 ? 'bottom-full mb-2 left-1/2 -translate-x-1/2' :
                'top-full mt-2 left-1/2 -translate-x-1/2'
              }`}
            >
              <span>
                {kind === 'opamp' && pin.id === 'vcc' && params.vcc !== undefined && params.vcc !== null
                  ? `${pin.label} (Int ${params.vcc >= 0 ? '+' : ''}${params.vcc}V)`
                  : kind === 'opamp' && pin.id === 'vee' && params.vee !== undefined && params.vee !== null
                  ? `${pin.label} (Int ${params.vee >= 0 ? '+' : ''}${params.vee}V)`
                  : isDigital && isPinConnected && compSimState?.logicState?.[pin.id] !== undefined
                  ? `${pin.label}=${compSimState.logicState[pin.id]}`
                  : pin.label}
              </span>

              {/* Unconnected Digital Pin Default Value Push Button */}
              {isDigital && isInputPin && !isPinConnected && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    const nextVal = currentPinDefault === 1 ? 0 : 1;
                    updateComponentParams(id, {
                      pinDefaults: {
                        ...(params.pinDefaults || {}),
                        [pin.id]: nextVal,
                      },
                    });
                  }}
                  title={`Default: ${currentPinDefault} (Click to toggle 0/1. Automatically hides when wire is connected)`}
                  style={{ pointerEvents: 'all' }}
                  className={`ml-0.5 px-1 py-0.2 rounded text-[9px] font-mono font-black border shadow-md transition-all active:scale-90 cursor-pointer ${
                    currentPinDefault === 1
                      ? 'bg-emerald-500 hover:bg-emerald-400 text-white border-emerald-300 ring-1 ring-emerald-300'
                      : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-600'
                  }`}
                >
                  {currentPinDefault}
                </button>
              )}
            </span>
          </div>
        );
      })}
    </div>
  );
});
