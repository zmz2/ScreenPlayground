import {
  normalizeActionEnvelope,
  normalizeObservation,
  OBSERVATION_SCHEMA_VERSION,
  ACTION_SCHEMA_VERSION,
} from './protocol.mjs'
import {
  buildExtraHeadersFromEnv,
  pickEnvFirst,
  postJson,
  sleep,
} from './shared.mjs'

function toNumber(value, fallback) {
  const num = Number(value)
  return Number.isFinite(num) ? num : fallback
}

function resolveEndpoint(baseUrl, pathname = '/next-action') {
  const base = String(baseUrl || '').trim()
  if (!base) throw new Error('missing_gui_agent_http_base_url')
  return new URL(pathname, base).toString()
}

function safeJsonLog(value, maxLen = 8000) {
  try {
    const s = JSON.stringify(value)
    return s.length > maxLen ? s.slice(0, maxLen) + '...(truncated)' : s
  } catch {
    return '(serialization_failed)'
  }
}

export class HttpAgentAdapter {
  constructor({
    baseUrl = pickEnvFirst(['GUI_AGENT_HTTP_BASE_URL'], ''),
    pathname = pickEnvFirst(['GUI_AGENT_HTTP_PATH'], '/next-action'),
    timeoutMs = toNumber(process.env.GUI_AGENT_HTTP_TIMEOUT_MS, 30_000),
    retries = toNumber(process.env.GUI_AGENT_HTTP_RETRIES, 1),
    authToken = pickEnvFirst(['GUI_AGENT_HTTP_AUTH_TOKEN'], ''),
    headers = {},
    seed = process.env.GUI_AGENT_SEED || '',
    logger = null,
  } = {}) {
    this.baseUrl = baseUrl
    this.pathname = pathname
    this.timeoutMs = Math.max(1_000, Number(timeoutMs) || 30_000)
    this.retries = Math.max(0, Number(retries) || 0)
    this.authToken = authToken
    this.seed = String(seed ?? '').trim()
    this.headers = {
      ...buildExtraHeadersFromEnv('GUI_AGENT_HTTP_HEADERS'),
      ...(headers && typeof headers === 'object' ? headers : {}),
    }
    this.kind = 'http'
    this.logger = logger
  }

  async log(type, payload) {
    if (this.logger && typeof this.logger.log === 'function') {
      try {
        await this.logger.log(type, payload)
      } catch {
        // Logger failure should not crash the agent
      }
    }
  }

  async nextAction({ observation, signal } = {}) {
    const endpoint = resolveEndpoint(this.baseUrl, this.pathname)
    const obs = normalizeObservation(observation || {})
    const stepNumber = obs.recent_steps?.length || 0

    const requestBody = {
      schema_version: OBSERVATION_SCHEMA_VERSION,
      expect_action_schema: ACTION_SCHEMA_VERSION,
      seed: this.seed,
      observation: obs,
    }

    // ── Log full observation snapshot ──
    await this.log('agent_observation_full', {
      step_number: stepNumber,
      run_id: obs.run_id,
      app_id: obs.app_id,
      schema_version: obs.schema_version,
      task: obs.task,
      viewport: obs.viewport,
      scroll: obs.scroll,
      screenshot_path: obs.screenshot_path,
      screenshot_base64_length: obs.screenshot_base64 ? obs.screenshot_base64.length : 0,
      recent_steps: obs.recent_steps,
    })

    // ── Log full API request ──
    await this.log('agent_api_request', {
      step_number: stepNumber,
      endpoint,
      auth_token_present: !!this.authToken,
      extra_headers: this.headers,
      request_body_schema_version: OBSERVATION_SCHEMA_VERSION,
      request_body_expect_action_schema: ACTION_SCHEMA_VERSION,
      request_body_observation: safeJsonLog(obs, 8000),
      has_image: !!obs.screenshot_base64,
      image_base64_length: obs.screenshot_base64 ? obs.screenshot_base64.length : 0,
    })

    let lastError = ''
    for (let attempt = 0; attempt <= this.retries; attempt += 1) {
      const requestStartMs = Date.now()
      try {
        const outboundHeaders = {
          ...this.headers,
        }
        if (this.authToken) {
          outboundHeaders.Authorization = `Bearer ${this.authToken}`
        }

        const { response, data, text } = await postJson({
          url: endpoint,
          timeoutMs: this.timeoutMs,
          parentSignal: signal,
          headers: outboundHeaders,
          body: requestBody,
        })

        const requestDurationMs = Date.now() - requestStartMs

        // ── Log full API response ──
        await this.log('agent_api_response', {
          step_number: stepNumber,
          attempt: attempt,
          endpoint,
          http_status: response.status,
          http_status_text: response.statusText,
          ok: response.ok,
          request_duration_ms: requestDurationMs,
          raw_response_text: text,
          response_data: safeJsonLog(data, 12000),
        })

        if (!response.ok) {
          throw new Error(`http_adapter_status_${response.status}:${text.slice(0, 300)}`)
        }

        // ── Log raw response parsed ──
        await this.log('agent_parsed_json', {
          step_number: stepNumber,
          attempt: attempt,
          raw_parsed_json: data,
        })

        const envelope = normalizeActionEnvelope(data, { allowFinish: true })

        // ── Log normalized action ──
        await this.log('agent_normalized_action', {
          step_number: stepNumber,
          attempt: attempt,
          raw_input: data,
          normalized_action: envelope.action,
          normalized_schema_version: envelope.schema_version,
          reasoning: envelope.reasoning,
          warnings: envelope.warnings,
        })

        // ── Log final selected action ──
        await this.log('agent_final_action', {
          step_number: stepNumber,
          adapter: this.kind,
          endpoint,
          schema_version: envelope.schema_version,
          action: envelope.action,
          reasoning: envelope.reasoning,
          warnings: envelope.warnings,
          total_attempts: attempt + 1,
        })

        return {
          adapter: this.kind,
          endpoint,
          schema_version: envelope.schema_version,
          action: envelope.action,
          reasoning: envelope.reasoning,
          warnings: envelope.warnings,
          raw_response: data,
        }
      } catch (error) {
        lastError = String(error?.message || error)

        // ── Log request error ──
        await this.log('agent_request_error', {
          step_number: stepNumber,
          attempt: attempt,
          error: lastError,
          request_duration_ms: Date.now() - requestStartMs,
        })

        if (attempt < this.retries) {
          await sleep(220 * (attempt + 1))
          continue
        }
      }
    }

    await this.log('agent_all_retries_exhausted', {
      step_number: stepNumber,
      adapter: this.kind,
      endpoint,
      last_error: lastError,
    })

    throw new Error(`http_next_action_failed:${lastError}`)
  }
}

