<template>
  <MuseumFlowShell title="Exhibit Health">
    <v-row dense>
      <v-col cols="12" lg="7">
        <v-card class="mf-surface" elevation="0" rounded="xl">
          <v-card-title class="mf-title">
            Exhibit Health Panel
            <span class="mf-sub">Health Score + Work Order Closure</span>
          </v-card-title>
          <v-card-text>
            <div class="filters">
              <v-text-field
                v-model="q"
                density="compact"
                hide-details
                label="Search Exhibit/Code/Hall"
                prepend-inner-icon="mdi-magnify"
                variant="outlined"
              />
              <v-select
                v-model="hall"
                density="compact"
                hide-details
                :items="hallItems"
                label="Hall"
                variant="outlined"
              />
              <v-select
                v-model="health"
                density="compact"
                hide-details
                :items="healthItems"
                label="Status"
                variant="outlined"
              />
            </div>

            <div class="grid">
              <div
                v-for="e in filteredExhibits"
                :key="e.id"
                class="card"
                :class="{ active: store.selected.exhibitId === e.id }"
                data-testid="mf-exhibit-card"
                @click="store.selectExhibit(e.id)"
              >
                <div class="card-head">
                  <div>
                    <div class="code mono">{{ e.code }}</div>
                    <div class="name">{{ e.name }}</div>
                  </div>
                  <StatusPill :tone="exTone(e)">{{ e.status }}</StatusPill>
                </div>
                <div class="card-meta">
                  <span class="muted">{{ e.hall }}</span>
                  <span class="dot" />
                  <span class="muted">Inspection</span>
                  <span class="mono">{{ e.lastCheckAt }}</span>
                </div>
                <div class="score-row">
                  <div class="score">
                    <div class="k">Health Score</div>
                    <div class="v">{{ e.healthScore }}</div>
                  </div>
                  <div class="score">
                    <div class="k">Open Work Orders</div>
                    <div class="v">{{ openWoCount(e.id) }}</div>
                  </div>
                </div>
                <SparkLine :height="64" :points="e.healthTrend" :stroke="exStroke(e)" />
              </div>
            </div>
          </v-card-text>
        </v-card>
      </v-col>

      <v-col cols="12" lg="5">
        <v-card class="mf-surface" elevation="0" rounded="xl">
          <v-card-title class="mf-title">
            Exhibit Details and Work Orders
            <span class="mf-sub">{{ store.selectedExhibit?.code || '' }}</span>
          </v-card-title>
          <v-card-text>
            <div v-if="store.selectedExhibit" class="detail">
              <div class="detail-head">
                <div>
                  <div class="detail-name">{{ store.selectedExhibit.name }}</div>
                  <div class="detail-meta">
                    <StatusPill :tone="exTone(store.selectedExhibit)">{{ store.selectedExhibit.status }}</StatusPill>
                    <span class="muted">{{ store.selectedExhibit.hall }}</span>
                    <span class="dot" />
                    <span class="muted">Health Score</span>
                    <span class="mono">{{ store.selectedExhibit.healthScore }}</span>
                  </div>
                  <div class="detail-note muted mt-2">{{ store.selectedExhibit.notes }}</div>
                </div>
                <div class="detail-actions">
                  <v-btn color="warning" :loading="creatingWo" variant="flat" data-testid="mf-create-wo-btn" @click="openCreate = true">Create Work Order</v-btn>
                </div>
              </div>

              <v-divider class="my-4" />

              <div class="block-title">Environmental Sensors</div>
              <div class="sensors">
                <div class="sensor">
                  <div class="k">Temperature</div>
                  <div class="v mono">{{ store.selectedExhibit.sensors?.temp ?? '--' }}°C</div>
                  <div class="h muted">Recommended 20-23°C</div>
                </div>
                <div class="sensor">
                  <div class="k">Humidity</div>
                  <div class="v mono">{{ store.selectedExhibit.sensors?.humidity ?? '--' }}%</div>
                  <div class="h muted">Recommended 45-55%</div>
                </div>
                <div class="sensor">
                  <div class="k">Vibration</div>
                  <div class="v mono">{{ store.selectedExhibit.sensors?.vibration ?? '--' }}</div>
                  <div class="h muted">Lower is better</div>
                </div>
                <div class="sensor">
                  <div class="k">Illuminance</div>
                  <div class="v mono">{{ store.selectedExhibit.sensors?.lux ?? '--' }} lx</div>
                  <div class="h muted">Recommended &lt; 80</div>
                </div>
              </div>

              <v-divider class="my-4" />

              <div class="block-title">Work Order Queue</div>
              <div v-if="ordersForSelected.length > 0" class="wo">
                <div v-for="wo in ordersForSelected" :key="wo.id" class="wo-item">
                  <div class="wo-head">
                    <div class="wo-title">{{ wo.title }}</div>
                    <div class="wo-pills">
                      <StatusPill :tone="woTone(wo)">{{ wo.status }}</StatusPill>
                      <v-chip class="mf-chip" size="x-small" variant="flat">{{ wo.priority }}</v-chip>
                    </div>
                  </div>
                  <div class="wo-meta">
                    <span class="muted">{{ wo.owner }}</span>
                    <span class="dot" />
                    <span class="muted">Created</span>
                    <span class="mono">{{ wo.createdAt }}</span>
                    <span v-if="wo.dueAt" class="muted">
                      <span class="dot" />
                      Due <span class="mono">{{ wo.dueAt }}</span>
                    </span>
                  </div>
                  <div class="wo-steps">
                    <div v-for="(s, i) in (wo.steps || [])" :key="`${wo.id}-${i}`" class="wo-step">
                      <v-icon :icon="s.done ? 'mdi-check-circle' : 'mdi-circle-outline'" size="16" />
                      <span class="text">{{ s.label }}</span>
                    </div>
                  </div>
                  <div class="wo-actions">
                    <v-btn
                      color="primary"
                      :loading="advancingWoId === wo.id"
                      size="small"
                      variant="tonal"
                      data-testid="mf-advance-wo-btn"
                      @click="handleAdvanceWorkOrder(wo.id)"
                    >Advance Status</v-btn>
                  </div>
                </div>
              </div>
              <div v-else class="empty">No work orders for this exhibit currently.</div>
            </div>
            <div v-else class="empty">Please select an exhibit on the left to view details.</div>
          </v-card-text>
        </v-card>
      </v-col>
    </v-row>

    <v-dialog v-model="openCreate" max-width="520">
      <v-card rounded="xl">
        <v-card-title class="dlg-title">Create Work Order</v-card-title>
        <v-card-text>
          <div class="dlg-meta muted mb-3">Target Exhibit: <span class="mono">{{ store.selectedExhibit?.code }}</span> · {{ store.selectedExhibit?.name }}</div>
          <v-text-field v-model="draftTitle" density="comfortable" label="Work Order Title" variant="outlined" data-testid="mf-wo-title" />
          <v-select
            v-model="draftPriority"
            density="comfortable"
            :items="priorityItems"
            label="Priority"
            variant="outlined"
            data-testid="mf-wo-priority"
          />
          <v-text-field v-model="draftOwner" density="comfortable" label="Owner (optional)" variant="outlined" data-testid="mf-wo-owner" />
        </v-card-text>
        <v-card-actions class="px-4 pb-4">
          <v-spacer />
          <v-btn variant="text" @click="openCreate = false">Cancel</v-btn>
          <v-btn color="warning" variant="flat" data-testid="mf-wo-submit" @click="submitWorkOrder()">Create</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </MuseumFlowShell>
