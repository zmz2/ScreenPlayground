<template>
  <div class="booking-page" data-testid="seat-show-root" :style="pageVars">
    <!-- Breadcrumb navigation -->
    <nav aria-label="Page navigation" class="breadcrumb-nav">
      <button class="breadcrumb-item" type="button" @click="router.push('/apps/seat-booking')">Select Movie</button>
      <span class="breadcrumb-sep">›</span>
      <span class="breadcrumb-current">{{ show?.title || 'Movie Details' }}</span>
      <span class="breadcrumb-sep">›</span>
      <span class="breadcrumb-current">Select Seats</span>
    </nav>

    <!-- Senior Status Indicator Bar -->
    <div class="status-indicator-bar">
      <div class="status-item">
        <span class="status-label">Current Movie</span>
        <strong class="status-value">{{ show?.title || 'Not selected' }}</strong>
      </div>
      <div class="status-divider" />
      <div class="status-item">
        <span class="status-label">Date</span>
        <strong class="status-value highlight-date">{{ currentDateLabel }}</strong>
      </div>
      <div class="status-divider" />
      <div class="status-item">
        <span class="status-label">Showtime</span>
        <strong class="status-value" :class="{ dim: !selectedShowtime }">{{ selectedShowtime ? selectedShowtime.time + ' ' + selectedShowtime.format : 'No showtime' }}</strong>
      </div>
      <div class="status-divider" />
      <div class="status-item">
        <span class="status-label">Selected Seats</span>
        <strong class="status-value" :class="{ dim: store.selectedSeats.length === 0 }">{{ store.selectedSeats.length > 0 ? store.selectedSeats.map(s => s.label).join(', ') + ' (' + store.selectedSeats.length + ' seats)' : 'No seats' }}</strong>
      </div>
    </div>

    <section class="show-context">
      <div class="context-meta">
        <button class="back-btn" type="button" @click="router.push('/apps/seat-booking')">Back to Movie List</button>
        <p class="eyebrow">{{ store.sessionMeta.venueLabel }} · {{ currentDateLabel }}</p>
        <h1>{{ show?.title || 'Loading...' }}</h1>
        <p class="summary-line">{{ show?.genre }} · {{ show?.duration }} min · {{ show?.moodTag }}</p>
        <p class="context-copy">{{ show?.synopsis }}</p>
      </div>
      <div class="context-actions">
        <button class="ghost-btn" type="button" @click="openLatestOrder">Recent Orders</button>
        <button class="ghost-btn" type="button" @click="store.viewPriceAlert()">Price Alert</button>
      </div>
    </section>

    <section class="date-strip">
      <button
        v-for="item in store.sessionMeta.dateOptions"
        :key="item.key"
        class="date-pill"
        :class="{ active: item.key === store.selectedDateKey }"
        type="button"
        @click="changeDate(item.key)"
      >
        {{ item.label }}
      </button>
    </section>

    <!-- Integration Guide Area -->
    <section class="guidance-strip">
      <div class="guidance-step">
        <span class="step-num">1</span>
        <span class="step-text">Date</span>
      </div>
      <div class="guidance-arrow">→</div>
      <div class="guidance-step">
        <span class="step-num">2</span>
        <span class="step-text">Showtime</span>
      </div>
      <div class="guidance-arrow">→</div>
      <div class="guidance-step">
        <span class="step-num">3</span>
        <span class="step-text">Seats</span>
      </div>
      <div class="guidance-arrow">→</div>
      <div class="guidance-step">
        <span class="step-num">4</span>
        <span class="step-text">Checkout</span>
      </div>
      <div class="guidance-divider" />
      <div class="seat-legend-inline">
        <span class="legend-dot available" />Available
        <span class="legend-dot premium" />Premium
        <span class="legend-dot selected" />Selected
        <span class="legend-dot sold" />Sold
      </div>
    </section>

    <section class="workbench-grid">
      <div class="center-column">
        <article class="panel showtime-panel">
          <div class="panel-head">
            <div>
              <p class="eyebrow">Showtime Selection</p>
              <h2>Select Showtime & Lock</h2>
            </div>
            <div class="seat-actions">
              <select v-model="seatPreference" class="pref-select" @change="store.setSeatPreference(seatPreference)">
                <option value="Center">Prefer Center</option>
                <option value="Rear">Prefer Rear</option>
                <option value="Aisle">Prefer Aisle</option>
              </select>
              <button
                class="ghost-btn small"
                data-testid="seat-recommend-button"
                :disabled="!store.selectedShowtimeId"
                type="button"
                @click="store.recommendSeats(2)"
              >Recommend Seats</button>
              <button class="ghost-btn small" :disabled="!store.selectedShowtimeId" type="button" @click="store.joinHoldWaitlist()">Waitlist</button>
            </div>
          </div>
          <ShowtimeChips :selected-id="store.selectedShowtimeId" :showtimes="dayShowtimes" @select="store.selectShowtime" />
          <div v-if="selectedShowtime" class="showtime-hint">
            <span>{{ selectedShowtime.hall }}</span>
            <span>{{ selectedShowtime.badge }}</span>
            <span>{{ selectedShowtime.moodNote }}</span>
            <span>{{ selectedShowtime.sellStatus }}</span>
          </div>
        </article>

        <article class="panel seat-panel">
          <div class="panel-head align-start">
            <div>
              <p class="eyebrow">Seat Area</p>
              <h2>Screen & Seats</h2>
            </div>
            <div v-if="store.selectedShowtimeId" class="hold-card">
              <strong>{{ store.holdRemainingSec || 0 }}s</strong>
              <span>{{ store.holdWarningShown ? 'Confirm Now' : 'Hold Timer' }}</span>
            </div>
          </div>
          <SeatLegend />
          <div class="seat-summary" data-testid="seat-seat-summary">
            <article>
              <strong>{{ selectedSeatText }}</strong>
              <span>Selected Seats</span>
            </article>
            <article>
              <strong>{{ store.selectedSeats.length }}</strong>
              <span>Seat Count</span>
            </article>
            <article>
              <strong>{{ selectedZoneText }}</strong>
              <span>Zone Preference</span>
            </article>
          </div>
          <div v-if="!store.selectedShowtimeId" class="inline-empty">Select a showtime above and the seat map will appear.</div>
          <SeatMap
            v-else
            :cols="store.seatMap.cols"
            :rows="store.seatMap.rows"
            :seats="store.seatMap.seats"
            :selected-ids="selectedIds"
            @toggle="store.toggleSeat"
          />
        </article>
      </div>

      <aside class="right-column">
        <OrderSummary
          :bundle="store.selectedBundle"
          :coupon="store.coupon"
          :coupon-valid="store.couponValid"
          :hold-remaining-sec="store.holdRemainingSec"
          :seats="store.selectedSeats"
          :show="show"
          :showtime="store.selectedShowtime"
          :snacks="store.snacks"
          :totals="store.totals"
          @apply-coupon="store.applyCoupon"
          @checkout="goCheckout"
        />

        <button class="ghost-btn optional-toggle" type="button" @click="showSnacks = !showSnacks">
          {{ showSnacks ? 'Hide Snacks' : 'View Snacks & Bundles' }}
        </button>

        <article v-if="showSnacks" class="panel snack-panel">
          <div class="panel-head compact">
            <div>
              <p class="eyebrow">Optional Add-ons</p>
              <h3>Snacks & Drinks</h3>
            </div>
            <button class="ghost-btn small" type="button" @click="store.compareBundles()">Compare Bundles</button>
          </div>
          <SnackPicker :options="store.snackOptions" :selected="store.snacks" @add="store.addSnack" @remove="store.removeSnack" />
          <div class="bundle-list">
            <button
              v-for="bundle in store.bundleOptions"
              :key="bundle.id"
              class="bundle-card"
              :class="{ active: store.selectedBundleId === bundle.id }"
              type="button"
              @click="store.selectBundle(bundle.id)"
            >
              <div>
                <strong>{{ bundle.name }}</strong>
                <p>{{ bundle.desc }}</p>
              </div>
              <span>{{ bundle.badge }} · +¥{{ bundle.fee }}</span>
            </button>
          </div>
        </article>
      </aside>
    </section>
  </div>
