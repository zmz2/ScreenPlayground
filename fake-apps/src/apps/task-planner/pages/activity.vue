<template>
  <v-container class="py-6 planner-activity" data-testid="tp-activity-page">
    <section class="activity-top mb-5">
      <div>
        <h1 class="text-h5 font-weight-bold mb-1">Recent Activity</h1>
        <p class="text-body-2 mb-0" style="color: #475569;">
          View recent task changes and Completed Archive.
        </p>
      </div>
      <div class="d-flex flex-wrap gap-2">
        <v-btn color="secondary" variant="text" @click="router.push('/apps/task-planner/calendar')">Calendar Schedule</v-btn>
        <v-btn color="secondary" variant="text" @click="router.push('/apps/task-planner/review')">Weekly Review</v-btn>
        <v-btn
          color="secondary"
          :disabled="store.doneCount === 0"
          variant="text"
          @click="archiveDoneTasks"
        >
          ArchiveCompleted
        </v-btn>
        <v-btn color="primary" variant="tonal" @click="router.push('/apps/task-planner')">Back to Task List</v-btn>
      </div>
    </section>

    <v-row class="mb-4" dense>
      <v-col cols="12" md="4">
        <v-card class="pa-4 h-100" elevation="1">
          <div class="text-caption" style="color: #475569;">Action Records</div>
          <div class="text-h6 mt-1">{{ store.actionHistory.length }} entries</div>
          <div class="text-caption mt-2">Every add, status change, and Archive action is logged here.</div>
        </v-card>
      </v-col>
      <v-col cols="12" md="4">
        <v-card class="pa-4 h-100" elevation="1">
          <div class="text-caption" style="color: #475569;">Completed Archive</div>
          <div class="text-h6 mt-1">{{ store.archivedTasks.length }} items</div>
          <div class="text-caption mt-2">Suitable for regular cleanup or restoring accidentally archived tasks.</div>
        </v-card>
      </v-col>
      <v-col cols="12" md="4">
        <v-card class="pa-4 h-100" elevation="1">
          <div class="text-caption" style="color: #475569;">Focus Time</div>
          <div class="text-h6 mt-1">{{ store.focusMinutesToday }} min</div>
          <div class="text-caption mt-2">Accumulated focus time today.</div>
        </v-card>
      </v-col>
    </v-row>

    <v-card class="pa-4 mb-4 recovery-card" elevation="2">
      <div class="d-flex align-center justify-space-between flex-wrap gap-3">
        <div>
          <div class="text-subtitle-1 font-weight-bold">Undo & Archive Management</div>
          <div class="text-body-2 mt-1" style="color: #475569;">
            You can undo recent actions or restore archived tasks back to Todo.
          </div>
        </div>
        <div class="d-flex flex-wrap gap-2">
          <v-btn
            color="secondary"
            :disabled="store.actionHistory.length === 0"
            variant="text"
            @click="store.undoLastAction()"
          >
            Undo Last Action
          </v-btn>
          <v-btn
            color="secondary"
            :disabled="store.archivedTasks.length === 0"
            variant="text"
            @click="restoreAll"
          >
            Restore All from Archive
          </v-btn>
          <v-btn color="primary" variant="tonal" @click="router.push('/apps/task-planner')">
            Back to Task List
          </v-btn>
        </div>
      </div>
    </v-card>

    <v-row>
      <v-col cols="12" md="5">
        <v-card class="pa-4 h-100" elevation="2">
          <div class="d-flex align-center justify-space-between mb-3">
            <h2 class="text-subtitle-1 font-weight-bold">CompletedArchive</h2>
            <v-chip color="secondary" size="x-small" variant="tonal">{{ store.archivedTasks.length }}</v-chip>
          </div>
          <v-alert v-if="store.archivedTasks.length === 0" density="compact" type="info" variant="tonal">
            No archived tasks at the moment.
          </v-alert>
          <v-list v-else density="compact">
            <v-list-item v-for="task in store.archivedTasks.slice(0, 10)" :key="task.id">
              <template #title>{{ task.title }}</template>
              <template #subtitle>{{ task.priority }} Priority · {{ task.due }}</template>
              <template #append>
                <v-btn size="x-small" variant="text" @click="restoreOne(task.id)">Restore</v-btn>
              </template>
            </v-list-item>
          </v-list>
        </v-card>
      </v-col>

      <v-col cols="12" md="7">
        <v-card class="pa-4 h-100" elevation="2">
          <div class="d-flex align-center justify-space-between mb-3">
            <h2 class="text-subtitle-1 font-weight-bold">Action Timeline</h2>
            <v-btn color="secondary" size="small" variant="text" @click="store.viewActivityTimeline()">
              Refresh
            </v-btn>
          </div>
          <v-alert v-if="store.actionHistory.length === 0" density="compact" type="info" variant="tonal">
            No records yet.
          </v-alert>
          <v-timeline v-else density="compact" side="end">
            <v-timeline-item
              v-for="(entry, index) in store.actionHistory.slice(0, 14)"
              :key="`${entry.capturedAt || index}-${entry.reason || index}`"
              dot-color="primary"
              size="x-small"
            >
              <div class="text-body-2 font-weight-medium">{{ formatActionLabel(entry.reason) }}</div>
              <div class="text-caption" style="color: #475569;">{{ formatActionMeta(entry, index) }}</div>
            </v-timeline-item>
          </v-timeline>
        </v-card>
      </v-col>
    </v-row>
  </v-container>
