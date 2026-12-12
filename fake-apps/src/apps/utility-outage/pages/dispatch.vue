<template>
  <UtilityOutageShell title="Repair Dispatch">
    <!-- First-time guide (non-modal) -->
    <div v-if="showGuide" class="uo-guide-strip">
      <div class="guide-strip-inner">
        <span class="guide-strip-icon">&#128657;</span>
        <div class="guide-strip-content">
          <strong>Repair Dispatch: Select Crew -> Assign Resources -> Dispatch to Site -> Complete Repair</strong>
          <small>Current Step: {{ currentGuideStep }} | Available/Standby crews can be dispatched | In Transit/On Task not selectable</small>
        </div>
        <button class="guide-strip-btn" type="button" @click="dismissGuide">Collapse</button>
      </div>
    </div>

    <v-row class="mt-2" dense>
      <v-col cols="12" md="3">
        <v-card class="uo-card" rounded="xl">
          <v-card-title class="uo-title">
            Work Orders to Dispatch
            <span class="sub">To Dispatch / Dispatched</span>
          </v-card-title>
          <v-card-text>
            <div class="list">
              <button
                v-for="t in pendingTickets"
                :key="t.id"
                class="row"
                :class="{ active: t.id === store.selectedTicketId }"
                type="button"
                @click="store.selectTicket(t.id)"
              >
                <div class="top">
                  <span class="mono">{{ t.id }}</span>
                  <UoStatusPill :status="t.status" />
                </div>
                <div class="title">{{ t.title }}</div>
                <div class="meta">
                  <span class="pill">{{ t.utility }}</span>
                  <span class="pill">{{ t.severity }}</span>
                  <span class="pill">Impact {{ t.id === store.selectedTicketId ? store.impactedStatsForSelected.count : '-' }}</span>
                </div>
                <div v-if="t.id === store.selectedTicketId" class="selected-badge">Selected</div>
              </button>
            </div>
            <div v-if="pendingTickets.length === 0" class="empty">No Work Orders to Dispatch.</div>
          </v-card-text>
        </v-card>

        <v-card class="uo-card mt-2" rounded="xl">
          <v-card-title class="uo-title">
            Crew Status
            <span class="sub">Priority: Available</span>
          </v-card-title>
          <v-card-text>
            <div class="crew-list">
              <div v-for="c in store.resources.crews" :key="c.id" class="crew">
                <div class="crew-top">
                  <div class="nm">{{ c.name }}</div>
                  <span class="tag" :class="`st-${c.status}`">{{ c.status }}</span>
                </div>
                <div class="muted small">Lead {{ c.leader }} · {{ c.phone }}</div>
                <div class="skills">
                  <span v-for="sk in c.skills" :key="sk" class="skill">{{ sk }}</span>
                </div>
                <div class="muted small">Last Location {{ c.last }}</div>
              </div>
            </div>
            <div class="field-tip">Available/Standby crews can be dispatched, In Transit/On Task not selectable</div>
          </v-card-text>
        </v-card>
      </v-col>

      <v-col cols="12" md="6">
        <v-card class="uo-card" rounded="xl">
          <v-card-title class="uo-title">
            Dispatch Panel
            <span class="sub">Resource dispatch will advance Work Order to Dispatched</span>
          </v-card-title>
          <v-card-text v-if="store.selectedTicket">
            <div class="head">
              <div class="left">
                <div class="mono id">{{ store.selectedTicket.id }}</div>
                <div class="ttl">{{ store.selectedTicket.title }}</div>
                <div class="muted">{{ store.selectedTicket.location }}</div>
              </div>
              <div class="right">
                <UoStatusPill size="default" :status="store.selectedTicket.status" />
                <div class="muted small">Impact Targets {{ store.impactedStatsForSelected.count }}</div>
              </div>
            </div>

            <v-divider class="my-4" />

            <v-row dense>
              <v-col cols="12" md="6">
                <v-select
                  v-model="store.dispatchDraft.crewId"
                  density="comfortable"
                  hide-details
                  item-title="label"
                  item-value="value"
                  :items="crewOptions"
                  label="Emergency Repair Crew"
                  variant="outlined"
                />
                <div class="field-tip">Select crew responsible for this emergency repair</div>
              </v-col>
              <v-col cols="12" md="6">
                <v-select
                  v-model="store.dispatchDraft.vehicles"
                  density="comfortable"
                  hide-details
                  item-title="label"
                  item-value="value"
                  :items="vehicleOptions"
                  label="Vehicles (multi-select)"
                  multiple
                  variant="outlined"
                />
              </v-col>
              <v-col cols="12" md="6">
                <v-text-field
                  v-model="store.dispatchDraft.eta"
                  density="comfortable"
                  hide-details
                  label="ETA (optional)"
                  placeholder="e.g. 2026-04-06 11:05"
                  variant="outlined"
                />
              </v-col>
              <v-col cols="12" md="6">
                <v-text-field
                  v-model="store.dispatchDraft.memo"
                  density="comfortable"
                  hide-details
                  label="Dispatch Note (optional)"
                  placeholder="e.g. Prioritize hospital/IDC"
                  variant="outlined"
                />
              </v-col>
            </v-row>

            <v-divider class="my-4" />

            <div class="mat-head">
              <div class="k">Material Requisition</div>
              <div class="h muted">Quantities entered will reduce real-time inventory</div>
            </div>
            <div class="mats">
              <div v-for="m in store.resources.materials" :key="m.id" class="mat">
                <div class="info">
                  <div class="nm">{{ m.name }}</div>
                  <div class="muted small">Stock {{ m.stock }} {{ m.unit }}</div>
                </div>
                <v-text-field
                  class="qty"
                  density="compact"
                  hide-details
                  min="0"
                  :model-value="getQty(m.id)"
                  type="number"
                  variant="outlined"
                  @update:model-value="v => store.toggleDispatchMaterial(m.id, v)"
                />
              </div>
            </div>

            <div class="cta">
              <v-btn
                class="uo-btn"
                color="warning"
                :disabled="dispatching"
                :loading="dispatching"
                variant="flat"
                @click="handleDispatch"
              >
                <v-icon icon="mdi-truck-fast-outline" start />
                Generate Dispatch and Deploy
              </v-btn>
              <v-btn
                class="uo-btn"
                :disabled="!store.selectedTicket || repairing"
                :loading="repairing"
                variant="tonal"
                @click="handleRepairStart"
              >
                <v-icon icon="mdi-wrench-outline" start />
                Arrived and Start Work
              </v-btn>
              <v-btn
                class="uo-btn"
                :disabled="!store.selectedTicket || restoring"
                :loading="restoring"
                variant="tonal"
                @click="handleReadyForRestore"
              >
                <v-icon icon="mdi-power-plug-outline" start />
                Complete Repair
              </v-btn>
            </div>
          </v-card-text>
          <v-card-text v-else class="empty">Please select a Work Order first.</v-card-text>
        </v-card>

        <!-- elder: persistent context indicator -->
        <div v-if="selectedContext" class="ctx-bar mt-2">
          <div class="ctx-icon">📌</div>
          <div class="ctx-body">
            <div class="ctx-label">Current Work Order</div>
            <div class="ctx-value">{{ selectedContext.title }}</div>
            <div class="ctx-meta">
              <span class="ctx-badge">ID {{ selectedContext.id }}</span>
              <span class="ctx-badge">Status {{ selectedContext.status }}</span>
              <span class="ctx-badge">Next {{ selectedContext.nextStatus }}</span>
              <span class="ctx-badge">Dispatch {{ selectedContext.dispatchCount }} orders</span>
              <span class="ctx-badge">Impact {{ selectedContext.impactedCount }} targets</span>
            </div>
          </div>
        </div>

        <v-card class="uo-card mt-2" rounded="xl">
          <v-card-title class="uo-title">
            Dispatch Records
            <span class="sub">Current Work Order</span>
          </v-card-title>
          <v-card-text>
            <div v-if="store.dispatchOrdersForSelected.length > 0" class="orders">
              <div v-for="o in store.dispatchOrdersForSelected" :key="o.id" class="order">
                <div class="top">
                  <span class="mono">{{ o.id }}</span>
                  <span class="tag">{{ o.status }}</span>
                </div>
                <div class="muted small">Created {{ o.createdAt }} · ETA {{ o.eta || 'Not filled' }}</div>
                <div class="meta">
                  <span class="pill">Crew {{ store.crewById.get(o.crewId)?.name || o.crewId }}</span>
                  <span class="pill">Vehicles {{ (o.vehicles || []).length }}</span>
                  <span class="pill">Materials {{ (o.materials || []).reduce((s, x) => s + (Number(x.qty) || 0), 0) }}</span>
                </div>
                <div v-if="o.memo" class="memo muted">{{ o.memo }}</div>
              </div>
            </div>
            <div v-else class="empty">No dispatch records for current Work Order.</div>
          </v-card-text>
        </v-card>
      </v-col>

      <v-col cols="12" md="3">
        <v-card class="uo-card" rounded="xl">
          <v-card-title class="uo-title">
            Vehicles & Inventory
            <span class="sub">High-contrast asset bar</span>
          </v-card-title>
          <v-card-text>
            <div class="panel">
              <div class="sec">
                <div class="k">Vehicles</div>
                <div class="veh-list">
                  <div v-for="v in store.resources.vehicles" :key="v.id" class="veh">
                    <div class="nm">{{ v.name }}</div>
                    <div class="muted small">{{ v.type }}</div>
                    <span class="tag" :class="`st-${v.status}`">{{ v.status }}</span>
                  </div>
                </div>
              </div>

              <v-divider class="my-4" />

              <div class="sec">
                <div class="k">Low Stock Alert</div>
                <div class="muted small">Materials with stock below 6 are highlighted.</div>
                <div class="inv">
                  <div
                    v-for="m in store.resources.materials"
                    :key="m.id"
                    class="inv-row"
                    :class="{ low: m.stock < 6 }"
                  >
                    <div class="nm">{{ m.name }}</div>
                    <div class="mono">{{ m.stock }}{{ m.unit }}</div>
                  </div>
                </div>
              </div>
            </div>
          </v-card-text>
        </v-card>
      </v-col>
    </v-row>
  </UtilityOutageShell>
