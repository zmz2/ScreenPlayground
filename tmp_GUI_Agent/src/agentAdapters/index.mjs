import { BuiltinQwenAgentAdapter } from './builtinQwenAdapter.mjs'
import { BuiltinQwenAgentAdapter as BuiltinHostedFairV2AgentAdapter } from './builtinHostedFairV2Adapter.mjs'
import { OpenAICompatibleAgentAdapter } from './openaiCompatibleAdapter.mjs'
import { RandomAgentAdapter } from './randomAdapter.mjs'
import { HttpAgentAdapter } from './httpAdapter.mjs'

export {
  OBSERVATION_SCHEMA_VERSION,
  ACTION_SCHEMA_VERSION,
  AGENT_ACTION_TYPES,
  normalizeObservation,
  normalizeAction,
  normalizeActionEnvelope,
} from './protocol.mjs'

export { BuiltinQwenAgentAdapter } from './builtinQwenAdapter.mjs'
export { BuiltinQwenAgentAdapter as BuiltinHostedFairV2AgentAdapter } from './builtinHostedFairV2Adapter.mjs'
export { OpenAICompatibleAgentAdapter } from './openaiCompatibleAdapter.mjs'
export { RandomAgentAdapter } from './randomAdapter.mjs'
export { HttpAgentAdapter } from './httpAdapter.mjs'

export function createAgentAdapter(config = {}) {
  const kind = String(config.kind || process.env.GUI_AGENT_ADAPTER || 'builtin:qwen')
    .trim()
    .toLowerCase()

  if (kind === 'builtin:qwen' || kind === 'qwen') {
    return new BuiltinQwenAgentAdapter(config)
  }

  if (kind === 'builtin:hosted-fair-v2' || kind === 'hosted-fair-v2') {
    return new BuiltinHostedFairV2AgentAdapter(config)
  }

  if (kind === 'openai-compatible' || kind === 'openai' || kind === 'local') {
    return new OpenAICompatibleAgentAdapter(config)
  }

  if (kind === 'random') {
    return new RandomAgentAdapter(config)
  }

  if (kind === 'http') {
    return new HttpAgentAdapter(config)
  }

  throw new Error(`unknown_agent_adapter_kind:${kind}`)
}

