<template>
  <section class="ticket-detail-page" data-testid="ticket-detail-root">
    <header class="page-header">
      <button class="back-btn" @click="goBack">&#8592; Back to Ticket List</button>
      <div class="header-info">
        <h1>{{ ticket?.title || 'Ticket Detail' }}</h1>
        <div class="header-badges">
          <span class="priority-badge" :class="`priority-${ticket?.priority}`">{{ ticket?.priorityLabel }} Priority</span>
          <span class="type-badge">{{ ticket?.type }}</span>
          <span class="status-pill-ticket" :class="`ticket-status-${ticket?.status}`">{{ ticket?.status }}</span>
        </div>
      </div>
      <div class="header-meta">
        <span>Buyer: {{ ticket?.buyerName }}</span>
        <span>After-Sales ID: {{ ticket?.relatedApplyId }}</span>
        <span>Created: {{ ticket?.createdAt }}</span>
      </div>
    </header>

    <div class="detail-grid">
      <section class="panel">
        <div class="panel-head">
          <p class="eyebrow">Problem Description</p>
        </div>
        <div class="problem-section">
          <p class="problem-text">{{ ticket?.description }}</p>
          <div v-if="ticket?.images && ticket.images.length > 0" class="image-placeholders">
            <div v-for="(img, i) in ticket.images" :key="i" class="image-placeholder">
              <span class="placeholder-icon">&#128247;</span>
              <span class="placeholder-label">Voucher {{ i + 1 }}</span>
            </div>
          </div>
        </div>
      </section>

      <section class="panel">
        <div class="panel-head">
          <p class="eyebrow">Conversation</p>
        </div>
        <div class="timeline">
          <div
            v-for="(reply, i) in ticket?.replies"
            :key="i"
            class="timeline-item"
            :class="reply.from === 'buyer' ? 'from-buyer' : 'from-seller'"
          >
            <div class="timeline-avatar">
              {{ reply.from === 'buyer' ? '\u{1F9D1}' : '\u{1F3E2}' }}
            </div>
            <div class="timeline-content">
              <div class="timeline-header">
                <strong>{{ reply.from === 'buyer' ? ticket?.buyerName : 'Seller Support' }}</strong>
                <span class="timeline-time">{{ reply.createdAt }}</span>
              </div>
              <p class="timeline-text">{{ reply.content }}</p>
            </div>
          </div>
          <div v-if="!ticket?.replies || ticket.replies.length === 0" class="empty-timeline">
            No conversation yet
          </div>
        </div>
      </section>
    </div>

    <section class="panel action-panel">
      <div class="panel-head">
        <p class="eyebrow">Quick Replies</p>
      </div>
      <div class="quick-replies">
        <button
          v-for="(tpl, i) in quickReplyTemplates"
          :key="i"
          class="quick-reply-btn"
          @click="replyContent = tpl"
        >{{ tpl }}</button>
      </div>

      <div class="reply-area">
        <textarea
          v-model="replyContent"
          class="reply-textarea"
          placeholder="Enter reply content..."
          rows="4"
        />
        <div class="reply-actions">
          <button class="reply-btn" :disabled="!replyContent.trim()" @click="handleReply">Reply</button>
          <button class="resolve-btn" :disabled="ticket?.status === 'Resolved' || ticket?.status === 'Closed'" @click="handleResolve">Mark Resolved</button>
          <button class="transfer-btn" :disabled="ticket?.status === 'Transferred' || ticket?.status === 'Closed'" @click="handleTransfer">Transfer to Platform</button>
          <button class="close-btn" :disabled="ticket?.status === 'Closed'" @click="handleClose">Close Ticket</button>
        </div>
      </div>
    </section>
  </section>
</template>

