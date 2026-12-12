<template>
  <JobSimulatorLayout :current-page="currentPage">
    <main class="job-stage-layout">
      <section class="job-page-grid">
        <article class="job-panel weights-panel">
          <header class="job-head">
            <div>
              <h2>Comparison Preferences</h2>
              <p>Define what matters to you first, then compare offers to avoid focusing only on salary.</p>
            </div>
            <button
              class="job-btn"
              :class="{ loading: isSavingWeights }"
              data-testid="job-offer-save-weights-btn"
              :disabled="isSavingWeights"
              type="button"
              @click="saveWeights"
            >
              <span v-if="isSavingWeights" class="btn-spinner" /> {{ isSavingWeights ? 'Saving...' : 'Save Preferences' }}
            </button>
          </header>

          <div class="job-field-grid">
            <label>
              Salary Weight
              <input v-model.number="weightDraft.salary" max="100" min="0" type="number">
            </label>
            <label>
              Growth Weight
              <input v-model.number="weightDraft.growth" max="100" min="0" type="number">
            </label>
            <label>
              Stability Weight
              <input v-model.number="weightDraft.stability" max="100" min="0" type="number">
            </label>
            <label>
              Commute Weight
              <input v-model.number="weightDraft.commute" max="100" min="0" type="number">
            </label>
          </div>

          <p class="weight-total">Current Total Weight: {{ totalWeight }}</p>

          <article class="intent-card">
            <h3>Intent Settings (Affects Recommendations)</h3>
            <div class="job-field-grid">
              <label>
                Target Role
                <input v-model.trim="intentDraft.role" type="text">
              </label>
              <label>
                Target Industry
                <select v-model="intentDraft.industry">
                  <option v-for="item in industryOptions" :key="item" :value="item">{{ item }}</option>
                </select>
              </label>
              <label>
                Expected Salary
                <input v-model.trim="intentDraft.salary" placeholder="e.g. 25k" type="text">
              </label>
              <label>
                City
                <select v-model="intentDraft.city">
                  <option v-for="item in cityOptions" :key="item" :value="item">{{ item }}</option>
                </select>
              </label>
            </div>
            <div class="action-row">
              <button
                class="job-btn ghost"
                :class="{ loading: isSavingIntent }"
                :disabled="isSavingIntent"
                type="button"
                @click="saveIntent"
              >
                <span v-if="isSavingIntent" class="btn-spinner" /> {{ isSavingIntent ? 'Saving...' : 'Save Intent' }}
              </button>
              <RouterLink class="job-btn ghost" to="/apps/job-simulator">Find Jobs Based on New Intent</RouterLink>
            </div>
          </article>
        </article>

        <article class="job-panel compare-panel">
          <header class="job-head">
            <div>
              <h2>Offer Comparison Results</h2>
              <p>Sorted by score. Scores are for reference only - your personal priorities matter most.</p>
            </div>
          </header>

          <div v-if="store.offerApplications.length > 0" class="offer-list">
            <article
              v-for="item in store.offerApplications"
              :key="item.id"
              class="offer-row"
              :class="{ top: topOffer?.id === item.id }"
              :data-testid="`job-offer-${item.id}`"
            >
              <div>
                <strong>{{ item.companyName }} · {{ item.title }}</strong>
                <span>{{ item.city }} · {{ item.companyIndustry }}</span>
                <small>{{ item.offer?.note }}</small>
              </div>
              <div class="offer-stats">
                <span>Annual {{ item.offer?.annualPackageK }}k</span>
                <span>Growth {{ item.offer?.growthScore }}</span>
                <span>Stability {{ item.offer?.stabilityScore }}</span>
                <span>Commute {{ item.offer?.commuteScore }}</span>
              </div>
              <div class="offer-score">{{ item.offerScore }}</div>
            </article>
          </div>
          <p v-else class="job-inline-note">No offers yet. Go to "Application Progress / Interview Prep" to advance your process.</p>
        </article>

        <aside class="job-panel decision-panel">
          <h2>Decision Advice</h2>
          <p>{{ decisionHint }}</p>
          <div class="job-pill-row">
            <span class="job-pill">Offers {{ store.offerApplications.length }}</span>
            <span class="job-pill">Interview Rate {{ store.stats.interviewRate }}%</span>
            <span class="job-pill">Offer Rate {{ store.stats.offerRate }}%</span>
          </div>
          <div class="action-row">
            <button
              class="job-btn"
              :class="{ loading: isCapturing }"
              data-testid="job-offer-capture-decision-btn"
              :disabled="isCapturing"
              type="button"
              @click="captureDecision"
            >
              <span v-if="isCapturing" class="btn-spinner" /> {{ isCapturing ? 'Recording...' : 'Record This Decision' }}
            </button>
            <RouterLink class="job-btn ghost" to="/apps/job-simulator/history">View Progress</RouterLink>
          </div>
          <p v-if="feedback" class="job-inline-note">{{ feedback }}</p>
        </aside>
      </section>
    </main>
  </JobSimulatorLayout>
</template>

