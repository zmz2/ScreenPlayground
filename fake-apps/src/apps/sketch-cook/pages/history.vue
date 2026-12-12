<template>
  <section class="history-shell" data-testid="sketch-history-shell">
    <header class="top-bar panel">
      <button class="ghost-btn" type="button" @click="goHome">Back to Recipes</button>
      <button class="ghost-btn" type="button" @click="goGrocery">Go to Grocery</button>
      <div class="meta-row">
        <span data-testid="sketch-history-count">{{ store.historyCount }} entries</span>
        <span>Cooking records: {{ store.reviewCount }}</span>
      </div>
    </header>

    <main class="history-layout">
      <section class="history-board">
        <article v-for="entry in store.actionHistory" :key="entry.id" class="history-card">
          <div class="history-main">
            <p class="eyebrow">{{ entry.reason || 'kitchen note' }}</p>
            <h2>{{ entry.title }}</h2>
            <p>{{ entry.detail }}</p>
            <div class="summary-line">
              <small>Recipe: {{ entry.summary?.recipeTitle || 'Not selected' }}</small>
              <small>Grocery: {{ entry.summary?.groceryCount || 0 }} items</small>
              <small>Review: {{ entry.summary?.reviewCount || 0 }} items</small>
            </div>
            <small>{{ entry.createdAt }}</small>
          </div>
          <button class="ink-btn" type="button" @click="restoreEntry(entry.id)">Continue from this</button>
        </article>

        <article v-if="store.actionHistory.length === 0" class="empty-card">
          <h2>Nothing recorded yet</h2>
          <p>After cooking, shopping, or wrapping up, your recent activity will appear here.</p>
        </article>
      </section>
    </main>
  </section>
</template>

<script setup>
  import { onMounted } from 'vue'
  import { onBeforeRouteLeave, useRouter } from 'vue-router'
  import { useSketchCookStore } from '@/apps/sketch-cook/stores/sketchCook'

  const router = useRouter()
  const store = useSketchCookStore()

  onMounted(async () => {
    await store.startSession()
    store.markHistoryViewed()
  })

  onBeforeRouteLeave(to => {
    if (!String(to.path || '').startsWith('/apps/sketch-cook')) {
      store.endSession()
    }
  })

  function goHome () {
    router.push('/apps/sketch-cook')
  }

  function goGrocery () {
    router.push('/apps/sketch-cook/grocery')
  }

  function restoreEntry (snapshotId = '') {
    const route = store.restoreAction(snapshotId)
    router.push(route || '/apps/sketch-cook')
  }
</script>

<style scoped>
.history-shell {
  min-height: 100vh;
  padding: 22px 18px 32px;
  color: #31251d;
  font-family: 'Trebuchet MS', 'Avenir Next', 'Gill Sans', sans-serif;
  background:
    radial-gradient(circle at 10% 10%, rgba(245, 222, 184, 0.4), transparent 28%),
    radial-gradient(circle at 84% 18%, rgba(206, 228, 199, 0.26), transparent 30%),
    linear-gradient(180deg, #f7ecdd 0%, #ece0cf 100%);
}

.panel {
  border-radius: 20px;
  border: 1px solid rgba(78, 55, 40, 0.16);
  background: rgba(255, 252, 246, 0.86);
  box-shadow: 0 18px 38px rgba(87, 60, 38, 0.1);
}

.top-bar {
  display: grid;
  grid-template-columns: auto auto 1fr;
  gap: 8px;
  align-items: center;
  padding: 12px;
  margin-bottom: 12px;
}

.meta-row {
  display: flex;
  gap: 8px;
  justify-content: flex-end;
  flex-wrap: wrap;
}

.meta-row span {
  padding: 7px 12px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.7);
  font-size: 0.92rem;
}

.history-layout {
  display: grid;
  gap: 12px;
}

.history-board {
  display: grid;
  gap: 10px;
}

.history-card,
.empty-card {
  display: grid;
  gap: 10px;
  border-radius: 18px;
  border: 1px solid rgba(78, 55, 40, 0.16);
  background: rgba(255, 252, 246, 0.86);
  box-shadow: 0 16px 32px rgba(87, 60, 38, 0.1);
  padding: 14px;
}

.eyebrow {
  margin: 0;
  font-size: 11px;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  opacity: 0.72;
}

h2 {
  margin: 0;
  font-family: 'Iowan Old Style', 'Palatino Linotype', serif;
}

.history-main p,
.history-main small,
.empty-card p {
  margin: 0;
  line-height: 1.6;
}

.summary-line {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  color: #5f4b3c;
}

.ink-btn,
.ghost-btn {
  border: 1px solid rgba(78, 55, 40, 0.16);
  border-radius: 999px;
  padding: 10px 14px;
  font: inherit;
  color: inherit;
  cursor: pointer;
  background: rgba(255, 255, 255, 0.84);
}

.ghost-btn {
  background: rgba(255, 255, 255, 0.66);
}

@media (max-width: 900px) {
  .top-bar {
    grid-template-columns: 1fr;
  }

  .meta-row {
    justify-content: flex-start;
  }
}

@media (max-width: 760px) {
  .history-shell {
    padding: 16px 12px 24px;
  }
}
</style>