</template>

<script setup>
  import { computed, onMounted, ref } from 'vue'
  import UoStatusPill from '@/apps/utility-outage/components/UoStatusPill.vue'
  import UtilityOutageShell from '@/apps/utility-outage/components/UtilityOutageShell.vue'
  import { useUtilityOutageStore } from '@/apps/utility-outage/stores/utilityOutage'

  const store = useUtilityOutageStore()
  store.bootstrap()

  // anxious: prevent duplicate clicks
  const dispatching = ref(false)
  const repairing = ref(false)
  const restoring = ref(false)

  function debounce (fn, delay = 600) {
    let timer = null
    return (...args) => {
      if (timer) return
      fn(...args)
      timer = setTimeout(() => {
        timer = null
      }, delay)
    }
  }

  const handleDispatch = debounce(() => {
    if (dispatching.value) return
    dispatching.value = true
    store.createDispatchForSelected().finally(() => {
      dispatching.value = false
    })
  })

  const handleRepairStart = debounce(() => {
    if (repairing.value) return
    repairing.value = true
    store.markSelectedRepairStart()
    setTimeout(() => {
      repairing.value = false
    }, 400)
  })

  const handleReadyForRestore = debounce(() => {
    if (restoring.value) return
    restoring.value = true
    store.markSelectedReadyForRestore()
    setTimeout(() => {
      restoring.value = false
    }, 400)
  })

  const pendingTickets = computed(() => store.tickets.filter(t => t.status === 'To Dispatch' || t.status === 'Dispatched'))

  const crewOptions = computed(() => store.resources.crews.map(c => ({
    value: c.id,
    label: `${c.name} (${c.status}) · ${c.leader}`,
  })))

  const vehicleOptions = computed(() => store.resources.vehicles.map(v => ({
    value: v.id,
    label: `${v.name} · ${v.type} (${v.status})`,
  })))

  function getQty (materialId) {
    const list = store.dispatchDraft.materials || []
    const row = list.find(i => i.materialId === materialId)
    return row ? row.qty : 0
  }

  // new user guide
  const GUIDE_KEY = 'uo_dispatch_guide_v1'
  const showGuide = ref(false)

  const currentGuideStep = computed(() => {
    if (!store.selectedTicketId) return 'Select Work Order'
    return 'Dispatch'
  })

  onMounted(() => {
    store.viewDispatch()
    try {
      if (!localStorage.getItem(GUIDE_KEY)) showGuide.value = true
    } catch {}
  })

  function dismissGuide () {
    showGuide.value = false
    try {
      localStorage.setItem(GUIDE_KEY, 'true')
    } catch {}
  }

  // elder: persistent context
  const selectedContext = computed(() => {
    const t = store.selectedTicket
    if (!t) return null
    return {
      id: t.id,
      title: t.title,
      status: t.status,
      severity: t.severity,
      nextStatus: store.nextStatusForSelected,
      dispatchCount: store.dispatchOrdersForSelected.length,
      impactedCount: store.impactedStatsForSelected.count,
    }
  })
