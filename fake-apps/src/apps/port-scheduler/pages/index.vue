<template>
  <PortSchedulerLayout>
    <div class="scheduler-home">
      <!-- Summary Cards Area -->
      <div class="summary-cards">
        <div class="card" @click="goToConflicts">
          <div class="card-icon">🔥</div>
          <div class="card-content">
            <div class="card-value">{{ conflictCount }}</div>
            <div class="card-label">Conflicts</div>
            <div v-if="highConflictCount > 0" class="card-sub">High Risk: {{ highConflictCount }}</div>
          </div>
        </div>

        <div class="card">
          <div class="card-icon">🏗️</div>
          <div class="card-content">
            <div class="card-value">{{ equipmentCount }}</div>
            <div class="card-label">Total Equipment</div>
            <div class="card-sub">Avg Load: {{ avgLoad }}%</div>
          </div>
        </div>

        <div class="card">
          <div class="card-icon">📊</div>
          <div class="card-content">
            <div class="card-value">{{ totalAssignments }}</div>
            <div class="card-label">Total Operations</div>
            <div class="card-sub">Completed: {{ completed }} ({{ progress }}%)</div>
          </div>
        </div>
      </div>

      <!-- Main Workspace: Left and Right Columns -->
      <div class="main-workspace">
        <!-- Left: Operations List -->
        <div class="left-panel">
          <div class="panel-header">
            <h3 class="panel-title">📋 Operations List</h3>
          </div>
          <div class="panel-content">
            <OpsPanel />
          </div>
        </div>

        <!-- Right: Berth Timeline -->
        <div class="right-panel">
          <div class="panel-header">
            <h3 class="panel-title">🚢 Berth Timeline</h3>
            <div class="panel-actions">
              <button class="action-btn" title="Jump to Current Time" @click="scrollToNow">⏰ Now</button>
              <button class="action-btn" title="Jump to Selected Task" @click="scrollToSelected">🎯 Selected</button>
            </div>
          </div>
          <div class="panel-content">
            <VerticalBerthTimeline />
          </div>
        </div>
      </div>
    </div>
  </PortSchedulerLayout>
</template>

<script setup>
  import { computed } from 'vue'
  import { useRouter } from 'vue-router'
  import OpsPanel from '@/apps/port-scheduler/components/OpsPanel.vue'
  import PortSchedulerLayout from '@/apps/port-scheduler/components/PortSchedulerLayout.vue'
  import VerticalBerthTimeline from '@/apps/port-scheduler/components/VerticalBerthTimeline.vue'
  import { usePortSchedulerStore } from '@/apps/port-scheduler/stores/portScheduler'

  const store = usePortSchedulerStore()
  const router = useRouter()

  const conflictCount = computed(() => store.conflicts.length)
  const highConflictCount = computed(() => store.conflicts.filter(c => c.severity === 'high').length)
  const equipmentCount = computed(() => store.equipment.length)
  const overloadedCount = computed(() => store.equipment.filter(e => e.load > 85).length)
  const avgLoad = computed(() => {
    if (store.equipment.length === 0) return 0
    const total = store.equipment.reduce((sum, e) => sum + (e.load || 0), 0)
    return Math.round(total / store.equipment.length)
  })
  const totalAssignments = computed(() => store.assignments.length)
  const completed = computed(() => store.assignments.filter(a => a.status === 'completed' || a.status === 'done').length)
  const progress = computed(() => totalAssignments.value ? Math.round((completed.value / totalAssignments.value) * 100) : 0)

  function goToConflicts () {
    router.push('/apps/port-scheduler/conflicts')
  }

  function scrollToNow () {
    store.toast('Jump to current time', 'info')
  }

  function scrollToSelected () {
    store.toast('Jump to selected task', 'info')
  }
</script>

<style scoped>
.scheduler-home {
  display: flex;
  flex-direction: column;
  height: 100%;
  padding: 16px;
  gap: 16px;
  overflow: hidden;
}

/* Summary cards area */
.summary-cards {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 12px;
  flex-shrink: 0;
}

.card {
  background: #fff;
  border-radius: 10px;
  padding: 16px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
  display: flex;
  align-items: center;
  gap: 14px;
  cursor: pointer;
  transition: transform 0.15s, box-shadow 0.15s;
}

.card:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.12);
}

.card-icon {
  font-size: 32px;
}

.card-content {
  flex: 1;
}

.card-value {
  font-size: 24px;
  font-weight: 900;
  color: #333;
  line-height: 1.2;
}

.card-label {
  font-size: 12px;
  color: #666;
  margin-top: 2px;
}

.card-sub {
  font-size: 11px;
  color: #999;
  margin-top: 2px;
}

/* Main workspace */
.main-workspace {
  display: flex;
  gap: 16px;
  flex: 1;
  min-height: 0;
  overflow: hidden;
}

/* Left panel */
.left-panel {
  width: 320px;
  flex-shrink: 0;
  background: #fff;
  border-radius: 10px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.panel-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 16px;
  border-bottom: 1px solid #e0e0e0;
  background: linear-gradient(180deg, #f8f9fa, transparent);
}

.panel-title {
  margin: 0;
  font-size: 16px;
  font-weight: 700;
  color: #333;
}

.panel-actions {
  display: flex;
  gap: 8px;
}

.action-btn {
  padding: 6px 12px;
  border-radius: 6px;
  border: 1px solid #e0e0e0;
  background: #f8f9fa;
  color: #333;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.15s;
}

.action-btn:hover {
  background: #e8e8e8;
  border-color: #d0d0d0;
}

.panel-content {
  flex: 1;
  overflow: auto;
  padding: 12px;
}

/* Right panel */
.right-panel {
  flex: 1;
  background: #fff;
  border-radius: 10px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
</style>
