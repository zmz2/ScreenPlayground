<template>
  <section class="contacts-page" data-testid="screenchat-contacts-page">
    <div class="contacts-header-panel">
      <header class="contacts-header">
        <div>
          <p class="eyebrow">Contacts</p>
          <h1>Contacts</h1>
          <p class="subtitle">
            {{ contactsPool.length }} contacts
          </p>
        </div>
        <div class="header-actions">
          <button class="outline-btn" data-testid="screenchat-contacts-back" type="button" @click="goHome">Back to Inbox</button>
        </div>
      </header>
    </div>

    <section class="search-section">
      <v-text-field
        v-model="searchQuery"
        clearable
        density="comfortable"
        hide-details
        label="Search contacts"
        prepend-inner-icon="mdi-magnify"
        @click:clear="searchQuery = ''"
      />
    </section>

    <!-- Tags Section -->
    <section class="tags-section">
      <h3 class="section-title">Tags</h3>
      <div class="tags-list">
        <v-chip
          v-for="tag in allTags"
          :key="tag"
          class="tag-chip"
          :color="selectedTag === tag ? 'primary' : 'default'"
          @click="toggleTagFilter(tag)"
        >
          {{ tag }}
        </v-chip>
        <v-chip
          v-if="selectedTag"
          color="warning"
          variant="outlined"
          @click="selectedTag = ''"
        >
          Clear Filter
        </v-chip>
      </div>
    </section>

    <!-- Archived Conversations -->
    <section v-if="archivedConversations.length > 0" class="archived-section">
      <div class="section-header">
        <h3 class="section-title">
          <v-icon icon="mdi-archive" size="18" />
          Archived ({{ archivedConversations.length }})
        </h3>
        <button class="text-btn" type="button" @click="showArchived = !showArchived">
          {{ showArchived ? 'Hide' : 'Show' }}
        </button>
      </div>
      <div v-if="showArchived" class="contacts-list">
        <div
          v-for="conv in archivedConversations"
          :key="conv.id"
          class="contact-item archived"
        >
          <div class="contact-avatar">
            <v-avatar size="44">
              <v-img :alt="conv.contact?.name" :src="conv.contact?.avatar" />
            </v-avatar>
          </div>
          <div class="contact-info">
            <strong>{{ conv.contact?.name }}</strong>
            <p>{{ conv.lastMessage || 'No messages' }}</p>
          </div>
          <div class="contact-actions">
            <v-btn size="small" variant="text" @click="unarchiveConversation(conv.id)">
              Unarchive
            </v-btn>
          </div>
        </div>
      </div>
    </section>

    <!-- Contacts List -->
    <section class="contacts-list-section">
      <div class="section-header">
        <h3 class="section-title">All Contacts</h3>
        <span class="count-badge">{{ filteredContacts.length }}</span>
      </div>

      <div v-if="filteredContacts.length > 0" class="contacts-list">
        <div
          v-for="conv in filteredContacts"
          :key="conv.id"
          class="contact-item"
          :class="{ 'has-tags': conv.tags?.length }"
        >
          <div class="contact-avatar" @click="openConversation(conv)">
            <v-avatar size="44">
              <v-img :alt="conv.contact?.name" :src="conv.contact?.avatar" />
            </v-avatar>
          </div>
          <div class="contact-info" @click="openConversation(conv)">
            <div class="contact-name-row">
              <strong>{{ conv.contact?.name }}</strong>
              <div class="contact-tags">
                <span v-for="tag in conv.tags" :key="tag" class="contact-tag">{{ tag }}</span>
              </div>
            </div>
            <p class="contact-preview">{{ conv.lastMessage || 'No messages' }}</p>
            <div class="contact-meta">
              <span v-if="conv.unreadCount" class="unread-badge">{{ conv.unreadCount }} unread</span>
              <span v-if="conv.pinned" class="pinned-badge">Pinned</span>
            </div>
          </div>
          <div class="contact-actions">
            <v-menu>
              <template #activator="{ props: menuProps }">
                <button class="ghost more-btn" type="button" v-bind="menuProps">
                  <v-icon icon="mdi-dots-vertical" size="18" />
                </button>
              </template>
              <v-list density="compact" min-width="160">
                <v-list-item @click="openConversation(conv)">
                  <template #prepend><v-icon icon="mdi-chat-outline" size="18" /></template>
                  <v-list-item-title>Open Chat</v-list-item-title>
                </v-list-item>
                <v-list-item @click="archiveConversation(conv.id)">
                  <template #prepend><v-icon icon="mdi-archive-outline" size="18" /></template>
                  <v-list-item-title>Archive</v-list-item-title>
                </v-list-item>
                <v-list-item @click="togglePin(conv)">
                  <template #prepend><v-icon :icon="conv.pinned ? 'mdi-pin-off' : 'mdi-pin'" size="18" /></template>
                  <v-list-item-title>{{ conv.pinned ? 'Unpin' : 'Pin' }}</v-list-item-title>
                </v-list-item>
                <v-list-item @click="toggleSpecial(conv)">
                  <template #prepend><v-icon :icon="conv.specialCare ? 'mdi-heart-off' : 'mdi-heart'" size="18" /></template>
                  <v-list-item-title>{{ conv.specialCare ? 'Remove Special Care' : 'Special Care' }}</v-list-item-title>
                </v-list-item>
                <v-list-item @click="addTagDialog(conv)">
                  <template #prepend><v-icon icon="mdi-tag-plus" size="18" /></template>
                  <v-list-item-title>Add Tag</v-list-item-title>
                </v-list-item>
                <v-list-item v-if="conv.tags?.length" @click="manageTagsDialog(conv)">
                  <template #prepend><v-icon icon="mdi-tag-multiple" size="18" /></template>
                  <v-list-item-title>Manage Tags</v-list-item-title>
                </v-list-item>
              </v-list>
            </v-menu>
          </div>
        </div>
      </div>

      <div v-else class="empty-state">
        <v-icon color="grey-lighten-1" icon="mdi-account-group-outline" size="64" />
        <p>No contacts found</p>
      </div>
    </section>

    <!-- Add Tag Dialog -->
    <v-dialog v-model="showTagDialog" max-width="360">
      <v-card>
        <v-card-title>Add Tag</v-card-title>
        <v-card-text>
          <p class="dialog-contact-name">{{ tagTargetConversation?.contact?.name }}</p>
          <v-combobox
            v-model="newTag"
            chips
            clearable
            :items="existingTags"
            label="Enter or select tag"
          />
        </v-card-text>
        <v-card-actions>
          <v-btn variant="text" @click="showTagDialog = false">Cancel</v-btn>
          <v-btn color="primary" variant="flat" @click="applyTag">Add Tag</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- Manage Tags Dialog -->
    <v-dialog v-model="showManageTagsDialog" max-width="360">
      <v-card>
        <v-card-title>Manage Tags</v-card-title>
        <v-card-text>
          <p class="dialog-contact-name">{{ tagTargetConversation?.contact?.name }}</p>
          <div class="manage-tags-list">
            <div v-for="tag in tagTargetConversation?.tags" :key="tag" class="manage-tag-item">
              <span>{{ tag }}</span>
              <v-btn color="error" size="x-small" variant="text" @click="removeTag(tag)">
                <v-icon icon="mdi-close" size="14" />
              </v-btn>
            </div>
            <p v-if="!tagTargetConversation?.tags?.length" class="no-tags-text">No tags</p>
          </div>
          <v-text-field
            v-model="newTagInput"
            density="compact"
            label="Add new tag"
            variant="outlined"
            @keydown.enter.prevent="addNewTag"
          />
        </v-card-text>
        <v-card-actions>
          <v-btn variant="text" @click="showManageTagsDialog = false">Close</v-btn>
          <v-btn color="primary" :disabled="!newTagInput.trim()" variant="flat" @click="addNewTag">Add</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </section>
