<template>
  <section class="project-detail-page">
    <!-- Elder: Persistent training context state bar -->
    <div class="elder-context-bar">
      <div class="ctx-item">
        <span class="ctx-icon">&#9876;</span>
        <span class="ctx-label">Workout</span>
        <span class="ctx-value">{{ workout?.name || 'Not Selected' }}</span>
      </div>
      <div class="ctx-divider" />
      <div class="ctx-item">
        <span class="ctx-icon">&#9889;</span>
        <span class="ctx-label">Target Weight</span>
        <span class="ctx-value">{{ store.session.weight }}<small>kg</small></span>
      </div>
      <div class="ctx-divider" />
      <div class="ctx-item">
        <span class="ctx-icon">&#128170;</span>
        <span class="ctx-label">Target Reps</span>
        <span class="ctx-value">{{ store.session.reps }}<small>reps/set</small></span>
      </div>
      <div class="ctx-divider" />
      <div class="ctx-item">
        <span class="ctx-icon">&#9203;</span>
        <span class="ctx-label">Progress</span>
        <span class="ctx-value">{{ workout?.todaySets || 0 }}/{{ workout?.targetSets || 0 }}<small>sets</small></span>
      </div>
      <div class="ctx-divider" />
      <div class="ctx-item">
        <span class="ctx-icon">&#127941;</span>
        <span class="ctx-label">Personal Best</span>
        <span class="ctx-value">{{ workout?.personalBest || 0 }}<small>kg</small></span>
      </div>
    </div>

    <!-- Newbie: Field tooltips bar -->
    <div class="field-tooltips-bar">
      <div class="tooltip-item">
        <span class="tooltip-icon" title="Target weight explanation">?</span>
        <span class="tooltip-label">Target Weight</span>
        <span class="tooltip-text">Planned training weight for this session (kg)</span>
      </div>
      <div class="tooltip-item">
        <span class="tooltip-icon" title="Target reps explanation">?</span>
        <span class="tooltip-label">Target Reps</span>
        <span class="tooltip-text">Number of reps planned per set</span>
      </div>
      <div class="tooltip-item">
        <span class="tooltip-icon" title="Completion progress explanation">?</span>
        <span class="tooltip-label">Progress</span>
        <span class="tooltip-text">Completed sets / target sets today</span>
      </div>
      <div class="tooltip-item">
        <span class="tooltip-icon" title="Personal best explanation">?</span>
        <span class="tooltip-label">Personal Best</span>
        <span class="tooltip-text">PR=Personal Record, your historical max weight</span>
      </div>
    </div>

    <!-- Breadcrumb navigation -->
    <nav aria-label="Page navigation" class="breadcrumb-nav">
      <button class="breadcrumb-item" type="button" @click="goProjects">Project List</button>
      <span class="breadcrumb-sep">›</span>
      <span class="breadcrumb-current">{{ workout?.name || 'Project Details' }}</span>
    </nav>

    <header class="detail-header">
      <button class="icon-btn" data-testid="ironforge-nav-project-list" type="button" @click="goProjects">
        <svg
          fill="none"
          stroke="currentColor"
          stroke-linecap="round"
          stroke-linejoin="round"
          stroke-width="2.5"
          viewBox="0 0 24 24"
        >
          <polyline points="15 18 9 12 15 6" />
        </svg>
      </button>
      <div class="header-center">
        <h1>{{ workout?.name || 'Project Details' }}</h1>
        <p class="subline">View target sets, weight suggestions, and recent logs</p>
      </div>
      <div class="header-actions">
        <button class="icon-btn" data-testid="ironforge-nav-edit" type="button" @click="goEdit">
          <svg
            fill="none"
            stroke="currentColor"
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="2"
            viewBox="0 0 24 24"
          >
            <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
            <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
          </svg>
        </button>
        <button class="icon-btn" data-testid="ironforge-nav-history" type="button" @click="goHistory">
          <svg
            fill="none"
            stroke="currentColor"
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="2"
            viewBox="0 0 24 24"
          >
            <circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" />
          </svg>
        </button>
      </div>
    </header>

    <p v-if="store.validationMessage" class="notice">{{ store.validationMessage }}</p>

    <section v-if="workout" class="detail-grid">
      <article class="detail-card detail-card-featured">
        <div class="detail-ring-wrap">
          <svg class="detail-ring" viewBox="0 0 80 80">
            <circle
              cx="40"
              cy="40"
              fill="none"
              r="35"
              stroke="#2a1a0a"
              stroke-width="5"
            />
            <circle
              cx="40"
              cy="40"
              fill="none"
              r="35"
              stroke="url(#detailRingGrad)"
              :stroke-dasharray="`${completionPercent * 2.2} 220`"
              stroke-linecap="round"
              stroke-width="5"
              transform="rotate(-90 40 40)"
            />
            <defs>
              <linearGradient
                id="detailRingGrad"
                x1="0%"
                x2="100%"
                y1="0%"
                y2="0%"
              >
                <stop offset="0%" stop-color="#b83000" />
                <stop offset="50%" stop-color="#e86830" />
                <stop offset="100%" stop-color="#ffd493" />
              </linearGradient>
            </defs>
          </svg>
          <div class="detail-ring-center">
            <span class="detail-ring-pct">{{ completionPercent }}</span>
            <span class="detail-ring-unit">%</span>
          </div>
        </div>
        <div class="detail-card-info">
          <p class="label">Today's Progress</p>
          <strong data-testid="ironforge-detail-progress">{{ workout.todaySets }}/{{ workout.targetSets }} sets</strong>
          <small>{{ workout.targetReps }} reps per set</small>
        </div>
      </article>
      <article class="detail-card">
        <div class="detail-icon">
          <svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
            <path d="M12 2v20M2 12h20" />
          </svg>
        </div>
        <p class="label">Suggested Weight</p>
        <strong>{{ store.session.weight }} kg</strong>
        <small>Last completed: {{ workout.lastLoggedWeight || workout.defaultWeight }} kg</small>
      </article>
      <article class="detail-card">
        <div class="detail-icon pr">
          <svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
            <path d="M8 2l2 4 4 1-3 3 1 4-4-2-4 2 1-4-3-3 4-1z" />
          </svg>
        </div>
        <p class="label">Personal Best</p>
        <strong>{{ workout.personalBest }} kg</strong>
        <small>Default rest {{ store.session.restDurationSec }} sec</small>
      </article>
    </section>

    <section v-if="workout" class="next-step">
      <div class="next-step-header">
        <svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
          <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" />
        </svg>
        <h2>Current Session</h2>
      </div>
      <p class="progress-hint">{{ progressHint }}</p>
      <div class="quick-adjust">
        <div class="adjust-row">
          <span class="adjust-label">Weight</span>
          <span class="adjust-value">{{ store.session.weight }} kg</span>
          <div class="mini-actions">
            <button class="ghost-btn small" :disabled="adjustingWeight" type="button" @click="handleWeightAdjust(-2.5)">
              <span v-if="adjustingWeight" class="btn-spinner-sm" />{{ adjustingWeight ? '' : '-2.5' }}
            </button>
            <button class="ghost-btn small" :disabled="adjustingWeight" type="button" @click="handleWeightAdjust(2.5)">
              <span v-if="adjustingWeight" class="btn-spinner-sm" />{{ adjustingWeight ? '' : '+2.5' }}
            </button>
          </div>
        </div>
        <div class="adjust-row">
          <span class="adjust-label">Reps</span>
          <span class="adjust-value">{{ store.session.reps }} reps</span>
          <div class="mini-actions">
            <button class="ghost-btn small" :disabled="adjustingReps" type="button" @click="handleRepsAdjust(-1)">
              <span v-if="adjustingReps" class="btn-spinner-sm" />{{ adjustingReps ? '' : '-1' }}
            </button>
            <button class="ghost-btn small" :disabled="adjustingReps" type="button" @click="handleRepsAdjust(1)">
              <span v-if="adjustingReps" class="btn-spinner-sm" />{{ adjustingReps ? '' : '+1' }}
            </button>
          </div>
        </div>
      </div>
      <div class="action-row">
        <button class="primary-btn" data-testid="ironforge-go-delivery" type="button" @click="goDelivery">
          <svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 20 20">
            <path d="M10 2v8M6 6l4 4 4-4M4 18h12" />
          </svg>
          Go to Logger
        </button>
        <button class="ghost-btn" type="button" @click="goHistory">
          View Training History
        </button>
      </div>
    </section>

    <section class="recent-list">
      <h2>Recent Logs</h2>
      <p v-if="recentLogs.length === 0" class="empty">No logs for this exercise yet. They will appear here after completing training sets.</p>
      <ul v-else>
        <li v-for="log in recentLogs" :key="log.id">
          <span class="log-time">{{ formatTime(log.at) }}</span>
          <span class="log-detail">{{ log.weight }} kg × {{ log.reps }} reps · Set {{ log.setIndex }}</span>
        </li>
      </ul>
    </section>
    <IronforgeBottomNav />
  </section>
