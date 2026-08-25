import { Icons } from '../components/icons'
import { showToast } from '../components/toast'

function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).substr(2, 9)
}

export function renderDnsManager(): string {
  return `
    <div class="page active" id="page-dns-manager">
      <div class="page-header">
        <h1 class="page-title"><span class="title-icon" style="color:var(--accent-blue); display:inline-flex; align-items:center;">${Icons.globe(22)}</span> DNS Подмена</h1>
        <p class="page-subtitle">Управление правилами подмены DNS-ответов для конкретных доменов</p>
      </div>

      <!-- Add Rule Form -->
      <div class="card mb-16">
        <div class="card-header">
          <span class="card-title" style="display:inline-flex; align-items:center; gap:8px;">${Icons.edit(18, 'var(--accent-blue)')} Новое правило подмены</span>
        </div>
        <div class="flex gap-12 items-center flex-wrap">
          <div class="input-group" style="flex:2; min-width:200px;">
            <label class="input-label">Домен</label>
            <input type="text" class="input" id="new-dns-domain" placeholder="example.com или *.example.com">
          </div>
          <div class="input-group" style="flex:1; min-width:140px;">
            <label class="input-label">IP-адрес</label>
            <input type="text" class="input" id="new-dns-ip" placeholder="104.21.32.39">
          </div>
          <div style="padding-top:22px;">
            <button class="btn btn-primary" id="btn-add-dns-rule">Добавить правило</button>
          </div>
        </div>
      </div>

      <!-- Rules Table -->
      <div class="card">
        <div class="card-header">
          <span class="card-title">Таблица подмены <span id="rules-count" class="badge badge-info" style="margin-left:8px;">0</span></span>
          <div class="flex gap-8">
            <button class="btn btn-sm" id="btn-export-rules">Экспорт</button>
            <button class="btn btn-sm" id="btn-import-rules">Импорт</button>
          </div>
        </div>

        <div id="dns-rules-container">
          <div class="empty-state">
            <div class="empty-icon">${Icons.globe(40, 'var(--text-muted)')}</div>
            <div class="empty-text">Нет правил подмены</div>
            <div class="empty-subtext">Добавьте домен и IP для подмены DNS-ответа</div>
          </div>
        </div>
      </div>

      <!-- Upstream DNS Config -->
      <div class="card mt-16">
        <div class="card-header">
          <span class="card-title" style="display:inline-flex; align-items:center; gap:8px;">${Icons.server(18, 'var(--accent-cyan)')} Upstream DNS</span>
        </div>
        <div class="flex gap-12 items-center flex-wrap">
          <div class="input-group" style="flex:1; min-width:200px;">
            <label class="input-label">Вышестоящий DNS сервер</label>
            <input type="text" class="input" id="upstream-dns" placeholder="8.8.8.8">
          </div>
          <div style="padding-top:22px;">
            <button class="btn btn-primary" id="btn-save-upstream">Сохранить</button>
          </div>
        </div>
        <p style="font-size:12px; color:var(--text-muted); margin-top:8px;">
          DNS-запросы для доменов не в таблице подмены будут перенаправлены на этот сервер
        </p>
      </div>
    </div>
  `
}

