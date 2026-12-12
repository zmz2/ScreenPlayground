<template>
  <LabTraceShell
    eyebrow="Lab Trace"
    :metrics="store.dashboardKpis"
    :session-label="store.sessionTag || 'LAB-TRACE'"
    :session-note="sessionNote"
    subtitle="Demonstrates sample node progression from collection, dual signatures for handoff, and chain traceability."
    :tabs="tabs"
    title="Sample Chain Nodes and Handoff"
  >
    <h1 class="sr-only">Lab Sample Chain</h1>
    <!-- Newbie Guide Strip: Fixed top, non-overlay, functional guide -->
    <div v-if="showGuideStrip" class="lt-guide-strip">
      <div class="guide-strip-inner">
        <span class="guide-strip-icon">&#128202;</span>
        <div class="guide-strip-content">
          <strong>Sample Chain: Select Sample → Fill Handoff Person → Submit Dual Signature → Auto-advance Node</strong>
          <small>Current step: {{ currentGuideStep }} | Dual signature required, no self-handoff | Nodes auto-written to chain</small>
        </div>
        <button class="guide-strip-btn" :disabled="guideLoading" type="button" @click="dismissGuideStrip">
          <span v-if="guideLoading" class="btn-loading-sm" />
          {{ guideLoading ? 'Closing...' : 'Collapse' }}
        </button>
      </div>
    </div>

    <!-- Elder Context Banner: Prominent fixed top showing current sample context -->
    <div v-if="selectedSample" class="elder-context-banner">
      <div class="banner-icon">&#128202;</div>
      <div class="banner-content">
        <div class="banner-label">Current Sample</div>
        <div class="banner-title">{{ selectedSample.name || selectedSample.id }}</div>
        <div class="banner-meta">
          <span class="banner-badge primary">{{ selectedSample.stage }}</span>
          <span class="banner-badge">{{ selectedSample.location || 'Location unknown' }}</span>
          <span v-if="selectedSample.priority" class="banner-badge" :class="'prio-' + selectedSample.priority">{{ selectedSample.priority === 'urgent' ? 'Urgent' : selectedSample.priority === 'high' ? 'High' : 'Normal' }}</span>
          <span v-if="store.selectedSampleTimeline.length > 0" class="banner-badge">Flowed {{ store.selectedSampleTimeline.length }} steps</span>
        </div>
      </div>
      <button class="banner-action" :disabled="handoffLoading" type="button" @click="scrollToHandoff">
        <span v-if="handoffLoading" class="btn-loading-sm" />
        Go to Handoff
      </button>
    </div>
    <template #left>
      <LabTraceSamplePool />
    </template>

    <template #right>
      <div class="right-stack" data-testid="lab-trace-index-right">
        <v-skeleton-loader v-if="store.loading && !store.sessionActive" type="article, list-item-three-line" />

        <div v-else-if="!selectedSample" class="empty-right">
          <div class="empty-icon">
            <svg
              fill="none"
              height="36"
              stroke="currentColor"
              stroke-width="1.5"
              viewBox="0 0 24 24"
              width="36"
            >
              <path d="M15 3h4a2 2 0 012 2v14a2 2 0 01-2 2h-4" />
              <polyline points="10 17 15 12 10 7" />
              <line x1="15" x2="3" y1="12" y2="12" />
            </svg>
          </div>
          <h2>Please select a sample from the left</h2>
          <p>After selection, the right side will show node flow, dual signature handoff, and traceable records.</p>
          <div class="empty-guide">
            <div class="guide-step"><span class="num">1</span>Click to select in left sample pool</div>
            <div class="guide-step"><span class="num">2</span>Fill handoff person and submit dual signature</div>
            <div class="guide-step"><span class="num">3</span>Sample will advance to next node</div>
          </div>
        </div>

        <template v-else>
          <LabTraceSampleSummaryCard :sample="selectedSample" />

          <LabTraceChainTimeline :items="store.selectedSampleTimeline" />

          <v-card class="handoff-card" data-testid="lab-trace-handoff-card" elevation="0">
            <v-card-title class="d-flex align-center justify-space-between flex-wrap gap-2">
              <div>
                <div class="kicker">Handoff Dual Signature</div>
                <div class="text-subtitle-1 font-weight-bold mt-1">Advance from {{ selectedSample.stage }} to {{ nextStageLabel }}</div>
              </div>
              <span class="hint">Rule: No self-handoff allowed, auto-write to chain node</span>
            </v-card-title>

            <v-card-text class="pt-0">
              <v-alert
                v-if="handoffBlockedReason"
                class="mb-3"
                data-testid="lab-trace-handoff-blocked"
                type="warning"
                variant="tonal"
              >
                {{ handoffBlockedReason }}
              </v-alert>

              <div class="form-grid">
                <v-select
                  v-model="handoff.fromSigner"
                  density="compact"
                  hide-details
                  :items="signerOptions"
                  label="Handoff From"
                />
                <v-select
                  v-model="handoff.toSigner"
                  density="compact"
                  hide-details
                  :items="signerOptions"
                  label="Handoff To"
                />
              </div>

              <v-textarea
                v-model="handoff.note"
                auto-grow
                class="mt-3"
                density="compact"
                hide-details
                label="Handoff Note (optional)"
                rows="2"
              />

              <div class="mt-3 d-flex flex-wrap gap-2">
                <v-btn
                  color="primary"
                  :disabled="!!handoffBlockedReason || handoffLoading"
                  :loading="handoffLoading"
                  variant="tonal"
                  @click="submitHandoff"
                >
                  <template v-if="handoffLoading">Handoff in progress...</template>
                  <template v-else>Confirm and Advance</template>
                </v-btn>
                <v-btn color="secondary" variant="text" @click="fillExample">
                  Fill Example Signature
                </v-btn>
              </div>

              <div v-if="selectedSample.signedBy?.from || selectedSample.signedBy?.to" class="signer-last mt-3">
                <strong>Recent Dual Signature:</strong>
                <span>{{ signerLine }}</span>
              </div>
            </v-card-text>
          </v-card>

          <LabTraceActivityFeed :items="store.activityLog" />
        </template>
      </div>
    </template>
  </LabTraceShell>
