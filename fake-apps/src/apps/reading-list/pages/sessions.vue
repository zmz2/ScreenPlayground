<template>
  <section class="sessions-shell" data-testid="reading-sessions-shell">
    <header class="head card">
      <div>
        <p class="kicker">Notes & Progress</p>
        <h1>Reading Sessions & Quote Records</h1>
        <p>{{ store.lastActionText || 'Sessions, quotes, and progress are all here for review.' }}</p>
      </div>
      <div class="head-actions">
        <button class="ghost-btn" type="button" @click="goHome">Back to Shelf</button>
        <button class="ghost-btn" type="button" @click="goHistory">History</button>
      </div>
    </header>

    <section class="stats card">
      <article>
        <span>Weekly Reading</span>
        <strong data-testid="reading-weekly-minutes">{{ store.weeklyMinutes }}</strong>
      </article>
      <article>
        <span>Total Sessions</span>
        <strong data-testid="reading-session-total">{{ store.sessionCount }}</strong>
      </article>
      <article>
        <span>Goal Progress</span>
        <strong>{{ store.weeklyGoalProgress }}%</strong>
      </article>
      <article>
        <span>Current Book</span>
        <strong>{{ activeBook?.title || 'Not selected' }}</strong>
      </article>
    </section>

    <main class="layout">
      <section class="card panel">
        <div class="panel-head">
          <div>
            <p class="kicker">Browse by Book</p>
            <h2>Book & Session List</h2>
          </div>
        </div>
        <div class="book-list">
          <button
            v-for="book in store.books"
            :key="book.id"
            class="book-row"
            :class="{ active: book.id === store.activeId }"
            type="button"
            @click="pickBook(book.id)"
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
                <span class="progress-label">{{ book.progress }}%</span>
              </div>
            </div>
            <span class="status-dot" :class="book.status" :title="statusTip(book.status)" />
          </button>
        </div>
      </section>

      <section class="card panel">
        <div class="panel-head">
          <div>
            <p class="kicker">Session History</p>
            <h2>Latest {{ relatedSessions.length }} Entries</h2>
          </div>
          <button class="text-btn" type="button" @click="openActiveBook">Open Book Detail</button>
        </div>
        <div class="list">
          <article v-for="session in relatedSessions" :key="session.id" class="list-row">
            <strong>{{ formatTime(session.at) }}</strong>
            <p>{{ session.minutes }} min · {{ session.note || 'No note' }}</p>
          </article>
          <p v-if="relatedSessions.length === 0" class="empty-tip">No session records for this book yet. New sessions will appear here.</p>
        </div>
      </section>

      <aside class="card panel side">
        <div class="panel-head">
          <div>
            <p class="kicker">Quote Notes</p>
            <h2>Book Quotes</h2>
          </div>
        </div>
        <div class="list">
          <article v-for="quote in relatedQuotes" :key="quote.id" class="list-row">
            <strong>{{ quote.position }}</strong>
            <p>{{ quote.text }}</p>
          </article>
          <p v-if="relatedQuotes.length === 0" class="empty-tip">No quotes yet. Saved key passages will appear here.</p>
        </div>
      </aside>
    </main>
  </section>
</template>

