import { Icons } from '../components/icons'
import { showToast } from '../components/toast'

export function renderDashboard(): string {
  return `
    <div class="page active" id="page-dashboard">
      <div class="page-header">
        <h1 class="page-title"><span class="title-icon" style="color:var(--accent-blue); display:inline-flex; align-items:center;">${Icons.bolt(22)}</span> Dashboard</h1>
        <p class="page-subtitle">Панель управления сетевыми службами, TG Proxy и мониторинг</p>
      </div>

      <!-- Core Engine Services Grid (WinWS2 & DNS) -->
      <div class="card-grid card-grid-2 mb-16">
        <!-- WinWS2 Control -->
        <div class="service-block" id="winws-service">
          <button class="power-toggle" id="winws-toggle" title="Запустить / Остановить winws2">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round">
              <path d="M18.36 6.64a9 9 0 1 1-12.73 0"/>
              <line x1="12" y1="2" x2="12" y2="12"/>
            </svg>
          </button>
          <div class="service-info">
            <div class="service-name">winws2 <span class="badge badge-danger" id="winws-badge">Остановлен</span></div>
            <div class="service-desc">Драйвер WinDivert и движок десинхронизации пакетов</div>
            <div class="service-meta" id="winws-meta">
              <span class="service-meta-item" id="winws-active-strat">Стратегия: <strong>—</strong></span>
              <span class="service-meta-item" id="winws-pid"></span>
            </div>
          </div>
        </div>

        <!-- DNS Proxy Control -->
        <div class="service-block" id="dns-service">
          <button class="power-toggle" id="dns-toggle" title="Запустить / Остановить DNS-прокси">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round">
              <circle cx="12" cy="12" r="10"/>
              <path d="M2 12h20"/>
              <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>
            </svg>
          </button>
          <div class="service-info">
            <div class="service-name">DNS Proxy <span class="badge badge-danger" id="dns-badge">Остановлен</span></div>
            <div class="service-desc">Локальный DNS-сервер для перенаправления ответов</div>
            <div class="service-meta" id="dns-meta">
              <span class="service-meta-item" id="dns-addr">127.0.0.1:53</span>
            </div>
          </div>
        </div>
      </div>

      <!-- Dedicated TG Proxy Section (Flowseal tg-ws-proxy) -->
      <div class="card mb-16" style="background: linear-gradient(135deg, rgba(0, 212, 255, 0.04) 0%, rgba(30, 41, 59, 0.5) 100%); border-color: rgba(0, 212, 255, 0.22);">
        <div class="service-block" id="tg-service" style="border:none; background:transparent; padding:4px 8px; box-shadow:none; margin-bottom:14px;">
          <button class="power-toggle" id="tg-toggle" title="Запустить / Остановить TG Proxy">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
              <line x1="22" y1="2" x2="11" y2="13"/>
              <polygon points="22 2 15 22 11 13 2 9 22 2"/>
            </svg>
          </button>
          <div class="service-info">
            <div class="flex items-center gap-8 flex-wrap">
              <div class="service-name" style="margin-bottom:0; display:flex; align-items:center; gap:8px;">
                <span style="color:#00d4ff; display:inline-flex;">${Icons.telegram(20)}</span>
                <span>TG Proxy</span>
              </div>
              <span class="badge badge-danger" id="tg-badge">Остановлен</span>
            </div>
            <div class="service-desc" style="margin-top:4px;">Локальный MTProto WebSocket мост для стабильного подключения Telegram</div>
            <div class="service-meta" id="tg-meta" style="margin-top:6px;">
              <span class="service-meta-item">Адрес: <strong id="tg-addr">127.0.0.1:1443</strong></span>
              <span class="service-meta-item" id="tg-pid"></span>
            </div>
          </div>
          <div class="flex items-center flex-shrink-0" id="tg-actions" style="margin-left:auto; gap:12px; padding-right:8px;">
            <button class="btn btn-primary" id="btn-tg-connect" style="display:inline-flex; align-items:center; gap:6px;">
              ${Icons.telegram(14)}
              <span>Подключить к Telegram</span>
            </button>
            <button class="btn" id="btn-tg-copy" title="Скопировать MTProto ссылку" style="display:inline-flex; align-items:center; gap:6px;">
              ${Icons.copy(14)}
              <span>Ссылка</span>
            </button>
          </div>
        </div>

        <div class="divider" style="margin:12px 0;"></div>

        <!-- Express Guide for TG Proxy -->
        <div style="background: rgba(15, 23, 42, 0.45); border: 1px solid rgba(255,255,255,0.06); border-radius: 8px; padding: 14px;">
          <div style="font-size: 13px; font-weight: 600; color: var(--accent-blue); margin-bottom: 8px; display:flex; align-items:center; gap:6px;">
            <span>${Icons.info(14)}</span>
            <span>Как подключить Telegram к TG Proxy:</span>
          </div>
          <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 12px; font-size: 12px; color: var(--text-secondary);">
            <div style="padding: 8px 10px; background: rgba(255,255,255,0.02); border-radius: 6px; border: 1px solid rgba(255,255,255,0.04);">
              <strong style="color:var(--text-primary); display:block; margin-bottom:2px;">1. В 1 клик (Desktop)</strong>
              Нажмите кнопку <em>«Подключить к Telegram»</em> выше. Telegram автоматически откроет окно добавления прокси.
            </div>
            <div style="padding: 8px 10px; background: rgba(255,255,255,0.02); border-radius: 6px; border: 1px solid rgba(255,255,255,0.04);">
              <strong style="color:var(--text-primary); display:block; margin-bottom:2px;">2. Вручную / С телефона</strong>
              В Telegram: <em>Настройки → Продвинутые настройки → Тип соединения → Добавить прокси → MTProto</em> (Сервер: <code>127.0.0.1</code>, Порт: <code>1443</code>).
            </div>
            <div style="padding: 8px 10px; background: rgba(255,255,255,0.02); border-radius: 6px; border: 1px solid rgba(255,255,255,0.04);">
              <strong style="color:var(--text-primary); display:block; margin-bottom:2px;">3. Готово</strong>
              Включите прокси. Все медиафайлы, каналы и звонки маршрутизируются через защищенный WebSocket-туннель.
            </div>
          </div>
        </div>
      </div>

      <!-- Stats Grid -->
      <div class="card-grid card-grid-4 mb-16">
        <div class="stat-card">
          <div class="stat-label">DNS Запросов</div>
          <div class="stat-value blue" id="stat-dns-total">0</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Подменено DNS</div>
          <div class="stat-value green" id="stat-dns-spoofed">0</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">TG Proxy</div>
          <div class="stat-value purple" id="stat-tg-status">Выкл</div>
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
        <div class="terminal" id="dashboard-terminal" style="max-height: 240px; min-height: 140px;">
          <div class="log-line log-system">Добро пожаловать в Zapret-2 GUI</div>
          <div class="log-line log-system">Нажмите на кнопку питания чтобы запустить winws2 или TG Proxy</div>
        </div>
      </div>
    </div>
  `
}

