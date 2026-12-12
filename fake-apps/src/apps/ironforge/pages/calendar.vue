<template>
  <section class="calendar-page">
    <header class="calendar-header">
      <button class="icon-btn" type="button" @click="goBack">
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
        <h1>Training Calendar</h1>
        <p class="subline">{{ currentMonthLabel }}</p>
      </div>
      <button class="icon-btn" type="button" @click="goToday">
        <svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
          <path d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      </button>
    </header>

    <section class="month-nav">
      <button class="nav-btn" type="button" @click="prevMonth">
        <svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
          <polyline points="15 18 9 12 15 6" />
        </svg>
      </button>
      <span class="month-label">{{ currentMonthLabel }}</span>
      <button class="nav-btn" type="button" @click="nextMonth">
        <svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
          <polyline points="9 18 15 12 9 6" />
        </svg>
      </button>
    </section>

    <section class="calendar-grid-wrap">
      <div class="weekday-row">
        <span v-for="d in weekDays" :key="d" class="weekday-label">{{ d }}</span>
      </div>
      <div class="calendar-grid">
        <div
          v-for="(cell, idx) in calendarCells"
          :key="idx"
          class="calendar-cell"
          :class="{
            'has-workout': cell.workout,
            'is-today': cell.isToday,
            'is-selected': selectedDate === cell.date,
          }"
          @click="selectDate(cell.date)"
        >
          <span class="day-number">{{ cell.day }}</span>
          <div v-if="cell.workout" class="workout-dots">
            <span class="intensity-dot" :class="intensityClass(cell.workout.intensity)" />
          </div>
        </div>
      </div>
    </section>

    <section v-if="selectedWorkout" class="workout-detail-card">
      <h2>{{ selectedDate }} Workout Details</h2>
      <div class="detail-grid">
        <div class="detail-item">
          <p>Training Sets</p>
          <strong>{{ selectedWorkout.sets }} sets</strong>
        </div>
        <div class="detail-item">
          <p>Total Volume</p>
          <strong>{{ selectedWorkout.volume.toLocaleString() }} kg</strong>
        </div>
        <div class="detail-item">
          <p>Duration</p>
          <strong>{{ selectedWorkout.duration }} min</strong>
        </div>
        <div class="detail-item">
          <p>Exercises</p>
          <strong>{{ selectedWorkout.exercises }}</strong>
        </div>
        <div class="detail-item full">
          <p>Intensity Level</p>
          <strong class="intensity-badge" :class="intensityClass(selectedWorkout.intensity)">
            {{ selectedWorkout.intensity }}
          </strong>
        </div>
      </div>
    </section>

    <section class="monthly-summary">
      <h3>{{ currentMonthLabel }} Summary</h3>
      <div class="summary-row">
        <div class="summary-item">
          <strong>{{ totalSessions }}</strong>
          <span>Workout Days</span>
        </div>
        <div class="summary-item">
          <strong>{{ totalVolume.toLocaleString() }}</strong>
          <span>Total Volume (kg)</span>
        </div>
        <div class="summary-item">
          <strong>{{ totalSets }}</strong>
          <span>Total Sets</span>
        </div>
        <div class="summary-item">
          <strong>{{ avgDuration }}</strong>
          <span>Avg Duration (min)</span>
        </div>
      </div>
    </section>
  </section>
</template>

