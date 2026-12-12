<template>
  <section class="rail-app-page" data-testid="rail-home-shell">
    <!-- Toast Notification -->
    <div v-if="toastText" class="rail-toast" :class="`toast-${toastType}`">
      <span>{{ toastText }}</span>
    </div>
    <RailStageHeader
      current="home"
      subtitle="Search trains, select seat class, complete booking"
      title="Rail Travel"
    />

    <main class="rail-stage-layout">
      <section class="rail-page-grid">
        <article class="rail-panel home-main">
          <h2>Trip Search</h2>
          <p>Select departure, destination and date to search available trains</p>

          <div class="rail-input-row">
            <div class="route-inputs">
              <label>
                <span class="input-label-row">
                  <svg class="label-icon" fill="currentColor" viewBox="0 0 24 24"><circle cx="12" cy="12" r="4" /><path d="M12 2v4m0 12v4M2 12h4m12 0h4" stroke="currentColor" stroke-linecap="round" stroke-width="2" /></svg>
                  From
                </span>
                <select v-model="queryDraft.from">
                  <option v-for="station in store.stationOptions" :key="station" :value="station">{{ station }}</option>
                </select>
              </label>
              <button class="swap-btn" title="Swap departure and destination" type="button" @click="swapRoute">
                <svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M7 16l-4-4 4-4M17 8l4 4-4 4M3 12h18" /></svg>
              </button>
              <label>
                <span class="input-label-row">
                  <svg class="label-icon" fill="currentColor" viewBox="0 0 24 24"><circle cx="12" cy="12" r="4" /><path d="M12 2v4m0 12v4M2 12h4m12 0h4" stroke="currentColor" stroke-linecap="round" stroke-width="2" /></svg>
                  To
                </span>
                <select v-model="queryDraft.to">
                  <option v-for="station in store.stationOptions" :key="station" :value="station">{{ station }}</option>
                </select>
              </label>
            </div>
            <label class="date-input">
              <span class="input-label-row">
                <svg
                  class="label-icon"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                  viewBox="0 0 24 24"
                ><rect
                  height="18"
                  rx="2"
                  width="18"
                  x="3"
                  y="4"
                /><path d="M16 2v4M8 2v4M3 10h18" /></svg>
                Departure Date
              </span>
              <input v-model="queryDraft.date" :max="maxDate" :min="minDate" type="date">
            </label>
          </div>
          <div class="rail-button-row">
            <button
              class="rail-btn search-btn"
              data-testid="rail-query-btn"
              :disabled="isSearching"
              type="button"
              @click="runSearch"
            >
              <svg
                v-if="!isSearching"
                class="btn-icon"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                viewBox="0 0 24 24"
              ><circle cx="11" cy="11" r="8" /><path d="M21 21l-4.35-4.35" /></svg>
              <svg
                v-else
                class="btn-icon spinning"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                viewBox="0 0 24 24"
              ><path d="M21 12a9 9 0 1 1-6.219-8.56" /></svg>
              {{ isSearching ? 'Searching...' : 'Search Trains' }}
            </button>
          </div>

          <p v-if="message" class="rail-message">{{ message }}</p>

          <h3 class="sub-title">Popular Routes</h3>
          <div class="hot-destinations">
            <button
              v-for="route in store.hotRoutes"
              :key="route.id"
              class="dest-card"
              type="button"
              @click="applyHotRouteAndSearch(route)"
            >
              <div class="dest-route">
                <span class="dest-city">{{ route.from }}</span>
                <svg
                  class="dest-arrow"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                  viewBox="0 0 24 24"
                ><path d="M5 12h14M12 5l7 7-7 7" /></svg>
                <span class="dest-city">{{ route.to }}</span>
              </div>
              <div class="dest-meta">
                <span class="dest-heat">{{ route.heat }}</span>
                <span class="dest-action">Search</span>
              </div>
            </button>
          </div>
        </article>

        <article class="rail-panel home-side">
          <h2>
            <svg
              class="panel-icon"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              viewBox="0 0 24 24"
            ><circle cx="12" cy="12" r="10" /><path d="M12 6v6l4 2" /></svg>
            Business Status
          </h2>

          <div class="status-cards">
            <div class="status-card" :class="{ highlight: store.pendingPayment }">
              <div class="status-card-icon">
                <svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><rect
                  height="14"
                  rx="2"
                  width="18"
                  x="3"
                  y="5"
                /><path d="M7 10h.01M12 10h.01M17 10h.01" /></svg>
              </div>
              <div class="status-card-content">
                <strong>{{ store.pendingPayment ? '1' : '0' }}</strong>
                <span>Pending Payment</span>
              </div>
            </div>
            <div class="status-card">
              <div class="status-card-icon">
                <svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" /></svg>
              </div>
              <div class="status-card-content">
                <strong>{{ store.passengers.length }}</strong>
                <span>Passengers</span>
              </div>
            </div>
            <div class="status-card">
              <div class="status-card-icon">
                <svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><path d="M14 2v6h6M16 13H8M16 17H8M10 9H8" /></svg>
              </div>
              <div class="status-card-content">
                <strong>{{ store.orderStats.total }}</strong>
                <span>Order History</span>
              </div>
            </div>
          </div>

          <h3 class="sub-title">Quick Actions</h3>
          <div class="quick-actions">
            <RouterLink class="quick-action primary" to="/apps/rail-travel/search">
              <svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><circle cx="11" cy="11" r="8" /><path d="M21 21l-4.35-4.35" /></svg>
              Train Comparison
            </RouterLink>
            <RouterLink v-if="store.pendingPayment" class="quick-action warn" to="/apps/rail-travel/checkout">
              <svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" /></svg>
              Pending Payment
            </RouterLink>
            <RouterLink class="quick-action" to="/apps/rail-travel/orders">
              <svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><path d="M14 2v6h6M16 13H8M16 17H8M10 9H8" /></svg>
              My Orders
            </RouterLink>
            <RouterLink class="quick-action" to="/apps/rail-travel/passengers">
              <svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" /></svg>
              Passenger Management
            </RouterLink>
          </div>

          <h3 class="sub-title">
            <svg
              class="sub-title-icon"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              viewBox="0 0 24 24"
            ><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" /><path d="M13.73 21a2 2 0 0 1-3.46 0" /></svg>
            Latest Updates
          </h3>
          <div v-if="store.notificationDeck.length > 0" class="rail-list">
            <article v-for="item in store.notificationDeck.slice(0, 3)" :key="item.id" class="rail-card notification-card">
              <div class="notification-badge" :class="item.type || 'info'" />
              <div class="title-row">
                <strong>{{ item.title }}</strong>
                <span class="notification-time">{{ item.time }}</span>
              </div>
              <p class="detail-row">{{ item.detail }}</p>
            </article>
          </div>
          <div v-else class="rail-empty compact">
            <p>No service notifications</p>
          </div>
        </article>
      </section>
    </main>
  </section>
