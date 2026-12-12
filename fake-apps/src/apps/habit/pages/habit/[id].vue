<template>
  <section class="habit-detail" data-testid="habit-detail-page">
    <header class="detail-header">
      <div>
        <p class="header-kicker">Habit Detail</p>
        <h1>{{ habit?.name || 'Loading' }}</h1>
        <p>{{ habit?.group || 'Lifestyle' }} · {{ habit?.time || 'All Day' }} · {{ habit?.streak || 0 }} Day Streak</p>
      </div>
      <div class="header-actions">
        <button class="ghost-btn" type="button" @click="openHome">Back to List</button>
        <button class="ghost-btn" type="button" @click="openActionPage">Make-up/Reminders</button>
        <button class="ghost-btn" type="button" @click="openHistory">Streak Records</button>
      </div>
    </header>

    <section class="detail-layout">
      <article class="panel fact-panel">
        <header>
          <strong>Why This Habit Matters</strong>
        </header>
        <p class="fact-note">{{ habit?.note || 'No note for this habit yet. Add a reason why you want to stick with it.' }}</p>

        <div class="fact-grid">
          <div>
            <span>Today's Status</span>
            <strong :class="habit?.doneToday ? 'done' : 'todo'">{{ habit?.doneToday ? 'Completed' : 'Pending' }}</strong>
          </div>
          <div>
            <span>Weekly Target</span>
            <strong>{{ habit?.target || 0 }} times</strong>
          </div>
          <div>
            <span>Total Misses</span>
            <strong>{{ habit?.misses || 0 }} times</strong>
          </div>
          <div>
            <span>Last Completed</span>
            <strong>{{ lastDoneText }}</strong>
          </div>
        </div>

        <div class="quick-actions">
          <button
            class="solid-btn"
            data-testid="habit-detail-complete"
            :disabled="!habit || habit.doneToday"
            type="button"
            @click="completeToday"
          >
            {{ habit?.doneToday ? 'Already Checked In' : 'Complete Today' }}
          </button>
          <button class="ghost-btn" data-testid="habit-detail-focus" type="button" @click="setFocus">Set as Today's Focus</button>
        </div>

        <div class="edit-grid">
          <label class="field">
            <span>Weekly Target</span>
            <input v-model.number="targetDraft" min="1" type="number">
          </label>

          <label class="field">
            <span>Reminder Time</span>
            <select v-model="timeDraft">
              <option value="Morning">Morning</option>
              <option value="Afternoon">Afternoon</option>
              <option value="Evening">Evening</option>
              <option value="All Day">All Day</option>
            </select>
          </label>

          <label class="field">
            <span>Group</span>
            <select v-model="groupDraft">
              <option value="Health">Health</option>
              <option value="Learning">Learning</option>
              <option value="Focus">Focus</option>
              <option value="Lifestyle">Lifestyle</option>
              <option value="Exercise">Exercise</option>
              <option value="Meditation">Meditation</option>
              <option value="Social">Social</option>
            </select>
          </label>

          <label class="field note-field">
            <span>Note</span>
            <textarea v-model.trim="noteDraft" rows="3" />
          </label>
        </div>

        <button class="mini-btn" data-testid="habit-detail-save" type="button" @click="saveDetail">Save Settings</button>

        <div class="result-note">
          <p>{{ feedbackText }}</p>
        </div>
      </article>
    </section>
  </section>
</template>

