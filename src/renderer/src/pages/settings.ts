import { Icons } from '../components/icons'
import { showToast } from '../components/toast'
import appIconSrc from '../assets/icon.png'

export function renderSettings(): string {
  return `
    <div class="page active" id="page-settings">
      <div class="page-header">
        <h1 class="page-title"><span class="title-icon" style="color:var(--accent-blue); display:inline-flex; align-items:center;">${Icons.settings(22)}</span> Настройки приложения</h1>
        <p class="page-subtitle">Параметры запуска, автозапуск, TG Proxy и проверка обновлений</p>
      </div>

      <!-- General Settings -->
      <div class="card mb-16">
        <div class="card-header">
          <span class="card-title" style="display:inline-flex; align-items:center; gap:8px;">${Icons.settings(18, 'var(--accent-blue)')} Основные параметры</span>
        </div>

        <div class="form-row">
          <div class="input-group">
            <label class="input-label">DNS-сервер по умолчанию (Upstream)</label>
            <input type="text" class="input" id="setting-upstream-dns" placeholder="8.8.8.8">
            <span class="input-hint">Используется встроенным DNS-прокси для всех стандартных доменов</span>
          </div>
        </div>

        <div class="divider"></div>

        <div class="flex flex-col gap-12">
          <!-- Windows Elevated Autostart -->
          <label class="flex items-center gap-8" style="cursor:pointer; font-size:13px; color:var(--text-primary);">
            <input type="checkbox" id="setting-windows-autostart" style="width:16px; height:16px; cursor:pointer;">
            <span>Запуск приложения при входе в Windows (<strong>с правами администратора</strong>)</span>
          </label>
          <span class="input-hint" style="margin-left:24px; margin-top:-6px;">Создает задачу в Планировщике Windows (Task Scheduler) для бесшумного запуска без окон UAC</span>

          <label class="flex items-center gap-8 mt-4" style="cursor:pointer; font-size:13px; color:var(--text-primary);">
            <input type="checkbox" id="setting-auto-winws" style="width:16px; height:16px; cursor:pointer;">
            <span>Автоматически запускать <strong>winws2</strong> при старте приложения</span>
          </label>

          <label class="flex items-center gap-8" style="cursor:pointer; font-size:13px; color:var(--text-primary);">
            <input type="checkbox" id="setting-auto-dns" style="width:16px; height:16px; cursor:pointer;">
            <span>Автоматически запускать <strong>DNS Proxy</strong> при старте</span>
          </label>

          <label class="flex items-center gap-8" style="cursor:pointer; font-size:13px; color:var(--text-primary);">
            <input type="checkbox" id="setting-auto-tgproxy" style="width:16px; height:16px; cursor:pointer;">
            <span>Автоматически запускать <strong>TG Proxy (Telegram)</strong> при старте</span>
          </label>

          <label class="flex items-center gap-8" style="cursor:pointer; font-size:13px; color:var(--text-primary);">
            <input type="checkbox" id="setting-minimize-tray" style="width:16px; height:16px; cursor:pointer;">
            <span>Сворачивать в системный трей Windows при закрытии окна</span>
          </label>
        </div>

        <div class="form-actions mt-16">
          <button class="btn btn-primary" id="btn-save-settings">Сохранить настройки</button>
        </div>
      </div>

      <!-- TG Proxy Settings (Flowseal tg-ws-proxy) -->
      <div class="card mb-16">
        <div class="card-header">
          <span class="card-title" style="display:inline-flex; align-items:center; gap:8px;">
            <span style="color:var(--accent-blue); display:inline-flex;">${Icons.telegram(18)}</span>
            <span>Параметры TG Proxy (Telegram)</span>
          </span>
        </div>

        <div class="form-row">
          <div class="input-group">
            <label class="input-label">Локальный порт</label>
            <input type="number" class="input" id="setting-tg-port" placeholder="1443" min="1" max="65535">
            <span class="input-hint">Порт для локального MTProto WebSocket прокси</span>
          </div>
          <div class="input-group">
            <label class="input-label">Секретный ключ (Hex 32 символа)</label>
            <div class="flex gap-8">
              <input type="text" class="input mono" id="setting-tg-secret" placeholder="Секретный ключ..." readonly>
              <button class="btn" id="btn-regenerate-tg-secret" title="Сгенерировать новый ключ">Сгенерировать</button>
            </div>
            <span class="input-hint">Используется Telegram клиентом для шифрования соединения</span>
          </div>
        </div>
      </div>

      <!-- Auto Updater Section (GitHub Releases) -->
      <div class="card mb-16">
        <div class="card-header">
          <span class="card-title" style="display:inline-flex; align-items:center; gap:8px;">
            <span style="color:var(--accent-blue); display:inline-flex;">${Icons.refresh(18)}</span>
            <span>Обновление приложения</span>
          </span>
          <button class="btn btn-sm" id="btn-check-updates" style="display:inline-flex; align-items:center; gap:6px;">
            <span id="update-spinner" class="spinner" style="display:none; width:12px; height:12px;"></span>
            <span id="update-btn-label">Проверить обновления</span>
          </button>
        </div>

        <div id="update-status-panel">
          <div class="flex items-center justify-between" style="font-size:13px; color:var(--text-secondary);">
            <span>Текущая версия: <strong id="update-current-ver" class="mono text-primary">v1.0.0</strong></span>
            <span id="update-status-msg" style="color:var(--text-muted);">Нажмите «Проверить обновления» для сверки с GitHub</span>
          </div>
        </div>

        <div id="update-result-card" style="display:none; margin-top:16px; padding:14px; background:rgba(0, 212, 255, 0.05); border:1px solid rgba(0, 212, 255, 0.25); border-radius:8px;">
          <div class="flex items-center justify-between mb-8">
            <div style="font-size:14px; font-weight:700; color:var(--accent-green); display:flex; align-items:center; gap:8px;" id="update-title">
              Доступна новая версия!
            </div>
            <span class="badge badge-success" id="update-tag-badge">v1.1.0</span>
          </div>
          <div id="update-notes" style="font-size:12px; color:var(--text-secondary); white-space:pre-wrap; margin-bottom:12px; max-height:140px; overflow-y:auto; background:rgba(0,0,0,0.2); padding:8px; border-radius:6px;"></div>
          <div class="flex gap-8">
            <button class="btn btn-primary btn-sm" id="btn-download-update" style="display:inline-flex; align-items:center; gap:6px;">
              <span>Скачать обновление на GitHub</span>
              ${Icons.external(12)}
            </button>
          </div>
        </div>
      </div>

      <!-- About Application (Dynamic from resources/app-info.json) -->
      <div class="card mb-16">
        <div class="card-header">
          <span class="card-title" style="display:inline-flex; align-items:center; gap:8px;">
            <span style="color:var(--accent-blue); display:inline-flex;">${Icons.info(18)}</span>
            <span>О программе</span>
          </span>
        </div>

        <div id="about-content">
          <!-- App Banner with Exact App Icon -->
          <div class="flex items-center gap-16 mb-16" style="padding:14px; background:rgba(0, 212, 255, 0.04); border:1px solid rgba(0, 212, 255, 0.18); border-radius:10px;">
            <img src="${appIconSrc}" alt="zapret2 logo" style="width:48px; height:48px; border-radius:10px; box-shadow:0 0 16px rgba(0, 212, 255, 0.35); flex-shrink:0; border:1px solid rgba(0, 212, 255, 0.3); object-fit:cover;">
            <div>
              <div style="font-size:18px; font-weight:700; color:var(--text-primary); display:flex; align-items:center;">
                <span>Zapret-2 <span class="logo-gui">GUI</span></span>
              </div>
              <div style="font-size:13px; color:var(--text-secondary); margin-top:3px;" id="about-description">
                Загрузка информации...
              </div>
            </div>
          </div>

          <div class="table-container mb-16">
            <table>
              <tbody id="about-specs-tbody"></tbody>
            </table>
          </div>

          <div id="about-links" class="flex gap-12"></div>
        </div>
      </div>
    </div>
  `
}

