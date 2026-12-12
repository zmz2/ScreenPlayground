#!/usr/bin/env node
/**
 * runConcurrentBenchmark.mjs
 *
 * Concurrent benchmark for Qwen VL models as GUI Agent
 * Runs tests with 5 concurrent workers using the existing rollout engine
 *
 * Usage:
 *   node tmp_GUI_Agent/scripts/runConcurrentBenchmark.mjs \
 *     --apps contacts,takeout,screenchat,budget,clinic-visit \
 *     --seeds 1,2,3 \
 *     --concurrency 5 \
 *     --model qwen2.5-vl-72b-instruct
 *
 * Environment:
 *   DASHSCOPE_API_KEY - DashScope API key (required)
 *   BASE_URL - Base URL for fake apps (default: http://127.0.0.1:4173)
 *   QWEN_MODEL - Qwen model to test (default: qwen2.5-vl-72b-instruct)
 */

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { spawn } from 'node:child_process'


const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const tmpGuiRoot = path.resolve(__dirname, '..')

process.on('uncaughtException', (err) => {
  if (err?.code === 'EPIPE') return
  const msg = `[FATAL] Uncaught exception: ${err?.message || err}\n${err?.stack || ''}`
  try { fs.appendFileSync(path.join(tmpGuiRoot, 'benchmark-crash.log'), `${new Date().toISOString()} ${msg}\n`) } catch {}
})
process.on('unhandledRejection', (reason) => {
  if (reason?.code === 'EPIPE') return
  const msg = `[FATAL] Unhandled rejection: ${reason?.message || reason}\n${reason?.stack || ''}`
  try { fs.appendFileSync(path.join(tmpGuiRoot, 'benchmark-crash.log'), `${new Date().toISOString()} ${msg}\n`) } catch {}
})

const logFile = path.join(tmpGuiRoot, 'benchmark-output.log')
const origLog = console.log
const origErr = console.error
console.log = (...args) => {
  try { origLog(...args) } catch {}
  try { fs.appendFileSync(logFile, `${args.join(' ')}\n`) } catch {}
}
console.error = (...args) => {
  try { origErr(...args) } catch {}
  try { fs.appendFileSync(logFile, `[ERR] ${args.join(' ')}\n`) } catch {}
}

const memMonitor = setInterval(() => {
  const m = process.memoryUsage()
  const mb = (v) => (v / 1024 / 1024).toFixed(0)
  console.log(`[MEM] rss=${mb(m.rss)}MB heap=${mb(m.heapUsed)}/${mb(m.heapTotal)}MB ext=${mb(m.external)}MB`)
}, 30000)

// Node.js executable path - use environment variable if set, fallback to current process path
const NODE_PATH = process.env.NODE_PATH || process.execPath

// ---------------------------------------------------------------------------
// Argument parsing
// ---------------------------------------------------------------------------

function parseArgs(argv) {
  const out = {}
  for (let i = 0; i < argv.length; i += 1) {
    const item = argv[i]
    if (!item.startsWith('--')) continue
    const key = item.slice(2)
    const next = argv[i + 1]
    if (next && !next.startsWith('--')) {
      out[key] = next
      i += 1
    } else {
      out[key] = 'true'
    }
  }
  return out
}

function parseList(value) {
  if (!value) return []
  return String(value).split(',').map(s => s.trim()).filter(Boolean)
}

function parseBool(value) {
  return String(value).toLowerCase() === 'true' || value === '1'
}

function nowId() {
  const now = new Date()
  const pad = n => String(n).padStart(2, '0')
  return `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`
}

function findLatestBatch(baseOutputRoot) {
  if (!fs.existsSync(baseOutputRoot)) return null
  const entries = fs.readdirSync(baseOutputRoot, { withFileTypes: true })
  const batches = entries
    .filter(e => e.isDirectory() && e.name.startsWith('batch-'))
    .map(e => ({
      name: e.name,
      path: path.join(baseOutputRoot, e.name),
      mtime: fs.statSync(path.join(baseOutputRoot, e.name)).mtimeMs,
    }))
    .sort((a, b) => b.mtime - a.mtime)
  return batches[0] || null
}

function loadProgress(batchDir) {
  const progressPath = path.join(batchDir, 'progress.json')
  if (!fs.existsSync(progressPath)) return null
  try {
    return JSON.parse(fs.readFileSync(progressPath, 'utf8'))
  } catch {
    return null
  }
}

// ---------------------------------------------------------------------------
// Load RL configs
// ---------------------------------------------------------------------------

function loadRlConfigs(configRoot) {
  const configs = []
  const configDir = path.join(configRoot, '..', 'fake-apps', 'config', 'rl-apps')

  try {
    const files = fs.readdirSync(configDir)
    for (const file of files) {
      if (!file.endsWith('.json')) continue
      const filePath = path.join(configDir, file)
      const content = fs.readFileSync(filePath, 'utf8')
      const data = JSON.parse(content)
      const appId = data.appId || file.replace('.json', '')

      let templates = []
      // Support both data.task.templates and data.tasks formats
      if (data.task?.templates) {
        templates = data.task.templates.map(t => ({
          id: t.id,
          goal: t.goal,
          difficulty: t.difficulty || 'unspecified',
          estimatedSteps: t.estimated_steps || t.estimatedSteps || 'unspecified',
          configuredMaxSteps: t.rewardSpec?.maxSteps ?? t.maxSteps ?? t.max_steps ?? null,
        }))
      } else if (Array.isArray(data.tasks)) {
        templates = data.tasks.map(t => ({
          id: t.id,
          goal: t.goal || t.instruction || '',
          difficulty: t.difficulty || 'unspecified',
          estimatedSteps: t.estimated_steps || t.estimatedSteps || t.estimatedSteps || 'unspecified',
          configuredMaxSteps: t.rewardSpec?.maxSteps ?? t.maxSteps ?? t.max_steps ?? null,
        }))
      }

      if (templates.length > 0) {
        configs.push({ appId, templates })
      }
    }
  } catch (err) {
    console.error('Warning: Could not load RL configs:', err.message)
  }

  return configs
}

function resolveTaskMaxSteps(template, fallbackMaxSteps, hardMaxSteps) {
  const configured = Number(template.configuredMaxSteps)
  const candidate = Number.isInteger(configured) && configured > 0
    ? configured
    : fallbackMaxSteps
  return Math.min(candidate, hardMaxSteps)
}

// ---------------------------------------------------------------------------
// Worker pool for concurrent execution with auto-scaling, retry, and health checks
// ---------------------------------------------------------------------------

