import { defineStore } from 'pinia'
import {
  addNewWorkout,
  fetchWorkoutPlans,
  persistWorkoutSnapshot,
  resetIronforgeMockSession,
  updateWorkoutConfig,
} from '@/apps/ironforge/services/mockApi'
import { eventBus } from '@/shared/controller'
import { createSessionRng, pickByRng, randomInt, shuffleByRng } from '@/shared/utils/sessionRandom'

const sessionRng = createSessionRng()
let restTicker = null
let completeSetTimer = null
let resetTodayTimer = null

// localStorage keys for training context persistence
const CTX_STORAGE_KEY = 'ironforge_training_ctx_v2'
const CTX_DATE_KEY = 'ironforge_training_ctx_date'

function clearRestTicker () {
  if (restTicker) {
    clearInterval(restTicker)
    restTicker = null
  }
}

// Save training context to localStorage (elder angle: preserve multi-step context)
function saveTrainingContext (state = {}) {
  try {
    const today = new Date().toISOString().slice(0, 10)
    localStorage.setItem(CTX_DATE_KEY, today)
    const ctx = {
      workoutId: String(state.session?.workoutId || ''),
      weight: Number(state.session?.weight || 0),
      reps: Number(state.session?.reps || 5),
      setGoal: Number(state.session?.setGoal || 5),
      completedSets: Number(state.session?.completedSets || 0),
      restDurationSec: Number(state.session?.restDurationSec || 90),
      workoutIds: Array.isArray(state.workouts) ? state.workouts.map(w => w.id) : [],
    }
    localStorage.setItem(CTX_STORAGE_KEY, JSON.stringify(ctx))
  } catch {
    // localStorage not available
  }
}

// Load training context from localStorage (elder angle: restore previous context)
function loadTrainingContext () {
  try {
    const today = new Date().toISOString().slice(0, 10)
    const savedDate = localStorage.getItem(CTX_DATE_KEY)
    if (savedDate !== today) {
      // Different day, clear stale context
      localStorage.removeItem(CTX_STORAGE_KEY)
      localStorage.removeItem(CTX_DATE_KEY)
      return null
    }
    const raw = localStorage.getItem(CTX_STORAGE_KEY)
    if (!raw) {
      return null
    }
    return JSON.parse(raw)
  } catch {
    return null
  }
}

function defaultSessionState () {
  return {
    workoutId: '',
    weight: 0,
    reps: 5,
    setGoal: 5,
    completedSets: 0,
    restDurationSec: 90,
    restSeconds: 0,
    restActive: false,
    lastCompletedAt: 0,
  }
}

function cloneState (value) {
  try {
    return JSON.parse(JSON.stringify(value ?? null))
  } catch {
    return null
  }
}

function makeHistoryId (prefix = 'history') {
  return `${prefix}-${Date.now()}-${randomInt(0, 0xFF_FF_FF, sessionRng).toString(16).slice(2, 8)}`
}

function summarizeSnapshot (storeState = {}) {
  const workouts = Array.isArray(storeState.workouts) ? storeState.workouts : []
  const totalTodaySets = workouts.reduce((sum, item) => sum + Number(item.todaySets || 0), 0)
  const totalVolume = workouts.reduce((sum, item) => {
    const latestWeight = Number(item.lastLoggedWeight || item.defaultWeight || 0)
    const reps = Number(item.targetReps || 0)
    const sets = Number(item.todaySets || 0)
    return sum + latestWeight * reps * sets
  }, 0)
  const topPersonalBest = workouts.reduce((best, item) => Math.max(best, Number(item.personalBest || 0)), 0)
  const workoutId = String(storeState.session?.workoutId || '')
  const activeWorkout = workouts.find(item => item.id === workoutId) || workouts[0] || null
  return {
    totalTodaySets,
    totalVolume: Math.round(totalVolume),
    topPersonalBest,
    activeWorkoutId: activeWorkout?.id || '',
    activeWorkoutName: activeWorkout?.name || 'Training',
    sessionWeight: Number(storeState.session?.weight || 0),
    sessionReps: Number(storeState.session?.reps || 0),
    sessionCompletedSets: Number(storeState.session?.completedSets || 0),
  }
}

