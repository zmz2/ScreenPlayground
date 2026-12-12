import { defineStore } from 'pinia'
import { createMuseumFlowSeed, mfClone, mfMakeId, mfNowStamp, mfShortStamp } from '@/apps/museum-flow/data/museumFlowMock'
import { eventBus as globalEventBus } from '@/shared/controller'

function createBenchmarkTargets (seed) {
  const zones = seed.zones || []
  const occupancy = zone => Number(zone.current || 0) / Math.max(1, Number(zone.capacity || 1))
  const eligibleTours = (seed.tours || []).filter(tour => ['Pending', 'In Progress'].includes(tour.status))
  const pendingTours = (seed.tours || []).filter(tour => tour.status === 'Pending')
  const pendingOrders = (seed.workOrders || []).filter(order => order.status === 'Pending')
  const warningZones = zones.filter(zone => occupancy(zone) * 100 >= Number(zone.warnPct || 0))
  const priority = { P0: 0, P1: 1, P2: 2 }
  const maxBy = (items, score) => items.reduce((best, item) => score(item) > score(best) ? item : best, items[0])
  const minBy = (items, score) => items.reduce((best, item) => score(item) < score(best) ? item : best, items[0])

  return {
    highestOccupancyZoneId: zones.length ? maxBy(zones, occupancy).id : '',
    warningZoneClosestToCriticalId: warningZones.length
      ? minBy(warningZones, zone => Number(zone.critPct || 100) - occupancy(zone) * 100).id
      : '',
    lowestHealthExhibitId: seed.exhibits?.length
      ? minBy(seed.exhibits, exhibit => Number(exhibit.healthScore || 0)).id
      : '',
    lowestDrillId: seed.drillSessions?.length
      ? minBy(seed.drillSessions, drill => Number(drill.totalScore || 0)).id
      : '',
    largestActiveTourId: eligibleTours.length
      ? maxBy(eligibleTours, tour => Number(tour.groupSize || 0)).id
      : '',
    largestPendingTourId: pendingTours.length
      ? maxBy(pendingTours, tour => Number(tour.groupSize || 0)).id
      : '',
    highestPriorityPendingWorkOrderId: pendingOrders.length
      ? [...pendingOrders].sort((left, right) =>
          (priority[left.priority] ?? 99) - (priority[right.priority] ?? 99)
          || String(left.createdAt || '').localeCompare(String(right.createdAt || '')))[0].id
      : '',
    switchPlanMostRemainingId: seed.switchPlans?.length
      ? maxBy(seed.switchPlans, plan => (plan.tasks || []).filter(task => task.status !== 'Completed').length).id
      : '',
    zoneInitialCurrentById: Object.fromEntries(zones.map(zone => [zone.id, Number(zone.current || 0)])),
  }
}