class WorkerPool {
  constructor(concurrency, baseUrl, outputRoot, agentAdapter = 'builtin:qwen') {
    this.maxConcurrency = Math.max(1, Number(concurrency) || 5)
    this.concurrency = this.maxConcurrency
    this.baseUrl = baseUrl
    this.queue = []
    this.retryQueue = [] // tasks to retry
    this.running = 0
    this.results = []
    this.completed = 0
    this.total = 0
    this.lastReportAt = 0
    this.outputRoot = outputRoot
    this.agentAdapter = agentAdapter
    // Auto-scaling / health
    this.consecutiveTechFailures = 0
    this.healthCheckFailures = 0
    this.lastHealthCheck = 0
    this.healthCheckInterval = 30000 // check every 30s
    this.serverDown = false
    this.retriesRemaining = {} // taskId -> retry count
    this.maxRetries = 2
    // Dynamic concurrency bounds
    this.minConcurrency = 1
    this.concurrencyStepdownThreshold = 3 // consecutive tech failures before reducing
    this.concurrencyCooldown = 60000 // ms between concurrency increases
    this.lastConcurrencyChange = 0
    this.concurrencyReduced = false
    this.startTime = Date.now()
  }

  _genTaskId() {
    return `task-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
  }

  add(task, taskId) {
    const id = taskId || this._genTaskId()
    if (!this.retriesRemaining[id]) {
      this.retriesRemaining[id] = this.maxRetries
    }
    return new Promise((resolve) => {
      this.queue.push({ task, resolve, id })
      this._process()
    })
  }

  async _process() {
    // Throttled health check - only run periodically
    const now = Date.now()
    if (now - this.lastHealthCheck > this.healthCheckInterval) {
      this.lastHealthCheck = now
      const healthy = await this._checkServerHealth()
      if (!healthy) {
        this.healthCheckFailures++
        // Require more evidence before declaring server down
        if (this.healthCheckFailures >= 5 && this.consecutiveTechFailures >= 10) {
          console.log(`  [Health] ❌ Server down detected. Reducing concurrency to 1, pausing 60s...`)
          this.concurrency = Math.max(this.minConcurrency, 3)
          this.concurrencyReduced = true
          await sleep(60000)
          this.lastHealthCheck = 0 // reset to re-check immediately after pause
        }
      } else {
        this.healthCheckFailures = 0
        if (this.concurrencyReduced && this.consecutiveTechFailures === 0) {
          console.log(`  [Health] ✅ Server recovered. Restoring concurrency to ${this.maxConcurrency}`)
          this.concurrency = this.maxConcurrency
          this.concurrencyReduced = false
        }
      }
    }

    while (this.queue.length > 0 && this.running < this.concurrency) {
      const { task, resolve, id } = this.queue.shift()
      this.running++
      this.completed++

      const start = Date.now()
      try {
        const result = await task()
        const duration = ((Date.now() - start) / 1000).toFixed(1)
        this.results.push({ ...result, duration })

        if (this._isTechnicalFailure(result)) {
          this.consecutiveTechFailures++
          // runSingleTaskWithRetry already owns bounded, backoff-aware retries.
          // Re-enqueuing while this worker still holds a slot can deadlock when
          // all slots fail together, so the pool only records the final result.
          resolve({ ...result, duration })
        } else {
          this.consecutiveTechFailures = 0
          resolve({ ...result, duration })
        }
      } catch (error) {
        const duration = ((Date.now() - start) / 1000).toFixed(1)
        const errorMsg = String(error?.message || error)
        this.consecutiveTechFailures++
        // Don't increment healthCheckFailures here - separate from health check

        const errorResult = {
          success: false,
          status: 'technical_failure',
          error: errorMsg,
          duration,
        }

        resolve(errorResult)
      } finally {
        this.running--
        this._reportProgress()
        this._tryIncreaseConcurrency()
        this._process()
      }
    }
  }

  _isTechnicalFailure(r) {
    if (!r) return true
    if (r.status === 'technical_failure') return true
    const TECH_FAILURE_CODES = ['technical_failure', 'no_result_file', 'ETIMEDOUT']
    if (r.failureType && TECH_FAILURE_CODES.includes(r.failureType)) return true
    if (r.stopReason && TECH_FAILURE_CODES.includes(r.stopReason)) return true
    if (r.error && (r.error.includes('ETIMEDOUT') || r.error.includes('ENOBUFS') || r.error.includes('ECONNRESET') || r.error.includes('ERR_CONNECTION_REFUSED'))) return true
    return false
  }

  _isRetryableResult(r) {
    if (!r || !r.error) return false
    return this._isRetryableError(r.error)
  }

  _isRetryableError(errorMsg) {
    if (!errorMsg) return false
    const retryable = ['ERR_CONNECTION_REFUSED', 'ETIMEDOUT', 'ENOBUFS', 'ECONNRESET', 'ECONNREFUSED', 'ENOTFOUND', 'EAI_AGAIN']
    return retryable.some(e => errorMsg.includes(e))
  }

  async _checkServerHealth() {
    try {
      const controller = new AbortController()
      const timeout = setTimeout(() => controller.abort(), 5000)
      const resp = await fetch(this.baseUrl, { signal: controller.signal, method: 'GET' })
      clearTimeout(timeout)
      return resp.ok || resp.status === 301 || resp.status === 302 || resp.status === 200
    } catch {
      return false
    }
  }

  _tryIncreaseConcurrency() {
    if (this.concurrency >= this.maxConcurrency) return
    if (this.consecutiveTechFailures > 0) return
    const now = Date.now()
    if (now - this.lastConcurrencyChange < this.concurrencyCooldown) return
    // Only increase if we have more tasks in queue
    if (this.queue.length === 0) return
    this.concurrency = Math.min(this.maxConcurrency, this.concurrency + 1)
    this.lastConcurrencyChange = now
    console.log(`  [Scale] ↑ Concurrency increased to ${this.concurrency}`)
  }

  _writeProgressJSON() {
    if (!this.outputRoot) return
    try {
      const TECH_FAILURE_CODES = ['technical_failure', 'no_result_file', 'ETIMEDOUT', 'json_parse_exhausted']
      const isTechFailure = (r) => {
        if (r.status === 'technical_failure') return true
        if (r.failureType && TECH_FAILURE_CODES.includes(r.failureType)) return true
        if (r.stopReason && TECH_FAILURE_CODES.includes(r.stopReason)) return true
        if (r.error && (r.error.includes('json_parse_exhausted') || r.error.includes('ETIMEDOUT') || r.error.includes('ENOBUFS') || r.error.includes('ECONNRESET'))) return true
        return false
      }
      const done = this.results.length
      const techFail = this.results.filter(isTechFailure).length
      const valid = this.results.filter(r => !isTechFailure(r))
      const validSuccess = valid.filter(r => r.success).length
      const validSR = valid.length > 0 ? ((validSuccess / valid.length) * 100).toFixed(1) : 0
      const totalSuccess = this.results.filter(r => r.success).length
      const overallSR = done > 0 ? ((totalSuccess / done) * 100).toFixed(1) : 0
      const elapsed = ((Date.now() - this.startTime) / 1000).toFixed(0)
      const eta = done > 0 ? Math.round((elapsed / done) * (this.total - done)) : 0

      const progress = {
        timestamp: new Date().toISOString(),
        elapsed,
        eta,
        done,
        total: this.total,
        running: this.running,
        concurrency: this.concurrency,
        validSR: parseFloat(validSR),
        overallSR: parseFloat(overallSR),
        techFailures: techFail,
        validSuccess,
        validTotal: valid.length,
        totalSuccess,
        recentResults: this.results.slice(-20).map(r => ({
          appId: r.appId,
          templateId: r.templateId,
          seed: r.seed,
          success: r.success,
          status: r.status,
          failureType: r.failureType,
          error: r.error ? r.error.slice(0, 200) : '',
          reward: r.rewardTotal,
          steps: r.stepCount,
          duration: r.duration,
        })),
        completedTasks: this.results.map(r => ({
          appId: r.appId,
          templateId: r.templateId,
          seed: r.seed,
          success: r.success,
          status: r.status,
        })),
        byDifficulty: {},
        byApp: {},
      }

      // Group by difficulty
      const difficulties = [...new Set(this.results.map(r => r.difficulty || 'unspecified'))]
      for (const diff of difficulties) {
        const diffResults = this.results.filter(r => (r.difficulty || 'unspecified') === diff)
        const diffTech = diffResults.filter(isTechFailure).length
        const diffValid = diffResults.filter(r => !isTechFailure(r))
        const diffSuccess = diffValid.filter(r => r.success).length
        progress.byDifficulty[diff] = {
          done: diffResults.length,
          success: diffSuccess,
          techFailures: diffTech,
          validTotal: diffValid.length,
        }
      }

      // Group by app
      const apps = [...new Set(this.results.map(r => r.appId))]
      for (const appId of apps) {
        const appResults = this.results.filter(r => r.appId === appId)
        const appTech = appResults.filter(isTechFailure).length
        const appValid = appResults.filter(r => !isTechFailure(r))
        const appSuccess = appValid.filter(r => r.success).length
        progress.byApp[appId] = {
          done: appResults.length,
          success: appSuccess,
          techFailures: appTech,
          validTotal: appValid.length,
          avgSteps: appValid.length > 0 ? (appValid.reduce((s, r) => s + (r.stepCount || 0), 0) / appValid.length).toFixed(1) : 0,
        }
      }

      fs.writeFileSync(path.join(this.outputRoot, 'progress.json'), JSON.stringify(progress, null, 2))
    } catch (e) {
      // ignore write errors
    }
  }

  _reportProgress() {
    const now = Date.now()
    if (now - this.lastReportAt < 15000) return
    this.lastReportAt = now

    const TECH_FAILURE_CODES = ['technical_failure', 'no_result_file', 'ETIMEDOUT', 'json_parse_exhausted']
    const isTechFailure = (r) => {
      if (r.status === 'technical_failure') return true
      if (r.failureType && TECH_FAILURE_CODES.includes(r.failureType)) return true
      if (r.stopReason && TECH_FAILURE_CODES.includes(r.stopReason)) return true
      if (r.error && (r.error.includes('json_parse_exhausted') || r.error.includes('ETIMEDOUT') || r.error.includes('ENOBUFS') || r.error.includes('ECONNRESET'))) return true
      return false
    }

    const done = this.results.length
    const techFail = this.results.filter(isTechFailure).length
    const valid = this.results.filter(r => !isTechFailure(r))
    const validSuccess = valid.filter(r => r.success).length
    const validSR = valid.length > 0 ? ((validSuccess / valid.length) * 100).toFixed(1) : 0
    const totalSuccess = this.results.filter(r => r.success).length
    const overallSR = done > 0 ? ((totalSuccess / done) * 100).toFixed(1) : 0

    const concurrencyInfo = this.concurrency < this.maxConcurrency
      ? `Concurrency: ${this.concurrency}/${this.maxConcurrency} (reduced)`
      : `Concurrency: ${this.concurrency}`

    console.log(`  [Progress] ${done}/${this.total} done | Valid SR: ${validSR}% (${validSuccess}/${valid.length}) | Overall SR: ${overallSR}% (${totalSuccess}/${done}) | Tech failures: ${techFail} | ${concurrencyInfo} | Running: ${this.running}`)
    this._writeProgressJSON()
  }

  async runAll(tasks) {
    this.total = tasks.length
    this.completed = 0
    return Promise.all(tasks.map(task => this.add(task)))
  }
}

// ---------------------------------------------------------------------------
// Run single test
// ---------------------------------------------------------------------------

const MAX_RETRIES = 3
const RETRYABLE_ERRORS = [
    'process_timeout',
    'step_timeout',
    'global_timeout',
    'response_timeout',
    'request_timeout',
    'Invalid string length',
    'ECONNRESET',
    'ECONNREFUSED',
    'ETIMEDOUT',
    'ENOTFOUND',
    'no_result_file',
    'bridge_call_failed',
    'finish_rollout_failed',
    'execution context was destroyed',
    'bridge_call_timeout',
    'technical_failure',
  ]
const NON_RETRYABLE_ERRORS = [
  'Arrearage',
  'InsufficientBalance',
  'access_denied',
  'account',
]

function isRetryableError(errorMsg) {
  if (!errorMsg) return false
  const lower = errorMsg.toLowerCase()
  for (const nr of NON_RETRYABLE_ERRORS) {
    if (lower.includes(nr.toLowerCase())) return false
  }
  for (const r of RETRYABLE_ERRORS) {
    if (lower.includes(r.toLowerCase())) return true
  }
  return false
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms))
}

// Semaphore to limit concurrent Playwright (Chromium) instances
// WorkerPool concurrency controls shell tasks, but Chromium needs separate limiting
// Dynamically calculate based on system resources, cap at 8 to prevent resource exhaustion
const os = await import('node:os')
const cpuCount = os.cpus().length
const totalMemGB = os.totalmem() / (1024 * 1024 * 1024)
const MAX_PLAYWRIGHT = parseInt(process.env.MAX_PLAYWRIGHT || '', 10) || Math.min(cpuCount, Math.max(4, Math.floor(totalMemGB / 2)))
console.log(`[Init] CPU=${cpuCount} RAM=${totalMemGB.toFixed(0)}GB MAX_PLAYWRIGHT=${MAX_PLAYWRIGHT}`)
let activePlaywrights = 0
const pwQueue = []

function acquirePlaywrightSlot() {
  return new Promise(resolve => {
    if (activePlaywrights < MAX_PLAYWRIGHT) {
      activePlaywrights++
      resolve()
    } else {
      pwQueue.push(resolve)
    }
  })
}

function releasePlaywrightSlot() {
  activePlaywrights--
  if (pwQueue.length > 0) {
    activePlaywrights++
    const next = pwQueue.shift()
    next()
  }
}

async function runSingleTaskWithRetry({ appId, templateId, model, seed, maxSteps, baseUrl, apiKey, outputRoot, workerId, adapter }) {
  let lastResult = null
  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    const retryWorkerId = attempt === 0 ? workerId : workerId + 'r' + attempt
    const result = await runSingleTest({ appId, templateId, model, seed, maxSteps, baseUrl, apiKey, outputRoot, workerId: retryWorkerId, adapter })
    lastResult = result

    const isTechFailure = result.status === 'technical_failure' || result.status === 'no_result_file'
    if (!isTechFailure) return result

    const errorMsg = result.error || result.stopReason || ''
    if (!isRetryableError(errorMsg)) {
      console.log(`  [Worker ${workerId}] ${appId}/${templateId} non-retryable error: ${errorMsg.slice(0, 80)}`)
      return result
    }

    if (attempt < MAX_RETRIES) {
      console.log(`  [Worker ${workerId}] ${appId}/${templateId} retryable error (attempt ${attempt + 1}/${MAX_RETRIES}): ${errorMsg.slice(0, 80)}`)
      await new Promise(r => setTimeout(r, 2000 * (attempt + 1)))
    }
  }
  if (lastResult && (lastResult.status === 'technical_failure' || lastResult.status === 'no_result_file')) {
    const errorMsg = lastResult.error || lastResult.stopReason || ''
    console.log(`  [Worker ${workerId}] ${appId}/${templateId} exhausted technical retries`)
    return {
      ...lastResult,
      failureType: lastResult.failureType || 'technical_retries_exhausted',
      error: `exhausted_${MAX_RETRIES}_retries: ${errorMsg}`,
    }
  }
  return lastResult
}

async function runSingleTest({ appId, templateId, model, seed, maxSteps, baseUrl, apiKey, outputRoot, workerId, adapter }) {
  const adapterDir = adapter ? adapter.replace(/[:/]/g, '-') : 'builtin-qwen'
  const runId = `${nowId()}-${model.split('-').pop().replace(/[^A-Za-z0-9_.]/g, '_')}-seed${seed}-w${workerId}`
  const searchRoot = path.join(outputRoot, runId, adapterDir, appId)

  const env = {
    ...process.env,
    BASE_URL: baseUrl,
    GUI_AGENT_ADAPTER: adapter,
  }
  if (adapter === 'random') {
    env.GUI_AGENT_RANDOM_MAX_STEPS = String(maxSteps)
  } else {
    env.DASHSCOPE_API_KEY = apiKey
    env.QWEN_MODEL = model
  }

  const scriptPath = path.join(tmpGuiRoot, 'scripts', 'runExternalAgentRollout.mjs')
  const args = [
    scriptPath,
    '--app', appId,
    '--template', templateId,
    '--seed', String(seed),
    '--max-steps', String(maxSteps),
    '--outputRoot', outputRoot,
    '--run-namespace', runId,
    '--adapter', String(adapter),
  ]

  console.log(`  [Worker ${workerId}] Running: ${appId}/${templateId}/seed=${seed}`)

  await acquirePlaywrightSlot()
  try {
    const exitCode = await new Promise((resolve, reject) => {
      let child
      try {
        child = spawn(NODE_PATH, args, {
          cwd: tmpGuiRoot,
          env,
          stdio: 'ignore',
          detached: false,
        })
      } catch (spawnErr) {
        releasePlaywrightSlot()
        reject(spawnErr)
        return
      }
      const timeoutMs = Number(process.env.GUI_AGENT_PROCESS_TIMEOUT_MS)
        || Math.max(1_200_000, (maxSteps || 20) * 120_000 + 300_000)
      const timer = setTimeout(() => {
        child.kill()
        reject(new Error(`process_timeout_after_${timeoutMs}ms`))
      }, timeoutMs)
      child.on('error', (err) => {
        clearTimeout(timer)
        reject(err)
      })
      child.on('exit', (code) => {
        clearTimeout(timer)
        resolve(code ?? 1)
      })
    })

    const resultJson = findFile(searchRoot, 'result.json')
    if (resultJson && fs.existsSync(resultJson)) {
      const result = JSON.parse(fs.readFileSync(resultJson, 'utf8'))
      return {
        appId,
        templateId,
        model,
        seed,
        maxSteps,
        workerId,
        runId,
        success: result.success || false,
        status: result.status || 'unknown',
        rewardTotal: result.rewardTotal || 0,
        stepCount: result.stepCount || 0,
        judgePassed: result.judgePassed || null,
        failureType: result.failureType || '',
        stopReason: result.stopReason || '',
        error: result.error || '',
        resultPath: resultJson,
      }
    }

    return {
      appId,
      templateId,
      model,
      seed,
      maxSteps,
      workerId,
      runId,
      success: false,
      status: 'no_result_file',
      rewardTotal: 0,
      stepCount: 0,
    }
  } catch (err) {
    return {
      appId,
      templateId,
      model,
      seed,
      maxSteps,
      workerId,
      runId,
      success: false,
      status: 'technical_failure',
      error: err.message,
      rewardTotal: 0,
      stepCount: 0,
    }
  } finally {
    releasePlaywrightSlot()
  }
}

function findFile(dir, filename) {
  if (!fs.existsSync(dir)) return null
  const entries = fs.readdirSync(dir, { withFileTypes: true })
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      const found = findFile(fullPath, filename)
      if (found) return found
    } else if (entry.name === filename) {
      return fullPath
    }
  }
  return null
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

;(async () => {
  try {
  const args = parseArgs(process.argv.slice(2))

  const adapter = args.adapter || process.env.GUI_AGENT_ADAPTER || 'builtin:qwen'
  const model = args.model || process.env.QWEN_MODEL || (adapter === 'random' ? 'random-agent' : 'qwen3-vl-flash')
  const appList = parseList(args.apps || 'all')
  const seeds = parseList(args.seeds || '1,2,3').map(s => parseInt(s, 10))
  const concurrency = parseInt(args.concurrency || '5', 10)
  const baseUrl = args['base-url'] || process.env.BASE_URL || 'http://127.0.0.1:4173'
  const apiKey = args['api-key'] || process.env.DASHSCOPE_API_KEY || ''
  const outputRootArg = args['output-root'] || 'tmp_GUI_Agent/output-concurrent-benchmark'
  const difficultyFilter = parseList(args.difficulty || 'all').map(s => s.toLowerCase())
  const maxTemplatesPerApp = parseInt(args['max-per-app'] || '1', 10)
  const maxTotalTasks = parseInt(args['max-tasks'] || '0', 10)
  const fallbackMaxSteps = Math.max(1, parseInt(args['max-steps'] || process.env.GUI_AGENT_FALLBACK_MAX_STEPS || '12', 10))
  const hardMaxSteps = Math.max(1, parseInt(args['hard-max-steps'] || process.env.GUI_AGENT_HARD_MAX_STEPS || '40', 10))
  const resume = parseBool(args.resume || 'false')
  const templateIds = parseList(args['template-ids'] || '')
  const randomTemplates = parseBool(args['random-templates'] || 'false')
  const randomSeed = parseInt(args['random-seed'] || String(Date.now()), 10)
  const baseOutputRoot = path.isAbsolute(outputRootArg) ? outputRootArg : path.resolve(outputRootArg)

  let batchId = nowId()
  let outputRoot
  let resumed = false
  let previousBatchId = null
  let completedTasks = []

  if (resume) {
    const latestBatch = findLatestBatch(baseOutputRoot)
    if (latestBatch) {
      const progress = loadProgress(latestBatch.path)
      if (progress && progress.total > progress.done) {
        batchId = latestBatch.name.replace('batch-', '')
        outputRoot = latestBatch.path
        resumed = true
        previousBatchId = batchId
        completedTasks = progress.completedTasks || []
        console.log(`========================================`)
        console.log(`  RESUMING PREVIOUS BATCH`)
        console.log(`========================================`)
        console.log(`Batch ID:     ${batchId}`)
        console.log(`Progress:     ${progress.done}/${progress.total} already done`)
        console.log(`Remaining:    ${progress.total - progress.done} tasks`)
        console.log(`========================================\n`)
      } else {
        console.log(`[Resume] No incomplete batch found. Starting new batch.`)
        outputRoot = path.join(baseOutputRoot, `batch-${batchId}`)
      }
    } else {
      console.log(`[Resume] No previous batch found. Starting new batch.`)
      outputRoot = path.join(baseOutputRoot, `batch-${batchId}`)
    }
  } else {
    outputRoot = path.join(baseOutputRoot, `batch-${batchId}`)
  }

  console.log('========================================')
  console.log('  Qwen VL Concurrent Benchmark')
  console.log('========================================')
  console.log(`Batch ID:     ${batchId}`)
  console.log(`Model:        ${model}`)
  console.log(`Adapter:      ${adapter}`)
  console.log(`Concurrency:  ${concurrency}`)
  console.log(`Apps:         ${appList.join(', ') || 'all'}`)
  console.log(`Difficulty:   ${difficultyFilter.join(', ')}`)
  console.log(`Max/Template: ${maxTemplatesPerApp}`)
  console.log(`Seeds:        ${seeds.join(', ')}`)
  console.log(`Fallback steps: ${fallbackMaxSteps}`)
  console.log(`Hard max steps: ${hardMaxSteps}`)
  console.log(`Base URL:     ${baseUrl}`)
  console.log(`API credential: ${apiKey ? 'configured' : 'MISSING!'}`)
  console.log(`Output:       ${outputRoot}`)
  console.log('========================================\n')

  if (!apiKey && adapter !== 'random') {
    console.error('ERROR: DASHSCOPE_API_KEY is required. Please set it in environment or use --api-key')
    process.exit(1)
  }

  // Load configs
  const configs = loadRlConfigs(tmpGuiRoot)
  console.log(`Loaded ${configs.length} apps with templates`)

  // Filter apps
  const filteredConfigs = appList[0] === 'all'
    ? configs
    : configs.filter(c => appList.includes(c.appId))

  // Build test cases
  const templateIdSet = templateIds.length > 0 ? new Set(templateIds) : null
  const testCases = []
  for (const cfg of filteredConfigs) {
    let templateCount = 0
    let selectedTemplates = cfg.templates
    if (templateIdSet) {
      selectedTemplates = cfg.templates.filter(t => templateIdSet.has(t.id))
    } else if (randomTemplates) {
      function mulberry32(a) {
        return function () {
          a |= 0; a = a + 0x6D2B79F5 | 0
          let t = Math.imul(a ^ a >>> 15, 1 | a)
          t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t
          return ((t ^ t >>> 14) >>> 0) / 4294967296
        }
      }
      const rng = mulberry32(randomSeed + cfg.appId.split('').reduce((s, c) => s + c.charCodeAt(0), 0))
      selectedTemplates = [...cfg.templates].sort(() => rng() - 0.5)
    }
    for (const template of selectedTemplates) {
      if (!templateIdSet && templateCount >= maxTemplatesPerApp) break
      const diff = (template.difficulty || 'unspecified').toLowerCase()
      if (difficultyFilter[0] !== 'all' && !difficultyFilter.includes(diff)) continue
      for (const seed of seeds) {
        testCases.push({
          appId: cfg.appId,
          templateId: template.id,
          difficulty: template.difficulty || 'unspecified',
          seed,
          maxSteps: resolveTaskMaxSteps(template, fallbackMaxSteps, hardMaxSteps),
        })
      }
      templateCount++
    }
  }

  // Sort: hard first, then medium, then easy, then unspecified
  const diffOrder = { hard: 0, medium: 1, easy: 2, unspecified: 3 }
  testCases.sort((a, b) => {
    const orderA = diffOrder[a.difficulty] ?? 3
    const orderB = diffOrder[b.difficulty] ?? 3
    if (orderA !== orderB) return orderA - orderB
    return a.templateId.localeCompare(b.templateId)
  })

  // Cap total tasks if --max-tasks is set
  if (maxTotalTasks > 0 && testCases.length > maxTotalTasks) {
    testCases.length = maxTotalTasks
  }

  // Filter out already completed tasks if resuming
  if (resumed && completedTasks.length > 0) {
    const completedSet = new Set(completedTasks.map(t => `${t.appId}|${t.templateId}|${t.seed}`))
    const originalCount = testCases.length
    testCases = testCases.filter(tc => !completedSet.has(`${tc.appId}|${tc.templateId}|${tc.seed}`))
    const skippedCount = originalCount - testCases.length
    if (skippedCount > 0) {
      console.log(`Skipped ${skippedCount} already completed tasks`)
    }
  }

  console.log(`Total test cases: ${testCases.length}`)
  console.log(`Order: Hard → Medium → Easy → Unspecified`)
  const hardCount = testCases.filter(t => t.difficulty === 'hard').length
  const mediumCount = testCases.filter(t => t.difficulty === 'medium').length
  const easyCount = testCases.filter(t => t.difficulty === 'easy').length
  console.log(`  Hard: ${hardCount} | Medium: ${mediumCount} | Easy: ${easyCount}`)
  console.log('')

  // Create output directory
  if (!fs.existsSync(outputRoot)) {
    fs.mkdirSync(outputRoot, { recursive: true })
  }

  // Run tests with worker pool (auto-scaling, retry, health checks)
  const pool = new WorkerPool(concurrency, baseUrl, outputRoot, adapter)
  const startTime = Date.now()

  let workerIdCounter = 0
  const tasks = testCases.map(tc => () => {
    const workerId = ++workerIdCounter
    return runSingleTaskWithRetry({
      ...tc,
      model,
      adapter,
      baseUrl,
      apiKey,
      outputRoot,
      workerId,
    })
  })

  const results = await pool.runAll(tasks)
  const elapsed = ((Date.now() - startTime) / 1000).toFixed(1)

  // ---------------------------------------------------------------------------
  // Summary — Exclude technical failures from SR calculation
  // ---------------------------------------------------------------------------

  // Technical failure codes that are excluded from SR. Keep this aligned
  // with scripts/qwen3vl4b/eval_qwen3vl.py and online_rollout.py.
  const TECH_FAILURE_CODES = [
    'technical_failure',
    'no_result_file',
    'process_timeout',
    'step_timeout',
    'browser_crash',
    'context_length',
    'http_400',
    'etimedout',
    'json_parse_exhausted',
    'enobufs',
    'econnreset',
  ]
  const NON_TECH_FAILURE_CODES = [
    'stuck',
    'loop_breaker',
    'max_steps_reached',
    'finalcheck_failed',
  ]

  function isTechnicalFailure(r) {
    const text = [r.status, r.failureType, r.stopReason, r.error]
      .filter(Boolean)
      .map(v => String(v).toLowerCase())
      .join(' ')
    if (NON_TECH_FAILURE_CODES.some(code => text.includes(code))) return false
    return TECH_FAILURE_CODES.some(code => text.includes(code))
  }

  const technicalFailures = results.filter(r => isTechnicalFailure(r))
  const validResults = results.filter(r => !isTechnicalFailure(r))

  // Pre-compute tech taxonomy for markdown report
  const techTaxonomy = {}
  for (const tf of technicalFailures) {
    let key = tf.failureType || tf.status || 'unknown'
    if (tf.error) {
      if (tf.error.includes('json_parse_exhausted')) key = 'json_parse_exhausted'
      else if (tf.error.includes('ETIMEDOUT')) key = 'timeout'
      else if (tf.error.includes('ENOBUFS')) key = 'network_buffer'
      else if (tf.error.includes('ECONNRESET')) key = 'connection_reset'
    }
    techTaxonomy[key] = (techTaxonomy[key] || 0) + 1
  }
  const techTaxonomyRows = Object.entries(techTaxonomy)
    .sort((a, b) => b[1] - a[1])
    .map(([k, v]) => `| ${k} | ${v} |`)

  const techFailureDetailLines = technicalFailures.map(tf =>
    `- **${tf.appId}/${tf.templateId}** (${tf.difficulty}): ${tf.error?.slice(0, 120) || tf.status || 'unknown'}`
  )

  console.log('\n========================================')
  console.log('  BENCHMARK RESULTS')
  console.log('========================================')
  console.log(`Completed: ${results.length} tests in ${elapsed}s`)
  console.log(`Concurrency: ${concurrency} workers`)
  console.log(`Avg time/test: ${(parseFloat(elapsed) / results.length).toFixed(1)}s`)
  console.log('')

  // Technical failures — excluded from SR
  if (technicalFailures.length > 0) {
    console.log(`⚠ Technical Failures (EXCLUDED from SR): ${technicalFailures.length}/${results.length}`)
    const techTaxonomy = {}
    for (const tf of technicalFailures) {
      let key = tf.failureType || tf.status || 'unknown'
      if (tf.error) {
        if (tf.error.includes('json_parse_exhausted')) key = 'json_parse_exhausted'
        else if (tf.error.includes('ETIMEDOUT')) key = 'timeout'
        else if (tf.error.includes('ENOBUFS')) key = 'network_buffer'
        else if (tf.error.includes('ECONNRESET')) key = 'connection_reset'
      }
      techTaxonomy[key] = (techTaxonomy[key] || 0) + 1
    }
    for (const [k, v] of Object.entries(techTaxonomy).sort((a, b) => b[1] - a[1])) {
      console.log(`  ${k}: ${v}`)
    }
    console.log('')
  }

  // Valid SR (excluding technical failures)
  const validTotal = validResults.length
  const validSuccess = validResults.filter(r => r.success).length
  const validSR = validTotal > 0 ? ((validSuccess / validTotal) * 100).toFixed(1) : 0
  console.log(`VALID SUCCESS RATE (excl. ${technicalFailures.length} tech failures): ${validSuccess}/${validTotal} (${validSR}%)`)

  // Overall SR (including technical failures as failures)
  const totalSuccess = results.filter(r => r.success).length
  const overallSR = results.length > 0 ? ((totalSuccess / results.length) * 100).toFixed(1) : 0
  console.log(`OVERALL SUCCESS RATE (incl. all): ${totalSuccess}/${results.length} (${overallSR}%)`)
  console.log('')

  // By difficulty — excluding technical failures
  const difficulties = [...new Set(validResults.map(r => r.difficulty || 'unspecified'))]
  console.log('Success Rate by Difficulty (excl. tech failures):')
  for (const diff of difficulties.sort()) {
    const diffResults = validResults.filter(r => (r.difficulty || 'unspecified') === diff)
    const diffSuccess = diffResults.filter(r => r.success).length
    const diffSR = diffResults.length > 0 ? ((diffSuccess / diffResults.length) * 100).toFixed(1) : 0
    const diffTech = technicalFailures.filter(r => (r.difficulty || 'unspecified') === diff).length
    const techNote = diffTech > 0 ? ` (+${diffTech} tech excl)` : ''
    console.log(`  ${diff}: ${diffSuccess}/${diffResults.length} (${diffSR}%)${techNote}`)
  }
  console.log('')

  // By app — excluding technical failures
  console.log('Success Rate by App (excl. tech failures):')
  const apps = [...new Set(validResults.map(r => r.appId))].sort()
  for (const appId of apps) {
    const appResults = validResults.filter(r => r.appId === appId)
    const appSuccess = appResults.filter(r => r.success).length
    const appSR = appResults.length > 0 ? ((appSuccess / appResults.length) * 100).toFixed(1) : 0
    const appTech = technicalFailures.filter(r => r.appId === appId).length
    const techNote = appTech > 0 ? ` (+${appTech} tech excl)` : ''
    const avgSteps = appResults.length > 0
      ? (appResults.reduce((sum, r) => sum + (r.stepCount || 0), 0) / appResults.length).toFixed(1)
      : 0
    console.log(`  ${appId}: ${appSuccess}/${appResults.length} (${appSR}%) avg_steps=${avgSteps}${techNote}`)
  }
  console.log('')

  // Failure taxonomy — non-technical only
  const validFailures = validResults.filter(r => !r.success)
  const failureTypes = {}
  for (const f of validFailures) {
    const type = f.failureType || f.status || 'unknown'
    failureTypes[type] = (failureTypes[type] || 0) + 1
  }
  if (Object.keys(failureTypes).length > 0) {
    console.log('Non-Technical Failure Taxonomy:')
    for (const [type, count] of Object.entries(failureTypes).sort((a, b) => b[1] - a[1])) {
      console.log(`  ${type}: ${count}`)
    }
    console.log('')
  }

  // Detailed results table
  console.log('Detailed Results:')
  console.log('| App | Template | Seed | Status | Reward | Steps | Duration(s) | Note |')
  console.log('| --- | --- | ---: | --- | ---: | ---: | ---: | --- |')
  for (const r of results) {
    let status = r.success ? 'OK' : 'FAIL'
    let note = ''
    if (isTechnicalFailure(r)) {
      note = 'TECH (excl from SR)'
    }
    console.log(`| ${r.appId} | ${r.templateId} | ${r.seed} | ${status} | ${r.rewardTotal} | ${r.stepCount} | ${r.duration || 0} | ${note} |`)
  }

  // ---------------------------------------------------------------------------
  // Calculate performance metrics (before building summary)
  // ---------------------------------------------------------------------------
  const validRewards = validResults.map(r => r.rewardTotal || 0)
  const maxPossibleReward = 100
  const avgReward = validRewards.length > 0 ? (validRewards.reduce((a, b) => a + b, 0) / validRewards.length) : 0
  const normalizedRLScore = maxPossibleReward > 0 ? parseFloat(((avgReward / maxPossibleReward) * 100).toFixed(1)) : 0

  const validSteps = validResults.map(r => r.stepCount || 0)
  const avgSteps = validSteps.length > 0 ? parseFloat((validSteps.reduce((a, b) => a + b, 0) / validSteps.length).toFixed(1)) : 0

  const resultMaxSteps = result => {
    const value = Number(result.maxSteps)
    return Number.isInteger(value) && value > 0 ? value : fallbackMaxSteps
  }
  const maxStepsLimits = [...new Set(validResults.map(resultMaxSteps))].sort((a, b) => a - b)
  const minStepsLimit = maxStepsLimits[0] ?? fallbackMaxSteps
  const maxStepsLimit = maxStepsLimits.at(-1) ?? fallbackMaxSteps
  const maxStepsDisplay = minStepsLimit === maxStepsLimit ? String(maxStepsLimit) : `${minStepsLimit}-${maxStepsLimit}`
  const timeoutCount = validResults.filter(r => r.stepCount >= resultMaxSteps(r) || (r.stopReason && r.stopReason.includes('max_steps'))).length
  const stuckCount = validResults.filter(r => r.stopReason && r.stopReason.includes('stuck')).length
  const timeoutStuckRate = validResults.length > 0 ? parseFloat(((timeoutCount + stuckCount) / validResults.length * 100).toFixed(1)) : 0

  // ---------------------------------------------------------------------------
  // Save results
  // ---------------------------------------------------------------------------

  const summary = {
    batchId,
    timestamp: new Date().toISOString(),
    model,
    concurrency,
    baseUrl,
    seeds,
    resumed,
    previousBatchId,
    totalTests: results.length,
    validTests: validResults.length,
    technicalFailures: technicalFailures.length,
    overallSR: parseFloat(overallSR) / 100,
    validSR: parseFloat(validSR) / 100,
    totalSuccess,
    totalFailures: results.length - totalSuccess,
    normalizedRLScore,
    avgSteps,
    avgReward: parseFloat(avgReward.toFixed(2)),
    maxPossibleReward,
    timeoutStuckRate,
    timeoutCount,
    stuckCount,
    maxStepsLimit,
    maxStepsPolicy: {
      source: 'task.rewardSpec.maxSteps',
      fallbackMaxSteps,
      hardMaxSteps,
      observedLimits: maxStepsLimits,
      minimumObservedLimit: minStepsLimit,
      maximumObservedLimit: maxStepsLimit,
    },
    technicalFailureBreakdown: Object.fromEntries(
      Object.entries(
        technicalFailures.reduce((acc, tf) => {
          let key = tf.failureType || tf.status || 'unknown'
          if (tf.error) {
            if (tf.error.includes('json_parse_exhausted')) key = 'json_parse_exhausted'
            else if (tf.error.includes('ETIMEDOUT')) key = 'timeout'
            else if (tf.error.includes('ENOBUFS')) key = 'network_buffer'
            else if (tf.error.includes('ECONNRESET')) key = 'connection_reset'
          }
          acc[key] = (acc[key] || 0) + 1
          return acc
        }, {})
      ).sort((a, b) => b[1] - a[1])
    ),
    technicalFailureDetails: technicalFailures.map(tf => ({
      appId: tf.appId,
      templateId: tf.templateId,
      difficulty: tf.difficulty,
      error: tf.error || '',
      status: tf.status,
      failureType: tf.failureType,
      stopReason: tf.stopReason,
      duration: tf.duration,
    })),
    summaryByDifficulty: difficulties.map(diff => {
      const diffResults = validResults.filter(r => (r.difficulty || 'unspecified') === diff)
      const diffSuccess = diffResults.filter(r => r.success).length
      const diffTech = technicalFailures.filter(r => (r.difficulty || 'unspecified') === diff).length
      return {
        difficulty: diff,
        success: diffSuccess,
        total: diffResults.length,
        technicalFailures: diffTech,
        successRate: diffResults.length > 0 ? diffSuccess / diffResults.length : 0,
      }
    }),
    summaryByApp: apps.map(appId => {
      const appResults = validResults.filter(r => r.appId === appId)
      const appSuccess = appResults.filter(r => r.success).length
      const appTech = technicalFailures.filter(r => r.appId === appId).length
      return {
        app: appId,
        success: appSuccess,
        total: appResults.length,
        technicalFailures: appTech,
        successRate: appResults.length > 0 ? appSuccess / appResults.length : 0,
        avgSteps: appResults.reduce((sum, r) => sum + (r.stepCount || 0), 0) / appResults.length,
        avgReward: appResults.reduce((sum, r) => sum + (r.rewardTotal || 0), 0) / appResults.length,
      }
    }),
    failureTaxonomy: failureTypes,
    results,
  }

  const summaryPath = path.join(outputRoot, `summary-${batchId}.json`)
  fs.writeFileSync(summaryPath, JSON.stringify(summary, null, 2))
  console.log(`\nResults saved to: ${summaryPath}`)

  // Also save batch-level summary
  const batchSummaryPath = path.join(outputRoot, 'summary.json')
  fs.writeFileSync(batchSummaryPath, JSON.stringify(summary, null, 2))
  console.log(`Batch summary: ${batchSummaryPath}`)

  console.log('\n========================================')
  console.log('  Performance Metrics Summary')
  console.log('========================================')
  console.log(`  Success Rate (SR):        ${validSR}% (${validSuccess}/${validTotal})`)
  console.log(`  Normalized RL Score:      ${normalizedRLScore}% (avg_reward=${avgReward.toFixed(2)}/${maxPossibleReward})`)
  console.log(`  Avg Steps:                ${avgSteps} (task limits=${maxStepsDisplay})`)
  console.log(`  Timeout/Stuck Rate:       ${timeoutStuckRate}% (timeout=${timeoutCount}, stuck=${stuckCount})`)
  console.log('========================================\n')

  // =========================================================================
  // Generate markdown report
  // =========================================================================
  const mdPath = path.join(outputRoot, `report-${batchId}.md`)
  const mdLines = [
    `# Qwen VL Concurrent Benchmark Report`,
    ``,
    `## Configuration`,
    ``,
    `- Model: \`${model}\``,
    `- Concurrency: ${concurrency}`,
    `- Base URL: \`${baseUrl}\``,
    `- Seeds: ${seeds.join(', ')}`,
    `- Total Tests: ${results.length}`,
    `- Elapsed: ${elapsed}s`,
    `- Avg Time/Test: ${(parseFloat(elapsed) / results.length).toFixed(1)}s`,
    ``,
  ]

