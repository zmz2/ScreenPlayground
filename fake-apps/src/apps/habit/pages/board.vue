<template>
  <section class="habit-board" data-testid="habit-board-page">
    <div class="top-glow" />

    <header class="board-header">
      <div class="brand">
        <div class="brand-icon">
          <svg fill="none" height="20" viewBox="0 0 24 24" width="20">
            <rect
              fill="#fef3c7"
              height="18"
              rx="3"
              stroke="#f59e0b"
              stroke-width="1.5"
              width="18"
              x="3"
              y="4"
            />
            <path
              d="M8 10L11 13L16 8"
              stroke="#f59e0b"
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
            />
            <circle
              cx="17"
              cy="7"
              fill="#fff"
              opacity="0.9"
              r="1.2"
            />
          </svg>
          <div class="brand-icon-pulse" />
        </div>
        <div>
          <p class="header-kicker">Today's Progress</p>
          <h1>Habit Board</h1>
        </div>
      </div>
      <div class="header-actions">
        <div class="level-badge">
          <span class="level-icon">⭐</span>
          <span>Lv.{{ store.level }}</span>
        </div>
        <button class="ghost-btn" type="button" @click="router.push('/apps/habit')">Overview</button>
        <button class="ghost-btn" type="button" @click="router.push('/apps/habit/rituals')">Make-up</button>
        <button class="ghost-btn" type="button" @click="router.push('/apps/habit/challenge')">Records</button>
        <button class="solid-btn" data-testid="habit-open-create" type="button" @click="showCreate = true">+ Create</button>
      </div>
    </header>

    <!-- Progress Banner -->
    <div class="progress-banner" :class="{ 'banner-celebrate': isAllDone }">
      <div class="banner-left">
        <span class="banner-icon">{{ isAllDone ? '🎉' : completionPercent >= 75 ? '⚡' : completionPercent >= 50 ? '🌟' : '🌱' }}</span>
        <span class="banner-text">
          <template v-if="isAllDone">Amazing! All done for today!</template>
          <template v-else-if="completionPercent >= 75">Almost there! Push through!</template>
          <template v-else-if="completionPercent >= 50">More than halfway! Keep going!</template>
          <template v-else>Make a little progress every day</template>
        </span>
      </div>
      <div class="banner-right">
        <div class="banner-bar">
          <div class="banner-fill" :style="{ width: completionPercent + '%' }" />
        </div>
        <span class="banner-pct">{{ completionPercent }}%</span>
      </div>
    </div>

    <section class="board-layout">
      <article class="panel list-panel">
        <div class="panel-header">
          <span class="panel-title">Today's Habits</span>
          <span class="panel-count">{{ store.doneToday }}/{{ store.habits.length }}</span>
        </div>

        <div v-if="habits.length > 0" class="habit-list">
          <article
            v-for="habit in habits"
            :key="habit.id"
            class="habit-row"
            :class="{
              active: habit.id === activeId,
              completed: habit.doneToday,
              'hot-streak': habit.streak >= 7,
              'milestone-14': habit.streak >= 14,
              'milestone-30': habit.streak >= 30
            }"
            :data-testid="`habit-list-row-${habit.id}`"
            :style="{ '--group-color': getGroupColor(habit.group) }"
            @click="activeId = habit.id"
          >
            <div class="row-accent" />
            <div
              class="check-btn"
              :class="habit.doneToday ? 'done' : 'todo'"
              @click.stop="toggleHabit(habit)"
            >
              <svg
                v-if="habit.doneToday"
                fill="none"
                height="14"
                viewBox="0 0 24 24"
                width="14"
              ><path
                d="M5 13l4 4L19 7"
                stroke="currentColor"
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="3"
              /></svg>
              <svg
                v-else
                fill="none"
                height="14"
                viewBox="0 0 24 24"
                width="14"
              ><circle
                cx="12"
                cy="12"
                r="9"
                stroke="currentColor"
                stroke-width="2"
              /></svg>
            </div>
            <div class="row-main">
              <div class="row-title-row">
                <h3>{{ habit.name }}</h3>
                <v-tooltip v-if="habit.streak >= 30" location="top" text="30-Day Milestone!">
                  <template #activator="{ props }">
                    <span v-bind="props" class="milestone-badge milestone-30-badge">🏆</span>
                  </template>
                </v-tooltip>
                <v-tooltip v-else-if="habit.streak >= 14" location="top" text="14-Day Streak!">
                  <template #activator="{ props }">
                    <span v-bind="props" class="milestone-badge milestone-14-badge">🌟</span>
                  </template>
                </v-tooltip>
                <v-tooltip v-else-if="habit.streak >= 7" location="top" text="7-Day Streak! Keep it up!">
                  <template #activator="{ props }">
                    <span v-bind="props" class="flame-badge">🔥</span>
                  </template>
                </v-tooltip>
              </div>
              <div class="row-meta">
                <span class="group-tag" :class="habit.group">{{ groupIcon(habit.group) }} {{ habit.group }}</span>
                <v-tooltip location="top" :text="`Checked in for ${habit.streak} days`">
                  <template #activator="{ props }">
                    <span v-bind="props" class="streak-num" :class="{ 'streak-hot': habit.streak >= 7 }">🔥 {{ habit.streak }} days</span>
                  </template>
                </v-tooltip>
              </div>
            </div>
            <span class="status-badge" :class="habit.doneToday ? 'done' : 'todo'">
              {{ habit.doneToday ? '✓' : '○' }}
            </span>
          </article>
        </div>
        <div v-else class="empty-list">
          <div class="empty-illustration">
            <svg fill="none" height="40" viewBox="0 0 24 24" width="40">
              <path
                d="M12 22C12 22 4 18 4 11C4 7 7 4 9 4C10.5 4 11.5 5 12 5.5C12.5 5 13.5 4 15 4C17 4 20 7 20 11C20 18 12 22 12 22Z"
                fill="#f59e0b"
                stroke="#d97706"
                stroke-linejoin="round"
                stroke-width="1.5"
              />
              <path d="M12 22V14" stroke="#d97706" stroke-linecap="round" stroke-width="1.5" />
              <path d="M9 16C9 16 10 15 12 15C14 15 15 16 15 16" stroke="#d97706" stroke-linecap="round" stroke-width="1.5" />
            </svg>
          </div>
          <p>No habits yet,<br>create your first one to start tracking</p>
        </div>
      </article>

      <aside class="panel side-panel">
        <template v-if="activeHabit">
          <div class="detail-top">
            <div class="detail-title-row">
              <h2>{{ activeHabit.name }}</h2>
              <span class="streak-chip" :class="{ hot: activeHabit.streak >= 7 }">
                🔥 {{ activeHabit.streak }} days
              </span>
            </div>
            <p class="detail-note">{{ activeHabit.note || 'Set a small, achievable goal for yourself and make a little progress each day.' }}</p>
          </div>

          <div class="detail-stats">
            <div class="stat-card">
              <span class="stat-icon">📁</span>
              <span class="stat-label">Group</span>
              <span class="stat-value">{{ activeHabit.group }}</span>
            </div>
            <div class="stat-card">
              <span class="stat-icon">⏰</span>
              <span class="stat-label">Reminder</span>
              <span class="stat-value">{{ activeHabit.time }}</span>
            </div>
            <div class="stat-card">
              <span class="stat-icon">🎯</span>
              <span class="stat-label">Weekly Target</span>
              <span class="stat-value">{{ activeHabit.target }} times</span>
            </div>
            <div class="stat-card">
              <span class="stat-icon">📈</span>
              <span class="stat-label">Current Streak</span>
              <span class="stat-value">{{ activeHabit.streak }} days</span>
            </div>
          </div>

          <!-- Mini Calendar Heatmap -->
          <div class="mini-calendar">
            <div class="calendar-label">
              <span>Last 30 Days</span>
              <span v-if="activeHabit.streak >= 7" class="streak-fire-label">🔥 {{ activeHabit.streak }} Day Streak</span>
            </div>
            <div class="mini-grid">
              <div
                v-for="day in last30Days"
                :key="day.date"
                class="mini-day"
                :class="day.status"
                :title="day.dateStr"
              />
            </div>
          </div>

          <div class="focus-actions">
            <button
              v-if="!activeHabit.doneToday"
              class="solid-btn complete-btn"
              data-testid="habit-quick-complete"
              type="button"
              @click="handleComplete"
            >
              <svg
                fill="none"
                height="16"
                viewBox="0 0 24 24"
                width="16"
              ><path
                d="M5 13l4 4L19 7"
                stroke="currentColor"
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2.5"
              /></svg>
              Complete Today's Check-in
            </button>
            <button
              v-else
              class="ghost-btn uncomplete-btn"
              data-testid="habit-quick-uncomplete"
              type="button"
              @click="handleUncomplete"
            >
              Undo
            </button>
            <button class="ghost-btn detail-btn" data-testid="habit-open-detail" type="button" @click="router.push(`/apps/habit/habit/${activeHabit.id}`)">
              View Details →
            </button>
          </div>
        </template>
        <div v-else class="empty-detail">
          <div class="empty-detail-illustration">
            <svg fill="none" height="32" viewBox="0 0 24 24" width="32">
              <path
                d="M9 12l2 2 4-4"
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
          <p>Select a habit from<br>the list on the left</p>
        </div>
      </aside>
    </section>

    <v-dialog v-model="showCreate" max-width="460">
      <v-card class="create-card">
        <div class="create-header">
          <div class="create-icon">+</div>
          <h3>Create Habit</h3>
        </div>
        <v-text-field v-model="createForm.name" density="comfortable" label="Name" placeholder="e.g.: Evening walk for 15 minutes" />
        <v-select v-model="createForm.target" density="comfortable" :items="[3, 4, 5, 6, 7]" label="Weekly Target" />
        <v-select v-model="createForm.time" density="comfortable" :items="['Morning', 'Afternoon', 'Evening', 'All Day']" label="Reminder Time" />
        <v-select v-model="createForm.group" density="comfortable" :items="['Health', 'Learning', 'Focus', 'Lifestyle', 'Exercise', 'Meditation', 'Social']" label="Group" />
        <div class="d-flex justify-end gap-2 mt-2">
          <v-btn color="secondary" variant="text" @click="showCreate = false">Cancel</v-btn>
          <v-btn color="primary" data-testid="habit-create-submit" :disabled="!createForm.name.trim()" @click="createHabit">Create</v-btn>
        </div>
      </v-card>
    </v-dialog>

    <!-- Toast Notification -->
    <transition name="toast-fade">
      <aside v-if="toastText" class="toast" :class="toastType">
        <svg
          v-if="toastType === 'success'"
          fill="none"
          height="16"
          viewBox="0 0 24 24"
          width="16"
        >
          <path d="M9 12l2 2 4-4m5 2a9 9 0 11-18 0 9 9 0 0118 0z" stroke="currentColor" stroke-width="2" />
        </svg>
        {{ toastText }}
      </aside>
    </transition>
  </section>
