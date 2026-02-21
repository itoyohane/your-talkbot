const { app, BrowserWindow, globalShortcut, ipcMain, Tray, Menu, nativeImage } = require('electron');
const path = require('path');
const { spawn } = require('child_process');

let mainWindow = null;
let tray = null;
let pythonProcess = null;

// 启动Python后端服务
function startPythonServer() {
    const isDev = !app.isPackaged;
    const pythonPath = isDev 
        ? path.join(__dirname, 'python', 'main.py')
        : path.join(process.resourcesPath, 'app', 'python', 'main.py');
    
    pythonProcess = spawn('python', [pythonPath], {
        cwd: path.join(__dirname, 'python'),
        stdio: ['pipe', 'pipe', 'pipe']
    });

    pythonProcess.stdout.on('data', (data) => {
        console.log(`Python: ${data}`);
    });

    pythonProcess.stderr.on('data', (data) => {
        console.error(`Python Error: ${data}`);
    });

    pythonProcess.on('close', (code) => {
        console.log(`Python进程退出，代码: ${code}`);
    });
}

function createWindow() {
    // 创建浏览器窗口
    mainWindow = new BrowserWindow({
        width: 500,
        height: 600,
        frame: false,  // 无边框窗口
        transparent: true,  // 透明背景
        resizable: false,
        skipTaskbar: true,  // 不显示在任务栏
        alwaysOnTop: true,  // 置顶
        show: false,  // 启动时隐藏
        webPreferences: {
            nodeIntegration: true,
            contextIsolation: false
        }
    });

    // 加载页面
    mainWindow.loadFile(path.join(__dirname, 'electron', 'index.html'));

    // 点击窗口外部关闭
    mainWindow.on('blur', () => {
        if (mainWindow && mainWindow.isVisible()) {
            mainWindow.hide();
        }
    });

    // 最小化到托盘
    mainWindow.on('minimize', () => {
        mainWindow.hide();
    });
}

function createTray() {
    // 创建一个简单的托盘图标
    const icon = nativeImage.createFromDataURL('data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAAABHNCSVQICAgIfAhkiAAAAAlwSFlzAAAA7AAAAOwBeShxvQAAABl0RVh0U29mdHdhcmUAd3d3Lmlua3NjYXBlLm9yZ5vuPBoAAAGvSURBVFiF7ZY9TsMwGIbfJE5LoGLoxMTAwMTEwMTAyMTEwMTAwMTEwMTEwMTEwMTEwMTEwMTEwMTEwMTEwMTEwMTEwMTEwMTEwMTEwMTEwMTEwMTEwMTAdxOcoiSKk9h2nNj5fcmWHCe2AYIg+AGoAVAPgJoAVAKgHkDZAJQDKBtAsQFkG0C2AWQbQDYAZANANgBkA0A2AGQDQDYAZANANgBkA0A2AGQDQDYA/vYCKAmApABICoCkAEgKgKQASAqApABICoCkAEgKgKQASAqApABICoCkAEgKgKQA+O4CSCqApAJIKoCkAkgqgKQCSCqApAJIKoCkAkgqgKQCSCqApAJICoCkAEgKgKQAeO4CKAWAHwmAJwJAkQHkKADJBpBsAMkGkGwAyQaQbADJBpBsAMkGkGwAyQaQbADJBpBsAMkGkGwAyQaQbADJBpANgLQBQCkApAwASwGQTQDJJpBkE0gyASQTQDIJJBtAMgEkE0AyASQTQDIJJBtAMgEkG0CyAST/A/wGdR3HMTYz6HIAAAAASUVORK5CYII=');
    
    tray = new Tray(icon);
    
    const contextMenu = Menu.buildFromTemplate([
        {
            label: '显示/隐藏',
            click: () => toggleWindow()
        },
        {
            label: '退出',
            click: () => {
                app.quit();
            }
        }
    ]);
    
    tray.setToolTip('AI 聊天机器人');
    tray.setContextMenu(contextMenu);
    
    // 双击托盘图标显示/隐藏
    tray.on('double-click', () => {
        toggleWindow();
    });
}

function toggleWindow() {
    if (mainWindow) {
        if (mainWindow.isVisible()) {
            mainWindow.hide();
        } else {
            mainWindow.show();
            mainWindow.focus();
        }
    }
}

function registerGlobalShortcut() {
    // 注册全局快捷键 Ctrl+Shift+Space
    const ret = globalShortcut.register('CommandOrControl+Shift+Space', () => {
        toggleWindow();
    });
    
    if (!ret) {
        console.log('快捷键注册失败');
    } else {
        console.log('快捷键 Ctrl+Shift+Space 注册成功');
    }
}

// IPC通信：发送消息给Python
ipcMain.on('send-message', async (event, message) => {
    try {
        const response = await fetch('http://localhost:8000/chat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ message })
        });
        const data = await response.json();
        event.reply('receive-message', data);
    } catch (error) {
        event.reply('receive-message', { error: error.message });
    }
});

// IPC通信：隐藏窗口
ipcMain.on('hide-window', () => {
    if (mainWindow) {
        mainWindow.hide();
    }
});

// IPC通信：获取设置
ipcMain.handle('get-settings', async () => {
    try {
        const response = await fetch('http://localhost:8000/settings');
        return await response.json();
    } catch (error) {
        return { apiKey: '', model: 'gpt-3.5-turbo' };
    }
});

// IPC通信：保存设置
ipcMain.handle('save-settings', async (event, settings) => {
    try {
        const response = await fetch('http://localhost:8000/settings', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(settings)
        });
        return await response.json();
    } catch (error) {
        return { success: false, error: error.message };
    }
});

app.whenReady().then(() => {
    // 启动Python后端
    startPythonServer();
    
    // 创建窗口
    createWindow();
    
    // 创建托盘
    createTray();
    
    // 注册全局快捷键
    registerGlobalShortcut();
});

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
        app.quit();
    }
});

app.on('will-quit', () => {
    // 注销全局快捷键
    globalShortcut.unregisterAll();
    
    // 关闭Python进程
    if (pythonProcess) {
        pythonProcess.kill();
    }
});

app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
        createWindow();
    }
});
