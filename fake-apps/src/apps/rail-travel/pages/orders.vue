<template>
  <section class="rail-app-page" data-testid="rail-orders-shell">
    <RailStageHeader
      current="orders"
      subtitle="View order status and refund/reschedule operations"
      title="My Orders"
    />

    <main class="rail-stage-layout">
      <section class="rail-page-grid">
        <article class="rail-panel orders-main">
          <h2>Order List</h2>
          <p>Total <strong data-testid="rail-order-total">{{ store.orders.length }}</strong> orders</p>

          <div v-if="store.orders.length === 0" class="rail-empty">
            <p>No orders yet</p>
            <p class="empty-hint">Orders will appear here after search and payment</p>
          </div>

          <div v-else class="rail-list">
            <button
              v-for="item in store.orders"
              :key="item.id"
              class="rail-card order-card"
              :class="{ active: item.id === store.selectedOrderId }"
              type="button"
              @click="store.selectOrder(item.id)"
            >
              <div class="title-row">
                <strong>{{ item.trainNo }} {{ item.from }} → {{ item.to }}</strong>
                <span class="status-badge" :class="item.status">{{ item.status }}</span>
              </div>
              <p class="detail-row">Order No. {{ item.orderNo }}</p>
              <p class="detail-row">{{ item.travelDate }} {{ item.departTime }} - {{ item.arriveTime }} · {{ item.seatLabel }}</p>
            </button>
          </div>
        </article>

        <article class="rail-panel orders-side">
          <template v-if="selectedOrder">
            <h2>{{ selectedOrder.orderNo }}</h2>
            <p>{{ selectedOrder.trainNo }} · {{ selectedOrder.from }} → {{ selectedOrder.to }}</p>

            <div class="rail-meta-row">
              <span class="rail-pill">Status {{ selectedOrder.status }}</span>
              <span class="rail-pill">Amount {{ selectedOrder.totalPriceText }}</span>
              <span class="rail-pill">Gate {{ selectedOrder.gate }}</span>
            </div>

            <h3 class="sub-title">Passengers</h3>
            <ul class="passenger-list">
              <li v-for="item in selectedOrder.passengers" :key="`${selectedOrder.id}-${item.id}`">
                {{ item.name }} · {{ item.seatNo }} · {{ item.phone }}
              </li>
            </ul>

            <h3 class="sub-title">Order Timeline</h3>
            <div class="rail-list">
              <article v-for="line in selectedOrder.timeline || []" :key="line.id" class="rail-card">
                <div class="title-row">
                  <strong>{{ line.title }}</strong>
                  <span>{{ line.time }}</span>
                </div>
                <p class="detail-row">{{ line.detail }}</p>
              </article>
            </div>

            <div class="rail-button-row">
              <button class="rail-btn warn" :disabled="isCancelling" type="button" @click="cancelOrder(selectedOrder.id)">
                <svg
                  v-if="isCancelling"
                  class="btn-icon-spinning"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                  viewBox="0 0 24 24"
                ><path d="M21 12a9 9 0 1 1-6.219-8.56" /></svg>
                {{ isCancelling ? 'Refunding...' : 'Request Refund' }}
              </button>
              <button class="rail-btn ghost" :disabled="isRescheduling" type="button" @click="rescheduleOrder(selectedOrder.id)">
                <svg
                  v-if="isRescheduling"
                  class="btn-icon-spinning"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                  viewBox="0 0 24 24"
                ><path d="M21 12a9 9 0 1 1-6.219-8.56" /></svg>
                {{ isRescheduling ? 'Rescheduling...' : 'Reschedule to New Train' }}
              </button>
              <RouterLink class="rail-btn ghost" to="/apps/rail-travel/search">Back to Trains</RouterLink>
            </div>
          </template>

          <template v-else>
            <h2>Select an order to view details</h2>
            <p>View ticket details and after-sales actions after selection.</p>
          </template>

          <p v-if="message" class="rail-message">{{ message }}</p>
        </article>
      </section>
    </main>
  </section>
</template>

<script setup>
  import { computed, onMounted, ref } from 'vue'
  import { useRouter } from 'vue-router'
  import RailStageHeader from '@/apps/rail-travel/components/RailStageHeader.vue'
  import { useRailTravelStore } from '@/apps/rail-travel/stores/railTravel'
  import '@/apps/rail-travel/components/rail-travel-pages.css'

  const store = useRailTravelStore()
  const router = useRouter()
  const message = ref('')
  const isCancelling = ref(false)
  const isRescheduling = ref(false)

  const selectedOrder = computed(() => store.selectedOrder)

  function cancelOrder (orderId) {
    isCancelling.value = true
    const result = store.cancelOrder(orderId)
    message.value = result.message
    setTimeout(() => {
      isCancelling.value = false
    }, 500)
  }

  function rescheduleOrder (orderId) {
    isRescheduling.value = true
    const result = store.rescheduleOrder(orderId)
    message.value = result.message
    if (result.ok) router.push('/apps/rail-travel/search')
    setTimeout(() => {
      isRescheduling.value = false
    }, 500)
  }

  onMounted(() => {
    store.prepareEntry()
    store.refreshOrderStatus()
    store.setActivePane('orders')
  })
</script>

<style scoped>
.orders-main {
  grid-column: span 7;
}

.orders-side {
  grid-column: span 5;
}

h2 {
  margin: 0 0 6px;
  font-size: 18px;
  color: #1a2744;
}

p {
  color: #64748b;
  font-size: 14px;
  margin: 0 0 14px;
}

.order-card {
  text-align: left;
  cursor: pointer;
}

.status-badge {
  font-size: 12px;
  padding: 3px 8px;
  border-radius: 4px;
  font-weight: 500;
}

.status-badge.Not-Traveled {
  background: #dbeafe;
  color: #1d4ed8;
}

.status-badge.Traveled {
  background: #dcfce7;
  color: #166534;
}

.status-badge.Cancelled {
  background: #fee2e2;
  color: #991b1b;
}

.sub-title {
  margin: 16px 0 10px;
  font-size: 14px;
  color: #475569;
  font-weight: 500;
}

.passenger-list {
  margin: 0;
  padding-left: 18px;
  color: #475569;
  display: grid;
  gap: 6px;
  font-size: 14px;
}

.btn-icon-spinning {
  width: 14px;
  height: 14px;
  margin-right: 6px;
  animation: rail-spin 0.8s linear infinite;
}

@keyframes rail-spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

@media (max-width: 1100px) {
  .orders-main,
  .orders-side {
    grid-column: span 12;
  }
}
</style>
