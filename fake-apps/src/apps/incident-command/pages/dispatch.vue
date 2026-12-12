<template>
  <IncidentCommandShell title="Dispatch · Critical Milestone Timeline">
    <v-row dense>
      <v-col cols="12" lg="7">
        <v-card class="ic-surface" rounded="xl">
          <v-card-title class="ic-title">
            Timeline
            <span class="ic-sub">Record expected and actual times, support quick completion for critical milestones</span>
          </v-card-title>
          <v-card-text>
            <div v-if="nodes.length === 0" class="empty">
              <div class="empty-icon">&#9776;</div>
              <div>No dispatch nodes configured for current event</div>
              <div class="empty-hint">Please add dispatch node configuration in demo data</div>
            </div>

            <v-timeline
              v-else
              align="start"
              class="ic-timeline"
              density="compact"
              side="end"
            >
              <v-timeline-item
                v-for="node in nodes"
                :key="node.id"
                :dot-color="dotColor(node)"
                size="small"
              >
                <template #opposite>
                  <div class="time-box">
                    <div class="t-exp">Expected {{ node.expectedAt }}</div>
                    <div class="t-act" :class="{ done: !!String(node.actualAt || '').trim() }">
                      Actual {{ node.actualAt || 'Not recorded' }}
                    </div>
                  </div>
                </template>

                <v-card class="node-card" rounded="xl">
                  <v-card-text>
                    <div class="node-top">
                      <div class="node-title">
                        <span class="name">{{ node.label }}</span>
                        <v-chip
                          v-if="node.critical"
                          class="critical-chip"
                          size="x-small"
                          variant="flat"
                        >
                          Critical
                        </v-chip>
                        <span v-if="getNodeDeviation(node)?.deviationPct > 20" class="deviation-badge deviation-overdue">Delayed {{ getNodeDeviation(node).deviationPct.toFixed(0) }}%</span>
                        <span v-else-if="getNodeDeviation(node) && getNodeDeviation(node).deviation > 0" class="deviation-badge deviation-warn">+{{ getNodeDeviation(node).deviation }}min</span>
                      </div>
                      <v-chip
                        class="status-chip"
                        :class="statusTone(node)"
                        size="x-small"
                        variant="flat"
                      >
                        {{ statusText(node) }}
                      </v-chip>
                    </div>

                    <div v-if="!areDependenciesMet(node)" class="dep-warning">
                      ⚠ Previous node not completed: {{ getUnmetDeps(node).map(d => d.label).join(', ') }}
                    </div>

                    <div class="node-note">
                      {{ node.note || 'No notes' }}
                    </div>

                    <div class="node-actions">
                      <v-btn
                        color="warning"
                        :disabled="!!String(node.actualAt || '').trim() || markingNodeId === node.id || !areDependenciesMet(node)"
                        :loading="markingNodeId === node.id"
                        min-height="48"
                        size="small"
                        variant="flat"
                        @click="handleMarkDone(node.id)"
                      >
                        {{ !areDependenciesMet(node) ? 'Prerequisite incomplete' : 'Mark Complete' }}
                      </v-btn>

                      <v-btn
                        min-height="48"
                        size="small"
                        variant="tonal"
                        @click="openNote(node)"
                      >
                        Edit Note
                      </v-btn>
                    </div>
                  </v-card-text>
                </v-card>
              </v-timeline-item>
            </v-timeline>
          </v-card-text>
        </v-card>
      </v-col>

      <v-col cols="12" lg="5">
        <v-card class="ic-surface" rounded="xl">
          <v-card-title class="ic-title">
            Dispatch Summary
            <span class="ic-sub">Critical milestone progress and risk alerts</span>
          </v-card-title>
          <v-card-text>
            <div class="summary">
              <div class="summary-head">
                <div class="evt-name">{{ store.selectedEvent?.title || '-' }}</div>
                <SeverityPill v-if="store.selectedEvent" :level="store.selectedEvent.currentGrade" />
              </div>
              <div class="muted mt-2">{{ store.selectedEvent?.summary || '-' }}</div>

              <v-divider class="my-4" />

              <div class="stat-grid">
                <div class="stat">
                  <span>Total Nodes</span>
                  <strong>{{ nodes.length }}</strong>
                </div>
                <div class="stat">
                  <span>Recorded</span>
                  <strong>{{ doneCount }}</strong>
                </div>
                <div class="stat">
                  <span>Critical Nodes</span>
                  <strong>{{ criticalDone }}/{{ criticalTotal }}</strong>
                </div>
                <div class="stat">
                  <span>Risk Alert</span>
                  <strong :class="{ warn: store.hasCriticalDispatchPending }">
                    {{ store.hasCriticalDispatchPending ? 'Critical not closed' : 'Controllable' }}
                  </strong>
                </div>
              </div>

              <div class="hint-card">
                <div class="hint-title">Recommended Recording Order</div>
                <div class="hint-body">
                  First complete the "actual time" for critical milestones, then backfill the evidence source in the notes. This makes it easier to explain "what was done and how far it got" during handover.
                </div>
              </div>

              <div class="quick">
                <div class="quick-title">Incomplete Critical Milestones</div>
                <div v-if="criticalPending.length > 0" class="quick-list">
                  <div v-for="n in criticalPending" :key="n.id" class="quick-item">
                    <div class="q-name">{{ n.label }}</div>
                    <div class="q-meta muted">Expected {{ n.expectedAt }}</div>
                    <v-btn
                      color="warning"
                      :loading="markingNodeId === n.id"
                      min-height="48"
                      size="small"
                      variant="flat"
                      @click="handleMarkDone(n.id)"
                    >Mark Complete</v-btn>
                  </div>
                </div>
                <div v-else class="empty">
                  <div class="empty-icon">&#10003;</div>
                  <div>No incomplete critical milestones</div>
                  <div class="empty-hint">All critical milestones have been recorded, view details in the timeline</div>
                </div>
              </div>
            </div>
          </v-card-text>
        </v-card>
      </v-col>
    </v-row>

    <v-dialog v-model="noteDialog" max-width="720">
      <v-card rounded="xl">
        <v-card-title class="dialog-title">Edit Node Note</v-card-title>
        <v-card-text>
          <div class="dialog-sub muted">{{ activeNode?.label || '-' }}</div>
          <v-textarea
            v-model="noteDraft"
            hide-details
            placeholder="Clearly state: on-site/system feedback, evidence source, next action."
            rows="5"
            variant="outlined"
          />
        </v-card-text>
        <v-card-actions class="dialog-actions">
          <v-spacer />
          <v-btn min-height="48" variant="tonal" @click="noteDialog = false">Cancel</v-btn>
          <v-btn
            color="warning"
            :loading="savingNote"
            min-height="48"
            variant="flat"
            @click="saveNote()"
          >Save</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </IncidentCommandShell>
