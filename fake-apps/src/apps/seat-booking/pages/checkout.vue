<template>
  <div class="checkout-page" data-testid="seat-checkout-root" :style="pageVars">
    <!-- Breadcrumb navigation -->
    <nav aria-label="Page navigation" class="breadcrumb-nav">
      <button class="breadcrumb-item" type="button" @click="goHome">Select Movie</button>
      <span class="breadcrumb-sep">›</span>
      <button class="breadcrumb-item" type="button" @click="goBackToSeats">Select Seats</button>
      <span class="breadcrumb-sep">›</span>
      <span class="breadcrumb-current">Checkout</span>
    </nav>

    <!-- Elder Context: Persistent selection summary bar -->
    <div class="elder-context-bar">
      <div class="ctx-item">
        <span class="ctx-icon">&#127916;</span>
        <span class="ctx-label">Movie</span>
        <span class="ctx-value">{{ store.selectedShow?.title || 'Not selected' }}</span>
      </div>
      <div class="ctx-divider" />
      <div class="ctx-item">
        <span class="ctx-icon">&#128197;</span>
        <span class="ctx-label">Date</span>
        <span class="ctx-value">{{ currentDateLabel }}</span>
      </div>
      <div class="ctx-divider" />
      <div class="ctx-item">
        <span class="ctx-icon">&#128339;</span>
        <span class="ctx-label">Showtime</span>
        <span class="ctx-value">{{ store.selectedShowtime ? store.selectedShowtime.time + ' ' + store.selectedShowtime.format : 'Not selected' }}</span>
      </div>
      <div class="ctx-divider" />
      <div class="ctx-item">
        <span class="ctx-icon">&#128186;</span>
        <span class="ctx-label">Seats</span>
        <span class="ctx-value">{{ store.selectedSeats.length > 0 ? store.selectedSeats.map(s => s.label).join(', ') + ' (' + store.selectedSeats.length + ' seats)' : 'Not selected' }}</span>
      </div>
      <button class="ctx-back-btn" type="button" @click="goBackToSeats">Edit</button>
    </div>

    <header class="checkout-header">
      <div>
        <button class="ghost-btn" type="button" @click="goBackToSeats">Back to Seats</button>
        <p class="eyebrow">{{ store.sessionMeta.venueLabel }} · Payment Confirmation</p>
        <h1>Ticket Checkout</h1>
        <p class="lead">Confirm your tickets, payment method, and countdown to complete booking.</p>
      </div>
      <div class="header-actions">
        <button class="ghost-btn" type="button" @click="openLatestOrder">View Recent Orders</button>
      </div>
    </header>

    <section class="checkout-focus">
      <article class="focus-card">
        <div class="focus-card-head">
          <p class="eyebrow">Order Highlights</p>
          <span class="pill focus-pill">{{ focusStatus }}</span>
        </div>
        <h3>{{ focusHeadline }}</h3>
        <div class="focus-row">
          <div>
            <span class="label">Seats Locked</span>
            <strong>{{ store.selectedSeats.length }} seats</strong>
          </div>
          <div>
            <span class="label">Progress</span>
            <strong>{{ holderSummary }}</strong>
          </div>
          <div>
            <span class="label">Est. Payment</span>
            <strong>¥{{ store.totals.total }}</strong>
          </div>
        </div>
      </article>
      <article class="focus-card risk-card">
        <p class="eyebrow">Risk / Confidence Tips</p>
        <ul class="risk-list">
          <li v-for="line in riskHighlights" :key="line">{{ line }}</li>
        </ul>
      </article>
    </section>

    <div v-if="!store.selectedShowtimeId || store.selectedSeats.length === 0" class="empty-state">
      No pending orders. Please return to select showtime and seats.
    </div>

    <section v-else class="checkout-grid">
      <article class="desk-panel order-panel">
        <div class="panel-head">
          <div>
            <p class="eyebrow">Order Summary</p>
            <h2>{{ store.selectedShow?.title }}</h2>
          </div>
          <span class="pill">{{ currentDateLabel }} {{ store.selectedShowtime?.time }}</span>
        </div>
        <div class="ticket-grid">
          <div class="ticket-card">
            <label>Hall</label>
            <strong>{{ store.selectedShowtime?.hall }}</strong>
          </div>
          <div class="ticket-card">
            <label>Seats</label>
            <strong>{{ seatText }}</strong>
          </div>
          <div class="ticket-card">
            <label>Snacks</label>
            <strong>{{ snackText }}</strong>
          </div>
          <div class="ticket-card">
            <label>Bundle</label>
            <strong>{{ store.selectedBundle?.name || 'Not selected' }}</strong>
          </div>
        </div>
        <div class="timeline-card">
          <strong>Ticketing Process</strong>
          <ul>
            <li>Locked {{ store.selectedSeats.length }} seats. Seat selection synced with order summary.</li>
            <li>Current amount ¥{{ store.totals.total }}, discounts and bundles already applied.</li>
            <li>After payment, homepage order dashboard, notifications, and order details will all update.</li>
          </ul>
        </div>
      </article>

      <article class="desk-panel pay-panel">
        <div class="panel-head align-start">
          <div>
            <p class="eyebrow">Payment Methods</p>
            <h2>Confirm Payment</h2>
          </div>
          <div class="countdown-box">
            <strong>{{ store.holdRemainingSec }}</strong>
            <span>Seconds to hold</span>
          </div>
        </div>

        <div class="pay-methods">
          <button
            v-for="item in payMethods"
            :key="item.value"
            class="method-card"
            :class="{ active: payMethod === item.value }"
            type="button"
            @click="payMethod = item.value"
          >
            <strong>{{ item.label }}</strong>
            <span>{{ item.desc }}</span>
          </button>
        </div>

        <div class="action-row">
          <button class="ghost-btn small" type="button" @click="togglePriceBreakdown">
            {{ showBreakdown ? 'Collapse Breakdown' : 'Expand Breakdown' }}
          </button>
          <button class="ghost-btn small" type="button" @click="store.confirmPriceChange()">Confirm Price</button>
          <button class="ghost-btn small" type="button" @click="previewSplitPayment">Split Payment</button>
          <button class="ghost-btn small" type="button" @click="store.viewRefundPolicy()">Refund Policy</button>
        </div>

        <div v-if="showBreakdown" class="breakdown-card">
          <div><span>Seats</span><b>¥{{ store.totals.seatTotal }}</b></div>
          <div><span>Snacks</span><b>¥{{ store.totals.snackTotal }}</b></div>
          <div><span>Bundle</span><b>¥{{ store.totals.bundleFee }}</b></div>
          <div><span>Discount</span><b>-¥{{ store.totals.discount }}</b></div>
          <div class="total"><span>Total</span><strong>¥{{ store.totals.total }}</strong></div>
        </div>

        <div class="minor-stats">
          <span>Price confirmed {{ store.priceChangeConfirmCount }}x</span>
          <span>Policy viewed {{ store.policyViewedCount }}x</span>
          <span>Breakdown viewed {{ store.priceBreakdownViewed }}x</span>
        </div>
        <div v-if="splitPreview" class="minor-stats single">
          Split preview: {{ splitPreview.parts }} parts, ~¥{{ splitPreview.per }} each
        </div>

        <button
          class="pay-btn"
          data-testid="seat-submit-order"
          :disabled="!store.canSubmitPayment"
          type="button"
          @click="handleSubmit"
        >
          {{ buttonLabel }}
        </button>
        <div v-if="store.error" class="inline-error">{{ store.error }}</div>
      </article>
    </section>
  </div>
