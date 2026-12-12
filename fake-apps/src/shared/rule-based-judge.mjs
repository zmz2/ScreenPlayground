/**
 * 确定性规则引擎 - 替代 LLM Judge
 *
 * 根据任务配置文件中的 validationRules 字段，
 * 在 Agent 操作结束后，基于应用状态自动判定任务是否成功（0 或 1）。
 *
 * 特点：
 * - 完全确定性，不依赖 LLM
 * - 只看最终状态，不分析中间步骤
 * - 支持多种验证操作符
 * - 输出二元结果：passed (true/false) + reason
 */

/**
 * 验证规则格式示例：
 *
 * "validationRules": {
 *   "statePath": "taskPlanner.tasks",
 *   "rules": [
 *     {
 *       "type": "exists",
 *       "condition": "tasks.length > previousTaskCount",
 *       "description": "新任务被创建"
 *     },
 *     {
 *       "type": "match",
 *       "condition": "tasks.some(t => t.title && t.title.length > 0)",
 *       "description": "任务有非空标题"
 *     },
 *     {
 *       "type": "all_pass",
 *       "condition": "tasks.every(t => ['low','medium','high'].includes(t.priority))",
 *       "description": "所有任务有有效优先级"
 *     }
 *   ],
 *   "logic": "AND"  // AND: 所有规则都必须通过, OR: 任一规则通过即可
 * }
 */

/**
 * 支持的操作符类型：
 *
 * - exists: 检查路径是否存在
 * - equals: 检查值是否相等
 * - gt/gte/lt/lte: 数值比较
 * - match: 自定义条件匹配
 * - all_pass: 数组所有元素满足条件
 * - any_pass: 数组任一元素满足条件
 * - count: 数组元素数量满足条件
 * - contains: 数组包含某个值
 * - not_empty: 值非空
 */

function getNestedValue (obj, path) {
  if (!path || typeof path !== 'string') {
    return undefined
  }
  return path.split('.').reduce((current, key) => {
    if (current === null || current === undefined) {
      return undefined
    }
    return current[key]
  }, obj)
}

function safeEval (condition, context = {}) {
  try {
    const fn = new Function('state', 'context', '_initial', '_previous', 'count', `return (${condition})`)
    return !!fn(context.state, context, context._initial, context._previous, context.count)
  } catch (error) {
    console.warn(`规则评估失败: ${condition}`, error.message)
    return false
  }
}

