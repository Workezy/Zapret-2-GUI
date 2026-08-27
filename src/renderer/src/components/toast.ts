const toastContainer = document.getElementById('toast-container')

export type ToastType = 'success' | 'error' | 'warning' | 'info' | 'danger'

export function showToast(message: string, type: ToastType = 'info', duration = 4000): void {
  const container = toastContainer || document.getElementById('toast-container')
  if (!container) return

  const normalizedType = type === 'danger' ? 'error' : type

  const icons: Record<string, string> = {
    success: '✓',
    error: '✕',
    warning: '⚠',
    info: 'ℹ',
    danger: '✕'
  }

  const toast = document.createElement('div')
  toast.className = `toast ${normalizedType}`
  toast.innerHTML = `<span>${icons[type] || 'ℹ'}</span><span>${message}</span>`
  
  container.appendChild(toast)

  setTimeout(() => {
    toast.classList.add('leaving')
    setTimeout(() => toast.remove(), 300)
  }, duration)
}
