import { Icons } from '../components/icons'
import { showToast } from '../components/toast'

export function renderDashboard(): string {
  return `
    <div class="page active" id="page-dashboard">
      <div class="page-header">
        <h1 class="page-title"><span class="title-icon" style="color:var(--accent-blue); display:inline-flex; align-items:center;">${Icons.bolt(22)}</span> Dashboard</h1>
        <p class="page-subtitle">Панель управления и мониторинг активных служб</p>
      </div>

      <!-- Service Controls -->
      <div class="card-grid card-grid-2 mb-16">
        <!-- WinWS2 Control -->
        <div class="service-block" id="winws-service">
          <button class="power-toggle" id="winws-toggle" title="Запустить/Остановить winws2">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round">
              <path d="M18.36 6.64a9 9 0 1 1-12.73 0"/>
              <line x1="12" y1="2" x2="12" y2="12"/>
            </svg>
          </button>
          <div class="service-info">
            <div class="service-name">winws2 <span class="badge badge-danger" id="winws-badge">Остановлен</span></div>
            <div class="service-desc">Сетевой движок десинхронизации и обработки пакетов</div>
            <div class="service-meta" id="winws-meta">
              <span class="service-meta-item" id="winws-active-strat">Стратегия: <strong>—</strong></span>
              <span class="service-meta-item" id="winws-pid"></span>
            </div>
          </div>
        </div>

        <!-- DNS Proxy Control -->
        <div class="service-block" id="dns-service">
          <button class="power-toggle" id="dns-toggle" title="Запустить/Остановить DNS-прокси">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round">
              <circle cx="12" cy="12" r="10"/>
              <path d="M2 12h20"/>
              <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>
            </svg>
          </button>
          <div class="service-info">
            <div class="service-name">DNS Proxy <span class="badge badge-danger" id="dns-badge">Остановлен</span></div>
            <div class="service-desc">Локальный DNS-прокси для подмены ответов</div>
            <div class="service-meta" id="dns-meta">
              <span class="service-meta-item" id="dns-addr">127.0.0.1:53</span>
            </div>
          </div>
        </div>
      </div>

      <!-- Stats -->
      <div class="card-grid card-grid-4 mb-16">
        <div class="stat-card">
          <div class="stat-label">DNS Запросов</div>
          <div class="stat-value blue" id="stat-dns-total">0</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Подменено</div>
          <div class="stat-value green" id="stat-dns-spoofed">0</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Пропущено</div>
          <div class="stat-value purple" id="stat-dns-passed">0</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Время работы</div>
          <div class="stat-value orange" id="stat-uptime">--:--</div>
        </div>
      </div>

      <!-- Recent Logs -->
      <div class="card">
        <div class="card-header">
          <span class="card-title" style="display:inline-flex; align-items:center; gap:8px;">${Icons.terminal(18, 'var(--accent-blue)')} Последние события</span>
          <button class="btn btn-sm" id="btn-clear-dash-logs">Очистить</button>
        </div>
        <div class="terminal" id="dashboard-terminal" style="max-height: 280px; min-height: 160px;">
          <div class="log-line log-system">Добро пожаловать в zapret2 GUI</div>
          <div class="log-line log-system">Нажмите на кнопку питания чтобы запустить winws2</div>
        </div>
      </div>
    </div>
  `
}

let uptimeInterval: ReturnType<typeof setInterval> | null = null
let isWinwsToggling = false
let isDnsToggling = false

export function initDashboard(): void {
  const winwsToggle = document.getElementById('winws-toggle')
  const dnsToggle = document.getElementById('dns-toggle')

  winwsToggle?.addEventListener('click', async () => {
    if (isWinwsToggling) return
    isWinwsToggling = true
    winwsToggle.style.opacity = '0.6'
    winwsToggle.style.pointerEvents = 'none'

    try {
      const status = await window.api.winws.status()
      if (status.running) {
        const result = await window.api.winws.stop()
        if (result.success) {
          showToast('winws2 остановлен', 'success')
        } else {
          showToast(`Ошибка: ${result.error}`, 'error')
        }
      } else {
        const result = await window.api.winws.start()
        if (result.success) {
          showToast('winws2 успешно запущен', 'success')
        } else {
          showToast(`Ошибка: ${result.error}`, 'error')
        }
      }
    } finally {
      isWinwsToggling = false
      winwsToggle.style.opacity = '1'
      winwsToggle.style.pointerEvents = 'auto'
      refreshStatus()
    }
  })

  dnsToggle?.addEventListener('click', async () => {
    if (isDnsToggling) return
    isDnsToggling = true
    dnsToggle.style.opacity = '0.6'
    dnsToggle.style.pointerEvents = 'none'

    try {
      const status = await window.api.dns.status()
      if (status.running) {
        const result = await window.api.dns.stop()
        if (result.success) {
          showToast('DNS-прокси остановлен', 'success')
        } else {
          showToast(`Ошибка: ${result.error}`, 'error')
        }
      } else {
        const result = await window.api.dns.start()
        if (result.success) {
          showToast('DNS-прокси запущен', 'success')
        } else {
          showToast(`Ошибка: ${result.error}`, 'error')
        }
      }
    } finally {
      isDnsToggling = false
      dnsToggle.style.opacity = '1'
      dnsToggle.style.pointerEvents = 'auto'
      refreshStatus()
    }
  })

  document.getElementById('btn-clear-dash-logs')?.addEventListener('click', () => {
    const terminal = document.getElementById('dashboard-terminal')
    if (terminal) terminal.innerHTML = ''
  })

  // Subscribe to log events
  window.api.winws.onLog((msg: string) => {
    appendLog(msg, 'winws')
  })

  window.api.dns.onLog((msg: string) => {
    appendLog(msg, 'dns')
  })

  // Subscribe to status changes
  window.api.winws.onStatusChange((status: any) => {
    updateWinwsUI(status)
  })

  window.api.dns.onStatusChange((status: any) => {
    updateDnsUI(status)
  })

  // DNS stats
  window.api.dns.onStats((stats: any) => {
    const el = (id: string) => document.getElementById(id)
    if (el('stat-dns-total')) el('stat-dns-total')!.textContent = String(stats.totalQueries)
    if (el('stat-dns-spoofed')) el('stat-dns-spoofed')!.textContent = String(stats.spoofedQueries)
    if (el('stat-dns-passed')) el('stat-dns-passed')!.textContent = String(stats.passedQueries)
  })

  // Initial state
  refreshStatus()

  // Uptime ticker
  if (uptimeInterval) clearInterval(uptimeInterval)
  uptimeInterval = setInterval(updateUptime, 1000)
}

