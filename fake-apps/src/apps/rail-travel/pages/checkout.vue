<template>
  <section class="rail-app-page" data-testid="rail-checkout-shell">
    <RailStageHeader
      current="checkout"
      subtitle="Verify info and complete payment within countdown"
      title="Confirm Order"
    />

    <main class="rail-stage-layout">
      <section class="rail-page-grid">
        <article class="rail-panel checkout-main" data-testid="rail-payment-panel">
          <template v-if="store.pendingPayment">
            <!-- Train Info Card -->
            <div class="order-train-card">
              <div class="train-info">
                <div class="train-no-badge">
                  <strong>{{ store.pendingPayment.trainNo }}</strong>
                  <span class="route-badge">{{ store.pendingPayment.from }} → {{ store.pendingPayment.to }}</span>
                </div>
                <div class="travel-datetime">
                  <svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><rect
                    height="18"
                    rx="2"
                    width="18"
                    x="3"
                    y="4"
                  /><path d="M16 2v4M8 2v4M3 10h18" /></svg>
                  <span>{{ store.pendingPayment.travelDate }}</span>
                  <span class="time-separator">|</span>
                  <span class="depart-time">{{ store.pendingPayment.departTime }} departure</span>
                </div>
              </div>
              <div class="train-meta">
                <span class="meta-item">
                  <svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><rect
                    height="16"
                    rx="2"
                    width="16"
                    x="4"
                    y="4"
                  /><path d="M9 9h6M9 13h6M9 17h4" /></svg>
                  {{ store.pendingPayment.seatLabel }}
                </span>
                <span class="meta-item">
                  <svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /></svg>
                  {{ store.pendingPayment.passengers.length }} passengers
                </span>
                <span class="meta-item gate">
                  <svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><polyline points="16 17 21 12 16 7" /><line x1="21" x2="9" y1="12" y2="12" /></svg>
                  Gate {{ store.pendingPayment.gate }}
                </span>
              </div>
            </div>

            <!-- Countdown Card -->
            <div class="countdown-card" :class="{ urgent: isUrgent }">
              <div class="countdown-icon">
                <svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" /><path d="M12 6v6l4 2" /></svg>
              </div>
              <div class="countdown-content">
                <p class="countdown-label">Payment Countdown</p>
                <strong class="countdown-time">{{ store.pendingPaymentRemainText }}</strong>
                <p class="countdown-hint">Order will be automatically cancelled after timeout</p>
              </div>
            </div>

            <!-- Passenger Details -->
            <div class="passengers-section">
              <h3>
                <svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /></svg>
                Passengers
              </h3>
              <ul class="passenger-list">
                <li v-for="item in store.pendingPayment.passengers" :key="item.id" class="passenger-item">
                  <div class="passenger-avatar">
                    {{ item.name.charAt(0) }}
                  </div>
                  <div class="passenger-info">
                    <strong>{{ item.name }}</strong>
                    <span>{{ item.certType }} · {{ item.phone }}</span>
                  </div>
                  <div class="passenger-status">Pending</div>
                </li>
              </ul>
            </div>

            <!-- Amount Summary -->
            <div class="total-box">
              <div class="total-label">
                <span>Amount Due</span>
                <span class="total-hint">Service fee included</span>
              </div>
              <strong class="total-amount">{{ store.pendingPaymentTotalText }}</strong>
            </div>

            <!-- Action Buttons -->
            <div class="checkout-actions">
              <button
                class="rail-btn pay-btn"
                data-testid="rail-pay-btn"
                :disabled="isPaying"
                type="button"
                @click="confirmPay"
              >
                <svg
                  v-if="!isPaying"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                  viewBox="0 0 24 24"
                ><rect
                  height="16"
                  rx="2"
                  width="22"
                  x="1"
                  y="4"
                /><path d="M1 10h22" /></svg>
                <svg
                  v-else
                  class="btn-icon-spinning"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                  viewBox="0 0 24 24"
                ><path d="M21 12a9 9 0 1 1-6.219-8.56" /></svg>
                {{ isPaying ? 'Paying...' : 'Pay Now' }}
              </button>
              <button
                class="rail-btn cancel-btn"
                data-testid="rail-cancel-pay-btn"
                :disabled="isCanceling"
                type="button"
                @click="cancelPay"
              >
                <svg
                  v-if="!isCanceling"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                  viewBox="0 0 24 24"
                ><path d="M18 6L6 18M6 6l12 12" /></svg>
                <svg
                  v-else
                  class="btn-icon-spinning"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                  viewBox="0 0 24 24"
                ><path d="M21 12a9 9 0 1 1-6.219-8.56" /></svg>
                {{ isCanceling ? 'Cancelling...' : 'Cancel Order' }}
              </button>
              <RouterLink class="rail-btn ghost" to="/apps/rail-travel/search">
                Back to Modify
              </RouterLink>
            </div>
          </template>

          <template v-else>
            <div class="empty-order">
              <div class="empty-icon">
                <svg fill="none" stroke="currentColor" stroke-width="1.5" viewBox="0 0 24 24"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><path d="M14 2v6h6M16 13H8M16 17H8M10 9H8" /></svg>
              </div>
              <h2>No Pending Payment Orders</h2>
              <p>Please return to train search page to select train and seat, generate order, then proceed to payment.</p>
              <div class="rail-button-row">
                <RouterLink class="rail-btn primary" to="/apps/rail-travel/search">Find Trains</RouterLink>
                <RouterLink class="rail-btn ghost" to="/apps/rail-travel/orders">View Orders</RouterLink>
              </div>
            </div>
          </template>

          <p v-if="message" class="rail-message" :class="messageType === 'error' ? 'error' : ''">{{ message }}</p>
        </article>

        <article class="rail-panel checkout-side">
          <div class="checklist-header">
            <h2>
              <svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M9 11l3 3L22 4" /><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" /></svg>
              Verification Checklist
            </h2>
            <p>Please verify the following before payment</p>
          </div>

          <div class="checklist">
            <div class="checklist-item done">
              <div class="check-icon">
                <svg fill="none" stroke="currentColor" stroke-width="3" viewBox="0 0 24 24"><path d="M20 6L9 17l-5-5" /></svg>
              </div>
              <span>Train info confirmed</span>
            </div>
            <div class="checklist-item done">
              <div class="check-icon">
                <svg fill="none" stroke="currentColor" stroke-width="3" viewBox="0 0 24 24"><path d="M20 6L9 17l-5-5" /></svg>
              </div>
              <span>Seat class selected</span>
            </div>
            <div class="checklist-item" :class="{ done: store.pendingPayment?.passengers?.length > 0 }">
              <div class="check-icon">
                <svg
                  v-if="store.pendingPayment?.passengers?.length > 0"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="3"
                  viewBox="0 0 24 24"
                ><path d="M20 6L9 17l-5-5" /></svg>
                <span v-else>3</span>
              </div>
              <span>Passengers entered</span>
            </div>
            <div class="checklist-item">
              <div class="check-icon">4</div>
              <span>Complete payment</span>
            </div>
          </div>

          <h3 class="sub-title">Quick Actions</h3>
          <div class="quick-links">
            <RouterLink class="quick-link" to="/apps/rail-travel/passengers">
              <svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /></svg>
              Manage Passengers
            </RouterLink>
            <RouterLink class="quick-link" to="/apps/rail-travel/orders">
              <svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /></svg>
              My Orders
            </RouterLink>
          </div>

          <h3 class="sub-title">Recent Notifications</h3>
          <div v-if="store.notificationDeck.length > 0" class="rail-list">
            <article v-for="item in store.notificationDeck.slice(0, 4)" :key="item.id" class="rail-card notification-card">
              <div class="notification-badge" :class="item.type || 'info'" />
              <div class="title-row">
                <strong>{{ item.title }}</strong>
                <span class="notification-time">{{ item.time }}</span>
              </div>
              <p class="detail-row">{{ item.detail }}</p>
            </article>
          </div>
          <div v-else class="rail-empty compact">
            <p>No notifications</p>
          </div>
        </article>
      </section>
    </main>
  </section>
