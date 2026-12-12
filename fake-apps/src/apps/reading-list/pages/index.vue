<template>
  <section class="home-shell" data-testid="reading-home-shell">
    <header class="topbar card">
      <div class="topbar-copy">
        <h1>What to Read First Today</h1>
        <p>{{ homeHint }}</p>
      </div>
      <div class="topbar-actions">
        <button class="solid-btn" data-testid="reading-home-open-sessions" type="button" @click="goSessions">Write a Reading Session</button>
        <button class="ghost-btn" data-testid="reading-home-open-history" type="button" @click="goHistory">Recent Progress</button>
        <button class="ghost-btn" data-testid="reading-home-open-feed" type="button" @click="goFeed">Friend Activity</button>
        <button class="ghost-btn" data-testid="reading-home-add-book" type="button" @click="toggleAddForm">{{ showAddForm ? 'Cancel' : 'Add Book' }}</button>
      </div>
      <form v-if="showAddForm" class="add-book-form" @submit.prevent="submitBook">
        <input v-model="newTitle" class="add-book-input" type="text" placeholder="Book title" required />
        <input v-model="newAuthor" class="add-book-input" type="text" placeholder="Author" />
        <button class="solid-btn add-book-submit" type="submit">Add</button>
      </form>
    </header>

    <section class="shelf-search card">
      <label class="search-field">
        <span>Search Shelf</span>
        <input
          data-testid="reading-home-search"
          placeholder="Title or author"
          type="search"
          :value="store.search"
          @input="store.setSearch($event.target.value)"
        >
      </label>
      <div v-if="store.search.trim()" class="search-results" data-testid="reading-home-search-results">
        <button
          v-for="book in store.filteredBooks"
          :key="book.id"
          class="search-result"
          type="button"
          @click="openBook(book.id)"
        >
          <strong>{{ book.title }}</strong>
          <span>{{ book.author }} · {{ book.progress }}%</span>
        </button>
        <p v-if="store.filteredBooks.length === 0" class="empty-tip-sm">No matching books</p>
      </div>
    </section>

    <section class="metrics card">
      <article>
        <span>This Week</span>
        <strong data-testid="reading-home-weekly-minutes">{{ store.weeklyMinutes }} min</strong>
      </article>
      <article>
        <span>Sessions</span>
        <strong data-testid="reading-home-session-count">{{ store.sessionCount }}</strong>
      </article>
      <article>
        <span>Quotes</span>
        <strong data-testid="reading-home-quote-count">{{ store.quoteCount }}</strong>
      </article>
      <article>
        <span>Reviews</span>
        <strong data-testid="reading-home-review-count">{{ store.reviewCount }}</strong>
      </article>
      <article class="session-tag">
        <span>Current Pace</span>
        <strong data-testid="reading-session-tag">{{ store.scenario?.label || 'Today' }}</strong>
      </article>
    </section>

    <main class="layout">
      <section class="panel card">
        <div class="panel-head">
          <div>
            <p class="kicker">Now Reading</p>
            <h2>Start With These Books</h2>
          </div>
          <button class="text-btn" type="button" @click="store.applyQueueScore()">Recalculate Priority</button>
        </div>

        <div class="book-list">
          <button
            v-for="book in readingBooks"
            :key="book.id"
            class="book-row"
            :class="{ active: book.id === store.activeId }"
            :data-testid="`reading-home-open-book-${book.id}`"
            type="button"
            @click="openBook(book.id)"
          >
            <div class="book-cover-wrap">
              <div class="book-cover" :style="{ background: book.coverTone || '#d8c3a5' }">
                <div class="book-spine" :style="{ background: book.spineTone || '#6a4e42' }" />
                <div class="book-title-overlay">{{ book.title.charAt(0) }}</div>
              </div>
            </div>
            <div class="book-info">
              <strong>{{ book.title }}</strong>
              <p>{{ book.author }}</p>
              <div class="progress-bar-wrap">
                <div class="progress-bar">
                  <div class="progress-fill" :style="{ width: book.progress + '%' }" />
                </div>
                <span class="progress-label">{{ book.progress }}% · {{ book.pagesRead }}/{{ book.totalPages }} pages</span>
              </div>
            </div>
            <div class="row-side">
              <span class="priority-badge" :title="priorityTip(book.priority)">P{{ book.priority }}</span>
              <small>{{ book.nextStep }}</small>
            </div>
          </button>
          <p v-if="readingBooks.length === 0" class="empty-tip">
            <svg class="empty-icon" fill="none" viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">
              <rect
                fill="none"
                height="44"
                rx="3"
                stroke="#b8860b"
                stroke-width="2.5"
                width="32"
                x="12"
                y="8"
              />
              <rect
                fill="rgba(255,250,243,0.9)"
                height="44"
                rx="3"
                stroke="#d4a84b"
                stroke-width="2.5"
                width="32"
                x="20"
                y="8"
              />
              <line
                stroke="#d4a84b"
                stroke-linecap="round"
                stroke-width="2"
                x1="26"
                x2="44"
                y1="20"
                y2="20"
              />
              <line
                stroke="#d4a84b"
                stroke-linecap="round"
                stroke-width="2"
                x1="26"
                x2="44"
                y1="28"
                y2="28"
              />
              <line
                stroke="#d4a84b"
                stroke-linecap="round"
                stroke-width="2"
                x1="26"
                x2="38"
                y1="36"
                y2="36"
              />
              <circle
                cx="48"
                cy="48"
                fill="#f8f2e8"
                r="10"
                stroke="#b8860b"
                stroke-width="2"
              />
              <path d="M44 48h8M48 44v8" stroke="#b8860b" stroke-linecap="round" stroke-width="2" />
            </svg>
            No books currently being read. Add one from the reading queue on the right.
          </p>
        </div>
      </section>

      <section class="panel card">
        <div class="panel-head">
          <div>
            <p class="kicker">Reading Queue</p>
            <h2>What's Next to Read</h2>
          </div>
          <button class="text-btn" type="button" @click="promoteFirstTodo">Move to Reading</button>
        </div>
        <div class="book-list compact">
          <button
            v-for="book in todoBooks"
            :key="book.id"
            class="book-row compact-row"
            type="button"
            @click="openBook(book.id)"
          >
            <div class="book-cover-wrap compact">
              <div class="book-cover compact-cover" :style="{ background: book.coverTone || '#c9b99a' }">
                <div class="book-spine" :style="{ background: book.spineTone || '#7a6050' }" />
                <div class="book-title-overlay">{{ book.title.charAt(0) }}</div>
              </div>
            </div>
            <div class="book-info">
              <strong>{{ book.title }}</strong>
              <p>{{ book.reason }}</p>
            </div>
          </button>
          <p v-if="todoBooks.length === 0" class="empty-tip">
            <svg class="empty-icon" fill="none" viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">
              <rect
                fill="none"
                height="36"
                rx="4"
                stroke="#b8860b"
                stroke-width="2.5"
                width="48"
                x="8"
                y="16"
              />
              <rect
                fill="rgba(184,134,11,0.15)"
                height="12"
                rx="4"
                width="48"
                x="8"
                y="16"
              />
              <circle cx="16" cy="22" fill="#b8860b" r="3" />
              <circle cx="26" cy="22" fill="#d4a84b" r="3" />
              <line
                stroke="#d4a84b"
                stroke-linecap="round"
                stroke-width="2"
                x1="14"
                x2="50"
                y1="36"
                y2="36"
              />
              <line
                stroke="#d4a84b"
                stroke-linecap="round"
                stroke-width="2"
                x1="14"
                x2="42"
                y1="44"
                y2="44"
              />
            </svg>
            Reading queue is empty. Find reading ideas on the activity page or sessions page.
          </p>
        </div>
      </section>

      <aside class="panel card side">
        <div class="panel-head">
          <div>
            <p class="kicker">Recent Progress</p>
            <h2>Continue From Where You Left Off</h2>
          </div>
        </div>
        <p class="side-copy">Your last reading position is saved. Tap to continue right where you stopped.</p>
        <div class="side-actions">
          <button class="solid-btn" data-testid="reading-home-restore" type="button" @click="restoreLatest">Continue Last Position</button>
          <button
            class="ghost-btn"
            data-testid="reading-home-open-first-book"
            :disabled="!store.activeBook"
            type="button"
            @click="openBook(store.activeBook?.id || '')"
          >
            Open Current Read
          </button>
        </div>

        <section class="activity">
          <h3>Recent Activity</h3>
          <article v-for="item in store.activityFeed.slice(0, 4)" :key="item.id" class="activity-row">
            <span>{{ item.time }}</span>
            <p>{{ item.text }}</p>
          </article>
          <p v-if="store.activityFeed.length === 0" class="empty-tip empty-tip-sm">
            <svg class="empty-icon" fill="none" viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">
              <circle
                cx="32"
                cy="32"
                fill="none"
                r="22"
                stroke="#b8860b"
                stroke-width="2.5"
              />
              <circle
                cx="32"
                cy="32"
                fill="rgba(255,250,243,0.6)"
                r="14"
                stroke="#d4a84b"
                stroke-width="2"
              />
              <line
                stroke="#b8860b"
                stroke-linecap="round"
                stroke-width="2.5"
                x1="32"
                x2="32"
                y1="16"
                y2="24"
              />
              <line
                stroke="#b8860b"
                stroke-linecap="round"
                stroke-width="2.5"
                x1="32"
                x2="32"
                y1="40"
                y2="48"
              />
              <line
                stroke="#b8860b"
                stroke-linecap="round"
                stroke-width="2.5"
                x1="16"
                x2="24"
                y1="32"
                y2="32"
              />
              <line
                stroke="#b8860b"
                stroke-linecap="round"
                stroke-width="2.5"
                x1="40"
                x2="48"
                y1="32"
                y2="32"
              />
            </svg>
            No activity recorded yet. It will appear automatically once you open a book detail page.
          </p>
        </section>
      </aside>
    </main>

    <!-- Toast Notification -->
    <transition name="toast-fade">
      <aside v-if="toastText" class="toast">
        <svg fill="none" height="16" viewBox="0 0 24 24" width="16">
          <path d="M12 6v6l4 2m4-4a9 9 0 11-18 0 9 9 0 0118 0z" stroke="currentColor" stroke-linecap="round" stroke-width="2" />
        </svg>
        {{ toastText }}
      </aside>
    </transition>
  </section>
