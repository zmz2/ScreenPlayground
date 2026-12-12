<template>
  <LabTraceShell
    eyebrow="Lab Trace"
    :metrics="store.dashboardKpis"
    :session-label="store.sessionTag || 'LAB-TRACE'"
    :session-note="sessionNote"
    subtitle="Apply, Approve, Execute, Witness, Record - five steps with role separation for traceability and auditability."
    :tabs="tabs"
    title="Destruction Closure"
  >
    <template #left>
      <LabTraceSamplePool />
    </template>

    <template #right>
      <div class="right-stack" data-testid="lab-trace-destruction-right">
        <v-skeleton-loader v-if="store.loading && !store.sessionActive" type="article, list-item-three-line" />

        <template v-else>
          <div v-if="selectedSample" class="top-stack">
            <LabTraceSampleSummaryCard :sample="selectedSample" />
            <LabTraceChainTimeline :items="store.selectedSampleTimeline" />
          </div>

          <section class="grid">
            <v-card class="panel" data-testid="lab-trace-destruction-queue" elevation="0">
              <v-card-title class="d-flex align-center justify-space-between flex-wrap gap-2">
                <div>
                  <div class="kicker">Destruction Queue</div>
                  <div class="text-subtitle-1 font-weight-bold mt-1">{{ store.destructionStats.pending }} Pending</div>
                </div>
              </v-card-title>

              <v-card-text class="pt-0">
                <v-chip-group
                  :model-value="store.destructionFilter"
                  selected-class="bg-primary text-white"
                  @update:model-value="store.setDestructionFilter"
                >
                  <v-chip value="all">All</v-chip>
                  <v-chip value="pending">In Progress</v-chip>
                  <v-chip value="done">Recorded</v-chip>
                </v-chip-group>

                <div class="list mt-3">
                  <div v-if="store.filteredDestructions.length === 0" class="empty">No destruction requests yet.</div>
                  <article
                    v-for="entry in store.filteredDestructions"
                    :key="entry.id"
                    class="item"
                    :class="{ active: entry.id === store.selectedDestructionId }"
                    @click="store.selectDestruction(entry.id)"
                  >
                    <div class="item-top">
                      <strong>{{ entry.sampleCode }}</strong>
                      <span class="chip" :class="destructionTone(entry)">{{ entry.status }}</span>
                    </div>
                    <div class="muted mt-1">Applied by: {{ entry.applicant || 'Not registered' }} · {{ entry.createdAt }}</div>
                    <div class="reason">{{ entry.reason }}</div>
                  </article>
                </div>

                <v-divider class="my-4" />

                <div class="section-head">
                  <div class="text-subtitle-2 font-weight-bold">Create Request from Sample</div>
                  <div class="text-body-2 text-medium-emphasis mt-1">Only samples in Storage/Invalid status can apply for destruction.</div>
                </div>

                <v-alert v-if="createBlockedReason" class="mt-3" type="warning" variant="tonal">
                  {{ createBlockedReason }}
                </v-alert>

                <template v-else>
                  <v-text-field
                    v-model="create.applicant"
                    class="mt-3"
                    density="compact"
                    hide-details
                    label="Applicant"
                  />
                  <v-textarea
                    v-model="create.reason"
                    auto-grow
                    class="mt-2"
                    density="compact"
                    hide-details
                    label="Application Reason"
                    rows="2"
                  />
                  <v-btn
                    block
                    class="mt-3"
                    color="primary"
                    :disabled="!create.applicant.trim() || !create.reason.trim() || createLoading"
                    :loading="createLoading"
                    variant="tonal"
                    @click="submitCreate"
                  >
                    <template v-if="createLoading">Creating...</template>
                    <template v-else>Create Destruction Request</template>
                  </v-btn>
                </template>
              </v-card-text>
            </v-card>

            <v-card class="panel" data-testid="lab-trace-destruction-steps" elevation="0">
              <v-card-title class="d-flex align-center justify-space-between flex-wrap gap-2">
                <div>
                  <div class="kicker">Closed-loop Execution</div>
                  <div class="text-subtitle-1 font-weight-bold mt-1">
                    {{ selectedDestruction ? selectedDestruction.sampleCode : 'Select a request first' }}
                  </div>
                </div>
                <div class="text-caption text-medium-emphasis">Role Separation: Subsequent roles must not duplicate previous ones</div>
              </v-card-title>

              <v-card-text class="pt-0">
                <div v-if="!selectedDestruction" class="empty">
                  <div class="empty-icon">
                    <svg
                      fill="none"
                      height="28"
                      stroke="currentColor"
                      stroke-width="1.5"
                      viewBox="0 0 24 24"
                      width="28"
                    >
                      <path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                    </svg>
                  </div>
                  <p>Please select a destruction request from the left</p>
                  <p class="empty-hint">Or initiate a new destruction process from "Create Request from Sample" below</p>
                </div>

                <template v-else>
                  <div aria-label="destruction stepper" class="stepper">
                    <div v-for="step in steps" :key="step.id" class="step" :class="stepState(step.id)">
                      <div class="badge">{{ step.label }}</div>
                      <div class="small">{{ stepHint(step.id) }}</div>
                    </div>
                  </div>

                  <v-divider class="my-4" />

                  <div class="roles">
                    <div class="kv"><span>Apply</span><strong>{{ selectedDestruction.applicant || 'Not registered' }}</strong></div>
                    <div class="kv"><span>Approve</span><strong>{{ selectedDestruction.approver || 'Incomplete' }}</strong></div>
                    <div class="kv"><span>Execute</span><strong>{{ selectedDestruction.executor || 'Incomplete' }}</strong></div>
                    <div class="kv"><span>Witness</span><strong>{{ selectedDestruction.witness || 'Incomplete' }}</strong></div>
                    <div class="kv"><span>Record</span><strong>{{ selectedDestruction.recorder || 'Incomplete' }}</strong></div>
                  </div>

                  <div class="mt-4 form-stack">
                    <v-alert v-if="store.error" type="error" variant="tonal">{{ store.error }}</v-alert>

                    <v-card class="mini" elevation="0">
                      <v-card-title class="text-subtitle-2 font-weight-bold">Approval</v-card-title>
                      <v-card-text class="pt-0">
                        <v-text-field v-model="people.approver" density="compact" hide-details label="Approver" />
                        <v-btn
                          class="mt-2"
                          color="primary"
                          :disabled="!people.approver.trim() || stepLoading.approval"
                          :loading="stepLoading.approval"
                          variant="tonal"
                          @click="apply('approval', people.approver)"
                        >
                          <template v-if="stepLoading.approval">Approving...</template>
                          <template v-else>Complete Approval</template>
                        </v-btn>
                      </v-card-text>
                    </v-card>

                    <v-card class="mini" elevation="0">
                      <v-card-title class="text-subtitle-2 font-weight-bold">Execute Destruction</v-card-title>
                      <v-card-text class="pt-0">
                        <v-text-field v-model="people.executor" density="compact" hide-details label="Executor" />
                        <v-btn
                          class="mt-2"
                          color="error"
                          :disabled="!people.executor.trim() || stepLoading.execute"
                          :loading="stepLoading.execute"
                          variant="tonal"
                          @click="apply('execute', people.executor)"
                        >
                          <template v-if="stepLoading.execute">Executing...</template>
                          <template v-else>Record Execution</template>
                        </v-btn>
                      </v-card-text>
                    </v-card>

                    <v-card class="mini" elevation="0">
                      <v-card-title class="text-subtitle-2 font-weight-bold">Witness</v-card-title>
                      <v-card-text class="pt-0">
                        <v-text-field v-model="people.witness" density="compact" hide-details label="Witness" />
                        <v-btn
                          class="mt-2"
                          color="primary"
                          :disabled="!people.witness.trim() || stepLoading.witness"
                          :loading="stepLoading.witness"
                          variant="tonal"
                          @click="apply('witness', people.witness)"
                        >
                          <template v-if="stepLoading.witness">Witnessing...</template>
                          <template v-else>Complete Witness</template>
                        </v-btn>
                      </v-card-text>
                    </v-card>

                    <v-card class="mini" elevation="0">
                      <v-card-title class="text-subtitle-2 font-weight-bold">Archive Record</v-card-title>
                      <v-card-text class="pt-0">
                        <v-text-field v-model="people.recorder" density="compact" hide-details label="Recorder" />
                        <v-textarea
                          v-model="people.note"
                          auto-grow
                          class="mt-2"
                          density="compact"
                          hide-details
                          label="Record Note (optional)"
                          rows="2"
                        />
                        <v-btn
                          class="mt-2"
                          color="primary"
                          :disabled="!people.recorder.trim() || stepLoading.record"
                          :loading="stepLoading.record"
                          variant="tonal"
                          @click="apply('record', people.recorder, people.note)"
                        >
                          <template v-if="stepLoading.record">Archiving...</template>
                          <template v-else>Archive and Close</template>
                        </v-btn>
                      </v-card-text>
                    </v-card>
                  </div>
                </template>
              </v-card-text>
            </v-card>
          </section>
        </template>
      </div>
    </template>
  </LabTraceShell>
