<template>
  <CarbonOpsShell>
    <div class="page-baseline">
      <div class="page-header">
        <h2 class="section-title">Emission Baseline</h2>
        <v-spacer />
        <span class="text-caption text-grey-lighten-1">{{ store.orgName }} · {{ store.periodLabel }}</span>
      </div>

      <div class="matrix-grid">
        <div v-for="m in matrixCards" :key="m.label" class="matrix-card primary-card">
          <div class="matrix-icon"><v-icon :color="m.color" :icon="m.icon" size="20" /></div>
          <div class="matrix-body">
            <div class="matrix-label">{{ m.label }}</div>
            <div class="matrix-value" :class="m.colorClass">{{ m.value }}</div>
            <div class="matrix-sub">{{ m.sub }}</div>
          </div>
        </div>
      </div>

      <div class="row-split">
        <div class="card">
          <div class="card-title">Monthly Emission Trend</div>
          <div class="trend-area">
            <v-sparkline
              v-if="trend.length > 0"
              color="#2DD4BF"
              fill
              height="120"
              :labels="trendLabels"
              line-width="2"
              :model-value="trend"
              padding="8"
              smooth
            />
            <div v-else class="empty-state">No data yet</div>
          </div>
        </div>
        <div class="card">
          <div class="card-title">Emission Topology (Scope Distribution)</div>
          <div class="topo-area">
            <div v-for="s in scopeDist" :key="s.scope" class="topo-bar">
              <div class="topo-label">Scope {{ s.scope }}</div>
              <v-progress-linear :color="s.color" height="16" :model-value="s.pct" rounded>
                <span class="topo-pct">{{ s.pct.toFixed(0) }}%</span>
              </v-progress-linear>
            </div>
          </div>
        </div>
      </div>

      <div class="card mt-3">
        <div class="card-title">Baseline Version Timeline</div>
        <div class="timeline-row">
          <div v-for="(v, i) in factorVersions" :key="v.id" class="timeline-node" :class="{ active: i === factorVersions.length - 1 }">
            <div class="tl-dot"><v-icon color="cyan" size="14">mdi-check</v-icon></div>
            <div class="tl-label">{{ v.version }}</div>
            <div class="tl-date">{{ v.effectiveFrom }}</div>
          </div>
        </div>
      </div>

      <div class="card mt-3">
        <div class="card-title">Ledger Overview ({{ store.filteredLedgers.length }} entries)</div>
        <div class="filter-row">
          <v-select
            density="compact"
            hide-details
            :items="scopeOptions"
            label="Scope"
            class="filter-select"
            data-testid="ledger-filter-scope"
            :model-value="store.ledgerFilters.scope"
            @update:model-value="store.setLedgerFilters({ scope: $event })"
          />
          <v-select
            density="compact"
            hide-details
            :items="statusOptions"
            label="Status"
            class="filter-select"
            data-testid="ledger-filter-status"
            :model-value="store.ledgerFilters.status"
            @update:model-value="store.setLedgerFilters({ status: $event })"
          />
        </div>
        <v-table class="cn-table" density="compact">
          <thead>
            <tr><th>ID</th><th>Name</th><th>Emission Source</th><th>Scope</th><th>Emissions (tCO2e)</th><th>Status</th></tr>
          </thead>
          <tbody>
            <tr v-for="e in store.filteredLedgers" :key="e.id" @click="store.selectLedger(e.id)">
              <td class="mono">{{ e.id }}</td>
              <td>{{ e.name }}</td>
              <td>{{ e.sourceType }}</td>
              <td>{{ e.scope }}</td>
              <td class="mono">{{ formatCarbonTons(e.emissionTons) }}</td>
              <td><v-chip :color="statusColor(e.status)" size="x-small" variant="flat">{{ e.status }}</v-chip></td>
            </tr>
          </tbody>
        </v-table>
      </div>

      <div class="card mt-3">
        <div class="card-title">Emission Reduction Projects</div>
        <div class="project-grid">
          <div
            v-for="p in store.projects"
            :key="p.id"
            class="project-card"
            :class="{ active: p.id === store.selectedProjectId }"
            data-testid="project-card"
            @click="store.selectProject(p.id)"
          >
            <div class="pc-name">{{ p.name }}</div>
            <div class="pc-stats">
              <span class="pc-stat">Baseline: {{ p.baselineEmission }} tCO2e</span>
              <span class="pc-stat pc-reduction">Reduction: {{ p.actualReduction }} tCO2e</span>
            </div>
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

  const total = computed(() => store.ledgerEntries.reduce((s, e) => s + Number(e.emissionTons || 0), 0))
  const verified = computed(() => store.ledgerEntries.filter(e => e.status === 'Approved' || e.status === 'Archived').length)
  const trend = computed(() => store.emissionTrend || [])
  const trendLabels = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
  const factorVersions = computed(() => store.factorVersions || [])

  const scopeOptions = ['Scope 1', 'Scope 2', 'Scope 3']
  const statusOptions = ['all', 'Pending Verification', 'Correcting', 'Verified', 'Archived']

  const matrixCards = computed(() => {
    const t = total.value
    return [
      { label: 'Total Emissions', value: formatCarbonTons(t) + ' tCO2e', sub: store.periodLabel, icon: 'mdi-leaf', color: 'cyan', colorClass: 'text-cyan' },
      { label: 'Verified', value: verified.value + '/' + store.ledgerEntries.length, sub: 'ledgers', icon: 'mdi-shield-check', color: 'green', colorClass: 'text-green' },
      { label: 'Under Correction', value: store.ledgerEntries.filter(e => e.status === 'Correction').length, sub: 'items', icon: 'mdi-wrench', color: 'amber', colorClass: 'text-amber' },
      { label: 'Pending Verification', value: store.ledgerEntries.filter(e => e.status === 'Pending Verification').length, sub: 'items', icon: 'mdi-clock-alert', color: 'orange', colorClass: 'text-orange' },
    ]
  })

  const scopeDist = computed(() => {
    const byScope = {}
    for (const e of store.ledgerEntries) {
      byScope[e.scope] = (byScope[e.scope] || 0) + Number(e.emissionTons || 0)
    }
    const colors = { Scope1: 'cyan', Scope2: 'amber', Scope3: 'purple' }
    const colorsMap = { Scope1: '#2DD4BF', Scope2: '#F59E0B', Scope3: '#A855F7' }
    return Object.entries(byScope).map(([scope, val]) => ({
      scope, val, pct: total.value > 0 ? (val / total.value) * 100 : 0,
      color: colorsMap[scope] || 'grey',
    }))
  })

  function statusColor (s) {
    return { 'Pending Verification': 'blue', 'Correction': 'amber', 'Verified': 'green', 'Archived': 'grey' }[s] || 'grey'
  }

  onMounted(() => store.bootstrap())
