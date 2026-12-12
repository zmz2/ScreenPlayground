<script setup>
  import { computed, onMounted, ref } from 'vue'
  import { useRoute, useRouter } from 'vue-router'
  import { useIncidentCommandStore } from '../stores/incidentCommand'

  const router = useRouter()
  const route = useRoute()
  const store = useIncidentCommandStore()

  const isLoaded = ref(false)
  const leftPanelCollapsed = ref(false)
  const rightPanelExpanded = ref(false)
  const commandInput = ref('')
  const commandFeedback = ref([])

  const navMap = {
    Overview: '/apps/incident-command',
    Events: '/apps/incident-command/events',
    Dispatch: '/apps/incident-command/dispatch',
    Coordination: '/apps/incident-command/collaboration',
    Shifts: '/apps/incident-command/shifts',
    Playbooks: '/apps/incident-command/runbooks',
  }

  const reverseNavMap = Object.fromEntries(
    Object.entries(navMap).map(([k, v]) => [v, k]),
  )

  const activeTab = computed(() => {
    const path = route.path
    return reverseNavMap[path] || 'Overview'
  })

  onMounted(() => {
    store.bootstrap()
    isLoaded.value = true
    store.recordAction('System', 'Initialized Emergency Command Workstation')
  })

  const navItems = computed(() => [
    { id: 'Overview', label: 'Overview', icon: '◉' },
    { id: 'Events', label: 'Event Management', icon: '⚠' },
    { id: 'Dispatch', label: 'Dispatch Plan', icon: '◈' },
    { id: 'Coordination', label: 'Cross-department Coordination', icon: '⬡' },
    { id: 'Shifts', label: 'Shift Handover', icon: '◷' },
    { id: 'Playbooks', label: 'Playbook Manual', icon: '◫' },
  ])

  const recentTimeline = computed(() => {
    return store.operationTimeline.slice(-5).reverse()
  })

  const alertCount = computed(() => {
    const tasks = store.collaboration?.tasks || []
    return tasks.filter(t => t.status === 'pending' || t.status === 'pending').length
  })

  function selectTab (id) {
    const path = navMap[id]
    if (path) {
      router.push(path)
    }
    const tabName = {
      Overview: 'Overview',
      Events: 'Event Management',
      Dispatch: 'Dispatch Plan',
      Coordination: 'Cross-dept Coordination',
      Shifts: 'Shift Handover',
      Playbooks: 'Playbook Manual',
    }[id] || id
    store.selectEvent(store.selectedEventId)
    import('@/shared/controller').then(m => {
      m.eventBus.emit('apps:incident-command:view_tab', { tab: id, label: tabName })
    })
  }

  function selectEvent (id) {
    store.selectEvent(id)
  }

  function resetDemo () {
    store.resetDemo()
    router.push('/apps/incident-command')
    commandFeedback.value = ['Demo data has been reset']
  }

  function executeCommand () {
    const cmd = commandInput.value.trim()
    if (!cmd) return
    const lower = cmd.toLowerCase()
    let result = ''

    if (lower.includes('upgrade') || lower.includes('up') || lower.includes('p0') || lower.includes('p1')) {
      const evt = store.events.find(e => e.id === store.selectedEventId)
      if (evt && evt.grade > 1) {
        store.applyGradeAdjustment(evt.id, 1, 'Global Command: Upgrade')
        result = `Upgraded "${evt.title}" to P1`
      } else {
        result = 'Event is already at highest level'
      }
    } else if (lower.includes('playbook') || lower.includes('load')) {
      if (store.runbooks.length > 0) {
        store.loadRunbookIntoDispatch(store.runbooks[0].id, store.selectedEventId)
        result = `Loaded playbook "${store.runbooks[0].title}" to current event`
      } else {
        result = 'No playbooks available'
      }
    } else if (lower.includes('reset')) {
      resetDemo()
      result = 'Demo data has been reset'
    } else {
      result = `Unknown command: ${cmd}. Available commands: upgrade / load playbook / reset`
    }

    commandFeedback.value = [result, ...commandFeedback.value].slice(0, 3)
    store.recordAction('Global Command', cmd)
    commandInput.value = ''
  }
</script>

