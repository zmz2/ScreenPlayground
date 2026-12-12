<template>
  <v-container class="screenchat-chat-shell py-4" data-testid="screenchat-chat-shell" fluid>
    <v-row class="chat-layout" no-gutters>
      <v-col class="pr-md-2 mb-4 mb-md-0" cols="12" md="4">
        <div class="list-panel">
          <div class="panel-head">
            <div>
              <div class="text-overline text-medium-emphasis">Chat List</div>
              <div class="text-subtitle-1 font-weight-bold">Recent Conversations</div>
            </div>
            <div class="head-actions">
              <v-btn data-testid="screenchat-back-to-inbox" prepend-icon="mdi-home-outline" size="small" variant="text" @click="openHome">
                Back to Inbox
              </v-btn>
              <v-btn prepend-icon="mdi-history" size="small" variant="text" @click="openHistory">
                Chat History
              </v-btn>
            </div>
          </div>

          <v-text-field
            v-model="search"
            clearable
            density="comfortable"
            hide-details
            label="Search contacts or content"
            prepend-inner-icon="mdi-magnify"
            @click:clear="onSearch"
            @keydown.enter.prevent="onSearch"
          />
          <div class="filter-row">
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
          </div>

          <v-alert
            v-if="error"
            border="start"
            border-color="error"
            class="mt-3 mb-2"
            type="error"
          >
            {{ error }}
          </v-alert>

          <v-progress-linear
            v-if="loadingList && conversations.length === 0"
            class="my-2"
            color="primary"
            indeterminate
          />

          <v-list class="rounded-lg mt-2 inbox-list" color="surface" lines="two">
            <ChatListItem
              v-for="item in conversations"
              :key="item.id"
              :conversation="item"
              @pin="onPin"
              @read="onMarkRead"
              @select="openConversation"
            />
          </v-list>
        </div>
      </v-col>

      <v-col cols="12" md="8">
        <v-card class="chat-panel" elevation="1">
          <div class="chat-head">
            <div>
              <div class="text-h6 font-weight-bold" data-testid="screenchat-chat-name">
                {{ conversation?.contact?.name || 'Select a conversation' }}
              </div>
              <div class="text-caption text-medium-emphasis">
                Unread {{ conversation?.unreadCount || 0 }} · {{ conversation?.messages?.length || 0 }} messages total
              </div>
            </div>
            <div class="chat-head-actions">
              <v-btn
                :color="conversation?.pinned ? 'amber-darken-2' : undefined"
                data-testid="screenchat-toggle-pin"
                density="comfortable"
                :disabled="!conversation"
                :prepend-icon="conversation?.pinned ? 'mdi-pin' : 'mdi-pin-outline'"
                variant="text"
                @click="onTogglePin"
              >
                {{ conversation?.pinned ? 'Unpin' : 'Pin' }}
              </v-btn>
              <v-btn
                data-testid="screenchat-mark-read"
                density="comfortable"
                :disabled="!conversation"
                variant="text"
                @click="onMarkRead()"
              >
                Mark as Read
              </v-btn>
            </div>
          </div>

          <v-skeleton-loader v-if="loadingConversation && !conversation" type="list-item-two-line@6" />

          <template v-else-if="conversation">
            <v-alert
              v-if="conversation.blocked"
              border="start"
              border-color="warning"
              class="mb-2"
              type="warning"
            >
              This contact is blocked. Cannot send new messages.
            </v-alert>

            <v-sheet ref="conversationBox" class="conversation-box rounded-lg">
              <div v-for="message in conversation.messages" :key="message.id" class="message-line">
                <ChatMessageBubble
                  :contact-avatar="conversation.contact.avatar"
                  :contact-name="conversation.contact.name"
                  :message="message"
                  :self-avatar="selfAvatar"
                  @action="onMessageAction"
                  @forward="openForwardDialog"
                  @open-red-packet="onOpenRedPacket"
                  @recall="onRecall"
                />
              </div>
            </v-sheet>

            <div class="tool-row">
              <v-menu>
                <template #activator="{ props }">
                  <v-btn v-bind="props" prepend-icon="mdi-emoticon-outline" variant="text">
                    Emoji
                  </v-btn>
                </template>
                <v-card class="pa-2" min-width="220">
                  <div class="emoji-grid">
                    <v-btn
                      v-for="emoji in emojiList"
                      :key="emoji"
                      class="emoji-btn"
                      variant="text"
                      @click="appendEmoji(emoji)"
                    >
                      {{ emoji }}
                    </v-btn>
                  </div>
                </v-card>
              </v-menu>
              <v-btn :disabled="!conversation" prepend-icon="mdi-image-outline" variant="text" @click="triggerFile('image')">
                Image
              </v-btn>
              <v-btn :disabled="!conversation" prepend-icon="mdi-file-outline" variant="text" @click="triggerFile('file')">
                File
              </v-btn>
              <v-btn :disabled="!conversation" prepend-icon="mdi-video-outline" variant="text" @click="triggerFile('video')">
                Video
              </v-btn>
              <v-spacer />
              <v-btn
                color="error"
                :disabled="!conversation"
                size="small"
                variant="text"
                @click="onClear"
              >
                Clear Chat
              </v-btn>
            </div>

            <v-textarea
              v-model="draft"
              auto-grow
              class="mt-2"
              density="comfortable"
              :disabled="conversation?.blocked"
              hide-details
              label="Type a message"
              max-length="5000"
              max-rows="4"
              rows="2"
              @keydown.enter.exact.prevent="onSend"
              @keydown.enter.shift.stop
            />
            <div class="send-row">
              <span class="text-caption text-medium-emphasis">Enter to send, Shift + Enter for new line.</span>
              <v-btn
                color="primary"
                data-testid="screenchat-send"
                :disabled="!draft.trim() || !conversation || conversation.blocked"
                prepend-icon="mdi-send"
                @click="onSend"
              >
                Send
              </v-btn>
            </div>
          </template>

          <div v-else class="pa-6 text-center text-medium-emphasis">
            Select a contact on the left to start chatting.
          </div>
        </v-card>
      </v-col>
    </v-row>

    <v-dialog v-model="forwardDialog" max-width="420">
      <v-card>
        <v-card-title class="text-subtitle-1 font-weight-medium">Select conversation to forward</v-card-title>
        <v-card-text>
          <v-select
            v-model="forwardTarget"
            density="comfortable"
            item-title="label"
            item-value="value"
            :items="forwardOptions"
            label="Send to"
          />
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn variant="text" @click="forwardDialog = false">Cancel</v-btn>
          <v-btn color="primary" variant="flat" @click="confirmForward">Forward</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <input
      ref="imageInput"
      accept="image/*"
      class="d-none"
      type="file"
      @change="onFileSelected('image', $event)"
    >
    <input ref="fileInput" class="d-none" type="file" @change="onFileSelected('file', $event)">
    <input
      ref="videoInput"
      accept="video/*"
      class="d-none"
      type="file"
      @change="onFileSelected('video', $event)"
    >

    <v-snackbar v-model="entrySnack.show" color="primary" :timeout="1500">
      {{ entrySnack.text }}
    </v-snackbar>
  </v-container>
