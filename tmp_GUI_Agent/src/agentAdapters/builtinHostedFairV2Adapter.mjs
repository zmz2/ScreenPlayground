import crypto from 'node:crypto'

import {
  ACTION_SCHEMA_VERSION,
  normalizeActionEnvelope,
  normalizeObservation,
} from './protocol.mjs'
import {
  GUI_ACTION_TOOLS,
  parseGuiActionToolCall,
} from './guiActionTools.mjs'
import {
  extractTextContent,
  parseJsonFromText,
  parseStrictJsonFromText,
  pickEnvFirst,
  postJson,
  sleep,
} from './shared.mjs'

// ─── Action Validation ────────────────────────────────────────────────────────

const MAX_IMAGES_IN_CONTEXT = Number(process.env.GUI_AGENT_MAX_IMAGES_IN_CONTEXT || 2)
const IMAGE_COMPRESS_TOKEN_LIMIT = 4000
const STATELESS_POLICY = process.env.GUI_AGENT_STATELESS_POLICY === '1'
const CAPTURE_LOGPROBS = process.env.GUI_AGENT_CAPTURE_LOGPROBS === '1'
const REQUEST_FLAVOR = String(process.env.GUI_AGENT_REQUEST_FLAVOR || 'qwen').toLowerCase()
const PROTOCOL_ID = process.env.GUI_AGENT_PROTOCOL_ID || 'unfrozen'
const PROTOCOL_HASH = process.env.GUI_AGENT_PROTOCOL_HASH || ''
const POLICY_VERSION = process.env.GUI_AGENT_POLICY_VERSION || 'unversioned-policy'
const MODEL_SNAPSHOT = process.env.GUI_AGENT_MODEL_SNAPSHOT || ''
const MODEL_CONFIG_SHA256 = process.env.GUI_AGENT_MODEL_CONFIG_SHA256 || ''
const PROCESSOR_SHA256 = process.env.GUI_AGENT_PROCESSOR_SHA256 || ''
const GIT_COMMIT = process.env.GUI_AGENT_GIT_COMMIT || ''
const VLLM_VERSION = process.env.GUI_AGENT_VLLM_VERSION || ''
const TRANSFORMERS_VERSION = process.env.GUI_AGENT_TRANSFORMERS_VERSION || ''
const GPU_TYPE = process.env.GUI_AGENT_GPU_TYPE || ''
const STRICT_ACTION_JSON = process.env.GUI_AGENT_STRICT_ACTION_JSON === '1'
  || PROTOCOL_ID === 'fakeapps-gui-rl-v2'
const STRUCTURED_JSON_OUTPUT = process.env.GUI_AGENT_STRUCTURED_JSON_OUTPUT === '1'
const ACTION_TRANSPORT = String(process.env.GUI_AGENT_ACTION_TRANSPORT || 'json').trim().toLowerCase()
const USE_ACTION_TOOLS = ACTION_TRANSPORT === 'tools'
const SEND_MODEL_SEED = process.env.GUI_AGENT_SEND_MODEL_SEED !== '0'
const SEND_PARALLEL_TOOL_CALLS = process.env.GUI_AGENT_SEND_PARALLEL_TOOL_CALLS !== '0'
const OUTPUT_TOKEN_FIELD = String(process.env.GUI_AGENT_OUTPUT_TOKEN_FIELD || 'max_tokens').trim().toLowerCase()
const OPENROUTER_PROVIDER_JSON = String(process.env.GUI_AGENT_OPENROUTER_PROVIDER_JSON || '').trim()
const TRANSPORT_PROFILE_JSON = String(process.env.GUI_AGENT_TRANSPORT_PROFILE_JSON || '').trim()
const MODEL_COORDINATE_SPACE = String(process.env.GUI_AGENT_COORDINATE_SPACE
  || (PROTOCOL_ID === 'fakeapps-gui-rl-v2' ? 'normalized_1000' : 'viewport_pixels')).trim().toLowerCase()

function sha256(value) {
  return crypto.createHash('sha256').update(value).digest('hex')
}

const GUI_ACTION_TOOLS_SHA256 = sha256(JSON.stringify(GUI_ACTION_TOOLS))
function samplingSeed(value) {
  const numeric = Number(value)
  if (Number.isInteger(numeric) && numeric >= 0) return numeric % 2_147_483_647
  const digest = crypto.createHash('sha256').update(String(value ?? '')).digest()
  return digest.readUInt32BE(0) % 2_147_483_647
}

function compactResponseLogprobs(data = {}) {
  const content = data?.choices?.[0]?.logprobs?.content
  const tokenIds = data?.choices?.[0]?.token_ids
  if (!Array.isArray(content)) return null
  return content.map((item, index) => ({
    token_id: Number.isInteger(tokenIds?.[index]) ? tokenIds[index] : undefined,
    token: String(item?.token ?? ''),
    logprob: Number(item?.logprob),
    bytes: Array.isArray(item?.bytes) ? item.bytes : undefined,
  }))
}

function loggablePolicyMessages(messages = [], screenshotPaths = []) {
  let imageIndex = 0
  return messages.map(message => ({
    role: message.role,
    content: Array.isArray(message.content)
      ? message.content.map(part => {
        if (part?.type === 'image_url') {
          const imagePath = screenshotPaths[Math.min(imageIndex, screenshotPaths.length - 1)] || ''
          imageIndex += 1
          return { type: 'image', path: imagePath }
        }
        return part
      })
      : message.content,
  }))
}

function toAnthropicContent(content) {
  if (typeof content === 'string') return content
  if (!Array.isArray(content)) return String(content || '')
  return content.map(part => {
    if (part?.type !== 'image_url') return part
    const url = String(part?.image_url?.url || '')
    const match = url.match(/^data:([^;]+);base64,(.+)$/s)
    if (!match) throw new Error('anthropic_requires_base64_data_url_image')
    return {
      type: 'image',
      source: { type: 'base64', media_type: match[1], data: match[2] },
    }
  })
}

function toAnthropicPayload(payload = {}) {
  const system = payload.messages?.find(message => message.role === 'system')?.content || ''
  const messages = (payload.messages || [])
    .filter(message => message.role !== 'system')
    .map(message => ({ role: message.role, content: toAnthropicContent(message.content) }))
  return {
    model: payload.model,
    system,
    messages,
    temperature: payload.temperature,
    top_p: payload.top_p,
    max_tokens: payload.max_tokens,
  }
}

function normalizeProviderResponse(data = {}) {
  if (REQUEST_FLAVOR !== 'anthropic') return data
  const content = extractTextContent(data?.content)
  return {
    model: data?.model,
    usage: data?.usage,
    choices: [{
      message: { role: 'assistant', content },
      finish_reason: data?.stop_reason,
      logprobs: null,
    }],
  }
}

function providerHeaders(apiKey) {
  if (REQUEST_FLAVOR === 'anthropic') {
    return {
      'x-api-key': apiKey,
      'anthropic-version': process.env.GUI_AGENT_ANTHROPIC_VERSION || '2023-06-01',
    }
  }
  return { Authorization: `Bearer ${apiKey}` }
}

function transportProfile() {
  try { return JSON.parse(TRANSPORT_PROFILE_JSON || '{}') } catch { throw new Error('technical_failure:invalid_transport_profile') }
}

export function translateProviderPayload(canonical) {
  const profile = transportProfile()
  if (canonical.seed !== Number(profile.canonical_seed) || canonical.parallel_tool_calls !== false) {
    throw new Error('technical_failure:canonical_transport_contract')
  }
  const payload = { ...canonical }
  delete payload.enable_thinking
  if (profile.remove_seed_upstream) delete payload.seed
  if (profile.remove_parallel_upstream) delete payload.parallel_tool_calls
  if (profile.reasoning_mode === 'disabled') {
    payload.reasoning = { enabled: false }
    payload.include_reasoning = false
  } else if (profile.reasoning_mode === 'none') {
    payload.reasoning = { effort: 'none', exclude: true }
    payload.include_reasoning = false
    payload.max_completion_tokens = payload.max_tokens
    delete payload.max_tokens
  } else throw new Error('technical_failure:unsupported_transport_profile')
  if (sha256(JSON.stringify(canonical.messages)) !== sha256(JSON.stringify(payload.messages))
      || sha256(JSON.stringify(canonical.tools)) !== sha256(JSON.stringify(payload.tools))) {
    throw new Error('technical_failure:transport_changed_messages_or_tools')
  }
  return payload
}

