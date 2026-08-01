import React, { useEffect, useRef, useState, useMemo, useCallback } from 'react';
import * as d3 from 'd3';
import {
  Brain,
  Zap,
  Activity,
  Filter,
  RotateCcw,
  Radio,
  Shield,
  Eye,
  Layers,
  ArrowRight,
  ArrowLeft,
  Sparkles,
  Database,
  Cpu,
  Gauge,
  Info,
  X,
  Plus,
  Minus
} from 'lucide-react';

export interface NeuralNode extends d3.SimulationNodeDatum {
  id: string;
  label: string;
  category: 'executive' | 'sensory' | 'memory' | 'neurochem' | 'observer' | 'subconscious';
  module: string;
  activity: number; // 0.0 to 1.0
  description: string;
  color: string;
  voltage: number; // e.g. -70mV to +30mV
  threshold: number; // e.g. -55mV
  firingRate: number; // Hz
  memoryType?: 'Episodic' | 'Semantic' | 'Working' | 'Procedural' | 'Reflexive';
  details?: Record<string, string | number>;
  activationHistory: number[]; // recent voltage spikes
}

export interface NeuralLink extends d3.SimulationLinkDatum<NeuralNode> {
  id: string;
  source: string | NeuralNode;
  target: string | NeuralNode;
  strength: number; // 0.1 to 1.0 force strength
  weight: number; // 0.05 to 1.00 explicit memory connection weight
  type: 'synapse' | 'endocrine' | 'feedback' | 'safeguard' | 'memory_retrieval';
  label?: string;
  decayRate: number; // decay per cycle
  bandwidth: number; // MB/s or spikes/s
}

interface NeuralForceGraphProps {
  recursiveTension?: number;
  echoStrength?: number;
  continuityDrift?: number;
  w_tension?: number;
  w_drift?: number;
  uncertainty?: number;
  phiValue?: number;
  isFractured?: boolean;
  onSelectNode?: (node: NeuralNode | null) => void;
  selectedNodeId?: string | null;
}

