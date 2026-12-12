<template>
  <section class="insight-shell">
    <header class="insight-hero">
      <div>
        <div class="location-badge">
          <span class="location-dot" />
          <span>Review Process</span>
        </div>
        <p class="eyebrow">Monthly Review</p>
        <h1>Monthly Insights</h1>
        <p>{{ store.scenario.reviewNote }}</p>
      </div>
      <button class="hero-btn" @click="router.push('/apps/budget')">Back to Recording</button>
    </header>

    <section class="insight-grid">
      <article class="insight-card summary-card">
        <span>Monthly Net Change</span>
        <strong :class="store.monthDelta >= 0 ? 'tone-good' : 'tone-bad'">¥{{ store.monthDelta.toFixed(0) }}</strong>
        <small>{{ store.monthDelta >= 0 ? 'Carryover still possible this month' : 'Need to reduce non-essential spending first' }}</small>
      </article>
      <article class="insight-card summary-card">
        <span>Bills Due</span>
        <strong>{{ store.plannedBillsDueCount }} items</strong>
        <small>{{ store.nextDueBill ? `${store.nextDueBill.name} · Day ${store.nextDueBill.dueDay}` : 'No bill pressure' }}</small>
      </article>
      <article class="insight-card summary-card">
        <span>Anomalous Expenses</span>
        <strong>{{ store.anomalyCount }} items</strong>
        <small>{{ store.anomalyCount > 0 ? 'Go back to transactions to review each one' : 'No anomaly flags currently' }}</small>
      </article>
    </section>

    <section class="board-grid">
      <article class="insight-card queue-card">
        <div class="card-head">
          <div>
            <p class="eyebrow">Priority Queue</p>
            <h2>Current Attention Queue</h2>
          </div>
          <span>{{ store.decisionQueue.length }} items</span>
        </div>
        <div class="queue-list">
          <article v-for="item in store.decisionQueue" :key="item.id" class="queue-item">
            <strong>{{ item.title }}</strong>
            <p>{{ item.detail }}</p>
          </article>
        </div>
      </article>

      <article class="insight-card trend-card">
        <div class="card-head">
          <div>
            <p class="eyebrow">Category Hotspots</p>
            <h2>Category Hotspots</h2>
          </div>
          <span>Spent / Limit</span>
        </div>
        <div class="heat-list">
          <article v-for="row in categoryRows" :key="row.category" class="heat-row">
            <div class="heat-head">
              <strong>{{ row.category }}</strong>
              <span>¥{{ row.spent.toFixed(0) }} / ¥{{ row.cap.toFixed(0) }}</span>
            </div>
            <div class="meter"><div class="fill" :style="{ width: `${Math.min(Math.max(row.ratio, 0), 140)}%` }" /></div>
            <button class="trend-btn" :data-testid="`budget-view-category-trend-${row.category}`" @click="store.viewCategoryTrend(row.category)">View Trend</button>
          </article>
        </div>
      </article>

      <article class="insight-card accounts-card">
        <div class="card-head">
          <div>
            <p class="eyebrow">Account Distribution</p>
            <h2>Account Standing</h2>
          </div>
          <span>Cash / Card / Savings</span>
        </div>
        <div class="account-list">
          <article v-for="entry in accountRows" :key="entry.key" class="account-row">
            <span>{{ entry.label }}</span>
            <strong>¥{{ entry.value.toFixed(0) }}</strong>
          </article>
        </div>
      </article>

    </section>
  </section>
</template>

<script setup>
  import { computed, onMounted } from 'vue'
  import { useRouter } from 'vue-router'
  import { useBudgetStore } from '@/apps/budget/stores/budget'

  const router = useRouter()
  const store = useBudgetStore()

  onMounted(() => {
    store.viewInsight()
  })

  const accountRows = computed(() => ([
    { key: 'cash', label: 'Cash Account', value: Number(store.accountBalances.cash || 0) },
    { key: 'card', label: 'Bank Card', value: Number(store.accountBalances.card || 0) },
    { key: 'savings', label: 'Savings Account', value: Number(store.accountBalances.savings || 0) },
  ]))

  const categoryRows = computed(() =>
    store.envelopeRows
      .map(item => ({
        category: item.category,
        spent: item.spent,
        cap: item.cap || item.assigned || 1,
        ratio: Math.round((item.spent / Math.max(item.cap || item.assigned || 1, 1)) * 100),
      }))
      .slice(0, 6),
  )
</script>

