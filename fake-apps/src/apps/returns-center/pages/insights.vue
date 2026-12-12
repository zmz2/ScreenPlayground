<template>
  <section class="insights-page" data-testid="insights-page-root">
    <header class="insights-header">
      <div>
        <p class="eyebrow">Data Analysis</p>
        <h1>Return Insights Dashboard</h1>
        <p class="subtitle">Understand return trends, refund costs and reason distribution, assist operational decisions</p>
      </div>
      <div class="time-range-selector">
        <button
          v-for="range in timeRanges"
          :key="range.value"
          class="range-btn"
          :class="{ active: store.insightsTimeRange === range.value }"
          @click="changeTimeRange(range.value)"
        >
          {{ range.label }}
        </button>
      </div>
    </header>

    <div v-if="store.loading" class="loading-state">
      <div class="spinner" />
      <p>Loading insights data...</p>
    </div>

    <template v-else>
      <section class="metrics-grid">
        <article class="metric-card-v2">
          <div class="mc-header">
            <span class="mc-icon">&#128200;</span>
            <span class="mc-label">Return Rate</span>
          </div>
          <strong class="mc-value">{{ store.insightsMetrics?.returnRate }}%</strong>
          <div class="mc-trend" :class="getTrendClass(store.insightsMetrics?.returnRate, store.insightsMetrics?.returnRatePrev)">
            <span class="trend-arrow">{{ getTrendArrow(store.insightsMetrics?.returnRate, store.insightsMetrics?.returnRatePrev) }}</span>
            <span class="trend-value">{{ getTrendDiff(store.insightsMetrics?.returnRate, store.insightsMetrics?.returnRatePrev) }}%</span>
            <span class="trend-label">vs prev</span>
          </div>
        </article>

        <article class="metric-card-v2">
          <div class="mc-header">
            <span class="mc-icon">&#128176;</span>
            <span class="mc-label">Refund Rate</span>
          </div>
          <strong class="mc-value">{{ store.insightsMetrics?.refundRate }}%</strong>
          <div class="mc-trend" :class="getTrendClass(store.insightsMetrics?.refundRate, store.insightsMetrics?.refundRatePrev)">
            <span class="trend-arrow">{{ getTrendArrow(store.insightsMetrics?.refundRate, store.insightsMetrics?.refundRatePrev) }}</span>
            <span class="trend-value">{{ getTrendDiff(store.insightsMetrics?.refundRate, store.insightsMetrics?.refundRatePrev) }}%</span>
            <span class="trend-label">vs prev</span>
          </div>
        </article>

        <article class="metric-card-v2">
          <div class="mc-header">
            <span class="mc-icon">&#128260;</span>
            <span class="mc-label">Exchange Rate</span>
          </div>
          <strong class="mc-value">{{ store.insightsMetrics?.exchangeRate }}%</strong>
          <div class="mc-trend" :class="getTrendClass(store.insightsMetrics?.exchangeRate, store.insightsMetrics?.exchangeRatePrev)">
            <span class="trend-arrow">{{ getTrendArrow(store.insightsMetrics?.exchangeRate, store.insightsMetrics?.exchangeRatePrev) }}</span>
            <span class="trend-value">{{ getTrendDiff(store.insightsMetrics?.exchangeRate, store.insightsMetrics?.exchangeRatePrev) }}%</span>
            <span class="trend-label">vs prev</span>
          </div>
        </article>

        <article class="metric-card-v2">
          <div class="mc-header">
            <span class="mc-icon">&#128178;</span>
            <span class="mc-label">Avg Refund Amount</span>
          </div>
          <strong class="mc-value">¥{{ store.insightsMetrics?.avgRefundAmount }}</strong>
          <div class="mc-trend" :class="getTrendClass(store.insightsMetrics?.avgRefundAmount, store.insightsMetrics?.avgRefundAmountPrev)">
            <span class="trend-arrow">{{ getTrendArrow(store.insightsMetrics?.avgRefundAmount, store.insightsMetrics?.avgRefundAmountPrev) }}</span>
            <span class="trend-value">{{ getTrendDiff(store.insightsMetrics?.avgRefundAmount, store.insightsMetrics?.avgRefundAmountPrev) }}%</span>
            <span class="trend-label">vs prev</span>
          </div>
        </article>

        <article class="metric-card-v2">
          <div class="mc-header">
            <span class="mc-icon">&#9201;</span>
            <span class="mc-label">Avg Processing Time</span>
          </div>
          <strong class="mc-value">{{ store.insightsMetrics?.avgProcessingHours }}h</strong>
          <div class="mc-trend neutral">
            <span class="trend-label">Processing</span>
          </div>
        </article>
      </section>

      <section class="charts-section">
        <article class="chart-panel">
          <div class="chart-head">
            <p class="eyebrow">Distribution</p>
            <h2>Return Reason Ratio</h2>
          </div>
          <div class="pie-chart-container">
            <div class="pie-chart">
              <div class="pie-visual" :style="pieStyle">
                <div class="pie-center">
                  <strong>{{ store.reasonDistribution.reduce((s, r) => s + r.count, 0) }}</strong>
                  <span>Total Returns</span>
                </div>
              </div>
            </div>
            <div class="pie-legend">
              <div
                v-for="(item, idx) in store.reasonDistribution"
                :key="item.name"
                class="legend-item"
              >
                <span class="legend-dot" :style="{ background: pieColors[idx % pieColors.length] }" />
                <span class="legend-name">{{ item.name }}</span>
                <span class="legend-pct">{{ item.percent }}%</span>
              </div>
            </div>
          </div>
        </article>

        <article class="chart-panel">
          <div class="chart-head">
            <p class="eyebrow">Trend Analysis</p>
            <h2>Return and Refund Trends</h2>
          </div>
          <div class="line-chart-container">
            <div class="line-chart">
              <div class="chart-y-labels">
                <span v-for="n in 5" :key="n">{{ Math.round(maxReturns * (5 - n) / 4) }}</span>
              </div>
              <div class="chart-body">
                <div class="chart-grid">
                  <div v-for="n in 5" :key="n" class="grid-line" />
                </div>
                <svg class="chart-svg" preserveAspectRatio="none" :viewBox="`0 0 ${store.returnTrends.length * 40} 200`">
                  <polyline
                    fill="none"
                    :points="returnsLinePoints"
                    stroke="#2a6fd2"
                    stroke-width="2"
                  />
                  <polyline
                    fill="none"
                    :points="disputesLinePoints"
                    stroke="#388e3c"
                    stroke-dasharray="4,3"
                    stroke-width="1.5"
                  />
                </svg>
              </div>
            </div>
            <div class="chart-x-labels">
              <span v-for="(t, idx) in spacedTrendLabels" :key="idx">{{ t.label }}</span>
            </div>
            <div class="chart-legend-inline">
              <span><span class="dot-blue" /> Returns</span>
              <span><span class="dot-green" /> Disputes</span>
            </div>
          </div>
        </article>
      </section>

      <section class="cost-section">
        <article class="chart-panel">
          <div class="chart-head">
            <p class="eyebrow">Cost Analysis</p>
            <h2>Category Return Cost</h2>
          </div>
          <div class="bar-chart-container">
            <div
              v-for="item in store.costAnalysis"
              :key="item.category"
              class="bar-group"
            >
              <div class="bar-label">{{ item.category }}</div>
              <div class="bar-track">
                <div class="bar-segment refund-bar" :style="{ width: barWidth(item.refundCost, maxCost) + '%' }">
                  <span v-if="barWidth(item.refundCost, maxCost) > 15">¥{{ item.refundCost }}</span>
                </div>
                <div class="bar-segment ship-bar" :style="{ width: barWidth(item.shippingCost, maxCost) + '%' }">
                  <span v-if="barWidth(item.shippingCost, maxCost) > 15">¥{{ item.shippingCost }}</span>
                </div>
                <div class="bar-segment dmg-bar" :style="{ width: barWidth(item.damageCost, maxCost) + '%' }">
                  <span v-if="barWidth(item.damageCost, maxCost) > 15">¥{{ item.damageCost }}</span>
                </div>
              </div>
            </div>
            <div class="cost-legend">
              <span><span class="dot-refund" /> Refund</span>
              <span><span class="dot-ship" /> Shipping</span>
              <span><span class="dot-dmg" /> Damage</span>
            </div>
          </div>
        </article>
      </section>
    </template>

    <div class="back-link">
      <router-link to="/apps/returns-center">&#8592; Back to After-Sales</router-link>
    </div>
  </section>