<script setup>
  import { computed, onMounted, ref, watch } from 'vue'
  import { useRouter } from 'vue-router'
  import { fetchCalendarData } from '@/apps/ironforge/services/mockApi'
  import { useIronforgeStore } from '@/apps/ironforge/stores/ironforge'

  const router = useRouter()
  const store = useIronforgeStore()

  const now = new Date()
  const viewYear = ref(now.getFullYear())
  const viewMonth = ref(now.getMonth())
  const selectedDate = ref('')
  const workoutDays = ref([])

  const weekDays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

  const currentMonthLabel = computed(() => {
    return `${viewYear.value}/${viewMonth.value + 1}`
  })

  const calendarCells = computed(() => {
    const firstDay = new Date(viewYear.value, viewMonth.value, 1).getDay()
    const daysInMonth = new Date(viewYear.value, viewMonth.value + 1, 0).getDate()
    const todayStr = new Date().toISOString().slice(0, 10)
    const cells = []

    for (let i = 0; i < firstDay; i++) {
      cells.push({ day: '', date: '' })
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const dateStr = `${viewYear.value}-${String(viewMonth.value + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
      const workout = workoutDays.value.find(w => w.date === dateStr)
      cells.push({
        day,
        date: dateStr,
        workout: workout || null,
        isToday: dateStr === todayStr,
      })
    }

    return cells
  })

  const selectedWorkout = computed(() => {
    if (!selectedDate.value) return null
    return workoutDays.value.find(w => w.date === selectedDate.value) || null
  })

  const totalSessions = computed(() => workoutDays.value.length)
  const totalVolume = computed(() => workoutDays.value.reduce((s, w) => s + w.volume, 0))
  const totalSets = computed(() => workoutDays.value.reduce((s, w) => s + w.sets, 0))
  const avgDuration = computed(() => {
    if (workoutDays.value.length === 0) return 0
    return Math.round(workoutDays.value.reduce((s, w) => s + w.duration, 0) / workoutDays.value.length)
  })

  function intensityClass (level) {
    switch (level) {
      case 'Extreme': { return 'intensity-extreme'
      }
      case 'High': { return 'intensity-high'
      }
      case 'Medium': { return 'intensity-medium'
      }
      case 'Low': { return 'intensity-low'
      }
      default: { return 'intensity-low'
      }
    }
  }

  async function loadMonthData () {
    const res = await fetchCalendarData(viewYear.value, viewMonth.value)
    workoutDays.value = res.workoutDays || []
  }

  function selectDate (date) {
    if (!date) return
    selectedDate.value = selectedDate.value === date ? '' : date
  }

  function prevMonth () {
    if (viewMonth.value === 0) {
      viewMonth.value = 11
      viewYear.value--
    } else {
      viewMonth.value--
    }
    selectedDate.value = ''
  }

  function nextMonth () {
    if (viewMonth.value === 11) {
      viewMonth.value = 0
      viewYear.value++
    } else {
      viewMonth.value++
    }
    selectedDate.value = ''
  }

  function goToday () {
    const today = new Date()
    viewYear.value = today.getFullYear()
    viewMonth.value = today.getMonth()
    selectedDate.value = today.toISOString().slice(0, 10)
  }

  function goBack () {
    router.push('/apps/ironforge')
  }

  watch([viewYear, viewMonth], () => {
    loadMonthData()
  })

  onMounted(async () => {
    await store.bootstrap()
    await loadMonthData()
  })
</script>

<style scoped>
.calendar-page {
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
  --text-secondary: #8a9bbf;
  --text-muted: #5a6a8a;
  --font-numeric: 'SF Mono', 'Roboto Mono', 'Consolas', monospace;
  --radius-sm: 8px;
  --radius-md: 12px;
  --radius-lg: 16px;
  --radius-xl: 20px;
  --shadow-card: 0 4px 20px rgba(0, 0, 0, 0.5), 0 2px 8px rgba(61, 123, 191, 0.06);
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

.calendar-header {
  background: linear-gradient(160deg, #0a0f1a 0%, #0d1520 40%, #0a1018 100%);
  border: 1px solid rgba(61, 123, 191, 0.3);
  box-shadow: 0 8px 40px rgba(0, 0, 0, 0.7);
  padding: 14px 18px;
  display: grid;
  grid-template-columns: auto 1fr auto;
  align-items: center;
  gap: 12px;
  border-radius: var(--radius-xl);
  position: relative;
  overflow: hidden;
}

.calendar-header::before {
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
}

.icon-btn:hover {
  background: rgba(232, 124, 58, 0.15);
  border-color: rgba(232, 124, 58, 0.4);
  color: #ffd493;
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
  color: var(--text-secondary);
}

.month-nav {
  margin-top: 18px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px 16px;
  background: rgba(26, 18, 8, 0.5);
  border-radius: var(--radius-md);
  border: 1px solid rgba(232, 124, 58, 0.12);
}

.nav-btn {
  width: 40px;
  height: 40px;
  border-radius: var(--radius-sm);
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(232, 124, 58, 0.2);
  color: var(--brand-spark);
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s ease;
}

.nav-btn:hover {
  background: rgba(232, 124, 58, 0.15);
}

.nav-btn svg {
  width: 20px;
  height: 20px;
}

.month-label {
  font-size: 18px;
  font-weight: 700;
  color: var(--ink);
}

.calendar-grid-wrap {
  margin-top: 14px;
  background: linear-gradient(145deg, #0d1520 0%, #080c14 100%);
  border-radius: var(--radius-lg);
  border: 1px solid rgba(61, 123, 191, 0.15);
  overflow: hidden;
  box-shadow: var(--shadow-card);
}

.weekday-row {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  background: rgba(26, 18, 8, 0.5);
  padding: 8px 0;
}

.weekday-label {
  text-align: center;
  font-size: 11px;
  font-weight: 600;
  color: var(--text-muted);
}

.calendar-grid {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  gap: 1px;
  padding: 4px;
}

.calendar-cell {
  aspect-ratio: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  border-radius: var(--radius-sm);
  cursor: pointer;
  transition: all 0.15s ease;
  position: relative;
  gap: 2px;
}

.calendar-cell:hover:not(.has-workout) {
  background: rgba(255, 255, 255, 0.05);
}

.day-number {
  font-size: 14px;
  font-weight: 600;
  color: var(--text-secondary);
}

.calendar-cell.has-workout {
  background: rgba(232, 90, 27, 0.1);
}

.calendar-cell.has-workout .day-number {
  color: var(--brand-glow);
  font-weight: 700;
}

.calendar-cell.is-today {
  background: rgba(61, 123, 191, 0.15);
  border: 1px solid rgba(61, 123, 191, 0.3);
}

.calendar-cell.is-today .day-number {
  color: var(--brand-steel-light);
  font-weight: 800;
}

.calendar-cell.is-selected {
  background: rgba(232, 90, 27, 0.2);
  border: 1px solid var(--brand-spark);
}

.intensity-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
}

.intensity-dot.intensity-extreme { background: #ef5350; box-shadow: 0 0 6px rgba(239, 83, 80, 0.5); }
.intensity-dot.intensity-high { background: var(--brand-glow); box-shadow: 0 0 6px rgba(255, 179, 128, 0.5); }
.intensity-dot.intensity-medium { background: var(--brand-steel-light); }
.intensity-dot.intensity-low { background: var(--text-muted); }

.workout-detail-card {
  margin-top: 18px;
  background: linear-gradient(145deg, #0d1520 0%, #080c14 100%);
  box-shadow: var(--shadow-card);
  padding: 20px;
  border-radius: var(--radius-lg);
  border: 1px solid rgba(232, 124, 58, 0.2);
}

.workout-detail-card h2 {
  margin: 0 0 16px;
  font-size: 16px;
  font-weight: 700;
  color: var(--ink);
}

.detail-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 12px;
}

.detail-item {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 12px;
  background: rgba(26, 18, 8, 0.5);
  border-radius: var(--radius-sm);
}

.detail-item.full {
  grid-column: 1 / -1;
  align-items: center;
}

.detail-item p {
  margin: 0;
  font-size: 11px;
  color: var(--text-muted);
  text-transform: uppercase;
}

.detail-item strong {
  font-size: 20px;
  font-weight: 800;
  color: var(--brand-glow);
  font-family: var(--font-numeric);
}

.intensity-badge {
  padding: 6px 16px;
  border-radius: 20px;
  font-size: 14px;
  font-family: inherit;
}

.intensity-badge.intensity-extreme { background: rgba(239, 83, 80, 0.2); color: #ef5350; }
.intensity-badge.intensity-high { background: rgba(255, 179, 128, 0.15); color: var(--brand-glow); }
.intensity-badge.intensity-medium { background: rgba(61, 123, 191, 0.15); color: var(--brand-steel-light); }
.intensity-badge.intensity-low { background: rgba(90, 106, 138, 0.15); color: var(--text-muted); }

.monthly-summary {
  margin-top: 18px;
  background: linear-gradient(145deg, #0d1520 0%, #080c14 100%);
  box-shadow: var(--shadow-card);
  padding: 20px;
  border-radius: var(--radius-lg);
  border: 1px solid rgba(61, 123, 191, 0.15);
  position: relative;
  overflow: hidden;
}

.monthly-summary::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 3px;
  background: linear-gradient(90deg, var(--brand-ember), var(--brand-spark));
}

.monthly-summary h3 {
  margin: 0 0 14px;
  font-size: 16px;
  font-weight: 700;
  color: var(--ink);
}

.summary-row {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 12px;
}

.summary-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  padding: 12px;
  background: rgba(26, 18, 8, 0.4);
  border-radius: var(--radius-sm);
}

.summary-item strong {
  font-size: 22px;
  font-weight: 800;
  color: var(--brand-glow);
  font-family: var(--font-numeric);
}

.summary-item span {
  font-size: 11px;
  color: var(--text-muted);
}
</style>
