<template>
  <div class="creation-page">
    <div class="creation-header">
      <h2 class="page-title">My Works</h2>
      <button class="new-work-btn" data-testid="btn-create-work" @click="showNewDialog = true">
        + New Work
      </button>
    </div>

    <div v-if="store.works.length === 0" class="empty-state">
      <span class="empty-icon">✍️</span>
      <p>No works yet</p>
      <p class="empty-hint">Tap "New Work" to start your writing journey</p>
    </div>

    <div v-else class="work-grid">
      <div v-for="work in store.works" :key="work.id" class="work-card">
        <div class="work-cover" :style="{ background: work.cover || 'linear-gradient(135deg, #667eea, #764ba2)' }">
          <span class="cover-emoji">{{ work.coverEmoji || '📖' }}</span>
        </div>
        <div class="work-info">
          <h3 class="work-title">{{ work.title }}</h3>
          <p class="work-author">Author:{{ work.author }}</p>
          <p class="work-meta">
            <span class="status-badge" :class="work.status">{{ work.statusLabel }}</span>
            <span>{{ work.genre }}</span>
          </p>
          <p class="work-stats">
            {{ work.chapters.length }} ch ·{{ formatWords(work.totalWords) }}
          </p>
          <div class="work-actions">
            <button class="action-btn edit" data-testid="btn-edit-work" @click="openWorkEditor(work.id)">Edit</button>
            <button class="action-btn read" data-testid="btn-read-work" @click="readWork(work)">Read</button>
            <button class="action-btn status" data-testid="btn-toggle-status" @click="toggleWorkStatus(work.id)">{{ work.status === 'completed' ? 'Resume' : 'Complete' }}</button>
            <button class="action-btn delete" data-testid="btn-delete-work" @click="confirmDelete(work)">Delete</button>
          </div>
        </div>
      </div>
    </div>

    <!-- New Work Dialog -->
    <div v-if="showNewDialog" class="dialog-overlay" @click.self="showNewDialog = false">
      <div class="dialog-box">
        <h3 class="dialog-title">New Work</h3>
        <div class="form-group">
          <label class="form-label">Book Title *</label>
          <input v-model="newForm.title" class="form-input" data-testid="input-work-title" placeholder="Enter book title" @input="onTitleInput">
        </div>
        <div class="form-group">
          <label class="form-label">Genre</label>
          <select v-model="newForm.genre" class="form-select" data-testid="select-work-genre" @change="onGenreChange">
            <option v-for="g in genres" :key="g" :value="g">{{ g }}</option>
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">Synopsis</label>
          <textarea v-model="newForm.intro" class="form-textarea" data-testid="input-work-intro" placeholder="Optional, briefly introduce your work" rows="3" @input="onContentInput" />
        </div>
        <div class="form-group">
          <label class="form-label">Cover</label>
          <div class="cover-picker">
            <button
              v-for="(color, idx) in coverOptions"
              :key="idx"
              class="cover-option"
              :class="{ selected: newForm.cover === color }"
              :style="{ background: color }"
              @click="newForm.cover = color"
            >
              {{ coverEmojis[idx] }}
            </button>
          </div>
        </div>
        <div class="dialog-actions">
          <button class="btn-cancel" @click="showNewDialog = false">Cancel</button>
          <button class="btn-confirm" data-testid="btn-submit-work" :disabled="!newForm.title.trim()" @click="createNewWork">Create</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
  import { reactive, ref } from 'vue'
  import { getAvailableGenres } from '@/apps/novel-platform/data/generator'
  import { useNovelPlatformStore } from '@/apps/novel-platform/stores/novel'

  const store = useNovelPlatformStore()
  const genres = getAvailableGenres()

  const showNewDialog = ref(false)

  const coverOptions = [
    'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
    'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
    'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)',
    'linear-gradient(135deg, #fa709a 0%, #fee140 100%)',
    'linear-gradient(135deg, #fccb90 0%, #d57eeb 100%)',
  ]

  const coverEmojis = ['📖', '📚', '✨', '🌟', '🔮', '👑']

  const newForm = reactive({
    title: '',
    genre: 'Fantasy',
    intro: '',
    cover: coverOptions[0],
    coverEmoji: coverEmojis[0],
  })

  function createNewWork () {
    if (!newForm.title.trim()) return
    const emojiIdx = coverOptions.indexOf(newForm.cover)
    store.enterTitle()
    store.writeContent()
    store.assignGenreTags()
    store.createWork({
      title: newForm.title,
      genre: newForm.genre,
      intro: newForm.intro,
      cover: newForm.cover,
      coverEmoji: coverEmojis[Math.max(emojiIdx, 0)],
    })
    store.saveToCollection()
    showNewDialog.value = false
    newForm.title = ''
    newForm.intro = ''
    newForm.genre = 'Fantasy'
    newForm.cover = coverOptions[0]
  }

  function onTitleInput () {
    store.enterTitle()
  }

  function onContentInput () {
    store.writeContent()
  }

  function onGenreChange () {
    store.assignGenreTags()
  }

  function toggleWorkStatus (workId) {
    store.toggleWorkStatus(workId)
  }

  function openWorkEditor (workId) {
    store.openWorkEditor(workId)
    store.setactiveTab('editor')
  }

  function readWork (work) {
    if (work.chapters.length === 0) return
    store.openReader(`work-${work.id}`, 0, 0)
    store.setactiveTab(`reader`)
  }

  function confirmDelete (work) {
    if (confirm(`Delete work "${work.title}"? This action cannot be undone.`)) {
      store.deleteWork(work.id)
    }
  }

  function formatWords (count) {
    if (count >= 10_000) {
      return (count / 10_000).toFixed(1) + 'k words'
    }
    return count + ' words'
  }
