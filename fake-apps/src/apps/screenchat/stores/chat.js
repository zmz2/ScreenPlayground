import { defineStore } from 'pinia'
import {
  addGroupMember,
  addNewContact,
  clearConversation as clearConversationApi,
  commentMoment,
  createGroupConversation,
  createMoment,
  deleteConversation,
  deleteMessage as deleteMessageApi,
  fetchConversationById,
  fetchConversations,
  fetchMiniPrograms,
  fetchMoments,
  fetchOfficialAccounts,
  forwardMessage as forwardMessageApi,
  likeMoment,
  listContacts,
  markConversationRead,
  openRedPacket as openRedPacketApi,
  recallMessage as recallMessageApi,
  receiveRandomMessage,
  removeContact,
  resetScreenchatMockSession,
  restoreScreenchatMockSession,
  sendAttachment as sendAttachmentApi,
  sendMessage as sendMessageApi,
  setBackground,
  setFontSize,
  toggleBlocked,
  toggleMessageFavorite as toggleMessageFavoriteApi,
  togglePinned,
  toggleSpecialCare,
} from '@/apps/screenchat/services/mockApi'
import { eventBus } from '@/shared/controller'
import { createSessionRng, pickByRng, randomInt, shuffleByRng } from '@/shared/utils/sessionRandom'

const sessionRng = createSessionRng()
const routeOptions = new Set(['home', 'chat', 'history'])
const tagPrefixes = ['Today Messages', 'Evening Messages', 'Collab Messages', 'Follow-up Messages']
const tagTones = ['Misty Blue', 'Sea Salt', 'Golden', 'Ink Gray', 'Coral']

function clone (value) {
  return JSON.parse(JSON.stringify(value ?? null))
}

function makeId (prefix = 'screenchat') {
  return `${prefix}-${Date.now()}-${randomInt(0, 0xFF_FF_FF, sessionRng).toString(16).slice(2, 8)}`
}

function nowText (ts = Date.now()) {
  return new Date(ts).toLocaleString('en-US', { hour12: false })
}

function sortConversations (list = []) {
  return [...list].sort((a, b) => {
    if (!!a.pinned !== !!b.pinned) {
      return a.pinned ? -1 : 1
    }
    return new Date(b.lastMessageAt || 0).getTime() - new Date(a.lastMessageAt || 0).getTime()
  })
}

function normalizeConversation (conversation = {}) {
  return {
    ...clone(conversation),
    contact: clone(conversation.contact || {}),
    messages: Array.isArray(conversation.messages) ? conversation.messages.map(message => clone(message)) : [],
    context: clone(conversation.context || {}),
  }
}

function createBaseState () {
  return {
    sessionActive: false,
    sessionTag: '',
    laneLabel: '',
    localModeMessage: '',
    deskNote: '',
    conversations: [],
    activeConversation: null,
    loadingList: false,
    loadingConversation: false,
    error: '',
    search: '',
    unreadOnly: false,
    pinnedOnly: false,
    moments: [],
    officialAccounts: [],
    miniPrograms: [],
    contactsPool: [],
    actionHistory: [],
    activityFeed: [],
    lastActionText: '',
    restoredCount: 0,
    currentPane: 'home',
    // RL tracking fields (set by UI-driven store actions for finalCheck)
    inboxViewed: false,
    contactsViewed: false,
    sortedByTimestamp: false,
    openedConversationId: '',
    mostUnreadConversationId: '',
    messageCounts: null,
    openedContactId: '',
  }
}

function buildFallbackTag () {
  return `${pickByRng(tagPrefixes, sessionRng)}-${pickByRng(tagTones, sessionRng)}-${String(randomInt(10, 99, sessionRng))}`
}

function serializeSnapshot (store) {
  return clone({
    sessionActive: store.sessionActive,
    sessionTag: store.sessionTag,
    laneLabel: store.laneLabel,
    localModeMessage: store.localModeMessage,
    deskNote: store.deskNote,
    conversations: store.conversations,
    activeConversation: store.activeConversation,
    search: store.search,
    unreadOnly: store.unreadOnly,
    pinnedOnly: store.pinnedOnly,
    moments: store.moments,
    officialAccounts: store.officialAccounts,
    miniPrograms: store.miniPrograms,
    contactsPool: store.contactsPool,
    activityFeed: store.activityFeed,
    lastActionText: store.lastActionText,
    currentPane: store.currentPane,
  })
}