let uptimeInterval: ReturnType<typeof setInterval> | null = null
let isWinwsToggling = false
let isDnsToggling = false
let isTgToggling = false
let isDashboardEventsBound = false

export function initDashboard(): void {
  stopUptimeTimer()
  bindDashboardGlobalEvents()

  const winwsToggle = document.getElementById('winws-toggle')
  const dnsToggle = document.getElementById('dns-toggle')
  const tgToggle = document.getElementById('tg-toggle')
  const tgConnectBtn = document.getElementById('btn-tg-connect')
  const tgCopyBtn = document.getElementById('btn-tg-copy')

  // WinWS toggle
  winwsToggle?.addEventListener('click', async () => {
    if (isWinwsToggling) return
    isWinwsToggling = true
    winwsToggle.style.opacity = '0.6'
    winwsToggle.style.pointerEvents = 'none'

    try {
      const status = await window.api.winws.getStatus()
      if (status.running) {
        await window.api.winws.stop()
        showToast('winws2 остановлен', 'info')
      } else {
        const res = await window.api.winws.start()
        if (res.success) {
          showToast('winws2 успешно запущен', 'success')
        } else {
          showToast(res.error || 'Ошибка запуска winws2', 'error')
        }
      }
    } catch (e: any) {
      showToast(e.message, 'error')
    } finally {
      isWinwsToggling = false
      winwsToggle.style.opacity = '1'
      winwsToggle.style.pointerEvents = 'auto'
    }
  })

  // DNS toggle
  dnsToggle?.addEventListener('click', async () => {
    if (isDnsToggling) return
    isDnsToggling = true
    dnsToggle.style.opacity = '0.6'
    dnsToggle.style.pointerEvents = 'none'

    try {
      const status = await window.api.dns.getStatus()
      if (status.running) {
        await window.api.dns.stop()
        showToast('DNS Proxy остановлен', 'info')
      } else {
        const res = await window.api.dns.start()
        if (res.success) {
          showToast('DNS Proxy запущен на порту 53', 'success')
        } else {
          showToast(res.error || 'Ошибка запуска DNS', 'error')
        }
      }
    } catch (e: any) {
      showToast(e.message, 'error')
    } finally {
      isDnsToggling = false
      dnsToggle.style.opacity = '1'
      dnsToggle.style.pointerEvents = 'auto'
    }
  })

  // TG Proxy toggle
  tgToggle?.addEventListener('click', async () => {
    if (isTgToggling) return
    isTgToggling = true
    tgToggle.style.opacity = '0.6'
    tgToggle.style.pointerEvents = 'none'

    try {
      const status = await window.api.tgProxy.getStatus()
      if (status.running) {
        await window.api.tgProxy.stop()
        showToast('TG Proxy остановлен', 'info')
      } else {
        const res = await window.api.tgProxy.start()
        if (res.success) {
          const freshStatus = await window.api.tgProxy.getStatus()
          showToast(`TG Proxy запущен на порту ${freshStatus.port || 1443}`, 'success')
        } else {
          showToast(res.error || 'Ошибка запуска TG Proxy', 'error')
        }
      }
    } catch (e: any) {
      showToast(e.message, 'error')
    } finally {
      isTgToggling = false
      tgToggle.style.opacity = '1'
      tgToggle.style.pointerEvents = 'auto'
    }
  })

  // TG Connect in Telegram
  tgConnectBtn?.addEventListener('click', async () => {
    const status = await window.api.tgProxy.getStatus()
    if (status.link) {
      window.api.system.openExternal(status.link)
      showToast('Открытие ссылки в приложении Telegram...', 'info')
    }
  })

  // TG Copy link
  tgCopyBtn?.addEventListener('click', async () => {
    const status = await window.api.tgProxy.getStatus()
    if (status.link) {
      navigator.clipboard.writeText(status.link)
      showToast('Ссылка скопирована в буфер обмена', 'success')
    }
  })

  // Clear logs button
  document.getElementById('btn-clear-dash-logs')?.addEventListener('click', () => {
    const term = document.getElementById('dashboard-terminal')
    if (term) term.innerHTML = '<div class="log-line log-system">Журнал очищен</div>'
    window.api.winws.clearLogs()
    window.api.tgProxy.clearLogs()
  })

  // Initial UI refresh
  refreshDashboard()
}

