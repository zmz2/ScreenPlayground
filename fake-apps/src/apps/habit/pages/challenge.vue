<template>
  <section class="habit-history" data-testid="habit-history-page">
    <header class="history-header">
      <div>
        <p class="header-kicker">History / Streak Records</p>
        <h1>Track Your Progress</h1>
        <p>Review what you've done lately and know what to catch up on next.</p>
      </div>
      <div class="header-actions">
        <button class="ghost-btn" type="button" @click="openHome">Back to List</button>
        <button class="ghost-btn" type="button" @click="openActionPage">Make-up/Reminders</button>
      </div>
    </header>

    <section class="history-layout">
      <article class="panel timeline-panel">
        <header>
          <strong>Recent Actions</strong>
          <span>{{ pagedRows.length }} items</span>
        </header>

        <div class="filters">
          <label>
            <span>Search</span>
            <input v-model.trim="keyword" placeholder="Action or habit name">
          </label>
          <label>
            <span>Action Type</span>
            <select v-model="filterType">
              <option value="all">All</option>
              <option value="complete">Check-in Complete</option>
              <option value="recover">Make-up Check-in</option>
              <option value="freeze">Freeze</option>
              <option value="reminder">Reminder Adjust</option>
              <option value="fail_reason">Fail Reason</option>
            </select>
          </label>
        </div>

        <div v-if="pagedRows.length > 0" class="timeline-list">
          <article v-for="row in pagedRows" :key="row.id" class="timeline-item">
            <div class="timeline-top">
              <strong>{{ actionTypeLabel(row.type) }}</strong>
              <small>{{ formatTime(row.ts) }}</small>
            </div>
            <p>{{ row.text }}</p>
            <button
              v-if="row.habitId"
              class="mini-btn"
              type="button"
              @click="openDetail(row.habitId)"
            >
              Open this habit
            </button>
          </article>
        </div>
        <div v-else class="empty-timeline">
          <div class="empty-timeline-icon">
            <svg fill="none" height="36" viewBox="0 0 24 24" width="36">
              <path
                d="M12 8v4l3 3"
                stroke="#d97706"
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
              />
              <circle
                cx="12"
                cy="12"
                r="9"
                stroke="#d97706"
                stroke-width="1.5"
              />
            </svg>
          </div>
          <p>No history yet<br>Go complete a check-in</p>
        </div>

        <div v-if="pageCount > 1" class="pagination">
          <button class="mini-btn" :disabled="page <= 1" type="button" @click="movePage(-1)">Previous</button>
          <span>{{ page }} / {{ pageCount }}</span>
          <button class="mini-btn" :disabled="page >= pageCount" type="button" @click="movePage(1)">Next</button>
        </div>
      </article>

      <aside class="panel summary-panel">
        <header>
          <strong>Streak Summary</strong>
        </header>
        <div class="summary-grid">
          <div>
            <span>Completed Today</span>
            <strong>{{ store.doneToday }}/{{ store.habits.length }}</strong>
          </div>
          <div>
            <span>Longest Streak</span>
            <strong>{{ maxStreak }} days</strong>
          </div>
          <div>
            <span>Make-up Count</span>
            <strong>{{ store.recoverCount }}</strong>
          </div>
          <div>
            <span>Remaining Freeze Cards</span>
            <strong>{{ store.freezeLeft }}</strong>
          </div>
        </div>

        <article class="week-card">
          <h3>This Week's Progress</h3>
          <div class="progress-wrap">
            <div class="progress-bar-outer">
              <div class="progress-bar-inner" :style="{ width: weeklyProgress + '%' }" />
            </div>
            <span class="progress-pct">{{ weeklyProgress }}%</span>
          </div>
          <p class="advice-text">{{ weeklyAdvice }}</p>
        </article>

        <article class="week-card mood-card">
          <h3>Recent Status</h3>
          <p>{{ latestMoodText }}</p>
          <div v-if="store.moodLogs.length > 0" class="mood-dots">
            <span
              v-for="log in store.moodLogs.slice(0, 5)"
              :key="log.id"
              class="mood-dot"
              :class="log.mood"
              :title="log.mood"
            />
          </div>
        </article>
      </aside>
    </section>
  </section>
</template>

