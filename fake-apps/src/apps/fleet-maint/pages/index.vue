<template>
  <FleetMaintShell>
    <!-- Newbie Guide Strip: Fixed top, non-overlay, functional guide -->
    <div v-if="showGuideStrip" class="fm-guide-strip">
      <div class="guide-strip-inner">
        <span class="guide-strip-icon">&#128737;</span>
        <div class="guide-strip-content">
          <strong>Fleet Maintenance: Check Scores → Select Task → Create Work Order → Close Downtime</strong>
          <small>Current step: {{ currentGuideStep }} | Click Create Work Order to start | Health scores: Green/Blue/Yellow/Red</small>
        </div>
        <button class="guide-strip-btn" :disabled="guideLoading" type="button" @click="dismissGuideStrip">
          <span v-if="guideLoading" class="btn-loading-sm" />
          {{ guideLoading ? 'Closing...' : 'Collapse' }}
        </button>
      </div>
    </div>

    <!-- Elder Context Banner: Prominent fixed top showing current vehicle/task context -->
    <div v-if="selectedContext" class="elder-context-banner">
      <div class="banner-icon">&#128737;</div>
      <div class="banner-content">
        <div class="banner-label">Continue Working</div>
        <div class="banner-title">{{ selectedContext.title }}</div>
        <div class="banner-meta">
          <span class="banner-badge primary">{{ selectedContext.type }}</span>
          <span v-if="selectedContext.score" class="banner-badge" :class="'score-' + selectedContext.scoreTone">{{ selectedContext.score }} pts</span>
          <span v-if="selectedContext.status" class="banner-badge">{{ selectedContext.status }}</span>
          <span v-if="selectedContext.priority" class="banner-badge" :class="'prio-' + selectedContext.priority">{{ selectedContext.priority === 'urgent' ? 'Urgent' : selectedContext.priority === 'high' ? 'High' : 'Normal' }}</span>
        </div>
      </div>
      <button class="banner-action" type="button" @click="continueContext">
        Continue Working
      </button>
    </div>

    <div class="page" data-testid="fleet-maint-index">
      <!-- Top bar with title and quick create button -->
      <header class="page-head">
        <div>
          <p class="kicker">Dashboard</p>
          <h2>Fleet Maintenance Overview</h2>
          <p class="sub">Health scores, maintenance scheduling, downtime closure, and parts lifespan — all in one view.</p>
        </div>
        <div class="head-actions">
          <v-btn
            class="elder-btn"
            color="warning"
            prepend-icon="mdi-wrench-clock"
            variant="flat"
            @click="openWizard"
          >
            Create Work Order
          </v-btn>
          <v-btn
            class="elder-btn"
            color="info"
            prepend-icon="mdi-heart-pulse"
            variant="tonal"
            @click="router.push('/apps/fleet-maint/health')"
          >
            Health Scores
          </v-btn>
        </div>
      </header>

      <!-- Key Metric Cards Row -->
      <section class="metric-row">
        <div class="metric-card">
          <div class="metric-icon-wrap">
            <span class="metric-icon">&#128666;</span>
          </div>
          <div class="metric-body">
            <strong class="metric-num">{{ stats.totalVehicles }}</strong>
            <span class="metric-label">Total Vehicles</span>
          </div>
        </div>
        <div class="metric-card metric-warn">
          <div class="metric-icon-wrap">
            <span class="metric-icon">&#9888;</span>
          </div>
          <div class="metric-body">
            <strong class="metric-num">{{ stats.activeDowntime }}</strong>
            <span class="metric-label">Vehicles Down</span>
          </div>
        </div>
        <div class="metric-card metric-task">
          <div class="metric-icon-wrap">
            <span class="metric-icon">&#128203;</span>
          </div>
          <div class="metric-body">
            <strong class="metric-num">{{ stats.openTasks }}</strong>
            <span class="metric-label">Pending Orders</span>
          </div>
        </div>
        <div class="metric-card metric-parts">
          <div class="metric-icon-wrap">
            <span class="metric-icon">&#9881;</span>
          </div>
          <div class="metric-body">
            <strong class="metric-num">{{ urgentPartsCount }}</strong>
            <span class="metric-label">High-Risk Parts</span>
          </div>
        </div>
        <div class="metric-card metric-score">
          <div class="metric-icon-wrap">
            <span class="metric-icon">&#128155;</span>
          </div>
          <div class="metric-body">
            <strong class="metric-num" :class="'tone-' + store.scoreTone(stats.averageScore)">{{ stats.averageScore }}</strong>
            <span class="metric-label">Avg Health Score</span>
          </div>
        </div>
      </section>

      <!-- Core Risk Area: Fleet Score + Top Pending Tasks -->
      <section class="risk-section">
        <div class="risk-left">
          <v-card class="panel" rounded="xl" variant="tonal">
            <div class="panel-head">
              <div>
                <p class="kicker">Fleet Risk</p>
                <h3>Overall Score</h3>
              </div>
              <v-chip
                :color="riskLevelColor"
                size="small"
                variant="tonal"
              >
                {{ riskLevelText }}
              </v-chip>
            </div>
            <div class="score-card-body">
              <div class="big-score">
                <span class="big-score-num" :class="'tone-' + store.scoreTone(stats.averageScore)">{{ stats.averageScore }}</span>
                <small>/100</small>
              </div>
              <v-progress-linear
                class="score-bar"
                :color="scoreProgressColor"
                height="12"
                :model-value="stats.averageScore"
                rounded
              />
              <div class="score-factors">
                <div class="factor-item">
                  <span>Downtime</span>
                  <strong>{{ stats.activeDowntime }}</strong>
                </div>
                <div class="factor-item">
                  <span>Pending Orders</span>
                  <strong>{{ stats.openTasks }}</strong>
                </div>
                <div class="factor-item">
                  <span>High-Risk Parts</span>
                  <strong>{{ urgentPartsCount }}</strong>
                </div>
              </div>
            </div>
          </v-card>
        </div>
        <div class="risk-right">
          <v-card class="panel" rounded="xl" variant="tonal">
            <div class="panel-head">
              <div>
                <p class="kicker">Pending Orders</p>
                <h3>Top 3 High Priority</h3>
              </div>
              <v-btn color="warning" size="small" variant="tonal" @click="router.push('/apps/fleet-maint/schedule')">
                View All
              </v-btn>
            </div>
            <div class="list">
              <div
                v-for="t in pendingTasksTop3"
                :key="t.id"
                class="row"
                @click="router.push({ path: '/apps/fleet-maint/schedule', query: { highlightId: t.id } })"
              >
                <div>
                  <strong>{{ t.title }}</strong>
                  <p class="muted">{{ t.vehicleName }} · {{ t.scheduleDate }} · {{ t.assignee }}</p>
                </div>
                <v-chip class="status-chip" :color="taskPriorityColor(t.priority)" size="small" variant="outlined">
                  {{ taskPriorityLabel(t.priority) }}
                </v-chip>
              </div>
              <div v-if="pendingTasksTop3.length === 0" class="empty">
                <v-icon icon="mdi-calendar-check-outline" size="28" />
                <p>No high-priority pending orders</p>
              </div>
            </div>
          </v-card>
        </div>
      </section>

      <!-- Middle Area: Downtime Events + Health Warning Vehicles -->
      <section class="middle-section">
        <div class="middle-left">
          <v-card class="panel" rounded="xl" variant="tonal">
            <div class="panel-head">
              <div>
                <p class="kicker">Downtime Events</p>
                <h3>Unresolved</h3>
              </div>
              <v-btn color="error" size="small" variant="tonal" @click="router.push('/apps/fleet-maint/downtime')">
                View All
              </v-btn>
            </div>
            <div class="list">
              <div
                v-for="c in activeDowntimeCases.slice(0, 4)"
                :key="c.id"
                class="row"
              >
                <div class="row-main" @click="openDowntime(c.id)">
                  <strong>{{ c.vehicleName }}</strong>
                  <p class="muted">{{ c.issue }} · {{ c.status }}</p>
                </div>
                <v-btn
                  color="error"
                  size="small"
                  variant="tonal"
                  @click="advanceDowntimeDirect(c.id)"
                >
                  Advance Handling
                </v-btn>
              </div>
              <div v-if="activeDowntimeCases.length === 0" class="empty">
                <v-icon icon="mdi-check-circle-outline" size="28" />
                <p>No downtime events, keep it up</p>
              </div>
            </div>
          </v-card>
        </div>
        <div class="middle-right">
          <v-card class="panel" rounded="xl" variant="tonal">
            <div class="panel-head">
              <div>
                <p class="kicker">Health Alerts</p>
                <h3>High-Risk Vehicles</h3>
              </div>
              <v-btn color="info" size="small" variant="tonal" @click="router.push('/apps/fleet-maint/health')">
                View All
              </v-btn>
            </div>
            <div class="list">
              <div
                v-for="v in dangerVehicles.slice(0, 4)"
                :key="v.id"
                class="row"
                @click="openVehicle(v.id)"
              >
                <div>
                  <strong>{{ v.name }}</strong>
                  <p class="muted">{{ v.plate }} · {{ (v.tags || []).slice(0, 2).join(' / ') || 'Normal' }}</p>
                </div>
                <FleetToneChip :text="String(v.score)" :tone="store.scoreTone(v.score)" />
              </div>
              <div v-if="dangerVehicles.length === 0" class="empty">
                <v-icon icon="mdi-heart-pulse" size="28" />
                <p>All vehicles are in good health</p>
              </div>
            </div>
          </v-card>
        </div>
      </section>

      <!-- Bottom Area: Parts Inventory Low Alert -->
      <section class="bottom-section">
        <v-card class="panel" rounded="xl" variant="tonal">
          <div class="panel-head">
            <div>
              <p class="kicker">Parts Inventory</p>
              <h3>Low Stock Alerts</h3>
            </div>
            <v-btn color="success" size="small" variant="tonal" @click="router.push('/apps/fleet-maint/parts')">
              View All
            </v-btn>
          </div>
          <div class="list parts-list">
            <div
              v-for="p in urgentParts.slice(0, 5)"
              :key="p.id"
              class="row"
              @click="openPart(p.id)"
            >
              <div>
                <strong>{{ p.vehicleName }} · {{ p.name }}</strong>
                <p class="muted">Remaining {{ p.remainingPercent }}% · {{ p.remainingDays }} days · {{ p.remainingKm }} km</p>
              </div>
              <v-btn
                color="warning"
                :disabled="creatingTaskId !== null"
                :loading="creatingTaskId === p.id"
                size="small"
                variant="tonal"
                @click.stop="quickCreate(p.id)"
              >
                Quick Create Task
              </v-btn>
            </div>
            <div v-if="urgentParts.length === 0" class="empty">
              <v-icon icon="mdi-shield-check-outline" size="28" />
              <p>All parts are well-stocked, no alerts</p>
            </div>
          </div>
        </v-card>
      </section>
    </div>

    <v-snackbar v-model="snack.open" :color="snack.color" timeout="2200">
      {{ snack.text }}
    </v-snackbar>
  </FleetMaintShell>
