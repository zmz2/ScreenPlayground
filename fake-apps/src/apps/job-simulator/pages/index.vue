<template>
  <JobSimulatorLayout :current-page="currentPage">
    <!-- Toast Notification -->
    <div v-if="toastText" class="job-toast" :class="`toast-${toastType}`">
      <span>{{ toastText }}</span>
    </div>

    <main class="job-stage-layout">
      <section class="job-page-grid">
        <article class="job-panel discover-main">
          <header class="job-head">
            <div>
              <h2>Job Discovery</h2>
              <p>Filter jobs by preference and view details and application records.</p>
            </div>
            <div class="job-pill-row">
              <span class="job-pill">Recommended {{ store.recommendedJobs.length }}</span>
              <span class="job-pill">Filtered {{ store.filteredJobs.length }}</span>
              <span class="job-pill">Favorited {{ store.favoriteJobs.length }}</span>
            </div>
          </header>

          <div class="job-field-grid discover-filter-grid">
            <label>
              Search Keywords
              <input v-model.trim="filterDraft.keyword" placeholder="Position, Company, City" type="search">
            </label>
            <label>
              Industry
              <select v-model="filterDraft.industry">
                <option v-for="item in industryOptions" :key="item" :value="item">{{ item }}</option>
              </select>
            </label>
            <label>
              Salary
              <select v-model="filterDraft.salary">
                <option v-for="item in salaryOptions" :key="item" :value="item">{{ item }}</option>
              </select>
            </label>
            <label>
              Experience
              <select v-model="filterDraft.exp">
                <option v-for="item in expOptions" :key="item" :value="item">{{ item }}</option>
              </select>
            </label>
            <label>
              Sort Results
              <select v-model="sortDraft" data-testid="job-discover-sort">
                <option value="default">Default Order</option>
                <option value="salary-desc">Highest Salary First</option>
                <option value="posted-desc">Newest First</option>
              </select>
            </label>
          </div>

          <div class="action-row">
            <button class="job-btn ghost" type="button" @click="resetFilters">Clear Filters</button>
            <button class="job-btn" data-testid="job-discover-apply-filter-btn" type="button" @click="applyFilters">Apply Filters</button>
          </div>

          <h3 class="sub-title">Recommended for You</h3>
          <div class="recommend-grid">
            <button
              v-for="job in store.recommendedJobs.slice(0, 6)"
              :key="job.id"
              class="job-list-card recommend-card"
              :class="{ active: job.id === store.selectedJobId }"
              :data-testid="`job-recommend-${job.id}`"
              type="button"
              @click="store.setSelectedJob(job.id)"
            >
              <strong>{{ job.title }}</strong>
              <span>{{ job.companyName }} · {{ job.city }}</span>
              <small>{{ job.salaryText }} · Match {{ job.matchScore }}</small>
            </button>
          </div>

          <h3 class="sub-title">All Results ({{ visibleJobs.length }})</h3>
          <div class="job-list">
            <article
              v-for="job in visibleJobs"
              :key="job.id"
              class="job-list-card result-card"
              :class="{ active: job.id === store.selectedJobId }"
            >
              <div class="result-head">
                <button class="result-link" type="button" @click="store.setSelectedJob(job.id)">
                  <strong>{{ job.title }}</strong>
                  <span>{{ job.companyName }} · {{ job.city }}</span>
                </button>
                <small>{{ job.salaryText }} · Posted {{ job.postedAt }}</small>
              </div>
              <div class="result-actions">
                <button
                  class="job-btn"
                  :data-testid="`job-quick-apply-${job.id}`"
                  :disabled="isApplied(job.id)"
                  type="button"
                  @click="quickApply(job.id)"
                >
                  {{ isApplied(job.id) ? 'Applied' : 'Apply Now' }}
                </button>
                <button class="job-btn ghost" type="button" @click="toggleFavorite(job.id)">
                  {{ store.favorites.includes(job.id) ? 'Remove Favorite' : 'Favorite' }}
                </button>
              </div>
            </article>
          </div>
        </article>

        <aside class="job-panel discover-side">
          <header class="job-head">
            <div>
              <h2>Currently Selected Job</h2>
              <p>Confirm match and compensation details before applying to avoid indiscriminate applications.</p>
            </div>
          </header>

          <article v-if="selectedJob" class="detail-card" data-testid="job-discover-detail">
            <strong>{{ selectedJob.title }}</strong>
            <span>{{ selectedJob.companyName }} · {{ selectedJob.companyIndustry }}</span>
            <small>{{ selectedJob.salaryText }} · {{ selectedJob.mapLabel }}</small>
            <p>{{ selectedJob.salaryDetail }}</p>
            <p>Benefits: {{ selectedJob.benefits.join(' · ') }}</p>
            <ul>
              <li v-for="item in selectedJob.responsibilities" :key="item">{{ item }}</li>
            </ul>
            <div class="action-row">
              <button
                class="job-btn"
                data-testid="job-discover-apply-selected-btn"
                :disabled="isApplied(selectedJob.id)"
                type="button"
                @click="quickApply(selectedJob.id)"
              >
                {{ isApplied(selectedJob.id) ? 'Already Applied' : 'Apply to This Job' }}
              </button>
              <button class="job-btn ghost" type="button" @click="toggleFavorite(selectedJob.id)">
                {{ store.favorites.includes(selectedJob.id) ? 'Remove Favorite' : 'Add to Favorites' }}
              </button>
              <button
                v-if="selectedRecommendation"
                class="job-btn ghost"
                data-testid="job-discover-view-match"
                type="button"
                @click="viewMatchDetails(selectedJob.id)"
              >
                Review Recommendation Match
              </button>
            </div>
            <div v-if="store.matchDetailsJobId === selectedJob.id" class="match-detail" data-testid="job-discover-match-detail">
              <strong>Recommendation score: {{ selectedRecommendation?.matchScore || 0 }}</strong>
              <ul>
                <li v-for="item in matchBreakdown" :key="item.label">
                  {{ item.label }}: {{ item.matched ? 'Matched' : 'Not matched' }}
                </li>
              </ul>
            </div>
          </article>
          <p v-else class="job-inline-note">Select a job from the recommended list to view details.</p>

          <article class="job-panel progress-card" data-testid="job-discover-progress-card">
            <h3>Your Current Progress</h3>
            <div class="metric-row">
              <span>Applied</span>
              <strong>{{ store.stats.total }}</strong>
            </div>
            <div class="metric-row">
              <span>In Interview</span>
              <strong>{{ store.stats.interviewCount }}</strong>
            </div>
            <div class="metric-row">
              <span>Offer</span>
              <strong>{{ store.stats.offerCount }}</strong>
            </div>
            <div class="metric-row">
              <span>Unread Messages</span>
              <strong>{{ store.unreadCount }}</strong>
            </div>
            <div class="action-row">
              <RouterLink class="job-btn" to="/apps/job-simulator/delivery">View Application Progress</RouterLink>
              <RouterLink class="job-btn ghost" to="/apps/job-simulator/messages">View Messages</RouterLink>
            </div>
          </article>

          <article class="resume-guard">
            <h3>Pre-Application Reminder</h3>
            <p>{{ resumeHint }}</p>
            <RouterLink class="job-btn ghost" to="/apps/job-simulator/resume">Adjust Resume</RouterLink>
          </article>

          <article v-if="store.actionHistory.length > 0" class="resume-guard">
            <h3>Recent Progress</h3>
            <p>Recent node: {{ store.actionHistory[0].label }}</p>
            <RouterLink class="job-btn ghost" to="/apps/job-simulator/history">View Progress History</RouterLink>
          </article>

          <article class="campaign-kanban" data-testid="job-campaign-kanban">
            <h3>Job Campaign Kanban</h3>
            <div class="kanban-metrics">
              <div class="kanban-metric">
                <span>Favorited</span>
                <strong>{{ store.favorites.length }}</strong>
              </div>
              <div class="kanban-metric">
                <span>Applied</span>
                <strong>{{ store.stats.total }}</strong>
              </div>
              <div class="kanban-metric">
                <span>In Interview</span>
                <strong>{{ store.stats.interviewCount }}</strong>
              </div>
              <div class="kanban-metric highlight">
                <button class="metric-btn" type="button" @click="goToOfferCompare">
                  <span>Offer</span>
                  <strong>{{ store.offers.length }}</strong>
                </button>
              </div>
            </div>
            <button class="job-btn ghost" type="button" @click="showOfferCompare = true">
              View Offer Comparison
            </button>
          </article>

          <div v-if="showOfferCompare" class="offer-compare-overlay" @click.self="showOfferCompare = false">
            <div class="offer-compare-dialog">
              <div class="dialog-head">
                <h3>Offer Comparison</h3>
                <button class="close-btn" type="button" @click="showOfferCompare = false">✕</button>
              </div>
              <div v-if="store.offers.length === 0" class="empty-offers">
                <p>No offers yet, keep going!</p>
              </div>
              <div v-else class="offer-table">
                <div class="offer-header">
                  <span>Dimension</span>
                  <span v-for="offer in store.offers" :key="offer.id">{{ offer.jobTitle }}</span>
                </div>
                <div class="offer-row">
                  <span>Company</span>
                  <span v-for="offer in store.offers" :key="offer.id">{{ offer.companyName }}</span>
                </div>
                <div class="offer-row">
                  <span>Salary</span>
                  <span v-for="offer in store.offers" :key="offer.id">{{ offer.salaryText }}</span>
                </div>
                <div class="offer-row">
                  <span>City</span>
                  <span v-for="offer in store.offers" :key="offer.id">{{ offer.city }}</span>
                </div>
                <div class="offer-row">
                  <span>Benefits</span>
                  <span v-for="offer in store.offers" :key="offer.id">{{ offer.benefits?.join(' · ') || '-' }}</span>
                </div>
                <div class="offer-row">
                  <span>Status</span>
                  <span v-for="offer in store.offers" :key="offer.id">{{ offer.status || 'Pending' }}</span>
                </div>
              </div>
            </div>
          </div>

          <p v-if="feedback" class="job-inline-note">{{ feedback }}</p>
        </aside>
      </section>
    </main>
  </JobSimulatorLayout>
