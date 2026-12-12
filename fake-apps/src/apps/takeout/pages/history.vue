<template>
  <div class="history-page" data-testid="takeout-history-root" :style="store.pageVars">
    <section class="history-shell">
      <header class="history-header">
        <div>
          <button class="back-link" type="button" @click="goHome">← Back to Home</button>
          <p class="eyebrow">Order Records</p>
          <h1>Recent Orders</h1>
          <p class="lead">All orders are recorded here for easy follow-up.</p>
        </div>
        <div class="history-meta">
          <article>
            <strong>{{ store.orders.length }}</strong>
            <span>Total Orders</span>
          </article>
          <article>
            <strong>{{ store.activeOrders.length }}</strong>
            <span>In Progress</span>
          </article>
        </div>
      </header>

      <!-- Order Status Tabs -->
      <nav class="order-tabs" data-testid="takeout-order-tabs">
        <button
          v-for="tab in orderTabs"
          :key="tab.id"
          class="tab-btn"
          :class="{ active: activeTab === tab.id }"
          :data-testid="`takeout-order-tab-${tab.id}`"
          type="button"
          @click="activeTab = tab.id"
        >
          {{ tab.name }}
          <span v-if="tab.count > 0" class="tab-badge">{{ tab.count }}</span>
        </button>
      </nav>

      <!-- Order List -->
      <section v-if="filteredOrders.length > 0" class="history-grid">
        <article
          v-for="order in filteredOrders"
          :key="order.orderId"
          class="history-card takeout-history-card"
          :data-testid="`takeout-order-card-${order.orderId}`"
          @click="openOrder(order.orderId)"
        >
          <div class="history-card-top">
            <div>
              <p class="section-kicker">{{ order.merchantName }}</p>
              <h2>{{ order.statusLabel }}</h2>
            </div>
            <span class="history-time">{{ formatTime(order.createdAt) }}</span>
          </div>
          <div class="order-items-preview">
            <span v-for="item in order.items.slice(0, 2)" :key="item.id || item.productId" class="item-tag">
              {{ item.name }} x{{ item.qty }}
            </span>
            <span v-if="order.items.length > 2" class="item-tag muted">+{{ order.items.length - 2 }} items</span>
          </div>
          <div class="history-summary">
            <span>Address: {{ order.addressLabel }}</span>
            <span>Total: ¥{{ Number(order.totals?.total || 0).toFixed(2) }}</span>
          </div>
          <div class="history-actions">
            <button class="primary-btn" type="button" @click.stop="repeatOrder(order.orderId)">Order Again</button>
            <button class="ghost-btn" type="button" @click.stop="openOrder(order.orderId)">View Details</button>
          </div>
        </article>
      </section>

      <section v-else class="empty-card">
        No order records yet. Go to the home page to pick a restaurant and start ordering.
        <div class="empty-actions">
          <button class="primary-btn" type="button" @click="goHome">Back to Home</button>
        </div>
      </section>
    </section>
  </div>
</template>

<script setup>
  import { computed, onMounted, ref } from 'vue'
  import { useRouter } from 'vue-router'
  import { useTakeoutStore } from '@/apps/takeout/stores/takeout'

  const router = useRouter()
  const store = useTakeoutStore()

  onMounted(async () => {
    await store.startSession()
    store.markHistoryViewed()
  })

  const activeTab = ref('all')
  const orderStages = ['Order Submitted', 'Restaurant Preparing', 'Rider Picked Up', 'Out for Delivery', 'Delivered']

  const orderTabs = computed(() => {
    const all = store.orders.length
    const active = store.orders.filter(o => Number(o.statusIndex || 0) < orderStages.length - 1).length
    const done = store.orders.filter(o => Number(o.statusIndex || 0) >= orderStages.length - 1).length
    return [
      { id: 'all', name: 'All', count: all },
      { id: 'active', name: 'In Progress', count: active },
      { id: 'done', name: 'Completed', count: done },
    ]
  })

  const filteredOrders = computed(() => {
    if (activeTab.value === 'all') return store.orders
    if (activeTab.value === 'active') {
      return store.orders.filter(o => Number(o.statusIndex || 0) < orderStages.length - 1)
    }
    if (activeTab.value === 'done') {
      return store.orders.filter(o => Number(o.statusIndex || 0) >= orderStages.length - 1)
    }
    return store.orders
  })

  function formatTime (timeStr) {
    if (!timeStr) return ''
    return timeStr
  }

  function goHome () {
    router.push('/apps/takeout')
    store.markHomeViewed()
  }

  function openOrder (orderId) {
    router.push(`/apps/takeout/order/${orderId}`)
  }

  function repeatOrder (orderId) {
    const target = store.repeatOrder(orderId)
    if (target) router.push(target)
  }
