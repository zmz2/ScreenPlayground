<template>
  <v-container class="py-6 planner-task-detail" data-testid="tp-task-detail-page">
    <!-- Hero Header -->
    <section class="detail-top mb-5">
      <div class="header-brand">
        <div class="back-btn">
          <v-btn color="secondary" data-testid="tp-back-to-home" icon variant="text" @click="router.push('/apps/task-planner')">
            <v-icon>mdi-arrow-left</v-icon>
          </v-btn>
        </div>
        <div class="header-text">
          <h1 class="text-h5 font-weight-bold mb-1">Task Details</h1>
          <p class="text-body-2 text-medium-emphasis mb-0">
            View task status and advance today's execution actions.
          </p>
        </div>
      </div>
      <div class="d-flex flex-wrap gap-2">
        <v-btn color="primary" min-height="44" variant="outlined" @click="router.push('/apps/task-planner/calendar')">
          <v-icon size="18" start>mdi-calendar</v-icon>
          Calendar Schedule
        </v-btn>
        <v-btn color="secondary" min-height="44" variant="text" @click="router.push('/apps/task-planner/activity')">
          <v-icon size="18" start>mdi-history</v-icon>
          Recent Activity
        </v-btn>
        <v-btn
          color="secondary"
          :disabled="store.doneCount === 0"
          min-height="44"
          variant="text"
          @click="handleArchiveDone"
        >
          <v-icon size="18" start>mdi-archive</v-icon>
          ArchiveCompleted
        </v-btn>
      </div>
    </section>

    <v-alert v-if="store.error" class="mb-3" type="error" variant="tonal">{{ store.error }}</v-alert>
    <v-alert v-if="store.validationMessage" class="mb-3" type="warning" variant="tonal">{{ store.validationMessage }}</v-alert>

    <v-card v-if="!task && archivedTask" class="pa-4 mb-4 archived-card" elevation="0">
      <div class="d-flex align-center gap-3">
        <div class="archived-icon">
          <v-icon color="warning" size="32">mdi-archive</v-icon>
        </div>
        <div class="flex-grow-1">
          <div class="text-subtitle-1 font-weight-bold">Task Archived</div>
          <p class="text-body-2 text-medium-emphasis mt-1 mb-0">
            "{{ archivedTask.title }}" is currently in the Completed Archive. Restore it to continue editing.
          </p>
        </div>
      </div>
      <div class="d-flex gap-2 mt-3">
        <v-btn color="primary" variant="flat" @click="restoreArchivedTask">Restore Task</v-btn>
        <v-btn color="secondary" variant="outlined" @click="router.push('/apps/task-planner/activity')">Go to Archive List</v-btn>
      </div>
    </v-card>

    <v-alert v-else-if="!task" class="mb-4" type="info" variant="tonal">
      This task does not exist. It may have been deleted.
    </v-alert>

    <template v-if="task">
      <v-row class="mb-4" dense>
        <v-col cols="12" md="7">
          <v-card class="pa-4 h-100 task-main-card" elevation="0">
            <div class="task-header mb-3">
              <div class="task-status-chips">
                <v-chip :color="priorityColor(task.priority)" size="small" variant="flat">
                  <v-icon size="14" start>mdi-flag</v-icon>
                  {{ task.priority }}
                </v-chip>
                <v-chip size="small" variant="tonal">
                  <v-icon size="14" start>mdi-clock-outline</v-icon>
                  {{ task.due }}
                </v-chip>
                <v-chip :color="statusColor(task.status)" size="small" variant="tonal">
                  {{ statusLabel(task.status) }}
                </v-chip>
              </div>
            </div>
            <div class="task-title mb-2">
              <strong class="text-h6">{{ task.title }}</strong>
            </div>
            <div class="task-meta-row mb-4">
              <v-icon class="mr-1" size="14">mdi-format-list-checks</v-icon>
              <span class="text-caption">Subtasks {{ doneSubtasks }} / {{ totalSubtasks }}</span>
              <v-divider class="mx-2" vertical />
              <v-icon class="mr-1" size="14">mdi-comment-outline</v-icon>
              <span class="text-caption">Comments {{ taskComments.length }}</span>
            </div>
            <div class="d-flex flex-wrap gap-2">
              <v-btn color="primary" min-height="44" variant="flat" @click="store.startFocusTimer(task.id)">
                <v-icon size="18" start>mdi-play</v-icon>
                StartFocus
              </v-btn>
              <v-btn color="warning" data-testid="tp-mark-in-progress" min-height="44" variant="outlined" @click="store.setStatus(task.id, 'doing')">
                <v-icon size="18" start>mdi-progress-clock</v-icon>
                Mark In Progress
              </v-btn>
              <v-btn color="success" min-height="44" variant="flat" @click="store.setStatus(task.id, 'done')">
                <v-icon size="18" start>mdi-check</v-icon>
                Mark Complete
              </v-btn>
              <v-btn color="secondary" data-testid="tp-toggle-task" min-height="44" variant="tonal" @click="store.toggleTask(task.id)">
                <v-icon size="18" start>mdi-toggle-switch</v-icon>
                Toggle Complete
              </v-btn>
              <v-btn color="error" data-testid="tp-delete-task" min-height="44" variant="text" @click="handleDeleteTask">
                <v-icon size="18" start>mdi-delete</v-icon>
                Delete
              </v-btn>
            </div>
          </v-card>
        </v-col>

        <v-col cols="12" md="5">
          <v-card class="pa-4 h-100 assign-card" elevation="0">
            <div class="card-section-header mb-3">
              <v-icon class="mr-2" color="primary" size="20">mdi-account-circle</v-icon>
              <span class="text-subtitle-1 font-weight-bold">Assignee & Reminders</span>
            </div>
            <v-select
              v-model="assignUserId"
              density="compact"
              item-title="name"
              item-value="id"
              :items="store.collaborators"
              label="Assignee"
              prepend-inner-icon="mdi-account"
            />
            <div class="d-flex gap-2 flex-wrap mt-3">
              <v-btn
                color="primary"
                data-testid="tp-update-assignee"
                :disabled="!assignUserId"
                min-height="44"
                size="small"
                variant="tonal"
                @click="store.assignTask(task.id, assignUserId)"
              >
                Update Assignee
              </v-btn>
              <v-btn
                color="secondary"
                data-testid="tp-toggle-reminder"
                min-height="44"
                size="small"
                variant="outlined"
                @click="store.toggleReminder(task.id)"
              >
                <v-icon size="16" start>{{ task.reminder ? 'mdi-bell-off' : 'mdi-bell' }}</v-icon>
                {{ task.reminder ? 'Disable Reminder' : 'Enable Reminder' }}
              </v-btn>
              <v-btn
                color="secondary"
                min-height="44"
                size="small"
                variant="outlined"
                @click="store.toggleRecurring(task.id)"
              >
                <v-icon size="16" start>mdi-repeat</v-icon>
                {{ task.recurring ? 'Make One-time' : 'Make Recurring' }}
              </v-btn>
            </div>
            <div class="effort-display mt-4">
              <div class="text-caption text-medium-emphasis mb-2">Effort Estimate</div>
              <div class="effort-bars">
                <div
                  v-for="n in 5"
                  :key="n"
                  class="effort-bar"
                  :class="{ active: n <= task.effort }"
                />
              </div>
              <div class="effort-label mt-1">
                <span>Current assignee: {{ assigneeName }}</span>
              </div>
            </div>
          </v-card>
        </v-col>
      </v-row>

      <v-row class="mb-4">
        <v-col cols="12" md="6">
          <v-card class="pa-4 h-100 edit-card" elevation="0">
            <div class="card-section-header mb-3">
              <v-icon class="mr-2" color="primary" size="20">mdi-pencil</v-icon>
              <span class="text-subtitle-1 font-weight-bold">Edit Basic Info</span>
              <v-btn
                class="ml-auto"
                color="secondary"
                data-testid="tp-navigate-edit"
                min-height="44"
                size="small"
                variant="text"
                @click="store.navigateToEdit()"
              >Enter Edit Mode</v-btn>
            </div>
            <v-text-field v-model="editForm.title" bg-color="white" data-testid="tp-edit-title" density="comfortable" label="Title" />
            <v-select
              v-model="editForm.priority"
              bg-color="white"
              density="comfortable"
              :items="priorities"
              label="Priority"
            />
            <v-select
              v-model="editForm.due"
              bg-color="white"
              density="comfortable"
              :items="dueOptions"
              label="Due Date"
            />
            <div class="mt-4">
              <div class="text-caption text-medium-emphasis mb-2">Effort Estimate (1-5)</div>
              <v-slider
                v-model="editForm.effort"
                color="primary"
                :max="5"
                :min="1"
                :step="1"
                thumb-label
              />
            </div>
            <div class="d-flex gap-2 mt-3">
              <v-btn
                color="primary"
                data-testid="tp-save-edit"
                min-height="44"
                variant="flat"
                @click="handleSaveTask"
              >
                <v-icon size="18" start>mdi-content-save</v-icon>
                Save Changes
              </v-btn>
              <v-btn
                color="secondary"
                data-testid="tp-update-effort"
                min-height="44"
                variant="outlined"
                @click="store.updateEffort(task.id, editForm.effort)"
              >
                <v-icon size="18" start>mdi-resize</v-icon>
                Update Effort Only
              </v-btn>
            </div>
          </v-card>
        </v-col>

        <v-col cols="12" md="6">
          <v-card class="pa-4 h-100 subtask-card" elevation="0">
            <div class="card-section-header mb-3">
              <v-icon class="mr-2" color="primary" size="20">mdi-checkbox-marked-outline</v-icon>
              <span class="text-subtitle-1 font-weight-bold">Execution Checklist</span>
            </div>
            <div class="subtask-input-row d-flex gap-2 mb-3">
              <v-text-field
                v-model="newSubtask"
                bg-color="white"
                class="flex-grow-1"
                data-testid="tp-new-subtask"
                density="compact"
                label="Add Subtask"
                @keyup.enter="handleAddSubtask"
              />
              <v-btn color="primary" data-testid="tp-add-subtask-btn" min-height="44" variant="flat" @click="handleAddSubtask">
                <v-icon>mdi-plus</v-icon>
              </v-btn>
            </div>
            <v-alert
              v-if="totalSubtasks === 0"
              class="mt-2"
              density="compact"
              type="info"
              variant="tonal"
            >
              No subtasks yet. Add one to start executing.
            </v-alert>
            <div v-else class="subtask-list">
              <div
                v-for="subtask in task.subtasks"
                :key="subtask.id"
                class="subtask-item"
                :class="{ done: subtask.done }"
              >
                <v-checkbox-btn
                  density="compact"
                  :model-value="subtask.done"
                  @click="store.toggleSubtask(task.id, subtask.id)"
                />
                <span class="subtask-text">{{ subtask.text }}</span>
              </div>
            </div>
          </v-card>
        </v-col>
      </v-row>

      <v-row>
        <v-col cols="12" md="5">
          <v-card class="pa-4 h-100 dep-label-card" elevation="0">
            <div class="card-section-header mb-3">
              <v-icon class="mr-2" color="primary" size="20">mdi-link-variant</v-icon>
              <span class="text-subtitle-1 font-weight-bold">Dependencies & Tags</span>
            </div>
            <v-select
              v-model="dependencyId"
              data-testid="tp-dependency-select"
              density="compact"
              item-title="title"
              item-value="id"
              :items="dependencyOptions"
              label="Prerequisite Task"
              prepend-inner-icon="mdi-link-variant"
            />
            <v-btn
              class="mb-3"
              color="secondary"
              data-testid="tp-update-dependency"
              :disabled="!dependencyId"
              min-height="44"
              size="small"
              variant="tonal"
              @click="toggleDependency"
            >
              Update Prerequisite
            </v-btn>
            <div class="dep-chips d-flex gap-2 flex-wrap mb-4">
              <v-chip
                v-for="dep in dependencyLabels"
                :key="dep.id"
                closable
                color="secondary"
                size="small"
                variant="tonal"
              >
                {{ dep.title }}
              </v-chip>
              <span v-if="dependencyLabels.length === 0" class="text-caption text-medium-emphasis">No prerequisite tasks</span>
            </div>

            <v-divider class="mb-3" />

            <div class="text-subtitle-2 mb-2">Tag Management</div>
            <v-text-field v-model="newLabelName" bg-color="white" data-testid="tp-new-label-name" density="compact" label="New Tag Name" />
            <v-btn
              color="primary"
              data-testid="tp-create-label"
              :disabled="!newLabelName.trim()"
              min-height="44"
              size="small"
              variant="tonal"
              @click="handleCreateLabel"
            >
              Create and Attach to Current Task
            </v-btn>
            <div class="label-chips d-flex gap-2 flex-wrap mt-3">
              <v-chip
                v-for="label in store.labelsPool"
                :key="label.id"
                class="label-chip"
                :color="task.labels?.includes(label.id) ? 'primary' : 'default'"
                size="small"
                :variant="task.labels?.includes(label.id) ? 'flat' : 'tonal'"
                @click="store.toggleTaskLabel(task.id, label.id)"
              >
                {{ label.name }}
              </v-chip>
            </div>
          </v-card>
        </v-col>

        <v-col cols="12" md="7">
          <v-card class="pa-4 h-100 collab-card" elevation="0">
            <div class="card-section-header mb-3">
              <v-icon class="mr-2" color="primary" size="20">mdi-forum</v-icon>
              <span class="text-subtitle-1 font-weight-bold">Collaboration & Communication</span>
            </div>
            <div class="member-add-row d-flex flex-wrap gap-2 mb-3">
              <v-text-field
                v-model="memberName"
                bg-color="white"
                data-testid="tp-new-member-name"
                density="compact"
                label="New Member Name"
                style="max-width: 180px;"
              />
              <v-select
                v-model="memberRole"
                bg-color="white"
                density="compact"
                :items="['viewer', 'commenter', 'editor']"
                label="Role"
                style="max-width: 140px;"
              />
              <v-btn
                color="secondary"
                data-testid="tp-add-member"
                :disabled="!memberName.trim()"
                min-height="44"
                size="small"
                variant="tonal"
                @click="handleAddMember"
              >
                Add Member
              </v-btn>
            </div>

            <v-divider class="mb-3" />

            <div class="comment-input-row d-flex gap-2 mb-3">
              <v-text-field
                v-model="commentBody"
                bg-color="white"
                class="flex-grow-1"
                data-testid="tp-comment-input"
                density="comfortable"
                label="Write Comment"
                @keyup.enter="handleAddComment"
              />
              <v-btn
                color="primary"
                data-testid="tp-send-comment"
                :disabled="!commentBody.trim()"
                min-height="44"
                size="small"
                variant="flat"
                @click="handleAddComment"
              >
                <v-icon>mdi-send</v-icon>
              </v-btn>
            </div>

            <v-alert
              v-if="taskComments.length === 0"
              class="mt-2"
              density="compact"
              type="info"
              variant="tonal"
            >
              No comments yet. Be the first to comment.
            </v-alert>
            <v-list v-else class="comment-list" density="compact">
              <v-list-item v-for="comment in taskComments" :key="comment.id" class="comment-item">
                <template #prepend>
                  <v-avatar class="comment-avatar" color="primary" size="32">
                    <span class="text-caption">{{ collaboratorName(comment.authorId).charAt(0) }}</span>
                  </v-avatar>
                </template>
                <template #title>
                  <span class="comment-body">{{ comment.body }}</span>
                </template>
                <template #subtitle>
                  <span class="comment-meta">{{ collaboratorName(comment.authorId) }} · {{ formatCommentTime(comment.at) }}</span>
                </template>
              </v-list-item>
            </v-list>
          </v-card>
        </v-col>
      </v-row>
    </template>
  </v-container>
