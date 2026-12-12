<template>
  <div class="agri-shell" data-testid="agri-twin-root">
    <v-app-bar class="dome-bar" elevation="0" height="48">
      <div class="dome-left">
        <v-icon class="mr-2" color="primary" size="18">mdi-sprout</v-icon>
        <span class="dome-title">AgriWatch · Dashboard</span>
        <v-chip class="ml-3 heartbeat" size="x-small" variant="tonal">
          <v-icon class="pulse-dot" color="success" size="10">mdi-circle</v-icon>
          Twin Online
        </v-chip>
      </div>
      <div class="dome-center">
        <div v-if="store.selectedPlot" class="weather-badge">
          <v-icon class="mr-1" size="12">mdi-weather-sunny</v-icon>
          <span class="weather-val">26°C</span>
          <span class="weather-sep">|</span>
          <span class="weather-label">Moisture {{ store.selectedPlot.soil?.moisture || 0 }}%</span>
        </div>
        <div class="mode-switcher">
          <v-btn-toggle v-model="currentMode" density="compact" mandatory rounded="lg">
            <v-btn size="x-small" value="observe">Observe</v-btn>
            <v-btn size="x-small" value="simulate">Simulate</v-btn>
            <v-btn size="x-small" value="compare">Compare</v-btn>
          </v-btn-toggle>
        </div>
      </div>
      <div class="dome-right">
        <div class="resource-pills">
          <v-chip color="blue" size="x-small" variant="tonal">
            💧 {{ resourceWaterLevel }}%
          </v-chip>
          <v-chip color="orange" size="x-small" variant="tonal">
            🔋 {{ resourceBatteryLevel }}%
          </v-chip>
          <v-chip color="green" size="x-small" variant="tonal">
            👷 {{ resourceCrewLevel }}%
          </v-chip>
        </div>
        <span class="sync-time">{{ store.meta.lastSyncAt ? formatTime(store.meta.lastSyncAt) : '--' }}</span>
      </div>
    </v-app-bar>

    <div class="shell-body">
      <nav class="nav-port">
        <v-btn
          v-for="navItem in navItems"
          :key="navItem.route"
          :class="['nav-icon-btn', { active: currentRoute === navItem.route }]"
          density="compact"
          variant="text"
          @click="navigateTo(navItem.route)"
        >
          <v-icon size="22">{{ navItem.icon }}</v-icon>
          <v-tooltip activator="parent" location="right">{{ navItem.label }}</v-tooltip>
        </v-btn>

        <v-spacer />

        <v-btn
          class="nav-icon-btn"
          density="compact"
          variant="text"
          @click="toggleRightPanel"
        >
          <v-icon size="20">{{ rightPanelCollapsed ? 'mdi-chevron-right' : 'mdi-chevron-left' }}</v-icon>
          <v-tooltip activator="parent" location="right">{{ rightPanelCollapsed ? 'Expand' : 'Collapse' }}</v-tooltip>
        </v-btn>
      </nav>

      <aside
        class="left-sidebar"
        :class="{ collapsed: leftPanelCollapsed }"
        :style="{ width: leftPanelCollapsed ? '0' : leftPanelWidth + 'px' }"
      >
        <div class="sidebar-header">
          <span class="sidebar-title">{{ currentSidebarTitle }}</span>
          <v-btn
            density="compact"
            icon="mdi-chevron-left"
            size="small"
            variant="text"
            @click="toggleLeftPanel"
          />
        </div>
        <div class="sidebar-content">
          <slot name="left-panel" />
        </div>
      </aside>

      <main class="central-canvas">
        <slot name="canvas" />
      </main>

      <aside
        class="right-sidebar"
        :class="{ collapsed: rightPanelCollapsed }"
        :style="{ width: rightPanelCollapsed ? '0' : rightPanelWidth + 'px' }"
      >
        <div class="sidebar-header">
          <span class="sidebar-title">Assistant Panel</span>
          <v-btn
            density="compact"
            icon="mdi-chevron-right"
            size="small"
            variant="text"
            @click="toggleRightPanel"
          />
        </div>

        <div class="right-content">
          <div class="timeline-section">
            <div class="section-label">Timeline Simulation</div>
            <v-slider
              v-model="timelineValue"
              class="timeline-slider"
              color="primary"
              :max="14"
              :min="-7"
              :step="1"
              :thumb-label="timelineLabel"
              thumb-size="20"
              track-size="6"
              @update:model-value="store.setTimelineOffset"
            />
            <div class="timeline-labels">
              <span>7 days ago</span><span>Today</span><span>In 14 days</span>
            </div>
          </div>

          <div class="log-section">
            <div class="section-label">Action Log</div>
            <div class="log-list">
              <div
                v-for="log in store.actionLog.slice(0, 8)"
                :key="log.id"
                class="log-item"
              >
                <span class="log-time">{{ formatLogTime(log.timestamp) }}</span>
                <span class="log-action">{{ log.action }}</span>
              </div>
              <div v-if="store.actionLog.length === 0" class="log-empty">
                No action records
              </div>
            </div>
          </div>

          <div class="scenario-section">
            <div class="section-label">Scenario Sandbox</div>
            <div class="scenario-list">
              <v-chip
                v-for="(sc, idx) in store.scenarioStack.slice(0, 4)"
                :key="idx"
                class="scenario-chip"
                size="small"
                variant="tonal"
                @click="store.loadScenario(idx)"
              >
                {{ sc.name }}
              </v-chip>
            </div>
            <v-btn
              block
              class="mt-2"
              color="primary"
              size="small"
              variant="tonal"
              @click="store.resetWhatIf()"
            >
              Reset Parameters
            </v-btn>
          </div>
        </div>
      </aside>
    </div>

    <v-snackbar
      v-model="snackbarVisible"
      color="success"
      location="bottom"
      timeout="3000"
      variant="tonal"
    >
      {{ snackbarMessage }}
    </v-snackbar>

    <v-snackbar
      v-if="store.error"
      v-model="errorVisible"
      color="error"
      location="top"
      timeout="5000"
      variant="tonal"
    >
      {{ store.error }}
    </v-snackbar>
  </div>
