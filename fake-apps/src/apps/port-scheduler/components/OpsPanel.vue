<template>
  <div class="ops">
    <!-- New User Guide Panel -->
    <div v-if="showGuide" class="block guide-block">
      <div class="block-head guide-head">
        <div>
          <div class="kicker">🌊 New User Guide</div>
          <div class="title">Berth Scheduling Process</div>
        </div>
        <v-btn color="primary" size="x-small" variant="text" @click="dismissGuide">Got it</v-btn>
      </div>
      <div class="guide-body">
        <div class="guide-step">
          <div class="step-num">1</div>
          <div class="step-content">
            <div class="step-title">View Vessel Queue</div>
            <div class="step-desc">Left panel shows vessels pending scheduling, including name, priority, and estimated berthing time</div>
          </div>
        </div>
        <div class="guide-step">
          <div class="step-num">2</div>
          <div class="step-content">
            <div class="step-title">Drag to Adjust Time</div>
            <div class="step-desc">Drag task blocks on the timeline to preview adjustments in real-time, auto-saved on release</div>
          </div>
        </div>
        <div class="guide-step">
          <div class="step-num">3</div>
          <div class="step-content">
            <div class="step-title">Monitor Conflict Hotspots</div>
            <div class="step-desc">Red/yellow cells indicate berth conflicts, click to locate and view details</div>
          </div>
        </div>
        <div class="guide-step">
          <div class="step-num">4</div>
          <div class="step-content">
            <div class="step-title">Use Delay Rescheduling</div>
            <div class="step-desc">Select a task and set delay time, system automatically generates optimal rescheduling plan</div>
          </div>
        </div>
      </div>
    </div>

    <div class="block">
      <div class="block-head">
        <div>
          <div class="kicker">Operations Panel</div>
          <div class="title">Vessel Queue</div>
        </div>
        <div class="head-right">
          <!-- Enhanced TEU explanation with more details -->
          <v-tooltip location="top" text="TEU: Standard container unit, 1 TEU ≈ 1 x 20ft container">
            <template #activator="{ props }">
              <v-chip v-bind="props" color="secondary" size="x-small" variant="outlined">TEU?</v-chip>
            </template>
          </v-tooltip>
          <!-- Conflict explanation tooltip -->
          <v-tooltip location="top" :text="store.conflicts.length > 0 ? 'Berth schedules with time conflicts need adjustment' : 'No conflicts, scheduling normal'">
            <template #activator="{ props }">
              <v-chip v-bind="props" :color="high ? 'error' : 'secondary'" size="small" variant="tonal">Conflicts {{ store.conflicts.length }}</v-chip>
            </template>
          </v-tooltip>
        </div>
      </div>

      <div class="queue">
        <button
          v-for="item in callRows"
          :key="item.assignment.id"
          class="row"
          :class="{ active: store.selected.assignmentId === item.assignment.id }"
          :data-testid="`ps-assignment-row-${item.assignment.id}`"
          type="button"
          @click="store.selectAssignment(item.assignment.id)"
        >
          <div class="row-top">
            <!-- Ship name with tooltip -->
            <v-tooltip location="top" :text="`Vessel Name: ${item.call.name}`">
              <template #activator="{ props }">
                <span v-bind="props" class="name">{{ item.call.name }}</span>
              </template>
            </v-tooltip>
            <v-tooltip location="top" :text="prioTooltip(item.call.priority)">
              <template #activator="{ props }">
                <span v-bind="props" class="prio mono">{{ item.call.priority }}</span>
              </template>
            </v-tooltip>
          </div>
          <div class="row-mid mono">
            <!-- Berth ID with full explanation -->
            <v-tooltip location="top" :text="`Berth ${item.assignment.berthId}, port location for vessel docking`">
              <template #activator="{ props }">
                <span v-bind="props" class="berth-label">{{ item.assignment.berthId }}</span>
              </template>
            </v-tooltip>
            <span class="muted">·</span>
            <!-- Time range with explanation -->
            <v-tooltip location="top" :text="`Estimated docking time from ${hm(item.assignment.startMs)} to ${hm(item.assignment.endMs)}`">
              <template #activator="{ props }">
                <span v-bind="props">{{ hm(item.assignment.startMs) }}-{{ hm(item.assignment.endMs) }}</span>
              </template>
            </v-tooltip>
          </div>
          <div class="row-foot">
            <span class="chip">{{ item.call.service }}</span>
            <!-- TEU with enhanced tooltip -->
            <v-tooltip location="top" :text="`Container count: ${item.call.sizeTEU} TEU (standard container unit)`">
              <template #activator="{ props }">
                <span v-bind="props" class="muted mono teu-label">{{ item.call.sizeTEU }} TEU</span>
              </template>
            </v-tooltip>
            <span v-if="item.conflict" class="chip danger">Conflict</span>
          </div>
        </button>
      </div>

      <div class="create-job-form">
        <div class="form-title">+ Add Scheduling Job</div>
        <div class="form-grid">
          <label class="form-field">
            <span>Select Vessel</span>
            <select v-model="newJob.callId">
              <option value="">Please select...</option>
              <option v-for="call in availableCalls" :key="call.id" :value="call.id">
                {{ call.name }} ({{ call.sizeTEU }} TEU)
              </option>
            </select>
          </label>
          <label class="form-field">
            <span>Select Berth</span>
            <select v-model="newJob.berthId">
              <option value="">Please select...</option>
              <option v-for="berth in store.berths" :key="berth.id" :value="berth.id">
                {{ berth.name || berth.id }}
              </option>
            </select>
          </label>
          <label class="form-field">
            <span>Start Time</span>
            <input v-model="newJob.startMs" type="datetime-local">
          </label>
          <label class="form-field">
            <span>End Time</span>
            <input v-model="newJob.endMs" type="datetime-local">
          </label>
          <label class="form-field">
            <span>Priority</span>
            <select v-model="newJob.priority">
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="urgent">Urgent</option>
            </select>
          </label>
          <label class="form-field">
            <span>Notes</span>
            <input v-model="newJob.notes" placeholder="Optional" type="text">
          </label>
        </div>
        <button
          class="create-btn"
          :class="{ disabled: !canCreateJob }"
          :disabled="!canCreateJob"
          type="button"
          @click="createJob"
        >
          Create Scheduling Job
        </button>
      </div>
    </div>

    <div class="block">
      <div class="block-head">
        <div>
          <div class="kicker">Updates</div>
          <div class="title">Operation Log</div>
        </div>
        <v-btn
          color="secondary"
          :loading="showInfoLoading"
          size="small"
          variant="text"
          @click="handleShowInfo"
        >Info</v-btn>
      </div>
      <div class="activity mono">
        <div v-for="log in store.activity" :key="log.id" class="log">
          <span class="time">{{ hm(log.atMs) }}</span>
          <span class="lvl" :class="log.level">{{ log.level }}</span>
          <span class="text">{{ log.text }}</span>
        </div>
        <div v-if="!store.activity?.length" class="muted py-3 px-2">No operation logs yet.</div>
      </div>
    </div>
  </div>
