<template>
  <v-chip
    class="tone-chip"
    :color="color"
    :label="label"
    :prepend-icon="icon"
    :size="size"
    :variant="variant"
  >
    <slot>{{ text }}</slot>
  </v-chip>
</template>

<script setup>
  import { computed } from 'vue'

  const props = defineProps({
    tone: { type: String, default: 'blue' }, // green | blue | yellow | red
    text: { type: String, default: '' },
    icon: { type: String, default: '' },
    variant: { type: String, default: 'tonal' },
    size: { type: String, default: 'small' },
    label: { type: Boolean, default: true },
  })

  const color = computed(() => {
    const map = {
      green: 'success',
      blue: 'info',
      yellow: 'warning',
      red: 'error',
    }
    return map[String(props.tone || 'blue')] || 'info'
  })
</script>

<style scoped>
.tone-chip {
  border: 1px solid rgba(255, 255, 255, 0.08);
}
</style>