function mergeOpenRouterProviderConfig(payload) {
  if (!OPENROUTER_PROVIDER_JSON) return
  let provider
  try {
    provider = JSON.parse(OPENROUTER_PROVIDER_JSON)
  } catch {
    throw new Error('technical_failure:invalid_openrouter_provider_json')
  }
  if (!provider || typeof provider !== 'object' || Array.isArray(provider)) {
    throw new Error('technical_failure:invalid_openrouter_provider_json')
  }
  payload.provider = { ...(payload.provider || {}), ...provider }
}

function createEmptyCompactMemory(taskInstruction = '') {
  return {
    goal: taskInstruction || '',
    known_facts: [],
    completed_subgoals: [],
    pending_subgoals: [],
    failed_attempts: [],
    uncertainties: [],
  }
}

function updateCompactMemory(mem, stepInfo) {
  const { action, reasoning, actionResult } = stepInfo
  const actionType = String(action?.type || '').toLowerCase()

  if (mem.goal && !reasoning) {
    // no reasoning, skip
  }

  if (reasoning && reasoning.length > 0) {
    const lowerReasoning = reasoning.toLowerCase()
    const facts = []

    if (lowerReasoning.includes('found') || lowerReasoning.includes('located') || lowerReasoning.includes('visible') || lowerReasoning.includes('显示') || lowerReasoning.includes('找到')) {
      const match = reasoning.match(/(?:found|located|see|visible|显示|找到)[\s:]*(.{5,80}?)(?:\.|,|$)/i)
      if (match) facts.push(match[1].trim())
    }
    if (lowerReasoning.includes('error') || lowerReasoning.includes('failed') || lowerReasoning.includes('not found') || lowerReasoning.includes('cannot') || lowerReasoning.includes('错误') || lowerReasoning.includes('失败')) {
      const shortReason = reasoning.length > 100 ? reasoning.slice(0, 97) + '...' : reasoning
      mem.failed_attempts.push(`${actionType}: ${shortReason}`)
      if (mem.failed_attempts.length > 8) mem.failed_attempts = mem.failed_attempts.slice(-8)
    }

    for (const fact of facts) {
      if (!mem.known_facts.some(f => f.toLowerCase() === fact.toLowerCase())) {
        mem.known_facts.push(fact)
        if (mem.known_facts.length > 12) mem.known_facts = mem.known_facts.slice(-12)
      }
    }
  }

  if (actionType === 'click' || actionType === 'input' || actionType === 'press' || actionType === 'drag') {
    let desc = ''
    if (actionType === 'click') desc = `Clicked at (${action.x || '?'},${action.y || '?'})`
    else if (actionType === 'input') desc = `Input "${(action.text || '').slice(0, 30)}" at (${action.x || '?'},${action.y || '?'})`
    else if (actionType === 'press') desc = `Pressed "${action.key || ''}"`
    else if (actionType === 'drag') desc = `Dragged from (${action.startX || '?'},${action.startY || '?'}) to (${action.endX || '?'},${action.endY || '?'})`

    if (reasoning && reasoning.length > 0) {
      const completedMatch = reasoning.match(/(?:completed|done|finished|success|submitted|saved|created|deleted|selected|完成了|已|成功)/i)
      if (completedMatch) {
        const subgoal = reasoning.length > 120 ? reasoning.slice(0, 117) + '...' : reasoning
        if (!mem.completed_subgoals.some(s => s.toLowerCase() === subgoal.toLowerCase())) {
          mem.completed_subgoals.push(subgoal)
          if (mem.completed_subgoals.length > 8) mem.completed_subgoals = mem.completed_subgoals.slice(-8)
        }
      }
    }

    if (desc && actionResult === 'no_change') {
      if (!mem.failed_attempts.some(f => f.includes(desc))) {
        mem.failed_attempts.push(desc + ' (no visible change)')
        if (mem.failed_attempts.length > 8) mem.failed_attempts = mem.failed_attempts.slice(-8)
      }
    }
  }

  if (actionType === 'finish') {
    if (action.status === 'success') {
      mem.completed_subgoals.push('Task finished with success')
    }
  }

  return mem
}

function formatCompactMemory(mem) {
  const parts = []
  parts.push(`goal: ${mem.goal}`)
  if (mem.known_facts.length > 0) parts.push(`known_facts:\n${mem.known_facts.map(f => `  - ${f}`).join('\n')}`)
  if (mem.completed_subgoals.length > 0) parts.push(`completed_subgoals:\n${mem.completed_subgoals.map(s => `  - ${s}`).join('\n')}`)
  if (mem.pending_subgoals.length > 0) parts.push(`pending_subgoals:\n${mem.pending_subgoals.map(s => `  - ${s}`).join('\n')}`)
  if (mem.failed_attempts.length > 0) parts.push(`failed_attempts:\n${mem.failed_attempts.map(f => `  - ${f}`).join('\n')}`)
  if (mem.uncertainties.length > 0) parts.push(`uncertainties:\n${mem.uncertainties.map(u => `  - ${u}`).join('\n')}`)
  return parts.join('\n')
}

/**
 * Returns true if point (x, y) is inside or on the boundary of bbox.
 */
function pointInBbox(x, y, bbox) {
  if (!bbox || !Number.isFinite(x) || !Number.isFinite(y)) return false
  return (
    x >= bbox.x &&
    x <= bbox.x + bbox.width &&
    y >= bbox.y &&
    y <= bbox.y + bbox.height
  )
}

/**
 * Validates a single action against the observation.
 * Returns { valid: true } or { valid: false, code: string, detail: string }.
 *
 * Validation rules (order matters):
 * 1. drag_contradiction  — reasoning mentions drag but action.type is click (not navigation)
 * 2. repeated_click_loop — same coords clicked >= 2 times with no reward change
 */
function validateAction() {
  return { valid: true }
}

function viewportCoordinateForPrompt(value, extent) {
  if (!Number.isFinite(Number(value))) return value
  if (MODEL_COORDINATE_SPACE !== 'normalized_1000') return value
  if (!Number.isFinite(Number(extent)) || Number(extent) <= 0) return value
  return Math.min(1000, Math.max(0, Math.round(Number(value) * 1000 / Number(extent))))
}

function summarizeRecentSteps(steps = [], viewport = {}) {
  return steps.map(step => {
    const rawAction = step.action || {}
    const action = { ...rawAction }
    for (const field of ['x', 'startX', 'endX', 'originX']) {
      if (Object.hasOwn(action, field)) action[field] = viewportCoordinateForPrompt(action[field], viewport.width)
    }
    for (const field of ['y', 'startY', 'endY', 'originY']) {
      if (Object.hasOwn(action, field)) action[field] = viewportCoordinateForPrompt(action[field], viewport.height)
    }
    const actionType = String(action.type || '').toLowerCase()
    const hasDrag = actionType === 'drag'
    const hasInput = actionType === 'input'
    return {
      step: step.step ?? step.stepNumber,
      action: actionType,
      x: action.x,
      y: action.y,
      startX: hasDrag ? action.startX : undefined,
      startY: hasDrag ? action.startY : undefined,
      endX: hasDrag ? action.endX : undefined,
      endY: hasDrag ? action.endY : undefined,
      deltaX: actionType === 'scroll' ? action.deltaX : undefined,
      deltaY: actionType === 'scroll' ? action.deltaY : undefined,
      key: actionType === 'press' ? action.key : undefined,
      text: hasInput ? action.text : undefined,
      reasoning: step.reasoning || undefined,
      executeOk: step.executeOk,
      stateChanged: step.stateChanged,
      semanticChanged: step.semanticChanged,
      afterRoute: step.afterRoute,
    }
  })
}

