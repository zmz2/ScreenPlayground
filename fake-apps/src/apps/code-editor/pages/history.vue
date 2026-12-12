<template>
  <v-container class="py-6" data-testid="code-editor-history-shell">
    <v-card class="history-summary pa-4 mb-5" elevation="2">
      <div class="d-flex flex-wrap align-center justify-between gap-3">
        <div>
          <div class="text-h5 font-weight-bold">What Changed Recently</div>
          <div class="text-body-2 summary-subtitle">View save and run feedback by time for easy comparison of changes.</div>
        </div>
        <div class="history-actions d-flex flex-wrap gap-2">
          <v-btn class="btn-ghost" @click="router.push('/apps/code-editor')">Back to Home</v-btn>
          <v-btn class="btn-primary" @click="router.push('/apps/code-editor/workspace')">Back to Editor</v-btn>
          <v-btn class="btn-secondary" @click="router.push('/apps/code-editor/preview')">Preview Output</v-btn>
        </div>
      </div>
      <div class="history-metrics d-flex flex-wrap gap-4 mt-3">
        <div class="metric">
          <div class="metric-label">Last Saved</div>
          <div class="metric-value">{{ lastSavedLabel }}</div>
        </div>
        <div class="metric">
          <div class="metric-label">Document</div>
          <div class="metric-value">{{ codeStore.doc.title || 'Untitled Document' }}</div>
        </div>
        <div class="metric">
          <div class="metric-label">Feedback Count</div>
          <div class="metric-value">{{ codeStore.logs.length }}</div>
        </div>
      </div>
    </v-card>

    <v-row dense>
      <v-col cols="12" lg="6">
        <v-card class="pa-4" elevation="1">
          <div class="text-subtitle-1 font-weight-medium mb-3">Save Time</div>
          <div v-if="codeStore.doc.updatedAt" class="history-line">
            <span class="history-label">Most Recent</span>
            <span class="history-value">{{ lastSavedLabel }}</span>
          </div>
          <div v-else class="text-body-2 text-medium-emphasis">No save has occurred yet. Please save once in the workspace.</div>
        </v-card>
      </v-col>
      <v-col cols="12" lg="6">
        <v-card class="pa-4" elevation="1">
          <div class="text-subtitle-1 font-weight-medium mb-3">Current Document Status</div>
          <div class="history-line">
            <span class="history-label">Language</span>
            <span class="history-value">{{ codeStore.language }}</span>
          </div>
          <div class="history-line">
            <span class="history-label">Lines/Characters</span>
            <span class="history-value">{{ codeStore.doc.stats.lines }} / {{ codeStore.doc.stats.chars }}</span>
          </div>
        </v-card>
      </v-col>
    </v-row>

    <v-card class="pa-4 mt-4 logs-card" elevation="1">
      <div class="text-subtitle-1 font-weight-medium mb-3">Run Feedback Records</div>
      <div v-if="codeStore.logs.length > 0" class="log-list">
        <div v-for="log in logsWithTime" :key="log.key" class="log-line">
          <span class="log-time">{{ log.time }}</span>
          <span class="log-type">[{{ log.type || 'info' }}]</span>
          <span class="log-message">{{ log.message }}</span>
        </div>
      </div>
      <div v-else class="text-body-2 text-medium-emphasis">No run feedback yet. Run once in the editor and it will be recorded here.</div>
    </v-card>
  </v-container>
</template>

<script setup>
  import { computed, onMounted } from 'vue'
  import { useRouter } from 'vue-router'
  import { useCodeStore } from '@/apps/code-editor/stores/code'
  import { eventBus } from '@/shared/controller'

  const router = useRouter()
  const codeStore = useCodeStore()

  onMounted(() => {
    eventBus.emit('apps:code-editor:view_history', { target: 'history' })
  })

  const lastSavedLabel = computed(() => {
    if (!codeStore.doc.updatedAt) return 'Not saved yet'
    return new Date(codeStore.doc.updatedAt).toLocaleString()
  })

  const logsWithTime = computed(() => {
    return [...codeStore.logs]
      .slice()
      .reverse()
      .map((log, index) => ({
        key: `${log.ts || index}-${log.message}`,
        time: log.ts ? new Date(log.ts).toLocaleTimeString() : '—',
        type: log.type,
        message: log.message,
      }))
  })
</script>

<style scoped>
/* Brand color system */
.history-summary {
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
.summary-subtitle {
  color: rgba(255, 255, 255, 0.85);
}
.preview-actions .v-btn,
.history-actions .v-btn {
  min-width: 110px;
}
.history-metrics {
  align-items: center;
}
.metric {
  min-width: 160px;
}
.metric-label {
  color: #94a3b8;
  font-size: 0.8rem;
}
.metric-value {
  font-weight: 600;
}
.history-line {
  display: flex;
  justify-content: space-between;
  padding: 0.35rem 0;
}
.history-label {
  color: #94a3b8;
}
.history-value {
  font-weight: 600;
}
.logs-card {
  min-height: 30vh;
}
.log-list {
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
}
.log-line {
  display: flex;
  gap: 0.4rem;
  align-items: baseline;
  font-size: 0.95rem;
}
.log-time {
  color: #94a3b8;
  min-width: 4.5rem;
}
.log-type {
  color: #cbd5f5;
  min-width: 3.5rem;
}
.log-message {
  flex: 1 1 auto;
  word-break: break-word;
}
</style>
