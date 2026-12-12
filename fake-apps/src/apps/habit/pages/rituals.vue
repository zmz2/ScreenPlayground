<template>
  <section class="habit-action" data-testid="habit-action-page">
    <header class="action-header">
      <div>
        <p class="header-kicker">Make-up Check-in</p>
        <h1>Catch up on missed days, keep your streak</h1>
        <p>Select a habit and date to make up for a missed day.</p>
      </div>
      <div class="header-actions">
        <button class="ghost-btn" type="button" @click="openHome">Back to List</button>
        <button class="ghost-btn" type="button" @click="openHistory">Streak Records</button>
      </div>
    </header>

    <section class="action-layout">
      <article class="panel recover-panel">
        <div class="panel-icon">📋</div>
        <header>
          <strong>Make-up Check-in</strong>
          <span>{{ targetHabit?.name || 'Select Habit' }}</span>
        </header>

        <label class="field">
          <span>Select Habit</span>
          <select v-model="selectedHabitId">
            <option v-for="habit in store.habits" :key="habit.id" :value="habit.id">{{ habit.name }}</option>
          </select>
        </label>

        <label class="field">
          <span>Make-up Date</span>
          <input v-model="recoverDate" :max="todayStr" type="date">
        </label>

        <div class="action-row">
          <button
            class="solid-btn"
            data-testid="habit-action-recover"
            :disabled="!targetHabit || !recoverDate || loadingStates.recover"
            type="button"
            @click="recover"
          >
            <span v-if="loadingStates.recover" class="loading-dots">Processing</span>
            <span v-else>Confirm Make-up</span>
          </button>
        </div>
      </article>

      <aside class="panel feedback-panel">
        <div class="panel-icon">📊</div>
        <header>
          <strong>Result</strong>
        </header>
        <p class="feedback-text">{{ feedback }}</p>
        <div class="stat-list">
          <div>
            <span>Make-up Count</span>
            <strong>{{ store.recoverCount }}</strong>
          </div>
        </div>
        <button class="solid-btn full-width" data-testid="habit-action-go-history" type="button" @click="openHistory">View Streak Records</button>
      </aside>
    </section>
  </section>
</template>

<script setup>
  import { computed, ref } from 'vue'
  import { useHabitStore } from '@/apps/habit/stores/habit'

  const router = useRouter()
  const store = useHabitStore()
  const selectedHabitId = ref('')
  const recoverDate = ref('')
  const feedback = ref('The latest result will be displayed here after completing an action.')
  const loadingStates = ref({
    recover: false,
  })

  const todayStr = computed(() => {
    const now = new Date()
    return now.toISOString().split('T')[0]
  })

  onMounted(async () => {
    store.ensureNewDay()
    if (store.habits.length === 0) await store.loadHabits()
    selectedHabitId.value = store.habits[0]?.id || ''
    // Default to makeup for yesterday
    const yesterday = new Date()
    yesterday.setDate(yesterday.getDate() - 1)
    recoverDate.value = yesterday.toISOString().split('T')[0]
  })

  const targetHabit = computed(() =>
    store.habits.find(item => item.id === selectedHabitId.value) || null,
  )

  function recover () {
    if (!targetHabit.value || !recoverDate.value) return
    setLoading('recover', true)
    setTimeout(() => {
      const result = store.recoverMiss(targetHabit.value.id, recoverDate.value)
      feedback.value = result.message
      setLoading('recover', false)
    }, 300)
  }

  function setLoading (key, val) {
    loadingStates.value[key] = val
  }

  function openHome () {
    router.push('/apps/habit/board')
  }

  function openHistory () {
    router.push('/apps/habit/challenge')
  }
</script>

<style scoped>
.habit-action {
  min-height: 100vh;
  padding: 20px;
  background: linear-gradient(168deg, #f0fdf4 0%, #dcfce7 30%, #bbf7d0 70%, #86efac 100%);
  color: #1c1917;
}

.action-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 12px;
}

.header-kicker {
  margin: 0;
  font-size: 12px;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: #16a34a;
}

.action-header h1 {
  margin: 6px 0 0;
}

.action-header p {
  margin: 6px 0 0;
  color: #64748b;
}

