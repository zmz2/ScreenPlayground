import assert from 'node:assert/strict'
import test from 'node:test'

import {
  EVALUATOR_RUNTIME_STORE_ID,
  withoutEvaluatorRuntimeStore,
} from '../src/shared/mcts/piniaSnapshot.mjs'

test('excludes evaluator state before cloning recursive Pinia snapshots', () => {
  const piniaState = {
    'novel-platform-app': { reviews: [] },
    'system-settings': { dataMode: 'local' },
  }
  piniaState[EVALUATOR_RUNTIME_STORE_ID] = {
    taskContext: { piniaState },
  }

  const appState = withoutEvaluatorRuntimeStore(piniaState)

  assert.deepEqual(Object.keys(appState).sort(), ['novel-platform-app', 'system-settings'])
  assert.doesNotThrow(() => JSON.stringify(appState))
  assert.equal(EVALUATOR_RUNTIME_STORE_ID in appState, false)
  assert.equal(EVALUATOR_RUNTIME_STORE_ID in piniaState, true)
})

test('returns an empty snapshot for non-object inputs', () => {
  assert.deepEqual(withoutEvaluatorRuntimeStore(null), {})
  assert.deepEqual(withoutEvaluatorRuntimeStore([]), {})
})
