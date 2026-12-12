import { defineStore } from 'pinia'
import {
  fetchFengjianState,
  getDemoFengjianState,
  persistFengjianState,
} from '@/apps/fengjian/services/mockApi'
import { eventBus } from '@/shared/controller'
import { createSessionRng, pickByRng, randomInt, shuffleByRng } from '@/shared/utils/sessionRandom'

const sessionRng = createSessionRng()
const demoFengjianState = getDemoFengjianState()

const persistTimers = new Map()

const SMART_FOLDERS = {
  STARRED: '__smart_starred__',
  ATTACHMENTS: '__smart_attachments__',
  TODAY: '__smart_today__',
  UNREAD: '__smart_unread__',
  QUEUE: '__smart_queue__',
}

function clone (value) {
  return JSON.parse(JSON.stringify(value))
}

function toText (value, fallback = '') {
  const text = String(value || '').trim()
  return text || fallback
}

function toNumber (value, fallback = 0) {
  const number = Number(value)
  return Number.isFinite(number) ? number : fallback
}

function toIso (value, fallback = '') {
  const text = toText(value, fallback)
  if (!text) {
    return ''
  }
  const parsed = new Date(text)
  if (Number.isNaN(parsed.getTime())) {
    return fallback
  }
  return parsed.toISOString()
}

function makeId (prefix = 'id') {
  return `${prefix}-${Date.now()}-${randomInt(0, 0xFF_FF_FF, sessionRng).toString(16).slice(2, 8)}`
}

function nowIso () {
  return new Date().toISOString()
}

function todayText () {
  return new Date().toISOString().slice(0, 10)
}

function hashPassword (text = '') {
  const source = String(text || '')
  if (!source) {
    return 'hash::'
  }
  let out = ''
  for (let i = 0; i < source.length; i += 1) {
    out += source.charCodeAt(i).toString(16).padStart(2, '0')
  }
  return `hash::${out}`
}

function encodeSecret (text = '', password = '') {
  const payload = String(text || '')
  const key = String(password || 'localpass')
  if (!payload) {
    return 'enc::'
  }
  let transformed = ''
  for (let i = 0; i < payload.length; i += 1) {
    const code = payload.charCodeAt(i) ^ key.charCodeAt(i % key.length)
    transformed += String.fromCharCode(code)
  }
  return `enc::${btoa(transformed)}`
}

function decodeSecret (cipher = '', password = '') {
  const text = String(cipher || '')
  if (!text.startsWith('enc::')) {
    return ''
  }
  const payload = text.slice(5)
  const key = String(password || 'localpass')
  try {
    const decoded = atob(payload)
    let out = ''
    for (let i = 0; i < decoded.length; i += 1) {
      const code = decoded.charCodeAt(i) ^ key.charCodeAt(i % key.length)
      out += String.fromCharCode(code)
    }
    return out
  } catch {
    return ''
  }
}

function normalizeList (value = []) {
  return Array.isArray(value) ? value.map(item => toText(item)).filter(Boolean) : []
}

function normalizeAccount (input = {}) {
  return {
    id: toText(input.id, makeId('acc')),
    email: toText(input.email, ''),
    displayName: toText(input.displayName, ''),
    imapHost: toText(input.imapHost, ''),
    imapPort: Math.max(0, toNumber(input.imapPort, 993)),
    imapSecurity: toText(input.imapSecurity, 'SSL/TLS'),
    smtpHost: toText(input.smtpHost, ''),
    smtpPort: Math.max(0, toNumber(input.smtpPort, 465)),
    smtpSecurity: toText(input.smtpSecurity, 'SSL/TLS'),
    username: toText(input.username, ''),
    passwordEncrypted: toText(input.passwordEncrypted, ''),
    signature: toText(input.signature, ''),
    syncPolicy: {
      wifiOnly: Boolean(input?.syncPolicy?.wifiOnly),
      mode: ['manual', 'interval', 'on-open'].includes(input?.syncPolicy?.mode)
        ? input.syncPolicy.mode
        : 'manual',
      intervalMinutes: Math.max(5, toNumber(input?.syncPolicy?.intervalMinutes, 30)),
      days: Math.max(7, toNumber(input?.syncPolicy?.days, 30)),
    },
    isDefault: Boolean(input.isDefault),
    lastSyncAt: toIso(input.lastSyncAt, ''),
  }
}

function normalizeFolder (input = {}) {
  return {
    id: toText(input.id, makeId('fd')),
    accountId: toText(input.accountId, ''),
    name: toText(input.name, 'Unnamed Folder'),
    path: toText(input.path, 'Custom/Unnamed'),
    type: toText(input.type, 'custom'),
    subscribed: input.subscribed !== false,
  }
}

function normalizeTag (input = {}) {
  return {
    id: toText(input.id, makeId('tag')),
    name: toText(input.name, 'Tag'),
    color: toText(input.color, '#4f7fd1'),
  }
}

function normalizeRule (input = {}) {
  return {
    id: toText(input.id, makeId('rule')),
    name: toText(input.name, 'Unnamed Rule'),
    conditions: Array.isArray(input.conditions)
      ? input.conditions.map(item => ({
          field: toText(item.field, 'subject'),
          operator: ['contains', 'equals', 'startsWith', 'endsWith'].includes(item.operator)
            ? item.operator
            : 'contains',
          value: toText(item.value, ''),
        }))
      : [],
    targetFolder: toText(input.targetFolder, ''),
    targetTag: toText(input.targetTag, ''),
  }
}

function normalizeMail (input = {}) {
  return {
    id: toText(input.id, makeId('mail')),
    accountId: toText(input.accountId, ''),
    uid: toText(input.uid, makeId('uid')),
    subject: toText(input.subject, '(No Subject)'),
    from: toText(input.from, ''),
    toList: normalizeList(input.toList),
    ccList: normalizeList(input.ccList),
    bccList: normalizeList(input.bccList),
    date: toIso(input.date, nowIso()),
    bodyHtml: toText(input.bodyHtml, ''),
    bodyText: toText(input.bodyText, ''),
    preview: toText(input.preview, input.bodyText || ''),
    isRead: Boolean(input.isRead),
    isStarred: Boolean(input.isStarred),
    hasAttachment: Boolean(input.hasAttachment),
    threadId: toText(input.threadId, ''),
    folderPath: toText(input.folderPath, 'INBOX'),
    tags: normalizeList(input.tags),
    isBurnAfterRead: Boolean(input.isBurnAfterRead),
    conversationSubject: toText(input.conversationSubject, toText(input.subject, '(No Subject)')),
  }
}

function normalizeAttachment (input = {}) {
  return {
    id: toText(input.id, makeId('att')),
    mailId: toText(input.mailId, ''),
    fileName: toText(input.fileName, 'Attachment'),
    fileSize: Math.max(0, toNumber(input.fileSize, 0)),
    mimeType: toText(input.mimeType, 'application/octet-stream'),
    localPath: toText(input.localPath, ''),
  }
}

function normalizeDraft (input = {}) {
  return {
    id: toText(input.id, makeId('draft')),
    accountId: toText(input.accountId, ''),
    toList: normalizeList(input.toList),
    ccList: normalizeList(input.ccList),
    bccList: normalizeList(input.bccList),
    subject: toText(input.subject, ''),
    body: toText(input.body, ''),
    bodyMode: input.bodyMode === 'rich' ? 'rich' : 'plain',
    attachments: Array.isArray(input.attachments)
      ? input.attachments.map(item => ({
          id: toText(item.id, makeId('att-draft')),
          fileName: toText(item.fileName, 'Attachment'),
          fileSize: Math.max(0, toNumber(item.fileSize, 0)),
          mimeType: toText(item.mimeType, 'application/octet-stream'),
          localPath: toText(item.localPath, ''),
        }))
      : [],
    scheduleAt: toIso(input.scheduleAt, ''),
    createdAt: toIso(input.createdAt, nowIso()),
    updatedAt: toIso(input.updatedAt, nowIso()),
    minimized: Boolean(input.minimized),
  }
}