</template>

<script setup>
  import { computed, onMounted, reactive, ref } from 'vue'
  import { useRouter } from 'vue-router'
  import FleetMaintShell from '@/apps/fleet-maint/components/FleetMaintShell.vue'
  import FleetToneChip from '@/apps/fleet-maint/components/FleetToneChip.vue'
  import { useFleetMaintStore } from '@/apps/fleet-maint/stores/fleetMaint'

  const router = useRouter()
  const store = useFleetMaintStore()
  const snack = reactive({ open: false, text: '', color: 'info' })
  const creatingTaskId = ref(null)

  // Newbie Guide State
  const GUIDE_KEY = 'fm_guide_strip_v1'
  const showGuideStrip = ref(false)
  const guideLoading = ref(false)

  const currentGuideStep = computed(() => {
    if (store.filteredVehicles.length > 0) return 'View health scores'
    if (store.upcomingTasks.length > 0) return 'Process maintenance tasks'
    return 'Get started'
  })

  function checkGuide () {
    try {
      showGuideStrip.value = !localStorage.getItem(GUIDE_KEY)
    } catch {
      showGuideStrip.value = false
    }
  }

  async function dismissGuideStrip () {
    if (guideLoading.value) return
    guideLoading.value = true
    try {
      await new Promise(resolve => setTimeout(resolve, 200))
      showGuideStrip.value = false
      try {
        localStorage.setItem(GUIDE_KEY, 'true')
      } catch {}
    } finally {
      guideLoading.value = false
    }
  }

  // Elder Context Banner
  const selectedContext = computed(() => {
    const ctx = store.contextStack.at(-1)
    if (!ctx) return null
    if (ctx.type === 'vehicle') {
      const v = store.vehicles.find(x => x.id === ctx.id)
      return {
        title: v?.name || ctx.label,
        type: 'Vehicle',
        score: v?.score,
        scoreTone: store.scoreTone(v?.score),
        status: v ? `Score ${v.score}` : null,
      }
    }
    if (ctx.type === 'part') {
      const p = store.parts.find(x => x.id === ctx.id)
      return {
        title: ctx.label,
        type: 'Part',
        priority: p?.remainingPercent < 25 ? 'urgent' : 'high',
        status: p ? `Remaining ${p.remainingPercent}%` : null,
      }
    }
    if (ctx.type === 'downtime') {
      const d = store.downtimeCases.find(x => x.id === ctx.id)
      return {
        title: ctx.label,
        type: 'Downtime',
        status: d?.status,
        priority: d?.priority,
      }
    }
    return null
  })

  function continueContext () {
    const ctx = store.contextStack.at(-1)
    if (!ctx) return
    switch (ctx.type) {
      case 'vehicle': {
        router.push('/apps/fleet-maint/health')
        break
      }
      case 'part': {
        router.push('/apps/fleet-maint/parts')
        break
      }
      case 'downtime': {
        router.push('/apps/fleet-maint/downtime')
        break
      }
    }
  }

  function showToast (message, type = 'success') {
    snack.text = message
    snack.color = type === 'error' ? 'error' : 'success'
    snack.open = true
  }

  const stats = computed(() => store.dashboardStats)

  const urgentPartsCount = computed(() => store.urgentParts.length)

  // Pending tasks TOP3 (high priority)
  const pendingTasksTop3 = computed(() => {
    return store.tasks
      .filter(t => t.status !== 'Completed')
      .sort((a, b) => {
        const prioOrder = { High: 0, Medium: 1, Low: 2 }
        return (prioOrder[a.priority] ?? 1) - (prioOrder[b.priority] ?? 1)
      })
      .slice(0, 3)
  })

  // Active downtime cases (not yet completed)
  const activeDowntimeCases = computed(() => {
    return store.downtimeCases
      .filter(c => c.status !== 'Restored')
      .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
  })

  // Danger vehicles (score < 70)
  const dangerVehicles = computed(() => {
    return store.vehicles
      .filter(v => v.score < 70)
      .sort((a, b) => a.score - b.score)
  })

  // Urgent parts
  const urgentParts = computed(() => store.urgentParts)

  // Risk level text and color
  const riskLevelText = computed(() => {
    const score = stats.value.averageScore
    if (score >= 85) return 'Low Risk'
    if (score >= 70) return 'Medium Risk'
    return 'High Risk'
  })

  const riskLevelColor = computed(() => {
    const score = stats.value.averageScore
    if (score >= 85) return 'success'
    if (score >= 70) return 'warning'
    return 'error'
  })

  const scoreProgressColor = computed(() => {
    const tone = store.scoreTone(stats.value.averageScore)
    const map = { green: 'success', blue: 'info', yellow: 'warning', red: 'error' }
    return map[tone] || 'info'
  })

  function taskPriorityColor (priority) {
    const map = { High: 'error', Medium: 'warning', Low: 'info' }
    return map[priority] || 'info'
  }

  function taskPriorityLabel (priority) {
    const map = { High: 'High', Medium: 'Medium', Low: 'Low' }
    return map[priority] || 'Normal'
  }

  onMounted(async () => {
    checkGuide()
    await store.ensureWorkspace()
  })

  function openVehicle (id) {
    const vehicle = store.vehicles.find(v => v.id === id)
    store.selectVehicle(id)
    store.pushContext({ type: 'vehicle', id, label: vehicle?.name || 'Vehicle', fromPath: '/apps/fleet-maint' })
    showToast(`Selected: ${vehicle?.name || 'Vehicle'}`, 'success')
    router.push('/apps/fleet-maint/health')
  }

  function openDowntime (id) {
    const downtime = store.downtimeCases.find(c => c.id === id)
    store.selectDowntime(id)
    store.pushContext({ type: 'downtime', id, label: downtime?.vehicleName || 'Downtime Record', fromPath: '/apps/fleet-maint' })
    showToast('Downtime record selected', 'success')
    router.push('/apps/fleet-maint/downtime')
  }

  function openPart (id) {
    const part = store.parts.find(p => p.id === id)
    store.selectPart(id)
    store.pushContext({ type: 'part', id, label: part ? `${part.vehicleName} · ${part.name}` : 'Part', fromPath: '/apps/fleet-maint' })
    router.push('/apps/fleet-maint/parts')
  }

  async function quickCreate (partId) {
    creatingTaskId.value = partId
    try {
      await store.createTaskFromPart(partId, { source: 'Dashboard - Quick Create' })
      showToast('Task created successfully', 'success')
      router.push('/apps/fleet-maint/schedule')
    } catch (error) {
      showToast(error?.message || 'Creation failed', 'error')
    } finally {
      creatingTaskId.value = null
    }
  }

  function openWizard () {
    store.openWizard({ source: 'Dashboard - Quick Create' })
  }

  async function advanceDowntimeDirect (caseId) {
    store.selectDowntime(caseId)
    store.pushContext({ type: 'downtime', id: caseId, label: store.downtimeCases.find(c => c.id === caseId)?.vehicleName || 'Downtime', fromPath: '/apps/fleet-maint' })
    router.push('/apps/fleet-maint/downtime')
  }
