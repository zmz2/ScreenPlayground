<template>
  <SchedulerAppShell>
    <div class="eta-dashboard">
      <div class="page-header">
        <h2 class="page-title">vesselsETA Tracking</h2>
        <div class="page-actions">
          <v-btn color="primary" size="small" variant="tonal" @click="refreshData">
            Refresh
          </v-btn>
        </div>
      </div>

      <!-- Status Summary -->
      <div class="status-row">
        <div v-for="s in statusCounts" :key="s.status" class="status-card">
          <div class="status-icon">{{ s.icon }}</div>
          <div class="status-info">
            <div class="status-value">{{ s.count }}</div>
            <div class="status-label">{{ s.label }}</div>
          </div>
        </div>
      </div>

      <!-- vesselsList -->
      <div class="section">
        <h3 class="section-title">Vessel Tracking</h3>
        <div class="vessel-list">
          <div
            v-for="vessel in sortedVessels"
            :key="vessel.id"
            class="vessel-card"
            :class="{ selected: selectedVessel === vessel.id, delayed: vessel.isDelayed }"
            @click="selectedVessel = vessel.id"
          >
            <div class="vessel-top">
              <div class="vessel-info">
                <div class="vessel-name">{{ vessel.name }}</div>
                <div class="vessel-service">{{ vessel.service }}</div>
              </div>
              <div class="vessel-status">
                <span class="status-badge" :class="vessel.statusClass">{{ vessel.statusText }}</span>
                <span v-if="vessel.isDelayed" class="delay-badge">Delayed {{ vessel.delayMinutes }}min</span>
              </div>
            </div>

            <div class="vessel-details">
              <div class="detail-item">
                <span class="detail-label">ETA</span>
                <span class="detail-value">{{ vessel.eta }}</span>
              </div>
              <div class="detail-item">
                <span class="detail-label">ETD</span>
                <span class="detail-value">{{ vessel.etd }}</span>
              </div>
              <div class="detail-item">
                <span class="detail-label">TEU</span>
                <span class="detail-value">{{ vessel.teu }}</span>
              </div>
              <div class="detail-item">
                <span class="detail-label">Berth</span>
                <span class="detail-value">{{ vessel.berth }}</span>
              </div>
            </div>

            <!-- Countdown -->
            <div class="countdown-section">
              <div class="countdown-label">Time to ETA</div>
              <div class="countdown" :class="vessel.countdownClass">{{ vessel.countdown }}</div>
              <div class="countdown-bar">
                <div class="countdown-progress" :class="vessel.progressClass" :style="{ width: vessel.progress + '%' }" />
              </div>
            </div>

            <!-- Location Info -->
            <div v-if="vessel.position" class="location-info">
              <span class="location-icon">📍</span>
              <span class="location-text">{{ vessel.position }}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </SchedulerAppShell>
</template>

<script setup>
  import { computed, onMounted, ref } from 'vue'
  import SchedulerAppShell from '@/apps/port-scheduler/components/SchedulerAppShell.vue'

  const selectedVessel = ref('')

  const statusCounts = ref([
    { status: 'arriving', icon: '🚢', label: 'Arriving', count: 3 },
    { status: 'berthed', icon: '⚓', label: 'Berthed', count: 4 },
    { status: 'working', icon: '🏗️', label: 'Working', count: 5 },
    { status: 'delayed', icon: '⏰', label: 'Delayed', count: 2 },
  ])

  const vessels = ref([
    {
      id: 'V1',
      name: 'Sea Breeze-35',
      service: 'Container',
      eta: '08:30',
      etd: '16:00',
      teu: 2400,
      berth: 'B1',
      status: 'arriving',
      statusClass: 'status-arriving',
      statusText: 'Arriving',
      isDelayed: false,
      delayMinutes: 0,
      countdown: '2h15m',
      countdownClass: 'countdown-normal',
      progress: 65,
      progressClass: 'progress-normal',
      position: 'from port 15nm',
    },
    {
      id: 'V2',
      name: 'Far Tide-72',
      service: 'Bulk',
      eta: '10:00',
      etd: '18:30',
      teu: 1800,
      berth: 'C1',
      status: 'berthed',
      statusClass: 'status-berthed',
      statusText: 'Berthed',
      isDelayed: false,
      delayMinutes: 0,
      countdown: 'Arrived',
      countdownClass: 'countdown-done',
      progress: 100,
      progressClass: 'progress-done',
      position: 'Berth C1',
    },
    {
      id: 'V3',
      name: 'Azure Port-18',
      service: 'RoRo',
      eta: '06:00',
      etd: '14:00',
      teu: 900,
      berth: 'S1',
      status: 'working',
      statusClass: 'status-working',
      statusText: 'Working',
      isDelayed: false,
      delayMinutes: 0,
      countdown: 'Done 65%',
      countdownClass: 'countdown-normal',
      progress: 65,
      progressClass: 'progress-normal',
      position: 'Berth S1 Working',
    },
    {
      id: 'V4',
      name: 'Wave Star-56',
      service: 'Reefer',
      eta: '07:00',
      etd: '12:00',
      teu: 600,
      berth: 'B2',
      status: 'delayed',
      statusClass: 'status-delayed',
      statusText: 'Delayed',
      isDelayed: true,
      delayMinutes: 45,
      countdown: 'DelayedMedium',
      countdownClass: 'countdown-delayed',
      progress: 80,
      progressClass: 'progress-delayed',
      position: 'Waiting in channel',
    },
    {
      id: 'V5',
      name: 'Ark Keeper-23',
      service: 'Container',
      eta: '09:30',
      etd: '17:00',
      teu: 3200,
      berth: 'C1',
      status: 'arriving',
      statusClass: 'status-arriving',
      statusText: 'Arriving',
      isDelayed: false,
      delayMinutes: 0,
      countdown: '3h45m',
      countdownClass: 'countdown-normal',
      progress: 40,
      progressClass: 'progress-normal',
      position: 'from port 28nm',
    },
    {
      id: 'V6',
      name: 'Sea Lantern-91',
      service: 'Bulk',
      eta: '11:00',
      etd: '19:30',
      teu: 1500,
      berth: 'S2',
      status: 'arriving',
      statusClass: 'status-arriving',
      statusText: 'Arriving',
      isDelayed: false,
      delayMinutes: 0,
      countdown: '5h15m',
      countdownClass: 'countdown-normal',
      progress: 25,
      progressClass: 'progress-normal',
      position: 'from port 42nm',
    },
    {
      id: 'V7',
      name: 'Star Anchor-44',
      service: 'Container',
      eta: '05:30',
      etd: '13:30',
      teu: 2800,
      berth: 'B1',
      status: 'working',
      statusClass: 'status-working',
      statusText: 'Working',
      isDelayed: false,
      delayMinutes: 0,
      countdown: 'Done 80%',
      countdownClass: 'countdown-normal',
      progress: 80,
      progressClass: 'progress-normal',
      position: 'Berth B1 Working',
    },
  ])

  const sortedVessels = computed(() => {
    const order = { delayed: 0, arriving: 1, working: 2, berthed: 3 }
    return [...vessels.value].sort((a, b) => (order[a.status] || 4) - (order[b.status] || 4))
  })

  function refreshData () {
    // Simulate refresh
    for (const v of vessels.value) {
      v.countdown = `${Math.floor(Math.random() * 10)}h${Math.floor(Math.random() * 60)}m`
    }
  }