function bindDashboardGlobalEvents(): void {
  if (isDashboardEventsBound) return
  isDashboardEventsBound = true

  window.api.winws.onStatusChange((status: any) => updateWinwsUI(status))
  window.api.winws.onLog((log: string) => appendLog(log))

  window.api.dns.onStatusChange((status: any) => updateDnsUI(status))
  window.api.dns.onQuery(() => updateDnsStats())

  window.api.tgProxy.onStatusChange((status: any) => updateTgProxyUI(status))
  window.api.tgProxy.onLog((log: string) => appendLog(log))
}

async function refreshDashboard(): Promise<void> {
  const winwsStatus = await window.api.winws.getStatus()
  updateWinwsUI(winwsStatus)

  const dnsStatus = await window.api.dns.getStatus()
  updateDnsUI(dnsStatus)

  const tgStatus = await window.api.tgProxy.getStatus()
  updateTgProxyUI(tgStatus)

  // Active strategy
  const activeStratId = await window.api.strategies.getActive()
  if (activeStratId) {
    const strat = await window.api.strategies.getById(activeStratId)
    const el = document.getElementById('winws-active-strat')
    if (el && strat) el.innerHTML = `Стратегия: <strong>${strat.name}</strong>`
  }

  // Load existing logs
  const logs = await window.api.winws.getLogs()
  if (logs && logs.length > 0) {
    const term = document.getElementById('dashboard-terminal')
    if (term) {
      term.innerHTML = ''
      for (const l of logs.slice(-30)) {
        appendLog(l)
      }
    }
  }
}

