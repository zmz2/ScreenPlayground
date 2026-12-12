<template>
  <SchedulerAppShell>
    <div class="analytics-dashboard">
      <div class="page-header">
        <h2 class="page-title">Berth KPI Analysis</h2>
        <div class="page-actions">
          <v-select
            v-model="selectedPeriod"
            density="compact"
            hide-details
            :items="periodOptions"
            style="width: 140px"
            variant="outlined"
            @update:model-value="loadData"
          />
        </div>
      </div>

      <!-- Core KPI -->
      <div class="kpi-row">
        <div class="kpi-card">
          <div class="kpi-icon">📊</div>
          <div class="kpi-content">
            <div class="kpi-value">{{ kpi.totalVessels }}</div>
            <div class="kpi-label">Total Berthings</div>
            <div class="kpi-trend" :class="kpi.vesselTrend "> 0 ? 'up ' : 'down>'
              {{ kpi.vesselTrend > 0 ? '↑ ' : '↓' }} {{ Math.abs(kpi.vesselTrend) }}%
            </div>
          </div>
        </div>
        <div class="kpi-card">
          <div class="kpi-icon">⏱️</div>
          <div class="kpi-content">
            <div class="kpi-value">{{ kpi.avgTurnaround }}h</div>
            <div class="kpi-label">Avg Turnaround</div>
            <div class="kpi-trend" :class="kpi.turnaroundTrend < 0 ? 'up' : 'down'">
              {{ kpi.turnaroundTrend < 0 ? '↓ ' : '↑' }} {{ Math.abs(kpi.turnaroundTrend) }}%
            </div>
          </div>
        </div>
        <div class="kpi-card">
          <div class="kpi-icon">📦</div>
          <div class="kpi-content">
            <div class="kpi-value">{{ kpi.totalTEU.toLocaleString() }}</div>
            <div class="kpi-label">Total Throughput (TEU)</div>
            <div class="kpi-trend" :class="kpi.teuTrend "> 0 ? 'up ' : 'down>'
              {{ kpi.teuTrend > 0 ? '↑ ' : '↓' }} {{ Math.abs(kpi.teuTrend) }}%
            </div>
          </div>
        </div>
        <div class="kpi-card">
          <div class="kpi-icon">🎯</div>
          <div class="kpi-content">
            <div class="kpi-value">{{ kpi.utilization }}%</div>
            <div class="kpi-label">Berth Utilization</div>
            <div class="kpi-trend" :class="kpi.utilTrend "> 0 ? 'up ' : 'down>'
              {{ kpi.utilTrend > 0 ? '↑ ' : '↓' }} {{ Math.abs(kpi.utilTrend) }}%
            </div>
          </div>
        </div>
      </div>

      <!-- Berth Comparison -->
      <div class="section">
        <h3 class="section-title">Berth Comparison</h3>
        <div class="berth-comparison">
          <div v-for="berth in berthStats" :key="berth.id" class="berth-stat">
            <div class="berth-header">
              <span class="berth-name">{{ berth.id }}</span>
              <span class="berth-util">{{ berth.utilization }}%</span>
            </div>
            <v-progress-linear
              class="mt-2"
              :color="utilColor(berth.utilization)"
              height="10"
              :model-value="berth.utilization"
              rounded
            />
            <div class="berth-details">
              <span>vessels: {{ berth.vesselCount }}</span>
              <span>TEU: {{ berth.teu.toLocaleString() }}</span>
              <span>Turnaround: {{ berth.avgHours }}h</span>
            </div>
          </div>
        </div>
      </div>

      <!-- Hourly Load Chart -->
      <div class="section">
        <h3 class="section-title">Hourly Load Distribution</h3>
        <div class="hourly-chart">
          <div class="hourly-row">
            <div class="hour-label">Berth</div>
            <div v-for="h in 24" :key="h" class="hour-cell">{{ String(h - 1).padStart(2, '0') }}</div>
          </div>
          <div v-for="berth in berthLoadMatrix" :key="berth.id" class="hourly-row">
            <div class="hour-label berth-label">{{ berth.id }}</div>
            <div
              v-for="load in berth.loads"
              :key="load.hour"
              class="hour-cell"
              :style="{ background: loadColor(load.value) }"
              :title="`${String(load.hour).padStart(2, `0`)}:00 - ${load.value}%`"
            >
              {{ load.value > 30 ? load.value: '' }}
            </div>
          </div>
        </div>
      </div>

      <!-- Job Statistics -->
      <div class="section">
        <h3 class="section-title">Service Type Distribution</h3>
        <div class="service-distribution">
          <div v-for="s in serviceStats" :key="s.name" class="service-item">
            <div class="service-header">
              <span class="service-name">{{ s.name }}</span>
              <span class="service-value">{{ s.count }} times  {{ s.teu.toLocaleString() }} TEU</span>
            </div>
            <v-progress-linear :color="s.color" height="8" :model-value="s.percentage" rounded />
          </div>
        </div>
      </div>
    </div>
  </SchedulerAppShell>
</template>

