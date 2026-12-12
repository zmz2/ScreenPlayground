<template>
  <LabTraceShell
    eyebrow="Lab Trace"
    :metrics="store.dashboardKpis"
    :session-label="store.sessionTag || 'LAB-TRACE'"
    :session-note="sessionNote"
    subtitle="Enroll samples in allocation/detection into batches, enter QC results and automatically trigger anomaly reviews."
    :tabs="tabs"
    title="Batch Testing and QC"
  >
    <template #left>
      <LabTraceSamplePool />
    </template>

    <template #right>
      <div class="right-stack" data-testid="lab-trace-batch-right">
        <v-skeleton-loader v-if="store.loading && !store.sessionActive" type="article, list-item-three-line" />

        <template v-else>
          <div v-if="selectedSample" class="top-stack">
            <LabTraceSampleSummaryCard :sample="selectedSample" />
            <LabTraceChainTimeline :items="store.selectedSampleTimeline" />
          </div>

          <section class="grid">
            <v-card class="panel" data-testid="lab-trace-batch-list" elevation="0">
              <v-card-title class="d-flex align-center justify-space-between flex-wrap gap-2">
                <div>
                  <div class="kicker">Test Batches</div>
                  <div class="text-subtitle-1 font-weight-bold mt-1">{{ store.batchStats.total }} batches</div>
                </div>
                <div class="d-flex flex-wrap gap-2 align-center">
                  <v-btn color="primary" size="small" variant="tonal" @click="showCreate = true">
                    Create Batch Draft
                  </v-btn>
                </div>
              </v-card-title>

              <v-card-text class="pt-0">
                <v-chip-group
                  :model-value="store.batchFilter"
                  selected-class="bg-primary text-white"
                  @update:model-value="store.setBatchFilter"
                >
                  <v-chip value="all">All</v-chip>
                  <v-chip value="normal">Normal</v-chip>
                  <v-chip value="abnormal">Out of Control</v-chip>
                </v-chip-group>

                <div class="list mt-3">
                  <div v-if="store.filteredBatches.length === 0" class="empty">No batches yet.</div>
                  <article
                    v-for="batch in store.filteredBatches"
                    :key="batch.id"
                    class="item"
                    :class="{ active: batch.id === store.selectedBatchId }"
                    @click="store.selectBatch(batch.id)"
                  >
                    <div class="item-top">
                      <strong>{{ batch.batchNo }}</strong>
                      <span class="chip" :class="batchTone(batch)">{{ batch.qcStatus }}</span>
                    </div>
                    <div class="item-mid">
                      <span>{{ batch.assay }}</span>
                      <span class="muted">· {{ batch.instrument }}</span>
                    </div>
                    <div class="item-foot">
                      <span class="muted">{{ batch.operator || 'Unassigned' }}</span>
                      <span class="muted">{{ batch.sampleIds?.length || 0 }} samples</span>
                    </div>
                  </article>
                </div>
              </v-card-text>
            </v-card>

            <v-card class="panel" data-testid="lab-trace-batch-record" elevation="0">
              <v-card-title class="d-flex align-center justify-space-between flex-wrap gap-2">
                <div>
                  <div class="kicker">QC Entry</div>
                  <div class="text-subtitle-1 font-weight-bold mt-1">{{ selectedBatch ? selectedBatch.batchNo : 'Select a batch first' }}</div>
                </div>
                <div class="text-caption text-medium-emphasis">
                  After entry: Normal goes to review, Out of Control goes to anomaly review
                </div>
              </v-card-title>

              <v-card-text class="pt-0">
                <div v-if="!selectedBatch" class="empty">
                  Select a batch on the left, or click "Create Batch Draft" to generate from sample pool.
                </div>

                <template v-else>
                  <div class="form-grid">
                    <v-text-field v-model="record.operator" density="compact" hide-details label="Testing Operator" />
                    <v-select
                      v-model="record.qcStatus"
                      density="compact"
                      hide-details
                      :items="['Normal', 'Out of Control']"
                      label="Batch QC"
                    />
                    <v-select
                      v-model="record.controlStatus"
                      density="compact"
                      hide-details
                      :items="['Normal', 'Out of Control']"
                      label="Control Status"
                    />
                    <v-text-field v-model="record.assay" density="compact" hide-details label="Test Item" />
                    <v-text-field v-model="record.instrument" density="compact" hide-details label="Instrument/Platform" />
                    <v-textarea
                      v-model="record.resultText"
                      auto-grow
                      density="compact"
                      hide-details
                      label="Result Summary (optional)"
                      rows="2"
                    />
                  </div>

                  <v-textarea
                    v-model="record.note"
                    auto-grow
                    class="mt-3"
                    density="compact"
                    hide-details
                    label="Note (optional)"
                    rows="2"
                  />

                  <div class="mt-3 d-flex flex-wrap gap-2">
                    <v-btn color="primary" variant="tonal" @click="submitRecord">
                      Save Entry
                    </v-btn>
                    <v-btn color="secondary" variant="text" @click="fillFromSelected">
                      Fill with Batch Info
                    </v-btn>
                  </div>

                  <v-divider class="my-4" />

                  <div class="text-subtitle-2 font-weight-bold mb-2">Batch Samples</div>
                  <div class="sample-grid">
                    <article v-for="sample in selectedBatchSamples" :key="sample.id" class="sample-mini">
                      <div class="top">
                        <strong>{{ sample.code }}</strong>
                        <span class="chip stage">{{ sample.stage }}</span>
                      </div>
                      <div class="muted">{{ sample.patient }} · {{ sample.specimenType }}</div>
                      <v-btn
                        class="mt-1"
                        color="primary"
                        size="x-small"
                        variant="text"
                        @click="store.selectSample(sample.id)"
                      >
                        Select This Sample
                      </v-btn>
                    </article>
                  </div>
                </template>
              </v-card-text>
            </v-card>
          </section>
        </template>

        <v-dialog v-model="showCreate" width="520">
          <v-card>
            <v-card-title class="text-h6">New Batch Draft</v-card-title>
            <v-card-text>
              <v-select
                v-model="create.sampleIds"
                density="comfortable"
                item-title="title"
                item-value="value"
                :items="candidateItems"
                label="Select Samples (Allocation/Detection)"
                multiple
              />
              <v-text-field v-model="create.batchNo" density="comfortable" label="Batch Number (optional)" />
              <v-text-field v-model="create.assay" density="comfortable" label="Test Item" />
              <v-text-field v-model="create.instrument" density="comfortable" label="Instrument/Platform" />
              <v-text-field v-model="create.operator" density="comfortable" label="Default Operator" />
              <v-textarea
                v-model="create.note"
                auto-grow
                density="comfortable"
                label="Note (optional)"
                rows="2"
              />
            </v-card-text>
            <v-card-actions>
              <v-spacer />
              <v-btn variant="text" @click="showCreate = false">Cancel</v-btn>
              <v-btn color="primary" :disabled="create.sampleIds.length === 0" variant="tonal" @click="submitCreate">
                Create
              </v-btn>
            </v-card-actions>
          </v-card>
        </v-dialog>
      </div>
    </template>
  </LabTraceShell>
