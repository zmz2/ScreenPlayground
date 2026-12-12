<template>
  <IncidentCommandShell title="Collaboration · Task Status Flow">
    <!-- Elder Context: Breadcrumb navigation for multi-step context retention -->
    <div class="elder-context-bar">
      <div class="ctx-crumb">
        <span class="ctx-icon">&#127968;</span>
        <router-link class="ctx-link" to="/apps/incident-command">Command Overview</router-link>
      </div>
      <span class="ctx-sep">/</span>
      <div class="ctx-current">
        <span class="ctx-icon">&#128203;</span>
        <span class="ctx-label">Collaborative Tasks</span>
      </div>
      <div v-if="store.selectedEvent" class="ctx-event">
        <span class="ctx-sep">/</span>
        <span class="evt-indicator" :class="`grade-${store.selectedEvent.currentGrade}`" />
        <span class="evt-title">{{ store.selectedEvent.title }}</span>
        <span class="ctx-badge">Grade {{ store.selectedEvent.currentGrade }}</span>
        <span class="ctx-badge">{{ store.tasksForSelectedEvent.length }} Tasks</span>
      </div>
    </div>

    <v-row dense>
      <v-col cols="12" lg="8">
        <v-card class="ic-surface" rounded="xl">
          <v-card-title class="ic-title">
            Task Board
            <span class="ic-sub">Pending → In Progress → Pending Review → Completed (supports suspend)</span>
          </v-card-title>
          <v-card-text>
            <div class="flow">
              <div class="flow-label">Status Flow</div>
              <div class="flow-rail">
                <div v-for="(s, idx) in store.collaboration.statusFlow" :key="s" class="flow-step">
                  <div class="step-dot" />
                  <div class="step-name">{{ s }}</div>
                  <div v-if="idx < store.collaboration.statusFlow.length - 1" aria-hidden="true" class="step-line" />
                </div>
                <div class="flow-step muted-step">
                  <div class="step-dot hold" />
                  <div class="step-name">Suspended</div>
                </div>
              </div>
            </div>

            <v-divider class="my-4" />

            <v-row dense>
              <v-col
                v-for="col in columns"
                :key="col.status"
                cols="12"
                lg="3"
                md="6"
              >
                <div class="board-col">
                  <div class="col-head">
                    <div class="col-title">{{ col.status }}</div>
                    <v-chip class="count-chip" size="x-small" variant="flat">{{ col.items.length }}</v-chip>
                  </div>
                  <div class="col-list">
                    <v-card
                      v-for="t in col.items"
                      :key="t.id"
                      class="task-card"
                      :class="{
                        'task-card--overdue': getTaskOverdueStatus(t) === 'overdue',
                        'task-card--near-overdue': getTaskOverdueStatus(t) === 'near-overdue',
                      }"
                      rounded="xl"
                    >
                      <v-card-text>
                        <div class="task-top">
                          <div class="task-title">{{ t.title }}</div>
                          <div class="task-badges">
                            <v-chip
                              class="prio"
                              :class="`prio-${t.priority}`"
                              size="x-small"
                              variant="flat"
                            >
                              {{ t.priority }}
                            </v-chip>
                            <span v-if="getTaskOverdueStatus(t) === 'overdue'" class="timeout-badge timeout-overdue">Overdue</span>
                            <span v-else-if="getTaskOverdueStatus(t) === 'near-overdue'" class="timeout-badge timeout-near">Near Overdue</span>
                          </div>
                        </div>
                        <div class="task-meta">
                          <span class="pill">{{ t.owner }}</span>
                          <span class="pill">{{ t.channel }}</span>
                          <span v-if="t.dueAt" class="pill pill-due" :class="{ 'pill-due--warn': getTaskOverdueStatus(t) !== 'normal' }">Due {{ t.dueAt }}</span>
                        </div>
                        <div class="task-note">{{ t.notes }}</div>
                        <div class="task-actions">
                          <v-btn
                            v-if="t.status !== 'Completed' && t.status !== 'Suspended'"
                            :loading="advancingTaskId === t.id"
                            min-height="48"
                            size="small"
                            variant="tonal"
                            @click="handleAdvanceTask(t.id)"
                          >
                            Advance
                          </v-btn>
                          <v-btn
                            v-if="t.status !== 'Completed'"
                            color="warning"
                            min-height="48"
                            size="small"
                            variant="tonal"
                            @click="store.toggleTaskHold(t.id)"
                          >
                            {{ t.status === 'Suspended' ? 'Resume' : 'Suspend' }}
                          </v-btn>
                        </div>
                        <div class="task-foot">
                          Updated {{ t.updatedAt }}
                        </div>
                      </v-card-text>
                    </v-card>
                    <div v-if="col.items.length === 0" class="empty">
                      <div class="empty-icon">&#9776;</div>
                      <div>No tasks</div>
                      <div class="empty-hint">Create a new collaborative task in the right panel</div>
                    </div>
                  </div>
                </div>
              </v-col>
            </v-row>
          </v-card-text>
        </v-card>
      </v-col>

      <v-col cols="12" lg="4">
        <v-card class="ic-surface" rounded="xl">
          <v-card-title class="ic-title">
            Create Collaborative Task
            <span class="ic-sub">Bound to currently selected event</span>
          </v-card-title>
          <v-card-text>
            <div class="panel">
              <div class="panel-head">
                <div class="evt-name">{{ store.selectedEvent?.title || 'No Event Selected' }}</div>
                <SeverityPill v-if="store.selectedEvent" :level="store.selectedEvent.currentGrade" />
              </div>
              <div class="evt-meta muted">
                {{ store.selectedEvent?.location || '-' }}
              </div>

              <v-divider class="my-4" />

              <v-text-field
                v-model="store.taskDraft.title"
                density="comfortable"
                hide-details
                label="Task Title"
                variant="outlined"
              />
              <div class="spacer" />
              <v-text-field
                v-model="store.taskDraft.owner"
                density="comfortable"
                hide-details
                label="Responsible Person/Role"
                variant="outlined"
              />
              <div class="spacer" />
              <v-row dense>
                <v-col cols="12" md="6">
                  <v-select
                    v-model="store.taskDraft.priority"
                    density="comfortable"
                    hide-details
                    :items="['P0', 'P1', 'P2']"
                    label="Priority"
                    variant="outlined"
                  />
                </v-col>
                <v-col cols="12" md="6">
                  <v-text-field
                    v-model="store.taskDraft.dueAt"
                    density="comfortable"
                    hide-details
                    label="Due Time (e.g. 18:10)"
                    variant="outlined"
                  />
                </v-col>
              </v-row>

              <div class="spacer" />
              <v-select
                v-model="store.taskDraft.channel"
                density="comfortable"
                hide-details
                :items="['Government IM', 'Radio Group', 'Dispatch Hotline', 'On-site Group', 'Operations Ticket']"
                label="Communication Channel"
                variant="outlined"
              />
              <div class="spacer" />
              <v-textarea
                v-model="store.taskDraft.notes"
                hide-details
                label="Additional Notes"
                rows="3"
                variant="outlined"
              />

              <div class="panel-actions">
                <v-btn
                  color="warning"
                  :loading="creatingTask"
                  min-height="48"
                  variant="flat"
                  @click="handleCreateTask"
                >Create Task</v-btn>
                <v-btn min-height="48" :to="`/apps/incident-command/events`" variant="tonal">Go to Grade Page</v-btn>
              </div>
            </div>
          </v-card-text>
        </v-card>
      </v-col>
    </v-row>

    <!-- Error Toast -->
    <transition name="toast-fade">
      <div v-if="errorText" class="ic-toast-error">
        <svg fill="none" height="16" viewBox="0 0 24 24" width="16">
          <path
            d="M12 9v4m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"
            stroke="currentColor"
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="2"
          />
        </svg>
        {{ errorText }}
      </div>
    </transition>
  </IncidentCommandShell>
