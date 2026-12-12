<template>
  <AgriTwinShell>
    <template #left-panel>
      <div class="scenario-list">
        <v-chip class="mb-3" size="small" variant="flat">
          {{ store.yield.savedScenarios.length }} Scenarios
        </v-chip>
        <div class="kpi-summary">
          <div v-for="kp in summaryKpis" :key="kp.label" class="kpi-item">
            <span class="kpi-l">{{ kp.label }}</span>
            <span class="kpi-v" :style="{ color: kp.color }">{{ kp.value }}</span>
          </div>
        </div>
        <div v-if="store.scenarioStack.length > 0" class="scenario-chips">
          <div class="section-label">Saved Scenarios</div>
          <v-chip
            v-for="(sc, idx) in store.scenarioStack.slice(0, 4)"
            :key="idx"
            class="sc-chip"
            size="small"
            variant="tonal"
            @click="store.loadScenario(idx)"
          >
            {{ sc.name }}
          </v-chip>
        </div>
      </div>
    </template>

    <template #canvas>
      <div class="canvas-content">
        <div class="canvas-header">
          <div>
            <div class="breadcrumb">AgriWatch · Dashboard / Yield Forecast</div>
            <h1 class="page-title">Yield Forecast & Scenario Sandbox</h1>
          </div>
          <div class="header-actions">
            <v-btn size="small" variant="tonal" @click="goBack">Back to Overview</v-btn>
            <v-btn color="primary" size="small" variant="flat" @click="saveScenarioDialog = true">
              Save Scenario
            </v-btn>
          </div>
        </div>

        <div class="chart-section">
          <v-card class="chart-card" variant="tonal">
            <div class="chart-title">Yield Trend Forecast</div>
            <div class="chart-placeholder">
              <div class="chart-bars">
                <div
                  v-for="point in yieldSeries"
                  :key="point.week"
                  class="chart-bar"
                  :class="{ above: point.value > baselineValue(point.week) }"
                >
                  <div class="bar-fill" :style="{ height: barHeight(point.value) + '%' }">
                    <span class="bar-val">{{ point.value }}</span>
                  </div>
                  <span class="bar-week">W{{ point.week }}</span>
                </div>
              </div>
            </div>
          </v-card>
        </div>

        <div class="whatif-section mt-4">
          <v-card class="whatif-card" variant="tonal">
            <div class="whatif-title">What-If Scenario Simulation</div>
            <div class="slider-grid">
              <div v-for="s in sliders" :key="s.key" class="slider-item">
                <div class="slider-header">
                  <span class="slider-name">{{ s.label }}</span>
                  <span class="slider-val">{{ formatSliderVal(s.key) }}</span>
                </div>
                <v-slider
                  v-model="whatIfForm[s.key]"
                  class="w-slider"
                  :max="s.max"
                  :min="s.min"
                  :step="s.step"
                  thumb-label
                  track-fill-color="primary"
                  @update:model-value="store.updateWhatIf(s.key, whatIfForm[s.key])"
                />
              </div>
            </div>
          </v-card>
        </div>
      </div>

      <v-dialog v-model="saveScenarioDialog" max-width="400">
        <v-card>
          <v-card-title>Save Scenario</v-card-title>
          <v-card-text>
            <v-text-field v-model="scenarioName" density="compact" label="Scenario Name" variant="outlined" />
          </v-card-text>
          <v-card-actions>
            <v-spacer />
            <v-btn variant="text" @click="saveScenarioDialog = false">Cancel</v-btn>
            <v-btn color="primary" @click="handleSaveScenario">Save</v-btn>
          </v-card-actions>
        </v-card>
      </v-dialog>
    </template>
  </AgriTwinShell>
</template>

