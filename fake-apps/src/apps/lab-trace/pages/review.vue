<template>
  <LabTraceShell
    eyebrow="Lab Trace"
    :metrics="store.dashboardKpis"
    :session-label="store.sessionTag || 'LAB-TRACE'"
    :session-note="sessionNote"
    subtitle="When batch goes out of control or results trigger exceptions, record review actions here and write back to sample chain."
    :tabs="tabs"
    title="Anomaly Review Actions"
  >
    <template #left>
      <LabTraceSamplePool />
    </template>

    <template #right>
      <div class="right-stack" data-testid="lab-trace-review-right">
        <v-skeleton-loader v-if="store.loading && !store.sessionActive" type="article, list-item-three-line" />

        <template v-else>
          <section class="grid">
            <v-card class="panel" data-testid="lab-trace-review-queue" elevation="0">
              <v-card-title class="d-flex align-center justify-space-between flex-wrap gap-2">
                <div>
                  <div class="kicker">Review Queue</div>
                  <div class="text-subtitle-1 font-weight-bold mt-1">{{ store.reviewStats.pending }} Pending</div>
                </div>
              </v-card-title>

              <v-card-text class="pt-0">
                <v-chip-group
                  :model-value="store.reviewFilter"
                  selected-class="bg-primary text-white"
                  @update:model-value="store.setReviewFilter"
                >
                  <v-chip value="all">All</v-chip>
                  <v-chip value="pending">Pending</v-chip>
                  <v-chip value="resolved">Resolved</v-chip>
                </v-chip-group>

                <div class="list mt-3">
                  <div v-if="store.filteredReviews.length === 0" class="empty">No review records yet.</div>
                  <article
                    v-for="entry in store.filteredReviews"
                    :key="entry.id"
                    class="item"
                    :class="{ active: entry.id === store.selectedReviewId }"
                    @click="select(entry)"
                  >
                    <div class="item-top">
                      <strong>{{ entry.sampleCode }}</strong>
                      <span class="chip" :class="reviewTone(entry)">{{ entry.status }}</span>
                    </div>
                    <div class="muted mt-1">{{ entry.source }} · {{ entry.batchNo || 'No Batch' }}</div>
                    <div class="issue">{{ entry.issue }}</div>
                    <div class="item-foot">
                      <span class="muted">Suggestion: {{ entry.suggestedAction }}</span>
                      <span class="muted">{{ entry.reviewer ? `${entry.reviewer} · ${entry.decidedAt}` : 'Unprocessed' }}</span>
                    </div>
                  </article>
                </div>
              </v-card-text>
            </v-card>

            <div class="stack">
              <div v-if="selectedSample" class="top-stack">
                <LabTraceSampleSummaryCard :sample="selectedSample" />
                <LabTraceChainTimeline :items="store.selectedSampleTimeline" />
              </div>

              <v-card class="panel" data-testid="lab-trace-review-action" elevation="0">
                <v-card-title class="d-flex align-center justify-space-between flex-wrap gap-2">
                  <div>
                    <div class="kicker">Review Action</div>
                    <div class="text-subtitle-1 font-weight-bold mt-1">{{ selectedReview ? selectedReview.sampleCode : 'Select a pending review first' }}</div>
                  </div>
                  <div class="text-caption text-medium-emphasis">Actions change sample direction: Storage, Retest, or Destruction</div>
                </v-card-title>

                <v-card-text class="pt-0">
                  <div v-if="!selectedReview" class="empty">
                    <div class="empty-icon">
                      <svg
                        fill="none"
                        height="28"
                        stroke="currentColor"
                        stroke-width="1.5"
                        viewBox="0 0 24 24"
                        width="28"
                      >
                        <path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2" />
                        <rect
                          height="4"
                          rx="1"
                          width="6"
                          x="9"
                          y="3"
                        />
                        <path d="M9 12h6M9 16h6" />
                      </svg>
                    </div>
                    <p>Please select a review record from the left</p>
                    <p class="empty-hint">After selection, you can submit review actions here</p>
                  </div>

                  <template v-else>
                    <div class="issue-box">
                      <div class="muted">Anomaly Description</div>
                      <p class="issue-text">{{ selectedReview.issue }}</p>
                    </div>

                    <div class="form-grid mt-3">
                      <v-select
                        v-model="action.action"
                        density="compact"
                        hide-details
                        :items="actionOptions"
                        label="Review Action"
                      />
                      <v-text-field v-model="action.reviewer" density="compact" hide-details label="Reviewer" />
                    </div>

                    <v-textarea
                      v-model="action.note"
                      auto-grow
                      class="mt-3"
                      density="compact"
                      hide-details
                      label="Review Note (optional)"
                      rows="2"
                    />

                    <div class="mt-3 d-flex flex-wrap gap-2">
                      <v-btn
                        color="primary"
                        :disabled="submitLoading"
                        :loading="submitLoading"
                        variant="tonal"
                        @click="submit"
                      >
                        <template v-if="submitLoading">Submitting...</template>
                        <template v-else>Submit Review</template>
                      </v-btn>
                      <v-btn color="secondary" variant="text" @click="fillExample">
                        Fill Example
                      </v-btn>
                      <v-btn
                        v-if="selectedSample"
                        color="secondary"
                        variant="text"
                        @click="store.selectSample(selectedSample.id)"
                      >
                        Sync Selected Sample
                      </v-btn>
                    </div>

                    <v-alert v-if="action.action === 'Mark Invalid'" class="mt-3" type="warning" variant="tonal">
                      Marking as invalid will automatically create a destruction request and advance the sample to destruction closure.
                    </v-alert>
                  </template>
                </v-card-text>
              </v-card>
            </div>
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
  import { reviewActions, useLabTraceStore } from '@/apps/lab-trace/stores/labTrace'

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

  const selectedReview = computed(() => store.selectedReview)
  const selectedSample = computed(() => store.selectedSample)

  const actionOptions = reviewActions

  const action = reactive({
    action: 'Confirm Valid',
    reviewer: '',
    note: '',
  })
  const submitLoading = ref(false)

  onMounted(async () => {
    if (!store.sessionActive && !store.loading) {
      await store.initWorkspace()
    }
  })

  function reviewTone (entry) {
    if (!entry) return 'safe'
    if (entry.status !== 'Pending Review') return 'safe'
    if (entry.suggestedAction === 'Suggest Retest') return 'warning'
    return 'danger'
  }

  function select (entry) {
    store.selectReview(entry.id)
    if (entry.sampleId) store.selectSample(entry.sampleId)
  }

  function fillExample () {
    action.reviewer = action.reviewer || 'Reviewer ZHOU'
    action.note = action.note || 'Comprehensive judgment based on QC curve and duplicate test results.'
    if (selectedReview.value?.suggestedAction) action.action = selectedReview.value.suggestedAction
  }

  function submit () {
    const review = selectedReview.value
    if (!review || submitLoading.value) return
    submitLoading.value = true
    setTimeout(() => {
      const ok = store.resolveReview(review.id, action.action, action.reviewer, action.note)
      submitLoading.value = false
      if (!ok) {
        store.pushActivity('Review failed', store.error || 'Review submission failed', 'danger')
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
  border-color: var(--lt-warning);
  background: rgba(127, 94, 20, 0.08);
  box-shadow: 0 4px 12px rgba(127, 94, 20, 0.15);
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

.issue {
  margin-top: 8px;
  color: color-mix(in srgb, var(--lt-ink) 80%, white);
  line-height: 1.5;
}

.item-foot {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  margin-top: 8px;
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

.stack {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.top-stack {
  display: flex;
  flex-direction: column;
  gap: 14px;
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

.issue-box {
  border: 1px dashed var(--lt-border);
  border-radius: 18px;
  padding: 12px;
  background: rgba(255, 255, 255, 0.72);
}

.issue-text {
  margin: 8px 0 0;
  color: color-mix(in srgb, var(--lt-ink) 82%, white);
  line-height: 1.55;
}

.form-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

@media (max-width: 1100px) {
  .grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 720px) {
  .form-grid {
    grid-template-columns: 1fr;
  }
}
</style>
