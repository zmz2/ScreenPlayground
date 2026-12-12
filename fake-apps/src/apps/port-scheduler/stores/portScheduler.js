import { defineStore } from 'pinia'
import { fetchPortSchedulerSession, resetPortSchedulerMockSession, savePortSchedulerSession } from '@/apps/port-scheduler/services/mockApi'
import {
  balanceEquipment,
  clone,
  computeAssignmentConflicts,
  computeEquipmentLoad,
  computeHeatMatrix,
  formatHm,
  makeId,
  suggestReschedule,
} from '@/apps/port-scheduler/services/scheduler'
import { eventBus } from '@/shared/controller'

function emptyState () {
  return {
    loading: false,
    error: '',
    sessionId: '',
    sessionMeta: {
      portName: '',
      shift: '',
      operator: '',
      dayLabel: '',
      lastSyncText: '',
    },
    currentWaterwayId: 'waterway-1', // Current waterway ID
    waterways: [ // Available waterway list
      { id: 'waterway-1', name: 'North Channel', code: 'N' },
      { id: 'waterway-2', name: 'South Channel', code: 'S' },
      { id: 'waterway-3', name: 'Main Channel', code: 'M' },
    ],
    horizon: {
      startMs: Date.now(),
      endMs: Date.now() + 24 * 60 * 60 * 1000,
      slotMinutes: 30,
    },
    berths: [],
    calls: [],
    assignments: [],
    equipment: [],
    activity: [],
    selected: {
      berthId: '',
      assignmentId: '',
      equipmentId: '',
      focusTimeMs: null,
    },
    ui: {
      toastId: 0,
      toastOpen: false,
      toastText: '',
      toastColor: 'info',
    },
    proposal: null,
    lastSaveAt: null,
    _lastSaveStatus: 'saved',
    lastAssignmentMoveAt: null,
    autoBalancedAt: null,
    sessionResetAt: null,
    viewedConflicts: false,
    viewedEquipment: false,
    // Custom finalCheck fields (flat aliases / counters required by task config)
    assignmentMoveCount: 0,
    movingAssignmentId: '',
  }
}

function pushActivity (state, entry) {
  const line = {
    id: makeId('log'),
    atMs: Date.now(),
    level: entry?.level || 'info',
    text: entry?.text || '',
  }
  state.activity = [line, ...(state.activity || [])].slice(0, 24)
}

function snapshotStoreState (store) {
  if (typeof structuredClone === 'function') {
    try {
      return structuredClone(store.$state)
    } catch {
      // fall through
    }
  }
  return JSON.parse(JSON.stringify(store.$state || {}))
}

