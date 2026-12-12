import { defineStore } from 'pinia'
import { fetchTags } from '@/apps/contacts/services/mockApi'

export const useTagsStore = defineStore('contacts-tags', {
  state: () => ({
    tags: [],
    loading: false,
    error: '',
  }),
  getters: {
    mapById: state =>
      state.tags.reduce((acc, tag) => {
        acc[tag.id] = tag
        return acc
      }, {}),
  },
  actions: {
    async init () {
      if (this.tags.length > 0 || this.loading) {
        return
      }
      this.loading = true
      this.error = ''
      try {
        const { tags } = await fetchTags()
        this.tags = tags
      } catch (error) {
        this.error = error.message || 'Failed to load tags'
      } finally {
        this.loading = false
      }
    },
    setTags (tags) {
      this.tags = tags
    },
  },
})
