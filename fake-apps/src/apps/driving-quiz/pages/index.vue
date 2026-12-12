<template>
  <section class="home-page" data-testid="drive-home-tab">
    <!-- Newbie: Guide strip - fixed top area (comes first so elder status bar is more prominent) -->
    <div v-if="showGuideStrip" class="guide-strip">
      <div class="guide-strip-inner">
        <span class="guide-strip-icon">🚗</span>
        <div class="guide-strip-content">
          <strong>Driving Practice: Questions → Mistakes → Special → Mock Exam</strong>
          <small>Current: {{ currentGuideStep }} | True/False: choose Correct/Incorrect | Multiple choice: A/B/C/D | Star to bookmark</small>
        </div>
        <button class="guide-strip-btn" type="button" @click="dismissGuideStrip">Collapse</button>
      </div>
    </div>

    <!-- Elder: Fixed persistent status bar (prominent, z-index higher than guide strip) -->
    <div class="fixed-status-bar">
      <div class="status-item">
        <span class="status-label">Today's Progress</span>
        <span class="status-value">{{ store.todayProgress.answered }}<span class="unit">/ {{ store.todayProgress.total }}</span></span>
      </div>
      <div class="status-divider" />
      <div class="status-item">
        <span class="status-label">Accuracy</span>
        <span class="status-value">{{ overallAccuracy }}<span class="unit">%</span></span>
      </div>
      <div class="status-divider" />
      <div class="status-item">
        <span class="status-label">Streak</span>
        <span class="status-value">{{ store.stats.streakDays }}<span class="unit">days</span></span>
      </div>
    </div>

    <!-- Newbie: Help button -->
    <button class="help-float-btn" title="Guide" type="button" @click="showGuideStrip = true">?</button>

    <header class="home-header">
      <div>
        <p class="kicker">Today's Practice</p>
        <h1>Complete today's set first, then work on weak areas</h1>
        <p class="lead">{{ homeSubtitle }} · Today's set {{ store.todayProgress.answered }}/{{ store.todayProgress.total }}</p>
      </div>
      <div class="header-actions">
        <!-- Anxious: Add loading state -->
        <button
          class="primary"
          data-testid="drive-tab-practice"
          :disabled="isLoading"
          type="button"
          @click="openPractice"
        >
          <span v-if="isLoading" class="btn-loading" />
          {{ isLoading ? 'Loading...' : 'Start Today\'s Practice' }}
        </button>
      </div>
    </header>

    <!-- Elder: Larger persistent progress ring -->
    <div class="progress-ring-wrap">
      <div class="progress-ring">
        <svg class="ring-svg" viewBox="0 0 44 44">
          <circle class="ring-bg" cx="22" cy="22" r="18" />
          <circle
            class="ring-fill"
            cx="22"
            cy="22"
            r="18"
            :stroke-dasharray="`${progressDash} 113`"
          />
        </svg>
        <span class="ring-label">{{ store.todayProgress.answered }}/{{ store.todayProgress.total }}</span>
      </div>
      <!-- Elder: Enhanced text for better context retention -->
      <div class="ring-text">
        <!-- Elder: Add "today" context prefix for clarity -->
        <strong>{{ store.todayProgress.answered >= store.todayProgress.total ? 'Today completed' : `Today's progress ${store.todayProgress.answered}/${store.todayProgress.total}` }}</strong>
        <p>{{ store.todayProgress.answered >= store.todayProgress.total ? 'Great job, try the mock exam' : `${store.todayProgress.total - store.todayProgress.answered} questions remaining` }}</p>
      </div>
    </div>

    <section class="overview-grid">
      <article class="overview-card">
        <small>Today's Progress</small>
        <strong>{{ store.todayProgress.answered }} / {{ store.todayProgress.total }}</strong>
        <p>{{ todayPlanDescriptor }}</p>
      </article>
      <article class="overview-card">
        <small>Overall Accuracy</small>
        <strong>{{ overallAccuracy }}<span class="unit">%</span></strong>
        <p>Streak {{ store.stats.streakDays }}<span class="unit">days</span></p>
      </article>
      <article class="overview-card">
        <small>Mistakes to Review</small>
        <strong>{{ mistakeCount }}</strong>
        <p>{{ topMistakeCategory ? `${topMistakeCategory} has most errors` : 'Continue practicing to build mistake book' }}</p>
      </article>
      <article class="overview-card">
        <small>Bookmarked</small>
        <strong>{{ store.favorites.length }}</strong>
        <p>Key questions for long-term review</p>
      </article>
    </section>

    <section class="home-main">
      <button class="route-card" data-testid="drive-tab-special" type="button" @click="navigateToTabWithEvent('special')">
        <span class="route-icon">📚</span>
        <strong>Special Breakthrough</strong>
        <span>Practice by weak areas</span>
      </button>
      <button class="route-card" data-testid="drive-tab-exam" type="button" @click="navigateToTabWithEvent('exam')">
        <span class="route-icon">📝</span>
        <strong>Mock Exam</strong>
        <span>45-min full test</span>
      </button>
      <button class="route-card" data-testid="drive-tab-mistakes" type="button" @click="navigateToTabWithEvent('mistakes')">
        <span class="route-icon">📌</span>
        <strong>Mistake Review</strong>
        <span>Review high-frequency errors</span>
      </button>
      <button class="route-card" data-testid="drive-tab-favorites" type="button" @click="navigateToTabWithEvent('favorites')">
        <span class="route-icon">⭐</span>
        <strong>Favorites</strong>
        <span>Key questions for review</span>
      </button>
      <button class="route-card" data-testid="drive-tab-profile" type="button" @click="navigateToTabWithEvent('profile')">
        <span class="route-icon">📊</span>
        <strong>Learning Profile</strong>
        <span>Stats, trends and settings</span>
      </button>
    </section>



    <section class="subject-grid">
      <h2>Subject Special Entrances</h2>
      <div class="subject-chips">
        <button
          v-for="cat in store.categories"
          :key="cat"
          class="subject-chip"
          type="button"
          @click="openSpecialForCategory(cat)"
        >
          {{ cat }}
        </button>
      </div>
    </section>

    <transition name="toast-fade">
      <aside v-if="toastText" class="toast">{{ toastText }}</aside>
    </transition>
  </section>
