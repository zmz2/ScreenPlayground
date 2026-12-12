<template>
  <section class="progress-ring-card">
    <div>
      <p class="progress-ring-card__label">Learning Health</p>
      <h3>Weekly Goal: {{ goal }} Minutes</h3>
      <p class="progress-ring-card__copy">Average progress refreshes as modules are completed, reviews are cleared, and challenges progress.</p>
    </div>
    <div class="progress-ring-card__dial" :style="dialStyle">
      <div class="progress-ring-card__inner">
        <strong>{{ Math.round(value) }}%</strong>
        <span>Average Progress</span>
      </div>
    </div>
  </section>
</template>

<script setup>
  import { computed } from 'vue'

  const props = defineProps({
    value: {
      type: Number,
      default: 0,
    },
    goal: {
      type: Number,
      default: 30,
    },
  })

  const dialStyle = computed(() => ({
    background: `conic-gradient(#1f6c58 0 ${Math.max(0, Math.min(100, props.value))}%, rgba(31, 108, 88, 0.16) 0 100%)`,
  }))
</script>

<style scoped>
.progress-ring-card {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 18px;
  padding: 22px;
  border-radius: 28px;
  background:
    radial-gradient(circle at top left, rgba(255, 209, 145, 0.48), transparent 40%),
    linear-gradient(140deg, #fffaf0, #edf8f4);
  border: 1px solid rgba(20, 64, 48, 0.1);
  box-shadow: 0 20px 42px rgba(20, 64, 48, 0.08);
}

.progress-ring-card__label {
  margin: 0 0 6px;
  font-size: 12px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: rgba(23, 53, 45, 0.65);
}

.progress-ring-card h3 {
  margin: 0;
  font-size: 28px;
  line-height: 1.1;
  color: #16362d;
}

.progress-ring-card__copy {
  max-width: 340px;
  margin: 10px 0 0;
  color: rgba(23, 53, 45, 0.72);
}

.progress-ring-card__dial {
  display: grid;
  place-items: center;
  width: 132px;
  height: 132px;
  border-radius: 50%;
  padding: 10px;
}

.progress-ring-card__inner {
  display: grid;
  place-items: center;
  width: 100%;
  height: 100%;
  border-radius: 50%;
  background: rgba(255, 250, 240, 0.94);
  color: #17352d;
}

.progress-ring-card__inner strong {
  font-size: 28px;
}

.progress-ring-card__inner span {
  font-size: 12px;
  color: rgba(23, 53, 45, 0.7);
}

@media (max-width: 720px) {
  .progress-ring-card {
    flex-direction: column;
    align-items: flex-start;
  }
}
</style>
