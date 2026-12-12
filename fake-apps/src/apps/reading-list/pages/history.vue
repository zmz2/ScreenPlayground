<template>
  <section class="history-shell" data-testid="reading-history-shell">
    <header class="head card">
      <div>
        <p class="kicker">Reading Records</p>
        <h1>Where to Pick Up</h1>
        <p>Key progress is logged here by time, helping you quickly get back into your reading rhythm.</p>
      </div>
      <div class="head-actions">
        <button class="solid-btn" data-testid="reading-restore-latest" type="button" @click="restoreLatest">Continue Last Position</button>
        <button class="ghost-btn" type="button" @click="goHome">Back to Shelf</button>
      </div>
    </header>

    <section class="stats card">
      <article>
        <span>Reading Records</span>
        <strong data-testid="reading-history-count">{{ historyCount }}</strong>
      </article>
      <article>
        <span>Last Action</span>
        <strong>{{ latestActionSummary }}</strong>
      </article>
      <article>
        <span>Resume Count</span>
        <strong>{{ store.restoredCount }}</strong>
      </article>
    </section>

    <section class="list card">
      <article v-for="entry in historyEntries" :key="entry.id" class="row">
        <div class="row-icon">
          <svg fill="none" viewBox="0 0 24 24">
            <rect
              height="18"
              rx="3"
              stroke="currentColor"
              stroke-width="1.5"
              width="18"
              x="3"
              y="3"
            />
            <path d="M8 12h8M8 8h5M8 16h3" stroke="currentColor" stroke-linecap="round" stroke-width="1.5" />
          </svg>
        </div>
        <div class="row-body">
          <div class="row-head">
            <strong>{{ entry.title }}</strong>
            <span>{{ entry.createdAt }}</span>
          </div>
          <p>{{ entry.detail }}</p>
          <div class="row-meta">
            <small class="pane-tag">{{ paneLabel(entry.pane) }}</small>
            <button class="restore-btn" type="button" @click="restore(entry.id)">
              <svg fill="none" viewBox="0 0 20 20"><path d="M10 4v12M4 10h12" stroke="currentColor" stroke-linecap="round" stroke-width="2" /></svg>
              Continue Reading
            </button>
          </div>
        </div>
      </article>
      <p v-if="historyEntries.length === 0" class="empty-tip">No reading records yet. New sessions or quotes will be logged here automatically.</p>
    </section>
  </section>
</template>

<script setup>
  import { computed, onMounted } from 'vue'
  import { onBeforeRouteLeave, useRouter } from 'vue-router'
  import { useReadingStore } from '@/apps/reading-list/stores/readingList'

  const router = useRouter()
  const store = useReadingStore()

  const historyEntries = computed(() => store.actionHistory.slice(0, 12))
  const historyCount = computed(() => store.historyCount)
  const latestActionSummary = computed(() => store.actionHistory[0]?.title || 'No records yet')

  onMounted(async () => {
    await store.startSession()
    store.setActivePane('history')
  })

  onBeforeRouteLeave(to => {
    if (!String(to.path || '').startsWith('/apps/reading-list')) {
      store.endSession()
    }
  })

  function restoreLatest () {
    const pane = store.restoreLatestAction()
    navigateByPane(pane)
  }

  function restore (historyId = '') {
    const pane = store.restoreAction(historyId)
    navigateByPane(pane)
  }

  function navigateByPane (pane = 'home') {
    if (pane === 'book' && store.activeId) {
      store.setActivePane('book')
      router.push(`/apps/reading-list/book/${store.activeId}`)
      return
    }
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
    store.setActivePane('home')
    router.push('/apps/reading-list')
  }

  function paneLabel (pane = '') {
    if (pane === 'book') return 'Book Detail'
    if (pane === 'sessions') return 'Notes & Progress'
    if (pane === 'feed') return 'Friend Activity'
    if (pane === 'history') return 'Recent Changes'
    return 'Shelf Home'
  }

  function goHome () {
    store.setActivePane('home')
    router.push('/apps/reading-list')
  }
</script>

