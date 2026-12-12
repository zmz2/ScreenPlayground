<template>
  <v-container class="quiz-page" data-testid="learning-quiz-page" fluid>
    <div class="bg-grid" />
    <div class="bg-orb bg-orb--1" />
    <div class="bg-orb bg-orb--2" />

    <v-row align="center" class="mb-4" justify="space-between">
      <div class="page-hero">
        <div class="breadcrumb">
          <button class="breadcrumb-link" @click="router.push(`/apps/learning-hub/course/${courseId}`)">Back to Course</button>
          <svg class="breadcrumb-sep" fill="none" viewBox="0 0 12 12"><path
            d="M4 2l4 4-4 4"
            stroke="currentColor"
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="1.2"
          /></svg>
          <span class="breadcrumb-current">Review & Quiz</span>
        </div>
        <h1 class="page-title">{{ store.activeCourse?.title || 'Course Quiz' }}</h1>
        <p class="page-subtitle">{{ store.studyPath }}</p>
      </div>
      <div class="d-flex ga-2 nav-btns">
        <v-btn variant="text" @click="router.push(`/apps/learning-hub/course/${courseId}`)">Back to Course</v-btn>
        <v-btn data-testid="learning-quiz-open-challenge" variant="text" @click="router.push('/apps/learning-hub/challenge')">Go to Weekly Challenge</v-btn>
        <v-btn data-testid="learning-quiz-open-history" variant="text" @click="router.push('/apps/learning-hub/history')">Learning History</v-btn>
      </div>
    </v-row>

    <!-- Summary Cards -->
    <v-row class="mb-4 summary-row" dense>
      <v-col v-for="card in summaryCards" :key="card.label" cols="6" md="3">
        <div class="summary-tile" :class="`summary-tile--${card.color}`">
          <span class="summary-tile__label">{{ card.label }}</span>
          <span class="summary-tile__value">{{ card.value }}</span>
          <span class="summary-tile__note">{{ card.note }}</span>
        </div>
      </v-col>
    </v-row>

    <v-card class="quiz-card" elevation="0">
      <div class="quiz-card__accent" />
      <v-card-title class="quiz-card__title-row">
        <div class="mode-toggle-wrapper">
          <v-btn-toggle v-model="mode" color="primary" density="comfortable" mandatory>
            <v-btn size="small" value="review">
              <span class="mode-label">Review</span>
              <span class="mode-hint" title="View today's review items to strengthen memory">?</span>
            </v-btn>
            <v-btn size="small" value="quiz">
              <span class="mode-label">Quiz</span>
              <span class="mode-hint" title="Test your learning, 60 points to pass">?</span>
            </v-btn>
          </v-btn-toggle>
          <span class="mode-desc">{{ mode === 'review' ? 'Prioritized review based on forgetting curve' : 'Test to verify knowledge mastery' }}</span>
        </div>
        <div v-if="!submitted && mode === 'quiz' && total > 0" class="quiz-dots">
          <span
            v-for="(q, qi) in store.quiz.questions"
            :key="qi"
            class="quiz-dot"
            :class="{
              'quiz-dot--answered': store.quiz.answers[q.id],
              'quiz-dot--current': qi === currentIndex,
            }"
          />
        </div>
      </v-card-title>
      <v-divider />

      <!-- Review Mode -->
      <div v-if="mode === 'review'" class="review-panel" data-testid="learning-quiz-review-panel">
        <div class="review-list">
          <div
            v-for="item in courseReviews"
            :key="item.id"
            class="review-item"
            :class="{ 'review-item--urgent': item.priority === 'high' }"
          >
            <div class="review-item__icon">
              <svg v-if="item.priority === 'high'" fill="none" viewBox="0 0 16 16"><path d="M8 1L9.8 5.1L14 5.7L11 8.9L11.8 13L8 11L4.2 13L5 8.9L2 5.7L6.2 5.1L8 1Z" fill="#E8634A" /></svg>
              <svg v-else fill="none" viewBox="0 0 16 16"><circle
                cx="8"
                cy="8"
                r="6"
                stroke="#4A90D9"
                stroke-width="1.5"
              /><path d="M8 4.5v4l2 1.5" stroke="#4A90D9" stroke-linecap="round" stroke-width="1.5" /></svg>
            </div>
            <div class="review-item__body">
              <p class="review-item__title">{{ item.title }}</p>
              <p class="review-item__sub">{{ item.reason }} · {{ item.dueLabel }}</p>
            </div>
            <v-btn
              class="btn-review"
              :color="item.priority === 'high' ? 'error' : 'orange'"
              :data-testid="`learning-quiz-complete-review-${item.id}`"
              size="small"
              variant="flat"
              @click="handleCompleteReview(item.id)"
            >
              Complete
            </v-btn>
          </div>
          <div v-if="courseReviews.length === 0" class="review-empty">
            <svg class="review-empty__art" fill="none" viewBox="0 0 48 48">
              <circle
                cx="24"
                cy="24"
                fill="rgba(43,140,111,0.1)"
                r="20"
                stroke="rgba(43,140,111,0.25)"
                stroke-width="2"
              />
              <path
                d="M14 24l7 7 13-14"
                stroke="#2B8C6F"
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2.5"
              />
            </svg>
            <p class="review-empty__title">No items to review today for this course</p>
            <p class="review-empty__sub">Switch to quiz to check your understanding.</p>
          </div>
        </div>
      </div>

      <!-- Quiz Mode -->
      <div v-else class="quiz-panel" data-testid="learning-quiz-question-panel">
        <div v-if="currentQuestion">
          <div class="question-header">
            <p class="question-count">Question {{ currentIndex + 1 }} of {{ total }}</p>
            <div class="question-progress">
              <div class="question-progress__fill" :style="{ width: ((currentIndex + 1) / total * 100) + '%' }" />
            </div>
          </div>
          <h2 class="question-title">{{ currentQuestion.text }}</h2>

          <div class="option-list">
            <button
              v-for="(option, index) in currentQuestion.options"
              :key="option"
              class="option-btn"
              :class="{ 'option-btn--active': store.quiz.answers[currentQuestion.id] === option, 'option-btn--loading': answeringQuestion }"
              :data-testid="`learning-quiz-answer-${index + 1}`"
              :disabled="answeringQuestion"
              type="button"
              @click="answer(option)"
            >
              <span class="option-letter">{{ ['A', 'B', 'C', 'D'][index] }}</span>
              <span class="option-text">{{ option }}</span>
            </button>
          </div>

          <div class="quiz-actions">
            <v-btn class="btn-nav" :disabled="currentIndex === 0" variant="text" @click="prev">Previous</v-btn>
            <v-btn
              class="btn-next"
              color="primary"
              data-testid="learning-quiz-next"
              :disabled="!canAdvance"
              :loading="submittingQuiz"
              variant="flat"
              @click="next"
            >
              {{ isLast ? 'Submit Quiz' : 'Next' }}
            </v-btn>
          </div>
        </div>
        <div v-else class="empty-copy">This course does not have quiz questions yet.</div>
      </div>

      <!-- Score Reveal -->
      <div v-if="submitted" class="score-reveal">
        <div class="score-ring">
          <svg viewBox="0 0 80 80">
            <circle
              class="score-ring__bg"
              cx="40"
              cy="40"
              fill="none"
              r="35"
              stroke-width="5"
            />
            <circle
              class="score-ring__fill"
              :class="scoreColorClass"
              cx="40"
              cy="40"
              fill="none"
              r="35"
              :stroke-dasharray="`${store.quiz.score * 2.2}, 220`"
              stroke-width="5"
            />
          </svg>
          <span class="score-ring__text">{{ store.quiz.score }}</span>
        </div>
        <p class="score-label">Quiz Score</p>
        <v-alert
          v-if="store.studySuggestion"
          class="mt-3 suggestion-alert"
          density="comfortable"
          type="info"
          variant="tonal"
        >
          {{ store.studySuggestion }}
        </v-alert>
        <div v-if="store.studySuggestion" class="d-flex flex-wrap ga-2 mt-3 justify-center">
          <v-btn
            color="secondary"
            data-testid="learning-quiz-view-suggestion"
            variant="tonal"
            @click="handleViewSuggestion"
          >
            Review Suggestion
          </v-btn>
          <v-btn
            color="warning"
            data-testid="learning-quiz-retry-wrong"
            :disabled="wrongQuestionIds.length === 0"
            variant="tonal"
            @click="handleRetryWrong"
          >
            Retry Wrong Questions
          </v-btn>
          <v-btn
            color="primary"
            data-testid="learning-quiz-apply-suggestion"
            variant="flat"
            @click="handleApplySuggestion"
          >
            Add Suggestion to Week Plan
          </v-btn>
        </div>
        <div v-if="masteryModuleOptions.length > 0" class="d-flex flex-wrap ga-2 mt-3 align-center justify-center">
          <v-select
            v-model="masteryModuleId"
            data-testid="learning-quiz-mastery-module"
            density="compact"
            hide-details
            item-title="title"
            item-value="value"
            :items="masteryModuleOptions"
            label="Module"
            style="max-width: 280px"
            variant="outlined"
          />
          <v-select
            v-model="masteryScore"
            data-testid="learning-quiz-mastery-score"
            density="compact"
            hide-details
            :items="[1, 2, 3, 4, 5]"
            label="Mastery"
            style="max-width: 140px"
            variant="outlined"
          />
          <v-btn
            color="success"
            data-testid="learning-quiz-save-mastery"
            variant="tonal"
            @click="handleRateMastery"
          >
            Save Mastery
          </v-btn>
        </div>
      </div>
    </v-card>

    <!-- Toast Notification -->
    <transition name="toast-fade">
      <aside v-if="toastText" class="toast">
        <svg fill="none" height="16" viewBox="0 0 24 24" width="16">
          <path d="M12 6v6l4 2m4-4a9 9 0 11-18 0 9 9 0 0118 0z" stroke="currentColor" stroke-linecap="round" stroke-width="2" />
        </svg>
        {{ toastText }}
      </aside>
    </transition>
  </v-container>
