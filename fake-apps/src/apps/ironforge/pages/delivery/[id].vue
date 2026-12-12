<template>
  <section class="delivery-page">
    <!-- Elder: Persistent training context state bar with units -->
    <div class="elder-context-bar">
      <div class="ctx-item">
        <span class="ctx-icon">&#9876;</span>
        <span class="ctx-label">Current Project</span>
        <span class="ctx-value">{{ workoutName }}</span>
      </div>
      <div class="ctx-divider" />
      <div class="ctx-item">
        <span class="ctx-icon">&#9889;</span>
        <span class="ctx-label">Weight</span>
        <span class="ctx-value">{{ store.session.weight }}<small>kg</small></span>
      </div>
      <div class="ctx-divider" />
      <div class="ctx-item">
        <span class="ctx-icon">&#128170;</span>
        <span class="ctx-label">Reps</span>
        <span class="ctx-value">{{ store.session.reps }}<small>reps/set</small></span>
      </div>
      <div class="ctx-divider" />
      <div class="ctx-item">
        <span class="ctx-icon">&#9203;</span>
        <span class="ctx-label">Progress</span>
        <span class="ctx-value">{{ store.session.completedSets }}/{{ store.session.setGoal }}<small>sets</small></span>
      </div>
      <div class="ctx-divider" />
      <div class="ctx-item">
        <span class="ctx-icon">&#128267;</span>
        <span class="ctx-label">Rest</span>
        <span class="ctx-value">{{ store.session.restDurationSec }}<small>sec</small></span>
      </div>
    </div>

    <!-- Newbie: Field tooltips bar -->
    <div class="field-tooltips-bar">
      <div class="tooltip-item">
        <span class="tooltip-icon" title="Weight explanation">?</span>
        <span class="tooltip-label">Weight</span>
        <span class="tooltip-text">Weight for this session (kg), including barbell + plates on both sides</span>
      </div>
      <div class="tooltip-item">
        <span class="tooltip-icon" title="Reps explanation">?</span>
        <span class="tooltip-label">Reps</span>
        <span class="tooltip-text">Reps per set (e.g., 8 = 1 complete lift up and down, done 8 times)</span>
      </div>
      <div class="tooltip-item">
        <span class="tooltip-icon" title="Sets explanation">?</span>
        <span class="tooltip-label">Sets</span>
        <span class="tooltip-text">One set = 1 complete rep cycle. Sets = number of cycles to complete</span>
      </div>
      <div class="tooltip-item">
        <span class="tooltip-icon" title="Rest explanation">?</span>
        <span class="tooltip-label">Rest</span>
        <span class="tooltip-text">Rest between sets, 90-180 sec recommended for heavy lifts</span>
      </div>
    </div>

    <!-- Breadcrumb navigation -->
    <nav aria-label="Page navigation" class="breadcrumb-nav">
      <button class="breadcrumb-item" type="button" @click="goProjects">Project List</button>
      <span class="breadcrumb-sep">›</span>
      <button class="breadcrumb-item" type="button" @click="goProjectDetail">{{ workoutName }}</button>
      <span class="breadcrumb-sep">›</span>
      <span class="breadcrumb-current">Training Log</span>
    </nav>

    <header class="delivery-header">
      <button class="icon-btn" data-testid="ironforge-nav-dashboard" type="button" @click="goProjects">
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
      <div class="title-box">
        <div class="context-indicator">
          <span class="context-dot" />
          <span>Recording</span>
        </div>
        <h1>Training Log</h1>
        <p class="workout-name">{{ workoutName }}</p>
      </div>
      <div class="head-actions">
        <button class="icon-btn" data-testid="ironforge-nav-project-detail" type="button" @click="goProjectDetail">
          <svg
            fill="none"
            stroke="currentColor"
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="2"
            viewBox="0 0 24 24"
          >
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
            <polyline points="14 2 14 8 20 8" />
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

    <section class="stage-board">
      <article class="stage-card stage-card-progress">
        <div class="progress-ring-wrap">
          <svg class="stage-ring" viewBox="0 0 100 100">
            <!-- Metallic background ring -->
            <circle
              cx="50"
              cy="50"
              fill="none"
              r="44"
              stroke="#2a1a0a"
              stroke-width="10"
            />
            <!-- Metallic sheen inner ring -->
            <circle
              cx="50"
              cy="50"
              fill="none"
              opacity="0.4"
              r="44"
              stroke="url(#stageRingSheen)"
              stroke-width="2"
            />
            <!-- Active progress ring -->
            <circle
              cx="50"
              cy="50"
              fill="none"
              r="44"
              stroke="url(#stageRingGrad)"
              :stroke-dasharray="`${Math.min(100, deliveryProgress * 2.77)} 276`"
              stroke-linecap="round"
              stroke-width="10"
              transform="rotate(-90 50 50)"
            />
            <defs>
              <linearGradient
                id="stageRingGrad"
                x1="0%"
                x2="100%"
                y1="0%"
                y2="0%"
              >
                <stop offset="0%" stop-color="#b83000" />
                <stop offset="40%" stop-color="#e86830" />
                <stop offset="70%" stop-color="#ffd493" />
                <stop offset="100%" stop-color="#e86830" />
              </linearGradient>
              <linearGradient
                id="stageRingSheen"
                x1="0%"
                x2="100%"
                y1="0%"
                y2="100%"
              >
                <stop offset="0%" stop-color="#ffd493" stop-opacity="0.5" />
                <stop offset="100%" stop-color="#e86830" stop-opacity="0.3" />
              </linearGradient>
            </defs>
          </svg>
          <div class="stage-ring-center">
            <span class="stage-ring-value">{{ store.session.completedSets }}</span>
            <span class="stage-ring-unit">/ {{ store.session.setGoal }} sets</span>
          </div>
          <div class="stage-spark-row">
            <div class="s-spark ss-1" />
            <div class="s-spark ss-2" />
            <div class="s-spark ss-3" />
          </div>
        </div>
        <p class="progress-label">Completion Progress</p>
        <span class="field-hint">Sets completed</span>
      </article>
      <article class="stage-card">
        <p>Current Weight <span class="field-hint-inline" title="Total barbell/dumbbell weight including bar (~20kg) + plates on both sides">?</span></p>
        <strong data-testid="ironforge-current-weight">{{ store.session.weight }}</strong>
        <small>kg</small>
        <span class="field-hint">Last: {{ store.activeWorkout?.lastLoggedWeight || store.activeWorkout?.defaultWeight || 0 }}kg</span>
      </article>
      <article class="stage-card">
        <p>Reps <span class="field-hint-inline" title="Reps per set. Lift up + put down = 1 rep">?</span></p>
        <strong>{{ store.session.reps }}</strong>
        <small>reps/set</small>
        <span class="field-hint">Target {{ store.session.setGoal }} sets</span>
      </article>
      <article class="stage-card">
        <p>Rest Duration <span class="field-hint-inline" title="Rest between sets in seconds, 90-180 sec recommended for heavy lifts">?</span></p>
        <div class="rest-display">
          <button class="rest-step-btn" :disabled="adjustingRest" type="button" @click="handleRestAdjust(-15)">−</button>
          <div class="rest-value">
            <strong>{{ restDuration }}</strong>
            <span>sec</span>
          </div>
          <button class="rest-step-btn" :disabled="adjustingRest" type="button" @click="handleRestAdjust(15)">+</button>
        </div>
      </article>
    </section>

    <section class="control-grid">
      <article class="control-card">
        <h2>Weight / kg</h2>
        <div class="button-row">
          <button
            class="pad-btn"
            data-testid="ironforge-weight-minus"
            :disabled="adjustingWeight"
            type="button"
            @click="handleWeightAdjust(-2.5)"
          >
            <span v-if="adjustingWeight" class="btn-spinner-sm" />
            <span v-else class="pad-main">−2.5</span>
          </button>
          <div class="ctrl-display">
            <strong>{{ store.session.weight }}</strong>
            <small>kg</small>
          </div>
          <button
            class="pad-btn"
            data-testid="ironforge-weight-plus"
            :disabled="adjustingWeight"
            type="button"
            @click="handleWeightAdjust(2.5)"
          >
            <span v-if="adjustingWeight" class="btn-spinner-sm" />
            <span v-else class="pad-main">+2.5</span>
          </button>
        </div>
        <div class="quick-row">
          <button class="quick-btn" :disabled="adjustingWeight" type="button" @click="handleWeightAdjust(-5)"><span v-if="adjustingWeight" class="btn-spinner-sm" />-5</button>
          <button class="quick-btn" :disabled="adjustingWeight" type="button" @click="handleWeightAdjust(5)"><span v-if="adjustingWeight" class="btn-spinner-sm" />+5</button>
        </div>
      </article>
      <article class="control-card">
        <h2>Reps</h2>
        <div class="button-row">
          <button
            class="pad-btn"
            data-testid="ironforge-reps-minus"
            :disabled="adjustingReps"
            type="button"
            @click="handleRepsAdjust(-1)"
          >
            <span v-if="adjustingReps" class="btn-spinner-sm" />
            <span v-else class="pad-main">−1</span>
          </button>
          <div class="ctrl-display">
            <strong>{{ store.session.reps }}</strong>
            <small>reps/set</small>
          </div>
          <button
            class="pad-btn"
            data-testid="ironforge-reps-plus"
            :disabled="adjustingReps"
            type="button"
            @click="handleRepsAdjust(1)"
          >
            <span v-if="adjustingReps" class="btn-spinner-sm" />
            <span v-else class="pad-main">+1</span>
          </button>
        </div>
        <div class="quick-row">
          <button class="quick-btn" :disabled="adjustingReps" type="button" @click="handleRepsAdjust(-5)"><span v-if="adjustingReps" class="btn-spinner-sm" />-5</button>
          <button class="quick-btn" :disabled="adjustingReps" type="button" @click="handleRepsAdjust(5)"><span v-if="adjustingReps" class="btn-spinner-sm" />+5</button>
        </div>
      </article>
    </section>

    <section class="action-area">
      <button
        class="primary-btn"
        data-testid="ironforge-complete-set"
        :disabled="completingSet"
        type="button"
        @click="handleCompleteSet"
      >
        <svg
          v-if="!completingSet"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          viewBox="0 0 20 20"
        >
          <path d="M10 2v8M6 6l4 4 4-4M4 18h12" />
        </svg>
        <span v-if="completingSet" class="btn-spinner" />
        {{ completingSet ? 'Recording...' : `Log Set ${store.session.completedSets + 1}` }}
      </button>
      <button class="ghost-btn" data-testid="ironforge-nav-projects" type="button" @click="goProjects">
        Back to Project List
      </button>
    </section>

    <section v-if="deliveryComplete" class="complete-card">
      <h2>{{ workoutName }} has reached today's goal</h2>
      <p>You can view today's logs on the history page, or go back to project list to continue with other exercises.</p>
      <div class="action-row">
        <button class="primary-btn" type="button" @click="goHistory">Go to History</button>
        <button class="ghost-btn" type="button" @click="goProjects">Continue Other Projects</button>
      </div>
    </section>

    <section class="feed-card">
      <h2>Recent Logs for This Project</h2>
      <p v-if="logs.length === 0" class="empty">No logs yet. They will appear here after completing training sets.</p>
      <ul v-else>
        <li v-for="log in logs" :key="log.id">
          <div class="log-time">{{ formatTime(log.at) }}</div>
          <div class="log-detail">{{ log.weight }} kg × {{ log.reps }} reps · Set {{ log.setIndex }}</div>
          <em v-if="log.note">{{ log.note }}</em>
        </li>
      </ul>
    </section>

    <!-- Toast Notification -->
    <div v-if="toastText" class="ironforge-toast" :class="toastClass">
      <span>{{ toastText }}</span>
    </div>

    <div v-if="store.session.restActive" class="rest-overlay" data-testid="ironforge-rest-overlay">
      <div class="rest-box">
        <div class="rest-icon">
          <svg fill="none" viewBox="0 0 48 48">
            <circle
              cx="24"
              cy="24"
              opacity="0.3"
              r="20"
              stroke="currentColor"
              stroke-width="3"
            />
            <circle
              cx="24"
              cy="24"
              r="20"
              stroke="currentColor"
              :stroke-dasharray="`${(90 - store.session.restSeconds) / 90 * 126} 126`"
              stroke-linecap="round"
              stroke-width="3"
              transform="rotate(-90 24 24)"
            />
          </svg>
        </div>
        <p>Rest Countdown</p>
        <strong>{{ store.session.restSeconds }}</strong>
        <span>sec</span>
        <button class="ghost-btn" data-testid="ironforge-skip-rest" type="button" @click="handleSkipRest">
          Skip Rest
        </button>
      </div>
    </div>
    <IronforgeBottomNav />
  </section>
