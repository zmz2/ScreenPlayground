<template>
  <div class="seat-home" data-testid="seat-home-root" :style="pageVars">
    <header class="home-head">
      <div>
        <p class="eyebrow" data-testid="seat-session-tag">{{ currentDateLabel }}</p>
        <h1>What do you want to watch today</h1>
        <p class="lead">{{ store.sessionMeta.venueLabel }} · {{ store.filteredShows.length }} films · {{ showtimeCount }} showtimes available</p>
      </div>
      <div class="head-actions">
        <button class="primary-btn" :disabled="historyLoading" type="button" @click="handleOpenHistory">
          <span v-if="historyLoading" class="btn-spinner" />
          {{ historyLoading ? 'Redirecting...' : 'My Tickets' }}
        </button>
      </div>
    </header>

    <!-- Senior Seat Selection Status Bar - Always Visible, Large Font High Contrast -->
    <div class="elder-seat-status-bar" :class="statusBarClass">
      <div v-if="store.selectedShowId" class="seat-status-inner">
        <div class="seat-status-main">
          <span class="seat-status-label">Current Selection</span>
          <span class="seat-status-movie">{{ store.selectedShow?.title || 'No movie selected' }}</span>
        </div>
        <div class="seat-status-details">
          <div class="seat-status-item">
            <span class="seat-status-icon">&#128197;</span>
            <span class="seat-status-text">{{ currentDateLabel }}</span>
          </div>
          <div class="seat-status-item" :class="{ dim: !store.selectedShowtime }">
            <span class="seat-status-icon">&#128339;</span>
            <span class="seat-status-text">{{ store.selectedShowtime ? store.selectedShowtime.time + ' ' + store.selectedShowtime.format : 'No showtime' }}</span>
          </div>
          <div class="seat-status-item" :class="{ dim: store.selectedSeats.length === 0 }">
            <span class="seat-status-icon">&#128186;</span>
            <span class="seat-status-text">{{ store.selectedSeats.length > 0 ? store.selectedSeats.map(s => s.label).join(', ') + ' (' + store.selectedSeats.length + ' seats)' : 'No seats' }}</span>
          </div>
        </div>
        <button class="seat-continue-btn" :disabled="draftLoading" type="button" @click="openDraftShow">
          <span v-if="draftLoading" class="btn-spinner" />
          {{ draftLoading ? 'Loading...' : (store.selectedShowtime && store.selectedSeats.length > 0 ? 'Checkout' : 'Continue') }}
        </button>
      </div>
      <div v-else class="seat-status-empty">
        <span class="seat-status-icon-large">&#127916;</span>
        <span class="seat-status-prompt">Please select a movie to start</span>
      </div>
    </div>

    <!-- New User Guide Strip - Fixed Top Area -->
    <div v-if="!guideDismissed" class="guide-strip">
      <div class="guide-strip-inner">
        <span class="guide-strip-icon">🎬</span>
        <div class="guide-strip-content">
          <strong>Movie → Showtime → Seats → Pickup</strong>
          <small>Four steps to complete booking. Current: {{ currentGuideStep }}</small>
        </div>
        <button class="guide-strip-btn" type="button" @click="dismissGuide">Collapse</button>
      </div>
    </div>

    <section class="date-section">
      <h2 class="section-title">Select Viewing Date</h2>
      <div class="date-row">
        <button
          v-for="item in store.sessionMeta.dateOptions"
          :key="item.key"
          class="date-pill"
          :class="{ active: store.selectedDateKey === item.key }"
          :data-testid="`seat-date-${item.key}`"
          type="button"
          @click="store.setDate(item.key)"
        >
          {{ item.label }}
        </button>
      </div>
    </section>

    <section class="filter-panel">
      <div class="filter-row">
        <div class="filter-box">
          <label>Genre</label>
          <select v-model="filters.genre" @change="applyFilters">
            <option value="all">All Genres</option>
            <option v-for="genre in genreOptions" :key="genre" :value="genre">{{ genre }}</option>
          </select>
        </div>
        <div class="filter-box">
          <label>Format</label>
          <select v-model="filters.format" @change="applyFilters">
            <option value="all">All Formats</option>
            <option v-for="format in formatOptions" :key="format" :value="format">{{ format }}</option>
          </select>
        </div>
        <div class="filter-box wide">
          <label>Search</label>
          <input v-model="filters.keyword" placeholder="Search by title or mood" type="text" @input="applyFilters">
        </div>
      </div>
    </section>

    <section class="show-section">
      <div class="section-head">
        <div>
          <p class="section-kicker">Select Movie</p>
          <h2>Find the One You Want</h2>
        </div>
        <span class="muted">{{ store.filteredShows.length }} films · {{ showtimeCount }} showtimes</span>
      </div>
      <div v-if="store.error" class="inline-alert error">{{ store.error }}</div>
      <div v-else-if="store.loading" class="inline-alert">Refreshing movie list...</div>
      <div v-else-if="store.filteredShows.length === 0" class="empty-card">No purchasable films in current filter. Adjust and try again.</div>
      <div v-else class="show-grid" data-testid="seat-show-grid">
        <ShowCard
          v-for="show in store.filteredShows"
          :key="show.id"
          :selected-date-key="store.selectedDateKey"
          :show="show"
          @preview="openShow"
          @select="openShow"
        />
      </div>
    </section>

    <!-- Task Actions Panel (fixed, collapsible) -->
    <div v-if="debugTaskActions" class="sb-task-panel">
      <button type="button" class="sb-task-toggle" data-testid="sb-task-toggle" @click="taskPanelOpen = !taskPanelOpen">
        {{ taskPanelOpen ? 'Hide' : 'Show' }} Task Actions
      </button>
      <div v-if="taskPanelOpen" class="sb-task-groups">
        <div class="sb-task-group">
          <p class="sb-task-group-label">Show & Navigation</p>
          <div class="sb-task-btns">
            <button type="button" class="sb-task-btn" data-testid="sb-act-select-first-show" @click="store.selectFirstShow()">Select First Show</button>
            <button type="button" class="sb-task-btn" data-testid="sb-act-view-show-details" @click="store.bootstrapIndex()">View Show Details</button>
            <button type="button" class="sb-task-btn" data-testid="sb-act-navigate-to-history" @click="store.navigateToHistory()">Navigate History</button>
            <button type="button" class="sb-task-btn" data-testid="sb-act-identify-dominant-genre" @click="store.identifyDominantGenre()">Identify Dominant Genre</button>
            <button type="button" class="sb-task-btn" data-testid="sb-act-set-genre-filter" @click="store.setGenreFilterFirst()">Set Genre Filter</button>
            <button type="button" class="sb-task-btn" data-testid="sb-act-select-first-date" @click="store.selectFirstDate()">Select First Date</button>
            <button type="button" class="sb-task-btn" data-testid="sb-act-read-order-data" @click="store.readOrderData()">Read Order Data</button>
            <button type="button" class="sb-task-btn" data-testid="sb-act-view-first-order" @click="store.viewFirstOrder()">View First Order</button>
          </div>
        </div>

        <div class="sb-task-group">
          <p class="sb-task-group-label">Showtime & Seat Map</p>
          <div class="sb-task-btns">
            <button type="button" class="sb-task-btn" data-testid="sb-act-select-first-showtime" @click="store.selectFirstShowtime()">Select First Showtime</button>
            <button type="button" class="sb-task-btn" data-testid="sb-act-select-cheapest-showtime" @click="store.selectCheapestShowtimeAllDates()">Select Cheapest Showtime</button>
            <button type="button" class="sb-task-btn" data-testid="sb-act-load-seat-map" @click="store.markLoadSeatMap()">Load Seat Map</button>
            <button type="button" class="sb-task-btn" data-testid="sb-act-identify-dominant-zone" @click="store.identifyDominantZone()">Identify Dominant Zone</button>
            <button type="button" class="sb-task-btn" data-testid="sb-act-set-seat-preference-center" @click="store.setSeatPreferenceCenter()">Set Pref Center</button>
            <button type="button" class="sb-task-btn" data-testid="sb-act-set-seat-preference-rear" @click="store.setSeatPreferenceRear()">Set Pref Rear</button>
            <button type="button" class="sb-task-btn" data-testid="sb-act-select-zone-seats" @click="store.selectZoneSeats()">Select Zone Seats</button>
            <button type="button" class="sb-task-btn" data-testid="sb-act-view-price-calendar" @click="store.viewPriceCalendar()">View Price Calendar</button>
            <button type="button" class="sb-task-btn" data-testid="sb-act-identify-cheapest-showtime" @click="store.identifyCheapestShowtime()">Identify Cheapest Showtime</button>
            <button type="button" class="sb-task-btn" data-testid="sb-act-select-cheapest-showtime-and-date" @click="store.selectCheapestShowtimeAndDate()">Select Cheapest+Date</button>
            <button type="button" class="sb-task-btn" data-testid="sb-act-select-seat-and-report-price" @click="store.selectSeatAndReportPrice()">Select Seat Report Price</button>
          </div>
        </div>

        <div class="sb-task-group">
          <p class="sb-task-group-label">Seat Selection</p>
          <div class="sb-task-btns">
            <button type="button" class="sb-task-btn" data-testid="sb-act-toggle-first-seat" @click="store.toggleFirstAvailableSeat()">Toggle First Seat</button>
            <button type="button" class="sb-task-btn" data-testid="sb-act-recommend-seats-2" @click="store.recommendSeats2()">Recommend 2 Seats</button>
            <button type="button" class="sb-task-btn" data-testid="sb-act-recommend-seats-3" @click="store.recommendSeats3()">Recommend 3 Seats</button>
            <button type="button" class="sb-task-btn" data-testid="sb-act-recommend-consecutive-seats" @click="store.recommendConsecutiveSeats()">Recommend Consecutive</button>
            <button type="button" class="sb-task-btn" data-testid="sb-act-recommend-rear-seats" @click="store.recommendRearSeats()">Recommend Rear Seats</button>
          </div>
        </div>

        <div class="sb-task-group">
          <p class="sb-task-group-label">Snacks & Bundles</p>
          <div class="sb-task-btns">
            <button type="button" class="sb-task-btn" data-testid="sb-act-add-first-snack" @click="store.addFirstSnack()">Add First Snack</button>
            <button type="button" class="sb-task-btn" data-testid="sb-act-add-second-snack" @click="store.addSecondSnack()">Add Second Snack</button>
            <button type="button" class="sb-task-btn" data-testid="sb-act-compare-bundles" @click="store.compareBundles()">Compare Bundles</button>
            <button type="button" class="sb-task-btn" data-testid="sb-act-select-best-bundle" @click="store.selectBestBundle()">Select Best Bundle</button>
            <button type="button" class="sb-task-btn" data-testid="sb-act-select-first-bundle" @click="store.selectFirstBundle()">Select First Bundle</button>
          </div>
        </div>

        <div class="sb-task-group">
          <p class="sb-task-group-label">Coupon & Pricing</p>
          <div class="sb-task-btns">
            <button type="button" class="sb-task-btn" data-testid="sb-act-apply-coupon-movie10" @click="store.applyCouponMovie10()">Apply MOVIE10</button>
            <button type="button" class="sb-task-btn" data-testid="sb-act-apply-coupon-vip20" @click="store.applyCouponVip20()">Apply VIP20</button>
            <button type="button" class="sb-task-btn" data-testid="sb-act-view-price-breakdown" @click="store.viewPriceBreakdown()">View Price Breakdown</button>
            <button type="button" class="sb-task-btn" data-testid="sb-act-view-price-alert" @click="store.viewPriceAlert()">View Price Alert</button>
          </div>
        </div>

        <div class="sb-task-group">
          <p class="sb-task-group-label">Checkout & Order</p>
          <div class="sb-task-btns">
            <button type="button" class="sb-task-btn" data-testid="sb-act-go-checkout" @click="store.goCheckout()">Go Checkout</button>
            <button type="button" class="sb-task-btn" data-testid="sb-act-confirm-order" @click="store.submitOrder()">Confirm Order</button>
            <button type="button" class="sb-task-btn" data-testid="sb-act-copy-order-id" @click="store.copyOrderId()">Copy Order ID</button>
            <button type="button" class="sb-task-btn" data-testid="sb-act-generate-transfer-code" @click="store.generateTransferCode()">Generate Transfer Code</button>
            <button type="button" class="sb-task-btn" data-testid="sb-act-rebook-order" @click="store.rebookOrder()">Rebook Order</button>
            <button type="button" class="sb-task-btn" data-testid="sb-act-initiate-rebook" @click="store.initiateRebook()">Initiate Rebook</button>
          </div>
        </div>

        <div class="sb-task-group">
          <p class="sb-task-group-label">Payment & Waitlist</p>
          <div class="sb-task-btns">
            <button type="button" class="sb-task-btn" data-testid="sb-act-split-wallet-payment-2" @click="store.splitWalletPayment2()">Split Wallet 2</button>
            <button type="button" class="sb-task-btn" data-testid="sb-act-split-wallet-payment-3" @click="store.splitWalletPayment3()">Split Wallet 3</button>
            <button type="button" class="sb-task-btn" data-testid="sb-act-split-payment" @click="store.splitPayment()">Split Payment</button>
            <button type="button" class="sb-task-btn" data-testid="sb-act-join-waitlist" @click="store.joinWaitlist()">Join Waitlist</button>
            <button type="button" class="sb-task-btn" data-testid="sb-act-join-hold-waitlist" @click="store.joinHoldWaitlist()">Join Hold Waitlist</button>
          </div>
        </div>

        <div class="sb-task-group">
          <p class="sb-task-group-label">Hard Task Reports</p>
          <div class="sb-task-btns">
            <button type="button" class="sb-task-btn" data-testid="sb-act-select-show-with-most-showtimes" @click="store.selectShowWithMostShowtimes()">Show Most Showtimes</button>
            <button type="button" class="sb-task-btn" data-testid="sb-act-select-date-with-most-showtimes" @click="store.selectDateWithMostShowtimes()">Date Most Showtimes</button>
            <button type="button" class="sb-task-btn" data-testid="sb-act-select-showtime-with-most-seats" @click="store.selectShowtimeWithMostSeats()">Showtime Most Seats</button>
            <button type="button" class="sb-task-btn" data-testid="sb-act-select-optimal-bundle-and-coupon" @click="store.selectOptimalBundleAndCoupon()">Optimal Bundle+Coupon</button>
            <button type="button" class="sb-task-btn" data-testid="sb-act-verify-order-and-seat-status" @click="store.verifyOrderAndSeatStatus()">Verify Order+Seat</button>
            <button type="button" class="sb-task-btn" data-testid="sb-act-create-initial-order" @click="store.createInitialOrder()">Create Initial Order</button>
            <button type="button" class="sb-task-btn" data-testid="sb-act-change-preference-and-showtime" @click="store.changePreferenceAndShowtime()">Change Pref+Showtime</button>
            <button type="button" class="sb-task-btn" data-testid="sb-act-submit-both-orders" @click="store.submitBothOrders()">Submit Both Orders</button>
            <button type="button" class="sb-task-btn" data-testid="sb-act-analyze-show-capacities" @click="store.analyzeShowCapacities()">Analyze Capacities</button>
            <button type="button" class="sb-task-btn" data-testid="sb-act-book-highest-capacity-show" @click="store.bookHighestCapacityShow()">Book Highest Capacity</button>
            <button type="button" class="sb-task-btn" data-testid="sb-act-book-lowest-capacity-show" @click="store.bookLowestCapacityShow()">Book Lowest Capacity</button>
            <button type="button" class="sb-task-btn" data-testid="sb-act-review-history-and-report" @click="store.reviewHistoryAndReport()">Review History Report</button>
            <button type="button" class="sb-task-btn" data-testid="sb-act-reset-demo" @click="store.resetDemo()">Reset Demo</button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
  import { computed, onMounted, reactive, ref } from 'vue'
  import { useRoute, useRouter } from 'vue-router'
  import ShowCard from '@/apps/seat-booking/components/ShowCard.vue'
  import { seatBookingMeta } from '@/apps/seat-booking/services/mockApi'
  import { useSeatBookingStore } from '@/apps/seat-booking/stores/seatBooking'

  const router = useRouter()
  const route = useRoute()
  const debugTaskActions = computed(() => String(route.query.debug_task_actions || '') === '1')
  const store = useSeatBookingStore()

  // Loading state for button to prevent duplicate clicks
  const draftLoading = ref(false)
  const rebuildLoading = ref(false)
  const historyLoading = ref(false)

  // Task Actions panel state
  const taskPanelOpen = ref(false)

  // Newbie: Guide strip state
  const GUIDE_KEY = 'seat_guide_v1'
  const guideDismissed = ref(false)

  const currentGuideStep = computed(() => {
    if (!store.selectedShowId) return 'Choose movie'
    if (!store.selectedShowtime) return 'Choose showtime'
    if (store.selectedSeats.length === 0) return 'Choose seats'
    return 'Checkout'
  })

  function dismissGuide () {
    guideDismissed.value = true
    try {
      localStorage.setItem(GUIDE_KEY, 'true')
    } catch {}
  }

  function checkGuide () {
    try {
      guideDismissed.value = localStorage.getItem(GUIDE_KEY) === 'true'
    } catch {
      guideDismissed.value = false
    }
  }

  async function handleRebuild () {
    if (rebuildLoading.value) return
    rebuildLoading.value = true
    try {
      await store.rebuildBusinessDay()
      filters.genre = store.filters.genre
      filters.format = store.filters.format
      filters.keyword = store.filters.keyword
    } finally {
      setTimeout(() => {
        rebuildLoading.value = false
      }, 300)
    }
  }

  function handleOpenHistory () {
    if (historyLoading.value) return
    historyLoading.value = true
    setTimeout(() => {
      router.push('/apps/seat-booking/history')
      historyLoading.value = false
    }, 150)
  }

  const filters = reactive({
    genre: store.filters.genre,
    format: store.filters.format,
    keyword: store.filters.keyword,
  })

  const genreOptions = seatBookingMeta.genres
  const formatOptions = seatBookingMeta.formats

  const pageVars = computed(() => ({ '--seat-accent': store.sessionMeta.accent || '#d2693e' }))
  const currentDateLabel = computed(() => store.sessionMeta.dateOptions.find(item => item.key === store.selectedDateKey)?.label || 'No date selected')

  const statusBarClass = computed(() => ({
    'has-selection': !!store.selectedShowId,
    'pulse': !!store.selectedShowId && !store.selectedShowtime,
  }))

  const showtimeCount = computed(() =>
    store.filteredShows.reduce((count, show) => {
      const showtimes = show?.showtimes || []
      const matched = showtimes.filter(item => item.dateKey === store.selectedDateKey)
      return count + (matched.length || showtimes.length)
    }, 0),
  )

  function applyFilters () {
    store.setFilter({ ...filters })
  }

  async function openShow (showId) {
    await store.selectShow(showId)
    router.push(`/apps/seat-booking/show/${showId}`)
  }

  async function rebuild () {
    await store.rebuildBusinessDay()
    filters.genre = store.filters.genre
    filters.format = store.filters.format
    filters.keyword = store.filters.keyword
  }

  function openHistory () {
    router.push('/apps/seat-booking/history')
  }

  function openDraftShow () {
    if (!store.selectedShowId) return
    draftLoading.value = true
    setTimeout(() => {
      router.push(`/apps/seat-booking/show/${store.selectedShowId}`)
      draftLoading.value = false
    }, 100)
  }

  onMounted(async () => {
    checkGuide()
    if (!store.sessionActive || store.shows.length === 0) {
      await store.startSession()
    }
    filters.genre = store.filters.genre
    filters.format = store.filters.format
    filters.keyword = store.filters.keyword
  })
