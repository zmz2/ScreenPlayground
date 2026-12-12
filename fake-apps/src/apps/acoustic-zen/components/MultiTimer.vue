<template>
  <section class="multi-timer-section" data-testid="acoustic-multi-timer-section">
    <div class="timer-header">
      <h3>Multi-Timer</h3>
      <button class="add-timer-btn" data-testid="acoustic-add-multi-timer" type="button" @click="showAddDialog = true">
        + Add Timer
      </button>
    </div>

    <div class="timer-list">
      <article
        v-for="timer in store.multiTimers"
        :key="timer.id"
        class="timer-card"
        :class="{ running: timer.running, finished: timer.remainingSeconds === 0 && !timer.running }"
      >
        <div class="timer-top">
          <input
            v-if="editingId === timer.id"
            v-model="editingLabel"
            class="timer-label-input"
            type="text"
            @blur="commitLabelEdit"
            @keydown.enter="commitLabelEdit"
          >
          <strong v-else class="timer-label" @click="startLabelEdit(timer.id, timer.label)">
            {{ timer.label }}
          </strong>
          <button class="remove-btn" type="button" @click="removeTimer(timer.id)">✕</button>
        </div>

        <div class="timer-display">
          <span class="time-text">{{ formatTime(timer.remainingSeconds) }}</span>
          <span class="minutes-text">{{ timer.minutes }} min</span>
        </div>

        <div class="timer-progress">
          <div class="progress-bar" :style="{ width: getProgressPercent(timer) + '%' }" />
        </div>

        <div class="timer-controls">
          <button
            v-if="!timer.running"
            class="control-btn start"
            :data-testid="`acoustic-multi-timer-start-${timer.id}`"
            type="button"
            @click="startTimer(timer.id)"
          >
            ▶ Start
          </button>
          <button
            v-else
            class="control-btn pause"
            :data-testid="`acoustic-multi-timer-pause-${timer.id}`"
            type="button"
            @click="pauseTimer(timer.id)"
          >
            ⏸ Pause
          </button>
          <button class="control-btn reset" type="button" @click="resetTimer(timer.id)">
            ↺ Reset
          </button>
          <label class="minutes-picker">
            <select
              :value="timer.minutes"
              @change="onMinutesChange(timer.id, $event)"
            >
              <option v-for="min in [1, 2, 3, 5, 10, 15, 20, 30, 45, 60, 90, 120]" :key="min" :value="min">
                {{ min }} min
              </option>
            </select>
          </label>
        </div>
      </article>

      <p v-if="store.multiTimers.length === 0" class="empty-hint">
        No timers yet, click the button above to add one
      </p>
    </div>

    <div v-if="showAddDialog" class="dialog-overlay" @click.self="showAddDialog = false">
      <div class="dialog-content">
        <h4>Add New Timer</h4>
        <label class="dialog-field">
          <span>Name</span>
          <input v-model="newTimerLabel" data-testid="acoustic-multi-timer-name-input" placeholder="e.g., Boil noodles, Stew meat" type="text">
        </label>
        <label class="dialog-field">
          <span>Time (minutes)</span>
          <select v-model.number="newTimerMinutes" data-testid="acoustic-multi-timer-minutes-select">
            <option v-for="min in [1, 2, 3, 5, 10, 15, 20, 30, 45, 60, 90, 120]" :key="min" :value="min">
              {{ min }} min
            </option>
          </select>
        </label>
        <div class="dialog-actions">
          <button class="dialog-btn cancel" data-testid="acoustic-multi-timer-cancel" type="button" @click="showAddDialog = false">Cancel</button>
          <button class="dialog-btn confirm" data-testid="acoustic-multi-timer-add-confirm" type="button" @click="createTimer">Add</button>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup>
  import { onBeforeUnmount, ref } from 'vue'
  import { useAcousticZenStore } from '@/apps/acoustic-zen/stores/acousticZen'

  const store = useAcousticZenStore()

  const showAddDialog = ref(false)
  const newTimerLabel = ref('')
  const newTimerMinutes = ref(5)
  const editingId = ref('')
  const editingLabel = ref('')

  function formatTime (totalSeconds) {
    const min = String(Math.floor(totalSeconds / 60)).padStart(2, '0')
    const sec = String(totalSeconds % 60).padStart(2, '0')
    return `${min}:${sec}`
  }

  function getProgressPercent (timer) {
    const total = timer.minutes * 60
    if (total === 0) return 0
    return ((total - timer.remainingSeconds) / total) * 100
  }

  function startTimer (timerId) {
    store.startMultiTimer(timerId)
  }

  function pauseTimer (timerId) {
    store.pauseMultiTimer(timerId)
  }

  function resetTimer (timerId) {
    store.resetMultiTimer(timerId)
  }

  function removeTimer (timerId) {
    store.removeMultiTimer(timerId)
  }

  function onMinutesChange (timerId, event) {
    store.updateMultiTimerMinutes(timerId, Number(event.target.value))
  }

  function createTimer () {
    const label = newTimerLabel.value.trim() || 'New Timer'
    store.addMultiTimer(label, newTimerMinutes.value)
    showAddDialog.value = false
    newTimerLabel.value = ''
    newTimerMinutes.value = 5
  }

  function startLabelEdit (timerId, label) {
    editingId.value = timerId
    editingLabel.value = label
  }

  function commitLabelEdit () {
    if (editingId.value && editingLabel.value.trim()) {
      store.updateMultiTimerLabel(editingId.value, editingLabel.value.trim())
    }
    editingId.value = ''
    editingLabel.value = ''
  }

  onBeforeUnmount(() => {
    store.stopAllMultiTimers()
  })
</script>

<style scoped>
.multi-timer-section {
  margin-top: 12px;
}

