<template>
  <section class="feed-shell" data-testid="reading-feed-shell">
    <header class="head card">
      <div>
        <p class="kicker">Friend Activity</p>
        <h1>Reading Activity & Interactions</h1>
        <p>Updates from reviews and quotes are continuously aggregated here.</p>
      </div>
      <div class="head-actions">
        <button class="ghost-btn" type="button" @click="refreshFeed">Refresh</button>
        <button class="ghost-btn" data-testid="reading-feed-open-sessions" type="button" @click="goSessions">Notes & Progress</button>
        <button class="ghost-btn" type="button" @click="goHome">Back to Shelf</button>
      </div>
    </header>

    <section class="stats card">
      <article>
        <span>Total Activity</span>
        <strong data-testid="reading-feed-count">{{ store.feedCount }}</strong>
      </article>
      <article>
        <span>Following</span>
        <strong>{{ store.followingUserIds.length }}</strong>
      </article>
      <article>
        <span>Views</span>
        <strong>{{ store.feedViewedCount }}</strong>
      </article>
    </section>

    <main class="layout">
      <section class="card panel">
        <div class="panel-head">
          <div>
            <p class="kicker">Timeline</p>
            <h2>Recent Activity</h2>
          </div>
          <button class="text-btn" type="button" @click="goBook">Back to Current Book</button>
        </div>
        <div class="list">
          <article
            v-for="(item, index) in store.feedStream"
            :key="item.id"
            class="row"
            :class="{ 'first-row': index === 0 }"
            :data-testid="index === 0 ? 'reading-feed-first' : undefined"
          >
            <div class="row-avatar">{{ item.userName.charAt(0) }}</div>
            <div class="row-body">
              <div class="row-head">
                <strong>{{ item.userName }}</strong>
                <div class="rating-stars">
                  <svg v-for="s in 5" :key="s" :class="{ filled: s <= item.rating }" viewBox="0 0 16 16">
                    <path d="M8 1l1.8 3.6 4 .6-2.9 2.8.7 4L8 9.3l-3.6 1.9.7-4L2.2 5.2l4-.6L8 1z" fill="currentColor" />
                  </svg>
                  <span>{{ item.rating }} stars</span>
                </div>
              </div>
              <p class="book-title">{{ item.bookTitle }}</p>
              <p class="feed-text">{{ item.text }}</p>
              <small>{{ formatTime(item.at) }}</small>
            </div>
          </article>
          <p v-if="store.feedStream.length === 0" class="empty-tip">No activity yet. Published reviews will appear here.</p>
        </div>
      </section>

      <aside class="card panel side">
        <p class="kicker">Following Status</p>
        <h2>Reading With</h2>
        <div class="tags">
          <span v-for="item in store.followingUserIds" :key="item" class="tag">{{ item }}</span>
          <span v-if="store.followingUserIds.length === 0" class="tag empty">Not following anyone yet</span>
        </div>

        <article class="tip">
          <strong>Quick Tip</strong>
          <p>Activity continuously syncs ratings and reviews. Update reading progress on the book detail page.</p>
        </article>
      </aside>
    </main>
  </section>
</template>

<script setup>
  import { onMounted } from 'vue'
  import { onBeforeRouteLeave, useRouter } from 'vue-router'
  import { useReadingStore } from '@/apps/reading-list/stores/readingList'

  const router = useRouter()
  const store = useReadingStore()

  onMounted(async () => {
    await store.startSession()
    store.setActivePane('feed')
    store.viewFeed()
  })

  onBeforeRouteLeave(to => {
    if (!String(to.path || '').startsWith('/apps/reading-list')) {
      store.endSession()
    }
  })

  function refreshFeed () {
    store.viewFeed()
  }

  function goHome () {
    store.setActivePane('home')
    router.push('/apps/reading-list')
  }

  function goSessions () {
    store.setActivePane('sessions')
    router.push('/apps/reading-list/sessions')
  }

  function goBook () {
    if (!store.activeId) {
      goHome()
      return
    }
    store.setActivePane('book')
    router.push(`/apps/reading-list/book/${store.activeId}`)
  }

  function formatTime (ts = 0) {
    const date = new Date(ts)
    return `${date.getMonth() + 1}/${date.getDate()} ${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
  }
</script>

<style scoped>
.feed-shell {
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
  font-size: 1.2rem;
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

.layout {
  margin-top: 10px;
  display: grid;
  grid-template-columns: minmax(0, 1.25fr) minmax(260px, 0.75fr);
  gap: 10px;
}

.panel {
  padding: 12px;
}

.panel-head {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  align-items: flex-start;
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
.row.first-row {
  background: rgba(255, 252, 248, 0.97);
  border-color: rgba(184, 134, 11, 0.2);
}

.row-head {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  align-items: center;
}

.row-avatar {
  flex-shrink: 0;
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: linear-gradient(135deg, #b8860b, #d4a84b);
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 700;
  font-size: 16px;
  box-shadow: 0 2px 8px rgba(184, 134, 11, 0.25);
}

.row-body {
  flex: 1;
  min-width: 0;
}

.book-title {
  font-weight: 600;
  color: #2d1f14;
}

.feed-text {
  margin-top: 4px;
  color: #5a4030;
  font-size: 13px;
}

.row small {
  display: block;
  margin-top: 6px;
  font-size: 12px;
  color: #7a6050;
}

.rating-stars {
  display: flex;
  align-items: center;
  gap: 1px;
}
.rating-stars svg {
  width: 12px;
  height: 12px;
  color: #d4c4a8;
}
.rating-stars svg.filled {
  color: #d4a84b;
}
.rating-stars span {
  margin-left: 4px;
  font-size: 11px;
  color: #9a8070;
  font-weight: 600;
}

.tags {
  margin-top: 10px;
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.tag {
  border: 1px solid rgba(139, 101, 68, 0.14);
  border-radius: 999px;
  padding: 6px 12px;
  background: rgba(255, 255, 255, 0.88);
  font-size: 12px;
  font-weight: 600;
  color: #5a4030;
  transition: all 0.15s;
}
.tag:hover {
  border-color: rgba(184, 134, 11, 0.3);
  background: rgba(255, 255, 255, 0.97);
}
.tag:focus-visible {
  outline: 2px solid #b8860b;
  outline-offset: 2px;
  box-shadow: 0 0 0 4px rgba(184, 134, 11, 0.15);
}

.tip {
  margin-top: 12px;
  border: 1px solid rgba(139, 101, 68, 0.1);
  border-left: 3px solid #b8860b;
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.88);
  padding: 12px;
}

.tip strong {
  display: block;
  color: #2d1f14;
}

.tip p,
.empty-tip {
  margin: 6px 0 0;
  color: #5a4030;
  font-size: 13px;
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

@media (max-width: 960px) {
  .layout {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 760px) {
  .feed-shell {
    padding: 12px;
  }

  .head,
  .stats,
  .row-head {
    display: grid;
    grid-template-columns: 1fr;
  }
}
</style>
