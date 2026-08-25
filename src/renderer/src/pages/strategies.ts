import { Icons } from '../components/icons'
import { showToast } from '../components/toast'

function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).substr(2, 9)
}

let isBenchmarking = false
let selectedStrategyIds = new Set<string>()

export function renderStrategies(): string {
  return `
    <div class="page active" id="page-strategies">
      <div class="page-header">
        <h1 class="page-title"><span class="title-icon" style="color:var(--accent-blue); display:inline-flex; align-items:center;">${Icons.shield(22)}</span> Сетевые профили и стратегии</h1>
        <p class="page-subtitle">Каталог Flowseal + 10 авторских стратегий с возможностью выборочного тестирования</p>
      </div>

      <!-- Strategy Auto-Benchmark Card -->
      <div class="card mb-16" style="border-color: rgba(0, 212, 255, 0.3); background: linear-gradient(135deg, rgba(17, 24, 39, 0.9), rgba(15, 30, 50, 0.6));">
        <div class="flex items-center justify-between flex-wrap gap-12">
          <div>
            <div style="font-size:16px; font-weight:700; color:var(--text-primary); display:flex; align-items:center; gap:8px;">
              <span style="color:var(--accent-cyan); display:inline-flex;">${Icons.bolt(18)}</span>
              <span>Автоподбор и выборочное тестирование</span>
              <span class="badge badge-info">Benchmark</span>
            </div>
            <div style="font-size:12px; color:var(--text-muted); margin-top:4px;">
              Тестирует доступность YouTube 4K, Discord API, Voice и DNS через реальные TCP-пакеты
            </div>
          </div>
          <div class="flex items-center gap-8">
            <button class="btn btn-sm" id="btn-toggle-select-all">Выбрать все</button>
            <button class="btn btn-primary btn-lg" id="btn-start-benchmark" style="display:inline-flex; align-items:center; gap:6px;">
              <span style="display:inline-flex;">${Icons.play(16)}</span>
              <span id="btn-benchmark-label">Тестировать все</span>
            </button>
          </div>
        </div>

        <!-- Benchmark Progress Container -->
        <div id="benchmark-progress-box" style="display:none; margin-top:16px; padding-top:16px; border-top:1px solid var(--border-color);">
          <div class="flex items-center justify-between mb-8" style="font-size:13px;">
            <span id="benchmark-status-text">Запуск тестов...</span>
            <span id="benchmark-count-text" class="mono">0 / 0</span>
          </div>
          <div style="height:6px; background:var(--bg-tertiary); border-radius:3px; overflow:hidden;">
            <div id="benchmark-progress-bar" style="height:100%; width:0%; background:linear-gradient(90deg, var(--accent-blue), var(--accent-green)); transition:width 0.3s ease;"></div>
          </div>
        </div>

        <!-- Benchmark Results Table -->
        <div id="benchmark-results-box" style="display:none; margin-top:16px;">
          <div class="table-container">
            <table>
              <thead>
                <tr>
                  <th>Статус</th>
                  <th>Стратегия</th>
                  <th>Вердикт</th>
                  <th>Пинг</th>
                  <th>Сервисы (YouTube / Discord / DNS)</th>
                  <th style="text-align:right;">Действие</th>
                </tr>
              </thead>
              <tbody id="benchmark-results-tbody"></tbody>
            </table>
          </div>
        </div>
      </div>

      <!-- Strategy List Header -->
      <div class="flex items-center justify-between mb-16">
        <div class="flex items-center gap-12">
          <h2 style="font-size:15px; font-weight:600; color:var(--text-secondary);">Каталог стратегий (strategies.json)</h2>
          <span id="selected-count-badge" class="badge" style="display:none;">Выбрано: 0</span>
        </div>
        <div class="flex gap-8">
          <button class="btn btn-primary" id="btn-add-strategy">+ Создать стратегию</button>
        </div>
      </div>

      <!-- Strategy List -->
      <div id="strategy-list" class="flex flex-col gap-12"></div>

      <!-- Strategy Editor (hidden by default) -->
      <div id="strategy-editor" style="display:none;">
        <div class="card mt-16">
          <div class="card-header">
            <span class="card-title" style="display:inline-flex; align-items:center; gap:8px;">${Icons.edit(18, 'var(--accent-blue)')} Редактор стратегии</span>
            <button class="btn btn-sm" id="btn-cancel-edit">Отмена</button>
          </div>

          <input type="hidden" id="edit-strategy-id">

          <div class="form-row">
            <div class="input-group">
              <label class="input-label">Название</label>
              <input type="text" class="input" id="edit-name" placeholder="Моя стратегия">
            </div>
          </div>

          <div class="divider"></div>
          <h3 style="font-size:14px; color:var(--accent-blue); margin-bottom:12px;">WinDivert фильтры</h3>

          <div class="form-row">
            <div class="input-group">
              <label class="input-label">TCP Out (порты)</label>
              <input type="text" class="input" id="edit-wf-tcp-out" placeholder="80,443,2053,2083,2087,2096,8443">
            </div>
            <div class="input-group">
              <label class="input-label">UDP Out (порты)</label>
              <input type="text" class="input" id="edit-wf-udp-out" placeholder="443,19294-19344,50000-65535">
            </div>
            <div class="input-group">
              <label class="input-label">TCP In (порты)</label>
              <input type="text" class="input" id="edit-wf-tcp-in" placeholder="">
            </div>
            <div class="input-group">
              <label class="input-label">UDP In (порты)</label>
              <input type="text" class="input" id="edit-wf-udp-in" placeholder="">
            </div>
          </div>

          <div class="divider"></div>
          <h3 style="font-size:14px; color:var(--accent-blue); margin-bottom:12px;">Профильные фильтры</h3>

          <div class="form-row">
            <div class="input-group">
              <label class="input-label">Filter TCP</label>
              <input type="text" class="input" id="edit-filter-tcp" placeholder="80,443">
            </div>
            <div class="input-group">
              <label class="input-label">Filter UDP</label>
              <input type="text" class="input" id="edit-filter-udp" placeholder="443">
            </div>
            <div class="input-group">
              <label class="input-label">Filter L7 (протоколы)</label>
              <input type="text" class="input" id="edit-filter-l7" placeholder="http,tls,quic">
            </div>
          </div>

          <div class="form-row">
            <div class="input-group">
              <label class="input-label">Hostlist Domains</label>
              <input type="text" class="input" id="edit-hostlist" placeholder="googlevideo.com,youtube.com,discord.com">
            </div>
            <div class="input-group">
              <label class="input-label">Hostlist Exclude</label>
              <input type="text" class="input" id="edit-hostlist-exclude" placeholder="">
            </div>
          </div>

          <div class="divider"></div>
          <h3 style="font-size:14px; color:var(--accent-blue); margin-bottom:12px;">Lua Desync (стратегии)</h3>

          <div class="input-group mb-16">
            <label class="input-label">Payload фильтр</label>
            <input type="text" class="input" id="edit-payload" placeholder="tls_client_hello,http_req,quic_initial">
          </div>

          <div class="form-row">
            <div class="input-group">
              <label class="input-label">Out Range (Cutoff)</label>
              <input type="text" class="input" id="edit-out-range" placeholder="-s34228">
            </div>
            <div class="input-group">
              <label class="input-label">In Range</label>
              <input type="text" class="input" id="edit-in-range" placeholder="x">
            </div>
          </div>

          <div id="lua-desync-list" class="flex flex-col gap-8 mb-16"></div>
          <button class="btn btn-sm" id="btn-add-lua-desync">+ Добавить lua-desync</button>

          <div class="divider"></div>
          <h3 style="font-size:14px; color:var(--accent-blue); margin-bottom:12px;">Дополнительные профили / параметры</h3>

          <div class="input-group mb-16">
            <label class="input-label">Дополнительные профили (через --new) или параметры</label>
            <textarea class="input" id="edit-custom-args" rows="3" placeholder="--new --filter-udp=443 --filter-l7=quic --payload=quic_initial --lua-desync=fake:blob=fake_default_quic:repeats=6"></textarea>
          </div>

          <!-- Command Preview -->
          <div class="card-header" style="margin-bottom:8px;">
            <span class="card-title" style="display:inline-flex; align-items:center; gap:8px;">${Icons.terminal(16, 'var(--accent-blue)')} Превью команды</span>
            <button class="btn btn-sm" id="btn-preview-cmd">Обновить</button>
          </div>
          <div class="command-preview" id="cmd-preview">winws2.exe</div>

          <div class="form-actions mt-16">
            <button class="btn btn-primary btn-lg" id="btn-save-strategy" style="display:inline-flex; align-items:center; gap:6px;">
              <span>${Icons.check(16)}</span>
              <span>Сохранить</span>
            </button>
            <button class="btn" id="btn-cancel-edit-2">Отмена</button>
          </div>
        </div>
      </div>
    </div>
  `
}

