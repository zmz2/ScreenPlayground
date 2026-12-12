<template>
  <section class="bit-page" data-testid="bit-history-page">
    <BitCanvasStageNav
      current="history"
      subtitle="Review key milestones and continue the current draft."
      title="Progress History"
    >
      <template #actions>
        <RouterLink class="bit-btn" to="/apps/bit-canvas/workspace">Back to Canvas</RouterLink>
      </template>
    </BitCanvasStageNav>

    <main class="bit-page-layout">
      <section class="bit-grid">
        <article class="bit-panel history-panel">
          <div class="bit-header-row">
            <div>
              <h2>Progress Milestones</h2>
              <p>Each save and export creates a milestone for easy recovery.</p>
            </div>
            <button class="bit-btn" type="button" @click="saveCheckpoint">Save Current Progress</button>
          </div>

          <div class="bit-list" data-testid="bit-history-list">
            <article
              v-for="(snapshot, index) in store.snapshots"
              :key="snapshot.id"
              class="bit-card history-card"
              :data-testid="`bit-history-card-${index}`"
            >
              <div>
                <strong>{{ snapshot.label }}</strong>
                <span>{{ snapshot.note }}</span>
                <small>{{ formatStamp(snapshot.createdAt) }}</small>
              </div>
              <button
                class="bit-btn"
                :data-testid="`bit-history-restore-${index}`"
                type="button"
                @click="restoreSnapshot(snapshot.id)"
              >
                Continue
              </button>
            </article>
            <div v-if="store.snapshots.length === 0" class="bit-empty">No milestones yet. Go to canvas and save once.</div>
          </div>

          <p v-if="feedback" class="bit-note">{{ feedback }}</p>
        </article>

        <aside class="bit-panel feed-panel">
          <h2>Activity Log</h2>
          <div class="bit-list">
            <article v-for="item in feedList" :key="item.id" class="bit-card">
              <strong>{{ item.title }}</strong>
              <span>{{ item.detail }}</span>
              <small>{{ item.when }}</small>
            </article>
            <div v-if="feedList.length === 0" class="bit-empty">No logs yet.</div>
          </div>
          <div class="action-row">
            <RouterLink class="bit-btn" to="/apps/bit-canvas/output">Check Export Page</RouterLink>
            <RouterLink class="bit-btn" to="/apps/bit-canvas/templates">Switch Preset</RouterLink>
          </div>
        </aside>
      </section>
    </main>
  </section>
</template>

<script setup>
  import { computed, onMounted, ref } from 'vue'
  import { useRouter } from 'vue-router'
  import BitCanvasStageNav from '@/apps/bit-canvas/components/BitCanvasStageNav.vue'
  import { ensureBitCanvasReady, formatStamp } from '@/apps/bit-canvas/components/stageRuntime'
  import { useBitCanvasStore } from '@/apps/bit-canvas/stores/bitCanvas'
  import '@/apps/bit-canvas/components/bit-canvas-pages.css'

  const router = useRouter()
  const store = useBitCanvasStore()
  const feedback = ref('')

  const feedList = computed(() => {
    return store.activityLog.slice(0, 16).map(item => ({
      id: item.id,
      title: item.title,
      detail: item.detail,
      when: formatStamp(item.createdAt),
    }))
  })

  function saveCheckpoint () {
    store.saveSnapshot(`Historical Progress ${store.snapshotCount + 1}`)
    feedback.value = 'New milestone saved.'
  }

  function restoreSnapshot (snapshotId) {
    const ok = store.restoreSnapshot(snapshotId)
    feedback.value = ok ? 'Milestone loaded. Returning to canvas.' : 'Read failed. Please retry.'
    if (ok) {
      router.push('/apps/bit-canvas/workspace')
    }
  }

  onMounted(async () => {
    await ensureBitCanvasReady(store)
  })
</script>

<style scoped>
.history-panel {
  grid-column: span 8;
}

.feed-panel {
  grid-column: span 4;
}

.history-card {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
}

.action-row {
  margin-top: 10px;
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

@media (max-width: 1080px) {
  .history-panel,
  .feed-panel {
    grid-column: span 12;
  }

  .history-card {
    flex-direction: column;
    align-items: flex-start;
  }
}
</style>
