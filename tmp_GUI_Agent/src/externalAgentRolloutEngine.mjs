import crypto from 'node:crypto'
import fs from 'node:fs/promises'
import path from 'node:path'
import { PlaywrightHarness } from './playwrightHarness.mjs'
import { JsonlLogger } from './logger.mjs'
import { writeRolloutMarkdownReport } from './rolloutMarkdownReport.mjs'
import { createAgentAdapter } from './agentAdapters/index.mjs'
import { createStrongModelJudgeClient } from './judge/index.mjs'

function sha256(value) {
  return crypto.createHash('sha256').update(String(value || '')).digest('hex')
}

function num(value, fallback = 0) {
  const n = Number(value)
  return Number.isFinite(n) ? n : fallback
}

function ensureArray(value) {
  return Array.isArray(value) ? value : []
}

function nowIso() {
  return new Date().toISOString()
}

function runIdNow() {
  const now = new Date()
  const pad = n => String(n).padStart(2, '0')
  return `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`
}

function sanitizeAppId(appId = '') {
  return String(appId || '')
    .trim()
    .replace(/[^a-z0-9-]/gi, '-')
    .replace(/^-+|-+$/g, '') || 'unknown-app'
}

function sanitizePathSegment(value = '') {
  return String(value || '')
    .trim()
    .replace(/[^a-z0-9._-]/gi, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '') || 'unknown'
}

function relativeFrom(baseDir, targetPath) {
  return path.relative(baseDir, targetPath).split(path.sep).join('/')
}

async function ensureDir(dir) {
  await fs.mkdir(dir, { recursive: true })
}

function clone(value) {
  try {
    return JSON.parse(JSON.stringify(value ?? null))
  } catch {
    return null
  }
}

function compactEvents(events) {
  return ensureArray(events).map(item => ({
    name: String(item?.name || ''),
    ts: item?.ts ?? null,
  }))
}

function compactAppFeedback(feedback = {}) {
  return {
    ok: feedback?.ok !== false,
    error: String(feedback?.error || ''),
    stepIndex: Number(num(feedback?.stepIndex, 0)),
    rewardDelta: Number(num(feedback?.rewardDelta, 0)),
    rewardTotal: Number(num(feedback?.rewardTotal, 0)),
    completedStageCount: Number(num(feedback?.completedStageCount ?? feedback?.task?.completedStageCount, 0)),
    totalStageCount: Number(num(feedback?.totalStageCount ?? feedback?.task?.totalStageCount, 0)),
  }
}

function applyTaskOverride(task = {}, taskOverride = null) {
  if (!taskOverride || typeof taskOverride !== 'object') {
    return task
  }
  const cloned = clone(task) || {}
  if (taskOverride.templateId !== undefined) {
    cloned.templateId = String(taskOverride.templateId || '')
  }
  if (taskOverride.instruction !== undefined) {
    cloned.instruction = String(taskOverride.instruction || '')
  }
  if (taskOverride.goals !== undefined) {
    cloned.goals = clone(taskOverride.goals) || []
  }
  if (!cloned.templateMeta) {
    cloned.templateMeta = {}
  }
  if (taskOverride.templateMeta) {
    const ov = taskOverride.templateMeta
    if (ov.judge !== undefined) {
      cloned.templateMeta.judge = clone(ov.judge) || null
      cloned.judge = clone(ov.judge) || null
    }
    if (ov.stages !== undefined) {
      cloned.templateMeta.stages = clone(ov.stages) || []
      cloned.stages = clone(ov.stages) || []
    }
    if (ov.feasibleFlow !== undefined) {
      cloned.templateMeta.feasibleFlow = clone(ov.feasibleFlow) || []
      cloned.feasibleFlow = clone(ov.feasibleFlow) || []
    }
    if (ov.difficulty !== undefined) {
      cloned.templateMeta.difficulty = String(ov.difficulty || '')
      cloned.difficulty = String(ov.difficulty || '')
    }
    if (ov.estimatedSteps !== undefined) {
      cloned.templateMeta.estimatedSteps = String(ov.estimatedSteps || '')
      cloned.estimatedSteps = String(ov.estimatedSteps || '')
    }
  }
  return cloned
}

function buildAppStateSummary(state = {}, engineOverrides = {}) {
  const rl = state?.rl && typeof state.rl === 'object' ? state.rl : {}
  const stageProgress = ensureArray(state?.stageProgress)
  const totalStageCount = engineOverrides.totalStageCount || Number(stageProgress.length) || engineOverrides.totalStageCount || 0
  const completedStageCount = engineOverrides.completedStageCount !== undefined ? engineOverrides.completedStageCount : Number(num(rl?.completedStageCount, stageProgress.filter(item => item?.completed).length))
  return {
    route: String(state?.route || ''),
    reward: Number(num(state?.reward ?? rl?.reward, 0).toFixed(6)),
    stepCount: Number(num(rl?.steps, 0)),
    done: !!rl?.done,
    terminated: !!rl?.terminated,
    truncated: !!rl?.truncated,
    eventCount: Number(num(rl?.eventCount, ensureArray(state?.eventLog).length)),
    rewardBreakdownCount: Number(num(rl?.rewardBreakdownCount, ensureArray(state?.rewardBreakdown).length)),
    completedStageCount,
    satisfiedStageCount: Number(stageProgress.filter(item => item?.satisfied).length),
    totalStageCount,
    piniaStateBytes: Number(num(state?.piniaStateBytes, 0)),
    localStorageBytes: Number(num(state?.localStorageBytes, 0)),
    checkedInputCount: Number(num(state?.checkedInputCount, 0)),
    visibleButtonCount: Number(num(state?.visibleButtonCount, 0)),
    stateDigest: String(state?.stateDigest || ''),
    dataDigest: String(state?.dataDigest || ''),
    uiDigest: String(state?.uiDigest || ''),
    templateMeta: clone(state?.templateMeta || {}) || {},
  }
}

function buildTaskSummary(task = {}) {
  return {
    templateId: String(task?.templateId || ''),
    instruction: String(task?.instruction || ''),
    goals: clone(task?.goals || []) || [],
  }
}

function toProtocolExecutionAction(action = {}) {
  return {
    ...action,
    kind: String(action?.type || action?.kind || '').trim().toLowerCase(),
  }
}

function selectorFromExecMeta(execMeta = {}) {
  const testId = String(execMeta?.resolvedElement?.testId || '').trim()
  if (testId) {
    return `[data-testid="${testId.replace(/"/g, '\\"')}"]`
  }
  return ''
}

export function isAlternatingNoProgressLoop(steps, { windowSize = 6, tolerance = 25 } = {}) {
  const recent = ensureArray(steps).slice(-windowSize)
  if (recent.length < windowSize) return false
  if (recent.some(step => step?.progressEffect || num(step?.rewardDelta, 0) > 0)) return false

  const points = []
  for (const step of recent) {
    const action = step?.action || {}
    const type = String(action?.type || action?.kind || '').trim().toLowerCase()
    const x = Number(action?.x)
    const y = Number(action?.y)
    if (!['click', 'input'].includes(type) || !Number.isFinite(x) || !Number.isFinite(y)) {
      return false
    }
    points.push({ type, x, y })
  }

  const samePoint = (left, right) => (
    left.type === right.type
    && Math.abs(left.x - right.x) <= tolerance
    && Math.abs(left.y - right.y) <= tolerance
  )
  if (samePoint(points[0], points[1])) return false
  return points.slice(2).every((point, index) => samePoint(point, points[index]))
}

