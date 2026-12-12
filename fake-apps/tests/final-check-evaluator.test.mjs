import assert from 'node:assert/strict'
import test from 'node:test'

import {
  evaluateFinalCheck,
  resolveFinalCheckFieldPath,
} from '../src/shared/evaluation/finalCheckEvaluator.mjs'

const stores = {
  'primary-store': {
    count: 2,
    mode: 'ready',
    selected: { id: 'item-1' },
    referenceId: 'reference-1',
    items: [{ id: 'item-1', status: 'withdrawn' }],
    tasks: [{ done: true }, { done: false }],
  },
  'secondary-store': {
    current: { id: 'reference-1' },
  },
  'rl-state': {
    eventLog: [
      { name: 'apps:editor:insert_content', payload: {}, ts: 1 },
      { name: 'apps:editor:save_doc', payload: {}, ts: 2 },
    ],
  },
}

test('requires an explicit, existing Pinia store', () => {
  const missingKey = evaluateFinalCheck(
    { type: 'field_equals', field: 'mode', value: 'ready' },
    { stores },
  )
  assert.equal(missingKey.ok, false)
  assert.equal(missingKey.errorCode, 'final_check_store_key_missing')

  const missingStore = evaluateFinalCheck(
    { type: 'field_equals', field: 'mode', value: 'ready' },
    { stores, storeKey: 'unknown-store' },
  )
  assert.equal(missingStore.ok, false)
  assert.equal(missingStore.errorCode, 'final_check_store_missing')
})

test('does not merge stores or accept missing fields for not-equals', () => {
  const result = evaluateFinalCheck(
    { type: 'field_not_equals', field: 'current.id', value: '' },
    { stores, storeKey: 'primary-store' },
  )
  assert.equal(result.ok, true)
  assert.equal(result.passed, false)
  assert.equal(result.reason, 'field_missing')
})

test('supports condition-level store overrides', () => {
  const result = evaluateFinalCheck(
    {
      type: 'field_and',
      conditions: [
        { type: 'field_equals', field: 'mode', value: 'ready' },
        {
          type: 'field_not_empty',
          store: 'secondary-store',
          field: 'current.id',
        },
      ],
    },
    { stores, storeKey: 'primary-store' },
  )
  assert.equal(result.ok, true)
  assert.equal(result.passed, true)
})

test('rejects empty groups and unknown operators as evaluator errors', () => {
  const empty = evaluateFinalCheck(
    { type: 'field_and', conditions: [] },
    { stores, storeKey: 'primary-store' },
  )
  assert.equal(empty.ok, false)
  assert.equal(empty.errorCode, 'final_check_group_empty')

  const unknown = evaluateFinalCheck(
    {
      type: 'field_comparison',
      field: 'count',
      operator: 'approximately',
      value: 2,
    },
    { stores, storeKey: 'primary-store' },
  )
  assert.equal(unknown.ok, false)
  assert.equal(unknown.errorCode, 'final_check_operator_unsupported')
})

test('supports strict equality, expressions, deep contains and custom checks', () => {
  const result = evaluateFinalCheck(
    {
      type: 'field_and',
      conditions: [
        { type: 'field_equals', field: 'count', value: 2 },
        {
          type: 'field_comparison',
          field: 'tasks.filter(t => t.done).length',
          operator: '>=',
          value: 1,
        },
        { type: 'field_contains', field: 'items', value: 'withdrawn' },
        { type: 'custom', condition: 'selected.id === "item-1"' },
      ],
    },
    { stores, storeKey: 'primary-store' },
  )
  assert.equal(result.ok, true)
  assert.equal(result.passed, true)
})

test('supports field pairs, explicit array membership and length comparisons', () => {
  const result = evaluateFinalCheck(
    {
      type: 'field_and',
      conditions: [
        {
          type: 'field_equals_field',
          leftField: 'referenceId',
          rightStore: 'secondary-store',
          rightField: 'current.id',
        },
        { type: 'array_contains', field: 'items', value: 'withdrawn' },
        { type: 'length_comparison', field: 'tasks', operator: '>=', value: 2 },
      ],
    },
    { stores, storeKey: 'primary-store' },
  )
  assert.equal(result.ok, true)
  assert.equal(result.passed, true)
})

test('normalizes only the store prefix in field paths', () => {
  assert.equal(resolveFinalCheckFieldPath({ target: 'store.selected.id' }), 'selected.id')
  assert.equal(resolveFinalCheckFieldPath({ field: 'selected.id', target: 'store' }), 'selected.id')
})

test('requires an exact semantic event from an explicit event-log store', () => {
  const passed = evaluateFinalCheck(
    {
      type: 'event_occurred',
      store: 'rl-state',
      eventName: 'apps:editor:save_doc',
    },
    { stores, storeKey: 'primary-store' },
  )
  assert.equal(passed.ok, true)
  assert.equal(passed.passed, true)

  const missing = evaluateFinalCheck(
    {
      type: 'event_occurred',
      store: 'rl-state',
      eventName: 'apps:editor:publish_doc',
    },
    { stores, storeKey: 'primary-store' },
  )
  assert.equal(missing.ok, true)
  assert.equal(missing.passed, false)
  assert.equal(missing.reason, 'semantic_completion_event_missing')
})

