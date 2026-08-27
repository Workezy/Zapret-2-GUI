import { spawn, ChildProcess, exec } from 'child_process'
import { join } from 'path'
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'fs'
import { EventEmitter } from 'events'
import * as net from 'net'
import * as crypto from 'crypto'
import { ConfigStore } from './config-store'

export interface TgProxyStatus {
  running: boolean
  pid: number | null
  port: number
  host: string
  secret: string
  link: string
  webLink: string
  uptime: number | null
  error: string | null
}

export class TgProxyManager extends EventEmitter {
  private process: ChildProcess | null = null
  private configStore: ConfigStore
  private startTime: number | null = null
  private logBuffer: string[] = []
  private readonly maxLogLines = 1000
  private isBusy = false
  private port = 1443
  private host = '127.0.0.1'
  private secret = ''

  constructor(configStore: ConfigStore) {
    super()
    this.configStore = configStore
    this.initCredentials()
  }

  private initCredentials(): void {
    const savedPort = this.configStore.get('tgProxyPort', 1443)
    const savedSecret = this.configStore.get('tgProxySecret', '')
    
    this.port = typeof savedPort === 'number' ? savedPort : 1443
    if (savedSecret && savedSecret.length === 32) {
      this.secret = savedSecret
    } else {
      this.secret = crypto.randomBytes(16).toString('hex')
      this.configStore.set('tgProxySecret', this.secret)
    }
  }

  getBinDir(): string {
    const candidates = [
      (process as any).resourcesPath ? join((process as any).resourcesPath, 'bin', 'tgproxy') : '',
      (process as any).resourcesPath ? join((process as any).resourcesPath, 'app.asar.unpacked', 'bin', 'tgproxy') : '',
      join(__dirname, '../../bin/tgproxy'),
      join(process.cwd(), 'bin', 'tgproxy')
    ].filter(Boolean)

    for (const d of candidates) {
      if (existsSync(join(d, 'TgWsProxy_windows.exe'))) {
        return d
      }
    }
    return join(process.cwd(), 'bin', 'tgproxy')
  }

  getExePath(): string {
    const binDir = this.getBinDir()
    const exePath = join(binDir, 'TgWsProxy_windows.exe')
    if (!existsSync(exePath)) {
      throw new Error(`TgWsProxy_windows.exe не найден. Ожидаемый путь: ${exePath}`)
    }
    return exePath
  }

  private getAppConfigDir(): string {
    const appData = process.env.APPDATA || process.cwd()
    const dir = join(appData, 'TgWsProxy')
    if (!existsSync(dir)) {
      try {
        mkdirSync(dir, { recursive: true })
      } catch {}
    }
    return dir
  }

  private syncAppConfig(): void {
    try {
      const configDir = this.getAppConfigDir()
      const configFile = join(configDir, 'config.json')

      let currentConfig: any = {}
      if (existsSync(configFile)) {
        try {
          currentConfig = JSON.parse(readFileSync(configFile, 'utf-8'))
        } catch {}
      }

      currentConfig.host = this.host
      currentConfig.port = this.port
      currentConfig.secret = this.secret
      currentConfig.tray_icon = false

      writeFileSync(configFile, JSON.stringify(currentConfig, null, 2), 'utf-8')
    } catch (e: any) {
      this.emitLog(`[WARN] Ошибка синхронизации config.json для TgWsProxy: ${e.message}`)
    }
  }

  getProxyLink(): { tgLink: string; webLink: string } {
    const tgLink = `tg://proxy?server=${this.host}&port=${this.port}&secret=${this.secret}`
    const webLink = `https://t.me/proxy?server=${this.host}&port=${this.port}&secret=${this.secret}`
    return { tgLink, webLink }
  }

  async start(): Promise<void> {
    if (this.isBusy) return
    if (this.process) {
      throw new Error('TG Proxy уже запущен')
    }

    this.isBusy = true

    try {
      await this.killExistingProcesses()

      const exePath = this.getExePath()
      const binDir = this.getBinDir()

      this.syncAppConfig()

      this.emitLog(`[SYSTEM] Запуск службы TG Proxy (порт ${this.port})...`)

      const child = spawn(exePath, [], {
        cwd: binDir,
        stdio: ['pipe', 'pipe', 'pipe'],
        windowsHide: true
      })

      this.process = child
      this.startTime = Date.now()
      this.emitLog(`[SYSTEM] TG Proxy запущен (PID: ${this.process.pid})`)

      child.stdout?.on('data', (data: Buffer) => {
        const lines = data.toString('utf-8').split('\n').filter(Boolean)
        for (const line of lines) {
          this.emitLog(line)
        }
      })

      child.stderr?.on('data', (data: Buffer) => {
        const lines = data.toString('utf-8').split('\n').filter(Boolean)
        for (const line of lines) {
          this.emitLog(`[TG] ${line}`)
        }
      })

      child.on('exit', (code, signal) => {
        this.emitLog(`[SYSTEM] TG Proxy завершил работу (code: ${code}, signal: ${signal})`)
        this.process = null
        this.startTime = null
        this.emit('statusChange', this.getStatus())
      })

      this.emit('statusChange', this.getStatus())
    } finally {
      this.isBusy = false
    }
  }

  async stop(): Promise<void> {
    this.emitLog('[SYSTEM] Остановка TG Proxy...')

    try {
      if (this.process?.pid) {
        try {
          this.process.kill('SIGTERM')
        } catch {}
      }
      await this.killExistingProcesses()
    } catch (e: any) {
      this.emitLog(`[ERROR] Ошибка при остановке: ${e.message}`)
    }

    this.process = null
    this.startTime = null
    this.emit('statusChange', this.getStatus())
  }

  private async killExistingProcesses(): Promise<void> {
    return new Promise((resolve) => {
      exec('taskkill /IM TgWsProxy_windows.exe /F', () => resolve())
    })
  }

  getStatus(): TgProxyStatus {
    const { tgLink, webLink } = this.getProxyLink()
    return {
      running: this.process !== null,
      pid: this.process?.pid || null,
      port: this.port,
      host: this.host,
      secret: this.secret,
      link: tgLink,
      webLink: webLink,
      uptime: this.startTime ? Math.floor((Date.now() - this.startTime) / 1000) : null,
      error: null
    }
  }

  setPort(newPort: number): void {
    if (newPort > 0 && newPort <= 65535) {
      this.port = newPort
      this.configStore.set('tgProxyPort', newPort)
      this.syncAppConfig()
      this.emit('statusChange', this.getStatus())
    }
  }

  regenerateSecret(): string {
    this.secret = crypto.randomBytes(16).toString('hex')
    this.configStore.set('tgProxySecret', this.secret)
    this.syncAppConfig()
    this.emit('statusChange', this.getStatus())
    return this.secret
  }

  getLogs(): string[] {
    return [...this.logBuffer]
  }

  clearLogs(): void {
    this.logBuffer = []
  }

  private emitLog(line: string): void {
    const timestamp = new Date().toLocaleTimeString('ru-RU')
    const formatted = `[${timestamp}] ${line}`
    this.logBuffer.push(formatted)
    if (this.logBuffer.length > this.maxLogLines) {
      this.logBuffer = this.logBuffer.slice(-this.maxLogLines)
    }
    this.emit('log', formatted)
  }
}
