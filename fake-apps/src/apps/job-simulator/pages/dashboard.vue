<template>
  <JobSimulatorLayout :current-page="currentPage">
    <main class="job-stage-layout">
      <section class="job-page-grid">
        <!-- Competitiveness Index -->
        <article class="job-panel index-panel">
          <header class="job-head">
            <div>
              <h2>Job Search Competitiveness Index</h2>
              <p>Generated from resume, application, interview, and offer data.</p>
            </div>
          </header>

          <div class="index-display">
            <div class="index-circle" :style="{ background: `conic-gradient(${indexColor} ${indexValue}%, #e0e0e0 0)` }">
              <div class="index-value">{{ indexValue }}</div>
              <div class="index-label">/ 100</div>
            </div>
            <div class="index-breakdown">
              <div class="breakdown-item">
                <span>Resume Completeness</span>
                <strong>{{ resumeCompletion }}%</strong>
              </div>
              <div class="breakdown-item">
                <span>Interview Rate</span>
                <strong>{{ interviewRate }}%</strong>
              </div>
              <div class="breakdown-item">
                <span>Offer Rate</span>
                <strong>{{ offerRate }}%</strong>
              </div>
            </div>
          </div>
        </article>

        <!-- Ability Radar Chart -->
        <article class="job-panel radar-panel">
          <header class="job-head">
            <div>
              <h2>Ability Radar Chart</h2>
              <p>Visualized based on interview results and skill tags.</p>
            </div>
          </header>

          <div class="radar-container">
            <svg class="radar-chart" viewBox="0 0 200 200">
              <!-- Background Grid -->
              <polygon class="radar-grid" :points="gridPoints(1)" />
              <polygon class="radar-grid" :points="gridPoints(2)" />
              <polygon class="radar-grid" :points="gridPoints(3)" />
              <polygon class="radar-grid" :points="gridPoints(4)" />
              <polygon class="radar-grid radar-grid-outer" :points="gridPoints(5)" />

              <!-- Axis Lines -->
              <line
                v-for="(point, idx) in axisPoints"
                :key="idx"
                class="radar-axis"
                x1="100"
                :x2="point.x"
                y1="100"
                :y2="point.y"
              />

              <!-- Data Area -->
              <polygon class="radar-data" :points="dataPoints" />
              <polygon class="radar-data-line" fill="none" :points="dataPoints" />

              <!-- Data Point -->
              <circle
                v-for="(point, idx) in dataCirclePoints"
                :key="idx"
                class="radar-dot"
                :cx="point.x"
                :cy="point.y"
                r="3"
              />

              <!-- Labels -->
              <text class="radar-label" text-anchor="middle" x="100" y="12">Communication {{ radar.communication }}</text>
              <text class="radar-label" text-anchor="start" x="190" y="72">Logic {{ radar.logic }}</text>
              <text class="radar-label" text-anchor="end" x="170" y="188">Professional {{ radar.professional }}</text>
              <text class="radar-label" text-anchor="start" x="30" y="188">Stress Resistance {{ radar.stress }}</text>
              <text class="radar-label" text-anchor="end" x="10" y="72">English {{ radar.english }}</text>
            </svg>
          </div>
        </article>

        <!-- Growth Trajectory -->
        <article class="job-panel growth-panel">
          <header class="job-head">
            <div>
              <h2>Growth Trajectory</h2>
              <p>Tracks competitiveness index changes over time.</p>
            </div>
          </header>

          <div v-if="store.growthHistory.length === 0" class="empty-growth">
            <p>No growth data yet. Will be recorded automatically after applications/interviews/offers.</p>
          </div>

          <div v-else class="growth-chart">
            <svg class="growth-svg" :viewBox="`0 0 ${chartWidth} ${chartHeight}`">
              <!-- Grid Lines -->
              <line
                v-for="y in [0, 25, 50, 75, 100]"
                :key="y"
                class="growth-grid-line"
                x1="40"
                :x2="chartWidth - 10"
                :y1="yToSvg(y)"
                :y2="yToSvg(y)"
              />

              <!-- Data Line -->
              <polyline
                class="growth-line"
                fill="none"
                :points="growthLinePoints"
              />

              <!-- Data Point -->
              <circle
                v-for="(point, idx) in growthDataPoints"
                :key="idx"
                class="growth-dot"
                :cx="point.x"
                :cy="point.y"
                r="4"
              />
              <text
                v-for="(point, idx) in growthDataPoints"
                :key="idx"
                class="growth-value-label"
                text-anchor="middle"
                :x="point.x"
                :y="point.y - 10"
              >{{ point.value }}</text>

              <!-- Y-Axis Labels -->
              <text
                v-for="y in [0, 25, 50, 75, 100]"
                :key="y"
                class="growth-axis-label"
                text-anchor="end"
                x="35"
                :y="yToSvg(y) + 4"
              >{{ y }}</text>
            </svg>
          </div>
        </article>

        <!-- Strategy Suggestions -->
        <article class="job-panel strategy-panel">
          <header class="job-head">
            <div>
              <h2>Strategy Suggestions</h2>
              <p>Specific action suggestions based on ability weaknesses.</p>
            </div>
          </header>

          <div class="suggestion-list">
            <div v-for="(suggestion, idx) in store.strategySuggestions" :key="idx" class="suggestion-item">
              <span class="suggestion-icon">💡</span>
              <p>{{ suggestion }}</p>
            </div>
          </div>

          <div class="dashboard-actions">
            <RouterLink class="job-btn" to="/apps/job-simulator/resume">Optimize Resume</RouterLink>
            <RouterLink class="job-btn ghost" to="/apps/job-simulator/interview">Interview Prep</RouterLink>
          </div>
        </article>
      </section>
    </main>
  </JobSimulatorLayout>
