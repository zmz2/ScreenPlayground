<template>
  <QualityAuditShell>
    <QualityAuditSplitPane>
      <template #list>
        <v-card class="qa-card" variant="outlined">
          <v-card-title class="qa-card-title">CA Follow-up</v-card-title>
          <v-card-text>
            <v-list density="compact" nav>
              <v-list-item
                v-for="nc in store.nonconformities"
                :key="nc.id"
                :active="nc.id === store.selectedNcId"
                :data-testid="'qa-ca-nc-row-' + nc.id"
                rounded="lg"
                @click="store.selectNc(nc.id)"
              >
                <template #prepend>
                  <v-icon class="qa-ic" size="18">mdi-wrench-clock-outline</v-icon>
                </template>
                <v-list-item-title class="qa-list-title">{{ nc.code }}</v-list-item-title>
                <v-list-item-subtitle class="qa-list-sub">
                  {{ nc.title }} · {{ nc.owner }}
                </v-list-item-subtitle>
                <template #append>
                  <QualityAuditStatusChip :value="nc.status" />
                </template>
              </v-list-item>
            </v-list>
          </v-card-text>
        </v-card>

        <v-card class="qa-card" variant="outlined">
          <v-card-title class="qa-card-title">Quick Actions</v-card-title>
          <v-card-text class="qa-actions">
            <v-btn class="qa-btn" :disabled="!store.selectedCorrectiveAction" variant="outlined" data-testid="qa-ca-advance" @click="store.advanceNcStatus(store.selectedNc.id)">
              Advance Status
            </v-btn>
            <v-btn class="qa-btn" :disabled="!store.selectedNc" variant="text" @click="router.push('/apps/quality-audit/nonconformity')">
              Back to Registration
            </v-btn>
          </v-card-text>
        </v-card>
      </template>

      <v-card class="qa-card" variant="outlined">
        <v-card-title class="qa-card-title">
          Corrective Action Plan & Verification
          <v-spacer />
          <QualityAuditStatusChip :value="store.selectedNc?.status || ''" />
        </v-card-title>
        <v-card-text v-if="store.selectedNc && store.selectedCorrectiveAction">
          <div class="qa-ca-head">
            <div class="qa-ca-meta">
              <p class="qa-meta-k">Nonconformity</p>
              <p class="qa-meta-v">{{ store.selectedNc.code }} · {{ store.selectedNc.title }}</p>
            </div>
            <div class="qa-ca-meta">
              <p class="qa-meta-k">Due</p>
              <p class="qa-meta-v">{{ store.selectedNc.dueDate }}</p>
            </div>
            <div class="qa-ca-meta">
              <p class="qa-meta-k">Owner</p>
              <p class="qa-meta-v">{{ store.selectedNc.owner }}</p>
            </div>
          </div>

          <v-divider class="my-3" />

          <v-textarea
            v-model="plan"
            density="compact"
            label="Corrective Plan"
            placeholder="Clearly describe quarantine/re-inspection/root cause/correction/prevention..."
            rows="3"
            variant="outlined"
          />
          <div class="qa-row-actions">
            <v-btn class="qa-btn" variant="outlined" @click="savePlan()">Save Plan</v-btn>
            <v-btn class="qa-btn qa-btn-primary" variant="flat" @click="markAsInAction()">Mark In Progress</v-btn>
          </div>

          <v-divider class="my-4" />

          <div class="qa-panels">
            <v-card class="qa-subcard" variant="outlined">
              <v-card-title class="qa-subtitle">
                Task List
                <v-spacer />
                <v-btn size="small" variant="text" @click="addTaskDialog = true">Add</v-btn>
              </v-card-title>
              <v-card-text>
                <v-data-table
                  density="compact"
                  :headers="taskHeaders"
                  item-key="id"
                  :items="store.selectedCorrectiveAction.tasks"
                >
                  <template #item.status="{ item }">
                    <v-select
                      density="compact"
                      hide-details
                      :items="['Pending', 'In Progress', 'Completed']"
                      :model-value="item.status"
                      variant="outlined"
                      @update:model-value="val => store.setTaskStatus(store.selectedCorrectiveAction.id, item.id, val)"
                    />
                  </template>
                </v-data-table>
              </v-card-text>
            </v-card>

            <v-card class="qa-subcard" variant="outlined">
              <v-card-title class="qa-subtitle">Extension & Verification</v-card-title>
              <v-card-text>
                <div class="qa-ext">
                  <p class="qa-muted">
                    Extension Requests: {{ (store.selectedCorrectiveAction.extensions || []).length }}.
                  </p>
                  <div class="qa-ext-row">
                    <v-text-field
                      v-model="extDays"
                      density="compact"
                      hide-details
                      label="Extension Days"
                      type="number"
                      variant="outlined"
                    />
                    <v-text-field
                      v-model="extReason"
                      density="compact"
                      hide-details
                      label="Reason"
                      variant="outlined"
                    />
                    <v-btn class="qa-btn" variant="outlined" @click="requestExt()">Submit</v-btn>
                  </div>
                </div>

                <v-divider class="my-3" />

                <v-alert v-if="store.selectedCorrectiveAction.verification?.result !== 'Unverified'" color="success" variant="tonal">
                  Verified: {{ store.selectedCorrectiveAction.verification.result }} · {{ store.selectedCorrectiveAction.verification.verifier }}
                  · {{ store.selectedCorrectiveAction.verification.verifiedAt }}
                </v-alert>

                <div class="qa-verify">
                  <v-select
                    v-model="verifyResult"
                    density="compact"
                    :items="['Pass', 'Fail']"
                    label="Conclusion"
                    variant="outlined"
                  />
                  <v-text-field v-model="verifier" density="compact" label="Verifier" variant="outlined" />
                  <v-textarea
                    v-model="verifyNote"
                    density="compact"
                    label="Remarks"
                    rows="2"
                    variant="outlined"
                  />
                  <div class="qa-row-actions">
                    <v-btn class="qa-btn" variant="outlined" @click="router.push('/apps/quality-audit/evidence-archive')">Select Evidence</v-btn>
                    <v-btn class="qa-btn qa-btn-primary" variant="flat" data-testid="qa-ca-verify-btn" @click="doVerify()">Record Verification</v-btn>
                  </div>
                </div>
              </v-card-text>
            </v-card>
          </div>
        </v-card-text>
        <v-card-text v-else>
          <QualityAuditEmptyState body="Please select a nonconformity from the left." title="No CA Selected" />
        </v-card-text>
      </v-card>
    </QualityAuditSplitPane>

    <v-dialog v-model="addTaskDialog" max-width="560">
      <v-card class="qa-dialog" variant="outlined">
        <v-card-title class="qa-card-title">Add CA Task</v-card-title>
        <v-card-text class="qa-dialog-body">
          <v-text-field v-model="newTaskTitle" density="compact" label="Task" variant="outlined" />
          <v-text-field v-model="newTaskOwner" density="compact" label="Owner" variant="outlined" />
          <v-text-field
            v-model="newTaskDue"
            density="compact"
            label="Due Date"
            type="date"
            variant="outlined"
          />
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn variant="text" @click="addTaskDialog = false">Cancel</v-btn>
          <v-btn class="qa-btn qa-btn-primary" variant="flat" @click="addTask()">Add</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </QualityAuditShell>
