<template>
  <v-container class="py-6 planner-review" data-testid="tp-review-root">
    <section class="review-top mb-5">
      <div>
        <h1 class="text-h5 font-weight-bold mb-1">Weekly Review</h1>
        <p class="text-body-2 mb-0" style="color: #475569;">
          Review this week's completion and confirm next week's priority tasks.
        </p>
      </div>
      <div class="d-flex gap-2 flex-wrap">
        <v-btn
          color="primary"
          :disabled="store.archivedTasks.length === 0"
          variant="tonal"
          @click="restoreArchived"
        >
          Review Restore
        </v-btn>
        <v-btn color="secondary" variant="text" @click="router.push('/apps/task-planner/activity')">Activity Log</v-btn>
        <v-btn color="secondary" variant="tonal" @click="goBackBoard">Back to Task List</v-btn>
      </div>
    </section>

    <v-row class="mb-4" dense>
      <v-col cols="12" md="3">
        <v-card class="pa-4 h-100" elevation="1">
          <div class="text-caption" style="color: #475569;">Task Completion Rate</div>
          <div class="text-h6 mt-1">{{ completionRate }}%</div>
          <div class="text-caption mt-2">Completed {{ store.doneCount }} / {{ store.tasks.length }}</div>
        </v-card>
      </v-col>
      <v-col cols="12" md="3">
        <v-card class="pa-4 h-100" elevation="1">
          <div class="text-caption" style="color: #475569;">Focus Time</div>
          <div class="text-h6 mt-1">{{ store.focusMinutesToday }} min</div>
          <div class="text-caption mt-2">Compare with last week's investment to judge if the pace is sustainable.</div>
        </v-card>
      </v-col>
      <v-col cols="12" md="3">
        <v-card class="pa-4 h-100" elevation="1">
          <div class="text-caption" style="color: #475569;">Schedule Completed</div>
          <div class="text-h6 mt-1">{{ store.completedBlockCount }} / {{ store.calendarBlocks.length || 0 }}</div>
          <div class="text-caption mt-2">Actual investment: {{ totalActualMinutes }} min</div>
        </v-card>
      </v-col>
      <v-col cols="12" md="3">
        <v-card class="pa-4 h-100" elevation="1">
          <div class="text-caption" style="color: #475569;">Remaining High Priority</div>
          <div class="text-h6 mt-1">{{ highPriorityOpen.length }} items</div>
          <div class="text-caption mt-2">Prioritize clearing high Priority tasks in To Start and In Progress.</div>
        </v-card>
      </v-col>
    </v-row>

    <v-row>
      <v-col cols="12" md="7">
        <v-card class="pa-4 mb-3" elevation="2">
          <div class="text-subtitle-1 font-weight-bold mb-3">This Week Completion Distribution</div>
          <v-table density="compact">
            <thead>
              <tr>
                <th>Date</th>
                <th>Completed</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="item in completionRows" :key="item.day">
                <td>{{ item.day }}</td>
                <td>{{ item.count }}</td>
              </tr>
              <tr v-if="completionRows.length === 0">
                <td colspan="2" style="color: #64748b;">No completion records this week yet.</td>
              </tr>
            </tbody>
          </v-table>
        </v-card>

        <v-card class="pa-4" elevation="2">
          <div class="text-subtitle-1 font-weight-bold mb-3">Next Week Action Suggestions</div>
          <ul class="text-body-2 pl-4 mb-0">
            <li>Schedule high Priority incomplete tasks in the first two days of next week.</li>
            <li>If interruptions were high this week, shorten each Time Block to 25 minutes next week.</li>
            <li>Review tasks in the Archive pool one by one: Delete, Defer, or Re-add to execution.</li>
          </ul>
        </v-card>
      </v-col>

      <v-col cols="12" md="5">
        <v-card class="pa-4 mb-3" elevation="2">
          <div class="text-subtitle-1 font-weight-bold mb-3">Needs Immediate Attention</div>
          <div v-for="task in highPriorityOpen.slice(0, 5)" :key="task.id" class="mb-3">
            <div class="text-body-2">{{ task.title }}</div>
            <div class="text-caption" style="color: #475569;">
              {{ statusLabel(task.status) }} · Due {{ task.due }}
            </div>
            <v-btn
              class="mt-1"
              color="secondary"
              size="x-small"
              variant="text"
              @click="openTask(task.id)"
            >
              Open Task
            </v-btn>
          </div>
          <div v-if="highPriorityOpen.length === 0" class="text-caption" style="color: #475569;">
            No high Priority backlog, pace is healthy.
          </div>
        </v-card>

        <v-card class="pa-4" elevation="2">
          <div class="text-subtitle-1 font-weight-bold mb-3">Recent Time Blocks</div>
          <div v-for="block in recentBlocks" :key="block.id" class="mb-3">
            <div class="text-body-2">{{ taskTitle(block.taskId) }}</div>
            <div class="text-caption" style="color: #475569;">
              {{ block.startAt }} - {{ block.endAt }} · {{ block.status === 'done' ? 'Completed' : 'Incomplete' }}
            </div>
            <div class="text-caption" style="color: #475569;">
              Planned {{ block.plannedMinutes }} min, actual {{ block.actualMinutes || 0 }} min
            </div>
          </div>
          <div v-if="recentBlocks.length === 0" class="text-caption" style="color: #475569;">
            No schedule records this week.
          </div>
        </v-card>
      </v-col>
    </v-row>
  </v-container>
