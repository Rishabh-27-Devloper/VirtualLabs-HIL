// ============================================================
// VirtualLab-HIL — Main Application Container
// ============================================================

import React, { useEffect, useState } from 'react';
import { Navbar } from '@/components/navbar/Navbar';
import { ComponentPalette } from '@/components/palette/ComponentPalette';
import { CircuitCanvas } from '@/components/canvas/CircuitCanvas';
import { ComponentInspector } from '@/components/inspector/ComponentInspector';
import { OscilloscopeModal } from '@/components/instruments/OscilloscopeModal';
import { LogicAnalyzerModal } from '@/components/instruments/LogicAnalyzerModal';
import { SignalGeneratorModal } from '@/components/instruments/SignalGeneratorModal';
import { HILBridgeBar } from '@/components/hil/HILBridgeBar';
import { DebugConsole } from '@/components/debugger/DebugConsole';
import { CircuitErrorModal } from '@/components/modals/CircuitErrorModal';
import { PresetsModal } from '@/components/modals/PresetsModal';
import { DocumentationModal } from '@/components/modals/DocumentationModal';
import { SplashScreen } from '@/components/common/SplashScreen';
import { MobileBottomBar } from '@/components/common/MobileBottomBar';
import { useCircuitStore } from '@/store/circuitStore';
import { getBackendHttpUrl } from '@/services/geminiCircuitService';
import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';

export function App() {
  const [showSplash, setShowSplash] = useState(true);
  const loadPreset = useCircuitStore((s) => s.loadPreset);
  const restoreSessionFromCache = useCircuitStore((s) => s.restoreSessionFromCache);
  const theme = useCircuitStore((s) => s.theme);
  const showOscilloscope = useCircuitStore((s) => s.showOscilloscope);
  const showLogicAnalyzer = useCircuitStore((s) => s.showLogicAnalyzer);
  const toast = useCircuitStore((s) => s.toast);
  const hideToast = useCircuitStore((s) => s.hideToast);
  const isDark = theme === 'dark';

  // Early warm-up ping to Render backend so it wakes up before user triggers HIL or AI features
  useEffect(() => {
    const backendUrl = getBackendHttpUrl();
    fetch(`${backendUrl}/api/health`, { method: 'GET', mode: 'cors' }).catch(() => {});
    fetch(`${backendUrl}/api/ai/keys-status`, { method: 'GET', mode: 'cors' }).catch(() => {});
  }, []);

  // Restore active circuit session from browser cache, or load default starter circuit
  useEffect(() => {
    const restored = restoreSessionFromCache();
    if (!restored) {
      loadPreset('default_empty');
    }
  }, [loadPreset, restoreSessionFromCache]);

  // Sync dark class on document root
  useEffect(() => {
    if (isDark) {
      document.documentElement.classList.add('dark');
      document.documentElement.classList.remove('light');
    } else {
      document.documentElement.classList.remove('dark');
      document.documentElement.classList.add('light');
    }
  }, [isDark]);

  return (
    <div
      className={`w-screen h-[100dvh] flex flex-col overflow-hidden select-none transition-colors duration-200 ${
        isDark ? 'bg-[#0a0c10] text-slate-100' : 'bg-slate-100 text-slate-900'
      }`}
    >
      {/* Top Header & Simulation Controls */}
      <Navbar />

      {/* Floating Global Toast Banner */}
      {toast && (
        <div
          className={`fixed top-16 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2.5 px-4 py-2.5 rounded-xl border shadow-2xl backdrop-blur-md animate-in slide-in-from-top-3 duration-200 text-xs font-semibold select-none max-w-lg ${
            toast.type === 'error'
              ? 'bg-rose-950/90 text-rose-200 border-rose-700/80 shadow-rose-950/50'
              : toast.type === 'warning'
              ? 'bg-amber-950/90 text-amber-200 border-amber-700/80 shadow-amber-950/50'
              : toast.type === 'success'
              ? 'bg-emerald-950/90 text-emerald-200 border-emerald-700/80 shadow-emerald-950/50'
              : 'bg-cyan-950/90 text-cyan-200 border-cyan-700/80 shadow-cyan-950/50'
          }`}
        >
          {toast.type === 'error' && <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />}
          {toast.type === 'warning' && <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />}
          {toast.type === 'success' && <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />}
          {toast.type === 'info' && <Info className="w-4 h-4 text-cyan-400 shrink-0" />}
          <span className="flex-1 leading-snug">{toast.message}</span>
          <button
            onClick={hideToast}
            className="p-1 rounded hover:bg-white/10 transition text-slate-300 hover:text-white shrink-0 ml-1"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Main Workspace Area */}
      <div className="flex-1 flex overflow-hidden relative">
        {/* Component Palette (Left Sidebar / Mobile Drawer) */}
        <ComponentPalette />

        {/* Interactive Circuit Canvas (React Flow) */}
        <main className="flex-1 h-full relative">
          <CircuitCanvas />
        </main>

        {/* Component Properties Inspector (Right Sidebar / Mobile Drawer) */}
        <ComponentInspector />
      </div>

      {/* Mobile Floating Action Dock (< 768px) */}
      <MobileBottomBar />

      {/* Floating Instrument Modals (Only mounted when active to prevent background calculation overhead) */}
      {showOscilloscope && <OscilloscopeModal />}
      {showLogicAnalyzer && <LogicAnalyzerModal />}
      <SignalGeneratorModal />
      <HILBridgeBar />

      {/* Circuit Electrical Rules Check Diagnostic Error Modal */}
      <CircuitErrorModal />

      {/* Standard Laboratory Presets & Interactive Tutorials Modal */}
      <PresetsModal />

      {/* Interactive User Manual & Documentation Modal */}
      <DocumentationModal />

      {/* Bottom Collapsible Debugging & Solver Log Console */}
      <DebugConsole />

      {/* High-Tech 2-Second Animated Splash Screen */}
      {showSplash && <SplashScreen onFinish={() => setShowSplash(false)} />}
    </div>
  );
}

export default App;
