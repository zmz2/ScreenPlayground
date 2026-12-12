<template>
  <CarbonOpsShell>
    <div class="page-correction">
      <div class="page-header">
        <h2 class="section-title">Correction Workshop</h2>
        <v-spacer />
        <v-btn color="amber" size="small" variant="outlined" @click="showBatchDialog = true">Batch Correction Canvas</v-btn>
      </div>

      <div class="kanban-row">
        <div v-for="col in kanbanCols" :key="col.status" class="kanban-col">
          <div class="kanban-header" :style="{ borderLeftColor: col.color }">
            <span class="kanban-title">{{ col.title }}</span>
            <span class="kanban-count">{{ col.items.length }}</span>
          </div>
          <div class="kanban-cards">
            <div v-for="c in col.items" :key="c.id" class="kanban-card" @click="selectCorrection(c)">
              <div class="kc-top">
                <span class="kc-id mono">{{ c.id }}</span>
                <v-chip :color="col.color" size="x-small" variant="outlined">{{ c.status }}</v-chip>
              </div>
              <div class="kc-body">
                <div class="kc-label">Ledger {{ c.ledgerId }}</div>
                <div class="kc-values">
                  <span class="kc-old mono">{{ formatCarbonTons(c.originalEmission) }}</span>
                  <span class="kc-arrow">→</span>
                  <span class="kc-new mono" :class="c.correctedEmission > c.originalEmission ? 'text-amber' : 'text-green'">{{ formatCarbonTons(c.correctedEmission) }}</span>
                </div>
              </div>
              <div class="kc-reason">Reason: {{ c.reason }}</div>
              <div class="kc-actions">
                <v-btn color="cyan" size="x-small" variant="text" @click.stop="store.advanceCorrection(c.id, store.currentUser.name)">Advance</v-btn>
                <v-btn color="red" size="x-small" variant="text" @click.stop="store.rejectCorrection(c.id, 'Reject', store.currentUser.name)">Reject</v-btn>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="card mt-3">
        <div class="card-title">Impact Simulator</div>
        <v-row dense>
          <v-col cols="12" md="6">
            <v-table class="cn-table" density="compact">
              <thead><tr><th>Correction ID</th><th>Original Emission</th><th>Corrected Emission</th><th>Change</th><th>Status</th></tr></thead>
              <tbody>
                <tr v-for="c in store.corrections" :key="c.id">
                  <td class="mono">{{ c.id }}</td>
                  <td class="mono">{{ formatCarbonTons(c.originalEmission) }}</td>
                  <td class="mono">{{ formatCarbonTons(c.correctedEmission) }}</td>
                  <td class="mono" :class="c.correctedEmission - c.originalEmission > 0 ? 'text-amber' : 'text-green'">
                    {{ formatCarbonTons(c.correctedEmission - c.originalEmission) }}
                  </td>
                  <td><v-chip :color="corrStatusColor(c.status)" size="x-small" variant="flat">{{ c.status }}</v-chip></td>
                </tr>
              </tbody>
            </v-table>
          </v-col>
          <v-col cols="12" md="6">
            <div class="sim-summary">
              <div class="sim-row"><span class="sim-label">Total Change</span><span class="sim-value" :class="totalChange > 0 ? 'text-amber' : 'text-green'">{{ formatCarbonTons(totalChange) }} tCO2e</span></div>
              <div class="sim-row"><span class="sim-label">Total Corrections</span><span class="sim-value">{{ store.corrections.length }}</span></div>
              <div class="sim-row"><span class="sim-label">Approved</span><span class="sim-value text-green">{{ passedCount }}</span></div>
              <div class="sim-row"><span class="sim-label">Pending Approval</span><span class="sim-value text-amber">{{ pendingCount }}</span></div>
              <div class="sim-row"><span class="sim-label">Net Zero Progress Impact</span><span class="sim-value">-{{ netZeroImpact.toFixed(1) }}%</span></div>
            </div>
          </v-col>
        </v-row>
      </div>

      <v-dialog v-model="showBatchDialog" max-width="600">
        <v-card>
          <v-card-title class="text-amber">Batch Correction Canvas</v-card-title>
          <v-card-text>
            <v-select v-model="batchReason" density="compact" :items="reasonOptions" label="Correction Reason" />
            <v-textarea v-model="batchComment" density="compact" label="Note" rows="2" />
            <v-alert class="mt-2" density="compact" type="info" variant="tonal">
              Will create correction records for all ledgers in "Pending Verification" status (total {{ pendingLedgerCount }} entries)
            </v-alert>
          </v-card-text>
          <v-card-actions>
            <v-spacer /><v-btn text @click="showBatchDialog = false">Cancel</v-btn>
            <v-btn color="amber" @click="executeBatch">Execute Batch Correction</v-btn>
          </v-card-actions>
        </v-card>
      </v-dialog>
    </div>
  </CarbonOpsShell>
</template>

