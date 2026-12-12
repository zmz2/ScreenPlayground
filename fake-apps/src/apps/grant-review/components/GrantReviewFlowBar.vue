<template>
  <div class="gr-flow">
    <div class="gr-flow-head">
      <p class="gr-flow-label">Process Progress</p>
      <p class="gr-flow-note">{{ note }}</p>
    </div>

    <div aria-label="Process Stages" class="gr-flow-track" role="list">
      <button
        v-for="(stage, idx) in stages"
        :key="stage.id"
        class="gr-flow-step"
        :class="{ done: stage.done, current: stage.id === currentId }"
        role="listitem"
        type="button"
        @click="$emit('navigate', stage.path)"
      >
        <span aria-hidden="true" class="gr-flow-badge">
          <span class="gr-flow-index">{{ idx + 1 }}</span>
        </span>
        <span class="gr-flow-title">{{ stage.label }}</span>
        <span class="gr-flow-state">{{ stage.done ? 'Completed' : (stage.id === currentId ? 'In Progress' : 'Pending') }}</span>
      </button>
    </div>
  </div>
</template>

<script setup>
  defineEmits(['navigate'])

  defineProps({
    stages: { type: Array, default: () => [] },
    currentId: { type: String, default: '' },
    note: { type: String, default: 'Tracks completion by batch; incomplete items become reminders.' },
  })
</script>

<style scoped>
.gr-flow {
  padding: 12px 12px 10px;
  border: 1px solid rgba(190, 154, 82, 0.22);
  border-radius: 18px;
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.76), rgba(247, 248, 252, 0.76));
}

.gr-flow-head {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 10px;
  padding: 0 6px 8px;
}

.gr-flow-label {
  margin: 0;
  font-size: 0.75rem;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  color: rgba(12, 26, 56, 0.72);
}

.gr-flow-note {
  margin: 0;
  font-size: 0.86rem;
  color: rgba(12, 26, 56, 0.56);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.gr-flow-track {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 10px;
}

.gr-flow-step {
  text-align: left;
  padding: 10px 10px;
  border-radius: 16px;
  border: 1px solid rgba(12, 26, 56, 0.10);
  background: rgba(255, 255, 255, 0.7);
  cursor: pointer;
  transition: transform 140ms ease, border-color 140ms ease, background 140ms ease;
}

.gr-flow-step:hover {
  transform: translateY(-1px);
  border-color: rgba(190, 154, 82, 0.34);
  background: rgba(255, 255, 255, 0.86);
}

.gr-flow-step:focus-visible {
  outline: 2px solid rgba(190, 154, 82, 0.6);
  outline-offset: 2px;
}

.gr-flow-step.current {
  border-color: rgba(190, 154, 82, 0.80);
  background: rgba(255, 251, 239, 0.90);
  box-shadow: 0 0 0 3px rgba(190, 154, 82, 0.20), 0 12px 30px rgba(10, 24, 56, 0.12);
}

.gr-flow-step.current .gr-flow-title {
  color: rgba(11, 27, 58, 0.98);
  font-weight: 850;
}

.gr-flow-step.current .gr-flow-state {
  color: rgba(130, 95, 20, 0.92);
  font-weight: 700;
}

.gr-flow-step.done {
  border-color: rgba(34, 160, 120, 0.38);
}

.gr-flow-badge {
  display: inline-grid;
  place-items: center;
  width: 28px;
  height: 28px;
  border-radius: 12px;
  border: 1px solid rgba(190, 154, 82, 0.44);
  background: radial-gradient(circle at 30% 25%, rgba(190, 154, 82, 0.22), rgba(12, 26, 56, 0.06));
}

.gr-flow-step.done .gr-flow-badge {
  border-color: rgba(34, 160, 120, 0.46);
  background: radial-gradient(circle at 30% 25%, rgba(34, 160, 120, 0.18), rgba(12, 26, 56, 0.04));
}

.gr-flow-step.current .gr-flow-badge {
  border-color: rgba(190, 154, 82, 0.76);
}

.gr-flow-index {
  font-weight: 760;
  color: rgba(12, 26, 56, 0.86);
}

.gr-flow-title {
  display: block;
  margin-top: 8px;
  font-weight: 720;
  color: rgba(12, 26, 56, 0.88);
  letter-spacing: -0.01em;
}

.gr-flow-state {
  display: block;
  margin-top: 4px;
  font-size: 0.84rem;
  color: rgba(12, 26, 56, 0.62);
}

@media (max-width: 980px) {
  .gr-flow-track {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
