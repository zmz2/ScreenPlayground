import { defineStore } from 'pinia'
import {
  createBook,
  fetchCommunityFeed,
  fetchLibrary,
  resetReadingMockSession,
} from '@/apps/reading-list/services/mockApi'
import { registerReadingTasks } from '@/apps/reading-list/services/tasks'
import { eventBus, RLController } from '@/shared/controller'
import { createSessionRng, pickByRng, randomInt, shuffleByRng } from '@/shared/utils/sessionRandom'

const sessionRng = createSessionRng()
registerReadingTasks(RLController)

const statusOptions = new Set(['todo', 'reading', 'done', 'paused', 'dnf'])
const paneOptions = new Set(['home', 'book', 'feed', 'sessions', 'history'])

function makeId (prefix = 'record') {
  return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2)}`
}

function clone (value) {
  return JSON.parse(JSON.stringify(value ?? null))
}

function nowText (ts = Date.now()) {
  return new Date(ts).toLocaleString('en-US', { hour12: false })
}

function clamp (value, min, max) {
  return Math.max(min, Math.min(max, Number(value) || 0))
}

function createBaseState () {
  return {
    sessionActive: false,
    booksAddedByUser: 0,
    readingStatusChangeCount: 0,
    progressUpdatedCount: 0,
    sessionsLoggedByUser: 0,
    quotesAddedByUser: 0,
    sessionTag: '',
    scenario: null,
    localModeMessage: '',
    deskNote: '',
    activePane: 'home',
    books: [],
    filter: 'all',
    search: '',
    tagFilter: 'all',
    sortBy: 'recent',
    activeId: '',
    sessions: [],
    quotes: [],
    actionHistory: [],
    activityFeed: [],
    lastActionText: '',
    restoredCount: 0,
    speeds: {},
    pinned: [],
    sessionTimer: {
      running: false,
      bookId: '',
      startedAt: 0,
      elapsedMs: 0,
    },
    loading: false,
    error: '',
    validationMessage: '',
    quoteValidationMessage: '',
    searchHitCount: 0,
    sessionResumeCount: 0,
    queueStrategy: 'priority',
    milestoneReachedCount: 0,
    sessionRecoveredCount: 0,
    duplicateQuoteCount: 0,
    paceTipViewedCount: 0,
    bulkStatusMoveCount: 0,
    goalMinutesWeekly: 120,
    queueScoreRuns: 0,
    quoteCollectionCount: 0,
    sessionRecoveryCount: 0,
    mergedBookCount: 0,
    insightsViewedCount: 0,
    etaViewedCount: 0,
    reviews: [],
    feedStream: [],
    feedViewedCount: 0,
    followingUserIds: [],
    markdownExportCount: 0,
    lastMarkdownExport: null,
    syncQueue: [],
    syncFlushCount: 0,
    syncConflictCount: 0,
    lastSyncedAt: '',
  }
}

function normalizeBook (item = {}, index = 0) {
  const totalPages = Math.max(80, Number(item.totalPages || 320))
  const progress = clamp(item.progress ?? Math.round((Number(item.pagesRead || 0) / totalPages) * 100), 0, 100)
  return {
    id: item.id || makeId('book'),
    title: String(item.title || 'Untitled Book'),
    author: String(item.author || 'Anonymous'),
    status: statusOptions.has(item.status) ? item.status : 'todo',
    rating: clamp(item.rating, 0, 5),
    progress,
    totalPages,
    pagesRead: Math.round((progress / 100) * totalPages),
    tags: Array.isArray(item.tags) ? item.tags.filter(Boolean).slice(0, 8) : [],
    priority: clamp(item.priority || index + 1, 1, 9),
    createdAt: Number(item.createdAt || Date.now() - index * 1000),
    summary: String(item.summary || 'No summary available.'),
    shelf: String(item.shelf || 'Reading Shelf'),
    reason: String(item.reason || 'Good fit to continue reading.'),
    nextStep: String(item.nextStep || 'Schedule your next reading session.'),
    coverTone: String(item.coverTone || '#d8c3a5'),
    spineTone: String(item.spineTone || '#6a4e42'),
    estimatedMinutes: Math.max(25, Number(item.estimatedMinutes || 120)),
    etaDays: Math.max(0, Number(item.etaDays || 0)),
    lastTouchedAt: String(item.lastTouchedAt || nowText()),
  }
}

function normalizeSession (item = {}, books = []) {
  const bookId = String(item.bookId || books[0]?.id || '')
  const book = books.find(entry => entry.id === bookId)
  return {
    id: item.id || makeId('session'),
    bookId,
    bookTitle: String(item.bookTitle || book?.title || 'Untitled Book'),
    minutes: Math.max(5, Number(item.minutes || 15)),
    note: String(item.note || ''),
    at: Number(item.at || Date.now()),
  }
}

function normalizeQuote (item = {}, books = []) {
  const bookId = String(item.bookId || books[0]?.id || '')
  const book = books.find(entry => entry.id === bookId)
  return {
    id: item.id || makeId('quote'),
    bookId,
    bookTitle: String(item.bookTitle || book?.title || 'Untitled Book'),
    text: String(item.text || ''),
    at: Number(item.at || Date.now()),
    tags: Array.isArray(item.tags) ? item.tags.filter(Boolean).slice(0, 6) : [],
    position: String(item.position || `Page ${Math.max(1, Number(book?.pagesRead || 0))}`),
  }
}

function normalizeFeedItem (item = {}, books = []) {
  const bookId = String(item.bookId || books[0]?.id || '')
  const book = books.find(entry => entry.id === bookId)
  return {
    id: item.id || makeId('feed'),
    type: String(item.type || 'review'),
    userId: String(item.userId || 'reader-demo'),
    userName: String(item.userName || 'Anonymous Reader'),
    bookId,
    bookTitle: String(item.bookTitle || book?.title || 'Untitled Book'),
    text: String(item.text || ''),
    rating: clamp(item.rating || 4, 1, 5),
    at: Number(item.at || Date.now()),
  }
}

function summarizeSnapshot (store = {}) {
  const book = (store.books || []).find(item => item.id === store.activeId) || store.books?.[0] || null
  return {
    pane: store.activePane || 'home',
    bookTitle: book?.title || 'No book selected',
    progress: Number(book?.progress || 0),
    weeklyMinutes: (store.sessions || []).reduce((sum, item) => sum + Number(item.minutes || 0), 0),
    sessionCount: Number(store.sessions?.length || 0),
    quoteCount: Number(store.quotes?.length || 0),
    reviewCount: Number(store.reviews?.length || 0),
  }
}

function serializeSnapshot (store) {
  return clone({
    sessionActive: store.sessionActive,
    sessionTag: store.sessionTag,
    scenario: store.scenario,
    localModeMessage: store.localModeMessage,
    deskNote: store.deskNote,
    activePane: store.activePane,
    books: store.books,
    filter: store.filter,
    search: store.search,
    tagFilter: store.tagFilter,
    sortBy: store.sortBy,
    activeId: store.activeId,
    sessions: store.sessions,
    quotes: store.quotes,
    speeds: store.speeds,
    pinned: store.pinned,
    sessionTimer: store.sessionTimer,
    validationMessage: store.validationMessage,
    quoteValidationMessage: store.quoteValidationMessage,
    searchHitCount: store.searchHitCount,
    sessionResumeCount: store.sessionResumeCount,
    queueStrategy: store.queueStrategy,
    milestoneReachedCount: store.milestoneReachedCount,
    sessionRecoveredCount: store.sessionRecoveredCount,
    duplicateQuoteCount: store.duplicateQuoteCount,
    paceTipViewedCount: store.paceTipViewedCount,
    bulkStatusMoveCount: store.bulkStatusMoveCount,
    goalMinutesWeekly: store.goalMinutesWeekly,
    queueScoreRuns: store.queueScoreRuns,
    quoteCollectionCount: store.quoteCollectionCount,
    sessionRecoveryCount: store.sessionRecoveryCount,
    mergedBookCount: store.mergedBookCount,
    insightsViewedCount: store.insightsViewedCount,
    etaViewedCount: store.etaViewedCount,
    reviews: store.reviews,
    feedStream: store.feedStream,
    feedViewedCount: store.feedViewedCount,
    followingUserIds: store.followingUserIds,
    markdownExportCount: store.markdownExportCount,
    lastMarkdownExport: store.lastMarkdownExport,
    syncQueue: store.syncQueue,
    syncFlushCount: store.syncFlushCount,
    syncConflictCount: store.syncConflictCount,
    lastSyncedAt: store.lastSyncedAt,
    activityFeed: store.activityFeed,
    lastActionText: store.lastActionText,
  })
}

function restoreSnapshot (store, snapshot = {}) {
  const source = clone(snapshot) || {}
  store.sessionActive = !!source.sessionActive
  store.sessionTag = String(source.sessionTag || '')
  store.scenario = source.scenario || null
  store.localModeMessage = String(source.localModeMessage || '')
  store.deskNote = String(source.deskNote || '')
  store.activePane = paneOptions.has(source.activePane) ? source.activePane : 'home'
  store.books = Array.isArray(source.books) ? source.books.map((item, index) => normalizeBook(item, index)) : []
  store.filter = String(source.filter || 'all')
  eventBus.emit('apps:reading-list:apply_rating_sort', { sort: 'apply_rating_sort', action: 'apply_rating_sort' })
  store.search = String(source.search || '')
  store.tagFilter = String(source.tagFilter || 'all')
  eventBus.emit('apps:reading-list:select_top_rated', { event: 'select_top_rated' })
  store.sortBy = String(source.sortBy || 'recent')
  eventBus.emit('apps:reading-list:sort_by_priority', { sort: 'sort_by_priority' })
  store.activeId = String(source.activeId || store.books[0]?.id || '')
  store.sessions = Array.isArray(source.sessions) ? source.sessions.map(item => normalizeSession(item, store.books)).sort((a, b) => b.at - a.at) : []
  eventBus.emit('apps:reading-list:apply_progress_strategy', { action: 'apply_progress_strategy' })
  store.quotes = Array.isArray(source.quotes) ? source.quotes.map(item => normalizeQuote(item, store.books)).sort((a, b) => b.at - a.at) : []
  store.speeds = source.speeds || {}
  store.pinned = Array.isArray(source.pinned) ? source.pinned : []
  store.sessionTimer = source.sessionTimer || { running: false, bookId: '', startedAt: 0, elapsedMs: 0 }
  store.validationMessage = String(source.validationMessage || '')
  store.quoteValidationMessage = String(source.quoteValidationMessage || '')
  store.searchHitCount = Number(source.searchHitCount || 0)
  store.sessionResumeCount = Number(source.sessionResumeCount || 0)
  store.queueStrategy = String(source.queueStrategy || 'priority')
  store.milestoneReachedCount = Number(source.milestoneReachedCount || 0)
  store.sessionRecoveredCount = Number(source.sessionRecoveredCount || 0)
  store.duplicateQuoteCount = Number(source.duplicateQuoteCount || 0)
  store.paceTipViewedCount = Number(source.paceTipViewedCount || 0)
  store.bulkStatusMoveCount = Number(source.bulkStatusMoveCount || 0)
  store.goalMinutesWeekly = Number(source.goalMinutesWeekly || 120)
  store.queueScoreRuns = Number(source.queueScoreRuns || 0)
  store.quoteCollectionCount = Number(source.quoteCollectionCount || 0)
  store.sessionRecoveryCount = Number(source.sessionRecoveryCount || 0)
  store.mergedBookCount = Number(source.mergedBookCount || 0)
  store.insightsViewedCount = Number(source.insightsViewedCount || 0)
  store.etaViewedCount = Number(source.etaViewedCount || 0)
  store.reviews = Array.isArray(source.reviews) ? source.reviews : []
  store.feedStream = Array.isArray(source.feedStream) ? source.feedStream.map(item => normalizeFeedItem(item, store.books)).sort((a, b) => b.at - a.at) : []
  store.feedViewedCount = Number(source.feedViewedCount || 0)
  store.followingUserIds = Array.isArray(source.followingUserIds) ? source.followingUserIds : []
  store.markdownExportCount = Number(source.markdownExportCount || 0)
  store.lastMarkdownExport = source.lastMarkdownExport || null
  store.syncQueue = Array.isArray(source.syncQueue) ? source.syncQueue : []
  store.syncFlushCount = Number(source.syncFlushCount || 0)
  store.syncConflictCount = Number(source.syncConflictCount || 0)
  store.lastSyncedAt = String(source.lastSyncedAt || '')
  store.activityFeed = Array.isArray(source.activityFeed) ? source.activityFeed : []
  store.lastActionText = String(source.lastActionText || '')
}

function pushActivity (store, text, tone = 'info') {
  store.activityFeed = [
    { id: makeId('reading-feed'), time: nowText(), text, tone },
    ...(store.activityFeed || []),
  ].slice(0, 14)
}

function recordHistory (store, { reason = '', title = '', detail = '', pane = 'home' } = {}) {
  const entry = {
    id: makeId('reading-history'),
    reason,
    title,
    detail,
    pane,
    createdAt: nowText(),
    summary: summarizeSnapshot(store),
    state: serializeSnapshot(store),
  }
  store.actionHistory = [entry, ...(store.actionHistory || [])].slice(0, 28)
  return entry
}

function buildPayload (libraryData = {}, feedData = {}) {
  const books = Array.isArray(libraryData.books) ? libraryData.books.map((item, index) => normalizeBook(item, index)) : []
  const sessions = Array.isArray(libraryData.sessions)
    ? libraryData.sessions.map(item => normalizeSession(item, books)).sort((a, b) => b.at - a.at)
    : []
  const quotes = Array.isArray(libraryData.quotes)
    ? libraryData.quotes.map(item => normalizeQuote(item, books)).sort((a, b) => b.at - a.at)
    : []
  const sessionMeta = libraryData.sessionMeta || {}
  const scenario = {
    label: String(sessionMeta.scenarioLabel || 'Today\'s Reading'),
    tone: String(sessionMeta.tone || 'Focus on the connection between sessions, quotes, and reviews.'),
  }
  return {
    sessionTag: String(sessionMeta.sessionTag || `Reading Session ${randomInt(10, 99, sessionRng)}`),
    scenario,
    localModeMessage: String(sessionMeta.localModeMessage || 'Your shelf and progress are automatically saved in this browser.'),
    deskNote: String(sessionMeta.deskNote || 'Your shelf is ready. Start with a book you are currently reading.'),
    books,
    sessions,
    quotes,
    feedStream: Array.isArray(feedData.items)
      ? feedData.items.map(item => normalizeFeedItem(item, books)).sort((a, b) => b.at - a.at)
      : [],
    activeId: books[0]?.id || '',
  }
}

let addBookTimer = null

export const useReadingStore = defineStore('reading-list-app', {
  state: () => createBaseState(),
  getters: {
    filteredBooks: state => {
      const keyword = state.search.trim().toLowerCase()
      const base = state.books.filter(book => {
        const matchesStatus = state.filter === 'all' || book.status === state.filter
        const matchesSearch = !keyword || book.title.toLowerCase().includes(keyword) || book.author.toLowerCase().includes(keyword)
        const matchesTag = state.tagFilter === 'all' || (book.tags || []).includes(state.tagFilter)
        return matchesStatus && matchesSearch && matchesTag
      })
      if (state.sortBy === 'rating') {
        return [...base].sort((a, b) => (b.rating || 0) - (a.rating || 0))
      }
      if (state.sortBy === 'progress') {
        return [...base].sort((a, b) => (b.progress || 0) - (a.progress || 0))
      }
      if (state.sortBy === 'priority') {
        return [...base].sort((a, b) => (a.priority || 9) - (b.priority || 9))
      }
      return [...base].sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
    },
    doneCount: state => state.books.filter(item => item.status === 'done').length,
    dnfCount: state => state.books.filter(item => item.status === 'dnf').length,
    readingCount: state => state.books.filter(item => item.status === 'reading').length,
    quoteCount: state => state.quotes.length,
    reviewCount: state => state.reviews.length,
    feedCount: state => state.feedStream.length,
    historyCount: state => state.actionHistory.length,
    activeBook: state => state.books.find(item => item.id === state.activeId) || state.books[0] || null,
    pinnedList: state => state.books.filter(item => state.pinned.includes(item.id)),
    eta (state) {
      const book = state.books.find(item => item.id === state.activeId)
      if (!book) {
        return null
      }
      const speed = state.speeds[book.id] || 220
      const remainingWords = Math.max(0, 50_000 * (1 - (book.progress || 0) / 100))
      return Math.ceil(remainingWords / speed)
    },
    weeklyMinutes (state) {
      const now = Date.now()
      const weekMs = 7 * 24 * 60 * 60 * 1000
      return state.sessions
        .filter(item => now - item.at <= weekMs)
        .reduce((sum, item) => sum + Number(item.minutes || 0), 0)
    },
    weeklyGoalProgress () {
      return Math.min(100, Math.round((this.weeklyMinutes / Math.max(30, this.goalMinutesWeekly)) * 100))
    },
    sessionCount: state => state.sessions.length,
    queueTop (state) {
      const sorted = [...state.books].sort((a, b) => (a.priority || 9) - (b.priority || 9))
      return sorted[0]?.title || ''
    },
    quoteTagCount: state => state.quotes.reduce((sum, item) => sum + (item.tags?.length || 0), 0),
    activeBookEtaDate (state) {
      const book = state.books.find(item => item.id === state.activeId)
      if (!book || !book.etaDays) {
        return ''
      }
      const date = new Date()
      date.setDate(date.getDate() + Number(book.etaDays || 0))
      return date.toISOString().slice(0, 10)
    },
    currentRecommendation (state) {
      const prioritized = [...state.books].sort((a, b) => {
        const aScore = (a.status === 'reading' ? 20 : 0) + (10 - Number(a.priority || 5)) + Number(a.progress || 0) / 20
        const bScore = (b.status === 'reading' ? 20 : 0) + (10 - Number(b.priority || 5)) + Number(b.progress || 0) / 20
        return bScore - aScore
      })
      return prioritized[0] || null
    },
    dailyReviewQuote (state) {
      return state.quotes[0] || null
    },
    collectState (state) {
      return {
        sessionTag: state.sessionTag,
        pane: state.activePane,
        activeBookId: state.activeId,
        readingCount: state.books.filter(item => item.status === 'reading').length,
        total: state.books.length,
        weeklyMinutes: state.sessions.reduce((sum, item) => sum + Number(item.minutes || 0), 0),
        sessionCount: state.sessions.length,
        quoteCount: state.quotes.length,
        reviewCount: state.reviews.length,
        feedCount: state.feedStream.length,
        historyCount: state.actionHistory.length,
        restoredCount: state.restoredCount,
        syncQueueLength: state.syncQueue.length,
      }
    },
  },
  actions: {
    async startSession ({ force = false } = {}) {
      if (this.sessionActive && !force && this.books.length > 0) {
        return this.books
      }
      resetReadingMockSession()
      await this.reset()
      this.sessionActive = true
      return this.books
    },
    endSession () {
      this.sessionActive = false
      this.activePane = 'home'
    },
    setActivePane (pane = 'home') {
      this.activePane = paneOptions.has(pane) ? pane : 'home'
    },
    async loadLibrary () {
      this.loading = true
      this.error = ''
      try {
        const [libraryData, feedData] = await Promise.all([
          fetchLibrary(),
          fetchCommunityFeed().catch(() => ({ items: [] })),
        ])
        const payload = buildPayload(libraryData, feedData)
        this.sessionTag = payload.sessionTag
        this.scenario = payload.scenario
        this.localModeMessage = payload.localModeMessage
        this.deskNote = payload.deskNote
        this.books = payload.books
        this.sessions = payload.sessions
        this.quotes = payload.quotes
        this.feedStream = payload.feedStream
        this.activeId = payload.activeId
        this.speeds = Object.fromEntries(payload.books.slice(0, 4).map(item => [item.id, 180 + Math.round(Math.random() * 140)]))
        this.reviews = []
        this.lastActionText = `Loaded "${payload.scenario.label}". Current recommendation: continue with "${payload.books[0]?.title || 'next book'}".`
        this.activityFeed = [
          {
            id: makeId('reading-feed'),
            time: nowText(),
            tone: 'info',
            text: `${payload.deskNote}`,
          },
        ]
      } catch {
        this.error = 'Failed to load shelf. Please try again later.'
      } finally {
        this.loading = false
      }
    },
    async reset () {
      Object.assign(this, createBaseState())
      await this.loadLibrary()
      this.sessionActive = true
    },
    async rebuildWorkspace () {
      await this.startSession({ force: true })
    },
    saveCheckpoint (pane = '') {
      recordHistory(this, {
        reason: 'manual-checkpoint',
        title: `Reading Record: ${this.activeBook?.title || 'Reading Shelf'}`,
        detail: 'Saving current shelf, sessions, quotes, and activity for later resume.',
        pane: pane || this.activePane,
      })
      this.lastActionText = 'Current reading state saved. Continue with sessions, quotes, and reviews.'
      pushActivity(this, this.lastActionText, 'success')
      return true
    },
    restoreAction (snapshotId = '') {
      const entry = this.actionHistory.find(item => item.id === snapshotId) || this.actionHistory[0]
      if (!entry) {
        return 'home'
      }
      restoreSnapshot(this, entry.state)
      this.restoredCount += 1
      this.lastActionText = `Restored: ${entry.title}`
      pushActivity(this, this.lastActionText, 'success')
      eventBus.emit('apps:reading-list:restore_action', {
        snapshotId: entry.id,
        pane: entry.pane,
        restoredCount: this.restoredCount,
      })
      return entry.pane || 'home'
    },
    restoreLatestAction () {
      return this.restoreAction(this.actionHistory[0]?.id || '')
    },
    async addBook ({ title, author = 'Anonymous', status = 'todo' }) {
      if (addBookTimer) {
        return false
      }
      addBookTimer = setTimeout(() => {
        addBookTimer = null
      }, 800)
      const cleanTitle = String(title || '').trim()
      if (!cleanTitle) {
        this.validationMessage = 'Book title cannot be empty.'
        eventBus.emit('apps:reading-list:validation_error', { field: 'title', reason: 'required' })
        return false
      }
      const duplicateTitle = this.books.some(item => item.title.toLowerCase() === cleanTitle.toLowerCase())
      recordHistory(this, {
        reason: 'add-book',
        title: `Adding book: ${cleanTitle}`,
        detail: 'About to add this book to the current shelf.',
        pane: this.activePane,
      })
      const book = await createBook({ title: cleanTitle, author, status }).catch(() => null)
      if (!book) {
        return false
      }
      const normalized = normalizeBook(book, this.books.length)
      this.books.unshift(normalized)
      this.activeId = normalized.id
      this.booksAddedByUser += 1
      this.validationMessage = ''
      this.lastActionText = `"${normalized.title}" has been added. Continue with sessions and quotes.`
      pushActivity(this, this.lastActionText, 'success')
      eventBus.emit('apps:reading-list:open_add_book_form', { title: cleanTitle })
      eventBus.emit('apps:reading-list:add_book', { id: normalized.id, title: normalized.title })
      if (duplicateTitle) {
        eventBus.emit('apps:reading-list:create_intentional_duplicates', { title: normalized.title })
      }
      this.queueSyncOp('create_book', { id: normalized.id, title: normalized.title })
      return true
    },
    updateStatus (id, status, meta = {}) {
      const book = this.books.find(item => item.id === id)
      if (!book || !statusOptions.has(status) || book.status === status) {
        return
      }
      if (meta.record !== false) {
        recordHistory(this, {
          reason: 'update-status',
          title: `Before status change: ${book.title}`,
          detail: `About to change book status from ${book.status} to ${status}.`,
          pane: this.activePane,
        })
      }
      book.status = status
      if (status === 'done') {
        book.progress = 100
        book.pagesRead = book.totalPages
      }
      if (status === 'reading' && book.progress <= 0) {
        book.progress = 10
        book.pagesRead = Math.round(book.totalPages * 0.1)
      }
      book.lastTouchedAt = nowText()
      this.readingStatusChangeCount += 1
      this.lastActionText = `"${book.title}" marked as ${status === 'reading' ? 'Reading' : status === 'done' ? 'Done' : status === 'paused' ? 'Paused' : status === 'dnf' ? 'DNF' : 'To Read'}.`
      pushActivity(this, this.lastActionText)
      eventBus.emit('apps:reading-list:update_status', { id, status, title: book.title })
      if (status === 'done') {
        eventBus.emit('apps:reading-list:mark_book_done', { id, title: book.title })
      }
      this.queueSyncOp('update_status', { bookId: id, status })
    },
    setStatusDNF (id) {
      this.updateStatus(id, 'dnf')
      eventBus.emit('apps:reading-list:set_status_dnf', { id, title: this.books.find(item => item.id === id)?.title || '' })
    },
    rateBook (id, rating = 0, meta = {}) {
      const book = this.books.find(item => item.id === id)
      if (!book) {
        return
      }
      const score = Math.max(0, Math.min(5, Number(rating) || 0))
      if (score === book.rating) {
        return
      }
      if (meta.record !== false) {
        recordHistory(this, {
          reason: 'rate-book',
          title: `Before rating: ${book.title}`,
          detail: `About to change rating to ${score} stars.`,
          pane: this.activePane,
        })
      }
      book.rating = score
      book.lastTouchedAt = nowText()
      this.lastActionText = `"${book.title}" rating updated to ${score} stars.`
      pushActivity(this, this.lastActionText)
      eventBus.emit('apps:reading-list:rate_book', { id, rating: score, title: book.title })
    },
    updateProgress (id, progress = 0, meta = {}) {
      const book = this.books.find(item => item.id === id)
      if (!book) {
        return
      }
      const before = Number(book.progress || 0)
      const value = Math.max(0, Math.min(100, Number(progress) || 0))
      if (before === value) {
        return
      }
      if (meta.record !== false) {
        recordHistory(this, {
          reason: 'update-progress',
          title: `Before progress update: ${book.title}`,
          detail: `About to change reading progress from ${before}% to ${value}%.`,
          pane: this.activePane,
        })
      }
      book.progress = value
      if (value === 100) {
        book.status = 'done'
      } else if (value > 0 && book.status === 'todo') {
        book.status = 'reading'
      }
      const milestones = [25, 50, 75, 100]
      const reached = milestones.find(point => before < point && value >= point)
      book.pagesRead = Math.round((value / 100) * book.totalPages)
      book.lastTouchedAt = nowText()
      this.progressUpdatedCount += 1
      if (reached) {
        this.milestoneReachedCount += 1
        eventBus.emit('apps:reading-list:reach_milestone', {
          id,
          milestone: reached,
          count: this.milestoneReachedCount,
        })
      }
      this.lastActionText = `"${book.title}" progress updated to ${value}%.`
      pushActivity(this, this.lastActionText)
      eventBus.emit('apps:reading-list:update_progress', { id, progress: value, title: book.title })
      if (value > before) {
        eventBus.emit('apps:reading-list:verify_progress_increased', { id, before, progress: value })
      }
      if (value === 100 && before < 100) {
        eventBus.emit('apps:reading-list:complete_book', { id, title: book.title })
        eventBus.emit('apps:reading-list:mark_book_done', { id, title: book.title })
      }
      if (meta.queue !== false) {
        this.queueSyncOp('update_progress', { bookId: id, progress: value })
      }
    },
    updatePagesDelta (id, delta = 0) {
      const book = this.books.find(item => item.id === id)
      if (!book) {
        return 0
      }
      recordHistory(this, {
        reason: 'update-pages',
        title: `Before page update: ${book.title}`,
        detail: `About to record ${delta} pages of reading progress.`,
        pane: this.activePane,
      })
      const totalPages = Math.max(80, Number(book.totalPages || 320))
      const nextPages = Math.min(totalPages, Math.max(0, Number(book.pagesRead || 0) + Number(delta || 0)))
      const nextProgress = Math.min(100, Math.round((nextPages / totalPages) * 100))
      book.pagesRead = nextPages
      this.updateProgress(id, nextProgress, { record: false })
      this.lastActionText = `"${book.title}": recorded ${Math.max(0, Number(delta || 0))} pages, now at ${nextProgress}%.`
      pushActivity(this, this.lastActionText, 'success')
      eventBus.emit('apps:reading-list:update_pages_delta', {
        id,
        delta: Number(delta || 0),
        pagesRead: nextPages,
        progress: nextProgress,
      })
      return nextPages
    },
    setTag (id, tags = []) {
      const book = this.books.find(item => item.id === id)
      if (!book) {
        return
      }
      book.tags = (tags || []).filter(tag => tag && tag !== 'all').slice(0, 6)
      this.lastActionText = `"${book.title}" tags updated.`
      eventBus.emit('apps:reading-list:update_tags', { id, tags: book.tags, title: book.title })
    },
    setTagFilter (tag = 'all') {
      this.tagFilter = tag || 'all'
      eventBus.emit('apps:reading-list:set_tag_filter', { tag: this.tagFilter })
    },
    setSort (sortBy = 'recent') {
      this.sortBy = sortBy
      eventBus.emit('apps:reading-list:set_sort', { sortBy })
      if (sortBy === 'rating') {
        eventBus.emit('apps:reading-list:apply_rating_sort', { sortBy })
      }
      if (sortBy === 'priority') {
        eventBus.emit('apps:reading-list:sort_by_priority', { sortBy })
      }
    },
    setFilter (filter = 'all') {
      this.filter = filter || 'all'
      eventBus.emit('apps:reading-list:open_filter_menu', { filter: this.filter })
      eventBus.emit('apps:reading-list:apply_status_filter', { filter: this.filter })
      if (this.filter === 'todo') {
        eventBus.emit('apps:reading-list:identify_todo_books', { count: this.books.filter(item => item.status === 'todo').length })
      }
      if (this.filter === 'reading') {
        eventBus.emit('apps:reading-list:identify_reading_books', { count: this.books.filter(item => item.status === 'reading').length })
      }
    },
    setSearch (value) {
      this.search = value || ''
      const keyword = this.search.trim().toLowerCase()
      const hits = keyword
        ? this.books.filter(item => item.title.toLowerCase().includes(keyword) || item.author.toLowerCase().includes(keyword)).length
        : this.books.length
      this.searchHitCount = hits
      eventBus.emit('apps:reading-list:search_books', {
        keyword: this.search,
        hits,
      })
      eventBus.emit('apps:reading-list:focus_search_bar', { keyword: this.search })
      eventBus.emit('apps:reading-list:perform_search', { action: 'search' })
    },
    setActive (id) {
      if (!this.books.some(item => item.id === id)) {
        return
      }
      this.activeId = id
      const book = this.books.find(item => item.id === id)
      this.lastActionText = `Switched to "${book?.title || 'current book'}".`
      eventBus.emit('apps:reading-list:set_active', { id })
      eventBus.emit('apps:reading-list:open_book_detail', { id })
      eventBus.emit('apps:reading-list:select_book', { id })
      eventBus.emit('apps:reading-list:select_active_book', { id })
      eventBus.emit('apps:reading-list:select_timer_book', { id })
      const progresses = this.books.map(item => Number(item.progress || 0))
      const minProgress = Math.min(...progresses)
      const maxProgress = Math.max(...progresses)
      if (Number(book?.progress || 0) === minProgress) {
        eventBus.emit('apps:reading-list:select_least_progressed', { id, progress: book.progress })
        eventBus.emit('apps:reading-list:select_lowest_progress', { id, progress: book.progress })
      }
      if (Number(book?.progress || 0) === maxProgress) {
        eventBus.emit('apps:reading-list:identify_most_progressed', { id, progress: book.progress })
        if (book.status !== 'done' || Number(book.progress || 0) < 100) {
          eventBus.emit('apps:reading-list:identify_most_progressed_undone', { id, progress: book.progress })
        }
      }
    },
    setPriority (id, priority) {
      const book = this.books.find(item => item.id === id)
      if (!book) {
        return
      }
      const value = Math.max(1, Math.min(9, Number(priority) || 5))
      if (value === book.priority) {
        return
      }
      recordHistory(this, {
        reason: 'set-priority',
        title: `Before priority change: ${book.title}`,
        detail: `About to change priority to P${value}.`,
        pane: this.activePane,
      })
      book.priority = value
      book.lastTouchedAt = nowText()
      this.lastActionText = `"${book.title}" priority changed to P${value}.`
      pushActivity(this, this.lastActionText)
      eventBus.emit('apps:reading-list:set_priority', { id, priority: value })
    },
    logSession (minutes = 15, note = '') {
      const book = this.activeBook
      if (!book) {
        return
      }
      recordHistory(this, {
        reason: 'log-session',
        title: `Before session: ${book.title}`,
        detail: 'About to record a new reading session and sync progress with weekly stats.',
        pane: this.activePane,
      })
      const record = {
        id: makeId('session'),
        bookId: book.id,
        bookTitle: book.title,
        minutes: Math.max(5, Number(minutes) || 0),
        note: String(note || '').trim(),
        at: Date.now(),
      }
      this.sessions.unshift(record)
      this.updateProgress(book.id, Math.min(100, (book.progress || 0) + Math.min(record.minutes, 40)), { record: false })
      book.lastTouchedAt = nowText(record.at)
      this.sessionsLoggedByUser += 1
      this.lastActionText = `${record.minutes} minute reading session recorded for "${book.title}".`
      pushActivity(this, this.lastActionText, 'success')
      this.queueSyncOp('log_session', { bookId: book.id, sessionId: record.id, minutes: record.minutes })
      eventBus.emit('apps:reading-list:log_session', { id: record.id, bookId: book.id, minutes: record.minutes })
      eventBus.emit('apps:reading-list:log_reading_session', { id: record.id, bookId: book.id, minutes: record.minutes })
      const bookSessionCount = this.sessions.filter(item => item.bookId === book.id).length
      if (bookSessionCount === 1) {
        eventBus.emit('apps:reading-list:log_session_for_first', { bookId: book.id, minutes: record.minutes })
      }
      if (bookSessionCount >= 2) {
        eventBus.emit('apps:reading-list:log_multiple_sessions', { bookId: book.id, count: bookSessionCount })
      }
      if (this.quotes.some(item => item.bookId === book.id)) {
        eventBus.emit('apps:reading-list:sessions_and_quote', { bookId: book.id, sessions: bookSessionCount })
      }
    },
    startSessionTimer (bookId) {
      const targetId = bookId || this.activeBook?.id
      if (!targetId || this.sessionTimer.running) {
        return false
      }
      this.sessionTimer = {
        running: true,
        bookId: targetId,
        startedAt: Date.now(),
        elapsedMs: 0,
      }
      this.lastActionText = 'Reading timer started.'
      eventBus.emit('apps:reading-list:select_timer_book', { bookId: targetId })
      eventBus.emit('apps:reading-list:start_session_timer', { bookId: targetId })
      return true
    },
    resumeSession (bookId) {
      if (this.sessionTimer.running || !this.sessionTimer.bookId) {
        return false
      }
      const target = bookId || this.sessionTimer.bookId
      this.sessionTimer = {
        ...this.sessionTimer,
        running: true,
        bookId: target,
        startedAt: Date.now(),
      }
      this.sessionResumeCount += 1
      this.sessionRecoveredCount += 1
      this.sessionRecoveryCount += 1
      this.lastActionText = 'Resumed the previously interrupted reading timer.'
      eventBus.emit('apps:reading-list:resume_session', { bookId: target })
      eventBus.emit('apps:reading-list:recover_last_session', {
        bookId: target,
        count: this.sessionRecoveredCount,
      })
      eventBus.emit('apps:reading-list:recover_interrupted_session', {
        bookId: target,
        count: this.sessionRecoveryCount,
      })
      return true
    },
    pauseSessionTimer () {
      if (!this.sessionTimer.running) {
        return false
      }
      const elapsed = Date.now() - this.sessionTimer.startedAt
      this.sessionTimer = {
        ...this.sessionTimer,
        running: false,
        elapsedMs: this.sessionTimer.elapsedMs + elapsed,
      }
      this.lastActionText = 'Reading timer paused.'
      eventBus.emit('apps:reading-list:pause_session_timer', { bookId: this.sessionTimer.bookId })
      return true
    },
    finishSessionTimer (note = '') {
      if (!this.sessionTimer.bookId) {
        return 0
      }
      const elapsed = this.sessionTimer.running ? Date.now() - this.sessionTimer.startedAt : 0
      const totalMs = this.sessionTimer.elapsedMs + elapsed
      const minutes = Math.max(1, Math.round(totalMs / 60_000))
      this.logSession(minutes, note)
      eventBus.emit('apps:reading-list:finish_session_timer', { bookId: this.sessionTimer.bookId, minutes })
      this.sessionTimer = { running: false, bookId: '', startedAt: 0, elapsedMs: 0 }
      return minutes
    },
    addQuote (text) {
      const book = this.activeBook
      if (!book || !text?.trim()) {
        this.quoteValidationMessage = 'Quote content cannot be empty.'
        eventBus.emit('apps:reading-list:validation_error', { field: 'quote', reason: 'required' })
        return
      }
      this.quoteValidationMessage = ''
      recordHistory(this, {
        reason: 'add-quote',
        title: `Before quote: ${book.title}`,
        detail: 'About to add a new quote tied to the current reading position.',
        pane: this.activePane,
      })
      const clean = text.trim()
      const duplicated = this.quotes.some(item => item.bookId === book.id && String(item.text || '').trim() === clean)
      if (duplicated) {
        this.duplicateQuoteCount += 1
        eventBus.emit('apps:reading-list:detect_quote_duplicate', {
          bookId: book.id,
          count: this.duplicateQuoteCount,
        })
      }
      const quote = {
        id: makeId('quote'),
        bookId: book.id,
        bookTitle: book.title,
        text: clean,
        at: Date.now(),
        tags: [],
        position: `Page ${Math.max(1, Number(book.pagesRead || 0))}`,
      }
      this.quotes.unshift(quote)
      this.queueSyncOp('add_quote', { bookId: book.id, quoteId: quote.id })
      this.quotesAddedByUser += 1
      this.lastActionText = `1 quote saved for "${book.title}".`
      pushActivity(this, this.lastActionText, 'success')
      eventBus.emit('apps:reading-list:focus_quote_input', { bookId: book.id })
      eventBus.emit('apps:reading-list:add_quote', { id: quote.id, bookId: book.id })
      eventBus.emit('apps:reading-list:add_quote_at_milestone', { action: 'add_quote_at_milestone' })
      if (this.sessions.some(item => item.bookId === book.id)) {
        eventBus.emit('apps:reading-list:sessions_and_quote', { bookId: book.id, quoteId: quote.id })
      }
    },
    applyQueueStrategy (strategy = 'priority') {
      this.queueStrategy = strategy
      if (strategy === 'progress') {
        this.books = [...this.books].sort((a, b) => (a.progress || 0) - (b.progress || 0))
      } else if (strategy === 'duration') {
        this.books = [...this.books].sort((a, b) => (a.estimatedMinutes || 60) - (b.estimatedMinutes || 60))
      } else {
        this.books = [...this.books].sort((a, b) => (a.priority || 9) - (b.priority || 9))
      }
      this.lastActionText = `Shelf sort strategy changed: ${strategy === 'progress' ? 'Progress First' : (strategy === 'duration' ? 'Duration First' : 'Priority First')}.`
      eventBus.emit('apps:reading-list:apply_queue_strategy', { strategy })
      if (strategy === 'progress') {
        eventBus.emit('apps:reading-list:apply_progress_strategy', { strategy })
      }
    },
    setReadingGoal (minutes = 120) {
      this.goalMinutesWeekly = Math.max(30, Number(minutes) || 120)
      eventBus.emit('apps:reading-list:set_reading_goal', {
        minutes: this.goalMinutesWeekly,
      })
      eventBus.emit('apps:reading-list:check_goal_progress', {
        minutes: this.goalMinutesWeekly,
        weeklyMinutes: this.weeklyMinutes,
      })
      return this.goalMinutesWeekly
    },
    applyQueueScore () {
      this.books = [...this.books].sort((a, b) => {
        const scoreA = (10 - Number(a.priority || 5)) + Number(a.progress || 0) / 20 + (a.status === 'reading' ? 8 : 0)
        const scoreB = (10 - Number(b.priority || 5)) + Number(b.progress || 0) / 20 + (b.status === 'reading' ? 8 : 0)
        return scoreB - scoreA
      })
      this.queueScoreRuns += 1
      this.lastActionText = 'Shelf reordered by reading value.'
      eventBus.emit('apps:reading-list:apply_queue_score', {
        count: this.queueScoreRuns,
      })
      return this.queueScoreRuns
    },
    saveQuoteCollection () {
      const count = this.quotes.filter(item => item.bookId === this.activeId).length
      this.quoteCollectionCount += count > 0 ? 1 : 0
      this.lastActionText = count > 0 ? `Quote collection organized for "${this.activeBook?.title || 'current book'}".` : 'No quotes available to organize for the current book.'
      eventBus.emit('apps:reading-list:save_quote_collection', {
        bookId: this.activeId,
        quotes: count,
        count: this.quoteCollectionCount,
      })
      return count
    },
    mergeDuplicateBook () {
      const seen = new Map()
      let merged = 0
      this.books = this.books.filter(book => {
        const key = `${book.title || ''}|${book.author || ''}`.toLowerCase()
        if (!seen.has(key)) {
          seen.set(key, true)
          return true
        }
        merged += 1
        return false
      })
      this.mergedBookCount += merged
      this.lastActionText = merged > 0 ? `${merged} duplicate books merged.` : 'No duplicate books found on the shelf.'
      eventBus.emit('apps:reading-list:merge_duplicate_book', {
        merged,
        count: this.mergedBookCount,
      })
      eventBus.emit('apps:reading-list:merge_initial_duplicates', {
        merged,
        count: this.mergedBookCount,
      })
      eventBus.emit('apps:reading-list:merge_created_duplicates', {
        merged,
        count: this.mergedBookCount,
      })
      return merged
    },
    viewMonthInsights () {
      this.insightsViewedCount += 1
      this.lastActionText = 'Monthly reading insights opened.'
      eventBus.emit('apps:reading-list:view_month_insights', {
        count: this.insightsViewedCount,
        weeklyMinutes: this.weeklyMinutes,
      })
      eventBus.emit('apps:reading-list:view_insights', {
        count: this.insightsViewedCount,
        weeklyMinutes: this.weeklyMinutes,
      })
      return this.insightsViewedCount
    },
    viewReadingPaceTip () {
      const id = this.activeId
      const speed = Number(this.speeds[id] || 220)
      let tip = 'Pace is steady — keep it up.'
      if (speed < 140) {
        tip = 'Reading pace is slow — try shorter sessions with more frequency.'
      } else if (speed > 360) {
        tip = 'Reading pace is fast — try adding more quotes and retelling.'
      }
      this.paceTipViewedCount += 1
      this.lastActionText = tip
      eventBus.emit('apps:reading-list:view_reading_pace_tip', {
        id,
        speed,
        tip,
        count: this.paceTipViewedCount,
      })
      return tip
    },
    bulkMoveStatus (ids = [], status = 'reading') {
      const targets = this.books.filter(item => ids.includes(item.id))
      if (targets.length === 0 || !statusOptions.has(status)) {
        return 0
      }
      recordHistory(this, {
        reason: 'bulk-move',
        title: `Before bulk move: ${targets.length} books`,
        detail: `About to bulk move ${targets.length} books to ${status}.`,
        pane: this.activePane,
      })
      for (const item of targets) {
        item.status = status
        if (status === 'done') {
          item.progress = 100
          item.pagesRead = item.totalPages
        }
        if (status === 'reading' && item.progress <= 0) {
          item.progress = 10
          item.pagesRead = Math.round(item.totalPages * 0.1)
        }
      }
      this.bulkStatusMoveCount += targets.length
      this.lastActionText = `Bulk moved ${targets.length} books to ${status === 'reading' ? 'Reading' : (status === 'done' ? 'Done' : status)}.`
      pushActivity(this, this.lastActionText, 'success')
      eventBus.emit('apps:reading-list:bulk_move_status', {
        status,
        count: targets.length,
      })
      if (status === 'reading') {
        eventBus.emit('apps:reading-list:identify_reading_books', {
          count: this.books.filter(item => item.status === 'reading').length,
        })
        eventBus.emit('apps:reading-list:bulk_move_to_reading', {
          status,
          count: targets.length,
        })
      }
      return targets.length
    },
    tagQuote (id, tags = []) {
      const quote = this.quotes.find(item => item.id === id)
      if (!quote) {
        return
      }
      quote.tags = (tags || []).filter(Boolean).slice(0, 4)
      this.lastActionText = 'Quote tags updated.'
      eventBus.emit('apps:reading-list:tag_quote', { id, count: quote.tags.length })
      if (this.pinned.includes(quote.bookId)) {
        eventBus.emit('apps:reading-list:tag_and_pin', { id, bookId: quote.bookId, count: quote.tags.length })
      }
      this.queueSyncOp('tag_quote', { bookId: quote.bookId, quoteId: id, count: quote.tags.length })
    },
    setSpeed (bookId, speed) {
      const value = Math.max(50, Math.min(600, Number(speed) || 200))
      this.speeds = { ...this.speeds, [bookId]: value }
      const book = this.books.find(item => item.id === bookId)
      this.lastActionText = `"${book?.title || 'Current book'}" speed set to ${value} words/minute.`
      eventBus.emit('apps:reading-list:set_speed', { id: bookId, speed: value })
    },
    togglePin (bookId) {
      const list = [...this.pinned]
      const index = list.indexOf(bookId)
      if (index === -1) {
        list.push(bookId)
      } else {
        list.splice(index, 1)
      }
      this.pinned = list
      const book = this.books.find(item => item.id === bookId)
      this.lastActionText = list.includes(bookId) ? `"${book?.title || 'Current book'}" pinned.` : `"${book?.title || 'Current book'}" unpinned.`
      eventBus.emit('apps:reading-list:pin', { id: bookId, pinned: list.includes(bookId) })
      if (list.includes(bookId) && this.quotes.some(item => item.bookId === bookId && item.tags?.length)) {
        eventBus.emit('apps:reading-list:tag_and_pin', { bookId })
      }
    },
    viewEta (bookId = '') {
      const id = bookId || this.activeId
      const book = this.books.find(item => item.id === id)
      if (!book) {
        return 0
      }
      const totalPages = Math.max(80, Number(book.totalPages || 320))
      const readPages = Math.max(0, Number(book.pagesRead || 0))
      const speed = Math.max(60, Number(this.speeds[id] || 220))
      const pagesPerHour = Math.max(5, speed / 8)
      const remainingPages = Math.max(0, totalPages - readPages)
      const etaDays = Math.ceil(remainingPages / Math.max(1, pagesPerHour * 1.5))
      book.etaDays = etaDays
      this.etaViewedCount += 1
      this.lastActionText = `Estimated ${etaDays} days to finish "${book.title}".`
      eventBus.emit('apps:reading-list:view_eta', {
        bookId: id,
        etaDays,
        remainingPages,
        count: this.etaViewedCount,
      })
      return etaDays
    },
    postReview (bookId = '', payload = {}) {
      const id = bookId || this.activeId
      const book = this.books.find(item => item.id === id)
      if (!book) {
        return null
      }
      const content = String(payload.content || '').trim()
      if (!content) {
        return null
      }
      recordHistory(this, {
        reason: 'post-review',
        title: `Before review: ${book.title}`,
        detail: 'About to post a new short review and sync to reading activity.',
        pane: this.activePane,
      })
      const rating = Math.max(1, Math.min(5, Number(payload.rating || book.rating || 4)))
      const review = {
        id: makeId('review'),
        bookId: id,
        bookTitle: book.title,
        rating,
        content,
        userId: payload.userId || 'me',
        userName: payload.userName || 'Me',
        at: Date.now(),
      }
      this.reviews.unshift(review)
      this.feedStream.unshift({
        id: makeId('feed'),
        type: 'review',
        userId: review.userId,
        userName: review.userName,
        bookId: review.bookId,
        bookTitle: review.bookTitle,
        text: `${review.bookTitle} · ${review.content}`,
        rating: review.rating,
        at: review.at,
      })
      this.queueSyncOp('post_review', { bookId: id, reviewId: review.id })
      this.lastActionText = `"${book.title}" review posted.`
      pushActivity(this, this.lastActionText, 'success')
      eventBus.emit('apps:reading-list:post_review', {
        reviewId: review.id,
        bookId: id,
        rating,
      })
      eventBus.emit('apps:reading-list:write_review', {
        reviewId: review.id,
        bookId: id,
        rating,
      })
      eventBus.emit('apps:reading-list:rate_and_review', {
        reviewId: review.id,
        bookId: id,
        rating,
      })
      return review
    },
    viewFeed () {
      this.feedViewedCount += 1
      if (this.feedStream.length === 0 && this.reviews.length > 0) {
        this.feedStream = this.reviews.map(item => ({
          id: makeId('feed'),
          type: 'review',
          userId: item.userId,
          userName: item.userName,
          bookId: item.bookId,
          bookTitle: item.bookTitle,
          text: `${item.bookTitle} · ${item.content}`,
          rating: item.rating,
          at: item.at,
        }))
      }
      this.lastActionText = 'Reading activity refreshed.'
      eventBus.emit('apps:reading-list:navigate_feed', {
        count: this.feedViewedCount,
        size: this.feedStream.length,
      })
      eventBus.emit('apps:reading-list:view_feed', {
        count: this.feedViewedCount,
        size: this.feedStream.length,
      })
      return this.feedStream
    },
    followUser (userId = '') {
      const id = String(userId || '').trim()
      if (!id || this.followingUserIds.includes(id)) {
        return false
      }
      this.followingUserIds = [...this.followingUserIds, id]
      this.lastActionText = `Now following ${id}.`
      pushActivity(this, this.lastActionText)
      eventBus.emit('apps:reading-list:follow_user', {
        userId: id,
        count: this.followingUserIds.length,
      })
      return true
    },
    exportMarkdown (scope = 'active') {
      const targetIds = scope === 'all'
        ? this.books.map(item => item.id)
        : (this.activeId
            ? [this.activeId]
            : [])
      const lines = ['# Reading Quotes Export', '', `Export Scope: ${scope}`, `Export Time: ${new Date().toISOString()}`, '']
      for (const id of targetIds) {
        const book = this.books.find(item => item.id === id)
        if (!book) {
          continue
        }
        lines.push(`## ${book.title}`, `- Author: ${book.author}`, `- Progress: ${book.progress || 0}%`)
        const quotes = this.quotes.filter(item => item.bookId === id)
        if (quotes.length === 0) {
          lines.push('- No quotes', '')
          continue
        }
        for (const item of quotes) {
          const tags = item.tags?.length ? ` [${item.tags.join(', ')}]` : ''
          lines.push(`- ${item.position} ${item.text}${tags}`)
        }
        lines.push('')
      }
      const markdown = lines.join('\n')
      this.markdownExportCount += 1
      this.lastMarkdownExport = {
        scope,
        length: markdown.length,
        at: Date.now(),
      }
      this.lastActionText = `Markdown quotes exported for ${scope === 'all' ? 'entire shelf' : 'current book'}.`
      pushActivity(this, this.lastActionText)
      eventBus.emit('apps:reading-list:open_export_menu', { scope })
      eventBus.emit('apps:reading-list:export_markdown', {
        scope,
        length: markdown.length,
        count: this.markdownExportCount,
      })
      return markdown
    },
    queueSyncOp (type = 'generic', payload = {}) {
      const op = {
        id: makeId('sync'),
        type,
        bookId: payload.bookId || payload.id || '',
        payload,
        at: Date.now(),
      }
      this.syncQueue.push(op)
      eventBus.emit('apps:reading-list:queue_sync_op', {
        type,
        queueSize: this.syncQueue.length,
      })
      return op
    },
    flushSyncQueue () {
      if (this.syncQueue.length === 0) {
        this.lastActionText = 'No pending sync items.'
        return { flushed: 0, conflicts: 0 }
      }
      recordHistory(this, {
        reason: 'flush-sync',
        title: `Before sync: ${this.syncQueue.length} items pending`,
        detail: 'About to sync pending records and clear completed items.',
        pane: this.activePane,
      })
      const seen = new Set()
      let conflicts = 0
      for (const item of this.syncQueue) {
        const key = `${item.type}:${item.bookId}`
        if (seen.has(key)) {
          conflicts += 1
        } else {
          seen.add(key)
        }
      }
      if (conflicts > 0) {
        this.syncConflictCount += conflicts
        eventBus.emit('apps:reading-list:sync_conflict', {
          count: conflicts,
          total: this.syncConflictCount,
        })
      }
      const flushed = this.syncQueue.length
      this.syncQueue = []
      this.syncFlushCount += 1
      this.lastSyncedAt = new Date().toISOString()
      this.lastActionText = `Sync complete. ${flushed} pending actions processed.`
      pushActivity(this, this.lastActionText, 'success')
      eventBus.emit('apps:reading-list:flush_sync_queue', {
        flushed,
        conflicts,
        flushCount: this.syncFlushCount,
        lastSyncedAt: this.lastSyncedAt,
      })
      return { flushed, conflicts }
    },
  },
})