</template>

<script setup>
  import { computed, onMounted, ref, watch } from 'vue'
  import { useRoute, useRouter } from 'vue-router'
  import OrderSummary from '@/apps/seat-booking/components/OrderSummary.vue'
  import SeatLegend from '@/apps/seat-booking/components/SeatLegend.vue'
  import SeatMap from '@/apps/seat-booking/components/SeatMap.vue'
  import ShowtimeChips from '@/apps/seat-booking/components/ShowtimeChips.vue'
  import SnackPicker from '@/apps/seat-booking/components/SnackPicker.vue'
  import { useSeatBookingStore } from '@/apps/seat-booking/stores/seatBooking'

  const route = useRoute()
  const router = useRouter()
  const store = useSeatBookingStore()
  const seatPreference = ref(store.seatPreference)
  const showSnacks = ref(false)

  const showId = computed(() => String(route.params.id || ''))
  const show = computed(() => store.selectedShow)
  const dayShowtimes = computed(() => store.showtimesForDate)
  const selectedShowtime = computed(() => store.selectedShowtime)
  const selectedIds = computed(() => store.selectedSeats.map(item => item.id))
  const currentDateLabel = computed(() => store.sessionMeta.dateOptions.find(item => item.key === store.selectedDateKey)?.label || 'No date selected')
  const selectedSeatText = computed(() => store.selectedSeats.length > 0 ? store.selectedSeats.map(item => item.label).join(', ') : 'None selected')
  const selectedZoneText = computed(() => store.selectedSeats.length > 0 ? [...new Set(store.selectedSeats.map(item => item.zone))].join(' / ') : store.seatPreference)
  const pageVars = computed(() => ({ '--seat-accent': store.sessionMeta.accent || '#d2693e' }))

  async function ensureShowPage () {
    if (!store.sessionActive || store.shows.length === 0) {
      await store.startSession()
    }
    if (showId.value) {
      const show = await store.selectShow(showId.value)
      if (!show) {
        store.lastActionText = 'Movie not found'
      }
    }
    if (store.snackOptions.length === 0 || store.bundleOptions.length === 0) {
      await store.refreshSessionCollections()
    }
    if (!store.selectedShowtimeId && dayShowtimes.value.length > 0) {
      const st = await store.selectShowtime(dayShowtimes.value[0].id)
      if (!st) {
        store.lastActionText = 'Failed to load showtime'
      }
    }
    seatPreference.value = store.seatPreference
    if (store.selectedSeats.length === 0) {
      showSnacks.value = false
    }
  }

  async function changeDate (dateKey) {
    store.setDate(dateKey)
    if (dayShowtimes.value.length > 0) {
      const st = await store.selectShowtime(dayShowtimes.value[0].id)
      if (!st) {
        store.lastActionText = 'Failed to load showtime'
      }
    }
  }

  function goCheckout () {
    store.goCheckout()
    router.push('/apps/seat-booking/checkout')
  }

  onMounted(async () => {
    await ensureShowPage()
  })

  watch(showId, async () => {
    await ensureShowPage()
  })

  function openLatestOrder () {
    const target = store.recentOrders[0]?.orderId || store.orders[0]?.orderId || ''
    if (!target) return
    store.viewOrder(target)
    router.push(`/apps/seat-booking/order/${target}`)
  }
