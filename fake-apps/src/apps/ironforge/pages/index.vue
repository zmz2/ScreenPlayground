<template>
  <section class="projects-page">
    <!-- Newbie guide strip - fixed top area -->
    <div v-if="showGuide" class="guide-strip">
      <div class="guide-strip-inner">
        <span class="guide-strip-icon">🔔</span>
        <div class="guide-strip-content">
          <strong>Ironforge Training in 3 Steps: Select Project → Set Weight → Log Completed Sets</strong>
          <small>Current step: {{ currentGuideStep }} | Terms: Set=one repetition, Reps=repetitions, kg=kilograms</small>
        </div>
        <button class="guide-strip-btn" type="button" @click="dismissGuide">Collapse</button>
      </div>
    </div>

    <!-- Feature intro cards (Newbie) -->
    <section class="feature-cards">
      <article class="feature-card">
        <div class="feature-icon">
          <svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
            <path d="M12 2v20M2 12h20" />
          </svg>
        </div>
        <div class="feature-text">
          <strong>Log Workouts</strong>
          <p>Record weight and reps for each set, track personal bests</p>
        </div>
      </article>
      <article class="feature-card">
        <div class="feature-icon">
          <svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
            <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
          </svg>
        </div>
        <div class="feature-text">
          <strong>Track Progress</strong>
          <p>View daily completion rate, total volume, and historical trends</p>
        </div>
      </article>
      <article class="feature-card">
        <div class="feature-icon">
          <svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
            <path d="M8 2l2 4 4 1-3 3 1 4-4-2-4 2 1-4-3-3 4-1z" />
          </svg>
        </div>
        <div class="feature-text">
          <strong>Challenge PRs</strong>
          <p>Break personal records and earn achievement rewards</p>
        </div>
      </article>
    </section>

    <!-- Elder fixed training status bar - always visible, large font high contrast -->
    <div class="elder-training-status-bar" :class="{ active: hasActiveSession, pulse: hasActiveSession && !isWorkoutComplete }">
      <div class="status-bar-inner">
        <div class="status-main">
          <span class="status-label">Current Workout</span>
          <span class="status-workout-name">{{ activeWorkoutName }}</span>
        </div>
        <div class="status-progress">
          <span class="status-sets">{{ sessionCompletedSets }}/{{ sessionSetGoal }} <span class="unit-label">sets</span></span>
          <span class="status-badge" :class="isWorkoutComplete ? 'complete' : 'in-progress'">
            {{ isWorkoutComplete ? 'Completed' : 'In Progress' }}
          </span>
        </div>
      </div>
      <div class="status-progress-bar">
        <div class="status-progress-fill" :style="{ width: sessionProgressPercent + '%' }" />
      </div>
    </div>

    <header class="topbar">
      <div>
        <h1>Start with Today's Most Important Set</h1>
        <p class="subline">Today is {{ todayLabel }}. Jump straight into your active workout below.</p>
      </div>
      <div class="topbar-actions">
        <button class="ghost-btn" data-testid="ironforge-add-workout" type="button" @click="goAddWorkout">
          <svg
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            style="width:18px;height:18px;margin-right:4px"
            viewBox="0 0 24 24"
          >
            <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
            <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
          </svg>
          Add Project
        </button>
      </div>
    </header>

    <p v-if="store.validationMessage" class="notice">{{ store.validationMessage }}</p>

    <section class="metrics-strip">
      <article class="metric-card">
        <p>Completed Today</p>
        <strong data-testid="ironforge-total-sets">{{ store.totalTodaySets }}</strong>
        <small>sets</small>
      </article>
      <article class="metric-card">
        <p>Active Projects</p>
        <strong>{{ activeCount }}</strong>
        <small />
      </article>
      <article class="metric-card">
        <p>Today's Completion</p>
        <strong>{{ store.completionRate }}</strong>
        <small>%</small>
      </article>
    </section>

    <section class="project-list" data-testid="ironforge-project-list">
      <article
        v-for="workout in sortedWorkouts"
        :key="workout.id"
        class="project-card"
        :data-testid="`ironforge-project-card-${workout.id}`"
      >
        <div class="project-head">
          <h2>{{ workout.name }}</h2>
          <span>{{ workout.todaySets }}/{{ workout.targetSets }} sets</span>
        </div>
        <p class="project-meta">Plan: {{ workout.targetReps }} reps per set, recommended weight {{ workout.lastLoggedWeight || workout.defaultWeight }} kg</p>
        <div class="progress-track">
          <div class="progress-fill" :style="{ width: `${completionPercent(workout)}%` }" />
        </div>
        <div class="project-actions">
          <button
            class="primary-btn"
            :data-testid="`ironforge-open-project-${workout.id}`"
            :disabled="projectLoading === workout.id"
            type="button"
            @click="openProject(workout.id)"
          >
            <span v-if="projectLoading === workout.id" class="btn-spinner" />
            {{ projectLoading === workout.id ? 'Loading...' : 'Project Details' }}
          </button>
          <button
            class="ghost-btn"
            :data-testid="`ironforge-open-delivery-${workout.id}`"
            :disabled="deliveryLoading === workout.id"
            type="button"
            @click="openDelivery(workout.id)"
          >
            <span v-if="deliveryLoading === workout.id" class="btn-spinner" />
            {{ deliveryLoading === workout.id ? 'Loading...' : 'Start Workout' }}
          </button>
        </div>
      </article>
    </section>
    <IronforgeBottomNav />
  </section>
