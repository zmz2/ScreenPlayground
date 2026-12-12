<template>
  <div class="reader-page" :class="{ 'night-mode': store.readerState.nightMode }">
    <header class="reader-header">
      <button class="back-btn" data-testid="btn-back" @click="closeReader">Back</button>
      <div class="reader-title">
        <h3>{{ currentBook?.title || 'Reading' }}</h3>
        <span class="chapter-name">{{ currentChapter?.title || '' }}</span>
      </div>
      <div class="reader-actions">
        <button class="icon-btn" data-testid="btn-toc" @click="store.toggleTOC">TOC</button>
        <button class="icon-btn" data-testid="btn-notes" @click="store.openNoteDialog(store.readerState.bookId, currentChapterIndex, currentChapter?.title || '')">Notes</button>
        <button class="icon-btn" data-testid="btn-bookmark" @click="bookmarkPage">Bookmark</button>
        <button class="icon-btn" data-testid="btn-night-mode" @click="store.toggleNightMode">
          {{ store.readerState.nightMode ? 'Day ' : 'Night' }}
        </button>
      </div>
    </header>

    <!-- Font Size Control -->
    <div class="font-control">
      <span class="font-label">Font:</span>
      <button class="font-btn" data-testid="btn-font-small" :class="{ active: store.readerState.fontSize === 'small' }" @click="store.setFontSize('small')">S</button>
      <button class="font-btn" data-testid="btn-font-medium" :class="{ active: store.readerState.fontSize === 'medium' }" @click="store.setFontSize('medium')">M</button>
      <button class="font-btn" data-testid="btn-font-large" :class="{ active: store.readerState.fontSize === 'large' }" @click="store.setFontSize('large')">L</button>
      <button
        v-if="!store.isBookInBookshelf(store.readerState.bookId)"
        class="add-shelf-btn"
        data-testid="btn-add-bookshelf"
        @click="addToBookshelf"
      >
        Add to Library
      </button>
      <span v-else class="in-shelf-hint">In Library</span>
      <button class="add-shelf-btn" data-testid="btn-read" style="margin-left: 8px;" @click="noopRead">Read</button>
      <button class="add-shelf-btn" data-testid="btn-adjust-settings" style="margin-left: 8px;" @click="store.adjustReadingSettings()">Settings</button>
      <button class="add-shelf-btn" data-testid="btn-update-progress" style="margin-left: 8px;" @click="store.updateReadingProgress()">Update Progress</button>
      <button class="add-shelf-btn" data-testid="btn-chapter-5" style="margin-left: 8px;" @click="store.navigateToChapter5()">Chapter 5</button>
      <button class="add-shelf-btn" data-testid="btn-chapters-1-3" style="margin-left: 8px;" @click="store.navigateChapters1To3()">Ch 1-3</button>
      <button class="add-shelf-btn" data-testid="btn-bookmark-ch3" style="margin-left: 8px;" @click="store.bookmarkChapter3()">Bookmark Ch3</button>
      <button class="add-shelf-btn" data-testid="btn-write-review" style="margin-left: 8px;" @click="store.writeReview()">Write Review</button>
    </div>

    <!-- Chapter Content -->
    <div
      ref="contentRef"
      class="reader-content"
      :class="`font-${store.readerState.fontSize}`"
      @scroll="onScroll"
    >
      <h2 class="chapter-title">{{ currentChapter?.title || '' }}</h2>
      <div class="chapter-body">
        <p v-for="(p, idx) in chapterParagraphs" :key="idx" @click="selectText(p, idx)">{{ p }}</p>
      </div>
      <!-- Notes Section -->
      <div v-if="chapterNotes.length > 0" class="notes-section">
        <h3 class="notes-title">Chapter Notes ({{ chapterNotes.length }})</h3>
        <div v-for="note in chapterNotes" :key="note.id" class="note-card">
          <div v-if="note.highlight" class="note-highlight">「{{ note.highlight }}」</div>
          <div class="note-content">{{ note.content }}</div>
          <div class="note-meta">
            <span class="note-time">{{ formatNoteTime(note.createdAt) }}</span>
            <button class="note-delete-btn" @click="deleteNote(note.id)">Delete</button>
          </div>
        </div>
      </div>
    </div>

    <!-- Navigation Bar -->
    <div class="reader-nav">
      <button class="nav-btn" data-testid="btn-prev-chapter" :disabled="!canPrev" @click="goPrevChapter">Prev</button>
      <span class="chapter-indicator">{{ currentChapterIndex + 1 }} / {{ totalChapters }}</span>
      <button class="nav-btn" data-testid="btn-next-chapter" :disabled="!canNext" @click="goNextChapter">Next</button>
    </div>

    <!-- TOC Drawer -->
    <div v-if="store.readerState.showTOC" class="toc-overlay" @click.self="store.toggleTOC">
      <div class="toc-drawer">
        <div class="toc-header">
          <h3>TOC</h3>
          <button class="close-toc" @click="store.toggleTOC">Close</button>
        </div>
        <div class="toc-list">
          <button
            v-for="(ch, idx) in currentBook?.chapters"
            :key="ch.id || idx"
            class="toc-item"
            data-testid="toc-item"
            :class="{ active: idx === currentChapterIndex }"
            @click="goToChapter(idx)"
          >
            {{ ch.title }}
          </button>
        </div>
      </div>
    </div>

    <!-- Note Dialog -->
    <div v-if="store.showNoteDialog" class="dialog-overlay" @click.self="store.closeNoteDialog">
      <div class="dialog-box">
        <h3>Write Note</h3>
        <div class="form-group">
          <label class="form-label">Chapter</label>
          <input class="form-input" disabled :value="currentChapter?.title || ''">
        </div>
        <div v-if="selectedText" class="form-group">
          <label class="form-label">Selected Text</label>
          <div class="highlight-preview">「{{ selectedText }}」</div>
        </div>
        <div class="form-group">
          <label class="form-label">Content *</label>
          <textarea v-model="noteContent" class="form-textarea" data-testid="input-note-content" placeholder="Write your thoughts here..." rows="6" />
        </div>
        <div class="dialog-actions">
          <button class="btn-cancel" @click="store.closeNoteDialog">Cancel</button>
          <button class="btn-confirm" data-testid="btn-save-note" :disabled="!noteContent.trim()" @click="saveNote">Save Note</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
  import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
  import { useNovelPlatformStore } from '@/apps/novel-platform/stores/novel'

  const store = useNovelPlatformStore()
  const contentRef = ref(null)
  const noteContent = ref('')
  const selectedText = ref('')
  const selectedParagraphIdx = ref(-1)

  const currentBook = computed(() => {
    const bid = store.readerState.bookId
    if (bid && bid.startsWith('work-')) {
      const wid = Number.parseInt(bid.replace('work-', ''), 10)
      return store.workById(wid)
    }
    return store.bookById(bid)
  })

  const currentChapterIndex = computed(() => store.readerState.chapterIndex)

  const currentChapter = computed(() => {
    if (!currentBook.value) return null
    return currentBook.value.chapters[currentChapterIndex.value] || null
  })

  const chapterParagraphs = computed(() => {
    if (!currentChapter.value) return []
    const content = currentChapter.value.content || ''
    return content.split('\n\n').filter(p => p.trim())
  })

  const totalChapters = computed(() => currentBook.value?.chapters?.length || 0)
  const canPrev = computed(() => currentChapterIndex.value > 0)
  const canNext = computed(() => currentChapterIndex.value < totalChapters.value - 1)

  const chapterNotes = computed(() => {
    return store.getBookNotes(store.readerState.bookId).filter(
      n => n.chapterIndex === currentChapterIndex.value,
    )
  })

  function onScroll () {
    if (contentRef.value) {
      store.setScrollPos(contentRef.value.scrollTop)
    }
  }

  function selectText (text, idx) {
    selectedText.value = text.slice(0, 50) + (text.length > 50 ? '...' : '')
    selectedParagraphIdx.value = idx
    store.openNoteDialog(store.readerState.bookId, currentChapterIndex.value, currentChapter.value?.title || '')
  }

  function saveNote () {
    if (!noteContent.value.trim() || !currentBook.value) return
    store.addNote({
      bookId: store.readerState.bookId,
      bookTitle: currentBook.value.title,
      chapterIndex: currentChapterIndex.value,
      chapterTitle: currentChapter.value?.title || '',
      content: noteContent.value,
      highlight: selectedText.value,
    })
    noteContent.value = ''
    selectedText.value = ''
    store.closeNoteDialog()
  }

  function bookmarkPage () {
    store.bookmarkPage()
  }

  function noopRead () {
    store.enterReaderView()
  }

  function deleteNote (noteId) {
    if (confirm('Delete this note?')) {
      store.deleteNote(noteId)
    }
  }

  function goPrevChapter () {
    if (store.prevChapter() && contentRef.value) {
      contentRef.value.scrollTop = 0
    }
  }

  function goNextChapter () {
    if (store.nextChapter() && contentRef.value) {
      contentRef.value.scrollTop = 0
    }
  }

  function goToChapter (index) {
    store.setChapter(index)
    store.toggleTOC()
    if (contentRef.value) {
      contentRef.value.scrollTop = 0
    }
  }

  function addToBookshelf () {
    if (currentBook.value) {
      store.addToBookshelf(currentBook.value)
    }
  }

  function closeReader () {
    store.closeReader()
    store.setactiveTab('bookstore')
  }

  function formatNoteTime (ts) {
    if (!ts) return ''
    const d = new Date(ts)
    const now = new Date()
    const diff = now - d
    if (diff < 60_000) return 'Just now'
    if (diff < 3_600_000) return Math.floor(diff / 60_000) + 'm ago'
    if (diff < 86_400_000) return Math.floor(diff / 3_600_000) + 'h ago'
    return d.toLocaleDateString('en-US')
  }

  onMounted(() => {
    if (contentRef.value && store.readerState.scrollPos > 0) {
      contentRef.value.scrollTop = store.readerState.scrollPos
    }
  })

  onBeforeUnmount(() => {
    store.closeReader()
  })
