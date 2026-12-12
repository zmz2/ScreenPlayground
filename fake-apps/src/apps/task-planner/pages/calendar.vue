<template>
  <v-container class="py-6 planner-calendar" data-testid="tp-calendar-root">
    <section class="calendar-top mb-5">
      <div>
        <h1 class="text-h5 font-weight-bold mb-1">Calendar</h1>
        <p class="text-body-2 mb-0" style="color: #475569;">
          Put tasks into actionable time blocks. Reduce "know it needs to be done but not scheduled".
        </p>
      </div>
      <div class="d-flex flex-wrap gap-2">
        <v-btn color="secondary" min-height="44" variant="text" @click="router.push('/apps/task-planner/activity')">Activity Log</v-btn>
        <v-btn color="secondary" min-height="44" variant="text" @click="router.push('/apps/task-planner/review')">Weekly Review</v-btn>
        <v-btn color="primary" min-height="44" variant="tonal" @click="router.push('/apps/task-planner')">Back to Task List</v-btn>
      </div>
    </section>

    <v-alert v-if="store.validationMessage" class="mb-3" type="warning" variant="tonal">
      {{ store.validationMessage }}
    </v-alert>

    <v-row class="mb-4" dense>
      <v-col cols="12" md="8">
        <v-card class="pa-4 h-100" elevation="2">
          <div class="text-subtitle-1 font-weight-bold mb-2">New Time Block</div>
          <v-row dense>
            <v-col cols="12" md="4">
              <v-select
                v-model="form.taskId"
                data-testid="tp-calendar-task-select"
                density="compact"
                item-title="title"
                item-value="id"
                :items="taskItems"
                label="Select Task"
              />
            </v-col>
            <v-col cols="6" md="3">
              <v-text-field
                v-model="form.startAt"
                density="compact"
                label="StartTime"
                placeholder="Today 16:00"
              />
            </v-col>
            <v-col cols="6" md="3">
              <v-text-field
                v-model="form.endAt"
                density="compact"
                label="EndTime"
                placeholder="Today 16:30"
              />
            </v-col>
            <v-col cols="12" md="2">
              <v-btn
                block
                color="primary"
                data-testid="tp-calendar-create"
                :disabled="!canCreate"
                min-height="44"
                @click="handleCreate"
              >
                Add to Calendar
              </v-btn>
            </v-col>
          </v-row>
          <v-alert class="mt-3" density="compact" type="info" variant="tonal">
            After creating, click Start right away. Duration will be auto-logged on completion.
          </v-alert>
        </v-card>
      </v-col>

      <v-col cols="12" md="4">
        <v-card class="pa-4 h-100" elevation="2">
          <div class="text-subtitle-1 font-weight-bold mb-2">Schedule Overview</div>
          <div class="metric-row">
            <span class="text-caption" style="color: #475569;">Total Time Blocks</span>
            <strong>{{ blockStats.total }}</strong>
          </div>
          <div class="metric-row">
            <span class="text-caption" style="color: #475569;">Completed</span>
            <strong>{{ blockStats.done }}</strong>
          </div>
          <div class="metric-row">
            <span class="text-caption" style="color: #475569;">Planned Minutes</span>
            <strong>{{ blockStats.plannedMinutes }}</strong>
          </div>
          <div class="metric-row">
            <span class="text-caption" style="color: #475569;">Actual Minutes</span>
            <strong>{{ blockStats.actualMinutes }}</strong>
          </div>
          <div class="metric-row">
            <span class="text-caption" style="color: #475569;">Interruptions</span>
            <strong>{{ blockStats.interruptions }}</strong>
          </div>
        </v-card>
      </v-col>
    </v-row>

    <v-alert v-if="activeBlock" class="mb-4" type="info" variant="tonal">
      Currently In Progress: {{ taskTitle(activeBlock.taskId) }} ({{ activeBlock.startAt }} - {{ activeBlock.endAt }})
    </v-alert>

    <v-row>
      <v-col cols="12" md="8">
        <v-card class="pa-4 mb-3" elevation="1">
          <div class="d-flex align-center justify-space-between mb-2">
            <div class="text-subtitle-1 font-weight-bold">Up Next</div>
            <v-chip size="x-small" variant="tonal">{{ nextBlockLabel }}</v-chip>
          </div>
          <v-alert v-if="store.calendarBlocks.length === 0" type="info" variant="tonal">
            No schedule yet. Add a 30-minute task block first.
          </v-alert>

          <v-card v-for="block in sortedBlocks" :key="block.id" class="pa-3 mb-2 calendar-block" elevation="0">
            <div class="d-flex align-center justify-space-between flex-wrap gap-2">
              <div>
                <div class="d-flex align-center gap-2">
                  <div class="text-body-1 font-weight-medium">{{ taskTitle(block.taskId) }}</div>
                  <v-chip :color="statusChipColor(block.status)" size="x-small" variant="tonal">
                    {{ statusLabel(block.status) }}
                  </v-chip>
                </div>
                <div class="text-caption mt-1" style="color: #475569;">
                  {{ block.startAt }} - {{ block.endAt }}
                </div>
                <div class="text-caption" style="color: #475569;">
                  Planned {{ block.plannedMinutes }} min, actual {{ block.actualMinutes || 0 }} min, interruptions {{ block.interruptions || 0 }}
                </div>
              </div>
              <div class="d-flex gap-2">
                <v-btn
                  color="primary"
                  data-testid="tp-calendar-start"
                  :disabled="block.status === 'done'"
                  min-height="44"
                  size="small"
                  variant="tonal"
                  @click="store.startTimeBlockFocus(block.id)"
                >
                  Start
                </v-btn>
                <v-btn
                  color="success"
                  data-testid="tp-calendar-complete"
                  :disabled="block.status === 'done'"
                  min-height="44"
                  size="small"
                  variant="flat"
                  @click="completeBlock(block.id)"
                >
                  Complete
                </v-btn>
                <v-btn
                  color="secondary"
                  min-height="44"
                  size="small"
                  variant="text"
                  @click="openTask(block.taskId)"
                >
                  Open Task
                </v-btn>
              </div>
            </div>
          </v-card>
        </v-card>
      </v-col>

      <v-col cols="12" md="4">
        <v-card class="pa-4 mb-3" elevation="1">
          <div class="text-subtitle-1 font-weight-bold mb-2">Tasks to Schedule</div>
          <div v-for="item in focusReadyTasks" :key="item.id" class="mb-2">
            <div class="text-body-2">{{ item.title }}</div>
            <div class="text-caption" style="color: #475569;">{{ item.priority }} Priority · {{ item.due }}</div>
          </div>
          <div v-if="focusReadyTasks.length === 0" class="text-caption" style="color: #475569;">
            No tasks to schedule yet. Go back to Home to add new tasks.
          </div>
        </v-card>

        <v-card class="pa-4" elevation="1">
          <div class="text-subtitle-1 font-weight-bold mb-2">Scheduling Tips</div>
          <ul class="text-body-2 pl-4">
            <li>High Priority tasks should be scheduled during your peak energy hours.</li>
            <li>First-time scheduling: 25-45 minutes recommended to lower the start barrier.</li>
            <li>If interruptions are consistently high, break tasks into smaller chunks.</li>
          </ul>
        </v-card>
      </v-col>
    </v-row>
  </v-container>
