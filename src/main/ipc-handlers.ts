import { IpcMain, BrowserWindow, dialog, shell } from 'electron'
import { join } from 'path'
import { existsSync, readFileSync } from 'fs'
import { WinwsManager } from './winws-manager'
import { DnsProxy } from './dns-proxy'
import { DnsChecker } from './dns-checker'
import { StrategyTester } from './strategy-tester'
import { ConfigStore } from './config-store'
import { TgProxyManager } from './tg-proxy-manager'
import { AutostartManager } from './autostart-manager'
import { UpdateManager } from './update-manager'
import { appLogger } from './app-logger'

interface Services {
  winwsManager: WinwsManager
  dnsProxy: DnsProxy
  dnsChecker: DnsChecker
  strategyTester: StrategyTester
  tgProxy: TgProxyManager
  configStore: ConfigStore
}

export function registerIpcHandlers(
  ipcMain: IpcMain,
  mainWindow: BrowserWindow,
  { winwsManager, dnsProxy, dnsChecker, strategyTester, tgProxy, configStore }: Services
): void {
  const updateManager = new UpdateManager()

  const safeSend = (channel: string, ...args: any[]) => {
    try {
      if (mainWindow && !mainWindow.isDestroyed() && mainWindow.webContents && !mainWindow.webContents.isDestroyed()) {
        mainWindow.webContents.send(channel, ...args)
      }
    } catch {}
  }

  // ============ Window Controls ============
  ipcMain.handle('window:minimize', () => mainWindow.minimize())
  ipcMain.handle('window:maximize', () => {
    if (mainWindow.isMaximized()) {
      mainWindow.unmaximize()
    } else {
      mainWindow.maximize()
    }
    return mainWindow.isMaximized()
  })
  ipcMain.handle('window:close', () => mainWindow.close())
  ipcMain.handle('window:isMaximized', () => mainWindow.isMaximized())

  // ============ WinWS Manager ============
  ipcMain.handle('winws:start', async (_event, strategy?) => {
    try {
      await winwsManager.start(strategy)
      appLogger.system(`winws2 запущен (Стратегия: ${strategy?.name || 'по умолчанию'})`)
      return { success: true }
    } catch (error: any) {
      appLogger.error('Ошибка запуска winws2', error)
      return { success: false, error: error.message }
    }
  })

  ipcMain.handle('winws:stop', async () => {
    try {
      await winwsManager.stop()
      appLogger.system('winws2 остановлен')
      return { success: true }
    } catch (error: any) {
      appLogger.error('Ошибка остановки winws2', error)
      return { success: false, error: error.message }
    }
  })

  ipcMain.handle('winws:getStatus', () => winwsManager.getStatus())
  ipcMain.handle('winws:getLogs', () => winwsManager.getLogs())
  ipcMain.handle('winws:clearLogs', () => winwsManager.clearLogs())
  ipcMain.handle('winws:buildCommand', (_event, strategy) => {
    return winwsManager.buildCommandLine(strategy).join(' ')
  })

  winwsManager.on('statusChange', (status) => {
    safeSend('winws:statusChange', status)
  })

  winwsManager.on('log', (log) => {
    safeSend('winws:log', log)
  })

  // ============ DNS Proxy ============
  ipcMain.handle('dns:start', async () => {
    try {
      await dnsProxy.start()
      appLogger.system('DNS Proxy запущен')
      return { success: true }
    } catch (error: any) {
      appLogger.error('Ошибка запуска DNS Proxy', error)
      return { success: false, error: error.message }
    }
  })

  ipcMain.handle('dns:stop', async () => {
    try {
      await dnsProxy.stop()
      appLogger.system('DNS Proxy остановлен')
      return { success: true }
    } catch (error: any) {
      appLogger.error('Ошибка остановки DNS Proxy', error)
      return { success: false, error: error.message }
    }
  })

  ipcMain.handle('dns:getStatus', () => dnsProxy.getStatus())
  ipcMain.handle('dns:getRules', () => dnsProxy.getRules())
  ipcMain.handle('dns:addRule', (_event, rule) => {
    dnsProxy.addRule(rule)
    return { success: true }
  })
  ipcMain.handle('dns:removeRule', (_event, domain) => {
    dnsProxy.removeRule(domain)
    return { success: true }
  })
  ipcMain.handle('dns:clearRules', () => {
    dnsProxy.clearRules()
    return { success: true }
  })

  dnsProxy.on('statusChange', (status) => {
    safeSend('dns:statusChange', status)
  })

  dnsProxy.on('query', (query) => {
    safeSend('dns:query', query)
  })

  // ============ TG Proxy (Flowseal) ============
  ipcMain.handle('tgProxy:start', async () => {
    try {
      await tgProxy.start()
      appLogger.system('TG Proxy запущен')
      return { success: true }
    } catch (error: any) {
      appLogger.error('Ошибка запуска TG Proxy', error)
      return { success: false, error: error.message }
    }
  })

  ipcMain.handle('tgProxy:stop', async () => {
    try {
      await tgProxy.stop()
      appLogger.system('TG Proxy остановлен')
      return { success: true }
    } catch (error: any) {
      appLogger.error('Ошибка остановки TG Proxy', error)
      return { success: false, error: error.message }
    }
  })

  ipcMain.handle('tgProxy:getStatus', () => tgProxy.getStatus())
  ipcMain.handle('tgProxy:getLink', () => tgProxy.getProxyLink())
  ipcMain.handle('tgProxy:getLogs', () => tgProxy.getLogs())
  ipcMain.handle('tgProxy:clearLogs', () => tgProxy.clearLogs())
  ipcMain.handle('tgProxy:setPort', (_event, port) => {
    tgProxy.setPort(port)
    return { success: true }
  })
  ipcMain.handle('tgProxy:regenerateSecret', () => tgProxy.regenerateSecret())

  tgProxy.on('statusChange', (status) => {
    safeSend('tgProxy:statusChange', status)
  })

  tgProxy.on('log', (log) => {
    safeSend('tgProxy:log', log)
  })

  // ============ DNS Checker ============
  ipcMain.handle('dnsChecker:check', async (_event, domain, expectedIp, customDns) => {
    return await dnsChecker.checkDomain(domain, expectedIp, customDns)
  })

  ipcMain.handle('dnsChecker:checkAll', async () => {
    return await dnsChecker.checkAll()
  })

  ipcMain.handle('dnsChecker:checkPresets', async (_event, customDns) => {
    return await dnsChecker.checkPresetDomains(customDns)
  })

  // ============ Strategy Tester ============
  ipcMain.handle('strategyTester:testAll', async (_event, strategyIds?: string[]) => {
    appLogger.system('Запуск тестирования стратегий')
    return await strategyTester.testAllStrategies(strategyIds)
  })

  ipcMain.handle('strategyTester:stop', async () => {
    appLogger.system('Остановка тестирования стратегий по требованию пользователя')
    await strategyTester.stop()
    return { success: true }
  })

  ipcMain.handle('strategyTester:getReports', () => {
    return strategyTester.getReports()
  })

  strategyTester.on('progress', (data) => {
    safeSend('strategyTester:progress', data)
  })

  strategyTester.on('strategyTested', (report) => {
    safeSend('strategyTester:strategyTested', report)
  })

  strategyTester.on('completed', (reports) => {
    safeSend('strategyTester:completed', reports)
  })

  // ============ Strategies ============
  ipcMain.handle('strategies:getAll', () => configStore.getStrategies())
  ipcMain.handle('strategies:getById', (_event, id) => configStore.getStrategyById(id))
  ipcMain.handle('strategies:save', (_event, strategy) => {
    configStore.saveStrategy(strategy)
    return { success: true }
  })
  ipcMain.handle('strategies:delete', (_event, id) => {
    configStore.deleteStrategy(id)
    return { success: true }
  })
  ipcMain.handle('strategies:syncGitHub', async () => {
    return await configStore.syncStrategiesFromGitHub()
  })
  ipcMain.handle('strategies:setActive', async (_event, id) => {
    configStore.set('activeStrategyId', id)
    
    // Hot-reload strategy if winws is running
    const winwsStatus = winwsManager.getStatus()
    if (winwsStatus.running) {
      const strategy = configStore.getStrategyById(id)
      if (strategy) {
        winwsManager.emit('log', `[SYSTEM] Смена стратегии на "${strategy.name}". Перезапуск службы...`)
        try {
          await winwsManager.stop()
          await new Promise(r => setTimeout(r, 300))
          await winwsManager.start(strategy)
        } catch (e: any) {
          winwsManager.emit('log', `[ERROR] Ошибка перезапуска при смене стратегии: ${e.message}`)
        }
      }
    }
  })
  ipcMain.handle('strategies:getActive', () => configStore.get('activeStrategyId'))

  // ============ Config ============
  ipcMain.handle('config:get', (_event, key) => configStore.get(key as any))
  ipcMain.handle('config:set', (_event, key, value) => configStore.set(key as any, value))
  ipcMain.handle('config:getAll', () => configStore.getAll())

  // ============ Autostart (Windows Task Scheduler) ============
  ipcMain.handle('autostart:get', async () => {
    return await AutostartManager.isEnabled()
  })

  ipcMain.handle('autostart:set', async (_event, enabled: boolean) => {
    return await AutostartManager.setEnabled(enabled)
  })

  // ============ Auto Updater (GitHub Releases) ============
  ipcMain.handle('updater:check', async () => {
    return await updateManager.checkForUpdates()
  })

  // ============ Internal App Logger ============
  ipcMain.handle('appLogger:getLogs', () => appLogger.getLogs())
  ipcMain.handle('appLogger:clearLogs', () => {
    appLogger.clearLogs()
    return { success: true }
  })
  ipcMain.handle('appLogger:openLogFile', () => {
    appLogger.openLogFile()
    return { success: true }
  })

  appLogger.on('log', (line) => {
    safeSend('app:log', line)
  })

  // ============ System ============
  ipcMain.handle('system:selectDirectory', async () => {
    const result = await dialog.showOpenDialog(mainWindow, {
      properties: ['openDirectory']
    })
    return result.canceled ? null : result.filePaths[0]
  })

  ipcMain.handle('system:openExternal', (_event, url) => {
    try {
      if (typeof url === 'string') {
        const parsed = new URL(url)
        if (['http:', 'https:', 'tg:'].includes(parsed.protocol)) {
          shell.openExternal(url)
          return
        }
      }
      appLogger.warn(`Отклонен вызов openExternal с недопустимым URL/схемой: ${url}`)
    } catch (e: any) {
      appLogger.warn(`Некорректный URL в openExternal: ${e.message}`)
    }
  })

  ipcMain.handle('system:openStrategiesFolder', () => {
    try {
      const candidates = [
        join(process.cwd(), 'resources', 'strategies'),
        join(process.cwd(), 'resources', 'strategies.json'),
        (process as any).resourcesPath ? join((process as any).resourcesPath, 'resources', 'strategies') : '',
        (process as any).resourcesPath ? join((process as any).resourcesPath, 'resources', 'strategies.json') : ''
      ].filter(Boolean)

      for (const p of candidates) {
        if (existsSync(p)) {
          shell.showItemInFolder(p)
          return true
        }
      }
      shell.openPath(join(process.cwd(), 'resources'))
      return true
    } catch (e) {
      console.error('Error opening strategies folder:', e)
      return false
    }
  })

  // ============ App Info ============
  ipcMain.handle('appInfo:get', () => {
    try {
      const candidates = [
        (process as any).resourcesPath ? join((process as any).resourcesPath, 'resources', 'app-info.json') : '',
        (process as any).resourcesPath ? join((process as any).resourcesPath, 'app-info.json') : '',
        join(process.cwd(), 'resources', 'app-info.json'),
        join(__dirname, '../../resources/app-info.json'),
        join(__dirname, '../resources/app-info.json'),
        join(__dirname, 'app-info.json')
      ].filter(Boolean)
      for (const p of candidates) {
        if (existsSync(p)) {
          return JSON.parse(readFileSync(p, 'utf-8'))
        }
      }
    } catch (e) {
      console.error('Error reading app-info.json:', e)
    }
    return {
      appName: 'Zapret-2 GUI',
      appVersion: '1.0.0',
      zapretCore: 'zapret2 v1.0.4'
    }
  })
}
