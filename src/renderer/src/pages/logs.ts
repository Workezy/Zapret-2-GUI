import { Icons } from '../components/icons'
import { showToast } from '../components/toast'

export function renderLogs(): string {
  return `
    <div class="page active" id="page-logs">
      <div class="page-header">
        <h1 class="page-title"><span class="title-icon" style="color:var(--accent-blue); display:inline-flex; align-items:center;">${Icons.terminal(22)}</span> Журнал событий</h1>
        <p class="page-subtitle">Просмотр логов winws2, TG Proxy, DNS и системных ошибок приложения</p>
      </div>

      <!-- Log Source Tabs -->
      <div class="flex gap-8 mb-16 items-center flex-wrap">
        <button class="btn btn-primary log-tab active-tab" data-log-source="winws" style="display:inline-flex; align-items:center; gap:6px;">
          <span>${Icons.bolt(14)}</span>
          <span>winws2</span>
        </button>
        <button class="btn log-tab" data-log-source="tg" style="display:inline-flex; align-items:center; gap:6px;">
          <span>${Icons.telegram(14)}</span>
          <span>TG Proxy</span>
        </button>
        <button class="btn log-tab" data-log-source="dns" style="display:inline-flex; align-items:center; gap:6px;">
          <span>${Icons.globe(14)}</span>
          <span>DNS Proxy</span>
        </button>
        <button class="btn log-tab" data-log-source="app" style="display:inline-flex; align-items:center; gap:6px;">
          <span>${Icons.info(14)}</span>
          <span>Системные логи</span>
        </button>
        <button class="btn log-tab" data-log-source="all" style="display:inline-flex; align-items:center; gap:6px;">
          <span>${Icons.terminal(14)}</span>
          <span>Все</span>
        </button>
        <div style="flex:1;"></div>
        <button class="btn btn-sm" id="btn-open-logfile" title="Открыть файл app.log в Проводнике Windows" style="display:inline-flex; align-items:center; gap:4px;">
          <span>${Icons.folder(14)}</span>
          <span>Открыть app.log</span>
        </button>
        <button class="btn btn-sm" id="btn-clear-logs" style="display:inline-flex; align-items:center; gap:4px;">
          <span>${Icons.x(12)}</span>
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
        <span id="log-filter-info">Источник: winws2</span>
      </div>
    </div>
  `
}

let currentLogSource = 'winws'
let allLogs: { source: string; message: string }[] = []
let isLogsListenerBound = false

export async function initLogs(): Promise<void> {
  bindLogsGlobalListeners()

  // Load existing logs on page load
  const winwsLogs = (await window.api.winws.getLogs()) || []
  const tgLogs = (await window.api.tgProxy.getLogs()) || []
  const appLogs = (await window.api.appLogger.getLogs()) || []

  // Combine initial logs
  allLogs = [
    ...winwsLogs.map((msg: string) => ({ source: 'winws', message: msg })),
    ...tgLogs.map((msg: string) => ({ source: 'tg', message: msg })),
    ...appLogs.map((msg: string) => ({ source: 'app', message: msg }))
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
      
      const filterInfo = document.getElementById('log-filter-info')
      if (filterInfo) filterInfo.textContent = `Источник: ${currentLogSource}`

      renderLogsList()
    })
  })

  // Clear logs
  document.getElementById('btn-clear-logs')?.addEventListener('click', () => {
    allLogs = []
    window.api.winws.clearLogs()
    window.api.tgProxy.clearLogs()
    window.api.appLogger.clearLogs()
    renderLogsList()
    showToast('Журнал логов очищен', 'info')
  })

  // Open log file in Explorer
  document.getElementById('btn-open-logfile')?.addEventListener('click', async () => {
    await window.api.appLogger.openLogFile()
  })

  // Export logs
  document.getElementById('btn-export-logs')?.addEventListener('click', () => {
    const text = allLogs.map(l => `[${l.source.toUpperCase()}] ${l.message}`).join('\n')
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `zapret2-logs-${Date.now()}.txt`
    a.click()
    URL.revokeObjectURL(url)
    showToast('Логи экспортированы в файл', 'success')
  })
}

const MAX_LOGS = 1000

