import { spawn, ChildProcess, exec, execSync } from 'child_process'
import { join } from 'path'
import { existsSync, readFileSync, writeFileSync, watchFile, unwatchFile } from 'fs'
import { EventEmitter } from 'events'
import { ConfigStore, StrategyProfile } from './config-store'

export interface WinwsStatus {
  running: boolean
  pid: number | null
  uptime: number | null
  error: string | null
}

export class WinwsManager extends EventEmitter {
  private process: ChildProcess | null = null
  private configStore: ConfigStore
  private startTime: number | null = null
  private logBuffer: string[] = []
  private readonly maxLogLines = 2000
  private isElevatedExternal = false
  private logFileWatcher: string | null = null
  private lastLogFilePos = 0
  private isBusy = false

  // Throttled log batching to prevent IPC / UI rendering freezes
  private pendingLogs: string[] = []
  private logFlushTimer: NodeJS.Timeout | null = null

  constructor(configStore: ConfigStore) {
    super()
    this.configStore = configStore
  }

  getBinDir(): string {
    const candidates = [
      (process as any).resourcesPath ? join((process as any).resourcesPath, 'bin', 'zapret2-win64') : '',
      (process as any).resourcesPath ? join((process as any).resourcesPath, 'app.asar.unpacked', 'bin', 'zapret2-win64') : '',
      join(__dirname, '../../bin/zapret2-win64'),
      join(process.cwd(), 'bin', 'zapret2-win64')
    ].filter(Boolean)

    for (const d of candidates) {
      if (existsSync(join(d, 'winws2.exe'))) {
        return d
      }
    }
    return join(process.cwd(), 'bin', 'zapret2-win64')
  }

  getWinwsPath(): string {
    const binDir = this.getBinDir()
    const exePath = join(binDir, 'winws2.exe')
    
    if (!existsSync(exePath)) {
      const altPath = join(process.cwd(), 'bin', 'winws2.exe')
      if (existsSync(altPath)) return altPath
      
      throw new Error(`winws2.exe не найден. Ожидаемый путь: ${exePath}`)
    }
    return exePath
  }

  buildCommandLine(strategy?: StrategyProfile, forElevatedShell = false): string[] {
    const args: string[] = []
    const strat = strategy || this.getActiveStrategy()
    
    if (!strat) {
      return ['--wf-tcp-out=80,443', '--wf-udp-out=443', '--wf-filter-lan=1']
    }

    // Protect local network traffic from interception
    args.push('--wf-filter-lan=1')
    args.push('--wf-dup-check=0')

    // WinDivert filters
    if (strat.wfTcpOut) args.push(`--wf-tcp-out=${strat.wfTcpOut}`)
    if (strat.wfUdpOut) args.push(`--wf-udp-out=${strat.wfUdpOut}`)
    if (strat.wfTcpIn) args.push(`--wf-tcp-in=${strat.wfTcpIn}`)
    if (strat.wfUdpIn) args.push(`--wf-udp-in=${strat.wfUdpIn}`)

    // Pre-load fake blobs for Discord Voice
    const binDir = this.getBinDir()
    const discordBlob = join(binDir, 'files', 'fake', 'discord-ip-discovery-with-port.bin')
    if (existsSync(discordBlob)) {
      args.push(`--blob=fake_default_discord:@files/fake/discord-ip-discovery-with-port.bin`)
    }

    // Lua init (zapret-lib.lua MUST be loaded first before zapret-antidpi.lua)
    const luaLib = join(binDir, 'zapret-lib.lua')
    if (existsSync(luaLib)) {
      args.push(`--lua-init=@zapret-lib.lua`)
    }
    const luaInit = join(binDir, 'zapret-antidpi.lua')
    if (existsSync(luaInit)) {
      args.push(`--lua-init=@zapret-antidpi.lua`)
    }

    // Profile filters
    if (strat.filterTcp) args.push(`--filter-tcp=${strat.filterTcp}`)
    if (strat.filterUdp) args.push(`--filter-udp=${strat.filterUdp}`)
    if (strat.filterL7) args.push(`--filter-l7=${strat.filterL7}`)

    // Hostlists
    if (strat.hostlistDomains) args.push(`--hostlist-domains=${strat.hostlistDomains}`)
    if (strat.hostlistExcludeDomains) args.push(`--hostlist-exclude-domains=${strat.hostlistExcludeDomains}`)

    // Ranges & Cutoffs (Prevents stream stalling and high CPU usage)
    if (strat.outRange) args.push(`--out-range=${strat.outRange}`)
    if (strat.inRange) args.push(`--in-range=${strat.inRange}`)

    // Payload
    if (strat.payload) args.push(`--payload=${strat.payload}`)

    // Lua desync instances
    if (strat.luaDesync && strat.luaDesync.length > 0) {
      for (const ld of strat.luaDesync) {
        if (ld.trim()) args.push(`--lua-desync=${ld.trim()}`)
      }
    }

    // Custom args (additional profiles or parameters)
    if (strat.customArgs) {
      const customParts = strat.customArgs.split(/\s+/).filter(Boolean)
      args.push(...customParts)
    }

    // Debug output setting
    if (forElevatedShell) {
      args.push('--debug=@winws.log')
    } else {
      args.push('--debug=0')
    }

    return args
  }

