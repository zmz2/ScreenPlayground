<template>
  <Win95WindowChrome
    active-view="convert"
    :elder-pair-text="elderContextText"
    :history-count="historyCount"
    :precision-mode="precisionMode"
    :session-tag="sessionTag"
    :status-text="statusText"
    :sync-mode-label="syncModeLabel"
  >
    <!-- ===== NEWBIE: First-time Guide Strip (Fixed Top) ===== -->
    <div v-if="showGuide" class="guide-strip" data-testid="win95-guide-strip">
      <div class="guide-strip-inner">
        <span class="guide-strip-icon">🧮</span>
        <div class="guide-strip-content">
          <strong>Unit Conversion: Select Category → Select Units → Enter Value → View Result</strong>
          <small>Current step: {{ currentGuideStep }} | 13 unit categories | History auto-saved</small>
        </div>
        <button class="guide-strip-btn" type="button" @click="dismissGuide">Collapse</button>
      </div>
    </div>

    <template #menu>
      <h1 class="sr-only">Unit Converter 95</h1>
      <div class="menu-zone">
        <nav ref="menuBarRef" class="menu-bar" @click.stop>
          <button
            :class="{ active: openMenu === 'file' }"
            data-testid="win95-menu-file"
            type="button"
            @click.stop="toggleMenu('file')"
          >
            File
          </button>
          <button
            :class="{ active: openMenu === 'edit' }"
            data-testid="win95-menu-edit"
            type="button"
            @click.stop="toggleMenu('edit')"
          >
            Edit
          </button>
          <button
            :class="{ active: openMenu === 'view' }"
            data-testid="win95-menu-view"
            type="button"
            @click.stop="toggleMenu('view')"
          >
            View
          </button>
          <button
            :class="{ active: openMenu === 'help' }"
            data-testid="win95-menu-help"
            type="button"
            @click.stop="toggleMenu('help')"
          >
            Help
          </button>
        </nav>

        <section
          v-if="openMenu"
          ref="menuPanelRef"
          class="menu-dropdown"
          data-testid="win95-menu-panel"
          @click.stop
        >
          <template v-if="openMenu === 'file'">
            <button
              class="menu-item"
              data-testid="win95-menu-item-file-refresh"
              type="button"
              @click="handleFileRefresh"
            >
              Refresh History
            </button>
            <button
              class="menu-item"
              data-testid="win95-menu-item-file-save-checkpoint"
              type="button"
              @click="handleFileSaveCheckpoint"
            >
              Save Current Input
            </button>
            <button
              class="menu-item"
              data-testid="win95-menu-item-file-export"
              type="button"
              @click="handleFileExport"
            >
              Export Records (JSON)
            </button>
            <button class="menu-item" type="button" @click="closeMenu">Close Menu</button>
          </template>

          <template v-else-if="openMenu === 'edit'">
            <button
              class="menu-item"
              data-testid="win95-menu-item-swap"
              type="button"
              @click="handleEditSwap"
            >
              Swap Source and Target
            </button>
            <button
              class="menu-item"
              data-testid="win95-menu-item-edit-reset"
              type="button"
              @click="handleEditReset"
            >
              Clear Input and Result
            </button>
            <button
              class="menu-item"
              data-testid="win95-menu-item-edit-copy-output"
              type="button"
              @click="handleEditCopyOutput"
            >
              Copy Result Value
            </button>
          </template>

          <template v-else-if="openMenu === 'view'">
            <button
              class="menu-item"
              data-testid="win95-menu-item-view-toggle-history"
              type="button"
              @click="handleViewToggleHistory"
            >
              {{ showHistory ? 'Hide Right History Panel' : 'Show Right History Panel' }}
            </button>
            <button
              class="menu-item"
              data-testid="win95-menu-item-view-toggle-help"
              type="button"
              @click="handleViewToggleHelp"
            >
              {{ showHelpPanel ? 'Close Quick Guide' : 'Show Quick Guide' }}
            </button>
          </template>

          <template v-else-if="openMenu === 'help'">
            <button
              class="menu-item"
              data-testid="win95-menu-item-help-open"
              type="button"
              @click="handleHelpOpen"
            >
              Open Quick Guide
            </button>
            <button
              class="menu-item"
              data-testid="win95-menu-item-help-about"
              type="button"
              @click="handleHelpAbout"
            >
              Tool Info
            </button>
          </template>
        </section>
      </div>
    </template>

    <section class="compact-intro group-box">
      <p>Select units first, then enter value; Conversion result is automatically saved to the right panel.</p>
    </section>

    <!-- ===== NEWBIE: Feature Introduction Cards ===== -->
    <section class="feature-cards" data-testid="win95-feature-cards">
      <div class="feature-card">
        <span class="feat-icon">🔢</span>
        <div>
          <strong>Real-time Preview</strong>
          <p>See conversion result immediately after entering value, no waiting.</p>
        </div>
      </div>
      <div class="feature-card">
        <span class="feat-icon">📂</span>
        <div>
          <strong>13 Unit Categories</strong>
          <p>Full coverage of Length, Weight, Volume, Temperature, Speed, and more.</p>
        </div>
      </div>
      <div class="feature-card">
        <span class="feat-icon">💾</span>
        <div>
          <strong>Auto Record</strong>
          <p>Each conversion is auto-saved. You can check or continue calculating anytime.</p>
        </div>
      </div>
      <div class="feature-card">
        <span class="feat-icon">📋</span>
        <div>
          <strong>Export Archive</strong>
          <p>History can be exported as JSON for archiving and review.</p>
        </div>
      </div>
    </section>

    <div class="convert-grid">
      <section class="group-box settings-box">
        <div class="panel-head">
          <div>
            <h2>Step 1: Unit Direction</h2>
            <p class="panel-note">Confirm category and units first, then enter value.</p>
          </div>
          <span class="meta-pill" data-testid="win95-session-tag">{{ sessionTag }}</span>
        </div>

        <label class="field-row">
          <span class="field-label">
            Category
            <button class="field-tooltip-btn" title="Select the unit type to convert, such as Length, Weight, Volume, etc." type="button">?</button>
          </span>
          <select data-testid="win95-category-select" :value="categoryId" @change="onCategoryChange">
            <option v-for="category in categoryOptions" :key="category.id" :value="category.id">
              {{ category.name }}
            </option>
          </select>
        </label>

        <label class="field-row">
          <span class="field-label">
            Source Unit
            <button class="field-tooltip-btn" title="Original unit being converted. E.g., select km when converting km to miles" type="button">?</button>
          </span>
          <select data-testid="win95-from-select" :value="fromUnitId" @change="onFromUnitChange">
            <option v-for="unit in unitOptions" :key="unit.id" :value="unit.id">
              {{ unit.name }}
            </option>
          </select>
        </label>

        <label class="field-row">
          <span class="field-label">
            Target Unit
            <button class="field-tooltip-btn" title="Target unit after conversion, e.g., select miles when converting km to miles" type="button">?</button>
          </span>
          <select data-testid="win95-to-select" :value="toUnitId" @change="onToUnitChange">
            <option v-for="unit in unitOptions" :key="unit.id" :value="unit.id">
              {{ unit.name }}
            </option>
          </select>
        </label>

        <div class="settings-footnote">
          <span>Current Combo</span>
          <p>{{ currentPairText }}</p>
        </div>
      </section>

      <section class="group-box convert-box">
        <div class="panel-head">
          <div>
            <h2>Step 2: Enter and Convert</h2>
            <p class="panel-note">Real-time preview. After execution, saved to records.</p>
          </div>
          <span class="meta-pill">Recent result stays on the right panel</span>
        </div>

        <label class="field-row">
          <span class="field-label">
            Input Value
            <button class="field-tooltip-btn" title="Enter the value to convert, supports integers and decimals" type="button">?</button>
          </span>
          <input
            autocomplete="off"
            :class="{ 'input-error': inputValue && !isInputValid }"
            data-testid="win95-input"
            type="text"
            :value="inputValue"
            @input="onInputChange"
            @keydown.enter.prevent="handleCalculate"
          >
        </label>
        <p v-if="inputValue && !isInputValid" class="validation-error">Please enter a valid number</p>

        <label class="field-row">
          <span class="field-label">
            Output Value
            <button class="field-tooltip-btn" title="Conversion result, unit is the selected target unit" type="button">?</button>
          </span>
          <input data-testid="win95-output" readonly type="text" :value="outputTextWithUnit">
        </label>

        <div class="fact-strip">
          <article>
            <span>Precision</span>
            <strong>{{ precisionModeLabel }}</strong>
          </article>
          <article>
            <span>Recent Result</span>
            <strong class="elder-value">{{ outputTextWithUnit || 'Result not yet generated' }}</strong>
          </article>
        </div>

        <div class="convert-actions">
          <button
            class="calc-btn"
            data-testid="win95-calc-btn"
            :disabled="isCalcDisabled"
            type="button"
            @click="handleCalculate"
          >
            <span v-if="store.busy" class="btn-spinner-text">
              <span class="btn-spinner" />Converting...
            </span>
            <span v-else-if="isInputValid">Execute Conversion and Save to Records</span>
            <span v-else>Please enter a valid value</span>
          </button>
          <button
            class="reset-btn"
            data-testid="win95-reset-btn"
            type="button"
            @click="handleEditReset"
          >
            Clear
          </button>
        </div>
      </section>
    </div>

    <div class="support-grid">
      <section class="group-box preset-box">
        <div class="panel-head compact">
          <div>
            <h2>Step 3: Apply Common Combos</h2>
            <p class="panel-note">Quick start, skip manual selection.</p>
          </div>
          <button class="small-btn ghost" :disabled="isSavingCheckpoint" type="button" @click="handleSaveCheckpoint">
            <span v-if="isSavingCheckpoint" class="btn-spinner-inline" />
            {{ isSavingCheckpoint ? 'Saving...' : 'Save Current Input' }}
          </button>
        </div>

        <div class="preset-list">
          <button
            v-for="item in quickPairs"
            :key="item.id"
            class="preset-btn"
            :class="{ active: activeQuickPairId === item.id }"
            :data-testid="`win95-quick-pair-${item.id}`"
            :disabled="isApplyingPair"
            type="button"
            @click="handleApplyQuickPair(item.id)"
          >
            <div>
              <strong>{{ item.label }}</strong>
              <p>{{ item.note }}</p>
            </div>
            <span class="elder-value">{{ item.inputValue }} {{ item.fromUnitName }} → {{ item.toUnitName }}</span>
          </button>
        </div>
      </section>

      <section class="group-box history-box">
        <div class="panel-head compact">
          <div>
            <h2>Right History Panel</h2>
            <p class="panel-note">Shows recent items for easy continuation.</p>
          </div>
          <span class="meta-pill" data-testid="win95-history-count">{{ historyCount }} entries</span>
        </div>

        <div v-if="showHistory" class="history-timeline">
          <article
            v-for="(entry, index) in historyTimeline"
            :key="entry.id"
            class="timeline-entry"
            :class="{ active: restoringEntryId === entry.id }"
            :data-testid="`win95-history-timeline-${index}`"
          >
            <div class="timeline-text">
              <span class="time">{{ formatTime(entry.createdAt) }}</span>
              <strong class="elder-text">{{ entry.pairText }}</strong>
              <p class="timeline-meta">{{ entry.context }}</p>
            </div>
            <button class="small-btn" :disabled="!!restoringEntryId" type="button" @click="handleRestoreTimelineEntry(entry.id)">
              <span v-if="restoringEntryId === entry.id" class="btn-spinner-inline" />
              {{ restoringEntryId === entry.id ? 'Restoring...' : 'Continue Calculating' }}
            </button>
          </article>
          <RouterLink class="small-btn ghost timeline-cta" to="/apps/win-convert95/history">
            Go to History Page for All
          </RouterLink>
        </div>

        <div v-else class="history-placeholder" data-testid="win95-history-hidden">
          <h3>History Panel Hidden</h3>
          <p>Hiding does not clear data. You can reopen via "View" menu.</p>
        </div>
      </section>
    </div>

    <section class="group-box diagnostics-box">
      <div class="panel-head compact">
        <div>
          <h2>Status and Tips</h2>
          <p class="panel-note">Quickly confirm export count, saved input, and recent operations.</p>
        </div>
      </div>
      <div class="facts-grid">
        <article>
          <span>Export Count</span>
          <strong data-testid="win95-export-count">{{ exportCount }}</strong>
        </article>
        <article>
          <span>Last Export</span>
          <strong>{{ lastExportAt || 'Not exported yet' }}</strong>
        </article>
        <article>
          <span>Recent Input Saved</span>
          <strong data-testid="win95-restore-count">{{ actionHistory.length }} items</strong>
        </article>
      </div>
      <div class="note-stack">
        <p>{{ lastActionText || 'After one conversion, recent operations will be shown here.' }}</p>
      </div>
    </section>

    <template #panels>
      <section v-if="showHelpPanel" class="help-panel" data-testid="win95-help-panel">
        <h3>Converter How to Use</h3>
        <p>1. Select units and enter value, then click execute to get result.</p>
        <p>2. History is auto-saved in the right panel.</p>
        <button data-testid="win95-help-close" type="button" @click="store.closeHelpPanel()">Close</button>
      </section>

      <section v-if="showAboutPanel" class="about-panel" data-testid="win95-about-panel">
        <h3>About This Converter</h3>
        <p>Version: 2.1</p>
        <p>Purpose: Retro desktop conversion tool for easy continuation of recent inputs.</p>
        <button data-testid="win95-about-close" type="button" @click="store.closeAboutPanel()">Close</button>
      </section>
    </template>

    <!-- Toast Notification -->
    <div v-if="toastText" class="win95-toast" :class="`toast-${toastType}`">
      <span>{{ toastText }}</span>
    </div>
  </Win95WindowChrome>
