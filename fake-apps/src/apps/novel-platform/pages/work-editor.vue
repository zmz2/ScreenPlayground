<template>
  <div class="work-editor-page">
    <header class="editor-header">
      <button class="back-btn" data-testid="btn-editor-back" @click="closeEditor">Back</button>
      <h2 class="editor-title">{{ work?.title || 'Edit Work' }}</h2>
      <div class="editor-header-actions">
        <button
          class="status-toggle"
          data-testid="btn-toggle-work-status"
          :class="work?.status"
          @click="toggleWorkStatus"
        >
          {{ work?.status === 'completed' ? 'Resume ' : 'Complete' }}
        </button>
      </div>
    </header>

    <div v-if="!work" class="loading">Loading...</div>
    <div v-else class="editor-body">
      <!-- Work Info Section -->
      <section class="info-section">
        <div class="info-row">
          <label class="info-label">Title</label>
          <input v-model="editTitle" class="info-input" data-testid="input-edit-title" placeholder="Title">
        </div>
        <div class="info-row">
          <label class="info-label">Genre</label>
          <select v-model="editGenre" class="info-input" data-testid="select-edit-genre">
            <option v-for="g in genres" :key="g" :value="g">{{ g }}</option>
          </select>
        </div>
        <div class="info-row">
          <label class="info-label">Synopsis</label>
          <textarea v-model="editIntro" class="info-input info-textarea" data-testid="input-edit-intro" placeholder="Work Synopsis" rows="3" />
        </div>
        <button class="save-info-btn" data-testid="btn-save-info" @click="saveWorkInfo">Save Info</button>
      </section>

      <!-- Chapter List Section -->
      <section class="chapter-section">
        <div class="section-head">
          <h3>Chapter List ({{ work.chapters.length }})</h3>
          <button class="add-chapter-btn" data-testid="btn-add-chapter" :disabled="work.status === 'completed'" @click="showAddChapter = true">
            + Add Chapter
          </button>
        </div>
        <div class="chapter-list">
          <div v-for="(ch, idx) in work.chapters" :key="ch.id" class="chapter-item" :class="{ editing: editingChapterId === ch.id }">
            <div class="chapter-head">
              <span class="chapter-num">{{ idx + 1 }}</span>
              <input v-if="editingChapterId === ch.id" v-model="editingTitle" class="chapter-title-input" data-testid="input-chapter-title" placeholder="Chapter Title">
              <span v-else class="chapter-name">{{ ch.title }}</span>
              <span class="chapter-words">{{ (ch.content?.length || 0) }}words</span>
            </div>
            <div class="chapter-actions">
              <button v-if="editingChapterId !== ch.id" class="ch-btn" data-testid="btn-edit-chapter" @click="startEditChapter(ch)">Edit</button>
              <button v-if="editingChapterId === ch.id" class="ch-btn save" data-testid="btn-save-chapter" @click="saveChapter(ch)">Save</button>
              <button v-if="editingChapterId === ch.id" class="ch-btn cancel" @click="cancelEdit">Cancel</button>
              <button v-if="work.chapters.length > 1" class="ch-btn delete" @click="deleteChapter(ch)">Delete</button>
            </div>
            <div v-if="editingChapterId === ch.id" class="chapter-editor-area">
              <textarea v-model="editingContent" class="chapter-textarea" data-testid="input-chapter-content" placeholder="Body content..." rows="12" />
              <div class="editor-footer">
                <span class="auto-save-hint">{{ autoSaveStatus }}</span>
                <span class="word-count">Now:{{ editingContent.length }} words</span>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>

    <!-- Add Chapter Dialog -->
    <div v-if="showAddChapter" class="dialog-overlay" @click.self="showAddChapter = false">
      <div class="dialog-box">
        <h3>Add New Chapter</h3>
        <div class="form-group">
          <label class="form-label">Chapter Title</label>
          <input v-model="newChapter.title" class="form-input" data-testid="input-new-chapter-title" placeholder="Chapter Title">
        </div>
        <div class="form-group">
          <label class="form-label">Body Content</label>
          <textarea v-model="newChapter.content" class="form-textarea" data-testid="input-new-chapter-content" placeholder="Enter body content..." rows="8" />
        </div>
        <div class="dialog-actions">
          <button class="btn-cancel" @click="showAddChapter = false">Cancel</button>
          <button class="btn-confirm" data-testid="btn-confirm-add-chapter" @click="addChapter">Add</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
  import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
  import { getAvailableGenres } from '@/apps/novel-platform/data/generator'
  import { useNovelPlatformStore } from '@/apps/novel-platform/stores/novel'

  const store = useNovelPlatformStore()
  const genres = getAvailableGenres()

  const work = computed(() => store.workById(store.editingWorkId))

  const editTitle = ref('')
  const editGenre = ref('')
  const editIntro = ref('')

  const editingChapterId = ref(null)
  const editingTitle = ref('')
  const editingContent = ref('')
  const originalTitle = ref('')
  const originalContent = ref('')

  const showAddChapter = ref(false)
  const newChapter = ref({ title: '', content: '' })
  const autoSaveStatus = ref('')

  function saveWorkInfo () {
    if (!work.value) return
    store.updateWork(work.value.id, {
      title: editTitle.value,
      genre: editGenre.value,
      intro: editIntro.value,
    })
  }

  function startEditChapter (ch) {
    editingChapterId.value = ch.id
    editingTitle.value = ch.title
    editingContent.value = ch.content || ''
    originalTitle.value = ch.title
    originalContent.value = ch.content || ''
    autoSaveStatus.value = 'Auto-saving'
  }

  function saveChapter (ch) {
    if (!work.value || !ch) return
    store.updateChapter(work.value.id, ch.id, {
      title: editingTitle.value,
      content: editingContent.value,
    })
    autoSaveStatus.value = 'Saved'
    editingChapterId.value = null
  }

  function cancelEdit () {
    editingChapterId.value = null
    autoSaveStatus.value = ''
  }

  function deleteChapter (ch) {
    if (!work.value) return
    store.deleteChapter(work.value.id, ch.id)
  }

  function addChapter () {
    if (!work.value) return
    store.addChapter(work.value.id, {
      title: newChapter.value.title || `Chapter ${work.value.chapters.length + 1}`,
      content: newChapter.value.content,
    })
    if (newChapter.value.content && newChapter.value.content.trim()) {
      store.writeContent()
    }
    showAddChapter.value = false
    newChapter.value = { title: '', content: '' }
  }

  function toggleWorkStatus () {
    if (!work.value) return
    store.toggleWorkStatus(work.value.id)
  }

  function closeEditor () {
    store.closeWorkEditor()
  }

  onMounted(() => {
    if (work.value) {
      editTitle.value = work.value.title
      editGenre.value = work.value.genre
      editIntro.value = work.value.intro
    }
  })

  onBeforeUnmount(() => {
  })