</template>

<script setup>
  import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
  import { useRouter } from 'vue-router'
  import RailStageHeader from '@/apps/rail-travel/components/RailStageHeader.vue'
  import { useRailTravelStore } from '@/apps/rail-travel/stores/railTravel'
  import '@/apps/rail-travel/components/rail-travel-pages.css'

  const store = useRailTravelStore()
  const router = useRouter()
  const message = ref('')
  const messageType = ref('info')
  const isPaying = ref(false)
  const isCanceling = ref(false)
  let timer = null

  const isUrgent = computed(() => {
    if (!store.pendingPayment?.remainSeconds) return false
    return store.pendingPayment.remainSeconds <= 300
  })

  function cancelPay () {
    isCanceling.value = true
    const result = store.cancelPendingPayment('manual')
    message.value = result.message
    messageType.value = result.ok ? 'info' : 'error'
    setTimeout(() => {
      isCanceling.value = false
    }, 500)
  }

  function confirmPay () {
    isPaying.value = true
    const result = store.confirmPendingPayment()
    message.value = result.message
    messageType.value = result.ok ? 'success' : 'error'
    if (result.ok) router.push('/apps/rail-travel/orders')
    setTimeout(() => {
      isPaying.value = false
    }, 600)
  }

  onMounted(() => {
    store.prepareEntry()
    store.setActivePane('checkout')
    timer = window.setInterval(() => {
      store.tickPendingPayment()
    }, 1000)
  })

  onBeforeUnmount(() => {
    if (timer) {
      window.clearInterval(timer)
      timer = null
    }
  })
