<template>
  <v-card class="eq-card" elevation="0">
    <div class="card-head">
      <div>
        <div class="kicker">Equipment Load</div>
        <h2 class="title">QC Cranes and Truck Utilization</h2>
      </div>
      <div class="head-actions">
        <v-btn
          color="primary"
          :loading="balanceLoading"
          size="small"
          variant="tonal"
          @click="handleBalance"
        >One-Click Balance</v-btn>
      </div>
    </div>

    <div class="eq-wrap">
      <div class="summary mono">
        <div class="sum-item">
          <div class="muted">Overloaded</div>
          <div class="sum-val err">{{ overCount }}</div>
        </div>
        <div class="sum-item">
          <div class="muted">Hot</div>
          <div class="sum-val warn">{{ hotCount }}</div>
        </div>
        <div class="sum-item">
          <div class="muted">Normal</div>
          <div class="sum-val ok">{{ okCount }}</div>
        </div>
      </div>

      <div class="filter-row">
        <v-btn
          :active="activeType === 'all'"
          color="secondary"
          size="small"
          variant="text"
          @click="activeType = 'all'"
        >
          All
        </v-btn>
        <v-btn
          :active="activeType === 'qc'"
          color="secondary"
          size="small"
          variant="text"
          @click="activeType = 'qc'"
        >
          QC Crane
        </v-btn>
        <v-btn
          :active="activeType === 'yt'"
          color="secondary"
          size="small"
          variant="text"
          @click="activeType = 'yt'"
        >
          Truck
        </v-btn>
      </div>

      <div class="eq-list">
        <div v-for="item in filteredLoads" :key="item.equipmentId" class="eq-row">
          <div class="row-left">
            <div class="eq-title">
              <span class="mono id">{{ item.equipmentId }}</span>
              <span class="label">{{ item.label }}</span>
            </div>
            <div class="muted mono small">
              {{ typeLabel(item.type) }} · {{ Math.round((item.used || 0)) }}min / cap {{ item.capacity }}
            </div>
          </div>
          <div class="row-right">
            <v-progress-linear
              bg-color="rgba(255,255,255,0.10)"
              :color="riskColor(item.risk)"
              height="10"
              :model-value="Math.min(140, Math.round((item.utilization || 0) * 100))"
              rounded
            />
            <div class="mono util">{{ Math.round((item.utilization || 0) * 100) }}%</div>
          </div>
        </div>
        <div v-if="filteredLoads.length === 0" class="muted px-3 py-4">No equipment load data available.</div>
      </div>

      <div class="hint mono">
        <span class="dot ok" /> 0-84%
        <span class="dot warn" /> 85-104%
        <span class="dot err" /> ≥105%
        <span class="muted">Balance button attempts to migrate high-load tasks to idle equipment of the same type</span>
      </div>
    </div>
  </v-card>
</template>

<script setup>
  import { computed, ref } from 'vue'
  import { usePortSchedulerStore } from '@/apps/port-scheduler/stores/portScheduler'

  const store = usePortSchedulerStore()
  const activeType = ref('all')
  const balanceLoading = ref(false)
  let balanceTimer = null

  // Anxious: Balance button with debounce protection
  function handleBalance () {
    if (balanceTimer || balanceLoading.value) return
    balanceLoading.value = true
    store.autoBalanceEquipment()
    balanceTimer = setTimeout(() => {
      balanceLoading.value = false
      balanceTimer = null
    }, 800)
  }

  const loads = computed(() => store.equipmentLoads || [])

  const filteredLoads = computed(() => {
    if (activeType.value === 'all') return loads.value
    return loads.value.filter(x => x.type === activeType.value)
  })

  const overCount = computed(() => loads.value.filter(x => x.risk === 'over').length)
  const hotCount = computed(() => loads.value.filter(x => x.risk === 'hot').length)
  const okCount = computed(() => loads.value.filter(x => x.risk === 'ok').length)

  function typeLabel (type) {
    if (type === 'qc') return 'QC Crane'
    if (type === 'yt') return 'Truck'
    return 'Equipment'
  }

  function riskColor (risk) {
    if (risk === 'over') return 'error'
    if (risk === 'hot') return 'warning'
    return 'primary'
  }
</script>

<style scoped>
.eq-card {
  border-radius: 0;
  background: transparent;
  border: 0;
}

.card-head {
  padding: 14px 14px 10px;
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 10px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.14);
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.06), transparent);
}

.kicker {
  font-size: 12px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: rgba(255, 255, 255, 0.66);
}

.title {
  margin: 4px 0 0;
  font-size: 16px;
  font-weight: 800;
  letter-spacing: 0.01em;
  color: rgba(255, 255, 255, 0.94);
}

.eq-wrap {
  padding: 10px 0 12px;
}

.summary {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 10px;
  padding: 0 14px 12px;
}

.sum-item {
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 12px;
  padding: 10px 10px;
  background: rgba(255, 255, 255, 0.04);
}

.sum-val {
  margin-top: 6px;
  font-size: 18px;
  font-weight: 900;
  letter-spacing: 0.02em;
}

.ok { color: rgba(31, 119, 210, 0.95); }
.warn { color: rgba(246, 195, 67, 0.95); }
.err { color: rgba(239, 83, 80, 0.95); }

.filter-row {
  padding: 0 10px 6px;
  display: flex;
  gap: 2px;
  flex-wrap: wrap;
  border-top: 1px solid rgba(255, 255, 255, 0.10);
  border-bottom: 1px solid rgba(255, 255, 255, 0.10);
  background: rgba(255, 255, 255, 0.03);
}

.eq-list {
  padding: 6px 0 0;
  max-height: 520px;
  overflow: auto;
}

.eq-row {
  display: grid;
  grid-template-columns: 1fr 180px;
  gap: 12px;
  padding: 10px 14px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
}

.eq-title {
  display: flex;
  gap: 10px;
  align-items: baseline;
}

.id {
  font-weight: 900;
  letter-spacing: 0.06em;
}

.label {
  color: rgba(255, 255, 255, 0.78);
  font-size: 12px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.row-right {
  display: grid;
  grid-template-columns: 1fr auto;
  gap: 10px;
  align-items: center;
}

.util {
  width: 54px;
  text-align: right;
  color: rgba(255, 255, 255, 0.72);
  font-size: 12px;
}

.mono {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace;
}

.small {
  font-size: 11px;
}

.muted {
  color: rgba(255, 255, 255, 0.6);
}

.hint {
  padding: 10px 14px 0;
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  align-items: center;
  border-top: 1px solid rgba(255, 255, 255, 0.12);
}

.dot {
  width: 10px;
  height: 10px;
  border-radius: 99px;
  display: inline-block;
  margin-right: 6px;
}

.dot.ok { background: rgba(31, 119, 210, 0.75); }
.dot.warn { background: rgba(246, 195, 67, 0.85); }
.dot.err { background: rgba(239, 83, 80, 0.85); }
</style>