</template>

<script setup>
  import { computed, ref } from 'vue'
  import { useRouter } from 'vue-router'
  import { useDrivingQuizUi } from '@/apps/driving-quiz/composables/useDrivingQuizUi'

  const router = useRouter()
  const {
    store,
    toastText,
    homeSubtitle,
    todayPlanDescriptor,
    overallAccuracy,
    mistakeCount,
    topMistakeCategory,
    navigateToTab,
    navigateToTabWithEvent,
  } = useDrivingQuizUi()

  // Newbie: First-time guide strip
  const GUIDE_KEY = 'dq_guide_v3'
  const showGuideStrip = ref(!localStorage.getItem(GUIDE_KEY))

  const currentGuideStep = computed(() => {
    if (store.stats.examCount > 0) return 'Completed mock exam before'
    if (store.favorites.length > 0) return 'Bookmarked key questions'
    if (store.mistakeBook.length > 0) return 'Mistake book has records'
    if (store.todayProgress.answered >= store.todayProgress.total) return 'Today completed'
    if (store.todayProgress.answered > 0) return 'Continue practicing'
    if (store.todayProgress.answered === 0 && store.todayProgress.total > 0) return 'Start today\'s practice'
    return 'Driving Practice: Questions → Mistakes → Special → Mock Exam'
  })

  function dismissGuideStrip () {
    localStorage.setItem(GUIDE_KEY, '1')
    showGuideStrip.value = false
  }

  // Anxious: Loading states with debounce
  const isLoading = ref(false)

  // Anxious: Debounce helper
  function debounce (fn, delay = 300) {
    let timer = null
    return function (...args) {
      if (timer) return
      timer = setTimeout(() => {
        timer = null
      }, delay)
      fn.apply(this, args)
    }
  }

  // Elder: Progress ring math
  const progressDash = computed(() => {
    const total = store.todayProgress.total || 1
    const current = store.todayProgress.answered || 0
    return Math.round((current / total) * 113)
  })

  async function openPractice () {
    if (isLoading.value) return
    isLoading.value = true
    try {
      await new Promise(resolve => setTimeout(resolve, 150))
      // Emit the navigation + daily-practice events so the task reward fires via UI.
      store.navigateToPractice()
      store.startDailyPractice()
      store.currentTab = 'practice'
      router.push('/apps/driving-quiz/practice')
    } finally {
      setTimeout(() => {
        isLoading.value = false
      }, 300)
    }
  }

  function openSpecialForCategory (category) {
    store.setSpecialCategory(category)
    navigateToTabWithEvent('special')
  }
