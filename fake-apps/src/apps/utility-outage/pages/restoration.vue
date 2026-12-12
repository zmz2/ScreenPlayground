<template>
  <UtilityOutageShell title="Restoration Confirm">
    <!-- First-time guide (non-overlay) -->
    <div v-if="showGuide" class="uo-guide-strip">
      <div class="guide-strip-inner">
        <span class="guide-strip-icon">&#10004;</span>
        <div class="guide-strip-content">
          <strong>Restoration Confirm: Select Work Order → Fill Checklist → Upload Evidence → Confirm Restoration</strong>
          <small>Current Step: {{ currentGuideStep }} | Must verify electricity before restoration | Need SCADA screenshot or site photos</small>
        </div>
        <button class="guide-strip-btn" type="button" @click="dismissGuide">Collapse</button>
      </div>
    </div>

    <v-row class="mt-2" dense>
      <v-col cols="12" md="3">
        <v-card class="uo-card" rounded="xl">
          <v-card-title class="uo-title">
            Pending Restoration Queue
            <span class="sub">Closed after restoration</span>
          </v-card-title>
          <v-card-text>
            <div class="list">
              <button
                v-for="t in restoreTickets"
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
                  <span class="pill">{{ t.location }}</span>
                </div>
                <div v-if="t.id === store.selectedTicketId" class="selected-badge">Selected</div>
              </button>
            </div>
            <div v-if="restoreTickets.length === 0" class="empty">No Work Orders pending restoration.</div>
          </v-card-text>
        </v-card>

        <v-card class="uo-card mt-2" rounded="xl">
          <v-card-title class="uo-title">
            Closure Requirements
            <span class="sub">Form + Evidence</span>
          </v-card-title>
          <v-card-text>
            <div class="tips">
              <div class="tip">All checklist items must be checked before closing Work Order.</div>
              <div class="tip">At least 1 evidence item recommended for later review.</div>
              <div class="tip">After Confirm, Work Order status becomes Closed and cannot be advanced.</div>
            </div>
          </v-card-text>
        </v-card>
      </v-col>

      <v-col cols="12" md="6">
        <v-card class="uo-card" rounded="xl">
          <v-card-title class="uo-title">
            Restoration Confirm Form
            <span class="sub">For Pending Restoration Work Orders Only</span>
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
                <div class="muted small">Impacted: {{ store.impactedStatsForSelected.count }}</div>
              </div>
            </div>

            <v-divider class="my-4" />

            <div class="cta-top">
              <v-btn class="uo-btn" size="small" variant="tonal" @click="store.primeRestorationDraftForSelected()">
                <v-icon icon="mdi-file-document-edit-outline" start />
                Load Default Draft
              </v-btn>
              <v-btn class="uo-btn" size="small" :to="`/apps/utility-outage/broadcast`" variant="tonal">
                <v-icon icon="mdi-bullhorn-outline" start />
                Send Restoration Notification
              </v-btn>
            </div>

            <v-row class="mt-1" dense>
              <v-col cols="12" md="6">
                <v-text-field
                  v-model="store.restorationDraft.confirmedAt"
                  density="comfortable"
                  hide-details
                  label="Restoration Confirm Time"
                  placeholder="e.g. 2026-04-06 14:05"
                  variant="outlined"
                />
              </v-col>
              <v-col cols="12" md="6">
                <v-text-field
                  v-model="store.restorationDraft.confirmer"
                  density="comfortable"
                  hide-details
                  label="Confirmer"
                  placeholder="e.g. Dispatch Desk A-07"
                  variant="outlined"
                />
              </v-col>
              <v-col cols="12" md="6">
                <v-text-field
                  v-model="store.restorationDraft.method"
                  density="comfortable"
                  hide-details
                  label="Restoration Method"
                  placeholder="e.g. Close breaker / Switch to backup circuit"
                  variant="outlined"
                />
              </v-col>
              <v-col cols="12" md="6">
                <v-text-field
                  v-model="store.restorationDraft.notes"
                  density="comfortable"
                  hide-details
                  label="Notes (Optional)"
                  placeholder="e.g. Observed load stable for 15 minutes"
                  variant="outlined"
                />
              </v-col>
            </v-row>

            <v-divider class="my-4" />

            <div class="check">
              <div class="k">Pre-Restoration Checklist <span class="check-hint">(All must be checked to close)</span></div>
              <div class="muted small">Each item requires on-site or Dispatch confirmation before checking.</div>
              <div class="grid">
                <div class="cb-item">
                  <v-checkbox
                    v-model="store.restorationDraft.checklist.scadaNormal"
                    class="cb"
                    density="compact"
                    hide-details
                    label="SCADA/Telemetry Restoration Normal"
                  />
                  <div class="cb-tip">Meaning: Dispatch automation system shows the line/equipment switch status and current/voltage telemetry data are restored normally, ready for breaker operation.</div>
                </div>
                <div class="cb-item">
                  <v-checkbox
                    v-model="store.restorationDraft.checklist.linePatrolDone"
                    class="cb"
                    density="compact"
                    hide-details
                    label="Line/Equipment Patrol Complete"
                  />
                  <div class="cb-tip">Meaning: Emergency Repair personnel have patrolled the fault line/equipment on-site, confirmed fault point is isolated, connections are normal, equipment appearance is normal.</div>
                </div>
                <div class="cb-item">
                  <v-checkbox
                    v-model="store.restorationDraft.checklist.loadStable15m"
                    class="cb"
                    density="compact"
                    hide-details
                    label="Load Stable for 15 Minutes"
                  />
                  <div class="cb-tip">Meaning: After closing breaker, observe load current for 15 minutes continuously. No fluctuation, no overload alarm, values must stabilize before confirming.</div>
                </div>
                <div class="cb-item">
                  <v-checkbox
                    v-model="store.restorationDraft.checklist.customerCallback"
                    class="cb"
                    density="compact"
                    hide-details
                    label="Key User Callback/Confirm"
                  />
                  <div class="cb-tip">Meaning: Contacted impacted key users (hospitals/IDC/pumping stations, etc.), users confirm power restored normally, no abnormal feedback.</div>
                </div>
              </div>
            </div>

            <div class="cta">
              <v-btn
                class="uo-btn"
                color="warning"
                :disabled="store.selectedTicket.status !== 'Awaiting restoration' || confirming"
                :loading="confirming"
                variant="flat"
                @click="handleConfirm"
              >
                <v-icon icon="mdi-check-decagram-outline" start />
                Confirm Restoration and Close Work Order
              </v-btn>
              <v-btn class="uo-btn" :to="`/apps/utility-outage/fault-tickets`" variant="tonal">
                <v-icon icon="mdi-ticket-confirmation-outline" start />
                Back to Work Order Page
              </v-btn>
            </div>
          </v-card-text>
          <v-card-text v-else class="empty">Please select a Work Order pending restoration first.</v-card-text>
        </v-card>

        <!-- Persistent context indicator -->
        <div v-if="selectedContext" class="ctx-bar mt-2">
          <div class="ctx-icon">📌</div>
          <div class="ctx-body">
            <div class="ctx-label">Current Work Order</div>
            <div class="ctx-value">{{ selectedContext.title }}</div>
            <div class="ctx-meta">
              <span class="ctx-badge">ID {{ selectedContext.id }}</span>
              <span class="ctx-badge">Status {{ selectedContext.status }}</span>
              <span class="ctx-badge">Dispatch {{ selectedContext.dispatchCount }} orders</span>
              <span class="ctx-badge">Impact {{ selectedContext.impactedCount }} users</span>
            </div>
          </div>
        </div>

        <UoEvidenceList
          class="mt-2"
          :items="store.selectedTicket?.restoration?.evidence || []"
          @add="onAddEvidence"
        />
      </v-col>

      <v-col cols="12" md="3">
        <v-card class="uo-card" rounded="xl">
          <v-card-title class="uo-title">
            Work Order Review Summary
            <span class="sub">Timeline Preview</span>
          </v-card-title>
          <v-card-text>
            <div v-if="store.selectedTicket?.timeline?.length" class="timeline">
              <div v-for="(it, idx) in store.selectedTicket.timeline.slice(0, 8)" :key="idx" class="node">
                <div class="mono time">{{ it.time }}</div>
                <div class="act">{{ it.action }}</div>
                <div class="muted det">{{ it.detail }}</div>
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
  import UoEvidenceList from '@/apps/utility-outage/components/UoEvidenceList.vue'
  import UoStatusPill from '@/apps/utility-outage/components/UoStatusPill.vue'
  import UtilityOutageShell from '@/apps/utility-outage/components/UtilityOutageShell.vue'
  import { useUtilityOutageStore } from '@/apps/utility-outage/stores/utilityOutage'

  const store = useUtilityOutageStore()
  store.bootstrap()

  // anxious: prevent duplicate clicks
  const confirming = ref(false)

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

  const handleConfirm = debounce(() => {
    if (confirming.value) return
    confirming.value = true
    store.confirmRestorationForSelected()
    setTimeout(() => {
      confirming.value = false
    }, 400)
  })

  const restoreTickets = computed(() => store.tickets.filter(t => t.status === 'Awaiting restoration' || t.status === 'Closed'))

  function onAddEvidence (draft) {
    store.setRestorationDraft({
      evidenceType: draft.type,
      evidenceName: draft.name,
      evidenceNote: draft.note,
    })
    store.addEvidenceToSelectedTicket()
  }

  // new user guide
  const GUIDE_KEY = 'uo_restoration_guide_v1'
  const showGuide = ref(false)

  const currentGuideStep = computed(() => {
    if (!store.selectedTicketId) return 'Select Work Order pending restoration'
    return 'Fill checklist and Confirm'
  })

  onMounted(() => {
    store.viewRestoration()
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
  border-color: rgba(255, 115, 89, 0.75);
  box-shadow: 0 0 0 3px rgba(255, 115, 89, 0.2) inset, 0 0 20px rgba(255, 115, 89, 0.18);
  background: rgba(255, 115, 89, 0.10);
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

.list {
  display: grid;
  gap: 10px;
}

/* First-time guide (non-overlay) */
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
/* Persistent context indicator */
.ctx-bar {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  border: 1px solid rgba(255, 115, 89, 0.3);
  border-radius: 16px;
  background: linear-gradient(135deg, rgba(255, 115, 89, 0.08), rgba(10, 18, 33, 0.5));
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
  color: rgba(255, 115, 89, 0.8);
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

/* checklist detail description */
.check-hint {
  font-weight: 400;
  color: rgba(255, 115, 89, 0.75);
  font-size: 0.82rem;
}

.check .grid {
  margin-top: 10px;
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}

.cb-item {
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 16px;
  padding: 8px 10px 6px;
  background: rgba(10, 18, 33, 0.45);
}

.cb-tip {
  margin-top: 4px;
  font-size: 0.72rem;
  font-weight: 650;
  color: rgba(30, 227, 255, 0.65);
  line-height: 1.45;
  padding: 0 2px;
}

/* selected item badge */
.selected-badge {
  margin-top: 6px;
  display: inline-block;
  font-size: 0.72rem;
  font-weight: 850;
  padding: 3px 10px;
  border-radius: 999px;
  background: linear-gradient(135deg, rgba(255, 115, 89, 0.28), rgba(255, 100, 80, 0.20));
  color: rgba(226, 232, 240, 0.95);
  border: 1px solid rgba(255, 115, 89, 0.45);
}

.muted { color: rgba(226, 232, 240, 0.72); }
.small { font-size: 0.82rem; font-weight: 650; }

.tips {
  display: grid;
  gap: 10px;
}

.tip {
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 16px;
  padding: 10px 12px;
  background: linear-gradient(180deg, rgba(255, 115, 89, 0.06), rgba(10, 18, 33, 0.4));
  font-weight: 700;
  color: rgba(226, 232, 240, 0.82);
  line-height: 1.5;
}

.head {
  display: flex;
  justify-content: space-between;
  gap: 14px;
  flex-wrap: wrap;
  align-items: flex-start;
}

.id {
  font-size: 1.05rem;
}

.ttl {
  margin-top: 6px;
  font-weight: 950;
  letter-spacing: -0.02em;
  font-size: 1.2rem;
}

.right {
  display: grid;
  justify-items: end;
  gap: 6px;
}

.cta-top {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}

.check .k {
  font-weight: 950;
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

.timeline {
  display: grid;
  gap: 10px;
}

.node {
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 16px;
  background: rgba(10, 18, 33, 0.45);
  padding: 10px 12px;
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
  .right {
    justify-items: start;
  }
  .check .grid {
    grid-template-columns: 1fr;
  }
}
</style>

<style scoped>
.sev {
  font-size: 0.78rem;
  font-weight: 800;
  color: #d8e8f5;
}

.muted { color: #a0b8d0; }
.small { font-size: 0.82rem; font-weight: 650; }

.tips {
  display: grid;
  gap: 10px;
}

.tip {
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 16px;
  padding: 10px 12px;
  background: linear-gradient(180deg, rgba(255, 115, 89, 0.06), rgba(10, 18, 33, 0.4));
  font-weight: 700;
  color: #d8e8f5;
  line-height: 1.5;
}

.head {
  display: flex;
  justify-content: space-between;
  gap: 14px;
  flex-wrap: wrap;
  align-items: flex-start;
}

.id {
  font-size: 1.05rem;
}

.ttl {
  margin-top: 6px;
  font-weight: 950;
  letter-spacing: -0.02em;
  font-size: 1.2rem;
}

.right {
  display: grid;
  justify-items: end;
  gap: 6px;
}

.cta-top {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}

.check .k {
  font-weight: 950;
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

.timeline {
  display: grid;
  gap: 10px;
}

.node {
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 16px;
  background: rgba(10, 18, 33, 0.45);
  padding: 10px 12px;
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
  color: #8a9fb5;
  font-size: 0.86rem;
  font-weight: 650;
  padding: 10px 2px;
}

@media (max-width: 960px) {
  .right {
    justify-items: start;
  }
  .check .grid {
    grid-template-columns: 1fr;
  }
}
</style>
