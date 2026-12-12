function cloneJson (value) {
  try {
    return JSON.parse(JSON.stringify(value ?? null))
  } catch {
    return null
  }
}

function stableStringify (value) {
  function normalize (input) {
    if (Array.isArray(input)) {
      return input.map(item => normalize(item))
    }
    if (input && typeof input === 'object') {
      const output = {}
      const keys = Object.keys(input).sort((a, b) => a.localeCompare(b))
      for (const key of keys) {
        output[key] = normalize(input[key])
      }
      return output
    }
    return input
  }

  return JSON.stringify(normalize(value ?? null))
}

function escapeSegment (segment = '') {
  return String(segment || '').replace(/~/g, '~0').replace(/\//g, '~1')
}

function unescapeSegment (segment = '') {
  return String(segment || '').replace(/~1/g, '/').replace(/~0/g, '~')
}

function setByPointer (target, pointer, value) {
  const parts = String(pointer || '').split('/').slice(1).map(unescapeSegment)
  if (parts.length === 0) {
    return cloneJson(value)
  }
  let current = target
  for (let i = 0; i < parts.length - 1; i += 1) {
    const key = parts[i]
    const nextKey = parts[i + 1]
    const nextIsIndex = /^\d+$/.test(nextKey)
    if (!(key in current) || current[key] === null || typeof current[key] !== 'object') {
      current[key] = nextIsIndex ? [] : {}
    }
    current = current[key]
  }
  current[parts.at(-1)] = cloneJson(value)
  return target
}

function removeByPointer (target, pointer) {
  const parts = String(pointer || '').split('/').slice(1).map(unescapeSegment)
  if (parts.length === 0) {
    return null
  }
  let current = target
  for (let i = 0; i < parts.length - 1; i += 1) {
    const key = parts[i]
    if (!current || typeof current !== 'object' || !(key in current)) {
      return target
    }
    current = current[key]
  }
  const last = parts.at(-1)
  if (Array.isArray(current) && /^\d+$/.test(last)) {
    current.splice(Number(last), 1)
  } else if (current && typeof current === 'object') {
    delete current[last]
  }
  return target
}

function diffMap (before = {}, after = {}, pointerBase = '') {
  const ops = []
  const keys = new Set([...Object.keys(before || {}), ...Object.keys(after || {})])
  for (const key of keys) {
    const path = `${pointerBase}/${escapeSegment(key)}`
    const hasBefore = Object.prototype.hasOwnProperty.call(before || {}, key)
    const hasAfter = Object.prototype.hasOwnProperty.call(after || {}, key)
    if (!hasBefore && hasAfter) {
      ops.push({ op: 'add', path, value: cloneJson(after[key]) })
      continue
    }
    if (hasBefore && !hasAfter) {
      ops.push({ op: 'remove', path })
      continue
    }
    if (stableStringify(before[key]) !== stableStringify(after[key])) {
      ops.push({ op: 'replace', path, value: cloneJson(after[key]) })
    }
  }
  return ops
}

export function buildPatchOps (beforeSnapshot = {}, afterSnapshot = {}, options = {}) {
  const ignoredStoreIds = new Set(Array.isArray(options.ignoredStoreIds) ? options.ignoredStoreIds : [])
  const beforeStoresRaw = beforeSnapshot?.piniaState && typeof beforeSnapshot.piniaState === 'object' ? beforeSnapshot.piniaState : {}
  const afterStoresRaw = afterSnapshot?.piniaState && typeof afterSnapshot.piniaState === 'object' ? afterSnapshot.piniaState : {}
  const beforeStores = Object.fromEntries(Object.entries(beforeStoresRaw).filter(([key]) => !ignoredStoreIds.has(key)))
  const afterStores = Object.fromEntries(Object.entries(afterStoresRaw).filter(([key]) => !ignoredStoreIds.has(key)))
  const beforeStorage = beforeSnapshot?.localStorage && typeof beforeSnapshot.localStorage === 'object' ? beforeSnapshot.localStorage : {}
  const afterStorage = afterSnapshot?.localStorage && typeof afterSnapshot.localStorage === 'object' ? afterSnapshot.localStorage : {}

  const ops = []
  if (String(beforeSnapshot?.routeFullPath || '') !== String(afterSnapshot?.routeFullPath || '')) {
    ops.push({ op: 'replace', path: '/routeFullPath', value: String(afterSnapshot?.routeFullPath || '/') })
  }

  ops.push(...diffMap(beforeStores, afterStores, '/piniaState'))
  ops.push(...diffMap(beforeStorage, afterStorage, '/localStorage'))

  if (stableStringify(beforeSnapshot?.scroll || {}) !== stableStringify(afterSnapshot?.scroll || {})) {
    ops.push({ op: 'replace', path: '/scroll', value: cloneJson(afterSnapshot?.scroll || { x: 0, y: 0 }) })
  }

  return ops
}

export function applyPatchOps (baseSnapshot = {}, patchOps = []) {
  const output = cloneJson(baseSnapshot) || {}
  for (const op of Array.isArray(patchOps) ? patchOps : []) {
    if (!op || !op.path) {
      continue
    }
    if (op.op === 'remove') {
      removeByPointer(output, op.path)
      continue
    }
    if (op.op === 'add' || op.op === 'replace') {
      setByPointer(output, op.path, op.value)
    }
  }
  return output
}

export function summarizePatchOps (patchOps = []) {
  const changedStores = []
  const changedStorageKeys = []
  let routeChanged = false
  let scrollChanged = false

  for (const op of Array.isArray(patchOps) ? patchOps : []) {
    const path = String(op?.path || '')
    if (path === '/routeFullPath') {
      routeChanged = true
      continue
    }
    if (path === '/scroll') {
      scrollChanged = true
      continue
    }
    if (path.startsWith('/piniaState/')) {
      changedStores.push(unescapeSegment(path.slice('/piniaState/'.length)))
      continue
    }
    if (path.startsWith('/localStorage/')) {
      changedStorageKeys.push(unescapeSegment(path.slice('/localStorage/'.length)))
    }
  }

  return {
    patchCount: Array.isArray(patchOps) ? patchOps.length : 0,
    changedStores: [...new Set(changedStores)],
    changedStorageKeys: [...new Set(changedStorageKeys)],
    routeChanged,
    scrollChanged,
  }
}

export function compareSnapshots (leftSnapshot = {}, rightSnapshot = {}, options = {}) {
  const patchOps = buildPatchOps(leftSnapshot, rightSnapshot, options)
  return {
    patchOps,
    summary: summarizePatchOps(patchOps),
  }
}