function buildActionSnapshot (store, reason = 'manual', label = 'Training Record') {
  const state = {
    workouts: cloneState(store.workouts) || [],
    session: cloneState(store.session) || defaultSessionState(),
    sessionLogs: cloneState(store.sessionLogs) || [],
    snapshotTag: String(store.snapshotTag || ''),
    dayLabel: String(store.dayLabel || ''),
    dashboardViewCount: Number(store.dashboardViewCount || 0),
    loggerViewCount: Number(store.loggerViewCount || 0),
    statsViewCount: Number(store.statsViewCount || 0),
    historyViewCount: Number(store.historyViewCount || 0),
  }

  return {
    id: makeHistoryId(),
    reason,
    label,
    at: Date.now(),
    summary: summarizeSnapshot(state),
    state,
  }
}

function applyActionSnapshot (store, snapshotState = {}) {
  clearRestTicker()
  store.workouts = Array.isArray(snapshotState.workouts) ? cloneState(snapshotState.workouts) || [] : []
  store.session = {
    ...defaultSessionState(),
    ...cloneState(snapshotState.session),
  }
  store.sessionLogs = Array.isArray(snapshotState.sessionLogs) ? cloneState(snapshotState.sessionLogs) || [] : []
  store.snapshotTag = String(snapshotState.snapshotTag || '')
  store.dayLabel = String(snapshotState.dayLabel || store.dayLabel || '')
  store.dashboardViewCount = Number(snapshotState.dashboardViewCount || 0)
  store.loggerViewCount = Number(snapshotState.loggerViewCount || 0)
  store.statsViewCount = Number(snapshotState.statsViewCount || 0)
  store.historyViewCount = Number(snapshotState.historyViewCount || 0)
}

function resumeRestTicker (store) {
  clearRestTicker()
  if (!store.session.restActive || Number(store.session.restSeconds || 0) <= 0) {
    store.session.restActive = false
    store.session.restSeconds = 0
    return
  }

  restTicker = setInterval(() => {
    if (!store.session.restActive) {
      return
    }
    const next = Math.max(0, Number(store.session.restSeconds || 0) - 1)
    store.session.restSeconds = next
    if (next <= 0) {
      clearRestTicker()
      store.session.restActive = false
      eventBus.emit('apps:ironforge:rest_finished', {
        workoutId: store.session.workoutId,
      })
    }
  }, 1000)
}

