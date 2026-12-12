import { defineStore } from 'pinia'
import {
  fetchCipherGridState,
  hashCipherGridPin,
  persistCipherGridState,
} from '@/apps/cipher-grid/services/mockApi'
import { eventBus } from '@/shared/controller'
import { createSessionRng, pickByRng, randomInt, shuffleByRng } from '@/shared/utils/sessionRandom'

const sessionRng = createSessionRng()
const LOCKOUT_SECONDS = 30
const RESTORE_POINT_LIMIT = 12
const ACTIVITY_LOG_LIMIT = 24

function clone (value) {
  if (typeof structuredClone === 'function') {
    try {
      return structuredClone(value)
    } catch {
      // fall through to JSON clone for reactive proxies
    }
  }
  return JSON.parse(JSON.stringify(value ?? null))
}

function clamp (value, min, max) {
  return Math.max(min, Math.min(max, Number(value || 0)))
}

function asText (value, fallback = '') {
  const text = String(value || '').trim()
  return text || fallback
}

function nowIso () {
  return new Date().toISOString()
}

function toTs (value) {
  const ts = new Date(value || '').getTime()
  return Number.isFinite(ts) ? ts : 0
}

function elapsedDays (value) {
  const ts = toTs(value)
  if (!ts) {
    return 0
  }
  return Math.max(0, Math.floor((Date.now() - ts) / 86_400_000))
}

function createActivity (type = 'info', title = '', detail = '', extra = {}) {
  return {
    id: `${type}-${Date.now()}-${randomInt(0, 0xFF_FF_FF, sessionRng).toString(16).slice(2, 8)}`,
    type,
    title: asText(title, 'Untitled Action'),
    detail: String(detail || ''),
    createdAt: nowIso(),
    ...extra,
  }
}

function passwordMeta (password = '') {
  const text = String(password || '')
  const hasUpper = /[A-Z]/.test(text)
  const hasLower = /[a-z]/.test(text)
  const hasNumber = /\d/.test(text)
  const hasSymbol = /[^A-Za-z0-9]/.test(text)
  const score
    = (text.length >= 16 ? 4 : text.length >= 12 ? 3 : text.length >= 8 ? 2 : 0)
      + (hasUpper ? 1 : 0)
      + (hasLower ? 1 : 0)
      + (hasNumber ? 1 : 0)
      + (hasSymbol ? 1 : 0)

  return {
    hasUpper,
    hasLower,
    hasNumber,
    hasSymbol,
    score,
  }
}

function buildSnapshotSummary (snapshot = {}) {
  const entry = (snapshot.entries || []).find(item => item.id === snapshot.selectedEntryId)
  const group = (snapshot.groups || []).find(item => item.id === snapshot.selectedGroupId)
  return {
    focusTitle: entry?.title || group?.name || 'Root',
    groupName: group?.name || 'Root',
    entryCount: Array.isArray(snapshot.entries) ? snapshot.entries.length : 0,
    groupCount: Array.isArray(snapshot.groups) ? snapshot.groups.length : 0,
  }
}

function generatePassword (options = {}) {
  const length = clamp(options.length, 8, 64)

  const pools = []
  if (options.includeUpper) {
    pools.push('ABCDEFGHIJKLMNOPQRSTUVWXYZ')
  }
  if (options.includeLower) {
    pools.push('abcdefghijklmnopqrstuvwxyz')
  }
  if (options.includeNumbers) {
    pools.push('0123456789')
  }
  if (options.includeSymbols) {
    pools.push('!@#$%^&*()-_=+[]{}:;,.?')
  }

  if (pools.length === 0) {
    pools.push('abcdefghijklmnopqrstuvwxyz')
  }

  const mergedPool = pools.join('')
  const chars = []

  for (const pool of pools) {
    chars.push(pool[randomInt(pool.length)])
  }

  while (chars.length < length) {
    chars.push(mergedPool[randomInt(mergedPool.length)])
  }

  for (let index = chars.length - 1; index > 0; index -= 1) {
    const swapIndex = randomInt(index + 1)
    const temp = chars[index]
    chars[index] = chars[swapIndex]
    chars[swapIndex] = temp
  }

  return chars.slice(0, length).join('')
}

function buildTree (groups = []) {
  const byId = new Map(groups.map(group => [group.id, group]))
  const children = new Map()

  for (const group of groups) {
    const parentId = group.parentId || ''
    if (!children.has(parentId)) {
      children.set(parentId, [])
    }
    children.get(parentId).push(group)
  }

  for (const rows of children.values()) {
    rows.sort((a, b) => Number(a.order || 0) - Number(b.order || 0))
  }

  const flat = []

  function walk (parentId, depth) {
    const rows = children.get(parentId) || []
    for (const row of rows) {
      flat.push({ ...row, depth })
      walk(row.id, depth + 1)
    }
  }

  walk('', 0)

  return {
    byId,
    rows: flat,
  }
}

function descendantsOf (groupId, groups = []) {
  const children = new Map()
  for (const item of groups) {
    const parent = item.parentId || ''
    if (!children.has(parent)) {
      children.set(parent, [])
    }
    children.get(parent).push(item.id)
  }

  const result = new Set([groupId])
  const queue = [groupId]

  while (queue.length > 0) {
    const current = queue.shift()
    const next = children.get(current) || []
    for (const child of next) {
      if (result.has(child)) {
        continue
      }
      result.add(child)
      queue.push(child)
    }
  }

  return result
}

function normalizeGroup (input = {}, index = 0) {
  return {
    id: asText(input.id, `group-${Date.now()}-${index}`),
    name: asText(input.name, 'Unnamed Group'),
    parentId: asText(input.parentId, ''),
    order: Number(input.order || index * 10),
  }
}

function normalizeEntry (input = {}, index = 0) {
  const now = new Date().toISOString()
  return {
    id: asText(input.id, `cred-${Date.now()}-${index}`),
    groupId: asText(input.groupId, ''),
    title: asText(input.title, 'Unnamed Credential'),
    username: String(input.username || ''),
    password: String(input.password || ''),
    notes: String(input.notes || ''),
    updatedAt: input.updatedAt || now,
    createdAt: input.createdAt || now,
    lastOpenedAt: input.lastOpenedAt || input.updatedAt || now,
    lastCopiedAt: String(input.lastCopiedAt || ''),
    copyCount: clamp(input.copyCount || 0, 0, 999),
    favorite: Boolean(input.favorite),
    rotationWindowDays: clamp(input.rotationWindowDays || 30, 14, 90),
    storageSlot: asText(input.storageSlot, `Shelf-${index + 1}`),
    twoFactorMode: asText(input.twoFactorMode, 'Authenticator'),
    securityTier: asText(input.securityTier, 'High Strength'),
  }
}

function slugify (text = '') {
  return String(text)
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\u4E00-\u9FA5]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

