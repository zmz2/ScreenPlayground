export const JUDGE_SCHEMA_VERSION = 'rollout-judge-v1'
export const JUDGE_TRIGGER = 'finish'
export const ALLOWED_EVIDENCE_FIELDS = [
  'final_screenshot',
  'root_screenshot',
  'recent_steps',
  'collect_app_state',
  'task_instruction',
]

const ALLOWED_EVIDENCE_SET = new Set(ALLOWED_EVIDENCE_FIELDS)

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value))
}

function toNumber(value, fallback = NaN) {
  const num = Number(value)
  return Number.isFinite(num) ? num : fallback
}

function asString(value, fallback = '') {
  if (typeof value !== 'string') return fallback
  const out = value.trim()
  return out || fallback
}

function toStringArray(input) {
  if (!Array.isArray(input)) return []
  return input
    .map(item => asString(item))
    .filter(Boolean)
}

function normalizeScreenshotEvidence(raw = null) {
  if (!raw) return null
  if (typeof raw === 'string') {
    return {
      path: raw,
      base64: '',
      mime_type: 'image/png',
    }
  }
  if (typeof raw !== 'object') return null

  const pathValue = asString(raw.path || raw.screenshot_path || raw.file || '')
  const base64Value = asString(raw.base64 || raw.screenshot_base64 || '')
  const mimeType = asString(raw.mime_type || raw.mimeType || 'image/png', 'image/png')
  if (!pathValue && !base64Value) return null

  return {
    path: pathValue,
    base64: base64Value,
    mime_type: mimeType,
  }
}

function normalizeRecentStep(raw = {}) {
  if (!raw || typeof raw !== 'object') return null
  return {
    step: Number.isFinite(Number(raw.step)) ? Number(raw.step) : 0,
    action: raw.action && typeof raw.action === 'object' ? raw.action : {},
    reward_delta: toNumber(raw.reward_delta ?? raw.rewardDelta, 0),
    reward_total: toNumber(raw.reward_total ?? raw.rewardTotal, 0),
    route: asString(raw.route || raw.afterRoute || ''),
    event_delta: raw.event_delta && typeof raw.event_delta === 'object' ? raw.event_delta : {},
  }
}

export function normalizeJudgeEvidence(evidence = {}, { taskInstruction = '' } = {}) {
  const source = evidence && typeof evidence === 'object' ? evidence : {}
  const instruction = asString(source.task_instruction || source.taskInstruction || taskInstruction, '')
  const collectAppState = source.collect_app_state && typeof source.collect_app_state === 'object'
    ? source.collect_app_state
    : (source.collectAppState && typeof source.collectAppState === 'object' ? source.collectAppState : {})

  return {
    task_instruction: instruction,
    final_screenshot: normalizeScreenshotEvidence(source.final_screenshot || source.finalScreenshot || null),
    root_screenshot: normalizeScreenshotEvidence(source.root_screenshot || source.rootScreenshot || null),
    recent_steps: (Array.isArray(source.recent_steps) ? source.recent_steps : [])
      .map(step => normalizeRecentStep(step))
      .filter(Boolean)
      .slice(-25),
    collect_app_state: collectAppState,
  }
}

export function normalizeJudgeEvidenceSelection(rawFields = []) {
  if (!Array.isArray(rawFields)) return []
  const out = []
  for (const item of rawFields) {
    const key = asString(item)
    if (!key) continue
    if (!ALLOWED_EVIDENCE_SET.has(key)) continue
    if (out.includes(key)) continue
    out.push(key)
  }
  return out
}

export function selectJudgeEvidence(evidence = {}, selectedFields = []) {
  const source = evidence && typeof evidence === 'object' ? evidence : {}
  const normalizedSelection = normalizeJudgeEvidenceSelection(selectedFields)
  if (normalizedSelection.length === 0) {
    return {
      ...source,
    }
  }

  const selected = {}
  for (const field of normalizedSelection) {
    selected[field] = source[field]
  }
  return selected
}

export function normalizeJudgeResult(raw = {}, { passThreshold = 0.7 } = {}) {
  const source = raw && typeof raw === 'object' ? raw : {}
  const threshold = clamp(toNumber(passThreshold, 0.7), 0, 1)
  const score = clamp(toNumber(source.score, 0), 0, 1)

  const explicitPassed = typeof source.passed === 'boolean'
    ? source.passed
    : null
  const passed = explicitPassed === null ? score >= threshold : explicitPassed

  return {
    schema_version: JUDGE_SCHEMA_VERSION,
    trigger: JUDGE_TRIGGER,
    passed,
    score,
    reason: asString(source.reason || source.rationale || 'judge_no_reason', 'judge_no_reason'),
    matched_criteria: toStringArray(source.matched_criteria || source.matchedCriteria || []),
    missed_criteria: toStringArray(source.missed_criteria || source.missedCriteria || []),
    confidence: clamp(toNumber(source.confidence, score), 0, 1),
  }
}

export function applyJudgeReward(result = {}, { rewardOnPass = 0, rewardOnFail = 0 } = {}) {
  const passReward = toNumber(rewardOnPass, 0)
  const failReward = toNumber(rewardOnFail, 0)
  return {
    ...result,
    reward_delta: result.passed ? passReward : failReward,
  }
}