  if (technicalFailures.length > 0) {
    mdLines.push(
      `## Technical Failures (EXCLUDED from SR)`,
      ``,
      `**${technicalFailures.length}/${results.length}** tests were excluded due to technical failures (not model capability issues)`,
      ``,
      `| Technical Failure Type | Count |`,
      `| --- | ---: |`,
      ...techTaxonomyRows,
      ``,
      `### Technical Failure Details`,
      ``,
      ...techFailureDetailLines,
      ``,
    )
  }

  mdLines.push(
    `## Overall Success Rate`,
    ``,
    `**Valid SR (excl. ${technicalFailures.length} tech failures): ${validSR}%** (${validSuccess}/${validTotal})`,
    ``,
    `**Overall SR (incl. all): ${overallSR}%** (${totalSuccess}/${results.length})`,
    ``,
    `## Performance Metrics`,
    ``,
    `| Metric | Value | Detail |`,
    `| --- | ---: | --- |`,
    `| Success Rate (SR) | ${validSR}% | ${validSuccess}/${validTotal} |`,
    `| Normalized RL Score | ${normalizedRLScore}% | avg_reward=${avgReward.toFixed(2)}/${maxPossibleReward} |`,
    `| Avg Steps | ${avgSteps} | task limits=${maxStepsDisplay} |`,
    `| Timeout/Stuck Rate | ${timeoutStuckRate}% | timeout=${timeoutCount}, stuck=${stuckCount} |`,
    ``,
    `## By Difficulty (excl. tech failures)`,
    ``,
    `| Difficulty | Success | Total | SR | Tech Excl |`,
    `| --- | ---: | ---: | ---: | ---: |`,
    ...difficulties.map(diff => {
      const diffResults = validResults.filter(r => (r.difficulty || 'unspecified') === diff)
      const diffSuccess = diffResults.filter(r => r.success).length
      const diffSR = diffResults.length > 0 ? ((diffSuccess / diffResults.length) * 100).toFixed(1) : 0
      const diffTech = technicalFailures.filter(r => (r.difficulty || 'unspecified') === diff).length
      return `| ${diff} | ${diffSuccess} | ${diffResults.length} | ${diffSR}% | ${diffTech} |`
    }),
    ``,
    `## By App (excl. tech failures)`,
    ``,
    `| App | Success | Total | SR | Avg Steps | Avg Reward | Tech Excl |`,
    `| --- | ---: | ---: | ---: | ---: | ---: | ---: |`,
    ...apps.map(appId => {
      const appResults = validResults.filter(r => r.appId === appId)
      const appSuccess = appResults.filter(r => r.success).length
      const appSR = appResults.length > 0 ? ((appSuccess / appResults.length) * 100).toFixed(1) : 0
      const avgSteps = (appResults.reduce((sum, r) => sum + (r.stepCount || 0), 0) / appResults.length).toFixed(1)
      const avgReward = (appResults.reduce((sum, r) => sum + (r.rewardTotal || 0), 0) / appResults.length).toFixed(2)
      const appTech = technicalFailures.filter(r => r.appId === appId).length
      return `| ${appId} | ${appSuccess} | ${appResults.length} | ${appSR}% | ${avgSteps} | ${avgReward} | ${appTech} |`
    }),
    ``,
  )

