<template>
  <v-container class="py-6" data-testid="code-editor-workspace-shell">
    <v-card class="workspace-focus pa-4 mb-5" elevation="2">
      <div class="focus-row d-flex flex-wrap justify-space-between gap-4">
        <div class="focus-doc">
          <div class="text-h5 font-weight-bold">Current File</div>
          <div class="text-subtitle-1 mt-1">
            {{ codeStore.doc.title || 'Untitled Document' }} · {{ codeStore.language }}
          </div>
          <div class="focus-details d-flex flex-wrap gap-3 mt-3">
            <span>This Round's Goal: {{ taskStore.current.summary || 'Instructions will appear shortly' }}</span>
            <span>Lines {{ codeStore.doc.stats.lines }} · {{ codeStore.doc.stats.chars }} characters</span>
            <span>{{ stageLabel }}</span>
          </div>
        </div>
        <div class="focus-actions d-flex flex-wrap gap-2">
          <v-btn class="btn-primary" data-testid="workspace-run-combined" @click="handleRunAndPreview">
            Run and View Preview
          </v-btn>
          <v-btn class="btn-secondary" @click="onRun">Re-run Current Document</v-btn>
        </div>
      </div>
      <div class="focus-status d-flex flex-wrap gap-3 mt-4">
        <v-chip color="primary" size="small" variant="tonal">{{ statusContext }}</v-chip>
        <v-chip color="secondary" size="small" variant="tonal">{{ statusState }}</v-chip>
        <v-chip size="small" variant="outlined">{{ codeStore.logs.length }} feedback items</v-chip>
      </div>
    </v-card>

    <v-row class="workspace-grid" dense>
      <v-col cols="12" lg="4">
        <v-card class="pa-4" elevation="1">
          <div class="d-flex align-center justify-between mb-4">
            <div class="text-subtitle-1 font-weight-medium">Task Instructions</div>
            <v-btn class="btn-ghost" size="small" @click="router.push('/apps/code-editor')">Back to Entry</v-btn>
          </div>
          <TaskPanel :loading="loading" />
          <v-divider class="my-4" />
          <div class="text-subtitle-2 font-weight-medium mb-2">What You Can Do Now</div>
          <v-timeline dense>
            <v-timeline-item
              v-for="item in timelineItems"
              :key="item.id"
              class="timeline-item"
              :color="item.color"
              :icon="item.icon"
              small
            >
              <div class="timeline-title">{{ item.title }}</div>
              <div class="timeline-detail text-body-2 text-medium-emphasis">{{ item.detail }}</div>
            </v-timeline-item>
          </v-timeline>
          <div class="mt-4">
            <div class="text-caption text-medium-emphasis mb-2">Quick Actions</div>
            <div class="d-flex flex-wrap gap-2">
              <v-chip
                v-for="action in quickActions"
                :key="action.label"
                class="action-chip"
                size="small"
                @click="action.handler"
              >
                {{ action.label }}
              </v-chip>
            </div>
          </div>
        </v-card>
      </v-col>

      <v-col cols="12" lg="8">
        <v-card class="pa-4 code-frame" elevation="1">
          <div class="d-flex align-center justify-between flex-wrap gap-3 mb-3">
            <div>
              <div class="text-subtitle-1 font-weight-medium">Editor</div>
              <div class="text-caption text-medium-emphasis">Modify content here, then run to see results.</div>
            </div>
            <div class="text-caption text-medium-emphasis">
              Draft: {{ codeStore.doc.dirty ? 'Unsaved' : 'Synced' }} | Undo {{ codeStore.undoStack.length }} | Redo {{ codeStore.redoStack.length }}
            </div>
          </div>
          <Toolbar
            :can-run="canRun"
            :language="language"
            :languages="languages"
            :mode="codeStore.mode"
            @format="onFormat"
            @redo="onRedo"
            @run="onRun"
            @save="onSave"
            @set-language="onSetLanguage"
            @undo="onUndo"
            @toggle-mode="onToggleMode"
            @clear-logs="onClearLogs"
          />
          <div class="title-row d-flex align-center gap-2 mb-2">
            <v-text-field
              data-testid="code-editor-title-input"
              density="compact"
              hide-details
              label="Document Title"
              :model-value="codeStore.doc.title"
              style="max-width: 22rem"
              variant="outlined"
              @update:model-value="onSetTitle"
            />
          </div>
          <div class="code-editor-wrapper">
            <CodeEditor
              ref="codeEditorRef"
              v-model="content"
              :language="language"
            />
          </div>
        </v-card>
        <v-card class="console-card mt-4" elevation="1">
          <div class="d-flex align-center justify-between mb-2">
            <div class="text-subtitle-2 font-weight-medium">Run Feedback</div>
            <div class="text-caption text-medium-emphasis">{{ codeStore.logs.length }} records</div>
          </div>
          <ConsolePane :logs="codeStore.logs" />
        </v-card>
        <v-card class="pa-4 mt-4 revision-card" elevation="1">
          <div class="text-subtitle-2 font-weight-medium mb-3">Save & Run Status</div>
          <div class="revision-line">
            <span class="revision-label">Last Saved</span>
            <span class="revision-value">{{ lastSavedLabel }}</span>
          </div>
          <div class="revision-line">
            <span class="revision-label">Language</span>
            <span class="revision-value">{{ codeStore.language }}</span>
          </div>
          <div class="revision-line">
            <span class="revision-label">Feedback/Errors</span>
            <span class="revision-value">{{ errorLogs }} items </span>
          </div>
        </v-card>
      </v-col>
    </v-row>
  </v-container>
