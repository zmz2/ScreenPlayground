<template>
  <section class="history-page" data-testid="screenchat-history-page">
    <div class="history-header-panel">
      <header class="history-header">
        <div>
          <p class="eyebrow">Chat History</p>
          <h1>Chat History</h1>
          <p class="subtitle">
            {{ unreadTotal }} unread messages
          </p>
        </div>
        <div class="header-actions">
          <button class="outline-btn" type="button" @click="reloadConversations">Refresh</button>
          <button class="solid-btn" data-testid="screenchat-history-back" type="button" @click="goHome">Back to Inbox</button>
        </div>
      </header>
    </div>

    <article class="card">
      <header class="card-head">
        <h2>Recent Actions</h2>
        <button class="solid-btn" data-testid="screenchat-save-checkpoint" type="button" @click="saveCheckpoint">
          Save Current Filter
        </button>
      </header>
      <v-progress-linear v-if="loadingList" class="list-progress" color="primary" indeterminate />
      <v-alert
        v-if="error"
        border="start"
        border-color="error"
        class="list-alert"
        type="error"
      >
        {{ error }}
      </v-alert>
      <div v-if="actionHistory.length > 0" class="history-list">
        <article v-for="entry in actionHistory" :key="entry.id" class="history-item">
          <div>
            <strong>{{ entry.title || 'Chat Record' }}</strong>
            <p>{{ entry.detail || 'Chat state at this moment has been recorded.' }}</p>
            <small>{{ entry.createdAt }}</small>
          </div>
          <div class="history-meta">
            <span>{{ entry.summary?.contact || 'No chat selected' }}</span>
            <span>Unread {{ entry.summary?.unreadCount || 0 }}</span>
            <span>Pinned {{ entry.summary?.pinnedCount || 0 }}</span>
          </div>
          <div class="item-actions">
            <v-menu>
              <template #activator="{ props: menuProps }">
                <button class="ghost more-btn" type="button" v-bind="menuProps">
                  <v-icon icon="mdi-dots-horizontal" size="18" />
                </button>
              </template>
              <v-list density="compact" min-width="140">
                <v-list-item @click="restoreEntry(entry)">
                  <template #prepend><v-icon icon="mdi-play-circle-outline" size="18" /></template>
                  <v-list-item-title>Continue from this</v-list-item-title>
                </v-list-item>
                <v-list-item @click="openEntry(entry)">
                  <template #prepend><v-icon icon="mdi-open-in-new" size="18" /></template>
                  <v-list-item-title>Open corresponding page</v-list-item-title>
                </v-list-item>
              </v-list>
            </v-menu>
          </div>
        </article>
      </div>
      <div v-else class="empty-state">
        <strong>No action records yet</strong>
        <p>Key actions after handling messages will be recorded here for easy continuation.</p>
      </div>
    </article>

    <article class="card">
      <header class="card-head">
        <h2>Contacts Overview</h2>
        <span>{{ conversations.length }} chats</span>
      </header>
      <div v-if="conversations.length > 0" class="relationship-list">
        <article v-for="conversation in conversations" :key="conversation.id" class="relationship-item">
          <div class="identity">
            <v-avatar size="40">
              <v-img :alt="conversation.contact.name" :src="conversation.contact.avatar" />
            </v-avatar>
            <div>
              <strong>{{ conversation.contact.name }}</strong>
              <p>{{ conversation.lastMessage || 'No messages yet' }}</p>
            </div>
          </div>
          <div class="flags">
            <span v-if="conversation.blocked" class="flag-badge blocked">Blocked</span>
            <span v-else-if="conversation.specialCare" class="flag-badge special">Special Care</span>
            <span v-else-if="conversation.unreadCount" class="flag-badge unread">Unread {{ conversation.unreadCount }}</span>
          </div>
          <div class="item-actions">
            <button class="ghost primary-action" type="button" @click="openConversation(conversation)">Open Chat</button>
            <v-menu>
              <template #activator="{ props: menuProps }">
                <button class="ghost more-btn" type="button" v-bind="menuProps">
                  <v-icon icon="mdi-dots-horizontal" size="18" />
                  More
                </button>
              </template>
              <v-list density="compact" min-width="140">
                <v-list-item :disabled="!conversation.unreadCount" @click="markRead(conversation)">
                  <template #prepend><v-icon icon="mdi-check-circle-outline" size="18" /></template>
                  <v-list-item-title>Mark as Read</v-list-item-title>
                </v-list-item>
                <v-list-item @click="togglePin(conversation)">
                  <template #prepend><v-icon :icon="conversation.pinned ? 'mdi-pin-off' : 'mdi-pin'" size="18" /></template>
                  <v-list-item-title>{{ conversation.pinned ? 'Unpin' : 'Pin' }}</v-list-item-title>
                </v-list-item>
                <v-list-item @click="toggleSpecial(conversation)">
                  <template #prepend><v-icon :icon="conversation.specialCare ? 'mdi-heart-off' : 'mdi-heart'" size="18" /></template>
                  <v-list-item-title>{{ conversation.specialCare ? 'Remove Special Care' : 'Special Care' }}</v-list-item-title>
                </v-list-item>
                <v-list-item @click="toggleBlock(conversation)">
                  <template #prepend><v-icon :icon="conversation.blocked ? 'mdi-account-check' : 'mdi-account-cancel'" size="18" /></template>
                  <v-list-item-title>{{ conversation.blocked ? 'Unblock' : 'Block' }}</v-list-item-title>
                </v-list-item>
              </v-list>
            </v-menu>
          </div>
        </article>
      </div>
      <div v-else class="empty-state">
        <strong>No chats</strong>
        <p>Relationship list will not show contacts when inbox is empty.</p>
      </div>
    </article>
  </section>
