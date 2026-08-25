import { renderDashboard, initDashboard } from './pages/dashboard'
import { renderStrategies, initStrategies } from './pages/strategies'
import { renderDnsManager, initDnsManager } from './pages/dns-manager'
import { renderDnsChecker, initDnsChecker } from './pages/dns-checker'
import { renderLogs, initLogs } from './pages/logs'
import { renderSettings, initSettings } from './pages/settings'

type PageRenderer = () => string
type PageInit = () => void | Promise<void>

interface PageConfig {
  render: PageRenderer
  init: PageInit
}

const pages: Record<string, PageConfig> = {
  'dashboard': { render: renderDashboard, init: initDashboard },
  'strategies': { render: renderStrategies, init: initStrategies },
  'dns-manager': { render: renderDnsManager, init: initDnsManager },
  'dns-checker': { render: renderDnsChecker, init: initDnsChecker },
  'logs': { render: renderLogs, init: initLogs },
  'settings': { render: renderSettings, init: initSettings },
}

let currentPage = 'dashboard'

export function initRouter(): void {
  const content = document.getElementById('content')
  if (!content) return

  // Set up nav click handlers
  document.querySelectorAll('.nav-item').forEach(item => {
    item.addEventListener('click', () => {
      const page = (item as HTMLElement).dataset.page
      if (page) navigateTo(page)
    })
  })

  // Load initial page
  navigateTo('dashboard')
}

export function navigateTo(page: string): void {
  if (!pages[page]) return

  currentPage = page
  const content = document.getElementById('content')
  if (!content) return

  // Update nav active state
  document.querySelectorAll('.nav-item').forEach(item => {
    item.classList.toggle('active', (item as HTMLElement).dataset.page === page)
  })

  // Render page
  content.innerHTML = pages[page].render()

  // Initialize page logic
  pages[page].init()
}
