<template>
  <main class="alerts-page" data-testid="smart-home-alerts-root">
    <!-- Toast Notification -->
    <div v-if="toastText" class="smart-toast" :class="`toast-${toastType}`">
      <span>{{ toastText }}</span>
    </div>

    <section class="page-header">
      <div>
        <p class="eyebrow">Alert Queue</p>
        <h1>Alert Management</h1>
        <p>{{ store.unresolvedAlertCount }} pending alerts. Room and Device status will update accordingly after handling.</p>
      </div>
      <div class="header-actions">
        <button class="ghost-btn" type="button" @click="router.push('/apps/smart-home')">Back to Home</button>
        <button class="ghost-btn" type="button" @click="router.push('/apps/smart-home/automations')">View Rules</button>
      </div>
    </section>

    <section class="summary-grid">
      <article class="summary-card danger">
        <p>Pending</p>
        <strong data-testid="smart-alert-count">{{ store.unresolvedAlertCount }}</strong>
        <span>Room and home summary will update after handling</span>
      </article>
      <article class="summary-card">
        <p>Current Room</p>
        <strong>{{ selectedAlert?.roomName || 'Not selected' }}</strong>
        <span>{{ selectedAlert?.deviceName || 'Please select an alert' }}</span>
      </article>
      <article class="summary-card">
        <p>Suggested Action</p>
        <strong>{{ selectedAlert?.suggestion || 'Waiting to view current alert' }}</strong>
        <span>{{ store.offlineDeviceCount }} devices offline</span>
      </article>
    </section>

    <section class="main-grid">
      <article class="card list-card">
        <div class="section-head">
          <div>
            <p class="eyebrow">List</p>
            <h2>All Alerts by Time</h2>
          </div>
        </div>
        <div class="alert-list">
          <button
            v-for="alert in store.alerts"
            :key="alert.id"
            class="alert-item"
            :class="[alert.status, { active: alert.id === store.selectedAlertId }]"
            :data-testid="`smart-alert-card-${alert.id}`"
            type="button"
            @click="store.viewAlert(alert.id)"
          >
            <div class="item-top">
              <strong>{{ alert.title }}</strong>
              <span class="severity-badge" :class="`severity-${alert.severity?.toLowerCase()}`">{{ alert.severity }}</span>
            </div>
            <p>{{ alert.roomName }} · {{ alert.deviceName }}</p>
            <small>{{ alert.createdAt }} · {{ alert.status === 'resolved' ? 'Resolved' : 'Pending' }}</small>
          </button>
        </div>
      </article>

      <article class="card detail-card">
        <div class="section-head">
          <div>
            <p class="eyebrow">Details</p>
            <h2>{{ selectedAlert?.title || 'Please select an alert' }}</h2>
          </div>
          <button class="ghost-btn" type="button" @click="store.viewDeviceHealth()">Device Health Check</button>
        </div>
        <p class="detail-copy">{{ selectedAlert?.detail || 'Alert details will be displayed here.' }}</p>

        <div class="focus-grid">
          <article>
            <span>Room</span>
            <strong>{{ selectedAlert?.roomName || '--' }}</strong>
          </article>
          <article>
            <span>Device</span>
            <strong>{{ selectedAlert?.deviceName || '--' }}</strong>
          </article>
          <article>
            <span>Level</span>
            <strong>{{ selectedAlert?.severity || '--' }}</strong>
          </article>
        </div>

        <p v-if="selectedAlert?.suggestion" class="suggestion">Handling clue: {{ selectedAlert.suggestion }}</p>

        <div class="action-row">
          <button
            class="primary-btn"
            :class="{ resolving: resolving }"
            :data-testid="selectedAlert ? `smart-resolve-alert-${selectedAlert.id}` : 'smart-resolve-alert-empty'"
            :disabled="!selectedAlert || selectedAlert.status === 'resolved' || resolving"
            type="button"
            @click="handleResolveAlert"
          >
            <span v-if="resolving" class="btn-spinner" />
            <span v-else>{{ selectedAlert?.status === 'resolved' ? 'Resolved' : 'Mark as Resolved' }}</span>
          </button>
          <button class="ghost-btn" :disabled="!selectedAlert?.roomId" type="button" @click="selectedAlert?.roomId && jumpToRoom(selectedAlert.roomId)">
            Open Room Details
          </button>
          <button class="ghost-btn" type="button" @click="handleApplyRecommendation">Apply Energy-Saving Tip</button>
        </div>
      </article>
    </section>
  </main>
</template>

<script setup>
  import { computed, onMounted } from 'vue'
  import { onBeforeRouteLeave, useRouter } from 'vue-router'
  import { useSmartHomeStore } from '@/apps/smart-home/stores/smartHome'

  const router = useRouter()
  const store = useSmartHomeStore()
  const selectedAlert = computed(() => store.selectedAlert)
  const toastText = ref('')
  const toastType = ref('success')
  const resolving = ref(false)
  let toastTimer = null

  function showToast (message, type = 'success', duration = 2500) {
    if (toastTimer) clearTimeout(toastTimer)
    toastText.value = message
    toastType.value = type
    toastTimer = setTimeout(() => {
      toastText.value = ''
    }, duration)
  }

  function jumpToRoom (roomId = '') {
    store.selectRoom(roomId)
    router.push(`/apps/smart-home/room/${roomId}`)
  }

  async function handleResolveAlert () {
    if (!selectedAlert.value || resolving.value) return
    resolving.value = true
    await new Promise(resolve => setTimeout(resolve, 400))
    store.resolveAlert(selectedAlert.value.id)
    resolving.value = false
    showToast('Alert marked as resolved', 'success')
  }

  function handleApplyRecommendation () {
    if (!selectedAlert.value) return
    store.applyEnergyRecommendation()
    showToast('Energy-saving tip applied', 'success')
  }

  onMounted(async () => {
    if (!store.sessionActive || store.rooms.length === 0) await store.startSession()
    store.setCurrentPane('alerts')
  })

  onBeforeRouteLeave(to => {
    if (!String(to.path || '').startsWith('/apps/smart-home')) {
      store.endSession()
    }
  })