</template>

<script setup>
  import { computed, onMounted, ref } from 'vue'
  import { useRouter } from 'vue-router'
  import IronforgeBottomNav from '@/apps/ironforge/components/IronforgeBottomNav.vue'
  import { useIronforgeStore } from '@/apps/ironforge/stores/ironforge'

  const router = useRouter()
  const store = useIronforgeStore()

  // Loading states for all action buttons (anxious)
  const projectLoading = ref(null)
  const deliveryLoading = ref(null)

  // Newbie: Guide panel state
  const showGuide = ref(false)
  const GUIDE_KEY = 'ironforge_guide_dismissed_v5'

  const currentGuideStep = computed(() => {
    if (hasActiveSession.value) return 'During workout'
    return 'Select training project'
  })

  function checkGuide () {
    try {
      const dismissed = localStorage.getItem(GUIDE_KEY)
      showGuide.value = dismissed !== 'true'
    } catch {
      showGuide.value = true
    }
  }

  function dismissGuide () {
    showGuide.value = false
    try {
      localStorage.setItem(GUIDE_KEY, 'true')
    } catch {
      // localStorage not available
    }
  }

  onMounted(() => {
    checkGuide()
  })

  const todayLabel = computed(() =>
    new Date().toLocaleDateString('en-US', {
      month: 'long',
      day: 'numeric',
      weekday: 'long',
    }),
  )

  const sortedWorkouts = computed(() =>
    [...store.workouts].sort((a, b) => {
      const remainA = Number(a.targetSets || 0) - Number(a.todaySets || 0)
      const remainB = Number(b.targetSets || 0) - Number(b.todaySets || 0)
      return remainA - remainB
    }),
  )

  const activeCount = computed(() =>
    store.workouts.filter(workout => Number(workout.todaySets || 0) > 0 && Number(workout.todaySets || 0) < Number(workout.targetSets || 0)).length,
  )

  // Elder status bar computed properties
  const activeWorkoutName = computed(() => {
    if (store.activeWorkout) {
      return store.activeWorkout.name
    }
    return store.workouts.length > 0 ? store.workouts[0].name : 'No project selected'
  })

  const sessionCompletedSets = computed(() => Number(store.session.completedSets || 0))
  const sessionSetGoal = computed(() => Number(store.session.setGoal || 0))
  const sessionProgressPercent = computed(() => {
    if (sessionSetGoal.value === 0) return 0
    return Math.min(100, Math.round((sessionCompletedSets.value / sessionSetGoal.value) * 100))
  })
  const hasActiveSession = computed(() => !!store.session.workoutId || store.workouts.length > 0)
  const isWorkoutComplete = computed(() => sessionCompletedSets.value >= sessionSetGoal.value && sessionSetGoal.value > 0)

  onMounted(async () => {
    await (store.sessionActive ? store.bootstrap() : store.startSession())
    store.markDashboardViewed()
  })

  function completionPercent (workout) {
    const target = Math.max(1, Number(workout?.targetSets || 1))
    const finished = Math.max(0, Number(workout?.todaySets || 0))
    return Math.min(100, Math.round((finished / target) * 100))
  }

  function openProject (id) {
    if (projectLoading.value) return
    const exists = store.workouts.find(item => item.id === id)
    if (!exists) return
    projectLoading.value = id
    setTimeout(() => {
      router.push(`/apps/ironforge/project/${exists.id}`)
      setTimeout(() => {
        projectLoading.value = null
      }, 300)
    }, 150)
  }

  function openDelivery (id) {
    if (deliveryLoading.value) return
    if (!store.openLogger(id)) return
    deliveryLoading.value = id
    setTimeout(() => {
      router.push(`/apps/ironforge/delivery/${id}`)
      setTimeout(() => {
        deliveryLoading.value = null
      }, 300)
    }, 150)
  }

  function goAddWorkout () {
    router.push('/apps/ironforge/add-workout')
  }