</template>

<script setup>
  import { computed, onMounted, reactive, ref, watch } from 'vue'
  import { onBeforeRouteLeave, useRoute, useRouter } from 'vue-router'
  import { useTaskPlannerStore } from '@/apps/task-planner/stores/taskPlanner'

  const router = useRouter()
  const route = useRoute()
  const store = useTaskPlannerStore()

  const priorities = ['High', 'Medium', 'Low']
  const dueOptions = ['Today', 'Tomorrow', 'This Week', 'Next Week']

  const editForm = reactive({
    title: '',
    priority: 'Medium',
    due: 'This Week',
    effort: 2,
  })

  const newSubtask = ref('')
  const dependencyId = ref('')
  const assignUserId = ref('')
  const commentBody = ref('')
  const newLabelName = ref('')
  const memberName = ref('')
  const memberRole = ref('commenter')

  const taskId = computed(() => String(route.params.id || ''))
  const task = computed(() => store.tasks.find(item => item.id === taskId.value) || null)
  const archivedTask = computed(() => store.archivedTasks.find(item => item.id === taskId.value) || null)
  const totalSubtasks = computed(() => (task.value?.subtasks || []).length)
  const doneSubtasks = computed(() => (task.value?.subtasks || []).filter(item => item.done).length)
  const taskComments = computed(() => task.value?.comments || [])

  const dependencyOptions = computed(() =>
    store.tasks
      .filter(item => item.id !== taskId.value)
      .map(item => ({ id: item.id, title: item.title })),
  )

  const dependencyLabels = computed(() =>
    (task.value?.dependencies || []).map(id => ({
      id,
      title: store.tasks.find(item => item.id === id)?.title || id,
    })),
  )

  const assigneeName = computed(() => collaboratorName(task.value?.assigneeId || '') || 'Unassigned')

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

  watch(task, current => {
    if (!current) return
    editForm.title = current.title
    editForm.priority = current.priority
    editForm.due = current.due
    editForm.effort = current.effort || 2
    assignUserId.value = current.assigneeId || ''
  }, { immediate: true })

  function priorityColor (priority) {
    if (priority === 'High') return 'error'
    if (priority === 'Medium') return 'warning'
    return 'success'
  }

  function statusLabel (status = 'backlog') {
    if (status === 'doing') return 'In Progress'
    if (status === 'done') return 'Completed'
    return 'To Start'
  }

  function statusColor (status = 'backlog') {
    if (status === 'doing') return 'warning'
    if (status === 'done') return 'success'
    return 'secondary'
  }

  async function handleSaveTask () {
    if (!task.value) return
    await store.editTask(task.value.id, {
      title: editForm.title,
      priority: editForm.priority,
      due: editForm.due,
      effort: editForm.effort,
    })
    store.saveEdit()
  }

  function handleDeleteTask () {
    if (!task.value) return
    store.removeTask(task.value.id)
    router.push('/apps/task-planner')
  }

  function handleArchiveDone () {
    store.autoArchiveDone()
  }

  function handleAddSubtask () {
    if (!task.value || !newSubtask.value.trim()) return
    const ok = store.addSubtask(task.value.id, newSubtask.value)
    if (ok) newSubtask.value = ''
  }

  function toggleDependency () {
    if (!task.value || !dependencyId.value) return
    const ok = store.setDependency(task.value.id, dependencyId.value)
    if (!ok) {
      // Silently fail - dependency already removed or invalid
    }
  }

  function handleCreateLabel () {
    if (!task.value) return
    const id = store.createLabel(newLabelName.value)
    if (!id) return
    store.toggleTaskLabel(task.value.id, id)
    newLabelName.value = ''
  }

  function handleAddMember () {
    const id = store.addCollaborator(memberName.value, memberRole.value)
    if (!id) return
    assignUserId.value = id
    memberName.value = ''
  }

  function handleAddComment () {
    if (!task.value || !commentBody.value.trim()) return
    const ok = store.addComment(task.value.id, commentBody.value)
    if (ok) commentBody.value = ''
  }

  function restoreArchivedTask () {
    if (!archivedTask.value) return
    store.restoreFromReview([archivedTask.value.id])
  }

  function collaboratorName (id = '') {
    return store.collaborators.find(item => item.id === id)?.name || ''
  }

  function formatCommentTime (value) {
    return value ? new Date(value).toLocaleString('en-US') : 'Just now'
  }
