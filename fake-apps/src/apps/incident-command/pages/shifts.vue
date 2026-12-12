<template>
  <IncidentCommandShell title="Shift · Handover Log">
    <v-row dense>
      <v-col cols="12" lg="5">
        <v-card class="ic-surface" rounded="xl">
          <v-card-title class="ic-title">
            Shift Schedule
            <span class="ic-sub">Current shift, schedule, and on-duty roster</span>
          </v-card-title>
          <v-card-text>
            <div class="shift-head">
              <div class="shift-title">{{ store.currentShift?.label || '-' }}（{{ store.currentShift?.window || '-' }}）</div>
              <v-chip class="shift-chip" size="small" variant="flat">{{ store.currentShift?.status || '-' }}</v-chip>
            </div>
            <div class="muted mt-2">Shift Lead: {{ store.currentShift?.lead || '-' }}</div>

            <v-divider class="my-4" />

            <div class="block-title">Schedule</div>
            <div class="schedule">
              <div v-for="s in store.shifts.schedule" :key="s.id" class="schedule-item" :class="{ active: s.id === store.shifts.currentShiftId }">
                <div class="s-left">
                  <div class="s-name">{{ s.label }}</div>
                  <div class="s-meta muted">{{ s.window }} · Lead {{ s.lead }}</div>
                </div>
                <v-chip class="status-chip" size="x-small" variant="flat">{{ s.status }}</v-chip>
              </div>
            </div>

            <v-divider class="my-4" />

            <div class="block-title">On-Duty Roster</div>
            <div class="roster">
              <div v-for="p in store.shifts.roster" :key="p.name" class="roster-item">
                <div class="r-left">
                  <div class="r-name">{{ p.name }}</div>
                  <div class="r-meta muted">{{ p.role }}</div>
                </div>
                <div class="r-phone">{{ p.phone }}</div>
              </div>
            </div>
          </v-card-text>
        </v-card>
      </v-col>

      <v-col cols="12" lg="7">
        <v-card class="ic-surface" rounded="xl">
          <v-card-title class="ic-title">
            Handover Log
            <span class="ic-sub">Checkable checklist items, support adding new handover records</span>
          </v-card-title>
          <v-card-text>
            <div class="actions">
              <v-btn
                color="warning"
                :loading="creatingLog"
                min-height="48"
                variant="flat"
                @click="openCreate()"
              >New Handover Log</v-btn>
              <v-btn
                color="success"
                min-height="48"
                variant="flat"
                @click="store.switchShift()"
              >Switch to Next Shift</v-btn>
              <v-btn min-height="48" :to="`/apps/incident-command/dispatch`" variant="tonal">Dispatch Page</v-btn>
              <v-btn min-height="48" :to="`/apps/incident-command/collaboration`" variant="tonal">Collaboration Page</v-btn>
            </div>

            <div class="log-list">
              <v-card
                v-for="log in store.handoverForCurrentShift"
                :key="log.id"
                class="log"
                rounded="xl"
              >
                <v-card-text>
                  <div class="log-top">
                    <div class="log-title">{{ log.title }}</div>
                    <div class="log-time">{{ log.time }}</div>
                  </div>
                  <div class="log-meta muted">
                    {{ log.from }} → {{ log.to }}
                  </div>
                  <div class="log-detail">{{ log.detail }}</div>

                  <div v-if="log.checklist?.length" class="checklist">
                    <div class="block-title">Handover Checklist</div>
                    <div class="checks">
                      <div v-for="c in log.checklist" :key="c.id" class="check">
                        <v-checkbox-btn
                          :model-value="c.ok"
                          @update:model-value="store.toggleChecklistItem(log.id, c.id)"
                        />
                        <div class="check-label" :class="{ ok: c.ok }">{{ c.label }}</div>
                      </div>
                    </div>
                  </div>
                </v-card-text>
              </v-card>

              <div v-if="store.handoverForCurrentShift.length === 0" class="empty">
                <div class="empty-icon">&#9776;</div>
                <div>No handover records for current shift</div>
                <div class="empty-hint">Click 'New Handover Log' above to start recording</div>
              </div>
            </div>
          </v-card-text>
        </v-card>
      </v-col>
    </v-row>

    <v-dialog v-model="createDialog" max-width="760">
      <v-card rounded="xl">
        <v-card-title class="dialog-title">New Handover Log</v-card-title>
        <v-card-text>
          <div class="muted mb-2">Default writing to current shift ({{ store.currentShift?.label || '-' }}) handover record.</div>

          <div v-if="pendingP0P1Tasks.length > 0 || pendingCriticalNodes.length > 0" class="mandatory-alert">
            ⚠ The following {{ pendingP0P1Tasks.length + pendingCriticalNodes.length }} incomplete items must be confirmed one by one before handover:
            <div class="mandatory-list">
              <div v-for="t in pendingP0P1Tasks" :key="t.id" class="mandatory-item">
                <span class="prio-badge prio-{{ t.priority.toLowerCase() }}">{{ t.priority }}</span>
                <span>{{ t.title }}</span>
              </div>
              <div v-for="n in pendingCriticalNodes" :key="n.id" class="mandatory-item">
                <span class="critical-badge">Critical Milestone</span>
                <span>{{ n.label }}</span>
              </div>
            </div>
          </div>

          <v-divider class="my-3" />

          <div class="summary-card">
            <div class="summary-title">Shift Summary</div>
            <div class="summary-grid">
              <div class="summary-stat">
                <div class="summary-value">{{ draft.summary.newEvents }}</div>
                <div class="summary-label">New Events This Shift</div>
              </div>
              <div class="summary-stat">
                <div class="summary-value">{{ draft.summary.completedNodes }}</div>
                <div class="summary-label">Completed Critical Milestones</div>
              </div>
              <div class="summary-stat summary-stat--wide">
                <div class="summary-label">Remaining Risks</div>
                <div class="summary-detail">{{ draft.summary.remainingRisks }}</div>
              </div>
            </div>
          </div>

          <div class="spacer" />

          <v-text-field
            v-model="draft.title"
            density="comfortable"
            hide-details
            label="Handover Title"
            variant="outlined"
          />
          <div class="spacer" />
          <v-textarea
            v-model="draft.detail"
            hide-details
            label="Handover Content"
            rows="4"
            variant="outlined"
          />
          <div class="spacer" />

          <v-row dense>
            <v-col cols="12" md="6">
              <v-text-field
                v-model="draft.from"
                density="comfortable"
                hide-details
                label="Handover From (optional)"
                variant="outlined"
              />
            </v-col>
            <v-col cols="12" md="6">
              <v-text-field
                v-model="draft.to"
                density="comfortable"
                hide-details
                label="Handover To (optional)"
                variant="outlined"
              />
            </v-col>
          </v-row>

          <div class="spacer" />
          <div class="block-title">Suggested Checklist (confirm each item)</div>
          <div class="checks">
            <div v-for="(item, idx) in draft.checklist" :key="idx" class="check edit">
              <v-checkbox-btn v-model="item.ok" />
              <v-text-field
                v-model="item.label"
                density="compact"
                hide-details
                placeholder="Checklist item, e.g.: Critical milestone actual time has been filled"
                variant="outlined"
              />
              <v-btn icon="mdi-close" variant="text" @click="removeChecklist(idx)" />
            </div>
          </div>
          <div class="mt-2">
            <v-btn size="small" variant="tonal" @click="addChecklist()">Add Checklist Item</v-btn>
          </div>
        </v-card-text>
        <v-card-actions class="dialog-actions">
          <v-spacer />
          <v-btn min-height="48" variant="tonal" @click="createDialog = false">Cancel</v-btn>
          <v-btn
            color="warning"
            :disabled="!canSubmit() && (pendingP0P1Tasks.length || pendingCriticalNodes.length)"
            :loading="creatingLog"
            min-height="48"
            variant="flat"
            @click="submit()"
          >Submit Handover</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </IncidentCommandShell>
