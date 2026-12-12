<template>
  <MuseumFlowShell title="Exhibition Switch">
    <v-row dense>
      <v-col cols="12" lg="5">
        <v-card class="mf-surface" elevation="0" rounded="xl">
          <v-card-title class="mf-title">
            Switch Schedule
            <span class="mf-sub">Window + Risk + Task Progress</span>
          </v-card-title>
          <v-card-text>
            <div class="list">
              <div
                v-for="p in store.switchPlans"
                :key="p.id"
                class="plan"
                :class="{ active: store.selected.planId === p.id }"
                data-testid="mf-plan-card"
                @click="store.selectPlan(p.id)"
              >
                <div class="plan-head">
                  <div class="to">{{ p.to }}</div>
                  <StatusPill :tone="riskTone(p.risk)">Risk {{ p.risk }}</StatusPill>
                </div>
                <div class="plan-meta">
                  <span class="muted">{{ p.from }}</span>
                  <span class="dot" />
                  <span class="muted">Window</span>
                  <span class="mono">{{ p.windowStart }}</span>
                  <span class="muted">-</span>
                  <span class="mono">{{ p.windowEnd }}</span>
                </div>
                <div class="progress">
                  <v-progress-linear color="primary" height="10" :model-value="planProgress(p)" rounded />
                  <div class="ptext muted">Progress {{ planProgress(p) }}% · Owner {{ p.owner }}</div>
                </div>
              </div>
            </div>
          </v-card-text>
        </v-card>
      </v-col>

      <v-col cols="12" lg="7">
        <v-card class="mf-surface" elevation="0" rounded="xl">
          <v-card-title class="mf-title">
            Switch Tasks
            <span class="mf-sub">{{ store.selectedPlan?.to || '' }}</span>
          </v-card-title>
          <v-card-text>
            <div v-if="store.selectedPlan" class="detail">
              <div class="detail-head">
                <div>
                  <div class="detail-title">{{ store.selectedPlan.from }} → {{ store.selectedPlan.to }}</div>
                  <div class="detail-meta">
                    <StatusPill :tone="riskTone(store.selectedPlan.risk)">Risk {{ store.selectedPlan.risk }}</StatusPill>
                    <span class="muted">Window</span>
                    <span class="mono">{{ store.selectedPlan.windowStart }}</span>
                    <span class="muted">-</span>
                    <span class="mono">{{ store.selectedPlan.windowEnd }}</span>
                    <span class="dot" />
                    <span class="muted">Owner</span>
                    <span class="mono">{{ store.selectedPlan.owner }}</span>
                  </div>
                  <div class="muted mt-2">{{ store.selectedPlan.notes }}</div>
                </div>
                <div class="detail-actions">
                  <v-btn color="primary" :loading="submittingTask" variant="flat" @click="openAdd = true">Add Task</v-btn>
                </div>
              </div>

              <v-divider class="my-4" />

              <div class="block-title">Task List</div>
              <div class="tasks">
                <div v-for="t in store.selectedPlan.tasks" :key="t.id" class="task">
                  <div class="task-left">
                    <v-icon
                      :class="{ done: t.status === 'Completed' }"
                      :icon="t.status === 'Completed' ? 'mdi-check-circle' : t.status === 'In Progress' ? 'mdi-progress-clock' : 'mdi-circle-outline'"
                      size="18"
                    />
                    <div>
                      <div class="task-label">{{ t.label }}</div>
                      <div class="task-meta">
                        <span class="muted">{{ t.owner }}</span>
                        <span v-if="t.dueAt" class="muted">
                          <span class="dot" />
                          Due <span class="mono">{{ t.dueAt }}</span>
                        </span>
                      </div>
                    </div>
                  </div>
                  <div class="task-right">
                    <StatusPill :tone="taskTone(t.status)">{{ t.status }}</StatusPill>
                    <v-btn
                      :color="t.status === 'Completed' ? 'primary' : 'warning'"
                      size="small"
                      variant="tonal"
                      data-testid="mf-toggle-task-btn"
                      @click="store.toggleSwitchTask(t.id)"
                    >
                      {{ t.status === 'Completed' ? 'Undo Complete' : 'Mark Complete' }}
                    </v-btn>
                  </div>
                </div>
              </div>

              <v-divider class="my-4" />

              <div class="block-title">Switch Rhythm (Illustration)</div>
              <div class="timeline">
                <div class="line">
                  <div class="tag mono">{{ store.selectedPlan.windowStart }}</div>
                  <div class="bar">
                    <div class="fill" :style="{ width: `${planProgress(store.selectedPlan)}%` }" />
                  </div>
                  <div class="tag mono">{{ store.selectedPlan.windowEnd }}</div>
                </div>
                <div class="muted mt-2">
                  This simplified progress bar shows the advancement within the window, making it easy to quickly determine if more staff are needed on the shift dashboard.
                </div>
              </div>
            </div>
            <div v-else class="empty">Please select a switch schedule to view tasks.</div>
          </v-card-text>
        </v-card>
      </v-col>
    </v-row>

    <v-dialog v-model="openAdd" max-width="560">
      <v-card rounded="xl">
        <v-card-title class="dlg-title">Add Switch Task</v-card-title>
        <v-card-text>
          <div class="dlg-meta muted mb-3">Target: {{ store.selectedPlan?.to }}</div>
          <v-text-field v-model="draftLabel" density="comfortable" label="Task Description" variant="outlined" />
          <v-text-field v-model="draftOwner" density="comfortable" label="Owner" variant="outlined" />
          <v-text-field v-model="draftDue" density="comfortable" label="Due Time (e.g. 04-11 10:00)" variant="outlined" />
        </v-card-text>
        <v-card-actions class="px-4 pb-4">
          <v-spacer />
          <v-btn variant="text" @click="openAdd = false">Cancel</v-btn>
          <v-btn color="primary" variant="flat" @click="submitTask()">Add</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </MuseumFlowShell>
