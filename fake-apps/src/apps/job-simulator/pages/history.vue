<template>
  <JobSimulatorLayout :current-page="currentPage">
    <main class="job-stage-layout">
      <section class="job-page-grid">
        <article class="job-panel history-main-panel">
          <header class="job-head">
            <div>
              <h2>Recent Activity</h2>
              <p>All applications, interviews, and communication changes are recorded here for your follow-up.</p>
            </div>
            <span class="job-pill">Total {{ store.actionHistory.length }} items</span>
          </header>

          <div v-if="store.actionHistory.length > 0" class="timeline-cards">
            <article
              v-for="item in store.actionHistory"
              :key="item.id"
              class="timeline-card"
              :data-testid="`job-history-${item.id}`"
            >
              <div class="timeline-top">
                <div>
                  <strong>{{ item.label }}</strong>
                  <span>{{ formatTime(item.at) }}</span>
                </div>
                <button
                  class="job-btn ghost"
                  :class="{ loading: isRestoring }"
                  data-testid="job-history-restore-btn"
                  :disabled="isRestoring"
                  type="button"
                  @click="restoreSnapshot(item.id)"
                >
                  <span v-if="isRestoring" class="btn-spinner" /> {{ isRestoring ? 'Restoring...' : 'Open This Record' }}
                </button>
              </div>
              <div class="timeline-meta">
                <span>Applications {{ item.summary.applicationCount }}</span>
                <span>Interviews {{ item.summary.interviewCount }}</span>
                <span>Offers {{ item.summary.offerCount }}</span>
                <span>Favorites {{ item.summary.favoriteCount }}</span>
              </div>
              <p>{{ item.summary.selectedApplicationTitle }}</p>
            </article>
          </div>
          <p v-else class="job-inline-note">No key milestones yet. Complete an action on any process page and it will be recorded here automatically.</p>
        </article>

        <aside class="job-panel history-side-panel">
          <h2>Continue Processing</h2>
          <p>{{ restoreHint }}</p>
          <div class="job-pill-row">
            <span class="job-pill">Current Stage {{ store.ui.activeTab || 'discover' }}</span>
            <span class="job-pill">Applications {{ store.stats.total }}</span>
            <span class="job-pill">Offer {{ store.stats.offerCount }}</span>
          </div>
          <div class="action-row">
            <RouterLink class="job-btn" :to="activeStagePath">Return to Current Stage</RouterLink>
            <RouterLink class="job-btn ghost" to="/apps/job-simulator">Restart Discovery</RouterLink>
          </div>
          <p v-if="feedback" class="job-inline-note">{{ feedback }}</p>
        </aside>
      </section>
    </main>
  </JobSimulatorLayout>
</template>

<script setup>
  import { computed, onMounted, ref } from 'vue'
  import { useRouter } from 'vue-router'
  import JobSimulatorLayout from '@/apps/job-simulator/components/JobSimulatorLayout.vue'
  import { enterJobStage, stagePath } from '@/apps/job-simulator/components/stageRuntime'
  import { useJobSimulatorStore } from '@/apps/job-simulator/stores/jobSimulator'
  import '@/apps/job-simulator/components/job-simulator-pages.css'

  const store = useJobSimulatorStore()
  const router = useRouter()
  const currentPage = 'history'
  const feedback = ref('')
  const isRestoring = ref(false)
  let restoreTimer = null

  const activeStagePath = computed(() => stagePath(store.ui.activeTab || 'discover'))
  const restoreHint = computed(() => {
    if (store.actionHistory.length === 0) return 'No recent progress yet. Complete an application or interview action to see it here.'
    return 'Opening a record will return you to the corresponding stage for continued processing.'
  })

  function formatTime (ts) {
    return new Date(ts).toLocaleString('en-US', { hour12: false })
  }

  function restoreSnapshot (snapshotId) {
    if (restoreTimer) return
    isRestoring.value = true
    restoreTimer = setTimeout(() => {
      const target = store.actionHistory.find(item => item.id === snapshotId)
      const ok = store.restoreAction(snapshotId)
      if (!ok) {
        feedback.value = 'Failed to go back, please retry.'
        isRestoring.value = false
        restoreTimer = null
        return
      }
      const tab = target?.state?.ui?.activeTab || store.ui.activeTab || 'discover'
      feedback.value = `Opened: ${target?.label || 'Recent Node'}`
      router.push(stagePath(tab))
      isRestoring.value = false
      restoreTimer = null
    }, 600)
  }

  onMounted(() => {
    enterJobStage(store, 'history')
  })
</script>

<style scoped>
.history-main-panel {
  grid-column: span 8;
}

.history-side-panel {
  grid-column: span 4;
}

.timeline-cards {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.timeline-card {
  border: 1px solid #d8e2ef;
  border-radius: 14px;
  padding: 12px;
  background: #fff;
}

.timeline-top {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 8px;
}

.timeline-top strong,
.timeline-top span {
  display: block;
}

.timeline-top span {
  color: #5f6f86;
  margin-top: 4px;
  font-size: 12px;
}

.timeline-meta {
  margin-top: 8px;
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  color: #4f6889;
  font-size: 12px;
}

.timeline-card p {
  margin: 8px 0 0;
}

.action-row {
  margin-top: 10px;
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

/* ===== Loading Spinner ===== */
.btn-spinner {
  display: inline-block;
  width: 14px;
  height: 14px;
  border: 2px solid rgba(255, 255, 255, 0.35);
  border-top-color: #fff;
  border-radius: 50%;
  animation: job-spin 0.7s linear infinite;
}

.job-btn.ghost .btn-spinner {
  border-color: rgba(30, 105, 255, 0.35);
  border-top-color: #1e69ff;
}

.job-btn.loading {
  position: relative;
  pointer-events: none;
}

.job-btn.loading::after {
  content: '';
  position: absolute;
  inset: 0;
  background: rgba(255, 255, 255, 0.12);
  border-radius: inherit;
}

@keyframes job-spin {
  to { transform: rotate(360deg); }
}

@media (max-width: 1080px) {
  .history-main-panel,
  .history-side-panel {
    grid-column: span 12;
  }
}
</style>
