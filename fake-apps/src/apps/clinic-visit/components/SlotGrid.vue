<template>
  <div class="slot-grid">
    <v-chip
      v-for="slot in slots"
      :key="slot.id"
      :class="['slot-chip', { 'slot-selected': slot.id === selectedId, 'slot-disabled': slot.remaining === 0 }]"
      :disabled="slot.remaining === 0"
      size="small"
      @click="$emit('select', slot.id)"
    >
      <span class="slot-time">{{ slot.datetime }}</span>
      <span class="slot-remaining">Avail {{ slot.remaining }}</span>
    </v-chip>
  </div>
</template>

<script setup>
  defineProps({
    slots: {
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
.slot-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.slot-chip {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 8px 14px;
  border-radius: 10px;
  background: rgba(45, 107, 114, 0.04);
  border: 1px solid rgba(45, 107, 114, 0.12);
  color: #3d5054;
  font-size: 0.8rem;
  transition: all 0.2s ease;
  cursor: pointer;
}

.slot-chip:not(.slot-disabled):hover {
  background: rgba(45, 107, 114, 0.1);
  border-color: rgba(45, 107, 114, 0.2);
  transform: translateY(-1px);
}

.slot-selected {
  background: linear-gradient(135deg, #3d8b94, #2d6b72) !important;
  color: #ffffff !important;
  border-color: transparent !important;
  box-shadow: 0 2px 8px rgba(45, 107, 114, 0.25);
}

.slot-disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.slot-time {
  font-weight: 600;
  font-size: 0.85rem;
}

.slot-remaining {
  font-size: 0.7rem;
  opacity: 0.8;
  margin-top: 2px;
}
</style>
