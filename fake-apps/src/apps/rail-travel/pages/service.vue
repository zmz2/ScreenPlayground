<template>
  <section class="rail-app-page" data-testid="rail-history-shell">
    <RailStageHeader
      current="service"
      subtitle="Centralized view of notifications, waitlist and processing records"
      title="Service Center"
    />

    <main class="rail-stage-layout">
      <section class="rail-page-grid">
        <article class="rail-panel service-main">
          <h2>Notification Center</h2>
          <p>Summary of payment, reschedule/refund and waitlist notifications</p>

          <div v-if="store.notificationDeck.length === 0" class="rail-empty">
            <p>No notifications</p>
            <p class="empty-hint">You will receive notifications after payment and reschedule/refund</p>
          </div>

          <div v-else class="rail-list">
            <article v-for="item in store.notificationDeck" :key="item.id" class="rail-card notification-card">
              <div class="notification-badge" :class="item.tone || 'info'" />
              <div class="title-row">
                <strong>{{ item.title }}</strong>
                <span>{{ item.time }}</span>
              </div>
              <p class="detail-row">{{ item.detail }}</p>
            </article>
          </div>

          <h3 class="sub-title">Waitlist Queue</h3>
          <div v-if="store.waitlistDeck.length === 0" class="rail-empty">
            <p>No waitlist items</p>
          </div>
          <div v-else class="rail-list">
            <article v-for="item in store.waitlistDeck" :key="item.id" class="rail-card">
              <div class="title-row">
                <strong>{{ item.trainNo }} {{ item.seatLabel }}</strong>
                <span class="status-tag">{{ item.status }}</span>
              </div>
              <p class="detail-row">{{ item.from }} → {{ item.to }}</p>
              <p class="detail-row">Queue {{ item.queueNo }} · Success rate {{ item.successRate }}</p>
              <div class="rail-button-row">
                <button class="rail-btn ghost" type="button" @click="joinWaitlist(item.id)">Advance Waitlist</button>
              </div>
            </article>
          </div>
        </article>

        <article class="rail-panel service-side">
          <h2>Recent Activity</h2>
          <p>Key operations are saved here for easy tracing</p>

          <div class="rail-button-row">
            <button class="rail-btn primary" data-testid="rail-restore-latest" type="button" @click="restoreLatest">
              Open Latest Record
            </button>
            <button class="rail-btn ghost" type="button" @click="createCheckpoint">Save Current Progress</button>
          </div>

          <p v-if="message" class="rail-message">{{ message }}</p>

          <div v-if="store.actionHistory.length === 0" class="rail-empty">
            <p>No archived records</p>
          </div>

          <div v-else class="rail-list history-list">
            <article v-for="entry in store.actionHistory" :key="entry.id" class="rail-card">
              <div class="title-row">
                <strong>{{ entry.title }}</strong>
                <span>{{ entry.createdAt }}</span>
              </div>
              <p class="detail-row">{{ entry.detail }}</p>
              <p class="detail-row">
                {{ paneLabel(entry.pane) }} · {{ entry.summary.trainNo }}
              </p>
              <div class="rail-button-row">
                <button class="rail-btn ghost" type="button" @click="restoreById(entry.id)">Open This Record</button>
              </div>
            </article>
          </div>

          <h3 class="sub-title">Recent Activity</h3>
          <ul v-if="store.activityFeed.length > 0" class="activity-list">
            <li v-for="item in store.activityFeed.slice(0, 8)" :key="item.id">
              <span class="activity-time">{{ item.time }}</span>
              <span class="activity-text">{{ item.text }}</span>
            </li>
          </ul>
          <div v-else class="rail-empty">
            <p>No activity records</p>
          </div>
        </article>
      </section>
    </main>
  </section>
</template>

<script setup>
  import { onMounted, ref } from 'vue'
  import { useRouter } from 'vue-router'
  import { railPathByPane } from '@/apps/rail-travel/components/navigation'
  import RailStageHeader from '@/apps/rail-travel/components/RailStageHeader.vue'
  import { useRailTravelStore } from '@/apps/rail-travel/stores/railTravel'
  import '@/apps/rail-travel/components/rail-travel-pages.css'

  const store = useRailTravelStore()
  const router = useRouter()
  const message = ref('')

  function paneLabel (pane) {
    return ({
      home: 'Home',
      search: 'Search',
      passengers: 'Passengers',
      checkout: 'Pending Payment',
      orders: 'Orders',
      service: 'Service',
    }[pane] || pane)
  }

  function createCheckpoint () {
    const ok = store.saveCheckpoint('service')
    message.value = ok ? 'Current progress saved.' : 'Failed to save. Please retry.'
  }

  function joinWaitlist (id) {
    const result = store.joinWaitlist(id)
    message.value = result.message
  }

  function restoreLatest () {
    const pane = store.restoreLatestAction()
    if (!pane) {
      message.value = 'No records available to open.'
      return
    }
    message.value = `Opened latest record, navigating to ${paneLabel(pane)}.`
    router.push(railPathByPane(pane))
  }

  function restoreById (id) {
    const pane = store.restoreAction(id)
    if (!pane) {
      message.value = 'Failed to restore. Please retry.'
      return
    }
    message.value = `Opened selected record, navigating to ${paneLabel(pane)}.`
    router.push(railPathByPane(pane))
  }

  onMounted(() => {
    store.prepareEntry()
    store.setActivePane('service')
  })
</script>

<style scoped>
.service-main {
  grid-column: span 7;
}

.service-side {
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

.sub-title {
  margin: 20px 0 10px;
  font-size: 15px;
  color: #475569;
  font-weight: 500;
}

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

.status-tag {
  font-size: 12px;
  padding: 2px 8px;
  border-radius: 4px;
  background: #fef3c7;
  color: #92400e;
}

.history-list {
  max-height: 400px;
  overflow-y: auto;
}

.activity-list {
  margin: 0;
  padding: 0;
  list-style: none;
  display: grid;
  gap: 8px;
}

.activity-list li {
  display: flex;
  gap: 10px;
  font-size: 13px;
  color: #475569;
  padding: 8px 0;
  border-bottom: 1px solid #f1f5f9;
}

.activity-time {
  color: #94a3b8;
  white-space: nowrap;
}

.activity-text {
  color: #475569;
}

@media (max-width: 1100px) {
  .service-main,
  .service-side {
    grid-column: span 12;
  }
}
</style>
