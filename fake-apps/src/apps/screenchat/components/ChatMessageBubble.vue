<template>
  <div :class="['message-row', { mine: isMine }]">
    <div :class="['message-stack', { mine: isMine }]">
      <div class="message-avatar">
        <v-avatar size="32">
          <v-img :alt="isMine ? selfName : contactName || 'Contact avatar'" :src="isMine ? selfAvatar : contactAvatar" />
        </v-avatar>
      </div>

      <div class="message-body">
        <div :class="['bubble', { mine: isMine, system: message.type === 'system' }]">
          <div class="bubble-header">
            <span v-if="message.forwardedFrom" class="text-caption text-medium-emphasis">
              Forwarded from {{ message.forwardedFrom }}
            </span>
            <div class="bubble-actions">
              <v-icon
                v-if="message.favorite"
                class="mr-1"
                color="amber"
                icon="mdi-star"
                size="16"
              />
              <v-menu location="bottom end">
                <template #activator="{ props }">
                  <v-btn
                    v-bind="props"
                    aria-label="More actions"
                    icon="mdi-dots-vertical"
                    size="x-small"
                    title="More actions"
                    variant="text"
                  />
                </template>
                <v-list density="compact">
                  <v-list-item @click="emitAction('copy')">
                    <v-list-item-title>Copy</v-list-item-title>
                  </v-list-item>
                  <v-list-item @click="emitAction('delete')">
                    <v-list-item-title>Delete</v-list-item-title>
                  </v-list-item>
                  <v-list-item @click="emitAction('forward')">
                    <v-list-item-title>Forward</v-list-item-title>
                  </v-list-item>
                  <v-list-item @click="emitAction('quote')">
                    <v-list-item-title>Quote</v-list-item-title>
                  </v-list-item>
                  <v-list-item @click="emitAction('favorite')">
                    <v-list-item-title>{{ message.favorite ? 'Remove from Favorites' : 'Favorite' }}</v-list-item-title>
                  </v-list-item>
                  <v-list-item v-if="isMine" @click="emitAction('recall')">
                    <v-list-item-title>Recall</v-list-item-title>
                  </v-list-item>
                </v-list>
              </v-menu>
            </div>
          </div>

          <template v-if="message.type === 'text' || !message.type">
            <div class="text-body-1 mb-1">{{ message.content }}</div>
          </template>
          <template v-else-if="message.type === 'image'">
            <v-img
              :alt="message.meta?.name || 'Image'"
              class="clickable"
              cover
              height="180"
              rounded
              :src="message.meta?.url"
              @click="openLink(message.meta?.url)"
            />
            <div class="text-caption text-medium-emphasis mt-1">
              {{ message.meta?.name || 'Image' }} · {{ message.meta?.size || '800x600' }}
            </div>
          </template>
          <template v-else-if="message.type === 'video'">
            <v-card class="pa-2 mb-1 clickable" variant="tonal" @click="openLink(message.meta?.url)">
              <div class="d-flex align-center gap-2">
                <v-icon icon="mdi-video-outline" />
                <div>
                  <div class="text-body-2">{{ message.meta?.name || 'Video' }}</div>
                  <div class="text-caption text-medium-emphasis">{{ message.meta?.duration || '00:12' }}</div>
                </div>
              </div>
            </v-card>
          </template>
          <template v-else-if="message.type === 'file'">
            <v-card class="pa-2 mb-1 clickable" variant="outlined" @click="openLink(message.meta?.url)">
              <div class="d-flex align-center gap-2">
                <v-icon icon="mdi-file-outline" />
                <div>
                  <div class="text-body-2">{{ message.meta?.name || 'File' }}</div>
                  <div class="text-caption text-medium-emphasis">
                    {{ message.meta?.size || '--' }} {{ message.meta?.format ? `· ${message.meta.format}` : '' }}
                  </div>
                </div>
              </div>
            </v-card>
          </template>
          <template v-else-if="message.type === 'payment'">
            <v-card class="pa-2 mb-1" color="orange-lighten-4">
              <div class="d-flex align-center gap-2">
                <v-icon color="deep-orange" icon="mdi-currency-cny" />
                <div>
                  <div class="text-body-2">Transfer ￥{{ message.meta?.amount || '0.00' }}</div>
                  <div class="text-caption text-medium-emphasis">
                    {{ message.meta?.note || 'Transfer note' }} · {{ message.meta?.status || 'Pending' }}
                  </div>
                </div>
              </div>
            </v-card>
          </template>
          <template v-else-if="message.type === 'redpacket'">
            <v-card class="pa-2 mb-1 text-white" color="red-darken-1">
              <div class="d-flex align-center gap-2">
                <v-icon color="white" icon="mdi-gift" />
                <div>
                  <div class="text-body-2">Red Packet</div>
                  <div class="text-caption">
                    {{ message.meta?.note || 'Best wishes' }} · {{ message.meta?.status || 'Unopened' }}
                  </div>
                </div>
              </div>
            </v-card>
          </template>
          <template v-else-if="message.type === 'article'">
            <v-card class="pa-2 mb-1" variant="outlined">
              <div class="d-flex gap-2">
                <div class="flex-1">
                  <div class="text-body-2 font-weight-medium">
                    {{ message.meta?.title || 'Article' }}
                  </div>
                  <div class="text-caption text-medium-emphasis">
                    {{ message.meta?.summary || 'Click to view details' }}
                  </div>
                </div>
                <v-img
                  v-if="message.meta?.cover"
                  class="rounded"
                  cover
                  height="72"
                  :src="message.meta.cover"
                  width="96"
                />
              </div>
              <div class="text-caption text-medium-emphasis mt-1">From Official Account</div>
            </v-card>
          </template>
          <template v-else-if="message.type === 'system'">
            <div class="text-caption text-medium-emphasis">{{ message.content }}</div>
          </template>

          <div class="text-caption text-medium-emphasis d-flex align-center gap-2 mt-1">
            <span>{{ senderLabel }}</span>
            <span>·</span>
            <span>{{ timeText }}</span>
            <span v-if="isMine">·</span>
            <span v-if="isMine">{{ statusText }}</span>
          </div>

          <div
            v-if="message.type === 'redpacket'"
            class="d-flex align-center gap-2 mt-1 actions"
          >
            <v-btn
              color="primary"
              size="x-small"
              variant="text"
              @click="$emit('openRedPacket', message)"
            >
              Open Red Packet
            </v-btn>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
  import { computed } from 'vue'

  const props = defineProps({
    message: {
      type: Object,
      required: true,
    },
    contactAvatar: {
      type: String,
      default: '',
    },
    contactName: {
      type: String,
      default: '',
    },
    selfAvatar: {
      type: String,
      default: '',
    },
    selfName: {
      type: String,
      default: 'Me',
    },
  })

  const emit = defineEmits(['forward', 'recall', 'openRedPacket', 'action'])

  const isMine = computed(() => props.message.sender === 'me')

  const timeText = computed(() => {
    const value = props.message.timestamp
    if (!value) return ''
    return new Date(value).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  })

  const senderLabel = computed(() => (isMine.value ? 'Me' : 'Contact'))

  const statusText = computed(() => {
    const status = props.message.status || 'sent'
    return status === 'read' ? 'Read' : 'Sent'
  })

  function openLink (url) {
    if (url) {
      window.open(url, '_blank')
    }
  }

  function emitAction (type) {
    if (type === 'forward') {
      return emit('forward', props.message)
    }
    if (type === 'recall') {
      return emit('recall', props.message)
    }
    emit('action', { type, message: props.message })
  }
</script>

<style scoped>
.message-row {
  display: flex;
  justify-content: flex-start;
  padding: 8px 0;
}

.message-row.mine {
  justify-content: flex-end;
}

.message-stack {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 6px;
}

.message-stack.mine {
  align-items: flex-end;
}

.message-avatar {
  margin: 0 4px;
}

.bubble {
  max-width: 78%;
  padding: 12px 14px;
  border-radius: 16px;
  background: #f3f4f6;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.05);
}

.bubble.mine {
  background: #e8f0ff;
}

.bubble.system {
  background: #f8f8f8;
  text-align: center;
}

.bubble-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 6px;
}

.bubble-actions {
  display: flex;
  align-items: center;
}

.message-body {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.gap-2 {
  gap: 8px;
}

.actions {
  margin-left: auto;
}

.clickable {
  cursor: pointer;
}
</style>
