<template>
  <section class="history-page">
    <header class="history-header">
      <button class="icon-btn" data-testid="ironforge-nav-projects" type="button" @click="goProjects">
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
        <h1>Recent Training History</h1>
        <p class="subline">Training records summarized here for quick access to today's workout rhythm</p>
      </div>
      <button class="icon-btn" data-testid="ironforge-nav-delivery" type="button" @click="goActiveDelivery">
        <svg
          fill="none"
          stroke="currentColor"
          stroke-linecap="round"
          stroke-linejoin="round"
          stroke-width="2"
          viewBox="0 0 24 24"
        >
          <path d="M10 2v8M6 6l4 4 4-4M4 18h12" />
        </svg>
      </button>
    </header>

    <p v-if="store.validationMessage" class="notice">{{ store.validationMessage }}</p>

    <section class="summary-strip">
      <article class="summary-card">
        <div class="summary-icon">
          <svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
            <polyline points="14 2 14 8 20 8" />
          </svg>
        </div>
        <div class="summary-data">
          <p>History Entries</p>
          <strong data-testid="ironforge-history-count">{{ filteredHistory.length }}</strong>
        </div>
      </article>
      <article class="summary-card">
        <div class="summary-icon time">
          <svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
            <circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" />
          </svg>
        </div>
        <div class="summary-data">
          <p>Time Range</p>
          <select v-model="daysFilter" class="filter-select">
            <option value="7">Last 7 days</option>
            <option value="14">Last 14 days</option>
            <option value="30">Last 30 days</option>
          </select>
        </div>
      </article>
      <article class="summary-card">
        <div class="summary-icon filter">
          <svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
            <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />
          </svg>
        </div>
        <div class="summary-data">
          <p>Current Focus</p>
          <select v-model="projectFilter" class="filter-select">
            <option value="">All Projects</option>
            <option v-for="workout in store.workouts" :key="workout.id" :value="workout.id">{{ workout.name }}</option>
          </select>
        </div>
      </article>
    </section>

    <section class="history-list">
      <article v-for="entry in filteredHistory" :key="entry.id" class="history-card">
        <div class="entry-main">
          <div class="entry-header">
            <h2>{{ entry.label }}</h2>
            <span class="entry-badge" :class="getBadgeClass(entry)">{{ getBadgeText(entry) }}</span>
          </div>
          <p class="entry-datetime">{{ formatDateTime(entry.at) }}</p>
          <div class="entry-stats">
            <span class="entry-stat">
              <svg fill="none" stroke="currentColor" stroke-width="1.5" viewBox="0 0 16 16">
                <path d="M8 2v6l4 2" /><path d="M4 14h8" />
              </svg>
              {{ entry.summary.totalTodaySets }} sets
            </span>
            <span class="entry-stat">
              <svg fill="none" stroke="currentColor" stroke-width="1.5" viewBox="0 0 16 16">
                <path d="M8 2v6M2 8h12" />
              </svg>
              {{ entry.summary.totalVolume }} kg
            </span>
            <span class="entry-stat primary">
              <svg fill="none" stroke="currentColor" stroke-width="1.5" viewBox="0 0 16 16">
                <circle cx="8" cy="8" r="6" />
              </svg>
              {{ entry.summary.activeWorkoutName }}
            </span>
          </div>
        </div>
        <div class="entry-actions">
          <button
            class="primary-btn"
            data-testid="ironforge-restore-action"
            :disabled="restoringId === entry.id || isRestoring"
            type="button"
            @click="restore(entry.id)"
          >
            <svg
              v-if="restoringId !== entry.id && !isRestoring"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              viewBox="0 0 20 20"
            >
              <path d="M10 2v8M6 6l4 4 4-4M4 18h12" />
            </svg>
            <span v-if="restoringId === entry.id || isRestoring" class="btn-spinner" />
            {{ (restoringId === entry.id || isRestoring) ? 'Restoring...' : 'Open Workout' }}
          </button>
          <button class="ghost-btn" type="button" @click="openEntryProject(entry)">
            <svg
              fill="none"
              stroke="currentColor"
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              viewBox="0 0 20 20"
            >
              <path d="M8 4l4 4-4 4M13 8H4" />
            </svg>
            Related Project
          </button>
        </div>
      </article>
      <div v-if="filteredHistory.length === 0" class="empty-state">
        <div class="empty-illustration">
          <svg fill="none" viewBox="0 0 120 100" xmlns="http://www.w3.org/2000/svg">
            <!-- Anvil base -->
            <path d="M25 70h70v8H25z" fill="#3d3d3d" stroke="#e86830" stroke-width="1.5" />
            <!-- Anvil body -->
            <path d="M30 50h60l5 20H25l5-20z" fill="#4a4a4a" stroke="#e86830" stroke-width="1.5" />
            <!-- Anvil top surface -->
            <path d="M20 45h80v5H20z" fill="#555" stroke="#ffd493" stroke-width="1" />
            <!-- Hot metal piece -->
            <rect
              fill="#e86830"
              height="12"
              rx="3"
              width="30"
              x="45"
              y="35"
            />
            <rect
              fill="#ffd493"
              height="6"
              opacity="0.6"
              rx="3"
              width="30"
              x="45"
              y="35"
            />
            <!-- Hammer -->
            <rect
              fill="#666"
              height="18"
              rx="2"
              stroke="#ffd493"
              stroke-width="1.2"
              width="12"
              x="75"
              y="15"
            />
            <rect
              fill="#8B4513"
              height="10"
              width="4"
              x="79"
              y="30"
            />
            <!-- Animated sparks -->
            <circle
              cx="20"
              cy="25"
              fill="#ffd493"
              opacity="0.9"
              r="3"
            >
              <animate attributeName="opacity" dur="1.5s" repeatCount="indefinite" values="0.9;0.4;0.9" />
              <animate attributeName="r" dur="1.5s" repeatCount="indefinite" values="3;4;3" />
            </circle>
            <circle
              cx="15"
              cy="18"
              fill="#ffd493"
              opacity="0.6"
              r="2"
            >
              <animate attributeName="opacity" dur="2s" repeatCount="indefinite" values="0.6;0.2;0.6" />
            </circle>
            <circle
              cx="100"
              cy="20"
              fill="#ffd493"
              opacity="0.7"
              r="2.5"
            >
              <animate attributeName="opacity" dur="1.8s" repeatCount="indefinite" values="0.7;0.3;0.7" />
              <animate attributeName="r" dur="1.8s" repeatCount="indefinite" values="2.5;3.5;2.5" />
            </circle>
            <circle
              cx="95"
              cy="12"
              fill="#e86830"
              opacity="0.8"
              r="1.5"
            >
              <animate attributeName="opacity" dur="2.2s" repeatCount="indefinite" values="0.8;0.3;0.8" />
            </circle>
            <circle
              cx="28"
              cy="15"
              fill="#e86830"
              opacity="0.5"
              r="2"
            >
              <animate attributeName="opacity" dur="1.6s" repeatCount="indefinite" values="0.5;0.1;0.5" />
            </circle>
            <circle
              cx="108"
              cy="28"
              fill="#ffd493"
              opacity="0.4"
              r="1.5"
            >
              <animate attributeName="opacity" dur="2.4s" repeatCount="indefinite" values="0.4;0.1;0.4" />
            </circle>
          </svg>
        </div>
        <h3>No sweat-soaked records yet</h3>
        <p>After completing your first workout, your training journey will be displayed here</p>
        <button class="primary-btn empty-action" type="button" @click="goToTraining">
          <svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 20 20">
            <path d="M10 2v8M6 6l4 4 4-4M4 18h12" />
          </svg>
          Start Training
        </button>
      </div>
    </section>
    <IronforgeBottomNav />

    <!-- Toast Notification -->
    <div v-if="toastText" class="ironforge-toast">
      {{ toastText }}
    </div>
  </section>