</script>

<style scoped>
.home-page {
  min-height: 100%;
  padding: 18px;
  background: linear-gradient(180deg, #fffdf8 0%, #f6f9fc 100%);
  color: #10243c;
}

/* Elder: Fixed persistent status bar - more prominent */
.fixed-status-bar {
  position: sticky;
  top: 0;
  z-index: 100;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 24px;
  padding: 14px 24px;
  background: linear-gradient(135deg, #156dd8 0%, #1a7fd8 100%);
  border-radius: 14px;
  margin-bottom: 16px;
  box-shadow: 0 6px 24px rgba(21, 109, 216, 0.3);
  /* Elder: Larger touch targets and font */
  min-height: 64px;
}

.status-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
}

.status-label {
  font-size: 0.92rem;
  color: rgba(255, 255, 255, 0.9);
}

.status-value {
  font-size: 1.2rem;
  font-weight: 700;
  color: #ffffff;
}

.status-value .unit {
  font-size: 0.88rem;
  font-weight: 400;
  margin-left: 2px;
}

.status-divider {
  width: 2px;
  height: 36px;
  background: rgba(255, 255, 255, 0.35);
}

/* Newbie: Guide strip - fixed top area (positioned below elder status bar) */
.guide-strip {
  position: sticky;
  top: 64px;
  z-index: 50;
  margin-bottom: 12px;
  border-radius: 12px;
  background: linear-gradient(135deg, #156dd8 0%, #1a7fd8 100%);
  box-shadow: 0 4px 14px rgba(21, 109, 216, 0.25);
}

.guide-strip-inner {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 16px;
}

.guide-strip-icon {
  font-size: 22px;
  flex-shrink: 0;
}

.guide-strip-content {
  flex: 1;
}

.guide-strip-content strong {
  display: block;
  font-size: 15px;
  color: #ffffff;
  font-weight: 700;
}

.guide-strip-content small {
  display: block;
  font-size: 12px;
  color: rgba(255, 255, 255, 0.85);
  margin-top: 2px;
}

.guide-strip-btn {
  border: 1px solid rgba(255, 255, 255, 0.4);
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.15);
  color: #ffffff;
  padding: 6px 14px;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  flex-shrink: 0;
}

.guide-strip-btn:hover {
  background: rgba(255, 255, 255, 0.25);
}

/* Newbie: Onboarding overlay (Legacy) */
.onboarding-overlay {
  position: fixed;
  inset: 0;
  z-index: 1000;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(0, 0, 0, 0.55);
  backdrop-filter: blur(4px);
}

.onboarding-modal {
  width: 90%;
  max-width: 520px;
  max-height: 90vh;
  overflow-y: auto;
  border-radius: 18px;
  background: #ffffff;
  padding: 24px;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.25);
}

.modal-header {
  text-align: center;
  margin-bottom: 18px;
}

.modal-icon {
  font-size: 2.8rem;
  display: block;
  margin-bottom: 8px;
}

.modal-header h2 {
  margin: 0;
  font-size: 1.4rem;
  color: #10243c;
}

.modal-header p {
  margin: 6px 0 0;
  color: #5c748f;
  font-size: 0.95rem;
}

/* Newbie: Feature cards */
.feature-cards {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 10px;
  margin-bottom: 16px;
}

.feature-card {
  border: 1px solid #d7e2f1;
  border-radius: 12px;
  background: #f8fbff;
  padding: 12px;
  text-align: center;
}

