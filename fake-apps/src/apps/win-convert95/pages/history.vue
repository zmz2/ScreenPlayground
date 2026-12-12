<template>
  <div class="win95-sub-page">
    <header class="win95-sub-header">
      <button class="win95-back-btn" type="button" @click="$router.push('/apps/win-convert95')">← Back to Convert</button>
      <h1>Conversion History</h1>
      <span>{{ store.history.length }} entries</span>
    </header>

    <main class="win95-sub-content">
      <div v-if="store.history.length === 0" class="history-empty">
        <p>No history yet. Conversions will be saved here.</p>
      </div>

      <div v-else class="history-list">
        <article
          v-for="entry in store.history"
          :key="entry.id"
          class="history-entry"
          @click="restoreEntry(entry)"
        >
          <div class="history-entry-main">
            <span class="history-from">{{ entry.from }}</span>
            <span class="history-arrow">→</span>
            <span class="history-to">{{ entry.to }}</span>
          </div>
          <div class="history-entry-time">{{ entry.createdAt || entry.time }}</div>
        </article>
      </div>

      <div v-if="store.actionHistory.length > 0" class="action-history-section">
        <h3>Action History</h3>
        <div class="action-list">
          <article
            v-for="action in store.actionHistory.slice(0, 10)"
            :key="action.id"
            class="action-entry"
          >
            <span class="action-reason">{{ action.reason }}</span>
            <span class="action-title">{{ action.title }}</span>
            <span class="action-time">{{ action.createdAt }}</span>
          </article>
        </div>
      </div>
    </main>
  </div>
</template>

<script setup>
  import { onMounted } from 'vue'
  import { useRouter } from 'vue-router'
  import { useWinConvert95Store } from '@/apps/win-convert95/stores/winConvert95'

  const store = useWinConvert95Store()
  const router = useRouter()

  onMounted(async () => {
    if (!store.ready) {
      await store.startSession()
    }
  })

  function restoreEntry (entry) {
    const ok = store.restoreAction(entry.id)
    if (ok) {
      router.push('/apps/win-convert95')
    }
  }
</script>

<style scoped>
.win95-sub-page {
  min-height: 100vh;
  background: #c0c0c0;
  font-family: 'MS Sans Serif', 'Segoe UI', sans-serif;
}

.win95-sub-header {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 8px 12px;
  background: #c0c0c0;
  border-bottom: 2px solid #808080;
}

.win95-back-btn {
  padding: 4px 10px;
  border: 1px solid #000;
  border-top-color: #fff;
  border-left-color: #fff;
  border-right-color: #5a5a5a;
  border-bottom-color: #5a5a5a;
  background: #c0c0c0;
  color: #111;
  font: inherit;
  font-weight: 600;
  cursor: pointer;
  font-size: 12px;
}

.win95-back-btn:hover {
  background: #d4d0c8;
}

.win95-sub-header h1 {
  margin: 0;
  font-size: 14px;
  color: #000;
  flex: 1;
}

.win95-sub-header span {
  font-size: 12px;
  color: #3f4f73;
}

.win95-sub-content {
  padding: 12px;
  max-width: 900px;
  margin: 0 auto;
}

.history-empty {
  padding: 20px;
  text-align: center;
  color: #3f4f73;
  border: 1px dashed #8d8d8d;
  background: rgba(255, 255, 255, 0.3);
}

.history-list {
  display: grid;
  gap: 4px;
  max-height: 400px;
  overflow: auto;
}

.history-entry {
  display: flex;
  gap: 8px;
  align-items: center;
  padding: 8px 10px;
  background: #fff;
  border: 1px solid #111;
  cursor: pointer;
  font-size: 13px;
}

.history-entry:hover {
  background: #e8f0ff;
}

.history-entry-main {
  display: flex;
  gap: 8px;
  align-items: center;
  flex: 1;
}

.history-arrow {
  color: #000080;
  font-weight: 700;
}

.history-entry-time {
  font-size: 11px;
  color: #666;
  flex-shrink: 0;
}

.action-history-section {
  margin-top: 16px;
}

.action-history-section h3 {
  margin: 0 0 10px;
  font-size: 14px;
  background: #000080;
  color: #fff;
  padding: 4px 8px;
}

.action-list {
  display: grid;
  gap: 4px;
  max-height: 300px;
  overflow: auto;
}

.action-entry {
  display: flex;
  gap: 8px;
  align-items: center;
  padding: 6px 10px;
  background: rgba(255, 255, 255, 0.5);
  border: 1px solid #8d8d8d;
  font-size: 12px;
}

.action-reason {
  padding: 2px 6px;
  background: #c0c0c0;
  border: 1px solid #666;
  flex-shrink: 0;
}

.action-title {
  flex: 1;
  color: #2c3b66;
}

.action-time {
  color: #666;
  font-size: 11px;
  flex-shrink: 0;
}
</style>
