<template>
  <QualityAuditShell>
    <div class="qa-page">
      <header class="qa-head">
        <div>
          <p class="qa-kicker">SPC Statistical Process Control</p>
          <h2 class="qa-h2">Real-time Monitoring of Process Stability & Capability Index</h2>
          <p class="qa-lede">Control charts show process variation trends, CPK index evaluates process capability, achieving the shift from post-inspection to prevention.</p>
        </div>
      </header>

      <section class="qa-kpis">
        <v-card v-for="stat in store.spcCpkStats" :key="stat.id" class="qa-card" variant="outlined">
          <v-card-text>
            <p class="qa-stat-label">{{ stat.characteristic }}</p>
            <p class="qa-stat-value">{{ stat.cpk }}</p>
            <p class="qa-stat-note" :class="{ 'qa-stat-good': stat.cpk >= 1.33, 'qa-stat-bad': stat.cpk < 1.0 }">{{ stat.status }}</p>
          </v-card-text>
        </v-card>
      </section>

      <v-card class="qa-card" variant="outlined">
        <v-card-title class="qa-card-title">Control Chart - Select Characteristic</v-card-title>
        <v-card-text>
          <v-select
            v-model="store.selectedSpcId"
            density="compact"
            :items="store.spcData.map(s => ({ title: s.characteristic, value: s.id }))"
            label="Quality Characteristic"
            variant="outlined"
            @update:model-value="store.selectedSpcId = $event"
          />
        </v-card-text>
      </v-card>

      <v-card v-if="store.selectedSpc" class="qa-card" variant="outlined">
        <v-card-title class="qa-card-title">X-Bar Control Chart</v-card-title>
        <v-card-text>
          <div class="qa-chart-info">
            <span>Target: {{ store.selectedSpc.target }} {{ store.selectedSpc.unit }}</span>
            <span>USL: {{ store.selectedSpc.usL }} | LSL: {{ store.selectedSpc.lsl }}</span>
          </div>
          <div class="qa-chart">
            <div v-for="sample in store.selectedSpc.samples" :key="sample.id" class="qa-chart-bar">
              <div class="qa-chart-bar-inner" :style="{ height: `${(sample.values.reduce((a, b) => a + b, 0) / sample.values.length - store.selectedSpc.lsl) / (store.selectedSpc.usL - store.selectedSpc.lsl) * 100}%` }" />
              <div class="qa-chart-label">{{ sample.timestamp }}</div>
            </div>
          </div>
          <div class="qa-chart-legend">
            <span class="qa-legend-item"><span class="qa-legend-line qa-legend-usl" /> USL</span>
            <span class="qa-legend-item"><span class="qa-legend-line qa-legend-target" /> Target</span>
            <span class="qa-legend-item"><span class="qa-legend-line qa-legend-lsl" /> LSL</span>
          </div>
        </v-card-text>
      </v-card>

      <v-card v-if="store.selectedSpc" class="qa-card" variant="outlined">
        <v-card-title class="qa-card-title">Sample Data Details</v-card-title>
        <v-card-text>
          <v-table density="compact">
            <thead>
              <tr>
                <th>Sample ID</th>
                <th>Time</th>
                <th v-for="i in 5" :key="i">Value {{ i }}</th>
                <th>Mean</th>
                <th>Range</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="sample in store.selectedSpc.samples" :key="sample.id">
                <td>{{ sample.id }}</td>
                <td>{{ sample.timestamp }}</td>
                <td v-for="v in sample.values" :key="v">{{ v }}</td>
                <td>{{ (sample.values.reduce((a, b) => a + b, 0) / sample.values.length).toFixed(3) }}</td>
                <td>{{ (Math.max(...sample.values) - Math.min(...sample.values)).toFixed(3) }}</td>
              </tr>
            </tbody>
          </v-table>
        </v-card-text>
      </v-card>
    </div>
  </QualityAuditShell>
</template>

<script setup>
  import QualityAuditShell from '@/apps/quality-audit/components/QualityAuditShell.vue'
  import { useQualityAuditStore } from '@/apps/quality-audit/stores/qualityAudit'

  const store = useQualityAuditStore()
</script>

<style scoped>
.qa-page {
  display: grid;
  gap: 18px;
}

.qa-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 12px;
  padding: 16px;
  border: 1px solid rgba(12, 67, 130, 0.18);
  border-radius: 18px;
  background: rgba(255, 255, 255, 0.92);
}

.qa-kicker {
  margin: 0;
  font-size: 0.72rem;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  color: rgba(10, 108, 255, 0.78);
}

.qa-h2 {
  margin: 6px 0 0;
  font-size: 1.3rem;
  letter-spacing: -0.02em;
}

.qa-lede {
  margin: 8px 0 0;
  color: rgba(10, 31, 55, 0.78);
  max-width: 64ch;
}

.qa-kpis {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 12px;
}

.qa-card {
  border-radius: 18px;
  border-color: rgba(12, 67, 130, 0.18);
  background: rgba(255, 255, 255, 0.92);
}

.qa-card-title {
  font-weight: 850;
  letter-spacing: -0.02em;
}

.qa-stat-label {
  margin: 0;
  color: rgba(10, 31, 55, 0.72);
  font-size: 0.86rem;
}

.qa-stat-value {
  margin: 8px 0 0;
  font-weight: 900;
  font-size: 1.8rem;
  color: rgba(10, 31, 55, 0.92);
}

.qa-stat-note {
  margin: 6px 0 0;
  color: rgba(10, 31, 55, 0.74);
}

.qa-stat-good {
  color: #2e7d32 !important;
}

.qa-stat-bad {
  color: #c62828 !important;
}

.qa-chart-info {
  display: flex;
  justify-content: space-between;
  margin-bottom: 16px;
  font-size: 0.9rem;
  color: rgba(10, 31, 55, 0.72);
}

.qa-chart {
  display: flex;
  align-items: flex-end;
  gap: 8px;
  height: 200px;
  padding: 16px 0;
  border-bottom: 2px solid rgba(12, 67, 130, 0.18);
}

.qa-chart-bar {
  flex: 1;
  height: 100%;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  align-items: center;
}

.qa-chart-bar-inner {
  width: 100%;
  background: linear-gradient(180deg, rgba(10, 108, 255, 0.8), rgba(0, 179, 255, 0.6));
  border-radius: 4px 4px 0 0;
  min-height: 10%;
}

.qa-chart-label {
  margin-top: 8px;
  font-size: 0.7rem;
  color: rgba(10, 31, 55, 0.6);
}

.qa-chart-legend {
  display: flex;
  gap: 16px;
  margin-top: 12px;
}

.qa-legend-item {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 0.8rem;
}

.qa-legend-line {
  width: 20px;
  height: 3px;
  border-radius: 2px;
}

.qa-legend-usl {
  background: #c62828;
}

.qa-legend-target {
  background: #2e7d32;
}

.qa-legend-lsl {
  background: #c62828;
}
</style>
