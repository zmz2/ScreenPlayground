<template>
  <div class="d-flex flex-column gap-3 h-100">
    <Toolbar
      :dirty="doc.dirty"
      :mode="mode"
      :saving="saving"
      @add-heading="addHeading"
      @format="formatInline"
      @insert-code="insertCode"
      @insert-image="insertImage"
      @insert-link="insertLink"
      @insert-list="insertList"
      @insert-table="insertTable"
      @insert-todo="insertTodo"
      @redo="redo"
      @save="save"
      @set-mode="setMode"
      @undo="undo"
    />

    <v-card class="pa-3 h-100" elevation="1">
      <div class="d-flex align-center gap-3 mb-3 flex-wrap">
        <v-text-field
          v-model="title"
          class="flex-1-1"
          density="comfortable"
          hide-details
          label="Document Title"
          variant="outlined"
        />
        <v-chip :color="mode === 'source' ? 'primary' : 'surface-variant'" label>
          {{ mode === 'source' ? 'Source View' : 'Preview' }}
        </v-chip>
      </div>

      <div class="editor-surface">
        <textarea
          v-if="mode === 'source'"
          ref="textareaRef"
          v-model="content"
          class="editor-textarea"
          placeholder="Start writing Markdown..."
          @keydown.ctrl.s.prevent="save"
          @keydown.meta.s.prevent="save"
          @paste="handlePaste"
        />
        <div v-else class="render-wrapper">
          <PreviewPane :content="content" />
        </div>
      </div>
    </v-card>

    <StatusBar
      :dirty="doc.dirty"
      :stats="doc.stats"
      :updated-at="doc.updatedAt"
    />
  </div>
</template>