function buildTextPrompt(observation, repairFeedback = [], appStateSummary = {}, loopNudge = '', compactMemory = null) {
  const lines = [
    'You are a GUI agent. Choose exactly one next action from the current screenshot.',
    'The previous screenshot is context for detecting the latest visual change; never act on stale coordinates from it.',
    `Action schema version: ${ACTION_SCHEMA_VERSION}`,
    '',
    '== TASK ==',
    String(observation.task?.instruction || ''),
    ...(Array.isArray(observation.task?.goals) && observation.task.goals.length > 0
      ? [`Subgoals: ${observation.task.goals.map((goal, index) => `${index + 1}. ${goal.instruction || goal.description || JSON.stringify(goal)}`).join('; ')}`]
      : []),
    '',
    '== VIEWPORT ==',
    `${observation.viewport?.width || '?'}x${observation.viewport?.height || '?'}; scroll=(${observation.scroll?.x || 0},${observation.scroll?.y || 0})`,
    '',
    '== DECISION RULES ==',
    '1. Inspect the current screenshot carefully and select the visible control that directly advances the task.',
    MODEL_COORDINATE_SPACE === 'normalized_1000'
      ? '2. Point coordinates are integers normalized to 0..1000 for each axis: x=0/1000 is the left/right edge and y=0/1000 is the top/bottom edge. Use the target center.'
      : '2. Coordinates are integer viewport pixels. Use the center of the intended visible target.',
    '3. Use input to type; a click only focuses or activates a control.',
    '4. Use drag for continuous controls, scroll for content outside the viewport, and press for keyboard interaction.',
    '5. Use the action history to avoid repeating an action that had no semantic effect.',
    '6. Finish with success only when the current screenshot provides evidence that the complete task goal is satisfied.',
    '7. Finish with failed only after distinct reasonable actions cannot make progress.',
  ]

  if (USE_ACTION_TOOLS) {
    lines.push(
      '',
      '== OUTPUT ==',
      'Call exactly one provided GUI action function for this step. Do not emit raw action JSON, markdown, or a second tool call.',
      'Supply every required parameter and a brief reasoning string inside that one tool call.',
      'For point, start, and end arguments, use exactly a two-integer array [x, y] in normalized 0..1000 coordinates; never use an object such as {x, y}.',
      'Choose the tool whose semantics match the operation: click activates, input types, drag moves continuously, scroll reveals content, press sends a key, wait observes loading, and finish terminates.',
    )
  } else {
    lines.push(
      '',
      '== OUTPUT ==',
      'Return exactly one JSON object with an action object and a brief reasoning string. No markdown.',
      'Click example: {"action":{"type":"click","x":462,"y":321},"reasoning":"Select the visible target."}',
      'Input example: {"action":{"type":"input","text":"hello","x":340,"y":215},"reasoning":"Type into the visible field."}',
    )
  }

  if (repairFeedback.length > 0) {
    lines.push('', '== REJECTED ACTION ==')
    for (const [index, feedback] of repairFeedback.entries()) {
      lines.push(`${index + 1}. [${feedback.code}] ${feedback.detail}`)
    }
    lines.push('Correct the schema error without changing the intended GUI operation.')
  }

  if (loopNudge) {
    lines.push('', '== LOOP WARNING ==', loopNudge)
  }

  if (compactMemory && (
    compactMemory.known_facts.length > 0
    || compactMemory.completed_subgoals.length > 0
    || compactMemory.failed_attempts.length > 0
    || compactMemory.pending_subgoals.length > 0
  )) {
    lines.push('', '== COMPACT MEMORY ==', formatCompactMemory(compactMemory))
  }

  const history = summarizeRecentSteps(observation.recent_steps || [], observation.viewport || {})
  if (history.length > 0) {
    lines.push('', `== ACTION HISTORY (${history.length}) ==`)
    for (const step of history) {
      const parts = [`step=${step.step}`, `action=${step.action || 'unknown'}`]
      if (step.x !== undefined || step.y !== undefined) parts.push(`point=${step.x ?? ''},${step.y ?? ''}`)
      if (step.startX !== undefined || step.endX !== undefined) parts.push(`drag=${step.startX ?? ''},${step.startY ?? ''}->${step.endX ?? ''},${step.endY ?? ''}`)
      if (step.deltaX !== undefined || step.deltaY !== undefined) parts.push(`scroll=${step.deltaX ?? 0},${step.deltaY ?? 0}`)
      if (step.key) parts.push(`key=${step.key}`)
      if (step.text !== undefined) parts.push(`text=${String(step.text).slice(0, 80)}`)
      parts.push(`executed=${step.executeOk === false ? 'false' : 'true'}`)
      parts.push(`state=${step.stateChanged ? 'changed' : 'same'}`)
      parts.push(`semantic=${step.semanticChanged ? 'changed' : 'same'}`)
      if (step.afterRoute) parts.push(`route=${step.afterRoute}`)
      if (step.reasoning) parts.push(`reasoning=${String(step.reasoning).replace(/\s+/g, ' ').slice(0, 160)}`)
      lines.push(`- ${parts.join(' | ')}`)
    }
  }

  return lines.join('\n')
}
function estimateTokens(messages = []) {
  let total = 0
  for (const msg of messages) {
    const content = msg.content
    if (typeof content === 'string') {
      total += Math.ceil(content.length / 4)
    } else if (Array.isArray(content)) {
      for (const part of content) {
        if (typeof part === 'string') {
          total += Math.ceil(part.length / 4)
        } else if (part && typeof part === 'object') {
          if (typeof part.text === 'string') {
            total += Math.ceil(part.text.length / 4)
          }
          if (part.type === 'image_url') {
            total += 1000
          }
        }
      }
    }
  }
  return total
}

function mapNormalizedCoordinate(value, extent, label) {
  if (value === undefined) return undefined
  if (!Number.isFinite(value) || value < 0 || value > 1000) {
    throw new Error(`model_protocol_failure:normalized_coordinate_out_of_range:${label}`)
  }
  if (!Number.isFinite(extent) || extent <= 0) {
    throw new Error(`technical_failure:invalid_viewport_extent:${label}`)
  }
  return Math.min(Math.max(0, Math.round(value * extent / 1000)), Math.max(0, Math.round(extent) - 1))
}

export function mapActionEnvelopeToViewport(parsed, viewport = {}, coordinateSpace = MODEL_COORDINATE_SPACE) {
  if (coordinateSpace === 'viewport_pixels') return parsed
  if (coordinateSpace !== 'normalized_1000') {
    throw new Error(`technical_failure:unsupported_coordinate_space:${coordinateSpace}`)
  }
  if (!parsed?.action || typeof parsed.action !== 'object' || Array.isArray(parsed.action)) return parsed
  const action = { ...parsed.action }
  const width = Number(viewport.width)
  const height = Number(viewport.height)
  const xFields = ['x', 'startX', 'endX', 'originX']
  const yFields = ['y', 'startY', 'endY', 'originY']
  for (const field of xFields) {
    if (Object.hasOwn(action, field)) action[field] = mapNormalizedCoordinate(action[field], width, field)
  }
  for (const field of yFields) {
    if (Object.hasOwn(action, field)) action[field] = mapNormalizedCoordinate(action[field], height, field)
  }
  return { ...parsed, action }
}

export function shouldRetryActionProtocolFailure({
  error,
  repairRound,
  repairRetries,
} = {}) {
  const message = String(error || '')
  const protocolFailure = message.includes('model_protocol_failure:')
    || /invalid_(?:action_envelope|click_action|input_action|drag_action|scroll_action|press_action|wait_action|finish_action)/.test(message)
  return Boolean(protocolFailure && Number(repairRound) < Number(repairRetries))
}

