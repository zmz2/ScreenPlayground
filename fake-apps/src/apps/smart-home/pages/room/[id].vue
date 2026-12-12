<template>
  <v-container class="room-detail-page py-6" data-testid="smart-room-detail-root">
    <section class="detail-header">
      <div>
        <p class="eyebrow">Room Info</p>
        <h1 data-testid="smart-room-detail-name">{{ room?.name || 'Room Details' }}</h1>
        <p class="subtitle">{{ room?.quickLine || 'Loading room status...' }}</p>
      </div>
      <div class="header-actions">
        <v-btn color="secondary" size="small" variant="text" @click="router.push('/apps/smart-home')">Back to Home</v-btn>
        <v-btn color="primary" size="small" variant="tonal" @click="store.saveCheckpoint('home', route.fullPath)">Save Current State</v-btn>
      </div>
    </section>

    <section class="summary-grid mt-4">
      <article class="summary-card">
        <p class="label">Room Alerts</p>
        <strong>{{ room?.alertCount || 0 }}</strong>
        <span>{{ openRoomAlerts.length > 0 ? 'Pending alerts exist' : 'No pending alerts' }}</span>
      </article>
      <article class="summary-card">
        <p class="label">Room Energy</p>
        <strong>{{ room?.energyNow || 0 }} W</strong>
        <span>Temperature {{ room?.climate?.temperature || '--' }}° · Humidity {{ room?.climate?.humidity || '--' }}%</span>
      </article>
      <article class="summary-card">
        <p class="label">Devices Online</p>
        <strong>{{ room?.onlineCount || 0 }}/{{ room?.deviceCount || 0 }}</strong>
        <span>{{ room?.onCount || 0 }} currently working</span>
      </article>
    </section>

    <section class="detail-grid mt-4">
      <article class="device-panel">
        <div class="panel-head">
          <div>
            <p class="label">Device Control</p>
            <h2>Manage Devices in This Room</h2>
          </div>
          <div class="panel-actions">
            <v-btn color="primary" size="small" variant="tonal" @click="store.batchToggleRoom(room?.id, true)">Turn All On</v-btn>
            <v-btn color="secondary" size="small" variant="text" @click="store.batchToggleRoom(room?.id, false)">Turn All Off</v-btn>
          </div>
        </div>
        <div class="device-grid">
          <DeviceCard
            v-for="device in roomDevices"
            :key="device.id"
            :device="device"
            @toggle="store.toggleDevice"
            @update-level="store.setDeviceLevel"
          />
        </div>
        <p v-if="roomDevices.length === 0" class="empty-state">This room has no devices yet.</p>
      </article>

      <article class="side-panel">
        <section class="sub-card">
          <div class="panel-head">
            <div>
              <p class="label">Related Alerts</p>
              <h3>Alert Overview</h3>
            </div>
            <v-btn color="secondary" size="small" variant="text" @click="router.push('/apps/smart-home/alerts')">Open Alerts Page</v-btn>
          </div>
          <div class="mini-list">
            <article v-for="alert in openRoomAlerts.slice(0, 3)" :key="alert.id" class="mini-item">
              <div>
                <strong>{{ alert.title }}</strong>
                <p>{{ alert.deviceName }} · {{ alert.severity }}</p>
              </div>
              <v-btn color="warning" size="x-small" variant="tonal" @click="resolveAndOpenAlert(alert.id)">Handled</v-btn>
            </article>
            <p v-if="openRoomAlerts.length === 0" class="empty-state">No pending alerts.</p>
          </div>
        </section>

        <section class="sub-card">
          <div class="panel-head">
            <div>
              <p class="label">Automation Suggestions</p>
              <h3>Automations Related to This Room</h3>
            </div>
            <v-btn color="secondary" size="small" variant="text" @click="router.push('/apps/smart-home/automations')">Open Rules Page</v-btn>
          </div>
          <div class="mini-list">
            <article v-for="item in suggestedAutomations" :key="item.id" class="mini-item">
              <div>
                <strong>{{ item.name || item.trigger }}</strong>
                <p>{{ item.trigger }}</p>
              </div>
              <v-chip size="small">{{ item.enabled ? 'Active' : 'Paused' }}</v-chip>
            </article>
            <p v-if="suggestedAutomations.length === 0" class="empty-state">No rules yet. Go to rules page to create one.</p>
          </div>
        </section>

        <section class="sub-card">
          <div class="panel-head">
            <div>
              <p class="label">Next Steps</p>
              <h3>Follow-up Actions</h3>
            </div>
          </div>
          <div class="next-actions">
            <v-btn block color="primary" @click="router.push('/apps/smart-home/automations')">Continue with Automation</v-btn>
            <v-btn block color="warning" variant="tonal" @click="router.push('/apps/smart-home/alerts')">Continue Handling Alerts</v-btn>
            <v-btn block color="secondary" variant="text" @click="router.push('/apps/smart-home/history')">View Activity Feed</v-btn>
          </div>
        </section>
      </article>
    </section>
  </v-container>