</template>

<script setup>
  import { computed, onMounted, ref, watch } from 'vue'
  import { useIncidentCommandStore } from '@/apps/incident-command/stores/incidentCommand'

  const store = useIncidentCommandStore()

  const errorText = ref('')
  const creatingTask = ref(false)
  const advancingTaskId = ref(null)
  let errorTimer = null
  function showError (msg) {
    errorText.value = msg
    if (errorTimer) clearTimeout(errorTimer)
    errorTimer = setTimeout(() => {
      errorText.value = ''
    }, 3000)
  }

  onMounted(() => {
    store.emitViewEvent('view_collaboration')
  })

  watch(() => store.error, val => {
    if (val) showError(val)
  })

  function handleCreateTask () {
    if (creatingTask.value) return
    creatingTask.value = true
    store.createTaskForSelectedEvent()
    if (store.error) {
      showError(store.error)
    }
    setTimeout(() => {
      creatingTask.value = false
    }, 600)
  }

  function handleAdvanceTask (taskId) {
    if (advancingTaskId.value) return
    advancingTaskId.value = taskId
    store.advanceTask(taskId)
    setTimeout(() => {
      advancingTaskId.value = null
    }, 500)
  }

  const columns = computed(() => {
    const statuses = [...store.collaboration.statusFlow, 'Suspended']
    const tasks = store.tasksForSelectedEvent
    return statuses.map(status => ({
      status,
      items: tasks.filter(t => t.status === status),
    }))
  })

  function getTaskOverdueStatus (task) {
    return store.getTaskOverdueStatus(task)
  }
