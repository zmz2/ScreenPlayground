import assert from 'node:assert/strict'
import test from 'node:test'

import { PlaywrightHarness } from '../src/playwrightHarness.mjs'

function makePngBuffer({
  width = 1280,
  height = 940,
  size = 20_000,
  fill = 0,
} = {}) {
  const buffer = Buffer.alloc(Math.max(24, size), fill)
  Buffer.from('89504e470d0a1a0a', 'hex').copy(buffer, 0)
  buffer.writeUInt32BE(13, 8)
  buffer.write('IHDR', 12, 'ascii')
  buffer.writeUInt32BE(width, 16)
  buffer.writeUInt32BE(height, 20)
  return buffer
}

function makeHarness({ navigationFailures = 0, permanentError = '' } = {}) {
  const harness = new PlaywrightHarness({ baseURL: 'http://127.0.0.1:4173' })
  let bridgeCalls = 0
  let stabilityChecks = 0
  harness.page = {
    evaluate: async (_callback, payload) => {
      if (!Object.hasOwn(payload, 'args')) {
        stabilityChecks += 1
        return {
          href: 'http://127.0.0.1:4173/apps/example',
          readyState: 'complete',
          methodAvailable: true,
        }
      }
      bridgeCalls += 1
      if (permanentError) throw new Error(permanentError)
      if (bridgeCalls <= navigationFailures) {
        throw new Error('Execution context was destroyed, most likely because of a navigation.')
      }
      return { ok: true, bridgeCalls }
    },
    waitForLoadState: async () => {},
    waitForTimeout: async () => {},
  }
  return {
    harness,
    counters: () => ({ bridgeCalls, stabilityChecks }),
  }
}

test('bridgeCall survives repeated navigation context replacement', async () => {
  const { harness, counters } = makeHarness({ navigationFailures: 4 })
  const result = await harness.bridgeCall('recordAction', { kind: 'click' })
  assert.deepEqual(result, { ok: true, bridgeCalls: 5 })
  assert.deepEqual(counters(), { bridgeCalls: 5, stabilityChecks: 8 })
})

test('bridgeCall does not retry non-navigation application errors', async () => {
  const { harness, counters } = makeHarness({ permanentError: 'app_bridge_method_missing:recordAction' })
  await assert.rejects(
    harness.bridgeCall('recordAction', { kind: 'click' }),
    /bridge_call_failed:recordAction:app_bridge_method_missing:recordAction/,
  )
  assert.deepEqual(counters(), { bridgeCalls: 1, stabilityChecks: 0 })
})
test('screenshotBase64 captures the current viewport without applying document scroll as a clip', async () => {
  const harness = new PlaywrightHarness({
    baseURL: 'http://127.0.0.1:4173',
    viewport: { width: 1280, height: 940 },
  })
  const calls = []
  const viewportFrame = makePngBuffer({ size: 100 })
  harness.inspectVisualState = async () => ({
    ready: true,
    route: '/apps/example',
    title: 'Example',
    rootWidth: 1280,
    rootHeight: 940,
    visibleElementCount: 2,
    visibleInteractiveCount: 1,
    visibleMediaCount: 0,
    textLength: 7,
    textSample: 'Example',
  })
  harness._getViewportClip = async () => {
    throw new Error('viewport clip must not be used for model observations')
  }
  harness.page = {
    evaluate: async () => ({ x: 0, y: 5345, maxX: 0, maxY: 5345 }),
    screenshot: async options => {
      calls.push(options)
      return viewportFrame
    },
  }

  const encoded = await harness.screenshotBase64(null, { minScreenshotBytes: 1 })
  assert.deepEqual(Buffer.from(encoded, 'base64'), viewportFrame)
  assert.deepEqual(calls, [{ type: 'png', fullPage: false }])
})

test('screenshotBase64 does not hide unrelated browser failures', async () => {
  const harness = new PlaywrightHarness({ baseURL: 'http://127.0.0.1:4173' })
  harness.inspectVisualState = async () => ({
    ready: true,
    route: '/apps/example',
    rootWidth: 1280,
    rootHeight: 940,
    visibleElementCount: 2,
    visibleInteractiveCount: 1,
    visibleMediaCount: 0,
    textLength: 7,
    textSample: 'Example',
  })
  harness.page = {
    evaluate: async () => ({ x: 0, y: 0, maxX: 0, maxY: 0 }),
    screenshot: async () => {
      throw new Error('Target page, context or browser has been closed')
    },
  }

  await assert.rejects(
    harness.screenshotBase64(null, { minScreenshotBytes: 1 }),
    /Target page, context or browser has been closed/,
  )
})

