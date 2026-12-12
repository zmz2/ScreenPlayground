import { defineStore } from 'pinia'
import { createTask, fetchBoard, saveTask } from '@/apps/task-planner/services/mockApi'
import { eventBus } from '@/shared/controller'
import { createSessionRng, pickByRng, randomInt, shuffleByRng } from '@/shared/utils/sessionRandom'

const sessionRng = createSessionRng()
let addTaskTimer = null
let editTaskTimer = null
let toggleTaskTimer = null
let removeTaskTimer = null

function makeId (prefix = 'sub') {
  return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2)}`
}

function normalizeTask (task = {}) {
  const status = ['backlog', 'doing', 'done'].includes(task.status)
    ? task.status
    : (task.done ? 'done' : 'backlog')
  const done = status === 'done'
  const statusBeforeDone = task.statusBeforeDone || (status === 'done' ? 'backlog' : status)
  return {
    ...task,
    status,
    done,
    statusBeforeDone,
    completedAt: done ? (task.completedAt || Date.now()) : null,
    subtasks: Array.isArray(task.subtasks) ? task.subtasks : [],
    dependencies: Array.isArray(task.dependencies) ? task.dependencies : [],
    labels: Array.isArray(task.labels) ? task.labels : [],
    assigneeId: task.assigneeId || '',
    comments: Array.isArray(task.comments) ? task.comments : [],
  }
}

function buildSeedCalendarBlocks (tasks = []) {
  const candidates = (Array.isArray(tasks) ? tasks : []).filter(task => !task.done).slice(0, 3)
  if (candidates.length === 0) {
    return []
  }

  const blockSeeds = [
    { startAt: 'Today 09:00', endAt: 'Today 09:30', plannedMinutes: 30, actualMinutes: 28, interruptions: 1, status: 'done' },
    { startAt: 'Today 14:00', endAt: 'Today 14:45', plannedMinutes: 45, actualMinutes: 0, interruptions: 0, status: 'planned' },
    { startAt: 'Tomorrow 10:00', endAt: 'Tomorrow 10:30', plannedMinutes: 30, actualMinutes: 0, interruptions: 0, status: 'planned' },
  ]

  return candidates.map((task, index) => {
    const seed = blockSeeds[index] || blockSeeds.at(-1)
    return {
      id: makeId('tb'),
      taskId: task.id,
      startAt: seed.startAt,
      endAt: seed.endAt,
      plannedMinutes: seed.plannedMinutes,
      actualMinutes: seed.actualMinutes,
      interruptions: seed.interruptions,
      status: seed.status,
    }
  })
}

function cloneSnapshotValue (value) {
  try {
    return JSON.parse(JSON.stringify(value ?? null))
  } catch {
    return null
  }
}

const TASK_PLANNER_UNDO_KEYS = [
  'tasks',
  'filter',
  'dueFilter',
  'sortBy',
  'search',
  'focusMode',
  'wipLimit',
  'focusTimer',
  'focusMinutesToday',
  'sprintFocusCount',
  'blockedByDependencyCount',
  'overdueCount',
  'bulkPriorityChangeCount',
  'archivedDoneCount',
  'restoredFromReviewCount',
  'templateAppliedCount',
  'capacityOverloadCount',
  'blockedTaskCount',
  'snoozedTaskCount',
  'commandPaletteUseCount',
  'timelineViewedCount',
  'archivedTasks',
  'bulkMoveCount',
  'labelsPool',
  'savedViews',
  'activeSavedViewId',
  'pinnedViewIds',
  'collaborators',
  'commentsByTask',
  'selectedTaskIdsForToday',
  'dismissedTodayIds',
  'suggestionViewCount',
  'suggestionAcceptCount',
  'suggestionDismissCount',
  'calendarBlocks',
  'completedBlockCount',
  'collaborationChanges',
  'activeTimeBlockId',
  'boardTag',
  'validationMessage',
]

function buildUndoSnapshot (store) {
  const snapshot = {}
  for (const key of TASK_PLANNER_UNDO_KEYS) {
    snapshot[key] = cloneSnapshotValue(store[key])
  }
  return snapshot
}

function restoreUndoSnapshot (store, snapshot = {}) {
  const restored = cloneSnapshotValue(snapshot) || {}
  for (const key of TASK_PLANNER_UNDO_KEYS) {
    if (key === 'tasks' || key === 'archivedTasks') {
      continue
    }
    store[key] = restored[key]
  }
  store.tasks = Array.isArray(restored.tasks)
    ? restored.tasks.map(task => normalizeTask(task))
    : []
  store.archivedTasks = Array.isArray(restored.archivedTasks)
    ? restored.archivedTasks.map(task => normalizeTask(task))
    : []
}

export const useTaskPlannerStore = defineStore('task-planner-app', {
  state: () => ({
    sessionActive: false,
    tasks: [],
    filter: 'all',
    dueFilter: 'all',
    sortBy: 'recent',
    search: '',
    focusMode: false,
    wipLimit: 3,
    focusTimer: {
      running: false,
      taskId: '',
      startedAt: 0,
    },
    focusMinutesToday: 0,
    sprintFocusCount: 0,
    blockedByDependencyCount: 0,
    overdueCount: 0,
    bulkPriorityChangeCount: 0,
    archivedDoneCount: 0,
    restoredFromReviewCount: 0,
    templateAppliedCount: 0,
    capacityOverloadCount: 0,
    blockedTaskCount: 0,
    snoozedTaskCount: 0,
    commandPaletteUseCount: 0,
    timelineViewedCount: 0,
    archivedTasks: [],
    actionHistory: [],
    undoCount: 0,
    bulkMoveCount: 0,
    labelsPool: [
      { id: 'label-work', name: 'Work', color: 'blue' },
      { id: 'label-focus', name: 'High Energy', color: 'purple' },
      { id: 'label-client', name: 'Client', color: 'orange' },
    ],
    savedViews: [],
    activeSavedViewId: '',
    pinnedViewIds: [],
    collaborators: [
      { id: 'u-me', name: 'Me', role: 'editor' },
    ],
    commentsByTask: {},
    selectedTaskIdsForToday: [],
    dismissedTodayIds: [],
    suggestionViewCount: 0,
    suggestionAcceptCount: 0,
    suggestionDismissCount: 0,
    calendarBlocks: [],
    completedBlockCount: 0,
    collaborationChanges: 0,
    activeTimeBlockId: '',
    boardTag: '',
    loading: false,
    submitting: false,
    error: '',
    validationMessage: '',
  }),
  getters: {
    doneCount: state => state.tasks.filter(item => item.done).length,
    doingCount: state => state.tasks.filter(item => item.status === 'doing' && !item.done).length,
    overLimitLaneCount () {
      return this.doingCount > this.wipLimit ? 1 : 0
    },
    subtaskDoneCount: state =>
      state.tasks.reduce((sum, task) => sum + (task.subtasks || []).filter(item => item.done).length, 0),
    recurringCount: state => state.tasks.filter(item => item.recurring).length,
    filteredTasks: state => {
      const keyword = state.search.trim().toLowerCase()
      const base = state.tasks.filter(item => {
        const matchesPriority = state.filter === 'all' || item.priority === state.filter
        const matchesDue = state.dueFilter === 'all' || item.due === state.dueFilter
        const matchesSearch = !keyword || item.title.toLowerCase().includes(keyword)
        return matchesPriority && matchesDue && matchesSearch
      })
      if (state.sortBy === 'priority') {
        const order = { High: 1, Med: 2, Low: 3 }
        return base.toSorted((a, b) => (order[a.priority] || 4) - (order[b.priority] || 4))
      }
      if (state.sortBy === 'status') {
        const order = { doing: 1, backlog: 2, done: 3 }
        return base.toSorted((a, b) => (order[a.status] || 9) - (order[b.status] || 9))
      }
      return base.toSorted((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
    },
    groupedByStatus () {
      const map = { backlog: [], doing: [], done: [] }
      for (const task of this.effectiveTasks) {
        const bucket = map[task.status] ? task.status : 'backlog'
        map[bucket].push(task)
      }
      return map
    },
    dueSoon (state) {
      return state.tasks.filter(t => t.due === 'Today' && !t.done).length
    },
    weeklyCompletion (state) {
      const map = {}
      for (const task of state.tasks) {
        if (!task.completedAt) {
          continue
        }
        const key = new Date(task.completedAt).toISOString().slice(0, 10)
        map[key] = (map[key] || 0) + 1
      }
      return map
    },
    todaySuggestions (state) {
      return state.tasks
        .filter(task => !task.done && !state.dismissedTodayIds.includes(task.id))
        .map(task => {
          let score = 0
          if (task.due === 'Today') {
            score += 3
          }
          if (task.due === 'Tomorrow') {
            score += 2
          }
          if (task.priority === 'High') {
            score += 3
          }
          if (task.priority === 'Med') {
            score += 2
          }
          if (task.status === 'doing') {
            score += 1
          }
          if (Number(task.delayCount || 0) > 0) {
            score += Math.min(2, Number(task.delayCount || 0))
          }
          return {
            ...task,
            score,
            reason: task.due === 'Today'
              ? 'Due Today'
              : (task.priority === 'High' ? 'High Priority' : 'Progress can continue'),
          }
        })
        .toSorted((a, b) => b.score - a.score)
        .slice(0, 5)
    },
    effectiveTasks (state) {
      if (!state.activeSavedViewId) {
        return this.filteredTasks
      }
      const view = state.savedViews.find(item => item.id === state.activeSavedViewId)
      if (!view) {
        return this.filteredTasks
      }
      const query = view.query || {}
      return this.filteredTasks.filter(task => {
        const labels = task.labels || []
        const statusesAny = Array.isArray(query.statusesAny) ? query.statusesAny : []
        const labelsAny = Array.isArray(query.labelsAny) ? query.labelsAny : []
        const minPriority = Number(query.minPriority || 0)
        const pMap = { High: 3, Med: 2, Low: 1 }
        const passStatus = statusesAny.length === 0 || statusesAny.includes(task.status)
        const passLabel = labelsAny.length === 0 || labelsAny.some(id => labels.includes(id))
        const passPriority = !minPriority || Number(pMap[task.priority] || 0) >= minPriority
        return passStatus && passLabel && passPriority
      })
    },
    visibleSavedViews () {
      const pinned = this.savedViews.filter(item => this.pinnedViewIds.includes(item.id))
      const rest = this.savedViews.filter(item => !this.pinnedViewIds.includes(item.id))
      return [...pinned, ...rest]
    },
  },
  actions: {
    captureSnapshot (reason = 'manual') {
      const snapshot = {
        reason,
        capturedAt: Date.now(),
        state: buildUndoSnapshot(this),
      }
      this.actionHistory = [snapshot, ...this.actionHistory].slice(0, 20)
    },
    undoLastAction () {
      const [snapshot, ...rest] = this.actionHistory
      if (!snapshot) {
        this.validationMessage = 'No operations to undo.'
        return false
      }
      restoreUndoSnapshot(this, snapshot.state)
      this.actionHistory = rest
      this.undoCount += 1
      this.validationMessage = 'Undid the most recent operation.'
      eventBus.emit('apps:task-planner:undo_action', {
        reason: snapshot.reason,
        remain: this.actionHistory.length,
      })
      return true
    },
    async startSession ({ force = false } = {}) {
      if (this.sessionActive && !force && this.tasks.length > 0) {
        return this.boardTag
      }
      await this.resetSeed()
      this.sessionActive = true
      return this.boardTag
    },
    endSession () {
      this.sessionActive = false
    },
    async loadBoard () {
      this.loading = true
      this.error = ''
      try {
        const { tasks, snapshotTag } = await fetchBoard()
        this.tasks = (tasks || []).map(task => normalizeTask(task))
        this.boardTag = String(snapshotTag || '').trim() || `Today's Plan-${new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })}`
        if (this.calendarBlocks.length === 0) {
          this.calendarBlocks = buildSeedCalendarBlocks(this.tasks)
          this.completedBlockCount = this.calendarBlocks.filter(item => item.status === 'done').length
        }
      } catch {
        this.error = 'Failed to load tasks. Please try again later.'
      } finally {
        this.loading = false
      }
    },
    async resetSeed () {
      await this.loadBoard()
      this.filter = 'all'
      this.dueFilter = 'all'
      this.sortBy = 'recent'
      this.search = ''
      this.focusMode = false
      this.validationMessage = ''
      this.focusTimer = { running: false, taskId: '', startedAt: 0 }
      this.focusMinutesToday = 0
      this.actionHistory = []
      this.undoCount = 0
      this.bulkMoveCount = 0
      this.savedViews = []
      this.activeSavedViewId = ''
      this.pinnedViewIds = []
      this.commentsByTask = {}
      this.selectedTaskIdsForToday = []
      this.dismissedTodayIds = []
      this.suggestionViewCount = 0
      this.suggestionAcceptCount = 0
      this.suggestionDismissCount = 0
      this.calendarBlocks = buildSeedCalendarBlocks(this.tasks)
      this.completedBlockCount = this.calendarBlocks.filter(item => item.status === 'done').length
      this.collaborationChanges = 0
      this.activeTimeBlockId = ''
      this.sessionActive = true
    },
    async addTask ({ title, priority = 'Med', due = 'This Week' }) {
      if (addTaskTimer) {
        return { ok: false, reason: 'debounce' }
      }
      addTaskTimer = setTimeout(() => {
        addTaskTimer = null
      }, 800)
      const trimmed = String(title || '').trim()
      if (!trimmed) {
        this.validationMessage = 'Task title cannot be empty.'
        eventBus.emit('apps:task-planner:validation_error', { field: 'title', reason: 'required' })
        return { ok: false, reason: 'missing_title' }
      }
      if (this.submitting) {
        return { ok: false, reason: 'submitting' }
      }
      this.submitting = true
      this.validationMessage = ''
      try {
        const task = normalizeTask(await createTask({ title: trimmed, priority, due }))
        this.captureSnapshot('add_task')
        this.tasks.unshift(task)
        eventBus.emit('apps:task-planner:add_task', { id: task.id, priority: task.priority, title: task.title })
        return { ok: true, id: task.id }
      } catch {
        // Fallback creation when API fluctuates to avoid blocking new tasks.
        const fallbackTask = normalizeTask({
          id: makeId('task'),
          title: trimmed,
          priority,
          done: false,
          status: 'backlog',
          due,
          effort: 1,
          reminder: false,
          recurring: false,
          labels: [],
          assigneeId: '',
          comments: [],
          subtasks: [],
          createdAt: Date.now(),
          completedAt: null,
        })
        this.captureSnapshot('add_task')
        this.tasks.unshift(fallbackTask)
        this.validationMessage = 'Network fluctuation. Stored temporarily, will sync automatically later.'
        eventBus.emit('apps:task-planner:add_task', {
          id: fallbackTask.id,
          priority: fallbackTask.priority,
          title: fallbackTask.title,
          fallback: true,
        })
        return { ok: true, id: fallbackTask.id, fallback: true }
      } finally {
        this.submitting = false
      }
    },
    createLabel (name = '') {
      const text = String(name || '').trim()
      if (!text) {
        this.validationMessage = 'Label name cannot be empty.'
        return false
      }
      const exists = this.labelsPool.find(item => item.name === text)
      if (exists) {
        return exists.id
      }
      this.captureSnapshot('create_label')
      const id = makeId('label')
      this.labelsPool.push({
        id,
        name: text,
        color: ['blue', 'green', 'orange', 'purple'][this.labelsPool.length % 4],
      })
      eventBus.emit('apps:task-planner:create_label', { id, name: text })
      return id
    },
    toggleTaskLabel (taskId, labelId) {
      const task = this.tasks.find(item => item.id === taskId)
      if (!task || !labelId) {
        return false
      }
      this.captureSnapshot('toggle_task_label')
      const labels = Array.isArray(task.labels) ? [...task.labels] : []
      const exists = labels.includes(labelId)
      task.labels = exists ? labels.filter(item => item !== labelId) : [...labels, labelId]
      eventBus.emit('apps:task-planner:toggle_label', {
        taskId,
        labelId,
        selected: !exists,
        count: task.labels.length,
      })
      return true
    },
    saveCurrentView (name = 'My View', query = {}) {
      const clean = String(name || '').trim()
      if (!clean) {
        return false
      }
      this.captureSnapshot('save_view')
      const payload = {
        id: makeId('view'),
        name: clean,
        query: {
          statusesAny: Array.isArray(query.statusesAny) ? query.statusesAny : [],
          labelsAny: Array.isArray(query.labelsAny) ? query.labelsAny : [],
          minPriority: Number(query.minPriority || 0),
        },
      }
      this.savedViews.unshift(payload)
      eventBus.emit('apps:task-planner:save_view', {
        id: payload.id,
        name: payload.name,
      })
      return payload.id
    },
    applySavedView (viewId = '') {
      if (this.activeSavedViewId === viewId) {
        return true
      }
      if (!viewId) {
        this.captureSnapshot('clear_view')
        this.activeSavedViewId = ''
        return true
      }
      const found = this.savedViews.find(item => item.id === viewId)
      if (!found) {
        return false
      }
      this.captureSnapshot('apply_view')
      this.activeSavedViewId = viewId
      eventBus.emit('apps:task-planner:apply_view', {
        id: viewId,
        name: found.name,
      })
      return true
    },
    pinSavedView (viewId = '') {
      if (!viewId) {
        return false
      }
      this.captureSnapshot('pin_view')
      const exists = this.pinnedViewIds.includes(viewId)
      this.pinnedViewIds = exists
        ? this.pinnedViewIds.filter(item => item !== viewId)
        : [...this.pinnedViewIds, viewId]
      eventBus.emit('apps:task-planner:pin_view', {
        id: viewId,
        pinned: !exists,
      })
      return true
    },
    addCollaborator (name = '', role = 'viewer') {
      const clean = String(name || '').trim()
      if (!clean) {
        return ''
      }
      this.captureSnapshot('add_member')
      const id = makeId('user')
      this.collaborators.push({
        id,
        name: clean,
        role,
      })
      this.collaborationChanges += 1
      eventBus.emit('apps:task-planner:add_member', { id, role })
      return id
    },
    setCollaboratorRole (userId = '', role = 'viewer') {
      const target = this.collaborators.find(item => item.id === userId)
      if (!target) {
        return false
      }
      this.captureSnapshot('set_member_role')
      target.role = role
      this.collaborationChanges += 1
      eventBus.emit('apps:task-planner:set_member_role', { userId, role })
      return true
    },
    assignTask (taskId = '', userId = '') {
      const task = this.tasks.find(item => item.id === taskId)
      const user = this.collaborators.find(item => item.id === userId)
      if (!task || !user) {
        return false
      }
      if (user.role === 'viewer') {
        this.validationMessage = 'This member is read-only and cannot be assigned tasks temporarily.'
        eventBus.emit('apps:task-planner:blocked_submit', {
          action: 'assign_task',
          reason: 'viewer_role',
        })
        return false
      }
      this.captureSnapshot('assign_task')
      task.assigneeId = userId
      this.collaborationChanges += 1
      eventBus.emit('apps:task-planner:assign_task', {
        taskId,
        userId,
      })
      return true
    },
    addComment (taskId = '', body = '', authorId = 'u-me') {
      const text = String(body || '').trim()
      const task = this.tasks.find(item => item.id === taskId)
      if (!task || !text) {
        return false
      }
      this.captureSnapshot('add_comment')
      const item = {
        id: makeId('comment'),
        taskId,
        body: text,
        authorId,
        at: Date.now(),
      }
      if (!Array.isArray(this.commentsByTask[taskId])) {
        this.commentsByTask[taskId] = []
      }
      this.commentsByTask[taskId] = [item, ...this.commentsByTask[taskId]].slice(0, 20)
      task.comments = this.commentsByTask[taskId]
      eventBus.emit('apps:task-planner:add_comment', { taskId, commentId: item.id })
      return true
    },
    viewTodaySuggestions () {
      this.suggestionViewCount += 1
      eventBus.emit('apps:task-planner:view_today_suggestions', {
        count: this.suggestionViewCount,
        size: this.todaySuggestions.length,
      })
      return this.todaySuggestions
    },
    acceptTodaySuggestion (taskId = '') {
      const task = this.tasks.find(item => item.id === taskId && !item.done)
      if (!task) {
        return false
      }
      this.captureSnapshot('accept_today_suggestion')
      const exists = this.selectedTaskIdsForToday.includes(taskId)
      if (!exists) {
        this.selectedTaskIdsForToday = [...this.selectedTaskIdsForToday, taskId]
      }
      this.suggestionAcceptCount += 1
      eventBus.emit('apps:task-planner:accept_today_suggestion', {
        taskId,
        count: this.suggestionAcceptCount,
      })
      return true
    },
    dismissTodaySuggestion (taskId = '') {
      if (!taskId) {
        return false
      }
      this.captureSnapshot('dismiss_today_suggestion')
      if (!this.dismissedTodayIds.includes(taskId)) {
        this.dismissedTodayIds = [...this.dismissedTodayIds, taskId]
      }
      this.suggestionDismissCount += 1
      eventBus.emit('apps:task-planner:dismiss_today_suggestion', {
        taskId,
        count: this.suggestionDismissCount,
      })
      return true
    },
    createTimeBlock (payload = {}) {
      const taskId = payload.taskId || ''
      const startAt = payload.startAt || ''
      const endAt = payload.endAt || ''
      if (!taskId || !startAt || !endAt) {
        this.validationMessage = 'Please select a task and fill in start and end times.'
        eventBus.emit('apps:task-planner:blocked_submit', {
          action: 'create_time_block',
          reason: 'missing_fields',
        })
        return false
      }
      this.captureSnapshot('create_time_block')
      const block = {
        id: makeId('tb'),
        taskId,
        startAt,
        endAt,
        plannedMinutes: Math.max(15, Number(payload.plannedMinutes || 30)),
        actualMinutes: 0,
        interruptions: 0,
        status: 'planned',
      }
      this.calendarBlocks.unshift(block)
      eventBus.emit('apps:task-planner:create_time_block', {
        id: block.id,
        taskId,
      })
      return block.id
    },
    startTimeBlockFocus (blockId = '') {
      const block = this.calendarBlocks.find(item => item.id === blockId)
      if (!block) {
        return false
      }
      if (block.status === 'done') {
        return false
      }
      this.captureSnapshot('start_time_block_focus')
      this.activeTimeBlockId = blockId
      block.status = 'running'
      this.startFocusTimer(block.taskId, { capture: false })
      eventBus.emit('apps:task-planner:start_time_block_focus', {
        blockId,
        taskId: block.taskId,
      })
      return true
    },
    completeTimeBlock (blockId = '', actualMinutes = 25, interruptions = 0) {
      const block = this.calendarBlocks.find(item => item.id === blockId)
      if (!block) {
        return false
      }
      if (block.status === 'done') {
        return false
      }
      this.captureSnapshot('complete_time_block')
      block.status = 'done'
      block.actualMinutes = Math.max(1, Number(actualMinutes || 0))
      block.interruptions = Math.max(0, Number(interruptions || 0))
      this.completedBlockCount = this.calendarBlocks.filter(item => item.status === 'done').length
      if (this.focusTimer.running && this.focusTimer.taskId === block.taskId) {
        this.finishFocusTimer({
          capture: false,
          minutes: block.actualMinutes,
          taskId: block.taskId,
          message: `Time block completed. Focus accumulated ${block.actualMinutes} minutes.`,
        })
      }
      this.activeTimeBlockId = ''
      eventBus.emit('apps:task-planner:complete_time_block', {
        blockId,
        taskId: block.taskId,
        actualMinutes: block.actualMinutes,
        interruptions: block.interruptions,
      })
      return true
    },
    async editTask (id, payload = {}) {
      if (editTaskTimer) {
        return
      }
      editTaskTimer = setTimeout(() => {
        editTaskTimer = null
      }, 800)
      const target = this.tasks.find(item => item.id === id)
      if (!target) {
        return
      }
      this.captureSnapshot('edit_task')
      if (payload.title != null) {
        target.title = payload.title.trim() || target.title
      }
      if (payload.priority) {
        target.priority = payload.priority
      }
      if (payload.due) {
        target.due = payload.due
      }
      if (payload.effort != null) {
        target.effort = Math.max(1, Math.min(5, Number(payload.effort) || 1))
      }
      if (payload.reminder != null) {
        target.reminder = !!payload.reminder
      }
      try {
        await saveTask(target)
      } catch {
        this.error = 'Save failed. Please check network and retry'
        setTimeout(() => {
          this.error = ''
        }, 4000)
      }
      eventBus.emit('apps:task-planner:edit_task', {
        id,
        title: target.title,
        priority: target.priority,
        due: target.due,
        effort: target.effort,
        reminder: target.reminder,
        status: target.status,
      })
    },
    toggleTask (id) {
      if (toggleTaskTimer) {
        return
      }
      toggleTaskTimer = setTimeout(() => {
        toggleTaskTimer = null
      }, 500)
      const target = this.tasks.find(item => item.id === id)
      if (!target) {
        return
      }
      this.captureSnapshot('toggle_task')
      const isUnchecking = target.done
      if (isUnchecking) {
        target.done = false
        target.status = target.statusBeforeDone || 'backlog'
        target.completedAt = null
      } else {
        target.statusBeforeDone = target.status && target.status !== 'done' ? target.status : 'backlog'
        target.done = true
        target.status = 'done'
        target.completedAt = Date.now()
      }
      eventBus.emit('apps:task-planner:toggle_task', {
        id,
        done: target.done,
        priority: target.priority,
        due: target.due,
        title: target.title,
        status: target.status,
      })
    },
    setStatus (id, status = 'backlog') {
      const target = this.tasks.find(item => item.id === id)
      if (!target) {
        return false
      }
      if ((status === 'doing' || status === 'done') && (target.dependencies || []).length > 0) {
        const blocked = (target.dependencies || []).some(depId => {
          const dep = this.tasks.find(item => item.id === depId)
          return dep && !dep.done
        })
        if (blocked) {
          this.blockedByDependencyCount += 1
          this.validationMessage = 'This task has incomplete prerequisites and cannot proceed temporarily.'
          eventBus.emit('apps:task-planner:blocked_submit', { action: 'dependency_block', id })
          return false
        }
      }
      if (status === 'doing' && target.status !== 'doing' && this.doingCount >= this.wipLimit) {
        this.validationMessage = `You've reached the limit of simultaneous tasks (${this.wipLimit}). Please complete one before continuing.`
        eventBus.emit('apps:task-planner:blocked_submit', { action: 'set_status', reason: 'wip_limit' })
        return false
      }
      if (target.status !== status || target.done !== (status === 'done')) {
        this.captureSnapshot('set_status')
      }
      if (target.status !== 'done' && status === 'done') {
        target.statusBeforeDone = target.status || 'backlog'
      }
      target.status = status
      target.done = status === 'done'
      target.completedAt = target.done ? Date.now() : null
      eventBus.emit('apps:task-planner:set_status', { id, status, title: target.title })
      return true
    },
    bulkComplete (ids = []) {
      const list = this.tasks.filter(item => ids.includes(item.id) && !item.done)
      if (list.length === 0) {
        return
      }
      this.captureSnapshot('bulk_complete')
      for (const item of list) {
        item.done = true
        item.status = 'done'
        item.completedAt = Date.now()
      }
      eventBus.emit('apps:task-planner:bulk_complete', { count: list.length })
    },
    bulkMoveBacklog (ids = []) {
      const targets = this.tasks.filter(item => {
        const selected = ids.length === 0 || ids.includes(item.id)
        return selected && item.status !== 'backlog'
      })
      if (targets.length === 0) {
        return 0
      }
      this.captureSnapshot('bulk_move_backlog')
      for (const item of targets) {
        item.status = 'backlog'
        item.done = false
        item.completedAt = null
      }
      this.bulkMoveCount += targets.length
      eventBus.emit('apps:task-planner:bulk_move_backlog', { count: targets.length })
      return targets.length
    },
    setDependency (taskId, dependencyId) {
      const task = this.tasks.find(item => item.id === taskId)
      if (!task || !dependencyId || taskId === dependencyId) {
        return false
      }
      this.captureSnapshot('set_dependency')
      const exists = (task.dependencies || []).includes(dependencyId)
      task.dependencies = exists
        ? (task.dependencies || []).filter(id => id !== dependencyId)
        : [...(task.dependencies || []), dependencyId]
      eventBus.emit('apps:task-planner:set_dependency', {
        taskId,
        dependencyId,
        count: task.dependencies.length,
      })
      return true
    },
    viewDueRisk () {
      this.overdueCount = this.tasks.filter(
        item => !item.done && (item.due === 'Today' || item.due === 'Tomorrow'),
      ).length
      eventBus.emit('apps:task-planner:view_due_risk', {
        overdueCount: this.overdueCount,
      })
      return this.overdueCount
    },
    startSprintFocus (taskId, minutes = 25) {
      const targetId = taskId || this.tasks.find(item => !item.done)?.id
      if (!targetId) {
        return false
      }
      const ok = this.startFocusTimer(targetId)
      if (!ok) {
        return false
      }
      this.sprintFocusCount += 1
      eventBus.emit('apps:task-planner:start_sprint_focus', {
        taskId: targetId,
        minutes,
        count: this.sprintFocusCount,
      })
      return true
    },
    bulkSetPriority (ids = [], priority = 'High') {
      const targets = this.tasks.filter(item => ids.includes(item.id))
      if (targets.length === 0) {
        return 0
      }
      this.captureSnapshot('bulk_set_priority')
      for (const item of targets) {
        item.priority = priority
      }
      this.bulkPriorityChangeCount += targets.length
      eventBus.emit('apps:task-planner:bulk_set_priority', {
        count: targets.length,
        priority,
      })
      return targets.length
    },
    autoArchiveDone () {
      const archived = this.tasks.filter(item => item.done)
      if (archived.length === 0) {
        this.validationMessage = 'No completed tasks to archive.'
        return 0
      }
      this.captureSnapshot('auto_archive_done')
      this.tasks = this.tasks.filter(item => !archived.some(doneItem => doneItem.id === item.id))
      this.archivedTasks = [...archived.map(item => ({ ...item, status: 'done' })), ...this.archivedTasks]
      this.archivedDoneCount += archived.length
      this.validationMessage = `Auto-archived ${archived.length} completed tasks.`
      eventBus.emit('apps:task-planner:auto_archive_done', {
        count: archived.length,
      })
      return archived.length
    },
    restoreFromReview (ids = []) {
      const list = ids.length > 0 ? this.archivedTasks.filter(item => ids.includes(item.id)) : this.archivedTasks
      if (list.length === 0) {
        this.validationMessage = 'Archive pool is empty. Nothing to restore.'
        return 0
      }
      this.captureSnapshot('restore_from_review')
      const restored = list.map(item => ({
        ...item,
        status: item.statusBeforeDone || 'backlog',
        done: false,
        completedAt: null,
      }))
      this.tasks = [...restored, ...this.tasks]
      this.archivedTasks = this.archivedTasks.filter(item => !restored.some(r => r.id === item.id))
      this.restoredFromReviewCount += restored.length
      this.validationMessage = `Restored ${restored.length} archived tasks.`
      eventBus.emit('apps:task-planner:restore_from_review', {
        count: restored.length,
      })
      return restored.length
    },
    applyTemplate (template = 'daily-default') {
      this.captureSnapshot('apply_template')
      const now = Date.now()
      const list = [
        {
          id: makeId('tpl'),
          title: `${template}-Organize Todos`,
          priority: 'Med',
          due: 'Today',
          done: false,
          status: 'backlog',
          statusBeforeDone: 'backlog',
          recurring: false,
          effort: 2,
          reminder: false,
          createdAt: now,
          completedAt: null,
          subtasks: [],
          dependencies: [],
          labels: [],
          assigneeId: '',
          comments: [],
        },
      ]
      this.tasks = [...list, ...this.tasks]
      this.templateAppliedCount += 1
      eventBus.emit('apps:task-planner:apply_template', {
        template,
        count: this.templateAppliedCount,
      })
      return list.length
    },
    setCapacity (limit = 3) {
      this.captureSnapshot('set_capacity')
      this.wipLimit = Math.max(1, Math.min(8, Number(limit) || 3))
      this.capacityOverloadCount = this.doingCount > this.wipLimit ? 1 : 0
      eventBus.emit('apps:task-planner:set_capacity', {
        capacity: this.wipLimit,
        overload: this.capacityOverloadCount,
      })
      return this.wipLimit
    },
    setBlockerReason (taskId, reason = '') {
      const task = this.tasks.find(item => item.id === taskId)
      if (!task) {
        return false
      }
      this.captureSnapshot('set_blocker_reason')
      task.blockerReason = String(reason || '').trim()
      this.blockedTaskCount = this.tasks.filter(item => !!item.blockerReason).length
      eventBus.emit('apps:task-planner:set_blocker_reason', {
        taskId,
        reason: task.blockerReason,
        blockedTaskCount: this.blockedTaskCount,
      })
      return true
    },
    autoSnoozeOverdue () {
      const targets = this.tasks.filter(item => !item.done && item.due === 'Today')
      if (targets.length === 0) {
        return 0
      }
      this.captureSnapshot('auto_snooze_overdue')
      for (const item of targets) {
        item.due = 'Tomorrow'
      }
      this.snoozedTaskCount += targets.length
      eventBus.emit('apps:task-planner:auto_snooze_overdue', {
        count: targets.length,
      })
      return targets.length
    },
    openCommandPalette (command = 'quick_add') {
      this.commandPaletteUseCount += 1
      eventBus.emit('apps:task-planner:open_command_palette', {
        command,
        count: this.commandPaletteUseCount,
      })
      return true
    },
    viewActivityTimeline () {
      this.timelineViewedCount += 1
      eventBus.emit('apps:task-planner:view_activity_timeline', {
        count: this.timelineViewedCount,
        history: this.actionHistory.length,
      })
      return this.actionHistory
    },
    removeTask (id) {
      if (removeTaskTimer) {
        return
      }
      removeTaskTimer = setTimeout(() => {
        removeTaskTimer = null
      }, 800)
      const idx = this.tasks.findIndex(item => item.id === id)
      if (idx === -1) {
        return
      }
      this.captureSnapshot('remove_task')
      const [removed] = this.tasks.splice(idx, 1)
      eventBus.emit('apps:task-planner:delete_task', { id, title: removed?.title })
    },
    setFilter (filter = 'all') {
      this.filter = filter
      eventBus.emit('apps:task-planner:set_filter', { filter })
    },
    setDueFilter (due = 'all') {
      this.dueFilter = due
      eventBus.emit('apps:task-planner:set_due', { due })
    },
    setSort (sortBy = 'recent') {
      this.sortBy = sortBy
      eventBus.emit('apps:task-planner:set_sort', { sortBy })
    },
    setSearch (value) {
      this.search = value || ''
      eventBus.emit('apps:task-planner:perform_search', { query: this.search })
    },
    setWipLimit (limit = 3) {
      this.wipLimit = Math.max(1, Math.min(8, Number(limit) || 3))
      eventBus.emit('apps:task-planner:set_wip_limit', { limit: this.wipLimit })
    },
    toggleFocusMode () {
      this.focusMode = !this.focusMode
      eventBus.emit('apps:task-planner:focus_mode', { enabled: this.focusMode })
    },
    updateEffort (id, effort) {
      const task = this.tasks.find(t => t.id === id)
      if (!task) {
        return
      }
      this.captureSnapshot('update_effort')
      task.effort = Math.max(1, Math.min(5, Number(effort) || 1))
      eventBus.emit('apps:task-planner:update_effort', { id, effort: task.effort })
      eventBus.emit('apps:task-planner:update_priority_and_due', { action: 'update_priority_and_due' })
    },
    toggleReminder (id) {
      const task = this.tasks.find(t => t.id === id)
      if (!task) {
        return
      }
      this.captureSnapshot('toggle_reminder')
      task.reminder = !task.reminder
      eventBus.emit('apps:task-planner:toggle_reminder', { id, reminder: task.reminder })
    },
    toggleRecurring (id) {
      const task = this.tasks.find(t => t.id === id)
      if (!task) {
        return
      }
      this.captureSnapshot('toggle_recurring')
      task.recurring = !task.recurring
      eventBus.emit('apps:task-planner:toggle_recurring', { id, recurring: task.recurring })
    },
    addSubtask (taskId, text) {
      const task = this.tasks.find(t => t.id === taskId)
      const title = String(text || '').trim()
      if (!task || !title) {
        return false
      }
      this.captureSnapshot('add_subtask')
      const subtask = { id: makeId('sub'), text: title, done: false }
      task.subtasks = [...(task.subtasks || []), subtask]
      eventBus.emit('apps:task-planner:add_subtask', { taskId, subtaskId: subtask.id })
      return true
    },
    toggleSubtask (taskId, subtaskId) {
      const task = this.tasks.find(t => t.id === taskId)
      if (!task) {
        return
      }
      const target = (task.subtasks || []).find(item => item.id === subtaskId)
      if (!target) {
        return
      }
      this.captureSnapshot('toggle_subtask')
      target.done = !target.done
      eventBus.emit('apps:task-planner:toggle_subtask', {
        taskId,
        subtaskId,
        done: target.done,
      })
    },
    startFocusTimer (taskId, options = {}) {
      if (this.focusTimer.running) {
        return false
      }
      if (options.capture !== false) {
        this.captureSnapshot(options.reason || 'start_focus_timer')
      }
      this.focusTimer = { running: true, taskId, startedAt: Date.now() }
      this.validationMessage = 'Focus timer started.'
      eventBus.emit('apps:task-planner:start_focus_timer', { taskId })
      return true
    },
    finishFocusTimer (options = {}) {
      if (!this.focusTimer.running) {
        return 0
      }
      if (options.capture !== false) {
        this.captureSnapshot(options.reason || 'complete_focus_timer')
      }
      const elapsedMs = Date.now() - this.focusTimer.startedAt
      const minutesFromClock = Math.max(1, Math.round(elapsedMs / 60_000))
      const minutes = Math.max(1, Number(options.minutes || 0) || minutesFromClock)
      const taskId = options.taskId || this.focusTimer.taskId
      this.focusMinutesToday += minutes
      this.focusTimer = { running: false, taskId: '', startedAt: 0 }
      this.validationMessage = options.message || `This focus session is complete. Total accumulated: ${minutes} minutes.`
      eventBus.emit('apps:task-planner:complete_focus_timer', { taskId, minutes })
      return minutes
    },
    completeFocusTimer () {
      return this.finishFocusTimer()
    },
    navigateToEdit () {
      eventBus.emit('apps:task-planner:navigate_to_edit', { target: 'edit' })
    },
    saveEdit () {
      eventBus.emit('apps:task-planner:save_edit', {})
    },
    completeSubtask (taskId, subtaskId) {
      const subtask = this.subtasks.find(s => s.id === subtaskId)
      if (subtask) {
        subtask.done = true
        eventBus.emit('apps:task-planner:complete_subtask', { taskId, subtaskId })
      }
    },
    completeDependency (taskId) {
      const depTask = this.tasks.find(t => t.id === taskId)
      if (depTask) {
        depTask.status = 'done'
        eventBus.emit('apps:task-planner:complete_dependency', { taskId })
      }
    },
    completeAllSubtasks (taskId) {
      const task = this.tasks.find(t => t.id === taskId)
      if (task) {
        for (const subtask of task.subtasks) {
          subtask.done = true
        }
        eventBus.emit('apps:task-planner:complete_all_subtasks', { taskId })
      }
    },
    completeMainTask (taskId) {
      this.setDone(taskId, true)
      eventBus.emit('apps:task-planner:complete_main_task', { taskId })
    },
    autoArchive () {
      this.autoArchiveDone()
    },
    startAndCompleteFocus (taskId) {
      this.startFocusTimer(taskId)
      return this.finishFocusTimer()
    },
    bulkCompleteHighPriority () {
      const high = this.tasks.filter(t => t.priority === 1 && t.status !== 'done')
      for (const t of high) {
        this.setDone(t.id, true)
      }
      eventBus.emit('apps:task-planner:bulk_complete_high_priority', { count: high.length })
    },
    acceptTopSuggestion () {
      if (this.todaySuggestions.length > 0) {
        this.acceptTodaySuggestion(this.todaySuggestions[0])
        eventBus.emit('apps:task-planner:accept_top_suggestion', { suggestionId: this.todaySuggestions[0]?.id })
      }
    },
    startAndCompleteTimeBlock () {
      this.startTimeBlock('block-1')
      return this.completeTimeBlock('block-1')
    },
  },
})

