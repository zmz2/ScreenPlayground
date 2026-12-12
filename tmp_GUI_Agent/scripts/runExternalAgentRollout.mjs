#!/usr/bin/env node
import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { ExternalAgentRolloutEngine } from '../src/externalAgentRolloutEngine.mjs'


function parseArgs(argv) {
  const out = {}
  for (let i = 0; i < argv.length; i += 1) {
    const item = argv[i]
    if (!item.startsWith('--')) continue
    const key = item.slice(2)
    const next = argv[i + 1]
    if (next && !next.startsWith('--')) {
      out[key] = next
      i += 1
    } else {
      out[key] = 'true'
    }
  }
  return out
}

function parseBool(value, fallback = false) {
  if (value == null) return fallback
  const text = String(value).toLowerCase()
  if (text === 'true' || text === '1' || text === 'yes') return true
  if (text === 'false' || text === '0' || text === 'no') return false
  return fallback
}

function parseJson(value, fallback = {}) {
  const text = String(value || '').trim()
  if (!text) return fallback
  try {
    return JSON.parse(text)
  } catch {
    return fallback
  }
}

async function ensureDir(dirPath) {
  await fs.mkdir(dirPath, { recursive: true })
}

function printHelp() {
  console.log([
    'Usage:',
    '  node tmp_GUI_Agent/scripts/runExternalAgentRollout.mjs --app <appId> [options]',
    '',
    'Options:',
    '  --app <appId>                 Required. Target app id, e.g. contacts',
    '  --template <templateId>       Optional task template id',
    '  --adapter <kind>              Agent adapter: builtin:qwen | http | random',
    '  --max-steps <n>               Max protocol steps. Default: 50',
    '  --run-namespace <id>          Optional output namespace',
    '  --seed <seed>                 Optional seed label',
    '  --headless <bool>             Default: true',
    '  --slowMo <ms>                 Default: 0',
    '  --outputRoot <path>           Default: tmp_GUI_Agent/output-external-agent',
    '  --adapter-options <json>      Extra adapter options JSON',
    '  --judge-options <json>        Extra judge options JSON',
    '  --result-json <path>          Optional path to write result.json copy',
    '  --baseURL <url>               Override BASE_URL',
    '  --help                        Show this message',
    '',
    'Environment:',
    '  BASE_URL',
    '  GUI_AGENT_ADAPTER',
    '  GUI_AGENT_ADAPTER_OPTIONS',
    '  GUI_JUDGE_OPTIONS',
    '  GUI_AGENT_HTTP_BASE_URL',
    '  GUI_AGENT_QWEN_API_KEY / DASHSCOPE_API_KEY',
    '  GUI_AGENT_QWEN_MODEL / QWEN_MODEL',
    '',
    'Examples:',
    '  BASE_URL=http://127.0.0.1:4175 node tmp_GUI_Agent/scripts/runExternalAgentRollout.mjs \\',
    '    --app task-planner --adapter builtin:qwen --max-steps 8 --run-namespace qwen-smoke',
    '',
    '  GUI_AGENT_HTTP_BASE_URL=http://127.0.0.1:8787 BASE_URL=http://127.0.0.1:4175 \\',
    '    node tmp_GUI_Agent/scripts/runExternalAgentRollout.mjs \\',
    '    --app contacts --adapter http --template contacts__easy__001 --max-steps 10',
  ].join('\n'))
}

const args = parseArgs(process.argv.slice(2))

if (args.help === 'true') {
  printHelp()
  process.exit(0)
}

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const tmpGuiRoot = path.resolve(__dirname, '..')
const projectRoot = path.resolve(tmpGuiRoot, '..')

const baseURL = process.env.BASE_URL || args.baseURL || 'http://127.0.0.1:4173'
const appId = String(args.app || process.env.APP_ID || '').trim()
if (!appId) {
  throw new Error('请使用 --app 指定目标应用，例如 --app contacts')
}

const templateId = String(args.template || args.templateId || process.env.TEMPLATE_ID || '').trim()
const agentAdapter = String(args.adapter || process.env.GUI_AGENT_ADAPTER || 'builtin:qwen').trim()
const headless = parseBool(args.headless || process.env.HEADLESS || 'true', true)
const slowMo = Number(args.slowMo || process.env.SLOW_MO || 0)
const maxSteps = Number(args['max-steps'] || process.env.MAX_STEPS || 50)
const runNamespace = String(args['run-namespace'] || process.env.RUN_NAMESPACE || '').trim()
const seed = String(args.seed || process.env.SEED || '').trim()
const outputRoot = path.resolve(args.outputRoot || process.env.OUTPUT_ROOT || path.join(tmpGuiRoot, 'output-external-agent'))
const agentAdapterOptions = parseJson(args['adapter-options'] || process.env.GUI_AGENT_ADAPTER_OPTIONS || '{}', {})
const judgeOptions = parseJson(args['judge-options'] || process.env.GUI_JUDGE_OPTIONS || '{}', {})
const resultJsonPath = String(args['result-json'] || process.env.RESULT_JSON || '').trim()
const viewport = {
  width: Math.max(1, Number(process.env.GUI_AGENT_VIEWPORT_WIDTH || 1280)),
  height: Math.max(1, Number(process.env.GUI_AGENT_VIEWPORT_HEIGHT || 940)),
}

const engine = new ExternalAgentRolloutEngine({
  baseURL,
  appId,
  templateId,
  maxSteps,
  maxDurationMs: Number(process.env.GUI_AGENT_MAX_DURATION_MS || Math.max(900_000, maxSteps * 120_000)),
  outputRoot,
  runNamespace,
  headless,
  slowMo,
  viewport,
  agentAdapter,
  agentAdapterOptions,
  judgeOptions,
  seed,
  configDir: path.join(projectRoot, 'fake-apps', 'config', 'rl-apps'),
})

try {
  const result = await engine.run()
  if (resultJsonPath) {
    const resolved = path.resolve(resultJsonPath)
    await ensureDir(path.dirname(resolved))
    await fs.writeFile(resolved, `${JSON.stringify(result, null, 2)}\n`, 'utf8')
  }
  if (result.status === 'technical_failure') {
    process.exitCode = 1
  }
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
}