</script>

<style scoped>
.ic-surface {
  border: 1px solid rgba(255, 255, 255, 0.07);
  background: rgba(12, 28, 48, 0.85);
  backdrop-filter: blur(20px);
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.4), inset 0 1px 0 rgba(255, 255, 255, 0.08);
  position: relative;
  overflow: hidden;
  transition: all 250ms ease;
}

.ic-surface::before {
  content: '';
  position: absolute;
  top: 0; left: 0; right: 0;
  height: 3px;
  background: linear-gradient(90deg, rgba(220, 38, 38, 0.95), rgba(255, 100, 100, 0.75), rgba(220, 38, 38, 0.95));
  opacity: 1;
}

.ic-surface:hover {
  box-shadow: 0 12px 44px rgba(0, 0, 0, 0.45), inset 0 1px 0 rgba(255, 255, 255, 0.1);
  border-color: rgba(255, 255, 255, 0.1);
}

.ic-title {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  font-weight: 900;
  letter-spacing: -0.02em;
  color: #f0f7ff;
  font-size: 1.05rem;
  padding-bottom: 4px;
  border-bottom: 1px solid rgba(255, 122, 24, 0.18);
}

.ic-sub {
  font-size: 0.84rem;
  font-weight: 600;
  color: rgba(220, 240, 255, 0.98);
  letter-spacing: 0.02em;
}

.flow-label {
  font-size: 0.76rem;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  font-weight: 900;
  color: rgba(215, 235, 255, 0.95);
}

.flow-rail {
  margin-top: 10px;
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  align-items: center;
}

.flow-step {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 14px;
  border-radius: 999px;
  border: 1px solid rgba(255, 255, 255, 0.1);
  background: rgba(255, 255, 255, 0.08);
  transition: all 200ms ease;
}

.flow-step:hover {
  border-color: rgba(255, 122, 24, 0.4);
  background: rgba(255, 122, 24, 0.1);
}

.step-dot {
  width: 10px;
  height: 10px;
  border-radius: 999px;
  background: rgba(255, 122, 24, 0.9);
  box-shadow: 0 0 0 6px rgba(255, 122, 24, 0.12), 0 0 12px rgba(255, 122, 24, 0.4);
  animation: stepPulse 2s ease-in-out infinite;
}

@keyframes stepPulse {
  0%, 100% { opacity: 1; transform: scale(1); }
  50% { opacity: 0.7; transform: scale(0.9); }
}