<script setup>
  import { computed, onMounted } from 'vue'
  import { onBeforeRouteLeave, useRouter } from 'vue-router'
  import { useReadingStore } from '@/apps/reading-list/stores/readingList'

  const router = useRouter()
  const store = useReadingStore()

  const activeBook = computed(() => store.activeBook)
  const relatedSessions = computed(() => {
    return store.sessions.filter(item => item.bookId === store.activeId).slice(0, 10)
  })
  const relatedQuotes = computed(() => {
    return store.quotes.filter(item => item.bookId === store.activeId).slice(0, 8)
  })

  onMounted(async () => {
    await store.startSession()
    store.setActivePane('sessions')
  })

  onBeforeRouteLeave(to => {
    if (!String(to.path || '').startsWith('/apps/reading-list')) {
      store.endSession()
    }
  })

  function pickBook (bookId = '') {
    store.setActive(bookId)
  }

  function openActiveBook () {
    if (!store.activeId) return
    store.setActivePane('book')
    router.push(`/apps/reading-list/book/${store.activeId}`)
  }

  function goHome () {
    store.setActivePane('home')
    router.push('/apps/reading-list')
  }

  function goHistory () {
    store.setActivePane('history')
    router.push('/apps/reading-list/history')
  }

  function formatTime (ts = 0) {
    const date = new Date(ts)
    return `${date.getMonth() + 1}/${date.getDate()} ${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
  }

  function statusTip (value = '') {
    if (value === 'reading') return 'Currently reading'
    if (value === 'paused') return 'Paused'
    if (value === 'done') return 'Completed'
    if (value === 'dnf') return 'Did Not Finish (DNF)'
    return 'To read'
  }
</script>

<style scoped>
.sessions-shell {
  min-height: 100%;
  padding: 16px;
  color: #2d1f14;
  background: linear-gradient(165deg, #f5ebe0 0%, #faf6f1 40%, #f0e6d8 100%);
  font-family: 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', 'Avenir Next', serif;
}

.card {
  border: 1px solid rgba(139, 101, 68, 0.1);
  border-radius: 20px;
  background: rgba(255, 252, 248, 0.97);
  box-shadow: 0 4px 28px rgba(90, 60, 30, 0.07), 0 1px 4px rgba(139, 101, 68, 0.04);
}

.head,
.stats {
  padding: 14px;
}

.head {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  align-items: flex-start;
}

.head h1,
.panel h2 {
  margin: 6px 0 0;
  font-family: 'PingFang SC', 'Hiragino Sans GB', serif;
  font-size: 1.3rem;
  font-weight: 700;
  color: #2d1f14;
}

.head p,
.list-row p {
  margin: 8px 0 0;
  line-height: 1.55;
  color: #5a4030;
  font-size: 13px;
}

.kicker {
  margin: 0;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  font-size: 11px;
  font-weight: 700;
  color: #7a5020;
}

.head-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.stats {
  margin-top: 10px;
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 8px;
}

.stats article {
  border: 1px solid rgba(139, 101, 68, 0.09);
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.88);
  padding: 12px 14px;
  position: relative;
  overflow: hidden;
  transition: all 0.22s cubic-bezier(0.34, 1.15, 0.64, 1);
}
.stats article::before {
  content: '';
  position: absolute;
  top: 0; left: 0; right: 0;
  height: 3px;
  background: linear-gradient(90deg, #b8860b, #d4a84b);
  opacity: 0;
  transition: opacity 0.2s;
}
.stats article:hover {
  background: rgba(255, 255, 255, 0.97);
  box-shadow: 0 6px 20px rgba(90, 60, 30, 0.1);
  transform: translateY(-2px);
}
.stats article:hover::before {
  opacity: 0.7;
}

.stats span {
  font-size: 12px;
  color: #6a5244;
  font-weight: 600;
}

.stats strong {
  display: block;
  margin-top: 4px;
  font-size: 22px;
  font-weight: 700;
  color: #2d1f14;
}

.layout {
  margin-top: 10px;
  display: grid;
  grid-template-columns: minmax(0, 0.9fr) minmax(0, 1.2fr) minmax(260px, 0.75fr);
  gap: 10px;
}

.panel {
  padding: 12px;
}

.panel-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 8px;
}

.book-list,
.list {
  margin-top: 10px;
  display: grid;
  gap: 8px;
}

.book-row,
.list-row {
  border: 1px solid rgba(139, 101, 68, 0.1);
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.88);
  padding: 12px 14px;
  transition: all 0.15s ease;
}

.book-row {
  color: inherit;
  text-align: left;
  display: flex;
  align-items: center;
  gap: 10px;
  cursor: pointer;
}
.book-row:hover {
  background: rgba(255, 252, 248, 0.98);
  border-color: rgba(184, 134, 11, 0.25);
  transform: translateX(2px);
  box-shadow: 0 3px 10px rgba(90, 60, 30, 0.08);
}

.book-row:focus-visible {
  outline: 2px solid #b8860b;
  outline-offset: 2px;
  box-shadow: 0 0 0 4px rgba(184, 134, 11, 0.15);
}

.book-row.active {
  border-color: #b8860b;
  box-shadow: 0 0 0 3px rgba(184, 134, 11, 0.16), 0 3px 10px rgba(184, 134, 11, 0.1);
}

.book-row strong,
.list-row strong {
  display: block;
  color: #2d1f14;
  font-size: 14px;
}

.book-row p,
.list-row p,
.empty-tip {
  margin: 4px 0 0;
  color: #5a4030;
  font-size: 13px;
}

.book-cover-wrap {
  flex-shrink: 0;
  width: 40px;
  height: 54px;
  perspective: 800px;
}

.book-cover {
  width: 100%;
  height: 100%;
  border-radius: 3px 5px 5px 3px;
  position: relative;
  overflow: hidden;
  box-shadow:
    2px 2px 8px rgba(60,40,20,0.22),
    -1px 0 2px rgba(60,40,20,0.1);
  transform: rotateY(-8deg) rotateX(3deg);
  transition: transform 0.28s cubic-bezier(0.34, 1.2, 0.64, 1), box-shadow 0.28s ease;
  transform-style: preserve-3d;
}
.book-row:hover .book-cover {
  transform: rotateY(-2deg) rotateX(1deg) scale(1.05);
  box-shadow: 3px 3px 12px rgba(60,40,20,0.28), -1px 0 2px rgba(60,40,20,0.12);
}
/* Page edge */
.book-cover::after {
  content: '';
  position: absolute;
  right: 0; top: 2px; bottom: 2px;
  width: 2px;
  background: repeating-linear-gradient(
    to bottom,
    rgba(255,255,255,0.12) 0px,
    rgba(255,255,255,0.12) 1px,
    transparent 1px,
    transparent 3px
  );
  border-radius: 0 3px 3px 0;
}

.book-spine {
  position: absolute;
  left: 0; top: 0; bottom: 0;
  width: 5px;
  background: linear-gradient(90deg, rgba(0,0,0,0.28) 0%, rgba(0,0,0,0.06) 100%);
}

.book-title-overlay {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  font-family: 'Iowan Old Style', 'Palatino Linotype', serif;
  font-size: 18px;
  font-weight: 700;
  color: rgba(255,255,255,0.7);
  text-shadow: 0 1px 3px rgba(0,0,0,0.25);
}

.book-info {
  flex: 1;
  min-width: 0;
}

.book-info strong {
  display: block;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.book-info p {
  margin: 2px 0 0;
  font-size: 12px;
  color: #7a6050;
}

.progress-bar-wrap {
  margin-top: 5px;
  display: flex;
  align-items: center;
  gap: 6px;
}

.progress-bar {
  flex: 1;
  height: 4px;
  background: rgba(139,101,68,0.12);
  border-radius: 999px;
  overflow: hidden;
  min-width: 50px;
}

.progress-fill {
  height: 100%;
  background: linear-gradient(90deg, #b8860b, #d4a84b);
  border-radius: 999px;
  transition: width 0.4s cubic-bezier(0.34, 1.15, 0.64, 1);
}

.progress-label {
  font-size: 11px;
  color: #9a8070;
  font-weight: 600;
}

.status-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  flex-shrink: 0;
}
.status-dot.reading {
  background: #4a8c50;
  box-shadow: 0 0 0 2px rgba(74, 140, 80, 0.2);
}
.status-dot.paused {
  background: #b8860b;
  box-shadow: 0 0 0 2px rgba(184, 134, 11, 0.2);
}
.status-dot.done {
  background: #4a64b4;
}
.status-dot.dnf {
  background: #a05050;
}
.status-dot.todo {
  background: rgba(139, 101, 68, 0.35);
}

.ghost-btn,
.text-btn {
  border-radius: 999px;
  border: 1px solid rgba(139, 101, 68, 0.18);
  padding: 8px 16px;
  background: rgba(255, 255, 255, 0.9);
  color: #5a4030;
  cursor: pointer;
  font: inherit;
  font-weight: 600;
  font-size: 13.5px;
  transition: all 0.15s ease;
  min-height: 44px;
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

.text-btn {
  border: none;
  background: none;
  padding: 4px 10px;
  color: #8a5a28;
  font-weight: 700;
  font-size: 13px;
  min-height: 44px;
  border-radius: 8px;
  transition: all 0.15s ease;
}
.text-btn:hover {
  color: #5a3a18;
  background: rgba(184, 134, 11, 0.08);
}
.text-btn:focus-visible {
  outline: 2px solid #b8860b;
  outline-offset: 2px;
  background: rgba(184, 134, 11, 0.1);
}

.empty-tip {
  border: 1px dashed rgba(139, 101, 68, 0.25);
  border-radius: 14px;
  padding: 20px 18px;
  color: #6a4a38;
  font-size: 13.5px;
  text-align: center;
  background: rgba(255, 250, 243, 0.7);
  line-height: 1.6;
  position: relative;
}
.empty-tip::before {
  content: '📖';
  display: block;
  font-size: 28px;
  margin-bottom: 8px;
  opacity: 0.7;
}

.list-row:hover {
  background: rgba(255, 255, 255, 0.97);
  border-color: rgba(184, 134, 11, 0.25);
  box-shadow: 0 4px 14px rgba(90, 60, 30, 0.09);
  transform: translateX(2px);
}

@media (max-width: 1100px) {
  .layout {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 760px) {
  .sessions-shell {
    padding: 12px;
  }

  .head,
  .stats {
    display: grid;
    grid-template-columns: 1fr;
  }
}
</style>