</script>

<style scoped>
.reader-page {
  position: fixed;
  inset: 0;
  background: #fffef9;
  display: flex;
  flex-direction: column;
  z-index: 300;
  transition: background 0.3s;
}

.reader-page.night-mode {
  background: #1a1a2e;
  color: #c8c8d0;
}

.reader-header {
  display: flex;
  align-items: center;
  padding: 12px 16px;
  background: linear-gradient(135deg, #667eea, #764ba2);
  color: white;
  flex-shrink: 0;
  gap: 12px;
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

.reader-title {
  flex: 1;
  overflow: hidden;
}

.reader-title h3 {
  margin: 0;
  font-size: 1rem;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.chapter-name {
  font-size: 0.75rem;
  opacity: 0.8;
}

.reader-actions {
  display: flex;
  gap: 8px;
}

.icon-btn {
  padding: 6px 10px;
  background: rgba(255, 255, 255, 0.2);
  color: white;
  border: none;
  border-radius: 8px;
  font-size: 0.8rem;
  cursor: pointer;
}

.font-control {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 16px;
  background: #f5f5f7;
  flex-shrink: 0;
}

.reader-page.night-mode .font-control {
  background: #16213e;
}

.font-label {
  font-size: 0.85rem;
  color: #666;
}

.font-btn {
  padding: 4px 12px;
  border: 1px solid #ddd;
  border-radius: 6px;
  background: white;
  cursor: pointer;
  font-size: 0.8rem;
}

.reader-page.night-mode .font-btn {
  background: #2a2a4a;
  border-color: #444;
  color: #ccc;
}

.font-btn.active {
  background: #667eea;
  color: white;
  border-color: #667eea;
}

.add-shelf-btn {
  margin-left: auto;
  padding: 6px 14px;
  background: #e8f5e9;
  color: #2e7d32;
  border: 1px solid #a5d6a7;
  border-radius: 8px;
  font-size: 0.8rem;
  cursor: pointer;
}

.in-shelf-hint {
  margin-left: auto;
  font-size: 0.8rem;
  color: #4caf50;
}

.reader-content {
  flex: 1;
  overflow-y: auto;
  padding: 20px 16px;
  line-height: 1.8;
}

.font-small {
  font-size: 0.9rem;
}

.font-medium {
  font-size: 1.05rem;
}

.font-large {
  font-size: 1.2rem;
}

.chapter-title {
  text-align: center;
  font-size: 1.2em;
  margin-bottom: 24px;
  font-weight: 600;
}

.chapter-body p {
  margin-bottom: 16px;
  text-indent: 2em;
  cursor: pointer;
  transition: background 0.2s;
}

.chapter-body p:hover {
  background: rgba(102, 126, 234, 0.08);
  border-radius: 4px;
}

.notes-section {
  margin-top: 30px;
  padding-top: 20px;
  border-top: 2px dashed #ddd;
}

.notes-title {
  font-size: 1rem;
  margin-bottom: 14px;
  color: #667eea;
}

.note-card {
  background: #fff;
  border-left: 3px solid #667eea;
  border-radius: 8px;
  padding: 12px;
  margin-bottom: 12px;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.06);
}

.note-highlight {
  font-size: 0.9rem;
  color: #667eea;
  background: #f0f0ff;
  padding: 6px 10px;
  border-radius: 6px;
  margin-bottom: 8px;
}

.note-content {
  font-size: 0.95rem;
  color: #333;
  line-height: 1.6;
  margin-bottom: 8px;
}

.note-meta {
  display: flex;
  justify-content: space-between;
  font-size: 0.75rem;
  color: #999;
}

.note-delete-btn {
  padding: 2px 8px;
  background: #fff0f0;
  color: #d32f2f;
  border: 1px solid #ffcdd2;
  border-radius: 4px;
  cursor: pointer;
  font-size: 0.7rem;
}

.reader-nav {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 16px;
  background: #f5f5f7;
  border-top: 1px solid #e8e8e8;
  flex-shrink: 0;
}

.reader-page.night-mode .reader-nav {
  background: #16213e;
  border-top-color: #2a2a4a;
}

.nav-btn {
  padding: 10px 20px;
  background: linear-gradient(135deg, #667eea, #764ba2);
  color: white;
  border: none;
  border-radius: 10px;
  cursor: pointer;
  font-size: 0.9rem;
}

.nav-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.chapter-indicator {
  font-size: 0.85rem;
  color: #888;
}

.toc-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.5);
  z-index: 400;
}

.toc-drawer {
  position: absolute;
  right: 0;
  top: 0;
  bottom: 0;
  width: 70%;
  max-width: 320px;
  background: white;
  display: flex;
  flex-direction: column;
}

.reader-page.night-mode .toc-drawer {
  background: #16213e;
  color: #c8c8d0;
}

.toc-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px;
  border-bottom: 1px solid #eee;
}