.step-dot.hold {
  background: rgba(120, 140, 160, 0.9);
  box-shadow: 0 0 0 6px rgba(120, 140, 160, 0.14);
  animation: none;
}

.step-name {
  font-weight: 900;
  color: #f0f7ff;
  letter-spacing: -0.01em;
}

.step-line {
  width: 16px;
  height: 2px;
  background: linear-gradient(90deg, rgba(255, 122, 24, 0.5), rgba(255, 122, 24, 0.2));
  border-radius: 999px;
  box-shadow: 0 0 8px rgba(255, 122, 24, 0.3);
}

.muted-step .step-name {
  color: rgba(200, 215, 232, 0.72);
}

.board-col {
  border-radius: 20px;
  border: 1px solid rgba(255, 255, 255, 0.1);
  background: rgba(255, 255, 255, 0.07);
  padding: 14px;
  min-height: 520px;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.05);
  transition: all 250ms ease;
}

.board-col:hover {
  border-color: rgba(255, 122, 24, 0.3);
}

.col-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding-bottom: 10px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
}

.col-title {
  font-weight: 900;
  color: #f0f7ff;
}

.count-chip {
  background: rgba(255, 122, 24, 0.2);
  border: 1px solid rgba(255, 122, 24, 0.4);
  color: #ffd4b0;
}

.col-list {
  margin-top: 12px;
  display: grid;
  gap: 10px;
}

.task-card {
  border: 1px solid rgba(255, 255, 255, 0.1);
  background: rgba(255, 255, 255, 0.08);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.2);
  transition: all 250ms cubic-bezier(0.4, 0, 0.2, 1);
  position: relative;
  overflow: hidden;
}

.task-card::before {
  content: '';
  position: absolute;
  top: 0; left: 0;
  width: 4px;
  height: 100%;
  background: linear-gradient(180deg, rgba(255, 122, 24, 0.8), rgba(255, 80, 20, 0.6));
  opacity: 0;
  transition: opacity 200ms ease;
}

.task-card:hover {
  transform: translateY(-3px) scale(1.01);
  border-color: rgba(255, 122, 24, 0.4);
  box-shadow: 0 14px 36px rgba(0, 0, 0, 0.35), 0 0 20px rgba(255, 122, 24, 0.15);
  background: rgba(255, 255, 255, 0.12);
}

.task-card:hover::before {
  opacity: 1;
}

.task-top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 10px;
}

.task-title {
  font-weight: 900;
  color: #f0f7ff;
  letter-spacing: -0.01em;
}

.prio {
  border: 1px solid rgba(255, 255, 255, 0.12);
  font-weight: 700;
}

.prio-P0 {
  background: rgba(220, 38, 38, 0.25);
  color: #ffa0a0;
  border-color: rgba(220, 38, 38, 0.5);
}

.prio-P1 {
  background: rgba(255, 122, 24, 0.2);
  color: #ffd4b0;
  border-color: rgba(255, 122, 24, 0.4);
}

.prio-P2 {
  background: rgba(255, 255, 255, 0.1);
  color: rgba(200, 215, 232, 0.92);
  border-color: rgba(255, 255, 255, 0.2);
}

.task-meta {
  margin-top: 8px;
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.pill {
  font-size: 0.78rem;
  padding: 4px 10px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.1);
  border: 1px solid rgba(255, 255, 255, 0.15);
  color: rgba(220, 235, 255, 0.88);
  transition: all 200ms ease;
}

.pill:hover {
  background: rgba(255, 255, 255, 0.16);
  transform: scale(1.02);
}

.task-note {
  margin-top: 10px;
  color: rgba(220, 235, 255, 0.78);
  line-height: 1.5;
}

.task-actions {
  margin-top: 12px;
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}

.task-actions .v-btn {
  min-height: 44px;
  font-weight: 700;
  transition: all 200ms ease;
}

.task-actions .v-btn:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 20px rgba(255, 122, 24, 0.3);
}

.task-actions .v-btn:focus-visible {
  outline: 2px solid rgba(255, 180, 100, 0.95);
  outline-offset: 3px;
  box-shadow: 0 0 0 6px rgba(255, 140, 40, 0.3);
}