</template>

<script setup>
  import { computed, onMounted } from 'vue'
  import { onBeforeRouteLeave, useRouter } from 'vue-router'
  import { useReadingStore } from '@/apps/reading-list/stores/readingList'

  const router = useRouter()
  const store = useReadingStore()
  const toastText = ref('')
  let toastTimer = null
  const showAddForm = ref(false)
  const newTitle = ref('')
  const newAuthor = ref('')

  function toggleAddForm () {
    showAddForm.value = !showAddForm.value
    if (!showAddForm.value) {
      newTitle.value = ''
      newAuthor.value = ''
    }
  }

  async function submitBook () {
    const title = newTitle.value.trim()
    if (!title) return
    const result = await store.addBook({ title, author: newAuthor.value.trim() || 'Anonymous', status: 'todo' })
    if (result) {
      showToast(`"${title}" added to reading queue.`)
      newTitle.value = ''
      newAuthor.value = ''
      showAddForm.value = false
    }
  }

  function showToast (message, duration = 2500) {
    if (toastTimer) clearTimeout(toastTimer)
    toastText.value = message
    toastTimer = setTimeout(() => {
      toastText.value = ''
    }, duration)
  }

  const homeHint = computed(() => {
    if (store.activeBook?.title) {
      return `Continue with "${store.activeBook.title}"; ${store.lastActionText || 'After finishing, write a session note — it helps you pick up where you left off next time.'}`
    }
    return store.lastActionText || store.deskNote || 'Continue from your current read, and add a session note or excerpt when you have time.'
  })

  const readingBooks = computed(() => {
    return [...store.books]
      .filter(item => item.status === 'reading' || item.status === 'paused')
      .sort((left, right) => Number(left.priority || 9) - Number(right.priority || 9))
  })
  const todoBooks = computed(() => {
    return [...store.books]
      .filter(item => item.status === 'todo')
      .sort((left, right) => Number(left.priority || 9) - Number(right.priority || 9))
      .slice(0, 6)
  })

  onMounted(async () => {
    await store.startSession()
    store.setActivePane('home')
  })

  onBeforeRouteLeave(to => {
    if (!String(to.path || '').startsWith('/apps/reading-list')) {
      store.endSession()
    }
  })

  function openBook (bookId = '') {
    if (!bookId) return
    store.setActive(bookId)
    store.setActivePane('book')
    router.push(`/apps/reading-list/book/${bookId}`)
    showToast('Opening...')
  }

  function restoreLatest () {
    const pane = store.restoreLatestAction()
    navigateByPane(pane)
  }

  function navigateByPane (pane = 'home') {
    if (pane === 'sessions') {
      store.setActivePane('sessions')
      router.push('/apps/reading-list/sessions')
      return
    }
    if (pane === 'feed') {
      store.setActivePane('feed')
      router.push('/apps/reading-list/feed')
      return
    }
    if (pane === 'history') {
      store.setActivePane('history')
      router.push('/apps/reading-list/history')
      return
    }
    if (pane === 'book' && store.activeId) {
      store.setActivePane('book')
      router.push(`/apps/reading-list/book/${store.activeId}`)
      return
    }
    store.setActivePane('home')
    router.push('/apps/reading-list')
  }

  function goSessions () {
    store.setActivePane('sessions')
    router.push('/apps/reading-list/sessions')
  }

  function goHistory () {
    store.setActivePane('history')
    router.push('/apps/reading-list/history')
  }

  function goFeed () {
    store.setActivePane('feed')
    router.push('/apps/reading-list/feed')
  }

  function promoteFirstTodo () {
    if (todoBooks.value.length === 0) return
    const book = todoBooks.value[0]
    store.updateStatus(book.id, 'reading')
    openBook(book.id)
  }

  function priorityTip (p) {
    if (p === 1) return 'Highest Priority: Most recommended to read now'
    if (p === 2) return 'High Priority: Good fit for reading soon'
    if (p === 3) return 'Medium Priority: Can be deferred'
    return 'Low Priority: No rush'
  }
