<template>
  <AgriTwinShell>
    <template #left-panel>
      <div class="valve-list">
        <v-chip class="mb-3" :color="selectedValve ? 'primary' : undefined" size="small" variant="flat">
          {{ valves.length }} Valves
        </v-chip>
        <div
          v-for="valve in valves"
          :key="valve.id"
          class="valve-item"
          :class="{ active: currentValveId === valve.id }"
          @click="currentValveId = valve.id"
        >
          <div class="valve-head">
            <v-icon :color="valve.status === 'open' ? 'blue' : 'grey'" size="14">
              {{ valve.status === 'open' ? 'mdi-water' : 'mdi-water-off' }}
            </v-icon>
            <span class="valve-name">{{ valve.name || valve.id }}</span>
            <v-chip :color="valve.status === 'open' ? 'blue' : 'grey'" size="x-small" variant="tonal">
              {{ valve.status === 'open' ? 'Open' : 'Closed' }}
            </v-chip>
          </div>
          <div v-if="valve.suggestion" class="valve-stats">
            <span class="vs">Target {{ valve.suggestion.targetMm }}mm</span>
            <span class="vs">Confidence {{ (valve.suggestion.confidence * 100).toFixed(0) }}%</span>
          </div>
        </div>
      </div>
    </template>

    <template #canvas>
      <div class="canvas-content">
        <div class="canvas-header">
          <div>
            <div class="breadcrumb">AgriWatch · Dashboard / Irrigation</div>
            <h1 class="page-title">Irrigation Control Panel</h1>
          </div>
          <v-btn size="small" variant="tonal" @click="goBack">Back to Overview</v-btn>
        </div>

        <div v-if="selectedValve" class="valve-detail">
          <v-card class="detail-card" variant="tonal">
            <div class="plot-card">
              <div class="plot-head">
                <h3>{{ currentPlot?.name || 'Unknown Plot' }}</h3>
                <v-chip size="small" variant="tonal">{{ currentPlot?.crop || '' }}</v-chip>
              </div>
              <div class="plot-stats">
                <div class="stat">
                  <span class="stat-label">Moisture</span>
                  <strong>{{ currentPlot?.soil?.moisture?.toFixed(0) || 0 }}%</strong>
                </div>
                <div class="stat">
                  <span class="stat-label">Stress Index</span>
                  <strong>{{ currentPlot?.canopy?.stress?.toFixed(0) || 0 }}</strong>
                </div>
                <div class="stat">
                  <span class="stat-label">Vigor</span>
                  <strong>{{ currentPlot?.canopy?.vigor?.toFixed(0) || 0 }}</strong>
                </div>
              </div>
            </div>

            <div class="valve-info mt-4">
              <div class="info-grid">
                <div class="info-item">
                  <span class="info-label">Flow Rate</span>
                  <span class="info-value">{{ selectedValve.flowLpm || 0 }} L/min</span>
                </div>
                <div class="info-item">
                  <span class="info-label">Target</span>
                  <span class="info-value">{{ selectedValve.suggestion?.targetMm || 0 }} mm</span>
                </div>
                <div class="info-item">
                  <span class="info-label">Confidence</span>
                  <span class="info-value">{{ ((selectedValve.suggestion?.confidence || 0) * 100).toFixed(0) }}%</span>
                </div>
                <div class="info-item">
                  <span class="info-label">Status</span>
                  <v-chip :color="selectedValve.status === 'open' ? 'blue' : 'grey'" size="x-small" variant="tonal">
                    {{ selectedValve.status === 'open' ? 'Open' : 'Closed' }}
                  </v-chip>
                </div>
              </div>
            </div>

            <div class="irrigation-controls mt-4">
              <div class="slider-group">
                <label class="slider-label">Irrigation Amount</label>
                <v-slider
                  v-model="irrigationMm"
                  class="irrigation-slider"
                  :max="40"
                  :min="0"
                  :step="1"
                  thumb-label
                  track-fill-color="blue"
                />
                <div class="slider-actions">
                  <span class="slider-value">{{ irrigationMm }} mm</span>
                  <v-btn color="primary" size="small" variant="tonal" @click="applyIrrigation">
                    Apply Suggestion
                  </v-btn>
                </div>
              </div>
            </div>
          </v-card>
        </div>

        <div v-else class="empty-state">
          <v-icon color="grey" size="64">mdi-water-pump-off</v-icon>
          <p>Please select a valve to operate</p>
        </div>
      </div>
    </template>
  </AgriTwinShell>
