<template>
  <div class="bookshelf-page">
    <div class="shelf-tabs">
      <button
        class="shelf-tab"
        data-testid="tab-shelf-books"
        :class="{ active: currentTab === 'bookshelf' }"
        @click="currentTab = 'bookshelf'"
      >
        My Library
        <span class="tab-count">{{ store.bookshelf.length }}</span>
      </button>
      <button
        class="shelf-tab"
        data-testid="nav-history"
        :class="{ active: currentTab === 'history' }"
        @click="onHistoryTab"
      >
        History
        <span class="tab-count">{{ store.history.length }}</span>
      </button>
      <button
        class="shelf-tab"
        data-testid="tab-shelf-notes"
        :class="{ active: currentTab === 'notes' }"
        @click="currentTab = 'notes'"
      >
        My Notes
        <span class="tab-count">{{ store.notes.length }}</span>
      </button>
    </div>

    <!-- Bookshelf Tab -->
    <div v-if="currentTab === 'bookshelf'" class="shelf-content">
      <div class="shelf-actions">
        <button class="action-btn-small" data-testid="btn-list-statuses" @click="store.listAllBooksWithStatuses()">List Statuses</button>
        <button class="action-btn-small" data-testid="btn-create-collection" @click="createQuickCollection">Create Collection</button>
        <button class="action-btn-small" data-testid="btn-assign-collections" @click="assignBooksToCollections">Assign to Collection</button>
        <button class="action-btn-small" data-testid="btn-rate-missing" @click="rateMissingBooks">Rate Missing</button>
        <button class="action-btn-small" data-testid="btn-sort-title" @click="store.sortWantToReadByTitle()">Sort by Title</button>
        <button class="action-btn-small" data-testid="btn-sort-progress" @click="store.sortCurrentlyReadingByProgress()">Sort by Progress</button>
        <button class="action-btn-small" data-testid="btn-sort-rating" @click="store.sortCompletedByRating()">Sort by Rating</button>
        <button class="action-btn-small" data-testid="btn-verify-org" @click="store.verifyOrganization()">Verify</button>
      </div>
      <div v-if="store.bookshelfValid.length === 0" class="empty-state">
        <span class="empty-icon">📚</span>
        <p>Your library is empty</p>
        <p class="empty-hint">Go to Browse and add some books to your library</p>
      </div>
      <div v-else class="book-list">
        <div
          v-for="item in store.bookshelfValid"
          :key="item.id"
          class="book-item"
          data-testid="bookshelf-item"
          :class="{ 'book-item--expired': !item.exists }"
          @click="handleBookClick(item)"
        >
          <div class="book-cover" :style="{ background: item.cover || '#eee' }">
            <span class="cover-emoji">{{ item.coverEmoji || '📖' }}</span>
          </div>
          <div class="book-info">
            <h4 class="book-title">{{ item.title }}</h4>
            <p class="book-author">{{ item.author }}</p>
            <p class="book-genre">{{ item.genre }}</p>
            <div class="book-rating-row">
              <span class="rating-label">Rate:</span>
              <span
                v-for="s in 5"
                :key="s"
                class="rate-star"
                :class="{ active: (item.userRating || 0) >= s }"
                :data-testid="`rate-${item.id}-${s}`"
                @click.stop="rateBook(item.id, s)"
              >★</span>
            </div>
            <button v-if="!item.exists" class="remove-btn" data-testid="btn-remove-bookshelf" @click.stop="store.removeFromBookshelf(item.id)">
              Delisted, tap to remove
            </button>
            <button v-else class="remove-btn" data-testid="btn-remove-bookshelf" @click.stop="store.removeFromBookshelf(item.id)">Remove</button>
          </div>
        </div>
      </div>
    </div>

    <!-- History Tab -->
    <div v-if="currentTab === 'history'" class="shelf-content">
      <div v-if="store.history.length === 0" class="empty-state">
        <span class="empty-icon">📖</span>
        <p>No reading history yet</p>
        <p class="empty-hint">Books you read will appear here</p>
      </div>
      <div v-else>
        <div class="history-header">
          <span>Recently Read</span>
          <button class="clear-btn" @click="clearAllHistory">Clear History</button>
        </div>
        <div class="history-list">
          <div
            v-for="item in store.history"
            :key="item.bookId"
            class="history-item"
            data-testid="history-item"
            @click="handleHistoryClick(item)"
          >
            <div class="book-cover" :style="{ background: item.cover || '#eee' }">
              <span class="cover-emoji">{{ item.coverEmoji || '📖' }}</span>
            </div>
            <div class="history-info">
              <h4 class="book-title">{{ item.title }}</h4>
              <p class="book-author">{{ item.author }}</p>
              <p class="history-progress">
                Read to:{{ item.chapterTitle }}
              </p>
              <p class="history-time">{{ formatTime(item.readAt) }}</p>
            </div>
            <button class="remove-btn small" @click.stop="store.removeHistory(item.bookId)">Remove</button>
          </div>
        </div>
      </div>
    </div>

    <!-- Notes Tab -->
    <div v-if="currentTab === 'notes'" class="shelf-content">
      <div v-if="store.notes.length === 0" class="empty-state">
        <span class="empty-icon">📝</span>
        <p>No notes yet</p>
        <p class="empty-hint">Tap a paragraph while reading to add notes</p>
      </div>
      <div v-else class="notes-list">
        <div class="notes-header">
          <span>All Notes ({{ store.notes.length }})</span>
        </div>
        <div v-for="note in store.notes" :key="note.id" class="note-card">
          <div class="note-book-info">
            <span class="note-book-title">{{ note.bookTitle }}</span>
            <span class="note-chapter">{{ note.chapterTitle }}</span>
          </div>
          <div v-if="note.highlight" class="note-highlight">「{{ note.highlight }}」</div>
          <div class="note-content">{{ note.content }}</div>
          <div class="note-meta">
            <span class="note-time">{{ formatNoteTime(note.createdAt) }}</span>
            <button class="note-delete-btn" @click="deleteNote(note.id)">Delete</button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
  import { ref } from 'vue'
  import { useNovelPlatformStore } from '@/apps/novel-platform/stores/novel'

  const store = useNovelPlatformStore()
  const currentTab = ref('bookshelf')

  function onHistoryTab () {
    store.navigateToReadingHistory()
    currentTab.value = 'history'
  }

  function handleBookClick (item) {
    if (item.exists) {
      store.openReader(item.id, 0, 0)
      store.setactiveTab('reader')
    }
  }

  function handleHistoryClick (item) {
    const book = store.bookById(item.bookId)
    if (book) {
      store.openReader(item.bookId, item.chapterIndex, item.scrollPos)
      store.setactiveTab('reader')
    }
  }

  function rateBook (bookId, rating) {
    store.rateBook(bookId, rating)
  }

  function createQuickCollection () {
    store.createCollection('My Reading List')
  }

  function assignBooksToCollections () {
    if (store.collections.length > 0 && store.bookshelf.length > 0) {
      const colId = store.collections[store.collections.length - 1].id
      store.bookshelf.slice(0, 3).forEach(b => {
        store.addBookToCollection(colId, b.id)
      })
    }
  }

  function rateMissingBooks () {
    store.bookshelf.slice(0, 3).forEach((b, i) => {
      store.rateBook(b.id, (i % 5) + 1)
    })
  }

  function clearAllHistory () {
    if (confirm('Clear all reading history?')) {
      store.clearHistory()
    }
  }

  function formatTime (ts) {
    if (!ts) return ''
    const d = new Date(ts)
    const now = new Date()
    const diff = now - d
    if (diff < 60_000) return 'Just now'
    if (diff < 3_600_000) return Math.floor(diff / 60_000) + 'm ago'
    if (diff < 86_400_000) return Math.floor(diff / 3_600_000) + 'h ago'
    return d.toLocaleDateString('en-US')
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

  function deleteNote (noteId) {
    if (confirm('Delete this note?')) {
      store.deleteNote(noteId)
    }
  }
</script>

<style scoped>
.bookshelf-page {
  min-height: 100%;
  background: #f5f5f7;
}

.shelf-tabs {
  display: flex;
  background: white;
  border-bottom: 1px solid #eee;
  position: sticky;
  top: 0;
  z-index: 10;
}

.shelf-tab {
  flex: 1;
  padding: 14px;
  border: none;
  background: transparent;
  font-size: 0.95rem;
  font-weight: 500;
  color: #666;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
}

.shelf-tab.active {
  color: #667eea;
  border-bottom: 2px solid #667eea;
}

.tab-count {
  font-size: 0.75rem;
  padding: 2px 6px;
  border-radius: 10px;
  background: #f0f0f0;
}

.shelf-tab.active .tab-count {
  background: #f0f0ff;
  color: #667eea;
}

.shelf-content {
  padding: 16px;
}

.shelf-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 14px;
}

