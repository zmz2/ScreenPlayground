<template>
  <JobSimulatorLayout :current-page="currentPage">
    <main class="job-stage-layout">
      <section class="job-page-grid">
        <article class="job-panel delivery-board-panel">
          <header class="job-head">
            <div>
              <h2>Application Stage Checklist</h2>
              <p>Each application only appears in one stage.</p>
            </div>
            <div class="action-row">
              <button
                class="job-btn warn"
                :class="{ loading: isClearing }"
                data-testid="job-delivery-clear-btn"
                :disabled="isClearing"
                type="button"
                @click="clearPipeline"
              >
                <span v-if="isClearing" class="btn-spinner" /> {{ isClearing ? 'Clearing...' : 'Clear Applications' }}
              </button>
            </div>
          </header>

          <div class="stage-grid">
            <section v-for="(list, stage) in store.applicationBuckets" :key="stage" class="stage-column">
              <div class="stage-head">
                <strong>{{ stage }}</strong>
                <span>{{ list.length }}</span>
              </div>
              <div class="job-list">
                <button
                  v-for="item in list"
                  :key="item.id"
                  class="job-list-card"
                  :class="{ active: item.id === store.ui.selectedApplicationId }"
                  :data-testid="`job-application-${item.id}`"
                  type="button"
                  @click="store.setSelectedApplication(item.id)"
                >
                  <div class="application-card-header">
                    <strong>{{ item.title }}</strong>
                    <span v-if="item.id === store.ui.selectedApplicationId" class="selected-badge">Selected</span>
                  </div>
                  <span>{{ item.companyName }}</span>
                  <small>{{ item.appliedAt }}</small>
                </button>
                <p v-if="list.length === 0" class="stage-empty">No applications in this stage</p>
              </div>
            </section>
          </div>
        </article>

        <article class="job-panel delivery-detail-panel">
          <header class="job-head">
            <div>
              <h2>Application Details</h2>
              <p v-if="selectedApplication">{{ selectedApplication.companyName }} · {{ selectedApplication.title }}</p>
              <p v-else>Select an application from the list on the left to view details.</p>
            </div>
            <div v-if="selectedApplication" class="action-row">
              <button
                class="job-btn"
                :class="{ loading: advancingId === selectedApplication.id }"
                data-testid="job-delivery-advance-btn"
                :disabled="advancingId !== ''"
                type="button"
                @click="advanceSelected"
              >
                <span v-if="advancingId === selectedApplication.id" class="btn-spinner" /> {{ advancingId === selectedApplication.id ? 'Advancing...' : 'Advance to Next Stage' }}
              </button>
              <button
                class="job-btn ghost"
                :class="{ loading: schedulingId === selectedApplication.id }"
                data-testid="job-delivery-schedule-btn"
                :disabled="!canScheduleInterview || schedulingId !== ''"
                type="button"
                @click="scheduleInterview"
              >
                <span v-if="schedulingId === selectedApplication.id" class="btn-spinner" /> {{ schedulingId === selectedApplication.id ? 'Scheduling...' : 'Select Interview Time' }}
              </button>
              <button
                class="job-btn warn"
                data-testid="job-delivery-withdraw-btn"
                :disabled="isWithdrawing"
                type="button"
                @click="withdrawSelected"
              >
                <span v-if="isWithdrawing" class="btn-spinner" /> {{ isWithdrawing ? 'Withdrawing...' : 'Withdraw Application' }}
              </button>
            </div>
          </header>

          <article v-if="selectedApplication" class="detail-shell" data-testid="job-delivery-selected-stage">
            <div class="detail-metrics">
              <span class="job-pill">Current Stage: {{ selectedApplication.stage }}</span>
              <span class="job-pill">Status: {{ selectedApplication.status }}</span>
              <span class="job-pill">Applied: {{ selectedApplication.appliedAt }}</span>
            </div>
            <p v-if="selectedApplication.rejectReason" class="reject-note">Rejection Reason: {{ selectedApplication.rejectReason }}</p>

            <ol class="timeline-list">
              <li v-for="item in selectedApplication.timeline" :key="item.id">
                <strong>{{ item.stage }}</strong>
                <span>{{ item.note || 'Process Update' }}</span>
                <small>{{ item.at }}</small>
              </li>
            </ol>
          </article>

          <p v-if="feedback" class="job-inline-note">{{ feedback }}</p>
        </article>

        <aside class="job-panel delivery-guide-panel">
          <h2>Status Summary</h2>
          <p>{{ nextActionHint }}</p>
          <div class="job-pill-row">
            <span class="job-pill">Total {{ store.stats.total }}</span>
            <span class="job-pill">Interviews {{ store.stats.interviewCount }}</span>
            <span class="job-pill">Offers {{ store.stats.offerCount }}</span>
          </div>
          <div class="action-row">
            <RouterLink class="job-btn" to="/apps/job-simulator/interview">Interview Prep</RouterLink>
            <RouterLink class="job-btn ghost" to="/apps/job-simulator/messages">Messages</RouterLink>
          </div>
          <p class="helper-note">If progress stalls, try refreshing once. If the list is empty, go to "Discover Jobs" to add new applications.</p>
        </aside>
      </section>
    </main>
  </JobSimulatorLayout>
