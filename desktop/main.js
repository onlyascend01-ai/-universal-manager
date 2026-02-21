const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const FileManager = require('universal-manager-core');

const fm = new FileManager();

function createWindow() {
    const win = new BrowserWindow({
        width: 1000,
        height: 800,
        webPreferences: {
            preload: path.join(__dirname, 'preload.js'),
            nodeIntegration: false,
            contextIsolation: true
        }
    });

    // In a real app, you'd load the built index.html from ../web/dist
    // For this dev setup, we'll load the Vite dev server URL
    const loadUrlWithRetry = (url, retries = 5) => {
        win.loadURL(url).catch((err) => {
            if (retries > 0) {
                console.log(`Failed to load ${url}, retrying in 1s... (${retries} left)`);
                setTimeout(() => loadUrlWithRetry(url, retries - 1), 1000);
            } else {
                console.error('Failed to load app:', err);
            }
        });
    };
    
    loadUrlWithRetry('http://localhost:5173');
    // win.loadFile('../web/dist/index.html'); // Production way
}

app.whenReady().then(() => {
    createWindow();

    // IPC Handlers
    ipcMain.handle('list-files', async (event, dir) => {
        return await fm.listFiles(dir);
    });

    ipcMain.handle('read-file', async (event, filePath) => {
        return await fm.readFile(filePath);
    });

    ipcMain.handle('write-file', async (event, { path, content }) => {
        return await fm.writeFile(path, content);
    });
});

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit();
});
