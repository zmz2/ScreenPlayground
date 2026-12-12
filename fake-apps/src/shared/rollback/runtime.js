import { nextTick, watch } from 'vue'
import { eventBus } from '@/shared/controller'
import { createSnapshotEngine } from '@/shared/mcts/controller.mjs'
import pinia from '@/shared/stores'
import {
  listNodes as dbListNodes,
  listSessions as dbListSessions,
  listTrees as dbListTrees,
  exportTreeBundle,
  getNode,
  getSession,
  getTree,
  putNode,
  putSession,
  putTree,
  updateNode,
} from './db'
import { ROLLBACK_IGNORED_STORE_IDS } from './filters'
import { applyPatchOps, buildPatchOps, compareSnapshots, summarizePatchOps } from './patch'

const TOOL_ROUTE = '/tools/rollback'
const CHANNEL_NAME = 'fake-apps-rollback'
const STORAGE_FALLBACK_KEY = 'rollback:channel'
const SESSION_STORAGE_PREFIX = 'rollback:session:'
const ACTIVE_APP_STORAGE_KEY = 'rollback:active-app'
const MAX_PR_NODES_PER_TREE = 60
const RECORD_DEBOUNCE_MS = 180
const HEARTBEAT_MS = 1500
const ACK_TIMEOUT_MS = 8000
const STABLE_VERIFY_MAX_WAIT_MS = 1600
const STABLE_VERIFY_INTERVAL_MS = 90
const STABLE_VERIFY_TICKS = 3

function cloneJson (value) {
  try {
    return JSON.parse(JSON.stringify(value ?? null))
  } catch {
    return null
  }
}

