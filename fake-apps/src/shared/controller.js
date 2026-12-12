import mitt from 'mitt'
import { registerAllTasks } from '@/apps/tasks-registry.js'

import { evaluateFinalCheck } from '@/shared/evaluation/finalCheckEvaluator.mjs'
import pinia, { useRLStateStore } from '@/shared/stores/index.js'
import { createSessionRng } from '@/shared/utils/sessionRandom.js'

export const eventBus = mitt()

const taskConfigModules = import.meta.glob('../../config/rl-apps/*.json', {
  eager: true,
  import: 'default',
})

const templatePool = new Map()
const appConfigPool = new Map()

const BRIDGE_VERSION = 'openenv-app-bridge/v1'
const MAX_BRIDGE_ACTIONS = 400
const MAX_BRIDGE_ERRORS = 200
const BRIDGE_CAPABILITIES = [
  'health',
  'listApps',
  'getAppConfig',
  'listTemplates',
  'startRollout',
  'recordAction',
  'getRewardState',
  'getTaskState',
  'evaluateFinalCheck',
  'getRolloutLog',
  'consumeErrors',
  'captureSnapshot',
  'restoreSnapshot',
  'collectAppState',
  'injectReward',
  'finishRollout',
]

const bridgeRuntime = {
  session: {
    sessionId: '',
    app: '',
    templateId: '',
    status: 'idle',
    startedAt: 0,
    finishedAt: 0,
    metadata: {},
    instruction: '',
    goals: [],
    params: {},
    totalReward: 0,
    stepCount: 0,
    currentRoute: '',
  },
  actionLog: [],
  errorLog: [],
  rewardCursor: 0,
  eventCursor: 0,
  errorCursor: 0,
  completedStageIds: [],
}

function cloneValue (value) {
  if (typeof structuredClone === 'function') {
    try {
      return structuredClone(value)
    } catch {
      // fall through
    }
  }
  return JSON.parse(JSON.stringify(value ?? null))
}