</template>

<script setup>
  import { computed, onMounted, reactive } from 'vue'
  import { onBeforeRouteLeave, useRouter } from 'vue-router'
  import { useTaskPlannerStore } from '@/apps/task-planner/stores/taskPlanner'

  const router = useRouter()
  const store = useTaskPlannerStore()

  const form = reactive({
    taskId: '',
    startAt: '',
    endAt: '',
  })

  onMounted(async () => {
    if (!store.sessionActive) {
      await store.startSession()
      return
    }
    if (store.tasks.length === 0) {
      await store.loadBoard()
    }
  })

  onBeforeRouteLeave(to => {
    if (!String(to.path || '').startsWith('/apps/task-planner')) {
      store.endSession()
    }
  })

  const taskItems = computed(() =>
    store.tasks.filter(task => !task.done).map(task => ({ id: task.id, title: task.title })),
  )

  const canCreate = computed(() => !!form.taskId && !!form.startAt.trim() && !!form.endAt.trim())

  const blockStats = computed(() => {
    const blocks = store.calendarBlocks || []
    return {
      total: blocks.length,
      done: blocks.filter(item => item.status === 'done').length,
      plannedMinutes: blocks.reduce((sum, item) => sum + Number(item.plannedMinutes || 0), 0),
      actualMinutes: blocks.reduce((sum, item) => sum + Number(item.actualMinutes || 0), 0),
      interruptions: blocks.reduce((sum, item) => sum + Number(item.interruptions || 0), 0),
    }
  })

  const activeBlock = computed(() =>
    store.calendarBlocks.find(item => item.id === store.activeTimeBlockId) || null,
  )

  const sortedBlocks = computed(() => [...store.calendarBlocks].slice(0, 12))

  const nextBlockLabel = computed(() => {
    const nextBlock = store.calendarBlocks.find(item => item.status !== 'done')
    if (!nextBlock) return 'All scheduled for today'
    return `${taskTitle(nextBlock.taskId)} · ${nextBlock.startAt}`
  })

  const focusReadyTasks = computed(() =>
    store.tasks
      .filter(task => !task.done)
      .slice(0, 5),
  )

  function handleCreate () {
    const id = store.createTimeBlock({
      taskId: form.taskId,
      startAt: form.startAt.trim(),
      endAt: form.endAt.trim(),
      plannedMinutes: 30,
    })
    if (!id) return
    form.startAt = ''
    form.endAt = ''
  }

  function completeBlock (id) {
    store.completeTimeBlock(id, 28, 1)
  }

  function taskTitle (id) {
    return store.tasks.find(item => item.id === id)?.title || id
  }

  function statusLabel (status = 'planned') {
    if (status === 'done') return 'Completed'
    if (status === 'running') return 'In Progress'
    return 'To Start'
  }

  function statusChipColor (status = 'planned') {
    if (status === 'done') return 'success'
    if (status === 'running') return 'info'
    return 'secondary'
  }

  function openTask (taskId) {
    router.push(`/apps/task-planner/task/${taskId}`)
  }
