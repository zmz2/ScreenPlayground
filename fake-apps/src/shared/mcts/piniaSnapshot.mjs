export const EVALUATOR_RUNTIME_STORE_ID = 'rl-state'

export function withoutEvaluatorRuntimeStore (state = {}) {
  if (!state || typeof state !== 'object' || Array.isArray(state)) {
    return {}
  }
  const { [EVALUATOR_RUNTIME_STORE_ID]: _runtimeState, ...appState } = state
  return appState
}