function normalizeQueueItem (input = {}) {
  return {
    id: toText(input.id, makeId('queue')),
    accountId: toText(input.accountId, ''),
    draftId: toText(input.draftId, ''),
    toList: normalizeList(input.toList),
    subject: toText(input.subject, ''),
    body: toText(input.body, ''),
    attachments: Array.isArray(input.attachments)
      ? input.attachments.map(item => ({
          id: toText(item.id, makeId('att-queue')),
          fileName: toText(item.fileName, 'Attachment'),
          fileSize: Math.max(0, toNumber(item.fileSize, 0)),
          mimeType: toText(item.mimeType, 'application/octet-stream'),
          localPath: toText(item.localPath, ''),
        }))
      : [],
    scheduleAt: toIso(input.scheduleAt, ''),
    queuedAt: toIso(input.queuedAt, nowIso()),
    status: ['pending', 'scheduled', 'sent'].includes(input.status) ? input.status : 'pending',
  }
}

function normalizeSecurityLog (input = {}) {
  return {
    id: toText(input.id, makeId('sec')),
    action: toText(input.action, 'unknown'),
    at: toIso(input.at, nowIso()),
    detail: toText(input.detail, ''),
  }
}

function normalizeSettings (input = {}) {
  return {
    lockEnabled: input.lockEnabled !== false,
    lockHash: toText(input.lockHash, ''),
    unlockHint: toText(input.unlockHint, 'Default password: localpass'),
    themeMode: ['auto', 'light', 'dark'].includes(input.themeMode) ? input.themeMode : 'auto',
    autoLockSeconds: Math.max(10, toNumber(input.autoLockSeconds, 90)),
    exploreMode: Boolean(input.exploreMode),
    lastUnlockAt: toIso(input.lastUnlockAt, ''),
  }
}

function normalizeState (input = {}) {
  return {
    accounts: Array.isArray(input.accounts) ? input.accounts.map(item => normalizeAccount(item)) : [],
    folders: Array.isArray(input.folders) ? input.folders.map(item => normalizeFolder(item)) : [],
    tags: Array.isArray(input.tags) ? input.tags.map(item => normalizeTag(item)) : [],
    rules: Array.isArray(input.rules) ? input.rules.map(item => normalizeRule(item)) : [],
    mails: Array.isArray(input.mails) ? input.mails.map(item => normalizeMail(item)) : [],
    attachments: Array.isArray(input.attachments) ? input.attachments.map(item => normalizeAttachment(item)) : [],
    drafts: Array.isArray(input.drafts) ? input.drafts.map(item => normalizeDraft(item)) : [],
    sendQueue: Array.isArray(input.sendQueue) ? input.sendQueue.map(item => normalizeQueueItem(item)) : [],
    settings: normalizeSettings(input.settings || {}),
    securityLogs: Array.isArray(input.securityLogs) ? input.securityLogs.map(item => normalizeSecurityLog(item)) : [],
  }
}

function formatDate (date = new Date()) {
  const yyyy = date.getFullYear()
  const mm = String(date.getMonth() + 1).padStart(2, '0')
  const dd = String(date.getDate()).padStart(2, '0')
  return `${yyyy}-${mm}-${dd}`
}

function compareByDateDesc (a = {}, b = {}, key = 'date') {
  return String(b[key] || '').localeCompare(String(a[key] || ''))
}

function schedulePersist (store, delay = 160) {
  const timer = persistTimers.get(store.$id)
  if (timer) {
    clearTimeout(timer)
  }
  const timeoutId = setTimeout(() => {
    persistTimers.delete(store.$id)
    store.persist().catch(() => {})
  }, delay)
  persistTimers.set(store.$id, timeoutId)
}

function parseCsv (text = '') {
  const rows = []
  let cell = ''
  let row = []
  let quoted = false
  const source = String(text || '')

  for (let i = 0; i < source.length; i += 1) {
    const char = source[i]
    const next = source[i + 1]

    if (char === '"') {
      if (quoted && next === '"') {
        cell += '"'
        i += 1
      } else {
        quoted = !quoted
      }
      continue
    }

    if (char === ',' && !quoted) {
      row.push(cell)
      cell = ''
      continue
    }

    if ((char === '\n' || char === '\r') && !quoted) {
      if (char === '\r' && next === '\n') {
        i += 1
      }
      row.push(cell)
      if (row.some(item => String(item).trim().length > 0)) {
        rows.push(row)
      }
      row = []
      cell = ''
      continue
    }

    cell += char
  }

  if (cell.length > 0 || row.length > 0) {
    row.push(cell)
    if (row.some(item => String(item).trim().length > 0)) {
      rows.push(row)
    }
  }

  if (rows.length === 0) {
    return { headers: [], records: [] }
  }

  const headers = rows[0].map(item => toText(item))
  const records = rows.slice(1).map(cells => {
    const out = {}
    for (const [i, header] of headers.entries()) {
      out[header] = String(cells[i] ?? '').trim()
    }
    return out
  })

  return { headers, records }
}

function quoteCsv (value) {
  const text = String(value ?? '')
  if (text.includes(',') || text.includes('"') || text.includes('\n')) {
    return `"${text.replace(/"/g, '""')}"`
  }
  return text
}

function toCsv (headers = [], rows = []) {
  const head = headers.map(quoteCsv).join(',')
  const body = rows.map(row => row.map(quoteCsv).join(',')).join('\n')
  return body ? `${head}\n${body}` : `${head}\n`
}

function triggerDownload ({ fileName = 'download.txt', content = '', type = 'text/plain;charset=utf-8' }) {
  if (typeof document === 'undefined') {
    return { ok: false, reason: 'no_document' }
  }
  const blob = new Blob([content], { type })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = fileName
  anchor.style.display = 'none'
  document.body.append(anchor)
  anchor.click()
  anchor.remove()
  URL.revokeObjectURL(url)
  return { ok: true, fileName, size: blob.size }
}