</script>

<style scoped>
.seat-home {
  min-height: 100%;
  padding: 32px;
  background:
    radial-gradient(circle at top left, color-mix(in srgb, var(--seat-accent) 28%, transparent) 0%, transparent 34%),
    linear-gradient(180deg, #170f12 0%, #110a0c 100%);
  color: #fff2dd;
}

.home-head,
.filter-panel,
.show-section {
  border: 1px solid rgba(255, 224, 181, 0.12);
  box-shadow: 0 18px 40px rgba(7, 4, 4, 0.24);
}

.home-head {
  border-radius: 28px;
  padding: 28px 32px;
  display: flex;
  justify-content: space-between;
  gap: 20px;
  flex-wrap: wrap;
  align-items: center;
  background: linear-gradient(145deg, rgba(50, 23, 20, 0.98), rgba(23, 13, 16, 0.95));
}

.home-head h1 {
  margin: 8px 0 0;
  font-size: 32px;
}

.home-head .eyebrow {
  margin: 0;
  font-size: 15px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: rgba(255, 233, 218, 0.74);
}

.home-head .lead {
  margin: 8px 0 0;
  font-size: 18px;
  color: rgba(255, 239, 220, 0.85);
}

.head-actions {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}

/* Senior Seat Selection Status Bar */
.elder-seat-status-bar {
  margin-top: 16px;
  border-radius: 20px;
  border: 2px solid rgba(255, 200, 130, 0.35);
  background: linear-gradient(135deg, rgba(45, 22, 18, 0.98), rgba(28, 15, 16, 0.96));
  overflow: hidden;
}

.elder-seat-status-bar.pulse {
  animation: seatStatusPulse 2s ease-in-out infinite;
}

@keyframes seatStatusPulse {
  0%, 100% { box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3); }
  50% { box-shadow: 0 4px 24px rgba(255, 150, 80, 0.5); }
}