</script>

<style scoped>
.work-editor-page {
  position: fixed;
  inset: 0;
  background: #f5f5f7;
  display: flex;
  flex-direction: column;
  z-index: 300;
}

.editor-header {
  display: flex;
  align-items: center;
  padding: 12px 16px;
  background: linear-gradient(135deg, #667eea, #764ba2);
  color: white;
  gap: 12px;
  flex-shrink: 0;
}

.back-btn {
  padding: 6px 12px;
  background: rgba(255, 255, 255, 0.2);
  color: white;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  font-size: 0.85rem;
}

.editor-title {
  flex: 1;
  margin: 0;
  font-size: 1rem;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.status-toggle {
  padding: 6px 14px;
  border: 1px solid rgba(255, 255, 255, 0.3);
  border-radius: 8px;
  background: transparent;
  color: white;
  cursor: pointer;
  font-size: 0.8rem;
}

.editor-body {
  flex: 1;
  overflow-y: auto;
  padding: 16px;
}

.info-section {
  background: white;
  border-radius: 14px;
  padding: 16px;
  margin-bottom: 16px;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.04);
}

.info-row {
  display: flex;
  gap: 12px;
  margin-bottom: 12px;
  align-items: flex-start;
}

.info-label {
  width: 60px;
  font-size: 0.9rem;
  color: #666;
  padding-top: 8px;
}

.info-input {
  flex: 1;
  padding: 8px 12px;
  border: 1px solid #ddd;
  border-radius: 10px;
  font-size: 0.95rem;
}

.info-textarea {
  resize: vertical;
}

.save-info-btn {
  padding: 8px 20px;
  background: linear-gradient(135deg, #667eea, #764ba2);
  color: white;
  border: none;
  border-radius: 10px;
  cursor: pointer;
  font-weight: 500;
}

.chapter-section {
  background: white;
  border-radius: 14px;
  padding: 16px;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.04);
}

.section-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 14px;
}