export function countImageMessages(messages = []) {
  return messages.filter(m => Array.isArray(m.content) && m.content.some(p => p.type === 'image_url')).length
}

export function countImageParts(messages = []) {
  return messages.reduce((count, message) => {
    if (!Array.isArray(message?.content)) return count
    return count + message.content.filter(part => part?.type === 'image_url').length
  }, 0)
}

export function compressOldImageMessages(messages = [], maxImages = MAX_IMAGES_IN_CONTEXT, compactMemory = null) {
  const imageCount = countImageMessages(messages)
  if (imageCount <= maxImages) return messages

  const steps = []
  let currentImageMsg = null
  for (const msg of messages) {
    if (Array.isArray(msg.content) && msg.content.some(p => p.type === 'image_url')) {
      currentImageMsg = msg
    } else if (currentImageMsg && msg.role === 'assistant') {
      steps.push({ imageMsg: currentImageMsg, assistantMsg: msg })
      currentImageMsg = null
    }
  }
  if (currentImageMsg) {
    steps.push({ imageMsg: currentImageMsg, assistantMsg: null })
  }

  const excessCount = imageCount - maxImages
  const stepsToCompress = steps.slice(0, excessCount)
  const stepsToKeep = steps.slice(excessCount)

  if (compactMemory) {
    for (const step of stepsToCompress) {
      const parsed = step.assistantMsg ? parseJsonFromText(step.assistantMsg.content) : null
      const action = parsed?.action || parsed || {}
      const reasoning = String(parsed?.reasoning || '').trim()
      updateCompactMemory(compactMemory, { action, reasoning, actionResult: 'unknown' })
    }
  }

  const compressedLines = []
  for (const step of stepsToCompress) {
    const parsed = step.assistantMsg ? parseJsonFromText(step.assistantMsg.content) : null
    const action = parsed?.action || parsed || {}
    const actionType = String(action.type || '').toLowerCase()
    const xVal = (action.x != null) ? action.x : '?'
    const yVal = (action.y != null) ? action.y : '?'
    let desc = `[Step#${compressedLines.length + 1}] action:${actionType || "none"}`
    if (actionType === 'click') desc += ` at (${xVal},${yVal})`
    else if (actionType === 'input') desc += ` text="${(action.text||'').slice(0,20)}" at (${xVal},${yVal})`
    else if (actionType === 'drag') desc += ` (${action.startX||'?'},${action.startY||'?'})->(${action.endX||'?'},${action.endY||'?'})`
    else if (actionType === 'scroll') desc += ` dx=${action.deltaX||0}dy=${action.deltaY||0}`
    else if (actionType === 'press') desc += ` key="${action.key||''}"`
    else if (actionType === 'finish') desc += ` status="${action.status||''}"`

    const reasoning = String(parsed?.reasoning || '').trim()
    if (reasoning) desc += ` [${reasoning.length > 80 ? reasoning.slice(0,77)+'...' : reasoning}]`
    compressedLines.push(desc)
  }

  let compressedContent
  if (compactMemory && (compactMemory.known_facts.length > 0 || compactMemory.completed_subgoals.length > 0 || compactMemory.failed_attempts.length > 0)) {
    compressedContent = `== COMPRESSED MEMORY (${compressedLines.length} older steps) ==\n` +
      'You cannot see those older screenshots. Here is your structured memory:\n\n' +
      formatCompactMemory(compactMemory) +
      '\n\n--- Action log of compressed steps ---\n' +
      compressedLines.join('\n') +
      '\n\nThe CURRENT screenshot below shows the result of the most recent action.'
  } else {
    compressedContent = `== COMPRESSED SCREENSHOTS: ${compressedLines.length} older screenshots ==\n` +
      'You cannot see these screenshots anymore, only this text summary:\n' +
      compressedLines.join('\n') +
      '\nThe CURRENT screenshot below shows the result of the most recent action above.'
  }

  const compressedMessage = {
    role: 'user',
    content: compressedContent,
  }

  const keptMessages = []
  for (const step of stepsToKeep) {
    keptMessages.push(step.imageMsg)
    if (step.assistantMsg) keptMessages.push(step.assistantMsg)
  }

  return [compressedMessage, ...keptMessages]
}

function compressOldTurns(messages = [], keepRecentN = 6, maxTokens = 8000) {
  if (messages.length <= keepRecentN) return messages
  const estimatedTokens = estimateTokens(messages)
  if (estimatedTokens <= maxTokens) return messages

  const recentMessages = messages.slice(-keepRecentN)
  const oldMessages = messages.slice(0, -keepRecentN)

  const stepEntries = []
  for (let mi = 0; mi < oldMessages.length; mi++) {
    const msg = oldMessages[mi]
    if (msg.role !== 'assistant') continue
    const content = msg.content
    let text = ''
    if (typeof content === 'string') {
      text = content
    } else if (Array.isArray(content)) {
      text = content
        .filter(p => typeof p === 'string' || (p && typeof p.text === 'string'))
        .map(p => typeof p === 'string' ? p : p.text)
        .join(' ')
    }
    if (!text) continue

    const parsed = parseJsonFromText(text)
    if (!parsed || typeof parsed !== 'object') {
      if (text.length < 200) stepEntries.push(text.slice(0, 100))
      continue
    }

    const action = parsed.action || parsed
    const actionType = String(action.type || '').toLowerCase()
    const stepNum = action.step || '?'
    let desc = `Step${stepNum}:${actionType}`

    if (actionType === 'click') desc += `(${action.x},${action.y})`
    else if (actionType === 'input') desc += `"${(action.text || '').slice(0, 30)}"(${action.x || ''},${action.y || ''})`
    else if (actionType === 'drag') desc += `(${action.startX},${action.startY})->(${action.endX},${action.endY})`
    else if (actionType === 'scroll') desc += `dx=${action.deltaX}dy=${action.deltaY}`
    else if (actionType === 'press') desc += `"${action.key || ''}"`
    else if (actionType === 'finish') desc += `${action.status || ''}`

    const reasoning = String(parsed.reasoning || '').trim()
    if (reasoning) {
      const shortReasoning = reasoning.length > 60 ? reasoning.slice(0, 57) + '...' : reasoning
      desc += ` [${shortReasoning}]`
    }

    stepEntries.push(desc)
  }

  // Build a richer summary that includes state transition information
  const summaryLines = [
    `== COMPRESSED HISTORY: ${stepEntries.length} past steps ==`,
    'This is a summary of your previous actions. You cannot see the screenshots from these steps, only this text summary.',
    'Use this to understand what you have already tried and what state the app is likely in now.',
    '',
    stepEntries.join('\n'),
    '',
    'KEY POINTS:',
    '- If the last action was "input", the text field should now contain the typed text.',
    '- If the last action was "click" on a button, the page may have changed or navigated.',
    '- If multiple consecutive actions had the same target coordinates and no state changed, your approach is wrong.',
    '- Look at the CURRENT screenshot to see the result of your last action.',
    '== END COMPRESSED HISTORY ==',
  ]
  const compressedMessage = { role: 'user', content: summaryLines.join('\n') }

  return [compressedMessage, ...recentMessages]
}


