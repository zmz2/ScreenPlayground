export function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms))
}

export function extractTextContent(content) {
  if (typeof content === 'string') return content
  if (Array.isArray(content)) {
    return content
      .map(item => {
        if (typeof item === 'string') return item
        if (item && typeof item.text === 'string') return item.text
        if (item && typeof item.output_text === 'string') return item.output_text
        return ''
      })
      .filter(Boolean)
      .join('\n')
  }
  if (content && typeof content === 'object') {
    if (typeof content.text === 'string') return content.text
    if (typeof content.output_text === 'string') return content.output_text
  }
  return ''
}

/**
 * Repair common JSON formatting issues from VL models:
 * - "x": 138, 642 -> "x": 138, "y": 642 (missing "y" key)
 * - "startX": 100, 200 -> "startX": 100, "startY": 200
 * - "endX": 100, 200 -> "endX": 100, "endY": 200
 * - "x": [572, 843] -> "x": 572 (array instead of single value)
 * - "y=" -> "y": (typo in key-value separator)
 */
function repairMalformedJson(text = '') {
  let result = String(text || '')
  
  // Fix: array coordinates -> first element (VLM outputs [x1, x2] instead of single value)
  result = result.replace(/"(x|y|startX|startY|endX|endY|deltaX|deltaY|ms|steps)"\s*:\s*\[\s*(\d+)[^\]]*\]/gi, '"$1": $2')
  result = result.replace(/:\s*\[\s*(\d+)[^\]]*\]/g, ': $1')
  
  // Fix: "x": 138, 642 -> "x": 138, "y": 642
  result = result.replace(/("x"\s*:\s*\d+)\s*,\s*(\d+)/g, '$1, "y": $2')
  result = result.replace(/("startX"\s*:\s*\d+)\s*,\s*(\d+)/g, '$1, "startY": $2')
  result = result.replace(/("endX"\s*:\s*\d+)\s*,\s*(\d+)/g, '$1, "endY": $2')
  
  // Fix: "key"=value or "key" = value -> "key": value
  result = result.replace(/([,{]\s*)"(\w+)="/g, '$1"$2": ')
  result = result.replace(/([,{]\s*)"(\w+)"\s*=\s*/g, '$1"$2": ')
  result = result.replace(/,\s*(x|y|startX|startY|endX|endY|deltaX|deltaY|ms|steps)\s*=\s*(\d+)/gi, ', "$1": $2')
  
  // Fix: empty values -> 0
  result = result.replace(/"(x|y|startX|startY|endX|endY|deltaX|deltaY|ms|steps)"\s*:\s*([,}])/gi, '"$1": 0$2')
  
  // Fix: string numbers -> numeric
  result = result.replace(/:\s*"\s*(\d+)\s*"(?=\s*[,}])/g, ': $1')
  
  // Fix: trailing ] or ) after numbers
  result = result.replace(/(\d+)\s*\]/g, '$1')
  result = result.replace(/(\d+)\s*\)/g, '$1')
  
  // Fix: unescaped quotes in string values (common in reasoning fields)
  result = result.replace(/:\s*"([^"]*?)([\s,}\]])(?=\s*[}\]])/g, (match, value, ending) => {
    try {
      JSON.parse('"' + value + '"')
      return match
    } catch {
      return `: "${value.replace(/"/g, '\\"')}"${ending}`
    }
  })
  
  // Fix: missing comma between key-value pairs
  result = result.replace(/(\d)\s*\n\s*"/g, '$1, "')
  result = result.replace(/}\s*{/g, '},{')
  
  // Fix: y=" -> y": (common VLM typo)
  result = result.replace(/"y="\s*(\d+)/g, '"y": $1')
  result = result.replace(/([xyst])="\s*(\d+)/g, '$1": $2')
  
  return result
}

function tryExtractActionFromText(text = '') {
  const raw = String(text || '')
  const typeMatch = raw.match(/"type"\s*[:=]\s*["']?(click|input|drag|scroll|press|wait|finish)["']?/i)
  if (!typeMatch) return null
  const actionType = typeMatch[1].toLowerCase()
  const action = { type: actionType }

  const numFields = ['x', 'y', 'startX', 'startY', 'endX', 'endY', 'deltaX', 'deltaY', 'ms', 'steps']
  for (const field of numFields) {
    const m = raw.match(new RegExp(`"${field}"\\s*[:=]\\s*["']?(\\d+)["']?`, 'i'))
      || raw.match(new RegExp(`"${field}=["']?(\\d+)["']?`, 'i'))
    if (m) action[field] = Number(m[1])
  }

  const textMatch = raw.match(/"text"\s*[:=]\s*"([^"]*)"/)
  if (textMatch) action.text = textMatch[1]

  const keyMatch = raw.match(/"key"\s*[:=]\s*"([^"]*)"/)
  if (keyMatch) action.key = keyMatch[1]

  const statusMatch = raw.match(/"status"\s*[:=]\s*"?(success|failed)"?/i)
  if (statusMatch) action.status = statusMatch[1].toLowerCase()

  const targetMatch = raw.match(/"target"\s*[:=]\s*"([^"]*)"/)
  if (targetMatch) action.target = targetMatch[1]

  const reasonMatch = raw.match(/"reason"\s*[:=]\s*"([^"]*)"/)
  if (reasonMatch) action.reason = reasonMatch[1]

  let reasoning = ''
  const reasoningMatch = raw.match(/"reasoning"\s*[:=]\s*"((?:[^"\\]|\\.)*)"/)
  if (reasoningMatch) {
    try { reasoning = JSON.parse('"' + reasoningMatch[1] + '"') } catch { reasoning = reasoningMatch[1] }
  }

  return { action, reasoning }
}