</template>

<script setup>
  import { computed, onMounted, ref } from 'vue'
  import { useReturnsCenterStore } from '@/apps/returns-center/stores/returnsCenter'

  const store = useReturnsCenterStore()

  const timeRanges = [
    { label: 'Last 7 days', value: '7d' },
    { label: 'Last 30 days', value: '30d' },
    { label: 'Last 90 days', value: '90d' },
  ]

  const pieColors = ['#2a6fd2', '#4da2f0', '#388e3c', '#66bb6a', '#f57c00', '#ce4a59', '#6f42c1']

  const maxReturns = computed(() => {
    if (store.returnTrends.length === 0) return 30
    return Math.max(...store.returnTrends.map(t => t.returns)) * 1.1
  })

  const maxCost = computed(() => {
    if (store.costAnalysis.length === 0) return 15_000
    return Math.max(...store.costAnalysis.flatMap(c => [c.refundCost, c.shippingCost, c.damageCost]))
  })

  const pieSegments = computed(() => {
    const dist = store.reasonDistribution
    if (dist.length === 0) return ''
    let cumulative = 0
    const segs = []
    for (const [i, element] of dist.entries()) {
      const start = cumulative
      cumulative += element.percent
      segs.push(`${pieColors[i % pieColors.length]} ${start}% ${cumulative}%`)
    }
    return segs.join(', ')
  })

  const pieStyle = computed(() => ({
    background: `conic-gradient(${pieSegments.value})`,
  }))

  const returnsLinePoints = computed(() => {
    const trends = store.returnTrends
    if (trends.length === 0) return ''
    const w = trends.length * 40
    const h = 200
    return trends.map((t, i) => {
      const x = (i / Math.max(trends.length - 1, 1)) * w
      const y = h - (t.returns / maxReturns.value) * h
      return `${x},${y}`
    }).join(' ')
  })

  const disputesLinePoints = computed(() => {
    const trends = store.returnTrends
    if (trends.length === 0) return ''
    const w = trends.length * 40
    const h = 200
    const maxD = Math.max(...trends.map(t => t.disputes), 1)
    return trends.map((t, i) => {
      const x = (i / Math.max(trends.length - 1, 1)) * w
      const y = h - (t.disputes / maxD) * h
      return `${x},${y}`
    }).join(' ')
  })

  const spacedTrendLabels = computed(() => {
    const trends = store.returnTrends
    if (trends.length === 0) return []
    const step = Math.max(1, Math.floor(trends.length / 8))
    return trends
      .map((t, i) => ({ label: t.date, idx: i }))
      .filter(t => t.idx % step === 0 || t.idx === trends.length - 1)
  })

  function barWidth (value, max) {
    return Math.round((value / max) * 100)
  }

  function getTrendClass (curr, prev) {
    if (!curr || !prev) return 'neutral'
    return Number.parseFloat(curr) > Number.parseFloat(prev) ? 'trend-up' : 'trend-down'
  }

  function getTrendArrow (curr, prev) {
    if (!curr || !prev) return '-'
    return Number.parseFloat(curr) > Number.parseFloat(prev) ? '&#9650;' : '&#9660;'
  }

  function getTrendDiff (curr, prev) {
    if (!curr || !prev) return '0'
    return (Number.parseFloat(curr) - Number.parseFloat(prev)).toFixed(1)
  }

  async function changeTimeRange (range) {
    store.setInsightsTimeRange(range)
    await store.loadInsights(range)
  }

  onMounted(async () => {
    await store.loadInsights(store.insightsTimeRange)
  })
