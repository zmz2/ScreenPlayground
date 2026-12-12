<template>
  <AgriTwinShell>
    <template #left-panel>
      <div class="plot-selector">
        <v-chip class="mb-3" size="small" variant="flat">
          {{ store.plots.length }} plots
        </v-chip>
        <div
          v-for="plot in store.plots"
          :key="plot.id"
          class="plot-item"
          :class="{ active: store.ui.selectedPlotId === plot.id }"
          @click="store.selectPlot(plot.id)"
        >
          <div class="plot-item-head">
            <v-icon :color="plotStatusColor(plot)" size="14">
              {{ plotStatusIcon(plot) }}
            </v-icon>
            <span class="plot-name">{{ plot.name }}</span>
          </div>
          <div class="plot-item-stats">
            <span class="stat">{{ plot.soil?.moisture?.toFixed(0) || 0 }}% Moisture</span>
            <span class="stat">💪 {{ plot.canopy?.vigor?.toFixed(0) || 0 }}</span>
          </div>
        </div>
      </div>

      <div class="farm-kpi-section mt-4">
        <div v-for="kpi in kpiRows" :key="kpi.label" class="kpi-row">
          <span class="kpi-label">{{ kpi.label }}</span>
          <span class="kpi-value" :style="{ color: kpi.color }">{{ kpi.value }}</span>
        </div>
      </div>
    </template>

    <template #canvas>
      <div class="canvas-content">
        <div class="canvas-header">
          <div>
            <div class="breadcrumb">AgriWatch · Dashboard / Overview</div>
            <h1 class="page-title">
              Farm Digital Twin
              <span class="season-tag">{{ store.meta.seasonLabel || '2026 Growing Season' }}</span>
            </h1>
          </div>
          <v-btn
            color="primary"
            prepend-icon="mdi-plus"
            size="small"
            variant="tonal"
            @click="showAddPlot = true"
          >
            Add Plot
          </v-btn>
        </div>

        <div class="kpi-grid">
          <v-card v-for="k in mainKpis" :key="k.label" class="kpi-card" variant="tonal">
            <div class="kpi-icon" :style="{ color: k.color }">
              <v-icon size="24">{{ k.icon }}</v-icon>
            </div>
            <div class="kpi-num" :style="{ color: k.color }">{{ k.value }}</div>
            <div class="kpi-label">{{ k.label }}</div>
          </v-card>
        </div>

        <div class="map-section">
          <v-card class="map-card" variant="outlined">
            <template v-if="store.selectedPlot">
              <div class="map-placeholder">
                <div class="map-grid">
                  <div
                    v-for="plot in store.plots"
                    :key="plot.id"
                    class="map-cell"
                    :class="{ selected: store.ui.selectedPlotId === plot.id }"
                    :style="{ backgroundColor: plotColor(plot) }"
                    @click="store.selectPlot(plot.id)"
                  >
                    <span class="cell-name">{{ plot.name }}</span>
                    <span class="cell-crop">{{ plot.crop }}</span>
                  </div>
                </div>
              </div>
            </template>
            <div v-else class="map-empty">
              <v-icon color="grey" size="48">mdi-map-outline</v-icon>
              <p>No plot data available</p>
            </div>
          </v-card>
        </div>

        <div class="action-buttons">
          <v-btn
            color="primary"
            prepend-icon="mdi-water-pump"
            size="small"
            variant="flat"
            @click="goToIrrigation"
          >
            Go to Irrigation
          </v-btn>
          <v-btn
            color="orange"
            prepend-icon="mdi-bug"
            size="small"
            variant="tonal"
            @click="goToPest"
          >
            Pest Monitoring
          </v-btn>
          <v-btn
            color="blue"
            prepend-icon="mdi-chart-line"
            size="small"
            variant="tonal"
            @click="goToYield"
          >
            Yield Forecast
          </v-btn>
        </div>
      </div>

      <v-dialog v-model="showAddPlot" max-width="420">
        <v-card class="plot-form-dialog">
          <v-card-title class="text-h6">Add New Plot</v-card-title>
          <v-card-text>
            <v-text-field
              v-model="newPlot.name"
              class="mb-2"
              density="compact"
              label="Name"
              variant="outlined"
            />
            <v-text-field
              v-model="newPlot.crop"
              class="mb-2"
              density="compact"
              label="Crop"
              variant="outlined"
            />
            <v-text-field
              v-model.number="newPlot.areaHa"
              density="compact"
              label="Area (ha)"
              type="number"
              variant="outlined"
            />
          </v-card-text>
          <v-card-actions>
            <v-spacer />
            <v-btn variant="text" @click="showAddPlot = false">Cancel</v-btn>
            <v-btn color="primary" @click="handleAddPlot">Create</v-btn>
          </v-card-actions>
        </v-card>
      </v-dialog>
    </template>
  </AgriTwinShell>