export function parseJsonFromText(text = '') {
  function extractFirstJsonObject(input = '') {
    const value = String(input || '')
    let start = -1
    let depth = 0
    let inString = false
    let escaped = false

    for (let i = 0; i < value.length; i += 1) {
      const ch = value[i]

      if (start === -1) {
        if (ch === '{') {
          start = i
          depth = 1
          inString = false
          escaped = false
        }
        continue
      }

      if (inString) {
        if (escaped) {
          escaped = false
        } else if (ch === '\\') {
          escaped = true
        } else if (ch === '"') {
          inString = false
        }
        continue
      }

      if (ch === '"') {
        inString = true
        continue
      }

      if (ch === '{') depth += 1
      if (ch === '}') {
        depth -= 1
        if (depth === 0) return value.slice(start, i + 1)
      }
    }

    return ''
  }

  const trimmed = String(text || '')
    .replace(/```[\w]*\n?/g, '') // Remove ALL nested markdown fences
    .trim()

  if (!trimmed) return null

  try {
    return JSON.parse(trimmed)
  } catch {
    // Try repairing malformed JSON
    const repaired = repairMalformedJson(trimmed)
    try {
      return JSON.parse(repaired)
    } catch {
      // continue to extractFirstJsonObject
    }
  }

  const candidate = extractFirstJsonObject(trimmed)
  if (!candidate) {
    return tryExtractActionFromText(trimmed)
  }

  try {
    return JSON.parse(candidate)
  } catch {
    // Try repairing the extracted candidate
    const repaired = repairMalformedJson(candidate)
    try {
      return JSON.parse(repaired)
    } catch {
      // Last resort: extract action fields using regex
      return tryExtractActionFromText(text)
    }
  }
}


export function parseStrictJsonFromText(text = '') {
  const value = String(text || '').trim()
  if (!value) return null
  try {
    return JSON.parse(value)
  } catch {
    return null
  }
}

export function pickEnvFirst(keys = [], fallback = '') {
  for (const key of keys) {
    const value = process.env[key]
    if (typeof value === 'string' && value.trim()) return value.trim()
  }
  return fallback
}

export function ensureChatCompletionsEndpoint(endpointValue = '') {
  const raw = String(endpointValue || '').trim()
  if (!raw) return ''

  if (raw.endsWith('/chat/completions')) return raw
  if (raw.endsWith('/v1')) return `${raw}/chat/completions`
  if (raw.endsWith('/v1/')) return `${raw}chat/completions`
  if (raw.endsWith('/')) return `${raw}chat/completions`
  return `${raw}/chat/completions`
}

export function buildExtraHeadersFromEnv(envName = '') {
  const raw = envName ? process.env[envName] : ''
  if (!raw || typeof raw !== 'string') return {}
  try {
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {}
    const output = {}
    for (const [key, value] of Object.entries(parsed)) {
      const headerKey = String(key || '').trim()
      if (!headerKey) continue
      output[headerKey] = String(value ?? '')
    }
    return output
  } catch {
    return {}
  }
}

export function createRequestController({ timeoutMs = 0, parentSignal } = {}) {
  const controller = new AbortController()

  let timeoutId = null
  if (Number(timeoutMs) > 0) {
    timeoutId = setTimeout(() => {
      controller.abort(new Error(`request_timeout_${timeoutMs}ms`))
    }, Number(timeoutMs))
  }

  const onParentAbort = () => {
    controller.abort(parentSignal?.reason || new Error('request_aborted'))
  }

  if (parentSignal) {
    if (parentSignal.aborted) {
      onParentAbort()
    } else {
      parentSignal.addEventListener('abort', onParentAbort, { once: true })
    }
  }

  return {
    controller,
    cleanup() {
      if (timeoutId) clearTimeout(timeoutId)
      if (parentSignal) parentSignal.removeEventListener('abort', onParentAbort)
    },
  }
}

export async function postJson({
  url,
  headers = {},
  body = {},
  timeoutMs = 30_000,
  parentSignal,
} = {}) {
  const { controller, cleanup } = createRequestController({
    timeoutMs,
    parentSignal,
  })

  try {
    const parsedUrl = new URL(url)
    const hostname = parsedUrl.hostname
    const isHttps = parsedUrl.protocol === 'https:'

    const bodyStr = JSON.stringify(body)

    if (isHttps) {
      const https = await import('node:https')
      const result = await new Promise((resolve, reject) => {
        const req = https.request({
          hostname,
          port: parsedUrl.port || 443,
          path: parsedUrl.pathname + parsedUrl.search,
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Host': hostname,
            'Content-Length': Buffer.byteLength(bodyStr),
            ...headers,
          },
          timeout: timeoutMs,
          signal: controller.signal,
        }, (res) => {
          let text = ''
          let resolved = false
          const resTimeout = setTimeout(() => {
            if (!resolved) {
              resolved = true
              res.destroy()
              reject(new Error(`response_timeout_${timeoutMs}ms`))
            }
          }, timeoutMs)
          res.on('data', chunk => text += chunk)
          res.on('end', () => {
            if (!resolved) {
              resolved = true
              clearTimeout(resTimeout)
              let data = {}
              try { data = text ? JSON.parse(text) : {} } catch {}
              resolve({
                response: { ok: res.statusCode >= 200 && res.statusCode < 300, status: res.statusCode, statusText: res.statusMessage },
                text,
                data,
              })
            }
          })
          res.on('error', (err) => {
            if (!resolved) {
              resolved = true
              clearTimeout(resTimeout)
              reject(err)
            }
          })
        })
        req.on('error', reject)
        req.on('timeout', () => { req.destroy(); reject(new Error('request_timeout')) })
        if (parentSignal && parentSignal.aborted) { req.destroy(); reject(new Error('aborted')) }
        else if (parentSignal) parentSignal.addEventListener('abort', () => { req.destroy(); reject(new Error('aborted')) }, { once: true })
        req.write(bodyStr)
        req.end()
      })
      return result
    }

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Host': hostname,
        ...headers,
      },
      body: bodyStr,
      signal: controller.signal,
    })

    const text = await response.text()
    let data = {}
    try {
      data = text ? JSON.parse(text) : {}
    } catch {
      data = {}
    }

    return {
      response,
      text,
      data,
    }
  } finally {
    cleanup()
  }
}
