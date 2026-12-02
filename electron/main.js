const { app, BrowserWindow, shell, dialog, Menu } = require('electron')
const { spawn } = require('child_process')
const http = require('http')
const path = require('path')
const fs = require('fs')

const isDev = !app.isPackaged
const DEV_URL = process.env.APPROXIMATE_DEV_URL || 'http://localhost:3000'

// The Next.js standalone bundle is staged one level deep (server/) inside
// resources/app - see scripts/standalone-postbuild.mjs for why.
const SERVER_SUBDIR = path.join('app', 'server')

const READINESS_TIMEOUT_MS = 90_000
const PROBE_TIMEOUT_MS = 2_000
const PROBE_INTERVAL_MS = 400
const LOG_TAIL_LINES = 40

let mainWindow = null
let serverProcess = null
let serverLog = []
let logFilePath = null

function appendServerLog(stream, chunk) {
  for (const line of String(chunk).split(/\r?\n/)) {
    if (!line.trim()) continue
    const entry = line
    serverLog.push(entry)
    if (serverLog.length > 400) serverLog.shift()
    if (logFilePath) {
      try {
        fs.appendFileSync(logFilePath, entry + '\n')
      } catch {
        // logging is best-effort; never let it break startup
      }
    }
    if (stream === 'stderr') console.error('[next]', entry)
    else console.log('[next]', entry)
  }
}

function logTail() {
  return serverLog.slice(-LOG_TAIL_LINES).join('\n') || '(no output captured from the embedded server)'
}

function killServer() {
  if (!serverProcess) return
  try {
    serverProcess.kill()
  } catch {
    // already gone
  }
  serverProcess = null
}

function startProdServer() {
  const port = 41000 + Math.floor(Math.random() * 20000)
  const appDir = path.join(process.resourcesPath, SERVER_SUBDIR)
  const serverJs = path.join(appDir, 'server.js')

  if (!fs.existsSync(serverJs)) {
    throw new Error(
      `Installation is incomplete: ${serverJs} was not found. ` +
        'Please reinstall Approximate.'
    )
  }

  logFilePath = path.join(app.getPath('userData'), 'server.log')
  serverLog = []
  try {
    fs.mkdirSync(path.dirname(logFilePath), { recursive: true })
    fs.writeFileSync(
      logFilePath,
      `--- Approximate embedded server launch (port ${port}) ---\n`
    )
  } catch {
    // logging is best-effort
  }

  serverProcess = spawn(process.execPath, [serverJs], {
    cwd: appDir,
    env: {
      ...process.env,
      ELECTRON_RUN_AS_NODE: '1',
      NODE_ENV: 'production',
      NEXT_TELEMETRY_DISABLED: '1',
      PORT: String(port),
      HOSTNAME: '127.0.0.1',
    },
    stdio: ['ignore', 'pipe', 'pipe'],
    windowsHide: true,
  })

  serverProcess.stdout.on('data', (d) => appendServerLog('stdout', d))
  serverProcess.stderr.on('data', (d) => appendServerLog('stderr', d))
  serverProcess.on('exit', (code) => {
    appendServerLog('stdout', `[next] server exited with code ${code}`)
  })

  return port
}

/**
 * Polls the embedded server until it answers HTTP. Rejects early (with the
 * captured server output) if the server process dies before becoming ready.
 */
function waitForServer(port, timeoutMs = READINESS_TIMEOUT_MS) {
  const started = Date.now()
  return new Promise((resolve, reject) => {
    let settled = false

    const fail = (message) => {
      if (settled) return
      settled = true
      reject(new Error(`${message}\n\nLast server output:\n${logTail()}`))
    }

    const ping = () => {
      if (settled) return

      // The server process died before becoming ready - report why.
      if (!serverProcess || serverProcess.exitCode !== null || serverProcess.signalCode) {
        const code =
          serverProcess && serverProcess.exitCode !== null
            ? ` (exit code ${serverProcess.exitCode})`
            : ''
        fail(`The embedded Next.js server exited during startup${code}.`)
        return
      }

      if (Date.now() - started > timeoutMs) {
        fail('The embedded Next.js server did not start in time.')
        return
      }

      const req = http.get({ host: '127.0.0.1', port, path: '/' }, (res) => {
        res.resume()
        if (!settled) {
          settled = true
          resolve()
        }
      })
      req.setTimeout(PROBE_TIMEOUT_MS, () => req.destroy())
      req.on('error', () => {
        if (!settled) setTimeout(ping, PROBE_INTERVAL_MS)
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
    try {
      const port = startProdServer()
      waitForServer(port)
        .then(() => mainWindow.loadURL(`http://127.0.0.1:${port}`))
        .catch((err) => {
          dialog.showErrorBox('Approximate failed to start', String(err && err.message ? err.message : err))
          app.quit()
        })
    } catch (err) {
      dialog.showErrorBox('Approximate failed to start', String(err && err.message ? err.message : err))
      app.quit()
    }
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

  app.on('before-quit', killServer)

  app.on('window-all-closed', () => {
    killServer()
    if (process.platform !== 'darwin') app.quit()
  })

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
}
