<template>
  <section class="rail-app-page" data-testid="rail-search-shell">
    <RailStageHeader
      current="search"
      subtitle="Select train and seat class to generate pending payment order"
      title="Train Comparison"
    />

    <main class="rail-stage-layout">
      <section class="rail-page-grid">
        <article class="rail-panel search-main">
          <div class="search-header">
            <div class="search-route">
              <div class="route-station">
                <span class="station-code">{{ store.query.from.substring(0, 2) }}</span>
                <span class="station-name">{{ store.query.from }}</span>
              </div>
              <div class="route-line">
                <div class="route-line-track" />
                <svg class="route-train-icon" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2c-4 0-8 .5-8 4v9.5C4 17.43 5.57 19 7.5 19L6 21v1h12v-1l-1.5-2c1.93 0 3.5-1.57 3.5-3.5V6c0-3.5-4-4-8-4z" /></svg>
              </div>
              <div class="route-station">
                <span class="station-code">{{ store.query.to.substring(0, 2) }}</span>
                <span class="station-name">{{ store.query.to }}</span>
              </div>
            </div>
            <div class="search-date">{{ store.query.date }}</div>
          </div>

          <div class="filter-row">
            <label class="filter-label">
              <svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M3 6h18M7 12h10M10 18h4" /></svg>
              Sort
              <select v-model="sortDraft" @change="store.setSortBy(sortDraft)">
                <option v-for="item in store.sortOptions" :key="item" :value="item">{{ item }}</option>
              </select>
            </label>
            <label class="filter-label">
              <svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><rect
                height="18"
                rx="2"
                width="18"
                x="3"
                y="4"
              /><path d="M16 2v4M8 2v4M3 10h18" /></svg>
              Seat Class
              <select v-model="seatFilterDraft" @change="store.setSeatFilter(seatFilterDraft)">
                <option v-for="item in store.seatFilterOptions" :key="item" :value="item">{{ item }}</option>
              </select>
            </label>
            <span class="train-count">{{ trains.length }} trains</span>
          </div>

          <div v-if="trains.length === 0" class="rail-empty">
            <p>No trains available for sale</p>
            <p class="empty-hint">Try changing date or route from the home page</p>
          </div>

          <div v-else class="rail-list">
            <button
              v-for="train in trains"
              :key="train.id"
              class="train-card"
              :class="{ active: train.id === store.selectedTrainId }"
              type="button"
              @click="store.selectTrain(train.id)"
            >
              <div class="train-header">
                <div class="train-info">
                  <span class="train-number">{{ train.no }}</span>
                  <span class="train-tag" :class="train.type || 'normal'">{{ train.type || 'Regular' }}</span>
                </div>
                <div class="train-price">
                  <span class="price-value">¥{{ train.minPriceText }}</span>
                  <span class="price-unit">from</span>
                </div>
              </div>
              <div class="train-time-row">
                <div class="time-point">
                  <span class="time-value">{{ train.departTime }}</span>
                  <span class="time-station">{{ train.from }}</span>
                </div>
                <div class="time-duration">
                  <div class="duration-track">
                    <div class="duration-progress" :style="{ width: getDurationPercent(train) + '%' }" />
                  </div>
                  <span class="duration-text">{{ train.durationText }}</span>
                </div>
                <div class="time-point">
                  <span class="time-value">{{ train.arriveTime }}</span>
                  <span class="time-station">{{ train.to }}</span>
                </div>
              </div>
              <div class="train-meta-row">
                <span class="train-badge stops">
                  <svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M5 12h14M12 5l7 7-7 7" /></svg>
                  Stops {{ (train.stops || []).length - 1 }}
                </span>
                <span class="train-badge punctuality">
                  <svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" /><path d="M12 6v6l4 2" /></svg>
                  On-time {{ train.punctuality }}
                </span>
              </div>
            </button>
          </div>
        </article>

        <article class="rail-panel search-side">
          <div class="selection-header">
            <h2 data-testid="rail-active-train-title">
              {{ selectedTrain?.no || 'Select Train' }}
            </h2>
            <p v-if="selectedTrain" class="selection-subtitle">
              {{ selectedTrain.from }} → {{ selectedTrain.to }}
            </p>
            <p v-else class="selection-subtitle">Please select a train from the left</p>
          </div>

          <div v-if="selectedTrain" class="seat-section">
            <h3 class="section-title">
              <svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><rect
                height="16"
                rx="2"
                width="16"
                x="4"
                y="4"
              /><path d="M9 9h6M9 13h6M9 17h4" /></svg>
              Select Seat Class
            </h3>
            <div class="seat-grid">
              <button
                v-for="seat in selectedTrain.seats"
                :key="seat.label"
                class="seat-btn"
                :class="{ active: seat.label === store.selectedSeatLabel, soldout: seat.remaining <= 0 }"
                :disabled="seat.remaining <= 0"
                type="button"
                @click="pickSeat(seat.label)"
              >
                <div class="seat-type">{{ seat.label }}</div>
                <div class="seat-price">{{ seat.remaining > 0 ? seat.priceText : '—' }}</div>
                <div class="seat-remaining" :class="{ low: seat.remaining > 0 && seat.remaining <= 5 }">
                  <span v-if="seat.remaining <= 0">Sold Out</span>
                  <span v-else-if="seat.remaining <= 5">Only {{ seat.remaining }} left</span>
                  <span v-else>{{ seat.remaining }} remaining</span>
                </div>
              </button>
            </div>
          </div>

          <div v-if="selectedSeat" class="selection-summary">
            <div class="summary-row">
              <span>Selected Seat</span>
              <strong>{{ selectedSeat.label }}</strong>
            </div>
            <div class="summary-row">
              <span>Tickets Left</span>
              <strong :class="{ warn: selectedSeat.remaining <= 5 }" data-testid="rail-detail-seat-remaining">
                {{ selectedSeat.remaining }}
              </strong>
            </div>
          </div>

          <div v-if="selectedSeat" class="passenger-section">
            <h3 class="section-title">
              <svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" /></svg>
              Passengers
            </h3>
            <div class="passenger-summary">
              <span class="passenger-count">{{ store.selectedPassengerCount }} selected</span>
              <RouterLink class="manage-link" to="/apps/rail-travel/passengers">Manage</RouterLink>
            </div>
          </div>

          <div v-if="selectedSeat" class="price-summary">
            <div class="price-row total">
              <span>Total</span>
              <strong>¥{{ store.selectedTotalPrice.toFixed(1) }}</strong>
            </div>
          </div>

          <div class="action-section">
            <button
              class="rail-btn primary order-btn"
              data-testid="rail-create-order-btn"
              :disabled="!selectedSeat || isCreating"
              type="button"
              @click="createPendingOrder"
            >
              <svg
                v-if="isCreating"
                class="btn-icon-spinning"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                viewBox="0 0 24 24"
              ><path d="M21 12a9 9 0 1 1-6.219-8.56" /></svg>
              {{ isCreating ? 'Creating...' : 'Create Order' }}
            </button>
            <p v-if="!selectedSeat && !isCreating" class="action-hint">Please select a seat class first</p>
            <button
              class="rail-btn ghost quick-btn"
              data-testid="rail-quick-select"
              :disabled="isQuickSelecting"
              type="button"
              @click="quickSelect"
            >
              <svg
                v-if="isQuickSelecting"
                class="btn-icon-spinning"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                viewBox="0 0 24 24"
              ><path d="M21 12a9 9 0 1 1-6.219-8.56" /></svg>
              {{ isQuickSelecting ? 'Matching...' : 'Recommended Combo' }}
            </button>
          </div>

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
  const sortDraft = ref('Departure Time')
  const seatFilterDraft = ref('All')
  const isCreating = ref(false)
  const isQuickSelecting = ref(false)

  const trains = computed(() => store.filteredSortedTrains)
  const selectedTrain = computed(() => store.selectedTrain)
  const selectedSeat = computed(() => store.selectedSeat)

  function getDurationPercent (train) {
    const totalMinutes = 300
    const durationMatch = train.durationText.match(/(\d+)h(\d+)?min?/)
    if (durationMatch) {
      const hours = Number.parseInt(durationMatch[1]) || 0
      const minutes = Number.parseInt(durationMatch[2]) || 0
      const actualMinutes = hours * 60 + minutes
      return Math.min((actualMinutes / totalMinutes) * 100, 100)
    }
    return 50
  }

  function quickSelect () {
    isQuickSelecting.value = true
    const result = store.useQuickBookingSelection()
    message.value = result.message
    setTimeout(() => {
      isQuickSelecting.value = false
    }, 500)
  }

  function pickSeat (label) {
    const result = store.selectSeat(label)
    message.value = result.message
  }

  function createPendingOrder () {
    isCreating.value = true
    const result = store.createPendingPayment()
    message.value = result.message
    if (result.ok) router.push('/apps/rail-travel/checkout')
    setTimeout(() => {
      isCreating.value = false
    }, 600)
  }

  onMounted(() => {
    store.prepareEntry()
    store.setActivePane('search')
    sortDraft.value = store.sortBy
    seatFilterDraft.value = store.seatFilter
  })
