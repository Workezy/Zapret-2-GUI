import { Icons } from '../components/icons'
import { showToast } from '../components/toast'
import appIconSrc from '../assets/icon.png'

export function renderSettings(): string {
  return `
    <div class="page active" id="page-settings">
      <div class="page-header">
        <h1 class="page-title"><span class="title-icon" style="color:var(--accent-blue); display:inline-flex; align-items:center;">${Icons.settings(22)}</span> Настройки приложения</h1>
        <p class="page-subtitle">Параметры запуска, интеграция со службами и информация о программе</p>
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
            <span class="input-hint">Используется встроенным DNS-прокси для всех незаблокированных доменов</span>
          </div>
        </div>

        <div class="divider"></div>

        <div class="flex flex-col gap-12">
          <label class="flex items-center gap-8" style="cursor:pointer; font-size:13px; color:var(--text-primary);">
            <input type="checkbox" id="setting-auto-winws" style="width:16px; height:16px; cursor:pointer;">
            <span>Автоматически запускать <strong>winws2</strong> при старте приложения</span>
          </label>
          <label class="flex items-center gap-8" style="cursor:pointer; font-size:13px; color:var(--text-primary);">
            <input type="checkbox" id="setting-auto-dns" style="width:16px; height:16px; cursor:pointer;">
            <span>Автоматически запускать <strong>DNS Proxy</strong> при старте</span>
          </label>
          <label class="flex items-center gap-8" style="cursor:pointer; font-size:13px; color:var(--text-primary);">
            <input type="checkbox" id="setting-minimize-tray" style="width:16px; height:16px; cursor:pointer;">
            <span>Сворачивать в системный трей Windows при нажатии на крестик</span>
          </label>
        </div>

        <div class="form-actions mt-16">
          <button class="btn btn-primary" id="btn-save-settings">Сохранить настройки</button>
        </div>
      </div>

      <!-- About Application (Dynamic from app-info.json) -->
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
                <span>zapret2 <span class="logo-gui">GUI</span></span>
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
  const minimizeToTray = await window.api.config.get('minimizeToTray', true)

  const val = (id: string, v: string) => {
    const el = document.getElementById(id) as HTMLInputElement
    if (el) el.value = v
  }
  const chk = (id: string, v: boolean) => {
    const el = document.getElementById(id) as HTMLInputElement
    if (el) el.checked = v
  }

  val('setting-upstream-dns', upstreamDns)
  chk('setting-auto-winws', autoStartWinws)
  chk('setting-auto-dns', autoStartDns)
  chk('setting-minimize-tray', minimizeToTray)

  // Save handler
  document.getElementById('btn-save-settings')?.addEventListener('click', async () => {
    const dns = (document.getElementById('setting-upstream-dns') as HTMLInputElement)?.value.trim() || '8.8.8.8'
    const aWinws = (document.getElementById('setting-auto-winws') as HTMLInputElement)?.checked
    const aDns = (document.getElementById('setting-auto-dns') as HTMLInputElement)?.checked
    const mTray = (document.getElementById('setting-minimize-tray') as HTMLInputElement)?.checked

    await window.api.config.set('upstreamDns', dns)
    await window.api.config.set('autoStartWinws', aWinws)
    await window.api.config.set('autoStartDns', aDns)
    await window.api.config.set('minimizeToTray', mTray)

    showToast('Настройки успешно сохранены', 'success')
  })

  // Load dynamic app info
  await loadAppInfo()
}

async function loadAppInfo(): Promise<void> {
  try {
    const info = await window.api.appInfo.get()
    if (!info) return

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