</script>

<style scoped>
.planner-task-detail {
  max-width: 1320px;
}

/* Header Section */
.detail-top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 20px;
  padding-bottom: 18px;
  border-bottom: 1px solid rgba(100, 116, 139, 0.2);
  position: relative;
}

.detail-top::after {
  content: '';
  position: absolute;
  bottom: -1px;
  left: 0;
  width: 100px;
  height: 2px;
  background: linear-gradient(90deg, #0e9490, #e87c5a);
  border-radius: 2px;
}

.header-brand {
  display: flex;
  align-items: center;
  gap: 14px;
}

.back-btn {
  display: flex;
  align-items: center;
}

.header-text h1 {
  color: #0f172a;
}

/* Enhanced button styles with 44px touch target */
:deep(.v-btn) {
  min-height: 44px;
  transition: transform 0.15s ease, box-shadow 0.15s ease, background-color 0.15s ease;
}

:deep(.v-btn):focus-visible {
  outline: 2px solid #0e9490;
  outline-offset: 2px;
  box-shadow: 0 0 0 4px rgba(14, 148, 144, 0.2);
}

:deep(.v-btn:hover) {
  transform: translateY(-1px);
}

/* Cards */
.task-main-card,
.assign-card,
.edit-card,
.subtask-card,
.dep-label-card,
.collab-card,
.archived-card {
  border: 1px solid rgba(148, 163, 184, 0.2);
  border-radius: 16px;
  transition: transform 0.25s ease, box-shadow 0.25s ease, border-color 0.25s ease;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04);
}