<template>
  <div class="ic-shell">
    <!-- Top Bar - Command Hierarchy Status -->
    <header class="ic-topbar">
      <div class="ic-topbar__brand">
        <svg class="ic-topbar__logo" fill="none" viewBox="0 0 24 24">
          <path d="M12 2L2 7v10l10 5 10-5V7L12 2z" stroke="currentColor" stroke-width="1.5" />
          <path d="M12 8v8M8 12h8" stroke="currentColor" stroke-linecap="round" stroke-width="1.5" />
        </svg>
        <span class="ic-topbar__title">Emergency Command · Digital Command Center</span>
      </div>
      <div class="ic-topbar__center">
        <div class="ic-topbar__tabs">
          <button
            v-for="item in navItems"
            :key="item.id"
            :class="['ic-topbar__tab', { 'ic-topbar__tab--active': activeTab === item.id }]"
            @click="selectTab(item.id)"
          >
            <span class="ic-topbar__tab-icon">{{ item.icon }}</span>
            <span class="ic-topbar__tab-label">{{ item.label }}</span>
          </button>
        </div>
      </div>
      <div class="ic-topbar__right">
        <div class="ic-topbar__event-select">
          <label class="ic-label">Current Event</label>
          <select class="ic-select" :value="store.selectedEventId" @change="selectEvent($event.target.value)">
            <option v-for="evt in store.events" :key="evt.id" :value="evt.id">{{ evt.title }}</option>
          </select>
        </div>
        <div class="ic-topbar__status">
          <span class="ic-status-dot" :class="{ 'ic-status-dot--alert': alertCount > 2 }" />
          <span>On Duty: {{ store.currentShift?.lead || 'TBD' }}</span>
        </div>
        <div class="ic-topbar__clock">{{ store.refreshedAt }}</div>
      </div>
    </header>

    <!-- Three-Column Flexible Workspace -->
    <div class="ic-workspace">
      <!-- Left Panel (Quick Overview) -->
      <aside class="ic-left-panel" :class="{ 'ic-left-panel--collapsed': leftPanelCollapsed }">
        <div class="ic-left-panel__header">
          <span class="ic-left-panel__title">Quick Overview</span>
          <button class="ic-panel-toggle" @click="leftPanelCollapsed = !leftPanelCollapsed">
            {{ leftPanelCollapsed ? '›' : '‹' }}
          </button>
        </div>

        <div v-show="!leftPanelCollapsed" class="ic-left-panel__content">
          <!-- Event Tree -->
          <section class="ic-panel-section">
            <h4 class="ic-section-title">Active Events</h4>
            <div class="ic-event-tree">
              <div
                v-for="evt in store.events"
                :key="evt.id"
                :class="['ic-event-tree__item', { 'ic-event-tree__item--active': evt.id === store.selectedEventId }]"
                @click="selectEvent(evt.id)"
              >
                <span class="ic-event-tree__dot" :class="`ic-grade-${evt.grade}`" />
                <span class="ic-event-tree__label">{{ evt.title }}</span>
                <span class="ic-event-tree__badge">P{{ evt.grade }}</span>
              </div>
            </div>
          </section>

          <!-- Resource Pool -->
          <section class="ic-panel-section">
            <h4 class="ic-section-title">Emergency Resources</h4>
            <div class="ic-resource-pool">
              <div class="ic-resource-item">
                <span class="ic-resource-label">Staff</span>
                <span class="ic-resource-value">{{ store.stats.availableStaff }}/{{ store.stats.totalStaff }}</span>
              </div>
              <div class="ic-resource-item">
                <span class="ic-resource-label">Vehicles</span>
                <span class="ic-resource-value">{{ store.stats.availableVehicles }}/{{ store.stats.totalVehicles }}</span>
              </div>
              <div class="ic-resource-item">
                <span class="ic-resource-label">Equipment</span>
                <span class="ic-resource-value">{{ store.stats.availableEquipment }}/{{ store.stats.totalEquipment }}</span>
              </div>
            </div>
          </section>

          <!-- Common Playbook Shortcuts -->
          <section class="ic-panel-section">
            <h4 class="ic-section-title">Common Playbooks</h4>
            <div class="ic-quick-runbooks">
              <button
                v-for="rb in store.runbooks.slice(0, 3)"
                :key="rb.id"
                class="ic-quick-runbook-btn"
                @click="store.loadRunbookIntoDispatch(rb.id, store.selectedEventId)"
              >
                {{ rb.title }}
              </button>
            </div>
          </section>
        </div>
      </aside>

      <!-- Central Operations Area (Dynamic Core View) -->
      <main class="ic-center">
        <div class="ic-center-content">
          <div v-if="store.error" class="ic-error-banner">{{ store.error }}</div>
          <div v-if="!isLoaded" class="ic-placeholder">
            <p>Loading command center...</p>
          </div>
          <div v-else class="ic-panel">
            <slot />
          </div>
        </div>
      </main>

      <!-- Right AI Companion Panel -->
      <aside class="ic-right-panel" :class="{ 'ic-right-panel--expanded': rightPanelExpanded }">
        <div class="ic-right-panel__header">
          <span class="ic-right-panel__title">AI Assistant</span>
          <div style="display:flex;gap:6px;">
            <button class="ic-panel-toggle" title="Toggle Timeline Drawer" @click="store.toggleTimelineDrawer()">⏱</button>
            <button class="ic-panel-toggle" @click="rightPanelExpanded = !rightPanelExpanded">
              {{ rightPanelExpanded ? '«' : '»' }}
            </button>
          </div>
        </div>

        <div v-show="!rightPanelExpanded" class="ic-right-panel__content">
          <!-- Real-time Timeline -->
          <section class="ic-panel-section">
            <h4 class="ic-section-title">
              Action Timeline
              <span class="ic-section-badge">{{ store.operationTimeline.length }}</span>
            </h4>
            <div class="ic-timeline-list">
              <div v-for="entry in recentTimeline" :key="entry.id" class="ic-timeline-item">
                <div class="ic-timeline-item__time">{{ entry.time }}</div>
                <div class="ic-timeline-item__title">{{ entry.title }}</div>
                <div class="ic-timeline-item__detail">{{ entry.detail }}</div>
              </div>
              <div v-if="store.operationTimeline.length === 0" class="ic-timeline-empty">No action records yet</div>
            </div>
          </section>

          <!-- Task Alert Cards -->
          <section class="ic-panel-section">
            <h4 class="ic-section-title ic-section-title--alert">
              Task Alerts
              <span class="ic-alert-badge">{{ alertCount }}</span>
            </h4>
            <div class="ic-alert-list">
              <div
                v-for="task in (store.collaboration?.tasks || []).filter(t => t.status === 'pending').slice(0, 5)"
                :key="task.id"
                :class="['ic-alert-item', { 'ic-alert-item--overdue': task.isOverdue }]"
              >
                <span class="ic-alert-item__title">{{ task.title }}</span>
                <span class="ic-alert-item__tag" :class="`ic-priority-${task.priority}`">P{{ task.priority }}</span>
              </div>
              <div v-if="!alertCount" class="ic-alert-empty">No pending tasks</div>
            </div>
          </section>
        </div>

        <!-- Expand to Half-Screen Mode -->
        <div v-show="rightPanelExpanded" class="ic-right-panel__expanded">
          <h4 class="ic-section-title">Impact Analysis</h4>
          <div class="ic-impact-analysis">
            <p class="ic-impact-text">Impact scope for "{{ store.selectedEvent?.title }}":</p>
            <div class="ic-impact-stats">
              <div class="ic-impact-stat">
                <span class="ic-impact-stat__value">{{ store.dispatchPlans.filter(d => d.eventId === store.selectedEventId).length }}</span>
                <span class="ic-impact-stat__label">Dispatch Nodes</span>
              </div>
              <div class="ic-impact-stat">
                <span class="ic-impact-stat__value">{{ store.collaboration.tasks.filter(t => t.eventId === store.selectedEventId).length }}</span>
                <span class="ic-impact-stat__label">Coordination Tasks</span>
              </div>
              <div class="ic-impact-stat">
                <span class="ic-impact-stat__value">{{ store.shifts.handoverLogs.length }}</span>
                <span class="ic-impact-stat__label">Handover Records</span>
              </div>
            </div>
          </div>

          <h4 class="ic-section-title" style="margin-top: 16px;">Full Timeline</h4>
          <div class="ic-timeline-list ic-timeline-list--full">
            <div v-for="entry in [...store.operationTimeline].reverse()" :key="entry.id" class="ic-timeline-item">
              <div class="ic-timeline-item__time">{{ entry.time }}</div>
              <div class="ic-timeline-item__title">{{ entry.title }}</div>
              <div class="ic-timeline-item__detail">{{ entry.detail }}</div>
            </div>
          </div>
        </div>
      </aside>
    </div>

    <!-- Global Command Bar -->
    <div class="ic-command-bar">
      <div class="ic-command-bar__input">
        <span class="ic-command-bar__prefix">⌘</span>
        <input
          v-model="commandInput"
          class="ic-command-bar__field"
          placeholder="Enter command, e.g.: upgrade event to P1, load flood playbook"
          type="text"
          @keyup.enter="executeCommand"
        >
        <button class="ic-command-bar__btn" @click="executeCommand">Execute</button>
      </div>
      <div class="ic-command-bar__feedback">
        <span v-for="(fb, i) in commandFeedback" :key="i" class="ic-command-bar__msg">{{ fb }}</span>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* ===== Global CSS Variables — Digital Command Center Style ===== */