</template>

<script setup>
  import { ref, watch } from 'vue'
  import { useRouter } from 'vue-router'
  import QualityAuditEmptyState from '@/apps/quality-audit/components/QualityAuditEmptyState.vue'
  import QualityAuditShell from '@/apps/quality-audit/components/QualityAuditShell.vue'
  import QualityAuditSplitPane from '@/apps/quality-audit/components/QualityAuditSplitPane.vue'
  import QualityAuditStatusChip from '@/apps/quality-audit/components/QualityAuditStatusChip.vue'
  import { useQualityAuditStore } from '@/apps/quality-audit/stores/qualityAudit'
  import { eventBus } from '@/shared/controller'

  const router = useRouter()
  const store = useQualityAuditStore()

  const taskHeaders = [
    { title: 'Task', key: 'title' },
    { title: 'Owner', key: 'owner', width: 110 },
    { title: 'Due', key: 'dueDate', width: 120 },
    { title: 'Status', key: 'status', width: 140 },
  ]

  const plan = ref('')
  const extDays = ref(1)
  const extReason = ref('')

  const verifyResult = ref('Pass')
  const verifier = ref('Verifier')
  const verifyNote = ref('')

  const addTaskDialog = ref(false)
  const newTaskTitle = ref('')
  const newTaskOwner = ref('')
  const newTaskDue = ref(new Date(Date.now() + 1000 * 60 * 60 * 24 * 2).toISOString().slice(0, 10))

  watch(
    () => store.selectedCorrectiveAction?.id,
    () => {
      plan.value = store.selectedCorrectiveAction?.plan || ''
      extDays.value = 1
      extReason.value = ''
      verifyNote.value = ''
    },
    { immediate: true },
  )

  function savePlan () {
    const ca = store.selectedCorrectiveAction
    if (!ca) return
    store.patchCorrectiveAction(ca.id, { plan: plan.value })
    if (String(plan.value || '').trim()) {
      eventBus.emit('apps:quality-audit:update_corrective_plan', { caId: ca.id })
    }
    if (store.selectedNc) {
      store.pushNcTimeline(store.selectedNc.id, 'Updated CA Plan', 'CA plan saved.')
    }
  }

  function markAsInAction () {
    if (!store.selectedNc) return
    if (store.selectedNc.status === 'Assigned' || store.selectedNc.status === 'Submitted' || store.selectedNc.status === 'Draft') {
      store.patchNc(store.selectedNc.id, { status: 'In Progress' })
      store.pushNcTimeline(store.selectedNc.id, 'In Progress', 'Starting CA tasks.')
    }
  }

  function requestExt () {
    const ca = store.selectedCorrectiveAction
    if (!ca) return
    store.requestExtension(ca.id, { days: extDays.value, reason: extReason.value })
    extReason.value = ''
  }

  function doVerify () {
    const ca = store.selectedCorrectiveAction
    if (!ca) return
    const evidenceIds = store.selectedNc?.evidenceIds || []
    store.verifyCorrectiveAction(ca.id, {
      result: verifyResult.value,
      verifier: verifier.value,
      note: verifyNote.value,
      evidenceIds,
    })
  }

  function addTask () {
    const ca = store.selectedCorrectiveAction
    if (!ca) return
    store.addCorrectiveTask(ca.id, {
      title: newTaskTitle.value,
      owner: newTaskOwner.value,
      dueDate: newTaskDue.value,
      status: 'Pending',
    })
    newTaskTitle.value = ''
    newTaskOwner.value = ''
    newTaskDue.value = new Date(Date.now() + 1000 * 60 * 60 * 24 * 2).toISOString().slice(0, 10)
    addTaskDialog.value = false
  }
