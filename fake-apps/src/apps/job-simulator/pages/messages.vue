<template>
  <JobSimulatorLayout :current-page="currentPage">
    <main class="job-stage-layout">
      <section class="job-page-grid">
        <article class="job-panel inbox-panel">
          <header class="job-head">
            <div>
              <h2>Notification Inbox</h2>
              <p>All system notifications and communication reminders are collected here.</p>
            </div>
            <button
              class="job-btn ghost"
              :class="{ loading: isMarkingAllRead }"
              data-testid="job-message-mark-all-btn"
              :disabled="isMarkingAllRead"
              type="button"
              @click="markAllRead"
            >
              <span v-if="isMarkingAllRead" class="btn-spinner" /> {{ isMarkingAllRead ? 'Processing...' : 'Mark All as Read' }}
            </button>
          </header>

          <div class="mail-list">
            <button
              v-for="item in store.messagesSorted"
              :key="item.id"
              class="job-list-card mail-card"
              :class="{ unread: !item.read }"
              :data-testid="`job-message-${item.id}`"
              type="button"
              @click="readMessage(item.id)"
            >
              <div class="mail-head">
                <strong>{{ item.title }}</strong>
                <span>{{ item.type }}</span>
              </div>
              <p>{{ item.content }}</p>
              <small>{{ item.at }}</small>
            </button>
            <p v-if="store.messagesSorted.length === 0" class="job-inline-note">No system messages yet.</p>
          </div>
        </article>

        <article class="job-panel chat-panel">
          <header class="job-head">
            <div>
              <h2>Recruiter Communication</h2>
              <p>Communicate in order by application records to reduce context loss.</p>
            </div>
          </header>

          <label class="chat-target">
            Select an Application
            <select v-model="chatApplicationId" data-testid="job-chat-select">
              <option value="">Please Select</option>
              <option v-for="item in store.applications" :key="item.id" :value="item.id">
                {{ item.companyName }} · {{ item.title }}
              </option>
            </select>
          </label>

          <div class="chat-window" data-testid="job-chat-window">
            <div
              v-for="item in chatMessages"
              :key="item.id"
              class="chat-row"
              :class="item.from"
            >
              <p>{{ item.text }}</p>
              <small>{{ item.from === 'hr' ? 'HR' : 'Me' }} · {{ item.at }}</small>
            </div>
            <p v-if="chatMessages.length === 0" class="job-inline-note">Chat history will appear after selecting an application.</p>
          </div>

          <div class="quick-reply-row">
            <button
              class="job-btn"
              :class="{ loading: sendingReplyType === 'ok' }"
              :disabled="!chatApplicationId || sendingReplyType !== ''"
              type="button"
              @click="sendReply('ok')"
            >
              <span v-if="sendingReplyType === 'ok'" class="btn-spinner" /> {{ sendingReplyType === 'ok' ? 'Sending...' : 'Confirm Attendance' }}
            </button>
            <button
              class="job-btn ghost"
              :class="{ loading: sendingReplyType === 'reschedule' }"
              :disabled="!chatApplicationId || sendingReplyType !== ''"
              type="button"
              @click="sendReply('reschedule')"
            >
              <span v-if="sendingReplyType === 'reschedule'" class="btn-spinner" /> {{ sendingReplyType === 'reschedule' ? 'Sending...' : 'Request Reschedule' }}
            </button>
            <button
              class="job-btn ghost"
              :class="{ loading: sendingReplyType === 'thanks' }"
              :disabled="!chatApplicationId || sendingReplyType !== ''"
              type="button"
              @click="sendReply('thanks')"
            >
              <span v-if="sendingReplyType === 'thanks'" class="btn-spinner" /> {{ sendingReplyType === 'thanks' ? 'Sending...' : 'Polite Reply' }}
            </button>
          </div>
          <p v-if="feedback" class="job-inline-note">{{ feedback }}</p>
        </article>

        <aside class="job-panel summary-panel">
          <h2>Communication Status</h2>
          <p>{{ summaryText }}</p>
          <div class="job-pill-row">
            <span class="job-pill">Unread {{ store.unreadCount }}</span>
            <span class="job-pill">Applications {{ store.applications.length }}</span>
            <span class="job-pill">Interviews {{ store.interviews.length }}</span>
          </div>
          <div class="action-row">
            <RouterLink class="job-btn" to="/apps/job-simulator/offer">Offer Comparison</RouterLink>
            <RouterLink class="job-btn ghost" to="/apps/job-simulator/history">View Progress</RouterLink>
          </div>
          <p class="helper-note">After receiving reschedule confirmation, go back to "Interview Prep" to sync your schedule.</p>
        </aside>
      </section>
    </main>
  </JobSimulatorLayout>
</template>