</template>

<script setup>
  import { computed, onMounted, ref, watch } from 'vue'
  import { useRoute, useRouter } from 'vue-router'
  import IronforgeBottomNav from '@/apps/ironforge/components/IronforgeBottomNav.vue'
  import { useIronforgeStore } from '@/apps/ironforge/stores/ironforge'
  import { eventBus } from '@/shared/controller'

  const route = useRoute()
  const router = useRouter()
  const store = useIronforgeStore()
  const restDuration = ref(90)
  const completingSet = ref(false)
  const toastText = ref('')
  const toastClass = ref('')
  let toastTimer = null

  // Anxious: Loading states for button protection
  const adjustingWeight = ref(false)
  const adjustingReps = ref(false)
  const adjustingRest = ref(false)

  let weightTimer = null
  let repsTimer = null
  let restTimer = null

  function showToast (message, type = 'success', duration = 2500) {
    if (toastTimer) clearTimeout(toastTimer)
    toastText.value = message
    toastClass.value = `toast-${type}`
    toastTimer = setTimeout(() => {
      toastText.value = ''
    }, duration)
  }

  // Anxious: Weight adjust with loading state
  function handleWeightAdjust (delta) {
    if (adjustingWeight.value) return
    adjustingWeight.value = true
    store.adjustWeight(delta)
    clearTimeout(weightTimer)
    weightTimer = setTimeout(() => {
      adjustingWeight.value = false
    }, 300)
  }

  // Anxious: Reps adjust with loading state
  function handleRepsAdjust (delta) {
    if (adjustingReps.value) return
    adjustingReps.value = true
    store.adjustReps(delta)
    clearTimeout(repsTimer)
    repsTimer = setTimeout(() => {
      adjustingReps.value = false
    }, 300)
  }

  // Anxious: Rest adjust with loading state
  function handleRestAdjust (delta) {
    if (adjustingRest.value) return
    adjustingRest.value = true
    restDuration.value = Math.max(30, Math.min(240, restDuration.value + delta))
    store.setRestDuration(restDuration.value)
    clearTimeout(restTimer)
    restTimer = setTimeout(() => {
      adjustingRest.value = false
    }, 300)
  }

  async function handleCompleteSet () {
    if (completingSet.value) return
    completingSet.value = true
    try {
      await new Promise(resolve => setTimeout(resolve, 300))
      const ok = store.completeSet()
      if (!ok) {
        showToast('Please wait a moment before logging the next set', 'info')
      }
    } finally {
      completingSet.value = false
    }
  }

  function handleSkipRest () {
    const ok = store.skipRest()
    if (!ok) {
      showToast('No rest in progress', 'info')
    }
  }

  const workoutId = computed(() => String(route.params.id || ''))
  const workoutName = computed(() => store.activeWorkout?.name || 'Project')
  const logs = computed(() => store.sessionLogs.filter(log => log.workoutId === workoutId.value).slice(0, 8))
  const deliveryComplete = computed(() => Number(store.session.completedSets || 0) >= Number(store.session.setGoal || 0))
  const deliveryProgress = computed(() => {
    const goal = Math.max(1, Number(store.session.setGoal || 1))
    const done = Math.max(0, Number(store.session.completedSets || 0))
    return Math.min(100, Math.round((done / goal) * 100))
  })

  onMounted(async () => {
    await (store.sessionActive ? store.bootstrap() : store.startSession())
    if (!selectWorkout(workoutId.value)) return
    restDuration.value = Number(store.session.restDurationSec || 90)
    store.markLoggerViewed()
  })

  onBeforeRouteLeave(to => {
    if (!String(to.path || '').startsWith('/apps/ironforge')) {
      store.endSession()
    }
  })

  watch(
    () => route.params.id,
    id => {
      selectWorkout(String(id || ''))
      restDuration.value = Number(store.session.restDurationSec || 90)
    },
  )

  // Watch validation messages and show as toasts
  watch(
    () => store.validationMessage,
    msg => {
      if (!msg) return
      if (msg.includes('Personal Record') || msg.includes('PR')) {
        showToast(msg, 'pr')
      } else if (msg.includes('Complete')) {
        showToast(msg, 'success')
      } else {
        showToast(msg, 'info')
      }
    },
  )

  // Listen for PR events
  onMounted(() => {
    eventBus.on('apps:ironforge:new_pr', ({ personalBest }) => {
      showToast(`🎉 New Record! ${personalBest}kg`, 'pr', 3500)
    })
  })

  function selectWorkout (id) {
    const fallback = id || store.session.workoutId || store.workouts[0]?.id || ''
    if (!fallback || !store.openLogger(fallback)) {
      router.replace('/apps/ironforge')
      return false
    }
    return true
  }

  function goProjects () {
    router.push('/apps/ironforge')
  }

  function goProjectDetail () {
    const id = store.session.workoutId || workoutId.value
    if (!id) {
      goProjects()
      return
    }
    router.push(`/apps/ironforge/project/${id}`)
  }

  function goHistory () {
    const id = store.session.workoutId || workoutId.value
    if (!id) {
      router.push('/apps/ironforge/history')
      return
    }
    router.push(`/apps/ironforge/history?project=${id}`)
  }

  function formatTime (ts) {
    if (!ts) return '--:--'
    return new Date(ts).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false })
  }