  getActiveStrategy(): StrategyProfile | null {
    const activeId = this.configStore.get('activeStrategyId')
    if (!activeId) return null
    const strategies = this.configStore.getStrategies()
    return strategies.find(s => s.id === activeId) || null
  }

  async start(strategy?: StrategyProfile): Promise<void> {
    if (this.isBusy) return
    if (this.process || this.isElevatedExternal) {
      throw new Error('winws2 уже запущен')
    }

    this.isBusy = true

    try {
      // Clean up any stale instances asynchronously
      await this.killExistingProcesses()

      const binDir = this.getBinDir()
      const exePath = this.getWinwsPath()
      const args = this.buildCommandLine(strategy, false)
      
      this.emitLog(`[SYSTEM] Запуск службы winws2...`)

      try {
        const child = spawn(exePath, args, {
          cwd: binDir,
          stdio: ['pipe', 'pipe', 'pipe']
        })

        await new Promise<void>((resolve, reject) => {
          child.on('error', (err) => reject(err))

          const timer = setTimeout(() => resolve(), 350)
          child.on('spawn', () => {
            clearTimeout(timer)
            resolve()
          })
        })

        this.process = child
        this.startTime = Date.now()
        this.isElevatedExternal = false
        this.emitLog(`[SYSTEM] Служба winws2 активна (PID: ${this.process.pid})`)

        child.stdout?.on('data', (data: Buffer) => {
          const lines = data.toString('utf-8').split('\n').filter(Boolean)
          for (const line of lines) {
            this.emitLog(line)
          }
        })

        child.stderr?.on('data', (data: Buffer) => {
          const lines = data.toString('utf-8').split('\n').filter(Boolean)
          for (const line of lines) {
            this.emitLog(`[STDERR] ${line}`)
          }
        })

        child.on('exit', (code, signal) => {
          this.emitLog(`[SYSTEM] winws2 завершил работу (code: ${code}, signal: ${signal})`)
          this.process = null
          this.startTime = null
          this.emit('statusChange', this.getStatus())
        })

        this.emit('statusChange', this.getStatus())
      } catch (directErr: any) {
        // Direct spawn failed (needs elevation) - launch elevated via PowerShell
        this.emitLog(`[SYSTEM] Запрос повышенных привилегий администратора...`)
        await this.startElevated(strategy)
      }
    } finally {
      this.isBusy = false
    }
  }

