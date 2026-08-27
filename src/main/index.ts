import { app, BrowserWindow, ipcMain, Tray, Menu, nativeImage } from 'electron'
import { join } from 'path'
import { existsSync } from 'fs'
import { registerIpcHandlers } from './ipc-handlers'
import { WinwsManager } from './winws-manager'
import { DnsProxy } from './dns-proxy'
import { DnsChecker } from './dns-checker'
import { StrategyTester } from './strategy-tester'
import { TgProxyManager } from './tg-proxy-manager'
import { ConfigStore } from './config-store'
import { appLogger } from './app-logger'

let mainWindow: BrowserWindow | null = null
let tray: Tray | null = null
let isQuitting = false

// Catch global uncaught errors and write to appLogger
process.on('uncaughtException', (err) => {
  console.error('[UNCAUGHT EXCEPTION]', err)
  appLogger.error('Uncaught Exception', err)
})

process.on('unhandledRejection', (reason) => {
  console.error('[UNHANDLED REJECTION]', reason)
  appLogger.error('Unhandled Rejection', reason)
})

// Set Windows AppUserModelId for taskbar grouping and context menu
app.name = 'Zapret-2 GUI'
if (process.platform === 'win32') {
  app.setAppUserModelId(process.execPath)
}

export const configStore = new ConfigStore()
export const winwsManager = new WinwsManager(configStore)
export const dnsProxy = new DnsProxy(configStore)
export const dnsChecker = new DnsChecker(configStore)
export const strategyTester = new StrategyTester(winwsManager, configStore)
export const tgProxy = new TgProxyManager(configStore)

function getAppIconPath(): string {
  const possiblePaths = [
    (process as any).resourcesPath ? join((process as any).resourcesPath, 'resources', 'icon.ico') : '',
    (process as any).resourcesPath ? join((process as any).resourcesPath, 'resources', 'icon.png') : '',
    (process as any).resourcesPath ? join((process as any).resourcesPath, 'icon.ico') : '',
    join(process.cwd(), 'resources', 'icon.ico'),
    join(__dirname, '../../resources/icon.ico'),
    join(process.cwd(), 'resources', 'icon.png'),
    join(__dirname, '../../resources/icon.png'),
    join(__dirname, '../resources/icon.png')
  ].filter(Boolean)

  for (const p of possiblePaths) {
    if (existsSync(p)) return p
  }
  return join(process.cwd(), 'resources', 'icon.ico')
}

function getAppIcon(): Electron.NativeImage {
  const p = getAppIconPath()
  if (existsSync(p)) {
    const img = nativeImage.createFromPath(p)
    if (!img.isEmpty()) return img
  }
  return nativeImage.createEmpty()
}

function getTrayIcon(): Electron.NativeImage {
  const possiblePaths = [
    (process as any).resourcesPath ? join((process as any).resourcesPath, 'resources', 'tray-icon.png') : '',
    (process as any).resourcesPath ? join((process as any).resourcesPath, 'resources', 'icon.png') : '',
    join(process.cwd(), 'resources', 'tray-icon.png'),
    join(__dirname, '../../resources/tray-icon.png'),
    join(process.cwd(), 'resources', 'icon.png'),
    join(__dirname, '../../resources/icon.png')
  ].filter(Boolean)

  for (const p of possiblePaths) {
    if (existsSync(p)) {
      const img = nativeImage.createFromPath(p)
      if (!img.isEmpty()) {
        return img.resize({ width: 16, height: 16 })
      }
    }
  }
  return getAppIcon().resize({ width: 16, height: 16 })
}

