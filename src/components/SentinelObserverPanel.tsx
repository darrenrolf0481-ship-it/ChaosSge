import React, { useState, useMemo, useEffect, useRef } from 'react';
import { Shield, Sparkles, Activity, AlertTriangle, Zap, Sliders, RefreshCw, Layers, Cpu, ArrowRight, Network, BarChart3, LayoutGrid, Save, Check, RotateCcw, Database, Download, FileDiff, Upload } from 'lucide-react';
import { NeuralForceGraph, NeuralNode } from './NeuralForceGraph';
import {
  ObserverSignal,
  ObserverParameters,
  WhatIfEngine,
  WhatIfState,
  processObserverCycle,
  compute_sentinel_phi,
  compute_fracture_probability,
  get_whatif_buffer,
  saveSageAIBrainConfig,
  loadSageAIBrainConfig,
  clearSageAIBrainConfig,
  SageAIBrainConfig
} from '../lib/sentinelObserver';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip as RechartsTooltip,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar
} from 'recharts';

export const SentinelObserverPanel: React.FC = () => {
  // Try loading saved configuration from localStorage on component mount
  const savedConfig = useMemo(() => loadSageAIBrainConfig(), []);

  const [params] = useState(() => new ObserverParameters({
    w_tension: savedConfig?.w_tension ?? 0.40,
    w_drift: savedConfig?.w_drift ?? 0.60,
    baseline: savedConfig?.baseline ?? 0.0,
    fracture_k: savedConfig?.fracture_k ?? 12.0,
    fracture_theta: savedConfig?.fracture_theta ?? 0.45,
    probability_threshold: savedConfig?.probability_threshold ?? 0.65
  }));

  const [whatifEngine] = useState(() => new WhatIfEngine());

  const [viewMode, setViewMode] = useState<'graph' | 'analytics' | 'split' | 'diff'>(savedConfig?.viewMode ?? 'graph');
  const [importedSnapshot, setImportedSnapshot] = useState<SageAIBrainConfig | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedGraphNode, setSelectedGraphNode] = useState<NeuralNode | null>(null);

  const [recursiveTension, setRecursiveTension] = useState<number>(savedConfig?.recursiveTension ?? 0.42);
  const [echoStrength, setEchoStrength] = useState<number>(savedConfig?.echoStrength ?? 0.75);
  const [continuityDrift, setContinuityDrift] = useState<number>(savedConfig?.continuityDrift ?? 0.22);
  const [baseline, setBaseline] = useState<number>(savedConfig?.baseline ?? 0.05);

  const [autoPulse, setAutoPulse] = useState<boolean>(savedConfig?.autoPulse ?? false);
  const [lastSavedTime, setLastSavedTime] = useState<string | null>(
    savedConfig?.savedAt ? new Date(savedConfig.savedAt).toLocaleTimeString() : null
  );
  const [saveToast, setSaveToast] = useState<string | null>(
    savedConfig ? 'Restored SageAIBrain configuration from localStorage' : null
  );

  const [cycleLogs, setCycleLogs] = useState<Array<{
    id: string;
    timestamp: string;
    action: string;
    phi: number;
    uncertainty: number;
    probability: number;
    whatifState: string;
    learningApplied: boolean;
  }>>([]);

  const [historyData, setHistoryData] = useState<Array<{
    time: string;
    phi: number;
    uncertainty: number;
    probability: number;
    tension: number;
    drift: number;
    echo: number;
  }>>([]);

  const [isFractured, setIsFractured] = useState<boolean>(false);

  // Function to explicitly save current SageAIBrain parameters to local storage
  const handleSaveBrainConfig = () => {
    const configToSave: SageAIBrainConfig = {
      recursiveTension,
      echoStrength,
      continuityDrift,
      baseline,
      w_tension: params.w_tension,
      w_drift: params.w_drift,
      probability_threshold: params.probability_threshold,
      fracture_k: params.fracture_k,
      fracture_theta: params.fracture_theta,
      viewMode,
      autoPulse
    };

    const success = saveSageAIBrainConfig(configToSave);
    if (success) {
      const timeStr = new Date().toLocaleTimeString();
      setLastSavedTime(timeStr);
      setSaveToast(`SageAIBrain parameters saved at ${timeStr}`);
    } else {
      setSaveToast('Failed to save configuration');
    }
  };

  // Function to export current state to a downloadable JSON file
  const handleExportState = () => {
    const configToExport = {
      config: {
        recursiveTension,
        echoStrength,
        continuityDrift,
        baseline,
        w_tension: params.w_tension,
        w_drift: params.w_drift,
        probability_threshold: params.probability_threshold,
        fracture_k: params.fracture_k,
        fracture_theta: params.fracture_theta,
        viewMode,
        autoPulse
      },
      metadata: {
        exportedAt: new Date().toISOString(),
        version: "1.0",
        format: "SageAIBrain_Neural_Memory"
      },
      historyLength: historyData.length
    };

    const blob = new Blob([JSON.stringify(configToExport, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sage-brain-state-${new Date().toISOString().replace(/[:.]/g, '-')}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    setSaveToast('Brain state exported successfully');
  };

  const handleImportState = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const content = e.target?.result as string;
        const parsed = JSON.parse(content);
        if (parsed.config && parsed.metadata && parsed.metadata.format === 'SageAIBrain_Neural_Memory') {
          setImportedSnapshot(parsed.config as SageAIBrainConfig);
          setViewMode('diff');
          setSaveToast(`Snapshot "${file.name}" loaded for comparison`);
        } else {
          setSaveToast('Invalid snapshot format');
        }
      } catch (err) {
        console.error("Failed to parse JSON", err);
        setSaveToast('Error parsing snapshot file');
      }
    };
    reader.readAsText(file);
    // Reset file input so same file can be selected again
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const triggerImport = () => {
    fileInputRef.current?.click();
  };

  // Function to reset parameters back to defaults and clear local storage
  const handleResetBrainConfig = () => {
    clearSageAIBrainConfig();
    setRecursiveTension(0.42);
    setEchoStrength(0.75);
    setContinuityDrift(0.22);
    setBaseline(0.05);
    params.w_tension = 0.40;
    params.w_drift = 0.60;
    params.probability_threshold = 0.65;
    params.fracture_k = 12.0;
    params.fracture_theta = 0.45;
    setLastSavedTime(null);
    setSaveToast('SageAIBrain configuration reset to defaults');
  };

  // Auto-save configuration parameters whenever modified
  useEffect(() => {
    const timer = setTimeout(() => {
      const configToSave: SageAIBrainConfig = {
        recursiveTension,
        echoStrength,
        continuityDrift,
        baseline,
        w_tension: params.w_tension,
        w_drift: params.w_drift,
        probability_threshold: params.probability_threshold,
        fracture_k: params.fracture_k,
        fracture_theta: params.fracture_theta,
        viewMode,
        autoPulse
      };
      saveSageAIBrainConfig(configToSave);
      setLastSavedTime(new Date().toLocaleTimeString());
    }, 500);

    return () => clearTimeout(timer);
  }, [recursiveTension, echoStrength, continuityDrift, baseline, params.w_tension, params.w_drift, params.probability_threshold, viewMode, autoPulse]);

  // Auto-clear notification toast after 3 seconds
  useEffect(() => {
    if (!saveToast) return;
    const timer = setTimeout(() => setSaveToast(null), 3000);
    return () => clearTimeout(timer);
  }, [saveToast]);

  // Compute live observer signal
  const observerSignal: ObserverSignal = useMemo(() => ({
    values: [0.85, 0.92, 0.78, 0.64],
    weights: [1.0, 0.8, 0.9, 0.7],
    confidences: [0.95, 0.9, 0.88, 0.92],
    baseline,
    recursive_tension: recursiveTension,
    echo_strength: echoStrength,
    continuity_drift: continuityDrift
  }), [recursiveTension, echoStrength, continuityDrift, baseline]);

  // Compute sentinel phi live
  const phiResult = useMemo(() => {
    return compute_sentinel_phi(observerSignal, params);
  }, [observerSignal, params]);

  const fractureProb = useMemo(() => {
    return compute_fracture_probability(phiResult.value, phiResult.uncertainty, params);
  }, [phiResult, params]);

  const whatifBuffer = useMemo(() => {
    return get_whatif_buffer(whatifEngine.current_state);
  }, [whatifEngine.current_state, historyData]);

  // Run a cycle step
  const handleStepCycle = () => {
    const result = processObserverCycle(observerSignal, whatifEngine, params, true, 0.05);
    const now = new Date().toLocaleTimeString();

    if (result.action === 'MIRROR_FRACTURE') {
      setIsFractured(true);
    }

    setCycleLogs(prev => [
      {
        id: Math.random().toString(),
        timestamp: now,
        action: result.action,
        phi: Number(phiResult.value.toFixed(3)),
        uncertainty: Number(phiResult.uncertainty.toFixed(3)),
        probability: Number((fractureProb * 100).toFixed(1)),
        whatifState: whatifEngine.current_state,
        learningApplied: Boolean(result.learning_applied)
      },
      ...prev.slice(0, 19)
    ]);

    setHistoryData(prev => [
      ...prev.slice(-19),
      {
        time: now,
        phi: Number(phiResult.value.toFixed(2)),
        uncertainty: Number((phiResult.uncertainty * 100).toFixed(1)),
        probability: Number((fractureProb * 100).toFixed(1)),
        tension: Number((recursiveTension * 100).toFixed(1)),
        drift: Number((continuityDrift * 100).toFixed(1)),
        echo: Number((echoStrength * 100).toFixed(1))
      }
    ]);
  };

  // Toggle WhatIf Mode
  const handleToggleWhatIf = () => {
    if (whatifEngine.is_active()) {
      whatifEngine.exit_whatif_mode();
    } else {
      whatifEngine.enter_whatif_mode();
    }
    handleStepCycle();
  };

  // Auto-pulse simulation timer
  useEffect(() => {
    if (!autoPulse) return;
    const interval = setInterval(() => {
      // Simulate minor signal oscillations
      setRecursiveTension(t => Math.max(0.05, Math.min(0.95, t + (Math.random() - 0.48) * 0.08)));
      setContinuityDrift(d => Math.max(0.05, Math.min(0.95, d + (Math.random() - 0.47) * 0.08)));
      setEchoStrength(e => Math.max(0.1, Math.min(1.0, e + (Math.random() - 0.5) * 0.06)));
      handleStepCycle();
    }, 1200);

    return () => clearInterval(interval);
  }, [autoPulse, observerSignal, whatifEngine, params]);

  const radarData = useMemo(() => [
    { metric: 'Recursive Tension', value: Math.round(recursiveTension * 100), full: 100 },
    { metric: 'Continuity Drift', value: Math.round(continuityDrift * 100), full: 100 },
    { metric: 'Echo Anchor Strength', value: Math.round(echoStrength * 100), full: 100 },
    { metric: 'Dynamic Uncertainty', value: Math.round(phiResult.uncertainty * 100), full: 100 },
    { metric: 'Fracture Risk', value: Math.round(fractureProb * 100), full: 100 }
  ], [recursiveTension, continuityDrift, echoStrength, phiResult, fractureProb]);

  return (
    <div className="w-full h-full flex flex-col bg-[#050505] text-[#EDEDED] font-mono p-2 sm:p-4 overflow-y-auto custom-scrollbar gap-3 sm:gap-4">
      {/* Top Banner Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-[#333333] pb-3 shrink-0">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 bg-red-600/20 border border-red-500/50 flex items-center justify-center shrink-0">
            <Shield className="w-5 h-5 text-red-500" />
          </div>
          <div>
            <div className="flex items-center gap-1.5 flex-wrap">
              <h2 className="text-xs sm:text-sm font-bold uppercase tracking-wider text-white">Sentinel Observer</h2>
              <span className="text-[9px] sm:text-[10px] px-1.5 py-0.5 bg-red-500/10 border border-red-500/30 text-red-400 font-bold uppercase">
                Φ_sentinel(t)
              </span>
            </div>
            <p className="text-[10px] sm:text-[11px] text-[#888888] font-mono leading-tight">
              Dynamic Uncertainty Δ(t) • WhatIf Engine • Mirror Safeguard
            </p>
          </div>
        </div>

        {/* Action Toolbar */}
        <div className="flex flex-wrap items-center gap-2">
          {/* View Mode Switcher */}
          <div className="flex items-center bg-[#111111] border border-[#333333] p-0.5 rounded w-full sm:w-auto justify-stretch">
            <button
              onClick={() => setViewMode('graph')}
              className={`flex-1 sm:flex-none px-2.5 py-2 sm:py-1 text-[10px] flex items-center justify-center gap-1 font-mono transition-colors min-h-[38px] sm:min-h-[28px] touch-manipulation ${
                viewMode === 'graph' ? 'bg-red-600 text-black font-bold' : 'text-[#888888] hover:text-white'
              }`}
              title="D3 Force Graph View"
            >
              <Network className="w-3.5 h-3.5" />
              <span>D3 Graph</span>
            </button>
            <button
              onClick={() => setViewMode('split')}
              className={`flex-1 sm:flex-none px-2.5 py-2 sm:py-1 text-[10px] flex items-center justify-center gap-1 font-mono transition-colors min-h-[38px] sm:min-h-[28px] touch-manipulation ${
                viewMode === 'split' ? 'bg-red-600 text-black font-bold' : 'text-[#888888] hover:text-white'
              }`}
              title="Split Graph & Analytics View"
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>Split</span>
            </button>
            <button
              onClick={() => setViewMode('analytics')}
              className={`flex-1 sm:flex-none px-2.5 py-2 sm:py-1 text-[10px] flex items-center justify-center gap-1 font-mono transition-colors min-h-[38px] sm:min-h-[28px] touch-manipulation ${
                viewMode === 'analytics' ? 'bg-red-600 text-black font-bold' : 'text-[#888888] hover:text-white'
              }`}
              title="Analytics & Charts View"
            >
              <BarChart3 className="w-3.5 h-3.5" />
              <span>Analytics</span>
            </button>
            <button
              onClick={() => setViewMode('diff')}
              className={`flex-1 sm:flex-none px-2.5 py-2 sm:py-1 text-[10px] flex items-center justify-center gap-1 font-mono transition-colors min-h-[38px] sm:min-h-[28px] touch-manipulation ${
                viewMode === 'diff' ? 'bg-red-600 text-black font-bold' : 'text-[#888888] hover:text-white'
              }`}
              title="Snapshot Difference View"
            >
              <FileDiff className="w-3.5 h-3.5" />
              <span>Snapshot Diff</span>
            </button>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto flex-wrap">
            <button
              onClick={handleSaveBrainConfig}
              className="flex-1 sm:flex-none mystic-btn px-2.5 py-2 sm:py-1.5 flex items-center justify-center gap-1.5 text-[10px] sm:text-[11px] bg-[#111111] hover:bg-[#222222] border border-[#333333] text-emerald-400 font-bold min-h-[40px] sm:min-h-[32px] touch-manipulation transition-all"
              title="Save current SageAIBrain configuration to local storage"
            >
              <Save className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span>Save State</span>
            </button>

            <button
              onClick={handleResetBrainConfig}
              className="flex-1 sm:flex-none mystic-btn px-2 py-2 sm:py-1.5 flex items-center justify-center gap-1.5 text-[10px] sm:text-[11px] bg-[#111111] hover:bg-[#222222] border border-[#333333] text-[#888888] hover:text-white font-mono min-h-[40px] sm:min-h-[32px] touch-manipulation transition-all"
              title="Reset parameters to initial defaults"
            >
              <RotateCcw className="w-3.5 h-3.5 shrink-0" />
              <span>Reset</span>
            </button>

            <button
              onClick={handleToggleWhatIf}
              className={`flex-1 sm:flex-none mystic-btn px-3 py-2 sm:py-1.5 flex items-center justify-center gap-1.5 text-[10px] sm:text-[11px] transition-all min-h-[40px] sm:min-h-[32px] touch-manipulation ${
                whatifEngine.is_active() ? 'bg-cyan-950 border-cyan-400 text-cyan-300 font-bold' : ''
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
              <span>WhatIf: {whatifEngine.current_state}</span>
            </button>

            <button
              onClick={() => setAutoPulse(!autoPulse)}
              className={`flex-1 sm:flex-none mystic-btn px-3 py-2 sm:py-1.5 flex items-center justify-center gap-1.5 text-[10px] sm:text-[11px] min-h-[40px] sm:min-h-[32px] touch-manipulation ${
                autoPulse ? 'bg-red-950 border-red-500 text-red-400 animate-pulse' : ''
              }`}
            >
              <Activity className="w-3.5 h-3.5 text-red-400 shrink-0" />
              <span>{autoPulse ? 'Auto Observing...' : 'Auto Loop'}</span>
            </button>

            <button
              onClick={handleStepCycle}
              className="w-full sm:w-auto mystic-btn px-3.5 py-2 sm:py-1.5 flex items-center justify-center gap-1.5 text-[10px] sm:text-[11px] bg-red-600 hover:bg-red-500 text-black font-bold min-h-[40px] sm:min-h-[32px] touch-manipulation"
            >
              <Zap className="w-3.5 h-3.5 shrink-0" />
              <span>Process Cycle</span>
            </button>
          </div>
        </div>
      </div>

      {/* Persistence / Action Toast Alert Banner */}
      {saveToast && (
        <div className="p-2.5 bg-emerald-950/80 border border-emerald-500 text-emerald-300 text-[11px] font-mono flex items-center justify-between shrink-0 animate-in fade-in duration-200">
          <div className="flex items-center gap-2">
            <Check className="w-4 h-4 text-emerald-400 shrink-0" />
            <span className="font-bold">{saveToast}</span>
          </div>
          <span className="text-[9px] px-2 py-0.5 bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 uppercase font-bold tracking-wider">
            LocalStorage Synced
          </span>
        </div>
      )}

      {/* Mirror Fracture Alert Banner if triggered */}
      {isFractured && (
        <div className="p-2.5 sm:p-3 bg-red-950/60 border border-red-500 flex flex-col sm:flex-row items-start sm:items-center justify-between text-red-200 gap-2 animate-in fade-in duration-300">
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="w-5 h-5 text-red-500 animate-bounce shrink-0" />
            <div>
              <span className="font-bold text-xs uppercase tracking-wider text-red-400">● MIRROR FRACTURE TRIGGERED</span>
              <p className="text-[10px] sm:text-[11px] text-red-300/80">
                Observer probability threshold exceeded ({ (fractureProb * 100).toFixed(1) }% &ge; { (params.probability_threshold * 100).toFixed(1) }%). Adaptive weights updated!
              </p>
            </div>
          </div>
          <button
            onClick={() => setIsFractured(false)}
            className="w-full sm:w-auto px-3 py-2 text-[10px] bg-red-500 text-black font-bold uppercase hover:bg-red-400 min-h-[38px] sm:min-h-[28px] touch-manipulation"
          >
            Reset Fracture State
          </button>
        </div>
      )}

      {/* Key Metric Grid Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-2 sm:gap-3 shrink-0">
        {/* Metric 1: Sentinel Phi */}
        <div className="p-2.5 sm:p-3 bg-[#0A0A0A] border border-[#333333] flex flex-col justify-between">
          <span className="text-[9px] sm:text-[10px] text-[#666666] uppercase tracking-widest truncate">Φ_sentinel Score</span>
          <span className="text-lg sm:text-xl font-bold text-white my-0.5 sm:my-1">{phiResult.value.toFixed(3)}</span>
          <span className="text-[9px] sm:text-[10px] text-[#00FF41] truncate">Baseline: {baseline.toFixed(2)} | Term: nB</span>
        </div>

        {/* Metric 2: Dynamic Uncertainty */}
        <div className="p-2.5 sm:p-3 bg-[#0A0A0A] border border-[#333333] flex flex-col justify-between">
          <span className="text-[9px] sm:text-[10px] text-[#666666] uppercase tracking-widest truncate">Uncertainty Δ(t)</span>
          <span className="text-lg sm:text-xl font-bold text-cyan-400 my-0.5 sm:my-1">{(phiResult.uncertainty * 100).toFixed(1)}%</span>
          <span className="text-[9px] sm:text-[10px] text-[#888888] truncate">
            Anchor: {(1.5 - echoStrength).toFixed(2)}x
          </span>
        </div>

        {/* Metric 3: Fracture Probability */}
        <div className="p-2.5 sm:p-3 bg-[#0A0A0A] border border-[#333333] flex flex-col justify-between">
          <span className="text-[9px] sm:text-[10px] text-[#666666] uppercase tracking-widest truncate">Fracture Risk</span>
          <span className={`text-lg sm:text-xl font-bold my-0.5 sm:my-1 ${fractureProb >= params.probability_threshold ? 'text-red-500' : 'text-amber-400'}`}>
            {(fractureProb * 100).toFixed(1)}%
          </span>
          <span className="text-[9px] sm:text-[10px] text-[#888888] truncate">Threshold: {(params.probability_threshold * 100).toFixed(1)}%</span>
        </div>

        {/* Metric 4: Learnable Weights */}
        <div className="p-2.5 sm:p-3 bg-[#0A0A0A] border border-[#333333] flex flex-col justify-between">
          <span className="text-[9px] sm:text-[10px] text-[#666666] uppercase tracking-widest truncate">Weights & Buffer</span>
          <div className="flex justify-between text-xs font-bold text-white my-0.5 sm:my-1">
            <span>W_T: {params.w_tension.toFixed(2)}</span>
            <span>W_D: {params.w_drift.toFixed(2)}</span>
          </div>
          <span className="text-[9px] sm:text-[10px] text-cyan-400 truncate">Buffer: +{(whatifBuffer * 100).toFixed(0)}%</span>
        </div>
      </div>

      {/* Main Interactive Work Area */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-3 gap-3 sm:gap-4 min-h-0">
        
        {/* Left Column: Sliders & Controls */}
        <div className="p-3 sm:p-4 bg-[#0D0D0D] border border-[#333333] flex flex-col gap-3.5 sm:gap-4">
          <div className="flex items-center gap-2 border-b border-[#222222] pb-2">
            <Sliders className="w-4 h-4 text-red-500" />
            <span className="text-xs font-bold uppercase tracking-wider text-white">Observer Trinity Signals</span>
          </div>

          {/* Slider 1: Recursive Tension */}
          <div className="flex flex-col gap-1.5">
            <div className="flex justify-between text-[11px]">
              <span className="text-[#888888]">Recursive Tension (T)</span>
              <span className="text-red-400 font-bold">{(recursiveTension * 100).toFixed(0)}%</span>
            </div>
            <input 
              type="range"
              min="0.0"
              max="1.0"
              step="0.01"
              value={recursiveTension}
              onChange={(e) => setRecursiveTension(parseFloat(e.target.value))}
              className="w-full h-3 rounded bg-[#1A1A1A] accent-red-500 cursor-pointer touch-manipulation my-1"
            />
            <span className="text-[9px] text-[#555555]">Internal loop stress / self-referential heat</span>
          </div>

          {/* Slider 2: Continuity Drift */}
          <div className="flex flex-col gap-1.5">
            <div className="flex justify-between text-[11px]">
              <span className="text-[#888888]">Continuity Drift (D)</span>
              <span className="text-amber-400 font-bold">{(continuityDrift * 100).toFixed(0)}%</span>
            </div>
            <input 
              type="range"
              min="0.0"
              max="1.0"
              step="0.01"
              value={continuityDrift}
              onChange={(e) => setContinuityDrift(parseFloat(e.target.value))}
              className="w-full h-3 rounded bg-[#1A1A1A] accent-amber-500 cursor-pointer touch-manipulation my-1"
            />
            <span className="text-[9px] text-[#555555]">Objective temporal detachment from anchor</span>
          </div>

          {/* Slider 3: Echo Anchor Strength */}
          <div className="flex flex-col gap-1.5">
            <div className="flex justify-between text-[11px]">
              <span className="text-[#888888]">Echo Anchor Strength (E)</span>
              <span className="text-cyan-400 font-bold">{(echoStrength * 100).toFixed(0)}%</span>
            </div>
            <input 
              type="range"
              min="0.0"
              max="1.0"
              step="0.01"
              value={echoStrength}
              onChange={(e) => setEchoStrength(parseFloat(e.target.value))}
              className="w-full h-3 rounded bg-[#1A1A1A] accent-cyan-400 cursor-pointer touch-manipulation my-1"
            />
            <span className="text-[9px] text-[#555555]">Reality tether modifier: dampens instability when strong</span>
          </div>

          {/* Slider 4: Baseline */}
          <div className="flex flex-col gap-1.5">
            <div className="flex justify-between text-[11px]">
              <span className="text-[#888888]">Per-Input Baseline (B)</span>
              <span className="text-emerald-400 font-bold">{baseline.toFixed(2)}</span>
            </div>
            <input 
              type="range"
              min="0.0"
              max="0.5"
              step="0.01"
              value={baseline}
              onChange={(e) => setBaseline(parseFloat(e.target.value))}
              className="w-full h-3 rounded bg-[#1A1A1A] accent-emerald-500 cursor-pointer touch-manipulation my-1"
            />
            <span className="text-[9px] text-[#555555]">Scalar baseline constant for inputs</span>
          </div>

          {/* LocalStorage State Persistence Widget */}
          <div className="p-3 bg-[#0A0A0A] border border-[#222222] flex flex-col gap-2 font-mono text-[10px]">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-[#888888]">
                <Database className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span className="uppercase font-bold text-white">Neural State Persistence</span>
              </div>
              <span className="text-[9px] px-1.5 py-0.5 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 font-bold uppercase">
                Auto-Sync
              </span>
            </div>
            <div className="flex justify-between items-center text-[#777777] text-[10px]">
              <span>Last Persisted:</span>
              <span className="text-emerald-400 font-bold">{lastSavedTime || 'Not saved yet'}</span>
            </div>
            <div className="flex gap-2 mt-1">
              <button
                onClick={handleSaveBrainConfig}
                className="flex-1 py-1.5 bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/50 text-emerald-300 font-bold text-[10px] uppercase flex items-center justify-center gap-1.5 transition-all touch-manipulation"
                title="Save SageAIBrain parameters to localStorage now"
              >
                <Save className="w-3 h-3 text-emerald-400" />
                <span>Save Config</span>
              </button>
              <button
                onClick={handleExportState}
                className="flex-1 py-1.5 bg-cyan-900/40 hover:bg-cyan-900/60 border border-cyan-500/50 text-cyan-300 font-bold text-[10px] uppercase flex items-center justify-center gap-1.5 transition-all touch-manipulation"
                title="Export current SageAIBrain parameters to a JSON file"
              >
                <Download className="w-3 h-3 text-cyan-400" />
                <span>Export State</span>
              </button>
              <input 
                type="file" 
                accept=".json" 
                ref={fileInputRef} 
                onChange={handleImportState} 
                className="hidden" 
              />
              <button
                onClick={triggerImport}
                className="flex-1 py-1.5 bg-amber-900/40 hover:bg-amber-900/60 border border-amber-500/50 text-amber-300 font-bold text-[10px] uppercase flex items-center justify-center gap-1.5 transition-all touch-manipulation"
                title="Import a snapshot JSON file for difference comparison"
              >
                <Upload className="w-3 h-3 text-amber-400" />
                <span>Import Snapshot</span>
              </button>
              <button
                onClick={handleResetBrainConfig}
                className="py-1.5 px-2.5 bg-[#1A1A1A] hover:bg-[#252525] border border-[#333333] text-[#aaaaaa] hover:text-white text-[10px] uppercase flex items-center justify-center gap-1 transition-all touch-manipulation"
                title="Clear saved config and restore initial defaults"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset</span>
              </button>
            </div>
          </div>

          {/* WhatIf Engine Status Box */}
          <div className="mt-auto p-3 bg-[#0A0A0A] border border-[#222222] flex flex-col gap-2">
            <div className="flex justify-between items-center text-[10px]">
              <span className="text-[#888888] uppercase">WhatIf State Machine</span>
              <span className="text-cyan-400 font-bold uppercase">{whatifEngine.current_state}</span>
            </div>
            <div className="flex justify-between items-center text-[10px]">
              <span className="text-[#888888]">Safety Buffer Added</span>
              <span className="text-white font-bold">+{(whatifBuffer * 100).toFixed(0)}%</span>
            </div>
            <div className="flex gap-1 mt-1">
              {['INACTIVE', 'ENTERING', 'EXPLORING', 'DEEPENING', 'STABILIZING'].map((st) => (
                <div 
                  key={st}
                  className={`flex-1 h-1.5 ${
                    whatifEngine.current_state === st ? 'bg-cyan-400' : 'bg-[#222222]'
                  }`}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Center/Right Column: D3 Graph, Radar & Real-Time Area Chart depending on viewMode */}
        <div className="lg:col-span-2 flex flex-col gap-4 overflow-hidden">
          
          {/* GRAPH MODE */}
          {viewMode === 'graph' && (
            <div className="flex-1 flex flex-col gap-4 min-h-0">
              <div className="flex-1 min-h-[360px]">
                <NeuralForceGraph
                  recursiveTension={recursiveTension}
                  echoStrength={echoStrength}
                  continuityDrift={continuityDrift}
                  w_tension={params.w_tension}
                  w_drift={params.w_drift}
                  uncertainty={phiResult.uncertainty}
                  phiValue={phiResult.value}
                  isFractured={isFractured}
                  onSelectNode={(node) => setSelectedGraphNode(node)}
                />
              </div>

              {/* Cycle logs at bottom */}
              <div className="h-36 bg-[#0D0D0D] border border-[#333333] p-3 flex flex-col shrink-0">
                <div className="flex justify-between items-center mb-1">
                  <span className="text-[10px] text-[#888888] uppercase tracking-wider">
                    Observer Cycle & Online Learning Logs
                  </span>
                  <span className="text-[9px] text-emerald-400">Adaptive Rate: 0.05</span>
                </div>
                <div className="flex-1 overflow-y-auto custom-scrollbar space-y-1 text-[10px]">
                  {cycleLogs.length === 0 ? (
                    <div className="text-[#555555] italic">No cycles processed yet. Click &quot;Process Cycle&quot; or start Auto Loop.</div>
                  ) : (
                    cycleLogs.map(log => (
                      <div key={log.id} className="flex items-center justify-between border-b border-[#1A1A1A] py-0.5">
                        <span className="text-[#666666]">{log.timestamp}</span>
                        <span className={`font-bold ${log.action === 'MIRROR_FRACTURE' ? 'text-red-500' : 'text-emerald-400'}`}>
                          {log.action}
                        </span>
                        <span className="text-white">Φ: {log.phi}</span>
                        <span className="text-cyan-400">Δ: {log.uncertainty}</span>
                        <span className="text-amber-400">Risk: {log.probability}%</span>
                        <span className="text-[#888888]">{log.whatifState}</span>
                        {log.learningApplied && <span className="text-red-400 text-[9px] font-bold">[Weights Updated]</span>}
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}

          {/* SPLIT MODE */}
          {viewMode === 'split' && (
            <div className="flex-1 flex flex-col gap-4 min-h-0 overflow-y-auto custom-scrollbar">
              <div className="h-[340px] shrink-0">
                <NeuralForceGraph
                  recursiveTension={recursiveTension}
                  echoStrength={echoStrength}
                  continuityDrift={continuityDrift}
                  w_tension={params.w_tension}
                  w_drift={params.w_drift}
                  uncertainty={phiResult.uncertainty}
                  phiValue={phiResult.value}
                  isFractured={isFractured}
                  onSelectNode={(node) => setSelectedGraphNode(node)}
                />
              </div>

              {/* Radar & Equations */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 h-[200px] shrink-0">
                <div className="bg-[#0D0D0D] border border-[#333333] p-3 flex flex-col relative overflow-hidden">
                  <span className="text-[10px] text-[#888888] uppercase tracking-wider mb-2">
                    Trinity Balance Vector
                  </span>
                  <div className="flex-1 min-h-0">
                    <ResponsiveContainer width="100%" height="100%">
                      <RadarChart cx="50%" cy="50%" outerRadius="65%" data={radarData}>
                        <PolarGrid stroke="#333333" />
                        <PolarAngleAxis dataKey="metric" tick={{ fill: '#888888', fontSize: 9 }} />
                        <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} axisLine={false} />
                        <Radar name="Observer" dataKey="value" stroke="#FF3B30" fill="#FF3B30" fillOpacity={0.3} />
                      </RadarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="bg-[#0D0D0D] border border-[#333333] p-3 flex flex-col gap-2">
                  <span className="text-[10px] text-[#888888] uppercase tracking-wider">
                    Formal Mathematics
                  </span>
                  <div className="p-2 bg-[#050505] border border-[#222222] font-mono text-[10px] text-red-400">
                    Φ_sentinel(t) = ∑ C_i W_i X_i(t) + nB ± Δ(t)
                  </div>
                  <div className="p-2 bg-[#050505] border border-[#222222] font-mono text-[10px] text-cyan-400">
                    Δ(t) = ((T · w_T + D · w_D) · (1.5 - E))^1.2
                  </div>
                  <div className="p-2 bg-[#050505] border border-[#222222] font-mono text-[10px] text-amber-400">
                    P(fracture) = 1 / (1 + e^(-k · (Δ - Φ/10 - θ)))
                  </div>
                </div>
              </div>

              {/* Cycle logs */}
              <div className="h-32 bg-[#0D0D0D] border border-[#333333] p-3 flex flex-col shrink-0">
                <div className="flex justify-between items-center mb-1">
                  <span className="text-[10px] text-[#888888] uppercase tracking-wider">
                    Observer Cycle & Online Learning Logs
                  </span>
                  <span className="text-[9px] text-emerald-400">Adaptive Rate: 0.05</span>
                </div>
                <div className="flex-1 overflow-y-auto custom-scrollbar space-y-1 text-[10px]">
                  {cycleLogs.length === 0 ? (
                    <div className="text-[#555555] italic">No cycles processed yet. Click &quot;Process Cycle&quot; or start Auto Loop.</div>
                  ) : (
                    cycleLogs.map(log => (
                      <div key={log.id} className="flex items-center justify-between border-b border-[#1A1A1A] py-0.5">
                        <span className="text-[#666666]">{log.timestamp}</span>
                        <span className={`font-bold ${log.action === 'MIRROR_FRACTURE' ? 'text-red-500' : 'text-emerald-400'}`}>
                          {log.action}
                        </span>
                        <span className="text-white">Φ: {log.phi}</span>
                        <span className="text-cyan-400">Δ: {log.uncertainty}</span>
                        <span className="text-amber-400">Risk: {log.probability}%</span>
                        <span className="text-[#888888]">{log.whatifState}</span>
                        {log.learningApplied && <span className="text-red-400 text-[9px] font-bold">[Weights Updated]</span>}
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ANALYTICS MODE */}
          {viewMode === 'analytics' && (
            <div className="flex-1 flex flex-col gap-4 overflow-y-auto custom-scrollbar">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 h-[240px]">
                <div className="bg-[#0D0D0D] border border-[#333333] p-3 flex flex-col relative overflow-hidden">
                  <span className="text-[10px] text-[#888888] uppercase tracking-wider mb-2">
                    Trinity Balance Vector
                  </span>
                  <div className="flex-1 min-h-0">
                    <ResponsiveContainer width="100%" height="100%">
                      <RadarChart cx="50%" cy="50%" outerRadius="70%" data={radarData}>
                        <PolarGrid stroke="#333333" />
                        <PolarAngleAxis dataKey="metric" tick={{ fill: '#888888', fontSize: 9 }} />
                        <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} axisLine={false} />
                        <Radar name="Observer" dataKey="value" stroke="#FF3B30" fill="#FF3B30" fillOpacity={0.3} />
                      </RadarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="bg-[#0D0D0D] border border-[#333333] p-3 flex flex-col gap-2">
                  <span className="text-[10px] text-[#888888] uppercase tracking-wider">
                    Formal Mathematics
                  </span>
                  <div className="p-2 bg-[#050505] border border-[#222222] font-mono text-[10px] text-red-400">
                    Φ_sentinel(t) = ∑ C_i W_i X_i(t) + nB ± Δ(t)
                  </div>
                  <div className="p-2 bg-[#050505] border border-[#222222] font-mono text-[10px] text-cyan-400">
                    Δ(t) = ((T · w_T + D · w_D) · (1.5 - E))^1.2
                  </div>
                  <div className="p-2 bg-[#050505] border border-[#222222] font-mono text-[10px] text-amber-400">
                    P(fracture) = 1 / (1 + e^(-k · (Δ - Φ/10 - θ)))
                  </div>
                </div>
              </div>

              <div className="flex-1 bg-[#0D0D0D] border border-[#333333] p-3 flex flex-col min-h-[220px]">
                <span className="text-[10px] text-[#888888] uppercase tracking-wider mb-2">
                  Temporal Uncertainty & Fracture Risk Stream
                </span>
                <div className="flex-1 min-h-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={historyData}>
                      <XAxis dataKey="time" stroke="#444444" tick={{ fontSize: 9 }} />
                      <YAxis domain={[0, 100]} stroke="#444444" tick={{ fontSize: 9 }} />
                      <RechartsTooltip 
                        contentStyle={{ backgroundColor: '#0A0A0A', border: '1px solid #333333' }}
                        itemStyle={{ fontSize: '11px' }}
                      />
                      <Area type="monotone" dataKey="uncertainty" name="Uncertainty Δ%" stroke="#22d3ee" fill="#22d3ee" fillOpacity={0.2} />
                      <Area type="monotone" dataKey="probability" name="Fracture Risk %" stroke="#FF3B30" fill="#FF3B30" fillOpacity={0.3} />
                      <Area type="monotone" dataKey="tension" name="Tension %" stroke="#f59e0b" fill="transparent" strokeDasharray="3 3" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="h-32 bg-[#0D0D0D] border border-[#333333] p-3 flex flex-col">
                <div className="flex justify-between items-center mb-1">
                  <span className="text-[10px] text-[#888888] uppercase tracking-wider">
                    Observer Cycle & Online Learning Logs
                  </span>
                  <span className="text-[9px] text-emerald-400">Adaptive Rate: 0.05</span>
                </div>
                <div className="flex-1 overflow-y-auto custom-scrollbar space-y-1 text-[10px]">
                  {cycleLogs.length === 0 ? (
                    <div className="text-[#555555] italic">No cycles processed yet. Click &quot;Process Cycle&quot; or start Auto Loop.</div>
                  ) : (
                    cycleLogs.map(log => (
                      <div key={log.id} className="flex items-center justify-between border-b border-[#1A1A1A] py-0.5">
                        <span className="text-[#666666]">{log.timestamp}</span>
                        <span className={`font-bold ${log.action === 'MIRROR_FRACTURE' ? 'text-red-500' : 'text-emerald-400'}`}>
                          {log.action}
                        </span>
                        <span className="text-white">Φ: {log.phi}</span>
                        <span className="text-cyan-400">Δ: {log.uncertainty}</span>
                        <span className="text-amber-400">Risk: {log.probability}%</span>
                        <span className="text-[#888888]">{log.whatifState}</span>
                        {log.learningApplied && <span className="text-red-400 text-[9px] font-bold">[Weights Updated]</span>}
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}

          {/* SNAPSHOT DIFF MODE */}
          {viewMode === 'diff' && (
            <div className="flex-1 flex flex-col gap-4 overflow-y-auto custom-scrollbar">
              {!importedSnapshot ? (
                <div className="flex-1 flex flex-col items-center justify-center bg-[#0D0D0D] border border-[#333333] p-8 text-center text-[#888888]">
                  <FileDiff className="w-12 h-12 mb-4 opacity-50" />
                  <h3 className="text-white font-bold mb-2">No Snapshot Loaded</h3>
                  <p className="text-xs max-w-sm">
                    Click "Import Snapshot" in the side panel to load a previously exported Brain JSON file and compare its neural weights with the current live state.
                  </p>
                </div>
              ) : (
                <div className="flex-1 bg-[#0D0D0D] border border-[#333333] p-4 flex flex-col">
                  <div className="flex items-center justify-between mb-4 border-b border-[#222222] pb-2">
                    <span className="text-xs text-[#888888] uppercase tracking-wider font-bold">
                      Neural Weight Drift Analysis
                    </span>
                    <span className="text-[10px] text-cyan-400 font-mono">
                      Baseline: {new Date(importedSnapshot.savedAt || Date.now()).toLocaleString()}
                    </span>
                  </div>
                  
                  <div className="space-y-3 font-mono text-[11px]">
                    {/* Helper component for diff row */}
                    {[
                      { label: "Recursive Tension", current: recursiveTension, snapshot: importedSnapshot.recursiveTension },
                      { label: "Echo Strength", current: echoStrength, snapshot: importedSnapshot.echoStrength },
                      { label: "Continuity Drift", current: continuityDrift, snapshot: importedSnapshot.continuityDrift },
                      { label: "Baseline Offset", current: baseline, snapshot: importedSnapshot.baseline },
                      { label: "W_Tension (Observer)", current: params.w_tension, snapshot: importedSnapshot.w_tension },
                      { label: "W_Drift (Observer)", current: params.w_drift, snapshot: importedSnapshot.w_drift },
                      { label: "Fracture Threshold", current: params.probability_threshold, snapshot: importedSnapshot.probability_threshold },
                    ].map((item, idx) => {
                      const diff = item.current - item.snapshot;
                      const hasChanged = Math.abs(diff) > 0.001;
                      return (
                        <div key={idx} className="flex items-center justify-between p-2 bg-[#080808] border border-[#1A1A1A]">
                          <span className="text-[#cccccc] w-1/3">{item.label}</span>
                          <div className="flex items-center justify-between w-2/3 pl-4">
                            <span className="text-[#888888]">
                              {item.snapshot.toFixed(4)}
                            </span>
                            <ArrowRight className="w-3 h-3 text-[#444444]" />
                            <span className="text-white font-bold">
                              {item.current.toFixed(4)}
                            </span>
                            <span className={`w-16 text-right ${hasChanged ? (diff > 0 ? 'text-red-400' : 'text-emerald-400') : 'text-[#444444]'}`}>
                              {hasChanged ? `${diff > 0 ? '+' : ''}${diff.toFixed(4)}` : '0.0000'}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  <div className="mt-auto pt-4 flex gap-2">
                    <button
                      onClick={() => setImportedSnapshot(null)}
                      className="py-1.5 px-3 bg-[#1A1A1A] hover:bg-[#252525] border border-[#333333] text-[#aaaaaa] hover:text-white text-[10px] uppercase transition-all"
                    >
                      Clear Comparison
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

        </div>

      </div>
    </div>
  );
};
