import express from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import fs from 'fs';
import os from 'os';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // Lazy-init: only construct when key present so startup never throws
  const getAI = (() => {
    let _ai: GoogleGenAI | null = null;
    return () => {
      if (!process.env.GEMINI_API_KEY) return null;
      if (!_ai) _ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      return _ai;
    };
  })();

  // Python Execution Bridge
  app.post('/api/execute-python', async (req, res) => {
    const { code, filename = 'temp.py', allFiles = [] } = req.body;
    let tmpDir: string | null = null;
    
    try {
      const fs = await import('fs/promises');
      const os = await import('os');
      const { spawn } = await import('child_process');
      const path = await import('path');
      
      // Create a temporary directory for execution
      tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'neural-run-'));
      
      // Helper to build file paths based on virtual tree parents with traversal prevention
      const getFilePath = (file, filesList) => {
         let current = file;
         // Strip traversal tokens and folder/path separators
         let nameSanitized = file.name.replace(/[\/\\]/g, '').replace(/^\.+$/, '');
         if (!nameSanitized) nameSanitized = 'file_' + Math.random().toString(36).substring(7);
         
         let fullPath = nameSanitized;
         while (current.parentId && current.parentId !== 'root') {
             const parent = filesList.find(f => f.id === current.parentId);
             if (parent) {
                 const parentSanitized = parent.name.replace(/[\/\\]/g, '').replace(/^\.+$/, '');
                 if (parentSanitized) {
                     fullPath = path.join(parentSanitized, fullPath);
                 }
                 current = parent;
             } else {
                 break;
             }
         }
         return fullPath;
      };
      
      // Write all related files to this temp dir, preserving folder structure
      for (const file of allFiles) {
        if (file.type === 'file' && typeof file.content === 'string') {
           const relativePath = getFilePath(file, allFiles);
           const filePath = path.join(tmpDir, relativePath);
           
           // Double safety check against directory traversal
           const resolvedPath = path.resolve(filePath);
           const resolvedTmp = path.resolve(tmpDir);
           if (!resolvedPath.startsWith(resolvedTmp)) {
               throw new Error(`Directory traversal attempt detected: ${file.name}`);
           }
           
           await fs.mkdir(path.dirname(filePath), { recursive: true });
           await fs.writeFile(filePath, file.content);
        }
      }
      
      // We can find the active file in allFiles to get its proper relative path
      const activeFile = allFiles.find(f => f.name === filename && f.content === code);
      const relativeMainPath = activeFile ? getFilePath(activeFile, allFiles) : filename.replace(/[\/\\]/g, '').replace(/^\.+$/, '');
      const actualMainPath = path.join(tmpDir, relativeMainPath);
      
      // Extra safety check for primary execution path
      const resolvedMainPath = path.resolve(actualMainPath);
      const resolvedTmp = path.resolve(tmpDir);
      if (!resolvedMainPath.startsWith(resolvedTmp)) {
          throw new Error(`Directory traversal attempt detected in entry: ${filename}`);
      }
      
      if (!activeFile) {
          await fs.writeFile(actualMainPath, code);
      }
      
      // Execute the python script
      const pythonProcess = spawn('python3', [actualMainPath], { cwd: tmpDir });
      
      let output = '';
      let errorOutput = '';
      
      // 15 second execution timeout limit
      const timeout = setTimeout(() => {
        pythonProcess.kill('SIGKILL');
        errorOutput += '\n[Execution Timeout] The script took longer than 15 seconds to run and was terminated.\n';
      }, 15000);
      
      pythonProcess.on('error', (err) => {
        errorOutput += `\n[Process Error] Failed to launch script: ${err.message}\n`;
      });
      
      pythonProcess.stdout.on('data', (data) => {
        output += data.toString();
      });
      
      pythonProcess.stderr.on('data', (data) => {
        errorOutput += data.toString();
      });
      
      pythonProcess.on('close', (code) => {
        clearTimeout(timeout);
        // Clean up temp dir
        if (tmpDir) {
          fs.rm(tmpDir, { recursive: true, force: true }).catch(console.error);
        }
        
        if (code === 0) {
          res.status(200).json({ output, success: true });
        } else {
          res.status(500).json({ output: errorOutput || output, success: false });
        }
      });
      
    } catch (err: any) {
      if (tmpDir) {
        const fs = await import('fs/promises');
        fs.rm(tmpDir, { recursive: true, force: true }).catch(console.error);
      }
      res.status(500).json({ output: err.message, success: false });
    }
  });

  // Secure Gemini Model Proxy Endpoint (prevents client-side API key exposure)
  app.post('/api/gemini/generate', async (req, res) => {
    try {
      const { contents, systemInstruction, model } = req.body;
      const ai = getAI();
      if (!ai) {
        return res.status(503).json({ error: 'Gemini API not configured on backend' });
      }
      
      const response = await ai.models.generateContent({
        model: model || 'gemini-2.5-flash',
        contents,
        config: { systemInstruction }
      });
      
      res.status(200).json({ text: response.text });
    } catch (error: any) {
      console.error("[Gemini Proxy Error]:", error);
      res.status(500).json({ error: error.message });
    }
  });

  // Antigravity Agent Endpoint
  app.post('/api/antigravity', async (req, res) => {
    try {
      const { prompt, interactionId } = req.body;
      const ai = getAI();
      if (!ai) {
        res.status(503).json({ error: 'Antigravity unavailable: GEMINI_API_KEY not set' });
        return;
      }

      const config: any = {
        agent: "antigravity-preview-05-2026",
        input: prompt,
        environment: "remote"
      };

      if (interactionId) {
        config.previous_interaction_id = interactionId;
      }

      const interaction = await (ai as any).interactions.create(config, { timeout: 300000 });
      
      let fullOutput = "";
      if (interaction.steps) {
        for (const step of interaction.steps) {
          if (step.type === 'model_output') {
            const textContent: any = step.content?.find((c: any) => c.type === 'text');
            if (textContent && textContent.text) {
              fullOutput += textContent.text;
            }
          }
        }
      }

      res.status(200).json({ 
        interactionId: interaction.id, 
        output: fullOutput || interaction.output_text,
        environment_id: interaction.environment_id,
        steps: interaction.steps
      });
    } catch (error: any) {
      console.error("[Antigravity Error]:", error);
      res.status(500).json({ error: error.message });
    }
  });

  // API Bridge/Webhook Routes
  app.post('/api/bridge/:bridgeId', async (req, res) => {
    const { bridgeId } = req.params;
    console.log(`[BRIDGE] Received request for ${bridgeId}:`, req.body);
    res.status(200).json({ status: 'received', bridgeId });
  });

  // Super Hermes prism routes — serve prism files from ~/.hermes/prisms/
  const PRISM_DIR = path.join(os.homedir(), '.hermes', 'prisms');

  app.get('/api/prisms', (req, res) => {
    try {
      if (!fs.existsSync(PRISM_DIR)) return res.json({ prisms: [] });
      const files = fs.readdirSync(PRISM_DIR).filter((f: string) => f.endsWith('.md'));
      res.json({ prisms: files.map((f: string) => f.replace('.md', '')) });
    } catch(e: any) { res.status(500).json({ error: e.message }); }
  });

  app.get('/api/prisms/:name', (req, res) => {
    try {
      const safe = path.basename(req.params.name).replace(/[^a-z0-9_-]/gi, '');
      const file = path.join(PRISM_DIR, safe + '.md');
      if (!fs.existsSync(file)) return res.status(404).json({ error: 'Prism not found' });
      res.json({ name: safe, content: fs.readFileSync(file, 'utf-8') });
    } catch(e: any) { res.status(500).json({ error: e.message }); }
  });

  // Ollama Proxy — browser can't reach localhost:11434 through zo proxy; route server-side
  // Proxy routes mirror Ollama's own path structure so URL construction stays identical
  app.get('/api/ollama/api/tags', async (req, res) => {
    try {
      const r = await fetch('http://127.0.0.1:11434/api/tags');
      res.json(await r.json());
    } catch(e: any) { res.status(503).json({ error: 'Ollama unreachable: ' + e.message }); }
  });

  app.post('/api/ollama/api/chat', async (req, res) => {
    try {
      const r = await fetch('http://127.0.0.1:11434/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req.body)
      });
      res.json(await r.json());
    } catch(e: any) { res.status(503).json({ error: 'Ollama unreachable: ' + e.message }); }
  });

  // MCP Server Discovery
  app.get('/api/mcp-servers', (req, res) => {
    try {
      const fs = require('fs');
      const settings = JSON.parse(fs.readFileSync('/root/.claude/settings.json', 'utf8'));
      const manual = Object.entries(settings.mcpServers || {}).map(([name, cfg]: [string, any]) => ({
        name, status: 'configured',
        desc: cfg.command ? `${cfg.command} ${(cfg.args||[]).join(' ')}`.trim() : 'stdio'
      }));
      const plugins = [
        { name: 'vibe-coding-tools', status: 'active', desc: 'Shell, build, fetch, RAG, lint tools' },
        { name: 'serena', status: 'active', desc: 'LSP-powered code intelligence' },
        { name: 'github', status: 'active', desc: 'GitHub PRs, issues, file ops' },
        { name: 'fable', status: 'active', desc: 'Session memory & transcript search' },
        { name: 'notebooklm', status: 'active', desc: 'Google NotebookLM notebooks' },
        { name: 'obsidian', status: 'active', desc: 'Obsidian vault semantic search' },
        { name: 'qmd-memory', status: 'active', desc: 'Local markdown search engine' },
        { name: 'instantdb', status: 'active', desc: 'InstantDB realtime database' },
        { name: 'convex', status: 'active', desc: 'Convex backend platform' },
        { name: 'zapier', status: 'active', desc: 'Zapier automation actions' },
        { name: 'huggingface-skills', status: 'active', desc: 'HuggingFace models & datasets' },
        { name: 'sagemaker-ai', status: 'active', desc: 'AWS SageMaker AI tools' },
        { name: 'kindex', status: 'active', desc: 'Knowledge graph + local embeddings :8765' },
        { name: 'claude_ai_Gmail', status: 'active', desc: 'Gmail read/send' },
        { name: 'claude_ai_Google_Calendar', status: 'active', desc: 'Google Calendar' },
        { name: 'claude_ai_Google_Drive', status: 'active', desc: 'Google Drive file ops' },
        { name: 'mcp-ollama', status: 'active', desc: 'Ollama model bridge' },
      ];
      res.json({ total: manual.length + plugins.length, manual, plugins });
    } catch(e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.use((req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
