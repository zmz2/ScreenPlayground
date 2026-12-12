<template>
  <v-theme-provider theme="dark" with-background>
    <div class="fleet-shell" data-testid="fleet-maint-shell" :style="shellVars">
      <v-layout class="fleet-layout">
        <!-- Elder fixed status bar: always visible current context -->
        <div class="elder-status-bar">
          <div class="status-inner">
            <span class="status-icon">&#128737;</span>
            <span class="status-label">{{ store.statusBar.label }}</span>
            <span class="status-sep">·</span>
            <span class="status-sub">{{ store.statusBar.sub }}</span>
          </div>
        </div>

        <v-app-bar class="fleet-topbar" flat height="72">
          <div class="brand">
            <div class="brand-mark">
              <span class="mark-line" />
              <span class="mark-line short" />
            </div>
            <div class="brand-copy">
              <p class="kicker">fleet-maint</p>
              <h1>Fleet Maintenance Hub</h1>
            </div>
          </div>

          <div class="top-metrics">
            <div class="metric-pill">
              <span>Vehicles</span>
              <strong>{{ stats.totalVehicles }}</strong>
            </div>
            <div class="metric-pill">
              <span>Avg Health</span>
              <strong :class="`tone-${store.scoreTone(stats.averageScore)}`">{{ stats.averageScore }}</strong>
            </div>
            <div class="metric-pill">
              <span>Downtime</span>
              <strong>{{ stats.activeDowntime }}</strong>
            </div>
            <div class="metric-pill">
              <span>Pending Tasks</span>
              <strong>{{ stats.openTasks }}</strong>
            </div>
          </div>

          <v-spacer />

          <v-text-field
            class="top-search"
            density="compact"
            flat
            hide-details
            :model-value="store.search"
            placeholder="Search vehicles / tasks / parts / downtime"
            prepend-inner-icon="mdi-magnify"
            variant="solo"
            @update:model-value="store.setSearch"
          />

          <div class="top-actions">
            <v-tooltip text="Reset local data">
              <template #activator="{ props }">
                <v-btn
                  v-bind="props"
                  icon="mdi-rotate-right"
                  :loading="store.loading"
                  variant="text"
                  @click="resetWorkspace"
                />
              </template>
            </v-tooltip>
            <v-btn
              class="wizard-btn"
              color="warning"
              prepend-icon="mdi-wrench-clock-outline"
              variant="tonal"
              @click="router.push('/apps/fleet-maint/schedule')"
            >
              New Maintenance Task
            </v-btn>
          </div>
        </v-app-bar>

        <v-navigation-drawer
          class="fleet-drawer"
          permanent
          width="312"
        >
          <div class="drawer-head">
            <div class="drawer-title">
              <p class="kicker">Command Navigation</p>
              <strong>Main Navigation</strong>
            </div>
            <div class="drawer-meta">
              <span>Last Updated</span>
              <strong>{{ store.workspaceUpdatedAt || 'Not loaded' }}</strong>
            </div>
          </div>

          <v-list class="nav-list" density="compact" nav>
            <v-list-item
              v-for="item in store.navItems"
              :key="item.key"
              class="nav-item"
              :data-testid="'nav-' + item.key"
              rounded="lg"
              :to="item.path"
            >
              <template #prepend>
                <div class="nav-badge">{{ item.badge }}</div>
              </template>
              <v-list-item-title class="nav-label">{{ item.label }}</v-list-item-title>
              <v-list-item-subtitle class="nav-hint">{{ item.hint }}</v-list-item-subtitle>
            </v-list-item>
          </v-list>

          <div class="drawer-divider" />

          <!-- Context breadcrumb trail (elder UX: preserve navigation context) -->
          <div v-if="store.contextStack.length > 0" class="drawer-card context-trail">
            <div class="card-head">
              <span class="kicker">Navigation Trail</span>
              <v-btn class="clear-btn" size="x-small" variant="text" @click="store.contextStack.splice(0)">
                <v-icon icon="mdi-close" size="14" />
              </v-btn>
            </div>
            <div class="trail-list">
              <button
                v-for="ctx in store.contextStack.slice().reverse()"
                :key="ctx.ts"
                class="trail-item"
                type="button"
                @click="jumpContext(ctx)"
              >
                <v-icon class="trail-icon" icon="mdi-chevron-right" size="14" />
                <span>{{ ctx.label }}</span>
              </button>
            </div>
          </div>

          <div class="drawer-card">
            <div class="card-head">
              <span class="kicker">Recent Tip</span>
              <v-chip color="info" size="small" variant="tonal">Synced</v-chip>
            </div>
            <p class="card-text">
              {{ store.lastActionText || 'Start by checking health scores and alerts on the dashboard.' }}
            </p>
          </div>

          <div class="drawer-card">
            <div class="card-head">
              <span class="kicker">Quick Actions</span>
            </div>
            <div class="quick-grid">
              <v-btn
                color="info"
                prepend-icon="mdi-heart-pulse"
                size="small"
                variant="tonal"
                @click="router.push('/apps/fleet-maint/health')"
              >
                Open Health
              </v-btn>
              <v-btn
                color="warning"
                prepend-icon="mdi-calendar-clock"
                size="small"
                variant="tonal"
                @click="router.push('/apps/fleet-maint/schedule')"
              >
                Open Schedule
              </v-btn>
              <v-btn
                color="error"
                prepend-icon="mdi-alert-octagon-outline"
                size="small"
                variant="tonal"
                @click="router.push('/apps/fleet-maint/downtime')"
              >
                Downtime Follow-up
              </v-btn>
              <v-btn
                color="success"
                prepend-icon="mdi-cog-outline"
                size="small"
                variant="tonal"
                @click="router.push('/apps/fleet-maint/parts')"
              >
                Parts Lifespan
              </v-btn>
            </div>
          </div>
        </v-navigation-drawer>

        <v-main class="fleet-main">
          <div class="content-wrap">
            <slot />
          </div>
        </v-main>
      </v-layout>

      <FleetTaskWizard />
      <FleetOnboarding />
      <v-snackbar v-model="snackbar.open" :color="snackbar.color" timeout="2200">
        {{ snackbar.text }}
      </v-snackbar>
    </div>
  </v-theme-provider>
