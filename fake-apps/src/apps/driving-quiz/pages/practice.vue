<template>
  <section class="practice-page" data-testid="drive-practice-tab">
    <!-- Elder: Fixed persistent status bar for context preservation -->
    <div class="fixed-context-bar">
      <div class="context-info">
        <span class="context-badge">
          <span class="pulse-dot" />
          Practicing
        </span>
        <span class="context-detail">{{ todayFocusTitle }}</span>
      </div>
      <div class="context-progress">
        <span class="progress-numbers">{{ store.todayProgress.current }} / {{ store.todayProgress.total }}</span>
        <span class="progress-percent">{{ progressPercent }}<span class="unit">%</span></span>
      </div>
    </div>

    <header class="practice-header">
      <div>
        <h1>Today's Random Practice</h1>
        <!-- Elder: Added unit labels -->
        <p>{{ todayFocusTitle }} · {{ todayFocusDetail }} questions</p>
      </div>
      <div class="header-actions">
        <!-- Anxious: Add loading states -->
        <button class="ghost" :disabled="isNavigating" type="button" @click="handleNavigateHome">
          <span v-if="isNavigating" class="btn-loading-dark" />
          Back to Home
        </button>
        <button class="ghost" :disabled="isNavigating" type="button" @click="handleNavigateSpecial">
          Go to Special
        </button>
      </div>
    </header>

    <!-- anxious: Enhanced progress bar with percentage -->
    <div class="progress-bar-wrap">
      <div class="progress-bar">
        <div class="progress-fill" :style="{ width: progressPercent + '%' }">
          <span class="progress-glow" />
        </div>
      </div>
      <!-- Elder: Added unit labels -->
      <span class="progress-label">Answered <strong>{{ store.todayProgress.current }}</strong> / {{ store.todayProgress.total }} · {{ progressPercent }}%</span>
    </div>

    <article class="practice-panel">
      <div v-if="todayQuestion" class="question-card" :data-testid="`drive-today-question-${todayQuestion.id}`">
        <div class="question-meta">
          <span class="category-tag">{{ todayQuestion.category }}</span>
          <!-- Newbie: Question type badge with tooltip trigger -->
          <span class="type-badge" @mouseenter="showTypeTip = true" @mouseleave="showTypeTip = false">
            {{ questionTypeLabel(todayQuestion.type) }}
            <span v-if="showTypeTip" class="type-tooltip">{{ questionTypeTooltip(todayQuestion.type) }}</span>
          </span>
          <!-- Elder: Larger progress counter with units -->
          <span class="progress-counter">Question {{ store.todayProgress.current }} / {{ store.todayProgress.total }}</span>
          <!-- Anxious: Add loading state to favorite button -->
          <button class="ghost small" :disabled="isFavoriting" type="button" @click="handleToggleFavorite(todayQuestion)">
            <span v-if="isFavoriting" class="btn-loading-dark small" />
            {{ store.isFavorite(todayQuestion) ? 'Favorited' : 'Favorite' }}
          </button>
        </div>

        <!-- Newbie: Enhanced type explanation with examples -->
        <div v-if="todayQuestion.type === 'judge'" class="type-tip">
          <strong>💡 True/False Question Instructions</strong>
          <p>Simply judge whether the statement is correct. Choose "True" or "False".</p>
          <div class="tip-example">
            <span>Example:</span> When meeting another car at night, use low beam.<br>
            <span class="correct-tag">True</span> ✓ (This is safe driving knowledge)
          </div>
        </div>

        <!-- Newbie: Choice question explanation -->
        <div v-else-if="todayQuestion.type === 'single'" class="type-tip choice-tip">
          <strong>💡 Multiple Choice Instructions</strong>
          <p>Choose one correct answer from A, B, C, or D.</p>
        </div>

        <h3>{{ todayQuestion.stem }}</h3>
        <!-- Elder: Larger, clearer option buttons with enhanced selected state -->
        <div class="option-list">
          <button
            v-for="option in todayQuestion.options"
            :key="option.key"
            class="option"
            :class="todayOptionClass(todayQuestion, option.key)"
            :disabled="isAnswering"
            type="button"
            @click="handleAnswer(todayQuestion.id, option.key)"
          >
            <span v-if="isAnswering && selectedKey === option.key" class="btn-loading-dark" />
            <strong class="option-key">{{ option.key }}</strong>
            <span class="option-text">{{ option.text }}</span>
          </button>
        </div>

        <!-- Hothead: Answer confirmation dialog -->
        <div v-if="pendingOption" class="confirm-dialog">
          <div class="confirm-content">
            <strong>Confirm Submission</strong>
            <p>You selected <span class="confirm-option">{{ pendingOption.key }}. {{ pendingOption.text }}</span></p>
            <p class="confirm-hint">Cannot be modified after submission. Are you sure?</p>
          </div>
          <div class="confirm-actions">
            <button class="ghost" type="button" @click="cancelPendingOption">Cancel & Reselect</button>
            <button class="primary" type="button" @click="confirmPendingOption">Confirm</button>
          </div>
        </div>

        <div v-if="todayResult" class="feedback" :class="{ correct: todayResult.correct, wrong: !todayResult.correct }">
          <p>{{ todayResult.correct ? '🎉 Correct!' : `❌ Wrong! The correct answer is ${todayResult.correctKey}` }}</p>
          <small>{{ todayResult.explanation }}</small>
          <!-- Hothead: Hint for retry - use previous button to review -->
          <p v-if="!todayResult.correct" class="retry-hint">Click "Previous" to review this question</p>
        </div>
      </div>

      <!-- Elder: Larger pager buttons -->
      <div class="pager">
        <button class="ghost" :disabled="navigating" type="button" @click="handlePrev">
          <span v-if="navigating" class="btn-loading-dark" />
          Previous
        </button>
        <button class="ghost" :disabled="navigating" type="button" @click="handleNext">
          <span v-if="navigating" class="btn-loading-dark" />
          {{ navigating ? 'Loading...' : 'Next' }}
        </button>
      </div>
    </article>



    <transition name="toast-fade">
      <aside v-if="toastText" class="toast">{{ toastText }}</aside>
    </transition>
  </section>