</template>

<script setup>
  import { computed, onMounted, ref } from 'vue'
  import { useRouter } from 'vue-router'
  import { useSeatBookingStore } from '@/apps/seat-booking/stores/seatBooking'

  const router = useRouter()
  const store = useSeatBookingStore()
  const payMethod = ref('wechat')
  const showBreakdown = ref(false)
  const splitPreview = ref(null)

  const pageVars = computed(() => ({ '--seat-accent': store.sessionMeta.accent || '#d2693e' }))
  const currentDateLabel = computed(() => store.sessionMeta.dateOptions.find(item => item.key === store.selectedDateKey)?.label || 'No date selected')
  const seatText = computed(() => store.selectedSeats.length > 0 ? store.selectedSeats.map(item => item.label).join(', ') : 'No seats')
  const snackText = computed(() => store.snacks.length > 0 ? store.snacks.map(item => `${item.name} x${item.qty}`).join(', ') : 'None added')
  const buttonLabel = computed(() => {
    if (store.orderSubmitting) return 'Processing...'
    if (store.order) return 'Order Confirmed'
    return 'Confirm & Book'
  })

  const focusHeadline = computed(() => {
    const show = store.selectedShow
    const time = store.selectedShowtime
    if (!show) return 'No movie selected'
    const timeLabel = time ? `${time.dateLabel} ${time.time}` : 'Showtime TBD'
    return `《${show.title}》 · ${timeLabel}`
  })

  const focusStatus = computed(() => {
    if (store.order) return 'Done'
    if (store.selectedSeats.length > 0) return 'Seats Locked'
    return 'Awaiting Seats'
  })

  const holderSummary = computed(() => {
    if (store.selectedSeats.length === 0) return 'No seats locked'
    if (store.holdRemainingSec > 0) return `${store.holdRemainingSec}s remaining`
    return 'Lock expired'
  })

  const paymentLabel = computed(() => {
    if (payMethod.value === 'wechat') return 'WeChat Pay'
    if (payMethod.value === 'alipay') return 'Alipay'
    return 'Cinema Card'
  })

  const riskHighlights = computed(() => {
    const lines = []
    if (store.selectedSeats.length > 0) {
      lines.push(`Seats: ${seatText.value}`)
    } else {
      lines.push('Please return to lock seats and bundle')
    }
    if (store.holdRemainingSec > 0) {
      lines.push(`Hold expires in ${store.holdRemainingSec}s`)
    } else {
      lines.push('Seat lock not established or expired')
    }
    lines.push(`Total due ¥${store.totals.total}`, `Payment: ${paymentLabel.value}`)
    return lines
  })

  const payMethods = [
    { value: 'wechat', label: 'WeChat Pay', desc: 'Quick ticketing' },
    { value: 'alipay', label: 'Alipay', desc: 'Regular payment' },
    { value: 'member', label: 'Cinema Card', desc: 'Auto-add benefits' },
  ]

  function goBackToSeats () {
    if (!store.selectedShowId) {
      router.push('/apps/seat-booking')
      return
    }
    router.push(`/apps/seat-booking/show/${store.selectedShowId}`)
  }

  function goHome () {
    router.push('/apps/seat-booking')
  }

  function togglePriceBreakdown () {
    showBreakdown.value = !showBreakdown.value
    if (showBreakdown.value) {
      store.viewPriceBreakdown()
    }
  }

  function previewSplitPayment () {
    const result = store.splitWalletPayment(2)
    if (!result) {
      store.lastActionText = 'Split payment failed, confirm total first'
      splitPreview.value = null
      return
    }
    splitPreview.value = result
  }

  async function handleSubmit () {
    const result = await store.submitOrder()
    if (result?.orderId) {
      router.push(`/apps/seat-booking/order/${result.orderId}`)
    }
  }

  onMounted(async () => {
    if (!store.sessionActive || store.shows.length === 0) {
      await store.startSession()
    }
    // Elder context: restore draft from localStorage on page load
    store.restoreDraft()
  })

  function openLatestOrder () {
    const target = store.recentOrders[0]?.orderId || store.orders[0]?.orderId || ''
    if (!target) return
    store.viewOrder(target)
    router.push(`/apps/seat-booking/order/${target}`)
  }
