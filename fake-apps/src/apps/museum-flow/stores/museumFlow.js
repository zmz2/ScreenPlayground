import { defineStore } from 'pinia'
import { createMuseumFlowSeed, mfClone, mfMakeId, mfNowStamp, mfShortStamp } from '@/apps/museum-flow/data/museumFlowMock'
import { eventBus } from '@/shared/controller'

export function useMuseumFlowStore () {
  return defineStore('museum-flow', {
    state: () => {
      const seed = createMuseumFlowSeed()
      const unifiedTasks = []

      for (const t of seed.todo) {
        unifiedTasks.push({
          id: t.id,
          type: 'todo',
          title: t.title,
          severity: t.severity,
          status: t.done ? 'completed' : 'pending',
          dueAt: t.dueAt,
          tags: t.tags || [],
          action: t.action,
          path: t.path,
          createdAt: mfNowStamp(),
          meta: {},
        })
      }

      for (const wo of seed.workOrders) {
        unifiedTasks.push({
          id: wo.id,
          type: 'workOrder',
          title: wo.title,
          severity: wo.priority === 'P0' ? 'critical' : (wo.priority === 'P1' ? 'warning' : 'info'),
          status: wo.status === 'Pending' ? 'pending' : wo.status === 'In Progress' ? 'inProgress' : wo.status === 'Pending Review' ? 'reviewing' : wo.status === 'Completed' ? 'completed' : 'pending',
          priority: wo.priority,
          owner: wo.owner,
          dueAt: wo.dueAt,
          createdAt: wo.createdAt,
          tags: ['Work Order'],
          path: '/apps/museum-flow/exhibit-health',
          exhibitId: wo.exhibitId,
          meta: {
            workOrderSteps: wo.steps || [],
            logs: wo.logs || [],
          },
        })
      }

      for (const drill of seed.drillSessions) {
        for (const rc of drill.rectifications) {
          unifiedTasks.push({
            id: rc.id,
            type: 'corrective',
            title: rc.title,
            severity: rc.severity === 'warning' ? 'warning' : 'info',
            status: rc.status === 'Pending' ? 'pending' : rc.status === 'In Progress' ? 'inProgress' : rc.status === 'Pending Review' ? 'reviewing' : rc.status === 'Completed' ? 'completed' : 'pending',
            owner: rc.owner,
            dueAt: rc.dueAt,
            createdAt: mfNowStamp(),
            tags: ['Rectification'],
            path: '/apps/museum-flow/drill-score',
            drillId: drill.id,
            meta: {
              severity: rc.severity,
              note: rc.note || '',
            },
          })
        }
      }

      const switchPlanTasks = []
      for (const plan of seed.switchPlans) {
        for (const task of plan.tasks) {
          switchPlanTasks.push({
            id: task.id,
            label: task.label,
            owner: task.owner,
            dueAt: task.dueAt,
            status: task.status,
          })
        }
      }

      return {
        ...seed,
        unifiedTasks,
        selected: { zoneId: null, tourId: null, exhibitId: null, planId: null, drillId: null },
        thresholds: {},
        toastState: { visible: false, message: '', color: 'success' },
        showCommandPalette: false,
        commandQuery: '',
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
      selectedSwitch (state) {
        return this.selectedPlan
      },
      selectedDrill (state) {
        return (state.drillSessions || []).find(d => d.id === state.selected.drillId) || null
      },
      filteredTours (state) {
        return state.tours || []
      },
      activeTodos (state) {
        return state.unifiedTasks.filter(t => t.status !== 'completed')
      },
      criticalTodos (state) {
        return state.activeTodos.filter(t => t.severity === 'critical' || t.priority === 'P0' || t.priority === 'P1')
      },
      myTasks (state) {
        return state.unifiedTasks
          .filter(t => t.status !== 'completed')
          .sort((a, b) => {
            const severityOrder = { critical: 0, warning: 1, info: 2, success: 3 }
            const aS = severityOrder[a.severity] ?? 3
            const bS = severityOrder[b.severity] ?? 3
            if (aS !== bS) {
              return aS - bS
            }
            return 0
          })
      },
      warningZones (state) {
        return (state.zones || []).filter(z => {
          const pct = Math.round((z.current / z.capacity) * 100)
          return pct >= z.warnPct
        })
      },
      incompletePlanTasks (state) {
        const tasks = []
        for (const p of state.switchPlans) {
          for (const t of p.tasks) {
            if (t.status !== 'Completed') {
              tasks.push({ ...t, planId: p.id })
            }
          }
        }
        return tasks
      },
      navBadges (state) {
        return {
          capacity: (state.zones || []).filter(z => {
            const pct = Math.round((z.current / z.capacity) * 100)
            return pct >= z.warnPct
          }).length,
          tour: (state.tours || []).filter(t => t.status === 'In Progress' || t.status === 'Pending').length,
          exhibit: (state.exhibits || []).filter(e => e.status === 'Fault' || e.status === 'Warning').length,
          tasks: state.unifiedTasks.filter(t => t.status !== 'completed').length,
          switch: state.incompletePlanTasks.length,
          drill: state.drillSessions.reduce((sum, d) => {
            return sum + d.rectifications.filter(r => r.status !== 'Completed').length
          }, 0),
        }
      },
      kpiTiles (state) {
        const todayEstimated = (state.zones || []).reduce((sum, z) => sum + z.current, 0)
        const peakPct = Math.max(...(state.zones || []).map(z => Math.round((z.current / z.capacity) * 100)), 0)
        const alertZones = (state.zones || []).filter(z => {
          const pct = Math.round((z.current / z.capacity) * 100)
          return pct >= z.warnPct
        }).length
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
      zoneAlerts (state) {
        return (state.zones || []).flatMap(z => {
          const pct = Math.round((z.current / z.capacity) * 100)
          const alerts = []
          if (pct >= z.critPct) {
            alerts.push({ zoneId: z.id, name: z.name, tone: 'critical', pct })
          } else if (pct >= z.warnPct) {
            alerts.push({ zoneId: z.id, name: z.name, tone: 'warning', pct })
          }
          return alerts
        })
      },
      exhibitHealthCounts (state) {
        const counts = {}
        for (const e of (state.exhibits || [])) {
          counts[e.status] = (counts[e.status] || 0) + 1
        }
        return counts
      },
      todoTop (state) {
        return state.todo
          .filter(t => !t.done)
          .sort((a, b) => {
            const order = { critical: 0, warning: 1, info: 2 }
            return (order[a.severity] ?? 3) - (order[b.severity] ?? 3)
          })
      },
      openWorkOrderCount (state) {
        return (state.workOrders || []).filter(w => !['Completed', 'Offline'].includes(w.status)).length
      },
      todoCount (state) {
        return state.todo.filter(t => !t.done).length
      },
      riskZonesForTour () {
        return tour => {
          if (!tour) {
            return []
          }
          const seen = new Set()
          const list = []
          for (const s of (tour.steps || [])) {
            const z = this.zonesById.get(s.zoneId)
            if (!z || seen.has(z.id)) {
              continue
            }
            seen.add(z.id)
            const pct = Math.round((z.current / z.capacity) * 100)
            if (pct >= z.warnPct) {
              list.push({ ...z, pct })
            }
          }
          return list
        }
      },
    },
    actions: {
      bootstrap () {
        this.toast('Local mock data loaded', 'success')
      },
      selectZone (id) {
        this.selected.zoneId = id
        const z = this.zonesById.get(id)
        if (z) {
          eventBus.emit('zone:select', { zoneId: id })
          eventBus.emit('apps:museum-flow:select_zone', { zoneId: id, zoneName: z.name })
        }
      },
      selectTour (id) {
        this.selected.tourId = id
        const t = (this.tours || []).find(x => x.id === id)
        if (t) {
          eventBus.emit('tour:select', { tourId: id })
        }
      },
      selectExhibit (id) {
        this.selected.exhibitId = id
        const e = (this.exhibits || []).find(x => x.id === id)
        if (e) {
          eventBus.emit('exhibit:select', { exhibitId: id })
        }
      },
      selectPlan (id) {
        this.selected.planId = id
        const p = (this.switchPlans || []).find(x => x.id === id)
        if (p) {
          eventBus.emit('plan:select', { planId: id })
        }
      },
      selectSwitch (id) {
        this.selectPlan(id)
      },
      selectDrill (id) {
        this.selected.drillId = id
        const d = (this.drillSessions || []).find(x => x.id === id)
        if (d) {
          eventBus.emit('drill:select', { drillId: id })
        }
      },
      clearSelection () {
        this.selected = { zoneId: null, tourId: null, exhibitId: null, planId: null, drillId: null }
      },
      setThreshold (zoneId, key, value) {
        const zone = this.zonesById.get(zoneId)
        if (!zone) {
          return
        }
        if (key === 'warnPct') {
          zone.warnPct = Number(value) || 75
        }
        if (key === 'critPct') {
          zone.critPct = Number(value) || 90
        }
        this.thresholds[zoneId] = { ...zone }
      },
      updateZoneThresholds (payload) {
        const { zoneId, warnPct, critPct } = payload
        const zone = this.zonesById.get(zoneId)
        if (!zone) {
          return undefined
        }
        if (warnPct !== undefined) {
          zone.warnPct = Number(warnPct) || 75
        }
        if (critPct !== undefined) {
          zone.critPct = Number(critPct) || 90
        }
        this.thresholds[zoneId] = { ...zone }
        return zone
      },
      applyThresholds () {
        eventBus.emit('thresholds:apply', { count: Object.keys(this.thresholds).length })
        this.toast('Thresholds updated', 'success')
      },
      bumpZone (zoneId, delta) {
        const zone = this.zonesById.get(zoneId)
        if (!zone) {
          return undefined
        }
        zone.current = Math.max(0, Math.min(zone.capacity, zone.current + delta))
        const pct = Math.round((zone.current / zone.capacity) * 100)
        const alert = pct >= zone.critPct ? 'Critical' : (pct >= zone.warnPct ? 'Warning' : 'Normal')
        this.toast(`${zone.name} current ${zone.current}/${zone.capacity} (${pct}%) · ${alert}`, alert === 'Normal' ? 'success' : 'warning')
        eventBus.emit('zone:bump', { zoneId, delta, current: zone.current })
        return zone
      },
      bumpZoneCurrent (payload) {
        const { zoneId, delta } = payload
        return this.bumpZone(zoneId, delta)
      },
      advanceTourStatus (tourId) {
        const t = (this.tours || []).find(x => x.id === tourId)
        if (!t) {
          return
        }
        const flow = { 'Pending': 'In Progress', 'In Progress': 'Ended', 'Ended': 'Ended' }
        const next = flow[t.status]
        if (!next) {
          return
        }
        t.status = next
        this.toast(`Batch ${t.code} status → ${next}`, next === 'Ended' ? 'success' : 'info')
        eventBus.emit('tour:advance', { tourId, status: next })
        return next
      },
      addTodo (payload) {
        const id = mfMakeId('todo')
        const newTodo = {
          id,
          type: 'todo',
          title: payload.title,
          severity: payload.severity || 'info',
          status: 'pending',
          dueAt: payload.dueAt || '',
          tags: payload.tags || [],
          action: payload.action || '',
          path: payload.path || '',
          createdAt: mfNowStamp(),
          meta: {},
        }
        this.unifiedTasks.unshift(newTodo)
        this.todo.push({
          id,
          title: payload.title,
          severity: payload.severity || 'info',
          dueAt: payload.dueAt || '',
          path: payload.path || '',
          action: payload.action || '',
          tags: payload.tags || [],
          done: false,
        })
        this.toast('Todo added', 'success')
        eventBus.emit('todo:add', { id, ...payload })
      },
      createTodo (payload) {
        this.addTodo(payload)
      },
      toggleTodo (todoId) {
        const todo = this.todo.find(t => t.id === todoId)
        if (!todo) {
          return
        }
        todo.done = !todo.done
        const unified = this.unifiedTasks.find(t => t.id === todoId)
        if (unified) {
          unified.status = todo.done ? 'completed' : 'pending'
        }
        this.todo.sort((a, b) => Number(a.done) - Number(b.done))
        eventBus.emit('todo:toggle', { todoId, done: todo.done })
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
        eventBus.emit('todo:toggle', { todoId, done })
        return done
      },
      createWorkOrder (payload) {
        const id = mfMakeId('wo')
        const wo = {
          id,
          exhibitId: payload.exhibitId,
          title: payload.title,
          priority: payload.priority || 'P2',
          status: 'Pending',
          owner: payload.owner || 'Unassigned',
          createdAt: mfNowStamp(),
          dueAt: payload.dueAt || '',
          steps: [
            { label: 'On-site inspection and data collection', done: false },
            { label: 'Develop handling plan', done: false },
            { label: 'Execute repair', done: false },
            { label: 'Acceptance and regression', done: false },
          ],
          logs: [],
        }
        this.workOrders.unshift(wo)
        this.unifiedTasks.unshift({
          id,
          type: 'workOrder',
          title: wo.title,
          severity: wo.priority === 'P0' ? 'critical' : (wo.priority === 'P1' ? 'warning' : 'info'),
          status: 'pending',
          priority: wo.priority,
          owner: wo.owner,
          dueAt: wo.dueAt,
          createdAt: wo.createdAt,
          tags: ['Work Order'],
          path: '/apps/museum-flow/exhibit-health',
          exhibitId: wo.exhibitId,
          meta: { workOrderSteps: wo.steps, logs: wo.logs },
        })
        this.toast('Work order created', 'success')
        eventBus.emit('wo:create', { id, ...payload })
      },
      advanceWorkOrder (woId) {
        const wo = this.workOrders.find(w => w.id === woId)
        if (!wo) {
          return
        }
        const flow = { 'Pending': 'In Progress', 'In Progress': 'Pending Review', 'Pending Review': 'Completed', 'Completed': 'Completed' }
        const next = flow[wo.status]
        if (!next) {
          return
        }
        wo.status = next
        wo.logs.push({ at: mfShortStamp(), text: `Status → ${next}` })
        const unified = this.unifiedTasks.find(t => t.id === woId)
        if (unified) {
          unified.status = next === 'Pending' ? 'pending' : next === 'In Progress' ? 'inProgress' : next === 'Pending Review' ? 'reviewing' : 'completed'
        }
        this.toast(`Work order status → ${next}`, next === 'Completed' ? 'success' : 'info')
        eventBus.emit('wo:advance', { woId, status: next })
        return next
      },
      addSwitchTask (planId, payload) {
        const plan = this.switchPlans.find(p => p.id === planId)
        if (!plan) {
          return
        }
        const id = mfMakeId('sw-task')
        plan.tasks.push({
          id,
          label: payload.label,
          owner: payload.owner || 'Unassigned',
          dueAt: payload.dueAt || '',
          status: 'Pending',
        })
        this.toast('Switch task added', 'success')
        eventBus.emit('switch-task:add', { planId, taskId: id })
      },
      toggleSwitchTask (taskId) {
        for (const plan of this.switchPlans) {
          const task = plan.tasks.find(t => t.id === taskId)
          if (task) {
            task.status = task.status === 'Completed' ? 'Pending' : 'Completed'
            eventBus.emit('switch-task:toggle', { taskId, status: task.status })
            return
          }
        }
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
        this.toast(`Rectification status → ${next}`, next === 'Completed' ? 'success' : 'info')
        eventBus.emit('rect:advance', { rectId, status: next })
        return next
      },
      addRectification (payload) {
        const { drillId, title, owner, dueAt, severity, note } = payload
        const drill = this.drillSessions.find(d => d.id === drillId)
        if (!drill) {
          return undefined
        }
        const id = mfMakeId('rc')
        drill.rectifications.push({
          id,
          title,
          owner: owner || 'Unassigned',
          dueAt: dueAt || '',
          status: 'Pending',
          severity: severity || 'info',
          note: note || '',
        })
        this.unifiedTasks.unshift({
          id,
          type: 'corrective',
          title,
          severity: severity === 'warning' ? 'warning' : 'info',
          status: 'pending',
          owner: owner || 'Unassigned',
          dueAt: dueAt || '',
          createdAt: mfNowStamp(),
          tags: ['Rectification'],
          path: '/apps/museum-flow/drill-score',
          drillId,
          meta: { severity, note: note || '' },
        })
        this.toast('Rectification item added', 'success')
        eventBus.emit('rect:add', { drillId, rectId: id })
        return id
      },
      toggleCommandPalette (show) {
        this.showCommandPalette = show === undefined ? !this.showCommandPalette : show
        if (this.showCommandPalette) {
          this.commandQuery = ''
        }
      },
      handleCommand (command) {
        const q = command.toLowerCase().trim()
        if (q.includes('capacity') || q.includes('zone')) {
          const zone = this.zones.find(z => z.name.toLowerCase().includes(q))
          if (zone) {
            this.selectZone(zone.id)
            return { type: 'navigate', path: '/apps/museum-flow/capacity', target: zone }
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
            this.selectExhibit(exhibit.id)
            return { type: 'navigate', path: '/apps/museum-flow/exhibit-health', target: exhibit }
          }
        }
        return { type: 'navigate', path: '/apps/museum-flow' }
      },
      showToast (message, color = 'success') {
        this.toastState = { visible: true, message, color }
        setTimeout(() => {
          this.toastState.visible = false
        }, 3000)
      },
      toast (message, color = 'success') {
        this.showToast(message, color)
        const level = color === 'error' ? 'error' : (color === 'warning' ? 'warning' : 'info')
        eventBus.emit('activity:push', { at: mfShortStamp(), level, text: message })
      },
      logActivity (entry) {
        this.activity.unshift({ id: mfMakeId('act'), ...entry })
      },
      resetSession () {
        const fresh = createMuseumFlowSeed()
        Object.assign(this, fresh, {
          selected: { zoneId: null, tourId: null, exhibitId: null, planId: null, drillId: null },
          thresholds: {},
          toastState: { visible: false, message: '', color: 'success' },
        })
        this.bootstrap()
      },
      viewCapacity () {
        eventBus.emit('apps:museum-flow:view_capacity', { target: 'capacity' })
      },
      viewExhibitHealth () {
        eventBus.emit('apps:museum-flow:view_exhibit_health', { target: 'exhibit_health' })
      },
      viewTourBatch () {
        eventBus.emit('apps:museum-flow:view_tour_batch', { target: 'tour_batch' })
      },
      advanceTour () {
        eventBus.emit('apps:museum-flow:advance_tour', {})
      },
      createWorkOrder () {
        eventBus.emit('apps:museum-flow:create_work_order', {})
      },
      viewDrillScore () {
        eventBus.emit('apps:museum-flow:view_drill_score', { target: 'drill_score' })
      },
      advanceRectification () {
        eventBus.emit('apps:museum-flow:advance_rectification', {})
      },
      handleCommand () {
        eventBus.emit('apps:museum-flow:handle_command', {})
      },
      viewExhibitionSwitch () {
        eventBus.emit('apps:museum-flow:view_exhibition_switch', { target: 'exhibition_switch' })
      },
      advanceWorkOrder () {
        eventBus.emit('apps:museum-flow:advance_work_order', {})
      },
      bumpZone () {
        eventBus.emit('apps:museum-flow:bump_zone', {})
      },
      updateThresholds () {
        eventBus.emit('apps:museum-flow:update_thresholds', {})
      },
      viewOverview () {
        eventBus.emit('apps:museum-flow:view_overview', { target: 'overview' })
      },
      createTodo () {
        eventBus.emit('apps:museum-flow:create_todo', {})
      },
      addRectification () {
        eventBus.emit('apps:museum-flow:add_rectification', {})
      },
    },
  })()
}