</script>

<style scoped>
.projects-page {
  --bg: #080c14;
  --bg-card: #0d1520;
  --ink: #f0f4ff;
  --ink-secondary: #c8d4e8;
  --line: rgba(61, 123, 191, 0.1);
  --brand-ember: #c94000;
  --brand-flame: #e85a1b;
  --brand-glow: #ffb380;
  --brand-spark: #ff7a3d;
  --brand-steel: #3d7bbf;
  --brand-steel-light: #6ab0f0;
  --accent: var(--brand-flame);
  --accent-light: #1a1208;
  --forge-glow: rgba(232, 90, 27, 0.25);
  --text-secondary: #8a9bbf;
  --text-muted: #5a6a8a;
  --text-on-dark: #f0f4ff;
  --font-numeric: 'SF Mono', 'Roboto Mono', 'Consolas', monospace;
  --radius-sm: 8px;
  --radius-md: 12px;
  --radius-lg: 16px;
  --radius-xl: 20px;
  --shadow-card: 0 4px 20px rgba(0, 0, 0, 0.5), 0 2px 8px rgba(61, 123, 191, 0.06);
  --shadow-card-hover: 0 8px 32px rgba(0, 0, 0, 0.6), 0 4px 16px rgba(232, 90, 27, 0.15);
  --shadow-btn: 0 4px 16px rgba(232, 90, 27, 0.4);
  min-height: calc(100vh - 24px);
  padding: 18px;
  padding-bottom: 80px;
  color: var(--ink);
  background: var(--bg);
  background-image:
    radial-gradient(ellipse at 20% 0%, rgba(61, 123, 191, 0.08) 0%, transparent 50%),
    radial-gradient(ellipse at 80% 100%, rgba(232, 90, 27, 0.06) 0%, transparent 50%);
  font-family: 'Segoe UI', 'PingFang SC', 'Microsoft YaHei', sans-serif;
}

/* Elder Fixed Training Status Bar */
.elder-training-status-bar {
  border-radius: var(--radius-lg);
  background: linear-gradient(135deg, rgba(42, 26, 10, 0.95) 0%, rgba(20, 14, 8, 0.98) 100%);
  border: 1px solid rgba(232, 124, 48, 0.22);
  color: #fef5d8;
  margin-bottom: 16px;
  overflow: hidden;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.4), 0 0 0 1px rgba(232, 104, 48, 0.08) inset;
  position: relative;
}