</template>

<script setup>
  import { computed, reactive, ref } from 'vue'
  import { useIncidentCommandStore } from '@/apps/incident-command/stores/incidentCommand'

  const store = useIncidentCommandStore()

  const createDialog = ref(false)
  const creatingLog = ref(false)
  const draft = reactive({
    title: '',
    detail: '',
    from: '',
    to: '',
    checklist: [
      { label: 'Event classification and reasons have been updated', ok: true },
      { label: 'Collaborative task responsible persons have been confirmed', ok: true },
      { label: 'Dispatch critical milestones have been synced and recorded', ok: false },
    ],
    summary: { newEvents: 0, completedNodes: 0, remainingRisks: '' },
  })

  const pendingP0P1Tasks = computed(() => store.uncompletedP0P1Tasks)
  const pendingCriticalNodes = computed(() => store.uncompletedCriticalNodes)

  function openCreate () {
    const activeEvent = store.selectedEvent
    const now = new Date()
    draft.title = `${store.currentShift?.label || 'Current'} shift handover`
    draft.detail = ''
    draft.from = ''
    draft.to = ''
    draft.summary = {
      newEvents: store.events.filter(e => e.id === store.selectedEventId).length,
      completedNodes: store.selectedDispatchNodes.filter(n => String(n.actualAt || '').trim()).length,
      remainingRisks: 'To be confirmed',
    }
    draft.checklist = [
      ...pendingP0P1Tasks.value.map(t => ({ label: `[${t.priority}] ${t.title}`, ok: false })),
      ...pendingCriticalNodes.value.map(n => ({ label: `[Critical Milestone] ${n.label}`, ok: false })),
      { label: 'Event classification and reasons have been updated', ok: true },
      { label: 'Collaborative task responsible persons have been confirmed', ok: true },
      { label: 'Dispatch critical milestones have been synced and recorded', ok: false },
    ]
    createDialog.value = true
  }

  function canSubmit () {
    const allPendingChecked = pendingP0P1Tasks.value.every(t => {
      const entry = draft.checklist.find(c => c.label.includes(t.title))
      return entry && entry.ok
    })
    const allNodesChecked = pendingCriticalNodes.value.every(n => {
      const entry = draft.checklist.find(c => c.label.includes(n.label))
      return entry && entry.ok
    })
    return allPendingChecked && allNodesChecked
  }

  function addChecklist () {
    draft.checklist.push({ label: '', ok: false })
  }

  function removeChecklist (idx) {
    draft.checklist.splice(idx, 1)
  }

  function submit () {
    if (creatingLog.value) return
    if (!canSubmit() && (pendingP0P1Tasks.value.length > 0 || pendingCriticalNodes.value.length > 0)) {
      store.error = 'Please confirm all P0/P1 pending tasks and critical milestones before submitting handover.'
      return
    }
    creatingLog.value = true
    store.addHandoverLog({
      title: draft.title,
      detail: draft.detail,
      from: draft.from,
      to: draft.to,
      checklist: draft.checklist.filter(i => String(i.label || '').trim()),
      summary: draft.summary,
    })

    if (store.error) {
      creatingLog.value = false
    } else {
      draft.title = ''
      draft.detail = ''
      draft.from = ''
      draft.to = ''
      setTimeout(() => {
        creatingLog.value = false
        createDialog.value = false
      }, 400)
    }
  }
