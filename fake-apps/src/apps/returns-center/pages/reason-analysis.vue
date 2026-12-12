<template>
  <section class="reason-analysis-page" data-testid="reason-analysis-root">
    <header class="page-header">
      <div>
        <p class="eyebrow">Data Analysis</p>
        <h1>Return Reason Analysis</h1>
        <p class="subtitle">Analyze return reasons in depth, discover product/service issues, optimize operational strategy</p>
      </div>
      <button class="export-btn" type="button" @click="handleExport">
        <span class="export-icon">&#128190;</span> Export Report
      </button>
    </header>

    <section class="filter-bar">
      <div class="filter-group">
        <label>Time Range</label>
        <div class="filter-chips">
          <button
            v-for="opt in timeOptions"
            :key="opt.value"
            class="filter-chip"
            :class="{ active: timeRange === opt.value }"
            @click="timeRange = opt.value"
          >{{ opt.label }}</button>
        </div>
      </div>
      <div class="filter-group">
        <label>Product Category</label>
        <select v-model="category" class="category-select">
          <option value="all">All Categories</option>
          <option v-for="cat in categories" :key="cat" :value="cat">{{ cat }}</option>
        </select>
      </div>
    </section>

    <section class="top-grid">
      <article class="panel pie-panel">
        <div class="panel-head">
          <p class="eyebrow">Reason Distribution</p>
          <span class="pill">{{ analysisData.distribution.total }} returns</span>
        </div>
        <div class="pie-container">
          <div class="css-pie">
            <svg class="pie-svg" viewBox="0 0 32 32">
              <circle
                v-for="(item, idx) in pieSegments"
                :key="idx"
                class="pie-segment"
                cx="16"
                cy="16"
                fill="none"
                r="15.91549430918954"
                :stroke="item.color"
                :stroke-dasharray="`${item.percentage} ${100 - item.percentage}`"
                :stroke-dashoffset="item.offset"
                :stroke-width="1"
              />
            </svg>
          </div>
          <ul class="pie-legend">
            <li v-for="item in analysisData.distribution.items" :key="item.reason">
              <span class="legend-dot" :style="{ background: getColor(item.reason) }" />
              <span class="legend-label">{{ item.reason }}</span>
              <span class="legend-value">{{ item.percentage }}%</span>
            </li>
          </ul>
        </div>
      </article>

      <article class="panel rank-panel">
        <div class="panel-head">
          <p class="eyebrow">Top Return Items</p>
        </div>
        <div class="rank-list">
          <div
            v-for="item in topItems"
            :key="item.itemId"
            class="rank-item"
            :class="{ 'rank-top-3': item.rank <= 3 }"
          >
            <span class="rank-num">{{ item.rank }}</span>
            <div class="rank-info">
              <strong>{{ item.name }}</strong>
              <span class="rank-category">{{ item.category }}</span>
            </div>
            <div class="rank-stats">
              <span class="rate-badge">{{ item.returnRate }}%</span>
              <span class="rank-count">{{ item.returnCount }}/{{ item.orderCount }}</span>
              <span class="rank-reason">{{ item.mainReason }}</span>
            </div>
          </div>
        </div>
      </article>
    </section>

    <section class="trend-panel panel">
      <div class="panel-head">
        <p class="eyebrow">Trend Analysis</p>
        <span class="pill">Last 30 days</span>
      </div>
      <div class="trend-chart">
        <div class="chart-area">
          <div class="y-axis">
            <span v-for="v in yLabels" :key="v" class="y-label">{{ v }}</span>
          </div>
          <div class="chart-body">
            <div class="grid-lines">
              <div v-for="i in 5" :key="i" class="grid-line" />
            </div>
            <svg class="trend-lines" :viewBox="`0 0 ${trendWidth} ${trendHeight}`">
              <defs>
                <linearGradient
                  id="areaGrad"
                  x1="0"
                  x2="0"
                  y1="0"
                  y2="1"
                >
                  <stop offset="0%" stop-color="rgba(42, 111, 210, 0.3)" />
                  <stop offset="100%" stop-color="rgba(42, 111, 210, 0)" />
                </linearGradient>
              </defs>
              <path
                v-for="(line, li) in trendPaths"
                :key="li"
                :d="line.area"
                fill="url(#areaGrad)"
                :opacity="0.15 + li * 0.05"
              />
              <path
                v-for="(line, li) in trendPaths"
                :key="'l' + li"
                :d="line.line"
                fill="none"
                :stroke="line.color"
                stroke-linejoin="round"
                stroke-width="2"
              />
            </svg>
          </div>
        </div>
        <div class="x-axis">
          <span v-for="(label, i) in trendLabels" v-show="i % 5 === 0" :key="i" class="x-label">{{ label }}</span>
        </div>
        <div class="trend-legend">
          <span v-for="t in trendData?.trends" :key="t.reason" class="trend-legend-item">
            <span class="trend-dot" :style="{ background: getTrendColor(t.reason) }" />
            {{ t.reason }}
          </span>
        </div>
      </div>
    </section>

    <section class="suggestions-panel">
      <div class="panel-head">
        <p class="eyebrow">Smart Suggestions</p>
      </div>
      <div class="suggestion-cards">
        <article
          v-for="(s, i) in analysisData.smartSuggestions"
          :key="i"
          class="suggestion-card"
          :class="`suggestion-${s.type}`"
        >
          <span class="suggestion-icon">{{ s.icon }}</span>
          <div class="suggestion-content">
            <strong>{{ s.title }}</strong>
            <p>{{ s.description }}</p>
            <button class="suggestion-action">{{ s.action }}</button>
          </div>
        </article>
      </div>
    </section>

    <section class="panel buyer-panel">
      <div class="panel-head">
        <p class="eyebrow">Buyer Insights</p>
      </div>
      <div class="buyer-grid">
        <article class="buyer-section">
          <h3>New vs Old Customer</h3>
          <div class="buyer-bar">
            <div class="buyer-bar-segment new" :style="{ width: buyerData.newVsOld.newCustomer + '%' }">
              <span>New {{ buyerData.newVsOld.newCustomer }}%</span>
            </div>
            <div class="buyer-bar-segment old" :style="{ width: buyerData.newVsOld.oldCustomer + '%' }">
              <span>Old {{ buyerData.newVsOld.oldCustomer }}%</span>
            </div>
          </div>
        </article>

        <article class="buyer-section">
          <h3>Top 5 Return Regions</h3>
          <div class="region-list">
            <div v-for="r in buyerData.topRegions" :key="r.region" class="region-item">
              <span class="region-name">{{ r.region }}</span>
              <div class="region-bar-bg">
                <div class="region-bar-fill" :style="{ width: r.percentage * 4 + '%' }" />
              </div>
              <span class="region-pct">{{ r.percentage }}%</span>
            </div>
          </div>
        </article>

        <article class="buyer-section">
          <h3>Avg Order Value</h3>
          <span class="big-number">¥{{ buyerData.avgOrderValue }}</span>
        </article>

        <article class="buyer-section">
          <h3>Return Frequency</h3>
          <div class="freq-bars">
            <div v-for="(val, key) in buyerData.returnFrequency" :key="key" class="freq-item">
              <span class="freq-label">{{ key }}</span>
              <div class="freq-bar-bg">
                <div class="freq-bar-fill" :style="{ width: val + '%' }" />
              </div>
              <span class="freq-val">{{ val }}%</span>
            </div>
          </div>
        </article>
      </div>
    </section>
  </section>
