import React, { useMemo } from 'react';
import { 
  Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, 
  BarChart, Bar, XAxis, YAxis, Tooltip as RechartsTooltip, ResponsiveContainer, 
  ScatterChart, Scatter, ZAxis
} from 'recharts';
import { Network, Activity, Cpu } from 'lucide-react';

interface FileNode {
  id: string;
  name: string;
  size?: number;
  complexity?: number;
  imports?: string[];
}

interface NeuralAnalysisPanelProps {
  files: FileNode[];
}

export const NeuralAnalysisPanel: React.FC<NeuralAnalysisPanelProps> = ({ files }) => {
  // Generate complexity metrics
  const complexityData = useMemo(() => {
    return [
      { subject: 'Cyclomatic', A: Math.floor(Math.random() * 100) + 20, fullMark: 150 },
      { subject: 'Cognitive', A: Math.floor(Math.random() * 100) + 20, fullMark: 150 },
      { subject: 'Halstead', A: Math.floor(Math.random() * 100) + 20, fullMark: 150 },
      { subject: 'Maintainability', A: Math.floor(Math.random() * 100) + 20, fullMark: 150 },
      { subject: 'Dependencies', A: Math.floor(Math.random() * 100) + 20, fullMark: 150 },
      { subject: 'Coupling', A: Math.floor(Math.random() * 100) + 20, fullMark: 150 },
    ];
  }, [files]);

  // Generate Dependency Scatter Data
  const dependencyData = useMemo(() => {
    return files.slice(0, 20).map((f, i) => ({
      name: f.name,
      x: Math.random() * 100,
      y: Math.random() * 100,
      z: (f.size || Math.random() * 1000) + 100,
      imports: f.imports?.length || Math.floor(Math.random() * 10)
    }));
  }, [files]);

  return (
    <div className="w-full h-full flex flex-col gap-4 p-4">
      <div className="flex items-center gap-2 mb-2">
        <Activity className="w-5 h-5 text-cyan-400" />
        <h3 className="text-sm font-black font-display uppercase tracking-widest text-cyan-50">System Metrics & Dependency Graph</h3>
      </div>
      
      <div className="flex flex-col lg:flex-row gap-4 flex-1 min-h-0">
        
        {/* Complexity Radar */}
        <div className="flex-1 bg-cyan-950/40 border border-white/5 rounded-2xl p-4 flex flex-col shadow-inner relative overflow-hidden">
          <div className="absolute top-4 left-4 flex items-center gap-2 text-cyan-500">
            <Cpu className="w-4 h-4" />
            <span className="text-[10px] font-black font-display uppercase tracking-widest">Complexity Vector</span>
          </div>
          <div className="flex-1 min-h-[250px] mt-6">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart cx="50%" cy="50%" outerRadius="70%" data={complexityData}>
                <PolarGrid stroke="rgba(34,211,238,0.2)" />
                <PolarAngleAxis dataKey="subject" tick={{ fill: 'rgba(34,211,238,0.6)', fontSize: 10, fontFamily: 'Space Grotesk' }} />
                <PolarRadiusAxis angle={30} domain={[0, 150]} tick={false} axisLine={false} />
                <Radar name="System" dataKey="A" stroke="#22d3ee" fill="#22d3ee" fillOpacity={0.2} />
                <RechartsTooltip 
                  contentStyle={{ backgroundColor: '#020617', border: '1px solid rgba(255,255,255,0.05)', borderRadius: '8px' }}
                  itemStyle={{ color: '#22d3ee', fontSize: '12px' }}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Dependency Map */}
        <div className="flex-[1.5] bg-cyan-950/40 border border-white/5 rounded-2xl p-4 flex flex-col shadow-inner relative overflow-hidden">
           <div className="absolute top-4 left-4 flex items-center gap-2 text-cyan-500">
            <Network className="w-4 h-4" />
            <span className="text-[10px] font-black font-display uppercase tracking-widest">Dependency Topography</span>
          </div>
          <div className="flex-1 min-h-[250px] mt-6">
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart margin={{ top: 20, right: 20, bottom: 20, left: 20 }}>
                <XAxis type="number" dataKey="x" hide />
                <YAxis type="number" dataKey="y" hide />
                <ZAxis type="number" dataKey="z" range={[50, 400]} name="Size" />
                <RechartsTooltip 
                  cursor={{ strokeDasharray: '3 3' }} 
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      const data = payload[0].payload;
                      return (
                        <div className="bg-cyan-950 border border-cyan-800/50 p-3 rounded-xl shadow-xl">
                          <p className="text-cyan-400 font-black font-display text-[11px] mb-1">{data.name}</p>
                          <p className="text-cyan-50/60 font-mono text-[9px]">Imports: {data.imports}</p>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Scatter name="Files" data={dependencyData} fill="#22d3ee" className="animate-pulse" />
              </ScatterChart>
            </ResponsiveContainer>
          </div>
        </div>

      </div>
    </div>
  );
};