function nextOrder (groups, parentId) {
  const rows = groups.filter(item => (item.parentId || '') === (parentId || ''))
  const current = rows.reduce((max, item) => Math.max(max, Number(item.order || 0)), 0)
  return current + 10
}

let copyTimer = null
let genTimer = null
let upsertTimer = null
let deleteTimer = null
let favoriteTimer = null

export const useCipherGridStore = defineStore('cipher-grid-app', {
  state: () => ({
    ready: false,
    loading: false,
    error: '',
    masterHash: '',
    sessionMeta: {
      sessionTag: '',
      vaultLocation: '',
      lastSyncAt: '',
      offlineReplica: '',
    },
    sync: {
      status: 'idle',
      lastSyncAt: '',
      message: '',
    },
    security: {
      unlocked: false,
      failedAttempts: 0,
      lockUntil: '',
      lastUnlockAt: '',
    },
    revealState: {
      entryId: '',
      visibleUntil: '',
    },
    groups: [],
    entries: [],
    selectedGroupId: '',
    selectedEntryId: '',
    searchQuery: '',
    sortMode: 'updated-desc',
    activityLog: [],
    restorePoints: [],
    lastActionText: '',
    generator: {
      length: 18,
      includeUpper: true,
      includeLower: true,
      includeNumbers: true,
      includeSymbols: false,
      preview: '',
      refreshTick: 0,
    },
    generatedCount: 0,
    copiedCount: 0,
    groupCreatedCount: 0,
    groupUpdatedCount: 0,
    groupDeletedCount: 0,
    entryCreatedCount: 0,
    entryUpdatedCount: 0,
    entryDeletedCount: 0,
    masterCodeUpdatedCount: 0,
    manualSnapshotCount: 0,
    syncRunCount: 0,
    rootViewCount: 0,
    entryViewCount: 0,
  }),
  getters: {
    lockRemainingSec (state) {
      const ts = new Date(state.security.lockUntil || '').getTime()
      if (!Number.isFinite(ts)) {
        return 0
      }
      return Math.max(0, Math.ceil((ts - Date.now()) / 1000))
    },
    canUnlock () {
      return this.lockRemainingSec <= 0
    },
    tree () {
      return buildTree(this.groups)
    },
    visibleGroups () {
      return this.tree.rows
    },
    rootGroups (state) {
      return state.groups
        .filter(group => !group.parentId)
        .toSorted((a, b) => Number(a.order || 0) - Number(b.order || 0))
    },
    selectedGroup (state) {
      return state.groups.find(group => group.id === state.selectedGroupId) || null
    },
    activeEntry (state) {
      return state.entries.find(entry => entry.id === state.selectedEntryId) || null
    },
    totalEntryCount (state) {
      return state.entries.length
    },
    securityInsights (state) {
      const passwordMap = new Map()
      for (const entry of state.entries) {
        const password = String(entry.password || '')
        if (!password) {
          continue
        }
        if (!passwordMap.has(password)) {
          passwordMap.set(password, [])
        }
        passwordMap.get(password).push(entry.id)
      }

      const duplicateIds = new Set()
      for (const ids of passwordMap.values()) {
        if (ids.length > 1) {
          for (const id of ids) {
            duplicateIds.add(id)
          }
        }
      }

      const byEntryId = {}
      let weakCount = 0
      let staleCount = 0
      let duplicateCount = 0
      let dueSoonCount = 0

      for (const entry of state.entries) {
        const meta = passwordMeta(entry.password)
        const ageDays = elapsedDays(entry.updatedAt)
        const dueInDays = Math.max(0, Number(entry.rotationWindowDays || 30) - ageDays)
        const weak = meta.score <= 6
        const stale = ageDays >= 30
        const duplicate = duplicateIds.has(entry.id)
        const dueSoon = dueInDays <= 7
        if (weak) {
          weakCount += 1
        }
        if (stale) {
          staleCount += 1
        }
        if (duplicate) {
          duplicateCount += 1
        }
        if (dueSoon) {
          dueSoonCount += 1
        }

        byEntryId[entry.id] = {
          weak,
          stale,
          duplicate,
          dueSoon,
          score: meta.score,
          ageDays,
          dueInDays,
          riskLevel: duplicate || stale ? 'high' : (weak || dueSoon ? 'medium' : 'low'),
          badges: [
            duplicate ? 'Reused' : '',
            stale ? 'Not Rotated' : '',
            weak ? 'Weak Password' : '',
            dueSoon ? 'Expiring Soon' : '',
          ].filter(Boolean),
        }
      }

      return {
        byEntryId,
        weakCount,
        staleCount,
        duplicateCount,
        dueSoonCount,
        totalRiskCount: weakCount + staleCount + duplicateCount,
      }
    },
    scopedEntries (state) {
      if (!state.selectedGroupId) {
        return [...state.entries]
      }
      const scope = descendantsOf(state.selectedGroupId, state.groups)
      return state.entries.filter(entry => scope.has(entry.groupId))
    },
    activeEntries () {
      const query = this.searchQuery.trim().toLowerCase()
      let rows = this.scopedEntries

      if (query) {
        rows = rows.filter(item => {
          return [item.title, item.username, item.notes]
            .join(' ')
            .toLowerCase()
            .includes(query)
        })
      }

      if (this.sortMode === 'title-asc') {
        return rows.toSorted((a, b) => a.title.localeCompare(b.title, 'en-US'))
      }
      if (this.sortMode === 'title-desc') {
        return rows.toSorted((a, b) => b.title.localeCompare(a.title, 'en-US'))
      }
      if (this.sortMode === 'updated-asc') {
        return rows.toSorted((a, b) => new Date(a.updatedAt).getTime() - new Date(b.updatedAt).getTime())
      }
      return rows.toSorted((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
    },
    decoratedEntries () {
      return this.entries.map(entry => ({
        ...entry,
        risk: this.securityInsights.byEntryId[entry.id] || {
          weak: false,
          stale: false,
          duplicate: false,
          dueSoon: false,
          score: 0,
          ageDays: 0,
          dueInDays: 0,
          riskLevel: 'low',
          badges: [],
        },
      }))
    },
    activeEntriesDecorated () {
      const map = new Map(this.decoratedEntries.map(entry => [entry.id, entry]))
      return this.activeEntries.map(entry => map.get(entry.id) || entry)
    },
    recentEntries () {
      return [...this.decoratedEntries]
        .toSorted((a, b) => {
          const aTs = Math.max(toTs(a.lastOpenedAt), toTs(a.lastCopiedAt), toTs(a.updatedAt))
          const bTs = Math.max(toTs(b.lastOpenedAt), toTs(b.lastCopiedAt), toTs(b.updatedAt))
          return bTs - aTs
        })
        .slice(0, 6)
    },
    highRiskEntries () {
      return [...this.decoratedEntries]
        .filter(entry => entry.risk.riskLevel !== 'low')
        .toSorted((a, b) => {
          const riskWeight = item => (item.risk.duplicate ? 4 : 0) + (item.risk.stale ? 3 : 0) + (item.risk.weak ? 2 : 0) + (item.risk.dueSoon ? 1 : 0)
          return riskWeight(b) - riskWeight(a) || toTs(b.updatedAt) - toTs(a.updatedAt)
        })
        .slice(0, 6)
    },
    favoriteEntries () {
      return this.decoratedEntries.filter(entry => entry.favorite).slice(0, 4)
    },
    recentActivities (state) {
      return [...state.activityLog].slice(0, 10)
    },
    recentRestorePoints (state) {
      return [...state.restorePoints].slice(0, 6)
    },
    vaultSections () {
      return this.visibleGroups.map(group => {
        const scope = descendantsOf(group.id, this.groups)
        const entries = this.decoratedEntries.filter(entry => scope.has(entry.groupId))
        const riskCount = entries.filter(entry => entry.risk.riskLevel !== 'low').length
        return {
          ...group,
          entryCount: entries.length,
          riskCount,
        }
      })
    },
    selectedGroupInsights () {
      const group = this.selectedGroup
      const rows = this.activeEntriesDecorated
      return {
        groupName: group?.name || 'Root',
        entryCount: rows.length,
        riskCount: rows.filter(entry => entry.risk.riskLevel !== 'low').length,
        lastChangedAt: rows[0]?.updatedAt || '',
      }
    },
    canRollback (state) {
      return state.restorePoints.length > 0
    },
    isEntryTemporarilyVisible (state) {
      return (entryId = '') => {
        return state.revealState.entryId === entryId && toTs(state.revealState.visibleUntil) > Date.now()
      }
    },
    groupEntryCount (state) {
      return (groupId, includeChildren = true) => {
        if (!groupId) {
          return 0
        }
        const scope = includeChildren ? descendantsOf(groupId, state.groups) : new Set([groupId])
        return state.entries.filter(entry => scope.has(entry.groupId)).length
      }
    },
    deletableGroups (state) {
      return state.groups.filter(group => group.id !== state.selectedGroupId)
    },
  },
  actions: {
    async bootstrap () {
      if (this.ready || this.loading) {
        return
      }

      this.loading = true
      this.error = ''

      try {
        const data = await fetchCipherGridState()

        this.masterHash = asText(data.masterHash)
        this.sessionMeta = {
          sessionTag: asText(data.sessionMeta?.sessionTag, 'Default Vault'),
          vaultLocation: asText(data.sessionMeta?.vaultLocation, 'Secure Folder'),
          lastSyncAt: asText(data.sessionMeta?.lastSyncAt, ''),
          offlineReplica: asText(data.sessionMeta?.offlineReplica, ''),
        }
        this.sync = {
          status: asText(data.sync?.status, 'idle'),
          lastSyncAt: asText(data.sync?.lastSyncAt || data.sessionMeta?.lastSyncAt, ''),
          message: asText(data.sync?.message, 'Waiting for manual sync'),
        }
        this.security.failedAttempts = clamp(data.security?.failedAttempts || 0, 0, 9)
        this.security.lockUntil = asText(data.security?.lockUntil, '')
        this.security.unlocked = false
        this.security.lastUnlockAt = ''
        this.revealState = {
          entryId: '',
          visibleUntil: '',
        }

        this.groups = Array.isArray(data.groups)
          ? data.groups.map((item, index) => normalizeGroup(item, index))
          : []
        this.entries = Array.isArray(data.entries)
          ? data.entries.map((item, index) => normalizeEntry(item, index))
          : []

        const selectedGroupExists = this.groups.some(group => group.id === data.selectedGroupId)
        this.selectedGroupId = selectedGroupExists
          ? data.selectedGroupId
          : this.rootGroups[0]?.id || this.groups[0]?.id || ''
        this.selectedEntryId = this.entries.some(entry => entry.id === data.selectedEntryId)
          ? data.selectedEntryId
          : ''

        this.searchQuery = asText(data.searchQuery, '')
        this.sortMode = new Set(['updated-desc', 'updated-asc', 'title-asc', 'title-desc']).has(data.sortMode)
          ? data.sortMode
          : 'updated-desc'

        this.generator.length = clamp(data.generator?.length ?? 18, 8, 64)
        this.generator.includeUpper = Boolean(data.generator?.includeUpper ?? true)
        this.generator.includeLower = Boolean(data.generator?.includeLower ?? true)
        this.generator.includeNumbers = Boolean(data.generator?.includeNumbers ?? true)
        this.generator.includeSymbols = Boolean(data.generator?.includeSymbols ?? false)
        this.generator.preview = asText(data.generator?.preview, '')
        this.generator.refreshTick = clamp(data.generator?.refreshTick || 0, 0, 999_999)

        if (!this.generator.includeUpper && !this.generator.includeLower && !this.generator.includeNumbers && !this.generator.includeSymbols) {
          this.generator.includeLower = true
        }

        if (!this.generator.preview) {
          this.generator.preview = generatePassword(this.generator)
        }

        this.activityLog = Array.isArray(data.activityLog)
          ? data.activityLog
              .map(item => createActivity(item.type, item.title, item.detail, {
                id: item.id,
                createdAt: item.createdAt || nowIso(),
                entryId: item.entryId || '',
                groupId: item.groupId || '',
                kind: item.kind || '',
              }))
              .slice(0, ACTIVITY_LOG_LIMIT)
          : []
        this.restorePoints = Array.isArray(data.restorePoints)
          ? data.restorePoints
              .map(point => ({
                id: asText(point.id, `restore-${Date.now()}`),
                reason: asText(point.reason, 'Unnamed Workspace Node'),
                source: asText(point.source, 'system'),
                kind: asText(point.kind, 'auto'),
                createdAt: point.createdAt || nowIso(),
                summary: buildSnapshotSummary(point.snapshot || {}),
                snapshot: clone(point.snapshot || {}),
              }))
              .slice(0, RESTORE_POINT_LIMIT)
          : []
        this.lastActionText = asText(data.lastActionText, this.activityLog[0]?.title || 'Vault is ready.')

        this.generatedCount = clamp(data.generatedCount || 0, 0, 99_999)
        this.copiedCount = clamp(data.copiedCount || 0, 0, 99_999)
        this.groupCreatedCount = clamp(data.groupCreatedCount || 0, 0, 99_999)
        this.groupUpdatedCount = clamp(data.groupUpdatedCount || 0, 0, 99_999)
        this.groupDeletedCount = clamp(data.groupDeletedCount || 0, 0, 99_999)
        this.entryCreatedCount = clamp(data.entryCreatedCount || 0, 0, 99_999)
        this.entryUpdatedCount = clamp(data.entryUpdatedCount || 0, 0, 99_999)
        this.entryDeletedCount = clamp(data.entryDeletedCount || 0, 0, 99_999)
        this.masterCodeUpdatedCount = clamp(data.masterCodeUpdatedCount || 0, 0, 99_999)
        this.manualSnapshotCount = clamp(data.manualSnapshotCount || 0, 0, 99_999)
        this.syncRunCount = clamp(data.syncRunCount || 0, 0, 99_999)
        this.rootViewCount = clamp(data.rootViewCount || 0, 0, 99_999)
        this.entryViewCount = clamp(data.entryViewCount || 0, 0, 99_999)

        if (this.activityLog.length === 0) {
          this.appendActivity('system', 'Vault is ready', `Session ${this.sessionMeta.sessionTag || 'Vault'} loaded.`, {
            kind: 'bootstrap',
          })
        }

        this.ready = true
      } catch {
        this.error = 'CipherGrid data loading failed.'
      } finally {
        this.loading = false
      }
    },
    async persist () {
      try {
        await persistCipherGridState({
          masterHash: this.masterHash,
          sessionMeta: this.sessionMeta,
          sync: this.sync,
          security: {
            failedAttempts: this.security.failedAttempts,
            lockUntil: this.security.lockUntil,
          },
          groups: this.groups,
          entries: this.entries,
          selectedGroupId: this.selectedGroupId,
          selectedEntryId: this.selectedEntryId,
          searchQuery: this.searchQuery,
          sortMode: this.sortMode,
          generator: {
            length: this.generator.length,
            includeUpper: this.generator.includeUpper,
            includeLower: this.generator.includeLower,
            includeNumbers: this.generator.includeNumbers,
            includeSymbols: this.generator.includeSymbols,
            preview: this.generator.preview,
            refreshTick: this.generator.refreshTick,
          },
          activityLog: this.activityLog,
          restorePoints: this.restorePoints,
          lastActionText: this.lastActionText,
          generatedCount: this.generatedCount,
          copiedCount: this.copiedCount,
          groupCreatedCount: this.groupCreatedCount,
          groupUpdatedCount: this.groupUpdatedCount,
          groupDeletedCount: this.groupDeletedCount,
          entryCreatedCount: this.entryCreatedCount,
          entryUpdatedCount: this.entryUpdatedCount,
          entryDeletedCount: this.entryDeletedCount,
          masterCodeUpdatedCount: this.masterCodeUpdatedCount,
          manualSnapshotCount: this.manualSnapshotCount,
          syncRunCount: this.syncRunCount,
          rootViewCount: this.rootViewCount,
          entryViewCount: this.entryViewCount,
        })
      } catch {
        this.error = 'Save failed, please check network and try again'
        setTimeout(() => {
          this.error = ''
        }, 4000)
      }
    },
    appendActivity (type = 'info', title = '', detail = '', extra = {}) {
      const item = createActivity(type, title, detail, extra)
      this.activityLog = [item, ...this.activityLog].slice(0, ACTIVITY_LOG_LIMIT)
      return item
    },
    setLastAction (text = '') {
      this.lastActionText = asText(text, this.lastActionText || 'Current vault status updated.')
      return this.lastActionText
    },
    captureStateSnapshot (reason = 'State Snapshot', extra = {}) {
      return {
        reason,
        capturedAt: nowIso(),
        masterHash: this.masterHash,
        sessionMeta: clone(this.sessionMeta),
        sync: clone(this.sync),
        selectedGroupId: this.selectedGroupId,
        selectedEntryId: this.selectedEntryId,
        searchQuery: this.searchQuery,
        sortMode: this.sortMode,
        groups: clone(this.groups),
        entries: clone(this.entries),
        generator: {
          length: this.generator.length,
          includeUpper: this.generator.includeUpper,
          includeLower: this.generator.includeLower,
          includeNumbers: this.generator.includeNumbers,
          includeSymbols: this.generator.includeSymbols,
          preview: this.generator.preview,
          refreshTick: this.generator.refreshTick,
        },
        counters: {
          copiedCount: this.copiedCount,
          generatedCount: this.generatedCount,
          groupCreatedCount: this.groupCreatedCount,
          groupUpdatedCount: this.groupUpdatedCount,
          groupDeletedCount: this.groupDeletedCount,
          entryCreatedCount: this.entryCreatedCount,
          entryUpdatedCount: this.entryUpdatedCount,
          entryDeletedCount: this.entryDeletedCount,
          masterCodeUpdatedCount: this.masterCodeUpdatedCount,
          manualSnapshotCount: this.manualSnapshotCount,
          syncRunCount: this.syncRunCount,
        },
        ...clone(extra),
      }
    },
    hydrateFromSnapshot (snapshot = {}) {
      this.masterHash = asText(snapshot.masterHash, this.masterHash)
      this.sessionMeta = {
        sessionTag: asText(snapshot.sessionMeta?.sessionTag, this.sessionMeta.sessionTag),
        vaultLocation: asText(snapshot.sessionMeta?.vaultLocation, this.sessionMeta.vaultLocation),
        lastSyncAt: asText(snapshot.sessionMeta?.lastSyncAt, this.sessionMeta.lastSyncAt),
        offlineReplica: asText(snapshot.sessionMeta?.offlineReplica, this.sessionMeta.offlineReplica),
      }
      this.sync = {
        status: asText(snapshot.sync?.status, this.sync.status),
        lastSyncAt: asText(snapshot.sync?.lastSyncAt, this.sync.lastSyncAt),
        message: asText(snapshot.sync?.message, this.sync.message),
      }
      this.groups = Array.isArray(snapshot.groups)
        ? snapshot.groups.map((item, index) => normalizeGroup(item, index))
        : []
      this.entries = Array.isArray(snapshot.entries)
        ? snapshot.entries.map((item, index) => normalizeEntry(item, index))
        : []
      this.selectedGroupId = this.groups.some(group => group.id === snapshot.selectedGroupId)
        ? snapshot.selectedGroupId
        : this.groups[0]?.id || ''
      this.selectedEntryId = this.entries.some(entry => entry.id === snapshot.selectedEntryId)
        ? snapshot.selectedEntryId
        : ''
      this.searchQuery = asText(snapshot.searchQuery, '')
      this.sortMode = new Set(['updated-desc', 'updated-asc', 'title-asc', 'title-desc']).has(snapshot.sortMode)
        ? snapshot.sortMode
        : 'updated-desc'
      this.generator.length = clamp(snapshot.generator?.length ?? this.generator.length, 8, 64)
      this.generator.includeUpper = Boolean(snapshot.generator?.includeUpper ?? true)
      this.generator.includeLower = Boolean(snapshot.generator?.includeLower ?? true)
      this.generator.includeNumbers = Boolean(snapshot.generator?.includeNumbers ?? true)
      this.generator.includeSymbols = Boolean(snapshot.generator?.includeSymbols ?? false)
      this.generator.preview = asText(snapshot.generator?.preview, this.generator.preview || generatePassword(this.generator))
      this.generator.refreshTick = clamp(snapshot.generator?.refreshTick || 0, 0, 999_999)
      this.copiedCount = clamp(snapshot.counters?.copiedCount || 0, 0, 99_999)
      this.generatedCount = clamp(snapshot.counters?.generatedCount || 0, 0, 99_999)
      this.groupCreatedCount = clamp(snapshot.counters?.groupCreatedCount || 0, 0, 99_999)
      this.groupUpdatedCount = clamp(snapshot.counters?.groupUpdatedCount || 0, 0, 99_999)
      this.groupDeletedCount = clamp(snapshot.counters?.groupDeletedCount || 0, 0, 99_999)
      this.entryCreatedCount = clamp(snapshot.counters?.entryCreatedCount || 0, 0, 99_999)
      this.entryUpdatedCount = clamp(snapshot.counters?.entryUpdatedCount || 0, 0, 99_999)
      this.entryDeletedCount = clamp(snapshot.counters?.entryDeletedCount || 0, 0, 99_999)
      this.masterCodeUpdatedCount = clamp(snapshot.counters?.masterCodeUpdatedCount || 0, 0, 99_999)
      this.manualSnapshotCount = clamp(snapshot.counters?.manualSnapshotCount || 0, 0, 99_999)
      this.syncRunCount = clamp(snapshot.counters?.syncRunCount || 0, 0, 99_999)
      this.revealState = {
        entryId: '',
        visibleUntil: '',
      }
      return true
    },
    pushRestorePoint (reason = 'Auto Snapshot', extra = {}) {
      const snapshot = this.captureStateSnapshot(reason, extra.snapshotExtra || {})
      const point = {
        id: `restore-${Date.now()}-${randomInt(0, 0xFF_FF_FF, sessionRng).toString(16).slice(2, 8)}`,
        reason: asText(reason, 'Auto Snapshot'),
        source: asText(extra.source, 'system'),
        kind: asText(extra.kind, 'auto'),
        createdAt: nowIso(),
        summary: buildSnapshotSummary(snapshot),
        snapshot,
      }
      this.restorePoints = [point, ...this.restorePoints].slice(0, RESTORE_POINT_LIMIT)
      return point
    },
    async captureWorkspaceSnapshot (reason = 'Manual work node record', detail = '') {
      const point = this.pushRestorePoint(reason, {
        source: 'workspace',
        kind: 'manual',
      })
      this.manualSnapshotCount += 1
      this.setLastAction(`Work node recorded: ${point.summary.focusTitle}.`)
      this.appendActivity('snapshot', reason, detail || `Current state of ${point.summary.focusTitle} recorded.`, {
        kind: 'manual',
      })
      eventBus.emit('apps:cipher-grid:capture_snapshot', {
        reason,
        count: this.manualSnapshotCount,
        restorePointId: point.id,
      })
      await this.persist()
      return point
    },
    async restoreFromPoint (pointId = '', source = 'manual_restore') {
      const point = this.restorePoints.find(item => item.id === pointId)
      if (!point?.snapshot) {
        return false
      }
      this.hydrateFromSnapshot(point.snapshot)
      this.restorePoints = this.restorePoints.filter(item => item.id !== pointId)
      this.setLastAction(`Switched to recorded state of ${point.summary.focusTitle}.`)
      this.appendActivity('restore', 'Switch Work Node', `Switched from ${point.reason} to ${point.summary.focusTitle}.`, {
        kind: source,
      })
      eventBus.emit('apps:cipher-grid:restore_snapshot', {
        restorePointId: pointId,
        source,
      })
      await this.persist()
      return true
    },
    async rollbackLastAction (source = 'manual_rollback') {
      const point = this.restorePoints[0]
      if (!point) {
        return false
      }
      const ok = await this.restoreFromPoint(point.id, source)
      if (ok) {
        eventBus.emit('apps:cipher-grid:rollback_last_action', {
          restorePointId: point.id,
          source,
        })
      }
      return ok
    },
    markRootViewed () {
      this.rootViewCount += 1
      eventBus.emit('apps:cipher-grid:view_root', {
        count: this.rootViewCount,
      })
    },
    markEntryViewed () {
      this.entryViewCount += 1
      if (this.activeEntry) {
        this.activeEntry.lastOpenedAt = nowIso()
      }
      eventBus.emit('apps:cipher-grid:view_entry', {
        count: this.entryViewCount,
        entryId: this.selectedEntryId,
      })
      this.persist()
    },
    async unlockVault (passcode = '') {
      if (this.lockRemainingSec > 0) {
        eventBus.emit('apps:cipher-grid:unlock_blocked', {
          remainingSec: this.lockRemainingSec,
        })
        return {
          ok: false,
          reason: 'locked',
        }
      }

      const expected = this.masterHash
      const provided = hashCipherGridPin(passcode)

      if (!expected || provided !== expected) {
        this.security.failedAttempts = clamp(this.security.failedAttempts + 1, 0, 9)

        eventBus.emit('apps:cipher-grid:unlock_failed', {
          failedAttempts: this.security.failedAttempts,
        })

        if (this.security.failedAttempts >= 3) {
          const lockUntil = new Date(Date.now() + LOCKOUT_SECONDS * 1000).toISOString()
          this.security.lockUntil = lockUntil
          this.security.failedAttempts = 0

          eventBus.emit('apps:cipher-grid:lockout_started', {
            seconds: LOCKOUT_SECONDS,
            lockUntil,
          })
        }

        await this.persist()

        return {
          ok: false,
          reason: 'invalid',
        }
      }

      this.security.unlocked = true
      this.security.failedAttempts = 0
      this.security.lockUntil = ''
      this.security.lastUnlockAt = new Date().toISOString()
      this.sync.message = this.sync.lastSyncAt
        ? `Last synced at ${new Date(this.sync.lastSyncAt).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false })}`
        : 'Manual sync not yet performed this round'
      this.setLastAction(`Vault ${this.sessionMeta.sessionTag || ''} unlocked.`)
      this.appendActivity('unlock', 'Vault Unlocked', `Entered ${this.sessionMeta.vaultLocation || 'Vault Directory'}.`, {
        kind: 'security',
      })

      eventBus.emit('apps:cipher-grid:unlock_success', {
        at: this.security.lastUnlockAt,
      })

      await this.persist()

      return {
        ok: true,
      }
    },
    async lockVault () {
      this.security.unlocked = false
      this.revealState = {
        entryId: '',
        visibleUntil: '',
      }
      this.setLastAction('Vault locked.')
      this.appendActivity('lock', 'Vault Locked', 'Returned to locked state.', {
        kind: 'security',
      })
      eventBus.emit('apps:cipher-grid:lock_vault', {
        at: new Date().toISOString(),
      })
      await this.persist()
    },
    async updateMasterCode (currentCode = '', nextCode = '') {
      const currentHash = hashCipherGridPin(currentCode)
      if (currentHash !== this.masterHash) {
        return { ok: false, reason: 'invalid_current' }
      }

      if (String(nextCode || '').trim().length < 4) {
        return { ok: false, reason: 'too_short' }
      }

      this.pushRestorePoint('Before updating master password', {
        source: 'security',
        kind: 'auto',
      })
      this.masterHash = hashCipherGridPin(nextCode)
      this.masterCodeUpdatedCount += 1
      this.setLastAction('Master password updated.')
      this.appendActivity('security', 'Master Password Updated', 'Master password digest updated.', {
        kind: 'security',
      })
      eventBus.emit('apps:cipher-grid:update_master_code', {
        count: this.masterCodeUpdatedCount,
      })
      await this.persist()
      return { ok: true }
    },
    setSearchQuery (value = '') {
      this.searchQuery = String(value || '')
      eventBus.emit('apps:cipher-grid:search_entries', {
        queryLength: this.searchQuery.trim().length,
      })
    },
    setSortMode (mode = 'updated-desc') {
      const allowed = new Set(['updated-desc', 'updated-asc', 'title-asc', 'title-desc'])
      this.sortMode = allowed.has(mode) ? mode : 'updated-desc'
      eventBus.emit('apps:cipher-grid:sort_entries', {
        sortMode: this.sortMode,
      })
    },
    setSelectedGroup (groupId = '') {
      const exists = this.groups.some(group => group.id === groupId)
      if (!exists) {
        return false
      }

      this.selectedGroupId = groupId
      eventBus.emit('apps:cipher-grid:open_group', {
        groupId,
      })
      this.persist()
      return true
    },
    createGroup (payload = {}) {
      const name = asText(payload.name)
      if (!name) {
        return null
      }

      const parentId = this.groups.some(group => group.id === payload.parentId)
        ? payload.parentId
        : ''
      const baseId = slugify(name) || 'group'
      let id = baseId
      let suffix = 1
      while (this.groups.some(group => group.id === id)) {
        id = `${baseId}-${suffix}`
        suffix += 1
      }

      const created = {
        id,
        name,
        parentId,
        order: nextOrder(this.groups, parentId),
      }

      this.pushRestorePoint(`Before creating group ${name}`, {
        source: 'group',
        kind: 'auto',
      })
      this.groups.push(created)
      this.selectedGroupId = created.id
      this.groupCreatedCount += 1
      this.setLastAction(`Group created: ${created.name}.`)
      this.appendActivity('group', 'Create Group', `Created group ${created.name}, parent: ${parentId || 'Root'}.`, {
        groupId: created.id,
      })

      eventBus.emit('apps:cipher-grid:create_group', {
        groupId: created.id,
        parentId,
      })

      this.persist()
      return created
    },
    renameGroup (groupId = '', nextName = '') {
      const group = this.groups.find(item => item.id === groupId)
      if (!group) {
        return false
      }
      const name = asText(nextName)
      if (!name) {
        return false
      }
      this.pushRestorePoint(`Before renaming group ${group.name}`, {
        source: 'group',
        kind: 'auto',
      })
      group.name = name
      this.groupUpdatedCount += 1
      this.setLastAction(`Group renamed to ${name}.`)
      this.appendActivity('group', 'Rename Group', `Updated group name to ${name}.`, {
        groupId,
      })

      eventBus.emit('apps:cipher-grid:update_group', {
        groupId,
      })

      this.persist()
      return true
    },
    deleteGroup (groupId = '', targetGroupId = '') {
      const group = this.groups.find(item => item.id === groupId)
      if (!group) {
        return false
      }

      const fallback = this.rootGroups.find(item => item.id !== groupId)?.id || ''
      const nextTarget = this.groups.some(item => item.id === targetGroupId && item.id !== groupId)
        ? targetGroupId
        : fallback

      this.pushRestorePoint(`Before deleting group ${group.name}`, {
        source: 'group',
        kind: 'auto',
      })
      const childGroups = this.groups.filter(item => item.parentId === groupId)
      for (const child of childGroups) {
        child.parentId = group.parentId || ''
        child.order = nextOrder(this.groups, child.parentId)
      }

      for (const entry of this.entries) {
        if (entry.groupId === groupId) {
          entry.groupId = nextTarget || ''
          entry.updatedAt = new Date().toISOString()
        }
      }

      this.groups = this.groups.filter(item => item.id !== groupId)

      if (this.selectedGroupId === groupId) {
        this.selectedGroupId = nextTarget || this.rootGroups[0]?.id || this.groups[0]?.id || ''
      }

      this.groupDeletedCount += 1
      this.setLastAction(`Group deleted: ${group.name}.`)
      this.appendActivity('group', 'Delete Group', `Deleted group ${group.name}, credentials moved to ${nextTarget || 'Root'}.`, {
        groupId,
      })
      eventBus.emit('apps:cipher-grid:delete_group', {
        groupId,
        targetGroupId: nextTarget,
      })

      this.persist()
      return true
    },
    openEntry (entryId = '') {
      const entry = this.entries.find(item => item.id === entryId)
      if (!entry) {
        return null
      }

      this.selectedEntryId = entry.id
      this.selectedGroupId = entry.groupId || this.selectedGroupId
      entry.lastOpenedAt = nowIso()
      this.setLastAction(`Opened credential: ${entry.title}.`)
      this.appendActivity('entry', 'Open Credential', `Viewing vault record for ${entry.title}.`, {
        entryId: entry.id,
        groupId: entry.groupId,
      })

      eventBus.emit('apps:cipher-grid:open_entry', {
        entryId: entry.id,
        groupId: entry.groupId,
      })
      this.persist()
      return entry
    },
    setGeneratorOption (key, value) {
      switch (key) {
        case 'length': {
          this.generator.length = clamp(value, 8, 64)

          break
        }
        case 'includeUpper': {
          this.generator.includeUpper = Boolean(value)

          break
        }
        case 'includeLower': {
          this.generator.includeLower = Boolean(value)

          break
        }
        case 'includeNumbers': {
          this.generator.includeNumbers = Boolean(value)

          break
        }
        case 'includeSymbols': {
          this.generator.includeSymbols = Boolean(value)

          break
        }
      // No default
      }

      if (!this.generator.includeUpper && !this.generator.includeLower && !this.generator.includeNumbers && !this.generator.includeSymbols) {
        this.generator.includeLower = true
      }

      eventBus.emit('apps:cipher-grid:set_generator_option', {
        key,
        value,
      })

      return this.refreshGeneratedPreview('option')
    },
    refreshGeneratedPreview (source = 'manual') {
      const preview = generatePassword(this.generator)
      this.generator.preview = preview
      this.generator.refreshTick += 1
      this.generatedCount += 1
      this.setLastAction(`Generated ${this.generator.length}-character candidate password.`)

      eventBus.emit('apps:cipher-grid:generate_preview', {
        source,
        length: this.generator.length,
        includeUpper: this.generator.includeUpper,
        includeLower: this.generator.includeLower,
        includeNumbers: this.generator.includeNumbers,
        includeSymbols: this.generator.includeSymbols,
      })

      return preview
    },
    applyGeneratedToDraft (password = '') {
      const safe = String(password || this.generator.preview || '')
      eventBus.emit('apps:cipher-grid:apply_generated_password', {
        entryId: 'draft',
        length: safe.length,
      })
      return safe
    },
    applyGeneratedPassword (entryId = '', password = '') {
      if (genTimer) {
        return null
      }
      genTimer = setTimeout(() => {
        genTimer = null
      }, 800)
      const target = this.entries.find(item => item.id === entryId)
      if (!target) {
        return null
      }

      this.pushRestorePoint(`Before generating password for ${target.title}`, {
        source: 'generator',
        kind: 'auto',
      })
      const safePassword = String(password || this.generator.preview || '')
      target.password = safePassword
      target.updatedAt = new Date().toISOString()
      target.securityTier = passwordMeta(safePassword).score >= 8 ? 'High Strength' : 'Needs Rotation'
      this.setLastAction(`Applied new password for ${target.title}.`)
      this.appendActivity('password', 'Apply Generated Password', `Wrote ${safePassword.length}-character new password for ${target.title}.`, {
        entryId,
      })

      eventBus.emit('apps:cipher-grid:apply_generated_password', {
        entryId,
        length: safePassword.length,
      })

      this.persist()
      return { ...target }
    },
    upsertEntry (payload = {}) {
      if (upsertTimer) {
        return null
      }
      upsertTimer = setTimeout(() => {
        upsertTimer = null
      }, 800)
      const now = new Date().toISOString()
      const title = asText(payload.title, 'Unnamed Credential')
      const groupId = this.groups.some(group => group.id === payload.groupId)
        ? payload.groupId
        : this.selectedGroupId || this.groups[0]?.id || ''

      if (!groupId) {
        return null
      }

      const data = {
        title,
        groupId,
        username: String(payload.username || ''),
        password: String(payload.password || ''),
        notes: String(payload.notes || ''),
      }

      if (payload.id) {
        const current = this.entries.find(item => item.id === payload.id)
        if (!current) {
          return null
        }

        this.pushRestorePoint(`Before updating credential ${current.title}`, {
          source: 'entry',
          kind: 'auto',
        })
        current.title = data.title
        current.groupId = data.groupId
        current.username = data.username
        current.password = data.password
        current.notes = data.notes
        current.updatedAt = now
        current.lastOpenedAt = now
        current.storageSlot = asText(payload.storageSlot, current.storageSlot)
        current.twoFactorMode = asText(payload.twoFactorMode, current.twoFactorMode)
        current.securityTier = asText(payload.securityTier, current.securityTier)
        current.rotationWindowDays = clamp(payload.rotationWindowDays || current.rotationWindowDays || 30, 14, 90)
        current.favorite = Boolean(payload.favorite ?? current.favorite)

        this.selectedEntryId = current.id
        this.selectedGroupId = current.groupId
        this.entryUpdatedCount += 1
        this.setLastAction(`Credential updated: ${current.title}.`)
        this.appendActivity('entry', 'Update Credential', `Updated account info for ${current.title}.`, {
          entryId: current.id,
          groupId: current.groupId,
        })

        eventBus.emit('apps:cipher-grid:update_entry', {
          entryId: current.id,
          groupId: current.groupId,
        })

        this.persist()
        return { ...current }
      }

      const id = `cred-${Date.now()}-${randomInt(0, 0xFF_FF_FF, sessionRng).toString(16).slice(2, 8)}`
      const created = {
        id,
        ...data,
        createdAt: now,
        updatedAt: now,
        lastOpenedAt: now,
        lastCopiedAt: '',
        copyCount: 0,
        favorite: Boolean(payload.favorite),
        rotationWindowDays: clamp(payload.rotationWindowDays || 30, 14, 90),
        storageSlot: asText(payload.storageSlot, `${this.sessionMeta.vaultLocation || 'Vault'} / N-${this.entries.length + 1}`),
        twoFactorMode: asText(payload.twoFactorMode, 'Authenticator'),
        securityTier: asText(payload.securityTier, 'High Strength'),
      }

      this.pushRestorePoint(`Before creating credential ${title}`, {
        source: 'entry',
        kind: 'auto',
      })
      this.entries.unshift(created)
      this.selectedEntryId = created.id
      this.selectedGroupId = created.groupId
      this.entryCreatedCount += 1
      this.setLastAction(`New credential added: ${created.title}.`)
      this.appendActivity('entry', 'New Credential', `Added ${created.title} to ${created.storageSlot}.`, {
        entryId: created.id,
        groupId: created.groupId,
      })

      eventBus.emit('apps:cipher-grid:create_entry', {
        entryId: created.id,
        groupId: created.groupId,
      })

      this.persist()
      return { ...created }
    },
    deleteEntry (entryId = '') {
      if (deleteTimer) {
        return false
      }
      deleteTimer = setTimeout(() => {
        deleteTimer = null
      }, 800)
      const index = this.entries.findIndex(item => item.id === entryId)
      if (index === -1) {
        return false
      }

      this.pushRestorePoint('Before deleting credential', {
        source: 'entry',
        kind: 'auto',
      })
      const [removed] = this.entries.splice(index, 1)

      if (this.selectedEntryId === entryId) {
        this.selectedEntryId = ''
      }

      this.entryDeletedCount += 1
      this.setLastAction(`Credential deleted: ${removed.title}.`)
      this.appendActivity('entry', 'Delete Credential', `${removed.title} has been deleted.`, {
        entryId,
        groupId: removed.groupId,
      })
      eventBus.emit('apps:cipher-grid:delete_entry', {
        entryId,
        groupId: removed.groupId,
        critical: true,
      })

      this.persist()
      return true
    },
    async copyField (entryId = '', field = 'password') {
      if (copyTimer) {
        return ''
      }
      copyTimer = setTimeout(() => {
        copyTimer = null
      }, 500)
      const entry = this.entries.find(item => item.id === entryId)
      if (!entry) {
        return ''
      }

      const value = String(entry[field] ?? '')
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(value).catch(() => {})
      }

      this.copiedCount += 1
      entry.copyCount = clamp((entry.copyCount || 0) + 1, 0, 999)
      entry.lastCopiedAt = nowIso()
      this.setLastAction(`Copied ${field === 'username' ? 'username' : 'password'} of ${entry.title}.`)
      this.appendActivity('copy', 'Copy Field', `Copied ${field === 'username' ? 'username' : 'password'} of ${entry.title}.`, {
        entryId,
        field,
      })
      eventBus.emit('apps:cipher-grid:copy_field', {
        entryId,
        field,
      })
      this.persist()
      return value
    },
    toggleFavorite (entryId = '') {
      if (favoriteTimer) {
        return false
      }
      favoriteTimer = setTimeout(() => {
        favoriteTimer = null
      }, 500)
      const entry = this.entries.find(item => item.id === entryId)
      if (!entry) {
        return false
      }
      entry.favorite = !entry.favorite
      entry.updatedAt = nowIso()
      this.setLastAction(entry.favorite ? `Favorited ${entry.title}.` : `Removed from favorites: ${entry.title}.`)
      this.appendActivity('favorite', entry.favorite ? 'Add to Favorites' : 'Remove from Favorites', `${entry.title} ${entry.favorite ? 'added to' : 'removed from'} quick access.`, {
        entryId,
      })
      eventBus.emit('apps:cipher-grid:toggle_favorite', {
        entryId,
        favorite: entry.favorite,
      })
      this.persist()
      return entry.favorite
    },
    async revealTemporarily (entryId = '', seconds = 12) {
      const entry = this.entries.find(item => item.id === entryId)
      if (!entry) {
        return false
      }
      this.revealState = {
        entryId,
        visibleUntil: new Date(Date.now() + clamp(seconds, 5, 45) * 1000).toISOString(),
      }
      entry.lastOpenedAt = nowIso()
      this.setLastAction(`Temporarily showing password for ${entry.title}.`)
      this.appendActivity('reveal', 'Temporarily Reveal Password', `Password for ${entry.title} will be visible for ${clamp(seconds, 5, 45)} seconds.`, {
        entryId,
      })
      eventBus.emit('apps:cipher-grid:reveal_password', {
        entryId,
        seconds: clamp(seconds, 5, 45),
      })
      await this.persist()
      return true
    },
    hideReveal () {
      this.revealState = {
        entryId: '',
        visibleUntil: '',
      }
    },
    async manualSync (reason = 'Manual Sync') {
      this.sync.status = 'syncing'
      this.sync.message = 'Verifying credential copies against session log...'
      eventBus.emit('apps:cipher-grid:manual_sync_start', {
        reason,
      })
      await this.persist()
      await new Promise(resolve => setTimeout(resolve, 140))
      const syncedAt = nowIso()
      this.sync.status = 'synced'
      this.sync.lastSyncAt = syncedAt
      this.sync.message = 'Credential copies verified.'
      this.sessionMeta.lastSyncAt = syncedAt
      this.syncRunCount += 1
      this.setLastAction(`Manual sync completed: ${new Date(syncedAt).toLocaleString('en-US')}`)
      this.appendActivity('sync', 'Credential Copies Verified', `Manual sync #${this.syncRunCount} completed.`, {
        kind: 'sync',
      })
      eventBus.emit('apps:cipher-grid:manual_sync_success', {
        syncedAt,
        count: this.syncRunCount,
      })
      await this.persist()
      return {
        ok: true,
        syncedAt,
      }
    },
    async clearActivityLog () {
      const cleared = this.activityLog.length
      this.activityLog = []
      this.appendActivity('system', 'Activity Log Cleared', `Cleared ${cleared} activity log entries.`, {
        kind: 'log',
      })
      this.setLastAction(`Cleared ${cleared} log entries.`)
      eventBus.emit('apps:cipher-grid:clear_activity_log', {
        cleared,
      })
      await this.persist()
      return cleared
    },
  },
})

eventBus.on('controller:collect', ({ app }) => {
  if (app !== 'cipher-grid') {
    return
  }
  const store = useCipherGridStore()
  eventBus.emit('task:collected', {
    app: 'cipher-grid',
    state: {
      unlocked: store.security.unlocked,
      sessionTag: store.sessionMeta.sessionTag,
      vaultLocation: store.sessionMeta.vaultLocation,
      totalEntries: store.totalEntryCount,
      totalGroups: store.groups.length,
      selectedGroupId: store.selectedGroupId,
      selectedEntryId: store.selectedEntryId,
      copiedCount: store.copiedCount,
      generatedCount: store.generatedCount,
      favoriteCount: store.favoriteEntries.length,
      highRiskCount: store.highRiskEntries.length,
      duplicateCount: store.securityInsights.duplicateCount,
      weakCount: store.securityInsights.weakCount,
      staleCount: store.securityInsights.staleCount,
      dueSoonCount: store.securityInsights.dueSoonCount,
      restorePointCount: store.restorePoints.length,
      activityCount: store.activityLog.length,
      manualSnapshotCount: store.manualSnapshotCount,
      syncRunCount: store.syncRunCount,
      syncStatus: store.sync.status,
      lastSyncAt: store.sync.lastSyncAt,
      searchQueryLength: store.searchQuery.trim().length,
      sortMode: store.sortMode,
      rootViewCount: store.rootViewCount,
      entryViewCount: store.entryViewCount,
      lastActionText: store.lastActionText,
    },
  })
})

eventBus.on('controller:collect', ({ app }) => {
  if (app !== 'cipher-grid') {
    return
  }

  const store = useCipherGridStore()

  eventBus.emit('task:collected', {
    app: 'cipher-grid',
    state: {
      groupCount: store.groups.length,
      entryCount: store.totalEntryCount,
      selectedGroupId: store.selectedGroupId,
      selectedEntryId: store.selectedEntryId,
      unlocked: store.security.unlocked,
      lockRemainingSec: store.lockRemainingSec,
      failedAttempts: store.security.failedAttempts,
      generatedCount: store.generatedCount,
      copiedCount: store.copiedCount,
      searchQueryLength: store.searchQuery.trim().length,
      sortMode: store.sortMode,
      groupCreatedCount: store.groupCreatedCount,
      groupUpdatedCount: store.groupUpdatedCount,
      groupDeletedCount: store.groupDeletedCount,
      entryCreatedCount: store.entryCreatedCount,
      entryUpdatedCount: store.entryUpdatedCount,
      entryDeletedCount: store.entryDeletedCount,
      masterCodeUpdatedCount: store.masterCodeUpdatedCount,
      generatorLength: store.generator.length,
      symbolsEnabled: store.generator.includeSymbols,
      rootViewCount: store.rootViewCount,
      entryViewCount: store.entryViewCount,
    },
  })
})
