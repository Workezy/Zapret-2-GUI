import './styles/global.css'
import { initRouter } from './app'
import { showToast } from './components/toast'

// Declare the API exposed by preload
declare global {
  interface Window {
    api: any
  }
}

// Initialize the application
document.addEventListener('DOMContentLoaded', () => {
  initRouter()
  initWindowControls()
  initStatusIndicators()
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

  // Listen for errors
  window.api.winws.onError((msg: string) => {
    showToast(msg, 'error')
  })

  // Initial status check
  window.api.winws.status().then((status: any) => {
    const dot = document.querySelector('#winws-indicator .status-dot')
    if (dot) dot.className = `status-dot ${status.running ? 'online' : 'offline'}`
  })

  window.api.dns.status().then((status: any) => {
    const dot = document.querySelector('#dns-indicator .status-dot')
    if (dot) dot.className = `status-dot ${status.running ? 'online' : 'offline'}`
  })
}
