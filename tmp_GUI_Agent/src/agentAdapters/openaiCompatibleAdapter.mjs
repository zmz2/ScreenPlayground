import { ensureChatCompletionsEndpoint, postJson, extractTextContent, parseJsonFromText } from './shared.mjs'
import { ACTION_SCHEMA_VERSION, normalizeActionEnvelope } from './protocol.mjs'

function samplingSeed(value) {
  const numeric = Number(value)
  if (Number.isInteger(numeric) && numeric >= 0) return numeric % 2_147_483_647
  let hash = 0x811C_9DC5
  for (const char of String(value ?? '')) {
    hash ^= char.codePointAt(0)
    hash = Math.imul(hash, 0x0100_0193)
  }
  return (hash >>> 0) % 2_147_483_647
}

function buildTextPrompt(observation, repairFeedback = [], appStateSummary = {}, loopNudge = '') {
  const lines = [
    'You are a GUI agent. You see a screenshot and decide what to do next.',
    'Return only JSON. No markdown fences.',
    `JSON schema version: ${ACTION_SCHEMA_VERSION}`,
    '',
    '== ACTIONS ==',
    'click — Click any element. {"type":"click","x":<int>,"y":<int>}',
    'input — Type into a field. {"type":"input","text":"<string>","x":<int>,"y":<int>} or {"type":"input","text":"<string>","target":"focused"}',
    'drag — Drag from A to B. {"type":"drag","startX":<int>,"startY":<int>,"endX":<int>,"endY":<int>,"steps":<int>}',
    'scroll — Scroll page. {"type":"scroll","deltaX":<int>,"deltaY":<int>}',
    'press — Press a key. {"type":"press","key":"<key_name>"}',
    'wait — Wait. {"type":"wait","ms":<int>}',
    'finish — End session. {"type":"finish","status":"<success|failed>","reason":"<string>"}',
    '',
    '== RULES ==',
    '1. Act like a human user. Look at the screenshot, read the task, and interact naturally.',
    '2. Use "input" to type text into fields. "click" only focuses a field — it does NOT type.',
    '3. Choose the action type that matches the visible control and intended interaction.',
    '4. If the task produces no visible change after an action, try a different approach.',
    '5. If you BELIEVE the task is done, call finish("success") IMMEDIATELY — do NOT keep clicking.',
    '6. If you are stuck and 3+ different approaches all fail, call finish("failed") to give up gracefully.',
    '7. You have a LIMITED number of steps. Do NOT waste them on repeated failed actions.',
    '',
    '== TASK TYPES — HOW TO COMPLETE THEM ==',
    'OBSERVATIONAL TASKS (read/verify/identify/find/check):',
    '  These tasks ask you to find or verify something on screen.',
    '  Interact with the target element to prove you found it (click, scroll, etc).',
    '  Once you have found and interacted with the target, call finish("success").',
    'OPERATIONAL TASKS (create/edit/add/search/delete):',
    '  These tasks require you to perform actions that change the app state.',
    '  - "create a course" → Fill ALL form fields AND click submit/save.',
    '  - "search for X" → Type the query in the search field AND press Enter or click search.',
    '  - "edit the profile" → Click edit, change fields, click save.',
    '  Once all required actions are done, call finish("success").',
    '',
    '== WHEN TO FINISH (CRITICAL — READ CAREFULLY) ==',
    'Call finish("success") as soon as you BELIEVE the task is done:',
    '  - You have performed ALL required interactions (clicks, inputs, navigations).',
    '  - The final result is visible on screen and matches the task goal.',
    '  - Even if it is step 1 or 2, if the task is clearly complete, finish immediately.',
    '',
    'Call finish("failed") to GIVE UP gracefully when:',
    '  - You have tried 3 genuinely different approaches and none worked.',
    '  - The app appears broken (buttons do not respond, pages do not load).',
    '  - You have been clicking around for 5+ steps with no progress.',
    '  - The task requires capabilities you do not have (e.g., complex drag operations that fail).',
    '',
    '⚠️ STEP BUDGET: You have limited steps. Use them wisely:',
    '  - Steps 1-5: Explore and make progress on the task.',
    '  - Steps 6-10: If not close to done, reconsider your approach.',
    '  - Steps 10+: If still stuck, call finish("failed") instead of wasting more steps.',
    '  - NEVER burn through all steps doing the same thing. If stuck, finish early.',
    '',
    '⚠️ CRITICAL: Calling finish("success") when done is GOOD. Calling finish("failed") when stuck is also GOOD.',
    '  Both are better than burning all steps in a loop. Be decisive.',
    '  When calling finish, provide a specific "reason" explaining what you did and why.',
    '',
    'If you repeat the SAME action 2 times in a row with no visible progress, try a DIFFERENT approach.',
    'If the different approach also fails, call finish("failed"). Do NOT loop endlessly.',
  ]

  if (repairFeedback.length > 0) {
    lines.push('')
    lines.push('== PREVIOUS ACTION REJECTED — CORRECT YOUR OUTPUT ==')
    repairFeedback.forEach((fb, i) => {
      lines.push(`${i + 1}. [${fb.code}] ${fb.detail}`)
    })
    lines.push('')
    lines.push('Here are examples of CORRECT JSON format — use real coordinates from the screenshot:')
    lines.push('  Click: {"action":{"type":"click","x":462,"y":321},"reasoning":"Click the Submit button"}')
    lines.push('  Input: {"action":{"type":"input","text":"hello","x":340,"y":215},"reasoning":"Type into the search field"}')
    lines.push('  Finish: {"action":{"type":"finish","status":"failed","reason":"Could not find the element after 3 attempts"},"reasoning":"Explain why it failed"}')
    lines.push('IMPORTANT: x and y must be single integers (e.g. 462), NOT arrays (e.g. [100, 200]).')
    lines.push('Output corrected JSON only. Do not repeat the same mistake.')
  }

  if (loopNudge) {
    lines.push('')
    lines.push('== WARNING: STUCK IN A LOOP ==')
    lines.push(loopNudge)
  }

  lines.push(
    '',
    `run_id: ${observation.run_id}`,
    `app_id: ${observation.app_id}`,
    `task: ${observation.task?.instruction || ''}`,
    ...(Array.isArray(observation.task?.goals) && observation.task.goals.length > 0
      ? [`sub_goals: ${observation.task.goals.map((g, i) => `${i + 1}. ${g.instruction || g.description || JSON.stringify(g)}`).join('; ')}`]
      : []),
    `viewport: ${observation.viewport?.width || '?'}x${observation.viewport?.height || '?'}`,
    `scroll: x=${observation.scroll?.x || 0}, y=${observation.scroll?.y || 0}${observation.scroll?.maxY > 0 ? ` (max_y=${observation.scroll?.maxY})` : ''}`,
    '',
    '== JSON OUTPUT EXAMPLES (use real coordinates from screenshot, NOT placeholders) ==',
    'Click: {"action":{"type":"click","x":462,"y":321},"reasoning":"Click the Login button to sign in"}',
    'Input (with coords): {"action":{"type":"input","text":"john@example.com","x":340,"y":215},"reasoning":"Type email into login field"}',
    'Input (focused field): {"action":{"type":"input","text":"search query","target":"focused"},"reasoning":"Type search term into active search box"}',
    'Drag: {"action":{"type":"drag","startX":150,"startY":200,"endX":350,"endY":200,"steps":12},"reasoning":"Drag slider to increase volume"}',
    'Scroll: {"action":{"type":"scroll","deltaX":0,"deltaY":-400},"reasoning":"Scroll down to see more results"}',
    'Press: {"action":{"type":"press","key":"Enter"},"reasoning":"Press Enter to submit the form"}',
    'Wait: {"action":{"type":"wait","ms":500},"reasoning":"Wait for page to load after clicking"}',
    'Finish: {"action":{"type":"finish","status":"success","reason":"Clicked Submit button and saw confirmation message \'Saved successfully\'"},"reasoning":"Task completed - form submitted and confirmed"}',
  )
  return lines.join('\n')
}