</template>

<script setup>
  import { computed, ref, watch } from 'vue'
  import { useRoute, useRouter } from 'vue-router'
  import { useAgriTwinStore } from '@/apps/agri-twin/stores/agriTwin'
  import { eventBus } from '@/shared/controller'

  const store = useAgriTwinStore()
  const route = useRoute()
  const router = useRouter()

  const currentRoute = computed(() => route.path)
  const currentMode = computed({
    get: () => store.ui.globalMode,
    set: val => store.setGlobalMode(val),
  })

  const leftPanelCollapsed = ref(false)
  const rightPanelCollapsed = ref(false)
  const leftPanelWidth = ref(320)
  const rightPanelWidth = ref(360)

  const snackbarVisible = ref(false)
  const snackbarMessage = ref('')
  const errorVisible = computed({
    get: () => !!store.error,
    set: () => {
      store.error = ''
    },
  })

  const timelineValue = computed({
    get: () => store.ui.timelineOffset,
    set: val => store.setTimelineOffset(val),
  })

  const timelineLabel = computed(() => {
    const offset = store.ui.timelineOffset
    if (offset === 0) return 'Today'
    if (offset < 0) return `${Math.abs(offset)} days ago`
    return `In ${offset} days`
  })

  const resourceWaterLevel = computed(() => {
    if (store.plots.length === 0) return 0
    return Math.round(store.plots.reduce((s, p) => s + (p.soil?.moisture || 0), 0) / store.plots.length)
  })
  const resourceBatteryLevel = computed(() => {
    const drones = store.dispatch.resources.drones
    if (drones.length === 0) return 100
    const totalCap = drones.reduce((s, d) => s + d.capacity, 0)
    const usage = store.dispatch.tasks.filter(t => t.assigned?.droneId && t.status !== 'done').length
    return Math.max(0, Math.round((1 - usage / (totalCap || 1)) * 100))
  })
  const resourceCrewLevel = computed(() => {
    const crews = store.dispatch.resources.crews
    if (crews.length === 0) return 100
    const totalCap = crews.reduce((s, c) => s + c.capacity, 0)
    const usage = store.dispatch.tasks.filter(t => t.assigned?.crewId && t.status !== 'done').length
    return Math.max(0, Math.round((1 - usage / (totalCap || 1)) * 100))
  })

  const navItems = [
    { route: '/apps/agri-twin', icon: 'mdi-view-dashboard', label: 'Overview', event: 'apps:agri-twin:view_overview' },
    { route: '/apps/agri-twin/irrigation', icon: 'mdi-water-pump', label: 'Irrigation', event: 'apps:agri-twin:view_irrigation' },
    { route: '/apps/agri-twin/pest-radar', icon: 'mdi-bug', label: 'Pest', event: 'apps:agri-twin:view_pest_radar' },
    { route: '/apps/agri-twin/task-dispatch', icon: 'mdi-clipboard-list', label: 'Tasks', event: 'apps:agri-twin:view_task_dispatch' },
    { route: '/apps/agri-twin/yield-forecast', icon: 'mdi-chart-line', label: 'Yield', event: 'apps:agri-twin:view_yield' },
  ]

  const currentSidebarTitle = computed(() => {
    const item = navItems.find(n => n.route === currentRoute.value)
    return item?.label || 'Navigation'
  })

  function navigateTo (routePath) {
    router.push(routePath)
    const item = navItems.find(n => n.route === routePath)
    if (item) {
      eventBus.emit(item.event, { route: routePath, source: 'nav' })
    }
  }

  function toggleLeftPanel () {
    leftPanelCollapsed.value = !leftPanelCollapsed.value
  }
  function toggleRightPanel () {
    rightPanelCollapsed.value = !rightPanelCollapsed.value
  }

  function formatTime (iso) {
    if (!iso) return '--'
    const d = new Date(iso)
    return `${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')}`
  }

  function formatLogTime (iso) {
    if (!iso) return ''
    const d = new Date(iso)
    return `${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')}`
  }

  watch(
    () => store.error,
    val => {
      if (val) {
        errorVisible.value = true
      }
    },
  )

  if (typeof window !== 'undefined') {
    window.__AGRI_TWIN_RESET__ = async () => {
      try {
        window.localStorage.removeItem('agri-twin-local-v1')
      } catch {}
      store.ready = false
      store.loading = false
      store.error = ''
      store.ui = {
        selectedPlotId: '',
        selectedPlotIds: [],
        selectedPestAlertId: '',
        selectedTaskId: '',
        leftPanelCollapsed: false,
        rightPanelCollapsed: false,
        leftPanelWidth: 320,
        rightPanelWidth: 360,
        globalMode: 'observe',
        timelineOffset: 0,
        showBatchToolbar: false,
      }
      store.plots = []
      store.irrigation = { zones: [], valves: [], lastPlanAt: '' }
      store.pest = { heatPoints: [], alerts: [], lastRadarAt: '' }
      store.dispatch = { resources: { crews: [], drones: [], machines: [] }, tasks: [] }
      store.yield = { baseline: [], whatIf: { irrigationBoost: 0, nutritionBoost: 0, pestPressure: 0, plantingDensity: 0 }, lastRunAt: '', savedScenarios: [] }
      store.actionLog = []
      store.scenarioStack = []
      store.viewedValveDetails = false
      await store.boot()
      store.ui.selectedPlotId = ''
      store.ui.selectedPestAlertId = ''
      store.ui.selectedTaskId = ''
      store.viewedValveDetails = false
    }
  }