</template>

<script setup>
  import { computed, onMounted } from 'vue'
  import JobSimulatorLayout from '@/apps/job-simulator/components/JobSimulatorLayout.vue'
  import { enterJobStage } from '@/apps/job-simulator/components/stageRuntime'
  import { useJobSimulatorStore } from '@/apps/job-simulator/stores/jobSimulator'
  import '@/apps/job-simulator/components/job-simulator-pages.css'

  const store = useJobSimulatorStore()
  const currentPage = 'dashboard'

  const chartWidth = 400
  const chartHeight = 200

  const indexValue = computed(() => store.competitivenessIndex)

  const indexColor = computed(() => {
    if (indexValue.value >= 80) return '#22b48a'
    if (indexValue.value >= 60) return '#2e8bc0'
    if (indexValue.value >= 40) return '#ffc107'
    return '#dc3545'
  })

  const resumeCompletion = computed(() => {
    if (store.resumes.length === 0) return 0
    return Math.max(...store.resumes.map(r => {
      const checks = ['avatar', 'name', 'intent', 'education', 'work', 'project', 'skills', 'summary']
      return checks.filter(k => Array.isArray(r[k]) ? r[k].length > 0 : String(r[k] || '').trim()).length / checks.length * 100
    }))
  })

  const interviewRate = computed(() => {
    const total = store.applications.length
    if (total === 0) return 0
    const interviews = store.applications.filter(a =>
      a.stage === 'Interview Invited' || a.stage === 'Awaiting Result' || a.stage === 'Offer Received',
    ).length
    return Math.round(interviews / total * 1000) / 10
  })

  const offerRate = computed(() => {
    const total = store.applications.length
    if (total === 0) return 0
    const offers = store.applications.filter(a => a.stage === 'Offer Received').length
    return Math.round(offers / total * 1000) / 10
  })

  const radar = computed(() => store.abilityRadar || { communication: 0, logic: 0, professional: 0, stress: 0, english: 0 })

  function gridPoints (level) {
    const r = level * 18
    const cx = 100
    const cy = 100
    const angles = [-90, -18, 54, 126, 198].map(a => a * Math.PI / 180)
    return angles.map(a => `${cx + r * Math.cos(a)},${cy + r * Math.sin(a)}`).join(` `)
  }

  const axisPoints = computed(() => {
    const r = 90
    const cx = 100
    const cy = 100
    const angles = [-90, -18, 54, 126, 198].map(a => a * Math.PI / 180)
    return angles.map(a => ({ x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) }))
  })

  const dataPoints = computed(() => {
    const r = 90
    const cx = 100
    const cy = 100
    const values = [
      radar.value.communication,
      radar.value.logic,
      radar.value.professional,
      radar.value.stress,
      radar.value.english,
    ]
    const angles = [-90, -18, 54, 126, 198].map(a => a * Math.PI / 180)
    return angles.map((a, i) => {
      const dist = (values[i] / 100) * r
      return `${cx + dist * Math.cos(a)},${cy + dist * Math.sin(a)}`
    }).join(' ')
  })

  const dataCirclePoints = computed(() => {
    const r = 90
    const cx = 100
    const cy = 100
    const values = [
      radar.value.communication,
      radar.value.logic,
      radar.value.professional,
      radar.value.stress,
      radar.value.english,
    ]
    const angles = [-90, -18, 54, 126, 198].map(a => a * Math.PI / 180)
    return angles.map((a, i) => {
      const dist = (values[i] / 100) * r
      return { x: cx + dist * Math.cos(a), y: cy + dist * Math.sin(a) }
    })
  })

  const growthDataPoints = computed(() => {
    const data = store.growthHistory
    if (data.length === 0) return []

    const stepX = (chartWidth - 60) / Math.max(1, data.length - 1)
    return data.map((d, i) => ({
      x: 45 + i * stepX,
      y: yToSvg(d.index),
      value: d.index,
    }))
  })

  const growthLinePoints = computed(() => {
    return growthDataPoints.value.map(p => `${p.x},${p.y}`).join(' ')
  })

  function yToSvg (y) {
    return chartHeight - 20 - (y / 100) * (chartHeight - 40)
  }

  function refreshDashboard () {
    store.updateDashboard()
  }

  onMounted(() => {
    enterJobStage(store, 'dashboard')
    refreshDashboard()
  })