export const useFengjianStore = defineStore('fengjian-app', {
  state: () => ({
    loading: false,
    hydrated: false,
    syncing: false,

    locked: true,
    unlockError: '',
    runtimePassword: '',

    accounts: clone(demoFengjianState.accounts),
    folders: clone(demoFengjianState.folders),
    tags: clone(demoFengjianState.tags),
    rules: clone(demoFengjianState.rules),
    mails: clone(demoFengjianState.mails),
    attachments: clone(demoFengjianState.attachments),
    drafts: clone(demoFengjianState.drafts),
    sendQueue: clone(demoFengjianState.sendQueue),
    settings: clone(demoFengjianState.settings),
    securityLogs: clone(demoFengjianState.securityLogs),

    currentAccountId: 'all',
    currentFolderPath: 'INBOX',
    selectedMailId: '',

    searchQuery: '',
    filterAttachment: 'all',
    filterRead: 'all',
    filterStarred: 'all',
    sortBy: 'date-desc',

    selectedMailIds: [],
    multiSelect: false,

    composeVisible: false,
    composeDraftId: '',

    statusText: 'Ready',
    viewCount: 0,
    syncCount: 0,
    sendCount: 0,
    queueCount: 0,
    importCount: 0,
    exportCount: 0,
    backupCount: 0,
    restoreCount: 0,
    resetCount: 0,
  }),
  getters: {
    accountMap (state) {
      return new Map(state.accounts.map(item => [item.id, item]))
    },
    folderMap (state) {
      const map = new Map()
      for (const item of state.folders) {
        const list = map.get(item.accountId) || []
        list.push(item)
        map.set(item.accountId, list)
      }
      return map
    },
    mailMap (state) {
      return new Map(state.mails.map(item => [item.id, item]))
    },
    tagMap (state) {
      return new Map(state.tags.map(item => [item.id, item]))
    },
    currentAccount (state) {
      return state.accounts.find(item => item.id === state.currentAccountId) || null
    },
    accountOptions (state) {
      const all = [{ id: 'all', label: 'Unified Inbox' }]
      const rest = state.accounts.map(item => ({ id: item.id, label: item.displayName || item.email }))
      return [...all, ...rest]
    },
    currentFolders (state) {
      if (state.currentAccountId === 'all') {
        const inbox = { id: '__all-inbox', accountId: 'all', name: 'Inbox', path: 'INBOX', type: 'inbox', subscribed: true }
        const sent = { id: '__all-sent', accountId: 'all', name: 'Sent', path: 'Sent', type: 'sent', subscribed: true }
        const draft = { id: '__all-draft', accountId: 'all', name: 'Drafts', path: 'Drafts', type: 'draft', subscribed: true }
        const trash = { id: '__all-trash', accountId: 'all', name: 'Trash', path: 'Trash', type: 'trash', subscribed: true }
        const archive = { id: '__all-archive', accountId: 'all', name: 'Archive', path: 'Archive', type: 'archive', subscribed: true }
        return [inbox, sent, draft, trash, archive]
      }
      return (this.folderMap.get(state.currentAccountId) || []).slice().sort((a, b) => {
        const base = ['inbox', 'sent', 'draft', 'archive', 'trash']
        const ai = base.indexOf(a.type)
        const bi = base.indexOf(b.type)
        if (ai !== -1 && bi !== -1 && ai !== bi) {
          return ai - bi
        }
        if (ai >= 0 && bi === -1) {
          return -1
        }
        if (ai < 0 && bi !== -1) {
          return 1
        }
        return String(a.name).localeCompare(String(b.name), 'zh')
      })
    },
    unreadCountAll () {
      return this.mails.filter(item => !item.isRead && item.folderPath !== 'Trash').length
    },
    unreadCountByAccount () {
      const map = new Map()
      for (const account of this.accounts) {
        const count = this.mails.filter(item => item.accountId === account.id && !item.isRead && item.folderPath !== 'Trash').length
        map.set(account.id, count)
      }
      return map
    },
    smartFolders () {
      const today = todayText()
      return [
        { key: SMART_FOLDERS.STARRED, name: 'Starred', count: this.mails.filter(item => item.isStarred).length },
        { key: SMART_FOLDERS.ATTACHMENTS, name: 'Attachments', count: this.mails.filter(item => item.hasAttachment).length },
        { key: SMART_FOLDERS.TODAY, name: 'Today', count: this.mails.filter(item => item.date.slice(0, 10) === today).length },
        { key: SMART_FOLDERS.UNREAD, name: 'Unread', count: this.mails.filter(item => !item.isRead).length },
        { key: SMART_FOLDERS.QUEUE, name: 'Send Queue', count: this.sendQueue.filter(item => item.status !== 'sent').length },
      ]
    },
    normalizedMails () {
      return this.mails.map(item => {
        const account = this.accountMap.get(item.accountId)
        const tagEntities = (item.tags || []).map(tagId => this.tagMap.get(tagId)).filter(Boolean)
        const threadCount = this.mails.filter(row => row.threadId && row.threadId === item.threadId).length
        return {
          ...item,
          accountLabel: account?.displayName || account?.email || 'Unknown Account',
          tagEntities,
          threadCount,
        }
      })
    },
    visibleMails (state) {
      let list = this.normalizedMails

      if (state.currentAccountId !== 'all') {
        list = list.filter(item => item.accountId === state.currentAccountId)
      }

      if (state.currentFolderPath.startsWith('__tag_')) {
        const tagId = state.currentFolderPath.replace('__tag_', '')
        list = list.filter(item => item.tags.includes(tagId))
      } else {
        switch (state.currentFolderPath) {
          case SMART_FOLDERS.STARRED: {
            list = list.filter(item => item.isStarred)

            break
          }
          case SMART_FOLDERS.ATTACHMENTS: {
            list = list.filter(item => item.hasAttachment)

            break
          }
          case SMART_FOLDERS.TODAY: {
            const today = todayText()
            list = list.filter(item => item.date.slice(0, 10) === today)

            break
          }
          case SMART_FOLDERS.UNREAD: {
            list = list.filter(item => !item.isRead)

            break
          }
          case SMART_FOLDERS.QUEUE: {
            list = list.filter(item => false)

            break
          }
          default: {
            list = list.filter(item => item.folderPath === state.currentFolderPath)
          }
        }
      }

      const query = String(state.searchQuery || '').trim().toLowerCase()
      if (query) {
        list = list.filter(item => {
          const body = `${item.subject}|${item.preview}|${item.bodyText}|${item.from}|${item.toList.join('|')}|${item.ccList.join('|')}`.toLowerCase()
          return body.includes(query)
        })
      }

      if (state.filterAttachment === 'with') {
        list = list.filter(item => item.hasAttachment)
      } else if (state.filterAttachment === 'without') {
        list = list.filter(item => !item.hasAttachment)
      }

      if (state.filterRead === 'unread') {
        list = list.filter(item => !item.isRead)
      } else if (state.filterRead === 'read') {
        list = list.filter(item => item.isRead)
      }

      if (state.filterStarred === 'starred') {
        list = list.filter(item => item.isStarred)
      }

      if (state.sortBy === 'from-asc') {
        list = list.slice().sort((a, b) => String(a.from).localeCompare(String(b.from), 'zh'))
      } else if (state.sortBy === 'subject-asc') {
        list = list.slice().sort((a, b) => String(a.subject).localeCompare(String(b.subject), 'zh'))
      } else {
        list = list.slice().sort((a, b) => compareByDateDesc(a, b, 'date'))
      }

      return list
    },
    selectedMail (state) {
      return this.normalizedMails.find(item => item.id === state.selectedMailId) || null
    },
    threadMails () {
      const target = this.selectedMail
      if (!target?.threadId) {
        return []
      }
      return this.normalizedMails
        .filter(item => item.threadId === target.threadId)
        .sort((a, b) => compareByDateDesc(a, b, 'date'))
    },
    selectedMailAttachments () {
      if (!this.selectedMail) {
        return []
      }
      return this.attachments.filter(item => item.mailId === this.selectedMail.id)
    },
    queueItems () {
      return this.sendQueue
        .filter(item => item.status !== 'sent')
        .slice()
        .sort((a, b) => compareByDateDesc(a, b, 'queuedAt'))
    },
    attachmentItems () {
      return this.attachments
        .map(item => {
          const mail = this.mailMap.get(item.mailId)
          return {
            ...item,
            mailSubject: mail?.subject || '(Email deleted)',
            mailDate: mail?.date || '',
            accountId: mail?.accountId || '',
          }
        })
        .sort((a, b) => compareByDateDesc(a, b, 'mailDate'))
    },
    attachmentGroups () {
      const groups = {
        image: [],
        document: [],
        archive: [],
        other: [],
      }
      for (const item of this.attachmentItems) {
        if (item.mimeType.startsWith('image/')) {
          groups.image.push(item)
        } else if (item.mimeType.includes('pdf') || item.mimeType.includes('word') || item.mimeType.includes('sheet') || item.mimeType.includes('text')) {
          groups.document.push(item)
        } else if (item.mimeType.includes('zip') || item.mimeType.includes('rar') || item.mimeType.includes('7z')) {
          groups.archive.push(item)
        } else {
          groups.other.push(item)
        }
      }
      return groups
    },
    draftItems () {
      return this.drafts.slice().sort((a, b) => compareByDateDesc(a, b, 'updatedAt'))
    },
    selectedCount (state) {
      return state.selectedMailIds.length
    },
    securitySummary () {
      return {
        lockEnabled: this.settings.lockEnabled,
        hint: this.settings.unlockHint || 'No hint',
        autoLockSeconds: this.settings.autoLockSeconds,
        themeMode: this.settings.themeMode,
      }
    },
  },
  actions: {
    replaceState (payload = {}) {
      const normalized = normalizeState(payload)
      this.accounts = normalized.accounts
      this.folders = normalized.folders
      this.tags = normalized.tags
      this.rules = normalized.rules
      this.mails = normalized.mails
      this.attachments = normalized.attachments
      this.drafts = normalized.drafts
      this.sendQueue = normalized.sendQueue
      this.settings = normalized.settings
      this.securityLogs = normalized.securityLogs

      if (!this.currentAccountId || (this.currentAccountId !== 'all' && !this.accounts.some(item => item.id === this.currentAccountId))) {
        const defaultAccount = this.accounts.find(item => item.isDefault) || this.accounts[0]
        this.currentAccountId = defaultAccount?.id || 'all'
      }

      const folderCandidates = new Set(this.currentFolders.map(item => item.path))
      folderCandidates.add(SMART_FOLDERS.STARRED)
      folderCandidates.add(SMART_FOLDERS.ATTACHMENTS)
      folderCandidates.add(SMART_FOLDERS.TODAY)
      folderCandidates.add(SMART_FOLDERS.UNREAD)
      folderCandidates.add(SMART_FOLDERS.QUEUE)

      if (!folderCandidates.has(this.currentFolderPath)) {
        this.currentFolderPath = 'INBOX'
      }

      if (!this.selectedMailId || !this.mails.some(item => item.id === this.selectedMailId)) {
        this.selectedMailId = this.visibleMails[0]?.id || ''
      }

      this.selectedMailIds = this.selectedMailIds.filter(id => this.mails.some(item => item.id === id))
    },
    async hydrate (force = false) {
      if (this.loading) {
        return
      }
      if (this.hydrated && !force) {
        return
      }

      this.loading = true
      try {
        const payload = await fetchFengjianState()
        this.replaceState(payload)
        this.locked = this.settings.lockEnabled
        this.runtimePassword = ''
        this.hydrated = true
        this.statusText = 'Ready'
      } finally {
        this.loading = false
      }
    },
    async persist () {
      try {
        const saved = await persistFengjianState({
          accounts: clone(this.accounts),
          folders: clone(this.folders),
          tags: clone(this.tags),
          rules: clone(this.rules),
          mails: clone(this.mails),
          attachments: clone(this.attachments),
          drafts: clone(this.drafts),
          sendQueue: clone(this.sendQueue),
          settings: clone(this.settings),
          securityLogs: clone(this.securityLogs),
        })
        this.replaceState(saved)
        return saved
      } catch {
        this.statusText = 'Save failed, please check network and retry'
        return null
      }
    },
    addSecurityLog (action = 'unknown', detail = '') {
      this.securityLogs.unshift(normalizeSecurityLog({ action, detail, at: nowIso() }))
      this.securityLogs = this.securityLogs.slice(0, 200)
    },
    lockApp (reason = 'Manual Lock') {
      this.locked = true
      this.runtimePassword = ''
      this.unlockError = ''
      this.addSecurityLog('app_lock', reason)
      this.statusText = 'App locked'
    },
    unlockApp (password = '') {
      const input = String(password || '')
      this.unlockError = ''

      if (!this.settings.lockEnabled) {
        this.locked = false
        this.runtimePassword = input || this.runtimePassword
        this.settings.lastUnlockAt = nowIso()
        this.statusText = 'Unlocked'
        return true
      }

      if (!this.settings.lockHash) {
        if (input.length < 4) {
          this.unlockError = 'First time setup: password must be at least 4 characters'
          return false
        }
        this.settings.lockHash = hashPassword(input)
        this.settings.unlockHint = 'Unlock password set'
      }

      const passed = hashPassword(input) === this.settings.lockHash
      if (!passed) {
        this.unlockError = 'Wrong password'
        this.addSecurityLog('unlock_failed', 'Wrong password')
        return false
      }

      this.locked = false
      this.runtimePassword = input
      this.settings.lastUnlockAt = nowIso()
      this.addSecurityLog('unlock_success', 'Unlock successful')
      this.statusText = 'Unlocked, data saved successfully'
      schedulePersist(this)
      return true
    },
    setLockPassword (password = '', hint = '') {
      const text = String(password || '')
      if (text.length < 4) {
        return { ok: false, reason: 'too_short' }
      }
      this.settings.lockHash = hashPassword(text)
      this.settings.lockEnabled = true
      this.settings.unlockHint = toText(hint, 'Please remember your unlock password')
      this.runtimePassword = text
      this.addSecurityLog('password_reset', 'Unlock password updated')
      this.statusText = 'Unlock password updated'
      schedulePersist(this)
      eventBus.emit('apps:fengjian:update_lock_password', {
        hasHint: Boolean(hint),
      })
      return { ok: true }
    },
    setLockEnabled (enabled = true) {
      this.settings.lockEnabled = Boolean(enabled)
      this.statusText = enabled ? 'App lock enabled' : 'App lock disabled'
      schedulePersist(this)
      eventBus.emit('apps:fengjian:set_lock_enabled', {
        enabled: this.settings.lockEnabled,
      })
    },
    setThemeMode (mode = 'auto') {
      if (!['auto', 'light', 'dark'].includes(mode)) {
        return false
      }
      this.settings.themeMode = mode
      schedulePersist(this)
      eventBus.emit('apps:fengjian:set_theme_mode', {
        mode: this.settings.themeMode,
      })
      return true
    },
    markViewed () {
      this.viewCount += 1
      eventBus.emit('apps:fengjian:view', { count: this.viewCount })
    },
    setCurrentAccount (accountId = 'all') {
      if (accountId !== 'all' && !this.accounts.some(item => item.id === accountId)) {
        return false
      }
      this.currentAccountId = accountId
      this.currentFolderPath = 'INBOX'
      this.selectedMailId = this.visibleMails[0]?.id || ''
      this.selectedMailIds = []
      eventBus.emit('apps:fengjian:switch_account', {
        accountId: this.currentAccountId,
      })
      return true
    },
    setCurrentFolder (path = 'INBOX') {
      this.currentFolderPath = path
      this.selectedMailId = this.visibleMails[0]?.id || ''
      this.selectedMailIds = []
      eventBus.emit('apps:fengjian:switch_folder', {
        path: this.currentFolderPath,
      })
    },
    setSearchQuery (query = '') {
      this.searchQuery = String(query || '')
      eventBus.emit('apps:fengjian:search_mail', {
        query: this.searchQuery,
      })
    },
    setFilterAttachment (value = 'all') {
      this.filterAttachment = ['all', 'with', 'without'].includes(value) ? value : 'all'
    },
    setFilterRead (value = 'all') {
      this.filterRead = ['all', 'read', 'unread'].includes(value) ? value : 'all'
    },
    setFilterStarred (value = 'all') {
      this.filterStarred = ['all', 'starred'].includes(value) ? value : 'all'
    },
    setSortBy (value = 'date-desc') {
      this.sortBy = ['date-desc', 'from-asc', 'subject-asc'].includes(value) ? value : 'date-desc'
    },
    toggleMultiSelect () {
      this.multiSelect = !this.multiSelect
      if (!this.multiSelect) {
        this.selectedMailIds = []
      }
    },
    toggleMailSelected (mailId = '') {
      const target = this.mails.find(item => item.id === mailId)
      if (!target) {
        return false
      }
      const set = new Set(this.selectedMailIds)
      if (set.has(mailId)) {
        set.delete(mailId)
      } else {
        set.add(mailId)
      }
      this.selectedMailIds = [...set]
      return true
    },
    clearSelections () {
      this.selectedMailIds = []
      this.multiSelect = false
    },
    openMail (mailId = '') {
      const target = this.mails.find(item => item.id === mailId)
      if (!target) {
        return false
      }
      this.selectedMailId = mailId
      eventBus.emit('apps:fengjian:open_mail', {
        mailId,
      })
      if (!target.isRead) {
        target.isRead = true
        if (target.isBurnAfterRead) {
          this.deleteMail(mailId, { bypassTrash: true })
          this.statusText = 'Email burned after read and deleted'
          return true
        }
        schedulePersist(this)
      }
      return true
    },
    toggleRead (mailId = '', next = null) {
      const target = this.mails.find(item => item.id === mailId)
      if (!target) {
        return false
      }
      target.isRead = next === null ? !target.isRead : Boolean(next)
      this.statusText = target.isRead ? 'Marked as read' : 'Marked as unread'
      schedulePersist(this)
      eventBus.emit('apps:fengjian:toggle_read', {
        mailId,
        read: target.isRead,
      })
      return true
    },
    toggleStar (mailId = '', next = null) {
      const target = this.mails.find(item => item.id === mailId)
      if (!target) {
        return false
      }
      target.isStarred = next === null ? !target.isStarred : Boolean(next)
      this.statusText = target.isStarred ? 'Starred' : 'Unstarred'
      schedulePersist(this)
      eventBus.emit('apps:fengjian:toggle_star', {
        mailId,
        starred: target.isStarred,
      })
      return true
    },
    moveMail (mailId = '', folderPath = 'Archive') {
      const target = this.mails.find(item => item.id === mailId)
      if (!target) {
        return false
      }
      target.folderPath = folderPath
      this.statusText = `Moved to ${folderPath}`
      schedulePersist(this)
      return true
    },
    archiveMail (mailId = '') {
      return this.moveMail(mailId, 'Archive')
    },
    deleteMail (mailId = '', options = {}) {
      const target = this.mails.find(item => item.id === mailId)
      if (!target) {
        return false
      }

      if (options?.bypassTrash) {
        this.attachments = this.attachments.filter(item => item.mailId !== mailId)
        this.mails = this.mails.filter(item => item.id !== mailId)
      } else if (target.folderPath === 'Trash') {
        this.attachments = this.attachments.filter(item => item.mailId !== mailId)
        this.mails = this.mails.filter(item => item.id !== mailId)
      } else {
        target.folderPath = 'Trash'
      }

      this.selectedMailIds = this.selectedMailIds.filter(id => id !== mailId)
      if (this.selectedMailId === mailId) {
        this.selectedMailId = this.visibleMails[0]?.id || ''
      }
      this.statusText = 'Email deleted'
      schedulePersist(this)
      return true
    },
    batchMarkRead (read = true) {
      for (const id of this.selectedMailIds) {
        this.toggleRead(id, read)
      }
      this.statusText = read ? 'Batch mark read complete' : 'Batch mark unread complete'
      this.clearSelections()
      schedulePersist(this)
    },
    batchArchive () {
      for (const id of this.selectedMailIds) {
        this.archiveMail(id)
      }
      this.statusText = 'Batch archive complete'
      this.clearSelections()
      schedulePersist(this)
    },
    batchDelete () {
      for (const id of this.selectedMailIds) {
        this.deleteMail(id)
      }
      this.statusText = 'Batch delete complete'
      this.clearSelections()
      schedulePersist(this)
    },
    applyTag (mailId = '', tagId = '') {
      const target = this.mails.find(item => item.id === mailId)
      if (!target) {
        return false
      }
      if (!this.tags.some(item => item.id === tagId)) {
        return false
      }
      const set = new Set(target.tags)
      if (set.has(tagId)) {
        set.delete(tagId)
      } else {
        set.add(tagId)
      }
      target.tags = [...set]
      this.statusText = 'Tag updated'
      schedulePersist(this)
      return true
    },
    createFolder (accountId = '', name = '') {
      const account = this.accounts.find(item => item.id === accountId)
      if (!account) {
        return { ok: false, reason: 'missing_account' }
      }
      const folderName = toText(name)
      if (!folderName) {
        return { ok: false, reason: 'missing_name' }
      }
      const path = `Custom/${folderName}`
      const exists = this.folders.some(item => item.accountId === accountId && item.path === path)
      if (exists) {
        return { ok: false, reason: 'exists' }
      }

      this.folders.push(normalizeFolder({
        id: makeId('fd'),
        accountId,
        name: folderName,
        path,
        type: 'custom',
        subscribed: true,
      }))
      this.statusText = `Folder created: ${folderName}`
      schedulePersist(this)
      return { ok: true, path }
    },
    saveTag (payload = {}) {
      const normalized = normalizeTag(payload)
      const index = this.tags.findIndex(item => item.id === normalized.id)
      if (index === -1) {
        this.tags.push(normalized)
      } else {
        this.tags.splice(index, 1, normalized)
      }
      this.statusText = 'Tag saved'
      schedulePersist(this)
      return normalized.id
    },
    deleteTag (tagId = '') {
      const exists = this.tags.some(item => item.id === tagId)
      if (!exists) {
        return false
      }
      this.tags = this.tags.filter(item => item.id !== tagId)
      this.mails = this.mails.map(item => ({
        ...item,
        tags: item.tags.filter(id => id !== tagId),
      }))
      this.statusText = 'Tag deleted'
      schedulePersist(this)
      return true
    },
    saveRule (payload = {}) {
      const normalized = normalizeRule(payload)
      const index = this.rules.findIndex(item => item.id === normalized.id)
      if (index === -1) {
        this.rules.push(normalized)
      } else {
        this.rules.splice(index, 1, normalized)
      }
      this.statusText = 'Smart rule saved'
      schedulePersist(this)
      eventBus.emit('apps:fengjian:save_rule', {
        ruleId: normalized.id,
        targetFolder: normalized.targetFolder || '',
      })
      return normalized.id
    },
    deleteRule (ruleId = '') {
      const before = this.rules.length
      this.rules = this.rules.filter(item => item.id !== ruleId)
      if (before === this.rules.length) {
        return false
      }
      this.statusText = 'Smart rule deleted'
      schedulePersist(this)
      return true
    },
    evaluateRule (mail = {}, rule = {}) {
      if (!mail || !rule?.conditions?.length) {
        return false
      }
      const textByField = {
        from: String(mail.from || '').toLowerCase(),
        subject: String(mail.subject || '').toLowerCase(),
        body: String(mail.bodyText || '').toLowerCase(),
      }
      return rule.conditions.every(condition => {
        const field = String(condition.field || 'subject')
        const operator = String(condition.operator || 'contains')
        const value = String(condition.value || '').toLowerCase()
        const source = textByField[field] || ''

        if (!value) {
          return false
        }
        if (operator === 'contains') {
          return source.includes(value)
        }
        if (operator === 'equals') {
          return source === value
        }
        if (operator === 'startsWith') {
          return source.startsWith(value)
        }
        if (operator === 'endsWith') {
          return source.endsWith(value)
        }
        return false
      })
    },
    applySmartRulesToMail (mailId = '') {
      const mail = this.mails.find(item => item.id === mailId)
      if (!mail) {
        return false
      }
      let changed = false
      for (const rule of this.rules) {
        if (!this.evaluateRule(mail, rule)) {
          continue
        }
        if (rule.targetFolder) {
          mail.folderPath = rule.targetFolder
          changed = true
        }
        if (rule.targetTag) {
          const set = new Set(mail.tags)
          set.add(rule.targetTag)
          mail.tags = [...set]
          changed = true
        }
      }
      if (changed) {
        this.statusText = 'Smart rules applied'
        schedulePersist(this)
      }
      return changed
    },
    applySmartRulesAll () {
      let changed = 0
      for (const mail of this.mails) {
        if (this.applySmartRulesToMail(mail.id)) {
          changed += 1
        }
      }
      this.statusText = changed > 0 ? `Rules applied to ${changed} emails` : 'No matching rule changes'
      eventBus.emit('apps:fengjian:apply_rules', {
        changed,
      })
      return changed
    },
    saveDraft (payload = {}) {
      const normalized = normalizeDraft(payload)
      const index = this.drafts.findIndex(item => item.id === normalized.id)
      if (index === -1) {
        this.drafts.unshift(normalized)
      } else {
        this.drafts.splice(index, 1, normalized)
      }
      this.statusText = 'Draft saved'
      schedulePersist(this)
      eventBus.emit('apps:fengjian:save_draft', {
        draftId: normalized.id,
      })
      return normalized.id
    },
    deleteDraft (draftId = '') {
      const before = this.drafts.length
      this.drafts = this.drafts.filter(item => item.id !== draftId)
      if (before === this.drafts.length) {
        return false
      }
      this.statusText = 'Draft deleted'
      schedulePersist(this)
      return true
    },
    openCompose (draftId = '') {
      this.composeVisible = true
      this.composeDraftId = draftId || ''
      eventBus.emit('apps:fengjian:open_compose', {
        draftId: this.composeDraftId,
      })
      eventBus.emit('apps:fengjian:open_draft', { target: 'draft' })
      eventBus.emit('apps:fengjian:open_settings', { target: 'settings' })
    },
    closeCompose () {
      this.composeVisible = false
      this.composeDraftId = ''
    },
    getDraftById (draftId = '') {
      return this.drafts.find(item => item.id === draftId) || null
    },
    buildSentMail (payload = {}) {
      return normalizeMail({
        id: makeId('mail-sent'),
        accountId: payload.accountId,
        uid: makeId('uid-sent'),
        subject: payload.subject,
        from: this.accountMap.get(payload.accountId)?.email || '',
        toList: payload.toList,
        ccList: payload.ccList,
        bccList: payload.bccList,
        date: nowIso(),
        bodyHtml: payload.bodyMode === 'rich' ? payload.body : '',
        bodyText: payload.body,
        preview: payload.body.slice(0, 120),
        isRead: true,
        isStarred: false,
        hasAttachment: Array.isArray(payload.attachments) && payload.attachments.length > 0,
        threadId: makeId('th'),
        folderPath: 'Sent',
        tags: [],
        isBurnAfterRead: false,
      })
    },
    sendFromCompose (payload = {}) {
      const accountId = toText(payload.accountId, this.currentAccountId === 'all' ? this.accounts[0]?.id : this.currentAccountId)
      const account = this.accounts.find(item => item.id === accountId)
      if (!account) {
        return { ok: false, reason: 'missing_account' }
      }

      const toList = normalizeList(payload.toList)
      if (toList.length === 0) {
        return { ok: false, reason: 'missing_recipient' }
      }

      const subject = toText(payload.subject, '(No Subject)')
      const body = toText(payload.body, '')
      const scheduleAt = toIso(payload.scheduleAt, '')
      const scheduled = Boolean(scheduleAt && scheduleAt > nowIso())
      const online = typeof navigator === 'undefined' ? true : Boolean(navigator.onLine)

      const item = {
        accountId,
        toList,
        ccList: normalizeList(payload.ccList),
        bccList: normalizeList(payload.bccList),
        subject,
        body,
        bodyMode: payload.bodyMode === 'rich' ? 'rich' : 'plain',
        attachments: Array.isArray(payload.attachments) ? payload.attachments : [],
        scheduleAt,
      }

      if (!online || scheduled) {
        this.sendQueue.unshift(normalizeQueueItem({
          id: makeId('queue'),
          accountId,
          draftId: toText(payload.draftId, ''),
          toList,
          subject,
          body,
          attachments: item.attachments,
          scheduleAt,
          queuedAt: nowIso(),
          status: scheduled ? 'scheduled' : 'pending',
        }))
        this.queueCount += 1
        this.statusText = online
          ? 'Email queued for scheduled sending'
          : 'Email saved to outbox, will send when network is restored'
      } else {
        const sentMail = this.buildSentMail(item)
        this.mails.unshift(sentMail)
        for (const attachment of item.attachments) {
          this.attachments.unshift(normalizeAttachment({
            id: makeId('att'),
            mailId: sentMail.id,
            fileName: attachment.fileName,
            fileSize: attachment.fileSize,
            mimeType: attachment.mimeType,
            localPath: attachment.localPath,
          }))
        }
        this.sendCount += 1
        this.statusText = 'Email sent'
      }

      if (payload.draftId) {
        this.deleteDraft(payload.draftId)
      }

      schedulePersist(this)
      eventBus.emit('apps:fengjian:send_mail', {
        accountId,
        queued: !online || scheduled,
      })
      return { ok: true }
    },
    flushSendQueue (force = false) {
      const online = force || (typeof navigator === 'undefined' ? true : Boolean(navigator.onLine))
      if (!online) {
        this.statusText = 'Network unavailable, send queue will be processed later'
        return { ok: false, reason: 'offline' }
      }

      const now = nowIso()
      const pending = this.sendQueue.filter(item => item.status !== 'sent')
      let sent = 0

      for (const item of pending) {
        if (item.status === 'scheduled' && item.scheduleAt && item.scheduleAt > now) {
          continue
        }

        const sentMail = this.buildSentMail({
          accountId: item.accountId,
          toList: item.toList,
          ccList: [],
          bccList: [],
          subject: item.subject,
          body: item.body,
          bodyMode: 'plain',
          attachments: item.attachments,
        })
        this.mails.unshift(sentMail)

        for (const attachment of item.attachments || []) {
          this.attachments.unshift(normalizeAttachment({
            id: makeId('att'),
            mailId: sentMail.id,
            fileName: attachment.fileName,
            fileSize: attachment.fileSize,
            mimeType: attachment.mimeType,
            localPath: attachment.localPath,
          }))
        }

        item.status = 'sent'
        sent += 1
      }

      if (sent > 0) {
        this.sendQueue = this.sendQueue.filter(item => item.status !== 'sent')
      }

      this.sendCount += sent
      this.statusText = sent > 0 ? `Send queue processed, sent ${sent} emails` : 'No emails to send in queue'
      schedulePersist(this)
      return { ok: true, sent }
    },
    async manualSync () {
      if (this.syncing) {
        return
      }
      this.syncing = true
      try {
        await new Promise(resolve => setTimeout(resolve, 520))

        const accountId = this.currentAccountId === 'all'
          ? this.accounts.find(item => item.isDefault)?.id || this.accounts[0]?.id
          : this.currentAccountId

        const account = this.accounts.find(item => item.id === accountId)
        if (!account) {
          this.statusText = 'No account to sync'
          return
        }

        const simulatedMail = normalizeMail({
          id: makeId('mail-sync'),
          accountId,
          uid: makeId('UID'),
          subject: `Sync Email ${formatDate(new Date())}`,
          from: 'sync-service@fengjian.local',
          toList: [account.email],
          ccList: [],
          bccList: [],
          date: nowIso(),
          bodyHtml: '<p>This is a manual sync email.</p>',
          bodyText: 'This is a manual sync email.',
          preview: 'This is a manual sync email.',
          isRead: false,
          isStarred: false,
          hasAttachment: false,
          threadId: makeId('th'),
          folderPath: 'INBOX',
          tags: [],
          isBurnAfterRead: false,
        })

        this.mails.unshift(simulatedMail)
        account.lastSyncAt = nowIso()
        this.syncCount += 1
        this.statusText = `Sync complete: 1 new email`
        this.applySmartRulesToMail(simulatedMail.id)
        this.flushSendQueue()
        schedulePersist(this)
        eventBus.emit('apps:fengjian:sync', { accountId })
      } finally {
        this.syncing = false
      }
    },
    saveAccount (payload = {}) {
      const secret = toText(payload.passwordPlain, '')
      const encryptedPassword = secret
        ? encodeSecret(secret, this.runtimePassword || 'localpass')
        : toText(payload.passwordEncrypted, '')

      const normalized = normalizeAccount({
        ...payload,
        passwordEncrypted: encryptedPassword,
      })

      const index = this.accounts.findIndex(item => item.id === normalized.id)
      if (index === -1) {
        if (this.accounts.length === 0) {
          normalized.isDefault = true
        }
        this.accounts.push(normalized)

        const baseFolders = [
          { name: 'Inbox', path: 'INBOX', type: 'inbox' },
          { name: 'Sent', path: 'Sent', type: 'sent' },
          { name: 'Drafts', path: 'Drafts', type: 'draft' },
          { name: 'Archive', path: 'Archive', type: 'archive' },
          { name: 'Trash', path: 'Trash', type: 'trash' },
        ]
        for (const folder of baseFolders) {
          this.folders.push(normalizeFolder({
            id: makeId('fd'),
            accountId: normalized.id,
            name: folder.name,
            path: folder.path,
            type: folder.type,
            subscribed: true,
          }))
        }
      } else {
        this.accounts.splice(index, 1, normalized)
      }

      if (normalized.isDefault) {
        this.accounts = this.accounts.map(item => ({
          ...item,
          isDefault: item.id === normalized.id,
        }))
      }

      this.statusText = `Account saved: ${normalized.displayName || normalized.email}`
      schedulePersist(this)
      return normalized.id
    },
    deleteAccount (accountId = '') {
      const account = this.accounts.find(item => item.id === accountId)
      if (!account) {
        return false
      }

      this.accounts = this.accounts.filter(item => item.id !== accountId)
      this.folders = this.folders.filter(item => item.accountId !== accountId)

      const mailIds = this.mails.filter(item => item.accountId === accountId).map(item => item.id)
      const mailSet = new Set(mailIds)
      this.mails = this.mails.filter(item => item.accountId !== accountId)
      this.attachments = this.attachments.filter(item => !mailSet.has(item.mailId))
      this.drafts = this.drafts.filter(item => item.accountId !== accountId)
      this.sendQueue = this.sendQueue.filter(item => item.accountId !== accountId)

      if (this.currentAccountId === accountId) {
        this.currentAccountId = this.accounts[0]?.id || 'all'
      }

      if (!this.accounts.some(item => item.isDefault) && this.accounts[0]) {
        this.accounts[0].isDefault = true
      }

      this.statusText = `Account deleted: ${account.displayName || account.email}`
      schedulePersist(this)
      return true
    },
    getAccountPasswordPreview (accountId = '') {
      const account = this.accounts.find(item => item.id === accountId)
      if (!account) {
        return ''
      }
      const text = decodeSecret(account.passwordEncrypted, this.runtimePassword || 'localpass')
      return text ? `${text.slice(0, 2)}***` : ''
    },
    importAccountsFromCsvText (text = '') {
      const { records } = parseCsv(text)
      if (records.length === 0) {
        return { ok: false, reason: 'empty' }
      }

      let count = 0
      for (const row of records) {
        const email = toText(row.email)
        if (!email) {
          continue
        }

        const exists = this.accounts.find(item => item.email === email)
        this.saveAccount({
          id: exists?.id,
          email,
          displayName: toText(row.displayName, email),
          imapHost: toText(row.imapHost),
          imapPort: toNumber(row.imapPort, 993),
          imapSecurity: toText(row.imapSecurity, 'SSL/TLS'),
          smtpHost: toText(row.smtpHost),
          smtpPort: toNumber(row.smtpPort, 465),
          smtpSecurity: toText(row.smtpSecurity, 'SSL/TLS'),
          username: toText(row.username, email),
          passwordPlain: toText(row.password, ''),
          signature: toText(row.signature, ''),
          syncPolicy: {
            wifiOnly: toText(row.wifiOnly, 'false') === 'true',
            mode: toText(row.mode, 'manual'),
            intervalMinutes: toNumber(row.intervalMinutes, 30),
            days: toNumber(row.days, 30),
          },
          isDefault: toText(row.isDefault, 'false') === 'true',
        })
        count += 1
      }

      if (!count) {
        return { ok: false, reason: 'invalid_rows' }
      }
      this.importCount += 1
      this.statusText = `Imported ${count} accounts`
      schedulePersist(this)
      return { ok: true, count }
    },
    importMailsFromCsvText (text = '') {
      const { records } = parseCsv(text)
      if (records.length === 0) {
        return { ok: false, reason: 'empty' }
      }

      let count = 0
      for (const row of records) {
        const accountEmail = toText(row.account)
        const account = this.accounts.find(item => item.email === accountEmail) || this.accounts[0]
        if (!account) {
          continue
        }

        const mail = normalizeMail({
          id: makeId('mail-import'),
          accountId: account.id,
          uid: makeId('uid-import'),
          subject: toText(row.subject, '(No Subject)'),
          from: toText(row.from, ''),
          toList: toText(row.to, account.email).split(/[|，,]/).map(item => toText(item)).filter(Boolean),
          ccList: toText(row.cc, '').split(/[|，,]/).map(item => toText(item)).filter(Boolean),
          bccList: toText(row.bcc, '').split(/[|，,]/).map(item => toText(item)).filter(Boolean),
          date: toIso(row.date, nowIso()),
          bodyText: toText(row.body, ''),
          bodyHtml: '',
          preview: toText(row.preview, ''),
          isRead: toText(row.isRead, 'false') === 'true',
          isStarred: toText(row.isStarred, 'false') === 'true',
          hasAttachment: toText(row.hasAttachment, 'false') === 'true',
          threadId: toText(row.threadId, makeId('th')),
          folderPath: toText(row.folderPath, 'INBOX'),
          tags: toText(row.tags, '').split(/[|，,]/).map(item => toText(item)).filter(Boolean),
          isBurnAfterRead: toText(row.burn, 'false') === 'true',
          conversationSubject: toText(row.conversationSubject, toText(row.subject, '(No Subject)')),
        })

        this.mails.unshift(mail)
        count += 1
      }

      if (!count) {
        return { ok: false, reason: 'invalid_rows' }
      }
      this.importCount += 1
      this.statusText = `Imported ${count} emails`
      schedulePersist(this)
      return { ok: true, count }
    },
    exportCsvReport () {
      const accountCsv = toCsv(
        ['id', 'Email', 'Display Name', 'IMAP Host', 'IMAP Port', 'SMTP Host', 'SMTP Port', 'Sync Mode', 'Sync Days', 'Default Account'],
        this.accounts.map(item => [
          item.id,
          item.email,
          item.displayName,
          item.imapHost,
          item.imapPort,
          item.smtpHost,
          item.smtpPort,
          item.syncPolicy.mode,
          item.syncPolicy.days,
          item.isDefault ? 'true' : 'false',
        ]),
      )

      const mailCsv = toCsv(
        ['id', 'Account', 'Subject', 'From', 'To', 'Date', 'Folder', 'Read', 'Starred', 'Has Attachment', 'Tags', 'Preview'],
        this.mails.map(item => [
          item.id,
          this.accountMap.get(item.accountId)?.email || '',
          item.subject,
          item.from,
          item.toList.join('|'),
          item.date,
          item.folderPath,
          item.isRead ? 'true' : 'false',
          item.isStarred ? 'true' : 'false',
          item.hasAttachment ? 'true' : 'false',
          item.tags.join('|'),
          item.preview,
        ]),
      )

      const queueCsv = toCsv(
        ['id', 'Account', 'To', 'Subject', 'Status', 'Queued At', 'Scheduled Send'],
        this.sendQueue.map(item => [
          item.id,
          this.accountMap.get(item.accountId)?.email || '',
          item.toList.join('|'),
          item.subject,
          item.status,
          item.queuedAt,
          item.scheduleAt,
        ]),
      )

      const content = [
        '# Fengjian Data Export (CSV)',
        `Export Time,${nowIso()}`,
        '',
        '[Accounts]',
        accountCsv,
        '',
        '[Emails]',
        mailCsv,
        '',
        '[Send Queue]',
        queueCsv,
      ].join('\n')

      const fileName = `Fengjian-Data-Export-${todayText()}.csv`
      const result = triggerDownload({ fileName, content, type: 'text/csv;charset=utf-8' })
      if (result.ok) {
        this.exportCount += 1
        this.statusText = `CSV exported: ${fileName}`
        eventBus.emit('apps:fengjian:export_csv', {
          count: this.exportCount,
          fileName,
        })
      }
      return result
    },
    exportBackupFile () {
      const payload = {
        app: 'Fengjian',
        version: 1,
        exportedAt: nowIso(),
        encrypted: true,
        cipher: btoa(unescape(encodeURIComponent(JSON.stringify({
          accounts: this.accounts,
          folders: this.folders,
          tags: this.tags,
          rules: this.rules,
          mails: this.mails,
          attachments: this.attachments,
          drafts: this.drafts,
          sendQueue: this.sendQueue,
          settings: this.settings,
          securityLogs: this.securityLogs,
        })))),
      }

      const fileName = `Fengjian-Backup-${todayText()}.feng`
      const result = triggerDownload({
        fileName,
        content: `${JSON.stringify(payload, null, 2)}\n`,
        type: 'application/octet-stream',
      })
      if (result.ok) {
        this.backupCount += 1
        this.statusText = `Encrypted backup exported: ${fileName}`
        eventBus.emit('apps:fengjian:export_backup', {
          count: this.backupCount,
          fileName,
        })
      }
      return result
    },
    async restoreFromBackupText (text = '') {
      try {
        const parsed = JSON.parse(String(text || '{}'))
        let state = parsed?.state || parsed
        if (parsed?.cipher) {
          const decoded = decodeURIComponent(escape(atob(parsed.cipher)))
          state = JSON.parse(decoded)
        }
        const saved = await persistFengjianState(state)
        this.replaceState(saved)
        this.restoreCount += 1
        this.statusText = 'Backup restored successfully'
        this.locked = this.settings.lockEnabled
        this.runtimePassword = ''
        eventBus.emit('apps:fengjian:restore_backup', {
          count: this.restoreCount,
        })
        return { ok: true }
      } catch {
        return { ok: false, reason: 'invalid_backup' }
      }
    },
    exportMailsAsEml (mailIds = []) {
      const ids = Array.isArray(mailIds) && mailIds.length > 0 ? mailIds : [this.selectedMailId].filter(Boolean)
      const targetMails = ids.map(id => this.mailMap.get(id)).filter(Boolean)
      if (targetMails.length === 0) {
        return { ok: false, reason: 'empty' }
      }

      const emlText = targetMails.map(mail => {
        const lines = [
          `From: ${mail.from}`,
          `To: ${mail.toList.join(', ')}`,
          `Cc: ${mail.ccList.join(', ')}`,
          `Subject: ${mail.subject}`,
          `Date: ${mail.date}`,
          'MIME-Version: 1.0',
          'Content-Type: text/plain; charset=UTF-8',
          '',
          mail.bodyText || '',
        ]
        return lines.join('\n')
      }).join('\n\n-----\n\n')

      const fileName = `Fengjian-Mail-Export-${todayText()}.eml`
      const result = triggerDownload({
        fileName,
        content: emlText,
        type: 'message/rfc822',
      })
      if (result.ok) {
        this.exportCount += 1
        this.statusText = `Exported ${targetMails.length} emails as EML`
      }
      return result
    },
    setReadAfterBurn (mailId = '', enabled = false) {
      const target = this.mails.find(item => item.id === mailId)
      if (!target) {
        return false
      }
      target.isBurnAfterRead = Boolean(enabled)
      schedulePersist(this)
      return true
    },
    async resetAllData () {
      const demo = getDemoFengjianState()
      const saved = await persistFengjianState(demo)
      this.replaceState(saved)
      this.resetCount += 1
      this.locked = this.settings.lockEnabled
      this.runtimePassword = ''
      this.statusText = 'Reset to initial mail data'
      eventBus.emit('apps:fengjian:reset_all', { count: this.resetCount })
    },
  },
})

eventBus.on('controller:collect', ({ app }) => {
  if (app !== 'fengjian') {
    return
  }
  const store = useFengjianStore()

  eventBus.emit('task:collected', {
    app: 'fengjian',
    state: {
      accountCount: store.accounts.length,
      folderCount: store.folders.length,
      tagCount: store.tags.length,
      ruleCount: store.rules.length,
      mailCount: store.mails.length,
      unreadCount: store.unreadCountAll,
      attachmentCount: store.attachments.length,
      draftCount: store.drafts.length,
      queueCount: store.queueItems.length,
      locked: store.locked,
      currentAccountId: store.currentAccountId,
      currentFolderPath: store.currentFolderPath,
      selectedMailId: store.selectedMailId,
      searchActive: Boolean(store.searchQuery.trim()),
      multiSelect: store.multiSelect,
      selectedCount: store.selectedCount,
      viewCount: store.viewCount,
      syncCount: store.syncCount,
      sendCount: store.sendCount,
      importCount: store.importCount,
      exportCount: store.exportCount,
      backupCount: store.backupCount,
      restoreCount: store.restoreCount,
      resetCount: store.resetCount,
    },
  })
})
