const express = require('express');
const cors = require('cors');
const FileManager = require('./index');

const app = express();
const port = 3001;
const fm = new FileManager();

app.use(cors());
app.use(express.json());

app.get('/', (req, res) => {
    res.send('Universal Manager API is running. <br> <a href="/api/files">List Files</a>');
});

app.get('/api/files', async (req, res) => {
    try {
        const dir = req.query.path || '.';
        const files = await fm.listFiles(dir);
        res.json(files);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get('/api/file', async (req, res) => {
    try {
        const content = await fm.readFile(req.query.path);
        res.send(content);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/file', async (req, res) => {
    try {
        await fm.writeFile(req.body.path, req.body.content);
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/chat', async (req, res) => {
    try {
        const { message, context } = req.body;
        
        // 1. Prepare the prompt with file context if available
        let systemPrompt = "You are a helpful file management assistant. You can explain code, summarize files, and help navigate.";
        if (context && context !== '.') {
            systemPrompt += ` The user is currently in the directory: ${context}`;
        }

        // 2. Call Ollama (Local)
        // We use fetch here (needs node-fetch in core or global fetch in Node 18+)
        // Node 18+ has native fetch.
        
        const response = await fetch('http://localhost:11434/api/chat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                model: "llama3", // Change this if you use 'mistral', 'gemma', etc.
                messages: [
                    { role: "system", content: systemPrompt },
                    { role: "user", content: message }
                ],
                stream: false
            })
        });

        if (!response.ok) {
            throw new Error(`Ollama API Error: ${response.statusText}. Is Ollama running?`);
        }

        const data = await response.json();
        const reply = data.message.content;

        res.json({ reply });
    } catch (err) {
        console.error(err);
        res.status(500).json({ 
            reply: `Error connecting to Ollama: ${err.message}. Make sure Ollama is running (ollama serve) and you have the model 'llama3' pulled.` 
        });
    }
});

app.listen(port, () => {
    console.log(`Universal Manager API running at http://localhost:${port}`);
});