</template>

<script setup>
  import { computed, onMounted, reactive } from 'vue'
  import { useRouter } from 'vue-router'
  import FleetOnboarding from '@/apps/fleet-maint/components/FleetOnboarding.vue'
  import FleetTaskWizard from '@/apps/fleet-maint/components/FleetTaskWizard.vue'
  import { resetFleetWorkspace } from '@/apps/fleet-maint/services/mockApi'
  import { useFleetMaintStore } from '@/apps/fleet-maint/stores/fleetMaint'

  const router = useRouter()
  const store = useFleetMaintStore()

  const snackbar = reactive({ open: false, text: '', color: 'info' })

  const stats = computed(() => store.dashboardStats)
  const shellVars = computed(() => ({
    '--fm-accent': '#f5c84c',
    '--fm-accent2': '#46d3ff',
    '--fm-panel': 'rgba(16, 19, 22, 0.76)',
    '--fm-panel2': 'rgba(20, 24, 28, 0.92)',
    '--fm-border': 'rgba(255, 255, 255, 0.10)',
    '--fm-text': 'rgba(245, 246, 248, 0.92)',
    '--fm-mute': 'rgba(245, 246, 248, 0.64)',
  }))

  onMounted(async () => {
    await store.ensureWorkspace()
    store.updateStatusBar()
    // Expose reset helper on window for verification harness (avoids dynamic import() hang)
    if (typeof window !== 'undefined') {
      window.__FLEET_RESET__ = async () => {
        const snapshot = await resetFleetWorkspace()
        store.vehicles = snapshot.vehicles || []
        store.tasks = snapshot.tasks || []
        store.downtimeCases = snapshot.downtimeCases || []
        store.parts = snapshot.parts || []
        store.lastActionText = snapshot.lastActionText || 'Workspace data has been reset.'
        store.workspaceUpdatedAt = snapshot.updatedAt || ''
        store.selectedVehicleId = store.vehicles[0]?.id || ''
        store.selectedPartId = store.parts[0]?.id || ''
        store.selectedDowntimeId = store.downtimeCases[0]?.id || ''
        return snapshot
      }
    }
  })

  function jumpContext (ctx) {
    switch (ctx.type) {
      case 'vehicle': {
        store.selectVehicle(ctx.id)
        router.push('/apps/fleet-maint/health')

        break
      }
      case 'part': {
        store.selectPart(ctx.id)
        router.push('/apps/fleet-maint/parts')

        break
      }
      case 'downtime': {
        store.selectDowntime(ctx.id)
        router.push('/apps/fleet-maint/downtime')

        break
      }
    // No default
    }
  }

  async function resetWorkspace () {
    store.loading = true
    store.error = ''
    try {
      const snapshot = await resetFleetWorkspace()
      store.vehicles = snapshot.vehicles || []
      store.tasks = snapshot.tasks || []
      store.downtimeCases = snapshot.downtimeCases || []
      store.parts = snapshot.parts || []
      store.lastActionText = snapshot.lastActionText || 'Workspace data has been reset.'
      store.workspaceUpdatedAt = snapshot.updatedAt || ''
      store.selectedVehicleId = store.vehicles[0]?.id || ''
      store.selectedPartId = store.parts[0]?.id || ''
      store.selectedDowntimeId = store.downtimeCases[0]?.id || ''
      snackbar.text = 'Local data has been reset'
      snackbar.color = 'info'
      snackbar.open = true
    } catch (error) {
      snackbar.text = error?.message || 'Reset failed'
      snackbar.color = 'error'
      snackbar.open = true
    } finally {
      store.loading = false
    }
  }
