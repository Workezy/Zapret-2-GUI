import { app, BrowserWindow, ipcMain, Tray, Menu, nativeImage, Notification } from 'electron'
import { join } from 'path'
import { existsSync } from 'fs'
import { registerIpcHandlers } from './ipc-handlers'
import { WinwsManager } from './winws-manager'
import { DnsProxy } from './dns-proxy'
import { DnsChecker } from './dns-checker'
import { StrategyTester } from './strategy-tester'
import { ConfigStore } from './config-store'

let mainWindow: BrowserWindow | null = null
let tray: Tray | null = null
let isQuitting = false

// Set Windows AppUserModelId for taskbar grouping and context menu
app.name = 'zapret2 GUI'
if (process.platform === 'win32') {
  app.setAppUserModelId('com.zapret2.gui')
}

export const configStore = new ConfigStore()
export const winwsManager = new WinwsManager(configStore)
export const dnsProxy = new DnsProxy(configStore)
export const dnsChecker = new DnsChecker(configStore)
export const strategyTester = new StrategyTester(winwsManager, configStore)

function getAppIcon(): Electron.NativeImage {
  const possiblePaths = [
    join(__dirname, '../../resources/icon.ico'),
    join(process.cwd(), 'resources', 'icon.ico'),
    join(__dirname, '../../resources/icon.png'),
    join(process.cwd(), 'resources', 'icon.png'),
    join(__dirname, '../resources/icon.png')
  ]
  for (const p of possiblePaths) {
    if (existsSync(p)) {
      const img = nativeImage.createFromPath(p)
      if (!img.isEmpty()) return img
    }
  }
  return nativeImage.createEmpty()
}

function createWindow(): void {
  const appIcon = getAppIcon()

  mainWindow = new BrowserWindow({
    title: 'zapret2 GUI',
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
    icon: appIcon
  })

  if (!appIcon.isEmpty()) {
    mainWindow.setIcon(appIcon)
  }

  // Register IPC handlers without circular dependency
  registerIpcHandlers(ipcMain, mainWindow, {
    winwsManager,
    dnsProxy,
    dnsChecker,
    strategyTester,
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

      // Show balloon notification in Windows system tray
      try {
        if (tray && process.platform === 'win32') {
          tray.displayBalloon({
            title: 'zapret2 GUI',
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

  const appIcon = getAppIcon()
  tray = new Tray(appIcon)
  tray.setToolTip('zapret2 GUI — DPI Bypass Tool')
  
  const updateTrayMenu = () => {
    const isRunning = winwsManager.getStatus().running
    const contextMenu = Menu.buildFromTemplate([
      {
        label: 'Открыть zapret2 GUI',
        click: () => {
          mainWindow?.show()
          mainWindow?.focus()
        }
      },
      { type: 'separator' },
      {
        label: isRunning ? 'Служба winws2: Работает' : 'Служба winws2: Остановлена',
        enabled: false
      },
      {
        label: isRunning ? 'Остановить winws2' : 'Запустить winws2',
        click: async () => {
          if (isRunning) {
            await winwsManager.stop()
          } else {
            await winwsManager.start()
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

  // Listen to winws changes to update tray menu
  winwsManager.on('status', () => {
    updateTrayMenu()
  })
}

async function cleanup(): Promise<void> {
  console.log('Cleaning up before exit...')
  try {
    await winwsManager.stop()
  } catch {}
  try {
    await dnsProxy.stop()
  } catch {}
  if (tray) {
    tray.destroy()
    tray = null
  }
}

app.whenReady().then(async () => {
  createWindow()

  // Auto-start winws if enabled
  const autoStartWinws = configStore.get('autoStartWinws')
  if (autoStartWinws) {
    console.log('Auto-starting winws...')
    try {
      await winwsManager.start()
    } catch (err: any) {
      console.error('Failed to auto-start winws:', err.message)
    }
  }

  // Auto-start DNS proxy if enabled
  const autoStartDns = configStore.get('autoStartDns')
  if (autoStartDns) {
    console.log('Auto-starting DNS proxy...')
    try {
      await dnsProxy.start()
    } catch (err: any) {
      console.error('Failed to auto-start DNS proxy:', err.message)
    }
  }

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow()
    } else {
      mainWindow?.show()
    }
  })
})

app.on('before-quit', () => {
  isQuitting = true
})

app.on('window-all-closed', () => {
  // On Windows/Linux, if tray is active, keep running in background unless explicitly quit
  if (process.platform !== 'darwin' && isQuitting) {
    app.quit()
  }
})
