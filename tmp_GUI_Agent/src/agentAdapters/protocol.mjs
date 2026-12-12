export const OBSERVATION_SCHEMA_VERSION = 'gui-agent-observation-v1'
export const ACTION_SCHEMA_VERSION = 'gui-agent-action-v2'
export const AGENT_ACTION_TYPES = ['click', 'input', 'scroll', 'press', 'wait', 'finish', 'drag']

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value))
}

function toNumber(value, fallback = NaN) {
  const num = Number(value)
  return Number.isFinite(num) ? num : fallback
}

function toInteger(value, fallback = NaN) {
  if (Array.isArray(value)) return fallback
  const num = toNumber(value, fallback)
  return Number.isFinite(num) ? Math.round(num) : fallback
}

function asNonEmptyString(value, fallback = '') {
  if (typeof value !== 'string') return fallback
  const out = value.trim()
  return out || fallback
}

function asOptionalString(value) {
  if (typeof value !== 'string') return ''
  return value.trim()
}

function toStringArray(input) {
  if (!Array.isArray(input)) return []
  return input
    .map(item => asOptionalString(item))
    .filter(Boolean)
}

function normalizeRecentStep(raw = {}) {
  if (!raw || typeof raw !== 'object') return null
  return {
    step: toInteger(raw.step ?? raw.stepIndex ?? raw.stepNumber ?? raw.index, 0),
    stepNumber: toInteger(raw.stepNumber ?? raw.step ?? raw.stepIndex ?? raw.index, 0),
    action: raw.action && typeof raw.action === 'object' ? raw.action : {},
    reasoning: asOptionalString(raw.reasoning || ''),
    executeOk: raw.executeOk === undefined ? true : !!raw.executeOk,
    execError: asOptionalString(raw.execError || ''),
    beforeRoute: asOptionalString(raw.beforeRoute || ''),
    afterRoute: asOptionalString(raw.afterRoute || raw.route || ''),
    stateChanged: !!raw.stateChanged,
    semanticChanged: !!raw.semanticChanged,
    rewardDelta: toNumber(raw.rewardDelta ?? raw.reward_delta, 0),
    rewardTotal: toNumber(raw.rewardTotal ?? raw.reward_total, 0),
    postcheckPass: !!raw.postcheckPass,
    postcheckDetail: asOptionalString(raw.postcheckDetail || ''),
    selector: asOptionalString(raw.selector || ''),
  }
}

function normalizeViewport(raw = {}) {
  const width = Math.max(1, toInteger(raw.width, 0))
  const height = Math.max(1, toInteger(raw.height, 0))
  return { width, height }
}

function normalizeScroll(raw = {}) {
  return {
    x: toInteger(raw.x, 0),
    y: toInteger(raw.y, 0),
  }
}

export function normalizeObservation(observation = {}) {
  if (!observation || typeof observation !== 'object') {
    throw new Error('invalid_observation:expected_object')
  }

  const runId = asNonEmptyString(observation.run_id || observation.runId, 'run-unknown')
  const appId = asNonEmptyString(observation.app_id || observation.appId, 'app-unknown')
  const screenshotPath = asOptionalString(observation.screenshot_path || observation.screenshotPath || '')
  const screenshotBase64 = asOptionalString(observation.screenshot_base64 || observation.screenshotBase64 || '')
  const task = observation.task && typeof observation.task === 'object' ? observation.task : {}
  const appStateSummary = observation.appStateSummary && typeof observation.appStateSummary === 'object' ? observation.appStateSummary : {}

  const rawRecentSteps = Array.isArray(observation.action_history)
    ? observation.action_history
    : (Array.isArray(observation.recent_steps) ? observation.recent_steps : [])

  return {
    schema_version: OBSERVATION_SCHEMA_VERSION,
    run_id: runId,
    app_id: appId,
    task,
    appStateSummary,
    viewport: normalizeViewport(observation.viewport || {}),
    scroll: normalizeScroll(observation.scroll || {}),
    screenshot_path: screenshotPath,
    screenshot_base64: screenshotBase64,
    recent_steps: rawRecentSteps
      .map(step => normalizeRecentStep(step))
      .filter(Boolean),
  }
}

function normalizeModifiers(input) {
  const allowed = new Set(['Alt', 'Control', 'Meta', 'Shift'])
  const list = Array.isArray(input) ? input : (typeof input === 'string' ? input.split('+') : [])
  const mapped = list.map(item => {
    const key = asOptionalString(item)
    if (!key) throw new Error('invalid_press_action:empty_modifier')
    if (key.toLowerCase() === 'ctrl') return 'Control'
    if (key.toLowerCase() === 'cmd') return 'Meta'
    return key[0].toUpperCase() + key.slice(1)
  })
  if (mapped.some(item => !allowed.has(item))) {
    throw new Error('invalid_press_action:unsupported_modifier')
  }
  return [...new Set(mapped)]
}

function normalizeClickAction(action = {}) {
  let x = toInteger(action.x ?? action.point?.x, NaN)
  let y = toInteger(action.y ?? action.point?.y, NaN)

  if (!Number.isFinite(x) || !Number.isFinite(y)) {
    throw new Error('invalid_click_action:missing_xy')
  }

  const button = asOptionalString(action.button || 'left').toLowerCase()
  if (!['left', 'middle', 'right'].includes(button)) {
    throw new Error('invalid_click_action:unsupported_button')
  }
  const clickCount = clamp(toInteger(action.click_count ?? action.clickCount ?? 1, 1), 1, 3)

  return {
    type: 'click',
    x,
    y,
    button,
    click_count: clickCount,
    text_hint: asOptionalString(action.text_hint || action.textHint || ''),
  }
}

