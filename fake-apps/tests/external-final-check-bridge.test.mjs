import assert from 'node:assert/strict'
import test from 'node:test'

import { ExternalAgentRolloutEngine } from '../../tmp_GUI_Agent/src/externalAgentRolloutEngine.mjs'
import { PlaywrightHarness } from '../../tmp_GUI_Agent/src/playwrightHarness.mjs'

test('Playwright harness requests finalCheck from the browser bridge', async () => {
  const harness = Object.create(PlaywrightHarness.prototype)
  harness.bridgeCall = async method => ({ method })
  assert.deepEqual(await harness.evaluateFinalCheck(), { method: 'evaluateFinalCheck' })
})

test('external runner preserves the browser-authoritative finalCheck evaluation', async () => {
  const expected = {
    ok: true,
    passed: true,
    status: 'passed',
    type: 'field_and',
    children: [],
  }
  const engine = Object.create(ExternalAgentRolloutEngine.prototype)
  engine.harness = {
    evaluateFinalCheck: async () => ({ ok: true, evaluation: expected }),
  }
  assert.deepEqual(await engine.evaluateFinalCheck(), expected)
})

test('external runner fails closed on a malformed bridge evaluation', async () => {
  const engine = Object.create(ExternalAgentRolloutEngine.prototype)
  engine.harness = {
    evaluateFinalCheck: async () => ({ ok: true }),
  }
  const evaluation = await engine.evaluateFinalCheck()
  assert.equal(evaluation.ok, false)
  assert.equal(evaluation.passed, false)
  assert.equal(evaluation.errorCode, 'final_check_bridge_response_invalid')
})
