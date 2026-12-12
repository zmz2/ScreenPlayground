<template>
  <FleetMaintShell>
    <div class="page" data-testid="fleet-maint-parts">
      <header class="page-head">
        <div>
          <p class="kicker">Parts Lifespan</p>
          <h2>Lifespan Alerts & Quick Task Creation</h2>
          <p class="sub">Generate maintenance tasks directly from alerts, auto-filling vehicle, priority, notes, and schedule.</p>
        </div>
        <div class="guide-chip">
          <v-tooltip text="Parts lifespan percentage is estimated based on mileage, part type, and last replacement time. System triggers red alert when below 25%, recommend arranging replacement immediately.">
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
          <v-btn color="warning" prepend-icon="mdi-calendar-clock" variant="tonal" @click="router.push('/apps/fleet-maint/schedule')">
            View Schedule
          </v-btn>
        </div>
      </header>

      <section class="grid">
        <v-card class="panel list-panel" rounded="xl" variant="tonal">
          <div class="panel-head">
            <div>
              <p class="kicker">Alert List</p>
              <h3>Parts List</h3>
            </div>
            <v-chip class="chip" size="small" variant="outlined">
              {{ store.filteredParts.length }} items
            </v-chip>
          </div>

          <div class="part-list">
            <button
              v-for="p in store.filteredParts"
              :key="p.id"
              class="part-row"
              :class="{ active: p.id === store.selectedPartId }"
              type="button"
              @click="selectPart(p)"
            >
              <div class="left">
                <strong>{{ p.vehicleName }} · {{ p.name }}</strong>
                <p class="muted">{{ p.category }} · Last replaced {{ p.lastChanged }}</p>
                <v-progress-linear
                  class="bar"
                  :color="warnColor(p.warnLevel)"
                  height="8"
                  :model-value="p.remainingPercent"
                  rounded
                />
              </div>
              <div class="right">
                <v-chip class="status-chip" size="small" variant="outlined">
                  Remaining {{ p.remainingPercent }}%
                </v-chip>
                <v-icon icon="mdi-chevron-right" />
              </div>
            </button>
            <div v-if="store.filteredParts.length === 0" class="empty">No parts data</div>
          </div>
        </v-card>

        <v-card class="panel detail-panel" rounded="xl" variant="tonal">
          <div class="panel-head">
            <div>
              <p class="kicker">Part Details</p>
              <h3>{{ store.selectedPart ? `${store.selectedPart.vehicleName} · ${store.selectedPart.name}` : 'Not selected' }}</h3>
            </div>
            <div class="detail-actions">
              <v-btn
                color="info"
                :disabled="!store.selectedPart"
                prepend-icon="mdi-car"
                size="small"
                variant="tonal"
                @click="jumpVehicle"
              >
                Open Vehicle
              </v-btn>
              <v-btn
                color="warning"
                :disabled="!store.selectedPart || creatingTaskId"
                :loading="creatingTaskId"
                prepend-icon="mdi-wrench-outline"
                size="small"
                variant="flat"
                @click="oneClickCreate"
              >
                Quick Create Task
              </v-btn>
            </div>
          </div>

          <v-alert v-if="store.error" class="mx-4 mt-2" type="error" variant="tonal">
            {{ store.error }}
          </v-alert>

          <div v-if="store.selectedPart" class="detail-body">
            <div class="meta-grid">
              <div class="meta-card">
                <p class="kicker">Lifespan Remaining</p>
                <strong>{{ store.selectedPart.remainingPercent }}%</strong>
                <p class="muted">{{ store.selectedPart.remainingDays }} days · {{ store.selectedPart.remainingKm }} km</p>
              </div>
              <div class="meta-card">
                <p class="kicker">Alert Level</p>
                <v-chip :color="warnColor(store.selectedPart.warnLevel)" size="small" variant="tonal">
                  {{ warnLabel(store.selectedPart.warnLevel) }}
                </v-chip>
                <p class="muted">Recommendation: {{ store.selectedPart.recommendedAction }}</p>
              </div>
              <div class="meta-card">
                <p class="kicker">Linked Task</p>
                <strong>{{ store.selectedPart.linkedTaskId || 'Not created yet' }}</strong>
                <p class="muted">{{ store.selectedPart.note }}</p>
              </div>
            </div>

            <v-divider class="divider" />

            <section class="action-panel">
              <div class="action-head">
                <strong>Suggested Action</strong>
                <v-chip class="status-chip" size="small" variant="outlined">
                  Vehicle: {{ store.selectedPart.vehicleId }}
                </v-chip>
              </div>
              <p class="copy">{{ store.selectedPart.recommendedAction }}</p>
              <div class="action-row">
                <v-btn
                  color="warning"
                  :disabled="creatingTaskId"
                  :loading="creatingTaskId"
                  prepend-icon="mdi-wrench-outline"
                  variant="flat"
                  @click="oneClickCreate"
                >
                  Create Replacement Task
                </v-btn>
                <v-btn
                  color="info"
                  prepend-icon="mdi-wrench-clock-outline"
                  variant="tonal"
                  @click="openWizardSeed"
                >
                  Fine-tune with Wizard
                </v-btn>
                <v-btn
                  color="success"
                  prepend-icon="mdi-calendar-clock"
                  variant="tonal"
                  @click="router.push('/apps/fleet-maint/schedule')"
                >
                  View Task Pool
                </v-btn>
              </div>
            </section>
          </div>
          <div v-else class="empty big">Select an alert part from the left</div>
        </v-card>
      </section>

      <v-snackbar v-model="snack.open" :color="snack.color" timeout="2200">
        {{ snack.text }}
      </v-snackbar>
    </div>
  </FleetMaintShell>
