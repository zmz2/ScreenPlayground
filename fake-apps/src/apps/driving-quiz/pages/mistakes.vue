<template>
  <section class="mistake-page" data-testid="drive-mistake-tab">
    <header class="mistake-header">
      <div>
        <h1>Mistake Center</h1>
        <p>High-frequency mistakes and recent answers are displayed here.</p>
      </div>
      <div class="header-actions">
        <!-- Anxious: Add loading states -->
        <button class="primary" :disabled="isPracticing" type="button" @click="handleStartMistakePractice('random')">
          <span v-if="isPracticing" class="btn-loading-light" />
          {{ isPracticing ? 'Starting...' : 'Random Practice' }}
        </button>
        <button class="ghost" :disabled="isPracticing" type="button" @click="handleStartMistakePractice('order')">
          {{ isPracticing ? 'Starting...' : 'Sequential Practice' }}
        </button>
        <button class="ghost" type="button" @click="navigateToTab('home')">Back to Home</button>
        <button class="ghost" type="button" @click="navigateToTab('exam')">Back to Exam</button>
      </div>
    </header>

    <section class="mistake-layout">
      <article class="list-column">
        <div class="list-summary">
          <span>Total Mistakes {{ store.mistakesSorted.length }}</span>
          <span>{{ topMistakeCategory ? `${topMistakeCategory} has most errors` : 'Keep practicing to build your mistake book' }}</span>
          <button class="danger" :disabled="isClearing" type="button" @click="handleClearMistakes">
            <span v-if="isClearing" class="btn-loading-dark" />
            {{ isClearing ? 'Clearing...' : 'Clear Mistake Book' }}
          </button>
        </div>

        <p v-if="store.mistakesSorted.length === 0" class="empty-note">
          No mistake records yet.
        </p>

        <div v-else class="mistake-table">
          <div class="table-head">
            <span>Category</span>
            <span>Question</span>
            <span>Last Answer</span>
            <span>Wrong Count</span>
            <span>Action</span>
          </div>
          <div v-for="item in store.mistakesSorted" :key="item.id" class="table-row">
            <span>{{ item.questionSnapshot.category }}</span>
            <span class="stem">{{ item.questionSnapshot.stem }}</span>
            <span>{{ item.lastSelectedKey }}</span>
            <span>{{ item.wrongCount }}</span>
            <button class="ghost small" type="button" @click="store.removeMistake(item.id)">Remove</button>
          </div>
        </div>
      </article>

      <aside class="practice-column">
        <h2>Practice Panel</h2>
        <p v-if="!store.mistakePractice.active">Choose random or sequential practice from above.</p>

        <div v-if="store.mistakePractice.active && mistakeQuestion" class="question-card">
          <div class="practice-top">
            <strong>{{ store.mistakePractice.mode === 'order' ? 'Sequential Practice' : 'Random Practice' }}</strong>
            <span class="mistake-progress-counter">{{ store.mistakePracticeProgress.current }}/{{ store.mistakePracticeProgress.total }}</span>
          </div>

          <!-- Newbie: Question type badge -->
          <div class="question-meta-row">
            <span class="type-badge">{{ questionTypeLabel(mistakeQuestion.type) }}</span>
          </div>

          <h3>{{ mistakeQuestion.stem }}</h3>
          <!-- Elder: Larger options -->
          <div class="option-list">
            <button
              v-for="option in mistakeQuestion.options"
              :key="option.key"
              class="option"
              :class="mistakeOptionClass(mistakeQuestion, option.key)"
              :disabled="store.mistakePractice.answers[mistakeQuestion.id]"
              type="button"
              @click="handleAnswerMistake(mistakeQuestion.id, option.key)"
            >
              <strong class="option-key">{{ option.key }}</strong>
              <span class="option-text">{{ option.text }}</span>
            </button>
          </div>

          <div v-if="mistakeResult" class="feedback" :class="{ correct: mistakeResult.correct, wrong: !mistakeResult.correct }">
            <p>{{ mistakeResult.correct ? 'Correct this time, consider removing from mistake book.' : `Still wrong, correct answer is ${mistakeResult.correctKey}` }}</p>
            <small>{{ mistakeResult.explanation }}</small>
          </div>

          <div class="pager">
            <button class="ghost" type="button" @click="store.jumpMistakePractice(store.mistakePractice.index - 1)">Previous</button>
            <button class="ghost" type="button" @click="store.nextMistakePractice()">Next</button>
            <button class="ghost" type="button" @click="store.stopMistakePractice()">End Practice</button>
          </div>
        </div>
      </aside>
    </section>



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
    mistakeQuestion,
    mistakeResult,
    topMistakeCategory,
    navigateToTab,
    startMistakePractice,
    clearMistakes,
    answerMistake,
    mistakeOptionClass,
  } = useDrivingQuizUi()

  // Anxious: Loading states
  const isPracticing = ref(false)
  const isClearing = ref(false)

  async function handleStartMistakePractice (mode) {
    if (isPracticing.value) return
    isPracticing.value = true
    try {
      await new Promise(resolve => setTimeout(resolve, 150))
      startMistakePractice(mode)
    } finally {
      setTimeout(() => {
        isPracticing.value = false
      }, 300)
    }
  }

  async function handleClearMistakes () {
    if (isClearing.value) return
    isClearing.value = true
    try {
      await new Promise(resolve => setTimeout(resolve, 150))
      clearMistakes()
    } finally {
      setTimeout(() => {
        isClearing.value = false
      }, 300)
    }
  }

  async function handleAnswerMistake (questionId, key) {
    if (store.mistakePractice.answers[questionId]) return
    await new Promise(resolve => setTimeout(resolve, 100))
    answerMistake(questionId, key)
  }

  // Newbie: Question type label
  function questionTypeLabel (type) {
    if (type === 'judge') return 'True/False'
    return 'Multiple Choice'
  }
