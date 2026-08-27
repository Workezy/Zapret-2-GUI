import { Icons } from '../components/icons'
import { showToast } from '../components/toast'

export function renderStrategies(): string {
  return `
    <div class="page active" id="page-strategies">
      <div class="page-header">
        <h1 class="page-title"><span class="title-icon" style="color:var(--accent-blue); display:inline-flex; align-items:center;">${Icons.shield(22)}</span> Стратегии и профили</h1>
        <p class="page-subtitle">Каталог стратегий десинхронизации и автоматический бенчмарк</p>
      </div>

      <!-- Benchmark Card -->
      <div class="card mb-16" style="background: linear-gradient(135deg, rgba(0, 212, 255, 0.05) 0%, rgba(0, 255, 136, 0.03) 100%); border-color: rgba(0, 212, 255, 0.2);">
        <div class="card-header" style="margin-bottom:12px;">
          <div>
            <span class="card-title" style="display:inline-flex; align-items:center; gap:8px;">
              <span style="color:var(--accent-blue); display:inline-flex;">${Icons.bolt(18)}</span>
              <span>Автоподбор и выборочное тестирование</span>
              <span class="badge badge-info" style="font-size:10px; text-transform:uppercase;">Benchmark</span>
            </span>
            <div style="font-size:12px; color:var(--text-muted); margin-top:4px;">
              Тестирует доступность YouTube 4K, Discord API, Voice и DNS через реальные TCP-пакеты
            </div>
          </div>
          <div class="flex gap-8 items-center">
            <button class="btn btn-sm" id="btn-toggle-select-all">Выбрать все</button>
            <button class="btn btn-danger btn-sm" id="btn-stop-benchmark" style="display:none; align-items:center; gap:6px;" title="Прервать тестирование">
              <span>${Icons.x(12)}</span>
              <span>Остановить</span>
            </button>
            <button class="btn btn-primary" id="btn-start-benchmark" style="display:inline-flex; align-items:center; gap:6px;">
              <span id="btn-benchmark-spinner" style="display:none;" class="spinner"></span>
              <span id="btn-benchmark-label">Начать автоподбор</span>
            </button>
          </div>
        </div>

        <!-- Benchmark Results Panel (Hidden until run) -->
        <div id="benchmark-results-card" style="display:none; margin-top:16px;">
          <div class="divider" style="margin:12px 0;"></div>
          <div class="flex items-center justify-between mb-8">
            <span style="font-size:13px; font-weight:600; color:var(--text-primary);" id="benchmark-status-text">
              Подготовка к тестированию...
            </span>
            <span class="mono" style="font-size:12px; color:var(--text-secondary);" id="benchmark-count-text">0 / 0</span>
          </div>
          <div style="width:100%; height:6px; background:rgba(255,255,255,0.06); border-radius:3px; overflow:hidden; margin-bottom:16px;">
            <div id="benchmark-progress-bar" style="width:0%; height:100%; background:linear-gradient(90deg, var(--accent-blue), var(--accent-green)); transition:width 0.3s ease;"></div>
          </div>

          <div class="table-container">
            <table>
              <thead>
                <tr>
                  <th style="width:40px;">Статус</th>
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

      <!-- Strategy Actions Bar -->
      <div class="flex justify-between items-center mb-16 flex-wrap gap-12">
        <div class="flex gap-8 items-center flex-wrap">
          <span style="font-size:13px; font-weight:600; color:var(--text-secondary);">Каталог стратегий</span>
          <span class="badge" id="strategy-count-badge" style="background:rgba(255,255,255,0.06);">0</span>
          <button class="btn btn-sm" id="btn-open-strategies-folder" title="Открыть файл и папку со стратегиями в Проводнике Windows" style="display:inline-flex; align-items:center; gap:6px; margin-left:6px;">
            <span>${Icons.folder(14)}</span>
            <span>Папка со стратегиями</span>
          </button>
          <button class="btn btn-sm" id="btn-sync-strategies" title="Загрузить актуальные стратегии из GitHub репозитория" style="display:inline-flex; align-items:center; gap:6px; margin-left:6px;">
            <span id="sync-spinner" class="spinner" style="display:none; width:12px; height:12px;"></span>
            <span id="sync-icon" style="display:inline-flex;">${Icons.refresh(14)}</span>
            <span>Обновить из GitHub</span>
          </button>
        </div>
        <button class="btn btn-primary" id="btn-add-strategy" style="display:inline-flex; align-items:center; gap:6px;">
          <span>+</span>
          <span>Создать стратегию</span>
        </button>
      </div>

      <!-- Strategy List Container -->
      <div class="flex flex-col gap-12" id="strategy-list"></div>

      <!-- Strategy Editor (Hidden modal/inline view) -->
      <div id="strategy-editor" style="display:none;" class="card">
        <div class="card-header">
          <span class="card-title" id="editor-title">Редактирование стратегии</span>
          <button class="btn btn-sm" id="btn-cancel-edit">${Icons.x(14)}</button>
        </div>

        <div class="flex flex-col gap-16">
          <input type="hidden" id="edit-strategy-id">

          <div class="form-row">
            <div class="input-group">
              <label class="input-label">Название стратегии</label>
              <input type="text" class="input" id="edit-name" placeholder="Например: Стратегия 1">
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

// Module-level state singleton to preserve test run state across tab switches
interface TesterState {
  isTesting: boolean
  current: number
  total: number
  strategyName: string
  reports: Map<string, any>
  isEventsBound: boolean
}

const testerState: TesterState = {
  isTesting: false,
  current: 0,
  total: 0,
  strategyName: '',
  reports: new Map(),
  isEventsBound: false
}

let selectedStrategyIds: Set<string> = new Set()

export async function initStrategies(): Promise<void> {
  bindTesterEvents()
  await loadStrategies()

  // Restore benchmark UI if testing was in progress or reports exist
  restoreBenchmarkStateUI()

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

  // Open strategies folder in Windows Explorer
  document.getElementById('btn-open-strategies-folder')?.addEventListener('click', async () => {
    await window.api.system.openStrategiesFolder()
  })

  // Sync strategies from GitHub
  document.getElementById('btn-sync-strategies')?.addEventListener('click', async () => {
    const syncBtn = document.getElementById('btn-sync-strategies') as HTMLButtonElement
    const spinner = document.getElementById('sync-spinner')
    const icon = document.getElementById('sync-icon')

    if (syncBtn) syncBtn.disabled = true
    if (spinner) spinner.style.display = 'inline-block'
    if (icon) icon.style.display = 'none'

    try {
      const res = await window.api.strategies.syncGitHub()
      if (res.success) {
        showToast(`Стратегии успешно обновлены из GitHub (${res.count} шт.)`, 'success')
        await loadStrategies()
      } else {
        showToast(`Не удалось обновить: ${res.error || 'Ошибка сети'}`, 'error')
      }
    } catch (err: any) {
      showToast(`Ошибка: ${err.message}`, 'error')
    } finally {
      if (syncBtn) syncBtn.disabled = false
      if (spinner) spinner.style.display = 'none'
      if (icon) icon.style.display = 'inline-flex'
    }
  })

  // Stop benchmark button handler
  document.getElementById('btn-stop-benchmark')?.addEventListener('click', async () => {
    const stopBtn = document.getElementById('btn-stop-benchmark') as HTMLButtonElement
    if (stopBtn) stopBtn.disabled = true
    await window.api.strategyTester.stop()
    showToast('Тестирование стратегий остановлено', 'info')
  })

  // Benchmark button handler
  document.getElementById('btn-start-benchmark')?.addEventListener('click', () => startBenchmark())
}

function bindTesterEvents(): void {
  if (testerState.isEventsBound) return
  testerState.isEventsBound = true

  window.api.strategyTester.onProgress((data: any) => {
    testerState.isTesting = true
    testerState.current = data.current
    testerState.total = data.total
    testerState.strategyName = data.strategyName
    updateBenchmarkProgressUI()
  })

  window.api.strategyTester.onStrategyTested(async (report: any) => {
    testerState.reports.set(report.strategyId, report)
    updateOrAppendBenchmarkRow(report)
    await loadStrategies()
  })

  window.api.strategyTester.onCompleted(async (reports: any[]) => {
    testerState.isTesting = false
    if (Array.isArray(reports)) {
      for (const r of reports) {
        testerState.reports.set(r.strategyId, r)
      }
    }
    finishBenchmark(reports)
    await loadStrategies()
  })
}

function updateBenchmarkProgressUI(): void {
  const statusText = document.getElementById('benchmark-status-text')
  const countText = document.getElementById('benchmark-count-text')
  const progressBar = document.getElementById('benchmark-progress-bar')
  const resultsCard = document.getElementById('benchmark-results-card')
  const btn = document.getElementById('btn-start-benchmark') as HTMLButtonElement
  const stopBtn = document.getElementById('btn-stop-benchmark') as HTMLButtonElement
  const spinner = document.getElementById('btn-benchmark-spinner')
  const label = document.getElementById('btn-benchmark-label')

  if (resultsCard) resultsCard.style.display = 'block'
  if (btn) btn.disabled = true
  if (stopBtn) {
    stopBtn.style.display = 'inline-flex'
    stopBtn.disabled = false
  }
  if (spinner) spinner.style.display = 'inline-block'
  if (label) label.textContent = 'Тестирование...'

  if (statusText) {
    statusText.innerHTML = `Тестирование [${testerState.current}/${testerState.total}]: <strong>${testerState.strategyName}</strong>...`
  }
  if (countText) countText.textContent = `${testerState.current} / ${testerState.total}`
  if (progressBar && testerState.total > 0) {
    progressBar.style.width = `${Math.round((testerState.current / testerState.total) * 100)}%`
  }
}

function restoreBenchmarkStateUI(): void {
  const resultsCard = document.getElementById('benchmark-results-card')
  const tbody = document.getElementById('benchmark-results-tbody')
  const stopBtn = document.getElementById('btn-stop-benchmark')
  if (!resultsCard || !tbody) return

  if (testerState.isTesting) {
    resultsCard.style.display = 'block'
    if (stopBtn) stopBtn.style.display = 'inline-flex'
    updateBenchmarkProgressUI()
    // Populate already collected reports
    tbody.innerHTML = ''
    for (const report of testerState.reports.values()) {
      updateOrAppendBenchmarkRow(report)
    }
  } else if (testerState.reports.size > 0) {
    resultsCard.style.display = 'block'
    if (stopBtn) stopBtn.style.display = 'none'
    const statusText = document.getElementById('benchmark-status-text')
    const countText = document.getElementById('benchmark-count-text')
    const progressBar = document.getElementById('benchmark-progress-bar')

    if (progressBar) progressBar.style.width = '100%'
    if (countText) countText.textContent = `${testerState.reports.size} / ${testerState.reports.size}`
    if (statusText) statusText.innerHTML = `Тестирование завершено (${testerState.reports.size} стратегий)`

    tbody.innerHTML = ''
    for (const report of testerState.reports.values()) {
      updateOrAppendBenchmarkRow(report)
    }
  }
}

async function loadStrategies(): Promise<void> {
  const strategies = (await window.api.strategies.getAll()) || []
  const activeId = await window.api.strategies.getActive()
  const reports = (await window.api.strategyTester.getReports()) || {}
  const container = document.getElementById('strategy-list')
  const countBadge = document.getElementById('strategy-count-badge')

  if (countBadge) countBadge.textContent = String(strategies.length)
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
    const report = reports[s.id] || testerState.reports.get(s.id)
    let statusBadge = '<span class="badge" style="background:rgba(255,255,255,0.06); color:var(--text-muted);">Не тестировалась</span>'
    if (report) {
      if (report.internetBroken) {
        statusBadge = '<span class="badge badge-danger">Нарушает сеть</span>'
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
        if (el.checked) selectedStrategyIds.add(id)
        else selectedStrategyIds.delete(id)
        updateSelectAllButtonText()
      }
    })
  })

  // Bind test single strategy
  container.querySelectorAll('button[data-test-single-id]').forEach(btn => {
    btn.addEventListener('click', async (e) => {
      const id = (e.currentTarget as HTMLElement).getAttribute('data-test-single-id')
      if (id) {
        startBenchmark([id])
      }
    })
  })

  // Bind activate strategy
  container.querySelectorAll('button[data-act-id]').forEach(btn => {
    btn.addEventListener('click', async (e) => {
      const id = (e.currentTarget as HTMLElement).getAttribute('data-act-id')
      if (id) {
        await window.api.strategies.setActive(id)
        const strat = await window.api.strategies.getById(id)
        showToast(`Выбрана стратегия: ${strat?.name || id}`, 'success')
        await loadStrategies()
      }
    })
  })

  // Bind edit
  container.querySelectorAll('button[data-edit-id]').forEach(btn => {
    btn.addEventListener('click', async (e) => {
      const id = (e.currentTarget as HTMLElement).getAttribute('data-edit-id')
      if (id) {
        const strat = await window.api.strategies.getById(id)
        if (strat) showEditor(strat)
      }
    })
  })

  // Bind delete
  container.querySelectorAll('button[data-del-id]').forEach(btn => {
    btn.addEventListener('click', async (e) => {
      const id = (e.currentTarget as HTMLElement).getAttribute('data-del-id')
      if (id && confirm('Удалить эту стратегию?')) {
        await window.api.strategies.delete(id)
        selectedStrategyIds.delete(id)
        showToast('Стратегия удалена', 'info')
        await loadStrategies()
      }
    })
  })

  updateSelectAllButtonText()
}

function toggleSelectAll(): void {
  const checkboxes = document.querySelectorAll('.strategy-checkbox') as NodeListOf<HTMLInputElement>
  const allSelected = Array.from(checkboxes).every(chk => chk.checked)

  checkboxes.forEach(chk => {
    chk.checked = !allSelected
    const id = chk.getAttribute('data-chk-id')
    if (id) {
      if (!allSelected) selectedStrategyIds.add(id)
      else selectedStrategyIds.delete(id)
    }
  })

  updateSelectAllButtonText()
}

function updateSelectAllButtonText(): void {
  const btn = document.getElementById('btn-toggle-select-all')
  const checkboxes = document.querySelectorAll('.strategy-checkbox') as NodeListOf<HTMLInputElement>
  if (!btn || checkboxes.length === 0) return

  const allSelected = Array.from(checkboxes).every(chk => chk.checked)
  btn.textContent = allSelected ? 'Снять выделение' : 'Выбрать все'
}

async function startBenchmark(specificIds?: string[]): Promise<void> {
  if (testerState.isTesting) {
    showToast('Тестирование уже выполняется', 'warning')
    return
  }

  const allStrategies = await window.api.strategies.getAll()
  let targetIds = specificIds || Array.from(selectedStrategyIds)

  if (targetIds.length === 0) {
    targetIds = allStrategies.map((s: any) => s.id)
  }

  testerState.isTesting = true
  testerState.current = 0
  testerState.total = targetIds.length
  testerState.reports.clear()

  const resultsCard = document.getElementById('benchmark-results-card')
  const tbody = document.getElementById('benchmark-results-tbody')
  const progressBar = document.getElementById('benchmark-progress-bar')
  const statusText = document.getElementById('benchmark-status-text')
  const countText = document.getElementById('benchmark-count-text')
  const btn = document.getElementById('btn-start-benchmark') as HTMLButtonElement
  const spinner = document.getElementById('btn-benchmark-spinner')
  const label = document.getElementById('btn-benchmark-label')

  if (resultsCard) resultsCard.style.display = 'block'
  if (tbody) tbody.innerHTML = ''
  if (progressBar) progressBar.style.width = '0%'
  if (statusText) statusText.textContent = `Запуск тестирования ${targetIds.length} стратегий...`
  if (countText) countText.textContent = `0 / ${targetIds.length}`
  if (btn) btn.disabled = true
  if (spinner) spinner.style.display = 'inline-block'
  if (label) label.textContent = 'Тестирование...'

  try {
    await window.api.strategyTester.testAll(targetIds)
  } catch (err: any) {
    showToast(`Ошибка автоподбора: ${err.message}`, 'error')
    testerState.isTesting = false
    const stopBtn = document.getElementById('btn-stop-benchmark')
    if (stopBtn) stopBtn.style.display = 'none'
    if (btn) {
      btn.disabled = false
      if (spinner) spinner.style.display = 'none'
      if (label) label.textContent = 'Начать автоподбор'
    }
  }
}

function updateOrAppendBenchmarkRow(report: any): void {
  const tbody = document.getElementById('benchmark-results-tbody')
  if (!tbody) return

  // Group test results by category
  const groups: Record<string, any[]> = {}
  for (const r of report.results || []) {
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

  const rowHtml = `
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

  const existingRow = document.getElementById(`bench-row-${report.strategyId}`)
  if (existingRow) {
    existingRow.innerHTML = rowHtml
    bindApplyButton(existingRow, report)
  } else {
    const newRow = document.createElement('tr')
    newRow.id = `bench-row-${report.strategyId}`
    newRow.innerHTML = rowHtml
    bindApplyButton(newRow, report)
    tbody.appendChild(newRow)
  }
}