</template>

<script setup>
  import { computed, onMounted, reactive, ref } from 'vue'
  import { formatHm, makeId } from '@/apps/port-scheduler/services/scheduler'
  import { usePortSchedulerStore } from '@/apps/port-scheduler/stores/portScheduler'

  const store = usePortSchedulerStore()

  const newJob = reactive({
    callId: '',
    berthId: '',
    startMs: '',
    endMs: '',
    priority: 'medium',
    notes: '',
  })

  const availableCalls = computed(() => {
    const assignedCallIds = new Set((store.assignments || []).map(a => a.callId))
    return (store.calls || []).filter(c => !assignedCallIds.has(c.id))
  })

  const canCreateJob = computed(() => {
    return newJob.callId && newJob.berthId && newJob.startMs && newJob.endMs
  })

  async function createJob () {
    if (!canCreateJob.value) return

    const startTs = new Date(newJob.startMs).getTime()
    const endTs = new Date(newJob.endMs).getTime()

    if (isNaN(startTs) || isNaN(endTs) || endTs <= startTs) {
      store.toast('Time format error or end time earlier than start time', 'warning')
      return
    }

    const call = store.calls.find(c => c.id === newJob.callId)
    if (!call) {
      store.toast('Selected vessel does not exist', 'warning')
      return
    }

    const assignment = {
      id: makeId('assign'),
      callId: newJob.callId,
      berthId: newJob.berthId,
      startMs: startTs,
      endMs: endTs,
      priority: newJob.priority,
      notes: newJob.notes,
    }

    store.assignments.push(assignment)

    if (newJob.priority) {
      const targetCall = store.calls.find(c => c.id === newJob.callId)
      if (targetCall) {
        targetCall.priority = newJob.priority
      }
    }

    store.toast(`Scheduling job created: ${call.name}`, 'success')

    newJob.callId = ''
    newJob.berthId = ''
    newJob.startMs = ''
    newJob.endMs = ''
    newJob.priority = 'medium'
    newJob.notes = ''

    await store.commitAssignments('Manually create scheduling job')
  }

  // Loading state for info button
  const showInfoLoading = ref(false)

  // New user guide state - persist to sessionStorage
  const GUIDE_KEY = 'port-scheduler-guide-dismissed'
  const showGuide = ref(false)
  const dismissedGuide = ref(false)

  onMounted(() => {
    const wasDismissed = sessionStorage.getItem(GUIDE_KEY) === 'true'
    dismissedGuide.value = wasDismissed
    showGuide.value = !wasDismissed && store.activity?.length === 0
  })

  function dismissGuide () {
    showGuide.value = false
    dismissedGuide.value = true
    sessionStorage.setItem(GUIDE_KEY, 'true')
  }

  // Info button handler with debounce
  let infoTimer = null
  function handleShowInfo () {
    if (infoTimer) return
    showInfoLoading.value = true
    store.toast('Tip: Scheduling log updating in real time', 'info')
    infoTimer = setTimeout(() => {
      showInfoLoading.value = false
      infoTimer = null
    }, 400)
  }

  function prioTooltip (priority) {
    const map = {
      urgent: 'Urgent - needs priority handling',
      high: 'High priority',
      medium: 'Medium priority',
      low: 'Low priority',
    }
    return map[priority?.toLowerCase()] || `Priority: ${priority}`
  }

  const conflictIds = computed(() => {
    const set = new Set()
    for (const c of store.conflicts) {
      for (const id of (c.assignmentIds || [])) set.add(id)
    }
    return set
  })

  const high = computed(() => store.conflicts.some(c => c.severity === 'high'))

  const callRows = computed(() => {
    const byCall = new Map((store.calls || []).map(c => [c.id, c]))
    return (store.assignments || [])
      .slice()
      .sort((a, b) => (a.startMs ?? 0) - (b.startMs ?? 0))
      .map(a => ({
        assignment: a,
        call: byCall.get(a.callId) || { id: a.callId, name: a.callId, service: 'Planning', priority: '', sizeTEU: 0 },
        conflict: conflictIds.value.has(a.id),
      }))
  })

  function hm (ts) {
    return formatHm(ts)
  }