</template>

<script setup>
  import { computed, onMounted, ref } from 'vue'
  import { useRoute, useRouter } from 'vue-router'
  import IronforgeBottomNav from '@/apps/ironforge/components/IronforgeBottomNav.vue'
  import { useIronforgeStore } from '@/apps/ironforge/stores/ironforge'

  const route = useRoute()
  const router = useRouter()
  const store = useIronforgeStore()

  const projectFilter = ref('')
  const daysFilter = ref('14')
  const restoringId = ref(null)
  const isRestoring = ref(false)

  const filteredHistory = computed(() => {
    const now = Date.now()
    const days = Math.max(1, Number(daysFilter.value || 14))
    const maxDuration = days * 24 * 60 * 60 * 1000
    return store.actionHistory
      .filter(entry => {
        if (now - Number(entry.at || 0) > maxDuration) {
          return false
        }
        if (!projectFilter.value) return true
        return entry.summary?.activeWorkoutId === projectFilter.value || String(entry.label || '').includes(filterLabel.value)
      })
      .slice(0, 20)
  })

  const filterLabel = computed(() => {
    if (!projectFilter.value) return ''
    return store.workouts.find(item => item.id === projectFilter.value)?.name || ''
  })

  onMounted(async () => {
    await store.bootstrap()
    const fromRoute = String(route.query.project || '')
    if (fromRoute) {
      projectFilter.value = fromRoute
    }
    store.markHistoryViewed()
  })

  function goProjects () {
    router.push('/apps/ironforge')
  }

  function goActiveDelivery () {
    const id = store.session.workoutId || store.workouts[0]?.id
    if (!id) {
      goProjects()
      return
    }
    router.push(`/apps/ironforge/delivery/${id}`)
  }

  function openEntryProject (entry) {
    const workoutId = String(entry.summary?.activeWorkoutId || '')
    if (!workoutId) {
      goProjects()
      return
    }
    router.push(`/apps/ironforge/project/${workoutId}`)
  }

  const toastText = ref('')
  let toastTimer = null
  function showToast (message) {
    if (toastTimer) clearTimeout(toastTimer)
    toastText.value = message
    toastTimer = setTimeout(() => {
      toastText.value = ''
    }, 2500)
  }

  async function restore (id) {
    if (restoringId.value || isRestoring.value) return
    restoringId.value = id
    isRestoring.value = true
    try {
      const ok = await store.restoreAction(id)
      if (!ok) {
        showToast(store.validationMessage || 'Failed to restore workout')
      }
    } finally {
      restoringId.value = null
      isRestoring.value = false
    }
  }

  function goToTraining () {
    router.push('/apps/ironforge')
  }

  function formatDateTime (ts) {
    if (!ts) return '--'
    return new Date(ts).toLocaleString('en-US', {
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    })
  }

  function getBadgeClass (entry) {
    const sets = entry.summary?.totalTodaySets || 0
    if (sets >= 10) return 'badge-great'
    if (sets >= 5) return 'badge-good'
    return 'badge-normal'
  }

  function getBadgeText (entry) {
    const sets = entry.summary?.totalTodaySets || 0
    if (sets >= 10) return 'Intense'
    if (sets >= 5) return 'Goal Met'
    return 'Completed'
  }
