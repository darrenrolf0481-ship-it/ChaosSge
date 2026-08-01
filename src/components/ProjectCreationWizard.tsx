import React, { useState } from 'react';
import { X, Plus, GitBranch, Download, Play } from 'lucide-react';

interface ProjectCreationWizardProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: {
    mode: 'new' | 'github';
    projectName: string;
    description: string;
    language: 'TypeScript' | 'Python' | 'Rust' | 'Go';
    repoUrl: string;
  }) => void;
}

export const ProjectCreationWizard: React.FC<ProjectCreationWizardProps> = ({ isOpen, onClose, onSubmit }) => {
  const [wizardMode, setWizardMode] = useState<'new' | 'github'>('new');
  const [wizardProjectName, setWizardProjectName] = useState('');
  const [wizardDescription, setWizardDescription] = useState('');
  const [wizardLanguage, setWizardLanguage] = useState<'TypeScript' | 'Python' | 'Rust' | 'Go'>('TypeScript');
  const [wizardRepoUrl, setWizardRepoUrl] = useState('');

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 md:p-8 bg-black/90 backdrop-blur-2xl animate-in fade-in duration-300">
      <div className="w-full max-w-3xl bg-[#0d0404] border border-cyan-800/30 rounded-[30px] shadow-[0_0_100px_rgba(6,182,212,0.2)] overflow-hidden flex flex-col">
        <div className="p-8 border-b border-cyan-800/20 bg-black/40 flex items-center justify-between">
          <div>
            <h3 className="text-2xl font-black font-display text-cyan-50 uppercase">New Project Setup</h3>
            <p className="text-xs text-cyan-800 font-bold tracking-widest uppercase mt-1">Initialize or load a neural workspace</p>
          </div>
          <button onClick={onClose} className="p-3 bg-cyan-950/20 border border-cyan-800/20 rounded-full text-cyan-400 hover:bg-cyan-800/40 transition-all">
            <X className="w-6 h-6" />
          </button>
        </div>
        
        <div className="p-8 space-y-8 flex-1 overflow-y-auto">
          <div className="flex gap-4">
            <button 
              onClick={() => setWizardMode('new')}
              className={`flex-1 p-6 rounded-2xl border transition-all flex flex-col items-center gap-3 ${wizardMode === 'new' ? 'bg-cyan-950/30 border-cyan-400 text-cyan-400' : 'bg-black/20 border-cyan-800/30 text-cyan-700 hover:bg-cyan-900/20'}`}
            >
              <Plus className="w-8 h-8" />
              <span className="font-bold font-mono">Create New</span>
            </button>
            <button 
              onClick={() => setWizardMode('github')}
              className={`flex-1 p-6 rounded-2xl border transition-all flex flex-col items-center gap-3 ${wizardMode === 'github' ? 'bg-cyan-950/30 border-cyan-400 text-cyan-400' : 'bg-black/20 border-cyan-800/30 text-cyan-700 hover:bg-cyan-900/20'}`}
            >
              <GitBranch className="w-8 h-8" />
              <span className="font-bold font-mono">Clone GitHub</span>
            </button>
          </div>
          
          {wizardMode === 'new' && (
            <div className="space-y-6 animate-in fade-in zoom-in-95">
              <div className="space-y-2">
                <label className="text-xs font-mono text-cyan-400/80 uppercase">Project Name</label>
                <input 
                  type="text" 
                  value={wizardProjectName}
                  onChange={(e) => setWizardProjectName(e.target.value)}
                  placeholder="neural-core-v1"
                  className="w-full bg-cyan-950/20 border border-cyan-800/50 rounded-xl p-4 text-cyan-50 font-mono focus:outline-none focus:border-cyan-400 transition-colors"
                />
              </div>
              
              <div className="space-y-2">
                <label className="text-xs font-mono text-cyan-400/80 uppercase">Description</label>
                <textarea 
                  value={wizardDescription}
                  onChange={(e) => setWizardDescription(e.target.value)}
                  placeholder="Project description..."
                  rows={3}
                  className="w-full bg-cyan-950/20 border border-cyan-800/50 rounded-xl p-4 text-cyan-50 font-mono focus:outline-none focus:border-cyan-400 transition-colors resize-none"
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-mono text-cyan-400/80 uppercase">Language Template</label>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {(['TypeScript', 'Python', 'Rust', 'Go'] as const).map(lang => (
                    <button
                      key={lang}
                      onClick={() => setWizardLanguage(lang)}
                      className={`p-4 rounded-xl border font-mono text-sm transition-all ${wizardLanguage === lang ? 'bg-cyan-950/40 border-cyan-400 text-cyan-400' : 'bg-cyan-950/10 border-cyan-800/30 text-cyan-700 hover:border-cyan-500/50'}`}
                    >
                      {lang}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
          
          {wizardMode === 'github' && (
            <div className="space-y-6 animate-in fade-in zoom-in-95">
              <div className="space-y-2">
                <label className="text-xs font-mono text-cyan-400/80 uppercase">Repository (e.g. owner/repo)</label>
                <input 
                  type="text" 
                  value={wizardRepoUrl}
                  onChange={(e) => setWizardRepoUrl(e.target.value)}
                  placeholder="ruvnet/ruflo"
                  className="w-full bg-cyan-950/20 border border-cyan-800/50 rounded-xl p-4 text-cyan-50 font-mono focus:outline-none focus:border-cyan-400 transition-colors"
                />
              </div>
            </div>
          )}
        </div>
        
        <div className="p-8 border-t border-cyan-800/20 bg-black/40 flex justify-end gap-4">
          <button 
            onClick={onClose}
            className="px-6 py-3 rounded-xl border border-cyan-800/50 text-cyan-500 font-mono hover:bg-cyan-950/30 transition-colors"
          >
            Cancel
          </button>
          <button 
            onClick={() => onSubmit({ mode: wizardMode, projectName: wizardProjectName, description: wizardDescription, language: wizardLanguage, repoUrl: wizardRepoUrl })}
            className="px-6 py-3 rounded-xl bg-cyan-600 text-white font-mono font-bold hover:bg-cyan-500 transition-colors flex items-center gap-2"
          >
            {wizardMode === 'github' ? <Download className="w-4 h-4" /> : <Play className="w-4 h-4 fill-current" />}
            {wizardMode === 'github' ? 'Pull from GitHub' : 'Initialize Project'}
          </button>
        </div>
      </div>
    </div>
  );
};