function pickEnvFirst(keys, fallback) {
  for (const k of keys) {
    const v = process.env[k]
    if (v != null && v !== '') return v
  }
  return fallback
}

function stripImagesFromContent(content) {
  if (!Array.isArray(content)) return content
  const keptText = content.filter(part => part?.type !== 'image_url')
  if (keptText.length > 0) return keptText
  return [{ type: 'text', text: '[older screenshot omitted]' }]
}

function limitImageHistory(messages = [], maxImages = 2) {
  let remaining = Math.max(0, Number(maxImages) || 0)
  const out = []
  for (let i = messages.length - 1; i >= 0; i -= 1) {
    const msg = messages[i]
    const hasImage = Array.isArray(msg?.content) && msg.content.some(part => part?.type === 'image_url')
    if (hasImage) {
      if (remaining > 0) {
        remaining -= 1
        out.push(msg)
      } else {
        out.push({ ...msg, content: stripImagesFromContent(msg.content) })
      }
    } else {
      out.push(msg)
    }
  }
  return out.reverse()
}

function normalizeCallArgs(arg1, arg2, arg3) {
  if (arg1 && typeof arg1 === 'object' && 'observation' in arg1) {
    return {
      observation: arg1.observation || {},
      appStateSummary: arg1.appStateSummary || arg1.observation?.appStateSummary || {},
      signal: arg1.signal,
    }
  }
  return {
    observation: arg2 || {},
    appStateSummary: arg3 || arg2?.appStateSummary || {},
    signal: undefined,
  }
}