function buildRecentStepForObservation(step = {}) {
  const stepIndex = Number(num(step?.stepIndex ?? step?.stepNumber, 0))
  return {
    step: stepIndex,
    stepNumber: Number(num(step?.stepNumber, stepIndex)),
    action: clone(step?.action || step?.rawAction || {}) || {},
    reasoning: String(step?.reasoning || ''),
    executeOk: !!step?.executeOk,
    execError: String(step?.execError || ''),
    beforeRoute: String(step?.beforeRoute || ''),
    afterRoute: String(step?.afterRoute || ''),
    beforeScroll: clone(step?.beforeScroll || {}) || {},
    afterScroll: clone(step?.afterScroll || {}) || {},
    stateChanged: !!step?.stateChanged,
    semanticChanged: !!step?.semanticChanged,
    rewardDelta: Number(num(step?.rewardDelta, 0)),
    rewardTotal: Number(num(step?.rewardTotal, 0)),
    postcheckPass: !!step?.postcheckPass,
    postcheckDetail: String(step?.postcheckDetail || ''),
    selector: String(step?.selector || ''),
  }
}

function deriveResultStatus({ success, techFailure, stopReason, rewardTotal, completedStageCount }) {
  if (techFailure) {
    return {
      status: 'technical_failure',
      failureType: 'technical_failure',
    }
  }
  if (success) {
    if (rewardTotal === 0 && completedStageCount === 0) {
      return {
        status: 'failed',
        failureType: 'finalCheck_passed_zero_reward',
      }
    }
    return {
      status: 'ok',
      failureType: '',
    }
  }
  if (String(stopReason || '').includes('finalCheck_failed') || String(stopReason || '').includes('finalCheck_missing')) {
    return {
      status: 'failed',
      failureType: 'finalCheck_failed',
    }
  }
  return {
    status: 'failed',
    failureType: String(stopReason || 'finalCheck_failed'),
  }
}

function isModelProtocolFailure(errorMessage = '') {
  const text = String(errorMessage || '').toLowerCase()
  return [
    'next_action_failed:invalid_',
    'model_protocol_failure:',
    'invalid_action_envelope',
    'invalid_action:',
    'invalid_click_action',
    'invalid_input_action',
    'invalid_drag_action',
    'invalid_scroll_action',
    'invalid_press_action',
    'invalid_wait_action',
    'invalid_finish_action',
    'missing_xy',
    'invalid_qwen_json',
    'invalid_openai_compatible_json',
    'json_parse_exhausted',
  ].some(code => text.includes(code))
}

export class ExternalAgentRolloutEngine {
  constructor({
    baseURL,
    appId,
    templateId = '',
    maxSteps = 12,
    maxDurationMs = Number(process.env.GUI_AGENT_MAX_DURATION_MS || 360_000),
    outputRoot,
    runNamespace = '',
    headless = true,
    slowMo = 0,
    viewport = { width: 1480, height: 940 },
    agentAdapter = process.env.GUI_AGENT_ADAPTER || 'builtin:qwen',
    agentAdapterOptions = {},
    judgeOptions = {},
    seed = '',
    taskOverride = null,
    stuckThreshold = 10,
    configDir = '',
  }) {
    this.baseURL = baseURL
    this.configDir = String(configDir || '')
    this.appId = sanitizeAppId(appId)
    this.templateId = String(templateId || '').trim()
    this.maxSteps = Math.max(1, Number(maxSteps) || 12)
    this.maxDurationMs = Math.max(60_000, Number(maxDurationMs) || 360_000)
    this.stuckThreshold = Math.max(1, Number(stuckThreshold) || 10)
    this.outputRoot = outputRoot
    this.runNamespace = runNamespace ? String(runNamespace) : runIdNow()
    this.headless = headless
    this.slowMo = slowMo
    this.viewport = viewport
    this.seed = seed
    this.agentAdapterKind = String(agentAdapter || 'builtin:qwen').trim().toLowerCase()
    this.agentAdapterOptions = agentAdapterOptions && typeof agentAdapterOptions === 'object'
      ? agentAdapterOptions
      : {}
    this.judgeOptions = judgeOptions && typeof judgeOptions === 'object'
      ? judgeOptions
      : {}
    this.taskOverride = taskOverride && typeof taskOverride === 'object' ? taskOverride : null
    this.startRoute = ''

    this.runId = `${runIdNow()}-${this.appId}-${sanitizePathSegment(this.agentAdapterKind)}`
    this.runDir = path.join(this.outputRoot, this.runNamespace, sanitizePathSegment(this.agentAdapterKind), this.appId, this.runId)
    this.paths = {
      screenshots: path.join(this.runDir, 'screenshots'),
      logs: path.join(this.runDir, 'logs'),
      events: path.join(this.runDir, 'events.jsonl'),
      rolloutLog: path.join(this.runDir, 'rollout-log.jsonl'),
      reportMd: path.join(this.runDir, 'rollout-report.md'),
      reportJson: path.join(this.runDir, 'report.json'),
      resultJson: path.join(this.runDir, 'result.json'),
      summaryJson: path.join(this.runDir, 'summary.json'),
      summaryMd: path.join(this.runDir, 'summary.md'),
      judgeResult: path.join(this.runDir, 'judge-result.json'),
    }

    this.harness = new PlaywrightHarness({
      baseURL: this.baseURL,
      headless: this.headless,
      slowMo: this.slowMo,
      viewport: this.viewport,
      seed: this.seed,
    })
    this.logger = new JsonlLogger([this.paths.events])
    this.adapter = createAgentAdapter({
      kind: this.agentAdapterKind,
      logger: this.logger,
      ...this.agentAdapterOptions,
      seed: this.seed,
    })

    this.root = null
    this.steps = []
    this.finishAction = null
    this.finishFeedback = null
    this.finishState = null
    this.judgeResult = null
    this.judgeRewardFeedback = null
    this.stopReason = ''
    this.rolloutStarted = false
    this.runStart = null
    this.techFailure = false
    this.runError = ''
    this.finalCheckEvaluation = null
    this.postFinishFinalCheckEvaluation = null
    this.finalCheckSuccess = null
    // Track stage counts from stepResults (bridge may return empty state)
    this.knownTotalStageCount = 0
    this.knownCompletedStageCount = 0
    this.knownRewardTotal = 0
  }

  get agentInfo() {
    return {
      adapter: this.agentAdapterKind,
      kind: this.agentAdapterKind,
      model: String(this.adapter?.model || ''),
      endpoint: String(this.adapter?.endpoint || this.adapter?.baseUrl || ''),
    }
  }

  async resolveStartRoute() {
    const overrideRoute = String(this.taskOverride?.startRoute || this.taskOverride?.entryRoute || '').trim()
    if (overrideRoute.startsWith('/')) return overrideRoute

    if (!this.configDir) return ''
    try {
      const configFile = path.join(this.configDir, `${this.appId}.json`)
      const configContent = await fs.readFile(configFile, 'utf-8')
      const config = JSON.parse(configContent)
      const template = config?.task?.templates?.find(t => t.id === this.templateId) || null
      const templateRoute = String(template?.startRoute || template?.entryRoute || template?.route || '').trim()
      if (templateRoute.startsWith('/')) return templateRoute
      const configRoute = String(config?.entryRoute || '').trim()
      if (configRoute.startsWith('/')) return configRoute
    } catch {
      // Missing or malformed config should not block legacy app navigation.
    }
    return ''
  }

