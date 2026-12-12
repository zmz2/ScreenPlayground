<template>
  <section class="secure-notes-page">
    <header class="page-header">
      <div>
        <h1>Secure Notes</h1>
        <p>Encrypted storage of sensitive information</p>
      </div>
      <button class="btn-add" @click="showCreate = true">
        <svg
          fill="none"
          height="16"
          stroke="currentColor"
          stroke-width="2"
          viewBox="0 0 24 24"
          width="16"
        ><line x1="12" x2="12" y1="5" y2="19" /><line x1="5" x2="19" y1="12" y2="12" /></svg>
        New Note
      </button>
    </header>

    <div class="search-bar">
      <svg
        fill="none"
        height="16"
        stroke="currentColor"
        stroke-width="2"
        viewBox="0 0 24 24"
        width="16"
      ><circle cx="11" cy="11" r="8" /><line x1="21" x2="16.65" y1="21" y2="16.65" /></svg>
      <input v-model="search" placeholder="Search notes..." type="text">
    </div>

    <div class="category-tabs">
      <button
        v-for="c in categories"
        :key="c"
        class="tab-btn"
        :class="{ active: activeCat === c }"
        @click="activeCat = c"
      >{{ c }}</button>
    </div>

    <div class="notes-grid">
      <article v-for="note in filteredNotes" :key="note.id" class="note-card">
        <div class="note-header">
          <span class="note-cat-badge" :class="`cat-${note.category}`">{{ note.category }}</span>
          <button class="note-delete" @click="deleteNote(note.id)">
            <svg
              fill="none"
              height="14"
              stroke="currentColor"
              stroke-width="2"
              viewBox="0 0 24 24"
              width="14"
            ><polyline points="3 6 5 6 21 6" /><path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2" /></svg>
          </button>
        </div>
        <h3 class="note-title">{{ note.title }}</h3>
        <p class="note-content">{{ note.content }}</p>
        <div class="note-footer">
          <span class="note-date">{{ note.updatedAt }}</span>
          <button class="copy-btn" @click="copyNote(note)">
            <svg
              fill="none"
              height="14"
              stroke="currentColor"
              stroke-width="2"
              viewBox="0 0 24 24"
              width="14"
            ><rect
              height="13"
              rx="2"
              ry="2"
              width="13"
              x="9"
              y="9"
            /><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1" /></svg>
            Copy
          </button>
        </div>
      </article>
    </div>

    <div v-if="showCreate" class="modal-overlay" @click.self="showCreate = false">
      <div class="modal">
        <h2>New Secure Note</h2>
        <label>Title <input v-model="newNote.title" placeholder="Note title" type="text"></label>
        <label>Category
          <select v-model="newNote.category">
            <option v-for="c in categories" :key="c" :value="c">{{ c }}</option>
          </select>
        </label>
        <label>Content <textarea v-model="newNote.content" placeholder="Encrypted content..." rows="4" />
        </label>
        <div class="modal-actions">
          <button class="btn-cancel" @click="showCreate = false">Cancel</button>
          <button class="btn-confirm" @click="createNote">Create</button>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup>
  const categories = ['All', 'Finance', 'Medical', 'Personal', 'Work']
  const activeCat = ref('All')
  const search = ref('')
  const showCreate = ref(false)
  const notes = ref([])
  const newNote = reactive({ title: '', category: 'Personal', content: '' })

  onMounted(async () => {
    const { fetchSecureNotes } = await import('@/apps/cipher-grid/services/mockApi.js')
    notes.value = await fetchSecureNotes()
  })

  const filteredNotes = computed(() => {
    let list = notes.value
    if (activeCat.value !== 'All') list = list.filter(n => n.category === activeCat.value)
    if (search.value) list = list.filter(n => n.title.includes(search.value) || n.content.includes(search.value))
    return list
  })

  function copyNote (note) {
    navigator.clipboard?.writeText(note.content)
  }

  async function createNote () {
    if (!newNote.title.trim()) return
    const { createSecureNote } = await import('@/apps/cipher-grid/services/mockApi.js')
    const created = await createSecureNote({ title: newNote.title, category: newNote.category, content: newNote.content })
    notes.value.unshift(created)
    newNote.title = ''
    newNote.content = ''
    showCreate.value = false
  }

  async function deleteNote (id) {
    const { deleteSecureNote } = await import('@/apps/cipher-grid/services/mockApi.js')
    await deleteSecureNote(id)
    notes.value = notes.value.filter(n => n.id !== id)
  }