</template>

<script setup>
  import { computed, onMounted, ref } from 'vue'
  import {
    fetchBuyerInsights,
    fetchReasonAnalysis,
    fetchReasonTrends,
    fetchTopReturnItems,
  } from '@/apps/returns-center/services/mockApi'

  const timeRange = ref('30d')
  const category = ref('all')
  const categories = ['Apparel', 'Electronics', 'Home', 'Sports', 'Travel']

  const timeOptions = [
    { label: 'Last 7 days', value: '7d' },
    { label: 'Last 30 days', value: '30d' },
    { label: 'Last 90 days', value: '90d' },
  ]

  const analysisData = ref({
    distribution: { total: 0, items: [] },
    smartSuggestions: [],
  })
  const topItems = ref([])
  const trendData = ref(null)
  const buyerData = ref({
    newVsOld: { newCustomer: 0, oldCustomer: 0 },
    topRegions: [],
    avgOrderValue: 0,
    returnFrequency: {},
  })

  const pieColors = ['#2a6fd2', '#ce4a59', '#f57c00', '#6f42c1', '#388e3c', '#00897b']

  const getColor = computed(() => {
    const map = {}
    for (const [i, item] of analysisData.value.distribution.items.entries()) {
      map[item.reason] = pieColors[i % pieColors.length]
    }
    return reason => map[reason] || '#6b8092'
  })

  const pieSegments = computed(() => {
    let offset = 0
    return analysisData.value.distribution.items.map(item => {
      const seg = {
        percentage: item.percentage,
        offset: -offset,
        color: pieColors[analysisData.value.distribution.items.indexOf(item) % pieColors.length],
      }
      offset += item.percentage
      return seg
    })
  })

  const trendColors = {
    'Size issue': '#2a6fd2',
    'Color mismatch': '#ce4a59',
    'Quality issue': '#f57c00',
    'Shipping damage': '#6f42c1',
  }

  const trendWidth = 600
  const trendHeight = 200
  const trendMaxVal = computed(() => {
    if (!trendData.value?.trends) return 20
    const allVals = trendData.value.trends.flatMap(t => t.values)
    return Math.max(...allVals, 1)
  })

  const trendPaths = computed(() => {
    if (!trendData.value?.trends) return []
    return trendData.value.trends.map((trend, idx) => {
      const color = trendColors[trend.reason] || pieColors[idx]
      const points = trend.values.map((v, i) => {
        const x = (i / (trend.values.length - 1)) * trendWidth
        const y = trendHeight - (v / trendMaxVal.value) * trendHeight
        return [x, y]
      })
      const lineD = points.map((p, i) => `${i === 0 ? 'M' : 'L'}${p[0]},${p[1]}`).join(' ')
      const areaD = lineD + ` L${trendWidth},${trendHeight} L0,${trendHeight} Z`
      return { line: lineD, area: areaD, color }
    })
  })

  const trendLabels = computed(() => trendData.value?.labels || [])

  const yLabels = computed(() => {
    const max = trendMaxVal.value
    const step = Math.ceil(max / 4)
    return Array.from({ length: 5 }, (_, i) => (max - i * step)).map(v => Math.max(0, v))
  })

  const getTrendColor = reason => trendColors[reason] || '#6b8092'

  async function loadData () {
    const [analysis, tops, trends, insights] = await Promise.all([
      fetchReasonAnalysis({ timeRange: timeRange.value, category: category.value }),
      fetchTopReturnItems(),
      fetchReasonTrends({ timeRange: timeRange.value }),
      fetchBuyerInsights(),
    ])
    analysisData.value = analysis
    topItems.value = tops
    trendData.value = trends
    buyerData.value = insights
  }

  function handleExport () {
    alert('Analysis report exported successfully!')
  }

  onMounted(loadData)