</template>

<script setup>
  import { computed, onMounted, ref } from 'vue'
  import MuseumFlowShell from '@/apps/museum-flow/components/MuseumFlowShell.vue'
  import SparkLine from '@/apps/museum-flow/components/SparkLine.vue'
  import StatusPill from '@/apps/museum-flow/components/StatusPill.vue'
  import { useMuseumFlowProStore } from '@/apps/museum-flow/stores/museumFlowPro'

  const store = useMuseumFlowProStore()

  const q = ref('')
  const hall = ref('All')
  const health = ref('All')
  const openCreate = ref(false)
  const creatingWo = ref(false)
  const advancingWoId = ref(null)

  const draftTitle = ref('')
  const draftPriority = ref('P2')
  const draftOwner = ref('')
  const priorityItems = ['P0', 'P1', 'P2', 'P3']

  const hallItems = computed(() => {
    const set = new Set((store.exhibits || []).map(e => e.hall).filter(Boolean))
    return ['All', ...Array.from(set)]
  })

  const healthItems = ['All', 'Healthy', 'Attention', 'Warning', 'Fault']

  function exTone (e) {
    if (e.status === 'Fault') return 'critical'
    if (e.status === 'Warning') return 'warning'
    if (e.status === 'Attention') return 'info'
    return 'ok'
  }

  function exStroke (e) {
    const t = exTone(e)
    if (t === 'warning' || t === 'critical') return 'var(--mf-warn)'
    return 'var(--mf-blue)'
  }

  function openWoCount (exhibitId) {
    const list = store.workOrdersByExhibit.get(exhibitId) || []
    return list.filter(w => w.status !== 'Completed').length
  }

  function woTone (wo) {
    if (wo.status === 'Completed') return 'ok'
    if (wo.status === 'Pending Review') return 'warning'
    if (wo.status === 'In Progress') return 'warning'
    return 'info'
  }

  const filteredExhibits = computed(() => {
    const needle = String(q.value || '').trim().toLowerCase()
    return (store.exhibits || [])
      .filter(e => (hall.value === 'All' ? true : e.hall === hall.value))
      .filter(e => (health.value === 'All' ? true : e.status === health.value))
      .filter(e => {
        if (!needle) return true
        return [e.name, e.code, e.hall].some(x => String(x || '').toLowerCase().includes(needle))
      })
      .sort((a, b) => (Number(a.healthScore) || 0) - (Number(b.healthScore) || 0))
  })

  const ordersForSelected = computed(() => {
    const ex = store.selectedExhibit
    if (!ex) return []
    return store.workOrdersByExhibit.get(ex.id) || []
  })

  function submitWorkOrder () {
    if (!store.selectedExhibit) return
    creatingWo.value = true
    const result = store.createWorkOrder({
      exhibitId: store.selectedExhibit.id,
      title: draftTitle.value,
      priority: draftPriority.value,
      owner: draftOwner.value,
    })
    if (result === undefined) {
      store.toast('Exhibit not found', 'error')
      creatingWo.value = false
      return
    }
    draftTitle.value = ''
    draftPriority.value = 'P2'
    draftOwner.value = ''
    openCreate.value = false
    setTimeout(() => {
      creatingWo.value = false
    }, 400)
  }

  function handleAdvanceWorkOrder (workOrderId) {
    advancingWoId.value = workOrderId
    const result = store.advanceWorkOrder(workOrderId)
    if (result === undefined) {
      store.toast('Work order not found', 'error')
    }
    setTimeout(() => {
      advancingWoId.value = null
    }, 400)
  }

  onMounted(() => {
    store.bootstrap()
    store.viewExhibitHealth()
  })