</template>

<script setup>
  import { computed, onMounted, ref } from 'vue'
  import JobSimulatorLayout from '@/apps/job-simulator/components/JobSimulatorLayout.vue'
  import { enterJobStage, todayKey } from '@/apps/job-simulator/components/stageRuntime'
  import { useJobSimulatorStore } from '@/apps/job-simulator/stores/jobSimulator'
  import { eventBus } from '@/shared/controller'
  import '@/apps/job-simulator/components/job-simulator-pages.css'

  const store = useJobSimulatorStore()
  const currentPage = 'delivery'
  const feedback = ref('')
  const isRefreshing = ref(false)
  const isClearing = ref(false)
  const isAdvancing = ref(false)
  const isScheduling = ref(false)
  const isWithdrawing = ref(false)
  let refreshTimer = null
  let clearTimer = null
  let advanceTimer = null
  let scheduleTimer = null
  let withdrawTimer = null

  // Individual loading states for better UX
  const advancingId = ref('')
  const schedulingId = ref('')

  const selectedApplication = computed(() => store.selectedApplication)
  const canScheduleInterview = computed(() => {
    const stage = selectedApplication.value?.stage
    return stage === 'Interview Invitation' || stage === 'Pending Result'
  })

  const nextActionHint = computed(() => {
    const current = selectedApplication.value
    if (!current && !store.stats.total) return 'No applications yet.'
    if (!current) return 'Select an application from the list to view the current stage.'
    if (current.stage === 'Application Submitted' || current.stage === 'Resume Viewed') return 'This application is still in initial screening.'
    if (current.stage === 'Initial Screening Passed') return 'This application has moved to interview scheduling.'
    if (current.stage === 'Interview Invitation' || current.stage === 'Pending Result') return 'This application is waiting for interview or result update.'
    if (current.stage === 'Offer Sent') return 'This application has moved to the offer comparison stage.'
    return 'This application has ended. You can review key milestones on the "Progress Record" page.'
  })

  function ensureSelection () {
    if (!store.ui.selectedApplicationId && store.applications.length > 0) {
      store.setSelectedApplication(store.applications[0].id)
    }
  }

  function refreshStatuses () {
    if (refreshTimer) return
    isRefreshing.value = true
    refreshTimer = setTimeout(() => {
      const count = store.refreshStatuses()
      feedback.value = count ? `Refreshed ${count} application(s).` : 'No applications to refresh.'
      isRefreshing.value = false
      refreshTimer = null
    }, 600)
  }

  function clearPipeline () {
    if (clearTimer) return
    isClearing.value = true
    clearTimer = setTimeout(() => {
      store.clearApplicationsOnly()
      feedback.value = 'Cleared all applications, interviews, and messages.'
      isClearing.value = false
      clearTimer = null
    }, 600)
  }

  function advanceSelected () {
    if (!selectedApplication.value) {
      feedback.value = 'Please select an application.'
      return
    }
    if (advanceTimer) return
    advancingId.value = selectedApplication.value.id
    advanceTimer = setTimeout(() => {
      const result = store.advanceApplication(selectedApplication.value.id, 'manual')
      feedback.value = result.ok ? `Advanced to: ${result.message}` : result.message
      advancingId.value = ''
      advanceTimer = null
    }, 600)
  }

  function scheduleInterview () {
    if (!selectedApplication.value) return
    if (scheduleTimer) return
    schedulingId.value = selectedApplication.value.id
    scheduleTimer = setTimeout(() => {
      const result = store.scheduleInterview(selectedApplication.value.id, {
        date: todayKey(),
        slot: 'Today 3:00 PM',
        mode: 'Video',
      })
      feedback.value = result.ok ? 'Interview time scheduled.' : result.message
      schedulingId.value = ''
      scheduleTimer = null
    }, 600)
  }

  function withdrawSelected () {
    if (!selectedApplication.value) return
    if (withdrawTimer) return
    isWithdrawing.value = true
    withdrawTimer = setTimeout(() => {
      const result = store.withdrawApplication(selectedApplication.value.id)
      feedback.value = result.ok ? 'Application withdrawn.' : result.message
      isWithdrawing.value = false
      withdrawTimer = null
    }, 600)
  }

  onMounted(() => {
    enterJobStage(store, 'delivery')
    ensureSelection()
    eventBus.emit('apps:job-simulator:navigate_to_applications', { target: 'applications' })
    eventBus.emit('apps:job-simulator:navigate_to_tracking', { target: 'tracking' })
    eventBus.emit('apps:job-simulator:verify_application_status', { target: 'application_status' })
    eventBus.emit('apps:job-simulator:check_delivery_tracking', { target: 'delivery_tracking' })
    eventBus.emit('apps:job-simulator:verify_delivery_and_record_id', { target: 'delivery_record_id' })
    eventBus.emit('apps:job-simulator:check_all_application_statuses', { target: 'all_statuses' })
    eventBus.emit('apps:job-simulator:identify_stale_applications', { target: 'stale_applications' })
    eventBus.emit('apps:job-simulator:record_tracking_ids', { target: 'tracking_ids' })
  })