.elder-training-status-bar.pulse {
  animation: statusPulse 2s ease-in-out infinite;
}

.elder-training-status-bar::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 2px;
  background: linear-gradient(90deg, var(--brand-ember), var(--brand-spark), var(--brand-glow), var(--brand-spark), var(--brand-ember));
}

@keyframes statusPulse {
  0%, 100% { box-shadow: 0 4px 20px rgba(0, 0, 0, 0.4), 0 0 0 1px rgba(232, 104, 48, 0.08) inset; }
  50% { box-shadow: 0 4px 20px rgba(0, 0, 0, 0.4), 0 0 20px rgba(232, 104, 48, 0.3), 0 0 0 1px rgba(232, 104, 48, 0.15) inset; }
}

.status-bar-inner {
  padding: 14px 16px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
}

.status-main {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.status-label {
  font-size: 11px;
  letter-spacing: 0.12em;
  opacity: 0.8;
  text-transform: uppercase;
}

.status-workout-name {
  font-size: clamp(18px, 3vw, 26px);
  font-weight: 900;
  line-height: 1.1;
}

.status-progress {
  display: flex;
  align-items: center;
  gap: 12px;
}

.status-sets {
  font-size: clamp(16px, 2.5vw, 22px);
  font-weight: 700;
}

.unit-label {
  font-size: 12px;
  font-weight: 600;
  opacity: 0.8;
  margin-left: 2px;
}

.status-badge {
  padding: 6px 12px;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 700;
  border: 2px solid currentColor;
}

.status-badge.complete {
  background: linear-gradient(145deg, rgba(74, 140, 106, 0.25) 0%, rgba(53, 95, 73, 0.15) 100%);
  color: #4a8c6a;
  border-color: rgba(74, 140, 106, 0.3);
}

.status-badge.in-progress {
  background: rgba(255, 212, 147, 0.15);
  color: var(--brand-glow);
  border-color: rgba(255, 212, 147, 0.3);
}

.status-progress-bar {
  height: 8px;
  background: rgba(0, 0, 0, 0.3);
}

.status-progress-fill {
  height: 100%;
  background: linear-gradient(90deg, var(--brand-ember) 0%, var(--brand-spark) 50%, var(--brand-glow) 100%);
  transition: width 0.4s ease;
}

.topbar {
  background: linear-gradient(160deg, #0a0f1a 0%, #0d1520 40%, #0a1018 100%);
  border: 1px solid rgba(61, 123, 191, 0.3);
  box-shadow: 0 8px 40px rgba(0, 0, 0, 0.7), 0 2px 12px rgba(61, 123, 191, 0.1);
  padding: 14px 18px;
  display: flex;
  justify-content: space-between;
  gap: 12px;
  align-items: flex-start;
  border-radius: var(--radius-xl);
  position: relative;
  overflow: hidden;
}

.topbar-actions {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.topbar::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 3px;
  background: linear-gradient(90deg, var(--brand-steel), var(--brand-flame), var(--brand-glow), var(--brand-flame), var(--brand-steel));
  background-size: 200% 100%;
  animation: shimmer 2.5s ease-in-out infinite;
}

h1 {
  margin: 0;
  font-size: clamp(18px, 3.5vw, 26px);
  font-weight: 800;
  background: linear-gradient(135deg, #ffd493 0%, #ffffff 40%, #ffd493 100%);
  background-size: 200% 100%;
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  animation: textShine 4s ease-in-out infinite;
}

@keyframes textShine {
  0%, 100% { background-position: 0% 50%; }
  50% { background-position: 100% 50%; }
}

.subline {
  margin: 4px 0 0;
  font-size: 11px;
  letter-spacing: 0.04em;
  color: var(--text-secondary);
}

@keyframes shimmer {
  0%, 100% { background-position: 0% 50%; }
  50% { background-position: 100% 50%; }
}

.notice {
  margin: 14px 0 0;
  border: 1px solid rgba(212, 72, 26, 0.3);
  background: linear-gradient(135deg, rgba(26, 10, 0, 0.9) 0%, rgba(40, 18, 8, 0.9) 100%);
  box-shadow: 0 2px 12px rgba(212, 72, 26, 0.1);
  padding: 12px 14px;
  font-size: 13px;
  border-radius: var(--radius-md);
  color: var(--brand-glow);
}

.metrics-strip {
  margin-top: 14px;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
}

.metric-card {
  background: linear-gradient(145deg, #0d1520 0%, #080c14 100%);
  box-shadow: var(--shadow-card);
  padding: 12px;
  display: grid;
  gap: 4px;
  border-radius: var(--radius-md);
  border: 1px solid rgba(61, 123, 191, 0.15);
  position: relative;
  overflow: hidden;
}

.metric-card::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 2px;
  background: linear-gradient(90deg, var(--brand-ember), var(--brand-spark));
}

.metric-card p {
  margin: 0;
  font-size: 10px;
  letter-spacing: 0.1em;
  color: var(--text-muted);
  text-transform: uppercase;
}

.metric-card strong {
  font-size: clamp(20px, 3vw, 28px);
  line-height: 1;
  color: var(--brand-glow);
  font-family: var(--font-numeric);
  font-weight: 800;
  text-shadow: 0 0 12px rgba(255, 212, 147, 0.25);
}

.metric-card small {
  font-size: 10px;
  color: var(--text-muted);
}

.project-list {
  margin-top: 18px;
  display: grid;
  gap: 14px;
}

.project-card {
  background: linear-gradient(145deg, #0d1520 0%, #080c14 100%);
  box-shadow: var(--shadow-card);
  padding: 16px;
  display: grid;
  gap: 12px;
  border-radius: var(--radius-lg);
  border: 1px solid rgba(61, 123, 191, 0.15);
  position: relative;
  overflow: hidden;
  transition: transform 0.2s ease, box-shadow 0.2s ease;
}

.project-card::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 3px;
  background: linear-gradient(90deg, var(--brand-ember), var(--brand-spark), var(--brand-glow));
}

.project-card:hover {
  transform: translateY(-2px);
  box-shadow: var(--shadow-card-hover);
}

.project-head {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 8px;
}

.project-head h2 {
  margin: 0;
  font-size: clamp(18px, 2.5vw, 24px);
  color: var(--ink);
  font-weight: 700;
}

.project-head span {
  font-size: 12px;
  color: var(--text-secondary);
}

.project-meta {
  margin: 0;
  font-size: 12px;
  color: var(--text-secondary);
}

.progress-track {
  height: 10px;
  border-radius: 5px;
  background: rgba(61, 123, 191, 0.12);
  overflow: hidden;
}

.progress-fill {
  height: 100%;
  background: linear-gradient(90deg, var(--brand-ember) 0%, var(--brand-spark) 50%, var(--brand-glow) 100%);
  border-radius: 5px;
  transition: width 0.4s ease;
}

.project-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.primary-btn,
.ghost-btn {
  font-family: inherit;
  cursor: pointer;
  padding: 10px 16px;
  min-height: 44px;
  font-size: 14px;
  font-weight: 600;
  border-radius: var(--radius-md);
  transition: all 0.25s cubic-bezier(0.34, 1.56, 0.64, 1);
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
}

.primary-btn {
  background: linear-gradient(145deg, #ff6b35 0%, #e85a1b 40%, #c94000 100%);
  color: #fff;
  border: 1px solid rgba(255, 179, 128, 0.3);
  box-shadow: var(--shadow-btn), inset 0 1px 0 rgba(255,255,255,0.25);
  position: relative;
  overflow: hidden;
}

.primary-btn::before {
  content: '';
  position: absolute;
  top: 0;
  left: -100%;
  width: 100%;
  height: 100%;
  background: linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.25) 50%, transparent 100%);
  transition: left 0.5s ease;
}

.primary-btn:hover::before {
  left: 100%;
}

.primary-btn:hover {
  box-shadow: 0 12px 40px rgba(255, 107, 53, 0.65);
  transform: translateY(-3px);
}

.primary-btn:active {
  transform: translateY(0) scale(0.98);
}

.ghost-btn {
  background: rgba(61, 123, 191, 0.08);
  color: var(--brand-steel-light);
  border: 1.5px solid rgba(106, 176, 240, 0.35);
  box-shadow: none;
}

.ghost-btn:hover {
  background: rgba(74, 144, 217, 0.15);
  color: #fff;
  border-color: var(--brand-steel);
  transform: translateY(-2px);
  box-shadow: 0 6px 20px rgba(74, 144, 217, 0.2);
}

/* ===== Newbie: Guide Strip (Fixed Top) ===== */
.guide-strip {
  position: sticky;
  top: 0;
  z-index: 50;
  margin-bottom: 16px;
  border-radius: var(--radius-lg);
  background: linear-gradient(135deg, rgba(42, 26, 10, 0.95) 0%, rgba(20, 14, 8, 0.98) 100%);
  border: 1px solid rgba(232, 124, 48, 0.22);
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.4), 0 0 0 1px rgba(232, 104, 48, 0.08) inset;
  overflow: hidden;
}

.guide-strip::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 2px;
  background: linear-gradient(90deg, var(--brand-ember), var(--brand-spark), var(--brand-glow), var(--brand-spark), var(--brand-ember));
}