function normalizeInputAction(action = {}) {
  const text = String(action.text ?? '')
  const mode = asOptionalString(action.mode || 'replace').toLowerCase()
  if (!['append', 'replace'].includes(mode)) {
    throw new Error('invalid_input_action:unsupported_mode')
  }
  const targetRaw = action.target

  if (targetRaw === 'focused' || asOptionalString(targetRaw).toLowerCase() === 'focused') {
    return { type: 'input', text, mode, target: 'focused' }
  }

  let x = toInteger(action.x ?? targetRaw?.x, NaN)
  let y = toInteger(action.y ?? targetRaw?.y, NaN)

  if (!Number.isFinite(x) || !Number.isFinite(y)) {
    throw new Error('invalid_input_action:missing_xy_or_explicit_focused_target')
  }

  return { type: 'input', text, mode, target: 'coordinates', x, y }
}

function normalizeScrollAction(action = {}) {
  const deltaX = toNumber(action.deltaX ?? action.delta_x, NaN)
  const deltaY = toNumber(action.deltaY ?? action.delta_y, NaN)
  if (!Number.isFinite(deltaX) || !Number.isFinite(deltaY)) {
    throw new Error('invalid_scroll_action:missing_delta')
  }

  const normalized = {
    type: 'scroll',
    deltaX,
    deltaY,
  }

  const originX = toInteger(action.originX ?? action.origin_x, NaN)
  const originY = toInteger(action.originY ?? action.origin_y, NaN)
  if (Number.isFinite(originX) && Number.isFinite(originY)) {
    normalized.originX = originX
    normalized.originY = originY
  }

  return normalized
}

function normalizePressAction(action = {}) {
  const key = asNonEmptyString(action.key || action.value, '')
  if (!key) {
    throw new Error('invalid_press_action:missing_key')
  }

  return {
    type: 'press',
    key,
    modifiers: normalizeModifiers(action.modifiers),
  }
}

function normalizeWaitAction(action = {}) {
  return {
    type: 'wait',
    ms: clamp(toInteger(action.ms ?? action.duration_ms ?? 350, 350), 0, 60_000),
  }
}

function normalizeDragAction(action = {}) {
  const rawStartX = action.startX
  const rawStartY = action.startY
  const rawEndX = action.endX
  const rawEndY = action.endY

  const startX = toNumber(rawStartX, NaN)
  const startY = toNumber(rawStartY, NaN)
  const endX = toNumber(rawEndX, NaN)
  const endY = toNumber(rawEndY, NaN)

  if (!Number.isFinite(startX) || !Number.isFinite(startY) || !Number.isFinite(endX) || !Number.isFinite(endY)) {
    throw new Error('invalid_drag_action:missing_or_nonfinite_coordinates')
  }

  return {
    type: 'drag',
    startX,
    startY,
    endX,
    endY,
    steps: clamp(toInteger(action.steps ?? 12, 12), 1, 80),
    duration_ms: clamp(toInteger(action.duration_ms ?? action.durationMs ?? 450, 450), 0, 5000),
  }
}

function normalizeFinishStatus(statusRaw) {
  const status = asOptionalString(statusRaw).toLowerCase()
  if (!['success', 'failed'].includes(status)) {
    throw new Error('invalid_finish_action:status_must_be_success_or_failed')
  }
  return status
}

function normalizeFinishAction(action = {}) {
  return {
    type: 'finish',
    status: normalizeFinishStatus(action.status),
    reason: asOptionalString(action.reason || ''),
  }
}

export function normalizeAction(inputAction = {}, { allowFinish = true } = {}) {
  const action = inputAction && typeof inputAction === 'object' ? inputAction : {}
  const typeRaw = String(action.type || '').trim().toLowerCase()

  if (!typeRaw) {
    throw new Error('invalid_action:missing_type')
  }

  if (!AGENT_ACTION_TYPES.includes(typeRaw)) {
    throw new Error(`invalid_action:unsupported_type:${typeRaw}`)
  }

  if (typeRaw === 'finish' && !allowFinish) {
    throw new Error('invalid_action:finish_not_allowed')
  }

  if (typeRaw === 'click') return normalizeClickAction(action)
  if (typeRaw === 'input') return normalizeInputAction(action)
  if (typeRaw === 'scroll') return normalizeScrollAction(action)
  if (typeRaw === 'press') return normalizePressAction(action)
  if (typeRaw === 'wait') return normalizeWaitAction(action)
  if (typeRaw === 'drag') return normalizeDragAction(action)
  return normalizeFinishAction(action)
}

export function normalizeActionEnvelope(raw = {}, options = {}) {
  const payload = raw && typeof raw === 'object' ? raw : {}
  if (!payload.action || typeof payload.action !== 'object') {
    throw new Error('invalid_action_envelope:missing_action_object')
  }
  const action = normalizeAction(payload.action, options)
  return {
    schema_version: ACTION_SCHEMA_VERSION,
    action,
    reasoning: asOptionalString(payload.reasoning || payload.rationale || payload.reason || ''),
    warnings: toStringArray(payload.warnings),
  }
}
