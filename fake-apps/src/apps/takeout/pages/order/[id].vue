<template>
  <div class="order-page" data-testid="takeout-order-root" :style="store.pageVars">
    <section v-if="order" class="order-shell">
      <header class="order-header">
        <div>
          <button class="back-link" data-testid="takeout-order-go-home" type="button" @click="goHome">← Back to Home</button>
          <p class="eyebrow">Fulfillment Tracking</p>
          <h1>{{ order.merchantName }}</h1>
          <p class="lead">Order {{ order.orderId }} · {{ order.addressLabel }}</p>
        </div>
        <div class="header-actions">
          <span class="status-pill" data-testid="takeout-order-status">{{ order.statusLabel }}</span>
          <button class="ghost-btn" data-testid="takeout-order-open-history" type="button" @click="openHistory">Order Progress</button>
          <button class="ghost-btn" data-testid="takeout-order-go-merchant" type="button" @click="goMerchant">Back to Menu</button>
        </div>
      </header>

      <div class="order-grid">
        <section class="timeline-column">
          <article class="info-card">
            <div class="section-head">
              <div>
                <p class="section-kicker">Order Summary</p>
                <h2>Amount & Delivery Facts</h2>
              </div>
            </div>
            <div class="summary-grid">
              <article>
                <strong>{{ order.etaText }}</strong>
                <span>Estimated Delivery</span>
              </article>
              <article>
                <strong>{{ order.riderLine }}</strong>
                <span>Current Rider</span>
              </article>
              <article>
                <strong>{{ order.totals.total.toFixed(2) }}</strong>
                <span>Final Paid</span>
              </article>
            </div>
            <div class="line-items">
              <article v-for="item in order.items" :key="item.id || item.productId + item.skuId" class="line-item">
                <div>
                  <strong>{{ item.name }}</strong>
                  <p>{{ item.spec }} · x{{ item.qty }}</p>
                </div>
                <span>¥{{ (item.price * item.qty).toFixed(2) }}</span>
              </article>
            </div>
          </article>

          <article class="timeline-card">
            <div class="section-head compact">
              <div>
                <p class="section-kicker">Fulfillment Timeline</p>
                <h3>Update delivery status by progress</h3>
              </div>
            </div>
            <div class="timeline-list">
              <article v-for="step in order.timeline" :key="step.id" class="timeline-step" :class="{ complete: step.complete, active: step.active }">
                <div class="dot" />
                <div>
                  <strong>{{ step.label }}</strong>
                  <p>{{ step.detail }}</p>
                  <small>{{ step.time }}</small>
                </div>
              </article>
            </div>
            <div class="action-row">
              <button v-if="order && order.canAdvance" class="primary-btn" data-testid="takeout-order-advance" type="button" @click="advanceOrder">Advance to Next Status</button>
              <button class="ghost-btn" data-testid="takeout-order-reorder" type="button" @click="repeatOrder">Order Again</button>
              <button class="ghost-btn" data-testid="takeout-order-check-home" type="button" @click="goHome">View Home Order Dashboard</button>
            </div>
          </article>
        </section>

        <aside class="side-column">
          <article class="info-card">
            <div class="section-head compact">
              <div>
                <p class="section-kicker">Price Breakdown</p>
                <h3>This Order Checkout</h3>
              </div>
            </div>
            <div class="price-box">
              <div><span>Subtotal</span><strong>¥{{ order.totals.subtotal.toFixed(2) }}</strong></div>
              <div><span>Package Fee</span><strong>¥{{ order.totals.packageFee.toFixed(2) }}</strong></div>
              <div><span>Delivery Fee</span><strong>¥{{ order.totals.deliveryFee.toFixed(2) }}</strong></div>
              <div><span>Discount</span><strong>-¥{{ order.totals.discount.toFixed(2) }}</strong></div>
            </div>
            <p class="small-note">{{ order.couponTitle || 'No extra coupons used' }} · {{ order.note }}</p>
            <p class="small-note">
              {{ order.deliveryMode === 'reserve' ? `Scheduled: ${order.reserveSlot}` : 'Delivery: ASAP' }}
            </p>
          </article>

          <article class="info-card">
            <div class="section-head compact">
              <div>
                <p class="section-kicker">Reminders</p>
                <h3>Reminders related to this order</h3>
              </div>
            </div>
            <article v-for="notice in relatedNotices" :key="notice.id" class="notice-card" :class="notice.tone">
              <strong>{{ notice.title }}</strong>
              <p>{{ notice.detail }}</p>
              <small>{{ notice.createdAt }}</small>
            </article>
          </article>
        </aside>
      </div>
    </section>

    <section v-else class="missing-shell">
      <div class="empty-card">
        This order does not exist. It may have been completed and cleaned up, or the current session has been refreshed.
        <div class="empty-actions">
          <button class="primary-btn" type="button" @click="goHome">Back to Home</button>
          <button class="ghost-btn" type="button" @click="goMerchant">Back to Menu</button>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup>
  import { computed, onMounted, watch } from 'vue'
  import { useRoute, useRouter } from 'vue-router'
  import { useTakeoutStore } from '@/apps/takeout/stores/takeout'

  const route = useRoute()
  const router = useRouter()
  const store = useTakeoutStore()

  const orderId = computed(() => String(route.params.id || ''))
  const order = computed(() => store.selectedOrder)
  const relatedNotices = computed(() => store.notifications.filter(item => item.orderId === orderId.value).slice(0, 4))

  onMounted(async () => {
    await store.startSession()
    store.openOrder(orderId.value)
  })

  watch(
    orderId,
    value => {
      if (value) store.openOrder(value)
    },
  )

  function goHome () {
    router.push('/apps/takeout')
    store.markHomeViewed()
  }

  function goMerchant () {
    const merchantId = order.value?.merchantId || store.selectedMerchantId || store.cartMerchantId || ''
    if (!merchantId) {
      goHome()
      return
    }
    router.push(`/apps/takeout/merchant/${merchantId}`)
  }

  function repeatOrder () {
    const target = store.repeatOrder(orderId.value)
    if (target) router.push(target)
  }

  function openHistory () {
    router.push('/apps/takeout/history')
  }

  function advanceOrder () {
    store.advanceOrder(orderId.value)
  }
