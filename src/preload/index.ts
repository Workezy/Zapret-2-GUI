import { contextBridge, ipcRenderer } from 'electron'

const api = {
  // Window controls
  window: {
    minimize: () => ipcRenderer.invoke('window:minimize'),
    maximize: () => ipcRenderer.invoke('window:maximize'),
    close: () => ipcRenderer.invoke('window:close'),
    isMaximized: () => ipcRenderer.invoke('window:isMaximized')
  },

  // WinWS Manager
  winws: {
    start: (strategy?: any) => ipcRenderer.invoke('winws:start', strategy),
    stop: () => ipcRenderer.invoke('winws:stop'),
    getStatus: () => ipcRenderer.invoke('winws:getStatus'),
    getLogs: () => ipcRenderer.invoke('winws:getLogs'),
    clearLogs: () => ipcRenderer.invoke('winws:clearLogs'),
    buildCommand: (strategy?: any) => ipcRenderer.invoke('winws:buildCommand', strategy),
    onLog: (callback: (msg: string) => void) => {
      ipcRenderer.on('winws:log', (_event, msg) => callback(msg))
    },
    onStatusChange: (callback: (status: any) => void) => {
      ipcRenderer.on('winws:statusChange', (_event, status) => callback(status))
    }
  },

  // DNS Proxy
  dns: {
    start: () => ipcRenderer.invoke('dns:start'),
    stop: () => ipcRenderer.invoke('dns:stop'),
    getStatus: () => ipcRenderer.invoke('dns:getStatus'),
    getRules: () => ipcRenderer.invoke('dns:getRules'),
    addRule: (rule: any) => ipcRenderer.invoke('dns:addRule', rule),
    removeRule: (domain: string) => ipcRenderer.invoke('dns:removeRule', domain),
    clearRules: () => ipcRenderer.invoke('dns:clearRules'),
    onStatusChange: (callback: (status: any) => void) => {
      ipcRenderer.on('dns:statusChange', (_event, status) => callback(status))
    },
    onQuery: (callback: (query: any) => void) => {
      ipcRenderer.on('dns:query', (_event, query) => callback(query))
    }
  },

  // TG Proxy (Flowseal)
  tgProxy: {
    start: () => ipcRenderer.invoke('tgProxy:start'),
    stop: () => ipcRenderer.invoke('tgProxy:stop'),
    getStatus: () => ipcRenderer.invoke('tgProxy:getStatus'),
    getLink: () => ipcRenderer.invoke('tgProxy:getLink'),
    getLogs: () => ipcRenderer.invoke('tgProxy:getLogs'),
    clearLogs: () => ipcRenderer.invoke('tgProxy:clearLogs'),
    setPort: (port: number) => ipcRenderer.invoke('tgProxy:setPort', port),
    regenerateSecret: () => ipcRenderer.invoke('tgProxy:regenerateSecret'),
    onStatusChange: (callback: (status: any) => void) => {
      ipcRenderer.on('tgProxy:statusChange', (_event, status) => callback(status))
    },
    onLog: (callback: (msg: string) => void) => {
      ipcRenderer.on('tgProxy:log', (_event, msg) => callback(msg))
    }
  },

  // DNS Checker
  dnsChecker: {
    checkDomain: (domain: string, expectedIp?: string, customDns?: string) =>
      ipcRenderer.invoke('dnsChecker:check', domain, expectedIp, customDns),
    checkAll: () => ipcRenderer.invoke('dnsChecker:checkAll'),
    checkPresets: (customDns?: string) => ipcRenderer.invoke('dnsChecker:checkPresets', customDns)
  },

  // Strategy Tester (Auto-benchmark)
  strategyTester: {
    testAll: (strategyIds?: string[]) => ipcRenderer.invoke('strategyTester:testAll', strategyIds),
    stop: () => ipcRenderer.invoke('strategyTester:stop'),
    getReports: () => ipcRenderer.invoke('strategyTester:getReports'),
    onProgress: (callback: (data: any) => void) => {
      ipcRenderer.on('strategyTester:progress', (_event, data) => callback(data))
    },
    onStrategyTested: (callback: (report: any) => void) => {
      ipcRenderer.on('strategyTester:strategyTested', (_event, report) => callback(report))
    },
    onCompleted: (callback: (reports: any) => void) => {
      ipcRenderer.on('strategyTester:completed', (_event, reports) => callback(reports))
    }
  },

  // Strategies
  strategies: {
    getAll: () => ipcRenderer.invoke('strategies:getAll'),
    getById: (id: string) => ipcRenderer.invoke('strategies:getById', id),
    save: (strategy: any) => ipcRenderer.invoke('strategies:save', strategy),
    delete: (id: string) => ipcRenderer.invoke('strategies:delete', id),
    syncGitHub: () => ipcRenderer.invoke('strategies:syncGitHub'),
    setActive: (id: string | null) => ipcRenderer.invoke('strategies:setActive', id),
    getActive: () => ipcRenderer.invoke('strategies:getActive')
  },

  // Config
  config: {
    get: (key: string, defaultValue?: any) => ipcRenderer.invoke('config:get', key, defaultValue),
    set: (key: string, value: any) => ipcRenderer.invoke('config:set', key, value),
    getAll: () => ipcRenderer.invoke('config:getAll')
  },

  // Autostart (Task Scheduler)
  autostart: {
    get: () => ipcRenderer.invoke('autostart:get'),
    set: (enabled: boolean) => ipcRenderer.invoke('autostart:set', enabled)
  },

  // Internal App Logger
  appLogger: {
    getLogs: () => ipcRenderer.invoke('appLogger:getLogs'),
    clearLogs: () => ipcRenderer.invoke('appLogger:clearLogs'),
    openLogFile: () => ipcRenderer.invoke('appLogger:openLogFile'),
    onLog: (callback: (log: string) => void) => {
      ipcRenderer.on('app:log', (_event, log) => callback(log))
    }
  },

  // System
  system: {
    selectDirectory: () => ipcRenderer.invoke('system:selectDirectory'),
    openExternal: (url: string) => ipcRenderer.invoke('system:openExternal', url),
    openStrategiesFolder: () => ipcRenderer.invoke('system:openStrategiesFolder')
  },

  // Updater
  updater: {
    check: () => ipcRenderer.invoke('updater:check')
  },

  // App Info
  appInfo: {
    get: () => ipcRenderer.invoke('appInfo:get')
  }
}

contextBridge.exposeInMainWorld('api', api)

export type API = typeof api
