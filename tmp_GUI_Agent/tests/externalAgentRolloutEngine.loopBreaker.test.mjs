import assert from 'node:assert/strict'
import test from 'node:test'

import { isAlternatingNoProgressLoop } from '../src/externalAgentRolloutEngine.mjs'

function step(x, y, { rewardDelta = 0, progressEffect = false } = {}) {
  return {
    action: { type: 'click', x, y },
    rewardDelta,
    progressEffect,
  }
}

test('detects a six-step A-B loop with no task progress', () => {
  const steps = [
    step(1206, 541), step(86, 421),
    step(1202, 545), step(80, 419),
    step(1210, 538), step(90, 425),
  ]
  assert.equal(isAlternatingNoProgressLoop(steps), true)
})

test('does not stop an alternating workflow that earns progress', () => {
  const steps = [
    step(900, 500), step(100, 400),
    step(900, 500, { rewardDelta: 10, progressEffect: true }), step(100, 400),
    step(900, 500), step(100, 400),
  ]
  assert.equal(isAlternatingNoProgressLoop(steps), false)
})

test('does not stop a non-alternating sequence', () => {
  const steps = [
    step(100, 100), step(200, 200), step(300, 300),
    step(400, 400), step(500, 500), step(600, 600),
  ]
  assert.equal(isAlternatingNoProgressLoop(steps), false)
})