export function useMuseumFlowProStore () {
  return defineStore('museum-flow-pro', {
    state: () => {
      const seed = createMuseumFlowSeed()
      const unifiedTasks = []

      for (const t of seed.todo) {
        unifiedTasks.push({
          id: t.id, type: 'todo', title: t.title, severity: t.severity,
          status: t.done ? 'completed' : 'pending', dueAt: t.dueAt,
          tags: t.tags || [], action: t.action, path: t.path,
          createdAt: mfNowStamp(), meta: {},
        })
      }

      for (const wo of seed.workOrders) {
        unifiedTasks.push({
          id: wo.id, type: 'workOrder', title: wo.title,
          severity: wo.priority === 'P0' ? 'critical' : (wo.priority === 'P1' ? 'warning' : 'info'),
          status: wo.status === 'Pending' ? 'pending' : wo.status === 'In Progress' ? 'inProgress' : wo.status === 'Pending Review' ? 'reviewing' : wo.status === 'Completed' ? 'completed' : 'pending',
          priority: wo.priority, owner: wo.owner, dueAt: wo.dueAt, createdAt: wo.createdAt,
          tags: ['Work Order'], path: '/apps/museum-flow/exhibit-health', exhibitId: wo.exhibitId,
          meta: { workOrderSteps: wo.steps || [], logs: wo.logs || [] },
        })
      }

      for (const drill of seed.drillSessions) {
        for (const rc of drill.rectifications) {
          unifiedTasks.push({
            id: rc.id, type: 'corrective', title: rc.title,
            severity: rc.severity === 'warning' ? 'warning' : 'info',
            status: rc.status === 'Pending' ? 'pending' : rc.status === 'In Progress' ? 'inProgress' : rc.status === 'Pending Review' ? 'reviewing' : rc.status === 'Completed' ? 'completed' : 'pending',
            owner: rc.owner, dueAt: rc.dueAt, createdAt: mfNowStamp(),
            tags: ['Rectification'], path: '/apps/museum-flow/drill-score', drillId: drill.id,
            meta: { severity: rc.severity, note: rc.note || '' },
          })
        }
      }

      return {
        ...seed, unifiedTasks,
        selected: { zoneId: null, tourId: null, exhibitId: null, planId: null, drillId: null },
        benchmarkTargets: createBenchmarkTargets(seed),
        lastAdvancedTourId: '',
        lastAdvancedWorkOrderId: '',
        lastTouchedSwitchPlanId: '',
        thresholds: {}, toastState: { visible: false, message: '', color: 'success' },
        showCommandPalette: false, commandQuery: '', drawerMode: null, drawerOpen: false,
        batchMode: { active: false, zoneIds: [], warningPct: 75, criticalPct: 90 },
      }
    },
    getters: {
      zonesById (state) {
        return new Map(state.zones.map(z => [z.id, z]))
      },
      workOrdersByExhibit (state) {
        const map = new Map()
        for (const e of (state.exhibits || [])) {
          map.set(e.id, (state.workOrders || []).filter(w => w.exhibitId === e.id))
        }
        return map
      },
      selectedZone (state) {
        return state.zonesById.get(state.selected.zoneId) || null
      },
      selectedTour (state) {
        return (state.tours || []).find(t => t.id === state.selected.tourId) || null
      },
      selectedExhibit (state) {
        return (state.exhibits || []).find(e => e.id === state.selected.exhibitId) || null
      },
      selectedPlan (state) {
        return (state.switchPlans || []).find(p => p.id === state.selected.planId) || null
      },
      selectedDrill (state) {
        return (state.drillSessions || []).find(d => d.id === state.selected.drillId) || null
      },
      activeTodos (state) {
        return state.unifiedTasks.filter(t => t.status !== 'completed')
      },
      criticalTodos (state) {
        return state.activeTodos.filter(t => t.severity === 'critical' || t.priority === 'P0' || t.priority === 'P1')
      },
      myTasks (state) {
        return state.unifiedTasks.filter(t => t.status !== 'completed').sort((a, b) => {
          const severityOrder = { critical: 0, warning: 1, info: 2, success: 3 }
          return (severityOrder[a.severity] ?? 3) - (severityOrder[b.severity] ?? 3)
        })
      },
      warningZones (state) {
        return (state.zones || []).filter(z => {
          const pct = Math.round((z.current / z.capacity) * 100)
          return pct >= z.warnPct
        })
      },
      navBadges (state) {
        return {
          capacity: (state.zones || []).filter(z => Math.round((z.current / z.capacity) * 100) >= z.warnPct).length,
          tour: (state.tours || []).filter(t => t.status === 'In Progress' || t.status === 'Pending').length,
          exhibit: (state.exhibits || []).filter(e => e.status === 'Fault' || e.status === 'Warning').length,
          tasks: state.unifiedTasks.filter(t => t.status !== 'completed').length,
          drill: state.drillSessions.reduce((sum, d) => sum + d.rectifications.filter(r => r.status !== 'Completed').length, 0),
        }
      },
      globalHealthScore (state) {
        const exhibits = state.exhibits || []
        if (exhibits.length === 0) {
          return 100
        }
        return Math.round(exhibits.reduce((s, e) => s + e.healthScore, 0) / exhibits.length)
      },
      kpiTiles (state) {
        const todayEstimated = (state.zones || []).reduce((sum, z) => sum + z.current, 0)
        const peakPct = Math.max(...(state.zones || []).map(z => Math.round((z.current / z.capacity) * 100)), 0)
        const alertZones = (state.zones || []).filter(z => Math.round((z.current / z.capacity) * 100) >= z.warnPct).length
        const activeTours = (state.tours || []).filter(t => t.status === 'In Progress').length
        const openTodos = state.unifiedTasks.filter(t => t.status !== 'completed').length
        const lastDrill = state.drillSessions[0]
        const lastDrillScore = lastDrill ? lastDrill.totalScore : '--'
        return [
          { id: 'kpi-01', label: 'Today\'s Estimated Visitors', value: todayEstimated, tone: 'info', hint: 'Total visitors across all zones', to: '/apps/museum-flow/capacity' },
          { id: 'kpi-02', label: 'Peak Occupancy', value: `${peakPct}%`, tone: peakPct > 85 ? 'warning' : 'success', hint: 'Highest zone occupancy ratio', to: '/apps/museum-flow/capacity' },
          { id: 'kpi-03', label: 'Capacity Alert Zones', value: alertZones, tone: alertZones > 0 ? 'warning' : 'success', hint: 'Zones exceeding alert threshold', to: '/apps/museum-flow/capacity' },
          { id: 'kpi-04', label: 'Tours In Progress', value: activeTours, tone: activeTours > 0 ? 'info' : 'muted', hint: 'Currently active tour batches', to: '/apps/museum-flow/tour-batch' },
          { id: 'kpi-05', label: 'Open Tasks', value: openTodos, tone: openTodos > 5 ? 'warning' : 'info', hint: 'Total of todos/work orders/rectifications', to: '/apps/museum-flow' },
          { id: 'kpi-06', label: 'Latest Drill Score', value: lastDrillScore, tone: typeof lastDrillScore === 'number' && lastDrillScore >= 80 ? 'success' : 'muted', hint: 'Most recent drill total score', to: '/apps/museum-flow/drill-score' },
        ]
      },
      todoOpen (state) {
        return state.todo.filter(t => !t.done)
      },
      todoTop (state) {
        return state.todo.filter(t => !t.done).sort((a, b) => {
          const order = { critical: 0, warning: 1, info: 2 }
          return (order[a.severity] ?? 3) - (order[b.severity] ?? 3)
        })
      },
      zoneAlerts (state) {
        return (state.zones || []).flatMap(z => {
          const pct = Math.round((z.current / z.capacity) * 100)
          if (pct >= z.critPct) {
            return [{ zoneId: z.id, name: z.name, tone: 'critical', pct }]
          }
          if (pct >= z.warnPct) {
            return [{ zoneId: z.id, name: z.name, tone: 'warning', pct }]
          }
          return []
        })
      },
      exhibitHealthCounts (state) {
        const counts = {}
        for (const e of (state.exhibits || [])) {
          counts[e.status] = (counts[e.status] || 0) + 1
        }
        return counts
      },
      openWorkOrderCount (state) {
        return (state.workOrders || []).filter(w => !['Completed', 'Offline'].includes(w.status)).length
      },
    },
    actions: {
      bootstrap () {
        this.toast('Local mock data loaded', 'success')
      },
      viewCapacity () {
        globalEventBus.emit('apps:museum-flow:view_capacity', { target: 'capacity' })
      },
      viewExhibitHealth () {
        globalEventBus.emit('apps:museum-flow:view_exhibit_health', { target: 'exhibit_health' })
      },
      viewTourBatch () {
        globalEventBus.emit('apps:museum-flow:view_tour_batch', { target: 'tour_batch' })
      },
      viewDrillScore () {
        globalEventBus.emit('apps:museum-flow:view_drill_score', { target: 'drill_score' })
      },
      viewOverview () {
        globalEventBus.emit('apps:museum-flow:view_overview', { target: 'overview' })
      },
      viewExhibitionSwitch () {
        globalEventBus.emit('apps:museum-flow:view_exhibition_switch', { target: 'exhibition_switch' })
      },
      selectZone (id) {
        this.selected.zoneId = id
        globalEventBus.emit('zone:select', { zoneId: id })
        const z = this.zonesById.get(id)
        if (z) {
          globalEventBus.emit('apps:museum-flow:select_zone', { zoneId: id, zoneName: z.name })
        }
      },
      selectTour (id) {
        this.selected.tourId = id; globalEventBus.emit('tour:select', { tourId: id })
      },
      selectExhibit (id) {
        this.selected.exhibitId = id
        globalEventBus.emit('exhibit:select', { exhibitId: id })
        globalEventBus.emit('apps:museum-flow:select_exhibit', { exhibitId: id })
      },
      selectPlan (id) {
        this.selected.planId = id; globalEventBus.emit('plan:select', { planId: id })
      },
      selectDrill (id) {
        this.selected.drillId = id
        globalEventBus.emit('drill:select', { drillId: id })
        globalEventBus.emit('apps:museum-flow:select_drill', { drillId: id })
      },
      clearSelection () {
        this.selected = { zoneId: null, tourId: null, exhibitId: null, planId: null, drillId: null }
      },

      updateZoneThreshold (zoneId, newWarningPct, newCriticalPct) {
        const zone = this.zonesById.get(zoneId)
        if (!zone) {
          return undefined
        }
        if (newWarningPct !== undefined) {
          zone.warnPct = Number(newWarningPct)
        }
        if (newCriticalPct !== undefined) {
          zone.critPct = Number(newCriticalPct)
        }
        const pct = Math.round((zone.current / zone.capacity) * 100)
        if (pct >= zone.critPct) {
          this.createAutoWorkOrder(`Capacity emergency alert: ${zone.name} has reached critical threshold`, zone.id, 'critical')
        }
        ;for (const tour of (this.tours || [])) {
          const routeZones = (tour.steps || []).map(s => s.zoneId)
          if (routeZones.includes(zoneId)) {
            const isFeasible = pct < zone.critPct
            if (!isFeasible && tour.status === 'In Progress') {
              globalEventBus.emit('tour:blocked', { tourId: tour.id, reason: `${zone.name} capacity exceeded` })
            }
          }
        }
        globalEventBus.emit('apps:museum-flow:update_thresholds', { zoneId, warnPct: zone.warnPct, critPct: zone.critPct })
        this.thresholds[zoneId] = { ...zone }
        this.toast(`${zone.name} thresholds updated`, 'success')
        return zone
      },

      completeWorkOrder (orderId) {
        const order = this.workOrders.find(o => o.id === orderId)
        if (!order || order.status === 'Completed') {
          return undefined
        }
        order.status = 'Completed'
        order.logs.push({ at: mfShortStamp(), text: 'Work order completed' })
        const unified = this.unifiedTasks.find(t => t.id === orderId)
        if (unified) {
          unified.status = 'completed'
        }
        if (order.exhibitId) {
          const exhibit = this.exhibits.find(e => e.id === order.exhibitId)
          if (exhibit) {
            const priorityBoost = { P1: 15, P2: 10, P0: 20 }[order.priority] || 10
            exhibit.healthScore = Math.min(100, exhibit.healthScore + priorityBoost)
            exhibit.status = exhibit.healthScore > 80 ? 'Healthy' : (exhibit.healthScore > 60 ? 'Warning' : 'Fault')
            globalEventBus.emit('exhibit:healthUpdated', { exhibitId: exhibit.id, newScore: exhibit.healthScore })
            this.toast(`${exhibit.name} health +${priorityBoost}`, 'success')
          }
        }
        globalEventBus.emit('apps:museum-flow:advance_work_order', { orderId, status: 'Completed' })
        this.toast('Work order completed', 'success')
        return order
      },

      advanceWorkOrder (orderId) {
        const order = this.workOrders.find(o => o.id === orderId)
        if (!order) {
          return undefined
        }
        const flow = { 'Pending': 'In Progress', 'In Progress': 'Pending Review', 'Pending Review': 'Completed', 'Completed': 'Completed' }
        const next = flow[order.status]
        if (!next || next === order.status) {
          // Already completed or unknown status; still emit event for UI flow
          globalEventBus.emit('apps:museum-flow:advance_work_order', { orderId, status: order.status })
          return order.status
        }
        order.status = next
        this.lastAdvancedWorkOrderId = orderId
        order.logs.push({ at: mfShortStamp(), text: `Work order advanced to ${next}` })
        const unified = this.unifiedTasks.find(t => t.id === orderId)
        if (unified) {
          unified.status = next === 'Completed' ? 'completed' : (next === 'In Progress' ? 'inProgress' : 'reviewing')
        }
        if (next === 'Completed' && order.exhibitId) {
          const exhibit = this.exhibits.find(e => e.id === order.exhibitId)
          if (exhibit) {
            const priorityBoost = { P1: 15, P2: 10, P0: 20 }[order.priority] || 10
            exhibit.healthScore = Math.min(100, exhibit.healthScore + priorityBoost)
            exhibit.status = exhibit.healthScore > 80 ? 'Healthy' : (exhibit.healthScore > 60 ? 'Warning' : 'Fault')
            globalEventBus.emit('exhibit:healthUpdated', { exhibitId: exhibit.id, newScore: exhibit.healthScore })
          }
        }
        this.toast(`Work order status → ${next}`, next === 'Completed' ? 'success' : 'info')
        globalEventBus.emit('apps:museum-flow:advance_work_order', { orderId, status: next })
        return next
      },

      advanceTourStatus (tourId) {
        const t = (this.tours || []).find(x => x.id === tourId)
        if (!t) {
          return undefined
        }
        const oldStatus = t.status
        const flow = { 'Pending': 'In Progress', 'In Progress': 'Ended', 'Ended': 'Ended' }
        const next = flow[t.status]
        if (!next) {
          return undefined
        }
        t.status = next
        this.lastAdvancedTourId = tourId
        if (next === 'In Progress' && oldStatus !== 'In Progress') {
          const routeZones = (t.steps || []).map(s => s.zoneId)
          for (const zoneId of routeZones) {
            const zone = this.zonesById.get(zoneId)
            if (zone) {
              zone.current = Math.min(zone.capacity, zone.current + 10)
              const pct = Math.round((zone.current / zone.capacity) * 100)
              if (pct >= zone.critPct) {
                this.createAutoWorkOrder(`Tour batch ${t.code} caused ${zone.name} capacity exceeded`, zone.id, 'critical')
              }
            }
          }
          globalEventBus.emit('capacity:changed', { causedBy: 'tour', tourId })
        } else if (next === 'Ended' && oldStatus !== 'Ended') {
          const routeZones = (t.steps || []).map(s => s.zoneId)
          for (const zoneId of routeZones) {
            const zone = this.zonesById.get(zoneId)
            if (zone) {
              zone.current = Math.max(0, zone.current - 10)
            }
          }
        }
        this.toast(`Batch ${t.code} status → ${next}`, next === 'Ended' ? 'success' : 'info')
        globalEventBus.emit('tour:advance', { tourId, status: next })
        globalEventBus.emit('apps:museum-flow:advance_tour', { tourId, status: next })
        return next
      },

      createAutoWorkOrder (title, zoneId, severity) {
        if (this.workOrders.some(w => w.title === title && w.status !== 'Completed')) {
          return undefined
        }
        const id = mfMakeId('wo')
        const priority = severity === 'critical' ? 'P1' : 'P2'
        this.workOrders.unshift({
          id, exhibitId: null, title, priority, status: 'Pending',
          owner: 'System Auto-created', createdAt: mfNowStamp(), dueAt: 'Within 2 hours',
          steps: [{ label: 'On-site inspection', done: false }, { label: 'Execute guidance', done: false }, { label: 'Acceptance', done: false }],
          logs: [{ at: mfShortStamp(), text: 'System auto-created capacity guidance work order' }],
        })
        this.unifiedTasks.unshift({
          id, type: 'workOrder', title, severity: 'critical', status: 'pending',
          priority, owner: 'System Auto-created', dueAt: 'Within 2 hours', createdAt: mfNowStamp(),
          tags: ['Capacity Alert'], path: '/apps/museum-flow/capacity', zoneId,
          meta: { workOrderSteps: [], logs: [] },
        })
        this.toast(`Work order created: ${title}`, 'warning')
        return id
      },

      bumpZone (zoneId, delta) {
        const zone = this.zonesById.get(zoneId)
        if (!zone) {
          return undefined
        }
        zone.current = Math.max(0, Math.min(zone.capacity, zone.current + delta))
        const pct = Math.round((zone.current / zone.capacity) * 100)
        const alert = pct >= zone.critPct ? 'Critical' : (pct >= zone.warnPct ? 'Warning' : 'Normal')
        if (pct >= zone.critPct) {
          this.createAutoWorkOrder(`Capacity emergency alert: ${zone.name} has reached critical threshold`, zone.id, 'critical')
        }
        this.toast(`${zone.name} current ${zone.current}/${zone.capacity} (${pct}%) · ${alert}`, alert === 'Normal' ? 'success' : 'warning')
        globalEventBus.emit('zone:bump', { zoneId, delta, current: zone.current })
        globalEventBus.emit('apps:museum-flow:bump_zone', { zoneId, delta })
        return zone
      },
      bumpZoneCurrent (payload) {
        const { zoneId, delta } = payload; return this.bumpZone(zoneId, delta)
      },

      batchSetThreshold (zoneIds, warningPct, criticalPct) {
        for (const id of zoneIds) {
          this.updateZoneThreshold(id, warningPct, criticalPct)
        }
        globalEventBus.emit('batch:thresholdApplied', { count: zoneIds.length })
        this.toast(`Batch updated ${zoneIds.length} zone thresholds`, 'success')
      },

      addTodo (payload) {
        const id = mfMakeId('todo')
        const newTodo = {
          id, type: 'todo', title: payload.title, severity: payload.severity || 'info',
          status: 'pending', dueAt: payload.dueAt || '', tags: payload.tags || [],
          action: payload.action || '', path: payload.path || '', createdAt: mfNowStamp(), meta: {},
        }
        this.unifiedTasks.unshift(newTodo)
        this.todo.push({ id, title: payload.title, severity: payload.severity || 'info',
          dueAt: payload.dueAt || '', path: payload.path || '', action: payload.action || '',
          tags: payload.tags || [], done: false })
        this.toast('Todo added', 'success')
        globalEventBus.emit('todo:add', { id, ...payload })
        globalEventBus.emit('apps:museum-flow:create_todo', { id, ...payload })
      },
      createTodo (payload) {
        this.addTodo(payload)
      },
      markTodoDone (todoId, done = true) {
        const todo = this.todo.find(t => t.id === todoId)
        if (!todo) {
          return undefined
        }
        todo.done = done
        const unified = this.unifiedTasks.find(t => t.id === todoId)
        if (unified) {
          unified.status = done ? 'completed' : 'pending'
        }
        this.toast('Todo marked as done', 'success')
        globalEventBus.emit('todo:toggle', { todoId, done })
        return done
      },

      createWorkOrder (payload) {
        const id = mfMakeId('wo')
        const wo = {
          id, exhibitId: payload.exhibitId, title: payload.title, priority: payload.priority || 'P2',
          status: 'Pending', owner: payload.owner || 'Unassigned', createdAt: mfNowStamp(), dueAt: payload.dueAt || '',
          steps: [{ label: 'On-site inspection and data collection', done: false }, { label: 'Develop handling plan', done: false },
            { label: 'Execute repair', done: false }, { label: 'Acceptance and regression', done: false }],
          logs: [],
        }
        this.workOrders.unshift(wo)
        this.unifiedTasks.unshift({
          id, type: 'workOrder', title: wo.title,
          severity: wo.priority === 'P0' ? 'critical' : (wo.priority === 'P1' ? 'warning' : 'info'),
          status: 'pending', priority: wo.priority, owner: wo.owner, dueAt: wo.dueAt,
          createdAt: wo.createdAt, tags: ['Work Order'], path: '/apps/museum-flow/exhibit-health',
          exhibitId: wo.exhibitId, meta: { workOrderSteps: wo.steps, logs: wo.logs },
        })
        if (wo.exhibitId) {
          globalEventBus.emit('workorder:created', { woId: id, exhibitId: wo.exhibitId })
        }
        this.toast('Work order created', 'success')
        globalEventBus.emit('wo:create', { id, ...payload })
        globalEventBus.emit('apps:museum-flow:create_work_order', { id, ...payload })
        return id
      },

      advanceRectification (payload) {
        const { drillId, rectId } = payload || {}
        const drill = this.drillSessions.find(d => d.id === drillId)
        if (!drill) {
          return undefined
        }
        const rect = drill.rectifications.find(r => r.id === rectId)
        if (!rect) {
          return undefined
        }
        const flow = { 'Pending': 'In Progress', 'In Progress': 'Pending Review', 'Pending Review': 'Completed', 'Completed': 'Completed' }
        const next = flow[rect.status]
        if (!next) {
          return next
        }
        rect.status = next
        const unified = this.unifiedTasks.find(t => t.id === rectId)
        if (unified) {
          unified.status = next === 'Pending' ? 'pending' : next === 'In Progress' ? 'inProgress' : next === 'Pending Review' ? 'reviewing' : 'completed'
        }
        if (next === 'Completed' && rect.relatedExhibitId) {
          const exhibit = this.exhibits.find(e => e.id === rect.relatedExhibitId)
          if (exhibit) {
            exhibit.healthScore = Math.min(100, exhibit.healthScore + 5)
            exhibit.status = exhibit.healthScore > 80 ? 'Healthy' : (exhibit.healthScore > 60 ? 'Warning' : 'Fault')
            globalEventBus.emit('exhibit:healthUpdated', { exhibitId: exhibit.id, newScore: exhibit.healthScore })
          }
        }
        this.toast(`Rectification status → ${next}`, next === 'Completed' ? 'success' : 'info')
        globalEventBus.emit('rect:advance', { rectId, status: next })
        globalEventBus.emit('apps:museum-flow:advance_rectification', { rectId, status: next })
        return next
      },
      addRectification (payload) {
        const { drillId, title, owner, dueAt, severity, note } = payload
        const drill = this.drillSessions.find(d => d.id === drillId)
        if (!drill) {
          return undefined
        }
        const id = mfMakeId('rc')
        drill.rectifications.push({ id, title, owner: owner || 'Unassigned', dueAt: dueAt || '',
          status: 'Pending', severity: severity || 'info', note: note || '' })
        this.unifiedTasks.unshift({
          id, type: 'corrective', title, severity: severity === 'warning' ? 'warning' : 'info',
          status: 'pending', owner: owner || 'Unassigned', dueAt: dueAt || '', createdAt: mfNowStamp(),
          tags: ['Rectification'], path: '/apps/museum-flow/drill-score', drillId,
          meta: { severity, note: note || '' },
        })
        this.toast('Rectification item added', 'success')
        globalEventBus.emit('rect:add', { drillId, rectId: id })
        globalEventBus.emit('apps:museum-flow:add_rectification', { drillId, rectId: id })
        return id
      },

      addSwitchTask (planId, payload) {
        const plan = this.switchPlans.find(p => p.id === planId)
        if (!plan) {
          return undefined
        }
        const id = mfMakeId('sw-task')
        plan.tasks.push({ id, label: payload.label, owner: payload.owner || 'Unassigned',
          dueAt: payload.dueAt || '', status: 'Pending' })
        const allDone = plan.tasks.every(t => t.status === 'Completed')
        if (allDone) {
          globalEventBus.emit('switch-plan:completed', { planId })
          this.toast(`Switch plan "${plan.from} → ${plan.to}" completed`, 'success')
        }
        this.toast('Switch task added', 'success')
        globalEventBus.emit('switch-task:add', { planId, taskId: id })
        return id
      },
      toggleSwitchTask (taskId) {
        for (const plan of this.switchPlans) {
          const task = plan.tasks.find(t => t.id === taskId)
          if (task) {
            task.status = task.status === 'Completed' ? 'Pending' : 'Completed'
            this.lastTouchedSwitchPlanId = plan.id
            const allDone = plan.tasks.every(t => t.status === 'Completed')
            if (allDone) {
              globalEventBus.emit('switch-plan:completed', { planId: plan.id })
            }
            globalEventBus.emit('switch-task:toggle', { taskId, status: task.status })
            globalEventBus.emit('apps:museum-flow:toggle_switch_task', { taskId, status: task.status })
            return
          }
        }
      },

      toggleCommandPalette (show) {
        this.showCommandPalette = show === undefined ? !this.showCommandPalette : show
        if (this.showCommandPalette) {
          this.commandQuery = ''
          globalEventBus.emit('apps:museum-flow:toggle_command_palette', { show: true })
        }
      },
      handleCommand (command) {
        const q = command.toLowerCase().trim()
        globalEventBus.emit('apps:museum-flow:handle_command', { command })
        if (q.includes('capacity') || q.includes('zone')) {
          const zone = this.zones.find(z => z.name.toLowerCase().includes(q))
          if (zone) {
            this.selectZone(zone.id); return { type: 'navigate', path: '/apps/museum-flow/capacity', target: zone }
          }
        }
        if (q.includes('work order') || q.includes('wo')) {
          return { type: 'navigate', path: '/apps/museum-flow/exhibit-health' }
        }
        if (q.includes('tour')) {
          return { type: 'navigate', path: '/apps/museum-flow/tour-batch' }
        }
        if (q.includes('exhibit')) {
          const exhibit = this.exhibits.find(e => e.name.toLowerCase().includes(q) || e.code.toLowerCase().includes(q))
          if (exhibit) {
            this.selectExhibit(exhibit.id); return { type: 'navigate', path: '/apps/museum-flow/exhibit-health', target: exhibit }
          }
        }
        return { type: 'navigate', path: '/apps/museum-flow' }
      },
      openDrawer (mode, data = {}) {
        this.drawerMode = mode; this.drawerOpen = true; this.drawerData = data
      },
      closeDrawer () {
        this.drawerOpen = false; this.drawerMode = null
      },

      showToast (message, color = 'success') {
        this.toastState = { visible: true, message, color }; setTimeout(() => {
          this.toastState.visible = false
        }, 3000)
      },
      toast (message, color = 'success') {
        this.showToast(message, color)
        const level = color === 'error' ? 'error' : (color === 'warning' ? 'warning' : 'info')
        globalEventBus.emit('activity:push', { at: mfShortStamp(), level, text: message })
      },
      logActivity (entry) {
        this.activity.unshift({ id: mfMakeId('act'), ...entry })
      },
      resetSession () {
        const fresh = createMuseumFlowSeed()
        Object.assign(this, fresh, {
          selected: { zoneId: null, tourId: null, exhibitId: null, planId: null, drillId: null },
          benchmarkTargets: createBenchmarkTargets(fresh),
          lastAdvancedTourId: '',
          lastAdvancedWorkOrderId: '',
          lastTouchedSwitchPlanId: '',
          thresholds: {}, toastState: { visible: false, message: '', color: 'success' },
          drawerOpen: false, drawerMode: null, batchMode: { active: false, zoneIds: [], warningPct: 75, criticalPct: 90 },
        })
        this.bootstrap()
      },
    },
  })()
}
