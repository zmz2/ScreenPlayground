<template>
  <div class="d-flex flex-wrap gap-2">
    <v-chip
      v-for="item in items"
      :key="item"
      :class="['filter-chip', { 'chip-active': item === selected }]"
      :color="item === selected ? 'primary' : 'default'"
      size="small"
      :variant="item === selected ? 'flat' : 'tonal'"
      @click="$emit('select', item)"
    >
      {{ item === 'all' ? 'All' : item }}
    </v-chip>
  </div>
</template>

<script setup>
  defineProps({
    items: {
      type: Array,
      default: () => [],
    },
    selected: {
      type: String,
      default: 'all',
    },
  })

  defineEmits(['select'])
</script>

<style scoped>
.filter-chip {
  font-weight: 700;
  transition: all 0.22s ease;
  border: 1px solid transparent;
  cursor: pointer;
  letter-spacing: 0.01em;
}

.filter-chip:not(.chip-active) {
  background: rgba(13, 90, 123, 0.06) !important;
  color: #3d5054 !important;
  border-color: rgba(13, 90, 123, 0.15);
}

.filter-chip:not(.chip-active):hover {
  background: rgba(13, 90, 123, 0.12) !important;
  color: #0d5a7b !important;
  border-color: rgba(13, 90, 123, 0.25);
  transform: translateY(-2px);
}

.filter-chip:focus-visible {
  outline: 2px solid #0d5a7b;
  outline-offset: 2px;
}

.chip-active {
  background: linear-gradient(135deg, #0d5a7b, #1a7a9c) !important;
  color: #ffffff !important;
  box-shadow: 0 3px 10px rgba(13, 90, 123, 0.35);
  border-color: rgba(255, 255, 255, 0.1);
}

.chip-active:hover {
  box-shadow: 0 4px 14px rgba(13, 90, 123, 0.45);
  transform: translateY(-2px);
}
</style>
