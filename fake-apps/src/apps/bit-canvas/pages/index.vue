<template>
  <section class="bit-page" data-testid="bit-projects-page">
    <!-- Toast Notification -->
    <div v-if="toastText" class="bit-toast" :class="`toast-${toastType}`">
      <span>{{ toastText }}</span>
    </div>

    <!-- 1. NEWBIE: Fixed top guide strip (non-overlay) -->
    <div v-if="showGuideStrip" class="bit-guide-strip">
      <div class="guide-strip-inner">
        <span class="guide-strip-icon">&#128444;</span>
        <div class="guide-strip-content">
          <strong>Pixel Canvas: New Project → Draw Frames → Add Animation → Export</strong>
          <small>Current Step: {{ currentGuideStep }} | Click project card to continue editing | History auto-saved</small>
        </div>
        <button class="guide-strip-btn" type="button" @click="dismissGuideStrip">Collapse</button>
      </div>
    </div>

    <!-- 2. ELDER: Current operation status bar (persistent, large text) -->
    <div class="bit-status-bar">
      <div class="status-item">
        <span class="status-label">Current Project</span>
        <span class="status-value">{{ currentProjectLabel }}</span>
      </div>
      <div class="status-divider" />
      <div class="status-item">
        <span class="status-label">Frames</span>
        <span class="status-value">{{ store.frameCount }} <span class="unit">frames</span></span>
      </div>
      <div class="status-divider" />
      <div class="status-item">
        <span class="status-label">Layers</span>
        <span class="status-value">{{ store.layerCount }} <span class="unit">layers</span></span>
      </div>
      <div class="status-divider" />
      <div class="status-item">
        <span class="status-label">Export</span>
        <span class="status-value">{{ store.exportCount }} <span class="unit">times</span></span>
      </div>
      <div class="status-divider" />
      <div class="status-item">
        <span class="status-label">Status</span>
        <span class="status-value">{{ store.statusText || 'Ready' }}</span>
      </div>
    </div>

    <BitCanvasStageNav
      current="projects"
      :subtitle="heroSubtitle"
      :title="heroTitle"
    />

    <main class="bit-page-layout">
      <section class="bit-grid">
        <article class="bit-panel projects-panel">
          <div class="bit-header-row">
            <div>
              <h2>Recent Projects</h2>
              <p>Click project name to continue editing, click open button to view details.</p>
            </div>
            <RouterLink class="bit-btn primary" data-testid="bit-open-workspace-btn" to="/apps/bit-canvas/workspace" @click.prevent="handleNewProject">
              <span v-if="isCreatingProject" class="btn-spinner-inline" />
              {{ isCreatingProject ? 'Redirecting...' : 'New Project' }}
            </RouterLink>
          </div>

          <div class="project-table">
            <header class="table-head">
              <span>Name</span>
              <span>Description</span>
              <span>Time</span>
            </header>
            <article
              v-for="(item, index) in recentProjects"
              :key="item.id"
              class="table-row clickable-row"
              :class="{ loading: isOpeningProject && openingProjectId === item.id, editing: editingProjectId === item.id }"
              :data-testid="`bit-recent-project-${index}`"
              @click="openProject(item.id)"
            >
              <input
                v-if="editingProjectId === item.id"
                v-model="editingProjectLabel"
                class="rename-input"
                type="text"
                @blur="commitRename(item.id)"
                @click.stop
                @keydown.enter="commitRename(item.id)"
                @keydown.esc="cancelRename"
              >
              <strong v-else>{{ item.label }}</strong>
              <span>{{ item.note }}</span>
              <small>{{ item.when }}</small>
              <div class="row-actions" @click.stop>
                <button class="action-btn rename-btn" title="Rename" type="button" @click="startRename(item.id, item.label)">
                  &#9998;
                </button>
                <button class="action-btn delete-btn" title="Delete" type="button" @click="confirmDelete(item.id, item.label)">
                  &#128465;
                </button>
              </div>
            </article>
            <div v-if="recentProjects.length === 0" class="bit-empty">No project records yet. Click "New Project" to start creating.</div>
          </div>

          <div class="project-actions">
            <RouterLink class="bit-btn" data-testid="bit-open-history-btn" to="/apps/bit-canvas/history" @click.prevent="handleNavToHistory">
              <span v-if="isNavToHistory" class="btn-spinner-inline" />
              {{ isNavToHistory ? 'Redirecting...' : 'View Progress' }}
            </RouterLink>
            <RouterLink class="bit-btn" data-testid="bit-open-output-btn" to="/apps/bit-canvas/output" @click.prevent="handleNavToOutput">
              <span v-if="isNavToOutput" class="btn-spinner-inline" />
              {{ isNavToOutput ? 'Redirecting...' : 'Go to Export' }}
            </RouterLink>
            <RouterLink class="bit-btn" data-testid="bit-open-templates-btn" to="/apps/bit-canvas/templates" @click.prevent="handleNavToTemplates">
              <span v-if="isNavToTemplates" class="btn-spinner-inline" />
              {{ isNavToTemplates ? 'Redirecting...' : 'Start from Template' }}
            </RouterLink>
          </div>
        </article>

        <aside class="bit-panel side-panel">
          <h2>Current Status</h2>
          <div class="bit-pill-row">
            <span class="bit-pill">{{ store.frameCount }} Frames</span>
            <span class="bit-pill">{{ store.layerCount }} Layers</span>
            <span class="bit-pill">Export {{ store.exportCount }} times</span>
          </div>
          <p>{{ store.statusText }}</p>

          <h3>Recent Exports</h3>
          <div class="bit-list">
            <article v-for="item in recentExports" :key="item.id" class="bit-card">
              <strong>{{ item.title }}</strong>
              <span>{{ item.detail }}</span>
              <small>{{ item.when }}</small>
            </article>
            <div v-if="recentExports.length === 0" class="bit-empty">No export records yet. After completing drawing, go to export page to check delivery size.</div>
          </div>
        </aside>
      </section>

      <div v-if="deletingProjectId" class="confirm-overlay" @click.self="deletingProjectId = null">
        <div class="confirm-dialog">
          <h3>Confirm Delete</h3>
          <p>Are you sure you want to delete project "{{ deletingProjectLabel }}"? This action cannot be undone.</p>
          <div class="confirm-actions">
            <button class="confirm-btn cancel" type="button" @click="deletingProjectId = null">Cancel</button>
            <button class="confirm-btn danger" type="button" @click="executeDelete">Confirm Delete</button>
          </div>
        </div>
      </div>
    </main>
  </section>
