<template>
  <section class="history-shell" data-testid="city-history-shell" :style="pageVars">
    <header class="history-header">
      <div>
        <p class="eyebrow">Recent Fragments</p>
        <h1>Footprint Records</h1>
        <p>Recently edited places and routes will stay here for easy review.</p>
      </div>
      <div class="header-actions">
        <button data-testid="city-history-back-home" type="button" @click="router.push('/apps/soul-leather')">Back to fragment list</button>
        <button data-testid="city-history-restore-latest" type="button" @click="restoreLatest">Open latest record</button>
      </div>
    </header>

    <section class="history-actions-bar">
      <p class="eyebrow">VISIT HISTORY TOOLS</p>
      <div class="action-buttons">
        <button data-testid="city-history-nav-visit-history" type="button" @click="store.navigateToVisitHistory()">Navigate to visit history</button>
        <button data-testid="city-history-sort-visits" type="button" @click="store.sortVisitsByDate()">Sort visits by date</button>
        <button data-testid="city-history-open-recent" type="button" @click="openMostRecent">Open most recent visit</button>
      </div>
    </section>

    <section class="history-stats">
      <article>
        <span>Record count</span>
        <strong data-testid="city-history-count">{{ store.actionHistory.length }}</strong>
      </article>
      <article>
        <span>Last update</span>
        <strong>{{ store.activityFeed[0]?.time || 'Just opened' }}</strong>
      </article>
      <article>
        <span>Current theme</span>
        <strong>{{ store.sessionMeta.batchLabel }}</strong>
      </article>
    </section>

    <section class="history-list">
      <article v-if="store.actionHistory.length === 0" class="history-card empty">
        <h2>No footprints to review yet</h2>
        <p>Complete an edit or addition in the fragment list, and records will appear here.</p>
      </article>

      <article v-for="entry in store.actionHistory" :key="entry.id" class="history-card">
        <div class="card-head">
          <p class="eyebrow">{{ reasonLabel(entry.reason) }}</p>
          <span>{{ entry.createdAt }}</span>
        </div>
        <h2>{{ entry.title }}</h2>
        <p>{{ entry.detail }}</p>
        <div class="summary-row">
          <span>Total check-ins {{ entry.summary.totalCount }}</span>
          <span>Wishlist {{ entry.summary.wishlistCount }}</span>
          <span>Main route {{ entry.summary.featuredRoute }}</span>
        </div>
        <footer>
          <small>{{ entry.route || '/apps/soul-leather' }}</small>
          <button type="button" @click="restoreEntry(entry.id)">Open page from that time</button>
        </footer>
      </article>
    </section>
  </section>
</template>

<script setup>
  import { computed, onMounted } from 'vue'
  import { onBeforeRouteLeave, useRouter } from 'vue-router'
  import { useSoulLeatherStore } from '@/apps/soul-leather/stores/soulLeather'

  const router = useRouter()
  const store = useSoulLeatherStore()

  const pageVars = computed(() => ({
    '--city-accent': store.sessionMeta.accent || '#c46f43',
    '--city-ink': store.sessionMeta.ink || '#4a352b',
  }))

  onMounted(async () => {
    await store.startSession()
    store.markHistoryViewed()
  })

  onBeforeRouteLeave(to => {
    if (!String(to.path || '').startsWith('/apps/soul-leather')) {
      store.endSession()
    }
  })

  function reasonLabel (reason = '') {
    if (reason === 'manual-checkpoint') return 'Manual Record'
    if (reason === 'convert-wishlist') return 'Wish Fulfilled'
    if (reason === 'update-record') return 'Edit Record'
    if (reason === 'pin-route') return 'Pin Route'
    if (reason === 'add-record') return 'Add Check-in'
    if (reason === 'delete-record') return 'Delete Record'
    return 'Status Record'
  }

  function restoreLatest () {
    const targetRoute = store.restoreLatestAction() || '/apps/soul-leather'
    router.push(targetRoute)
  }

  function openMostRecent () {
    store.openMostRecentVisit()
  }

  function restoreEntry (snapshotId = '') {
    const targetRoute = store.restoreAction(snapshotId) || '/apps/soul-leather'
    router.push(targetRoute)
  }
</script>

<style scoped>
.history-shell {
  min-height: 100%;
  padding: 22px;
  color: var(--city-ink);
  background:
    radial-gradient(circle at 12% 18%, color-mix(in srgb, var(--city-accent) 20%, transparent), transparent 48%),
    linear-gradient(145deg, #f3e5cb 0%, #efe0c4 45%, #e6d8be 100%);
}

.history-header,
.history-stats article,
.history-card {
  border-radius: 26px;
  background: rgba(255, 252, 246, 0.9);
  box-shadow: 0 18px 32px rgba(84, 57, 33, 0.14);
}

.history-header,
.header-actions,
.history-stats,
.card-head,
.summary-row,
footer {
  display: flex;
}

.history-header {
  justify-content: space-between;
  gap: 18px;
  padding: 24px;
}

.eyebrow {
  margin: 0;
  font-size: 0.76rem;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  color: rgba(78, 54, 35, 0.72);
}

h1,
h2,
p {
  margin: 0;
}

.header-actions {
  gap: 10px;
  align-content: start;
  flex-wrap: wrap;
}

.header-actions button,
footer button {
  border: none;
  border-radius: 999px;
  cursor: pointer;
  padding: 10px 14px;
  color: #fff7eb;
  background: linear-gradient(135deg, var(--city-accent), color-mix(in srgb, var(--city-accent) 58%, #7c4e2c 42%));
}

.history-stats {
  margin-top: 16px;
  gap: 12px;
}

.history-actions-bar {
  margin-top: 16px;
  padding: 18px 24px;
  border-radius: 26px;
  background: rgba(255, 252, 246, 0.9);
  box-shadow: 0 18px 32px rgba(84, 57, 33, 0.14);
}

.history-actions-bar .eyebrow {
  margin: 0 0 10px;
}

.action-buttons {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.action-buttons button {
  border: none;
  border-radius: 999px;
  cursor: pointer;
  padding: 10px 16px;
  font-weight: 600;
  color: #fff7eb;
  background: linear-gradient(135deg, var(--city-accent), color-mix(in srgb, var(--city-accent) 58%, #7c4e2c 42%));
}

.history-stats article {
  flex: 1;
  padding: 16px;
  display: grid;
  gap: 6px;
}

.history-list {
  margin-top: 16px;
  display: grid;
  gap: 12px;
}

.history-card {
  padding: 18px;
  display: grid;
  gap: 10px;
}

.history-card.empty {
  text-align: center;
}

.card-head,
footer {
  justify-content: space-between;
  align-items: center;
  gap: 10px;
}

.summary-row {
  flex-wrap: wrap;
  gap: 8px;
}

.summary-row span {
  border-radius: 999px;
  padding: 6px 10px;
  background: rgba(82, 58, 40, 0.08);
}

footer small {
  color: rgba(74, 52, 36, 0.7);
}

@media (max-width: 900px) {
  .history-header,
  .history-stats {
    flex-direction: column;
  }
}
</style>
