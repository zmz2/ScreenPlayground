import { nextTick } from 'vue'
import { useTaskPlannerStore } from '@/apps/task-planner/stores/taskPlanner'
import { withoutEvaluatorRuntimeStore } from '@/shared/mcts/piniaSnapshot'
import {
  filterRollbackLocalStorageState,
  filterRollbackPiniaState,
} from '@/shared/rollback/filters'
import pinia from '@/shared/stores'

const TASK_PLANNER_APP_ID = 'task-planner'

const MAX_STATE_STRING_BYTES = 2 * 1024 * 1024
const MAX_STRING_FIELD_LEN = 100_000
const MAX_ARRAY_LEN = 2000

function trimLargeState (value) {
  if (value === null || value === undefined) {
    return value
  }
  if (typeof value === 'string') {
    return value.length > MAX_STRING_FIELD_LEN ? value.slice(0, MAX_STRING_FIELD_LEN) + '...[truncated]' : value
  }
  if (Array.isArray(value)) {
    if (value.length > MAX_ARRAY_LEN) {
      return value.slice(0, MAX_ARRAY_LEN)
    }
    return value.map(trimLargeState)
  }
  if (typeof value === 'object') {
    const out = {}
    for (const [k, v] of Object.entries(value)) {
      out[k] = trimLargeState(v)
    }
    return out
  }
  return value
}

function cloneJson (value) {
  try {
    const str = JSON.stringify(value ?? null)
    if (str && str.length > MAX_STATE_STRING_BYTES) {
      return JSON.parse(JSON.stringify(trimLargeState(value)))
    }
    return JSON.parse(str)
  } catch {
    try {
      return JSON.parse(JSON.stringify(trimLargeState(value)))
    } catch {
      return null
    }
  }
}

function num (value, fallback = 0) {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

function stableStringify (value) {
  function normalize (input) {
    if (Array.isArray(input)) {
      return input.map(item => normalize(item))
    }
    if (input && typeof input === 'object') {
      const output = {}
      const keys = Object.keys(input).sort((a, b) => a.localeCompare(b))
      for (const key of keys) {
        output[key] = normalize(input[key])
      }
      return output
    }
    return input
  }

  return JSON.stringify(normalize(value ?? null))
}

function stableHash (text = '') {
  const input = String(text || '')
  let hash = 2_166_136_261
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i)
    hash += (hash << 1) + (hash << 4) + (hash << 7) + (hash << 8) + (hash << 24)
  }
  return String(hash >>> 0)
}

function getRouteFullPath (router) {
  const route = router?.currentRoute?.value
  if (route?.fullPath) {
    return route.fullPath
  }
  if (typeof window === 'undefined') {
    return '/'
  }
  return `${window.location.pathname}${window.location.search}${window.location.hash}`
}