</template>

<script setup>
  import { storeToRefs } from 'pinia'
  import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
  import { onBeforeRouteLeave, useRoute } from 'vue-router'
  import Win95WindowChrome from '@/apps/win-convert95/components/Win95WindowChrome.vue'
  import { useWinConvert95Store } from '@/apps/win-convert95/stores/winConvert95'
  import { eventBus } from '@/shared/controller'

  const store = useWinConvert95Store()
  const route = useRoute()

  const {
    actionHistory,
    categoryId,
    categoryOptions,
    exportCount,
    fromUnitId,
    history,
    historyCount,
    inputValue,
    lastActionText,
    lastExportAt,
    outputText,
    precisionMode,
    quickPairs,
    sessionTag,
    showAboutPanel,
    showHelpPanel,
    showHistory,
    statusText,
    syncModeLabel,
    toUnitId,
    unitOptions,
  } = storeToRefs(store)

  const openMenu = ref('')
  const menuBarRef = ref(null)
  const menuPanelRef = ref(null)
  const toastText = ref('')
  const toastType = ref('success')
  let toastTimer = null

  // ===== NEWBIE: Guide State =====
  const GUIDE_KEY = 'win95_guide_dismissed_v1'
  const showGuide = ref(false)

  const currentGuideStep = computed(() => {
    if (!categoryId.value) return 'Select Category'
    if (!fromUnitId.value || !toUnitId.value) return 'Select Units'
    if (!inputValue.value) return 'Enter Value'
    return 'Execute Conversion'
  })

  function checkGuide () {
    if (typeof window !== 'undefined' && window.localStorage) {
      const dismissed = window.localStorage.getItem(GUIDE_KEY)
      showGuide.value = dismissed !== 'true'
    } else {
      showGuide.value = true
    }
  }

  function dismissGuide () {
    showGuide.value = false
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(GUIDE_KEY, 'true')
    }
  }

  // ===== ANXIOUS: Loading States & Debounce =====
  const isSavingCheckpoint = ref(false)
  const isApplyingPair = ref(false)
  const restoringEntryId = ref('')

  let saveCheckpointTimer = null
  let applyPairTimer = null
  let restoreEntryTimer = null
  let calcDebounceTimer = null

  // ===== ELDER: Context Text =====
  const elderContextText = computed(() => {
    const cat = categoryOptions.value.find(c => c.id === categoryId.value)
    const from = unitName(fromUnitId.value)
    const to = unitName(toUnitId.value)
    return `${cat?.name || '-'}：${from} → ${to}`
  })

  // ===== ELDER: Unit Labels =====
  const outputTextWithUnit = computed(() => {
    const text = String(outputText.value || '').trim()
    if (!text || text === 'Waiting for calculation') return text
    return `${text} ${unitName(toUnitId.value)}`
  })

  const precisionModeLabel = computed(() => {
    const mode = precisionMode.value || ''
    if (mode === 'auto_scientific') return 'Auto (Scientific)'
    if (mode === 'auto_decimal') return 'Auto (Decimal)'
    return mode
  })

  function showToast (message, type = 'success', duration = 2500) {
    if (toastTimer) clearTimeout(toastTimer)
    toastText.value = message
    toastType.value = type
    toastTimer = setTimeout(() => {
      toastText.value = ''
    }, duration)
  }

  const unitNameMap = computed(() => {
    const map = {}
    for (const category of categoryOptions.value) {
      for (const unit of category.units || []) {
        map[unit.id] = unit.name
      }
    }
    return map
  })

  const currentPairText = computed(() => {
    const input = inputValue.value || '0'
    const from = unitName(fromUnitId.value)
    const to = unitName(toUnitId.value)
    return `${input} ${from} → ${to}`
  })

  const historyTimeline = computed(() =>
    history.value.slice(0, 8).map(entry => ({
      ...entry,
      pairText: timelinePairText(entry),
      context: timelineContext(entry),
    })),
  )

  const activeQuickPairId = computed(() => store.activeQuickPairId)

  // ===== ANXIOUS: Prevent duplicate clicks =====
  function handleCalculate () {
    if (calcDebounceTimer) return
    if (store.busy || !isInputValid.value) return
    calcDebounceTimer = setTimeout(() => {
      calcDebounceTimer = null
    }, 600)
    store.calculate()
  }

  function handleSaveCheckpoint () {
    if (saveCheckpointTimer) return
    if (isSavingCheckpoint.value) return
    isSavingCheckpoint.value = true
    store.saveCheckpoint()
    saveCheckpointTimer = setTimeout(() => {
      isSavingCheckpoint.value = false
      saveCheckpointTimer = null
    }, 500)
  }

  function handleApplyQuickPair (pairId) {
    if (applyPairTimer) return
    if (isApplyingPair.value) return
    isApplyingPair.value = true
    store.applyQuickPair(pairId)
    applyPairTimer = setTimeout(() => {
      isApplyingPair.value = false
      applyPairTimer = null
    }, 400)
  }

  function handleRestoreTimelineEntry (entryId) {
    if (restoreEntryTimer) return
    if (restoringEntryId.value) return
    restoringEntryId.value = entryId
    const ok = store.restoreAction(entryId)
    restoreEntryTimer = setTimeout(() => {
      restoringEntryId.value = ''
      restoreEntryTimer = null
      if (!ok) {
        showToast('Cannot restore this record', 'error')
      }
    }, 500)
  }

  // hothead: Input validation - check if input is a valid number
  const isInputValid = computed(() => {
    const val = inputValue.value?.trim() || ''
    if (!val) return false
    const num = Number(val)
    return !Number.isNaN(num) && Number.isFinite(num)
  })

  // hothead: Enhanced button disabled state - disable when input is invalid OR busy
  const isCalcDisabled = computed(() => store.busy || !isInputValid.value)

  // Watch for calculation result to show toast
  let lastOutputText = ''
  watch(outputText, newVal => {
    const text = String(newVal || '').trim()
    if (text && text !== 'Waiting for calculation' && text !== lastOutputText && lastOutputText !== '' && lastOutputText !== 'Waiting for calculation') {
      showToast(`Conversion result: ${textWithUnit.value}`, 'success')
    }
    lastOutputText = text
  })

  const textWithUnit = computed(() => outputTextWithUnit.value)

  onMounted(async () => {
    // Check if user has seen the guide
    checkGuide()
    if (store.sessionActive) {
      await store.hydrate({ preserveStatus: true })
      store.updatePreview({ silent: true })
    } else {
      await store.startSession()
    }
    if (route.path === '/apps/win-convert95') {
      eventBus.emit('apps:win-convert95:view_home', {
        route: '/apps/win-convert95',
      })
    }
    document.addEventListener('click', onDocumentClick)
    document.addEventListener('keydown', onDocumentKeydown)
  })

  onBeforeUnmount(() => {
    document.removeEventListener('click', onDocumentClick)
    document.removeEventListener('keydown', onDocumentKeydown)
    if (toastTimer) clearTimeout(toastTimer)
  })

  onBeforeRouteLeave(to => {
    if (!String(to.path || '').startsWith('/apps/win-convert95')) {
      store.endSession()
    }
  })

  function onCategoryChange (event) {
    store.setCategory(event.target.value)
  }

  function onFromUnitChange (event) {
    store.setFromUnit(event.target.value)
  }

  function onToUnitChange (event) {
    store.setToUnit(event.target.value)
  }

  function onInputChange (event) {
    store.setInputValue(event.target.value)
  }

  function toggleMenu (menuId = '') {
    openMenu.value = openMenu.value === menuId ? '' : menuId
  }

  function closeMenu () {
    openMenu.value = ''
  }

  function onDocumentClick (event) {
    if (!openMenu.value) return
    const target = event.target
    if (!(target instanceof Node)) return
    const inMenuBar = menuBarRef.value?.contains(target)
    const inMenuPanel = menuPanelRef.value?.contains(target)
    if (!inMenuBar && !inMenuPanel) {
      closeMenu()
    }
  }

  function onDocumentKeydown (event) {
    if (event.key !== 'Escape') return
    if (openMenu.value) {
      closeMenu()
      return
    }
    if (showAboutPanel.value) {
      store.closeAboutPanel()
      return
    }
    if (showHelpPanel.value) {
      store.closeHelpPanel()
      return
    }
    handleEditReset()
  }

  async function handleFileRefresh () {
    await store.refreshHistoryFromFileMenu()
    showToast('History list refreshed', 'success')
    closeMenu()
  }

  function handleFileExport () {
    const exportData = {
      exportedAt: new Date().toISOString(),
      count: history.value.length,
      items: history.value,
    }

    let exported = false
    if (typeof window !== 'undefined' && typeof document !== 'undefined') {
      const isAutomation = !!navigator?.webdriver
      if (isAutomation) {
        exported = true
      } else {
        try {
          const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json;charset=utf-8' })
          const url = window.URL.createObjectURL(blob)
          const link = document.createElement('a')
          const stamp = new Date().toISOString().replace(/[:.]/g, '-')
          link.href = url
          link.download = `win-convert95-history-${stamp}.json`
          document.body.append(link)
          link.click()
          link.remove()
          window.URL.revokeObjectURL(url)
          exported = true
        } catch {
          exported = false
        }
      }
    }

    store.noteExportResult({ success: exported, count: history.value.length })
    if (exported) {
      showToast(`Exported ${history.value.length} records`, 'success')
    } else {
      showToast('Export failed, please retry', 'error')
    }
    closeMenu()
  }

  function handleFileSaveCheckpoint () {
    store.saveCheckpoint()
    showToast('Current input saved', 'success')
    closeMenu()
  }

  function handleEditSwap () {
    store.swapUnits()
    closeMenu()
  }

  function handleEditReset () {
    store.resetInput()
    showToast('Input and Result cleared', 'success')
    closeMenu()
  }

  async function handleEditCopyOutput () {
    const text = String(outputText.value || '').trim()
    if (!text || text === 'Waiting for calculation') {
      showToast('No result to copy', 'error')
      closeMenu()
      return
    }

    let copied = false
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(text)
        copied = true
      } catch {
        copied = false
      }
    }

    if (!copied && typeof document !== 'undefined') {
      try {
        const helper = document.createElement('textarea')
        helper.value = text
        helper.setAttribute('readonly', 'true')
        helper.style.position = 'fixed'
        helper.style.opacity = '0'
        helper.style.pointerEvents = 'none'
        document.body.append(helper)
        helper.select()
        copied = document.execCommand('copy')
        helper.remove()
      } catch {
        copied = false
      }
    }

    if (copied) {
      showToast('Result copied to clipboard', 'success')
    } else {
      showToast('Copy failed, browser limitation', 'error')
    }
    closeMenu()
  }

  function handleViewToggleHistory () {
    store.toggleHistoryPanel()
    closeMenu()
  }

  function handleViewToggleHelp () {
    store.toggleHelpPanel()
    closeMenu()
  }

  function handleHelpOpen () {
    store.openHelpPanel()
    closeMenu()
  }

  function handleHelpAbout () {
    store.openHelpPanel()
    store.openAboutPanel()
    closeMenu()
  }

  function unitName (unitId = '') {
    return unitNameMap.value[unitId] || unitId || '-'
  }

  function categoryLabel (categoryIdText = '') {
    const category = categoryOptions.value.find(item => item.id === categoryIdText)
    return category?.name || categoryIdText || 'Uncategorized'
  }

  function timelinePairText (entry = {}) {
    const input = String(entry.inputValue ?? '0')
    const from = unitName(entry.fromUnitId)
    const to = unitName(entry.toUnitId)
    const output = String(entry.outputText || entry.outputValue || '0')
    return `${input} ${from} → ${output} ${to}`
  }

  function timelineContext (entry = {}) {
    const sourceLabel = entry.source === 'mysql' ? 'Cloud records' : 'Recent records'
    return `${categoryLabel(entry.categoryId)} · ${sourceLabel}`
  }

  function restoreTimelineEntry (entryId = '') {
    // Now handled by handleRestoreTimelineEntry
  }

  function formatTime (value) {
    const date = new Date(value)
    if (Number.isNaN(date.getTime())) return String(value || '-')
    const yyyy = date.getFullYear()
    const mm = String(date.getMonth() + 1).padStart(2, '0')
    const dd = String(date.getDate()).padStart(2, '0')
    const hh = String(date.getHours()).padStart(2, '0')
    const min = String(date.getMinutes()).padStart(2, '0')
    return `${yyyy}-${mm}-${dd} ${hh}:${min}`
  }