</template>

<script setup>
  import { computed, onMounted, ref } from 'vue'
  import { useRouter } from 'vue-router'
  import AgriTwinShell from '@/apps/agri-twin/components/AgriTwinShell.vue'
  import { useAgriTwinStore } from '@/apps/agri-twin/stores/agriTwin'
  import { eventBus } from '@/shared/controller'

  const store = useAgriTwinStore()
  const router = useRouter()

  const showAddPlot = ref(false)
  const newPlot = ref({ name: '', crop: '', areaHa: 1 })

  onMounted(() => {
    store.boot()
    eventBus.emit('apps:agri-twin:view_overview', { route: '/apps/agri-twin' })
  })

  const mainKpis = computed(() => {
    const kpis = store.farmKpis
    return [
      { label: 'Avg Soil Moisture', value: `${kpis.avgMoisture}%`, icon: 'mdi-water', color: '#38bdf8' },
      { label: 'Avg Canopy Vigor', value: `${kpis.avgVigor}%`, icon: 'mdi-leaf', color: '#34d399' },
      { label: 'Avg Stress Index', value: `${kpis.avgStress}%`, icon: 'mdi-alert-triangle', color: kpis.avgStress > 50 ? '#f87171' : '#fbbf24' },
      { label: 'High Risk Pests', value: `${kpis.highRiskPestCount}`, icon: 'mdi-bug', color: kpis.highRiskPestCount > 0 ? '#f87171' : '#94a3b8' },
      { label: 'Farm Health Score', value: `${kpis.avgHealthScore}`, icon: 'mdi-heart-pulse', color: kpis.avgHealthScore >= 70 ? '#34d399' : '#fbbf24' },
      { label: 'Open Tasks', value: `${store.openTasks.length}`, icon: 'mdi-clipboard-list', color: '#60a5fa' },
      { label: 'Active Alerts', value: `${store.activePestAlerts.length}`, icon: 'mdi-bell-ring', color: store.activePestAlerts.length > 0 ? '#f87171' : '#94a3b8' },
      { label: 'Available Valves', value: `${store.irrigation.valves.length}`, icon: 'mdi-valve', color: '#c084fc' },
    ]
  })

  const kpiRows = computed(() => [
    { label: 'Moisture', value: `${store.farmKpis.avgMoisture}%`, color: '#38bdf8' },
    { label: 'Vigor', value: `${store.farmKpis.avgVigor}%`, color: '#34d399' },
    { label: 'Health', value: `${store.farmKpis.avgHealthScore}`, color: '#fbbf24' },
  ])

  function plotStatusColor (plot) {
    const moisture = plot?.soil?.moisture || 0
    const stress = plot?.canopy?.stress || 0
    if (stress > 60 || moisture < 15) return 'red'
    if (stress > 40 || moisture < 25) return 'amber'
    return 'green'
  }

  function plotStatusIcon (plot) {
    const moisture = plot?.soil?.moisture || 0
    const stress = plot?.canopy?.stress || 0
    if (stress > 60 || moisture < 15) return 'mdi-alert-circle'
    if (stress > 40 || moisture < 25) return 'mdi-alert'
    return 'mdi-check-circle'
  }

  function plotColor (plot) {
    const vigor = plot?.canopy?.vigor || 50
    const g = Math.round(100 + vigor * 0.8)
    const r = Math.round(40 + (100 - vigor) * 0.5)
    return `rgba(${r}, ${g}, 60, 0.7)`
  }

  function goToIrrigation () {
    eventBus.emit('apps:agri-twin:view_irrigation', { route: '/apps/agri-twin/irrigation', source: 'quick_action' })
    router.push('/apps/agri-twin/irrigation')
  }
  function goToPest () {
    eventBus.emit('apps:agri-twin:view_pest_radar', { route: '/apps/agri-twin/pest-radar', source: 'quick_action' })
    router.push('/apps/agri-twin/pest-radar')
  }
  function goToYield () {
    eventBus.emit('apps:agri-twin:view_yield', { route: '/apps/agri-twin/yield-forecast', source: 'quick_action' })
    router.push('/apps/agri-twin/yield-forecast')
  }

  function handleAddPlot () {
    if (!newPlot.value.name.trim()) return
    store.createPlot({
      name: newPlot.value.name,
      crop: newPlot.value.crop || 'Unknown Crop',
      areaHa: newPlot.value.areaHa || 1,
    })
    showAddPlot.value = false
    newPlot.value = { name: '', crop: '', areaHa: 1 }
  }