</template>

<script setup>
  import { storeToRefs } from 'pinia'
  import { computed, onMounted } from 'vue'
  import { onBeforeRouteLeave, useRoute, useRouter } from 'vue-router'
  import { setUseOllama } from '@/apps/screenchat/services/mockApi'
  import { useChatStore } from '@/apps/screenchat/stores/chat'

  const route = useRoute()
  const router = useRouter()
  const chatStore = useChatStore()

  const {
    conversations,
    loadingList,
    error,
    unreadTotal,
    pinnedCount,
    specialCount,
    blockedCount,
  } = storeToRefs(chatStore)

  const actionHistory = computed(() => chatStore.actionHistory)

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

  function goHome () {
    router.push({ path: '/apps/screenchat' })
  }

  function reloadConversations () {
    chatStore.loadConversations()
  }

  function saveCheckpoint () {
    chatStore.saveCheckpoint(route.fullPath, 'history')
  }

  function restoreEntry (entry) {
    const targetPath = chatStore.restoreAction(entry.id)
    router.push({ path: targetPath || '/apps/screenchat' })
  }

  function openEntry (entry) {
    const targetPath = entry?.route || '/apps/screenchat'
    router.push({ path: targetPath })
  }

  function openConversation (conversation) {
    router.push({ path: `/apps/screenchat/chat/${conversation.id}` })
  }

  function togglePin (conversation) {
    chatStore.togglePin(conversation.id, { route: route.fullPath, pane: 'history' })
  }

  function toggleSpecial (conversation) {
    chatStore.toggleSpecial(conversation.id, { route: route.fullPath, pane: 'history' })
  }

  function toggleBlock (conversation) {
    chatStore.toggleBlock(conversation.id, { route: route.fullPath, pane: 'history' })
  }

  function markRead (conversation) {
    chatStore.markRead(conversation.id, { route: route.fullPath, pane: 'history' })
  }
</script>

<style scoped>
.history-page {
  --brand-color: #7c3aed;
  --brand-color-dark: #5b21b6;
  min-height: 100vh;
  padding: 22px;
  background: #f4f7fb;
  display: grid;
  gap: 14px;
}

.history-header-panel {
  background: linear-gradient(135deg, #1e1b4b 0%, #312e81 50%, #1e1b4b 100%);
  margin: -22px -22px 0 -22px;
  padding: 28px 22px 22px;
  border-radius: 0 0 24px 24px;
}

.history-header-panel .eyebrow,
.history-header-panel h1,
.history-header-panel .subtitle {
  color: #e0e7ff;
}

.history-header {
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
  font-size: clamp(1.7rem, 2.4vw, 2.2rem);
}

.subtitle {
  margin: 0;
  color: #475569;
}

.header-actions {
  display: flex;
  gap: 8px;
}

.card {
  background: #fff;
  border-radius: 18px;
  box-shadow: 0 14px 28px rgba(15, 23, 42, 0.08);
  border: 1px solid rgba(15, 23, 42, 0.06);
  padding: 14px;
}

.card-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
}

h2 {
  margin: 0;
  font-size: 1.15rem;
}

.list-alert {
  margin: 10px 0 0;
}

.list-progress {
  margin-top: 10px;
}

.history-list,
.relationship-list {
  margin-top: 10px;
  display: grid;
  gap: 8px;
}

.history-item,
.relationship-item {
  border: 1px solid #dbe4ef;
  border-radius: 12px;
  background: #f9fbff;
  padding: 10px;
  display: grid;
  gap: 8px;
}

.history-item p {
  margin: 4px 0;
  color: #4b5d75;
}

.history-item small {
  color: #64748b;
}

.history-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.history-meta span,
.flags span {
  border-radius: 999px;
  padding: 3px 10px;
  background: #e9eff8;
  font-size: 12px;
  color: #3e5470;
}

.identity {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 10px;
  align-items: center;
}

.identity p {
  margin: 4px 0 0;
  color: #566980;
}

.flags {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.flag-badge {
  border-radius: 999px;
  padding: 3px 10px;
  font-size: 12px;
  background: #e9eff8;
  color: #3e5470;
}

.flag-badge.blocked {
  background: #fee2e2;
  color: #b91c1c;
}

.flag-badge.special {
  background: #fce7f3;
  color: #9d174d;
}

.flag-badge.unread {
  background: #dbeafe;
  color: #1e40af;
}

.item-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.empty-state {
  margin-top: 10px;
  border: 1px dashed #c8d3e0;
  border-radius: 12px;
  padding: 16px;
}

.empty-state p {
  margin: 6px 0 0;
  color: #64748b;
}

.ghost,
.outline-btn,
.solid-btn {
  min-height: 34px;
  border-radius: 999px;
  border: 1px solid transparent;
  padding: 0 14px;
  cursor: pointer;
}

.ghost,
.outline-btn {
  border-color: rgba(15, 23, 42, 0.14);
  background: #fff;
  color: #1e293b;
}

.solid-btn {
  background: var(--brand-color);
  color: #fff;
}

.solid-btn:hover {
  background: var(--brand-color-dark);
}

.primary-action {
  color: var(--brand-color);
}

.more-btn {
  display: flex;
  align-items: center;
  gap: 4px;
  color: #64748b;
}

@media (max-width: 880px) {
  .history-header {
    flex-direction: column;
    align-items: flex-start;
  }

  .header-actions {
    flex-wrap: wrap;
  }
}
</style>