</script>

<style scoped>
.ic-surface {
  border: 1px solid rgba(255, 255, 255, 0.07);
  background: rgba(12, 28, 48, 0.85);
  backdrop-filter: blur(20px);
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.4), inset 0 1px 0 rgba(255, 255, 255, 0.08);
  position: relative;
  overflow: hidden;
  transition: all 250ms ease;
}

.ic-surface::before {
  content: '';
  position: absolute;
  top: 0; left: 0; right: 0;
  height: 3px;
  background: linear-gradient(90deg, rgba(220, 38, 38, 0.95), rgba(255, 100, 100, 0.75), rgba(220, 38, 38, 0.95));
  opacity: 1;
}

.ic-surface:hover {
  box-shadow: 0 12px 44px rgba(0, 0, 0, 0.45), inset 0 1px 0 rgba(255, 255, 255, 0.1);
  border-color: rgba(255, 255, 255, 0.1);
}

.ic-title {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  font-weight: 900;
  letter-spacing: -0.02em;
  color: #f0f7ff;
  font-size: 1.05rem;
  padding-bottom: 4px;
  border-bottom: 1px solid rgba(255, 122, 24, 0.18);
}

.ic-sub {
  font-size: 0.84rem;
  font-weight: 600;
  color: rgba(220, 240, 255, 0.98);
  letter-spacing: 0.02em;
}