:root {
  --ic-navy: #0B2B42;
  --ic-navy-light: #123452;
  --ic-navy-dark: #081f32;
  --ic-orange: #FF6B35;
  --ic-cyan: #00B4D8;
  --ic-cyan-dim: rgba(0, 180, 216, 0.15);
  --ic-glass: rgba(11, 43, 66, 0.85);
  --ic-glass-border: rgba(255, 255, 255, 0.08);
  --ic-text: #E8F0F8;
  --ic-text-dim: #8EA4B8;
  --ic-success: #00C853;
  --ic-danger: #FF3D57;
  --ic-warning: #FFAB00;
  --ic-gray-1: #0A1E2E;
  --ic-gray-2: #0E2A3F;
  --ic-gray-3: #153A54;
  --ic-gray-4: rgba(255, 255, 255, 0.06);
  --ic-primary: var(--ic-cyan);
}

/* ===== Shell ===== */
.ic-shell {
  display: flex;
  flex-direction: column;
  height: 100vh;
  background: var(--ic-navy);
  color: var(--ic-text);
  font-family: 'Inter', 'SF Pro Display', -apple-system, sans-serif;
  overflow: hidden;
}

/* ===== Top Bar — Command Hierarchy Status ===== */
.ic-topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 20px;
  height: 52px;
  background: var(--ic-navy-dark);
  border-bottom: 1px solid var(--ic-glass-border);
  flex-shrink: 0;
  z-index: 50;
}
.ic-topbar__brand { display: flex; align-items: center; gap: 10px; }
.ic-topbar__logo { width: 24px; height: 24px; color: var(--ic-cyan); }
.ic-topbar__title { font-size: 15px; font-weight: 600; color: var(--ic-text); letter-spacing: 0.5px; }
.ic-topbar__center { flex: 1; display: flex; justify-content: center; }
.ic-topbar__tabs { display: flex; gap: 4px; }
.ic-topbar__tab {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 14px;
  border: none;
  background: transparent;
  color: var(--ic-text-dim);
  border-radius: 6px;
  cursor: pointer;
  font-size: 13px;
  transition: all 0.2s ease;
}
.ic-topbar__tab:hover { background: var(--ic-gray-3); color: var(--ic-text); }
.ic-topbar__tab--active { background: var(--ic-cyan) !important; color: var(--ic-navy-dark) !important; font-weight: 500; }
.ic-topbar__tab-icon { font-size: 14px; }
.ic-topbar__right { display: flex; align-items: center; gap: 16px; }
.ic-topbar__event-select { display: flex; align-items: center; gap: 8px; }
.ic-topbar__status { display: flex; align-items: center; gap: 6px; font-size: 12px; color: var(--ic-text-dim); }
.ic-status-dot { width: 7px; height: 7px; border-radius: 50%; background: var(--ic-success); }
.ic-status-dot--alert { background: var(--ic-warning); animation: pulse-dot 1.5s infinite; }
.ic-topbar__clock { font-size: 12px; color: var(--ic-text-dim); font-variant-numeric: tabular-nums; }
.ic-label { font-size: 11px; color: var(--ic-text-dim); }
.ic-select {
  padding: 4px 8px;
  border: 1px solid var(--ic-glass-border);
  border-radius: 4px;
  font-size: 12px;
  background: var(--ic-gray-2);
  color: var(--ic-text);
  min-width: 140px;
}
.ic-select option { background: var(--ic-navy); }