</script>

<style scoped>
.checkout-page {
  min-height: 100%;
  padding: 24px;
  color: #fff2dd;
  background:
    radial-gradient(circle at top left, color-mix(in srgb, var(--seat-accent) 18%, transparent) 0%, transparent 28%),
    linear-gradient(180deg, #170f12 0%, #110a0c 100%);
}

.checkout-header,
.desk-panel,
.empty-state {
  border: 1px solid rgba(255, 224, 181, 0.12);
  box-shadow: 0 18px 40px rgba(7, 4, 4, 0.24);
}

.checkout-header {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  padding: 22px;
  border-radius: 28px;
  background: linear-gradient(145deg, rgba(50, 23, 20, 0.98), rgba(23, 13, 16, 0.95));
}

.checkout-focus {
  margin-top: 18px;
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: 16px;
}

.focus-card {
  border-radius: 22px;
  padding: 18px;
  background: rgba(255, 247, 232, 0.05);
  border: 1px solid rgba(255, 224, 181, 0.12);
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.focus-card-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.focus-pill {
  padding: 6px 12px;
  font-size: 12px;
  border-radius: 999px;
  background: rgba(255, 221, 169, 0.18);
  color: #fff4df;
}

.focus-card h3 {
  margin: 0;
  font-size: 20px;
}

.focus-row {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(120px, 1fr));
  gap: 14px;
}

.focus-row .label {
  font-size: 11px;
  color: rgba(255, 239, 220, 0.6);
  text-transform: uppercase;
  letter-spacing: 0.18em;
}

.focus-row strong {
  margin-top: 4px;
  display: block;
  font-size: 18px;
}

.risk-card {
  background: rgba(28, 20, 18, 0.8);
}

.risk-list {
  margin: 0;
  padding-left: 16px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  color: rgba(255, 239, 220, 0.8);
}

.risk-list li {
  font-size: 13px;
}

.eyebrow,
.lead,
.ticket-card label,
.timeline-card li,
.minor-stats,
.inline-error {
  margin: 0;
}

.checkout-header h1,
.panel-head h2 {
  margin: 0;
}

.lead,
.ticket-card label,
.timeline-card li,
.minor-stats {
  color: rgba(255, 239, 220, 0.7);
}

.header-actions,
.action-row {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}

.ghost-btn,
.pay-btn,
.method-card {
  border: none;
  cursor: pointer;
}

.ghost-btn {
  padding: 10px 14px;
  border-radius: 999px;
  background: rgba(255, 247, 232, 0.08);
  color: #fff3df;
  font-weight: 600;
}

.ghost-btn.small {
  padding: 8px 12px;
}

.checkout-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.1fr) 420px;
  gap: 18px;
  margin-top: 18px;
}

