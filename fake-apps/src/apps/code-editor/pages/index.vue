<template>
  <v-container class="py-6" data-testid="code-editor-home-shell">
    <v-card class="entry-card pa-5 mb-6" elevation="1">
      <div class="entry-header d-flex flex-wrap align-center justify-space-between gap-4">
        <div>
          <div class="entry-title">Continue This Code</div>
          <div class="entry-subtitle">
            Edit the current document first, then view the page result; review recent changes anytime when needed.
          </div>
        </div>
        <div class="entry-actions d-flex flex-wrap gap-3">
          <v-btn
            class="btn-primary"
            data-testid="code-editor-entry-workspace"
            large
            @click="router.push('/apps/code-editor/workspace')"
          >
            Open Editor
          </v-btn>
        </div>
      </div>
      <v-progress-linear class="mt-4" color="primary" height="6" :value="progressPercent" />
      <div class="entry-notes d-flex flex-wrap gap-2 mt-3">
        <v-chip color="secondary" size="small" variant="tonal">{{ stageLabel }}</v-chip>
        <v-chip size="small" variant="outlined">{{ task.value?.summary || 'Current instructions preparing' }}</v-chip>
        <v-chip size="small" variant="outlined">Language: {{ codeStore.language }}</v-chip>
      </div>
    </v-card>

    <v-row class="mb-4" dense>
      <v-col cols="12" md="7">
        <v-card class="pa-4" elevation="1">
          <div class="text-subtitle-1 font-weight-medium mb-3">What to Deliver This Time</div>
          <div class="entry-detail-row">
            <span class="label">Task</span>
            <span class="value">{{ task.value?.title || 'Instructions not loaded yet' }}</span>
          </div>
          <div class="entry-detail-row">
            <span class="label">Goal</span>
            <span class="value">{{ task.value?.summary || 'Please sync instructions first' }}</span>
          </div>
          <div class="entry-detail-row">
            <span class="label">Current Document</span>
            <span class="value">{{ codeStore.doc.stats.lines }} lines · {{ codeStore.doc.stats.chars }} characters</span>
          </div>
          <div class="entry-detail-row">
            <span class="label">Last Saved</span>
            <span class="value">{{ lastSavedLabel }}</span>
          </div>
        </v-card>
      </v-col>
      <v-col cols="12" md="5">
        <v-card class="pa-4" elevation="1">
          <div class="text-subtitle-1 font-weight-medium mb-2">Recent Run Feedback</div>
          <div v-if="recentLogs.length > 0" class="log-list">
            <div v-for="log in recentLogs" :key="log.ts" class="log-row">
              <span class="log-time">{{ formatTime(log.ts) }}</span>
              <span class="log-type">[{{ log.type || 'info' }}]</span>
              <span class="log-message">{{ log.message }}</span>
            </div>
          </div>
          <div v-else class="text-body-2 text-medium-emphasis">No run feedback yet. Run once in the editor and it will appear.</div>
        </v-card>
      </v-col>
    </v-row>

    <v-row dense>
      <v-col cols="12" md="4">
        <v-card class="pa-4" elevation="1">
          <div class="text-subtitle-1 font-weight-medium mb-2">What You Can Do Now</div>
          <div class="starter-list">
            <div v-for="(item, idx) in starterItems" :key="item" class="starter-item">
              <span class="starter-index">{{ idx + 1 }}</span>
              <span class="starter-text">{{ item }}</span>
            </div>
          </div>
        </v-card>
      </v-col>
      <v-col cols="12" md="8">
        <v-card class="pa-4" elevation="1">
          <div class="d-flex align-center justify-space-between mb-3">
            <div class="text-subtitle-1 font-weight-medium">Quick Entry</div>
            <v-btn class="btn-ghost" size="small" @click="router.push('/apps/code-editor/workspace')">Open Editor</v-btn>
          </div>
          <div class="next-actions">
            <v-chip
              v-for="action in quickActions"
              :key="action.label"
              class="action-chip"
              :data-testid="action.testid"
              size="small"
              @click="handleQuickAction(action)"
            >
              {{ action.label }}
            </v-chip>
          </div>
        </v-card>
      </v-col>
    </v-row>
  </v-container>
</template>

