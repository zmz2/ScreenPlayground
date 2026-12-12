<template>
  <AgriTwinShell>
    <template #left-panel>
      <div class="alert-list">
        <v-chip class="mb-3" color="red" size="small" variant="flat">
          {{ activeAlerts.length }} Active Alerts
        </v-chip>
        <div
          v-for="alert in alerts"
          :key="alert.id"
          class="alert-item"
          :class="{ active: store.ui.selectedPestAlertId === alert.id, ack: alert.status === 'ack' }"
          @click="store.setSelectedPestAlert(alert.id)"
        >
          <div class="alert-head">
            <v-icon :color="alert.status === 'ack' ? 'grey' : 'red'" size="14">
              {{ alert.status === 'ack' ? 'mdi-check-circle' : 'mdi-alert-circle' }}
            </v-icon>
            <span class="alert-title">{{ alert.type || alert.title }}</span>
          </div>
          <div class="alert-meta">
            <span class="risk">{{ alert.plotId }}</span>
            <span class="risk">Risk {{ alert.risk }}%</span>
          </div>
        </div>
      </div>
    </template>

    <template #canvas>
      <div class="canvas-content">
        <div class="canvas-header">
          <div>
            <div class="breadcrumb">AgriWatch · Dashboard / Pest Radar</div>
            <h1 class="page-title">Pest Early Warning Center</h1>
          </div>
          <v-btn size="small" variant="tonal" @click="goBack">Back to Overview</v-btn>
        </div>

        <div v-if="selectedAlert" class="pest-dashboard">
          <v-card class="detail-card" variant="tonal">
            <div class="detail-head">
              <div>
                <h3>{{ selectedAlert.type || selectedAlert.title }}</h3>
                <p class="subtitle">{{ selectedAlert.plotId }} · Risk {{ selectedAlert.risk }}%</p>
              </div>
              <v-btn
                v-if="selectedAlert.status !== 'ack'"
                color="primary"
                prepend-icon="mdi-check"
                size="small"
                variant="flat"
                @click="ackAlert"
              >
                Acknowledge
              </v-btn>
              <v-chip v-else color="success" size="small" variant="tonal">
                <v-icon size="12" start>mdi-check-circle</v-icon>
                Acknowledged
              </v-chip>
            </div>

            <div class="detail-body">
              <div class="info-grid">
                <div class="info-item">
                  <span class="info-label">Description</span>
                  <span class="info-value">{{ selectedAlert.description || 'No description available' }}</span>
                </div>
                <div class="info-item">
                  <span class="info-label">Start Time</span>
                  <span class="info-value">{{ selectedAlert.startTime || '--' }}</span>
                </div>
                <div class="info-item">
                  <span class="info-label">Affected Area</span>
                  <span class="info-value">{{ selectedAlert.affectedArea || '--' }}</span>
                </div>
                <div class="info-item">
                  <span class="info-label">Recommended Action</span>
                  <span class="info-value">{{ selectedAlert.recommendedAction || 'Recommend drone inspection' }}</span>
                </div>
              </div>
            </div>
          </v-card>
        </div>

        <div v-else class="empty-state">
          <v-icon color="grey" size="64">mdi-bug-check</v-icon>
          <p>No pest alerts</p>
        </div>
      </div>
    </template>
  </AgriTwinShell>
</template>

<script setup>
  import { computed, onMounted } from 'vue'
  import { useRouter } from 'vue-router'
  import AgriTwinShell from '@/apps/agri-twin/components/AgriTwinShell.vue'
  import { useAgriTwinStore } from '@/apps/agri-twin/stores/agriTwin'
  import { eventBus } from '@/shared/controller'

  const store = useAgriTwinStore()
  const router = useRouter()

  onMounted(() => {
    store.boot()
    eventBus.emit('apps:agri-twin:view_pest_radar', { route: '/apps/agri-twin/pest-radar' })
  })

  const alerts = computed(() => store.pest.alerts)
  const activeAlerts = computed(() => store.activePestAlerts)
  const selectedAlert = computed(() => store.selectedPestAlert)

  function ackAlert () {
    if (selectedAlert.value) {
      store.ackPestAlert(selectedAlert.value.id)
    }
  }

  function goBack () {
    router.push('/apps/agri-twin')
  }
</script>

<style scoped>
.canvas-content { max-width: 800px; margin: 0 auto; }
.canvas-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 20px; }
.breadcrumb { font-size: 12px; color: #475569; margin-bottom: 4px; }
.page-title { font-size: 22px; font-weight: 700; color: #f1f5f9; margin: 0; }

.alert-list { display: flex; flex-direction: column; gap: 6px; }
.alert-item {
  padding: 8px 10px;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.15s;
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid transparent;
}
.alert-item:hover { background: rgba(255, 255, 255, 0.06); }
.alert-item.active { background: rgba(248, 113, 113, 0.1); border-color: rgba(248, 113, 113, 0.3); }
.alert-item.ack { opacity: 0.5; }
.alert-head { display: flex; align-items: center; gap: 6px; }
.alert-title { font-size: 12px; font-weight: 600; color: #e2e8f0; flex: 1; }
.alert-meta { display: flex; gap: 8px; margin-top: 3px; }
.risk { font-size: 10px; color: #64748b; }

.detail-card {
  background: rgba(15, 23, 42, 0.8) !important;
  backdrop-filter: blur(8px);
  border-color: rgba(255, 255, 255, 0.06) !important;
  border-radius: 12px !important;
  padding: 20px !important;
}

.detail-head { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 16px; }
.detail-head h3 { margin: 0 0 4px; font-size: 16px; color: #f1f5f9; }
.subtitle { margin: 0; font-size: 13px; color: #64748b; }
.detail-body { margin-top: 12px; }

.info-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px; }
.info-item { padding: 10px; background: rgba(255, 255, 255, 0.03); border-radius: 8px; }
.info-label { font-size: 11px; color: #64748b; display: block; margin-bottom: 4px; }
.info-value { font-size: 13px; color: #e2e8f0; }

.empty-state { text-align: center; padding: 60px 20px; color: #475569; }
</style>
