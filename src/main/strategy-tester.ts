import * as https from 'https'
import * as http from 'http'
import * as net from 'net'
import { EventEmitter } from 'events'
import { WinwsManager } from './winws-manager'
import { ConfigStore, StrategyProfile } from './config-store'

export interface TargetTestResult {
  key: string
  url: string
  label: string
  group: 'Discord' | 'YouTube' | 'Google' | 'Cloudflare' | 'DNS'
  success: boolean
  statusCode: number | null
  latencyMs: number | null
  error: string | null
}

export interface StrategyTestReport {
  strategyId: string
  strategyName: string
  working: boolean
  internetBroken: boolean
  avgLatencyMs: number | null
  results: TargetTestResult[]
  score: number
  testedAt?: number
}

export interface TargetDef {
  key: string
  url: string
  label: string
  group: 'Discord' | 'YouTube' | 'Google' | 'Cloudflare' | 'DNS'
  isPingOnly?: boolean
}

// Exact targets 
export const TARGETS: TargetDef[] = [
  // Discord
  { key: 'DiscordMain', url: 'https://discord.com', label: 'Discord Web', group: 'Discord' },
  { key: 'DiscordGateway', url: 'https://gateway.discord.gg', label: 'Discord Gateway', group: 'Discord' },
  { key: 'DiscordCDN', url: 'https://cdn.discordapp.com', label: 'Discord CDN', group: 'Discord' },
  { key: 'DiscordUpdates', url: 'https://updates.discord.com', label: 'Discord Updates', group: 'Discord' },

  // YouTube
  { key: 'YouTubeWeb', url: 'https://www.youtube.com', label: 'YouTube Web', group: 'YouTube' },
  { key: 'YouTubeShort', url: 'https://youtu.be', label: 'YouTube Short', group: 'YouTube' },
  { key: 'YouTubeImage', url: 'https://i.ytimg.com', label: 'YouTube Image', group: 'YouTube' },
  { key: 'YouTubeVideoRedirect', url: 'https://redirector.googlevideo.com', label: 'YouTube Video Redirect', group: 'YouTube' },

  // Google
  { key: 'GoogleMain', url: 'https://www.google.com', label: 'Google Web', group: 'Google' },
  { key: 'GoogleGstatic', url: 'https://www.gstatic.com', label: 'Google Gstatic', group: 'Google' },

  // Cloudflare
  { key: 'CloudflareWeb', url: 'https://www.cloudflare.com', label: 'Cloudflare Web', group: 'Cloudflare' },
  { key: 'CloudflareCDN', url: 'https://cdnjs.cloudflare.com', label: 'Cloudflare CDN', group: 'Cloudflare' },

  // Public DNS (PING-only)
  { key: 'CloudflareDNS1111', url: '1.1.1.1', label: 'Cloudflare DNS (1.1.1.1)', group: 'DNS', isPingOnly: true },
  { key: 'GoogleDNS8888', url: '8.8.8.8', label: 'Google DNS (8.8.8.8)', group: 'DNS', isPingOnly: true }
]

// Baseline internet check
const BASELINE_TARGET = { url: 'https://ya.ru', label: 'Базовый интернет (ya.ru)' }

export class StrategyTester extends EventEmitter {
  private winwsManager: WinwsManager
  private configStore: ConfigStore
  private isTesting = false
  private isCancelled = false

  constructor(winwsManager: WinwsManager, configStore: ConfigStore) {
    super()
    this.winwsManager = winwsManager
    this.configStore = configStore
  }

  async testAllStrategies(strategyIds?: string[]): Promise<StrategyTestReport[]> {
    if (this.isTesting) {
      throw new Error('Тестирование уже выполняется')
    }

    this.isTesting = true
    this.isCancelled = false
    let strategies = this.configStore.getStrategies().filter(s => s.enabled)
    if (strategyIds && strategyIds.length > 0) {
      strategies = strategies.filter(s => strategyIds.includes(s.id))
    }
    const reports: StrategyTestReport[] = []

    // Save initial running state
    const initialStatus = this.winwsManager.getStatus()
    const initialActiveStrategy = this.winwsManager.getActiveStrategy()

    try {
      this.emit('start', { total: strategies.length })

      for (let i = 0; i < strategies.length; i++) {
        if (this.isCancelled) {
          break
        }

        const strategy = strategies[i]
        this.emit('progress', {
          current: i + 1,
          total: strategies.length,
          strategyName: strategy.name
        })

        const report = await this.testSingleStrategy(strategy)
        reports.push(report)

        // Save report to configStore
        this.configStore.saveBenchmarkReport(strategy.id, report)

        this.emit('strategyTested', report)

        if (this.isCancelled) {
          break
        }
      }

      // Sort reports: working first, non-broken, then by score / lowest latency
      reports.sort((a, b) => {
        if (a.internetBroken && !b.internetBroken) return 1
        if (!a.internetBroken && b.internetBroken) return -1
        if (a.working && !b.working) return -1
        if (!a.working && b.working) return 1
        return (b.score || 0) - (a.score || 0)
      })

      this.emit('completed', reports)
    } finally {
      this.isTesting = false
      this.isCancelled = false

      // Restore initial state
      if (initialStatus.running && initialActiveStrategy) {
        try {
          await this.winwsManager.start(initialActiveStrategy)
        } catch { }
      } else {
        try {
          await this.winwsManager.stop()
        } catch { }
      }
    }

    return reports
  }

