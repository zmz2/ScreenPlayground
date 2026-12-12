<template>
  <FleetMaintShell>
    <div class="page" data-testid="fleet-maint-health">
      <header class="page-head">
        <div>
          <p class="kicker">Health Score</p>
          <h2>Score List & Details</h2>
          <p class="sub">After selecting a vehicle, the right side shows dimension scores, fault history, and suggested actions.</p>
        </div>
        <div class="guide-chip">
          <v-tooltip text="Health score = weighted average of key dimension scores; higher is better. Green (≥85) is healthy, Blue (≥70) is stable, Yellow (≥50) needs attention, Red (<50) is high risk">
            <template #activator="{ props }">
              <v-chip
                class="guide-btn"
                color="info"
                prepend-icon="mdi-lightbulb-outline"
                size="small"
                variant="tonal"
                v-bind="props"
              >
                Guide
              </v-chip>
            </template>
          </v-tooltip>
          <!-- Elder context bar: show selected vehicle info -->
          <div v-if="store.selectedVehicle" class="elder-vehicle-bar">
            <v-icon icon="mdi-car-outline" size="15" />
            <span>{{ store.selectedVehicle.name }}</span>
            <span class="sep">·</span>
            <span class="score" :class="`tone-${store.scoreTone(store.selectedVehicle.score)}`">
              {{ store.selectedVehicle.score }}pts
            </span>
          </div>
        </div>
      </header>

      <section class="grid">
        <div class="list-pane">
          <div class="pane-head">
            <strong>Vehicle List</strong>
            <span class="muted">{{ store.filteredVehicles.length }} units</span>
          </div>
          <div class="cards">
            <FleetScoreCard
              v-for="v in store.filteredVehicles"
              :key="v.id"
              :active="v.id === store.selectedVehicleId"
              :vehicle="v"
              @select="store.selectVehicle(v.id)"
            />
          </div>
        </div>

        <div class="detail-pane">
          <FleetVehicleDetail v-if="store.selectedVehicle" :vehicle="store.selectedVehicle" />
          <v-alert v-else type="info" variant="tonal">No vehicle data available</v-alert>
        </div>
      </section>
    </div>
  </FleetMaintShell>
</template>

<script setup>
  import { onMounted } from 'vue'
  import FleetMaintShell from '@/apps/fleet-maint/components/FleetMaintShell.vue'
  import FleetScoreCard from '@/apps/fleet-maint/components/FleetScoreCard.vue'
  import FleetVehicleDetail from '@/apps/fleet-maint/components/FleetVehicleDetail.vue'
  import { useFleetMaintStore } from '@/apps/fleet-maint/stores/fleetMaint'

  const store = useFleetMaintStore()

  onMounted(async () => {
    await store.ensureWorkspace()
  })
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
  max-width: 70ch;
}

.guide-chip {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 8px;
  flex-wrap: wrap;
  min-width: 0;
}

.guide-btn {
  cursor: help;
}

/* Elder: selected vehicle context bar */
.elder-vehicle-bar {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 6px;
  padding: 5px 12px;
  background: rgba(70, 211, 255, 0.08);
  border: 1px solid rgba(70, 211, 255, 0.16);
  border-radius: 999px;
  font-size: 0.86rem;
  color: rgba(148, 163, 184, 0.9);
  white-space: nowrap;
}

.elder-vehicle-bar .sep {
  color: rgba(148, 163, 184, 0.4);
}

.elder-vehicle-bar .score {
  font-weight: 700;
}

.tone-green { color: #7ef0b1; }
.tone-blue { color: #7ad8ff; }
.tone-yellow { color: #ffd56a; }
.tone-red { color: #ff7c7c; }

.grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
  align-items: start;
  min-width: 0;
}

@media (max-width: 1100px) {
  .grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 700px) {
  .grid {
    gap: 10px;
  }
}

.list-pane,
.detail-pane {
  min-height: 520px;
  min-width: 0;
}

.pane-head {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  margin-bottom: 10px;
}

.muted {
  color: rgba(245, 246, 248, 0.62);
}

.cards {
  display: grid;
  gap: 10px;
  max-height: calc(100vh - 220px);
  overflow: auto;
  padding-right: 4px;
}

.cards::-webkit-scrollbar {
  width: 8px;
}

.cards::-webkit-scrollbar-thumb {
  background: rgba(255, 255, 255, 0.10);
  border-radius: 999px;
}
</style>
