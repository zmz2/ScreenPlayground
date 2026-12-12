import assert from 'node:assert/strict'
import { translateProviderPayload } from '../../../tmp_GUI_Agent/src/agentAdapters/builtinHostedFairV2Adapter.mjs'
const messages = [{ role: 'user', content: [{ type: 'text', text: 'x' }] }]
const tools = [{ type: 'function', function: { name: 'click', parameters: {} } }]
const canonical = { model: 'x', temperature: 0, top_p: 1, max_tokens: 512, seed: 0, messages, tools, tool_choice: 'required', parallel_tool_calls: false, enable_thinking: false }
const provider = translateProviderPayload(canonical)
assert.deepEqual(provider.messages, messages); assert.deepEqual(provider.tools, tools); assert.equal(provider.tool_choice, 'required')
const mode = JSON.parse(process.env.GUI_AGENT_TRANSPORT_PROFILE_JSON).reasoning_mode
if (mode === 'disabled') { if (JSON.parse(process.env.GUI_AGENT_TRANSPORT_PROFILE_JSON).remove_seed_upstream) assert.equal('seed' in provider, false); else assert.equal(provider.seed, 0); assert.equal('parallel_tool_calls' in provider, false); assert.deepEqual(provider.reasoning, { enabled: false }) }
if (mode === 'none') { assert.equal(provider.seed, 0); assert.equal(provider.parallel_tool_calls, false); assert.equal(provider.max_completion_tokens, 512); assert.equal('max_tokens' in provider, false); assert.deepEqual(provider.reasoning, { effort: 'none', exclude: true }) }
assert.equal('enable_thinking' in provider, false)