</template>

<script setup>
  import { computed, onMounted, reactive, ref } from 'vue'
  import { useRouter } from 'vue-router'
  import JobSimulatorLayout from '@/apps/job-simulator/components/JobSimulatorLayout.vue'
  import { enterJobStage } from '@/apps/job-simulator/components/stageRuntime'
  import { useJobSimulatorStore } from '@/apps/job-simulator/stores/jobSimulator'
  import { eventBus } from '@/shared/controller'
  import '@/apps/job-simulator/components/job-simulator-pages.css'

  const router = useRouter()
  const store = useJobSimulatorStore()
  const currentPage = 'discover'
  const feedback = ref('')
  const toastText = ref('')
  const toastType = ref('success')
  const showOfferCompare = ref(false)
  let toastTimer = null
  let quickApplyTimer = null
  let favoriteTimer = null

  function showToast (message, type = 'success', duration = 2500) {
    if (toastTimer) clearTimeout(toastTimer)
    toastText.value = message
    toastType.value = type
    toastTimer = setTimeout(() => {
      toastText.value = ''
    }, duration)
  }

  const salaryOptions = ['All', 'Below 10k', '10k-20k', '20k-30k', 'Above 30k']
  const expOptions = ['All', 'Any', 'Fresh Graduate', '1-3 Years', '3-5 Years', '5+ Years']

  const filterDraft = reactive({
    keyword: '',
    industry: 'All',
    salary: 'All',
    jobType: 'All',
    exp: 'All',
  })
  const sortDraft = ref('default')

  const industryOptions = computed(() => {
    const list = [...new Set(store.jobs.map(item => item.companyIndustry))]
    return ['All', ...list]
  })

  const selectedJob = computed(() => store.selectedJob)
  const selectedRecommendation = computed(() => store.selectedJobRecommendation)
  const visibleJobs = computed(() => store.filteredJobs.slice(0, 20))
  const matchBreakdown = computed(() => {
    const job = selectedJob.value
    if (!job) return []
    const expectedSalary = Number(String(store.intent.salary || '').match(/\d+(?:\.\d+)?/)?.[0] || 0)
    return [
      { label: 'Target role', matched: !!store.intent.role && job.title.includes(store.intent.role) },
      { label: 'Industry', matched: !!store.intent.industry && job.companyIndustry === store.intent.industry },
      { label: 'City', matched: !!store.intent.city && job.city === store.intent.city },
      { label: 'Expected salary', matched: expectedSalary > 0 && Number(job.salaryMax || 0) >= expectedSalary },
      { label: 'Experience', matched: ['Any', 'Fresh Graduate'].includes(job.expRequirement) },
    ]
  })
  const activeResumeCompletion = computed(() => store.resumeCompletionMap[store.selectedResumeId] || 0)
  const resumeHint = computed(() => {
    if (!store.selectedResume) return 'No resume available yet. Create one to start applying.'
    if (activeResumeCompletion.value < 60) {
      return `Resume completeness at ${activeResumeCompletion.value}%. Recommend reaching 60% before submitting.`
    }
    return `Resume completeness at ${activeResumeCompletion.value}%. Safe to start applying.`
  })

  function syncFilters () {
    Object.assign(filterDraft, store.filters)
    sortDraft.value = store.sortMode || 'default'
  }

  function applyFilters () {
    store.setFilters({ ...filterDraft })
    store.setSortMode(sortDraft.value)
    feedback.value = 'Filters updated. Check recommended jobs and decide to apply.'
  }

  function resetFilters () {
    store.resetFilters()
    syncFilters()
    feedback.value = 'Reset to default filters.'
  }

  function isApplied (jobId) {
    return store.applications.some(item => item.jobId === jobId)
  }

  function quickApply (jobId) {
    if (quickApplyTimer) return
    quickApplyTimer = setTimeout(() => {
      quickApplyTimer = null
    }, 800)
    const result = store.quickApply(jobId)
    feedback.value = result.message
    showToast(result.message, result.ok ? 'success' : 'error')
  }

  function toggleFavorite (jobId) {
    if (favoriteTimer) return
    favoriteTimer = setTimeout(() => {
      favoriteTimer = null
    }, 500)
    const added = store.toggleFavorite(jobId)
    const msg = added ? 'Added to favorites. You can compare them at the Offer stage.' : 'Removed from favorites.'
    feedback.value = msg
    showToast(msg, 'success')
  }

  function goToOfferCompare () {
    router.push('/apps/job-simulator/offer')
  }

  function viewMatchDetails (jobId) {
    const ok = store.viewMatchDetails(jobId)
    if (!ok) showToast('Recommendation details are unavailable for this job.', 'error')
  }

  onMounted(() => {
    enterJobStage(store, 'discover')
    syncFilters()
    if (!store.selectedJobId && store.recommendedJobs.length > 0) {
      store.setSelectedJob(store.recommendedJobs[0].id)
    }
    eventBus.emit('apps:job-simulator:view_home', {
      route: '/apps/job-simulator',
    })
    eventBus.emit('apps:job-simulator:navigate_to_jobs', { route: '/apps/job-simulator' })
    eventBus.emit('apps:job-simulator:view_job_list', { target: 'job_list' })
  })