</script>

<style scoped>
.creation-page {
  padding: 16px;
}

.creation-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}

.page-title {
  margin: 0;
  font-size: 1.2rem;
  font-weight: 600;
  color: #333;
}

.new-work-btn {
  padding: 10px 20px;
  background: linear-gradient(135deg, #667eea, #764ba2);
  color: white;
  border: none;
  border-radius: 12px;
  font-weight: 600;
  cursor: pointer;
}

.empty-state {
  text-align: center;
  padding: 60px 20px;
  color: #999;
}

.empty-icon {
  font-size: 4rem;
  display: block;
  margin-bottom: 16px;
}

.empty-state p {
  margin: 8px 0;
}

.empty-hint {
  font-size: 0.85rem;
}

.work-grid {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.work-card {
  display: flex;
  gap: 14px;
  background: white;
  border-radius: 14px;
  padding: 14px;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.04);
}

.work-cover {
  width: 70px;
  height: 90px;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.work-cover .cover-emoji {
  font-size: 2.2rem;
}

.work-info {
  flex: 1;
}

.work-title {
  margin: 0;
  font-size: 1rem;
  font-weight: 600;
  color: #333;
}

.work-author {
  margin: 4px 0 6px;
  font-size: 0.85rem;
  color: #888;
}

.work-meta {
  display: flex;
  gap: 8px;
  align-items: center;
  margin-bottom: 6px;
  font-size: 0.8rem;
  color: #666;
}

.status-badge {
  padding: 2px 8px;
  border-radius: 6px;
  font-size: 0.75rem;
}

.status-badge.serializing {
  background: #e8f5e9;
  color: #2e7d32;
}

.status-badge.completed {
  background: #e3f2fd;
  color: #1565c0;
}

.work-stats {
  margin: 0 0 10px;
  font-size: 0.8rem;
  color: #999;
}

.work-actions {
  display: flex;
  gap: 8px;
}

.action-btn {
  padding: 6px 14px;
  border-radius: 8px;
  font-size: 0.8rem;
  cursor: pointer;
  border: none;
}

.action-btn.edit {
  background: #f0f0ff;
  color: #667eea;
}

.action-btn.read {
  background: #e8f5e9;
  color: #2e7d32;
}

.action-btn.delete {
  background: #fff0f0;
  color: #d32f2f;
  margin-left: auto;
}

.dialog-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 200;
}

.dialog-box {
  background: white;
  border-radius: 20px;
  padding: 24px;
  width: 90%;
  max-width: 400px;
  max-height: 90vh;
  overflow-y: auto;
}

.dialog-title {
  margin: 0 0 16px;
  text-align: center;
  font-size: 1.1rem;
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
.form-select,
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
}

.cover-picker {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}

.cover-option {
  width: 50px;
  height: 50px;
  border-radius: 10px;
  border: 2px solid transparent;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  font-size: 1.5rem;
}

.cover-option.selected {
  border-color: #667eea;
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

.btn-confirm:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
</style>