</script>

<style scoped>
.reason-analysis-page {
  min-height: 100vh;
  padding: 24px;
  background: linear-gradient(180deg, #f8fafc 0%, #edf3f8 100%);
  color: #17324b;
}

.page-header {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  align-items: flex-start;
  padding: 20px;
  border: 1px solid rgba(23, 50, 75, 0.12);
  border-radius: 20px;
  background: rgba(255, 255, 255, 0.92);
  box-shadow: 0 16px 36px rgba(23, 50, 75, 0.07);
}

.page-header h1 {
  margin: 8px 0 0;
}

.subtitle {
  margin: 10px 0 0;
  color: #5f7488;
}

.export-btn {
  border-radius: 999px;
  border: 1px solid rgba(23, 50, 75, 0.16);
  padding: 9px 14px;
  font: inherit;
  cursor: pointer;
  background: rgba(255, 255, 255, 0.82);
  color: #17324b;
  display: flex;
  align-items: center;
  gap: 6px;
  font-weight: 600;
  flex-shrink: 0;
}

.filter-bar {
  margin-top: 14px;
  display: flex;
  gap: 20px;
  align-items: flex-start;
  flex-wrap: wrap;
}

.filter-group label {
  display: block;
  font-size: 12px;
  font-weight: 600;
  color: #6b8092;
  margin-bottom: 6px;
}

.filter-chips {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
}

.filter-chip {
  padding: 6px 14px;
  border-radius: 999px;
  border: 1px solid rgba(23, 50, 75, 0.14);
  background: rgba(255, 255, 255, 0.8);
  font-size: 13px;
  cursor: pointer;
  transition: all 0.15s;
  color: #17324b;
}

.filter-chip.active {
  background: #2a6fd2;
  color: #fff;
  border-color: #2a6fd2;
}

.category-select {
  padding: 6px 12px;
  border: 1px solid rgba(23, 50, 75, 0.14);
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.9);
  font-size: 13px;
  color: #17324b;
}