  async testSingleStrategy(strategy: StrategyProfile): Promise<StrategyTestReport> {
    // 1. Stop current instance
    try {
      await this.winwsManager.stop()
    } catch { }

    // Small delay before starting next
    await this.delay(350)

    // 2. Start with target strategy
    try {
      await this.winwsManager.start(strategy)
      // Allow WinDivert driver to hook network stack
      await this.delay(750)
    } catch (err: any) {
      return {
        strategyId: strategy.id,
        strategyName: strategy.name,
        working: false,
        internetBroken: false,
        avgLatencyMs: null,
        results: TARGETS.map(t => ({
          key: t.key,
          url: t.url,
          label: t.label,
          group: t.group,
          success: false,
          statusCode: null,
          latencyMs: null,
          error: `Ошибка запуска: ${err.message}`
        })),
        score: 0,
        testedAt: Date.now()
      }
    }

    // 3. First check baseline internet: if baseline fails, the strategy breaks network
    const baselineRes = await this.testUrl(BASELINE_TARGET.url, BASELINE_TARGET.label, 'General', 'Baseline')
    const internetBroken = !baselineRes.success

    if (internetBroken) {
      return {
        strategyId: strategy.id,
        strategyName: strategy.name,
        working: false,
        internetBroken: true,
        avgLatencyMs: null,
        results: TARGETS.map(t => ({
          key: t.key,
          url: t.url,
          label: t.label,
          group: t.group,
          success: false,
          statusCode: null,
          latencyMs: null,
          error: 'Нарушает работу интернета (сеть разорвана)'
        })),
        score: 0,
        testedAt: Date.now()
      }
    }

    // 4. Test targets sequentially with fresh sockets
    const targetResults: TargetTestResult[] = []
    for (const target of TARGETS) {
      if (target.isPingOnly) {
        const pingRes = await this.pingHost(target.url)
        targetResults.push({
          key: target.key,
          url: target.url,
          label: target.label,
          group: target.group,
          success: pingRes.success,
          statusCode: null,
          latencyMs: pingRes.latencyMs,
          error: pingRes.error
        })
      } else {
        const res = await this.testUrl(target.url, target.label, target.group, target.key)
        targetResults.push(res)
      }
    }

    // Calculate score & latency
    const successful = targetResults.filter(r => r.success)
    const discordOk = targetResults.filter(r => r.group === 'Discord' && r.success).length >= 1
    const ytOk = targetResults.filter(r => r.group === 'YouTube' && r.success).length >= 1
    const working = discordOk && ytOk // Must verify availability for target services

    const latencies = successful.map(r => r.latencyMs!).filter(l => l > 0)
    const avgLatencyMs = latencies.length > 0 ? Math.round(latencies.reduce((a, b) => a + b, 0) / latencies.length) : null

    // Score: successful targets * 50 - (avgLatency / 10)
    const score = successful.length * 50 - (avgLatencyMs ? Math.min(avgLatencyMs / 10, 80) : 100)

    return {
      strategyId: strategy.id,
      strategyName: strategy.name,
      working,
      internetBroken: false,
      avgLatencyMs,
      results: targetResults,
      score: Math.max(0, Math.round(score)),
      testedAt: Date.now()
    }
  }

  private testUrl(
    targetUrl: string,
    label: string,
    group: 'Discord' | 'YouTube' | 'Google' | 'Cloudflare' | 'DNS' | 'General',
    key: string
  ): Promise<TargetTestResult> {
    return new Promise((resolve) => {
      const startTime = Date.now()
      const parsed = new URL(targetUrl)
      const isHttps = parsed.protocol === 'https:'
      const client = isHttps ? https : http

      const req = client.get(targetUrl, {
        agent: false, // Force fresh TCP connection and TLS handshake
        timeout: 4500,
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36',
          'Accept': '*/*',
          'Connection': 'close'
        },
        rejectUnauthorized: false
      }, (res) => {
        const latencyMs = Date.now() - startTime
        const statusCode = res.statusCode || null
        // Any valid response indicates successful network resolution and response
        const success = statusCode !== null && statusCode >= 200 && statusCode < 500

        res.resume() // Discard payload stream
        resolve({
          key,
          url: targetUrl,
          label,
          group: group as any,
          success,
          statusCode,
          latencyMs,
          error: success ? null : `HTTP ${statusCode}`
        })
      })

      req.on('error', (err) => {
        resolve({
          key,
          url: targetUrl,
          label,
          group: group as any,
          success: false,
          statusCode: null,
          latencyMs: null,
          error: err.message
        })
      })

      req.on('timeout', () => {
        req.destroy()
        resolve({
          key,
          url: targetUrl,
          label,
          group: group as any,
          success: false,
          statusCode: null,
          latencyMs: null,
          error: 'Таймаут (4.5s)'
        })
      })
    })
  }

  private pingHost(ip: string, port = 53, timeout = 2500): Promise<{ success: boolean; latencyMs: number | null; error: string | null }> {
    return new Promise((resolve) => {
      const startTime = Date.now()
      const socket = new net.Socket()

      socket.setTimeout(timeout)

      socket.connect(port, ip, () => {
        const latencyMs = Date.now() - startTime
        socket.destroy()
        resolve({ success: true, latencyMs, error: null })
      })

      socket.on('error', (err) => {
        socket.destroy()
        resolve({ success: false, latencyMs: null, error: err.message })
      })

      socket.on('timeout', () => {
        socket.destroy()
        resolve({ success: false, latencyMs: null, error: 'Ping timeout' })
      })
    })
  }

  getReports(): Record<string, any> {
    return this.configStore.getBenchmarkReports()
  }

  async stop(): Promise<void> {
    this.isCancelled = true
    this.isTesting = false
    try {
      await this.winwsManager.stop()
    } catch {}
  }

  private delay(ms: number): Promise<void> {
    return new Promise(res => setTimeout(res, ms))
  }
}