</template>

<script setup>
  import { onMounted } from 'vue'
  import { onBeforeRouteLeave, useRouter } from 'vue-router'
  import { useTaskPlannerStore } from '@/apps/task-planner/stores/taskPlanner'

  const router = useRouter()
  const store = useTaskPlannerStore()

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

  function restoreOne (taskId) {
    store.restoreFromReview([taskId])
  }

  function restoreAll () {
    store.restoreFromReview()
  }

  function archiveDoneTasks () {
    store.autoArchiveDone()
  }

  function formatActionLabel (reason = '') {
    const map = {
      add_task: 'Added Task',
      set_status: 'Updated Task Status',
      toggle_task: 'Toggled Completion Status',
      remove_task: 'Deleted Task',
      add_subtask: 'Added Subtask',
      start_focus_timer: 'Started Focus',
      complete_focus_timer: 'Completed Focus',
      bulk_complete: 'Bulk Completed Tasks',
      bulk_move_backlog: 'Bulk Moved to To Start',
      auto_archive_done: 'Auto-archived Completed Tasks',
      restore_from_review: 'Restored from Archive',
      edit_task: 'Edited Task Info',
      create_time_block: 'Created Time Block',
      complete_time_block: 'Completed Time Block',
    }
    return map[reason] || 'Manual Task Update'
  }

  function formatActionMeta (entry = {}, index = 0) {
    const timestamp = entry.capturedAt
      ? new Date(entry.capturedAt).toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      })
      : 'Just now'
    return `#${index + 1} · ${timestamp}`
  }
</script>

<style scoped>
.planner-activity {
  max-width: 1320px;
}

.activity-top {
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

.recovery-card {
  border: 1px solid rgba(14, 116, 144, 0.3);
  background: linear-gradient(140deg, rgba(14, 116, 144, 0.08), rgba(255, 255, 255, 0.95));
  transition: transform 0.25s ease, box-shadow 0.25s ease, border-color 0.25s ease;
}

.recovery-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 24px rgba(14, 116, 144, 0.12);
  border-color: rgba(14, 116, 144, 0.45);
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

/* Text contrast improvements for WCAG AA */
:deep(.text-caption) {
  color: #475569;
}

:deep(.text-body-2) {
  color: #334155;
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

/* Enhanced empty state box */
.empty-state-box {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 20px 16px;
  background: linear-gradient(135deg, #f8fafc, #ffffff);
  border: 1px dashed rgba(148, 163, 184, 0.4);
  border-radius: 12px;
  text-align: center;
}

.empty-state-box .empty-state-icon {
  width: 56px;
  height: 56px;
  margin-bottom: 10px;
  opacity: 0.8;
}

.empty-state-box .empty-state-text {
  color: #64748b;
  font-size: 13px;
  line-height: 1.5;
}

@media (max-width: 960px) {
  .activity-top {
    flex-direction: column;
  }
}
</style>
