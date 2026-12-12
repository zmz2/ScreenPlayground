import { defineStore } from 'pinia'
import { createAgriTwinScenario, fetchAgriTwinState, persistAgriTwinState } from '@/apps/agri-twin/services/mockApi'
import { registerAgriTwinTasks } from '@/apps/agri-twin/services/tasks'
import { eventBus, RLController } from '@/shared/controller'
import { createSessionRng, pickByRng, randomInt, shuffleByRng } from '@/shared/utils/sessionRandom'

const sessionRng = createSessionRng()
registerAgriTwinTasks(RLController)

function clamp (value, min, max) {
  return Math.max(min, Math.min(max, Number(value || 0)))
}

function toNum (value, fallback = 0) {
  const n = Number(value)
  return Number.isFinite(n) ? n : fallback
}

function scoreValveForPlot (valve, plot) {
  const moisture = toNum(plot?.soil?.moisture, 32)
  const stress = toNum(plot?.canopy?.stress, 40)
  const conf = toNum(valve?.suggestion?.confidence, 0.5)
  const mm = toNum(valve?.suggestion?.targetMm, 12)
  return (100 - moisture) * 0.55 + stress * 0.25 + conf * 32 + mm * 0.6
}

function computeFarmKpis (plots = []) {
  if (plots.length === 0) {
    return { avgMoisture: 0, avgVigor: 0, avgStress: 0, highRiskPestCount: 0, avgHealthScore: 0 }
  }
  const sum = plots.reduce(
    (acc, p) => {
      acc.moisture += toNum(p?.soil?.moisture, 0)
      acc.vigor += toNum(p?.canopy?.vigor, 0)
      acc.stress += toNum(p?.canopy?.stress, 0)
      acc.highRisk += toNum(p?.pest?.risk, 0) >= 70 ? 1 : 0
      // Health score: weighted combo of vigor, inverse stress, inverse pest risk
      const vigorScore = toNum(p?.canopy?.vigor, 50) / 100
      const stressScore = 1 - toNum(p?.canopy?.stress, 50) / 100
      const pestScore = 1 - toNum(p?.pest?.risk, 0) / 100
      acc.health += (vigorScore * 0.4 + stressScore * 0.35 + pestScore * 0.25)
      return acc
    },
    { moisture: 0, vigor: 0, stress: 0, highRisk: 0, health: 0 },
  )
  return {
    avgMoisture: Math.round(sum.moisture / plots.length),
    avgVigor: Math.round(sum.vigor / plots.length),
    avgStress: Math.round(sum.stress / plots.length),
    highRiskPestCount: sum.highRisk,
    avgHealthScore: Math.round(sum.health / plots.length * 100),
  }
}

function computeYieldScenarioSeries (baseline = [], whatIf = {}) {
  const irrigationBoost = clamp(toNum(whatIf.irrigationBoost, 0), -1, 1)
  const nutritionBoost = clamp(toNum(whatIf.nutritionBoost, 0), -1, 1)
  const pestPressure = clamp(toNum(whatIf.pestPressure, 0), 0, 1)
  const plantingDensity = clamp(toNum(whatIf.plantingDensity, 0), -0.4, 0.4)

  const irrigationFactor = 1 + irrigationBoost * 0.12
  const nutritionFactor = 1 + nutritionBoost * 0.12
  const pestFactor = 1 - pestPressure * 0.18
  const densityFactor = 1 + plantingDensity * 0.08 - Math.max(0, plantingDensity - 0.2) * 0.12

  const totalFactor = clamp(irrigationFactor * nutritionFactor * pestFactor * densityFactor, 0.72, 1.32)

  return baseline.map(point => ({
    ...point,
    value: Math.round(toNum(point.value, 0) * totalFactor),
    factor: totalFactor,
  }))
}

function getAdjacentPlots (plotId, plots) {
  // Adjacency based on valveId overlap or index proximity
  const plot = plots.find(p => p.id === plotId)
  if (!plot) {
    return []
  }
  const plotValves = plot?.irrigation?.valveIds || []
  return plots.filter(p => {
    if (p.id === plotId) {
      return false
    }
    const otherValves = p?.irrigation?.valveIds || []
    return plotValves.some(v => otherValves.includes(v))
  })
}