</template>

<script setup>
  import { computed, onMounted, watch } from 'vue'
  import { onBeforeRouteLeave, useRoute, useRouter } from 'vue-router'
  import DeviceCard from '@/apps/smart-home/components/DeviceCard.vue'
  import { useSmartHomeStore } from '@/apps/smart-home/stores/smartHome'

  const store = useSmartHomeStore()
  const route = useRoute()
  const router = useRouter()

  const room = computed(() => store.rooms.find(item => item.id === store.selectedRoomId) || null)
  const roomDevices = computed(() => store.selectedRoomDevices || [])
  const openRoomAlerts = computed(() => {
    const roomId = room.value?.id
    if (!roomId) return []
    return (store.alerts || []).filter(item => item.roomId === roomId && item.status !== 'resolved')
  })
  const suggestedAutomations = computed(() => (store.automations || []).slice(0, 4))

  function syncRoom () {
    const roomId = String(route.params.id || '')
    if (!roomId) return
    const matched = (store.rooms || []).some(item => item.id === roomId)
    if (matched) {
      store.selectRoom(roomId)
    } else if (store.selectedRoomId) {
      router.replace(`/apps/smart-home/room/${store.selectedRoomId}`)
    } else {
      router.replace('/apps/smart-home')
    }
  }

  function resolveAndOpenAlert (alertId = '') {
    if (!alertId) return
    store.viewAlert(alertId)
    store.resolveAlert(alertId)
  }

  onMounted(async () => {
    if (!store.sessionActive || store.rooms.length === 0) await store.startSession()
    store.setCurrentPane('home')
    syncRoom()
  })

  watch(() => route.params.id, syncRoom)

  onBeforeRouteLeave(to => {
    if (!String(to.path || '').startsWith('/apps/smart-home')) {
      store.endSession()
    }
  })
</script>

<style scoped>
.room-detail-page {
  max-width: 1220px;
}

.detail-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 14px;
  flex-wrap: wrap;
}

.eyebrow,
.label {
  margin: 0;
  font-size: 0.72rem;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: rgba(33, 68, 63, 0.68);
}

h1,
h2,
h3 {
  margin: 6px 0 0;
  color: rgba(20, 45, 40, 0.92);
}

.subtitle {
  margin: 8px 0 0;
  color: rgba(34, 54, 50, 0.74);
}

.header-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.summary-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
}

.summary-card {
  border-radius: 16px;
  border: 1px solid rgba(19, 66, 57, 0.12);
  background: rgba(248, 251, 250, 0.96);
  padding: 12px;
  display: grid;
  gap: 6px;
}

.summary-card strong {
  font-size: 1.2rem;
  color: rgba(18, 53, 48, 0.94);
}

.summary-card span {
  color: rgba(37, 61, 57, 0.72);
}

.detail-grid {
  display: grid;
  grid-template-columns: 1.35fr 0.95fr;
  gap: 12px;
}

.device-panel,
.sub-card {
  border-radius: 18px;
  border: 1px solid rgba(19, 66, 57, 0.14);
  background: rgba(255, 255, 255, 0.95);
  box-shadow: 0 14px 32px rgba(19, 47, 42, 0.08);
  padding: 14px;
}

.side-panel {
  display: grid;
  gap: 12px;
}

.panel-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 8px;
}

.panel-head h2 {
  font-size: 1.06rem;
}

.panel-actions {
  display: flex;
  gap: 8px;
}

.device-grid {
  margin-top: 12px;
  display: grid;
  gap: 10px;
}

.mini-list {
  margin-top: 10px;
  display: grid;
  gap: 8px;
}

.mini-item {
  border-radius: 12px;
  border: 1px solid rgba(21, 74, 64, 0.11);
  background: rgba(245, 249, 248, 0.94);
  padding: 10px;
  display: flex;
  justify-content: space-between;
  gap: 10px;
}

.mini-item strong {
  color: rgba(20, 48, 42, 0.9);
}

.mini-item p {
  margin: 4px 0 0;
  color: rgba(33, 58, 53, 0.72);
}

.next-actions {
  margin-top: 10px;
  display: grid;
  gap: 8px;
}

.empty-state {
  margin: 0;
  color: rgba(32, 56, 52, 0.58);
}

@media (max-width: 1080px) {
  .summary-grid,
  .detail-grid {
    grid-template-columns: 1fr;
  }
}
</style>