</script>

<style scoped>
.mistake-page {
  min-height: 100%;
  padding: 16px;
  background: linear-gradient(180deg, #fff9f9 0%, #f6f8fc 100%);
  color: #17273f;
}



.mistake-header {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  align-items: flex-start;
}

.mistake-header h1 {
  margin: 0;
}

.mistake-header p {
  margin: 6px 0 0;
  color: #5e748f;
}

.header-actions {
  display: flex;
  gap: 8px;
}

/* Anxious: Button loading states */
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
  width: 12px;
  height: 12px;
  border: 2px solid rgba(180, 35, 24, 0.3);
  border-top-color: #b42318;
  border-radius: 50%;
  animation: spin 0.7s linear infinite;
  margin-right: 4px;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

/* Anxious: Button disabled states */
.header-actions button:disabled,
button:disabled {
  opacity: 0.7;
  cursor: not-allowed;
}

.mistake-layout {
  margin-top: 12px;
  display: grid;
  grid-template-columns: 1.7fr 1fr;
  gap: 12px;
}

.list-column,
.practice-column {
  border: 1px solid #d9e0ef;
  border-radius: 14px;
  background: #ffffff;
  padding: 12px;
}

.list-summary {
  display: grid;
  grid-template-columns: 1fr 1fr auto;
  gap: 8px;
  align-items: center;
  color: #5e748f;
  font-size: 0.9rem;
}

.empty-note {
  margin-top: 10px;
  border: 1px dashed #d7b3b3;
  border-radius: 10px;
  background: #fff6f6;
  padding: 10px;
  color: #735e6f;
}

.mistake-table {
  margin-top: 10px;
  border: 1px solid #e1e6f1;
  border-radius: 12px;
  overflow: hidden;
}

.table-head,
.table-row {
  display: grid;
  grid-template-columns: 120px 1fr 110px 80px 72px;
  gap: 8px;
  align-items: center;
  padding: 9px 10px;
}

.table-head {
  background: #f3f7fd;
  font-size: 0.84rem;
  color: #5e748f;
}

.table-row {
  border-top: 1px solid #edf1f7;
  font-size: 0.9rem;
}

.table-row .stem {
  color: #2d425d;
}

.practice-column h2 {
  margin: 0;
}

.practice-column > p {
  margin-top: 8px;
  color: #5e748f;
}

.question-card {
  margin-top: 10px;
  border: 1px solid #d9e0ef;
  border-radius: 12px;
  background: #fcfdff;
  padding: 10px;
}

.practice-top {
  display: flex;
  justify-content: space-between;
  color: #5e748f;
}

/* Elder: Larger progress counter */
.mistake-progress-counter {
  font-size: 0.96rem;
  font-weight: 700;
  color: #10263f;
}

/* Newbie: Question type badge */
.question-meta-row {
  margin-top: 4px;
}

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

.question-card h3 {
  margin: 10px 0;
}

.option-list {
  display: grid;
  gap: 8px;
}

.option {
  border: 2.5px solid #d9e0ef;
  border-radius: 14px;
  background: #f8fbff;
  text-align: left;
  padding: 14px 16px;
  cursor: pointer;
  display: flex;
  gap: 12px;
  min-height: 56px;
  align-items: center;
  transition: all 0.2s ease;
}

/* Elder: Enhanced correct/wrong states */
.option.is-correct {
  border-color: #1e7a50;
  border-width: 2.5px;
  background: #d8f5e3;
}

.option.is-wrong {
  border-color: #c02020;
  border-width: 2.5px;
  background: #ffeaea;
}

/* Anxious: Disabled option state */
.option:disabled {
  opacity: 0.7;
  cursor: not-allowed;
}

.option-key {
  font-size: 1.1rem;
  color: #10243c;
  min-width: 22px;
}

.option-text {
  font-size: 1rem;
  color: #1a2d45;
  line-height: 1.4;
}

.feedback {
  margin-top: 8px;
  border-radius: 10px;
  padding: 8px 10px;
}

.feedback p {
  margin: 0;
}

.feedback small {
  color: #4f6781;
}

.feedback.correct {
  background: #e9f8f0;
}

.feedback.wrong {
  background: #ffefef;
}

.pager {
  margin-top: 10px;
  display: flex;
  justify-content: space-between;
  gap: 8px;
}

button {
  border: 1px solid #d9e0ef;
  border-radius: 10px;
  background: #ffffff;
  padding: 7px 11px;
  cursor: pointer;
}

button.primary {
  background: #156dd8;
  border-color: #156dd8;
  color: #ffffff;
}

button.ghost {
  background: transparent;
}

button.danger {
  border-color: #efc1c1;
  color: #b42318;
}

button.small {
  font-size: 0.84rem;
  padding: 5px 8px;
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
  .mistake-layout {
    grid-template-columns: 1fr;
  }

  .list-summary {
    grid-template-columns: 1fr;
  }

  .table-head,
  .table-row {
    grid-template-columns: 92px 1fr 90px 64px 60px;
  }
}
</style>
