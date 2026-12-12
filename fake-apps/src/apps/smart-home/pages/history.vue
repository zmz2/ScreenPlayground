<template>
  <main class="history-page" data-testid="smart-home-history-root">
    <section class="page-header">
      <div>
        <p class="eyebrow">Recent Changes</p>
        <h1>What Just Changed at Home</h1>
        <p>Key recent changes are saved here, so you can continue from where you left off.</p>
      </div>
      <div class="header-actions">
        <button class="ghost-btn" data-testid="smart-home-save-checkpoint" type="button" @click="saveCheckpoint">
          Record Current State
        </button>
        <button class="ghost-btn" type="button" @click="router.push('/apps/smart-home')">Back to Home</button>
        <button
          class="ghost-btn"
          data-testid="smart-home-restore-latest"
          :disabled="store.actionHistory.length === 0"
          type="button"
          @click="restoreLatest"
        >
          Go Back One Step
        </button>
      </div>
    </section>

    <section class="summary-grid">
      <article class="summary-card">
        <p>Current Household</p>
        <strong>{{ store.sessionMeta.householdLabel || 'Unnamed Household' }}</strong>
        <span>{{ store.sessionMeta.sessionTag || 'Today\'s Profile' }}</span>
      </article>
      <article class="summary-card">
        <p>Recent Changes</p>
        <strong>{{ store.actionHistory.length }}</strong>
        <span>Returned to original state {{ store.restoredCount }} times</span>
      </article>
      <article class="summary-card">
        <p>Current State</p>
        <strong>{{ store.selectedRoom?.name || 'No Room Selected' }}</strong>
        <span>{{ store.unresolvedAlertCount }} Alerts · {{ store.devicesOnCount }} Devices On</span>
      </article>
    </section>

    <section class="history-list">
      <article v-if="store.actionHistory.length === 0" class="history-empty">
        No household activity yet. Go to Room Details, Rules page, or Alerts page and complete an action.
      </article>

      <article v-for="item in store.actionHistory" :key="item.id" class="history-card">
        <div class="card-head">
          <strong>{{ item.title }}</strong>
          <span>{{ item.createdAt }}</span>
        </div>
        <p>{{ item.detail }}</p>
        <div class="card-metrics">
          <span>{{ item.summary?.focusRoom || 'No Room Selected' }}</span>
          <span>{{ item.summary?.unresolvedAlerts || 0 }} Alerts</span>
          <span>{{ item.summary?.deviceOnCount || 0 }} Devices On</span>
          <span>{{ item.summary?.energyNow || 0 }} W</span>
        </div>
        <div class="card-actions">
          <button class="primary-btn" type="button" @click="restoreFrom(item.id)">Continue from Here</button>
          <button class="ghost-btn" type="button" @click="openRoute(item.route)">Open That Page</button>
        </div>
      </article>
    </section>
  </main>
</template>

<script setup>
  import { onMounted } from 'vue'
  import { onBeforeRouteLeave, useRouter } from 'vue-router'
  import { useSmartHomeStore } from '@/apps/smart-home/stores/smartHome'

  const router = useRouter()
  const store = useSmartHomeStore()

  function saveCheckpoint () {
    store.saveCheckpoint('history', '/apps/smart-home/history')
  }

  function restoreFrom (id = '') {
    const targetRoute = store.restoreAction(id)
    router.push(targetRoute || '/apps/smart-home')
  }

  function restoreLatest () {
    const targetRoute = store.restoreLatestAction()
    router.push(targetRoute || '/apps/smart-home')
  }

  function openRoute (route = '') {
    const target = String(route || '')
    if (!target) return
    router.push(target)
  }

  onMounted(async () => {
    if (!store.sessionActive || store.rooms.length === 0) await store.startSession()
    store.setCurrentPane('history')
  })

  onBeforeRouteLeave(to => {
    if (!String(to.path || '').startsWith('/apps/smart-home')) {
      store.endSession()
    }
  })
</script>

<style scoped>
.history-page {
  min-height: 100vh;
  padding: 24px;
  background: linear-gradient(180deg, #f6f3ef 0%, #eef4f2 100%);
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
  color: rgba(66, 83, 81, 0.7);
}

h1 {
  margin: 6px 0 0;
}

p {
  margin: 8px 0 0;
  color: rgba(40, 53, 52, 0.76);
  line-height: 1.5;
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
  border: 1px solid rgba(53, 72, 70, 0.14);
  background: rgba(255, 255, 255, 0.95);
  padding: 12px;
  display: grid;
  gap: 6px;
}

.summary-card strong {
  font-size: 1.14rem;
}

.summary-card span {
  color: rgba(44, 58, 56, 0.72);
}

.history-list {
  display: grid;
  gap: 10px;
}

.history-card,
.history-empty {
  border-radius: 16px;
  border: 1px solid rgba(53, 72, 70, 0.14);
  background: rgba(255, 255, 255, 0.95);
  box-shadow: 0 12px 28px rgba(24, 34, 33, 0.08);
  padding: 12px;
}

.card-head,
.card-metrics,
.card-actions {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
}

.card-head span {
  color: rgba(42, 58, 56, 0.66);
  font-size: 0.86rem;
}

.card-metrics {
  margin-top: 8px;
  color: rgba(44, 58, 56, 0.76);
  font-size: 0.88rem;
}

.card-actions {
  margin-top: 10px;
}

.primary-btn,
.ghost-btn {
  border: 0;
  border-radius: 999px;
  padding: 9px 13px;
  font: inherit;
  cursor: pointer;
}

.primary-btn {
  background: #2b6c63;
  color: #fff;
}

.ghost-btn {
  background: rgba(43, 108, 99, 0.12);
  color: #275c55;
}

@media (max-width: 900px) {
  .summary-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 640px) {
  .history-page {
    padding: 16px;
  }
}
</style>
