import * as dgram from 'dgram'
import { EventEmitter } from 'events'
import { ConfigStore, DnsRule } from './config-store'

interface DnsHeader {
  id: number
  flags: number
  qdcount: number
  ancount: number
  nscount: number
  arcount: number
}

interface DnsQuestion {
  name: string
  type: number
  class: number
}

export interface DnsLogEntry {
  timestamp: number
  domain: string
  type: string
  spoofed: boolean
  resultIp: string | null
  upstream: boolean
}

export class DnsProxy extends EventEmitter {
  private server: dgram.Socket | null = null
  private configStore: ConfigStore
  private running = false
  private stats = { totalQueries: 0, spoofedQueries: 0, passedQueries: 0 }
  private logBuffer: DnsLogEntry[] = []
  private readonly maxLogEntries = 1000

  constructor(configStore: ConfigStore) {
    super()
    this.configStore = configStore
  }

  async start(): Promise<void> {
    if (this.running) throw new Error('DNS-прокси уже запущен')

    return new Promise((resolve, reject) => {
      try {
        const socket = dgram.createSocket('udp4')
        this.server = socket

        socket.on('message', (msg, rinfo) => {
          this.handleQuery(msg, rinfo)
        })

        socket.on('error', (err) => {
          this.running = false
          this.server = null
          try { socket.close() } catch {}
          this.emit('error', `DNS ошибка: ${err.message}`)
          reject(err)
        })

        socket.bind(53, '127.0.0.1', () => {
          this.running = true
          this.emit('log', '[DNS] Прокси запущен на 127.0.0.1:53')
          this.emit('statusChange', this.getStatus())
          resolve()
        })
      } catch (err) {
        this.running = false
        this.server = null
        reject(err)
      }
    })
  }

  async stop(): Promise<void> {
    if (!this.server) {
      this.running = false
      this.emit('statusChange', this.getStatus())
      return
    }

    return new Promise((resolve) => {
      const s = this.server
      this.server = null
      this.running = false

      try {
        s?.close(() => {
          this.emit('log', '[DNS] Прокси остановлен')
          this.emit('statusChange', this.getStatus())
          resolve()
        })
      } catch {
        this.emit('statusChange', this.getStatus())
        resolve()
      }
    })
  }

  private async handleQuery(msg: Buffer, rinfo: dgram.RemoteInfo): Promise<void> {
    try {
      const header = this.parseDnsHeader(msg)
      const question = this.parseDnsQuestion(msg, 12)

      if (!question) return

      this.stats.totalQueries++

      // Check if we have a spoofing rule for this domain
      const rule = this.findMatchingRule(question.name)

      if (rule && rule.enabled && question.type === 1) {
        // A record query - return spoofed IP
        const response = this.buildSpoofedResponse(msg, header, question, rule.ip)
        try {
          this.server?.send(response, rinfo.port, rinfo.address)
        } catch {}
        
        this.stats.spoofedQueries++
        this.addLogEntry({
          timestamp: Date.now(),
          domain: question.name,
          type: 'A',
          spoofed: true,
          resultIp: rule.ip,
          upstream: false
        })
        this.emit('log', `[DNS] SPOOFED: ${question.name} → ${rule.ip}`)
        this.emit('query', { domain: question.name, resultIp: rule.ip, spoofed: true })
      } else {
        // Forward to upstream DNS
        const upstream = this.configStore.get('upstreamDns', '8.8.8.8')
        this.forwardQuery(msg, rinfo, upstream, question.name)
        this.stats.passedQueries++
      }

      this.emit('stats', this.getStats())
    } catch (error: any) {
      this.emit('error', `DNS обработка ошибка: ${error.message}`)
    }
  }

  private forwardQuery(msg: Buffer, clientInfo: dgram.RemoteInfo, upstream: string, domain: string): void {
    let isClosed = false
    let client: dgram.Socket | null = null

    try {
      client = dgram.createSocket('udp4')
    } catch {
      return
    }

    const safeClose = () => {
      if (isClosed) return
      isClosed = true
      clearTimeout(timeout)
      try {
        client?.close()
      } catch {}
      client = null
    }

    const timeout = setTimeout(() => {
      safeClose()
    }, 5000)

    client.on('message', (response) => {
      if (!isClosed && this.server) {
        try {
          this.server.send(response, clientInfo.port, clientInfo.address)
        } catch {}
      }
      
      this.addLogEntry({
        timestamp: Date.now(),
        domain,
        type: 'A',
        spoofed: false,
        resultIp: null,
        upstream: true
      })
      this.emit('log', `[DNS] FORWARD: ${domain} → ${upstream}`)
      this.emit('query', { domain, resultIp: upstream, spoofed: false })
      safeClose()
    })

    client.on('error', () => {
      safeClose()
    })

    try {
      client.send(msg, 53, upstream, (err) => {
        if (err) safeClose()
      })
    } catch {
      safeClose()
    }
  }