</script>

<style scoped>
.history-page {
  min-height: 100vh;
  padding: 24px 24px 44px;
  background: linear-gradient(180deg, color-mix(in srgb, var(--takeout-surface) 68%, white) 0%, #fff 100%);
  color: #2d170f;
}

.history-shell {
  max-width: 1320px;
  margin: 0 auto;
}

.history-header,
.history-card,
.empty-card {
  border-radius: 26px;
  border: 1px solid rgba(112, 61, 32, 0.12);
  background: rgba(255, 252, 248, 0.94);
  box-shadow: 0 20px 48px rgba(121, 62, 37, 0.08);
}

.history-header {
  display: flex;
  justify-content: space-between;
  gap: 20px;
  padding: 24px 28px;
}

.back-link {
  border: 0;
  background: transparent;
  color: var(--takeout-accent);
  padding: 0;
  cursor: pointer;
}

.eyebrow,
.section-kicker {
  margin: 0;
  font-size: 0.8rem;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: color-mix(in srgb, var(--takeout-accent) 78%, #5d3a29);
}

.history-header h1,
.history-card h2 {
  font-family: 'Avenir Next', 'PingFang SC', sans-serif;
}

.history-meta {
  display: grid;
  grid-template-columns: repeat(2, minmax(120px, 1fr));
  gap: 12px;
  align-self: flex-start;
}

.history-meta article {
  border-radius: 20px;
  padding: 16px;
  background: rgba(255, 255, 255, 0.86);
  border: 1px solid rgba(112, 61, 32, 0.1);
  text-align: center;
}

.history-meta strong {
  display: block;
  font-size: 1.4rem;
}

.history-grid {
  display: grid;
  gap: 16px;
  margin-top: 20px;
}

.history-card {
  padding: 22px 24px;
  cursor: pointer;
}

.order-items-preview {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin: 10px 0;
}

.item-tag {
  padding: 4px 10px;
  border-radius: 999px;
  background: rgba(255, 248, 242, 0.92);
  border: 1px solid rgba(112, 61, 32, 0.08);
  font-size: 0.85rem;
  color: #5f3a2b;
}

.item-tag.muted {
  opacity: 0.6;
}

.history-card-top,
.history-summary,
.history-actions,
.empty-actions {
  display: flex;
  justify-content: space-between;
  gap: 14px;
  align-items: center;
  flex-wrap: wrap;
}

.history-time {
  color: #7a5442;
  font-size: 0.92rem;
}

.history-detail {
  margin: 12px 0;
  color: #5f3a2b;
}

.history-summary {
  color: #7a5442;
  font-size: 0.95rem;
}

.primary-btn,
.ghost-btn {
  border-radius: 999px;
  border: 0;
  padding: 10px 16px;
  font: inherit;
  cursor: pointer;
}

.primary-btn {
  background: var(--takeout-accent);
  color: white;
}

.ghost-btn {
  background: rgba(255, 255, 255, 0.94);
  color: #4b2415;
  border: 1px solid rgba(112, 61, 32, 0.14);
}

.empty-card {
  margin-top: 20px;
  padding: 28px;
}

@media (max-width: 860px) {
  .history-page {
    padding: 18px 16px 36px;
  }

  .history-header {
    flex-direction: column;
  }

  .history-meta {
    width: 100%;
  }
}

.order-tabs {
  display: flex;
  gap: 8px;
  margin-top: 16px;
  overflow-x: auto;
  scrollbar-width: none;
}

.order-tabs::-webkit-scrollbar {
  display: none;
}

.tab-btn {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 10px 16px;
  border-radius: 999px;
  border: 1px solid rgba(112, 61, 32, 0.14);
  background: rgba(255, 255, 255, 0.9);
  cursor: pointer;
  font: inherit;
  color: #4b2415;
  white-space: nowrap;
  flex-shrink: 0;
  transition: all 0.2s;
}

.tab-btn.active {
  background: color-mix(in srgb, var(--takeout-surface) 72%, white);
  border-color: color-mix(in srgb, var(--takeout-accent) 36%, rgba(112, 61, 32, 0.16));
  color: var(--takeout-accent);
}

.tab-badge {
  background: var(--takeout-accent);
  color: white;
  border-radius: 999px;
  padding: 2px 7px;
  font-size: 0.75rem;
  min-width: 20px;
  text-align: center;
}
</style>