</script>

<style scoped>
.fleet-shell {
  min-height: 100vh;
  color: var(--fm-text);
  background:
    radial-gradient(circle at 20% 10%, rgba(70, 211, 255, 0.12), transparent 40%),
    radial-gradient(circle at 70% 20%, rgba(245, 200, 76, 0.11), transparent 46%),
    linear-gradient(180deg, #0c0f12 0%, #07090b 100%);
  position: relative;
  overflow-x: hidden;
  font-size: 18px;
}

.fleet-shell::before {
  content: "";
  position: absolute;
  inset: 0;
  background:
    repeating-linear-gradient(
      90deg,
      rgba(255, 255, 255, 0.02) 0px,
      rgba(255, 255, 255, 0.02) 1px,
      transparent 1px,
      transparent 28px
    ),
    repeating-linear-gradient(
      0deg,
      rgba(255, 255, 255, 0.015) 0px,
      rgba(255, 255, 255, 0.015) 1px,
      transparent 1px,
      transparent 22px
    );
  opacity: 0.55;
  pointer-events: none;
  mix-blend-mode: overlay;
}

.fleet-layout {
  position: relative;
  z-index: 1;
  min-width: 0;
}

.fleet-topbar {
  border-bottom: 1px solid var(--fm-border);
  background: linear-gradient(180deg, rgba(12, 15, 18, 0.92), rgba(10, 12, 15, 0.72));
  backdrop-filter: blur(10px);
}

.fleet-topbar :deep(.v-toolbar__content) {
  flex-wrap: wrap;
  gap: 4px;
  padding: 0 8px;
}

/* Elder fixed status bar */
.elder-status-bar {
  position: sticky;
  top: 0;
  z-index: 100;
  background: linear-gradient(90deg, rgba(245, 200, 76, 0.14) 0%, rgba(70, 211, 255, 0.10) 100%);
  border-bottom: 1px solid rgba(245, 200, 76, 0.18);
  padding: 10px 20px;
  backdrop-filter: blur(8px);
}

.status-inner {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 0 24px;
}

.status-icon {
  font-size: 18px;
}

.status-label {
  font-weight: 700;
  font-size: 18px;
  color: rgba(245, 200, 76, 0.95);
  letter-spacing: 0.02em;
}

.status-sep {
  color: rgba(245, 200, 76, 0.45);
}

.status-sub {
  font-size: 18px;
  color: rgba(148, 163, 184, 0.88);
}

.brand {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
  flex-shrink: 0;
}

.brand-copy h1 {
  margin: 0;
  font-size: 20px;
  letter-spacing: 0.02em;
  white-space: nowrap;
}

.kicker {
  margin: 0;
  font-size: 16px;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  color: var(--fm-mute);
}

@media (max-width: 1100px) {
  .brand-copy .kicker {
    display: none;
  }
  .brand-copy h1 {
    font-size: 17px;
  }
}

@media (max-width: 768px) {
  .brand-copy h1 {
    font-size: 15px;
  }
}

.brand-mark {
  width: 18px;
  height: 18px;
  display: grid;
  gap: 4px;
  flex-shrink: 0;
}

.mark-line {
  height: 2px;
  background: linear-gradient(90deg, var(--fm-accent2), var(--fm-accent));
  border-radius: 999px;
  box-shadow: 0 0 14px rgba(70, 211, 255, 0.28);
}

.mark-line.short {
  width: 12px;
  opacity: 0.9;
}

.top-metrics {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 10px;
  align-items: center;
  margin-left: 18px;
  max-width: 460px;
  width: 100%;
  flex-shrink: 0;
}

@media (max-width: 1500px) {
  .top-metrics {
    max-width: 360px;
    gap: 6px;
  }
  .metric-pill {
    padding: 6px 8px;
  }
  .metric-pill span {
    font-size: 14px;
  }
  .metric-pill strong {
    font-size: 17px;
  }
}

@media (max-width: 1200px) {
  .top-metrics {
    display: none;
  }
}

.metric-pill {
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 16px;
  padding: 10px 12px;
  background: rgba(18, 22, 26, 0.64);
}

.metric-pill span {
  display: block;
  font-size: 16px;
  color: var(--fm-mute);
}

.metric-pill strong {
  display: block;
  margin-top: 4px;
  font-size: 20px;
  letter-spacing: 0.02em;
}

.tone-green {
  color: #7ef0b1;
}
.tone-blue {
  color: #7ad8ff;
}
.tone-yellow {
  color: #ffd56a;
}
.tone-red {
  color: #ff7c7c;
}

.top-search {
  max-width: 340px;
  width: 100%;
  flex-shrink: 1;
  min-width: 180px;
}

@media (max-width: 1200px) {
  .top-search {
    max-width: 220px;
  }
}

@media (max-width: 900px) {
  .top-search {
    max-width: 160px;
  }
}

@media (max-width: 700px) {
  .top-search {
    display: none;
  }
}

.top-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  padding-right: 8px;
  flex-shrink: 0;
}

