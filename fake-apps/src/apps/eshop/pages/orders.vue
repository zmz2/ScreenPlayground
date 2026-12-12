<template>
  <div class="orders-page">
    <div v-if="store.toastText" class="toast"><span>{{ store.toastText }}</span></div>

    <header class="orders-header">
      <button class="back-btn" @click="router.back()">‹</button>
      <h2>My Orders</h2>
    </header>

    <div class="order-tabs">
      <span v-for="tab in tabs" :key="tab.key" :class="{ active: activeTab === tab.key }" @click="activeTab = tab.key">{{ tab.label }}{{ tab.count ? ` (${tab.count})` : '' }}</span>
    </div>

    <div class="order-list">
      <div v-for="order in filteredOrders" :key="order.id" class="order-card">
        <div class="order-top">
          <span class="order-id">{{ order.id }}</span>
          <span class="order-status" :class="`status-${order.status}`">{{ statusLabel(order.status) }}</span>
        </div>
        <div class="order-items">
          <div v-for="item in order.items.slice(0, 3)" :key="item.productId" class="order-item">
            <div class="oi-img" :style="{ background: item.photoTone || '#f0f0f0' }">
              <span>{{ item.categoryEmoji || '📦' }}</span>
            </div>
            <div class="oi-info">
              <h4>{{ item.name }}</h4>
              <p>¥{{ item.price }} × {{ item.qty }}</p>
            </div>
          </div>
        </div>
        <div class="order-bottom">
          <span class="order-total">{{ order.items.length }} items Total <strong>¥{{ order.total }}</strong></span>
          <div class="order-actions">
            <button v-if="order.status === 'pending'" class="sm-btn cancel" @click="store.cancelOrder(order.id)">Cancel</button>
            <button v-if="order.status === 'shipping'" class="sm-btn confirm" @click="store.confirmReceive(order.id)">Confirm Receipt</button>
            <button v-if="order.status === 'completed' || order.status === 'cancelled'" class="sm-btn buy-again" @click="onBuyAgain(order)">Buy Again</button>
            <button v-if="order.status === 'completed' || order.status === 'cancelled'" class="sm-btn delete" @click="store.deleteOrder(order.id)">Delete</button>
            <button v-if="order.status === 'pending'" class="sm-btn pay" @click="router.push(`/apps/eshop/pay/${order.id}`)">Pay</button>
          </div>
        </div>
      </div>
    </div>

    <p v-if="filteredOrders.length === 0" class="empty-tip">No orders yet</p>
  </div>
</template>

<script setup>
  import { computed, onMounted, ref } from 'vue'
  import { useRouter } from 'vue-router'
  import { useEshopStore } from '@/apps/eshop/stores/eshop'
  import { eventBus } from '@/shared/controller'

  const router = useRouter()
  const store = useEshopStore()
  const activeTab = ref('all')

  const tabs = computed(() => [
    { key: 'all', label: 'All', count: store.orderStats.all },
    { key: 'pending', label: 'Pending Payment', count: store.orderStats.pending },
    { key: 'shipping', label: 'Pending Receipt', count: store.orderStats.shipping },
    { key: 'completed', label: 'Completed', count: store.orderStats.completed },
    { key: 'cancelled', label: 'Cancelled', count: store.orderStats.cancelled },
  ])

  const filteredOrders = computed(() => {
    if (activeTab.value === 'all') return store.orders
    return store.orders.filter(o => o.status === activeTab.value)
  })

  function statusLabel (s) {
    const map = { pending: 'Pending Payment', shipping: 'Pending Receipt', completed: 'Completed', cancelled: 'Cancelled' }
    return map[s] || s
  }

  function onBuyAgain (order) {
    if (order.status === 'completed') {
      const completed = store.orders.filter(o => o.status === 'completed')
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      if (completed.length > 0 && completed[0].id === order.id) {
        eventBus.emit('apps:eshop:find_latest_completed_order', { orderId: order.id })
      }
    }
    store.buyAgain(order.id)
  }

  onMounted(() => {
    store.initApp()
  })
</script>

<style scoped>
.orders-page { min-height: 100vh; background: #f5f5f5; }
.toast { position: fixed; top: 20px; left: 50%; transform: translateX(-50%); z-index: 9999; padding: 10px 24px; border-radius: 999px; font-size: 14px; font-weight: 600; background: rgba(0,0,0,0.75); color: #fff; }

.orders-header { display: flex; align-items: center; gap: 10px; padding: 12px 14px; background: #fff; }
.back-btn { width: 32px; height: 32px; border-radius: 999px; background: #f0f0f0; border: none; font-size: 20px; cursor: pointer; }
.orders-header h2 { margin: 0; font-size: 1.1rem; }

.order-tabs { display: flex; background: #fff; border-bottom: 1px solid #f0f0f0; overflow-x: auto; }
.order-tabs span { padding: 12px 16px; font-size: 0.85rem; color: #666; cursor: pointer; white-space: nowrap; flex-shrink: 0; }
.order-tabs span.active { color: #ee5a24; border-bottom: 2px solid #ee5a24; font-weight: 600; }

.order-list { padding: 8px; }
.order-card { background: #fff; border-radius: 12px; padding: 14px; margin-bottom: 8px; }
.order-top { display: flex; justify-content: space-between; margin-bottom: 10px; }
.order-id { font-size: 0.8rem; color: #999; }
.order-status { font-size: 0.8rem; font-weight: 600; }
.status-pending { color: #e67e22; }
.status-shipping { color: #3498db; }
.status-completed { color: #27ae60; }
.status-cancelled { color: #999; }

.order-items { display: grid; gap: 8px; margin-bottom: 10px; }
.order-item { display: flex; gap: 10px; align-items: center; }
.oi-img { width: 50px; height: 50px; border-radius: 8px; display: flex; align-items: center; justify-content: center; }
.oi-img span { font-size: 22px; }
.oi-info { flex: 1; }
.oi-info h4 { font-size: 0.82rem; margin: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.oi-info p { font-size: 0.78rem; color: #999; margin: 2px 0 0; }

.order-bottom { display: flex; justify-content: space-between; align-items: center; border-top: 1px solid #f0f0f0; padding-top: 10px; }
.order-total { font-size: 0.85rem; }
.order-total strong { color: #ee5a24; }
.order-actions { display: flex; gap: 8px; }
.sm-btn { padding: 6px 12px; border-radius: 999px; font-size: 0.78rem; cursor: pointer; border: 1px solid #e0e0e0; background: #fff; }
.sm-btn.cancel { color: #999; }
.sm-btn.confirm { color: #ee5a24; border-color: #ee5a24; }
.sm-btn.buy-again { color: #3498db; border-color: #3498db; }
.sm-btn.delete { color: #999; }
.sm-btn.pay { background: #ee5a24; color: #fff; border-color: #ee5a24; }

.empty-tip { text-align: center; padding: 60px 0; color: #999; }
</style>