.desk-panel,
.empty-state {
  border-radius: 26px;
  background: rgba(255, 247, 232, 0.05);
}

.desk-panel {
  padding: 18px;
}

.empty-state {
  margin-top: 18px;
  padding: 22px;
}

.panel-head {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  align-items: center;
  margin-bottom: 14px;
}

.panel-head.align-start {
  align-items: flex-start;
}

.pill,
.countdown-box {
  padding: 10px 12px;
  border-radius: 16px;
  background: rgba(255, 247, 232, 0.07);
}

.ticket-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.ticket-card,
.timeline-card,
.breakdown-card,
.method-card {
  padding: 14px;
  border-radius: 18px;
  background: rgba(255, 247, 232, 0.05);
}

.ticket-card strong,
.countdown-box strong,
.breakdown-card strong {
  color: #ffd8a2;
}

.timeline-card {
  margin-top: 14px;
}

.timeline-card ul {
  padding-left: 18px;
  margin: 10px 0 0;
}

.pay-methods {
  display: grid;
  gap: 10px;
}

.method-card {
  text-align: left;
  color: #fff2dd;
}

.method-card span {
  display: block;
  margin-top: 6px;
  color: rgba(255, 239, 220, 0.64);
}

.method-card.active {
  border: 1px solid rgba(255, 202, 138, 0.36);
  background: linear-gradient(135deg, rgba(255, 192, 118, 0.18), rgba(219, 112, 64, 0.14));
}