export async function initSettings(): Promise<void> {
  // Load config values
  const upstreamDns = await window.api.config.get('upstreamDns', '8.8.8.8')
  const autoStartWinws = await window.api.config.get('autoStartWinws', false)
  const autoStartDns = await window.api.config.get('autoStartDns', false)
  const autoStartTg = await window.api.config.get('autoStartTgProxy', false)
  const minimizeToTray = await window.api.config.get('minimizeToTray', true)

  // Windows Task Scheduler Autostart
  const isWindowsAutostart = await window.api.autostart.get()

  // TG Proxy status
  const tgStatus = await window.api.tgProxy.getStatus()

  const val = (id: string, v: string) => {
    const el = document.getElementById(id) as HTMLInputElement
    if (el) el.value = v
  }
  const chk = (id: string, v: boolean) => {
    const el = document.getElementById(id) as HTMLInputElement
    if (el) el.checked = v
  }

  val('setting-upstream-dns', upstreamDns)
  chk('setting-windows-autostart', isWindowsAutostart)
  chk('setting-auto-winws', autoStartWinws)
  chk('setting-auto-dns', autoStartDns)
  chk('setting-auto-tgproxy', autoStartTg)
  chk('setting-minimize-tray', minimizeToTray)

  val('setting-tg-port', String(tgStatus.port || 1443))
  val('setting-tg-secret', tgStatus.secret || '')

  // Regenerate secret handler
  document.getElementById('btn-regenerate-tg-secret')?.addEventListener('click', async () => {
    const newSecret = await window.api.tgProxy.regenerateSecret()
    val('setting-tg-secret', newSecret)
    showToast('Сгенерирован новый секретный ключ для TG Proxy', 'info')
  })

  // Save handler
  document.getElementById('btn-save-settings')?.addEventListener('click', async () => {
    const dns = (document.getElementById('setting-upstream-dns') as HTMLInputElement)?.value.trim() || '8.8.8.8'
    const winAutostart = (document.getElementById('setting-windows-autostart') as HTMLInputElement)?.checked
    const aWinws = (document.getElementById('setting-auto-winws') as HTMLInputElement)?.checked
    const aDns = (document.getElementById('setting-auto-dns') as HTMLInputElement)?.checked
    const aTg = (document.getElementById('setting-auto-tgproxy') as HTMLInputElement)?.checked
    const mTray = (document.getElementById('setting-minimize-tray') as HTMLInputElement)?.checked
    const tgPort = parseInt((document.getElementById('setting-tg-port') as HTMLInputElement)?.value || '1443', 10)

    // Save autostart
    await window.api.autostart.set(winAutostart)

    await window.api.config.set('upstreamDns', dns)
    await window.api.config.set('autoStartWinws', aWinws)
    await window.api.config.set('autoStartDns', aDns)
    await window.api.config.set('autoStartTgProxy', aTg)
    await window.api.config.set('minimizeToTray', mTray)

    if (tgPort > 0 && tgPort <= 65535) {
      await window.api.tgProxy.setPort(tgPort)
    }

    showToast('Настройки успешно сохранены', 'success')
  })

  // Updater button handler
  document.getElementById('btn-check-updates')?.addEventListener('click', handleCheckUpdates)

  // Load dynamic app info
  await loadAppInfo()
}