</template>

<script setup>
  import { computed, onMounted, ref } from 'vue'
  import { useRoute, useRouter } from 'vue-router'
  import { setUseOllama } from '@/apps/screenchat/services/mockApi'
  import { useChatStore } from '@/apps/screenchat/stores/chat'

  const router = useRouter()
  const route = useRoute()
  const chatStore = useChatStore()

  const searchQuery = ref('')
  const selectedTag = ref('')
  const showArchived = ref(false)
  const showTagDialog = ref(false)
  const showManageTagsDialog = ref(false)
  const tagTargetConversation = ref(null)
  const newTag = ref([])
  const newTagInput = ref('')

  const contactsPool = computed(() => chatStore.contactsPool)
  const archivedConversations = computed(() => chatStore.getArchivedConversations())
  const allTags = computed(() => chatStore.allTags)
  const existingTags = computed(() => chatStore.allTags)

  const filteredContacts = computed(() => {
    let contacts = chatStore.conversations.filter(c => !c.archived)

    if (selectedTag.value) {
      contacts = contacts.filter(c => c.tags?.includes(selectedTag.value))
    }

    if (searchQuery.value.trim()) {
      const query = searchQuery.value.toLowerCase()
      contacts = contacts.filter(c =>
        c.contact?.name?.toLowerCase().includes(query)
        || c.lastMessage?.toLowerCase().includes(query),
      )
    }

    return contacts
  })

  onMounted(async () => {
    setUseOllama(true)
    chatStore.navigateToContacts()
    if (!chatStore.sessionActive) {
      await chatStore.startSession()
      return
    }
    await chatStore.loadConversations()
  })

  function goHome () {
    router.push({ path: '/apps/screenchat' })
  }

  function openConversation (conv) {
    router.push({ path: `/apps/screenchat/chat/${conv.id}` })
  }

  function archiveConversation (conversationId) {
    chatStore.toggleConversationArchived(conversationId, { route: route.fullPath, pane: 'contacts' })
  }

  function unarchiveConversation (conversationId) {
    chatStore.toggleConversationArchived(conversationId, { route: route.fullPath, pane: 'contacts' })
  }

  function togglePin (conv) {
    chatStore.togglePin(conv.id, { route: route.fullPath, pane: 'contacts' })
  }

  function toggleSpecial (conv) {
    chatStore.toggleSpecial(conv.id, { route: route.fullPath, pane: 'contacts' })
  }

  function toggleTagFilter (tag) {
    selectedTag.value = selectedTag.value === tag ? '' : tag
  }

  function addTagDialog (conv) {
    tagTargetConversation.value = conv
    newTag.value = []
    showTagDialog.value = true
  }

  function manageTagsDialog (conv) {
    tagTargetConversation.value = conv
    newTagInput.value = ''
    showManageTagsDialog.value = true
  }

  function applyTag () {
    if (!tagTargetConversation.value || !newTag.value?.length) return
    for (const tag of newTag.value) {
      if (typeof tag === 'string' && tag.trim()) {
        chatStore.addTagToConversation(tagTargetConversation.value.id, tag.trim())
      }
    }
    showTagDialog.value = false
    newTag.value = []
  }

  function addNewTag () {
    if (!tagTargetConversation.value || !newTagInput.value.trim()) return
    chatStore.addTagToConversation(tagTargetConversation.value.id, newTagInput.value.trim())
    newTagInput.value = ''
  }

  function removeTag (tag) {
    if (!tagTargetConversation.value) return
    chatStore.removeTagFromConversation(tagTargetConversation.value.id, tag)
  }
