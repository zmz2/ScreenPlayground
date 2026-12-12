<template>
  <JobSimulatorLayout :current-page="currentPage">
    <main class="job-stage-layout">
      <section class="job-page-grid">
        <article class="job-panel referral-post-panel">
          <header class="job-head">
            <div>
              <h2>Post Referral</h2>
              <p>Post referral opportunities based on your resume and company information.</p>
            </div>
            <button class="job-btn" type="button" @click="showCreateDialog = true">
              Post Referral
            </button>
          </header>

          <div class="job-field-grid">
            <label>
              Company Name
              <input v-model="createDraft.company" placeholder="e.g. ByteDance" type="text">
            </label>
            <label>
              Position Title
              <input v-model="createDraft.role" placeholder="e.g. Frontend Engineer" type="text">
            </label>
            <label>
              Referral Description
              <textarea v-model="createDraft.content" placeholder="Briefly describe referral advantages..." rows="2" />
            </label>
          </div>
          <div class="action-row">
            <button class="job-btn" type="button" @click="publishReferral">Post</button>
            <button class="job-btn ghost" type="button" @click="resetCreateDraft">Clear</button>
          </div>
        </article>

        <article class="job-panel referral-stats-panel">
          <h2>My Referral Data</h2>
          <div class="referral-metrics">
            <div class="metric-item">
              <span>Influence Score</span>
              <strong>{{ store.influenceScore }}</strong>
            </div>
            <div class="metric-item">
              <span>Referrals Posted</span>
              <strong>{{ store.userReferrals.length }}</strong>
            </div>
            <div class="metric-item">
              <span>Referrals Applied</span>
              <strong>{{ appliedReferralCount }}</strong>
            </div>
          </div>
        </article>

        <article class="job-panel referral-list-panel">
          <header class="job-head">
            <div>
              <h2>Referral Marketplace</h2>
              <p>Browse and apply for others' referral opportunities.</p>
            </div>
          </header>

          <div class="referral-grid">
            <div
              v-for="post in store.referralWall"
              :key="post.id"
              class="referral-card"
              :class="{ applied: post.applied, 'user-created': post.isUserCreated }"
            >
              <div class="card-header">
                <div class="poster-info">
                  <span class="poster-avatar">{{ post.poster.charAt(0) }}</span>
                  <div>
                    <strong>{{ post.title }}</strong>
                    <small>{{ post.poster }} · {{ post.createdAt }}</small>
                  </div>
                </div>
                <span class="referral-level">Lv.{{ post.level }}</span>
              </div>
              <p class="card-content">{{ post.content }}</p>
              <div class="card-stats">
                <span class="stat"><i class="stat-icon">👥</i> {{ post.applicants }} applicants</span>
                <span class="stat"><i class="stat-icon">📊</i> Success Rate {{ post.successRate }}%</span>
              </div>
              <div class="card-actions">
                <button
                  class="job-btn"
                  :class="{ 'btn-success': post.applied }"
                  :disabled="post.applied || post.poster === 'Me'"
                  type="button"
                  @click="applyReferral(post.id)"
                >
                  {{ post.applied ? 'Applied' : post.poster === 'Me' ? 'My Referral' : 'Apply' }}
                </button>
                <button
                  v-if="post.applied && post.isUserCreated === false"
                  class="job-btn ghost"
                  type="button"
                  @click="showReferralDetail(post)"
                >
                  View Details
                </button>
              </div>
            </div>
          </div>
        </article>
      </section>

      <!-- Referral Detail Modal -->
      <div v-if="showDetail" class="overlay" @click.self="showDetail = false">
        <div class="modal">
          <div class="modal-head">
            <h3>{{ selectedReferral?.title }}</h3>
            <button class="close-btn" type="button" @click="showDetail = false">✕</button>
          </div>
          <div class="modal-body">
            <p><strong>Company:</strong> {{ selectedReferral?.company }}</p>
            <p><strong>Position:</strong> {{ selectedReferral?.role }}</p>
            <p><strong>Referrer:</strong> {{ selectedReferral?.poster }}</p>
            <p><strong>Description:</strong> {{ selectedReferral?.content }}</p>
            <p><strong>Success Rate:</strong> {{ selectedReferral?.successRate }}%</p>
            <p><strong>Status:</strong> {{ selectedReferral?.applied ? 'Applied' : 'Not Applied' }}</p>
          </div>
        </div>
      </div>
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
  const currentPage = 'referral'
  const showDetail = ref(false)
  const selectedReferral = ref(null)
  const feedback = ref('')

  const createDraft = reactive({
    company: '',
    role: '',
    content: '',
  })

  const appliedReferralCount = computed(() => {
    return store.referralWall.filter(r => r.applied && r.poster !== 'Me').length
  })

  function showReferralDetail (post) {
    selectedReferral.value = post
    showDetail.value = true
  }

  function publishReferral () {
    if (!createDraft.company.trim()) {
      feedback.value = 'Please enter company name'
      return
    }
    if (!createDraft.role.trim()) {
      feedback.value = 'Please enter position title'
      return
    }

    const result = store.createReferralPost({
      company: createDraft.company.trim(),
      role: createDraft.role.trim(),
      content: createDraft.content.trim(),
    })

    feedback.value = result.message
    if (result.ok) {
      resetCreateDraft()
    }
  }

  function resetCreateDraft () {
    createDraft.company
      = createDraft.role
      = createDraft.content = ''
  }

  function applyReferral (referralId) {
    const result = store.applyForReferral(referralId)
    feedback.value = result.message

    if (result.passed) {
      store.awardInfluencePoints(referralId)
    }
  }

  onMounted(() => {
    enterJobStage(store, 'referral')
    eventBus.emit('apps:job-simulator:analyze_company_openings', { target: 'company_openings' })
    eventBus.emit('apps:job-simulator:identify_top_company', { target: 'top_company' })
    eventBus.emit('apps:job-simulator:find_referral_connection', { target: 'referral_connection' })
    eventBus.emit('apps:job-simulator:identify_newest_job_at_company', { target: 'newest_job_at_company' })
  })
