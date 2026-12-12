<template>
  <section class="habit-home" data-testid="habit-home-page">
    <div class="top-glow" />

    <!-- Header with brand -->
    <header class="home-header">
      <div class="brand">
        <div class="brand-icon">
          <svg fill="none" height="22" viewBox="0 0 24 24" width="22">
            <!-- Outer glow -->
            <ellipse
              cx="12"
              cy="10"
              fill="rgba(251,191,36,0.15)"
              rx="8"
              ry="7"
            />
            <!-- Main leaf body -->
            <path
              d="M12 22C12 22 4 18 4 11C4 7 7 4 9 4C10.5 4 11.5 5 12 5.5C12.5 5 13.5 4 15 4C17 4 20 7 20 11C20 18 12 22 12 22Z"
              fill="#fcd34d"
              stroke="#f59e0b"
              stroke-linejoin="round"
              stroke-width="1.5"
            />
            <!-- Leaf vein -->
            <path d="M12 22V14" stroke="#d97706" stroke-linecap="round" stroke-width="1.5" />
            <path d="M9 16C9 16 10 15 12 15C14 15 15 16 15 16" stroke="#d97706" stroke-linecap="round" stroke-width="1.5" />
            <!-- Sparkle -->
            <circle
              cx="17"
              cy="7"
              fill="#fff"
              opacity="0.9"
              r="1.2"
            />
            <circle
              cx="15.5"
              cy="9"
              fill="#fff"
              opacity="0.7"
              r="0.6"
            />
          </svg>
          <div class="brand-icon-glow" />
        </div>
        <div>
          <p class="kicker">Habit Tracker</p>
          <h1>Today's Todo</h1>
        </div>
      </div>
      <div class="level-badge">
        <span class="level-icon">⭐</span>
        <span>Lv.{{ store.level }}</span>
      </div>
    </header>

    <!-- Compact Stats Strip -->
    <section class="stats-strip">
      <div class="strip-item strip-done">
        <svg fill="none" height="16" viewBox="0 0 24 24" width="16"><path
          d="M5 13l4 4L19 7"
          stroke="#22c55e"
          stroke-linecap="round"
          stroke-linejoin="round"
          stroke-width="2.5"
        /></svg>
        <strong>{{ store.doneToday }}</strong>
        <span>Completed</span>
      </div>
      <div class="strip-divider" />
      <div class="strip-item strip-pending">
        <svg fill="none" height="16" viewBox="0 0 24 24" width="16"><circle
          cx="12"
          cy="12"
          r="9"
          stroke="#f97316"
          stroke-width="2"
        /></svg>
        <strong>{{ pendingCount }}</strong>
        <span>Pending</span>
      </div>
      <div class="strip-divider" />
      <div class="strip-item strip-streak" :class="{ 'highlight-fire': maxStreak >= 7 }">
        <svg fill="none" height="16" viewBox="0 0 24 24" width="16"><path d="M12 2C12 2 7 7 7 12C7 15.5 9 18 11 19C10 17 10.5 15 12 13C13.5 15 14 17 13 19C15 18 17 15.5 17 12C17 7 12 2 12 2Z" fill="#f97316" stroke="#ea580c" stroke-width="1.5" /></svg>
        <strong>{{ maxStreak }}</strong>
        <span>Day Streak</span>
      </div>
      <div class="strip-progress">
        <div class="strip-progress-bar">
          <div class="strip-progress-fill" :style="{ width: completionPercent + '%' }" />
        </div>
        <span class="strip-progress-label">{{ completionPercent }}%</span>
      </div>
    </section>

    <!-- Today's Habits - Main Focus -->
    <section class="today-section">
      <div class="section-header">
        <h2 class="section-title">
          <svg fill="none" height="18" viewBox="0 0 24 24" width="18"><path d="M12 22C12 22 4 18 4 11C4 7 7 4 9 4C10.5 4 11.5 5 12 5.5C12.5 5 13.5 4 15 4C17 4 20 7 20 11C20 18 12 22 12 22Z" fill="#22c55e" stroke="#16a34a" stroke-width="1.5" /></svg>
          Today's Habits
        </h2>
        <button class="add-habit-btn" type="button" @click="router.push('/apps/habit/board')">
          <svg fill="none" height="14" viewBox="0 0 24 24" width="14"><path d="M12 5v14M5 12h14" stroke="currentColor" stroke-linecap="round" stroke-width="2.5" /></svg>
          Add
        </button>
      </div>
      <button
        class="habit-entry-btn"
        type="button"
        @click="router.push('/apps/habit/board')"
      >
        <svg fill="none" height="20" viewBox="0 0 24 24" width="20"><path
          d="M9 18l6-6-6-6"
          stroke="currentColor"
          stroke-linecap="round"
          stroke-linejoin="round"
          stroke-width="2"
        /></svg>
        <span>View Today's Habits</span>
      </button>
    </section>

    <!-- Route Cards -->
    <section class="route-grid">
      <button class="route-card" data-testid="habit-open-board" type="button" @click="router.push('/apps/habit/board')">
        <div class="route-icon board-icon">✓</div>
        <div class="route-text">
          <strong>Today's Checklist</strong>
          <span>Complete today's check-in tasks</span>
        </div>
        <svg
          class="route-arrow"
          fill="none"
          height="16"
          viewBox="0 0 24 24"
          width="16"
        ><path
          d="M9 18l6-6-6-6"
          stroke="currentColor"
          stroke-linecap="round"
          stroke-linejoin="round"
          stroke-width="2"
        /></svg>
      </button>
      <button class="route-card" data-testid="habit-open-rituals" type="button" @click="router.push('/apps/habit/rituals')">
        <div class="route-icon ritual-icon">⏰</div>
        <div class="route-text">
          <strong>Make-up Check-in</strong>
          <span>Record missed items, keep streak uninterrupted</span>
        </div>
        <svg
          class="route-arrow"
          fill="none"
          height="16"
          viewBox="0 0 24 24"
          width="16"
        ><path
          d="M9 18l6-6-6-6"
          stroke="currentColor"
          stroke-linecap="round"
          stroke-linejoin="round"
          stroke-width="2"
        /></svg>
      </button>
      <button class="route-card" data-testid="habit-open-history" type="button" @click="router.push('/apps/habit/challenge')">
        <div class="route-icon history-icon">📊</div>
        <div class="route-text">
          <strong>Streak Records</strong>
          <span>View your persistence track and growth data</span>
        </div>
        <svg
          class="route-arrow"
          fill="none"
          height="16"
          viewBox="0 0 24 24"
          width="16"
        ><path
          d="M9 18l6-6-6-6"
          stroke="currentColor"
          stroke-linecap="round"
          stroke-linejoin="round"
          stroke-width="2"
        /></svg>
      </button>
    </section>

    <!-- Empty State -->
    <section v-if="store.habits.length === 0" class="empty-state">
      <div class="empty-illustration">
        <svg fill="none" height="56" viewBox="0 0 24 24" width="56">
          <ellipse
            cx="12"
            cy="20"
            fill="rgba(34,197,94,0.15)"
            rx="9"
            ry="3"
          />
          <path
            d="M12 22C12 22 4 18 4 11C4 7 7 4 9 4C10.5 4 11.5 5 12 5.5C12.5 5 13.5 4 15 4C17 4 20 7 20 11C20 18 12 22 12 22Z"
            fill="#bbf7d0"
            stroke="#22c55e"
            stroke-linejoin="round"
            stroke-width="1.5"
          />
          <path d="M12 22V14" stroke="#16a34a" stroke-linecap="round" stroke-width="1.5" />
          <path d="M9 16C9 16 10 15 12 15C14 15 15 16 15 16" stroke="#16a34a" stroke-linecap="round" stroke-width="1.5" />
          <circle
            cx="17"
            cy="7"
            fill="#fff"
            opacity="0.9"
            r="1.5"
          />
          <circle
            cx="15"
            cy="10"
            fill="#fff"
            opacity="0.7"
            r="0.8"
          />
          <path
            d="M7 8L8 9M17 8L16 9"
            opacity="0.5"
            stroke="#22c55e"
            stroke-linecap="round"
            stroke-width="1"
          />
        </svg>
        <div class="empty-sparkles">
          <span class="sparkle sparkle-1">✨</span>
          <span class="sparkle sparkle-2">🌟</span>
          <span class="sparkle sparkle-3">💫</span>
        </div>
      </div>
      <h3 class="empty-title">Start Your First Habit</h3>
      <p class="empty-desc">A little progress every day, you'll thank yourself in a year.<br>Click "Today's Checklist" to create your first habit!</p>
      <button class="empty-cta" type="button" @click="router.push('/apps/habit/board')">
        <span>Create a Habit</span>
        <span class="cta-arrow">→</span>
      </button>
    </section>

    <!-- Newbie Guide Strip (Non-blocking) -->
    <div v-if="showGuide" class="habit-guide-strip">
      <div class="guide-strip-inner">
        <span class="guide-strip-icon">&#127942;</span>
        <div class="guide-strip-content">
          <strong>Habit Tracker: Create habit → Daily check-in → View progress → Persist for 21 days</strong>
          <small>Current step: {{ currentGuideStep }} | 100% completion = all checked in | Red = urgent review items</small>
        </div>
        <button class="guide-strip-btn" type="button" @click="dismissGuide">Collapse</button>
      </div>
    </div>

    <!-- Context Status Banner -->
    <transition name="banner-fade">
      <div v-if="showContextBanner" class="context-banner">
        <div class="context-banner-icon">💡</div>
        <div class="context-banner-content">
          <strong>{{ contextBannerTitle }}</strong>
          <span>{{ contextBannerText }}</span>
        </div>
        <button class="context-banner-close" type="button" @click="showContextBanner = false">×</button>
      </div>
    </transition>
  </section>
