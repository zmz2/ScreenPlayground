<template>
  <section class="book-shell" data-testid="reading-book-shell">
    <svg style="position:absolute;width:0;height:0">
      <defs>
        <linearGradient
          id="gold-gradient"
          x1="0%"
          x2="100%"
          y1="0%"
          y2="0%"
        >
          <stop offset="0%" stop-color="#b8860b" />
          <stop offset="50%" stop-color="#d4a84b" />
          <stop offset="100%" stop-color="#e8c87a" />
        </linearGradient>
        <filter
          id="gold-glow"
          height="160%"
          width="160%"
          x="-30%"
          y="-30%"
        >
          <feGaussianBlur result="blur" stdDeviation="3" />
          <feComposite in="SourceGraphic" in2="blur" operator="over" />
        </filter>
      </defs>
    </svg>
    <header class="head card">
      <div>
        <p class="kicker">Book Detail</p>
        <h1 data-testid="reading-book-title">{{ book?.title || 'Loading...' }}</h1>
        <p>{{ book?.author }} · {{ book?.summary || 'No summary available' }}</p>
      </div>
      <div class="head-actions">
        <button class="solid-btn" data-testid="reading-book-open-sessions" type="button" @click="goSessions">Notes & Progress</button>
        <button class="ghost-btn" data-testid="reading-book-open-feed" type="button" @click="goFeed">Friend Activity</button>
        <button class="ghost-btn" data-testid="reading-book-open-history" type="button" @click="goHistory">Reading Records</button>
        <button class="ghost-btn" type="button" @click="goHome">Back to Shelf</button>
      </div>
    </header>

    <main v-if="book" class="layout">
      <section class="card panel">
        <div class="panel-head">
          <div>
            <p class="kicker">Current Status</p>
            <h2>Reading Facts</h2>
          </div>
        </div>
        <div class="fact-grid">
          <article class="progress-card">
            <div class="progress-ring-wrap">
              <svg class="progress-ring" viewBox="0 0 120 120">
                <!-- Outer glow ring -->
                <circle class="ring-glow" cx="60" cy="60" r="50" />
                <!-- Background track -->
                <circle class="ring-bg" cx="60" cy="60" r="50" />
                <!-- Animated fill ring -->
                <circle
                  class="ring-fill"
                  cx="60"
                  cy="60"
                  r="50"
                  :stroke-dashoffset="circumference - (book.progress / 100) * circumference"
                />
              </svg>
              <div class="ring-center">
                <strong data-testid="reading-book-progress">{{ book.progress }}%</strong>
                <small>Completed</small>
              </div>
            </div>
            <div class="progress-detail">
              <div class="detail-row">
                <span>Pages Read</span>
                <strong>{{ book.pagesRead }} / {{ book.totalPages }} pages</strong>
              </div>
              <div class="detail-row">
                <span>Pages Remaining</span>
                <strong>{{ book.totalPages - book.pagesRead }} pages</strong>
              </div>
              <div class="detail-row">
                <span>Priority</span>
                <strong class="priority-tag" :title="priorityTip(book.priority)">P{{ book.priority }}</strong>
              </div>
            </div>
          </article>
          <article>
            <span>Status</span>
            <strong class="status-badge" :class="book.status" :title="statusTip(book.status)">{{ statusText(book.status) }}</strong>
          </article>
        </div>

        <label class="field">
          <span>Adjust Progress</span>
          <input
            max="100"
            min="0"
            step="5"
            type="range"
            :value="book.progress"
            @input="store.updateProgress(book.id, Number($event.target.value))"
          >
        </label>
        <div class="status-actions">
          <button class="action-btn reading" type="button" @click="store.updateStatus(book.id, 'reading')">
            <svg fill="none" viewBox="0 0 20 20"><path d="M6 4l10 6-10 6V4z" fill="currentColor" /></svg>
            Mark as Reading
          </button>
          <button class="action-btn done" type="button" @click="store.updateStatus(book.id, 'done')">
            <svg fill="none" viewBox="0 0 20 20"><path
              d="M4 10l4 4 8-8"
              stroke="currentColor"
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
            /></svg>
            Mark as Done
          </button>
          <button class="action-btn dnf" type="button" @click="store.setStatusDNF(book.id)">
            <svg fill="none" viewBox="0 0 20 20"><path d="M6 6l8 8M14 6l-8 8" stroke="currentColor" stroke-linecap="round" stroke-width="2" /></svg>
            Mark DNF
          </button>
          <button class="action-btn pin" :class="{ active: isPinned }" type="button" @click="store.togglePin(book.id)">
            <svg fill="none" viewBox="0 0 20 20"><path d="M10 2l2.5 7.5H20l-6 4.5 2.5 7.5-6.5-4.5L3.5 19.5l2.5-7.5L0 9.5h7.5L10 2z" :fill="isPinned ? 'currentColor' : 'none'" stroke="currentColor" stroke-width="1.5" /></svg>
            {{ isPinned ? 'Unpin' : 'Pin to Desk' }}
          </button>
        </div>
      </section>

      <section class="card panel">
        <div class="panel-head">
          <div>
            <p class="kicker">Actions</p>
            <h2>Sessions, Quotes & Reviews</h2>
          </div>
        </div>

        <label class="field">
          <span>Session Duration (minutes)</span>
          <input v-model.number="sessionMinutes" :disabled="loadingSession" min="5" type="number">
        </label>
        <textarea
          v-model="sessionNote"
          data-testid="reading-book-session-note"
          :disabled="loadingSession"
          placeholder="What did you read in this session?"
          rows="3"
        />
        <div class="row">
          <button
            class="solid-btn"
            :class="{ 'btn-loading': loadingSession }"
            data-testid="reading-book-log-session"
            :disabled="loadingSession"
            type="button"
            @click="logSession"
          >
            <svg v-if="loadingSession" class="btn-spinner" fill="none" viewBox="0 0 24 24">
              <circle
                class="spinner-track"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                stroke-width="3"
              />
              <path
                class="spinner-arc"
                d="M12 2a10 10 0 0110 10"
                stroke="currentColor"
                stroke-linecap="round"
                stroke-width="3"
              />
            </svg>
            {{ loadingSession ? 'Recording...' : 'Record Session' }}
          </button>
          <button class="ghost-btn" type="button" @click="store.viewEta(book.id)">View ETA</button>
          <button class="ghost-btn" type="button" @click="store.saveCheckpoint('book')">Save Progress</button>
        </div>

        <textarea
          v-model="quoteInput"
          data-testid="reading-book-quote-input"
          :disabled="loadingQuote"
          placeholder="Write down a memorable passage from this page"
          rows="3"
        />
        <div class="row">
          <button
            class="solid-btn"
            :class="{ 'btn-loading': loadingQuote }"
            data-testid="reading-book-add-quote"
            :disabled="loadingQuote"
            type="button"
            @click="addQuote"
          >
            <svg v-if="loadingQuote" class="btn-spinner" fill="none" viewBox="0 0 24 24">
              <circle
                class="spinner-track"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                stroke-width="3"
              />
              <path
                class="spinner-arc"
                d="M12 2a10 10 0 0110 10"
                stroke="currentColor"
                stroke-linecap="round"
                stroke-width="3"
              />
            </svg>
            {{ loadingQuote ? 'Saving...' : 'Save Quote' }}
          </button>
          <button class="ghost-btn" type="button" @click="store.saveQuoteCollection()">Organize Quotes</button>
        </div>

        <input
          v-model="reviewInput"
          data-testid="reading-book-review-input"
          :disabled="loadingReview"
          placeholder="Write a short review to post to activity"
          type="text"
        >
        <div class="row">
          <label class="rating-label">
            <span>Rating</span>
            <select v-model.number="reviewRating" :disabled="loadingReview">
              <option v-for="item in [5, 4, 3, 2, 1]" :key="item" :value="item">{{ item }} stars</option>
            </select>
          </label>
          <button
            class="ghost-btn"
            :class="{ 'btn-loading': loadingReview }"
            data-testid="reading-book-post-review"
            :disabled="loadingReview"
            type="button"
            @click="postReview"
          >
            <svg v-if="loadingReview" class="btn-spinner" fill="none" viewBox="0 0 24 24">
              <circle
                class="spinner-track"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                stroke-width="3"
              />
              <path
                class="spinner-arc"
                d="M12 2a10 10 0 0110 10"
                stroke="currentColor"
                stroke-linecap="round"
                stroke-width="3"
              />
            </svg>
            {{ loadingReview ? 'Posting...' : 'Post Review' }}
          </button>
        </div>
      </section>

      <aside class="card panel">
        <p class="kicker">Recent Records</p>
        <h2>Recent Reading Records</h2>
        <article v-for="session in relatedSessions" :key="session.id" class="item-row">
          <strong>{{ formatTime(session.at) }}</strong>
          <p>{{ session.minutes }} min · {{ session.note || 'No note' }}</p>
        </article>
        <p v-if="relatedSessions.length === 0" class="empty-tip">No sessions recorded for this book yet. New sessions will appear here.</p>

        <h3>Recent Quotes</h3>
        <article v-for="quote in relatedQuotes" :key="quote.id" class="item-row">
          <strong>{{ quote.position }}</strong>
          <p>{{ quote.text }}</p>
        </article>
        <p v-if="relatedQuotes.length === 0" class="empty-tip">No quotes yet. Saved key passages will appear here.</p>
      </aside>
    </main>

    <!-- Toast Notification -->
    <transition name="toast-fade">
      <aside v-if="toastText" class="toast" :class="`toast-${toastType}`">
        <svg
          v-if="toastType === 'success'"
          fill="none"
          height="16"
          viewBox="0 0 24 24"
          width="16"
        >
          <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" stroke="currentColor" stroke-linecap="round" stroke-width="2" />
        </svg>
        <svg
          v-else-if="toastType === 'error'"
          fill="none"
          height="16"
          viewBox="0 0 24 24"
          width="16"
        >
          <path d="M12 8v4m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" stroke="currentColor" stroke-linecap="round" stroke-width="2" />
        </svg>
        <svg
          v-else
          fill="none"
          height="16"
          viewBox="0 0 24 24"
          width="16"
        >
          <path d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" stroke="currentColor" stroke-linecap="round" stroke-width="2" />
        </svg>
        {{ toastText }}
      </aside>
    </transition>
  </section>
