import { defineStore } from 'pinia'
import {
  cloneIcValue,
  icMakeId,
  icNowStamp,
  incidentCommandSeed,
  incidentGradeOptions,
} from '@/apps/incident-command/data/incidentCommandMock'
import { eventBus } from '@/shared/controller'

function createStateFromSeed () {
  return {
    ready: false,
    loading: false,
    error: '',
    orgName: incidentCommandSeed.orgName,
    centerLine: incidentCommandSeed.centerLine,
    refreshedAt: incidentCommandSeed.refreshedAt,
    operator: incidentCommandSeed.operator,
    workspace: incidentCommandSeed.workspace,
    events: cloneIcValue(incidentCommandSeed.events),
    collaboration: cloneIcValue(incidentCommandSeed.collaboration),
    dispatchPlans: cloneIcValue(incidentCommandSeed.dispatchPlans),
    shifts: cloneIcValue(incidentCommandSeed.shifts),
    runbooks: cloneIcValue(incidentCommandSeed.runbooks || []),
    selectedEventId: incidentCommandSeed.events[0]?.id || '',
    gradeDraft: {
      grade: incidentCommandSeed.events[0]?.currentGrade || 'IV',
      reason: '',
    },
    eventDraft: {
      title: '',
      location: '',
      currentGrade: 'IV',
      reporter: '',
      summary: '',
      riskTags: '',
    },
    taskDraft: {
      title: '',
      owner: '',
      channel: 'Government IM',
      priority: 'P1',
      dueAt: '',
      notes: '',
    },
    actionFeed: [],
    operationTimeline: [],
    showTimelineDrawer: false,
    dispatchNodeDraft: {
      label: '',
      critical: false,
      expectedAt: '',
      note: '',
      dependencies: [],
    },
  }
}

function pushFeed (store, title, detail) {
  store.actionFeed.unshift({
    id: icMakeId('feed'),
    title,
    detail,
    time: icNowStamp(),
  })
  store.actionFeed = store.actionFeed.slice(0, 10)
  store.operationTimeline.unshift({
    id: icMakeId('ot'),
    type: 'feed',
    title,
    detail,
    time: icNowStamp(),
  })
  store.operationTimeline = store.operationTimeline.slice(0, 50)
}

function parseTimeToMinutes (timeStr) {
  if (!timeStr) {
    return null
  }
  const match = String(timeStr).match(/(\d{1,2}):(\d{2})/)
  if (!match) {
    return null
  }
  return Number.parseInt(match[1]) * 60 + Number.parseInt(match[2])
}

