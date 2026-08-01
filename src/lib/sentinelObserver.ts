export enum WhatIfState {
  ENTERING = 'ENTERING',
  EXPLORING = 'EXPLORING',
  DEEPENING = 'DEEPENING',
  STABILIZING = 'STABILIZING',
  INACTIVE = 'INACTIVE'
}

export interface ObserverSignal {
  values: number[];
  weights: number[];
  confidences: number[];
  baseline: number;
  recursive_tension: number; // 0.0 - 1.0
  echo_strength: number;     // 0.0 - 1.0
  continuity_drift: number;  // 0.0 - 1.0
}

export interface PhiResult {
  value: number;
  uncertainty: number;
  recursive_tension: number;
  echo_strength: number;
  continuity_drift: number;
}

export class ObserverParameters {
  w_tension: number = 0.40;
  w_drift: number = 0.60;
  baseline: number = 0.0;
  fracture_k: number = 12.0;
  fracture_theta: number = 0.45;
  probability_threshold: number = 0.65;

  constructor(init?: Partial<ObserverParameters>) {
    if (init) {
      if (typeof init.w_tension === 'number') this.w_tension = init.w_tension;
      if (typeof init.w_drift === 'number') this.w_drift = init.w_drift;
      if (typeof init.baseline === 'number') this.baseline = init.baseline;
      if (typeof init.fracture_k === 'number') this.fracture_k = init.fracture_k;
      if (typeof init.fracture_theta === 'number') this.fracture_theta = init.fracture_theta;
      if (typeof init.probability_threshold === 'number') this.probability_threshold = init.probability_threshold;
    }
  }

  update_weights(new_tension: number, new_drift: number, learning_rate: number = 0.05) {
    this.w_tension = (1 - learning_rate) * this.w_tension + learning_rate * new_tension;
    this.w_drift = (1 - learning_rate) * this.w_drift + learning_rate * new_drift;
  }

  adjust_after_fracture(learning_rate: number = 0.08) {
    // Fracture-event learning: become more conservative
    const new_tension = Math.min(0.70, this.w_tension + 0.10);
    const new_drift = Math.min(0.80, this.w_drift + 0.08);
    this.update_weights(new_tension, new_drift, learning_rate);

    // Slightly raise probability threshold (harder to trigger next time)
    this.probability_threshold = Math.min(0.82, this.probability_threshold + 0.04);
  }
}

export class WhatIfEngine {
  current_state: WhatIfState = WhatIfState.INACTIVE;
  cycle_count: number = 0;

  is_active(): boolean {
    return this.current_state !== WhatIfState.INACTIVE;
  }

  enter_whatif_mode(): void {
    if (this.current_state === WhatIfState.INACTIVE) {
      this.current_state = WhatIfState.ENTERING;
      this.cycle_count = 0;
    }
  }

  advance_state(): void {
    if (!this.is_active()) return;
    this.cycle_count++;

    switch (this.current_state) {
      case WhatIfState.ENTERING:
        this.current_state = WhatIfState.EXPLORING;
        break;
      case WhatIfState.EXPLORING:
        this.current_state = WhatIfState.DEEPENING;
        break;
      case WhatIfState.DEEPENING:
        this.current_state = WhatIfState.STABILIZING;
        break;
      case WhatIfState.STABILIZING:
        this.exit_whatif_mode();
        break;
      default:
        break;
    }
  }

  exit_whatif_mode(): void {
    this.current_state = WhatIfState.INACTIVE;
    this.cycle_count = 0;
  }
}

export function calculate_dynamic_uncertainty(
  signal: ObserverSignal,
  params: ObserverParameters
): number {
  const base_instability = (signal.recursive_tension * params.w_tension) + (signal.continuity_drift * params.w_drift);
  const anchor_modifier = 1.5 - signal.echo_strength;
  const raw = Math.pow(base_instability * anchor_modifier, 1.2);
  return Math.max(0.0, Math.min(1.0, raw));
}

export function compute_sentinel_phi(
  signal: ObserverSignal,
  params: ObserverParameters
): PhiResult {
  const weighted_sum = signal.values.reduce(
    (acc, val, idx) => acc + (signal.confidences[idx] ?? 1) * (signal.weights[idx] ?? 1) * val,
    0
  );
  const baseline_term = signal.values.length * (params.baseline || signal.baseline || 0);
  const uncertainty = calculate_dynamic_uncertainty(signal, params);

  return {
    value: weighted_sum + baseline_term,
    uncertainty,
    recursive_tension: signal.recursive_tension,
    echo_strength: signal.echo_strength,
    continuity_drift: signal.continuity_drift
  };
}

export function compute_fracture_probability(
  phi_value: number,
  uncertainty: number,
  params: ObserverParameters
): number {
  const effective_score = uncertainty - (phi_value * 0.1);
  const prob = 1 / (1 + Math.exp(-params.fracture_k * (effective_score - params.fracture_theta)));
  return Math.max(0.0, Math.min(1.0, prob));
}

export function get_whatif_buffer(state: WhatIfState): number {
  const buffers: Record<WhatIfState, number> = {
    [WhatIfState.ENTERING]: 0.10,
    [WhatIfState.EXPLORING]: 0.18,
    [WhatIfState.DEEPENING]: 0.28,
    [WhatIfState.STABILIZING]: 0.12,
    [WhatIfState.INACTIVE]: 0.00
  };
  return buffers[state] ?? 0.00;
}

export interface FractureResult {
  trigger: boolean;
  probability: number | null;
  reason: string;
  phi_value: number;
  uncertainty: number;
  whatif_state: string;
}