</template>

<script setup>
  import { computed, onMounted, ref } from 'vue'
  import { useHabitStore } from '@/apps/habit/stores/habit'

  const router = useRouter()
  const store = useHabitStore()
  const showGuide = ref(false)
  const showContextBanner = ref(false)
  const contextBannerTitle = ref('')
  const contextBannerText = ref('')

  const currentGuideStep = computed(() => {
    if (store.habits.length === 0) return 'Create Habit'
    return 'Daily Check-in'
  })

  onMounted(async () => {
    store.ensureNewDay()
    if (store.habits.length === 0) await store.loadHabits()
    // Newbie guide: show when first visiting and no habits
    if (store.habits.length === 0) {
      showGuide.value = true
    }
    // Show context status tips
    updateContextBanner()
  })

  function updateContextBanner () {
    if (store.habits.length === 0) {
      contextBannerTitle.value = 'Start a New Journey'
      contextBannerText.value = 'Click "Today\'s Checklist" below to create your first habit'
      showContextBanner.value = true
    } else if (pendingCount.value > 0) {
      contextBannerTitle.value = `${pendingCount.value} habits still pending`
      contextBannerText.value = isAllDone.value ? 'Amazing! All today\'s goals completed!' : 'Keep going, complete today\'s check-in'
      showContextBanner.value = true
    } else if (isAllDone.value) {
      contextBannerTitle.value = 'Today\'s Goals Completed'
      contextBannerText.value = 'Amazing! Keep it up tomorrow'
      showContextBanner.value = true
    }
  }

  function dismissGuide () {
    showGuide.value = false
    // Show context tips after guide ends
    setTimeout(() => updateContextBanner(), 500)
  }

  const pendingCount = computed(() =>
    store.habits.filter(item => !item.doneToday).length,
  )

  const totalStreak = computed(() =>
    store.habits.reduce((sum, habit) => sum + Number(habit.streak || 0), 0),
  )

  const maxStreak = computed(() =>
    store.habits.reduce((max, habit) => Math.max(max, Number(habit.streak || 0)), 0),
  )

  const isAllDone = computed(() =>
    store.habits.length > 0 && pendingCount.value === 0,
  )

  const completionPercent = computed(() => {
    if (store.habits.length === 0) return 0
    return Math.round((store.doneToday / store.habits.length) * 100)
  })