</script>

<style scoped>
.referral-post-panel {
  grid-column: span 8;
}

.referral-stats-panel {
  grid-column: span 4;
}

.referral-list-panel {
  grid-column: span 12;
}

.referral-metrics {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 12px;
}

.metric-item {
  border: 1px solid #d8e2ef;
  border-radius: 14px;
  padding: 12px;
  background: #f9fbff;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
}

.metric-item span {
  font-size: 13px;
  color: #5f6f86;
}

.metric-item strong {
  font-size: 24px;
  color: #2e8bc0;
}

.referral-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 12px;
}

.referral-card {
  border: 1px solid #d8e2ef;
  border-radius: 14px;
  padding: 14px;
  background: #fff;
}

.referral-card.applied {
  border-color: #22b48a;
  background: #f0faf6;
}

.referral-card.user-created {
  border-color: #1e69ff;
  background: #eef4ff;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10px;
}

.poster-info {
  display: flex;
  gap: 8px;
  align-items: center;
}

.poster-avatar {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: linear-gradient(135deg, #2e8bc0, #1a5f7a);
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 700;
  font-size: 14px;
}

.poster-info div {
  display: flex;
  flex-direction: column;
}

.poster-info strong {
  font-size: 14px;
}

.poster-info small {
  font-size: 12px;
  color: #5f6f86;
}

.referral-level {
  padding: 4px 8px;
  background: linear-gradient(135deg, #ffeaa7, #fdcb6e);
  border-radius: 999px;
  font-size: 12px;
  font-weight: 700;
  color: #333;
}

.card-content {
  margin: 0 0 10px;
  font-size: 13px;
  color: #4e6788;
  line-height: 1.5;
}

.card-stats {
  display: flex;
  gap: 12px;
  margin-bottom: 10px;
  font-size: 12px;
  color: #5f6f86;
}

.stat-icon {
  margin-right: 4px;
}

.card-actions {
  display: flex;
  gap: 8px;
}

.btn-success {
  background: #22b48a;
  border-color: #22b48a;
  color: #fff;
}

.overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.4);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 999;
}

.modal {
  background: #fff;
  border-radius: 18px;
  padding: 20px;
  max-width: 560px;
  width: 90%;
  max-height: 80vh;
  overflow-y: auto;
}

.modal-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}

.modal-head h3 {
  margin: 0;
  font-size: 18px;
  color: #2e8bc0;
}

.close-btn {
  border: 0;
  background: transparent;
  font-size: 20px;
  color: #5f6f86;
  cursor: pointer;
  padding: 4px 8px;
}

.modal-body {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.modal-body p {
  margin: 0;
  font-size: 14px;
}

.modal-body strong {
  color: #2e8bc0;
}

@media (max-width: 1200px) {
  .referral-post-panel,
  .referral-stats-panel,
  .referral-list-panel {
    grid-column: span 12;
  }

  .referral-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (max-width: 768px) {
  .referral-grid {
    grid-template-columns: 1fr;
  }

  .referral-metrics {
    grid-template-columns: 1fr;
  }
}

.action-row {
  display: flex;
  gap: 8px;
  margin-top: 12px;
}
</style>