</template>

<script setup>
  import { computed, onMounted, ref } from 'vue'
  import { useRoute, useRouter } from 'vue-router'
  import { useLearningHubStore } from '@/apps/learning-hub/stores/learningHub'

  const store = useLearningHubStore()
  const route = useRoute()
  const router = useRouter()

  const mode = ref('review')
  const currentIndex = ref(0)
  const submitted = ref(false)
  const toastText = ref('')
  const wrongQuestionIds = ref([])
  const masteryModuleId = ref('')
  const masteryScore = ref(3)
  let toastTimer = null

  // Loading states for anxious users
  const answeringQuestion = ref(false)
  const submittingQuiz = ref(false)

  function showToast (message, duration = 2500) {
    if (toastTimer) clearTimeout(toastTimer)
    toastText.value = message
    toastTimer = setTimeout(() => {
      toastText.value = ''
    }, duration)
  }

  const courseId = computed(() => String(route.params.id || ''))
  const total = computed(() => store.quiz.questions.length)
  const currentQuestion = computed(() => store.quiz.questions[currentIndex.value])
  const isLast = computed(() => currentIndex.value >= total.value - 1)
  const canAdvance = computed(() => !!currentQuestion.value && !!store.quiz.answers[currentQuestion.value.id])
  const masteryModuleOptions = computed(() => (store.activeCourse?.modules || []).map(module => ({
    title: module.title,
    value: module.id,
  })))

  const courseReviews = computed(() => {
    return (store.reviewQueue || [])
      .filter(item => item.status !== 'done' && String(item.courseId || '') === courseId.value)
      .slice(0, 8)
  })

  const scoreColorClass = computed(() => {
    const s = store.quiz.score || 0
    if (s >= 85) return 'score-ring__fill--gold'
    if (s >= 60) return 'score-ring__fill--silver'
    return 'score-ring__fill--bronze'
  })

  const summaryCards = computed(() => {
    const s = store.quiz.score || 0
    return [
      { label: 'To Review', value: courseReviews.value.length, note: 'Current course only', color: 'review' },
      { label: 'Answered', value: Object.keys(store.quiz.answers || {}).length, note: `${total.value} questions total`, color: 'progress' },
      { label: 'Score', value: submitted.value ? `${s}` : '--', note: submitted.value ? scoreLabel(s) : 'Updates after submission', color: submitted.value ? (s >= 85 ? 'gold' : s >= 60 ? 'silver' : 'bronze') : 'default' },
      { label: 'Retry Wrong', value: store.retryWrongCount, note: `Suggested review ${store.suggestionViewedCount} times`, color: 'retry' },
    ]
  })

  function scoreLabel (s) {
    if (s >= 85) return 'Excellent'
    if (s >= 60) return 'Pass'
    return 'Keep Going'
  }

  async function load () {
    submitted.value = false
    currentIndex.value = 0
    await store.prepareEntry()
    store.startCourse(courseId.value)
    await store.loadQuiz(courseId.value)
    wrongQuestionIds.value = []
    masteryModuleId.value = store.activeCourse?.modules?.[0]?.id || ''
  }

  function answer (option) {
    if (!currentQuestion.value || answeringQuestion.value) return
    answeringQuestion.value = true
    const ok = store.answerQuestion(currentQuestion.value.id, option)
    if (!ok) {
      showToast('Answer submission failed, please try again')
    }
    setTimeout(() => {
      answeringQuestion.value = false
    }, 300)
  }

  async function next () {
    if (!canAdvance.value) return
    if (isLast.value) {
      if (submittingQuiz.value) return
      submittingQuiz.value = true
      const score = await store.submitQuiz()
      submittingQuiz.value = false
      if (score === 0 && !store.quiz.loaded) {
        showToast('Quiz submission failed, please try again')
        return
      }
      wrongQuestionIds.value = store.quiz.questions
        .filter(question => store.quiz.answers[question.id] !== question.answer)
        .map(question => question.id)
      submitted.value = true
      return
    }
    currentIndex.value += 1
  }

  function prev () {
    if (currentIndex.value > 0) currentIndex.value -= 1
  }

  function handleCompleteReview (reviewId) {
    const ok = store.completeReview(reviewId)
    if (!ok) {
      showToast(store.validationMessage || 'Failed to complete review item')
    }
  }

  function handleViewSuggestion () {
    const suggestion = store.viewStudySuggestion()
    showToast(suggestion ? 'Study suggestion reviewed' : 'No study suggestion available')
  }

  function handleRetryWrong () {
    const count = store.retryWrongQuestions(wrongQuestionIds.value)
    currentIndex.value = 0
    showToast(count > 0 ? `${count} wrong questions loaded` : 'No wrong questions available')
  }

  function handleApplySuggestion () {
    const ok = store.applyStudySuggestion()
    showToast(ok ? 'Suggestion added to week plan' : 'No suggestion available')
  }

  function handleRateMastery () {
    const ok = store.rateMastery(masteryModuleId.value, masteryScore.value)
    showToast(ok ? 'Module mastery saved' : 'Select a module first')
  }

  onMounted(load)