function buildUserContent(promptText, observation = {}) {
  const content = [{ type: 'text', text: promptText }]
  if (observation.screenshot_base64) {
    content.push({
      type: 'image_url',
      image_url: { url: `data:image/png;base64,${observation.screenshot_base64}` },
    })
  }
  return content
}

function normalizeAdapterReturn(parsed, rawText) {
  const envelope = normalizeActionEnvelope(parsed, { allowFinish: true })
  return {
    action: envelope.action,
    reasoning: envelope.reasoning,
    warnings: envelope.warnings,
    raw_text: rawText,
  }
}

export class OpenAICompatibleAgentAdapter {
  constructor({
    endpoint = pickEnvFirst(['GUI_AGENT_API_ENDPOINT', 'GUI_AGENT_BASE_URL', 'GUI_AGENT_OPENAI_ENDPOINT', 'OPENAI_BASE_URL'], 'http://localhost:8000/v1'),
    apiKey = pickEnvFirst(['GUI_AGENT_API_KEY', 'GUI_AGENT_OPENAI_API_KEY', 'OPENAI_API_KEY'], ''),
    model = pickEnvFirst(['GUI_AGENT_MODEL', 'GUI_AGENT_OPENAI_MODEL', 'OPENAI_MODEL'], 'qwen2.5-vl-3b-instruct'),
    timeoutMs = Number(pickEnvFirst(['GUI_AGENT_TIMEOUT_MS', 'GUI_AGENT_OPENAI_TIMEOUT_MS'], 120_000)),
    retries = Number(pickEnvFirst(['GUI_AGENT_RETRIES', 'GUI_AGENT_OPENAI_RETRIES'], 2)),
    repairRetries = Number(process.env.GUI_AGENT_ACTION_REPAIR_RETRIES || 0),
    temperature = Number(pickEnvFirst(['GUI_AGENT_TEMPERATURE', 'GUI_AGENT_OPENAI_TEMPERATURE'], 0)),
    topP = Number(pickEnvFirst(['GUI_AGENT_TOP_P', 'GUI_AGENT_OPENAI_TOP_P'], 0.95)),
    seed = process.env.GUI_AGENT_SEED || '',
    logger = null,
    systemPrompt = 'You are a strict GUI action planner. Output a single JSON object only.',
  } = {}) {
    this.endpoint = ensureChatCompletionsEndpoint(String(endpoint))
    this.apiKey = apiKey
    this.model = model
    this.systemPrompt = systemPrompt
    this.timeoutMs = Math.max(1_000, Number(timeoutMs) || 120_000)
    this.retries = Math.max(0, Number(retries) || 0)
    this.repairRetries = (n => Number.isFinite(n) ? Math.max(0, Math.min(15, Math.round(n))) : 1)(Number(repairRetries))
    this.temperature = Number.isFinite(temperature) ? temperature : 0.1
    this.topP = Number.isFinite(topP) ? topP : 0.95
    this.seed = samplingSeed(seed)
    this.kind = 'openai-compatible'
    this.logger = logger
    this.conversationHistory = []
    this.maxContextTokens = Number(process.env.GUI_AGENT_MAX_CONTEXT_TOKENS || 12000)
    this.keepRecentTurns = Number(process.env.GUI_AGENT_KEEP_RECENT_TURNS || 6)
    this.maxImagesInContext = Number(process.env.GUI_AGENT_MAX_IMAGES_IN_CONTEXT || 2)
  }

