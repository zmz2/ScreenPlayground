<template>
  <CarbonOpsShell>
    <div class="page-verification">
      <div class="page-header">
        <h2 class="section-title">Verification Channel</h2>
        <v-spacer />
        <v-btn color="cyan" size="small" variant="outlined" @click="advanceStage">Advance to Next Stage</v-btn>
      </div>

      <div class="card mb-3">
        <div class="card-title">Verification Process</div>
        <div class="verification-pipeline">
          <div v-for="(stage, idx) in stages" :key="stage" class="pipe-node" :class="pipeClass(idx)">
            <div class="pipe-dot"><v-icon :color="pipeColor(idx)" size="14">{{ pipeIcon(idx) }}</v-icon></div>
            <div class="pipe-label">{{ stage }}</div>
            <div class="pipe-date">{{ stageDate(idx) }}</div>
          </div>
        </div>
      </div>

      <v-row dense>
        <v-col cols="12" md="6">
          <div class="card">
            <div class="card-title">Verification Sandbox</div>
            <v-table class="cn-table" density="compact">
              <thead><tr><th>Ledger ID</th><th>Name</th><th>Emissions</th><th>Status</th></tr></thead>
              <tbody>
                <tr v-for="e in linkedLedgers" :key="e.id">
                  <td class="mono">{{ e.id }}</td>
                  <td>{{ e.name }}</td>
                  <td class="mono">{{ formatCarbonTons(e.emissionTons) }}</td>
                  <td>
                    <v-icon v-if="e.locked" color="amber" size="small">mdi-lock</v-icon>
                    <v-chip v-else :color="statusColor(e.status)" size="x-small" variant="flat">{{ e.status }}</v-chip>
                  </td>
                </tr>
                <tr v-if="linkedLedgers.length === 0">
                  <td class="empty-cell" colspan="4">No linked ledgers</td>
                </tr>
              </tbody>
            </v-table>
          </div>
        </v-col>
        <v-col cols="12" md="6">
          <div class="card">
            <div class="card-title">Nonconformity Card Wall</div>
            <div class="nc-wall">
              <div v-for="nc in nonconformities" :key="nc.id" class="nc-card" :class="nc.status === 'Open' ? 'nc-open' : 'nc-closed'">
                <div class="nc-header">
                  <span class="nc-id mono">{{ nc.id }}</span>
                  <v-chip :color="nc.status === 'Open' ? 'amber' : 'green'" size="x-small" variant="flat">{{ nc.status }}</v-chip>
                </div>
                <div class="nc-desc">{{ nc.description }}</div>
                <div class="nc-footer">
                  <span class="nc-ledger">Ledger {{ nc.ledgerId }}</span>
                  <div class="nc-actions">
                    <v-btn
                      v-if="nc.status === 'Open'"
                      color="amber"
                      size="x-small"
                      variant="text"
                      @click="store.createCorrectionFromNonconformity(nc.id, store.currentUser.name)"
                    >Create Correction</v-btn>
                    <v-btn
                      v-if="nc.status === 'Open'"
                      color="cyan"
                      size="x-small"
                      variant="text"
                      @click="store.closeNonconformity(nc.id, store.currentUser.name)"
                    >Close</v-btn>
                  </div>
                </div>
              </div>
              <div v-if="nonconformities.length === 0" class="empty-state">
                <v-icon color="green" size="32">mdi-check-circle-outline</v-icon>
                <div class="mt-2">No nonconformities</div>
              </div>
            </div>
          </div>
        </v-col>
      </v-row>
    </div>
  </CarbonOpsShell>
</template>

