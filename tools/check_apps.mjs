// Exercise real route rendering, the reset bridge and the pre-action evaluator.
// This checks task initialization, not whether a policy can solve each task.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { PlaywrightHarness } from '../tmp_GUI_Agent/src/playwrightHarness.mjs'

const baseURL = process.env.BASE_URL || 'http://127.0.0.1:4173'
const all = process.argv.includes('--all')
const read = name => JSON.parse(readFileSync(new URL('../' + name, import.meta.url), 'utf8'))
const split = read('configs/benchmark_splits/qwen3vl4b/all_tasks_v1.json')
const tasks = split.tasks.filter((row, i, rows) => all || !i || row.app_id !== rows[i-1].app_id)
const errors = []
let checked = 0
let initialPasses = 0

async function run() {
  const harness = new PlaywrightHarness({ baseURL, seed: '0', viewport: { width: 1280, height: 940 } })
  await harness.init()
  try {
    while (tasks.length) {
      const { app_id: app, template_id: templateId, max_steps: budget } = tasks.shift()
      try {
        const cfg = read('fake-apps/config/rl-apps/' + app + '.json')
        const spec = cfg.task.templates.find(t => t.id === templateId)
        assert.equal(spec.rewardSpec?.maxSteps ?? spec.maxSteps ?? spec.max_steps ?? 12, budget)
        // Isolate browser storage between tasks, as in a new rollout.
        await harness.context.close()
        harness.context = await harness.browser.newContext({ viewport: harness.viewport })
        await harness.context.addInitScript(() => { globalThis.__FAKEAPPS_EXPERIMENT_SEED__ = '0' })
        harness.page = await harness.context.newPage()
        harness.installBrowserObservers()
        harness.drainBrowserEvents()
        await harness.gotoApp(app, spec.startRoute || spec.entryRoute || spec.route || cfg.entryRoute)
        const { ok, task } = await harness.startRollout({ app, templateId, seed: '0' })
        assert.equal(ok, true)
        assert.equal(task.app, app)
        assert.equal(task.templateId, templateId)
        assert.ok(task.instruction.trim().length)
        assert.ok(task.finalCheck)
        await harness.screenshotBase64(null, {stableSamples: 2, minStableMs: 300})
        await harness.collectState()
        const { evaluation } = await harness.evaluateFinalCheck()
        assert.ok(evaluation.ok, evaluation.errorCode || evaluation.reason)
        assert.equal(typeof evaluation.passed, 'boolean')
        if (evaluation.passed) {
          console.log('Initial pass:', templateId)
          initialPasses++
        }
        const pageErrors = harness.drainBrowserEvents().filter(e => e.kind === 'page_error')
        assert.deepEqual(pageErrors, [])
        checked++
      } catch (error) {
        errors.push({ templateId, error: error.message })
        console.error(templateId, error.message)
      }
      if (!all || (checked + errors.length) % 40 === 0)
        console.log('%d resets | %d errors | %s', checked, errors.length, templateId)
    }
  } finally {
    await harness.close()
  }
}
await Promise.all(Array.from({ length: 3 }, run))
console.log('Checked %d tasks across %d apps. Initial passes: %d. Errors: %d.', checked, split.app_count, initialPasses, errors.length)
assert.equal(errors.length, 0)
assert.equal(checked, all ? 840 : 42)