function detectAppId (routeFullPath = '') {
  const input = String(routeFullPath || '')
  const match = input.match(/^\/apps\/([^/?#]+)/)
  return match?.[1] || ''
}

function collectLocalStorage () {
  if (typeof window === 'undefined' || !window.localStorage) {
    return {}
  }
  const output = {}
  for (let i = 0; i < window.localStorage.length; i += 1) {
    const key = window.localStorage.key(i)
    if (!key) {
      continue
    }
    output[key] = window.localStorage.getItem(key)
  }
  return output
}

function restoreLocalStorage (snapshotStorage = {}) {
  if (typeof window === 'undefined' || !window.localStorage) {
    return
  }
  const source = snapshotStorage && typeof snapshotStorage === 'object' ? snapshotStorage : {}
  window.localStorage.clear()
  for (const [key, value] of Object.entries(source)) {
    window.localStorage.setItem(String(key), String(value ?? ''))
  }
}

function getPiniaStateSnapshot () {
  const appState = withoutEvaluatorRuntimeStore(pinia?.state?.value || {})
  return cloneJson(appState)
}

function applyPiniaStateSnapshot (snapshotState = {}) {
  const source = snapshotState && typeof snapshotState === 'object' ? snapshotState : {}
  const stores = pinia?._s instanceof Map ? pinia._s : new Map()

  for (const [storeId, rawState] of Object.entries(source)) {
    const nextState = cloneJson(rawState) || {}
    const store = stores.get(storeId)
    if (store && typeof store.$patch === 'function') {
      store.$patch(nextState)
    } else {
      pinia.state.value[storeId] = nextState
    }
  }
}

function collectTaskPlannerMetrics (store) {
  const tasks = Array.isArray(store.tasks) ? store.tasks : []
  const doneCount = num(store.doneCount)
  return {
    done: doneCount,
    doneCount,
    total: tasks.length,
    filter: store.filter,
    dueFilter: store.dueFilter,
    sortBy: store.sortBy,
    wipLimit: num(store.wipLimit),
    overLimitLaneCount: num(store.overLimitLaneCount),
    subtaskDoneCount: num(store.subtaskDoneCount),
    recurringCount: num(store.recurringCount),
    focusMinutesToday: num(store.focusMinutesToday),
    sprintFocusCount: num(store.sprintFocusCount),
    blockedByDependencyCount: num(store.blockedByDependencyCount),
    overdueCount: num(store.overdueCount),
    bulkPriorityChangeCount: num(store.bulkPriorityChangeCount),
    archivedDoneCount: num(store.archivedDoneCount),
    restoredFromReviewCount: num(store.restoredFromReviewCount),
    templateAppliedCount: num(store.templateAppliedCount),
    capacityOverloadCount: num(store.capacityOverloadCount),
    blockedTaskCount: num(store.blockedTaskCount),
    snoozedTaskCount: num(store.snoozedTaskCount),
    commandPaletteUseCount: num(store.commandPaletteUseCount),
    timelineViewedCount: num(store.timelineViewedCount),
    undoCount: num(store.undoCount),
    bulkMoveCount: num(store.bulkMoveCount),
    highPriorityLeft: tasks.filter(t => t.priority === '高' && !t.done).length,
    labelCount: Array.isArray(store.labelsPool) ? store.labelsPool.length : 0,
    labeledTaskCount: tasks.filter(task => Array.isArray(task.labels) && task.labels.length > 0).length,
    savedViewCount: Array.isArray(store.savedViews) ? store.savedViews.length : 0,
    activeSavedViewId: store.activeSavedViewId,
    pinnedViewCount: Array.isArray(store.pinnedViewIds) ? store.pinnedViewIds.length : 0,
    collaboratorCount: Array.isArray(store.collaborators) ? store.collaborators.length : 0,
    collaborationChanges: num(store.collaborationChanges),
    commentCount: Object.values(store.commentsByTask || {}).reduce((sum, list) => sum + (Array.isArray(list) ? list.length : 0), 0),
    todaySuggestionCount: Array.isArray(store.todaySuggestions) ? store.todaySuggestions.length : 0,
    todaySelectedCount: Array.isArray(store.selectedTaskIdsForToday) ? store.selectedTaskIdsForToday.length : 0,
    suggestionViewCount: num(store.suggestionViewCount),
    suggestionAcceptCount: num(store.suggestionAcceptCount),
    suggestionDismissCount: num(store.suggestionDismissCount),
    calendarBlockCount: Array.isArray(store.calendarBlocks) ? store.calendarBlocks.length : 0,
    completedBlockCount: num(store.completedBlockCount),
    activeTimeBlockId: store.activeTimeBlockId,
    statuses: tasks.reduce((acc, cur) => {
      const key = cur?.status || 'unknown'
      acc[key] = (acc[key] || 0) + 1
      return acc
    }, {}),
    dueSoon: num(store.dueSoon),
  }
}

function collectGenericMetrics (route, piniaState, storageState) {
  function isVisibleElement (el) {
    if (!el) {
      return false
    }
    const style = window.getComputedStyle(el)
    if (style.display === 'none' || style.visibility === 'hidden') {
      return false
    }
    const rect = el.getBoundingClientRect()
    return rect.width > 1 && rect.height > 1 && rect.bottom >= 0 && rect.right >= 0
  }

  function textLite (value) {
    return String(value || '').replace(/\s+/g, ' ').trim()
  }

  function collectUiSignature () {
    if (typeof document === 'undefined') {
      return {
        uiDigest: '0',
        uiSignatureBytes: 0,
        visibleTestIdCount: 0,
      }
    }

    const visibleTestIds = Array.from(document.querySelectorAll('[data-testid]'))
      .filter(el => isVisibleElement(el))
      .slice(0, 60)
      .map(el => textLite(el.dataset.testid))
      .filter(Boolean)

    const activeNav = Array.from(document.querySelectorAll(
      '[aria-selected="true"], [aria-current="page"], .active, .is-active, .selected, [data-active="true"]',
    ))
      .filter(el => isVisibleElement(el))
      .slice(0, 20)
      .map(el => textLite(el.dataset.testid || el.textContent))
      .filter(Boolean)

    const buttonTexts = Array.from(document.querySelectorAll('button, [role="button"], .v-btn'))
      .filter(el => isVisibleElement(el))
      .slice(0, 24)
      .map(el => textLite(el.textContent || el.getAttribute('aria-label') || el.getAttribute('title')))
      .filter(Boolean)

    const inputStates = Array.from(document.querySelectorAll('input, textarea, select'))
      .filter(el => isVisibleElement(el))
      .slice(0, 30)
      .map(el => {
        const type = String(el.getAttribute('type') || el.tagName || '').toLowerCase()
        const key = textLite(el.dataset.testid || el.getAttribute('name') || el.id || el.tagName)
        const value = type === 'checkbox' || type === 'radio'
          ? String(!!el.checked)
          : textLite(el.value)
        return `${key}:${type}:${value}`
      })
      .filter(Boolean)

    const payload = JSON.stringify({
      route,
      visibleTestIds,
      activeNav,
      buttonTexts,
      inputStates,
    })

    return {
      uiDigest: stableHash(payload),
      uiSignatureBytes: payload.length,
      visibleTestIdCount: visibleTestIds.length,
      visibleTestIdsSample: visibleTestIds.slice(0, 12),
      activeNavSample: activeNav.slice(0, 8),
      buttonTextSample: buttonTexts.slice(0, 12),
      inputStatesSample: inputStates.slice(0, 12),
    }
  }

  const storageEntries = Object.entries(storageState || {})
  const digestPiniaState = filterRollbackPiniaState(piniaState || {})
  const digestStorageState = filterRollbackLocalStorageState(storageState || {})
  const localStorageBytes = storageEntries.reduce((sum, [k, v]) => {
    return sum + String(k || '').length + String(v || '').length
  }, 0)
  let piniaStateString = ''
  try {
    piniaStateString = stableStringify(digestPiniaState)
  } catch {
    piniaStateString = stableStringify(trimLargeState(digestPiniaState))
  }
  const localStorageString = stableStringify(digestStorageState)
  const uiSignature = collectUiSignature()
  const dataDigest = stableHash(`${route}|${piniaStateString}|${localStorageString}`)
  return {
    storeCount: Object.keys(digestPiniaState || {}).length,
    localStorageKeyCount: Object.keys(digestStorageState || {}).length,
    localStorageBytes,
    piniaStateBytes: piniaStateString.length,
    dataDigest,
    stateDigest: stableHash(`${dataDigest}|${uiSignature.uiDigest}`),
    uiDigest: uiSignature.uiDigest,
    uiSignatureBytes: uiSignature.uiSignatureBytes,
    visibleTestIdCount: uiSignature.visibleTestIdCount,
    visibleTestIdsSample: uiSignature.visibleTestIdsSample,
    activeNavSample: uiSignature.activeNavSample,
    buttonTextSample: uiSignature.buttonTextSample,
    inputStatesSample: uiSignature.inputStatesSample,
    checkedInputCount: typeof document === 'undefined'
      ? 0
      : document.querySelectorAll('input[type="checkbox"]:checked').length,
    visibleButtonCount: typeof document === 'undefined'
      ? 0
      : document.querySelectorAll('button, [role="button"], .v-btn').length,
  }
}

async function waitForFrames (count = 2) {
  if (typeof window === 'undefined') {
    return
  }
  for (let i = 0; i < count; i += 1) {
    await new Promise(resolve => window.requestAnimationFrame(() => resolve()))
  }
}

function inferLegacyPiniaState (parsedSnapshot) {
  if (!parsedSnapshot || typeof parsedSnapshot !== 'object') {
    return null
  }
  if (parsedSnapshot.piniaState && typeof parsedSnapshot.piniaState === 'object') {
    return parsedSnapshot.piniaState
  }
  const taskPlannerState = parsedSnapshot?.pinia?.taskPlannerState ?? parsedSnapshot?.taskPlannerState
  if (!taskPlannerState || typeof taskPlannerState !== 'object') {
    return null
  }
  return {
    'task-planner-app': cloneJson(taskPlannerState),
  }
}

export function createSnapshotEngine ({ router }) {
  return {
    health () {
      const route = getRouteFullPath(router)
      const appId = detectAppId(route)
      return {
        ok: route.startsWith('/apps/'),
        appId,
        route,
      }
    },

    captureStateSnapshot () {
      const routeFullPath = getRouteFullPath(router)
      const appId = detectAppId(routeFullPath)
      const piniaState = getPiniaStateSnapshot()
      const taskPlannerState = piniaState?.['task-planner-app'] || null
      const localStorageState = collectLocalStorage()

      const snapshot = {
        appId,
        routeFullPath,
        piniaState,
        pinia: {
          taskPlannerState,
        },
        taskPlannerState,
        localStorage: localStorageState,
        scroll: {
          x: num(window.scrollX),
          y: num(window.scrollY),
        },
        capturedAt: Date.now(),
      }
      return JSON.stringify(snapshot)
    },

    async restoreFromSnapshot (snapshotString) {
      const parsed = typeof snapshotString === 'string'
        ? JSON.parse(snapshotString)
        : snapshotString

      if (!parsed || typeof parsed !== 'object') {
        return {
          ok: false,
          route: getRouteFullPath(router),
          restoredAt: Date.now(),
        }
      }

      const targetRoute = String(parsed.routeFullPath || '/')
      if (getRouteFullPath(router) !== targetRoute) {
        await router.replace(targetRoute).catch(() => {})
      }

      await router.isReady().catch(() => {})
      await nextTick()

      if (parsed.localStorage && typeof parsed.localStorage === 'object') {
        restoreLocalStorage(parsed.localStorage)
      }

      const fullPiniaState = parsed?.piniaState
      if (fullPiniaState && typeof fullPiniaState === 'object') {
        applyPiniaStateSnapshot(fullPiniaState)
      } else {
        const legacyPiniaState = inferLegacyPiniaState(parsed)
        if (legacyPiniaState) {
          applyPiniaStateSnapshot(legacyPiniaState)
        }
      }

      // For routes depending on restored store entities (e.g. dynamic ids),
      // retry route navigation after state restore.
      if (getRouteFullPath(router) !== targetRoute) {
        await router.replace(targetRoute).catch(() => {})
      }

      await nextTick()
      await waitForFrames(2)

      if (parsed.scroll && Number.isFinite(Number(parsed.scroll.x)) && Number.isFinite(Number(parsed.scroll.y))) {
        window.scrollTo(Number(parsed.scroll.x), Number(parsed.scroll.y))
      }

      const route = getRouteFullPath(router)
      const appId = detectAppId(route)
      window.dispatchEvent(new CustomEvent('mcts-state-restored', {
        detail: {
          appId,
          route,
        },
      }))

      return {
        ok: true,
        route,
        restoredAt: Date.now(),
      }
    },

    collectAppState () {
      const route = getRouteFullPath(router)
      const appId = detectAppId(route)
      const piniaState = getPiniaStateSnapshot()
      const storageState = collectLocalStorage()
      const generic = collectGenericMetrics(route, piniaState, storageState)

      if (appId === TASK_PLANNER_APP_ID) {
        try {
          const taskPlannerStore = useTaskPlannerStore()
          return {
            appId,
            route,
            piniaState,
            ...collectTaskPlannerMetrics(taskPlannerStore),
            ...generic,
          }
        } catch {
          return {
            appId,
            route,
            piniaState,
            ...generic,
          }
        }
      }

      return {
        appId,
        route,
        piniaState,
        ...generic,
      }
    },
  }
}

export function initMCTSController ({ router }) {
  if (typeof window === 'undefined') {
    return null
  }

  if (window.__MCTS_CONTROLLER__) {
    return window.__MCTS_CONTROLLER__
  }

  const controller = createSnapshotEngine({ router })

  window.__MCTS_CONTROLLER__ = controller
  return controller
}
