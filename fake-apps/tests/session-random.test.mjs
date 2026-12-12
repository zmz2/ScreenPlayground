import assert from 'node:assert/strict'
import test from 'node:test'

import { RandomAgentAdapter } from '../../tmp_GUI_Agent/src/agentAdapters/randomAdapter.mjs'
import {
  createSessionRng,
  setSessionSeed,
} from '../src/shared/utils/sessionRandom.js'

function sample(rng, count = 6) {
  return Array.from({ length: count }, () => rng())
}

test('session RNG streams repeat exactly for the same experiment seed', () => {
  setSessionSeed('paper-seed-17')
  const firstRun = [
    sample(createSessionRng()),
    sample(createSessionRng()),
  ]

  setSessionSeed('paper-seed-17')
  const repeatedRun = [
    sample(createSessionRng()),
    sample(createSessionRng()),
  ]

  assert.deepEqual(repeatedRun, firstRun)
})

test('different experiment seeds produce different streams', () => {
  setSessionSeed('paper-seed-17')
  const first = sample(createSessionRng())

  setSessionSeed('paper-seed-18')
  const second = sample(createSessionRng())

  assert.notDeepEqual(second, first)
})

test('random baseline is deterministic per seed', async () => {
  const observation = { viewport: { width: 800, height: 600 } }
  const first = new RandomAgentAdapter({ seed: 'paired-101', finishProbability: 0 })
  const second = new RandomAgentAdapter({ seed: 'paired-101', finishProbability: 0 })
  const different = new RandomAgentAdapter({ seed: 'paired-202', finishProbability: 0 })

  const firstActions = []
  const secondActions = []
  const differentActions = []
  for (let index = 0; index < 5; index += 1) {
    firstActions.push(await first.nextAction({ observation }))
    secondActions.push(await second.nextAction({ observation }))
    differentActions.push(await different.nextAction({ observation }))
  }

  assert.deepEqual(secondActions, firstActions)
  assert.notDeepEqual(differentActions, firstActions)
})
