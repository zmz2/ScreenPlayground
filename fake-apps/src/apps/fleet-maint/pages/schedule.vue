<template>
  <FleetMaintShell>
    <div class="page" data-testid="fleet-maint-schedule">
      <!-- Elder Context: Breadcrumb navigation for multi-step context retention -->
      <div class="elder-context-bar">
        <router-link class="ctx-crumb" to="/apps/fleet-maint">
          <span class="ctx-icon">&#127968;</span>
          <span>Overview</span>
        </router-link>
        <span class="ctx-sep">/</span>
        <div class="ctx-current">
          <span class="ctx-icon">&#128197;</span>
          <span>Maintenance Schedule</span>
        </div>
        <div class="ctx-meta">
          <span class="ctx-sep">/</span>
          <span class="ctx-badge" :class="store.openTasks.length > 0 ? 'badge-warning' : 'badge-success'">
            {{ store.openTasks.length }} pending tasks
          </span>
          <span class="ctx-badge badge-info">
            {{ store.urgentParts.length }} parts alerts
          </span>
        </div>
      </div>

      <header class="page-head">
        <div>
          <p class="kicker">Maintenance Schedule</p>
          <h2>Calendar Queue & Task Wizard</h2>
          <p class="sub">Create scheduled tasks with the task wizard; supports one-click generation from parts alerts.</p>
        </div>
        <div class="guide-chip">
          <v-tooltip text="After task creation, you can mark it Complete for closure. Orange progress ring means in progress, gray means pending, green means completed.">
            <template #activator="{ props }">
              <v-chip
                class="guide-btn"
                color="warning"
                prepend-icon="mdi-lightbulb-outline"
                size="small"
                variant="tonal"
                v-bind="props"
              >
                Guide
              </v-chip>
            </template>
          </v-tooltip>
        </div>
        <div class="head-actions">
          <v-btn color="warning" prepend-icon="mdi-wrench-clock-outline" variant="flat" @click="store.openWizard({ source: 'Maintenance Schedule' })">
            Open Task Wizard
          </v-btn>
        </div>
      </header>

      <section class="grid">
        <v-card class="panel" rounded="xl" variant="tonal">
          <div class="panel-head">
            <div>
              <p class="kicker">Schedule Overview</p>
              <h3>Next 5 Days</h3>
            </div>
            <v-chip class="chip" size="small" variant="outlined">{{ store.openTasks.length }} pending</v-chip>
          </div>

          <div class="calendar">
            <article v-for="day in days" :key="day.date" class="day-col">
              <header class="day-head">
                <strong>{{ day.label }}</strong>
                <small>{{ day.date }}</small>
              </header>
              <div class="task-stack">
                <div
                  v-for="task in day.tasks"
                  :key="task.id"
                  class="task-card"
                >
                  <div class="task-top">
                    <strong>{{ task.type }}</strong>
                    <v-chip class="status-chip" size="x-small" variant="outlined">{{ task.status }}</v-chip>
                  </div>
                  <p class="task-title">{{ task.title }}</p>
                  <p class="task-meta">{{ task.window }} · {{ task.assignee }}</p>
                  <div class="task-actions">
                    <v-btn
                      v-if="task.status !== 'Completed'"
                      color="success"
                      :disabled="completingId !== null"
                      :loading="completingId === task.id"
                      prepend-icon="mdi-check"
                      size="x-small"
                      variant="tonal"
                      @click="complete(task.id)"
                    >
                      Complete
                    </v-btn>
                    <v-btn
                      color="info"
                      prepend-icon="mdi-car"
                      size="x-small"
                      variant="text"
                      @click="jumpVehicle(task.vehicleId)"
                    >
                      Vehicle
                    </v-btn>
                  </div>
                </div>
                <div v-if="day.tasks.length === 0" class="empty">No schedule</div>
              </div>
            </article>
          </div>
        </v-card>

        <v-card class="panel" rounded="xl" variant="tonal">
          <div class="panel-head">
            <div>
              <p class="kicker">Task Pool</p>
              <h3>All Tasks</h3>
            </div>
            <v-btn color="warning" size="small" variant="tonal" @click="store.openWizard({ source: 'Task Pool' })">New</v-btn>
          </div>

          <v-alert v-if="store.error" class="mb-3" type="error" variant="tonal">
            {{ store.error }}
          </v-alert>

          <div class="pool">
            <div v-for="t in store.filteredTasks" :key="t.id" class="pool-row">
              <div class="left">
                <strong>{{ t.title }}</strong>
                <p class="muted">{{ t.vehicleName }} · {{ t.scheduleDate }} {{ t.window }}</p>
              </div>
              <div class="right">
                <v-chip class="status-chip" size="small" variant="outlined">{{ t.status }}</v-chip>
                <v-btn
                  v-if="t.status !== 'Completed'"
                  color="success"
                  :disabled="completingId !== null"
                  :loading="completingId === t.id"
                  size="small"
                  variant="tonal"
                  @click="complete(t.id)"
                >
                  Mark Complete
                </v-btn>
              </div>
            </div>
            <div v-if="store.filteredTasks.length === 0" class="empty big">No matching tasks</div>
          </div>
        </v-card>
      </section>

      <v-snackbar v-model="snack.open" :color="snack.color" timeout="2200">
        {{ snack.text }}
      </v-snackbar>
    </div>
  </FleetMaintShell>