<script setup>
  import { computed, onMounted, reactive, ref, watch } from 'vue'
  import { useRouter } from 'vue-router'
  import AgriTwinShell from '@/apps/agri-twin/components/AgriTwinShell.vue'
  import { useAgriTwinStore } from '@/apps/agri-twin/stores/agriTwin'
  import { eventBus } from '@/shared/controller'

  const store = useAgriTwinStore()
  const router = useRouter()

  onMounted(() => {
    store.boot()
    eventBus.emit('apps:agri-twin:view_yield', { route: '/apps/agri-twin/yield-forecast' })
  })

  const saveScenarioDialog = ref(false)
  const scenarioName = ref('')

  const yieldSeries = computed(() => store.yieldScenarioSeries)
  const whatIfForm = reactive({ ...store.yield.whatIf })

  watch(() => store.yield.whatIf, nw => {
    Object.assign(whatIfForm, nw)
  }, { deep: true })

  const summaryKpis = computed(() => {
    const series = store.yieldScenarioSeries
    if (series.length === 0) return []
    const total = series.reduce((s, p) => s + p.value, 0)
    const baseline = store.yield.baseline.reduce((s, p) => s + p.value, 0)
    const diff = total - baseline
    const pct = baseline ? ((diff / baseline) * 100).toFixed(1) : '0.0'
    const factor = series[0]?.factor || 1
    return [
      { label: 'Predicted Total Yield', value: `${total} t`, color: '#34d399' },
      { label: 'vs Baseline', value: `${diff > 0 ? '+' : ''}${diff} t`, color: diff >= 0 ? '#34d399' : '#f87171' },
      { label: 'Change', value: `${pct}%`, color: diff >= 0 ? '#34d399' : '#f87171' },
      { label: 'Combined Factor', value: `${(factor * 100).toFixed(1)}%`, color: '#60a5fa' },
    ]
  })

  const sliders = [
    { key: 'irrigationBoost', label: 'Irrigation Boost', min: -1, max: 1, step: 0.05 },
    { key: 'nutritionBoost', label: 'Fertilizer Boost', min: -1, max: 1, step: 0.05 },
    { key: 'pestPressure', label: 'Pest Pressure', min: 0, max: 1, step: 0.05 },
    { key: 'plantingDensity', label: 'Planting Density', min: -0.4, max: 0.4, step: 0.05 },
  ]

  function formatSliderVal (key) {
    const val = whatIfForm[key] || 0
    if (key === 'plantingDensity') return `${(val * 100).toFixed(0)}%`
    return `${(val * 100).toFixed(0)}%`
  }

  function baselineValue (week) {
    const bp = store.yield.baseline.find(p => p.week === week)
    return bp?.value || 0
  }

  function barHeight (value) {
    const max = Math.max(...yieldSeries.value.map(p => p.value), 1)
    return (value / max) * 80 + 10
  }

  function handleSaveScenario () {
    store.saveScenario(scenarioName.value)
    saveScenarioDialog.value = false
    scenarioName.value = ''
  }

  function goBack () {
    router.push('/apps/agri-twin')
  }
</script>

<style scoped>
.canvas-content { max-width: 960px; margin: 0 auto; }
.canvas-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 20px; }
.breadcrumb { font-size: 12px; color: #475569; margin-bottom: 4px; }
.page-title { font-size: 22px; font-weight: 700; color: #f1f5f9; margin: 0; }
.header-actions { display: flex; gap: 8px; }

.scenario-list { display: flex; flex-direction: column; gap: 6px; }
.kpi-summary { display: flex; flex-direction: column; gap: 4px; padding: 8px; background: rgba(255,255,255,0.02); border-radius: 8px; }
.kpi-item { display: flex; justify-content: space-between; font-size: 12px; }
.kpi-l { color: #64748b; }
.kpi-v { font-weight: 600; }
.section-label { font-size: 11px; font-weight: 600; color: #64748b; text-transform: uppercase; letter-spacing: 0.08em; margin-bottom: 6px; margin-top: 12px; }
.scenario-chips { display: flex; flex-wrap: wrap; gap: 4px; }
.sc-chip { cursor: pointer; }
.sc-chip:hover { border-color: #10B981; }

.chart-card {
  background: rgba(15, 23, 42, 0.8) !important;
  backdrop-filter: blur(8px);
  border-color: rgba(255, 255, 255, 0.06) !important;
  border-radius: 12px !important;
  padding: 20px !important;
}
.chart-title { font-size: 14px; font-weight: 600; color: #e2e8f0; margin-bottom: 16px; }
.chart-placeholder { height: 240px; }
.chart-bars { display: flex; align-items: flex-end; gap: 8px; height: 100%; padding-bottom: 24px; }
.chart-bar { flex: 1; display: flex; flex-direction: column; align-items: center; height: 100%; }
.bar-fill {
  width: 100%;
  background: linear-gradient(to top, rgba(56, 189, 248, 0.3), rgba(56, 189, 248, 0.8));
  border-radius: 4px 4px 0 0;
  min-height: 10%;
  display: flex;
  align-items: flex-start;
  justify-content: center;
  transition: height 0.3s;
}
.bar-fill.above { background: linear-gradient(to top, rgba(52, 211, 153, 0.3), rgba(52, 211, 153, 0.8)); }
.bar-val { font-size: 9px; color: #e2e8f0; padding: 2px; }
.bar-week { font-size: 10px; color: #475569; margin-top: 4px; }

.whatif-card {
  background: rgba(15, 23, 42, 0.8) !important;
  backdrop-filter: blur(8px);
  border-color: rgba(255, 255, 255, 0.06) !important;
  border-radius: 12px !important;
  padding: 20px !important;
}
.whatif-title { font-size: 14px; font-weight: 600; color: #e2e8f0; margin-bottom: 16px; }
.slider-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 16px; }
.slider-header { display: flex; justify-content: space-between; margin-bottom: 4px; }
.slider-name { font-size: 12px; color: #94a3b8; }
.slider-val { font-size: 12px; font-weight: 600; color: #10B981; }

@media (max-width: 768px) {
  .slider-grid { grid-template-columns: 1fr; }
}
</style>
