import React, { useState, useEffect } from 'react';
import ReactDOM from 'react-dom/client';

const API_URL = 'http://localhost:3001/api';

// Universal File System Abstraction
const fs = {
    listFiles: async (dir) => {
        if (window.electronAPI) {
            return await window.electronAPI.listFiles(dir);
        }
        const res = await fetch(`${API_URL}/files?path=${encodeURIComponent(dir)}`);
        return await res.json();
    },
    readFile: async (path) => {
        if (window.electronAPI) {
            return await window.electronAPI.readFile(path);
        }
        const res = await fetch(`${API_URL}/file?path=${encodeURIComponent(path)}`);
        return await res.text();
    },
    writeFile: async (path, content) => {
        if (window.electronAPI) {
            return await window.electronAPI.writeFile(path, content);
        }
        const res = await fetch(`${API_URL}/file`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ path, content })
        });
        return await res.json();
    }
};

const FileIcon = ({ isDir }) => (
    <span className={`mr-2 text-xl ${isDir ? 'text-yellow-400' : 'text-blue-400'}`}>
        {isDir ? '📁' : '📄'}
    </span>
);

const App = () => {
    const [path, setPath] = useState('.');
    const [files, setFiles] = useState([]);
    const [content, setContent] = useState('');
    const [view, setView] = useState('list'); // list, edit, chat
    const [status, setStatus] = useState('');
    const [searchTerm, setSearchTerm] = useState('');
    const [chatHistory, setChatHistory] = useState([]);
    const [chatInput, setChatInput] = useState('');

    useEffect(() => {
        if (view === 'list') loadFiles(path);
    }, [path, view]);

    // ... (keep loadFiles)

    const handleChatSubmit = async () => {
        if (!chatInput.trim()) return;
        
        const userMsg = chatInput;
        setChatHistory(prev => [...prev, { role: 'user', content: userMsg }]);
        setChatInput('');
        
        try {
            const res = await fetch(`${API_URL}/chat`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ message: userMsg, context: path })
            });
            const data = await res.json();
            setChatHistory(prev => [...prev, { role: 'agent', content: data.reply }]);
        } catch (err) {
             setChatHistory(prev => [...prev, { role: 'agent', content: "Error: " + err.message }]);
        }
    };


    const loadFiles = async (dir) => {
        try {
            setStatus('Loading...');
            const data = await fs.listFiles(dir);
            setFiles(data);
            setStatus('');
        } catch (err) {
            setStatus(`Error loading files: ${err.message}`);
        }
    };

    const handleFileClick = async (file) => {
        if (file.isDirectory) {
            setPath(file.path);
        } else {
            try {
                setStatus(`Reading ${file.name}...`);
                const text = await fs.readFile(file.path);
                setContent(text);
                setView('edit');
                setStatus('');
            } catch (err) {
                setStatus(`Error reading file: ${err.message}`);
            }
        }
    };

    const handleSave = async () => {
        // Simple save simulation
        setStatus('Saved! (Simulation)');
        setTimeout(() => setStatus(''), 2000);
    };

    const filteredFiles = files.filter(f => 
        f.name.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
        <div className="flex h-screen bg-gray-900 text-gray-200 font-sans overflow-hidden">
            {/* Sidebar / Navigation */}
            <div className="w-64 bg-gray-800 border-r border-gray-700 flex flex-col">
                <div className="p-4 border-b border-gray-700 font-bold text-lg flex items-center">
                    <span className="text-blue-500 mr-2">⚡</span> Universal
                </div>
                <div className="p-2">
                    <button 
                        onClick={() => setPath('.')} 
                        className="w-full text-left px-3 py-2 rounded hover:bg-gray-700 transition flex items-center"
                    >
                        🏠 Home
                    </button>
                    {path !== '.' && (
                        <button 
                            onClick={() => setPath('..')} 
                            className="w-full text-left px-3 py-2 rounded hover:bg-gray-700 transition flex items-center text-yellow-400"
                        >
                            ⬆️ Up Level
                        </button>
                    )}
                </div>
                <div className="flex-1 p-2 overflow-y-auto">
                    <div className="text-xs uppercase text-gray-500 mb-2 font-semibold">Favorites</div>
                    <div className="text-sm text-gray-400 px-3 py-1 hover:text-white cursor-pointer">Documents</div>
                    <div className="text-sm text-gray-400 px-3 py-1 hover:text-white cursor-pointer">Downloads</div>
                    <div className="text-sm text-gray-400 px-3 py-1 hover:text-white cursor-pointer">Projects</div>
                    
                    <div className="mt-4 text-xs uppercase text-gray-500 mb-2 font-semibold">Tools</div>
                    <div 
                        onClick={() => setView('chat')}
                        className={`text-sm px-3 py-1 hover:text-white cursor-pointer flex items-center ${view === 'chat' ? 'text-white bg-gray-700 rounded' : 'text-gray-400'}`}
                    >
                        <span className="mr-2">🤖</span> Ask Agent
                    </div>
                </div>
                <div className="p-2 border-t border-gray-700 text-xs text-center text-gray-500">
                    v0.1.0 Beta
                </div>
            </div>

            {/* Main Content */}
            <div className="flex-1 flex flex-col">
                {/* Top Bar */}
                <div className="h-14 bg-gray-800 border-b border-gray-700 flex items-center px-4 justify-between">
                    <div className="flex items-center bg-gray-900 rounded px-3 py-1 w-1/2 border border-gray-700">
                        <span className="text-gray-500 mr-2">🔍</span>
                        <input 
                            type="text" 
                            placeholder="Search files..." 
                            className="bg-transparent border-none outline-none text-sm w-full text-gray-300 placeholder-gray-600"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>
                    <div className="text-sm text-gray-400 truncate max-w-xs" title={path}>
                        Path: <span className="text-blue-400">{path}</span>
                    </div>
                </div>

                {/* Status Bar */}
                {status && (
                    <div className="bg-blue-600 text-white text-xs px-4 py-1 animate-pulse">
                        {status}
                    </div>
                )}

                {/* File View */}
                <div className="flex-1 overflow-auto p-4 bg-[#1e1e1e]">
                    {view === 'chat' ? (
                        <div className="h-full flex flex-col bg-gray-900">
                            <div className="flex-1 overflow-y-auto space-y-4 p-4">
                                {chatHistory.length === 0 && (
                                    <div className="text-gray-500 text-center mt-20">
                                        Ask me anything about your files...
                                    </div>
                                )}
                                {chatHistory.map((msg, idx) => (
                                    <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                                        <div className={`max-w-2xl px-4 py-2 rounded-lg ${msg.role === 'user' ? 'bg-blue-600 text-white' : 'bg-gray-700 text-gray-200'}`}>
                                            {msg.content}
                                        </div>
                                    </div>
                                ))}
                            </div>
                            <div className="p-4 bg-gray-800 border-t border-gray-700 flex">
                                <input 
                                    type="text" 
                                    className="flex-1 bg-gray-900 border border-gray-700 rounded-l px-4 py-2 text-white outline-none focus:border-blue-500"
                                    placeholder="Type a message..."
                                    value={chatInput}
                                    onChange={(e) => setChatInput(e.target.value)}
                                    onKeyDown={(e) => e.key === 'Enter' && handleChatSubmit()}
                                />
                                <button 
                                    onClick={handleChatSubmit}
                                    className="bg-blue-600 hover:bg-blue-500 text-white px-6 py-2 rounded-r font-medium"
                                >
                                    Send
                                </button>
                            </div>
                        </div>
                    ) : view === 'list' ? (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                            {filteredFiles.map(f => (
                                <div 
                                    key={f.name}
                                    onClick={() => handleFileClick(f)}
                                    className="p-3 rounded bg-gray-800 border border-gray-700 hover:bg-gray-700 hover:border-blue-500 cursor-pointer transition flex items-center group"
                                >
                                    <FileIcon isDir={f.isDirectory} />
                                    <span className="truncate flex-1 group-hover:text-blue-300">{f.name}</span>
                                </div>
                            ))}
                            {filteredFiles.length === 0 && (
                                <div className="col-span-full text-center text-gray-500 mt-10">
                                    No files found in this directory.
                                </div>
                            )}
                        </div>
                    ) : (
                        <div className="h-full flex flex-col">
                            <div className="flex justify-between items-center mb-2">
                                <button 
                                    onClick={() => setView('list')}
                                    className="text-gray-400 hover:text-white text-sm flex items-center"
                                >
                                    ← Back to Files
                                </button>
                                <button 
                                    onClick={handleSave}
                                    className="bg-blue-600 hover:bg-blue-500 text-white px-4 py-1 rounded text-sm transition"
                                >
                                    Save Changes
                                </button>
                            </div>
                            <textarea 
                                className="flex-1 bg-gray-900 border border-gray-700 rounded p-4 font-mono text-sm text-green-400 outline-none focus:border-blue-500 resize-none"
                                value={content}
                                onChange={(e) => setContent(e.target.value)}
                                spellCheck="false"
                            />
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