</template>

<script setup>
  import { storeToRefs } from 'pinia'
  import { computed, nextTick, onMounted, ref, watch } from 'vue'
  import { onBeforeRouteLeave, useRoute, useRouter } from 'vue-router'
  import ChatListItem from '@/apps/screenchat/components/ChatListItem.vue'
  import ChatMessageBubble from '@/apps/screenchat/components/ChatMessageBubble.vue'
  import { setUseOllama } from '@/apps/screenchat/services/mockApi'
  import { useChatStore } from '@/apps/screenchat/stores/chat'

  const route = useRoute()
  const router = useRouter()
  const chatStore = useChatStore()
  const {
    activeConversation: conversation,
    loadingConversation,
    error,
    conversations,
    loadingList,
  } = storeToRefs(chatStore)

  const draft = ref('')
  const conversationBox = ref(null)
  const forwardDialog = ref(false)
  const forwardMessageId = ref('')
  const forwardTarget = ref(null)
  const entrySnack = ref({ show: false, text: '' })
  const imageInput = ref(null)
  const fileInput = ref(null)
  const videoInput = ref(null)

  const emojiList = ['😀', '😂', '😉', '😎', '😍', '🤔', '👍', '👏', '🎉', '❤️', '🙏', '👌']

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

  const forwardOptions = computed(() =>
    (() => {
      const base = conversations.value.map(item => ({ label: item.contact.name, value: item.id }))
      if (!conversation.value) return base
      const others = base.filter(item => item.value !== conversation.value.id)
      return others.length > 0 ? others : base
    })(),
  )

  const selfAvatar = computed(() => 'https://api.dicebear.com/7.x/initials/svg?seed=Me')

  onMounted(async () => {
    setUseOllama(true)
    if (!chatStore.sessionActive) {
      await chatStore.startSession()
    } else if (conversations.value.length === 0) {
      await chatStore.loadConversations()
    }
    reloadConversation()
  })

  onBeforeRouteLeave(to => {
    if (!String(to.path || '').startsWith('/apps/screenchat')) {
      chatStore.endSession()
    }
  })

  watch(
    () => route.params.id,
    () => reloadConversation(),
  )

  watch(
    () => conversation.value?.messages?.length,
    () => {
      scrollToBottom()
    },
  )

  async function reloadConversation () {
    const id = route.params.id
    if (!id) return
    await chatStore.fetchConversation(id)
    if (conversation.value) {
      chatStore.markRead(conversation.value.id, { route: route.fullPath, pane: 'chat', skipHistory: true })
      scrollToBottom()
    }
  }

  function onSearch () {
    chatStore.loadConversations()
  }

  function onFilterChange () {
    chatStore.loadConversations()
  }

  function openConversation (item) {
    router.push({ path: `/apps/screenchat/chat/${item.id}` })
  }

  function onPin (item) {
    chatStore.togglePin(item.id, { route: route.fullPath, pane: 'chat' })
  }

  function onMarkRead (item) {
    const targetId = item?.id || conversation.value?.id
    if (targetId) chatStore.markRead(targetId, { route: route.fullPath, pane: 'chat' })
  }

  function onTogglePin () {
    if (conversation.value) {
      chatStore.togglePin(conversation.value.id, { route: route.fullPath, pane: 'chat' })
    }
  }

  async function onClear () {
    if (!conversation.value) return
    await chatStore.clearConversation(conversation.value.id, { route: route.fullPath, pane: 'chat' })
  }

  async function onSend () {
    if (!conversation.value || !draft.value.trim() || conversation.value.blocked) return
    const content = draft.value
    draft.value = ''
    await chatStore.sendMessage(conversation.value.id, content, { route: route.fullPath, pane: 'chat' })
  }

  function appendEmoji (emoji) {
    draft.value = `${draft.value}${emoji}`
  }

  function triggerFile (type) {
    const map = {
      image: imageInput,
      file: fileInput,
      video: videoInput,
    }
    map[type]?.value?.click()
  }

  function formatSize (bytes = 0) {
    if (!bytes) return ''
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
    return `${(bytes / 1024 / 1024).toFixed(1)} MB`
  }

  async function onFileSelected (type, event) {
    if (!conversation.value || conversation.value.blocked) return
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    const url = URL.createObjectURL(file)
    const meta = {
      name: file.name,
      size: formatSize(file.size),
      url,
      format: file.name.split('.').pop(),
    }
    if (type === 'video') {
      meta.duration = '00:20'
    }
    await chatStore.sendAttachment(conversation.value.id, type, {
      meta,
      content: type === 'image' ? '[Image]' : (type === 'video' ? '[Video]' : '[File]'),
    }, { route: route.fullPath, pane: 'chat' })
  }

  function openForwardDialog (message) {
    forwardMessageId.value = message.id
    forwardTarget.value = forwardOptions.value[0]?.value || null
    forwardDialog.value = true
  }

  async function confirmForward () {
    if (!forwardTarget.value || !forwardMessageId.value) return
    await chatStore.forwardMessage(forwardMessageId.value, forwardTarget.value, { route: route.fullPath, pane: 'chat' })
    forwardDialog.value = false
  }

  function onRecall (message) {
    chatStore.recallMessage(message.id, { route: route.fullPath, pane: 'chat' })
  }

  function onOpenRedPacket (message) {
    chatStore.openRedPacket(message.id, { route: route.fullPath, pane: 'chat' })
  }

  async function onMessageAction (payload) {
    const { type, message } = payload
    if (!message) return
    switch (type) {
      case 'copy': {
        copyMessage(message)
        break
      }
      case 'delete': {
        await chatStore.deleteMessage(message.id, { route: route.fullPath, pane: 'chat' })
        break
      }
      case 'quote': {
        quoteMessage(message)
        break
      }
      case 'favorite': {
        await chatStore.toggleMessageFavorite(message.id)
        break
      }
      default: {
        break
      }
    }
  }

  function copyMessage (message) {
    if (navigator?.clipboard?.writeText) {
      navigator.clipboard.writeText(message.content || '')
    }
    entrySnack.value = {
      show: true,
      text: 'Message copied',
    }
  }

  function quoteMessage (message) {
    const text = message.content || ''
    draft.value = `${draft.value ? `${draft.value}\n` : ''}> ${text}\n`
  }

  function openHome () {
    router.push({ path: '/apps/screenchat' })
  }

  function openHistory () {
    router.push({ path: '/apps/screenchat/history' })
  }

  function scrollToBottom () {
    nextTick(() => {
      const el = conversationBox.value?.$el || conversationBox.value
      if (el && el.scrollHeight !== undefined) {
        el.scrollTop = el.scrollHeight
      }
    })
  }
