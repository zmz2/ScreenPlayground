import { defineStore } from 'pinia'
import {
  convertAndPersist,
  fetchHistory,
  getCatalog,
  previewConversion,
  replaceLocalHistory,
  resetWinConvert95MockSession,
} from '@/apps/win-convert95/services/mockApi'
import { eventBus } from '@/shared/controller'
import { createSessionRng, pickByRng, randomInt, shuffleByRng } from '@/shared/utils/sessionRandom'

const sessionRng = createSessionRng()
const MAX_ACTION_HISTORY = 18
const MAX_FAVORITES = 12
const MAX_BATCH_VALUES = 20
const QUICK_PAIR_BLUEPRINTS = [
  {
    id: 'pipe-mm',
    label: 'Pipe Diameter in to mm',
    note: 'Most common diameter conversion in engineering sites.',
    categoryId: 'length',
    fromUnitId: 'in',
    toUnitId: 'mm',
    min: 1,
    max: 36,
  },
  {
    id: 'road-mi',
    label: 'Road Distance Conversion',
    note: 'Quickly convert kilometers to miles.',
    categoryId: 'length',
    fromUnitId: 'km',
    toUnitId: 'mi',
    min: 5,
    max: 480,
  },
  {
    id: 'cargo-lb',
    label: 'Cargo Weight kg to lb',
    note: 'Common dual-unit reference for cargo transport.',
    categoryId: 'mass',
    fromUnitId: 'kg',
    toUnitId: 'lb',
    min: 10,
    max: 360,
  },
  {
    id: 'cooling-f',
    label: 'Cold Chain Fahrenheit Check',
    note: 'Temperature-controlled transfers often use C/F.',
    categoryId: 'temperature',
    fromUnitId: 'c',
    toUnitId: 'f',
    min: -20,
    max: 48,
  },
  {
    id: 'storage-gib',
    label: 'Storage Capacity Reference',
    note: 'Difference between GB and GiB is more intuitive for ops.',
    categoryId: 'data',
    fromUnitId: 'gb',
    toUnitId: 'gib',
    min: 16,
    max: 960,
  },
  {
    id: 'tank-gal',
    label: 'Tank Volume L to Gal',
    note: 'Volume standards are often mixed on equipment nameplates.',
    categoryId: 'volume',
    fromUnitId: 'l',
    toUnitId: 'gal_us',
    min: 8,
    max: 260,
  },
  {
    id: 'wind-knot',
    label: 'Wind Speed Knot Conversion',
    note: 'Shipping and weather references can be directly verified.',
    categoryId: 'speed',
    fromUnitId: 'kmh',
    toUnitId: 'knot',
    min: 10,
    max: 180,
  },
  {
    id: 'energy-btu',
    label: 'Energy BTU Reference',
    note: 'HVAC and energy reviews often need unit alignment.',
    categoryId: 'energy',
    fromUnitId: 'kwh',
    toUnitId: 'btu',
    min: 1,
    max: 48,
  },
]

function emitWin95Event (name, payload = {}) {
  eventBus.emit(`apps:win-convert95:${name}`, payload)
}

function clone (value) {
  try {
    return JSON.parse(JSON.stringify(value ?? null))
  } catch {
    return null
  }
}

function makeId (prefix = 'win95') {
  return `${prefix}-${Date.now()}-${randomInt(0, 0xFF_FF_FF, sessionRng).toString(16).slice(2, 8)}`
}

function toText (value, fallback = '') {
  const text = String(value || '').trim()
  return text || fallback
}

function nowText (ts = Date.now()) {
  return new Date(ts).toLocaleString('zh-CN', { hour12: false })
}

function pickRandom (items = [], count = 1) {
  const pool = [...items]
  for (let i = pool.length - 1; i > 0; i -= 1) {
    const j = randomInt(0, i, sessionRng)
    ;[pool[i], pool[j]] = [pool[j], pool[i]]
  }
  return pool.slice(0, Math.max(1, count))
}

