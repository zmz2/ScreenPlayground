<template>
  <section class="special-page" data-testid="drive-special-tab">
    <header class="special-header">
      <div>
        <h1>Special Practice</h1>
        <p>Pick a weak topic and do a set of questions to get back in the zone.</p>
      </div>
      <div class="header-actions">
        <button class="ghost" type="button" @click="navigateToTab('home')">Back to Home</button>
        <!-- Anxious: Add loading state -->
        <button class="primary" :disabled="isRefreshing" type="button" @click="handleRefresh">
          <span v-if="isRefreshing" class="btn-loading-light" />
          {{ isRefreshing ? 'Loading...' : 'Get New Set' }}
        </button>
      </div>
    </header>

    <section class="special-layout">
      <aside class="category-rail">
        <h2>Category Selection</h2>
        <button
          v-for="category in store.categories"
          :key="category"
          class="category-item"
          :class="{ active: store.specialCategory === category }"
          type="button"
          @click="store.setSpecialCategory(category)"
        >
          <strong>{{ category }}</strong>
          <small>{{ categoryRatioLabel(category) }}</small>
        </button>

        <div class="rail-tip">
          <small>Current Priority</small>
          <strong>{{ weakestCategories[0]?.category || 'Any Category' }}</strong>
          <p>Focus on categories with low accuracy for better results.</p>
        </div>
      </aside>

      <article class="practice-column">
        <div class="stage-strip">
          <span>Current Category: {{ store.specialCategory }}</span>
          <!-- Elder: Larger progress counter -->
          <span class="progress-counter">Question {{ store.specialProgress.current }} / {{ store.specialProgress.total }}</span>
          <span>Accuracy: {{ currentCategoryAccuracy.ratio }}%</span>
        </div>

        <div v-if="specialQuestion" class="question-card">
          <div class="question-head">
            <span>{{ specialQuestion.category }}</span>
            <!-- Newbie: Question type badge -->
            <span class="type-badge">{{ questionTypeLabel(specialQuestion.type) }}</span>
            <button class="ghost small" :disabled="isFavoriting" type="button" @click="handleToggleFavorite(specialQuestion)">
              <span v-if="isFavoriting" class="btn-loading-dark small" />
              {{ store.isFavorite(specialQuestion) ? 'Unfavorite' : 'Favorite' }}
            </button>
          </div>

          <!-- Newbie: Type explanation tip -->
          <div v-if="specialQuestion.type === 'judge'" class="type-tip">
            💡 True/False Question: Choose "True" or "False", click the option to answer.
          </div>

          <h3>{{ specialQuestion.stem }}</h3>
          <!-- Elder: Larger options -->
          <div class="option-list">
            <button
              v-for="option in specialQuestion.options"
              :key="option.key"
              class="option"
              :class="specialOptionClass(specialQuestion, option.key)"
              :disabled="isAnswering"
              type="button"
              @click="handleAnswer(specialQuestion.id, option.key)"
            >
              <strong class="option-key">{{ option.key }}</strong>
              <span class="option-text">{{ option.text }}</span>
            </button>
          </div>

          <div v-if="specialResult" class="feedback" :class="{ correct: specialResult.correct, wrong: !specialResult.correct }">
            <p>{{ specialResult.correct ? 'Correct!' : `Wrong! The correct answer is ${specialResult.correctKey}` }}</p>
            <small>{{ specialResult.explanation }}</small>
          </div>
        </div>

        <div class="pager">
          <button class="ghost" type="button" @click="store.prevSpecial()">Previous</button>
          <button class="ghost" type="button" @click="store.nextSpecial()">Next</button>
        </div>
      </article>
    </section>



    <transition name="toast-fade">
      <aside v-if="toastText" class="toast">{{ toastText }}</aside>
    </transition>
  </section>
</template>

