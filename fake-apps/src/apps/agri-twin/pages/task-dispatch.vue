<template>
  <AgriTwinShell>
    <template #left-panel>
      <div class="task-list">
        <v-chip class="mb-3" size="small" variant="flat">
          {{ openTasks.length }} Open Tasks
        </v-chip>
        <div
          v-for="task in openTasks"
          :key="task.id"
          class="task-item"
          :class="{ active: store.ui.selectedTaskId === task.id }"
          @click="store.setSelectedTask(task.id)"
        >
          <div class="task-head">
            <span class="task-title">{{ task.title }}</span>
            <v-chip :color="priorityColor(task.priority)" size="x-small" variant="tonal">
              {{ task.priority }}
            </v-chip>
          </div>
          <div class="task-meta">
            <span class="task-type">{{ task.type }}</span>
            <span class="task-plot">{{ task.plotId }}</span>
          </div>
          <div v-if="task.assigned?.crewId || task.assigned?.droneId" class="task-tags">
            <v-chip v-if="task.assigned?.crewId" color="blue" size="x-small" variant="tonal">👷 Assigned</v-chip>
            <v-chip v-if="task.assigned?.droneId" color="orange" size="x-small" variant="tonal">🛸 Drone</v-chip>
          </div>
        </div>
      </div>
    </template>

    <template #canvas>
      <div class="canvas-content">
        <div class="canvas-header">
          <div>
            <div class="breadcrumb">AgriWatch · Dashboard / Task Dispatch</div>
            <h1 class="page-title">Task Dispatch Center</h1>
          </div>
          <v-btn size="small" variant="tonal" @click="goBack">Back to Overview</v-btn>
        </div>

        <div v-if="selectedTask" class="task-detail">
          <v-card class="detail-card" variant="tonal">
            <div class="task-header">
              <div>
                <h3>{{ selectedTask.title }}</h3>
                <p class="subtitle">{{ selectedTask.type }} · {{ selectedTask.plotId }}</p>
              </div>
              <v-chip :color="priorityColor(selectedTask.priority)" size="small" variant="tonal">
                {{ selectedTask.priority }}
              </v-chip>
            </div>

            <div class="assign-section mt-4">
              <div class="section-label">Assign Resources</div>
              <div class="form-grid">
                <v-select
                  v-model="assignForm.crewId"
                  density="compact"
                  item-title="label"
                  item-value="value"
                  :items="crewOptions"
                  label="Work Crew"
                  variant="outlined"
                />
                <v-select
                  v-model="assignForm.droneId"
                  density="compact"
                  item-title="label"
                  item-value="value"
                  :items="droneOptions"
                  label="Drone"
                  variant="outlined"
                />
                <v-select
                  v-model="assignForm.machineId"
                  density="compact"
                  item-title="label"
                  item-value="value"
                  :items="machineOptions"
                  label="Machine"
                  variant="outlined"
                />
              </div>
              <div class="assign-actions">
                <v-btn size="small" variant="tonal" @click="resetForm">Reset</v-btn>
                <v-btn color="primary" size="small" variant="flat" @click="assignResources">Assign</v-btn>
                <v-btn color="success" size="small" variant="tonal" @click="markDone">Mark Done</v-btn>
              </div>
            </div>

            <div class="resource-gauges mt-4">
              <div class="section-label">Resource Usage</div>
              <div class="gauge-grid">
                <div v-for="crew in store.dispatch.resources.crews" :key="crew.id" class="gauge-item">
                  <span class="gauge-name">{{ crew.name }}</span>
                  <v-progress-linear
                    :color="crewUsagePercent(crew.id) > 80 ? 'red' : 'green'"
                    height="6"
                    :model-value="crewUsagePercent(crew.id)"
                    rounded
                  />
                  <span class="gauge-val">{{ crewUsage(crew.id) }}/{{ crew.capacity }}</span>
                </div>
                <div v-for="drone in store.dispatch.resources.drones" :key="drone.id" class="gauge-item">
                  <span class="gauge-name">{{ drone.name }}</span>
                  <v-progress-linear
                    :color="droneUsagePercent(drone.id) > 80 ? 'red' : 'orange'"
                    height="6"
                    :model-value="droneUsagePercent(drone.id)"
                    rounded
                  />
                  <span class="gauge-val">{{ droneUsage(drone.id) }}/{{ drone.capacity }}</span>
                </div>
              </div>
            </div>
          </v-card>
        </div>

        <div v-else class="empty-state">
          <v-icon color="grey" size="64">mdi-clipboard-outline</v-icon>
          <p>Please select a task to dispatch</p>
        </div>
      </div>
    </template>
  </AgriTwinShell>