</template>

<script setup>
  import { computed, onMounted, ref, watch } from 'vue'
  import { useRoute, useRouter } from 'vue-router'
  import IronforgeBottomNav from '@/apps/ironforge/components/IronforgeBottomNav.vue'
  import { useIronforgeStore } from '@/apps/ironforge/stores/ironforge'

  const router = useRouter()
  const route = useRoute()
  const store = useIronforgeStore()

  // Anxious: Loading states
  const adjustingWeight = ref(false)
  const adjustingReps = ref(false)
  let weightTimer = null
  let repsTimer = null

  function handleWeightAdjust (delta) {
    if (adjustingWeight.value) return
    adjustingWeight.value = true
    store.adjustWeight(delta)
    clearTimeout(weightTimer)
    weightTimer = setTimeout(() => {
      adjustingWeight.value = false
    }, 300)
  }

  function handleRepsAdjust (delta) {
    if (adjustingReps.value) return
    adjustingReps.value = true
    store.adjustReps(delta)
    clearTimeout(repsTimer)
    repsTimer = setTimeout(() => {
      adjustingReps.value = false
    }, 300)
  }

  const workoutId = computed(() => String(route.params.id || ''))

  const workout = computed(() => store.workouts.find(item => item.id === workoutId.value) || null)

  const recentLogs = computed(() =>
    store.sessionLogs.filter(log => log.workoutId === workoutId.value).slice(0, 5),
  )

  const completionPercent = computed(() => {
    if (!workout.value) return 0
    const target = Math.max(1, Number(workout.value.targetSets || 1))
    const finished = Math.max(0, Number(workout.value.todaySets || 0))
    return Math.min(100, Math.round((finished / target) * 100))
  })

  const progressHint = computed(() => {
    if (!workout.value) return 'This project does not exist. Return to the list and select again.'
    const remaining = Math.max(0, Number(workout.value.targetSets || 0) - Number(workout.value.todaySets || 0))
    if (!remaining) {
      return `${workout.value.name} has completed today's plan. You can view logs or switch to another project.`
    }
    return `${workout.value.name} needs ${remaining} more sets. Confirm parameters and go to logger to continue.`
  })

  onMounted(async () => {
    await (store.sessionActive ? store.bootstrap() : store.startSession())
    const selected = workoutId.value || store.workouts[0]?.id || ''
    if (!selected || !store.openLogger(selected)) {
      router.replace('/apps/ironforge')
      return
    }
    store.markStatsViewed()
  })

  watch(
    () => route.params.id,
    id => {
      const selected = String(id || '')
      if (!selected) return
      if (!store.openLogger(selected)) {
        router.replace('/apps/ironforge')
      }
    },
  )

  function goProjects () {
    router.push('/apps/ironforge')
  }

  function goDelivery () {
    if (!workout.value) return
    router.push(`/apps/ironforge/delivery/${workout.value.id}`)
  }

  function goHistory () {
    if (workout.value) {
      router.push(`/apps/ironforge/history?project=${workout.value.id}`)
      return
    }
    router.push('/apps/ironforge/history')
  }

  function goEdit () {
    if (!workout.value) return
    router.push(`/apps/ironforge/edit/${workout.value.id}`)
  }

  function adjustWeight (step = 0) {
    store.adjustWeight(step)
  }

  function adjustReps (step = 0) {
    store.adjustReps(step)
  }

  function formatTime (ts) {
    if (!ts) return '--:--'
    return new Date(ts).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false })
  }
