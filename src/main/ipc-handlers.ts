import { IpcMain, BrowserWindow, dialog, shell } from 'electron'
import { join } from 'path'
import { existsSync, readFileSync } from 'fs'
import { WinwsManager } from './winws-manager'
import { DnsProxy } from './dns-proxy'
import { DnsChecker } from './dns-checker'
import { StrategyTester } from './strategy-tester'
import { ConfigStore } from './config-store'

interface Services {
  winwsManager: WinwsManager
  dnsProxy: DnsProxy
  dnsChecker: DnsChecker
  strategyTester: StrategyTester
  configStore: ConfigStore
}

export function registerIpcHandlers(
  ipcMain: IpcMain,
  mainWindow: BrowserWindow,
  { winwsManager, dnsProxy, dnsChecker, strategyTester, configStore }: Services
): void {
  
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
      return { success: true }
    } catch (error: any) {
      return { success: false, error: error.message }
    }
  })

  ipcMain.handle('winws:stop', async () => {
    try {
      await winwsManager.stop()
      return { success: true }
    } catch (error: any) {
      return { success: false, error: error.message }
    }
  })

  ipcMain.handle('winws:status', () => winwsManager.getStatus())
  ipcMain.handle('winws:logs', () => winwsManager.getLogs())
  ipcMain.handle('winws:clearLogs', () => winwsManager.clearLogs())
  ipcMain.handle('winws:buildCommand', (_event, strategy?) => {
    try {
      const args = winwsManager.buildCommandLine(strategy)
      return { success: true, command: `winws2.exe ${args.join(' ')}` }
    } catch (error: any) {
      return { success: false, error: error.message }
    }
  })

  // Forward winws events to renderer safely
  winwsManager.on('log', (msg: string) => {
    safeSend('winws:log', msg)
  })
  winwsManager.on('statusChange', (status: any) => {
    safeSend('winws:statusChange', status)
  })
  winwsManager.on('error', (msg: string) => {
    safeSend('winws:error', msg)
  })

  // ============ DNS Proxy ============
  ipcMain.handle('dns:start', async () => {
    try {
      await dnsProxy.start()
      return { success: true }
    } catch (error: any) {
      return { success: false, error: error.message }
    }
  })

  ipcMain.handle('dns:stop', async () => {
    try {
      await dnsProxy.stop()
      return { success: true }
    } catch (error: any) {
      return { success: false, error: error.message }
    }
  })

  ipcMain.handle('dns:status', () => dnsProxy.getStatus())
  ipcMain.handle('dns:stats', () => dnsProxy.getStats())
  ipcMain.handle('dns:logs', () => dnsProxy.getLogs())
  ipcMain.handle('dns:clearStats', () => dnsProxy.clearStats())

  // Forward DNS events safely
  dnsProxy.on('log', (msg: string) => {
    safeSend('dns:log', msg)
  })
  dnsProxy.on('statusChange', (status: any) => {
    safeSend('dns:statusChange', status)
  })
  dnsProxy.on('stats', (stats: any) => {
    safeSend('dns:stats', stats)
  })

  // ============ DNS Rules ============
  ipcMain.handle('dnsRules:getAll', () => configStore.getDnsRules())
  ipcMain.handle('dnsRules:add', (_event, rule) => {
    configStore.addDnsRule(rule)
    return configStore.getDnsRules()
  })
  ipcMain.handle('dnsRules:update', (_event, id, updates) => {
    configStore.updateDnsRule(id, updates)
    return configStore.getDnsRules()
  })
  ipcMain.handle('dnsRules:delete', (_event, id) => {
    configStore.deleteDnsRule(id)
    return configStore.getDnsRules()
  })

  // ============ DNS Checker ============
  ipcMain.handle('dnsChecker:checkDomain', async (_event, domain, expectedIp) => {
    return await dnsChecker.checkDomain(domain, expectedIp)
  })

  ipcMain.handle('dnsChecker:checkAll', async () => {
    return await dnsChecker.checkAll()
  })

  dnsChecker.on('checkResult', (result: any) => {
    safeSend('dnsChecker:result', result)
  })

  // ============ Strategy Tester (Auto-benchmark) ============
  ipcMain.handle('strategyTester:testAll', async (_event, strategyIds?: string[]) => {
    return await strategyTester.testAllStrategies(strategyIds)
  })
  ipcMain.handle('strategyTester:getReports', () => {
    return configStore.getBenchmarkReports()
  })

  strategyTester.on('start', (data: any) => {
    safeSend('strategyTester:start', data)
  })
  strategyTester.on('progress', (data: any) => {
    safeSend('strategyTester:progress', data)
  })
  strategyTester.on('strategyTested', (report: any) => {
    safeSend('strategyTester:strategyTested', report)
  })
  strategyTester.on('completed', (reports: any) => {
    safeSend('strategyTester:completed', reports)
  })

  // ============ Strategies ============
  ipcMain.handle('strategies:getAll', () => configStore.getStrategies())
  ipcMain.handle('strategies:add', (_event, strategy) => {
    configStore.addStrategy(strategy)
    return configStore.getStrategies()
  })
  ipcMain.handle('strategies:update', (_event, id, updates) => {
    configStore.updateStrategy(id, updates)
    return configStore.getStrategies()
  })
  ipcMain.handle('strategies:delete', (_event, id) => {
    configStore.deleteStrategy(id)
    return configStore.getStrategies()
  })
  ipcMain.handle('strategies:setActive', async (_event, id) => {
    configStore.set('activeStrategyId', id)
    if (winwsManager.getStatus().running && id) {
      const strategy = configStore.getStrategies().find(s => s.id === id)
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

  // ============ System ============
  ipcMain.handle('system:selectDirectory', async () => {
    const result = await dialog.showOpenDialog(mainWindow, {
      properties: ['openDirectory']
    })
    return result.canceled ? null : result.filePaths[0]
  })

  ipcMain.handle('system:openExternal', (_event, url) => {
    shell.openExternal(url)
  })

  // ============ App Info ============
  ipcMain.handle('appInfo:get', () => {
    try {
      const candidates = [
        join(__dirname, 'app-info.json'),
        join(__dirname, '../app-info.json'),
        join(process.cwd(), 'src', 'main', 'app-info.json')
      ]
      for (const p of candidates) {
        if (existsSync(p)) {
          return JSON.parse(readFileSync(p, 'utf-8'))
        }
      }
    } catch (e) {
      console.error('Error reading app-info.json:', e)
    }
    return {
      appName: 'zapret2 GUI',
      appVersion: '1.0.0',
      zapretCore: 'zapret2 v1.0.4',
      winDivert: 'v2.2.2-A'
    }
  })
}