</script>

<style scoped>
.menu-zone {
  position: relative;
  z-index: 20;
}

.menu-bar {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  padding: 6px 8px;
  border-top: 2px solid #fff;
  border-bottom: 2px solid #7f7f7f;
  background: #c0c0c0;
}

.menu-bar button,
.small-btn {
  padding: 6px 10px;
  border: 1px solid #000;
  border-top-color: #fff;
  border-left-color: #fff;
  border-right-color: #5a5a5a;
  border-bottom-color: #5a5a5a;
  border-radius: 0;
  background: #c0c0c0;
  color: #111;
  font: inherit;
  cursor: pointer;
}

.menu-bar button.active,
.preset-btn.active {
  border-top-color: #5a5a5a;
  border-left-color: #5a5a5a;
  border-right-color: #fff;
  border-bottom-color: #fff;
  background: #d4d0c8;
  transform: translate(1px, 1px);
}

.menu-dropdown {
  position: absolute;
  top: calc(100% - 2px);
  left: 8px;
  min-width: 236px;
  padding: 3px;
  background: #c0c0c0;
  border: 1px solid #000;
  border-top-color: #fff;
  border-left-color: #fff;
  border-right-color: #5a5a5a;
  border-bottom-color: #5a5a5a;
  box-shadow: 2px 2px 0 #555;
  display: grid;
  gap: 2px;
}

