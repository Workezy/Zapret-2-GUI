import { Icons } from '../components/icons'
import { showToast } from '../components/toast'

export function renderDnsChecker(): string {
  return `
    <div class="page active" id="page-dns-checker">
      <div class="page-header">
        <h1 class="page-title"><span class="title-icon" style="color:var(--accent-blue); display:inline-flex; align-items:center;">${Icons.check(22)}</span> Проверка DNS</h1>
        <p class="page-subtitle">Проверка работоспособности DNS-подмены и сетевой доступности сайтов</p>
      </div>

      <!-- Manual Check -->
      <div class="card mb-16">
        <div class="card-header">
          <span class="card-title" style="display:inline-flex; align-items:center; gap:8px;">${Icons.search(18, 'var(--accent-cyan)')} Ручная проверка домена</span>
        </div>
        <div class="flex gap-12 items-center flex-wrap">
          <div class="input-group" style="flex:2; min-width:200px;">
            <label class="input-label">Домен</label>
            <input type="text" class="input" id="check-domain" placeholder="rutracker.org">
          </div>
          <div class="input-group" style="flex:1; min-width:140px;">
            <label class="input-label">Ожидаемый IP</label>
            <input type="text" class="input" id="check-ip" placeholder="104.21.32.39">
          </div>
          <div style="padding-top:22px;">
            <button class="btn btn-primary" id="btn-check-single">Проверить</button>
          </div>
        </div>

        <!-- Single result -->
        <div id="single-check-result" style="display:none;" class="mt-16"></div>
      </div>

      <!-- Batch Check -->
      <div class="card">
        <div class="card-header">
          <span class="card-title">Проверка всех правил</span>
          <div class="flex gap-8 items-center">
            <span id="check-progress" style="font-size:12px; color:var(--text-muted);"></span>
            <button class="btn btn-primary" id="btn-check-all" style="display:inline-flex; align-items:center; gap:6px;">
              <span>${Icons.refresh(14)}</span>
              <span>Проверить всё</span>
            </button>
          </div>
        </div>

        <div id="check-results-container">
          <div class="empty-state">
            <div class="empty-icon">${Icons.check(40, 'var(--text-muted)')}</div>
            <div class="empty-text">Результатов пока нет</div>
            <div class="empty-subtext">Нажмите "Проверить всё" для проверки всех DNS-правил</div>
          </div>
        </div>
      </div>

      <!-- Legend -->
      <div class="card mt-16">
        <div class="card-header">
          <span class="card-title" style="display:inline-flex; align-items:center; gap:8px;">${Icons.info(18, 'var(--accent-blue)')} Расшифровка статусов</span>
        </div>
        <div class="flex flex-col gap-8" style="font-size:13px;">
          <div class="flex items-center gap-8">
            ${Icons.pulseDot('var(--accent-green)')}
            <span><strong style="color:var(--accent-green);">OK</strong> — DNS-подмена работает, сайт доступен</span>
          </div>
          <div class="flex items-center gap-8">
            ${Icons.pulseDot('#f59e0b')}
            <span><strong style="color:#f59e0b;">DNS OK, HTTP Fail</strong> — DNS-подмена работает, но сайт недоступен по HTTP(S)</span>
          </div>
          <div class="flex items-center gap-8">
            ${Icons.pulseDot('var(--accent-red)')}
            <span><strong style="color:var(--accent-red);">DNS Fail</strong> — DNS-подмена не работает (неправильный IP или DNS-прокси выключен)</span>
          </div>
          <div class="flex items-center gap-8">
            ${Icons.pulseDot('var(--text-muted)')}
            <span><strong style="color:var(--text-muted);">Error</strong> — Не удалось выполнить проверку (сетевая ошибка)</span>
          </div>
        </div>
      </div>
    </div>
  `
}