</template>

<script setup>
  import { computed, onMounted, ref } from 'vue'
  import { useRouter } from 'vue-router'
  import { useDrivingQuizUi } from '@/apps/driving-quiz/composables/useDrivingQuizUi'

  const router = useRouter()
  const {
    store,
    toastText,
    todayQuestion,
    todayResult,
    todayFocusTitle,
    todayFocusDetail,
    navigateToTab,
    answerToday,
    toggleFavorite,
    todayOptionClass,
  } = useDrivingQuizUi()

  // Newbie: Question type label and tooltip
  function questionTypeLabel (type) {
    if (type === 'judge') return 'True/False'
    return 'Multiple Choice'
  }

  function questionTypeTooltip (type) {
    if (type === 'judge') return 'Choose "True" or "False"'
    return 'Choose one correct answer from A/B/C/D'
  }

  // Anxious: Multiple loading states
  const navigating = ref(false)
  const isNavigating = ref(false)
  const isAnswering = ref(false)
  const isFavoriting = ref(false)
  const selectedKey = ref(null)
  const showTypeTip = ref(false)

  // Hothead: Pending option for confirmation dialog
  const pendingOption = ref(null)

  const progressPercent = computed(() => {
    const total = store.todayProgress.total || 1
    const current = store.todayProgress.current || 0
    return Math.min(100, Math.round((current / total) * 100))
  })

  // Anxious: Prevent duplicate clicks with debounce
  let lastAnswerTime = 0
  function handleAnswer (questionId, key) {
    const now = Date.now()
    if (now - lastAnswerTime < 500) return // 500ms debounce
    lastAnswerTime = now

    if (isAnswering.value) return
    if (pendingOption.value) return // Already have pending selection

    // Hothead: Show confirmation instead of immediately submitting
    const option = todayQuestion.value?.options?.find(o => o.key === key)
    if (option) {
      pendingOption.value = { key, text: option.text, questionId }
    }
  }

  function cancelPendingOption () {
    pendingOption.value = null
  }

  async function confirmPendingOption () {
    if (!pendingOption.value) return
    const { questionId, key } = pendingOption.value
    pendingOption.value = null

    isAnswering.value = true
    selectedKey.value = key
    try {
      await new Promise(resolve => setTimeout(resolve, 100))
      answerToday(questionId, key)
    } finally {
      setTimeout(() => {
        isAnswering.value = false
        selectedKey.value = null
      }, 300)
    }
  }

  async function handleToggleFavorite (question) {
    if (isFavoriting.value) return
    isFavoriting.value = true
    try {
      await new Promise(resolve => setTimeout(resolve, 150))
      toggleFavorite(question)
    } finally {
      setTimeout(() => {
        isFavoriting.value = false
      }, 300)
    }
  }

  async function handleNext () {
    if (navigating.value) return
    navigating.value = true
    try {
      await new Promise(resolve => setTimeout(resolve, 150))
      await store.nextToday()
    } finally {
      setTimeout(() => {
        navigating.value = false
      }, 200)
    }
  }

  async function handlePrev () {
    if (navigating.value) return
    navigating.value = true
    try {
      await new Promise(resolve => setTimeout(resolve, 150))
      await store.prevToday()
    } finally {
      setTimeout(() => {
        navigating.value = false
      }, 200)
    }
  }

  async function handleNavigateHome () {
    if (isNavigating.value) return
    isNavigating.value = true
    try {
      await new Promise(resolve => setTimeout(resolve, 150))
      navigateToTab('home')
    } finally {
      setTimeout(() => {
        isNavigating.value = false
      }, 300)
    }
  }

  async function handleNavigateSpecial () {
    if (isNavigating.value) return
    isNavigating.value = true
    try {
      await new Promise(resolve => setTimeout(resolve, 150))
      navigateToTab('special')
    } finally {
      setTimeout(() => {
        isNavigating.value = false
      }, 300)
    }
  }

  onMounted(() => store.navigateToPractice())