</template>

<script setup>
  import { computed, onMounted } from 'vue'
  import { onBeforeRouteLeave, useRouter } from 'vue-router'
  import { useTaskPlannerStore } from '@/apps/task-planner/stores/taskPlanner'
  import { eventBus } from '@/shared/controller'

  const router = useRouter()
  const store = useTaskPlannerStore()

  const completionRate = computed(() => {
    const total = store.tasks.length || 1
    return Math.round((store.doneCount / total) * 100)
  })

  const completionRows = computed(() =>
    Object.entries(store.weeklyCompletion)
      .map(([day, count]) => ({ day, count }))
      .sort((a, b) => String(a.day).localeCompare(String(b.day))),
  )

  const highPriorityOpen = computed(() =>
    store.tasks.filter(task => task.priority === 'High' && !task.done),
  )

  const recentBlocks = computed(() => [...store.calendarBlocks].slice(0, 5))

  const totalActualMinutes = computed(() =>
    store.calendarBlocks.reduce((sum, item) => sum + Number(item.actualMinutes || 0), 0),
  )

  onMounted(async () => {
    if (!store.sessionActive) {
      await store.startSession()
    }
  })

  onBeforeRouteLeave(to => {
    if (!String(to.path || '').startsWith('/apps/task-planner')) {
      store.endSession()
    }
  })

  function taskTitle (id) {
    return store.tasks.find(item => item.id === id)?.title || id
  }

  function statusLabel (status = 'backlog') {
    if (status === 'doing') return 'In Progress'
    if (status === 'done') return 'Completed'
    return 'To Start'
  }

  function openTask (taskId) {
    router.push(`/apps/task-planner/task/${taskId}`)
  }

  function goBackBoard () {
    eventBus.emit('apps:task-planner:exit_review', { from: 'review' })
    router.push('/apps/task-planner')
  }

  function restoreArchived () {
    store.restoreFromReview()
  }
</script>

<style scoped>
.planner-review {
  max-width: 1320px;
}

.review-top {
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

/* Stat card enhancements */
:deep(.text-caption) {
  color: #475569;
}

:deep(.text-h6) {
  color: #0f172a;
  font-weight: 700;
}

/* Warmer warning colors */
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
  .review-top {
    flex-direction: column;
  }
}
</style>