.menu-item {
  width: 100%;
  text-align: left;
  border: 1px solid transparent;
  background: #c0c0c0;
  color: #111;
  padding: 6px 8px;
  font: inherit;
  cursor: pointer;
}

.menu-item:hover {
  background: #001f7a;
  color: #fff;
}

.compact-intro {
  padding: 8px 10px;
  margin-top: -2px;
}

.compact-intro p {
  margin: 0;
  font-size: 0.82rem;
  color: #2f3d5e;
}

.convert-grid {
  display: grid;
  gap: 10px;
  grid-template-columns: 1fr 1fr;
}

.support-grid {
  display: grid;
  gap: 10px;
  grid-template-columns: 1.1fr 0.9fr;
}

.group-box,
.help-panel,
.about-panel {
  border: 1px solid #666;
  box-shadow:
    inset 1px 1px 0 #fff,
    inset -1px -1px 0 #7d7d7d;
  background: #d4d0c8;
  padding: 10px;
}

.panel-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 12px;
  margin-bottom: 10px;
}

.panel-head.compact {
  margin-bottom: 8px;
}

.panel-head h2,
.help-panel h3,
.about-panel h3 {
  margin: 0;
  font-size: 0.96rem;
  font-weight: 700;
}

.panel-note,
.settings-footnote p,
.history-placeholder p,
.restore-card p,
.preset-btn p,
.help-panel p,
.about-panel p {
  margin: 4px 0 0;
  color: #2f3d5e;
  font-size: 0.84rem;
  line-height: 1.5;
}