.panel {
  padding: 16px;
  border: 1px solid rgba(23, 50, 75, 0.12);
  border-radius: 20px;
  background: rgba(255, 255, 255, 0.92);
  box-shadow: 0 16px 36px rgba(23, 50, 75, 0.07);
}

.panel-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 12px;
}

.pill {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 999px;
  padding: 6px 10px;
  font-size: 12px;
  background: rgba(23, 50, 75, 0.08);
}

.top-grid {
  margin-top: 14px;
  display: grid;
  grid-template-columns: 1fr 1.2fr;
  gap: 14px;
}

.pie-container {
  display: flex;
  gap: 16px;
  align-items: center;
}

.css-pie {
  width: 160px;
  height: 160px;
  flex-shrink: 0;
}

.pie-svg {
  width: 100%;
  height: 100%;
  transform: rotate(-90deg);
}

.pie-segment {
  transition: stroke-dasharray 0.6s ease;
}

.pie-legend {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 6px;
}

.pie-legend li {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
}

.legend-dot {
  width: 10px;
  height: 10px;
  border-radius: 3px;
  flex-shrink: 0;
}

.legend-label {
  flex: 1;
  color: #17324b;
}

.legend-value {
  font-weight: 700;
  font-family: monospace;
}

.rank-list {
  display: grid;
  gap: 6px;
}

.rank-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 10px;
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.6);
  transition: background 0.15s;
}

.rank-item.rank-top-3 {
  background: rgba(42, 111, 210, 0.06);
}

.rank-num {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  background: rgba(23, 50, 75, 0.08);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  font-weight: 700;
  flex-shrink: 0;
}

.rank-top-3 .rank-num {
  background: #2a6fd2;
  color: #fff;
}

.rank-info {
  flex: 1;
  min-width: 0;
}

.rank-info strong {
  display: block;
  font-size: 13px;
}

.rank-category {
  font-size: 11px;
  color: #6b8092;
}

.rank-stats {
  display: flex;
  gap: 8px;
  align-items: center;
  flex-shrink: 0;
}

.rate-badge {
  padding: 2px 8px;
  border-radius: 6px;
  background: rgba(206, 74, 89, 0.1);
  color: #ce4a59;
  font-size: 12px;
  font-weight: 700;
}

.rank-count {
  font-size: 11px;
  color: #6b8092;
}

.rank-reason {
  font-size: 11px;
  color: #6f42c1;
  background: rgba(111, 66, 193, 0.08);
  padding: 2px 6px;
  border-radius: 4px;
}

.trend-panel {
  margin-top: 14px;
}

.trend-chart {
  padding: 8px 0;
}

.chart-area {
  display: flex;
  gap: 8px;
}

.y-axis {
  display: grid;
  grid-template-rows: repeat(5, 1fr);
  padding-right: 4px;
}

.y-label {
  font-size: 10px;
  color: #6b8092;
  text-align: right;
  font-family: monospace;
}

.chart-body {
  flex: 1;
  position: relative;
}

.grid-lines {
  position: absolute;
  inset: 0;
  display: grid;
  grid-template-rows: repeat(5, 1fr);
  pointer-events: none;
}

.grid-line {
  border-bottom: 1px dashed rgba(23, 50, 75, 0.08);
}

.trend-lines {
  width: 100%;
  height: 200px;
}

.x-axis {
  display: flex;
  justify-content: space-between;
  margin-top: 4px;
  padding-left: 40px;
}

.x-label {
  font-size: 10px;
  color: #6b8092;
  font-family: monospace;
}

.trend-legend {
  margin-top: 10px;
  display: flex;
  gap: 16px;
  flex-wrap: wrap;
}

