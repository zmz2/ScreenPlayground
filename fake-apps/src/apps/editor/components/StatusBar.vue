<template>
  <v-sheet class="pa-2 d-flex align-center gap-4 text-body-2 rounded-lg" color="surface">
    <div class="d-flex align-center gap-1">
      <v-icon icon="mdi-counter" size="16" />
      <span>Words {{ stats.words }}</span>
    </div>
    <div class="d-flex align-center gap-1">
      <v-icon icon="mdi-ruler-square" size="16" />
      <span>Characters {{ stats.chars }}</span>
    </div>
    <div class="d-flex align-center gap-1">
      <v-icon icon="mdi-format-section" size="16" />
      <span>Headings {{ stats.headings?.length || 0 }}</span>
    </div>
    <v-spacer />
    <div class="text-medium-emphasis">
      {{ info }}
    </div>
  </v-sheet>
</template>

<script setup>
  import { computed } from 'vue'

  const props = defineProps({
    stats: {
      type: Object,
      default: () => ({ words: 0, chars: 0, headings: [] }),
    },
    updatedAt: Number,
    dirty: Boolean,
  })

  const info = computed(() => {
    if (props.dirty) return 'Unsaved changes'
    if (props.updatedAt) {
      return `Saved ${new Date(props.updatedAt).toLocaleTimeString()}`
    }
    return 'Pending edit'
  })
</script>

<style scoped>
.gap-4 {
  gap: 16px;
}
.gap-1 {
  gap: 4px;
}
</style>