.seat-status-inner {
  display: flex;
  align-items: center;
  padding: 18px 24px;
  flex-wrap: wrap;
  gap: 16px;
}

.seat-status-main {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 140px;
}

.seat-status-label {
  font-size: 13px;
  letter-spacing: 0.12em;
  color: rgba(255, 224, 181, 0.7);
  text-transform: uppercase;
}

.seat-status-movie {
  font-size: clamp(22px, 3vw, 28px);
  font-weight: 700;
  color: #ffd59a;
  line-height: 1.2;
}

.seat-status-details {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}

.seat-status-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 16px;
  background: rgba(255, 247, 232, 0.08);
  border-radius: 12px;
}

.seat-status-item.dim {
  opacity: 0.5;
}

.seat-status-icon {
  font-size: 18px;
}

.seat-status-text {
  font-size: 18px;
  color: #ffe0b7;
  white-space: nowrap;
}

.seat-continue-btn {
  margin-left: auto;
  border: none;
  border-radius: 14px;
  padding: 14px 28px;
  background: linear-gradient(135deg, #ffb860, #d96e30);
  color: #2a1008;
  font-size: 18px;
  font-weight: 700;
  cursor: pointer;
  white-space: nowrap;
  min-height: 52px;
  min-width: 120px;
}

.seat-status-empty {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 16px;
  padding: 24px;
}

.seat-status-icon-large {
  font-size: 38px;
  opacity: 0.7;
}

.seat-status-prompt {
  font-size: 26px;
  font-weight: 600;
  color: rgba(255, 224, 181, 0.9);
}

/* Guide Strip - Fixed Top Area */
.guide-strip {
  position: sticky;
  top: 0;
  z-index: 50;
  margin-top: 16px;
  border-radius: 16px;
  background: linear-gradient(135deg, rgba(255, 200, 100, 0.18), rgba(219, 112, 64, 0.12));
  border: 2px solid rgba(255, 200, 130, 0.35);
  backdrop-filter: blur(8px);
  overflow: hidden;
}

.guide-strip-inner {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 14px 20px;
}

.guide-strip-icon {
  font-size: 24px;
  flex-shrink: 0;
}

.guide-strip-content {
  flex: 1;
}

.guide-strip-content strong {
  display: block;
  font-size: 18px;
  color: #ffd59a;
  font-weight: 700;
}

.guide-strip-content small {
  display: block;
  font-size: 14px;
  color: rgba(255, 224, 181, 0.8);
  margin-top: 2px;
}

.guide-strip-btn {
  border: 1px solid rgba(255, 224, 181, 0.3);
  border-radius: 10px;
  background: rgba(255, 247, 232, 0.1);
  color: #ffe0b7;
  padding: 8px 16px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  min-height: 40px;
  flex-shrink: 0;
}

.guide-strip-btn:hover {
  background: rgba(255, 247, 232, 0.18);
}

/* Date Selection Area */
.date-section {
  margin-top: 16px;
  padding: 20px 24px;
  border-radius: 22px;
  background: rgba(255, 247, 232, 0.05);
  border: 1px solid rgba(255, 224, 181, 0.1);
}

.section-title {
  margin: 0 0 14px;
  font-size: 20px;
  color: #ffd59a;
}

.date-row {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}

.date-pill {
  border-radius: 999px;
  border: 2px solid rgba(255, 224, 181, 0.2);
  background: rgba(255, 247, 232, 0.06);
  color: #ffe7c8;
  padding: 12px 20px;
  font-size: 20px;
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
  border-color: rgba(255, 200, 132, 0.6);
  background: linear-gradient(135deg, rgba(255, 192, 118, 0.35), rgba(219, 112, 64, 0.28));
  box-shadow: 0 0 0 3px rgba(255, 195, 115, 0.3);
}

/* Filter Panel */
.filter-panel {
  margin-top: 16px;
  border-radius: 22px;
  padding: 20px;
  background: rgba(255, 247, 232, 0.05);
}

.filter-row {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 200px)) minmax(0, 1fr);
  gap: 14px;
}