.feature-icon {
  font-size: 1.8rem;
  display: block;
  margin-bottom: 6px;
}

.feature-card strong {
  display: block;
  font-size: 1rem;
  color: #10243c;
  margin-bottom: 4px;
}

.feature-card p {
  margin: 0;
  font-size: 0.85rem;
  color: #5c748f;
}

/* Newbie: Example section */
.example-section {
  border: 1px solid #e0e8f5;
  border-radius: 12px;
  background: #f5f8ff;
  padding: 12px;
  margin-bottom: 12px;
}

.example-section h3 {
  margin: 0 0 10px;
  font-size: 1rem;
  color: #10243c;
}

.example-step {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 8px;
  font-size: 0.92rem;
  color: #3a5272;
}

.example-step:last-child {
  margin-bottom: 0;
}

.step-num {
  width: 22px;
  height: 22px;
  border-radius: 50%;
  background: #156dd8;
  color: #ffffff;
  font-size: 0.82rem;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.example-step strong {
  color: #156dd8;
}

/* Newbie: Tooltip preview */
.tooltip-preview {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-bottom: 16px;
}

.tooltip-row {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 0.9rem;
  color: #5c748f;
}

.tooltip-badge {
  display: inline-block;
  border-radius: 999px;
  background: #e8f0ff;
  color: #156dd8;
  font-size: 0.78rem;
  font-weight: 600;
  padding: 2px 10px;
  border: 1px solid #b8d4f8;
}

.onboarding-start-btn {
  width: 100%;
  border-radius: 12px;
  background: linear-gradient(135deg, #156dd8 0%, #1a7fd8 100%);
  color: #ffffff;
  font-size: 1.05rem;
  font-weight: 600;
  padding: 14px;
  cursor: pointer;
  border: none;
  box-shadow: 0 4px 14px rgba(21, 109, 216, 0.3);
  transition: all 0.2s ease;
}

.onboarding-start-btn:hover {
  transform: translateY(-1px);
  box-shadow: 0 6px 18px rgba(21, 109, 216, 0.4);
}

/* Newbie: Help float button */
.help-float-btn {
  position: fixed;
  right: 18px;
  bottom: 18px;
  z-index: 500;
  width: 44px;
  height: 44px;
  border-radius: 50%;
  background: linear-gradient(135deg, #156dd8 0%, #1a7fd8 100%);
  color: #ffffff;
  font-size: 1.4rem;
  font-weight: 700;
  border: none;
  cursor: pointer;
  box-shadow: 0 4px 14px rgba(21, 109, 216, 0.35);
  display: flex;
  align-items: center;
  justify-content: center;
}

/* Anxious: Button loading state */
.btn-loading {
  display: inline-block;
  width: 14px;
  height: 14px;
  border: 2px solid rgba(255, 255, 255, 0.4);
  border-top-color: #ffffff;
  border-radius: 50%;
  animation: spin 0.7s linear infinite;
  margin-right: 6px;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

/* Newbie: Onboarding banner (legacy) */
.onboarding-banner {
  display: flex;
  align-items: center;
  gap: 10px;
  border: 1.5px solid #b8d4f8;
  border-radius: 14px;
  background: linear-gradient(135deg, #e8f2ff 0%, #f0f7ff 100%);
  padding: 10px 14px;
  margin-bottom: 12px;
}

.onboarding-icon {
  font-size: 1.6rem;
  line-height: 1;
  flex-shrink: 0;
}

.onboarding-content {
  flex: 1;
}

.onboarding-content strong {
  display: block;
  font-size: 1rem;
  color: #0f3060;
}

.onboarding-content p {
  margin: 2px 0 0;
  font-size: 0.88rem;
  color: #3a6090;
}

.onboarding-close {
  flex-shrink: 0;
  border: 1px solid #7db3f0;
  border-radius: 999px;
  background: #156dd8;
  color: #ffffff;
  font-size: 0.88rem;
  padding: 6px 14px;
  cursor: pointer;
}

/* Elder: Persistent progress ring */
.progress-ring-wrap {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-top: 8px;
  padding: 10px 12px;
  border: 1px solid #d7e2f1;
  border-radius: 12px;
  background: #ffffff;
}

.progress-ring {
  position: relative;
  width: 44px;
  height: 44px;
  flex-shrink: 0;
}

.ring-svg {
  width: 44px;
  height: 44px;
  transform: rotate(-90deg);
}

.ring-bg {
  fill: none;
  stroke: #e8eef6;
  stroke-width: 4;
}

.ring-fill {
  fill: none;
  stroke: #156dd8;
  stroke-width: 4;
  stroke-linecap: round;
  transition: stroke-dasharray 0.4s ease;
}

.ring-label {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 0.72rem;
  font-weight: 700;
  color: #156dd8;
}

.ring-text strong {
  display: block;
  font-size: 1rem;
  color: #10243c;
}

.ring-text p {
  margin: 3px 0 0;
  font-size: 0.88rem;
  color: #5c748f;
}

.home-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 12px;
}

.kicker {
  margin: 0;
  color: #5c748f;
  font-size: 0.82rem;
}

.home-header h1 {
  margin: 4px 0 8px;
}

.lead {
  margin: 0;
  color: #5c748f;
}

.lead .unit {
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

.overview-grid {
  margin-top: 12px;
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
}

.overview-card {
  border: 1px solid #d7e2f1;
  border-radius: 12px;
  background: #ffffff;
  padding: 12px;
  transition: all 0.2s ease;
}

.overview-card:hover {
  border-color: #b8cce4;
  box-shadow: 0 4px 12px rgba(20, 111, 217, 0.08);
}

/* Elder: Larger text for better readability */
.overview-card small {
  color: #5c748f;
  font-size: 0.98rem;
}

.overview-card strong {
  display: block;
  margin-top: 6px;
  font-size: 1.35rem;
  color: #10243c;
}

/* Elder: Add unit labels */
.overview-card strong .unit {
  font-size: 0.92rem;
  font-weight: 400;
  color: #5c748f;
}

.overview-card p {
  margin: 6px 0 0;
  color: #5c748f;
  font-size: 1rem;
}

.home-main {
  margin-top: 12px;
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 12px;
}



.subject-grid {
  margin-top: 16px;
}

.subject-grid h2 {
  margin: 0 0 10px;
  font-size: 1rem;
  color: #5c748f;
}

.subject-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.subject-chip {
  border: 1px solid #d7e2f1;
  border-radius: 999px;
  background: #ffffff;
  padding: 10px 18px;
  font-size: 1rem;
  cursor: pointer;
  transition: all 0.2s ease;
  /* Elder: Larger touch target */
  min-height: 44px;
}

.subject-chip:hover {
  background: #ecf5ff;
  border-color: #146fd9;
  color: #146fd9;
}

.route-card {
  border: 1px solid #d7e2f1;
  border-radius: 12px;
  background: #ffffff;
  text-align: left;
  padding: 16px;
  cursor: pointer;
  transition: all 0.2s ease;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 8px;
  /* Elder: Larger min-height for easier tapping */
  min-height: 80px;
}

.route-card:hover {
  border-color: #146fd9;
  background: #f0f7ff;
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(20, 111, 217, 0.15);
}

.route-icon {
  font-size: 1.6rem;
  line-height: 1;
}

.route-card strong {
  display: block;
  font-size: 1.1rem;
  color: #10243c;
}

.route-card span {
  display: block;
  margin-top: 4px;
  color: #5c748f;
  font-size: 1rem;
}

/* Elder: Larger buttons for easier clicking */
button {
  border: 1px solid #d7e2f1;
  border-radius: 10px;
  background: #ffffff;
  padding: 10px 16px;
  cursor: pointer;
  /* Elder: Larger min-height for touch targets */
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

@media (max-width: 1180px) {
  .overview-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .home-main {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 760px) {
  .home-page {
    padding: 14px;
  }

  .home-header {
    flex-direction: column;
    align-items: stretch;
  }

  .overview-grid,
  .home-main {
    grid-template-columns: 1fr;
  }
}
</style>