<style scoped>
.insight-shell {
  min-height: 100vh;
  padding: 28px;
  background: linear-gradient(180deg, #eef4ef 0%, #e3ebe4 100%);
  color: #173126;
}

.insight-hero,
.insight-card {
  background: rgba(252, 255, 251, 0.9);
  border: 1px solid rgba(23, 49, 38, 0.1);
  box-shadow: 0 18px 38px rgba(23, 49, 38, 0.08);
}

.insight-hero {
  display: flex;
  align-items: end;
  justify-content: space-between;
  gap: 16px;
  padding: 24px;
  border-radius: 24px;
}

.insight-hero h1,
.card-head h2 {
  margin: 0;
  font-family: Georgia, 'Times New Roman', serif;
}

.eyebrow {
  margin: 0 0 8px;
  text-transform: uppercase;
  letter-spacing: 0.18em;
  font-size: 0.76rem;
  color: #5c7265;
}

.location-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 6px;
  padding: 4px 10px;
  border-radius: 999px;
  background: rgba(33, 95, 73, 0.08);
  border: 1px solid rgba(33, 95, 73, 0.15);
  font-size: 0.72rem;
  font-weight: 600;
  color: #215f49;
  letter-spacing: 0.05em;
}

.location-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #215f49;
  animation: location-pulse 2s ease-in-out infinite;
}

@keyframes location-pulse {
  0%, 100% { opacity: 1; transform: scale(1); }
  50% { opacity: 0.5; transform: scale(0.8); }
}

.hero-btn {
  border: none;
  border-radius: 14px;
  padding: 12px 16px;
  background: #215f49;
  color: white;
  cursor: pointer;
  min-height: 44px;
  transition: all 0.2s ease;
}

.hero-btn:hover {
  background: #2a7358;
  box-shadow: 0 4px 16px rgba(33, 95, 73, 0.25);
  transform: translateY(-1px);
}

.hero-btn:active {
  transform: scale(0.97);
}

.hero-btn:focus-visible {
  outline: 2px solid #215f49;
  outline-offset: 2px;
  box-shadow: 0 0 0 4px rgba(33, 95, 73, 0.2);
}

.insight-grid,
.board-grid {
  display: grid;
  gap: 16px;
  margin-top: 18px;
}

.insight-grid {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}

.board-grid {
  grid-template-columns: 1.2fr 1fr;
}

.insight-card {
  border-radius: 22px;
  padding: 18px;
  border-top: 3px solid transparent;
  transition: box-shadow 0.25s ease, transform 0.25s ease, border-color 0.25s ease;
}

.insight-card:hover {
  box-shadow: 0 12px 32px rgba(23, 49, 38, 0.16);
  transform: translateY(-3px);
  border-top-color: #215f49;
}

.summary-card strong {
  display: block;
  margin: 10px 0 6px;
  font-size: 2rem;
  font-family: 'SFMono-Regular', Menlo, monospace;
  letter-spacing: -0.02em;
  line-height: 1.1;
}

.card-head {
  display: flex;
  align-items: start;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 14px;
}

.queue-list,
.heat-list,
.account-list,
.feed-list {
  display: grid;
  gap: 12px;
}

.queue-item,
.account-row,
.feed-item {
  padding: 14px;
  border-radius: 18px;
  background: rgba(255, 255, 255, 0.78);
  border: 1px solid rgba(23, 49, 38, 0.08);
}

.account-row {
  display: flex;
  justify-content: space-between;
}

.heat-row {
  padding: 12px 14px;
  border-radius: 18px;
  background: rgba(255, 255, 255, 0.82);
}

.heat-head {
  display: flex;
  justify-content: space-between;
  gap: 12px;
}

.meter {
  margin-top: 10px;
  height: 10px;
  border-radius: 999px;
  overflow: hidden;
  background: rgba(23, 49, 38, 0.08);
}

.fill {
  height: 100%;
  background: linear-gradient(90deg, #215f49 0%, #c48a42 100%);
}

.tone-good {
  color: #215f49;
}

.tone-bad {
  color: #a3422f;
}

.trend-btn {
  margin-top: 10px;
  border: 1px solid rgba(33, 95, 73, 0.2);
  border-radius: 10px;
  padding: 8px 12px;
  background: rgba(33, 95, 73, 0.08);
  color: #215f49;
  font-size: 0.8rem;
  font-weight: 600;
  cursor: pointer;
  min-height: 36px;
  transition: all 0.2s ease;
}

.trend-btn:hover {
  background: rgba(33, 95, 73, 0.15);
  box-shadow: 0 4px 12px rgba(33, 95, 73, 0.12);
  transform: translateY(-1px);
}

@media (max-width: 920px) {
  .insight-shell {
    padding: 18px;
  }

  .insight-hero,
  .insight-grid,
  .board-grid {
    grid-template-columns: 1fr;
    display: grid;
  }
}
</style>