</script>

<style scoped>
.quiz-page {
  position: relative;
  max-width: 1240px;
  margin: 0 auto;
  padding: 18px 14px 24px;
  background:
    radial-gradient(circle at 95% 5%, rgba(232, 99, 74, 0.08) 0%, transparent 40%),
    radial-gradient(circle at 5% 90%, rgba(74, 144, 217, 0.06) 0%, transparent 35%),
    linear-gradient(180deg, #FFF9F6 0%, #FFFCF9 50%, #F7F4F0 100%);
  min-height: 100vh;
  overflow: hidden;
}

.bg-grid {
  position: fixed;
  inset: 0;
  pointer-events: none;
  z-index: 0;
  background-image:
    linear-gradient(rgba(232,99,74,0.022) 1px, transparent 1px),
    linear-gradient(90deg, rgba(232,99,74,0.022) 1px, transparent 1px);
  background-size: 40px 40px;
  mask-image: radial-gradient(ellipse at center, black 0%, transparent 70%);
  -webkit-mask-image: radial-gradient(ellipse at center, black 0%, transparent 70%);
}

.bg-orb {
  position: fixed;
  border-radius: 50%;
  pointer-events: none;
  z-index: 0;
}

.bg-orb--1 {
  top: -60px;
  right: -60px;
  width: 280px;
  height: 280px;
  background: radial-gradient(circle, rgba(232,99,74,0.07) 0%, transparent 70%);
}

.bg-orb--2 {
  bottom: 60px;
  left: -50px;
  width: 200px;
  height: 200px;
  background: radial-gradient(circle, rgba(74,144,217,0.06) 0%, transparent 70%);
}

/* Hero */
.page-hero { position: relative; z-index: 1; }

.breadcrumb {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 8px;
}

.breadcrumb-link {
  background: none;
  border: none;
  padding: 0;
  font-size: 0.78rem;
  color: rgba(232,99,74,0.7);
  font-weight: 600;
  cursor: pointer;
  transition: color 0.15s;
}

.breadcrumb-link:hover { color: #E8634A; }

.breadcrumb-sep {
  width: 12px;
  height: 12px;
  color: rgba(43,36,32,0.3);
}

.breadcrumb-current {
  font-size: 0.78rem;
  color: rgba(43,36,32,0.5);
  font-weight: 500;
}

.page-label {
  margin: 0;
  font-size: 0.74rem;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: rgba(232, 99, 74, 0.7);
  font-weight: 600;
}

.page-title {
  margin: 4px 0 0;
  font-size: 1.85rem;
  font-weight: 900;
  color: #2B2420;
  letter-spacing: -0.02em;
}

.page-subtitle {
  margin: 4px 0 0;
  font-size: 0.82rem;
  color: rgba(43,36,32,0.45);
}

.nav-btns { flex-shrink: 0; position: relative; z-index: 1; }

/* Summary Tiles */
.summary-row { position: relative; z-index: 1; }

.summary-tile {
  padding: 14px 16px;
  border-radius: 16px;
  background: rgba(255,255,255,0.97);
  border: 1px solid rgba(232,99,74,0.1);
  box-shadow: 0 4px 20px rgba(232,99,74,0.07);
  display: flex;
  flex-direction: column;
  gap: 3px;
  transition: transform 0.2s, box-shadow 0.2s;
}

.summary-tile:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 28px rgba(232,99,74,0.12);
}

.summary-tile--review { border-color: rgba(232,99,74,0.1); }
.summary-tile--progress { border-color: rgba(74,144,217,0.1); }
.summary-tile--gold { border-color: rgba(245,166,35,0.2); background: linear-gradient(135deg, rgba(255,255,255,0.98), rgba(255,250,235,0.7)); }
.summary-tile--silver { border-color: rgba(74,144,217,0.2); }
.summary-tile--bronze { border-color: rgba(232,99,74,0.15); }
.summary-tile--retry { border-color: rgba(156,39,176,0.1); }

.summary-tile__label {
  font-size: 0.72rem;
  color: rgba(43,36,32,0.5);
  font-weight: 600;
  letter-spacing: 0.02em;
}

.summary-tile__value {
  font-size: 1.4rem;
  font-weight: 900;
  color: #2B2420;
  letter-spacing: -0.02em;
  line-height: 1.1;
}

.summary-tile--gold .summary-tile__value { color: #F5A623; }
.summary-tile--silver .summary-tile__value { color: #4A90D9; }
.summary-tile--bronze .summary-tile__value { color: #E8634A; }

.summary-tile__note {
  font-size: 0.7rem;
  color: rgba(43,36,32,0.48);
}

/* Quiz Card */
.quiz-card {
  position: relative;
  z-index: 1;
  border-radius: 20px;
  background: rgba(255,255,255,0.97);
  border: 1.5px solid rgba(232,99,74,0.1);
  box-shadow: 0 4px 24px rgba(232,99,74,0.08);
  overflow: hidden;
}

.quiz-card__accent {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 3px;
  background: linear-gradient(90deg, #E8634A, #F5A623, #FF8A65);
}

.quiz-card__title-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-bottom: 8px;
  position: relative;
  z-index: 1;
}

.mode-toggle-wrapper {
  display: flex;
  align-items: center;
  gap: 10px;
}

.mode-label {
  font-weight: 700;
}

.mode-hint {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 14px;
  height: 14px;
  border-radius: 50%;
  background: rgba(232,99,74,0.15);
  color: #E8634A;
  font-size: 0.65rem;
  font-weight: 800;
  margin-left: 4px;
  cursor: help;
  transition: background 0.2s;
}

.mode-hint:hover {
  background: rgba(232,99,74,0.3);
}

.mode-desc {
  font-size: 0.72rem;
  color: rgba(43,36,32,0.45);
  font-weight: 500;
}

.quiz-dots {
  display: flex;
  gap: 5px;
  align-items: center;
}

.quiz-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: rgba(232,99,74,0.15);
  transition: background 0.2s, transform 0.2s;
}

.quiz-dot--answered { background: rgba(232,99,74,0.4); }
.quiz-dot--current { background: #E8634A; transform: scale(1.25); }

/* Review Panel */
.review-panel { padding: 8px 4px; }

.review-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 12px 16px;
}

.review-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 14px;
  border-radius: 14px;
  background: rgba(255,255,255,0.97);
  border: 1.5px solid rgba(0,0,0,0.05);
  transition: transform 0.15s, box-shadow 0.15s;
  animation: review-in 0.3s ease-out both;
}

@keyframes review-in {
  from { opacity: 0; transform: translateX(-8px); }
  to { opacity: 1; transform: translateX(0); }
}

.review-item:hover {
  transform: translateX(4px);
  box-shadow: 0 4px 16px rgba(0,0,0,0.06);
}

.review-item--urgent {
  border-color: rgba(232,99,74,0.25);
  background: linear-gradient(135deg, rgba(255,255,255,0.99), rgba(255,243,237,0.4));
}

.review-item__icon {
  display: grid;
  place-items: center;
  width: 32px;
  height: 32px;
  border-radius: 10px;
  background: rgba(232,99,74,0.1);
  flex-shrink: 0;
}

.review-item__icon svg { width: 16px; height: 16px; }

.review-item__body {
  flex: 1;
  min-width: 0;
}

.review-item__title {
  margin: 0 0 3px;
  font-size: 0.88rem;
  font-weight: 700;
  color: #2B2420;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.review-item__sub {
  margin: 0;
  font-size: 0.72rem;
  color: rgba(43,36,32,0.5);
}

.btn-review {
  border-radius: 999px !important;
  font-weight: 700 !important;
  font-size: 0.75rem !important;
  flex-shrink: 0;
}

.review-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 32px 20px;
}

.review-empty__art { width: 56px; height: 56px; margin-bottom: 12px; }
.review-empty__title { margin: 0 0 4px; font-size: 0.92rem; font-weight: 700; color: #2B8C6F; }
.review-empty__sub { margin: 0; font-size: 0.78rem; color: rgba(43,140,111,0.7); }

/* Quiz Panel */
.quiz-panel { padding: 24px 20px; }

.question-header {
  display: flex;
  align-items: center;
  gap: 14px;
  margin-bottom: 14px;
}

.question-count {
  margin: 0;
  color: rgba(232,99,74,0.7);
  font-size: 0.8rem;
  font-weight: 700;
  letter-spacing: 0.04em;
  white-space: nowrap;
}

.question-progress {
  flex: 1;
  height: 4px;
  border-radius: 999px;
  background: rgba(232,99,74,0.12);
  overflow: hidden;
}

.question-progress__fill {
  height: 100%;
  border-radius: 999px;
  background: linear-gradient(90deg, #E8634A, #F5A623);
  transition: width 0.4s ease;
}

.question-title {
  margin: 0 0 20px;
  font-size: 1.2rem;
  font-weight: 800;
  color: #2B2420;
  letter-spacing: -0.01em;
  line-height: 1.4;
}

.option-list {
  display: grid;
  gap: 10px;
}

.option-btn {
  display: flex;
  align-items: center;
  gap: 12px;
  border: 1.5px solid rgba(43,36,32,0.1);
  border-radius: 16px;
  background: rgba(255,255,255,0.97);
  text-align: left;
  padding: 14px 18px;
  cursor: pointer;
  font: inherit;
  color: #2B2420;
  font-size: 0.92rem;
  font-weight: 500;
  transition: border-color 0.2s, background 0.2s, transform 0.15s, box-shadow 0.2s;
}

.option-btn:hover {
  border-color: rgba(232,99,74,0.35);
  background: rgba(255,243,237,0.4);
  transform: translateX(4px);
  box-shadow: 0 4px 16px rgba(232,99,74,0.08);
}

.option-btn--active {
  border-color: #E8634A;
  background: rgba(232,99,74,0.08);
  box-shadow: 0 0 0 3px rgba(232,99,74,0.15);
}

.option-btn--loading {
  opacity: 0.7;
  cursor: wait;
}

.option-letter {
  display: grid;
  place-items: center;
  width: 26px;
  height: 26px;
  border-radius: 8px;
  background: rgba(232,99,74,0.1);
  border: 1px solid rgba(232,99,74,0.2);
  font-size: 0.72rem;
  font-weight: 800;
  color: #E8634A;
  flex-shrink: 0;
}

.option-btn--active .option-letter {
  background: #E8634A;
  color: white;
  border-color: #E8634A;
}

.option-text { flex: 1; }

.quiz-actions {
  display: flex;
  gap: 12px;
  margin-top: 20px;
}

.btn-nav {
  font-weight: 600 !important;
  color: rgba(43,36,32,0.5) !important;
}

.btn-next {
  border-radius: 999px !important;
  font-weight: 700 !important;
  background: linear-gradient(135deg, #FF7043 0%, #FF5722 100%) !important;
  box-shadow: 0 4px 16px rgba(255,112,67,0.35) !important;
}

.btn-next:hover:not(:disabled) {
  box-shadow: 0 6px 22px rgba(255,112,67,0.5) !important;
}

/* Score Reveal */
.score-reveal {
  display: flex;
  flex-direction: column;
  align-items: center;
  margin: 0 20px 20px;
  padding: 24px;
  background: linear-gradient(135deg, rgba(255,255,255,0.99), rgba(255,243,237,0.5));
  border-radius: 20px;
  border: 1px solid rgba(232,99,74,0.12);
  animation: score-in 0.5s cubic-bezier(0.34,1.56,0.64,1) both;
}

@keyframes score-in {
  from { opacity: 0; transform: scale(0.9); }
  to { opacity: 1; transform: scale(1); }
}

.score-ring {
  position: relative;
  width: 80px;
  height: 80px;
}

.score-ring svg {
  width: 100%;
  height: 100%;
  transform: rotate(-90deg);
}

.score-ring__bg { stroke: rgba(232,99,74,0.12); }

.score-ring__fill {
  stroke: #E8634A;
  stroke-linecap: round;
  transition: stroke-dasharray 0.8s ease;
}

.score-ring__fill--gold { stroke: #F5A623; }
.score-ring__fill--silver { stroke: #4A90D9; }
.score-ring__fill--bronze { stroke: #E8634A; }

.score-ring__text {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  font-size: 1.4rem;
  font-weight: 900;
  color: #2B2420;
  letter-spacing: -0.03em;
}

.score-label {
  margin: 8px 0 0;
  font-size: 0.82rem;
  font-weight: 600;
  color: rgba(43,36,32,0.5);
}

.suggestion-alert {
  border-radius: 12px !important;
  width: 100%;
}

.empty-copy {
  padding: 20px;
  color: rgba(43,36,32,0.5);
  font-size: 0.92rem;
}

/* Override v-card-title */
:deep(.v-card-title) {
  font-weight: 700 !important;
  color: #2B2420 !important;
  font-size: 1rem !important;
}

/* Toast Notification */
.toast {
  position: fixed;
  bottom: 24px;
  left: 50%;
  transform: translateX(-50%);
  background: linear-gradient(135deg, #E8634A, #FF7043);
  color: white;
  padding: 12px 20px;
  border-radius: 10px;
  font-size: 14px;
  font-weight: 500;
  display: flex;
  align-items: center;
  gap: 8px;
  box-shadow: 0 4px 16px rgba(232, 99, 74, 0.4);
  z-index: 9999;
}

.toast-fade-enter-active,
.toast-fade-leave-active {
  transition: opacity 0.25s ease, transform 0.25s ease;
}

.toast-fade-enter-from,
.toast-fade-leave-to {
  opacity: 0;
  transform: translateX(-50%) translateY(10px);
}

@media (max-width: 600px) {
  .summary-tile__value { font-size: 1.2rem; }
  .quiz-panel { padding: 16px 12px; }
}
</style>
