import './styles/global.css'
import { initRouter } from './app'
import { showToast } from './components/toast'
import type { API } from '../../preload'

// Declare the API exposed by preload
declare global {
  interface Window {
    api: API
  }
}

// Initialize the application
document.addEventListener('DOMContentLoaded', () => {
  initRouter()
  initWindowControls()
  initStatusIndicators()
  initAutoUpdaterOnStartup()
})

function initWindowControls(): void {
  document.getElementById('btn-minimize')?.addEventListener('click', () => {
    window.api.window.minimize()
  })

  document.getElementById('btn-maximize')?.addEventListener('click', () => {
    window.api.window.maximize()
  })

  document.getElementById('btn-close')?.addEventListener('click', () => {
    window.api.window.close()
  })
}

function initStatusIndicators(): void {
  // Listen for winws status changes
  window.api.winws.onStatusChange((status: any) => {
    const dot = document.querySelector('#winws-indicator .status-dot')
    if (dot) {
      dot.className = `status-dot ${status.running ? 'online' : 'offline'}`
    }
  })

  // Listen for DNS status changes
  window.api.dns.onStatusChange((status: any) => {
    const dot = document.querySelector('#dns-indicator .status-dot')
    if (dot) {
      dot.className = `status-dot ${status.running ? 'online' : 'offline'}`
    }
  })

  // Initial status check
  window.api.winws.getStatus().then((status: any) => {
    const dot = document.querySelector('#winws-indicator .status-dot')
    if (dot) dot.className = `status-dot ${status?.running ? 'online' : 'offline'}`
  }).catch(() => {})

  window.api.dns.getStatus().then((status: any) => {
    const dot = document.querySelector('#dns-indicator .status-dot')
    if (dot) dot.className = `status-dot ${status?.running ? 'online' : 'offline'}`
  }).catch(() => {})
}

function initAutoUpdaterOnStartup(): void {
  // Background check 2.5 seconds after app startup
  setTimeout(async () => {
    try {
      const res = await window.api.updater.check()
      if (res && res.updateAvailable) {
        showToast(
          `Доступна новая версия Zapret-2 GUI v${res.latestVersion}! (Перейдите в Настройки для загрузки)`,
          'success',
          12000
        )
      }
    } catch {}
  }, 2500)
}