function validateRule (rule, context = {}) {
  const { type, condition, statePath, expected, description } = rule

  // context already contains: state, taskConfig, value, _initial, _previous

  switch (type) {
    case 'exists': {
      return {
        passed: context.value !== undefined && context.value !== null,
        description: description || `检查 ${statePath} 是否存在`,
      }
    }

    case 'equals': {
      return {
        passed: context.value === expected,
        description: description || `检查 ${statePath} === ${expected}`,
      }
    }

    case 'gt': {
      return {
        passed: typeof context.value === 'number' && context.value > expected,
        description: description || `检查 ${statePath} > ${expected}`,
      }
    }

    case 'gte': {
      return {
        passed: typeof context.value === 'number' && context.value >= expected,
        description: description || `检查 ${statePath} >= ${expected}`,
      }
    }

    case 'lt': {
      return {
        passed: typeof context.value === 'number' && context.value < expected,
        description: description || `检查 ${statePath} < ${expected}`,
      }
    }

    case 'lte': {
      return {
        passed: typeof context.value === 'number' && context.value <= expected,
        description: description || `检查 ${statePath} <= ${expected}`,
      }
    }

    case 'match': {
      return {
        passed: safeEval(condition, context),
        description: description || `自定义条件: ${condition}`,
      }
    }

    case 'all_pass': {
      if (!Array.isArray(context.value)) {
        return {
          passed: false,
          description: description || `${statePath} 不是数组`,
        }
      }
      return {
        passed: context.value.length > 0 && safeEval(condition, context),
        description: description || `检查所有元素满足: ${condition}`,
      }
    }

    case 'any_pass': {
      if (!Array.isArray(context.value)) {
        return {
          passed: false,
          description: description || `${statePath} 不是数组`,
        }
      }
      return {
        passed: context.value.length > 0 && safeEval(condition, context),
        description: description || `检查任一元素满足: ${condition}`,
      }
    }

    case 'count': {
      if (!Array.isArray(context.value)) {
        return {
          passed: false,
          description: description || `${statePath} 不是数组`,
        }
      }
      const arrCount = context.value.length
      return {
        passed: safeEval(condition, { ...context, count: arrCount }),
        description: description || `检查数组数量: ${condition}`,
      }
    }

    case 'contains': {
      if (!Array.isArray(context.value)) {
        return {
          passed: false,
          description: description || `${statePath} 不是数组`,
        }
      }
      return {
        passed: context.value.includes(expected),
        description: description || `检查数组包含: ${expected}`,
      }
    }

    case 'not_empty': {
      if (Array.isArray(context.value)) {
        return {
          passed: context.value.length > 0,
          description: description || `检查 ${statePath} 非空`,
        }
      }
      if (typeof context.value === 'string') {
        return {
          passed: context.value.trim().length > 0,
          description: description || `检查 ${statePath} 非空字符串`,
        }
      }
      return {
        passed: context.value !== null && context.value !== undefined,
        description: description || `检查 ${statePath} 非空`,
      }
    }

    default: {
      return {
        passed: false,
        description: description || `未知规则类型: ${type}`,
      }
    }
  }
}

export function ruleBasedJudge (appState, taskConfig, options = {}) {
  const {
    initialState = {},
    previousState = {},
  } = options

  const validationRules = taskConfig?.validationRules || taskConfig?.judge?.validationRules

  if (!validationRules) {
    return {
      passed: false,
      score: 0,
      reason: 'missing_validation_rules',
      matched_criteria: [],
      missed_criteria: ['validation_rules_not_configured'],
      confidence: 1,
      judge_type: 'rule_based',
    }
  }

  const rules = validationRules.rules || []
  const logic = validationRules.logic || 'AND'

  if (rules.length === 0) {
    return {
      passed: false,
      score: 0,
      reason: 'empty_rules',
      matched_criteria: [],
      missed_criteria: ['no_rules_defined'],
      confidence: 1,
      judge_type: 'rule_based',
    }
  }

  const enrichedState = {
    ...appState,
    _initial: initialState,
    _previous: previousState,
  }

  const context = {
    state: enrichedState,
    taskConfig,
    _initial: initialState,
    _previous: previousState,
  }

  const results = rules.map(rule => {
    const ruleContext = {
      ...context,
      value: rule.statePath ? getNestedValue(enrichedState, rule.statePath) : undefined,
    }
    return validateRule(rule, ruleContext)
  })

  const matchedCriteria = results
    .filter(r => r.passed)
    .map(r => r.description)

  const missedCriteria = results
    .filter(r => !r.passed)
    .map(r => r.description)

  let passed
  if (logic === 'AND') {
    passed = results.every(r => r.passed)
  } else if (logic === 'OR') {
    passed = results.some(r => r.passed)
  } else {
    passed = results.every(r => r.passed)
  }

  const score = results.filter(r => r.passed).length / results.length

  const reason = passed
    ? `所有 ${rules.length} 条验证规则都通过`
    : `${missedCriteria.length}/${rules.length} 条规则未通过: ${missedCriteria.join('; ')}`

  return {
    passed,
    score,
    reason,
    matched_criteria: matchedCriteria,
    missed_criteria: missedCriteria,
    confidence: 1,
    judge_type: 'rule_based',
    rules_detail: results.map((r, i) => ({
      rule_index: i,
      passed: r.passed,
      description: r.description,
    })),
  }
}

export default ruleBasedJudge