</script>

<style scoped>
.index-panel {
  grid-column: span 4;
}

.radar-panel {
  grid-column: span 8;
}

.growth-panel {
  grid-column: span 7;
}

.strategy-panel {
  grid-column: span 5;
}

.index-display {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 20px;
}

.index-circle {
  width: 160px;
  height: 160px;
  border-radius: 50%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  background: conic-gradient(#2e8bc0 65%, #e0e0e0 0);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
}

.index-value {
  font-size: 42px;
  font-weight: 800;
  color: #fff;
}

.index-label {
  font-size: 14px;
  color: #fff;
  opacity: 0.8;
}

.index-breakdown {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.breakdown-item {
  display: flex;
  justify-content: space-between;
  padding: 8px 12px;
  background: #f9fbff;
  border-radius: 8px;
}

.breakdown-item span {
  color: #5f6f86;
}

.breakdown-item strong {
  color: #2e8bc0;
}

.radar-container {
  display: flex;
  justify-content: center;
  padding: 20px 0;
}

.radar-chart {
  width: 300px;
  height: 300px;
}

.radar-grid {
  fill: none;
  stroke: #e0e0e0;
  stroke-width: 1;
}

.radar-grid-outer {
  stroke: #d0d0d0;
  stroke-width: 1.5;
}

.radar-axis {
  stroke: #e0e0e0;
  stroke-width: 0.5;
}

.radar-data {
  fill: rgba(46, 139, 192, 0.2);
  stroke: none;
}

.radar-data-line {
  stroke: #2e8bc0;
  stroke-width: 2;
}

.radar-dot {
  fill: #2e8bc0;
}

.radar-label {
  font-size: 11px;
  fill: #4e6788;
  font-weight: 600;
}

.empty-growth {
  text-align: center;
  padding: 40px;
  color: #5f6f86;
}

.growth-chart {
  width: 100%;
}

.growth-svg {
  width: 100%;
  height: 200px;
}

.growth-grid-line {
  stroke: #f0f0f0;
  stroke-width: 1;
}

.growth-line {
  stroke: #2e8bc0;
  stroke-width: 2;
  fill: none;
}

.growth-dot {
  fill: #2e8bc0;
}

.growth-value-label {
  font-size: 10px;
  fill: #2e8bc0;
  font-weight: 700;
}

.growth-axis-label {
  font-size: 10px;
  fill: #5f6f86;
}

.suggestion-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-bottom: 16px;
}

.suggestion-item {
  display: flex;
  gap: 8px;
  align-items: flex-start;
  padding: 10px;
  background: #f9fbff;
  border-radius: 10px;
}

.suggestion-icon {
  font-size: 18px;
  flex-shrink: 0;
}

.suggestion-item p {
  margin: 0;
  font-size: 13px;
  color: #4e6788;
  line-height: 1.4;
}

.dashboard-actions {
  display: flex;
  gap: 8px;
}

@media (max-width: 1200px) {
  .index-panel,
  .radar-panel,
  .growth-panel,
  .strategy-panel {
    grid-column: span 12;
  }
}
</style>