.header-actions {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.action-layout {
  margin-top: 16px;
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
}

.panel {
  border: 1.5px solid rgba(34, 197, 94, 0.25);
  border-radius: 20px;
  background: linear-gradient(135deg, #ffffff, #f0fdf4);
  padding: 20px;
  box-shadow: 0 4px 20px rgba(34, 197, 94, 0.08), inset 0 1px 0 rgba(255,255,255,0.8);
  transition: transform 0.25s cubic-bezier(0.34, 1.56, 0.64, 1), box-shadow 0.25s ease, border-color 0.25s ease;
  position: relative;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.panel::after {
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

.panel:hover {
  transform: translateY(-3px);
  box-shadow: 0 10px 30px rgba(34, 197, 94, 0.15), inset 0 1px 0 rgba(255,255,255,0.9);
  border-color: rgba(34, 197, 94, 0.4);
}

.panel:hover::after {
  opacity: 1;
}

.panel-icon {
  font-size: 1.5rem;
  margin-bottom: 4px;
}

.panel > header {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.panel > header strong {
  font-size: 1rem;
  color: #16a34a;
}

.panel > header span {
  font-size: 0.8rem;
  color: #64748b;
}

.field {
  display: grid;
  gap: 6px;
}

.field span {
  color: #475569;
  font-size: 0.8rem;
  font-weight: 600;
}

.field input,
.field select {
  border: 1.5px solid rgba(34, 197, 94, 0.25);
  border-radius: 10px;
  padding: 10px 12px;
  background: #ffffff;
  color: #1c1917;
  min-height: 44px;
  transition: border-color 0.2s ease, box-shadow 0.2s ease;
}

.field input:focus,
.field select:focus {
  outline: none;
  border-color: #22c55e;
  box-shadow: 0 0 0 3px rgba(34, 197, 94, 0.12);
}

.field input:focus-visible,
.field select:focus-visible {
  outline: 2px solid #22c55e;
  outline-offset: 2px;
}

.action-row {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.feedback-text {
  margin: 0;
  padding: 12px;
  background: linear-gradient(135deg, #f0fdf4, #dcfce7);
  border-radius: 10px;
  color: #475569;
  font-size: 0.85rem;
  line-height: 1.5;
}

.stat-list {
  display: grid;
  gap: 8px;
}

.stat-list div {
  border: 1px solid rgba(34, 197, 94, 0.2);
  border-radius: 12px;
  background: linear-gradient(135deg, #ffffff, #f0fdf4);
  padding: 12px;
  box-shadow: inset 0 1px 0 rgba(255,255,255,0.8);
  transition: all 0.25s ease;
}

.stat-list div:hover {
  border-color: rgba(34, 197, 94, 0.4);
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(34, 197, 94, 0.1), inset 0 1px 0 rgba(255,255,255,0.9);
}

.stat-list span {
  display: block;
  color: #64748b;
  font-size: 0.75rem;
  font-weight: 600;
}

.stat-list strong {
  display: block;
  margin-top: 4px;
  color: #16a34a;
  font-weight: 800;
  font-size: 1.1rem;
}

.ghost-btn,
.solid-btn {
  border: 0;
  border-radius: 10px;
  cursor: pointer;
  min-height: 44px;
  min-width: 44px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s cubic-bezier(0.34, 1.56, 0.64, 1);
  font-size: 0.9rem;
}

.ghost-btn {
  background: rgba(255, 255, 255, 0.9);
  color: #16a34a;
  border: 1.5px solid rgba(34, 197, 94, 0.3);
  padding: 8px 14px;
}

.ghost-btn:hover {
  background: rgba(34, 197, 94, 0.1);
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(34, 197, 94, 0.1);
}

.ghost-btn:active {
  transform: translateY(0);
  background: rgba(34, 197, 94, 0.15);
  box-shadow: none;
}

.ghost-btn:focus-visible {
  outline: 2px solid #22c55e;
  outline-offset: 2px;
}

.ghost-btn.full-width,
.solid-btn.full-width {
  width: 100%;
}

.solid-btn {
  background: linear-gradient(135deg, #22c55e 0%, #16a34a 50%, #15803d 100%);
  color: white;
  padding: 10px 16px;
  font-weight: 700;
  box-shadow: 0 4px 14px rgba(34, 197, 94, 0.35), inset 0 1px 0 rgba(255,255,255,0.2);
}

.solid-btn:hover {
  background: linear-gradient(135deg, #16a34a 0%, #15803d 50%, #166534 100%);
  transform: translateY(-2px);
  box-shadow: 0 6px 20px rgba(34, 197, 94, 0.4), inset 0 1px 0 rgba(255,255,255,0.25);
}

.solid-btn:active {
  transform: translateY(0);
  background: linear-gradient(135deg, #15803d, #14532d);
  box-shadow: 0 2px 10px rgba(34, 197, 94, 0.3);
}

.solid-btn:focus-visible {
  outline: 2px solid #22c55e;
  outline-offset: 2px;
}

.ghost-btn:disabled,
.solid-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.loading-dots {
  display: inline-flex;
  align-items: center;
  gap: 2px;
}

.loading-dots::after {
  content: '';
  width: 4px;
  height: 4px;
  border-radius: 50%;
  background: currentColor;
  animation: loading-bounce 1s ease-in-out infinite;
}

.loading-dots::before {
  content: '';
  width: 4px;
  height: 4px;
  border-radius: 50%;
  background: currentColor;
  animation: loading-bounce 1s ease-in-out infinite 0.2s;
}

.loading-dots {
  position: relative;
}

.loading-dots::after {
  animation-delay: 0.4s;
}

@keyframes loading-bounce {
  0%, 100% { transform: translateY(0); opacity: 0.4; }
  50% { transform: translateY(-3px); opacity: 1; }
}

@media (max-width: 1180px) {
  .action-layout {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 760px) {
  .habit-action {
    padding: 14px;
  }

  .action-header {
    flex-direction: column;
  }
}
</style>
