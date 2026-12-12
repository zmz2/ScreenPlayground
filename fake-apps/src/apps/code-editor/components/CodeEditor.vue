<template>
  <div class="editor-shell">
    <div ref="containerRef" class="editor-container" />
  </div>
</template>

<script setup>
  import * as monaco from 'monaco-editor'
  import editorWorker from 'monaco-editor/esm/vs/editor/editor.worker?worker'
  import cssWorker from 'monaco-editor/esm/vs/language/css/css.worker?worker'
  import htmlWorker from 'monaco-editor/esm/vs/language/html/html.worker?worker'
  import jsonWorker from 'monaco-editor/esm/vs/language/json/json.worker?worker'
  import tsWorker from 'monaco-editor/esm/vs/language/typescript/ts.worker?worker'
  import { onBeforeUnmount, onMounted, ref, watch } from 'vue'

  const props = defineProps({
    modelValue: {
      type: String,
      default: '',
    },
    language: {
      type: String,
      default: 'python',
    },
  })

  const emit = defineEmits(['update:modelValue'])

  const containerRef = ref(null)
  let editor = null
  let monacoEnvironmentReady = false

  function ensureMonacoEnvironment () {
    if (monacoEnvironmentReady || typeof window === 'undefined') return
    globalThis.MonacoEnvironment = {
      getWorker (_, label) {
        if (label === 'json') return new jsonWorker()
        if (label === 'css' || label === 'scss' || label === 'less') return new cssWorker()
        if (label === 'html' || label === 'handlebars' || label === 'razor') return new htmlWorker()
        if (label === 'typescript' || label === 'javascript') return new tsWorker()
        return new editorWorker()
      },
    }
    monacoEnvironmentReady = true
  }

  function createEditor () {
    if (!containerRef.value || typeof window === 'undefined') return
    ensureMonacoEnvironment()
    editor = monaco.editor.create(containerRef.value, {
      value: props.modelValue || '',
      language: props.language || 'python',
      theme: 'vs-dark',
      automaticLayout: true,
      minimap: { enabled: false },
    })
    if (containerRef.value) containerRef.value.__monacoEditor = editor
    editor.onDidChangeModelContent(() => {
      const newValue = editor.getValue()
      emit('update:modelValue', newValue)
    })
  }

  function disposeEditor () {
    if (editor) {
      editor.dispose()
      editor = null
    }
  }

  function setLanguage (lang) {
    if (!editor) return
    const model = editor.getModel()
    if (model) {
      monaco.editor.setModelLanguage(model, lang || 'python')
    }
  }

  function setValue (val) {
    if (!editor) return
    const model = editor.getModel()
    if (model && model.getValue() !== val) {
      model.setValue(val || '')
    }
  }

  function relayout () {
    if (editor) {
      editor.layout()
    }
  }

  function format () {
    if (!editor) return
    const action = editor.getAction('editor.action.formatDocument')
    if (action) action.run()
  }

  function getCurrentValue () {
    return editor ? editor.getValue() : ''
  }

  defineExpose({
    get editor () {
      return editor
    },
    format,
    getCurrentValue,
  })

  onMounted(() => {
    createEditor()
  })

  watch(
    () => props.language,
    lang => setLanguage(lang),
  )

  watch(
    () => props.modelValue,
    val => setValue(val),
  )

  onBeforeUnmount(() => {
    disposeEditor()
  })
</script>

<style scoped>
.editor-shell {
  border: 0.0625rem solid #e5e7eb;
  border-radius: 0.625rem;
  height: 100%;
  min-height: 100%;
  overflow: hidden;
}
.editor-container {
  height: 100%;
  min-height: 100%;
}
</style>