<script setup>
  import { computed, onMounted, reactive, ref } from 'vue'
  import JobSimulatorLayout from '@/apps/job-simulator/components/JobSimulatorLayout.vue'
  import { enterJobStage } from '@/apps/job-simulator/components/stageRuntime'
  import { useJobSimulatorStore } from '@/apps/job-simulator/stores/jobSimulator'
  import { eventBus } from '@/shared/controller'
  import '@/apps/job-simulator/components/job-simulator-pages.css'

  const store = useJobSimulatorStore()
  const currentPage = 'offer'
  const feedback = ref('')
  const isSavingWeights = ref(false)
  const isSavingIntent = ref(false)
  const isCapturing = ref(false)
  let saveWeightsTimer = null
  let saveIntentTimer = null
  let captureTimer = null

  const weightDraft = reactive({
    salary: 35,
    growth: 25,
    stability: 20,
    commute: 20,
  })

  const intentDraft = reactive({
    role: '',
    industry: '',
    salary: '',
    city: '',
  })

  const industryOptions = computed(() => [...new Set(store.jobs.map(item => item.companyIndustry))])
  const cityOptions = computed(() => [...new Set(store.jobs.map(item => item.city))])
  const topOffer = computed(() => store.offerApplications[0] || null)
  const totalWeight = computed(() => {
    return Number(weightDraft.salary || 0)
      + Number(weightDraft.growth || 0)
      + Number(weightDraft.stability || 0)
      + Number(weightDraft.commute || 0)
  })

  const decisionHint = computed(() => {
    if (!topOffer.value) return 'No offers to compare yet. Advance your process to the result stage first.'
    return `${topOffer.value.companyName} has the highest score. Consider commute and growth goals for your final decision.`
  })

  function syncDrafts () {
    Object.assign(weightDraft, store.offerWeights)
    Object.assign(intentDraft, store.intent)
  }

  function saveWeights () {
    if (totalWeight.value <= 0) {
      feedback.value = 'Total weight must be greater than 0.'
      return
    }
    if (saveWeightsTimer) return
    isSavingWeights.value = true
    saveWeightsTimer = setTimeout(() => {
      store.updateOfferWeights({ ...weightDraft })
      feedback.value = 'Comparison preferences saved.'
      isSavingWeights.value = false
      saveWeightsTimer = null
    }, 600)
  }

  function saveIntent () {
    if (saveIntentTimer) return
    isSavingIntent.value = true
    saveIntentTimer = setTimeout(() => {
      store.setIntent({ ...intentDraft })
      feedback.value = 'Intent updated. Recommended jobs will change accordingly.'
      isSavingIntent.value = false
      saveIntentTimer = null
    }, 600)
  }

  function captureDecision () {
    if (captureTimer) return
    isCapturing.value = true
    captureTimer = setTimeout(() => {
      const decision = store.captureOfferDecision()
      feedback.value = decision
        ? 'Decision recorded. You can continue to view it on the Progress page.'
        : 'No offer is available to record.'
      isCapturing.value = false
      captureTimer = null
    }, 600)
  }

  onMounted(() => {
    enterJobStage(store, 'offer')
    syncDrafts()
    store.comparisonViewOpen = true
    eventBus.emit('apps:job-simulator:navigate_to_offers', { target: 'offers' })
  })
</script>

<style scoped>
.weights-panel {
  grid-column: span 4;
}

.compare-panel {
  grid-column: span 5;
}

.decision-panel {
  grid-column: span 3;
}

.weight-total {
  margin: 10px 0 0;
  color: #4e6788;
}

.intent-card {
  margin-top: 12px;
  border: 1px solid #d8e2ef;
  border-radius: 14px;
  padding: 12px;
  background: #fff;
}

.intent-card h3 {
  margin: 0;
  font-size: 16px;
}

.offer-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.offer-row {
  border: 1px solid #d8e2ef;
  border-radius: 14px;
  background: #fff;
  padding: 10px;
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto auto;
  align-items: center;
  gap: 10px;
}

.offer-row.top {
  border-color: #1e69ff;
  box-shadow: 0 0 0 2px rgba(30, 105, 255, 0.14);
}

.offer-row span,
.offer-row small {
  display: block;
  color: #5f6f86;
}

.offer-stats {
  display: flex;
  flex-direction: column;
  gap: 4px;
  color: #4e6788;
  font-size: 12px;
}

.offer-score {
  border-radius: 999px;
  border: 1px solid #d4e0f2;
  background: #eff5ff;
  padding: 8px 12px;
  color: #1e4f9c;
  font-weight: 700;
}

.action-row {
  margin-top: 10px;
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

/* ===== Loading Spinner ===== */
.btn-spinner {
  display: inline-block;
  width: 14px;
  height: 14px;
  border: 2px solid rgba(255, 255, 255, 0.35);
  border-top-color: #fff;
  border-radius: 50%;
  animation: job-spin 0.7s linear infinite;
}

.job-btn.ghost .btn-spinner {
  border-color: rgba(30, 105, 255, 0.35);
  border-top-color: #1e69ff;
}

.job-btn.loading {
  position: relative;
  pointer-events: none;
}

.job-btn.loading::after {
  content: '';
  position: absolute;
  inset: 0;
  background: rgba(255, 255, 255, 0.12);
  border-radius: inherit;
}

@keyframes job-spin {
  to { transform: rotate(360deg); }
}

@media (max-width: 1180px) {
  .weights-panel,
  .compare-panel,
  .decision-panel {
    grid-column: span 12;
  }

  .offer-row {
    grid-template-columns: 1fr;
  }
}
</style>