<script setup>
  import { onMounted, ref } from 'vue'
  import SchedulerAppShell from '@/apps/port-scheduler/components/SchedulerAppShell.vue'

  const selectedPeriod = ref('today')
  const periodOptions = [
    { title: 'Today', value: 'today' },
    { title: 'This Week', value: 'week' },
    { title: 'This Month', value: 'month' },
  ]

  const kpi = ref({
    totalVessels: 28,
    vesselTrend: 12,
    avgTurnaround: 6.8,
    turnaroundTrend: -5,
    totalTEU: 45_200,
    teuTrend: 8,
    utilization: 78,
    utilTrend: 3,
  })

  const berthStats = ref([
    { id: 'B1', utilization: 85, vesselCount: 8, teu: 15_800, avgHours: 7.2 },
    { id: 'B2', utilization: 72, vesselCount: 6, teu: 9200, avgHours: 5.8 },
    { id: 'C1', utilization: 91, vesselCount: 9, teu: 18_400, avgHours: 8.1 },
    { id: 'S1', utilization: 65, vesselCount: 5, teu: 7600, avgHours: 6.2 },
    { id: 'S2', utilization: 58, vesselCount: 4, teu: 5200, avgHours: 4.5 },
  ])

  const serviceStats = ref([
    { name: 'Container', count: 15, teu: 28_000, percentage: 62, color: '#3498db' },
    { name: 'Bulk', count: 6, teu: 9200, percentage: 20, color: '#2ecc71' },
    { name: 'RoRo', count: 4, teu: 5000, percentage: 11, color: '#f39c12' },
    { name: 'Reefer', count: 3, teu: 3000, percentage: 7, color: '#e74c3c' },
  ])

  function utilColor (value) {
    if (value < 50) return 'success'
    if (value < 75) return 'primary'
    if (value < 90) return 'warning'
    return 'error'
  }

  function loadColor (value) {
    if (value < 30) return '#e8f5e9'
    if (value < 60) return '#bbdefb'
    if (value < 80) return '#fff9c4'
    return '#ffcdd2'
  }

  const berthLoadMatrix = ref([
    { id: 'B1', loads: Array.from({ length: 24 }, (_, i) => ({ hour: i, value: [20, 15, 10, 10, 15, 35, 65, 80, 90, 85, 75, 80, 85, 90, 80, 70, 60, 50, 40, 30, 25, 20, 15, 10][i] })) },
    { id: 'B2', loads: Array.from({ length: 24 }, (_, i) => ({ hour: i, value: [15, 10, 10, 5, 10, 25, 50, 65, 70, 75, 70, 65, 70, 75, 65, 55, 45, 35, 25, 20, 15, 10, 10, 5][i] })) },
    { id: 'C1', loads: Array.from({ length: 24 }, (_, i) => ({ hour: i, value: [30, 20, 15, 10, 20, 45, 75, 85, 95, 90, 85, 90, 95, 100, 90, 80, 70, 60, 50, 40, 35, 25, 20, 15][i] })) },
    { id: 'S1', loads: Array.from({ length: 24 }, (_, i) => ({ hour: i, value: [10, 10, 5, 5, 10, 20, 40, 55, 65, 70, 65, 60, 65, 70, 60, 50, 40, 30, 20, 15, 10, 10, 5, 5][i] })) },
    { id: 'S2', loads: Array.from({ length: 24 }, (_, i) => ({ hour: i, value: [5, 5, 5, 5, 5, 15, 30, 45, 55, 60, 55, 50, 55, 60, 50, 40, 30, 20, 15, 10, 5, 5, 5, 5][i] })) },
  ])

  function loadData () {
    const multiplier = selectedPeriod.value === 'week' ? 7 : (selectedPeriod.value === 'month' ? 30 : 1)
    kpi.value = {
      totalVessels: Math.round(28 * multiplier * (0.8 + Math.random() * 0.4)),
      vesselTrend: Math.round(-15 + Math.random() * 30),
      avgTurnaround: Math.round((5 + Math.random() * 4) * 10) / 10,
      turnaroundTrend: Math.round(-10 + Math.random() * 20),
      totalTEU: Math.round(45_200 * multiplier * (0.7 + Math.random() * 0.6)),
      teuTrend: Math.round(-10 + Math.random() * 20),
      utilization: Math.round(60 + Math.random() * 35),
      utilTrend: Math.round(-5 + Math.random() * 10),
    }
  }
</script>

<style scoped>
.analytics-dashboard {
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

.kpi-row {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 12px;
}

.kpi-card {
  background: #fff;
  border-radius: 12px;
  padding: 16px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
  display: flex;
  gap: 14px;
}

.kpi-icon {
  font-size: 32px;
}

.kpi-value {
  font-size: 28px;
  font-weight: 900;
  color: #333;
  line-height: 1.2;
}

.kpi-label {
  font-size: 12px;
  color: #666;
  margin-top: 4px;
}

.kpi-trend {
  font-size: 11px;
  margin-top: 4px;
  font-weight: 600;
}

.kpi-trend.up { color: #2ecc71; }
.kpi-trend.down { color: #e74c3c; }

.section {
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

.berth-comparison {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 12px;
}

.berth-stat {
  padding: 12px;
  background: #f8f9fa;
  border-radius: 8px;
}

.berth-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.berth-name {
  font-weight: 700;
  font-size: 14px;
  color: #333;
}

.berth-util {
  font-size: 14px;
  font-weight: 700;
  color: #3498db;
}

.berth-details {
  display: flex;
  justify-content: space-between;
  margin-top: 8px;
  font-size: 11px;
  color: #999;
}

.hourly-chart {
  overflow-x: auto;
}

.hourly-row {
  display: flex;
  align-items: center;
  border-bottom: 1px solid #f0f0f0;
}

.hour-label {
  width: 50px;
  font-size: 12px;
  color: #666;
  font-weight: 600;
  flex-shrink: 0;
}

.berth-label {
  color: #333;
}

.hour-cell {
  width: 36px;
  height: 28px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 9px;
  color: #666;
  flex-shrink: 0;
  border-right: 1px solid rgba(0, 0, 0, 0.03);
}

.service-distribution {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.service-item {
  padding: 8px 0;
}

.service-header {
  display: flex;
  justify-content: space-between;
  margin-bottom: 4px;
}

.service-name {
  font-weight: 600;
  font-size: 13px;
  color: #333;
}

.service-value {
  font-size: 12px;
  color: #666;
}
</style>