<script setup>
  import { computed, onMounted, ref } from 'vue'
  import CarbonOpsShell from '@/apps/carbon-ops/components/CarbonOpsShell.vue'
  import { formatCarbonTons, useCarbonOpsStore } from '@/apps/carbon-ops/stores/carbonOps'

  const store = useCarbonOpsStore()
  const showBatchDialog = ref(false)
  const batchReason = ref('Data Error')
  const batchComment = ref('')
  const reasonOptions = ['Data Error', 'Calculation Method Change', 'Verification Rejection', 'Supplementary Data', 'Factor Update']

  const kanbanCols = computed(() => {
    const statuses = ['Pending Approval', 'Under Approval', 'Pending Archive', 'Approved', 'Rejected']
    const colors = ['amber', 'blue', 'purple', 'green', 'red']
    const titles = ['Pending Approval', 'Under Approval', 'Pending Archive', 'Approved', 'Rejected']
    return statuses.map((s, i) => ({
      status: s, title: titles[i], color: colors[i],
      items: store.corrections.filter(c => c.status === s),
    }))
  })

  const totalChange = computed(() => store.corrections.reduce((s, c) => s + (c.correctedEmission - c.originalEmission), 0))
  const passedCount = computed(() => store.corrections.filter(c => c.status === 'Approved').length)
  const pendingCount = computed(() => store.corrections.filter(c => c.status === 'Pending Approval').length)
  const netZeroImpact = computed(() => {
    const total = store.ledgerEntries.reduce((s, e) => s + Number(e.emissionTons || 0), 0)
    return total > 0 ? (Math.abs(totalChange.value) / total) * 100 : 0
  })
  const pendingLedgerCount = computed(() => store.ledgerEntries.filter(e => e.status === 'Pending Approval').length)

  function corrStatusColor (s) {
    return { 'Pending Approval': 'amber', 'Under Approval': 'blue', 'Pending Archive': 'purple', 'Approved': 'green', 'Rejected': 'red' }[s] || 'grey'
  }
  function selectCorrection (c) {
    store.selectCorrection(c.id)
  }
  function executeBatch () {
    const ids = store.ledgerEntries.filter(e => e.status === 'Pending Verification').map(e => e.id)
    store.batchCreateCorrectionsAndEmit(ids, batchReason.value)
    showBatchDialog.value = false
  }

  onMounted(() => store.bootstrap())
</script>

<style scoped>
.page-correction { max-width: 1200px; margin: 0 auto; }
.page-header { display: flex; align-items: center; margin-bottom: 16px; }
.section-title { font-size: 18px; font-weight: 800; color: #E2E8F0; margin: 0; }
.kanban-row { display: grid; grid-template-columns: repeat(5, 1fr); gap: 10px; overflow-x: auto; }
.kanban-col { min-width: 180px; }
.kanban-header { display: flex; justify-content: space-between; align-items: center; padding: 8px 10px; border-left: 3px solid; background: #161B22; border-radius: 6px 6px 0 0; margin-bottom: 8px; }
.kanban-title { font-size: 12px; font-weight: 700; color: #C9D1D9; }
.kanban-count { font-size: 11px; color: #8B949E; background: #21262D; padding: 2px 6px; border-radius: 10px; }
.kanban-cards { display: flex; flex-direction: column; gap: 8px; }
.kanban-card { background: #161B22; border: 1px solid #21262D; border-radius: 8px; padding: 10px; cursor: pointer; transition: border-color 0.2s; }
.kanban-card:hover { border-color: rgba(45,212,191,0.3); }
.kc-top { display: flex; justify-content: space-between; margin-bottom: 6px; }
.kc-id { font-size: 11px; color: #8B949E; }
.kc-body { margin-bottom: 6px; }
.kc-label { font-size: 10px; color: #6B7280; }
.kc-values { display: flex; align-items: center; gap: 4px; margin-top: 2px; }
.kc-old, .kc-new { font-size: 12px; font-weight: 600; }
.kc-arrow { font-size: 10px; color: #6B7280; }
.kc-reason { font-size: 10px; color: #6B7280; margin-bottom: 6px; }
.kc-actions { display: flex; gap: 4px; }
.card { background: #161B22; border: 1px solid rgba(45,212,191,0.1); border-radius: 10px; padding: 14px; }
.card-title { font-size: 13px; font-weight: 700; color: #F59E0B; margin-bottom: 10px; }
.mt-3 { margin-top: 12px; }
.mono { font-family: 'JetBrains Mono', monospace; font-size: 12px; }
.cn-table { color: #C9D1D9; }
.cn-table :deep(thead th) { color: #8B949E !important; font-size: 11px; font-weight: 600; background: #0D1117; }
.cn-table :deep(tbody td) { font-size: 12px; border-color: #21262D; }
.sim-summary { background: #0D1117; border-radius: 8px; padding: 12px; }
.sim-row { display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #21262D; }
.sim-row:last-child { border-bottom: none; }
.sim-label { font-size: 12px; color: #8B949E; }
.sim-value { font-size: 14px; font-weight: 700; }
.text-cyan { color: #2DD4BF; } .text-green { color: #4ADE80; } .text-amber { color: #F59E0B; } .text-red { color: #EF4444; } .text-blue { color: #3B82F6; } .text-purple { color: #A855F7; }
@media (max-width: 768px) {
  .kanban-row { grid-template-columns: repeat(2, 1fr); }
}
</style>