</template>

<script setup>
  import { computed, onMounted, reactive, ref } from 'vue'
  import { useRouter } from 'vue-router'
  import FleetMaintShell from '@/apps/fleet-maint/components/FleetMaintShell.vue'
  import { useFleetMaintStore } from '@/apps/fleet-maint/stores/fleetMaint'

  const store = useFleetMaintStore()
  const router = useRouter()

  const snack = reactive({ open: false, text: '', color: 'info' })
  const completingId = ref(null)

  onMounted(async () => {
    await store.ensureWorkspace()
  })

  const days = computed(() => {
    const out = []
    const start = new Date()
    const weekDays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
    for (let i = 0; i < 5; i += 1) {
      const d = new Date(start)
      d.setDate(d.getDate() + i)
      const iso = d.toISOString().slice(0, 10)
      const monthDay = `${d.getMonth() + 1}-${d.getDate()}`
      const weekDay = weekDays[d.getDay()]
      const label = i === 0 ? 'Today' : (i === 1 ? 'Tomorrow' : `${monthDay} ${weekDay}`)
      const tasks = store.tasks
        .filter(t => String(t.scheduleDate || '') === iso)
        .sort((a, b) => String(a.window || '').localeCompare(String(b.window || '')))
      out.push({ date: iso, label, tasks })
    }
    return out
  })

  async function complete (taskId) {
    completingId.value = taskId
    try {
      await store.completeTask(taskId)
      snack.text = 'Task completed and closed'
      snack.color = 'success'
      snack.open = true
    } catch (error) {
      snack.text = error?.message || 'Operation failed'
      snack.color = 'error'
      snack.open = true
    } finally {
      completingId.value = null
    }
  }

  function jumpVehicle (vehicleId) {
    const vehicle = store.vehicles.find(v => v.id === vehicleId)
    store.selectVehicle(vehicleId)
    store.pushContext({ type: 'vehicle', id: vehicleId, label: vehicle?.name || 'Vehicle', fromPath: '/apps/fleet-maint/schedule' })
    router.push('/apps/fleet-maint/health')
  }
</script>

<style scoped>
.page-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 12px;
  flex-wrap: wrap;
  margin-bottom: 14px;
  min-width: 0;
}

.page-head h2 {
  margin: 6px 0 0;
  font-size: 1.34rem;
  letter-spacing: 0.01em;
}

.page-head .sub {
  margin: 8px 0 0;
  color: rgba(245, 246, 248, 0.66);
  max-width: 72ch;
}

.head-actions {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
  align-items: center;
}

.guide-chip {
  display: flex;
  align-items: center;
  margin-top: 8px;
}

.guide-btn {
  cursor: help;
}

.grid {
  display: grid;
  grid-template-columns: repeat(12, minmax(0, 1fr));
  gap: 12px;
}

.panel {
  grid-column: span 12;
  border: 1px solid rgba(255, 255, 255, 0.08);
  background: rgba(16, 19, 22, 0.58);
  min-width: 0;
}

.panel:nth-child(1) {
  grid-column: span 7;
}
.panel:nth-child(2) {
  grid-column: span 5;
}

@media (max-width: 1100px) {
  .panel:nth-child(1),
  .panel:nth-child(2) {
    grid-column: span 12;
  }
}

@media (max-width: 700px) {
  .grid {
    gap: 10px;
  }
}