export async function initDnsManager(): Promise<void> {
  await loadRules()
  
  // Load upstream DNS
  const upstream = await window.api.config.get('upstreamDns')
  const upstreamInput = document.getElementById('upstream-dns') as HTMLInputElement
  if (upstreamInput && upstream) upstreamInput.value = upstream

  // Add rule
  document.getElementById('btn-add-dns-rule')?.addEventListener('click', addRule)
  
  // Enter key to add
  document.getElementById('new-dns-domain')?.addEventListener('keydown', (e) => {
    if ((e as KeyboardEvent).key === 'Enter') addRule()
  })
  document.getElementById('new-dns-ip')?.addEventListener('keydown', (e) => {
    if ((e as KeyboardEvent).key === 'Enter') addRule()
  })

  // Save upstream
  document.getElementById('btn-save-upstream')?.addEventListener('click', async () => {
    const val = (document.getElementById('upstream-dns') as HTMLInputElement)?.value?.trim()
    if (val) {
      await window.api.config.set('upstreamDns', val)
      showToast('Upstream DNS сохранён', 'success')
    }
  })

  // Export
  document.getElementById('btn-export-rules')?.addEventListener('click', async () => {
    const rules = await window.api.dnsRules.getAll()
    const json = JSON.stringify(rules, null, 2)
    const blob = new Blob([json], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'zapret2-dns-rules.json'
    a.click()
    URL.revokeObjectURL(url)
    showToast('Правила экспортированы', 'success')
  })

  // Import
  document.getElementById('btn-import-rules')?.addEventListener('click', () => {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = '.json'
    input.onchange = async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0]
      if (!file) return
      const text = await file.text()
      try {
        const rules = JSON.parse(text)
        if (Array.isArray(rules)) {
          for (const rule of rules) {
            await window.api.dnsRules.add({
              ...rule,
              id: generateId()
            })
          }
          await loadRules()
          showToast(`Импортировано ${rules.length} правил`, 'success')
        }
      } catch {
        showToast('Ошибка импорта: неверный формат', 'error')
      }
    }
    input.click()
  })
}

async function loadRules(): Promise<void> {
  const rules = await window.api.dnsRules.getAll()
  const container = document.getElementById('dns-rules-container')
  const countBadge = document.getElementById('rules-count')
  if (!container) return

  if (countBadge) countBadge.textContent = String(rules.length)

  if (rules.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">${Icons.globe(40, 'var(--text-muted)')}</div>
        <div class="empty-text">Нет правил подмены</div>
        <div class="empty-subtext">Добавьте домен и IP для подмены DNS-ответа</div>
      </div>
    `
    return
  }

  container.innerHTML = `
    <div class="table-container">
      <table>
        <thead>
          <tr>
            <th>Статус</th>
            <th>Домен</th>
            <th>IP-адрес</th>
            <th style="text-align:right;">Действия</th>
          </tr>
        </thead>
        <tbody>
          ${rules.map((r: any) => `
            <tr data-rule-id="${r.id}">
              <td>
                <label class="toggle">
                  <input type="checkbox" ${r.enabled ? 'checked' : ''} data-toggle-id="${r.id}">
                  <span class="toggle-slider"></span>
                </label>
              </td>
              <td><span class="mono">${r.domain}</span></td>
              <td><span class="mono">${r.ip}</span></td>
              <td style="text-align:right;">
                <button class="btn btn-sm btn-danger" data-delete-id="${r.id}" title="Удалить">${Icons.trash(14)}</button>
              </td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>
  `

  // Toggle handlers
  container.querySelectorAll('input[data-toggle-id]').forEach(input => {
    input.addEventListener('change', async (e) => {
      const id = (e.target as HTMLInputElement).dataset.toggleId!
      const enabled = (e.target as HTMLInputElement).checked
      await window.api.dnsRules.update(id, { enabled })
      showToast(enabled ? 'Правило включено' : 'Правило выключено', 'info')
    })
  })

  // Delete handlers
  container.querySelectorAll('button[data-delete-id]').forEach(btn => {
    btn.addEventListener('click', async (e) => {
      const id = (e.target as HTMLElement).closest('button')?.dataset.deleteId!
      await window.api.dnsRules.delete(id)
      showToast('Правило удалено', 'success')
      await loadRules()
    })
  })
}

async function addRule(): Promise<void> {
  const domainInput = document.getElementById('new-dns-domain') as HTMLInputElement
  const ipInput = document.getElementById('new-dns-ip') as HTMLInputElement
  
  const domain = domainInput?.value?.trim()
  const ip = ipInput?.value?.trim()

  if (!domain) {
    showToast('Введите домен', 'warning')
    return
  }

  if (!ip || !/^\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(ip)) {
    showToast('Введите корректный IP-адрес', 'warning')
    return
  }

  await window.api.dnsRules.add({
    id: generateId(),
    domain,
    ip,
    enabled: true
  })

  domainInput.value = ''
  ipInput.value = ''
  showToast(`Правило добавлено: ${domain} → ${ip}`, 'success')
  await loadRules()
}
