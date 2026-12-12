<template>
  <v-card class="detail-card" rounded="xl" variant="tonal">
    <div class="detail-head">
      <div>
        <p class="kicker">Vehicle Details</p>
        <h2 class="title">{{ vehicle.name }}</h2>
        <p class="sub">{{ vehicle.plate }} · {{ vehicle.depot }} · {{ vehicle.type }}</p>
      </div>
      <div class="right-badge">
        <FleetToneChip icon="mdi-heart-pulse" :text="`Health ${vehicle.score}`" :tone="tone" />
        <v-btn
          color="warning"
          prepend-icon="mdi-wrench-clock-outline"
          size="small"
          variant="tonal"
          @click="store.openWizard({ vehicleId: vehicle.id, taskType: 'Fault Repair', note: vehicle.summary, source: 'Health Score' })"
        >
          Generate Repair Task
        </v-btn>
      </div>
    </div>

    <v-divider class="divider" />

    <div class="detail-grid">
      <section class="panel">
        <div class="panel-head">
          <div class="head-left">
            <strong class="elder-text">Key Summary</strong>
            <v-tooltip text="Basic vehicle info summary including plate, depot, type, and current mileage. Click Generate Repair Task to quickly create a maintenance work order.">
              <template #activator="{ props }">
                <v-icon class="field-tip elder-icon" icon="mdi-help-circle-outline" size="14" v-bind="props" />
              </template>
            </v-tooltip>
          </div>
          <small class="elder-small">{{ vehicle.nextServiceAt }} estimated service window</small>
        </div>
        <p class="panel-text elder-text-body">{{ vehicle.summary }}</p>
        <div class="chip-row">
          <v-chip
            v-for="tag in vehicle.tags || []"
            :key="tag"
            class="tag-chip"
            size="small"
            variant="outlined"
          >
            {{ tag }}
          </v-chip>
          <v-chip color="info" size="small" variant="tonal">
            Mileage {{ vehicle.mileage.toLocaleString() }} km
          </v-chip>
        </div>
      </section>

      <section class="panel">
        <div class="panel-head">
          <div class="head-left">
            <strong class="elder-text">Health Dimensions</strong>
            <v-tooltip text="Multi-dimensional breakdown of vehicle health score, including braking, electrical, drivetrain, chassis and other subsystems. Each dimension is scored 0-100, higher is healthier.">
              <template #activator="{ props }">
                <v-icon class="field-tip elder-icon" icon="mdi-help-circle-outline" size="14" v-bind="props" />
              </template>
            </v-tooltip>
          </div>
          <small class="elder-small">Score & Notes</small>
        </div>
        <div class="dim-list">
          <article v-for="dim in vehicle.dimensions || []" :key="dim.key" class="dim-item">
            <div class="dim-top">
              <span>{{ dim.label }}</span>
              <strong>{{ dim.score }}</strong>
            </div>
            <v-progress-linear
              class="dim-bar"
              :color="dimColor(dim.score)"
              height="8"
              :model-value="dim.score"
              rounded
            />
            <p class="dim-note">{{ dim.note }}</p>
          </article>
        </div>
      </section>

      <section class="panel">
        <div class="panel-head">
          <div class="head-left">
            <strong class="elder-text">Faults & Suggestions</strong>
            <v-tooltip text="Recent fault records (from historical work orders) and system maintenance suggestions based on fault patterns. Faults are sorted by date descending, each with date, title, and description.">
              <template #activator="{ props }">
                <v-icon class="field-tip elder-icon" icon="mdi-help-circle-outline" size="14" v-bind="props" />
              </template>
            </v-tooltip>
          </div>
          <small class="elder-small">Last 3 entries</small>
        </div>
        <div class="history">
          <article v-for="item in (vehicle.faultHistory || []).slice(0, 3)" :key="item.date + item.title" class="history-item">
            <div class="history-meta">
              <span class="date">{{ item.date }}</span>
              <strong>{{ item.title }}</strong>
            </div>
            <p class="history-text">{{ item.detail }}</p>
          </article>
          <div v-if="(vehicle.faultHistory || []).length === 0" class="empty">No fault records</div>
        </div>
        <v-divider class="divider subtle" />
        <div class="suggest">
          <p v-for="tip in (vehicle.suggestions || []).slice(0, 3)" :key="tip" class="suggest-item">
            <v-icon class="icon" icon="mdi-check-decagram-outline" size="18" />
            <span>{{ tip }}</span>
          </p>
        </div>
      </section>
    </div>
  </v-card>
