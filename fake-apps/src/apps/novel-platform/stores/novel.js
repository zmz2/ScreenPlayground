import { defineStore } from 'pinia'
import { generateBookLibrary } from '@/apps/novel-platform/data/generator'
import { eventBus } from '@/shared/controller'

const BOOKSHELF_KEY = 'novel-platform-bookshelf'
const HISTORY_KEY = 'novel-platform-history'
const WORKS_KEY = 'novel-platform-works'
const NOTES_KEY = 'novel-platform-notes'
const REVIEWS_KEY = 'novel-platform-reviews'

function clone (value) {
  return JSON.parse(JSON.stringify(value ?? null))
}

function loadFromStorage (key, fallback) {
  try {
    const raw = localStorage.getItem(key)
    if (raw) return JSON.parse(raw)
  } catch {}
  return fallback
}

function saveToStorage (key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {}
}

function createBaseState () {
  return {
    library: [],
    libraryReady: false,
    activeTab: 'bookstore',
    searchKeyword: '',
    selectedGenre: '',
    selectedStatus: '',
    sortBy: 'hot',
    selectedBookId: '',
    readerState: {
      bookId: '',
      chapterIndex: 0,
      scrollPos: 0,
      fontSize: 'medium',
      nightMode: false,
      showTOC: false,
    },
    bookshelf: [],
    history: [],
    works: [],
    notes: [],
    reviews: [],
    collections: [],
    nextWorkId: 1,
    nextCollectionId: 1,
    editingWorkId: null,
    editingChapterId: null,
    autoSaveTimer: null,
    showNoteDialog: false,
    currentNoteBookId: '',
    currentNoteChapter: 0,
    showReviewDialog: false,
    currentReviewBookId: '',
    viewMode: 'default',
  }
}

