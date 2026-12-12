const integer = description => ({ type: 'integer', description })
const text = description => ({ type: 'string', description })
const point = description => ({
  type: 'array',
  description: `${description} Exactly [x, y], with each axis normalized to the integer range 0..1000.`,
  items: { type: 'integer', minimum: 0, maximum: 1000 },
  minItems: 2,
  maxItems: 2,
})
const reasoning = {
  type: 'string',
  description: 'Briefly explain why this is the best next action from the current screenshot.',
}

function parameters(properties, required) {
  return {
    type: 'object',
    properties: { ...properties, reasoning },
    required: [...required, 'reasoning'],
    additionalProperties: false,
  }
}

function tool(name, description, properties, required) {
  return {
    type: 'function',
    function: {
      name,
      description,
      parameters: parameters(properties, required),
    },
  }
}

export const GUI_ACTION_TOOLS = Object.freeze([
  tool(
    'gui_click',
    'Click one visible point in the current GUI.',
    {
      point: point('Center point of the visible click target.'),
      button: { type: 'string', enum: ['left', 'middle', 'right'] },
      click_count: { type: 'integer', minimum: 1, maximum: 3 },
      text_hint: text('Optional visible label of the target.'),
    },
    ['point'],
  ),
  tool(
    'gui_input_coordinates',
    'Type text into a field at visible viewport coordinates.',
    {
      text: text('Exact text to type.'),
      point: point('Point inside the visible target field.'),
      mode: { type: 'string', enum: ['replace', 'append'] },
    },
    ['text', 'point'],
  ),
  tool(
    'gui_input_focused',
    'Type text only when the intended field is already focused.',
    {
      text: text('Exact text to type.'),
      mode: { type: 'string', enum: ['replace', 'append'] },
    },
    ['text'],
  ),
  tool(
    'gui_drag',
    'Drag continuously from one visible viewport point to another.',
    {
      start: point('Visible drag start point.'),
      end: point('Visible drag end point.'),
      steps: { type: 'integer', minimum: 1, maximum: 80 },
      duration_ms: { type: 'integer', minimum: 0, maximum: 5000 },
    },
    ['start', 'end'],
  ),
  tool(
    'gui_scroll',
    'Scroll the GUI by signed horizontal and vertical deltas.',
    {
      deltaX: integer('Signed horizontal scroll delta.'),
      deltaY: integer('Signed vertical scroll delta; positive moves down.'),
      originX: integer('Optional horizontal scroll origin.'),
      originY: integer('Optional vertical scroll origin.'),
    },
    ['deltaX', 'deltaY'],
  ),
  tool(
    'gui_press',
    'Press one keyboard key, optionally with standard modifiers.',
    {
      key: text('Keyboard key name such as Enter, Escape, Tab, or ArrowDown.'),
      modifiers: {
        type: 'array',
        items: { type: 'string', enum: ['Alt', 'Control', 'Meta', 'Shift'] },
      },
    },
    ['key'],
  ),
  tool(
    'gui_wait',
    'Wait briefly for an in-progress GUI update.',
    {
      ms: { type: 'integer', minimum: 0, maximum: 60000 },
    },
    ['ms'],
  ),
  tool(
    'gui_finish',
    'End the current task only when it is complete or cannot be completed.',
    {
      status: { type: 'string', enum: ['success', 'failed'] },
      reason: text('Specific completion evidence or failure reason.'),
    },
    ['status', 'reason'],
  ),
])

const TOOL_ACTION_TYPES = Object.freeze({
  gui_click: 'click',
  gui_input_coordinates: 'input',
  gui_input_focused: 'input',
  gui_drag: 'drag',
  gui_scroll: 'scroll',
  gui_press: 'press',
  gui_wait: 'wait',
  gui_finish: 'finish',
})

function parseArguments(value) {
  if (value && typeof value === 'object' && !Array.isArray(value)) return value
  if (typeof value !== 'string' || !value.trim()) {
    throw new Error('model_protocol_failure:tool_arguments_missing')
  }
  try {
    const parsed = JSON.parse(value)
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('not_object')
    return parsed
  } catch {
    throw new Error('model_protocol_failure:tool_arguments_invalid_json')
  }
}

export function parseGuiActionToolCall(modelData = {}) {
  const message = modelData?.choices?.[0]?.message
  const calls = message?.tool_calls
  if (!Array.isArray(calls) || calls.length === 0) {
    throw new Error('model_protocol_failure:gui_action_tool_call_missing')
  }
  if (calls.length !== 1) {
    throw new Error(`model_protocol_failure:expected_one_gui_action_tool_call:${calls.length}`)
  }

  const call = calls[0]
  if (call?.type !== 'function' || !call.function) {
    throw new Error('model_protocol_failure:invalid_gui_action_tool_call')
  }
  const name = String(call.function.name || '')
  const type = TOOL_ACTION_TYPES[name]
  if (!type) throw new Error(`model_protocol_failure:unknown_gui_action_tool:${name}`)

  const args = parseArguments(call.function.arguments)
  const { reasoning: argumentReasoning, ...actionArgs } = args
  const action = { type, ...actionArgs }
  if (name === 'gui_input_focused') action.target = 'focused'
  if (name === 'gui_click' || name === 'gui_input_coordinates') {
    if (Array.isArray(actionArgs.point) && actionArgs.point.length === 2) {
      action.x = actionArgs.point[0]
      action.y = actionArgs.point[1]
    } else if (actionArgs.point && typeof actionArgs.point === 'object') {
      action.x = actionArgs.point.x
      action.y = actionArgs.point.y
    }
    delete action.point
  }
  if (name === 'gui_drag') {
    if (Array.isArray(actionArgs.start) && actionArgs.start.length === 2) {
      action.startX = actionArgs.start[0]
      action.startY = actionArgs.start[1]
    } else if (actionArgs.start && typeof actionArgs.start === 'object') {
      action.startX = actionArgs.start.x
      action.startY = actionArgs.start.y
    }
    if (Array.isArray(actionArgs.end) && actionArgs.end.length === 2) {
      action.endX = actionArgs.end[0]
      action.endY = actionArgs.end[1]
    } else if (actionArgs.end && typeof actionArgs.end === 'object') {
      action.endX = actionArgs.end.x
      action.endY = actionArgs.end.y
    }
    delete action.start
    delete action.end
  }
  const contentReasoning = typeof message.content === 'string' ? message.content.trim() : ''
  const parsed = {
    action,
    reasoning: typeof argumentReasoning === 'string' && argumentReasoning.trim()
      ? argumentReasoning.trim()
      : contentReasoning,
  }
  return {
    parsed,
    contentText: JSON.stringify(parsed),
    toolCallId: String(call.id || ''),
    toolName: name,
  }
}
