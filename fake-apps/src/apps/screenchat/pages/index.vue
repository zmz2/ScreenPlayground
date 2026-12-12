<template>
  <section class="screenchat-home" data-testid="screenchat-home-shell">
    <div class="home-header-panel">
      <header class="home-header">
        <div>
          <p class="eyebrow">Inbox</p>
          <h1>Messages</h1>
          <p class="subtitle">
            <span data-testid="screenchat-session-tag">Unread {{ unreadTotal }}</span> · Pinned {{ pinnedCount }} · Recent messages sorted by time
          </p>
        </div>
        <div class="header-actions">
          <button class="outline-btn" data-testid="screenchat-open-contacts" type="button" @click="openContacts">
            Contacts
          </button>
          <button class="outline-btn" data-testid="screenchat-open-history" type="button" @click="openHistory">
            Chat History
          </button>
          <button class="solid-btn" data-testid="screenchat-refresh-inbox" type="button" @click="refreshInbox">
            Refresh Inbox
          </button>
          <button class="solid-btn" data-testid="screenchat-reset-session" type="button" @click="resetSession">
            Reset Session
          </button>
        </div>
      </header>
    </div>

    <section class="toolbar">
      <v-text-field
        v-model="search"
        clearable
        density="comfortable"
        hide-details
        label="Search contacts or messages"
        prepend-inner-icon="mdi-magnify"
        @click:clear="onSearch"
        @keydown.enter.prevent="onSearch"
      />
      <v-switch
        v-model="unreadOnly"
        color="primary"
        hide-details
        inset
        label="Unread only"
        @update:model-value="onFilterChange"
      />
      <v-switch
        v-model="pinnedOnly"
        color="amber-darken-2"
        hide-details
        inset
        label="Pinned only"
        @update:model-value="onFilterChange"
      />
    </section>

    <v-alert
      v-if="error"
      border="start"
      border-color="error"
      class="list-alert"
      type="error"
    >
      {{ error }}
    </v-alert>

    <v-progress-linear v-if="loadingList" class="list-progress" color="primary" indeterminate />

    <section class="home-body">
      <div class="inbox-column">
        <div class="section-head">
          <h2>Message List</h2>
          <button class="text-btn" data-testid="screenchat-open-recent" type="button" @click="openMostRecent">
            Open Recent Chat
          </button>
        </div>

        <v-list v-if="conversations.length > 0" class="inbox-list rounded-lg" color="surface" lines="two">
          <ChatListItem
            v-for="conversation in conversations"
            :key="conversation.id"
            :conversation="conversation"
            @pin="onPin"
            @read="onMarkRead"
            @select="openConversation"
          />
        </v-list>
        <div v-else class="empty-state">
          <strong>No chats yet</strong>
          <p>Inbox is empty. Try refreshing.</p>
        </div>
      </div>

      <div class="focus-column">
        <div class="focus-panel">
          <h3>Continue Chat</h3>
          <template v-if="recentConversation">
            <div class="recent-row">
              <v-avatar color="primary" size="52" variant="tonal">
                <v-img :alt="recentConversation.contact.name" :src="recentConversation.contact.avatar" />
              </v-avatar>
              <div>
                <strong data-testid="screenchat-recent-name">{{ recentConversation.contact.name }}</strong>
                <p>{{ recentConversation.lastMessage || 'No messages yet' }}</p>
              </div>
            </div>
            <div class="action-row">
              <button class="solid-btn" type="button" @click="openConversation(recentConversation)">Enter Conversation</button>
              <button class="text-btn" :disabled="!recentConversation.unreadCount" type="button" @click="markRecentRead">
                Mark as Read
              </button>
            </div>
          </template>
          <div v-else class="empty-state compact">
            <strong>No focused conversation</strong>
            <p>Select any conversation to start.</p>
          </div>
        </div>
      </div>
    </section>
  </section>
</template>