</script>

<style scoped>
.insights-page {
  min-height: 100vh;
  padding: 24px;
  background: linear-gradient(180deg, #f8fafc 0%, #edf3f8 100%);
  color: #17324b;
}

.insights-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 16px;
  padding: 20px;
  border: 1px solid rgba(23, 50, 75, 0.12);
  border-radius: 20px;
  background: rgba(255, 255, 255, 0.92);
  box-shadow: 0 16px 36px rgba(23, 50, 75, 0.07);
  flex-wrap: wrap;
}

.insights-header h1 {
  margin: 8px 0 0;
}

.subtitle {
  margin: 10px 0 0;
  color: #5f7488;
}

.time-range-selector {
  display: flex;
  gap: 6px;
  padding: 4px;
  background: rgba(23, 50, 75, 0.06);
  border-radius: 10px;
}

.range-btn {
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

.range-btn.active {
  background: #fff;
  color: #17324b;
  box-shadow: 0 2px 8px rgba(23, 50, 75, 0.1);
}

.metrics-grid {
  margin-top: 14px;
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 12px;
}

.metric-card-v2 {
  padding: 16px;
  border: 1px solid rgba(23, 50, 75, 0.12);
  border-radius: 20px;
  background: rgba(255, 255, 255, 0.92);
  box-shadow: 0 16px 36px rgba(23, 50, 75, 0.07);
}

.mc-header {
  display: flex;
  align-items: center;
  gap: 6px;
}

.mc-icon {
  font-size: 18px;
}

.mc-label {
  font-size: 12px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: #6b8092;
}

.mc-value {
  display: block;
  margin: 8px 0;
  font-size: 26px;
  font-weight: 700;
}

.mc-trend {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 12px;
}

.mc-trend.trend-up {
  color: #ce4a59;
}

.mc-trend.trend-down {
  color: #388e3c;
}

.mc-trend.neutral {
  color: #6b8092;
}

.trend-arrow {
  font-size: 10px;
}

.trend-label {
  color: #6b8092;
}

.charts-section {
  margin-top: 14px;
  display: grid;
  grid-template-columns: 1fr 1.3fr;
  gap: 12px;
}

.chart-panel {
  padding: 16px;
  border: 1px solid rgba(23, 50, 75, 0.12);
  border-radius: 20px;
  background: rgba(255, 255, 255, 0.92);
  box-shadow: 0 16px 36px rgba(23, 50, 75, 0.07);
}

.chart-head h2 {
  margin: 4px 0 0;
  font-size: 16px;
}

.pie-chart-container {
  margin-top: 12px;
  display: flex;
  gap: 16px;
  align-items: center;
}

.pie-chart {
  width: 200px;
  height: 200px;
  flex-shrink: 0;
}

.pie-visual {
  width: 100%;
  height: 100%;
  border-radius: 50%;
  position: relative;
}

.pie-center {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: 110px;
  height: 110px;
  border-radius: 50%;
  background: #fff;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  box-shadow: 0 4px 12px rgba(23, 50, 75, 0.08);
}

.pie-center strong {
  font-size: 24px;
}

.pie-center span {
  font-size: 12px;
  color: #6b8092;
}

.pie-legend {
  display: grid;
  gap: 8px;
  flex: 1;
}

.legend-item {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
}

.legend-dot {
  width: 12px;
  height: 12px;
  border-radius: 3px;
  flex-shrink: 0;
}

.legend-name {
  flex: 1;
  color: #587086;
}

.legend-pct {
  font-weight: 700;
}

.line-chart-container {
  margin-top: 12px;
}

.line-chart {
  display: flex;
  height: 200px;
}

.chart-y-labels {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  font-size: 11px;
  color: #6b8092;
  padding-right: 8px;
}

.chart-body {
  flex: 1;
  position: relative;
}

.chart-grid {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}

.grid-line {
  border-top: 1px dashed rgba(23, 50, 75, 0.08);
}

.chart-svg {
  width: 100%;
  height: 100%;
  position: relative;
}

.chart-x-labels {
  display: flex;
  justify-content: space-between;
  margin-top: 4px;
  font-size: 10px;
  color: #6b8092;
}

.chart-legend-inline {
  display: flex;
  gap: 16px;
  margin-top: 8px;
  font-size: 12px;
  color: #587086;
}

.dot-blue {
  display: inline-block;
  width: 10px;
  height: 3px;
  background: #2a6fd2;
  border-radius: 2px;
  vertical-align: middle;
  margin-right: 4px;
}

.dot-green {
  display: inline-block;
  width: 10px;
  height: 3px;
  background: #388e3c;
  border-radius: 2px;
  vertical-align: middle;
  margin-right: 4px;
}

.cost-section {
  margin-top: 14px;
}

.bar-chart-container {
  margin-top: 12px;
}

.bar-group {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 12px;
}

.bar-label {
  width: 50px;
  font-size: 13px;
  font-weight: 600;
  flex-shrink: 0;
  text-align: right;
}

.bar-track {
  flex: 1;
  height: 28px;
  background: rgba(23, 50, 75, 0.04);
  border-radius: 6px;
  display: flex;
  overflow: hidden;
}

.bar-segment {
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 11px;
  font-weight: 600;
  color: #fff;
  transition: width 0.3s ease;
  white-space: nowrap;
  overflow: hidden;
}

.refund-bar {
  background: linear-gradient(135deg, #2a6fd2, #4da2f0);
}

.ship-bar {
  background: linear-gradient(135deg, #f57c00, #ffb74d);
}

.dmg-bar {
  background: linear-gradient(135deg, #ce4a59, #e57373);
}

.cost-legend {
  display: flex;
  gap: 20px;
  margin-top: 8px;
  font-size: 12px;
  color: #587086;
}

.dot-refund {
  display: inline-block;
  width: 12px;
  height: 12px;
  background: #2a6fd2;
  border-radius: 3px;
  vertical-align: middle;
  margin-right: 4px;
}

.dot-ship {
  display: inline-block;
  width: 12px;
  height: 12px;
  background: #f57c00;
  border-radius: 3px;
  vertical-align: middle;
  margin-right: 4px;
}

.dot-dmg {
  display: inline-block;
  width: 12px;
  height: 12px;
  background: #ce4a59;
  border-radius: 3px;
  vertical-align: middle;
  margin-right: 4px;
}

.loading-state {
  text-align: center;
  padding: 60px;
  color: #6b8092;
}

.spinner {
  width: 40px;
  height: 40px;
  border: 3px solid rgba(42, 111, 210, 0.2);
  border-top-color: #2a6fd2;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
  margin: 0 auto 16px;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.back-link {
  margin-top: 20px;
  text-align: center;
}

.back-link a {
  color: #2a6fd2;
  text-decoration: none;
  font-size: 14px;
  font-weight: 600;
}

.back-link a:hover {
  text-decoration: underline;
}

.eyebrow {
  display: block;
  font-size: 12px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: #6b8092;
}

@media (max-width: 1024px) {
  .metrics-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
  .charts-section {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 760px) {
  .insights-page {
    padding: 16px;
  }
  .metrics-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .insights-header {
    flex-direction: column;
  }
  .pie-chart-container {
    flex-direction: column;
  }
}
</style>