async function handleCheckUpdates(): Promise<void> {
  const btn = document.getElementById('btn-check-updates') as HTMLButtonElement
  const spinner = document.getElementById('update-spinner')
  const btnLabel = document.getElementById('update-btn-label')
  const statusMsg = document.getElementById('update-status-msg')
  const resultCard = document.getElementById('update-result-card')
  const titleEl = document.getElementById('update-title')
  const tagBadge = document.getElementById('update-tag-badge')
  const notesEl = document.getElementById('update-notes')
  const dlBtn = document.getElementById('btn-download-update')

  if (btn) btn.disabled = true
  if (spinner) spinner.style.display = 'inline-block'
  if (btnLabel) btnLabel.textContent = 'Проверка...'
  if (statusMsg) statusMsg.textContent = 'Запрос к GitHub Releases API...'
  if (resultCard) resultCard.style.display = 'none'

  try {
    const res = await window.api.updater.check()

    if (res.error) {
      if (statusMsg) statusMsg.textContent = `Информация: ${res.error}`
      showToast(res.error, 'info')
    } else if (res.updateAvailable) {
      if (statusMsg) statusMsg.textContent = `Найдено обновление: v${res.latestVersion}`
      if (resultCard) resultCard.style.display = 'block'
      if (titleEl) titleEl.textContent = `Доступна новая версия: ${res.releaseName || 'v' + res.latestVersion}`
      if (tagBadge) tagBadge.textContent = `v${res.latestVersion}`
      if (notesEl) notesEl.textContent = res.releaseNotes || 'Нет описания релиза.'

      if (dlBtn) {
        dlBtn.onclick = () => {
          window.api.system.openExternal(res.downloadUrl || res.releaseUrl)
        }
      }
      showToast(`Доступна новая версия Zapret-2 GUI v${res.latestVersion}!`, 'success', 8000)
    } else {
      if (statusMsg) statusMsg.textContent = `У вас установлена последняя версия (v${res.currentVersion}).`
      showToast('У вас установлена последняя версия', 'success')
    }
  } catch (err: any) {
    if (statusMsg) statusMsg.textContent = `Ошибка проверки: ${err.message}`
    showToast(`Ошибка проверки обновлений: ${err.message}`, 'danger')
  } finally {
    if (btn) btn.disabled = false
    if (spinner) spinner.style.display = 'none'
    if (btnLabel) btnLabel.textContent = 'Проверить обновления'
  }
}