</script>

<style scoped>
.practice-page {
  min-height: 100%;
  padding: 16px;
  background: linear-gradient(180deg, #fffdf8 0%, #f5f8fd 100%);
  color: #10243c;
}



/* Elder: Fixed persistent context bar - more prominent */
.fixed-context-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 14px 18px;
  border-radius: 14px;
  background: linear-gradient(135deg, #156dd8 0%, #1a7fd8 100%);
  margin-bottom: 14px;
  box-shadow: 0 6px 20px rgba(21, 109, 216, 0.3);
  /* Elder: Larger size for better visibility */
  min-height: 60px;
}

.context-info {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.context-badge {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 0.9rem;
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

.context-detail {
  font-size: 0.82rem;
  color: rgba(255, 255, 255, 0.85);
}

.context-progress {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 2px;
}

.progress-numbers {
  font-size: 1rem;
  font-weight: 700;
  color: #ffffff;
}

.progress-numbers .unit,
.progress-percent .unit {
  font-size: 0.75rem;
  font-weight: 400;
}

.progress-percent {
  font-size: 0.85rem;
  color: rgba(255, 255, 255, 0.85);
}

.practice-header {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  align-items: flex-start;
}

.practice-header h1 {
  margin: 0;
  font-size: 1.25rem;
}

.practice-header p {
  margin: 6px 0 0;
  color: #5c748f;
  font-size: 0.95rem;
}

.practice-header p .unit {
  font-size: 0.82rem;
}

.header-actions {
  display: flex;
  gap: 8px;
}

/* Anxious: Button disabled state */
.header-actions button:disabled {
  opacity: 0.7;
  cursor: not-allowed;
}

/* Elder: Enhanced progress bar for better context retention */
.progress-bar-wrap {
  margin-top: 10px;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 14px;
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.92);
  border: 1.5px solid #d7e2f1;
}

.progress-bar {
  flex: 1;
  height: 12px;
  background: #e8eef6;
  border-radius: 6px;
  overflow: hidden;
  box-shadow: inset 0 1px 3px rgba(0, 0, 0, 0.1);
}

.progress-fill {
  height: 100%;
  background: linear-gradient(90deg, #156dd8, #3b8bff);
  border-radius: 6px;
  transition: width 0.3s ease;
  box-shadow: 0 1px 3px rgba(21, 109, 216, 0.3);
  position: relative;
  overflow: hidden;
}

.progress-glow {
  position: absolute;
  top: 0;
  right: 0;
  width: 30px;
  height: 100%;
  background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.4), transparent);
  animation: glow-sweep 2s ease-in-out infinite;
}

@keyframes glow-sweep {
  0% { transform: translateX(-30px); }
  100% { transform: translateX(100%); }
}

/* Elder: Progress label with larger font and unit labels */
.progress-label {
  font-size: 0.95rem;
  color: #10243c;
  white-space: nowrap;
  font-weight: 600;
}

.progress-label .unit {
  font-size: 0.8rem;
  font-weight: 400;
  color: #5c748f;
}

/* Elder: Context indicator for "currently practicing" */
.context-indicator {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 6px;
  padding: 4px 12px;
  border-radius: 999px;
  background: rgba(21, 109, 216, 0.1);
  border: 1px solid rgba(21, 109, 216, 0.2);
  font-size: 0.84rem;
  color: #156dd8;
  font-weight: 600;
}

.practice-panel {
  margin-top: 12px;
  border: 1px solid #d7e2f1;
  border-radius: 14px;
  background: #ffffff;
  padding: 14px;
}

.question-card {
  border: 1px solid #d7e2f1;
  border-radius: 12px;
  padding: 12px;
}

.question-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  align-items: center;
  color: #5c748f;
  font-size: 0.92rem;
}

