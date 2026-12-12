import assert from 'node:assert/strict'
import test from 'node:test'

import {
  PlaywrightHarness,
  VISUAL_READINESS_DEFAULTS,
} from '../src/playwrightHarness.mjs'

const BASE_URL = String(process.env.BASE_URL || 'http://127.0.0.1:4173').trim()
const VIEWPORT = Object.freeze({ width: 1280, height: 940 })
const PNG_SIGNATURE_HEX = '89504e470d0a1a0a'

function assertViewportPng(buffer, label) {
  assert.ok(Buffer.isBuffer(buffer), `${label} must be a Buffer`)
  assert.ok(buffer.length >= 24, `${label} must contain a PNG IHDR`)
  assert.equal(buffer.subarray(0, 8).toString('hex'), PNG_SIGNATURE_HEX, `${label} PNG signature`)
  assert.equal(buffer.subarray(12, 16).toString('ascii'), 'IHDR', `${label} first chunk`)
  assert.equal(buffer.readUInt32BE(16), VIEWPORT.width, `${label} width`)
  assert.equal(buffer.readUInt32BE(20), VIEWPORT.height, `${label} height`)
}

function assertNoPageErrors(harness, label) {
  const pageErrors = harness.drainBrowserEvents().filter(event => event.kind === 'page_error')
  assert.deepEqual(pageErrors, [], `${label} emitted page errors`)
}

test('visual readiness real-browser regressions', async t => {
  assert.ok(BASE_URL, 'BASE_URL is required; run this test against the frozen FakeApps server')

  const harness = new PlaywrightHarness({
    baseURL: BASE_URL,
    viewport: VIEWPORT,
    seed: '0',
  })
  await harness.init()

  try {
    await t.test('Budget Planning preserves a full viewport after three protocol scrolls', async () => {
      harness.drainBrowserEvents()
      await harness.gotoRoute('/apps/budget')
      await harness.page.locator('[data-testid="budget-open-planning-home"]').click()
      await harness.page.waitForURL(url => url.pathname === '/apps/budget/planning', { timeout: 10_000 })
      await harness.waitForController()

      let beforeState = await harness.collectState()
      let previousScrollY = Number((await harness.getScrollPosition()).y || 0)

      for (let index = 1; index <= 3; index += 1) {
        const actionResult = await harness.runProtocolAction({
          kind: 'scroll',
          deltaX: 0,
          deltaY: 300,
        }, beforeState)
        assert.equal(actionResult.executeOk, true, `scroll ${index} executed`)
        assert.equal(actionResult.afterRoute, '/apps/budget/planning', `scroll ${index} route`)
        assert.ok(
          Number(actionResult.afterScroll?.y || 0) > previousScrollY,
          `scroll ${index} must advance the document`,
        )

        const frame = await harness._captureScreenshotBuffer()
        assertViewportPng(frame, `Budget scroll ${index}`)
        assert.ok(
          frame.length >= VISUAL_READINESS_DEFAULTS.minScreenshotBytes,
          `Budget scroll ${index} must remain above the blank-frame floor`,
        )

        previousScrollY = Number(actionResult.afterScroll.y)
        beforeState = actionResult.afterState
      }

      const ready = await harness.waitForVisualReady({
        timeoutMs: 3_000,
        stableSamples: 1,
        minStableMs: 0,
        pollIntervalMs: 25,
      })
      assert.equal(ready.diagnostic.passed, true)
      assert.ok(ready.diagnostic.dom?.route?.startsWith('/apps/budget/planning'))
      assertViewportPng(ready.buffer, 'Budget final readiness frame')
      assertNoPageErrors(harness, 'Budget Planning')
    })

    await t.test('Returns Center Insights renders meaningful full-viewport content', async () => {
      harness.drainBrowserEvents()
      await harness.gotoRoute('/apps/returns-center/insights')
      await harness.page.locator('[data-testid="insights-page-root"]').waitFor({
        state: 'visible',
        timeout: 10_000,
      })
      await harness.page.locator('.metrics-grid').waitFor({ state: 'visible', timeout: 10_000 })

      const ready = await harness.waitForVisualReady({
        timeoutMs: 5_000,
        stableSamples: 2,
        minStableMs: 300,
        pollIntervalMs: 50,
      })
      assert.equal(ready.diagnostic.passed, true)
      assert.ok(ready.diagnostic.dom?.route?.startsWith('/apps/returns-center/insights'))
      assert.ok(Number(ready.diagnostic.dom?.textLength || 0) >= 100)
      assert.ok(ready.buffer.length >= VISUAL_READINESS_DEFAULTS.minScreenshotBytes)
      assertViewportPng(ready.buffer, 'Returns Center Insights readiness frame')
      assertNoPageErrors(harness, 'Returns Center Insights')
    })
  } finally {
    await harness.close()
  }
})
