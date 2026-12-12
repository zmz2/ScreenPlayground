<template>
  <v-card class="rs-card" elevation="0">
    <div class="card-head">
      <div>
        <div class="kicker">Delay Rescheduling Comparison</div>
        <h2 class="title">Current Plan vs Proposed Plan</h2>
      </div>
      <div class="head-actions">
        <v-btn
          color="secondary"
          :disabled="!store.proposal || clearLoading"
          :loading="clearLoading"
          size="small"
          variant="tonal"
          @click="handleClearProposal"
        >Clear</v-btn>
        <v-btn
          color="primary"
          :disabled="!store.proposal || applyLoading"
          :loading="applyLoading"
          size="small"
          variant="tonal"
          @click="handleApplyProposal"
        >Apply Plan</v-btn>
      </div>
    </div>

    <div class="rs-wrap">
      <div class="scenario">
        <div class="scenario-left">
          <div class="muted mono">Target Vessel</div>
          <div class="target">
            <div class="mono id">{{ selectedCall?.id || 'N/A' }}</div>
            <div class="name">{{ selectedCall?.name || 'Not Selected' }}</div>
          </div>
        </div>
        <div class="scenario-right">
          <div class="muted mono">Simulate Delay</div>
          <div class="slider-row">
            <v-slider
              v-model="delay"
              color="warning"
              density="compact"
              :max="180"
              :min="0"
              :step="10"
              thumb-label="always"
              track-color="rgba(255,255,255,0.10)"
            />
            <v-btn
              color="warning"
              :loading="generateLoading"
              size="small"
              variant="tonal"
              @click="handleGenerate"
            >Generate Plan</v-btn>
          </div>
        </div>
      </div>

      <div class="compare">
        <div class="pane">
          <div class="pane-head">
            <div class="mono tag">CURRENT</div>
            <div class="label">Current Plan</div>
          </div>
          <div class="pane-body">
            <MiniGantt
              :assignments="currentBerthAssignments"
              :calls-by-id="store.callsById"
              :highlight-ids="[]"
              :horizon="store.horizon"
            />
            <div class="metrics mono">
              <div class="m">
                <div class="muted">Conflicts</div>
                <div class="val">{{ baseHigh }}/{{ baseAll }}</div>
              </div>
              <div class="m">
                <div class="muted">Target Start</div>
                <div class="val">{{ hm(selectedAssignment?.startMs) }}</div>
              </div>
              <div class="m">
                <div class="muted">Target End</div>
                <div class="val">{{ hm(selectedAssignment?.endMs) }}</div>
              </div>
            </div>
          </div>
        </div>

        <div class="pane">
          <div class="pane-head">
            <div class="mono tag alt">PROPOSED</div>
            <div class="label">Proposed Plan</div>
          </div>
          <div class="pane-body">
            <MiniGantt
              :assignments="proposedBerthAssignments"
              :calls-by-id="store.callsById"
              :highlight-ids="movedIds"
              :horizon="store.horizon"
            />
            <div class="metrics mono">
              <div class="m">
                <div class="muted">Conflicts</div>
                <div class="val">{{ propHigh }}/{{ propAll }}</div>
              </div>
              <div class="m">
                <div class="muted">Changes</div>
                <div class="val">{{ store.proposal?.changes?.length || 0 }}</div>
              </div>
              <div class="m">
                <div class="muted">Description</div>
                <div class="val small">{{ store.proposal?.note || 'Not Generated' }}</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="change-list">
        <div class="list-head">
          <div class="text-subtitle-2 font-weight-bold">Change Details</div>
          <div class="muted mono">{{ store.proposal?.changes?.length || 0 }} items</div>
        </div>
        <v-table density="compact">
          <thead>
            <tr>
              <th>Type</th>
              <th>Task</th>
              <th>Delta</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(c, idx) in (store.proposal?.changes || []).slice(0, 10)" :key="idx">
              <td class="mono">{{ c.kind }}</td>
              <td class="mono">{{ c.assignmentId?.slice(-6) }}</td>
              <td class="mono">{{ c.deltaMinutes ? `${c.deltaMinutes}min` : '-' }}</td>
            </tr>
            <tr v-if="(store.proposal?.changes || []).length === 0">
              <td class="muted" colspan="3">First select a timeline task, then use the slider to simulate delay and generate a plan.</td>
            </tr>
          </tbody>
        </v-table>
      </div>
    </div>
  </v-card>
</template>