</script>

<style scoped>
/* ===== Newbie Guide Strip ===== */
.fm-guide-strip {
  position: sticky;
  top: 0;
  z-index: 50;
  margin-bottom: 12px;
  border-radius: 12px;
  background: linear-gradient(135deg, rgba(245, 200, 76, 0.15) 0%, rgba(70, 211, 255, 0.1) 100%);
  border: 1px solid rgba(245, 200, 76, 0.3);
  box-shadow: 0 4px 14px rgba(245, 200, 76, 0.12);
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
  min-width: 0;
}

.guide-strip-content strong {
  display: block;
  font-size: 16px;
  color: #f5c84c;
  font-weight: 700;
}

.guide-strip-content small {
  display: block;
  font-size: 14px;
  color: #c8ddf0;
  margin-top: 2px;
}

.guide-strip-btn {
  border: 1px solid rgba(245, 200, 76, 0.3);
  border-radius: 8px;
  background: rgba(245, 200, 76, 0.1);
  color: #f5c84c;
  padding: 8px 16px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  flex-shrink: 0;
  min-height: 40px;
  min-width: 80px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  transition: all 0.2s ease;
}

.guide-strip-btn:hover:not(:disabled) {
  background: rgba(245, 200, 76, 0.2);
}

.guide-strip-btn:disabled {
  opacity: 0.7;
  cursor: not-allowed;
}