</script>

<style scoped>
.ops {
  padding: 12px;
  display: grid;
  gap: 12px;
}

.guide-block {
  border: 1px solid rgba(246, 195, 67, 0.25);
  background: linear-gradient(180deg, rgba(246, 195, 67, 0.08), rgba(255, 255, 255, 0.95));
}

.guide-head {
  border-bottom: 1px solid rgba(246, 195, 67, 0.15);
}

.guide-body {
  padding: 12px;
  display: grid;
  gap: 10px;
}

.guide-step {
  display: grid;
  grid-template-columns: 28px 1fr;
  gap: 10px;
  align-items: start;
}

.step-num {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  background: linear-gradient(135deg, #f6c343, #e8a820);
  color: #0b0f13;
  font-weight: 900;
  font-size: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.step-content {
  padding-top: 2px;
}

.step-title {
  font-weight: 800;
  font-size: 13px;
  color: #333;
}

.step-desc {
  margin-top: 3px;
  font-size: 11px;
  color: #666;
  line-height: 1.4;
}

.head-right {
  display: flex;
  gap: 6px;
  align-items: center;
}

.block {
  border: 1px solid #e0e0e0;
  border-radius: 14px;
  overflow: hidden;
  background: #fff;
}

.block-head {
  padding: 10px 12px;
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 10px;
  border-bottom: 1px solid #e0e0e0;
  background: #f8f9fa;
}

.kicker {
  font-size: 12px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: #666;
}

.title {
  margin-top: 4px;
  font-size: 14px;
  font-weight: 900;
  letter-spacing: 0.01em;
  color: #333;
}

.queue {
  max-height: 360px;
  overflow: auto;
}

.row {
  width: 100%;
  text-align: left;
  border: 0;
  padding: 12px 16px;
  background: transparent;
  border-bottom: 1px solid #f0f0f0;
  cursor: pointer;
  color: #333;
  min-height: 64px;
}

.row:hover {
  background: #f8f9fa;
}

.row.active {
  background: rgba(31, 119, 210, 0.08);
  box-shadow: inset 0 0 0 1px rgba(31, 119, 210, 0.18);
}

.row-top {
  display: flex;
  justify-content: space-between;
  gap: 10px;
}

.name {
  font-weight: 900;
  letter-spacing: 0.01em;
  font-size: 15px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.prio {
  font-weight: 900;
  letter-spacing: 0.08em;
  font-size: 13px;
  color: #f39c12;
}

.berth-label {
  cursor: help;
  border-bottom: 1px dashed rgba(0, 0, 0, 0.3);
  font-size: 13px;
}

.teu-label {
  cursor: help;
  border-bottom: 1px dashed rgba(0, 0, 0, 0.3);
  font-size: 13px;
}

.row-mid {
  margin-top: 6px;
  font-size: 13px;
  color: #666;
}

.row-foot {
  margin-top: 8px;
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.chip {
  font-size: 12px;
  padding: 4px 10px;
  border-radius: 999px;
  border: 1px solid #e0e0e0;
  background: #f8f9fa;
  color: #666;
}

.chip.danger {
  border-color: rgba(239, 83, 80, 0.35);
  background: rgba(239, 83, 80, 0.12);
  color: #e74c3c;
}

.activity {
  max-height: 260px;
  overflow: auto;
  padding: 6px 10px 10px;
}

.log {
  display: grid;
  grid-template-columns: 54px 64px 1fr;
  gap: 8px;
  padding: 6px 2px;
  border-bottom: 1px dashed #f0f0f0;
}

.time {
  color: #999;
}

.lvl {
  text-transform: uppercase;
  letter-spacing: 0.08em;
  font-weight: 900;
  color: #666;
}

.lvl.warn {
  color: #f39c12;
}

.lvl.error {
  color: #e74c3c;
}

.text {
  color: #666;
}

.mono {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace;
}

.muted {
  color: #999;
}

.create-job-form {
  margin-top: 12px;
  padding: 12px;
  border: 1px dashed #e0e0e0;
  border-radius: 12px;
  background: #fafafa;
}

.form-title {
  font-size: 14px;
  font-weight: 800;
  color: #333;
  margin-bottom: 12px;
}

.form-grid {
  display: grid;
  gap: 10px;
  grid-template-columns: 1fr 1fr;
}

.form-field {
  display: grid;
  gap: 4px;
}

.form-field span {
  font-size: 12px;
  color: #666;
}

.form-field select,
.form-field input {
  border: 1px solid #e0e0e0;
  border-radius: 8px;
  padding: 8px 10px;
  background: #fff;
  color: #333;
  font: inherit;
  font-size: 13px;
}

.form-field select:focus,
.form-field input:focus {
  outline: none;
  border-color: rgba(31, 119, 210, 0.5);
  box-shadow: 0 0 0 2px rgba(31, 119, 210, 0.15);
}

.create-btn {
  margin-top: 12px;
  width: 100%;
  border: 0;
  border-radius: 10px;
  padding: 12px;
  background: linear-gradient(135deg, rgba(31, 119, 210, 0.85), rgba(11, 79, 138, 0.9));
  color: #fff;
  font: inherit;
  font-weight: 700;
  font-size: 14px;
  cursor: pointer;
  transition: all 0.2s ease;
}

.create-btn:hover:not(.disabled) {
  background: linear-gradient(135deg, rgba(31, 119, 210, 1), rgba(11, 79, 138, 1));
  transform: translateY(-1px);
}

.create-btn.disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

@media (max-width: 600px) {
  .form-grid {
    grid-template-columns: 1fr;
  }
}
</style>