.timer-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10px;
}

.timer-header h3 {
  margin: 0;
  color: #3a2e28;
  font-size: 16px;
}

.add-timer-btn {
  border: 0;
  border-radius: 999px;
  padding: 8px 16px;
  background: linear-gradient(145deg, #d97c5e 0%, #c4604e 100%);
  color: #fff;
  font: inherit;
  font-weight: 700;
  font-size: 13px;
  cursor: pointer;
  min-height: 40px;
  transition: all 0.2s ease;
}

.add-timer-btn:hover {
  transform: translateY(-2px);
  box-shadow: 4px 4px 10px rgba(170, 130, 115, 0.4);
}

.timer-list {
  display: grid;
  gap: 10px;
  grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
}

.timer-card {
  border-radius: 16px;
  padding: 12px;
  background: linear-gradient(145deg, #ece5dd, #e3dcd4);
  box-shadow: inset 3px 3px 8px rgba(180, 172, 162, 0.38), inset -3px -3px 8px rgba(250, 247, 243, 0.88);
  display: grid;
  gap: 8px;
  transition: all 0.22s ease;
}

.timer-card.running {
  background: linear-gradient(145deg, #f4e5d4, #e8d8c4);
  box-shadow: 0 0 0 2px rgba(217, 124, 94, 0.3), inset 3px 3px 8px rgba(180, 172, 162, 0.38);
}

.timer-card.finished {
  background: linear-gradient(145deg, #d4f4e5, #c4e8d8);
  animation: pulse 1s ease-in-out infinite;
}

@keyframes pulse {
  0%, 100% { box-shadow: 0 0 0 2px rgba(80, 180, 120, 0.3); }
  50% { box-shadow: 0 0 0 4px rgba(80, 180, 120, 0.5); }
}

.timer-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
}

.timer-label {
  color: #3a2e28;
  font-size: 15px;
  cursor: pointer;
  font-weight: 600;
}

.timer-label:hover {
  color: #d97c5e;
}

.timer-label-input {
  border: 0;
  border-radius: 8px;
  padding: 4px 8px;
  background: #f5f0ea;
  color: #3a2e28;
  font: inherit;
  font-weight: 600;
  flex: 1;
}

.remove-btn {
  border: 0;
  border-radius: 8px;
  width: 32px;
  height: 32px;
  background: transparent;
  color: #8a7a70;
  font-size: 16px;
  cursor: pointer;
  transition: all 0.2s ease;
}

.remove-btn:hover {
  background: rgba(217, 124, 94, 0.2);
  color: #d97c5e;
}

.timer-display {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
}

.time-text {
  font-size: 32px;
  font-weight: 700;
  color: #3a2e28;
  font-variant-numeric: tabular-nums;
}

.minutes-text {
  font-size: 12px;
  color: #7a6a5a;
}

.timer-progress {
  height: 6px;
  background: #f5f0ea;
  border-radius: 3px;
  overflow: hidden;
}

.progress-bar {
  height: 100%;
  background: linear-gradient(90deg, #d97c5e, #c4604e);
  border-radius: 3px;
  transition: width 0.5s linear;
}

.timer-controls {
  display: flex;
  gap: 6px;
  align-items: center;
  flex-wrap: wrap;
}

.control-btn {
  border: 0;
  border-radius: 10px;
  padding: 6px 12px;
  font: inherit;
  font-weight: 600;
  font-size: 12px;
  cursor: pointer;
  min-height: 36px;
  transition: all 0.2s ease;
}

.control-btn.start {
  background: linear-gradient(145deg, #6ab076, #5a9a64);
  color: #fff;
}

.control-btn.pause {
  background: linear-gradient(145deg, #f0c040, #e0b030);
  color: #3a2e28;
}

.control-btn.reset {
  background: linear-gradient(145deg, #f0ebe5, #e8e2db);
  color: #5a4540;
}

.control-btn:hover {
  transform: translateY(-2px);
}

.minutes-picker select {
  border: 0;
  border-radius: 8px;
  padding: 6px 8px;
  background: #f5f0ea;
  color: #3a2e28;
  font: inherit;
  font-size: 12px;
  cursor: pointer;
}

.empty-hint {
  margin: 0;
  color: #8a7a70;
  text-align: center;
  padding: 24px;
  grid-column: 1 / -1;
}

.dialog-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.4);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
}

.dialog-content {
  background: linear-gradient(145deg, #f2ece4, #e6dfd6);
  border-radius: 20px;
  padding: 24px;
  min-width: 320px;
  max-width: 90vw;
}

.dialog-content h4 {
  margin: 0 0 16px;
  color: #3a2e28;
}

.dialog-field {
  display: grid;
  gap: 6px;
  margin-bottom: 12px;
  color: #7a6a5a;
}

.dialog-field input,
.dialog-field select {
  border: 0;
  border-radius: 10px;
  padding: 8px 10px;
  background: #f5f0ea;
  color: #3a2e28;
  font: inherit;
}

.dialog-actions {
  display: flex;
  gap: 10px;
  justify-content: flex-end;
  margin-top: 20px;
}

.dialog-btn {
  border: 0;
  border-radius: 999px;
  padding: 10px 20px;
  font: inherit;
  font-weight: 700;
  font-size: 14px;
  cursor: pointer;
  min-height: 44px;
  transition: all 0.2s ease;
}

.dialog-btn.cancel {
  background: linear-gradient(145deg, #f0ebe5, #e8e2db);
  color: #5a4540;
}

.dialog-btn.confirm {
  background: linear-gradient(145deg, #d97c5e 0%, #c4604e 100%);
  color: #fff;
}

@media (max-width: 900px) {
  .timer-list {
    grid-template-columns: 1fr;
  }
}
</style>