function findCategory (catalog = [], categoryId = '') {
  return catalog.find(item => item.id === categoryId) || null
}

function findUnit (category = null, unitId = '') {
  return (category?.units || []).find(item => item.id === unitId) || null
}

function defaultUnits (category) {
  const units = Array.isArray(category?.units) ? category.units : []
  const first = units[0]?.id || ''
  const second = units[1]?.id || first
  return {
    fromUnitId: first,
    toUnitId: second,
  }
}

function formatPairText (store) {
  const category = findCategory(store.catalog, store.categoryId)
  const from = findUnit(category, store.fromUnitId)
  const to = findUnit(category, store.toUnitId)
  return `${from?.name || store.fromUnitId || '-'} → ${to?.name || store.toUnitId || '-'}`
}

function summarizeSnapshot (store) {
  const category = findCategory(store.catalog, store.categoryId)
  return {
    sessionTag: store.sessionTag,
    categoryName: category?.name || 'No category selected',
    pairText: formatPairText(store),
    inputValue: String(store.inputValue || ''),
    outputText: String(store.outputText || ''),
    historyCount: Number(store.history.length || 0),
    syncMode: store.syncMode,
    showHistory: !!store.showHistory,
  }
}

function serializeSnapshot (store) {
  return clone({
    sessionActive: store.sessionActive,
    ready: store.ready,
    catalog: store.catalog,
    categoryId: store.categoryId,
    fromUnitId: store.fromUnitId,
    toUnitId: store.toUnitId,
    inputValue: store.inputValue,
    outputValue: store.outputValue,
    outputText: store.outputText,
    precisionMode: store.precisionMode,
    syncMode: store.syncMode,
    statusText: store.statusText,
    history: store.history,
    sessionTag: store.sessionTag,
    scenarioTitle: store.scenarioTitle,
    scenarioHint: store.scenarioHint,
    quickPairs: store.quickPairs,
    showHistory: store.showHistory,
    showHelpPanel: store.showHelpPanel,
    showAboutPanel: store.showAboutPanel,
    lastActionText: store.lastActionText,
    exportCount: store.exportCount,
    lastExportAt: store.lastExportAt,
    activeQuickPairId: store.activeQuickPairId,
    favorites: store.favorites,
    batchInput: store.batchInput,
    batchResults: store.batchResults,
  })
}

function restoreSnapshot (store, snapshot = {}) {
  const source = clone(snapshot) || {}
  store.sessionActive = !!source.sessionActive
  store.ready = !!source.ready
  store.catalog = Array.isArray(source.catalog) && source.catalog.length > 0 ? source.catalog : getCatalog()
  store.categoryId = String(source.categoryId || '')
  store.fromUnitId = String(source.fromUnitId || '')
  store.toUnitId = String(source.toUnitId || '')
  store.inputValue = String(source.inputValue ?? '')
  store.outputValue = Number(source.outputValue || 0)
  store.outputText = String(source.outputText || '')
  store.precisionMode = String(source.precisionMode || 'auto_scientific')
  store.syncMode = String(source.syncMode || 'local_fallback')
  store.statusText = String(source.statusText || 'Conversion state restored.')
  store.history = Array.isArray(source.history) ? source.history : []
  store.sessionTag = String(source.sessionTag || '')
  store.scenarioTitle = String(source.scenarioTitle || '')
  store.scenarioHint = String(source.scenarioHint || '')
  store.quickPairs = Array.isArray(source.quickPairs) ? source.quickPairs : []
  store.showHistory = source.showHistory !== false
  store.showHelpPanel = !!source.showHelpPanel
  store.showAboutPanel = !!source.showAboutPanel
  store.lastActionText = String(source.lastActionText || '')
  store.exportCount = Number(source.exportCount || 0)
  store.lastExportAt = String(source.lastExportAt || '')
  store.activeQuickPairId = String(source.activeQuickPairId || '')
  store.favorites = Array.isArray(source.favorites) ? source.favorites : []
  store.batchInput = String(source.batchInput || '')
  store.batchResults = Array.isArray(source.batchResults) ? source.batchResults : []
  replaceLocalHistory(store.history)
}

