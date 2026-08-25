import { app } from 'electron'
import { join } from 'path'
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'fs'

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
}

export interface AppConfig {
  zapretPath: string
  autoStartWinws: boolean
  autoStartDns: boolean
  minimizeToTray: boolean
  upstreamDns: string
  dnsRules: DnsRule[]
  activeStrategyId: string | null
  windowBounds: { width: number; height: number; x?: number; y?: number }
}

const defaultStrategies: StrategyProfile[] = [
  // =================== FLOWSEAL PRESETS ===================
  {
    id: 'strat-flowseal-main',
    name: 'Flowseal Original — FAKE TLS + Multidisorder (По умолчанию)',
    wfTcpOut: '80,443,2053,2083,2087,2096,8443',
    wfUdpOut: '443,19294-19344,50000-65535',
    wfTcpIn: '',
    wfUdpIn: '',
    filterTcp: '80,443,2053,2083,2087,2096,8443',
    filterUdp: '',
    filterL7: 'http,tls',
    hostlistDomains: '',
    hostlistExcludeDomains: '',
    payload: 'tls_client_hello',
    outRange: '-s34228',
    inRange: 'x',
    luaDesync: [
      'fake:blob=fake_default_tls:tcp_seq=-10000:repeats=11:tls_mod=rnd,dupsid,sni=www.google.com',
      'multidisorder:pos=1,midsld'
    ],
    customArgs: '--new --filter-udp=443 --filter-l7=quic --payload=quic_initial --lua-desync=fake:blob=fake_default_quic:repeats=11 --new --filter-udp=19294-19344,50000-65535 --filter-l7=discord,stun --payload=all --lua-desync=fake:blob=fake_default_discord:repeats=6',
    enabled: true
  },
  {
    id: 'strat-flowseal-drop-quic',
    name: 'Flowseal — DROP QUIC (Мгновенный старт YouTube 4K)',
    wfTcpOut: '80,443,2053,2083,2087,2096,8443',
    wfUdpOut: '19294-19344,50000-65535',
    wfTcpIn: '',
    wfUdpIn: '',
    filterTcp: '80,443,2053,2083,2087,2096,8443',
    filterUdp: '',
    filterL7: 'http,tls',
    hostlistDomains: '',
    hostlistExcludeDomains: '',
    payload: 'tls_client_hello',
    outRange: '-s34228',
    inRange: 'x',
    luaDesync: [
      'fake:blob=fake_default_tls:tcp_seq=-10000:repeats=11:tls_mod=rnd,dupsid,sni=www.google.com',
      'multidisorder:pos=1,midsld'
    ],
    customArgs: '--new --filter-udp=19294-19344,50000-65535 --filter-l7=discord,stun --payload=all --lua-desync=fake:blob=fake_default_discord:repeats=6',
    enabled: true
  },
  {
    id: 'strat-flowseal-alt1',
    name: 'Flowseal — ALT 1 (Multisplit + Midsld)',
    wfTcpOut: '80,443,2053,2083,2087,2096,8443',
    wfUdpOut: '443,19294-19344,50000-65535',
    wfTcpIn: '',
    wfUdpIn: '',
    filterTcp: '80,443,2053,2083,2087,2096,8443',
    filterUdp: '',
    filterL7: 'http,tls',
    hostlistDomains: '',
    hostlistExcludeDomains: '',
    payload: 'tls_client_hello',
    outRange: '-s34228',
    inRange: 'x',
    luaDesync: [
      'multisplit:pos=1,midsld:strategy=1'
    ],
    customArgs: '--new --filter-udp=443 --filter-l7=quic --payload=quic_initial --lua-desync=fake:blob=fake_default_quic:repeats=6 --new --filter-udp=19294-19344,50000-65535 --filter-l7=discord,stun --payload=all --lua-desync=fake:blob=fake_default_discord:repeats=6',
    enabled: true
  },
  {
    id: 'strat-flowseal-alt2',
    name: 'Flowseal — ALT 2 (Multidisorder Pos=2)',
    wfTcpOut: '80,443,2053,2083,2087,2096,8443',
    wfUdpOut: '443,19294-19344,50000-65535',
    wfTcpIn: '',
    wfUdpIn: '',
    filterTcp: '80,443,2053,2083,2087,2096,8443',
    filterUdp: '',
    filterL7: 'http,tls',
    hostlistDomains: '',
    hostlistExcludeDomains: '',
    payload: 'tls_client_hello',
    outRange: '-s34228',
    inRange: 'x',
    luaDesync: [
      'multidisorder:pos=2,midsld:strategy=1'
    ],
    customArgs: '--new --filter-udp=443 --filter-l7=quic --payload=quic_initial --lua-desync=fake:blob=fake_default_quic:repeats=6 --new --filter-udp=19294-19344,50000-65535 --filter-l7=discord,stun --payload=all --lua-desync=fake:blob=fake_default_discord:repeats=6',
    enabled: true
  },
  {
    id: 'strat-flowseal-simple-fake',
    name: 'Flowseal — Fake TLS + BadSeq (Без multidisorder)',
    wfTcpOut: '80,443,2053,2083,2087,2096,8443',
    wfUdpOut: '443,19294-19344,50000-65535',
    wfTcpIn: '',
    wfUdpIn: '',
    filterTcp: '80,443,2053,2083,2087,2096,8443',
    filterUdp: '',
    filterL7: 'http,tls',
    hostlistDomains: '',
    hostlistExcludeDomains: '',
    payload: 'tls_client_hello',
    outRange: '-s34228',
    inRange: 'x',
    luaDesync: [
      'fake:blob=fake_default_tls:tcp_seq=-10000:repeats=11:tls_mod=rnd,dupsid,sni=www.google.com'
    ],
    customArgs: '--new --filter-udp=443 --filter-l7=quic --payload=quic_initial --lua-desync=fake:blob=fake_default_quic:repeats=6 --new --filter-udp=19294-19344,50000-65535 --filter-l7=discord,stun --payload=all --lua-desync=fake:blob=fake_default_discord:repeats=6',
    enabled: true
  },

  // =================== 10 ADVANCED CUSTOM PRESETS ===================
  {
    id: 'strat-custom-seqovl',
    name: 'Custom 1: Anti-Reassembly (Seq Overlap + Midsld)',
    wfTcpOut: '80,443,2053,2083,2087,2096,8443',
    wfUdpOut: '443,19294-19344,50000-65535',
    wfTcpIn: '',
    wfUdpIn: '',
    filterTcp: '80,443,2053,2083,2087,2096,8443',
    filterUdp: '',
    filterL7: 'http,tls',
    hostlistDomains: '',
    hostlistExcludeDomains: '',
    payload: 'tls_client_hello',
    outRange: '-s34228',
    inRange: 'x',
    luaDesync: [
      'multisplit:pos=1,sniext,midsld:seqovl=2',
      'multidisorder:pos=2'
    ],
    customArgs: '--new --filter-udp=443 --filter-l7=quic --payload=quic_initial --lua-desync=fake:blob=fake_default_quic:repeats=11 --new --filter-udp=19294-19344,50000-65535 --filter-l7=discord,stun --payload=all --lua-desync=fake:blob=fake_default_discord:repeats=6',
    enabled: true
  },
  {
    id: 'strat-custom-gosuslugi',
    name: 'Custom 2: White-SNI Masquerade (Подмена на gosuslugi.ru)',
    wfTcpOut: '80,443,2053,2083,2087,2096,8443',
    wfUdpOut: '443,19294-19344,50000-65535',
    wfTcpIn: '',
    wfUdpIn: '',
    filterTcp: '80,443,2053,2083,2087,2096,8443',
    filterUdp: '',
    filterL7: 'http,tls',
    hostlistDomains: '',
    hostlistExcludeDomains: '',
    payload: 'tls_client_hello',
    outRange: '-s34228',
    inRange: 'x',
    luaDesync: [
      'fake:blob=fake_default_tls:tcp_seq=-10000:repeats=8:tls_mod=rnd,dupsid,sni=gosuslugi.ru',
      'multidisorder:pos=1,midsld'
    ],
    customArgs: '--new --filter-udp=443 --filter-l7=quic --payload=quic_initial --lua-desync=fake:blob=fake_default_quic:repeats=11 --new --filter-udp=19294-19344,50000-65535 --filter-l7=discord,stun --payload=all --lua-desync=fake:blob=fake_default_discord:repeats=6',
    enabled: true
  },
  {
    id: 'strat-custom-triple-split',
    name: 'Custom 3: Triple-Pos Disorder (1 + sniext + midsld)',
    wfTcpOut: '80,443,2053,2083,2087,2096,8443',
    wfUdpOut: '443,19294-19344,50000-65535',
    wfTcpIn: '',
    wfUdpIn: '',
    filterTcp: '80,443,2053,2083,2087,2096,8443',
    filterUdp: '',
    filterL7: 'http,tls',
    hostlistDomains: '',
    hostlistExcludeDomains: '',
    payload: 'tls_client_hello',
    outRange: '-s34228',
    inRange: 'x',
    luaDesync: [
      'multidisorder:pos=1,sniext,midsld:strategy=2'
    ],
    customArgs: '--new --filter-udp=443 --filter-l7=quic --payload=quic_initial --lua-desync=fake:blob=fake_default_quic:repeats=11 --new --filter-udp=19294-19344,50000-65535 --filter-l7=discord,stun --payload=all --lua-desync=fake:blob=fake_default_discord:repeats=6',
    enabled: true
  },
  {
    id: 'strat-custom-md5',
    name: 'Custom 4: TCP MD5 Signature Desync (Десинхронизация через MD5)',
    wfTcpOut: '80,443,2053,2083,2087,2096,8443',
    wfUdpOut: '443,19294-19344,50000-65535',
    wfTcpIn: '',
    wfUdpIn: '',
    filterTcp: '80,443,2053,2083,2087,2096,8443',
    filterUdp: '',
    filterL7: 'http,tls',
    hostlistDomains: '',
    hostlistExcludeDomains: '',
    payload: 'tls_client_hello',
    outRange: '-s34228',
    inRange: 'x',
    luaDesync: [
      'fake:blob=fake_default_tls:tcp_md5:tcp_seq=-10000:repeats=6:tls_mod=rnd,rndsni',
      'multisplit:pos=1,midsld'
    ],
    customArgs: '--new --filter-udp=443 --filter-l7=quic --payload=quic_initial --lua-desync=fake:blob=fake_default_quic:repeats=11 --new --filter-udp=19294-19344,50000-65535 --filter-l7=discord,stun --payload=all --lua-desync=fake:blob=fake_default_discord:repeats=6',
    enabled: true
  },
  {
    id: 'strat-custom-turbo-yt',
    name: 'Custom 5: Turbo YouTube Streamer (Fast-Cutoff n4 + No QUIC)',
    wfTcpOut: '80,443,2053,2083,2087,2096,8443',
    wfUdpOut: '19294-19344,50000-65535',
    wfTcpIn: '',
    wfUdpIn: '',
    filterTcp: '80,443,2053,2083,2087,2096,8443',
    filterUdp: '',
    filterL7: 'http,tls',
    hostlistDomains: '',
    hostlistExcludeDomains: '',
    payload: 'tls_client_hello',
    outRange: '-n4',
    inRange: 'x',
    luaDesync: [
      'fake:blob=fake_default_tls:tcp_seq=-10000:repeats=11:tls_mod=rnd,dupsid,sni=www.google.com',
      'multidisorder:pos=1,midsld'
    ],
    customArgs: '--new --filter-udp=19294-19344,50000-65535 --filter-l7=discord,stun --payload=all --lua-desync=fake:blob=fake_default_discord:repeats=6',
    enabled: true
  },
  {
    id: 'strat-custom-discord-priority',
    name: 'Custom 6: Discord Ultra-Voice (12x STUN Repeats + RTC Boost)',
    wfTcpOut: '80,443,2053,2083,2087,2096,8443',
    wfUdpOut: '443,19294-19344,50000-65535',
    wfTcpIn: '',
    wfUdpIn: '',
    filterTcp: '80,443,2053,2083,2087,2096,8443',
    filterUdp: '',
    filterL7: 'tls',
    hostlistDomains: '',
    hostlistExcludeDomains: '',
    payload: 'tls_client_hello',
    outRange: '-s34228',
    inRange: 'x',
    luaDesync: [
      'fake:blob=fake_default_tls:tcp_seq=-10000:repeats=11:tls_mod=rnd,dupsid,sni=www.google.com',
      'multidisorder:pos=1,midsld'
    ],
    customArgs: '--new --filter-udp=19294-19344,50000-65535 --filter-l7=discord,stun --payload=all --lua-desync=fake:blob=fake_default_discord:repeats=12',
    enabled: true
  },
  {
    id: 'strat-custom-web-hostcase',
    name: 'Custom 7: Universal HTTP/HTTPS (HostCase + TLS Split)',
    wfTcpOut: '80,443,2053,2083,2087,2096,8443',
    wfUdpOut: '443,19294-19344,50000-65535',
    wfTcpIn: '',
    wfUdpIn: '',
    filterTcp: '80,443,2053,2083,2087,2096,8443',
    filterUdp: '',
    filterL7: 'http,tls',
    hostlistDomains: '',
    hostlistExcludeDomains: '',
    payload: 'http_req,tls_client_hello',
    outRange: '-s34228',
    inRange: 'x',
    luaDesync: [
      'http_hostcase',
      'fake:blob=fake_default_tls:tcp_seq=-10000:repeats=6:tls_mod=rnd,dupsid,sni=www.google.com',
      'multisplit:pos=1,midsld'
    ],
    customArgs: '--new --filter-udp=443 --filter-l7=quic --payload=quic_initial --lua-desync=fake:blob=fake_default_quic:repeats=11 --new --filter-udp=19294-19344,50000-65535 --filter-l7=discord,stun --payload=all --lua-desync=fake:blob=fake_default_discord:repeats=6',
    enabled: true
  },
  {
    id: 'strat-custom-16-burst',
    name: 'Custom 8: Aggressive 16-Burst (Интенсивная десинхронизация)',
    wfTcpOut: '80,443,2053,2083,2087,2096,8443',
    wfUdpOut: '443,19294-19344,50000-65535',
    wfTcpIn: '',
    wfUdpIn: '',
    filterTcp: '80,443,2053,2083,2087,2096,8443',
    filterUdp: '',
    filterL7: 'http,tls',
    hostlistDomains: '',
    hostlistExcludeDomains: '',
    payload: 'tls_client_hello',
    outRange: '-s34228',
    inRange: 'x',
    luaDesync: [
      'fake:blob=fake_default_tls:tcp_seq=-10000:repeats=16:tls_mod=rnd,dupsid,sni=www.google.com',
      'multidisorder:pos=1,midsld'
    ],
    customArgs: '--new --filter-udp=443 --filter-l7=quic --payload=quic_initial --lua-desync=fake:blob=fake_default_quic:repeats=16 --new --filter-udp=19294-19344,50000-65535 --filter-l7=discord,stun --payload=all --lua-desync=fake:blob=fake_default_discord:repeats=12',
    enabled: true
  },
  {
    id: 'strat-custom-padencap',
    name: 'Custom 9: PadEncap TLS Length Obfuscation (Модификация длины записей)',
    wfTcpOut: '80,443,2053,2083,2087,2096,8443',
    wfUdpOut: '443,19294-19344,50000-65535',
    wfTcpIn: '',
    wfUdpIn: '',
    filterTcp: '80,443,2053,2083,2087,2096,8443',
    filterUdp: '',
    filterL7: 'http,tls',
    hostlistDomains: '',
    hostlistExcludeDomains: '',
    payload: 'tls_client_hello',
    outRange: '-s34228',
    inRange: 'x',
    luaDesync: [
      'fake:blob=fake_default_tls:tcp_seq=-10000:repeats=8:tls_mod=rnd,dupsid,padencap',
      'multisplit:pos=2,midsld'
    ],
    customArgs: '--new --filter-udp=443 --filter-l7=quic --payload=quic_initial --lua-desync=fake:blob=fake_default_quic:repeats=11 --new --filter-udp=19294-19344,50000-65535 --filter-l7=discord,stun --payload=all --lua-desync=fake:blob=fake_default_discord:repeats=6',
    enabled: true
  },
  {
    id: 'strat-custom-stealth-split',
    name: 'Custom 10: Stealth Pure Split (100% чистый сплит без фейков)',
    wfTcpOut: '80,443,2053,2083,2087,2096,8443',
    wfUdpOut: '443,19294-19344,50000-65535',
    wfTcpIn: '',
    wfUdpIn: '',
    filterTcp: '80,443,2053,2083,2087,2096,8443',
    filterUdp: '',
    filterL7: 'http,tls',
    hostlistDomains: '',
    hostlistExcludeDomains: '',
    payload: 'tls_client_hello',
    outRange: '-s34228',
    inRange: 'x',
    luaDesync: [
      'multisplit:pos=2'
    ],
    customArgs: '--new --filter-udp=443 --filter-l7=quic --payload=quic_initial --lua-desync=fake:blob=fake_default_quic:repeats=11 --new --filter-udp=19294-19344,50000-65535 --filter-l7=discord,stun --payload=all --lua-desync=fake:blob=fake_default_discord:repeats=6',
    enabled: true
  }
]