test('fails closed when event_occurred is malformed', () => {
  const missingName = evaluateFinalCheck(
    { type: 'event_occurred', store: 'rl-state' },
    { stores, storeKey: 'primary-store' },
  )
  assert.equal(missingName.ok, false)
  assert.equal(missingName.errorCode, 'final_check_event_name_missing')

  const missingLog = evaluateFinalCheck(
    {
      type: 'event_occurred',
      store: 'secondary-store',
      eventName: 'apps:editor:save_doc',
    },
    { stores, storeKey: 'primary-store' },
  )
  assert.equal(missingLog.ok, false)
  assert.equal(missingLog.errorCode, 'final_check_event_log_missing')

  const invalidCount = evaluateFinalCheck(
    {
      type: 'event_occurred',
      store: 'rl-state',
      eventName: 'apps:editor:save_doc',
      minCount: 0,
    },
    { stores, storeKey: 'primary-store' },
  )
  assert.equal(invalidCount.ok, false)
  assert.equal(invalidCount.errorCode, 'final_check_event_count_invalid')
})

test('supports a minimum occurrence count', () => {
  const result = evaluateFinalCheck(
    {
      type: 'event_occurred',
      store: 'rl-state',
      eventName: 'apps:editor:save_doc',
      minCount: 2,
    },
    { stores, storeKey: 'primary-store' },
  )
  assert.equal(result.ok, true)
  assert.equal(result.passed, false)
  assert.equal(result.actual, 1)
})

test('evaluates an executable benchmark dynamic-target contract', () => {
  const contractStores = {
    'agri-twin-app': {
      plots: [
        { id: 'plot-a', soil: { moisture: 21 } },
        { id: 'plot-b', soil: { moisture: 54 } },
      ],
      ui: { selectedPlotId: 'plot-b' },
    },
    'rl-state': {
      eventLog: [],
      evaluationInitialStores: {},
    },
  }
  const passed = evaluateFinalCheck(
    { type: 'benchmark_task_contract', taskId: 'agri-twin__easy__001' },
    { stores: contractStores, storeKey: 'agri-twin-app' },
  )
  assert.equal(passed.ok, true)
  assert.equal(passed.passed, true)
  assert.equal(passed.actual, 'plot-b')
  assert.equal(passed.expected, 'plot-b')

  contractStores['agri-twin-app'].ui.selectedPlotId = 'plot-a'
  const wrong = evaluateFinalCheck(
    { type: 'benchmark_task_contract', taskId: 'agri-twin__easy__001' },
    { stores: contractStores, storeKey: 'agri-twin-app' },
  )
  assert.equal(wrong.ok, true)
  assert.equal(wrong.passed, false)
  assert.equal(wrong.reason, 'wrong_dynamic_target')
})

test('fails closed for an unknown benchmark task contract', () => {
  const result = evaluateFinalCheck(
    { type: 'benchmark_task_contract', taskId: 'missing__task' },
    { stores, storeKey: 'primary-store' },
  )
  assert.equal(result.ok, false)
  assert.equal(result.errorCode, 'benchmark_task_contract_missing')
})

test('uses the scoring baseline for exact multi-step target advances', () => {
  const initialFleet = {
    downtimeCases: [
      { id: 'down-a', statusIndex: 0, timeline: [{ status: 'Pending' }] },
      { id: 'down-b', statusIndex: 2, timeline: [{}, {}, {}] },
    ],
  }
  const currentFleet = {
    selectedDowntimeId: 'down-a',
    downtimeCases: [
      { id: 'down-a', statusIndex: 2, timeline: [{}, {}, {}] },
      { id: 'down-b', statusIndex: 2, timeline: [{}, {}, {}] },
    ],
  }
  const storesWithBaseline = {
    'fleet-maint': currentFleet,
    'rl-state': {
      eventLog: [],
      evaluationInitialStores: { 'fleet-maint': initialFleet },
    },
  }
  const result = evaluateFinalCheck(
    { type: 'benchmark_task_contract', taskId: 'fleet-maint__medium__002' },
    { stores: storesWithBaseline, storeKey: 'fleet-maint' },
  )
  assert.equal(result.ok, true)
  assert.equal(result.passed, true)

  currentFleet.downtimeCases[0].statusIndex = 3
  currentFleet.downtimeCases[0].timeline.push({})
  const overAdvanced = evaluateFinalCheck(
    { type: 'benchmark_task_contract', taskId: 'fleet-maint__medium__002' },
    { stores: storesWithBaseline, storeKey: 'fleet-maint' },
  )
  assert.equal(overAdvanced.ok, true)
  assert.equal(overAdvanced.passed, false)
  assert.equal(overAdvanced.reason, 'wrong_advance_count')
})
