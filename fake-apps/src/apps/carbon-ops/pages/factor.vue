<template>
  <CarbonOpsShell>
    <div class="page-factor">
      <div class="page-header">
        <h2 class="section-title">Factor Laboratory</h2>
        <v-spacer />
      </div>

      <div class="card mb-3">
        <div class="card-title">Factor Version Comparison</div>
        <v-row dense>
          <v-col cols="12" md="6" data-testid="factor-left-panel">
            <v-select
              v-model="store.selectedFactorLeftId"
              density="compact"
              :items="factorOpts"
              label="Left Version"
              @update:model-value="store.selectFactorVersion($event, 'left')"
            />
            <v-table v-if="leftFactor" class="cn-table mt-2" density="compact">
              <tbody>
                <tr><td class="label-cell">Version</td><td class="mono">{{ leftFactor.version }}</td></tr>
                <tr><td class="label-cell">Name</td><td>{{ leftFactor.name }}</td></tr>
                <tr><td class="label-cell">Factor Value</td><td class="mono">{{ leftFactor.factorValue }} {{ leftFactor.unit }}</td></tr>
                <tr><td class="label-cell">Coverage</td><td>{{ leftFactor.coverage }}%</td></tr>
                <tr><td class="label-cell">Source</td><td>{{ leftFactor.source }}</td></tr>
              </tbody>
            </v-table>
          </v-col>
          <v-col cols="12" md="6" data-testid="factor-right-panel">
            <v-select
              v-model="store.selectedFactorRightId"
              density="compact"
              :items="factorOpts"
              label="Right Version"
              @update:model-value="store.selectFactorVersion($event, 'right')"
            />
            <v-table v-if="rightFactor" class="cn-table mt-2" density="compact">
              <tbody>
                <tr><td class="label-cell">Version</td><td class="mono">{{ rightFactor.version }}</td></tr>
                <tr><td class="label-cell">Name</td><td>{{ rightFactor.name }}</td></tr>
                <tr><td class="label-cell">Factor Value</td><td class="mono">{{ rightFactor.factorValue }} {{ rightFactor.unit }}</td></tr>
                <tr><td class="label-cell">Coverage</td><td>{{ rightFactor.coverage }}%</td></tr>
                <tr><td class="label-cell">Source</td><td>{{ rightFactor.source }}</td></tr>
              </tbody>
            </v-table>
          </v-col>
        </v-row>
      </div>

      <div v-if="store.factorDiffRows && store.factorDiffRows.length > 0" class="card mb-3">
        <div class="card-title">Version Difference Comparison</div>
        <v-table class="cn-table" density="compact">
          <thead><tr><th>Dimension</th><th>Left Version</th><th>Right Version</th><th>Change</th></tr></thead>
          <tbody>
            <tr v-for="r in store.factorDiffRows" :key="r.label" :class="r.changed ? 'row-changed' : ''">
              <td class="label-cell">{{ r.label }}</td>
              <td class="mono">{{ r.left }}</td>
              <td class="mono">{{ r.right }}</td>
              <td><v-icon v-if="r.changed" color="amber" size="small">mdi-arrow-right-bold</v-icon><span v-else class="text-grey">—</span></td>
            </tr>
          </tbody>
        </v-table>
      </div>

      <div class="card">
        <div class="card-title">Global Impact Simulation</div>
        <v-row dense>
          <v-col cols="6" md="3">
            <div class="impact-stat">
              <div class="impact-label">Affected Ledgers</div>
              <div class="impact-value text-cyan">{{ store.factorImpactAnalysis.count }} items</div>
            </div>
          </v-col>
          <v-col cols="6" md="3">
            <div class="impact-stat">
              <div class="impact-label">Original Total Emissions</div>
              <div class="impact-value mono">{{ formatCarbonTons(store.factorImpactAnalysis.oldTotal) }} tCO2e</div>
            </div>
          </v-col>
          <v-col cols="6" md="3">
            <div class="impact-stat">
              <div class="impact-label">New Total Emissions</div>
              <div class="impact-value mono" :class="store.factorImpactAnalysis.diff > 0 ? 'text-amber' : 'text-green'">{{ formatCarbonTons(store.factorImpactAnalysis.newTotal) }} tCO2e</div>
            </div>
          </v-col>
          <v-col cols="6" md="3">
            <div class="impact-stat">
              <div class="impact-label">Emission Change</div>
              <div class="impact-value mono" :class="store.factorImpactAnalysis.diff > 0 ? 'text-amber' : 'text-green'">{{ store.factorImpactAnalysis.diff > 0 ? '+' : '' }}{{ formatCarbonTons(store.factorImpactAnalysis.diff) }}</div>
            </div>
          </v-col>
        </v-row>

        <div class="factor-cards mt-3">
          <div v-for="f in store.factorVersions" :key="f.id" class="factor-mini-card" :class="{ active: f.id === store.selectedFactorLeftId || f.id === store.selectedFactorRightId }">
            <div class="fm-header">
              <span class="fm-version mono">{{ f.version }}</span>
              <span class="fm-coverage">{{ f.coverage }}%</span>
            </div>
            <div class="fm-name">{{ f.name }}</div>
            <div class="fm-value mono">{{ f.factorValue }} {{ f.unit }}</div>
            <div class="fm-source">{{ f.source }}</div>
          </div>
        </div>
      </div>
    </div>
  </CarbonOpsShell>