function getCurrentMinutes () {
  const now = new Date()
  return now.getHours() * 60 + now.getMinutes()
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

function nextStatusInFlow (flow, status) {
  const idx = flow.indexOf(status)
  if (idx === -1) {
    return status
  }
  return flow[Math.min(flow.length - 1, idx + 1)]
}

export const useIncidentCommandStore = defineStore('incident-command', {
  state: () => createStateFromSeed(),
  getters: {
    gradeOptions () {
      return incidentGradeOptions
    },
    selectedEvent (state) {
      return state.events.find(evt => evt.id === state.selectedEventId) || state.events[0] || null
    },
    selectedDispatchPlan (state) {
      const eventId = state.selectedEventId
      return state.dispatchPlans.find(plan => plan.eventId === eventId) || state.dispatchPlans[0] || null
    },
    selectedDispatchNodes () {
      return this.selectedDispatchPlan?.nodes || []
    },
    tasksForSelectedEvent (state) {
      const eventId = state.selectedEventId
      return state.collaboration.tasks.filter(task => task.eventId === eventId)
    },
    taskCounts (state) {
      return state.collaboration.tasks.reduce((acc, t) => {
        acc[t.status] = (acc[t.status] || 0) + 1
        return acc
      }, {})
    },
    activeEventCount (state) {
      return state.events.length
    },
    currentShift (state) {
      const id = state.shifts.currentShiftId
      return state.shifts.schedule.find(item => item.id === id) || state.shifts.schedule[0] || null
    },
    handoverForCurrentShift (state) {
      return state.shifts.handoverLogs.filter(item => item.shiftId === state.shifts.currentShiftId)
    },
    hasCriticalDispatchPending () {
      return this.selectedDispatchNodes.some(node => node.critical && !String(node.actualAt || '').trim())
    },
    overdueTasks (state) {
      return state.collaboration.tasks.filter(t => {
        if (t.status === 'Completed') {
          return false
        }
        if (!t.dueAt) {
          return false
        }
        return this.isTaskOverdue(t)
      })
    },
    nearOverdueTasks (state) {
      return state.collaboration.tasks.filter(t => {
        if (t.status === 'Completed') {
          return false
        }
        if (!t.dueAt) {
          return false
        }
        return this.isTaskNearOverdue(t) && !this.isTaskOverdue(t)
      })
    },
    uncompletedP0P1Tasks () {
      return this.collaboration.tasks.filter(t =>
        t.status !== 'Completed' && (t.priority === 'P0' || t.priority === 'P1'),
      )
    },
    stats (state) {
      const roster = state.shifts.roster || []
      const totalStaff = roster.length
      const deployedStaff = state.collaboration.tasks.filter(t => t.status !== 'completed').map(t => t.owner).filter(Boolean).length
      const totalVehicles = 12
      const activePlan = state.dispatchPlans.find(p => p.eventId === state.selectedEventId)
      const deployedVehicles = activePlan ? activePlan.nodes.filter(n => n.transport === 'vehicle' && !n.actualAt).length : 0
      const availableVehicles = Math.max(0, totalVehicles - deployedVehicles)
      const totalEquipment = 30
      const deployedEquipment = state.collaboration.tasks.filter(t => t.equipment && t.status !== 'completed').length
      const availableEquipment = Math.max(0, totalEquipment - deployedEquipment)
      return {
        availableStaff: Math.max(0, totalStaff - deployedStaff),
        totalStaff,
        availableVehicles,
        totalVehicles,
        availableEquipment,
        totalEquipment,
      }
    },
    uncompletedCriticalNodes () {
      return this.selectedDispatchNodes.filter(n => n.critical && !String(n.actualAt || '').trim())
    },
    getNodeById: state => (nodeId, eventId) => {
      const plan = state.dispatchPlans.find(p => p.eventId === eventId)
      if (!plan) {
        return null
      }
      return plan.nodes.find(n => n.id === nodeId) || null
    },
    isTaskOverdue: () => task => {
      const dueMin = parseTimeToMinutes(task.dueAt)
      if (dueMin === null) {
        return false
      }
      return getCurrentMinutes() > dueMin
    },
    isTaskNearOverdue: () => task => {
      const dueMin = parseTimeToMinutes(task.dueAt)
      if (dueMin === null) {
        return false
      }
      const totalExpected = task.expectedMinutes || 60
      const bufferMin = Math.round(totalExpected * 0.15)
      const remainMin = dueMin - getCurrentMinutes()
      return remainMin > 0 && remainMin <= bufferMin
    },
    getTaskOverdueStatus: () => task => {
      if (task.status === 'Completed') {
        return 'normal'
      }
      const dueMin = parseTimeToMinutes(task.dueAt)
      if (dueMin === null) {
        return 'normal'
      }
      const currentMin = getCurrentMinutes()
      if (currentMin > dueMin) {
        return 'overdue'
      }
      const totalExpected = task.expectedMinutes || 60
      const bufferMin = Math.round(totalExpected * 0.15)
      const remainMin = dueMin - currentMin
      if (remainMin <= bufferMin) {
        return 'near-overdue'
      }
      return 'normal'
    },
    areNodeDependenciesMet: state => (node, plan) => {
      if (!node.dependencies || node.dependencies.length === 0) {
        return true
      }
      return node.dependencies.every(depId => {
        const depNode = plan.nodes.find(n => n.id === depId)
        return depNode && String(depNode.actualAt || '').trim()
      })
    },
    getTaskDeviation: () => node => {
      if (!node.expectedAt || !node.actualAt) {
        return null
      }
      const exp = parseTimeToMinutes(node.expectedAt)
      const act = parseTimeToMinutes(node.actualAt)
      if (exp === null || act === null) {
        return null
      }
      const deviation = act - exp
      const deviationPct = exp > 0 ? (deviation / exp) * 100 : 0
      return { deviation, deviationPct }
    },
  },
  actions: {
    bootstrap ({ force = false } = {}) {
      if (this.ready && !force) {
        return
      }
      const next = createStateFromSeed()
      this.$patch(next)
      this.ready = true
      pushFeed(this, 'Loading Demo Data', 'Event classification, collaborative tasks, dispatch nodes and shift handover initialized.')
      eventBus.emit('apps:incident-command:view_home', {
        selectedEventId: this.selectedEventId,
        activeEventCount: this.activeEventCount,
      })
    },
    resetDemo () {
      this.ready = false
      this.bootstrap({ force: true })
    },
    refreshStamp () {
      this.refreshedAt = new Date().toLocaleString('zh-CN', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      }).replace(/\//g, '-')
      pushFeed(this, 'Refreshing Timestamp', `Updated to ${this.refreshedAt}.`)
      eventBus.emit('apps:incident-command:refresh_stamp', {
        refreshedAt: this.refreshedAt,
      })
    },
    selectEvent (id) {
      if (!id) {
        return
      }
      this.selectedEventId = id
      const evt = this.selectedEvent
      this.gradeDraft.grade = evt?.currentGrade || 'IV'
      this.gradeDraft.reason = ''
      eventBus.emit('apps:incident-command:view_event', {
        eventId: id,
        currentGrade: evt?.currentGrade || '',
      })
    },
    setGradeDraft (patch = {}) {
      this.gradeDraft = { ...this.gradeDraft, ...patch }
    },
    applyGradeAdjustment () {
      const evt = this.selectedEvent
      if (!evt) {
        return
      }
      const grade = String(this.gradeDraft.grade || '').trim()
      const reason = String(this.gradeDraft.reason || '').trim()
      if (!grade) {
        return
      }
      if (!reason) {
        this.error = 'Please fill in the grade adjustment reason (for handover and review).'
        return
      }

      this.error = ''
      evt.currentGrade = grade
      evt.gradeHistory = evt.gradeHistory || []
      evt.gradeHistory.unshift({
        time: icNowStamp(),
        grade,
        operator: String(this.operator || 'Operator'),
        reason,
      })
      this.gradeDraft.reason = ''
      pushFeed(this, 'Event Grade Adjusted', `${evt.title} adjusted to Level ${grade}, adjustment reason recorded.`)
      eventBus.emit('apps:incident-command:adjust_grade', {
        eventId: evt.id,
        grade,
      })
    },
    advanceTask (taskId) {
      const flow = this.collaboration.statusFlow || []
      const task = this.collaboration.tasks.find(t => t.id === taskId)
      if (!task) {
        return
      }
      if (task.status === 'Suspended') {
        return
      }
      const next = nextStatusInFlow(flow, task.status)
      task.status = next
      task.updatedAt = icNowStamp()
      pushFeed(this, 'Task Status Advanced', `${task.title} -> ${task.status}.`)
      eventBus.emit('apps:incident-command:advance_task', {
        taskId,
        status: task.status,
      })
    },
    toggleTaskHold (taskId) {
      const task = this.collaboration.tasks.find(t => t.id === taskId)
      if (!task) {
        return
      }
      if (task.status === 'Suspended') {
        task.status = 'Pending'
      } else if (task.status !== 'Completed') {
        task.status = 'Suspended'
      }
      task.updatedAt = icNowStamp()
      pushFeed(this, 'Task Suspend Status Changed', `${task.title} current status: ${task.status}.`)
      eventBus.emit('apps:incident-command:toggle_task_hold', {
        taskId,
        status: task.status,
      })
    },
    createEvent () {
      const title = String(this.eventDraft.title || '').trim()
      const location = String(this.eventDraft.location || '').trim()
      const reporter = String(this.eventDraft.reporter || '').trim()
      const summary = String(this.eventDraft.summary || '').trim()
      const grade = String(this.eventDraft.currentGrade || 'IV').trim()

      if (!title || !location || !reporter) {
        this.error = 'Please fill in event title, location, and reporter.'
        return
      }
      this.error = ''

      const newEvent = {
        id: icMakeId('evt'),
        title,
        location,
        currentGrade: grade,
        reporter,
        summary: summary || 'No description',
        startedAt: icNowStamp(),
        riskTags: (this.eventDraft.riskTags || '')
          .split(/[,，]/)
          .map(t => t.trim())
          .filter(Boolean),
        gradeHistory: [],
      }

      this.events.unshift(newEvent)
      this.selectedEventId = newEvent.id

      this.eventDraft = {
        title: '',
        location: '',
        currentGrade: 'IV',
        reporter: '',
        summary: '',
        riskTags: '',
      }

      pushFeed(this, 'New Event Created', `Event created: ${title}, Level ${grade}.`)
      eventBus.emit('apps:incident-command:create_event', {
        eventId: newEvent.id,
        title,
        grade,
      })
    },
    setEventDraft (patch = {}) {
      this.eventDraft = { ...this.eventDraft, ...patch }
    },
    createTaskForSelectedEvent () {
      const evt = this.selectedEvent
      if (!evt) {
        return
      }
      const title = String(this.taskDraft.title || '').trim()
      const owner = String(this.taskDraft.owner || '').trim()
      if (!title || !owner) {
        this.error = 'Please fill in task title and responsible person.'
        return
      }
      this.error = ''
      this.collaboration.tasks.unshift({
        id: icMakeId('tsk'),
        eventId: evt.id,
        title,
        owner,
        channel: String(this.taskDraft.channel || 'Government IM'),
        status: 'Pending',
        priority: String(this.taskDraft.priority || 'P1'),
        dueAt: String(this.taskDraft.dueAt || ''),
        updatedAt: icNowStamp(),
        notes: String(this.taskDraft.notes || ''),
      })
      this.taskDraft = {
        title: '',
        owner: '',
        channel: 'Government IM',
        priority: 'P1',
        dueAt: '',
        notes: '',
      }
      pushFeed(this, 'New Collaborative Task Created', `New task created for ${evt.title}: ${title}.`)
      eventBus.emit('apps:incident-command:create_task', {
        eventId: evt.id,
        title,
        owner,
      })
    },
    markDispatchNodeDone (nodeId) {
      const plan = this.selectedDispatchPlan
      if (!plan) {
        return
      }
      const node = plan.nodes.find(n => n.id === nodeId)
      if (!node) {
        return
      }
      if (String(node.actualAt || '').trim()) {
        return
      }
      node.actualAt = new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', hour12: false })
      pushFeed(this, 'Dispatch Node Completed', `${node.label} recorded actual time ${node.actualAt}.`)
      eventBus.emit('apps:incident-command:mark_dispatch_node', {
        nodeId,
        planId: plan.id,
      })
    },
    updateDispatchNodeNote (nodeId, note) {
      const plan = this.selectedDispatchPlan
      if (!plan) {
        return
      }
      const node = plan.nodes.find(n => n.id === nodeId)
      if (!node) {
        return
      }
      node.note = String(note || '')
      pushFeed(this, 'Dispatch Node Note Updated', node.label)
      eventBus.emit('apps:incident-command:update_dispatch_node_note', {
        nodeId,
        planId: plan.id,
      })
    },
    addHandoverLog (payload = {}) {
      const shiftId = this.shifts.currentShiftId
      const title = String(payload.title || '').trim()
      const detail = String(payload.detail || '').trim()
      const from = String(payload.from || '').trim()
      const to = String(payload.to || '').trim()
      const checklist = Array.isArray(payload.checklist) ? payload.checklist : []
      if (!title || !detail) {
        this.error = 'Please fill in handover title and content.'
        return
      }
      this.error = ''
      this.shifts.handoverLogs.unshift({
        id: icMakeId('handover'),
        shiftId,
        time: icNowStamp(),
        from: from || (this.currentShift?.lead || 'Previous shift'),
        to: to || String(this.operator || 'Current shift'),
        title,
        detail,
        checklist: checklist.length > 0
          ? checklist.map(item => ({
              id: icMakeId('ck'),
              label: String(item.label || ''),
              ok: Boolean(item.ok),
            }))
          : [],
      })
      pushFeed(this, 'New Handover Log Added', title)
      eventBus.emit('apps:incident-command:add_handover', {
        shiftId,
        title,
      })
    },
    toggleChecklistItem (logId, itemId) {
      const log = this.shifts.handoverLogs.find(item => item.id === logId)
      if (!log) {
        return
      }
      const entry = (log.checklist || []).find(item => item.id === itemId)
      if (!entry) {
        return
      }
      entry.ok = !entry.ok
      pushFeed(this, 'Handover Checklist Updated', `${log.title} · ${entry.label}`)
      eventBus.emit('apps:incident-command:toggle_handover_item', {
        logId,
        itemId,
        ok: entry.ok,
      })
    },
    addRelatedEvent (eventId, relatedEventId) {
      const evt = this.events.find(e => e.id === eventId)
      if (!evt) {
        return
      }
      if (!evt.relatedEvents) {
        evt.relatedEvents = []
      }
      if (evt.relatedEvents.includes(relatedEventId)) {
        return
      }
      evt.relatedEvents.push(relatedEventId)
      const relEvt = this.events.find(e => e.id === relatedEventId)
      pushFeed(this, 'Related Event Added', `${evt.title} linked to ${relEvt?.title || relatedEventId}`)
      eventBus.emit('apps:incident-command:add_related_event', { eventId, relatedEventId })
    },
    removeRelatedEvent (eventId, relatedEventId) {
      const evt = this.events.find(e => e.id === eventId)
      if (!evt || !evt.relatedEvents) {
        return
      }
      evt.relatedEvents = evt.relatedEvents.filter(id => id !== relatedEventId)
      pushFeed(this, 'Related Event Removed', `${evt.title} link removed`)
      eventBus.emit('apps:incident-command:remove_related_event', { eventId, relatedEventId })
    },
    suggestRelatedEvents (eventId) {
      const evt = this.events.find(e => e.id === eventId)
      if (!evt) {
        return []
      }
      return this.events
        .filter(e => e.id !== eventId)
        .map(e => {
          let score = 0
          const commonTags = (evt.riskTags || []).filter(t => (e.riskTags || []).includes(t))
          score += commonTags.length * 10
          if (evt.lat && e.lat) {
            const dist = Math.sqrt(Math.pow(evt.lat - e.lat, 2) + Math.pow(evt.lng - e.lng, 2))
            if (dist < 0.05) {
              score += 20
            } else if (dist < 0.1) {
              score += 10
            }
          }
          return { event: e, score }
        })
        .filter(item => item.score > 0)
        .sort((a, b) => b.score - a.score)
        .slice(0, 3)
        .map(item => item.event)
    },
    markDispatchNodeDelayed (nodeId) {
      const plan = this.selectedDispatchPlan
      if (!plan) {
        return
      }
      const node = plan.nodes.find(n => n.id === nodeId)
      if (!node) {
        return
      }
      const dev = this.getTaskDeviation(node)
      if (!dev || dev.deviationPct < 20) {
        return
      }
      const evt = this.selectedEvent
      const delayTask = {
        id: icMakeId('tsk'),
        eventId: evt?.id || '',
        title: `[Node Delay Alert] ${node.label}`,
        owner: evt ? `${evt.title} Commander` : 'Shift Commander',
        channel: 'Dispatch Hotline',
        status: 'Pending',
        priority: 'P0',
        dueAt: '',
        expectedMinutes: 30,
        updatedAt: icNowStamp(),
        notes: `Node ${node.label} actual time is ${dev.deviationPct.toFixed(1)}% delayed from expected. Please fill in delay reason and corrective measures.`,
      }
      this.collaboration.tasks.unshift(delayTask)
      pushFeed(this, 'Node Delay Alert', `${node.label} delayed over 20%, high priority task generated.`)
      eventBus.emit('apps:incident-command:node_delayed', { nodeId, taskId: delayTask.id })
    },
    addDispatchNode () {
      const evt = this.selectedEvent
      if (!evt) {
        return
      }
      const label = String(this.dispatchNodeDraft.label || '').trim()
      const expectedAt = String(this.dispatchNodeDraft.expectedAt || '').trim()
      if (!label || !expectedAt) {
        this.error = 'Please fill in node name and expected time.'
        return
      }
      this.error = ''
      let plan = this.dispatchPlans.find(p => p.eventId === evt.id)
      if (!plan) {
        plan = { eventId: evt.id, nodes: [] }
        this.dispatchPlans.push(plan)
      }
      const newNode = {
        id: icMakeId('dsp'),
        label,
        critical: Boolean(this.dispatchNodeDraft.critical),
        expectedAt,
        actualAt: '',
        note: String(this.dispatchNodeDraft.note || ''),
        dependencies: [...(this.dispatchNodeDraft.dependencies || [])],
      }
      plan.nodes.push(newNode)
      this.dispatchNodeDraft = {
        label: '',
        critical: false,
        expectedAt: '',
        note: '',
        dependencies: [],
      }
      pushFeed(this, 'New Dispatch Node Added', `${label} added to ${evt.title} dispatch plan.`)
      eventBus.emit('apps:incident-command:add_dispatch_node', { nodeId: newNode.id, eventId: evt.id })
    },
    loadRunbookIntoDispatch (runbookId) {
      const runbook = this.runbooks.find(r => r.id === runbookId)
      if (!runbook) {
        return
      }
      const evt = this.selectedEvent
      if (!evt) {
        this.error = 'Please select an event first.'
        return
      }
      let plan = this.dispatchPlans.find(p => p.eventId === evt.id)
      if (!plan) {
        plan = { eventId: evt.id, nodes: [] }
        this.dispatchPlans.push(plan)
      }
      for (const [idx, step] of runbook.steps.entries()) {
        const existingLabels = plan.nodes.map(n => n.label)
        if (existingLabels.includes(step)) {
          continue
        }
        const deps = idx > 0 ? [plan.nodes.length > 0 ? plan.nodes.at(-1).id : ''] : []
        plan.nodes.push({
          id: icMakeId('dsp'),
          label: step,
          critical: runbook.severity === 'I' || runbook.severity === 'II',
          expectedAt: '',
          actualAt: '',
          note: `From playbook: ${runbook.title}`,
          dependencies: deps.filter(Boolean),
        })
      }
      if (runbook.taskTemplates) {
        for (const tpl of runbook.taskTemplates) {
          this.collaboration.tasks.unshift({
            id: icMakeId('tsk'),
            eventId: evt.id,
            title: tpl.title,
            owner: tpl.owner,
            channel: tpl.channel,
            status: 'Pending',
            priority: tpl.priority,
            dueAt: '',
            expectedMinutes: 60,
            updatedAt: icNowStamp(),
            notes: `From playbook: ${runbook.title}`,
          })
        }
      }
      this.error = ''
      pushFeed(this, 'Playbook Loaded into Dispatch Plan', `Loaded ${runbook.title} for ${evt.title}, containing ${runbook.steps.length} steps and ${runbook.taskTemplates?.length || 0} task templates.`)
      eventBus.emit('apps:incident-command:load_runbook', { runbookId, eventId: evt.id })
    },
    toggleTimelineDrawer () {
      this.showTimelineDrawer = !this.showTimelineDrawer
      eventBus.emit('apps:incident-command:view_timeline', { showTimelineDrawer: this.showTimelineDrawer })
    },
    switchShift (shiftId) {
      const targetId = shiftId || this.shifts.currentShiftId
      const schedule = this.shifts.schedule || []
      const currentIndex = schedule.findIndex(s => s.id === targetId)
      if (currentIndex === -1) {
        return
      }
      const nextIndex = (currentIndex + 1) % schedule.length
      this.shifts.currentShiftId = schedule[nextIndex].id
      eventBus.emit('apps:incident-command:switch_shift', { shiftId: this.shifts.currentShiftId })
    },
    emitViewEvent (viewName) {
      eventBus.emit(`apps:incident-command:${viewName}`, { viewName })
    },
    addOperationTimelineEntry (entry) {
      this.operationTimeline.unshift({
        id: icMakeId('ot'),
        ...entry,
        time: entry.time || icNowStamp(),
      })
      this.operationTimeline = this.operationTimeline.slice(0, 50)
    },
    recordAction (source, detail) {
      pushFeed(this, source, detail)
    },
  },
})

eventBus.on('controller:collect', payload => {
  const store = useIncidentCommandStore()
  if (payload?.app && payload.app !== 'incident-command') {
    return
  }
  eventBus.emit('task:collected', {
    ...payload,
    app: 'incident-command',
    state: snapshotStoreState(store),
  })
})
