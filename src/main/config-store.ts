import { app } from 'electron'
import { join } from 'path'
import { existsSync, readFileSync, writeFileSync, mkdirSync, readdirSync } from 'fs'
import * as https from 'https'
import { appLogger } from './app-logger'

export interface DnsRule {
  id: string
  domain: string
  ip: string
  enabled: boolean
}

export interface StrategyProfile {
  id: string
  name: string
  wfTcpOut: string
  wfUdpOut: string
  wfTcpIn: string
  wfUdpIn: string
  filterTcp: string
  filterUdp: string
  filterL7: string
  hostlistDomains: string
  hostlistExcludeDomains: string
  luaDesync: string[]
  outRange: string
  inRange: string
  payload: string
  customArgs: string
  enabled: boolean
  isUserCustom?: boolean
}

export interface AppConfig {
  zapretPath: string
  autoStartWinws: boolean
  autoStartDns: boolean
  autoStartTgProxy: boolean
  minimizeToTray: boolean
  upstreamDns: string
  tgProxyPort: number
  tgProxySecret: string
  dnsRules: DnsRule[]
  activeStrategyId: string | null
  windowBounds: { width: number; height: number; x?: number; y?: number }
}

const defaultDnsRules: DnsRule[] = [
  {
    id: 'rule-sample-1',
    domain: '*.discord.gg',
    ip: '162.159.130.233',
    enabled: true
  },
  {
    id: 'rule-sample-2',
    domain: '*.notion.so',
    ip: '104.18.23.4',
    enabled: false
  }
]

const defaultAppConfig: AppConfig = {
  zapretPath: '',
  autoStartWinws: false,
  autoStartDns: false,
  autoStartTgProxy: false,
  minimizeToTray: true,
  upstreamDns: '8.8.8.8',
  tgProxyPort: 1443,
  tgProxySecret: '',
  dnsRules: defaultDnsRules,
  activeStrategyId: '1',
  windowBounds: { width: 1280, height: 800 }
}

export class ConfigStore {
  private baseDir: string
  private configPath: string
  private userStrategiesPath: string
  private userStrategiesDir: string
  private legacyStrategiesPath: string
  private reportsPath: string
  private configData: AppConfig
  private strategiesData: StrategyProfile[] = []
  private reportsData: Record<string, any> = {}

  constructor() {
    this.baseDir = process.cwd()
    try {
      if (app && app.getPath) {
        this.baseDir = app.getPath('userData')
      }
    } catch {}

    if (!existsSync(this.baseDir)) {
      mkdirSync(this.baseDir, { recursive: true })
    }

    this.userStrategiesDir = join(this.baseDir, 'strategies')
    if (!existsSync(this.userStrategiesDir)) {
      mkdirSync(this.userStrategiesDir, { recursive: true })
    }

    this.configPath = join(this.baseDir, 'config.json')
    this.userStrategiesPath = join(this.baseDir, 'user-strategies.json')
    this.legacyStrategiesPath = join(this.baseDir, 'strategies.json')
    this.reportsPath = join(this.baseDir, 'benchmark-reports.json')

    this.configData = this.loadConfig()
    this.reportsData = this.loadReports()
    this.reloadAllStrategies()
  }

  // ============ Config Management (config.json) ============
  private loadConfig(): AppConfig {
    try {
      if (existsSync(this.configPath)) {
        const raw = readFileSync(this.configPath, 'utf-8')
        const parsed = JSON.parse(raw)
        return { ...defaultAppConfig, ...parsed }
      }
    } catch (e: any) {
      appLogger.error('Ошибка загрузки config.json', e)
    }
    return { ...defaultAppConfig }
  }

  private saveConfig(): void {
    try {
      writeFileSync(this.configPath, JSON.stringify(this.configData, null, 2), 'utf-8')
    } catch (e: any) {
      appLogger.error('Ошибка сохранения config.json', e)
    }
  }

  get<K extends keyof AppConfig>(key: K, defaultValue?: AppConfig[K]): AppConfig[K] {
    const val = this.configData[key]
    return val !== undefined ? val : (defaultValue as AppConfig[K])
  }