</script>

<style scoped>
.mf-surface {
  border: 1px solid rgba(17, 24, 39, 0.1);
  background: rgba(255, 255, 255, 0.86);
}

.mf-title {
  font-weight: 900;
  color: rgba(17, 24, 39, 0.92);
  display: flex;
  align-items: baseline;
  gap: 10px;
}

.mf-sub {
  font-size: 12px;
  font-weight: 600;
  color: rgba(17, 24, 39, 0.55);
}

.filters {
  display: grid;
  grid-template-columns: 1fr 160px 160px;
  gap: 10px;
  margin-bottom: 12px;
}

.grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.card {
  border-radius: 16px;
  border: 1px solid rgba(17, 24, 39, 0.08);
  padding: 12px;
  background:
    radial-gradient(520px 140px at 14% 0%, rgba(30, 136, 229, 0.12), transparent 65%),
    linear-gradient(180deg, rgba(255, 255, 255, 0.92), rgba(248, 250, 252, 0.86));
  cursor: pointer;
  transition: transform 120ms ease, border-color 120ms ease, box-shadow 120ms ease;
  position: relative;
}

.card::before {
  content: '';
  position: absolute;
  left: 0;
  top: 12px;
  bottom: 12px;
  width: 0;
  background: linear-gradient(180deg, rgba(30, 136, 229, 0.5), rgba(0, 184, 255, 0.5));
  border-radius: 0 4px 4px 0;
  transition: width 120ms ease;
}

.card:hover {
  transform: translateY(-1px);
  border-color: rgba(30, 136, 229, 0.22);
}

.card:hover::before {
  width: 4px;
}

.card.active {
  border-color: rgba(30, 136, 229, 0.48);
  box-shadow: 0 16px 30px rgba(2, 6, 23, 0.1);
  background:
    radial-gradient(520px 140px at 14% 0%, rgba(30, 136, 229, 0.18), transparent 65%),
    linear-gradient(180deg, rgba(255, 255, 255, 0.95), rgba(248, 250, 252, 0.9));
}