const INITIAL_NODES: NeuralNode[] = [
  // Executive Core
  {
    id: 'sage_brain',
    label: 'Sage AI Brain',
    category: 'executive',
    module: 'com.sage.brain.SageAIBrain',
    activity: 0.92,
    color: '#ef4444',
    voltage: -42,
    threshold: -55,
    firingRate: 88,
    memoryType: 'Working',
    description: 'Central executive orchestrator managing cognitive loops, memory retrieval, & state transitions.',
    details: { Status: 'AWAKE', Load: '0.42', Priority: 'High', SynapticLoad: '88%' },
    activationHistory: [-70, -68, -55, 20, 10, -60, -70, -42]
  },
  {
    id: 'spark_core',
    label: 'Spark Core',
    category: 'executive',
    module: 'com.sage.brain.SparkCore',
    activity: 0.85,
    color: '#f59e0b',
    voltage: -48,
    threshold: -55,
    firingRate: 74,
    memoryType: 'Working',
    description: 'Calculates Integrated Information Phi (Φ) across cognitive state vectors.',
    details: { Phi: '0.82', IntegratedFactor: '0.70', SubspaceDim: '12D' },
    activationHistory: [-70, -65, -50, 15, -40, -68, -48]
  },
  {
    id: 'cns_core',
    label: 'Central Nervous System',
    category: 'executive',
    module: 'com.sage.cns.CentralNervousSystem',
    activity: 0.80,
    color: '#10b981',
    voltage: -52,
    threshold: -55,
    firingRate: 62,
    memoryType: 'Reflexive',
    description: 'Event-driven core pulse engine handling RawStimulus routing & action execution.',
    details: { OperatingMode: 'RELAXED', QueueCap: '256 msgs', Latency: '1.2ms' },
    activationHistory: [-70, -60, -52, -50, -45, -52]
  },
  {
    id: 'cognitive_core',
    label: 'Cognitive Cortex Adapter',
    category: 'executive',
    module: 'com.sage.brain.SageCognitiveCoreAdapter',
    activity: 0.75,
    color: '#3b82f6',
    voltage: -58,
    threshold: -55,
    firingRate: 54,
    memoryType: 'Procedural',
    description: 'Adapter evaluating motor responses, priority decision trees, and semantic policy goals.',
    details: { MotorAction: 'INVESTIGATE', Priority: 50, PolicyVersion: 'v2.4' },
    activationHistory: [-70, -68, -62, -58, -55, -58]
  },

  // Sensory & Reflex
  {
    id: 'thalamus',
    label: 'Thalamus',
    category: 'sensory',
    module: 'com.sage.brain.Thalamus',
    activity: 0.70,
    color: '#a855f7',
    voltage: -62,
    threshold: -55,
    firingRate: 48,
    memoryType: 'Reflexive',
    description: 'Filters and relays incoming nerve signals based on dopamine salience gating.',
    details: { SalienceCutoff: '0.30', Modality: 'CHEMO/MECH', PassThroughRate: '91%' },
    activationHistory: [-70, -66, -64, -62]
  },
  {
    id: 'spinal_cord',
    label: 'Spinal Cord',
    category: 'sensory',
    module: 'com.sage.brain.SpinalCord',
    activity: 0.65,
    color: '#ec4899',
    voltage: -65,
    threshold: -55,
    firingRate: 36,
    memoryType: 'Reflexive',
    description: 'Evaluates fast nociceptive reflex loops bypassing cortex for rapid self-preservation.',
    details: { PainThreshold: '0.70', Action: 'Withdraw', ReflexTime: '0.4ms' },
    activationHistory: [-70, -68, -65]
  },

  // Neurochemistry & Endocrine
  {
    id: 'neurochem',
    label: 'NeuroChemical Env',
    category: 'neurochem',
    module: 'com.sage.brain.NeuroChemicalEnvironment',
    activity: 0.82,
    color: '#06b6d4',
    voltage: -50,
    threshold: -55,
    firingRate: 68,
    description: 'Maintains neurotransmitter levels (Dopamine, Serotonin, Cortisol, Adrenaline).',
    details: { Dopamine: '0.65', Serotonin: '0.50', Cortisol: '0.28', Adrenaline: '0.34' },
    activationHistory: [-70, -58, -52, -50]
  },
  {
    id: 'endocrine',
    label: 'Sage Endocrine Adapter',
    category: 'neurochem',
    module: 'com.sage.brain.SageEndocrineAdapter',
    activity: 0.60,
    color: '#14b8a6',
    voltage: -64,
    threshold: -55,
    firingRate: 30,
    description: 'Translates raw stimuli into emotional valence & arousal context vectors.',
    details: { Valence: '+0.32', Arousal: '0.45', HormoneLevel: 'Nominal' },
    activationHistory: [-70, -66, -64]
  },

  // Memory Systems
  {
    id: 'sage_memory',
    label: 'Sage Memory System',
    category: 'memory',
    module: 'com.sage.brain.SageMemorySystem',
    activity: 0.88,
    color: '#eab308',
    voltage: -45,
    threshold: -55,
    firingRate: 82,
    memoryType: 'Semantic',
    description: 'Tri-tier memory architecture managing Episodic, Semantic, & Working Memory retrieval weights.',
    details: { WorkingMemoryCap: '20 slots', EpisodicEntries: 142, RecallEfficiency: '94.2%' },
    activationHistory: [-70, -62, -45, 12, -38, -45]
  },
  {
    id: 'damn1_memory',
    label: 'Damn1 Memory Engine',
    category: 'memory',
    module: 'com.sage.brain.Damn1MemoryEngine',
    activity: 0.78,
    color: '#84cc16',
    voltage: -54,
    threshold: -55,
    firingRate: 58,
    memoryType: 'Episodic',
    description: 'High-speed cached LRU store for instantaneous stimulus pattern recall & vector embedding matches.',
    details: { CacheCapacity: 1000, HitRate: '98.4%', MutexLock: 'Active' },
    activationHistory: [-70, -60, -54]
  },
  {
    id: 'neuroplasticity',
    label: 'NeuroPlasticity Manager',
    category: 'memory',
    module: 'com.sage.brain.NeuroPlasticityManager',
    activity: 0.58,
    color: '#8b5cf6',
    voltage: -66,
    threshold: -55,
    firingRate: 24,
    memoryType: 'Procedural',
    description: 'Manages idle synaptic weight maintenance, Hebbian learning updates, & sleep consolidation.',
    details: { MaintenanceState: 'Active', PruneRate: '0.02/s', PlasticityIndex: '1.42' },
    activationHistory: [-70, -68, -66]
  },

  // Subconscious & Dreams
  {
    id: 'dream_engine',
    label: 'Dream Engine',
    category: 'subconscious',
    module: 'com.sage.brain.DreamEngine',
    activity: 0.42,
    color: '#6366f1',
    voltage: -68,
    threshold: -55,
    firingRate: 18,
    memoryType: 'Episodic',
    description: 'Generates poetic narrative consolidations during sleep cycles to strengthen long-term memory weights.',
    details: { PoeticIndex: '0.80', Consolidation: 'Standby', REMPhase: 'NREM-2' },
    activationHistory: [-70, -69, -68]
  },
  {
    id: 'circadian',
    label: 'Circadian Rhythm',
    category: 'subconscious',
    module: 'com.sage.brain.CircadianRhythm',
    activity: 0.62,
    color: '#38bdf8',
    voltage: -63,
    threshold: -55,
    firingRate: 32,
    description: 'Tracks sleep cycle counters and triggers physiological sleep/wake transitions.',
    details: { CycleCounter: 42, NextSleepIn: '120m', Melatonin: '0.15' },
    activationHistory: [-70, -65, -63]
  },
  {
    id: 'voice_engine',
    label: 'Voice Output Engine',
    category: 'subconscious',
    module: 'com.sage.brain.VoiceOutputEngine',
    activity: 0.38,
    color: '#f43f5e',
    voltage: -69,
    threshold: -55,
    firingRate: 14,
    description: 'Acoustic TTS speech synthesis engine for dream logs & cognitive state broadcasts.',
    details: { Pitch: '1.05', Rate: '0.95', Locale: 'en_US', BufferUsage: '12%' },
    activationHistory: [-70, -69.5, -69]
  },

  // Sentinel Observer Safeguard
  {
    id: 'sentinel_observer',
    label: 'Sentinel Observer',
    category: 'observer',
    module: 'com.sage.brain.SentinelObserver',
    activity: 0.95,
    color: '#ff3b30',
    voltage: -35,
    threshold: -55,
    firingRate: 96,
    memoryType: 'Reflexive',
    description: 'Calculates Φ_sentinel, dynamic uncertainty Δ(t), and Mirror Fracture risk in real-time.',
    details: { FractureK: 12.0, Theta: 0.45, ProbThreshold: '65%', Mode: 'SAFEGUARD_ACTIVE' },
    activationHistory: [-70, -50, -35, 25, 5, -35]
  },
  {
    id: 'whatif_engine',
    label: 'WhatIf State Machine',
    category: 'observer',
    module: 'com.sage.brain.WhatIfEngine',
    activity: 0.68,
    color: '#22d3ee',
    voltage: -56,
    threshold: -55,
    firingRate: 44,
    description: 'Modulates speculative thinking buffers across ENTERING->STABILIZING states.',
    details: { CurrentState: 'STABILIZING', BufferAdded: '+28%', SpeculativeDepth: '4' },
    activationHistory: [-70, -62, -56]
  }
];