export async function initStrategies(): Promise<void> {
  await loadStrategies()

  document.getElementById('btn-add-strategy')?.addEventListener('click', () => {
    showEditor()
  })

  document.getElementById('btn-cancel-edit')?.addEventListener('click', hideEditor)
  document.getElementById('btn-cancel-edit-2')?.addEventListener('click', hideEditor)

  document.getElementById('btn-add-lua-desync')?.addEventListener('click', () => {
    addLuaDesyncRow()
  })

  document.getElementById('btn-save-strategy')?.addEventListener('click', saveStrategy)
  document.getElementById('btn-preview-cmd')?.addEventListener('click', previewCommand)

  // Select all / deselect all
  document.getElementById('btn-toggle-select-all')?.addEventListener('click', toggleSelectAll)

  // Benchmark button handler
  document.getElementById('btn-start-benchmark')?.addEventListener('click', () => startBenchmark())

  // Register benchmark progress listeners
  window.api.strategyTester.onProgress((data: any) => {
    const statusText = document.getElementById('benchmark-status-text')
    const countText = document.getElementById('benchmark-count-text')
    const progressBar = document.getElementById('benchmark-progress-bar')

    if (statusText) statusText.innerHTML = `Тестирование [${data.current}/${data.total}]: <strong>${data.strategyName}</strong>...`
    if (countText) countText.textContent = `${data.current} / ${data.total}`
    if (progressBar) progressBar.style.width = `${Math.round((data.current / data.total) * 100)}%`
  })

  window.api.strategyTester.onStrategyTested(async (report: any) => {
    appendBenchmarkRow(report)
    await loadStrategies() // Refresh status badges on cards
  })

  window.api.strategyTester.onCompleted(async (reports: any[]) => {
    finishBenchmark(reports)
    await loadStrategies()
  })
}