</script>

<style scoped>
.delivery-page {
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
  --forge-glow: rgba(232, 90, 27, 0.3);
  --text-secondary: #8a9bbf;
  --text-muted: #5a6a8a;
  --text-on-dark: #f0f4ff;
  --font-numeric: 'SF Mono', 'Roboto Mono', 'Consolas', monospace;
  --radius-sm: 8px;
  --radius-md: 12px;
  --radius-lg: 16px;
  --radius-xl: 20px;
  --shadow-card: 0 4px 24px rgba(0, 0, 0, 0.6), 0 2px 12px rgba(61, 123, 191, 0.06);
  --shadow-card-hover: 0 12px 40px rgba(0, 0, 0, 0.7), 0 4px 16px rgba(232, 90, 27, 0.15);
  --shadow-btn: 0 8px 32px rgba(232, 90, 27, 0.5);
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

.delivery-header {
  background: linear-gradient(160deg, #0a0f1a 0%, #0d1520 40%, #0a1018 100%);
  border: 1px solid rgba(61, 123, 191, 0.3);
  box-shadow: 0 8px 40px rgba(0, 0, 0, 0.7), 0 2px 12px rgba(61, 123, 191, 0.1);
  padding: 14px 18px;
  display: grid;
  grid-template-columns: auto 1fr auto;
  gap: 12px;
  align-items: center;
  border-radius: var(--radius-xl);
  position: relative;
  overflow: hidden;
}

.delivery-header::before {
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

.title-box {
  display: grid;
  justify-items: center;
  gap: 4px;
  position: relative;
  z-index: 1;
}

.context-indicator {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  border-radius: 20px;
  background: rgba(232, 104, 48, 0.18);
  border: 1px solid rgba(232, 104, 48, 0.3);
  font-size: 10px;
  font-weight: 700;
  color: #ffaa80;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  margin-bottom: 4px;
}

.context-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #ff6b35;
  box-shadow: 0 0 6px 2px rgba(255, 107, 53, 0.5);
  animation: dotPulse 1.5s ease-in-out infinite;
}

@keyframes dotPulse {
  0%, 100% { opacity: 1; transform: scale(1); }
  50% { opacity: 0.6; transform: scale(0.8); }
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

.workout-name {
  margin: 0;
  font-size: 12px;
  color: var(--brand-spark);
  letter-spacing: 0.04em;
  position: relative;
  z-index: 1;
  text-shadow: 0 0 10px rgba(232, 124, 48, 0.4);
}

.head-actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 8px;
  position: relative;
  z-index: 1;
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

.stage-board {
  margin-top: 18px;
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 14px;
}

.stage-card {
  background: linear-gradient(145deg, #0d1520 0%, #080c14 100%);
  box-shadow: var(--shadow-card);
  padding: 16px 14px;
  display: grid;
  gap: 4px;
  border-radius: var(--radius-lg);
  border: 1px solid rgba(61, 123, 191, 0.15);
  position: relative;
  overflow: hidden;
  transition: transform 0.2s ease, box-shadow 0.2s ease;
}

.stage-card-progress {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 14px;
}

.progress-ring-wrap {
  position: relative;
  width: 110px;
  height: 110px;
  flex-shrink: 0;
}

.stage-ring {
  width: 100%;
  height: 100%;
  filter: drop-shadow(0 6px 20px rgba(232, 104, 48, 0.45)) drop-shadow(0 2px 6px rgba(0, 0, 0, 0.4));
}

.stage-ring-center {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2px;
}

.stage-ring-value {
  font-size: 32px;
  font-weight: 900;
  color: var(--brand-glow);
  font-family: var(--font-numeric);
  line-height: 1;
  letter-spacing: -0.02em;
  text-shadow: 0 0 16px rgba(255, 212, 147, 0.4);
}

.stage-ring-unit {
  font-size: 14px;
  font-weight: 700;
  color: var(--text-muted);
  font-family: var(--font-numeric);
}

.stage-spark-row {
  position: absolute;
  top: 8px;
  right: 8px;
  display: flex;
  gap: 5px;
}

.s-spark {
  width: 4px;
  height: 4px;
  border-radius: 50%;
  background: var(--brand-spark);
  box-shadow: 0 0 5px 2px rgba(232, 104, 48, 0.5);
  animation: sSparkPulse 1.8s ease-in-out infinite;
}

.ss-1 { animation-delay: 0s; }
.ss-2 { animation-delay: 0.6s; }
.ss-3 { animation-delay: 1.2s; }

@keyframes sSparkPulse {
  0%, 100% { opacity: 0.2; transform: scale(0.5); }
  40% { opacity: 1; transform: scale(1.2); }
  60% { opacity: 0.6; transform: scale(0.9); }
}

.progress-label {
  margin: 8px 0 0;
  font-size: 10px;
  letter-spacing: 0.1em;
  color: var(--text-muted);
  text-transform: uppercase;
  text-align: center;
}

.stage-card::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 3px;
  background: linear-gradient(90deg, var(--brand-ember), var(--brand-spark), var(--brand-glow));
}

/* Metallic right edge accent */
.stage-card::after {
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

.stage-card:hover {
  transform: translateY(-2px);
  box-shadow: var(--shadow-card-hover);
}

.stage-card:hover::after {
  opacity: 1;
}

.stage-card p {
  margin: 0;
  font-size: 10px;
  letter-spacing: 0.1em;
  color: var(--text-muted);
  text-transform: uppercase;
}

.stage-card strong {
  font-size: clamp(24px, 3.5vw, 36px);
  font-weight: 900;
  color: var(--brand-glow);
  font-family: var(--font-numeric);
  line-height: 1;
  letter-spacing: -0.02em;
  text-shadow: 0 0 16px rgba(255, 212, 147, 0.3);
}

.stage-card small {
  font-size: 11px;
  color: var(--text-muted);
  font-weight: 600;
}

.rest-display {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 4px;
}

.rest-step-btn {
  width: 32px;
  height: 32px;
  border-radius: 8px;
  border: 1.5px solid rgba(232, 124, 58, 0.3);
  background: rgba(255, 255, 255, 0.04);
  color: var(--brand-spark);
  font-size: 18px;
  font-weight: 700;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s ease;
  line-height: 1;
  position: relative;
  overflow: hidden;
}

/* Metallic sheen */
.rest-step-btn::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 50%;
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.08) 0%, transparent 100%);
  pointer-events: none;
}

.rest-step-btn:hover {
  background: rgba(232, 124, 58, 0.15);
  border-color: rgba(232, 124, 58, 0.55);
  color: var(--brand-glow);
  transform: scale(1.05);
}

.rest-step-btn:active {
  transform: scale(0.95);
}

.rest-step-btn:focus-visible {
  outline: none;
  background: rgba(232, 124, 58, 0.2);
  border-color: var(--brand-glow);
  color: var(--brand-glow);
  box-shadow: 0 0 0 3px rgba(255, 212, 147, 0.2);
  transform: scale(1.05);
}

.rest-value {
  display: flex;
  align-items: baseline;
  gap: 3px;
}

.rest-value strong {
  font-size: 22px;
  font-weight: 800;
  color: var(--brand-glow);
  font-family: var(--font-numeric);
  text-shadow: 0 0 12px rgba(255, 212, 147, 0.3);
}

.rest-value span {
  font-size: 12px;
  color: var(--text-muted);
  font-weight: 600;
}

.control-grid {
  margin-top: 18px;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
}

.control-card {
  background: linear-gradient(145deg, #0d1520 0%, #080c14 100%);
  box-shadow: var(--shadow-card);
  padding: 18px;
  border-radius: var(--radius-lg);
  border: 1px solid rgba(61, 123, 191, 0.15);
  transition: box-shadow 0.2s ease, transform 0.2s ease;
  position: relative;
  overflow: hidden;
}

.control-card:hover {
  box-shadow: var(--shadow-card-hover);
  transform: translateY(-2px);
}

/* Metallic top edge accent */
.control-card::after {
  content: '';
  position: absolute;
  top: 0;
  left: 12px;
  right: 12px;
  height: 2px;
  background: linear-gradient(90deg, transparent 0%, rgba(255, 212, 147, 0.2) 50%, transparent 100%);
  opacity: 0;
  transition: opacity 0.25s ease;
  pointer-events: none;
}

.control-card:hover::after {
  opacity: 1;
}

.control-card h2 {
  margin: 0 0 14px;
  font-size: 13px;
  letter-spacing: 0.1em;
  color: var(--text-muted);
  text-transform: uppercase;
  font-weight: 700;
}

.button-row {
  display: flex;
  align-items: center;
  gap: 10px;
}

.ctrl-display {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
}

.ctrl-display strong {
  font-size: clamp(28px, 4vw, 40px);
  font-weight: 900;
  color: var(--ink);
  font-family: var(--font-numeric);
  line-height: 1;
  letter-spacing: -0.02em;
}

.ctrl-display small {
  font-size: 12px;
  color: var(--text-muted);
  font-weight: 600;
}

.pad-btn {
  width: 56px;
  height: 56px;
  min-width: 44px;
  min-height: 44px;
  border-radius: var(--radius-md);
  background: linear-gradient(145deg, #2a1a0a 0%, #1a1208 100%);
  color: var(--ink);
  border: 2px solid rgba(232, 124, 58, 0.25);
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s ease;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.3), inset 0 1px 0 rgba(255, 255, 255, 0.05);
  flex-shrink: 0;
  position: relative;
  overflow: hidden;
}

/* Metallic sheen on pad buttons */
.pad-btn::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 50%;
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.08) 0%, transparent 100%);
  pointer-events: none;
}