</template>

<script setup>
  import { computed, onMounted, reactive, ref, watch } from 'vue'
  import { useHabitStore } from '@/apps/habit/stores/habit'

  const router = useRouter()
  const store = useHabitStore()
  const activeId = ref('')
  const showCreate = ref(false)
  const createForm = reactive({
    name: '',
    target: 4,
    time: 'All Day',
    group: 'Lifestyle',
    note: '',
  })
  const toastText = ref('')
  const toastType = ref('success')
  let toastTimer = null
  let toggleTimer = null

  function showToast (message, type = 'success', duration = 2500) {
    if (toastTimer) clearTimeout(toastTimer)
    toastText.value = message
    toastType.value = type
    toastTimer = setTimeout(() => {
      toastText.value = ''
    }, duration)
  }

  onMounted(async () => {
    store.ensureNewDay()
    if (store.habits.length === 0) await store.loadHabits()
  })

  const habits = computed(() =>
    store.habits.toSorted((a, b) => {
      if (a.doneToday !== b.doneToday) return a.doneToday ? 1 : -1
      return Number(b.streak || 0) - Number(a.streak || 0)
    }),
  )

  watch(habits, rows => {
    if (rows.length === 0) {
      activeId.value = ''
      return
    }
    if (!activeId.value || !rows.some(item => item.id === activeId.value)) {
      activeId.value = rows[0].id
    }
  }, { immediate: true })

  const activeHabit = computed(() =>
    habits.value.find(item => item.id === activeId.value) || habits.value[0] || null,
  )

  const completionPercent = computed(() => {
    if (store.habits.length === 0) return 0
    return Math.round((store.doneToday / store.habits.length) * 100)
  })

  const isAllDone = computed(() =>
    store.habits.length > 0 && store.habits.every(h => h.doneToday),
  )

  const last30Days = computed(() => {
    if (!activeHabit.value) return []
    const habit = activeHabit.value
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const days = []
    const checkinSet = new Set(habit.checkinHistory || [])
    for (let i = 29; i >= 0; i--) {
      const d = new Date(today)
      d.setDate(d.getDate() - i)
      const y = d.getFullYear()
      const m = String(d.getMonth() + 1).padStart(2, '0')
      const day = String(d.getDate()).padStart(2, '0')
      const dateStr = `${m}/${day}`
      const dateKey = `${y}-${m}-${day}`
      let status = 'future'
      if (i === 0) {
        status = habit.doneToday ? 'done' : 'todo'
      } else if (checkinSet.has(dateKey)) {
        status = 'done'
      }
      days.push({ date: dateKey, dateStr, status })
    }
    return days
  })

  function getGroupColor (group) {
    const map = { Health: '#ef4444', Learning: '#3b82f6', Focus: '#a855f7', Lifestyle: '#22c55e' }
    return map[group] || '#22c55e'
  }

  function groupIcon (group) {
    const map = { Health: '💪', Learning: '📚', Focus: '🎯', Lifestyle: '🌿' }
    return map[group] || '🌿'
  }

  function toggleHabit (habit) {
    if (toggleTimer) return
    toggleTimer = setTimeout(() => {
      toggleTimer = null
    }, 500)
    if (habit.doneToday) {
      // Already completed state, click to undo
      store.uncompleteHabit(habit.id)
      showToast(`Undone "${habit.name}" check-in`)
    } else {
      const ok = store.completeHabit(habit.id)
      if (!ok) {
        showToast(store.validationMessage || 'Check-in failed, please verify requirements are met', 'error')
        return
      }
      showToast(`"${habit.name}" check-in completed!`)
    }
  }

  function handleComplete () {
    if (!activeHabit.value || activeHabit.value.doneToday) return
    store.completeHabit(activeHabit.value.id)
    showToast(`"${activeHabit.value.name}" check-in completed!`)
  }

  function handleUncomplete () {
    if (!activeHabit.value || !activeHabit.value.doneToday) return
    store.uncompleteHabit(activeHabit.value.id)
    showToast(`Undone "${activeHabit.value.name}" check-in`)
  }

  async function createHabit () {
    const ok = await store.addHabit(
      createForm.name,
      createForm.target,
      createForm.note,
      createForm.time,
      createForm.group,
    )
    if (!ok) {
      showToast(store.validationMessage || 'Failed to create habit', 'error')
      return
    }
    showCreate.value = false
    createForm.name = ''
    createForm.target = 4
    createForm.time = 'All Day'
    createForm.group = 'Lifestyle'
    createForm.note = ''
  }
