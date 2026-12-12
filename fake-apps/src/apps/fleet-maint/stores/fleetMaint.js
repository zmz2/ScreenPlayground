import { defineStore } from 'pinia'
import { FLEET_NAV_ITEMS, FLEET_PRIORITY_LEVELS, FLEET_SCORE_BANDS, FLEET_STATUS_FLOW, FLEET_TASK_TYPES } from '@/apps/fleet-maint/constants'
import {
  advanceDowntimeCase,
  createMaintenanceTask,
  createTaskFromPart,
  fetchFleetWorkspace,
  markTaskComplete,
  retreatDowntimeCase,
} from '@/apps/fleet-maint/services/mockApi'
import { eventBus } from '@/shared/controller'

function clone (value) {
  return JSON.parse(JSON.stringify(value ?? null))
}

function matchesSearch (text, search) {
  if (!search) {
    return true
  }
  return String(text || '').toLowerCase().includes(String(search || '').trim().toLowerCase())
}

function vehicleTone (score = 0) {
  const band = [...FLEET_SCORE_BANDS].find(item => score >= item.min) || FLEET_SCORE_BANDS.at(-1)
  return band?.tone || 'blue'
}

function collectFleetMaintState (store) {
  return {
    loaded: store.loaded,
    search: store.search,
    selectedVehicleId: store.selectedVehicleId,
    selectedPartId: store.selectedPartId,
    selectedDowntimeId: store.selectedDowntimeId,
    selectedVehicleScore: store.selectedVehicle?.score || 0,
    selectedPartRemainingPercent: store.selectedPart?.remainingPercent || 0,
    selectedDowntimeStatus: store.selectedDowntime?.status || '',
    openTasks: store.openTasks.length,
    urgentParts: store.urgentParts.length,
    activeDowntime: store.dashboardStats.activeDowntime,
    lastActionText: store.lastActionText,
    workspaceUpdatedAt: store.workspaceUpdatedAt,
    contextStack: store.contextStack.map(c => ({ type: c.type, label: c.label, fromPath: c.fromPath })),
  }
}

function defaultWizardDraft (store, seed = {}) {
  const vehicle = store.vehicles.find(item => item.id === seed.vehicleId) || store.vehicles[0] || null
  const scheduleDate = seed.scheduledDate || new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().slice(0, 10)
  return {
    vehicleId: seed.vehicleId || vehicle?.id || '',
    taskType: seed.taskType || 'Level 1 Maintenance',
    title: seed.title || '',
    priority: seed.priority || 'Medium',
    scheduledDate: scheduleDate,
    window: seed.window || '09:00-11:30',
    assignee: seed.assignee || 'Maintenance Team 1',
    note: seed.note || vehicle?.summary || '',
    partId: seed.partId || '',
    source: seed.source || 'Manual Creation',
  }
}