.trend-legend-item {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 12px;
  color: #587086;
}

.trend-dot {
  width: 8px;
  height: 8px;
  border-radius: 2px;
}

.suggestions-panel {
  margin-top: 14px;
}

.suggestion-cards {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 10px;
}

.suggestion-card {
  display: flex;
  gap: 12px;
  padding: 14px;
  border-radius: 14px;
  border: 1px solid rgba(23, 50, 75, 0.1);
  background: rgba(255, 255, 255, 0.85);
}

.suggestion-warning {
  border-color: rgba(255, 152, 0, 0.25);
  background: rgba(255, 152, 0, 0.04);
}

.suggestion-error {
  border-color: rgba(206, 74, 89, 0.25);
  background: rgba(206, 74, 89, 0.04);
}

.suggestion-info {
  border-color: rgba(42, 111, 210, 0.25);
  background: rgba(42, 111, 210, 0.04);
}

.suggestion-success {
  border-color: rgba(76, 175, 80, 0.25);
  background: rgba(76, 175, 80, 0.04);
}

.suggestion-icon {
  font-size: 24px;
  flex-shrink: 0;
  width: 40px;
  height: 40px;
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.7);
  display: flex;
  align-items: center;
  justify-content: center;
}

.suggestion-content {
  flex: 1;
}

.suggestion-content strong {
  display: block;
  font-size: 14px;
  margin-bottom: 4px;
}

.suggestion-content p {
  margin: 0 0 8px;
  font-size: 12px;
  color: #587086;
  line-height: 1.45;
}

.suggestion-action {
  padding: 4px 12px;
  border-radius: 8px;
  border: 1px solid rgba(42, 111, 210, 0.3);
  background: rgba(42, 111, 210, 0.08);
  color: #2a6fd2;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}

.buyer-panel {
  margin-top: 14px;
}

.buyer-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 14px;
}

.buyer-section {
  padding: 14px;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.6);
  border: 1px solid rgba(23, 50, 75, 0.08);
}

.buyer-section h3 {
  margin: 0 0 12px;
  font-size: 14px;
  font-weight: 700;
}

.buyer-bar {
  display: flex;
  border-radius: 10px;
  overflow: hidden;
  height: 32px;
}

.buyer-bar-segment {
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  font-weight: 700;
  color: #fff;
}

.buyer-bar-segment.new {
  background: #2a6fd2;
}

.buyer-bar-segment.old {
  background: #6f42c1;
}

.big-number {
  font-size: 28px;
  font-weight: 700;
  color: #2a6fd2;
  font-family: monospace;
}

.region-list {
  display: grid;
  gap: 6px;
}

.region-item {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
}

.region-name {
  width: 50px;
  flex-shrink: 0;
  font-weight: 600;
}

.region-bar-bg {
  flex: 1;
  height: 8px;
  border-radius: 4px;
  background: rgba(23, 50, 75, 0.06);
  overflow: hidden;
}

.region-bar-fill {
  height: 100%;
  border-radius: 4px;
  background: linear-gradient(90deg, #2a6fd2, #4da2f0);
  transition: width 0.6s ease;
}

.region-pct {
  width: 36px;
  text-align: right;
  font-weight: 700;
  font-family: monospace;
}

.freq-bars {
  display: grid;
  gap: 8px;
}

.freq-item {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
}

.freq-label {
  width: 50px;
  flex-shrink: 0;
  font-weight: 600;
}

.freq-bar-bg {
  flex: 1;
  height: 8px;
  border-radius: 4px;
  background: rgba(23, 50, 75, 0.06);
  overflow: hidden;
}

.freq-bar-fill {
  height: 100%;
  border-radius: 4px;
  background: linear-gradient(90deg, #388e3c, #66bb6a);
  transition: width 0.6s ease;
}

.freq-val {
  width: 36px;
  text-align: right;
  font-weight: 700;
  font-family: monospace;
}

@media (max-width: 1024px) {
  .top-grid {
    grid-template-columns: 1fr;
  }
  .buyer-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 760px) {
  .reason-analysis-page {
    padding: 16px;
  }

  .page-header {
    flex-direction: column;
  }

  .pie-container {
    flex-direction: column;
  }

  .suggestion-cards {
    grid-template-columns: 1fr;
  }
}
</style>