</template>

<script setup>
  import { onMounted, ref } from 'vue'
  import MuseumFlowShell from '@/apps/museum-flow/components/MuseumFlowShell.vue'
  import StatusPill from '@/apps/museum-flow/components/StatusPill.vue'
  import { useMuseumFlowProStore } from '@/apps/museum-flow/stores/museumFlowPro'

  const store = useMuseumFlowProStore()

  const openAdd = ref(false)
  const draftLabel = ref('')
  const draftOwner = ref('Exhibition Team')
  const draftDue = ref('')
  const submittingTask = ref(false)

  function riskTone (risk) {
    if (risk === 'High') return 'critical'
    if (risk === 'Medium') return 'warning'
    return 'ok'
  }

  function taskTone (status) {
    if (status === 'Completed') return 'ok'
    if (status === 'In Progress') return 'warning'
    return 'info'
  }

  function planProgress (p) {
    const tasks = p?.tasks || []
    if (tasks.length === 0) return 0
    const done = tasks.filter(t => t.status === 'Completed').length
    return Math.round((done / tasks.length) * 100)
  }

  function submitTask () {
    if (!store.selectedPlan) return
    submittingTask.value = true
    store.addSwitchTask(store.selectedPlan.id, {
      label: draftLabel.value,
      owner: draftOwner.value,
      dueAt: draftDue.value,
    })
    draftLabel.value = ''
    draftOwner.value = 'Exhibition Team'
    draftDue.value = ''
    openAdd.value = false
    setTimeout(() => {
      submittingTask.value = false
    }, 400)
  }

  onMounted(() => {
    store.bootstrap()
    store.viewExhibitionSwitch()
  })
</script>

<style scoped>
.mf-surface {
  border: 1px solid rgba(17, 24, 39, 0.1);
  background: rgba(255, 255, 255, 0.86);
}

.mf-title {
  font-weight: 900;
  color: rgba(17, 24, 39, 0.92);
  display: flex;
  align-items: baseline;
  gap: 10px;
}

.mf-sub {
  font-size: 12px;
  font-weight: 600;
  color: rgba(17, 24, 39, 0.55);
}

.list {
  display: grid;
  gap: 10px;
}

.plan {
  border-radius: 16px;
  border: 1px solid rgba(17, 24, 39, 0.08);
  padding: 12px;
  background:
    radial-gradient(520px 140px at 14% 0%, rgba(30, 136, 229, 0.12), transparent 65%),
    linear-gradient(180deg, rgba(255, 255, 255, 0.92), rgba(248, 250, 252, 0.86));
  cursor: pointer;
  transition: transform 120ms ease, border-color 120ms ease, box-shadow 120ms ease;
  position: relative;
}

