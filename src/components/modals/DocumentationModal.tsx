// ============================================================
// VirtualLab-HIL — In-App Interactive Documentation & User Manual Modal
// ============================================================

import React, { useState } from 'react';
import { useCircuitStore } from '@/store/circuitStore';
import { PRESET_CIRCUITS } from '@/data/presetCircuits';
import {
  BookOpen, Search, X, Layers, Play, Activity, Cpu, Sparkles,
  Box, Radio, Sliders, Zap, CheckCircle2, AlertTriangle, AlertCircle,
  HelpCircle, ExternalLink, Key, Terminal, ArrowRight, Table2,
  LineChart, RotateCcw, ShieldCheck, Gauge, FlaskConical, MousePointer
} from 'lucide-react';

type DocSection =
  | 'quickstart'
  | 'schematics'
  | 'simulation'
  | 'instruments'
  | 'tutorials'
  | 'custom_ic'
  | 'ai_synthesis'
  | 'hil'
  | 'components'
  | 'diagnostics'
  | 'shortcuts';

export const DocumentationModal: React.FC = () => {
  const show = useCircuitStore((s) => s.showDocumentationModal);
  const setShow = useCircuitStore((s) => s.setShowDocumentationModal);
  const loadPreset = useCircuitStore((s) => s.loadPreset);
  const showToast = useCircuitStore((s) => s.showToast);
  const theme = useCircuitStore((s) => s.theme);
  const isDark = theme === 'dark';

  const [activeSection, setActiveSection] = useState<DocSection>('quickstart');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTutorialId, setSelectedTutorialId] = useState<string>('rc_low_pass_filter');

  if (!show) return null;

  const sections: { id: DocSection; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'quickstart', label: '1. Quick Start & Workspace Tour', icon: Sparkles },
    { id: 'schematics', label: '2. Schematic Capture & Wiring', icon: MousePointer },
    { id: 'simulation', label: '3. Simulation Engine & Performance', icon: Zap },
    { id: 'instruments', label: '4. Virtual Instruments Suite', icon: Activity },
    { id: 'tutorials', label: '5. Lab Presets & Walkthroughs', icon: FlaskConical },
    { id: 'custom_ic', label: '6. Custom Component (IC) Builder', icon: Box },
    { id: 'ai_synthesis', label: '7. Gemini AI Circuit Assistant', icon: Sparkles },
    { id: 'hil', label: '8. Hardware-in-the-Loop (ESP32)', icon: Radio },
    { id: 'components', label: '9. 45+ Component Encyclopedia', icon: Layers },
    { id: 'diagnostics', label: '10. ERC Rules & Troubleshooting', icon: AlertTriangle },
    { id: 'shortcuts', label: '11. Keyboard Shortcuts & Gestures', icon: Key },
  ];

  const handleLaunchLab = (presetId: string) => {
    loadPreset(presetId);
    setShow(false);
    showToast(`Loaded laboratory experiment: ${PRESET_CIRCUITS[presetId]?.name}`, 'success');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-3 sm:p-5 animate-in fade-in duration-150">
      <div
        className={`w-full max-w-6xl h-[92vh] rounded-2xl border shadow-2xl flex flex-col overflow-hidden animate-in zoom-in-95 duration-200 ${
          isDark ? 'bg-slate-900 border-slate-750 text-slate-100 shadow-cyan-950/30' : 'bg-white border-slate-200 text-slate-900 shadow-2xl'
        }`}
      >
        {/* ── Header ── */}
        <div className={`p-4 border-b flex items-center justify-between shrink-0 ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-gradient-to-tr from-cyan-600 to-blue-600 text-white shadow-md shadow-cyan-500/20">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold tracking-tight">VirtualLab-HIL Documentation & User Manual</h2>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-cyan-500/15 text-cyan-400 border border-cyan-500/30 font-semibold">
                  v1.4.0 Mixed-Signal
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Comprehensive guide to mixed-signal simulation, virtual instruments, custom IC packaging, and ESP32 HIL.
              </p>
            </div>
          </div>
          <button
            onClick={() => setShow(false)}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
            title="Close Manual (Esc)"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* ── Main Container: Sidebar + Content ── */}
        <div className="flex-1 flex overflow-hidden">
          {/* Navigation Sidebar */}
          <div className={`w-64 border-r flex flex-col shrink-0 ${isDark ? 'bg-slate-950/70 border-slate-800' : 'bg-slate-100/60 border-slate-200'}`}>
            <div className="p-2.5 border-b border-inherit">
              <div className="relative">
                <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-slate-400" />
                <input
                  type="text"
                  placeholder="Filter manual..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className={`w-full pl-8 pr-2.5 py-1.5 rounded-lg text-xs border outline-none transition ${
                    isDark ? 'bg-slate-900 border-slate-750 text-slate-200 focus:border-cyan-500' : 'bg-white border-slate-300 text-slate-900'
                  }`}
                />
              </div>
            </div>

            <nav className="flex-1 overflow-y-auto p-2 space-y-1 custom-scrollbar">
              {sections
                .filter((s) => !searchQuery.trim() || s.label.toLowerCase().includes(searchQuery.toLowerCase()))
                .map((sec) => {
                  const Icon = sec.icon;
                  const isActive = activeSection === sec.id;
                  return (
                    <button
                      key={sec.id}
                      onClick={() => setActiveSection(sec.id)}
                      className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold transition text-left ${
                        isActive
                          ? 'bg-cyan-600 text-white shadow-sm shadow-cyan-600/30'
                          : isDark
                          ? 'text-slate-400 hover:text-slate-200 hover:bg-slate-850'
                          : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200'
                      }`}
                    >
                      <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-cyan-500'}`} />
                      <span className="truncate">{sec.label}</span>
                    </button>
                  );
                })}
            </nav>

            <div className={`p-3 border-t text-[11px] font-mono text-slate-500 ${isDark ? 'border-slate-800' : 'border-slate-200'}`}>
              VirtualLab Engine: MNA + ZOH
            </div>
          </div>

          {/* Content Area */}
          <div className="flex-1 overflow-y-auto p-6 space-y-6 custom-scrollbar text-slate-300 leading-relaxed text-sm">
            {/* ══════════════════════════════════════════════════════════════ */}
            {/* 1. QUICK START & WORKSPACE TOUR                               */}
            {/* ══════════════════════════════════════════════════════════════ */}
            {activeSection === 'quickstart' && (
              <div className="space-y-6 max-w-4xl">
                <div>
                  <h1 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-cyan-400" />
                    Chapter 1: Quick Start & Workspace Tour
                  </h1>
                  <p className="text-xs text-slate-400 mt-1">
                    Welcome to VirtualLab-HIL — the next-generation interactive mixed-signal circuit simulator and hardware bridge.
                  </p>
                </div>

                <div className="rounded-xl overflow-hidden border border-slate-800 shadow-xl bg-slate-950">
                  <img
                    src="/docs/images/01.png"
                    alt="VirtualLab-HIL Workspace Overview"
                    className="w-full object-cover max-h-[380px]"
                    onError={(e) => {
                      (e.target as HTMLElement).style.display = 'none';
                    }}
                  />
                  <div className="p-3 bg-slate-950/80 border-t border-slate-800 text-xs text-slate-400 flex items-center justify-between">
                    <span>Figure 1.1: VirtualLab-HIL Main Workspace Overview in Dark Theme.</span>
                    <span className="font-mono text-[11px] text-cyan-400">Full Workspace View</span>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-4 rounded-xl border border-slate-800 bg-slate-950/60 space-y-2">
                    <h3 className="font-bold text-cyan-400 text-xs uppercase tracking-wider flex items-center gap-1.5">
                      <Gauge className="w-4 h-4" /> Left Sidebar: Component Palette
                    </h3>
                    <p className="text-xs text-slate-400">
                      Contains all 45+ components categorized by Passives, Sources, Semiconductors, Digital Logic, Instruments, Controls, and HIL. Drag and drop any component directly onto the canvas.
                    </p>
                  </div>
                  <div className="p-4 rounded-xl border border-slate-800 bg-slate-950/60 space-y-2">
                    <h3 className="font-bold text-cyan-400 text-xs uppercase tracking-wider flex items-center gap-1.5">
                      <Sliders className="w-4 h-4" /> Right Sidebar: Component Inspector
                    </h3>
                    <p className="text-xs text-slate-400">
                      Click any component on canvas or click its gear icon to tweak deep physical parameters in real time (e.g. resistance, threshold voltages, turns ratio, diode ideality, op-amp rail modes).
                    </p>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-cyan-950/20 border border-cyan-800/40 text-xs space-y-2">
                  <h4 className="font-bold text-cyan-300 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-cyan-400" /> Building Your First Circuit in 60 Seconds:
                  </h4>
                  <ol className="list-decimal list-inside space-y-1.5 text-slate-300">
                    <li>Click <strong>"Lab Presets & Tutorials"</strong> on the left palette to pick from 23 pre-wired experiments.</li>
                    <li>Alternatively, drag an <strong>AC Voltage Source</strong>, a <strong>Resistor</strong>, and a <strong>Ground</strong> component from the palette.</li>
                    <li>Drag a wire from the AC source terminal (+) to resistor pin (1), and from resistor pin (2) to Ground.</li>
                    <li>Click the green <strong>"Run"</strong> button in the top navigation bar. Notice the wires turn <strong>vibrant orange</strong> with animated current particles!</li>
                  </ol>
                </div>
              </div>
            )}

            {/* ══════════════════════════════════════════════════════════════ */}
            {/* 2. SCHEMATIC CAPTURE & WIRING                                 */}
            {/* ══════════════════════════════════════════════════════════════ */}
            {activeSection === 'schematics' && (
              <div className="space-y-6 max-w-4xl">
                <div>
                  <h1 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
                    <MousePointer className="w-5 h-5 text-cyan-400" />
                    Chapter 2: Schematic Capture & Smart Wiring
                  </h1>
                  <p className="text-xs text-slate-400 mt-1">
                    Master canvas gestures, terminal connections, magnetic snapping, and wire states.
                  </p>
                </div>

                <div className="rounded-xl overflow-hidden border border-slate-800 shadow-xl bg-slate-950">
                  <img
                    src="/docs/images/02.png"
                    alt="Active Canvas with Current Flow and Op-Amp Rails"
                    className="w-full object-cover max-h-[380px]"
                    onError={(e) => {
                      (e.target as HTMLElement).style.display = 'none';
                    }}
                  />
                  <div className="p-3 bg-slate-950/80 border-t border-slate-800 text-xs text-slate-400 flex items-center justify-between">
                    <span>Figure 2.1: Running circuit showing animated orange wires, live branch currents, and Op-Amp rails.</span>
                    <span className="font-mono text-[11px] text-cyan-400">Live Schematic Canvas</span>
                  </div>
                </div>

                <div className="space-y-3">
                  <h3 className="font-bold text-slate-200 text-sm">Wire States & Color Conventions:</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="p-3 rounded-lg border border-orange-500/30 bg-orange-950/20 text-xs">
                      <div className="flex items-center gap-2 font-bold text-orange-400">
                        <span className="w-2.5 h-2.5 rounded-full bg-orange-500" />
                        Vibrant Orange (Running)
                      </div>
                      <p className="text-slate-400 mt-1">
                        Active circuit with conventional current flowing. Dashed particles animate in the direction of positive current flow.
                      </p>
                    </div>

                    <div className="p-3 rounded-lg border border-cyan-500/30 bg-cyan-950/20 text-xs">
                      <div className="flex items-center gap-2 font-bold text-cyan-400">
                        <span className="w-2.5 h-2.5 rounded-full bg-cyan-500" />
                        Calm Blue (Idle / Stopped)
                      </div>
                      <p className="text-slate-400 mt-1">
                        Simulation clock stopped or paused. Clean static layout for editing and wire routing.
                      </p>
                    </div>

                    <div className="p-3 rounded-lg border border-amber-500/30 bg-amber-950/20 text-xs">
                      <div className="flex items-center gap-2 font-bold text-amber-400">
                        <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                        Electric Yellow (Selected)
                      </div>
                      <p className="text-slate-400 mt-1">
                        Selected wire or element. Highlighted with an 8px halo. Press <kbd className="px-1.5 py-0.5 rounded bg-slate-800 text-white font-mono">Delete</kbd> or <kbd className="px-1.5 py-0.5 rounded bg-slate-800 text-white font-mono">Backspace</kbd> to delete.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="p-4 rounded-xl border border-slate-800 bg-slate-950 space-y-3">
                  <h3 className="font-bold text-slate-200 text-sm flex items-center gap-2">
                    <Sliders className="w-4 h-4 text-cyan-400" />
                    Digital Pin Default Push-Buttons ([0] / [1]):
                  </h3>
                  <p className="text-xs text-slate-400">
                    Digital gates, multiplexers, counters, and flip-flops feature compact default value push-buttons on unconnected input pins.
                  </p>
                  <div className="rounded-lg overflow-hidden border border-slate-800">
                    <img
                      src="/docs/images/13.png"
                      alt="Digital Logic Pin Defaults and Badges"
                      className="w-full object-cover max-h-[300px]"
                      onError={(e) => {
                        (e.target as HTMLElement).style.display = 'none';
                      }}
                    />
                  </div>
                  <ul className="list-disc list-inside text-xs text-slate-300 space-y-1">
                    <li>Unconnected pins automatically display a toggleable <span className="font-mono text-cyan-400 font-bold">[0]</span> or <span className="font-mono text-emerald-400 font-bold">[1]</span> badge.</li>
                    <li>Clicking the button immediately flips the pin logic state without needing external switch components.</li>
                    <li>Connecting a wire to the terminal automatically hides the button, seamlessly delegating control to the wire.</li>
                  </ul>
                </div>
              </div>
            )}

            {/* ══════════════════════════════════════════════════════════════ */}
            {/* 3. SIMULATION ENGINE & PERFORMANCE                           */}
            {/* ══════════════════════════════════════════════════════════════ */}
            {activeSection === 'simulation' && (
              <div className="space-y-6 max-w-4xl">
                <div>
                  <h1 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
                    <Zap className="w-5 h-5 text-amber-400" />
                    Chapter 3: Dual-Domain Simulation & Performance Overhaul
                  </h1>
                  <p className="text-xs text-slate-400 mt-1">
                    Physical device physics, Modified Nodal Analysis (MNA), 10Hz AC default frequency, and the 3-Tier Auto-Cut protection system.
                  </p>
                </div>

                <div className="p-4 rounded-xl border border-slate-800 bg-slate-950 space-y-2">
                  <h3 className="font-bold text-cyan-400 text-sm">Dual-Domain Hybrid Solver Architecture:</h3>
                  <p className="text-xs text-slate-300">
                    VirtualLab executes a synchronized mixed-signal engine:
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 text-xs">
                    <div className="p-3 rounded-lg bg-slate-900 border border-slate-800">
                      <span className="font-bold text-cyan-400 block mb-1">Analog Domain (MNA Solver):</span>
                      Solves continuous nodal voltages and branch currents using a zero-allocation buffer pool and Newton-Raphson linearization with 50% relaxation damping. Companion models accurately solve capacitors (Trapezoidal) and inductors (Norton).
                    </div>
                    <div className="p-3 rounded-lg bg-slate-900 border border-slate-800">
                      <span className="font-bold text-emerald-400 block mb-1">Digital Domain (Logic Engine):</span>
                      Multi-pass event-driven 4-state logic solver (0, 1, X, Z) with configurable propagation delays, CMOS thresholds, and totem-pole 50Ω analog output stamping.
                    </div>
                  </div>
                </div>

                <div className="space-y-3">
                  <h3 className="font-bold text-slate-200 text-sm">⚡ 3-Tier Graduated Auto-Cut Protection System:</h3>
                  <div className="space-y-2 text-xs">
                    <div className="p-3 rounded-lg border border-amber-500/40 bg-amber-950/20">
                      <span className="font-bold text-amber-300">Tier 1: FPS Drop Below 15 (Frame Time &gt; 66.7ms)</span>
                      <p className="text-slate-400 mt-0.5">
                        The engine automatically engages <strong>Performance Mode (⚡ Perf)</strong>: reduces sub-steps from 16 to 6, downsamples scope waveforms, and bypasses software glow passes.
                      </p>
                    </div>

                    <div className="p-3 rounded-lg border border-orange-500/40 bg-orange-950/20">
                      <span className="font-bold text-orange-300">Tier 2: Sustained Load Auto-Cut</span>
                      <p className="text-slate-400 mt-0.5">
                        If FPS remains constrained, the simulation cleanly pauses with a lightweight notification toast, preserving browser responsiveness and preventing thermal throttling.
                      </p>
                    </div>

                    <div className="p-3 rounded-lg border border-rose-500/40 bg-rose-950/20">
                      <span className="font-bold text-rose-300">Tier 3: Catastrophic Stalling / Mathematical Divergence</span>
                      <p className="text-slate-400 mt-0.5">
                        Fires the full diagnostic error modal only when non-convergence or singular matrices occur (e.g. shorted ideal sources or missing ground).
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ══════════════════════════════════════════════════════════════ */}
            {/* 4. VIRTUAL INSTRUMENTS SUITE                                 */}
            {/* ══════════════════════════════════════════════════════════════ */}
            {activeSection === 'instruments' && (
              <div className="space-y-6 max-w-4xl">
                <div>
                  <h1 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
                    <Activity className="w-5 h-5 text-cyan-400" />
                    Chapter 4: Virtual Instrumentation Suite
                  </h1>
                  <p className="text-xs text-slate-400 mt-1">
                    Oscilloscope, Logic Analyzer, Characteristic Curve Plotter, Truth Table Analyzer, and Signal Generator.
                  </p>
                </div>

                {/* Oscilloscope */}
                <div className="p-4 rounded-xl border border-slate-800 bg-slate-950 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-bold text-cyan-400 text-sm flex items-center gap-2">
                      <Activity className="w-4 h-4" /> Dual-Channel Digital Oscilloscope
                    </h3>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-cyan-950 border border-cyan-800 text-cyan-300">
                      CH1 (Cyan) & CH2 (Orange)
                    </span>
                  </div>
                  <div className="rounded-lg overflow-hidden border border-slate-800">
                    <img
                      src="/docs/images/05.png"
                      alt="Oscilloscope Waveform Display"
                      className="w-full object-cover max-h-[300px]"
                      onError={(e) => {
                        (e.target as HTMLElement).style.display = 'none';
                      }}
                    />
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Provides dual-channel high-frequency waveform capture with Time/Div timebase dials, Volts/Div vertical attenuators, AC/DC coupling, trigger modes (Auto, Normal, Single), edge slope (Rising/Falling), and automated telemetry (Vpp, Vmax, Vmin, Vrms, Frequency).
                  </p>
                </div>

                {/* Logic Analyzer */}
                <div className="p-4 rounded-xl border border-slate-800 bg-slate-950 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-bold text-emerald-400 text-sm flex items-center gap-2">
                      <Cpu className="w-4 h-4" /> Multi-Channel Digital Logic Analyzer
                    </h3>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-950 border border-emerald-800 text-emerald-300">
                      Up to 8 Channels
                    </span>
                  </div>
                  <div className="rounded-lg overflow-hidden border border-slate-800">
                    <img
                      src="/docs/images/06.png"
                      alt="Digital Logic Analyzer"
                      className="w-full object-cover max-h-[300px]"
                      onError={(e) => {
                        (e.target as HTMLElement).style.display = 'none';
                      }}
                    />
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Captures multi-trace digital timing diagrams, state transitions, clock pulse divisions, and bus decoding (hex/decimal). Ideal for debugging counters, shift registers, and multiplexers.
                  </p>
                </div>

                {/* Characteristic Curve Analyzer */}
                <div className="p-4 rounded-xl border border-slate-800 bg-slate-950 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-bold text-amber-400 text-sm flex items-center gap-2">
                      <LineChart className="w-4 h-4" /> Characteristic Curve Analyzer (X-Y Sweeper)
                    </h3>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-950 border border-amber-800 text-amber-300">
                      Two-Panel uPlot Architecture
                    </span>
                  </div>
                  <div className="rounded-lg overflow-hidden border border-slate-800">
                    <img
                      src="/docs/images/07.png"
                      alt="Characteristic Curve Plotter"
                      className="w-full object-cover max-h-[300px]"
                      onError={(e) => {
                        (e.target as HTMLElement).style.display = 'none';
                      }}
                    />
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Plots parametric curves such as Diode I-V curves, BJT collector output family curves (Ic vs Vce for stepped Ib), and MOSFET transconductance curves with adaptive SI unit formatting (mA, µA, mV).
                  </p>
                </div>

                {/* Truth Table */}
                <div className="p-4 rounded-xl border border-slate-800 bg-slate-950 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-bold text-violet-400 text-sm flex items-center gap-2">
                      <Table2 className="w-4 h-4" /> Combinational Truth Table Analyzer
                    </h3>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-violet-950 border border-violet-800 text-violet-300">
                      2^N Test Vector Matrix
                    </span>
                  </div>
                  <div className="rounded-lg overflow-hidden border border-slate-800">
                    <img
                      src="/docs/images/08.png"
                      alt="Truth Table Analyzer"
                      className="w-full object-cover max-h-[300px]"
                      onError={(e) => {
                        (e.target as HTMLElement).style.display = 'none';
                      }}
                    />
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Automatically scans canvas for digital inputs and outputs, cycles through all 2^N binary input states, evaluates logic equations, and generates the complete boolean truth table and Sum of Products (SOP) expressions.
                  </p>
                </div>

                {/* Function Generator */}
                <div className="p-4 rounded-xl border border-slate-800 bg-slate-950 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-bold text-purple-400 text-sm flex items-center gap-2">
                      <Zap className="w-4 h-4" /> Arbitrary Function Generator
                    </h3>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-purple-950 border border-purple-800 text-purple-300">
                      10 Hz Default AC
                    </span>
                  </div>
                  <div className="rounded-lg overflow-hidden border border-slate-800">
                    <img
                      src="/docs/images/09.png"
                      alt="Function Generator"
                      className="w-full object-cover max-h-[300px]"
                      onError={(e) => {
                        (e.target as HTMLElement).style.display = 'none';
                      }}
                    />
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Synthesizes Sine, Square, Triangle, Sawtooth, Pulse, and DC waveforms. Defaults to 10.0 Hz with quick presets (1Hz, 10Hz, 50Hz, 60Hz, 100Hz, 1kHz).
                  </p>
                </div>
              </div>
            )}

            {/* ══════════════════════════════════════════════════════════════ */}
            {/* 5. LAB PRESETS & WALKTHROUGHS                                 */}
            {/* ══════════════════════════════════════════════════════════════ */}
            {activeSection === 'tutorials' && (
              <div className="space-y-6 max-w-4xl">
                <div>
                  <h1 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
                    <FlaskConical className="w-5 h-5 text-cyan-400" />
                    Chapter 5: Laboratory Presets & Step-by-Step Tutorials
                  </h1>
                  <p className="text-xs text-slate-400 mt-1">
                    Select any of the 23 standard laboratory experiments below to review its circuit theory, governing formulas, and expected results.
                  </p>
                </div>

                {/* Selector */}
                <div className="flex items-center gap-2 flex-wrap pb-2 border-b border-slate-800">
                  {Object.values(PRESET_CIRCUITS).map((p) => (
                    <button
                      key={p.id}
                      onClick={() => setSelectedTutorialId(p.id)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition ${
                        selectedTutorialId === p.id
                          ? 'bg-cyan-600 text-white shadow-sm'
                          : isDark
                          ? 'bg-slate-800 text-slate-400 hover:text-white'
                          : 'bg-slate-200 text-slate-700 hover:bg-slate-300'
                      }`}
                    >
                      {p.name.split('(')[0]}
                    </button>
                  ))}
                </div>

                {/* Active Tutorial Card */}
                {(() => {
                  const p = PRESET_CIRCUITS[selectedTutorialId];
                  if (!p) return null;
                  return (
                    <div className="p-5 rounded-2xl border border-slate-800 bg-slate-950 space-y-4">
                      <div className="flex items-center justify-between gap-3 flex-wrap">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] font-mono px-2 py-0.5 rounded uppercase font-bold bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
                              {p.difficulty || 'Standard'}
                            </span>
                            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-400">
                              {p.category}
                            </span>
                          </div>
                          <h2 className="text-base font-bold text-white mt-1">{p.name}</h2>
                          <p className="text-xs text-slate-400">{p.description}</p>
                        </div>
                        <button
                          onClick={() => handleLaunchLab(p.id)}
                          className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-bold text-xs shadow-lg shadow-cyan-600/30 transition transform active:scale-95"
                        >
                          <Play className="w-3.5 h-3.5 fill-current" />
                          <span>Launch This Lab Preset</span>
                        </button>
                      </div>

                      {p.theory && (
                        <div className="space-y-3 pt-3 border-t border-slate-800 text-xs">
                          <div>
                            <h4 className="font-bold text-slate-200 mb-1">Theoretical Overview:</h4>
                            <p className="text-slate-300 leading-relaxed">{p.theory.overview}</p>
                          </div>

                          {p.theory.formulas && p.theory.formulas.length > 0 && (
                            <div>
                              <h4 className="font-bold text-slate-200 mb-1.5">Governing Mathematical Formulas:</h4>
                              <div className="space-y-1">
                                {p.theory.formulas.map((f, i) => (
                                  <div key={i} className="font-mono text-xs text-amber-300 bg-slate-900 px-3 py-1.5 rounded-lg border border-slate-800">
                                    {f}
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}

                          <div>
                            <h4 className="font-bold text-emerald-400 mb-1">Expected Observations:</h4>
                            <p className="text-slate-300 leading-relaxed bg-emerald-950/20 border border-emerald-800/30 p-2.5 rounded-lg">
                              {p.theory.expectedResults}
                            </p>
                          </div>

                          {p.theory.suggestedExperiments && p.theory.suggestedExperiments.length > 0 && (
                            <div>
                              <h4 className="font-bold text-cyan-400 mb-1">Suggested Lab Exercises:</h4>
                              <ul className="list-disc list-inside space-y-1 text-slate-300">
                                {p.theory.suggestedExperiments.map((exp, i) => (
                                  <li key={i}>{exp}</li>
                                ))}
                              </ul>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })()}
              </div>
            )}

            {/* ══════════════════════════════════════════════════════════════ */}
            {/* 6. CUSTOM COMPONENT (IC) BUILDER                              */}
            {/* ══════════════════════════════════════════════════════════════ */}
            {activeSection === 'custom_ic' && (
              <div className="space-y-6 max-w-4xl">
                <div>
                  <h1 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
                    <Box className="w-5 h-5 text-cyan-400" />
                    Chapter 6: Custom Component (Black Box IC) Builder
                  </h1>
                  <p className="text-xs text-slate-400 mt-1">
                    Package any custom schematic or sub-system into a reusable multi-pin IC chip saved directly in your browser.
                  </p>
                </div>

                <div className="rounded-xl overflow-hidden border border-slate-800 shadow-xl bg-slate-950">
                  <img
                    src="/docs/images/10.png"
                    alt="Custom Component Builder"
                    className="w-full object-cover max-h-[380px]"
                    onError={(e) => {
                      (e.target as HTMLElement).style.display = 'none';
                    }}
                  />
                  <div className="p-3 bg-slate-950/80 border-t border-slate-800 text-xs text-slate-400 flex items-center justify-between">
                    <span>Figure 6.1: Custom Component Builder showing IC packaging, pin mappings, and live preview.</span>
                    <span className="font-mono text-[11px] text-cyan-400">Black Box IC Builder</span>
                  </div>
                </div>

                <div className="p-4 rounded-xl border border-slate-800 bg-slate-950 space-y-3 text-xs">
                  <h3 className="font-bold text-cyan-400 text-sm">4-Step Custom IC Creation Workflow:</h3>
                  <ol className="list-decimal list-inside space-y-2 text-slate-300">
                    <li><strong>Draft the Internal Circuit:</strong> Assemble your desired sub-circuit on the canvas (e.g. an active filter, full adder, or regulator).</li>
                    <li><strong>Launch IC Builder:</strong> Click the <strong>"Custom IC"</strong> button in the top navigation bar.</li>
                    <li><strong>Define Package & Exposed Pins:</strong> Choose an icon preset (DIP chip, Op-Amp, Digital Block, etc.), accent color, and add exposed package pins. Assign each pin to Left, Right, Top, or Bottom.</li>
                    <li><strong>Map Internal Terminals:</strong> Map each external IC pin to an internal circuit terminal. Click <strong>"Save as Custom Component"</strong>. The new IC instantly appears at the top of the Component Palette ready to be placed on any canvas!</li>
                  </ol>
                </div>
              </div>
            )}

            {/* ══════════════════════════════════════════════════════════════ */}
            {/* 7. GEMINI AI CIRCUIT ASSISTANT                                */}
            {/* ══════════════════════════════════════════════════════════════ */}
            {activeSection === 'ai_synthesis' && (
              <div className="space-y-6 max-w-4xl">
                <div>
                  <h1 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-purple-400" />
                    Chapter 7: Gemini AI Circuit Assistant
                  </h1>
                  <p className="text-xs text-slate-400 mt-1">
                    Describe any analog, digital, or power circuit in plain English — Gemini AI synthesizes the components, wires, and auto-routes the layout.
                  </p>
                </div>

                <div className="rounded-xl overflow-hidden border border-slate-800 shadow-xl bg-slate-950">
                  <img
                    src="/docs/images/11.png"
                    alt="Gemini AI Circuit Generator"
                    className="w-full object-cover max-h-[380px]"
                    onError={(e) => {
                      (e.target as HTMLElement).style.display = 'none';
                    }}
                  />
                  <div className="p-3 bg-slate-950/80 border-t border-slate-800 text-xs text-slate-400 flex items-center justify-between">
                    <span>Figure 7.1: Gemini AI Circuit Generator modal with quick prompt templates and failover key pool.</span>
                    <span className="font-mono text-[11px] text-purple-400">AI Circuit Assistant</span>
                  </div>
                </div>

                <div className="p-4 rounded-xl border border-slate-800 bg-slate-950 space-y-3 text-xs">
                  <h3 className="font-bold text-purple-400 text-sm">Prompt Engineering Best Practices:</h3>
                  <ul className="list-disc list-inside space-y-1.5 text-slate-300">
                    <li><strong>Be explicit about power and ground:</strong> Include DC supply rails (e.g. 10V DC) and Ground in your prompt.</li>
                    <li><strong>Specify input excitation:</strong> State frequency and waveform (e.g. 10Hz AC sine wave or 10Hz digital clock).</li>
                    <li><strong>Use standard components:</strong> The AI understands all built-in parts including transformers, multiplexers, decoders, op-amps, and BJT transistors.</li>
                  </ul>
                </div>
              </div>
            )}

            {/* ══════════════════════════════════════════════════════════════ */}
            {/* 8. HARDWARE-IN-THE-LOOP (ESP32)                               */}
            {/* ══════════════════════════════════════════════════════════════ */}
            {activeSection === 'hil' && (
              <div className="space-y-6 max-w-4xl">
                <div>
                  <h1 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
                    <Radio className="w-5 h-5 text-orange-400" />
                    Chapter 8: Hardware-in-the-Loop (ESP32) Bridge
                  </h1>
                  <p className="text-xs text-slate-400 mt-1">
                    Connect real physical microcontrollers to the virtual schematic canvas over high-speed secure WebSockets (&lt;35ms latency).
                  </p>
                </div>

                <div className="p-4 rounded-xl border border-slate-800 bg-slate-950 space-y-3 text-xs">
                  <h3 className="font-bold text-orange-400 text-sm">ESP32 Pinout & Terminal Mapping:</h3>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse font-mono text-[11px]">
                      <thead>
                        <tr className="border-b border-slate-800 text-slate-400">
                          <th className="py-2">Virtual Pin</th>
                          <th>ESP32 GPIO</th>
                          <th>Direction</th>
                          <th>Hardware Function</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/60 text-slate-300">
                        <tr><td className="py-1.5 text-cyan-400 font-bold">A0–A5</td><td>GPIO 36, 39, 34, 35, 32, 33</td><td>Ingress (In)</td><td>12-Bit ADC Channels (0–3.3V)</td></tr>
                        <tr><td className="py-1.5 text-cyan-400 font-bold">D0, D1, D4–D6</td><td>GPIO 13, 14, 27, 16, 17</td><td>Ingress (In)</td><td>Digital Sensor Inputs (Pulldown)</td></tr>
                        <tr><td className="py-1.5 text-orange-400 font-bold">DAC0, DAC1</td><td>GPIO 25, 26</td><td>Egress (Out)</td><td>8-Bit True Hardware DAC (0–3.3V Continuous Analog)</td></tr>
                        <tr><td className="py-1.5 text-orange-400 font-bold">PWM0, PWM1</td><td>GPIO 19, 22</td><td>Egress (Out)</td><td>High-Speed Hardware PWM (5kHz, 0–100% Duty)</td></tr>
                        <tr><td className="py-1.5 text-orange-400 font-bold">D2, D3</td><td>GPIO 12, 5</td><td>Egress (Out)</td><td>Digital Actuator Outputs (0/1)</td></tr>
                        <tr><td className="py-1.5 text-purple-400 font-bold">TFT SPI + Nav</td><td>GPIO 15, 4, 2, 23, 18, 21, 0</td><td>Display OS</td><td>2.8" TFT LCD (VSPI: CS, RST, DC, MOSI, SCK, BL, BOOT)</td></tr>
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-orange-950/20 border border-orange-800/40 text-xs space-y-2">
                  <h4 className="font-bold text-orange-300">Testing Without Physical Hardware:</h4>
                  <p className="text-slate-300">
                    The HIL Bridge includes a built-in software hardware simulator. Open the HIL modal and navigate to the <strong>"Simulator"</strong> tab to inject mock sine waves or toggle GPIO pins manually into the virtual circuit.
                  </p>
                </div>
              </div>
            )}

            {/* ══════════════════════════════════════════════════════════════ */}
            {/* 9. COMPONENT ENCYCLOPEDIA                                     */}
            {/* ══════════════════════════════════════════════════════════════ */}
            {activeSection === 'components' && (
              <div className="space-y-6 max-w-4xl">
                <div>
                  <h1 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
                    <Layers className="w-5 h-5 text-cyan-400" />
                    Chapter 9: 45+ Component Encyclopedia
                  </h1>
                  <p className="text-xs text-slate-400 mt-1">
                    Detailed reference of components, physical pin definitions, parameters, and default values.
                  </p>
                </div>

                <div className="space-y-4 text-xs">
                  <div className="p-4 rounded-xl border border-slate-800 bg-slate-950 space-y-2">
                    <h3 className="font-bold text-cyan-400 text-sm">Passives & Sources:</h3>
                    <ul className="list-disc list-inside text-slate-300 space-y-1">
                      <li><strong>Resistor (`resistor`):</strong> Pins `p`, `n`. Configurable resistance in Ohms.</li>
                      <li><strong>Capacitor (`capacitor`):</strong> Pins `p`, `n`. Trapezoidal companion model. Initial voltage supported.</li>
                      <li><strong>Inductor (`inductor`):</strong> Pins `p`, `n`. Norton companion model with previous history current source.</li>
                      <li><strong>Transformers (`transformer`, `transformer_ct`):</strong> Primary (`p1`, `p2`), Secondary (`s1`, `s2`), Center-tap (`ct`). Configurable primary inductance and turns ratio.</li>
                      <li><strong>AC Voltage Source (`ac_voltage`):</strong> Pins `p`, `n`. Default frequency is 10Hz. Configurable peak amplitude, phase shift, offset, and waveform (Sine, Square, Triangle, Sawtooth).</li>
                    </ul>
                  </div>

                  <div className="p-4 rounded-xl border border-slate-800 bg-slate-950 space-y-2">
                    <h3 className="font-bold text-purple-400 text-sm">Semiconductors:</h3>
                    <ul className="list-disc list-inside text-slate-300 space-y-1">
                      <li><strong>Diodes (`diode`, `zener`):</strong> Anode `p`, Cathode `n`. Shockley diode equations and breakdown impedance Zz.</li>
                      <li><strong>BJT Transistors (`bjt_npn`, `bjt_pnp`):</strong> Terminals `base`, `collector`, `emitter`. Ebers-Moll model with Early voltage Va (default 100V) and beta.</li>
                      <li><strong>MOSFETs (`mosfet_n_enh`, `mosfet_p_enh`):</strong> Terminals `gate`, `drain`, `source`. Square-law with channel length modulation λ.</li>
                      <li><strong>Op-Amp (`opamp`):</strong> Non-inverting `inp`, Inverting `inn`, Output `out`, Rails `vcc`, `vee`. Configurable internal rails (±15V default) or external connection enforcement.</li>
                    </ul>
                  </div>

                  <div className="p-4 rounded-xl border border-slate-800 bg-slate-950 space-y-2">
                    <h3 className="font-bold text-green-400 text-sm">Digital Logic & Combinational MSI:</h3>
                    <ul className="list-disc list-inside text-slate-300 space-y-1">
                      <li><strong>Logic Gates:</strong> AND, OR, NOT, NAND, NOR, XOR, XNOR.</li>
                      <li><strong>Multiplexers:</strong> `mux_2to1`, `mux_4to1`, `mux_8to1`.</li>
                      <li><strong>Demultiplexers & Encoders:</strong> `demux_1to2`, `demux_1to4`, `encoder_4to2`, `encoder_8to3`.</li>
                      <li><strong>Decoders:</strong> `decoder_2to4`, `decoder_3to8`, `decoder_bcd_to_7seg`.</li>
                      <li><strong>Sequential Blocks:</strong> `ff_d`, `ff_t`, `ff_jk`, `ff_sr`, `counter_4bit`.</li>
                    </ul>
                  </div>
                </div>
              </div>
            )}

            {/* ══════════════════════════════════════════════════════════════ */}
            {/* 10. ERC RULES & TROUBLESHOOTING                               */}
            {/* ══════════════════════════════════════════════════════════════ */}
            {activeSection === 'diagnostics' && (
              <div className="space-y-6 max-w-4xl">
                <div>
                  <h1 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
                    <AlertTriangle className="w-5 h-5 text-amber-400" />
                    Chapter 10: Electrical Rules Checking (ERC) & Troubleshooting
                  </h1>
                  <p className="text-xs text-slate-400 mt-1">
                    Understand simulation diagnostics, floating terminal errors, and solver convergence.
                  </p>
                </div>

                <div className="rounded-xl overflow-hidden border border-slate-800 shadow-xl bg-slate-950">
                  <img
                    src="/docs/images/14.png"
                    alt="Circuit Diagnostic ERC Modal"
                    className="w-full object-cover max-h-[350px]"
                    onError={(e) => {
                      (e.target as HTMLElement).style.display = 'none';
                    }}
                  />
                  <div className="p-3 bg-slate-950/80 border-t border-slate-800 text-xs text-slate-400 flex items-center justify-between">
                    <span>Figure 10.1: Circuit Electrical Rules Diagnostic (ERC) Error Modal.</span>
                    <span className="font-mono text-[11px] text-amber-400">ERC Diagnostic Engine</span>
                  </div>
                </div>

                <div className="space-y-3 text-xs">
                  <h3 className="font-bold text-slate-200 text-sm">Common ERC Diagnostics & Fixes:</h3>
                  <div className="space-y-2.5">
                    <div className="p-3 rounded-lg border border-slate-800 bg-slate-950 space-y-1">
                      <span className="font-bold text-rose-400">1. "Missing Ground (0V) Reference"</span>
                      <p className="text-slate-400">
                        Modified Nodal Analysis requires a 0V potential reference to solve nodal equations. Drag a <strong>Ground</strong> component from Passives and attach it to your circuit.
                      </p>
                    </div>

                    <div className="p-3 rounded-lg border border-slate-800 bg-slate-950 space-y-1">
                      <span className="font-bold text-amber-400">2. "Pin V+ / V- on Op-Amp is Disconnected"</span>
                      <p className="text-slate-400">
                        When Op-Amps are set to external supply mode, both power rails must be wired. To avoid external wires, click the Op-Amp and click <strong>"Set Internal Rails (±15V)"</strong> in the Inspector.
                      </p>
                    </div>

                    <div className="p-3 rounded-lg border border-slate-800 bg-slate-950 space-y-1">
                      <span className="font-bold text-cyan-400">3. "Voltage Source Loop / 0Ω Short Circuit"</span>
                      <p className="text-slate-400">
                        Two ideal voltage sources connected in parallel with different potentials violate Kirchhoff's Voltage Law. Insert a small series resistor (e.g. 1Ω or 0.1Ω) to linearize the branch.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ══════════════════════════════════════════════════════════════ */}
            {/* 11. KEYBOARD SHORTCUTS & GESTURES                             */}
            {/* ══════════════════════════════════════════════════════════════ */}
            {activeSection === 'shortcuts' && (
              <div className="space-y-6 max-w-4xl">
                <div>
                  <h1 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
                    <Key className="w-5 h-5 text-cyan-400" />
                    Chapter 11: Keyboard Shortcuts & Canvas Gestures
                  </h1>
                  <p className="text-xs text-slate-400 mt-1">
                    Speed up your schematic design and debugging workflow with keyboard commands.
                  </p>
                </div>

                <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-950 text-xs">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-800 bg-slate-900/60 text-slate-400 font-mono text-[11px]">
                        <th className="p-3">Keybinding / Gesture</th>
                        <th className="p-3">Context</th>
                        <th className="p-3">Action Description</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60 text-slate-300">
                      <tr>
                        <td className="p-3 font-mono font-bold text-cyan-400"><kbd className="px-2 py-1 rounded bg-slate-800">Ctrl + Z</kbd></td>
                        <td className="p-3 text-slate-400">Global Canvas</td>
                        <td className="p-3">Undo last canvas modification (wire connect, delete, move, param edit).</td>
                      </tr>
                      <tr>
                        <td className="p-3 font-mono font-bold text-cyan-400"><kbd className="px-2 py-1 rounded bg-slate-800">Ctrl + Y</kbd> / <kbd className="px-2 py-1 rounded bg-slate-800">Ctrl + Shift + Z</kbd></td>
                        <td className="p-3 text-slate-400">Global Canvas</td>
                        <td className="p-3">Redo previously undone action.</td>
                      </tr>
                      <tr>
                        <td className="p-3 font-mono font-bold text-amber-400"><kbd className="px-2 py-1 rounded bg-slate-800">Delete</kbd> / <kbd className="px-2 py-1 rounded bg-slate-800">Backspace</kbd></td>
                        <td className="p-3 text-slate-400">Selection</td>
                        <td className="p-3">Delete currently selected component node or connecting wire.</td>
                      </tr>
                      <tr>
                        <td className="p-3 font-mono font-bold text-emerald-400"><kbd className="px-2 py-1 rounded bg-slate-800">R</kbd></td>
                        <td className="p-3 text-slate-400">Component</td>
                        <td className="p-3">Rotate selected component by 90 degrees clockwise.</td>
                      </tr>
                      <tr>
                        <td className="p-3 font-mono font-bold text-slate-300"><kbd className="px-2 py-1 rounded bg-slate-800">Esc</kbd></td>
                        <td className="p-3 text-slate-400">Modals</td>
                        <td className="p-3">Close any active modal dialog (Oscilloscope, Logic Analyzer, Manual, etc.).</td>
                      </tr>
                      <tr>
                        <td className="p-3 font-mono font-bold text-purple-400">Scroll Wheel</td>
                        <td className="p-3 text-slate-400">Canvas</td>
                        <td className="p-3">Smooth zoom in / zoom out centered on mouse cursor.</td>
                      </tr>
                      <tr>
                        <td className="p-3 font-mono font-bold text-purple-400">Left Drag (Background)</td>
                        <td className="p-3 text-slate-400">Canvas</td>
                        <td className="p-3">Pan workspace canvas in any direction.</td>
                      </tr>
                      <tr>
                        <td className="p-3 font-mono font-bold text-cyan-400">Terminal Drag</td>
                        <td className="p-3 text-slate-400">Pins</td>
                        <td className="p-3">Drag from one pin to another to draw an active connection wire.</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