</script>

<style scoped>
.uo-card {
  border: 1px solid rgba(255, 255, 255, 0.12);
  background: rgba(8, 12, 22, 0.66);
  backdrop-filter: blur(10px);
}

.uo-title {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  font-weight: 950;
  letter-spacing: -0.02em;
}

.sub {
  color: rgba(226, 232, 240, 0.72);
  font-weight: 650;
  font-size: 0.85rem;
}

.list {
  display: grid;
  gap: 10px;
}

.row {
  text-align: left;
  width: 100%;
  border-radius: 16px;
  padding: 14px 14px;
  border: 1px solid rgba(255, 255, 255, 0.10);
  background: rgba(6, 10, 18, 0.55);
  transition: transform 120ms ease, border-color 120ms ease;
  position: relative;
  min-height: 80px;
  cursor: pointer;
  font-size: 0.95rem;
}

.row:hover {
  transform: translateY(-1px);
  border-color: rgba(30, 227, 255, 0.22);
}

.row.active {
  border-color: rgba(30, 227, 255, 0.75);
  box-shadow: 0 0 0 3px rgba(30, 227, 255, 0.2) inset, 0 0 20px rgba(30, 227, 255, 0.18);
  background: rgba(30, 227, 255, 0.10);
}

.top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.mono {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace;
  font-weight: 850;
}