.plan::before {
  content: '';
  position: absolute;
  left: 0;
  top: 12px;
  bottom: 12px;
  width: 0;
  background: linear-gradient(180deg, rgba(30, 136, 229, 0.5), rgba(0, 184, 255, 0.5));
  border-radius: 0 4px 4px 0;
  transition: width 120ms ease;
}

.plan:hover {
  transform: translateY(-1px);
  border-color: rgba(30, 136, 229, 0.22);
}

.plan:hover::before {
  width: 4px;
}

.plan.active {
  border-color: rgba(30, 136, 229, 0.48);
  box-shadow: 0 16px 30px rgba(2, 6, 23, 0.1);
  background:
    radial-gradient(520px 140px at 14% 0%, rgba(30, 136, 229, 0.18), transparent 65%),
    linear-gradient(180deg, rgba(255, 255, 255, 0.95), rgba(248, 250, 252, 0.9));
}

.plan.active::before {
  width: 5px;
}

.plan-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 10px;
  margin-bottom: 8px;
}

.to {
  font-weight: 900;
  color: rgba(17, 24, 39, 0.9);
  font-size: 13px;
  line-height: 1.25;
}

.plan-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
  font-size: 12px;
  color: rgba(17, 24, 39, 0.6);
  margin-bottom: 10px;
}

.progress .ptext {
  margin-top: 8px;
  font-size: 12px;
}

.detail-head {
  border-radius: 16px;
  border: 1px solid rgba(17, 24, 39, 0.08);
  padding: 12px;
  background:
    radial-gradient(620px 160px at 14% 0%, rgba(30, 136, 229, 0.12), transparent 60%),
    linear-gradient(180deg, rgba(255, 255, 255, 0.92), rgba(248, 250, 252, 0.86));
  display: flex;
  justify-content: space-between;
  gap: 12px;
  align-items: flex-start;
}

.detail-title {
  font-weight: 900;
  color: rgba(17, 24, 39, 0.92);
  margin-bottom: 8px;
}

.detail-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
  font-size: 12px;
  color: rgba(17, 24, 39, 0.6);
}

.block-title {
  font-weight: 900;
  color: rgba(17, 24, 39, 0.88);
  margin-bottom: 10px;
}

.tasks {
  display: grid;
  gap: 10px;
}

.task {
  border-radius: 16px;
  border: 1px solid rgba(17, 24, 39, 0.08);
  background: rgba(255, 255, 255, 0.74);
  padding: 12px;
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 10px;
}

.task-left {
  display: flex;
  gap: 10px;
  align-items: flex-start;
}

.task-left .done {
  color: rgba(22, 163, 74, 0.95);
}

.task-label {
  font-weight: 900;
  color: rgba(17, 24, 39, 0.9);
  font-size: 13px;
  line-height: 1.25;
}

.task-meta {
  margin-top: 6px;
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
  font-size: 12px;
  color: rgba(17, 24, 39, 0.6);
}

.task-right {
  display: flex;
  flex-direction: column;
  gap: 8px;
  align-items: flex-end;
}

.timeline .line {
  display: grid;
  grid-template-columns: auto 1fr auto;
  align-items: center;
  gap: 10px;
}

.bar {
  height: 12px;
  border-radius: 99px;
  background: rgba(30, 136, 229, 0.12);
  border: 1px solid rgba(30, 136, 229, 0.18);
  overflow: hidden;
}

.fill {
  height: 100%;
  background: linear-gradient(90deg, rgba(30, 136, 229, 0.95), rgba(0, 184, 255, 0.85));
}

.tag {
  font-size: 12px;
  color: rgba(17, 24, 39, 0.6);
}

.dlg-title {
  font-weight: 900;
}

.mono {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace;
}

.muted {
  color: rgba(17, 24, 39, 0.56);
}

.dot {
  width: 4px;
  height: 4px;
  border-radius: 99px;
  background: rgba(17, 24, 39, 0.28);
  display: inline-block;
}

.empty {
  padding: 10px 2px;
  color: rgba(17, 24, 39, 0.56);
  font-size: 13px;
}

@media (max-width: 960px) {
  .task {
    flex-direction: column;
    align-items: stretch;
  }
  .task-right {
    align-items: flex-start;
  }
}
</style>