/* ===== Three-Column Workspace ===== */
.ic-workspace {
  display: grid;
  grid-template-columns: 20% 60% 20%;
  flex: 1;
  overflow: hidden;
}

/* ===== Left Panel ===== */
.ic-left-panel {
  background: var(--ic-glass);
  backdrop-filter: blur(12px);
  border-right: 1px solid var(--ic-glass-border);
  display: flex;
  flex-direction: column;
  overflow: hidden;
  transition: width 0.25s ease;
}
.ic-left-panel--collapsed { width: 48px; }
.ic-left-panel__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 14px;
  border-bottom: 1px solid var(--ic-glass-border);
}
.ic-left-panel__title { font-size: 12px; font-weight: 600; color: var(--ic-text); text-transform: uppercase; letter-spacing: 1px; }
.ic-panel-toggle {
  background: transparent;
  border: 1px solid var(--ic-glass-border);
  color: var(--ic-text-dim);
  cursor: pointer;
  width: 22px;
  height: 22px;
  border-radius: 4px;
  font-size: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
}
.ic-panel-toggle:hover { background: var(--ic-gray-3); color: var(--ic-text); }
.ic-left-panel__content { flex: 1; overflow-y: auto; padding: 12px; }
.ic-left-panel__footer { padding: 12px; border-top: 1px solid var(--ic-glass-border); }
.ic-reset-btn {
  width: 100%;
  padding: 8px;
  border: 1px dashed var(--ic-glass-border);
  border-radius: 6px;
  background: transparent;
  color: var(--ic-text-dim);
  cursor: pointer;
  font-size: 12px;
  transition: all 0.2s;
}
.ic-reset-btn:hover { border-color: var(--ic-cyan); color: var(--ic-cyan); }