</script>

<style scoped>
.screenchat-chat-shell {
  background:
    radial-gradient(circle at top left, rgba(59, 130, 246, 0.08), transparent 22%),
    linear-gradient(180deg, #fbfcfe 0%, #eef4fb 100%);
}

.chat-layout {
  min-height: 75vh;
}

.list-panel {
  padding: 14px;
  border-radius: 18px;
  border: 1px solid rgba(20, 49, 72, 0.1);
  background: rgba(255, 255, 255, 0.92);
  box-shadow: 0 14px 26px rgba(20, 49, 72, 0.05);
}

.panel-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 8px;
  margin-bottom: 10px;
}

.head-actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
}

.filter-row {
  display: flex;
  gap: 8px;
  margin-top: 6px;
}

.inbox-list {
  max-height: calc(100vh - 250px);
  overflow-y: auto;
}

.chat-panel {
  min-height: 68vh;
  padding: 16px;
  display: flex;
  flex-direction: column;
}

.chat-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 10px;
  border-bottom: 1px solid rgba(0, 0, 0, 0.06);
  padding-bottom: 10px;
  margin-bottom: 12px;
}

.chat-head-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.conversation-box {
  min-height: 280px;
  max-height: calc(100vh - 350px);
  overflow-y: auto;
  padding: 12px;
  border: 1px solid rgba(0, 0, 0, 0.05);
  flex: 1;
  background: linear-gradient(180deg, #fdfdfd 0%, #f7f8fb 100%);
}

.tool-row {
  margin-top: 8px;
  display: flex;
  gap: 6px;
  align-items: center;
  flex-wrap: wrap;
}

.send-row {
  margin-top: 8px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
}

.emoji-grid {
  display: grid;
  grid-template-columns: repeat(6, 1fr);
  gap: 4px;
}

.emoji-btn {
  min-width: 36px;
  padding: 4px;
}

.message-line + .message-line {
  margin-top: 4px;
}

@media (max-width: 960px) {
  .panel-head {
    flex-direction: column;
  }

  .head-actions {
    justify-content: flex-start;
  }

  .filter-row {
    flex-wrap: wrap;
  }

  .chat-head {
    flex-direction: column;
  }

  .send-row {
    flex-direction: column;
    align-items: flex-start;
  }
}
</style>