function collectAgriTwinState (store) {
  return {
    route: '/apps/agri-twin',
    meta: {
      farmName: store.meta?.farmName || 'Farm Digital Twin',
      seasonLabel: store.meta?.seasonLabel || '',
      lastSyncAt: store.meta?.lastSyncAt || '',
    },
    selectedPlotId: store.ui?.selectedPlotId || '',
    selectedPestAlertId: store.ui?.selectedPestAlertId || '',
    selectedTaskId: store.ui?.selectedTaskId || '',
    farmKpis: store.farmKpis,
    selectedPlot: store.selectedPlot
      ? {
          id: store.selectedPlot.id,
          name: store.selectedPlot.name,
          moisture: toNum(store.selectedPlot?.soil?.moisture, 0),
          stress: toNum(store.selectedPlot?.canopy?.stress, 0),
          vigor: toNum(store.selectedPlot?.canopy?.vigor, 0),
        }
      : null,
    selectedPestAlert: store.selectedPestAlert
      ? {
          id: store.selectedPestAlert.id,
          plotId: store.selectedPestAlert.plotId,
          risk: toNum(store.selectedPestAlert.risk, 0),
          status: store.selectedPestAlert.status || '',
        }
      : null,
    selectedTask: store.selectedTask
      ? {
          id: store.selectedTask.id,
          status: store.selectedTask.status || '',
          priority: store.selectedTask.priority || '',
        }
      : null,
    openTaskCount: store.openTasks.length,
    activePestAlertCount: store.activePestAlerts.length,
    whatIf: {
      irrigationBoost: toNum(store.yield?.whatIf?.irrigationBoost, 0),
      nutritionBoost: toNum(store.yield?.whatIf?.nutritionBoost, 0),
      pestPressure: toNum(store.yield?.whatIf?.pestPressure, 0),
      plantingDensity: toNum(store.yield?.whatIf?.plantingDensity, 0),
    },
    selectedPlotIds: store.ui?.selectedPlotIds || [],
    timelineOffset: store.ui?.timelineOffset || 0,
    globalMode: store.ui?.globalMode || 'observe',
    collectedAt: Date.now(),
  }
}