/* Panel Common Styles */
.ic-panel-section { margin-bottom: 16px; }
.ic-section-title {
  font-size: 11px;
  font-weight: 600;
  color: var(--ic-text-dim);
  text-transform: uppercase;
  letter-spacing: 0.8px;
  margin-bottom: 8px;
  display: flex;
  align-items: center;
  gap: 6px;
}
.ic-section-title--alert { color: var(--ic-warning); }
.ic-section-badge {
  background: var(--ic-gray-3);
  padding: 1px 6px;
  border-radius: 8px;
  font-size: 10px;
  color: var(--ic-text-dim);
}
.ic-alert-badge {
  background: var(--ic-danger);
  color: #fff;
  padding: 1px 6px;
  border-radius: 8px;
  font-size: 10px;
}

/* Event Tree */
.ic-event-tree { display: flex; flex-direction: column; gap: 4px; }
.ic-event-tree__item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 7px 10px;
  border-radius: 6px;
  cursor: pointer;
  transition: background 0.15s;
  font-size: 13px;
}
.ic-event-tree__item:hover { background: var(--ic-gray-3); }
.ic-event-tree__item--active { background: var(--ic-cyan-dim); border-left: 2px solid var(--ic-cyan); }
.ic-event-tree__dot { width: 8px; height: 8px; border-radius: 50%; flex-shrink: 0; }
.ic-grade-1 { background: var(--ic-danger); box-shadow: 0 0 6px var(--ic-danger); animation: pulse-glow 2s infinite; }
.ic-grade-2 { background: var(--ic-warning); }
.ic-grade-3 { background: var(--ic-orange); }
.ic-grade-4 { background: var(--ic-text-dim); }
.ic-event-tree__label { flex: 1; color: var(--ic-text); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ic-event-tree__badge {
  font-size: 10px;
  padding: 1px 5px;
  border-radius: 4px;
  background: var(--ic-gray-3);
  color: var(--ic-text-dim);
}

/* Resource Pool */
.ic-resource-pool { display: flex; flex-direction: column; gap: 6px; }
.ic-resource-item {
  display: flex;
  justify-content: space-between;
  padding: 6px 10px;
  background: var(--ic-gray-2);
  border-radius: 6px;
  font-size: 12px;
}
.ic-resource-label { color: var(--ic-text-dim); }
.ic-resource-value { color: var(--ic-cyan); font-weight: 500; }

/* Quick Playbooks */
.ic-quick-runbooks { display: flex; flex-direction: column; gap: 4px; }
.ic-quick-runbook-btn {
  padding: 6px 10px;
  border: 1px solid var(--ic-glass-border);
  border-radius: 6px;
  background: var(--ic-gray-2);
  color: var(--ic-text-dim);
  cursor: pointer;
  font-size: 12px;
  text-align: left;
  transition: all 0.15s;
}
.ic-quick-runbook-btn:hover { border-color: var(--ic-cyan); color: var(--ic-cyan); background: var(--ic-cyan-dim); }

/* ===== Central Operations Area ===== */
.ic-center {
  background: var(--ic-navy);
  overflow-y: auto;
  position: relative;
}
.ic-center::before {
  content: '';
  position: absolute;
  inset: 0;
  background-image:
    linear-gradient(var(--ic-glass-border) 1px, transparent 1px),
    linear-gradient(90deg, var(--ic-glass-border) 1px, transparent 1px);
  background-size: 40px 40px;
  opacity: 0.3;
  pointer-events: none;
}
.ic-center-content {
  position: relative;
  z-index: 1;
  padding: 20px;
  min-height: 100%;
}
.ic-panel { min-height: 400px; }
.ic-error-banner {
  background: rgba(255, 61, 87, 0.15);
  border: 1px solid var(--ic-danger);
  color: var(--ic-danger);
  padding: 10px 16px;
  border-radius: 8px;
  margin-bottom: 16px;
  font-size: 13px;
}
.ic-placeholder {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 300px;
  color: var(--ic-text-dim);
  font-size: 14px;
}

/* ===== Right AI Companion Panel ===== */
.ic-right-panel {
  background: var(--ic-glass);
  backdrop-filter: blur(12px);
  border-left: 1px solid var(--ic-glass-border);
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
.ic-right-panel__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 14px;
  border-bottom: 1px solid var(--ic-glass-border);
}
.ic-right-panel__title { font-size: 12px; font-weight: 600; color: var(--ic-text); text-transform: uppercase; letter-spacing: 1px; }
.ic-right-panel__content { flex: 1; overflow-y: auto; padding: 12px; }
.ic-right-panel--expanded { grid-column: 1 / -1; }
.ic-right-panel__expanded { flex: 1; overflow-y: auto; padding: 12px; }

/* Timeline */
.ic-timeline-list { display: flex; flex-direction: column; gap: 6px; }
.ic-timeline-item {
  padding: 8px 10px;
  background: var(--ic-gray-2);
  border-radius: 6px;
  border-left: 2px solid var(--ic-cyan);
  transition: background 0.15s;
}
.ic-timeline-item:hover { background: var(--ic-gray-3); }
.ic-timeline-item__time { font-size: 10px; color: var(--ic-text-dim); margin-bottom: 2px; font-variant-numeric: tabular-nums; }
.ic-timeline-item__title { font-size: 12px; color: var(--ic-text); font-weight: 500; }
.ic-timeline-item__detail { font-size: 11px; color: var(--ic-text-dim); margin-top: 2px; }
.ic-timeline-empty, .ic-alert-empty { text-align: center; color: var(--ic-text-dim); padding: 20px 0; font-size: 12px; }

/* Task Alerts */
.ic-alert-list { display: flex; flex-direction: column; gap: 4px; }
.ic-alert-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 6px 10px;
  background: var(--ic-gray-2);
  border-radius: 6px;
  font-size: 12px;
  border-left: 2px solid var(--ic-warning);
}
.ic-alert-item--overdue { border-left-color: var(--ic-danger); background: rgba(255, 61, 87, 0.08); }
.ic-alert-item__title { color: var(--ic-text); flex: 1; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ic-alert-item__tag { font-size: 10px; padding: 1px 5px; border-radius: 4px; font-weight: 500; }
.ic-priority-0 { background: var(--ic-danger); color: #fff; }
.ic-priority-1 { background: var(--ic-orange); color: #fff; }
.ic-priority-2 { background: var(--ic-warning); color: var(--ic-navy); }
.ic-priority-3 { background: var(--ic-gray-3); color: var(--ic-text-dim); }

/* Impact Analysis */
.ic-impact-analysis { margin-bottom: 16px; }
.ic-impact-text { font-size: 12px; color: var(--ic-text-dim); margin-bottom: 12px; }
.ic-impact-stats { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
.ic-impact-stat {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 12px;
  background: var(--ic-gray-2);
  border-radius: 8px;
}
.ic-impact-stat__value { font-size: 20px; font-weight: 600; color: var(--ic-cyan); }
.ic-impact-stat__label { font-size: 10px; color: var(--ic-text-dim); margin-top: 4px; }
.ic-timeline-list--full { max-height: 300px; overflow-y: auto; }

/* ===== Global Command Bar ===== */
.ic-command-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 20px;
  background: var(--ic-navy-dark);
  border-top: 1px solid var(--ic-glass-border);
  flex-shrink: 0;
  gap: 16px;
}
.ic-command-bar__input { display: flex; align-items: center; gap: 8px; flex: 1; max-width: 600px; }
.ic-command-bar__prefix { font-size: 14px; color: var(--ic-cyan); }
.ic-command-bar__field {
  flex: 1;
  padding: 6px 12px;
  border: 1px solid var(--ic-glass-border);
  border-radius: 6px;
  background: var(--ic-gray-2);
  color: var(--ic-text);
  font-size: 13px;
  outline: none;
  transition: border-color 0.2s;
}
.ic-command-bar__field:focus { border-color: var(--ic-cyan); }
.ic-command-bar__field::placeholder { color: var(--ic-text-dim); }
.ic-command-bar__btn {
  padding: 6px 16px;
  border: none;
  border-radius: 6px;
  background: var(--ic-cyan);
  color: var(--ic-navy-dark);
  cursor: pointer;
  font-size: 12px;
  font-weight: 500;
  transition: all 0.2s;
}
.ic-command-bar__btn:hover { background: var(--ic-text); }
.ic-command-bar__feedback { display: flex; gap: 12px; flex: 1; justify-content: flex-end; }
.ic-command-bar__msg { font-size: 11px; color: var(--ic-text-dim); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 200px; }

/* ===== Animations ===== */
@keyframes pulse-glow {
  0%, 100% { box-shadow: 0 0 4px currentColor; opacity: 1; }
  50% { box-shadow: 0 0 12px currentColor; opacity: 0.7; }
}
@keyframes pulse-dot {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.4; }
}

/* ===== Responsive ===== */
@media (max-width: 1200px) {
  .ic-workspace { grid-template-columns: 56px 1fr; }
  .ic-left-panel:not(.ic-left-panel--collapsed) { width: 200px; }
  .ic-right-panel { display: none; }
  .ic-topbar__tab-label { display: none; }
}
@media (max-width: 768px) {
  .ic-workspace { grid-template-columns: 1fr; }
  .ic-left-panel { position: fixed; left: 0; top: 52px; bottom: 0; width: 220px; z-index: 200; transform: translateX(-100%); transition: transform 0.3s ease; }
  .ic-left-panel--collapsed { transform: translateX(0); }
  .ic-right-panel { display: none; }
  .ic-topbar__tabs { overflow-x: auto; }
  .ic-topbar__tab { padding: 6px 10px; font-size: 12px; }
  .ic-topbar__event-select { display: none; }
  .ic-command-bar { flex-direction: column; gap: 6px; padding: 6px 12px; }
  .ic-command-bar__feedback { display: none; }
  .ic-center-content { padding: 12px; }
}
@media (max-width: 375px) {
  .ic-topbar__title { font-size: 13px; }
  .ic-topbar__status { display: none; }
  .ic-topbar__clock { display: none; }
  .ic-topbar__tab { padding: 6px 8px; }
  .ic-topbar__tab-icon { font-size: 12px; }
  .ic-command-bar__field { font-size: 12px; padding: 4px 8px; }
}
</style>