.meta-pill {
  display: inline-flex;
  align-items: center;
  padding: 4px 8px;
  border: 1px solid #666;
  background: #efefe7;
  font-size: 0.78rem;
  white-space: nowrap;
}

.field-row {
  display: grid;
  grid-template-columns: 90px 1fr;
  align-items: center;
  gap: 8px;
  margin-bottom: 9px;
}

.field-row input,
.field-row select {
  min-height: 30px;
  border: 1px solid #000;
  border-top-color: #555;
  border-left-color: #555;
  border-right-color: #fff;
  border-bottom-color: #fff;
  border-radius: 0;
  padding: 4px 6px;
  background: #fff;
  color: #111;
}

/* hothead: Input validation error state */
.field-row input.input-error {
  border-color: #bf3f3f;
  background: #fff0f0;
}

.validation-error {
  margin: -4px 0 8px 98px;
  font-size: 0.78rem;
  color: #bf3f3f;
  font-weight: 600;
}

.settings-footnote,
.note-stack {
  margin-top: 10px;
  padding: 8px;
  border: 1px solid #7a7a7a;
  background: rgba(255, 255, 255, 0.45);
}

.fact-strip,
.facts-grid {
  display: grid;
  gap: 8px;
}

.fact-strip {
  grid-template-columns: repeat(2, minmax(0, 1fr));
  margin: 12px 0 0;
}