</script>

<style scoped>
.order-page {
  min-height: 100vh;
  padding: 24px 24px 44px;
  background: linear-gradient(180deg, color-mix(in srgb, var(--takeout-surface) 66%, white) 0%, #fff 100%);
  color: #2d170f;
}

.order-shell,
.missing-shell {
  max-width: 1320px;
  margin: 0 auto;
}

.order-header,
.info-card,
.timeline-card,
.empty-card {
  border-radius: 26px;
  border: 1px solid rgba(112, 61, 32, 0.12);
  background: rgba(255, 252, 248, 0.94);
  box-shadow: 0 20px 48px rgba(121, 62, 37, 0.08);
}

.order-header {
  display: flex;
  justify-content: space-between;
  gap: 18px;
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

.order-header h1,
.section-head h2,
.section-head h3 {
  font-family: 'Avenir Next', 'PingFang SC', sans-serif;
}

.header-actions,
.section-head,
.price-box div,
.action-row,
.line-item {
  display: flex;
  justify-content: space-between;
  gap: 14px;
  align-items: center;
}

.status-pill,
.primary-btn,
.ghost-btn {
  border-radius: 999px;
  border: 0;
  padding: 10px 16px;
  font: inherit;
}

.status-pill {
  background: color-mix(in srgb, var(--takeout-surface) 72%, white);
}

.primary-btn {
  background: var(--takeout-accent);
  color: white;
  cursor: pointer;
}

.ghost-btn {
  background: rgba(255, 255, 255, 0.94);
  color: #4b2415;
  border: 1px solid rgba(112, 61, 32, 0.14);
  cursor: pointer;
}

.order-grid {
  display: grid;
  grid-template-columns: 1.08fr 0.92fr;
  gap: 20px;
  margin-top: 20px;
}

.timeline-column,
.side-column {
  display: grid;
  gap: 16px;
}

.info-card,
.timeline-card {
  padding: 20px;
}

.summary-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
  margin-top: 14px;
}

.summary-grid article {
  border-radius: 20px;
  padding: 16px;
  background: rgba(255, 248, 242, 0.92);
  border: 1px solid rgba(112, 61, 32, 0.08);
}

.summary-grid strong {
  display: block;
}

.line-items,
.timeline-list,
.price-box {
  display: grid;
  gap: 12px;
  margin-top: 14px;
}

.line-item,
.notice-card {
  border-radius: 18px;
  padding: 12px 14px;
  background: rgba(255, 248, 242, 0.92);
  border: 1px solid rgba(112, 61, 32, 0.08);
}

.timeline-step {
  display: grid;
  grid-template-columns: 18px 1fr;
  gap: 12px;
  align-items: start;
  padding: 14px 12px;
  border-radius: 18px;
  background: rgba(255, 248, 242, 0.82);
}

.timeline-step .dot {
  width: 14px;
  height: 14px;
  border-radius: 999px;
  margin-top: 6px;
  background: rgba(112, 61, 32, 0.18);
}

.timeline-step.complete .dot,
.timeline-step.active .dot {
  background: var(--takeout-accent);
}

.timeline-step.active {
  border: 1px solid color-mix(in srgb, var(--takeout-accent) 32%, rgba(112, 61, 32, 0.14));
}

.notice-card.success {
  background: rgba(237, 249, 242, 0.96);
}

.notice-card.warn {
  background: rgba(255, 242, 224, 0.92);
}

.small-note,
.empty-card,
.notice-card p,
.line-item p,
.timeline-step p {
  color: rgba(45, 23, 15, 0.72);
}

.empty-card {
  padding: 24px;
}

.empty-actions {
  display: flex;
  gap: 12px;
  margin-top: 14px;
}

@media (max-width: 1080px) {
  .order-grid,
  .order-header,
  .summary-grid {
    grid-template-columns: 1fr;
    flex-direction: column;
  }
}

@media (max-width: 720px) {
  .order-page {
    padding: 18px 16px 32px;
  }

  .order-header,
  .info-card,
  .timeline-card,
  .empty-card {
    border-radius: 22px;
  }
}
</style>
