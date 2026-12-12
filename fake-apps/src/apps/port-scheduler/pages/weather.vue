<template>
  <SchedulerAppShell>
    <div class="weather-dashboard">
      <div class="page-header">
        <h2 class="page-title">Weather & Tide Monitor</h2>
        <div class="page-actions">
          <v-btn color="primary" size="small" variant="tonal" @click="refreshWeather">
            Refresh Data
          </v-btn>
        </div>
      </div>

      <div class="weather-grid">
        <!-- dDevice card -->
        <div class="weather-card">
          <div class="card-icon">🌤️</div>
          <div class="card-content">
            <div class="weather-temp">{{ weather.temperature }}°C</div>
            <div class="weather-desc">{{ weather.description }}</div>
            <div class="weather-detail">Feels Like {{ weather.feelsLike }}°C</div>
          </div>
        </div>

        <!-- WinddirectionWind  -->
        <div class="weather-card">
          <div class="card-icon">💨</div>
          <div class="card-content">
            <div class="wind-speed">{{ weather.windSpeed }} m/s</div>
            <div class="wind-desc">{{ weather.windDir }}</div>
            <div class="weather-detail">Gust {{ weather.windGust }} m/s</div>
          </div>
        </div>

        <!-- Visibility -->
        <div class="weather-card">
          <div class="card-icon">👁️</div>
          <div class="card-content">
            <div class="weather-value">{{ weather.visibility }} km</div>
            <div class="weather-desc">Visibility</div>
            <div class="weather-detail" :class="weather.visibilityStatus">{{ weather.visibilityStatus }}</div>
          </div>
        </div>

        <!-- tideStatus -->
        <div class="weather-card" :class="tideStatusClass">
          <div class="card-icon">🌊</div>
          <div class="card-content">
            <div class="weather-value">{{ tide.currentLevel }} m</div>
            <div class="weather-desc">Current Tide Level</div>
            <div class="weather-detail">{{ tide.trend }}</div>
          </div>
        </div>
      </div>

      <!-- Tidal curve -->
      <div class="tide-chart">
        <h3 class="section-title">Tidal Curve Today</h3>
        <div class="chart-container">
          <div class="chart-left">
            <div class="chart-label">Tide Level (m)</div>
          </div>
          <div class="chart-body">
            <div class="chart-grid">
              <div v-for="h in tideHeights" :key="h.label" class="grid-row">
                <span class="grid-label">{{ h.label }}</span>
                <div class="grid-line" />
              </div>
            </div>
            <div class="tide-svg">
              <svg preserveAspectRatio="none" :viewBox="tideSvgViewBox">
                <polyline
                  fill="none"
                  :points="tidePolyPoints"
                  stroke="#3498db"
                  stroke-width="3"
                />
                <polyline
                  fill="url(#tideGradient)"
                  opacity="0.3"
                  :points="tidePolyPoints"
                  stroke="none"
                />
                <defs>
                  <linearGradient
                    id="tideGradient"
                    x1="0"
                    x2="0"
                    y1="0"
                    y2="1"
                  >
                    <stop offset="0%" stop-color="#3498db" />
                    <stop offset="100%" stop-color="#3498db" stop-opacity="0" />
                  </linearGradient>
                </defs>
                <!-- Current TimeMark -->
                <line
                  stroke="#e74c3c"
                  stroke-dasharray="5,5"
                  stroke-width="2"
                  :x1="currentTimeMark"
                  :x2="currentTimeMark"
                  y1="0"
                  y2="200"
                />
                <text
                  fill="#e74c3c"
                  font-size="12"
                  text-anchor="middle"
                  :x="currentTimeMark"
                  y="190"
                >Now</text>
              </svg>
            </div>
            <div class="chart-time-labels">
              <span v-for="label in tideTimeLabels" :key="label" class="time-label">{{ label }}</span>
            </div>
          </div>
        </div>
        <div class="tide-events">
          <div v-for="e in tideEvents" :key="e.time" class="tide-event">
            <span class="event-icon">{{ e.type === 'high' ? '🌊 ' : '🏖️' }}</span>
            <span class="event-time">{{ e.time }}</span>
            <span class="event-level">{{ e.level }} m</span>
          </div>
        </div>
      </div>

      <!-- dAir warning -->
      <div class="alerts-section">
        <h3 class="section-title">Alerts</h3>
        <div class="alert-list">
          <div v-for="alert in weatherAlerts" :key="alert.id" class="alert-item" :class="alert.level">
            <span class="alert-icon">{{ alert.level === 'red' ? '🔴 ' : alert.level === 'orange' ? '🟠 ' : '🟡' }}</span>
            <span class="alert-title">{{ alert.title }}</span>
            <span class="alert-desc">{{ alert.desc }}</span>
          </div>
          <div v-if="weatherAlerts.length === 0" class="alert-none">
            No active alerts ✅
          </div>
        </div>
      </div>

      <!-- Job impactAssessment -->
      <div class="impact-section">
        <h3 class="section-title">Weather Impact Assessment</h3>
        <div class="impact-grid">
          <div v-for="impact in operationImpacts" :key="impact.name" class="impact-item">
            <div class="impact-header">
              <span class="impact-name">{{ impact.name }}</span>
              <span class="impact-status" :class="impact.status">{{ impact.statusText }}</span>
            </div>
            <v-progress-linear
              class="mt-2"
              :color="impactColor(impact.impact)"
              height="8"
              :model-value="impact.impact"
              rounded
            />
            <div class="impact-detail">{{ impact.detail }}</div>
          </div>
        </div>
      </div>
    </div>
  </SchedulerAppShell>