  resetConversation() {
    this.conversationHistory = []
  }

  async log(type, data) {
    if (this.logger && typeof this.logger === 'function') {
      await this.logger(type, data)
    }
  }

  async nextAction(arg1, arg2, arg3) {
    const { observation, appStateSummary, signal } = normalizeCallArgs(arg1, arg2, arg3)
    const loopNudge = buildLoopNudge(this.conversationHistory)
    const promptText = buildTextPrompt(observation, [], appStateSummary, loopNudge)

    this.conversationHistory.push({ role: 'user', content: buildUserContent(promptText, observation) })
    this.conversationHistory = limitImageHistory(this.conversationHistory, this.maxImagesInContext)
    if (this.conversationHistory.length > this.keepRecentTurns) {
      this.conversationHistory = this.conversationHistory.slice(-this.keepRecentTurns)
    }

    const systemMessage = { role: 'system', content: this.systemPrompt }

    const requestPayload = {
      model: this.model,
      temperature: this.temperature,
      top_p: this.topP,
      max_tokens: 2048,
      seed: this.seed,
      messages: [systemMessage, ...this.conversationHistory],
    }

    const headers = { 'Content-Type': 'application/json' }
    if (this.apiKey) {
      headers.Authorization = `Bearer ${this.apiKey}`
    }

    await this.log('agent_api_request', {
      adapter: this.kind,
      endpoint: this.endpoint,
      model: this.model,
      image_count: this.conversationHistory.filter(m => Array.isArray(m.content) && m.content.some(p => p.type === 'image_url')).length,
      has_image: !!observation.screenshot_base64,
      image_ref: observation.screenshot_path || 'inline',
    })

    const result = await postJson({
      url: this.endpoint,
      headers,
      body: requestPayload,
      timeoutMs: this.timeoutMs,
      parentSignal: signal,
    })

    const modelData = result.data || result
    await this.log('agent_api_response', {
      adapter: this.kind,
      endpoint: this.endpoint,
      model: this.model,
      http_status: result.response?.status,
      http_status_text: result.response?.statusText,
      ok: !!result.response?.ok,
    })
    if (result.response && !result.response.ok) {
      throw new Error(`openai_compatible_http_${result.response.status}:${String(result.text || '').slice(0, 500)}`)
    }
    const message = modelData?.choices?.[0]?.message
    const contentText = String(extractTextContent(message?.content) || '')
    const parsed = parseJsonFromText(contentText)

    this.conversationHistory.push({
      role: 'assistant',
      content: parsed ? JSON.stringify(parsed) : contentText,
    })

    if (!parsed || typeof parsed !== 'object') {
      throw new Error(`invalid_openai_compatible_json:${contentText.slice(0, 240)}`)
    }

    return normalizeAdapterReturn(parsed, contentText)
  }