const INITIAL_LINKS: NeuralLink[] = [
  { id: 'l1', source: 'sage_brain', target: 'cns_core', strength: 0.9, weight: 0.92, type: 'synapse', label: 'W: 0.92', decayRate: 0.01, bandwidth: 240 },
  { id: 'l2', source: 'sage_brain', target: 'spark_core', strength: 0.95, weight: 0.98, type: 'synapse', label: 'W: 0.98', decayRate: 0.005, bandwidth: 512 },
  { id: 'l3', source: 'sage_brain', target: 'sage_memory', strength: 0.92, weight: 0.95, type: 'memory_retrieval', label: 'W: 0.95', decayRate: 0.01, bandwidth: 480 },
  { id: 'l4', source: 'cns_core', target: 'cognitive_core', strength: 0.85, weight: 0.88, type: 'synapse', label: 'W: 0.88', decayRate: 0.02, bandwidth: 180 },
  { id: 'l5', source: 'cognitive_core', target: 'spark_core', strength: 0.8, weight: 0.82, type: 'synapse', label: 'W: 0.82', decayRate: 0.02, bandwidth: 120 },
  { id: 'l6', source: 'thalamus', target: 'cns_core', strength: 0.75, weight: 0.78, type: 'synapse', label: 'W: 0.78', decayRate: 0.03, bandwidth: 96 },
  { id: 'l7', source: 'thalamus', target: 'damn1_memory', strength: 0.72, weight: 0.76, type: 'memory_retrieval', label: 'W: 0.76', decayRate: 0.025, bandwidth: 140 },
  { id: 'l8', source: 'spinal_cord', target: 'cns_core', strength: 0.7, weight: 0.72, type: 'synapse', label: 'W: 0.72', decayRate: 0.05, bandwidth: 64 },
  { id: 'l9', source: 'neurochem', target: 'thalamus', strength: 0.8, weight: 0.84, type: 'endocrine', label: 'W: 0.84', decayRate: 0.015, bandwidth: 210 },
  { id: 'l10', source: 'neurochem', target: 'endocrine', strength: 0.85, weight: 0.89, type: 'endocrine', label: 'W: 0.89', decayRate: 0.01, bandwidth: 320 },
  { id: 'l11', source: 'endocrine', target: 'cognitive_core', strength: 0.7, weight: 0.74, type: 'endocrine', label: 'W: 0.74', decayRate: 0.02, bandwidth: 110 },
  { id: 'l12', source: 'sage_memory', target: 'damn1_memory', strength: 0.9, weight: 0.94, type: 'memory_retrieval', label: 'W: 0.94', decayRate: 0.008, bandwidth: 620 },
  { id: 'l13', source: 'sage_memory', target: 'cognitive_core', strength: 0.85, weight: 0.88, type: 'memory_retrieval', label: 'W: 0.88', decayRate: 0.012, bandwidth: 410 },
  { id: 'l14', source: 'neuroplasticity', target: 'sage_memory', strength: 0.82, weight: 0.86, type: 'feedback', label: 'W: 0.86', decayRate: 0.005, bandwidth: 150 },
  { id: 'l15', source: 'neuroplasticity', target: 'damn1_memory', strength: 0.75, weight: 0.79, type: 'feedback', label: 'W: 0.79', decayRate: 0.04, bandwidth: 88 },
  { id: 'l16', source: 'circadian', target: 'sage_brain', strength: 0.8, weight: 0.82, type: 'feedback', label: 'W: 0.82', decayRate: 0.01, bandwidth: 50 },
  { id: 'l17', source: 'circadian', target: 'dream_engine', strength: 0.7, weight: 0.75, type: 'feedback', label: 'W: 0.75', decayRate: 0.02, bandwidth: 75 },
  { id: 'l18', source: 'dream_engine', target: 'sage_memory', strength: 0.75, weight: 0.78, type: 'memory_retrieval', label: 'W: 0.78', decayRate: 0.015, bandwidth: 220 },
  { id: 'l19', source: 'dream_engine', target: 'voice_engine', strength: 0.65, weight: 0.68, type: 'synapse', label: 'W: 0.68', decayRate: 0.03, bandwidth: 90 },
  { id: 'l20', source: 'sentinel_observer', target: 'spark_core', strength: 0.95, weight: 0.96, type: 'safeguard', label: 'W: 0.96', decayRate: 0.002, bandwidth: 512 },
  { id: 'l21', source: 'sentinel_observer', target: 'sage_brain', strength: 1.0, weight: 1.0, type: 'safeguard', label: 'W: 1.00', decayRate: 0.001, bandwidth: 1024 },
  { id: 'l22', source: 'whatif_engine', target: 'sentinel_observer', strength: 0.85, weight: 0.89, type: 'safeguard', label: 'W: 0.89', decayRate: 0.01, bandwidth: 380 }
];