  set<K extends keyof AppConfig>(key: K, value: AppConfig[K]): void {
    this.configData[key] = value
    this.saveConfig()
  }

  getAll(): AppConfig {
    return { ...this.configData }
  }

  // ============ Multi-File Strategy Storage ============
  private getBuiltInStrategiesDirs(): string[] {
    return [
      (process as any).resourcesPath ? join((process as any).resourcesPath, 'resources', 'strategies') : '',
      (process as any).resourcesPath ? join((process as any).resourcesPath, 'strategies') : '',
      join(process.cwd(), 'resources', 'strategies'),
      join(__dirname, '../../resources/strategies'),
      join(__dirname, '../resources/strategies')
    ].filter(Boolean)
  }

  private sanitizeStrategy(s: any): StrategyProfile | null {
    if (!s || typeof s !== 'object') return null
    if (typeof s.id !== 'string' || !s.id.trim()) return null
    if (typeof s.name !== 'string' || !s.name.trim()) return null

    return {
      id: String(s.id).trim(),
      name: String(s.name).trim(),
      wfTcpOut: typeof s.wfTcpOut === 'string' ? s.wfTcpOut.trim() : '',
      wfUdpOut: typeof s.wfUdpOut === 'string' ? s.wfUdpOut.trim() : '',
      wfTcpIn: typeof s.wfTcpIn === 'string' ? s.wfTcpIn.trim() : '',
      wfUdpIn: typeof s.wfUdpIn === 'string' ? s.wfUdpIn.trim() : '',
      filterTcp: typeof s.filterTcp === 'string' ? s.filterTcp.trim() : '',
      filterUdp: typeof s.filterUdp === 'string' ? s.filterUdp.trim() : '',
      filterL7: typeof s.filterL7 === 'string' ? s.filterL7.trim() : '',
      hostlistDomains: typeof s.hostlistDomains === 'string' ? s.hostlistDomains.trim() : '',
      hostlistExcludeDomains: typeof s.hostlistExcludeDomains === 'string' ? s.hostlistExcludeDomains.trim() : '',
      luaDesync: Array.isArray(s.luaDesync) ? s.luaDesync.filter((x: any) => typeof x === 'string' && x.trim()).map((x: string) => x.trim()) : [],
      outRange: typeof s.outRange === 'string' ? s.outRange.trim() : '',
      inRange: typeof s.inRange === 'string' ? s.inRange.trim() : '',
      payload: typeof s.payload === 'string' ? s.payload.trim() : '',
      customArgs: typeof s.customArgs === 'string' ? s.customArgs.trim() : '',
      enabled: typeof s.enabled === 'boolean' ? s.enabled : true,
      isUserCustom: Boolean(s.isUserCustom)
    }
  }

  private loadStrategiesFromDirectory(dirPath: string): StrategyProfile[] {
    const list: StrategyProfile[] = []
    if (!existsSync(dirPath)) return list

    try {
      const files = readdirSync(dirPath)
      for (const f of files) {
        if (f.endsWith('.json')) {
          const filePath = join(dirPath, f)
          try {
            const raw = readFileSync(filePath, 'utf-8')
            const parsed = JSON.parse(raw)
            if (Array.isArray(parsed)) {
              for (const item of parsed) {
                const valid = this.sanitizeStrategy(item)
                if (valid) list.push(valid)
              }
            } else if (parsed && parsed.id) {
              const valid = this.sanitizeStrategy(parsed)
              if (valid) list.push(valid)
            }
          } catch (err: any) {
            appLogger.warn(`Не удалось прочитать стратегии из файла ${filePath}: ${err.message}`)
          }
        }
      }
    } catch (e: any) {
      appLogger.error(`Ошибка сканирования директории ${dirPath}`, e)
    }

    return list
  }