.pad-btn:hover {
  background: linear-gradient(145deg, rgba(232, 124, 58, 0.2) 0%, rgba(184, 48, 0, 0.15) 100%);
  color: var(--brand-glow);
  border-color: var(--brand-spark);
  transform: translateY(-2px);
  box-shadow: 0 4px 16px rgba(232, 104, 48, 0.25), inset 0 1px 0 rgba(255, 255, 255, 0.1);
}

.pad-btn:active {
  background: rgba(212, 72, 26, 0.15);
  transform: translateY(0) scale(0.96);
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.3);
}

.pad-btn:focus-visible {
  outline: none;
  background: linear-gradient(145deg, rgba(232, 124, 58, 0.25) 0%, rgba(184, 48, 0, 0.2) 100%);
  color: var(--brand-glow);
  border-color: var(--brand-glow);
  box-shadow: 0 0 0 3px rgba(255, 212, 147, 0.2), 0 4px 16px rgba(232, 104, 48, 0.3);
  transform: translateY(-2px);
}

.pad-main {
  font-size: 16px;
  font-weight: 800;
  font-family: var(--font-numeric);
}

.quick-row {
  display: flex;
  gap: 8px;
  margin-top: 10px;
}

.quick-btn {
  flex: 1;
  border: 1.5px solid rgba(232, 124, 58, 0.25);
  background: rgba(255, 255, 255, 0.03);
  color: var(--brand-spark);
  font-family: inherit;
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
  padding: 10px 14px;
  border-radius: var(--radius-sm);
  transition: all 0.2s ease;
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 44px;
  position: relative;
  overflow: hidden;
}