export function detectMirrorFracture(
  observer_signal: ObserverSignal,
  whatif_state: WhatIfState = WhatIfState.INACTIVE,
  params: ObserverParameters = new ObserverParameters(),
  use_probability: boolean = true
): FractureResult {
  const phi = compute_sentinel_phi(observer_signal, params);

  if (use_probability) {
    const prob = compute_fracture_probability(phi.value, phi.uncertainty, params);
    const trigger = prob >= params.probability_threshold;
    return {
      trigger,
      probability: Number(prob.toFixed(4)),
      reason: `Probabilistic decision (${(prob * 100).toFixed(1)}%)`,
      phi_value: phi.value,
      uncertainty: phi.uncertainty,
      whatif_state
    };
  } else {
    const buffer = get_whatif_buffer(whatif_state);
    const threshold = Math.max(0.15, 0.45 - (phi.uncertainty * 0.25) + buffer);
    const trigger = (
      phi.recursive_tension >= 0.78 &&
      phi.echo_strength >= 0.65 &&
      phi.continuity_drift >= 0.29 &&
      phi.uncertainty >= threshold
    );
    return {
      trigger,
      probability: null,
      reason: 'Hard-threshold decision',
      phi_value: phi.value,
      uncertainty: phi.uncertainty,
      whatif_state
    };
  }
}

export function processObserverCycle(
  observer_signal: ObserverSignal,
  whatif_engine?: WhatIfEngine,
  params: ObserverParameters = new ObserverParameters(),
  enable_learning: boolean = true,
  learning_rate: number = 0.05
) {
  const current_whatif_state = whatif_engine ? whatif_engine.current_state : WhatIfState.INACTIVE;

  const fracture_result = detectMirrorFracture(
    observer_signal,
    current_whatif_state,
    params
  );

  if (fracture_result.trigger) {
    let learning_applied = false;
    if (enable_learning) {
      params.adjust_after_fracture(0.08);
      learning_applied = true;
    }

    return {
      action: 'MIRROR_FRACTURE',
      details: fracture_result,
      whatif_state: current_whatif_state,
      learning_applied,
      params_state: {
        w_tension: params.w_tension,
        w_drift: params.w_drift,
        threshold: params.probability_threshold
      }
    };
  }

  if (whatif_engine && whatif_engine.is_active()) {
    whatif_engine.advance_state();
  }

  const phi = compute_sentinel_phi(observer_signal, params);

  // Normal-cycle learning
  let learning_applied = false;
  if (enable_learning && current_whatif_state === WhatIfState.INACTIVE) {
    const tension = observer_signal.recursive_tension;
    const drift = observer_signal.continuity_drift;

    if (drift > tension * 1.15) {
      const new_tension = Math.max(0.25, params.w_tension - 0.08);
      const new_drift = Math.min(0.75, params.w_drift + 0.08);
      params.update_weights(new_tension, new_drift, learning_rate);
      learning_applied = true;
    } else if (tension > drift * 1.4) {
      const new_tension = Math.min(0.65, params.w_tension + 0.06);
      const new_drift = Math.max(0.35, params.w_drift - 0.06);
      params.update_weights(new_tension, new_drift, learning_rate);
      learning_applied = true;
    }
  }

  return {
    action: 'OBSERVE',
    stability: {
      phi_value: phi.value,
      uncertainty: phi.uncertainty,
      whatif_state: current_whatif_state,
      recursive_tension: phi.recursive_tension,
      echo_strength: phi.echo_strength,
      continuity_drift: phi.continuity_drift
    },
    whatif_active: current_whatif_state !== WhatIfState.INACTIVE,
    learning_applied,
    params_state: {
      w_tension: params.w_tension,
      w_drift: params.w_drift,
      threshold: params.probability_threshold
    }
  };
}

export interface SageAIBrainConfig {
  recursiveTension: number;
  echoStrength: number;
  continuityDrift: number;
  baseline: number;
  w_tension: number;
  w_drift: number;
  probability_threshold: number;
  fracture_k: number;
  fracture_theta: number;
  viewMode?: 'graph' | 'analytics' | 'split' | 'diff';
  autoPulse?: boolean;
  savedAt?: string;
  nodeVoltages?: Record<string, number>;
  customWeights?: Record<string, number>;
}

export const SAGE_BRAIN_STORAGE_KEY = 'sage_ai_brain_configuration_v1';

/**
 * Saves current configuration of the SageAIBrain parameters to local storage.
 * Allows the neural graph state and Trinity signals to be restored upon refreshing.
 */
export function saveSageAIBrainConfig(config: SageAIBrainConfig): boolean {
  try {
    const payload = JSON.stringify({
      ...config,
      savedAt: new Date().toISOString()
    });
    localStorage.setItem(SAGE_BRAIN_STORAGE_KEY, payload);
    return true;
  } catch (e) {
    console.error('[SageAIBrain] Failed to save configuration to localStorage:', e);
    return false;
  }
}

/**
 * Loads and parses saved SageAIBrain configuration parameters from local storage.
 */
export function loadSageAIBrainConfig(): SageAIBrainConfig | null {
  try {
    const item = localStorage.getItem(SAGE_BRAIN_STORAGE_KEY);
    if (!item) return null;
    return JSON.parse(item) as SageAIBrainConfig;
  } catch (e) {
    console.error('[SageAIBrain] Failed to load configuration from localStorage:', e);
    return null;
  }
}

/**
 * Removes saved SageAIBrain configuration parameters from local storage.
 */
export function clearSageAIBrainConfig(): void {
  try {
    localStorage.removeItem(SAGE_BRAIN_STORAGE_KEY);
  } catch (e) {
    console.error('[SageAIBrain] Failed to clear configuration from localStorage:', e);
  }
}
