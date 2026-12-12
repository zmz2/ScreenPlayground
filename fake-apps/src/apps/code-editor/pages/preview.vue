<template>
  <v-container class="py-6" data-testid="code-editor-preview-shell">
    <v-card class="preview-focus pa-4 mb-5" elevation="2">
      <div class="focus-header d-flex flex-wrap justify-space-between gap-3">
        <div>
          <div class="text-h5 font-weight-bold">Preview Results</div>
          <div class="text-body-2">Check if the page and output are correct first, then decide if you need to continue editing.</div>
        </div>
        <div class="focus-top-actions d-flex flex-wrap gap-2">
          <v-btn class="btn-ghost" @click="router.push('/apps/code-editor')">Back to Home</v-btn>
          <v-btn class="btn-primary" @click="router.push('/apps/code-editor/workspace')">Continue Editing</v-btn>
          <v-btn class="btn-secondary" @click="handleRun">Run Now</v-btn>
        </div>
      </div>
      <div class="focus-metrics d-flex flex-wrap gap-3 mt-3">
        <div>
          <div class="metric-label">Current Instructions</div>
          <div class="metric-value">{{ taskStore.current.title || 'Instructions not loaded' }}</div>
        </div>
        <div>
          <div class="metric-label">Render Status</div>
          <div class="metric-value">{{ previewStatus }}</div>
        </div>
        <div>
          <div class="metric-label">Feedback Count</div>
          <div class="metric-value">{{ codeStore.logs.length }}</div>
        </div>
      </div>
      <div class="focus-chips d-flex flex-wrap gap-2 mt-2">
        <v-chip color="primary" size="small" variant="tonal">{{ previewLabel }}</v-chip>
      </div>
    </v-card>

    <v-row dense>
      <v-col cols="12" md="8">
        <v-card class="pa-4 preview-card" elevation="1">
          <div class="d-flex align-center justify-space-between mb-3">
            <div class="text-subtitle-1 font-weight-medium">Run Feedback</div>
            <v-chip color="primary" size="small" variant="tonal">{{ previewStatus }}</v-chip>
          </div>
          <div class="preview-area">
            <ConsolePane :logs="codeStore.logs" />
          </div>
        </v-card>
      </v-col>
      <v-col cols="12" md="4">
        <v-card class="pa-4 h-100" elevation="1">
          <div class="text-subtitle-1 font-weight-medium mb-2">Current Status</div>
          <div class="text-caption text-medium-emphasis mb-3">Save time, recent runs, and latest feedback are all here.</div>
          <div class="stat-row">
            <span class="stat-label">Document</span>
            <span class="stat-value">{{ codeStore.doc.title || 'Untitled Document' }}</span>
          </div>
          <div class="stat-row">
            <span class="stat-label">Language</span>
            <span class="stat-value">{{ codeStore.language }}</span>
          </div>
          <div class="stat-row">
            <span class="stat-label">Saved</span>
            <span class="stat-value">{{ lastSavedLabel }}</span>
          </div>
          <div class="stat-row">
            <span class="stat-label">Last Run</span>
            <span class="stat-value">{{ lastRunLabel }}</span>
          </div>
          <div class="stat-row">
            <span class="stat-label">Latest Info</span>
            <span class="stat-value">{{ latestLogMessage }}</span>
          </div>
          <v-divider class="my-4" />
          <div class="text-caption font-weight-medium mb-2">Recent Actions</div>
          <div v-if="recentLogs.length > 0" class="recent-list">
            <div v-for="log in recentLogs" :key="log.ts" class="recent-line">
              <span class="time">{{ formatTime(log.ts) }}</span>
              <span class="type">[{{ log.type || 'info' }}]</span>
              <span class="message">{{ log.message }}</span>
            </div>
          </div>
          <div v-else class="text-body-2 text-medium-emphasis">No run feedback yet.</div>
          <v-btn class="mt-4 btn-ghost" @click="router.push('/apps/code-editor/history')">View Save Records</v-btn>
        </v-card>
        <v-card class="pa-4 mt-4 rollback-card" elevation="1">
          <div class="text-subtitle-1 font-weight-medium mb-2">Want to Compare Recent Results?</div>
          <div class="text-body-2 text-medium-emphasis mb-3">
            Every save and run leaves a record, making it easy to compare what changed before and after.
          </div>
          <v-btn class="btn-secondary" @click="router.push('/apps/code-editor/history')">Open Recent Records</v-btn>
        </v-card>
      </v-col>
    </v-row>

    <v-card class="pa-4 mt-4 console-card" elevation="1">
      <div class="d-flex align-center justify-space-between mb-2">
        <div class="text-subtitle-1 font-weight-medium">Run Feedback</div>
        <div class="text-caption text-medium-emphasis">{{ codeStore.logs.length }} records</div>
      </div>
      <ConsolePane :logs="codeStore.logs" />
    </v-card>
  </v-container>