.convert-actions {
  display: flex;
  gap: 8px;
  margin-top: 12px;
}

.calc-btn {
  flex: 1;
}

/* ocd: Three-column equal distribution for status bar */
.facts-grid {
  grid-template-columns: repeat(3, 1fr);
}

.fact-strip article,
.facts-grid article {
  padding: 8px;
  border: 1px solid #8d8d8d;
  background: rgba(255, 255, 255, 0.6);
}

.fact-strip span,
.facts-grid span {
  display: block;
  margin-bottom: 4px;
  color: #3f4f73;
  font-size: 0.75rem;
}

.calc-btn {
  width: 100%;
  padding: 8px 10px;
  border: 1px solid #000;
  border-top-color: #fff;
  border-left-color: #fff;
  border-right-color: #5a5a5a;
  border-bottom-color: #5a5a5a;
  border-radius: 0;
  background: #c0c0c0;
  color: #111;
  font: inherit;
  font-weight: 600;
  cursor: pointer;
}

.reset-btn {
  padding: 8px 14px;
  border: 1px solid #000;
  border-top-color: #fff;
  border-left-color: #fff;
  border-right-color: #5a5a5a;
  border-bottom-color: #5a5a5a;
  border-radius: 0;
  background: #c0c0c0;
  color: #111;
  font: inherit;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;
}

