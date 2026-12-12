<template>
  <v-progress-linear color="primary" height="8" :model-value="value" rounded />
  <div class="text-caption text-medium-emphasis mt-1">Question {{ current }} of {{ total }}</div>
</template>

<script setup>
  import { computed } from 'vue'

  const props = defineProps({
    current: {
      type: Number,
      default: 1,
    },
    total: {
      type: Number,
      default: 1,
    },
  })

  const value = computed(() => Math.min(100, (props.current / props.total) * 100))
</script>
