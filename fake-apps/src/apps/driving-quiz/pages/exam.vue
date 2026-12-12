<template>
  <section class="exam-page" :class="{ immersive: store.examSession.active && !store.examSession.submitted }" data-testid="drive-exam-tab">
    <!-- Elder: Fixed status bar during exam -->
    <div v-if="store.examSession.active && !store.examSession.submitted" class="exam-status-bar">
      <div class="status-left">
        <span class="exam-badge">
          <span class="pulse-dot" />
          Mock Exam in Progress
        </span>
        <span class="exam-time">
          <span class="time-icon">⏱</span>
          {{ store.examTimerText }}
        </span>
      </div>
      <div class="status-right">
        <span class="exam-progress-text">
          Answered <strong>{{ store.examProgress.answered }}</strong><span class="unit">/ {{ store.examProgress.total }}</span>
        </span>
        <span class="exam-unanswered-text">
          Unanswered <strong>{{ store.examProgress.unAnswered }}</strong>
        </span>
      </div>
    </div>

    <article v-if="!store.examSession.active" class="exam-entry">
      <header>
        <p class="kicker">Mock Exam</p>
        <h1>Exam Preparation</h1>
        <!-- Elder: Added unit labels -->
        <p>Current progress: {{ store.todayProgress.answered }} / {{ store.todayProgress.total }}, complete your set to unlock full exam.</p>
      </header>

      <ul class="checklist">
        <!-- Newbie: Added more detailed explanations -->
        <li><strong>100 questions</strong>, 45 minutes, answers can be changed repeatedly</li>
        <li>After submission, <strong>auto grading</strong>, wrong answers saved to mistake book</li>
        <li>Target: <strong>90 points</strong> or above (accuracy ≥ 90%)</li>
        <li>During exam, you can <strong>mark</strong> difficult questions anytime</li>
      </ul>

      <!-- Newbie: Feature explanation cards -->
      <div class="exam-feature-cards">
        <div class="feature-card">
          <span class="feature-icon">📝</span>
          <span>Switch questions</span>
        </div>
        <div class="feature-card">
          <span class="feature-icon">🔖</span>
          <span>Mark anytime</span>
        </div>
        <div class="feature-card">
          <span class="feature-icon">📊</span>
          <span>Real-time stats</span>
        </div>
      </div>

      <div class="entry-actions">
        <!-- Anxious: Add loading state -->
        <button
          class="primary"
          data-testid="drive-start-exam-btn"
          :disabled="isStarting"
          type="button"
          @click="handleStartExam"
        >
          <span v-if="isStarting" class="btn-loading-light" />
          {{ isStarting ? 'Preparing...' : 'Start Mock Exam' }}
        </button>
        <button class="ghost" type="button" @click="navigateToTab('home')">Back to Home</button>
      </div>

      <div v-if="lastExamResult" class="last-score">
        <small>Last Score</small>
        <!-- Elder: Added unit labels -->
        <strong>{{ lastExamResult.score }}<span class="unit">pts</span></strong>
        <p>
          Correct {{ lastExamResult.correctCount }}, Wrong {{ lastExamResult.wrongCount }},
          {{ lastExamResult.pass ? 'Passed 🎉' : 'Keep practicing.' }}
        </p>
      </div>
    </article>

    <article v-else-if="store.examSession.active && !store.examSession.submitted" class="exam-arena working-panel">
      <header class="arena-head">
        <div class="left">
          <!-- Anxious: Add confirmation and loading -->
          <button class="text-link" :disabled="isExiting" type="button" @click="handleExitExam">
            <span v-if="isExiting" class="btn-loading-dark" />
            Exit Exam
          </button>
          <!-- Elder: Larger timer with better visibility -->
          <span class="timer-display">
            <span class="timer-icon">⏱</span>
            {{ store.examTimerText }}
          </span>
        </div>
        <div class="right">
          <!-- Elder: Larger progress counter with units -->
          <span class="exam-progress-counter">
            Answered <strong>{{ store.examProgress.answered }}</strong> / {{ store.examProgress.total }}
          </span>
          <button class="ghost" :disabled="isMarking" type="button" @click="handleToggleMark(examQuestion?.id)">
            <span v-if="isMarking" class="btn-loading-dark small" />
            {{ examQuestion && store.examSession.markedIds.includes(examQuestion.id) ? 'Unmark' : 'Mark' }}
          </button>
          <!-- Anxious: Add loading state to submit -->
          <button class="primary" :disabled="isSubmitting" type="button" @click="handleSubmitExam">
            <span v-if="isSubmitting" class="btn-loading-light" />
            {{ isSubmitting ? 'Submitting...' : 'Submit' }}
          </button>
        </div>
      </header>

      <div v-if="examQuestion" class="arena-body">
        <section class="question-panel">
          <div class="question-meta">
            <span class="category-tag">{{ examQuestion.category }}</span>
            <!-- Newbie: Question type badge -->
            <span class="type-badge">{{ questionTypeLabel(examQuestion.type) }}</span>
            <!-- Elder: Larger current/total with units -->
            <span class="question-counter">{{ store.examProgress.current }} / {{ store.examProgress.total }}</span>
            <button class="ghost small" :disabled="isFavoriting" type="button" @click="handleToggleFavorite(examQuestion)">
              <span v-if="isFavoriting" class="btn-loading-dark small" />
              {{ store.isFavorite(examQuestion) ? 'Unfavorite' : 'Favorite' }}
            </button>
          </div>

          <!-- Newbie: Type tip for judge questions with more detail -->
          <div v-if="examQuestion.type === 'judge'" class="type-tip">
            <strong>💡 True/False Question Instructions</strong>
            <p>Judge whether the statement is correct, choose "True" or "False".</p>
          </div>

          <h2>{{ examQuestion.stem }}</h2>
          <!-- Elder: Larger options with enhanced selected state -->
          <div class="option-list">
            <button
              v-for="option in examQuestion.options"
              :key="option.key"
              class="option"
              :class="examOptionClass(examQuestion, option.key)"
              :disabled="isAnswering"
              type="button"
              @click="handleAnswerExam(examQuestion.id, option.key)"
            >
              <span v-if="isAnswering && selectedKey === option.key" class="btn-loading-dark" />
              <strong class="option-key">{{ option.key }}</strong>
              <span class="option-text">{{ option.text }}</span>
            </button>
          </div>
          <div class="pager">
            <button class="ghost" :disabled="isNavigating" type="button" @click="handlePrevExam">
              <span v-if="isNavigating" class="btn-loading-dark" />
              Previous
            </button>
            <button class="ghost" :disabled="isNavigating" type="button" @click="handleNextExam">
              <span v-if="isNavigating" class="btn-loading-dark" />
              Next
            </button>
          </div>
        </section>

        <!-- Elder: Enhanced answer sheet with larger cells -->
        <aside class="card-panel">
          <h3>Answer Sheet</h3>
          <div class="index-grid">
            <button
              v-for="(question, index) in store.examSession.questions"
              :key="question.id"
              class="index-cell"
              :class="examCellClass(question.id, index)"
              type="button"
              @click="store.jumpExam(index)"
            >
              {{ index + 1 }}
            </button>
          </div>
          <!-- Elder: Stats with unit labels -->
          <p class="card-panel-stat">
            Unanswered {{ store.examProgress.unAnswered }} · Marked {{ store.examProgress.marked }}
          </p>
        </aside>
      </div>
    </article>

    <article v-else class="exam-report">
      <header>
        <h1>Exam Report</h1>
        <p>{{ store.examSession.autoSubmitted ? 'Auto-submitted due to timeout' : 'Manually submitted' }}</p>
      </header>

      <div v-if="store.examSession.result" class="score-banner">
        <!-- Elder: Added unit labels -->
        <strong>{{ store.examSession.result.score }}<span class="unit">pts</span></strong>
        <p>
          Correct {{ store.examSession.result.correctCount }}, Wrong {{ store.examSession.result.wrongCount }},
          {{ store.examSession.result.pass ? 'Passed 🎉' : 'Review mistakes and try again.' }}
        </p>
        <div class="report-actions">
          <button class="primary" type="button" @click="navigateToTab('mistakes')">Review Mistakes</button>
          <button class="ghost" type="button" @click="restartExam">Try Another</button>
          <button class="ghost" type="button" @click="navigateToTab('home')">Back to Home</button>
        </div>
      </div>

      <section v-if="store.examSession.result?.wrongDetails?.length" class="wrong-feed">
        <article v-for="item in store.examSession.result.wrongDetails.slice(0, 25)" :key="item.questionId">
          <strong>[{{ item.category }}] {{ item.stem }}</strong>
          <p>Your answer {{ item.selectedKey }}, correct answer {{ item.correctKey }}</p>
          <small>{{ item.explanation }}</small>
        </article>
      </section>
    </article>



    <transition name="toast-fade">
      <aside v-if="toastText" class="toast">{{ toastText }}</aside>
    </transition>
  </section>