</template>

<script setup>
  import { computed, onMounted, ref } from 'vue'
  import SchedulerAppShell from '@/apps/port-scheduler/components/SchedulerAppShell.vue'

  const weather = ref({
    temperature: 18,
    feelsLike: 16,
    description: 'Partly Cloudy',
    windSpeed: 6.5,
    windGust: 9.2,
    windDir: 'SE Wind Force 3',
    visibility: 8.5,
    visibilityStatus: 'Good',
    humidity: 72,
    pressure: 1013,
  })

  const tide = ref({
    currentLevel: 3.2,
    trend: 'Rising',
    nextHigh: '14:30',
    nextLow: '20:15',
  })

  const tideData = ref([2.1, 2.4, 2.8, 3.2, 3.5, 3.8, 4, 3.9, 3.6, 3.2, 2.8, 2.5, 2.3, 2.6, 3, 3.4, 3.7, 3.9, 4.1, 3.8, 3.4, 3, 2.6, 2.3])

  const tideEvents = ref([
    { time: '02:15', level: 2.1, type: 'low' },
    { time: '08:40', level: 4, type: 'high' },
    { time: '14:30', level: 2.3, type: 'low' },
    { time: '20:50', level: 4.1, type: 'high' },
  ])

  const weatherAlerts = ref([
    { id: 1, level: 'orange', title: 'Strong Wind Warning', desc: 'Wind force 6-7 tonight. Secure equipment' },
    { id: 2, level: 'yellow', title: 'Fog Warning', desc: 'Visibility may drop below 2km tomorrow' },
  ])

  function refreshWeather () {
    // Simulate refresh
    weather.value.temperature = Math.round((15 + Math.random() * 8) * 10) / 10
    weather.value.windSpeed = Math.round((4 + Math.random() * 6) * 10) / 10
    weather.value.windGust = Math.round((weather.value.windSpeed + 2 + Math.random() * 3) * 10) / 10
  }

  const tideHeights = [
    { label: '5.0' },
    { label: '4.0' },
    { label: '3.0' },
    { label: '2.0' },
  ]

  const tideTimeLabels = ['00:00', '04:00', '08:00', '12:00', '16:00', '20:00']

  const tideSvgViewBox = computed(() => `0 0 ${tideData.value.length * 30} 200`)

  const tidePolyPoints = computed(() => {
    return tideData.value.map((v, i) => {
      const x = i * 30
      const y = 200 - ((v - 2) / 2.5) * 200
      return `${x},${y}`
    }).join(' ')
  })

  const currentTimeMark = computed(() => {
    const now = new Date()
    const hours = now.getHours() + now.getMinutes() / 60
    return (hours / 24) * (tideData.value.length - 1) * 30
  })

  const tideStatusClass = computed(() => {
    if (tide.value.currentLevel > 3.5) return 'tide-high'
    if (tide.value.currentLevel < 2.5) return 'tide-low'
    return ''
  })

  const operationImpacts = ref([
    { name: 'Quay Crane Ops', status: 'safe', statusText: 'Normal', impact: 15, detail: 'Wind 6.5m/s, within safe range' },
    { name: 'Vessel Berthing', status: 'caution', statusText: 'Caution', impact: 45, detail: 'Tide level 3.2m, large-scale vessels need caution due to draft' },
    { name: 'Truck Transport', status: 'safe', statusText: 'Normal', impact: 20, detail: 'Visibility Good, Transport Normal' },
    { name: 'Yard Operations', status: 'safe', statusText: 'Normal', impact: 25, detail: 'Air suitable, Job Normal' },
  ])

  function impactColor (value) {
    if (value < 30) return 'success'
    if (value < 60) return 'warning'
    return 'error'
  }