</script>

<style scoped>
.habit-home {
  min-height: 100vh;
  padding: 20px;
  background: linear-gradient(168deg, #f0fdf4 0%, #dcfce7 30%, #bbf7d0 70%, #86efac 100%);
  color: #1c1917;
  position: relative;
}

.top-glow {
  position: absolute;
  top: -60px;
  left: 50%;
  transform: translateX(-50%);
  width: 340px;
  height: 140px;
  background: radial-gradient(ellipse, rgba(34, 197, 94, 0.4) 0%, rgba(34, 197, 94, 0.15) 40%, transparent 70%);
  pointer-events: none;
  animation: glow-pulse 4s ease-in-out infinite;
}

@keyframes glow-pulse {
  0%, 100% { opacity: 0.7; }
  50% { opacity: 1; }
}

/* Header */
.home-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 18px;
  position: relative;
  z-index: 2;
}

.brand {
  display: flex;
  align-items: center;
  gap: 12px;
}

.brand-icon {
  width: 52px;
  height: 52px;
  border-radius: 16px;
  background: linear-gradient(145deg, #f0fdf4, #dcfce7, #bbf7d0);
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 6px 20px rgba(34, 197, 94, 0.3), inset 0 1px 0 rgba(255,255,255,0.8), inset 0 -1px 0 rgba(34, 197, 94, 0.15);
  animation: brand-float 3s ease-in-out infinite;
  position: relative;
  overflow: visible;
  border: 1.5px solid rgba(34, 197, 94, 0.25);
}

@keyframes brand-float {
  0%, 100% { transform: translateY(0) rotate(0deg); }
  25% { transform: translateY(-2px) rotate(-1deg); }
  75% { transform: translateY(-4px) rotate(1deg); }
}

.brand-icon-glow {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: 60px;
  height: 60px;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(34, 197, 94, 0.35) 0%, transparent 70%);
  animation: glow-breathe 2.5s ease-in-out infinite;
  pointer-events: none;
  z-index: -1;
}