.task-main-card {
  background: linear-gradient(145deg, rgba(14, 148, 144, 0.03), rgba(255, 255, 255, 0.98));
}

.assign-card {
  background: linear-gradient(145deg, rgba(232, 124, 90, 0.03), rgba(255, 255, 255, 0.98));
}

.edit-card {
  background: linear-gradient(145deg, rgba(14, 148, 144, 0.02), rgba(255, 255, 255, 0.98));
}

.subtask-card {
  background: linear-gradient(145deg, rgba(16, 185, 129, 0.02), rgba(255, 255, 255, 0.98));
}

.dep-label-card {
  background: linear-gradient(145deg, rgba(99, 102, 241, 0.02), rgba(255, 255, 255, 0.98));
}

.collab-card {
  background: linear-gradient(145deg, rgba(245, 158, 11, 0.02), rgba(255, 255, 255, 0.98));
}

.archived-card {
  background: linear-gradient(145deg, rgba(245, 158, 11, 0.05), rgba(255, 255, 255, 0.98));
  border-color: rgba(245, 158, 11, 0.2);
}

.task-main-card:hover,
.assign-card:hover,
.edit-card:hover,
.subtask-card:hover,
.dep-label-card:hover,
.collab-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.08);
}

/* Task Header */
.task-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.task-status-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.task-title {
  color: #1e293b;
}