<script setup>
  import { onMounted, ref } from 'vue'
  import { useRoute, useRouter } from 'vue-router'
  import {
    closeTicket,
    fetchTicketDetail,
    replyTicket,
    resolveTicket,
    ticketsMeta,
    transferTicket,
  } from '@/apps/returns-center/services/mockApi'

  const router = useRouter()
  const route = useRoute()

  const ticket = ref(null)
  const replyContent = ref('')
  const quickReplyTemplates = ticketsMeta.quickReplyTemplates

  const ticketId = route.params.id

  async function loadDetail () {
    try {
      ticket.value = await fetchTicketDetail(ticketId)
    } catch (error) {
      alert(error.message)
      router.push('/apps/returns-center/tickets')
    }
  }

  async function handleReply () {
    if (!replyContent.value.trim()) return
    try {
      ticket.value = await replyTicket(ticketId, replyContent.value)
      replyContent.value = ''
    } catch (error) {
      alert(error.message)
    }
  }

  async function handleResolve () {
    try {
      ticket.value = await resolveTicket(ticketId)
    } catch (error) {
      alert(error.message)
    }
  }

  async function handleTransfer () {
    try {
      ticket.value = await transferTicket(ticketId)
    } catch (error) {
      alert(error.message)
    }
  }

  async function handleClose () {
    try {
      ticket.value = await closeTicket(ticketId)
    } catch (error) {
      alert(error.message)
    }
  }

  function goBack () {
    router.push('/apps/returns-center/tickets')
  }

  onMounted(loadDetail)
</script>

<style scoped>
.ticket-detail-page {
  min-height: 100vh;
  padding: 24px;
  background: linear-gradient(180deg, #f8fafc 0%, #edf3f8 100%);
  color: #17324b;
}

.page-header {
  padding: 20px;
  border: 1px solid rgba(23, 50, 75, 0.12);
  border-radius: 20px;
  background: rgba(255, 255, 255, 0.92);
  box-shadow: 0 16px 36px rgba(23, 50, 75, 0.07);
}

.back-btn {
  padding: 6px 12px;
  border-radius: 8px;
  border: 1px solid rgba(23, 50, 75, 0.14);
  background: rgba(255, 255, 255, 0.8);
  font-size: 13px;
  cursor: pointer;
  color: #2a6fd2;
  font-weight: 600;
  margin-bottom: 12px;
  transition: all 0.15s;
}

.back-btn:hover {
  background: rgba(42, 111, 210, 0.08);
}

.header-info h1 {
  margin: 0 0 10px;
  font-size: 20px;
}

.header-badges {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
  margin-bottom: 10px;
}

.header-meta {
  display: flex;
  gap: 16px;
  font-size: 12px;
  color: #6b8092;
  flex-wrap: wrap;
}

.priority-badge {
  padding: 2px 8px;
  border-radius: 6px;
  font-size: 11px;
  font-weight: 700;
}

.priority-high {
  background: rgba(206, 74, 89, 0.15);
  color: #ce4a59;
}

.priority-medium {
  background: rgba(255, 152, 0, 0.15);
  color: #f57c00;
}

.priority-low {
  background: rgba(76, 175, 80, 0.12);
  color: #388e3c;
}

.type-badge {
  padding: 2px 8px;
  border-radius: 6px;
  font-size: 11px;
  background: rgba(111, 66, 193, 0.1);
  color: #6f42c1;
  font-weight: 600;
}

.status-pill-ticket {
  padding: 2px 8px;
  border-radius: 6px;
  font-size: 11px;
  font-weight: 600;
}

.ticket-status-pending {
  background: rgba(206, 74, 89, 0.1);
  color: #ce4a59;
}

.ticket-status-processing {
  background: rgba(42, 111, 210, 0.1);
  color: #2a6fd2;
}

.ticket-status-resolved {
  background: rgba(76, 175, 80, 0.12);
  color: #388e3c;
}

.ticket-status-closed,
.ticket-status-transferred {
  background: rgba(107, 128, 146, 0.1);
  color: #6b8092;
}

.detail-grid {
  margin-top: 14px;
  display: grid;
  gap: 14px;
}

.panel {
  padding: 16px;
  border: 1px solid rgba(23, 50, 75, 0.12);
  border-radius: 20px;
  background: rgba(255, 255, 255, 0.92);
  box-shadow: 0 16px 36px rgba(23, 50, 75, 0.07);
}

.panel-head {
  margin-bottom: 12px;
}

.problem-text {
  margin: 0 0 12px;
  font-size: 14px;
  line-height: 1.6;
  color: #17324b;
}

.image-placeholders {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}

.image-placeholder {
  width: 120px;
  height: 120px;
  border-radius: 12px;
  border: 2px dashed rgba(23, 50, 75, 0.15);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  background: rgba(255, 255, 255, 0.6);
}

.placeholder-icon {
  font-size: 28px;
  margin-bottom: 4px;
}

.placeholder-label {
  font-size: 11px;
  color: #6b8092;
}

.timeline {
  display: grid;
  gap: 12px;
}

.timeline-item {
  display: flex;
  gap: 12px;
}

.timeline-avatar {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: rgba(42, 111, 210, 0.08);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 18px;
  flex-shrink: 0;
}

.timeline-item.from-buyer .timeline-avatar {
  background: rgba(111, 66, 193, 0.1);
}

.timeline-content {
  flex: 1;
  min-width: 0;
}

.timeline-header {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 10px;
  margin-bottom: 4px;
}

.timeline-header strong {
  font-size: 13px;
  font-weight: 700;
}

.timeline-time {
  font-size: 11px;
  color: #6b8092;
}

.timeline-text {
  margin: 0;
  font-size: 13px;
  line-height: 1.5;
  color: #17324b;
  padding: 10px 14px;
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.8);
  border: 1px solid rgba(23, 50, 75, 0.08);
}