</template>

<script setup>
  import { computed, onMounted, reactive, ref } from 'vue'
  import LabTraceActivityFeed from '@/apps/lab-trace/components/LabTraceActivityFeed.vue'
  import LabTraceChainTimeline from '@/apps/lab-trace/components/LabTraceChainTimeline.vue'
  import LabTraceSamplePool from '@/apps/lab-trace/components/LabTraceSamplePool.vue'
  import LabTraceSampleSummaryCard from '@/apps/lab-trace/components/LabTraceSampleSummaryCard.vue'
  import LabTraceShell from '@/apps/lab-trace/components/LabTraceShell.vue'
  import { stageDefinitions, useLabTraceStore } from '@/apps/lab-trace/stores/labTrace'

  let handoffTimer = null
  const handoffLoading = ref(false)

  const store = useLabTraceStore()

  const tabs = [
    { path: '/apps/lab-trace', label: 'Sample Pool', hint: 'Nodes & Handoff' },
    { path: '/apps/lab-trace/batch', label: 'Batch', hint: 'Detection & QC' },
    { path: '/apps/lab-trace/review', label: 'Review', hint: 'Anomalies' },
    { path: '/apps/lab-trace/destruction', label: 'Destruction', hint: 'Closed-loop Archive' },
  ]

  // Newbie Guide State
  const GUIDE_KEY = 'lt_guide_strip_v1'
  const showGuideStrip = ref(false)
  const guideLoading = ref(false)

  const currentGuideStep = computed(() => {
    if (!selectedSample.value) return 'Select sample'
    return `Current: ${selectedSample.value.stage}`
  })

  function checkGuide () {
    try {
      showGuideStrip.value = !localStorage.getItem(GUIDE_KEY)
    } catch {
      showGuideStrip.value = false
    }
  }

  async function dismissGuideStrip () {
    if (guideLoading.value) return
    guideLoading.value = true
    try {
      await new Promise(resolve => setTimeout(resolve, 200))
      showGuideStrip.value = false
      try {
        localStorage.setItem(GUIDE_KEY, 'true')
      } catch {}
    } finally {
      guideLoading.value = false
    }
  }

  const signerOptions = [
    'Lin Collection',
    'Zhao Receive',
    'Qian Prepare',
    'Sun Allocate',
    'Li Test',
    'Wang Test',
    'Zhou Review',
    'Wu Storage',
    'Zheng Destruction',
  ]

  const handoff = reactive({
    fromSigner: '',
    toSigner: '',
    note: '',
  })

  const selectedSample = computed(() => store.selectedSample)

  const sessionNote = computed(() => {
    if (!store.sessionActive) return 'Loading local mock data...'
    return store.restoredCount ? `Restored ${store.restoredCount} times from cache.` : 'Local mock data loaded.'
  })

  const nextStageLabel = computed(() => {
    const stage = String(selectedSample.value?.stage || '')
    const order = stageDefinitions.map(item => item.label)
    const idx = Math.max(0, order.indexOf(stage))
    return order[Math.min(order.length - 1, idx + 1)] || stage
  })

  const handoffBlockedReason = computed(() => {
    const sample = selectedSample.value
    if (!sample) return 'Please select a sample first.'
    if (sample.stage === 'Destruction') return 'Destroyed samples cannot be handed off.'
    if (sample.stage === 'Review' || sample.stage === 'Storage') return 'Current node has entered the later stage. Please continue at Review or Destruction page.'
    if (!nextStageLabel.value || nextStageLabel.value === sample.stage) return 'Current node cannot advance further.'
    return ''
  })

  const signerLine = computed(() => {
    const from = String(selectedSample.value?.signedBy?.from || '').trim()
    const to = String(selectedSample.value?.signedBy?.to || '').trim()
    if (!from && !to) return 'Not registered'
    if (from && to) return `${from} → ${to}`
    return from || to
  })

  onMounted(async () => {
    checkGuide()
    if (!store.sessionActive) {
      await store.initWorkspace()
    }
  })

  function fillExample () {
    if (!selectedSample.value) return
    const stage = selectedSample.value.stage
    switch (stage) {
      case 'Collection': {
        handoff.fromSigner = 'Lin Collection'
        handoff.toSigner = 'Zhao Receive'

        break
      }
      case 'Receive': {
        handoff.fromSigner = 'Zhao Receive'
        handoff.toSigner = 'Qian Prepare'

        break
      }
      case 'Prepare': {
        handoff.fromSigner = 'Qian Prepare'
        handoff.toSigner = 'Sun Allocate'

        break
      }
      default: {
        handoff.fromSigner = 'Sun Allocate'
        handoff.toSigner = 'Li Test'
      }
    }
    handoff.note = `Dual signature handoff: ${stage} → ${nextStageLabel.value}`
  }

  function submitHandoff () {
    if (handoffTimer || handoffLoading.value) return
    handoffLoading.value = true
    handoffTimer = setTimeout(() => {
      handoffTimer = null
      handoffLoading.value = false
      const ok = store.handoffSelectedSample({
        fromSigner: handoff.fromSigner,
        toSigner: handoff.toSigner,
        note: handoff.note,
      })
      if (!ok) {
        const msg = store.error || 'Handoff failed, please check input'
        store.pushActivity('Handoff failed', msg, 'danger')
        return
      }
      store.pushActivity('Sample Handoff', `Advanced to ${nextStageLabel.value}`, 'safe')
      handoff.note = ''
      handoff.fromSigner = ''
      handoff.toSigner = ''
    }, 300)
  }

  function scrollToHandoff () {
    const el = document.querySelector('.handoff-card')
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }
</script>