</script>

<style scoped>
/* === PREMIUM WARM CSS === */
.habit-board {
  min-height: 100vh;
  padding: 20px;
  background: linear-gradient(168deg, #fffbeb 0%, #fef9e7 20%, #fef3c7 55%, #fde68a 100%);
  color: #1c1917;
  position: relative;
}

.top-glow {
  position: absolute;
  top: -60px;
  left: 50%;
  transform: translateX(-50%);
  width: 300px;
  height: 120px;
  background: radial-gradient(ellipse, rgba(251, 191, 36, 0.3) 0%, transparent 70%);
  pointer-events: none;
}

/* Header */
.board-header {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  align-items: center;
  margin-bottom: 14px;
  position: relative;
  z-index: 2;
}

.brand {
  display: flex;
  align-items: center;
  gap: 10px;
}

.brand-icon {
  width: 46px;
  height: 46px;
  border-radius: 14px;
  background: linear-gradient(135deg, #fff7ed, #fde68a);
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 4px 12px rgba(251, 191, 36, 0.25), inset 0 1px 0 rgba(255,255,255,0.8);
  position: relative;
  overflow: visible;
  border: 1.5px solid rgba(251, 191, 36, 0.2);
}

.brand-icon-pulse {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: 50px;
  height: 50px;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(251, 191, 36, 0.35) 0%, transparent 70%);
  animation: icon-pulse 2.5s ease-in-out infinite;
  pointer-events: none;
  z-index: -1;
}

@keyframes icon-pulse {
  0%, 100% { opacity: 0.4; transform: translate(-50%, -50%) scale(0.85); }
  50% { opacity: 0.7; transform: translate(-50%, -50%) scale(1.15); }
}

.header-kicker {
  margin: 0;
  font-size: 0.65rem;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: #78350f;
  font-weight: 700;
}

.board-header h1 {
  margin: 3px 0 0;
  color: #1c1917;
  font-size: 1.5rem;
}

.header-actions {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.ghost-btn {
  padding: 8px 14px;
  border-radius: 12px;
  border: 1.5px solid rgba(249, 115, 22, 0.4);
  background: rgba(255, 255, 255, 0.8);
  color: #9a3412;
  font-size: 0.85rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s cubic-bezier(0.34, 1.56, 0.64, 1);
  backdrop-filter: blur(4px);
  min-height: 44px;
  min-width: 44px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.ghost-btn:hover {
  background: rgba(255, 255, 255, 0.98);
  border-color: #f97316;
  transform: translateY(-2px);
  box-shadow: 0 4px 14px rgba(249, 115, 22, 0.2);
}

.ghost-btn:active {
  transform: translateY(0);
  background: rgba(254, 243, 199, 0.92);
  box-shadow: none;
}

.ghost-btn:focus-visible {
  outline: 2px solid #f59e0b;
  outline-offset: 2px;
}

.uncomplete-btn {
  border-color: rgba(156, 163, 175, 0.6);
  color: #6b7280;
}

.uncomplete-btn:hover {
  background: rgba(249, 250, 251, 0.98);
  border-color: #9ca3af;
}

.solid-btn {
  padding: 8px 16px;
  background: linear-gradient(135deg, #e87c5a 0%, #f97316 40%, #ea580c 80%, #dc2626 100%);
  color: white;
  border: none;
  border-radius: 12px;
  font-size: 0.85rem;
  font-weight: 700;
  cursor: pointer;
  box-shadow: 0 4px 14px rgba(249, 115, 22, 0.5), inset 0 1px 0 rgba(255,255,255,0.3);
  transition: all 0.2s cubic-bezier(0.34, 1.56, 0.64, 1);
  min-height: 44px;
  min-width: 44px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  position: relative;
  overflow: hidden;
}

.solid-btn::before {
  content: '';
  position: absolute;
  top: 0;
  left: -100%;
  width: 60%;
  height: 100%;
  background: linear-gradient(90deg, transparent, rgba(255,255,255,0.3), transparent);
  transition: left 0.5s ease;
}

.solid-btn:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 24px rgba(249, 115, 22, 0.6), inset 0 1px 0 rgba(255,255,255,0.35);
  background: linear-gradient(135deg, #f0885a 0%, #fb8420 40%, #f0550a 80%, #c42020 100%);
}

.solid-btn:hover::before {
  left: 150%;
}

.solid-btn:active {
  transform: translateY(0);
  box-shadow: 0 3px 10px rgba(249, 115, 22, 0.45);
}

.solid-btn:focus-visible {
  outline: 2px solid #f59e0b;
  outline-offset: 2px;
}

.level-badge {
  display: flex;
  align-items: center;
  gap: 5px;
  padding: 6px 14px;
  border-radius: 20px;
  background: linear-gradient(135deg, #fef3c7, #fde68a);
  border: 1.5px solid rgba(251, 191, 36, 0.4);
  box-shadow: 0 3px 10px rgba(251, 191, 36, 0.2), inset 0 1px 0 rgba(255,255,255,0.6);
  font-size: 0.82rem;
  font-weight: 800;
  color: #92400e;
}

.level-icon {
  font-size: 0.85rem;
}

/* Progress Banner */
.progress-banner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 14px 18px;
  background: linear-gradient(135deg, #fff7ed, #fffbeb, #fef3c7);
  border: 1.5px solid rgba(249, 115, 22, 0.45);
  border-radius: 18px;
  margin-bottom: 14px;
  box-shadow: 0 4px 20px rgba(249, 115, 22, 0.2), inset 0 1px 0 rgba(255,255,255,0.8);
  position: relative;
  z-index: 2;
}

.progress-banner.banner-celebrate {
  background: linear-gradient(135deg, #fff7ed, #fed7aa, #fde68a);
  border-color: rgba(249, 115, 22, 0.6);
  box-shadow: 0 6px 28px rgba(249, 115, 22, 0.3), inset 0 1px 0 rgba(255,255,255,0.85);
  animation: banner-celebrate 0.5s cubic-bezier(0.34, 1.56, 0.64, 1);
}

@keyframes banner-celebrate {
  0% { transform: scale(0.97); }
  50% { transform: scale(1.01); }
  100% { transform: scale(1); }
}

.banner-left {
  display: flex;
  align-items: center;
  gap: 10px;
}

.banner-icon {
  font-size: 1.1rem;
}

.banner-text {
  font-size: 0.9rem;
  font-weight: 700;
  color: #92400e;
}

.banner-right {
  display: flex;
  align-items: center;
  gap: 10px;
}

.banner-bar {
  width: 100px;
  height: 8px;
  background: rgba(254, 243, 199, 0.7);
  border-radius: 4px;
  overflow: hidden;
  box-shadow: inset 0 1px 2px rgba(146, 64, 14, 0.08), inset 0 -1px 0 rgba(255,255,255,0.5);
  border: 1px solid rgba(251, 191, 36, 0.1);
}

.banner-fill {
  height: 100%;
  background: linear-gradient(90deg, #fb923c, #f97316, #ea580c);
  border-radius: 4px;
  transition: width 0.8s cubic-bezier(0.4, 0, 0.2, 1);
  position: relative;
  overflow: hidden;
  box-shadow: 0 0 8px rgba(249, 115, 22, 0.4);
}

.banner-fill::after {
  content: '';
  position: absolute;
  top: 0;
  left: -100%;
  width: 60%;
  height: 100%;
  background: linear-gradient(90deg, transparent, rgba(255,255,255,0.5), transparent);
  animation: banner-shine 2.5s ease-in-out infinite;
}

@keyframes banner-shine {
  0% { left: -100%; }
  50%, 100% { left: 200%; }
}

.banner-pct {
  font-size: 0.85rem;
  font-weight: 800;
  color: #92400e;
  min-width: 36px;
}

/* Layout */
.board-layout {
  display: grid;
  grid-template-columns: minmax(0, 1.5fr) minmax(300px, 1fr);
  gap: 12px;
  position: relative;
  z-index: 2;
}

.panel {
  border-radius: 20px;
  background: rgba(255, 255, 255, 0.94);
  border: 1.5px solid rgba(251, 191, 36, 0.3);
  box-shadow: 0 4px 20px rgba(251, 191, 36, 0.12), inset 0 1px 0 rgba(255,255,255,0.8);
  overflow: hidden;
  transition: transform 0.3s cubic-bezier(0.34, 1.56, 0.64, 1), box-shadow 0.3s ease, border-color 0.3s ease;
}

.panel:hover {
  transform: translateY(-4px);
  box-shadow: 0 14px 40px rgba(251, 191, 36, 0.25), inset 0 1px 0 rgba(255,255,255,0.9);
  border-color: rgba(251, 191, 36, 0.45);
}

.panel:focus-within {
  outline: 2px solid #f59e0b;
  outline-offset: 2px;
}

.panel-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 16px;
  border-bottom: 1px solid rgba(251, 191, 36, 0.1);
  position: relative;
}

.panel-header::before {
  content: '';
  position: absolute;
  top: 0;
  left: 16px;
  right: 16px;
  height: 1.5px;
  background: linear-gradient(90deg, transparent, rgba(251, 191, 36, 0.3), transparent);
}

.panel-title {
  font-size: 0.88rem;
  font-weight: 700;
  color: #1c1917;
}

.panel-count {
  font-size: 0.75rem;
  color: #92400e;
  background: #fef3c7;
  padding: 2px 10px;
  border-radius: 20px;
  font-weight: 600;
}

.habit-list {
  padding: 8px;
  display: grid;
  gap: 6px;
  max-height: 70vh;
  overflow-y: auto;
}

.habit-row {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 12px 12px 14px;
  background: rgba(255, 255, 255, 0.75);
  border-radius: 14px;
  border: 1.5px solid transparent;
  cursor: pointer;
  transition: all 0.25s cubic-bezier(0.34, 1.56, 0.64, 1);
  position: relative;
  overflow: hidden;
}

.habit-row:focus-visible {
  outline: 2px solid #f59e0b;
  outline-offset: 2px;
}

.habit-row:hover {
  background: rgba(255, 255, 255, 0.98);
  border-color: rgba(251, 191, 36, 0.35);
  transform: translateX(3px);
  box-shadow: 0 4px 16px rgba(251, 191, 36, 0.15);
}

.habit-row.active {
  background: #fffbeb;
  border-color: #f59e0b;
  box-shadow: 0 4px 16px rgba(251, 191, 36, 0.2);
}

.habit-row.active::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 2px;
  background: linear-gradient(90deg, #f59e0b, #f97316);
  border-radius: 2px 2px 0 0;
}

.habit-row.completed {
  opacity: 0.78;
}

.habit-row.completed .row-title-row h3 {
  text-decoration: line-through;
  text-decoration-color: rgba(251, 191, 36, 0.4);
}

.habit-row.completed .row-accent {
  background: linear-gradient(180deg, #22c55e, #16a34a) !important;
  box-shadow: 0 0 6px rgba(34, 197, 94, 0.4);
}

.habit-row.hot-streak {
  background: linear-gradient(135deg, #fffbeb, #fef3c7);
  animation: hot-pulse 2s ease-in-out infinite;
}

@keyframes hot-pulse {
  0%, 100% { box-shadow: 0 0 0 0 rgba(245, 158, 11, 0.15); }
  50% { box-shadow: 0 0 0 4px rgba(245, 158, 11, 0.08); }
}

.habit-row.milestone-14 {
  background: linear-gradient(135deg, #fffdf5, #fff7ed, #fef3c7);
  animation: milestone-14-pulse 2s ease-in-out infinite;
}

@keyframes milestone-14-pulse {
  0%, 100% { box-shadow: 0 0 0 0 rgba(251,191,36,0.2); }
  50% { box-shadow: 0 0 0 5px rgba(251,191,36,0.1); }
}

.habit-row.milestone-30 {
  background: linear-gradient(135deg, #fef3c7, #fde68a, #fcd34d);
  animation: milestone-30-pulse 1.8s ease-in-out infinite;
}

@keyframes milestone-30-pulse {
  0%, 100% { box-shadow: 0 0 0 0 rgba(251,191,36,0.25); }
  50% { box-shadow: 0 0 0 6px rgba(251,191,36,0.12); }
}

.milestone-badge {
  font-size: 0.85rem;
  animation: badge-glow 1.5s ease-in-out infinite;
}

@keyframes badge-glow {
  0%, 100% { transform: scale(1); filter: drop-shadow(0 0 2px rgba(251,191,36,0.5)); }
  50% { transform: scale(1.2); filter: drop-shadow(0 0 6px rgba(251,191,36,0.8)); }
}

.milestone-14-badge { filter: drop-shadow(0 0 4px rgba(251,191,36,0.7)); }
.milestone-30-badge { filter: drop-shadow(0 0 6px rgba(251,191,36,0.9)); animation: badge-glow-gold 1.5s ease-in-out infinite; }

@keyframes badge-glow-gold {
  0%, 100% { transform: scale(1); filter: drop-shadow(0 0 4px rgba(251,191,36,0.6)); }
  50% { transform: scale(1.25); filter: drop-shadow(0 0 10px rgba(251,191,36,1)); }
}

@keyframes milestone-pop {
  0% { transform: scale(0) translateY(5px); opacity: 0; }
  100% { transform: scale(1) translateY(0); opacity: 1; }
}

.flame-badge {
  font-size: 0.8rem;
  animation: flame-flicker 1.5s ease-in-out infinite alternate;
}

@keyframes flame-flicker {
  0% { transform: scale(1) rotate(-3deg); }
  100% { transform: scale(1.1) rotate(3deg); }
}

.row-accent {
  position: absolute;
  left: 0;
  top: 0;
  bottom: 0;
  width: 3px;
  background: var(--group-color, #f59e0b);
}

.check-btn {
  width: 44px;
  height: 44px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  cursor: pointer;
  transition: all 0.25s ease;
  border: 2px solid #e7e5e4;
  background: linear-gradient(145deg, #ffffff, #fefefe);
  position: relative;
  z-index: 1;
  min-width: 44px;
}

.check-btn:focus-visible {
  outline: 2px solid #f59e0b;
  outline-offset: 2px;
}

.check-btn.done {
  background: linear-gradient(145deg, #f59e0b, #f97316);
  border-color: #f59e0b;
  color: white;
  animation: check-bounce 0.5s cubic-bezier(0.34, 1.56, 0.64, 1);
}

@keyframes check-bounce {
  0% { transform: scale(1); }
  30% { transform: scale(1.3); }
  60% { transform: scale(0.9); }
  100% { transform: scale(1); }
}

.check-btn.todo:hover {
  border-color: #f59e0b;
  background: linear-gradient(145deg, #fffbeb, #fef3c7);
  transform: scale(1.1);
  box-shadow: 0 0 0 3px rgba(245, 158, 11, 0.15);
}

.check-btn:active {
  transform: scale(0.9);
  box-shadow: 0 1px 4px rgba(0,0,0,0.12);
}

.row-main {
  flex: 1;
  min-width: 0;
}

.row-title-row {
  display: flex;
  align-items: center;
  gap: 5px;
}

.row-main h3 {
  margin: 0;
  color: #1c1917;
  font-size: 0.92rem;
  font-weight: 600;
}

.flame-badge {
  font-size: 0.8rem;
}

.row-meta {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 4px;
  flex-wrap: wrap;
}

.group-tag {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  font-size: 0.68rem;
  font-weight: 700;
  padding: 3px 9px;
  border-radius: 999px;
  border: 1px solid;
}

.group-tag.Health { background: #fef2f2; color: #b91c1c; border-color: rgba(220,38,38,0.25); }
.group-tag.Learning { background: #eff6ff; color: #1d4ed8; border-color: rgba(37,99,235,0.25); }
.group-tag.Focus { background: #faf5ff; color: #7e22ce; border-color: rgba(147,51,234,0.25); }
.group-tag.Lifestyle { background: #f0fdf4; color: #15803d; border-color: rgba(22,163,74,0.25); }

.streak-num {
  font-size: 0.75rem;
  color: #9a3412;
  font-weight: 600;
  letter-spacing: 0.01em;
  transition: color 0.2s ease;
}

.streak-num.streak-hot {
  color: #c2410c;
  font-weight: 700;
}

.status-badge {
  width: 26px;
  height: 26px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 0.72rem;
  font-weight: 700;
  flex-shrink: 0;
}

.status-badge.done {
  background: linear-gradient(135deg, #f59e0b, #f97316);
  color: white;
}

.status-badge.todo {
  background: #fef3c7;
  color: #92400e;
  border: 1.5px solid rgba(251, 191, 36, 0.3);
}

/* Side Panel */
.side-panel {
  padding: 0;
  position: sticky;
  top: 20px;
}

.detail-top {
  padding: 16px;
  border-bottom: 1px solid rgba(251, 191, 36, 0.1);
  position: relative;
}

.detail-top::before {
  content: '';
  position: absolute;
  top: 0;
  left: 16px;
  right: 16px;
  height: 2px;
  background: linear-gradient(90deg, #f59e0b, #f97316);
  border-radius: 0 0 2px 2px;
}

.detail-title-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.detail-title-row h2 {
  margin: 0;
  color: #1c1917;
  font-size: 1.05rem;
}

.streak-chip {
  padding: 4px 10px;
  border-radius: 20px;
  background: #fef3c7;
  color: #92400e;
  font-size: 0.72rem;
  font-weight: 700;
  border: 1px solid rgba(251, 191, 36, 0.2);
}

.streak-chip.hot {
  background: linear-gradient(135deg, #fff0e8, #fed7c6, #fcd9c2);
  color: #c2410c;
  border-color: rgba(249, 115, 22, 0.6);
  box-shadow: 0 0 18px rgba(249, 115, 22, 0.5), inset 0 1px 0 rgba(255,255,255,0.5);
  animation: streak-glow 1.8s ease-in-out infinite;
}

@keyframes streak-glow {
  0%, 100% { box-shadow: 0 0 10px rgba(249, 115, 22, 0.35), 0 0 4px rgba(249,115,22,0.2); }
  50% { box-shadow: 0 0 22px rgba(249, 115, 22, 0.6), 0 0 8px rgba(249,115,22,0.3); }
}

.detail-note {
  margin: 8px 0 0;
  color: #665d56;
  font-size: 0.85rem;
}

.detail-stats {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 8px;
  padding: 12px 16px;
}

.stat-card {
  background: linear-gradient(145deg, #fffdf5, #fffbeb);
  border-radius: 12px;
  padding: 10px;
  text-align: center;
  border: 1px solid rgba(251, 191, 36, 0.2);
  box-shadow: inset 0 1px 0 rgba(255,255,255,0.85);
  transition: all 0.25s cubic-bezier(0.34, 1.56, 0.64, 1);
}

.stat-card:hover {
  border-color: rgba(251, 191, 36, 0.4);
  transform: translateY(-3px);
  box-shadow: 0 6px 18px rgba(251, 191, 36, 0.2), inset 0 1px 0 rgba(255,255,255,0.9);
}

.stat-icon {
  font-size: 1rem;
  display: block;
  margin-bottom: 4px;
}

.stat-label {
  display: block;
  color: #92400e;
  font-size: 0.72rem;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  font-weight: 700;
}

.stat-value {
  display: block;
  margin-top: 4px;
  color: #1c1917;
  font-weight: 700;
  font-size: 0.9rem;
}

/* Mini Calendar */
.mini-calendar {
  margin: 0 16px 12px;
  background: #fffbeb;
  border-radius: 14px;
  padding: 12px;
  border: 1px solid rgba(251, 191, 36, 0.15);
}

.calendar-label {
  font-size: 0.75rem;
  font-weight: 700;
  color: #1c1917;
  margin-bottom: 8px;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.streak-fire-label {
  font-size: 0.7rem;
  color: #dc2626;
  background: #fef2f2;
  padding: 2px 8px;
  border-radius: 8px;
  animation: fire-label 1.5s ease-in-out infinite;
}

@keyframes fire-label {
  0%, 100% { opacity: 0.8; }
  50% { opacity: 1; }
}

.mini-grid {
  display: grid;
  grid-template-columns: repeat(10, 1fr);
  gap: 3px;
}

.mini-day {
  aspect-ratio: 1;
  border-radius: 3px;
  background: #fef3c7;
  transition: all 0.15s ease;
}

.mini-day.done {
  background: linear-gradient(135deg, #f59e0b, #f97316);
}

.mini-day.miss {
  background: #fca5a5;
  border: 1px solid #f87171;
}

.mini-day.todo {
  background: #fef9c3;
  border: 1px solid #fbbf24;
}

.mini-day.future {
  background: #f3f4f6;
  opacity: 0.4;
}

.mini-day:hover {
  transform: scale(1.25);
  box-shadow: 0 2px 6px rgba(0,0,0,0.1);
}

/* Focus Actions */
.focus-actions {
  padding: 12px 16px 16px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  border-top: 1px solid rgba(251, 191, 36, 0.1);
  margin-top: 4px;
}

.complete-btn {
  width: 100%;
  justify-content: center;
  padding: 14px 18px;
  font-size: 0.98rem;
  background: linear-gradient(135deg, #e87c5a 0%, #f97316 40%, #ea580c 80%, #dc2626 100%);
  box-shadow: 0 4px 16px rgba(249, 115, 22, 0.5), inset 0 1px 0 rgba(255,255,255,0.3);
}

.complete-btn:not(:disabled) {
  animation: complete-pulse 2s ease-in-out infinite;
}

@keyframes complete-pulse {
  0%, 100% { box-shadow: 0 4px 14px rgba(249, 115, 22, 0.45), inset 0 1px 0 rgba(255,255,255,0.3); }
  50% { box-shadow: 0 6px 24px rgba(249, 115, 22, 0.65), 0 0 0 4px rgba(249, 115, 22, 0.15), inset 0 1px 0 rgba(255,255,255,0.3); }
}

.detail-btn {
  width: 100%;
  text-align: center;
}

/* Empty States */
.empty-list {
  text-align: center;
  padding: 48px 24px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
}

.empty-illustration {
  width: 80px;
  height: 80px;
  border-radius: 20px;
  background: linear-gradient(135deg, #fef3c7, #fde68a);
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 4px 16px rgba(251, 191, 36, 0.2);
  animation: float-gentle 3s ease-in-out infinite;
}

@keyframes float-gentle {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-4px); }
}

.empty-icon {
  font-size: 2.5rem;
  display: block;
  margin-bottom: 12px;
}

.empty-list p {
  margin: 0;
  color: #92400e;
  font-size: 0.9rem;
  font-weight: 600;
  line-height: 1.5;
}

.empty-detail {
  text-align: center;
  padding: 60px 20px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
}

.empty-detail-illustration {
  width: 72px;
  height: 72px;
  border-radius: 50%;
  background: linear-gradient(135deg, #fef3c7, #fde68a);
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 4px 14px rgba(251, 191, 36, 0.18);
}

.empty-detail-icon {
  font-size: 2.5rem;
  display: block;
  margin-bottom: 12px;
}

.empty-detail p {
  color: #92400e;
  font-size: 0.9rem;
  font-weight: 600;
  margin: 0;
  line-height: 1.5;
}

/* Create Card */
.create-card {
  border-radius: 20px !important;
  padding: 20px !important;
}

.create-header {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 16px;
}

.create-icon {
  width: 36px;
  height: 36px;
  border-radius: 10px;
  background: linear-gradient(135deg, #fef3c7, #fde68a);
  display: flex;
  align-items: center;
  justify-content: center;
  color: #92400e;
  font-size: 1.1rem;
  font-weight: 700;
}

.create-header h3 {
  margin: 0;
  font-size: 1.1rem;
  font-weight: 700;
  color: #1c1917;
}

@media (max-width: 980px) {
  .board-layout { grid-template-columns: 1fr; }
  .side-panel { position: static; }
}

@media (max-width: 720px) {
  .habit-board { padding: 14px; }
  .board-header { flex-direction: column; align-items: flex-start; }
  .detail-stats { grid-template-columns: repeat(2, 1fr); }
}

/* Toast Notification */
.toast {
  position: fixed;
  bottom: 24px;
  left: 50%;
  transform: translateX(-50%);
  background: linear-gradient(135deg, #f59e0b, #d97706);
  color: white;
  padding: 12px 20px;
  border-radius: 10px;
  font-size: 14px;
  font-weight: 500;
  display: flex;
  align-items: center;
  gap: 8px;
  box-shadow: 0 4px 16px rgba(245, 158, 11, 0.4);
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
</style>