  public reloadAllStrategies(): StrategyProfile[] {
    const loadedMap = new Map<string, StrategyProfile>()

    // 1. Scan built-in strategy directories
    for (const dir of this.getBuiltInStrategiesDirs()) {
      if (existsSync(dir)) {
        const strats = this.loadStrategiesFromDirectory(dir)
        for (const s of strats) {
          if (s.id) loadedMap.set(s.id, { ...s, isUserCustom: false })
        }
      }
    }

    // 1.1 Legacy single-file fallback (resources/strategies.json)
    if (loadedMap.size === 0) {
      const legacyPaths = [
        (process as any).resourcesPath ? join((process as any).resourcesPath, 'resources', 'strategies.json') : '',
        join(process.cwd(), 'resources', 'strategies.json'),
        join(__dirname, '../../resources/strategies.json')
      ].filter(Boolean)

      for (const p of legacyPaths) {
        if (existsSync(p)) {
          try {
            const parsed = JSON.parse(readFileSync(p, 'utf-8'))
            if (Array.isArray(parsed)) {
              for (const s of parsed) {
                if (s.id) loadedMap.set(s.id, { ...s, isUserCustom: false })
              }
            }
          } catch {}
        }
      }
    }

    // 2. Scan user strategies directory (%APPDATA%\zapret2-gui\strategies\*.json)
    if (existsSync(this.userStrategiesDir)) {
      const userStrats = this.loadStrategiesFromDirectory(this.userStrategiesDir)
      for (const s of userStrats) {
        if (s.id) loadedMap.set(s.id, s)
      }
    }

    // 3. Scan user-strategies.json
    if (existsSync(this.userStrategiesPath)) {
      try {
        const raw = readFileSync(this.userStrategiesPath, 'utf-8')
        const userList: StrategyProfile[] = JSON.parse(raw)
        if (Array.isArray(userList)) {
          for (const s of userList) {
            if (s.id) loadedMap.set(s.id, { ...s, isUserCustom: true })
          }
        }
      } catch (e: any) {
        appLogger.error('Ошибка загрузки user-strategies.json', e)
      }
    }

    // 4. Fallback legacy userData strategies.json
    if (existsSync(this.legacyStrategiesPath)) {
      try {
        const raw = readFileSync(this.legacyStrategiesPath, 'utf-8')
        const legList: StrategyProfile[] = JSON.parse(raw)
        if (Array.isArray(legList)) {
          for (const s of legList) {
            if (s.id && !loadedMap.has(s.id)) {
              loadedMap.set(s.id, { ...s, isUserCustom: true })
            }
          }
        }
      } catch {}
    }

    this.strategiesData = Array.from(loadedMap.values())
    appLogger.info(`Загружено стратегий: ${this.strategiesData.length}`)
    return this.strategiesData
  }

  getStrategies(): StrategyProfile[] {
    if (this.strategiesData.length === 0) {
      return this.reloadAllStrategies()
    }
    return [...this.strategiesData]
  }

  getStrategyById(id: string): StrategyProfile | null {
    return this.strategiesData.find(s => s.id === id) || null
  }

  saveStrategy(strategy: StrategyProfile): void {
    strategy.isUserCustom = true
    const idx = this.strategiesData.findIndex(s => s.id === strategy.id)
    if (idx !== -1) {
      this.strategiesData[idx] = strategy
    } else {
      this.strategiesData.push(strategy)
    }

    this.saveUserStrategies()
    appLogger.info(`Сохранена стратегия: ${strategy.name} (id: ${strategy.id})`)
  }

  deleteStrategy(id: string): void {
    const s = this.strategiesData.find(st => st.id === id)
    this.strategiesData = this.strategiesData.filter(st => st.id !== id)
    this.saveUserStrategies()
    appLogger.info(`Удалена стратегия: ${s?.name || id}`)
  }

  private saveUserStrategies(): void {
    const userCustomList = this.strategiesData.filter(s => s.isUserCustom)
    try {
      writeFileSync(this.userStrategiesPath, JSON.stringify(userCustomList, null, 2), 'utf-8')
    } catch (e: any) {
      appLogger.error('Ошибка сохранения user-strategies.json', e)
    }
  }