/* Metallic top sheen */
.quick-btn::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 50%;
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.06) 0%, transparent 100%);
  pointer-events: none;
}

.quick-btn:hover {
  background: rgba(232, 124, 58, 0.12);
  color: var(--brand-glow);
  border-color: rgba(232, 124, 58, 0.5);
  transform: translateY(-1px);
}

.quick-btn:active {
  background: rgba(212, 72, 26, 0.1);
  transform: translateY(0) scale(0.97);
}

.quick-btn:focus-visible {
  outline: none;
  background: rgba(232, 124, 58, 0.2);
  border-color: var(--brand-glow);
  color: var(--brand-glow);
  box-shadow: 0 0 0 3px rgba(255, 212, 147, 0.2);
}

.action-area {
  margin-top: 18px;
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}

.primary-btn,
.ghost-btn {
  font-family: inherit;
  cursor: pointer;
  padding: 14px 24px;
  border-radius: var(--radius-md);
  transition: all 0.25s cubic-bezier(0.34, 1.56, 0.64, 1);
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-height: 52px;
  font-size: 15px;
}

.primary-btn {
  flex: 1;
  background: linear-gradient(145deg, #ff6b35 0%, #e85a1b 40%, #c94000 100%);
  color: #fff;
  border: 1px solid rgba(255, 179, 128, 0.3);
  box-shadow: var(--shadow-btn), inset 0 1px 0 rgba(255,255,255,0.25);
  position: relative;
  overflow: hidden;
}

/* Metallic top sheen */
.primary-btn::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 50%;
  background: linear-gradient(180deg, rgba(255,255,255,0.2) 0%, transparent 100%);
  pointer-events: none;
}