function recordHistory (store, { reason = '', title = '', detail = '' } = {}) {
  const entry = {
    id: makeId('win95-history'),
    reason,
    title,
    detail,
    createdAt: nowText(),
    summary: summarizeSnapshot(store),
    state: serializeSnapshot(store),
  }
  store.actionHistory = [entry, ...(store.actionHistory || [])].slice(0, MAX_ACTION_HISTORY)
  return entry
}

function buildSessionTag () {
  const suffix = Math.random().toString(36).slice(2, 6).toUpperCase()
  return `WC95-${suffix}-${randomInt(10, 98)}`
}

function buildScenario (catalog = []) {
  const category = pickRandom(catalog, 1)[0] || catalog[0] || null
  const tips = [
    'For engineering tasks, check pipe diameter, energy consumption, and cold chain conversions first.',
    'For daily tasks, start with distance, volume, and temperature conversions.',
    'For operations tasks, capacity, power, and pressure conversions are commonly used.',
    'Suggested order: Switch units → Calculate → View history.',
  ]
  return {
    title: category ? `Current recommendation: ${category.name} conversion` : 'Current recommendation: General conversion',
    hint: pickRandom(tips, 1)[0] || tips[0],
  }
}

function buildQuickPairs (catalog = []) {
  return pickRandom(QUICK_PAIR_BLUEPRINTS, 4).map((item, index) => {
    const category = findCategory(catalog, item.categoryId)
    const from = findUnit(category, item.fromUnitId)
    const to = findUnit(category, item.toUnitId)
    return {
      id: `${item.id}-${index}`,
      label: item.label,
      note: item.note,
      categoryId: item.categoryId,
      fromUnitId: item.fromUnitId,
      toUnitId: item.toUnitId,
      inputValue: String(randomInt(item.min, item.max)),
      fromUnitName: from?.name || item.fromUnitId,
      toUnitName: to?.name || item.toUnitId,
      categoryName: category?.name || item.categoryId,
    }
  })
}

function createBaseState () {
  return {
    sessionActive: false,
    ready: false,
    busy: false,
    catalog: getCatalog(),
    categoryId: '',
    fromUnitId: '',
    toUnitId: '',
    inputValue: '10',
    outputValue: 0,
    outputText: '',
    precisionMode: 'auto_scientific',
    syncMode: 'mysql',
    statusText: 'Ready.',
    history: [],
    sessionTag: '',
    scenarioTitle: '',
    scenarioHint: '',
    quickPairs: [],
    actionHistory: [],
    restoredCount: 0,
    exportCount: 0,
    lastExportAt: '',
    showHistory: true,
    showHelpPanel: false,
    showAboutPanel: false,
    lastActionText: '',
    activeQuickPairId: '',
    favorites: [],
    batchInput: '',
    batchResults: [],
  }
}

let calculateTimer = null

