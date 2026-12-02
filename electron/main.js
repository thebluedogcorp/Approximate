const { app, BrowserWindow, shell, dialog, Menu } = require('electron')
const { spawn } = require('child_process')
const http = require('http')
const path = require('path')

const isDev = !app.isPackaged
const DEV_URL = process.env.APPROXIMATE_DEV_URL || 'http://localhost:3000'

let mainWindow = null
let serverProcess = null

function startProdServer() {
  const port = 41000 + Math.floor(Math.random() * 20000)
  const appDir = path.join(process.resourcesPath, 'app')
  const serverJs = path.join(appDir, 'server.js')

  serverProcess = spawn(process.execPath, [serverJs], {
    cwd: appDir,
    env: {
      ...process.env,
      ELECTRON_RUN_AS_NODE: '1',
      NODE_ENV: 'production',
      PORT: String(port),
      HOSTNAME: '127.0.0.1',
    },
    stdio: ['ignore', 'pipe', 'pipe'],
    windowsHide: true,
  })

  serverProcess.stdout.on('data', (d) => console.log('[next]', String(d).trim()))
  serverProcess.stderr.on('data', (d) => console.error('[next]', String(d).trim()))
  serverProcess.on('exit', (code) => console.log('[next] server exited with code', code))

  return port
}

function waitForServer(port, timeoutMs = 30000) {
  const started = Date.now()
  return new Promise((resolve, reject) => {
    const ping = () => {
      const req = http.get({ host: '127.0.0.1', port, path: '/' }, (res) => {
        res.resume()
        resolve()
      })
      req.on('error', () => {
        if (Date.now() - started > timeoutMs) {
          reject(new Error('The embedded Next.js server did not start in time.'))
        } else {
          setTimeout(ping, 400)
        }
      })
    }
    ping()
  })
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1080,
    minHeight: 680,
    backgroundColor: '#09090b',
    title: 'Approximate',
    autoHideMenuBar: true,
    icon: path.join(__dirname, '..', 'electron-build', 'icon.png'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  })

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url)
    return { action: 'deny' }
  })

  if (isDev) {
    mainWindow.loadURL(DEV_URL)
  } else {
    const port = startProdServer()
    waitForServer(port)
      .then(() => mainWindow.loadURL(`http://127.0.0.1:${port}`))
      .catch((err) => {
        dialog.showErrorBox('Approximate failed to start', String(err))
        app.quit()
      })
  }

  mainWindow.on('closed', () => {
    mainWindow = null
  })
}

const gotLock = app.requestSingleInstanceLock()
if (!gotLock) {
  app.quit()
} else {
  Menu.setApplicationMenu(null)

  app.whenReady().then(createWindow)

  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore()
      mainWindow.focus()
    }
  })

  app.on('window-all-closed', () => {
    if (serverProcess) {
      try {
        serverProcess.kill()
      } catch {
        // already gone
      }
    }
    if (process.platform !== 'darwin') app.quit()
  })

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
}
