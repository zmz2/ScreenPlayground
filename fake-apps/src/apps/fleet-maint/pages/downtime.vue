<template>
  <FleetMaintShell>
    <div class="page" data-testid="fleet-maint-downtime">
      <header class="page-head">
        <div>
          <p class="kicker">Downtime Follow-up</p>
          <h2>Process Advancement & Closure</h2>
          <p class="sub">From "Pending Repair" to "Returned to Service" — advance status and record timeline.</p>
        </div>
        <div class="guide-chip">
          <v-tooltip text="Downtime process has 5 stages: Pending Repair → In Repair → Pending Acceptance → Pending Return → Returned to Service. Status updates automatically after advance, retreat is supported.">
            <template #activator="{ props }">
              <v-chip
                class="guide-btn"
                color="error"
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
          <v-btn
            color="error"
            :disabled="!store.selectedDowntime || store.selectedDowntime.status === 'Returned to Service' || advancingId !== null"
            :loading="advancingId === 'advance-header'"
            prepend-icon="mdi-forward"
            variant="tonal"
            @click="advanceSelected"
          >
            Advance Current Case
          </v-btn>
        </div>
      </header>

      <section class="grid">
        <v-card class="panel list-panel" rounded="xl" variant="tonal">
          <div class="panel-head">
            <div>
              <p class="kicker">Downtime Cases</p>
              <h3>List</h3>
            </div>
            <v-chip class="chip" size="small" variant="outlined">
              {{ store.filteredDowntimeCases.filter(i => i.status !== 'Returned to Service').length }} not returned
            </v-chip>
          </div>

          <div class="case-list">
            <button
              v-for="c in store.filteredDowntimeCases"
              :key="c.id"
              class="case-row"
              :class="{ active: c.id === store.selectedDowntimeId }"
              type="button"
              @click="selectCase(c)"
            >
              <div class="left">
                <strong>{{ c.vehicleName }}</strong>
                <p class="muted">{{ c.issue }}</p>
              </div>
              <div class="right">
                <v-chip class="status-chip" size="small" variant="outlined">{{ c.status }}</v-chip>
                <v-icon icon="mdi-chevron-right" />
              </div>
            </button>
            <div v-if="store.filteredDowntimeCases.length === 0" class="empty">No downtime cases</div>
          </div>
        </v-card>

        <v-card class="panel detail-panel" rounded="xl" variant="tonal">
          <div class="panel-head">
            <div>
              <p class="kicker">Case Details</p>
              <h3>{{ store.selectedDowntime ? store.selectedDowntime.vehicleName : 'Not selected' }}</h3>
            </div>
            <div class="detail-actions">
              <v-btn
                color="info"
                :disabled="!store.selectedDowntime"
                prepend-icon="mdi-car"
                size="small"
                variant="tonal"
                @click="jumpVehicle"
              >
                Open Vehicle
              </v-btn>
              <v-btn
                color="warning"
                :disabled="!store.selectedDowntime"
                prepend-icon="mdi-wrench-clock-outline"
                size="small"
                variant="tonal"
                @click="seedTask"
              >
                Generate Task
              </v-btn>
            </div>
          </div>

          <v-alert v-if="store.error" class="mx-4 mt-2" type="error" variant="tonal">
            {{ store.error }}
          </v-alert>

          <div v-if="store.selectedDowntime" class="detail-body">
            <div class="meta-grid">
              <div class="meta-card">
                <p class="kicker">Assigned Team</p>
                <strong>{{ store.selectedDowntime.assignee }}</strong>
                <p class="muted">Created: {{ store.selectedDowntime.createdAt }}</p>
              </div>
              <div class="meta-card">
                <p class="kicker">Root Cause</p>
                <strong>{{ store.selectedDowntime.rootCause }}</strong>
                <p class="muted">ETA: {{ store.selectedDowntime.eta }}</p>
              </div>
              <div class="meta-card">
                <p class="kicker">Action Plan</p>
                <strong>{{ store.selectedDowntime.actionPlan }}</strong>
                <p class="muted">Updated: {{ store.selectedDowntime.updatedAt }}</p>
              </div>
            </div>

            <v-divider class="divider" />

            <section class="flow">
              <div class="flow-head">
                <strong>Process Advancement</strong>
                <v-chip color="error" size="small" variant="tonal">
                  Current: {{ store.selectedDowntime.status }}
                </v-chip>
              </div>
              <div aria-label="Downtime Process Stages" class="flow-rail" role="list">
                <div
                  v-for="(s, idx) in store.statusFlow"
                  :key="s"
                  class="flow-step"
                  :class="{
                    done: idx < store.selectedDowntime.statusIndex,
                    active: idx === store.selectedDowntime.statusIndex,
                  }"
                  role="listitem"
                >
                  <span class="dot" />
                  <div class="copy">
                    <small class="idx">{{ String(idx + 1).padStart(2, '0') }}</small>
                    <strong class="name">{{ s }}</strong>
                  </div>
                </div>
              </div>
              <div class="flow-actions">
                <v-btn
                  v-if="store.selectedDowntime.statusIndex > 0"
                  color="warning"
                  :disabled="advancingId !== null"
                  :loading="advancingId === 'retreat'"
                  prepend-icon="mdi-rewind"
                  variant="tonal"
                  @click="retreatSelected"
                >
                  Retreat Previous Stage
                </v-btn>
                <v-btn
                  color="error"
                  :disabled="store.selectedDowntime.status === 'Returned to Service' || advancingId !== null"
                  :loading="advancingId === 'advance'"
                  prepend-icon="mdi-forward"
                  variant="flat"
                  @click="advanceSelected"
                >
                  Advance to Next Stage
                </v-btn>
                <v-chip class="status-chip" size="small" variant="outlined">
                  Linked task: {{ store.selectedDowntime.linkedTaskId || 'None' }}
                </v-chip>
              </div>
            </section>

            <v-divider class="divider subtle" />

            <section class="timeline">
              <div class="flow-head">
                <strong>Timeline</strong>
                <span class="muted">{{ store.selectedDowntime.timeline.length }} records</span>
              </div>
              <div class="timeline-list">
                <article v-for="(item, idx) in store.selectedDowntime.timeline" :key="idx" class="tl-item">
                  <div class="tl-dot" />
                  <div class="tl-body">
                    <div class="tl-top">
                      <strong>{{ item.status }}</strong>
                      <span class="time">{{ item.at }}</span>
                    </div>
                    <p class="tl-note">{{ item.note }}</p>
                  </div>
                </article>
              </div>
            </section>
          </div>
          <div v-else class="empty big">Select a downtime case from the left</div>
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
  const advancingId = ref(null)

  onMounted(async () => {
    await store.ensureWorkspace()
  })

  function selectCase (c) {
    store.selectDowntime(c.id)
    store.pushContext({ type: 'downtime', id: c.id, label: c.vehicleName, fromPath: '/apps/fleet-maint/downtime' })
  }

  async function advanceSelected () {
    if (!store.selectedDowntimeId) return
    advancingId.value = 'advance-header'
    try {
      const updated = await store.advanceDowntime(store.selectedDowntimeId)
      snack.text = `Advanced to "${updated.status}"`
      snack.color = updated.status === 'Returned to Service' ? 'success' : 'info'
      snack.open = true
    } catch (error) {
      snack.text = error?.message || 'Advance failed'
      snack.color = 'error'
      snack.open = true
    } finally {
      advancingId.value = null
    }
  }

  async function retreatSelected () {
    if (!store.selectedDowntimeId) return
    advancingId.value = 'retreat'
    try {
      const updated = await store.retreatDowntime(store.selectedDowntimeId)
      snack.text = `Retreated to "${updated.status}"`
      snack.color = 'warning'
      snack.open = true
    } catch (error) {
      snack.text = error?.message || 'Retreat failed'
      snack.color = 'error'
      snack.open = true
    } finally {
      advancingId.value = null
    }
  }

  function jumpVehicle () {
    if (!store.selectedDowntime) return
    const vehicle = store.vehicles.find(v => v.id === store.selectedDowntime.vehicleId)
    store.selectVehicle(store.selectedDowntime.vehicleId)
    store.pushContext({ type: 'vehicle', id: store.selectedDowntime.vehicleId, label: vehicle?.name || 'Vehicle', fromPath: '/apps/fleet-maint/downtime' })
    router.push('/apps/fleet-maint/health')
  }

  function seedTask () {
    if (!store.selectedDowntime) return
    store.openWizard({
      vehicleId: store.selectedDowntime.vehicleId,
      taskType: 'Fault Repair',
      priority: 'High',
      note: `Downtime case: ${store.selectedDowntime.issue}. Recommend executing according to closure action plan and record acceptance.`,
      source: 'Downtime Closure',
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
  grid-column: span 4;
  min-width: 0;
}

.detail-panel {
  grid-column: span 8;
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

.case-list {
  padding: 0 14px 14px;
  display: grid;
  gap: 10px;
}

.case-row {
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

.case-row.active {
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
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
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

.divider.subtle {
  border-color: rgba(255, 255, 255, 0.06);
}

.flow-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
}

.flow-rail {
  margin-top: 10px;
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 10px;
}

@media (max-width: 980px) {
  .flow-rail {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 600px) {
  .flow-rail {
    gap: 8px;
  }
}

.flow-step {
  border: 1px solid rgba(255, 255, 255, 0.06);
  border-radius: 18px;
  background: rgba(12, 15, 18, 0.5);
  padding: 10px 10px;
  display: flex;
  gap: 10px;
  align-items: flex-start;
  min-width: 0;
}

.flow-step .dot {
  width: 10px;
  height: 10px;
  margin-top: 6px;
  border-radius: 999px;
  background: rgba(245, 246, 248, 0.24);
  flex-shrink: 0;
}

.flow-step.done {
  border-color: rgba(70, 211, 255, 0.16);
}

.flow-step.done .dot {
  background: rgba(70, 211, 255, 0.9);
  box-shadow: 0 0 0 3px rgba(70, 211, 255, 0.10);
}

.flow-step.active {
  border-color: rgba(245, 200, 76, 0.20);
  box-shadow: 0 0 0 3px rgba(245, 200, 76, 0.08);
}

.flow-step.active .dot {
  background: rgba(245, 200, 76, 0.92);
  box-shadow: 0 0 0 3px rgba(245, 200, 76, 0.12);
}

.flow-step .idx {
  display: block;
  color: rgba(245, 246, 248, 0.58);
  letter-spacing: 0.14em;
}

.flow-step .name {
  display: block;
  margin-top: 2px;
  word-break: break-word;
}

.flow-actions {
  margin-top: 10px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
}

.timeline-list {
  margin-top: 10px;
  display: grid;
  gap: 10px;
}

.tl-item {
  display: grid;
  grid-template-columns: 12px minmax(0, 1fr);
  gap: 10px;
  align-items: start;
}

.tl-dot {
  width: 10px;
  height: 10px;
  margin-top: 6px;
  border-radius: 999px;
  background: radial-gradient(circle at 30% 30%, rgba(70, 211, 255, 0.9), rgba(245, 200, 76, 0.6));
  box-shadow: 0 0 0 3px rgba(245, 200, 76, 0.12);
  flex-shrink: 0;
}

.tl-body {
  border: 1px solid rgba(255, 255, 255, 0.06);
  border-radius: 18px;
  background: rgba(12, 15, 18, 0.5);
  padding: 10px 12px;
  min-width: 0;
}

.tl-top {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  align-items: baseline;
  flex-wrap: wrap;
}

.time {
  color: rgba(245, 246, 248, 0.62);
  font-size: 0.78rem;
  letter-spacing: 0.06em;
}

.tl-note {
  margin: 6px 0 0;
  color: rgba(245, 246, 248, 0.74);
  line-height: 1.5;
  word-break: break-word;
}

.empty {
  color: rgba(245, 246, 248, 0.55);
  padding: 8px 14px 14px;
}

.empty.big {
  padding: 16px 14px 18px;
}
</style>