</script>

<style scoped>
.alerts-page {
  min-height: 100vh;
  padding: 24px;
  background: linear-gradient(180deg, #f8f4f2 0%, #f1f5f4 100%);
  display: grid;
  gap: 12px;
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 12px;
  flex-wrap: wrap;
}

.eyebrow {
  margin: 0;
  font-size: 0.72rem;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: rgba(118, 73, 63, 0.66);
}

h1,
h2 {
  margin: 6px 0 0;
}

p {
  margin: 8px 0 0;
  color: rgba(58, 41, 38, 0.76);
}

.header-actions {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.summary-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
}

.summary-card {
  border-radius: 14px;
  border: 1px solid rgba(119, 78, 67, 0.12);
  background: rgba(255, 255, 255, 0.95);
  padding: 12px;
  display: grid;
  gap: 6px;
}

.summary-card.danger {
  border-color: rgba(164, 79, 58, 0.3);
  background: rgba(255, 244, 240, 0.9);
}

.summary-card strong {
  font-size: 1.24rem;
}

.main-grid {
  display: grid;
  grid-template-columns: 0.95fr 1.05fr;
  gap: 10px;
}

.card {
  border-radius: 18px;
  border: 1px solid rgba(120, 76, 68, 0.14);
  background: rgba(255, 255, 255, 0.95);
  box-shadow: 0 14px 30px rgba(64, 37, 32, 0.08);
  padding: 14px;
}

.section-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 8px;
}

.alert-list {
  margin-top: 10px;
  display: grid;
  gap: 8px;
}

.alert-item {
  width: 100%;
  border-radius: 12px;
  border: 1px solid rgba(164, 79, 58, 0.12);
  background: rgba(255, 249, 247, 0.92);
  text-align: left;
  padding: 10px;
  cursor: pointer;
}

.alert-item.active {
  border-color: rgba(164, 79, 58, 0.42);
}

.alert-item.resolved {
  opacity: 0.72;
}

.item-top {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 8px;
}

.item-top span {
  border-radius: 999px;
  padding: 4px 8px;
  font-size: 0.82rem;
  font-weight: 700;
}

/* Elder-friendly: Alert severity more prominent */
.severity-badge {
  border-radius: 999px;
  padding: 5px 10px;
  font-size: 0.88rem;
  font-weight: 800;
  letter-spacing: 0.04em;
}

.severity-critical,
.severity-high {
  background: rgba(192, 57, 43, 0.16);
  color: #8e1f14;
  border: 1.5px solid rgba(192, 57, 43, 0.3);
}

.severity-medium {
  background: rgba(200, 124, 44, 0.16);
  color: #8a5a14;
  border: 1.5px solid rgba(200, 124, 44, 0.3);
}

.severity-low,
.severity-info {
  background: rgba(46, 139, 88, 0.14);
  color: #1f6f5f;
  border: 1.5px solid rgba(46, 139, 88, 0.25);
}

/* Anxious user: Handle button loading */
.resolving {
  opacity: 0.72;
  cursor: not-allowed;
}

.primary-btn:disabled {
  cursor: not-allowed;
}

.btn-spinner {
  display: inline-block;
  width: 13px;
  height: 13px;
  border: 2px solid rgba(255, 255, 255, 0.5);
  border-top-color: #fff;
  border-radius: 50%;
  animation: spin 0.65s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.alert-item p,
.alert-item small {
  margin: 6px 0 0;
  color: rgba(72, 52, 48, 0.72);
}

.detail-copy {
  margin-top: 10px;
}

.focus-grid {
  margin-top: 12px;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
}

.focus-grid article {
  border-radius: 12px;
  background: rgba(247, 249, 249, 0.9);
  border: 1px solid rgba(34, 76, 67, 0.12);
  padding: 10px;
}

.focus-grid span {
  display: block;
  font-size: 0.75rem;
  color: rgba(76, 54, 50, 0.68);
}

.focus-grid strong {
  display: block;
  margin-top: 4px;
}

.suggestion {
  margin-top: 12px;
  color: rgba(22, 47, 42, 0.8);
}

.action-row {
  margin-top: 12px;
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.primary-btn,
.ghost-btn {
  border: 0;
  border-radius: 999px;
  padding: 10px 14px;
  font: inherit;
  cursor: pointer;
}

.primary-btn {
  background: #a44f3a;
  color: #fff;
}

.ghost-btn {
  background: rgba(164, 79, 58, 0.1);
  color: #8e4533;
}

@media (max-width: 980px) {
  .summary-grid,
  .main-grid,
  .focus-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 640px) {
  .alerts-page {
    padding: 16px;
  }
}

/* ===== Toast Notification ===== */
.smart-toast {
  position: fixed;
  top: 80px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 9999;
  padding: 12px 24px;
  border-radius: 12px;
  font-size: 14px;
  font-weight: 600;
  animation: smart-toast-in 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.2);
  text-align: center;
  max-width: 90vw;
}

.toast-success {
  background: linear-gradient(145deg, #2e8bc0 0%, #1a5f7a 100%);
  color: #fff;
  border: 1px solid rgba(46, 139, 192, 0.4);
}

.toast-error {
  background: linear-gradient(145deg, #c0392b 0%, #962d22 100%);
  color: #fff;
  border: 1px solid rgba(192, 57, 43, 0.4);
}

@keyframes smart-toast-in {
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
