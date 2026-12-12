<template>
  <article class="energy-card">
    <div class="energy-card__head">
      <div>
        <p class="energy-label">Energy Overview</p>
        <h3>{{ title }}</h3>
      </div>
      <div class="energy-value">
        <strong>{{ Math.round(value) }}</strong>
        <span>W</span>
      </div>
    </div>

    <div class="energy-track">
      <div class="energy-fill" :style="{ width: `${Math.min(100, Math.max(12, value / max * 100))}%` }" />
    </div>

    <div class="energy-meta">
      <span>Current Mode: {{ mode }}</span>
      <span>Online {{ onlineCount }}/{{ totalCount }}</span>
    </div>
  </article>
</template>

<script setup>
  defineProps({
    value: {
      type: Number,
      default: 40,
    },
    mode: {
      type: String,
      default: 'Balanced',
    },
    title: {
      type: String,
      default: 'Today\'s Real-time Power',
    },
    totalCount: {
      type: Number,
      default: 0,
    },
    onlineCount: {
      type: Number,
      default: 0,
    },
    max: {
      type: Number,
      default: 900,
    },
  })
</script>

<style scoped>
.energy-card {
  border-radius: 28px;
  padding: 20px;
  background: linear-gradient(135deg, rgba(22, 54, 88, 0.96), rgba(20, 110, 102, 0.92));
  color: #fff;
  min-height: 176px;
  display: grid;
  gap: 18px;
}

.energy-card__head,
.energy-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}

.energy-label {
  margin: 0 0 8px;
  font-size: 0.72rem;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: rgba(225, 241, 242, 0.8);
}

h3,
.energy-meta,
.energy-value {
  margin: 0;
}

.energy-value strong {
  font-size: 2.1rem;
  line-height: 1;
}

.energy-value span {
  margin-left: 6px;
}

.energy-track {
  height: 18px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.18);
  overflow: hidden;
}

.energy-fill {
  height: 100%;
  border-radius: inherit;
  background: linear-gradient(90deg, #f1d065, #fff1b8);
}

.energy-meta {
  font-size: 0.92rem;
  color: rgba(233, 242, 243, 0.88);
}
</style>