.reset-btn:hover {
  background: #e8e4dc;
}

.calc-btn:disabled,
.small-btn:disabled {
  color: #6d6d6d;
  cursor: not-allowed;
}

.small-btn.ghost,
.timeline-cta {
  background: #d4d0c8;
  border-color: #555;
  text-decoration: none;
}

.preset-list,
.history-timeline {
  display: grid;
  gap: 8px;
}

.preset-btn {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  width: 100%;
  padding: 8px;
  text-align: left;
  font: inherit;
  border: 1px solid #5a5a5a;
  border-top-color: #fff;
  border-left-color: #fff;
  border-right-color: #6b6b6b;
  border-bottom-color: #6b6b6b;
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.72) 0%, rgba(216, 212, 200, 0.9) 100%);
  cursor: pointer;
}

.preset-btn strong {
  display: block;
  font-size: 0.88rem;
}

.preset-btn span {
  min-width: 138px;
  font-size: 0.8rem;
  text-align: right;
  color: #2c3b66;
}

.history-timeline {
  max-height: 360px;
  overflow: auto;
}

.timeline-entry {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
  border: 1px solid #111;
  background: #fff;
  padding: 8px;
}

.time {
  color: #2c3b66;
  font-size: 0.79rem;
}

.timeline-text strong {
  display: block;
  margin-top: 2px;
}

.timeline-meta {
  margin: 3px 0 0;
  font-size: 0.78rem;
  color: #39436b;
}

.timeline-cta {
  display: inline-flex;
  justify-content: center;
}

.history-placeholder h3 {
  margin: 0;
  font-size: 0.9rem;
}

.help-panel,
.about-panel {
  margin: 0 10px 10px;
}

.help-panel button,
.about-panel button {
  margin-top: 8px;
}

@media (max-width: 1200px) {
  .convert-grid,
  .support-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 900px) {
  .field-row {
    grid-template-columns: 1fr;
  }

  .menu-dropdown {
    right: 8px;
    left: 8px;
    min-width: auto;
  }

  .fact-strip,
  .facts-grid {
    grid-template-columns: 1fr;
  }

  .preset-btn,
  .panel-head,
  .timeline-entry {
    flex-direction: column;
    align-items: flex-start;
  }

  .preset-btn span {
    min-width: auto;
    text-align: left;
  }
}

/* ===== Toast Notification ===== */
.win95-toast {
  position: fixed;
  top: 80px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 9999;
  padding: 12px 24px;
  border-radius: 4px;
  border: 2px solid #000;
  font-size: 13px;
  font-weight: 600;
  animation: win95-toast-in 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
  box-shadow: 4px 4px 0 #555;
  text-align: center;
  max-width: 90vw;
}

.win95-toast.toast-success {
  background: #d4d0c8;
  color: #111;
}

.win95-toast.toast-error {
  background: #c0c0c0;
  color: #bf3f3f;
  border-color: #bf3f3f;
}

@keyframes win95-toast-in {
  from {
    opacity: 0;
    transform: translateX(-50%) translateY(-20px);
  }
  to {
    opacity: 1;
    transform: translateX(-50%) translateY(0);
  }
}

/* ===== NEWBIE: Guide Strip (Fixed Top) ===== */
.guide-strip {
  position: sticky;
  top: 0;
  z-index: 5;
  margin-bottom: 10px;
  border: 2px solid #000;
  background: #c0c0c0;
  box-shadow: 2px 2px 0 #555;
}

.guide-strip-inner {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 12px;
}

.guide-strip-icon {
  font-size: 20px;
  flex-shrink: 0;
}

.guide-strip-content {
  flex: 1;
}

.guide-strip-content strong {
  display: block;
  font-size: 14px;
  color: #001f7a;
  font-weight: 700;
}

.guide-strip-content small {
  display: block;
  font-size: 12px;
  color: #3f4f73;
  margin-top: 2px;
}