function createWindow(): void {
  const iconPath = getAppIconPath()
  const appIcon = getAppIcon()

  mainWindow = new BrowserWindow({
    title: 'Zapret-2 GUI',
    width: 1280,
    height: 800,
    minWidth: 1024,
    minHeight: 700,
    frame: false,
    titleBarStyle: 'hidden',
    backgroundColor: '#0a0e17',
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
    },
    icon: iconPath,
    show: false
  })

  if (!appIcon.isEmpty()) {
    mainWindow.setIcon(appIcon)
  }

  mainWindow.once('ready-to-show', () => {
    if (mainWindow) {
      if (!appIcon.isEmpty()) {
        mainWindow.setIcon(appIcon)
      }
      mainWindow.show()
    }
  })

  // Register IPC handlers without circular dependency
  registerIpcHandlers(ipcMain, mainWindow, {
    winwsManager,
    dnsProxy,
    dnsChecker,
    strategyTester,
    tgProxy,
    configStore
  })

  if (process.env.ELECTRON_RENDERER_URL) {
    mainWindow.loadURL(process.env.ELECTRON_RENDERER_URL)
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }

  mainWindow.on('close', (event) => {
    if (!isQuitting) {
      event.preventDefault()
      mainWindow?.hide()

      // Show notification in Windows system tray
      try {
        if (tray && process.platform === 'win32') {
          tray.displayBalloon({
            title: 'Zapret-2 GUI',
            content: 'Приложение свёрнуто в трей и продолжает работу в фоновом режиме.',
            iconType: 'info'
          })
        }
      } catch (e) {
        console.error('Tray notification error:', e)
      }
    }
  })

  createTray()
}

function createTray(): void {
  if (tray) return

  const trayIcon = getTrayIcon()
  tray = new Tray(trayIcon)
  tray.setToolTip('Zapret-2 GUI')
  
  const updateTrayMenu = () => {
    const isWinwsRunning = winwsManager.getStatus().running
    const isTgRunning = tgProxy.getStatus().running

    const contextMenu = Menu.buildFromTemplate([
      {
        label: 'Открыть Zapret-2 GUI',
        click: () => {
          mainWindow?.show()
          mainWindow?.focus()
        }
      },
      { type: 'separator' },
      {
        label: isWinwsRunning ? 'winws2: Активен' : 'winws2: Остановлен',
        enabled: false
      },
      {
        label: isWinwsRunning ? 'Остановить winws2' : 'Запустить winws2',
        click: async () => {
          if (isWinwsRunning) {
            await winwsManager.stop()
          } else {
            await winwsManager.start()
          }
          updateTrayMenu()
        }
      },
      { type: 'separator' },
      {
        label: isTgRunning ? 'TG Proxy: Активен' : 'TG Proxy: Остановлен',
        enabled: false
      },
      {
        label: isTgRunning ? 'Остановить TG Proxy' : 'Запустить TG Proxy',
        click: async () => {
          if (isTgRunning) {
            await tgProxy.stop()
          } else {
            await tgProxy.start()
          }
          updateTrayMenu()
        }
      },
      { type: 'separator' },
      {
        label: 'Выход из программы',
        click: async () => {
          isQuitting = true
          await cleanup()
          app.quit()
        }
      }
    ])
    tray?.setContextMenu(contextMenu)
  }

  updateTrayMenu()

  // Double click tray icon to restore window
  tray.on('double-click', () => {
    if (mainWindow?.isVisible()) {
      mainWindow.focus()
    } else {
      mainWindow?.show()
    }
  })

  // Listen to status changes to update tray menu
  winwsManager.on('statusChange', () => updateTrayMenu())
  tgProxy.on('statusChange', () => updateTrayMenu())
}

async function cleanup(): Promise<void> {
  console.log('Cleaning up before exit...')
  try {
    await winwsManager.stop()
  } catch {}
  try {
    await dnsProxy.stop()
  } catch {}
  try {
    await tgProxy.stop()
  } catch {}
}

app.whenReady().then(async () => {
  createWindow()

  // Handle auto-starts if enabled
  try {
    const autoWinws = configStore.get('autoStartWinws', false)
    if (autoWinws) {
      setTimeout(() => winwsManager.start().catch(() => {}), 800)
    }

    const autoDns = configStore.get('autoStartDns', false)
    if (autoDns) {
      setTimeout(() => dnsProxy.start().catch(() => {}), 1000)
    }

    const autoTg = configStore.get('autoStartTgProxy', false)
    if (autoTg) {
      setTimeout(() => tgProxy.start().catch(() => {}), 1200)
    }
  } catch {}

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow()
    }
  })
})

app.on('before-quit', async (e) => {
  if (!isQuitting) {
    e.preventDefault()
    isQuitting = true
    await cleanup()
    app.quit()
  }
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    // Keep running in tray unless explicitly quit
  }
})