</script>

<style scoped>
.home-shell {
  min-height: 100%;
  padding: 16px;
  color: #3f342d;
  background: linear-gradient(180deg, #efe8db 0%, #f8f2e8 100%);
  font-family: 'Avenir Next', 'Trebuchet MS', sans-serif;
}

.card {
  border: 1px solid rgba(139, 101, 68, 0.1);
  border-radius: 20px;
  background: rgba(255, 252, 248, 0.97);
  box-shadow: 0 4px 28px rgba(90, 60, 30, 0.07), 0 1px 4px rgba(139, 101, 68, 0.04);
}

.topbar,
.metrics {
  padding: 14px;
}

.topbar {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  align-items: flex-start;
  position: relative;
  overflow: hidden;
}
/* Decorative header bar */
.topbar::before {
  content: '';
  position: absolute;
  top: 0; left: 0; right: 0;
  height: 3px;
  background: linear-gradient(90deg, #b8860b 0%, #d4a84b 40%, #e8c87a 70%, #d4a84b 100%);
}
.topbar::after {
  content: '';
  position: absolute;
  bottom: 0; left: 20px; right: 20px;
  height: 1px;
  background: linear-gradient(90deg, transparent, rgba(184,134,11,0.25), transparent);
}

.topbar-copy h1 {
  margin: 6px 0;
  font-family: 'PingFang SC', 'Hiragino Sans GB', serif;
  font-size: 1.6rem;
  font-weight: 700;
  color: #2d1f14;
}

.topbar-copy p {
  margin: 4px 0 0;
  font-size: 13px;
  color: #5a4030;
  line-height: 1.5;
}

.kicker {
  margin: 0;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  font-size: 11px;
  font-weight: 700;
  color: #7a5020;
}

.topbar-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.add-book-form {
  display: flex;
  gap: 8px;
  align-items: center;
  margin-top: 10px;
  flex-wrap: wrap;
}

.add-book-input {
  border: 1px solid rgba(139, 101, 68, 0.2);
  border-radius: 999px;
  padding: 8px 16px;
  font: inherit;
  font-size: 13.5px;
  color: #3f342d;
  background: rgba(255, 255, 255, 0.9);
  outline: none;
  transition: border-color 0.15s ease, box-shadow 0.15s ease;
  min-height: 44px;
}

.add-book-input:focus {
  border-color: #b8860b;
  box-shadow: 0 0 0 3px rgba(184, 134, 11, 0.15);
}

.add-book-input::placeholder {
  color: #9a8070;
}

.add-book-submit {
  padding: 8px 20px;
  white-space: nowrap;
}

.metrics {
  margin-top: 10px;
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 8px;
}

.metrics article {
  border-radius: 14px;
  border: 1px solid rgba(139, 101, 68, 0.09);
  background: rgba(255, 255, 255, 0.88);
  padding: 12px 14px;
  position: relative;
  overflow: hidden;
  transition: all 0.22s cubic-bezier(0.34, 1.15, 0.64, 1);
  box-shadow: 0 2px 8px rgba(90, 60, 30, 0.05);
}
.metrics article::before {
  content: '';
  position: absolute;
  top: 0; left: 0; right: 0;
  height: 3px;
  background: linear-gradient(90deg, #b8860b, #d4a84b);
  opacity: 0;
  transition: opacity 0.2s;
}
/* Golden sweep shine on hover */
.metrics article::after {
  content: '';
  position: absolute;
  top: 0; left: -100%;
  width: 60%;
  height: 100%;
  background: linear-gradient(90deg, transparent, rgba(255,255,255,0.3), transparent);
  transition: left 0.5s ease;
}
.metrics article:hover {
  background: rgba(255, 255, 255, 0.97);
  box-shadow: 0 6px 20px rgba(90, 60, 30, 0.1);
  transform: translateY(-2px);
}
.metrics article:hover::before {
  opacity: 0.7;
}
.metrics article:hover::after {
  left: 150%;
}
.metrics article:focus-visible {
  outline: 2px solid #b8860b;
  outline-offset: 2px;
  box-shadow: 0 0 0 4px rgba(184, 134, 11, 0.2);
}

.metrics span {
  font-size: 12px;
  color: #5a4030;
  font-weight: 600;
}

.metrics strong {
  display: block;
  margin-top: 4px;
  font-size: 22px;
  font-weight: 700;
  color: #2d1f14;
}

.layout {
  margin-top: 10px;
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) minmax(280px, 0.8fr);
  gap: 10px;
}

.panel {
  padding: 12px;
  position: relative;
  overflow: hidden;
}
.panel::before {
  content: '';
  position: absolute;
  top: 0; left: 0; right: 0;
  height: 3px;
  background: linear-gradient(90deg, #b8860b 0%, #d4a84b 50%, transparent 100%);
  opacity: 0;
  transition: opacity 0.2s;
}
.panel:hover::before {
  opacity: 0.5;
}

.panel-head {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  align-items: flex-start;
}

.panel-head h2 {
  margin: 6px 0 0;
  font-family: 'PingFang SC', 'Hiragino Sans GB', serif;
  font-size: 1.2rem;
  font-weight: 700;
  color: #2d1f14;
}

.book-list {
  margin-top: 10px;
  display: grid;
  gap: 8px;
}

.book-row {
  border: 1px solid rgba(139, 101, 68, 0.1);
  border-radius: 12px;
  padding: 10px 14px;
  background: rgba(255, 255, 255, 0.9);
  color: inherit;
  text-align: left;
  display: flex;
  align-items: center;
  gap: 12px;
  cursor: pointer;
  transition: all 0.22s cubic-bezier(0.34, 1.15, 0.64, 1);
  min-height: 68px;
  box-shadow: 0 2px 8px rgba(90, 60, 30, 0.05);
  position: relative;
  overflow: hidden;
}
.book-row::before {
  content: '';
  position: absolute;
  left: 0; top: 0; bottom: 0;
  width: 3px;
  background: linear-gradient(to bottom, #b8860b, #d4a84b);
  opacity: 0;
  transition: opacity 0.2s;
  border-radius: 3px 0 0 3px;
}
.book-row:hover {
  background: rgba(255, 252, 248, 0.98);
  border-color: rgba(184, 134, 11, 0.35);
  transform: translateX(4px);
  box-shadow: 0 6px 20px rgba(90, 60, 30, 0.12);
}
.book-row:hover::before {
  opacity: 1;
}
.book-row:focus-visible {
  outline: 2px solid #b8860b;
  outline-offset: 2px;
  box-shadow: 0 0 0 4px rgba(184, 134, 11, 0.2), 0 6px 20px rgba(90, 60, 30, 0.12);
}

.book-row.active {
  border-color: #b8860b;
  box-shadow: 0 0 0 3px rgba(184, 134, 11, 0.18), 0 4px 16px rgba(184, 134, 11, 0.12);
  background: rgba(255, 252, 248, 1);
}
.book-row.active::before {
  opacity: 1;
}

.book-row strong {
  display: block;
  font-size: 14px;
  color: #2d1f14;
}

.book-row p {
  margin: 4px 0 0;
  font-size: 13px;
  color: #5a4030;
}

.row-side {
  min-width: 90px;
  text-align: right;
  font-size: 12px;
  color: #7a6050;
}

.compact-row {
  align-items: center;
}

.book-cover-wrap {
  flex-shrink: 0;
  width: 44px;
  height: 58px;
  perspective: 800px;
}
.book-cover-wrap.compact {
  width: 36px;
  height: 48px;
}

.book-cover {
  width: 100%;
  height: 100%;
  border-radius: 3px 6px 6px 3px;
  position: relative;
  overflow: hidden;
  box-shadow:
    3px 3px 10px rgba(60,40,20,0.25),
    -1px 0 2px rgba(60,40,20,0.12),
    inset -2px 0 4px rgba(0,0,0,0.08);
  transform: rotateY(-10deg) rotateX(3deg);
  transition: transform 0.28s cubic-bezier(0.34, 1.2, 0.64, 1), box-shadow 0.28s ease;
  transform-style: preserve-3d;
}
.book-row:hover .book-cover {
  transform: rotateY(-2deg) rotateX(1deg) scale(1.06);
  box-shadow:
    5px 5px 16px rgba(60,40,20,0.3),
    -1px 0 3px rgba(60,40,20,0.15),
    inset -2px 0 4px rgba(0,0,0,0.08);
}

/* Page edge effect on right side */
.book-cover::after {
  content: '';
  position: absolute;
  right: 0; top: 2px; bottom: 2px;
  width: 2px;
  background: repeating-linear-gradient(
    to bottom,
    rgba(255,255,255,0.15) 0px,
    rgba(255,255,255,0.15) 1px,
    transparent 1px,
    transparent 3px
  );
  border-radius: 0 3px 3px 0;
}

.book-spine {
  position: absolute;
  left: 0; top: 0; bottom: 0;
  width: 7px;
  background: linear-gradient(90deg, rgba(0,0,0,0.3) 0%, rgba(0,0,0,0.08) 100%);
  border-radius: 3px 0 0 3px;
}
/* Spine highlight line */
.book-spine::after {
  content: '';
  position: absolute;
  right: 1px; top: 10%; bottom: 10%;
  width: 1px;
  background: rgba(255,255,255,0.15);
}

.book-title-overlay {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  font-family: 'Iowan Old Style', 'Palatino Linotype', serif;
  font-size: 20px;
  font-weight: 700;
  color: rgba(255,255,255,0.8);
  text-shadow: 0 1px 3px rgba(0,0,0,0.35), 0 0 6px rgba(0,0,0,0.15);
  letter-spacing: 0.02em;
}

.book-info {
  flex: 1 1 auto;
  min-width: 0;
  max-width: calc(100% - 140px);
}

.book-info strong {
  display: block;
  font-size: 14px;
  color: #2d1f14;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.book-info p {
  margin: 2px 0 0;
  font-size: 12px;
  color: #7a6050;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.progress-bar-wrap {
  margin-top: 5px;
  display: flex;
  align-items: center;
  gap: 6px;
}

.progress-bar {
  flex: 1;
  height: 5px;
  background: rgba(139,101,68,0.12);
  border-radius: 999px;
  overflow: hidden;
  min-width: 60px;
}

.progress-fill {
  height: 100%;
  background: linear-gradient(90deg, #b8860b 0%, #d4a84b 60%, #e8c87a 100%);
  border-radius: 999px;
  transition: width 0.4s cubic-bezier(0.34, 1.15, 0.64, 1);
  position: relative;
  overflow: hidden;
}
.progress-fill::before {
  content: '';
  position: absolute;
  top: 0; left: -100%;
  width: 60%;
  height: 100%;
  background: linear-gradient(90deg, transparent, rgba(255,255,255,0.35), transparent);
  animation: shimmer 2.5s ease-in-out infinite;
}
.progress-fill::after {
  content: '';
  position: absolute;
  right: 0; top: 0; bottom: 0;
  width: 4px;
  background: linear-gradient(to bottom, rgba(255,255,255,0.6), rgba(255,255,255,0.2));
  border-radius: 999px;
}

@keyframes shimmer {
  0% { left: -100%; }
  50%, 100% { left: 150%; }
}

.progress-label {
  font-size: 11px;
  color: #9a8070;
  white-space: nowrap;
  font-weight: 600;
}

.priority-badge {
  display: inline-block;
  border-radius: 6px;
  padding: 2px 7px;
  background: rgba(184,134,11,0.12);
  color: #8a6020;
  font-size: 11px;
  font-weight: 700;
  border: 1px solid rgba(184,134,11,0.2);
}

.side-copy {
  margin: 10px 0 0;
  line-height: 1.65;
  font-size: 13.5px;
  color: #5a4030;
}

.side-actions {
  margin-top: 10px;
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.activity {
  margin-top: 14px;
}

.activity h3 {
  margin: 0;
  font-family: 'PingFang SC', 'Hiragino Sans GB', serif;
  font-size: 14px;
  font-weight: 600;
  color: #2d1f14;
  display: flex;
  align-items: center;
  gap: 6px;
}
.activity h3::before {
  content: '';
  width: 3px;
  height: 14px;
  background: linear-gradient(to bottom, #b8860b, #d4a84b);
  border-radius: 2px;
}

.activity-row {
  margin-top: 8px;
  border-radius: 12px;
  border: 1px solid rgba(139, 101, 68, 0.08);
  background: rgba(255, 255, 255, 0.88);
  padding: 11px 13px;
  transition: all 0.18s cubic-bezier(0.34, 1.1, 0.64, 1);
  position: relative;
}
.activity-row::before {
  content: '';
  position: absolute;
  left: 0; top: 0; bottom: 0;
  width: 3px;
  background: linear-gradient(to bottom, #d4a84b, #b8860b);
  opacity: 0;
  transition: opacity 0.18s;
  border-radius: 3px 0 0 3px;
}
.activity-row:hover {
  background: rgba(255, 255, 255, 0.97);
  box-shadow: 0 4px 14px rgba(90, 60, 30, 0.09);
  transform: translateX(3px);
}
.activity-row:hover::before {
  opacity: 1;
}
.activity-row:focus-visible {
  outline: 2px solid #b8860b;
  outline-offset: 2px;
  box-shadow: 0 0 0 4px rgba(184, 134, 11, 0.2);
}

.activity-row span {
  font-size: 11px;
  color: #8a7060;
  font-weight: 600;
  display: block;
}

.activity-row p,
.empty-tip {
  margin: 4px 0 0;
  color: #3d2f24;
  font-size: 13px;
  line-height: 1.5;
}

.ghost-btn,
.solid-btn,
.text-btn {
  border-radius: 999px;
  border: 1px solid rgba(139, 101, 68, 0.18);
  padding: 10px 20px;
  background: rgba(255, 255, 255, 0.9);
  color: #4a3428;
  cursor: pointer;
  font: inherit;
  font-weight: 600;
  font-size: 13.5px;
  transition: all 0.15s ease;
  min-height: 44px;
  min-width: 44px;
}

.ghost-btn:hover {
  background: rgba(255, 252, 248, 0.98);
  border-color: rgba(139, 101, 68, 0.4);
  box-shadow: 0 4px 12px rgba(90, 60, 30, 0.1);
  transform: translateY(-1px);
}
.ghost-btn:focus-visible {
  outline: 2px solid #b8860b;
  outline-offset: 2px;
  box-shadow: 0 0 0 4px rgba(184, 134, 11, 0.2);
}

.solid-btn {
  border-color: transparent;
  background: linear-gradient(135deg, #a07808 0%, #c4941c 100%);
  color: #fff;
  text-shadow: 0 1px 2px rgba(0,0,0,0.15);
  box-shadow: 0 4px 14px rgba(184, 134, 11, 0.28);
  position: relative;
  overflow: hidden;
}
/* Shine sweep on solid button */
.solid-btn::before {
  content: '';
  position: absolute;
  top: 0; left: -100%;
  width: 50%;
  height: 100%;
  background: linear-gradient(90deg, transparent, rgba(255,255,255,0.25), transparent);
  transition: left 0.4s ease;
}
.solid-btn:hover {
  background: linear-gradient(135deg, #b08810 0%, #d4a830 100%);
  box-shadow: 0 6px 22px rgba(184, 134, 11, 0.35);
  transform: translateY(-2px);
}
.solid-btn:hover::before {
  left: 150%;
}
.solid-btn:focus-visible {
  outline: 2px solid #fff;
  outline-offset: 2px;
  box-shadow: 0 0 0 5px rgba(184, 134, 11, 0.35);
}

.text-btn {
  border: none;
  background: none;
  padding: 4px 10px;
  color: #6a4018;
  font-weight: 700;
  font-size: 13px;
  min-height: 44px;
  border-radius: 8px;
  transition: all 0.15s ease;
}
.text-btn:hover {
  color: #3a2010;
  background: rgba(184, 134, 11, 0.1);
}
.text-btn:focus-visible {
  outline: 2px solid #b8860b;
  outline-offset: 2px;
  background: rgba(184, 134, 11, 0.12);
}

.empty-tip {
  border: 1px dashed rgba(139, 101, 68, 0.25);
  border-radius: 14px;
  padding: 20px 18px;
  color: #5a4030;
  font-size: 13.5px;
  text-align: center;
  background: rgba(255, 250, 243, 0.7);
  line-height: 1.6;
  position: relative;
}
.empty-icon {
  width: 56px;
  height: 56px;
  margin: 0 auto 10px;
  display: block;
  opacity: 0.85;
}

.empty-tip-sm {
  padding: 14px 12px;
}
.empty-tip-sm .empty-icon {
  width: 40px;
  height: 40px;
}

.shelf-search {
  padding: 14px 18px;
}

.search-field {
  display: grid;
  grid-template-columns: auto minmax(180px, 1fr);
  align-items: center;
  gap: 12px;
  font-weight: 700;
}

.search-field input {
  min-width: 0;
  padding: 10px 12px;
  border: 1px solid rgba(139, 101, 68, 0.24);
  border-radius: 8px;
  color: #2d1f14;
  background: #fff;
}

.search-results {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 8px;
  margin-top: 12px;
}

.search-result {
  display: flex;
  flex-direction: column;
  gap: 3px;
  padding: 10px 12px;
  border: 1px solid rgba(139, 101, 68, 0.16);
  border-radius: 8px;
  text-align: left;
  color: inherit;
  background: rgba(255, 250, 243, 0.75);
  cursor: pointer;
}

.search-result span {
  color: #765b48;
  font-size: 12px;
}

@media (max-width: 1180px) {
  .layout {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 760px) {
  .home-shell {
    padding: 12px;
  }

  .topbar,
  .metrics {
    display: grid;
    grid-template-columns: 1fr;
  }

  .book-row {
    flex-direction: column;
  }

  .row-side {
    text-align: left;
  }
}

/* Toast Notification */
.toast {
  position: fixed;
  bottom: 24px;
  left: 50%;
  transform: translateX(-50%);
  background: linear-gradient(135deg, #b8860b, #d4a84b);
  color: white;
  padding: 12px 20px;
  border-radius: 10px;
  font-size: 14px;
  font-weight: 500;
  display: flex;
  align-items: center;
  gap: 8px;
  box-shadow: 0 4px 16px rgba(184, 134, 11, 0.35);
  z-index: 9999;
}

.toast-fade-enter-active,
.toast-fade-leave-active {
  transition: opacity 0.25s ease, transform 0.25s ease;
}

.toast-fade-enter-from,
.toast-fade-leave-to {
  opacity: 0;
  transform: translateX(-50%) translateY(10px);
}
</style>