.guide-strip-inner {
  display: flex;
  align-items: center;
  gap: 14px;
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
  font-size: 16px;
  color: #fef5d8;
  font-weight: 700;
}

.guide-strip-content small {
  display: block;
  font-size: 12px;
  color: rgba(254, 245, 216, 0.75);
  margin-top: 2px;
}

.guide-strip-btn {
  border: 1.5px solid rgba(232, 124, 58, 0.3);
  border-radius: var(--radius-sm);
  background: rgba(255, 255, 255, 0.06);
  color: var(--brand-spark);
  padding: 6px 14px;
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
  font-family: inherit;
  flex-shrink: 0;
  transition: all 0.2s ease;
}

.guide-strip-btn:hover {
  background: rgba(232, 124, 58, 0.12);
  color: var(--brand-glow);
  border-color: rgba(232, 124, 58, 0.5);
}

/* ===== Newbie: Guide Overlay (Legacy) ===== */
.guide-overlay {
  position: fixed;
  inset: 0;
  background: rgba(20, 14, 8, 0.85);
  z-index: 100;
  display: grid;
  place-items: center;
  padding: 20px;
  backdrop-filter: blur(4px);
}

.guide-panel {
  background: linear-gradient(145deg, #0d1520 0%, #080c14 100%);
  border: 2px solid rgba(232, 124, 58, 0.35);
  border-radius: 16px;
  padding: 24px;
  max-width: 480px;
  width: 100%;
  max-height: 85vh;
  overflow-y: auto;
  box-shadow: 0 16px 48px rgba(0, 0, 0, 0.6), 0 0 0 1px rgba(232, 104, 48, 0.1) inset;
}

.guide-header {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 20px;
}

.guide-icon {
  width: 48px;
  height: 48px;
  border-radius: 12px;
  background: linear-gradient(145deg, rgba(232, 124, 58, 0.25) 0%, rgba(184, 48, 0, 0.15) 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  color: #ff7a3d;
  flex-shrink: 0;
}

.guide-icon svg {
  width: 28px;
  height: 28px;
}

.guide-header h2 {
  flex: 1;
  margin: 0;
  font-size: 20px;
  font-weight: 800;
  color: #ffd493;
}

.guide-close {
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(232, 124, 58, 0.25);
  color: #c8d4e8;
  font-size: 12px;
  font-weight: 600;
  padding: 6px 12px;
  border-radius: 8px;
  cursor: pointer;
  font-family: inherit;
  transition: all 0.2s ease;
}

.guide-close:hover {
  background: rgba(232, 124, 58, 0.15);
  color: #ffd493;
}

.guide-steps {
  display: flex;
  flex-direction: column;
  gap: 14px;
  margin-bottom: 20px;
}

.guide-step {
  display: flex;
  gap: 14px;
  align-items: flex-start;
  padding: 14px;
  border: 1px solid rgba(232, 124, 58, 0.15);
  border-radius: 12px;
  background: linear-gradient(135deg, rgba(42, 26, 10, 0.5) 0%, rgba(26, 18, 8, 0.5) 100%);
}

.step-num {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: linear-gradient(145deg, #e85a1b 0%, #c94000 100%);
  color: #fff;
  font-size: 14px;
  font-weight: 800;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.step-content {
  flex: 1;
}

.step-content strong {
  display: block;
  font-size: 15px;
  font-weight: 700;
  color: #f0f4ff;
  margin-bottom: 4px;
}

.step-content p {
  margin: 0;
  font-size: 13px;
  color: #8a9bbf;
  line-height: 1.5;
}

.guide-terms {
  margin-bottom: 20px;
}

.guide-terms h3 {
  margin: 0 0 12px;
  font-size: 14px;
  font-weight: 700;
  color: #f0f4ff;
  text-transform: uppercase;
  letter-spacing: 0.08em;
}

.terms-grid {
  display: grid;
  gap: 10px;
}

.term-item {
  padding: 10px 12px;
  border: 1px solid rgba(232, 124, 58, 0.12);
  border-radius: 8px;
  background: rgba(26, 18, 8, 0.4);
}

.term-item dt {
  font-size: 13px;
  font-weight: 700;
  color: #ff7a3d;
  margin-bottom: 4px;
}

.term-item dd {
  margin: 0;
  font-size: 12px;
  color: #8a9bbf;
  line-height: 1.5;
}

.guide-cta {
  width: 100%;
  padding: 14px 24px;
  font-size: 16px;
  font-weight: 800;
}

/* ===== Newbie: Feature Cards ===== */
.feature-cards {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 10px;
  margin-bottom: 16px;
}

.feature-card {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px;
  border: 1px solid rgba(232, 124, 58, 0.18);
  border-radius: var(--radius-md);
  background: linear-gradient(135deg, rgba(42, 26, 10, 0.5) 0%, rgba(26, 18, 8, 0.4) 100%);
  transition: transform 0.2s ease, box-shadow 0.2s ease;
}

.feature-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 16px rgba(232, 104, 48, 0.15);
}

.feature-icon {
  width: 36px;
  height: 36px;
  border-radius: 8px;
  background: linear-gradient(145deg, rgba(232, 124, 58, 0.2) 0%, rgba(184, 48, 0, 0.1) 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  color: #ff7a3d;
  flex-shrink: 0;
}

.feature-icon svg {
  width: 20px;
  height: 20px;
}

.feature-text {
  flex: 1;
  min-width: 0;
}

.feature-text strong {
  display: block;
  font-size: 12px;
  font-weight: 700;
  color: #f0f4ff;
  margin-bottom: 2px;
}

.feature-text p {
  margin: 0;
  font-size: 11px;
  color: #8a9bbf;
  line-height: 1.3;
}

@media (max-width: 840px) {
  .topbar {
    flex-direction: column;
    align-items: stretch;
  }

  .metrics-strip {
    grid-template-columns: 1fr;
  }
}

/* Loading spinner for buttons */
.btn-spinner {
  display: inline-block;
  width: 14px;
  height: 14px;
  border: 2.5px solid rgba(255, 255, 255, 0.3);
  border-top-color: #fff;
  border-radius: 50%;
  animation: spin 0.7s linear infinite;
  margin-right: 6px;
  vertical-align: middle;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

/* Button disabled state with loading */
.primary-btn:disabled,
.ghost-btn:disabled {
  opacity: 0.75;
  cursor: not-allowed;
  transform: none !important;
}
</style>