</template>

<script setup>
  import { computed, onMounted, ref } from 'vue'
  import { useRouter } from 'vue-router'
  import CodeEditor from '@/apps/code-editor/components/CodeEditor.vue'
  import ConsolePane from '@/apps/code-editor/components/ConsolePane.vue'
  import TaskPanel from '@/apps/code-editor/components/TaskPanel.vue'
  import Toolbar from '@/apps/code-editor/components/Toolbar.vue'
  import { fetchPairedTask } from '@/apps/code-editor/services/mockApi'
  import { useCodeStore } from '@/apps/code-editor/stores/code'
  import { useTaskStore } from '@/apps/code-editor/stores/task'

  const router = useRouter()
  const taskStore = useTaskStore()
  const codeStore = useCodeStore()
  const codeEditorRef = ref(null)
  const loading = ref(false)

  const content = computed({
    get: () => codeStore.doc.content,
    set: value => codeStore.setContent(value),
  })
  const language = computed(() => codeStore.language)
  // Only python, java, c, go are executable
  const canRun = computed(() => {
    const lang = (language.value || '').toLowerCase()
    return ['python', 'java', 'c', 'cpp', 'go'].some(l => lang.includes(l))
  })
  const languages = ['python', 'java', 'c', 'go', 'html']
  const title = computed({
    get: () => codeStore.doc.title,
    set: value => codeStore.setTitle(value),
  })

  const statusState = computed(() => (codeStore.doc.dirty ? 'Draft in progress' : 'Status synced'))
  const stageLabel = computed(() => {
    if (!taskStore.current.id) return 'Waiting for instructions'
    if (codeStore.doc.dirty) return 'Drafting'
    if (codeStore.logs.length > 0) return 'Output generated'
    return 'Preparing document'
  })
  const statusContext = computed(() => taskStore.current.title || 'Current instructions preparing')
  const progressPercent = computed(() => {
    const base = taskStore.current.id ? 30 : 10
    const logBonus = Math.min(40, codeStore.logs.length * 6)
    const docBonus = codeStore.doc.dirty ? 20 : 35
    return Math.min(100, base + logBonus + docBonus)
  })

  const timelineItems = computed(() => {
    const documentName = codeStore.doc.title || 'Untitled Document'
    return [
      {
        id: 'step-brief',
        title: 'What to change today',
        detail: taskStore.current.summary || 'Confirm this round\'s task first, then start editing.',
        color: 'primary',
        icon: 'mdi-bulletin-board',
      },
      {
        id: 'step-code',
        title: `Current document: ${documentName}`,
        detail: `Language: ${codeStore.language} · Line ${codeStore.doc.stats.lines}`,
        color: codeStore.doc.dirty ? 'warning' : 'success',
        icon: 'mdi-code-braces',
      },
      {
        id: 'step-verify',
        title: 'Run feedback',
        detail: codeStore.logs.length > 0
          ? 'Feedback available. You can go to the preview page to verify results.'
          : 'Not run yet. Click "Run and View Preview" to see results.',
        color: codeStore.logs.length > 0 ? 'success' : 'info',
        icon: 'mdi-play-circle-outline',
      },
    ]
  })

  const quickActions = computed(() => [
    {
      label: 'Save First',
      handler: () => onSave(),
    },
    {
      label: 'Run Now',
      handler: () => onRun(),
    },
    {
      label: 'Format Code',
      handler: () => onFormat(),
    },
  ])

  const lastSavedLabel = computed(() => {
    if (!codeStore.doc.updatedAt) return 'Not saved yet'
    return new Date(codeStore.doc.updatedAt).toLocaleString()
  })
  const errorLogs = computed(() => codeStore.logs.filter(log => log.type === 'error').length)

  function formatTime (timestamp) {
    return new Date(timestamp).toLocaleTimeString()
  }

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

  function onSave () {
    codeStore.save()
  }

  function onRun () {
    // Bug fix: sync Monaco content before running
    const editorInstance = codeEditorRef.value
    if (editorInstance?.editor) {
      const currentMonacoContent = editorInstance.editor.getValue()
      if (currentMonacoContent !== codeStore.doc.content) {
        codeStore.setContent(currentMonacoContent)
      }
    }
    codeStore.run()
  }

  function onUndo () {
    codeStore.undo()
  }

  function onRedo () {
    codeStore.redo()
  }

  function onFormat () {
    codeEditorRef.value?.format?.()
  }

  function onSetLanguage (value) {
    codeStore.setLanguage(value)
  }

  function onToggleMode () {
    codeStore.setMode(codeStore.mode === 'source' ? 'render' : 'source')
  }

  function onClearLogs () {
    codeStore.clearLogs()
  }

  function onSetTitle (value) {
    codeStore.setTitle(value)
  }

  async function handleRunAndPreview () {
    // Bug fix: ensure Monaco editor content is flushed to store before building preview
    // Monaco's onDidChangeModelContent fires synchronously, but we need to explicitly
    // trigger a content update to ensure doc.content is current
    const editorInstance = codeEditorRef.value
    if (editorInstance?.editor) {
      const currentMonacoContent = editorInstance.editor.getValue()
      if (currentMonacoContent !== codeStore.doc.content) {
        codeStore.setContent(currentMonacoContent)
      }
    }
    codeStore.updatePreview()
    router.push('/apps/code-editor/preview')
  }

  onMounted(async () => {
    if (taskStore.current.id && codeStore.doc.id) return
    await loadPair(false)
  })