function pushLogEntry(source: string, message: string): void {
  allLogs.push({ source, message })
  if (allLogs.length > MAX_LOGS) {
    allLogs.splice(0, allLogs.length - MAX_LOGS)
  }
}

function bindLogsGlobalListeners(): void {
  if (isLogsListenerBound) return
  isLogsListenerBound = true

  // Live log listeners
  window.api.winws.onLog((msg: string) => {
    pushLogEntry('winws', msg)
    if (currentLogSource === 'winws' || currentLogSource === 'all') {
      appendLogLine(msg, 'winws')
    }
  })

  window.api.tgProxy.onLog((msg: string) => {
    pushLogEntry('tg', msg)
    if (currentLogSource === 'tg' || currentLogSource === 'all') {
      appendLogLine(msg, 'tg')
    }
  })

  window.api.appLogger.onLog((msg: string) => {
    pushLogEntry('app', msg)
    if (currentLogSource === 'app' || currentLogSource === 'all') {
      appendLogLine(msg, 'app')
    }
  })

  window.api.dns.onQuery((query: any) => {
    const msg = `[DNS] ${query.domain} → ${query.resultIp || 'FORWARD'}`
    pushLogEntry('dns', msg)
    if (currentLogSource === 'dns' || currentLogSource === 'all') {
      appendLogLine(msg, 'dns')
    }
  })
}

function renderLogsList(): void {
  const terminal = document.getElementById('logs-terminal')
  const countEl = document.getElementById('log-line-count')
  if (!terminal) return

  const filtered = currentLogSource === 'all'
    ? allLogs
    : allLogs.filter(l => l.source === currentLogSource)

  if (countEl) countEl.textContent = `${filtered.length} строк`

  if (filtered.length === 0) {
    terminal.innerHTML = `
      <div class="empty-state" style="padding: 60px 0;">
        <div class="empty-icon">${Icons.terminal(40, 'var(--text-muted)')}</div>
        <div class="empty-text">Нет записей в журнале</div>
        <div class="empty-subtext">Логи появятся здесь после запуска служб или возникновения событий</div>
      </div>
    `
    return
  }

  terminal.innerHTML = ''
  filtered.forEach(log => {
    const div = document.createElement('div')
    div.className = 'log-line'
    
    if (log.message.includes('[ERROR]')) div.className += ' log-error'
    else if (log.message.includes('[WARN]')) div.className += ' log-warn'
    else if (log.message.includes('[SYSTEM]')) div.className += ' log-system'
    else if (log.source === 'tg') div.className += ' log-dns'
    else if (log.source === 'dns') div.className += ' log-dns'
    else if (log.source === 'app') div.className += ' log-info'

    div.textContent = log.message
    terminal.appendChild(div)
  })

  const autoscroll = (document.getElementById('log-autoscroll') as HTMLInputElement)?.checked
  if (autoscroll) {
    terminal.scrollTop = terminal.scrollHeight
  }
}

function appendLogLine(line: string, source: string): void {
  const terminal = document.getElementById('logs-terminal')
  const countEl = document.getElementById('log-line-count')
  if (!terminal) return

  const emptyState = terminal.querySelector('.empty-state')
  if (emptyState) terminal.innerHTML = ''

  const div = document.createElement('div')
  div.className = 'log-line'

  if (line.includes('[ERROR]')) div.className += ' log-error'
  else if (line.includes('[WARN]')) div.className += ' log-warn'
  else if (line.includes('[SYSTEM]')) div.className += ' log-system'
  else if (source === 'tg') div.className += ' log-dns'
  else if (source === 'dns') div.className += ' log-dns'
  else if (source === 'app') div.className += ' log-info'

  div.textContent = line
  terminal.appendChild(div)

  const autoscroll = (document.getElementById('log-autoscroll') as HTMLInputElement)?.checked
  if (autoscroll) {
    terminal.scrollTop = terminal.scrollHeight
  }

  const filtered = currentLogSource === 'all'
    ? allLogs
    : allLogs.filter(l => l.source === currentLogSource)
  if (countEl) countEl.textContent = `${filtered.length} строк`

  while (terminal.children.length > 500) {
    terminal.removeChild(terminal.firstChild!)
  }
}