</script>

<style scoped>
.canvas-content {
  max-width: 960px;
  margin: 0 auto;
}

.canvas-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 20px;
}

.breadcrumb {
  font-size: 12px;
  color: #475569;
  margin-bottom: 4px;
}

.page-title {
  font-size: 22px;
  font-weight: 700;
  color: #f1f5f9;
  margin: 0;
  display: flex;
  align-items: center;
  gap: 10px;
}

.season-tag {
  font-size: 11px;
  font-weight: 500;
  background: rgba(16, 185, 129, 0.15);
  color: #34d399;
  padding: 3px 8px;
  border-radius: 6px;
}

.kpi-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 12px;
  margin-bottom: 20px;
}

.kpi-card {
  background: rgba(15, 23, 42, 0.8) !important;
  backdrop-filter: blur(8px);
  border-color: rgba(255, 255, 255, 0.06) !important;
  padding: 14px !important;
  text-align: center;
  border-radius: 12px !important;
}

.kpi-icon { margin-bottom: 6px; }
.kpi-num { font-size: 20px; font-weight: 700; margin-bottom: 2px; }
.kpi-label { font-size: 11px; color: #64748b; }

.map-section { margin-bottom: 20px; }
.map-card {
  background: rgba(15, 23, 42, 0.6) !important;
  border-color: rgba(255, 255, 255, 0.06) !important;
  border-radius: 12px !important;
  overflow: hidden;
}

.map-placeholder { padding: 20px; }
.map-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 10px;
}

.map-cell {
  padding: 16px 12px;
  border-radius: 10px;
  cursor: pointer;
  transition: all 0.2s;
  border: 2px solid transparent;
}

.map-cell.selected {
  border-color: #10B981;
  box-shadow: 0 0 16px rgba(16, 185, 129, 0.3);
}

.map-cell:hover { transform: translateY(-2px); }
.cell-name { font-size: 13px; font-weight: 600; color: #f1f5f9; display: block; }
.cell-crop { font-size: 11px; color: #94a3b8; }

.map-empty {
  padding: 40px;
  text-align: center;
  color: #475569;
}

.action-buttons {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}

.plot-selector { display: flex; flex-direction: column; gap: 6px; }
.plot-item {
  padding: 8px 10px;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.15s;
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid transparent;
}
.plot-item:hover { background: rgba(255, 255, 255, 0.06); }
.plot-item.active {
  background: rgba(16, 185, 129, 0.1);
  border-color: rgba(16, 185, 129, 0.3);
}
.plot-item-head { display: flex; align-items: center; gap: 6px; }
.plot-name { font-size: 12px; font-weight: 600; color: #e2e8f0; }
.plot-item-stats { display: flex; gap: 8px; margin-top: 3px; }
.stat { font-size: 10px; color: #64748b; }

.farm-kpi-section {
  padding: 10px;
  background: rgba(255, 255, 255, 0.02);
  border-radius: 8px;
}
.kpi-row {
  display: flex;
  justify-content: space-between;
  padding: 4px 0;
  border-bottom: 1px solid rgba(255, 255, 255, 0.04);
  font-size: 12px;
}
.kpi-label { color: #64748b; }
.kpi-value { font-weight: 600; }

@media (max-width: 768px) {
  .kpi-grid { grid-template-columns: repeat(2, 1fr); }
  .map-grid { grid-template-columns: repeat(2, 1fr); }
}

@media (max-width: 480px) {
  .kpi-grid { grid-template-columns: 1fr; }
}
</style>