function restoreSnapshot (store, snapshot = {}) {
  const source = clone(snapshot) || {}
  store.sessionActive = !!source.sessionActive
  store.sessionTag = String(source.sessionTag || '')
  store.laneLabel = String(source.laneLabel || '')
  store.localModeMessage = String(source.localModeMessage || '')
  store.deskNote = String(source.deskNote || '')
  store.conversations = sortConversations(Array.isArray(source.conversations) ? source.conversations.map(normalizeConversation) : [])
  eventBus.emit('apps:screenchat:sort_by_priority', { sort: 'sort_by_priority' })
  store.activeConversation = source.activeConversation ? normalizeConversation(source.activeConversation) : null
  store.search = String(source.search || '')
  store.unreadOnly = !!source.unreadOnly
  store.pinnedOnly = !!source.pinnedOnly
  store.moments = Array.isArray(source.moments) ? source.moments.map(item => clone(item)) : []
  store.officialAccounts = Array.isArray(source.officialAccounts) ? source.officialAccounts.map(item => clone(item)) : []
  store.miniPrograms = Array.isArray(source.miniPrograms) ? source.miniPrograms.map(item => clone(item)) : []
  store.contactsPool = Array.isArray(source.contactsPool) ? source.contactsPool.map(item => clone(item)) : []
  store.activityFeed = Array.isArray(source.activityFeed) ? source.activityFeed.map(item => clone(item)) : []
  store.lastActionText = String(source.lastActionText || '')
  store.currentPane = routeOptions.has(source.currentPane) ? source.currentPane : 'home'

  if (store.activeConversation?.id) {
    const synced = store.conversations.find(item => item.id === store.activeConversation.id)
    if (synced) {
      store.activeConversation = normalizeConversation(synced)
    }
  }
}

function summarizeSnapshot (store = {}) {
  const conversations = store.conversations || []
  const active = store.activeConversation || conversations[0] || null
  return {
    tag: store.sessionTag || 'Unnamed Session',
    contact: active?.contact?.name || 'No conversation selected',
    unreadCount: conversations.reduce((sum, item) => sum + Number(item.unreadCount || 0), 0),
    pinnedCount: conversations.filter(item => item.pinned).length,
    specialCount: conversations.filter(item => item.specialCare).length,
    blockedCount: conversations.filter(item => item.blocked).length,
    messageCount: Array.isArray(active?.messages) ? active.messages.length : 0,
  }
}

function pushActivity (store, text, tone = 'info') {
  store.activityFeed = [
    { id: makeId('screenchat-feed'), time: nowText(), text, tone },
    ...(store.activityFeed || []),
  ].slice(0, 14)
}

function recordHistory (store, {
  reason = '',
  title = '',
  detail = '',
  route = '/apps/screenchat',
  pane = 'home',
} = {}) {
  const entry = {
    id: makeId('screenchat-history'),
    reason,
    title,
    detail,
    route,
    pane: routeOptions.has(pane) ? pane : 'home',
    createdAt: nowText(),
    summary: summarizeSnapshot(store),
    state: serializeSnapshot(store),
  }
  store.actionHistory = [entry, ...(store.actionHistory || [])].slice(0, 24)
  return entry
}

