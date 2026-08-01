import React, { useState, useEffect } from 'react';
import { BookOpen, RefreshCw, Copy, Check, FileText } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

interface AutoDocumentationPanelProps {
  fileName: string;
  fileContent: string;
  isProcessing: boolean;
  onGenerate: () => void;
  documentation: string;
}

export const AutoDocumentationPanel: React.FC<AutoDocumentationPanelProps> = ({
  fileName,
  fileContent,
  isProcessing,
  onGenerate,
  documentation,
}) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(documentation);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="h-full flex flex-col mystic-bg">
      <div className="p-4 bg-cyan-950/20 border-b border-white/5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <FileText className="w-4 h-4 text-cyan-400" />
          <span className="text-[10px] font-black font-display text-cyan-400 uppercase tracking-widest">
            Auto Documentation ({fileName})
          </span>
        </div>
        <div className="flex items-center gap-2">
          {documentation && (
            <button
              onClick={handleCopy}
              className="p-2 bg-cyan-950/40 border border-white/5 text-cyan-400 rounded-lg hover:bg-cyan-800/20 transition-all"
              title="Copy Documentation"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
            </button>
          )}
          <button
            onClick={onGenerate}
            disabled={isProcessing || !fileContent}
            className="flex items-center gap-2 px-3 py-1.5 bg-cyan-600 rounded-lg text-white hover:bg-cyan-500 transition-all disabled:opacity-50 disabled:cursor-not-allowed text-[10px] font-black font-display uppercase tracking-widest shadow-lg"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isProcessing ? 'animate-spin' : ''}`} />
            Generate
          </button>
        </div>
      </div>
      <div className="flex-1 p-6 overflow-y-auto custom-scrollbar relative">
        {isProcessing ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center space-y-4 bg-black/40 backdrop-blur-sm z-10">
            <div className="flex gap-2">
              <div className="w-2 h-2 bg-cyan-500 rounded-full animate-bounce [animation-delay:-0.3s]"></div>
              <div className="w-2 h-2 bg-cyan-500 rounded-full animate-bounce [animation-delay:-0.15s]"></div>
              <div className="w-2 h-2 bg-cyan-500 rounded-full animate-bounce"></div>
            </div>
            <span className="text-[10px] font-black font-display text-cyan-400 uppercase tracking-widest">
              Synthesizing Documentation...
            </span>
          </div>
        ) : documentation ? (
          <div className="markdown-body prose prose-invert prose-cyan max-w-none text-xs">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>
              {documentation}
            </ReactMarkdown>
          </div>
        ) : (
          <div className="h-full flex flex-col items-center justify-center text-cyan-800/60 space-y-4">
            <BookOpen className="w-12 h-12 opacity-50" />
            <p className="text-[11px] font-mono text-center max-w-md">
              No documentation generated yet. Click "Generate" to create intelligent JSDoc or README comments for the current file.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