</template>

<script setup>
  import { computed, onMounted, ref, watch } from 'vue'
  import { onBeforeRouteLeave, useRoute, useRouter } from 'vue-router'
  import { useReadingStore } from '@/apps/reading-list/stores/readingList'

  const route = useRoute()
  const router = useRouter()
  const store = useReadingStore()

  const sessionMinutes = ref(20)
  const sessionNote = ref('')
  const quoteInput = ref('')
  const reviewInput = ref('')
  const reviewRating = ref(4)

  // Loading and feedback states
  const toastText = ref('')
  const toastType = ref('info') // 'info' | 'error' | 'success'
  let toastTimer = null
  const loadingSession = ref(false)
  const loadingQuote = ref(false)
  const loadingReview = ref(false)

  function showToast (message, type = 'info', duration = 3000) {
    if (toastTimer) clearTimeout(toastTimer)
    toastText.value = message
    toastType.value = type
    toastTimer = setTimeout(() => {
      toastText.value = ''
    }, duration)
  }

  const book = computed(() => store.activeBook)
  const relatedSessions = computed(() => {
    return store.sessions.filter(item => item.bookId === store.activeId).slice(0, 4)
  })
  const relatedQuotes = computed(() => {
    return store.quotes.filter(item => item.bookId === store.activeId).slice(0, 4)
  })
  const isPinned = computed(() => store.pinned.includes(store.activeId))

  const circumference = 2 * Math.PI * 50 // r=50 from SVG

  onMounted(async () => {
    await store.startSession()
    syncByRoute()
    store.setActivePane('book')
  })

  watch(
    () => route.params.id,
    () => {
      syncByRoute()
      store.setActivePane('book')
    },
  )

  onBeforeRouteLeave(to => {
    if (!String(to.path || '').startsWith('/apps/reading-list')) {
      store.endSession()
    }
  })

  function syncByRoute () {
    const bookId = String(route.params.id || '')
    if (!bookId) {
      router.replace('/apps/reading-list')
      return
    }
    store.setActive(bookId)
  }

  async function logSession () {
    if (!store.activeBook) {
      showToast('Please select a book first', 'error')
      return
    }
    loadingSession.value = true
    try {
      // Simulate a brief processing moment for feedback
      await new Promise(resolve => setTimeout(resolve, 300))
      const result = store.logSession(sessionMinutes.value, sessionNote.value)
      if (result === undefined) {
        showToast('Failed to record session. Please try again.', 'error')
        return
      }
      sessionNote.value = ''
      showToast(`${sessionMinutes.value} minute reading session recorded`, 'success')
    } finally {
      loadingSession.value = false
    }
  }

  async function addQuote () {
    const text = String(quoteInput.value || '').trim()
    if (!text) {
      showToast('Quote content cannot be empty', 'error')
      return
    }
    loadingQuote.value = true
    try {
      await new Promise(resolve => setTimeout(resolve, 300))
      const beforeCount = store.quoteCount
      store.addQuote(text)
      if (store.quoteValidationMessage) {
        showToast(store.quoteValidationMessage, 'error')
        store.quoteValidationMessage = ''
        return
      }
      if (store.quoteCount === beforeCount) {
        showToast('Failed to save quote. Please try again.', 'error')
        return
      }
      quoteInput.value = ''
      showToast('Quote saved', 'success')
    } finally {
      loadingQuote.value = false
    }
  }

  async function postReview () {
    const text = String(reviewInput.value || '').trim()
    if (!text) {
      showToast('Review content cannot be empty', 'error')
      return
    }
    loadingReview.value = true
    try {
      await new Promise(resolve => setTimeout(resolve, 300))
      const result = store.postReview(store.activeId, { rating: reviewRating.value, content: text })
      if (!result) {
        showToast('Failed to post review. Please try again.', 'error')
        return
      }
      reviewInput.value = ''
      showToast('Review posted to activity', 'success')
    } finally {
      loadingReview.value = false
    }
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

  function goHome () {
    store.setActivePane('home')
    router.push('/apps/reading-list')
  }

  function statusText (value = '') {
    if (value === 'reading') return 'Reading'
    if (value === 'paused') return 'Paused'
    if (value === 'done') return 'Done'
    if (value === 'dnf') return 'DNF'
    return 'To Read'
  }

  function statusTip (value = '') {
    if (value === 'reading') return 'Currently reading this book'
    if (value === 'paused') return 'Paused — will continue later'
    if (value === 'done') return 'Reading completed'
    if (value === 'dnf') return 'Did Not Finish'
    return 'In the reading queue, not started yet'
  }

  function priorityTip (p) {
    if (p === 1) return 'Highest Priority: Most recommended to read now'
    if (p === 2) return 'High Priority: Good fit for reading soon'
    if (p === 3) return 'Medium Priority: Can be deferred'
    return 'Low Priority: No rush'
  }

  function formatTime (ts = 0) {
    const date = new Date(ts)
    return `${date.getMonth() + 1}/${date.getDate()} ${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
  }
</script>

<style scoped>
.book-shell {
  min-height: 100%;
  padding: 16px;
  color: #3f342d;
  background: linear-gradient(180deg, #efe7db 0%, #f8f2e8 100%);
  font-family: 'Avenir Next', 'Trebuchet MS', sans-serif;
}

.card {
  border: 1px solid rgba(63, 52, 45, 0.12);
  border-radius: 20px;
  background: rgba(255, 251, 245, 0.9);
  box-shadow: 0 16px 38px rgba(64, 44, 26, 0.11);
}

.head {
  padding: 14px;
  display: flex;
  justify-content: space-between;
  gap: 10px;
  align-items: flex-start;
  position: relative;
  overflow: hidden;
}
/* Decorative header top bar */
.head::before {
  content: '';
  position: absolute;
  top: 0; left: 0; right: 0;
  height: 3px;
  background: linear-gradient(90deg, #b8860b 0%, #d4a84b 40%, #e8c87a 70%, #d4a84b 100%);
}

.head h1,
.panel h2,
.panel h3 {
  margin: 6px 0 0;
  font-family: 'Iowan Old Style', 'Palatino Linotype', serif;
}

.head p,
.item-row p {
  margin: 8px 0 0;
  line-height: 1.55;
}

.kicker {
  margin: 0;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  font-size: 11px;
  color: #a07850;
}

.head-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.layout {
  margin-top: 10px;
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) minmax(260px, 0.75fr);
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

.fact-grid {
  margin-top: 10px;
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
}

.progress-card {
  grid-column: 1 / -1;
  border: 1px solid rgba(139, 101, 68, 0.09);
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.88);
  padding: 14px;
  display: flex;
  align-items: center;
  gap: 20px;
  position: relative;
  overflow: hidden;
  transition: all 0.18s ease;
}
.progress-card::before {
  content: '';
  position: absolute;
  top: 0; left: 0; right: 0;
  height: 3px;
  background: linear-gradient(90deg, #b8860b, #d4a84b, #e8c87a);
  opacity: 0;
  transition: opacity 0.2s;
}
/* Shimmer sweep on hover */
.progress-card::after {
  content: '';
  position: absolute;
  top: 0; left: -100%;
  width: 50%;
  height: 100%;
  background: linear-gradient(90deg, transparent, rgba(255,255,255,0.35), transparent);
  transition: left 0.5s ease;
}
.progress-card:hover {
  background: rgba(255, 255, 255, 0.97);
  box-shadow: 0 6px 20px rgba(90, 60, 30, 0.12);
}
.progress-card:hover::before {
  opacity: 1;
}
.progress-card:hover::after {
  left: 150%;
}

.progress-ring-wrap {
  flex-shrink: 0;
  width: 120px;
  height: 120px;
  position: relative;
}

.progress-ring {
  width: 120px;
  height: 120px;
  transform: rotate(-90deg);
  filter: drop-shadow(0 2px 6px rgba(184,134,11,0.25));
}

.ring-glow {
  fill: none;
  stroke: rgba(184, 134, 11, 0.08);
  stroke-width: 14;
}

.ring-bg {
  fill: none;
  stroke: rgba(139, 101, 68, 0.1);
  stroke-width: 10;
}

.ring-fill {
  fill: none;
  stroke: url(#gold-gradient);
  stroke-width: 10;
  stroke-linecap: round;
  stroke-dasharray: 314;
  transition: stroke-dashoffset 0.6s cubic-bezier(0.34, 1.15, 0.64, 1);
}

.ring-center {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}

.ring-center strong {
  font-size: 22px;
  font-weight: 700;
  color: #2d1f14;
}

.ring-center small {
  font-size: 11px;
  color: #9a8070;
  font-weight: 600;
}

.progress-detail {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.detail-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 4px 0;
  border-bottom: 1px solid rgba(139, 101, 68, 0.06);
}
.detail-row:last-child {
  border-bottom: none;
}

.detail-row span {
  font-size: 12px;
  color: #7a6050;
  font-weight: 600;
}

.detail-row strong {
  font-size: 13px;
  color: #2d1f14;
  font-weight: 700;
}

.priority-tag {
  display: inline-block;
  padding: 2px 8px;
  border-radius: 6px;
  background: rgba(184, 134, 11, 0.12);
  color: #8a6020;
  font-size: 12px !important;
  border: 1px solid rgba(184, 134, 11, 0.2);
}

.status-badge {
  display: inline-block;
  padding: 3px 10px;
  border-radius: 999px;
  font-size: 13px;
  font-weight: 700;
}
.status-badge.reading {
  background: rgba(74, 140, 80, 0.12);
  color: #3a7a3a;
  border: 1px solid rgba(74, 140, 80, 0.25);
}
.status-badge.paused {
  background: rgba(184, 134, 11, 0.12);
  color: #8a6020;
  border: 1px solid rgba(184, 134, 11, 0.25);
}
.status-badge.done {
  background: rgba(74, 100, 180, 0.12);
  color: #3a5a8a;
  border: 1px solid rgba(74, 100, 180, 0.25);
}
.status-badge.dnf {
  background: rgba(160, 80, 80, 0.12);
  color: #8a3a3a;
  border: 1px solid rgba(160, 80, 80, 0.25);
}
.status-badge.todo {
  background: rgba(139, 101, 68, 0.1);
  color: #6a4a38;
  border: 1px solid rgba(139, 101, 68, 0.2);
}

.fact-grid article {
  border: 1px solid rgba(139, 101, 68, 0.09);
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.88);
  padding: 10px 12px;
  position: relative;
  overflow: hidden;
  transition: all 0.15s ease;
}
.fact-grid article::before {
  content: '';
  position: absolute;
  top: 0; left: 0; right: 0;
  height: 2px;
  background: linear-gradient(90deg, #b8860b, #d4a84b);
  opacity: 0;
  transition: opacity 0.15s;
}
.fact-grid article:hover {
  background: rgba(255, 255, 255, 0.97);
  box-shadow: 0 2px 10px rgba(90, 60, 30, 0.07);
}
.fact-grid article:hover::before {
  opacity: 0.6;
}

.fact-grid span {
  font-size: 12px;
  color: #6a5244;
  font-weight: 600;
}

.fact-grid strong {
  display: block;
  margin-top: 5px;
  color: #2d1f14;
  font-size: 15px;
}

.field {
  margin-top: 10px;
  display: grid;
  gap: 4px;
}

.field span {
  font-size: 12px;
  opacity: 0.72;
}

textarea,
input,
select {
  width: 100%;
  border: 1px solid rgba(63, 52, 45, 0.15);
  border-radius: 10px;
  padding: 8px 10px;
  background: rgba(255, 255, 255, 0.82);
  color: inherit;
  font: inherit;
}

.status-actions,
.row {
  margin-top: 10px;
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.item-row {
  margin-top: 8px;
  border: 1px solid rgba(139, 101, 68, 0.1);
  border-radius: 12px;
  padding: 10px 12px;
  background: rgba(255, 255, 255, 0.88);
  transition: all 0.18s cubic-bezier(0.34, 1.1, 0.64, 1);
  position: relative;
}
.item-row::before {
  content: '';
  position: absolute;
  left: 0; top: 0; bottom: 0;
  width: 3px;
  background: linear-gradient(to bottom, #d4a84b, #b8860b);
  opacity: 0;
  transition: opacity 0.18s;
  border-radius: 3px 0 0 3px;
}
.item-row:hover {
  background: rgba(255, 255, 255, 0.97);
  border-color: rgba(184, 134, 11, 0.25);
  box-shadow: 0 4px 14px rgba(90, 60, 30, 0.09);
  transform: translateX(3px);
}
.item-row:hover::before {
  opacity: 1;
}

.item-row strong {
  display: block;
}

.empty-tip {
  margin: 10px 0 0;
  border: 1px dashed rgba(139, 101, 68, 0.25);
  border-radius: 14px;
  padding: 16px 14px;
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
  font-size: 24px;
  margin-bottom: 6px;
  opacity: 0.7;
}

.ghost-btn,
.solid-btn {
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

.action-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  border-radius: 999px;
  border: 1px solid rgba(139, 101, 68, 0.15);
  padding: 7px 14px;
  background: rgba(255, 255, 255, 0.88);
  color: #5a4030;
  cursor: pointer;
  font: inherit;
  font-weight: 600;
  font-size: 13px;
  transition: all 0.18s cubic-bezier(0.34, 1.15, 0.64, 1);
  min-height: 40px;
  position: relative;
  overflow: hidden;
}
.action-btn svg {
  width: 14px;
  height: 14px;
  flex-shrink: 0;
}
.action-btn:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(90, 60, 30, 0.12);
}
.action-btn:active {
  transform: translateY(0px) scale(0.97);
  box-shadow: 0 1px 4px rgba(90, 60, 30, 0.1);
}
.action-btn:focus-visible {
  outline: 2px solid #b8860b;
  outline-offset: 2px;
  box-shadow: 0 0 0 4px rgba(184, 134, 11, 0.2);
}
.action-btn.reading:hover {
  background: rgba(74, 140, 80, 0.12);
  border-color: rgba(74, 140, 80, 0.3);
  color: #3a7a3a;
}
.action-btn.done:hover {
  background: rgba(74, 100, 180, 0.12);
  border-color: rgba(74, 100, 180, 0.3);
  color: #3a5a8a;
}
.action-btn.dnf:hover {
  background: rgba(160, 80, 80, 0.12);
  border-color: rgba(160, 80, 80, 0.3);
  color: #8a3a3a;
}
.action-btn.pin:hover {
  background: rgba(184, 134, 11, 0.12);
  border-color: rgba(184, 134, 11, 0.3);
  color: #8a6020;
}
.action-btn.pin.active {
  background: rgba(184, 134, 11, 0.15);
  border-color: rgba(184, 134, 11, 0.35);
  color: #8a6020;
}

.ghost-btn:hover {
  background: rgba(255, 252, 248, 0.98);
  border-color: rgba(139, 101, 68, 0.4);
  box-shadow: 0 4px 12px rgba(90, 60, 30, 0.1);
  transform: translateY(-1px);
}
.ghost-btn:active {
  transform: translateY(0px) scale(0.97);
}
.ghost-btn:focus-visible {
  outline: 2px solid #b8860b;
  outline-offset: 2px;
  box-shadow: 0 0 0 4px rgba(184, 134, 11, 0.2);
}

.solid-btn {
  border-color: transparent;
  background: linear-gradient(135deg, #b8860b 0%, #d4a84b 100%);
  color: #fff;
  box-shadow: 0 4px 14px rgba(184, 134, 11, 0.28);
  position: relative;
  overflow: hidden;
}
.solid-btn::before {
  content: '';
  position: absolute;
  top: 0; left: -100%;
  width: 50%;
  height: 100%;
  background: linear-gradient(90deg, transparent, rgba(255,255,255,0.28), transparent);
  transition: left 0.4s ease;
}
.solid-btn:hover {
  background: linear-gradient(135deg, #c9941c 0%, #e0b858 100%);
  box-shadow: 0 6px 22px rgba(184, 134, 11, 0.35);
  transform: translateY(-2px);
}
.solid-btn:hover::before {
  left: 150%;
}
.solid-btn:active {
  transform: translateY(0px) scale(0.97);
}
.solid-btn:focus-visible {
  outline: 2px solid #b8860b;
  outline-offset: 2px;
  box-shadow: 0 0 0 5px rgba(184, 134, 11, 0.25);
}

@media (max-width: 1100px) {
  .layout {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 760px) {
  .book-shell {
    padding: 12px;
  }

  .head,
  .fact-grid {
    grid-template-columns: 1fr;
    display: grid;
  }
}

/* Toast Notification */
.toast {
  position: fixed;
  bottom: 24px;
  left: 50%;
  transform: translateX(-50%);
  padding: 12px 20px;
  border-radius: 10px;
  font-size: 14px;
  font-weight: 500;
  display: flex;
  align-items: center;
  gap: 8px;
  z-index: 9999;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.12);
}
.toast svg {
  flex-shrink: 0;
}
.toast-info {
  background: linear-gradient(135deg, #b8860b, #d4a84b);
  color: white;
  box-shadow: 0 4px 16px rgba(184, 134, 11, 0.35);
}
.toast-success {
  background: linear-gradient(135deg, #3a7a3a, #5a9a5a);
  color: white;
  box-shadow: 0 4px 16px rgba(58, 122, 58, 0.35);
}
.toast-error {
  background: linear-gradient(135deg, #8a3a3a, #b05050);
  color: white;
  box-shadow: 0 4px 16px rgba(138, 58, 58, 0.35);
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

/* Loading spinner */
.btn-spinner {
  width: 16px;
  height: 16px;
  flex-shrink: 0;
}
.spinner-track {
  opacity: 0.3;
}
.spinner-arc {
  transform-origin: center;
  animation: spin-arc 0.8s linear infinite;
}
@keyframes spin-arc {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

.solid-btn:disabled,
.ghost-btn:disabled,
textarea:disabled,
input:disabled,
select:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}
.solid-btn.btn-loading {
  position: relative;
}

/* Rating label */
.rating-label {
  display: flex;
  align-items: center;
  gap: 6px;
}
.rating-label span {
  font-size: 12px;
  opacity: 0.72;
}
.rating-label select {
  border: 1px solid rgba(63, 52, 45, 0.15);
  border-radius: 10px;
  padding: 8px 10px;
  background: rgba(255, 255, 255, 0.82);
  color: inherit;
  font: inherit;
  min-height: 44px;
}
</style>