<style scoped>
/* ===== Newbie Guide Strip ===== */
.lt-guide-strip {
  position: sticky;
  top: 0;
  z-index: 50;
  margin-bottom: 12px;
  border-radius: 12px;
  background: linear-gradient(135deg, rgba(31, 122, 87, 0.15) 0%, rgba(31, 100, 70, 0.1) 100%);
  border: 1px solid rgba(31, 122, 87, 0.3);
  box-shadow: 0 4px 14px rgba(31, 122, 87, 0.12);
}

.guide-strip-inner {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 16px;
}

.guide-strip-icon {
  font-size: 22px;
  flex-shrink: 0;
}

.guide-strip-content {
  flex: 1;
}

.guide-strip-content strong {
  display: block;
  font-size: 18px;
  color: #1f7a57;
  font-weight: 700;
}

.guide-strip-content small {
  display: block;
  font-size: 15px;
  color: rgba(31, 122, 87, 0.75);
  margin-top: 2px;
}

.guide-strip-btn {
  border: 1px solid rgba(31, 122, 87, 0.3);
  border-radius: 8px;
  background: rgba(31, 122, 87, 0.1);
  color: #1f7a57;
  padding: 8px 16px;
  font-size: 16px;
  font-weight: 600;
  cursor: pointer;
  flex-shrink: 0;
  min-height: 44px;
  min-width: 90px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  transition: all 0.2s ease;
}

.guide-strip-btn:hover:not(:disabled) {
  background: rgba(31, 122, 87, 0.2);
}

.guide-strip-btn:disabled {
  opacity: 0.7;
  cursor: not-allowed;
}

.btn-loading-sm {
  display: inline-block;
  width: 14px;
  height: 14px;
  border: 2px solid rgba(31, 122, 87, 0.3);
  border-top-color: #1f7a57;
  border-radius: 50%;
  animation: spin 0.7s linear infinite;
}

/* ===== Elder Context Banner ===== */
.elder-context-banner {
  position: fixed;
  top: 70px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 80;
  display: flex;
  align-items: center;
  gap: 16px;
  border: 2.5px solid rgba(31, 122, 87, 0.5);
  border-radius: 18px;
  background: linear-gradient(135deg, rgba(255, 255, 255, 0.98) 0%, rgba(240, 248, 245, 0.96) 100%);
  padding: 14px 24px;
  min-width: 480px;
  max-width: 92vw;
  box-shadow: 0 10px 40px rgba(31, 122, 87, 0.2), 0 0 0 1px rgba(31, 122, 87, 0.1) inset, 0 0 30px rgba(31, 122, 87, 0.08);
  animation: bannerSlideIn 0.35s cubic-bezier(0.34, 1.56, 0.64, 1);
}