</script>

<style scoped>
.search-main {
  grid-column: span 7;
}

.search-side {
  grid-column: span 5;
}

/* Search Header */
.search-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}

.search-route {
  display: flex;
  align-items: center;
  gap: 16px;
}

.route-station {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
}

.station-code {
  font-size: 22px;
  font-weight: 700;
  color: #1a2744;
}

.station-name {
  font-size: 12px;
  color: #64748b;
}

.route-line {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
}

.route-line-track {
  width: 60px;
  height: 3px;
  background: repeating-linear-gradient(
    90deg,
    #1a4fc8 0px,
    #1a4fc8 8px,
    transparent 8px,
    transparent 12px
  );
  border-radius: 2px;
}

.route-train-icon {
  width: 18px;
  height: 18px;
  color: #1a4fc8;
}

.search-date {
  font-size: 14px;
  color: #475569;
  padding: 6px 14px;
  background: #f8fafc;
  border-radius: 8px;
  border: 1px solid #e2e8f0;
}

.filter-row {
  display: flex;
  gap: 10px;
  margin-bottom: 14px;
  align-items: center;
}

.filter-label {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  color: #475569;
  background: #f8fafc;
  padding: 8px 12px;
  border-radius: 8px;
  border: 1px solid #e2e8f0;
}