</script>

<style scoped>
.checkout-main {
  grid-column: span 7;
}

.checkout-side {
  grid-column: span 5;
}

/* Train Info Card */
.order-train-card {
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 14px;
  padding: 18px;
  margin-bottom: 16px;
}

.train-info {
  margin-bottom: 14px;
}

.train-no-badge {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 10px;
}

.train-no-badge strong {
  font-size: 22px;
  color: #1a2744;
  font-weight: 700;
}

.route-badge {
  font-size: 13px;
  color: #475569;
  padding: 4px 10px;
  background: #fff;
  border-radius: 6px;
  border: 1px solid #e2e8f0;
}

.travel-datetime {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 14px;
  color: #475569;
}

.travel-datetime svg {
  width: 16px;
  height: 16px;
  color: #64748b;
}

.time-separator {
  color: #cbd5e1;
}

.depart-time {
  font-weight: 600;
  color: #1a2744;
}

.train-meta {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}

.meta-item {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  color: #475569;
  padding: 6px 12px;
  background: #fff;
  border-radius: 8px;
  border: 1px solid #e2e8f0;
}

.meta-item svg {
  width: 14px;
  height: 14px;
  color: #64748b;
}

.meta-item.gate {
  background: #fef3c7;
  border-color: #fcd34d;
  color: #92400e;
}

.meta-item.gate svg {
  color: #d97706;
}

/* Countdown Card */
.countdown-card {
  display: flex;
  gap: 14px;
  border-radius: 14px;
  border: 1px solid #e2e8f0;
  padding: 16px;
  background: #f8fafc;
  margin-bottom: 16px;
}

.countdown-card.urgent {
  background: #fef3c7;
  border-color: #f59e0b;
}

.countdown-icon {
  width: 48px;
  height: 48px;
  border-radius: 12px;
  background: #1a4fc8;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.countdown-card.urgent .countdown-icon {
  background: #d97706;
}

.countdown-icon svg {
  width: 24px;
  height: 24px;
  color: #fff;
}