function updateWinwsUI(status: any): void {
  const service = document.getElementById('winws-service')
  const badge = document.getElementById('winws-badge')
  const pid = document.getElementById('winws-pid')
  const toggle = document.getElementById('winws-toggle')

  if (status.running) {
    service?.classList.add('active')
    toggle?.classList.add('active')
    if (badge) {
      badge.className = 'badge badge-success'
      badge.textContent = 'Активен'
    }
    if (pid && status.pid) {
      pid.textContent = `PID: ${status.pid}`
    }
    startUptimeTimer(status.uptime || 0)
  } else {
    service?.classList.remove('active')
    toggle?.classList.remove('active')
    if (badge) {
      badge.className = 'badge badge-danger'
      badge.textContent = 'Остановлен'
    }
    if (pid) pid.textContent = ''
    stopUptimeTimer()
  }
}

function updateDnsUI(status: any): void {
  const service = document.getElementById('dns-service')
  const badge = document.getElementById('dns-badge')
  const toggle = document.getElementById('dns-toggle')

  if (status.running) {
    service?.classList.add('active')
    toggle?.classList.add('active')
    if (badge) {
      badge.className = 'badge badge-success'
      badge.textContent = 'Активен'
    }
  } else {
    service?.classList.remove('active')
    toggle?.classList.remove('active')
    if (badge) {
      badge.className = 'badge badge-danger'
      badge.textContent = 'Остановлен'
    }
  }
}

function updateTgProxyUI(status: any): void {
  const service = document.getElementById('tg-service')
  const badge = document.getElementById('tg-badge')
  const addr = document.getElementById('tg-addr')
  const pid = document.getElementById('tg-pid')
  const toggle = document.getElementById('tg-toggle')
  const statTg = document.getElementById('stat-tg-status')

  if (addr) addr.textContent = `${status.host}:${status.port}`

  if (status.running) {
    service?.classList.add('active')
    toggle?.classList.add('active')
    if (badge) {
      badge.className = 'badge badge-success'
      badge.textContent = 'Активен'
    }
    if (pid && status.pid) {
      pid.textContent = `PID: ${status.pid}`
    }
    if (statTg) {
      statTg.textContent = 'Онлайн'
      statTg.className = 'stat-value green'
    }
  } else {
    service?.classList.remove('active')
    toggle?.classList.remove('active')
    if (badge) {
      badge.className = 'badge badge-danger'
      badge.textContent = 'Остановлен'
    }
    if (pid) pid.textContent = ''
    if (statTg) {
      statTg.textContent = 'Выкл'
      statTg.className = 'stat-value purple'
    }
  }
}

async function updateDnsStats(): Promise<void> {
  const status = await window.api.dns.getStatus()
  const total = document.getElementById('stat-dns-total')
  const spoofed = document.getElementById('stat-dns-spoofed')

  if (total) total.textContent = String(status.queriesTotal || 0)
  if (spoofed) spoofed.textContent = String(status.queriesSpoofed || 0)
}

function appendLog(line: string): void {
  const term = document.getElementById('dashboard-terminal')
  if (!term) return

  const div = document.createElement('div')
  div.className = 'log-line'

  if (line.includes('[ERROR]')) div.className += ' log-error'
  else if (line.includes('[WARN]')) div.className += ' log-warn'
  else if (line.includes('[SYSTEM]')) div.className += ' log-system'
  else if (line.includes('[TG]')) div.className += ' log-dns'
  else if (line.includes('[DNS]')) div.className += ' log-dns'

  div.textContent = line
  term.appendChild(div)
  term.scrollTop = term.scrollHeight

  while (term.children.length > 100) {
    term.removeChild(term.firstChild!)
  }
}

function startUptimeTimer(initialSeconds: number): void {
  stopUptimeTimer()
  let seconds = initialSeconds

  const el = document.getElementById('stat-uptime')
  const format = (sec: number) => {
    const h = Math.floor(sec / 3600)
    const m = Math.floor((sec % 3600) / 60)
    const s = sec % 60
    return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`
  }

  if (el) el.textContent = format(seconds)

  uptimeInterval = setInterval(() => {
    seconds++
    if (el) el.textContent = format(seconds)
  }, 1000)
}

function stopUptimeTimer(): void {
  if (uptimeInterval) {
    clearInterval(uptimeInterval)
    uptimeInterval = null
  }
  const el = document.getElementById('stat-uptime')
  if (el) el.textContent = '--:--'
}