  async repairAction(repairRound, lastError, stepNumber, observation, appStateSummary = {}) {
    const errorDetail = String(lastError?.message || lastError || '')
    const repairPrompt = `Your previous response was invalid. Error: ${errorDetail}

Please return a corrected JSON action. Return ONLY valid JSON matching the action schema.

If you are unsure what action to take, return a wait action: {"action":{"type":"wait","ms":1000}}
If you believe the task cannot be completed, return: {"action":{"type":"finish","status":"failed","reason":"${errorDetail.slice(0, 80)}"}}`

    this.conversationHistory.push({ role: 'user', content: buildUserContent(repairPrompt, observation) })
    this.conversationHistory = limitImageHistory(this.conversationHistory, this.maxImagesInContext)
    if (this.conversationHistory.length > this.keepRecentTurns) {
      this.conversationHistory = this.conversationHistory.slice(-this.keepRecentTurns)
    }

    const systemMessage = { role: 'system', content: this.systemPrompt }

    const requestPayload = {
      model: this.model,
      temperature: this.temperature,
      top_p: this.topP,
      max_tokens: 2048,
      seed: this.seed,
      messages: [systemMessage, ...this.conversationHistory],
    }

    if (typeof requestPayload.enable_thinking === 'boolean') {
      requestPayload.enable_thinking = false
    }

    const headers = { 'Content-Type': 'application/json' }
    if (this.apiKey) {
      headers.Authorization = `Bearer ${this.apiKey}`
    }

    const result = await postJson({
      url: this.endpoint,
      headers,
      body: requestPayload,
      timeoutMs: this.timeoutMs,
    })

    const modelData = result.data || result
    if (result.response && !result.response.ok) {
      throw new Error(`openai_compatible_http_${result.response.status}:${String(result.text || '').slice(0, 500)}`)
    }
    const message = modelData?.choices?.[0]?.message
    const contentText = String(extractTextContent(message?.content) || '')
    const parsed = parseJsonFromText(contentText)

    this.conversationHistory.push({
      role: 'assistant',
      content: parsed ? JSON.stringify(parsed) : contentText,
    })

    if (!parsed || typeof parsed !== 'object') {
      throw new Error(`invalid_openai_compatible_json_repair:${contentText.slice(0, 240)}`)
    }

    return normalizeAdapterReturn(parsed, contentText)
  }
}

function buildLoopNudge(conversationHistory) {
  const assistantMessages = conversationHistory.filter(m => m.role === 'assistant')
  const recentActions = []
  for (let i = assistantMessages.length - 1; i >= 0 && recentActions.length < 10; i--) {
    try {
      const parsed = typeof assistantMessages[i].content === 'string'
        ? JSON.parse(assistantMessages[i].content)
        : assistantMessages[i].content
      if (parsed?.action?.type === 'click') {
        recentActions.push({ x: parsed.action.x, y: parsed.action.y })
      } else if (parsed?.action?.type) {
        recentActions.push({ type: parsed.action.type })
      }
    } catch {
      // skip
    }
  }
  if (recentActions.length < 3) return ''
  const coords = recentActions.filter(a => a.x != null && a.y != null)
  const types = recentActions.filter(a => a.type && a.x == null)

  let loopNudge = ''
  if (coords.length >= 3) {
    const lastX = coords[0].x
    const lastY = coords[0].y
    let sameCount = 1
    for (let i = 1; i < coords.length; i++) {
      if (coords[i].x === lastX && coords[i].y === lastY) sameCount++
      else break
    }
    if (sameCount >= 3) {
      loopNudge = `Note: You have clicked near (${lastX},${lastY}) ${sameCount} times in a row with no visible progress. ` +
        'If you feel the task cannot be completed or you are stuck, you may consider calling finish("failed") to give up. ' +
        'Alternatively, try a completely different approach or look for other interactive elements.'
    }
  } else if (types.length >= 5) {
    const lastType = types[0].type
    let sameCount = 1
    for (let i = 1; i < types.length; i++) {
      if (types[i].type === lastType) sameCount++
      else break
    }
    if (sameCount >= 5) {
      loopNudge = `Note: You have performed "${lastType}" action ${sameCount} times in a row. ` +
        'If you feel the task cannot be completed, you may consider calling finish("failed").'
    }
  }
  return loopNudge
}