<script setup>
  import { computed, onMounted, ref } from 'vue'
  import { useRouter } from 'vue-router'
  import { fetchPairedTask } from '@/apps/code-editor/services/mockApi'
  import { useCodeStore } from '@/apps/code-editor/stores/code'
  import { useTaskStore } from '@/apps/code-editor/stores/task'

  const router = useRouter()
  const taskStore = useTaskStore()
  const codeStore = useCodeStore()
  const loading = ref(false)

  const task = computed(() => taskStore.current || { title: '', summary: '' })

  const progressPercent = computed(() => {
    const base = taskStore.current.id ? 40 : 20
    const logs = Math.min(40, codeStore.logs.length * 6)
    const dirtyBonus = codeStore.doc.dirty ? 15 : 25
    return Math.min(100, base + logs + dirtyBonus)
  })

  const stageLabel = computed(() => {
    if (!taskStore.current.id) return 'Waiting for content'
    if (codeStore.doc.dirty) return 'Draft ready'
    if (codeStore.logs.length > 0) return 'Output generated'
    return 'Document syncing'
  })

  const lastSavedLabel = computed(() => {
    if (!codeStore.doc.updatedAt) return 'Not saved yet'
    return new Date(codeStore.doc.updatedAt).toLocaleString()
  })

  const recentLogs = computed(() => {
    return [...codeStore.logs].slice(-4).reverse()
  })

  const starterItems = computed(() => {
    const items = []
    if (taskStore.current.id) {
      items.push(`Task goal: ${taskStore.current.summary || 'Complete page interactions and pass basic validation.'}`)
    } else {
      items.push('Click "Refresh Task Instructions" to get this round\'s changes.')
    }
    if (codeStore.doc.dirty) {
      items.push('Current document has unsaved changes. Recommend saving before continuing.')
    } else {
      items.push('Current document is synced. You can run directly to see the result.')
    }
    if (codeStore.logs.length === 0) {
      items.push('No run feedback yet. Run once before going to the preview page.')
    } else {
      items.push('Run feedback is ready. You can go directly to the preview page to verify.')
    }
    return items
  })

  const quickActions = computed(() => [
    {
      label: 'Refresh Task Instructions',
      testid: 'code-editor-refresh-task',
      handler: () => loadPair(true),
    },
    {
      label: 'Save Current Document',
      testid: 'code-editor-save-doc',
      handler: () => codeStore.save(),
    },
    {
      label: 'Open Recent History',
      testid: 'code-editor-open-history',
      handler: () => router.push('/apps/code-editor/history'),
    },
  ])

  async function loadPair (force = false) {
    if (!force && taskStore.current.id && codeStore.doc.id) return
    loading.value = true
    try {
      const pair = await fetchPairedTask()
      if (pair?.task) taskStore.setTask(pair.task)
      if (pair?.doc) codeStore.setDoc(pair.doc)
    } finally {
      loading.value = false
    }
  }

  function handleQuickAction (action) {
    action.handler()
  }

  function formatTime (timestamp) {
    return new Date(timestamp).toLocaleTimeString()
  }

  onMounted(() => {
    loadPair()
  })
</script>

<style scoped>
/* Brand color system */
.entry-card {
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
.entry-title {
  font-size: 2rem;
  font-weight: 700;
}
.entry-subtitle {
  margin-top: 0.35rem;
  color: rgba(255, 255, 255, 0.8);
  line-height: 1.4;
}
.entry-actions .v-btn {
  min-width: 180px;
}
.entry-notes {
  color: rgba(255, 255, 255, 0.9);
}
.entry-detail-row {
  display: flex;
  justify-content: space-between;
  margin-bottom: 0.75rem;
}
.entry-detail-row .label {
  color: #94a3b8;
  font-size: 0.85rem;
}
.entry-detail-row .value {
  font-weight: 600;
}
.log-list {
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
}
.log-row {
  display: flex;
  gap: 0.4rem;
  align-items: baseline;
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
.starter-list {
  display: grid;
  gap: 0.7rem;
}
.starter-item {
  display: flex;
  gap: 0.6rem;
  align-items: flex-start;
}
.starter-index {
  width: 1.35rem;
  height: 1.35rem;
  border-radius: 999px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: rgba(37, 99, 235, 0.12);
  color: #1d4ed8;
  font-size: 0.8rem;
  font-weight: 700;
}
.starter-text {
  color: #334155;
  line-height: 1.45;
  font-size: 0.92rem;
}
.next-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}
.action-chip {
  cursor: pointer;
  border: 1px solid #3b82f6 !important;
  color: #3b82f6 !important;
  background: transparent !important;
  font-weight: 500;
}
.action-chip:hover {
  background: rgba(59, 130, 246, 0.1) !important;
}
@media (max-width: 960px) {
  .entry-header {
    flex-direction: column;
    align-items: flex-start;
  }
  .entry-actions {
    width: 100%;
    justify-content: flex-start;
  }
}
</style>
