import assert from 'node:assert/strict'
import fs from 'node:fs'
import test from 'node:test'
import { VISUAL_READINESS_DEFAULTS } from '../../tmp_GUI_Agent/src/playwrightHarness.mjs'

import {
  GUI_ACTION_TOOLS,
  parseGuiActionToolCall,
} from '../../tmp_GUI_Agent/src/agentAdapters/guiActionTools.mjs'
import { normalizeActionEnvelope } from '../../tmp_GUI_Agent/src/agentAdapters/protocol.mjs'

function response(name, args, content = '') {
  return {
    choices: [{
      message: {
        content,
        tool_calls: [{
          id: 'call-1',
          type: 'function',
          function: { name, arguments: JSON.stringify(args) },
        }],
      },
    }],
  }
}

test('declares typed schemas for every GUI action path', () => {
  assert.deepEqual(
    GUI_ACTION_TOOLS.map(item => item.function.name),
    ['gui_click', 'gui_input_coordinates', 'gui_input_focused', 'gui_drag', 'gui_scroll', 'gui_press', 'gui_wait', 'gui_finish'],
  )
  for (const item of GUI_ACTION_TOOLS) {
    assert.equal(item.type, 'function')
    assert.equal(item.function.parameters.additionalProperties, false)
    assert.ok(item.function.parameters.required.length > 0)
    for (const property of Object.values(item.function.parameters.properties)) {
      if (property.type === 'array' && property.description?.includes('[x, y]')) {
        assert.equal(property.items.minimum, 0)
        assert.equal(property.items.maximum, 1000)
        assert.equal(property.minItems, 2)
        assert.equal(property.maxItems, 2)
      }
    }
  }
})

test('v13 freezes visual readiness and one required xgrammar-compatible Hermes tool call per policy step', () => {
  const protocol = JSON.parse(fs.readFileSync(
    new URL('../../configs/experiment_protocols/gui_rl_v13.json', import.meta.url),
    'utf8',
  ))
  assert.equal(protocol.protocol_id, 'fakeapps-gui-rl-v13')
  assert.equal(protocol.observation.visual_readiness.minimum_png_bytes, 8_000)
  assert.equal(VISUAL_READINESS_DEFAULTS.minScreenshotBytes, protocol.observation.visual_readiness.minimum_png_bytes)
  assert.equal(protocol.observation.visual_readiness.root_stability_samples, 2)
  assert.equal(protocol.observation.visual_readiness.root_minimum_stable_ms, 300)
  assert.equal(protocol.observation.visual_readiness.failure_disposition, 'technical_failure')
  assert.equal(protocol.action.transport, 'tools')
  assert.equal(protocol.action.tool_choice, 'required')
  assert.equal(protocol.action.local_vllm_tool_call_parser, 'hermes')
  assert.equal(protocol.action.local_vllm_auto_tool_choice, true)
  assert.equal(protocol.action.local_vllm_schema_backend, 'xgrammar')
  assert.equal(protocol.action.parallel_tool_calls, false)
  assert.equal(protocol.action.tool_call_count, 1)
  assert.equal(protocol.action.schema_constrained_decoding, true)

  const adapter = fs.readFileSync(
    new URL('../../tmp_GUI_Agent/src/agentAdapters/builtinQwenAdapter.mjs', import.meta.url),
    'utf8',
  )
  assert.match(adapter, /requestPayload\.tool_choice = 'required'/)
  assert.match(adapter, /requestPayload\.parallel_tool_calls = false/)
  assert.doesNotMatch(JSON.stringify(GUI_ACTION_TOOLS), /uniqueItems/)
})

test('maps a typed click tool call into the existing strict envelope', () => {
  const result = parseGuiActionToolCall(response('gui_click', {
    point: [417, 263],
    reasoning: 'Select the visible Save button.',
  }))
  const envelope = normalizeActionEnvelope(result.parsed)
  assert.equal(envelope.action.type, 'click')
  assert.equal(envelope.action.x, 417)
  assert.equal(envelope.action.y, 263)
  assert.equal(envelope.reasoning, 'Select the visible Save button.')
})

test('preserves explicit flat coordinates returned by compatible providers', () => {
  const result = parseGuiActionToolCall(response('gui_click', {
    x: 520,
    y: 149,
    reasoning: 'Open the visible sort control.',
  }))
  const envelope = normalizeActionEnvelope(result.parsed)
  assert.deepEqual([envelope.action.x, envelope.action.y], [520, 149])
})

test('maps coordinate and focused input without semantic repair', () => {
  const coordinate = normalizeActionEnvelope(parseGuiActionToolCall(response('gui_input_coordinates', {
    text: 'Ada', point: [100, 200],
  })).parsed)
  assert.equal(coordinate.action.target, 'coordinates')
  assert.equal(coordinate.action.text, 'Ada')

  const focused = normalizeActionEnvelope(parseGuiActionToolCall(response('gui_input_focused', {
    text: 'Ada', mode: 'append',
  })).parsed)
  assert.equal(focused.action.target, 'focused')
  assert.equal(focused.action.mode, 'append')
})

test('maps all remaining typed calls through the canonical normalizer', () => {
  const cases = [
    ['gui_drag', { start: [1, 2], end: [3, 4], reasoning: 'Move it.' }, 'drag'],
    ['gui_scroll', { deltaX: 0, deltaY: 500, reasoning: 'Reveal content.' }, 'scroll'],
    ['gui_press', { key: 'Enter', modifiers: ['Control'], reasoning: 'Submit.' }, 'press'],
    ['gui_wait', { ms: 500, reasoning: 'Wait for loading.' }, 'wait'],
    ['gui_finish', { status: 'success', reason: 'Confirmation is visible.', reasoning: 'Done.' }, 'finish'],
  ]
  for (const [name, args, expected] of cases) {
    const envelope = normalizeActionEnvelope(parseGuiActionToolCall(response(name, args)).parsed)
    assert.equal(envelope.action.type, expected)
  }
})

test('fails closed for missing, multiple, unknown, or malformed tool calls', () => {
  assert.throws(() => parseGuiActionToolCall({ choices: [{ message: {} }] }), /tool_call_missing/)
  const multiple = response('gui_click', { point: { x: 1, y: 2 }, reasoning: 'Click.' })
  multiple.choices[0].message.tool_calls.push(multiple.choices[0].message.tool_calls[0])
  assert.throws(() => parseGuiActionToolCall(multiple), /expected_one/)
  assert.throws(() => parseGuiActionToolCall(response('shell_exec', {})), /unknown_gui_action_tool/)
  const malformed = response('gui_click', { point: { x: 1, y: 2 }, reasoning: 'Click.' })
  malformed.choices[0].message.tool_calls[0].function.arguments = '{bad'
  assert.throws(() => parseGuiActionToolCall(malformed), /arguments_invalid_json/)
})