export const useAgriTwinStore = defineStore('agri-twin-app', {
  state: () => ({
    ready: false,
    loading: false,
    error: '',
    meta: {
      farmName: 'Farm Digital Twin',
      seasonLabel: '',
      lastSyncAt: '',
    },
    ui: {
      selectedPlotId: '',
      selectedPlotIds: [],
      selectedPestAlertId: '',
      selectedTaskId: '',
      leftPanelCollapsed: false,
      rightPanelCollapsed: false,
      leftPanelWidth: 320,
      rightPanelWidth: 360,
      globalMode: 'observe',
      timelineOffset: 0,
      showBatchToolbar: false,
    },
    plots: [],
    irrigation: {
      zones: [],
      valves: [],
      lastPlanAt: '',
    },
    pest: {
      heatPoints: [],
      alerts: [],
      lastRadarAt: '',
    },
    dispatch: {
      resources: {
        crews: [],
        drones: [],
        machines: [],
      },
      tasks: [],
    },
    yield: {
      baseline: [],
      whatIf: {
        irrigationBoost: 0,
        nutritionBoost: 0,
        pestPressure: 0,
        plantingDensity: 0,
      },
      lastRunAt: '',
      savedScenarios: [],
    },
    actionLog: [],
    scenarioStack: [],
    viewedValveDetails: false,
  }),
  getters: {
    selectedPlot (state) {
      return state.plots.find(p => p.id === state.ui.selectedPlotId) || state.plots[0] || null
    },
    selectedPestAlert (state) {
      return state.pest.alerts.find(a => a.id === state.ui.selectedPestAlertId) || state.pest.alerts[0] || null
    },
    selectedTask (state) {
      return state.dispatch.tasks.find(t => t.id === state.ui.selectedTaskId) || state.dispatch.tasks[0] || null
    },
    farmKpis (state) {
      return computeFarmKpis(state.plots)
    },
    activePestAlerts (state) {
      return state.pest.alerts.filter(a => a.status === 'active').toSorted((a, b) => toNum(b.risk) - toNum(a.risk))
    },
    openTasks (state) {
      const pri = { P0: 0, P1: 1, P2: 2 }
      return state.dispatch.tasks
        .filter(t => t.status !== 'done')
        .toSorted((a, b) => (pri[String(a.priority)] ?? 9) - (pri[String(b.priority)] ?? 9))
    },
    valvesForSelectedPlot (state) {
      const plot = state.plots.find(p => p.id === state.ui.selectedPlotId)
      if (!plot) {
        return []
      }
      const byId = new Map(state.irrigation.valves.map(v => [v.id, v]))
      return (plot.irrigation?.valveIds || [])
        .map(id => byId.get(id))
        .filter(Boolean)
        .toSorted((a, b) => scoreValveForPlot(b, plot) - scoreValveForPlot(a, plot))
    },
    yieldScenarioSeries (state) {
      return computeYieldScenarioSeries(state.yield.baseline, state.yield.whatIf)
    },
    hasSelectedPlots (state) {
      return state.ui.selectedPlotIds.length > 0
    },
    resourceUsage (state) {
      const crews = state.dispatch.resources.crews.map(c => ({
        id: c.id, name: c.name, used: 0, total: c.capacity,
      }))
      const drones = state.dispatch.resources.drones.map(d => ({
        id: d.id, name: d.name, used: 0, total: d.capacity,
      }))
      for (const task of state.dispatch.tasks) {
        if (task.status === 'done') {
          continue
        }
        const c = crews.find(x => x.id === task.assigned?.crewId)
        if (c) {
          c.used++
        }
        const d = drones.find(x => x.id === task.assigned?.droneId)
        if (d) {
          d.used++
        }
      }
      return { crews, drones }
    },
  },
  actions: {
    async boot () {
      if (this.loading || this.ready) {
        return
      }
      this.loading = true
      this.error = ''
      try {
        const data = await fetchAgriTwinState()
        this.meta = data.meta || this.meta
        this.ui = { ...this.ui, ...data.ui }
        this.plots = Array.isArray(data.plots) ? data.plots : []
        this.irrigation = data.irrigation || this.irrigation
        this.pest = data.pest || this.pest
        this.dispatch = data.dispatch || this.dispatch
        this.yield = data.yield || this.yield

        this.ready = true
      } catch (error) {
        this.error = String(error?.message || error || 'Failed to load')
      } finally {
        this.loading = false
      }
    },

    async persist () {
      try {
        await persistAgriTwinState(this.$state)
      } catch {
        this.error = 'Failed to save. Please check network and retry'
        setTimeout(() => {
          this.error = ''
        }, 4000)
      }
    },

    addLog (action, source = '') {
      this.actionLog.unshift({
        id: `log-${Date.now()}`,
        action,
        source,
        timestamp: new Date().toISOString(),
      })
      this.actionLog = this.actionLog.slice(0, 30)
    },

    selectPlot (plotId, source = 'ui') {
      const id = String(plotId || '')
      if (!id) {
        return
      }
      const changed = id !== this.ui.selectedPlotId
      this.ui.selectedPlotId = id
      if (changed) {
        const plotAlerts = this.pest.alerts.filter(a => a.plotId === id && a.status === 'active')
        if (plotAlerts.length > 0) {
          this.ui.selectedPestAlertId = plotAlerts[0].id
        }
        const plotTasks = this.dispatch.tasks.filter(t => t.plotId === id && t.status !== 'done')
        if (plotTasks.length > 0) {
          this.ui.selectedTaskId = plotTasks[0].id
        }
      }
      eventBus.emit('apps:agri-twin:select_plot', { plotId: id, source })
      this.addLog(`Switched to plot: ${id}`, 'plot')
      this.persist()
    },

    togglePlotSelection (plotId) {
      const ids = [...this.ui.selectedPlotIds]
      const idx = ids.indexOf(plotId)
      if (idx === -1) {
        ids.push(plotId)
      } else {
        ids.splice(idx, 1)
      }
      this.ui.selectedPlotIds = ids
      this.ui.showBatchToolbar = ids.length > 0
      this.persist()
    },

    clearPlotSelection () {
      this.ui.selectedPlotIds = []
      this.ui.showBatchToolbar = false
      this.persist()
    },

    setSelectedPestAlert (alertId) {
      const id = String(alertId || '')
      if (!id) {
        return
      }
      this.ui.selectedPestAlertId = id
      eventBus.emit('apps:agri-twin:select_pest_alert', { alertId: id })
      this.persist()
    },

    setSelectedTask (taskId) {
      const id = String(taskId || '')
      if (!id) {
        return
      }
      this.ui.selectedTaskId = id
      eventBus.emit('apps:agri-twin:select_task', { taskId: id })
      this.persist()
    },

    setGlobalMode (mode) {
      this.ui.globalMode = mode
      this.addLog(`Mode switched to: ${mode}`, 'mode')
      this.persist()
    },

    setTimelineOffset (offset) {
      this.ui.timelineOffset = clamp(offset, -7, 14)
    },

    applyIrrigation ({ valveId, targetMm, action = 'auto' }) {
      if (irrigationTimer) {
        return
      }
      irrigationTimer = setTimeout(() => {
        irrigationTimer = null
      }, 800)
      const id = String(valveId || '')
      const valve = this.irrigation.valves.find(v => v.id === id)
      if (!valve) {
        return
      }

      const mm = clamp(toNum(targetMm, valve?.suggestion?.targetMm || 12), 0, 40)
      const nextAction = action === 'auto' ? (mm > 0 ? 'open' : 'closed') : action
      const nowIso = new Date().toISOString()

      valve.status = nextAction === 'open' ? 'open' : 'closed'
      valve.flowLpm = valve.status === 'open' ? clamp(toNum(valve.flowLpm || 30), 18, 56) : 0
      valve.lastActAt = nowIso
      if (valve.suggestion) {
        valve.suggestion.targetMm = mm
      }

      // Cascade: Update moisture for connected plots
      for (const plot of this.plots) {
        const valveIds = plot?.irrigation?.valveIds || []
        if (!valveIds.includes(id)) {
          continue
        }
        const delta = valve.status === 'open' ? mm * 0.45 : 0
        plot.soil.moisture = clamp(toNum(plot.soil?.moisture, 32) + delta, 8, 78)
        plot.irrigation.lastAppliedAt = nowIso
        plot.canopy.stress = clamp(toNum(plot.canopy?.stress, 40) - delta * 0.4, 4, 88)
        plot.canopy.vigor = clamp(toNum(plot.canopy?.vigor, 70) + delta * 0.22, 30, 98)
      }

      // Cascade: Irrigation -> Yield prediction recalculation
      if (mm > 0) {
        const boost = Math.min(mm / 40, 0.15)
        this.yield.whatIf.irrigationBoost = clamp(this.yield.whatIf.irrigationBoost + boost * 0.1, -1, 1)
      }

      // Cascade: Excessive irrigation -> increased pest risk
      const affectedPlot = this.plots.find(p => p.irrigation?.valveIds?.includes(id))
      if (affectedPlot && toNum(affectedPlot.soil?.moisture, 0) > 65) {
        affectedPlot.pest.risk = clamp(toNum(affectedPlot.pest?.risk, 20) + 8, 0, 100)
        this.addLog(`Irrigation warning: ${affectedPlot.name} moisture too high`, 'irrigation')
      }

      // Cascade: Generate irrigation reminder task
      const hasReminder = this.dispatch.tasks.some(
        t => t.type === 'irrigation_reminder' && t.status !== 'done',
      )
      if (!hasReminder && valve.status === 'open') {
        const newTask = {
          id: `task-reminder-${Date.now()}`,
          type: 'irrigation_reminder',
          title: 'Next Irrigation Reminder',
          plotId: affectedPlot?.id || '',
          priority: 'P2',
          status: 'open',
          assigned: { crewId: '', droneId: '', machineId: '' },
        }
        this.dispatch.tasks.unshift(newTask)
        eventBus.emit('apps:agri-twin:create_task', { taskId: newTask.id, type: newTask.type, title: newTask.title })
      }

      this.addLog(`Irrigation: Valve ${id} ${valve.status} (${mm}mm)`, 'irrigation')
      eventBus.emit('apps:agri-twin:apply_irrigation', { valveId: id, targetMm: mm, action: valve.status })
      this.persist()
    },

    ackPestAlert (alertId) {
      if (alertTimer) {
        return
      }
      alertTimer = setTimeout(() => {
        alertTimer = null
      }, 500)
      const id = String(alertId || '')
      const alert = this.pest.alerts.find(a => a.id === id)
      if (!alert) {
        return
      }

      if (alert.status !== 'ack') {
        alert.status = 'ack'

        // Cascade: Acknowledge pest -> generate spray task
        const hasSprayTask = this.dispatch.tasks.some(
          t => t.plotId === alert.plotId && t.type === 'spray' && t.status !== 'done',
        )
        if (!hasSprayTask) {
          const newTask = {
            id: `task-spray-${Date.now()}`,
            type: 'spray',
            title: `Pest Treatment - ${alert.plotId}`,
            plotId: alert.plotId,
            priority: 'P1',
            status: 'open',
            assigned: { crewId: '', droneId: '', machineId: '' },
          }
          this.dispatch.tasks.unshift(newTask)
          eventBus.emit('apps:agri-twin:create_task', { taskId: newTask.id, type: newTask.type, title: newTask.title })
        }

        // Cascade: Acknowledge pest -> yield prediction increases
        const affectedPlot = this.plots.find(p => p.id === alert.plotId)
        if (affectedPlot) {
          affectedPlot.pest.risk = clamp(toNum(affectedPlot.pest?.risk, 50) - 15, 0, 100)
        }
      }

      this.addLog(`Acknowledged pest alert: ${id}`, 'pest')
      eventBus.emit('apps:agri-twin:ack_pest_alert', { alertId: id, plotId: alert.plotId })
      this.persist()
    },

    assignTask ({ taskId, crewId = '', droneId = '', machineId = '' }) {
      if (taskTimer) {
        return
      }
      taskTimer = setTimeout(() => {
        taskTimer = null
      }, 800)
      const id = String(taskId || '')
      const task = this.dispatch.tasks.find(t => t.id === id)
      if (!task) {
        return
      }

      // Resource collision check
      if (droneId) {
        const drone = this.dispatch.resources.drones.find(d => d.id === droneId)
        const droneUsedCount = this.dispatch.tasks.filter(
          t => t.assigned?.droneId === droneId && t.status !== 'done' && t.id !== id,
        ).length
        if (drone && droneUsedCount >= drone.capacity) {
          this.error = `Drone ${drone.name} resources insufficient`
          setTimeout(() => {
            this.error = ''
          }, 3000)
          return
        }
      }

      task.assigned = {
        crewId: String(crewId || task.assigned?.crewId || ''),
        droneId: String(droneId || task.assigned?.droneId || ''),
        machineId: String(machineId || task.assigned?.machineId || ''),
      }

      this.addLog(`Assigned task: ${id}`, 'task')
      eventBus.emit('apps:agri-twin:assign_task', { taskId: id, assigned: { ...task.assigned } })
      eventBus.emit('apps:agri-twin:assign_resources', { taskId: id, crewId, droneId, machineId })
      this.persist()
    },

    markTaskDone (taskId) {
      if (taskTimer) {
        return
      }
      taskTimer = setTimeout(() => {
        taskTimer = null
      }, 800)
      const id = String(taskId || '')
      const task = this.dispatch.tasks.find(t => t.id === id)
      if (!task) {
        return
      }
      task.status = 'done'

      // Cascade: Task done -> pest level drops -> yield increases
      if (task.type === 'spray' && task.plotId) {
        const plot = this.plots.find(p => p.id === task.plotId)
        if (plot) {
          plot.pest.risk = clamp(toNum(plot.pest?.risk, 50) - 20, 0, 100)
          plot.canopy.vigor = clamp(toNum(plot.canopy?.vigor, 70) + 5, 30, 98)
        }
        this.yield.whatIf.pestPressure = clamp(this.yield.whatIf.pestPressure - 0.05, 0, 1)
      }

      this.addLog(`Completed task: ${id}`, 'task')
      eventBus.emit('apps:agri-twin:task_done', { taskId: id })
      eventBus.emit('apps:agri-twin:complete_task', { taskId: id })
      this.persist()
    },

    updateWhatIf (key, value) {
      const k = String(key || '')
      if (!Object.prototype.hasOwnProperty.call(this.yield.whatIf, k)) {
        return
      }
      this.yield.whatIf[k] = toNum(value, 0)
      this.yield.lastRunAt = new Date().toISOString()

      // Cascade: WhatIf irrigationBoost -> affect plot moisture
      if (k === 'irrigationBoost') {
        const selected = this.selectedPlot
        if (selected) {
          selected.soil.moisture = clamp(
            toNum(selected.soil?.moisture, 32) + toNum(value, 0) * 10,
            8, 78,
          )
        }
      }
      // Cascade: WhatIf pestPressure -> affect plot pest risk
      if (k === 'pestPressure') {
        const selected = this.selectedPlot
        if (selected) {
          selected.pest.risk = clamp(
            toNum(selected.pest?.risk, 20) + toNum(value, 0) * 50,
            0, 100,
          )
        }
      }
      // Extreme: irrigation to -1 -> show warning
      if (k === 'irrigationBoost' && toNum(value, 0) <= -0.8) {
        this.error = '⚠️ Irrigation extremely low! Soil moisture will drop sharply'
        setTimeout(() => {
          this.error = ''
        }, 5000)
      }

      eventBus.emit('apps:agri-twin:update_whatif', { key: k, value: this.yield.whatIf[k] })
      eventBus.emit('apps:agri-twin:run_scenario', { key: k, value: this.yield.whatIf[k] })
      this.persist()
    },

    saveScenario (name = '') {
      const scenario = createAgriTwinScenario({
        name: String(name || '').trim() || `Scenario ${this.yield.savedScenarios.length + 1}`,
        base: {
          whatIf: {
            irrigationBoost: toNum(this.yield.whatIf.irrigationBoost, 0),
            nutritionBoost: toNum(this.yield.whatIf.nutritionBoost, 0),
            pestPressure: toNum(this.yield.whatIf.pestPressure, 0),
            plantingDensity: toNum(this.yield.whatIf.plantingDensity, 0),
          },
        },
        deltas: {
          series: this.yieldScenarioSeries.map(point => ({
            week: point.week,
            value: toNum(point.value, 0),
            factor: toNum(point.factor, 1),
          })),
        },
      })
      this.yield.savedScenarios.unshift(scenario)
      this.yield.savedScenarios = this.yield.savedScenarios.slice(0, 8)
      this.scenarioStack.unshift({
        whatIf: { ...this.yield.whatIf },
        savedAt: Date.now(),
        name: scenario.name,
      })
      this.scenarioStack = this.scenarioStack.slice(0, 10)
      this.addLog(`Saved scenario: ${scenario.name}`, 'scenario')
      eventBus.emit('apps:agri-twin:save_scenario', { scenarioId: scenario.id })
      this.persist()
    },

    loadScenario (index) {
      const sc = this.scenarioStack[index]
      if (!sc) {
        return
      }
      this.yield.whatIf = { ...sc.whatIf }
      this.yield.lastRunAt = new Date().toISOString()
      this.addLog(`Loaded scenario: ${sc.name}`, 'scenario')
      this.persist()
    },

    resetWhatIf () {
      this.yield.whatIf = {
        irrigationBoost: 0,
        nutritionBoost: 0,
        pestPressure: 0,
        plantingDensity: 0,
      }
      this.yield.lastRunAt = new Date().toISOString()
      this.addLog('Reset WhatIf', 'scenario')
      this.persist()
    },

    batchIrrigate (plotIds, targetMm) {
      for (const plotId of plotIds) {
        const plot = this.plots.find(p => p.id === plotId)
        if (!plot) {
          continue
        }
        const valveId = plot.irrigation?.valveIds?.[0]
        if (valveId) {
          this.applyIrrigation({ valveId, targetMm })
        }
      }
      this.clearPlotSelection()
      this.addLog(`Batch irrigation: ${plotIds.length} plots`, 'batch')
    },

    createPlot (plotData = {}) {
      const id = `plot-${Date.now()}-${randomInt(0, 0xFF_FF_FF, sessionRng).toString(16).slice(2, 6)}`
      const newPlot = {
        id,
        name: plotData.name || 'New Plot',
        crop: plotData.crop || 'Unknown Crop',
        areaHa: clamp(plotData.areaHa || 1, 0.1, 500),
        variety: plotData.variety || '',
        stage: plotData.stage || 'Seedling',
        irrigation: plotData.irrigation || { zoneId: '-' },
        soil: plotData.soil || { moisture: 45, ec: 1.2, tempC: 22 },
        canopy: plotData.canopy || { vigor: 75, ndvi: 0.65, stress: 15 },
        pest: plotData.pest || { risk: 20, lastScanAt: new Date().toISOString() },
      }
      this.plots.push(newPlot)
      if (!this.ui.selectedPlotId) {
        this.ui.selectedPlotId = id
      }
      this.addLog(`Created plot: ${newPlot.name}`, 'plot')
      eventBus.emit('apps:agri-twin:create_plot', { plotId: id, name: newPlot.name })
      this.persist()
      return newPlot
    },

    updatePlot (plotId, patchData = {}) {
      const idx = this.plots.findIndex(p => p.id === plotId)
      if (idx === -1) {
        return null
      }
      const existing = this.plots[idx]
      const updated = {
        ...existing,
        name: patchData.name === undefined ? existing.name : patchData.name,
        crop: patchData.crop === undefined ? existing.crop : patchData.crop,
        areaHa: patchData.areaHa === undefined ? existing.areaHa : clamp(patchData.areaHa, 0.1, 500),
        variety: patchData.variety === undefined ? existing.variety : patchData.variety,
        stage: patchData.stage === undefined ? existing.stage : patchData.stage,
        irrigation: patchData.irrigation ? { ...existing.irrigation, ...patchData.irrigation } : existing.irrigation,
        soil: patchData.soil ? { ...existing.soil, ...patchData.soil } : existing.soil,
        canopy: patchData.canopy ? { ...existing.canopy, ...patchData.canopy } : existing.canopy,
        pest: patchData.pest ? { ...existing.pest, ...patchData.pest } : existing.pest,
      }
      this.plots[idx] = updated
      this.addLog(`Updated plot: ${updated.name}`, 'plot')
      eventBus.emit('apps:agri-twin:update_plot', { plotId, name: updated.name })
      this.persist()
      return updated
    },

    deletePlot (plotId) {
      const idx = this.plots.findIndex(p => p.id === plotId)
      if (idx === -1) {
        return false
      }
      const removed = this.plots.splice(idx, 1)[0]
      if (this.ui.selectedPlotId === plotId) {
        this.ui.selectedPlotId = this.plots[0]?.id || ''
      }
      this.ui.selectedPlotIds = this.ui.selectedPlotIds.filter(id => id !== plotId)
      this.ui.showBatchToolbar = this.ui.selectedPlotIds.length > 0
      this.addLog(`Deleted plot: ${removed.name}`, 'plot')
      eventBus.emit('apps:agri-twin:delete_plot', { plotId, name: removed.name })
      this.persist()
      return true
    },
  },
})

let irrigationTimer = null
let alertTimer = null
let taskTimer = null

eventBus.on('controller:collect', ({ app }) => {
  if (app !== 'agri-twin') {
    return
  }
  const store = useAgriTwinStore()
  eventBus.emit('task:collected', {
    app: 'agri-twin',
    state: collectAgriTwinState(store),
  })
})