</script>

<style scoped>
.agri-shell {
  min-height: 100vh;
  background: #0B1120;
  color: #e2e8f0;
  display: flex;
  flex-direction: column;
}

.dome-bar {
  background: rgba(11, 17, 32, 0.95) !important;
  backdrop-filter: blur(12px);
  border-bottom: 1px solid rgba(16, 185, 129, 0.15) !important;
  padding: 0 16px !important;
  flex-shrink: 0;
}

.dome-left, .dome-right {
  display: flex;
  align-items: center;
  gap: 8px;
}

.dome-center {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 20px;
}

.dome-title {
  font-size: 14px;
  font-weight: 600;
  letter-spacing: 0.08em;
  color: #10B981;
}

.heartbeat {
  animation: pulse 2s infinite;
}

.pulse-dot {
  animation: pulse-dot 1.5s infinite;
}

@keyframes pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.7; }
}

@keyframes pulse-dot {
  0%, 100% { transform: scale(1); }
  50% { transform: scale(1.3); }
}

.weather-badge {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 12px;
  color: #94a3b8;
  background: rgba(255, 255, 255, 0.04);
  padding: 4px 10px;
  border-radius: 8px;
}

.weather-sep {
  color: #334155;
  margin: 0 4px;
}

.mode-switcher .v-btn-toggle {
  background: rgba(255, 255, 255, 0.04);
  border-radius: 8px;
}