.action-row {
  margin: 16px 0 12px;
}

.breakdown-card {
  display: grid;
  gap: 10px;
}

.breakdown-card div {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.breakdown-card .total {
  padding-top: 10px;
  border-top: 1px solid rgba(255, 224, 181, 0.12);
}

.minor-stats {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
  margin-top: 12px;
}

.minor-stats.single {
  display: block;
}

.pay-btn {
  width: 100%;
  margin-top: 18px;
  padding: 16px;
  border-radius: 18px;
  font-size: 15px;
  font-weight: 700;
  color: #32160f;
  background: linear-gradient(135deg, #ffbe74, color-mix(in srgb, var(--seat-accent) 72%, #ffbe74 28%));
}

.pay-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.inline-error {
  margin-top: 12px;
  color: #ffc2c2;
}

@media (max-width: 1080px) {
  .checkout-grid,
  .ticket-grid {
    grid-template-columns: 1fr;
  }

  .checkout-header {
    flex-direction: column;
  }
}

@media (max-width: 720px) {
  .checkout-page {
    padding: 16px;
  }
}

/* Breadcrumb Navigation */
.breadcrumb-nav {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 12px;
  padding: 8px 14px;
  border-radius: 12px;
  background: rgba(255, 247, 232, 0.05);
  border: 1px solid rgba(255, 224, 181, 0.12);
  flex-wrap: wrap;
}

.breadcrumb-item {
  background: none;
  border: none;
  color: rgba(255, 239, 220, 0.7);
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  padding: 4px 10px;
  border-radius: 8px;
  transition: all 0.2s ease;
  font-family: inherit;
}

.breadcrumb-item:hover {
  background: rgba(255, 247, 232, 0.1);
  color: #ffe0b7;
}

.breadcrumb-sep {
  color: rgba(255, 224, 181, 0.35);
  font-size: 16px;
}

.breadcrumb-current {
  font-size: 13px;
  font-weight: 700;
  color: #ffd59d;
  padding: 4px 10px;
}

/* Elder Context Bar */
.elder-context-bar {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 16px;
  margin-bottom: 16px;
  border-radius: 14px;
  background: linear-gradient(135deg, rgba(210, 105, 62, 0.15) 0%, rgba(50, 30, 20, 0.85) 60%);
  border: 1px solid rgba(210, 105, 62, 0.25);
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.3);
  flex-wrap: wrap;
}

.ctx-item {
  display: flex;
  align-items: center;
  gap: 6px;
}

.ctx-icon {
  font-size: 0.9rem;
}

.ctx-label {
  font-size: 0.75rem;
  font-weight: 600;
  color: rgba(255, 239, 220, 0.6);
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.ctx-value {
  font-size: 0.88rem;
  font-weight: 700;
  color: #fff2dd;
}

.ctx-divider {
  width: 1px;
  height: 20px;
  background: rgba(255, 224, 181, 0.2);
}

.ctx-back-btn {
  margin-left: auto;
  padding: 6px 14px;
  border-radius: 8px;
  font-size: 0.82rem;
  font-weight: 700;
  color: #fff2dd;
  background: rgba(210, 105, 62, 0.25);
  border: 1px solid rgba(210, 105, 62, 0.35);
  cursor: pointer;
  transition: all 0.2s ease;
}

.ctx-back-btn:hover {
  background: rgba(210, 105, 62, 0.4);
}
</style>
