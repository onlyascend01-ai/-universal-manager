import React, { useState, useEffect } from 'react';
import { render, Text, Box, useInput } from 'ink';
import SelectInput from 'ink-select-input';
import TextInput from 'ink-text-input';
import FileManager from 'universal-manager-core';

// Fix for ESM/CommonJS import mismatch if core is CJS
const fm = new FileManager(process.cwd());

const App = () => {
    const [path, setPath] = useState('.');
    const [items, setItems] = useState([]);
    const [mode, setMode] = useState('list'); // list, read, create, edit, chat
    const [fileContent, setFileContent] = useState('');
    const [newFileName, setNewFileName] = useState('');
    const [chatHistory, setChatHistory] = useState([]);
    const [chatInput, setChatInput] = useState('');
    const [status, setStatus] = useState('');

    useEffect(() => {
        loadFiles(path);
    }, [path]);

    const loadFiles = async (dir) => {
        try {
            const files = await fm.listFiles(dir);
            const formattedItems = files.map(f => ({
                label: f.isDirectory ? `${f.name}/` : f.name,
                value: f.path,
                isDirectory: f.isDirectory
            }));
            
            if (dir !== '.') {
                formattedItems.unshift({ label: '..', value: '..', isDirectory: true });
            }
            setItems(formattedItems);
        } catch (err) {
            setStatus(`Error: ${err.message}`);
        }
    };

    const handleSelect = async (item) => {
        if (item.value === '..') {
            setPath('.'); 
            return;
        }

        if (item.isDirectory) {
            setPath(item.value);
        } else {
            try {
                const content = await fm.readFile(item.value);
                setFileContent(content);
                setMode('read');
                setStatus(`Reading: ${item.label}`);
            } catch (err) {
                setStatus(`Error reading file: ${err.message}`);
            }
        }
    };

    const handleCreateSubmit = async (name) => {
        try {
            await fm.writeFile(name, '');
            setStatus(`Created ${name}`);
            setMode('list');
            loadFiles(path);
        } catch (err) {
            setStatus(`Error creating: ${err.message}`);
        }
    };

    const handleChatSubmit = async (msg) => {
        setChatHistory(prev => [...prev, { role: 'user', content: msg }]);
        setChatInput('');
        setStatus('Thinking...');
        
        try {
            // Attempt to hit the Core API if running, else fallback
            const fetch = (await import('node-fetch')).default;
            const res = await fetch('http://localhost:3001/api/chat', {
                method: 'POST',
                headers: {'Content-Type': 'application/json'},
                body: JSON.stringify({ message: msg })
            });
            if (res.ok) {
                const data = await res.json();
                setChatHistory(prev => [...prev, { role: 'agent', content: data.reply }]);
            } else {
                throw new Error('API not running');
            }
        } catch (e) {
             // Fallback local response
             let reply = "I'm offline (Core API not reachable). But I can still list files locally!";
             if (msg.includes('list')) {
                 const files = await fm.listFiles(path);
                 reply = `Files here: ${files.map(f => f.name).join(', ')}`;
             }
             setChatHistory(prev => [...prev, { role: 'agent', content: reply }]);
        }
        setStatus('');
    };

    useInput((input, key) => {
        if (key.escape) {
            if (mode === 'read' || mode === 'create' || mode === 'chat') {
                setMode('list');
                setFileContent('');
                setStatus('');
                setChatInput('');
                setChatHistory([]); // Optional: reset history on exit
            } else {
                process.exit();
            }
        }
        if (mode === 'list' && input === 'c') {
            setMode('create');
            setStatus('Enter filename to create:');
        }
        if (mode === 'list' && input === 't') {
            setMode('chat');
            setStatus('Start chatting with the Agent...');
        }
    });

    return (
        <Box flexDirection="column" padding={1} borderStyle="round" borderColor="cyan">
            <Box marginBottom={1}>
                <Text color="green" bold>Universal File Manager (TUI)</Text>
            </Box>
            <Text color="yellow">Path: {path}</Text>
            
            {status && <Text color="red">{status}</Text>}

            {mode === 'list' && (
                <Box flexDirection="column">
                    <SelectInput items={items} onSelect={handleSelect} />
                    <Box marginTop={1} borderStyle="single" borderColor="gray">
                        <Text color="gray"> [C]reate File | [T]alk to Agent | [Esc] Exit</Text>
                    </Box>
                </Box>
            )}

            {mode === 'read' && (
                <Box borderStyle="single" padding={1} borderColor="white">
                    <Text>{fileContent}</Text>
                </Box>
            )}

            {mode === 'create' && (
                <Box>
                    <Text>Filename: </Text>
                    <TextInput value={newFileName} onChange={setNewFileName} onSubmit={handleCreateSubmit} />
                </Box>
            )}

            {mode === 'chat' && (
                <Box flexDirection="column" height={20}>
                    <Box flexDirection="column" borderStyle="single" borderColor="blue" flexGrow={1}>
                        {chatHistory.map((msg, i) => (
                            <Text key={i} color={msg.role === 'user' ? 'green' : 'cyan'}>
                                {msg.role === 'user' ? '> ' : '🤖 '} {msg.content}
                            </Text>
                        ))}
                    </Box>
                    <Box marginTop={1}>
                        <Text>Msg: </Text>
                        <TextInput value={chatInput} onChange={setChatInput} onSubmit={handleChatSubmit} />
                    </Box>
                </Box>
            )}
        </Box>
    );
};

render(<App />);