.shift-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.shift-title {
  font-weight: 900;
  letter-spacing: -0.02em;
  color: #f0f7ff;
}

.shift-chip {
  background: rgba(74, 222, 128, 0.2);
  border: 1px solid rgba(74, 222, 128, 0.4);
  color: rgba(74, 222, 128, 0.95);
}

.block-title {
  font-size: 0.76rem;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  font-weight: 900;
  color: rgba(215, 235, 255, 0.95);
}

.schedule {
  margin-top: 10px;
  display: grid;
  gap: 10px;
}

.schedule-item {
  border-radius: 18px;
  border: 1px solid rgba(255, 255, 255, 0.1);
  background: rgba(255, 255, 255, 0.07);
  padding: 14px 12px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  transition: all 200ms ease;
  position: relative;
  overflow: hidden;
}

.schedule-item::before {
  content: '';
  position: absolute;
  top: 0; left: 0;
  width: 4px;
  height: 100%;
  background: linear-gradient(180deg, rgba(255, 122, 24, 0.8), rgba(255, 80, 20, 0.6));
  opacity: 0;
  transition: opacity 200ms ease;
}

.schedule-item:hover {
  border-color: rgba(255, 122, 24, 0.4);
  background: rgba(255, 255, 255, 0.1);
  transform: translateY(-2px);
}

.schedule-item:hover::before {
  opacity: 1;
}

.schedule-item.active {
  border-color: rgba(255, 140, 60, 1) !important;
  box-shadow: 0 16px 50px rgba(255, 122, 24, 0.55), 0 0 40px rgba(255, 122, 24, 0.4);
  background: linear-gradient(135deg, rgba(255, 122, 24, 0.28) 0%, rgba(255, 80, 20, 0.15) 100%);
}

.schedule-item.active::before {
  opacity: 1;
  background: linear-gradient(180deg, rgba(255, 140, 60, 1), rgba(255, 100, 40, 0.8));
}

.s-name {
  font-weight: 900;
  color: #f0f7ff;
}

.status-chip {
  background: rgba(255, 255, 255, 0.1);
  border: 1px solid rgba(255, 255, 255, 0.18);
  color: rgba(220, 235, 255, 0.92);
}

.roster {
  margin-top: 10px;
  display: grid;
  gap: 10px;
}

.roster-item {
  border-radius: 18px;
  border: 1px solid rgba(255, 255, 255, 0.1);
  background: rgba(255, 255, 255, 0.07);
  padding: 12px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  transition: all 200ms ease;
}

.roster-item:hover {
  border-color: rgba(255, 122, 24, 0.35);
  background: rgba(255, 255, 255, 0.1);
  transform: translateX(4px);
}

.r-name {
  font-weight: 900;
  color: #f0f7ff;
}

.r-phone {
  font-variant-numeric: tabular-nums;
  color: rgba(220, 235, 255, 0.88);
  font-weight: 800;
}

.actions {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}

.actions .v-btn {
  min-height: 44px;
  font-weight: 700;
  transition: all 200ms ease;
}

