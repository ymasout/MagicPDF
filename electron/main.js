import { app, BrowserWindow, ipcMain, dialog } from 'electron';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';
import fs from 'node:fs/promises';

// Recreate __dirname in ESM context
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let mainWindow = null;
let engineProcess = null;

const isDev = process.env.NODE_ENV === 'development';

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  // 彻底隐藏默认菜单栏，但不影响 F12 / Ctrl+Shift+I 打开开发者工具
  mainWindow.setMenuBarVisibility(false);

  if (isDev) {
    const devServerUrl = process.env.ELECTRON_START_URL || 'http://localhost:5173';
    mainWindow.loadURL(devServerUrl);
  } else {
    mainWindow.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
  }
}

function startEngine() {
  if (engineProcess) return;

  let cmd = '';
  let args = [];

  if (isDev) {
    // 开发环境：直接使用 venv 里的 python + main.py，方便调试
    const pythonPath = path.join(
      __dirname,
      '..',
      'python',
      'venv',
      'Scripts',
      'python.exe',
    );
    const scriptPath = path.join(__dirname, '..', 'python', 'main.py');
    cmd = pythonPath;
    args = [scriptPath];
  } else {
    // 生产环境：使用 PyInstaller 打包好的 engine.exe
    // 该 exe 会通过 electron-builder 的 extraResources 被放到 resources/engine/engine.exe
    const exePath = path.join(process.resourcesPath, 'engine', 'engine.exe');
    cmd = exePath;
    args = [];
  }

  // windowsHide: true 避免在 Windows 下弹出单独的控制台窗口
  engineProcess = spawn(cmd, args, {
    stdio: ['pipe', 'pipe', 'inherit'],
    windowsHide: true,
    // 强制 Python 使用 UTF-8 读写 stdin/stdout，避免中文路径等非 ASCII
    env: {
      ...process.env,
      PYTHONIOENCODING: 'utf-8',
    },
  });

  console.log('[engine] started with PID', engineProcess.pid);

  engineProcess.on('exit', (code) => {
    console.log('[engine] exited with code', code);
    engineProcess = null;
  });
}

function setupIpc() {
  ipcMain.handle('dialog:openMergePdfs', async () => {
    const result = await dialog.showOpenDialog({
      properties: ['openFile', 'multiSelections'],
      filters: [{ name: 'PDF Files', extensions: ['pdf'] }],
    });

    if (result.canceled) {
      return [];
    }

    return result.filePaths;
  });

  ipcMain.handle('dialog:openImages', async () => {
    const result = await dialog.showOpenDialog({
      properties: ['openFile', 'multiSelections'],
      filters: [
        { name: 'Images', extensions: ['png', 'jpg', 'jpeg'] },
      ],
    });

    if (result.canceled) {
      return [];
    }

    return result.filePaths;
  });

  ipcMain.handle('engine:send', async (_event, payload) => {
    if (!engineProcess) {
      startEngine();
    }

    return new Promise((resolve, reject) => {
      if (!engineProcess || !engineProcess.stdin || !engineProcess.stdout) {
        reject(new Error('Engine process is not available'));
        return;
      }

      const onData = (data) => {
        const text = data.toString().trim();
        if (!text) return;
        engineProcess.stdout.off('data', onData);
        try {
          const json = JSON.parse(text);
          resolve(json);
        } catch (err) {
          reject(err);
        }
      };

      engineProcess.stdout.on('data', onData);

      try {
        const line = JSON.stringify(payload) + '\n';
        engineProcess.stdin.write(line, 'utf-8');
      } catch (err) {
        engineProcess.stdout.off('data', onData);
        reject(err);
      }
    });
  });

  ipcMain.handle('files:getInfo', async (_event, paths) => {
    if (!Array.isArray(paths)) {
      return [];
    }

    const results = await Promise.all(
      paths.map(async (p) => {
        const pathStr = String(p);
        try {
          const stat = await fs.stat(pathStr);
          return { path: pathStr, size: stat.size };
        } catch (err) {
          return { path: pathStr, size: null };
        }
      })
    );

    return results;
  });
}

app.whenReady().then(() => {
  createWindow();
  startEngine();
  setupIpc();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('quit', () => {
  if (engineProcess) {
    engineProcess.kill();
    engineProcess = null;
  }
});