<script setup>
  import { computed, ref } from 'vue'
  import { useDrivingQuizUi } from '@/apps/driving-quiz/composables/useDrivingQuizUi'

  const {
    store,
    toastText,
    specialQuestion,
    specialResult,
    currentCategoryAccuracy,
    navigateToTab,
    answerSpecial,
    toggleFavorite,
    specialOptionClass,
  } = useDrivingQuizUi()

  // Anxious: Loading states
  const isRefreshing = ref(false)
  const isFavoriting = ref(false)
  const isAnswering = ref(false)

  let lastAnswerTime = 0

  async function handleRefresh () {
    if (isRefreshing.value) return
    isRefreshing.value = true
    try {
      await new Promise(resolve => setTimeout(resolve, 150))
      store.refreshSpecialQuestions()
    } finally {
      setTimeout(() => {
        isRefreshing.value = false
      }, 300)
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

  async function handleAnswer (questionId, key) {
    const now = Date.now()
    if (now - lastAnswerTime < 500) return
    lastAnswerTime = now

    if (isAnswering.value) return
    isAnswering.value = true
    try {
      await new Promise(resolve => setTimeout(resolve, 100))
      answerSpecial(questionId, key)
    } finally {
      setTimeout(() => {
        isAnswering.value = false
      }, 300)
    }
  }

  const weakestCategories = computed(() => {
    return store.categoryAccuracy.toSorted((a, b) => a.ratio - b.ratio)
  })

  function categoryRatioLabel (category) {
    const row = store.categoryAccuracy.find(item => item.category === category)
    return row ? `${row.ratio}%` : '0%'
  }

  // Newbie: Question type label
  function questionTypeLabel (type) {
    if (type === 'judge') return 'True/False'
    return 'Multiple Choice'
  }
</script>

<style scoped>
.special-page {
  min-height: 100%;
  padding: 16px;
  background: linear-gradient(160deg, #f8fbff 0%, #fff9f2 100%);
  color: #13263f;
}



.special-header {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  align-items: flex-start;
}

.special-header h1 {
  margin: 0;
}

.special-header p {
  margin: 6px 0 0;
  color: #5b7591;
}

.header-actions {
  display: flex;
  gap: 8px;
}

.special-layout {
  margin-top: 12px;
  display: grid;
  grid-template-columns: 260px 1fr;
  gap: 12px;
}

.category-rail {
  border: 1px solid #d6e2f2;
  border-radius: 14px;
  background: #ffffff;
  padding: 10px;
}

.category-rail h2 {
  margin: 0 0 8px;
  font-size: 1rem;
}

.category-item {
  width: 100%;
  margin-top: 6px;
  border: 1px solid #d6e2f2;
  border-radius: 10px;
  background: #f9fbff;
  padding: 12px;
  text-align: left;
  cursor: pointer;
  /* Elder: Larger touch target */
  min-height: 52px;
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
  border: 2px solid rgba(21, 109, 216, 0.3);
  border-top-color: #156dd8;
  border-radius: 50%;
  animation: spin 0.7s linear infinite;
  margin-right: 4px;
}

.btn-loading-dark.small {
  width: 10px;
  height: 10px;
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

.category-item strong {
  display: block;
}

.category-item small {
  color: #5b7591;
}

.category-item.active {
  border-color: #146fd9;
  background: #ecf5ff;
}

.rail-tip {
  margin-top: 10px;
  border-top: 1px dashed #d6e2f2;
  padding-top: 10px;
}

.rail-tip small {
  color: #5b7591;
}

.rail-tip strong {
  display: block;
  margin-top: 4px;
}

.rail-tip p {
  margin: 4px 0 0;
  color: #5b7591;
}

.practice-column {
  border: 1px solid #d6e2f2;
  border-radius: 14px;
  background: #ffffff;
  padding: 12px;
}

.stage-strip {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  color: #5b7591;
  font-size: 0.9rem;
}

/* Elder: Larger progress counter */
.progress-counter {
  font-size: 0.96rem;
  font-weight: 700;
  color: #10263f;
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

/* Newbie: Type explanation tip */
.type-tip {
  border-radius: 8px;
  background: #fff8e6;
  border: 1px solid #f5d070;
  color: #6b4a00;
  font-size: 0.86rem;
  padding: 6px 10px;
  margin-bottom: 8px;
}

.question-card {
  margin-top: 10px;
  border: 1px solid #d6e2f2;
  border-radius: 12px;
  padding: 10px;
}

.question-head {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  align-items: center;
  color: #5b7591;
}

.question-card h3 {
  margin: 10px 0;
}

.option-list {
  display: grid;
  gap: 8px;
}

.option {
  border: 2.5px solid #d6e2f2;
  border-radius: 14px;
  background: #f9fbff;
  text-align: left;
  padding: 14px 16px;
  cursor: pointer;
  display: flex;
  gap: 12px;
  min-height: 56px;
  align-items: center;
  transition: all 0.2s ease;
}

/* Anxious: Disabled option */
.option:disabled {
  opacity: 0.7;
  cursor: not-allowed;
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
  border: 1px solid #d6e2f2;
  border-radius: 10px;
  background: #ffffff;
  padding: 7px 11px;
  cursor: pointer;
}

button.primary {
  background: #146fd9;
  border-color: #146fd9;
  color: #ffffff;
}

button.ghost {
  background: transparent;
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
  .special-layout {
    grid-template-columns: 1fr;
  }
}
</style>