</template>

<script setup>
  import { onMounted, ref } from 'vue'
  import { useRouter } from 'vue-router'
  import RailStageHeader from '@/apps/rail-travel/components/RailStageHeader.vue'
  import { useRailTravelStore } from '@/apps/rail-travel/stores/railTravel'
  import '@/apps/rail-travel/components/rail-travel-pages.css'

  const store = useRailTravelStore()
  const router = useRouter()
  const message = ref('')
  const queryDraft = ref({ from: '', to: '', date: '' })
  const toastText = ref('')
  const toastType = ref('success')
  const isSearching = ref(false)
  let toastTimer = null
  let searchTimer = null

  function showToast (message, type = 'success', duration = 2500) {
    if (toastTimer) clearTimeout(toastTimer)
    toastText.value = message
    toastType.value = type
    toastTimer = setTimeout(() => {
      toastText.value = ''
    }, duration)
  }

  const minDate = new Date().toISOString().slice(0, 10)
  const maxDate = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)

  function syncDraftFromStore () {
    queryDraft.value = { ...store.query }
  }

  function applyHotRouteAndSearch (route) {
    store.useHotRoute(route)
    syncDraftFromStore()
    runSearch()
  }

  function swapRoute () {
    store.swapRoute()
    syncDraftFromStore()
  }

  function runSearch () {
    if (searchTimer) return
    searchTimer = setTimeout(() => {
      searchTimer = null
    }, 800)
    isSearching.value = true
    store.setQuery(queryDraft.value)
    const result = store.searchTrains()
    message.value = result.message
    showToast(result.message, result.ok ? 'success' : 'error')
    if (result.ok) router.push('/apps/rail-travel/search')
    // Simulate async loading
    setTimeout(() => {
      isSearching.value = false
    }, 600)
  }

  onMounted(() => {
    store.prepareEntry()
    store.setActivePane('home')
    syncDraftFromStore()
  })
