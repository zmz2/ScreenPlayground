<template>
  <section class="fengjian-page">
    <header class="page-header"><h1>Draft Management</h1><p>Save and edit unsent emails</p></header>
    <div class="drafts-list">
      <article v-for="d in drafts" :key="d.id" class="draft-card" @click="editDraft(d)">
        <div class="draft-header">
          <strong>{{ d.subject || 'No Subject' }}</strong>
          <span class="draft-date">{{ d.date }}</span>
        </div>
        <p class="draft-preview">{{ d.body }}</p>
        <div class="draft-actions">
          <button class="draft-edit-btn">Edit</button>
          <button class="draft-send-btn">Send</button>
          <button class="draft-delete-btn" @click.stop="deleteDraft(d.id)">Delete</button>
        </div>
      </article>
    </div>
  </section>
</template>

<script setup>
  const drafts = ref([
    { id: 1, subject: 'Project Progress Report', body: 'Project is progressing well, 80% complete...', date: '2026-04-25' },
    { id: 2, subject: 'Meeting Minutes', body: 'Attachment contains today\'s meeting minutes, please...', date: '2026-04-24' },
    { id: 3, subject: '', body: 'Hello, I would like to inquire about...', date: '2026-04-22' },
    { id: 4, subject: 'Leave Request', body: 'Due to personal reasons, applying for leave from April 28...', date: '2026-04-20' },
  ])
  function editDraft (d) {
    alert(`Edit Draft: ${d.subject || 'No Subject'}`)
  }
  function deleteDraft (id) {
    drafts.value = drafts.value.filter(d => d.id !== id)
  }
</script>

<style scoped>
.fengjian-page { --bg: #f5f5f0; --card: #fff; --accent: #8b4513; --text: #2c2c2c; --text2: #666; min-height: calc(100vh - 24px); padding: 16px 16px 100px; color: var(--text); background: var(--bg); }
.page-header { margin-bottom: 18px; }
.page-header h1 { margin: 0 0 4px; font-size: 20px; font-weight: 700; }
.page-header p { margin: 0; font-size: 13px; color: var(--text2); }
.drafts-list { display: grid; gap: 10px; }
.draft-card { padding: 14px; border-radius: 8px; background: var(--card); border: 1px solid rgba(139,69,19,0.1); cursor: pointer; }
.draft-header { display: flex; justify-content: space-between; margin-bottom: 6px; }
.draft-header strong { font-size: 15px; }
.draft-date { font-size: 12px; color: var(--text2); }
.draft-preview { margin: 0 0 10px; font-size: 13px; color: var(--text2); display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.draft-actions { display: flex; gap: 8px; }
.draft-edit-btn { padding: 6px 12px; border-radius: 6px; background: rgba(139,69,19,0.1); border: 1px solid rgba(139,69,19,0.2); color: var(--accent); font-size: 12px; cursor: pointer; }
.draft-send-btn { padding: 6px 12px; border-radius: 6px; background: var(--accent); border: none; color: #fff; font-size: 12px; cursor: pointer; }
.draft-delete-btn { padding: 6px 12px; border-radius: 6px; background: transparent; border: 1px solid #ccc; color: var(--text2); font-size: 12px; cursor: pointer; }
</style>