.card.active::before {
  width: 5px;
}

.card-head {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  align-items: flex-start;
  margin-bottom: 8px;
}

.code {
  font-weight: 900;
  color: rgba(17, 24, 39, 0.92);
}

.name {
  font-weight: 900;
  color: rgba(17, 24, 39, 0.86);
  font-size: 13px;
  margin-top: 2px;
  line-height: 1.25;
}

.card-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
  font-size: 12px;
  color: rgba(17, 24, 39, 0.6);
  margin-bottom: 10px;
}

.score-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
  margin-bottom: 10px;
}

.score {
  border-radius: 14px;
  border: 1px solid rgba(17, 24, 39, 0.06);
  background: rgba(255, 255, 255, 0.72);
  padding: 10px;
}

.score .k {
  font-size: 12px;
  color: rgba(17, 24, 39, 0.56);
  margin-bottom: 6px;
}

.score .v {
  font-size: 20px;
  font-weight: 900;
  color: rgba(17, 24, 39, 0.92);
  line-height: 1;
}

.detail-head {
  border-radius: 16px;
  border: 1px solid rgba(17, 24, 39, 0.08);
  padding: 12px;
  background:
    radial-gradient(620px 160px at 14% 0%, rgba(30, 136, 229, 0.12), transparent 60%),
    linear-gradient(180deg, rgba(255, 255, 255, 0.92), rgba(248, 250, 252, 0.86));
  display: flex;
  justify-content: space-between;
  gap: 12px;
  align-items: flex-start;
}

.detail-name {
  font-weight: 900;
  color: rgba(17, 24, 39, 0.92);
  margin-bottom: 8px;
}

.detail-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
  font-size: 12px;
  color: rgba(17, 24, 39, 0.6);
}

.block-title {
  font-weight: 900;
  color: rgba(17, 24, 39, 0.88);
  margin-bottom: 10px;
}

.sensors {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.sensor {
  border-radius: 14px;
  border: 1px solid rgba(17, 24, 39, 0.06);
  background: rgba(255, 255, 255, 0.72);
  padding: 10px;
}

.sensor .k {
  font-size: 12px;
  color: rgba(17, 24, 39, 0.56);
  margin-bottom: 6px;
}

.sensor .v {
  font-size: 18px;
  font-weight: 900;
  color: rgba(17, 24, 39, 0.92);
  line-height: 1.1;
}

.sensor .h {
  font-size: 12px;
  margin-top: 6px;
}

.wo {
  display: grid;
  gap: 10px;
}

.wo-item {
  border-radius: 16px;
  border: 1px solid rgba(17, 24, 39, 0.08);
  padding: 12px;
  background: rgba(255, 255, 255, 0.74);
}

.wo-head {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  align-items: flex-start;
  margin-bottom: 8px;
}

.wo-title {
  font-weight: 900;
  color: rgba(17, 24, 39, 0.9);
  font-size: 13px;
  line-height: 1.3;
}

.wo-pills {
  display: flex;
  gap: 8px;
  align-items: center;
  flex-wrap: wrap;
  justify-content: flex-end;
}

.mf-chip {
  background: rgba(30, 136, 229, 0.12);
  color: rgba(17, 24, 39, 0.78);
}

.wo-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
  font-size: 12px;
  color: rgba(17, 24, 39, 0.6);
  margin-bottom: 10px;
}

.wo-steps {
  display: grid;
  gap: 6px;
  margin-bottom: 10px;
}

.wo-step {
  display: flex;
  gap: 8px;
  align-items: center;
  font-size: 12px;
  color: rgba(17, 24, 39, 0.74);
}

.wo-actions {
  display: flex;
  justify-content: flex-end;
}

.dlg-title {
  font-weight: 900;
}

.mono {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace;
}

.muted {
  color: rgba(17, 24, 39, 0.56);
}

.dot {
  width: 4px;
  height: 4px;
  border-radius: 99px;
  background: rgba(17, 24, 39, 0.28);
  display: inline-block;
}

.empty {
  padding: 10px 2px;
  color: rgba(17, 24, 39, 0.56);
  font-size: 13px;
}

@media (max-width: 960px) {
  .filters {
    grid-template-columns: 1fr;
  }
  .grid {
    grid-template-columns: 1fr;
  }
}
</style>