<script setup>
  import { storeToRefs } from 'pinia'
  import { computed, onMounted } from 'vue'
  import { onBeforeRouteLeave, useRoute, useRouter } from 'vue-router'
  import ChatListItem from '@/apps/screenchat/components/ChatListItem.vue'
  import { setUseOllama } from '@/apps/screenchat/services/mockApi'
  import { useChatStore } from '@/apps/screenchat/stores/chat'

  const router = useRouter()
  const route = useRoute()
  const chatStore = useChatStore()

  const {
    conversations,
    loadingList,
    error,
    unreadTotal,
    sessionTag,
    pinnedCount,
  } = storeToRefs(chatStore)

  const recentConversation = computed(() => chatStore.recentConversation)
  const search = computed({
    get: () => chatStore.search,
    set: value => chatStore.setSearch(value),
  })
  const unreadOnly = computed({
    get: () => chatStore.unreadOnly,
    set: value => chatStore.setUnreadOnly(value),
  })
  const pinnedOnly = computed({
    get: () => chatStore.pinnedOnly,
    set: value => chatStore.setPinnedOnly(value),
  })

  onMounted(async () => {
    setUseOllama(true)
    if (!chatStore.sessionActive) {
      await chatStore.startSession()
      return
    }
    await chatStore.loadConversations()
  })

  onBeforeRouteLeave(to => {
    if (!String(to.path || '').startsWith('/apps/screenchat')) {
      chatStore.endSession()
    }
  })

  function openConversation (conversation) {
    router.push({ path: `/apps/screenchat/chat/${conversation.id}` })
  }

  function openMostRecent () {
    if (recentConversation.value) {
      openConversation(recentConversation.value)
    } else if (conversations.value.length > 0) {
      openConversation(conversations.value[0])
    }
  }

  function onSearch () {
    chatStore.loadConversations()
  }

  async function refreshInbox () {
    await chatStore.loadConversations()
    chatStore.sortList()
  }

  function onFilterChange () {
    chatStore.loadConversations()
  }

  function onPin (conversation) {
    chatStore.togglePin(conversation.id, { route: route.fullPath, pane: 'home' })
  }

  function onMarkRead (conversation) {
    chatStore.markRead(conversation.id, { route: route.fullPath, pane: 'home' })
  }

  function markRecentRead () {
    if (recentConversation.value) {
      chatStore.markRead(recentConversation.value.id, { route: route.fullPath, pane: 'home' })
    }
  }

  function openHistory () {
    router.push({ path: '/apps/screenchat/history' })
  }

  function openContacts () {
    router.push({ path: '/apps/screenchat/contacts' })
  }

  async function resetSession () {
    await chatStore.startSession({ force: true })
  }
</script>

<style scoped>
.screenchat-home {
  --brand-color: #7c3aed;
  --brand-color-dark: #5b21b6;
  --brand-color-light: #a78bfa;
  min-height: 100vh;
  padding: 24px;
  background: #f8fafc;
  color: #0f172a;
}

.home-header-panel {
  background: linear-gradient(135deg, #1e1b4b 0%, #312e81 50%, #1e1b4b 100%);
  margin: -24px -24px 20px -24px;
  padding: 32px 24px 28px;
  border-radius: 0 0 24px 24px;
}

.home-header-panel .eyebrow,
.home-header-panel h1,
.home-header-panel .subtitle {
  color: #e0e7ff;
}

.home-header-panel .subtitle {
  opacity: 0.85;
}

.home-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  gap: 16px;
}

.eyebrow {
  margin: 0;
  font-size: 12px;
  letter-spacing: 0.08em;
  color: #64748b;
}

h1 {
  margin: 4px 0;
  font-size: clamp(1.8rem, 2.6vw, 2.4rem);
}

.subtitle {
  margin: 0;
  color: #475569;
  font-size: 0.95rem;
}

.header-actions {
  display: flex;
  gap: 8px;
}

.toolbar {
  margin-top: 14px;
  display: grid;
  grid-template-columns: minmax(260px, 1fr) auto auto;
  gap: 12px;
}

.summary-pills {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin: 12px 0;
}

.summary-pill {
  padding: 6px 12px;
  border-radius: 999px;
  background: #e2e8f0;
  font-size: 0.85rem;
}

.list-alert {
  margin: 0 0 8px;
}

.list-progress {
  margin-bottom: 12px;
}

.home-body {
  display: grid;
  grid-template-columns: 1.4fr 1fr;
  gap: 16px;
}

.inbox-column,
.focus-column {
  background: #fff;
  border-radius: 20px;
  padding: 14px;
  box-shadow: 0 16px 36px rgba(15, 23, 42, 0.08);
}

.inbox-column {
  border-top: 3px solid var(--brand-color);
}

.section-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
}

h2,
h3 {
  margin: 0;
}

.inbox-list {
  margin-top: 10px;
  max-height: calc(100vh - 290px);
  overflow-y: auto;
}

.focus-panel {
  display: grid;
  gap: 10px;
}

.recent-row {
  display: grid;
  grid-template-columns: auto 1fr;
  align-items: center;
  gap: 10px;
}

.recent-row p {
  margin: 4px 0 0;
  color: #475569;
}

.action-row {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.empty-state {
  padding: 18px;
  border: 1px dashed rgba(15, 23, 42, 0.2);
  border-radius: 14px;
}

.empty-state p {
  margin: 6px 0 0;
  color: #64748b;
}

.empty-state.compact {
  padding: 14px;
}

.text-btn,
.outline-btn,
.solid-btn {
  border-radius: 999px;
  border: 1px solid transparent;
  padding: 8px 16px;
  font-family: inherit;
  font-size: 0.9rem;
  cursor: pointer;
  background: transparent;
}

.outline-btn {
  border-color: rgba(15, 23, 42, 0.12);
  color: #0f172a;
}

.solid-btn {
  background: var(--brand-color);
  color: #fff;
}

.solid-btn:hover {
  background: var(--brand-color-dark);
}

.text-btn {
  color: var(--brand-color);
}

@media (max-width: 1100px) {
  .home-body {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 760px) {
  .home-header {
    flex-direction: column;
    align-items: flex-start;
  }

  .header-actions {
    flex-wrap: wrap;
  }

  .toolbar {
    grid-template-columns: 1fr;
  }
}
</style>