function bindApplyButton(row: HTMLElement, report: any): void {
  row.querySelector('button[data-apply-bench-id]')?.addEventListener('click', async () => {
    await window.api.strategies.setActive(report.strategyId)
    showToast(`Применена стратегия: ${report.strategyName}`, 'success')
    await loadStrategies()
  })
}

function finishBenchmark(reports: any[]): void {
  testerState.isTesting = false
  const btn = document.getElementById('btn-start-benchmark') as HTMLButtonElement
  const stopBtn = document.getElementById('btn-stop-benchmark')
  const spinner = document.getElementById('btn-benchmark-spinner')
  const label = document.getElementById('btn-benchmark-label')
  const statusText = document.getElementById('benchmark-status-text')
  const progressBar = document.getElementById('benchmark-progress-bar')

  if (stopBtn) stopBtn.style.display = 'none'
  if (btn) btn.disabled = false
  if (spinner) spinner.style.display = 'none'
  if (label) label.textContent = 'Перепроверить'
  if (progressBar) progressBar.style.width = '100%'

  const workingCount = (reports || []).filter(r => r.working && !r.internetBroken).length
  if (statusText) {
    statusText.innerHTML = `Тестирование завершено. Найдено рабочих стратегий: <strong>${workingCount}</strong> из <strong>${(reports || []).length}</strong>`
  }

  if (workingCount > 0) {
    const best = reports[0]
    showToast(`Рекомендуется: ${best.strategyName}`, 'success', 6000)
  } else {
    showToast('Не удалось подобрать рабочую стратегию для вашей сети.', 'warning')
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
    await window.api.strategies.save(strategy)
    showToast('Стратегия обновлена', 'success')
  } else {
    await window.api.strategies.save(strategy)
    showToast('Стратегия создана', 'success')
  }

  hideEditor()
}