function uid (prefix = 'rb') {
  return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2, 10)}`
}

function now () {
  return Date.now()
}

function detectAppId (routeFullPath = '') {
  const input = String(routeFullPath || '')
  const match = input.match(/^\/apps\/([^/?#]+)/)
  return match?.[1] || ''
}

function isToolRoute (routeFullPath = '') {
  return String(routeFullPath || '').startsWith(TOOL_ROUTE)
}

function buildActiveRoute (router) {
  const route = router?.currentRoute?.value
  return String(route?.fullPath || route?.path || window.location.pathname || '/')
}

function buildSessionStorageKey (appId = '') {
  return `${SESSION_STORAGE_PREFIX}${String(appId || '')}`
}

function readSessionId (appId = '') {
  if (typeof window === 'undefined' || !window.sessionStorage) {
    return ''
  }
  return String(window.sessionStorage.getItem(buildSessionStorageKey(appId)) || '')
}

function writeSessionId (appId = '', sessionId = '') {
  if (typeof window === 'undefined' || !window.sessionStorage) {
    return
  }
  window.sessionStorage.setItem(buildSessionStorageKey(appId), String(sessionId || ''))
}

function summarizeEventName (eventName = '') {
  const raw = String(eventName || '')
  if (!raw) {
    return '记录状态变化'
  }
  const [, app = '', action = 'update'] = raw.split(':')
  const label = String(action || 'update')
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, token => token.toUpperCase())
  return app ? `${app} · ${label}` : label
}

function buildDiffHighlights (prevCollect = {}, nextCollect = {}) {
  const keys = ['route', 'dataDigest', 'uiDigest', 'visibleTestIdCount', 'checkedInputCount', 'visibleButtonCount']
  const changes = []
  for (const key of keys) {
    if (String(prevCollect?.[key] ?? '') === String(nextCollect?.[key] ?? '')) {
      continue
    }
    changes.push(`${key}: ${String(prevCollect?.[key] ?? '--')} -> ${String(nextCollect?.[key] ?? '--')}`)
  }
  return changes.slice(0, 6)
}

function buildEvidenceSummary (collect = {}) {
  return {
    uiDigest: String(collect?.uiDigest || ''),
    dataDigest: String(collect?.dataDigest || ''),
    visibleTestIdCount: Number(collect?.visibleTestIdCount || 0),
    visibleTestIdsSample: Array.isArray(collect?.visibleTestIdsSample) ? collect.visibleTestIdsSample : [],
    activeNavSample: Array.isArray(collect?.activeNavSample) ? collect.activeNavSample : [],
    buttonTextSample: Array.isArray(collect?.buttonTextSample) ? collect.buttonTextSample : [],
    inputStatesSample: Array.isArray(collect?.inputStatesSample) ? collect.inputStatesSample : [],
  }
}

function buildPRCard ({ appId = '', route = '', eventMeta = {}, patchSummary = {}, prevCollect = {}, nextCollect = {} }) {
  const highlights = buildDiffHighlights(prevCollect, nextCollect)
  const changedStores = Array.isArray(patchSummary.changedStores) ? patchSummary.changedStores : []
  const changedStorageKeys = Array.isArray(patchSummary.changedStorageKeys) ? patchSummary.changedStorageKeys : []
  const events = Array.isArray(eventMeta?.events) ? eventMeta.events.filter(Boolean) : []
  const title = eventMeta?.title
    || summarizeEventName(eventMeta?.eventName || events.at(-1) || '')
    || `${appId || 'app'} · 状态变更`

  return {
    title,
    why: eventMeta?.why || (events.length > 0 ? `捕获到业务事件：${events.join(' -> ')}` : '检测到业务状态发生变化，需要形成可审阅检查点。'),
    impact: [
      route ? `当前路由：${route}` : '',
      changedStores.length > 0 ? `受影响 store：${changedStores.join(', ')}` : '',
      changedStorageKeys.length > 0 ? `受影响存储键：${changedStorageKeys.join(', ')}` : '',
      patchSummary.routeChanged ? '本次变更包含路由切换。' : '',
    ].filter(Boolean),
    expectedEffects: highlights.length > 0 ? highlights : ['界面与业务摘要应同步反映这次变更。'],
    risk: changedStores.length > 1
      ? '这次变更跨越多个业务片段，恢复时需要重点核对摘要、路由与关键卡片是否一起回到目标状态。'
      : '重点核对本次操作是否真的影响了对应业务对象，而不是只改了局部文案。',
    rollbackNote: '恢复后应与该节点记录的 route / uiDigest / dataDigest 一致。',
    reviewChecklist: [
      '目标路由是否恢复正确',
      '关键摘要是否与该节点一致',
      'uiDigest / dataDigest 是否匹配',
      'A 影响 B 的联动结果是否回到目标状态',
    ],
  }
}

function toRootSnapshot (node = {}) {
  if (node?.snapshot && typeof node.snapshot === 'object') {
    return cloneJson(node.snapshot) || {}
  }
  return {
    appId: node.appId,
    routeFullPath: node.route,
    piniaState: cloneJson(node.piniaState) || {},
    localStorage: cloneJson(node.localStorageState) || {},
    scroll: cloneJson(node.scroll) || { x: 0, y: 0 },
    capturedAt: node.capturedAt || node.createdAt || now(),
  }
}

function createMessagingLayer (handleMessage) {
  const listeners = []
  let channel = null

  function emitIncoming (message) {
    const payload = cloneJson(message) || null
    if (!payload) {
      return
    }
    handleMessage(payload)
    for (const listener of listeners) {
      listener(payload)
    }
  }

  if (typeof window !== 'undefined' && typeof window.BroadcastChannel === 'function') {
    channel = new window.BroadcastChannel(CHANNEL_NAME)
    channel.onmessage = event => emitIncoming(event.data)
  }

  if (typeof window !== 'undefined') {
    window.addEventListener('storage', event => {
      if (event.key !== STORAGE_FALLBACK_KEY || !event.newValue) {
        return
      }
      try {
        emitIncoming(JSON.parse(event.newValue))
      } catch {
        // noop
      }
    })
  }

  return {
    post (message = {}) {
      const payload = cloneJson({ ...message, sentAt: now() }) || {}
      if (channel) {
        channel.postMessage(payload)
      }
      if (typeof window !== 'undefined' && window.localStorage) {
        try {
          window.localStorage.setItem(STORAGE_FALLBACK_KEY, JSON.stringify(payload))
          window.localStorage.removeItem(STORAGE_FALLBACK_KEY)
        } catch {
          // noop
        }
      }
    },
    subscribe (listener) {
      if (typeof listener !== 'function') {
        return () => {}
      }
      listeners.push(listener)
      return () => {
        const index = listeners.indexOf(listener)
        if (index !== -1) {
          listeners.splice(index, 1)
        }
      }
    },
    close () {
      if (channel) {
        channel.close()
      }
    },
  }
}

export function initRollbackRuntime ({ router }) {
  if (typeof window === 'undefined') {
    return null
  }
  if (window.__APP_ROLLBACK_RUNTIME__) {
    return window.__APP_ROLLBACK_RUNTIME__
  }

  const engine = createSnapshotEngine({ router })
  const pendingRequests = new Map()

  const runtime = {
    engine,
    activeSessionId: '',
    activeTreeId: '',
    activeRootNodeId: '',
    activeNodeId: '',
    activeAppId: '',
    lastSnapshot: null,
    lastCollect: null,
    pendingMeta: null,
    recordTimer: 0,
    heartbeatTimer: 0,
    suppressRecording: false,
    currentNodeCount: 0,
    unwatchPinia: null,
    messaging: null,
  }

  function bootstrapInitialSession (attempt = 0) {
    const route = buildActiveRoute(router)
    const appId = detectAppId(route)
    if (runtime.activeTreeId || !appId || isToolRoute(route)) {
      if (!runtime.activeTreeId && attempt < 12) {
        window.setTimeout(() => bootstrapInitialSession(attempt + 1), 250)
      }
      return
    }
    void ensureActiveSession(false, { createTree: true })
  }

  async function touchSession (extra = {}) {
    if (!runtime.activeSessionId || !runtime.activeAppId) {
      return null
    }
    const existing = await getSession(runtime.activeSessionId)
    const session = {
      ...existing,
      sessionId: runtime.activeSessionId,
      appId: runtime.activeAppId,
      lastSeen: now(),
      currentRoute: buildActiveRoute(router),
      currentTreeId: runtime.activeTreeId,
      currentNodeId: extra.currentNodeId || runtime.activeNodeId || existing?.currentNodeId || runtime.activeRootNodeId,
      status: 'active',
      verificationStatus: extra.verificationStatus || existing?.verificationStatus || 'idle',
      ...cloneJson(extra),
    }
    await putSession(session)
    runtime.messaging?.post({
      type: 'session:state',
      sessionId: runtime.activeSessionId,
      appId: runtime.activeAppId,
      currentRoute: session.currentRoute,
      currentTreeId: session.currentTreeId,
      currentNodeId: session.currentNodeId,
      verificationStatus: session.verificationStatus,
    })
    return session
  }

  async function createRootTree (reason = 'session_start') {
    const route = buildActiveRoute(router)
    const appId = detectAppId(route)
    if (!appId) {
      return null
    }
    await collectStableAppState(route)
    const snapshotString = engine.captureStateSnapshot()
    const snapshot = JSON.parse(snapshotString)
    const collect = engine.collectAppState()
    const treeId = uid('tree')
    const rootNodeId = uid('root')
    const createdAt = now()
    const tree = {
      treeId,
      sessionId: runtime.activeSessionId,
      appId,
      rootNodeId,
      lastNodeId: rootNodeId,
      createdAt,
      lastSeen: createdAt,
      reason,
      nodeCount: 1,
    }
    const rootNode = {
      type: 'root',
      treeId,
      nodeId: rootNodeId,
      parentId: null,
      sessionId: runtime.activeSessionId,
      appId,
      route,
      createdAt,
      capturedAt: snapshot.capturedAt || createdAt,
      snapshot: cloneJson(snapshot),
      piniaState: cloneJson(snapshot.piniaState) || {},
      localStorageState: cloneJson(snapshot.localStorage) || {},
      scroll: cloneJson(snapshot.scroll) || { x: 0, y: 0 },
      uiDigest: String(collect?.uiDigest || ''),
      dataDigest: String(collect?.dataDigest || ''),
      frameRef: null,
      evidence: buildEvidenceSummary(collect),
      verification: {
        status: 'root',
        verifiedAt: createdAt,
        routeMatch: true,
        uiDigestMatch: true,
        dataDigestMatch: true,
      },
    }

    await Promise.all([
      putTree(tree),
      putNode(rootNode),
    ])

    runtime.activeTreeId = treeId
    runtime.activeRootNodeId = rootNodeId
    runtime.activeNodeId = rootNodeId
    runtime.lastSnapshot = cloneJson(snapshot)
    runtime.lastCollect = cloneJson(collect)
    runtime.currentNodeCount = 1
    await touchSession({ currentNodeId: rootNodeId, currentTreeId: treeId, verificationStatus: 'root' })
    return { tree, rootNode }
  }

  async function ensureActiveSession (forceNewTree = false, options = {}) {
    const route = buildActiveRoute(router)
    const appId = detectAppId(route)
    if (!appId || isToolRoute(route)) {
      return null
    }
    const createTree = options.createTree !== false

    if (runtime.activeAppId !== appId) {
      runtime.activeAppId = appId
      runtime.activeSessionId = readSessionId(appId) || uid(`session-${appId}`)
      writeSessionId(appId, runtime.activeSessionId)
      if (typeof window !== 'undefined' && window.sessionStorage) {
        window.sessionStorage.setItem(ACTIVE_APP_STORAGE_KEY, appId)
      }
      await putSession({
        sessionId: runtime.activeSessionId,
        appId,
        createdAt: now(),
        lastSeen: now(),
        currentRoute: route,
        currentTreeId: '',
        currentNodeId: '',
        status: 'active',
        verificationStatus: 'idle',
      })
      runtime.activeTreeId = ''
      runtime.activeRootNodeId = ''
      runtime.activeNodeId = ''
      runtime.lastSnapshot = null
      runtime.lastCollect = null
      runtime.currentNodeCount = 0
      runtime.messaging?.post({
        type: 'session:hello',
        sessionId: runtime.activeSessionId,
        appId,
        currentRoute: route,
      })
      if (!createTree) {
        await touchSession({ currentTreeId: '', currentNodeId: '', verificationStatus: 'idle' })
        return { sessionId: runtime.activeSessionId, treeId: '' }
      }
      forceNewTree = true
    }

    if (!runtime.activeTreeId || forceNewTree) {
      if (!createTree) {
        await touchSession()
        return { sessionId: runtime.activeSessionId, treeId: '' }
      }
      return createRootTree(forceNewTree ? 'new_tree' : 'session_start')
    }

    await touchSession()
    return { sessionId: runtime.activeSessionId, treeId: runtime.activeTreeId }
  }

  function mergePendingMeta (meta = {}) {
    const current = runtime.pendingMeta || { events: [], storeIds: [] }
    const nextEvents = [...new Set([...(current.events || []), ...(meta.events || []), meta.eventName].filter(Boolean))]
    const nextStores = [...new Set([...(current.storeIds || []), ...(meta.storeIds || [])].filter(Boolean))]
    runtime.pendingMeta = {
      ...current,
      ...cloneJson(meta),
      events: nextEvents,
      storeIds: nextStores,
      eventName: meta.eventName || current.eventName || nextEvents.at(-1) || '',
      title: meta.title || current.title || '',
      why: meta.why || current.why || '',
    }
  }

  async function rotateTreeIfNeeded () {
    if (runtime.currentNodeCount < MAX_PR_NODES_PER_TREE) {
      return false
    }
    await createRootTree('tree_rotation')
    return true
  }

  async function recordPRNode () {
    await ensureActiveSession(false, { createTree: true })
    if (runtime.suppressRecording || !runtime.activeSessionId || !runtime.activeTreeId || !runtime.lastSnapshot) {
      return null
    }
    if (await rotateTreeIfNeeded()) {
      return null
    }

    const route = buildActiveRoute(router)
    await collectStableAppState(route)
    const nextSnapshotString = engine.captureStateSnapshot()
    const nextSnapshot = JSON.parse(nextSnapshotString)
    const nextCollect = engine.collectAppState()
    const patchOps = buildPatchOps(runtime.lastSnapshot, nextSnapshot, { ignoredStoreIds: ROLLBACK_IGNORED_STORE_IDS })
    const patchSummary = summarizePatchOps(patchOps)

    if (patchOps.length === 0 && String(runtime.lastCollect?.route || '') === String(nextCollect?.route || '')) {
      await touchSession()
      runtime.pendingMeta = null
      return null
    }

    const tree = await getTree(runtime.activeTreeId)
    const nodeId = uid('pr')
    const createdAt = now()
    const parentId = runtime.activeNodeId || tree?.lastNodeId || runtime.activeRootNodeId
    const eventMeta = cloneJson(runtime.pendingMeta) || {}
    const node = {
      type: 'pr',
      treeId: runtime.activeTreeId,
      nodeId,
      parentId,
      sessionId: runtime.activeSessionId,
      appId: runtime.activeAppId,
      route,
      createdAt,
      eventName: eventMeta.eventName || '',
      actionId: eventMeta.actionId || '',
      patchOps,
      patchSummary,
      uiDigestAfter: String(nextCollect?.uiDigest || ''),
      dataDigestAfter: String(nextCollect?.dataDigest || ''),
      frameRef: eventMeta.frameRef || null,
      evidence: buildEvidenceSummary(nextCollect),
      verification: {
        status: 'unverified',
        verifiedAt: 0,
      },
      prCard: buildPRCard({
        appId: runtime.activeAppId,
        route,
        eventMeta,
        patchSummary,
        prevCollect: runtime.lastCollect || {},
        nextCollect: nextCollect || {},
      }),
    }

    const nextTree = {
      ...tree,
      treeId: runtime.activeTreeId,
      sessionId: runtime.activeSessionId,
      appId: runtime.activeAppId,
      rootNodeId: tree?.rootNodeId || runtime.activeRootNodeId,
      lastNodeId: nodeId,
      lastSeen: createdAt,
      nodeCount: Number(tree?.nodeCount || runtime.currentNodeCount || 1) + 1,
    }

    await Promise.all([
      putNode(node),
      putTree(nextTree),
      touchSession({ currentNodeId: nodeId, currentTreeId: runtime.activeTreeId, verificationStatus: 'unverified' }),
    ])

    runtime.currentNodeCount = nextTree.nodeCount
    runtime.activeNodeId = nodeId
    runtime.lastSnapshot = cloneJson(nextSnapshot)
    runtime.lastCollect = cloneJson(nextCollect)
    runtime.pendingMeta = null
    return node
  }

  function scheduleRecord (meta = {}) {
    const route = buildActiveRoute(router)
    const appId = detectAppId(route)
    if (!appId || isToolRoute(route) || runtime.suppressRecording) {
      return
    }
    mergePendingMeta(meta)
    if (runtime.recordTimer) {
      window.clearTimeout(runtime.recordTimer)
    }
    runtime.recordTimer = window.setTimeout(() => {
      runtime.recordTimer = 0
      void recordPRNode()
    }, RECORD_DEBOUNCE_MS)
  }

  async function materializeNodeSnapshot (treeId = '', nodeId = '') {
    const [tree, nodes] = await Promise.all([getTree(treeId), dbListNodes(treeId)])
    if (!tree || nodes.length === 0) {
      return null
    }
    const target = nodes.find(item => item.nodeId === nodeId)
    if (!target) {
      return null
    }
    const root = nodes.find(item => item.nodeId === tree.rootNodeId || item.type === 'root')
    if (!root) {
      return null
    }
    let snapshot = toRootSnapshot(root)
    if (target.nodeId === root.nodeId) {
      return snapshot
    }

    const nodeById = new Map(nodes.map(item => [item.nodeId, item]))
    const lineage = []
    let cursor = target
    while (cursor && cursor.nodeId !== root.nodeId) {
      lineage.unshift(cursor)
      cursor = nodeById.get(cursor.parentId)
    }
    for (const item of lineage) {
      snapshot = applyPatchOps(snapshot, item.patchOps)
    }
    return snapshot
  }

  async function collectStableAppState (expectedRoute = '') {
    let latest = engine.collectAppState()
    let previousSignature = `${latest?.route || ''}|${latest?.uiDigest || ''}|${latest?.dataDigest || ''}`
    let stableTicks = !expectedRoute || String(latest?.route || '') === String(expectedRoute || '') ? 1 : 0
    const deadline = now() + STABLE_VERIFY_MAX_WAIT_MS

    while (now() < deadline && stableTicks < STABLE_VERIFY_TICKS) {
      await nextTick()
      await new Promise(resolve => window.setTimeout(resolve, STABLE_VERIFY_INTERVAL_MS))
      latest = engine.collectAppState()
      const signature = `${latest?.route || ''}|${latest?.uiDigest || ''}|${latest?.dataDigest || ''}`
      const routeReady = !expectedRoute || String(latest?.route || '') === String(expectedRoute || '')
      if (routeReady && signature === previousSignature) {
        stableTicks += 1
        continue
      }
      previousSignature = signature
      stableTicks = routeReady ? 1 : 0
    }

    return latest
  }

  async function verifyNodeState (treeId = '', nodeId = '') {
    const [node, tree] = await Promise.all([getNode(nodeId), getTree(treeId)])
    if (!node || !tree) {
      return null
    }
    const collect = await collectStableAppState(String(node.route || ''))
    const expectedRoute = String(node.route || '')
    const expectedUiDigest = node.type === 'root' ? String(node.uiDigest || '') : String(node.uiDigestAfter || '')
    const expectedDataDigest = node.type === 'root' ? String(node.dataDigest || '') : String(node.dataDigestAfter || '')
    const result = {
      routeMatch: String(collect?.route || '') === expectedRoute,
      uiDigestMatch: String(collect?.uiDigest || '') === expectedUiDigest,
      dataDigestMatch: String(collect?.dataDigest || '') === expectedDataDigest,
      verifiedAt: now(),
      actualRoute: String(collect?.route || ''),
      actualUiDigest: String(collect?.uiDigest || ''),
      actualDataDigest: String(collect?.dataDigest || ''),
    }
    result.ok = result.routeMatch && result.uiDigestMatch && result.dataDigestMatch
    result.status = result.ok ? 'passed' : 'failed'
    await updateNode(nodeId, current => ({ ...current, verification: result }))
    await touchSession({ currentNodeId: nodeId, currentTreeId: treeId, verificationStatus: result.status })
    return result
  }

  async function restoreNodeForSession ({ sessionId = '', treeId = '', nodeId = '' } = {}) {
    if (!runtime.activeSessionId || sessionId !== runtime.activeSessionId) {
      return { ok: false, reason: 'session_mismatch' }
    }
    const snapshot = await materializeNodeSnapshot(treeId, nodeId)
    if (!snapshot) {
      return { ok: false, reason: 'snapshot_missing' }
    }
    runtime.suppressRecording = true
    try {
      await engine.restoreFromSnapshot(snapshot)
      await nextTick()
      runtime.activeNodeId = nodeId
      runtime.lastSnapshot = cloneJson(snapshot)
      runtime.lastCollect = cloneJson(await collectStableAppState(String(snapshot.routeFullPath || nodeId || '')))
      const verification = await verifyNodeState(treeId, nodeId)
      return {
        ok: !!verification?.ok,
        verification,
        treeId,
        nodeId,
        sessionId,
      }
    } finally {
      window.setTimeout(() => {
        runtime.suppressRecording = false
      }, 220)
    }
  }

  async function requestAcrossTabs (type, payload = {}) {
    const requestId = uid('req')
    const promise = new Promise(resolve => {
      const timeout = window.setTimeout(() => {
        pendingRequests.delete(requestId)
        resolve({ ok: false, reason: 'timeout', requestId })
      }, ACK_TIMEOUT_MS)
      pendingRequests.set(requestId, { resolve, timeout })
    })
    runtime.messaging.post({ type, requestId, ...cloneJson(payload) })
    return promise
  }

  async function apiListSessions () {
    const sessions = await dbListSessions()
    return sessions.filter(item => Number(item.lastSeen || 0) > now() - 60_000)
  }

  async function apiListTrees ({ sessionId = '' } = {}) {
    return dbListTrees(sessionId)
  }

  async function apiListNodes ({ treeId = '' } = {}) {
    return dbListNodes(treeId)
  }

  async function apiRestoreNode ({ sessionId = '', treeId = '', nodeId = '' } = {}) {
    if (runtime.activeSessionId && runtime.activeSessionId === sessionId) {
      return restoreNodeForSession({ sessionId, treeId, nodeId })
    }
    return requestAcrossTabs('node:restore', { sessionId, treeId, nodeId })
  }

  async function apiVerifyNode ({ sessionId = '', treeId = '', nodeId = '' } = {}) {
    if (runtime.activeSessionId && runtime.activeSessionId === sessionId) {
      return verifyNodeState(treeId, nodeId)
    }
    return requestAcrossTabs('node:verify', { sessionId, treeId, nodeId })
  }

  async function apiExportTree ({ sessionId = '', treeId = '' } = {}) {
    return exportTreeBundle(sessionId, treeId)
  }

  async function apiCompareNodes ({ treeId = '', leftNodeId = '', rightNodeId = '' } = {}) {
    const [left, right] = await Promise.all([
      materializeNodeSnapshot(treeId, leftNodeId),
      materializeNodeSnapshot(treeId, rightNodeId),
    ])
    if (!left || !right) {
      return { patchOps: [], summary: { patchCount: 0, changedStores: [], changedStorageKeys: [], routeChanged: false, scrollChanged: false } }
    }
    return compareSnapshots(left, right, { ignoredStoreIds: ROLLBACK_IGNORED_STORE_IDS })
  }

  function apiOpenTool ({ sessionId = '', treeId = '', nodeId = '' } = {}) {
    const params = new URLSearchParams()
    if (sessionId) {
      params.set('sessionId', sessionId)
    }
    if (treeId) {
      params.set('treeId', treeId)
    }
    if (nodeId) {
      params.set('nodeId', nodeId)
    }
    const target = `${window.location.origin}${TOOL_ROUTE}${params.toString() ? `?${params.toString()}` : ''}`
    window.open(target, '_blank', 'noopener,noreferrer')
    return target
  }

  function handleMessage (message = {}) {
    const type = String(message?.type || '')
    if (!type) {
      return
    }

    if (type === 'node:restore' && message.sessionId === runtime.activeSessionId) {
      void restoreNodeForSession(message).then(result => {
        runtime.messaging.post({ type: 'node:restore:result', requestId: message.requestId, ...cloneJson(result) })
      })
      return
    }

    if (type === 'node:verify' && message.sessionId === runtime.activeSessionId) {
      void verifyNodeState(message.treeId, message.nodeId).then(result => {
        runtime.messaging.post({ type: 'node:verify:result', requestId: message.requestId, result: cloneJson(result) })
      })
      return
    }

    if ((type === 'node:restore:result' || type === 'node:verify:result') && pendingRequests.has(message.requestId)) {
      const record = pendingRequests.get(message.requestId)
      pendingRequests.delete(message.requestId)
      window.clearTimeout(record.timeout)
      record.resolve(cloneJson(message) || {})
    }
  }

  runtime.messaging = createMessagingLayer(handleMessage)

  runtime.unwatchPinia = watch(
    () => pinia.state.value,
    () => {
      if (runtime.suppressRecording) {
        return
      }
      const route = buildActiveRoute(router)
      if (!detectAppId(route) || isToolRoute(route)) {
        return
      }
      scheduleRecord({ source: 'pinia' })
    },
    { deep: true },
  )

  router.afterEach(async to => {
    const route = String(to?.fullPath || '')
    const appId = detectAppId(route)
    if (!appId || isToolRoute(route)) {
      return
    }
    await ensureActiveSession(runtime.activeAppId !== appId, { createTree: true })
    scheduleRecord({ eventName: 'router:navigation', title: `Navigate to ${route}`, why: '页面路由发生变化，需要记录新的可恢复检查点。' })
  })

  eventBus.on('*', (name, payload) => {
    const route = buildActiveRoute(router)
    if (!detectAppId(route) || isToolRoute(route)) {
      return
    }
    const eventName = String(name || '')
    if (!eventName.startsWith('apps:')) {
      return
    }
    scheduleRecord({
      source: 'eventBus',
      eventName,
      actionId: eventName.split(':').at(-1) || '',
      payload: cloneJson(payload) || null,
      events: [eventName],
      title: summarizeEventName(eventName),
      why: '业务事件已触发，需要把这次动作记录为可审阅 PR 节点。',
    })
  })

  runtime.heartbeatTimer = window.setInterval(() => {
    const route = buildActiveRoute(router)
    if (!detectAppId(route) || isToolRoute(route)) {
      return
    }
    void touchSession()
  }, HEARTBEAT_MS)

  window.addEventListener('keydown', event => {
    const openShortcut = (event.metaKey || event.ctrlKey) && event.shiftKey && event.key.toLowerCase() === 'y'
    if (!openShortcut) {
      return
    }
    event.preventDefault()
    apiOpenTool({ sessionId: runtime.activeSessionId, treeId: runtime.activeTreeId })
  })

  void router.isReady()
    .catch(() => {})
    .then(() => bootstrapInitialSession(0))

  window.__APP_ROLLBACK_DEVTOOLS__ = {
    health () {
      const route = buildActiveRoute(router)
      return {
        ok: true,
        route,
        appId: detectAppId(route),
        activeSessionId: runtime.activeSessionId,
        activeTreeId: runtime.activeTreeId,
        activeNodeId: runtime.activeNodeId,
        toolRoute: TOOL_ROUTE,
      }
    },
    listSessions: apiListSessions,
    listTrees: apiListTrees,
    listNodes: async ({ sessionId = '', treeId = '' } = {}) => {
      const nodes = await apiListNodes({ treeId })
      return nodes.filter(node => !sessionId || node.sessionId === sessionId)
    },
    restoreNode: apiRestoreNode,
    verifyNode: apiVerifyNode,
    openTool: apiOpenTool,
    exportTree: apiExportTree,
  }

  window.__APP_ROLLBACK_RUNTIME__ = {
    recordRootSnapshot: createRootTree,
    recordPRNode,
    materializeNodeSnapshot,
    materializeNode: materializeNodeSnapshot,
    verifyNode: verifyNodeState,
    compareNodes: apiCompareNodes,
  }

  return window.__APP_ROLLBACK_RUNTIME__
}
