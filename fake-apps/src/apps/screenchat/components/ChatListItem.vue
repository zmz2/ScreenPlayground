<template>
  <v-list-item
    class="chat-item"
    :data-testid="`screenchat-list-item-${conversation.id}`"
    lines="two"
    :ripple="false"
    @click="onSelect"
  >
    <template #prepend>
      <v-avatar size="52">
        <v-img :alt="conversation.contact.name" :src="conversation.contact.avatar" />
      </v-avatar>
    </template>

    <v-list-item-title class="d-flex align-center gap-2">
      <span class="text-subtitle-1 font-weight-medium">
        {{ conversation.contact.name }}
      </span>
      <v-chip
        v-if="conversation.pinned"
        color="amber-darken-2"
        size="x-small"
        variant="flat"
      >
        Pinned
      </v-chip>
      <v-chip
        v-if="conversation.specialCare"
        color="primary"
        size="x-small"
        variant="tonal"
      >
        Special
      </v-chip>
      <v-chip
        v-if="conversation.blocked"
        color="error"
        size="x-small"
        variant="tonal"
      >
        Blocked
      </v-chip>
    </v-list-item-title>

    <v-list-item-subtitle class="text-body-2 text-medium-emphasis">
      {{ conversation.lastMessage }}
    </v-list-item-subtitle>

    <template #append>
      <div class="d-flex flex-column align-end text-right">
        <span class="text-caption text-medium-emphasis">
          {{ formattedTime }}
        </span>
        <div class="d-flex align-center mt-1 gap-3">
          <v-badge
            v-if="conversation.unreadCount"
            color="error"
            :content="conversation.unreadCount"
          />
          <div class="text-center">
            <v-btn
              aria-label="Mark as read"
              icon
              size="small"
              :title="'Mark as read'"
              variant="text"
              @click.stop="onMarkRead"
            >
              <v-icon icon="mdi-check-circle-outline" size="18" />
            </v-btn>
            <div class="text-caption text-medium-emphasis">Read</div>
          </div>
          <div class="text-center">
            <v-btn
              aria-label="Pin"
              icon
              size="small"
              :title="conversation.pinned ? 'Unpin' : 'Pin'"
              variant="text"
              @click.stop="onTogglePin"
            >
              <v-icon :icon="conversation.pinned ? 'mdi-pin' : 'mdi-pin-outline'" size="18" />
            </v-btn>
            <div class="text-caption text-medium-emphasis">
              {{ conversation.pinned ? 'Unpin' : 'Pin' }}
            </div>
          </div>
        </div>
      </div>
    </template>
  </v-list-item>
</template>

<script setup>
  import { computed } from 'vue'

  const props = defineProps({
    conversation: {
      type: Object,
      required: true,
    },
  })

  const emit = defineEmits(['select', 'pin', 'read'])

  const formattedTime = computed(() => {
    const value = props.conversation.lastMessageAt
    if (!value) return ''
    const date = new Date(value)
    const now = new Date()
    const isToday = date.toDateString() === now.toDateString()
    return isToday
      ? date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      : date.toLocaleDateString()
  })

  function onSelect () {
    emit('select', props.conversation)
  }

  function onTogglePin () {
    emit('pin', props.conversation)
  }

  function onMarkRead () {
    emit('read', props.conversation)
  }
</script>

<style scoped>
.chat-item {
  border-bottom: 1px solid rgba(0, 0, 0, 0.05);
}

.chat-item :deep(.v-icon.mdi-pin) {
  color: #7c3aed;
}

.gap-1 {
  gap: 6px;
}

.gap-2 {
  gap: 8px;
}
</style>
