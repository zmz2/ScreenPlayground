<template>
  <div class="pay-page">
    <div v-if="store.toastText" class="toast"><span>{{ store.toastText }}</span></div>

    <header class="pay-header">
      <button class="back-btn" @click="router.back()">‹</button>
      <h2>Order Payment</h2>
    </header>

    <div v-if="order" class="pay-content">
      <div class="order-summary-card">
        <h3>Order Information</h3>
        <div class="order-id">Order No: {{ order.id }}</div>
        <div class="order-time">{{ formatTime(order.createdAt) }}</div>
      </div>

      <div class="items-card">
        <div v-for="item in order.items" :key="item.productId" class="pay-item">
          <div class="pay-item-img" :style="{ background: item.photoTone || '#f0f0f0' }">
            <span>{{ item.categoryEmoji || '📦' }}</span>
          </div>
          <div class="pay-item-info">
            <h4>{{ item.name }}</h4>
            <p class="pay-item-meta">¥{{ item.price }} × {{ item.qty }}</p>
          </div>
        </div>
      </div>

      <div class="amount-card">
        <div class="amount-row"><span>Subtotal</span><span>¥{{ order.subtotal }}</span></div>
        <div class="amount-row"><span>Shipping</span><span>{{ order.shipping === 0 ? 'Free shipping' : `¥${order.shipping}` }}</span></div>
        <div class="amount-row discount"><span>Discount</span><span>-¥{{ order.discount }}</span></div>
        <div class="amount-row total-row">
          <span>Total Amount</span>
          <span class="total-amount">¥{{ order.total }}</span>
        </div>
      </div>

      <div v-if="order.address" class="address-card">
        <span>📍</span>
        <div>
          <strong>{{ order.address.name }} {{ order.address.phone }}</strong>
          <p>{{ order.address.province }}{{ order.address.city }}{{ order.address.district }}{{ order.address.detail }}</p>
        </div>
      </div>

      <div v-if="order.note" class="note-card">Note: {{ order.note }}</div>

      <div v-if="order.status === 'pending'" class="countdown">
        <span>Please complete payment within <strong>{{ remainingMinutes }}:{{ remainingSeconds }}</strong></span>
      </div>

      <button v-if="order.status === 'pending'" class="pay-btn" @click="handlePay">Confirm Payment ¥{{ order.total }}</button>
      <button v-if="order.status === 'pending'" class="cancel-btn" @click="store.cancelOrder(order.id); router.push('/apps/eshop/orders')">Cancel Order</button>
      <div v-if="order.status === 'shipping'" class="pay-success">✅ Payment successful, waiting for delivery</div>
    </div>
  </div>
</template>

<script setup>
  import { computed, onMounted, onUnmounted, ref } from 'vue'
  import { onBeforeRouteLeave, useRoute, useRouter } from 'vue-router'
  import { useEshopStore } from '@/apps/eshop/stores/eshop'

  const route = useRoute()
  const router = useRouter()
  const store = useEshopStore()
  const countdownTimer = ref(null)
  const remainingTime = ref(900_000)

  const orderId = computed(() => String(route.params.id || ''))
  const order = computed(() => store.orders.find(o => o.id === orderId.value))

  const remainingMinutes = computed(() => String(Math.floor(remainingTime.value / 60_000)).padStart(2, '0'))
  const remainingSeconds = computed(() => String(Math.floor((remainingTime.value % 60_000) / 1000)).padStart(2, '0'))

  function formatTime (iso) {
    return iso ? new Date(iso).toLocaleString('zh-CN', { hour12: false }) : ''
  }

  function handlePay () {
    if (store.payOrder(orderId.value)) {
      router.push(`/apps/eshop/order-detail/${orderId.value}`)
    }
  }

  onMounted(() => {
    store.initApp()
    if (order.value && order.value.status === 'pending') {
      remainingTime.value = Math.max(0, (order.value.autoCancelAt || Date.now() + 900_000) - Date.now())
      countdownTimer.value = setInterval(() => {
        remainingTime.value = Math.max(0, remainingTime.value - 1000)
        if (remainingTime.value <= 0) {
          clearInterval(countdownTimer.value); store.cancelOrder(orderId.value)
        }
      }, 1000)
    }
  })

  onUnmounted(() => {
    if (countdownTimer.value) clearInterval(countdownTimer.value)
  })
  onBeforeRouteLeave(() => {
    if (countdownTimer.value) clearInterval(countdownTimer.value)
  })
</script>

<style scoped>
.pay-page { min-height: 100vh; background: #f5f5f5; padding-bottom: 20px; }
.toast { position: fixed; top: 20px; left: 50%; transform: translateX(-50%); z-index: 9999; padding: 10px 24px; border-radius: 999px; font-size: 14px; font-weight: 600; background: rgba(0,0,0,0.75); color: #fff; }

.pay-header { display: flex; align-items: center; gap: 10px; padding: 12px 14px; background: #fff; }
.back-btn { width: 32px; height: 32px; border-radius: 999px; background: #f0f0f0; border: none; font-size: 20px; cursor: pointer; }
.pay-header h2 { margin: 0; font-size: 1.1rem; }

.pay-content { padding: 8px 14px; }
.order-summary-card, .items-card, .amount-card, .address-card, .note-card { background: #fff; border-radius: 12px; padding: 14px; margin-bottom: 8px; }
.order-summary-card h3 { margin: 0 0 8px; font-size: 0.95rem; }
.order-id { font-size: 0.85rem; color: #666; }
.order-time { font-size: 0.8rem; color: #999; margin-top: 4px; }

.pay-item { display: flex; gap: 10px; align-items: center; padding: 6px 0; }
.pay-item-img { width: 50px; height: 50px; border-radius: 8px; display: flex; align-items: center; justify-content: center; }
.pay-item-img span { font-size: 24px; }
.pay-item-info { flex: 1; }
.pay-item-info h4 { font-size: 0.85rem; margin: 0; }
.pay-item-meta { font-size: 0.8rem; color: #999; margin: 2px 0 0; }

.amount-row { display: flex; justify-content: space-between; padding: 4px 0; font-size: 0.9rem; }
.amount-row.discount span:last-child { color: #ee5a24; }
.total-row { border-top: 1px solid #f0f0f0; padding-top: 10px; margin-top: 6px; font-weight: 700; }
.total-amount { color: #ee5a24; font-size: 1.2rem; }

.address-card { display: flex; gap: 10px; align-items: start; }
.address-card span { font-size: 20px; }
.address-card strong { font-size: 0.9rem; display: block; }
.address-card p { font-size: 0.8rem; color: #666; margin: 4px 0 0; }
.note-card { font-size: 0.85rem; color: #666; }

.countdown { text-align: center; padding: 16px; background: #fff; border-radius: 12px; margin-bottom: 8px; color: #e74c3c; }
.countdown strong { font-size: 1.1rem; }

.pay-btn { width: 100%; padding: 14px; background: linear-gradient(135deg, #ff6b6b, #ee5a24); color: #fff; border: none; border-radius: 12px; font-size: 1rem; font-weight: 600; cursor: pointer; margin-top: 8px; }
.cancel-btn { width: 100%; padding: 12px; background: #fff; color: #999; border: 1px solid #e0e0e0; border-radius: 12px; font-size: 0.9rem; cursor: pointer; margin-top: 8px; }
.pay-success { text-align: center; padding: 20px; font-size: 1.1rem; color: #27ae60; background: #fff; border-radius: 12px; margin-top: 8px; }
</style>