const defaultDnsRules: DnsRule[] = [
  {
    id: 'rule-sample-1',
    domain: 'rutracker.org',
    ip: '104.21.32.39',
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
  minimizeToTray: true,
  upstreamDns: '8.8.8.8',
  dnsRules: defaultDnsRules,
  activeStrategyId: 'strat-flowseal-main',
  windowBounds: { width: 1280, height: 800 }
}

export class ConfigStore {
  private configPath: string
  private strategiesPath: string
  private reportsPath: string
  private configData: AppConfig
  private strategiesData: StrategyProfile[]
  private reportsData: Record<string, any>

  constructor() {
    let baseDir = process.cwd()
    try {
      if (app && app.getPath) {
        baseDir = app.getPath('userData')
      }
    } catch {}

    if (!existsSync(baseDir)) {
      mkdirSync(baseDir, { recursive: true })
    }

    this.configPath = join(baseDir, 'config.json')
    this.strategiesPath = join(baseDir, 'strategies.json')
    this.reportsPath = join(baseDir, 'benchmark-reports.json')

    this.configData = this.loadConfig()
    this.strategiesData = this.loadStrategies()
    this.reportsData = this.loadReports()
  }

  // ============ Config Management ============
  private loadConfig(): AppConfig {
    try {
      if (existsSync(this.configPath)) {
        const raw = readFileSync(this.configPath, 'utf-8')
        const parsed = JSON.parse(raw)
        return { ...defaultAppConfig, ...parsed }
      }
    } catch (e) {
      console.error('Error loading config.json:', e)
    }
    return { ...defaultAppConfig }
  }

  private saveConfig(): void {
    try {
      writeFileSync(this.configPath, JSON.stringify(this.configData, null, 2), 'utf-8')
    } catch (e) {
      console.error('Error saving config.json:', e)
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

  // ============ Strategy Storage (strategies.json) ============
  private loadStrategies(): StrategyProfile[] {
    try {
      if (existsSync(this.strategiesPath)) {
        const raw = readFileSync(this.strategiesPath, 'utf-8')
        const loaded: StrategyProfile[] = JSON.parse(raw)
        
        // Ensure default strategies exist with latest refined parameters
        const custom = (loaded || []).filter(s => !defaultStrategies.some(ds => ds.id === s.id))
        const merged = [...defaultStrategies, ...custom]
        return merged
      }
    } catch (e) {
      console.error('Error loading strategies.json:', e)
    }
    
    // First time init: write default strategies
    this.saveStrategiesDirect(defaultStrategies)
    return [...defaultStrategies]
  }

  private saveStrategiesDirect(list: StrategyProfile[]): void {
    try {
      writeFileSync(this.strategiesPath, JSON.stringify(list, null, 2), 'utf-8')
    } catch (e) {
      console.error('Error saving strategies.json:', e)
    }
  }

  private saveStrategies(): void {
    this.saveStrategiesDirect(this.strategiesData)
  }

  getStrategies(): StrategyProfile[] {
    return [...this.strategiesData]
  }

  addStrategy(strategy: StrategyProfile): void {
    this.strategiesData.push(strategy)
    this.saveStrategies()
  }

  updateStrategy(id: string, updates: Partial<StrategyProfile>): void {
    const idx = this.strategiesData.findIndex(s => s.id === id)
    if (idx !== -1) {
      this.strategiesData[idx] = { ...this.strategiesData[idx], ...updates }
      this.saveStrategies()
    }
  }

  deleteStrategy(id: string): void {
    this.strategiesData = this.strategiesData.filter(s => s.id !== id)
    this.saveStrategies()
  }

  // ============ Benchmark Reports Storage (benchmark-reports.json) ============
  private loadReports(): Record<string, any> {
    try {
      if (existsSync(this.reportsPath)) {
        const raw = readFileSync(this.reportsPath, 'utf-8')
        return JSON.parse(raw)
      }
    } catch (e) {
      console.error('Error loading benchmark-reports.json:', e)
    }
    return {}
  }

  private saveReports(): void {
    try {
      writeFileSync(this.reportsPath, JSON.stringify(this.reportsData, null, 2), 'utf-8')
    } catch (e) {
      console.error('Error saving benchmark-reports.json:', e)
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