<script setup>
  import { useHabitStore } from '@/apps/habit/stores/habit'

  const router = useRouter()
  const route = useRoute()
  const store = useHabitStore()

  const feedbackText = ref('Adjust this habit settings here.')
  const targetDraft = ref(1)
  const timeDraft = ref('All Day')
  const groupDraft = ref('Lifestyle')
  const noteDraft = ref('')

  const habitId = computed(() => String(route.params.id || ''))
  const habit = computed(() =>
    store.habits.find(item => item.id === habitId.value) || null,
  )

  onMounted(async () => {
    store.ensureNewDay()
    if (store.habits.length === 0) await store.loadHabits()
  })

  watch(habit, item => {
    if (!item) return
    targetDraft.value = Math.max(1, Number(item.target || 1))
    timeDraft.value = item.time || 'All Day'
    groupDraft.value = item.group || 'Lifestyle'
    noteDraft.value = item.note || ''
  }, { immediate: true })

  const lastDoneText = computed(() => {
    const ts = habit.value?.lastCompletedAt
    if (!ts) return 'Not recorded'
    const date = new Date(ts)
    if (Number.isNaN(date.getTime())) return 'Not recorded'
    return date.toLocaleString('en-US', {
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    })
  })

  function completeToday () {
    if (!habit.value) return
    const ok = store.completeHabit(habit.value.id)
    feedbackText.value = ok ? 'Check-in complete, streak updated.' : (store.validationMessage || 'Action failed, please try again after adjusting.')
  }

  function setFocus () {
    if (!habit.value) return
    store.setFocus(habit.value.id)
    feedbackText.value = 'Set as today\'s focus.'
  }

  function saveDetail () {
    if (!habit.value) return
    store.updateTarget(habit.value.id, targetDraft.value)
    store.setTime(habit.value.id, timeDraft.value)
    store.setGroup(habit.value.id, groupDraft.value)
    store.updateNote(habit.value.id, noteDraft.value)
    feedbackText.value = 'Settings saved.'
  }

  function openHome () {
    router.push('/apps/habit/board')
  }

  function openActionPage () {
    router.push('/apps/habit/rituals')
  }

  function openHistory () {
    router.push('/apps/habit/challenge')
  }
</script>