.btn-loading-sm {
  display: inline-block;
  width: 12px;
  height: 12px;
  border: 2px solid rgba(245, 200, 76, 0.3);
  border-top-color: #f5c84c;
  border-radius: 50%;
  animation: spin 0.7s linear infinite;
}

/* ===== Elder Context Banner ===== */
.elder-context-banner {
  position: sticky;
  top: 0;
  z-index: 80;
  display: flex;
  align-items: center;
  gap: 16px;
  border: 2.5px solid rgba(245, 200, 76, 0.5);
  border-radius: 18px;
  background: linear-gradient(135deg, rgba(15, 20, 28, 0.98) 0%, rgba(10, 14, 20, 0.96) 100%);
  padding: 14px 20px;
  margin-bottom: 14px;
  box-shadow: 0 10px 40px rgba(0, 0, 0, 0.5), 0 0 0 1px rgba(245, 200, 76, 0.15) inset, 0 0 30px rgba(245, 200, 76, 0.08);
  animation: fmBannerSlideIn 0.35s cubic-bezier(0.34, 1.56, 0.64, 1);
}

@keyframes fmBannerSlideIn {
  from { opacity: 0; transform: translateY(-16px); }
  to { opacity: 1; transform: translateY(0); }
}

.banner-icon {
  font-size: 24px;
  opacity: 0.9;
  flex-shrink: 0;
}