</template>

<script setup>
  import { computed, onMounted, reactive, ref, watch } from 'vue'
  import LabTraceChainTimeline from '@/apps/lab-trace/components/LabTraceChainTimeline.vue'
  import LabTraceSamplePool from '@/apps/lab-trace/components/LabTraceSamplePool.vue'
  import LabTraceSampleSummaryCard from '@/apps/lab-trace/components/LabTraceSampleSummaryCard.vue'
  import LabTraceShell from '@/apps/lab-trace/components/LabTraceShell.vue'
  import { useLabTraceStore } from '@/apps/lab-trace/stores/labTrace'

  const store = useLabTraceStore()

  const tabs = [
    { path: '/apps/lab-trace', label: 'Sample Pool', hint: 'Nodes & Handoff' },
    { path: '/apps/lab-trace/batch', label: 'Batch', hint: 'Detection & QC' },
    { path: '/apps/lab-trace/review', label: 'Review', hint: 'Anomaly Actions' },
    { path: '/apps/lab-trace/destruction', label: 'Destruction', hint: 'Closed-loop Archive' },
  ]

  const selectedSample = computed(() => store.selectedSample)
  const selectedBatch = computed(() => store.selectedBatch)

  const sessionNote = computed(() => {
    if (!store.sessionActive) return 'Loading local mock data...'
    return store.restoredCount ? `Restored ${store.restoredCount} times from cache.` : 'Local mock data loaded.'
  })

  const showCreate = ref(false)

  const create = reactive({
    sampleIds: [],
    batchNo: '',
    assay: '',
    instrument: '',
    operator: '',
    note: '',
  })

  const record = reactive({
    operator: '',
    qcStatus: 'Normal',
    controlStatus: 'Normal',
    assay: '',
    instrument: '',
    resultText: '',
    note: '',
  })

  const candidateItems = computed(() =>
    (store.pendingBatchSamples || []).map(sample => ({
      title: `${sample.code} · ${sample.patient} · ${sample.specimenType}`,
      value: sample.id,
    })),
  )

  const selectedBatchSamples = computed(() => {
    const batch = selectedBatch.value
    if (!batch?.sampleIds?.length) return []
    return store.samples.filter(sample => batch.sampleIds.includes(sample.id))
  })

  onMounted(async () => {
    if (!store.sessionActive && !store.loading) {
      await store.initWorkspace()
    }
  })

  watch(
    () => store.selectedBatchId,
    () => {
      fillFromSelected()
    },
  )

  function batchTone (batch) {
    if (!batch) return 'safe'
    if (batch.qcStatus === 'Out of Control') return 'danger'
    if (batch.qcStatus === 'Pending Entry') return 'warning'
    return 'safe'
  }

  function fillFromSelected () {
    const batch = selectedBatch.value
    if (!batch) return
    record.operator = batch.operator || record.operator
    record.assay = batch.assay || record.assay
    record.instrument = batch.instrument || record.instrument
    record.resultText = batch.resultText || ''
    record.note = batch.note || ''
    if (batch.qcStatus === 'Out of Control') {
      record.qcStatus = 'Out of Control'
      record.controlStatus = 'Out of Control'
    } else if (batch.qcStatus === 'Normal') {
      record.qcStatus = 'Normal'
      record.controlStatus = batch.controlStatus || 'Normal'
    }
  }

  function submitCreate () {
    const batch = store.createBatchDraft(create.sampleIds, {
      batchNo: create.batchNo.trim(),
      assay: create.assay.trim(),
      instrument: create.instrument.trim(),
      operator: create.operator.trim(),
      note: create.note.trim(),
    })
    if (!batch) return
    showCreate.value = false
    create.sampleIds = []
    create.batchNo = ''
    create.assay = ''
    create.instrument = ''
    create.operator = ''
    create.note = ''
    fillFromSelected()
  }

  function submitRecord () {
    const batch = selectedBatch.value
    if (!batch) return
    store.recordBatch({
      batchId: batch.id,
      operator: record.operator,
      qcStatus: record.qcStatus,
      controlStatus: record.controlStatus,
      assay: record.assay,
      instrument: record.instrument,
      resultText: record.resultText,
      note: record.note,
    })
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
  grid-template-columns: minmax(0, 1fr) minmax(0, 1.1fr);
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
  border-color: color-mix(in srgb, var(--lt-safe) 24%, transparent);
}

.item-top {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  align-items: baseline;
}

.item-mid,
.item-foot {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  margin-top: 6px;
}

.muted {
  color: var(--lt-muted);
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
}

.form-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.sample-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.sample-mini {
  border: 1px solid var(--lt-border);
  border-radius: 16px;
  background: rgba(255, 255, 255, 0.92);
  padding: 10px 10px 8px;
}

.sample-mini .top {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  align-items: baseline;
}

.sample-mini .chip.stage {
  color: color-mix(in srgb, var(--lt-ink) 70%, white);
}

@media (max-width: 1100px) {
  .grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 720px) {
  .form-grid,
  .sample-grid {
    grid-template-columns: 1fr;
  }
}
</style>
