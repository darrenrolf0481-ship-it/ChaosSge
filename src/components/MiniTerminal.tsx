import React, { useState, useRef, useEffect } from 'react';
import { Terminal as TerminalIcon, X, Maximize2, Minimize2 } from 'lucide-react';

export const MiniTerminal: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [history, setHistory] = useState<{ type: 'input' | 'output' | 'error', text: string }[]>([
    { type: 'output', text: 'Nexus OS Mini Terminal v1.0.0' },
    { type: 'output', text: 'Type "help" for a list of commands.' }
  ]);
  const [input, setInput] = useState('');
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen) {
      endRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [history, isOpen, isExpanded]);

  const handleCommand = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;

    const cmd = input.trim();
    setHistory(prev => [...prev, { type: 'input', text: `$ ${cmd}` }]);
    setInput('');

    // Simulate command execution
    setTimeout(() => {
      let output = '';
      if (cmd === 'help') {
        output = 'Available commands: help, clear, npm install, npm run build, date, whoami';
      } else if (cmd === 'clear') {
        setHistory([]);
        return;
      } else if (cmd.startsWith('npm')) {
        output = `Executing ${cmd}...\n[OK] Command executed successfully in simulated environment.`;
      } else if (cmd === 'date') {
        output = new Date().toString();
      } else if (cmd === 'whoami') {
        output = 'nexus-user';
      } else {
        output = `Command not found: ${cmd}`;
        setHistory(prev => [...prev, { type: 'error', text: output }]);
        return;
      }
      setHistory(prev => [...prev, { type: 'output', text: output }]);
    }, 400);
  };

  if (!isOpen) {
    return (
      <button 
        onClick={() => setIsOpen(true)}
        className="fixed bottom-4 right-4 p-3 bg-[#0D0D0D] border border-[#333] text-[#EDEDED] hover:text-white hover:bg-[#1A1A1A] hover:border-[#666] transition-all z-50 flex items-center gap-2"
      >
        <TerminalIcon className="w-5 h-5 text-red-500" />
      </button>
    );
  }

  return (
    <div className={`fixed right-4 bottom-4 bg-[#0D0D0D] border border-[#333] z-50 flex flex-col overflow-hidden transition-all duration-200 ${isExpanded ? 'w-[80vw] h-[60vh] max-w-4xl max-h-[800px]' : 'w-[400px] h-[300px]'}`}>
      <div className="flex items-center justify-between p-3 border-b border-[#333] bg-[#0F0F0F]">
        <div className="flex items-center gap-2 text-[#EDEDED]">
          <TerminalIcon className="w-4 h-4 text-red-500" />
          <span className="text-[10px] font-bold font-mono uppercase tracking-[0.2em]">02 // Mini Terminal</span>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => setIsExpanded(!isExpanded)} className="text-[#666666] hover:text-white transition-colors">
            {isExpanded ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
          <button onClick={() => setIsOpen(false)} className="text-[#666666] hover:text-red-500 transition-colors">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
      
      <div className="flex-1 p-4 overflow-y-auto custom-scrollbar text-[11px] font-mono bg-[#050505]">
        {history.map((item, i) => (
          <div key={i} className={`mb-1.5 whitespace-pre-wrap ${item.type === 'input' ? 'text-white' : item.type === 'error' ? 'text-red-500' : 'text-[#999999]'}`}>
            {item.text}
          </div>
        ))}
        <div ref={endRef} />
      </div>

      <form onSubmit={handleCommand} className="p-2 border-t border-[#333] bg-[#0A0A0A] flex items-center gap-2">
        <span className="text-red-500 font-mono text-[11px] ml-2">$</span>
        <input 
          type="text" 
          value={input}
          onChange={(e) => setInput(e.target.value)}
          className="flex-1 bg-transparent border-none outline-none text-[#EDEDED] font-mono text-[11px] p-2 placeholder-[#555555]"
          placeholder="Enter command..."
          autoFocus
        />
      </form>
    </div>
  );
};