.resource-pills {
  display: flex;
  gap: 4px;
}

.sync-time {
  font-size: 11px;
  color: #64748b;
  margin-left: 8px;
}

.shell-body {
  display: flex;
  flex: 1;
  overflow: hidden;
}

.nav-port {
  width: 80px;
  min-width: 80px;
  background: rgba(15, 23, 42, 0.6);
  border-right: 1px solid rgba(16, 185, 129, 0.1);
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 12px 0;
  gap: 4px;
  flex-shrink: 0;
}

.nav-icon-btn {
  width: 56px;
  height: 48px;
  border-radius: 12px !important;
  transition: all 0.2s;
}

.nav-icon-btn.active {
  background: rgba(16, 185, 129, 0.15) !important;
  color: #10B981 !important;
  box-shadow: 0 0 12px rgba(16, 185, 129, 0.2);
}

.nav-icon-btn:not(.active):hover {
  background: rgba(255, 255, 255, 0.06);
}

.left-sidebar {
  background: rgba(15, 23, 42, 0.7);
  backdrop-filter: blur(12px);
  border-right: 1px solid rgba(16, 185, 129, 0.08);
  overflow: hidden;
  transition: width 0.3s ease;
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
}

.left-sidebar.collapsed {
  width: 0 !important;
  border: none;
}

.right-sidebar {
  background: rgba(15, 23, 42, 0.7);
  backdrop-filter: blur(12px);
  border-left: 1px solid rgba(16, 185, 129, 0.08);
  overflow: hidden;
  transition: width 0.3s ease;
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
}

.right-sidebar.collapsed {
  width: 0 !important;
  border: none;
}

.sidebar-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 14px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);
  min-height: 48px;
}

.sidebar-title {
  font-size: 13px;
  font-weight: 600;
  color: #e2e8f0;
  letter-spacing: 0.04em;
}

.sidebar-content {
  flex: 1;
  overflow-y: auto;
  padding: 12px;
}

.right-content {
  flex: 1;
  overflow-y: auto;
  padding: 14px;
}

.central-canvas {
  flex: 1;
  overflow: auto;
  padding: 16px;
  min-width: 0;
}

.section-label {
  font-size: 11px;
  font-weight: 600;
  color: #64748b;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  margin-bottom: 8px;
}

.timeline-slider {
  margin: 4px 0;
}

.timeline-labels {
  display: flex;
  justify-content: space-between;
  font-size: 10px;
  color: #475569;
  margin-top: 4px;
}

.log-list {
  display: flex;
  flex-direction: column;
  gap: 4px;
  max-height: 200px;
  overflow-y: auto;
}

.log-item {
  display: flex;
  gap: 8px;
  font-size: 11px;
  padding: 4px 6px;
  border-radius: 6px;
  background: rgba(255, 255, 255, 0.03);
}

.log-time {
  color: #475569;
  white-space: nowrap;
}

.log-action {
  color: #94a3b8;
}

.log-empty {
  color: #334155;
  font-size: 11px;
  text-align: center;
  padding: 16px 0;
}

.scenario-list {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.scenario-chip {
  cursor: pointer;
  transition: all 0.2s;
}

.scenario-chip:hover {
  border-color: #10B981;
}

@media (max-width: 1200px) {
  .left-sidebar {
    display: none;
  }
  .right-sidebar {
    position: fixed;
    right: 0;
    top: 48px;
    bottom: 0;
    z-index: 100;
    box-shadow: -4px 0 24px rgba(0,0,0,0.4);
  }
}

@media (max-width: 768px) {
  .dome-center {
    display: none;
  }
  .resource-pills {
    display: none;
  }
  .nav-port {
    width: 60px;
    min-width: 60px;
  }
  .central-canvas {
    padding: 8px;
  }
}
</style>