</script>

<style scoped>
.planner-calendar {
  max-width: 1320px;
}

.calendar-top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  padding-bottom: 14px;
  border-bottom: 1px solid rgba(100, 116, 139, 0.3);
}

/* Enhanced button styles with 44px touch target */
:deep(.v-btn) {
  min-height: 44px;
  transition: transform 0.15s ease, box-shadow 0.15s ease;
}

:deep(.v-btn):focus-visible {
  outline: 2px solid #0e9490;
  outline-offset: 2px;
  box-shadow: 0 0 0 4px rgba(14, 148, 144, 0.2);
}

:deep(.v-btn:hover) {
  transform: translateY(-1px);
}

.metric-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 10px;
  padding: 8px 0;
  border-bottom: 1px solid rgba(148, 163, 184, 0.2);
  transition: color 0.2s ease;
}

.metric-row:last-child {
  border-bottom: none;
}

.metric-row span {
  color: #475569;
  font-weight: 500;
}

.metric-row strong {
  color: #0f172a;
  font-weight: 700;
  font-size: 16px;
}

.calendar-block {
  border: 1px solid rgba(148, 163, 184, 0.35);
  border-radius: 14px;
  transition: transform 0.25s ease, box-shadow 0.25s ease, border-color 0.25s ease, background 0.25s ease;
  background: linear-gradient(135deg, #f8fafc, #ffffff);
  position: relative;
  overflow: hidden;
}

.calendar-block::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 3px;
  background: linear-gradient(90deg, #0e9490, #14b8a6);
  opacity: 0;
  transition: opacity 0.25s ease;
}

.calendar-block:hover {
  transform: translateY(-3px) scale(1.005);
  box-shadow: 0 8px 24px rgba(14, 116, 144, 0.12), 0 4px 12px rgba(0, 0, 0, 0.06);
  border-color: rgba(14, 116, 144, 0.45);
  background: #ffffff;
}

.calendar-block:hover::before {
  opacity: 1;
}

/* Enhanced card hover states */
:deep(.v-card) {
  transition: transform 0.25s ease, box-shadow 0.25s ease, border-color 0.25s ease;
  border: 1px solid rgba(148, 163, 184, 0.25);
}

:deep(.v-card:hover) {
  transform: translateY(-3px);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.1) !important;
  border-color: rgba(14, 116, 144, 0.3);
}

/* Enhanced focus-visible states */
:deep(.v-btn):focus-visible {
  outline: 2px solid #0e9490;
  outline-offset: 2px;
  box-shadow: 0 0 0 4px rgba(14, 148, 144, 0.2);
}

:deep(.v-text-field):focus-within,
:deep(.v-select):focus-within {
  box-shadow: 0 0 0 2px rgba(14, 148, 144, 0.2);
}

/* Warmer warning colors - override default red error/warning to orange */
:deep(.v-alert--variant.tonal[type="warning"]),
:deep(.v-alert[type="warning"]) {
  background-color: rgba(232, 124, 90, 0.12) !important;
  border-left: 3px solid #e87c5a;
}

:deep(.v-alert--variant.tonal[type="error"]),
:deep(.v-alert[type="error"]) {
  background-color: rgba(232, 124, 90, 0.12) !important;
  border-left: 3px solid #e87c5a;
}

@media (max-width: 960px) {
  .calendar-top {
    flex-direction: column;
  }
}
</style>