.filter-box {
  display: grid;
  gap: 6px;
}

.filter-box.wide {
  min-width: 0;
}

.filter-box label {
  font-size: 14px;
  color: rgba(255, 233, 218, 0.8);
  letter-spacing: 0.06em;
}

.filter-box select,
.filter-box input {
  border-radius: 14px;
  border: 1px solid rgba(255, 224, 181, 0.2);
  background: rgba(255, 247, 232, 0.08);
  color: #ffe7c8;
  padding: 12px 16px;
  font-size: 16px;
  min-height: 48px;
}

/* Show Section */
.show-section {
  margin-top: 20px;
  border-radius: 24px;
  padding: 24px;
  background: rgba(255, 247, 232, 0.05);
}

.section-head {
  display: flex;
  justify-content: space-between;
  gap: 14px;
  align-items: center;
  flex-wrap: wrap;
}

.section-head .section-kicker {
  margin: 0;
  font-size: 14px;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: rgba(255, 233, 218, 0.7);
}

.section-head h2 {
  margin: 6px 0 0;
  font-size: 26px;
  color: #ffd59a;
}

.section-head .muted {
  margin: 0;
  font-size: 16px;
  color: rgba(255, 239, 220, 0.7);
}

.show-grid {
  margin-top: 18px;
  display: grid;
  gap: 16px;
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.inline-alert,
.empty-card {
  margin-top: 16px;
  padding: 16px;
  border-radius: 14px;
  background: rgba(255, 247, 232, 0.05);
  font-size: 16px;
}

.inline-alert.error {
  border: 1px solid rgba(255, 125, 125, 0.5);
  color: #ff9a9a;
}

/* Button Styles */
.ghost-btn,
.primary-btn {
  border-radius: 14px;
  border: 1px solid rgba(255, 224, 181, 0.25);
  color: #ffe7c8;
  padding: 12px 20px;
  font-size: 16px;
  font-weight: 600;
  cursor: pointer;
  min-height: 48px;
  background: rgba(255, 247, 232, 0.06);
  transition: all 0.2s ease;
}

.ghost-btn:hover {
  background: rgba(255, 247, 232, 0.12);
  border-color: rgba(255, 224, 181, 0.4);
}

.primary-btn {
  border-color: rgba(255, 188, 124, 0.55);
  background: linear-gradient(135deg, rgba(233, 131, 78, 0.5), rgba(193, 95, 52, 0.42));
}

.primary-btn:hover {
  background: linear-gradient(135deg, rgba(243, 141, 88, 0.55), rgba(203, 105, 62, 0.48));
  transform: translateY(-1px);
}

.ghost-btn:disabled,
.primary-btn:disabled {
  opacity: 0.7;
  cursor: not-allowed;
}

.btn-spinner {
  display: inline-block;
  width: 14px;
  height: 14px;
  border: 2px solid rgba(255, 255, 255, 0.3);
  border-top-color: #fff;
  border-radius: 50%;
  animation: spin 0.7s linear infinite;
  margin-right: 6px;
  vertical-align: middle;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

@media (max-width: 1120px) {
  .filter-row {
    grid-template-columns: 1fr;
  }

  .show-grid {
    grid-template-columns: 1fr;
  }

  .seat-status-inner {
    flex-direction: column;
    align-items: flex-start;
  }

  .seat-continue-btn {
    margin-left: 0;
    width: 100%;
  }

  .guidance-bar {
    gap: 6px;
  }

  .guidance-arrow {
    display: none;
  }
}

/* Task Actions Panel */
.sb-task-panel {
  position: fixed;
  bottom: 16px;
  right: 16px;
  z-index: 1000;
  max-width: 480px;
  max-height: 70vh;
  overflow-y: auto;
  background: rgba(20, 14, 12, 0.96);
  border: 1px solid rgba(255, 200, 130, 0.3);
  border-radius: 12px;
  padding: 12px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.5);
}

.sb-task-toggle {
  width: 100%;
  padding: 8px 16px;
  background: linear-gradient(135deg, #d2693e, #b8521e);
  color: #fff;
  border: none;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
}

.sb-task-groups {
  margin-top: 10px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.sb-task-group {
  background: rgba(255, 247, 232, 0.04);
  border-radius: 8px;
  padding: 8px;
}

.sb-task-group-label {
  margin: 0 0 6px;
  font-size: 11px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: rgba(255, 224, 181, 0.6);
}

.sb-task-btns {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}

.sb-task-btn {
  padding: 5px 10px;
  background: rgba(255, 200, 130, 0.12);
  color: #ffe0b7;
  border: 1px solid rgba(255, 200, 130, 0.25);
  border-radius: 6px;
  font-size: 12px;
  cursor: pointer;
  white-space: nowrap;
}

.sb-task-btn:hover {
  background: rgba(255, 200, 130, 0.22);
}
</style>