.countdown-content {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.countdown-label {
  font-size: 12px;
  color: #64748b;
  margin: 0;
}

.countdown-time {
  font-size: 28px;
  color: #1a2744;
  font-weight: 700;
  letter-spacing: 1px;
}

.countdown-card.urgent .countdown-time {
  color: #92400e;
}

.countdown-hint {
  font-size: 12px;
  color: #94a3b8;
  margin: 0;
}

/* Passenger Area */
.passengers-section {
  margin-bottom: 16px;
}

.passengers-section h3 {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 0 0 12px;
  font-size: 15px;
  color: #475569;
}

.passengers-section h3 svg {
  width: 16px;
  height: 16px;
  color: #64748b;
}

.passenger-list {
  list-style: none;
  padding: 0;
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.passenger-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px;
  background: #f8fafc;
  border-radius: 10px;
  border: 1px solid #e2e8f0;
}

.passenger-avatar {
  width: 38px;
  height: 38px;
  border-radius: 50%;
  background: #1a4fc8;
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 600;
  font-size: 15px;
}

.passenger-info {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.passenger-info strong {
  font-size: 14px;
  color: #1a2744;
}

.passenger-info span {
  font-size: 12px;
  color: #64748b;
}

.passenger-status {
  font-size: 11px;
  color: #d97706;
  padding: 3px 8px;
  background: #fef3c7;
  border-radius: 4px;
  border: 1px solid #fcd34d;
}

/* Amount Summary */
.total-box {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 18px;
  background: #eff6ff;
  border-radius: 12px;
  border: 1px solid #bfdbfe;
  margin-bottom: 16px;
}

.total-label {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.total-label span {
  font-size: 14px;
  color: #475569;
}

.total-hint {
  font-size: 11px;
  color: #94a3b8;
}

.total-amount {
  font-size: 28px;
  color: #dc2626;
  font-weight: 700;
}

/* Action Buttons */
.checkout-actions {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.rail-btn.pay-btn {
  background: #10b981;
  font-size: 16px;
  padding: 14px 20px;
}

.rail-btn.pay-btn svg {
  width: 20px;
  height: 20px;
  margin-right: 8px;
}

.rail-btn.pay-btn:hover {
  background: #059669;
}

.rail-btn.cancel-btn {
  background: #fff;
  border: 1px solid #e2e8f0;
  color: #64748b;
}

.rail-btn.cancel-btn:hover {
  border-color: #ef4444;
  color: #ef4444;
  background: #fef2f2;
}

.rail-btn.ghost {
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  color: #475569;
}

.rail-btn.ghost:hover {
  background: #f1f5f9;
}

.rail-btn.primary {
  background: #1a4fc8;
}

.rail-btn.primary:hover {
  background: #2563eb;
}

/* Empty State */
.empty-order {
  text-align: center;
  padding: 48px 24px;
}

.empty-icon {
  width: 72px;
  height: 72px;
  margin: 0 auto 20px;
  border-radius: 50%;
  background: #f8fafc;
  display: flex;
  align-items: center;
  justify-content: center;
}

.empty-icon svg {
  width: 36px;
  height: 36px;
  color: #94a3b8;
}

.empty-order h2 {
  margin: 0 0 8px;
  color: #475569;
}

.empty-order p {
  color: #94a3b8;
  margin: 0 0 20px;
}

/* Verification Checklist */
.checklist-header {
  margin-bottom: 16px;
}

.checklist-header h2 {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 0 0 6px;
  font-size: 16px;
}

.checklist-header h2 svg {
  width: 18px;
  height: 18px;
  color: #10b981;
}

.checklist-header p {
  margin: 0;
  font-size: 13px;
  color: #64748b;
}

.checklist {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-bottom: 20px;
  padding: 14px;
  background: #f8fafc;
  border-radius: 10px;
  border: 1px solid #e2e8f0;
}

.checklist-item {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 13px;
  color: #64748b;
}

.checklist-item.done {
  color: #10b981;
}

.check-icon {
  width: 22px;
  height: 22px;
  border-radius: 50%;
  background: #e2e8f0;
  color: #94a3b8;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 11px;
  font-weight: 600;
}

.checklist-item.done .check-icon {
  background: #10b981;
  color: #fff;
}

.check-icon svg {
  width: 12px;
  height: 12px;
}

.sub-title {
  margin: 16px 0 10px;
  font-size: 14px;
  color: #475569;
}

/* Quick Links */
.quick-links {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin-bottom: 16px;
}

.quick-link {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 14px;
  border-radius: 10px;
  border: 1px solid #e2e8f0;
  background: #fff;
  color: #475569;
  font-size: 14px;
  text-decoration: none;
  transition: border-color 0.15s, background 0.15s;
}

.quick-link svg {
  width: 16px;
  height: 16px;
  color: #64748b;
}

.quick-link:hover {
  border-color: #3b82f6;
  background: #f8fafc;
}

/* Notification Card */
.notification-card {
  position: relative;
  padding-left: 14px;
}

.notification-badge {
  position: absolute;
  left: 4px;
  top: 50%;
  transform: translateY(-50%);
  width: 4px;
  height: 50%;
  border-radius: 2px;
  background: #1a4fc8;
}

.notification-badge.warn {
  background: #f59e0b;
}

.notification-badge.success {
  background: #10b981;
}

.notification-badge.error {
  background: #ef4444;
}

.notification-time {
  font-size: 11px;
  color: #94a3b8;
}

.rail-empty.compact {
  padding: 20px 14px;
}

.rail-empty.compact p {
  margin: 0;
}

.btn-icon-spinning {
  width: 18px;
  height: 18px;
  margin-right: 6px;
  animation: rail-spin 0.8s linear infinite;
}

@keyframes rail-spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

/* Error message styling for hot-tempered users */
.rail-message.error {
  background: #fef2f2;
  color: #dc2626;
  border: 1px solid #fca5a5;
  border-left: 4px solid #ef4444;
}

@media (max-width: 1100px) {
  .checkout-main,
  .checkout-side {
    grid-column: span 12;
  }
}
</style>