<style scoped>
.habit-detail {
  min-height: 100vh;
  padding: 20px;
  background: linear-gradient(168deg, #fffbeb 0%, #fef9e7 20%, #fef3c7 55%, #fde68a 100%);
  color: #1c1917;
}

.detail-header {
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
  color: #78350f;
}

.detail-header h1 {
  margin: 6px 0 0;
}

.detail-header p {
  margin: 6px 0 0;
  color: #566556;
}

.header-actions {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.detail-layout {
  margin-top: 12px;
  display: block;
}

.panel {
  border: 1.5px solid rgba(249, 115, 22, 0.35);
  border-radius: 20px;
  background: linear-gradient(145deg, #fffdf5, #fff7ed);
  padding: 14px;
  box-shadow: 0 4px 24px rgba(249, 115, 22, 0.14), inset 0 1px 0 rgba(255,255,255,0.85);
  transition: transform 0.25s cubic-bezier(0.34, 1.56, 0.64, 1), box-shadow 0.25s ease, border-color 0.25s ease;
}

.panel:hover {
  transform: translateY(-3px);
  box-shadow: 0 10px 32px rgba(249, 115, 22, 0.24), inset 0 1px 0 rgba(255,255,255,0.9);
  border-color: rgba(249, 115, 22, 0.5);
}

.panel > header strong {
  font-size: 1.02rem;
  position: relative;
}

.fact-note {
  margin: 8px 0 0;
  color: #666d5e;
  font-size: 0.92rem;
}

.fact-grid {
  margin-top: 10px;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}

.fact-grid div {
  border: 1px solid rgba(249, 115, 22, 0.25);
  border-radius: 12px;
  background: linear-gradient(145deg, #fffdf5, #fff7ed);
  padding: 10px;
  transition: all 0.25s cubic-bezier(0.34, 1.56, 0.64, 1);
  box-shadow: inset 0 1px 0 rgba(255,255,255,0.85);
}

.fact-grid div:hover {
  border-color: rgba(249, 115, 22, 0.45);
  transform: translateY(-2px);
  box-shadow: 0 6px 18px rgba(249, 115, 22, 0.18), inset 0 1px 0 rgba(255,255,255,0.9);
}

.fact-grid span {
  display: block;
  color: #92400e;
  font-size: 12px;
  font-weight: 600;
}

.fact-grid strong {
  display: block;
  margin-top: 4px;
  font-size: 1.05rem;
}

.done {
  color: #166534;
}

.todo {
  color: #9a3412;
}

.quick-actions {
  margin-top: 12px;
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.edit-grid {
  margin-top: 12px;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
}

.field {
  display: grid;
  gap: 6px;
}

.field span {
  color: #5f6d5d;
  font-size: 12px;
}

.field input,
.field select,
.field textarea {
  border: 1.5px solid rgba(251, 191, 36, 0.25);
  border-radius: 10px;
  background: linear-gradient(135deg, #fffdf5, #fffbeb);
  padding: 8px 10px;
  color: #1c1917;
  transition: border-color 0.2s ease, box-shadow 0.2s ease;
}

.field input:focus,
.field select:focus,
.field textarea:focus {
  outline: none;
  border-color: #f97316;
  box-shadow: 0 0 0 3px rgba(249, 115, 22, 0.12);
}

.field input:focus-visible,
.field select:focus-visible,
.field textarea:focus-visible {
  outline: 2px solid #f59e0b;
  outline-offset: 2px;
}

.note-field {
  grid-column: 1 / -1;
}

.result-note {
  margin-top: 12px;
  border: 1px solid rgba(249, 115, 22, 0.3);
  border-radius: 12px;
  background: linear-gradient(145deg, #fffdf5, #fff7ed);
  padding: 10px;
  color: #9a3412;
  font-weight: 600;
}

.result-note p {
  margin: 0;
}

.ghost-btn,
.solid-btn,
.mini-btn {
  border: 0;
  border-radius: 10px;
  cursor: pointer;
  min-height: 44px;
  min-width: 44px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s cubic-bezier(0.34, 1.56, 0.64, 1);
}

.ghost-btn,
.mini-btn {
  background: rgba(255, 247, 237, 0.85);
  color: #9a3412;
}

.ghost-btn {
  padding: 8px 12px;
}

.ghost-btn:hover {
  background: rgba(254, 215, 170, 0.7);
  transform: translateY(-2px);
  box-shadow: 0 4px 14px rgba(249, 115, 22, 0.18);
}

.ghost-btn:active {
  transform: translateY(0);
  background: rgba(253, 186, 116, 0.75);
  box-shadow: none;
}

.ghost-btn:focus-visible {
  outline: 2px solid #f59e0b;
  outline-offset: 2px;
}

.solid-btn {
  background: linear-gradient(135deg, #fb923c 0%, #f97316 40%, #ea580c 80%);
  color: white;
  padding: 8px 12px;
  font-weight: 700;
  box-shadow: 0 4px 14px rgba(249, 115, 22, 0.45), inset 0 1px 0 rgba(255,255,255,0.25);
}

.solid-btn:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 18px rgba(249, 115, 22, 0.5), inset 0 1px 0 rgba(255,255,255,0.3);
}

.solid-btn:active {
  transform: translateY(0);
  box-shadow: 0 2px 8px rgba(249, 115, 22, 0.4);
}

.solid-btn:focus-visible {
  outline: 2px solid #f59e0b;
  outline-offset: 2px;
}

.mini-btn {
  margin-top: 8px;
  padding: 6px 10px;
  font-size: 12px;
}

.mini-btn:hover {
  background: rgba(254, 215, 170, 0.7);
  transform: translateY(-1px);
  box-shadow: 0 4px 12px rgba(249, 115, 22, 0.15);
}

.mini-btn:active {
  transform: translateY(0);
  background: rgba(253, 186, 116, 0.75);
  box-shadow: none;
}

.mini-btn:focus-visible {
  outline: 2px solid #f59e0b;
  outline-offset: 2px;
}

@media (max-width: 760px) {
  .habit-detail {
    padding: 14px;
  }

  .detail-header {
    flex-direction: column;
  }

  .edit-grid {
    grid-template-columns: 1fr;
  }
}
</style>