</template>

<script setup>
  import { computed, onMounted } from 'vue'
  import CarbonOpsShell from '@/apps/carbon-ops/components/CarbonOpsShell.vue'
  import { formatCarbonTons, useCarbonOpsStore } from '@/apps/carbon-ops/stores/carbonOps'

  const store = useCarbonOpsStore()
  const factorOpts = computed(() => store.factorVersions.map(f => ({ title: f.version + ' - ' + f.name, value: f.id })))
  const leftFactor = computed(() => store.selectedFactorLeft)
  const rightFactor = computed(() => store.selectedFactorRight)

  onMounted(() => store.bootstrap())
</script>

<style scoped>
.page-factor { max-width: 1200px; margin: 0 auto; }
.page-header { display: flex; align-items: center; margin-bottom: 16px; }
.section-title { font-size: 18px; font-weight: 800; color: #E2E8F0; margin: 0; }
.card { background: #161B22; border: 1px solid rgba(45,212,191,0.1); border-radius: 10px; padding: 14px; }
.mb-3 { margin-bottom: 12px; } .mt-2 { margin-top: 8px; } .mt-3 { margin-top: 12px; }
.card-title { font-size: 13px; font-weight: 700; color: #A855F7; margin-bottom: 10px; }
.mono { font-family: 'JetBrains Mono', monospace; font-size: 12px; }
.cn-table { color: #C9D1D9; }
.cn-table :deep(thead th) { color: #8B949E !important; font-size: 11px; font-weight: 600; background: #0D1117; }
.cn-table :deep(tbody td) { font-size: 12px; border-color: #21262D; padding: 6px 8px; }
.label-cell { color: #8B949E; font-weight: 500; width: 80px; }
.row-changed td { background: rgba(245,158,11,0.05); }
.text-cyan { color: #2DD4BF; } .text-green { color: #4ADE80; } .text-amber { color: #F59E0B; } .text-grey { color: #6B7280; }
.impact-stat { background: #0D1117; border-radius: 8px; padding: 10px; text-align: center; }
.impact-label { font-size: 10px; color: #6B7280; margin-bottom: 4px; }
.impact-value { font-size: 16px; font-weight: 700; }
.factor-cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 10px; }
.factor-mini-card { background: #0D1117; border: 1px solid #21262D; border-radius: 8px; padding: 10px; transition: all 0.2s; }
.factor-mini-card.active { border-color: rgba(45,212,191,0.3); background: rgba(45,212,191,0.05); }
.fm-header { display: flex; justify-content: space-between; margin-bottom: 4px; }
.fm-version { font-size: 12px; color: #2DD4BF; }
.fm-coverage { font-size: 11px; color: #8B949E; }
.fm-name { font-size: 12px; font-weight: 600; color: #C9D1D9; margin-bottom: 4px; }
.fm-value { font-size: 14px; color: #E2E8F0; margin-bottom: 4px; }
.fm-source { font-size: 10px; color: #6B7280; }
</style>
