import assert from 'node:assert/strict'
import http from 'node:http'
import { once } from 'node:events'
import { createAgentAdapter } from '../../../tmp_GUI_Agent/src/agentAdapters/index.mjs'

let captured = null
const server = http.createServer(async (request, response) => {
  const chunks = []
  for await (const chunk of request) chunks.push(chunk)
  captured = JSON.parse(Buffer.concat(chunks).toString('utf8'))
  response.writeHead(200, { 'content-type': 'application/json' })
  response.end(JSON.stringify({
    model: process.env.GUI_AGENT_QWEN_MODEL,
    provider: 'offline-loopback',
    choices: [{
      finish_reason: 'tool_calls',
      message: {
        role: 'assistant',
        content: '',
        tool_calls: [{
          id: 'offline-call-1',
          type: 'function',
          function: {
            name: 'gui_click',
            arguments: JSON.stringify({ point: [500, 500], reasoning: 'offline smoke' }),
          },
        }],
      },
    }],
    usage: { prompt_tokens: 1, completion_tokens: 1, total_tokens: 2 },
  }))
})
server.listen(0, '127.0.0.1')
await once(server, 'listening')
const endpoint = `http://127.0.0.1:${server.address().port}/v1/chat/completions`

try {
  const adapter = createAgentAdapter({
    kind: 'builtin:hosted-fair-v2',
    endpoint,
    apiKey: 'offline-test',
    model: process.env.GUI_AGENT_QWEN_MODEL,
    retries: 0,
    repairRetries: 0,
    timeoutMs: 5000,
  })
  const result = await adapter.nextAction({
    observation: {
      run_id: 'offline-smoke',
      app_id: 'offline-app',
      task: { instruction: 'Click the visible target.' },
      viewport: { width: 1280, height: 940 },
      screenshot_path: '/offline/current.png',
      screenshot_base64: Buffer.from('offline-png-placeholder').toString('base64'),
      recent_steps: [],
    },
  })

  assert.equal(result.adapter, 'builtin:hosted-fair-v2')
  assert.equal(result.action.type, 'click')
  assert.equal(result.action.x, 640)
  assert.equal(result.action.y, 470)
  assert.equal(captured.model, process.env.GUI_AGENT_QWEN_MODEL)
  assert.equal(captured.tool_choice, 'required')
  assert.ok(Array.isArray(captured.tools) && captured.tools.length === 8)
  const imageCount = captured.messages
    .flatMap(message => Array.isArray(message.content) ? message.content : [])
    .filter(part => part.type === 'image_url').length
  assert.equal(imageCount, 2)

  const profile = JSON.parse(process.env.GUI_AGENT_TRANSPORT_PROFILE_JSON)
  assert.equal('enable_thinking' in captured, false)
  assert.equal('parallel_tool_calls' in captured, !profile.remove_parallel_upstream)
  assert.equal('seed' in captured, !profile.remove_seed_upstream)
  if (profile.reasoning_mode === 'none') {
    assert.equal('max_tokens' in captured, false)
    assert.equal(captured.max_completion_tokens, 512)
    assert.deepEqual(captured.reasoning, { effort: 'none', exclude: true })
  } else {
    assert.equal(captured.max_tokens, 512)
    assert.deepEqual(captured.reasoning, { enabled: false })
  }
  console.log(`PASS offline hosted adapter ${process.env.GUI_AGENT_QWEN_MODEL}`)
} finally {
  server.close()
  await once(server, 'close')
}
