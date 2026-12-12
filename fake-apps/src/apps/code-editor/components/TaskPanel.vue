<template>
  <v-sheet class="pa-3 rounded-lg h-100" color="surface">
    <div class="text-subtitle-1 font-weight-medium mb-2">Task Instructions</div>
    <v-skeleton-loader v-if="loading" class="rounded-lg" type="article" />
    <v-textarea
      v-else
      auto-grow
      class="task-text"
      hide-details
      :model-value="task.markdown || ''"
      readonly
      rows="14"
      variant="outlined"
    />
  </v-sheet>
</template>

<script setup>
  import { storeToRefs } from 'pinia'
  import { useTaskStore } from '@/apps/code-editor/stores/task'

  const taskStore = useTaskStore()
  const { current: task } = storeToRefs(taskStore)

  defineProps({
    loading: Boolean,
  })
</script>

<style scoped>
.task-text {
  flex: 1 1 auto;
}
.task-text :deep(textarea) {
  font-family: "SF Pro", "PingFang SC", "Helvetica Neue", Arial, sans-serif;
  line-height: 1.6;
  height: 100% !important;
}
</style>