</template>

<script setup>
  import { computed, onMounted, reactive, ref } from 'vue'
  import LabTraceChainTimeline from '@/apps/lab-trace/components/LabTraceChainTimeline.vue'
  import LabTraceSamplePool from '@/apps/lab-trace/components/LabTraceSamplePool.vue'
  import LabTraceSampleSummaryCard from '@/apps/lab-trace/components/LabTraceSampleSummaryCard.vue'
  import LabTraceShell from '@/apps/lab-trace/components/LabTraceShell.vue'
  import { destructionSteps, useLabTraceStore } from '@/apps/lab-trace/stores/labTrace'

  const store = useLabTraceStore()

  const tabs = [
    { path: '/apps/lab-trace', label: 'Sample Pool', hint: 'Nodes & Handoff' },
    { path: '/apps/lab-trace/batch', label: 'Batch', hint: 'Detection & QC' },
    { path: '/apps/lab-trace/review', label: 'Review', hint: 'Anomaly Actions' },
    { path: '/apps/lab-trace/destruction', label: 'Destruction', hint: 'Closed-loop Archive' },
  ]

  const sessionNote = computed(() => {
    if (!store.sessionActive) return 'Loading local mock data...'
    return store.restoredCount ? `Restored ${store.restoredCount} times from cache.` : 'Local mock data loaded.'
  })

  const selectedSample = computed(() => store.selectedSample)
  const selectedDestruction = computed(() => store.selectedDestruction)

  const steps = destructionSteps.map((label, idx) => ({
    id: ['apply', 'approval', 'execute', 'witness', 'record'][idx] || `s${idx}`,
    label,
  }))

  const create = reactive({
    applicant: '',
    reason: '',
  })
  const createLoading = ref(false)

  const people = reactive({
    approver: '',
    executor: '',
    witness: '',
    recorder: '',
    note: '',
  })
  const stepLoading = reactive({
    approval: false,
    execute: false,
    witness: false,
    record: false,
  })

  const createBlockedReason = computed(() => {
    const sample = selectedSample.value
    if (!sample) return 'Please select a sample from the left first.'
    if (!['Store', 'Destroy'].includes(sample.stage)) return 'Current sample is not in Storage/Destruction stage, cannot apply for destruction.'
    if (sample.destructionStatus && sample.destructionStatus !== 'Not Applied' && sample.destructionStatus !== 'Pending Application') return 'This sample already has a destruction request in progress.'
    return ''
  })

  onMounted(async () => {
    if (!store.sessionActive && !store.loading) {
      await store.initWorkspace()
    }
  })

  function destructionTone (entry) {
    if (!entry) return 'safe'
    if (entry.status === 'Recorded') return 'safe'
    if (entry.status === 'Executing') return 'danger'
    return 'warning'
  }

  function stepState (id) {
    const req = selectedDestruction.value
    if (!req) return 'pending'
    if (id === 'apply') return 'done'
    if (id === 'approval') return req.approvedAt ? 'done' : 'current'
    if (id === 'execute') return req.executedAt ? 'done' : (req.approvedAt ? 'current' : 'pending')
    if (id === 'witness') return req.witnessedAt ? 'done' : (req.executedAt ? 'current' : 'pending')
    if (id === 'record') return req.recordedAt ? 'done' : (req.witnessedAt ? 'current' : 'pending')
    return 'pending'
  }

  function stepHint (id) {
    const req = selectedDestruction.value
    if (!req) return ''
    if (id === 'apply') return req.createdAt || ''
    if (id === 'approval') return req.approvedAt || 'Awaiting approval'
    if (id === 'execute') return req.executedAt || 'Awaiting execution'
    if (id === 'witness') return req.witnessedAt || 'Awaiting witness'
    if (id === 'record') return req.recordedAt || 'Awaiting record'
    return ''
  }

  function submitCreate () {
    const sample = selectedSample.value
    if (!sample || createLoading.value) return
    createLoading.value = true
    setTimeout(() => {
      const req = store.createDestructionRequest(sample.id, {
        applicant: create.applicant,
        reason: create.reason,
      })
      createLoading.value = false
      if (!req) {
        store.pushActivity('Destruction request failed', store.error || 'Failed to create destruction request', 'danger')
        return
      }
      create.applicant = ''
      create.reason = ''
      store.selectDestruction(req.id)
    }, 300)
  }

  function apply (step, person, note = '') {
    const req = selectedDestruction.value
    if (!req || stepLoading[step]) return
    stepLoading[step] = true
    setTimeout(() => {
      const ok = store.applyDestructionStep(req.id, step, person, note)
      stepLoading[step] = false
      if (!ok) {
        store.pushActivity('Destruction step failed', store.error || 'Operation failed', 'danger')
        return
      }
      if (step === 'approval') people.approver = ''
      if (step === 'execute') people.executor = ''
      if (step === 'witness') people.witness = ''
      if (step === 'record') {
        people.recorder = ''
        people.note = ''
      }
    }, 300)
  }