<script setup>
  import { computed, onMounted } from 'vue'
  import CarbonOpsShell from '@/apps/carbon-ops/components/CarbonOpsShell.vue'
  import { formatCarbonTons, useCarbonOpsStore } from '@/apps/carbon-ops/stores/carbonOps'
  import { eventBus } from '@/shared/controller'

  const store = useCarbonOpsStore()
  const stages = computed(() => (store.verification?.stages || []))
  const nonconformities = computed(() => (store.verification?.nonconformities || []))
  const currentIdx = computed(() => store.verificationStageIndex)
  const linkedLedgers = computed(() => {
    const ids = store.verification?.linkedLedgerIds || []
    return ids.map(id => store.ledgerEntries.find(e => e.id === id)).filter(Boolean)
  })

  function pipeClass (idx) {
    if (idx < currentIdx.value) return 'completed'
    if (idx === currentIdx.value) return 'active'
    return 'pending'
  }
  function pipeColor (idx) {
    if (idx < currentIdx.value) return 'green'
    if (idx === currentIdx.value) return 'cyan'
    return 'grey'
  }
  function pipeIcon (idx) {
    if (idx < currentIdx.value) return 'mdi-check'
    if (idx === currentIdx.value) return 'mdi-clock'
    return 'mdi-circle-outline'
  }
  function stageDate (idx) {
    const s = stages.value[idx]
    const entry = (store.verification?.stageHistory || []).find(h => h.stage === s)
    return entry ? entry.ts.split(' ')[0] : 'Pending'
  }
  function statusColor (s) {
    return { 'Pending Verification': 'blue', 'Correcting': 'amber', 'Verified': 'green', 'Archived': 'grey' }[s] || 'grey'
  }
  function advanceStage () {
    store.advanceVerificationStage(store.currentUser.name)
  }

  onMounted(() => {
    store.bootstrap()
    eventBus.emit('apps:carbon-ops:view_verification', { route: '/apps/carbon-ops/verification' })
  })
</script>

<style scoped>
.page-verification { max-width: 1200px; margin: 0 auto; }
.page-header { display: flex; align-items: center; margin-bottom: 16px; }
.section-title { font-size: 18px; font-weight: 800; color: #E2E8F0; margin: 0; }
.card { background: #161B22; border: 1px solid rgba(45,212,191,0.1); border-radius: 10px; padding: 14px; }
.mb-3 { margin-bottom: 12px; }
.card-title { font-size: 13px; font-weight: 700; color: #2DD4BF; margin-bottom: 10px; }
.verification-pipeline { display: flex; align-items: center; gap: 0; padding: 16px 0; overflow-x: auto; }
.pipe-node { display: flex; flex-direction: column; align-items: center; gap: 4px; min-width: 100px; position: relative; }
.pipe-node::after { content: ''; position: absolute; top: 12px; left: 55%; width: calc(100% - 10px); height: 2px; background: #21262D; z-index: 0; }
.pipe-node:last-child::after { display: none; }
.pipe-node.completed::after { background: rgba(74,222,128,0.4); }
.pipe-node.active::after { background: rgba(45,212,191,0.3); }
.pipedot { width: 24px; height: 24px; border-radius: 50%; background: #21262D; display: flex; align-items: center; justify-content: center; z-index: 1; }
.pipe-node.active .pipedot { background: rgba(45,212,191,0.2); border: 2px solid #2DD4BF; }
.pipe-node.completed .pipedot { background: rgba(74,222,128,0.2); border: 2px solid #4ADE80; }
.pipe-label { font-size: 11px; font-weight: 600; color: #C9D1D9; text-align: center; }
.pipe-date { font-size: 10px; color: #6B7280; }
.mono { font-family: 'JetBrains Mono', monospace; font-size: 12px; }
.cn-table { color: #C9D1D9; }
.cn-table :deep(thead th) { color: #8B949E !important; font-size: 11px; font-weight: 600; background: #0D1117; }
.cn-table :deep(tbody td) { font-size: 12px; border-color: #21262D; }
.empty-cell { color: #6B7280; text-align: center; padding: 20px !important; }
.nc-wall { display: flex; flex-direction: column; gap: 8px; max-height: 300px; overflow-y: auto; }
.nc-card { background: #0D1117; border: 1px solid #21262D; border-radius: 8px; padding: 10px; transition: border-color 0.2s; }
.nc-open { border-color: rgba(245,158,11,0.3); }
.nc-closed { border-color: rgba(74,222,128,0.2); opacity: 0.6; }
.nc-header { display: flex; justify-content: space-between; margin-bottom: 6px; }
.nc-id { font-size: 11px; color: #8B949E; }
.nc-desc { font-size: 12px; color: #C9D1D9; margin-bottom: 6px; line-height: 1.4; }
.nc-footer { display: flex; justify-content: space-between; align-items: center; }
.nc-actions { display: flex; gap: 4px; }
.nc-ledger { font-size: 10px; color: #6B7280; }
.empty-state { display: flex; flex-direction: column; align-items: center; color: #4ADE80; padding: 40px 0; }
.mt-2 { margin-top: 8px; }
</style>
