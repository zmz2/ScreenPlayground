<template>
  <PortSchedulerLayout page-title="Conflict Monitor">
    <div class="conflicts-page">
      <div class="page-header">
        <h2 class="page-title">🔥 Conflict Monitor</h2>
      </div>

      <div class="conflicts-content">
        <!-- Conflict Heat Matrix -->
        <div class="conflict-section">
          <h3 class="section-title">Conflict Heat Map</h3>
          <ConflictHeatMatrix />
        </div>

        <!-- Conflict List -->
        <div class="conflict-section">
          <h3 class="section-title">Conflict List ({{ conflicts.length }})</h3>
          <div class="conflict-list" data-testid="ps-conflict-list">
            <div v-for="c in conflicts" :key="c.id" class="conflict-item" :class="c.severity" :data-testid="`ps-conflict-${c.severity}`">
              <div class="conflict-header">
                <span class="conflict-severity">{{ c.severity === 'high' ? '🔴 High' : c.severity === 'medium' ? '🟡 Medium' : '🔵 Info' }}</span>
                <span class="conflict-berth">{{ c.berthId }}</span>
              </div>
              <div class="conflict-time">
                {{ formatTime(c.startMs) }} - {{ formatTime(c.endMs) }}
              </div>
              <div class="conflict-vessels">
                {{ c.assignmentIds?.length || 0 }} task conflicts
              </div>
            </div>
            <div v-if="conflicts.length === 0" class="no-conflicts">
              ✅ No conflicts
            </div>
          </div>
        </div>
      </div>
    </div>
  </PortSchedulerLayout>
</template>

<script setup>
  import { computed, onMounted } from 'vue'
  import ConflictHeatMatrix from '@/apps/port-scheduler/components/ConflictHeatMatrix.vue'
  import PortSchedulerLayout from '@/apps/port-scheduler/components/PortSchedulerLayout.vue'
  import { usePortSchedulerStore } from '@/apps/port-scheduler/stores/portScheduler'

  const store = usePortSchedulerStore()

  const conflicts = computed(() => store.conflicts)

  function formatTime (ms) {
    if (!ms) return '-'
    const d = new Date(ms)
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
  }

  onMounted(() => {
    store.viewConflicts()
  })
</script>

<style scoped>
.conflicts-page {
  display: flex;
  flex-direction: column;
  height: 100%;
  padding: 16px;
  gap: 16px;
  overflow: auto;
}

.page-header {
  flex-shrink: 0;
}

.page-title {
  margin: 0;
  font-size: 20px;
  font-weight: 800;
  color: #333;
}

.conflicts-content {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
  flex: 1;
  min-height: 0;
}

.conflict-section {
  background: #fff;
  border-radius: 10px;
  padding: 16px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.section-title {
  margin: 0 0 12px;
  font-size: 16px;
  font-weight: 700;
  color: #333;
}

.conflict-list {
  flex: 1;
  overflow: auto;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.conflict-item {
  padding: 12px;
  border-radius: 8px;
  background: #f8f9fa;
  border-left: 4px solid #ccc;
}

.conflict-item.high {
  border-left-color: #e74c3c;
  background: rgba(231, 76, 60, 0.05);
}

.conflict-item.medium {
  border-left-color: #f39c12;
  background: rgba(243, 156, 18, 0.05);
}

.conflict-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 6px;
}

.conflict-severity {
  font-size: 13px;
  font-weight: 700;
}

.conflict-berth {
  font-size: 12px;
  font-weight: 600;
  color: #3498db;
  background: rgba(52, 152, 219, 0.1);
  padding: 2px 8px;
  border-radius: 4px;
}

.conflict-time {
  font-size: 12px;
  color: #666;
  margin-bottom: 4px;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
}

.conflict-vessels {
  font-size: 11px;
  color: #999;
}

.no-conflicts {
  text-align: center;
  color: #2ecc71;
  font-size: 14px;
  padding: 40px 20px;
}
</style>