</template>

<script setup>
  import { computed, onMounted, ref } from 'vue'
  import { useRouter } from 'vue-router'
  import BitCanvasStageNav from '@/apps/bit-canvas/components/BitCanvasStageNav.vue'
  import { ensureBitCanvasReady, formatStamp } from '@/apps/bit-canvas/components/stageRuntime'
  import { useBitCanvasStore } from '@/apps/bit-canvas/stores/bitCanvas'
  import { eventBus } from '@/shared/controller'
  import '@/apps/bit-canvas/components/bit-canvas-pages.css'

  const router = useRouter()
  const store = useBitCanvasStore()
  const toastText = ref('')
  const toastType = ref('success')
  let toastTimer = null
  const editingProjectId = ref('')
  const editingProjectLabel = ref('')
  const deletingProjectId = ref('')
  const deletingProjectLabel = ref('')

  // 1. NEWBIE: Guide strip state
  const GUIDE_KEY = 'bit_guide_v1'
  const showGuideStrip = ref(false)

  const currentGuideStep = computed(() => {
    if (store.snapshots.length === 0) return 'Create Project'
    if (!store.currentSnapshot) return 'Select Project'
    return 'Continue Drawing'
  })

  function checkGuide () {
    try {
      showGuideStrip.value = !localStorage.getItem(GUIDE_KEY)
    } catch {
      showGuideStrip.value = false
    }
  }

  function dismissGuideStrip () {
    showGuideStrip.value = false
    try {
      localStorage.setItem(GUIDE_KEY, 'true')
    } catch {}
  }

  // 2. ELDER: Current project label
  const currentProjectLabel = computed(() => {
    const current = store.currentSnapshot
    return current?.label || 'No Project Selected'
  })

  // 3. ANXIOUS: Loading states for buttons
  const isOpeningProject = ref(false)
  const isCreatingProject = ref(false)
  const openingProjectId = ref(null)
  const isNavToHistory = ref(false)
  const isNavToOutput = ref(false)
  const isNavToTemplates = ref(false)

  function showToast (message, type = 'success', duration = 2500) {
    if (toastTimer) clearTimeout(toastTimer)
    toastText.value = message
    toastType.value = type
    toastTimer = setTimeout(() => {
      toastText.value = ''
    }, duration)
  }

  const heroTitle = computed(() => {
    const projectCount = store.snapshots.length
    const current = store.currentSnapshot
    const active = current?.label || 'Recent Projects'
    return projectCount
      ? `Continue working on ${active}`
      : 'Start a new draft first, then come back to organize projects'
  })

  const heroSubtitle = computed(() => {
    const projectCount = store.snapshots.length
    const layerCount = store.layerCount || 0
    const frameCount = store.frameCount || 0
    if (!projectCount) {
      return 'This area will show recent drawn drafts and export results.'
    }
    return `${frameCount} Frames · ${layerCount} Layers · ${store.exportCount || 0} Exports · Current ${store.statusText || 'Ready'}`
  })

  const recentProjects = computed(() => {
    return store.snapshots.slice(0, 8).map(item => ({
      id: item.id,
      label: item.label,
      note: item.note,
      when: formatStamp(item.createdAt),
    }))
  })

  const recentExports = computed(() => {
    return store.activityLog
      .filter(item => item.type === 'export')
      .slice(0, 4)
      .map(item => ({
        id: item.id,
        title: item.title,
        detail: item.detail,
        when: formatStamp(item.createdAt),
      }))
  })

  async function handleNewProject () {
    if (isCreatingProject.value) return
    isCreatingProject.value = true
    try {
      await new Promise(resolve => setTimeout(resolve, 150))
      router.push('/apps/bit-canvas/workspace')
    } finally {
      setTimeout(() => {
        isCreatingProject.value = false
      }, 300)
    }
  }

  async function handleNavToHistory () {
    if (isNavToHistory.value) return
    isNavToHistory.value = true
    try {
      await new Promise(resolve => setTimeout(resolve, 150))
      router.push('/apps/bit-canvas/history')
    } finally {
      setTimeout(() => {
        isNavToHistory.value = false
      }, 300)
    }
  }

  async function handleNavToOutput () {
    if (isNavToOutput.value) return
    isNavToOutput.value = true
    try {
      await new Promise(resolve => setTimeout(resolve, 150))
      router.push('/apps/bit-canvas/output')
    } finally {
      setTimeout(() => {
        isNavToOutput.value = false
      }, 300)
    }
  }

  async function handleNavToTemplates () {
    if (isNavToTemplates.value) return
    isNavToTemplates.value = true
    try {
      await new Promise(resolve => setTimeout(resolve, 150))
      router.push('/apps/bit-canvas/templates')
    } finally {
      setTimeout(() => {
        isNavToTemplates.value = false
      }, 300)
    }
  }

  async function openProject (snapshotId) {
    if (isOpeningProject.value) return
    isOpeningProject.value = true
    openingProjectId.value = snapshotId
    try {
      const snapshot = store.snapshots.find(s => s.id === snapshotId)
      store.restoreSnapshot(snapshotId)
      showToast(`Opened: ${snapshot?.label || 'Project'}`, 'success')
      await new Promise(resolve => setTimeout(resolve, 150))
      router.push('/apps/bit-canvas/workspace')
    } finally {
      setTimeout(() => {
        isOpeningProject.value = false
        openingProjectId.value = null
      }, 300)
    }
  }

  function startRename (snapshotId, label) {
    editingProjectId.value = snapshotId
    editingProjectLabel.value = label
  }

  function cancelRename () {
    editingProjectId.value = ''
    editingProjectLabel.value = ''
  }

  function commitRename (snapshotId) {
    if (!editingProjectId.value || !editingProjectLabel.value.trim()) {
      cancelRename()
      return
    }
    const newLabel = editingProjectLabel.value.trim()
    store.renameSnapshot(snapshotId, newLabel)
    showToast(`Renamed to: ${newLabel}`, 'success')
    cancelRename()
  }

  function confirmDelete (snapshotId, label) {
    deletingProjectId.value = snapshotId
    deletingProjectLabel.value = label
  }

  function executeDelete () {
    if (!deletingProjectId.value) return
    const label = deletingProjectLabel.value
    store.deleteSnapshot(deletingProjectId.value)
    showToast(`Deleted: ${label}`, 'warning')
    deletingProjectId.value = ''
    deletingProjectLabel.value = ''
  }

  onMounted(async () => {
    checkGuide()
    await ensureBitCanvasReady(store)
    eventBus.emit('apps:bit-canvas:view_home', {
      route: '/apps/bit-canvas',
    })
  })