async function refreshStatus(): Promise<void> {
  const winwsStatus = await window.api.winws.status()
  updateWinwsUI(winwsStatus)

  const dnsStatus = await window.api.dns.status()
  updateDnsUI(dnsStatus)

  // Active strategy name
  const activeId = await window.api.strategies.getActive()
  const strategies = await window.api.strategies.getAll()
  const activeStrat = strategies.find((s: any) => s.id === activeId)
  const stratEl = document.getElementById('winws-active-strat')
  if (stratEl) {
    stratEl.innerHTML = `Стратегия: <strong>${activeStrat ? activeStrat.name : 'По умолчанию'}</strong>`
  }

  const dnsStats = await window.api.dns.stats()
  const el = (id: string) => document.getElementById(id)
  if (el('stat-dns-total')) el('stat-dns-total')!.textContent = String(dnsStats.totalQueries)
  if (el('stat-dns-spoofed')) el('stat-dns-spoofed')!.textContent = String(dnsStats.spoofedQueries)
  if (el('stat-dns-passed')) el('stat-dns-passed')!.textContent = String(dnsStats.passedQueries)
}

function updateWinwsUI(status: any): void {
  const toggle = document.getElementById('winws-toggle')
  const badge = document.getElementById('winws-badge')
  const pidEl = document.getElementById('winws-pid')

  if (toggle) toggle.classList.toggle('active', status.running)
  if (badge) {
    badge.textContent = status.running ? 'Работает' : 'Остановлен'
    badge.className = `badge ${status.running ? 'badge-success' : 'badge-danger'}`
  }
  if (pidEl) pidEl.textContent = status.pid ? `PID: ${status.pid}` : ''
}

function updateDnsUI(status: any): void {
  const toggle = document.getElementById('dns-toggle')
  const badge = document.getElementById('dns-badge')

  if (toggle) toggle.classList.toggle('active', status.running)
  if (badge) {
    badge.textContent = status.running ? 'Работает' : 'Остановлен'
    badge.className = `badge ${status.running ? 'badge-success' : 'badge-danger'}`
  }
}

async function updateUptime(): Promise<void> {
  const status = await window.api.winws.status()
  const el = document.getElementById('stat-uptime')
  if (!el) return

  if (status.uptime !== null) {
    const h = Math.floor(status.uptime / 3600)
    const m = Math.floor((status.uptime % 3600) / 60)
    const s = status.uptime % 60
    el.textContent = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
  } else {
    el.textContent = '--:--'
  }
}

function appendLog(msg: string, source: string): void {
  const terminal = document.getElementById('dashboard-terminal')
  if (!terminal) return

  const line = document.createElement('div')
  line.className = 'log-line'

  if (msg.includes('[ERR]') || msg.includes('[ERROR]')) {
    line.classList.add('log-error')
  } else if (msg.includes('[SYSTEM]')) {
    line.classList.add('log-system')
  } else if (msg.includes('SPOOFED')) {
    line.classList.add('log-success')
  } else if (msg.includes('FORWARD')) {
    line.classList.add('log-info')
  }

  const prefix = source === 'winws' ? '[WS] ' : '[DNS] '
  line.textContent = prefix + msg
  terminal.appendChild(line)

  // Cap DOM children at 250 to keep UI 100% smooth and responsive
  while (terminal.childNodes.length > 250) {
    terminal.removeChild(terminal.firstChild!)
  }
  terminal.scrollTop = terminal.scrollHeight
}
