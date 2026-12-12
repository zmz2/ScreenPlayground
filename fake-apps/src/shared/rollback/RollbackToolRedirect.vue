<template>
  <div class="rollback-tool-redirect" :data-testid="testId" />
</template>

<script setup>
  import { nextTick, onMounted } from 'vue'
  import { useRouter } from 'vue-router'

  const props = defineProps({
    appHomePath: { type: String, required: true },
    testId: { type: String, default: 'rollback-tool-redirect' },
    delayMs: { type: Number, default: 0 },
  })

  const router = useRouter()

  onMounted(() => {
    const devtools = window.__APP_ROLLBACK_DEVTOOLS__
    const health = devtools?.health?.() || {}
    devtools?.openTool?.({
      sessionId: health.activeSessionId || '',
      treeId: health.activeTreeId || '',
    })
    nextTick(() => {
      const redirect = () => router.replace(props.appHomePath).catch(() => {})
      if (props.delayMs > 0) {
        setTimeout(redirect, props.delayMs)
      } else {
        redirect()
      }
    })
  })
</script>

<style scoped>
.rollback-tool-redirect {
  min-height: 1px;
}
</style>