</script>

<style scoped>
.projects-panel {
  grid-column: span 8;
}

.side-panel {
  grid-column: span 4;
}

.project-table {
  display: grid;
  gap: 8px;
}

.table-head,
.table-row {
  display: grid;
  grid-template-columns: 1.2fr 1.4fr 1fr;
  gap: 10px;
  align-items: center;
}

.clickable-row {
  cursor: pointer;
  transition: background 0.2s ease;
}

.clickable-row:hover {
  background: #1a2d42;
}

.table-row.loading {
  opacity: 0.7;
  pointer-events: none;
}

.table-row.loading::after {
  content: '';
  position: absolute;
  top: 50%;
  right: 12px;
  transform: translateY(-50%);
  width: 14px;
  height: 14px;
  border: 2px solid rgba(91, 99, 212, 0.3);
  border-top-color: #5b63d4;
  border-radius: 50%;
  animation: spin 0.7s linear infinite;
}

.table-row span,
.table-row small {
  color: #b0c4d8;
}

.project-actions,
.side-actions {
  margin-top: 12px;
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.table-head {
  color: #a0b8d0;
  font-size: 12px;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  padding: 0 4px;
}

.table-row {
  border: 1px solid #22303e;
  border-radius: 8px;
  background: #0b1118;
  padding: 9px;
}

.table-row span,
.table-row small {
  color: #b0c4d8;
}

.project-actions,
.side-actions {
  margin-top: 12px;
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

@media (max-width: 1100px) {
  .projects-panel,
  .side-panel {
    grid-column: span 12;
  }

  .table-head {
    display: none;
  }

  .table-row {
    grid-template-columns: 1fr;
  }
}

/* ===== NEWBIE: Guide Strip (Fixed Top, Non-overlay) ===== */
.bit-guide-strip {
  position: sticky;
  top: 0;
  z-index: 50;
  margin-bottom: 12px;
  border-radius: 12px;
  background: linear-gradient(135deg, #5b63d4 0%, #4745b0 100%);
  box-shadow: 0 4px 14px rgba(91, 99, 212, 0.3);
}

.guide-strip-inner {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 16px;
}

.guide-strip-icon {
  font-size: 22px;
  flex-shrink: 0;
}

.guide-strip-content {
  flex: 1;
}

.guide-strip-content strong {
  display: block;
  font-size: 15px;
  color: #ffffff;
  font-weight: 700;
}

.guide-strip-content small {
  display: block;
  font-size: 12px;
  color: rgba(255, 255, 255, 0.85);
  margin-top: 2px;
}

.guide-strip-btn {
  border: 1px solid rgba(255, 255, 255, 0.4);
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.15);
  color: #ffffff;
  padding: 6px 14px;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  flex-shrink: 0;
  min-height: 36px;
}

.guide-strip-btn:hover {
  background: rgba(255, 255, 255, 0.25);
}

/* ===== ELDER: Status Bar (Persistent Operation Context) ===== */
.bit-status-bar {
  position: sticky;
  top: 0;
  z-index: 40;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 20px;
  padding: 12px 20px;
  background: linear-gradient(135deg, rgba(30, 35, 55, 0.98) 0%, rgba(20, 25, 40, 0.95) 100%);
  border-radius: 12px;
  margin-bottom: 12px;
  border: 1px solid rgba(91, 99, 212, 0.3);
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.3);
  min-height: 60px;
}

.status-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
}