.action-btn-small {
  padding: 6px 10px;
  background: #f0f0ff;
  color: #667eea;
  border: 1px solid #d8d8f0;
  border-radius: 8px;
  font-size: 0.78rem;
  cursor: pointer;
}

.action-btn-small:hover {
  background: #e4e4ff;
}

.book-rating-row {
  display: flex;
  align-items: center;
  gap: 4px;
  margin: 6px 0;
}

.rating-label {
  font-size: 0.75rem;
  color: #999;
  margin-right: 4px;
}

.rate-star {
  font-size: 1.1rem;
  color: #ddd;
  cursor: pointer;
  transition: color 0.15s;
}

.rate-star.active {
  color: #ffc107;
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

.book-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.book-item {
  display: flex;
  gap: 14px;
  background: white;
  border-radius: 14px;
  padding: 14px;
  cursor: pointer;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.04);
  transition: transform 0.2s;
}

.book-item:hover {
  transform: translateY(-1px);
}

.book-item--expired {
  opacity: 0.6;
}

.book-cover {
  width: 60px;
  height: 80px;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.cover-emoji {
  font-size: 2rem;
}

.book-info {
  flex: 1;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}

.book-title {
  margin: 0;
  font-size: 1rem;
  font-weight: 600;
  color: #333;
}

.book-author {
  margin: 4px 0 2px;
  font-size: 0.85rem;
  color: #888;
}

.book-genre {
  margin: 0;
  font-size: 0.8rem;
  color: #667eea;
}

.remove-btn {
  margin-top: 8px;
  padding: 4px 10px;
  background: #fff0f0;
  color: #d32f2f;
  border: 1px solid #ffcdd2;
  border-radius: 6px;
  font-size: 0.8rem;
  cursor: pointer;
  align-self: flex-start;
}

.remove-btn.small {
  padding: 4px 8px;
  font-size: 0.75rem;
  align-self: flex-start;
  margin-left: auto;
}

.history-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
  font-weight: 500;
  color: #333;
}