@keyframes glow-breathe {
  0%, 100% { opacity: 0.5; transform: translate(-50%, -50%) scale(0.9); }
  50% { opacity: 0.8; transform: translate(-50%, -50%) scale(1.1); }
}

.kicker {
  margin: 0;
  color: #16a34a;
  text-transform: uppercase;
  letter-spacing: 0.14em;
  font-size: 0.72rem;
  font-weight: 700;
}

.home-header h1 {
  margin: 3px 0 0;
  font-size: 1.7rem;
  font-weight: 800;
  color: #1c1917;
  letter-spacing: -0.02em;
  text-shadow: 0 1px 0 rgba(255,255,255,0.6);
}

.level-badge {
  display: flex;
  align-items: center;
  gap: 5px;
  padding: 7px 16px;
  border-radius: 20px;
  background: linear-gradient(135deg, #f0fdf4, #dcfce7, #bbf7d0);
  border: 1.5px solid rgba(34, 197, 94, 0.4);
  box-shadow: 0 4px 12px rgba(34, 197, 94, 0.2), inset 0 1px 0 rgba(255,255,255,0.7), inset 0 -1px 0 rgba(34, 197, 94, 0.1);
  font-size: 0.85rem;
  font-weight: 800;
  color: #16a34a;
  transition: all 0.25s cubic-bezier(0.34, 1.56, 0.64, 1);
  cursor: default;
}

.level-badge:hover {
  transform: scale(1.06);
  box-shadow: 0 6px 18px rgba(34, 197, 94, 0.3), inset 0 1px 0 rgba(255,255,255,0.7);
  border-color: rgba(34, 197, 94, 0.6);
}

.level-icon {
  font-size: 0.85rem;
  animation: star-twinkle 2s ease-in-out infinite;
}

@keyframes star-twinkle {
  0%, 100% { transform: scale(1) rotate(0deg); }
  50% { transform: scale(1.15) rotate(10deg); }
}

/* Compact Stats Strip */
.stats-strip {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 16px;
  background: linear-gradient(135deg, #ffffff, #f0fdf4);
  border: 1.5px solid rgba(34, 197, 94, 0.25);
  border-radius: 16px;
  margin-bottom: 16px;
  box-shadow: 0 2px 12px rgba(34, 197, 94, 0.1);
}

.strip-item {
  display: flex;
  align-items: center;
  gap: 6px;
}

.strip-item strong {
  font-size: 1.1rem;
  font-weight: 800;
  color: #1c1917;
}

.strip-item span {
  font-size: 0.75rem;
  color: #64748b;
  font-weight: 500;
}

.strip-divider {
  width: 1px;
  height: 24px;
  background: rgba(34, 197, 94, 0.2);
}

.strip-progress {
  flex: 1;
  display: flex;
  align-items: center;
  gap: 8px;
  margin-left: auto;
}

.strip-progress-bar {
  flex: 1;
  height: 8px;
  background: rgba(34, 197, 94, 0.15);
  border-radius: 999px;
  overflow: hidden;
}

.strip-progress-fill {
  height: 100%;
  background: linear-gradient(90deg, #22c55e, #16a34a);
  border-radius: 999px;
  transition: width 0.6s ease;
}

.strip-progress-label {
  font-size: 0.8rem;
  font-weight: 700;
  color: #16a34a;
}

/* Today's Habits Section */
.today-section {
  background: white;
  border: 1.5px solid rgba(34, 197, 94, 0.25);
  border-radius: 20px;
  padding: 16px;
  margin-bottom: 16px;
  box-shadow: 0 4px 16px rgba(34, 197, 94, 0.08);
}

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}

.section-title {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 0;
  font-size: 1rem;
  font-weight: 700;
  color: #16a34a;
}

.add-habit-btn {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 6px 12px;
  background: linear-gradient(135deg, #22c55e, #16a34a);
  color: white;
  border: none;
  border-radius: 8px;
  font-size: 0.8rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s ease;
  min-height: 36px;
}

.add-habit-btn:hover {
  transform: translateY(-1px);
  box-shadow: 0 4px 12px rgba(34, 197, 94, 0.3);
}

.habit-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.habit-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 14px;
  background: linear-gradient(135deg, #f0fdf4, #dcfce7);
  border: 1px solid rgba(34, 197, 94, 0.2);
  border-radius: 12px;
  cursor: pointer;
  transition: all 0.2s ease;
  text-align: left;
  min-height: 44px;
}

.habit-item:hover {
  background: linear-gradient(135deg, #dcfce7, #bbf7d0);
  border-color: rgba(34, 197, 94, 0.4);
  transform: translateX(4px);
  box-shadow: 0 4px 12px rgba(34, 197, 94, 0.15);
}

.habit-item-check {
  width: 22px;
  height: 22px;
  border-radius: 50%;
  border: 2px solid rgba(34, 197, 94, 0.3);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  transition: all 0.2s ease;
}

.habit-item-check.done {
  background: linear-gradient(135deg, #22c55e, #16a34a);
  border-color: #16a34a;
}

.habit-item-name {
  flex: 1;
  font-size: 0.9rem;
  font-weight: 600;
  color: #1c1917;
}

.habit-item-streak {
  font-size: 0.75rem;
  color: #f97316;
  font-weight: 600;
}

.habit-item-arrow {
  color: #22c55e;
  flex-shrink: 0;
  transition: transform 0.2s ease;
}

.habit-item:hover .habit-item-arrow {
  transform: translateX(3px);
}

.habit-entry-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  width: 100%;
  padding: 14px 20px;
  background: linear-gradient(135deg, #f0fdf4, #dcfce7);
  border: 1.5px solid rgba(34, 197, 94, 0.3);
  border-radius: 14px;
  color: #16a34a;
  font-size: 0.95rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.25s ease;
  min-height: 48px;
}

.habit-entry-btn:hover {
  background: linear-gradient(135deg, #dcfce7, #bbf7d0);
  border-color: rgba(34, 197, 94, 0.5);
  transform: translateY(-2px);
  box-shadow: 0 6px 20px rgba(34, 197, 94, 0.2);
}

.habit-entry-btn:active {
  transform: translateY(0);
}

/* Route Cards */
.route-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
  position: relative;
  z-index: 2;
}

.route-card {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 16px;
  border-radius: 18px;
  background: rgba(255, 255, 255, 0.95);
  border: 1.5px solid rgba(34, 197, 94, 0.25);
  box-shadow: 0 4px 16px rgba(34, 197, 94, 0.1), inset 0 1px 0 rgba(255,255,255,0.9);
  cursor: pointer;
  text-align: left;
  transition: all 0.25s cubic-bezier(0.34, 1.56, 0.64, 1);
  backdrop-filter: blur(8px);
  min-height: 60px;
  min-width: 44px;
  position: relative;
  overflow: hidden;
}

.route-card::after {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 3px;
  background: linear-gradient(90deg, #22c55e, #16a34a);
  opacity: 0;
  transition: opacity 0.25s ease;
}

.route-card:hover {
  transform: translateY(-3px) scale(1.02);
  box-shadow: 0 8px 24px rgba(34, 197, 94, 0.2), inset 0 1px 0 rgba(255,255,255,0.95);
  border-color: rgba(34, 197, 94, 0.5);
  background: rgba(240, 253, 244, 0.98);
}

.route-card:hover::after {
  opacity: 1;
}

.route-card:active {
  transform: translateY(-1px) scale(0.99);
  box-shadow: 0 4px 12px rgba(34, 197, 94, 0.15);
}

.route-card:focus-visible {
  outline: 2px solid #22c55e;
  outline-offset: 2px;
}

.route-icon {
  width: 42px;
  height: 42px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.1rem;
  flex-shrink: 0;
}

.board-icon {
  background: linear-gradient(135deg, #dcfce7, #bbf7d0);
  color: #16a34a;
}

.board-icon:hover {
  background: linear-gradient(135deg, #86efac, #4ade80);
}

.ritual-icon {
  background: linear-gradient(135deg, #fef3c7, #fde68a);
  color: #92400e;
}

.ritual-icon:hover {
  background: linear-gradient(135deg, #fed7aa, #fb923c);
}

.history-icon {
  background: linear-gradient(135deg, #e0f2fe, #bae6fd);
  color: #0369a1;
}

.history-icon:hover {
  background: linear-gradient(135deg, #7dd3fc, #38bdf8);
}

.route-text {
  flex: 1;
  min-width: 0;
}

.route-text strong {
  display: block;
  font-size: 0.95rem;
  font-weight: 700;
  color: #1c1917;
}

.route-text span {
  display: block;
  margin-top: 3px;
  font-size: 0.75rem;
  color: #78716c;
}

.route-arrow {
  color: #22c55e;
  flex-shrink: 0;
  transition: transform 0.2s ease;
}

.route-card:hover .route-arrow {
  transform: translateX(4px);
}

/* Empty State */
.empty-state {
  margin-top: 20px;
  text-align: center;
  padding: 40px 24px;
  background: linear-gradient(148deg, rgba(255,255,255,0.98) 0%, rgba(240,253,244,0.9) 100%);
  border-radius: 24px;
  border: 1.5px dashed rgba(34, 197, 94, 0.4);
  position: relative;
  z-index: 2;
  animation: empty-fade-in 0.6s ease-out;
  box-shadow: 0 4px 20px rgba(34, 197, 94, 0.08);
}

@keyframes empty-fade-in {
  from { opacity: 0; transform: translateY(12px); }
  to { opacity: 1; transform: translateY(0); }
}

.empty-illustration {
  position: relative;
  width: 80px;
  height: 80px;
  margin: 0 auto 20px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.empty-illustration svg {
  animation: empty-float 3s ease-in-out infinite;
}

@keyframes empty-float {
  0%, 100% { transform: translateY(0) rotate(-2deg); }
  50% { transform: translateY(-6px) rotate(2deg); }
}

.empty-sparkles {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  pointer-events: none;
}

.sparkle {
  position: absolute;
  font-size: 0.9rem;
  opacity: 0.7;
  animation: sparkle-blink 2s ease-in-out infinite;
}

.sparkle-1 { top: 5px; right: 5px; animation-delay: 0s; }
.sparkle-2 { top: 15px; left: 0; animation-delay: 0.5s; }
.sparkle-3 { bottom: 10px; right: 10px; animation-delay: 1s; }

@keyframes sparkle-blink {
  0%, 100% { opacity: 0.4; transform: scale(0.8); }
  50% { opacity: 1; transform: scale(1.1); }
}

.empty-title {
  margin: 0 0 10px;
  font-size: 1.2rem;
  font-weight: 700;
  color: #16a34a;
}

.empty-desc {
  margin: 0 0 20px;
  font-size: 0.9rem;
  color: #475569;
  line-height: 1.6;
}

.empty-cta {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 12px 28px;
  background: linear-gradient(135deg, #22c55e 0%, #16a34a 40%, #15803d 100%);
  color: white;
  border: none;
  border-radius: 14px;
  font-size: 0.95rem;
  font-weight: 700;
  cursor: pointer;
  box-shadow: 0 4px 16px rgba(34, 197, 94, 0.4), inset 0 1px 0 rgba(255,255,255,0.25);
  transition: all 0.25s cubic-bezier(0.34, 1.56, 0.64, 1);
  min-height: 44px;
  position: relative;
  overflow: hidden;
}

.empty-cta::before {
  content: '';
  position: absolute;
  top: 0;
  left: -100%;
  width: 60%;
  height: 100%;
  background: linear-gradient(90deg, transparent, rgba(255,255,255,0.25), transparent);
  transition: left 0.5s ease;
}

.empty-cta:hover {
  transform: translateY(-2px) scale(1.02);
  box-shadow: 0 8px 24px rgba(34, 197, 94, 0.5), inset 0 1px 0 rgba(255,255,255,0.3);
}

.empty-cta:hover::before {
  left: 150%;
}

.empty-cta:active {
  transform: translateY(0) scale(0.99);
  box-shadow: 0 4px 12px rgba(34, 197, 94, 0.35);
}

.empty-cta:focus-visible {
  outline: 2px solid #22c55e;
  outline-offset: 3px;
}

.cta-arrow {
  transition: transform 0.2s ease;
}

.empty-cta:hover .cta-arrow {
  transform: translateX(4px);
}

@media (max-width: 720px) {
  .hero-card {
    flex-direction: column;
    text-align: center;
  }

  .hero-stats {
    width: 100%;
    flex-direction: row;
    flex-wrap: wrap;
  }

  .hero-stat {
    flex: 1;
    min-width: 100px;
  }

  .motivation-hint {
    max-width: 100%;
  }

  .route-grid {
    grid-template-columns: 1fr;
  }

  .habit-home {
    padding: 14px;
  }
}

/* Newbie Guide Styles (Non-blocking) */
.habit-guide-strip {
  position: sticky;
  top: 0;
  z-index: 50;
  margin-bottom: 12px;
  border-radius: 12px;
  background: linear-gradient(135deg, rgba(34, 197, 94, 0.12) 0%, rgba(34, 197, 94, 0.06) 100%);
  border: 1px solid rgba(34, 197, 94, 0.25);
  box-shadow: 0 4px 14px rgba(34, 197, 94, 0.08);
}

.guide-strip-inner {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 14px 18px;
}

.guide-strip-icon {
  font-size: 24px;
  flex-shrink: 0;
}

.guide-strip-content {
  flex: 1;
}

.guide-strip-content strong {
  display: block;
  font-size: 18px;
  color: rgba(34, 197, 94, 0.9);
  font-weight: 700;
}

.guide-strip-content small {
  display: block;
  font-size: 14px;
  color: rgba(71, 85, 105, 0.75);
  margin-top: 2px;
}

.guide-strip-btn {
  border: 1px solid rgba(34, 197, 94, 0.25);
  border-radius: 10px;
  background: rgba(34, 197, 94, 0.08);
  color: rgba(34, 197, 94, 0.9);
  padding: 8px 16px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  min-height: 44px;
  flex-shrink: 0;
  transition: all 0.2s ease;
}

.guide-strip-btn:hover {
  background: rgba(34, 197, 94, 0.12);
}

/* Context Banner */
.context-banner {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px 18px;
  background: linear-gradient(135deg, rgba(240, 253, 244, 0.98) 0%, rgba(220, 252, 231, 0.95) 100%);
  border: 1.5px solid rgba(34, 197, 94, 0.3);
  border-radius: 16px;
  margin-bottom: 16px;
  box-shadow: 0 4px 16px rgba(34, 197, 94, 0.1);
  animation: banner-slide-in 0.4s cubic-bezier(0.34, 1.56, 0.64, 1);
}

@keyframes banner-slide-in {
  from { opacity: 0; transform: translateY(-10px); }
  to { opacity: 1; transform: translateY(0); }
}

.context-banner-icon {
  font-size: 1.3rem;
  flex-shrink: 0;
}

.context-banner-content {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.context-banner-content strong {
  font-size: 0.95rem;
  color: #16a34a;
  font-weight: 700;
}

.context-banner-content span {
  font-size: 0.82rem;
  color: #475569;
}

.context-banner-close {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  border: none;
  background: rgba(34, 197, 94, 0.15);
  color: #16a34a;
  font-size: 18px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s ease;
  flex-shrink: 0;
  padding: 0;
  line-height: 1;
}

.context-banner-close:hover {
  background: rgba(34, 197, 94, 0.3);
  transform: scale(1.1);
}

.banner-fade-enter-active,
.banner-fade-leave-active {
  transition: opacity 0.3s ease, transform 0.3s ease;
}

.banner-fade-enter-from,
.banner-fade-leave-to {
  opacity: 0;
  transform: translateY(-10px);
}
</style>
