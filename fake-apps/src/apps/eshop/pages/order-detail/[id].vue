<template>
  <div class="order-detail-page">
    <div v-if="store.toastText" class="toast"><span>{{ store.toastText }}</span></div>

    <header class="od-header">
      <button class="back-btn" @click="router.back()">‹</button>
      <h2>Order Details</h2>
    </header>

    <div v-if="order" class="od-content">
      <div class="od-status-card" :class="`od-status-${order.status}`">
        <span class="od-status-icon">{{ statusIcon(order.status) }}</span>
        <h3>{{ statusText(order.status) }}</h3>
      </div>

      <div class="od-info-card">
        <h4>Order Information</h4>
        <div class="od-info-row"><span>Order ID</span><span>{{ order.id }}</span></div>
        <div class="od-info-row"><span>Order Time</span><span>{{ formatTime(order.createdAt) }}</span></div>
        <div v-if="order.paidAt" class="od-info-row"><span>Payment Time</span><span>{{ formatTime(order.paidAt) }}</span></div>
        <div class="od-info-row"><span>Order Status</span><span class="od-badge" :class="`od-badge-${order.status}`">{{ statusText(order.status) }}</span></div>
      </div>

      <div class="od-items-card">
        <h4>Product List</h4>
        <div v-for="item in order.items" :key="item.productId" class="od-item">
          <div class="od-item-img" :style="{ background: item.photoTone || '#f0f0f0' }">
            <span>{{ item.categoryEmoji || '📦' }}</span>
          </div>
          <div class="od-item-info">
            <h4>{{ item.name }}</h4>
            <p>¥{{ item.price }} × {{ item.qty }}</p>
          </div>
        </div>
      </div>

      <div v-if="order.address" class="od-address-card">
        <span>📍</span>
        <div>
          <strong>{{ order.address.name }} {{ order.address.phone }}</strong>
          <p>{{ order.address.province }}{{ order.address.city }}{{ order.address.district }}{{ order.address.detail }}</p>
        </div>
      </div>

      <div class="od-amount-card">
        <div class="od-amt-row"><span>Subtotal</span><span>¥{{ order.subtotal }}</span></div>
        <div class="od-amt-row"><span>Shipping</span><span>{{ order.shipping === 0 ? 'Free shipping' : `¥${order.shipping}` }}</span></div>
        <div class="od-amt-row discount"><span>Discount</span><span>-¥{{ order.discount }}</span></div>
        <div class="od-amt-row total"><span>Total Paid</span><span class="od-total">¥{{ order.total }}</span></div>
      </div>

      <div class="od-actions">
        <button v-if="order.status === 'pending'" class="od-btn cancel" @click="store.cancelOrder(order.id)">Cancel Order</button>
        <button v-if="order.status === 'pending'" class="od-btn pay" @click="router.push(`/apps/eshop/pay/${order.id}`)">Pay Now</button>
        <button v-if="order.status === 'shipping'" class="od-btn receive" @click="store.confirmReceive(order.id)">Confirm Receipt</button>
        <button v-if="order.status === 'completed'" class="od-btn buy-again" @click="store.buyAgain(order.id)">Buy Again</button>
      </div>
    </div>
  </div>
</template>

<script setup>
  import { computed, onMounted } from 'vue'
  import { useRoute, useRouter } from 'vue-router'
  import { useEshopStore } from '@/apps/eshop/stores/eshop'

  const route = useRoute()
  const router = useRouter()
  const store = useEshopStore()

  const orderId = computed(() => String(route.params.id || ''))
  const order = computed(() => store.orders.find(o => o.id === orderId.value))

  function formatTime (iso) {
    return iso ? new Date(iso).toLocaleString('zh-CN', { hour12: false }) : ''
  }
  function statusIcon (s) {
    return { pending: '⏳', shipping: '🚚', completed: '✅', cancelled: '❌' }[s] || '📋'
  }
  function statusText (s) {
    return { pending: 'Pending Payment', shipping: 'Pending Receipt', completed: 'Completed', cancelled: 'Cancelled' }[s] || s
  }

  onMounted(() => {
    store.initApp()
  })
</script>

<style scoped>
.order-detail-page { min-height: 100vh; background: #f5f5f5; padding-bottom: 20px; }
.toast { position: fixed; top: 20px; left: 50%; transform: translateX(-50%); z-index: 9999; padding: 10px 24px; border-radius: 999px; font-size: 14px; font-weight: 600; background: rgba(0,0,0,0.75); color: #fff; }

.od-header { display: flex; align-items: center; gap: 10px; padding: 12px 14px; background: #fff; }
.back-btn { width: 32px; height: 32px; border-radius: 999px; background: #f0f0f0; border: none; font-size: 20px; cursor: pointer; }
.od-header h2 { margin: 0; font-size: 1.1rem; }

.od-content { padding: 8px 14px; }
.od-status-card { text-align: center; padding: 24px; background: #fff; border-radius: 12px; margin-bottom: 8px; }
.od-status-icon { font-size: 48px; display: block; margin-bottom: 8px; }
.od-status-card h3 { margin: 0; color: #333; }

.od-info-card, .od-items-card, .od-address-card, .od-amount-card { background: #fff; border-radius: 12px; padding: 14px; margin-bottom: 8px; }
.od-info-card h4, .od-items-card h4 { margin: 0 0 12px; font-size: 0.95rem; }

.od-info-row { display: flex; justify-content: space-between; padding: 6px 0; font-size: 0.85rem; border-bottom: 1px solid #f5f5f5; }
.od-info-row:last-child { border-bottom: none; }
.od-badge { padding: 2px 8px; border-radius: 999px; font-size: 0.75rem; }
.od-badge-pending { background: #fff3e0; color: #e67e22; }
.od-badge-shipping { background: #e3f2fd; color: #3498db; }
.od-badge-completed { background: #e8f5e9; color: #27ae60; }
.od-badge-cancelled { background: #f5f5f5; color: #999; }

.od-item { display: flex; gap: 10px; padding: 6px 0; align-items: center; }
.od-item-img { width: 50px; height: 50px; border-radius: 8px; display: flex; align-items: center; justify-content: center; }
.od-item-img span { font-size: 24px; }
.od-item-info { flex: 1; }
.od-item-info h4 { font-size: 0.82rem; margin: 0; }
.od-item-info p { font-size: 0.78rem; color: #999; margin: 2px 0 0; }

.od-address-card { display: flex; gap: 10px; align-items: start; }
.od-address-card span { font-size: 20px; }
.od-address-card strong { font-size: 0.9rem; }
.od-address-card p { font-size: 0.8rem; color: #666; margin: 4px 0 0; }

.od-amt-row { display: flex; justify-content: space-between; padding: 4px 0; font-size: 0.9rem; }
.od-amt-row.discount span:last-child { color: #ee5a24; }
.od-amt-row.total { border-top: 1px solid #f0f0f0; padding-top: 10px; margin-top: 6px; font-weight: 700; }
.od-total { color: #ee5a24; font-size: 1.1rem; }

.od-actions { display: flex; gap: 10px; justify-content: flex-end; margin-top: 12px; }
.od-btn { padding: 10px 20px; border-radius: 999px; font-size: 0.88rem; cursor: pointer; border: 1px solid #e0e0e0; background: #fff; }
.od-btn.cancel { color: #999; }
.od-btn.pay { background: #ee5a24; color: #fff; border-color: #ee5a24; }
.od-btn.receive { color: #ee5a24; border-color: #ee5a24; }
.od-btn.buy-again { color: #3498db; border-color: #3498db; }
</style>
