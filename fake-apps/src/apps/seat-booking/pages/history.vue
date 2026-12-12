<template>
  <div class="history-page" data-testid="seat-history-root" :style="pageVars">
    <header class="history-head">
      <div>
        <button class="ghost-btn small" type="button" @click="openHome">Back to Home</button>
        <p class="eyebrow">{{ store.sessionMeta.venueLabel }} · Order History</p>
        <h1>Order Records</h1>
        <p class="lead">Order history and ticketing records are kept here for you to continue incomplete orders.</p>
      </div>
      <div class="head-actions">
        <button class="ghost-btn small" :disabled="store.actionHistory.length === 0" type="button" @click="restoreLatest">
          Continue Last Order
        </button>
      </div>
    </header>

    <section class="history-grid">
      <article class="panel order-panel">
        <div class="panel-head">
          <div>
            <p class="section-kicker">Order List</p>
            <h2>{{ filteredOrders.length }} / {{ store.orders.length }}</h2>
          </div>
        </div>
        <div class="filter-row">
          <label>
            Status
            <select v-model="orderFilter.status">
              <option value="all">All Status</option>
              <option v-for="item in orderStatusOptions" :key="item" :value="item">{{ item }}</option>
            </select>
          </label>
          <label>
            Keyword
            <input v-model="orderFilter.keyword" placeholder="Title / Order No / Showtime" type="text">
          </label>
        </div>
        <div class="order-list">
          <button
            v-for="order in filteredOrders"
            :key="order.orderId"
            class="order-row"
            :data-testid="`seat-history-order-${order.orderId}`"
            type="button"
            @click="openOrder(order.orderId)"
          >
            <div>
              <strong>{{ order.showTitle }}</strong>
              <p>{{ order.orderNo }} · {{ order.dateLabel }} {{ order.time }} · {{ order.hall }}</p>
              <p>{{ order.seatText }} · {{ order.snackText }}</p>
            </div>
            <div class="order-meta">
              <span>{{ order.status }}</span>
              <strong>¥{{ order.totals.total }}</strong>
            </div>
          </button>
          <p v-if="filteredOrders.length === 0" class="empty-tip">No orders match current filter.</p>
        </div>
      </article>

      <article class="panel history-panel">
        <div class="panel-head">
          <div>
            <p class="section-kicker">Recent Processing</p>
            <h2>{{ store.actionHistory.length }} entries</h2>
          </div>
        </div>
        <p class="panel-copy">Key actions like seat selection, bundles, and ticketing are logged here for you to continue incomplete orders.</p>
        <div class="log-list">
          <article
            v-for="entry in store.actionHistory"
            :key="entry.id"
            class="log-card"
            :data-testid="`seat-history-log-${entry.id}`"
          >
            <div class="log-top">
              <div>
                <strong>{{ entry.title }}</strong>
                <p>{{ entry.detail }}</p>
              </div>
              <span>{{ entry.createdAt }}</span>
            </div>
            <div class="log-meta">
              <span>Movie: {{ entry.summary?.showTitle || 'None' }}</span>
              <span>Seats: {{ entry.summary?.seatCount || 0 }}</span>
              <span>Amount: ¥{{ entry.summary?.total || 0 }}</span>
            </div>
            <div class="log-actions">
              <button class="ghost-btn small" type="button" @click="restoreEntry(entry.id)">Continue</button>
              <button
                class="ghost-btn small"
                :disabled="!entry.route"
                type="button"
                @click="openRoute(entry.route)"
              >
                Open Page
              </button>
            </div>
          </article>
          <p v-if="store.actionHistory.length === 0" class="empty-tip">No archived records yet. They will appear after you complete seat selection or ticketing.</p>
        </div>
      </article>
    </section>
  </div>
</template>

<script setup>
  import { computed, onMounted, reactive } from 'vue'
  import { useRouter } from 'vue-router'
  import { useSeatBookingStore } from '@/apps/seat-booking/stores/seatBooking'

  const router = useRouter()
  const store = useSeatBookingStore()

  const orderFilter = reactive({
    status: 'all',
    keyword: '',
  })

  const pageVars = computed(() => ({ '--seat-accent': store.sessionMeta.accent || '#d2693e' }))

  const orderStatusOptions = computed(() => {
    return [...new Set((store.orders || []).map(item => item.status).filter(Boolean))]
  })

  const filteredOrders = computed(() => {
    const keyword = String(orderFilter.keyword || '').trim().toLowerCase()
    return (store.orders || []).filter(order => {
      if (orderFilter.status !== 'all' && order.status !== orderFilter.status) return false
      if (!keyword) return true
      const haystack = [
        order.showTitle,
        order.orderNo,
        `${order.dateLabel} ${order.time}`,
        order.seatText,
      ].join('|').toLowerCase()
      return haystack.includes(keyword)
    })
  })

  function openHome () {
    router.push('/apps/seat-booking')
  }

  function openOrder (orderId = '') {
    if (!orderId) return
    store.viewOrder(orderId)
    router.push(`/apps/seat-booking/order/${orderId}`)
  }

  function openRoute (route = '') {
    if (!route) return
    router.push(route)
  }

  function restoreEntry (entryId = '') {
    const route = store.restoreAction(entryId)
    if (route) router.push(route)
  }

  function restoreLatest () {
    const route = store.restoreLatestAction()
    if (route) router.push(route)
  }

  onMounted(async () => {
    if (!store.sessionActive || store.shows.length === 0) {
      await store.startSession()
    }
    store.setCurrentPane('history')
  })
