<template>
  <div class="stats-overlay" @click.self="$emit('close')">
    <div class="stats-drawer" data-testid="stats-drawer">
      <div class="drawer-header">
        <div>
          <p class="eyebrow">Statistics Details</p>
          <h2>After-Sales Data Dashboard</h2>
        </div>
        <button class="close-btn" @click="$emit('close')">&#10005;</button>
      </div>

      <div class="time-tabs">
        <button
          v-for="tab in timeTabs"
          :key="tab.value"
          class="tab-btn"
          :class="{ active: activeTab === tab.value }"
          @click="switchTab(tab.value)"
        >
          {{ tab.label }}
        </button>
      </div>

      <div v-if="loading" class="drawer-loading">
        <div class="spinner" />
        <p>Loading statistics...</p>
      </div>

      <template v-else>
        <div v-if="activeTab === 'today'" class="stats-content">
          <div class="stats-grid">
            <div class="stat-card">
              <span class="stat-label">New Returns Today</span>
              <strong class="stat-value">{{ todayStats?.todayReturns || 0 }}</strong>
              <span v-if="todayStats?.prevPeriod" class="stat-compare" :class="compareClass(todayStats.todayReturns, todayStats.prevPeriod.todayReturns)">
                vs last period {{ comparePercent(todayStats.todayReturns, todayStats.prevPeriod.todayReturns) }}
              </span>
            </div>
            <div class="stat-card">
              <span class="stat-label">Pending After-Sales</span>
              <strong class="stat-value">{{ todayStats?.pendingCount || 0 }}</strong>
              <span v-if="todayStats?.prevPeriod" class="stat-compare" :class="compareClass(todayStats.pendingCount, todayStats.prevPeriod.pendingCount)">
                vs last period {{ comparePercent(todayStats.pendingCount, todayStats.prevPeriod.pendingCount) }}
              </span>
            </div>
            <div class="stat-card highlight">
              <span class="stat-label">Today's Refund Amount</span>
              <strong class="stat-value">&#165;{{ todayStats?.todayRefund || 0 }}</strong>
              <span v-if="todayStats?.prevPeriod" class="stat-compare" :class="compareClass(todayStats.todayRefund, todayStats.prevPeriod.todayRefund)">
                vs last period {{ comparePercent(todayStats.todayRefund, todayStats.prevPeriod.todayRefund) }}
              </span>
            </div>
            <div class="stat-card">
              <span class="stat-label">Exchanges Today</span>
              <strong class="stat-value">{{ todayStats?.todayExchange || 0 }}</strong>
              <span v-if="todayStats?.prevPeriod" class="stat-compare neutral">-</span>
            </div>
            <div class="stat-card">
              <span class="stat-label">Return Rate</span>
              <strong class="stat-value">{{ todayStats?.returnRate || 0 }}%</strong>
            </div>
            <div class="stat-card danger">
              <span class="stat-label">Dispute Rate</span>
              <strong class="stat-value">{{ todayStats?.disputeRate || 0 }}%</strong>
            </div>
          </div>
        </div>

        <div v-else class="stats-content">
          <div class="stats-grid">
            <div class="stat-card">
              <span class="stat-label">Total Returns</span>
              <strong class="stat-value">{{ rangeStats?.totalReturns || 0 }}</strong>
            </div>
            <div class="stat-card highlight">
              <span class="stat-label">Total Refund</span>
              <strong class="stat-value">&#165;{{ rangeStats?.totalRefund || 0 }}</strong>
            </div>
            <div class="stat-card">
              <span class="stat-label">Total Exchanges</span>
              <strong class="stat-value">{{ rangeStats?.totalExchange || 0 }}</strong>
            </div>
            <div class="stat-card">
              <span class="stat-label">Return Rate</span>
              <strong class="stat-value">{{ rangeStats?.returnRate || 0 }}%</strong>
            </div>
            <div class="stat-card danger">
              <span class="stat-label">Dispute Rate</span>
              <strong class="stat-value">{{ rangeStats?.disputeRate || 0 }}%</strong>
            </div>
            <div class="stat-card">
              <span class="stat-label">Avg. Processing Time</span>
              <strong class="stat-value">{{ rangeStats?.avgProcessingTime || 0 }}h</strong>
            </div>
          </div>
        </div>
      </template>

      <div class="drawer-footer">
        <router-link class="footer-link" to="/apps/returns-center/insights">
          View detailed insights &#8594;
        </router-link>
      </div>
    </div>
  </div>
</template>

