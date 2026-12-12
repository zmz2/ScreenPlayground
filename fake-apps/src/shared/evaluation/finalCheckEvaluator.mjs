import { evaluateBenchmarkTaskContract } from './benchmarkTaskContracts.mjs'

const TYPE_ALIASES = new Map([
  ['fieldexists', 'field_exists'],
  ['fieldnotempty', 'field_not_empty'],
  ['fieldequals', 'field_equals'],
  ['fieldnotequals', 'field_not_equals'],
  ['fieldgreaterthan', 'field_greater_than'],
  ['fieldcontains', 'field_contains'],
  ['fieldand', 'field_and'],
  ['fieldor', 'field_or'],
  ['fieldcompare', 'field_comparison'],
  ['field_compare', 'field_comparison'],
  ['fieldcomparison', 'field_comparison'],
  ['fieldequalsfield', 'field_equals_field'],
  ['field_equalsfield', 'field_equals_field'],
  ['arraycontains', 'array_contains'],
  ['lengthcomparison', 'length_comparison'],
  ['eventoccurred', 'event_occurred'],
])

export const SUPPORTED_FINAL_CHECK_TYPES = Object.freeze([
  'field_exists',
  'field_not_empty',
  'field_equals',
  'field_not_equals',
  'field_greater_than',
  'field_contains',
  'field_and',
  'field_or',
  'field_comparison',
  'field_equals_field',
  'array_contains',
  'length_comparison',
  'event_occurred',
  'benchmark_task_contract',
  'custom',
])

function own (object, key) {
  return Object.prototype.hasOwnProperty.call(object || {}, key)
}

