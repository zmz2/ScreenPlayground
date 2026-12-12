<template>
  <section class="cn-root" data-testid="carbon-nexus-shell">
    <!-- Tactical clock top bar -->
    <header class="cn-tactical-bar">
      <div class="cn-bar-left">
        <div class="cn-energy-ring" :class="{ 'cn-pulse': hasUrgentAlert }">
          <div class="cn-ring-core" :style="{ '--progress': netZeroProgress + '%' }" />
          <span class="cn-ring-label">Net-Zero Progress {{ netZeroProgress }}%</span>
        </div>
        <div v-if="carbonIntensity" class="cn-metric">
          <span class="cn-metric-dot" />
          <span class="cn-metric-label">Real-time Carbon Intensity</span>
          <span class="cn-metric-value">{{ carbonIntensity }}t/10k CNY</span>
        </div>
      </div>
      <div class="cn-bar-right">
        <div class="cn-tactical-clock">
          <v-icon color="cyan" size="14">mdi-clock-outline</v-icon>
          <span>{{ currentTime }}</span>
        </div>
      </div>
    </header>

    <v-layout class="cn-cockpit">
      <!-- Situation compass (left navigation) -->
      <aside class="cn-compass" :class="{ 'cn-compact': display.smAndDown }">
        <div
          v-for="item in navItems"
          :key="item.id"
          class="cn-compass-item"
          :class="{ 'cn-active': isActive(item.path) }"
          @click="router.push(item.path)"
        >
          <v-icon :icon="item.icon" size="20" />
          <span class="cn-compass-label" :class="{ 'cn-label-hidden': display.smAndDown }">{{ item.label }}</span>
        </div>
        <v-spacer />
        <v-btn
          class="cn-compass-btn"
          icon="mdi-cog"
          size="36"
          title="Settings"
          variant="text"
          @click="showSettings = !showSettings"
        />
      </aside>

      <!-- Core battlefield (main workspace) -->
      <main class="cn-battlefield">
        <slot />
      </main>

      <!-- Intelligence corridor (right panel) -->
      <aside v-if="intelItems.length > 0" class="cn-intel-sidebar" :class="{ 'cn-hidden': display.smAndDown }">
        <div class="cn-intel-header">
          <v-icon color="cyan" size="16">mdi-radar</v-icon>
          <span class="cn-intel-title">Intelligence Corridor</span>
        </div>
        <div class="cn-intel-items">
          <div v-for="(item, idx) in intelItems" :key="idx" class="cn-intel-card" :class="'cn-intel-' + item.type">
            <v-icon :color="item.color || 'cyan'" size="14">{{ item.icon || 'mdi-information' }}</v-icon>
            <div class="cn-intel-text">{{ item.message }}</div>
            <v-btn
              v-if="item.action"
              color="cyan"
              size="x-small"
              variant="outlined"
              @click="item.action()"
            >{{ item.actionLabel || 'Handle' }}</v-btn>
          </div>
        </div>
      </aside>
    </v-layout>

    <!-- Tactical command bar (bottom) -->
    <footer class="cn-command-bar">
      <div class="cn-cmd-items">
        <v-btn
          color="cyan"
          prepend-icon="mdi-update"
          size="small"
          variant="outlined"
          @click="store.batchSimulateCorrection"
        >Batch Correction</v-btn>
        <v-btn
          color="amber"
          prepend-icon="mdi-radar"
          size="small"
          variant="outlined"
          @click="openImpactRadar"
        >Version Impact Simulation</v-btn>
        <v-btn
          color="purple"
          prepend-icon="mdi-file-export"
          size="small"
          variant="outlined"
          @click="exportEvidence"
        >Export Evidence Package</v-btn>
        <v-btn
          color="red"
          prepend-icon="mdi-refresh"
          size="small"
          variant="outlined"
          @click="resetSandbox"
        >Reset Sandbox</v-btn>
      </div>
      <div class="cn-cmd-info">
        <span class="cn-sandbox-label">Sandbox: {{ store.ledgerEntries.length }} ledgers · {{ store.factorVersions.length }} factor versions</span>
      </div>
    </footer>

    <!-- Impact radar dialog -->
    <v-dialog v-model="showImpactRadar" max-width="500">
      <v-card>
        <v-card-title class="text-cyan">
          <v-icon color="amber" start>mdi-radar</v-icon> Version Impact Radar
        </v-card-title>
        <v-card-text>
          <div class="cn-radar-content">
            <div v-for="s in radarStats" :key="s.label" class="cn-radar-stat">
              <div class="cn-radar-label">{{ s.label }}</div>
              <div class="cn-radar-value" :class="s.cls">{{ s.value }}</div>
            </div>
          </div>
        </v-card-text>
        <v-card-actions>
          <v-spacer /><v-btn text @click="showImpactRadar = false">Close</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <v-snackbar v-model="snackbar.show" :color="snackbar.color || 'cyan'" location="top" timeout="3000">
      {{ snackbar.message }}
      <template #actions><v-btn variant="text" @click="snackbar.show = false">Close</v-btn></template>
    </v-snackbar>
  </section>