export const useChatStore = defineStore('screenchat-app', {
  state: () => createBaseState(),
  getters: {
    unreadTotal: state => state.conversations.reduce((sum, item) => sum + Number(item.unreadCount || 0), 0),
    pinnedCount: state => state.conversations.filter(item => item.pinned).length,
    specialCount: state => state.conversations.filter(item => item.specialCare).length,
    blockedCount: state => state.conversations.filter(item => item.blocked).length,
    recentConversation: state => state.conversations[0] || null,
    priorityConversations: state =>
      [...state.conversations]
        .sort((a, b) => {
          const scoreA = (a.specialCare ? 4 : 0) + (a.pinned ? 2 : 0) + Math.min(Number(a.unreadCount || 0), 3)
          const scoreB = (b.specialCare ? 4 : 0) + (b.pinned ? 2 : 0) + Math.min(Number(b.unreadCount || 0), 3)
          if (scoreA !== scoreB) {
            return scoreB - scoreA
          }
          return new Date(b.lastMessageAt || 0).getTime() - new Date(a.lastMessageAt || 0).getTime()
        })
        .slice(0, 4),
    historyCount: state => state.actionHistory.length,
    allTags: state => [...new Set((state.conversations || []).flatMap(item => item.tags || []))],
    collectState (state) {
      return {
        sessionTag: state.sessionTag,
        laneLabel: state.laneLabel,
        pane: state.currentPane,
        conversationCount: state.conversations.length,
        unreadTotal: this.unreadTotal,
        pinnedCount: this.pinnedCount,
        specialCount: this.specialCount,
        blockedCount: this.blockedCount,
        activeConversationId: state.activeConversation?.id || '',
        activeConversationName: state.activeConversation?.contact?.name || '',
        activeMessageCount: state.activeConversation?.messages?.length || 0,
        historyCount: state.actionHistory.length,
        restoredCount: state.restoredCount,
      }
    },
  },
  actions: {
    applySessionMeta (meta = {}) {
      this.sessionTag = String(meta.sessionTag || this.sessionTag || buildFallbackTag())
      this.laneLabel = String(meta.laneLabel || this.laneLabel || 'Priority Reply')
      this.localModeMessage = String(
        meta.localModeMessage
        || this.localModeMessage
        || 'Conversations and contacts are saved automatically and can be continued after refresh.',
      )
      this.deskNote = String(meta.deskNote || this.deskNote || 'Handle unread conversations first, then decide whether to pin or mark as special.')
      if (this.activityFeed.length === 0 && this.deskNote) {
        pushActivity(this, this.deskNote, 'info')
      }
    },
    setSearch (value) {
      this.search = value
      eventBus.emit('apps:screenchat:search_by_keyword', { query: String(this.search || '') })
    },
    navigateToContacts () {
      this.contactsViewed = true
      eventBus.emit('apps:screenchat:navigate_to_contacts', { target: 'contacts' })
    },
    setUnreadOnly (value) {
      this.unreadOnly = !!value
      if (this.unreadOnly) {
        const unreadList = (this.conversations || [])
          .filter(item => Number(item.unreadCount || 0) > 0)
          .sort((a, b) => Number(b.unreadCount || 0) - Number(a.unreadCount || 0))
        if (unreadList.length > 0) {
          this.mostUnreadConversationId = String(unreadList[0].id || '')
        }
        eventBus.emit('apps:screenchat:identify_most_unread', { unreadOnly: true })
      }
    },
    setPinnedOnly (value) {
      this.pinnedOnly = !!value
    },
    sortList () {
      this.conversations = sortConversations(this.conversations.map(normalizeConversation))
      this.sortedByTimestamp = true
      eventBus.emit('apps:screenchat:sort_by_timestamp', { sort: 'sort_by_timestamp' })
    },
    upsertConversation (conversation, { activate = false } = {}) {
      const normalized = normalizeConversation(conversation)
      const index = this.conversations.findIndex(item => item.id === normalized.id)
      if (index === -1) {
        this.conversations.unshift(normalized)
      } else {
        this.conversations.splice(index, 1, normalized)
      }
      this.sortList()
      if (activate || this.activeConversation?.id === normalized.id) {
        this.activeConversation = normalizeConversation(normalized)
      }
      if (!normalized.isGroup && normalized.contact?.id) {
        const contactIndex = this.contactsPool.findIndex(item => item.id === normalized.contact.id)
        if (contactIndex === -1) {
          this.contactsPool.push(clone(normalized.contact))
        } else {
          this.contactsPool.splice(contactIndex, 1, clone(normalized.contact))
        }
      }
      return normalized
    },
    async refreshConversation (conversationId, { activate = false } = {}) {
      const refreshed = await fetchConversationById(conversationId)
      if (refreshed) {
        this.upsertConversation(refreshed, { activate })
      }
      return refreshed
    },
    async startSession ({ force = false } = {}) {
      if (this.sessionActive && !force && this.conversations.length > 0) {
        this.inboxViewed = true
        eventBus.emit('apps:screenchat:navigate_to_inbox', { target: 'inbox' })
        return this.conversations
      }
      resetScreenchatMockSession()
      Object.assign(this, createBaseState())
      this.sessionActive = true
      this.currentPane = 'home'
      this.inboxViewed = true
      eventBus.emit('apps:screenchat:navigate_to_inbox', { target: 'inbox' })
      await this.bootstrapIndex()
      return this.conversations
    },
    endSession () {
      this.sessionActive = false
    },
    async bootstrapIndex () {
      this.error = ''
      await this.loadConversations()
      await Promise.allSettled([
        this.loadMoments(),
        this.loadOfficials(),
        this.loadMiniPrograms(),
        this.loadContactsPool(),
      ])
      if (!this.sessionTag) {
        this.applySessionMeta()
      }
      return this.conversations
    },
    async rebuildWorkspace () {
      await this.startSession({ force: true })
    },
    async loadMoments () {
      try {
        const { moments } = await fetchMoments()
        this.moments = moments.map(item => clone(item))
      } catch (error) {
        this.error = error.message || 'Failed to load Moments'
      }
    },
    async loadContactsPool () {
      try {
        const { contacts } = await listContacts()
        this.contactsPool = contacts.map(item => clone(item))
        // Build message-counts map keyed by contact id for finalCheck field_exists
        const counts = {}
        for (const contact of contacts) {
          const cid = String(contact.id || '')
          if (!cid) continue
          counts[cid] = (this.conversations || [])
            .filter(conv => String(conv.contact?.id || '') === cid)
            .reduce((sum, conv) => sum + (Array.isArray(conv.messages) ? conv.messages.length : 0), 0)
        }
        this.messageCounts = counts
        eventBus.emit('apps:screenchat:count_messages_per_contact', { count: contacts.length })
      } catch (error) {
        this.error = error.message || 'Failed to load contacts'
      }
    },
    async loadOfficials () {
      try {
        const { officialAccounts } = await fetchOfficialAccounts()
        this.officialAccounts = officialAccounts.map(item => clone(item))
      } catch (error) {
        this.error = error.message || 'Failed to load official accounts'
      }
    },
    async loadMiniPrograms () {
      try {
        const { miniPrograms } = await fetchMiniPrograms()
        this.miniPrograms = miniPrograms.map(item => clone(item))
      } catch (error) {
        this.error = error.message || 'Failed to load mini programs'
      }
    },
    async toggleMomentLike (id) {
      try {
        const moment = await likeMoment(id)
        const index = this.moments.findIndex(item => item.id === id)
        if (index !== -1) {
          this.moments.splice(index, 1, clone(moment))
        }
      } catch (error) {
        this.error = error.message || 'Operation failed'
      }
    },
    async addMomentComment (id, content) {
      try {
        const moment = await commentMoment(id, content)
        const index = this.moments.findIndex(item => item.id === id)
        if (index !== -1) {
          this.moments.splice(index, 1, clone(moment))
        }
      } catch (error) {
        this.error = error.message || 'Failed to post comment'
      }
    },
    async publishMoment (payload) {
      try {
        const moment = await createMoment(payload)
        this.moments.unshift(clone(moment))
        pushActivity(this, 'A Moments draft has been published and can be forwarded from chat.', 'success')
        return moment
      } catch (error) {
        this.error = error.message || 'Failed to publish'
        throw error
      }
    },
    async loadConversations () {
      this.loadingList = true
      this.error = ''
      try {
        const response = await fetchConversations({
          search: this.search,
          unreadOnly: this.unreadOnly,
          pinnedOnly: this.pinnedOnly,
        })
        this.applySessionMeta(response.sessionMeta || {})
        this.conversations = sortConversations((response.conversations || []).map(normalizeConversation))
        if (this.activeConversation?.id) {
          const synced = this.conversations.find(item => item.id === this.activeConversation.id)
          if (synced) {
            this.activeConversation = normalizeConversation(synced)
          }
        }
        return this.conversations
      } catch (error) {
        this.error = error.message || 'Failed to load chat list'
        return []
      } finally {
        this.loadingList = false
      }
    },
    async fetchConversation (id, { force = false } = {}) {
      const targetId = String(id || '')
      if (!targetId) {
        return null
      }
      this.loadingConversation = true
      this.error = ''
      try {
        if (!force) {
          const local = this.conversations.find(item => item.id === targetId)
          if (local) {
            this.activeConversation = normalizeConversation(local)
            this.currentPane = 'chat'
            this.openedConversationId = String(local.id || '')
            this.openedContactId = String(local.contact?.id || '')
            eventBus.emit('apps:screenchat:open_conversation', {
              conversationId: local.id,
              contactId: local.contact?.id || '',
            })
            eventBus.emit('apps:screenchat:open_contact_profile', { contactId: local.contact?.id })
            return this.activeConversation
          }
        }
        const conversation = await fetchConversationById(targetId)
        if (!conversation) {
          this.error = 'Conversation not found'
          return null
        }
        this.upsertConversation(conversation, { activate: true })
        this.currentPane = 'chat'
        this.openedConversationId = String(conversation.id || '')
        this.openedContactId = String(conversation.contact?.id || '')
        eventBus.emit('apps:screenchat:open_conversation', {
          conversationId: conversation.id,
          contactId: conversation.contact?.id || '',
        })
        eventBus.emit('apps:screenchat:open_contact_profile', { contactId: conversation.contact?.id })
        return this.activeConversation
      } catch (error) {
        this.error = error.message || 'Failed to load chat'
        throw error
      } finally {
        this.loadingConversation = false
      }
    },
    saveCheckpoint (route = '/apps/screenchat', pane = 'home') {
      recordHistory(this, {
        reason: 'manual-checkpoint',
        title: `Conversation saved: ${this.activeConversation?.contact?.name || this.recentConversation?.contact?.name || 'Home'}`,
        detail: 'Saved current conversation list, unread count, and details for later continuation.',
        route,
        pane,
      })
      this.lastActionText = 'Communication state saved. You can continue handling unread and pinned queues.'
      pushActivity(this, this.lastActionText, 'success')
      return true
    },
    restoreAction (snapshotId = '') {
      const entry = this.actionHistory.find(item => item.id === snapshotId) || this.actionHistory[0]
      if (!entry) {
        return '/apps/screenchat'
      }
      restoreSnapshot(this, entry.state)
      restoreScreenchatMockSession(entry.state)
      this.restoredCount += 1
      this.lastActionText = `Restored to: ${entry.title}`
      pushActivity(this, this.lastActionText, 'success')
      eventBus.emit('apps:screenchat:restore_action', {
        snapshotId: entry.id,
        route: entry.route,
        restoredCount: this.restoredCount,
      })
      return entry.route || '/apps/screenchat'
    },
    restoreLatestAction () {
      return this.restoreAction(this.actionHistory[0]?.id || '')
    },
    async sendMessage (conversationId, content, meta = {}) {
      const target = this.conversations.find(item => item.id === conversationId)
      try {
        if (target) {
          recordHistory(this, {
            reason: 'send-message',
            title: `Before sending: ${target.contact?.name || 'Current conversation'}`,
            detail: 'About to send a new message. List summary, message area, and unread status should sync.',
            route: meta.route || `/apps/screenchat/chat/${conversationId}`,
            pane: meta.pane || 'chat',
          })
        }
        const updated = await sendMessageApi(conversationId, content)
        const normalized = this.upsertConversation(updated, { activate: this.activeConversation?.id === conversationId })
        this.currentPane = 'chat'
        this.lastActionText = `Sent new message to ${normalized.contact?.name || 'Contact'}.`
        pushActivity(this, this.lastActionText, 'success')
        eventBus.emit('apps:screenchat:send_message', {
          conversationId,
          content: String(content || ''),
          type: 'text',
        })
        return normalized
      } catch (error) {
        this.error = error.message || 'Failed to send'
        throw error
      }
    },
    async sendAttachment (conversationId, type, payload, meta = {}) {
      const target = this.conversations.find(item => item.id === conversationId)
      try {
        if (target) {
          recordHistory(this, {
            reason: 'send-attachment',
            title: `Before sending attachment: ${target.contact?.name || 'Current conversation'}`,
            detail: `About to send a ${type} message. List summary and conversation stream should sync.`,
            route: meta.route || `/apps/screenchat/chat/${conversationId}`,
            pane: meta.pane || 'chat',
          })
        }
        const updated = await sendAttachmentApi(conversationId, type, payload)
        const normalized = this.upsertConversation(updated, { activate: this.activeConversation?.id === conversationId })
        this.currentPane = 'chat'
        this.lastActionText = `Sent ${type} message to ${normalized.contact?.name || 'Current conversation'}.`
        pushActivity(this, this.lastActionText, 'success')
        eventBus.emit('apps:screenchat:send_message', { conversationId, type })
        eventBus.emit('apps:screenchat:send_attachment', { conversationId, type })
        return normalized
      } catch (error) {
        this.error = error.message || 'Failed to send'
        throw error
      }
    },
    async markRead (conversationId, meta = {}) {
      const target = this.conversations.find(item => item.id === conversationId)
      try {
        if (target?.unreadCount && !meta.skipHistory) {
          recordHistory(this, {
            reason: 'mark-read',
            title: `Before marking read: ${target.contact?.name || 'Current conversation'}`,
            detail: 'About to clear unread count for this conversation and sync home unread count and list badge.',
            route: meta.route || `/apps/screenchat/chat/${conversationId}`,
            pane: meta.pane || (this.activeConversation?.id === conversationId ? 'chat' : 'home'),
          })
        }
        await markConversationRead(conversationId)
        await this.refreshConversation(conversationId, { activate: this.activeConversation?.id === conversationId })
        this.lastActionText = `Marked ${target?.contact?.name || 'Current conversation'} as read.`
        pushActivity(this, this.lastActionText, 'success')
        eventBus.emit('apps:screenchat:mark_read', { conversationId })
      } catch (error) {
        this.error = error.message || 'Failed to mark as read'
      }
    },
    async togglePin (conversationId, meta = {}) {
      const target = this.conversations.find(item => item.id === conversationId)
      try {
        if (target) {
          recordHistory(this, {
            reason: 'toggle-pin',
            title: `${target.pinned ? 'Before unpinning' : 'Before pinning'}: ${target.contact?.name || 'Current conversation'}`,
            detail: 'About to toggle pin status. List sort order and pin count should sync.',
            route: meta.route || `/apps/screenchat/chat/${conversationId}`,
            pane: meta.pane || (this.activeConversation?.id === conversationId ? 'chat' : 'home'),
          })
        }
        const { pinned } = await togglePinned(conversationId)
        // Immediately patch activeConversation so the UI reflects the new pinned state
        // without waiting for refreshConversation to complete
        if (this.activeConversation?.id === conversationId) {
          this.activeConversation.pinned = pinned
        }
        await this.refreshConversation(conversationId, { activate: this.activeConversation?.id === conversationId })
        this.lastActionText = `${pinned ? 'Pinned' : 'Unpinned'} ${target?.contact?.name || 'Current conversation'}.`
        pushActivity(this, this.lastActionText, 'success')
        eventBus.emit('apps:screenchat:pin', { conversationId, pinned })
      } catch (error) {
        this.error = error.message || 'Pin operation failed'
      }
    },
    async changeBackground (conversationId, background) {
      try {
        await setBackground(conversationId, background)
        await this.refreshConversation(conversationId, { activate: this.activeConversation?.id === conversationId })
      } catch (error) {
        this.error = error.message || 'Failed to set background'
      }
    },
    async changeFontSize (conversationId, fontSize) {
      try {
        await setFontSize(conversationId, fontSize)
        await this.refreshConversation(conversationId, { activate: this.activeConversation?.id === conversationId })
      } catch (error) {
        this.error = error.message || 'Failed to set font size'
      }
    },
    async toggleSpecial (conversationId, meta = {}) {
      const target = this.conversations.find(item => item.id === conversationId)
      try {
        if (target) {
          recordHistory(this, {
            reason: 'toggle-special',
            title: `${target.specialCare ? 'Before removing special care' : 'Before marking special care'}: ${target.contact?.name || 'Current conversation'}`,
            detail: 'About to toggle special care status. Home priority contacts and detail header should sync.',
            route: meta.route || `/apps/screenchat/chat/${conversationId}`,
            pane: meta.pane || (this.activeConversation?.id === conversationId ? 'chat' : 'home'),
          })
        }
        const { specialCare } = await toggleSpecialCare(conversationId)
        if (this.activeConversation?.id === conversationId) {
          this.activeConversation.specialCare = specialCare
        }
        await this.refreshConversation(conversationId, { activate: this.activeConversation?.id === conversationId })
        this.lastActionText = `${specialCare ? 'Marked as special care' : 'Removed from special care'}: ${target?.contact?.name || 'Current conversation'}.`
        pushActivity(this, this.lastActionText, 'success')
        eventBus.emit('apps:screenchat:special_care', { conversationId, specialCare })
      } catch (error) {
        this.error = error.message || 'Operation failed'
      }
    },
    getArchivedConversations () {
      return (this.conversations || []).filter(item => item.archived === true)
    },
    async toggleConversationArchived (conversationId, meta = {}) {
      const target = this.conversations.find(item => item.id === conversationId)
      if (!target) return
      target.archived = !target.archived
      this.lastActionText = `${target.archived ? 'Archived' : 'Unarchived'} ${target.contact?.name || 'conversation'}.`
      pushActivity(this, this.lastActionText, 'info')
      if (meta.route) {
        recordHistory(this, {
          reason: 'toggle-archived',
          title: `${target.archived ? 'Archived' : 'Unarchived'}: ${target.contact?.name || 'conversation'}`,
          detail: 'Toggled archived status.',
          route: meta.route,
          pane: meta.pane || 'contacts',
        })
      }
    },
    addTagToConversation (conversationId, tag) {
      const target = this.conversations.find(item => item.id === conversationId)
      if (!target) return
      if (!Array.isArray(target.tags)) {
        target.tags = []
      }
      if (!target.tags.includes(tag)) {
        target.tags.push(tag)
        eventBus.emit('apps:screenchat:add_conversation_tag', {
          conversationId,
          tag,
        })
      }
      this.lastActionText = `Added tag "${tag}" to ${target.contact?.name || 'conversation'}.`
      pushActivity(this, this.lastActionText, 'info')
    },
    removeTagFromConversation (conversationId, tag) {
      const target = this.conversations.find(item => item.id === conversationId)
      if (!target || !Array.isArray(target.tags)) return
      target.tags = target.tags.filter(t => t !== tag)
      this.lastActionText = `Removed tag "${tag}" from ${target.contact?.name || 'conversation'}.`
      pushActivity(this, this.lastActionText, 'info')
    },
    async toggleBlock (conversationId, meta = {}) {
      const target = this.conversations.find(item => item.id === conversationId)
      try {
        if (target) {
          recordHistory(this, {
            reason: 'toggle-block',
            title: `${target.blocked ? 'Before unblocking' : 'Before blocking'}: ${target.contact?.name || 'Current conversation'}`,
            detail: 'About to toggle block status. Chat input availability and list status should sync.',
            route: meta.route || `/apps/screenchat/chat/${conversationId}`,
            pane: meta.pane || (this.activeConversation?.id === conversationId ? 'chat' : 'home'),
          })
        }
        const { blocked } = await toggleBlocked(conversationId)
        if (this.activeConversation?.id === conversationId) {
          this.activeConversation.blocked = blocked
        }
        await this.refreshConversation(conversationId, { activate: this.activeConversation?.id === conversationId })
        this.lastActionText = `${blocked ? 'Blocked' : 'Unblocked'} ${target?.contact?.name || 'Current conversation'}.`
        pushActivity(this, this.lastActionText, blocked ? 'warning' : 'success')
      } catch (error) {
        this.error = error.message || 'Operation failed'
      }
    },
    async removeConversation (conversationId) {
      try {
        await deleteConversation(conversationId)
        this.conversations = this.conversations.filter(item => item.id !== conversationId)
        if (this.activeConversation?.id === conversationId) {
          this.activeConversation = null
        }
      } catch (error) {
        this.error = error.message || 'Failed to delete'
        throw error
      }
    },
    async clearConversation (conversationId, meta = {}) {
      const target = this.conversations.find(item => item.id === conversationId)
      try {
        if (target) {
          recordHistory(this, {
            reason: 'clear-conversation',
            title: `Before clearing conversation: ${target.contact?.name || 'Current conversation'}`,
            detail: 'About to clear current conversation. List summary and message area should return to empty state.',
            route: meta.route || `/apps/screenchat/chat/${conversationId}`,
            pane: meta.pane || 'chat',
          })
        }
        const updated = await clearConversationApi(conversationId)
        const normalized = this.upsertConversation(updated, { activate: this.activeConversation?.id === conversationId })
        this.lastActionText = `Cleared ${normalized.contact?.name || 'Current conversation'}.`
        pushActivity(this, this.lastActionText, 'warning')
      } catch (error) {
        this.error = error.message || 'Failed to clear'
      }
    },
    async forwardMessage (messageId, targetConversationId, meta = {}) {
      if (!this.activeConversation) {
        return
      }
      try {
        recordHistory(this, {
          reason: 'forward-message',
          title: `Before forwarding message: ${this.activeConversation.contact?.name || 'Current conversation'}`,
          detail: 'About to forward a message to another conversation. Target list summary should sync.',
          route: meta.route || `/apps/screenchat/chat/${this.activeConversation.id}`,
          pane: meta.pane || 'chat',
        })
        await forwardMessageApi(this.activeConversation.id, messageId, targetConversationId)
        await Promise.all([
          this.refreshConversation(this.activeConversation.id, { activate: true }),
          this.refreshConversation(targetConversationId, { activate: false }),
        ])
        pushActivity(this, 'Message forwarded.', 'success')
      } catch (error) {
        this.error = error.message || 'Failed to forward'
      }
    },
    async recallMessage (messageId, meta = {}) {
      if (!this.activeConversation) {
        return
      }
      try {
        recordHistory(this, {
          reason: 'recall-message',
          title: `Before recalling message: ${this.activeConversation.contact?.name || 'Current conversation'}`,
          detail: 'About to recall a message. Bubble content should change to system prompt.',
          route: meta.route || `/apps/screenchat/chat/${this.activeConversation.id}`,
          pane: meta.pane || 'chat',
        })
        const updated = await recallMessageApi(this.activeConversation.id, messageId)
        if (updated) {
          this.upsertConversation(updated, { activate: true })
          pushActivity(this, 'Message recalled.', 'warning')
        }
      } catch (error) {
        this.error = error.message || 'Failed to recall'
      }
    },
    async openRedPacket (messageId, meta = {}) {
      if (!this.activeConversation) {
        return
      }
      try {
        recordHistory(this, {
          reason: 'open-redpacket',
          title: `Before opening red packet: ${this.activeConversation.contact?.name || 'Current conversation'}`,
          detail: 'About to update red packet status. Bubble text and recent actions should sync.',
          route: meta.route || `/apps/screenchat/chat/${this.activeConversation.id}`,
          pane: meta.pane || 'chat',
        })
        const updated = await openRedPacketApi(this.activeConversation.id, messageId)
        this.upsertConversation(updated, { activate: true })
        this.lastActionText = 'Red packet opened. Status synced back to conversation list.'
        pushActivity(this, this.lastActionText, 'success')
        eventBus.emit('apps:screenchat:open_redpacket', { conversationId: this.activeConversation.id, messageId })
      } catch (error) {
        this.error = error.message || 'Failed to open red packet'
      }
    },
    async createGroup (name, memberIds, meta = {}) {
      try {
        recordHistory(this, {
          reason: 'create-group',
          title: 'Before creating group',
          detail: 'About to create a new group chat. Conversation list and contacts pool should sync.',
          route: meta.route || '/apps/screenchat',
          pane: meta.pane || 'home',
        })
        const conversation = await createGroupConversation(name, memberIds)
        const normalized = this.upsertConversation(conversation)
        this.lastActionText = `Group chat created: ${normalized.contact?.name || 'New Group'}.`
        pushActivity(this, this.lastActionText, 'success')
        return normalized
      } catch (error) {
        this.error = error.message || 'Failed to create group chat'
        throw error
      }
    },
    async addContact (meta = {}) {
      try {
        recordHistory(this, {
          reason: 'add-contact',
          title: 'Before adding contact',
          detail: 'About to add a new contact. Conversation list and contacts pool should sync.',
          route: meta.route || '/apps/screenchat',
          pane: meta.pane || 'home',
        })
        const conversation = await addNewContact()
        const normalized = this.upsertConversation(conversation)
        this.lastActionText = `New contact added: ${normalized.contact?.name || 'Unnamed Contact'}.`
        pushActivity(this, this.lastActionText, 'success')
        return normalized
      } catch (error) {
        this.error = error.message || 'Failed to add'
        throw error
      }
    },
    async deleteContact (conversationId, meta = {}) {
      const target = this.conversations.find(item => item.id === conversationId)
      try {
        if (target) {
          recordHistory(this, {
            reason: 'delete-contact',
            title: `Before deleting contact: ${target.contact?.name || 'Current conversation'}`,
            detail: 'About to remove this contact. Conversation list, detail page, and search pool should sync.',
            route: meta.route || `/apps/screenchat/chat/${conversationId}`,
            pane: meta.pane || (this.activeConversation?.id === conversationId ? 'chat' : 'home'),
          })
        }
        await removeContact(conversationId)
        this.conversations = this.conversations.filter(item => item.id !== conversationId)
        this.contactsPool = this.contactsPool.filter(item => item.id !== conversationId)
        if (this.activeConversation?.id === conversationId) {
          this.activeConversation = null
        }
        this.lastActionText = `Contact deleted: ${target?.contact?.name || 'Current conversation'}.`
        pushActivity(this, this.lastActionText, 'warning')
      } catch (error) {
        this.error = error.message || 'Failed to delete'
        throw error
      }
    },
    async addMember (conversationId, memberIds, meta = {}) {
      const target = this.conversations.find(item => item.id === conversationId)
      try {
        if (target) {
          recordHistory(this, {
            reason: 'add-member',
            title: `Before adding member: ${target.contact?.name || 'Current group'}`,
            detail: 'About to add members to group chat. Detail page member count and conversation context should sync.',
            route: meta.route || `/apps/screenchat/chat/${conversationId}`,
            pane: meta.pane || 'chat',
          })
        }
        const updated = await addGroupMember(conversationId, memberIds)
        this.upsertConversation(updated, { activate: this.activeConversation?.id === conversationId })
        pushActivity(this, 'Group member list updated.', 'success')
      } catch (error) {
        this.error = error.message || 'Failed to add'
      }
    },
    async deleteMessage (messageId, meta = {}) {
      if (!this.activeConversation) {
        return
      }
      try {
        recordHistory(this, {
          reason: 'delete-message',
          title: `Before deleting message: ${this.activeConversation.contact?.name || 'Current conversation'}`,
          detail: 'About to delete a message. Message area and list summary should sync.',
          route: meta.route || `/apps/screenchat/chat/${this.activeConversation.id}`,
          pane: meta.pane || 'chat',
        })
        const updated = await deleteMessageApi(this.activeConversation.id, messageId)
        this.upsertConversation(updated, { activate: true })
        pushActivity(this, 'Message deleted.', 'warning')
      } catch (error) {
        this.error = error.message || 'Failed to delete'
      }
    },
    async toggleMessageFavorite (messageId) {
      if (!this.activeConversation) {
        return
      }
      try {
        const updated = await toggleMessageFavoriteApi(this.activeConversation.id, messageId)
        this.upsertConversation(updated, { activate: true })
      } catch (error) {
        this.error = error.message || 'Operation failed'
      }
    },
    async receiveRandom () {
      try {
        const updated = await receiveRandomMessage()
        const normalized = this.upsertConversation(updated, { activate: this.activeConversation?.id === updated.id })
        this.lastActionText = `${normalized.contact?.name || 'Someone'} sent a new message.`
        pushActivity(this, this.lastActionText, 'info')
        eventBus.emit('apps:screenchat:receive_message', { conversationId: updated.id })
      } catch {
        // keep quiet in mock mode
      }
    },
  },
})

eventBus.on('controller:collect', ({ app }) => {
  if (app !== 'screenchat') {
    return
  }
  const store = useChatStore()
  eventBus.emit('task:collected', {
    app: 'screenchat',
    state: store.collectState,
  })
})