/* Shine sweep animation */
.primary-btn::after {
  content: '';
  position: absolute;
  top: 0;
  left: -100%;
  width: 100%;
  height: 100%;
  background: linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.25) 50%, transparent 100%);
  transition: left 0.5s ease;
}

.primary-btn:hover::after {
  left: 100%;
}

.primary-btn:hover {
  box-shadow: 0 12px 40px rgba(255, 107, 53, 0.65), 0 4px 12px rgba(0,0,0,0.2), inset 0 1px 0 rgba(255,255,255,0.3);
  transform: translateY(-3px);
}

.primary-btn:active {
  transform: translateY(2px) scale(0.96);
  box-shadow: 0 2px 8px rgba(184, 48, 0, 0.3), inset 0 3px 8px rgba(0,0,0,0.3);
  background: linear-gradient(145deg, #b83000 0%, #8b2000 100%);
}

.primary-btn:focus-visible {
  outline: none;
  box-shadow: 0 0 0 4px rgba(255, 212, 147, 0.4), 0 12px 40px rgba(255, 107, 53, 0.65);
  transform: translateY(-3px);
}

.primary-btn svg {
  width: 20px;
  height: 20px;
}

.ghost-btn {
  background: rgba(61, 123, 191, 0.08);
  color: var(--brand-steel-light);
  border: 1.5px solid rgba(106, 176, 240, 0.35);
  box-shadow: none;
  position: relative;
  overflow: hidden;
}

/* Subtle top sheen */
.ghost-btn::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 50%;
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.08) 0%, transparent 100%);
  pointer-events: none;
}

