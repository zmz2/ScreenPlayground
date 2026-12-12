<template>
  <section class="tags-page">
    <header class="page-header">
      <button class="back-btn" type="button" @click="router.back()">
        <svg
          fill="none"
          height="20"
          stroke="currentColor"
          stroke-width="2"
          viewBox="0 0 24 24"
          width="20"
        ><path d="M19 12H5M12 19l-7-7 7-7" /></svg>
      </button>
      <h1>Tag Management</h1>
      <button class="add-btn" type="button" @click="showAdd = true">
        <svg
          fill="none"
          height="18"
          stroke="currentColor"
          stroke-width="2"
          viewBox="0 0 24 24"
          width="18"
        ><path d="M12 5v14M5 12h14" /></svg>
      </button>
    </header>

    <div v-if="showAdd" class="add-tag-form">
      <input v-model="newTag" class="tag-input" placeholder="Enter tag name..." @keydown.enter="addTag">
      <button class="add-confirm-btn" type="button" @click="addTag">Add</button>
    </div>

    <section class="tags-grid">
      <div v-for="tag in tags" :key="tag.id" class="tag-card">
        <div class="tag-header">
          <span class="tag-color-dot" :style="{ background: tag.color }" />
          <strong>{{ tag.name }}</strong>
          <span class="tag-count">{{ tag.count }} items</span>
        </div>
        <ul class="tag-entries">
          <li v-for="entry in tag.entries" :key="entry.id" class="tag-entry-item">{{ entry.title }}</li>
        </ul>
        <button class="delete-tag-btn" type="button" @click="deleteTag(tag.id)">Delete Tag</button>
      </div>
    </section>
  </section>
</template>

<script setup>
  const router = useRouter()

  const showAdd = ref(false)
  const newTag = ref('')

  const tags = ref([
    { id: 1, name: 'Work', color: '#c9973a', count: 5, entries: [{ id: 1, title: 'Company SSO' }, { id: 2, title: 'Production Portal' }, { id: 3, title: 'Cloud Server' }] },
    { id: 2, name: 'Finance', color: '#1aab6e', count: 4, entries: [{ id: 4, title: 'Main Bank Card' }, { id: 5, title: 'Brokerage Account' }] },
    { id: 3, name: 'Entertainment', color: '#d45050', count: 3, entries: [{ id: 6, title: 'Netflix' }, { id: 7, title: 'Spotify' }] },
    { id: 4, name: 'Social', color: '#5dade2', count: 6, entries: [{ id: 8, title: 'Twitter' }, { id: 9, title: 'WeChat' }] },
  ])

  function addTag () {
    if (!newTag.value.trim()) return
    tags.value.push({
      id: Date.now(),
      name: newTag.value,
      color: '#c9973a',
      count: 0,
      entries: [],
    })
    newTag.value = ''
    showAdd.value = false
  }

  function deleteTag (id) {
    tags.value = tags.value.filter(t => t.id !== id)
  }
</script>

<style scoped>
.tags-page { min-height: calc(100vh - 24px); padding: 18px; padding-bottom: 80px; background: linear-gradient(180deg, #070d1a, #0c1526 48%, #e2e8ee 48%, #edf1f5 100%); color: #e4ecf7; }
.page-header { display: flex; align-items: center; gap: 12px; margin-bottom: 20px; }
.back-btn, .add-btn { background: none; border: none; cursor: pointer; color: #c9973a; }
.page-header h1 { margin: 0; font-size: 20px; flex: 1; }
.add-btn { width: 36px; height: 36px; border-radius: 10px; background: rgba(201,151,58,0.15); display: flex; align-items: center; justify-content: center; }

.add-tag-form { display: flex; gap: 8px; margin-bottom: 16px; }
.tag-input { flex: 1; border: 1.5px solid rgba(201,151,58,0.2); border-radius: 10px; padding: 12px; background: rgba(7,13,26,0.8); color: #e4ecf7; font-size: 14px; }
.add-confirm-btn { background: #c9973a; color: #fff; border: none; border-radius: 10px; padding: 12px 20px; cursor: pointer; font-weight: 600; }

.tags-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; }
.tag-card { background: rgba(10,18,32,0.9); border: 1px solid rgba(201,151,58,0.12); border-radius: 14px; padding: 14px; }
.tag-header { display: flex; align-items: center; gap: 8px; margin-bottom: 10px; }
.tag-color-dot { width: 12px; height: 12px; border-radius: 50%; }
.tag-header strong { font-size: 14px; }
.tag-count { margin-left: auto; font-size: 12px; color: #7a90a8; }
.tag-entries { list-style: none; padding: 0; margin: 0 0 10px; }
.tag-entry-item { font-size: 12px; color: #7a90a8; padding: 4px 0; border-bottom: 1px solid rgba(201,151,58,0.06); }
.delete-tag-btn { background: rgba(212,80,80,0.1); border: 1px solid rgba(212,80,80,0.2); color: #ffb3b3; border-radius: 8px; padding: 6px 12px; cursor: pointer; font-size: 11px; width: 100%; }
</style>
