<template>
  <PortSchedulerLayout page-title="Equipment Load">
    <div class="equipment-page">
      <div class="page-header">
        <h2 class="page-title">🏗️ Equipment Load</h2>
        <div class="header-actions">
          <button class="action-btn" data-testid="ps-validate-depth-btn" @click="validateDepth">📏 Validate Depth</button>
          <button class="action-btn" data-testid="ps-auto-balance-btn" @click="autoBalance">⚡ Auto Balance</button>
        </div>
      </div>

      <div class="equipment-content">
        <div class="equipment-list" data-testid="ps-equipment-list">
          <button
            v-for="eq in equipment"
            :key="eq.equipmentId"
            class="equipment-item"
            :class="{ selected: store.selected.equipmentId === eq.equipmentId }"
            :data-testid="`ps-equipment-${eq.equipmentId}`"
            type="button"
            @click="store.selectEquipment(eq.equipmentId)"
          >
            <div class="eq-header">
              <span class="eq-name">{{ eq.label }}</span>
              <span class="eq-load" :class="loadClass(eq.utilizationPercent)">{{ eq.utilizationPercent }}%</span>
            </div>
            <v-progress-linear :color="loadColor(eq.utilizationPercent)" height="10" :model-value="eq.utilizationPercent" rounded />
            <div class="eq-tasks">
              Current tasks: {{ eq.assignmentIds.length }}
            </div>
          </button>
        </div>
      </div>
    </div>
  </PortSchedulerLayout>
</template>

<script setup>
  import { computed, onMounted } from 'vue'
  import PortSchedulerLayout from '@/apps/port-scheduler/components/PortSchedulerLayout.vue'
  import { usePortSchedulerStore } from '@/apps/port-scheduler/stores/portScheduler'

  const store = usePortSchedulerStore()

  const equipment = computed(() => store.equipmentLoads.map(item => ({
    ...item,
    utilizationPercent: Math.round(item.utilization * 100),
  })))

  function loadClass (load) {
    if (load > 85) return 'high'
    if (load > 60) return 'medium'
    return 'low'
  }

  function loadColor (load) {
    if (load > 85) return 'error'
    if (load > 60) return 'warning'
    return 'success'
  }

  async function autoBalance () {
    await store.autoBalanceEquipment()
  }

  function validateDepth () {
    store.validateDepth()
  }

  onMounted(() => {
    store.viewEquipment()
  })
</script>

<style scoped>
.equipment-page {
  display: flex;
  flex-direction: column;
  height: 100%;
  padding: 16px;
  gap: 16px;
  overflow: auto;
}

.page-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-shrink: 0;
}

.header-actions {
  display: flex;
  gap: 8px;
}

.page-title {
  margin: 0;
  font-size: 20px;
  font-weight: 800;
  color: #333;
}

.action-btn {
  padding: 8px 16px;
  border-radius: 6px;
  border: none;
  background: linear-gradient(135deg, #3498db, #2980b9);
  color: #fff;
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
  transition: transform 0.15s;
}

.action-btn:hover {
  transform: translateY(-1px);
}

.equipment-content {
  flex: 1;
  background: #fff;
  border-radius: 10px;
  padding: 16px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
  overflow: auto;
}

.equipment-list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 12px;
}

.equipment-item {
  width: 100%;
  text-align: left;
  color: inherit;
  cursor: pointer;
  padding: 14px;
  border-radius: 8px;
  background: #f8f9fa;
  border: 1px solid #e0e0e0;
}

.equipment-item.selected {
  border-color: #2980b9;
  box-shadow: 0 0 0 2px rgba(41, 128, 185, 0.15);
}

.eq-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
}

.eq-name {
  font-weight: 700;
  font-size: 14px;
  color: #333;
}

.eq-load {
  font-size: 13px;
  font-weight: 700;
  padding: 2px 8px;
  border-radius: 4px;
}

.eq-load.high {
  background: rgba(231, 76, 60, 0.1);
  color: #e74c3c;
}

.eq-load.medium {
  background: rgba(243, 156, 18, 0.1);
  color: #f39c12;
}

.eq-load.low {
  background: rgba(46, 204, 113, 0.1);
  color: #2ecc71;
}

.eq-tasks {
  margin-top: 6px;
  font-size: 11px;
  color: #999;
}
</style>