</script>

<style scoped>
.delivery-board-panel {
  grid-column: span 8;
}

.delivery-detail-panel {
  grid-column: span 4;
}

.delivery-guide-panel {
  grid-column: span 12;
}

.stage-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 8px;
}

.stage-column {
  border: 1px solid #d8e2ef;
  border-radius: 14px;
  padding: 10px;
  background: #f9fbff;
}

.stage-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
  color: #365a86;
}

.stage-empty {
  margin: 0;
  font-size: 12px;
  color: #6a7d97;
}

.action-row {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.detail-shell {
  border: 1px solid #d8e2ef;
  border-radius: 14px;
  padding: 12px;
  background: #fff;
}

.detail-metrics {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  margin-bottom: 8px;
}

.reject-note {
  margin: 0;
  color: #b33636;
}

.timeline-list {
  margin: 10px 0 0;
  padding-left: 18px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.timeline-list strong,
.timeline-list span,
.timeline-list small {
  display: block;
}

.timeline-list span,
.timeline-list small {
  color: #5f6f86;
}

.helper-note {
  margin-top: 10px;
  color: #5f6f86;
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

/* ===== Stage Column Active Enhancement ===== */
.stage-column:has(.job-list-card.active) {
  border-color: #1e69ff;
  background: #f0f5ff;
}

.stage-column .job-list-card.active {
  border-width: 2px;
  box-shadow: 0 0 0 3px rgba(30, 105, 255, 0.15);
}

.application-card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
}

.selected-badge {
  font-size: 11px;
  font-weight: 700;
  color: #fff;
  background: linear-gradient(135deg, #1e69ff, #22b48a);
  padding: 3px 10px;
  border-radius: 999px;
  white-space: nowrap;
}

@media (max-width: 1200px) {
  .delivery-board-panel,
  .delivery-detail-panel {
    grid-column: span 12;
  }
}

@media (max-width: 900px) {
  .stage-grid {
    grid-template-columns: 1fr;
  }
}
</style>