async function loadAppInfo(): Promise<void> {
  try {
    const info = await window.api.appInfo.get()
    if (!info) return

    const curVerEl = document.getElementById('update-current-ver')
    if (curVerEl) curVerEl.textContent = `v${info.appVersion || '1.0.0'}`

    const descEl = document.getElementById('about-description')
    const specsTbody = document.getElementById('about-specs-tbody')
    const linksEl = document.getElementById('about-links')

    if (descEl) descEl.textContent = info.description || ''

    if (specsTbody) {
      specsTbody.innerHTML = `
        <tr>
          <td style="color:var(--text-muted); width:200px;">Версия приложения</td>
          <td><span class="badge badge-info">v${info.appVersion || '1.0.0'}</span></td>
        </tr>
        <tr>
          <td style="color:var(--text-muted);">Ядро Zapret</td>
          <td><span class="badge badge-success">${info.zapretCore || 'zapret2 v1.0.4'}</span></td>
        </tr>
        <tr>
          <td style="color:var(--text-muted);">Модуль TG Proxy</td>
          <td><span class="badge badge-info">tg-ws-proxy v1.10.0 (Flowseal)</span></td>
        </tr>
      `
    }

    if (linksEl && info.githubRepo) {
      linksEl.innerHTML = `
        <button class="btn btn-sm" data-ext-url="${info.githubRepo}" style="display:inline-flex; align-items:center; gap:6px;">
          <span>GitHub репозиторий</span>
          ${Icons.external(12)}
        </button>
      `

      linksEl.querySelector('button[data-ext-url]')?.addEventListener('click', (e) => {
        const url = (e.currentTarget as HTMLElement).getAttribute('data-ext-url')
        if (url) window.api.system.openExternal(url)
      })
    }
  } catch (e) {
    console.error('Error loading app info:', e)
  }
}
