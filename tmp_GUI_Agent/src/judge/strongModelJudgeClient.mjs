import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  applyJudgeReward,
  normalizeJudgeEvidence,
  normalizeJudgeEvidenceSelection,
  normalizeJudgeResult,
  selectJudgeEvidence,
  JUDGE_SCHEMA_VERSION,
} from './schema.mjs'
import {
  ensureChatCompletionsEndpoint,
  extractTextContent,
  parseJsonFromText,
  pickEnvFirst,
  postJson,
  sleep,
} from '../agentAdapters/shared.mjs'

function toNumber(value, fallback) {
  const num = Number(value)
  return Number.isFinite(num) ? num : fallback
}

function asString(value, fallback = '') {
  if (typeof value !== 'string') return fallback
  const out = value.trim()
  return out || fallback
}

function normalizeProvider(providerRaw = '') {
  const key = String(providerRaw || '').trim().toLowerCase()
  if (!key) return 'openai_compatible'
  if (['openai', 'openai-compatible', 'openai_compatible'].includes(key)) return 'openai_compatible'
  if (['dashscope', 'qwen'].includes(key)) return 'dashscope'
  return key
}

function resolveProviderDefaults(provider) {
  const normalized = normalizeProvider(provider)
  if (normalized === 'dashscope') {
    return {
      provider: 'dashscope',
      endpoint: pickEnvFirst(
        ['GUI_JUDGE_ENDPOINT', 'GUI_JUDGE_DASHSCOPE_ENDPOINT'],
        'https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions',
      ),
      apiKey: pickEnvFirst(['GUI_JUDGE_API_KEY', 'DASHSCOPE_API_KEY'], ''),
    }
  }

  return {
    provider: 'openai_compatible',
    endpoint: pickEnvFirst(
      ['GUI_JUDGE_ENDPOINT', 'OPENAI_BASE_URL'],
      'https://api.openai.com/v1/chat/completions',
    ),
    apiKey: pickEnvFirst(['GUI_JUDGE_API_KEY', 'OPENAI_API_KEY'], ''),
  }
}

async function toImageDataUrl(rawScreenshot = null, cwd = process.cwd()) {
  if (!rawScreenshot || typeof rawScreenshot !== 'object') return ''
  const base64 = asString(rawScreenshot.base64 || '')
  const mimeType = asString(rawScreenshot.mime_type || 'image/png', 'image/png')
  if (base64) return `data:${mimeType};base64,${base64}`

  const rawPath = asString(rawScreenshot.path || '')
  if (!rawPath) return ''

  const absPath = path.isAbsolute(rawPath) ? rawPath : path.resolve(cwd, rawPath)
  const content = await fs.readFile(absPath).catch(() => null)
  if (!content) return ''
  return `data:${mimeType};base64,${content.toString('base64')}`
}

function summarizeSteps(steps = []) {
  return (Array.isArray(steps) ? steps : []).slice(-12).map(step => ({
    step: step.step,
    action: step.action?.type || '',
    route: step.route || '',
    reward_delta: step.reward_delta || 0,
    reward_total: step.reward_total || 0,
  }))
}

function normalizeRubric(rawRubric) {
  if (Array.isArray(rawRubric)) {
    return rawRubric
      .map(item => asString(item))
      .filter(Boolean)
  }
  if (typeof rawRubric === 'string') {
    return rawRubric
      .split('\n')
      .map(line => line.trim())
      .filter(Boolean)
  }
  return []
}

function buildJudgePrompt({ evidence, rubric, passThreshold, evidenceFields }) {
  const lines = [
    'You are a rollout judge for GUI agent trajectories.',
    'Evaluate whether the task is completed according to rubric.',
    `Pass threshold: ${passThreshold}`,
    `Evidence fields: ${JSON.stringify(evidenceFields || [])}`,
    '',
    `Task instruction: ${evidence.task_instruction || 'N/A'}`,
    `Collect app state: ${JSON.stringify(evidence.collect_app_state || {})}`,
    `Recent steps: ${JSON.stringify(summarizeSteps(evidence.recent_steps))}`,
    `Rubric: ${JSON.stringify(rubric)}`,
    '',
    'Output only one JSON object with keys:',
    '{"passed":boolean,"score":0..1,"reason":"...","matched_criteria":["..."],"missed_criteria":["..."],"confidence":0..1}',
  ]
  return lines.join('\n')
}

