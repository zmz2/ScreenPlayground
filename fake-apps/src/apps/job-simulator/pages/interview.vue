<template>
  <JobSimulatorLayout :current-page="currentPage">
    <main class="job-stage-layout">
      <section class="job-page-grid">
        <aside class="job-panel interview-list-panel">
          <header class="job-head">
            <div>
              <h2>Interview Checklist</h2>
              <p>View all interview schedules and results by time.</p>
            </div>
          </header>

          <div class="job-list">
            <button
              v-for="item in sortedInterviews"
              :key="item.id"
              class="job-list-card"
              :class="{ active: item.id === store.ui.selectedInterviewId }"
              :data-testid="`job-interview-${item.id}`"
              type="button"
              @click="selectInterview(item.id)"
            >
              <div class="interview-card-header">
                <strong>{{ item.companyName }} · {{ item.title }}</strong>
                <span v-if="item.id === store.ui.selectedInterviewId" class="selected-badge">Selected</span>
              </div>
              <span>{{ item.date }} {{ item.slot }} · {{ item.mode }}</span>
              <small>Current Result: {{ item.result }}</small>
            </button>
            <p v-if="sortedInterviews.length === 0" class="job-inline-note">No interviews scheduled yet.</p>
          </div>
        </aside>

        <article class="job-panel interview-detail-panel">
          <header class="job-head">
            <div>
              <h2>Interview Prep</h2>
              <p v-if="selectedInterview">{{ selectedInterview.companyName }} · {{ selectedInterview.title }}</p>
              <p v-else>The currently selected interview will be shown on the left.</p>
            </div>
            <div v-if="selectedInterview" class="action-row">
              <button
                class="job-btn ghost"
                :class="{ loading: isSavingAnswers }"
                :disabled="isSavingAnswers"
                type="button"
                @click="saveAnswers"
              >
                <span v-if="isSavingAnswers" class="btn-spinner" /> {{ isSavingAnswers ? 'Saving...' : 'Save Answer Draft' }}
              </button>
              <button
                class="job-btn"
                :class="{ loading: settingResultFor === 'Pass' }"
                data-testid="job-interview-pass-btn"
                :disabled="settingResultFor !== ''"
                type="button"
                @click="setResult('Pass')"
              >
                <span v-if="settingResultFor === 'Pass'" class="btn-spinner" /> {{ settingResultFor === 'Pass' ? 'Processing...' : 'Mark as Passed' }}
              </button>
              <button
                class="job-btn ghost"
                :class="{ loading: settingResultFor === 'Pending' }"
                :disabled="settingResultFor !== ''"
                type="button"
                @click="setResult('Pending')"
              >
                <span v-if="settingResultFor === 'Pending'" class="btn-spinner" /> {{ settingResultFor === 'Pending' ? 'Processing...' : 'Mark as Pending' }}
              </button>
              <button
                class="job-btn warn"
                :class="{ loading: settingResultFor === 'Reject' }"
                :disabled="settingResultFor !== ''"
                type="button"
                @click="setResult('Reject')"
              >
                <span v-if="settingResultFor === 'Reject'" class="btn-spinner" /> {{ settingResultFor === 'Reject' ? 'Processing...' : 'Mark as Rejected' }}
              </button>
            </div>
          </header>

          <article v-if="selectedInterview" class="interview-shell" data-testid="job-interview-detail">
            <div class="job-field-grid">
              <label>
                Interview Date
                <input v-model="scheduleDraft.date" type="date">
              </label>
              <label>
                Time Slot
                <select v-model="scheduleDraft.slot">
                  <option>Morning 09:30</option>
                  <option>Afternoon 14:00</option>
                  <option>Evening 19:00</option>
                </select>
              </label>
              <label>
                Interview Mode
                <select v-model="scheduleDraft.mode">
                  <option>Phone</option>
                  <option>Video</option>
                  <option>On-site</option>
                </select>
              </label>
            </div>
            <div class="action-row">
              <button
                class="job-btn ghost"
                :class="{ loading: isSavingSchedule }"
                data-testid="job-interview-save-schedule-btn"
                :disabled="isSavingSchedule"
                type="button"
                @click="saveSchedule"
              >
                <span v-if="isSavingSchedule" class="btn-spinner" /> {{ isSavingSchedule ? 'Saving...' : 'Save Schedule' }}
              </button>
              <RouterLink class="job-btn ghost" to="/apps/job-simulator/messages">Confirm Messages</RouterLink>
            </div>

            <h3 class="sub-title">Answer Preparation</h3>
            <div class="qa-grid">
              <label v-for="(question, idx) in selectedInterview.questions" :key="question">
                <span>{{ idx + 1 }}. {{ question }}</span>
                <textarea v-model.trim="answerDraft[idx]" rows="2" />
              </label>
            </div>
          </article>

          <p v-if="feedback" class="job-inline-note">{{ feedback }}</p>
        </article>

        <aside class="job-panel interview-guide-panel">
          <h2>Interview Status</h2>
          <p>{{ stageHint }}</p>
          <div class="job-pill-row">
            <span class="job-pill">Scheduled {{ store.interviews.length }}</span>
            <span class="job-pill">Pending {{ waitingCount }}</span>
            <span class="job-pill">Offers {{ store.stats.offerCount }}</span>
          </div>
          <div class="action-row">
            <RouterLink class="job-btn" to="/apps/job-simulator/messages">Confirm Messages</RouterLink>
            <RouterLink class="job-btn ghost" to="/apps/job-simulator/offer">View Offer Comparison</RouterLink>
          </div>
        </aside>
      </section>
    </main>
  </JobSimulatorLayout>