export async function initDnsChecker(): Promise<void> {
  // Single check
  document.getElementById('btn-check-single')?.addEventListener('click', async () => {
    const domain = (document.getElementById('check-domain') as HTMLInputElement)?.value?.trim()
    const ip = (document.getElementById('check-ip') as HTMLInputElement)?.value?.trim()

    if (!domain) {
      showToast('Введите домен', 'warning')
      return
    }
    if (!ip) {
      showToast('Введите ожидаемый IP', 'warning')
      return
    }

    const resultContainer = document.getElementById('single-check-result')!
    resultContainer.style.display = 'block'
    resultContainer.innerHTML = '<div class="flex items-center gap-8"><div class="spinner"></div> Проверяем...</div>'

    const result = await window.api.dnsChecker.checkDomain(domain, ip)
    resultContainer.innerHTML = renderCheckResult(result)
  })

  // Check all
  document.getElementById('btn-check-all')?.addEventListener('click', async () => {
    const container = document.getElementById('check-results-container')!
    const progress = document.getElementById('check-progress')!
    const btn = document.getElementById('btn-check-all') as HTMLButtonElement

    btn.disabled = true
    btn.innerHTML = '<div class="spinner" style="width:14px;height:14px;"></div> Проверяем...'
    container.innerHTML = '<div class="flex items-center gap-8 justify-center" style="padding:32px;"><div class="spinner"></div> Проверка запущена...</div>'

    try {
      const results = await window.api.dnsChecker.checkAll()
      
      if (results.length === 0) {
        container.innerHTML = `
          <div class="empty-state">
            <div class="empty-icon">${Icons.globe(40, 'var(--text-muted)')}</div>
            <div class="empty-text">Нет активных DNS-правил</div>
            <div class="empty-subtext">Добавьте правила в разделе "DNS Подмена"</div>
          </div>
        `
      } else {
        const okCount = results.filter((r: any) => r.status === 'ok').length
        const warnCount = results.filter((r: any) => r.status === 'dns_ok_http_fail').length
        const failCount = results.filter((r: any) => r.status === 'dns_fail' || r.status === 'error').length

        progress.textContent = `Успешно: ${okCount} | Предупреждения: ${warnCount} | Ошибки: ${failCount}`

        container.innerHTML = `
          <div class="table-container">
            <table>
              <thead>
                <tr>
                  <th>Статус</th>
                  <th>Домен</th>
                  <th>Ожидаемый IP</th>
                  <th>Наш DNS</th>
                  <th>Оригинальный IP</th>
                  <th>HTTP</th>
                  <th>Детали</th>
                </tr>
              </thead>
              <tbody>
                ${results.map((r: any) => renderCheckRow(r)).join('')}
              </tbody>
            </table>
          </div>
        `
      }
    } catch (error: any) {
      container.innerHTML = `<div style="color:var(--accent-red); padding:16px;">Ошибка: ${error.message}</div>`
    }

    btn.disabled = false
    btn.innerHTML = `<span>${Icons.refresh(14)}</span> <span>Проверить всё</span>`
  })
}

function renderCheckResult(r: any): string {
  const statusClass = getStatusClass(r.status)
  const statusText = getStatusText(r.status)

  return `
    <div class="card" style="background: var(--bg-tertiary); padding: 14px;">
      <div class="flex items-center justify-between">
        <div class="flex items-center gap-12">
          ${getStatusDot(r.status)}
          <div>
            <div style="font-weight:600; font-size:15px;" class="mono">${r.domain}</div>
            <div class="check-status ${statusClass}" style="margin-top:4px;">${statusText}</div>
          </div>
        </div>
        <div style="text-align:right; font-size:12px;">
          <div>Ожидаемый: <span class="mono">${r.expectedIp}</span></div>
          <div>Наш DNS: <span class="mono" style="color:${r.dnsMatch ? 'var(--accent-green)' : 'var(--accent-red)'};">${r.resolvedIp || '—'}</span></div>
          <div>Оригинальный: <span class="mono">${r.originalIp || '—'}</span></div>
          ${r.httpStatus ? `<div>HTTP: <span class="mono">${r.httpStatus}</span></div>` : ''}
          ${r.error ? `<div style="color:var(--accent-red);">${r.error}</div>` : ''}
        </div>
      </div>
    </div>
  `
}

function renderCheckRow(r: any): string {
  return `
    <tr>
      <td>${getStatusDot(r.status)}</td>
      <td><span class="mono">${r.domain}</span></td>
      <td><span class="mono">${r.expectedIp}</span></td>
      <td><span class="mono" style="color:${r.dnsMatch ? 'var(--accent-green)' : 'var(--accent-red)'};">${r.resolvedIp || '—'}</span></td>
      <td><span class="mono">${r.originalIp || '—'}</span></td>
      <td>${r.httpStatus ? `<span class="badge ${r.httpOk ? 'badge-success' : 'badge-warning'}">${r.httpStatus}</span>` : '<span class="badge badge-danger">—</span>'}</td>
      <td style="font-size:12px; color:var(--text-muted); max-width:200px; overflow:hidden; text-overflow:ellipsis;">${r.error || '—'}</td>
    </tr>
  `
}

function getStatusDot(status: string): string {
  switch (status) {
    case 'ok': return Icons.pulseDot('var(--accent-green)')
    case 'dns_ok_http_fail': return Icons.pulseDot('#f59e0b')
    case 'dns_fail': return Icons.pulseDot('var(--accent-red)')
    default: return Icons.pulseDot('var(--text-muted)')
  }
}

function getStatusText(status: string): string {
  switch (status) {
    case 'ok': return 'DNS OK, HTTP OK'
    case 'dns_ok_http_fail': return 'DNS OK, HTTP Fail'
    case 'dns_fail': return 'DNS Fail'
    default: return 'Ошибка'
  }
}

function getStatusClass(status: string): string {
  switch (status) {
    case 'ok': return 'ok'
    case 'dns_ok_http_fail': return 'warning'
    case 'dns_fail': return 'error'
    default: return 'pending'
  }
}
