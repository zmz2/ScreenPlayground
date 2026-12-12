import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import test from 'node:test'

import { ExternalAgentRolloutEngine } from '../src/externalAgentRolloutEngine.mjs'

function failedFinalCheck() {
  return {
    evaluation: {
      ok: true,
      passed: false,
      status: 'evaluated',
      type: 'unit',
      condition: null,
      storeKey: '',
      path: '',
      reason: 'unit test',
      errorCode: '',
      children: [],
    },
  }
}

async function makeProtocolFailureEngine({ finishOk = true } = {}) {
  const outputRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'fakeapps-agent-protocol-'))
  const engine = new ExternalAgentRolloutEngine({
    baseURL: 'http://127.0.0.1:4173',
    appId: 'unit-app',
    templateId: 'unit',
    maxSteps: 1,
    outputRoot,
    runNamespace: 'unit',
  })
  const state = { evaluations: 0, finishes: [], closed: 0 }

  engine.adapter = { model: 'unit-model', resetConversation() {} }
  engine.logger = { log: async () => {} }
  engine.maybeJudge = async () => {}
  engine.prepare = async () => {
    await fs.mkdir(engine.paths.screenshots, { recursive: true })
    engine.rolloutStarted = true
    engine.root = {
      appStateSummary: { stateDigest: 'root-state' },
      task: { templateId: 'unit' },
    }
    engine.runStart = { task: { templateId: 'unit' } }
  }
  engine.runSingleStep = async () => {
    throw new Error('model_protocol_failure:invalid_json:[]')
  }
  engine.harness = {
    screenshotToFile: async screenshotPath => {
      await fs.mkdir(path.dirname(screenshotPath), { recursive: true })
      await fs.writeFile(screenshotPath, 'png')
    },
    collectState: async () => ({
      route: '/apps/unit',
      reward: 0,
      rl: { completedStageCount: 0, reward: 0 },
      stageProgress: [],
      stateDigest: 'final-state',
    }),
    evaluateFinalCheck: async () => {
      state.evaluations += 1
      return failedFinalCheck()
    },
    finishRollout: async payload => {
      state.finishes.push(payload)
      if (!finishOk) return { ok: false, error: 'bridge_down' }
      return {
        ok: true,
        rewardTotal: 0,
        rewardDelta: 0,
        stepIndex: 0,
        task: { stageProgress: [], completedStageCount: 0 },
        rewardBreakdownDelta: [],
        stageDelta: [],
      }
    },
    drainBrowserEvents: () => [],
    close: async () => {
      state.closed += 1
    },
  }

  return { engine, outputRoot, state }
}

test('agent protocol errors finalize through the real failed final-check path', async () => {
  const previous = process.env.GUI_AGENT_STATELESS_POLICY
  process.env.GUI_AGENT_STATELESS_POLICY = '1'
  const { engine, outputRoot, state } = await makeProtocolFailureEngine()
  try {
    const result = await engine.run()
    assert.equal(result.success, false)
    assert.equal(result.techFailureRate, 0)
    assert.equal(result.stopReason, 'agent_protocol_invalid')
    assert.equal(result.finalCheckSuccessPreFinish, false)
    assert.equal(result.finalCheckSuccessPostFinish, false)
    assert.equal(result.finalCheckDisagreement, false)
    assert.equal(result.terminalSuppressedByResult, 0)
    assert.equal(result.observationMode, 'stateless_previous_and_current_observation')
    assert.equal(state.evaluations, 2)
    assert.equal(state.finishes.length, 1)
    assert.deepEqual(state.finishes[0].finishAction, {
      type: 'finish',
      status: 'failed',
      reason: 'agent_protocol_invalid',
    })
    assert.equal(state.closed, 1)

    const persisted = JSON.parse(await fs.readFile(engine.paths.resultJson, 'utf8'))
    assert.equal(persisted.stopReason, 'agent_protocol_invalid')
    assert.equal(persisted.finalCheckSuccessPostFinish, false)
    assert.equal(persisted.observationMode, 'stateless_previous_and_current_observation')
  } finally {
    if (previous === undefined) delete process.env.GUI_AGENT_STATELESS_POLICY
    else process.env.GUI_AGENT_STATELESS_POLICY = previous
    await fs.rm(outputRoot, { recursive: true, force: true })
  }
})

test('agent protocol errors become technical when failed finalization cannot complete', async () => {
  const { engine, outputRoot, state } = await makeProtocolFailureEngine({ finishOk: false })
  try {
    await assert.rejects(engine.run(), /model_protocol_failure:invalid_json/)
    const persisted = JSON.parse(await fs.readFile(engine.paths.resultJson, 'utf8'))
    assert.equal(persisted.techFailureRate, 1)
    assert.equal(persisted.stopReason, 'technical_failure')
    assert.equal(persisted.observationMode, 'conversation_history')
    assert.equal(state.evaluations, 1)
    assert.equal(state.finishes.length, 1)
    assert.equal(state.closed, 1)
  } finally {
    await fs.rm(outputRoot, { recursive: true, force: true })
  }
})