@keyframes bannerSlideIn {
  from { opacity: 0; transform: translateX(-50%) translateY(-16px); }
  to { opacity: 1; transform: translateX(-50%) translateY(0); }
}

.banner-icon {
  font-size: 28px;
  opacity: 0.9;
}

.banner-content {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.banner-label {
  font-size: 16px;
  font-weight: 800;
  color: #1f7a57;
  text-transform: uppercase;
  letter-spacing: 0.1em;
}

.banner-title {
  font-size: 20px;
  font-weight: 900;
  color: #143026;
  letter-spacing: -0.01em;
}

.banner-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.banner-badge {
  font-size: 16px;
  font-weight: 700;
  padding: 6px 14px;
  border-radius: 10px;
  background: rgba(31, 122, 87, 0.1);
  border: 1.5px solid rgba(31, 122, 87, 0.2);
  color: #1f7a57;
}

.banner-badge.primary {
  background: rgba(31, 122, 87, 0.18);
  border-color: rgba(31, 122, 87, 0.35);
  color: #166644;
  font-weight: 800;
}

.banner-badge.prio-urgent {
  background: rgba(185, 66, 66, 0.12);
  border-color: rgba(185, 66, 66, 0.3);
  color: #b94242;
}

.banner-badge.prio-high {
  background: rgba(127, 94, 20, 0.12);
  border-color: rgba(127, 94, 20, 0.3);
  color: #7f5e14;
}

.banner-action {
  padding: 12px 24px;
  border-radius: 12px;
  border: none;
  background: linear-gradient(135deg, rgba(31, 122, 87, 0.85) 0%, rgba(22, 102, 68, 0.9) 100%);
  color: #fff;
  font-size: 18px;
  font-weight: 800;
  cursor: pointer;
  white-space: nowrap;
  min-height: 52px;
  min-width: 110px;
  transition: all 0.2s ease;
  box-shadow: 0 6px 20px rgba(31, 122, 87, 0.3);
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
}

.banner-action:hover:not(:disabled) {
  background: linear-gradient(135deg, rgba(31, 122, 87, 0.95) 0%, rgba(22, 102, 68, 1) 100%);
  transform: translateY(-1px);
  box-shadow: 0 6px 18px rgba(31, 122, 87, 0.35);
}

.banner-action:disabled {
  opacity: 0.7;
  cursor: not-allowed;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.right-stack {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.empty-right {
  border: 1px dashed var(--lt-border);
  border-radius: 22px;
  padding: 18px;
  background: rgba(255, 255, 255, 0.72);
  text-align: center;
}

.empty-icon {
  color: var(--lt-safe);
  opacity: 0.4;
  margin-bottom: 12px;
}

.empty-right h2 {
  margin: 0;
  color: var(--lt-ink);
  font-size: 20px;
}

.empty-right p {
  margin: 8px 0 0;
  color: var(--lt-muted);
  line-height: 1.5;
  font-size: 18px;
}

.empty-guide {
  margin-top: 16px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  text-align: left;
  max-width: 260px;
  margin-left: auto;
  margin-right: auto;
}

.guide-step {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 18px;
  color: color-mix(in srgb, var(--lt-ink) 75%, white);
}

.guide-step .num {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 26px;
  height: 26px;
  border-radius: 999px;
  background: var(--lt-safe);
  color: #fff;
  font-size: 16px;
  font-weight: 700;
  flex-shrink: 0;
}

.handoff-card {
  border: 1px solid var(--lt-border);
  border-radius: 22px;
  background: rgba(255, 255, 255, 0.82);
}

.handoff-card :deep(.kicker) {
  color: var(--lt-safe);
  font-weight: 800;
  letter-spacing: 0.08em;
  font-size: 18px;
  text-transform: uppercase;
}

.hint {
  color: var(--lt-muted);
  font-size: 18px;
}

.form-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.signer-last {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  align-items: baseline;
  color: color-mix(in srgb, var(--lt-ink) 76%, white);
  font-size: 18px;
}

@media (max-width: 720px) {
  .form-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 500px) {
  .elder-context-banner {
    position: static;
    top: auto;
    left: auto;
    transform: none;
    flex-direction: column;
    min-width: 0;
    max-width: 100%;
    padding: 12px 14px;
    border-radius: 14px;
    margin: 0 0 12px;
  }

  .banner-meta {
    gap: 6px;
  }

  .banner-badge {
    font-size: 13px;
    padding: 4px 10px;
  }

  .banner-title {
    font-size: 16px;
  }

  .banner-label {
    font-size: 13px;
  }

  .banner-action {
    align-self: stretch;
    min-height: 44px;
    font-size: 15px;
    padding: 10px 16px;
  }
}
</style>