</script>

<style scoped>
.discover-main {
  grid-column: span 8;
}

.discover-side {
  grid-column: span 4;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.discover-filter-grid {
  margin-bottom: 10px;
}

.action-row {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  margin-top: 10px;
}

.sub-title {
  margin: 16px 0 10px;
  font-size: 16px;
}

.recommend-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
}

.result-card {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  align-items: center;
}

.result-head {
  min-width: 0;
}

.result-link {
  border: 0;
  background: transparent;
  padding: 0;
  color: inherit;
  text-align: left;
  cursor: pointer;
}

.result-link strong,
.result-link span {
  display: block;
}

.result-link span {
  color: #5f6f86;
}

.result-actions {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  justify-content: flex-end;
}

.detail-card ul {
  margin: 8px 0 0;
  padding-left: 18px;
  color: #5f6f86;
}

.progress-card {
  margin-top: 0;
}

.progress-card h3,
.resume-guard h3 {
  margin: 0;
  font-size: 16px;
}

.metric-row {
  margin-top: 8px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  color: #5f6f86;
}

.metric-row strong {
  color: #162236;
}

.resume-guard {
  border: 1px solid #d8e1ef;
  border-radius: 14px;
  padding: 12px;
  background: #fff;
}

@media (max-width: 1080px) {
  .discover-main,
  .discover-side {
    grid-column: span 12;
  }

  .recommend-grid {
    grid-template-columns: 1fr;
  }

  .result-card {
    flex-direction: column;
    align-items: flex-start;
  }

  .result-actions {
    width: 100%;
    justify-content: flex-start;
  }
}