.banner-content {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.banner-label {
  font-size: 14px;
  font-weight: 800;
  color: #f5c84c;
  text-transform: uppercase;
  letter-spacing: 0.1em;
}

.banner-title {
  font-size: 18px;
  font-weight: 900;
  color: #f0f4ff;
  letter-spacing: -0.01em;
}

.banner-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.banner-badge {
  font-size: 14px;
  font-weight: 700;
  padding: 4px 12px;
  border-radius: 10px;
  background: rgba(245, 200, 76, 0.1);
  border: 1.5px solid rgba(245, 200, 76, 0.2);
  color: #d8e8f5;
}

.banner-badge.primary {
  background: rgba(245, 200, 76, 0.18);
  border-color: rgba(245, 200, 76, 0.35);
  color: #f5c84c;
  font-weight: 800;
}

.banner-badge.score-green { color: #7ef0b1; }
.banner-badge.score-blue { color: #7ad8ff; }
.banner-badge.score-yellow { color: #ffd56a; }
.banner-badge.score-red { color: #ff7c7c; }

.banner-badge.prio-urgent {
  background: rgba(255, 124, 124, 0.2);
  border-color: rgba(255, 124, 124, 0.35);
  color: #ff7c7c;
}

.banner-badge.prio-high {
  background: rgba(255, 213, 106, 0.15);
  border-color: rgba(255, 213, 106, 0.3);
  color: #ffd56a;
}

.banner-action {
  padding: 10px 20px;
  border-radius: 12px;
  border: none;
  background: linear-gradient(135deg, rgba(245, 200, 76, 0.85) 0%, rgba(200, 160, 30, 0.9) 100%);
  color: #0c0f12;
  font-size: 16px;
  font-weight: 800;
  cursor: pointer;
  white-space: nowrap;
  min-height: 44px;
  min-width: 100px;
  transition: all 0.2s ease;
  box-shadow: 0 6px 20px rgba(245, 200, 76, 0.3);
  flex-shrink: 0;
}

.banner-action:hover {
  background: linear-gradient(135deg, rgba(245, 200, 76, 0.95) 0%, rgba(200, 160, 30, 1) 100%);
  transform: translateY(-1px);
  box-shadow: 0 6px 18px rgba(245, 200, 76, 0.35);
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

/* ===== Page Header ===== */
.page-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 12px;
  flex-wrap: wrap;
  margin-bottom: 14px;
}

.page-head h2 {
  margin: 6px 0 0;
  font-size: 24px;
  letter-spacing: 0.01em;
}

.sub {
  margin: 6px 0 0;
  color: #a0b8d0;
  max-width: 70ch;
  font-size: 16px;
}

.head-actions {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
  align-items: center;
}

/* Elder: larger buttons */
.elder-btn {
  min-height: 44px;
  font-size: 16px;
  padding: 0 18px;
}

.kicker {
  margin: 0;
  font-size: 14px;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  color: rgba(245, 246, 248, 0.64);
}

/* ===== Metric Cards Row ===== */
.metric-row {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 12px;
  margin-bottom: 14px;
}

@media (max-width: 1100px) {
  .metric-row {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

@media (max-width: 700px) {
  .metric-row {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 460px) {
  .metric-row {
    grid-template-columns: 1fr;
  }
}

.metric-card {
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 16px;
  background: rgba(16, 19, 22, 0.58);
  padding: 14px 16px;
  display: flex;
  align-items: center;
  gap: 14px;
  transition: all 0.2s ease;
}

.metric-card:hover {
  background: rgba(20, 24, 28, 0.7);
  border-color: rgba(255, 255, 255, 0.12);
}

.metric-card.metric-warn {
  border-color: rgba(255, 124, 124, 0.2);
  background: rgba(255, 124, 124, 0.06);
}

.metric-card.metric-task {
  border-color: rgba(245, 200, 76, 0.2);
  background: rgba(245, 200, 76, 0.06);
}

.metric-card.metric-parts {
  border-color: rgba(255, 165, 0, 0.2);
  background: rgba(255, 165, 0, 0.06);
}

.metric-card.metric-score {
  border-color: rgba(70, 211, 255, 0.2);
  background: rgba(70, 211, 255, 0.06);
}

.metric-icon-wrap {
  width: 48px;
  height: 48px;
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.06);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.metric-card.metric-warn .metric-icon-wrap {
  background: rgba(255, 124, 124, 0.12);
}

.metric-card.metric-task .metric-icon-wrap {
  background: rgba(245, 200, 76, 0.12);
}

.metric-card.metric-parts .metric-icon-wrap {
  background: rgba(255, 165, 0, 0.12);
}

.metric-card.metric-score .metric-icon-wrap {
  background: rgba(70, 211, 255, 0.12);
}

.metric-icon {
  font-size: 24px;
}

.metric-body {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.metric-num {
  font-size: 28px;
  font-weight: 800;
  letter-spacing: -0.02em;
  line-height: 1;
}

.tone-green { color: #7ef0b1; }
.tone-blue { color: #7ad8ff; }
.tone-yellow { color: #ffd56a; }
.tone-red { color: #ff7c7c; }

.metric-label {
  font-size: 14px;
  color: #8a9fb5;
  white-space: nowrap;
}

/* ===== Risk Section ===== */
.risk-section {
  display: grid;
  grid-template-columns: 1fr 1.5fr;
  gap: 12px;
  margin-bottom: 14px;
}

@media (max-width: 1100px) {
  .risk-section {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 700px) {
  .risk-section {
    gap: 10px;
  }
}

/* ===== Middle Section ===== */
.middle-section {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
  margin-bottom: 14px;
}

@media (max-width: 1100px) {
  .middle-section {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 700px) {
  .middle-section {
    gap: 10px;
  }
}

/* ===== Bottom Section ===== */
.bottom-section {
  margin-bottom: 14px;
}

/* ===== Common Panel Styles ===== */
.panel {
  border: 1px solid rgba(255, 255, 255, 0.08);
  background: rgba(16, 19, 22, 0.58);
}

.panel :deep(.kicker) {
  font-size: 14px;
}

.panel :deep(h3) {
  font-size: 20px;
  margin: 4px 0 0;
}

.panel-head {
  padding: 12px 14px 8px;
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
}

.panel-head h3 {
  margin: 4px 0 0;
  letter-spacing: 0.01em;
}

.list {
  padding: 0 14px 12px;
  display: grid;
  gap: 8px;
}

.row {
  border: 1px solid rgba(255, 255, 255, 0.06);
  border-radius: 14px;
  padding: 10px 12px;
  background: rgba(12, 15, 18, 0.5);
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
  cursor: pointer;
  transition: all 0.2s ease;
  min-height: 56px;
}

.row:hover {
  background: rgba(30, 119, 210, 0.12);
  border-color: rgba(30, 119, 210, 0.25);
}

.row-main {
  flex: 1;
  min-width: 0;
}

.row strong {
  display: block;
  font-size: 16px;
}

.row .muted {
  margin: 3px 0 0;
  color: #a0b8d0;
  font-size: 14px;
}

.status-chip {
  border-color: rgba(255, 255, 255, 0.12);
  font-size: 14px;
}

.empty {
  color: #8a9fb5;
  padding: 8px 0 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  text-align: center;
}

.empty p {
  margin: 0;
  font-size: 14px;
}

/* ===== Score Card Body ===== */
.score-card-body {
  padding: 0 14px 14px;
}

.big-score {
  display: flex;
  align-items: baseline;
  gap: 6px;
  margin-bottom: 10px;
}

.big-score-num {
  font-size: 48px;
  font-weight: 800;
  line-height: 1;
}

.big-score small {
  font-size: 18px;
  color: #8a9fb5;
}

.score-bar {
  margin-bottom: 12px;
}

.score-factors {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
}

@media (max-width: 500px) {
  .score-factors {
    grid-template-columns: 1fr;
  }
}

.factor-item {
  border: 1px solid rgba(255, 255, 255, 0.06);
  border-radius: 10px;
  background: rgba(12, 15, 18, 0.4);
  padding: 8px 10px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 14px;
  color: #8a9fb5;
}

.factor-item strong {
  font-size: 18px;
  color: #f0f4ff;
}

/* ===== Parts List ===== */
.parts-list .row {
  flex-wrap: wrap;
}

@media (max-width: 600px) {
  .parts-list .row {
    flex-direction: column;
    align-items: flex-start;
    gap: 8px;
  }

  .parts-list .row > .v-btn {
    align-self: flex-end;
  }
}
</style>
