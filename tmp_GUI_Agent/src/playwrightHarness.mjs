import fs from 'node:fs/promises'
import path from 'node:path'
import { loadPlaywright } from './playwrightLoader.mjs'

export const VISUAL_READINESS_DEFAULTS = Object.freeze({
  timeoutMs: 12_000,
  stableSamples: 2,
  minStableMs: 300,
  pollIntervalMs: 100,
  minScreenshotBytes: 8_000,
})

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms))
}

function toAbsoluteUrl(baseURL, routePath) {
  const url = new URL(routePath, baseURL)
  return url.toString()
}

function num(value, fallback = 0) {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

function isFiniteCoord(value) {
  return Number.isFinite(Number(value))
}

function isInfrastructurePlaywrightError(error) {
  const message = String(error?.message || error || '').toLowerCase()
  return [
    'target page, context or browser has been closed',
    'execution context was destroyed',
    'browser has been closed',
    'page has been closed',
    'connection closed',
    'protocol error',
    'bridge_call_failed',
    'bridge_call_timeout',
  ].some(pattern => message.includes(pattern))
}

function buildStateChangeSummary({
  beforeState = {},
  afterState = {},
  beforeRoute = '',
  afterRoute = '',
  beforeScroll = {},
  afterScroll = {},
  actionKind = '',
}) {
  const routeChanged = String(beforeRoute) !== String(afterRoute)
  const digestChanged = String(beforeState?.stateDigest || '') !== String(afterState?.stateDigest || '')
  const uiDigestChanged = String(beforeState?.uiDigest || '') !== String(afterState?.uiDigest || '')
  const uiSignatureChanged = Number(beforeState?.uiSignatureBytes || 0) !== Number(afterState?.uiSignatureBytes || 0)
  const piniaChanged = Number(beforeState?.piniaStateBytes || 0) !== Number(afterState?.piniaStateBytes || 0)
  const localStorageChanged = Number(beforeState?.localStorageBytes || 0) !== Number(afterState?.localStorageBytes || 0)
  const checkedChanged = Number(beforeState?.checkedInputCount || 0) !== Number(afterState?.checkedInputCount || 0)
  const buttonCountChanged = Number(beforeState?.visibleButtonCount || 0) !== Number(afterState?.visibleButtonCount || 0)
  const scrollChanged = (
    Number(beforeScroll?.x || 0) !== Number(afterScroll?.x || 0)
    || Number(beforeScroll?.y || 0) !== Number(afterScroll?.y || 0)
  )
  const semanticChanged = (
    routeChanged
    || digestChanged
    || uiDigestChanged
    || uiSignatureChanged
    || piniaChanged
    || localStorageChanged
    || checkedChanged
    || buttonCountChanged
  )
  const stateChanged = semanticChanged || (String(actionKind || '') === 'scroll' && scrollChanged)

  return {
    routeChanged,
    digestChanged,
    uiDigestChanged,
    uiSignatureChanged,
    piniaChanged,
    localStorageChanged,
    checkedChanged,
    buttonCountChanged,
    scrollChanged,
    semanticChanged,
    stateChanged,
  }
}

async function ensureDir(dir) {
  await fs.mkdir(dir, { recursive: true })
}

export class PlaywrightHarness {
  constructor({
    baseURL,
    headless = true,
    slowMo = 0,
    viewport = { width: 1920, height: 1080 },
    seed = '',
  }) {
    this.baseURL = baseURL
    this.headless = headless
    this.slowMo = slowMo
    this.viewport = viewport
    this.seed = String(seed ?? '').trim()
    this.browser = null
    this.context = null
    this.page = null
    this.browserEvents = []
    this.browserEventCursor = 0
    this.browserEventSeq = 0
    this.lastVisualReadiness = null
  }

  async init() {
    const playwright = await loadPlaywright()
    const { chromium } = playwright
    // Add timeout protection for browser launch to prevent hanging indefinitely
    const launchTimeout = 30000 // 30s max for browser launch
    const launchPromise = chromium.launch({
      headless: this.headless,
      slowMo: this.slowMo,
      args: [
        '--disable-gpu',
        '--disable-dev-shm-usage',
        '--no-sandbox',
        '--disable-extensions',
        '--disable-background-networking',
        '--disable-sync',
        '--metrics-recording-only',
        '--no-first-run',
        '--disable-default-apps',
        '--disable-translate',
        '--disable-component-update',
        '--disable-hang-monitor',
      ],
    })
    const timeoutPromise = new Promise((_, reject) => {
      setTimeout(() => reject(new Error('browser_launch_timeout')), launchTimeout).unref()
    })
    this.browser = await Promise.race([launchPromise, timeoutPromise])

    // Add timeout for context and page creation
    const contextTimeout = 10000 // 10s max
    const contextPromise = this.browser.newContext({ viewport: this.viewport })
    this.context = await Promise.race([contextPromise, new Promise((_, reject) => setTimeout(() => reject(new Error('browser_context_timeout')), contextTimeout).unref())])

    if (this.seed) {
      await this.context.addInitScript(seed => {
        globalThis.__FAKEAPPS_EXPERIMENT_SEED__ = String(seed)
      }, this.seed)
    }

    const pagePromise = this.context.newPage()
    this.page = await Promise.race([pagePromise, new Promise((_, reject) => setTimeout(() => reject(new Error('browser_newpage_timeout')), 10000).unref())])

    this.installBrowserObservers()
  }

  async close() {
    await this.context?.close().catch(() => {})
    await this.browser?.close().catch(() => {})
  }

  async gotoTaskPlanner() {
    const url = new URL('/apps/task-planner', this.baseURL)
    url.searchParams.set('mcts', '1')
    await this.page.goto(url.toString(), { waitUntil: 'domcontentloaded', timeout: 45_000 })
    await this.page.waitForTimeout(450)
    await this.waitForController()
  }

  async gotoRoute(routePath) {
    const url = new URL(routePath, this.baseURL)
    if (!url.searchParams.has('mcts')) url.searchParams.set('mcts', '1')
    if (this.seed && !url.searchParams.has('fakeapps_seed')) {
      url.searchParams.set('fakeapps_seed', this.seed)
    }
    await this.page.goto(url.toString(), { waitUntil: 'domcontentloaded', timeout: 45_000 })
    await this.page.waitForTimeout(150)
    await this.waitForController()
  }

  async gotoApp(appId, preferredRoutePath = '') {
    const id = String(appId || '').trim()
    if (!id) throw new Error('app_id_required')
    const preferred = String(preferredRoutePath || '').trim()
    const primaryRoute = preferred.startsWith('/') ? preferred : `/apps/${id}`

    // Try the task/config natural route first, then fall back to legacy app roots.
    try {
      await this.gotoRoute(primaryRoute)
      await this.waitForController(3000)
      return
    } catch {
      if (primaryRoute !== `/apps/${id}`) {
        await this.gotoRoute(`/apps/${id}`)
      }
    }

    try {
      await this.waitForController(3000)
    } catch {
      await this.gotoRoute(`/${id}/`)
    }
  }

  async waitForController(timeoutMs = 12_000) {
    const start = Date.now()
    while (Date.now() - start < timeoutMs) {
      const ok = await this.page.evaluate(() => !!window.__OPENENV_APP_BRIDGE__ && !!window.__MCTS_CONTROLLER__).catch(() => false)
      if (ok) return true
      await sleep(80)
    }
    throw new Error('页面未注入 __OPENENV_APP_BRIDGE__ 或 __MCTS_CONTROLLER__，请确认 mcts=1 或 __GUI_AGENT_TEST__ 开关已开启')
  }

  installBrowserObservers() {
    if (!this.page) return

    this.page.on('console', msg => {
      if (msg.type() !== 'error') return
      this.recordBrowserEvent('console_error', {
        text: msg.text(),
        location: msg.location?.() || {},
      })
    })

    this.page.on('pageerror', error => {
      this.recordBrowserEvent('page_error', {
        message: String(error?.message || error),
        stack: error?.stack ? String(error.stack) : '',
      })
    })

    this.page.on('requestfailed', request => {
      this.recordBrowserEvent('request_failed', {
        url: request.url(),
        method: request.method(),
        failure: request.failure()?.errorText || '',
      })
    })
  }

  recordBrowserEvent(kind, payload = {}) {
    const row = {
      seq: this.browserEventSeq,
      ts: new Date().toISOString(),
      kind,
      ...payload,
    }
    this.browserEventSeq += 1
    this.browserEvents.push(row)
    if (this.browserEvents.length > 50) {
      const removed = this.browserEvents.length - 50
      this.browserEvents.splice(0, removed)
      this.browserEventCursor = Math.max(0, this.browserEventCursor - removed)
    }
  }

  drainBrowserEvents() {
    const next = this.browserEvents.slice(this.browserEventCursor)
    this.browserEventCursor = this.browserEvents.length
    return next
  }

  async waitForBridgeStability(method, { timeoutMs = 8_000, stableSamples = 2 } = {}) {
    const deadline = Date.now() + timeoutMs
    let lastHref = ''
    let stableCount = 0
    while (Date.now() < deadline) {
      try {
        const state = await this.page.evaluate(({ method }) => {
          const bridge = window.__OPENENV_APP_BRIDGE__
          return {
            href: window.location.href,
            readyState: document.readyState,
            methodAvailable: Boolean(bridge && typeof bridge[method] === 'function'),
          }
        }, { method })
        if (state?.methodAvailable && state?.readyState !== 'loading') {
          stableCount = state.href === lastHref ? stableCount + 1 : 1
          lastHref = state.href
          if (stableCount >= stableSamples) return true
        } else {
          stableCount = 0
          lastHref = ''
        }
      } catch {
        stableCount = 0
        lastHref = ''
      }
      try {
        await this.page.waitForTimeout(100)
      } catch {
        await sleep(100)
      }
    }
    return false
  }

  async bridgeCall(method, ...args) {
    if (!this.page) {
      throw new Error(`bridge_call_failed:${method}:page_unavailable`)
    }

    const timeoutMs = method === 'collectAppState' ? 30_000 : method === 'finishRollout' ? 60_000 : 30_000
    const maxNavigationAttempts = 6
    for (let attempt = 0; attempt < maxNavigationAttempts; attempt += 1) {
      let timeoutId = null
      try {
        const evaluatePromise = this.page.evaluate(({ method, args }) => {
          const bridge = window.__OPENENV_APP_BRIDGE__
          if (!bridge || typeof bridge[method] !== 'function') {
            throw new Error(`app_bridge_method_missing:${method}`)
          }
          return bridge[method](...args)
        }, { method, args })
        const timeoutPromise = new Promise((_, reject) => {
          timeoutId = setTimeout(() => {
            reject(new Error(`bridge_call_timeout:${method}:${timeoutMs}ms`))
          }, timeoutMs)
        })
        return await Promise.race([evaluatePromise, timeoutPromise])
      } catch (error) {
        const message = String(error?.message || error || 'unknown')
        const navigationRace = (
          message.includes('Execution context was destroyed')
          || message.includes('Cannot find context with specified id')
          || message.includes('because of a navigation')
        )
        if (attempt < maxNavigationAttempts - 1 && navigationRace) {
          await this.page.waitForLoadState('domcontentloaded', { timeout: 15_000 }).catch(() => {})
          await this.waitForBridgeStability(method, {
            timeoutMs: Math.min(8_000, 1_000 * (2 ** attempt)),
          })
          continue
        }
        throw new Error(`bridge_call_failed:${method}:${message}`)
      } finally {
        if (timeoutId) clearTimeout(timeoutId)
      }
    }
    throw new Error(`bridge_call_failed:${method}:retry_exhausted`)
  }

  async health() {
    return this.bridgeCall('health')
  }

  async captureSnapshot() {
    return this.bridgeCall('captureSnapshot')
  }

  async restoreSnapshot(snapshotString) {
    return this.bridgeCall('restoreSnapshot', snapshotString)
  }

  async collectState() {
    return this.bridgeCall('collectAppState')
  }

  async startRollout(opts = {}) {
    return this.bridgeCall('startRollout', opts)
  }

  async recordAction(action = {}) {
    return this.bridgeCall('recordAction', action)
  }

  async getRewardState() {
    return this.bridgeCall('getRewardState')
  }

  async getTaskState() {
    return this.bridgeCall('getTaskState')
  }

  async evaluateFinalCheck() {
    return this.bridgeCall('evaluateFinalCheck')
  }

  async getRolloutLog() {
    return this.bridgeCall('getRolloutLog')
  }

  async consumeAppErrors() {
    return this.bridgeCall('consumeErrors')
  }

  async injectReward(payload = {}) {
    return this.bridgeCall('injectReward', payload)
  }

  async finishRollout(meta = {}) {
    return this.bridgeCall('finishRollout', meta)
  }

  async getRoute() {
    return this.page.evaluate(() => `${window.location.pathname}${window.location.search}${window.location.hash}`)
  }

  async getViewport() {
    return {
      width: Number(num(this.viewport?.width, 0)),
      height: Number(num(this.viewport?.height, 0)),
      deviceScaleFactor: Number(num(await this.page.evaluate(() => window.devicePixelRatio || 1).catch(() => 1), 1)),
    }
  }

  async getScrollPosition() {
    return this.page.evaluate(() => ({
      x: Number(window.scrollX || 0),
      y: Number(window.scrollY || 0),
      maxX: Number(Math.max(0, (document.documentElement?.scrollWidth || 0) - window.innerWidth)),
      maxY: Number(Math.max(0, (document.documentElement?.scrollHeight || 0) - window.innerHeight)),
    })).catch(() => ({ x: 0, y: 0, maxX: 0, maxY: 0 }))
  }

  async inspectVisualState() {
    return this.page.evaluate(() => {
      const root = document.querySelector('#app') || document.body
      if (!root) {
        return {
          ready: false,
          reason: 'app_root_missing',
          route: `${window.location.pathname}${window.location.search}${window.location.hash}`,
          readyState: document.readyState,
        }
      }

      const isVisible = element => {
        if (!element || !element.isConnected || element.id === '__mcts_overlay__') return false
        if (element.closest?.('#__mcts_overlay__')) return false
        const style = window.getComputedStyle(element)
        if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0) return false
        const rect = element.getBoundingClientRect()
        return rect.width > 1 && rect.height > 1
      }

      const all = [...root.querySelectorAll('*')]
      const visible = all.filter(isVisible)
      const interactiveSelector = [
        'button',
        'a[href]',
        'input',
        'select',
        'textarea',
        '[role="button"]',
        '[role="link"]',
        '[role="tab"]',
        '[tabindex]:not([tabindex="-1"])',
      ].join(',')
      const mediaSelector = 'canvas, img, svg, video'
      const visibleInteractiveCount = [...root.querySelectorAll(interactiveSelector)].filter(isVisible).length
      const visibleMediaCount = [...root.querySelectorAll(mediaSelector)].filter(isVisible).length
      const text = String(root.innerText || '').replace(/\s+/g, ' ').trim()
      const rootRect = root.getBoundingClientRect()
      const route = `${window.location.pathname}${window.location.search}${window.location.hash}`
      const rootHasArea = rootRect.width > 32 && rootRect.height > 32
      const meaningfulContent = text.length >= 2 || visibleInteractiveCount > 0 || visibleMediaCount > 0
      const ready = document.readyState !== 'loading' && rootHasArea && visible.length > 0 && meaningfulContent

      return {
        ready,
        reason: ready ? '' : 'app_dom_not_rendered',
        route,
        readyState: document.readyState,
        title: String(document.title || ''),
        rootWidth: Math.round(rootRect.width),
        rootHeight: Math.round(rootRect.height),
        visibleElementCount: visible.length,
        visibleInteractiveCount,
        visibleMediaCount,
        textLength: text.length,
        textSample: text.slice(0, 512),
      }
    }).catch(error => ({
      ready: false,
      reason: `visual_state_error:${String(error?.message || error || 'unknown')}`,
    }))
  }

  async _captureScreenshotBuffer() {
    const captureViewport = () => this.page.screenshot({ type: 'png', fullPage: false })
    let shot = await captureViewport()
    if (!shot || (Buffer.isBuffer(shot) && shot.length === 0)) {
      shot = await captureViewport()
    }
    const buf = !shot || (Buffer.isBuffer(shot) && shot.length === 0)
      ? Buffer.alloc(0)
      : Buffer.isBuffer(shot) ? shot : Buffer.from(shot)
    return buf
  }

  _readScreenshotDimensions(buffer) {
    if (!Buffer.isBuffer(buffer) || buffer.length < 24) {
      return { width: 0, height: 0, valid: false }
    }
    const pngSignature = '89504e470d0a1a0a'
    if (
      buffer.subarray(0, 8).toString('hex') !== pngSignature
      || buffer.subarray(12, 16).toString('ascii') !== 'IHDR'
    ) {
      return { width: 0, height: 0, valid: false }
    }
    const width = buffer.readUInt32BE(16)
    const height = buffer.readUInt32BE(20)
    return {
      width,
      height,
      valid: width > 0 && height > 0,
    }
  }

  async waitForVisualReady({
    timeoutMs = VISUAL_READINESS_DEFAULTS.timeoutMs,
    stableSamples = VISUAL_READINESS_DEFAULTS.stableSamples,
    minStableMs = VISUAL_READINESS_DEFAULTS.minStableMs,
    pollIntervalMs = VISUAL_READINESS_DEFAULTS.pollIntervalMs,
    minScreenshotBytes = VISUAL_READINESS_DEFAULTS.minScreenshotBytes,
  } = {}) {
    const startedAt = Date.now()
    const deadline = startedAt + Math.max(1, Number(timeoutMs) || VISUAL_READINESS_DEFAULTS.timeoutMs)
    const requiredSamples = Math.max(1, Number(stableSamples) || 1)
    const requiredStableMs = Math.max(0, Number(minStableMs) || 0)
    const pollMs = Math.max(0, Number(pollIntervalMs) || 0)
    const minimumBytes = Math.max(1, Number(minScreenshotBytes) || VISUAL_READINESS_DEFAULTS.minScreenshotBytes)
    const expectedPngWidth = Math.max(1, Math.round(Number(this.viewport?.width) || 0))
    const expectedPngHeight = Math.max(1, Math.round(Number(this.viewport?.height) || 0))
    let stableCount = 0
    let stableSince = 0
    let previousSignature = ''
    let attempts = 0
    let lastDiagnostic = {
      dom: null,
      screenshotBytes: 0,
      pngWidth: 0,
      pngHeight: 0,
      expectedPngWidth,
      expectedPngHeight,
      minimumScreenshotBytes: minimumBytes,
      reason: 'not_sampled',
    }

    while (Date.now() <= deadline) {
      attempts += 1
      const dom = await this.inspectVisualState()
      let buffer = null
      let screenshotBytes = 0
      let pngWidth = 0
      let pngHeight = 0
      let reason = String(dom?.reason || 'app_dom_not_rendered')

      if (dom?.ready) {
        buffer = await this._captureScreenshotBuffer()
        screenshotBytes = Number(buffer?.length || 0)
        const dimensions = this._readScreenshotDimensions(buffer)
        pngWidth = dimensions.width
        pngHeight = dimensions.height
        if (screenshotBytes < minimumBytes) {
          reason = 'screenshot_too_small'
        } else if (!dimensions.valid) {
          reason = 'screenshot_invalid_png_header'
        } else if (pngWidth !== expectedPngWidth || pngHeight !== expectedPngHeight) {
          reason = 'screenshot_dimension_mismatch'
        } else {
          reason = ''
        }
      }

      lastDiagnostic = {
        dom,
        screenshotBytes,
        pngWidth,
        pngHeight,
        expectedPngWidth,
        expectedPngHeight,
        minimumScreenshotBytes: minimumBytes,
        reason,
      }

      if (dom?.ready && buffer && screenshotBytes >= minimumBytes && reason === '') {
        const signature = JSON.stringify({
          route: dom.route,
          title: dom.title,
          rootWidth: dom.rootWidth,
          rootHeight: dom.rootHeight,
          visibleElementCount: dom.visibleElementCount,
          visibleInteractiveCount: dom.visibleInteractiveCount,
          visibleMediaCount: dom.visibleMediaCount,
          textLength: dom.textLength,
          textSample: dom.textSample,
        })
        if (signature === previousSignature) {
          stableCount += 1
        } else {
          previousSignature = signature
          stableCount = 1
          stableSince = Date.now()
        }
        if (stableCount >= requiredSamples && Date.now() - stableSince >= requiredStableMs) {
          const diagnostic = {
            passed: true,
            attempts,
            elapsedMs: Date.now() - startedAt,
            stableSamples: stableCount,
            stableMs: Date.now() - stableSince,
            screenshotBytes,
            pngWidth,
            pngHeight,
            expectedPngWidth,
            expectedPngHeight,
            minimumScreenshotBytes: minimumBytes,
            dom,
          }
          this.lastVisualReadiness = diagnostic
          return { buffer, diagnostic }
        }
      } else {
        stableCount = 0
        stableSince = 0
        previousSignature = ''
      }

      if (pollMs > 0) {
        try {
          await this.page.waitForTimeout(pollMs)
        } catch {
          await sleep(pollMs)
        }
      }
    }

    const diagnostic = {
      passed: false,
      attempts,
      elapsedMs: Date.now() - startedAt,
      stableSamples: stableCount,
      ...lastDiagnostic,
    }
    this.lastVisualReadiness = diagnostic
    throw new Error(`app_visual_readiness_timeout:${JSON.stringify(diagnostic)}`)
  }

  async screenshotBase64(filePath = null, options = {}) {
    const { buffer: buf } = await this.waitForVisualReady({
      stableSamples: 1,
      minStableMs: 0,
      ...options,
    })
    if (filePath) {
      await ensureDir(path.dirname(filePath))
      await fs.writeFile(filePath, buf)
    }
    return buf.toString('base64')
  }

  async screenshotToFile(outPath, { fullPage = false } = {}) {
    await ensureDir(path.dirname(outPath))
    try {
      if (fullPage) {
        const clip = await this._getViewportClip()
        await this.page.screenshot({ path: outPath, clip, type: 'png' })
      } else {
        await this.page.screenshot({ path: outPath, type: 'png' })
      }
    } catch (err) {
      await this.page.screenshot({ path: outPath, type: 'png' }).catch(() => {})
    }
    return outPath
  }

  async _getViewportClip() {
    // Get current viewport position and clip to 1920x1080 max
    const vw = this.viewport?.width || 1920
    const vh = this.viewport?.height || 1080
    const maxW = 1920
    const maxH = 1080
    const clipW = Math.min(vw, maxW)
    const clipH = Math.min(vh, maxH)
    const pos = await this.getScrollPosition().catch(() => ({ x: 0, y: 0 }))
    return {
      x: 0,
      y: Math.max(0, pos.y || 0),
      width: Math.max(1, clipW),
      height: Math.max(1, clipH),
    }
  }

  async resolveElementAtPoint(x, y) {
    return this.page.evaluate(({ x, y }) => {
      const element = document.elementFromPoint(Number(x), Number(y))
      if (!element) return null
      const rect = element.getBoundingClientRect()
      const testId = element.getAttribute?.('data-testid') || ''
      const role = element.getAttribute?.('role') || ''
      const label = (
        element.getAttribute?.('aria-label')
        || element.getAttribute?.('title')
        || element.getAttribute?.('placeholder')
        || element.textContent
        || element.getAttribute?.('name')
        || element.tagName
      )
      return {
        tag: String(element.tagName || '').toLowerCase(),
        role: String(role || '').toLowerCase(),
        testId: String(testId || ''),
        label: String(label || '').replace(/\s+/g, ' ').trim().slice(0, 120),
        rect: {
          x: Number(rect.x || 0),
          y: Number(rect.y || 0),
          width: Number(rect.width || 0),
          height: Number(rect.height || 0),
        },
      }
    }, { x, y }).catch(() => null)
  }

  async findDeepestInteractiveAtPoint(x, y, actionKind = 'click') {
    return this.page.evaluate(({ x, y, actionKind }) => {
      const INTERACTIVE_TAGS = new Set(['button', 'a', 'input', 'select', 'textarea', 'summary', 'option', 'label'])
      const INTERACTIVE_ROLES = new Set(['button', 'link', 'tab', 'menuitem', 'switch', 'checkbox', 'radio', 'option'])
      const CLICK_TAGS = new Set(['button', 'a', 'summary', 'option', 'label'])
      const CLICK_ROLES = new Set(['button', 'link', 'tab', 'menuitem', 'switch', 'checkbox', 'radio', 'option'])
      const INPUT_TAGS = new Set(['input', 'textarea', 'select'])

      function isInteractive(el) {
        if (!el || !el.isConnected) return false
        const tag = String(el.tagName || '').toLowerCase()
        if (INTERACTIVE_TAGS.has(tag)) return true
        const role = String(el.getAttribute('role') || '').toLowerCase()
        if (INTERACTIVE_ROLES.has(role)) return true
        const tabindex = el.getAttribute('tabindex')
        if (tabindex !== null && String(tabindex) !== '-1') return true
        if (el.hasAttribute('onclick') || typeof el.onclick === 'function') return true
        const cls = String(el.className || '')
        if (/(\bv-btn\b|\bbtn\b|\bbutton\b)/i.test(cls)) return true
        const style = window.getComputedStyle(el)
        if (style.cursor === 'pointer') return true
        return false
      }

      function isClickTarget(el) {
        if (!el || !el.isConnected) return false
        const tag = String(el.tagName || '').toLowerCase()
        if (INPUT_TAGS.has(tag)) {
          const type = String(el.getAttribute('type') || '').toLowerCase()
          if (type === 'checkbox' || type === 'radio' || type === 'submit' || type === 'button' || type === 'image') return true
          return false
        }
        if (CLICK_TAGS.has(tag)) return true
        const role = String(el.getAttribute('role') || '').toLowerCase()
        if (CLICK_ROLES.has(role)) return true
        const cls = String(el.className || '')
        if (/(\bv-btn\b|\bbtn\b|\bbutton\b)/i.test(cls)) return true
        const style = window.getComputedStyle(el)
        if (style.cursor === 'pointer') return true
        return false
      }

      function isInputTarget(el) {
        if (!el || !el.isConnected) return false
        const tag = String(el.tagName || '').toLowerCase()
        if (INPUT_TAGS.has(tag)) return true
        return false
      }

      function describeElement(el) {
        if (!el) return null
        const rect = el.getBoundingClientRect()
        const testId = el.getAttribute?.('data-testid') || ''
        const role = el.getAttribute?.('role') || ''
        const label = (
          el.getAttribute?.('aria-label')
          || el.getAttribute?.('title')
          || el.getAttribute?.('placeholder')
          || el.textContent
          || el.getAttribute?.('name')
          || el.tagName
        )
        return {
          tag: String(el.tagName || '').toLowerCase(),
          role: String(role || '').toLowerCase(),
          testId: String(testId || ''),
          label: String(label || '').replace(/\s+/g, ' ').trim().slice(0, 120),
          rect: {
            x: Number(rect.x || 0),
            y: Number(rect.y || 0),
            width: Number(rect.width || 0),
            height: Number(rect.height || 0),
          },
          centerX: Number((rect.x || 0) + (rect.width || 0) / 2),
          centerY: Number((rect.y || 0) + (rect.height || 0) / 2),
        }
      }

      const allElements = document.elementsFromPoint(Number(x), Number(y))
      if (allElements && allElements.length > 0) {
        for (let i = allElements.length - 1; i >= 0; i--) {
          const el = allElements[i]
          if (!el || !el.isConnected) continue
          if (el.id === '__mcts_overlay__' || el.closest?.('#__mcts_overlay__')) continue
          if (isInteractive(el)) {
            return { ...describeElement(el), searchMethod: 'exact' }
          }
        }
      }

      const SEARCH_RADIUS = 80
      const typeFilter = actionKind === 'input' ? isInputTarget : isClickTarget
      const container = allElements && allElements.length > 0
        ? allElements.find(el => {
            if (!el || !el.isConnected) return false
            if (el.id === '__mcts_overlay__' || el.closest?.('#__mcts_overlay__')) return false
            const tag = String(el.tagName || '').toLowerCase()
            if (tag === 'html' || tag === 'body') return false
            const rect = el.getBoundingClientRect()
            return rect.width > 0 && rect.height > 0
          })
        : null

      function searchCandidates(root) {
        const candidates = root.querySelectorAll(
          'button, a, input, select, textarea, [role="button"], [role="link"], [role="tab"], [data-testid], .v-btn, .btn'
        )
        let nearest = null
        let nearestDist = Infinity
        let nearestFallback = null
        let nearestFallbackDist = Infinity
        for (const el of candidates) {
          if (!el || !el.isConnected) continue
          if (el.id === '__mcts_overlay__' || el.closest?.('#__mcts_overlay__')) continue
          if (!isInteractive(el)) continue
          const rect = el.getBoundingClientRect()
          if (rect.width <= 0 || rect.height <= 0) continue
          const cx = rect.x + rect.width / 2
          const cy = rect.y + rect.height / 2
          const dist = Math.sqrt((cx - x) ** 2 + (cy - y) ** 2)
          if (dist > SEARCH_RADIUS) continue
          const isPreferred = typeFilter(el)
          if (isPreferred && dist < nearestDist) {
            nearestDist = dist
            nearest = el
          } else if (!isPreferred && dist < nearestFallbackDist) {
            nearestFallbackDist = dist
            nearestFallback = el
          }
        }
        if (!nearest && actionKind === 'click') {
          const tag = String(nearestFallback?.tagName || '').toLowerCase()
          if (tag === 'input' || tag === 'select' || tag === 'textarea') {
            nearestFallback = null
          }
        }
        return (nearest || nearestFallback) ? { el: nearest || nearestFallback, dist: nearest ? nearestDist : nearestFallbackDist } : null
      }

      let searchRoot = container || document.body
      let result = searchCandidates(searchRoot)
      if (!result && searchRoot !== document.body) {
        result = searchCandidates(document.body)
      }

      if (result && result.el && container) {
        const allPreferred = []
        const allCandidates = container.querySelectorAll(
          'button, a, [role="button"], [role="link"], [role="tab"], .v-btn, .btn'
        )
        for (const el of allCandidates) {
          if (!el || !el.isConnected) continue
          if (el.id === '__mcts_overlay__' || el.closest?.('#__mcts_overlay__')) continue
          if (!isClickTarget(el)) continue
          const rect = el.getBoundingClientRect()
          if (rect.width <= 0 || rect.height <= 0) continue
          const cx = rect.x + rect.width / 2
          const cy = rect.y + rect.height / 2
          const dist = Math.sqrt((cx - x) ** 2 + (cy - y) ** 2)
          if (dist > SEARCH_RADIUS) continue
          allPreferred.push({ el, dist, cx, cy, rect })
        }

        if (allPreferred.length >= 2) {
          const xContained = allPreferred.filter(b => x >= b.rect.x && x <= b.rect.x + b.rect.width)
          if (xContained.length === 1) {
            result = { el: xContained[0].el, dist: xContained[0].dist }
          } else if (xContained.length >= 2) {
            xContained.sort((a, b) => {
              const aBelow = a.cy >= y ? a.cy - y : Infinity
              const bBelow = b.cy >= y ? b.cy - y : Infinity
              return aBelow - bBelow
            })
            result = { el: xContained[0].el, dist: xContained[0].dist }
          } else {
            allPreferred.sort((a, b) => {
              function minXEdgeDist(clickX, r) {
                if (clickX >= r.x && clickX <= r.x + r.width) return 0
                return clickX < r.x ? r.x - clickX : clickX - (r.x + r.width)
              }
              const aMinX = minXEdgeDist(x, a.rect)
              const bMinX = minXEdgeDist(x, b.rect)
              const aYDist = Math.abs(y - (a.rect.y + a.rect.height / 2))
              const bYDist = Math.abs(y - (b.rect.y + b.rect.height / 2))
              if (Math.abs(aYDist - bYDist) < 20) return aMinX - bMinX
              return aYDist - bYDist
            })
            result = { el: allPreferred[0].el, dist: allPreferred[0].dist }
          }
        }
      }

      if (result) {
        return { ...describeElement(result.el), searchMethod: 'nearby', distance: result.dist }
      }

      return null
    }, { x, y, actionKind }).catch(() => null)
  }

  async captureAnnotatedFrame({ outPath, step, nodeId, actionId, route, rewardDelta }) {
    await ensureDir(path.dirname(outPath))
    await this.page.evaluate(({ step, nodeId, actionId, route, rewardDelta }) => {
      const id = '__mcts_overlay__'
      const old = document.getElementById(id)
      if (old) old.remove()

      const box = document.createElement('div')
      box.id = id
      box.style.position = 'fixed'
      box.style.top = '12px'
      box.style.left = '12px'
      box.style.zIndex = '2147483647'
      box.style.background = 'rgba(10, 18, 38, 0.85)'
      box.style.color = '#e5e7eb'
      box.style.padding = '10px 12px'
      box.style.borderRadius = '10px'
      box.style.fontSize = '13px'
      box.style.lineHeight = '1.4'
      box.style.fontFamily = 'ui-monospace, SFMono-Regular, Menlo, monospace'
      box.style.boxShadow = '0 6px 16px rgba(0,0,0,0.28)'
      box.innerText = [
        `step: ${step}`,
        `node: ${nodeId}`,
        `action: ${actionId}`,
        `route: ${route}`,
        `rewardDelta: ${Number(rewardDelta || 0).toFixed(3)}`,
      ].join('\n')
      document.body.appendChild(box)
    }, { step, nodeId, actionId, route, rewardDelta })

    await this.page.waitForTimeout(25)
    try {
      await this.page.screenshot({ path: outPath, fullPage: true, type: 'png' })
    } catch (error) {
      if (!String(error?.message || error).includes('Clipped area is either empty')) throw error
      await this.page.screenshot({ path: outPath, fullPage: false, type: 'png' })
    } finally {
      await this.page.evaluate(() => {
        const old = document.getElementById('__mcts_overlay__')
        if (old) old.remove()
      }).catch(() => {})
    }
  }

  async listAvailableActions(actions, state) {
    const route = await this.getRoute()
    const list = []
    for (const action of actions) {
      let ok = false
      try {
        ok = await action.precondition({ page: this.page, route, state })
      } catch {
        ok = false
      }
      if (ok) list.push(action)
    }
    return list
  }

  async collectCandidateElements({ limit = 64 } = {}) {
    return this.page.evaluate(({ limit }) => {
      function normalizeText(value = '') {
        return String(value || '').replace(/\s+/g, ' ').trim()
      }

      function escapeAttr(value = '') {
        return String(value || '').replace(/"/g, '\\"')
      }

      function isVisible(el) {
        if (!el || !el.isConnected) return false
        const style = window.getComputedStyle(el)
        if (style.display === 'none' || style.visibility === 'hidden') return false
        const rect = el.getBoundingClientRect()
        if (rect.width <= 1 || rect.height <= 1) return false
        if (rect.bottom < 0 || rect.right < 0) return false
        if (rect.top > window.innerHeight * 1.5) return false
        return true
      }

      function hasAriaInteractiveRole(el) {
        const role = String(el.getAttribute('role') || '').toLowerCase()
        return [
          'button',
          'link',
          'tab',
          'menuitem',
          'switch',
          'checkbox',
          'radio',
          'option',
        ].includes(role)
      }

      function isPotentiallyInteractive(el) {
        if (!el || !el.isConnected) return false
        const tag = String(el.tagName || '').toLowerCase()
        if (['button', 'a', 'input', 'select', 'textarea', 'summary', 'option', 'label'].includes(tag)) {
          return true
        }

        if (hasAriaInteractiveRole(el)) return true

        const tabindex = el.getAttribute('tabindex')
        if (tabindex !== null && String(tabindex) !== '-1') return true

        if (el.hasAttribute('onclick') || typeof el.onclick === 'function') return true

        const cls = String(el.className || '')
        if (/(\bv-btn\b|\bbtn\b|\bbutton\b)/i.test(cls)) return true

        const style = window.getComputedStyle(el)
        if (style.cursor === 'pointer') return true

        return false
      }

      function hasAriaInteractiveRole(el) {
        const role = String(el.getAttribute('role') || '').toLowerCase()
        return [
          'button',
          'link',
          'tab',
          'menuitem',
          'switch',
          'checkbox',
          'radio',
          'option',
        ].includes(role)
      }

      function buildSelector(el) {
        const testId = el.getAttribute('data-testid')
        if (testId) return `[data-testid="${escapeAttr(testId)}"]`
        if (el.id) {
          const escaped = window.CSS?.escape ? window.CSS.escape(el.id) : el.id
          return `#${escaped}`
        }
        const parts = []
        let node = el
        let depth = 0
        while (node && node.nodeType === 1 && depth < 6) {
          if (node.id) {
            const escaped = window.CSS?.escape ? window.CSS.escape(node.id) : node.id
            parts.unshift(`#${escaped}`)
            break
          }
          const tag = String(node.tagName || '').toLowerCase()
          if (!tag || tag === 'html' || tag === 'body') break
          let index = 1
          let prev = node.previousElementSibling
          while (prev) {
            if (prev.tagName === node.tagName) index += 1
            prev = prev.previousElementSibling
          }
          parts.unshift(`${tag}:nth-of-type(${index})`)
          node = node.parentElement
          depth += 1
        }
        return parts.join(' > ')
      }

      function resolveKind(el) {
        const tag = String(el.tagName || '').toLowerCase()
        if (tag === 'textarea') return 'input'
        if (tag === 'select') return 'click'
        if (tag === 'input') {
          const type = String(el.getAttribute('type') || 'text').toLowerCase()
          if (['checkbox', 'radio', 'range', 'color', 'date', 'time', 'datetime-local'].includes(type)) return 'click'
          return 'input'
        }
        return 'click'
      }

      const nodes = Array.from(document.querySelectorAll([
        'button',
        'a[href]',
        'input',
        'textarea',
        'select',
        '[role="button"]',
        '[role="link"]',
        '[data-testid]',
        '.v-btn',
        '.v-list-item',
      ].join(',')))

      const output = []
      const seen = new Set()
      for (const el of nodes) {
        if (!isVisible(el)) continue
        if (!isPotentiallyInteractive(el)) continue
        if (el.id === '__mcts_overlay__' || el.closest?.('#__mcts_overlay__')) continue
        const rect = el.getBoundingClientRect()
        const selector = buildSelector(el)
        const kind = resolveKind(el)
        const label = normalizeText(
          el.getAttribute('aria-label')
          || el.getAttribute('title')
          || el.getAttribute('placeholder')
          || el.getAttribute('data-testid')
          || el.textContent
          || el.getAttribute('name')
          || el.tagName,
        ).slice(0, 120)
        const key = `${kind}|${selector}|${label}`
        if (!selector || seen.has(key)) continue
        seen.add(key)
        output.push({
          id: key,
          kind,
          label,
          selector,
          tag: String(el.tagName || '').toLowerCase(),
          role: String(el.getAttribute('role') || '').toLowerCase(),
          testId: String(el.getAttribute('data-testid') || ''),
          inputType: String(el.getAttribute('type') || '').toLowerCase(),
          x: Number(rect.x || 0),
          y: Number(rect.y || 0),
          width: Number(rect.width || 0),
          height: Number(rect.height || 0),
          centerX: Number((rect.x || 0) + (rect.width || 0) / 2),
          centerY: Number((rect.y || 0) + (rect.height || 0) / 2),
          text: label,
          href: String(el.getAttribute('href') || ''),
        })
        if (output.length >= Number(limit || 64)) break
      }
      return output.slice(0, Number(limit || 64))
    }, { limit })
  }

  async runAction(action, beforeState) {
    const beforeRoute = await this.getRoute()

    let executeOk = false
    let execError = ''
    let execMeta = {}
    try {
      execMeta = await action.execute({ page: this.page, state: beforeState })
      executeOk = true
    } catch (error) {
      execError = String(error?.message || error)
    }

    await this.page.waitForTimeout(150)

    const afterState = await this.collectState().catch(() => ({}))
    const afterRoute = await this.getRoute()

    let post = { pass: executeOk, detail: executeOk ? 'ok' : execError }
    if (typeof action.postcheck === 'function') {
      try {
        post = action.postcheck({
          beforeState,
          afterState,
          beforeRoute,
          afterRoute,
          execMeta,
        }) || post
      } catch (error) {
        post = {
          pass: false,
          detail: `postcheck_error:${String(error?.message || error)}`,
        }
      }
    }

    return {
      actionId: action.id,
      executeOk,
      execError,
      execMeta,
      beforeRoute,
      afterRoute,
      beforeState,
      afterState,
      postcheck: {
        pass: !!post.pass,
        detail: post.detail || '',
      },
    }
  }

  async discoverGenericActions({ limit = 96 } = {}) {
    return this.page.evaluate(({ limit }) => {
      function normalizeText(value = '') {
        return String(value || '')
          .replace(/\s+/g, ' ')
          .trim()
      }

      function escapeAttr(value = '') {
        return String(value || '').replace(/"/g, '\\"')
      }

      function isVisible(el) {
        if (!el || !el.isConnected) return false
        const style = window.getComputedStyle(el)
        if (style.display === 'none' || style.visibility === 'hidden') return false
        const rect = el.getBoundingClientRect()
        if (rect.width <= 1 || rect.height <= 1) return false
        if (rect.bottom < 0 || rect.right < 0) return false
        if (rect.top > window.innerHeight * 1.5) return false
        return true
      }

      function hasAriaInteractiveRole(el) {
        const role = String(el.getAttribute('role') || '').toLowerCase()
        return [
          'button',
          'link',
          'tab',
          'menuitem',
          'switch',
          'checkbox',
          'radio',
          'option',
        ].includes(role)
      }

      function isPotentiallyInteractive(el) {
        if (!el || !el.isConnected) return false
        const tag = String(el.tagName || '').toLowerCase()
        if (['button', 'a', 'input', 'select', 'textarea', 'summary', 'option', 'label'].includes(tag)) {
          return true
        }

        if (hasAriaInteractiveRole(el)) return true

        const tabindex = el.getAttribute('tabindex')
        if (tabindex !== null && String(tabindex) !== '-1') return true

        if (el.hasAttribute('onclick') || typeof el.onclick === 'function') return true

        const cls = String(el.className || '')
        if (/(\bv-btn\b|\bbtn\b|\bbutton\b)/i.test(cls)) return true

        const style = window.getComputedStyle(el)
        if (style.cursor === 'pointer') return true

        return false
      }

      function buildSelector(el) {
        const testId = el.getAttribute('data-testid')
        if (testId) return `[data-testid="${escapeAttr(testId)}"]`

        if (el.id) {
          const escaped = window.CSS?.escape ? window.CSS.escape(el.id) : el.id
          return `#${escaped}`
        }

        const parts = []
        let node = el
        let depth = 0
        while (node && node.nodeType === 1 && depth < 6) {
          if (node.id) {
            const escaped = window.CSS?.escape ? window.CSS.escape(node.id) : node.id
            parts.unshift(`#${escaped}`)
            break
          }

          const tag = String(node.tagName || '').toLowerCase()
          if (!tag || tag === 'html' || tag === 'body') break
          let index = 1
          let prev = node.previousElementSibling
          while (prev) {
            if (prev.tagName === node.tagName) index += 1
            prev = prev.previousElementSibling
          }
          parts.unshift(`${tag}:nth-of-type(${index})`)
          node = node.parentElement
          depth += 1
        }
        return parts.join(' > ')
      }

      function resolveKind(el) {
        const tag = String(el.tagName || '').toLowerCase()
        if (tag === 'textarea') return 'input'
        if (tag === 'select') return 'click'
        if (tag === 'input') {
          const type = String(el.getAttribute('type') || 'text').toLowerCase()
          if (['checkbox', 'radio', 'range', 'color', 'date', 'time', 'datetime-local'].includes(type)) return 'click'
          return 'input'
        }
        return 'click'
      }

      function resolveLabel(el) {
        const tag = String(el.tagName || '').toLowerCase()
        const value = tag === 'input' || tag === 'textarea'
          ? (el.value || '')
          : ''
        return normalizeText(
          el.getAttribute('aria-label')
          || el.getAttribute('title')
          || el.getAttribute('placeholder')
          || el.getAttribute('data-testid')
          || el.textContent
          || value
          || el.getAttribute('name')
          || tag,
        ).slice(0, 80)
      }

      function resolveRisk(label, kind) {
        const text = String(label || '')
        if (/删除|清空|重置|销毁|退出|注销|remove|delete|reset|drop/i.test(text)) return 'high'
        if (kind === 'key' || kind === 'scroll') return 'low'
        if (kind === 'input') return 'low'
        return 'medium'
      }

      const focusable = Array.from(document.querySelectorAll([
        'button',
        'a[href]',
        'input',
        'textarea',
        'select',
        '[role="button"]',
        '[data-testid]',
        '.v-btn',
        '.v-list-item',
      ].join(',')))

      const output = [
        {
          id: 'scroll|down|420',
          kind: 'scroll',
          label: '向下滚动',
          deltaY: 420,
          riskLevel: 'low',
        },
        {
          id: 'scroll|up|-420',
          kind: 'scroll',
          label: '向上滚动',
          deltaY: -420,
          riskLevel: 'low',
        },
        {
          id: 'key|Tab',
          kind: 'key',
          label: '按下 Tab',
          key: 'Tab',
          riskLevel: 'low',
        },
        {
          id: 'key|Enter',
          kind: 'key',
          label: '按下 Enter',
          key: 'Enter',
          riskLevel: 'low',
        },
        {
          id: 'key|Escape',
          kind: 'key',
          label: '按下 Escape',
          key: 'Escape',
          riskLevel: 'low',
        },
      ]
      const seen = new Set()
      for (const item of output) {
        seen.add(item.id)
      }

      for (const el of focusable) {
        if (!isVisible(el)) continue
        if (el.id === '__mcts_overlay__') continue
        if (el.closest?.('#__mcts_overlay__')) continue
        const disabled = el.matches(':disabled') || el.getAttribute('aria-disabled') === 'true'
        if (disabled) continue

        if (!isPotentiallyInteractive(el)) continue

        const selector = buildSelector(el)
        if (!selector) continue

        const kind = resolveKind(el)
        if (kind === 'input' && /^#input-v-\d+$/i.test(selector)) continue
        const label = resolveLabel(el)
        const tag = String(el.tagName || '').toLowerCase()
        const inputType = String(el.getAttribute('type') || '').toLowerCase()
        const href = String(el.getAttribute('href') || '')
        const id = `${kind}|${selector}|${inputType || tag}|${label}`
        if (seen.has(id)) continue
        seen.add(id)

        output.push({
          id,
          kind,
          label,
          selector,
          riskLevel: resolveRisk(label, kind),
          inputType,
          href,
        })
        if (output.length >= Number(limit || 96)) break
      }

      return output.slice(0, Number(limit || 96))
    }, { limit })
  }

  async runGenericAction(action, beforeState = {}) {
    const beforeRoute = await this.getRoute()
    const beforeScroll = await this.page.evaluate(() => ({ x: window.scrollX, y: window.scrollY })).catch(() => ({ x: 0, y: 0 }))

    let executeOk = false
    let execError = ''
    let execMeta = {}

    try {
      const kind = String(action?.kind || 'click')

      if (kind === 'scroll') {
        const deltaY = Number(action?.deltaY || 360)
        await this.page.mouse.wheel(0, deltaY)
        execMeta = { kind, deltaY }
        executeOk = true
      } else if (kind === 'key') {
        const key = String(action?.key || 'Tab')
        await this.page.keyboard.press(key)
        execMeta = { kind, key }
        executeOk = true
      } else {
        const selector = String(action?.selector || '')
        if (!selector) {
          throw new Error('selector_required')
        }
        const locator = this.page.locator(selector).first()
        const count = await locator.count()
        if (!count) {
          throw new Error(`selector_not_found:${selector}`)
        }

        const box = await locator.boundingBox()
        if (kind === 'input') {
          const inputType = String(action?.inputType || '').toLowerCase()
          const valueSeed = `测试${Date.now() % 100000}`
          let inputValue = valueSeed
          if (inputType === 'number') {
            inputValue = String((Date.now() % 50) + 1)
          } else if (inputType === 'email') {
            inputValue = `tester${Date.now() % 1000}@local.dev`
          } else if (inputType === 'date') {
            const d = new Date()
            const y = d.getFullYear()
            const m = String(d.getMonth() + 1).padStart(2, '0')
            const day = String(d.getDate()).padStart(2, '0')
            inputValue = `${y}-${m}-${day}`
          } else if (inputType === 'time') {
            inputValue = '09:30'
          }

          let filled = false
          await locator.click({ timeout: 1500 }).catch(() => {})
          try {
            await locator.fill(inputValue, { timeout: 1500 })
            filled = true
          } catch {
            filled = false
          }
          if (!filled) {
            if (box) {
              const cx = box.x + box.width / 2
              const cy = box.y + box.height / 2
              await this.page.mouse.move(cx, cy)
              await this.page.mouse.click(cx, cy)
            }
            await this.page.keyboard.press('Control+A').catch(() => {})
            await this.page.keyboard.press('Backspace').catch(() => {})
            await this.page.keyboard.type(inputValue, { delay: 20 })
          }
          execMeta = { kind, selector, inputType, inputValue }
          executeOk = true
        } else {
          let clicked = false
          try {
            await locator.click({ timeout: 2000 })
            clicked = true
          } catch {
            clicked = false
          }
          if (!clicked) {
            if (box) {
              const cx = box.x + box.width / 2
              const cy = box.y + box.height / 2
              await this.page.mouse.move(cx, cy)
              await this.page.mouse.click(cx, cy)
              execMeta = { kind: 'click', selector, x: cx, y: cy, fallback: true }
            } else {
              throw new Error(`click_failed:${selector}`)
            }
          } else {
            execMeta = { kind: 'click', selector, x: -1, y: -1, fallback: false }
          }
          executeOk = true
        }
      }
    } catch (error) {
      execError = String(error?.message || error)
    }

    try {
      await this.page.waitForLoadState('domcontentloaded', { timeout: 3000 })
    } catch {}
    await this.page.waitForTimeout(200)

    const afterState = await this.collectState().catch(() => ({}))
    const afterRoute = await this.getRoute().catch(() => '')
    const afterScroll = await this.page.evaluate(() => ({ x: window.scrollX, y: window.scrollY })).catch(() => ({ x: 0, y: 0 }))

    const {
      semanticChanged,
      stateChanged,
    } = buildStateChangeSummary({
      beforeState,
      afterState,
      beforeRoute,
      afterRoute,
      beforeScroll,
      afterScroll,
      actionKind: action?.kind,
    })
    const postPass = executeOk && stateChanged

    return {
      actionId: action.id,
      executeOk,
      execError,
      execMeta,
      beforeRoute,
      afterRoute,
      beforeState,
      afterState,
      beforeScroll,
      afterScroll,
      semanticChanged,
      stateChanged,
      postcheck: {
        pass: postPass,
        detail: postPass ? 'state_or_route_changed' : 'no_effect_change_detected',
      },
    }
  }

  async runProtocolAction(action = {}, beforeState = {}) {
    const beforeRoute = await this.getRoute()
    const beforeScroll = await this.getScrollPosition()

    let executeOk = false
    let execError = ''
    let execMeta = {}

    try {
      const kind = String(action?.kind || 'click').trim().toLowerCase()

      if (kind === 'click') {
        if (!isFiniteCoord(action?.x) || !isFiniteCoord(action?.y)) {
          throw new Error('click_coordinates_required')
        }
        const x = Number(action.x)
        const y = Number(action.y)
        const button = String(action?.button || 'left')
        const clickCount = Math.max(1, Number(action?.click_count || action?.clickCount || 1))
        const [resolved, deepest] = await Promise.all([this.resolveElementAtPoint(x, y), this.findDeepestInteractiveAtPoint(x, y, 'click')])
        let clickX = x
        let clickY = y
        let clickPenetrated = false
        if (deepest && deepest.centerX !== undefined && deepest.centerY !== undefined) {
          const topTag = String(resolved?.tag || '').toLowerCase()
          const deepTag = String(deepest.tag || '').toLowerCase()
          const INTERACTIVE_TAGS = new Set(['button', 'a', 'input', 'select', 'textarea', 'summary', 'option', 'label'])
          const exactOccludedTarget = deepest.searchMethod === 'exact' && INTERACTIVE_TAGS.has(deepTag)
          if (!INTERACTIVE_TAGS.has(topTag) && exactOccludedTarget) {
            clickX = deepest.centerX
            clickY = deepest.centerY
            clickPenetrated = true
          }
        }
        await this.page.mouse.move(clickX, clickY)
        await this.page.mouse.click(clickX, clickY, { button, clickCount })
        execMeta = {
          kind,
          x: clickX,
          y: clickY,
          originalX: x,
          originalY: y,
          button,
          clickCount,
          textHint: String(action?.text_hint || action?.textHint || ''),
          resolvedElement: resolved,
          deepestElement: deepest,
          clickPenetrated,
        }
        executeOk = true
      } else if (kind === 'input') {
        const text = String(action?.text || '')
        const target = String(action?.target || '')
        let x = Number.NaN
        let y = Number.NaN
        let resolved = null
        let deepest = null
        let inputPenetrated = false
        if (target === 'focused') {
          // no-op, use current focus
        } else {
          if (!isFiniteCoord(action?.x) || !isFiniteCoord(action?.y)) {
            throw new Error('input_target_required')
          }
          x = Number(action.x)
          y = Number(action.y)
          resolved = await this.resolveElementAtPoint(x, y)
          deepest = await this.findDeepestInteractiveAtPoint(x, y, 'input')
          let clickX = x
          let clickY = y
          if (deepest && deepest.centerX !== undefined && deepest.centerY !== undefined) {
            const topTag = String(resolved?.tag || '').toLowerCase()
            const deepTag = String(deepest.tag || '').toLowerCase()
            const INPUT_TAGS = new Set(['input', 'textarea', 'select'])
            const exactOccludedTarget = deepest.searchMethod === 'exact' && INPUT_TAGS.has(deepTag)
            if (!INPUT_TAGS.has(topTag) && exactOccludedTarget) {
              clickX = deepest.centerX
              clickY = deepest.centerY
              inputPenetrated = true
            }
          }
          await this.page.mouse.move(clickX, clickY)
          await this.page.mouse.click(clickX, clickY)
        }

        const mode = String(action?.mode || 'replace')
        await this.page.waitForTimeout(30)
        if (mode === 'replace') {
          const selectAllKey = process.platform === 'darwin' ? 'Meta+A' : 'Control+A'
          await this.page.keyboard.press(selectAllKey)
          await this.page.keyboard.press('Backspace')
        }
        await this.page.keyboard.type(text, { delay: 18 })

        execMeta = {
          kind,
          target: target || 'coordinate',
          x: Number.isFinite(x) ? x : null,
          y: Number.isFinite(y) ? y : null,
          text,
          mode,
          resolvedElement: resolved,
          deepestElement: deepest,
          inputPenetrated,
        }
        executeOk = true
      } else if (kind === 'scroll') {
        const deltaX = Number(action?.deltaX || 0)
        const deltaY = Number(action?.deltaY || 0)
        if (isFiniteCoord(action?.originX) && isFiniteCoord(action?.originY)) {
          await this.page.mouse.move(Number(action.originX), Number(action.originY))
        }
        await this.page.mouse.wheel(deltaX, deltaY)
        execMeta = {
          kind,
          deltaX,
          deltaY,
          originX: isFiniteCoord(action?.originX) ? Number(action.originX) : null,
          originY: isFiniteCoord(action?.originY) ? Number(action.originY) : null,
        }
        executeOk = true
      } else if (kind === 'press') {
        const key = String(action?.key || '').trim()
        if (!key) {
          throw new Error('press_key_required')
        }
        const modifiers = Array.isArray(action?.modifiers) ? action.modifiers.map(item => String(item || '').trim()).filter(Boolean) : []
        const combo = [...modifiers, key].join('+')
        await this.page.keyboard.press(combo || key)
        execMeta = {
          kind,
          key,
          modifiers,
          combo: combo || key,
        }
        executeOk = true
      } else if (kind === 'wait') {
        const ms = Math.max(0, Number(action?.ms || 250))
        await this.page.waitForTimeout(ms)
        execMeta = { kind, ms }
        executeOk = true
      } else if (kind === 'drag') {
        if (!isFiniteCoord(action?.startX) || !isFiniteCoord(action?.startY) || !isFiniteCoord(action?.endX) || !isFiniteCoord(action?.endY)) {
          throw new Error('drag_coordinates_required:startX/startY/endX/endY')
        }
        const startX = Number(action.startX)
        const startY = Number(action.startY)
        const endX = Number(action.endX)
        const endY = Number(action.endY)
        const rawSteps = Number(action?.steps ?? 12)
        const steps = Number.isFinite(rawSteps) ? Math.max(1, Math.min(80, Math.round(rawSteps))) : 12
        const rawDurationMs = Number(action?.duration_ms ?? action?.durationMs ?? 450)
        const durationMs = Number.isFinite(rawDurationMs) ? Math.max(0, Math.min(5000, Math.round(rawDurationMs))) : 450
        const resolvedStart = await this.resolveElementAtPoint(startX, startY)
        const resolvedEnd = await this.resolveElementAtPoint(endX, endY)
        await this.page.waitForTimeout(40)
        await this.page.mouse.move(startX, startY)
        await this.page.mouse.down()
        await this.page.waitForTimeout(30)
        await this.page.mouse.move(endX, endY, { steps })
        await this.page.mouse.up()
        await this.page.waitForTimeout(40)
        execMeta = {
          kind,
          startX,
          startY,
          endX,
          endY,
          steps,
          duration_ms: durationMs,
          resolvedStartElement: resolvedStart,
          resolvedEndElement: resolvedEnd,
        }
        executeOk = true
      } else if (kind === 'finish') {
        execMeta = {
          kind,
          status: String(action?.status || ''),
          reason: String(action?.reason || ''),
        }
        executeOk = true
      } else {
        throw new Error(`unsupported_action_kind:${kind}`)
      }
    } catch (error) {
      if (isInfrastructurePlaywrightError(error)) throw error
      execError = String(error?.message || error)
    }

    await this.page.waitForTimeout(30)

    try {
      await this.page.waitForLoadState('domcontentloaded', { timeout: 3000 })
    } catch {}
    await this.page.waitForTimeout(50)

    const afterState = await this.collectState()
    const afterRoute = await this.getRoute()
    const afterScroll = await this.getScrollPosition()
    const {
      semanticChanged,
      stateChanged,
    } = buildStateChangeSummary({
      beforeState,
      afterState,
      beforeRoute,
      afterRoute,
      beforeScroll,
      afterScroll,
      actionKind: action?.kind,
    })
    const postPass = String(action?.kind || '') === 'finish'
      ? executeOk
      : (executeOk && stateChanged)

    return {
      actionId: String(action?.id || action?.kind || ''),
      executeOk,
      execError,
      execMeta,
      beforeRoute,
      afterRoute,
      beforeState,
      afterState,
      beforeScroll,
      afterScroll,
      semanticChanged,
      stateChanged,
      postcheck: {
        pass: postPass,
        detail: postPass ? 'state_or_route_changed' : 'no_effect_change_detected',
      },
    }
  }
}

export { toAbsoluteUrl }