.actions .v-btn:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 20px rgba(255, 122, 24, 0.3);
}

.actions .v-btn:focus-visible {
  outline: 2px solid rgba(255, 180, 100, 0.95);
  outline-offset: 3px;
  box-shadow: 0 0 0 6px rgba(255, 140, 40, 0.3);
}

.log-list {
  margin-top: 12px;
  display: grid;
  gap: 12px;
}

.log {
  border: 1px solid rgba(255, 255, 255, 0.1);
  background: rgba(255, 255, 255, 0.07);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.18);
  transition: all 200ms ease;
  position: relative;
  overflow: hidden;
}

.log::before {
  content: '';
  position: absolute;
  top: 0; left: 0;
  width: 4px;
  height: 100%;
  background: linear-gradient(180deg, rgba(255, 122, 24, 0.8), rgba(255, 80, 20, 0.6));
  opacity: 0;
  transition: opacity 200ms ease;
}

.log:hover {
  border-color: rgba(255, 122, 24, 0.35);
  background: rgba(255, 255, 255, 0.1);
  transform: translateY(-2px);
  box-shadow: 0 12px 36px rgba(0, 0, 0, 0.3);
}

.log:hover::before {
  opacity: 1;
}

.log-top {
  display: flex;
  justify-content: space-between;
  gap: 12px;
}

.log-title {
  font-weight: 900;
  color: #f0f7ff;
  letter-spacing: -0.01em;
}

.log-time {
  color: rgba(200, 215, 232, 0.78);
  font-weight: 800;
}

.log-detail {
  margin-top: 10px;
  color: rgba(220, 235, 255, 0.82);
  line-height: 1.55;
}

.checklist {
  margin-top: 12px;
}

.checks {
  margin-top: 10px;
  display: grid;
  gap: 10px;
}

.check {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  gap: 10px;
  align-items: start;
  padding: 10px 12px;
  border-radius: 16px;
  border: 1px solid rgba(255, 255, 255, 0.1);
  background: rgba(255, 255, 255, 0.06);
  transition: all 200ms ease;
}

.check:hover {
  border-color: rgba(255, 122, 24, 0.35);
  background: rgba(255, 255, 255, 0.1);
}

.check.edit {
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: center;
}

.check-label {
  color: rgba(220, 235, 255, 0.85);
  line-height: 1.45;
  font-weight: 700;
}

.check-label.ok {
  color: rgba(74, 222, 128, 0.95);
  text-shadow: 0 0 12px rgba(74, 222, 128, 0.3);
}

.empty {
  padding: 12px;
  border-radius: 18px;
  border: 1px dashed rgba(255, 122, 24, 0.3);
  color: rgba(220, 235, 255, 0.82);
  text-align: center;
  font-weight: 600;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  padding: 24px 16px;
  background: linear-gradient(180deg, rgba(255, 122, 24, 0.06), rgba(255, 255, 255, 0.02));
}

.empty-icon {
  width: 44px;
  height: 44px;
  border-radius: 50%;
  background: rgba(255, 122, 24, 0.12);
  border: 1px solid rgba(255, 122, 24, 0.25);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.1rem;
  opacity: 0.8;
  color: rgba(255, 160, 100, 0.85);
}

.empty-hint {
  font-size: 0.82rem;
  color: rgba(195, 210, 230, 0.7);
  font-weight: 500;
}

.muted {
  color: rgba(200, 215, 232, 0.92);
}

.spacer {
  height: 12px;
}

.dialog-title {
  font-weight: 900;
  color: #f0f7ff;
}

.dialog-actions {
  padding: 10px 14px 14px;
}

.dialog-actions .v-btn {
  min-height: 44px;
  font-weight: 700;
  transition: all 200ms ease;
}

.dialog-actions .v-btn:hover {
  transform: translateY(-2px);
}

.dialog-actions .v-btn:focus-visible {
  outline: 2px solid rgba(255, 180, 100, 0.95);
  outline-offset: 3px;
  box-shadow: 0 0 0 6px rgba(255, 140, 40, 0.3);
}