</script>

<style scoped>
/* Brand color system */
.workspace-focus {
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
.focus-row {
  align-items: center;
}
.focus-doc .text-h5 {
  font-size: 1.5rem;
}
.focus-doc .text-subtitle-1 {
  color: rgba(255, 255, 255, 0.75);
}
.focus-details span {
  color: rgba(255, 255, 255, 0.8);
  font-size: 0.95rem;
}
.focus-actions .v-btn {
  min-width: 150px;
}
.focus-status {
  color: rgba(255, 255, 255, 0.85);
}
.workspace-grid {
  row-gap: 1rem;
}
.timeline-item {
  margin-bottom: 0.5rem;
}
.timeline-title {
  font-weight: 600;
}
.timeline-detail {
  line-height: 1.4;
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
.code-frame {
  min-height: 70vh;
}
.code-editor-wrapper {
  margin-top: 1rem;
  height: calc(60vh - 5rem);
}
.console-card {
  min-height: 18vh;
}
.console-card .console-pane {
  height: 14vh;
}
.revision-card .revision-line {
  display: flex;
  justify-content: space-between;
  padding: 0.35rem 0;
}
.revision-label {
  color: #94a3b8;
}
.revision-value {
  font-weight: 600;
}
@media (max-width: 960px) {
  .code-frame {
    min-height: 65vh;
  }
  .code-editor-wrapper {
    height: calc(55vh - 5rem);
  }
  .focus-actions {
    width: 100%;
    justify-content: flex-start;
  }
}
</style>