.section-head h3 {
  margin: 0;
  font-size: 1rem;
}

.add-chapter-btn {
  padding: 8px 14px;
  background: #e8f5e9;
  color: #2e7d32;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  font-weight: 500;
}

.add-chapter-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.chapter-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.chapter-item {
  border: 1px solid #eee;
  border-radius: 12px;
  padding: 12px;
}

.chapter-item.editing {
  border-color: #667eea;
  background: #fafafe;
}

.chapter-head {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
}

.chapter-num {
  width: 24px;
  height: 24px;
  border-radius: 6px;
  background: #f0f0ff;
  color: #667eea;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 0.8rem;
  font-weight: 600;
}

.chapter-title-input {
  flex: 1;
  padding: 4px 8px;
  border: 1px solid #ddd;
  border-radius: 6px;
  font-weight: 600;
}

.chapter-name {
  font-weight: 600;
  flex: 1;
}

.chapter-words {
  font-size: 0.75rem;
  color: #999;
}

.chapter-actions {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
}

.ch-btn {
  padding: 4px 10px;
  border: none;
  border-radius: 6px;
  font-size: 0.8rem;
  cursor: pointer;
  background: #f0f0ff;
  color: #667eea;
}

.ch-btn.save {
  background: #2e7d32;
  color: white;
}

.ch-btn.cancel {
  background: #f5f5f5;
  color: #666;
}

.ch-btn.delete {
  background: #fff0f0;
  color: #d32f2f;
}

.ch-btn.small {
  padding: 4px 8px;
  background: #eee;
  color: #666;
}

.chapter-editor-area {
  margin-top: 10px;
}

.chapter-textarea {
  width: 100%;
  padding: 12px;
  border: 1px solid #ddd;
  border-radius: 10px;
  font-size: 0.95rem;
  resize: vertical;
  line-height: 1.7;
  box-sizing: border-box;
}

.editor-footer {
  display: flex;
  justify-content: space-between;
  margin-top: 8px;
  font-size: 0.8rem;
  color: #999;
}

.auto-save-hint {
  color: #4caf50;
}

.dialog-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 400;
}

.dialog-box {
  background: white;
  border-radius: 20px;
  padding: 24px;
  width: 90%;
  max-width: 500px;
  max-height: 80vh;
  overflow-y: auto;
}

.dialog-box h3 {
  margin: 0 0 16px;
  text-align: center;
}

.form-group {
  margin-bottom: 14px;
}

.form-label {
  display: block;
  font-size: 0.85rem;
  color: #666;
  margin-bottom: 6px;
}

.form-input,
.form-textarea {
  width: 100%;
  padding: 10px 12px;
  border: 1px solid #ddd;
  border-radius: 10px;
  font-size: 0.95rem;
  box-sizing: border-box;
}

.form-textarea {
  resize: vertical;
  line-height: 1.7;
}

.dialog-actions {
  display: flex;
  gap: 10px;
  justify-content: flex-end;
  margin-top: 16px;
}

.btn-cancel {
  padding: 10px 20px;
  background: #f5f5f5;
  border: none;
  border-radius: 10px;
  cursor: pointer;
}

.btn-confirm {
  padding: 10px 20px;
  background: linear-gradient(135deg, #667eea, #764ba2);
  color: white;
  border: none;
  border-radius: 10px;
  cursor: pointer;
  font-weight: 600;
}
</style>