</script>

<style scoped>
.secure-notes-page {
  --bg-dark: #070d1a; --bg-card: rgba(10,18,32,0.9); --accent-gold: #c9973a; --accent-teal: #1aab6e;
  --text-primary: #e4ecf7; --text-secondary: #7a90a8;
  min-height: calc(100vh - 24px); padding: 16px 16px 100px; color: var(--text-primary); background: var(--bg-dark);
}
.page-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 16px; }
.page-header h1 { margin: 0 0 4px; font-size: 20px; font-weight: 700; }
.page-header p { margin: 0; font-size: 13px; color: var(--text-secondary); }
.btn-add { display: flex; align-items: center; gap: 6px; padding: 8px 14px; border-radius: 10px; background: rgba(26,171,110,0.15); border: 1px solid rgba(26,171,110,0.3); color: #3dd49e; font-size: 13px; font-weight: 600; cursor: pointer; }
.search-bar { display: flex; align-items: center; gap: 8px; padding: 10px 14px; border-radius: 12px; background: var(--bg-card); border: 1px solid rgba(201,151,58,0.1); margin-bottom: 12px; color: var(--text-secondary); }
.search-bar input { flex: 1; background: transparent; border: none; color: var(--text-primary); font-size: 14px; outline: none; }
.category-tabs { display: flex; gap: 8px; margin-bottom: 14px; overflow-x: auto; }
.tab-btn { padding: 6px 14px; border-radius: 999px; border: 1px solid rgba(201,151,58,0.12); background: transparent; color: var(--text-secondary); font-size: 12px; cursor: pointer; white-space: nowrap; }
.tab-btn.active { background: rgba(201,151,58,0.15); border-color: rgba(201,151,58,0.3); color: #e8b95c; }
.notes-grid { display: grid; gap: 10px; }
.note-card { border-radius: 14px; background: var(--bg-card); border: 1px solid rgba(201,151,58,0.08); padding: 14px; }
.note-header { display: flex; justify-content: space-between; margin-bottom: 8px; }
.note-cat-badge { padding: 3px 8px; border-radius: 6px; font-size: 10px; font-weight: 600; }
.cat-Finance { background: rgba(201,151,58,0.15); color: #e8b95c; }
.cat-Medical { background: rgba(212,80,80,0.15); color: #e07070; }
.cat-Personal { background: rgba(26,171,110,0.15); color: #3dd49e; }
.cat-Work { background: rgba(100,149,237,0.15); color: #7ea5e8; }
.note-delete { background: none; border: none; color: var(--text-secondary); cursor: pointer; padding: 4px; }
.note-title { margin: 0 0 6px; font-size: 15px; font-weight: 600; }
.note-content { margin: 0 0 10px; font-size: 13px; color: var(--text-secondary); line-height: 1.5; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
.note-footer { display: flex; justify-content: space-between; align-items: center; }
.note-date { font-size: 11px; color: var(--text-secondary); }
.copy-btn { display: flex; align-items: center; gap: 4px; padding: 4px 10px; border-radius: 8px; background: rgba(201,151,58,0.1); border: none; color: var(--accent-gold); font-size: 11px; cursor: pointer; }
.modal-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.6); display: flex; align-items: center; justify-content: center; z-index: 1000; }
.modal { background: var(--bg-card); border: 1px solid rgba(201,151,58,0.2); border-radius: 16px; padding: 24px; width: 90%; max-width: 420px; color: var(--text-primary); }
.modal h2 { margin: 0 0 16px; font-size: 18px; }
.modal label { display: grid; gap: 6px; margin-bottom: 12px; font-size: 12px; color: var(--text-secondary); }
.modal input, .modal select, .modal textarea { width: 100%; padding: 10px; border-radius: 10px; border: 1px solid rgba(201,151,58,0.2); background: rgba(7,13,26,0.8); color: var(--text-primary); font-size: 14px; }
.modal-actions { display: flex; gap: 10px; justify-content: flex-end; margin-top: 16px; }
.btn-cancel { padding: 8px 16px; border-radius: 10px; background: transparent; border: 1px solid rgba(201,151,58,0.2); color: var(--text-secondary); cursor: pointer; }
.btn-confirm { padding: 8px 16px; border-radius: 10px; background: rgba(26,171,110,0.2); border: 1px solid rgba(26,171,110,0.3); color: #3dd49e; cursor: pointer; font-weight: 600; }
</style>