eventBus.on('controller:collect', ({ app }) => {
  if (app !== 'reading-list') {
    return
  }
  const store = useReadingStore()
  eventBus.emit('task:collected', {
    app: 'reading-list',
    state: {
      sessionTag: store.sessionTag,
      scenario: store.scenario?.label || '',
      pane: store.activePane,
      done: store.doneCount,
      reading: store.readingCount,
      total: store.books.length,
      filter: store.filter,
      tag: store.tagFilter,
      sortBy: store.sortBy,
      active: store.activeId,
      sessions: store.sessions.slice(0, 3),
      pinned: store.pinned,
      speed: store.speeds[store.activeId] || 0,
      queueTop: store.queueTop,
      weeklyMinutes: store.weeklyMinutes,
      sessionCount: store.sessionCount,
      quoteCount: store.quoteCount,
      quoteTagCount: store.quoteTagCount,
      dnfCount: store.dnfCount,
      searchHitCount: store.searchHitCount,
      sessionResumeCount: store.sessionResumeCount,
      queueStrategy: store.queueStrategy,
      milestoneReachedCount: store.milestoneReachedCount,
      sessionRecoveredCount: store.sessionRecoveredCount,
      duplicateQuoteCount: store.duplicateQuoteCount,
      paceTipViewedCount: store.paceTipViewedCount,
      bulkStatusMoveCount: store.bulkStatusMoveCount,
      goalMinutesWeekly: store.goalMinutesWeekly,
      queueScoreRuns: store.queueScoreRuns,
      quoteCollectionCount: store.quoteCollectionCount,
      sessionRecoveryCount: store.sessionRecoveryCount,
      mergedBookCount: store.mergedBookCount,
      insightsViewedCount: store.insightsViewedCount,
      etaViewedCount: store.etaViewedCount,
      reviewsCount: store.reviews.length,
      feedSize: store.feedStream.length,
      feedViewedCount: store.feedViewedCount,
      followingCount: store.followingUserIds.length,
      markdownExportCount: store.markdownExportCount,
      lastMarkdownLength: Number(store.lastMarkdownExport?.length || 0),
      syncQueueLength: store.syncQueue.length,
      syncFlushCount: store.syncFlushCount,
      syncConflictCount: store.syncConflictCount,
      lastSyncedAt: store.lastSyncedAt,
      activeEtaDate: store.activeBookEtaDate,
      historyCount: store.historyCount,
      restoredCount: store.restoredCount,
    },
  })
})