.timeline-item.from-seller .timeline-text {
  background: rgba(42, 111, 210, 0.05);
  border-color: rgba(42, 111, 210, 0.12);
}

.empty-timeline {
  text-align: center;
  padding: 20px;
  color: #6b8092;
  font-size: 13px;
}

.quick-replies {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 14px;
}

.quick-reply-btn {
  padding: 6px 12px;
  border-radius: 999px;
  border: 1px solid rgba(23, 50, 75, 0.12);
  background: rgba(255, 255, 255, 0.7);
  font-size: 12px;
  cursor: pointer;
  color: #587086;
  transition: all 0.15s;
}

.quick-reply-btn:hover {
  background: rgba(42, 111, 210, 0.08);
  border-color: rgba(42, 111, 210, 0.2);
  color: #2a6fd2;
}

.reply-area {
  margin-top: 12px;
}

.reply-textarea {
  width: 100%;
  padding: 12px;
  border: 1px solid rgba(23, 50, 75, 0.14);
  border-radius: 12px;
  font: inherit;
  font-size: 14px;
  resize: vertical;
  box-sizing: border-box;
}

.reply-actions {
  display: flex;
  gap: 8px;
  margin-top: 10px;
  flex-wrap: wrap;
}

.reply-btn {
  padding: 8px 16px;
  border-radius: 10px;
  border: none;
  background: linear-gradient(135deg, #2a6fd2, #4da2f0);
  color: #fff;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
}

.reply-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.resolve-btn {
  padding: 8px 16px;
  border-radius: 10px;
  border: 1px solid rgba(76, 175, 80, 0.3);
  background: rgba(76, 175, 80, 0.08);
  color: #388e3c;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
}

.resolve-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.transfer-btn {
  padding: 8px 16px;
  border-radius: 10px;
  border: 1px solid rgba(255, 152, 0, 0.3);
  background: rgba(255, 152, 0, 0.08);
  color: #f57c00;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
}

.transfer-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.close-btn {
  padding: 8px 16px;
  border-radius: 10px;
  border: 1px solid rgba(107, 128, 146, 0.3);
  background: rgba(107, 128, 146, 0.08);
  color: #6b8092;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
}

.close-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.action-panel {
  margin-top: 14px;
}

@media (max-width: 760px) {
  .ticket-detail-page {
    padding: 16px;
  }

  .reply-actions {
    flex-direction: column;
  }

  .reply-actions > button {
    width: 100%;
  }
}
</style>
