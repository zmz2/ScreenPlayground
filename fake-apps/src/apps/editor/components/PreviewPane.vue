<template>
  <div class="preview-pane" v-html="rendered" />
</template>

<script setup>
  import MarkdownIt from 'markdown-it'
  import { computed } from 'vue'

  const props = defineProps({
    content: {
      type: String,
      default: '',
    },
  })

  const md = new MarkdownIt({
    html: false,
    breaks: true,
    linkify: true,
  })

  const rendered = computed(() => md.render(props.content || ''))
</script>

<style scoped>
.preview-pane {
  min-height: 100%;
  padding: 8px 12px 8px 18px;
  box-sizing: border-box;
}
.preview-pane :deep(code) {
  background: #f3f5f7;
  padding: 2px 6px;
  border-radius: 4px;
  font-size: 0.9em;
}
.preview-pane :deep(pre) {
  background: #0f172a;
  color: #e2e8f0;
  padding: 12px;
  border-radius: 8px;
  overflow-x: auto;
}
.preview-pane :deep(pre code) {
  background: transparent;
  color: inherit;
  display: block;
}
.preview-pane :deep(table) {
  width: 100%;
  border-collapse: collapse;
  margin: 12px 0;
}
.preview-pane :deep(ul),
.preview-pane :deep(ol) {
  padding-left: 1.4rem;
  margin: 6px 0;
}
.preview-pane :deep(th),
.preview-pane :deep(td) {
  border: 1px solid #e5e7eb;
  padding: 8px;
}
.preview-pane :deep(blockquote) {
  border-left: 4px solid #d1d5db;
  padding-left: 12px;
  color: #6b7280;
}
</style>