.filter-label svg {
  width: 14px;
  height: 14px;
  color: #64748b;
}

.filter-label select {
  border: none;
  background: transparent;
  font: inherit;
  color: inherit;
  cursor: pointer;
  padding: 2px 4px;
}

.train-count {
  margin-left: auto;
  font-size: 13px;
  color: #64748b;
}

/* Train Card */
.train-card {
  text-align: left;
  cursor: pointer;
  padding: 16px;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  background: #fff;
  transition: border-color 0.15s, box-shadow 0.15s;
  display: block;
  width: 100%;
}

.train-card:hover {
  border-color: #3b82f6;
  box-shadow: 0 2px 8px rgba(26, 79, 200, 0.08);
}

.train-card.active {
  border-color: #1a4fc8;
  background: #eff6ff;
}

.train-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 12px;
}

.train-info {
  display: flex;
  align-items: center;
  gap: 10px;
}

.train-number {
  font-size: 20px;
  font-weight: 700;
  color: #1a2744;
  letter-spacing: 0.5px;
}

.train-tag {
  font-size: 12px;
  padding: 4px 8px;
  border-radius: 4px;
  background: #e2e8f0;
  color: #475569;
  font-weight: 600;
}

.train-tag.G, .train-tag.D {
  background: #dbeafe;
  color: #1d4ed8;
}

.train-tag.C {
  background: #dcfce7;
  color: #166534;
}

.train-tag.T {
  background: #fef3c7;
  color: #92400e;
}

.train-tag.K {
  background: #f3e8ff;
  color: #7c3aed;
}

.train-price {
  text-align: right;
}

.price-value {
  font-size: 22px;
  font-weight: 700;
  color: #dc2626;
}

.price-unit {
  font-size: 12px;
  color: #94a3b8;
}

.train-time-row {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 12px;
}

.time-point {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 70px;
}

.time-value {
  font-size: 18px;
  font-weight: 600;
  color: #1a2744;
}

.time-station {
  font-size: 12px;
  color: #64748b;
}

.time-duration {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
}

.duration-track {
  width: 100%;
  height: 4px;
  background: #e2e8f0;
  border-radius: 2px;
  overflow: hidden;
}

