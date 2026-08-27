import { EventEmitter } from 'events'
import { app, shell } from 'electron'
import { join } from 'path'
import { existsSync, mkdirSync, appendFileSync, writeFileSync, readFileSync } from 'fs'

export class AppLogger extends EventEmitter {
  private logFilePath: string
  private memoryLogs: string[] = []
  private maxMemoryLogs = 300

  constructor() {
    super()
    const logDir = app.getPath('userData')
    if (!existsSync(logDir)) {
      mkdirSync(logDir, { recursive: true })
    }
    this.logFilePath = join(logDir, 'app.log')

    // Initial boot log
    this.system(`=== Zapret-2 GUI Boot (v${app.getVersion() || '1.0.0'}) ===`)
  }

  private formatTime(): string {
    const d = new Date()
    const pad = (n: number) => n.toString().padStart(2, '0')
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
  }

  private write(level: string, message: string): void {
    const timeStr = this.formatTime()
    const formatted = `[${timeStr}] [${level}] ${message}`

    // Add to memory buffer
    this.memoryLogs.push(formatted)
    if (this.memoryLogs.length > this.maxMemoryLogs) {
      this.memoryLogs.shift()
    }

    // Append to file
    try {
      appendFileSync(this.logFilePath, formatted + '\n', 'utf-8')
    } catch {}

    // Emit event for real-time renderer streaming
    this.emit('log', formatted)
  }

  info(message: string): void {
    this.write('INFO', message)
  }

  warn(message: string): void {
    this.write('WARN', message)
  }

  error(message: string, errorObj?: any): void {
    const detail = errorObj ? (errorObj.stack || errorObj.message || String(errorObj)) : ''
    const msg = detail ? `${message}: ${detail}` : message
    this.write('ERROR', msg)
  }

  system(message: string): void {
    this.write('SYSTEM', message)
  }

  debug(message: string): void {
    this.write('DEBUG', message)
  }

  getLogs(): string[] {
    if (this.memoryLogs.length > 0) {
      return [...this.memoryLogs]
    }
    try {
      if (existsSync(this.logFilePath)) {
        const content = readFileSync(this.logFilePath, 'utf-8')
        return content.split('\n').filter(Boolean).slice(-this.maxMemoryLogs)
      }
    } catch {}
    return []
  }

  clearLogs(): void {
    this.memoryLogs = []
    try {
      writeFileSync(this.logFilePath, '', 'utf-8')
      this.system('Журнал логов очищен')
    } catch {}
  }

  getLogFilePath(): string {
    return this.logFilePath
  }

  openLogFile(): void {
    if (existsSync(this.logFilePath)) {
      shell.showItemInFolder(this.logFilePath)
    }
  }
}

export const appLogger = new AppLogger()