</script>

<style scoped>
.booking-page {
  min-height: 100%;
  padding: 28px;
  color: #fff2dd;
  background:
    radial-gradient(circle at top right, color-mix(in srgb, var(--seat-accent) 20%, transparent) 0%, transparent 28%),
    linear-gradient(180deg, #170f12 0%, #110a0c 100%);
}

.panel,
.date-strip {
  border: 1px solid rgba(255, 224, 181, 0.12);
  box-shadow: 0 18px 40px rgba(7, 4, 4, 0.24);
}

.show-context {
  border-radius: 30px;
  padding: 28px;
  border: 1px solid rgba(255, 225, 178, 0.14);
  background: linear-gradient(145deg, rgba(50, 23, 20, 0.98), rgba(23, 13, 16, 0.95));
  margin-bottom: 20px;
  display: flex;
  justify-content: space-between;
  gap: 24px;
  flex-wrap: wrap;
  align-items: flex-start;
}

.context-meta {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.context-meta .back-btn {
  background: none;
  border: none;
  color: rgba(255, 239, 220, 0.7);
  font-size: 15px;
  cursor: pointer;
  padding: 6px 12px;
  border-radius: 8px;
  align-self: flex-start;
  transition: all 0.2s ease;
}

.context-meta .back-btn:hover {
  background: rgba(255, 247, 232, 0.08);
  color: #ffe0b7;
}

.context-meta .eyebrow {
  margin: 0;
  font-size: 15px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: rgba(255, 233, 218, 0.7);
}

.context-meta h1 {
  margin: 0;
  font-size: 32px;
  color: #ffd59a;
}

.context-meta .summary-line {
  margin: 0;
  font-size: 17px;
  color: rgba(255, 239, 220, 0.75);
}

.context-copy {
  margin: 0;
  color: rgba(255, 233, 218, 0.8);
  max-width: 60ch;
  line-height: 1.7;
  font-size: 16px;
}

.context-actions {
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
  align-items: center;
}

.date-strip {
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
  margin-top: 18px;
  padding: 16px 20px;
  border-radius: 22px;
}

.date-pill {
  padding: 12px 18px;
  border-radius: 14px;
  border: 2px solid rgba(255, 224, 181, 0.2);
  background: rgba(255, 247, 232, 0.06);
  color: #ffe7c8;
  font-size: 16px;
  font-weight: 600;
  cursor: pointer;
  min-height: 48px;
  transition: all 0.2s ease;
}

.date-pill:hover {
  background: rgba(255, 247, 232, 0.1);
  border-color: rgba(255, 224, 181, 0.35);
}

.date-pill.active {
  background: linear-gradient(135deg, rgba(255, 192, 118, 0.35), rgba(219, 112, 64, 0.28));
  border-color: rgba(255, 208, 132, 0.6);
  box-shadow: 0 0 0 3px rgba(255, 195, 120, 0.3);
}

/* Integration Guide Area */
.guidance-strip {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-top: 18px;
  padding: 16px 20px;
  border-radius: 18px;
  background: rgba(255, 247, 232, 0.06);
  border: 1px solid rgba(255, 224, 181, 0.12);
  flex-wrap: wrap;
}

.guidance-step {
  display: flex;
  align-items: center;
  gap: 8px;
}

.step-num {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  background: linear-gradient(135deg, #ffb860, #d96e30);
  color: #2a1008;
  font-weight: 700;
  font-size: 14px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.step-text {
  font-size: 16px;
  font-weight: 600;
  color: #ffe0b7;
}

.guidance-arrow {
  font-size: 18px;
  color: rgba(255, 224, 181, 0.4);
}

.guidance-divider {
  width: 1px;
  height: 28px;
  background: rgba(255, 224, 181, 0.2);
  margin: 0 8px;
}

.seat-legend-inline {
  display: flex;
  align-items: center;
  gap: 14px;
}

.legend-dot {
  width: 16px;
  height: 16px;
  border-radius: 4px;
  display: inline-block;
}

.legend-dot.available { background: #5878a7; }
.legend-dot.premium { background: linear-gradient(135deg, #d4a855, #a07830); }
.legend-dot.selected { background: linear-gradient(135deg, #ffb84d, #e86a20); }
.legend-dot.sold { background: #473a40; }

.workbench-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.25fr) 380px;
  gap: 20px;
  margin-top: 20px;
}

.optional-toggle {
  width: 100%;
  min-height: 48px;
}

.center-column,
.right-column {
  display: grid;
  gap: 20px;
  align-content: start;
  min-width: 0;
}

.panel {
  padding: 20px;
  border-radius: 26px;
  min-width: 0;
}

.panel-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  margin-bottom: 16px;
}

.panel-head .eyebrow {
  margin: 0;
  font-size: 13px;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: rgba(255, 233, 218, 0.7);
}

.panel-head h2 {
  margin: 6px 0 0;
  font-size: 22px;
  color: #ffd59a;
}

.panel-head.align-start {
  align-items: flex-start;
}

.panel-head.compact {
  align-items: center;
}

.seat-actions {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}

.pref-select {
  padding: 10px 14px;
  border-radius: 12px;
  border: 1px solid rgba(255, 224, 181, 0.2);
  background: rgba(255, 247, 232, 0.08);
  color: #ffe7c8;
  font-size: 15px;
  min-height: 44px;
}

.ghost-btn.small {
  padding: 10px 14px;
  font-size: 14px;
  min-height: 44px;
}

.showtime-hint {
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
  margin-top: 14px;
}

.showtime-hint span {
  padding: 10px 14px;
  border-radius: 14px;
  background: rgba(255, 247, 232, 0.07);
  font-size: 15px;
  color: rgba(255, 239, 220, 0.8);
}

.seat-summary {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
  margin: 16px 0 20px;
}

.seat-summary article {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 14px;
  border-radius: 16px;
  background: rgba(255, 247, 232, 0.07);
}

.seat-summary strong {
  font-size: 18px;
  color: #ffd9a6;
}

.seat-summary span {
  font-size: 14px;
  color: rgba(255, 239, 220, 0.65);
}

.hold-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 10px 16px;
  border-radius: 14px;
  background: rgba(255, 100, 80, 0.15);
  border: 1px solid rgba(255, 100, 80, 0.3);
}

.hold-card strong {
  font-size: 24px;
  color: #ff9a7a;
}

.hold-card span {
  font-size: 13px;
  color: rgba(255, 200, 180, 0.8);
}

.bundle-list {
  display: grid;
  gap: 14px;
  margin-top: 16px;
}

.bundle-card {
  display: flex;
  justify-content: space-between;
  gap: 14px;
  text-align: left;
  padding: 16px;
  border-radius: 16px;
  border: 1px solid rgba(255, 224, 181, 0.12);
  background: rgba(255, 247, 232, 0.05);
  min-height: 60px;
}

.bundle-card strong {
  color: #fff3df;
  font-size: 17px;
}

.bundle-card p {
  margin: 6px 0 0;
  font-size: 14px;
  color: rgba(255, 239, 220, 0.65);
}

.bundle-card span {
  color: #ffd59d;
  white-space: nowrap;
  font-size: 15px;
  font-weight: 600;
}

.bundle-card.active {
  background: linear-gradient(135deg, rgba(255, 192, 118, 0.2), rgba(219, 112, 64, 0.16));
  border-color: rgba(255, 200, 140, 0.35);
}

.inline-empty {
  padding: 20px;
  border-radius: 16px;
  background: rgba(255, 247, 232, 0.05);
  font-size: 16px;
  color: rgba(255, 239, 220, 0.7);
}

@media (max-width: 1080px) {
  .show-context,
  .workbench-grid,
  .seat-summary {
    grid-template-columns: 1fr;
  }

  .guidance-strip {
    justify-content: center;
  }

  .guidance-divider {
    display: none;
  }
}

@media (max-width: 720px) {
  .booking-page {
    padding: 16px;
  }
}

/* Senior Status Indicator Bar */

/* Breadcrumb Navigation */
.breadcrumb-nav {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 16px;
  padding: 10px 16px;
  border-radius: 14px;
  background: rgba(255, 247, 232, 0.05);
  border: 1px solid rgba(255, 224, 181, 0.12);
  flex-wrap: wrap;
}

.breadcrumb-item {
  background: none;
  border: none;
  color: rgba(255, 239, 220, 0.7);
  font-size: 15px;
  font-weight: 600;
  cursor: pointer;
  padding: 6px 12px;
  border-radius: 8px;
  transition: all 0.2s ease;
  font-family: inherit;
  min-height: 40px;
}

.breadcrumb-item:hover {
  background: rgba(255, 247, 232, 0.1);
  color: #ffe0b7;
}

.breadcrumb-sep {
  color: rgba(255, 224, 181, 0.35);
  font-size: 18px;
}

.breadcrumb-current {
  font-size: 15px;
  font-weight: 700;
  color: #ffd59d;
  padding: 6px 12px;
}

.status-indicator-bar {
  display: flex;
  align-items: center;
  gap: 0;
  padding: 16px 24px;
  border-radius: 22px;
  background: linear-gradient(135deg, rgba(50, 23, 20, 0.96), rgba(23, 13, 16, 0.94));
  border: 1px solid rgba(255, 221, 164, 0.2);
  margin-bottom: 20px;
  flex-wrap: wrap;
}

.status-item {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 0 20px;
  flex: 1;
  min-width: 130px;
}

.status-item:first-child {
  padding-left: 0;
}

.status-label {
  font-size: 12px;
  text-transform: uppercase;
  letter-spacing: 0.12em;
  color: rgba(255, 239, 220, 0.65);
}

.status-value {
  font-size: 17px;
  color: #ffd8a2;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.status-value.dim {
  color: rgba(255, 239, 220, 0.4);
}

.status-value.highlight-date {
  color: #ffe0b7;
}

.status-divider {
  width: 1px;
  height: 40px;
  background: rgba(255, 221, 164, 0.18);
  flex-shrink: 0;
}

/* Button Styles */
.ghost-btn {
  border-radius: 14px;
  border: 1px solid rgba(255, 224, 181, 0.25);
  background: rgba(255, 247, 232, 0.07);
  color: #ffe7c8;
  padding: 12px 18px;
  font-size: 16px;
  font-weight: 600;
  cursor: pointer;
  min-height: 48px;
  transition: all 0.2s ease;
}

.ghost-btn:hover {
  background: rgba(255, 247, 232, 0.12);
  border-color: rgba(255, 224, 181, 0.4);
}
</style>