.status-label {
  font-size: 0.85rem;
  color: rgba(144, 164, 186, 0.9);
}

.status-value {
  font-size: 1.1rem;
  font-weight: 700;
  color: #e8f0ff;
}

.status-value .unit {
  font-size: 0.8rem;
  font-weight: 400;
  color: rgba(144, 164, 186, 0.8);
}

.status-divider {
  width: 1px;
  height: 32px;
  background: rgba(91, 99, 212, 0.4);
}

/* ===== ANXIOUS: Loading Spinner ===== */
.btn-spinner-inline {
  display: inline-block;
  width: 12px;
  height: 12px;
  border: 2px solid rgba(255, 255, 255, 0.4);
  border-top-color: #ffffff;
  border-radius: 50%;
  animation: spin 0.7s linear infinite;
  margin-right: 6px;
  vertical-align: middle;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

/* ===== Toast Notification ===== */
.bit-toast {
  position: fixed;
  top: 80px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 9999;
  padding: 12px 24px;
  border-radius: 8px;
  font-size: 13px;
  font-weight: 600;
  animation: bit-toast-in 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.3);
  text-align: center;
  max-width: 90vw;
}

.bit-toast.toast-success {
  background: linear-gradient(145deg, #5b63d4 0%, #4745b0 100%);
  color: #fff;
  border: 1px solid rgba(91, 99, 212, 0.4);
}

.bit-toast.toast-error {
  background: linear-gradient(145deg, #dc3545 0%, #a71d2a 100%);
  color: #fff;
  border: 1px solid rgba(220, 53, 69, 0.4);
}

@keyframes bit-toast-in {
  from {
    opacity: 0;
    transform: translateX(-50%) translateY(-20px);
  }
  to {
    opacity: 1;
    transform: translateX(-50%) translateY(0);
  }
}

.row-actions {
  display: flex;
  gap: 6px;
  justify-content: flex-end;
}

.action-btn {
  border: 0;
  border-radius: 6px;
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  font-size: 14px;
  transition: all 0.2s ease;
}

.action-btn.rename-btn {
  background: rgba(91, 99, 212, 0.15);
  color: #7b84d8;
}

.action-btn.rename-btn:hover {
  background: rgba(91, 99, 212, 0.3);
}

.action-btn.delete-btn {
  background: rgba(220, 53, 69, 0.15);
  color: #dc3545;
}

.action-btn.delete-btn:hover {
  background: rgba(220, 53, 69, 0.3);
}

.rename-input {
  border: 1px solid #5b63d4;
  border-radius: 6px;
  padding: 6px 8px;
  background: rgba(91, 99, 212, 0.1);
  color: #e8f0ff;
  font: inherit;
  font-size: 14px;
  width: 100%;
}

.rename-input:focus {
  outline: none;
  box-shadow: 0 0 0 2px rgba(91, 99, 212, 0.3);
}

.table-row.editing {
  background: rgba(91, 99, 212, 0.05);
}

.confirm-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.6);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
}

.confirm-dialog {
  background: #0b1118;
  border-radius: 16px;
  padding: 24px;
  max-width: 400px;
  width: 90vw;
  border: 1px solid rgba(220, 53, 69, 0.3);
}

.confirm-dialog h3 {
  margin: 0 0 12px;
  color: #dc3545;
  font-size: 18px;
}

.confirm-dialog p {
  margin: 0 0 20px;
  color: #b0c4d8;
  font-size: 14px;
}

.confirm-actions {
  display: flex;
  gap: 12px;
  justify-content: flex-end;
}

.confirm-btn {
  border: 0;
  border-radius: 10px;
  padding: 10px 20px;
  font: inherit;
  font-weight: 700;
  font-size: 14px;
  cursor: pointer;
  min-height: 44px;
}

.confirm-btn.cancel {
  background: rgba(255, 255, 255, 0.1);
  color: #b0c4d8;
}

.confirm-btn.danger {
  background: linear-gradient(135deg, #dc3545, #a71d2a);
  color: #fff;
}
</style>