  async prepare() {
    await ensureDir(this.runDir)
    await ensureDir(this.paths.screenshots)
    await ensureDir(this.paths.logs)
    await this.logger.init()

    await this.harness.init()
    this.startRoute = await this.resolveStartRoute()
    await this.harness.gotoApp(this.appId, this.startRoute)
    this.runStart = await this.harness.startRollout({
      app: this.appId,
      templateId: this.templateId || undefined,
      seed: this.seed,
      metadata: {
        runId: this.runId,
        runNamespace: this.runNamespace,
        protocol: 'external_gui_agent_v1',
        agentAdapter: this.agentAdapterKind,
        maxSteps: this.maxSteps,
        seed: this.seed,
      },
    })
    if (!this.runStart?.ok) {
      throw new Error(`start_rollout_failed:${this.runStart?.error || 'unknown'}`)
    }
    this.rolloutStarted = true

    // Initialize known total stage count from template
    const taskSnapshot = this.runStart?.task || {}
    const templateMeta = taskSnapshot?.templateMeta || this.runStart?.rolloutStart?.task?.templateMeta || {}
    const stages = templateMeta?.stages || []
    if (stages.length > 0) {
      this.knownTotalStageCount = stages.length
    } else {
      // Fallback: try to read from config file
      try {
        const configFile = join(this.configDir, `${this.appId}.json`)
        const configContent = await fs.readFile(configFile, 'utf-8')
        const config = JSON.parse(configContent)
        const template = config?.task?.templates?.find(t => t.id === this.templateId)
        if (template?.stages?.length > 0) {
          this.knownTotalStageCount = template.stages.length
        }
      } catch {
        // Config not found or parse error - stage count unknown
      }
    }

    const rootPath = path.join(this.paths.screenshots, 'root.png')
    await this.harness.screenshotBase64(rootPath, {
      stableSamples: 2,
      minStableMs: 300,
    })
    const visualReadiness = clone(this.harness.lastVisualReadiness || {}) || {}

    await this.logger.log('run_start', {
      runId: this.runId,
      runNamespace: this.runNamespace,
      appId: this.appId,
      templateId: this.templateId,
      baseURL: this.baseURL,
      startRoute: this.startRoute,
      agent: this.agentInfo,
      maxSteps: this.maxSteps,
      rewardSource: 'app_bridge',
      experimentProtocol: {
        id: process.env.GUI_AGENT_PROTOCOL_ID || '',
        hash: process.env.GUI_AGENT_PROTOCOL_HASH || '',
        observationMode: process.env.GUI_AGENT_STATELESS_POLICY === '1'
          ? 'stateless_previous_and_current_observation'
          : 'conversation_history',
        policyVersion: process.env.GUI_AGENT_POLICY_VERSION || 'unversioned-policy',
      },
      rolloutStart: this.runStart,
      visualReadiness,
      browserEvents: this.harness.drainBrowserEvents(),
    })

    const [health, route, viewport, scroll, state] = await Promise.all([
      this.harness.health(),
      this.harness.getRoute(),
      this.harness.getViewport(),
      this.harness.getScrollPosition(),
      this.harness.collectState(),
    ])
    if (!health?.ok) {
      throw new Error(`bridge_health_failed:${health?.error || 'not_ready'}`)
    }

    this.root = {
      framePath: rootPath,
      route,
      viewport,
      scroll,
      healthOk: !!health?.ok,
      captureRestoreHashOk: true,
      visualReadiness,
      appStateSummary: buildAppStateSummary(state),
      task: applyTaskOverride(buildTaskSummary(this.runStart?.task || {}), this.taskOverride),
    }

    await this.logger.log('root_observation', {
      runId: this.runId,
      route,
      framePath: rootPath,
      viewport,
      scroll,
      health,
      visualReadiness,
      task: this.root.task,
      appStateSummary: this.root.appStateSummary,
    })
  }

  async buildObservation(stepNumber) {
    const screenshotPath = path.join(
      this.paths.screenshots,
      `observation-step-${String(stepNumber).padStart(4, '0')}.png`,
    )
    const screenshotBase64 = await this.harness.screenshotBase64(screenshotPath)
    const [viewport, scroll, rawState, rawTaskFeedback] = await Promise.all([
      this.harness.getViewport(),
      this.harness.getScrollPosition(),
      this.harness.collectState(),
      this.harness.getTaskState(),
    ])
    if (!screenshotBase64) {
      throw new Error('observation_screenshot_empty')
    }
    const rawTask = rawTaskFeedback?.task || this.runStart?.task || {}
    const task = applyTaskOverride(buildTaskSummary(rawTask), this.taskOverride)
    const appStateSummary = buildAppStateSummary(rawState, {
      completedStageCount: this.knownCompletedStageCount,
      totalStageCount: this.knownTotalStageCount,
    })
    const actionHistory = this.steps.map(step => buildRecentStepForObservation(step))

    const observation = {
      run_id: this.runId,
      app_id: this.appId,
      task,
      viewport,
      scroll,
      screenshot_path: screenshotPath,
      screenshot_base64: screenshotBase64,
      screenshot_ref: {
        path: screenshotPath,
        width: viewport.width,
        height: viewport.height,
      },
      recent_steps: actionHistory,
      action_history: actionHistory,
      history_step_count: actionHistory.length,
      appStateSummary: {
        completedStageCount: appStateSummary.completedStageCount,
        totalStageCount: appStateSummary.totalStageCount,
        route: appStateSummary.route,
      },
    }

    return {
      observation,
      screenshotPath,
      scroll,
      viewport,
    }
  }