  private findMatchingRule(domain: string): DnsRule | null {
    const rules = this.configStore.getDnsRules()
    
    for (const rule of rules) {
      if (!rule.enabled) continue

      // Exact match
      if (rule.domain.toLowerCase() === domain.toLowerCase()) {
        return rule
      }

      // Wildcard match (*.example.com)
      if (rule.domain.startsWith('*.')) {
        const baseDomain = rule.domain.slice(2).toLowerCase()
        if (domain.toLowerCase() === baseDomain || domain.toLowerCase().endsWith('.' + baseDomain)) {
          return rule
        }
      }

      // Subdomain match
      if (domain.toLowerCase().endsWith('.' + rule.domain.toLowerCase())) {
        return rule
      }
    }

    return null
  }

  private parseDnsHeader(msg: Buffer): DnsHeader {
    return {
      id: msg.readUInt16BE(0),
      flags: msg.readUInt16BE(2),
      qdcount: msg.readUInt16BE(4),
      ancount: msg.readUInt16BE(6),
      nscount: msg.readUInt16BE(8),
      arcount: msg.readUInt16BE(10)
    }
  }

  private parseDnsQuestion(msg: Buffer, offset: number): DnsQuestion | null {
    try {
      const { name, newOffset } = this.parseDnsName(msg, offset)
      const type = msg.readUInt16BE(newOffset)
      const qclass = msg.readUInt16BE(newOffset + 2)
      return { name, type, class: qclass }
    } catch {
      return null
    }
  }

  private parseDnsName(msg: Buffer, offset: number): { name: string; newOffset: number } {
    const labels: string[] = []
    let pos = offset
    let jumped = false
    let jumpOffset = 0

    while (pos < msg.length) {
      const len = msg[pos]
      
      if (len === 0) {
        pos++
        break
      }

      // Pointer
      if ((len & 0xc0) === 0xc0) {
        if (!jumped) jumpOffset = pos + 2
        pos = ((len & 0x3f) << 8) | msg[pos + 1]
        jumped = true
        continue
      }

      pos++
      labels.push(msg.slice(pos, pos + len).toString('ascii'))
      pos += len
    }

    return {
      name: labels.join('.'),
      newOffset: jumped ? jumpOffset : pos
    }
  }

  private buildSpoofedResponse(query: Buffer, header: DnsHeader, question: DnsQuestion, ip: string): Buffer {
    const parts = ip.split('.').map(Number)
    
    const response = Buffer.alloc(query.length + 16)
    query.copy(response)

    // Set response flags: QR=1, AA=1, RA=1
    response.writeUInt16BE(0x8580, 2)
    // Answer count = 1
    response.writeUInt16BE(1, 6)

    // Find end of question section
    let pos = 12
    while (pos < query.length && query[pos] !== 0) {
      pos += query[pos] + 1
    }
    pos += 5

    // Answer: pointer to question name
    response.writeUInt16BE(0xc00c, pos)
    pos += 2
    // Type A
    response.writeUInt16BE(1, pos)
    pos += 2
    // Class IN
    response.writeUInt16BE(1, pos)
    pos += 2
    // TTL = 300 seconds
    response.writeUInt32BE(300, pos)
    pos += 4
    // RDLENGTH = 4
    response.writeUInt16BE(4, pos)
    pos += 2
    // RDATA = IP address
    response[pos] = parts[0]
    response[pos + 1] = parts[1]
    response[pos + 2] = parts[2]
    response[pos + 3] = parts[3]
    pos += 4

    return response.slice(0, pos)
  }

  getStats() {
    return { ...this.stats }
  }

  getStatus() {
    return {
      running: this.running,
      port: 53,
      queriesTotal: this.stats.totalQueries,
      queriesSpoofed: this.stats.spoofedQueries
    }
  }

  getLogs(): DnsLogEntry[] {
    return [...this.logBuffer]
  }

  clearStats(): void {
    this.stats = { totalQueries: 0, spoofedQueries: 0, passedQueries: 0 }
  }

  private addLogEntry(entry: DnsLogEntry): void {
    this.logBuffer.push(entry)
    if (this.logBuffer.length > this.maxLogEntries) {
      this.logBuffer = this.logBuffer.slice(-this.maxLogEntries)
    }
  }
}