</template>

<script setup>
  import { computed, onMounted, onUnmounted, ref } from 'vue'
  import { useRoute, useRouter } from 'vue-router'
  import { useDisplay } from 'vuetify'
  import { carbonOpsNavItems } from '@/apps/carbon-ops/data/carbonOpsMock'
  import { formatCarbonTons, useCarbonOpsStore } from '@/apps/carbon-ops/stores/carbonOps'

  const router = useRouter()
  const route = useRoute()
  const store = useCarbonOpsStore()
  const display = useDisplay()

  const navItems = computed(() => carbonOpsNavItems)
  const netZeroProgress = computed(() => store.netZeroProgress || 0)
  const carbonIntensity = computed(() => store.carbonIntensity || '')
  const hasUrgentAlert = computed(() => (store.riskAlerts || []).some(a => a.severity === 'high'))
  const intelItems = computed(() => store.intelItems || [])

  const showSettings = ref(false)
  const showImpactRadar = ref(false)
  const snackbar = ref({ show: false, message: '', color: 'cyan' })

  const radarStats = computed(() => [
    { label: 'Factor version switch', value: 'v2.3 → v3.0' },
    { label: 'Total emission change', value: '+5.2%', cls: 'text-amber' },
    { label: 'Scope 2 contribution', value: '+82%', cls: 'text-amber' },
    { label: 'Affected ledgers', value: store.affectedLedgerCount + ' items' },
    { label: 'Verification rejection probability', value: '67%', cls: 'text-red' },
  ])

  const currentTime = ref('')
  let timer
  onMounted(() => {
    store.bootstrap()
    updateTime()
    timer = setInterval(updateTime, 1000)
  })
  onUnmounted(() => clearInterval(timer))

  function updateTime () {
    const d = new Date()
    currentTime.value = d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
  }

  function isActive (path) {
    const c = String(route.path || '')
    if (path === '/apps/carbon-ops') return c === path
    return c === path || c.startsWith(path + '/')
  }

  function openImpactRadar () {
    showImpactRadar.value = true
  }
  function exportEvidence () {
    snackbar.value = { show: true, message: 'Evidence package generated with ' + store.ledgerEntries.length + ' records', color: 'success' }
  }
  function resetSandbox () {
    store.resetAll()
    snackbar.value = { show: true, message: 'Sandbox has been reset', color: 'warning' }
  }

  store.$onAction(({ name }) => {
    const msgs = {
      updateLedgerStatus: 'Ledger status updated',
      advanceCorrection: 'Correction advanced',
      advanceVerificationStage: 'Verification stage advanced',
      createCorrection: 'Correction created',
      closeNonconformity: 'Nonconformity closed',
      unlockLedger: 'Ledger unlocked',
      batchSimulateCorrection: 'Batch correction simulation complete',
    }
    if (msgs[name]) snackbar.value = { show: true, message: msgs[name], color: 'success' }
  })
</script>

<style scoped>
/* Dark cockpit base */
.cn-root {
  min-height: 100vh;
  background: #0E1117;
  color: #C9D1D9;
  font-family: 'Inter', -apple-system, sans-serif;
  display: flex;
  flex-direction: column;
}

