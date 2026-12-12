import assert from 'node:assert/strict'
import {
  BuiltinHostedFairV2AgentAdapter,
  BuiltinQwenAgentAdapter,
  createAgentAdapter,
} from '../../../tmp_GUI_Agent/src/agentAdapters/index.mjs'

const qwen = createAgentAdapter({ kind: 'builtin:qwen', apiKey: 'offline-test' })
const hosted = createAgentAdapter({ kind: 'builtin:hosted-fair-v2', apiKey: 'offline-test' })

assert.ok(qwen instanceof BuiltinQwenAgentAdapter)
assert.ok(hosted instanceof BuiltinHostedFairV2AgentAdapter)
assert.equal(qwen.kind, 'builtin:qwen')
assert.equal(hosted.kind, 'builtin:hosted-fair-v2')
assert.notEqual(qwen.constructor, hosted.constructor)
assert.throws(
  () => createAgentAdapter({ kind: 'builtin:hosted-fair-v2-unknown', apiKey: 'offline-test' }),
  /unknown_agent_adapter_kind/,
)
