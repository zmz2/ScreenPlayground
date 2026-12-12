<template>
  <v-sheet class="pa-3 rounded-lg console-pane" color="surface">
    <div class="d-flex align-center gap-2 mb-2">
      <v-icon icon="mdi-play-circle-outline" size="18" />
      <div class="text-subtitle-2">Run Feedback</div>
      <v-spacer />
    </div>
    <div ref="logRef" class="log-area">
      <div
        v-for="(log, idx) in logs"
        :key="idx"
        class="log-line"
        :class="log.type"
      >
        <span class="time">{{ new Date(log.ts || Date.now()).toLocaleTimeString() }}</span>
        <span class="type">[{{ log.type || 'info' }}]</span>
        <span class="msg">{{ log.message }}</span>
      </div>
      <div v-if="logs.length === 0" class="text-medium-emphasis text-body-2">No feedback yet. Click Run to see results.</div>
    </div>
  </v-sheet>
</template>

<script setup>
  import { computed, ref, watch } from 'vue'

  const props = defineProps({
    logs: {
      type: Array,
      default: () => [],
    },
  })

  defineEmits([])

  const logRef = ref(null)
  const logCount = computed(() => props.logs?.length || 0)

  watch(
    () => logCount.value,
    () => {
      if (logRef.value) {
        logRef.value.scrollTop = logRef.value.scrollHeight
      }
    },
  )
</script>

<style scoped>
.console-pane {
  height: 100%;
}
.log-area {
  height: 100%;
  overflow-y: auto;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace;
  font-size: 0.85rem;
}
.log-line {
  padding: 0.25rem 0;
  display: flex;
  gap: 0.5rem;
  align-items: baseline;
}
.log-line.info .msg { color: #0f172a; }
.log-line.warn .msg { color: #b45309; }
.log-line.error .msg { color: #b91c1c; }
.time {
  color: #9ca3af;
  min-width: 4.5rem;
}
.type {
  color: #6b7280;
  min-width: 4rem;
}
.msg {
  word-break: break-word;
}
</style>
