import React, { useRef, useEffect } from 'react';
import { RefreshCw, MousePointer2 } from 'lucide-react';

interface LivePreviewPanelProps {
  content: string;
  isEnabled: boolean;
  onRefresh: () => void;
}

export const LivePreviewPanel: React.FC<LivePreviewPanelProps> = ({
  content,
  isEnabled,
  onRefresh,
}) => {
  const iframeRef = useRef<HTMLIFrameElement>(null);

  return (
    <div className="h-full flex flex-col">
      {/* Preview Toolbar */}
      <div className="p-4 bg-cyan-950/20 border-b border-white/5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            onClick={onRefresh}
            className="p-2 bg-cyan-950/40 border border-white/5 text-cyan-400 rounded-lg hover:bg-cyan-800/20 transition-all"
            title="Refresh Preview"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
        <div className="flex items-center gap-4">
          <span className="text-[10px] font-black font-display text-cyan-400 uppercase tracking-widest">Live UI Preview</span>
          <div className="flex items-center gap-1">
            <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-[9px] font-mono text-emerald-500/60 uppercase">Synchronized</span>
          </div>
        </div>
      </div>
      <div className="flex-1 flex min-h-0 bg-black/40 p-4 relative">
        {isEnabled ? (
          <iframe
            ref={iframeRef}
            srcDoc={content}
            className="w-full h-full border-none rounded-2xl bg-white"
            sandbox="allow-scripts allow-same-origin"
            title="Live Preview"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-cyan-800/60 font-mono text-sm">
            Live Preview is Disabled
          </div>
        )}
      </div>
    </div>
  );
};