function makeErrorResult(errorMessage = '', { passThreshold = 0.7 } = {}) {
  return normalizeJudgeResult({
    passed: false,
    score: 0,
    reason: `judge_error:${errorMessage || 'unknown'}`,
    matched_criteria: [],
    missed_criteria: ['judge_failed'],
    confidence: 0,
  }, { passThreshold })
}

function safeJsonLog(value, maxLen = 8000) {
  try {
    const s = JSON.stringify(value)
    return s.length > maxLen ? s.slice(0, maxLen) + '...(truncated)' : s
  } catch {
    return '(serialization_failed)'
  }
}

export class StrongModelJudgeClient {
  constructor({
    provider = process.env.GUI_JUDGE_PROVIDER || 'openai_compatible',
    model = process.env.GUI_JUDGE_MODEL || '',
    endpoint = '',
    apiKey = '',
    timeoutMs = toNumber(process.env.GUI_JUDGE_TIMEOUT_MS, 90_000),
    retries = toNumber(process.env.GUI_JUDGE_RETRIES, 1),
    temperature = toNumber(process.env.GUI_JUDGE_TEMPERATURE, 0),
    cwd = process.cwd(),
    logger = null,
  } = {}) {
    const defaults = resolveProviderDefaults(provider)

    this.provider = defaults.provider
    this.endpoint = ensureChatCompletionsEndpoint(endpoint || defaults.endpoint)
    this.apiKey = asString(apiKey || defaults.apiKey, '')
    this.model = asString(model || process.env.OPENAI_MODEL || process.env.QWEN_MODEL || 'gpt-4.1', 'gpt-4.1')
    this.timeoutMs = Math.max(3_000, Number(timeoutMs) || 90_000)
    this.retries = Math.max(0, Number(retries) || 0)
    this.temperature = Number.isFinite(temperature) ? temperature : 0
    this.cwd = cwd
    this.logger = logger
  }

  async log(type, payload) {
    if (this.logger && typeof this.logger.log === 'function') {
      try {
        await this.logger.log(type, payload)
      } catch {
        // Logger failure should not crash the judge
      }
    }
  }