  async runSingleStep(stepNumber, signal) {
    const observed = await this.buildObservation(stepNumber)

    await this.logger.log('agent_observation', {
      step: stepNumber,
      screenshotPath: observed.screenshotPath,
      viewport: observed.viewport,
      scroll: observed.scroll,
      task: observed.observation?.task,
      recent_steps: observed.observation?.recent_steps,
      screenshot_base64_length: observed.observation?.screenshot_base64?.length || 0,
    })

    const adapterResult = await this.adapter.nextAction({
      observation: observed.observation,
      signal,
    })

    const action = clone(adapterResult?.action || {}) || {}
    const reasoning = String(adapterResult?.reasoning || '')
    const warnings = clone(adapterResult?.warnings || []) || []
    const rawText = String(adapterResult?.raw_text || '')

    await this.logger.log('agent_action', {
      step: stepNumber,
      adapter: this.agentInfo,
      action,
      reasoning,
      warnings,
      raw_text: rawText,
      raw_text_length: rawText.length,
    })

    if (String(action?.type || '') === 'finish') {
      this.finishAction = clone(action) || {}
      this.stopReason = `agent_finish:${String(action?.status || 'success')}`
      return {
        stepNumber,
        observationFramePath: observed.screenshotPath,
        rawAction: clone(action) || {},
        action: clone(action) || {},
        reasoning,
        warnings,
        terminal: true,
      }
    }

    const actionResult = await this.harness.runProtocolAction(
      toProtocolExecutionAction(action),
    )

    const bridgeAction = {
      actionId: `protocol:${String(action?.type || 'unknown')}:${stepNumber}`,
      actionLabel: String(action?.type || 'unknown'),
      kind: String(action?.type || 'unknown'),
      selector: selectorFromExecMeta(actionResult?.execMeta),
      x: action?.x,
      y: action?.y,
      text: action?.text,
      deltaX: action?.deltaX,
      deltaY: action?.deltaY,
      key: action?.key,
      rawAction: clone(action) || {},
      reasoning,
      warnings,
      adapter: this.agentInfo.adapter,
      agentModel: this.agentInfo.model,
      beforeRoute: actionResult.beforeRoute,
      afterRoute: actionResult.afterRoute,
      executeOk: actionResult.executeOk,
      execError: actionResult.execError,
      execMeta: clone(actionResult.execMeta || {}) || {},
      postcheck: clone(actionResult.postcheck || {}) || {},
      stateChanged: !!actionResult.stateChanged,
      semanticChanged: !!actionResult.semanticChanged,
    }

    const appFeedback = await this.harness.recordAction(bridgeAction)
    if (!appFeedback?.ok) {
      throw new Error(`record_action_failed:${appFeedback?.error || 'unknown'}`)
    }

    // Update known stage counts from app feedback
    if (appFeedback.completedStageCount !== undefined) {
      this.knownCompletedStageCount = Math.max(this.knownCompletedStageCount, appFeedback.completedStageCount)
    }
    if (appFeedback.totalStageCount !== undefined && appFeedback.totalStageCount > 0) {
      this.knownTotalStageCount = Math.max(this.knownTotalStageCount, appFeedback.totalStageCount)
    }
    // Track the actual reward total (not just the max) so negative rewards
    // (invalid_action_penalty, loop_penalty, timeout_penalty) are reflected
    // in fallback calculations during finalizeRun().
    if (typeof appFeedback.rewardTotal === 'number') {
      this.knownRewardTotal = appFeedback.rewardTotal
    }
    const taskSnapshot = appFeedback.task || {}
    if (taskSnapshot.completedStageCount !== undefined) {
      this.knownCompletedStageCount = Math.max(this.knownCompletedStageCount, taskSnapshot.completedStageCount)
    }
    if (typeof taskSnapshot.rewardTotal === 'number') {
      this.knownRewardTotal = taskSnapshot.rewardTotal
    }

    const eventDelta = compactEvents(appFeedback.eventDelta)
    const semanticEventDelta = eventDelta.filter(event =>
      String(event?.name || '').startsWith('apps:'),
    )
    const canonicalRewardDelta = clone(appFeedback.rewardBreakdownDelta || []) || []
    const progressRewardDelta = canonicalRewardDelta.filter(item =>
      num(item?.delta, 0) > 0
      && !['terminal', 'judge', 'penalty'].includes(String(item?.source || '')),
    )
    const semanticEffect = !!actionResult.executeOk && semanticEventDelta.length > 0
    const progressEffect = !!actionResult.executeOk && progressRewardDelta.length > 0

    const stepFramePath = path.join(
      this.paths.screenshots,
      `step-${String(stepNumber).padStart(4, '0')}.png`,
    )
    await this.harness.captureAnnotatedFrame({
      outPath: stepFramePath,
      step: appFeedback.stepIndex ?? stepNumber,
      nodeId: `s${String(stepNumber).padStart(4, '0')}`,
      actionId: String(action?.type || 'unknown'),
      route: actionResult.afterRoute,
      rewardDelta: appFeedback.rewardDelta ?? 0,
    })

    const stepRecord = {
      stepNumber,
      stepIndex: Number(num(appFeedback.stepIndex, stepNumber)),
      observationFramePath: observed.screenshotPath,
      framePath: stepFramePath,
      adapter: this.agentInfo.adapter,
      agentModel: this.agentInfo.model,
      rawAction: clone(action) || {},
      action: clone(action) || {},
      reasoning,
      warnings,
      selector: bridgeAction.selector,
      beforeRoute: actionResult.beforeRoute,
      afterRoute: actionResult.afterRoute,
      beforeScroll: clone(actionResult.beforeScroll || observed.scroll) || {},
      afterScroll: clone(actionResult.afterScroll || {}) || {},
      executeOk: !!actionResult.executeOk,
      execError: String(actionResult.execError || ''),
      execMeta: clone(actionResult.execMeta || {}) || {},
      postcheckPass: !!actionResult?.postcheck?.pass,
      postcheckDetail: String(actionResult?.postcheck?.detail || ''),
      stateChanged: !!actionResult.stateChanged,
      observableChanged: !!actionResult.semanticChanged,
      semanticChanged: semanticEffect,
      semanticEffect,
      progressEffect,
      semanticEventDelta,
      rewardDelta: Number(num(appFeedback.rewardDelta, 0).toFixed(6)),
      rewardTotal: Number(num(appFeedback.rewardTotal, 0).toFixed(6)),
      rewardBreakdownDelta: canonicalRewardDelta,
      stageDelta: clone(appFeedback.stageDelta || []) || [],
      stageProgress: clone(appFeedback.stageProgress || appFeedback?.task?.stageProgress || []) || [],
      eventDelta,
      errorDelta: clone(appFeedback.errorDelta || []) || [],
      browserEvents: this.harness.drainBrowserEvents(),
      beforeStateSummary: observed.appStateSummary,
      afterStateSummary: buildAppStateSummary(actionResult.afterState || {}),
      task: buildTaskSummary(appFeedback.task || {}),
      appFeedback: compactAppFeedback(appFeedback),
    }

    this.steps.push(stepRecord)

    await this.logger.log('step_result', {
      step: stepNumber,
      frameRef: stepFramePath,
      observationRef: observed.screenshotPath,
      actionType: action?.type,
      actionCoords: action?.x != null ? { x: action.x, y: action.y } : null,
      reasoning,
      executeOk: stepRecord.executeOk,
      postcheckPass: stepRecord.postcheckPass,
      rewardDelta: stepRecord.rewardDelta,
      rewardTotal: stepRecord.rewardTotal,
      rewardBreakdownDelta: stepRecord.rewardBreakdownDelta,
      beforeRoute: stepRecord.beforeRoute,
      afterRoute: stepRecord.afterRoute,
      stateChanged: stepRecord.stateChanged,
      observableChanged: stepRecord.observableChanged,
      semanticEffect: stepRecord.semanticEffect,
      progressEffect: stepRecord.progressEffect,
      stageProgress: stepRecord.stageProgress,
      completedStages: (stepRecord.stageProgress || []).map(s => s.id),
    })

    return stepRecord
  }