</template>

<script setup>
  import { computed, onMounted, ref } from 'vue'
  import { useIncidentCommandStore } from '@/apps/incident-command/stores/incidentCommand'

  const store = useIncidentCommandStore()

  onMounted(() => {
    store.emitViewEvent('view_dispatch')
  })

  const nodes = computed(() => store.selectedDispatchNodes)
  const doneCount = computed(() => nodes.value.filter(n => String(n.actualAt || '').trim()).length)
  const criticalNodes = computed(() => nodes.value.filter(n => n.critical))
  const criticalTotal = computed(() => criticalNodes.value.length)
  const criticalDone = computed(() => criticalNodes.value.filter(n => String(n.actualAt || '').trim()).length)
  const criticalPending = computed(() => criticalNodes.value.filter(n => !String(n.actualAt || '').trim()))

  const noteDialog = ref(false)
  const activeNodeId = ref('')
  const noteDraft = ref('')
  const markingNodeId = ref(null)
  const savingNote = ref(false)

  const activeNode = computed(() => nodes.value.find(n => n.id === activeNodeId.value) || null)

  function handleMarkDone (nodeId) {
    if (markingNodeId.value) return
    markingNodeId.value = nodeId
    store.markDispatchNodeDone(nodeId)
    setTimeout(() => {
      markingNodeId.value = null
    }, 500)
  }

  function dotColor (node) {
    if (String(node.actualAt || '').trim()) return 'success'
    if (node.critical) return 'warning'
    return 'grey'
  }

  function statusText (node) {
    return String(node.actualAt || '').trim() ? 'Recorded' : (node.critical ? 'Pending (Critical)' : 'Pending')
  }

  function statusTone (node) {
    if (String(node.actualAt || '').trim()) return 'tone-done'
    if (node.critical) return 'tone-critical'
    return 'tone-pending'
  }

  function openNote (node) {
    activeNodeId.value = node.id
    noteDraft.value = String(node.note || '')
    noteDialog.value = true
  }

  function saveNote () {
    if (!activeNode.value || savingNote.value) return
    savingNote.value = true
    store.updateDispatchNodeNote(activeNode.value.id, noteDraft.value)
    setTimeout(() => {
      savingNote.value = false
      noteDialog.value = false
    }, 400)
  }

  function getNodeDeviation (node) {
    return store.getTaskDeviation(node)
  }

  function areDependenciesMet (node) {
    const plan = store.selectedDispatchPlan
    if (!plan) return true
    return store.areNodeDependenciesMet(node, plan)
  }

  function getUnmetDeps (node) {
    const plan = store.selectedDispatchPlan
    if (!plan || !node.dependencies) return []
    return node.dependencies
      .map(depId => plan.nodes.find(n => n.id === depId))
      .filter(n => n && !String(n.actualAt || '').trim())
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

.ic-timeline :deep(.v-timeline-divider__dot) {
  box-shadow: 0 0 0 6px rgba(255, 122, 24, 0.12);
}

.ic-timeline :deep(.v-timeline-item__body) {
  padding-top: 4px;
}

.time-box {
  padding-top: 8px;
  text-align: right;
  min-width: 120px;
}

.t-exp {
  font-size: 0.8rem;
  color: rgba(195, 210, 230, 0.78);
}

.t-act {
  margin-top: 4px;
  font-weight: 900;
  color: rgba(220, 235, 255, 0.88);
}

.t-act.done {
  color: rgba(74, 222, 128, 0.95);
  text-shadow: 0 0 16px rgba(74, 222, 128, 0.4);
}

.node-card {
  border: 1px solid rgba(255, 255, 255, 0.1);
  background: rgba(255, 255, 255, 0.07);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.18), inset 0 1px 0 rgba(255, 255, 255, 0.06);
  transition: all 250ms ease;
  position: relative;
  overflow: hidden;
}