</script>

<style scoped>
.eta-dashboard {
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

.status-row {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
  gap: 12px;
}

.status-card {
  background: #fff;
  border-radius: 12px;
  padding: 14px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
  display: flex;
  align-items: center;
  gap: 12px;
}

.status-icon {
  font-size: 28px;
}

.status-value {
  font-size: 24px;
  font-weight: 900;
  color: #333;
}

.status-label {
  font-size: 12px;
  color: #666;
}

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

.vessel-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.vessel-card {
  border: 2px solid #e0e0e0;
  border-radius: 10px;
  padding: 14px;
  cursor: pointer;
  transition: border-color 0.15s, box-shadow 0.15s;
}

.vessel-card:hover {
  border-color: #3498db;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
}

.vessel-card.selected {
  border-color: #3498db;
  background: rgba(52, 152, 219, 0.03);
}

.vessel-card.delayed {
  border-color: #e74c3c;
}

.vessel-top {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
}

.vessel-name {
  font-size: 16px;
  font-weight: 800;
  color: #333;
}

.vessel-service {
  font-size: 12px;
  color: #666;
  margin-top: 2px;
}

.vessel-status {
  display: flex;
  gap: 8px;
  align-items: center;
}

.status-badge {
  font-size: 11px;
  padding: 3px 10px;
  border-radius: 6px;
  font-weight: 600;
}

.status-badge.status-arriving {
  background: rgba(52, 152, 219, 0.1);
  color: #3498db;
}

.status-badge.status-berthed {
  background: rgba(46, 204, 113, 0.1);
  color: #2ecc71;
}

.status-badge.status-working {
  background: rgba(243, 156, 18, 0.1);
  color: #f39c12;
}

.status-badge.status-delayed {
  background: rgba(231, 76, 60, 0.1);
  color: #e74c3c;
}

.delay-badge {
  font-size: 10px;
  padding: 2px 6px;
  border-radius: 4px;
  background: #e74c3c;
  color: #fff;
  font-weight: 600;
}

.vessel-details {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 10px;
  margin-top: 12px;
  padding-top: 10px;
  border-top: 1px solid #f0f0f0;
}

.detail-label {
  font-size: 10px;
  color: #999;
  display: block;
}

.detail-value {
  font-size: 13px;
  font-weight: 600;
  color: #333;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
}

.countdown-section {
  margin-top: 10px;
  display: flex;
  align-items: center;
  gap: 10px;
}

.countdown-label {
  font-size: 10px;
  color: #999;
  white-space: nowrap;
}

.countdown {
  font-size: 13px;
  font-weight: 700;
  color: #3498db;
  white-space: nowrap;
}

.countdown.countdown-delayed { color: #e74c3c; }
.countdown.countdown-done { color: #2ecc71; }

.countdown-bar {
  flex: 1;
  height: 6px;
  background: #f0f0f0;
  border-radius: 3px;
  overflow: hidden;
}

.countdown-progress {
  height: 100%;
  border-radius: 3px;
  transition: width 0.3s;
}

.countdown-progress.progress-normal { background: #3498db; }
.countdown-progress.progress-done { background: #2ecc71; }
.countdown-progress.progress-delayed { background: #e74c3c; }

.location-info {
  margin-top: 8px;
  font-size: 11px;
  color: #666;
  display: flex;
  align-items: center;
  gap: 4px;
}
</style>
