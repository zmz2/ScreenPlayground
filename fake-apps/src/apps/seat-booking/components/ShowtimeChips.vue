<template>
  <div class="showtime-grid" data-testid="seat-showtime-grid">
    <button
      v-for="item in showtimes"
      :key="item.id"
      class="slot-card"
      :class="{ active: item.id === selectedId }"
      :data-testid="`seat-showtime-${item.id}`"
      type="button"
      @click="$emit('select', item.id)"
    >
      <strong>{{ item.time }}</strong>
      <span>{{ item.format }} · {{ item.hall }}</span>
      <small>{{ item.sellStatus }} · from ¥{{ item.basePrice }}</small>
    </button>
  </div>
</template>

<script setup>
  defineProps({
    showtimes: {
      type: Array,
      default: () => [],
    },
    selectedId: {
      type: String,
      default: '',
    },
  })

  defineEmits(['select'])
</script>

<style scoped>
.showtime-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: 14px;
}

.slot-card {
  display: flex;
  flex-direction: column;
  gap: 8px;
  border: 2px solid rgba(255, 218, 164, 0.15);
  border-radius: 18px;
  padding: 18px;
  background: rgba(255, 247, 232, 0.06);
  color: rgba(255, 243, 222, 0.88);
  text-align: left;
  cursor: pointer;
  min-height: 90px;
  transition: all 0.2s ease;
}

.slot-card:hover {
  background: rgba(255, 247, 232, 0.1);
  border-color: rgba(255, 218, 164, 0.3);
  transform: translateY(-2px);
}

.slot-card strong {
  font-size: 26px;
  color: #fff4e0;
  font-weight: 700;
}

.slot-card span {
  font-size: 16px;
  color: rgba(255, 235, 210, 0.8);
}

.slot-card small {
  font-size: 14px;
  color: rgba(255, 235, 210, 0.65);
}

.slot-card.active {
  background: linear-gradient(135deg, rgba(255, 185, 80, 0.32), rgba(210, 100, 40, 0.26));
  border-color: rgba(255, 210, 140, 0.65);
  box-shadow: 0 0 0 3px rgba(255, 200, 120, 0.35), 0 16px 32px rgba(13, 6, 6, 0.22);
}

.slot-card.active:hover {
  transform: none;
}
</style>