.node-card:hover {
  border-color: rgba(255, 122, 24, 0.4);
  box-shadow: 0 12px 36px rgba(0, 0, 0, 0.35), 0 0 20px rgba(255, 122, 24, 0.15);
  transform: translateY(-2px);
}

.node-card::before {
  content: '';
  position: absolute;
  top: 0; left: 0;
  width: 4px;
  height: 100%;
  background: linear-gradient(180deg, rgba(255, 122, 24, 0.8), rgba(255, 80, 20, 0.6));
  opacity: 0;
  transition: opacity 200ms ease;
}

.node-card:hover::before {
  opacity: 1;
}

.node-top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}

.node-title {
  display: flex;
  align-items: center;
  gap: 10px;
}

.node-title .name {
  font-weight: 900;
  color: #f0f7ff;
  letter-spacing: -0.01em;
}

.critical-chip {
  background: rgba(220, 38, 38, 0.25);
  border: 1px solid rgba(220, 38, 38, 0.5);
  color: #ffa0a0;
}

.status-chip {
  border: 1px solid rgba(255, 255, 255, 0.1);
}

.tone-done {
  background: rgba(74, 222, 128, 0.18);
  color: rgba(74, 222, 128, 0.95);
  border-color: rgba(74, 222, 128, 0.35);
}

