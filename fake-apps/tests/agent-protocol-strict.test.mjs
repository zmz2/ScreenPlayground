import assert from 'node:assert/strict'
import test from 'node:test'

import {
  normalizeActionEnvelope,
} from '../../tmp_GUI_Agent/src/agentAdapters/protocol.mjs'
import {
  parseStrictJsonFromText,
} from '../../tmp_GUI_Agent/src/agentAdapters/shared.mjs'
import {
  countImageParts,
  mapActionEnvelopeToViewport,
  shouldRetryActionProtocolFailure,
} from '../../tmp_GUI_Agent/src/agentAdapters/builtinQwenAdapter.mjs'

test('accepts the documented strict action envelope', () => {
  const result = normalizeActionEnvelope({
    action: { type: 'click', x: 120, y: 240 },
    reasoning: 'Select the visible row.',
  })
  assert.deepEqual(result.action, {
    type: 'click',
    x: 120,
    y: 240,
    button: 'left',
    click_count: 1,
    text_hint: '',
  })
})

test('strict policy parsing never invents missing coordinates', () => {
  assert.deepEqual(
    parseStrictJsonFromText('{"action":{"type":"click","x":10,"y":20}}'),
    { action: { type: 'click', x: 10, y: 20 } },
  )
  assert.equal(
    parseStrictJsonFromText('{"action":{"type":"click","x":10,"y="}}'),
    null,
  )
  assert.equal(
    parseStrictJsonFromText('MARKDOWN_FENCE {"action":{"type":"click","x":10,"y":20}}'),
    null,
  )
})

test('counts actual image parts in a two-frame request', () => {
  const messages = [{
    role: 'user',
    content: [
      { type: 'image_url', image_url: { url: 'previous' } },
      { type: 'image_url', image_url: { url: 'current' } },
    ],
  }]
  assert.equal(countImageParts(messages), 2)
})

test('maps the shared normalized model coordinate space to viewport pixels', () => {
  const click = mapActionEnvelopeToViewport({
    action: { type: 'click', x: 503, y: 642 },
    reasoning: 'Open Mistake Review.',
  }, { width: 1280, height: 940 }, 'normalized_1000')
  assert.deepEqual(click.action, { type: 'click', x: 644, y: 603 })
  const drag = mapActionEnvelopeToViewport({
    action: { type: 'drag', startX: 0, startY: 1000, endX: 1000, endY: 0 },
  }, { width: 1280, height: 940 }, 'normalized_1000')
  assert.deepEqual(drag.action, {
    type: 'drag', startX: 0, startY: 939, endX: 1279, endY: 0,
  })
  assert.throws(() => mapActionEnvelopeToViewport({
    action: { type: 'click', x: 1001, y: 10 },
  }, { width: 1280, height: 940 }, 'normalized_1000'), /normalized_coordinate_out_of_range:x/)
  const focused = { action: { type: 'input', target: 'focused', text: 'hello' } }
  assert.deepEqual(mapActionEnvelopeToViewport(focused, { width: 1280, height: 940 }, 'normalized_1000'), focused)
})

test('retries only action-schema failures within the shared configured bound', () => {
  assert.equal(shouldRetryActionProtocolFailure({
    error: 'model_protocol_failure:invalid_click_action:missing_xy',
    repairRound: 0,
    repairRetries: 1,
  }), true)
  assert.equal(shouldRetryActionProtocolFailure({
    error: 'model_protocol_failure:invalid_click_action:missing_xy',
    repairRound: 1,
    repairRetries: 1,
  }), false)
  assert.equal(shouldRetryActionProtocolFailure({
    error: 'qwen_http_500',
    repairRound: 0,
    repairRetries: 1,
  }), false)
  assert.equal(shouldRetryActionProtocolFailure({
    error: 'qwen_http_401:invalid_api_key',
    repairRound: 0,
    repairRetries: 1,
  }), false)
})

test('rejects direct actions and meaning-changing coordinate repairs', () => {
  assert.throws(
    () => normalizeActionEnvelope({ type: 'click', x: 10, y: 20 }),
    /invalid_action_envelope:missing_action_object/,
  )
  assert.throws(
    () => normalizeActionEnvelope({
      action: { type: 'click', x: [10, 20], y: [10, 20] },
    }),
    /invalid_click_action:missing_xy/,
  )
})

test('requires an explicit focused target when input coordinates are absent', () => {
  assert.throws(
    () => normalizeActionEnvelope({
      action: { type: 'input', text: 'hello' },
    }),
    /invalid_input_action:missing_xy_or_explicit_focused_target/,
  )
  const focused = normalizeActionEnvelope({
    action: { type: 'input', text: 'hello', target: 'focused' },
  })
  assert.equal(focused.action.target, 'focused')
})

test('rejects drag aliases, invalid modifiers and finish aliases', () => {
  assert.throws(
    () => normalizeActionEnvelope({
      action: {
        type: 'drag',
        from: { x: 10, y: 20 },
        to: { x: 30, y: 40 },
      },
    }),
    /invalid_drag_action/,
  )
  assert.throws(
    () => normalizeActionEnvelope({
      action: { type: 'press', key: 'Enter', modifiers: ['Hyper'] },
    }),
    /invalid_press_action:unsupported_modifier/,
  )
  assert.throws(
    () => normalizeActionEnvelope({
      action: { type: 'finish', status: 'complete' },
    }),
    /invalid_finish_action:status_must_be_success_or_failed/,
  )
})