<script setup>
  import { computed, onMounted, ref } from 'vue'
  import { useReturnsCenterStore } from '@/apps/returns-center/stores/returnsCenter'

  const emit = defineEmits(['close'])

  const store = useReturnsCenterStore()
  const activeTab = ref('today')
  const loading = ref(false)

  const timeTabs = [
    { label: 'Today', value: 'today' },
    { label: 'Last 7 days', value: '7d' },
    { label: 'Last 30 days', value: '30d' },
  ]

  const todayStats = computed(() => store.todayStats)
  const rangeStats = computed(() => store.statsRangeData)

  async function switchTab (tab) {
    activeTab.value = tab
    loading.value = true
    try {
      await (tab === 'today' ? store.loadTodayStats() : store.loadStatsRange(tab))
    } finally {
      loading.value = false
    }
  }

  function compareClass (curr, prev) {
    if (!prev) return 'neutral'
    return curr > prev ? 'up' : 'down'
  }

  function comparePercent (curr, prev) {
    if (!prev) return '-'
    const pct = ((curr - prev) / Math.max(prev, 1)) * 100
    return (pct > 0 ? '+' : '') + pct.toFixed(1) + '%'
  }

  onMounted(async () => {
    loading.value = true
    try {
      await Promise.all([
        store.loadTodayStats(),
        store.loadStatsRange('7d'),
      ])
    } finally {
      loading.value = false
    }
  })
</script>

<style scoped>
.stats-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 150;
  display: flex;
  justify-content: flex-end;
  background: rgba(0, 0, 0, 0.35);
  animation: fadeIn 0.2s;
}

@keyframes fadeIn {
  from { opacity: 0; }
  to { opacity: 1; }
}

.stats-drawer {
  width: 480px;
  max-width: 90vw;
  background: #fff;
  height: 100%;
  overflow-y: auto;
  box-shadow: -8px 0 32px rgba(0, 0, 0, 0.15);
  animation: slideRight 0.25s ease-out;
}

@keyframes slideRight {
  from { transform: translateX(100%); }
  to { transform: translateX(0); }
}

.drawer-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  padding: 20px;
  border-bottom: 1px solid rgba(23, 50, 75, 0.1);
}

.drawer-header h2 {
  margin: 6px 0 0;
  font-size: 18px;
}

.close-btn {
  width: 32px;
  height: 32px;
  border-radius: 8px;
  border: 1px solid rgba(23, 50, 75, 0.12);
  background: transparent;
  font-size: 16px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #5f7488;
  transition: all 0.15s;
}

.close-btn:hover {
  background: rgba(23, 50, 75, 0.06);
}

.time-tabs {
  display: flex;
  gap: 4px;
  padding: 12px 20px;
  background: rgba(23, 50, 75, 0.03);
}

.tab-btn {
  padding: 8px 16px;
  border: none;
  border-radius: 8px;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  background: transparent;
  color: #5f7488;
  transition: all 0.15s;
}

.tab-btn.active {
  background: #fff;
  color: #17324b;
  box-shadow: 0 2px 6px rgba(23, 50, 75, 0.08);
}

.drawer-loading {
  text-align: center;
  padding: 40px;
  color: #6b8092;
}

.spinner {
  width: 36px;
  height: 36px;
  border: 3px solid rgba(42, 111, 210, 0.15);
  border-top-color: #2a6fd2;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
  margin: 0 auto 12px;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.stats-content {
  padding: 16px 20px;
}

.stats-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}

.stat-card {
  padding: 14px;
  border-radius: 14px;
  border: 1px solid rgba(23, 50, 75, 0.1);
  background: rgba(255, 255, 255, 0.85);
}

.stat-card.highlight {
  background: linear-gradient(135deg, rgba(42, 111, 210, 0.06), rgba(255, 255, 255, 0.9));
}

.stat-card.danger {
  background: linear-gradient(135deg, rgba(206, 74, 89, 0.06), rgba(255, 255, 255, 0.9));
}

.stat-label {
  display: block;
  font-size: 12px;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: #6b8092;
  margin-bottom: 6px;
}

.stat-value {
  display: block;
  font-size: 24px;
  font-weight: 700;
  color: #17324b;
}

.stat-compare {
  display: inline-block;
  margin-top: 6px;
  font-size: 11px;
  font-weight: 600;
}

.stat-compare.up {
  color: #ce4a59;
}

.stat-compare.down {
  color: #388e3c;
}

.stat-compare.neutral {
  color: #6b8092;
}

.drawer-footer {
  padding: 16px 20px;
  border-top: 1px solid rgba(23, 50, 75, 0.08);
  margin-top: 12px;
}

.footer-link {
  display: block;
  text-align: center;
  color: #2a6fd2;
  text-decoration: none;
  font-size: 14px;
  font-weight: 600;
  padding: 10px;
  border-radius: 10px;
  background: rgba(42, 111, 210, 0.06);
  transition: background 0.15s;
}

.footer-link:hover {
  background: rgba(42, 111, 210, 0.12);
}

.eyebrow {
  display: block;
  font-size: 12px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: #6b8092;
}

@media (max-width: 760px) {
  .stats-drawer {
    width: 100%;
    max-width: 100%;
  }
  .stats-grid {
    grid-template-columns: 1fr;
  }
}
</style>