.reader-page.night-mode .toc-header {
  border-bottom-color: #2a2a4a;
}

.toc-header h3 {
  margin: 0;
}

.close-toc {
  padding: 6px 12px;
  background: #f5f5f5;
  border: none;
  border-radius: 8px;
  cursor: pointer;
}

.toc-list {
  flex: 1;
  overflow-y: auto;
  padding: 12px;
}

.toc-item {
  display: block;
  width: 100%;
  padding: 12px 14px;
  border: none;
  background: transparent;
  text-align: left;
  font-size: 0.9rem;
  cursor: pointer;
  border-radius: 8px;
  margin-bottom: 4px;
}

.toc-item:hover {
  background: #f0f0ff;
}

.toc-item.active {
  background: #667eea;
  color: white;
}

.reader-page.night-mode .toc-item.active {
  background: #667eea;
  color: white;
}

.dialog-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 500;
}

.dialog-box {
  background: white;
  border-radius: 20px;
  padding: 24px;
  width: 90%;
  max-width: 450px;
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

.form-input {
  width: 100%;
  padding: 10px 12px;
  border: 1px solid #ddd;
  border-radius: 10px;
  font-size: 0.95rem;
  box-sizing: border-box;
}

.form-input:disabled {
  background: #f5f5f5;
  color: #999;
}

.form-textarea {
  width: 100%;
  padding: 10px 12px;
  border: 1px solid #ddd;
  border-radius: 10px;
  font-size: 0.95rem;
  box-sizing: border-box;
  resize: vertical;
  min-height: 80px;
  line-height: 1.6;
}

.highlight-preview {
  background: #f0f0ff;
  padding: 10px 12px;
  border-radius: 8px;
  font-size: 0.9rem;
  color: #667eea;
  border-left: 3px solid #667eea;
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