</script>

<style scoped>
.contacts-page {
  --brand-color: #7c3aed;
  min-height: 100vh;
  padding: 22px;
  background: #f4f7fb;
}

.contacts-header-panel {
  background: linear-gradient(135deg, #1e1b4b 0%, #312e81 50%, #1e1b4b 100%);
  margin: -22px -22px 0 -22px;
  padding: 28px 22px 22px;
  border-radius: 0 0 24px 24px;
}

.contacts-header-panel .eyebrow,
.contacts-header-panel h1,
.contacts-header-panel .subtitle {
  color: #e0e7ff;
}

.contacts-header {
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

.search-section {
  margin-top: 16px;
}

.tags-section {
  margin-top: 16px;
  background: white;
  border-radius: 16px;
  padding: 14px;
}

.section-title {
  margin: 0 0 10px;
  font-size: 0.95rem;
  font-weight: 600;
  color: #333;
  display: flex;
  align-items: center;
  gap: 6px;
}

.tags-list {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.tag-chip {
  cursor: pointer;
}

.archived-section {
  margin-top: 14px;
  background: white;
  border-radius: 16px;
  padding: 14px;
}

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10px;
}

.count-badge {
  background: #e9eff8;
  color: #3e5470;
  padding: 2px 10px;
  border-radius: 999px;
  font-size: 12px;
}

.contacts-list-section {
  margin-top: 14px;
  background: white;
  border-radius: 16px;
  padding: 14px;
}

.contacts-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.contact-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px;
  border-radius: 12px;
  background: #f9fbff;
  border: 1px solid #dbe4ef;
}

.contact-item.archived {
  opacity: 0.7;
  background: #f5f5f5;
}

.contact-avatar {
  flex-shrink: 0;
  cursor: pointer;
}

.contact-info {
  flex: 1;
  min-width: 0;
  cursor: pointer;
}

.contact-name-row {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.contact-info strong {
  font-size: 0.95rem;
  color: #1e293b;
}

.contact-tags {
  display: flex;
  gap: 4px;
  flex-wrap: wrap;
}

.contact-tag {
  background: #e0e7ff;
  color: #4338ca;
  padding: 1px 6px;
  border-radius: 4px;
  font-size: 0.7rem;
}

.contact-preview {
  margin: 4px 0 0;
  font-size: 0.85rem;
  color: #566980;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.contact-meta {
  display: flex;
  gap: 8px;
  margin-top: 4px;
}

.unread-badge {
  background: #dbeafe;
  color: #1e40af;
  padding: 1px 6px;
  border-radius: 4px;
  font-size: 0.7rem;
}

.pinned-badge {
  background: #fce7f3;
  color: #9d174d;
  padding: 1px 6px;
  border-radius: 4px;
  font-size: 0.7rem;
}

.contact-actions {
  flex-shrink: 0;
}

.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  padding: 40px;
  color: #888;
}

.dialog-contact-name {
  font-weight: 600;
  color: #333;
  margin: 0 0 12px;
}

.manage-tags-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-bottom: 12px;
}

.manage-tag-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 6px 10px;
  background: #f0f0ff;
  border-radius: 8px;
}

.no-tags-text {
  color: #999;
  font-size: 0.9rem;
  text-align: center;
  margin: 8px 0;
}

.text-btn {
  padding: 4px 10px;
  background: transparent;
  border: none;
  color: var(--brand-color);
  cursor: pointer;
  font-size: 0.85rem;
}

.ghost,
.outline-btn {
  min-height: 34px;
  border-radius: 999px;
  border: 1px solid rgba(15, 23, 42, 0.14);
  padding: 0 14px;
  cursor: pointer;
  background: #fff;
  color: #1e293b;
}

.outline-btn {
  background: transparent;
}

.more-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border-radius: 8px;
  border: none;
  background: transparent;
  color: #64748b;
  cursor: pointer;
}
</style>