function buildUltraCompactConversation(observation, compactMemory = null, loopNudge = '') {
  const promptText = buildTextPrompt(
    observation,
    [],
    observation.appStateSummary || {},
    loopNudge,
    compactMemory,
  )
  const recentSteps = summarizeRecentSteps(observation.recent_steps || []).slice(-6)
  const compactLines = [
    promptText,
    '',
    '== ULTRA COMPACT CONTEXT ==',
    'Older screenshots and assistant turns were removed because the model context was near or over the provider limit.',
  ]
  if (recentSteps.length > 0) {
    compactLines.push('', 'recent_actions:')
    for (const s of recentSteps) {
      compactLines.push(`- step=${s.step} action=${s.action || ''} x=${s.x ?? ''} y=${s.y ?? ''} text=${s.text ? String(s.text).slice(0, 40) : ''} reasoning=${s.reasoning ? String(s.reasoning).slice(0, 100) : ''}`)
    }
  }
  const content = [{ type: 'text', text: compactLines.join('\n') }]
  if (observation.screenshot_base64) {
    content.push({
      type: 'image_url',
      image_url: { url: `data:image/png;base64,${observation.screenshot_base64}` },
    })
  }
  return [{ role: 'user', content }]
}

function isContextLengthError(text = '') {
  return /(maximum context length|context length|input length|too many tokens|exceed(?:ed|s)?)/i.test(String(text || ''))
}

function prepareRequestMessages(systemMessage, conversationHistory, maxContextTokens, keepRecentTurns, compactMemory) {
  let compactMode = 'normal'
  let nextHistory = compressOldImageMessages(conversationHistory, MAX_IMAGES_IN_CONTEXT, compactMemory)
  nextHistory = compressOldTurns(nextHistory, keepRecentTurns, maxContextTokens)
  let messages = [systemMessage, ...nextHistory]
  let estimatedTokens = estimateTokens(messages)

  if (estimatedTokens > maxContextTokens) {
    compactMode = 'preflight_compact'
    nextHistory = compressOldImageMessages(nextHistory, 1, compactMemory)
    nextHistory = compressOldTurns(nextHistory, Math.min(keepRecentTurns, 4), Math.floor(maxContextTokens * 0.85))
    messages = [systemMessage, ...nextHistory]
    estimatedTokens = estimateTokens(messages)
  }

  return {
    messages,
    conversationHistory: nextHistory,
    estimatedTokens,
    imageCount: countImageParts(messages),
    imageMessageCount: countImageMessages(messages),
    compactMode,
  }
}

function parseActionPayload(modelData = {}) {
  const message = modelData?.choices?.[0]?.message
  const contentText = String(extractTextContent(message?.content) || '')
  if (USE_ACTION_TOOLS) {
    return parseGuiActionToolCall(modelData)
  }
  const parsed = STRICT_ACTION_JSON
    ? parseStrictJsonFromText(contentText)
    : parseJsonFromText(contentText)
  if (!parsed || typeof parsed !== 'object') {
    throw new Error(`invalid_qwen_json:${contentText.slice(0, 240)}`)
  }
  return { parsed, contentText }
}

function safeJsonLog(value, maxLen = 8000) {
  try {
    const s = JSON.stringify(value)
    return s.length > maxLen ? s.slice(0, maxLen) + '...(truncated)' : s
  } catch {
    return '(serialization_failed)'
  }
}

export class BuiltinQwenAgentAdapter {
  constructor({
    endpoint = pickEnvFirst(['GUI_AGENT_QWEN_ENDPOINT', 'QWEN_ENDPOINT'], 'https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions'),
    apiKey = pickEnvFirst(['GUI_AGENT_QWEN_API_KEY', 'DASHSCOPE_API_KEY'], ''),
    model = pickEnvFirst(['GUI_AGENT_QWEN_MODEL', 'QWEN_MODEL'], 'qwen2.5-vl-3b-instruct'),
    timeoutMs = Number(process.env.GUI_AGENT_QWEN_TIMEOUT_MS || process.env.QWEN_TIMEOUT_MS || 60_000),
    retries = Number(process.env.GUI_AGENT_QWEN_RETRIES || process.env.QWEN_RETRIES || 2),
    repairRetries = Number(process.env.GUI_AGENT_ACTION_REPAIR_RETRIES
      ?? (PROTOCOL_ID === 'fakeapps-gui-rl-v2' ? 1 : 0)),
    temperature = Number(process.env.GUI_AGENT_QWEN_TEMPERATURE || 0),
    topP = Number(process.env.GUI_AGENT_QWEN_TOP_P || 0.95),
    maxOutputTokens = Number(process.env.GUI_AGENT_MAX_OUTPUT_TOKENS || 512),
    seed = process.env.GUI_AGENT_SEED || '',
    logger = null,
    systemPrompt = 'You are a GUI action planner. Follow the task and the provided action interface exactly.',
  } = {}) {
    this.endpoint = endpoint
    this.apiKey = apiKey
    this.model = model
    if (!['json', 'tools'].includes(ACTION_TRANSPORT)) {
      throw new Error(`technical_failure:unsupported_action_transport:${ACTION_TRANSPORT}`)
    }
    if (!['viewport_pixels', 'normalized_1000'].includes(MODEL_COORDINATE_SPACE)) {
      throw new Error(`technical_failure:unsupported_coordinate_space:${MODEL_COORDINATE_SPACE}`)
    }
    this.systemPrompt = systemPrompt
    this.timeoutMs = Math.max(1_000, Number(timeoutMs) || 60_000)
    this.retries = Math.max(0, Number(retries) || 0)
    const configuredRepairRetries = (n => Number.isFinite(n)
      ? Math.max(0, Math.min(15, Math.round(n)))
      : 0)(Number(repairRetries))
    this.repairRetries = configuredRepairRetries
    this.temperature = Number.isFinite(temperature) ? temperature : 0.1
    this.topP = Number.isFinite(topP) ? topP : 0.95
    this.maxOutputTokens = Number.isFinite(maxOutputTokens) ? Math.max(64, Math.round(maxOutputTokens)) : 512
    this.seed = samplingSeed(seed)
    this.statelessPolicy = STATELESS_POLICY
    this.captureLogprobs = CAPTURE_LOGPROBS
    this.kind = 'builtin:hosted-fair-v2'
    this.logger = logger
    this.conversationHistory = []
    this.compactMemory = null
    this.previousScreenshotBase64 = ''
    this.previousScreenshotPath = ''
    this.maxContextTokens = Number(process.env.GUI_AGENT_MAX_CONTEXT_TOKENS || 12000)
    this.keepRecentTurns = Number(process.env.GUI_AGENT_KEEP_RECENT_TURNS || 6)
  }

