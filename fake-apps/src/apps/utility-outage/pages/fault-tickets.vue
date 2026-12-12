<template>
  <UtilityOutageShell title="Fault Ticket">
    <!-- First-time guide (non-overlay) -->
    <div v-if="showGuide" class="uo-guide-strip">
      <div class="guide-strip-inner">
        <span class="guide-strip-icon">&#128203;</span>
        <div class="guide-strip-content">
          <strong>Fault Ticket: Create Work Order → Fill Info → Submit Dispatch</strong>
          <small>Current Step: {{ currentGuideStep }} | Levels: Major/Large/Normal | Impact scope determines priority</small>
        </div>
        <button class="guide-strip-btn" type="button" @click="dismissGuide">Collapse</button>
      </div>
    </div>

    <v-row class="mt-2" dense>
      <v-col cols="12" md="3">
        <v-card class="uo-card" rounded="xl">
          <v-card-title class="uo-title">
            Create Work Order
            <span class="sub">Fillable</span>
          </v-card-title>
          <v-card-text>
            <v-text-field
              v-model="store.ticketDraft.title"
              density="comfortable"
              hide-details
              label="Title"
              placeholder="Enter Fault description"
              variant="outlined"
            />
            <v-tooltip location="end">
              <template #activator="{ props }">
                <span class="info-icon" v-bind="props">&#9432;</span>
              </template>
              <span class="tooltip-text">Briefly describe the Fault phenomenon, e.g. "10kV Zhaozhuang line tripped"</span>
            </v-tooltip>
            <v-select
              v-model="store.ticketDraft.utility"
              class="mt-2"
              density="comfortable"
              hide-details
              :items="['Electric', 'Water', 'Gas']"
              label="Utility Type"
              variant="outlined"
            />
            <v-tooltip location="end">
              <template #activator="{ props }">
                <span class="info-icon" v-bind="props">&#9432;</span>
              </template>
              <span class="tooltip-text">Select the utility type: Electric/Water/Gas</span>
            </v-tooltip>
            <v-text-field
              v-model="store.ticketDraft.location"
              class="mt-2"
              density="comfortable"
              hide-details
              label="Fault Location/Zone"
              placeholder="e.g. Xinqiao Zone, Zhaozhuang Road"
              variant="outlined"
            />
            <v-tooltip location="end">
              <template #activator="{ props }">
                <span class="info-icon" v-bind="props">&#9432;</span>
              </template>
              <span class="tooltip-text">Specific location of Fault or power supply zone</span>
            </v-tooltip>
            <v-select
              v-model="store.ticketDraft.severity"
              class="mt-2"
              density="comfortable"
              hide-details
              :items="['Major', 'Significant', 'Normal']"
              label="Level"
              variant="outlined"
            />
            <v-tooltip location="end">
              <template #activator="{ props }">
                <span class="info-icon" v-bind="props">&#9432;</span>
              </template>
              <span class="tooltip-text">Major=Impact hospital/IDC; Large=Impact residential area; Normal=Impact individual users</span>
            </v-tooltip>
            <v-textarea
              v-model="store.ticketDraft.notes"
              auto-grow
              class="mt-2"
              density="comfortable"
              hide-details
              label="Notes"
              placeholder="Add Fault details, preliminary analysis, etc."
              rows="3"
              variant="outlined"
            />
            <v-tooltip location="end">
              <template #activator="{ props }">
                <span class="info-icon" v-bind="props">&#9432;</span>
              </template>
              <span class="tooltip-text">Optional. Add Fault details or preliminary analysis.</span>
            </v-tooltip>
            <div class="cta">
              <v-btn
                block
                class="uo-btn"
                color="warning"
                :disabled="creating"
                :loading="creating"
                variant="flat"
                @click="handleCreate"
              >
                <v-icon icon="mdi-plus" start />
                Create and Enter Pending Dispatch
              </v-btn>
            </div>
            <div class="hint">After creation, you can advance status on the right and enter dispatch/zone selection/broadcast.</div>
          </v-card-text>
        </v-card>

        <v-card class="uo-card mt-2" rounded="xl">
          <v-card-title class="uo-title">
            Work Order List
            <span class="sub">Click to switch</span>
          </v-card-title>
          <v-card-text>
            <div class="list">
              <button
                v-for="t in store.tickets"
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
                  <span class="muted">{{ t.location }}</span>
                  <span aria-hidden="true" class="dot" />
                  <span class="muted">{{ t.updatedAt }}</span>
                </div>
                <div v-if="t.id === store.selectedTicketId" class="selected-badge">Selected</div>
              </button>
            </div>
          </v-card-text>
        </v-card>
      </v-col>

      <v-col cols="12" md="6">
        <v-card class="uo-card" rounded="xl">
          <v-card-title class="uo-title">
            Work Order Details
            <span class="sub">Status-driven follow-up modules</span>
          </v-card-title>
          <v-card-text v-if="store.selectedTicket">
            <div class="head">
              <div class="left">
                <div class="id mono">{{ store.selectedTicket.id }}</div>
                <div class="ttl">{{ store.selectedTicket.title }}</div>
                <div class="meta">
                  <span class="pill">{{ store.selectedTicket.utility }}</span>
                  <span class="pill">{{ store.selectedTicket.severity }}</span>
                  <span class="pill">Source {{ store.selectedTicket.reporter }}</span>
                </div>
              </div>
              <div class="right">
                <UoStatusPill size="default" :status="store.selectedTicket.status" />
                <div class="time muted">Updated {{ store.selectedTicket.updatedAt }}</div>
              </div>
            </div>

            <v-divider class="my-4" />

            <div class="grid">
              <div class="box">
                <div class="k">Fault Location <span class="field-hint">(Where Fault occurred)</span></div>
                <div class="v">{{ store.selectedTicket.location }}</div>
              </div>
              <div class="box">
                <div class="k">Impacted Assets</div>
                <div class="v">
                  <span v-if="store.impactedAssetsForSelected.length > 0" class="mono">{{ store.impactedAssetsForSelected.length }} assets</span>
                  <span v-else class="muted">Not linked</span>
                </div>
                <div class="h">Impacted Load {{ Math.round(store.impactedStatsForSelected.loadKw) }}kW</div>
              </div>
              <div class="box">
                <div class="k">Dispatch Records</div>
                <div class="v">{{ store.dispatchOrdersForSelected.length }} orders</div>
                <div class="h">Go to Dispatch page to assign resources</div>
              </div>
            </div>

            <div class="notes">
              <div class="k">Notes</div>
              <div class="v">{{ store.selectedTicket.notes || 'None' }}</div>
            </div>

            <div class="actions">
              <v-btn class="uo-btn" size="small" :to="`/apps/utility-outage/impact-area`" variant="tonal">
                <v-icon icon="mdi-tree-outline" start />
                Impact Zone
              </v-btn>
              <v-btn class="uo-btn" size="small" :to="`/apps/utility-outage/dispatch`" variant="tonal">
                <v-icon icon="mdi-truck-fast-outline" start />
                Dispatch
              </v-btn>
              <v-btn class="uo-btn" size="small" :to="`/apps/utility-outage/broadcast`" variant="tonal">
                <v-icon icon="mdi-bullhorn-outline" start />
                Broadcast
              </v-btn>
              <v-btn class="uo-btn" size="small" :to="`/apps/utility-outage/restoration`" variant="tonal">
                <v-icon icon="mdi-check-decagram-outline" start />
                Restoration Confirm
              </v-btn>
            </div>
          </v-card-text>
          <v-card-text v-else class="empty">Please select or create a Work Order first.</v-card-text>
        </v-card>

        <v-card class="uo-card mt-2" rounded="xl">
          <v-card-title class="uo-title">
            Status Closure Operations
            <span class="sub">Pending Dispatch -> Dispatched -> Emergency Repair -> Pending Restoration -> Closed</span>
          </v-card-title>
          <v-card-text>
            <div class="flow">
              <div class="flow-row">
                <div class="label">Next Status</div>
                <div class="next">
                  <span class="mono">{{ store.nextStatusForSelected || '-' }}</span>
                </div>
              </div>
              <div class="btns">
                <v-btn
                  class="uo-btn"
                  :disabled="!store.selectedTicket || advancing"
                  :loading="advancing"
                  size="small"
                  variant="tonal"
                  @click="handleAdvance"
                >
                  <v-icon icon="mdi-fast-forward-outline" start />
                  Advance Directly (Demo)
                </v-btn>
                <v-btn
                  class="uo-btn"
                  :disabled="store.selectedTicket?.status !== 'Dispatched' || repairing"
                  :loading="repairing"
                  size="small"
                  variant="tonal"
                  @click="handleRepairStart"
                >
                  <v-icon icon="mdi-wrench-outline" start />
                  Enter Emergency Repair
                </v-btn>
                <v-btn
                  class="uo-btn"
                  :disabled="store.selectedTicket?.status !== 'Repair in progress' || restoring"
                  :loading="restoring"
                  size="small"
                  variant="tonal"
                  @click="handleReadyForRestore"
                >
                  <v-icon icon="mdi-power-plug-outline" start />
                  Enter Pending Restoration
                </v-btn>
              </div>
              <div class="hint">
                Recommended flow: After dispatch is complete in Dispatch page, automatically enter Dispatched; after arriving on-site enter Emergency Repair; after fault clearance enter Pending Restoration; finally close in Restoration Confirm page.
              </div>
            </div>
          </v-card-text>
        </v-card>
      </v-col>

      <v-col cols="12" md="3">
        <v-card class="uo-card" rounded="xl">
          <v-card-title class="uo-title">
            Timeline
            <span class="sub">Key node records</span>
          </v-card-title>
          <v-card-text>
            <div v-if="store.selectedTicket?.timeline?.length" class="timeline">
              <div v-for="(it, idx) in store.selectedTicket.timeline" :key="idx" class="node">
                <div class="time mono">{{ it.time }}</div>
                <div class="act">{{ it.action }}</div>
                <div class="det muted">{{ it.detail }}</div>
              </div>
            </div>
            <div v-else class="empty">No timeline records.</div>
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
  const advancing = ref(false)
  const repairing = ref(false)
  const restoring = ref(false)
  const creating = ref(false)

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

  const handleAdvance = debounce(() => {
    if (advancing.value) return
    advancing.value = true
    store.advanceSelectedTicket()
    setTimeout(() => {
      advancing.value = false
    }, 400)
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

  const handleCreate = debounce(() => {
    if (creating.value) return
    creating.value = true
    store.createTicket()
    setTimeout(() => {
      creating.value = false
    }, 400)
  })

  // first-time guide
  const GUIDE_KEY = 'uo_fault_guide_v1'
  const showGuide = ref(false)

  const currentGuideStep = computed(() => {
    if (!store.selectedTicketId) return 'Fill Fault Info'
    return 'View Work Order Details'
  })

  function dismissGuide () {
    showGuide.value = false
    try {
      localStorage.setItem(GUIDE_KEY, 'true')
    } catch {}
  }

  onMounted(() => {
    store.viewFaultTickets()
    try {
      if (!localStorage.getItem(GUIDE_KEY)) showGuide.value = true
    } catch {}
  })
</script>

<style scoped>
/* First-time guide styles (non-overlay) */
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

/* Field description tooltip */
.info-icon {
  font-size: 0.85rem;
  color: rgba(30, 227, 255, 0.7);
  cursor: help;
  margin-left: 4px;
  vertical-align: middle;
}

.tooltip-text {
  font-size: 0.78rem;
  font-weight: 650;
  line-height: 1.5;
  max-width: 220px;
}

.field-hint {
  font-weight: 400;
  color: rgba(226, 232, 240, 0.5);
  font-size: 0.75rem;
}

/* Selected item badge */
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

.cta {
  margin-top: 12px;
}

.uo-btn {
  border: 1px solid rgba(255, 255, 255, 0.12);
  background: rgba(10, 18, 33, 0.52);
  font-weight: 850;
  min-height: 44px;
  min-width: 80px;
  font-size: 0.9rem;
}

.hint {
  margin-top: 8px;
  color: rgba(226, 232, 240, 0.66);
  font-size: 0.82rem;
  font-weight: 650;
  line-height: 1.5;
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
  letter-spacing: -0.01em;
}

.meta {
  margin-top: 8px;
  display: flex;
  gap: 8px;
  align-items: center;
  flex-wrap: wrap;
  font-size: 0.88rem;
  color: rgba(226, 232, 240, 0.72);
}

.muted { color: rgba(226, 232, 240, 0.72); }
.dot {
  width: 4px;
  height: 4px;
  border-radius: 999px;
  background: rgba(226, 232, 240, 0.45);
}

.head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 14px;
  flex-wrap: wrap;
}

.id {
  font-size: 1.1rem;
}

.ttl {
  margin-top: 6px;
  font-weight: 950;
  font-size: 1.25rem;
  letter-spacing: -0.02em;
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

.right {
  display: grid;
  justify-items: end;
  gap: 6px;
}

.time {
  font-size: 0.82rem;
}

.grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 10px;
}

.box {
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 16px;
  background: rgba(10, 18, 33, 0.45);
  padding: 14px;
}

.box .k {
  color: rgba(226, 232, 240, 0.72);
  font-weight: 750;
  font-size: 0.88rem;
}

.box .v {
  margin-top: 6px;
  font-weight: 900;
  font-size: 1rem;
}

.box .h {
  margin-top: 6px;
  color: rgba(226, 232, 240, 0.62);
  font-size: 0.82rem;
  font-weight: 650;
}

.notes {
  margin-top: 14px;
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 16px;
  background: rgba(10, 18, 33, 0.45);
  padding: 14px;
}

.notes .k {
  color: rgba(226, 232, 240, 0.72);
  font-weight: 750;
  font-size: 0.88rem;
}

.notes .v {
  margin-top: 6px;
  color: rgba(226, 232, 240, 0.82);
  font-weight: 650;
  line-height: 1.5;
  font-size: 0.95rem;
}

.actions {
  margin-top: 14px;
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}

.flow {
  display: grid;
  gap: 10px;
}

.flow-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 16px;
  background: rgba(10, 18, 33, 0.45);
  padding: 10px 12px;
}

.label {
  color: rgba(226, 232, 240, 0.72);
  font-weight: 750;
  font-size: 0.82rem;
}

.next {
  font-weight: 950;
}

.btns {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}

.timeline {
  display: grid;
  gap: 10px;
}

.node {
  border-radius: 16px;
  padding: 10px 12px;
  border: 1px solid rgba(255, 255, 255, 0.12);
  background: rgba(10, 18, 33, 0.45);
}

.act {
  margin-top: 6px;
  font-weight: 900;
}

.det {
  margin-top: 6px;
  font-size: 0.84rem;
  line-height: 1.45;
}

.empty {
  color: rgba(226, 232, 240, 0.6);
  font-size: 0.86rem;
  font-weight: 650;
  padding: 10px 2px;
}

@media (max-width: 960px) {
  .grid {
    grid-template-columns: 1fr;
  }
  .right {
    justify-items: start;
  }
}
</style>