async function loadStrategies(): Promise<void> {
  const strategies = await window.api.strategies.getAll()
  const activeId = await window.api.strategies.getActive()
  const reports = (await window.api.strategyTester.getReports()) || {}
  const container = document.getElementById('strategy-list')
  if (!container) return

  if (strategies.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">${Icons.shield(40, 'var(--text-muted)')}</div>
        <div class="empty-text">Нет сохраненных стратегий</div>
        <div class="empty-subtext">Создайте первую стратегию для работы с сетевым трафиком</div>
      </div>
    `
    return
  }

  container.innerHTML = strategies.map((s: any) => {
    const report = reports[s.id]
    let statusBadge = '<span class="badge" style="background:rgba(255,255,255,0.06); color:var(--text-muted);">Не тестировалась</span>'
    if (report) {
      if (report.internetBroken) {
        statusBadge = '<span class="badge badge-danger">Ломает сеть</span>'
      } else if (report.working) {
        statusBadge = `<span class="badge badge-success" style="display:inline-flex; align-items:center; gap:4px;">${Icons.check(12)} Доступен (${report.avgLatencyMs || '~120'} ms)</span>`
      } else {
        statusBadge = '<span class="badge badge-danger">Не отвечает</span>'
      }
    }

    const isSelected = selectedStrategyIds.has(s.id)

    return `
      <div class="card" style="transition:all 0.2s ease; ${s.id === activeId ? 'border-color: var(--accent-green); background: rgba(0, 255, 136, 0.06); box-shadow:0 0 20px rgba(0,255,136,0.1);' : ''}">
        <div class="flex items-center justify-between flex-wrap gap-12">
          <div class="flex items-center gap-12">
            <input type="checkbox" class="strategy-checkbox" data-chk-id="${s.id}" ${isSelected ? 'checked' : ''} style="cursor:pointer; width:16px; height:16px;">
            <div style="display:inline-flex; align-items:center;">
              ${s.id === activeId ? Icons.pulseDot('var(--accent-green)') : Icons.pulseDot('var(--border-color)')}
            </div>
            <div>
              <div style="font-weight:700; font-size:15px; display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                <span>${s.name || 'Без названия'}</span>
                ${s.id === activeId ? '<span class="badge badge-success">Активна</span>' : ''}
                ${statusBadge}
              </div>
              <div style="font-size:12px; color:var(--text-muted); margin-top:4px; font-family:var(--font-mono);">
                ${s.luaDesync?.length ? s.luaDesync.join(' ➔ ') : 'Без атак'}
              </div>
            </div>
          </div>
          <div class="flex items-center gap-8">
            <button class="btn btn-sm" data-test-single-id="${s.id}" title="Протестировать только эту стратегию" style="display:inline-flex; align-items:center; gap:4px;">
              <span>${Icons.bolt(12)}</span>
              <span>Тест</span>
            </button>
            <button class="btn btn-sm ${s.id === activeId ? 'btn-primary' : ''}" data-act-id="${s.id}">
              ${s.id === activeId ? '✓ Выбрано' : 'Выбрать'}
            </button>
            <button class="btn btn-sm" data-edit-id="${s.id}" title="Редактировать">${Icons.edit(14)}</button>
            <button class="btn btn-sm btn-danger" data-del-id="${s.id}" title="Удалить">${Icons.trash(14)}</button>
          </div>
        </div>
      </div>
    `
  }).join('')

  // Bind checkbox events
  container.querySelectorAll('.strategy-checkbox').forEach(chk => {
    chk.addEventListener('change', (e) => {
      const el = e.currentTarget as HTMLInputElement
      const id = el.getAttribute('data-chk-id')
      if (id) {
        if (el.checked) {
          selectedStrategyIds.add(id)
        } else {
          selectedStrategyIds.delete(id)
        }
        updateSelectionUI(strategies.length)
      }
    })
  })

  // Bind Single test button
  container.querySelectorAll('button[data-test-single-id]').forEach(btn => {
    btn.addEventListener('click', async (e) => {
      const id = (e.currentTarget as HTMLElement).getAttribute('data-test-single-id')
      if (id) {
        await startBenchmark([id])
      }
    })
  })

  // Bind action buttons
  container.querySelectorAll('button[data-act-id]').forEach(btn => {
    btn.addEventListener('click', async (e) => {
      const id = (e.currentTarget as HTMLElement).getAttribute('data-act-id')
      if (id) {
        await window.api.strategies.setActive(id)
        showToast('Стратегия активирована (служба обновлена)', 'success')
        await loadStrategies()
      }
    })
  })

  container.querySelectorAll('button[data-edit-id]').forEach(btn => {
    btn.addEventListener('click', async (e) => {
      const id = (e.currentTarget as HTMLElement).getAttribute('data-edit-id')
      const strats = await window.api.strategies.getAll()
      const s = strats.find((x: any) => x.id === id)
      if (s) showEditor(s)
    })
  })

  container.querySelectorAll('button[data-del-id]').forEach(btn => {
    btn.addEventListener('click', async (e) => {
      const id = (e.currentTarget as HTMLElement).getAttribute('data-del-id')
      if (id) {
        await window.api.strategies.delete(id)
        selectedStrategyIds.delete(id)
        showToast('Стратегия удалена', 'info')
        await loadStrategies()
      }
    })
  })

  updateSelectionUI(strategies.length)
}

function updateSelectionUI(totalCount: number): void {
  const badge = document.getElementById('selected-count-badge')
  const btnLabel = document.getElementById('btn-benchmark-label')
  const toggleBtn = document.getElementById('btn-toggle-select-all')

  const count = selectedStrategyIds.size

  if (badge) {
    if (count > 0) {
      badge.style.display = 'inline-block'
      badge.textContent = `Выбрано: ${count} из ${totalCount}`
    } else {
      badge.style.display = 'none'
    }
  }

  if (btnLabel) {
    if (count > 0 && count < totalCount) {
      btnLabel.textContent = `Тестировать выбранные (${count})`
    } else {
      btnLabel.textContent = `Тестировать все (${totalCount})`
    }
  }

  if (toggleBtn) {
    toggleBtn.textContent = count === totalCount ? 'Снять выбор' : 'Выбрать все'
  }
}

async function toggleSelectAll(): Promise<void> {
  const strategies = await window.api.strategies.getAll()
  if (selectedStrategyIds.size === strategies.length) {
    selectedStrategyIds.clear()
  } else {
    selectedStrategyIds = new Set(strategies.map((s: any) => s.id))
  }
  await loadStrategies()
}

async function startBenchmark(specificIds?: string[]): Promise<void> {
  if (isBenchmarking) return
  isBenchmarking = true

  const btn = document.getElementById('btn-start-benchmark') as HTMLButtonElement
  const progressBox = document.getElementById('benchmark-progress-box')!
  const resultsBox = document.getElementById('benchmark-results-box')!
  const resultsTbody = document.getElementById('benchmark-results-tbody')!

  if (btn) {
    btn.disabled = true
    btn.innerHTML = '<div class="spinner" style="width:16px;height:16px;"></div> Тестирование...'
  }

  progressBox.style.display = 'block'
  resultsBox.style.display = 'block'
  resultsTbody.innerHTML = ''

  const targetIds = specificIds || (selectedStrategyIds.size > 0 ? Array.from(selectedStrategyIds) : undefined)

  try {
    showToast(targetIds ? `Тестирование ${targetIds.length} стратегий...` : 'Запуск полного тестирования всех стратегий...', 'info')
    await window.api.strategyTester.testAll(targetIds)
  } catch (err: any) {
    showToast(`Ошибка автоподбора: ${err.message}`, 'error')
    isBenchmarking = false
    if (btn) {
      btn.disabled = false
      btn.innerHTML = '<span id="btn-benchmark-label">Начать автоподбор</span>'
    }
  }
}

function appendBenchmarkRow(report: any): void {
  const tbody = document.getElementById('benchmark-results-tbody')
  if (!tbody) return

  // Group test results by Flowseal category
  const groups: Record<string, any[]> = {}
  for (const r of report.results) {
    const g = r.group || 'Other'
    if (!groups[g]) groups[g] = []
    groups[g].push(r)
  }

  const groupOrder = ['Discord', 'YouTube', 'Google', 'Cloudflare', 'DNS']
  const groupBadges = groupOrder.map(groupName => {
    const items = groups[groupName]
    if (!items || items.length === 0) return ''
    const successCount = items.filter(i => i.success).length
    const totalCount = items.length
    const isAllOk = successCount === totalCount
    const isPartOk = successCount > 0
    const dotColor = isAllOk ? 'var(--accent-green)' : isPartOk ? '#f59e0b' : 'var(--accent-red)'
    const tooltip = items.map(i => `${i.success ? '✓' : '✕'} ${i.label}: ${i.latencyMs ? i.latencyMs + 'ms' : i.error || 'Fail'}`).join('\n')
    
    return `<span class="chip ${isPartOk ? 'active' : ''}" title="${tooltip}" style="cursor:help; display:inline-flex; align-items:center;">
      ${Icons.pulseDot(dotColor)} <strong>${groupName}:</strong>&nbsp;${successCount}/${totalCount}
    </span>`
  }).filter(Boolean).join(' ')

  let statusBadge = ''
  if (report.internetBroken) {
    statusBadge = '<span class="badge badge-danger" title="Стратегия нарушает сетевой стек">Нарушает сеть</span>'
  } else if (report.working) {
    statusBadge = '<span class="badge badge-success">Доступен</span>'
  } else {
    statusBadge = '<span class="badge badge-danger">Не отвечает</span>'
  }

  const row = document.createElement('tr')
  row.id = `bench-row-${report.strategyId}`
  row.innerHTML = `
    <td>
      <div style="display:flex; align-items:center;">
        ${report.working && !report.internetBroken ? Icons.statusDot('active') : Icons.statusDot('error')}
      </div>
    </td>
    <td><strong class="mono" style="color:var(--text-primary);">${report.strategyName}</strong></td>
    <td>${statusBadge}</td>
    <td><span class="mono">${report.avgLatencyMs ? report.avgLatencyMs + ' ms' : '—'}</span></td>
    <td><div class="flex gap-4 flex-wrap">${groupBadges}</div></td>
    <td style="text-align:right;">
      <button class="btn btn-sm ${report.working && !report.internetBroken ? 'btn-primary' : ''}" data-apply-bench-id="${report.strategyId}">Применить</button>
    </td>
  `

  row.querySelector('button[data-apply-bench-id]')?.addEventListener('click', async () => {
    await window.api.strategies.setActive(report.strategyId)
    showToast(`Применена стратегия: ${report.strategyName}`, 'success')
    await loadStrategies()
  })

  tbody.appendChild(row)
}

function finishBenchmark(reports: any[]): void {
  isBenchmarking = false
  const btn = document.getElementById('btn-start-benchmark') as HTMLButtonElement
  const statusText = document.getElementById('benchmark-status-text')
  const progressBar = document.getElementById('benchmark-progress-bar')

  if (btn) {
    btn.disabled = false
    btn.innerHTML = '<span>Перепроверить</span>'
  }

  if (progressBar) progressBar.style.width = '100%'

  const workingCount = reports.filter(r => r.working && !r.internetBroken).length
  if (statusText) {
    statusText.innerHTML = `Тестирование завершено. Найдено рабочих стратегий: <strong>${workingCount}</strong> из <strong>${reports.length}</strong>`
  }

  if (workingCount > 0) {
    const best = reports[0]
    showToast(`Рекомендуется: ${best.strategyName}`, 'success', 6000)
  } else {
    showToast('Не удалось подобрать стратегию. Попробуйте выбрать другую стратегию из каталога.', 'warning')
  }
}

function showEditor(strategy?: any): void {
  const editor = document.getElementById('strategy-editor')
  const list = document.getElementById('strategy-list')
  if (!editor || !list) return

  list.style.display = 'none'
  editor.style.display = 'block'

  const val = (id: string, v: string) => {
    const el = document.getElementById(id) as HTMLInputElement
    if (el) el.value = v || ''
  }

  val('edit-strategy-id', strategy?.id || '')
  val('edit-name', strategy?.name || '')
  val('edit-wf-tcp-out', strategy?.wfTcpOut || '80,443,2053,2083,2087,2096,8443')
  val('edit-wf-udp-out', strategy?.wfUdpOut || '443,19294-19344,50000-65535')
  val('edit-wf-tcp-in', strategy?.wfTcpIn || '')
  val('edit-wf-udp-in', strategy?.wfUdpIn || '')
  val('edit-filter-tcp', strategy?.filterTcp || '80,443')
  val('edit-filter-udp', strategy?.filterUdp || '')
  val('edit-filter-l7', strategy?.filterL7 || 'http,tls')
  val('edit-hostlist', strategy?.hostlistDomains || '')
  val('edit-hostlist-exclude', strategy?.hostlistExcludeDomains || '')
  val('edit-payload', strategy?.payload || 'tls_client_hello')
  val('edit-out-range', strategy?.outRange || '-s34228')
  val('edit-in-range', strategy?.inRange || 'x')
  val('edit-custom-args', strategy?.customArgs || '')

  // Lua desync rows
  const ldList = document.getElementById('lua-desync-list')!
  ldList.innerHTML = ''
  if (strategy?.luaDesync?.length) {
    strategy.luaDesync.forEach((ld: string) => addLuaDesyncRow(ld))
  } else {
    addLuaDesyncRow()
  }
}

function hideEditor(): void {
  const editor = document.getElementById('strategy-editor')
  const list = document.getElementById('strategy-list')
  if (editor) editor.style.display = 'none'
  if (list) list.style.display = 'flex'
  loadStrategies()
}

function addLuaDesyncRow(value = ''): void {
  const list = document.getElementById('lua-desync-list')
  if (!list) return

  const row = document.createElement('div')
  row.className = 'flex items-center gap-8'
  row.innerHTML = `
    <input type="text" class="input lua-desync-input" placeholder="fake:blob=fake_default_tls:tcp_seq=-10000:repeats=11:tls_mod=rnd,dupsid,sni=www.google.com" value="${value}" style="flex:1;">
    <button class="btn btn-sm btn-danger btn-remove-ld" title="Удалить">${Icons.x(14)}</button>
  `
  list.appendChild(row)

  row.querySelector('.btn-remove-ld')?.addEventListener('click', () => {
    row.remove()
  })
}

async function saveStrategy(): Promise<void> {
  const val = (id: string): string => (document.getElementById(id) as HTMLInputElement)?.value?.trim() || ''
  const luaDesyncInputs = document.querySelectorAll('.lua-desync-input') as NodeListOf<HTMLInputElement>
  const luaDesync = Array.from(luaDesyncInputs).map(input => input.value.trim()).filter(Boolean)

  const strategy = {
    id: val('edit-strategy-id') || generateId(),
    name: val('edit-name') || 'Новая стратегия',
    wfTcpOut: val('edit-wf-tcp-out'),
    wfUdpOut: val('edit-wf-udp-out'),
    wfTcpIn: val('edit-wf-tcp-in'),
    wfUdpIn: val('edit-wf-udp-in'),
    filterTcp: val('edit-filter-tcp'),
    filterUdp: val('edit-filter-udp'),
    filterL7: val('edit-filter-l7'),
    hostlistDomains: val('edit-hostlist'),
    hostlistExcludeDomains: val('edit-hostlist-exclude'),
    luaDesync,
    outRange: val('edit-out-range'),
    inRange: val('edit-in-range'),
    payload: val('edit-payload'),
    customArgs: val('edit-custom-args'),
    enabled: true
  }

  const existingId = val('edit-strategy-id')
  if (existingId) {
    await window.api.strategies.update(existingId, strategy)
    showToast('Стратегия обновлена', 'success')
  } else {
    await window.api.strategies.add(strategy)
    showToast('Стратегия создана', 'success')
  }

  hideEditor()
}

async function previewCommand(): Promise<void> {
  const val = (id: string): string => (document.getElementById(id) as HTMLInputElement)?.value?.trim() || ''
  const luaDesyncInputs = document.querySelectorAll('.lua-desync-input') as NodeListOf<HTMLInputElement>
  const luaDesync = Array.from(luaDesyncInputs).map(input => input.value.trim()).filter(Boolean)

  const strategy = {
    wfTcpOut: val('edit-wf-tcp-out'),
    wfUdpOut: val('edit-wf-udp-out'),
    wfTcpIn: val('edit-wf-tcp-in'),
    wfUdpIn: val('edit-wf-udp-in'),
    filterTcp: val('edit-filter-tcp'),
    filterUdp: val('edit-filter-udp'),
    filterL7: val('edit-filter-l7'),
    hostlistDomains: val('edit-hostlist'),
    hostlistExcludeDomains: val('edit-hostlist-exclude'),
    luaDesync,
    outRange: val('edit-out-range'),
    inRange: val('edit-in-range'),
    payload: val('edit-payload'),
    customArgs: val('edit-custom-args'),
  }

  const result = await window.api.winws.buildCommand(strategy)
  const preview = document.getElementById('cmd-preview')
  if (preview) {
    preview.textContent = result.success ? result.command : `Ошибка: ${result.error}`
  }
}
