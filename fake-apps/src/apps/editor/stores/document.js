import MarkdownIt from 'markdown-it'
import { defineStore } from 'pinia'
import { fetchDoc } from '@/apps/editor/services/mockApi'
import { eventBus } from '@/shared/controller'

const md = new MarkdownIt({ html: false, breaks: true, linkify: true })

const MAX_STACK = 50

function cloneDoc (doc = {}) {
  return {
    id: doc.id || '',
    title: doc.title || '',
    content: doc.content || '',
    updatedAt: doc.updatedAt || Date.now(),
    stats: doc.stats || { words: 0, chars: 0, headings: [] },
    dirty: !!doc.dirty,
  }
}

const LS_KEY = 'editor-doc-draft'

function saveToLocalStorage (doc) {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(doc))
  } catch (error) {
    console.warn('[editor] localStorage save failed:', error)
  }
}

function loadFromLocalStorage () {
  try {
    const raw = localStorage.getItem(LS_KEY)
    if (raw) {
      return JSON.parse(raw)
    }
  } catch (error) {
    console.warn('[editor] localStorage load failed:', error)
  }
  return null
}

export const useDocumentStore = defineStore('editor-doc', {
  state: () => ({
    doc: cloneDoc(),
    mode: 'source',
    undoStack: [],
    redoStack: [],
    loading: false,
    saving: false,
    _saveTimer: null,
    lastTitleSet: '',
  }),
  getters: {
    outline: state => state.doc.stats?.headings || [],
  },
  actions: {
    _autoSave () {
      if (this._saveTimer) {
        clearTimeout(this._saveTimer)
      }
      this._saveTimer = setTimeout(() => {
        if (this.doc.dirty) {
          saveToLocalStorage(this.doc)
        }
      }, 300)
    },
    _setupBeforeUnload () {
      if (typeof window !== 'undefined') {
        window.onbeforeunload = e => {
          if (this.doc.dirty) {
            e.preventDefault()
            e.returnValue = 'You have unsaved content. Are you sure you want to leave?'
            return e.returnValue
          }
        }
      }
    },
    async load () {
      this.loading = true
      this._setupBeforeUnload()
      try {
        // Try to restore from localStorage first
        const saved = loadFromLocalStorage()
        if (saved && (saved.title || saved.content)) {
          this.setDoc(saved)
          this.doc.dirty = false // restored content is considered saved
          return
        }
        const doc = await fetchDoc()
        this.setDoc(doc)
      } finally {
        this.loading = false
      }
    },
    setDoc (doc) {
      this.doc = cloneDoc(doc)
      this.undoStack = []
      this.redoStack = []
      this.recomputeStats()
    },
    setMode (mode) {
      if (!mode || this.mode === mode) {
        return
      }
      this.mode = mode
      eventBus.emit('apps:editor:toggle_mode', { mode })
    },
    setTitle (title) {
      const escaped = String(title)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;')
      this.doc.title = escaped
      this.doc.dirty = true
      this.lastTitleSet = escaped
      eventBus.emit('apps:editor:set_title', { title: escaped })
      this._touch()
      this._autoSave()
    },
    applyChange (content) {
      if (content === this.doc.content) {
        return
      }
      this._pushUndo(this.doc.content)
      this.doc.content = content
      this.doc.dirty = true
      this.recomputeStats()
      eventBus.emit('apps:editor:metrics', { words: this.doc.stats.words })
      this._autoSave()
    },
    insertText (text, cursorIndex = null) {
      const current = this.doc.content || ''
      if (cursorIndex == null || cursorIndex < 0) {
        this.applyChange(current + text)
        return
      }
      const next = current.slice(0, cursorIndex) + text + current.slice(cursorIndex)
      this.applyChange(next)
    },
    markChecklist (count = 0) {
      eventBus.emit('apps:editor:apply_checklist', { count })
    },
    addHeading (text, level = 2) {
      const prefix = '#'.repeat(Math.min(Math.max(level, 1), 6))
      const block = `${prefix} ${text}\n`
      this.insertText(block)
      eventBus.emit('apps:editor:add_heading', { level, text })
    },
    insertTable (rows = 3, cols = 3, cursorIndex = null) {
      const header = `| ${new Array(cols).fill('Heading').join(' | ')} |\n`
      const divider = `| ${new Array(cols).fill('---').join(' | ')} |\n`
      const body = Array.from({ length: rows - 1 })
        .fill(null)
        .map(() => `| ${new Array(cols).fill('Cell').join(' | ')} |`)
        .join('\n')
      this.insertText(`${header}${divider}${body}\n`, cursorIndex)
      eventBus.emit('apps:editor:insert_table', { rows, cols })
    },
    insertCode (language = '', cursorIndex = null) {
      const block = `\n\`\`\`${language}\n// Enter code example here\n\`\`\`\n`
      this.insertText(block, cursorIndex)
      eventBus.emit('apps:editor:insert_code', { language })
    },
    insertLink (text = 'Example Link', url = 'https://example.com', cursorIndex = null) {
      this.insertText(`[${text}](${url})`, cursorIndex)
      eventBus.emit('apps:editor:insert_link', { url })
    },
    insertImage (url = 'https://placehold.co/640x360/png', cursorIndex = null) {
      this.insertText(`\n![Placeholder Image](${url})\n`, cursorIndex)
      eventBus.emit('apps:editor:insert_image', { url })
    },
    formatInline (kind = 'bold') {
      eventBus.emit('apps:editor:format_inline', { kind })
    },
    async save () {
      if (this.saving) {
        return
      }
      const title = (this.doc.title || '').trim()
      if (!title) {
        eventBus.emit('apps:editor:save_blocked', { reason: 'empty_title' })
        return
      }
      this.saving = true
      try {
        await new Promise(resolve => setTimeout(resolve, 420))
        this.doc.updatedAt = Date.now()
        this.doc.dirty = false
        this.redoStack = []
        // Clear localStorage after successful save
        try {
          localStorage.removeItem(LS_KEY)
        } catch {}
        eventBus.emit('apps:editor:save_doc', { id: this.doc.id })
      } finally {
        this.saving = false
      }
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
      eventBus.emit('apps:editor:undo', {})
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
      eventBus.emit('apps:editor:redo', {})
    },
    recomputeStats () {
      const text = this.doc.content || ''
      const words = text.trim() ? text.trim().split(/\s+/).length : 0
      const chars = text.length
      const headings = []
      for (const token of md.parse(text, {})) {
        if (token.type === 'heading_open') {
          const level = Number(token.tag?.replace('h', '') || 0)
          if (level >= 2 && level <= 4) {
            const next = token.map ? text.split('\n')[token.map[0]] || '' : ''
            const clean = next.replace(/^#+\s*/, '').trim()
            headings.push({ level, text: clean })
          }
        }
      }
      this.doc.stats = { words, chars, headings }
    },
    _pushUndo (content) {
      this.undoStack.push(content)
      if (this.undoStack.length > MAX_STACK) {
        this.undoStack.shift()
      }
      this.redoStack = []
    },
    _touch () {
      this.doc.updatedAt = Date.now()
    },
    insertContent () {
      eventBus.emit('apps:editor:insert_content', {})
    },
    fetchReferences () {
      eventBus.emit('apps:editor:fetch_references', {})
    },
    selectReference () {
      eventBus.emit('apps:editor:select_reference', {})
    },
    readOutline () {
      eventBus.emit('apps:editor:read_outline', {})
    },
    makeEdits () {
      eventBus.emit('apps:editor:make_edits', {})
    },
    navigateReview () {
      eventBus.emit('apps:editor:navigate_review', { target: 'review' })
    },
    readRequirements () {
      eventBus.emit('apps:editor:read_requirements', {})
    },
    createFormattedDoc () {
      eventBus.emit('apps:editor:create_formatted_doc', {})
    },
    loadDocument () {
      eventBus.emit('apps:editor:load_document', {})
    },
    analyzeOutline () {
      eventBus.emit('apps:editor:analyze_outline', {})
    },
    insertHeadingAfterShortest () {
      eventBus.emit('apps:editor:insert_heading_after_shortest', {})
    },
    recomputeStatsAction () {
      eventBus.emit('apps:editor:recompute_stats', {})
    },
  },
})

// Recycle current document state for RL final scoring
eventBus.on('controller:collect', ({ app }) => {
  if (app !== 'editor') {
    return
  }
  const store = useDocumentStore()
  eventBus.emit('task:collected', {
    app: 'editor',
    state: {
      markdown: store.doc.content,
      stats: store.doc.stats,
      title: store.doc.title,
    },
  })
})