/* Dark dialog */
:deep(.v-dialog .v-card) {
  background: rgba(12, 28, 48, 0.98) !important;
  border: 1px solid rgba(255, 255, 255, 0.1);
}

:deep(.v-dialog .v-card-title) {
  color: #f0f7ff !important;
}

:deep(.v-dialog .v-card-text) {
  color: rgba(220, 235, 255, 0.88) !important;
}

:deep(.v-dialog .v-field) {
  background: rgba(6, 19, 33, 0.65) !important;
  border-color: rgba(255, 255, 255, 0.1) !important;
}

:deep(.v-dialog .v-field__input) {
  color: rgba(240, 247, 255, 0.95) !important;
}

:deep(.v-dialog .v-label) {
  color: rgba(195, 208, 222, 0.78) !important;
}

/* Dark inputs */
:deep(.v-field) {
  background: rgba(6, 19, 33, 0.65) !important;
  border-radius: 14px;
  border-color: rgba(255, 255, 255, 0.1) !important;
}

:deep(.v-field__input) {
  color: rgba(240, 247, 255, 0.95) !important;
}

:deep(.v-label) {
  color: rgba(195, 208, 222, 0.78) !important;
}

.mandatory-alert {
  padding: 14px 16px;
  border-radius: 12px;
  background: rgba(220, 38, 38, 0.12);
  border: 1px solid rgba(220, 38, 38, 0.35);
  color: #ffa0a0;
  font-size: 0.84rem;
  font-weight: 600;
}
.mandatory-list {
  margin-top: 10px;
  display: grid;
  gap: 6px;
}
.mandatory-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 10px;
  border-radius: 8px;
  background: rgba(255,255,255,0.06);
  font-size: 0.8rem;
  font-weight: 500;
  color: #f0f7ff;
}
.critical-badge {
  font-size: 0.65rem;
  padding: 2px 8px;
  border-radius: 999px;
  background: rgba(255,122,24,0.7);
  color: #fff;
  font-weight: 700;
}
.summary-card {
  padding: 14px 16px;
  border-radius: 12px;
  background: rgba(255,255,255,0.05);
  border: 1px solid rgba(255,255,255,0.1);
}
.summary-title {
  font-weight: 900;
  font-size: 0.76rem;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: rgba(215, 235, 255, 0.95);
  margin-bottom: 12px;
}
.summary-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 12px;
}
.summary-stat {
  text-align: center;
  padding: 10px;
  border-radius: 8px;
  background: rgba(255,255,255,0.04);
}
.summary-stat--wide {
  grid-column: span 3;
  text-align: left;
}
.summary-value {
  font-size: 1.8rem;
  font-weight: 900;
  color: #ffd493;
}
.summary-label {
  font-size: 0.72rem;
  color: #8a9fb5;
  margin-top: 4px;
}
.summary-detail {
  font-size: 0.82rem;
  color: #c8ddf0;
  margin-top: 4px;
  line-height: 1.5;
}
@media (max-width: 768px) {
  .shifts-layout { grid-template-columns: 1fr; }
  .shifts-schedule { grid-template-columns: 1fr; }
  .shifts-handover__list { grid-template-columns: 1fr; }
  .summary-stats { grid-template-columns: 1fr; }
  .summary-stat--wide { grid-column: span 1; }
  .handover-card { padding: 10px; }
  .handover-card__title { font-size: 13px; }
  .handover-card__desc { font-size: 11px; }
  .checklist { grid-template-columns: 1fr; }
}
@media (max-width: 375px) {
  .shifts-schedule { grid-template-columns: 1fr; }
  .handover-card { padding: 8px; }
  .handover-card__title { font-size: 12px; }
  .handover-card__desc { font-size: 10px; }
  .summary-value { font-size: 1.4rem; }
  .summary-label { font-size: 10px; }
}
</style>
