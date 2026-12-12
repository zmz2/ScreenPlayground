<template>
  <article class="room-card" :class="{ selected }" :data-testid="`smart-room-card-${room.id}`">
    <button class="room-select" type="button" @click="$emit('select', room.id)">
      <div class="room-select__top">
        <div>
          <p class="room-label">{{ room.alias }}</p>
          <h3>{{ room.name }}</h3>
        </div>
        <span class="room-badge">{{ room.alertCount }} Alert</span>
      </div>
      <p class="room-note">{{ room.note }}</p>
      <div class="room-metrics">
        <span>{{ room.quickLine }}</span>
        <span>{{ room.climate?.temperature }}°C / {{ room.climate?.humidity }}%</span>
      </div>
      <div class="room-footer">
        <strong>{{ room.comfortLabel }}</strong>
        <span>{{ room.energyNow }} W</span>
      </div>
    </button>
    <slot />
  </article>
</template>

<script setup>
  defineProps({
    room: {
      type: Object,
      required: true,
    },
    selected: {
      type: Boolean,
      default: false,
    },
  })

  defineEmits(['select'])
</script>

<style scoped>
.room-card {
  border: 1px solid rgba(25, 75, 64, 0.14);
  border-radius: 24px;
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.98), rgba(240, 247, 244, 0.96));
  box-shadow: 0 18px 42px rgba(17, 52, 44, 0.08);
  overflow: hidden;
}

.room-card.selected {
  border-color: rgba(31, 111, 95, 0.34);
  box-shadow: 0 20px 48px rgba(31, 111, 95, 0.18);
}

.room-select {
  width: 100%;
  border: 0;
  background: transparent;
  color: inherit;
  text-align: left;
  padding: 18px;
  cursor: pointer;
}

.room-select__top,
.room-metrics,
.room-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.room-label {
  margin: 0 0 4px;
  font-size: 0.72rem;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: rgba(31, 78, 66, 0.7);
}

h3 {
  margin: 0;
  font-size: 1.15rem;
}

.room-badge {
  border-radius: 999px;
  padding: 6px 10px;
  background: rgba(31, 111, 95, 0.1);
  color: #1f6f5f;
  font-size: 0.82rem;
}

.room-note {
  margin: 10px 0 14px;
  color: rgba(26, 42, 38, 0.76);
  line-height: 1.5;
}

.room-metrics,
.room-footer {
  font-size: 0.9rem;
  color: rgba(34, 52, 48, 0.76);
}

.room-footer {
  margin-top: 12px;
}

.room-footer strong {
  font-size: 0.96rem;
  color: #20453f;
}
</style>
