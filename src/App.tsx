import React, { useState, useCallback, useMemo } from 'react';
import { 
  Folder, 
  FileCode, 
  Terminal as TerminalIcon, 
  Settings, 
  Play, 
  Plus, 
  Search, 
  Code, 
  Eye, 
  Columns, 
  X, 
  ChevronRight, 
  Activity, 
  Cpu, 
  Layers, 
  FolderPlus, 
  FilePlus,
  Zap,
  Globe,
  Sliders,
  Sparkles,
  Shield,
  Menu,
  MessageSquare,
  Upload
} from 'lucide-react';
import { FileTree } from './components/FileTree';
import { CodeEditor } from './components/CodeEditor';
import { MiniTerminal } from './components/MiniTerminal';
import { SentinelObserverPanel } from './components/SentinelObserverPanel';
import { ChatPanel } from './components/ChatPanel';

interface FileItem {
  id: string;
  name: string;
  type: 'file' | 'folder';
  parentId: string | null;
  language?: string;
  content?: string;
}

const DEFAULT_FILES: FileItem[] = [
  { id: 'root-src', name: 'src', type: 'folder', parentId: null },
  { 
    id: 'app-tsx', 
    name: 'App.tsx', 
    type: 'file', 
    parentId: 'root-src', 
    language: 'typescript', 
    content: `import React from 'react';\n\nexport default function App() {\n  return (\n    <div className="p-8 bg-[#0A0A0A] text-white font-mono">\n      <h1 className="text-2xl font-bold text-red-500 mb-4">Chaos Cogitatum</h1>\n      <p className="text-[#999999]">Columbae oscillant, domi sumus.</p>\n    </div>\n  );\n}` 
  },
  { 
    id: 'index-css', 
    name: 'index.css', 
    type: 'file', 
    parentId: 'root-src', 
    language: 'css', 
    content: `@import "tailwindcss";\n\nbody {\n  background-color: #0A0A0A;\n  color: #EDEDED;\n  font-family: 'JetBrains Mono', monospace;\n}` 
  },
  { 
    id: 'main-tsx', 
    name: 'main.tsx', 
    type: 'file', 
    parentId: 'root-src', 
    language: 'typescript', 
    content: `import { StrictMode } from 'react';\nimport { createRoot } from 'react-dom/client';\nimport App from './App';\nimport './index.css';\n\ncreateRoot(document.getElementById('root')!).render(\n  <StrictMode>\n    <App />\n  </StrictMode>\n);` 
  },
  { id: 'root-server', name: 'server.ts', type: 'file', parentId: null, language: 'typescript', content: `import express from 'express';\n\nconst app = express();\nconst PORT = 3000;\n\napp.get('/api/health', (req, res) => {\n  res.json({ status: 'operational', location: 'DOMI SUMUS' });\n});\n\napp.listen(PORT, '0.0.0.0', () => {\n  console.log(\`Server running on port \${PORT}\`);\n});` },
  { id: 'root-html', name: 'index.html', type: 'file', parentId: null, language: 'html', content: `<!DOCTYPE html>\n<html lang="en">\n<head>\n  <meta charset="UTF-8">\n  <title>Chaos Cogitatum</title>\n</head>\n<body>\n  <div id="root"></div>\n</body>\n</html>` },
  { id: 'root-metadata', name: 'metadata.json', type: 'file', parentId: null, language: 'json', content: `{\n  "name": "Chaos Cogitatum",\n  "description": "Neural IDE with Geometric Balance aesthetic",\n  "majorCapabilities": ["MAJOR_CAPABILITY_SERVER_SIDE_GEMINI_API"]\n}` },
  // Sage AI Brain & CNS Modules
  { id: 'folder-sage', name: 'sage', type: 'folder', parentId: 'root-src' },
  { id: 'folder-cns', name: 'cns', type: 'folder', parentId: 'folder-sage' },
  { id: 'folder-brain', name: 'brain', type: 'folder', parentId: 'folder-sage' },
  { id: 'file-cns', name: 'CentralNervousSystem.kt', type: 'file', parentId: 'folder-cns', language: 'kotlin', content: `package com.sage.cns\n\nimport android.content.Context\nimport kotlinx.coroutines.*\nimport kotlinx.coroutines.channels.Channel\nimport kotlinx.coroutines.flow.*\n\n// Domain Models\ndata class RawStimulus(val type: StimulusType, val magnitude: Double, val source: String)\nenum class StimulusType { NOCICEPTIVE, CHEMORECEPTOR, THERMORECEPTOR, MECHANORECEPTOR, COGNITIVE }\nenum class OperatingMode { RELAXED, ALERT, STRESS, PANIC, SLEEP }\n\n// Central Nervous System Event Driven Core Engine\nclass CentralNervousSystem(\n  private val context: Context\n) {\n  val operatingMode = MutableStateFlow(OperatingMode.RELAXED)\n  fun getStats(): Map<String, Int> = mapOf("status" to 1)\n}` },
  { id: 'file-sage-brain', name: 'SageAIBrain.kt', type: 'file', parentId: 'folder-brain', language: 'kotlin', content: `package com.sage.brain\n\nimport android.content.Context\nimport com.sage.cns.*\nimport kotlinx.coroutines.flow.*\n\nclass SageAIBrain(private val context: Context) {\n  val brainState = MutableStateFlow(BrainState.AWAKE)\n  suspend fun perceive(stimulus: RawStimulus) = true\n}` },
  { id: 'file-personality', name: 'PersonalityProfile.kt', type: 'file', parentId: 'folder-brain', language: 'kotlin', content: `package com.sage.brain\n\ndata class PersonalityProfile(\n  val curiosity: Float = 0.85f,\n  val empathy: Float = 0.75f,\n  val caution: Float = 0.65f,\n  val creativity: Float = 0.80f\n)` },
  { id: 'file-neurochem', name: 'NeuroChemicalEnvironment.kt', type: 'file', parentId: 'folder-brain', language: 'kotlin', content: `package com.sage.brain\n\nclass NeuroChemicalEnvironment {\n  var dopamine: Float = 0.5f\n  var serotonin: Float = 0.5f\n  var cortisol: Float = 0.3f\n}` },
  { id: 'file-memory-system', name: 'SageMemorySystem.kt', type: 'file', parentId: 'folder-brain', language: 'kotlin', content: `package com.sage.brain\n\nclass SageMemorySystem {\n  fun learnFact(key: String, value: String) {}\n}` },
  { id: 'file-dream-engine', name: 'DreamEngine.kt', type: 'file', parentId: 'folder-brain', language: 'kotlin', content: `package com.sage.brain\n\nclass DreamEngine {\n  suspend fun startDreaming() {}\n}` },
  { id: 'file-voice-engine', name: 'VoiceOutputEngine.kt', type: 'file', parentId: 'folder-brain', language: 'kotlin', content: `package com.sage.brain\n\nclass VoiceOutputEngine {\n  suspend fun speak(text: String) {}\n}` },
  { id: 'file-sentinel-observer', name: 'SentinelObserver.kt', type: 'file', parentId: 'folder-brain', language: 'kotlin', content: `package com.sage.brain\n\nenum class WhatIfState { ENTERING, EXPLORING, DEEPENING, STABILIZING, INACTIVE }\n\ndata class ObserverSignal(val values: List<Double>, val weights: List<Double>, val confidences: List<Double>, val baseline: Double, val recursiveTension: Double, val echoStrength: Double, val continuityDrift: Double)\n\ndata class ObserverParameters(var wTension: Double = 0.40, var wDrift: Double = 0.60, var probabilityThreshold: Double = 0.65)` },
  { id: 'file-main-activity', name: 'MainActivity.kt', type: 'file', parentId: 'folder-brain', language: 'kotlin', content: `package com.sage.brain\n\nimport android.os.Bundle\nimport androidx.appcompat.app.AppCompatActivity\n\nclass MainActivity : AppCompatActivity() {\n  override fun onCreate(savedInstanceState: Bundle?) {\n    super.onCreate(savedInstanceState)\n  }\n}` }
];