eventBus.on('controller:collect', ({ app }) => {
  if (app !== 'task-planner') {
    return
  }
  const store = useTaskPlannerStore()
  eventBus.emit('task:collected', {
    app: 'task-planner',
    state: {
      done: store.doneCount,
      total: store.tasks.length,
      filter: store.filter,
      dueFilter: store.dueFilter,
      sortBy: store.sortBy,
      wipLimit: store.wipLimit,
      overLimitLaneCount: store.overLimitLaneCount,
      subtaskDoneCount: store.subtaskDoneCount,
      recurringCount: store.recurringCount,
      focusMinutesToday: store.focusMinutesToday,
      sprintFocusCount: store.sprintFocusCount,
      blockedByDependencyCount: store.blockedByDependencyCount,
      overdueCount: store.overdueCount,
      bulkPriorityChangeCount: store.bulkPriorityChangeCount,
      archivedDoneCount: store.archivedDoneCount,
      restoredFromReviewCount: store.restoredFromReviewCount,
      templateAppliedCount: store.templateAppliedCount,
      capacityOverloadCount: store.capacityOverloadCount,
      blockedTaskCount: store.blockedTaskCount,
      snoozedTaskCount: store.snoozedTaskCount,
      commandPaletteUseCount: store.commandPaletteUseCount,
      timelineViewedCount: store.timelineViewedCount,
      undoCount: store.undoCount,
      bulkMoveCount: store.bulkMoveCount,
      highPriorityLeft: store.tasks.filter(t => t.priority === 'High' && !t.done).length,
      labelCount: store.labelsPool.length,
      labeledTaskCount: store.tasks.filter(task => (task.labels || []).length > 0).length,
      savedViewCount: store.savedViews.length,
      activeSavedViewId: store.activeSavedViewId,
      pinnedViewCount: store.pinnedViewIds.length,
      collaboratorCount: store.collaborators.length,
      collaborationChanges: store.collaborationChanges,
      commentCount: Object.values(store.commentsByTask || {}).reduce((sum, list) => sum + list.length, 0),
      todaySuggestionCount: store.todaySuggestions.length,
      todaySelectedCount: store.selectedTaskIdsForToday.length,
      suggestionViewCount: store.suggestionViewCount,
      suggestionAcceptCount: store.suggestionAcceptCount,
      suggestionDismissCount: store.suggestionDismissCount,
      calendarBlockCount: store.calendarBlocks.length,
      completedBlockCount: store.completedBlockCount,
      activeTimeBlockId: store.activeTimeBlockId,
      statuses: store.tasks.reduce((acc, cur) => {
        acc[cur.status] = (acc[cur.status] || 0) + 1
        return acc
      }, {}),
      dueSoon: store.dueSoon,
    },
  })
})