.empty {
  padding: 12px;
  border-radius: 18px;
  border: 1px dashed rgba(255, 122, 24, 0.3);
  color: rgba(220, 235, 255, 0.82);
  text-align: center;
  font-weight: 600;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  padding: 24px 16px;
  background: linear-gradient(180deg, rgba(255, 122, 24, 0.06), rgba(255, 255, 255, 0.02));
}

.empty-icon {
  width: 44px;
  height: 44px;
  border-radius: 50%;
  background: rgba(255, 122, 24, 0.12);
  border: 1px solid rgba(255, 122, 24, 0.25);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.1rem;
  opacity: 0.8;
  color: rgba(255, 160, 100, 0.85);
}

.empty-hint {
  font-size: 0.82rem;
  color: rgba(195, 210, 230, 0.7);
  font-weight: 500;
}

.panel-actions {
  margin-top: 14px;
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}

.panel-actions .v-btn {
  min-height: 44px;
  font-weight: 700;
  transition: all 200ms ease;
}

.panel-actions .v-btn:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 20px rgba(255, 122, 24, 0.3);
}

.panel-actions .v-btn:focus-visible {
  outline: 2px solid rgba(255, 180, 100, 0.95);
  outline-offset: 3px;
  box-shadow: 0 0 0 6px rgba(255, 140, 40, 0.3);
}

.task-foot {
  margin-top: 10px;
  font-size: 0.78rem;
  color: rgba(200, 215, 232, 0.72);
}

.panel-head {
  display: flex;
  justify-content: space-between;
  gap: 12px;
}

.evt-name {
  font-weight: 900;
  color: #f0f7ff;
  letter-spacing: -0.02em;
}

.evt-meta {
  margin-top: 6px;
}

.muted {
  color: rgba(200, 215, 232, 0.92);
}

.spacer {
  height: 12px;
}

/* Dark inputs */
:deep(.v-field) {
  background: rgba(6, 19, 33, 0.65) !important;
  border-radius: 14px;
  border-color: rgba(255, 255, 255, 0.1) !important;
}

:deep(.v-field__input) {
  color: rgba(240, 247, 255, 0.95) !important;
}

:deep(.v-label) {
  color: rgba(195, 208, 222, 0.78) !important;
}

:deep(.v-select .v-field) {
  border-color: rgba(255, 255, 255, 0.1) !important;
}

/* Error Toast */
.ic-toast-error {
  position: fixed;
  bottom: 24px;
  left: 50%;
  transform: translateX(-50%);
  background: linear-gradient(135deg, rgba(220, 38, 38, 0.95), rgba(185, 28, 28, 0.95));
  color: #fff;
  padding: 12px 20px;
  border-radius: 10px;
  font-size: 14px;
  font-weight: 600;
  display: flex;
  align-items: center;
  gap: 8px;
  box-shadow: 0 4px 20px rgba(220, 38, 38, 0.5);
  z-index: 9999;
  border: 1px solid rgba(255, 100, 100, 0.3);
}

.toast-fade-enter-active,
.toast-fade-leave-active {
  transition: opacity 0.25s ease, transform 0.25s ease;
}

.toast-fade-enter-from,
.toast-fade-leave-to {
  opacity: 0;
  transform: translateX(-50%) translateY(10px);
}

/* Elder Context Breadcrumb Navigation */
.elder-context-bar {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 16px;
  margin-bottom: 16px;
  border-radius: 14px;
  background: linear-gradient(135deg, rgba(220, 38, 38, 0.15) 0%, rgba(12, 28, 48, 0.85) 50%);
  border: 1px solid rgba(255, 122, 24, 0.25);
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.3);
  flex-wrap: wrap;
}

.ctx-crumb, .ctx-current, .ctx-event {
  display: flex;
  align-items: center;
  gap: 6px;
}

.ctx-icon {
  font-size: 0.9rem;
}

