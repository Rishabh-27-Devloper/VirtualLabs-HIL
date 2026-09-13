// ============================================================
// VirtualLab-HIL — Custom Component (Black Box IC) Builder Modal
// ============================================================

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useCircuitStore } from '@/store/circuitStore';
import { getComponentPins } from '@/components/canvas/componentDefs';
import {
  ICON_PRESETS,
  COLOR_PRESETS,
  downloadCustomComponentJson,
  validateCustomComponentJson,
} from '@/services/customComponentService';
import type {
  CustomComponentDefinition,
  CustomComponentIconId,
  CustomComponentPin,
  PinKind,
} from '@/types/circuit';
import {
  Box, Cpu, Zap, Activity, Filter, Radio, Sliders,
  Plus, Trash2, Download, Upload, Edit3, CheckCircle2,
  AlertCircle, X, ChevronRight, Sparkles, Layers,
} from 'lucide-react';
import { logger } from '@/utils/logger';

export const CustomComponentModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
}> = ({ isOpen, onClose }) => {
  const theme = useCircuitStore((s) => s.theme);
  const isDark = theme === 'dark';

  const components = useCircuitStore((s) => s.components);
  const nodes = useCircuitStore((s) => s.nodes);
  const edges = useCircuitStore((s) => s.edges);

  const customComponents = useCircuitStore((s) => s.customComponents);
  const saveCustomComponent = useCircuitStore((s) => s.saveCustomComponent);
  const updateCustomComponent = useCircuitStore((s) => s.updateCustomComponent);
  const deleteCustomComponent = useCircuitStore((s) => s.deleteCustomComponent);
  const importCustomComponent = useCircuitStore((s) => s.importCustomComponent);

  const [activeTab, setActiveTab] = useState<'create' | 'library'>('create');
  const [editingId, setEditingId] = useState<string | null>(null);

  // Form states
  const [name, setName] = useState('My Custom IC');
  const [description, setDescription] = useState('Modular sub-circuit black box block');
  const [iconId, setIconId] = useState<CustomComponentIconId>('ic_chip');
  const [iconColor, setIconColor] = useState('cyan');
  const [pins, setPins] = useState<CustomComponentPin[]>([
    { id: 'in', label: 'IN', side: 'left', index: 0, kind: 'analog' },
    { id: 'out', label: 'OUT', side: 'right', index: 0, kind: 'analog' },
  ]);
  const [exposedPinMap, setExposedPinMap] = useState<Record<string, string>>({});
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const showToast = (type: 'success' | 'error', message: string) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 3500);
  };

  // Available internal component terminals for mapping
  const availableTerminals = useMemo(() => {
    const list: { key: string; label: string }[] = [];
    for (const [compId, comp] of Object.entries(components)) {
      const compPins = getComponentPins(comp.kind, comp.params);
      for (const p of compPins) {
        list.push({
          key: `${compId}:${p.id}`,
          label: `${comp.label || comp.kind} (${p.label})`,
        });
      }
    }
    return list;
  }, [components]);

  // Reset or load editing component
  useEffect(() => {
    if (editingId) {
      const existing = customComponents.find((c) => c.id === editingId);
      if (existing) {
        setName(existing.name);
        setDescription(existing.description);
        setIconId(existing.iconId);
        setIconColor(existing.iconColor);
        setPins([...existing.pins]);
        setExposedPinMap({ ...existing.exposedPinMap });
        setActiveTab('create');
      }
    }
  }, [editingId, customComponents]);

  // Auto-fill pin mappings if empty
  useEffect(() => {
    if (availableTerminals.length > 0) {
      setExposedPinMap((prev) => {
        const next = { ...prev };
        pins.forEach((pin, i) => {
          if (!next[pin.id] && availableTerminals[i % availableTerminals.length]) {
            next[pin.id] = availableTerminals[i % availableTerminals.length].key;
          }
        });
        return next;
      });
    }
  }, [pins, availableTerminals]);

  if (!isOpen) return null;

  const handleAddPin = () => {
    const newIdx = pins.length + 1;
    const newId = `pin_${Date.now().toString(36).slice(-4)}`;
    const newPin: CustomComponentPin = {
      id: newId,
      label: `IO${newIdx}`,
      side: newIdx % 2 === 1 ? 'left' : 'right',
      index: Math.floor(pins.length / 2),
      kind: 'analog',
    };
    setPins([...pins, newPin]);
    if (availableTerminals.length > 0) {
      setExposedPinMap((prev) => ({
        ...prev,
        [newId]: availableTerminals[Math.min(pins.length, availableTerminals.length - 1)].key,
      }));
    }
  };

  const handleRemovePin = (pinId: string) => {
    setPins(pins.filter((p) => p.id !== pinId));
    setExposedPinMap((prev) => {
      const next = { ...prev };
      delete next[pinId];
      return next;
    });
  };

  const handleUpdatePin = (pinId: string, updates: Partial<CustomComponentPin>) => {
    setPins(pins.map((p) => (p.id === pinId ? { ...p, ...updates } : p)));
  };

  const handleSave = () => {
    if (!name.trim()) {
      showToast('error', 'Component name cannot be empty');
      return;
    }
    if (pins.length === 0) {
      showToast('error', 'Component must have at least one exposed pin');
      return;
    }

    // Capture snapshot of current canvas circuit
    const defId = editingId || `custom_${Date.now()}`;
    const def: CustomComponentDefinition = {
      id: defId,
      name: name.trim(),
      description: description.trim(),
      iconId,
      iconColor,
      pins,
      internalNodes: nodes,
      internalEdges: edges,
      internalComponents: components,
      exposedPinMap,
      createdAt: editingId ? (customComponents.find(c => c.id === editingId)?.createdAt || Date.now()) : Date.now(),
      updatedAt: Date.now(),
      version: 1,
    };

    if (editingId) {
      updateCustomComponent(defId, def);
      showToast('success', `Updated component "${def.name}"`);
      setEditingId(null);
    } else {
      saveCustomComponent(def);
      showToast('success', `Created custom component "${def.name}" with ${pins.length} pins`);
    }

    setActiveTab('library');
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      const res = validateCustomComponentJson(content);
      if (res.valid && res.data) {
        importCustomComponent(content);
        showToast('success', `Imported "${res.data.name}" successfully!`);
      } else {
        showToast('error', `Import failed: ${res.error}`);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const selectedColorDef = COLOR_PRESETS.find((c) => c.id === iconColor) || COLOR_PRESETS[0];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-150">
      <div
        className={`w-full max-w-4xl max-h-[92vh] flex flex-col rounded-2xl border shadow-2xl overflow-hidden transition-colors ${
          isDark ? 'bg-slate-900 border-slate-750 text-slate-100' : 'bg-white border-slate-200 text-slate-900'
        }`}
      >
        {/* Header */}
        <div className={`flex items-center justify-between px-6 py-4 border-b ${isDark ? 'border-slate-800 bg-slate-950/60' : 'border-slate-200 bg-slate-50'}`}>
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-cyan-600 to-blue-600 flex items-center justify-center text-white shadow-md shadow-cyan-500/20">
              <Box className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold tracking-tight flex items-center gap-2">
                Custom Component (Black Box IC) Builder
                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-cyan-500/20 text-cyan-400 border border-cyan-500/30">
                  v1.4
                </span>
              </h2>
              <p className="text-[11px] text-slate-400">
                Package any circuit sub-system into a reusable multi-pin IC chip saved in your browser
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Tabs */}
            <div className={`flex items-center p-1 rounded-lg border text-xs font-semibold ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-200 border-slate-300'}`}>
              <button
                onClick={() => { setActiveTab('create'); setEditingId(null); }}
                className={`px-3 py-1 rounded-md transition ${activeTab === 'create' ? 'bg-cyan-600 text-white shadow-sm' : 'text-slate-400 hover:text-slate-200'}`}
              >
                {editingId ? 'Edit IC' : 'Design IC'}
              </button>
              <button
                onClick={() => setActiveTab('library')}
                className={`px-3 py-1 rounded-md transition ${activeTab === 'library' ? 'bg-cyan-600 text-white shadow-sm' : 'text-slate-400 hover:text-slate-200'}`}
              >
                Library ({customComponents.length})
              </button>
            </div>

            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Toast Notification */}
        {toast && (
          <div
            className={`px-4 py-2 text-xs font-semibold flex items-center gap-2 animate-in slide-in-from-top-2 duration-150 ${
              toast.type === 'success'
                ? 'bg-emerald-500/20 text-emerald-300 border-b border-emerald-500/30'
                : 'bg-rose-500/20 text-rose-300 border-b border-rose-500/30'
            }`}
          >
            {toast.type === 'success' ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
            <span>{toast.message}</span>
          </div>
        )}

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto p-6 custom-scrollbar">
          {activeTab === 'create' ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Left Column: Form Settings (7 cols) */}
              <div className="lg:col-span-7 space-y-4">
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">
                      Component Name
                    </label>
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g., Inverting Amplifier, Astable Timer..."
                      className={`w-full px-3 py-1.5 rounded-lg border text-xs outline-none focus:border-cyan-500 transition ${
                        isDark ? 'bg-slate-950 border-slate-750 text-slate-100' : 'bg-white border-slate-300 text-slate-900'
                      }`}
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">
                      Description
                    </label>
                    <input
                      type="text"
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="Brief note about function, parameters, or pinout..."
                      className={`w-full px-3 py-1.5 rounded-lg border text-xs outline-none focus:border-cyan-500 transition ${
                        isDark ? 'bg-slate-950 border-slate-750 text-slate-100' : 'bg-white border-slate-300 text-slate-900'
                      }`}
                    />
                  </div>
                </div>

                {/* Preset Icon Picker */}
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Choose IC Package Icon Preset
                  </label>
                  <div className="grid grid-cols-4 gap-2">
                    {ICON_PRESETS.map((p) => {
                      const isSelected = iconId === p.id;
                      return (
                        <button
                          key={p.id}
                          onClick={() => setIconId(p.id)}
                          className={`p-2 rounded-xl border flex flex-col items-center gap-1 transition text-center ${
                            isSelected
                              ? 'bg-cyan-500/20 border-cyan-500 text-cyan-300 shadow-md ring-1 ring-cyan-500/50'
                              : isDark
                              ? 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                              : 'bg-slate-100 border-slate-200 text-slate-700 hover:bg-slate-200'
                          }`}
                        >
                          {p.id === 'ic_chip' && <Cpu className="w-5 h-5" />}
                          {p.id === 'black_box' && <Box className="w-5 h-5" />}
                          {p.id === 'opamp_sym' && <Zap className="w-5 h-5" />}
                          {p.id === 'amplifier' && <Activity className="w-5 h-5" />}
                          {p.id === 'filter' && <Filter className="w-5 h-5" />}
                          {p.id === 'logic_block' && <Layers className="w-5 h-5" />}
                          {p.id === 'mcu' && <Radio className="w-5 h-5" />}
                          {p.id === 'power_module' && <Sliders className="w-5 h-5" />}
                          <span className="text-[10px] font-bold leading-tight truncate w-full">{p.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Color Theme */}
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Accent Color Theme
                  </label>
                  <div className="flex items-center gap-2">
                    {COLOR_PRESETS.map((c) => (
                      <button
                        key={c.id}
                        onClick={() => setIconColor(c.id)}
                        className={`w-6 h-6 rounded-full border-2 transition-transform ${
                          iconColor === c.id ? 'scale-125 border-white shadow-lg' : 'border-transparent opacity-75 hover:opacity-100'
                        }`}
                        style={{ backgroundColor: c.accent }}
                        title={c.label}
                      />
                    ))}
                  </div>
                </div>

                {/* Exposed Pins Setup */}
                <div className="pt-2 border-t border-slate-800/60">
                  <div className="flex items-center justify-between mb-2">
                    <div>
                      <h4 className="text-xs font-bold text-slate-200">Exposed Package Pins ({pins.length})</h4>
                      <p className="text-[10px] text-slate-400">Map internal circuit points to external IC pins</p>
                    </div>
                    <button
                      onClick={handleAddPin}
                      className="flex items-center gap-1 px-2 py-1 rounded bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold transition shadow-sm"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Pin</span>
                    </button>
                  </div>

                  <div className="space-y-2 max-h-56 overflow-y-auto pr-1 custom-scrollbar">
                    {pins.map((pin) => (
                      <div
                        key={pin.id}
                        className={`p-2 rounded-lg border flex items-center gap-2 text-xs ${
                          isDark ? 'bg-slate-950/70 border-slate-800' : 'bg-slate-100 border-slate-300'
                        }`}
                      >
                        {/* Pin label */}
                        <div className="w-16">
                          <input
                            type="text"
                            value={pin.label}
                            onChange={(e) => handleUpdatePin(pin.id, { label: e.target.value.toUpperCase() })}
                            className={`w-full px-1.5 py-0.5 rounded border text-[11px] font-mono font-bold text-center ${
                              isDark ? 'bg-slate-900 border-slate-700 text-cyan-300' : 'bg-white border-slate-300 text-cyan-800'
                            }`}
                            placeholder="NAME"
                          />
                        </div>

                        {/* Side selector */}
                        <select
                          value={pin.side}
                          onChange={(e) => handleUpdatePin(pin.id, { side: e.target.value as any })}
                          className={`px-1.5 py-0.5 rounded border text-[10px] font-mono ${
                            isDark ? 'bg-slate-900 border-slate-700 text-slate-300' : 'bg-white border-slate-300'
                          }`}
                        >
                          <option value="left">Left</option>
                          <option value="right">Right</option>
                          <option value="top">Top</option>
                          <option value="bottom">Bottom</option>
                        </select>

                        {/* Kind selector */}
                        <select
                          value={pin.kind}
                          onChange={(e) => handleUpdatePin(pin.id, { kind: e.target.value as any })}
                          className={`px-1.5 py-0.5 rounded border text-[10px] font-mono ${
                            isDark ? 'bg-slate-900 border-slate-700 text-slate-300' : 'bg-white border-slate-300'
                          }`}
                        >
                          <option value="analog">Analog</option>
                          <option value="digital_in">Digital In</option>
                          <option value="digital_out">Digital Out</option>
                          <option value="power">Power</option>
                          <option value="ground">Ground</option>
                        </select>

                        {/* Internal Terminal Mapping */}
                        <select
                          value={exposedPinMap[pin.id] || ''}
                          onChange={(e) => setExposedPinMap({ ...exposedPinMap, [pin.id]: e.target.value })}
                          className={`flex-1 px-1.5 py-0.5 rounded border text-[10px] font-mono truncate ${
                            isDark ? 'bg-slate-900 border-slate-700 text-amber-300' : 'bg-white border-slate-300 text-amber-700'
                          }`}
                        >
                          <option value="">-- Connect to --</option>
                          {availableTerminals.map((t) => (
                            <option key={t.key} value={t.key}>
                              {t.label}
                            </option>
                          ))}
                        </select>

                        {/* Delete pin */}
                        <button
                          onClick={() => handleRemovePin(pin.id)}
                          className="p-1 rounded text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition"
                          title="Remove Pin"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Right Column: Live Visual IC Preview & Action (5 cols) */}
              <div className="lg:col-span-5 flex flex-col justify-between space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-2">
                    Live IC Package Preview
                  </label>

                  {/* Visual IC Box */}
                  <div
                    className={`relative w-full rounded-2xl border-2 p-4 flex flex-col items-center justify-center min-h-[260px] shadow-2xl transition-all ${
                      selectedColorDef.bg
                    } ${selectedColorDef.border}`}
                  >
                    {/* Top Notch (Standard Dual In-line IC Package) */}
                    <div className="absolute top-0 w-8 h-2.5 bg-slate-950 border-b border-x border-slate-700 rounded-b-md" />

                    {/* Left Pins visual */}
                    <div className="absolute left-0 inset-y-6 flex flex-col justify-around">
                      {pins.filter(p => p.side === 'left').map(p => (
                        <div key={p.id} className="flex items-center">
                          <div className="w-3 h-1.5 bg-amber-400 rounded-l-sm shadow-sm" />
                          <span className="text-[9px] font-mono font-bold text-slate-300 pl-1">{p.label}</span>
                        </div>
                      ))}
                    </div>

                    {/* Right Pins visual */}
                    <div className="absolute right-0 inset-y-6 flex flex-col justify-around items-end">
                      {pins.filter(p => p.side === 'right').map(p => (
                        <div key={p.id} className="flex items-center">
                          <span className="text-[9px] font-mono font-bold text-slate-300 pr-1">{p.label}</span>
                          <div className="w-3 h-1.5 bg-amber-400 rounded-r-sm shadow-sm" />
                        </div>
                      ))}
                    </div>

                    {/* Center IC Label & Icon */}
                    <div className="flex flex-col items-center gap-1.5 px-4 text-center">
                      <div
                        className="w-12 h-12 rounded-xl border flex items-center justify-center shadow-lg transition-transform"
                        style={{ backgroundColor: `${selectedColorDef.accent}20`, borderColor: selectedColorDef.accent }}
                      >
                        {iconId === 'ic_chip' && <Cpu className="w-6 h-6" style={{ color: selectedColorDef.accent }} />}
                        {iconId === 'black_box' && <Box className="w-6 h-6" style={{ color: selectedColorDef.accent }} />}
                        {iconId === 'opamp_sym' && <Zap className="w-6 h-6" style={{ color: selectedColorDef.accent }} />}
                        {iconId === 'amplifier' && <Activity className="w-6 h-6" style={{ color: selectedColorDef.accent }} />}
                        {iconId === 'filter' && <Filter className="w-6 h-6" style={{ color: selectedColorDef.accent }} />}
                        {iconId === 'logic_block' && <Layers className="w-6 h-6" style={{ color: selectedColorDef.accent }} />}
                        {iconId === 'mcu' && <Radio className="w-6 h-6" style={{ color: selectedColorDef.accent }} />}
                        {iconId === 'power_module' && <Sliders className="w-6 h-6" style={{ color: selectedColorDef.accent }} />}
                      </div>

                      <div className="font-bold text-sm font-mono tracking-tight text-white drop-shadow">
                        {name || 'Custom Component'}
                      </div>
                      <div className="text-[10px] text-slate-400 line-clamp-2 max-w-[200px]">
                        {description || 'Modular Sub-circuit'}
                      </div>
                      <div className="text-[9px] font-mono px-2 py-0.5 rounded-full bg-slate-950/80 border border-slate-800 text-slate-400 mt-1">
                        {Object.keys(components).length} parts · {edges.length} wires internal
                      </div>
                    </div>
                  </div>
                </div>

                {/* Save CTA */}
                <div className="pt-4 border-t border-slate-800 flex items-center gap-3">
                  <button
                    onClick={handleSave}
                    className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-bold text-xs shadow-lg shadow-cyan-500/25 transition transform active:scale-95"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>{editingId ? 'Update Component' : 'Save as Custom Component'}</span>
                  </button>
                  {editingId && (
                    <button
                      onClick={() => setEditingId(null)}
                      className="px-3 py-2.5 rounded-xl border border-slate-700 text-slate-400 hover:text-white text-xs font-semibold transition"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </div>
            </div>
          ) : (
            /* Library Tab */
            <div className="space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                <div>
                  <h3 className="text-sm font-bold text-slate-200">Your Saved Components ({customComponents.length})</h3>
                  <p className="text-[11px] text-slate-400">Reusable sub-circuits saved in your browser storage</p>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleImportFile}
                    accept=".json"
                    className="hidden"
                  />
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-700 hover:border-slate-500 text-slate-300 text-xs font-semibold transition"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Import JSON</span>
                  </button>
                  <button
                    onClick={() => { setActiveTab('create'); setEditingId(null); }}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold transition shadow-sm"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>New Component</span>
                  </button>
                </div>
              </div>

              {customComponents.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 text-slate-400 gap-3 text-center">
                  <Box className="w-12 h-12 stroke-1 opacity-40 text-cyan-400" />
                  <div>
                    <h4 className="font-bold text-slate-300">No Custom Components Yet</h4>
                    <p className="text-xs max-w-sm mt-1">
                      Build any circuit on the canvas, switch to the "Design IC" tab, and save it as a reusable building block!
                    </p>
                  </div>
                  <button
                    onClick={() => setActiveTab('create')}
                    className="mt-2 px-3 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold"
                  >
                    Create Your First IC
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {customComponents.map((item) => {
                    const colorDef = COLOR_PRESETS.find((c) => c.id === item.iconColor) || COLOR_PRESETS[0];
                    return (
                      <div
                        key={item.id}
                        className={`rounded-xl border p-4 flex flex-col justify-between gap-3 shadow-md transition hover:border-cyan-500/50 ${
                          isDark ? 'bg-slate-950/70 border-slate-800' : 'bg-white border-slate-200'
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          <div
                            className="w-10 h-10 rounded-lg border flex items-center justify-center shrink-0 shadow"
                            style={{ backgroundColor: `${colorDef.accent}20`, borderColor: colorDef.accent }}
                          >
                            <Cpu className="w-5 h-5" style={{ color: colorDef.accent }} />
                          </div>
                          <div className="min-w-0 flex-1">
                            <h4 className="text-xs font-bold text-slate-200 truncate">{item.name}</h4>
                            <p className="text-[10px] text-slate-400 line-clamp-2 mt-0.5">{item.description}</p>
                            <div className="flex items-center gap-2 mt-1.5 text-[9px] font-mono text-slate-400">
                              <span className="px-1.5 py-0.2 rounded bg-slate-900 border border-slate-800 text-cyan-400">
                                {item.pins.length} PINS
                              </span>
                              <span>{Object.keys(item.internalComponents || {}).length} parts</span>
                            </div>
                          </div>
                        </div>

                        {/* Actions */}
                        <div className="flex items-center justify-between pt-2 border-t border-slate-800/60 text-xs">
                          <div className="flex items-center gap-1">
                            <button
                              onClick={() => setEditingId(item.id)}
                              className="p-1.5 rounded text-slate-400 hover:text-cyan-400 hover:bg-cyan-500/10 transition"
                              title="Edit Component"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => downloadCustomComponentJson(item)}
                              className="p-1.5 rounded text-slate-400 hover:text-emerald-400 hover:bg-emerald-500/10 transition"
                              title="Export JSON"
                            >
                              <Download className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => deleteCustomComponent(item.id)}
                              className="p-1.5 rounded text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition"
                              title="Delete Component"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <button
                            onClick={() => {
                              useCircuitStore.getState().addComponent(item.id as any, { x: 300, y: 200 });
                              onClose();
                            }}
                            className="px-2.5 py-1 rounded bg-cyan-600/20 hover:bg-cyan-600/30 text-cyan-300 border border-cyan-500/40 font-semibold text-[11px] transition"
                          >
                            + Place on Canvas
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