  async maybeJudge(finalScreenshotPath, finalState) {
    const baseTask = buildTaskSummary(this.runStart?.task || {})
    const task = applyTaskOverride(baseTask, this.taskOverride)
    const judgeConfig = task?.judge && typeof task.judge === 'object' ? task.judge : null
    if (!judgeConfig || String(judgeConfig?.trigger || 'finish') !== 'finish') {
      return null
    }

    const judgeClient = createStrongModelJudgeClient({
      ...this.judgeOptions,
      logger: this.logger,
    })
    const judgeResult = await judgeClient.judgeRollout({
      rolloutEvidence: {
        final_screenshot: { path: finalScreenshotPath },
        root_screenshot: { path: this.root?.framePath || '' },
        recent_steps: this.steps.map(step => ({
          step: step.stepIndex,
          action: step.action,
          route: step.afterRoute,
          reward_delta: step.rewardDelta,
          reward_total: step.rewardTotal,
        })),
        collect_app_state: finalState,
        task_instruction: task.instruction,
      },
      judgeConfig: {
        ...judgeConfig,
        task_instruction: task.instruction,
      },
    })

    this.judgeResult = judgeResult
    await fs.writeFile(this.paths.judgeResult, `${JSON.stringify(judgeResult, null, 2)}\n`, 'utf8')
    await this.logger.log('judge_result', {
      trigger: 'finish',
      judge: judgeResult,
    })

    if (num(judgeResult?.reward_delta, 0) !== 0) {
      this.judgeRewardFeedback = await this.harness.injectReward({
        delta: judgeResult?.reward_delta,
        rule: 'judge:finish',
        source: 'judge',
        reason: String(judgeResult?.reason || ''),
        meta: {
          provider: judgeResult?.provider || '',
          model: judgeResult?.model || '',
          score: judgeResult?.score ?? 0,
          passed: !!judgeResult?.passed,
        },
      })

      await this.logger.log('judge_reward_applied', {
        judgeRewardFeedback: this.judgeRewardFeedback,
      })
    }

    return judgeResult
  }

  async finalizeRun() {
    const finalPreFinishPath = path.join(this.paths.screenshots, 'final-pre-finish.png')
    await this.harness.screenshotToFile(finalPreFinishPath, { fullPage: true })
    const finalStateBeforeFinish = await this.harness.collectState()

    await this.maybeJudge(finalPreFinishPath, finalStateBeforeFinish)

    // Evaluate finalCheck before finish using the same shared implementation as
    // the browser bridge. Evaluator errors are infrastructure failures.
    this.finalCheckEvaluation = await this.evaluateFinalCheck()
    this.finalCheckSuccess = this.finalCheckEvaluation.ok
      ? this.finalCheckEvaluation.passed
      : null
    if (!this.finalCheckEvaluation.ok) {
      this.techFailure = true
      this.runError = this.runError
        || `final_check_evaluator_error:${this.finalCheckEvaluation.errorCode || 'unknown'}`
    }

    this.finishFeedback = await this.harness.finishRollout({
      stopReason: this.stopReason || 'completed',
      finishAction: clone(this.finishAction || {}) || {},
      agent: this.agentInfo,
      judge: clone(this.judgeResult || null),
      maxSteps: this.maxSteps,
      stepCount: this.steps.length,
      seed: this.seed,
      finalCheckSuccess: this.finalCheckSuccess,
      finalCheckEvaluation: clone(this.finalCheckEvaluation),
    }).catch(error => ({
      ok: false,
      error: `finish_rollout_failed:${String(error?.message || error || 'unknown')}`,
    }))

    if (!this.finishFeedback?.ok) {
      this.techFailure = true
      this.runError = this.runError
        || String(this.finishFeedback?.error || 'finish_rollout_failed')
    }

    if (!this.finishFeedback?.ok) {
      throw new Error(this.runError || 'finish_rollout_failed')
    }

    this.finishState = await this.harness.collectState()
    const finalFramePath = path.join(this.paths.screenshots, 'final.png')
    await this.harness.screenshotToFile(finalFramePath, { fullPage: true })

    await this.logger.log('finish_result', {
      stopReason: this.stopReason || '',
      finishAction: this.finishAction,
      finishFeedback: compactAppFeedback(this.finishFeedback),
      browserEvents: this.harness.drainBrowserEvents(),
      judge: this.judgeResult,
      finalScreenshot: finalFramePath,
      finalState: buildAppStateSummary(this.finishState),
    })

    return {
      finalFramePath,
      finalStateBeforeFinish,
    }
  }

  async evaluateFinalCheck() {
    const feedback = await this.harness.evaluateFinalCheck()
    const evaluation = feedback?.evaluation
    if (!evaluation || typeof evaluation !== 'object' || typeof evaluation.ok !== 'boolean') {
      return {
        ok: false,
        passed: false,
        status: 'evaluator_error',
        type: 'unknown',
        condition: null,
        storeKey: '',
        path: '',
        reason: 'The browser bridge returned no structured finalCheck evaluation.',
        errorCode: 'final_check_bridge_response_invalid',
        children: [],
      }
    }
    return clone(evaluation)
  }