export const useIronforgeStore = defineStore('ironforge-app', {
  state: () => ({
    sessionActive: false,
    ready: false,
    loading: false,
    error: '',
    validationMessage: '',
    dayLabel: new Date().toLocaleDateString('en-US', { weekday: 'long' }),
    snapshotTag: '',
    workouts: [],
    session: defaultSessionState(),
    sessionLogs: [],
    actionHistory: [],
    restoredCount: 0,
    dashboardViewCount: 0,
    loggerViewCount: 0,
    statsViewCount: 0,
    historyViewCount: 0,
  }),
  getters: {
    activeWorkout (state) {
      return state.workouts.find(item => item.id === state.session.workoutId) || null
    },
    totalTodaySets (state) {
      return state.workouts.reduce((sum, item) => sum + Number(item.todaySets || 0), 0)
    },
    workoutsCompletedToday (state) {
      return state.workouts.filter(item => Number(item.todaySets || 0) >= Number(item.targetSets || 0)).length
    },
    totalVolume (state) {
      return state.workouts.reduce((sum, item) => {
        const latestWeight = Number(item.lastLoggedWeight || item.defaultWeight || 0)
        const reps = Number(item.targetReps || 0)
        const sets = Number(item.todaySets || 0)
        return sum + latestWeight * reps * sets
      }, 0)
    },
    topPersonalBest (state) {
      return state.workouts.reduce((best, item) => Math.max(best, Number(item.personalBest || 0)), 0)
    },
    completionRate () {
      const targetSets = this.workouts.reduce((sum, item) => sum + Number(item.targetSets || 0), 0)
      if (!targetSets) {
        return 0
      }
      return Math.min(100, Math.round((this.totalTodaySets / targetSets) * 100))
    },
    nextWorkout (state) {
      const activeId = String(state.session.workoutId || '')
      const active = state.workouts.find(item => item.id === activeId)
      if (active && Number(active.todaySets || 0) < Number(active.targetSets || 0)) {
        return active
      }
      return state.workouts.find(item => Number(item.todaySets || 0) < Number(item.targetSets || 0)) || state.workouts[0] || null
    },
    nextSuggestion () {
      const workout = this.nextWorkout
      if (!workout) {
        return 'No trainable projects currently. Return to project list and start again.'
      }
      const lastLogged = Number(workout.lastLoggedWeight || workout.defaultWeight || 0)
      const pb = Number(workout.personalBest || 0)
      const gap = pb - lastLogged
      if (Number(workout.todaySets || 0) === 0) {
        return `Start with ${workout.name} first. Warm up with ${lastLogged} kg for one set, then decide whether to push for heavier weight.`
      }
      if (gap <= 2.5) {
        return `${workout.name} is close to personal record. Try +2.5 kg for PR on the next set.`
      }
      if (Number(workout.todaySets || 0) >= Number(workout.targetSets || 0)) {
        return `${workout.name} has completed today's goal. Switch to the next item, or check overall progress in the stats page.`
      }
      return `${workout.name} needs ${Math.max(0, Number(workout.targetSets || 0) - Number(workout.todaySets || 0))} more sets. Keep going with ${Math.max(1, Number(workout.targetReps || 0))} reps.`
    },
    latestHistoryEntry (state) {
      return state.actionHistory[0] || null
    },
  },
  actions: {
    async bootstrap ({ force = false } = {}) {
      if (this.ready && !force) {
        return this.workouts
      }
      if (this.loading) {
        return this.workouts
      }
      this.loading = true
      this.error = ''
      try {
        const payload = await fetchWorkoutPlans()
        this.workouts = Array.isArray(payload?.workouts) ? payload.workouts : []
        this.snapshotTag = String(payload?.sessionTag || '')
        // Restore training context from localStorage (elder angle: preserve multi-step context)
        const savedCtx = loadTrainingContext()
        if (savedCtx && this.workouts.length > 0) {
          // Find the saved workout or fall back to first
          const savedWorkout = this.workouts.find(w => w.id === savedCtx.workoutId) || this.workouts[0]
          this.session = {
            ...defaultSessionState(),
            workoutId: savedWorkout.id,
            weight: savedCtx.weight || Number(savedWorkout.defaultWeight || 0),
            reps: savedCtx.reps || Number(savedWorkout.targetReps || 5),
            setGoal: savedCtx.setGoal || Number(savedWorkout.targetSets || 5),
            completedSets: Number(savedWorkout.todaySets || 0),
            restDurationSec: savedCtx.restDurationSec || 90,
          }
        } else if (this.workouts.length > 0) {
          const first = this.workouts[0]
          this.session = {
            ...defaultSessionState(),
            workoutId: first.id,
            weight: Number(first.defaultWeight || 0),
            reps: Number(first.targetReps || 5),
            setGoal: Number(first.targetSets || 5),
            completedSets: Number(first.todaySets || 0),
          }
        } else {
          this.session = defaultSessionState()
        }
        this.ready = true
      } catch {
        this.error = 'Failed to load training plan. Please try again later.'
      } finally {
        this.loading = false
      }
      return this.workouts
    },
    async startSession ({ force = false } = {}) {
      if (this.sessionActive && !force && this.ready && this.workouts.length > 0) {
        return this.workouts
      }
      resetIronforgeMockSession()
      clearRestTicker()
      this.ready = false
      this.error = ''
      this.validationMessage = ''
      this.snapshotTag = ''
      this.workouts = []
      this.session = defaultSessionState()
      this.sessionLogs = []
      this.actionHistory = []
      this.restoredCount = 0
      this.dashboardViewCount = 0
      this.loggerViewCount = 0
      this.statsViewCount = 0
      this.historyViewCount = 0
      await this.bootstrap({ force: true })
      this.sessionActive = true
      return this.workouts
    },
    endSession () {
      clearRestTicker()
      this.sessionActive = false
    },
    markDashboardViewed () {
      this.dashboardViewCount += 1
      eventBus.emit('apps:ironforge:view_dashboard', {
        count: this.dashboardViewCount,
        snapshotTag: this.snapshotTag,
      })
    },
    markLoggerViewed () {
      this.loggerViewCount += 1
      eventBus.emit('apps:ironforge:view_logger', {
        count: this.loggerViewCount,
        workoutId: this.session.workoutId,
      })
    },
    markStatsViewed () {
      this.statsViewCount += 1
      eventBus.emit('apps:ironforge:view_stats', {
        count: this.statsViewCount,
        snapshotTag: this.snapshotTag,
      })
    },
    markHistoryViewed () {
      this.historyViewCount += 1
      eventBus.emit('apps:ironforge:view_history', {
        count: this.historyViewCount,
        snapshots: this.actionHistory.length,
      })
      eventBus.emit('apps:ironforge:view_body_data', { target: 'body_data' })
    },
    captureSnapshot (reason = 'manual', label = 'Training Record') {
      const snapshot = buildActionSnapshot(this, reason, label)
      this.actionHistory = [snapshot, ...this.actionHistory].slice(0, 20)
      return snapshot
    },
    async restoreAction (snapshotId = '') {
      const snapshot = this.actionHistory.find(item => item.id === snapshotId) || this.actionHistory[0]
      if (!snapshot) {
        this.validationMessage = 'No restorable history found.'
        return false
      }
      applyActionSnapshot(this, snapshot.state)
      resumeRestTicker(this)
      this.restoredCount += 1
      this.validationMessage = `Switched to record: ${snapshot.label}`
      eventBus.emit('apps:ironforge:restore_action', {
        snapshotId: snapshot.id,
        label: snapshot.label,
        restoredCount: this.restoredCount,
      })
      await this.persistSnapshot()
      return true
    },
    async restoreLatestAction () {
      return this.restoreAction(this.actionHistory[0]?.id || '')
    },
    openLogger (workoutId = '') {
      const target = this.workouts.find(item => item.id === workoutId) || this.workouts[0]
      if (!target) {
        return false
      }
      if (target.id !== this.session.workoutId) {
        this.captureSnapshot('switch_workout', `Switch to ${target.name}`)
      }
      this.session.workoutId = target.id
      this.session.weight = Number(target.lastLoggedWeight || target.defaultWeight || 0)
      this.session.reps = Number(target.targetReps || 5)
      this.session.setGoal = Number(target.targetSets || 5)
      this.session.completedSets = Number(target.todaySets || 0)
      // Use workout's restDurationSec if available, otherwise use session default
      this.session.restDurationSec = Number(target.restDurationSec || this.session.restDurationSec || 90)
      this.session.restActive = false
      this.session.restSeconds = 0
      clearRestTicker()
      this.validationMessage = ''
      // Persist context for elder angle: restore on page reload
      saveTrainingContext(this.$state)
      eventBus.emit('apps:ironforge:open_logger', {
        workoutId: target.id,
      })
      return true
    },
    adjustWeight (delta = 0) {
      const step = Number(delta || 0)
      if (!step) {
        return this.session.weight
      }
      const next = Math.max(0, Math.min(500, Number(this.session.weight || 0) + step))
      if (next === this.session.weight) {
        return next
      }
      this.captureSnapshot('adjust_weight', `${this.activeWorkout?.name || 'Movement'} weight ${step > 0 ? '+' : ''}${step}`)
      this.session.weight = next
      this.validationMessage = `Training weight adjusted to ${next} kg.`
      // Persist context for elder angle
      saveTrainingContext(this.$state)
      eventBus.emit('apps:ironforge:adjust_weight', {
        workoutId: this.session.workoutId,
        delta: step,
        next,
      })
      return next
    },
    adjustReps (delta = 0) {
      const step = Number(delta || 0)
      if (!step) {
        return this.session.reps
      }
      const next = Math.max(1, Math.min(30, Number(this.session.reps || 0) + step))
      if (next === this.session.reps) {
        return next
      }
      this.captureSnapshot('adjust_reps', `${this.activeWorkout?.name || 'Movement'} reps ${step > 0 ? '+' : ''}${step}`)
      this.session.reps = next
      this.validationMessage = `Target reps adjusted to ${next}.`
      // Persist context for elder angle
      saveTrainingContext(this.$state)
      eventBus.emit('apps:ironforge:adjust_reps', {
        workoutId: this.session.workoutId,
        delta: step,
        next,
      })
      return next
    },
    async completeSet () {
      if (completeSetTimer) {
        return false
      }
      completeSetTimer = setTimeout(() => {
        completeSetTimer = null
      }, 800)
      const workout = this.workouts.find(item => item.id === this.session.workoutId)
      if (!workout) {
        return false
      }

      this.captureSnapshot('complete_set', `Recorded ${workout.name} set ${Number(this.session.completedSets || 0) + 1}`)

      const weight = Number(this.session.weight || 0)
      const reps = Number(this.session.reps || 0)
      const date = new Date().toISOString().slice(0, 10)
      const history = Array.isArray(workout.history) ? workout.history : []
      const latest = history.at(-1)

      if (latest && latest.date === date) {
        latest.totalSets = Number(latest.totalSets || 0) + 1
        latest.topWeight = Math.max(Number(latest.topWeight || 0), weight)
      } else {
        history.push({
          date,
          topWeight: weight,
          totalSets: 1,
        })
      }

      workout.history = history.slice(-14)
      workout.todaySets = Number(workout.todaySets || 0) + 1
      workout.lastLoggedWeight = weight
      this.session.completedSets = Number(workout.todaySets || 0)
      this.session.lastCompletedAt = Date.now()

      let newPr = false
      if (weight > Number(workout.personalBest || 0)) {
        workout.personalBest = weight
        newPr = true
      }

      const log = {
        id: makeHistoryId('log'),
        workoutId: workout.id,
        workoutName: workout.name,
        weight,
        reps,
        setIndex: this.session.completedSets,
        note: newPr ? 'New PR' : 'Set completed',
        at: Date.now(),
      }
      this.sessionLogs.unshift(log)
      this.sessionLogs = this.sessionLogs.slice(0, 30)
      this.validationMessage = newPr
        ? `${workout.name} set a new personal record, saved to training history.`
        : `${workout.name} set ${this.session.completedSets} completed.`

      eventBus.emit('apps:ironforge:complete_set', {
        workoutId: workout.id,
        setIndex: this.session.completedSets,
        weight,
        reps,
      })

      if (newPr) {
        eventBus.emit('apps:ironforge:new_pr', {
          workoutId: workout.id,
          personalBest: workout.personalBest,
        })
      }

      await this.persistSnapshot()
      // Persist context for elder angle after completing a set
      saveTrainingContext(this.$state)
      this.startRest(this.session.restDurationSec)
      return true
    },
    startRest (seconds = 90) {
      const total = Math.max(10, Number(seconds || 0))
      clearRestTicker()
      this.session.restDurationSec = total
      this.session.restSeconds = total
      this.session.restActive = true
      eventBus.emit('apps:ironforge:start_rest', {
        workoutId: this.session.workoutId,
        duration: total,
      })
      resumeRestTicker(this)
    },
    skipRest () {
      if (!this.session.restActive) {
        return false
      }
      this.captureSnapshot('skip_rest', `Skip rest countdown for ${this.activeWorkout?.name || 'current movement'}`)
      clearRestTicker()
      this.session.restActive = false
      this.session.restSeconds = 0
      this.validationMessage = 'Rest countdown skipped.'
      // Persist context for elder angle
      saveTrainingContext(this.$state)
      eventBus.emit('apps:ironforge:skip_rest', {
        workoutId: this.session.workoutId,
      })
      return true
    },
    setRestDuration (seconds = 90) {
      const next = Math.max(30, Math.min(240, Number(seconds || 90)))
      if (next === this.session.restDurationSec) {
        return next
      }
      this.captureSnapshot('set_rest_duration', `Change rest duration to ${next} seconds`)
      this.session.restDurationSec = next
      this.validationMessage = `Default rest duration updated to ${next} seconds.`
      // Persist context for elder angle
      saveTrainingContext(this.$state)
      eventBus.emit('apps:ironforge:set_rest_duration', {
        duration: next,
      })
      return next
    },
    async resetToday () {
      if (resetTodayTimer) {
        return
      }
      resetTodayTimer = setTimeout(() => {
        resetTodayTimer = null
      }, 800)
      this.captureSnapshot('reset_today', 'Clear today\'s training progress')
      this.workouts = this.workouts.map(item => ({
        ...item,
        todaySets: 0,
      }))
      this.session = {
        ...this.session,
        completedSets: 0,
        lastCompletedAt: 0,
        restActive: false,
        restSeconds: 0,
      }
      this.sessionLogs = []
      clearRestTicker()
      this.validationMessage = 'Today\'s training progress cleared.'
      eventBus.emit('apps:ironforge:reset_today', {
        workouts: this.workouts.length,
      })
      await this.persistSnapshot()
    },
    async updateWorkout (workoutId, config) {
      const workout = this.workouts.find(item => item.id === workoutId)
      if (!workout) {
        this.validationMessage = 'Project does not exist'
        return false
      }
      // Logic validation
      if (config.personalBest !== undefined && config.defaultWeight !== undefined && Number(config.personalBest) < Number(config.defaultWeight)) {
        this.validationMessage = 'Personal best should not be less than default weight'
        return false
      }
      await updateWorkoutConfig(workoutId, config)
      Object.assign(workout, {
        ...workout,
        ...config,
      })
      if (config.restDurationSec) {
        this.session.restDurationSec = Number(config.restDurationSec)
      }
      this.validationMessage = `${workout.name} configuration updated`
      eventBus.emit('apps:ironforge:update_workout', {
        workoutId,
        config,
      })
      await this.persistSnapshot()
      return true
    },
    async addWorkout (workoutData) {
      const newWorkout = await addNewWorkout(workoutData)
      this.workouts.push(newWorkout)
      this.validationMessage = `New project created: ${newWorkout.name}`
      eventBus.emit('apps:ironforge:add_workout', {
        workout: newWorkout,
      })
      await this.persistSnapshot()
      return newWorkout
    },
    async persistSnapshot () {
      try {
        await persistWorkoutSnapshot(this.workouts)
      } catch {
        this.error = 'Save failed. Please check network and try again.'
        setTimeout(() => {
          this.error = ''
        }, 4000)
      }
    },
  },
})

eventBus.on('controller:collect', ({ app }) => {
  if (app !== 'ironforge') {
    return
  }
  const store = useIronforgeStore()
  eventBus.emit('task:collected', {
    app: 'ironforge',
    state: {
      snapshotTag: store.snapshotTag,
      workoutCount: store.workouts.length,
      activeWorkoutId: store.session.workoutId,
      totalTodaySets: store.totalTodaySets,
      completedWorkoutCount: store.workoutsCompletedToday,
      totalVolume: store.totalVolume,
      topPersonalBest: store.topPersonalBest,
      sessionWeight: Number(store.session.weight || 0),
      sessionReps: Number(store.session.reps || 0),
      restActive: !!store.session.restActive,
      restSeconds: Number(store.session.restSeconds || 0),
      restDurationSec: Number(store.session.restDurationSec || 0),
      sessionLogCount: store.sessionLogs.length,
      actionHistoryCount: store.actionHistory.length,
      restoredCount: store.restoredCount,
      dashboardViewCount: store.dashboardViewCount,
      loggerViewCount: store.loggerViewCount,
      statsViewCount: store.statsViewCount,
      historyViewCount: store.historyViewCount,
    },
  })
})