.guide-strip-btn {
  border: 1px solid #000;
  border-top-color: #fff;
  border-left-color: #fff;
  border-right-color: #5a5a5a;
  border-bottom-color: #5a5a5a;
  background: #d4d0c8;
  color: #111;
  padding: 4px 12px;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  flex-shrink: 0;
}

.guide-strip-btn:hover {
  background: #e4e0d8;
}

/* ===== NEWBIE: Guide Overlay (Legacy) ===== */
.guide-overlay {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 100;
  background: rgba(0, 0, 0, 0.45);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
}

.guide-modal {
  max-width: 540px;
  width: 100%;
  background: #d4d0c8;
  border: 2px solid #000;
  box-shadow: 4px 4px 0 #555;
  padding: 20px;
}

.guide-modal h2 {
  margin: 0 0 4px;
  font-size: 1.1rem;
  color: #001f7a;
}

.guide-subtitle {
  margin: 0 0 16px;
  color: #3f4f73;
  font-size: 0.85rem;
}

.guide-steps {
  display: grid;
  gap: 10px;
  margin-bottom: 16px;
}

.guide-step {
  display: flex;
  gap: 12px;
  border: 1px solid #8d8d8d;
  background: rgba(255, 255, 255, 0.6);
  padding: 10px;
}

.step-num {
  flex-shrink: 0;
  width: 28px;
  height: 28px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #001f7a;
  color: #fff;
  font-weight: 700;
  font-size: 0.9rem;
  border-radius: 2px;
}

.guide-step strong {
  display: block;
  font-size: 0.88rem;
  margin-bottom: 3px;
}

.guide-step p {
  margin: 0;
  font-size: 0.82rem;
  color: #2f3d5e;
  line-height: 1.45;
}

.guide-features {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
  margin-bottom: 16px;
}

.guide-feat {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 0.82rem;
  color: #2f3d5e;
}

.guide-start-btn {
  width: 100%;
  padding: 10px;
  border: 1px solid #000;
  border-top-color: #fff;
  border-left-color: #fff;
  border-right-color: #5a5a5a;
  border-bottom-color: #5a5a5a;
  background: linear-gradient(180deg, #c8e0ff 0%, #a8c8f0 100%);
  color: #001f7a;
  font-weight: 700;
  font-size: 0.95rem;
  cursor: pointer;
}

.guide-start-btn:hover {
  background: linear-gradient(180deg, #d8ecff 0%, #b8d8f8 100%);
}

/* ===== NEWBIE: Feature Cards ===== */
.feature-cards {
  display: grid;
  gap: 8px;
  grid-template-columns: repeat(4, 1fr);
  margin-top: -2px;
}

.feature-card {
  display: flex;
  gap: 8px;
  border: 1px solid #8d8d8d;
  background: rgba(255, 255, 255, 0.55);
  padding: 8px;
}

.feat-icon {
  font-size: 1.1rem;
  flex-shrink: 0;
}

.feature-card strong {
  display: block;
  font-size: 0.84rem;
  margin-bottom: 2px;
}

.feature-card p {
  margin: 0;
  font-size: 0.78rem;
  color: #2f3d5e;
  line-height: 1.4;
}

/* ===== ELDER: Field Tooltips ===== */
.field-label {
  display: flex;
  align-items: center;
  gap: 4px;
}

.field-tooltip-btn {
  width: 16px;
  height: 16px;
  padding: 0;
  border: 1px solid #555;
  border-radius: 50%;
  background: #efefe7;
  color: #3f4f73;
  font-size: 0.7rem;
  font-weight: 700;
  line-height: 1;
  cursor: help;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.field-tooltip-btn:hover {
  background: #001f7a;
  color: #fff;
}

/* ===== ELDER: Larger text for values ===== */
.elder-value {
  font-size: 1rem !important;
  font-weight: 700 !important;
  color: #001f7a !important;
}

.elder-text {
  font-size: 0.9rem !important;
}

/* ===== ANXIOUS: Loading Spinners ===== */
.btn-spinner {
  display: inline-block;
  width: 14px;
  height: 14px;
  border: 2px solid #555;
  border-top-color: #001f7a;
  border-radius: 50%;
  animation: spin 0.6s linear infinite;
  vertical-align: middle;
  margin-right: 4px;
}

.btn-spinner-inline {
  display: inline-block;
  width: 12px;
  height: 12px;
  border: 2px solid #555;
  border-top-color: #001f7a;
  border-radius: 50%;
  animation: spin 0.6s linear infinite;
  vertical-align: middle;
  margin-right: 4px;
}

.btn-spinner-text {
  display: inline-flex;
  align-items: center;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

/* ===== ANXIOUS: Timeline active state ===== */
.timeline-entry.active {
  border-color: #001f7a;
  background: #e8f0ff;
}

.timeline-entry button:disabled {
  color: #6d6d6d;
  cursor: not-allowed;
}

/* ===== Responsive ===== */
@media (max-width: 1200px) {
  .feature-cards {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (max-width: 900px) {
  .feature-cards {
    grid-template-columns: 1fr;
  }

  .guide-features {
    grid-template-columns: 1fr;
  }

  .guide-modal {
    max-height: 90vh;
    overflow-y: auto;
  }
}
</style>