export const usePortSchedulerStore = defineStore('port-scheduler', {
  state: () => emptyState(),
  getters: {
    callsById: state => new Map((state.calls || []).map(c => [c.id, c])),
    assignmentsByBerth: state => {
      const map = new Map()
      for (const b of (state.berths || [])) {
        map.set(b.id, [])
      } for (const a of (state.assignments || [])) {
        if (!map.has(a.berthId)) {
          map.set(a.berthId, [])
        }
        map.get(a.berthId).push(a)
      }
      for (const [key, list] of map.entries()) {
        map.set(key, list.slice().sort((x, y) => (x.startMs ?? 0) - (y.startMs ?? 0)))
      }
      return map
    },
    // Flat aliases for finalCheck field paths (config uses store.selectedBerthId)
    selectedBerthId: state => state.selected?.berthId || '',
    selectedAssignmentId: state => state.selected?.assignmentId || '',
    conflicts: state => computeAssignmentConflicts(state.assignments || [], state.horizon || null),
    heatMatrix: state => computeHeatMatrix(
      computeAssignmentConflicts(state.assignments || [], state.horizon || null),
      state.berths || [],
      state.horizon || null,
      { slotMinutes: 60, slots: 12 },
    ),
    equipmentLoads: state => computeEquipmentLoad(
      state.equipment || [],
      state.assignments || [],
      { horizonStartMs: state.horizon?.startMs ?? null, horizonEndMs: state.horizon?.endMs ?? null },
    ),
    selectedAssignment: state => (state.assignments || []).find(a => a.id === state.selected.assignmentId) || null,
    selectedCall: state => {
      const a = (state.assignments || []).find(x => x.id === state.selected.assignmentId) || null
      if (!a) {
        return null
      }
      return (state.calls || []).find(c => c.id === a.callId) || null
    },
  },
  actions: {
    toast (text, color = 'info') {
      this.ui.toastId += 1
      this.ui.toastText = text
      this.ui.toastColor = color
      this.ui.toastOpen = true
    },
    async load () {
      this.loading = true
      this.error = ''
      try {
        // Try to load saved data for the current waterway first
        const savedWaterwayId = localStorage.getItem('port-scheduler-current-waterway')
        if (savedWaterwayId && this.waterways.some(w => w.id === savedWaterwayId)) {
          this.currentWaterwayId = savedWaterwayId
        }

        const savedData = localStorage.getItem(`port-scheduler-${this.currentWaterwayId}`)
        if (savedData) {
          const parsed = JSON.parse(savedData)
          this.berths = parsed.berths || []
          this.calls = parsed.calls || []
          this.assignments = parsed.assignments || []
          this.equipment = parsed.equipment || []
          this.lastSaveAt = Date.now()
          this._lastSaveStatus = 'saved'
        } else {
          // Otherwise load from mockApi
          const session = await fetchPortSchedulerSession()
          this.sessionId = session.sessionId || ''
          this.sessionMeta = session.sessionMeta || this.sessionMeta
          this.horizon = session.horizon || this.horizon
          this.berths = session.berths || []
          this.calls = session.calls || []
          this.assignments = session.assignments || []
          this.equipment = session.equipment || []
          this.activity = session.activity || []
          this.lastSaveAt = Date.now()
          this._lastSaveStatus = 'saved'
        }

        // Restore last selected assignment from localStorage only if user previously selected
        const savedAssignmentId = localStorage.getItem('port-scheduler-last-assignment')
        const savedBerthId = localStorage.getItem('port-scheduler-last-berth')
        if (savedAssignmentId && this.assignments.some(a => a.id === savedAssignmentId)) {
          this.selected.assignmentId = savedAssignmentId
        }
        if (savedBerthId && this.berths.some(b => b.id === savedBerthId)) {
          this.selected.berthId = savedBerthId
        }
        eventBus.emit('apps:port-scheduler:view_home', {
          berthCount: this.berths.length,
          assignmentCount: this.assignments.length,
        })
      } catch (error) {
        this.error = error?.message || 'Loading failed'
      } finally {
        this.loading = false
      }
    },
    loadSession () {
      return this.load()
    },
    async resetMock () {
      this.loading = true
      try {
        const session = await resetPortSchedulerMockSession()
        this.sessionId = session.sessionId || ''
        this.sessionMeta = session.sessionMeta || this.sessionMeta
        this.horizon = session.horizon || this.horizon
        this.berths = session.berths || []
        this.calls = session.calls || []
        this.assignments = session.assignments || []
        this.equipment = session.equipment || []
        this.activity = session.activity || []
        this.selected.assignmentId = ''
        this.selected.berthId = ''
        this.selected.equipmentId = ''
        this.proposal = null
        this.sessionResetAt = Date.now()
        this.toast('Session data has been reset', 'info')
        eventBus.emit('apps:port-scheduler:view_home', {
          berthCount: this.berths.length,
          assignmentCount: this.assignments.length,
        })
      } finally {
        this.loading = false
      }
    },
    selectAssignment (assignmentId) {
      const found = (this.assignments || []).find(a => a.id === assignmentId) || null
      if (!found) {
        return
      }
      this.selected.assignmentId = assignmentId
      this.selected.berthId = found.berthId
      this.selected.focusTimeMs = found.startMs
      // Persist selected context
      localStorage.setItem('port-scheduler-last-assignment', assignmentId)
      localStorage.setItem('port-scheduler-last-berth', found.berthId)
      eventBus.emit('apps:port-scheduler:select_assignment', {
        assignmentId,
        berthId: found.berthId,
      })
    },
    selectBerth (berthId) {
      this.selected.berthId = berthId
      localStorage.setItem('port-scheduler-last-berth', berthId)
      eventBus.emit('apps:port-scheduler:select_berth', { berthId })
    },
    /**
     * Switch waterway
     * @param {string} waterwayId - Waterway ID
     */
    async switchWaterway (waterwayId) {
      if (this.currentWaterwayId === waterwayId) {
        return
      }

      const waterway = this.waterways.find(w => w.id === waterwayId)
      if (!waterway) {
        this.toast('Waterway does not exist', 'warning')
        return
      }

      // Save current waterway data
      const currentData = {
        berths: clone(this.berths),
        calls: clone(this.calls),
        assignments: clone(this.assignments),
        equipment: clone(this.equipment),
      }
      localStorage.setItem(`port-scheduler-${this.currentWaterwayId}`, JSON.stringify(currentData))

      // Switch to new waterway
      this.currentWaterwayId = waterwayId

      // Try to load new waterway data
      const savedData = localStorage.getItem(`port-scheduler-${waterwayId}`)
      if (savedData) {
        const parsed = JSON.parse(savedData)
        this.berths = parsed.berths || []
        this.calls = parsed.calls || []
        this.assignments = parsed.assignments || []
        this.equipment = parsed.equipment || []
        this.toast(`Switched to ${waterway.name}`, 'success')
      } else {
        // If no saved data, generate new
        await this.loadSession()
        this.toast(`Switched to ${waterway.name} (new data)`, 'info')
      }

      // Reset selected state to avoid pointing to non-existent entities
      this.selected.assignmentId = ''
      this.selected.berthId = ''
      this.selected.equipmentId = ''
      this.selected.focusTimeMs = null

      // Clear rescheduling proposal
      this.proposal = null

      // Persist current waterway ID and selection state
      localStorage.setItem('port-scheduler-current-waterway', waterwayId)
      if (this.selected.assignmentId) {
        localStorage.setItem('port-scheduler-last-assignment', this.selected.assignmentId)
      }
      if (this.selected.berthId) {
        localStorage.setItem('port-scheduler-last-berth', this.selected.berthId)
      }

      // Trigger view update event
      eventBus.emit('apps:port-scheduler:switch_waterway', {
        waterwayId,
        waterwayName: waterway.name,
        berthCount: this.berths.length,
        assignmentCount: this.assignments.length,
      })

      eventBus.emit('apps:port-scheduler:view_home', {
        berthCount: this.berths.length,
        assignmentCount: this.assignments.length,
      })
    },
    moveAssignmentPreview ({ assignmentId, startMs }) {
      const idx = (this.assignments || []).findIndex(a => a.id === assignmentId)
      if (idx === -1) {
        return
      }
      const current = this.assignments[idx]
      const dur = Math.max(0, (current.endMs ?? current.startMs) - (current.startMs ?? 0))
      const next = { ...current, startMs, endMs: startMs + dur }
      this.assignments.splice(idx, 1, next)
      eventBus.emit('apps:port-scheduler:move_assignment_preview', {
        assignmentId,
        startMs,
      })
      eventBus.emit('apps:port-scheduler:view_conflicts', { target: 'conflicts' })
      eventBus.emit('apps:port-scheduler:view_equipment', { target: 'equipment' })
    },
    async commitAssignments (reasonText = '') {
      await savePortSchedulerSession({
        sessionId: this.sessionId,
        sessionMeta: {
          ...this.sessionMeta,
          lastSyncText: `${formatHm(Date.now())} synced`,
        },
        assignments: clone(this.assignments || []),
        equipment: clone(this.equipment || []),
        activity: clone(this.activity || []),
      })
      if (reasonText) {
        pushActivity(this, { level: 'info', text: reasonText })
      }
      eventBus.emit('apps:port-scheduler:commit_assignments', {
        assignmentCount: (this.assignments || []).length,
      })
    },
    async moveAssignmentCommit ({ assignmentId, startMs }) {
      const idx = (this.assignments || []).findIndex(a => a.id === assignmentId)
      if (idx === -1) {
        return
      }
      const current = this.assignments[idx]
      const dur = Math.max(0, (current.endMs ?? current.startMs) - (current.startMs ?? 0))
      const next = { ...current, startMs, endMs: startMs + dur }
      this.assignments.splice(idx, 1, next)
      this.lastAssignmentMoveAt = Date.now()
      this.assignmentMoveCount = (this.assignmentMoveCount || 0) + 1
      this.movingAssignmentId = ''

      const hasHigh = this.conflicts.some(c => c.severity === 'high' && (c.assignmentIds || []).includes(assignmentId))
      const color = hasHigh ? 'warning' : 'info'
      this.toast(hasHigh ? 'Moved but conflicts generated, please check heatmap' : 'Berth time window updated', color)
      pushActivity(this, { level: hasHigh ? 'warn' : 'info', text: `Adjust time window ${assignmentId.slice(-4)} → ${formatHm(startMs)}` })
      await this.commitAssignments()
      eventBus.emit('apps:port-scheduler:move_assignment_commit', {
        assignmentId,
        startMs,
        hasHighConflict: hasHigh,
      })
    },
    // Mark an assignment as being moved (emits move_assignment without _commit suffix)
    startMoveAssignment (assignmentId) {
      this.movingAssignmentId = assignmentId
      eventBus.emit('apps:port-scheduler:move_assignment', { assignmentId, action: 'start_move' })
    },
    // View conflict analysis page (emits view_conflicts)
    viewConflicts () {
      this.viewedConflicts = true
      eventBus.emit('apps:port-scheduler:view_conflicts', { target: 'conflict_analysis' })
    },
    // View equipment load page (emits view_equipment)
    viewEquipment () {
      this.viewedEquipment = true
      eventBus.emit('apps:port-scheduler:view_equipment', { target: 'equipment_load' })
    },
    selectEquipment (equipmentId) {
      const target = this.equipmentLoads.find(item => item.equipmentId === equipmentId)
      if (!target) return false
      this.selected.equipmentId = target.equipmentId
      eventBus.emit('apps:port-scheduler:select_equipment', {
        equipmentId: target.equipmentId,
        utilization: target.utilization,
        utilizationPercent: Math.round(target.utilization * 100),
        risk: target.risk,
      })
      return true
    },
    // Apply preemption proposal (emits apply_preemption)
    applyPreemption () {
      eventBus.emit('apps:port-scheduler:apply_preemption', { action: 'apply_preemption' })
    },
    async autoBalanceEquipment () {
      const result = balanceEquipment(this, { maxMoves: 10 })
      this.assignments = result.assignments
      this.equipment = result.equipment
      if (result.moves?.length) {
        this.toast(`Balanced ${result.moves.length} equipment assignments`, 'success')
        pushActivity(this, { level: 'info', text: `Equipment balance: adjusted ${result.moves.length} assignments` })
      } else {
        this.toast('Current load is balanced, no adjustment needed', 'info')
      }
      await this.commitAssignments('Equipment balance result saved')
      eventBus.emit('apps:port-scheduler:auto_balance_equipment', {
        moveCount: result.moves?.length || 0,
      })
    },
    generateProposal ({ delayMinutes = 0 } = {}) {
      const proposal = suggestReschedule(this, { delayMinutes, focusAssignmentId: this.selected.assignmentId })
      this.proposal = proposal
      this.lastAssignmentMoveAt = Date.now()
      this.toast('Rescheduling comparison plan generated', 'info')
      pushActivity(this, { level: 'info', text: `Generate rescheduling plan: delay +${delayMinutes}min` })
      eventBus.emit('apps:port-scheduler:generate_proposal', {
        delayMinutes,
        assignmentId: this.selected.assignmentId,
      })
    },
    async applyProposal () {
      if (!this.proposal?.assignments?.length) {
        return
      }
      this.assignments = clone(this.proposal.assignments)
      this.proposal = null
      this.lastAssignmentMoveAt = Date.now()
      this.assignmentMoveCount = (this.assignmentMoveCount || 0) + 1
      this.toast('Rescheduling plan applied', 'success')
      pushActivity(this, { level: 'info', text: 'Delay rescheduling plan applied' })
      await this.commitAssignments('Rescheduling plan saved')
      eventBus.emit('apps:port-scheduler:apply_proposal', {
        assignmentCount: (this.assignments || []).length,
      })
    },
    clearProposal () {
      this.proposal = null
    },
    validateDepth () {
      eventBus.emit('apps:port-scheduler:validate_depth', {})
    },
    generatePreemption () {
      eventBus.emit('apps:port-scheduler:generate_preemption', {})
    },
    resolveCraneConflict () {
      eventBus.emit('apps:port-scheduler:resolve_crane_conflict', {})
    },
  },
})

eventBus.on('controller:collect', payload => {
  const store = usePortSchedulerStore()
  if (payload?.app && payload.app !== 'port-scheduler') {
    return
  }
  eventBus.emit('task:collected', {
    ...payload,
    app: 'port-scheduler',
    state: snapshotStoreState(store),
  })
})