.ctx-link {
  color: rgba(220, 235, 255, 0.85);
  text-decoration: none;
  font-weight: 600;
  font-size: 0.88rem;
  transition: color 0.2s ease;
}

.ctx-link:hover {
  color: #ffd4b0;
}

.ctx-label {
  color: #f0f7ff;
  font-weight: 700;
  font-size: 0.88rem;
}

.ctx-sep {
  color: rgba(255, 122, 24, 0.5);
  font-weight: 300;
}

.ctx-event {
  background: rgba(255, 122, 24, 0.1);
  padding: 4px 10px;
  border-radius: 8px;
  border: 1px solid rgba(255, 122, 24, 0.2);
}

.evt-indicator {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  display: inline-block;
}

.evt-indicator.grade-I { background: #dc3545; box-shadow: 0 0 8px rgba(220, 53, 69, 0.8); }
.evt-indicator.grade-II { background: #fd7e14; box-shadow: 0 0 8px rgba(253, 126, 20, 0.8); }
.evt-indicator.grade-III { background: #ffc107; box-shadow: 0 0 8px rgba(255, 193, 7, 0.8); }
.evt-indicator.grade-IV { background: #28a745; box-shadow: 0 0 8px rgba(40, 167, 69, 0.8); }

.evt-title {
  color: #f0f7ff;
  font-weight: 700;
  font-size: 0.88rem;
}

.ctx-badge {
  font-size: 0.72rem;
  font-weight: 600;
  padding: 2px 8px;
  border-radius: 999px;
  background: rgba(10, 18, 33, 0.5);
  border: 1px solid rgba(255, 255, 255, 0.1);
  color: rgba(220, 235, 255, 0.8);
}

.task-badges {
  display: flex;
  gap: 6px;
  align-items: center;
  flex-shrink: 0;
}

.timeout-badge {
  font-size: 0.7rem;
  padding: 2px 8px;
  border-radius: 999px;
  font-weight: 700;
  animation: badgePulse 1.5s ease-in-out infinite;
}
.timeout-overdue {
  background: rgba(220, 38, 38, 0.85);
  color: #fff;
  border: 1px solid rgba(255, 80, 80, 0.6);
}
.timeout-near {
  background: rgba(255, 193, 7, 0.85);
  color: #5a3800;
  border: 1px solid rgba(255, 200, 60, 0.5);
}
@keyframes badgePulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.7; }
}

.pill-due--warn {
  background: rgba(220, 38, 38, 0.2) !important;
  border-color: rgba(220, 38, 38, 0.4) !important;
  color: #ffa0a0 !important;
}

.task-card--overdue {
  border-color: rgba(220, 38, 38, 0.5) !important;
  background: rgba(220, 38, 38, 0.12) !important;
  box-shadow: 0 0 20px rgba(220, 38, 38, 0.15) !important;
}
.task-card--overdue::after {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 3px;
  background: linear-gradient(90deg, #dc3545, #a71d2a);
}

.task-card--near-overdue {
  border-color: rgba(255, 193, 7, 0.4) !important;
  background: rgba(255, 193, 7, 0.08) !important;
}
.task-card--near-overdue::after {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 2px;
  background: linear-gradient(90deg, #ffc107, #e0a800);
}
@media (max-width: 768px) {
  .collab-layout { grid-template-columns: 1fr; }
  .collab-task-board { grid-template-columns: 1fr; }
  .collab-task-columns { grid-template-columns: 1fr; }
  .collab-task-column { min-width: 0; }
  .task-card { padding: 10px; }
  .task-card__title { font-size: 13px; }
  .task-card__desc { font-size: 11px; }
  .task-actions { flex-direction: column; }
  .task-tags { flex-wrap: wrap; }
  .ctx-section { flex-direction: column; }
}
@media (max-width: 375px) {
  .collab-task-columns { grid-template-columns: 1fr; }
  .task-card { padding: 8px; }
  .task-card__title { font-size: 12px; }
  .task-card__desc { font-size: 10px; }
  .task-tag { font-size: 10px; padding: 2px 6px; }
  .ctx-event { display: none; }
}
</style>