  async judgeRollout({
    rolloutEvidence = {},
    judgeConfig = {},
    signal,
  } = {}) {
    const passThreshold = toNumber(judgeConfig.pass_threshold ?? judgeConfig.passThreshold, 0.7)
    const rewardOnPass = toNumber(judgeConfig.reward_on_pass ?? judgeConfig.rewardOnPass, 0)
    const rewardOnFail = toNumber(judgeConfig.reward_on_fail ?? judgeConfig.rewardOnFail, 0)
    const rubric = normalizeRubric(judgeConfig.rubric || [])
    const trigger = asString(judgeConfig.trigger || 'finish', 'finish')
    const evidenceFields = normalizeJudgeEvidenceSelection(judgeConfig.evidence || [])

    const normalizedEvidence = normalizeJudgeEvidence(rolloutEvidence, {
      taskInstruction: judgeConfig.task_instruction || judgeConfig.taskInstruction || '',
    })
    const evidence = selectJudgeEvidence(normalizedEvidence, evidenceFields)

    // ── Log judge evidence ──
    await this.log('judge_evidence', {
      task_instruction: evidence.task_instruction || '',
      collect_app_state: safeJsonLog(evidence.collect_app_state, 8000),
      recent_steps: summarizeSteps(evidence.recent_steps),
      final_screenshot_path: evidence.final_screenshot?.path || '',
      root_screenshot_path: evidence.root_screenshot?.path || '',
    })

    if (!this.apiKey) {
      const result = applyJudgeReward(
        makeErrorResult('missing_gui_judge_api_key', { passThreshold }),
        { rewardOnPass, rewardOnFail },
      )
      return {
        ...result,
        provider: this.provider,
        model: this.model,
        trigger,
        evidence_fields: evidenceFields,
      }
    }

    const promptText = buildJudgePrompt({
      evidence,
      rubric,
      passThreshold,
      evidenceFields: evidenceFields.length > 0 ? evidenceFields : null,
    })
    const [finalImage, rootImage] = await Promise.all([
      toImageDataUrl(evidence.final_screenshot, this.cwd),
      toImageDataUrl(evidence.root_screenshot, this.cwd),
    ])

    const userContent = [{ type: 'text', text: promptText }]
    if (rootImage) {
      userContent.push({ type: 'text', text: 'Root screenshot:' })
      userContent.push({ type: 'image_url', image_url: { url: rootImage } })
    }
    if (finalImage) {
      userContent.push({ type: 'text', text: 'Final screenshot:' })
      userContent.push({ type: 'image_url', image_url: { url: finalImage } })
    }

    // ── Log judge prompt ──
    await this.log('judge_prompt', {
      provider: this.provider,
      model: this.model,
      endpoint: this.endpoint,
      temperature: this.temperature,
      pass_threshold: passThreshold,
      rubric,
      evidence_fields: evidenceFields,
      prompt_text: promptText,
      prompt_length: promptText.length,
      has_final_image: !!finalImage,
      has_root_image: !!rootImage,
      final_image_data_url_length: finalImage.length,
      root_image_data_url_length: rootImage.length,
      request_payload: {
        model: this.model,
        temperature: this.temperature,
        messages: [
          {
            role: 'system',
            content: 'You are a strict evaluator. Return JSON only.',
          },
          {
            role: 'user',
            content: userContent,
          },
        ],
      },
    })

    let lastError = ''
    for (let attempt = 0; attempt <= this.retries; attempt += 1) {
      const requestStartMs = Date.now()
      try {
        const { response, data, text: rawResponseText } = await postJson({
          url: this.endpoint,
          timeoutMs: this.timeoutMs,
          parentSignal: signal,
          headers: {
            Authorization: `Bearer ${this.apiKey}`,
          },
          body: {
            model: this.model,
            temperature: this.temperature,
            messages: [
              {
                role: 'system',
                content: 'You are a strict evaluator. Return JSON only.',
              },
              {
                role: 'user',
                content: userContent,
              },
            ],
          },
        })

        const requestDurationMs = Date.now() - requestStartMs

        // ── Log judge API response ──
        await this.log('judge_api_response', {
          attempt: attempt,
          provider: this.provider,
          model: this.model,
          http_status: response.status,
          http_status_text: response.statusText,
          ok: response.ok,
          request_duration_ms: requestDurationMs,
          raw_response_text: rawResponseText,
          response_data: safeJsonLog(data, 12000),
          response_usage: data?.usage ?? null,
        })

        if (!response.ok) {
          throw new Error(`judge_http_${response.status}:${JSON.stringify(data)}`)
        }

        const content = extractTextContent(data?.choices?.[0]?.message?.content)
        const parsed = parseJsonFromText(content)

        // ── Log judge parsed output ──
        await this.log('judge_parsed_output', {
          attempt: attempt,
          raw_content: content,
          raw_content_length: content.length,
          parsed_json: parsed,
        })

        if (!parsed || typeof parsed !== 'object') {
          throw new Error(`invalid_judge_json:${content.slice(0, 240)}`)
        }

        const normalized = normalizeJudgeResult(parsed, { passThreshold })
        const withReward = applyJudgeReward(normalized, { rewardOnPass, rewardOnFail })

        // ── Log judge final result ──
        await this.log('judge_final_result', {
          attempt: attempt,
          passed: normalized.passed,
          score: normalized.score,
          reason: normalized.reason,
          matched_criteria: normalized.matched_criteria,
          missed_criteria: normalized.missed_criteria,
          confidence: normalized.confidence,
          reward_delta: withReward.reward_delta,
          reward_total: withReward.reward_total,
        })

        return {
          ...withReward,
          schema_version: JUDGE_SCHEMA_VERSION,
          trigger,
          provider: this.provider,
          model: this.model,
          raw_text: content,
          rubric,
          pass_threshold: passThreshold,
          evidence_fields: evidenceFields,
        }
      } catch (error) {
        lastError = String(error?.message || error)

        // ── Log judge error ──
        await this.log('judge_error', {
          attempt: attempt,
          error: lastError,
          request_duration_ms: Date.now() - requestStartMs,
        })

        if (attempt < this.retries) {
          await sleep(350 * (attempt + 1))
          continue
        }
      }
    }

    // ── Log judge all retries exhausted ──
    await this.log('judge_all_retries_exhausted', {
      provider: this.provider,
      model: this.model,
      last_error: lastError,
    })

    const fail = applyJudgeReward(makeErrorResult(lastError, { passThreshold }), {
      rewardOnPass,
      rewardOnFail,
    })

    return {
      ...fail,
      schema_version: JUDGE_SCHEMA_VERSION,
      trigger,
      provider: this.provider,
      model: this.model,
      raw_text: '',
      rubric,
      pass_threshold: passThreshold,
      evidence_fields: evidenceFields,
    }
  }
}

export function createStrongModelJudgeClient(config = {}) {
  return new StrongModelJudgeClient(config)
}

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

export const JUDGE_MODULE_DIR = __dirname