/* Tactical clock top bar */
.cn-tactical-bar {
  height: 40px;
  background: linear-gradient(90deg, #0E1117 0%, #161B22 100%);
  border-bottom: 1px solid rgba(45, 212, 191, 0.15);
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 16px;
  flex-shrink: 0;
  z-index: 100;
}
.cn-bar-left { display: flex; align-items: center; gap: 24px; }
.cn-energy-ring {
  position: relative;
  width: 160px;
  height: 32px;
  display: flex;
  align-items: center;
}
.cn-ring-core {
  width: 100%;
  height: 4px;
  background: #21262D;
  border-radius: 2px;
  position: relative;
  overflow: hidden;
}
.cn-ring-core::after {
  content: '';
  position: absolute;
  left: 0; top: 0;
  height: 100%;
  width: var(--progress, 0%);
  background: linear-gradient(90deg, #2DD4BF, #0EA5E9);
  border-radius: 2px;
  transition: width 0.8s ease;
}
.cn-ring-label {
  position: absolute;
  left: 8px;
  font-size: 11px;
  font-weight: 600;
  color: #C9D1D9;
  white-space: nowrap;
}
.cn-pulse .cn-ring-core::after {
  animation: cnPulse 2s ease infinite;
}
@keyframes cnPulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.6; }
}
.cn-metric {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 11px;
}
.cn-metric-dot {
  width: 6px; height: 6px;
  border-radius: 50%;
  background: #2DD4BF;
  animation: cnBlink 1.5s ease infinite;
}
@keyframes cnBlink {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.3; }
}
.cn-metric-label { color: #8B949E; }
.cn-metric-value { color: #2DD4BF; font-weight: 700; }
.cn-tactical-clock {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: #8B949E;
  font-variant-numeric: tabular-nums;
}

/* Cockpit main layout */
.cn-cockpit {
  flex: 1;
  display: flex;
  overflow: hidden;
}

/* Situation compass */
.cn-compass {
  width: 56px;
  background: #0D1117;
  border-right: 1px solid rgba(45, 212, 191, 0.1);
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 12px 0;
  gap: 4px;
  flex-shrink: 0;
  transition: width 0.3s;
}
.cn-compass:not(.cn-compact) { width: 140px; align-items: stretch; padding: 12px 8px; }
.cn-compass-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px;
  border-radius: 8px;
  cursor: pointer;
  color: #8B949E;
  transition: all 0.2s;
  font-size: 13px;
  font-weight: 600;
  white-space: nowrap;
}
.cn-compass-item:hover { color: #2DD4BF; background: rgba(45, 212, 191, 0.06); }
.cn-compass-item.cn-active { color: #2DD4BF; background: rgba(45, 212, 191, 0.12); }
.cn-compass-label { flex: 1; }
.cn-compass.cn-compact .cn-compass-label { display: none; }
.cn-compass-btn { color: #8B949E !important; transition: all 0.2s; }
.cn-compass-btn:hover { color: #2DD4BF !important; }

/* Core battlefield */
.cn-battlefield {
  flex: 1;
  overflow-y: auto;
  overflow-x: hidden;
  padding: 16px;
  min-width: 0;
}

/* Intelligence corridor */
.cn-intel-sidebar {
  width: 260px;
  background: #0D1117;
  border-left: 1px solid rgba(45, 212, 191, 0.1);
  padding: 12px;
  flex-shrink: 0;
  overflow-y: auto;
  transition: opacity 0.3s;
}
.cn-intel-sidebar.cn-hidden { opacity: 0; pointer-events: none; width: 0; padding: 0; overflow: hidden; }
.cn-intel-header {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 10px;
  padding-bottom: 8px;
  border-bottom: 1px solid rgba(45, 212, 191, 0.1);
}
.cn-intel-title { font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.1em; color: #8B949E; }
.cn-intel-items { display: flex; flex-direction: column; gap: 8px; }
.cn-intel-card {
  background: #161B22;
  border: 1px solid rgba(45, 212, 191, 0.1);
  border-radius: 6px;
  padding: 8px;
  display: flex;
  align-items: flex-start;
  gap: 8px;
  font-size: 11px;
  line-height: 1.4;
}
.cn-intel-warning { border-color: rgba(245, 158, 11, 0.3); }
.cn-intel-danger { border-color: rgba(239, 68, 68, 0.3); }
.cn-intel-info { border-color: rgba(45, 212, 191, 0.3); }
.cn-intel-text { flex: 1; color: #C9D1D9; }

/* Tactical command bar */
.cn-command-bar {
  height: 44px;
  background: #0D1117;
  border-top: 1px solid rgba(45, 212, 191, 0.1);
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 16px;
  flex-shrink: 0;
}
.cn-cmd-items { display: flex; gap: 8px; }
.cn-cmd-info { font-size: 11px; color: #8B949E; }
.cn-sandbox-label { color: #8B949E; }

/* Radar dialog */
.cn-radar-content { display: flex; flex-direction: column; gap: 10px; }
.cn-radar-stat { display: flex; justify-content: space-between; padding: 6px 0; border-bottom: 1px solid #21262D; }
.cn-radar-label { color: #8B949E; font-size: 13px; }
.cn-radar-value { font-weight: 700; font-size: 14px; }

/* Scrollbar */
.cn-battlefield::-webkit-scrollbar,
.cn-intel-sidebar::-webkit-scrollbar { width: 4px; }
.cn-battlefield::-webkit-scrollbar-thumb,
.cn-intel-sidebar::-webkit-scrollbar-thumb { background: #21262D; border-radius: 2px; }

/* Responsive */
@media (max-width: 768px) {
  .cn-compass { width: 44px; }
  .cn-intel-sidebar { display: none; }
  .cn-cmd-items { flex-wrap: wrap; }
  .cn-command-bar { height: auto; padding: 8px; }
}
</style>
