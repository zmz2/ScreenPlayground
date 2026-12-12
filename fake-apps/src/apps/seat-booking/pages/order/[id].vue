<template>
  <div class="order-page" data-testid="seat-order-root" :style="pageVars">
    <header class="order-header">
      <div>
        <button class="ghost-btn" type="button" @click="router.push('/apps/seat-booking')">Back to Home</button>
        <p class="eyebrow">{{ store.sessionMeta.venueLabel }} · Order Details</p>
        <h1>{{ order?.showTitle || 'Order Details' }}</h1>
        <p class="lead">{{ order?.dateLabel }} {{ order?.time }} · {{ order?.hall }} · {{ order?.format }}</p>
      </div>
      <div class="header-actions">
        <button class="ghost-btn" type="button" @click="openShowWorkbench">Back to Seats</button>
      </div>
    </header>

    <div v-if="!order" class="empty-state">Order not found. Please return to homepage and select again.</div>

    <section v-else class="order-grid">
      <article class="ticket-sheet">
        <div class="sheet-top">
          <div>
            <p class="eyebrow">Ticketing Result</p>
            <h2>{{ order.orderNo }}</h2>
            <p class="muted">Created {{ order.createdAt }}</p>
          </div>
          <span class="status-pill">{{ order.status }}</span>
        </div>

        <div class="ticket-body">
          <div class="qr-box" data-testid="seat-order-qr">
            <strong>{{ order.qrSeed }}</strong>
            <span>E-Ticket Code</span>
          </div>
          <div class="detail-grid">
            <div>
              <label>Seats</label>
              <strong>{{ order.seatText }}</strong>
            </div>
            <div>
              <label>Gate</label>
              <strong>{{ order.gate }}</strong>
            </div>
            <div>
              <label>Snacks</label>
              <strong>{{ order.snackText }}</strong>
            </div>
            <div>
              <label>Bundle</label>
              <strong>{{ order.bundleName }}</strong>
            </div>
          </div>
        </div>

        <div class="amount-row">
          <span>Total Due</span>
          <strong>¥{{ order.totals.total }}</strong>
        </div>

        <div class="action-row">
          <button class="ghost-btn small" type="button" @click="copyOrderId">Copy Order No.</button>
          <button class="ghost-btn small" type="button" @click="generateTransferCode">Generate Code</button>
          <button class="ghost-btn small" type="button" @click="rebookOrder">Reorder</button>
          <button class="ghost-btn small" type="button" @click="openShowWorkbench">Back to Seats</button>
        </div>
        <p class="transfer-tip">Transfer code lets friends collect tickets at cinema counter with the code</p>
        <div class="minor-stats">
          <span>Copied {{ store.orderIdCopyCount }}x</span>
          <span>Transfer {{ store.transferCodeCount }}x</span>
          <span>Reordered {{ store.rebookCount }}x</span>
        </div>
        <div v-if="store.lastTransferCode" class="transfer-box">Latest code: {{ store.lastTransferCode }}</div>
      </article>

      <article class="side-panel">
        <section class="panel-block">
          <div class="panel-head">
            <div>
              <p class="eyebrow">Timeline</p>
              <h3>Ticketing Process</h3>
            </div>
          </div>
          <div class="timeline-list">
            <article v-for="node in order.timeline" :key="node.id" class="timeline-card">
              <strong>{{ node.title }}</strong>
              <p>{{ node.detail }}</p>
              <small>{{ node.time }}</small>
            </article>
          </div>
        </section>

        <section class="panel-block">
          <div class="panel-head">
            <div>
              <p class="eyebrow">Notifications</p>
              <h3>Related Reminders</h3>
            </div>
            <button class="ghost-btn small" type="button" @click="store.viewRefundPolicy()">Refund Policy</button>
          </div>
          <article v-for="notice in relatedNotices" :key="notice.id" class="notice-card">
            <strong>{{ notice.title }}</strong>
            <p>{{ notice.detail }}</p>
            <small>{{ notice.createdAt }}</small>
          </article>
        </section>
      </article>
    </section>
  </div>
</template>