.tone-critical {
  background: rgba(220, 38, 38, 0.25);
  color: #ffa0a0;
  border-color: rgba(220, 38, 38, 0.5);
}

.tone-pending {
  background: rgba(255, 255, 255, 0.1);
  color: rgba(200, 215, 232, 0.92);
  border-color: rgba(255, 255, 255, 0.15);
}

.node-note {
  margin-top: 10px;
  line-height: 1.55;
  color: rgba(220, 235, 255, 0.82);
}

.node-actions {
  margin-top: 12px;
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}

.node-actions .v-btn {
  min-height: 44px;
  font-weight: 700;
  transition: all 200ms ease;
}

.node-actions .v-btn:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 20px rgba(255, 122, 24, 0.3);
}

.node-actions .v-btn:focus-visible {
  outline: 2px solid rgba(255, 180, 100, 0.95);
  outline-offset: 3px;
  box-shadow: 0 0 0 6px rgba(255, 140, 40, 0.3);
}

.summary-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}

.evt-name {
  font-weight: 900;
  color: #f0f7ff;
  letter-spacing: -0.02em;
}

.stat-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.stat {
  padding: 14px 12px;
  border-radius: 18px;
  border: 1px solid rgba(255, 255, 255, 0.1);
  background: rgba(255, 255, 255, 0.08);
  box-shadow: 0 6px 24px rgba(0, 0, 0, 0.3), 0 0 36px rgba(255, 122, 24, 0.08);
  position: relative;
  overflow: hidden;
  transition: all 250ms ease;
}

.stat::before {
  content: '';
  position: absolute;
  top: 0; left: 0; right: 0;
  height: 3px;
  background: linear-gradient(90deg, rgba(255, 122, 24, 0.8), rgba(255, 122, 24, 0.4), rgba(255, 122, 24, 0.8));
  opacity: 0;
  transition: opacity 250ms ease;
}

.stat:hover::before {
  opacity: 1;
}

.stat:hover {
  border-color: rgba(255, 122, 24, 0.4);
  transform: translateY(-4px) scale(1.01);
  box-shadow: 0 12px 40px rgba(0, 0, 0, 0.4), 0 0 24px rgba(255, 122, 24, 0.2);
}

.stat span {
  display: block;
  font-size: 0.76rem;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: rgba(215, 235, 255, 0.95);
  font-weight: 800;
}

.stat strong {
  display: block;
  margin-top: 6px;
  font-size: 1.4rem;
  font-weight: 900;
  color: #f0f7ff;
  letter-spacing: -0.02em;
  text-shadow: 0 0 24px rgba(255, 122, 24, 0.35);
}

.stat strong.warn {
  color: rgba(255, 120, 120, 0.95);
  text-shadow: 0 0 24px rgba(255, 80, 80, 0.5);
}

.hint-card {
  margin-top: 14px;
  border-radius: 18px;
  padding: 14px;
  border: 1px solid rgba(255, 122, 24, 0.3);
  background: linear-gradient(135deg, rgba(255, 122, 24, 0.12), rgba(6, 19, 33, 0.05));
  position: relative;
  overflow: hidden;
}

.hint-card::before {
  content: '';
  position: absolute;
  top: 0; left: 0;
  width: 4px;
  height: 100%;
  background: linear-gradient(180deg, rgba(255, 122, 24, 0.9), rgba(255, 80, 20, 0.6));
}

.hint-title {
  font-weight: 900;
  color: #ffd4b0;
  padding-left: 10px;
}

.hint-body {
  margin-top: 8px;
  line-height: 1.55;
  color: rgba(220, 235, 255, 0.85);
  padding-left: 10px;
}

.quick {
  margin-top: 14px;
}

.quick-title {
  font-weight: 900;
  color: #f0f7ff;
  padding-left: 10px;
  border-left: 3px solid rgba(255, 122, 24, 0.85);
  display: flex;
  align-items: center;
  gap: 10px;
}