  async writeArtifacts() {
    let bridgeRewardTotal = Number(num(
      this.finishFeedback?.rewardTotal
      ?? this.judgeRewardFeedback?.rewardTotal
      ?? this.finishState?.reward
      ?? this.knownRewardTotal
      ?? 0,
      0,
    ).toFixed(6))
    const judgePassed = typeof this.judgeResult?.passed === 'boolean' ? this.judgeResult.passed : null
    const finalStageProgress = ensureArray(
      this.finishFeedback?.task?.stageProgress
      || this.finishState?.stageProgress
      || this.runStart?.task?.stageProgress
      || this.runStart?.task?.templateMeta?.stages,
    )
    const totalStageCount = Math.max(
      Number(finalStageProgress.length),
      this.knownTotalStageCount,
    )
    const completedStageCount = Math.max(
      Number(num(
        this.finishFeedback?.task?.completedStageCount
        ?? this.finishState?.rl?.completedStageCount
        ?? this.finishState?.completedStageCount
        ?? 0,
        0,
      )),
      this.knownCompletedStageCount,
    )
    this.postFinishFinalCheckEvaluation = await this.evaluateFinalCheck()
    const postFinishFinalCheckSuccess = this.postFinishFinalCheckEvaluation.ok
      ? this.postFinishFinalCheckEvaluation.passed
      : null
    if (!this.postFinishFinalCheckEvaluation.ok) {
      this.techFailure = true
      this.runError = this.runError
        || `final_check_evaluator_error:${this.postFinishFinalCheckEvaluation.errorCode || 'unknown'}`
    }

    const finalCheckSuccess = this.finalCheckEvaluation?.ok
      ? this.finalCheckEvaluation.passed
      : null
    const finalCheckDisagreement = finalCheckSuccess != null
      && postFinishFinalCheckSuccess != null
      && finalCheckSuccess !== postFinishFinalCheckSuccess
    if (finalCheckDisagreement) {
      this.techFailure = true
      this.runError = this.runError || 'final_check_evaluator_disagreement'
    }

    const success = finalCheckSuccess === true && !this.techFailure
    let terminalSuppressedByResult = 0
    if (!success) {
      for (const item of ensureArray(this.finishFeedback?.rewardBreakdownDelta)) {
        if (String(item?.rule || '') === 'terminalReward') {
          terminalSuppressedByResult += Math.max(0, num(item?.delta, 0))
        }
      }
      if (terminalSuppressedByResult > 0) {
        bridgeRewardTotal = Math.max(0, Number((bridgeRewardTotal - terminalSuppressedByResult).toFixed(6)))
      }
    }
    const finalReward = Number(bridgeRewardTotal.toFixed(6))
    if (!success && !this.stopReason) {
      this.stopReason = 'finalCheck_failed'
    } else if (
      !success
      && String(this.stopReason || '').startsWith('finalCheck_') === false
      && !['stuck', 'agent_protocol_invalid'].includes(this.stopReason)
    ) {
      this.stopReason = `finalCheck_failed:${this.stopReason || 'unfinished'}`
    }
    // Technical failures are sticky. They are excluded from the benchmark
    // denominator and must never be cleared by a later model-issued finish.
    const derived = deriveResultStatus({
      success,
      techFailure: this.techFailure,
      stopReason: this.stopReason,
      rewardTotal: finalReward,
      completedStageCount,
    })

    // Protocol action type coverage metrics
    const protocolActionTypesCovered = []
    const protocolAccepted = true

    const reportTaskBase = this.finishFeedback?.task || this.runStart?.task || {}
    const reportTask = applyTaskOverride(buildTaskSummary(reportTaskBase), this.taskOverride)

    // Backfill finish reward into the last step so step-level rewardDelta is non-zero
    // This fixes the issue where all stage/terminal rewards are only recorded in finish,
    // causing step-level rewardDelta to be 0 in report.json
    let finishRewardDelta = Number(num(this.finishFeedback?.rewardDelta, 0))
    let finishRewardBreakdownDelta = ensureArray(this.finishFeedback?.rewardBreakdownDelta)
    if (!success && terminalSuppressedByResult > 0) {
      finishRewardDelta = Math.max(0, Number((finishRewardDelta - terminalSuppressedByResult).toFixed(6)))
      finishRewardBreakdownDelta = finishRewardBreakdownDelta.map(item => {
        if (String(item?.rule || '') !== 'terminalReward') return item
        return {
          ...item,
          delta: 0,
          finalCheckPassed: false,
          terminalSuppressedReason: 'result_finalCheck_failed',
          originalDelta: item?.delta,
        }
      })
    }
    const finishStageDelta = ensureArray(this.finishFeedback?.stageDelta)
    if (finishRewardDelta !== 0 && this.steps.length > 0) {
      const lastStep = this.steps[this.steps.length - 1]
      lastStep.rewardDelta = Number(num(lastStep.rewardDelta, 0)) + finishRewardDelta
      lastStep.rewardTotal = Number(num(lastStep.rewardTotal, 0)) + finishRewardDelta
      if (finishRewardBreakdownDelta.length > 0) {
        lastStep.rewardBreakdownDelta = [
          ...(ensureArray(lastStep.rewardBreakdownDelta)),
          ...finishRewardBreakdownDelta,
        ]
      }
      if (finishStageDelta.length > 0) {
        lastStep.stageDelta = [
          ...(ensureArray(lastStep.stageDelta)),
          ...finishStageDelta,
        ]
      }
    }

    const report = {
      generatedAt: nowIso(),
      runId: this.runId,
      runNamespace: this.runNamespace,
      appId: this.appId,
      round: 'protocol',
      baseURL: this.baseURL,
      rewardSource: 'app_bridge',
      agent: this.agentInfo,
      task: reportTask,
      root: this.root,
      steps: this.steps,
      finish: {
        framePath: path.join(this.paths.screenshots, 'final.png'),
        route: String(this.finishFeedback?.route || this.finishFeedback?.task?.currentRoute || this.finishState?.route || ''),
        rewardTotal: finalReward,
        stepCount: Number(num(this.finishFeedback?.stepIndex, this.steps.length)),
        stopReason: this.stopReason,
        eventDelta: compactEvents(this.finishFeedback?.eventDelta),
        errorDelta: clone(this.finishFeedback?.errorDelta || []) || [],
        browserEvents: [],
        task: reportTask,
        appStateSummary: buildAppStateSummary(this.finishState || {}),
        finishAction: clone(this.finishAction || {}) || {},
        judge: clone(this.judgeResult || null),
        finalCheckPreFinish: this.finalCheckSuccess,
        finalCheckPostFinish: postFinishFinalCheckSuccess,
        finalCheckEvaluationPreFinish: clone(this.finalCheckEvaluation),
        finalCheckEvaluationPostFinish: clone(this.postFinishFinalCheckEvaluation),
        finalCheckDisagreement,
        terminalSuppressedByResult,
      },
      artifactPaths: {
        rollout_log_jsonl: this.paths.rolloutLog,
        events_jsonl: this.paths.events,
        result_json: this.paths.resultJson,
        summary_json: this.paths.summaryJson,
        summary_md: this.paths.summaryMd,
        judge_result_json: this.judgeResult ? this.paths.judgeResult : '',
        screenshots_dir: this.paths.screenshots,
      },
    }

    const result = {
      runId: this.runId,
      runNamespace: this.runNamespace,
      runDir: this.runDir,
      appId: this.appId,
      templateId: String(report.task.templateId || this.templateId || ''),
      experimentProtocolId: process.env.GUI_AGENT_PROTOCOL_ID || '',
      experimentProtocolHash: process.env.GUI_AGENT_PROTOCOL_HASH || '',
      policyVersion: process.env.GUI_AGENT_POLICY_VERSION || 'unversioned-policy',
      modelSnapshot: process.env.GUI_AGENT_MODEL_SNAPSHOT || '',
      modelConfigSha256: process.env.GUI_AGENT_MODEL_CONFIG_SHA256 || '',
      processorSha256: process.env.GUI_AGENT_PROCESSOR_SHA256 || '',
      gitCommit: process.env.GUI_AGENT_GIT_COMMIT || '',
      vllmVersion: process.env.GUI_AGENT_VLLM_VERSION || '',
      transformersVersion: process.env.GUI_AGENT_TRANSFORMERS_VERSION || '',
      gpuType: process.env.GUI_AGENT_GPU_TYPE || '',
      initialStateSha256: sha256(this.root?.appStateSummary?.stateDigest || ''),
      observationMode: process.env.GUI_AGENT_STATELESS_POLICY === '1'
        ? 'stateless_previous_and_current_observation'
        : 'conversation_history',
      success,
      finalCheckSuccessPreFinish: this.finalCheckSuccess,
      finalCheckSuccessPostFinish: postFinishFinalCheckSuccess,
      finalCheckEvaluationPreFinish: clone(this.finalCheckEvaluation),
      finalCheckEvaluationPostFinish: clone(this.postFinishFinalCheckEvaluation),
      finalCheckDisagreement,
      terminalSuppressedByResult,
      status: derived.status,
      stopReason: this.stopReason,
      rewardTotal: finalReward,
      positiveRewardRate: finalReward > 0 ? 1 : 0,
      stepCount: Number(num(this.finishFeedback?.stepIndex, this.steps.length)),
      completedStageCount,
      totalStageCount,
      maxSteps: this.maxSteps,
      protocolActionTypesCovered,
      protocolAccepted,
      failureType: derived.failureType,
      techFailureRate: this.techFailure ? 1 : 0,
      emptyRewardRate: finalReward === 0 ? 1 : 0,
      judgePassed,
      judgeScore: Number(num(this.judgeResult?.score, 0).toFixed(6)),
      judgePassRate: judgePassed === true ? 1 : 0,
      avgReward: finalReward,
      avgSteps: Number(num(this.finishFeedback?.stepIndex, this.steps.length)),
      agentAdapter: this.agentInfo.adapter,
      agentModel: this.agentInfo.model,
      seed: this.seed,
      paths: {
        reportMd: this.paths.reportMd,
        reportJson: this.paths.reportJson,
        resultJson: this.paths.resultJson,
        summaryJson: this.paths.summaryJson,
        summaryMd: this.paths.summaryMd,
        rolloutLog: this.paths.rolloutLog,
        screenshotsDir: this.paths.screenshots,
        judgeResult: this.judgeResult ? this.paths.judgeResult : '',
      },
    }

    const summaryLines = [
      '# External Agent Rollout Summary',
      '',
      `- generated_at: ${nowIso()}`,
      `- run_id: ${this.runId}`,
      `- run_namespace: ${this.runNamespace}`,
      `- app_id: ${this.appId}`,
      `- template_id: ${result.templateId}`,
      `- agent_adapter: ${this.agentInfo.adapter}`,
      `- agent_model: ${this.agentInfo.model}`,
      `- success: ${success}`,
      `- status: ${result.status}`,
      `- stop_reason: ${this.stopReason}`,
      `- reward_total: ${finalReward.toFixed(6)}`,
      `- step_count: ${result.stepCount}`,
      `- completed_stages: ${completedStageCount}/${totalStageCount}`,
      `- protocol_action_types: ${protocolActionTypesCovered.join(',') || 'none'}`,
      `- protocol_accepted: ${protocolAccepted}`,
      `- judge_passed: ${judgePassed === null ? 'n/a' : judgePassed}`,
      '',
      '## Artifacts',
      `- report_md: ${relativeFrom(this.runDir, this.paths.reportMd)}`,
      `- report_json: ${relativeFrom(this.runDir, this.paths.reportJson)}`,
      `- result_json: ${relativeFrom(this.runDir, this.paths.resultJson)}`,
      `- rollout_log_jsonl: ${relativeFrom(this.runDir, this.paths.rolloutLog)}`,
      `- screenshots_dir: ${relativeFrom(this.runDir, this.paths.screenshots)}`,
    ]

    if (this.judgeResult) {
      summaryLines.push(`- judge_result_json: ${relativeFrom(this.runDir, this.paths.judgeResult)}`)
    }

    await fs.writeFile(this.paths.reportJson, `${JSON.stringify(report, null, 2)}\n`, 'utf8')
    await fs.writeFile(this.paths.resultJson, `${JSON.stringify(result, null, 2)}\n`, 'utf8')
    await fs.writeFile(this.paths.summaryJson, `${JSON.stringify({ report, result }, null, 2)}\n`, 'utf8')
    await fs.writeFile(this.paths.summaryMd, `${summaryLines.join('\n')}\n`, 'utf8')
    await writeRolloutMarkdownReport({
      filePath: this.paths.reportMd,
      report,
    })

    await this.logger.log('run_complete', {
      runId: this.runId,
      runNamespace: this.runNamespace,
      appId: this.appId,
      result,
    })

    return {
      report,
      result,
    }
  }

