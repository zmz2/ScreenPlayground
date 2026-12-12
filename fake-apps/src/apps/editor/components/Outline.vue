<template>
  <v-sheet class="pa-3 rounded-lg" color="surface">
    <div class="text-body-1 font-weight-medium mb-2 d-flex align-center gap-2">
      <v-icon icon="mdi-format-list-bulleted" size="18" />
      Reference Outline
    </div>
    <v-alert v-if="!outline?.length" border="start" density="compact" type="info">
      No outline available
    </v-alert>
    <v-list v-else class="py-0" density="compact" lines="one">
      <v-list-item
        v-for="item in outline"
        :key="item.text"
        density="compact"
        :title="item.text"
      />
    </v-list>
  </v-sheet>
</template>

<script setup>
  import { onMounted } from 'vue'
  import { eventBus } from '@/shared/controller'

  defineProps({
    outline: {
      type: Array,
      default: () => [],
    },
  })

  onMounted(() => {
    eventBus.emit('apps:editor:read_outline', { source: 'outline-component' })
  })
</script>

<style scoped>
.gap-2 {
  gap: 8px;
}
</style>