</template>

<script setup>
  import { computed, onMounted } from 'vue'
  import { useRouter } from 'vue-router'
  import ConsolePane from '@/apps/code-editor/components/ConsolePane.vue'
  import { fetchPairedTask } from '@/apps/code-editor/services/mockApi'
  import { useCodeStore } from '@/apps/code-editor/stores/code'
  import { useTaskStore } from '@/apps/code-editor/stores/task'

  const router = useRouter()
  const taskStore = useTaskStore()
  const codeStore = useCodeStore()

  const previewLabel = computed(() => (taskStore.current.title ? `Instructions: ${taskStore.current.title}` : 'Instructions not loaded'))
  const previewStatus = computed(() => (codeStore.logs.length > 0 ? 'Feedback ready' : 'Waiting to run'))
  const lastSavedLabel = computed(() => {
    if (!codeStore.doc.updatedAt) return 'Not saved yet'
    return new Date(codeStore.doc.updatedAt).toLocaleString()
  })

  const recentLogs = computed(() => {
    return [...codeStore.logs].slice(-3).reverse()
  })

  const lastRunLabel = computed(() => {
    if (codeStore.logs.length === 0) return 'Not run yet'
    const log = codeStore.logs.at(-1)
    return new Date(log.ts || Date.now()).toLocaleString()
  })

  const latestLogMessage = computed(() => {
    const log = codeStore.logs.at(-1)
    return log?.message || 'Please run once to generate feedback'
  })

  function formatTime (timestamp) {
    return new Date(timestamp).toLocaleTimeString()
  }

  async function ensureLoaded () {
    // Only fetch if no data at all - prevent overwriting user's edits
    if (taskStore.current.id || codeStore.doc.id) return
    const pair = await fetchPairedTask()
    if (pair?.task) taskStore.setTask(pair.task)
    if (pair?.doc) codeStore.setDoc(pair.doc)
  }

  async function handleRun () {
    await codeStore.run()
  }

  onMounted(async () => {
    await ensureLoaded()
  })
</script>

<style scoped>
/* Brand color system */
.preview-focus {
  border-radius: 1rem;
  background: linear-gradient(135deg, #1e3a5f, #2563eb);
  color: white;
  border-top: 3px solid #3b82f6;
}

/* Unified button system */
:deep(.btn-primary) {
  background: #3b82f6 !important;
  color: white !important;
  font-weight: 600;
}
:deep(.btn-primary:hover) {
  background: #2563eb !important;
}
:deep(.btn-secondary) {
  background: transparent !important;
  color: #3b82f6 !important;
  border: 1.5px solid #3b82f6 !important;
  font-weight: 600;
}
:deep(.btn-secondary:hover) {
  background: rgba(59, 130, 246, 0.08) !important;
}
:deep(.btn-ghost) {
  background: transparent !important;
  color: rgba(255, 255, 255, 0.8) !important;
  font-weight: 500;
}
:deep(.btn-ghost:hover) {
  color: white !important;
  background: rgba(255, 255, 255, 0.1) !important;
}
.focus-header {
  align-items: flex-start;
}
.summary-title {
  letter-spacing: 0.02em;
}
.summary-subtitle {
  color: rgba(255, 255, 255, 0.75);
}
.focus-top-actions .v-btn {
  min-width: 110px;
}
.focus-metrics {
  border-top: 1px solid rgba(255, 255, 255, 0.08);
  padding-top: 1rem;
}
.metric-label {
  color: #94a3b8;
  font-size: 0.8rem;
}
.metric-value {
  font-weight: 600;
}
.focus-chips {
  flex-wrap: wrap;
}
.preview-card {
  min-height: 60vh;
}
.preview-area {
  height: 60vh;
}
.stat-row {
  display: flex;
  justify-content: space-between;
  padding: 0.35rem 0;
}
.stat-label {
  color: #94a3b8;
}
.stat-value {
  font-weight: 600;
}
.recent-list {
  display: flex;
  flex-direction: column;
  gap: 0.45rem;
}
.recent-line {
  display: flex;
  gap: 0.4rem;
  align-items: baseline;
  font-size: 0.9rem;
}
.time {
  color: #94a3b8;
  min-width: 4.5rem;
}
.type {
  color: #cbd5f5;
  min-width: 3.5rem;
}
.message {
  flex: 1 1 auto;
  word-break: break-word;
}
.console-card {
  min-height: 24vh;
}
.console-card .console-pane {
  height: 18vh;
}
.rollback-card {
  border-radius: 1rem;
}
@media (max-width: 960px) {
  .focus-top-actions {
    width: 100%;
    justify-content: flex-start;
  }
}
</style>