<script setup>
  import { computed, nextTick, onUnmounted, ref, watch } from 'vue'
  import PreviewPane from '@/apps/editor/components/PreviewPane.vue'
  import StatusBar from '@/apps/editor/components/StatusBar.vue'
  import Toolbar from '@/apps/editor/components/Toolbar.vue'
  import { useDocumentStore } from '@/apps/editor/stores/document'
  import { eventBus } from '@/shared/controller'

  function onSaveBlocked ({ reason }) {
    if (reason === 'empty_title') {
      alert('Please enter a document title. Title cannot be empty.')
    }
  }
  eventBus.on('apps:editor:save_blocked', onSaveBlocked)
  onUnmounted(() => {
    eventBus.off('apps:editor:save_blocked', onSaveBlocked)
  })

  const textareaRef = ref(null)
  const store = useDocumentStore()

  const doc = computed(() => store.doc)
  const content = computed({
    get: () => store.doc.content,
    set: value => {
      store.applyChange(value)
      eventBus.emit('apps:editor:make_edits', { source: 'textarea' })
    },
  })
  const title = computed({
    get: () => store.doc.title,
    set: value => store.setTitle(value),
  })
  const mode = computed(() => store.mode)
  const saving = computed(() => store.saving)

  function setMode (next) {
    store.setMode(next)
  }

  function addHeading (level = 2) {
    store.addHeading('Add Section', level)
  }

  function insertList () {
    insertAtCursor('- Item one\n- Item two\n')
    eventBus.emit('apps:editor:insert_content', { kind: 'list' })
  }

  function insertTodo () {
    insertAtCursor('- [ ] Todo item A\n- [ ] Todo item B\n')
    store.markChecklist(2)
    eventBus.emit('apps:editor:insert_content', { kind: 'todo' })
  }

  function insertCode () {
    store.insertCode('javascript', cursorPos())
  }

  function insertTable () {
    store.insertTable(3, 3, cursorPos())
  }

  function insertLink () {
    wrapSelection('[', '](https://example.com)')
    eventBus.emit('apps:editor:insert_link', { url: 'https://example.com' })
  }

  function insertImage () {
    store.insertImage('https://placehold.co/640x360/png', cursorPos())
  }

  function formatInline (kind) {
    const map = {
      bold: ['**', '**'],
      italic: ['*', '*'],
      code: ['`', '`'],
    }
    const [prefix, suffix] = map[kind] || ['`', '`']
    wrapSelection(prefix, suffix)
    store.formatInline(kind)
  }

  function undo () {
    store.undo()
    focusEditor()
  }

  function redo () {
    store.redo()
    focusEditor()
  }

  function save () {
    store.save()
  }

  function insertAtCursor (text) {
    const el = textareaRef.value
    const pos = el ? el.selectionStart : null
    store.insertText(text, pos)
    focusEditor()
  }

  function wrapSelection (prefix, suffix) {
    const el = textareaRef.value
    const current = content.value || ''
    if (!el) {
      store.applyChange(`${prefix}${suffix}`)
      return
    }
    const { selectionStart, selectionEnd } = el
    const selected = current.slice(selectionStart, selectionEnd)
    const next
      = current.slice(0, selectionStart)
        + prefix
        + selected
        + suffix
        + current.slice(selectionEnd)
    store.applyChange(next)
    nextTick(() => {
      const start = selectionStart + prefix.length
      const end = start + selected.length
      el.setSelectionRange(start, end)
      focusEditor()
    })
  }

  function cursorPos () {
    return textareaRef.value ? textareaRef.value.selectionStart : null
  }

  function focusEditor () {
    const el = textareaRef.value
    if (el) el.focus()
  }

  // Strip HTML tags and convert to plain text/Markdown
  function htmlToMarkdown (html) {
    // Remove script and style elements
    let text = html.replace(/<script[\s\S]*?<\/script>/gi, '')
    text = text.replace(/<style[\s\S]*?<\/style>/gi, '')
    // Convert common HTML to Markdown
    text = text.replace(/<br\s*\/?>/gi, '\n')
    text = text.replace(/<\/p>/gi, '\n\n')
    text = text.replace(/<\/div>/gi, '\n')
    text = text.replace(/<\/h[1-6]>/gi, '\n\n')
    text = text.replace(/<li[^>]*>/gi, '\n- ')
    // Remove remaining HTML tags
    text = text.replace(/<[^>]+>/g, '')
    // Decode HTML entities
    text = text.replace(/&nbsp;/g, ' ')
    text = text.replace(/&amp;/g, '&')
    text = text.replace(/&lt;/g, '<')
    text = text.replace(/&gt;/g, '>')
    text = text.replace(/&quot;/g, '"')
    text = text.replace(/&#039;/g, '\'')
    // Clean up excessive whitespace
    text = text.replace(/[ \t]+/g, ' ')
    text = text.replace(/\n{3,}/g, '\n\n')
    return text.trim()
  }

  function handlePaste (e) {
    const clipboardData = e.clipboardData
    if (!clipboardData) return

    const html = clipboardData.getData('text/html')
    const text = clipboardData.getData('text/plain')

    if (html) {
      // If HTML is available, convert it to Markdown
      const markdown = htmlToMarkdown(html)
      e.preventDefault()
      const el = textareaRef.value
      const pos = el ? el.selectionStart : null
      store.insertText(markdown, pos)
      nextTick(() => focusEditor())
    }
    // If only plain text, let default behavior handle it
  }

  watch(
    () => store.mode,
    value => {
      if (value === 'source') {
        nextTick(() => focusEditor())
      }
    },
  )
</script>

<style scoped>
.editor-surface {
  min-height: 420px;
  max-height: calc(100vh - 240px);
  display: flex;
}
.editor-textarea {
  width: 100%;
  min-height: 420px;
  max-height: calc(100vh - 260px);
  border: 1px solid #e5e7eb;
  border-radius: 10px;
  padding: 12px;
  resize: vertical;
  font-family: ui-monospace, SFMono-Regular, SFMono-Regular, Menlo, Monaco, Consolas,
    "Liberation Mono", "Courier New", monospace;
  line-height: 1.5;
  background: #0a0f1a;
  color: #e2e8f0;
}
.render-wrapper {
  flex: 1 1 auto;
  max-height: calc(100vh - 260px);
  overflow-y: auto;
  border: 1px solid #e5e7eb;
  border-radius: 10px;
  padding: 12px;
  background: #ffffff;
}
.gap-3 {
  gap: 12px;
}
.gap-2 {
  gap: 8px;
}
.flex-1-1 {
  flex: 1 1 240px;
}
</style>