<script setup>
  import { computed, onMounted, watch } from 'vue'
  import { useRoute, useRouter } from 'vue-router'
  import { useSeatBookingStore } from '@/apps/seat-booking/stores/seatBooking'

  const route = useRoute()
  const router = useRouter()
  const store = useSeatBookingStore()

  const orderId = computed(() => String(route.params.id || ''))
  const order = computed(() => store.order && store.order.orderId === orderId.value ? store.order : store.orders.find(item => item.orderId === orderId.value) || null)
  const relatedNotices = computed(() => {
    return store.notices.filter(item => [order.value?.showTitle, order.value?.hall].some(keyword => keyword && item.detail.includes(keyword))).slice(0, 3)
  })
  const pageVars = computed(() => ({ '--seat-accent': store.sessionMeta.accent || '#d2693e' }))

  async function ensureOrderPage () {
    if (!store.sessionActive || store.shows.length === 0) {
      await store.startSession()
    }
    if (orderId.value) {
      await store.loadOrderDetail(orderId.value)
      store.viewOrder(orderId.value)
    }
  }

  function copyOrderId () {
    if (!order.value?.orderNo) return
    store.copyOrderId(order.value.orderNo)
  }

  function generateTransferCode () {
    if (!order.value?.orderId) return
    store.generateTransferCode(order.value.orderId)
  }

  function rebookOrder () {
    if (!order.value?.orderId) return
    store.rebookOrder(order.value.orderId)
  }

  function openShowWorkbench () {
    if (!order.value?.showId) {
      router.push('/apps/seat-booking')
      return
    }
    router.push(`/apps/seat-booking/show/${order.value.showId}`)
  }

  onMounted(async () => {
    await ensureOrderPage()
  })

  watch(orderId, async () => {
    await ensureOrderPage()
  })
</script>

<style scoped>
.order-page {
  min-height: 100%;
  padding: 24px;
  color: #fff2dd;
  background:
    radial-gradient(circle at top right, color-mix(in srgb, var(--seat-accent) 18%, transparent) 0%, transparent 28%),
    linear-gradient(180deg, #170f12 0%, #110a0c 100%);
}

.order-header,
.ticket-sheet,
.panel-block,
.empty-state {
  border: 1px solid rgba(255, 224, 181, 0.12);
  box-shadow: 0 18px 40px rgba(7, 4, 4, 0.24);
}

.order-header {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  padding: 22px;
  border-radius: 28px;
  background: linear-gradient(145deg, rgba(50, 23, 20, 0.98), rgba(23, 13, 16, 0.95));
}

.header-actions,
.action-row,
.minor-stats {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}

.eyebrow,
.lead,
.muted,
.notice-card p,
.notice-card small,
.timeline-card p,
.timeline-card small,
.transfer-box,
.empty-state {
  margin: 0;
}

.order-header h1,
.sheet-top h2,
.panel-head h3 {
  margin: 0;
}

.lead,
.muted,
.notice-card p,
.notice-card small,
.timeline-card p,
.timeline-card small,
.transfer-box,
.empty-state,
.detail-grid label {
  color: rgba(255, 239, 220, 0.7);
}

.order-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 360px;
  gap: 18px;
  margin-top: 18px;
}

.ticket-sheet,
.panel-block,
.empty-state {
  border-radius: 26px;
  background: rgba(255, 247, 232, 0.05);
}

.ticket-sheet,
.panel-block {
  padding: 18px;
}

.empty-state {
  margin-top: 18px;
  padding: 22px;
}

.sheet-top,
.panel-head {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  align-items: center;
}

.status-pill {
  padding: 8px 12px;
  border-radius: 999px;
  background: rgba(255, 207, 138, 0.18);
  color: #ffd59d;
}

.ticket-body {
  display: grid;
  grid-template-columns: 160px minmax(0, 1fr);
  gap: 16px;
  margin-top: 18px;
}

.qr-box,
.detail-grid > div,
.timeline-card,
.notice-card,
.transfer-box {
  padding: 14px;
  border-radius: 18px;
  background: rgba(255, 247, 232, 0.05);
}

.qr-box {
  min-height: 160px;
  display: grid;
  place-items: center;
  text-align: center;
}

.qr-box strong {
  font-size: 28px;
  color: #ffd9a6;
}

.detail-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.detail-grid strong,
.amount-row strong {
  color: #ffd59d;
}

.amount-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 18px;
  padding: 14px 0;
  border-top: 1px solid rgba(255, 224, 181, 0.12);
  border-bottom: 1px solid rgba(255, 224, 181, 0.12);
}

.ghost-btn {
  border: none;
  cursor: pointer;
  padding: 10px 14px;
  border-radius: 999px;
  background: rgba(255, 247, 232, 0.08);
  color: #fff3df;
  font-weight: 600;
}

.ghost-btn.small {
  padding: 8px 12px;
}

.minor-stats {
  margin-top: 14px;
}

.transfer-tip {
  margin: 8px 0 0;
  color: rgba(255, 238, 217, 0.6);
  font-size: 12px;
}

.transfer-box {
  margin-top: 12px;
}

.side-panel {
  display: grid;
  gap: 18px;
  align-content: start;
}

.timeline-list {
  display: grid;
  gap: 12px;
}

.notice-card {
  margin-top: 12px;
}

.notice-card strong,
.timeline-card strong {
  color: #fff3df;
}

@media (max-width: 1080px) {
  .order-grid,
  .ticket-body,
  .detail-grid {
    grid-template-columns: 1fr;
  }

  .order-header {
    flex-direction: column;
  }
}

@media (max-width: 720px) {
  .order-page {
    padding: 16px;
  }
}
</style>