.quick-list {
  margin-top: 10px;
  display: grid;
  gap: 10px;
}

.quick-item {
  padding: 14px 12px;
  border-radius: 18px;
  border: 1px solid rgba(255, 255, 255, 0.1);
  background: rgba(255, 255, 255, 0.07);
  display: grid;
  gap: 8px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.18);
  transition: all 250ms ease;
  position: relative;
  overflow: hidden;
}

.quick-item::before {
  content: '';
  position: absolute;
  top: 0; left: 0;
  width: 4px;
  height: 100%;
  background: linear-gradient(180deg, rgba(220, 38, 38, 0.9), rgba(140, 15, 15, 0.95));
  box-shadow: 0 0 16px rgba(220, 38, 38, 0.7);
}

.quick-item:hover {
  border-color: rgba(220, 38, 38, 0.55);
  background: rgba(220, 38, 38, 0.1);
  transform: translateY(-3px);
  box-shadow: 0 14px 36px rgba(220, 38, 38, 0.28);
}

.quick-item .v-btn {
  min-height: 44px;
  font-weight: 700;
  transition: all 200ms ease;
}

.quick-item .v-btn:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 24px rgba(220, 60, 30, 0.45);
}

.quick-item .v-btn:focus-visible {
  outline: 2px solid rgba(255, 180, 100, 0.95);
  outline-offset: 3px;
  box-shadow: 0 0 0 6px rgba(255, 140, 40, 0.3);
}

.q-name {
  font-weight: 900;
  color: #f0f7ff;
  padding-left: 10px;
}

.q-meta {
  padding-left: 10px;
}

.muted {
  color: rgba(200, 215, 232, 0.92);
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

.dialog-title {
  font-weight: 900;
  color: #f0f7ff;
}

.dialog-sub {
  margin-bottom: 10px;
  color: rgba(200, 215, 232, 0.92);
}

.dialog-actions {
  padding: 10px 14px 14px;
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

:deep(.v-dialog .v-textarea .v-field) {
  border-color: rgba(255, 255, 255, 0.1) !important;
}

.deviation-badge {
  font-size: 0.7rem;
  padding: 2px 8px;
  border-radius: 999px;
  font-weight: 700;
}
.deviation-overdue {
  background: rgba(220, 38, 38, 0.85);
  color: #fff;
  border: 1px solid rgba(255, 80, 80, 0.5);
  animation: badgePulse 1.5s ease-in-out infinite;
}
.deviation-warn {
  background: rgba(255, 152, 0, 0.7);
  color: #fff;
  border: 1px solid rgba(255, 180, 60, 0.4);
}
@keyframes badgePulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.7; }
}

.dep-warning {
  margin-top: 8px;
  padding: 8px 12px;
  border-radius: 8px;
  background: rgba(255, 193, 7, 0.12);
  border: 1px solid rgba(255, 193, 7, 0.3);
  color: #ffd54f;
  font-size: 0.8rem;
  font-weight: 600;
}

.node-card.dep-blocked {
  opacity: 0.6;
  border-color: rgba(255, 193, 7, 0.2);
}
@media (max-width: 768px) {
  .dispatch-layout { grid-template-columns: 1fr; }
  .dispatch-summary__stats { grid-template-columns: 1fr; }
  .dispatch-summary__key-nodes { grid-template-columns: 1fr; }
  .dispatch-summary__risk { display: none; }
  .dispatch-timeline__node { flex-direction: column; align-items: flex-start; }
  .dispatch-timeline__time { width: 100%; text-align: left; margin-bottom: 4px; }
  .node-actions { flex-direction: column; gap: 4px; }
}
@media (max-width: 375px) {
  .dispatch-summary__stats { grid-template-columns: 1fr; }
  .dispatch-summary__stat { padding: 8px; }
  .dispatch-summary__value { font-size: 18px; }
  .dispatch-summary__label { font-size: 10px; }
}
</style>
