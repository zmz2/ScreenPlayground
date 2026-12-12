<template>
  <div class="preview-pane">
    <iframe
      v-if="isHtml"
      ref="frameRef"
      class="preview-frame"
      sandbox="allow-scripts allow-same-origin"
      :srcdoc="content"
    />
    <pre v-else class="preview-code">{{ content }}</pre>
  </div>
</template>

<script setup>
  import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
  import { useCodeStore } from '@/apps/code-editor/stores/code'

  const props = defineProps({
    content: {
      type: String,
      default: '',
    },
    language: {
      type: String,
      default: 'javascript',
    },
  })

  const frameRef = ref(null)
  const isHtml = computed(() => (props.language || '').toLowerCase().includes('html'))
  const codeStore = useCodeStore()

  function handleMessage (e) {
    if (!e?.data || e.data.source !== 'code-preview-console') return
    const type = e.data.type || 'info'
    const message = typeof e.data.message === 'string' ? e.data.message : JSON.stringify(e.data.message)
    codeStore.appendLog({ type, message })
  }

  watch(
    () => props.content,
    () => {
      if (isHtml.value && frameRef.value) {
        frameRef.value.srcdoc = props.content
      }
    },
  )

  onMounted(() => {
    window.addEventListener('message', handleMessage)
  })

  onBeforeUnmount(() => {
    window.removeEventListener('message', handleMessage)
  })
</script>

<style scoped>
.preview-pane {
  border: 0.0625rem solid #e5e7eb;
  border-radius: 0.625rem;
  height: 100%;
  background: #f8fafc;
  overflow: hidden;
}
.preview-frame {
  width: 100%;
  height: 100%;
  border: none;
}
.preview-code {
  margin: 0;
  padding: 0.75rem;
  white-space: pre-wrap;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace;
  color: #0f172a;
  height: 100%;
}
</style>