export const useFleetMaintStore = defineStore('fleet-maint', {
  state: () => ({
    loading: false,
    error: '',
    loaded: false,
    search: '',
    vehicles: [],
    tasks: [],
    downtimeCases: [],
    parts: [],
    lastActionText: '',
    selectedVehicleId: '',
    selectedPartId: '',
    selectedDowntimeId: '',
    // Persistent context across navigations (elder UX)
    contextStack: [], // [{ type: 'vehicle'|'part'|'downtime', id, label, fromPath }]
    wizardOpen: false,
    wizardStep: 1,
    wizardBusy: false,
    wizardDraft: defaultWizardDraft({ vehicles: [] }),
    workspaceUpdatedAt: '',
    // Newbie onboarding state
    onboardingDone: true,
    // Fixed status bar context (elder)
    statusBar: { label: 'Fleet Maintenance Hub', sub: '0 vehicles total' },
  }),
  getters: {
    navItems: () => FLEET_NAV_ITEMS,
    taskTypes: () => FLEET_TASK_TYPES,
    priorityLevels: () => FLEET_PRIORITY_LEVELS,
    statusFlow: () => FLEET_STATUS_FLOW,
    scoreBands: () => FLEET_SCORE_BANDS,
    selectedVehicle: state => state.vehicles.find(item => item.id === state.selectedVehicleId) || state.vehicles[0] || null,
    selectedPart: state => state.parts.find(item => item.id === state.selectedPartId) || state.parts[0] || null,
    selectedDowntime: state => state.downtimeCases.find(item => item.id === state.selectedDowntimeId) || state.downtimeCases[0] || null,
    filteredVehicles (state) {
      return state.vehicles.filter(vehicle => {
        return [
          vehicle.name,
          vehicle.plate,
          vehicle.type,
          vehicle.depot,
          vehicle.status,
          ...(vehicle.tags || []),
        ].some(field => matchesSearch(field, state.search))
      })
    },
    filteredTasks (state) {
      return state.tasks.filter(task => {
        return [
          task.title,
          task.vehicleName,
          task.type,
          task.status,
          task.assignee,
        ].some(field => matchesSearch(field, state.search))
      })
    },
    filteredParts (state) {
      return state.parts.filter(part => {
        return [
          part.name,
          part.vehicleName,
          part.category,
          part.warnLevel,
        ].some(field => matchesSearch(field, state.search))
      })
    },
    filteredDowntimeCases (state) {
      return state.downtimeCases.filter(item => {
        return [
          item.vehicleName,
          item.issue,
          item.status,
          item.assignee,
        ].some(field => matchesSearch(field, state.search))
      })
    },
    dashboardStats (state) {
      const totalVehicles = state.vehicles.length
      const averageScore = totalVehicles
        ? Math.round(state.vehicles.reduce((sum, item) => sum + Number(item.score || 0), 0) / totalVehicles)
        : 0
      const attentionVehicles = state.vehicles.filter(item => Number(item.score || 0) < 70).length
      const urgentParts = state.parts.filter(item => Number(item.remainingPercent || 0) <= 25).length
      const activeDowntime = state.downtimeCases.filter(item => item.status !== 'Restored').length
      const openTasks = state.tasks.filter(item => item.status !== 'Completed').length
      const nextTask = [...state.tasks]
        .filter(item => item.status !== 'Completed')
        .sort((a, b) => String(a.scheduleDate || '').localeCompare(String(b.scheduleDate || '')))
        [0] || null

      return {
        totalVehicles,
        averageScore,
        attentionVehicles,
        urgentParts,
        activeDowntime,
        openTasks,
        nextTask,
      }
    },
    scoreTone: () => score => vehicleTone(score),
    upcomingTasks (state) {
      return [...state.tasks]
        .filter(task => task.status !== 'Completed')
        .sort((a, b) => String(a.scheduleDate || '').localeCompare(String(b.scheduleDate || '')))
    },
    openTasks (state) {
      return state.tasks.filter(task => task.status !== 'Completed')
    },
    urgentParts (state) {
      return [...state.parts]
        .filter(part => Number(part.remainingPercent || 0) <= 35)
        .sort((a, b) => Number(a.remainingPercent || 0) - Number(b.remainingPercent || 0))
    },
  },
  actions: {
    async ensureWorkspace () {
      if (this.loaded) {
        return
      }
      this.loading = true
      this.error = ''
      try {
        const snapshot = await fetchFleetWorkspace()
        this.vehicles = snapshot.vehicles || []
        this.tasks = snapshot.tasks || []
        this.downtimeCases = snapshot.downtimeCases || []
        this.parts = snapshot.parts || []
        this.lastActionText = snapshot.lastActionText || ''
        this.workspaceUpdatedAt = snapshot.updatedAt || ''
        // Do not auto-select to avoid zero-threshold tasks
        this.selectedVehicleId = this.selectedVehicleId || ''
        this.selectedPartId = this.selectedPartId || ''
        this.selectedDowntimeId = this.selectedDowntimeId || ''
        this.loaded = true
        eventBus.emit('apps:fleet-maint:view_home', {
          route: '/apps/fleet-maint',
          openTasks: this.openTasks.length,
          activeDowntime: this.dashboardStats.activeDowntime,
        })
      } catch (error) {
        this.error = error.message || 'Failed to load maintenance workspace'
      } finally {
        this.loading = false
      }
    },
    setSearch (value) {
      this.search = value
      eventBus.emit('apps:fleet-maint:set_search', {
        search: this.search,
        matchedVehicles: this.filteredVehicles.length,
      })
    },
    selectVehicle (vehicleId) {
      this.selectedVehicleId = vehicleId
      eventBus.emit('apps:fleet-maint:select_vehicle', {
        vehicleId,
        score: this.selectedVehicle?.score || 0,
      })
    },
    selectPart (partId) {
      this.selectedPartId = partId
      eventBus.emit('apps:fleet-maint:select_part', {
        partId,
        remainingPercent: this.selectedPart?.remainingPercent || 0,
      })
    },
    selectDowntime (caseId) {
      this.selectedDowntimeId = caseId
      eventBus.emit('apps:fleet-maint:select_downtime', {
        caseId,
        status: this.selectedDowntime?.status || '',
      })
    },
    pushContext ({ type, id, label, fromPath }) {
      // Elder UX: maintain navigation context stack
      const existing = this.contextStack.findIndex(c => c.type === type)
      if (existing !== -1) {
        this.contextStack.splice(existing, 1)
      }
      this.contextStack.push({ type, id, label, fromPath, ts: Date.now() })
      if (this.contextStack.length > 6) {
        this.contextStack.shift()
      }
      // Update fixed status bar (elder UX)
      this.updateStatusBar()
    },
    updateStatusBar () {
      const stats = this.dashboardStats
      if (this.contextStack.length > 0) {
        const last = this.contextStack.at(-1)
        this.statusBar = { label: last.label, sub: `From ${last.fromPath}` }
      } else {
        this.statusBar = {
          label: 'Fleet Maintenance Hub',
          sub: `${stats.totalVehicles} vehicles · ${stats.openTasks} pending · ${stats.activeDowntime} downtime`,
        }
      }
    },
    popContext (type) {
      const idx = this.contextStack.findIndex(c => c.type === type)
      if (idx !== -1) {
        this.contextStack.splice(idx, 1)
      }
    },
    getLastContext (type) {
      return this.contextStack.findLast(c => c.type !== type) || null
    },
    openWizard (seed = {}) {
      this.wizardDraft = defaultWizardDraft(this, seed)
      this.wizardStep = seed.step || 1
      this.wizardOpen = true
      eventBus.emit('apps:fleet-maint:open_wizard', {
        vehicleId: this.wizardDraft.vehicleId,
        taskType: this.wizardDraft.taskType,
      })
    },
    closeWizard () {
      this.wizardOpen = false
      this.wizardStep = 1
      this.wizardBusy = false
    },
    markOnboardingDone () {
      this.onboardingDone = true
    },
    nextWizardStep () {
      this.wizardStep = Math.min(3, this.wizardStep + 1)
    },
    prevWizardStep () {
      this.wizardStep = Math.max(1, this.wizardStep - 1)
    },
    patchWizardDraft (patch = {}) {
      this.wizardDraft = { ...this.wizardDraft, ...clone(patch) }
    },
    async submitWizard () {
      const timer = submitWizardTimers.get(this.$id)
      if (timer) {
        return
      }
      const timeoutId = setTimeout(() => {
        submitWizardTimers.delete(this.$id)
      }, 800)
      submitWizardTimers.set(this.$id, timeoutId)
      this.wizardBusy = true
      this.error = ''
      try {
        const task = await createMaintenanceTask(this.wizardDraft)
        this.tasks = [task, ...this.tasks]
        if (task.partId) {
          const part = this.parts.find(item => item.id === task.partId)
          if (part) {
            part.linkedTaskId = task.id
          }
        }
        this.lastActionText = `Task "${task.title}" created.`
        this.closeWizard()
        eventBus.emit('apps:fleet-maint:submit_wizard', {
          taskId: task.id,
          vehicleId: task.vehicleId,
          taskType: task.type,
        })
        return task
      } catch (error) {
        this.error = error.message || 'Failed to create task'
        throw error
      } finally {
        this.wizardBusy = false
      }
    },
    async createTaskFromPart (partId, overrides = {}) {
      const timer = createTaskPartTimers.get(this.$id)
      if (timer) {
        return
      }
      const timeoutId = setTimeout(() => {
        createTaskPartTimers.delete(this.$id)
      }, 800)
      createTaskPartTimers.set(this.$id, timeoutId)
      this.error = ''
      try {
        const task = await createTaskFromPart(partId, overrides)
        this.tasks = [task, ...this.tasks]
        const part = this.parts.find(item => item.id === partId)
        if (part) {
          part.linkedTaskId = task.id
          part.remainingPercent = Math.max(8, Number(part.remainingPercent || 0) - 2)
        }
        this.lastActionText = `Task "${task.title}" generated from parts alert.`
        eventBus.emit('apps:fleet-maint:create_task_from_part', {
          partId,
          taskId: task.id,
          taskType: task.type,
        })
        return task
      } catch (error) {
        this.error = error.message || 'Failed to create parts task'
        throw error
      }
    },
    async advanceDowntime (caseId) {
      const timer = advanceDowntimeTimers.get(this.$id)
      if (timer) {
        return
      }
      const timeoutId = setTimeout(() => {
        advanceDowntimeTimers.delete(this.$id)
      }, 800)
      advanceDowntimeTimers.set(this.$id, timeoutId)
      this.error = ''
      try {
        const updated = await advanceDowntimeCase(caseId)
        const index = this.downtimeCases.findIndex(item => item.id === caseId)
        if (index !== -1) {
          this.downtimeCases.splice(index, 1, updated)
        }
        this.lastActionText = `Downtime case updated to "${updated.status}".`
        eventBus.emit('apps:fleet-maint:advance_downtime', {
          caseId,
          status: updated.status,
        })
        return updated
      } catch (error) {
        this.error = error.message || 'Failed to advance downtime process'
        throw error
      }
    },
    async retreatDowntime (caseId) {
      const timer = retreatDowntimeTimers.get(this.$id)
      if (timer) {
        return
      }
      const timeoutId = setTimeout(() => {
        retreatDowntimeTimers.delete(this.$id)
      }, 800)
      retreatDowntimeTimers.set(this.$id, timeoutId)
      this.error = ''
      try {
        const updated = await retreatDowntimeCase(caseId)
        const index = this.downtimeCases.findIndex(item => item.id === caseId)
        if (index !== -1) {
          this.downtimeCases.splice(index, 1, updated)
        }
        this.lastActionText = `Downtime case reverted to "${updated.status}".`
        eventBus.emit('apps:fleet-maint:retreat_downtime', {
          caseId,
          status: updated.status,
        })
        return updated
      } catch (error) {
        this.error = error.message || 'Failed to revert downtime process'
        throw error
      }
    },
    async completeTask (taskId) {
      const timer = completeTaskTimers.get(this.$id)
      if (timer) {
        return
      }
      const timeoutId = setTimeout(() => {
        completeTaskTimers.delete(this.$id)
      }, 800)
      completeTaskTimers.set(this.$id, timeoutId)
      this.error = ''
      try {
        const updated = await markTaskComplete(taskId)
        const index = this.tasks.findIndex(item => item.id === taskId)
        if (index !== -1) {
          this.tasks.splice(index, 1, updated)
        }
        this.lastActionText = `Task "${updated.title}" completed.`
        eventBus.emit('apps:fleet-maint:complete_task', {
          taskId,
          status: updated.status,
        })
        return updated
      } catch (error) {
        this.error = error.message || 'Failed to complete task'
        throw error
      }
    },
    viewVehicles () {
      eventBus.emit('apps:fleet-maint:view_vehicles', { target: 'vehicles' })
    },
    onboardVehicle () {
      eventBus.emit('apps:fleet-maint:onboard_vehicle', {})
    },
  },
})

let submitWizardTimers = new Map()
let createTaskPartTimers = new Map()
let advanceDowntimeTimers = new Map()
let retreatDowntimeTimers = new Map()
let completeTaskTimers = new Map()

eventBus.on('controller:collect', ({ app }) => {
  if (app !== 'fleet-maint') {
    return
  }
  const store = useFleetMaintStore()
  eventBus.emit('task:collected', {
    app: 'fleet-maint',
    state: collectFleetMaintState(store),
  })
})