.title {
  margin-top: 6px;
  font-weight: 900;
  font-size: 0.95rem;
}

.meta {
  margin-top: 8px;
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  font-size: 0.88rem;
}

.pill {
  border: 1px solid rgba(255, 255, 255, 0.12);
  background: rgba(10, 18, 33, 0.45);
  border-radius: 999px;
  padding: 5px 12px;
  font-size: 0.85rem;
  font-weight: 850;
  color: rgba(226, 232, 240, 0.8);
}

.muted { color: rgba(226, 232, 240, 0.72); }
.small { font-size: 0.88rem; font-weight: 650; }

/* new user guide (non-modal) */
.uo-guide-strip {
  position: sticky;
  top: 0;
  z-index: 50;
  margin-bottom: 12px;
  border-radius: 12px;
  background: linear-gradient(135deg, rgba(30, 227, 255, 0.18) 0%, rgba(30, 180, 255, 0.1) 100%);
  border: 1px solid rgba(30, 227, 255, 0.3);
  box-shadow: 0 4px 14px rgba(30, 227, 255, 0.12);
}

.guide-strip-inner {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 14px 18px;
}

.guide-strip-icon {
  font-size: 24px;
  flex-shrink: 0;
}

.guide-strip-content {
  flex: 1;
}

.guide-strip-content strong {
  display: block;
  font-size: 18px;
  color: rgba(30, 227, 255, 0.92);
  font-weight: 700;
}

.guide-strip-content small {
  display: block;
  font-size: 14px;
  color: rgba(226, 232, 240, 0.75);
  margin-top: 2px;
}

.guide-strip-btn {
  border: 1px solid rgba(30, 227, 255, 0.25);
  border-radius: 10px;
  background: rgba(30, 227, 255, 0.08);
  color: rgba(30, 227, 255, 0.92);
  padding: 8px 16px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  min-height: 44px;
  flex-shrink: 0;
  transition: all 0.2s ease;
}

.guide-strip-btn:hover {
  background: rgba(30, 227, 255, 0.15);
}

/* elder: persistent context indicator */
.ctx-bar {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  border: 1px solid rgba(30, 227, 255, 0.3);
  border-radius: 16px;
  background: linear-gradient(135deg, rgba(30, 227, 255, 0.08), rgba(10, 18, 33, 0.5));
  padding: 10px 14px;
}

.ctx-icon {
  font-size: 1.4rem;
  flex-shrink: 0;
  margin-top: 2px;
}

.ctx-body {
  flex: 1;
}

.ctx-label {
  font-size: 0.72rem;
  font-weight: 700;
  color: rgba(30, 227, 255, 0.8);
  text-transform: uppercase;
  letter-spacing: 0.06em;
}

.ctx-value {
  font-weight: 900;
  font-size: 0.95rem;
  color: rgba(240, 248, 255, 0.95);
  margin-top: 2px;
}

.ctx-meta {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  margin-top: 6px;
}

.ctx-badge {
  font-size: 0.76rem;
  font-weight: 800;
  padding: 3px 10px;
  border-radius: 999px;
  border: 1px solid rgba(255, 255, 255, 0.12);
  background: rgba(10, 18, 33, 0.5);
  color: rgba(226, 232, 240, 0.82);
}