</template>

<script setup>
  import { computed, onMounted, ref, watch } from 'vue'
  import { useRouter } from 'vue-router'
  import AgriTwinShell from '@/apps/agri-twin/components/AgriTwinShell.vue'
  import { useAgriTwinStore } from '@/apps/agri-twin/stores/agriTwin'
  import { eventBus } from '@/shared/controller'

  const store = useAgriTwinStore()
  const router = useRouter()

  onMounted(() => {
    store.boot()
    eventBus.emit('apps:agri-twin:view_irrigation', { route: '/apps/agri-twin/irrigation' })
  })

  const valves = computed(() => store.valvesForSelectedPlot)
  const currentValveId = ref('')
  const irrigationMm = ref(12)
  const currentPlot = computed(() => store.selectedPlot)

  const selectedValve = computed(() => {
    if (!currentValveId.value && valves.value.length > 0) {
      currentValveId.value = valves.value[0].id
      irrigationMm.value = valves.value[0].suggestion?.targetMm || 12
    }
    return valves.value.find(v => v.id === currentValveId.value) || valves.value[0] || null
  })

  watch(currentValveId, id => {
    const v = valves.value.find(val => val.id === id)
    if (v) irrigationMm.value = v.suggestion?.targetMm || 12
    if (id) {
      store.viewedValveDetails = true
      eventBus.emit('apps:agri-twin:view_valve_details', { valveId: id })
    }
  })

  function applyIrrigation () {
    if (selectedValve.value) {
      store.applyIrrigation({
        valveId: selectedValve.value.id,
        targetMm: irrigationMm.value,
      })
    }
  }

  function goBack () {
    router.push('/apps/agri-twin')
  }
</script>

<style scoped>
.canvas-content { max-width: 800px; margin: 0 auto; }
.canvas-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 20px; }
.breadcrumb { font-size: 12px; color: #475569; margin-bottom: 4px; }
.page-title { font-size: 22px; font-weight: 700; color: #f1f5f9; margin: 0; }

.valve-list { display: flex; flex-direction: column; gap: 6px; }
.valve-item {
  padding: 8px 10px;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.15s;
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid transparent;
}
.valve-item:hover { background: rgba(255, 255, 255, 0.06); }
.valve-item.active { background: rgba(56, 189, 248, 0.1); border-color: rgba(56, 189, 248, 0.3); }
.valve-head { display: flex; align-items: center; gap: 6px; }
.valve-name { font-size: 12px; font-weight: 600; color: #e2e8f0; flex: 1; }
.valve-stats { display: flex; gap: 8px; margin-top: 3px; }
.vs { font-size: 10px; color: #64748b; }

.detail-card {
  background: rgba(15, 23, 42, 0.8) !important;
  backdrop-filter: blur(8px);
  border-color: rgba(255, 255, 255, 0.06) !important;
  border-radius: 12px !important;
  padding: 20px !important;
}

.plot-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; }
.plot-head h3 { margin: 0; font-size: 16px; color: #f1f5f9; }
.plot-stats { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; }
.stat { text-align: center; padding: 10px; background: rgba(255, 255, 255, 0.03); border-radius: 8px; }
.stat-label { font-size: 11px; color: #64748b; display: block; }
.stat strong { font-size: 18px; color: #e2e8f0; }

.info-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; }
.info-item { padding: 8px 10px; background: rgba(255, 255, 255, 0.03); border-radius: 8px; }
.info-label { font-size: 11px; color: #64748b; display: block; }
.info-value { font-size: 14px; font-weight: 600; color: #e2e8f0; }

.slider-label { font-size: 12px; color: #94a3b8; display: block; margin-bottom: 4px; }
.slider-actions { display: flex; justify-content: space-between; align-items: center; }
.slider-value { font-size: 16px; font-weight: 600; color: #38bdf8; }

.empty-state { text-align: center; padding: 60px 20px; color: #475569; }
</style>