function isObject (value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function normalizeType (value) {
  const raw = String(value || '').trim().toLowerCase()
  return TYPE_ALIASES.get(raw) || raw
}

function expectedValue (condition) {
  if (own(condition, 'value')) return { found: true, value: condition.value }
  if (own(condition, 'expected')) return { found: true, value: condition.expected }
  if (own(condition, 'compareTo')) return { found: true, value: condition.compareTo }
  return { found: false, value: undefined }
}

function evaluationResult ({
  ok = true,
  passed = false,
  type = '',
  condition = null,
  storeKey = '',
  path = '',
  actual,
  expected,
  reason = '',
  errorCode = '',
  children = [],
} = {}) {
  return {
    ok: !!ok,
    passed: ok === true && passed === true,
    status: ok === true ? (passed === true ? 'passed' : 'failed') : 'evaluator_error',
    type,
    condition,
    storeKey,
    path,
    actual,
    expected,
    reason,
    errorCode,
    children,
  }
}

function evaluatorError (type, condition, errorCode, reason, extra = {}) {
  return evaluationResult({
    ok: false,
    passed: false,
    type,
    condition,
    errorCode,
    reason,
    ...extra,
  })
}

export function resolveFinalCheckFieldPath (condition = {}) {
  const raw = condition.path ?? condition.field ?? condition.target ?? ''
  return String(raw || '').trim().replace(/^store\.?/, '')
}

function evaluateExpression (store, source) {
  const expression = String(source || '').trim()
  if (!expression) return { ok: false, error: 'empty_expression' }

  try {
    const fn = new Function('store', `
      const context = store || {}
      with (context) {
        return (${expression})
      }
    `)
    return { ok: true, value: fn(store) }
  } catch (error) {
    return {
      ok: false,
      error: String(error?.message || error || 'expression_failed'),
    }
  }
}

export function resolveFinalCheckFieldValue (store, path) {
  const source = String(path || '').trim()
  if (!source) {
    return { ok: false, exists: false, value: undefined, error: 'field_path_missing' }
  }

  if (/[()[\]]/.test(source)) {
    const evaluated = evaluateExpression(store, source)
    if (!evaluated.ok) {
      return {
        ok: false,
        exists: false,
        value: undefined,
        error: evaluated.error,
      }
    }
    return {
      ok: true,
      exists: evaluated.value !== undefined,
      value: evaluated.value,
      error: '',
    }
  }

  let current = store
  for (const part of source.split('.').filter(Boolean)) {
    if (current == null || !own(Object(current), part)) {
      return { ok: true, exists: false, value: undefined, error: '' }
    }
    current = current[part]
  }

  return {
    ok: true,
    exists: current !== undefined,
    value: current,
    error: '',
  }
}

function resolveConditionStore (condition, context) {
  const stores = context?.stores
  if (!isObject(stores)) {
    return {
      ok: false,
      storeKey: '',
      store: null,
      errorCode: 'final_check_stores_missing',
      reason: 'Pinia store map is unavailable.',
    }
  }

  const storeKey = String(
    condition?.storeKey
    || condition?.store
    || context?.storeKey
    || '',
  ).trim()

  if (!storeKey) {
    return {
      ok: false,
      storeKey: '',
      store: null,
      errorCode: 'final_check_store_key_missing',
      reason: 'No explicit finalCheck store key is configured.',
    }
  }

  if (!own(stores, storeKey) || !isObject(stores[storeKey])) {
    return {
      ok: false,
      storeKey,
      store: null,
      errorCode: 'final_check_store_missing',
      reason: `Configured Pinia store "${storeKey}" is unavailable.`,
    }
  }

  return {
    ok: true,
    storeKey,
    store: stores[storeKey],
    errorCode: '',
    reason: '',
  }
}

function isNotEmpty (value) {
  if (Array.isArray(value) || typeof value === 'string') return value.length > 0
  if (isObject(value)) return Object.keys(value).length > 0
  if (typeof value === 'number') return Number.isFinite(value) && value !== 0
  return value !== undefined && value !== null && value !== false
}

function recursivelyContains (actual, expected) {
  if (typeof actual === 'string') {
    return actual.includes(String(expected))
  }
  if (Array.isArray(actual)) {
    return actual.some(item => recursivelyContains(item, expected))
  }
  if (isObject(actual)) {
    if (typeof expected === 'string' && own(actual, expected)) return true
    return Object.values(actual).some(item => recursivelyContains(item, expected))
  }
  return Object.is(actual, expected)
}

function compareValues (actual, operator, expected) {
  switch (operator) {
    case '>': return actual > expected
    case '<': return actual < expected
    case '>=': return actual >= expected
    case '<=': return actual <= expected
    case '==':
    case '===': return Object.is(actual, expected)
    case '!=':
    case '!==': return actual !== undefined && !Object.is(actual, expected)
    case 'exists': return actual !== undefined && actual !== null
    case 'not_empty': return isNotEmpty(actual)
    case 'array_length_gte': return Array.isArray(actual) && actual.length >= Number(expected)
    default: return null
  }
}

function evaluateCustomCondition (condition, context, type) {
  const selected = resolveConditionStore(condition, context)
  if (!selected.ok) {
    return evaluatorError(type, condition, selected.errorCode, selected.reason, {
      storeKey: selected.storeKey,
    })
  }

  const source = String(
    condition.code
    || condition.check
    || condition.expression
    || condition.condition
    || '',
  ).trim()
  if (!source) {
    return evaluatorError(
      type,
      condition,
      'final_check_custom_missing',
      'Custom finalCheck has no expression.',
      { storeKey: selected.storeKey },
    )
  }

  try {
    const fn = new Function('store', `
      const context = store || {}
      with (context) {
        const candidate = (${source})
        return typeof candidate === 'function' ? candidate(store) : candidate
      }
    `)
    const actual = fn(selected.store)
    return evaluationResult({
      ok: true,
      passed: actual === true,
      type,
      condition,
      storeKey: selected.storeKey,
      actual,
      reason: actual === true ? '' : 'custom_condition_false',
    })
  } catch (expressionError) {
    try {
      const fn = new Function('store', `
        const context = store || {}
        with (context) {
          ${source}
        }
      `)
      const actual = fn(selected.store)
      return evaluationResult({
        ok: true,
        passed: actual === true,
        type,
        condition,
        storeKey: selected.storeKey,
        actual,
        reason: actual === true ? '' : 'custom_condition_false',
      })
    } catch (statementError) {
      return evaluatorError(
        type,
        condition,
        'final_check_custom_error',
        String(statementError?.message || expressionError?.message || 'Custom expression failed.'),
        { storeKey: selected.storeKey },
      )
    }
  }
}

export function evaluateFinalCheckCondition (condition, context = {}) {
  if (!isObject(condition)) {
    return evaluatorError(
      '',
      condition,
      'final_check_condition_invalid',
      'finalCheck condition must be an object.',
    )
  }

  const type = normalizeType(condition.type)
  if (!SUPPORTED_FINAL_CHECK_TYPES.includes(type)) {
    return evaluatorError(
      type,
      condition,
      'final_check_type_unsupported',
      `Unsupported finalCheck type "${String(condition.type || '')}".`,
    )
  }

  if (type === 'field_and' || type === 'field_or') {
    const conditions = Array.isArray(condition.conditions)
      ? condition.conditions
      : (Array.isArray(condition.checks) ? condition.checks : [])

    if (conditions.length === 0) {
      return evaluatorError(
        type,
        condition,
        'final_check_group_empty',
        `${type} must contain at least one condition.`,
      )
    }

    const children = conditions.map(child => evaluateFinalCheckCondition(child, context))
    const childError = children.find(child => !child.ok)
    if (childError) {
      return evaluatorError(
        type,
        condition,
        childError.errorCode || 'final_check_child_error',
        'A nested finalCheck condition could not be evaluated.',
        { children },
      )
    }

    const passed = type === 'field_and'
      ? children.every(child => child.passed)
      : children.some(child => child.passed)
    return evaluationResult({
      ok: true,
      passed,
      type,
      condition,
      reason: passed ? '' : `${type}_not_satisfied`,
      children,
    })
  }

  if (type === 'custom') {
    return evaluateCustomCondition(condition, context, type)
  }

  if (type === 'benchmark_task_contract') {
    const storeKey = String(
      condition?.storeKey
      || condition?.store
      || context?.storeKey
      || '',
    ).trim()
    const contract = evaluateBenchmarkTaskContract(condition.taskId, {
      stores: context?.stores,
      storeKey,
    })
    if (!contract.ok) {
      return evaluatorError(
        type,
        condition,
        contract.errorCode || 'benchmark_task_contract_error',
        contract.reason || 'Benchmark task contract failed to evaluate.',
        { storeKey },
      )
    }
    return evaluationResult({
      ok: true,
      passed: contract.passed,
      type,
      condition,
      storeKey,
      actual: contract.actual,
      expected: contract.expected,
      reason: contract.passed ? '' : (contract.reason || 'benchmark_task_contract_failed'),
    })
  }

  if (type === 'event_occurred') {
    const selected = resolveConditionStore(condition, context)
    if (!selected.ok) {
      return evaluatorError(type, condition, selected.errorCode, selected.reason, {
        storeKey: selected.storeKey,
      })
    }

    const eventName = String(condition.eventName || condition.event || '').trim()
    if (!eventName) {
      return evaluatorError(
        type,
        condition,
        'final_check_event_name_missing',
        'event_occurred requires a non-empty eventName.',
        { storeKey: selected.storeKey },
      )
    }

    const minCount = condition.minCount == null ? 1 : Number(condition.minCount)
    if (!Number.isInteger(minCount) || minCount < 1) {
      return evaluatorError(
        type,
        condition,
        'final_check_event_count_invalid',
        'event_occurred minCount must be a positive integer.',
        { storeKey: selected.storeKey },
      )
    }

    const eventLog = selected.store.eventLog
    if (!Array.isArray(eventLog)) {
      return evaluatorError(
        type,
        condition,
        'final_check_event_log_missing',
        'The configured store does not expose an eventLog array.',
        { storeKey: selected.storeKey },
      )
    }

    const matchingEvents = eventLog.filter(item => (
      isObject(item) && String(item.name || '') === eventName
    ))
    const occurred = matchingEvents.length >= minCount
    return evaluationResult({
      ok: true,
      passed: occurred,
      type,
      condition,
      storeKey: selected.storeKey,
      path: 'eventLog',
      actual: matchingEvents.length,
      expected: { eventName, minCount },
      reason: occurred ? '' : 'semantic_completion_event_missing',
    })
  }

  if (type === 'field_equals_field') {
    const leftField = String(condition.leftField || condition.field || condition.path || '').trim()
    const rightField = String(condition.rightField || condition.compareField || '').trim()
    if (!leftField || !rightField) {
      return evaluatorError(
        type,
        condition,
        'final_check_field_pair_missing',
        'field_equals_field requires leftField and rightField.',
      )
    }
    const leftCondition = {
      ...condition,
      store: condition.leftStore || condition.leftStoreKey || condition.store || condition.storeKey,
    }
    const rightCondition = {
      ...condition,
      store: condition.rightStore || condition.rightStoreKey || condition.store || condition.storeKey,
    }
    const leftStore = resolveConditionStore(leftCondition, context)
    const rightStore = resolveConditionStore(rightCondition, context)
    const failedStore = !leftStore.ok ? leftStore : (!rightStore.ok ? rightStore : null)
    if (failedStore) {
      return evaluatorError(type, condition, failedStore.errorCode, failedStore.reason, {
        storeKey: failedStore.storeKey,
      })
    }
    const left = resolveFinalCheckFieldValue(leftStore.store, leftField.replace(/^store\.?/, ''))
    const right = resolveFinalCheckFieldValue(rightStore.store, rightField.replace(/^store\.?/, ''))
    if (!left.ok || !right.ok) {
      return evaluatorError(
        type,
        condition,
        'final_check_field_expression_error',
        left.error || right.error,
      )
    }
    const passed = left.exists && right.exists && Object.is(left.value, right.value)
    return evaluationResult({
      ok: true,
      passed,
      type,
      condition,
      storeKey: `${leftStore.storeKey}|${rightStore.storeKey}`,
      path: `${leftField} == ${rightField}`,
      actual: left.value,
      expected: right.value,
      reason: passed ? '' : (!left.exists || !right.exists ? 'field_missing' : 'condition_not_satisfied'),
    })
  }

  const selected = resolveConditionStore(condition, context)
  if (!selected.ok) {
    return evaluatorError(type, condition, selected.errorCode, selected.reason, {
      storeKey: selected.storeKey,
    })
  }

  const path = resolveFinalCheckFieldPath(condition)
  const resolved = resolveFinalCheckFieldValue(selected.store, path)
  if (!resolved.ok) {
    return evaluatorError(
      type,
      condition,
      'final_check_field_expression_error',
      resolved.error,
      { storeKey: selected.storeKey, path },
    )
  }

  const expected = expectedValue(condition)
  let passed = false

  if (type === 'field_exists') {
    passed = resolved.exists && resolved.value !== null
  } else if (type === 'field_not_empty') {
    passed = resolved.exists && isNotEmpty(resolved.value)
  } else if (type === 'field_equals') {
    if (!expected.found) {
      return evaluatorError(
        type,
        condition,
        'final_check_expected_missing',
        'field_equals requires value or expected.',
        { storeKey: selected.storeKey, path, actual: resolved.value },
      )
    }
    passed = resolved.exists && Object.is(resolved.value, expected.value)
  } else if (type === 'field_not_equals') {
    if (!expected.found) {
      return evaluatorError(
        type,
        condition,
        'final_check_expected_missing',
        'field_not_equals requires value or expected.',
        { storeKey: selected.storeKey, path, actual: resolved.value },
      )
    }
    passed = resolved.exists && !Object.is(resolved.value, expected.value)
  } else if (type === 'field_greater_than') {
    if (!expected.found) {
      return evaluatorError(
        type,
        condition,
        'final_check_expected_missing',
        'field_greater_than requires value or expected.',
        { storeKey: selected.storeKey, path, actual: resolved.value },
      )
    }
    const actual = Array.isArray(resolved.value) ? resolved.value.length : resolved.value
    passed = resolved.exists && actual > expected.value
  } else if (type === 'field_contains') {
    if (!expected.found) {
      return evaluatorError(
        type,
        condition,
        'final_check_expected_missing',
        'field_contains requires value or expected.',
        { storeKey: selected.storeKey, path, actual: resolved.value },
      )
    }
    passed = resolved.exists && recursivelyContains(resolved.value, expected.value)
  } else if (type === 'array_contains') {
    if (!expected.found) {
      return evaluatorError(
        type,
        condition,
        'final_check_expected_missing',
        'array_contains requires value or expected.',
        { storeKey: selected.storeKey, path, actual: resolved.value },
      )
    }
    passed = resolved.exists && Array.isArray(resolved.value) && resolved.value.some(item => (
      Object.is(item, expected.value) || recursivelyContains(item, expected.value)
    ))
  } else if (type === 'length_comparison') {
    if (!expected.found) {
      return evaluatorError(
        type,
        condition,
        'final_check_expected_missing',
        'length_comparison requires value or expected.',
        { storeKey: selected.storeKey, path, actual: resolved.value },
      )
    }
    const actualLength = Array.isArray(resolved.value) || typeof resolved.value === 'string'
      ? resolved.value.length
      : (isObject(resolved.value) ? Object.keys(resolved.value).length : undefined)
    const operator = String(condition.operator || condition.op || '>=').trim()
    const comparison = compareValues(actualLength, operator, expected.value)
    if (comparison === null) {
      return evaluatorError(
        type,
        condition,
        'final_check_operator_unsupported',
        `Unsupported comparison operator "${operator}".`,
        { storeKey: selected.storeKey, path, actual: actualLength, expected: expected.value },
      )
    }
    passed = resolved.exists && actualLength !== undefined && comparison
  } else if (type === 'field_comparison') {
    const operator = String(
      condition.operator
      || condition.op
      || condition.comparison
      || '==',
    ).trim()
    const comparison = compareValues(resolved.value, operator, expected.value)
    if (comparison === null) {
      return evaluatorError(
        type,
        condition,
        'final_check_operator_unsupported',
        `Unsupported comparison operator "${operator}".`,
        {
          storeKey: selected.storeKey,
          path,
          actual: resolved.value,
          expected: expected.value,
        },
      )
    }
    if (!expected.found && !['exists', 'not_empty'].includes(operator)) {
      return evaluatorError(
        type,
        condition,
        'final_check_expected_missing',
        `Comparison operator "${operator}" requires a value.`,
        { storeKey: selected.storeKey, path, actual: resolved.value },
      )
    }
    passed = resolved.exists && comparison
  }

  return evaluationResult({
    ok: true,
    passed,
    type,
    condition,
    storeKey: selected.storeKey,
    path,
    actual: resolved.value,
    expected: expected.value,
    reason: passed ? '' : (resolved.exists ? 'condition_not_satisfied' : 'field_missing'),
  })
}

export function evaluateFinalCheck (finalCheck, context = {}) {
  if (!isObject(finalCheck)) {
    return evaluatorError(
      '',
      finalCheck,
      'final_check_missing',
      'Task finalCheck is missing or invalid.',
    )
  }
  return evaluateFinalCheckCondition(finalCheck, context)
}
