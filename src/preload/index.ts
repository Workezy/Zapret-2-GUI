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
    status: () => ipcRenderer.invoke('winws:status'),
    logs: () => ipcRenderer.invoke('winws:logs'),
    clearLogs: () => ipcRenderer.invoke('winws:clearLogs'),
    buildCommand: (strategy?: any) => ipcRenderer.invoke('winws:buildCommand', strategy),
    onLog: (callback: (msg: string) => void) => {
      ipcRenderer.on('winws:log', (_event, msg) => callback(msg))
    },
    onStatusChange: (callback: (status: any) => void) => {
      ipcRenderer.on('winws:statusChange', (_event, status) => callback(status))
    },
    onError: (callback: (msg: string) => void) => {
      ipcRenderer.on('winws:error', (_event, msg) => callback(msg))
    }
  },

  // DNS Proxy
  dns: {
    start: () => ipcRenderer.invoke('dns:start'),
    stop: () => ipcRenderer.invoke('dns:stop'),
    status: () => ipcRenderer.invoke('dns:status'),
    stats: () => ipcRenderer.invoke('dns:stats'),
    logs: () => ipcRenderer.invoke('dns:logs'),
    clearStats: () => ipcRenderer.invoke('dns:clearStats'),
    onLog: (callback: (msg: string) => void) => {
      ipcRenderer.on('dns:log', (_event, msg) => callback(msg))
    },
    onStatusChange: (callback: (status: any) => void) => {
      ipcRenderer.on('dns:statusChange', (_event, status) => callback(status))
    },
    onStats: (callback: (stats: any) => void) => {
      ipcRenderer.on('dns:stats', (_event, stats) => callback(stats))
    }
  },

  // DNS Rules
  dnsRules: {
    getAll: () => ipcRenderer.invoke('dnsRules:getAll'),
    add: (rule: any) => ipcRenderer.invoke('dnsRules:add', rule),
    update: (id: string, updates: any) => ipcRenderer.invoke('dnsRules:update', id, updates),
    delete: (id: string) => ipcRenderer.invoke('dnsRules:delete', id)
  },

  // DNS Checker
  dnsChecker: {
    checkDomain: (domain: string, expectedIp: string) => ipcRenderer.invoke('dnsChecker:checkDomain', domain, expectedIp),
    checkAll: () => ipcRenderer.invoke('dnsChecker:checkAll'),
    onResult: (callback: (result: any) => void) => {
      ipcRenderer.on('dnsChecker:result', (_event, result) => callback(result))
    }
  },

  // Strategy Tester (Auto-benchmark)
  strategyTester: {
    testAll: (strategyIds?: string[]) => ipcRenderer.invoke('strategyTester:testAll', strategyIds),
    getReports: () => ipcRenderer.invoke('strategyTester:getReports'),
    onStart: (callback: (data: any) => void) => {
      ipcRenderer.on('strategyTester:start', (_event, data) => callback(data))
    },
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
    add: (strategy: any) => ipcRenderer.invoke('strategies:add', strategy),
    update: (id: string, updates: any) => ipcRenderer.invoke('strategies:update', id, updates),
    delete: (id: string) => ipcRenderer.invoke('strategies:delete', id),
    setActive: (id: string | null) => ipcRenderer.invoke('strategies:setActive', id),
    getActive: () => ipcRenderer.invoke('strategies:getActive')
  },

  // Config
  config: {
    get: (key: string) => ipcRenderer.invoke('config:get', key),
    set: (key: string, value: any) => ipcRenderer.invoke('config:set', key, value),
    getAll: () => ipcRenderer.invoke('config:getAll')
  },

  // System
  system: {
    selectDirectory: () => ipcRenderer.invoke('system:selectDirectory'),
    openExternal: (url: string) => ipcRenderer.invoke('system:openExternal', url)
  },

  // App Info
  appInfo: {
    get: () => ipcRenderer.invoke('appInfo:get')
  }
}

contextBridge.exposeInMainWorld('api', api)

export type API = typeof api