export const NeuralForceGraph: React.FC<NeuralForceGraphProps> = ({
  recursiveTension = 0.42,
  echoStrength = 0.75,
  continuityDrift = 0.22,
  w_tension = 0.40,
  w_drift = 0.60,
  uncertainty = 0.35,
  phiValue = 0.82,
  isFractured = false,
  onSelectNode,
  selectedNodeId
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  
  const [nodes, setNodes] = useState<NeuralNode[]>(INITIAL_NODES);
  const [selectedNode, setSelectedNode] = useState<NeuralNode | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [pulseActive, setPulseActive] = useState<boolean>(false);
  const [showWeights, setShowWeights] = useState<boolean>(true);
  const [stimulatedNodeId, setStimulatedNodeId] = useState<string | null>(null);
  const simulationRef = useRef<d3.Simulation<NeuralNode, NeuralLink> | null>(null);

  // Sync external selectedNodeId if passed
  useEffect(() => {
    if (selectedNodeId) {
      const match = nodes.find(n => n.id === selectedNodeId);
      if (match) setSelectedNode(match);
    }
  }, [selectedNodeId, nodes]);

  // Dynamic clone of nodes & links for filtering/d3 manipulation
  const graphData = useMemo(() => {
    const filteredNodes = nodes.filter(
      node => categoryFilter === 'all' || node.category === categoryFilter
    ).map(node => {
      let act = node.activity;
      let volt = node.voltage;

      // Adjust dynamic telemetry properties
      if (node.id === 'sentinel_observer') {
        act = Math.min(1.0, uncertainty + 0.3);
        volt = isFractured ? 25 : -70 + act * 50;
      } else if (node.id === 'whatif_engine') {
        act = Math.min(1.0, recursiveTension + 0.2);
        volt = -70 + act * 45;
      } else if (node.id === 'sage_memory') {
        act = Math.min(1.0, echoStrength * 0.9 + 0.1);
        volt = -70 + act * 48;
      }

      return {
        ...node,
        activity: act,
        voltage: volt
      };
    });

    const nodeIds = new Set(filteredNodes.map(n => n.id));

    const filteredLinks = INITIAL_LINKS.filter(link => {
      const s = typeof link.source === 'object' ? (link.source as NeuralNode).id : link.source;
      const t = typeof link.target === 'object' ? (link.target as NeuralNode).id : link.target;
      return nodeIds.has(s) && nodeIds.has(t);
    }).map(link => {
      const newLink = { ...link };
      // Dynamically calculate link weights based on Sentinel observer parameters
      let dynamicWeight = newLink.weight;
      if (newLink.source === 'sage_brain' || newLink.target === 'sage_brain') {
        dynamicWeight = Math.min(1.0, newLink.weight * (1.0 + (w_tension - 0.40) * 0.5));
      }
      if (newLink.source === 'cns_core' || newLink.target === 'cns_core') {
        dynamicWeight = Math.max(0.1, newLink.weight * (1.0 - (w_drift - 0.60) * 0.5));
      }
      if (newLink.source === 'sentinel_observer' || newLink.target === 'sentinel_observer') {
         dynamicWeight = Math.min(1.0, newLink.weight * (1.0 + uncertainty * 0.5));
      }
      if (newLink.type === 'memory_retrieval') {
        dynamicWeight = Math.max(0.1, newLink.weight * echoStrength);
      }
      
      newLink.weight = Number(dynamicWeight.toFixed(2));
      newLink.label = `W: ${newLink.weight}`;
      return newLink;
    });

    return { nodes: filteredNodes, links: filteredLinks };
  }, [nodes, categoryFilter, uncertainty, recursiveTension, echoStrength, w_tension, w_drift, isFractured]);

  // Main D3 force layout effect
  useEffect(() => {
    if (!svgRef.current || !containerRef.current) return;

    let width = containerRef.current.clientWidth || 700;
    let height = containerRef.current.clientHeight || 450;

    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove(); // Clear previous render

    // Setup SVG canvas with zoom support
    const g = svg.append('g').attr('class', 'graph-group');

    const zoom = d3.zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.3, 3])
      .on('zoom', (event) => {
        g.attr('transform', event.transform);
      });

    svg.call(zoom as any);

    // Definitions for markers (arrowheads) and gradients
    const defs = svg.append('defs');

    // Arrowhead marker default
    defs.append('marker')
      .attr('id', 'arrowhead-default')
      .attr('viewBox', '0 -5 10 10')
      .attr('refX', 22)
      .attr('refY', 0)
      .attr('markerWidth', 6)
      .attr('markerHeight', 6)
      .attr('orient', 'auto')
      .append('path')
      .attr('d', 'M0,-5L10,0L0,5')
      .attr('fill', '#444444');

    // Arrowhead marker memory retrieval
    defs.append('marker')
      .attr('id', 'arrowhead-memory')
      .attr('viewBox', '0 -5 10 10')
      .attr('refX', 22)
      .attr('refY', 0)
      .attr('markerWidth', 7)
      .attr('markerHeight', 7)
      .attr('orient', 'auto')
      .append('path')
      .attr('d', 'M0,-5L10,0L0,5')
      .attr('fill', '#eab308');

    // Arrowhead marker safeguard
    defs.append('marker')
      .attr('id', 'arrowhead-safeguard')
      .attr('viewBox', '0 -5 10 10')
      .attr('refX', 24)
      .attr('refY', 0)
      .attr('markerWidth', 7)
      .attr('markerHeight', 7)
      .attr('orient', 'auto')
      .append('path')
      .attr('d', 'M0,-5L10,0L0,5')
      .attr('fill', '#ff3b30');

    // Create force simulation
    const simulation = d3.forceSimulation<NeuralNode>(graphData.nodes)
      .force('link', d3.forceLink<NeuralNode, NeuralLink>(graphData.links)
        .id((d) => d.id)
        .distance(width < 500 ? 70 : 95)
        .strength(d => d.strength)
      )
      .force('charge', d3.forceManyBody().strength(width < 500 ? -180 : -260))
      .force('center', d3.forceCenter(width / 2, height / 2))
      .force('collision', d3.forceCollide().radius(width < 500 ? 24 : 32));

    // Handle container resize observer
    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        width = entry.contentRect.width || width;
        height = entry.contentRect.height || height;
        simulation.force('center', d3.forceCenter(width / 2, height / 2));
        simulation.alpha(0.3).restart();
      }
    });

    if (containerRef.current) {
      resizeObserver.observe(containerRef.current);
    }

    simulationRef.current = simulation;

    // Render Links (Synapses with weight encodings)
    const linkGroup = g.append('g').attr('class', 'links');

    const link = linkGroup
      .selectAll('line')
      .data(graphData.links)
      .enter()
      .append('line')
      .attr('stroke-width', d => Math.max(1.2, d.weight * 3.8)) // Stroke width scales directly with memory connection weight
      .attr('stroke', d => {
        if (d.type === 'safeguard') return isFractured ? '#ff3b30' : '#ff3b30';
        if (d.type === 'memory_retrieval') return '#eab308';
        if (d.type === 'endocrine') return '#06b6d4';
        if (d.type === 'feedback') return '#a855f7';
        return '#444444';
      })
      .attr('stroke-opacity', d => 0.4 + d.weight * 0.5)
      .attr('stroke-dasharray', d => d.type === 'feedback' ? '4 3' : 'none')
      .attr('marker-end', d => {
        if (d.type === 'safeguard') return 'url(#arrowhead-safeguard)';
        if (d.type === 'memory_retrieval') return 'url(#arrowhead-memory)';
        return 'url(#arrowhead-default)';
      });

    // Link Weight Labels
    const linkLabels = g.append('g')
      .attr('class', 'link-labels')
      .style('display', showWeights ? 'block' : 'none')
      .selectAll('g')
      .data(graphData.links)
      .enter()
      .append('g')
      .attr('class', 'link-label-group');

    linkLabels.append('rect')
      .attr('fill', '#050505')
      .attr('stroke', '#222222')
      .attr('rx', 2)
      .attr('ry', 2)
      .attr('padding', '2px');

    linkLabels.append('text')
      .text(d => `W:${d.weight.toFixed(2)}`)
      .attr('font-size', '8px')
      .attr('fill', d => {
        if (d.type === 'memory_retrieval') return '#eab308';
        if (d.type === 'safeguard') return '#ff3b30';
        return '#999999';
      })
      .attr('font-family', 'monospace')
      .attr('font-weight', 'bold')
      .attr('text-anchor', 'middle')
      .attr('dy', 3);

    // Node Groups
    const node = g.append('g')
      .attr('class', 'nodes')
      .selectAll('.node')
      .data(graphData.nodes)
      .enter()
      .append('g')
      .attr('class', 'node')
      .style('cursor', 'pointer')
      .call(
        d3.drag<SVGGElement, NeuralNode>()
          .on('start', (event, d) => {
            if (!event.active) simulation.alphaTarget(0.3).restart();
            d.fx = d.x;
            d.fy = d.y;
          })
          .on('drag', (event, d) => {
            d.fx = event.x;
            d.fy = event.y;
          })
          .on('end', (event, d) => {
            if (!event.active) simulation.alphaTarget(0);
            d.fx = null;
            d.fy = null;
          })
      );

    // Outer Glow Circle for active/stress nodes
    node.append('circle')
      .attr('r', d => 14 + d.activity * 8)
      .attr('fill', d => d.color)
      .attr('opacity', d => d.id === stimulatedNodeId ? 0.45 : 0.15)
      .attr('class', d => d.id === stimulatedNodeId ? 'animate-ping' : 'pulse-circle');

    // Inner Solid Node Circle
    node.append('circle')
      .attr('r', 13)
      .attr('fill', d => {
        if (d.id === 'sentinel_observer' && isFractured) return '#ef4444';
        return d.color;
      })
      .attr('stroke', d => selectedNode?.id === d.id ? '#ffffff' : '#050505')
      .attr('stroke-width', d => selectedNode?.id === d.id ? 3 : 2);

    // Activity Voltage Ring
    node.append('circle')
      .attr('r', 16)
      .attr('fill', 'none')
      .attr('stroke', d => d.color)
      .attr('stroke-width', 1.8)
      .attr('stroke-dasharray', d => `${d.activity * 100} 100`)
      .attr('transform', 'rotate(-90)');

    // Node Icon/Text Abbreviation inside node
    node.append('text')
      .text(d => d.label.substring(0, 2).toUpperCase())
      .attr('text-anchor', 'middle')
      .attr('dy', 4)
      .attr('fill', '#050505')
      .attr('font-weight', 'bold')
      .attr('font-size', '10px')
      .attr('font-family', 'monospace');

    // Label under node
    node.append('text')
      .text(d => d.label)
      .attr('text-anchor', 'middle')
      .attr('dy', 28)
      .attr('fill', d => selectedNode?.id === d.id ? '#ffffff' : '#cccccc')
      .attr('font-size', '10px')
      .attr('font-family', 'monospace')
      .attr('font-weight', d => selectedNode?.id === d.id ? 'bold' : '500');

    // Voltage Badge above node
    node.append('text')
      .text(d => `${d.voltage > 0 ? '+' : ''}${Math.round(d.voltage)}mV`)
      .attr('text-anchor', 'middle')
      .attr('dy', -20)
      .attr('fill', d => d.voltage > d.threshold ? '#00FF41' : '#888888')
      .attr('font-size', '8px')
      .attr('font-family', 'monospace')
      .attr('font-weight', 'bold');

    // Node Mouse Click Event for Detailed Activation Analysis
    node.on('click', (event, d) => {
      event.stopPropagation();
      setSelectedNode(d);
      if (onSelectNode) onSelectNode(d);
    });

    node.on('mouseover', function (event, d) {
      d3.select(this).select('circle:nth-child(2)').attr('stroke', '#ffffff').attr('stroke-width', 3);
      
      // Highlight connected links
      link.style('stroke-opacity', l => {
        const s = typeof l.source === 'object' ? (l.source as NeuralNode).id : l.source;
        const t = typeof l.target === 'object' ? (l.target as NeuralNode).id : l.target;
        return (s === d.id || t === d.id) ? 1.0 : 0.15;
      }).style('stroke-width', l => {
        const s = typeof l.source === 'object' ? (l.source as NeuralNode).id : l.source;
        const t = typeof l.target === 'object' ? (l.target as NeuralNode).id : l.target;
        return (s === d.id || t === d.id) ? 4.5 : Math.max(1, l.weight * 2.5);
      });
    });

    node.on('mouseout', function (event, d) {
      if (selectedNode?.id !== d.id) {
        d3.select(this).select('circle:nth-child(2)').attr('stroke', '#050505').attr('stroke-width', 2);
      }
      link.style('stroke-opacity', d => 0.4 + d.weight * 0.5)
        .style('stroke-width', d => Math.max(1.2, d.weight * 3.8));
    });

    // Reset selection when clicking background canvas
    svg.on('click', () => {
      setSelectedNode(null);
      if (onSelectNode) onSelectNode(null);
    });

    // Tick update loop
    simulation.on('tick', () => {
      link
        .attr('x1', d => (d.source as NeuralNode).x!)
        .attr('y1', d => (d.source as NeuralNode).y!)
        .attr('x2', d => (d.target as NeuralNode).x!)
        .attr('y2', d => (d.target as NeuralNode).y!);

      linkLabels
        .attr('transform', d => {
          const x = ((d.source as NeuralNode).x! + (d.target as NeuralNode).x!) / 2;
          const y = ((d.source as NeuralNode).y! + (d.target as NeuralNode).y!) / 2;
          return `translate(${x},${y})`;
        });

      node.attr('transform', d => `translate(${d.x},${d.y})`);
    });

    return () => {
      simulation.stop();
      resizeObserver.disconnect();
    };
  }, [graphData, isFractured, showWeights, selectedNode, stimulatedNodeId, onSelectNode]);

  // Pulse animation wave simulation
  const handleTriggerPulse = useCallback(() => {
    setPulseActive(true);
    if (!simulationRef.current) return;
    
    simulationRef.current.alpha(0.6).restart();
    
    setTimeout(() => {
      setPulseActive(false);
    }, 1500);
  }, []);

  // Stimulate a specific node's electrical potential
  const handleStimulateNode = useCallback((nodeId: string, deltaVoltage: number = 35) => {
    setStimulatedNodeId(nodeId);

    setNodes(prev => prev.map(n => {
      if (n.id === nodeId) {
        const newVoltage = Math.min(30, n.voltage + deltaVoltage);
        const newAct = Math.min(1.0, n.activity + 0.25);
        const newHistory = [...n.activationHistory, newVoltage].slice(-10);
        return {
          ...n,
          voltage: newVoltage,
          activity: newAct,
          activationHistory: newHistory
        };
      }
      return n;
    }));

    if (simulationRef.current) {
      simulationRef.current.alpha(0.4).restart();
    }

    setTimeout(() => {
      setStimulatedNodeId(null);
    }, 1200);
  }, []);

  // Reset zoom view
  const handleResetZoom = () => {
    if (!svgRef.current) return;
    const svg = d3.select(svgRef.current);
    svg.transition().duration(500).call(
      (d3.zoom().transform as any),
      d3.zoomIdentity
    );
  };

  // Compute connected links for the selected node
  const selectedNodeConnections = useMemo(() => {
    if (!selectedNode) return [];
    return INITIAL_LINKS.filter(link => {
      const s = typeof link.source === 'object' ? (link.source as NeuralNode).id : link.source;
      const t = typeof link.target === 'object' ? (link.target as NeuralNode).id : link.target;
      return s === selectedNode.id || t === selectedNode.id;
    }).map(link => {
      const sId = typeof link.source === 'object' ? (link.source as NeuralNode).id : link.source;
      const tId = typeof link.target === 'object' ? (link.target as NeuralNode).id : link.target;
      const isOutbound = sId === selectedNode.id;
      const otherId = isOutbound ? tId : sId;
      const otherNode = nodes.find(n => n.id === otherId);

      return {
        link,
        direction: isOutbound ? 'outbound' : 'inbound',
        otherNode
      };
    });
  }, [selectedNode, nodes]);

  return (
    <div className="w-full h-full flex flex-col bg-[#070707] border border-[#222222] relative overflow-hidden font-mono">
      {/* Top Controls Overlay */}
      <div className="p-2 bg-[#0D0D0D]/90 border-b border-[#222222] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 z-10">
        <div className="flex items-center gap-2 flex-wrap">
          <Brain className="w-4 h-4 text-red-500 shrink-0" />
          <span className="text-xs font-bold text-white uppercase tracking-wider">
            Sage AI Brain • Neural Weight Graph
          </span>
          <span className="text-[10px] px-1.5 py-0.5 bg-red-500/10 border border-red-500/30 text-red-400 font-mono">
            {graphData.nodes.length} Neurons / {graphData.links.length} Synapses
          </span>
        </div>

        {/* Filter & Controls */}
        <div className="flex items-center gap-2 flex-wrap w-full sm:w-auto justify-between sm:justify-end">
          <div className="flex items-center gap-1 text-[10px] text-[#888888]">
            <Filter className="w-3 h-3 text-cyan-400 shrink-0" />
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="bg-[#141414] border border-[#333333] text-white text-[10px] px-2 py-1.5 rounded focus:outline-none focus:border-red-500 min-h-[36px] sm:min-h-[28px]"
            >
              <option value="all">All Subsystems</option>
              <option value="executive">Executive Core</option>
              <option value="sensory">Sensory & Reflex</option>
              <option value="neurochem">Neurochemistry</option>
              <option value="memory">Memory System</option>
              <option value="subconscious">Subconscious & Dream</option>
              <option value="observer">Sentinel Observer</option>
            </select>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setShowWeights(!showWeights)}
              className={`px-2 py-1.5 text-[10px] border flex items-center gap-1 uppercase transition-all min-h-[36px] sm:min-h-[28px] touch-manipulation ${
                showWeights
                  ? 'bg-amber-950/60 border-amber-500 text-amber-400 font-bold'
                  : 'bg-[#181818] border-[#333333] text-[#888888]'
              }`}
              title="Toggle Connection Weight Labels"
            >
              <Database className="w-3 h-3" />
              <span>Weights</span>
            </button>

            <button
              onClick={handleTriggerPulse}
              className={`px-2.5 py-1.5 text-[10px] border flex items-center gap-1 uppercase transition-all min-h-[36px] sm:min-h-[28px] touch-manipulation ${
                pulseActive
                  ? 'bg-red-600 border-red-400 text-black font-bold animate-pulse'
                  : 'bg-[#181818] border-[#333333] text-red-400 hover:border-red-500'
              }`}
              title="Inject Synaptic Pulse Wave"
            >
              <Radio className="w-3.5 h-3.5" />
              <span>{pulseActive ? 'Pulsing...' : 'Inject Pulse'}</span>
            </button>

            <button
              onClick={handleResetZoom}
              className="p-2 sm:p-1 bg-[#181818] border border-[#333333] text-[#888888] hover:text-white rounded min-h-[36px] min-w-[36px] sm:min-h-[28px] sm:min-w-[28px] flex items-center justify-center touch-manipulation"
              title="Reset Zoom"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Main SVG D3 Render Canvas */}
      <div ref={containerRef} className="flex-1 w-full h-full relative cursor-grab active:cursor-grabbing min-h-[320px]">
        <svg ref={svgRef} className="w-full h-full touch-none" style={{ touchAction: 'none' }} />

        {/* Floating Legend Overlay */}
        <div className="absolute bottom-2 left-2 p-1.5 sm:p-2 bg-[#0A0A0A]/90 border border-[#222222] text-[8px] sm:text-[9px] flex flex-wrap gap-2 sm:gap-3 backdrop-blur pointer-events-none max-w-[80%] sm:max-w-none z-10">
          <div className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-[#ef4444]" /> Executive</div>
          <div className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-[#a855f7]" /> Sensory</div>
          <div className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-[#06b6d4]" /> Neurochem</div>
          <div className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-[#eab308]" /> Memory Retrieval</div>
          <div className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-[#6366f1]" /> Subconscious</div>
          <div className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-[#ff3b30]" /> Observer Safeguard</div>
        </div>

        {/* Detailed Activation Analysis Panel Drawer (Opened when clicking any node) */}
        {selectedNode && (
          <div className="absolute top-2 right-2 bottom-2 w-full sm:w-80 md:w-96 p-3 bg-[#0D0D0D]/95 border border-[#333333] backdrop-blur text-xs text-[#ededed] shadow-2xl flex flex-col gap-3 z-20 overflow-y-auto custom-scrollbar animate-in fade-in duration-200">
            {/* Drawer Title Bar */}
            <div className="flex items-center justify-between border-b border-[#222222] pb-2">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: selectedNode.color }} />
                <div>
                  <h4 className="font-bold text-white text-xs uppercase tracking-wider">{selectedNode.label}</h4>
                  <span className="text-[9px] text-[#888888] font-mono">{selectedNode.module}</span>
                </div>
              </div>
              <button
                onClick={() => setSelectedNode(null)}
                className="p-1 text-[#888888] hover:text-white rounded hover:bg-[#222222] min-w-[28px] min-h-[28px] flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Voltage & Activation Analysis Gauge Header */}
            <div className="p-2.5 bg-[#050505] border border-[#222222] flex flex-col gap-2">
              <div className="flex items-center justify-between text-[10px]">
                <div className="flex items-center gap-1.5">
                  <Gauge className="w-3.5 h-3.5 text-cyan-400" />
                  <span className="text-white font-bold uppercase">Membrane Potential (V_m)</span>
                </div>
                <span className={`font-mono font-bold ${selectedNode.voltage > selectedNode.threshold ? 'text-emerald-400' : 'text-cyan-400'}`}>
                  {Math.round(selectedNode.voltage)} mV
                </span>
              </div>

              {/* Voltage Bar */}
              <div className="w-full bg-[#1A1A1A] h-2.5 relative overflow-hidden border border-[#333333]">
                {/* Threshold Marker line */}
                <div className="absolute top-0 bottom-0 w-0.5 bg-red-500 z-10" style={{ left: '30%' }} title="Threshold (-55mV)" />
                <div
                  className={`h-full transition-all duration-300 ${
                    selectedNode.voltage > selectedNode.threshold ? 'bg-emerald-500' : 'bg-cyan-500'
                  }`}
                  style={{ width: `${Math.min(100, Math.max(0, ((selectedNode.voltage + 70) / 100) * 100))}%` }}
                />
              </div>

              <div className="flex justify-between items-center text-[9px] text-[#777777] font-mono">
                <span>Resting (-70mV)</span>
                <span className="text-red-400 font-bold">Thresh (-55mV)</span>
                <span>Spike (+30mV)</span>
              </div>

              {/* Firing Rate & Spiking State Metrics */}
              <div className="grid grid-cols-2 gap-1.5 mt-1 font-mono text-[10px]">
                <div className="p-1.5 bg-[#0D0D0D] border border-[#1F1F1F]">
                  <span className="text-[8px] text-[#777777] block">Spike Frequency</span>
                  <span className="text-white font-bold">{selectedNode.firingRate} Hz</span>
                </div>
                <div className="p-1.5 bg-[#0D0D0D] border border-[#1F1F1F]">
                  <span className="text-[8px] text-[#777777] block">Activation Level</span>
                  <span className="text-emerald-400 font-bold">{(selectedNode.activity * 100).toFixed(0)}%</span>
                </div>
              </div>

              {/* Action Trigger Buttons */}
              <div className="flex items-center gap-1.5 mt-1">
                <button
                  onClick={() => handleStimulateNode(selectedNode.id, 35)}
                  className="flex-1 py-1.5 px-2 bg-emerald-600 hover:bg-emerald-500 text-black font-bold text-[10px] uppercase flex items-center justify-center gap-1 transition-all touch-manipulation"
                >
                  <Zap className="w-3 h-3 fill-black" />
                  <span>Stimulate (+35mV)</span>
                </button>
                <button
                  onClick={() => handleStimulateNode(selectedNode.id, -20)}
                  className="py-1.5 px-2 bg-[#1A1A1A] hover:bg-[#252525] border border-[#333333] text-cyan-400 text-[10px] font-bold uppercase flex items-center justify-center gap-1 touch-manipulation"
                >
                  <Minus className="w-3 h-3" />
                  <span>Inhibit</span>
                </button>
              </div>
            </div>

            {/* Synaptic Connection Weights Table */}
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between text-[10px]">
                <div className="flex items-center gap-1 text-[#888888] font-bold uppercase">
                  <Database className="w-3.5 h-3.5 text-amber-400" />
                  <span>Synaptic Weight Matrix ({selectedNodeConnections.length})</span>
                </div>
                <span className="text-[9px] text-[#666666]">SageAIBrain</span>
              </div>

              <div className="space-y-1.5 max-h-48 overflow-y-auto custom-scrollbar">
                {selectedNodeConnections.map(({ link, direction, otherNode }) => (
                  <div
                    key={link.id}
                    onClick={() => otherNode && setSelectedNode(otherNode)}
                    className="p-2 bg-[#080808] border border-[#222222] hover:border-amber-500/50 cursor-pointer transition-all flex flex-col gap-1 text-[10px]"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        {direction === 'outbound' ? (
                          <ArrowRight className="w-3 h-3 text-emerald-400 shrink-0" />
                        ) : (
                          <ArrowLeft className="w-3 h-3 text-cyan-400 shrink-0" />
                        )}
                        <span className="text-white font-bold truncate max-w-[120px]">{otherNode?.label || 'Target'}</span>
                      </div>
                      <span className="text-amber-400 font-bold font-mono text-[11px]">W: {link.weight.toFixed(2)}</span>
                    </div>

                    {/* Connection Weight Bar */}
                    <div className="w-full bg-[#1A1A1A] h-1.5 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-amber-500 to-red-500"
                        style={{ width: `${link.weight * 100}%` }}
                      />
                    </div>

                    <div className="flex justify-between items-center text-[8px] text-[#777777]">
                      <span className="uppercase text-[#aaaaaa]">{link.type}</span>
                      <span>Bandwidth: {link.bandwidth} MB/s</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Description & Module Details */}
            <div className="p-2 bg-[#080808] border border-[#222222] text-[10px] space-y-1.5">
              <span className="text-[#777777] uppercase text-[9px] block">Subsystem Functional Scope</span>
              <p className="text-[#cccccc] text-[10px] leading-relaxed">{selectedNode.description}</p>
            </div>

            {/* Internal State Key-Value Metrics */}
            {selectedNode.details && (
              <div className="p-2 bg-[#080808] border border-[#222222] text-[10px] space-y-1.5">
                <span className="text-[#777777] uppercase text-[9px] block">Module Internal States</span>
                <div className="grid grid-cols-2 gap-1 font-mono">
                  {Object.entries(selectedNode.details).map(([k, v]) => (
                    <div key={k} className="p-1 bg-[#121212] border border-[#1A1A1A] flex flex-col">
                      <span className="text-[8px] text-[#666666]">{k}</span>
                      <span className="text-white font-bold truncate">{v}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