</script>

<style scoped>
.page-baseline { max-width: 1200px; margin: 0 auto; }
.page-header { display: flex; align-items: center; margin-bottom: 16px; }
.section-title { font-size: 18px; font-weight: 800; color: #E2E8F0; margin: 0; }
.matrix-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 12px; margin-bottom: 16px; }
.matrix-card { background: #161B22; border: 1px solid rgba(45,212,191,0.1); border-radius: 10px; padding: 14px; display: flex; gap: 12px; }
.primary-card { border-color: rgba(45,212,191,0.25); }
.matrix-icon { width: 36px; height: 36px; border-radius: 8px; background: rgba(45,212,191,0.1); display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
.matrix-label { font-size: 11px; color: #8B949E; }
.matrix-value { font-size: 20px; font-weight: 800; }
.matrix-sub { font-size: 10px; color: #6B7280; margin-top: 2px; }
.row-split { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
.card { background: #161B22; border: 1px solid rgba(45,212,191,0.1); border-radius: 10px; padding: 14px; }
.card-title { font-size: 13px; font-weight: 700; color: #2DD4BF; margin-bottom: 10px; }
.trend-area { min-height: 130px; }
.empty-state { color: #6B7280; text-align: center; padding: 40px 0; }
.topo-area { display: flex; flex-direction: column; gap: 10px; }
.topo-bar { display: flex; align-items: center; gap: 10px; }
.topo-label { width: 60px; font-size: 12px; color: #8B949E; flex-shrink: 0; }
.topo-pct { font-size: 10px; font-weight: 700; }
.timeline-row { display: flex; gap: 0; align-items: center; overflow-x: auto; padding-bottom: 8px; }
.timeline-node { display: flex; flex-direction: column; align-items: center; gap: 4px; min-width: 80px; position: relative; }
.timeline-node::after { content: ''; position: absolute; top: 12px; left: 50%; width: 100%; height: 2px; background: #21262D; z-index: 0; }
.timeline-node:last-child::after { display: none; }
.timeline-node.active::after { background: rgba(45,212,191,0.3); }
.tl-dot { width: 24px; height: 24px; border-radius: 50%; background: #21262D; display: flex; align-items: center; justify-content: center; z-index: 1; }
.timeline-node.active .tl-dot { background: rgba(45,212,191,0.2); border: 2px solid #2DD4BF; }
.tl-label { font-size: 11px; font-weight: 600; color: #C9D1D9; }
.tl-date { font-size: 10px; color: #6B7280; }
.mt-3 { margin-top: 12px; }
.mono { font-family: 'JetBrains Mono', monospace; font-size: 12px; }
.cn-table { color: #C9D1D9; }
.cn-table :deep(thead th) { color: #8B949E !important; font-size: 11px; font-weight: 600; background: #0D1117; }
.cn-table :deep(tbody td) { font-size: 12px; border-color: #21262D; }
.cn-table :deep(tr:hover td) { background: rgba(45,212,191,0.05); }
.filter-row { display: flex; gap: 12px; margin-bottom: 12px; flex-wrap: wrap; }
.filter-select { max-width: 240px; flex: 1 1 200px; }
.project-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 12px; }
.project-card { background: #0D1117; border: 1px solid #21262D; border-radius: 10px; padding: 14px; cursor: pointer; transition: border-color 0.2s; }
.project-card:hover { border-color: rgba(45,212,191,0.3); }
.project-card.active { border-color: rgba(45,212,191,0.5); background: rgba(45,212,191,0.06); }
.pc-name { font-size: 14px; font-weight: 700; color: #C9D1D9; margin-bottom: 8px; }
.pc-stats { display: flex; flex-direction: column; gap: 4px; }
.pc-stat { font-size: 11px; color: #8B949E; }
.pc-reduction { color: #4ADE80; font-weight: 600; }
.text-cyan { color: #2DD4BF; } .text-green { color: #4ADE80; } .text-amber { color: #F59E0B; } .text-orange { color: #FB923C; }
@media (max-width: 768px) {
  .row-split { grid-template-columns: 1fr; }
  .matrix-grid { grid-template-columns: repeat(2, 1fr); }
  .project-grid { grid-template-columns: 1fr; }
}
</style>