export const useWinConvert95Store = defineStore('win-convert95-app', {
  state: () => createBaseState(),
  getters: {
    categoryOptions (state) {
      return state.catalog
    },
    currentCategory (state) {
      return findCategory(state.catalog, state.categoryId)
    },
    unitOptions () {
      return this.currentCategory?.units || []
    },
    historyCount (state) {
      return state.history.length
    },
    syncModeLabel (state) {
      if (state.syncMode === 'mysql') {
        return 'Data source: Cloud records'
      }
      return 'Data source: Recent records'
    },
    historyPreview (state) {
      return state.actionHistory.slice(0, 6)
    },
    canRestore (state) {
      return state.actionHistory.length > 0
    },
  },
  actions: {
    async startSession ({ force = false } = {}) {
      if (this.sessionActive && !force && this.ready) {
        return this.history
      }

      resetWinConvert95MockSession()
      Object.assign(this, createBaseState())
      this.catalog = getCatalog()
      this.quickPairs = buildQuickPairs(this.catalog)
      const starter = pickRandom(this.quickPairs, 1)[0] || null
      const fallbackCategory = starter
        ? findCategory(this.catalog, starter.categoryId)
        : pickRandom(this.catalog, 1)[0] || this.catalog[0] || null
      this.categoryId = starter?.categoryId || fallbackCategory?.id || ''
      const defaults = starter
        ? { fromUnitId: starter.fromUnitId, toUnitId: starter.toUnitId }
        : defaultUnits(fallbackCategory)
      this.fromUnitId = defaults.fromUnitId
      this.toUnitId = defaults.toUnitId
      this.inputValue = starter?.inputValue || String(randomInt(5, 240))
      this.sessionTag = buildSessionTag()
      const scenario = buildScenario(this.catalog)
      this.scenarioTitle = scenario.title
      this.scenarioHint = scenario.hint
      await this.hydrate({ preserveStatus: true })
      this.updatePreview({ silent: true })
      this.statusText = `Ready (${this.sessionTag}), default combo is ${this.currentCategory?.name || 'conversion'} ${formatPairText(this)}.`
      this.lastActionText = 'You can apply a common combo first, then perform conversion.'
      this.sessionActive = true
      this.ready = true
      return this.history
    },
    endSession () {
      this.sessionActive = false
    },
    ensureValidUnits () {
      const category = this.currentCategory
      if (!category) {
        return
      }
      const units = category.units || []
      const hasFrom = units.some(item => item.id === this.fromUnitId)
      const hasTo = units.some(item => item.id === this.toUnitId)
      const defaults = defaultUnits(category)
      if (!hasFrom) {
        this.fromUnitId = defaults.fromUnitId
      }
      if (!hasTo) {
        this.toUnitId = defaults.toUnitId
      }
    },
    updatePreview ({ silent = false, reason = '' } = {}) {
      this.ensureValidUnits()
      if (!this.categoryId) {
        return false
      }

      const payload = {
        categoryId: this.categoryId,
        fromUnitId: this.fromUnitId,
        toUnitId: this.toUnitId,
        inputValue: this.inputValue,
      }

      try {
        const preview = previewConversion(payload)
        this.outputValue = Number(preview.outputValue || 0)
        this.outputText = String(preview.outputText || '0')
        this.precisionMode = preview.precisionMode || 'auto_scientific'
        if (!silent) {
          const prefix = reason ? `${reason}：` : 'Preview updated:'
          this.statusText = `${prefix}${formatPairText(this)}`
        }
        eventBus.emit('apps:win-convert95:update_preview', { action: 'update_preview' })
        return true
      } catch (error) {
        this.outputValue = 0
        this.outputText = ''
        if (!silent) {
          this.statusText = String(error?.message || 'Input value must be a number.')
        }
        return false
      }
    },
    async hydrate ({ preserveStatus = false } = {}) {
      if (!this.categoryId) {
        const category = this.catalog[0] || null
        this.categoryId = category?.id || ''
        const defaults = defaultUnits(category)
        this.fromUnitId = defaults.fromUnitId
        this.toUnitId = defaults.toUnitId
      }
      this.ensureValidUnits()

      const { items, syncMode } = await fetchHistory(80)
      this.history = Array.isArray(items) ? items : []
      this.syncMode = syncMode || 'mysql'
      replaceLocalHistory(this.history)
      emitWin95Event('refresh_history', {
        source: 'hydrate',
        count: this.history.length,
        syncMode: this.syncMode,
      })
      if (!preserveStatus) {
        this.statusText = this.syncMode === 'mysql'
          ? 'Connected to record service.'
          : 'Record service unavailable, switched to recent records.'
      }
      this.ready = true
    },
    async refreshHistoryFromFileMenu () {
      const { items, syncMode } = await fetchHistory(80)
      this.history = Array.isArray(items) ? items : []
      this.syncMode = syncMode || 'mysql'
      replaceLocalHistory(this.history)
      emitWin95Event('refresh_history', {
        source: 'file_menu',
        count: this.history.length,
        syncMode: this.syncMode,
      })
      this.statusText = this.syncMode === 'mysql'
        ? 'Refreshed online history.'
        : 'Record service unavailable, refreshed recent records.'
      this.lastActionText = 'Record list updated. You can open any entry to continue calculation.'
    },
    setCategory (categoryId = '') {
      const nextId = toText(categoryId)
      if (!nextId || nextId === this.categoryId) {
        return
      }
      const nextCategory = findCategory(this.catalog, nextId)
      if (!nextCategory) {
        return
      }
      this.categoryId = nextCategory.id
      const defaults = defaultUnits(nextCategory)
      this.fromUnitId = defaults.fromUnitId
      this.toUnitId = defaults.toUnitId
      this.activeQuickPairId = ''
      eventBus.emit('apps:win-convert95:select_category', { categoryId: this.categoryId })
      this.updatePreview({ reason: 'Category switched' })
    },
    setFromUnit (unitId = '') {
      const next = toText(unitId)
      if (!next || next === this.fromUnitId) {
        return
      }
      this.fromUnitId = next
      this.activeQuickPairId = ''
      this.updatePreview({ reason: 'Source unit switched' })
    },
    setToUnit (unitId = '') {
      const next = toText(unitId)
      if (!next || next === this.toUnitId) {
        return
      }
      this.toUnitId = next
      this.activeQuickPairId = ''
      this.updatePreview({ reason: 'Target unit switched' })
    },
    setInputValue (value = '') {
      this.inputValue = String(value ?? '')
      this.activeQuickPairId = ''
      this.updatePreview({ reason: 'Input value updated' })
    },
    applyQuickPair (pairId = '') {
      const pair = this.quickPairs.find(item => item.id === pairId)
      if (!pair) {
        return false
      }
      recordHistory(this, {
        reason: 'apply-quick-pair',
        title: `Before applying example: ${pair.label}`,
        detail: 'Preparing to replace category, units, and input values for quick calculation.',
      })
      this.categoryId = pair.categoryId
      this.fromUnitId = pair.fromUnitId
      this.toUnitId = pair.toUnitId
      this.inputValue = pair.inputValue
      this.activeQuickPairId = pair.id
      this.updatePreview({ reason: `Applied example ${pair.label}` })
      this.lastActionText = `Applied "${pair.label}". You can calculate now.`
      emitWin95Event('apply_quick_pair', {
        pairId: pair.id,
        categoryId: pair.categoryId,
        fromUnitId: pair.fromUnitId,
        toUnitId: pair.toUnitId,
      })
      return true
    },
    saveCheckpoint () {
      recordHistory(this, {
        reason: 'manual-checkpoint',
        title: `Conversion node: ${this.currentCategory?.name || 'Unit Converter 95'}`,
        detail: 'Saving current input combo for later use.',
      })
      this.statusText = 'Current input saved.'
      this.lastActionText = 'Current input saved. You can continue calculating or view the history page.'
      emitWin95Event('save_checkpoint', {
        actionHistoryCount: this.actionHistory.length,
        categoryId: this.categoryId,
      })
      return true
    },
    restoreAction (snapshotId = '') {
      const entry = this.actionHistory.find(item => item.id === snapshotId) || this.actionHistory[0]
      if (!entry) {
        return false
      }
      restoreSnapshot(this, entry.state)
      this.restoredCount += 1
      this.statusText = `Opened: ${entry.title}`
      this.lastActionText = `Opened record from ${entry.createdAt}.`
      emitWin95Event('restore_action', {
        snapshotId: entry.id,
        restoredCount: this.restoredCount,
      })
      return true
    },
    restoreLatestAction () {
      return this.restoreAction(this.actionHistory[0]?.id || '')
    },
    swapUnits () {
      recordHistory(this, {
        reason: 'swap-units',
        title: `Before swap: ${formatPairText(this)}`,
        detail: 'Swap source and target units, then refresh results.',
      })
      const from = this.fromUnitId
      const to = this.toUnitId
      this.fromUnitId = to
      this.toUnitId = from
      this.activeQuickPairId = ''
      this.updatePreview({ reason: 'Source and target units swapped' })
      this.lastActionText = `Units swapped. Current combo is ${formatPairText(this)}.`
      emitWin95Event('swap_units', {
        categoryId: this.categoryId,
        fromUnitId: this.fromUnitId,
        toUnitId: this.toUnitId,
      })
    },
    resetInput () {
      recordHistory(this, {
        reason: 'reset-input',
        title: 'Before reset: Keep current conversion',
        detail: 'Clear current input and output to start a new conversion.',
      })
      this.inputValue = '0'
      this.outputValue = 0
      this.outputText = '0'
      this.activeQuickPairId = ''
      this.statusText = 'Input and results reset.'
      this.lastActionText = 'Reset to zero. You can continue entering new values.'
      emitWin95Event('reset_input', {
        categoryId: this.categoryId,
      })
    },
    noteExportResult ({ success = false, count = 0 } = {}) {
      if (success) {
        recordHistory(this, {
          reason: 'export-history',
          title: `Before export: ${count} history records`,
          detail: 'Export current records for archiving or review.',
        })
        this.exportCount += 1
        this.lastExportAt = nowText()
        this.statusText = `Exported ${count} records.`
        this.lastActionText = `Export complete. Total ${this.exportCount} times.`
        emitWin95Event('export_history', {
          count,
          exportCount: this.exportCount,
        })
        return
      }
      this.statusText = 'Export not supported in current environment. Please try again later.'
      this.lastActionText = 'Export failed. Current data unchanged.'
    },
    toggleHistoryPanel () {
      this.showHistory = !this.showHistory
      this.statusText = this.showHistory ? 'History sidebar shown.' : 'History sidebar hidden.'
      emitWin95Event('toggle_history_panel', {
        visible: this.showHistory,
      })
    },
    toggleHelpPanel () {
      this.showHelpPanel = !this.showHelpPanel
      if (!this.showHelpPanel) {
        this.showAboutPanel = false
      }
      this.statusText = this.showHelpPanel ? 'Quick guide opened.' : 'Quick guide closed.'
      emitWin95Event('toggle_help_panel', {
        visible: this.showHelpPanel,
      })
    },
    openHelpPanel () {
      this.showHelpPanel = true
      this.statusText = 'How to use opened.'
      emitWin95Event('open_help_panel', { visible: true })
    },
    openAboutPanel () {
      this.showAboutPanel = true
      this.statusText = 'Version info opened.'
      emitWin95Event('open_about_panel', { visible: true })
    },
    closeHelpPanel () {
      this.showHelpPanel = false
      this.statusText = 'How to use closed.'
      emitWin95Event('close_help_panel', { visible: false })
    },
    closeAboutPanel () {
      this.showAboutPanel = false
      this.statusText = 'Version info closed.'
      emitWin95Event('close_about_panel', { visible: false })
    },
    addFavorite () {
      const category = findCategory(this.catalog, this.categoryId)
      const from = findUnit(category, this.fromUnitId)
      const to = findUnit(category, this.toUnitId)
      if (!this.categoryId || !this.fromUnitId || !this.toUnitId) {
        this.statusText = 'Please select a valid unit and category first.'
        return false
      }
      const alreadyExists = this.favorites.some(
        fav => fav.categoryId === this.categoryId && fav.fromUnitId === this.fromUnitId && fav.toUnitId === this.toUnitId,
      )
      if (alreadyExists) {
        this.statusText = 'This combo is already in favorites.'
        return false
      }
      if (this.favorites.length >= MAX_FAVORITES) {
        this.favorites = this.favorites.slice(0, MAX_FAVORITES - 1)
      }
      const favorite = {
        id: makeId('fav'),
        name: `${from?.name || this.fromUnitId} → ${to?.name || this.toUnitId}`,
        categoryId: this.categoryId,
        categoryName: category?.name || 'Uncategorized',
        fromUnitId: this.fromUnitId,
        toUnitId: this.toUnitId,
        createdAt: nowText(),
      }
      this.favorites = [favorite, ...this.favorites]
      this.statusText = `Added "${favorite.name}" to favorites. Total ${this.favorites.length} items.`
      this.lastActionText = `Current unit combo added to favorites.`
      emitWin95Event('add_favorite', {
        favoriteId: favorite.id,
        count: this.favorites.length,
        categoryId: favorite.categoryId,
        fromUnitId: favorite.fromUnitId,
        toUnitId: favorite.toUnitId,
        createdAt: favorite.createdAt,
      })
      return true
    },
    loadFavorite (favoriteId = '') {
      const fav = this.favorites.find(item => item.id === favoriteId)
      if (!fav) {
        return false
      }
      this.categoryId = fav.categoryId
      this.fromUnitId = fav.fromUnitId
      this.toUnitId = fav.toUnitId
      this.activeQuickPairId = ''
      this.updatePreview({ reason: `Loaded favorite ${fav.name}` })
      this.lastActionText = `Loaded favorite "${fav.name}". You can continue calculating.`
      emitWin95Event('load_favorite', {
        favoriteId: fav.id,
        name: fav.name,
        categoryId: fav.categoryId,
        fromUnitId: fav.fromUnitId,
        toUnitId: fav.toUnitId,
      })
      return true
    },
    removeFavorite (favoriteId = '') {
      const initialLength = this.favorites.length
      const favorite = this.favorites.find(item => item.id === favoriteId)
      this.favorites = this.favorites.filter(item => item.id !== favoriteId)
      if (this.favorites.length < initialLength) {
        this.statusText = `Removed favorite item. ${this.favorites.length} items remaining.`
        this.lastActionText = 'Removed from favorites.'
        emitWin95Event('remove_favorite', {
          favoriteId,
          count: this.favorites.length,
          categoryId: favorite?.categoryId,
          fromUnitId: favorite?.fromUnitId,
          toUnitId: favorite?.toUnitId,
        })
        return true
      }
      return false
    },
    setBatchInput (text = '') {
      this.batchInput = String(text ?? '')
    },
    batchConvert () {
      if (!this.categoryId || !this.fromUnitId || !this.toUnitId) {
        this.statusText = 'Please select a valid unit and category first.'
        return []
      }
      const category = findCategory(this.catalog, this.categoryId)
      const from = findUnit(category, this.fromUnitId)
      const to = findUnit(category, this.toUnitId)
      const lines = this.batchInput.split(/[\n,;，；]+/).map(line => line.trim()).filter(Boolean)
      if (lines.length === 0) {
        this.statusText = 'Please enter at least one value to convert.'
        return []
      }
      const results = []
      for (const line of lines.slice(0, MAX_BATCH_VALUES)) {
        const num = Number(line)
        if (Number.isNaN(num) || !Number.isFinite(num)) {
          results.push({
            input: line,
            output: 'Invalid value',
            error: true,
          })
          continue
        }
        try {
          const payload = {
            categoryId: this.categoryId,
            fromUnitId: this.fromUnitId,
            toUnitId: this.toUnitId,
            inputValue: String(num),
          }
          const preview = previewConversion(payload)
          results.push({
            input: String(num),
            output: String(preview.outputText || '0'),
            error: false,
          })
        } catch {
          results.push({
            input: String(num),
            output: 'Conversion failed',
            error: true,
          })
        }
      }
      this.batchResults = results
      this.statusText = `Batch conversion complete. ${results.length} items.`
      this.lastActionText = `Completed ${results.length} batch conversions: ${from?.name || this.fromUnitId} → ${to?.name || this.toUnitId}.`
      emitWin95Event('batch_convert', {
        count: results.length,
        categoryId: this.categoryId,
        fromUnitId: this.fromUnitId,
        toUnitId: this.toUnitId,
        fromUnit: from?.name || this.fromUnitId,
        toUnit: to?.name || this.toUnitId,
        largestOutput: results
          .filter(item => !item.error && Number.isFinite(Number(item.output)))
          .reduce((maximum, item) => Math.max(maximum, Number(item.output)), Number.NEGATIVE_INFINITY),
      })
      return results
    },
    clearBatch () {
      this.batchInput = ''
      this.batchResults = []
      this.statusText = 'Batch conversion cleared.'
    },
    async calculate () {
      if (calculateTimer) {
        return
      }
      calculateTimer = setTimeout(() => {
        calculateTimer = null
      }, 500)
      if (this.busy) {
        return
      }
      this.ensureValidUnits()
      const previewOk = this.updatePreview({ silent: true })
      if (!previewOk) {
        this.statusText = 'Input value must be a number.'
        return
      }

      const category = this.currentCategory
      const from = findUnit(category, this.fromUnitId)
      const to = findUnit(category, this.toUnitId)
      recordHistory(this, {
        reason: 'calculate',
        title: `Before conversion: ${this.inputValue} ${from?.name || this.fromUnitId} → ${to?.name || this.toUnitId}`,
        detail: 'Perform conversion and save to records for comparison and tracking.',
      })

      this.busy = true
      try {
        const payload = {
          categoryId: this.categoryId,
          fromUnitId: this.fromUnitId,
          toUnitId: this.toUnitId,
          inputValue: this.inputValue,
        }
        const response = await convertAndPersist(payload)
        const result = response?.result || {}
        this.outputValue = Number(result.outputValue || 0)
        this.outputText = String(result.outputText || '0')
        this.precisionMode = result.precisionMode || 'auto_scientific'
        this.syncMode = response?.syncMode || 'mysql'
        if (response?.historyItem) {
          this.history = [response.historyItem, ...this.history].slice(0, 300)
          replaceLocalHistory(this.history)
        }
        emitWin95Event('calculate', {
          categoryId: this.categoryId,
          fromUnitId: this.fromUnitId,
          toUnitId: this.toUnitId,
          inputValue: this.inputValue,
          outputText: this.outputText,
          syncMode: this.syncMode,
          historyCount: this.history.length,
        })
        this.statusText = this.syncMode === 'mysql'
          ? 'Conversion complete. Result saved to records.'
          : 'Conversion complete. Result saved to recent records (service unavailable).'
        this.lastActionText = `Completed ${this.inputValue} ${from?.name || this.fromUnitId} → ${to?.name || this.toUnitId}. Result: ${this.outputText}.`
      } catch (error) {
        this.statusText = `Conversion failed：${String(error?.message || error)}`
      } finally {
        this.busy = false
      }
    },
    exportHistory () {
      eventBus.emit('apps:win-convert95:export_history', {})
    },
  },
})

eventBus.on('controller:collect', ({ app }) => {
  if (app !== 'win-convert95') {
    return
  }

  const store = useWinConvert95Store()
  eventBus.emit('task:collected', {
    app: 'win-convert95',
    state: {
      sessionTag: store.sessionTag,
      categoryId: store.categoryId,
      fromUnitId: store.fromUnitId,
      toUnitId: store.toUnitId,
      inputValue: store.inputValue,
      outputText: store.outputText,
      precisionMode: store.precisionMode,
      syncMode: store.syncMode,
      historyCount: store.history.length,
      actionHistoryCount: store.actionHistory.length,
      restoredCount: store.restoredCount,
      exportCount: store.exportCount,
      showHistory: store.showHistory,
      showHelpPanel: store.showHelpPanel,
      showAboutPanel: store.showAboutPanel,
      activeQuickPairId: store.activeQuickPairId,
      lastActionText: store.lastActionText,
      ready: store.ready,
    },
  })
})