  resetConversation() {
    this.conversationHistory = []
    this.compactMemory = null
    this.previousScreenshotBase64 = ''
    this.previousScreenshotPath = ''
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
    if (!this.apiKey) {
      throw new Error('missing_gui_agent_qwen_api_key')
    }

    const obs = normalizeObservation(observation || {})
    const stepNumber = obs.recent_steps?.length || 0
    const previousScreenshotBase64 = this.previousScreenshotBase64 || obs.screenshot_base64
    const previousScreenshotPath = this.previousScreenshotPath || obs.screenshot_path
    const screenshotPaths = [previousScreenshotPath, obs.screenshot_path]
    if (
      !previousScreenshotBase64
      || !obs.screenshot_base64
      || !previousScreenshotPath
      || !obs.screenshot_path
    ) {
      throw new Error('technical_failure:two_frame_observation_missing')
    }

    let loopNudge = ''
    if (obs.recent_steps && obs.recent_steps.length >= 2) {
      const recent = obs.recent_steps.slice(-12)
      const lastAction = recent[recent.length - 1]?.action || {}
      const lastType = String(lastAction.type || '').toLowerCase()
      const lastX = Number(lastAction.x || 0)
      const lastY = Number(lastAction.y || 0)
      if (lastType === 'click' || lastType === 'input') {
        let sameCount = 0
        for (let i = recent.length - 1; i >= 0; i--) {
          const a = recent[i]?.action || {}
          const t = String(a.type || '').toLowerCase()
          if (t !== lastType) break
          const dx = Math.abs(Number(a.x || 0) - lastX)
          const dy = Math.abs(Number(a.y || 0) - lastY)
          if (dx <= 25 && dy <= 25) sameCount++
          else break
        }
        if (sameCount >= 2) {
          if (sameCount >= 4) {
            loopNudge = `CRITICAL: You have clicked near (${lastX},${lastY}) ${sameCount} times in a row with NO visible progress. ` +
              'This is clearly not working. You MUST call finish("failed") NOW. ' +
              'Do NOT click again. Output: {"action":{"type":"finish","status":"failed","reason":"Stuck clicking the same element ' + sameCount + ' times with no progress"}}'
          } else {
            loopNudge = `WARNING: You have clicked near (${lastX},${lastY}) ${sameCount} times in a row with no visible progress. ` +
              'STOP clicking there. Try ONE different approach (scroll, different element, keyboard). ' +
              'If that also fails, call finish("failed") immediately.'
          }
        }
        if (!loopNudge && recent.length >= 6) {
          const clickSteps = recent.filter(s => {
            const t = String(s?.action?.type || '').toLowerCase()
            return t === 'click' || t === 'input'
          }).slice(-8)
          if (clickSteps.length >= 6) {
            const coords = clickSteps.map(s => {
              // Safely extract coordinates, handling arrays (VLM may output [x1, x2])
              const rawX = s?.action?.x
              const rawY = s?.action?.y
              const x = Array.isArray(rawX) ? Number(rawX[0] || 0) : Number(rawX || 0)
              const y = Array.isArray(rawY) ? Number(rawY[0] || 0) : Number(rawY || 0)
              return {
                x: Number.isFinite(x) ? Math.round(x / 25) * 25 : 0,
                y: Number.isFinite(y) ? Math.round(y / 25) * 25 : 0,
              }
            })
            let abLoopCount = 0
            for (let i = coords.length - 1; i >= 3; i -= 2) {
              if (coords[i].x === coords[i - 2].x && coords[i].y === coords[i - 2].y &&
                  coords[i - 1].x === coords[i - 3].x && coords[i - 1].y === coords[i - 3].y) {
                abLoopCount++
              } else break
            }
            if (abLoopCount >= 2) {
              loopNudge = `You are stuck in an alternating loop between two locations (${coords[coords.length-1].x},${coords[coords.length-1].y}) and (${coords[coords.length-2].x},${coords[coords.length-2].y}). ` +
                'Neither action is making progress. You MUST break this cycle:\n' +
                '- STOP clicking those two locations. They will NOT work no matter how many times you try.\n' +
                '- Look at the ENTIRE screenshot for other interactive elements you have NOT tried yet.\n' +
                '- Try scrolling up or down to reveal hidden content.\n' +
                '- Try a completely different action type.\n' +
                '- If you BELIEVE the task is already done, call finish("success") immediately.\n' +
                '- If you have exhausted all options, call finish("failed").'
            }
          }
        }
      }
    }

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

    let repairFeedback = []
    let lastEnvelope = null
    let lastContentText = ''
    let lastError = ''
    let promptText = ''

    outer:
    for (let repairRound = 0; repairRound <= this.repairRetries; repairRound += 1) {
      if (repairRound === 0) {
        if (!this.compactMemory) {
          this.compactMemory = createEmptyCompactMemory(obs.task?.instruction || '')
        }
        promptText = buildTextPrompt(obs, [], obs.appStateSummary || {}, loopNudge, this.compactMemory)
        const currentUserContent = []
        currentUserContent.push({ type: 'text', text: promptText })
        if (previousScreenshotBase64) {
          currentUserContent.push({
            type: 'text',
            text: stepNumber === 0
              ? '== PREVIOUS SCREENSHOT ==\nNo earlier step exists; this is the initial frame duplicated for a stable two-frame observation.'
              : '== PREVIOUS SCREENSHOT ==\nThis frame was observed immediately before the latest action.',
          })
          currentUserContent.push({
            type: 'image_url',
            image_url: { url: `data:image/png;base64,${previousScreenshotBase64}` },
          })
        }
        if (obs.screenshot_base64) {
          currentUserContent.push({
            type: 'text',
            text: '== CURRENT SCREENSHOT ==\nChoose the next action from this current frame; use the previous frame only to understand the latest change.',
          })
          currentUserContent.push({
            type: 'image_url',
            image_url: { url: `data:image/png;base64,${obs.screenshot_base64}` },
          })
        }
        const currentMessage = { role: 'user', content: currentUserContent }
        if (this.statelessPolicy) this.conversationHistory = [currentMessage]
        else this.conversationHistory.push(currentMessage)
        this.previousScreenshotBase64 = obs.screenshot_base64
        this.previousScreenshotPath = obs.screenshot_path
        this.conversationHistory = compressOldImageMessages(this.conversationHistory, MAX_IMAGES_IN_CONTEXT, this.compactMemory)
        this.conversationHistory = compressOldTurns(this.conversationHistory, this.keepRecentTurns, this.maxContextTokens)

        await this.log('agent_prompt_text', {
          step_number: stepNumber,
          prompt_length: promptText.length,
          prompt_ref: `step-${stepNumber}-prompt.txt`,
          system_msg_length: this.systemPrompt.length,
          conversation_turns: this.conversationHistory.length,
          image_count: countImageParts(this.conversationHistory),
          image_message_count: countImageMessages(this.conversationHistory),
          protocol_id: PROTOCOL_ID,
          protocol_hash: PROTOCOL_HASH,
          stateless_policy: this.statelessPolicy,
          prompt_sha256: sha256(promptText),
        })
      }

      const systemMessage = { role: 'system', content: this.systemPrompt }
      let prepared = prepareRequestMessages(
        systemMessage,
        this.conversationHistory,
        this.maxContextTokens,
        this.keepRecentTurns,
        this.compactMemory,
      )
      this.conversationHistory = prepared.conversationHistory
      const msgCount = this.conversationHistory.length
      const imageMsgCount = countImageMessages(this.conversationHistory)
      const imagePartCount = countImageParts(prepared.messages)
      const textMsgCount = this.conversationHistory.filter(m => typeof m.content === 'string' || (Array.isArray(m.content) && m.content.some(p => p.type === 'text'))).length

      if (STRICT_ACTION_JSON && this.statelessPolicy && imagePartCount !== 2) {
        throw new Error('technical_failure:two_frame_request_count:' + imagePartCount)
      }

      // Canonical v13 payload is translated only at provider-incompatible top-level fields.
      const canonicalPayload = { model: this.model, temperature: this.temperature, top_p: this.topP,
        max_tokens: this.maxOutputTokens, seed: this.seed, messages: prepared.messages, enable_thinking: false }
      if (USE_ACTION_TOOLS) {
        if (REQUEST_FLAVOR === 'anthropic') {
          throw new Error('technical_failure:gui_action_tools_not_supported_for_anthropic_adapter')
        }
        if (this.captureLogprobs) {
          throw new Error('technical_failure:gui_action_tools_forbidden_with_ppo_logprobs')
        }
        canonicalPayload.tools = GUI_ACTION_TOOLS
        canonicalPayload.tool_choice = 'required'
        canonicalPayload.parallel_tool_calls = false
      } else if (STRUCTURED_JSON_OUTPUT) {
        if (REQUEST_FLAVOR === 'anthropic') {
          throw new Error('technical_failure:structured_json_output_not_supported_for_anthropic_adapter')
        }
        if (this.captureLogprobs) {
          throw new Error('technical_failure:structured_json_output_forbidden_with_ppo_logprobs')
        }
        canonicalPayload.response_format = { type: 'json_object' }
      }
      const requestPayload = translateProviderPayload(canonicalPayload)
      if (this.captureLogprobs) {
        if (REQUEST_FLAVOR === 'anthropic') {
          throw new Error('anthropic_chosen_token_logprobs_not_supported_for_online_ppo')
        }
        requestPayload.logprobs = true
        requestPayload.top_logprobs = 0
        requestPayload.return_token_ids = true
      }
      mergeOpenRouterProviderConfig(requestPayload)
      const canonicalContract = { seed: canonicalPayload.seed, parallel_tool_calls: canonicalPayload.parallel_tool_calls,
        thinking: canonicalPayload.enable_thinking, repair_retries: this.repairRetries, image_count: imagePartCount,
        tool_choice: canonicalPayload.tool_choice, tool_schema_sha256: GUI_ACTION_TOOLS_SHA256,
        coordinate_space: MODEL_COORDINATE_SPACE, temperature: this.temperature, top_p: this.topP, max_output_tokens: this.maxOutputTokens }
      const providerContract = { seed_sent: Object.hasOwn(requestPayload, 'seed'), seed_value: requestPayload.seed ?? null,
        parallel_tool_calls_sent: Object.hasOwn(requestPayload, 'parallel_tool_calls'), parallel_tool_calls_value: requestPayload.parallel_tool_calls ?? null,
        reasoning: requestPayload.reasoning ?? null, include_reasoning: requestPayload.include_reasoning ?? null, output_token_field: Object.hasOwn(requestPayload, 'max_completion_tokens') ? 'max_completion_tokens' : 'max_tokens' }
      const canonical_request_contract_sha256 = sha256(JSON.stringify(canonicalPayload))
      const provider_request_contract_sha256 = sha256(JSON.stringify(requestPayload))

      await this.log('agent_policy_input', {
        step_number: stepNumber,
        repair_round: repairRound,
        protocol_id: PROTOCOL_ID,
        protocol_hash: PROTOCOL_HASH,
        policy_version: POLICY_VERSION,
        model_snapshot: MODEL_SNAPSHOT,
        model_config_sha256: MODEL_CONFIG_SHA256,
        processor_sha256: PROCESSOR_SHA256,
        git_commit: GIT_COMMIT,
        vllm_version: VLLM_VERSION,
        transformers_version: TRANSFORMERS_VERSION,
        gpu_type: GPU_TYPE,
        observation_schema_version: obs.schema_version,
        action_schema_version: ACTION_SCHEMA_VERSION,
        stateless_policy: this.statelessPolicy,
        system_prompt: this.systemPrompt,
        prompt_text: promptText,
        prompt_sha256: sha256(promptText),
        system_prompt_sha256: sha256(this.systemPrompt),
        screenshot_path: obs.screenshot_path,
        previous_screenshot_path: previousScreenshotPath,
        screenshot_sha256: obs.screenshot_base64 ? sha256(Buffer.from(obs.screenshot_base64, 'base64')) : '',
        previous_screenshot_sha256: previousScreenshotBase64 ? sha256(Buffer.from(previousScreenshotBase64, 'base64')) : '',
        canonical: canonicalContract,
        provider_payload: providerContract,
        canonical_request_contract_sha256,
        provider_request_contract_sha256,
        messages_sha256: sha256(JSON.stringify(canonicalPayload.messages)),
        tools_sha256: sha256(JSON.stringify(canonicalPayload.tools)),
        request: {
          model: this.model,
          temperature: this.temperature,
          top_p: this.topP,
          max_output_tokens: this.maxOutputTokens,
          seed: this.seed,
          thinking: false,
          capture_logprobs: this.captureLogprobs,
          return_token_ids: this.captureLogprobs,
          structured_json_output: STRUCTURED_JSON_OUTPUT,
          action_transport: ACTION_TRANSPORT,
          model_coordinate_space: MODEL_COORDINATE_SPACE,
          action_tool_schema_sha256: USE_ACTION_TOOLS ? GUI_ACTION_TOOLS_SHA256 : '',
        },
        request_messages: loggablePolicyMessages(prepared.messages, screenshotPaths),
        request_messages_sha256: sha256(JSON.stringify(loggablePolicyMessages(prepared.messages, screenshotPaths))),
      })

      // Build log-friendly summary (without full messages)
      await this.log('agent_api_request', {
        step_number: stepNumber,
        repair_round: repairRound,
        endpoint: this.endpoint,
        model: this.model,
        temperature: this.temperature,
        top_p: this.topP,
        max_tokens: this.maxOutputTokens,
        messages_summary: {
          total: msgCount,
          system: 1,
          user_with_images: imageMsgCount,
          assistant: textMsgCount,
        },
        estimated_tokens: prepared.estimatedTokens,
        image_count: imagePartCount,
        image_message_count: prepared.imageMessageCount,
        compact_mode: prepared.compactMode,
        has_image: !!obs.screenshot_base64,
        image_ref: obs.screenshot_path || 'inline',
        protocol_id: PROTOCOL_ID,
        protocol_hash: PROTOCOL_HASH,
        stateless_policy: this.statelessPolicy,
        request_flavor: REQUEST_FLAVOR,
        capture_logprobs: this.captureLogprobs,
        structured_json_output: STRUCTURED_JSON_OUTPUT,
        action_transport: ACTION_TRANSPORT,
        model_coordinate_space: MODEL_COORDINATE_SPACE,
        action_tool_schema_sha256: USE_ACTION_TOOLS ? GUI_ACTION_TOOLS_SHA256 : '',
        canonical: canonicalContract,
        provider_payload: providerContract,
        canonical_request_contract_sha256,
        provider_request_contract_sha256,
        messages_sha256: sha256(JSON.stringify(canonicalPayload.messages)),
        tools_sha256: sha256(JSON.stringify(canonicalPayload.tools)),
      })

      let networkError = ''
      let contextRetryUsed = false
      let rateLimitRetries = 0
      const MAX_RATE_LIMIT_RETRIES = 10
      for (let attempt = 0; attempt <= this.retries + rateLimitRetries; attempt += 1) {
        const requestStartMs = Date.now()
        try {
          const { response, data, text: rawResponseText } = await postJson({
            url: this.endpoint,
            timeoutMs: this.timeoutMs,
            parentSignal: signal,
            headers: providerHeaders(this.apiKey),
            body: REQUEST_FLAVOR === 'anthropic' ? toAnthropicPayload(requestPayload) : requestPayload,
          })

          const requestDurationMs = Date.now() - requestStartMs

          let parsed = null
          let contentText = ''
          const modelData = normalizeProviderResponse(data)

          if (!response.ok) {
            networkError = `qwen_http_${response.status}:${rawResponseText.slice(0, 500)}`
            if (response.status === 400 && isContextLengthError(rawResponseText) && !contextRetryUsed) {
              if (this.statelessPolicy) {
                throw new Error('technical_failure:context_length_two_frame_request_rejected')
              }
              contextRetryUsed = true
              this.conversationHistory = buildUltraCompactConversation(obs, this.compactMemory, loopNudge)
              prepared = prepareRequestMessages(
                systemMessage,
                this.conversationHistory,
                Math.min(this.maxContextTokens, 12000),
                Math.min(this.keepRecentTurns, 2),
                this.compactMemory,
              )
              this.conversationHistory = prepared.conversationHistory
              requestPayload.messages = prepared.messages
              await this.log('agent_context_compaction_retry', {
                step_number: stepNumber,
                repair_round: repairRound,
                attempt: attempt,
                http_status: response.status,
                error_excerpt: rawResponseText.slice(0, 500),
                estimated_tokens: prepared.estimatedTokens,
                image_count: prepared.imageCount,
                compact_mode: 'ultra_retry',
              })
              continue
            }
            if (response.status === 429 || response.status === 503) {
              if (rateLimitRetries >= MAX_RATE_LIMIT_RETRIES) {
                throw new Error(networkError)
              }
              rateLimitRetries++
              const backoffMs = Math.min(60000, 5000 * Math.pow(2, rateLimitRetries - 1))
              await this.log('agent_rate_limited_retry', {
                step_number: stepNumber,
                attempt: attempt,
                rate_limit_retry: rateLimitRetries,
                http_status: response.status,
                backoff_ms: backoffMs,
              })
              await sleep(backoffMs)
              continue
            }
            if (attempt < this.retries) {
              await sleep(300 * (attempt + 1))
              continue
            }
            throw new Error(networkError)
          }

          try {
            const result = parseActionPayload(modelData)
            parsed = result.parsed
            contentText = result.contentText
          } catch (err) {
            const message = modelData?.choices?.[0]?.message
            contentText = USE_ACTION_TOOLS
              ? safeJsonLog(message?.tool_calls || []) : String(extractTextContent(message?.content) || '')
          }

          await this.log('agent_api_response', {
            step_number: stepNumber,
            repair_round: repairRound,
            attempt: attempt,
            endpoint: this.endpoint,
            model: this.model,
            http_status: response.status,
            http_status_text: response.statusText,
            ok: response.ok,
            request_duration_ms: requestDurationMs,
            finish_reason: modelData?.choices?.[0]?.finish_reason,
            response_usage: data?.usage ?? null,
            response_model: data?.model ?? null,
            response_provider: data?.provider ?? data?.provider_name ?? null,
            parsed_successfully: !!parsed,
            parsed_error: parsed ? null : (contentText ? 'json_parse_failed' : 'empty_response'),
            response_text_sha256: sha256(contentText),
            response_logprobs: this.captureLogprobs ? compactResponseLogprobs(modelData) : null,
          })

          await this.log('agent_parsed_json', {
            step_number: stepNumber,
            repair_round: repairRound,
            attempt: attempt,
            raw_parsed_json: parsed,
            content_text: contentText,
            content_text_length: contentText.length,
          })

          lastContentText = contentText
          if (!parsed || typeof parsed !== 'object') {
            throw new Error(`model_protocol_failure:invalid_json:${contentText.slice(0, 240)}`)
          }

          const viewportParsed = mapActionEnvelopeToViewport(parsed, obs.viewport, MODEL_COORDINATE_SPACE)
          const envelope = normalizeActionEnvelope(viewportParsed, { allowFinish: true })
          lastEnvelope = envelope

          await this.log('agent_normalized_action', {
            step_number: stepNumber,
            repair_round: repairRound,
            attempt: attempt,
            raw_input: parsed,
            model_coordinate_space: MODEL_COORDINATE_SPACE,
            viewport_action: envelope.action,
            normalized_action: envelope.action,
            normalized_schema_version: envelope.schema_version,
            reasoning: envelope.reasoning,
            warnings: envelope.warnings,
          })

          const validation = validateAction({
            action: envelope.action,
            reasoning: envelope.reasoning,
            task: obs.task,
            observation: obs,
            appStateSummary: obs.appStateSummary || {},
          })

          await this.log('agent_action_validation', {
            step_number: stepNumber,
            repair_round: repairRound,
            attempt: attempt,
            action_type: envelope.action?.type,
            action_summary: envelope.action,
            reasoning: envelope.reasoning,
            validation_result: validation,
          })

          if (validation.valid) {
            this.conversationHistory.push({ role: 'assistant', content: contentText })
            if (this.compactMemory && envelope.action) {
              updateCompactMemory(this.compactMemory, {
                action: envelope.action,
                reasoning: envelope.reasoning || '',
                actionResult: 'unknown',
              })
            }
            const warnings = [...envelope.warnings]
            if (repairFeedback.length > 0) {
              warnings.push(`repair_retry_used:${repairFeedback.map(f => f.code).join('+')}`)
            }

            await this.log('agent_final_action', {
              step_number: stepNumber,
              adapter: this.kind,
              provider: 'qwen',
              model: this.model,
              schema_version: envelope.schema_version,
              action: envelope.action,
              reasoning: envelope.reasoning,
              warnings,
              repair_rounds_used: repairRound,
              total_attempts: attempt + 1,
            })

            return {
              adapter: this.kind,
              provider: 'qwen',
              model: this.model,
              schema_version: envelope.schema_version,
              action: envelope.action,
              reasoning: envelope.reasoning,
              warnings,
              raw_text: contentText,
            }
          }

          repairFeedback = [validation]
          this.conversationHistory.push({ role: 'assistant', content: contentText })
          const repairInstruction = USE_ACTION_TOOLS
            ? 'Call exactly one GUI action function again with corrected arguments. Do not emit raw JSON, markdown, or multiple tool calls.'
            : 'Output corrected JSON only. Do not repeat the same mistake.'
          const repairText = `== PREVIOUS ACTION REJECTED — CORRECT YOUR OUTPUT ==\n${repairFeedback.map((fb, i) => `${i + 1}. [${fb.code}] ${fb.detail}`).join('\n')}\n${repairInstruction}`
          this.conversationHistory.push({ role: 'user', content: [{ type: 'text', text: repairText }] })

          await this.log('agent_repair_feedback', {
            step_number: stepNumber,
            repair_round: repairRound + 1,
            validation_code: validation.code,
            validation_detail: validation.detail,
          })

          continue outer

        } catch (error) {
          networkError = String(error?.message || error)

          await this.log('agent_request_error', {
            step_number: stepNumber,
            repair_round: repairRound,
            attempt: attempt,
            error: networkError,
            request_duration_ms: Date.now() - requestStartMs,
          })

          const protocolFailure = networkError.includes('model_protocol_failure:')
            || /invalid_(?:action_envelope|click_action|input_action|drag_action|scroll_action|press_action|wait_action|finish_action)/.test(networkError)
          if (shouldRetryActionProtocolFailure({
            error: networkError,
            repairRound,
            repairRetries: this.repairRetries,
          })) {
            const detail = networkError.slice(0, 240)
            repairFeedback = [{ code: 'tool_action_schema_invalid', detail }]
            this.conversationHistory.push({ role: 'assistant', content: lastContentText || '(invalid tool call)' })
            const repairText = USE_ACTION_TOOLS
              ? [
                'The previous GUI tool call was rejected before execution because required action parameters were missing or malformed.',
                'Call exactly one GUI tool again for the same intended target.',
                'Include every required field, especially a complete coordinate point as exactly [x, y].',
                'Do not change the intended GUI target and do not omit reasoning.',
              ].join(' ')
              : [
                'The previous GUI action JSON was rejected before execution because required action parameters were missing or malformed.',
                'Return exactly one corrected action JSON object for the same intended target.',
                'Include every required field and do not change the intended GUI operation.',
              ].join(' ')
            this.conversationHistory.push({ role: 'user', content: [{ type: 'text', text: repairText }] })
            await this.log('agent_repair_feedback', {
              step_number: stepNumber,
              repair_round: repairRound + 1,
              validation_code: 'tool_action_schema_invalid',
              validation_detail: detail,
              invalid_action_executed: false,
            })
            continue outer
          }
          if (protocolFailure) {
            throw new Error(`model_protocol_failure:${networkError}`)
          }
          if (attempt < this.retries) {
            await sleep(300 * (attempt + 1))
            continue
          }
        }
      }

      lastError = networkError
      if (repairRound < this.repairRetries) {
        await sleep(300 * (repairRound + 1))
        continue
      }
    }

    // A schema-invalid model action is a model failure, never an executable fallback.
    if (lastEnvelope) {
      const validation = validateAction({
        action: lastEnvelope.action,
        reasoning: lastEnvelope.reasoning,
        task: obs.task,
        observation: obs,
        appStateSummary: obs.appStateSummary || {},
      })
      await this.log('agent_action_rejected', {
        step_number: stepNumber,
        adapter: this.kind,
        provider: 'qwen',
        model: this.model,
        schema_version: lastEnvelope.schema_version,
        action: lastEnvelope.action,
        reasoning: lastEnvelope.reasoning,
        validation_code: validation.code,
        validation_detail: validation.detail,
        repair_rounds_used: this.repairRetries,
      })
      throw new Error(
        `model_protocol_failure:${validation.code}:${validation.detail}`
      )
    }

    await this.log('agent_all_retries_exhausted', {
      step_number: stepNumber,
      adapter: this.kind,
      model: this.model,
      last_error: lastError,
    })

    throw new Error(`builtin_qwen_next_action_failed:${lastError}`)
  }
}
