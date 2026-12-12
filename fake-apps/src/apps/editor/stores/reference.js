import MarkdownIt from 'markdown-it'
import { defineStore } from 'pinia'
import { fetchReferenceById, fetchReferences } from '@/apps/editor/services/mockApi'
import { createSessionRng, pickByRng, randomInt, shuffleByRng } from '@/shared/utils/sessionRandom'

const sessionRng = createSessionRng()
const md = new MarkdownIt({ html: false, breaks: true, linkify: true })

function toOutline (markdown = '') {
  const lines = markdown.split('\n')
  return lines
    .filter(line => /^##\s+/.test(line))
    .map(line => ({
      level: 2,
      text: line.replace(/^##\s+/, '').trim(),
    }))
}

export const useReferenceStore = defineStore('editor-reference', {
  state: () => ({
    references: [],
    current: null,
    loading: false,
    error: '',
  }),
  getters: {
    outline: state => (state.current ? toOutline(state.current.markdown) : []),
    rendered: state =>
      state.current ? md.render(state.current.markdown || '') : '',
  },
  actions: {
    async fetchAll () {
      if (this.references.length > 0) {
        return
      }
      this.loading = true
      this.error = ''
      try {
        const { references } = await fetchReferences()
        this.references = references
      } catch (error) {
        this.error = error.message || 'Failed to load reference materials'
      } finally {
        this.loading = false
      }
    },
    async pickRandom () {
      await this.fetchAll()
      if (this.references.length === 0) {
        return null
      }
      const target
        = pickByRng(this.references, sessionRng)
      await this.setCurrent(target.id)
      return this.current
    },
    async setCurrent (id) {
      if (!id) {
        return
      }
      this.loading = true
      this.error = ''
      try {
        const ref = await fetchReferenceById(id)
        this.current = ref
      } catch (error) {
        this.error = error.message || 'Failed to load reference materials'
      } finally {
        this.loading = false
      }
    },
  },
})