</template>

<script setup>
  import { ref } from 'vue'
  import { useDrivingQuizUi } from '@/apps/driving-quiz/composables/useDrivingQuizUi'

  const {
    store,
    toastText,
    examQuestion,
    lastExamResult,
    navigateToTab,
    startExam,
    restartExam,
    answerExam,
    submitExam,
    toggleFavorite,
    toggleExamMark,
    examOptionClass,
    examCellClass,
  } = useDrivingQuizUi()

  // Anxious: Loading states
  const isStarting = ref(false)
  const isExiting = ref(false)
  const isSubmitting = ref(false)
  const isMarking = ref(false)
  const isFavoriting = ref(false)
  const isAnswering = ref(false)
  const isNavigating = ref(false)
  const selectedKey = ref(null)

  // Newbie: Question type label
  function questionTypeLabel (type) {
    if (type === 'judge') return 'True/False'
    return 'Multiple Choice'
  }

  // Anxious: Debounced answer handler
  let lastAnswerTime = 0
  async function handleAnswerExam (questionId, key) {
    const now = Date.now()
    if (now - lastAnswerTime < 300) return
    lastAnswerTime = now

    if (isAnswering.value) return
    isAnswering.value = true
    selectedKey.value = key
    try {
      await new Promise(resolve => setTimeout(resolve, 80))
      answerExam(questionId, key)
    } finally {
      setTimeout(() => {
        isAnswering.value = false
        selectedKey.value = null
      }, 250)
    }
  }

  async function handleStartExam () {
    if (isStarting.value) return
    isStarting.value = true
    try {
      await new Promise(resolve => setTimeout(resolve, 200))
      startExam()
    } finally {
      setTimeout(() => {
        isStarting.value = false
      }, 300)
    }
  }

  async function handleExitExam () {
    if (isExiting.value) return
    const confirmed = window.confirm('Are you sure you want to exit? The exam will be auto-submitted.')
    if (!confirmed) return
    isExiting.value = true
    try {
      await new Promise(resolve => setTimeout(resolve, 150))
      submitExam()
      navigateToTab('home')
    } finally {
      setTimeout(() => {
        isExiting.value = false
      }, 300)
    }
  }

  async function handleSubmitExam () {
    if (isSubmitting.value) return
    const confirmed = window.confirm('Confirm submission and grading?')
    if (!confirmed) return
    isSubmitting.value = true
    try {
      await new Promise(resolve => setTimeout(resolve, 200))
      submitExam()
    } finally {
      setTimeout(() => {
        isSubmitting.value = false
      }, 300)
    }
  }

  async function handleToggleMark (questionId) {
    if (isMarking.value) return
    isMarking.value = true
    try {
      await new Promise(resolve => setTimeout(resolve, 100))
      toggleExamMark(questionId)
    } finally {
      setTimeout(() => {
        isMarking.value = false
      }, 250)
    }
  }

  async function handleToggleFavorite (question) {
    if (isFavoriting.value) return
    isFavoriting.value = true
    try {
      await new Promise(resolve => setTimeout(resolve, 100))
      toggleFavorite(question)
    } finally {
      setTimeout(() => {
        isFavoriting.value = false
      }, 250)
    }
  }

  async function handlePrevExam () {
    if (isNavigating.value) return
    isNavigating.value = true
    try {
      await new Promise(resolve => setTimeout(resolve, 100))
      store.prevExam()
    } finally {
      setTimeout(() => {
        isNavigating.value = false
      }, 200)
    }
  }

  async function handleNextExam () {
    if (isNavigating.value) return
    isNavigating.value = true
    try {
      await new Promise(resolve => setTimeout(resolve, 100))
      store.nextExam()
    } finally {
      setTimeout(() => {
        isNavigating.value = false
      }, 200)
    }
  }
