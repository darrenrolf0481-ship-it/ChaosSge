import React, { useState, useRef, useEffect } from 'react';
import { Send, Upload, X, Cpu, Image as ImageIcon, FileText } from 'lucide-react';
import { generateAIResponse } from '../services/aiService';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  text: string;
  attachments?: { type: 'image' | 'file', url: string, name: string }[];
}

export const ChatPanel: React.FC = () => {
  const [messages, setMessages] = useState<ChatMessage[]>([
    { id: '1', role: 'assistant', text: 'Chat initialized. Sage7 core active. I can process text and analyze images/files.' }
  ]);
  const [input, setInput] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [attachments, setAttachments] = useState<{ type: 'image' | 'file', url: string, name: string, file: File }[]>([]);
  
  const endRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isGenerating, attachments]);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;
    
    Array.from(files).forEach(file => {
      const isImage = file.type.startsWith('image/');
      const reader = new FileReader();
      
      reader.onload = (event) => {
        if (event.target?.result) {
          setAttachments(prev => [...prev, {
            type: isImage ? 'image' : 'file',
            url: event.target!.result as string,
            name: file.name,
            file
          }]);
        }
      };
      
      if (isImage) {
        reader.readAsDataURL(file);
      } else {
        reader.readAsText(file);
      }
    });
    
    // Reset file input
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const removeAttachment = (index: number) => {
    setAttachments(prev => prev.filter((_, i) => i !== index));
  };

  const handleSend = async () => {
    if ((!input.trim() && attachments.length === 0) || isGenerating) return;

    const userMessageId = Date.now().toString();
    const newUserMsg: ChatMessage = {
      id: userMessageId,
      role: 'user',
      text: input.trim(),
      attachments: attachments.map(a => ({ type: a.type, url: a.url, name: a.name }))
    };

    setMessages(prev => [...prev, newUserMsg]);
    setInput('');
    setAttachments([]);
    setIsGenerating(true);

    try {
      // In a real scenario, you would extract base64 data and send it to the AI properly.
      // Since aiService.generateAIResponse expects specific formats for multimodal, 
      // we'll pass a formatted prompt that the GoogleGenAI sdk could handle.
      
      // For now, we simulate processing by injecting file data context into the text prompt.
      let promptPayload: any = input.trim();
      
      if (newUserMsg.attachments && newUserMsg.attachments.length > 0) {
        const parts = [];
        if (input.trim()) parts.push({ text: input.trim() });
        
        newUserMsg.attachments.forEach(att => {
          if (att.type === 'image') {
            const base64Data = att.url.split(',')[1];
            parts.push({
              inlineData: {
                data: base64Data,
                mimeType: 'image/jpeg' // simplify assuming jpeg for this demo
              }
            });
          } else {
            // Text file content
            parts.push({
              text: `\n--- File: ${att.name} ---\n${att.url}\n--- End File ---\n`
            });
          }
        });
        
        promptPayload = [{ role: 'user', parts }];
      }

      // We'll mock dependencies for this environment
      const dependencies = {
        aiProvider: 'ollama', // Using ollama fallback if API keys are not set up, but let's just let it fail/mock if none.
        aiModel: 'llama3',
        ai: null,
        grokApiKey: '',
        projectSettings: { ollamaUrl: 'http://127.0.0.1:11434' },
        ollamaModels: ['llama3']
      };

      const response = await generateAIResponse(promptPayload, 'You are Sage7, a highly intelligent coding assistant.', { modelType: 'smart' }, dependencies);
      
      setMessages(prev => [...prev, {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        text: response || "I processed your input successfully."
      }]);
    } catch (error: any) {
      console.error(error);
      setMessages(prev => [...prev, {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        text: `Error processing request: ${error.message || 'Unknown error'}. Note: External API keys might be missing in this environment.`
      }]);
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="flex flex-col h-full bg-[#050505] text-[#EDEDED] font-mono">
      <div className="h-10 border-b border-[#333333] flex items-center justify-between px-4 shrink-0 bg-[#0A0A0A]">
        <div className="flex items-center gap-2">
          <Cpu className="w-4 h-4 text-cyan-400" />
          <span className="uppercase text-xs font-bold tracking-widest text-white">Sage7 Multimodal Chat</span>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar">
        {messages.map(msg => (
          <div key={msg.id} className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
            <div className={`max-w-[85%] sm:max-w-[75%] rounded-md p-3 text-xs leading-relaxed ${msg.role === 'user' ? 'bg-[#1A1A1A] border border-[#333333]' : 'bg-[#0A0A0A] border border-cyan-900/50 text-cyan-50'}`}>
              <div className="flex items-center gap-2 mb-1.5 opacity-60">
                <span className="font-bold uppercase tracking-wider text-[10px]">
                  {msg.role === 'user' ? 'Operator' : 'Sage7'}
                </span>
              </div>
              <div className="whitespace-pre-wrap">{msg.text}</div>
              
              {/* Render Attachments in chat history */}
              {msg.attachments && msg.attachments.length > 0 && (
                <div className="mt-3 flex gap-2 flex-wrap">
                  {msg.attachments.map((att, i) => (
                    <div key={i} className="flex flex-col gap-1">
                      {att.type === 'image' ? (
                        <div className="border border-[#333] rounded overflow-hidden max-w-[200px]">
                          <img src={att.url} alt="Attachment" className="w-full h-auto object-cover" />
                        </div>
                      ) : (
                        <div className="flex items-center gap-1.5 p-2 bg-[#222] border border-[#444] rounded text-[10px]">
                          <FileText className="w-3.5 h-3.5 text-amber-400" />
                          <span className="truncate max-w-[150px]">{att.name}</span>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}
        {isGenerating && (
          <div className="flex flex-col items-start">
             <div className="bg-[#0A0A0A] border border-cyan-900/50 rounded-md p-3 text-xs text-cyan-400 animate-pulse">
                Processing input...
             </div>
          </div>
        )}
        <div ref={endRef} />
      </div>

      <div className="p-3 border-t border-[#333333] bg-[#0A0A0A] flex flex-col gap-2 shrink-0">
        {attachments.length > 0 && (
          <div className="flex items-center gap-2 overflow-x-auto custom-scrollbar pb-1">
            {attachments.map((att, i) => (
              <div key={i} className="relative flex items-center bg-[#1A1A1A] border border-[#333] rounded pl-2 pr-1 py-1 shrink-0">
                {att.type === 'image' ? <ImageIcon className="w-3.5 h-3.5 text-emerald-400 mr-1.5" /> : <FileText className="w-3.5 h-3.5 text-amber-400 mr-1.5" />}
                <span className="text-[10px] truncate max-w-[100px] mr-2">{att.name}</span>
                <button onClick={() => removeAttachment(i)} className="text-[#888] hover:text-red-500">
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
        <div className="flex items-end gap-2">
          <input 
            type="file" 
            multiple 
            ref={fileInputRef} 
            onChange={handleFileUpload} 
            className="hidden" 
          />
          <button 
            onClick={() => fileInputRef.current?.click()}
            className="p-2.5 bg-[#1A1A1A] hover:bg-[#252525] border border-[#333333] text-[#888] hover:text-white transition-colors rounded shrink-0"
            title="Upload Image or File"
          >
            <Upload className="w-4 h-4" />
          </button>
          
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
            placeholder="Type a message or upload files..."
            className="flex-1 bg-[#111] border border-[#333] rounded outline-none p-2 text-xs text-white placeholder-[#555] resize-none min-h-[42px] max-h-[120px] custom-scrollbar"
            rows={1}
          />
          
          <button 
            onClick={handleSend}
            disabled={(!input.trim() && attachments.length === 0) || isGenerating}
            className="p-2.5 bg-cyan-900/60 hover:bg-cyan-900 border border-cyan-700 text-cyan-300 disabled:opacity-50 disabled:cursor-not-allowed transition-colors rounded shrink-0"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