<script setup>
  import { useHabitStore } from '@/apps/habit/stores/habit'

  const router = useRouter()
  const store = useHabitStore()
  const keyword = ref('')
  const filterType = ref('all')
  const page = ref(1)
  const pageSize = 8

  onMounted(async () => {
    store.ensureNewDay()
    if (store.habits.length === 0) await store.loadHabits()
  })

  const historyRows = computed(() =>
    (store.actionHistory || []).toSorted((a, b) => Number(b.ts || 0) - Number(a.ts || 0)),
  )

  const filteredRows = computed(() => {
    const q = keyword.value.toLowerCase()
    return historyRows.value.filter(row => {
      if (filterType.value !== 'all' && row.type !== filterType.value) return false
      if (!q) return true
      return String(row.text || '').toLowerCase().includes(q)
    })
  })

  const pageCount = computed(() => Math.max(1, Math.ceil(filteredRows.value.length / pageSize)))
  const pagedRows = computed(() => {
    const start = (page.value - 1) * pageSize
    return filteredRows.value.slice(start, start + pageSize)
  })

  watch(filteredRows, () => {
    page.value = 1
  })

  watch(pageCount, max => {
    if (page.value > max) page.value = max
  })

  const maxStreak = computed(() =>
    store.habits.reduce((max, item) => Math.max(max, Number(item.streak || 0)), 0),
  )

  const weeklyProgress = computed(() => {
    if (store.habits.length === 0) return 0
    return Math.round((store.doneToday / store.habits.length) * 100)
  })

  const weeklyAdvice = computed(() => {
    if (weeklyProgress.value >= 80) return 'Great rhythm, keep up the current pace.'
    if (weeklyProgress.value >= 50) return 'More than halfway done, completing one more tonight would be great.'
    return 'Start with one small action today, do not aim for perfection.'
  })

  const latestMoodText = computed(() => {
    const latest = store.moodLogs[0]
    if (!latest) return 'No status recorded yet.'
    return `Last was "${latest.mood}", recorded on ${formatTime(latest.at)}.`
  })

  function actionTypeLabel (type = '') {
    const map = {
      complete: 'Check-in Complete',
      recover: 'Make-up Check-in',
      freeze: 'Freeze',
      reminder: 'Reminder Adjust',
      fail_reason: 'Fail Reason',
      create: 'New Habit',
      focus: 'Set as Focus',
    }
    return map[type] || 'Habit Action'
  }

  function formatTime (ts = 0) {
    const date = new Date(Number(ts || 0))
    if (Number.isNaN(date.getTime())) return '--'
    return date.toLocaleString('zh-CN', {
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  function movePage (offset = 0) {
    const target = page.value + offset
    if (target < 1 || target > pageCount.value) return
    page.value = target
  }

  function openDetail (id = '') {
    if (!id) return
    router.push(`/apps/habit/habit/${id}`)
  }

  function openHome () {
    router.push('/apps/habit/board')
  }

  function openActionPage () {
    router.push('/apps/habit/rituals')
  }
</script>

<style scoped>
.habit-history {
  min-height: 100vh;
  padding: 20px;
  background: linear-gradient(168deg, #fffbeb 0%, #fef9e7 20%, #fef3c7 55%, #fde68a 100%);
  color: #1c1917;
}

.history-header {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  align-items: flex-start;
}

.header-kicker {
  margin: 0;
  font-size: 12px;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: #92400e;
}

.history-header h1 {
  margin: 6px 0 0;
}

.history-header p {
  margin: 6px 0 0;
  color: #78716c;
}

.header-actions {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.history-layout {
  margin-top: 12px;
  display: grid;
  grid-template-columns: minmax(0, 1.4fr) minmax(300px, 0.9fr);
  gap: 12px;
}

.panel {
  border: 1.5px solid rgba(251, 191, 36, 0.3);
  border-radius: 20px;
  background: rgba(255, 255, 255, 0.94);
  padding: 14px;
  box-shadow: 0 4px 20px rgba(251, 191, 36, 0.12), inset 0 1px 0 rgba(255,255,255,0.8);
  transition: transform 0.25s cubic-bezier(0.34, 1.56, 0.64, 1), box-shadow 0.25s ease, border-color 0.25s ease;
}

.panel:hover {
  transform: translateY(-3px);
  box-shadow: 0 10px 30px rgba(251, 191, 36, 0.22), inset 0 1px 0 rgba(255,255,255,0.9);
  border-color: rgba(251, 191, 36, 0.45);
}

.panel > header {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  align-items: center;
  position: relative;
}

.panel > header::before {
  content: '';
  position: absolute;
  top: 0;
  left: 14px;
  right: 14px;
  height: 1.5px;
  background: linear-gradient(90deg, transparent, rgba(251, 191, 36, 0.3), transparent);
}

.filters {
  margin-top: 10px;
  display: grid;
  grid-template-columns: 1.3fr 0.8fr;
  gap: 8px;
}

.filters label {
  display: grid;
  gap: 6px;
}

.filters span {
  color: #6f725d;
  font-size: 12px;
}

.filters input,
.filters select {
  border: 1px solid rgba(251, 191, 36, 0.25);
  border-radius: 10px;
  padding: 8px 10px;
  background: linear-gradient(135deg, #fffdf5, #fffbeb);
  min-height: 44px;
  transition: border-color 0.2s ease, box-shadow 0.2s ease;
  color: #1c1917;
}

.filters input:focus,
.filters select:focus {
  outline: none;
  border-color: #f97316;
  box-shadow: 0 0 0 3px rgba(249, 115, 22, 0.1);
}

.filters input:focus-visible,
.filters select:focus-visible {
  outline: 2px solid #f59e0b;
  outline-offset: 2px;
}

.timeline-list {
  margin-top: 10px;
  display: grid;
  gap: 8px;
}

.timeline-item {
  border: 1px solid rgba(251, 191, 36, 0.18);
  border-radius: 12px;
  background: linear-gradient(135deg, #fffdf5, #fffbeb);
  padding: 10px;
  transition: all 0.25s cubic-bezier(0.34, 1.56, 0.64, 1);
  position: relative;
  overflow: hidden;
}

.timeline-item::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  width: 3px;
  height: 100%;
  background: linear-gradient(180deg, #fb923c, #f97316);
  opacity: 0;
  transition: opacity 0.2s ease;
}

.timeline-item:hover {
  border-color: rgba(251, 191, 36, 0.38);
  transform: translateY(-2px);
  box-shadow: 0 6px 16px rgba(251, 191, 36, 0.16);
}

.timeline-item:hover::before {
  opacity: 1;
}

.timeline-top {
  display: flex;
  justify-content: space-between;
  gap: 8px;
}

.timeline-top small {
  color: #7e7a63;
}

.timeline-item p {
  margin: 6px 0 0;
  color: #555846;
}

.summary-grid {
  margin-top: 10px;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}

.summary-grid div {
  border: 1px solid rgba(249, 115, 22, 0.25);
  border-radius: 12px;
  background: linear-gradient(145deg, #fffdf5, #fff7ed, #fffbeb);
  padding: 10px;
  box-shadow: inset 0 1px 0 rgba(255,255,255,0.85);
  transition: all 0.25s ease;
}

.summary-grid div:hover {
  border-color: rgba(251, 191, 36, 0.4);
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(251, 191, 36, 0.15), inset 0 1px 0 rgba(255,255,255,0.9);
}

.summary-grid span {
  display: block;
  color: #92400e;
  font-size: 12px;
  font-weight: 600;
}

.summary-grid strong {
  display: block;
  margin-top: 4px;
  color: #1c1917;
  font-size: 1.1rem;
}

.week-card {
  margin-top: 12px;
  border: 1px solid rgba(249, 115, 22, 0.25);
  border-radius: 14px;
  background: linear-gradient(145deg, #fffdf5, #fff7ed, #fffbeb);
  padding: 12px;
  box-shadow: inset 0 1px 0 rgba(255,255,255,0.85);
  transition: all 0.25s ease;
}

.week-card:hover {
  border-color: rgba(251, 191, 36, 0.35);
  box-shadow: 0 4px 14px rgba(251, 191, 36, 0.15), inset 0 1px 0 rgba(255,255,255,0.9);
}

.week-card h3 {
  margin: 0;
  font-size: 0.9rem;
  font-weight: 700;
  color: #92400e;
}

.week-card p {
  margin: 8px 0 0;
  color: #595e4d;
  font-size: 0.85rem;
}

.progress-wrap {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-top: 8px;
}

.progress-bar-outer {
  flex: 1;
  height: 8px;
  background: rgba(254, 243, 199, 0.8);
  border-radius: 4px;
  overflow: hidden;
  border: 1px solid rgba(251, 191, 36, 0.15);
}

.progress-bar-inner {
  height: 100%;
  background: linear-gradient(90deg, #e87c5a 0%, #f97316 30%, #ea580c 70%, #dc2626 100%);
  border-radius: 4px;
  transition: width 0.8s cubic-bezier(0.4, 0, 0.2, 1);
  box-shadow: 0 0 10px rgba(249, 115, 22, 0.5);
  position: relative;
  overflow: hidden;
}

.progress-bar-inner::after {
  content: '';
  position: absolute;
  top: 0;
  left: -100%;
  width: 50%;
  height: 100%;
  background: linear-gradient(90deg, transparent, rgba(255,255,255,0.4), transparent);
  animation: bar-shimmer 2s ease-in-out infinite;
}

@keyframes bar-shimmer {
  0% { left: -100%; }
  50%, 100% { left: 200%; }
}

.progress-pct {
  font-size: 0.85rem;
  font-weight: 800;
  color: #92400e;
  min-width: 38px;
}

.advice-text {
  font-size: 0.82rem !important;
  color: #78350f !important;
  font-weight: 600;
  margin-top: 6px !important;
}

.mood-dots {
  display: flex;
  gap: 6px;
  margin-top: 8px;
}

.mood-dot {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 0.7rem;
}

.mood-dot.Efficient { background: linear-gradient(135deg, #dcfce7, #bbf7d0); }
.mood-dot.Steady { background: linear-gradient(135deg, #fef3c7, #fde68a); }
.mood-dot.Tired { background: linear-gradient(135deg, #fee2e2, #fecaca); }

.empty-note {
  margin-top: 10px;
  border: 1px dashed rgba(44, 47, 36, 0.16);
  border-radius: 10px;
  padding: 10px;
  color: #686650;
}

.empty-timeline {
  text-align: center;
  padding: 40px 20px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 14px;
}

.empty-timeline-icon {
  width: 72px;
  height: 72px;
  border-radius: 50%;
  background: linear-gradient(135deg, #fef3c7, #fde68a);
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 4px 14px rgba(251, 191, 36, 0.18);
  animation: float-gentle 3s ease-in-out infinite;
}

@keyframes float-gentle {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-4px); }
}

.empty-timeline p {
  color: #92400e;
  font-size: 0.9rem;
  font-weight: 600;
  line-height: 1.6;
  margin: 0;
}

.pagination {
  margin-top: 10px;
  display: flex;
  justify-content: flex-end;
  align-items: center;
  gap: 8px;
  color: #686650;
  font-size: 0.88rem;
}

.ghost-btn,
.mini-btn {
  border: 0;
  border-radius: 10px;
  cursor: pointer;
  background: linear-gradient(145deg, rgba(255,251,243,0.95), rgba(254,243,199,0.85));
  color: #9a3412;
  border: 1.5px solid rgba(249, 115, 22, 0.25);
  transition: all 0.2s cubic-bezier(0.34, 1.56, 0.64, 1);
  min-height: 44px;
  min-width: 44px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.ghost-btn:hover {
  background: rgba(254, 215, 170, 0.75);
  transform: translateY(-2px);
  box-shadow: 0 4px 14px rgba(249, 115, 22, 0.2);
}

.ghost-btn:active {
  transform: translateY(0);
  background: rgba(253, 186, 116, 0.8);
  box-shadow: none;
}

.ghost-btn:focus-visible {
  outline: 2px solid #f59e0b;
  outline-offset: 2px;
}

.ghost-btn {
  padding: 8px 12px;
}

.mini-btn {
  margin-top: 8px;
  padding: 6px 10px;
  font-size: 12px;
}

.mini-btn:hover {
  background: rgba(253, 186, 116, 0.5);
  border-color: rgba(249, 115, 22, 0.4);
  transform: translateY(-1px);
  box-shadow: 0 4px 12px rgba(251, 191, 36, 0.2);
}

.mini-btn:active {
  transform: translateY(0);
  background: rgba(251, 191, 36, 0.4);
  box-shadow: none;
}

.mini-btn:focus-visible {
  outline: 2px solid #f59e0b;
  outline-offset: 2px;
}

@media (max-width: 1080px) {
  .history-layout {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 760px) {
  .habit-history {
    padding: 14px;
  }

  .history-header {
    flex-direction: column;
  }

  .filters {
    grid-template-columns: 1fr;
  }

  .summary-grid {
    grid-template-columns: 1fr;
  }
}
</style>