<style scoped>
.history-shell {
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
.stats,
.list {
  padding: 14px;
}

.head {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  align-items: flex-start;
}

.head h1 {
  margin: 6px 0 0;
  font-family: 'PingFang SC', 'Hiragino Sans GB', serif;
  font-size: 1.3rem;
  font-weight: 700;
  color: #2d1f14;
}

.head p,
.row p {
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
  grid-template-columns: repeat(3, minmax(0, 1fr));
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

.list {
  margin-top: 10px;
  display: grid;
  gap: 8px;
}

.row {
  border: 1px solid rgba(139, 101, 68, 0.1);
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.88);
  padding: 12px 14px;
  transition: all 0.15s ease;
  display: flex;
  align-items: flex-start;
  gap: 12px;
  position: relative;
  overflow: hidden;
}
.row::before {
  content: '';
  position: absolute;
  left: 0; top: 0; bottom: 0;
  width: 3px;
  background: linear-gradient(to bottom, #b8860b, #d4a84b);
  opacity: 0;
  transition: opacity 0.2s;
}
.row:hover {
  background: rgba(255, 255, 255, 0.97);
  border-color: rgba(184, 134, 11, 0.22);
  box-shadow: 0 3px 10px rgba(90, 60, 30, 0.08);
  transform: translateX(3px);
}
.row:hover::before {
  opacity: 1;
}

.row-head,
.row-meta {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  align-items: flex-start;
}

.row-head strong {
  display: block;
  color: #2d1f14;
  font-size: 14px;
}

.row-head span,
.row-meta small {
  font-size: 12px;
  color: #7a6050;
}

.row-icon {
  flex-shrink: 0;
  width: 36px;
  height: 36px;
  border-radius: 10px;
  background: rgba(184, 134, 11, 0.1);
  display: flex;
  align-items: center;
  justify-content: center;
  color: #8a6020;
  transition: all 0.18s ease;
}
.row-icon svg {
  width: 18px;
  height: 18px;
}
.row:hover .row-icon {
  background: rgba(184, 134, 11, 0.18);
}

.row-body {
  flex: 1;
  min-width: 0;
}

.row-body .row-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 8px;
}

.pane-tag {
  display: inline-block;
  padding: 2px 8px;
  border-radius: 6px;
  background: rgba(139, 101, 68, 0.1);
  color: #6a4a38;
  font-size: 11px !important;
  font-weight: 600;
  border: 1px solid rgba(139, 101, 68, 0.15);
}

.restore-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  border: 1px solid rgba(184, 134, 11, 0.25);
  border-radius: 999px;
  padding: 4px 12px;
  background: rgba(255, 255, 255, 0.9);
  color: #8a6020;
  cursor: pointer;
  font: inherit;
  font-weight: 600;
  font-size: 12px;
  transition: all 0.15s ease;
  min-height: 36px;
}
.restore-btn svg {
  width: 14px;
  height: 14px;
}
.restore-btn:hover {
  background: rgba(184, 134, 11, 0.12);
  border-color: rgba(184, 134, 11, 0.4);
  transform: translateY(-1px);
  box-shadow: 0 3px 8px rgba(90, 60, 30, 0.1);
}

.ghost-btn,
.solid-btn,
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

.solid-btn {
  border-color: transparent;
  background: linear-gradient(135deg, #b8860b 0%, #d4a84b 100%);
  color: #fff;
  box-shadow: 0 4px 14px rgba(184, 134, 11, 0.28);
}
.solid-btn:hover {
  background: linear-gradient(135deg, #c9941c 0%, #e0b858 100%);
  box-shadow: 0 6px 22px rgba(184, 134, 11, 0.35);
  transform: translateY(-2px);
}
.solid-btn:focus-visible {
  outline: 2px solid #b8860b;
  outline-offset: 2px;
  box-shadow: 0 0 0 5px rgba(184, 134, 11, 0.25);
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

@media (max-width: 760px) {
  .history-shell {
    padding: 12px;
  }

  .head,
  .stats,
  .row-head,
  .row-meta {
    display: grid;
    grid-template-columns: 1fr;
  }
}
</style>
