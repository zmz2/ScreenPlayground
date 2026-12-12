import fs from 'node:fs/promises'
import path from 'node:path'

function num(value, fallback = 0) {
  const n = Number(value)
  return Number.isFinite(n) ? n : fallback
}

function ensureArray(value) {
  return Array.isArray(value) ? value : []
}

function isPlainObject(value) {
  return !!value && typeof value === 'object' && !Array.isArray(value)
}

function shortText(value = '', max = 200) {
  const text = String(value || '').replace(/\s+/g, ' ').trim()
  if (!text) return ''
  if (text.length <= max) return text
  return `${text.slice(0, Math.max(0, max - 1))}...`
}

function code(value = '') {
  const text = String(value || '').replace(/`/g, '\\`')
  return `\`${text}\``
}

function formatBool(value) {
  if (value === true) return 'true'
  if (value === false) return 'false'
  return 'n/a'
}

function formatNumber(value, digits = 3) {
  return num(value).toFixed(digits)
}

function formatRoutePair(beforeRoute = '', afterRoute = '') {
  const before = String(beforeRoute || '').trim()
  const after = String(afterRoute || '').trim()
  if (!before && !after) return 'n/a'
  if (before === after) return code(before || after)
  return `${code(before || 'n/a')} -> ${code(after || 'n/a')}`
}

function formatRewardBreakdown(items = []) {
  const list = ensureArray(items)
    .map(item => {
      const rule = String(item?.rule || item?.name || '').trim()
      const delta = num(item?.delta)
      if (!rule) return ''
      const sign = delta > 0 ? '+' : ''
      return `${code(rule)} ${sign}${delta.toFixed(3)}`
    })
    .filter(Boolean)
  return list.length ? list.join(', ') : 'none'
}

function formatEventNames(items = [], max = 12) {
  const names = ensureArray(items)
    .map(item => String(item?.name || '').trim())
    .filter(Boolean)
    .slice(0, max)
    .map(name => code(name))
  return names.length ? names.join(', ') : 'none'
}

function normalizeErrors({ execError = '', appErrors = [], browserEvents = [] } = {}) {
  const errors = []

  const exec = String(execError || '').trim()
  if (exec) {
    errors.push(`execute_error: ${exec}`)
  }

  for (const item of ensureArray(appErrors)) {
    const message = String(item?.message || item?.error || item?.detail || item || '').trim()
    if (!message) continue
    errors.push(`app_error: ${message}`)
  }

  for (const item of ensureArray(browserEvents)) {
    const kind = String(item?.type || item?.kind || 'browser').trim()
    const detail = shortText(item?.message || item?.text || item?.error || item?.url || item?.failure || '', 220)
    if (!detail) continue
    errors.push(`${kind}: ${detail}`)
  }

  return errors
}

function safeJson(value, fallback = {}) {
  try {
    return JSON.stringify(value ?? fallback, null, 2)
  } catch {
    return JSON.stringify(fallback, null, 2)
  }
}

function pushJsonBlock(lines, title, value) {
  if (value === undefined || value === null) return
  if (Array.isArray(value) && value.length === 0) return
  if (isPlainObject(value) && Object.keys(value).length === 0) return

  lines.push(`### ${title}`)
  lines.push('')
  lines.push('```json')
  lines.push(safeJson(value))
  lines.push('```')
  lines.push('')
}

function formatActionHeadline(step = {}) {
  const action = isPlainObject(step.action)
    ? step.action
    : (isPlainObject(step.rawAction) ? step.rawAction : {})
  const type = String(
    step.actionKind
    || action.type
    || action.kind
    || step.actionLabel
    || 'unknown',
  ).trim()

  const parts = [code(type || 'unknown')]
  if (Number.isFinite(Number(action.x)) && Number.isFinite(Number(action.y))) {
    parts.push(`xy=${code(`${Math.round(Number(action.x))},${Math.round(Number(action.y))}`)}`)
  }
  if (typeof action.text === 'string' && action.text.trim()) {
    parts.push(`text=${code(shortText(action.text, 80))}`)
  }
  if (Number.isFinite(Number(action.deltaX)) || Number.isFinite(Number(action.deltaY))) {
    parts.push(`delta=${code(`${num(action.deltaX)},${num(action.deltaY)}`)}`)
  }
  if (typeof action.key === 'string' && action.key.trim()) {
    parts.push(`key=${code(action.key)}`)
  }
  return parts.join(' | ')
}

function buildStageSummary(step = {}) {
  const stageDelta = ensureArray(step.stageDelta)
  const stageProgress = ensureArray(step.stageProgress)
  const completed = stageProgress.filter(item => item?.completed).length
  const satisfied = stageProgress.filter(item => item?.satisfied).length
  const awarded = stageDelta.map(item => String(item?.stageId || item?.rule || '').trim()).filter(Boolean)
  return {
    completed_stage_count: completed,
    satisfied_stage_count: satisfied,
    total_stage_count: stageProgress.length,
    stage_delta: stageDelta,
    awarded_stage_ids: awarded,
  }
}

function buildStepSection(step = {}, index = 0) {
  const titleIndex = index + 1
  const lines = [
    `## Step ${titleIndex}`,
    '',
  ]

  if (step.observationFramePath) {
    lines.push(`### Observation`)
    lines.push('')
    lines.push(`![step-${titleIndex}-before](${step.observationFramePath})`)
    lines.push('')
  }

  if (step.framePath) {
    lines.push(`### After Action`)
    lines.push('')
    lines.push(`![step-${titleIndex}](${step.framePath})`)
    lines.push('')
  }

  lines.push(`- action: ${formatActionHeadline(step)}`)
  if (step.stepIndex != null) {
    lines.push(`- reward_step_index: ${step.stepIndex}`)
  }
  if (step.adapter) {
    lines.push(`- agent_adapter: ${code(step.adapter)}`)
  }
  if (step.agentModel) {
    lines.push(`- agent_model: ${code(step.agentModel)}`)
  }
  if (step.selector) {
    lines.push(`- selector: ${code(step.selector)}`)
  }
  lines.push(`- route: ${formatRoutePair(step.beforeRoute, step.afterRoute)}`)
  if (step.beforeScroll || step.afterScroll) {
    lines.push(`- scroll: ${code(safeJson({ before: step.beforeScroll || {}, after: step.afterScroll || {} }, {}))}`)
  }
  lines.push(`- execute_ok: ${formatBool(step.executeOk)}`)
  lines.push(`- postcheck_pass: ${formatBool(step.postcheckPass)}`)
  if (step.postcheckDetail) {
    lines.push(`- postcheck_detail: ${shortText(step.postcheckDetail, 200)}`)
  }
  lines.push(`- state_changed: ${formatBool(step.stateChanged)}`)
  lines.push(`- semantic_changed: ${formatBool(step.semanticChanged)}`)
  lines.push(`- reward_delta: ${formatNumber(step.rewardDelta)}`)
  lines.push(`- reward_total: ${formatNumber(step.rewardTotal)}`)
  lines.push(`- reward_rules: ${formatRewardBreakdown(step.rewardBreakdownDelta)}`)
  lines.push(`- app_events: ${formatEventNames(step.eventDelta)}`)

  const stageSummary = buildStageSummary(step)
  lines.push(`- stage_progress: ${stageSummary.completed_stage_count}/${stageSummary.total_stage_count} completed, ${stageSummary.satisfied_stage_count} satisfied`)
  lines.push(`- stage_delta: ${stageSummary.awarded_stage_ids.length ? stageSummary.awarded_stage_ids.map(item => code(item)).join(', ') : 'none'}`)

  if (step.reasoning) {
    lines.push(`- agent_reasoning: ${shortText(step.reasoning, 260)}`)
  }
  if (ensureArray(step.warnings).length) {
    lines.push(`- agent_warnings: ${ensureArray(step.warnings).map(item => code(item)).join(', ')}`)
  }

  const errors = normalizeErrors({
    execError: step.execError,
    appErrors: step.errorDelta,
    browserEvents: step.browserEvents,
  })
  lines.push(`- error_count: ${errors.length}`)
  lines.push('')

  pushJsonBlock(lines, 'Raw Action JSON', step.rawAction)
  pushJsonBlock(lines, 'Normalized Action JSON', step.action)
  pushJsonBlock(lines, 'Executed Action Runtime', {
    execMeta: step.execMeta || {},
    executeOk: step.executeOk,
    execError: step.execError || '',
    postcheck: {
      pass: step.postcheckPass,
      detail: step.postcheckDetail || '',
    },
  })
  pushJsonBlock(lines, 'State Change Summary', {
    before: step.beforeStateSummary || {},
    after: step.afterStateSummary || {},
  })
  pushJsonBlock(lines, 'Stage Progress', step.stageProgress)

  if (errors.length) {
    lines.push('### Errors')
    lines.push('')
    for (const item of errors) {
      lines.push(`- ${item}`)
    }
    lines.push('')
  }

  return lines
}

export function createRolloutMarkdownReport(report = {}) {
  const root = report.root && typeof report.root === 'object' ? report.root : {}
  const task = report.task && typeof report.task === 'object' ? report.task : {}
  const finish = report.finish && typeof report.finish === 'object' ? report.finish : {}
  const agent = report.agent && typeof report.agent === 'object' ? report.agent : {}
  const steps = ensureArray(report.steps)
  const artifactPaths = report.artifactPaths && typeof report.artifactPaths === 'object'
    ? report.artifactPaths
    : {}

  const lines = [
    '# Rollout Log',
    '',
    `- generated_at: ${String(report.generatedAt || new Date().toISOString())}`,
    `- run_id: ${String(report.runId || '')}`,
    `- run_namespace: ${String(report.runNamespace || '')}`,
    `- app_id: ${String(report.appId || '')}`,
    `- round: ${String(report.round || '')}`,
    `- base_url: ${String(report.baseURL || '')}`,
    `- reward_source: ${String(report.rewardSource || 'app_bridge')}`,
    `- agent_adapter: ${String(agent.adapter || agent.kind || '')}`,
    `- agent_model: ${String(agent.model || '')}`,
    `- final_reward_total: ${formatNumber(finish.rewardTotal)}`,
    `- final_step_count: ${num(finish.stepCount)}`,
    `- stop_reason: ${String(finish.stopReason || report.stopReason || '')}`,
    '',
    '## Task',
    `- template_id: ${code(task.templateId || 'N/A')}`,
    `- instruction: ${shortText(task.instruction || 'N/A', 260)}`,
    `- goals: ${ensureArray(task.goals).map(item => code(item)).join(', ') || 'none'}`,
    `- difficulty: ${code(task.difficulty || task.templateMeta?.difficulty || 'n/a')}`,
    `- estimated_steps: ${code(task.estimatedSteps || task.templateMeta?.estimatedSteps || 'n/a')}`,
    `- feasible_flow_count: ${ensureArray(task.feasibleFlow || task.templateMeta?.feasibleFlow).length}`,
    `- judge_enabled: ${formatBool(!!(task.judge || task.templateMeta?.judge))}`,
    '',
    '## Root',
  ]

  if (root.framePath) {
    lines.push(`![root](${root.framePath})`)
    lines.push('')
  }

  lines.push(`- route: ${code(root.route || 'N/A')}`)
  lines.push(`- health_ok: ${formatBool(root.healthOk)}`)
  lines.push(`- capture_restore_hash_ok: ${formatBool(root.captureRestoreHashOk)}`)
  if (root.viewport) {
    lines.push(`- viewport: ${code(safeJson(root.viewport, {}))}`)
  }
  if (root.scroll) {
    lines.push(`- scroll: ${code(safeJson(root.scroll, {}))}`)
  }
  lines.push('')

  pushJsonBlock(lines, 'Root App State Summary', root.appStateSummary)
  pushJsonBlock(lines, 'Root Task Snapshot', root.task)

  if (!steps.length) {
    lines.push('## Steps')
    lines.push('')
    lines.push('- no_step_records')
    lines.push('')
  } else {
    for (let i = 0; i < steps.length; i += 1) {
      lines.push(...buildStepSection(steps[i], i))
    }
  }

  const finishErrors = normalizeErrors({
    execError: '',
    appErrors: finish.errorDelta,
    browserEvents: finish.browserEvents,
  })

  lines.push('## Finish')
  lines.push('')

  if (finish.framePath) {
    lines.push(`![finish](${finish.framePath})`)
    lines.push('')
  }

  lines.push(`- final_route: ${code(finish.route || 'N/A')}`)
  lines.push(`- reward_total: ${formatNumber(finish.rewardTotal)}`)
  lines.push(`- step_count: ${num(finish.stepCount)}`)
  lines.push(`- event_count: ${ensureArray(finish.eventDelta).length}`)
  lines.push(`- app_events: ${formatEventNames(finish.eventDelta)}`)
  lines.push(`- finish_error_count: ${finishErrors.length}`)
  if (finish.finishAction) {
    lines.push(`- finish_action: ${code(safeJson(finish.finishAction, {}))}`)
  }
  if (finish.judge) {
    lines.push(`- judge_passed: ${formatBool(finish.judge.passed)}`)
    lines.push(`- judge_score: ${formatNumber(finish.judge.score)}`)
    lines.push(`- judge_reward_delta: ${formatNumber(finish.judge.reward_delta)}`)
  }
  lines.push('')

  pushJsonBlock(lines, 'Finish Task Snapshot', finish.task)
  pushJsonBlock(lines, 'Finish App State Summary', finish.appStateSummary)
  pushJsonBlock(lines, 'Judge Result', finish.judge)

  if (finishErrors.length) {
    lines.push('### Finish Errors')
    lines.push('')
    for (const item of finishErrors) {
      lines.push(`- ${item}`)
    }
    lines.push('')
  }

  lines.push('## Artifacts')
  lines.push('')
  for (const [key, value] of Object.entries(artifactPaths)) {
    if (!value) continue
    lines.push(`- ${key}: ${value}`)
  }

  return `${lines.join('\n')}\n`
}

function toRelativeFileLink(baseDir = '', targetPath = '') {
  const value = String(targetPath || '').trim()
  if (!value) return ''
  if (!path.isAbsolute(value)) return value.split(path.sep).join('/')
  return path.relative(baseDir, value).split(path.sep).join('/')
}

function relativizeObjectPaths(baseDir, value) {
  if (Array.isArray(value)) {
    return value.map(item => relativizeObjectPaths(baseDir, item))
  }
  if (!isPlainObject(value)) {
    return value
  }

  const out = {}
  for (const [key, nested] of Object.entries(value)) {
    if (typeof nested === 'string' && key.toLowerCase().endsWith('path')) {
      out[key] = toRelativeFileLink(baseDir, nested)
      continue
    }
    out[key] = relativizeObjectPaths(baseDir, nested)
  }
  return out
}

export async function writeRolloutMarkdownReport({ filePath, report }) {
  const baseDir = path.dirname(filePath)
  const nextReport = {
    ...report,
    root: report?.root && typeof report.root === 'object'
      ? relativizeObjectPaths(baseDir, {
        ...report.root,
        framePath: toRelativeFileLink(baseDir, report.root.framePath),
      })
      : report?.root,
    steps: ensureArray(report?.steps).map(step => relativizeObjectPaths(baseDir, {
      ...step,
      framePath: toRelativeFileLink(baseDir, step?.framePath),
      observationFramePath: toRelativeFileLink(baseDir, step?.observationFramePath),
    })),
    finish: report?.finish && typeof report.finish === 'object'
      ? relativizeObjectPaths(baseDir, {
        ...report.finish,
        framePath: toRelativeFileLink(baseDir, report.finish.framePath),
      })
      : report?.finish,
    artifactPaths: Object.fromEntries(
      Object.entries(report?.artifactPaths && typeof report.artifactPaths === 'object' ? report.artifactPaths : {})
        .map(([key, value]) => [key, toRelativeFileLink(baseDir, value)]),
    ),
  }
  const markdown = createRolloutMarkdownReport(nextReport)
  await fs.writeFile(filePath, markdown, 'utf8')
  return filePath
}