</template>

<script setup>
  import { computed, onMounted, reactive, ref, watch } from 'vue'
  import JobSimulatorLayout from '@/apps/job-simulator/components/JobSimulatorLayout.vue'
  import { enterJobStage, todayKey } from '@/apps/job-simulator/components/stageRuntime'
  import { useJobSimulatorStore } from '@/apps/job-simulator/stores/jobSimulator'
  import { eventBus } from '@/shared/controller'
  import '@/apps/job-simulator/components/job-simulator-pages.css'

  const store = useJobSimulatorStore()
  const currentPage = 'interview'
  const feedback = ref('')
  const answerDraft = ref([])
  const isSavingAnswers = ref(false)
  const isSettingResult = ref(false)
  const isSavingSchedule = ref(false)
  let saveAnswersTimer = null
  let setResultTimer = null
  let saveScheduleTimer = null

  // Individual loading states for each result button to prevent disabling all buttons when one is clicked
  const settingResultFor = ref('')
  const scheduleDraft = reactive({
    date: todayKey(),
    slot: 'Afternoon 14:00',
    mode: 'Video',
  })

  function interviewSortKey (interview = {}) {
    const clock = String(interview.slot || '').match(/(\d{1,2}):(\d{2})/)
    const minutes = clock ? Number(clock[1]) * 60 + Number(clock[2]) : 0
    return Date.parse(`${interview.date || '1970-01-01'}T00:00:00`) + minutes * 60_000
  }

  const sortedInterviews = computed(() => {
    return [...store.interviews].sort((a, b) => interviewSortKey(a) - interviewSortKey(b))
  })

  const selectedInterview = computed(() => store.selectedInterview)
  const waitingCount = computed(() => store.interviews.filter(item => item.result === 'Pending' || item.result === 'Pending').length)
  const stageHint = computed(() => {
    if (store.interviews.length === 0) return 'No interviews scheduled yet.'
    if (waitingCount.value) return `${waitingCount.value} interview(s) are still pending or in progress.`
    return 'Interviews are mostly complete. You can go to the Offer Comparison page to make a decision.'
  })

  function syncInterviewDraft () {
    if (!selectedInterview.value) return
    scheduleDraft.date = selectedInterview.value.date || todayKey()
    scheduleDraft.slot = selectedInterview.value.slot || 'Afternoon 14:00'
    scheduleDraft.mode = selectedInterview.value.mode || 'Video'
    answerDraft.value = selectedInterview.value.answers?.length
      ? [...selectedInterview.value.answers]
      : new Array(selectedInterview.value.questions?.length || 0).fill('')
  }

  function selectInterview (interviewId) {
    store.selectInterview(interviewId)
  }

  function saveSchedule () {
    if (!selectedInterview.value) return
    if (saveScheduleTimer) return
    isSavingSchedule.value = true
    saveScheduleTimer = setTimeout(() => {
      const result = store.scheduleInterview(selectedInterview.value.applicationId, {
        date: scheduleDraft.date,
        slot: scheduleDraft.slot,
        mode: scheduleDraft.mode,
      })
      feedback.value = result.ok ? 'Schedule updated.' : result.message
      isSavingSchedule.value = false
      saveScheduleTimer = null
    }, 600)
  }

  function saveAnswers () {
    if (!selectedInterview.value) return
    if (saveAnswersTimer) return
    isSavingAnswers.value = true
    saveAnswersTimer = setTimeout(() => {
      store.saveInterviewAnswers(selectedInterview.value.id, [...answerDraft.value])
      feedback.value = 'Answer draft saved.'
      isSavingAnswers.value = false
      saveAnswersTimer = null
    }, 600)
  }

  function setResult (result) {
    if (!selectedInterview.value) return
    if (setResultTimer) return
    // Use individual loading state so only the clicked button shows loading
    settingResultFor.value = result
    setResultTimer = setTimeout(() => {
      const res = store.setInterviewResult(selectedInterview.value.id, result)
      feedback.value = res.ok ? `Result updated: ${result}` : res.message
      settingResultFor.value = ''
      setResultTimer = null
    }, 600)
  }

  watch(
    () => selectedInterview.value?.id,
    () => {
      syncInterviewDraft()
    },
    { immediate: true },
  )

  onMounted(() => {
    enterJobStage(store, 'interview')
    if (!store.ui.selectedInterviewId && sortedInterviews.value.length > 0) {
      selectInterview(sortedInterviews.value[0].id)
    }
    eventBus.emit('apps:job-simulator:navigate_to_interviews', { target: 'interviews' })
  })
</script>

<style scoped>
.interview-list-panel {
  grid-column: span 3;
}

.interview-detail-panel {
  grid-column: span 6;
}

.interview-guide-panel {
  grid-column: span 3;
}

.interview-shell {
  border: 1px solid #d8e1ef;
  border-radius: 14px;
  padding: 12px;
  background: #fff;
}

.action-row {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  margin-top: 10px;
}

.sub-title {
  margin: 16px 0 8px;
  font-size: 16px;
}

.qa-grid {
  display: grid;
  gap: 8px;
}

.qa-grid label span {
  display: block;
  margin-bottom: 6px;
  color: #4e6788;
  font-size: 13px;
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

/* ===== Interview Card Active Enhancement ===== */
.interview-list-panel .job-list-card.active {
  border-width: 2px;
  box-shadow: 0 0 0 3px rgba(30, 105, 255, 0.15);
}

.interview-card-header {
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

@media (max-width: 1180px) {
  .interview-list-panel,
  .interview-detail-panel,
  .interview-guide-panel {
    grid-column: span 12;
  }
}
</style>
