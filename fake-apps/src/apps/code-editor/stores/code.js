import { defineStore } from 'pinia'
import { runCode } from '@/apps/code-editor/services/mockApi'
import { eventBus } from '@/shared/controller'

const MAX_STACK = 50

function defaultDoc () {
  return {
    id: '',
    title: '',
    language: 'javascript',
    content: '',
    updatedAt: 0,
    dirty: false,
    stats: { lines: 0, chars: 0 },
  }
}

export const useCodeStore = defineStore('code-editor-doc', {
  state: () => ({
    doc: defaultDoc(),
    mode: 'source',
    undoStack: [],
    redoStack: [],
    logs: [],
    previewContent: '',
    _runCount: 0,
  }),
  getters: {
    language: state => state.doc.language || 'javascript',
  },
  actions: {
    setDoc (doc) {
      this.doc = {
        ...defaultDoc(),
        ...doc,
        dirty: false,
      }
      this.undoStack = []
      this.redoStack = []
      this.recomputeStats()
      this.updatePreview()
      eventBus.emit('apps:code-editor:load_doc', {
        id: this.doc.id,
        title: this.doc.title,
        language: this.doc.language,
      })
    },
    setContent (value) {
      if (value === this.doc.content) {
        return
      }
      const hadErrors = this.logs.some(log => log.type === 'error')
      this._pushUndo(this.doc.content)
      this.doc.content = value
      this.doc.dirty = true
      this.recomputeStats()
      this.updatePreview()
      eventBus.emit('apps:code-editor:edit_content', {
        lines: this.doc.stats.lines,
        chars: this.doc.stats.chars,
      })
      if (hadErrors) {
        eventBus.emit('apps:code-editor:fix_errors', {
          lines: this.doc.stats.lines,
        })
      }
    },
    setLanguage (lang) {
      this.doc.language = lang
      this.doc.dirty = true
      this.recomputeStats()
      this.updatePreview()
      eventBus.emit('apps:code-editor:set_language', { language: lang })
    },
    setMode (mode) {
      if (this.mode === mode) {
        return
      }
      this.mode = mode
      eventBus.emit('apps:code-editor:toggle_mode', { mode })
    },
    setTitle (title) {
      this.doc.title = title
      this.doc.dirty = true
      eventBus.emit('apps:code-editor:set_title', { event: 'set_title' })
    },
    appendLog (log) {
      const ts = Date.now()
      const last = this.logs.at(-1)
      if (
        last
        && last.type === log.type
        && last.message === log.message
        && ts - (last.ts || 0) < 1000
      ) {
        return
      }
      this.logs.push({ ...log, ts })
    },
    clearLogs () {
      this.logs = []
      eventBus.emit('apps:code-editor:clear_logs', {})
    },
    buildPreview () {
      const lang = (this.language || '').toLowerCase()
      const consoleBridge = `
<script>
(function(){
  const send = (type, args) => parent && parent.postMessage({ source:'code-preview-console', type, message: args.join(' ') }, '*');
  ['log','info','warn','error'].forEach(level => {
    const orig = console[level];
    console[level] = function(...a){ send(level, a); if (orig) orig.apply(console, a); }
  });
  window.addEventListener('error', e => send('error', [e.message]));
})();
</script>`
      if (lang.includes('html')) {
        return `<html><head>${consoleBridge}</head><body>${this.doc.content || ''}</body></html>`
      }
      if (lang.includes('css')) {
        return `<html><head>${consoleBridge}<style>${this.doc.content || ''}</style></head><body><div class="demo">CSS Preview</div></body></html>`
      }
      return `<html><head>${consoleBridge}</head><body><script>${this.doc.content || ''}<\/script></body></html>`
    },
    undo () {
      if (this.undoStack.length === 0) {
        return
      }
      const prev = this.undoStack.pop()
      this.redoStack.push(this.doc.content)
      this.doc.content = prev
      this.doc.dirty = true
      this.recomputeStats()
      eventBus.emit('apps:code-editor:undo', {})
    },
    redo () {
      if (this.redoStack.length === 0) {
        return
      }
      const next = this.redoStack.pop()
      this.undoStack.push(this.doc.content)
      this.doc.content = next
      this.doc.dirty = true
      this.recomputeStats()
      eventBus.emit('apps:code-editor:redo', {})
    },
    save () {
      const hadPreviousSave = this.doc.updatedAt > 0
      this.doc.updatedAt = Date.now()
      this.doc.dirty = false
      this.redoStack = []
      eventBus.emit('apps:code-editor:save', { id: this.doc.id })
      if (hadPreviousSave) {
        eventBus.emit('apps:code-editor:improve_and_save', { id: this.doc.id })
      }
    },
    recomputeStats () {
      const text = this.doc.content || ''
      const lines = text ? text.split('\n').length : 0
      const chars = text.length
      this.doc.stats = { lines, chars }
      eventBus.emit('apps:code-editor:metrics', { lines, chars })
    },
    _pushUndo (content) {
      this.undoStack.push(content)
      if (this.undoStack.length > MAX_STACK) {
        this.undoStack.shift()
      }
      this.redoStack = []
    },
    async run () {
      this._runCount++
      const hadPreviousErrors = this.logs.some(log => log.type === 'error')
      const logCountBefore = this.logs.length
      eventBus.emit('apps:code-editor:run', {
        language: this.language,
        lines: this.doc.stats.lines,
      })
      if (this._runCount > 1) {
        eventBus.emit('apps:code-editor:run_again', {
          language: this.language,
        })
      }
      try {
        const result = await runCode({
          code: this.doc.content,
          language: this.language,
        })
        if (result.logs) {
          for (const log of result.logs) {
            this.appendLog(log)
          }
        }
        if (result.error) {
          this.appendLog({ type: 'error', message: String(result.error) })
          eventBus.emit('apps:code-editor:log_error', { message: String(result.error) })
        }
      } catch (error) {
        this.appendLog({ type: 'error', message: error.message || 'Runtime error' })
        eventBus.emit('apps:code-editor:log_error', { message: error.message })
      }
      const newLogs = this.logs.slice(logCountBefore)
      const hasNewErrors = newLogs.some(log => log.type === 'error')
      if (!hasNewErrors && hadPreviousErrors) {
        eventBus.emit('apps:code-editor:run_clean', { language: this.language })
      }
      if (this.logs.length > 0) {
        eventBus.emit('apps:code-editor:verify_output', { logCount: this.logs.length })
      }
    },
    updatePreview () {
      this.previewContent = this.buildPreview()
      eventBus.emit('apps:code-editor:update_preview', {
        language: this.language,
        mode: this.mode,
      })
    },
  },
})

eventBus.on('controller:collect', ({ app }) => {
  if (app !== 'code-editor') {
    return
  }
  const store = useCodeStore()
  eventBus.emit('task:collected', {
    app: 'code-editor',
    state: {
      code: store.doc.content,
      language: store.language,
      stats: store.doc.stats,
      logs: store.logs,
    },
  })
})