</template>

<script setup>
  import { onMounted, reactive, ref } from 'vue'
  import { useRouter } from 'vue-router'
  import FleetMaintShell from '@/apps/fleet-maint/components/FleetMaintShell.vue'
  import { useFleetMaintStore } from '@/apps/fleet-maint/stores/fleetMaint'

  const store = useFleetMaintStore()
  const router = useRouter()
  const snack = reactive({ open: false, text: '', color: 'info' })
  const creatingTaskId = ref(false)

  onMounted(async () => {
    await store.ensureWorkspace()
  })

  function selectPart (p) {
    store.selectPart(p.id)
    store.pushContext({ type: 'part', id: p.id, label: `${p.vehicleName} · ${p.name}`, fromPath: '/apps/fleet-maint/parts' })
  }

  function warnColor (level) {
    const map = { high: 'error', medium: 'warning', low: 'info' }
    return map[String(level || '')] || 'info'
  }

  function warnLabel (level) {
    const map = { high: 'Handle Immediately', medium: 'Schedule ASAP', low: 'Monitor' }
    return map[String(level || '')] || 'Undefined'
  }

  function jumpVehicle () {
    if (!store.selectedPart) return
    const vehicle = store.vehicles.find(v => v.id === store.selectedPart.vehicleId)
    store.selectVehicle(store.selectedPart.vehicleId)
    store.pushContext({ type: 'vehicle', id: store.selectedPart.vehicleId, label: vehicle?.name || 'Vehicle', fromPath: '/apps/fleet-maint/parts' })
    router.push('/apps/fleet-maint/health')
  }

  async function oneClickCreate () {
    if (!store.selectedPartId) return
    creatingTaskId.value = true
    try {
      const task = await store.createTaskFromPart(store.selectedPartId, { source: 'Parts Alert - Quick Create' })
      snack.text = `Task "${task.title}" created`
      snack.color = 'success'
      snack.open = true
    } catch (error) {
      snack.text = error?.message || 'Creation failed'
      snack.color = 'error'
      snack.open = true
    } finally {
      creatingTaskId.value = false
    }
  }

  function openWizardSeed () {
    if (!store.selectedPart) return
    store.openWizard({
      vehicleId: store.selectedPart.vehicleId,
      taskType: 'Parts Replacement',
      priority: store.selectedPart.warnLevel === 'high' ? 'High' : 'Medium',
      note: store.selectedPart.recommendedAction,
      source: 'Parts Alert-Wizard',
      partId: store.selectedPart.id,
    })
  }
</script>

<style scoped>
.page {
  min-width: 0;
  overflow-x: hidden;
}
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
  align-items: start;
  min-width: 0;
}

.panel {
  border: 1px solid rgba(255, 255, 255, 0.08);
  background: rgba(16, 19, 22, 0.58);
  min-width: 0;
}

.list-panel {
  grid-column: span 5;
  min-width: 0;
}

.detail-panel {
  grid-column: span 7;
  min-width: 0;
}

@media (max-width: 1100px) {
  .list-panel,
  .detail-panel {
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
  flex-wrap: wrap;
}

.panel-head h3 {
  margin: 6px 0 0;
  letter-spacing: 0.01em;
}

.chip,
.status-chip {
  border-color: rgba(255, 255, 255, 0.14);
}

.part-list {
  padding: 0 14px 14px;
  display: grid;
  gap: 10px;
}

.part-row {
  border: 1px solid rgba(255, 255, 255, 0.06);
  border-radius: 18px;
  background: rgba(12, 15, 18, 0.5);
  padding: 10px 12px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  color: inherit;
  cursor: pointer;
  text-align: left;
  min-width: 0;
}

.part-row.active {
  border-color: rgba(245, 200, 76, 0.32);
  background: rgba(18, 22, 26, 0.66);
  box-shadow: 0 0 0 2px rgba(245, 200, 76, 0.10), inset 3px 0 0 rgba(245, 200, 76, 0.55);
}

.left strong {
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.muted {
  margin: 4px 0 0;
  color: rgba(245, 246, 248, 0.62);
  font-size: 0.86rem;
  line-height: 1.4;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.bar {
  margin-top: 8px;
  opacity: 0.92;
}

.right {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}

.detail-actions {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
  justify-content: flex-end;
}

.detail-body {
  padding: 12px 14px 14px;
}

.meta-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
}

@media (max-width: 980px) {
  .meta-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 600px) {
  .meta-grid {
    gap: 8px;
  }
}

.meta-card {
  border: 1px solid rgba(255, 255, 255, 0.06);
  border-radius: 18px;
  background: rgba(12, 15, 18, 0.5);
  padding: 12px;
  min-width: 0;
}

.meta-card strong {
  display: block;
  margin-top: 6px;
  line-height: 1.35;
  word-break: break-word;
}

.divider {
  margin: 12px 0;
  border-color: rgba(255, 255, 255, 0.08);
}

.action-panel {
  border: 1px solid rgba(255, 255, 255, 0.06);
  border-radius: 18px;
  background: rgba(12, 15, 18, 0.5);
  padding: 12px;
  min-width: 0;
}

.action-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
}

.copy {
  margin: 10px 0 0;
  color: rgba(245, 246, 248, 0.76);
  line-height: 1.55;
  word-break: break-word;
}

.action-row {
  margin-top: 12px;
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}

.empty {
  color: rgba(245, 246, 248, 0.55);
  padding: 8px 14px 14px;
}

.empty.big {
  padding: 16px 14px 18px;
}
</style>
