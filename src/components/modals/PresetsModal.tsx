// ============================================================
// VirtualLab-HIL — Laboratory Presets & Interactive Tutorials Modal
// ============================================================

import React, { useState, useMemo } from 'react';
import { useCircuitStore } from '@/store/circuitStore';
import { PRESET_CIRCUITS, type PresetDefinition } from '@/data/presetCircuits';
import {
  FlaskConical, Search, X, CheckCircle2, BookOpen, Play,
  ChevronDown, ChevronUp, Sparkles, Sliders, Activity, Cpu, Zap,
  ArrowRight, Info
} from 'lucide-react';

type CategoryFilter = 'all' | 'rc' | 'diode' | 'bjt' | 'mosfet' | 'opamp' | 'digital';

export const PresetsModal: React.FC = () => {
  const show = useCircuitStore((s) => s.showPresetsModal);
  const setShow = useCircuitStore((s) => s.setShowPresetsModal);
  const loadPreset = useCircuitStore((s) => s.loadPreset);
  const showToast = useCircuitStore((s) => s.showToast);
  const components = useCircuitStore((s) => s.components);
  const theme = useCircuitStore((s) => s.theme);
  const isDark = theme === 'dark';

  const [search, setSearch] = useState('');
  const [selectedCat, setSelectedCat] = useState<CategoryFilter>('all');
  const [expandedTheoryId, setExpandedTheoryId] = useState<string | null>(null);

  const categories: { id: CategoryFilter; label: string; count: number }[] = useMemo(() => {
    const all = Object.values(PRESET_CIRCUITS);
    return [
      { id: 'all', label: 'All Labs', count: all.length },
      { id: 'rc', label: 'RC Filters', count: all.filter((p) => p.id.startsWith('rc_')).length },
      { id: 'diode', label: 'Diodes & Power', count: all.filter((p) => p.id.includes('diode') || p.id.includes('zener') || p.id.includes('rectifier')).length },
      { id: 'bjt', label: 'BJT Transistors', count: all.filter((p) => p.id.startsWith('bjt_')).length },
      { id: 'mosfet', label: 'MOSFETs & CMOS', count: all.filter((p) => p.id.includes('mosfet') || p.id.includes('cmos')).length },
      { id: 'opamp', label: 'Op-Amps & Active', count: all.filter((p) => p.id.startsWith('opamp_')).length },
      { id: 'digital', label: 'Digital Logic', count: all.filter((p) => p.category === 'digital').length },
    ];
  }, []);

  const filteredPresets = useMemo(() => {
    return Object.values(PRESET_CIRCUITS).filter((p) => {
      // Category filter
      if (selectedCat === 'rc' && !p.id.startsWith('rc_')) return false;
      if (selectedCat === 'diode' && !(p.id.includes('diode') || p.id.includes('zener') || p.id.includes('rectifier'))) return false;
      if (selectedCat === 'bjt' && !p.id.startsWith('bjt_')) return false;
      if (selectedCat === 'mosfet' && !(p.id.includes('mosfet') || p.id.includes('cmos'))) return false;
      if (selectedCat === 'opamp' && !p.id.startsWith('opamp_')) return false;
      if (selectedCat === 'digital' && p.category !== 'digital') return false;

      // Text search
      if (!search.trim()) return true;
      const q = search.toLowerCase();
      const inName = p.name.toLowerCase().includes(q);
      const inDesc = p.description.toLowerCase().includes(q);
      const inTags = p.tags?.some((t) => t.toLowerCase().includes(q));
      return inName || inDesc || inTags;
    });
  }, [selectedCat, search]);

  if (!show) return null;

  const handleSelectPreset = (preset: PresetDefinition) => {
    const hasExistingParts = Object.keys(components).length > 1;
    if (hasExistingParts) {
      const ok = window.confirm(`Load "${preset.name}"? Your current canvas will be replaced (a snapshot is saved in Undo history).`);
      if (!ok) return;
    }
    loadPreset(preset.id);
    setShow(false);
    showToast(`Loaded laboratory experiment: ${preset.name}`, 'success');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-4 animate-in fade-in duration-150">
      <div
        className={`w-full max-w-5xl h-[88vh] rounded-2xl border shadow-2xl flex flex-col overflow-hidden animate-in zoom-in-95 duration-200 ${
          isDark ? 'bg-slate-900 border-slate-750 text-slate-100 shadow-cyan-950/20' : 'bg-white border-slate-200 text-slate-900 shadow-2xl'
        }`}
      >
        {/* ── Header ── */}
        <div className={`p-4 border-b flex items-center justify-between shrink-0 ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-gradient-to-tr from-cyan-600 to-blue-600 text-white shadow-md shadow-cyan-500/20">
              <FlaskConical className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold tracking-tight">Standard Laboratory Presets & Tutorials</h2>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-cyan-500/15 text-cyan-400 border border-cyan-500/30">
                  {Object.keys(PRESET_CIRCUITS).length} Verified Labs
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Pre-wired, production-verified circuit experiments with interactive guides, formulas, and expected waveforms.
              </p>
            </div>
          </div>
          <button
            onClick={() => setShow(false)}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
            title="Close Presets"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* ── Search & Filter Controls ── */}
        <div className={`p-3 border-b flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 shrink-0 ${isDark ? 'bg-slate-900/80 border-slate-800' : 'bg-slate-100/70 border-slate-200'}`}>
          {/* Categories */}
          <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-hide py-0.5">
            {categories.map((c) => (
              <button
                key={c.id}
                onClick={() => setSelectedCat(c.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition flex items-center gap-1.5 ${
                  selectedCat === c.id
                    ? 'bg-cyan-600 text-white shadow-sm shadow-cyan-600/30'
                    : isDark
                    ? 'bg-slate-800 text-slate-400 hover:text-slate-200 hover:bg-slate-750'
                    : 'bg-white text-slate-600 hover:text-slate-900 border border-slate-200'
                }`}
              >
                <span>{c.label}</span>
                <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${selectedCat === c.id ? 'bg-cyan-700 text-white' : 'bg-slate-700/50 text-slate-400'}`}>
                  {c.count}
                </span>
              </button>
            ))}
          </div>

          {/* Search Box */}
          <div className="relative w-full md:w-72 shrink-0">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              placeholder="Search experiments, tags, parts..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className={`w-full pl-9 pr-3 py-1.5 rounded-lg text-xs border outline-none transition ${
                isDark ? 'bg-slate-950 border-slate-750 text-slate-100 focus:border-cyan-500' : 'bg-white border-slate-300 text-slate-900 focus:border-cyan-500'
              }`}
            />
          </div>
        </div>

        {/* ── Preset Grid ── */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {filteredPresets.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center text-slate-400">
              <FlaskConical className="w-10 h-10 mb-2 stroke-[1.5] text-slate-500" />
              <p className="text-sm font-semibold">No lab experiments matched your search</p>
              <p className="text-xs mt-1">Try another category or clear the search keywords.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {filteredPresets.map((preset) => {
                const isTheoryOpen = expandedTheoryId === preset.id;
                const compCount = Object.keys(preset.data.components).length;
                const edgeCount = preset.data.edges.length;

                return (
                  <div
                    key={preset.id}
                    className={`rounded-xl border p-4 flex flex-col justify-between transition-all duration-200 group ${
                      isDark
                        ? 'bg-slate-950/60 border-slate-800 hover:border-cyan-500/50 hover:bg-slate-950'
                        : 'bg-white border-slate-200 hover:border-cyan-500 hover:shadow-md'
                    }`}
                  >
                    <div>
                      {/* Top Badges */}
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span
                            className={`text-[10px] font-semibold px-2 py-0.5 rounded uppercase tracking-wider ${
                              preset.difficulty === 'Beginner'
                                ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                                : preset.difficulty === 'Advanced'
                                ? 'bg-purple-500/15 text-purple-400 border border-purple-500/30'
                                : 'bg-blue-500/15 text-blue-400 border border-blue-500/30'
                            }`}
                          >
                            {preset.difficulty || 'Standard'}
                          </span>
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-500/15 text-slate-400 border border-slate-500/20">
                            {preset.category}
                          </span>
                        </div>
                        <span className="text-[11px] font-mono text-slate-400">
                          {compCount} parts · {edgeCount} wires
                        </span>
                      </div>

                      {/* Title & Description */}
                      <h3 className="text-sm font-bold tracking-tight text-slate-100 group-hover:text-cyan-400 transition-colors">
                        {preset.name}
                      </h3>
                      <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                        {preset.description}
                      </p>

                      {/* Tags */}
                      {preset.tags && preset.tags.length > 0 && (
                        <div className="flex items-center gap-1.5 mt-2.5 flex-wrap">
                          {preset.tags.map((tag) => (
                            <span
                              key={tag}
                              className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-cyan-950/60 text-cyan-300 border border-cyan-800/40"
                            >
                              #{tag}
                            </span>
                          ))}
                        </div>
                      )}

                      {/* Theory / Collapsible Details */}
                      {preset.theory && (
                        <div className="mt-3">
                          <button
                            onClick={() => setExpandedTheoryId(isTheoryOpen ? null : preset.id)}
                            className="flex items-center gap-1 text-[11px] font-medium text-cyan-400 hover:text-cyan-300 transition"
                          >
                            <BookOpen className="w-3 h-3" />
                            <span>{isTheoryOpen ? 'Hide Lab Theory & Formulas' : 'View Lab Theory & Formulas'}</span>
                            {isTheoryOpen ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                          </button>

                          {isTheoryOpen && (
                            <div className="mt-2 p-2.5 rounded-lg bg-slate-900/90 border border-slate-800 text-[11px] space-y-2 animate-in fade-in duration-150">
                              <div>
                                <span className="font-semibold text-slate-200">Theory Overview: </span>
                                <span className="text-slate-400">{preset.theory.overview}</span>
                              </div>
                              {preset.theory.formulas && preset.theory.formulas.length > 0 && (
                                <div className="space-y-1">
                                  <span className="font-semibold text-slate-200">Key Governing Formulas:</span>
                                  {preset.theory.formulas.map((f, i) => (
                                    <div key={i} className="font-mono text-[10px] text-amber-300 bg-slate-950/60 p-1 rounded border border-slate-800/50">
                                      {f}
                                    </div>
                                  ))}
                                </div>
                              )}
                              <div>
                                <span className="font-semibold text-emerald-400">Expected Observations: </span>
                                <span className="text-slate-300">{preset.theory.expectedResults}</span>
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Bottom Load Button */}
                    <div className="mt-4 pt-3 border-t border-slate-800/60 flex items-center justify-between">
                      <span className="text-[10px] text-slate-500 font-mono">ID: {preset.id}</span>
                      <button
                        onClick={() => handleSelectPreset(preset)}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-semibold text-xs shadow-md shadow-cyan-600/30 transition transform active:scale-95"
                      >
                        <Play className="w-3 h-3 fill-current" />
                        <span>Load Experiment</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