</script>

<style scoped>
.history-page {
  min-height: 100%;
  padding: 24px;
  color: #fff2dd;
  background:
    radial-gradient(circle at top left, color-mix(in srgb, var(--seat-accent) 24%, transparent) 0%, transparent 30%),
    linear-gradient(180deg, #170f12 0%, #110a0c 100%);
}

.history-head,
.panel {
  border: 1px solid rgba(255, 224, 181, 0.12);
  box-shadow: 0 18px 40px rgba(7, 4, 4, 0.24);
}

.history-head {
  border-radius: 28px;
  padding: 20px;
  background: linear-gradient(145deg, rgba(50, 23, 20, 0.98), rgba(23, 13, 16, 0.95));
  display: flex;
  justify-content: space-between;
  gap: 14px;
  flex-wrap: wrap;
}

.history-head h1 {
  margin: 6px 0 0;
}

.eyebrow,
.lead,
.section-kicker,
.panel-copy {
  margin: 0;
}

.eyebrow,
.section-kicker {
  color: rgba(255, 233, 218, 0.74);
  letter-spacing: 0.08em;
  font-size: 12px;
  text-transform: uppercase;
}

.lead,
.panel-copy {
  color: rgba(255, 239, 220, 0.74);
}

.history-grid {
  margin-top: 14px;
  display: grid;
  grid-template-columns: 1.1fr 0.9fr;
  gap: 12px;
}

.panel {
  border-radius: 24px;
  padding: 16px;
  background: rgba(255, 247, 232, 0.05);
}

.panel-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 10px;
}

.panel-head h2 {
  margin: 6px 0 0;
}

.filter-row {
  margin-top: 10px;
  display: grid;
  grid-template-columns: 180px minmax(0, 1fr);
  gap: 8px;
}

.filter-row label {
  display: grid;
  gap: 4px;
  color: rgba(255, 239, 220, 0.78);
  font-size: 13px;
}

.filter-row select,
.filter-row input {
  border-radius: 10px;
  border: 1px solid rgba(255, 224, 181, 0.18);
  background: rgba(255, 247, 232, 0.06);
  color: #ffe7c8;
  padding: 8px 10px;
}

.order-list,
.log-list {
  margin-top: 12px;
  display: grid;
  gap: 8px;
}

.order-row {
  border-radius: 12px;
  border: 1px solid rgba(255, 224, 181, 0.14);
  background: rgba(255, 247, 232, 0.04);
  color: inherit;
  padding: 10px;
  display: flex;
  justify-content: space-between;
  gap: 10px;
  text-align: left;
  cursor: pointer;
}

.order-row p {
  margin: 4px 0 0;
  color: rgba(255, 239, 220, 0.7);
}

.order-meta {
  text-align: right;
  display: grid;
  gap: 4px;
}

.log-card {
  border-radius: 12px;
  border: 1px solid rgba(255, 224, 181, 0.14);
  background: rgba(255, 247, 232, 0.04);
  padding: 10px;
  display: grid;
  gap: 8px;
}

.log-top {
  display: flex;
  justify-content: space-between;
  gap: 10px;
}

.log-top p,
.log-top span {
  margin: 4px 0 0;
  color: rgba(255, 239, 220, 0.7);
}

.log-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  font-size: 12px;
  color: rgba(255, 239, 220, 0.7);
}

.log-actions {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.ghost-btn {
  border-radius: 12px;
  border: 1px solid rgba(255, 224, 181, 0.2);
  background: rgba(255, 247, 232, 0.05);
  color: #ffe7c8;
  padding: 8px 10px;
  cursor: pointer;
}

.ghost-btn.small {
  font-size: 12px;
}

.ghost-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.empty-tip {
  margin: 0;
  border-radius: 10px;
  border: 1px dashed rgba(255, 224, 181, 0.2);
  padding: 10px;
  color: rgba(255, 239, 220, 0.72);
}

@media (max-width: 1080px) {
  .history-grid {
    grid-template-columns: 1fr;
  }

  .filter-row {
    grid-template-columns: 1fr;
  }
}
</style>