</script>

<style scoped>
/* Main content area layout */
.home-main {
  grid-column: span 7;
}

.home-side {
  grid-column: span 5;
}

h2 {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 0 0 6px;
  font-size: 18px;
  color: #1a2744;
}

h2 .panel-icon {
  width: 20px;
  height: 20px;
  color: #1a4fc8;
}

p {
  color: #64748b;
  font-size: 14px;
  margin: 0 0 14px;
}

.sub-title {
  margin: 20px 0 10px;
  font-size: 15px;
  color: #475569;
  display: flex;
  align-items: center;
  gap: 6px;
}

.sub-title-icon {
  width: 16px;
  height: 16px;
  color: #94a3b8;
}

.input-label-row {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  color: #475569;
  font-weight: 500;
  margin-bottom: 6px;
}

.label-icon {
  width: 14px;
  height: 14px;
  color: #64748b;
}

.btn-icon {
  width: 16px;
  height: 16px;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.btn-icon.spinning {
  animation: rail-spin 0.8s linear infinite;
}

@keyframes rail-spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

.rail-input-row {
  display: flex;
  gap: 10px;
  align-items: flex-end;
  flex-wrap: wrap;
}

.route-inputs {
  display: flex;
  gap: 8px;
  flex: 1;
  flex-wrap: wrap;
}

.route-inputs label {
  flex: 1;
  min-width: 140px;
}

.route-inputs select {
  width: 100%;
  padding: 10px 12px;
  border-radius: 8px;
  border: 1px solid #e2e8f0;
  background: #fff;
  font-size: 14px;
  color: #1a2744;
  min-height: 44px;
  cursor: pointer;
}

.route-inputs select:focus {
  outline: none;
  border-color: #1a4fc8;
  box-shadow: 0 0 0 3px rgba(26, 79, 200, 0.1);
}

.date-input {
  min-width: 150px;
}

.date-input input {
  width: 100%;
  padding: 10px 12px;
  border-radius: 8px;
  border: 1px solid #e2e8f0;
  background: #fff;
  font-size: 14px;
  color: #1a2744;
  min-height: 44px;
}

.date-input input:focus {
  outline: none;
  border-color: #1a4fc8;
  box-shadow: 0 0 0 3px rgba(26, 79, 200, 0.1);
}

.swap-btn {
  width: 44px;
  height: 44px;
  border-radius: 8px;
  border: 1px solid #e2e8f0;
  background: #fff;
  color: #64748b;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  transition: border-color 0.15s, background 0.15s;
}

.swap-btn:hover {
  border-color: #3b82f6;
  background: #eff6ff;
  color: #1a4fc8;
}

.swap-btn svg {
  width: 18px;
  height: 18px;
}

.search-btn {
  padding: 10px 24px;
  font-size: 15px;
  font-weight: 600;
}

/* Popular Destinations */
.hot-destinations {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
  gap: 10px;
}

.dest-card {
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  padding: 14px;
  background: #fff;
  cursor: pointer;
  transition: border-color 0.15s, box-shadow 0.15s;
  display: flex;
  flex-direction: column;
  gap: 8px;
  text-align: left;
}

.dest-card:hover {
  border-color: #3b82f6;
  box-shadow: 0 2px 8px rgba(26, 79, 200, 0.08);
}

.dest-card:hover .dest-action {
  opacity: 1;
}

.dest-route {
  display: flex;
  align-items: center;
  gap: 6px;
}

.dest-city {
  font-weight: 600;
  font-size: 14px;
  color: #1a2744;
}

.dest-arrow {
  width: 16px;
  height: 16px;
  color: #94a3b8;
  flex-shrink: 0;
}

.dest-meta {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.dest-heat {
  font-size: 12px;
  color: #64748b;
}

.dest-action {
  font-size: 12px;
  color: #1a4fc8;
  font-weight: 600;
  opacity: 0;
  transition: opacity 0.15s;
}

/* Status Cards */
.status-cards {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 10px;
  margin-bottom: 16px;
}

.status-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  padding: 14px 10px;
  border-radius: 10px;
  border: 1px solid #e2e8f0;
  background: #f8fafc;
  text-align: center;
}

.status-card.highlight {
  border-color: #fbbf24;
  background: #fefce8;
}

.status-card.highlight .status-card-content strong {
  color: #d97706;
}

.status-card-icon {
  width: 36px;
  height: 36px;
  border-radius: 8px;
  background: #eff6ff;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #1a4fc8;
}

.status-card-icon svg {
  width: 18px;
  height: 18px;
}

.status-card-content {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.status-card-content strong {
  font-size: 20px;
  color: #1a4fc8;
  line-height: 1;
}

.status-card-content span {
  font-size: 11px;
  color: #64748b;
}

/* Quick Actions */
.quick-actions {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin-bottom: 16px;
}

.quick-action {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 14px;
  border-radius: 10px;
  border: 1px solid #e2e8f0;
  background: #fff;
  color: #475569;
  font-size: 14px;
  font-weight: 500;
  text-decoration: none;
  transition: border-color 0.15s, background 0.15s;
}

.quick-action svg {
  width: 18px;
  height: 18px;
  color: #64748b;
}

.quick-action:hover {
  border-color: #3b82f6;
  background: #f8fafc;
}

.quick-action.primary {
  background: #1a4fc8;
  border-color: #1a4fc8;
  color: #fff;
}

.quick-action.primary svg {
  color: #fff;
}

.quick-action.primary:hover {
  background: #2563eb;
}

.quick-action.warn {
  background: #fef3c7;
  border-color: #fcd34d;
  color: #92400e;
}

.quick-action.warn svg {
  color: #d97706;
}

/* Notification Card */
.notification-card {
  position: relative;
  padding-left: 16px;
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

@media (max-width: 1100px) {
  .home-main,
  .home-side {
    grid-column: span 12;
  }

  .status-cards {
    grid-template-columns: repeat(3, 1fr);
  }
}

/* ===== Toast Notification ===== */
.rail-toast {
  position: fixed;
  top: 80px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 9999;
  padding: 12px 24px;
  border-radius: 8px;
  font-size: 13px;
  font-weight: 600;
  animation: rail-toast-in 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.2);
  text-align: center;
  max-width: 90vw;
}

.rail-toast.toast-success {
  background: linear-gradient(145deg, #2e8bc0 0%, #1a5f7a 100%);
  color: #fff;
  border: 1px solid rgba(46, 139, 192, 0.4);
}

.rail-toast.toast-error {
  background: linear-gradient(145deg, #dc3545 0%, #a71d2a 100%);
  color: #fff;
  border: 1px solid rgba(220, 53, 69, 0.4);
}

@keyframes rail-toast-in {
  from {
    opacity: 0;
    transform: translateX(-50%) translateY(-20px);
  }
  to {
    opacity: 1;
    transform: translateX(-50%) translateY(0);
  }
}
</style>