.clear-btn {
  padding: 6px 12px;
  background: transparent;
  color: #999;
  border: 1px solid #ddd;
  border-radius: 8px;
  font-size: 0.8rem;
  cursor: pointer;
}

.clear-btn:hover {
  background: #f5f5f5;
}

.history-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.history-item {
  display: flex;
  gap: 14px;
  background: white;
  border-radius: 14px;
  padding: 14px;
  cursor: pointer;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.04);
  align-items: center;
}

.history-info {
  flex: 1;
}

.history-progress {
  margin: 4px 0 2px;
  font-size: 0.8rem;
  color: #667eea;
}

.history-time {
  margin: 0;
  font-size: 0.75rem;
  color: #bbb;
}

.notes-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
  font-weight: 500;
  color: #333;
}

.notes-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.note-card {
  background: white;
  border-left: 3px solid #667eea;
  border-radius: 8px;
  padding: 14px;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.06);
}

.note-book-info {
  display: flex;
  justify-content: space-between;
  margin-bottom: 8px;
}

.note-book-title {
  font-size: 0.9rem;
  font-weight: 600;
  color: #333;
}

.note-chapter {
  font-size: 0.75rem;
  color: #999;
}

.note-highlight {
  font-size: 0.85rem;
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

.note-time {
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
</style>