</script>

<style scoped>
.project-detail-page {
  --bg: #080c14;
  --bg-card: #0d1520;
  --ink: #f0f4ff;
  --ink-secondary: #c8d4e8;
  --line: rgba(61, 123, 191, 0.1);
  --brand-ember: #c94000;
  --brand-flame: #e85a1b;
  --brand-glow: #ffb380;
  --brand-spark: #ff7a3d;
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
  background: var(--bg);
  background-image:
    radial-gradient(ellipse at 20% 0%, rgba(61, 123, 191, 0.08) 0%, transparent 50%),
    radial-gradient(ellipse at 80% 100%, rgba(232, 90, 27, 0.06) 0%, transparent 50%);
  color: var(--ink);
  padding: 18px;
  padding-bottom: 80px;
  font-family: 'Segoe UI', 'PingFang SC', 'Microsoft YaHei', sans-serif;
}

.detail-header {
  background: linear-gradient(160deg, #0a0f1a 0%, #0d1520 40%, #0a1018 100%);
  border: 1px solid rgba(61, 123, 191, 0.3);
  box-shadow: 0 8px 40px rgba(0, 0, 0, 0.7), 0 2px 12px rgba(61, 123, 191, 0.1);
  padding: 14px 18px;
  display: grid;
  grid-template-columns: auto 1fr auto;
  align-items: center;
  gap: 12px;
  border-radius: var(--radius-xl);
  position: relative;
  overflow: hidden;
}

.detail-header::before {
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

@keyframes shimmer {
  0%, 100% { background-position: 0% 50%; }
  50% { background-position: 100% 50%; }
}

.icon-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 44px;
  height: 44px;
  border-radius: var(--radius-md);
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(232, 124, 58, 0.25);
  color: rgba(247, 233, 191, 0.8);
  cursor: pointer;
  transition: all 0.2s ease;
  flex-shrink: 0;
  position: relative;
  z-index: 1;
}

.icon-btn:hover {
  background: rgba(232, 124, 58, 0.15);
  border-color: rgba(232, 124, 58, 0.4);
  color: #ffd493;
  transform: scale(1.05);
}

.icon-btn:focus-visible {
  outline: none;
  background: rgba(232, 124, 58, 0.2);
  border-color: var(--brand-glow);
  color: var(--brand-glow);
  box-shadow: 0 0 0 3px rgba(255, 212, 147, 0.2);
  transform: scale(1.05);
}

.icon-btn svg {
  width: 22px;
  height: 22px;
}

.header-actions {
  display: flex;
  gap: 8px;
}

.header-center {
  display: grid;
  justify-items: center;
  gap: 4px;
  position: relative;
  z-index: 1;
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
  margin: 0;
  font-size: 11px;
  letter-spacing: 0.04em;
  color: var(--text-secondary);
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

.detail-grid {
  margin-top: 18px;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14px;
}

.detail-card {
  background: linear-gradient(145deg, #0d1520 0%, #080c14 100%);
  box-shadow: var(--shadow-card);
  padding: 16px 14px;
  display: grid;
  gap: 6px;
  border-radius: var(--radius-lg);
  border: 1px solid rgba(61, 123, 191, 0.15);
  position: relative;
  overflow: hidden;
  transition: transform 0.2s ease, box-shadow 0.2s ease;
}

.detail-card::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 3px;
  background: linear-gradient(90deg, var(--brand-ember), var(--brand-spark));
}

/* Metallic right edge accent */
.detail-card::after {
  content: '';
  position: absolute;
  top: 10px;
  right: 0;
  bottom: 10px;
  width: 2px;
  background: linear-gradient(180deg, transparent 0%, rgba(255, 212, 147, 0.15) 50%, transparent 100%);
  opacity: 0;
  transition: opacity 0.25s ease;
  pointer-events: none;
}

.detail-card:hover {
  transform: translateY(-2px);
  box-shadow: var(--shadow-card-hover);
}

.detail-card:hover::after {
  opacity: 1;
}

.detail-card-featured {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 18px 16px;
}

.detail-card-featured::before {
  height: 4px;
  background: linear-gradient(90deg, var(--brand-ember), var(--brand-spark), var(--brand-glow));
}

.detail-icon {
  width: 48px;
  height: 48px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(145deg, rgba(232, 124, 58, 0.2) 0%, rgba(184, 48, 0, 0.1) 100%);
  color: var(--brand-flame);
  margin-bottom: 4px;
}

.detail-icon.pr {
  background: linear-gradient(145deg, rgba(255, 212, 147, 0.15) 0%, rgba(232, 104, 48, 0.08) 100%);
  color: var(--brand-glow);
}

.detail-icon svg {
  width: 24px;
  height: 24px;
}

.detail-ring-wrap {
  position: relative;
  width: 80px;
  height: 80px;
  flex-shrink: 0;
}

.detail-ring {
  width: 100%;
  height: 100%;
  filter: drop-shadow(0 3px 10px rgba(232, 104, 48, 0.3));
}

.detail-ring-center {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}

.detail-ring-pct {
  font-size: 22px;
  font-weight: 900;
  color: var(--brand-glow);
  font-family: var(--font-numeric);
  line-height: 1;
  letter-spacing: -0.02em;
  text-shadow: 0 0 12px rgba(255, 212, 147, 0.3);
}

.detail-ring-unit {
  font-size: 10px;
  font-weight: 700;
  color: var(--text-muted);
}

.detail-card-info {
  display: grid;
  gap: 4px;
}

.label {
  margin: 0;
  font-size: 10px;
  letter-spacing: 0.1em;
  color: var(--text-muted);
  text-transform: uppercase;
}

.detail-card strong {
  font-size: clamp(24px, 4vw, 36px);
  font-weight: 800;
  color: var(--brand-glow);
  font-family: var(--font-numeric);
  line-height: 1;
  letter-spacing: -0.02em;
  text-shadow: 0 0 16px rgba(255, 212, 147, 0.2);
}

.detail-card small {
  font-size: 11px;
  color: var(--text-muted);
}

.next-step {
  margin-top: 18px;
  background: linear-gradient(145deg, #0d1520 0%, #080c14 100%);
  box-shadow: var(--shadow-card);
  padding: 18px;
  border-radius: var(--radius-lg);
  border: 1px solid rgba(61, 123, 191, 0.15);
  transition: box-shadow 0.2s ease;
  position: relative;
  overflow: hidden;
}

/* Metallic top left corner accent */
.next-step::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  width: 60px;
  height: 3px;
  background: linear-gradient(90deg, var(--brand-ember), transparent 100%);
  opacity: 0.6;
}

.next-step:hover {
  box-shadow: var(--shadow-card-hover);
}

.next-step-header {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 12px;
}

.next-step-header svg {
  width: 22px;
  height: 22px;
  color: var(--brand-flame);
}

.next-step h2 {
  margin: 0;
  font-size: 18px;
  font-weight: 700;
  color: var(--ink);
}

.progress-hint {
  margin: 0 0 14px;
  font-size: 13px;
  color: var(--text-secondary);
  line-height: 1.5;
}

.quick-adjust {
  border: 1px solid rgba(232, 124, 48, 0.12);
  background: linear-gradient(135deg, rgba(42, 26, 10, 0.6) 0%, rgba(26, 18, 8, 0.6) 100%);
  padding: 14px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  border-radius: var(--radius-md);
}

.adjust-row {
  display: flex;
  align-items: center;
  gap: 10px;
}

.adjust-label {
  font-size: 13px;
  color: var(--text-muted);
  font-weight: 600;
  min-width: 40px;
}

.adjust-value {
  font-size: 16px;
  font-weight: 700;
  color: var(--ink);
  font-family: var(--font-numeric);
  flex: 1;
}

.mini-actions {
  display: flex;
  gap: 6px;
}

.action-row {
  margin-top: 14px;
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}

.recent-list {
  margin-top: 18px;
  background: linear-gradient(145deg, #0d1520 0%, #080c14 100%);
  box-shadow: var(--shadow-card);
  padding: 18px;
  border-radius: var(--radius-lg);
  border: 1px solid rgba(61, 123, 191, 0.15);
}

.recent-list h2 {
  margin: 0;
  font-size: 18px;
  font-weight: 700;
  color: var(--ink);
}

.empty {
  margin: 12px 0 0;
  font-size: 13px;
  color: var(--text-muted);
}

.recent-list ul {
  margin: 12px 0 0;
  padding: 0;
  list-style: none;
  display: grid;
  gap: 10px;
}

.recent-list li {
  border: 1px solid rgba(232, 124, 48, 0.12);
  background: linear-gradient(135deg, rgba(42, 26, 10, 0.6) 0%, rgba(26, 18, 8, 0.6) 100%);
  padding: 12px 14px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
  font-size: 13px;
  border-radius: var(--radius-sm);
  transition: transform 0.15s ease;
}

.recent-list li:hover {
  transform: translateX(4px);
}

.log-time {
  color: var(--brand-flame);
  font-family: var(--font-numeric);
  font-weight: 700;
}

.log-detail {
  color: var(--ink);
  font-weight: 600;
}

.primary-btn,
.ghost-btn {
  font-family: inherit;
  cursor: pointer;
  padding: 12px 18px;
  border-radius: var(--radius-md);
  transition: all 0.25s cubic-bezier(0.34, 1.56, 0.64, 1);
  min-height: 48px;
  font-size: 14px;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
}

.primary-btn {
  flex: 1;
  background: linear-gradient(145deg, #ff6b35 0%, #e85a1b 40%, #c94000 100%);
  color: #fff;
  border: 1px solid rgba(255, 179, 128, 0.3);
  box-shadow: var(--shadow-btn), inset 0 1px 0 rgba(255,255,255,0.2);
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
  background: linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.2) 50%, transparent 100%);
  transition: left 0.5s ease;
}

.primary-btn:hover::before {
  left: 100%;
}

.primary-btn:hover {
  box-shadow: 0 8px 28px rgba(212, 72, 26, 0.5), inset 0 1px 0 rgba(255,255,255,0.25);
  transform: translateY(-2px);
}

.primary-btn:active {
  transform: translateY(2px) scale(0.96);
  box-shadow: 0 1px 4px rgba(212, 72, 26, 0.2), inset 0 3px 6px rgba(0,0,0,0.25);
  background: linear-gradient(145deg, var(--brand-ember) 0%, #8b2000 100%);
}

.primary-btn:focus-visible {
  outline: none;
  box-shadow: 0 0 0 3px rgba(255, 212, 147, 0.3), 0 8px 28px rgba(212, 72, 26, 0.5);
  transform: translateY(-2px);
}

.primary-btn svg {
  width: 18px;
  height: 18px;
}

.ghost-btn {
  background: rgba(61, 123, 191, 0.08);
  color: var(--brand-steel-light);
  border: 1.5px solid rgba(106, 176, 240, 0.35);
  box-shadow: none;
}

.ghost-btn.small {
  min-height: 44px;
  padding: 8px 14px;
  font-size: 13px;
}

.ghost-btn:hover {
  background: rgba(232, 124, 58, 0.12);
  color: var(--brand-glow);
  border-color: rgba(232, 124, 58, 0.5);
  transform: translateY(-1px);
  box-shadow: 0 4px 16px rgba(232, 104, 48, 0.15);
}

.ghost-btn:active {
  background: rgba(212, 72, 26, 0.08);
  transform: translateY(0);
}

.ghost-btn:focus-visible {
  outline: none;
  background: rgba(232, 124, 58, 0.2);
  border-color: var(--brand-glow);
  color: var(--brand-glow);
  box-shadow: 0 0 0 3px rgba(255, 212, 147, 0.2), 0 4px 16px rgba(232, 104, 48, 0.2);
  transform: translateY(-1px);
}

@media (max-width: 900px) {
  .detail-header {
    grid-template-columns: 1fr;
    padding: 16px 18px;
  }

  .header-center {
    justify-items: flex-start;
  }

  .detail-grid {
    grid-template-columns: 1fr;
  }

  .detail-card-featured {
    flex-direction: column;
    text-align: center;
  }
}

/* ===== Disabled Button States ===== */
.primary-btn:disabled,
.ghost-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
  pointer-events: none;
  transform: none !important;
  box-shadow: none !important;
}

.primary-btn:disabled {
  background: linear-gradient(145deg, #6b3a2a 0%, #4a2820 100%);
  color: rgba(255, 255, 255, 0.5);
}

.ghost-btn:disabled {
  background: rgba(255, 255, 255, 0.02);
  color: rgba(201, 122, 62, 0.45);
  border-color: rgba(232, 124, 58, 0.2);
}

/* ===== Skeleton Loading Animation ===== */
@keyframes skeletonShimmer {
  0% { background-position: -200% 0; }
  100% { background-position: 200% 0; }
}

.skeleton {
  background: linear-gradient(
    90deg,
    rgba(26, 18, 8, 0.6) 0%,
    rgba(42, 26, 10, 0.8) 25%,
    rgba(61, 38, 15, 0.6) 50%,
    rgba(42, 26, 10, 0.8) 75%,
    rgba(26, 18, 8, 0.6) 100%
  );
  background-size: 200% 100%;
  animation: skeletonShimmer 1.8s ease-in-out infinite;
  border-radius: var(--radius-sm);
}

.skeleton-card {
  background: linear-gradient(145deg, #1a1208 0%, #0d0905 100%);
  box-shadow: var(--shadow-card);
  padding: 18px 16px;
  border-radius: var(--radius-lg);
  border: 1px solid var(--line);
}

.skeleton-line {
  height: 14px;
  margin-bottom: 12px;
  border-radius: 6px;
}

.skeleton-line.short { width: 40%; }
.skeleton-line.medium { width: 65%; }
.skeleton-line.long { width: 85%; }
.skeleton-line.full { width: 100%; }

/* ===== Elder Context Bar ===== */
.elder-context-bar {
  display: flex;
  align-items: center;
  gap: 0;
  padding: 12px 18px;
  border-radius: 16px;
  background: linear-gradient(135deg, rgba(42, 26, 10, 0.95) 0%, rgba(20, 14, 8, 0.98) 100%);
  border: 1px solid rgba(232, 124, 48, 0.22);
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.4), 0 0 0 1px rgba(232, 104, 48, 0.08) inset;
  margin-bottom: 12px;
  flex-wrap: wrap;
  position: relative;
  overflow: hidden;
}

.elder-context-bar::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 2px;
  background: linear-gradient(90deg, var(--brand-ember), var(--brand-spark), var(--brand-glow), var(--brand-spark), var(--brand-ember));
}

.ctx-item {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 14px;
  flex: 1;
  min-width: 100px;
}

.ctx-icon {
  font-size: 14px;
  opacity: 0.75;
  flex-shrink: 0;
}

.ctx-label {
  font-size: 10px;
  font-weight: 700;
  color: var(--text-muted);
  text-transform: uppercase;
  letter-spacing: 0.08em;
  white-space: nowrap;
}

.ctx-value {
  font-size: 14px;
  font-weight: 800;
  color: var(--brand-glow);
  font-family: var(--font-numeric);
  white-space: nowrap;
}

.ctx-value small {
  font-size: 10px;
  font-weight: 600;
  color: var(--text-muted);
  margin-left: 2px;
}

.ctx-divider {
  width: 1px;
  height: 32px;
  background: rgba(232, 124, 48, 0.18);
  flex-shrink: 0;
}

/* ===== Breadcrumb Navigation ===== */
.breadcrumb-nav {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 10px;
  padding: 8px 12px;
  border-radius: 10px;
  background: rgba(61, 123, 191, 0.08);
  border: 1px solid rgba(61, 123, 191, 0.12);
  flex-wrap: wrap;
}

.breadcrumb-item {
  background: none;
  border: none;
  color: var(--brand-steel-light);
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  padding: 4px 8px;
  border-radius: 6px;
  transition: all 0.2s ease;
  font-family: inherit;
}

.breadcrumb-item:hover {
  background: rgba(61, 123, 191, 0.15);
  color: var(--ink);
}

.breadcrumb-sep {
  color: var(--text-muted);
  font-size: 14px;
}

.breadcrumb-current {
  font-size: 12px;
  font-weight: 700;
  color: var(--brand-glow);
  padding: 4px 8px;
}

/* ===== Newbie: Field Tooltips Bar ===== */
.field-tooltips-bar {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  padding: 10px 12px;
  margin-bottom: 12px;
  border-radius: 10px;
  background: rgba(61, 123, 191, 0.08);
  border: 1px solid rgba(61, 123, 191, 0.15);
}

.tooltip-item {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 10px;
  border-radius: 8px;
  background: rgba(26, 18, 8, 0.6);
  border: 1px solid rgba(232, 124, 58, 0.12);
  flex: 1;
  min-width: 120px;
}

.tooltip-icon {
  width: 18px;
  height: 18px;
  border-radius: 50%;
  background: rgba(232, 124, 58, 0.25);
  color: #ff7a3d;
  font-size: 11px;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: help;
  flex-shrink: 0;
}

.tooltip-label {
  font-size: 12px;
  font-weight: 700;
  color: #ffd493;
}

.tooltip-text {
  font-size: 11px;
  color: #8a9bbf;
  line-height: 1.3;
}

/* ===== Anxious: Loading Spinner (small) ===== */
.btn-spinner-sm {
  display: inline-block;
  width: 12px;
  height: 12px;
  border: 2px solid rgba(255, 255, 255, 0.3);
  border-top-color: #fff;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}
</style>