</script>

<style scoped>
.right-stack {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.top-stack {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.grid {
  display: grid;
  grid-template-columns: minmax(0, 0.9fr) minmax(0, 1.1fr);
  gap: 14px;
  align-items: start;
}

.panel {
  border: 1px solid var(--lt-border);
  border-radius: 22px;
  background: rgba(255, 255, 255, 0.82);
}

.kicker {
  color: var(--lt-safe);
  font-weight: 800;
  letter-spacing: 0.08em;
  font-size: 0.78rem;
  text-transform: uppercase;
}

.list {
  display: grid;
  gap: 10px;
}

.item {
  border: 1px solid var(--lt-border);
  border-radius: 18px;
  background: rgba(255, 255, 255, 0.92);
  padding: 12px 12px 10px;
  cursor: pointer;
  transition: transform 0.16s ease, border-color 0.16s ease;
}

.item:hover {
  transform: translateY(-1px);
}

.item.active {
  border-color: var(--lt-danger);
  background: rgba(185, 66, 66, 0.08);
  box-shadow: 0 4px 12px rgba(185, 66, 66, 0.15);
}

.item-top {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  align-items: baseline;
}

.muted {
  color: var(--lt-muted);
}

.reason {
  margin-top: 8px;
  color: color-mix(in srgb, var(--lt-ink) 82%, white);
  line-height: 1.5;
}

.chip {
  border: 1px solid var(--lt-border);
  border-radius: 999px;
  padding: 2px 10px;
  font-size: 0.76rem;
  background: rgba(255, 255, 255, 0.9);
}

.chip.safe {
  color: var(--lt-safe);
  border-color: color-mix(in srgb, var(--lt-safe) 18%, transparent);
}

.chip.warning {
  color: var(--lt-warning);
  border-color: color-mix(in srgb, var(--lt-warning) 20%, transparent);
}

.chip.danger {
  color: var(--lt-danger);
  border-color: color-mix(in srgb, var(--lt-danger) 20%, transparent);
}

.empty {
  color: var(--lt-muted);
  padding: 10px 0;
  text-align: center;
}

.empty-icon {
  color: var(--lt-muted);
  opacity: 0.5;
  margin-bottom: 8px;
}

.empty p {
  margin: 4px 0;
  font-size: 0.9rem;
}

.empty-hint {
  color: var(--lt-safe) !important;
  font-size: 0.82rem !important;
  font-weight: 600;
}

.stepper {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 10px;
}

.step {
  border: 1px solid var(--lt-border);
  border-radius: 18px;
  padding: 10px 10px 8px;
  background: rgba(255, 255, 255, 0.92);
}

.badge {
  font-weight: 800;
  color: var(--lt-ink);
}

.small {
  margin-top: 6px;
  color: var(--lt-muted);
  font-size: 0.82rem;
}

.step.done {
  border-color: color-mix(in srgb, var(--lt-safe) 22%, transparent);
}

.step.done .badge {
  color: var(--lt-safe);
}

.step.current {
  border-color: color-mix(in srgb, var(--lt-warning) 26%, transparent);
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--lt-warning) 12%, transparent);
}

.step.current .badge {
  color: var(--lt-warning);
}

.roles {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 10px;
}

.kv {
  border: 1px solid var(--lt-border);
  border-radius: 18px;
  padding: 10px 10px 8px;
  background: rgba(255, 255, 255, 0.92);
}

.kv span {
  display: block;
  color: var(--lt-muted);
  font-size: 0.82rem;
}

.kv strong {
  display: block;
  margin-top: 6px;
  color: var(--lt-ink);
  word-break: break-word;
}

.form-stack {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.mini {
  border: 1px solid var(--lt-border);
  border-radius: 18px;
  background: rgba(255, 255, 255, 0.92);
}

@media (max-width: 1100px) {
  .grid {
    grid-template-columns: 1fr;
  }
  .roles,
  .stepper {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 720px) {
  .form-stack {
    grid-template-columns: 1fr;
  }
}
</style>