</template>

<script setup>
  import { computed } from 'vue'
  import FleetToneChip from '@/apps/fleet-maint/components/FleetToneChip.vue'
  import { useFleetMaintStore } from '@/apps/fleet-maint/stores/fleetMaint'

  const props = defineProps({
    vehicle: { type: Object, required: true },
  })

  const store = useFleetMaintStore()

  const tone = computed(() => store.scoreTone(Number(props.vehicle?.score || 0)))

  function dimColor (score) {
    const s = Number(score || 0)
    if (s >= 85) return 'success'
    if (s >= 70) return 'info'
    if (s >= 50) return 'warning'
    return 'error'
  }
</script>

<style scoped>
.detail-card {
  border: 1px solid rgba(255, 255, 255, 0.08);
  background: rgba(16, 19, 22, 0.62);
}

.detail-head {
  padding: 16px 16px 12px;
  display: flex;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}

.title {
  margin: 4px 0 0;
  font-size: 1.2rem;
  letter-spacing: 0.01em;
}

.sub {
  margin: 6px 0 0;
  color: rgba(245, 246, 248, 0.65);
}

.right-badge {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
  justify-content: flex-end;
}

.divider {
  border-color: rgba(255, 255, 255, 0.08);
}

.divider.subtle {
  border-color: rgba(255, 255, 255, 0.06);
}

.detail-grid {
  padding: 14px 16px 16px;
  display: grid;
  grid-template-columns: repeat(12, minmax(0, 1fr));
  gap: 12px;
}

.panel {
  grid-column: span 12;
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 18px;
  background: rgba(12, 15, 18, 0.55);
  padding: 12px 12px 12px;
}

@media (min-width: 980px) {
  .panel:nth-child(1) {
    grid-column: span 4;
  }
  .panel:nth-child(2) {
    grid-column: span 4;
  }
  .panel:nth-child(3) {
    grid-column: span 4;
  }
}

.panel-head {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  align-items: baseline;
}

.head-left {
  display: flex;
  align-items: center;
  gap: 6px;
}

.field-tip {
  color: rgba(245, 246, 248, 0.5);
  cursor: help;
}

/* Elder: larger text */
.elder-text {
  font-size: 1.0rem;
}

.elder-text-body {
  font-size: 0.96rem;
  line-height: 1.6;
}

.elder-small {
  font-size: 0.88rem;
}

.elder-icon {
  font-size: 16px;
  cursor: help;
}

.panel-head small {
  color: rgba(245, 246, 248, 0.62);
}

.panel-text {
  margin: 10px 0 0;
  color: rgba(245, 246, 248, 0.76);
  line-height: 1.55;
}

.chip-row {
  margin-top: 10px;
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.tag-chip {
  border-color: rgba(255, 255, 255, 0.12);
}

.dim-list {
  display: grid;
  gap: 10px;
  margin-top: 10px;
}

.dim-item {
  border: 1px solid rgba(255, 255, 255, 0.06);
  background: rgba(16, 19, 22, 0.44);
  border-radius: 16px;
  padding: 10px 10px 10px;
}

.dim-top {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  color: rgba(245, 246, 248, 0.84);
}

.dim-bar {
  margin-top: 8px;
}

.dim-note {
  margin: 8px 0 0;
  color: rgba(245, 246, 248, 0.62);
  font-size: 0.86rem;
}

.history {
  margin-top: 10px;
  display: grid;
  gap: 10px;
}

.history-item {
  border: 1px solid rgba(255, 255, 255, 0.06);
  background: rgba(16, 19, 22, 0.44);
  border-radius: 16px;
  padding: 10px;
}

.history-meta {
  display: flex;
  gap: 10px;
  align-items: baseline;
  flex-wrap: wrap;
}

.date {
  letter-spacing: 0.08em;
  color: rgba(245, 246, 248, 0.62);
  font-size: 0.78rem;
}

.history-text {
  margin: 8px 0 0;
  color: rgba(245, 246, 248, 0.7);
  line-height: 1.5;
}

.suggest {
  margin-top: 10px;
  display: grid;
  gap: 8px;
}

.suggest-item {
  margin: 0;
  display: flex;
  gap: 8px;
  align-items: flex-start;
  color: rgba(245, 246, 248, 0.76);
}

.suggest-item .icon {
  margin-top: 1px;
  color: rgba(245, 200, 76, 0.92);
}

.empty {
  color: rgba(245, 246, 248, 0.55);
  padding: 10px 0 0;
}
</style>