<script setup>
  import { computed, onMounted, ref, watch } from 'vue'
  import JobSimulatorLayout from '@/apps/job-simulator/components/JobSimulatorLayout.vue'
  import { enterJobStage } from '@/apps/job-simulator/components/stageRuntime'
  import { useJobSimulatorStore } from '@/apps/job-simulator/stores/jobSimulator'
  import { eventBus } from '@/shared/controller'
  import '@/apps/job-simulator/components/job-simulator-pages.css'

  const store = useJobSimulatorStore()
  const currentPage = 'messages'
  const chatApplicationId = ref('')
  const feedback = ref('')
  const isSending = ref(false)
  const isMarkingAllRead = ref(false)
  let sendTimer = null
  let markAllTimer = null

  // Individual loading state for each reply button
  const sendingReplyType = ref('')

  const chatMessages = computed(() => {
    if (!chatApplicationId.value) return []
    return store.chatsByApplication[chatApplicationId.value] || []
  })

  const summaryText = computed(() => {
    if (store.messages.length === 0) return 'No system notifications. You can continue to follow up on interview results.'
    if (store.unreadCount > 0) return `You have ${store.unreadCount} unread message(s).`
    return 'All messages processed. You can proceed to Offer decision or review progress.'
  })

  function ensureChatTarget () {
    if (store.ui.chatApplicationId) {
      chatApplicationId.value = store.ui.chatApplicationId
      return
    }
    if (store.applications.length > 0) {
      chatApplicationId.value = store.applications[0].id
    }
  }

  function markAllRead () {
    if (markAllTimer) return
    isMarkingAllRead.value = true
    markAllTimer = setTimeout(() => {
      store.markAllMessagesRead()
      feedback.value = 'All messages marked as read.'
      isMarkingAllRead.value = false
      markAllTimer = null
    }, 600)
  }

  function readMessage (messageId) {
    store.markMessageRead(messageId)
  }

  function sendReply (type) {
    if (!chatApplicationId.value) return
    if (sendTimer) return
    // Use individual loading state so only the clicked button shows loading
    sendingReplyType.value = type
    sendTimer = setTimeout(() => {
      const ok = store.sendChatReply(chatApplicationId.value, type)
      feedback.value = ok ? 'Reply sent.' : 'Failed to send. Please try again later.'
      sendingReplyType.value = ''
      sendTimer = null
    }, 600)
  }

  watch(chatApplicationId, value => {
    store.ui.chatApplicationId = value || ''
  })

  onMounted(() => {
    enterJobStage(store, 'messages')
    ensureChatTarget()
    eventBus.emit('apps:job-simulator:navigate_to_feedback', { target: 'feedback' })
    eventBus.emit('apps:job-simulator:check_application_feedback', { target: 'application_feedback' })
  })
</script>

<style scoped>
.inbox-panel {
  grid-column: span 4;
}

.chat-panel {
  grid-column: span 5;
}

.summary-panel {
  grid-column: span 3;
}

.mail-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  max-height: 560px;
  overflow: auto;
  padding-right: 2px;
}

.mail-card {
  text-align: left;
}

.mail-card.unread {
  border-color: #f59e0b;
  background: #fffaf0;
}

.mail-head {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  align-items: center;
}

.mail-head span {
  font-size: 12px;
  color: #6c7f98;
}

.chat-target {
  display: flex;
  flex-direction: column;
  gap: 6px;
  color: #4f6889;
  font-size: 13px;
}

.chat-target select {
  border: 1px solid #d0dcec;
  border-radius: 10px;
  padding: 8px 10px;
}

.chat-window {
  margin-top: 10px;
  border: 1px solid #d7e1ef;
  border-radius: 14px;
  background: #fff;
  min-height: 280px;
  max-height: 430px;
  overflow: auto;
  padding: 10px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.chat-row p {
  margin: 0;
  border-radius: 12px;
  padding: 8px 10px;
  max-width: 80%;
}

.chat-row small {
  color: #6c7f98;
}

.chat-row.hr p {
  background: #ecf4ff;
}

.chat-row.you p {
  margin-left: auto;
  background: #e8fff4;
}

.chat-row.you small {
  text-align: right;
}

.quick-reply-row {
  margin-top: 10px;
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.action-row {
  margin-top: 12px;
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.helper-note {
  margin-top: 10px;
  color: #5f6f86;
}

/* ===== Loading Spinner ===== */
.btn-spinner {
  display: inline-block;
  width: 14px;
  height: 14px;
  border: 2px solid rgba(255, 255, 255, 0.35);
  border-top-color: #fff;
  border-radius: 50%;
  animation: job-spin 0.7s linear infinite;
}

.job-btn.ghost .btn-spinner {
  border-color: rgba(30, 105, 255, 0.35);
  border-top-color: #1e69ff;
}

.job-btn.loading {
  position: relative;
  pointer-events: none;
}

.job-btn.loading::after {
  content: '';
  position: absolute;
  inset: 0;
  background: rgba(255, 255, 255, 0.12);
  border-radius: inherit;
}

@keyframes job-spin {
  to { transform: rotate(360deg); }
}

@media (max-width: 1180px) {
  .inbox-panel,
  .chat-panel,
  .summary-panel {
    grid-column: span 12;
  }

  .mail-list,
  .chat-window {
    max-height: none;
  }
}
</style>
