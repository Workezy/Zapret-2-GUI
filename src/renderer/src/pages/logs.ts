import { Icons } from '../components/icons'
import { showToast } from '../components/toast'

export function renderLogs(): string {
  return `
    <div class="page active" id="page-logs">
      <div class="page-header">
        <h1 class="page-title"><span class="title-icon" style="color:var(--accent-blue); display:inline-flex; align-items:center;">${Icons.terminal(22)}</span> Журнал событий</h1>
        <p class="page-subtitle">Просмотр логов winws2 и DNS-прокси в реальном времени</p>
      </div>

      <!-- Log Source Tabs -->
      <div class="flex gap-8 mb-16 items-center flex-wrap">
        <button class="btn btn-primary log-tab active-tab" data-log-source="winws" style="display:inline-flex; align-items:center; gap:6px;">
          <span>${Icons.bolt(14)}</span>
          <span>winws2</span>
        </button>
        <button class="btn log-tab" data-log-source="dns" style="display:inline-flex; align-items:center; gap:6px;">
          <span>${Icons.globe(14)}</span>
          <span>DNS Proxy</span>
        </button>
        <button class="btn log-tab" data-log-source="all" style="display:inline-flex; align-items:center; gap:6px;">
          <span>${Icons.terminal(14)}</span>
          <span>Все</span>
        </button>
        <div style="flex:1;"></div>
        <button class="btn btn-sm" id="btn-clear-logs" style="display:inline-flex; align-items:center; gap:4px;">
          <span>${Icons.trash(12)}</span>
          <span>Очистить</span>
        </button>
        <button class="btn btn-sm" id="btn-export-logs">Экспорт</button>
        <label class="flex items-center gap-8" style="font-size:12px; color:var(--text-secondary); cursor:pointer;">
          <input type="checkbox" id="log-autoscroll" checked style="accent-color:var(--accent-green);">
          Автопрокрутка
        </label>
      </div>

      <!-- Log Terminal -->
      <div class="terminal" id="logs-terminal" style="max-height:calc(100vh - 250px); min-height: 400px;"></div>

      <!-- Log Stats -->
      <div class="flex items-center justify-between mt-8" style="font-size: 12px; color: var(--text-muted);">
        <span id="log-line-count">0 строк</span>
        <span id="log-filter-info">Источник: все</span>
      </div>
    </div>
  `
}

let currentLogSource = 'all'
let allLogs: { source: string; message: string }[] = []

export async function initLogs(): Promise<void> {
  // Load existing logs
  const winwsLogs = await window.api.winws.logs()
  const dnsLogs = await window.api.dns.logs()

  allLogs = [
    ...winwsLogs.map((msg: string) => ({ source: 'winws', message: msg })),
    ...dnsLogs.map((entry: any) => ({
      source: 'dns',
      message: `[${new Date(entry.timestamp).toLocaleTimeString('ru-RU')}] ${entry.spoofed ? 'SPOOFED' : 'FORWARD'}: ${entry.domain} ${entry.resultIp ? '→ ' + entry.resultIp : ''}`
    }))
  ]

  renderLogsList()

  // Tab switching
  document.querySelectorAll('.log-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.log-tab').forEach(t => {
        t.classList.remove('btn-primary', 'active-tab')
      })
      tab.classList.add('btn-primary', 'active-tab')
      currentLogSource = (tab as HTMLElement).dataset.logSource || 'all'
      renderLogsList()
    })
  })

  // Clear logs
  document.getElementById('btn-clear-logs')?.addEventListener('click', () => {
    allLogs = []
    renderLogsList()
    showToast('Логи очищены', 'info')
  })

  // Export logs
  document.getElementById('btn-export-logs')?.addEventListener('click', () => {
    const text = allLogs.map(l => `[${l.source.toUpperCase()}] ${l.message}`).join('\n')
    const blob = new Blob([text], { type: 'text/plain' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `zapret2-logs-${Date.now()}.txt`
    a.click()
    URL.revokeObjectURL(url)
    showToast('Логи экспортированы', 'success')
  })

  // Real-time winws logs
  window.api.winws.onLog((message: string) => {
    allLogs.push({ source: 'winws', message })
    if (currentLogSource === 'winws' || currentLogSource === 'all') {
      appendLogLine('winws', message)
    }
    updateStats()
  })

  // Real-time DNS query logs
  window.api.dns.onQuery((entry: any) => {
    const message = `[${new Date(entry.timestamp).toLocaleTimeString('ru-RU')}] ${entry.spoofed ? 'SPOOFED' : 'FORWARD'}: ${entry.domain} ${entry.resultIp ? '→ ' + entry.resultIp : ''}`
    allLogs.push({ source: 'dns', message })
    if (currentLogSource === 'dns' || currentLogSource === 'all') {
      appendLogLine('dns', message)
    }
    updateStats()
  })
}

function renderLogsList(): void {
  const terminal = document.getElementById('logs-terminal')
  if (!terminal) return

  const filtered = currentLogSource === 'all'
    ? allLogs
    : allLogs.filter(l => l.source === currentLogSource)

  terminal.innerHTML = filtered.map(l => formatLogLine(l.source, l.message)).join('')
  updateStats()

  const autoscroll = (document.getElementById('log-autoscroll') as HTMLInputElement)?.checked
  if (autoscroll) {
    terminal.scrollTop = terminal.scrollHeight
  }
}

function appendLogLine(source: string, message: string): void {
  const terminal = document.getElementById('logs-terminal')
  if (!terminal) return

  const line = document.createElement('div')
  line.innerHTML = formatLogLine(source, message)
  if (line.firstElementChild) {
    terminal.appendChild(line.firstElementChild)
  }

  const autoscroll = (document.getElementById('log-autoscroll') as HTMLInputElement)?.checked
  if (autoscroll) {
    terminal.scrollTop = terminal.scrollHeight
  }
}

function formatLogLine(source: string, message: string): string {
  let cssClass = 'log-line'
  if (source === 'winws') {
    cssClass += ' log-winws'
  } else if (source === 'dns') {
    cssClass += ' log-dns'
  }

  if (message.includes('ERROR') || message.includes('error') || message.includes('failed')) {
    cssClass += ' log-error'
  } else if (message.includes('WARN') || message.includes('warning')) {
    cssClass += ' log-warn'
  } else if (message.includes('started') || message.includes('running') || message.includes('SPOOFED')) {
    cssClass += ' log-success'
  }

  const sourceBadge = `<span style="opacity:0.5; font-size:11px;">[${source.toUpperCase()}]</span> `
  return `<div class="${cssClass}">${sourceBadge}${escapeHtml(message)}</div>`
}

function updateStats(): void {
  const lineCount = document.getElementById('log-line-count')
  const filterInfo = document.getElementById('log-filter-info')
  if (lineCount) {
    const filtered = currentLogSource === 'all'
      ? allLogs
      : allLogs.filter(l => l.source === currentLogSource)
    lineCount.textContent = `${filtered.length} строк`
  }
  if (filterInfo) {
    filterInfo.textContent = `Источник: ${currentLogSource}`
  }
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}