.ghost-btn:hover {
  background: rgba(74, 144, 217, 0.15);
  color: #fff;
  border-color: var(--brand-steel);
  transform: translateY(-2px);
  box-shadow: 0 6px 20px rgba(74, 144, 217, 0.2);
}

.ghost-btn:active {
  transform: translateY(0) scale(0.98);
}

.ghost-btn:focus-visible {
  outline: none;
  background: rgba(74, 144, 217, 0.2);
  border-color: var(--brand-glow);
  color: var(--brand-glow);
  box-shadow: 0 0 0 3px rgba(255, 212, 147, 0.25), 0 6px 20px rgba(74, 144, 217, 0.25);
  transform: translateY(-2px);
}

.complete-card,
.feed-card {
  margin-top: 18px;
  background: linear-gradient(145deg, #0d1520 0%, #080c14 100%);
  box-shadow: var(--shadow-card);
  padding: 18px;
  border-radius: var(--radius-lg);
  border: 1px solid rgba(61, 123, 191, 0.15);
}

.complete-card h2,
.feed-card h2 {
  margin: 0;
  font-size: 18px;
  font-weight: 700;
  color: var(--ink);
}

.complete-card p {
  margin: 8px 0 0;
  font-size: 13px;
  color: var(--text-secondary);
}

.feed-card ul {
  margin: 12px 0 0;
  padding: 0;
  list-style: none;
  display: grid;
  gap: 10px;
}

.feed-card li {
  border: 1px solid rgba(232, 124, 48, 0.12);
  background: linear-gradient(135deg, rgba(42, 26, 10, 0.8) 0%, rgba(26, 18, 8, 0.8) 100%);
  padding: 12px 14px;
  display: grid;
  gap: 4px;
  font-size: 13px;
  border-radius: var(--radius-sm);
  transition: transform 0.15s ease, box-shadow 0.15s ease;
}

.feed-card li:hover {
  transform: translateX(4px);
  box-shadow: 0 2px 12px rgba(232, 104, 48, 0.15);
}

.log-time {
  color: var(--brand-flame);
  font-family: var(--font-numeric);
  font-weight: 700;
  font-size: 13px;
}

.log-detail {
  color: var(--ink);
  font-weight: 600;
}

.feed-card em {
  font-style: normal;
  font-size: 12px;
  color: var(--text-muted);
}

.empty {
  margin: 12px 0 0;
  font-size: 13px;
  color: var(--text-muted);
}

.action-row {
  margin-top: 14px;
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}

.rest-overlay {
  position: fixed;
  inset: 0;
  background: rgba(13, 9, 5, 0.85);
  display: grid;
  place-items: center;
  z-index: 50;
  backdrop-filter: blur(8px);
}

.rest-box {
  background: linear-gradient(145deg, #0d1520 0%, #080c14 100%);
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.6), 0 0 40px rgba(61, 123, 191, 0.1);
  padding: 32px 36px;
  min-width: 260px;
  text-align: center;
  display: grid;
  gap: 12px;
  border-radius: var(--radius-xl);
  border: 1px solid rgba(61, 123, 191, 0.3);
  position: relative;
  overflow: hidden;
}

.rest-box::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 4px;
  background: linear-gradient(90deg, var(--brand-steel), var(--brand-flame), var(--brand-glow), var(--brand-flame), var(--brand-steel));
  background-size: 200% 100%;
  animation: shimmer 2s ease-in-out infinite;
}