/* field description tip */
.field-tip {
  margin-top: 4px;
  font-size: 0.75rem;
  font-weight: 650;
  color: rgba(30, 227, 255, 0.7);
  padding-left: 4px;
}

/* selected item badge */
.selected-badge {
  margin-top: 6px;
  display: inline-block;
  font-size: 0.72rem;
  font-weight: 850;
  padding: 3px 10px;
  border-radius: 999px;
  background: linear-gradient(135deg, rgba(30, 227, 255, 0.25), rgba(30, 180, 255, 0.18));
  color: rgba(226, 232, 240, 0.95);
  border: 1px solid rgba(30, 227, 255, 0.4);
}

.crew-list {
  display: grid;
  gap: 10px;
}

.crew {
  border-radius: 16px;
  padding: 10px 12px;
  border: 1px solid rgba(255, 255, 255, 0.12);
  background: rgba(10, 18, 33, 0.45);
}

.crew-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.nm {
  font-weight: 900;
}

.tag {
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 999px;
  padding: 3px 10px;
  font-size: 0.78rem;
  font-weight: 850;
  color: rgba(226, 232, 240, 0.82);
  background: rgba(6, 10, 18, 0.5);
}

.st-Available { border-color: rgba(110, 231, 183, 0.28); background: rgba(110, 231, 183, 0.08); }
.st-Standby { border-color: rgba(255, 210, 74, 0.28); background: rgba(255, 210, 74, 0.08); }
.st-InTransit { border-color: rgba(30, 227, 255, 0.28); background: rgba(30, 227, 255, 0.08); }
.st-OnTask { border-color: rgba(255, 115, 89, 0.3); background: rgba(255, 115, 89, 0.08); }

.skills {
  margin-top: 8px;
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
}

.skill {
  font-size: 0.76rem;
  font-weight: 800;
  color: rgba(226, 232, 240, 0.78);
  padding: 3px 8px;
  border-radius: 999px;
  border: 1px solid rgba(255, 255, 255, 0.10);
  background: rgba(4, 7, 14, 0.55);
}

.head {
  display: flex;
  justify-content: space-between;
  gap: 14px;
  flex-wrap: wrap;
  align-items: flex-start;
}

.id {
  font-size: 1.1rem;
}

.ttl {
  margin-top: 6px;
  font-weight: 950;
  letter-spacing: -0.02em;
  font-size: 1.25rem;
}

.right {
  display: grid;
  justify-items: end;
  gap: 6px;
}

.mat-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
}

.mat-head .k {
  font-weight: 950;
  font-size: 0.95rem;
}

.mats {
  margin-top: 10px;
  display: grid;
  gap: 10px;
}

.mat {
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 16px;
  background: rgba(10, 18, 33, 0.45);
  padding: 12px 14px;
  display: grid;
  grid-template-columns: 1fr 110px;
  gap: 10px;
  align-items: center;
  min-height: 60px;
}

.qty :deep(input) {
  text-align: right;
}

.cta {
  margin-top: 14px;
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}

.uo-btn {
  border: 1px solid rgba(255, 255, 255, 0.12);
  background: rgba(10, 18, 33, 0.52);
  font-weight: 850;
  min-height: 44px;
  min-width: 80px;
  font-size: 0.9rem;
}

.orders {
  display: grid;
  gap: 10px;
}

.order {
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 16px;
  background: rgba(10, 18, 33, 0.45);
  padding: 10px 12px;
}

.order .top {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  align-items: center;
}

.memo {
  margin-top: 8px;
  font-size: 0.84rem;
  line-height: 1.45;
}

.panel .k {
  font-weight: 950;
}

.veh-list {
  margin-top: 10px;
  display: grid;
  gap: 10px;
}

.veh {
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 16px;
  background: rgba(10, 18, 33, 0.45);
  padding: 10px 12px;
  display: grid;
  gap: 4px;
  position: relative;
}

.veh .tag {
  position: absolute;
  right: 10px;
  top: 10px;
}

.inv {
  margin-top: 10px;
  display: grid;
  gap: 8px;
}

.inv-row {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  border-radius: 14px;
  padding: 8px 10px;
  border: 1px solid rgba(255, 255, 255, 0.12);
  background: rgba(10, 18, 33, 0.45);
  font-weight: 750;
}

.inv-row.low {
  border-color: rgba(255, 115, 89, 0.32);
  background: rgba(255, 115, 89, 0.08);
}

.empty {
  color: rgba(226, 232, 240, 0.6);
  font-size: 0.86rem;
  font-weight: 650;
  padding: 10px 2px;
}
</style>
