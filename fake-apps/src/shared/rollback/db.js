const DB_NAME = 'fake-apps-rollback'
const DB_VERSION = 1
const SESSION_STORE = 'sessions'
const TREE_STORE = 'trees'
const NODE_STORE = 'nodes'

function promisifyRequest (request) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error || new Error('IndexedDB request failed'))
  })
}

function promisifyTransaction (transaction) {
  return new Promise((resolve, reject) => {
    transaction.oncomplete = () => resolve()
    transaction.onerror = () => reject(transaction.error || new Error('IndexedDB transaction failed'))
    transaction.addEventListener('abort', () => reject(transaction.error || new Error('IndexedDB transaction aborted')))
  })
}

let dbPromise = null

export function openRollbackDb () {
  if (typeof window === 'undefined' || !window.indexedDB) {
    return Promise.resolve(null)
  }
  if (dbPromise) {
    return dbPromise
  }

  dbPromise = new Promise((resolve, reject) => {
    const request = window.indexedDB.open(DB_NAME, DB_VERSION)

    request.onupgradeneeded = () => {
      const db = request.result

      if (!db.objectStoreNames.contains(SESSION_STORE)) {
        const store = db.createObjectStore(SESSION_STORE, { keyPath: 'sessionId' })
        store.createIndex('by_app', 'appId', { unique: false })
        store.createIndex('by_last_seen', 'lastSeen', { unique: false })
      }

      if (!db.objectStoreNames.contains(TREE_STORE)) {
        const store = db.createObjectStore(TREE_STORE, { keyPath: 'treeId' })
        store.createIndex('by_session', 'sessionId', { unique: false })
        store.createIndex('by_created', 'createdAt', { unique: false })
      }

      if (!db.objectStoreNames.contains(NODE_STORE)) {
        const store = db.createObjectStore(NODE_STORE, { keyPath: 'nodeId' })
        store.createIndex('by_tree', 'treeId', { unique: false })
        store.createIndex('by_parent', 'parentId', { unique: false })
        store.createIndex('by_created', 'createdAt', { unique: false })
      }
    }

    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error || new Error('Unable to open rollback database'))
  })

  return dbPromise
}

function cloneJson (value) {
  try {
    return JSON.parse(JSON.stringify(value ?? null))
  } catch {
    return null
  }
}

async function withStore (storeName, mode, run) {
  const db = await openRollbackDb()
  if (!db) {
    return null
  }
  const transaction = db.transaction(storeName, mode)
  const store = transaction.objectStore(storeName)
  const result = await run(store, transaction)
  if (mode !== 'readonly') {
    await promisifyTransaction(transaction)
  }
  return result
}

async function readAllFromIndex (storeName, indexName, key) {
  return withStore(storeName, 'readonly', async store => {
    const index = store.index(indexName)
    const request = index.getAll(key)
    const result = await promisifyRequest(request)
    return Array.isArray(result) ? result.map(item => cloneJson(item) || {}) : []
  })
}

export async function putSession (session = {}) {
  const payload = cloneJson(session) || {}
  await withStore(SESSION_STORE, 'readwrite', store => store.put(payload))
  return payload
}

export async function getSession (sessionId = '') {
  return withStore(SESSION_STORE, 'readonly', async store => {
    const result = await promisifyRequest(store.get(String(sessionId || '')))
    return cloneJson(result)
  })
}

export async function listSessions () {
  const result = await withStore(SESSION_STORE, 'readonly', async store => {
    const rows = await promisifyRequest(store.getAll())
    return Array.isArray(rows) ? rows.map(item => cloneJson(item) || {}) : []
  })
  return (result || []).sort((a, b) => Number(b.lastSeen || 0) - Number(a.lastSeen || 0))
}

export async function putTree (tree = {}) {
  const payload = cloneJson(tree) || {}
  await withStore(TREE_STORE, 'readwrite', store => store.put(payload))
  return payload
}

export async function getTree (treeId = '') {
  return withStore(TREE_STORE, 'readonly', async store => {
    const result = await promisifyRequest(store.get(String(treeId || '')))
    return cloneJson(result)
  })
}

export async function listTrees (sessionId = '') {
  const rows = await readAllFromIndex(TREE_STORE, 'by_session', String(sessionId || ''))
  return (rows || []).sort((a, b) => Number(a.createdAt || 0) - Number(b.createdAt || 0))
}

export async function putNode (node = {}) {
  const payload = cloneJson(node) || {}
  await withStore(NODE_STORE, 'readwrite', store => store.put(payload))
  return payload
}

export async function getNode (nodeId = '') {
  return withStore(NODE_STORE, 'readonly', async store => {
    const result = await promisifyRequest(store.get(String(nodeId || '')))
    return cloneJson(result)
  })
}

export async function listNodes (treeId = '') {
  const rows = await readAllFromIndex(NODE_STORE, 'by_tree', String(treeId || ''))
  return (rows || []).sort((a, b) => Number(a.createdAt || 0) - Number(b.createdAt || 0))
}

export async function updateNode (nodeId = '', updater) {
  const current = await getNode(nodeId)
  if (!current) {
    return null
  }
  const next = typeof updater === 'function'
    ? updater(cloneJson(current) || {})
    : { ...cloneJson(current), ...cloneJson(updater) }
  if (!next) {
    return null
  }
  return putNode({ ...cloneJson(current), ...cloneJson(next) })
}

export async function exportTreeBundle (sessionId = '', treeId = '') {
  const [session, tree, nodes] = await Promise.all([
    getSession(sessionId),
    getTree(treeId),
    listNodes(treeId),
  ])
  return {
    exportedAt: Date.now(),
    session: session || null,
    tree: tree || null,
    nodes: nodes || [],
  }
}