.duration-progress {
  height: 100%;
  background: linear-gradient(90deg, #1a4fc8, #3b82f6);
  border-radius: 2px;
}

.duration-text {
  font-size: 12px;
  color: #64748b;
}

.train-meta-row {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.train-badge {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 12px;
  padding: 4px 8px;
  border-radius: 6px;
  background: #f8fafc;
  color: #475569;
}

.train-badge svg {
  width: 12px;
  height: 12px;
}

.train-badge.punctuality svg {
  color: #10b981;
}

.train-badge.stops {
  background: #eff6ff;
  color: #1a4fc8;
}

.train-badge.stops svg {
  color: #1a4fc8;
}

.train-badge.recommend {
  background: #fef3c7;
  color: #92400e;
}

.train-badge.recommend svg {
  fill: #f59e0b;
  color: #f59e0b;
}

/* Seat Selection Area */
.selection-header {
  margin-bottom: 16px;
}

.selection-header h2 {
  margin: 0 0 4px;
  font-size: 20px;
}

.selection-subtitle {
  margin: 0;
  font-size: 13px;
  color: #64748b;
}

.seat-section {
  margin-bottom: 16px;
}

.section-title {
  display: flex;
  align-items: center;
  gap: 6px;
  margin: 0 0 10px;
  font-size: 14px;
  color: #475569;
  font-weight: 500;
}

.section-title svg {
  width: 16px;
  height: 16px;
  color: #64748b;
}

.seat-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
}

.seat-btn {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  padding: 12px 8px;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  background: #fff;
  cursor: pointer;
  transition: border-color 0.15s, background 0.15s;
}

.seat-btn:hover:not(:disabled) {
  border-color: #3b82f6;
  background: #f8fafc;
}

.seat-btn.active {
  border-color: #1a4fc8;
  background: #eff6ff;
}

.seat-btn.soldout {
  opacity: 0.5;
  cursor: not-allowed;
  background: #f8fafc;
}

.seat-type {
  font-size: 14px;
  font-weight: 600;
  color: #1a2744;
}

.seat-price {
  font-size: 15px;
  font-weight: 700;
  color: #dc2626;
}

.seat-remaining {
  font-size: 11px;
  color: #64748b;
}

.seat-remaining.low {
  color: #d97706;
  font-weight: 500;
}

.selection-summary {
  margin-top: 12px;
  padding: 12px;
  background: #f8fafc;
  border-radius: 10px;
  border: 1px solid #e2e8f0;
}

.summary-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 4px 0;
  font-size: 13px;
  color: #475569;
}

.summary-row strong {
  color: #1a2744;
}

.summary-row strong.warn {
  color: #d97706;
}

/* Passenger Area */
.passenger-section {
  margin-bottom: 16px;
}

.passenger-summary {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px;
  background: #f8fafc;
  border-radius: 10px;
  border: 1px solid #e2e8f0;
}

.passenger-count {
  font-size: 14px;
  font-weight: 500;
  color: #1a2744;
}

.manage-link {
  font-size: 13px;
  color: #1a4fc8;
  text-decoration: none;
  font-weight: 500;
}

.manage-link:hover {
  text-decoration: underline;
}

/* Price Summary */
.price-summary {
  margin-bottom: 16px;
}

.price-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 14px;
  background: #eff6ff;
  border-radius: 10px;
  border: 1px solid #bfdbfe;
}

.price-row span {
  font-size: 14px;
  color: #475569;
}

.price-row strong {
  font-size: 24px;
  color: #dc2626;
  font-weight: 700;
}

/* Action Area */
.action-section {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.order-btn {
  width: 100%;
  padding: 14px 20px;
  font-size: 15px;
  font-weight: 600;
  background: #10b981;
}

.order-btn:hover:not(:disabled) {
  background: #059669;
}

.quick-btn {
  width: 100%;
  padding: 12px 16px;
  font-size: 14px;
}

.rail-btn.primary {
  background: #1a4fc8;
}

.rail-btn.primary:hover:not(:disabled) {
  background: #2563eb;
}

.action-hint {
  text-align: center;
  font-size: 12px;
  color: #94a3b8;
  margin: 0 0 4px;
}

.rail-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.btn-icon-spinning {
  width: 16px;
  height: 16px;
  margin-right: 6px;
  animation: rail-spin 0.8s linear infinite;
}

@keyframes rail-spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

@media (max-width: 1100px) {
  .search-main,
  .search-side {
    grid-column: span 12;
  }

  .seat-grid {
    grid-template-columns: repeat(4, 1fr);
  }
}
</style>