function escapeHtml(str: string): string {
  if (!str) return ''
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;')
}

async function previewCommand(): Promise<void> {
  const val = (id: string): string => (document.getElementById(id) as HTMLInputElement)?.value?.trim() || ''
  const luaDesyncInputs = document.querySelectorAll('.lua-desync-input') as NodeListOf<HTMLInputElement>
  const luaDesync = Array.from(luaDesyncInputs).map(input => input.value.trim()).filter(Boolean)

  const tempStrat = {
    id: val('edit-strategy-id') || 'temp',
    name: val('edit-name') || 'Новая стратегия',
    wfTcpOut: val('edit-wf-tcp-out'),
    wfUdpOut: val('edit-wf-udp-out'),
    wfTcpIn: val('edit-wf-tcp-in'),
    wfUdpIn: val('edit-wf-udp-in'),
    filterTcp: val('edit-filter-tcp'),
    filterUdp: val('edit-filter-udp'),
    filterL7: val('edit-filter-l7'),
    hostlistDomains: val('edit-hostlist-domains'),
    hostlistExcludeDomains: val('edit-hostlist-exclude'),
    luaDesync,
    outRange: val('edit-out-range'),
    inRange: val('edit-in-range'),
    payload: val('edit-payload'),
    customArgs: val('edit-custom-args'),
    enabled: true
  }

  const preview = document.getElementById('cmd-preview')
  if (preview) {
    try {
      const cli = await window.api.winws.buildCommand(tempStrat)
      preview.textContent = `winws2.exe ${cli}`
    } catch {
      preview.textContent = `winws2.exe --wf-tcp-out=${val('edit-wf-tcp-out')} --filter-tcp=${val('edit-filter-tcp')}`
    }
  }
}

function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
}