test('waitForVisualReady rejects a transient blank frame and returns stable rendered content', async () => {
  const harness = new PlaywrightHarness({
    baseURL: 'http://127.0.0.1:4173',
    viewport: { width: 1280, height: 940 },
  })
  const dom = {
    ready: true,
    route: '/apps/example',
    title: 'Example',
    rootWidth: 1280,
    rootHeight: 940,
    visibleElementCount: 20,
    visibleInteractiveCount: 4,
    visibleMediaCount: 0,
    textLength: 32,
    textSample: 'Rendered application content',
  }
  let captureCount = 0
  harness.inspectVisualState = async () => dom
  harness._captureScreenshotBuffer = async () => {
    captureCount += 1
    return makePngBuffer({
      size: captureCount === 1 ? 5_518 : 20_000,
      fill: captureCount,
    })
  }
  harness.page = { waitForTimeout: async () => {} }

  const result = await harness.waitForVisualReady({
    timeoutMs: 100,
    stableSamples: 2,
    minStableMs: 0,
    pollIntervalMs: 0,
  })

  assert.equal(result.buffer.length, 20_000)
  assert.equal(result.diagnostic.passed, true)
  assert.equal(captureCount, 3)
  assert.equal(result.diagnostic.attempts, 3)
  assert.equal(result.diagnostic.pngWidth, 1280)
  assert.equal(result.diagnostic.pngHeight, 940)
})

test('waitForVisualReady fails closed when every screenshot is blank', async () => {
  const harness = new PlaywrightHarness({ baseURL: 'http://127.0.0.1:4173' })
  harness.inspectVisualState = async () => ({
    ready: true,
    route: '/apps/example',
    rootWidth: 1280,
    rootHeight: 940,
    visibleElementCount: 2,
    visibleInteractiveCount: 1,
    visibleMediaCount: 0,
    textLength: 7,
    textSample: 'Example',
  })
  harness._captureScreenshotBuffer = async () => makePngBuffer({ size: 5_518 })
  harness.page = { waitForTimeout: async () => {} }

  await assert.rejects(
    harness.waitForVisualReady({ timeoutMs: 5, pollIntervalMs: 1 }),
    /app_visual_readiness_timeout:.*screenshot_too_small/,
  )
  assert.equal(harness.lastVisualReadiness?.passed, false)
  assert.equal(harness.lastVisualReadiness?.reason, 'screenshot_too_small')
})

test('waitForVisualReady accepts a sparse rendered page above the blank-frame floor', async () => {
  const harness = new PlaywrightHarness({
    baseURL: 'http://127.0.0.1:4173',
    viewport: { width: 1280, height: 940 },
  })
  harness.inspectVisualState = async () => ({
    ready: true,
    route: '/apps/example/empty-state',
    rootWidth: 1280,
    rootHeight: 940,
    visibleElementCount: 10,
    visibleInteractiveCount: 1,
    visibleMediaCount: 0,
    textLength: 32,
    textSample: 'A valid rendered empty-state page',
  })
  harness._captureScreenshotBuffer = async () => makePngBuffer({ size: 9_905 })
  harness.page = { waitForTimeout: async () => {} }

  const result = await harness.waitForVisualReady({
    timeoutMs: 100,
    stableSamples: 2,
    minStableMs: 0,
    pollIntervalMs: 0,
  })

  assert.equal(result.buffer.length, 9_905)
  assert.equal(result.diagnostic.passed, true)
  assert.equal(result.diagnostic.minimumScreenshotBytes, 8_000)
})

test('waitForVisualReady fails closed when a rendered PNG does not match the viewport', async () => {
  const harness = new PlaywrightHarness({
    baseURL: 'http://127.0.0.1:4173',
    viewport: { width: 1280, height: 940 },
  })
  harness.inspectVisualState = async () => ({
    ready: true,
    route: '/apps/example/scrolled',
    rootWidth: 1280,
    rootHeight: 2000,
    visibleElementCount: 20,
    visibleInteractiveCount: 4,
    visibleMediaCount: 0,
    textLength: 32,
    textSample: 'Rendered application content',
  })
  harness._captureScreenshotBuffer = async () => makePngBuffer({
    width: 1280,
    height: 340,
    size: 20_000,
  })
  harness.page = {
    waitForTimeout: async ms => new Promise(resolve => setTimeout(resolve, ms)),
  }

  await assert.rejects(
    harness.waitForVisualReady({ timeoutMs: 5, pollIntervalMs: 1 }),
    /app_visual_readiness_timeout:.*screenshot_dimension_mismatch/,
  )
  assert.equal(harness.lastVisualReadiness?.pngWidth, 1280)
  assert.equal(harness.lastVisualReadiness?.pngHeight, 340)
  assert.equal(harness.lastVisualReadiness?.expectedPngHeight, 940)
})