.panel-head {
  padding: 14px 14px 10px;
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 10px;
}

.panel-head h3 {
  margin: 6px 0 0;
  letter-spacing: 0.01em;
}

.chip {
  border-color: rgba(255, 255, 255, 0.14);
}

.calendar {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 10px;
  padding: 0 14px 14px;
}

@media (max-width: 1060px) {
  .calendar {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

@media (max-width: 700px) {
  .calendar {
    grid-template-columns: 1fr;
  }
}

.day-col {
  border: 1px solid rgba(255, 255, 255, 0.06);
  border-radius: 18px;
  background: rgba(12, 15, 18, 0.5);
  padding: 10px;
  min-height: 220px;
  min-width: 0;
}

.day-head {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  align-items: baseline;
}

.day-head small {
  color: rgba(245, 246, 248, 0.6);
  letter-spacing: 0.06em;
}

.task-stack {
  margin-top: 10px;
  display: grid;
  gap: 10px;
}

.task-card {
  border: 1px solid rgba(255, 255, 255, 0.06);
  border-radius: 16px;
  background: rgba(16, 19, 22, 0.52);
  padding: 10px;
}

.task-top {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  align-items: center;
}

.status-chip {
  border-color: rgba(255, 255, 255, 0.14);
}

.task-title {
  margin: 8px 0 0;
  color: rgba(245, 246, 248, 0.84);
  line-height: 1.35;
}

.task-meta {
  margin: 6px 0 0;
  color: rgba(245, 246, 248, 0.62);
  font-size: 0.86rem;
}

.task-actions {
  margin-top: 8px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
}

.pool {
  padding: 0 14px 14px;
  display: grid;
  gap: 10px;
}

.pool-row {
  border: 1px solid rgba(255, 255, 255, 0.06);
  border-radius: 18px;
  background: rgba(12, 15, 18, 0.5);
  padding: 10px 12px;
  display: flex;
  justify-content: space-between;
  gap: 10px;
  align-items: center;
  flex-wrap: wrap;
}

.left strong {
  display: block;
}

.muted {
  margin: 4px 0 0;
  color: rgba(245, 246, 248, 0.62);
  font-size: 0.86rem;
}

.right {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
  justify-content: flex-end;
}

.empty {
  color: rgba(245, 246, 248, 0.55);
  padding: 8px 0 0;
}

.empty.big {
  padding: 14px 0 0;
}

/* Elder Context Breadcrumb Navigation */
.elder-context-bar {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 14px;
  margin-bottom: 16px;
  border-radius: 12px;
  background: linear-gradient(135deg, rgba(59, 130, 246, 0.12) 0%, rgba(15, 23, 42, 0.85) 60%);
  border: 1px solid rgba(59, 130, 246, 0.2);
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.25);
  flex-wrap: wrap;
  min-width: 0;
}

.ctx-crumb {
  display: flex;
  align-items: center;
  gap: 6px;
  color: rgba(148, 163, 184, 0.9);
  text-decoration: none;
  font-weight: 600;
  font-size: 0.88rem;
  transition: color 0.2s ease;
  white-space: nowrap;
}

.ctx-crumb:hover {
  color: #60a5fa;
}

.ctx-icon {
  font-size: 0.9rem;
}

.ctx-sep {
  color: rgba(148, 163, 184, 0.4);
  font-weight: 300;
}

.ctx-current {
  display: flex;
  align-items: center;
  gap: 6px;
  color: #f1f5f9;
  font-weight: 700;
  font-size: 0.88rem;
  white-space: nowrap;
}

.ctx-meta {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.ctx-badge {
  font-size: 0.75rem;
  font-weight: 600;
  padding: 3px 10px;
  border-radius: 999px;
  background: rgba(15, 23, 42, 0.5);
  border: 1px solid rgba(255, 255, 255, 0.08);
  white-space: nowrap;
}

.ctx-badge.badge-warning {
  background: rgba(245, 158, 11, 0.15);
  border-color: rgba(245, 158, 11, 0.3);
  color: #fbbf24;
}

.ctx-badge.badge-success {
  background: rgba(34, 197, 94, 0.15);
  border-color: rgba(34, 197, 94, 0.3);
  color: #4ade80;
}

.ctx-badge.badge-info {
  background: rgba(59, 130, 246, 0.15);
  border-color: rgba(59, 130, 246, 0.3);
  color: #60a5fa;
}
</style>
