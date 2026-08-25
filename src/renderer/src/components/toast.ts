const toastContainer = document.getElementById('toast-container')

export function showToast(message: string, type: 'success' | 'error' | 'warning' | 'info' = 'info', duration = 4000): void {
  const container = toastContainer || document.getElementById('toast-container')
  if (!container) return

  const icons: Record<string, string> = {
    success: '✓',
    error: '✕',
    warning: '⚠',
    info: 'ℹ'
  }

  const toast = document.createElement('div')
  toast.className = `toast ${type}`
  toast.innerHTML = `<span>${icons[type]}</span><span>${message}</span>`
  
  container.appendChild(toast)

  setTimeout(() => {
    toast.classList.add('leaving')
    setTimeout(() => toast.remove(), 300)
  }, duration)
}