/* Elder: Category tag with better visibility */
.category-tag {
  font-weight: 600;
  color: #3a6090;
  font-size: 0.9rem;
}

/* Newbie: Question type badge with tooltip */
.type-badge {
  position: relative;
  display: inline-block;
  border-radius: 999px;
  background: #e8f0ff;
  color: #156dd8;
  font-size: 0.82rem;
  font-weight: 600;
  padding: 2px 10px;
  border: 1px solid #b8d4f8;
  cursor: help;
}

.type-tooltip {
  position: absolute;
  bottom: calc(100% + 8px);
  left: 50%;
  transform: translateX(-50%);
  background: #1f3b5d;
  color: #ffffff;
  border-radius: 8px;
  padding: 6px 10px;
  font-size: 0.8rem;
  font-weight: 400;
  white-space: nowrap;
  z-index: 10;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.2);
}

.type-tooltip::after {
  content: '';
  position: absolute;
  top: 100%;
  left: 50%;
  transform: translateX(-50%);
  border: 6px solid transparent;
  border-top-color: #1f3b5d;
}

.progress-counter {
  font-size: 0.98rem;
  font-weight: 600;
  color: #10243c;
}

.progress-counter .unit {
  font-size: 0.8rem;
  font-weight: 400;
}

/* Newbie: Enhanced type explanation tip */
.type-tip {
  border-radius: 10px;
  background: linear-gradient(135deg, #fff8e6 0%, #fff3d0 100%);
  border: 1px solid #f5d070;
  color: #6b4a00;
  font-size: 0.9rem;
  padding: 10px 14px;
  margin-bottom: 12px;
}

.type-tip strong {
  display: block;
  margin-bottom: 6px;
  font-size: 0.95rem;
}

.type-tip p {
  margin: 0 0 8px;
  color: #7a5a10;
}

.tip-example {
  background: #ffffff;
  border-radius: 8px;
  padding: 8px 10px;
  font-size: 0.86rem;
  color: #5a4a20;
  border: 1px solid #f0e0a0;
}

.tip-example .correct-tag {
  display: inline-block;
  background: #1e7a50;
  color: #ffffff;
  border-radius: 4px;
  padding: 0 6px;
  font-size: 0.78rem;
  margin-left: 4px;
}

.choice-tip {
  background: linear-gradient(135deg, #e8f5ff 0%, #d8f0ff 100%);
  border-color: #a8d4ff;
  color: #0f4a70;
}

.choice-tip strong {
  color: #0f4a70;
}

.choice-tip p {
  color: #2a5a80;
}

.question-card h3 {
  margin: 12px 0;
  font-size: 1.15rem;
  line-height: 1.5;
}

.option-list {
  display: grid;
  gap: 10px;
}

/* Elder: Larger option buttons with better touch targets */
.option {
  border: 2.5px solid #d7e2f1;
  border-radius: 14px;
  background: #f9fbff;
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

/* Anxious: Disabled state for options */
.option:disabled {
  opacity: 0.7;
  cursor: not-allowed;
}

/* Elder: Enhanced selected state - strong border + background */
.option.is-correct {
  border-color: #1e7a50;
  border-width: 2.5px;
  background: linear-gradient(135deg, #d8f5e3 0%, #c0f0d0 100%);
  box-shadow: 0 2px 8px rgba(30, 122, 80, 0.2);
}

.option.is-wrong {
  border-color: #c02020;
  border-width: 2.5px;
  background: linear-gradient(135deg, #ffeaea 0%, #ffd8d8 100%);
  box-shadow: 0 2px 8px rgba(192, 32, 32, 0.2);
}

.option-key {
  font-size: 1.15rem;
  color: #10243c;
  min-width: 26px;
}

.option-text {
  font-size: 1.02rem;
  color: #1a2d45;
  line-height: 1.4;
}

/* Anxious: Button loading indicator */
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

/* Hothead: Answer confirmation dialog */
.confirm-dialog {
  margin-top: 12px;
  padding: 16px;
  border-radius: 12px;
  background: linear-gradient(135deg, #fef3c7 0%, #fde68a 100%);
  border: 1.5px solid #f59e0b;
}

.confirm-content {
  margin-bottom: 12px;
}

.confirm-content strong {
  display: block;
  font-size: 1.1rem;
  color: #92400e;
  margin-bottom: 6px;
}

.confirm-content p {
  margin: 4px 0;
  font-size: 1rem;
  color: #78350f;
}

.confirm-option {
  font-weight: 700;
  color: #d97706;
}

.confirm-hint {
  font-size: 0.9rem !important;
  color: #b45309 !important;
  font-style: italic;
}

.confirm-actions {
  display: flex;
  gap: 10px;
  justify-content: flex-end;
}

.confirm-actions button {
  padding: 8px 16px;
  border-radius: 8px;
  font-size: 0.95rem;
  font-weight: 600;
  cursor: pointer;
  min-height: 40px;
}

.confirm-actions .ghost {
  background: rgba(255, 255, 255, 0.6);
  border: 1px solid #d97706;
  color: #92400e;
}

.confirm-actions .ghost:hover {
  background: rgba(255, 255, 255, 0.9);
}

.confirm-actions .primary {
  background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%);
  border: none;
  color: #fff;
}

.confirm-actions .primary:hover {
  background: linear-gradient(135deg, #d97706 0%, #b45309 100%);
}

/* Hothead: Retry button */
.retry-btn {
  margin-top: 10px;
  padding: 10px 20px;
  border-radius: 8px;
  background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%);
  border: none;
  color: #fff;
  font-size: 1rem;
  font-weight: 700;
  cursor: pointer;
  min-height: 44px;
  box-shadow: 0 4px 12px rgba(239, 68, 68, 0.3);
}

.retry-hint {
  margin: 8px 0 0;
  font-size: 0.9rem;
  color: #b45309;
  font-style: italic;
}

.feedback {
  margin-top: 10px;
  border-radius: 10px;
  padding: 10px 14px;
}

.feedback p {
  margin: 0;
  font-size: 0.98rem;
}

.feedback small {
  color: #4f6781;
  font-size: 0.88rem;
}

.feedback.correct {
  background: linear-gradient(135deg, #e9f8f0 0%, #d8f0e8 100%);
}

.feedback.wrong {
  background: linear-gradient(135deg, #ffefef 0%, #ffe0e0 100%);
}

/* Elder: Larger pager buttons */
.pager {
  margin-top: 12px;
  display: flex;
  justify-content: space-between;
  gap: 10px;
}

/* Elder: Larger buttons */
button {
  border: 1px solid #d7e2f1;
  border-radius: 10px;
  background: #ffffff;
  padding: 10px 16px;
  cursor: pointer;
  min-height: 44px;
  font-size: 0.95rem;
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

@media (max-width: 760px) {
  .practice-page {
    padding: 14px;
  }

  .practice-header {
    flex-direction: column;
    align-items: stretch;
  }

  .fixed-context-bar {
    flex-direction: column;
    gap: 8px;
    align-items: flex-start;
  }

  .context-progress {
    align-items: flex-start;
    flex-direction: row;
    gap: 12px;
  }
}
</style>