  // Add difficulty-specific SR to conclusion
  if (difficulties.includes('easy')) {
    const easyResults = validResults.filter(r => r.difficulty === 'easy')
    const easySuccess = easyResults.filter(r => r.success).length
    const easySR = easyResults.length > 0 ? ((easySuccess / easyResults.length) * 100).toFixed(1) : 0
    mdLines.push(`- **Easy tasks**: ${easySR}% (${easySuccess}/${easyResults.length})`)
  }
  if (difficulties.includes('medium')) {
    const mediumResults = validResults.filter(r => r.difficulty === 'medium')
    const mediumSuccess = mediumResults.filter(r => r.success).length
    const mediumSR = mediumResults.length > 0 ? ((mediumSuccess / mediumResults.length) * 100).toFixed(1) : 0
    mdLines.push(`- **Medium tasks**: ${mediumSR}% (${mediumSuccess}/${mediumResults.length})`)
  }
  if (difficulties.includes('hard')) {
    const hardResults = validResults.filter(r => r.difficulty === 'hard')
    const hardSuccess = hardResults.filter(r => r.success).length
    const hardSR = hardResults.length > 0 ? ((hardSuccess / hardResults.length) * 100).toFixed(1) : 0
    mdLines.push(`- **Hard tasks**: ${hardSR}% (${hardSuccess}/${hardResults.length})`)
  }

  mdLines.push(
    ``,
    `### Key Findings`,
    ``,
    parseFloat(validSR) >= 70 ? `- Model performs well on most valid tasks` : `- Model struggles with complex multi-step tasks`,
    `- Concurrent execution with ${concurrency} workers completed successfully`,
    `- Total execution time: ${elapsed}s`,
    `- JSON parse retry mechanism (max 10 retries) was active`,
    `- ${technicalFailures.length} technical failures were excluded from the valid SR calculation`,
    ``,
    `*Generated: ${new Date().toISOString()}*`,
  )

  fs.writeFileSync(mdPath, mdLines.join('\n'))
  console.log(`Report: ${mdPath}`)

  console.log('\n========================================')
  console.log('  Benchmark Complete')
  console.log('========================================')
  clearInterval(memMonitor)
  } catch (mainErr) {
    const msg = `[MAIN CRASH] ${mainErr?.message || mainErr}\n${mainErr?.stack || ''}`
    console.error(msg)
    try { fs.appendFileSync(path.join(tmpGuiRoot, 'benchmark-crash.log'), `${new Date().toISOString()} ${msg}\n`) } catch {}
    clearInterval(memMonitor)
    process.exitCode = 1
  }
})()