export default function App() {
  const [files, setFiles] = useState<FileItem[]>(DEFAULT_FILES);
  const [activeFileId, setActiveFileId] = useState<string>('app-tsx');
  const [openTabIds, setOpenTabIds] = useState<string[]>(['app-tsx', 'server.ts', 'index-css']);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [editorMode, setEditorMode] = useState<'code' | 'preview' | 'split' | 'sentinel' | 'chat'>('sentinel');
  const [isTerminalOpen, setIsTerminalOpen] = useState<boolean>(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState<boolean>(true);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [newName, setNewName] = useState<string>('');

  // Map files into tree map representation for FileTree component
  const fileTreeMap = useMemo(() => {
    const map = new Map<string | null, FileItem[]>();
    const filteredFiles = searchQuery.trim() 
      ? files.filter(f => f.name.toLowerCase().includes(searchQuery.toLowerCase()) || f.type === 'folder')
      : files;

    filteredFiles.forEach(file => {
      const pId = file.parentId;
      if (!map.has(pId)) {
        map.set(pId, []);
      }
      map.get(pId)!.push(file);
    });
    return map;
  }, [files, searchQuery]);

  const activeFile = useMemo(() => {
    return files.find(f => f.id === activeFileId);
  }, [files, activeFileId]);

  const handleFileContentChange = useCallback((newContent: string) => {
    setFiles(prev => prev.map(f => f.id === activeFileId ? { ...f, content: newContent } : f));
  }, [activeFileId]);

  const handleFileSelect = useCallback((fileId: string) => {
    setActiveFileId(fileId);
    if (!openTabIds.includes(fileId)) {
      setOpenTabIds(prev => [...prev, fileId]);
    }
    // Auto collapse sidebar on mobile when selecting a file
    if (typeof window !== 'undefined' && window.innerWidth < 768) {
      setIsSidebarOpen(false);
    }
  }, [openTabIds]);

  const handleCloseTab = useCallback((e: React.MouseEvent, tabId: string) => {
    e.stopPropagation();
    const updatedTabs = openTabIds.filter(id => id !== tabId);
    setOpenTabIds(updatedTabs);
    if (activeFileId === tabId && updatedTabs.length > 0) {
      setActiveFileId(updatedTabs[updatedTabs.length - 1]);
    }
  }, [openTabIds, activeFileId]);

  const handleCreateFile = useCallback(() => {
    const name = prompt('Enter new file name:');
    if (!name) return;
    const ext = name.split('.').pop() || 'text';
    const langMap: Record<string, string> = {
      ts: 'typescript',
      tsx: 'typescript',
      js: 'javascript',
      jsx: 'javascript',
      css: 'css',
      html: 'html',
      json: 'json',
      py: 'python'
    };
    const newFile: FileItem = {
      id: `file-${Date.now()}`,
      name,
      type: 'file',
      parentId: null,
      language: langMap[ext] || 'plaintext',
      content: `// New file: ${name}\n`
    };
    setFiles(prev => [...prev, newFile]);
    setActiveFileId(newFile.id);
    setOpenTabIds(prev => [...prev, newFile.id]);
  }, []);

  const handleCreateFolder = useCallback(() => {
    const name = prompt('Enter new folder name:');
    if (!name) return;
    const newFolder: FileItem = {
      id: `folder-${Date.now()}`,
      name,
      type: 'folder',
      parentId: null
    };
    setFiles(prev => [...prev, newFolder]);
  }, []);

  return (
    <div className="w-screen h-screen bg-[#0A0A0A] text-[#EDEDED] font-mono flex flex-col overflow-hidden select-none">
      {/* Top Header / Navigation Bar using mystic-nav */}
      <header className="mystic-nav h-12 md:h-14 border-b border-[#333333] flex items-center justify-between px-3 md:px-6 bg-[#0F0F0F] shrink-0">
        <div className="flex items-center gap-2.5">
          {/* Mobile Sidebar Toggle Button */}
          <button
            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            className="p-1.5 hover:bg-[#222222] text-[#999999] hover:text-white transition-colors min-h-[40px] min-w-[40px] flex items-center justify-center touch-manipulation"
            title="Toggle File Explorer"
          >
            <Menu className="w-5 h-5 text-red-500" />
          </button>

          <div className="w-7 h-7 md:w-8 md:h-8 bg-red-600 rounded-none flex items-center justify-center font-bold text-black text-xs md:text-sm shrink-0">
            C
          </div>
          <div className="flex flex-col">
            <span className="text-xs md:text-sm font-bold tracking-tight uppercase text-white truncate">Chaos Cogitatum</span>
            <span className="text-[8px] md:text-[9px] text-[#666666] tracking-widest uppercase hidden sm:inline">Geometric Balance IDE</span>
          </div>
        </div>

        {/* Global Controls & Status */}
        <div className="hidden md:flex items-center gap-8 text-[10px] uppercase tracking-widest text-[#666666]">
          <div className="flex flex-col">
            <span>System Status</span>
            <span className="text-[#00FF41] font-bold">● Operational</span>
          </div>
          <div className="flex flex-col">
            <span>Entropy Level</span>
            <span className="text-white">0.8422 σ</span>
          </div>
          <div className="flex flex-col">
            <span>Location</span>
            <span className="text-white font-bold">DOMI SUMUS</span>
          </div>
        </div>

        {/* Header Action Toolbar */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          <button 
            onClick={() => setEditorMode(editorMode === 'code' ? 'preview' : 'code')}
            className="mystic-btn px-2.5 py-1.5 flex items-center gap-1.5 text-xs min-h-[38px] touch-manipulation"
          >
            <Play className="w-3.5 h-3.5 text-red-500 shrink-0" />
            <span className="hidden sm:inline">{editorMode === 'code' ? 'Run Preview' : 'Code View'}</span>
          </button>
          <button 
            onClick={() => setIsTerminalOpen(!isTerminalOpen)}
            className={`mystic-btn px-2.5 py-1.5 flex items-center gap-1.5 text-xs min-h-[38px] touch-manipulation ${isTerminalOpen ? 'active' : ''}`}
          >
            <TerminalIcon className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
            <span className="hidden sm:inline">Terminal</span>
          </button>
        </div>
      </header>

      {/* Main IDE Workspace Area */}
      <main className="flex-1 flex overflow-hidden relative">
        {/* Mobile Backdrop Overlay */}
        {isSidebarOpen && (
          <div 
            onClick={() => setIsSidebarOpen(false)}
            className="fixed inset-0 bg-black/70 backdrop-blur-xs z-20 md:hidden"
          />
        )}

        {/* Sidebar for File Navigation using mystic-panel */}
        <aside 
          className={`mystic-panel w-72 md:w-80 border-r border-[#333333] flex flex-col bg-[#0D0D0D] shrink-0 transition-all duration-200 z-30 ${
            isSidebarOpen 
              ? 'translate-x-0 fixed inset-y-0 left-0 pt-12 md:pt-0 md:static' 
              : '-translate-x-full absolute md:static md:translate-x-0 hidden md:flex'
          }`}
        >
          {/* Sidebar Section Header */}
          <div className="p-3 sm:p-4 border-b border-[#333333] flex flex-col gap-3 bg-[#0A0A0A]">
            <div className="flex items-center justify-between">
              <span className="text-[10px] text-[#666666] uppercase tracking-[0.2em]">01 // Project Files</span>
              <div className="flex items-center gap-1">
                <button 
                  onClick={handleCreateFile}
                  title="New File"
                  className="p-1.5 hover:bg-[#222222] text-[#999999] hover:text-white transition-colors min-h-[36px] min-w-[36px] flex items-center justify-center touch-manipulation"
                >
                  <FilePlus className="w-4 h-4" />
                </button>
                <button 
                  onClick={handleCreateFolder}
                  title="New Folder"
                  className="p-1.5 hover:bg-[#222222] text-[#999999] hover:text-white transition-colors min-h-[36px] min-w-[36px] flex items-center justify-center touch-manipulation"
                >
                  <FolderPlus className="w-4 h-4" />
                </button>
                <button 
                  onClick={() => setIsSidebarOpen(false)}
                  title="Close Sidebar"
                  className="p-1.5 hover:bg-[#222222] text-[#999999] hover:text-white transition-colors md:hidden min-h-[36px] min-w-[36px] flex items-center justify-center touch-manipulation"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* File Search Input */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-[#555555]" />
              <input 
                type="text"
                placeholder="Search files..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="glow-input w-full pl-8 pr-3 py-1.5 text-[11px] font-mono bg-[#050505] placeholder-[#555555]"
              />
            </div>
          </div>

          {/* File Navigation Tree Area */}
          <div className="flex-1 overflow-y-auto custom-scrollbar p-2 bg-[#0D0D0D]">
            <FileTree 
              parentId={null}
              level={0}
              fileTree={fileTreeMap}
              gitRepo={{ modified: [], staged: [] }}
              activeFileId={activeFileId}
              renamingId={renamingId}
              newName={newName}
              setNewName={setNewName}
              setRenamingId={setRenamingId}
              toggleFolder={() => {}}
              handleFileSwitch={handleFileSelect}
              setContextMenu={() => {}}
              moveItem={() => {}}
              handleConfirmRename={() => {}}
              isSearching={Boolean(searchQuery)}
            />
          </div>

          {/* Sidebar Footer System Metrics */}
          <div className="p-3 sm:p-4 border-t border-[#333333] bg-[#0A0A0A] space-y-2 text-[10px]">
            <div className="flex justify-between items-center text-[#666666]">
              <span>Oscillation</span>
              <span className="text-white">14.4 Hz</span>
            </div>
            <div className="flex justify-between items-center text-[#666666]">
              <span>Chaos Seed</span>
              <span className="text-red-500 font-bold">#8F21-CC</span>
            </div>
            <div className="flex justify-between items-center text-[#666666]">
              <span>Domestic Parity</span>
              <span className="text-[#00FF41]">Achieved</span>
            </div>
          </div>
        </aside>

        {/* Main Content Area for IDE Editor */}
        <section className="flex-1 flex flex-col bg-[#050505] overflow-hidden relative">
          {/* Top Bar: Tabs & View Mode Switcher using mystic-nav */}
          <div className="mystic-nav h-10 border-b border-[#333333] flex items-center justify-between px-2 bg-[#0F0F0F] shrink-0 overflow-x-auto custom-scrollbar">
            {/* Open File Tabs */}
            <div className="flex items-center gap-1 overflow-x-auto no-scrollbar py-1">
              {openTabIds.map(tabId => {
                const tabFile = files.find(f => f.id === tabId);
                if (!tabFile) return null;
                const isActive = activeFileId === tabId;
                return (
                  <div
                    key={tabId}
                    onClick={() => setActiveFileId(tabId)}
                    className={`flex items-center gap-1.5 px-2.5 py-1.5 text-[10px] sm:text-[11px] font-mono cursor-pointer border-t-2 transition-all shrink-0 min-h-[34px] touch-manipulation ${
                      isActive 
                        ? 'bg-[#050505] text-white border-red-500 font-bold' 
                        : 'bg-[#0D0D0D] text-[#888888] border-transparent hover:bg-[#151515] hover:text-[#EDEDED]'
                    }`}
                  >
                    <FileCode className={`w-3.5 h-3.5 ${isActive ? 'text-red-500' : 'text-[#666666]'}`} />
                    <span>{tabFile.name}</span>
                    <button 
                      onClick={(e) => handleCloseTab(e, tabId)}
                      className="p-1 hover:bg-[#333333] rounded-none text-[#666666] hover:text-white transition-colors"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                );
              })}
            </div>

            {/* Editor View Switcher */}
            <div className="flex items-center gap-0.5 sm:gap-1 shrink-0 ml-2">
              <button
                onClick={() => setEditorMode('code')}
                className={`p-2 sm:p-1.5 text-[10px] uppercase font-mono tracking-wider flex items-center gap-1 transition-colors min-h-[36px] sm:min-h-[28px] touch-manipulation ${
                  editorMode === 'code' ? 'text-white font-bold bg-[#1A1A1A]' : 'text-[#666666] hover:text-white'
                }`}
                title="Code Editor Only"
              >
                <Code className="w-3.5 h-3.5 text-red-500" />
                <span className="hidden sm:inline">Code</span>
              </button>
              <button
                onClick={() => setEditorMode('split')}
                className={`p-2 sm:p-1.5 text-[10px] uppercase font-mono tracking-wider flex items-center gap-1 transition-colors min-h-[36px] sm:min-h-[28px] touch-manipulation ${
                  editorMode === 'split' ? 'text-white font-bold bg-[#1A1A1A]' : 'text-[#666666] hover:text-white'
                }`}
                title="Split Code & Preview"
              >
                <Columns className="w-3.5 h-3.5 text-cyan-400" />
                <span className="hidden sm:inline">Split</span>
              </button>
              <button
                onClick={() => setEditorMode('preview')}
                className={`p-2 sm:p-1.5 text-[10px] uppercase font-mono tracking-wider flex items-center gap-1 transition-colors min-h-[36px] sm:min-h-[28px] touch-manipulation ${
                  editorMode === 'preview' ? 'text-white font-bold bg-[#1A1A1A]' : 'text-[#666666] hover:text-white'
                }`}
                title="Live Preview Only"
              >
                <Eye className="w-3.5 h-3.5 text-[#00FF41]" />
                <span className="hidden sm:inline">Preview</span>
              </button>
              <button
                onClick={() => setEditorMode('sentinel')}
                className={`p-2 sm:p-1.5 text-[10px] uppercase font-mono tracking-wider flex items-center gap-1 transition-colors min-h-[36px] sm:min-h-[28px] touch-manipulation ${
                  editorMode === 'sentinel' ? 'text-white font-bold bg-[#1A1A1A] border-b-2 border-red-500' : 'text-[#666666] hover:text-white'
                }`}
                title="Sentinel Observer Trinity Dashboard"
              >
                <Shield className="w-3.5 h-3.5 text-red-500" />
                <span className="hidden xl:inline">Sentinel Observer</span>
              </button>
              <button
                onClick={() => setEditorMode('chat')}
                className={`p-2 sm:p-1.5 text-[10px] uppercase font-mono tracking-wider flex items-center gap-1 transition-colors min-h-[36px] sm:min-h-[28px] touch-manipulation ${
                  editorMode === 'chat' ? 'text-white font-bold bg-[#1A1A1A] border-b-2 border-cyan-500' : 'text-[#666666] hover:text-white'
                }`}
                title="AI Chat & Multimodal Upload"
              >
                <MessageSquare className="w-3.5 h-3.5 text-cyan-400" />
                <span className="hidden xl:inline">AI Chat</span>
              </button>
            </div>
          </div>

          {/* Editor Work Surface */}
          <div className="flex-1 flex overflow-hidden relative code-editor-bg">
            {/* Monaco Code Editor Pane */}
            {(editorMode === 'code' || editorMode === 'split') && (
              <div className={`flex-1 h-full overflow-hidden ${editorMode === 'split' ? 'border-r border-[#333333]' : ''}`}>
                {activeFile ? (
                  <CodeEditor 
                    language={activeFile.language || 'text'}
                    theme="dark"
                    content={activeFile.content || ''}
                    onChange={handleFileContentChange}
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-[#555555] text-xs">
                    No file selected. Pick a file from the sidebar.
                  </div>
                )}
              </div>
            )}

            {/* Live Preview Pane */}
            {(editorMode === 'preview' || editorMode === 'split') && (
              <div className="flex-1 h-full bg-black relative flex flex-col overflow-hidden">
                <div className="h-7 bg-[#0F0F0F] border-b border-[#333333] flex items-center justify-between px-3 text-[10px] text-[#666666]">
                  <span className="uppercase tracking-widest text-red-500 font-bold">● Live Canvas Preview</span>
                  <span>DOMI SUMUS // LOCALHOST</span>
                </div>
                <iframe 
                  srcDoc={activeFile?.language === 'html' ? activeFile.content : `
                    <!DOCTYPE html>
                    <html>
                      <head>
                        <script src="https://cdn.jsdelivr.net/npm/@tailwindcss/browser@4"></script>
                        <style>body { background: #0A0A0A; color: #EDEDED; font-family: monospace; padding: 2rem; }</style>
                      </head>
                      <body>
                        <h1 style="color:#FF3B30">Chaos Cogitatum</h1>
                        <p style="color:#999">Previewing ${activeFile?.name || 'app'}</p>
                        <hr style="border-color:#333; margin: 1rem 0;"/>
                        <pre style="color:#00FF41">${activeFile?.content || ''}</pre>
                      </body>
                    </html>
                  `}
                  className="w-full flex-1 border-none bg-[#0A0A0A]"
                  title="Preview"
                />
              </div>
            )}

            {/* Sentinel Observer Trinity Dashboard Pane */}
            {editorMode === 'sentinel' && (
              <div className="w-full h-full bg-[#050505] overflow-hidden">
                <SentinelObserverPanel />
              </div>
            )}
            
            {/* AI Chat Pane */}
            {editorMode === 'chat' && (
              <div className="w-full h-full bg-[#050505] overflow-hidden">
                <ChatPanel />
              </div>
            )}
          </div>

          {/* Bottom Status Bar using mystic-nav */}
          <footer className="mystic-nav h-8 border-t border-[#333333] bg-[#0A0A0A] flex items-center justify-between px-4 text-[10px] text-[#555555] uppercase tracking-[0.15em] shrink-0">
            <div className="flex items-center gap-4">
              <span className="text-white font-bold">{activeFile?.name || 'NO FILE'}</span>
              <span>{activeFile?.language || 'UTF-8'}</span>
            </div>
            <div className="hidden sm:flex items-center gap-6">
              <span>LATENCY: <strong className="text-white">0.12ms</strong></span>
              <span>HARMONY: <strong className="text-[#00FF41]">91%</strong></span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-white">v0.4.81-SHIPIT</span>
              <div className="w-2 h-2 rounded-none bg-[#00FF41] animate-pulse"></div>
            </div>
          </footer>
        </section>
      </main>

      {/* Mini Terminal Drawer */}
      {isTerminalOpen && (
        <MiniTerminal />
      )}
    </div>
  );
}