</template>

<script setup>
  import { computed, onMounted, reactive, ref } from 'vue'
  import { useRouter } from 'vue-router'
  import AgriTwinShell from '@/apps/agri-twin/components/AgriTwinShell.vue'
  import { useAgriTwinStore } from '@/apps/agri-twin/stores/agriTwin'
  import { eventBus } from '@/shared/controller'

  const store = useAgriTwinStore()
  const router = useRouter()

  onMounted(() => {
    store.boot()
    eventBus.emit('apps:agri-twin:view_task_dispatch', { route: '/apps/agri-twin/task-dispatch' })
  })

  const openTasks = computed(() => store.openTasks)
  const selectedTask = computed(() => store.selectedTask)

  const assignForm = reactive({ crewId: '', droneId: '', machineId: '' })

  const crewOptions = computed(() => [
    { label: 'Unassigned', value: '' },
    ...store.dispatch.resources.crews.map(c => ({ label: c.name, value: c.id })),
  ])
  const droneOptions = computed(() => [
    { label: 'Unassigned', value: '' },
    ...store.dispatch.resources.drones.map(d => ({ label: d.name, value: d.id })),
  ])
  const machineOptions = computed(() => [
    { label: 'Unassigned', value: '' },
    ...store.dispatch.resources.machines.map(m => ({ label: m.name, value: m.id })),
  ])

  function priorityColor (priority) {
    if (priority === 'P0') return 'red'
    if (priority === 'P1') return 'orange'
    return 'grey'
  }

  function crewUsage (crewId) {
    return store.dispatch.tasks.filter(
      t => t.assigned?.crewId === crewId && t.status !== 'done',
    ).length
  }
  function crewUsagePercent (crewId) {
    const crew = store.dispatch.resources.crews.find(c => c.id === crewId)
    if (!crew) return 0
    return Math.round(crewUsage(crewId) / crew.capacity * 100)
  }
  function droneUsage (droneId) {
    return store.dispatch.tasks.filter(
      t => t.assigned?.droneId === droneId && t.status !== 'done',
    ).length
  }
  function droneUsagePercent (droneId) {
    const drone = store.dispatch.resources.drones.find(d => d.id === droneId)
    if (!drone) return 0
    return Math.round(droneUsage(droneId) / drone.capacity * 100)
  }

  function resetForm () {
    assignForm.crewId = ''
    assignForm.droneId = ''
    assignForm.machineId = ''
  }

  function assignResources () {
    if (selectedTask.value) {
      store.assignTask({
        taskId: selectedTask.value.id,
        ...assignForm,
      })
    }
  }

  function markDone () {
    if (selectedTask.value) {
      store.markTaskDone(selectedTask.value.id)
      resetForm()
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

.task-list { display: flex; flex-direction: column; gap: 6px; }
.task-item {
  padding: 8px 10px;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.15s;
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid transparent;
}
.task-item:hover { background: rgba(255, 255, 255, 0.06); }
.task-item.active { background: rgba(96, 165, 250, 0.1); border-color: rgba(96, 165, 250, 0.3); }
.task-head { display: flex; justify-content: space-between; align-items: center; }
.task-title { font-size: 12px; font-weight: 600; color: #e2e8f0; }
.task-meta { display: flex; gap: 8px; margin-top: 3px; }
.task-type, .task-plot { font-size: 10px; color: #64748b; }
.task-tags { display: flex; gap: 4px; margin-top: 4px; }

.detail-card {
  background: rgba(15, 23, 42, 0.8) !important;
  backdrop-filter: blur(8px);
  border-color: rgba(255, 255, 255, 0.06) !important;
  border-radius: 12px !important;
  padding: 20px !important;
}

.task-header { display: flex; justify-content: space-between; align-items: flex-start; }
.task-header h3 { margin: 0 0 4px; font-size: 16px; color: #f1f5f9; }
.subtitle { margin: 0; font-size: 13px; color: #64748b; }

.section-label {
  font-size: 11px;
  font-weight: 600;
  color: #64748b;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  margin-bottom: 8px;
}

.form-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; margin-bottom: 12px; }
.assign-actions { display: flex; gap: 8px; }

.gauge-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px; }
.gauge-item { padding: 10px; background: rgba(255, 255, 255, 0.03); border-radius: 8px; }
.gauge-name { font-size: 11px; color: #94a3b8; display: block; margin-bottom: 6px; }
.gauge-val { font-size: 10px; color: #475569; margin-top: 4px; display: block; text-align: right; }

.empty-state { text-align: center; padding: 60px 20px; color: #475569; }
</style>