</script>

<style scoped>
.history-page {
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
  padding: 18px;
  padding-bottom: 80px;
  color: var(--ink);
  background: var(--bg);
  background-image:
    radial-gradient(ellipse at 20% 0%, rgba(61, 123, 191, 0.08) 0%, transparent 50%),
    radial-gradient(ellipse at 80% 100%, rgba(232, 90, 27, 0.06) 0%, transparent 50%);
  font-family: 'Segoe UI', 'PingFang SC', 'Microsoft YaHei', sans-serif;
}

.history-header {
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

.history-header::before {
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

.header-center {
  display: grid;
  justify-items: center;
  gap: 4px;
  position: relative;
  z-index: 1;
}

h1 {
  margin: 0;
  font-size: clamp(20px, 3.5vw, 28px);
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

.summary-strip {
  margin-top: 18px;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14px;
}

.summary-card {
  background: linear-gradient(145deg, #0d1520 0%, #080c14 100%);
  box-shadow: var(--shadow-card);
  padding: 14px;
  display: flex;
  align-items: center;
  gap: 12px;
  border-radius: var(--radius-lg);
  border: 1px solid rgba(61, 123, 191, 0.15);
  position: relative;
  overflow: hidden;
  transition: transform 0.2s ease, box-shadow 0.2s ease;
}

.summary-card::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 3px;
  background: linear-gradient(90deg, var(--brand-ember), var(--brand-spark));
}

/* Metallic right edge accent */
.summary-card::after {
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

.summary-card:hover {
  transform: translateY(-2px);
  box-shadow: var(--shadow-card-hover);
}

.summary-card:hover::after {
  opacity: 1;
}

.summary-icon {
  width: 44px;
  height: 44px;
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(145deg, rgba(232, 124, 58, 0.2) 0%, rgba(184, 48, 0, 0.1) 100%);
  color: var(--brand-flame);
  flex-shrink: 0;
}

.summary-icon.time {
  background: linear-gradient(145deg, rgba(74, 140, 106, 0.2) 0%, rgba(53, 95, 73, 0.1) 100%);
  color: #4a8c6a;
}

.summary-icon.filter {
  background: linear-gradient(145deg, rgba(255, 212, 147, 0.12) 0%, rgba(232, 104, 48, 0.06) 100%);
  color: var(--brand-glow);
}

.summary-icon svg {
  width: 22px;
  height: 22px;
}

.summary-data {
  flex: 1;
  display: grid;
  gap: 4px;
}

.summary-data p {
  margin: 0;
  font-size: 10px;
  letter-spacing: 0.1em;
  color: var(--text-muted);
  text-transform: uppercase;
}

.summary-data strong {
  font-size: clamp(22px, 3.8vw, 32px);
  font-weight: 800;
  color: var(--brand-glow);
  font-family: var(--font-numeric);
  line-height: 1;
  letter-spacing: -0.02em;
  text-shadow: 0 0 12px rgba(255, 212, 147, 0.3);
}

.filter-select {
  border: 1px solid rgba(232, 124, 58, 0.25);
  background: rgba(26, 18, 8, 0.9);
  padding: 6px 8px;
  font-family: inherit;
  font-size: 13px;
  font-weight: 600;
  color: var(--ink);
  cursor: pointer;
  width: 100%;
  border-radius: var(--radius-sm);
  transition: border-color 0.2s ease, background 0.2s ease;
}

.filter-select:focus {
  outline: none;
  border-color: var(--brand-spark);
  background: rgba(42, 26, 10, 0.9);
}

.filter-select:focus-visible {
  outline: none;
  border-color: var(--brand-glow);
  background: rgba(42, 26, 10, 0.9);
  box-shadow: 0 0 0 3px rgba(255, 212, 147, 0.2);
}

.history-list {
  margin-top: 18px;
  display: grid;
  gap: 14px;
}

.history-card {
  background: linear-gradient(145deg, #0d1520 0%, #080c14 100%);
  box-shadow: var(--shadow-card);
  padding: 16px;
  display: flex;
  justify-content: space-between;
  gap: 14px;
  align-items: flex-start;
  border-radius: var(--radius-lg);
  border: 1px solid rgba(61, 123, 191, 0.15);
  transition: transform 0.2s ease, box-shadow 0.2s ease;
  position: relative;
  overflow: hidden;
}

/* Metallic left edge accent */
.history-card::before {
  content: '';
  position: absolute;
  top: 12px;
  left: 0;
  bottom: 12px;
  width: 3px;
  background: linear-gradient(180deg, transparent 0%, rgba(255, 212, 147, 0.2) 20%, rgba(255, 212, 147, 0.4) 50%, rgba(255, 212, 147, 0.2) 80%, transparent 100%);
  opacity: 0;
  transition: opacity 0.25s ease;
}

.history-card:hover::before {
  opacity: 1;
}

.history-card:hover {
  transform: translateY(-2px);
  box-shadow: var(--shadow-card-hover);
}

.history-card::after {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: inherit;
  background: linear-gradient(135deg, rgba(255, 212, 147, 0.04) 0%, transparent 50%, rgba(232, 104, 48, 0.03) 100%);
  pointer-events: none;
  opacity: 0;
  transition: opacity 0.3s ease;
}

.history-card:hover::after {
  opacity: 1;
}

.entry-main {
  flex: 1;
}

.entry-header {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.entry-header h2 {
  margin: 0;
  font-size: 18px;
  font-weight: 700;
  color: var(--ink);
}

.entry-badge {
  font-size: 10px;
  font-weight: 700;
  padding: 3px 10px;
  border-radius: 12px;
  letter-spacing: 0.04em;
}

.badge-great {
  background: linear-gradient(145deg, rgba(232, 124, 58, 0.25) 0%, rgba(184, 48, 0, 0.15) 100%);
  color: var(--brand-glow);
  border: 1px solid rgba(255, 212, 147, 0.3);
}

.badge-good {
  background: linear-gradient(145deg, rgba(74, 140, 106, 0.2) 0%, rgba(53, 95, 73, 0.1) 100%);
  color: #4a8c6a;
  border: 1px solid rgba(74, 140, 106, 0.3);
}

.badge-normal {
  background: rgba(255, 255, 255, 0.05);
  color: var(--text-muted);
  border: 1px solid rgba(255, 255, 255, 0.1);
}

.entry-datetime {
  margin: 6px 0 0;
  font-size: 12px;
  color: var(--text-muted);
  letter-spacing: 0.04em;
}

.entry-stats {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 8px;
}

.entry-stat {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 12px;
  color: var(--text-secondary);
  font-weight: 600;
}

.entry-stat svg {
  width: 14px;
  height: 14px;
  opacity: 0.6;
}

.entry-stat.primary {
  color: var(--brand-spark);
}

.entry-stat.primary svg {
  opacity: 0.8;
}

.entry-actions {
  display: grid;
  gap: 8px;
  justify-items: end;
  flex-shrink: 0;
}

.primary-btn,
.ghost-btn {
  font-family: inherit;
  cursor: pointer;
  padding: 10px 16px;
  border-radius: var(--radius-md);
  transition: all 0.25s cubic-bezier(0.34, 1.56, 0.64, 1);
  min-height: 44px;
  font-size: 13px;
  font-weight: 700;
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

.primary-btn:focus-visible {
  outline: none;
  box-shadow: 0 0 0 4px rgba(255, 212, 147, 0.4), 0 12px 40px rgba(255, 107, 53, 0.65);
  transform: translateY(-3px);
}

.primary-btn svg {
  width: 18px;
  height: 18px;
}

.ghost-btn {
  background: rgba(74, 144, 217, 0.08);
  color: var(--brand-steel-light);
  border: 1.5px solid rgba(74, 144, 217, 0.35);
  box-shadow: none;
}

.ghost-btn:hover {
  background: rgba(74, 144, 217, 0.15);
  color: #fff;
  border-color: var(--brand-steel);
  transform: translateY(-2px);
  box-shadow: 0 6px 20px rgba(74, 144, 217, 0.2);
}

.ghost-btn:focus-visible {
  outline: none;
  background: rgba(74, 144, 217, 0.2);
  border-color: var(--brand-glow);
  color: var(--brand-glow);
  box-shadow: 0 0 0 3px rgba(255, 212, 147, 0.25), 0 6px 20px rgba(74, 144, 217, 0.25);
  transform: translateY(-2px);
}

.ghost-btn:active {
  transform: translateY(0) scale(0.98);
  background: rgba(74, 144, 217, 0.1);
}

.ghost-btn svg {
  width: 16px;
  height: 16px;
}

.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 40px 20px;
  background: linear-gradient(145deg, #0d1520 0%, #080c14 100%);
  border-radius: var(--radius-lg);
  border: 1px solid rgba(61, 123, 191, 0.15);
  box-shadow: var(--shadow-card);
  animation: fadeSlideIn 0.4s ease-out;
}

@keyframes fadeSlideIn {
  from { opacity: 0; transform: translateY(12px); }
  to { opacity: 1; transform: translateY(0); }
}

.empty-illustration {
  width: 120px;
  height: 100px;
  margin-bottom: 20px;
  animation: floatUp 3s ease-in-out infinite;
}

@keyframes floatUp {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-6px); }
}

.empty-illustration svg {
  width: 100%;
  height: 100%;
}

.empty-state h3 {
  margin: 0 0 8px;
  font-size: 18px;
  font-weight: 700;
  color: var(--ink);
}

.empty-state p {
  margin: 0 0 20px;
  font-size: 13px;
  color: var(--text-secondary);
  text-align: center;
}

.empty-action {
  min-width: 140px;
}

@media (max-width: 980px) {
  .history-header {
    grid-template-columns: 1fr;
    padding: 16px 18px;
  }

  .header-center {
    justify-items: flex-start;
  }

  .summary-strip {
    grid-template-columns: 1fr;
  }

  .history-card {
    flex-direction: column;
  }

  .entry-actions {
    width: 100%;
    justify-items: stretch;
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

/* ===== Toast Notification ===== */
.ironforge-toast {
  position: fixed;
  top: 80px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 9999;
  padding: 12px 24px;
  border-radius: 12px;
  font-size: 14px;
  font-weight: 600;
  background: linear-gradient(145deg, #e86830 0%, #c94000 100%);
  color: #fff;
  border: 1px solid rgba(255, 179, 128, 0.3);
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.4);
  animation: toastSlideIn 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
  max-width: 90vw;
}

@keyframes toastSlideIn {
  from { opacity: 0; transform: translateX(-50%) translateY(-20px); }
  to { opacity: 1; transform: translateX(-50%) translateY(0); }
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
  padding: 16px;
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
</style>
