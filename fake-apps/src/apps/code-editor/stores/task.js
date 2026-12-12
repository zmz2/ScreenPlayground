import { defineStore } from 'pinia'

function defaultTask () {
  return {
    id: '',
    title: '',
    summary: '',
    markdown: '',
    language: '',
  }
}

export const useTaskStore = defineStore('code-editor-task', {
  state: () => ({
    current: defaultTask(),
  }),
  actions: {
    setTask (task) {
      this.current = { ...defaultTask(), ...task }
    },
  },
})