function num (value, fallback = 0) {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

function isPlainObject (value) {
  return !!value && typeof value === 'object' && !Array.isArray(value)
}

function getCurrentRoute () {
  if (typeof window === 'undefined') {
    return ''
  }
  return `${window.location.pathname}${window.location.search}${window.location.hash}`
}

function pushBounded (list, item, maxSize) {
  list.push(item)
  if (list.length > maxSize) {
    list.splice(0, list.length - maxSize)
  }
}

function getStoreSafe () {
  try {
    return useRLStateStore(pinia)
  } catch {
    return null
  }
}

function getRLStore () {
  return useRLStateStore(pinia)
}

function stringifyErrorMessage (error) {
  if (typeof error === 'string') {
    return error
  }
  if (error?.message) {
    return String(error.message)
  }
  if (error == null) {
    return ''
  }
  return String(error)
}

function pushBridgeError (kind, error, meta = {}) {
  const message = stringifyErrorMessage(error)
  const entry = {
    kind: String(kind || 'bridge_error'),
    message,
    stack: error?.stack ? String(error.stack) : '',
    ts: Date.now(),
    route: getCurrentRoute(),
    app: bridgeRuntime.session.app || String(meta.app || ''),
    templateId: bridgeRuntime.session.templateId || String(meta.templateId || ''),
    meta: cloneValue(meta),
  }

  pushBounded(bridgeRuntime.errorLog, entry, MAX_BRIDGE_ERRORS)
}

function callMCTSMethod (method, ...args) {
  if (typeof window === 'undefined') {
    throw new TypeError('window_unavailable')
  }
  const controller = window.__MCTS_CONTROLLER__
  if (!controller || typeof controller[method] !== 'function') {
    throw new Error(`mcts_method_missing:${method}`)
  }
  return controller[method](...args)
}

function getMCTSHealth () {
  if (typeof window === 'undefined') {
    return {
      ready: false,
      detail: 'window_unavailable',
    }
  }

  const controller = window.__MCTS_CONTROLLER__
  if (!controller) {
    return {
      ready: false,
      detail: 'missing_mcts_controller',
    }
  }

  if (typeof controller.health === 'function') {
    try {
      return {
        ready: true,
        ...cloneValue(controller.health()),
      }
    } catch (error) {
      pushBridgeError('mcts_health_failed', error)
      return {
        ready: false,
        detail: stringifyErrorMessage(error),
      }
    }
  }

  return {
    ready: true,
    detail: 'health_method_missing',
  }
}

function createFallbackCollectState () {
  if (typeof window === 'undefined') {
    return {}
  }

  const controller = window.__MCTS_CONTROLLER__
  if (controller && typeof controller.collectAppState === 'function') {
    try {
      return cloneValue(controller.collectAppState()) || {}
    } catch (error) {
      pushBridgeError('collect_app_state_failed', error)
      console.warn('Failed to collect fallback MCTS state:', error)
    }
  }

  return {}
}

function ensureArray (value) {
  return Array.isArray(value) ? value : []
}

function toUniqueStringList (value) {
  return ensureArray(value)
    .map(item => String(item || '').trim())
    .filter(Boolean)
    .filter((item, index, list) => list.indexOf(item) === index)
}

function normalizeEstimatedSteps (value, fallback = 8) {
  const numeric = Number(value)
  if (Number.isFinite(numeric) && numeric > 0) {
    return Math.max(1, Math.round(numeric))
  }

  const labels = {
    short: 4,
    mid: 8,
    medium: 8,
    long: 12,
  }
  return labels[String(value || '').trim().toLowerCase()] || fallback
}

function runWithSeededRandom (seed, namespace, callback) {
  if (!seed) return callback(Math.random)
  const rng = createSessionRng(`${seed}:${namespace}`)
  const originalRandom = Math.random
  Math.random = rng
  try {
    return callback(rng)
  } finally {
    Math.random = originalRandom
  }
}

function normalizeDifficulty (value, fallback = 'medium') {
  const text = String(value || '').trim().toLowerCase()
  if (['easy', 'medium', 'hard'].includes(text)) {
    return text
  }
  return fallback
}

function prettifySignalLabel (value = '') {
  return String(value || '')
    .replace(/^apps:[^:]+:/, '')
    .replace(/[_:]+/g, ' ')
    .trim() || 'task stage'
}

function firstRouteValue (appConfig = {}) {
  const routes = appConfig?.openenv?.routes || {}
  const value = Object.values(routes)
    .map(item => String(item || '').trim())
    .find(Boolean)
  return value || String(appConfig?.entryPath || '')
}

function firstAnchorValue (appConfig = {}) {
  const anchors = appConfig?.openenv?.anchors || {}
  for (const list of Object.values(anchors)) {
    const value = ensureArray(list)
      .map(item => String(item || '').trim())
      .find(Boolean)
    if (value) {
      return value
    }
  }
  return ''
}

function routeMatchesPattern (currentRoute = '', pattern = '') {
  const current = String(currentRoute || '').trim()
  const source = String(pattern || '').trim()
  if (!current || !source) {
    return false
  }
  if (current === source) {
    return true
  }

  const dynamicIndex = source.indexOf(':')
  const normalized = dynamicIndex === -1
    ? source.replace(/\/+$/g, '')
    : source.slice(0, dynamicIndex).replace(/\/+$/g, '')
  if (!normalized) {
    return false
  }
  return current === normalized || current.startsWith(`${normalized}/`) || current.startsWith(`${normalized}?`)
}

function resolveStageRoutePatterns (stage = {}, appConfig = {}) {
  const explicit = toUniqueStringList(stage.routes)
  if (explicit.length > 0) {
    return explicit
  }
  if (stage.routePolicy !== 'default_home' && stage.synthetic !== true) {
    return []
  }
  const firstRoute = firstRouteValue(appConfig)
  return firstRoute ? [firstRoute] : []
}

function isAnchorVisible (anchorId = '') {
  if (typeof window === 'undefined') {
    return false
  }
  const id = String(anchorId || '').trim()
  if (!id) {
    return false
  }
  const escaped = window.CSS?.escape ? window.CSS.escape(id) : id
  const element = document.querySelector(`[data-testid="${escaped}"], #${escaped}`)
  if (!element) {
    return false
  }
  const style = window.getComputedStyle(element)
  if (style.display === 'none' || style.visibility === 'hidden') {
    return false
  }
  const rect = element.getBoundingClientRect()
  return rect.width > 1 && rect.height > 1
}

function getCurrentTemplate (store) {
  const list = templatePool.get(store?.app) || []
  return list.find(item => item.id === store?.templateId) || null
}

function stageRewardDefault (index, total) {
  if (total <= 1) {
    return 1
  }
  if (index === total - 1) {
    return 1.2
  }
  return index === 0 ? 0.2 : 0.5
}

function deriveTemplateStages (template = {}) {
  const rewardRules = ensureArray(template.rewardRules)
  const signalOccurrences = new Map()
  return rewardRules
    .filter(rule => String(rule?.event_name || '').trim())
    .map((rule, index) => {
      const signal = String(rule.event_name).trim()
      const eventMinCount = (signalOccurrences.get(signal) || 0) + 1
      signalOccurrences.set(signal, eventMinCount)
      return {
        id: String(rule?.id || `stage_signal_${index + 1}`),
        label: prettifySignalLabel(signal),
        successSignals: [signal],
        eventMinCount,
        reward: Number(num(rule?.delta, stageRewardDefault(index, rewardRules.length))),
        derivedFromProgressReward: true,
        countsTowardPotential: true,
        ordered: true,
      }
    })
}

function normalizeStage (stage = {}, index = 0, allStages = [], appConfig = {}) {
  const reward = Number(num(stage.reward, stageRewardDefault(index, allStages.length || 1)))
  const id = String(stage.id || `stage_${index + 1}`)
  const synthetic = stage.synthetic === true || /(?:^|_)(?:enter_)?context(?:_|$)/i.test(id)
  const successSignals = toUniqueStringList(stage.successSignals)
  let inferredEventMinCount = 1
  if (successSignals.length === 1) {
    inferredEventMinCount += allStages.slice(0, index).filter(candidate => {
      const candidateSignals = toUniqueStringList(candidate?.successSignals)
      return candidateSignals.length === 1 && candidateSignals[0] === successSignals[0]
    }).length
  }
  return {
    id,
    label: String(stage.label || stage.name || `stage ${index + 1}`),
    reward,
    rewardSource: 'diagnostic_only',
    derivedFromProgressReward: stage.derivedFromProgressReward === true,
    synthetic,
    countsTowardPotential: stage.countsTowardPotential !== false && !synthetic,
    ordered: stage.ordered !== false,
    eventMinCount: Math.max(1, Math.floor(num(stage.eventMinCount, inferredEventMinCount))),
    successSignals,
    routes: resolveStageRoutePatterns(stage, appConfig),
    anchors: toUniqueStringList(stage.anchors),
  }
}

function evaluateFinalCheckInBrowser (store) {
  const appId = String(store?.app || '')
  const appConfig = appConfigPool.get(appId)
  const storeKey = String(
    store?.templateMeta?.storeKey
    || appConfig?.openenv?.storeKey
    || '',
  ).trim()

  return evaluateFinalCheck(store?.templateMeta?.finalCheck, {
    stores: {
      ...collectPiniaState(),
      // Evaluation-only state. This is not added to the agent observation.
      'rl-state': {
        eventLog: cloneValue(store?.eventLog || []) || [],
        completedStageEvidence: cloneValue(store?.completedStageEvidence || {}) || {},
        completedPotentialStageIds: cloneValue(store?.completedPotentialStageIds || []) || [],
        completedPotentialStageCount: Number(num(store?.completedPotentialStageCount)),
        totalPotentialStageCount: Number(num(store?.totalPotentialStageCount)),
        evaluationInitialStores: cloneValue(store?.evaluationInitialStores || {}) || {},
      },
    },
    storeKey,
  })
}

function collectPiniaState () {
  try {
    const raw = pinia?.state?.value
    if (!raw || typeof raw !== 'object') {
      return {}
    }
    const result = {}
    for (const [k, v] of Object.entries(raw)) {
      if (k === 'rl-state') continue
      if (typeof v === 'object' && v !== null) {
        result[k] = cloneValue(v)
      }
    }
    return result
  } catch {
    return {}
  }
}

function ensureEvaluationInitialStore (store) {
  const storeKey = String(store?.templateMeta?.storeKey || '').trim()
  if (!storeKey || store?.evaluationInitialStores?.[storeKey]) return
  const currentStores = collectPiniaState()
  const currentStore = currentStores?.[storeKey]
  if (!currentStore || typeof currentStore !== 'object') return
  store.evaluationInitialStores = {
    ...(cloneValue(store.evaluationInitialStores || {}) || {}),
    [storeKey]: cloneValue(currentStore),
  }
}

function resolveTerminalRewardAmount (terminalReward) {
  if (terminalReward == null) return 0
  if (typeof terminalReward === 'number' || typeof terminalReward === 'string') {
    return Math.max(0, num(terminalReward, 0))
  }
  if (isPlainObject(terminalReward)) {
    const raw = terminalReward.reward ?? terminalReward.delta ?? terminalReward.value ?? terminalReward.amount
    return Math.max(0, num(raw, 0))
  }
  return 0
}

function previewStageProgress (store, template = null, liveAppState = null) {
  const current = template || getCurrentTemplate(store)
  const route = String(liveAppState?.route || getCurrentRoute())
  const eventEntries = ensureArray(store?.eventLog).map((item, eventIndex) => ({
    item,
    eventIndex,
    ts: Number(num(item?.ts)),
  }))
  const eventsByName = new Map()
  for (const entry of eventEntries) {
    const item = entry.item
    const name = String(item?.name || '')
    if (!name) continue
    if (!eventsByName.has(name)) eventsByName.set(name, [])
    eventsByName.get(name).push(entry)
  }
  let previousStagesReady = true
  let previousEvidenceEventIndex = -1
  return ensureArray(current?.stages).map(stage => {
    const routes = ensureArray(stage.routes)
    const successSignals = ensureArray(stage.successSignals)
    const anchors = ensureArray(stage.anchors)
    const routeMatched = routes.length === 0 || routes.some(item => routeMatchesPattern(route, item))
    const eventMinCount = Math.max(1, Math.floor(num(stage.eventMinCount, 1)))
    const completedAt = store?.completedStages?.[stage.id] || 0
    const completedEvidence = store?.completedStageEvidence?.[stage.id]
    const eligibleSignalEntries = successSignals.flatMap(signal => (
      (eventsByName.get(signal) || [])
        .slice(eventMinCount - 1)
        .filter(entry => entry.eventIndex > previousEvidenceEventIndex)
    )).sort((left, right) => left.eventIndex - right.eventIndex)
    const signalEvidence = eligibleSignalEntries[0] || null
    const signalMatched = successSignals.length > 0 ? Boolean(signalEvidence) : true
    const anchorMatched = anchors.every(isAnchorVisible)
    const hasExplicitCriteria = (
      routes.length > 0
      || successSignals.length > 0
      || anchors.length > 0
    )
    let criteriaSatisfied
    if (hasExplicitCriteria) {
      criteriaSatisfied = routeMatched && signalMatched && anchorMatched
    } else {
      const stageId = stage.id || ''
      criteriaSatisfied = ensureArray(store?.rewardBreakdown || []).some(
        item => String(item?.rule || '') === `pr_${stageId}` || String(item?.rule || '') === stageId
      )
    }
    const ordered = stage.ordered !== false
    const satisfied = !!completedAt || (criteriaSatisfied && (!ordered || previousStagesReady))
    let evidenceEventIndex = Number.isInteger(completedEvidence?.eventIndex)
      ? completedEvidence.eventIndex
      : (signalEvidence?.eventIndex ?? -1)
    let evidenceEventTs = Number(num(completedEvidence?.eventTs ?? signalEvidence?.ts))
    if (completedAt && evidenceEventIndex < 0) {
      for (const entry of eventEntries) {
        if (entry.ts <= completedAt) evidenceEventIndex = entry.eventIndex
      }
    }
    if (satisfied && evidenceEventIndex < 0) evidenceEventIndex = eventEntries.length - 1
    if (ordered) {
      previousStagesReady = previousStagesReady && satisfied
      if (satisfied) previousEvidenceEventIndex = Math.max(previousEvidenceEventIndex, evidenceEventIndex)
    }
    return {
      id: stage.id,
      label: stage.label,
      reward: stage.reward,
      rewardSource: 'diagnostic_only',
      synthetic: stage.synthetic === true,
      countsTowardPotential: stage.countsTowardPotential !== false && stage.synthetic !== true,
      ordered,
      eventMinCount,
      evidenceEventIndex,
      evidenceEventTs,
      successSignals: cloneValue(successSignals),
      routes: cloneValue(routes),
      anchors: cloneValue(anchors),
      satisfied,
      completed: !!completedAt,
      completedAt: Number(num(completedAt)),
    }
  })
}

function syncTaskRuntimeState (store, { awardStages = true } = {}) {
  if (!store?.templateId) {
    return store
  }

  const template = getCurrentTemplate(store)
  const liveAppState = createFallbackCollectState()
  const mergedContext = {
    ...(isPlainObject(store.taskContext) ? cloneValue(store.taskContext) : {}),
    ...(isPlainObject(liveAppState) ? cloneValue(liveAppState) : {}),
    app: String(store.app || liveAppState?.appId || ''),
    templateId: String(store.templateId || ''),
    route: String(liveAppState?.route || getCurrentRoute()),
    params: cloneValue(store.params || {}) || {},
    goals: cloneValue(store.goals || []) || [],
    reward: Number(num(store.reward)),
    rewardBreakdown: cloneValue(store.rewardBreakdown || []) || [],
    collectedAt: Date.now(),
  }
  store.taskContext = mergedContext

  const stagePreview = previewStageProgress(store, template, liveAppState)
  if (awardStages) {
    for (const stage of stagePreview) {
      if (!stage.satisfied || store.completedStages?.[stage.id]) {
        continue
      }
      store.completedStages = {
        ...store.completedStages,
        [stage.id]: Date.now(),
      }
      store.completedStageEvidence = {
        ...(store.completedStageEvidence || {}),
        [stage.id]: {
          eventIndex: stage.evidenceEventIndex,
          eventTs: stage.evidenceEventTs,
        },
      }
      // Stages are ordered diagnostic milestones. Their configured weights are
      // consumed by analysis only; progressRewards are the sole dense runtime
      // reward source, preventing the same semantic event from being paid twice.
    }

  }

  store.stageProgress = previewStageProgress(store, template, liveAppState)
  const potentialStageIds = ensureArray(template?.stages)
    .filter(stage => stage.countsTowardPotential !== false && stage.synthetic !== true)
    .map(stage => stage.id)
  store.completedPotentialStageIds = potentialStageIds.filter(id => Boolean(store.completedStages?.[id]))
  store.completedPotentialStageCount = store.completedPotentialStageIds.length
  store.totalPotentialStageCount = potentialStageIds.length

  if (awardStages) {
    const finalCheckEvaluation = evaluateFinalCheckInBrowser(store)
    store._finalCheckEvaluation = cloneValue(finalCheckEvaluation)
    if (finalCheckEvaluation.ok && finalCheckEvaluation.passed) {
      store.done = true
      store.terminated = true
    }
  }
  return store
}

let _syncDebounceTimer = null
let _syncDebouncePending = false
const SYNC_DEBOUNCE_MS = 120

function debouncedSyncTaskRuntimeState (store, { awardStages = true } = {}) {
  if (!store?.templateId) {
    return
  }
  _syncDebouncePending = true
  if (_syncDebounceTimer) {
    return
  }
  _syncDebounceTimer = setTimeout(() => {
    _syncDebounceTimer = null
    if (_syncDebouncePending) {
      _syncDebouncePending = false
      syncTaskRuntimeState(store, { awardStages })
    }
  }, SYNC_DEBOUNCE_MS)
}

function buildTaskSnapshot (store) {
  const liveAppState = createFallbackCollectState()
  return {
    taskId: String(store?.id || ''),
    app: String(store?.app || ''),
    templateId: String(store?.templateId || ''),
    instruction: String(store?.instruction || ''),
    goals: cloneValue(store?.goals || []) || [],
    params: cloneValue(store?.params || {}) || {},
    meta: cloneValue(store?.meta || {}) || {},
    templateMeta: cloneValue(store?.templateMeta || {}) || {},
    rewardTotal: Number(num(store?.reward)),
    rewardBreakdown: cloneValue(store?.rewardBreakdown || []) || [],
    stepCount: Number(num(store?.steps)),
    done: !!store?.done,
    terminated: !!store?.terminated,
    truncated: !!store?.truncated,
    startTime: Number(num(store?.startTime)),
    endTime: Number(num(store?.endTime)),
    taskContext: cloneValue(store?.taskContext || {}) || {},
    stageProgress: cloneValue(store?.stageProgress || []) || [],
    completedStageCount: Object.keys(store?.completedStages || {}).length,
    finalCheck: cloneValue(store?.templateMeta?.finalCheck || null),
    finalCheckEvaluation: cloneValue(store?._finalCheckEvaluation || null),
    liveAppState,
    currentRoute: getCurrentRoute(),
  }
}

function serializeTemplate (template = {}) {
  return {
    id: String(template.id || ''),
    app: String(template.app || ''),
    goal: String(template.goal || ''),
    successSignals: cloneValue(template.successSignals || []) || [],
    difficulty: String(template.difficulty || 'medium'),
    estimatedSteps: Number(template.estimatedSteps || 8),
    maxSteps: Number(template.maxSteps || template.rewardSpec?.maxSteps || 12),
    storeKey: String(template.storeKey || ''),
    stages: cloneValue(template.stages || []) || [],
    feasibleFlow: cloneValue(template.feasibleFlow || []) || [],
    judge: cloneValue(template.judge || null),
    rewardRuleCount: Array.isArray(template.rewardRules) ? template.rewardRules.length : 0,
    hasInitialState: typeof template.initialState === 'function',
    meta: cloneValue(template.meta || {}) || {},
  }
}

function updateBridgeSession (store, extra = {}) {
  bridgeRuntime.session = {
    sessionId: String(store?.id || bridgeRuntime.session.sessionId || ''),
    app: String(store?.app || bridgeRuntime.session.app || ''),
    templateId: String(store?.templateId || bridgeRuntime.session.templateId || ''),
    status: String(extra.status || bridgeRuntime.session.status || 'idle'),
    startedAt: Number(num(extra.startedAt ?? store?.startTime ?? bridgeRuntime.session.startedAt)),
    finishedAt: Number(num(extra.finishedAt ?? bridgeRuntime.session.finishedAt)),
    metadata: cloneValue(extra.metadata ?? bridgeRuntime.session.metadata ?? {}) || {},
    instruction: String(store?.instruction || bridgeRuntime.session.instruction || ''),
    goals: cloneValue(store?.goals || bridgeRuntime.session.goals || []) || [],
    params: cloneValue(store?.params || bridgeRuntime.session.params || {}) || {},
    totalReward: Number(num(extra.totalReward ?? store?.reward ?? bridgeRuntime.session.totalReward)),
    stepCount: Number(num(extra.stepCount ?? store?.steps ?? bridgeRuntime.session.stepCount)),
    currentRoute: String(extra.currentRoute || getCurrentRoute()),
  }
}

function resetBridgeRuntime (store, metadata = {}) {
  bridgeRuntime.actionLog = []
  bridgeRuntime.errorLog = []
  bridgeRuntime.rewardCursor = Array.isArray(store?.rewardBreakdown) ? store.rewardBreakdown.length : 0
  bridgeRuntime.eventCursor = Array.isArray(store?.eventLog) ? store.eventLog.length : 0
  bridgeRuntime.errorCursor = 0
  bridgeRuntime.completedStageIds = Object.keys(store?.completedStages || {})
  updateBridgeSession(store, {
    status: 'running',
    startedAt: store?.startTime || Date.now(),
    finishedAt: 0,
    metadata,
  })
}

function drainRewardEntries (store) {
  const list = Array.isArray(store?.rewardBreakdown) ? store.rewardBreakdown : []
  const next = cloneValue(list.slice(bridgeRuntime.rewardCursor)) || []
  bridgeRuntime.rewardCursor = list.length
  return next
}

function drainEventEntries (store) {
  const list = Array.isArray(store?.eventLog) ? store.eventLog : []
  const next = cloneValue(list.slice(bridgeRuntime.eventCursor)) || []
  bridgeRuntime.eventCursor = list.length
  return next
}

function drainErrorEntries () {
  const next = cloneValue(bridgeRuntime.errorLog.slice(bridgeRuntime.errorCursor)) || []
  bridgeRuntime.errorCursor = bridgeRuntime.errorLog.length
  return next
}

function buildActionFeedback (store, action = {}, meta = {}) {
  const rewardBreakdownDelta = drainRewardEntries(store)
  const eventDelta = drainEventEntries(store)
  const errorDelta = drainErrorEntries()
  const rewardDelta = rewardBreakdownDelta.reduce((sum, item) => sum + num(item?.delta), 0)
  const environmentProgressReward = rewardBreakdownDelta
    .filter(item => item?.source === 'environment_progress')
    .reduce((sum, item) => sum + num(item?.delta), 0)
  const terminalReward = rewardBreakdownDelta
    .filter(item => item?.source === 'terminal')
    .reduce((sum, item) => sum + num(item?.delta), 0)
  const penaltyApplied = rewardBreakdownDelta
    .filter(item => item?.penaltyAttempt === true || item?.source === 'penalty')
    .reduce((sum, item) => sum + num(item?.delta), 0)
  const diagnosticShapingReward = rewardBreakdownDelta
    .filter(item => item?.source === 'diagnostic_shaping')
    .reduce((sum, item) => sum + num(item?.delta), 0)
  const totalEnvironmentReward = environmentProgressReward + terminalReward + penaltyApplied
  const completedStageIds = Object.keys(store?.completedStages || {})
  const stageDelta = completedStageIds
    .filter(id => !bridgeRuntime.completedStageIds.includes(id))
    .map(id => {
      const stage = ensureArray(store?.stageProgress).find(item => item?.id === id) || {}
      return {
        id,
        completedAt: Number(num(store?.completedStages?.[id])),
        source: 'diagnostic',
        countsTowardPotential: stage.countsTowardPotential === true,
        ordered: stage.ordered !== false,
        synthetic: stage.synthetic === true,
        evidenceEventIndex: Number(stage.evidenceEventIndex ?? -1),
        evidenceEventTs: Number(stage.evidenceEventTs || 0),
      }
    })
  bridgeRuntime.completedStageIds = completedStageIds

  const record = {
    stepIndex: Number(num(store?.steps)),
    ts: Date.now(),
    route: getCurrentRoute(),
    action: cloneValue(action || {}) || {},
    rewardDelta: Number(rewardDelta.toFixed(6)),
    environment_progress_reward: Number(environmentProgressReward.toFixed(6)),
    terminal_reward: Number(terminalReward.toFixed(6)),
    penalty_applied: Number(penaltyApplied.toFixed(6)),
    penalty_attempt: rewardBreakdownDelta.some(item => item?.penaltyAttempt === true),
    diagnostic_shaping_reward: Number(diagnosticShapingReward.toFixed(6)),
    total_environment_reward: Number(totalEnvironmentReward.toFixed(6)),
    rewardTotal: Number(num(store?.reward).toFixed(6)),
    rewardBreakdownDelta,
    stageDelta: cloneValue(stageDelta) || [],
    rewardBreakdownCount: Array.isArray(store?.rewardBreakdown) ? store.rewardBreakdown.length : 0,
    eventDelta,
    eventCount: Array.isArray(store?.eventLog) ? store.eventLog.length : 0,
    errorDelta,
    errorCount: bridgeRuntime.errorLog.length,
    stageProgress: cloneValue(store?.stageProgress || []) || [],
    task: buildTaskSnapshot(store),
    meta: cloneValue(meta || {}) || {},
  }

  pushBounded(bridgeRuntime.actionLog, record, MAX_BRIDGE_ACTIONS)
  updateBridgeSession(store, {
    status: String(meta?.status || bridgeRuntime.session.status || 'running'),
    totalReward: record.rewardTotal,
    stepCount: record.stepIndex,
  })

  return cloneValue(record)
}

function mergeCollectedState (store, payload = {}) {
  if (!isPlainObject(payload)) {
    return
  }

  const nextState = cloneValue(payload.state || {}) || {}
  const nextContext = {
    ...nextState,
    app: payload.app || store.app || nextState.app || '',
    templateId: payload.templateId || store.templateId || nextState.templateId || '',
    params: cloneValue(payload.params || store.params || {}) || {},
    reward: Number(payload.reward ?? store.reward ?? 0),
    rewardBreakdown: Array.isArray(payload.rewardBreakdown)
      ? cloneValue(payload.rewardBreakdown)
      : cloneValue(store.rewardBreakdown || []),
    goals: Array.isArray(payload.goals)
      ? cloneValue(payload.goals)
      : cloneValue(store.goals || []),
    collectedAt: Date.now(),
  }

  store.taskContext = nextContext
}

function reviveFunction (source, fallback = null) {
  if (typeof source !== 'string' || !source.trim()) {
    return fallback
  }
  try {
    return new Function(`
      const pick = (list = []) => {
        if (!Array.isArray(list) || list.length === 0) {
          return undefined
        }
        return list[Math.floor(Math.random() * list.length)]
      }
      return (${source})
    `)()
  } catch (error) {
    pushBridgeError('revive_function_failed', error, {
      source: source.slice(0, 200),
    })
    console.warn('Failed to revive config function:', error)
    return fallback
  }
}

function normalizeRewardRule (rule = {}) {
  return {
    ...rule,
    event_min_count: Math.max(1, Math.floor(num(rule.event_min_count ?? rule.eventMinCount, 1))),
    compute: reviveFunction(rule.computeSource, () => Number(rule.delta || 0)),
  }
}

function normalizeTemplate (appId, template = {}, appConfig = {}) {
  const generateParams = reviveFunction(template.generateParamsSource, () => cloneValue(template.params || {}))
  const renderDescription = reviveFunction(
    template.renderDescriptionSource,
    () => template.goal || template.instruction || '',
  )
  const initialState = reviveFunction(template.initialStateSource, null)

  // Compute rewardRules BEFORE deriveTemplateStages so stages can use them
  const rewardRules = Array.isArray(template.rewardRules)
    ? template.rewardRules
    : ensureArray(template.rewardSpec?.progressRewards).map(pr => ({
        id: pr.id || `pr_${pr.eventName || 'unknown'}`,
        event_name: pr.eventName || '',
        trigger: 'event',
        delta: pr.reward || 0,
        once: pr.once !== false,
        event_min_count: Math.max(1, Math.floor(num(pr.eventMinCount, 1))),
      }))

  const configuredStages = ensureArray(template.stages)
  const stageSource = configuredStages.length > 0
    ? configuredStages
    : deriveTemplateStages({ ...template, rewardRules })
  const normalizedStages = stageSource
    .map((stage, index, list) => normalizeStage(stage, index, list, appConfig))
  const fallbackFlow = ensureArray(template.feasible_flow).length > 0
    ? cloneValue(template.feasible_flow)
    : (
        ensureArray(template.feasibleFlow).length > 0
          ? cloneValue(template.feasibleFlow)
          : normalizedStages.map(stage => stage.label)
      )

  return {
    id: template.id,
    app: template.app || appId,
    goal: template.goal || '',
    difficulty: normalizeDifficulty(template.difficulty, 'medium'),
    estimatedSteps: normalizeEstimatedSteps(template.estimated_steps || template.estimatedSteps, 8),
    maxSteps: normalizeEstimatedSteps(
      template.maxSteps
      || template.rewardSpec?.maxSteps
      || appConfig?.maxStepsPerEpisode,
      12,
    ),
    stages: normalizedStages,
    feasibleFlow: cloneValue(fallbackFlow) || [],
    judge: cloneValue(template.judge || null),
    finalCheck: cloneValue(template.finalCheck || null),
    storeKey: String(appConfig?.openenv?.storeKey || ''),
    successSignals: Array.isArray(template.successSignals) ? template.successSignals : [],
    generateParams,
    renderDescription,
    rewardRules: rewardRules.map(normalizeRewardRule),
    rewardSpec: cloneValue(template.rewardSpec || null),
    terminalReward: template.rewardSpec?.terminalReward ?? null,
    initialState,
    meta: {
      appConfig,
      routes: appConfig?.openenv?.routes || {},
      anchors: appConfig?.openenv?.anchors || {},
      instrumentation: appConfig?.openenv?.instrumentation || {},
      stateHints: appConfig?.openenv?.stateHints || {},
      manualTest: appConfig?.openenv?.manualTest || {},
    },
  }
}

function loadConfigTemplates () {
  for (const config of Object.values(taskConfigModules)) {
    const appId = config?.appId
    if (!appId) {
      continue
    }
    appConfigPool.set(appId, config)
    const templates = (config?.task?.templates || []).map(template => normalizeTemplate(appId, template, config))
    templatePool.set(appId, templates)
  }
}

function pickTemplate (appId, templateId, rng = Math.random) {
  const list = templatePool.get(appId) || []
  if (list.length === 0) {
    return null
  }
  if (templateId) {
    return list.find(t => t.id === templateId) || null
  }
  return list[Math.floor(rng() * list.length)]
}

function applyRewardRule (rule, store, event, params) {
  if (rule.once && store.ruleOnce[rule.id]) {
    return 0
  }
  if (rule.trigger === 'event' && rule.event_name !== event.name) {
    return 0
  }
  const delta = rule.compute({
    state: store.taskContext,
    event,
    params,
    ctx: store.meta || {},
  }) || 0
  if (rule.once) {
    store.ruleOnce[rule.id] = true
  }
  if (delta) {
    store.reward += delta
    if (!isPlainObject(store.ruleApplications)) store.ruleApplications = {}
    store.ruleApplications[rule.id] = (store.ruleApplications[rule.id] || 0) + 1
    store.rewardBreakdown.push({
      rule: rule.id,
      delta,
      ts: Date.now(),
      source: 'environment_progress',
      eventName: event.name,
    })
  }
  return delta
}

// Negative reward helper: applies a penalty to store.reward, clamping the total at 0
// so the reward never goes negative. Always records the penalty attempt in rewardBreakdown
// with the actual applied delta (may be less severe than intended if clamped).
// Parameters:
//   penalty  - intended negative delta (e.g., -5)
//   rule     - breakdown rule label (e.g., 'invalid_action_penalty')
//   source   - breakdown source label (default 'penalty')
//   extra    - additional metadata to merge into the breakdown entry
// Returns the actual delta applied (<= 0).
function applyNegativeReward (store, penalty, rule, source = 'penalty', extra = {}) {
  const before = Number(num(store?.reward, 0))
  const clamped = Math.max(0, before + penalty)
  const actualDelta = clamped - before // always <= 0
  store.reward = clamped
  store.rewardBreakdown.push({
    rule,
    delta: actualDelta,
    ts: Date.now(),
    source,
    intendedDelta: penalty,
    appliedDelta: actualDelta,
    penaltyAttempt: true,
    ...extra,
  })
  return actualDelta
}

// Build a signature string for an action to detect repeated/looping behavior.
// Two actions are considered "the same" if they share the same type and target
// (selector, coordinates, text, or key).
function actionSignature (action = {}) {
  const kind = String(action?.kind || action?.type || '').trim().toLowerCase()
  if (!kind) return '' // No valid action type means there is no repeat signature.
  const selector = String(action?.selector || '').trim()
  if (selector) return `${kind}:${selector}`
  const x = action?.x != null ? String(action.x) : ''
  const y = action?.y != null ? String(action.y) : ''
  const text = String(action?.text || '').trim()
  const key = String(action?.key || '').trim()
  return `${kind}:${x},${y}:${text}:${key}`
}

loadConfigTemplates()

export const RLController = {
  registerTemplates (appId, templates = []) {
    if (templatePool.has(appId)) {
      return
    }
    templatePool.set(appId, templates)
  },
  listApps () {
    return Array.from(appConfigPool.values())
  },
  getAppConfig (appId) {
    return appConfigPool.get(appId) || null
  },
  listTemplates (appId) {
    return templatePool.get(appId) || []
  },
  async reset (opts = {}) {
    const store = getRLStore()
    if (_syncDebounceTimer) {
      clearTimeout(_syncDebounceTimer)
      _syncDebounceTimer = null
    }
    _syncDebouncePending = false
    store.resetState()
    store.eventLog = []

    const seed = String(opts.seed ?? opts?.metadata?.seed ?? '').trim()
    const controllerRng = seed
      ? createSessionRng(`${seed}:controller`)
      : Math.random
    const template = pickTemplate(opts.app || opts.appId, opts.templateId, controllerRng)
    if (!template) {
      const appId = opts.app || opts.appId || ''
      pushBridgeError('reset_missing_template', new Error(`no_task_template:${appId}`), {
        app: appId,
        templateId: opts.templateId || '',
      })
      console.warn('No task template found for', appId)
      return null
    }

    let params = {}
    try {
      params = typeof template.generateParams === 'function'
        ? (runWithSeededRandom(
            seed,
            `${template.id}:params`,
            rng => template.generateParams({ seed, rng }),
          ) || {})
        : (template.params || {})
    } catch (error) {
      pushBridgeError('generate_params_failed', error, {
        app: template.app,
        templateId: template.id,
      })
      params = cloneValue(template.params || {}) || {}
    }

    store.id = crypto.randomUUID ? crypto.randomUUID() : `task_${Date.now()}`
    store.app = template.app
    store.templateId = template.id
    store.goals = cloneValue(template.successSignals || []) || []
    store.params = cloneValue(params) || {}
    store.meta = {
      ...(cloneValue(template.meta || {}) || {}),
      experimentSeed: seed,
    }
    store.templateMeta = {
      difficulty: String(template.difficulty || 'medium'),
      estimatedSteps: Number(template.estimatedSteps || 8),
      maxSteps: Number(template.maxSteps || 12),
      stages: cloneValue(template.stages || []) || [],
      feasibleFlow: cloneValue(template.feasibleFlow || []) || [],
      judge: cloneValue(template.judge || null),
      finalCheck: cloneValue(template.finalCheck || null),
      storeKey: String(template.storeKey || ''),
      rewardSpec: cloneValue(template.rewardSpec || null),
      terminalReward: template.rewardSpec?.terminalReward ?? null,
    }
    store.completedStages = {}
    store.stageProgress = previewStageProgress(store, template, createFallbackCollectState())

    try {
      store.instruction = runWithSeededRandom(
        seed,
        `${template.id}:instruction`,
        rng => template.renderDescription?.(store.params, { seed, rng }),
      ) || template.instruction || template.goal || ''
    } catch (error) {
      pushBridgeError('render_instruction_failed', error, {
        app: template.app,
        templateId: template.id,
      })
      store.instruction = template.goal || ''
    }

    store.startTime = Date.now()
    store.done = false
    store.reward = 0
    store.rewardBreakdown = []
    store.taskContext = {}
    store.ruleOnce = {}
    store.ruleApplications = {}
    store.completedStageEvidence = {}
    store._finalCheckEvaluation = null
    store._finalCheckEvaluationFromEngine = null
    store._finalCheckSuccessFromEngine = null

    if (typeof template.initialState === 'function') {
      try {
        await template.initialState(store.params, {
          eventBus,
          store,
          seed,
          rng: seed ? createSessionRng(`${seed}:${template.id}:initial-state`) : Math.random,
        })
      } catch (error) {
        pushBridgeError('initial_state_failed', error, {
          app: template.app,
          templateId: template.id,
        })
        console.error('initialState error', error)
      }
    }

    // Scoring-only baseline used by dynamic-target contracts. It is retained in
    // rl-state for browser/runner parity but is never added to agent feedback.
    store.evaluationInitialStores = collectPiniaState()

    syncTaskRuntimeState(store, { awardStages: false })

    return store
  },
  step () {
    const store = getRLStore()
    store.steps += 1
    syncTaskRuntimeState(store, { awardStages: true })
    return store
  },
  finish () {
    const store = getRLStore()
    store.done = true
    store.endTime = Date.now()
    syncTaskRuntimeState(store, { awardStages: true })

    // Award terminalReward only when finalCheck passed. Failed finalCheck
    // trajectories may keep progress rewards, but terminal reward is suppressed
    // so dense reward remains aligned with task success.
    const totalStages = store.templateMeta?.stages?.length || 0
    const completedStages = Object.keys(store.completedStages || {}).length
    // The browser and external runner use the same evaluator. A missing store,
    // malformed condition, or pre/post-finish disagreement is infrastructure
    // failure, never a model failure and never an implicit success.
    const finalCheckEvaluation = evaluateFinalCheckInBrowser(store)
    store._finalCheckEvaluation = cloneValue(finalCheckEvaluation)
    if (!finalCheckEvaluation.ok) {
      const diagnosticReason = String(finalCheckEvaluation.reason || 'unknown')
        .replace(/\s+/g, '_')
        .replace(/[^A-Za-z0-9_.-]/g, '-')
        .slice(0, 240)
      throw new Error(
        `final_check_evaluator_error:${finalCheckEvaluation.errorCode || 'unknown'}:${diagnosticReason}`,
      )
    }

    const finalCheckFromEngine = store._finalCheckSuccessFromEngine
    if (
      typeof finalCheckFromEngine === 'boolean'
      && finalCheckFromEngine !== finalCheckEvaluation.passed
    ) {
      throw new Error('final_check_evaluator_disagreement')
    }
    const finalCheckPassed = finalCheckEvaluation.passed
    // Find terminalReward: try multiple sources, prefer templateMeta (most reliable)
    // 1. From store.templateMeta (saved at initTask time from template.rewardSpec)
    // 2. From store.meta.appConfig (set during normalizeTemplate)
    // 3. From appConfigPool (loaded at init)
    const terminalRewardSpec = store.templateMeta?.terminalReward
      ?? store.templateMeta?.rewardSpec?.terminalReward
      ?? (() => {
        const templates = store.meta?.appConfig?.task?.templates || []
        const template = templates.find(t => t.id === store.templateId)
        return template?.rewardSpec?.terminalReward
      })()
      ?? (() => {
        const appConfig = appConfigPool.get(store.app)
        const appTemplates = appConfig?.task?.templates || []
        const appTemplate = appTemplates.find(t => t.id === store.templateId)
        return appTemplate?.rewardSpec?.terminalReward
      })()
      ?? store.rewardSpec?.terminalReward
    const terminalReward = resolveTerminalRewardAmount(terminalRewardSpec)
    if (terminalReward > 0 && !store.ruleOnce.terminalReward) {
      store.ruleOnce.terminalReward = true
      if (finalCheckPassed) {
        store.reward += terminalReward
        store.rewardBreakdown.push({
          rule: 'terminalReward',
          delta: terminalReward,
          ts: Date.now(),
          source: 'terminal',
          proportion: 1.0,
          finalCheckPassed: true,
        })
      } else {
        store.rewardBreakdown.push({
          rule: 'terminalReward',
          delta: 0,
          ts: Date.now(),
          source: 'terminal',
          proportion: 0,
          finalCheckPassed: false,
          terminalSuppressedReason: 'finalCheck_failed',
          completedStages,
          totalStages,
        })
      }
    }

    eventBus.emit('controller:collect', {
      app: store.app,
      templateId: store.templateId,
      state: store.taskContext,
      params: store.params,
      reward: store.reward,
      rewardBreakdown: store.rewardBreakdown,
      goals: store.goals,
    })
    if (!isPlainObject(store.taskContext) || Object.keys(store.taskContext).length === 0) {
      store.taskContext = createFallbackCollectState()
    }
    syncTaskRuntimeState(store, { awardStages: false })
    return store
  },
  injectReward (delta, meta = {}) {
    const store = getRLStore()
    store.reward += delta
    store.rewardBreakdown.push({
      rule: meta.rule || 'manual',
      delta,
      ts: Date.now(),
      source: meta.source || 'manual',
      meta: cloneValue(meta || {}) || {},
    })
    syncTaskRuntimeState(store, { awardStages: false })
    return store
  },
  get state () {
    return getRLStore()
  },
}

registerAllTasks(RLController)

export const OpenEnvAppBridge = {
  version: BRIDGE_VERSION,
  capabilities: [...BRIDGE_CAPABILITIES],
  health () {
    const store = getStoreSafe()
    return {
      ok: true,
      version: BRIDGE_VERSION,
      route: getCurrentRoute(),
      rlControllerReady: typeof window !== 'undefined' && !!window.__RL_Controller__,
      mcts: getMCTSHealth(),
      session: cloneValue(bridgeRuntime.session),
      task: store ? buildTaskSnapshot(store) : null,
      capabilities: [...BRIDGE_CAPABILITIES],
    }
  },
  listApps () {
    return RLController.listApps().map(config => ({
      appId: String(config?.appId || ''),
      name: String(config?.appName || config?.appId || ''),
      templateCount: Array.isArray(config?.task?.templates) ? config.task.templates.length : 0,
      instrumentationEventCount: Array.isArray(config?.openenv?.instrumentation?.events)
        ? config.openenv.instrumentation.events.length
        : 0,
    }))
  },
  getAppConfig (appId) {
    return cloneValue(RLController.getAppConfig(appId))
  },
  listTemplates (appId) {
    return RLController.listTemplates(appId).map(serializeTemplate)
  },
  async startRollout (opts = {}) {
    const metadata = cloneValue(opts?.metadata || {}) || {}
    const seed = String(opts.seed ?? metadata.seed ?? '').trim()
    metadata.seed = seed
    const store = await RLController.reset({ ...opts, seed })
    if (!store) {
      return {
        ok: false,
        error: 'reset_failed',
        session: cloneValue(bridgeRuntime.session),
      }
    }
    resetBridgeRuntime(store, metadata)
    return {
      ok: true,
      version: BRIDGE_VERSION,
      session: cloneValue(bridgeRuntime.session),
      task: buildTaskSnapshot(store),
      rewardDelta: 0,
      rewardTotal: Number(num(store.reward).toFixed(6)),
      rewardBreakdownDelta: [],
      eventDelta: [],
      errorDelta: [],
    }
  },
  recordAction (action = {}) {
    const current = getRLStore()
    if (!current?.templateId) {
      const error = new Error('rollout_not_started')
      pushBridgeError('record_action_failed', error, {
        action,
      })
      return {
        ok: false,
        error: 'rollout_not_started',
        session: cloneValue(bridgeRuntime.session),
      }
    }
    const store = RLController.step()

    if (action?.executeOk === false || action?.execError || action?.error) {
      pushBridgeError('action_execution_error', action?.execError || action?.error || 'action_failed', {
        actionId: action?.actionId || action?.id || '',
        actionLabel: action?.actionLabel || action?.label || '',
        routeBefore: action?.beforeRoute || '',
        routeAfter: action?.afterRoute || '',
      })
      // Negative reward: penalize invalid/failed actions (-5, total clamped at 0)
      applyNegativeReward(store, -5, 'invalid_action_penalty', 'penalty', {
        reason: 'action_execution_failed',
      })
    }

    // Negative reward: detect stuck/looping behavior.
    // If the agent repeats the exact same action 3+ times consecutively,
    // apply a -3 penalty (total clamped at 0).
    const currentSig = actionSignature(action)
    const recentActions = bridgeRuntime.actionLog.slice(-2)
    if (currentSig && recentActions.length >= 2) {
      const allSame = recentActions.every(record => actionSignature(record?.action) === currentSig)
      if (allSame) {
        applyNegativeReward(store, -3, 'loop_penalty', 'penalty', {
          reason: 'repeated_action_3x',
          actionSignature: currentSig,
        })
      }
    }

    const feedback = buildActionFeedback(store, action, {
      status: 'running',
    })

    return {
      ok: true,
      version: BRIDGE_VERSION,
      session: cloneValue(bridgeRuntime.session),
      ...feedback,
    }
  },
  getRewardState () {
    const store = getRLStore()
    return {
      ok: true,
      rewardTotal: Number(num(store.reward).toFixed(6)),
      rewardBreakdown: cloneValue(store.rewardBreakdown || []) || [],
      rewardCount: Array.isArray(store.rewardBreakdown) ? store.rewardBreakdown.length : 0,
      stepCount: Number(num(store.steps)),
    }
  },
  getTaskState () {
    const store = getRLStore()
    return {
      ok: true,
      version: BRIDGE_VERSION,
      session: cloneValue(bridgeRuntime.session),
      task: buildTaskSnapshot(store),
    }
  },
  evaluateFinalCheck () {
    const store = getRLStore()
    const evaluation = evaluateFinalCheckInBrowser(store)
    return {
      ok: evaluation.ok,
      version: BRIDGE_VERSION,
      evaluation: cloneValue(evaluation),
    }
  },
  getRolloutLog () {
    return {
      ok: true,
      version: BRIDGE_VERSION,
      session: cloneValue(bridgeRuntime.session),
      actions: cloneValue(bridgeRuntime.actionLog) || [],
      errors: cloneValue(bridgeRuntime.errorLog) || [],
    }
  },
  consumeErrors () {
    return {
      ok: true,
      version: BRIDGE_VERSION,
      errors: drainErrorEntries(),
      totalCount: bridgeRuntime.errorLog.length,
    }
  },
  captureSnapshot () {
    return callMCTSMethod('captureStateSnapshot')
  },
  restoreSnapshot (snapshotString) {
    return callMCTSMethod('restoreFromSnapshot', snapshotString)
  },
  collectAppState () {
    const store = getStoreSafe()
    const liveAppState = createFallbackCollectState()
    if (!store) {
      return liveAppState
    }
    // Some APP Pinia stores mount immediately after startRollout. The first
    // model observation is still pre-action, so capture a missing baseline here.
    ensureEvaluationInitialStore(store)
    return {
      ...liveAppState,
      route: String(liveAppState?.route || getCurrentRoute()),
      appId: String(liveAppState?.appId || store.app || ''),
      reward: Number(num(store.reward).toFixed(6)),
      rewardBreakdown: cloneValue(store.rewardBreakdown || []) || [],
      eventLog: cloneValue(store.eventLog || []) || [],
      taskContext: cloneValue(store.taskContext || {}) || {},
      templateMeta: cloneValue(store.templateMeta || {}) || {},
      stageProgress: cloneValue(store.stageProgress || []) || [],
      rl: {
        app: String(store.app || ''),
        templateId: String(store.templateId || ''),
        instruction: String(store.instruction || ''),
        done: !!store.done,
        terminated: !!store.terminated,
        truncated: !!store.truncated,
        steps: Number(num(store.steps)),
        reward: Number(num(store.reward).toFixed(6)),
        rewardBreakdownCount: Array.isArray(store.rewardBreakdown) ? store.rewardBreakdown.length : 0,
        eventCount: Array.isArray(store.eventLog) ? store.eventLog.length : 0,
        completedStageCount: Object.keys(store.completedStages || {}).length,
      },
    }
  },
  injectReward (payload = {}) {
    const delta = Number(num(payload?.delta ?? payload, 0))
    const store = RLController.injectReward(delta, {
      rule: String(payload?.rule || 'external_reward'),
      source: String(payload?.source || 'external'),
      reason: String(payload?.reason || ''),
      meta: cloneValue(payload?.meta || {}) || {},
    })
    return {
      ok: true,
      version: BRIDGE_VERSION,
      rewardDelta: Number(delta.toFixed(6)),
      rewardTotal: Number(num(store.reward).toFixed(6)),
      rewardBreakdownDelta: drainRewardEntries(store),
      task: buildTaskSnapshot(store),
    }
  },
  finishRollout (meta = {}) {
    // Store the finalCheckSuccess from rollout engine if available
    // This is more reliable than re-evaluating finalCheck at finish time
    // because Pinia store state may have changed between detection and finish
    const preStore = getRLStore()
    if (meta.finalCheckSuccess != null) {
      preStore._finalCheckSuccessFromEngine = meta.finalCheckSuccess
    }
    if (meta.finalCheckEvaluation && typeof meta.finalCheckEvaluation === 'object') {
      preStore._finalCheckEvaluationFromEngine = cloneValue(meta.finalCheckEvaluation)
    }
    // Negative reward: timeout penalty when a task ends due to step_timeout
    // (not max_steps). Applies -10, total clamped at 0.
    const stopReason = String(meta?.stopReason || '')
    if (stopReason.includes('step_timeout')) {
      applyNegativeReward(preStore, -10, 'timeout_penalty', 'penalty', {
        reason: 'step_timeout',
        stopReason,
      })
    }
    const store = RLController.finish()
    updateBridgeSession(store, {
      status: 'finished',
      finishedAt: store?.endTime || Date.now(),
      metadata: {
        ...bridgeRuntime.session.metadata,
        finishMeta: cloneValue(meta || {}) || {},
      },
    })

    const feedback = buildActionFeedback(store, {
      kind: 'finish',
      label: 'finish_rollout',
      meta,
    }, {
      status: 'finished',
    })

    return {
      ok: true,
      version: BRIDGE_VERSION,
      session: cloneValue(bridgeRuntime.session),
      ...feedback,
    }
  },
}

eventBus.on('*', (name, payload) => {
  const store = getRLStore()
  if (!store.templateId) {
    return
  }
  store.eventLog.push({ name, payload, ts: Date.now() })
  const templates = templatePool.get(store.app) || []
  const current = templates.find(t => t.id === store.templateId)
  if (!current?.rewardRules?.length) {
    debouncedSyncTaskRuntimeState(store, { awardStages: true })
    return
  }
  const eventCount = store.eventLog.reduce((count, entry) => count + (entry.name === name ? 1 : 0), 0)
  const matchingRules = current.rewardRules.filter(rule => (
    (rule.trigger !== 'event' || rule.event_name === name)
    && eventCount >= Math.max(1, Number(rule.event_min_count || 1))
    && (!rule.once || !store.ruleOnce[rule.id])
  ))
  const nextRule = matchingRules.reduce((best, rule) => {
    if (!best) return rule
    const count = store.ruleApplications?.[rule.id] || 0
    const bestCount = store.ruleApplications?.[best.id] || 0
    return count < bestCount ? rule : best
  }, null)
  if (nextRule) applyRewardRule(nextRule, store, { name, payload }, store.params)
  debouncedSyncTaskRuntimeState(store, { awardStages: true })
})

eventBus.on('task:collected', payload => {
  const store = getRLStore()
  if (!payload || typeof payload !== 'object') {
    return
  }
  if (payload.app && store.app && payload.app !== store.app) {
    return
  }
  mergeCollectedState(store, payload)
  syncTaskRuntimeState(store, { awardStages: false })
})

if (typeof window !== 'undefined') {
  if (!window.__OPENENV_BRIDGE_ERRORS_INSTALLED__) {
    window.addEventListener('error', event => {
      pushBridgeError('window_error', event?.error || event?.message || 'window_error', {
        filename: event?.filename || '',
        lineno: num(event?.lineno),
        colno: num(event?.colno),
      })
    })
    window.addEventListener('unhandledrejection', event => {
      pushBridgeError('unhandled_rejection', event?.reason || 'unhandled_rejection')
    })
    window.__OPENENV_BRIDGE_ERRORS_INSTALLED__ = true
  }

  window.__RL_Controller__ = RLController
  window.__APP_BRIDGE__ = OpenEnvAppBridge
  window.__OPENENV_APP_BRIDGE__ = OpenEnvAppBridge
}

export function installRLBridge () {
  if (typeof window === 'undefined') {
    return
  }
  if (!window.__OPENENV_BRIDGE_ERRORS_INSTALLED__) {
    window.addEventListener('error', event => {
      pushBridgeError('window_error', event?.error || event?.message || 'window_error', {
        filename: event?.filename || '',
        lineno: num(event?.lineno),
        colno: num(event?.colno),
      })
    })
    window.addEventListener('unhandledrejection', event => {
      pushBridgeError('unhandled_rejection', event?.reason || 'unhandled_rejection')
    })
    window.__OPENENV_BRIDGE_ERRORS_INSTALLED__ = true
  }

  window.__RL_Controller__ = RLController
  window.__APP_BRIDGE__ = OpenEnvAppBridge
  window.__OPENENV_APP_BRIDGE__ = OpenEnvAppBridge
  window.__RL_EVENT_BUS__ = eventBus
}
