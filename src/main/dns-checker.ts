import * as dgram from 'dgram'
import * as dns from 'dns'
import * as https from 'https'
import * as http from 'http'
import { EventEmitter } from 'events'
import { ConfigStore, DnsRule } from './config-store'

export interface DnsCheckResult {
  domain: string
  expectedIp: string
  resolvedIp: string | null
  originalIp: string | null
  dnsMatch: boolean
  httpStatus: number | null
  httpOk: boolean
  status: 'ok' | 'dns_ok_http_fail' | 'dns_fail' | 'error'
  error: string | null
  timestamp: number
}

export class DnsChecker extends EventEmitter {
  private configStore: ConfigStore

  constructor(configStore: ConfigStore) {
    super()
    this.configStore = configStore
  }

  /**
   * Check a single domain — resolve via DNS and compare with expected IP
   */
  async checkDomain(domain: string, expectedIp?: string, customDns?: string): Promise<DnsCheckResult> {
    const result: DnsCheckResult = {
      domain,
      expectedIp: expectedIp || '',
      resolvedIp: null,
      originalIp: null,
      dnsMatch: false,
      httpStatus: null,
      httpOk: false,
      status: 'error',
      error: null,
      timestamp: Date.now()
    }

    try {
      // 1. Resolve via local DNS proxy or custom DNS
      const dnsToQuery = customDns || '127.0.0.1'
      result.resolvedIp = await this.resolveViaDns(domain, dnsToQuery)
      
      // 2. Resolve via upstream to get original IP
      const upstream = this.configStore.get('upstreamDns', '8.8.8.8')
      result.originalIp = await this.resolveViaDns(domain, upstream)

      // 3. Check if our DNS returns the expected IP
      if (expectedIp) {
        result.dnsMatch = result.resolvedIp === expectedIp
        if (!result.dnsMatch) {
          result.status = 'dns_fail'
          result.error = `DNS вернул ${result.resolvedIp || 'таймаут'} вместо ${expectedIp}`
          return result
        }
      } else {
        result.dnsMatch = result.resolvedIp !== null
      }

      // 4. Try HTTP connectivity check
      try {
        result.httpStatus = await this.checkHttp(domain)
        result.httpOk = result.httpStatus !== null && result.httpStatus >= 200 && result.httpStatus < 400
        result.status = result.httpOk ? 'ok' : 'dns_ok_http_fail'
      } catch (httpErr: any) {
        result.status = 'dns_ok_http_fail'
        result.error = `HTTP ошибка: ${httpErr.message}`
      }
    } catch (error: any) {
      result.status = 'error'
      result.error = error.message
    }

    return result
  }

  /**
   * Check all DNS rules from the config
   */
  async checkAll(): Promise<DnsCheckResult[]> {
    const rules = this.configStore.getDnsRules().filter(r => r.enabled)
    const results: DnsCheckResult[] = []

    for (const rule of rules) {
      const result = await this.checkDomain(rule.domain, rule.ip)
      results.push(result)
      this.emit('checkResult', result)
    }

    return results
  }

  /**
   * Resolve a domain via a specific DNS server
   */
  private resolveViaDns(domain: string, dnsServer: string): Promise<string | null> {
    return new Promise((resolve) => {
      const client = dgram.createSocket('udp4')
      const query = this.buildDnsQuery(domain)
      
      const timeout = setTimeout(() => {
        client.close()
        resolve(null)
      }, 5000)

      client.on('message', (msg) => {
        clearTimeout(timeout)
        const ip = this.parseDnsResponse(msg)
        client.close()
        resolve(ip)
      })

      client.on('error', () => {
        clearTimeout(timeout)
        client.close()
        resolve(null)
      })

      client.send(query, 53, dnsServer)
    })
  }

  /**
   * Build a minimal DNS A record query
   */
  private buildDnsQuery(domain: string): Buffer {
    const id = Math.floor(Math.random() * 65535)
    const labels = domain.split('.')
    
    // Calculate total query length
    let nameLen = 0
    for (const label of labels) {
      nameLen += 1 + label.length
    }
    nameLen += 1 // null terminator
    
    const buf = Buffer.alloc(12 + nameLen + 4)
    
    // Header
    buf.writeUInt16BE(id, 0)      // ID
    buf.writeUInt16BE(0x0100, 2)  // Flags: standard query, recursion desired
    buf.writeUInt16BE(1, 4)       // QDCOUNT
    buf.writeUInt16BE(0, 6)       // ANCOUNT
    buf.writeUInt16BE(0, 8)       // NSCOUNT
    buf.writeUInt16BE(0, 10)      // ARCOUNT
    
    // Question
    let pos = 12
    for (const label of labels) {
      buf[pos] = label.length
      pos++
      buf.write(label, pos, 'ascii')
      pos += label.length
    }
    buf[pos] = 0 // null terminator
    pos++
    
    buf.writeUInt16BE(1, pos)     // Type A
    buf.writeUInt16BE(1, pos + 2) // Class IN
    
    return buf
  }

  /**
   * Parse DNS response and extract the first A record IP
   */
  private parseDnsResponse(msg: Buffer): string | null {
    try {
      const ancount = msg.readUInt16BE(6)
      if (ancount === 0) return null

      // Skip header (12 bytes) and question section
      let pos = 12
      while (pos < msg.length && msg[pos] !== 0) {
        if ((msg[pos] & 0xc0) === 0xc0) {
          pos += 2
          break
        }
        pos += msg[pos] + 1
      }
      if (msg[pos] === 0) pos++
      pos += 4 // type + class

      // Parse answer records
      for (let i = 0; i < ancount && pos < msg.length; i++) {
        // Name (might be pointer)
        if ((msg[pos] & 0xc0) === 0xc0) {
          pos += 2
        } else {
          while (pos < msg.length && msg[pos] !== 0) {
            pos += msg[pos] + 1
          }
          pos++
        }

        const type = msg.readUInt16BE(pos)
        pos += 2
        pos += 2 // class
        pos += 4 // ttl
        const rdlength = msg.readUInt16BE(pos)
        pos += 2

        if (type === 1 && rdlength === 4) {
          // A record
          return `${msg[pos]}.${msg[pos + 1]}.${msg[pos + 2]}.${msg[pos + 3]}`
        }

        pos += rdlength
      }

      return null
    } catch {
      return null
    }
  }

  /**
   * Check HTTP connectivity to a domain
   */
  private checkHttp(domain: string): Promise<number | null> {
    return new Promise((resolve) => {
      const timeout = setTimeout(() => resolve(null), 10000)

      const req = https.get(`https://${domain}`, { 
        timeout: 8000,
        headers: { 'User-Agent': 'Mozilla/5.0' },
        rejectUnauthorized: false
      }, (res) => {
        clearTimeout(timeout)
        resolve(res.statusCode || null)
        res.destroy()
      })

      req.on('error', () => {
        clearTimeout(timeout)
        // Try HTTP if HTTPS fails
        const httpReq = http.get(`http://${domain}`, {
          timeout: 8000,
          headers: { 'User-Agent': 'Mozilla/5.0' }
        }, (res) => {
          resolve(res.statusCode || null)
          res.destroy()
        })
        httpReq.on('error', () => resolve(null))
        httpReq.on('timeout', () => {
          httpReq.destroy()
          resolve(null)
        })
      })

      req.on('timeout', () => {
        req.destroy()
        clearTimeout(timeout)
        resolve(null)
      })
    })
  }
}