  async run() {
    const rolloutStartMs = Date.now()
    const globalTimeoutController = new AbortController()
    const globalTimeoutTimer = setTimeout(() => {
      globalTimeoutController.abort(new Error(`global_timeout_${this.maxDurationMs}ms`))
    }, this.maxDurationMs)

    try {
      if (this.adapter && typeof this.adapter.resetConversation === 'function') {
        this.adapter.resetConversation()
      }
      await this.prepare()

      for (let step = 1; step <= this.maxSteps; step += 1) {
        if (globalTimeoutController.signal.aborted) {
          this.stopReason = 'global_timeout'
          this.techFailure = true
          this.techFailureReason = `Rollout exceeded ${this.maxDurationMs}ms`
          break
        }
        const elapsed = Date.now() - rolloutStartMs
        const remainingMs = this.maxDurationMs - elapsed
        if (remainingMs <= 0) {
          this.stopReason = 'global_timeout'
          this.techFailure = true
          this.techFailureReason = `Rollout exceeded ${this.maxDurationMs}ms`
          break
        }

        // Adapter requests enforce their own timeout and receive the global
        // abort signal. Racing the whole GUI step leaves the losing Promise
        // mutating Playwright/App state while finalizeRun() is already active.
        const stepResult = await this.runSingleStep(step, globalTimeoutController.signal)

        if (stepResult?.terminal) {
          break
        }

        const lastStep = this.steps[this.steps.length - 1]
        const lastSummary = lastStep?.afterStateSummary || lastStep?.appStateSummary
        if (lastSummary?.done || lastSummary?.terminated) {
          this.stopReason = 'task_done'
          this.finishAction = {
            type: 'finish',
            status: 'success',
            reason: 'task_marked_done_by_environment',
          }
          break
        }

        if (this.steps.length >= this.stuckThreshold) {
          const recentSteps = this.steps.slice(-this.stuckThreshold)
          const allStuck = recentSteps.every(s =>
            s.beforeRoute === s.afterRoute
            && s.stateChanged === false
            && s.semanticChanged === false
          )
          if (allStuck) {
            this.stopReason = 'stuck'
            break
          }
        }

        if (isAlternatingNoProgressLoop(this.steps)) {
          this.stopReason = 'loop_breaker'
          this.finishAction = {
            type: 'finish',
            status: 'failed',
            reason: 'Loop breaker: alternating between two actions without task progress',
          }
          break
        }

        // Hard loop breaker: if agent repeats the same action 7+ times, force finish
        if (this.steps.length >= 7) {
          const lastAction = this.steps[this.steps.length - 1]?.action || {}
          const lastType = String(lastAction.type || '').toLowerCase()
          if (lastType === 'click' || lastType === 'input') {
            const lastX = Number(lastAction.x || 0)
            const lastY = Number(lastAction.y || 0)
            let sameCount = 0
            for (let i = this.steps.length - 1; i >= 0; i--) {
              const a = this.steps[i]?.action || {}
              const t = String(a.type || '').toLowerCase()
              if (t !== lastType) break
              const dx = Math.abs(Number(a.x || 0) - lastX)
              const dy = Math.abs(Number(a.y || 0) - lastY)
              if (dx <= 25 && dy <= 25) sameCount++
              else break
            }
            if (sameCount >= 7) {
              this.stopReason = 'loop_breaker'
              this.finishAction = {
                type: 'finish',
                status: 'failed',
                reason: `Loop breaker: repeated same action ${sameCount} times`,
              }
              break
            }
          }
        }
      }

      if (!this.finishAction) {
        this.finishAction = {
          type: 'finish',
          status: 'failed',
          reason: this.stopReason || 'max_steps_reached',
        }
        if (!this.stopReason) {
          this.stopReason = 'max_steps_reached'
        }
      }

      await this.finalizeRun()
      const { report, result } = await this.writeArtifacts()

      return {
        runId: this.runId,
        runNamespace: this.runNamespace,
        runDir: this.runDir,
        paths: this.paths,
        report,
        ...result,
      }
    } catch (error) {
      this.runError = String(error?.message || error)
      const nonTechStopReasons = ['max_steps_reached', 'stuck', 'finalCheck_failed', 'loop_breaker']
      const isNonTechFailure = nonTechStopReasons.some(r => (this.stopReason || '').includes(r))
      const isAgentProtocolFailure = isModelProtocolFailure(this.runError)
      if (!this.techFailure && (isNonTechFailure || isAgentProtocolFailure)) {
        this.techFailure = false
        if (isAgentProtocolFailure && !this.stopReason) {
          this.stopReason = 'agent_protocol_invalid'
        }
      } else {
        this.techFailure = true
        this.stopReason = this.stopReason || 'technical_failure'
      }

      await this.logger.log('run_failed', {
        runId: this.runId,
        runNamespace: this.runNamespace,
        appId: this.appId,
        error: this.runError,
        stopReason: this.stopReason,
      }).catch(() => {})

      const canFinalizeAgentProtocolFailure = (
        isAgentProtocolFailure
        && !this.techFailure
        && this.rolloutStarted
        && this.root
        && !this.finishFeedback
      )
      if (isAgentProtocolFailure && !canFinalizeAgentProtocolFailure) {
        // A model-format error without a running browser cannot receive a
        // real post-finish final check, so recovery must rerun it.
        this.techFailure = true
        this.stopReason = 'technical_failure'
      }
      if (canFinalizeAgentProtocolFailure) {
        const originalRunError = this.runError
        this.stopReason = 'agent_protocol_invalid'
        this.finishAction = {
          type: 'finish',
          status: 'failed',
          reason: 'agent_protocol_invalid',
        }
        try {
          await this.finalizeRun()
          const { report, result } = await this.writeArtifacts()
          return {
            runId: this.runId,
            runNamespace: this.runNamespace,
            runDir: this.runDir,
            paths: this.paths,
            report,
            ...result,
          }
        } catch (finalizationError) {
          this.techFailure = true
          this.stopReason = 'technical_failure'
          this.runError = 'agent_protocol_finalization_failed:'
            + String(finalizationError?.message || finalizationError || 'unknown')
            + ';original=' + originalRunError
          await this.logger.log('agent_protocol_finalization_failed', {
            runId: this.runId,
            runNamespace: this.runNamespace,
            appId: this.appId,
            error: this.runError,
          }).catch(() => {})
        }
      }

      try {
        const derived = deriveResultStatus({
          success: false,
          techFailure: this.techFailure,
          stopReason: this.stopReason,
          rewardTotal: this.totalReward,
          completedStageCount: this.completedStageCount,
        })
        const emergencyResult = {
          runId: this.runId,
          runNamespace: this.runNamespace,
          runDir: this.runDir,
          appId: this.appId,
          templateId: String(this.templateId || ''),
          experimentProtocolId: process.env.GUI_AGENT_PROTOCOL_ID || '',
          experimentProtocolHash: process.env.GUI_AGENT_PROTOCOL_HASH || '',
          policyVersion: process.env.GUI_AGENT_POLICY_VERSION || 'unversioned-policy',
          modelSnapshot: process.env.GUI_AGENT_MODEL_SNAPSHOT || '',
          modelConfigSha256: process.env.GUI_AGENT_MODEL_CONFIG_SHA256 || '',
          processorSha256: process.env.GUI_AGENT_PROCESSOR_SHA256 || '',
          gitCommit: process.env.GUI_AGENT_GIT_COMMIT || '',
          vllmVersion: process.env.GUI_AGENT_VLLM_VERSION || '',
          transformersVersion: process.env.GUI_AGENT_TRANSFORMERS_VERSION || '',
          gpuType: process.env.GUI_AGENT_GPU_TYPE || '',
          initialStateSha256: sha256(this.root?.appStateSummary?.stateDigest || ''),
          observationMode: process.env.GUI_AGENT_STATELESS_POLICY === '1'
            ? 'stateless_previous_and_current_observation'
            : 'conversation_history',
          finalCheckSuccessPreFinish: this.finalCheckSuccess,
          finalCheckSuccessPostFinish: this.postFinishFinalCheckEvaluation?.ok
            ? this.postFinishFinalCheckEvaluation.passed
            : null,
          finalCheckDisagreement: false,
          terminalSuppressedByResult: 0,
          success: false,
          status: derived.status,
          stopReason: this.stopReason,
          rewardTotal: this.techFailure ? 0 : Number(num(this.totalReward ?? this.knownRewardTotal, 0)),
          stepCount: this.steps.length,
          failureType: derived.failureType,
          techFailureRate: this.techFailure ? 1 : 0,
          emptyRewardRate: Number(num(this.totalReward ?? this.knownRewardTotal, 0)) === 0 ? 1 : 0,
          judgePassed: null,
          judgeScore: 0,
          agentAdapter: this.agentInfo?.adapter || '',
          agentModel: this.agentInfo?.model || '',
          seed: this.seed,
          error: this.runError,
        }
        await fs.writeFile(this.paths.resultJson, `${JSON.stringify(emergencyResult, null, 2)}\n`, 'utf8').catch(() => {})
      } catch (_) {}

      const failureResult = {
        runId: this.runId,
        runNamespace: this.runNamespace,
        runDir: this.runDir,
        appId: this.appId,
        templateId: this.templateId,
        experimentProtocolId: process.env.GUI_AGENT_PROTOCOL_ID || '',
        experimentProtocolHash: process.env.GUI_AGENT_PROTOCOL_HASH || '',
        policyVersion: process.env.GUI_AGENT_POLICY_VERSION || 'unversioned-policy',
        modelSnapshot: process.env.GUI_AGENT_MODEL_SNAPSHOT || '',
        modelConfigSha256: process.env.GUI_AGENT_MODEL_CONFIG_SHA256 || '',
        processorSha256: process.env.GUI_AGENT_PROCESSOR_SHA256 || '',
        gitCommit: process.env.GUI_AGENT_GIT_COMMIT || '',
        vllmVersion: process.env.GUI_AGENT_VLLM_VERSION || '',
        transformersVersion: process.env.GUI_AGENT_TRANSFORMERS_VERSION || '',
        gpuType: process.env.GUI_AGENT_GPU_TYPE || '',
        initialStateSha256: sha256(this.root?.appStateSummary?.stateDigest || ''),
        observationMode: process.env.GUI_AGENT_STATELESS_POLICY === '1'
          ? 'stateless_previous_and_current_observation'
          : 'conversation_history',
        finalCheckSuccessPreFinish: this.finalCheckSuccess,
        finalCheckSuccessPostFinish: this.postFinishFinalCheckEvaluation?.ok
          ? this.postFinishFinalCheckEvaluation.passed
          : null,
        finalCheckDisagreement: false,
        terminalSuppressedByResult: 0,
        success: false,
        status: this.techFailure ? 'technical_failure' : 'failed',
        stopReason: this.stopReason,
        rewardTotal: 0,
        stepCount: this.steps.length,
        failureType: this.techFailure ? 'technical_failure' : (this.stopReason || 'failed'),
        techFailureRate: this.techFailure ? 1 : 0,
        emptyRewardRate: 1,
        judgePassed: null,
        judgeScore: 0,
        agentAdapter: this.agentInfo?.adapter || '',
        agentModel: this.agentInfo?.model || '',
        error: this.runError,
        paths: {
          reportMd: this.paths.reportMd,
          reportJson: this.paths.reportJson,
          resultJson: this.paths.resultJson,
          rolloutLog: this.paths.rolloutLog,
          screenshotsDir: this.paths.screenshots,
        },
      }

      await ensureDir(this.runDir).catch(() => {})
      await fs.writeFile(this.paths.resultJson, `${JSON.stringify(failureResult, null, 2)}\n`, 'utf8').catch(() => {})
      throw error
    } finally {
      clearTimeout(globalTimeoutTimer)
      if (this.rolloutStarted && !this.finishFeedback) {
        await this.harness.finishRollout({
          stopReason: this.stopReason || 'aborted',
          finishAction: clone(this.finishAction || {}) || {},
          agent: this.agentInfo,
        }).catch(() => {})
      }
      await this.harness.close().catch(() => {})
    }
  }
}