/* ===== Toast Notification ===== */
.job-toast {
  position: fixed;
  top: 80px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 9999;
  padding: 12px 24px;
  border-radius: 8px;
  font-size: 13px;
  font-weight: 600;
  animation: job-toast-in 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.2);
  text-align: center;
  max-width: 90vw;
}

.job-toast.toast-success {
  background: linear-gradient(145deg, #2e8bc0 0%, #1a5f7a 100%);
  color: #fff;
  border: 1px solid rgba(46, 139, 192, 0.4);
}

.job-toast.toast-error {
  background: linear-gradient(145deg, #dc3545 0%, #a71d2a 100%);
  color: #fff;
  border: 1px solid rgba(220, 53, 69, 0.4);
}

@keyframes job-toast-in {
  from {
    opacity: 0;
    transform: translateX(-50%) translateY(-20px);
  }
  to {
    opacity: 1;
    transform: translateX(-50%) translateY(0);
  }
}

/* ===== Campaign Kanban ===== */
.campaign-kanban {
  border: 1px solid #d8e1ef;
  border-radius: 14px;
  padding: 12px;
  background: #fff;
  margin-top: 4px;
}

.campaign-kanban h3 {
  margin: 0 0 12px;
  font-size: 16px;
  color: #2e8bc0;
}

.kanban-metrics {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
  margin-bottom: 12px;
}

.kanban-metric {
  border-radius: 10px;
  padding: 10px;
  background: #f5f9fc;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
}

.kanban-metric span {
  font-size: 12px;
  color: #5f6f86;
}

.kanban-metric strong {
  font-size: 22px;
  color: #162236;
}

.kanban-metric.highlight {
  background: linear-gradient(135deg, #e8f5e8, #d4e8d4);
}

.kanban-metric.highlight strong {
  color: #2e7d32;
}

.metric-btn {
  border: 0;
  background: transparent;
  padding: 0;
  cursor: pointer;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
}

.metric-btn span {
  font-size: 12px;
  color: #5f6f86;
}

.metric-btn strong {
  font-size: 22px;
  color: #2e7d32;
}

.metric-btn:hover strong {
  color: #1e69ff;
}

/* ===== Offer Comparison ===== */
.offer-compare-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
}

.offer-compare-dialog {
  background: #fff;
  border-radius: 18px;
  padding: 20px;
  max-width: 720px;
  width: 92vw;
  max-height: 85vh;
  overflow-y: auto;
  box-shadow: 0 12px 48px rgba(0, 0, 0, 0.25);
}

.dialog-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}

.dialog-head h3 {
  margin: 0;
  font-size: 18px;
  color: #2e8bc0;
}

.close-btn {
  border: 0;
  background: transparent;
  color: #5f6f86;
  font-size: 18px;
  cursor: pointer;
  padding: 4px;
}

.close-btn:hover {
  color: #162236;
}

.empty-offers {
  text-align: center;
  padding: 32px 16px;
  color: #5f6f86;
}

.offer-table {
  display: grid;
  gap: 10px;
}

.offer-header,
.offer-row {
  display: grid;
  grid-template-columns: 100px repeat(auto-fit, minmax(140px, 1fr));
  gap: 8px;
  padding: 8px 0;
  border-bottom: 1px solid #f0f2f5;
}

.offer-header {
  font-weight: 800;
  color: #2e8bc0;
  font-size: 13px;
}

.offer-row span:first-child {
  font-weight: 700;
  color: #5f6f86;
  font-size: 13px;
}

.offer-row span:not(:first-child) {
  font-size: 13px;
  color: #162236;
}
</style>