  // ============ Sync Strategies from GitHub Repository ============
  async syncStrategiesFromGitHub(): Promise<{ success: boolean; count: number; error?: string }> {
    appLogger.info('Запрос обновления стратегий из GitHub репозитория...')
    const url = 'https://raw.githubusercontent.com/Workezy/Zapret-2-GUI/main/resources/strategies/default.json'

    return new Promise((resolve) => {
      https.get(url, { headers: { 'User-Agent': 'Zapret-2-GUI-App' }, timeout: 10000 }, (res) => {
        if (res.statusCode !== 200) {
          appLogger.warn(`GitHub вернул статус ${res.statusCode} при попытке обновить стратегии`)
          resolve({ success: false, count: 0, error: `GitHub HTTP ${res.statusCode}` })
          return
        }

        let raw = ''
        res.on('data', chunk => raw += chunk)
        res.on('end', () => {
          try {
            const parsed = JSON.parse(raw)
            if (Array.isArray(parsed) && parsed.length > 0) {
              const sanitizedList: StrategyProfile[] = []
              for (const item of parsed) {
                const s = this.sanitizeStrategy(item)
                if (s) sanitizedList.push(s)
              }

              if (sanitizedList.length === 0) {
                resolve({ success: false, count: 0, error: 'В файле нет валидных стратегий' })
                return
              }

              const targetFile = join(this.userStrategiesDir, 'github-default.json')
              writeFileSync(targetFile, JSON.stringify(sanitizedList, null, 2), 'utf-8')
              
              // Also update dev/local resources if accessible
              const devPath = join(process.cwd(), 'resources', 'strategies', 'default.json')
              if (existsSync(join(process.cwd(), 'resources', 'strategies'))) {
                try { writeFileSync(devPath, JSON.stringify(sanitizedList, null, 2), 'utf-8') } catch {}
              }

              this.reloadAllStrategies()
              appLogger.system(`Стратегии успешно обновлены из GitHub (${sanitizedList.length} шт.)`)
              resolve({ success: true, count: sanitizedList.length })
            } else {
              resolve({ success: false, count: 0, error: 'Получен пустой список стратегий' })
            }
          } catch (err: any) {
            appLogger.error('Ошибка разбора JSON стратегий с GitHub', err)
            resolve({ success: false, count: 0, error: err.message })
          }
        })
      }).on('error', (err) => {
        appLogger.error('Ошибка сети при обновлении стратегий', err)
        resolve({ success: false, count: 0, error: err.message })
      })
    })
  }

  // ============ Benchmark Reports Storage ============
  private loadReports(): Record<string, any> {
    try {
      if (existsSync(this.reportsPath)) {
        const raw = readFileSync(this.reportsPath, 'utf-8')
        return JSON.parse(raw)
      }
    } catch (e: any) {
      appLogger.error('Ошибка загрузки benchmark-reports.json', e)
    }
    return {}
  }

  private saveReports(): void {
    try {
      writeFileSync(this.reportsPath, JSON.stringify(this.reportsData, null, 2), 'utf-8')
    } catch (e: any) {
      appLogger.error('Ошибка сохранения benchmark-reports.json', e)
    }
  }

  getBenchmarkReports(): Record<string, any> {
    return { ...this.reportsData }
  }

  saveBenchmarkReport(strategyId: string, report: any): void {
    this.reportsData[strategyId] = {
      working: report.working,
      internetBroken: report.internetBroken,
      avgLatencyMs: report.avgLatencyMs,
      results: report.results,
      testedAt: Date.now()
    }
    this.saveReports()
  }

  // ============ DNS Rules ============
  getDnsRules(): DnsRule[] {
    return this.configData.dnsRules || []
  }

  addDnsRule(rule: DnsRule): void {
    const rules = this.getDnsRules()
    rules.push(rule)
    this.set('dnsRules', rules)
  }

  updateDnsRule(id: string, updates: Partial<DnsRule>): void {
    const rules = this.getDnsRules()
    const idx = rules.findIndex(r => r.id === id)
    if (idx !== -1) {
      rules[idx] = { ...rules[idx], ...updates }
      this.set('dnsRules', rules)
    }
  }

  deleteDnsRule(id: string): void {
    const rules = this.getDnsRules().filter(r => r.id !== id)
    this.set('dnsRules', rules)
  }
}