</script>

<style scoped>
.weather-dashboard {
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.page-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.page-title {
  font-size: 18px;
  font-weight: 700;
  margin: 0;
  color: #333;
}

.page-actions {
  display: flex;
  gap: 8px;
}

.weather-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 12px;
}

.weather-card {
  background: #fff;
  border-radius: 12px;
  padding: 16px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
  display: flex;
  align-items: center;
  gap: 14px;
}

.card-icon {
  font-size: 32px;
}

.card-content {
  flex: 1;
}

.weather-temp, .weather-value, .wind-speed {
  font-size: 28px;
  font-weight: 900;
  color: #333;
  line-height: 1.2;
}

.weather-desc {
  font-size: 13px;
  color: #666;
  margin-top: 4px;
}

.weather-detail {
  font-size: 11px;
  color: #999;
  margin-top: 2px;
}

.weather-detail.good { color: #2ecc71; }
.weather-detail.fair { color: #f39c12; }
.weather-detail.poor { color: #e74c3c; }

.tide-chart {
  background: #fff;
  border-radius: 12px;
  padding: 16px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
}

.section-title {
  font-size: 15px;
  font-weight: 700;
  margin: 0 0 12px;
  color: #333;
}

.chart-container {
  display: flex;
  gap: 8px;
  min-height: 200px;
}

.chart-left {
  width: 60px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #999;
  font-size: 12px;
}

.chart-body {
  flex: 1;
  position: relative;
}

.chart-grid {
  position: absolute;
  inset: 0;
}

.grid-row {
  position: relative;
  height: 50px;
  display: flex;
  align-items: center;
}

.grid-label {
  position: absolute;
  left: 0;
  width: 30px;
  font-size: 10px;
  color: #999;
}

.grid-line {
  margin-left: 35px;
  height: 1px;
  background: #f0f0f0;
  flex: 1;
}

.tide-svg {
  width: 100%;
  height: 200px;
  position: relative;
  z-index: 1;
}

.chart-time-labels {
  display: flex;
  justify-content: space-between;
  padding: 4px 0;
  border-top: 1px solid #eee;
}

.time-label {
  font-size: 10px;
  color: #999;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
}

.tide-events {
  display: flex;
  gap: 16px;
  margin-top: 12px;
  padding-top: 12px;
  border-top: 1px solid #eee;
}

.tide-event {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: #666;
}

.event-time {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-weight: 700;
}

.alerts-section {
  background: #fff;
  border-radius: 12px;
  padding: 16px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
}

.alert-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.alert-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 14px;
  border-radius: 8px;
  background: #f8f9fa;
  border-left: 4px solid #f39c12;
}

.alert-item.red {
  border-left-color: #e74c3c;
  background: rgba(231, 76, 60, 0.05);
}

.alert-item.orange {
  border-left-color: #f39c12;
}

.alert-item.yellow {
  border-left-color: #f1c40f;
}

.alert-title {
  font-weight: 700;
  font-size: 13px;
  color: #333;
}

.alert-desc {
  font-size: 12px;
  color: #666;
}

.alert-none {
  text-align: center;
  color: #2ecc71;
  font-size: 14px;
  padding: 20px;
}

.impact-section {
  background: #fff;
  border-radius: 12px;
  padding: 16px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
}

.impact-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  gap: 12px;
}

.impact-item {
  padding: 12px;
  border-radius: 8px;
  background: #f8f9fa;
}

.impact-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.impact-name {
  font-weight: 700;
  font-size: 13px;
  color: #333;
}

.impact-status {
  font-size: 11px;
  padding: 2px 8px;
  border-radius: 4px;
  font-weight: 600;
}

.impact-status.safe {
  background: rgba(46, 204, 113, 0.1);
  color: #2ecc71;
}

.impact-status.caution {
  background: rgba(243, 156, 18, 0.1);
  color: #f39c12;
}

.impact-status.danger {
  background: rgba(231, 76, 60, 0.1);
  color: #e74c3c;
}

.impact-detail {
  font-size: 11px;
  color: #999;
  margin-top: 6px;
}
</style>