.rest-icon {
  width: 80px;
  height: 80px;
  margin: 0 auto;
  color: var(--brand-flame);
}

.rest-icon svg {
  width: 100%;
  height: 100%;
}

.rest-box p {
  margin: 0;
  font-size: 14px;
  color: var(--text-secondary);
  letter-spacing: 0.04em;
}

.rest-box strong {
  font-size: 64px;
  line-height: 1;
  font-weight: 900;
  color: var(--brand-glow);
  font-family: var(--font-numeric);
  text-shadow: 0 0 30px rgba(255, 212, 147, 0.3);
  letter-spacing: -0.02em;
}

.rest-box > span {
  font-size: 16px;
  color: var(--text-muted);
  font-weight: 600;
  margin-top: -8px;
}

@media (max-width: 980px) {
  .delivery-header {
    grid-template-columns: 1fr;
    padding: 16px 18px;
  }

  .title-box {
    justify-items: flex-start;
  }

  .head-actions {
    justify-content: flex-start;
  }

  .stage-board {
    grid-template-columns: repeat(2, 1fr);
  }

  .control-grid {
    grid-template-columns: 1fr;
  }
}

/* ===== Button Spinner ===== */
.btn-spinner {
  display: inline-block;
  width: 16px;
  height: 16px;
  border: 2px solid rgba(255, 255, 255, 0.3);
  border-top-color: #fff;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
  margin-right: 6px;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

/* ===== Disabled Button States ===== */
.primary-btn:disabled,
.ghost-btn:disabled,
.pad-btn:disabled,
.quick-btn:disabled,
.rest-step-btn:disabled {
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

.ghost-btn:disabled,
.quick-btn:disabled {
  background: rgba(255, 255, 255, 0.02);
  color: rgba(201, 122, 62, 0.45);
  border-color: rgba(232, 124, 58, 0.2);
}

.pad-btn:disabled,
.rest-step-btn:disabled {
  background: rgba(26, 18, 8, 0.4);
  color: rgba(247, 233, 191, 0.3);
  border-color: rgba(232, 124, 58, 0.15);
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
  padding: 18px;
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

.skeleton-ring {
  width: 110px;
  height: 110px;
  border-radius: 50%;
}

.skeleton-btn {
  height: 52px;
  border-radius: var(--radius-md);
  min-width: 120px;
}

/* ===== Toast Notification ===== */
.ironforge-toast {
  position: fixed;
  top: 80px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 9999;
  padding: 12px 24px;
  border-radius: var(--radius-md);
  font-size: 14px;
  font-weight: 600;
  animation: toastSlideIn 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.4);
  text-align: center;
  max-width: 90vw;
}

.toast-success {
  background: linear-gradient(145deg, #e86830 0%, #c94000 100%);
  color: #fff;
  border: 1px solid rgba(255, 179, 128, 0.3);
}

.toast-pr {
  background: linear-gradient(145deg, #ffd493 0%, #e86830 50%, #c94000 100%);
  color: #1a1208;
  border: 1px solid rgba(255, 212, 147, 0.5);
}

.toast-info {
  background: linear-gradient(145deg, #3d7bbf 0%, #2a5a8c 100%);
  color: #fff;
  border: 1px solid rgba(106, 176, 240, 0.3);
}

@keyframes toastSlideIn {
  from {
    opacity: 0;
    transform: translateX(-50%) translateY(-20px);
  }
  to {
    opacity: 1;
    transform: translateX(-50%) translateY(0);
  }
}

/* ===== Elder Context Bar (Persistent Training State) ===== */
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

/* ===== Field Hints (Elder/User Guidance) ===== */
.field-hint {
  display: block;
  font-size: 10px;
  color: var(--text-muted);
  margin-top: 4px;
  text-align: center;
  letter-spacing: 0.02em;
}

.field-hint-inline {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 14px;
  height: 14px;
  border-radius: 50%;
  background: rgba(61, 123, 191, 0.2);
  color: var(--brand-steel-light);
  font-size: 10px;
  font-weight: 700;
  cursor: help;
  margin-left: 4px;
  vertical-align: middle;
}

.field-hint-inline:hover {
  background: rgba(61, 123, 191, 0.35);
}

.stage-card .field-hint {
  text-align: left;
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
  min-width: 140px;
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
  width: 14px;
  height: 14px;
  border: 2px solid rgba(255, 255, 255, 0.3);
  border-top-color: #fff;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}
</style>