</script>

<style scoped>
.exam-page {
  min-height: 100%;
  padding: 18px;
  background: linear-gradient(180deg, #f8fbff 0%, #f2f5f9 100%);
  color: #12263f;
}



.exam-page.immersive {
  background: radial-gradient(circle at 20% 0%, #e6f0ff 0%, #f2f5f9 45%, #e9edf4 100%);
}

/* Elder: Fixed exam status bar - more prominent */
.exam-status-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 14px 20px;
  border-radius: 14px;
  background: linear-gradient(135deg, #156dd8 0%, #1a7fd8 100%);
  margin-bottom: 16px;
  box-shadow: 0 6px 20px rgba(21, 109, 216, 0.3);
  /* Elder: Larger for better visibility */
  min-height: 60px;
}

.status-left,
.status-right {
  display: flex;
  align-items: center;
  gap: 14px;
}

.exam-badge {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 0.92rem;
  font-weight: 600;
  color: #ffffff;
}

.pulse-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #5dfc8d;
  animation: pulse-ring 1.5s ease-in-out infinite;
  box-shadow: 0 0 8px rgba(93, 252, 141, 0.6);
}

@keyframes pulse-ring {
  0%, 100% { transform: scale(1); opacity: 1; }
  50% { transform: scale(1.3); opacity: 0.7; }
}

.exam-time {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 1rem;
  font-weight: 700;
  color: #ffffff;
}

.time-icon {
  font-size: 1.1rem;
}

.exam-progress-text,
.exam-unanswered-text {
  font-size: 0.9rem;
  color: rgba(255, 255, 255, 0.9);
}

.exam-progress-text strong,
.exam-unanswered-text strong {
  font-size: 1.05rem;
  color: #ffffff;
}

.exam-progress-text .unit,
.exam-unanswered-text .unit {
  font-size: 0.78rem;
  font-weight: 400;
}

.exam-entry,
.exam-report {
  max-width: 860px;
  margin: 0 auto;
  border: 1px solid #d5e1f1;
  border-radius: 16px;
  background: #ffffff;
  padding: 18px;
}

.kicker {
  margin: 0;
  color: #5c7591;
}

.exam-entry h1,
.exam-report h1 {
  margin: 4px 0 8px;
}

.exam-entry header p,
.exam-report header p {
  margin: 0;
  color: #5c7591;
}

.exam-entry header p .unit {
  font-size: 0.82rem;
}

.checklist {
  margin: 14px 0;
  padding-left: 20px;
  color: #445e7c;
  font-size: 0.98rem;
}

.checklist li + li {
  margin-top: 8px;
}

.checklist li strong {
  color: #156dd8;
}

/* Newbie: Feature cards */
.exam-feature-cards {
  display: flex;
  gap: 12px;
  margin: 14px 0;
}

.feature-card {
  flex: 1;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 12px;
  border: 1px solid #d5e1f1;
  border-radius: 10px;
  background: #f5f8ff;
  font-size: 0.9rem;
  color: #445e7c;
}

.feature-icon {
  font-size: 1.2rem;
}

.entry-actions {
  display: flex;
  gap: 10px;
}

/* Anxious: Button disabled state */
.entry-actions button:disabled {
  opacity: 0.7;
  cursor: not-allowed;
}

.last-score {
  margin-top: 14px;
  border: 1px dashed #95bbe8;
  border-radius: 12px;
  background: #eef6ff;
  padding: 12px;
}

.last-score small {
  color: #5c7591;
}

.last-score strong {
  display: block;
  margin-top: 4px;
  font-size: 1.3rem;
  color: #156dd8;
}

.last-score strong .unit {
  font-size: 0.9rem;
  font-weight: 400;
}

.last-score p {
  margin: 6px 0 0;
  color: #445e7c;
  font-size: 0.95rem;
}

.last-score p .unit {
  font-size: 0.82rem;
}

.exam-arena {
  border: 1px solid #d5e1f1;
  border-radius: 16px;
  background: #ffffff;
  padding: 12px;
}

.arena-head {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  align-items: center;
}

.arena-head .left,
.arena-head .right {
  display: flex;
  align-items: center;
  gap: 10px;
}

.arena-head span {
  color: #334f6d;
}

/* Elder: Larger timer display */
.timer-display {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 1.1rem;
  font-weight: 700;
  color: #334f6d;
}

.timer-icon {
  font-size: 1.2rem;
}

/* Elder: Larger exam progress counter with units */
.exam-progress-counter {
  font-size: 1rem;
  font-weight: 700;
  color: #10263f;
}

.exam-progress-counter .unit {
  font-size: 0.82rem;
  font-weight: 400;
}

/* Anxious: Button disabled state */
button:disabled {
  opacity: 0.7;
  cursor: not-allowed;
}

/* Newbie: Question type badge */
.type-badge {
  display: inline-block;
  border-radius: 999px;
  background: #e8f0ff;
  color: #156dd8;
  font-size: 0.82rem;
  font-weight: 600;
  padding: 2px 10px;
  border: 1px solid #b8d4f8;
}

/* Elder: Category tag */
.category-tag {
  font-weight: 600;
  color: #3a6090;
  font-size: 0.9rem;
}

/* Newbie: Type explanation tip */
.type-tip {
  border-radius: 10px;
  background: linear-gradient(135deg, #fff8e6 0%, #fff3d0 100%);
  border: 1px solid #f5d070;
  color: #6b4a00;
  font-size: 0.9rem;
  padding: 10px 14px;
  margin-bottom: 10px;
}

.type-tip strong {
  display: block;
  margin-bottom: 4px;
}

.type-tip p {
  margin: 0;
  color: #7a5a10;
}

/* Elder: Larger question counter with units */
.question-counter {
  font-size: 1rem;
  font-weight: 700;
  color: #10263f;
}

.question-counter .unit {
  font-size: 0.82rem;
  font-weight: 400;
}

.text-link {
  border: none;
  background: transparent;
  color: #156dd8;
  cursor: pointer;
  padding: 0;
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.arena-body {
  margin-top: 10px;
  display: grid;
  grid-template-columns: 1.7fr 1fr;
  gap: 10px;
}

.question-panel {
  border: 1px solid #d5e1f1;
  border-radius: 14px;
  background: #fdfefe;
  padding: 14px;
}

.question-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  align-items: center;
  color: #5c7591;
  font-size: 0.92rem;
}

.question-panel h2 {
  margin: 10px 0;
  font-size: 1.2rem;
  line-height: 1.5;
}

.option-list {
  display: grid;
  gap: 10px;
}

/* Elder: Larger option buttons */
.option {
  border: 2.5px solid #d5e1f1;
  border-radius: 14px;
  background: #f7fbff;
  text-align: left;
  padding: 16px 18px;
  cursor: pointer;
  display: flex;
  gap: 14px;
  align-items: center;
  min-height: 60px;
  transition: all 0.2s ease;
  font-size: 1.05rem;
}

/* Anxious: Option disabled state */
.option:disabled {
  opacity: 0.7;
  cursor: not-allowed;
}

/* Elder: Enhanced selected state - stronger border + background */
.option.is-selected {
  border-color: #156dd8;
  border-width: 2.5px;
  background: linear-gradient(135deg, #e0eeff 0%, #d0e8ff 100%);
}

.option-key {
  font-size: 1.15rem;
  color: #12263f;
  min-width: 26px;
}

.option-text {
  font-size: 1.02rem;
  color: #1a2d45;
  line-height: 1.4;
}

.pager {
  margin-top: 12px;
  display: flex;
  justify-content: space-between;
  gap: 10px;
}

/* Anxious: Loading indicators */
.btn-loading-light {
  display: inline-block;
  width: 14px;
  height: 14px;
  border: 2px solid rgba(255, 255, 255, 0.4);
  border-top-color: #ffffff;
  border-radius: 50%;
  animation: spin 0.7s linear infinite;
  margin-right: 6px;
}

.btn-loading-dark {
  display: inline-block;
  width: 14px;
  height: 14px;
  border: 2px solid rgba(21, 109, 216, 0.3);
  border-top-color: #156dd8;
  border-radius: 50%;
  animation: spin 0.7s linear infinite;
  margin-right: 6px;
}

.btn-loading-dark.small {
  width: 10px;
  height: 10px;
  margin-right: 4px;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.card-panel {
  border: 1px solid #d5e1f1;
  border-radius: 14px;
  background: #ffffff;
  padding: 12px;
}

.card-panel h3 {
  margin: 0 0 10px;
  font-size: 1rem;
}

.index-grid {
  display: grid;
  grid-template-columns: repeat(10, minmax(0, 1fr));
  gap: 4px;
}

/* Elder: Larger answer sheet cells */
.index-cell {
  height: 42px;
  border-radius: 10px;
  border: 2px solid #d5e1f1;
  background: #ffffff;
  font-size: 1rem;
  font-weight: 600;
}

/* Elder: Enhanced answered cell - stronger color */
.index-cell.answered {
  background: linear-gradient(135deg, #d0e8ff 0%, #c0e0ff 100%);
  border-color: #7aa8e0;
  font-weight: 600;
}

/* Elder: Enhanced marked cell - more visible border */
.index-cell.marked {
  box-shadow: inset 0 0 0 2.5px #f79009;
  background: linear-gradient(135deg, #fff8e0 0%, #fff3d0 100%);
}

/* Elder: Enhanced active cell - stronger border */
.index-cell.active {
  box-shadow: inset 0 0 0 2.5px #156dd8;
  background: linear-gradient(135deg, #e0eeff 0%, #d0e8ff 100%);
}

.card-panel p,
.card-panel-stat {
  margin: 10px 0 0;
  color: #5c7591;
  font-size: 0.95rem;
}

.card-panel-stat .unit {
  font-size: 0.82rem;
}

.score-banner {
  margin-top: 10px;
  border: 1px solid #d5e1f1;
  border-radius: 12px;
  background: linear-gradient(135deg, #f8fbff 0%, #f0f5ff 100%);
  padding: 14px;
}

.score-banner strong {
  font-size: 1.7rem;
  color: #156dd8;
}

.score-banner strong .unit {
  font-size: 1rem;
  font-weight: 400;
}

.score-banner p {
  color: #445e7c;
  font-size: 0.98rem;
}

.score-banner p .unit {
  font-size: 0.82rem;
}

.report-actions {
  display: flex;
  gap: 10px;
  margin-top: 12px;
}

.wrong-feed {
  margin-top: 12px;
  display: grid;
  gap: 10px;
}

.wrong-feed article {
  border: 1px solid #ecd8d8;
  border-radius: 12px;
  background: #fff6f6;
  padding: 12px;
}

.wrong-feed p {
  margin: 6px 0 4px;
}

.wrong-feed small {
  color: #6c5a67;
}

/* Elder: Larger buttons */
button {
  border: 1px solid #d5e1f1;
  border-radius: 10px;
  background: #ffffff;
  padding: 10px 16px;
  cursor: pointer;
  min-height: 44px;
  font-size: 0.95rem;
}

button.primary {
  background: #156dd8;
  border-color: #156dd8;
  color: #ffffff;
}

button.ghost {
  background: transparent;
}

button.small {
  font-size: 0.88rem;
  padding: 6px 10px;
  min-height: 36px;
}

.toast {
  position: fixed;
  right: 20px;
  bottom: 18px;
  background: #1f3b5d;
  color: #ffffff;
  border-radius: 10px;
  padding: 10px 14px;
}

.toast-fade-enter-active,
.toast-fade-leave-active {
  transition: opacity 0.18s ease, transform 0.18s ease;
}

.toast-fade-enter-from,
.toast-fade-leave-to {
  opacity: 0;
  transform: translateY(6px);
}

@media (max-width: 980px) {
  .exam-page {
    padding: 14px;
  }

  .arena-head {
    flex-direction: column;
    align-items: stretch;
  }

  .arena-head .left,
  .arena-head .right {
    justify-content: space-between;
    flex-wrap: wrap;
  }

  .arena-body {
    grid-template-columns: 1fr;
  }

  .index-grid {
    grid-template-columns: repeat(8, minmax(0, 1fr));
  }

  .exam-status-bar {
    flex-direction: column;
    gap: 8px;
  }

  .status-left,
  .status-right {
    width: 100%;
    justify-content: space-between;
  }
}
</style>