<script setup>
  import { computed, ref } from 'vue'
  import MiniGantt from '@/apps/port-scheduler/components/MiniGantt.vue'
  import { formatHm } from '@/apps/port-scheduler/services/scheduler'
  import { usePortSchedulerStore } from '@/apps/port-scheduler/stores/portScheduler'

  const store = usePortSchedulerStore()
  const delay = ref(40)

  // Anxious: Loading states with debounce protection
  const generateLoading = ref(false)
  const applyLoading = ref(false)
  const clearLoading = ref(false)
  let generateTimer = null
  let applyTimer = null
  let clearTimer = null

  // Anxious: Generate with debounce
  function handleGenerate () {
    if (generateTimer || generateLoading.value) return
    generateLoading.value = true
    store.generateProposal({ delayMinutes: delay.value })
    generateTimer = setTimeout(() => {
      generateLoading.value = false
      generateTimer = null
    }, 600)
  }

  // Anxious: Clear with debounce
  function handleClearProposal () {
    if (clearTimer || clearLoading.value) return
    clearLoading.value = true
    store.clearProposal()
    clearTimer = setTimeout(() => {
      clearLoading.value = false
      clearTimer = null
    }, 400)
  }

  const selectedAssignment = computed(() => store.selectedAssignment)
  const selectedCall = computed(() => store.selectedCall)

  const baseAll = computed(() => store.conflicts.length)
  const baseHigh = computed(() => store.conflicts.filter(c => c.severity === 'high').length)

  const propAll = computed(() => (store.proposal?.conflicts || []).length)
  const propHigh = computed(() => (store.proposal?.conflicts || []).filter(c => c.severity === 'high').length)

  const currentBerthAssignments = computed(() => {
    const berthId = store.selected.berthId
    return store.assignments.filter(a => a.berthId === berthId).slice().sort((a, b) => a.startMs - b.startMs)
  })

  const proposedBerthAssignments = computed(() => {
    const berthId = store.selected.berthId
    const list = store.proposal?.assignments || []
    if (list.length === 0) return currentBerthAssignments.value
    return list.filter(a => a.berthId === berthId).slice().sort((a, b) => a.startMs - b.startMs)
  })

  const movedIds = computed(() => (store.proposal?.changes || []).map(x => x.assignmentId).filter(Boolean))

  function hm (ts) {
    if (!ts) return '--:--'
    return formatHm(ts)
  }

  // Anxious: Apply proposal with debounce
  async function handleApplyProposal () {
    if (applyTimer || applyLoading.value) return
    if (!store.proposal?.assignments?.length) {
      store.toast('No applicable plan, please generate a rescheduling plan first', 'error')
      return
    }
    applyLoading.value = true
    await store.applyProposal()
    applyTimer = setTimeout(() => {
      applyLoading.value = false
      applyTimer = null
    }, 600)
  }
</script>

<style scoped>
.rs-card {
  border-radius: 0;
  background: transparent;
  border: 0;
}

.card-head {
  padding: 14px 14px 10px;
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 10px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.14);
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.06), transparent);
}

.kicker {
  font-size: 12px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: rgba(255, 255, 255, 0.66);
}

.title {
  margin: 4px 0 0;
  font-size: 16px;
  font-weight: 800;
  letter-spacing: 0.01em;
  color: rgba(255, 255, 255, 0.94);
}

.head-actions {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  justify-content: flex-end;
}

.rs-wrap {
  padding: 10px 14px 14px;
}

.scenario {
  display: grid;
  grid-template-columns: 220px 1fr;
  gap: 12px;
  padding-bottom: 10px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.12);
}

.target {
  margin-top: 6px;
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 12px;
  padding: 10px 10px;
  background: rgba(255, 255, 255, 0.04);
}

.id {
  font-weight: 900;
  letter-spacing: 0.08em;
  color: rgba(255, 255, 255, 0.72);
}

.name {
  margin-top: 4px;
  font-weight: 800;
  letter-spacing: 0.01em;
  color: rgba(255, 255, 255, 0.92);
}

.slider-row {
  display: grid;
  grid-template-columns: 1fr auto;
  gap: 10px;
  align-items: center;
}

.compare {
  margin-top: 12px;
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}

.pane {
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 14px;
  overflow: hidden;
  background: rgba(255, 255, 255, 0.035);
}

.pane-head {
  padding: 10px 12px;
  display: flex;
  align-items: baseline;
  gap: 10px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.12);
  background: rgba(0, 0, 0, 0.18);
}

.tag {
  letter-spacing: 0.1em;
  font-weight: 900;
  color: rgba(246, 195, 67, 0.85);
}

.tag.alt {
  color: rgba(31, 119, 210, 0.85);
}

.pane-body {
  padding: 10px 12px 12px;
}

.metrics {
  margin-top: 10px;
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 10px;
}

.m {
  border: 1px solid rgba(255, 255, 255, 0.10);
  border-radius: 12px;
  padding: 8px 10px;
  background: rgba(255, 255, 255, 0.03);
}

.val {
  margin-top: 6px;
  font-weight: 900;
  letter-spacing: 0.02em;
  color: rgba(255, 255, 255, 0.88);
}

.val.small {
  font-weight: 600;
  letter-spacing: 0.01em;
  font-size: 11px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.change-list {
  margin-top: 12px;
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 14px;
  overflow: hidden;
  background: rgba(255, 255, 255, 0.03);
}

.list-head {
  padding: 10px 12px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-bottom: 1px solid rgba(255, 255, 255, 0.12);
}

.mono {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace;
}

.muted {
  color: rgba(255, 255, 255, 0.6);
}

@media (max-width: 960px) {
  .scenario {
    grid-template-columns: 1fr;
  }
  .compare {
    grid-template-columns: 1fr;
  }
}
</style>