.task-meta-row {
  display: flex;
  align-items: center;
  color: #64748b;
}

/* Archived Icon */
.archived-icon {
  width: 56px;
  height: 56px;
  background: rgba(245, 158, 11, 0.1);
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
}

/* Card Section Header */
.card-section-header {
  display: flex;
  align-items: center;
  padding-bottom: 10px;
  border-bottom: 1px solid rgba(148, 163, 184, 0.2);
  margin-bottom: 14px;
}

/* Effort Display */
.effort-display {
  background: linear-gradient(135deg, #f8fafc, #ffffff);
  border: 1px solid rgba(148, 163, 184, 0.2);
  border-radius: 10px;
  padding: 12px;
}

.effort-bars {
  display: flex;
  gap: 6px;
}

.effort-bar {
  width: 32px;
  height: 8px;
  border-radius: 4px;
  background: #e2e8f0;
  transition: background 0.2s ease;
}

.effort-bar.active {
  background: linear-gradient(90deg, #0e9490, #14b8a6);
}

.effort-label {
  font-size: 12px;
  color: #64748b;
}

/* Subtask List */
.subtask-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.subtask-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  background: #f8fafc;
  border-radius: 8px;
  transition: background 0.2s ease;
}

.subtask-item:hover {
  background: #f1f5f9;
}

.subtask-item.done {
  background: rgba(16, 185, 129, 0.08);
}

.subtask-item.done .subtask-text {
  text-decoration: line-through;
  color: #94a3b8;
}

.subtask-text {
  font-size: 14px;
  color: #334155;
}

/* Label Chips */
.label-chip {
  cursor: pointer;
  transition: transform 0.15s ease, box-shadow 0.15s ease;
}

.label-chip:hover {
  transform: scale(1.05);
}

/* Comment List */
.comment-list {
  background: transparent !important;
}

.comment-item {
  background: #f8fafc;
  border-radius: 10px;
  margin-bottom: 8px;
  padding: 10px 12px;
}

.comment-avatar {
  color: white;
}

.comment-body {
  font-size: 14px;
  color: #334155;
}

.comment-meta {
  font-size: 12px;
  color: #94a3b8;
}

/* Enhanced focus-visible states */
:deep(.v-btn):focus-visible {
  outline: 2px solid #0e9490;
  outline-offset: 2px;
  box-shadow: 0 0 0 4px rgba(14, 148, 144, 0.2);
}

:deep(.v-text-field):focus-within,
:deep(.v-select):focus-within {
  box-shadow: 0 0 0 2px rgba(14, 148, 144, 0.15) !important;
  border-color: rgba(14, 148, 144, 0.4) !important;
}

/* Text contrast improvements */
:deep(.text-caption) {
  color: #475569;
}

:deep(.text-body-2) {
  color: #334155;
}

/* Warmer warning colors */
:deep(.v-alert--variant.tonal[type="warning"]),
:deep(.v-alert[type="warning"]) {
  background-color: rgba(232, 124, 90, 0.1) !important;
  border-left: 3px solid #e87c5a;
}

:deep(.v-alert--variant.tonal[type="error"]),
:deep(.v-alert[type="error"]) {
  background-color: rgba(232, 124, 90, 0.1) !important;
  border-left: 3px solid #e87c5a;
}

@media (max-width: 960px) {
  .detail-top {
    flex-direction: column;
  }

  .header-brand {
    width: 100%;
  }
}
</style>