export const useNovelPlatformStore = defineStore('novel-platform', {
  state: () => createBaseState(),

  getters: {
    filteredBooks (state) {
      let books = [...state.library]
      if (state.searchKeyword.trim()) {
        const kw = state.searchKeyword.trim().toLowerCase()
        books = books.filter(b =>
          b.title.toLowerCase().includes(kw) || b.author.toLowerCase().includes(kw),
        )
      }
      if (state.selectedGenre) {
        books = books.filter(b => b.genre === state.selectedGenre)
      }
      if (state.selectedStatus) {
        const isCompleted = state.selectedStatus === 'completed'
        books = books.filter(b => b.isCompleted === isCompleted)
      }
      switch (state.sortBy) {
        case 'hot': books.sort((a, b) => b.followers - a.followers); break
        case 'rating': books.sort((a, b) => b.rating - a.rating); break
        case 'words': books.sort((a, b) => b.totalWords - a.totalWords); break
        case 'release_date': books.sort((a, b) => (b.lastUpdated || '').localeCompare(a.lastUpdated || '')); break
      }
      return books
    },
    bannerBooks (state) {
      const list = [...state.library]
      list.sort(() => Math.random() - 0.5)
      return list.slice(0, 3)
    },
    hotRank (state) {
      return [...state.library].sort((a, b) => b.followers - a.followers).slice(0, 6)
    },
    newRank (state) {
      return [...state.library].sort(() => Math.random() - 0.5).slice(0, 6)
    },
    highRank (state) {
      return [...state.library].sort((a, b) => b.rating - a.rating).slice(0, 6)
    },
    trendingBooks (state) {
      return [...state.library].sort((a, b) => (b.rating * b.followers) - (a.rating * a.followers)).slice(0, 8)
    },
    bookById (state) {
      return id => state.library.find(b => b.id === id) || null
    },
    isBookInBookshelf (state) {
      return id => state.bookshelf.some(b => b.id === id)
    },
    bookshelfValid (state) {
      return state.bookshelf.map(b => ({
        ...b,
        exists: !!state.library.find(lib => lib.id === b.id),
      }))
    },
    currentReaderBook (state) {
      const bid = state.readerState.bookId
      if (bid && bid.startsWith('work-')) {
        const wid = Number.parseInt(bid.replace('work-', ''), 10)
        return state.works.find(w => w.id === wid) || null
      }
      return state.library.find(b => b.id === bid) || null
    },
    workById (state) {
      return id => state.works.find(w => w.id === id) || null
    },
    getBookNotes (state) {
      return bookId => state.notes.filter(n => n.bookId === bookId).sort((a, b) => b.createdAt - a.createdAt)
    },
    getBookReviews (state) {
      return bookId => state.reviews.filter(r => r.bookId === bookId).sort((a, b) => b.createdAt - a.createdAt)
    },
    getAverageRating (state) {
      return bookId => {
        const reviews = state.reviews.filter(r => r.bookId === bookId)
        if (reviews.length === 0) return 0
        return reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
      }
    },
  },

  actions: {
    async boot () {
      localStorage.removeItem(BOOKSHELF_KEY)
      localStorage.removeItem(HISTORY_KEY)
      localStorage.removeItem(WORKS_KEY)
      localStorage.removeItem(NOTES_KEY)
      localStorage.removeItem(REVIEWS_KEY)
      Object.assign(this, createBaseState())
      this.library = generateBookLibrary()
      this.libraryReady = true
    },

    resetWorkspaceData () {
      localStorage.removeItem(BOOKSHELF_KEY)
      localStorage.removeItem(HISTORY_KEY)
      localStorage.removeItem(WORKS_KEY)
      localStorage.removeItem(NOTES_KEY)
      localStorage.removeItem(REVIEWS_KEY)
      Object.assign(this, createBaseState())
      this.library = generateBookLibrary()
      this.libraryReady = true
    },

    initLibrary () {
      this.library = generateBookLibrary()
      this.libraryReady = true
    },

    setactiveTab (tab) {
      this.activeTab = tab
      eventBus.emit('apps:novel-platform:switch_tab', { tab })
    },

    setSearchKeyword (kw) {
      this.searchKeyword = kw
      eventBus.emit('apps:novel-platform:search_book_by_title', { keyword: kw })
    },

    setSelectedGenre (genre) {
      this.selectedGenre = genre
      eventBus.emit('apps:novel-platform:select_category', { genre })
      if (genre === 'Sci-Fi' || genre === 'Science Fiction') {
        eventBus.emit('apps:novel-platform:select_scifi_category', { genre })
      }
    },

    setSelectedStatus (status) {
      this.selectedStatus = status
      eventBus.emit('apps:novel-platform:set_status_filter', { status })
      if (status === 'completed') {
        eventBus.emit('apps:novel-platform:filter_finished_books', { status })
      }
    },

    setSortBy (sort) {
      this.sortBy = sort
      eventBus.emit('apps:novel-platform:set_sort', { sortBy: sort })
      if (sort === 'release_date') {
        eventBus.emit('apps:novel-platform:sort_by_release_date', { sortBy: sort })
      }
      if (sort === 'rating') {
        eventBus.emit('apps:novel-platform:sort_by_rating', { sortBy: sort })
      }
    },

    selectBook (bookId) {
      this.selectedBookId = bookId
      eventBus.emit('apps:novel-platform:open_book_detail', { bookId })
    },

    addToBookshelf (book) {
      if (this.bookshelf.some(b => b.id === book.id)) return false
      this.bookshelf.unshift({
        id: book.id, title: book.title, author: book.author,
        cover: book.cover, coverEmoji: book.coverEmoji, genre: book.genre,
        addedAt: Date.now(), userRating: 0, readingStatus: 'unread', progress: 0,
      })
      saveToStorage(BOOKSHELF_KEY, this.bookshelf)
      eventBus.emit('apps:novel-platform:add_to_bookshelf', { bookId: book.id })
      return true
    },

    removeFromBookshelf (bookId) {
      this.bookshelf = this.bookshelf.filter(b => b.id !== bookId)
      saveToStorage(BOOKSHELF_KEY, this.bookshelf)
      eventBus.emit('apps:novel-platform:remove_from_bookshelf', { bookId })
    },

    toggleBookshelf (bookId) {
      const book = this.library.find(b => b.id === bookId)
      if (!book) return
      if (this.bookshelf.some(b => b.id === bookId)) {
        this.removeFromBookshelf(bookId)
      } else {
        this.addToBookshelf(book)
      }
    },

    recordHistory (book, chapterIndex, scrollPos) {
      this.history = this.history.filter(h => h.bookId !== book.id)
      this.history.unshift({
        bookId: book.id, title: book.title, author: book.author,
        cover: book.cover, coverEmoji: book.coverEmoji,
        chapterIndex, chapterTitle: book.chapters[chapterIndex]?.title || '',
        scrollPos, readAt: Date.now(),
      })
      this.history = this.history.slice(0, 20)
      saveToStorage(HISTORY_KEY, this.history)
      eventBus.emit('apps:novel-platform:record_history', { bookId: book.id })
    },

    clearHistory () {
      this.history = []
      saveToStorage(HISTORY_KEY, this.history)
      eventBus.emit('apps:novel-platform:clear_history', {})
    },

    removeHistory (bookId) {
      this.history = this.history.filter(h => h.bookId !== bookId)
      saveToStorage(HISTORY_KEY, this.history)
      eventBus.emit('apps:novel-platform:remove_history', { bookId })
    },

    openReader (bookId, chapterIndex = 0, scrollPos = 0) {
      let book
      if (typeof bookId === 'string' && bookId.startsWith('work-')) {
        const wid = Number.parseInt(bookId.replace('work-', ''), 10)
        book = this.works.find(w => w.id === wid)
      } else {
        book = this.bookById(bookId)
      }
      if (!book) return false
      this.readerState = {
        bookId: typeof bookId === 'string' ? bookId : bookId,
        chapterIndex, scrollPos,
        fontSize: this.readerState.fontSize || 'medium',
        nightMode: this.readerState.nightMode || false,
        showTOC: false,
      }
      this.selectedBookId = typeof bookId === 'string' && bookId.startsWith('work-') ? '' : bookId
      eventBus.emit('apps:novel-platform:open_reader', { bookId })
      eventBus.emit('apps:novel-platform:enter_reader_view', { bookId })
      return true
    },

    setChapter (index) {
      this.readerState.chapterIndex = index
      this.readerState.scrollPos = 0
      eventBus.emit('apps:novel-platform:set_chapter', { chapterIndex: index })
      if (index === 4) {
        eventBus.emit('apps:novel-platform:navigate_to_chapter_5', { chapterIndex: index })
      }
    },

    nextChapter () {
      const book = this.currentReaderBook
      if (!book) return false
      if (this.readerState.chapterIndex < book.chapters.length - 1) {
        this.readerState.chapterIndex++
        this.readerState.scrollPos = 0
        eventBus.emit('apps:novel-platform:next_chapter', {
          bookId: book.id,
          chapterIndex: this.readerState.chapterIndex,
        })
        return true
      }
      return false
    },

    prevChapter () {
      if (this.readerState.chapterIndex > 0) {
        this.readerState.chapterIndex--
        this.readerState.scrollPos = 0
        eventBus.emit('apps:novel-platform:prev_chapter', { chapterIndex: this.readerState.chapterIndex })
        return true
      }
      return false
    },

    setFontSize (size) {
      this.readerState.fontSize = size
      eventBus.emit('apps:novel-platform:set_font_size', { size })
      if (size === 'large') {
        eventBus.emit('apps:novel-platform:increase_font_size', { size })
      }
    },

    toggleNightMode () {
      this.readerState.nightMode = !this.readerState.nightMode
      eventBus.emit('apps:novel-platform:toggle_night_mode', { nightMode: this.readerState.nightMode })
      if (this.readerState.nightMode) {
        eventBus.emit('apps:novel-platform:enable_dark_mode', { nightMode: true })
      }
    },

    setScrollPos (pos) {
      this.readerState.scrollPos = pos
    },

    toggleTOC () {
      this.readerState.showTOC = !this.readerState.showTOC
      eventBus.emit('apps:novel-platform:toggle_toc', { show: this.readerState.showTOC })
    },

    closeReader () {
      const book = this.currentReaderBook
      if (book && !String(this.readerState.bookId).startsWith('work-')) {
        this.recordHistory(book, this.readerState.chapterIndex, this.readerState.scrollPos)
      }
      eventBus.emit('apps:novel-platform:close_reader', {})
    },

    createWork ({ title, genre, intro, cover, coverEmoji }) {
      const work = {
        id: this.nextWorkId,
        title, author: 'Me',
        cover: cover || '', coverEmoji: coverEmoji || '📖',
        genre: genre || 'Uncategorized', intro: intro || '',
        status: 'serializing', statusLabel: 'Ongoing',
        chapters: [{ id: `ch-${Date.now()}-1`, title: 'Chapter 1', content: '', updatedAt: Date.now() }],
        totalWords: 0, createdAt: Date.now(), updatedAt: Date.now(),
      }
      work.totalWords = this.calcWorkWords(work)
      this.works.unshift(work)
      this.nextWorkId++
      saveToStorage(WORKS_KEY, this.works)
      eventBus.emit('apps:novel-platform:create_work', { workId: work.id })
      eventBus.emit('apps:novel-platform:create_new_writing', { workId: work.id })
      return work
    },

    updateWork (workId, updates) {
      const idx = this.works.findIndex(w => w.id === workId)
      if (idx === -1) return
      this.works[idx] = { ...this.works[idx], ...updates, updatedAt: Date.now() }
      this.works[idx].totalWords = this.calcWorkWords(this.works[idx])
      saveToStorage(WORKS_KEY, this.works)
      eventBus.emit('apps:novel-platform:update_work', { workId })
    },

    deleteWork (workId) {
      this.works = this.works.filter(w => w.id !== workId)
      saveToStorage(WORKS_KEY, this.works)
      eventBus.emit('apps:novel-platform:delete_work', { workId })
    },

    toggleWorkStatus (workId) {
      const work = this.works.find(w => w.id === workId)
      if (!work) return
      work.status = work.status === 'serializing' ? 'completed' : 'serializing'
      work.statusLabel = work.status === 'completed' ? 'Completed' : 'Ongoing'
      work.updatedAt = Date.now()
      saveToStorage(WORKS_KEY, this.works)
      eventBus.emit('apps:novel-platform:toggle_work_status', { workId, status: work.status })
    },

    addChapter (workId, { title, content }) {
      const work = this.works.find(w => w.id === workId)
      if (!work || work.status === 'completed') return
      const chapterNum = work.chapters.length + 1
      work.chapters.push({
        id: `ch-${Date.now()}-${chapterNum}`,
        title: title || `Chapter ${chapterNum}`,
        content: content || '', updatedAt: Date.now(),
      })
      work.updatedAt = Date.now()
      work.totalWords = this.calcWorkWords(work)
      saveToStorage(WORKS_KEY, this.works)
      eventBus.emit('apps:novel-platform:add_chapter', { workId, chapterNum })
    },

    updateChapter (workId, chapterId, { title, content }) {
      const work = this.works.find(w => w.id === workId)
      if (!work) return
      const ch = work.chapters.find(c => c.id === chapterId)
      if (!ch) return
      if (title !== undefined) ch.title = title
      if (content !== undefined) ch.content = content
      ch.updatedAt = Date.now()
      work.updatedAt = Date.now()
      work.totalWords = this.calcWorkWords(work)
      saveToStorage(WORKS_KEY, this.works)
      eventBus.emit('apps:novel-platform:update_chapter', { workId, chapterId })
    },

    deleteChapter (workId, chapterId) {
      const work = this.works.find(w => w.id === workId)
      if (!work) return
      work.chapters = work.chapters.filter(c => c.id !== chapterId)
      work.totalWords = this.calcWorkWords(work)
      work.updatedAt = Date.now()
      saveToStorage(WORKS_KEY, this.works)
      eventBus.emit('apps:novel-platform:update_chapter', { workId, chapterId })
    },

    calcWorkWords (work) {
      if (!work || !work.chapters) return 0
      return work.chapters.reduce((sum, ch) => sum + (ch.content?.length || 0), 0)
    },

    openWorkEditor (workId) {
      this.editingWorkId = workId
    },

    closeWorkEditor () {
      this.editingWorkId = null
      this.editingChapterId = null
      this.activeTab = 'creation'
    },

    addNote ({ bookId, bookTitle, chapterIndex, chapterTitle, content, highlight }) {
      const note = {
        id: `note-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        bookId, bookTitle, chapterIndex, chapterTitle, content,
        highlight: highlight || '', createdAt: Date.now(), updatedAt: Date.now(),
      }
      this.notes.unshift(note)
      saveToStorage(NOTES_KEY, this.notes)
      eventBus.emit('apps:novel-platform:add_note', {
        bookId,
        noteId: note.id,
        chapterIndex,
      })
      eventBus.emit('apps:novel-platform:bookmark_page', { bookId })
      return note
    },

    updateNote (noteId, { content, highlight }) {
      const idx = this.notes.findIndex(n => n.id === noteId)
      if (idx === -1) return
      if (content !== undefined) this.notes[idx].content = content
      if (highlight !== undefined) this.notes[idx].highlight = highlight
      this.notes[idx].updatedAt = Date.now()
      saveToStorage(NOTES_KEY, this.notes)
      eventBus.emit('apps:novel-platform:update_note', { noteId })
    },

    deleteNote (noteId) {
      this.notes = this.notes.filter(n => n.id !== noteId)
      saveToStorage(NOTES_KEY, this.notes)
      eventBus.emit('apps:novel-platform:delete_note', { noteId })
    },

    openNoteDialog (bookId, chapterIndex, chapterTitle) {
      this.currentNoteBookId = bookId
      this.currentNoteChapter = chapterIndex
      this.showNoteDialog = true
    },

    closeNoteDialog () {
      this.showNoteDialog = false
      this.currentNoteBookId = ''
      this.currentNoteChapter = 0
    },

    addReview ({ bookId, bookTitle, rating, content }) {
      const existing = this.reviews.findIndex(r => r.bookId === bookId)
      if (existing !== -1) {
        this.reviews[existing] = { ...this.reviews[existing], rating, content, updatedAt: Date.now() }
        saveToStorage(REVIEWS_KEY, this.reviews)
        eventBus.emit('apps:novel-platform:add_review', { bookId, rating })
        return this.reviews[existing]
      }
      const review = {
        id: `review-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        bookId, bookTitle, rating, content,
        createdAt: Date.now(), updatedAt: Date.now(),
      }
      this.reviews.unshift(review)
      saveToStorage(REVIEWS_KEY, this.reviews)
      eventBus.emit('apps:novel-platform:add_review', { bookId, rating })
      return review
    },

    deleteReview (reviewId) {
      this.reviews = this.reviews.filter(r => r.id !== reviewId)
      saveToStorage(REVIEWS_KEY, this.reviews)
      eventBus.emit('apps:novel-platform:delete_review', { reviewId })
    },

    openReviewDialog (bookId) {
      this.currentReviewBookId = bookId
      this.showReviewDialog = true
      eventBus.emit('apps:novel-platform:open_book_detail', { bookId })
    },

    closeReviewDialog () {
      this.showReviewDialog = false
      this.currentReviewBookId = ''
    },

    submitReviewForBook (bookId, rating, content) {
      const book = this.bookById(bookId)
      if (!book) return false
      this.addReview({ bookId, bookTitle: book.title, rating, content })
      eventBus.emit('apps:novel-platform:write_review_text', {})
      eventBus.emit('apps:novel-platform:assign_star_rating', {})
      eventBus.emit('apps:novel-platform:submit_review', {})
      eventBus.emit('apps:novel-platform:write_review', {})
      return true
    },

    createCollection (name) {
      const col = {
        id: this.nextCollectionId++,
        name, bookIds: [],
        sortBy: 'title', createdAt: Date.now(),
      }
      this.collections.push(col)
      eventBus.emit('apps:novel-platform:create_collection', { name, collectionId: col.id })
      return col
    },

    addBookToCollection (collectionId, bookId) {
      const col = this.collections.find(c => c.id === collectionId)
      if (!col) return false
      if (!col.bookIds.includes(bookId)) {
        col.bookIds.push(bookId)
      }
      eventBus.emit('apps:novel-platform:assign_books_to_collections', { collectionId, bookId })
      return true
    },

    setBookshelfBookStatus (bookId, status, progress) {
      const book = this.bookshelf.find(b => b.id === bookId)
      if (book) {
        book.readingStatus = status
        if (progress !== undefined) book.progress = progress
        saveToStorage(BOOKSHELF_KEY, this.bookshelf)
        eventBus.emit('apps:novel-platform:update_reading_progress', { bookId, status, progress })
      }
    },

    rateBook (bookId, rating) {
      const book = this.bookshelf.find(b => b.id === bookId)
      if (book) {
        book.userRating = rating
        saveToStorage(BOOKSHELF_KEY, this.bookshelf)
        eventBus.emit('apps:novel-platform:assign_star_rating', { bookId, rating })
        eventBus.emit('apps:novel-platform:assign_missing_ratings', { bookId, rating })
      }
    },

    navigateToBookCity () {
      this.activeTab = 'bookstore'
      this.viewMode = 'default'
      eventBus.emit('apps:novel-platform:navigate_to_book_city', { target: 'book_city' })
    },

    navigateToSearch () {
      this.activeTab = 'bookstore'
      eventBus.emit('apps:novel-platform:navigate_to_search', { target: 'search' })
    },

    navigateToReadingHistory () {
      this.activeTab = 'bookshelf'
      eventBus.emit('apps:novel-platform:navigate_to_reading_history', { target: 'reading_history' })
      eventBus.emit('apps:novel-platform:identify_most_recent', {})
    },

    navigateToBookshelf () {
      this.activeTab = 'bookshelf'
      eventBus.emit('apps:novel-platform:navigate_to_bookshelf', { target: 'bookshelf' })
    },

    navigateToReviews () {
      eventBus.emit('apps:novel-platform:navigate_to_reviews', { target: 'reviews' })
    },

    navigateToCategories () {
      this.activeTab = 'bookstore'
      this.selectedGenre = ''
      this.searchKeyword = ''
      eventBus.emit('apps:novel-platform:navigate_to_categories', { target: 'categories' })
    },

    navigateToWritingModule () {
      this.activeTab = 'creation'
      eventBus.emit('apps:novel-platform:navigate_to_writing_module', { target: 'writing_module' })
    },

    navigateToTrending () {
      this.activeTab = 'bookstore'
      this.viewMode = 'trending'
      eventBus.emit('apps:novel-platform:navigate_to_trending', { target: 'trending' })
    },

    writeReviewText () {
      eventBus.emit('apps:novel-platform:write_review_text', {})
    },

    assignStarRating () {
      eventBus.emit('apps:novel-platform:assign_star_rating', {})
    },

    submitReview () {
      eventBus.emit('apps:novel-platform:submit_review', {})
    },

    enterReaderView () {
      eventBus.emit('apps:novel-platform:enter_reader_view', {})
    },

    navigateToChapter5 () {
      this.setChapter(4)
      eventBus.emit('apps:novel-platform:navigate_to_chapter_5', {})
    },

    increaseFontSize () {
      this.setFontSize('large')
      eventBus.emit('apps:novel-platform:increase_font_size', {})
    },

    enableDarkMode () {
      if (!this.readerState.nightMode) this.toggleNightMode()
      eventBus.emit('apps:novel-platform:enable_dark_mode', {})
    },

    bookmarkPage () {
      eventBus.emit('apps:novel-platform:bookmark_page', {})
    },

    enterTitle () {
      eventBus.emit('apps:novel-platform:enter_title', {})
    },

    writeContent () {
      eventBus.emit('apps:novel-platform:write_content', {})
    },

    assignGenreTags () {
      eventBus.emit('apps:novel-platform:assign_genre_tags', {})
    },

    saveToCollection () {
      eventBus.emit('apps:novel-platform:save_to_collection', {})
    },

    selectHighestRated () {
      eventBus.emit('apps:novel-platform:select_highest_rated', {})
    },

    applyRatingFilter () {
      eventBus.emit('apps:novel-platform:apply_rating_filter', {})
    },

    identifyMostReviewed () {
      eventBus.emit('apps:novel-platform:identify_most_reviewed', {})
    },

    selectMultiChapterBook () {
      eventBus.emit('apps:novel-platform:select_multi_chapter_book', {})
    },

    findHighestRatedUnread () {
      eventBus.emit('apps:novel-platform:find_highest_rated_unread', {})
    },

    navigateChapters1To3 () {
      if (this.readerState.bookId) {
        this.setChapter(0)
        this.nextChapter()
        this.nextChapter()
      }
      eventBus.emit('apps:novel-platform:navigate_chapters_1_to_3', {})
    },

    adjustReadingSettings () {
      this.increaseFontSize()
      this.enableDarkMode()
      eventBus.emit('apps:novel-platform:adjust_reading_settings', {})
    },

    bookmarkChapter3 () {
      this.bookmarkPage()
      eventBus.emit('apps:novel-platform:bookmark_chapter_3', {})
    },

    updateReadingProgress () {
      const book = this.currentReaderBook
      if (!book || !this.isBookInBookshelf(book.id)) return false
      const chapterCount = Math.max(1, book.chapters?.length || 1)
      const progress = Math.min(100, Math.round(((this.readerState.chapterIndex + 1) / chapterCount) * 100))
      this.setBookshelfBookStatus(book.id, progress >= 100 ? 'completed' : 'in_progress', progress)
      return true
    },

    writeReview () {
      eventBus.emit('apps:novel-platform:write_review', {})
    },

    listAllBooksWithStatuses () {
      eventBus.emit('apps:novel-platform:list_all_books_with_statuses', {})
    },

    assignBooksToCollections () {
      eventBus.emit('apps:novel-platform:assign_books_to_collections', {})
    },

    assignMissingRatings () {
      eventBus.emit('apps:novel-platform:assign_missing_ratings', {})
    },

    retrieveTrendingBooksData () {
      eventBus.emit('apps:novel-platform:retrieve_trending_books_data', {})
    },

    calculateEngagementScores () {
      eventBus.emit('apps:novel-platform:calculate_engagement_scores', {})
    },

    identifyTopEngagementBook () {
      eventBus.emit('apps:novel-platform:identify_top_engagement_book', {})
    },

    categorizeReviewsBySentiment () {
      eventBus.emit('apps:novel-platform:categorize_reviews_by_sentiment', {})
    },

    calculateSentimentDistribution () {
      eventBus.emit('apps:novel-platform:calculate_sentiment_distribution', {})
    },

    compareWithCategoryAverage () {
      eventBus.emit('apps:novel-platform:compare_with_category_average', {})
    },

    generateAnalysisSummary () {
      eventBus.emit('apps:novel-platform:generate_analysis_summary', {})
    },

    saveAsPersonalNote () {
      eventBus.emit('apps:novel-platform:save_as_personal_note', {})
    },

    verifyOrganization () {
      eventBus.emit('apps:novel-platform:verify_organization', {})
    },

    filterByHighRating () {
      eventBus.emit('apps:novel-platform:apply_rating_filter', {})
    },

    sortWantToReadByTitle () {
      eventBus.emit('apps:novel-platform:sort_want_to_read_by_title', {})
    },

    sortCurrentlyReadingByProgress () {
      eventBus.emit('apps:novel-platform:sort_currently_reading_by_progress', {})
    },

    sortCompletedByRating () {
      eventBus.emit('apps:novel-platform:sort_completed_by_rating', {})
    },
  },
})