  private async startElevated(strategy?: StrategyProfile): Promise<void> {
    const binDir = this.getBinDir()
    const exePath = this.getWinwsPath()
    const args = this.buildCommandLine(strategy, true)
    
    const logFilePath = join(binDir, 'winws.log')
    try {
      writeFileSync(logFilePath, '', 'utf-8')
    } catch {}

    const escapePsArg = (s: string) => `\`"${s.replace(/[`"$]/g, '`$&')}\`"`
    const argsArray = args.map(escapePsArg).join(', ')
    const escapedExe = exePath.replace(/'/g, "''")
    const escapedDir = binDir.replace(/'/g, "''")
    const psScript = `Start-Process -FilePath '${escapedExe}' -ArgumentList @(${argsArray}) -WorkingDirectory '${escapedDir}' -Verb RunAs -WindowStyle Hidden`

    return new Promise((resolve, reject) => {
      exec(`powershell -NoProfile -ExecutionPolicy Bypass -Command "${psScript}"`, (err) => {
        if (err) {
          this.emitLog(`[ERROR] Ошибка запуска с правами администратора: ${err.message}`)
          reject(new Error(`Отказано в доступе администратора`))
          return
        }

        this.isElevatedExternal = true
        this.startTime = Date.now()
        this.emitLog(`[SYSTEM] winws2 запущен с правами администратора`)
        this.emit('statusChange', this.getStatus())

        this.startLogWatcher(logFilePath)
        this.startElevatedProcessMonitor()
        resolve()
      })
    })
  }

  private elevatedMonitorTimer: NodeJS.Timeout | null = null

  private startElevatedProcessMonitor(): void {
    if (this.elevatedMonitorTimer) clearInterval(this.elevatedMonitorTimer)
    this.elevatedMonitorTimer = setInterval(() => {
      if (!this.isElevatedExternal) {
        if (this.elevatedMonitorTimer) clearInterval(this.elevatedMonitorTimer)
        return
      }

      exec('tasklist /FI "IMAGENAME eq winws2.exe" /NH', (_err, stdout) => {
        const isAlive = stdout && stdout.includes('winws2.exe')
        if (!isAlive && this.isElevatedExternal) {
          this.isElevatedExternal = false
          this.startTime = null
          this.stopLogWatcher()
          if (this.elevatedMonitorTimer) clearInterval(this.elevatedMonitorTimer)
          this.emitLog('[WARN] Процесс winws2 был неожиданно остановлен')
          this.emit('statusChange', this.getStatus())
        }
      })
    }, 3000)
  }

  private startLogWatcher(logFilePath: string): void {
    this.stopLogWatcher()
    this.logFileWatcher = logFilePath
    this.lastLogFilePos = 0

    watchFile(logFilePath, { interval: 800 }, () => {
      try {
        if (!existsSync(logFilePath)) return
        const content = readFileSync(logFilePath, 'utf-8')
        if (content.length > this.lastLogFilePos) {
          const newContent = content.slice(this.lastLogFilePos)
          this.lastLogFilePos = content.length
          const lines = newContent.split('\n').filter(Boolean)
          for (const line of lines) {
            this.emitLog(line)
          }
        }
      } catch {}
    })
  }

  private stopLogWatcher(): void {
    if (this.logFileWatcher) {
      unwatchFile(this.logFileWatcher)
      this.logFileWatcher = null
    }
  }

  async stop(): Promise<void> {
    this.emitLog('[SYSTEM] Остановка winws2...')
    this.stopLogWatcher()
    if (this.elevatedMonitorTimer) {
      clearInterval(this.elevatedMonitorTimer)
      this.elevatedMonitorTimer = null
    }

    try {
      if (this.process?.pid) {
        try {
          this.process.kill('SIGTERM')
        } catch {}
      }
      await this.killExistingProcesses()
    } catch (error: any) {
      this.emitLog(`[ERROR] Ошибка при остановке: ${error.message}`)
    }

    this.process = null
    this.isElevatedExternal = false
    this.startTime = null
    this.emit('statusChange', this.getStatus())
  }

  private async killExistingProcesses(): Promise<void> {
    return new Promise((resolve) => {
      exec('taskkill /IM winws2.exe /F', () => resolve())
    })
  }

  getStatus(): WinwsStatus {
    return {
      running: this.process !== null || this.isElevatedExternal,
      pid: this.process?.pid || null,
      uptime: this.startTime ? Math.floor((Date.now() - this.startTime) / 1000) : null,
      error: null
    }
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

    // Batch events for UI to avoid freezing Chrome renderer
    this.pendingLogs.push(formatted)
    if (!this.logFlushTimer) {
      this.logFlushTimer = setTimeout(() => {
        const batch = [...this.pendingLogs]
        this.pendingLogs = []
        this.logFlushTimer = null
        for (const log of batch) {
          this.emit('log', log)
        }
      }, 150)
    }
  }
}