.wizard-btn {
  border: 1px solid rgba(245, 200, 76, 0.24);
  font-size: 18px;
  min-height: 48px;
  white-space: nowrap;
}

@media (max-width: 900px) {
  .wizard-btn span:not(.v-icon) {
    display: none;
  }
  .wizard-btn {
    min-width: 48px;
    padding: 0 12px;
  }
}

.fleet-drawer {
  border-right: 1px solid var(--fm-border);
  background: linear-gradient(180deg, rgba(12, 15, 18, 0.88), rgba(8, 10, 12, 0.96));
}

.drawer-head {
  padding: 16px 14px 10px;
}

.drawer-title strong {
  display: block;
  margin-top: 2px;
  font-size: 20px;
}

.drawer-meta {
  margin-top: 10px;
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 14px;
  padding: 10px 12px;
  background: rgba(16, 19, 22, 0.6);
}

.drawer-meta span {
  display: block;
  color: var(--fm-mute);
  font-size: 16px;
}

.drawer-meta strong {
  display: block;
  margin-top: 4px;
  font-size: 18px;
}

.nav-list {
  padding: 0 10px 8px;
}

.nav-item {
  border: 1px solid rgba(255, 255, 255, 0.06);
  margin-top: 8px;
  background: rgba(16, 19, 22, 0.45);
}

.nav-badge {
  width: 34px;
  height: 34px;
  display: grid;
  place-items: center;
  border-radius: 12px;
  background: linear-gradient(180deg, rgba(245, 200, 76, 0.26), rgba(70, 211, 255, 0.12));
  border: 1px solid rgba(255, 255, 255, 0.08);
  font-size: 16px;
  letter-spacing: 0.12em;
  color: rgba(245, 246, 248, 0.9);
}

.nav-label {
  font-weight: 650;
  letter-spacing: 0.02em;
  font-size: 18px;
}

.nav-hint {
  color: var(--fm-mute);
  font-size: 16px;
}

.drawer-divider {
  height: 1px;
  margin: 12px 14px;
  background: rgba(255, 255, 255, 0.07);
}

.drawer-card {
  margin: 0 12px 12px;
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 18px;
  background: rgba(12, 15, 18, 0.6);
  padding: 12px 12px 12px;
}

.card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.card-text {
  margin: 10px 0 0;
  color: rgba(245, 246, 248, 0.76);
  line-height: 1.5;
  font-size: 18px;
}

.context-trail {
  border-color: rgba(70, 211, 255, 0.14);
}

.trail-list {
  margin-top: 8px;
  display: grid;
  gap: 4px;
}

.trail-item {
  display: flex;
  align-items: center;
  gap: 4px;
  background: rgba(70, 211, 255, 0.06);
  border: 1px solid rgba(70, 211, 255, 0.08);
  border-radius: 10px;
  padding: 8px 10px;
  color: rgba(70, 211, 255, 0.88);
  font-size: 18px;
  cursor: pointer;
  text-align: left;
  transition: background 120ms ease;
  min-height: 44px;
}

.trail-item:hover {
  background: rgba(70, 211, 255, 0.12);
}

.trail-icon {
  color: rgba(70, 211, 255, 0.5);
  flex-shrink: 0;
}

.clear-btn {
  min-width: 20px;
  height: 20px;
  color: rgba(245, 246, 248, 0.48);
}

.quick-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
  margin-top: 10px;
}

.fleet-main {
  padding: 92px 16px 32px;
  min-width: 0;
  flex: 1 1 0%;
  overflow: hidden;
}

@media (max-width: 960px) {
  .fleet-main {
    padding: 80px 12px 24px;
  }
}

.content-wrap {
  max-width: 100%;
  width: 100%;
  min-width: 0;
  box-sizing: border-box;
}
</style>