</script>

<style scoped>
.qa-card {
  border-radius: 18px;
  border-color: rgba(12, 67, 130, 0.18);
  background: rgba(255, 255, 255, 0.92);
}

.qa-card-title {
  font-weight: 850;
  letter-spacing: -0.02em;
}

.qa-ic {
  color: rgba(10, 108, 255, 0.8);
}

.qa-list-title {
  font-weight: 750;
}

.qa-list-sub {
  color: rgba(10, 31, 55, 0.62);
}

.qa-actions {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}

.qa-btn {
  border-radius: 12px;
}

.qa-btn-primary {
  background: linear-gradient(135deg, rgba(10, 108, 255, 0.94), rgba(0, 179, 255, 0.92));
  color: #fff;
}

.qa-ca-head {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
}

.qa-ca-meta {
  padding: 10px 12px;
  border-radius: 16px;
  border: 1px solid rgba(12, 67, 130, 0.12);
  background: rgba(245, 250, 255, 0.88);
}

.qa-meta-k {
  margin: 0;
  color: rgba(10, 31, 55, 0.58);
  font-size: 0.86rem;
}

.qa-meta-v {
  margin: 6px 0 0;
  font-weight: 800;
  color: rgba(10, 31, 55, 0.92);
}

.qa-row-actions {
  margin-top: 10px;
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}

.qa-panels {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.qa-subcard {
  border-radius: 18px;
  border-color: rgba(12, 67, 130, 0.14);
  background: rgba(245, 250, 255, 0.9);
}

.qa-subtitle {
  font-weight: 850;
  letter-spacing: -0.02em;
}

.qa-muted {
  margin: 0;
  color: rgba(10, 31, 55, 0.62);
}

.qa-ext-row {
  margin-top: 10px;
  display: grid;
  grid-template-columns: 110px minmax(0, 1fr) auto;
  gap: 10px;
  align-items: center;
}

.qa-dialog {
  border-radius: 18px;
  border-color: rgba(12, 67, 130, 0.18);
  background: rgba(255, 255, 255, 0.96);
}

.qa-dialog-body {
  display: grid;
  gap: 10px;
}

@media (max-width: 1100px) {
  .qa-panels {
    grid-template-columns: 1fr;
  }
  .qa-ca-head {
    grid-template-columns: 1fr;
  }
}
</style>
