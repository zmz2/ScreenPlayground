import { defineStore } from 'pinia'
import {
  cloneUoValue,
  uoMakeId,
  uoNowStamp,
  uoTicketStatusFlow,
  utilityOutageSeed,
} from '@/apps/utility-outage/data/utilityOutageMock'
import { mockLatency } from '@/apps/utility-outage/services/mockApi'
import { eventBus } from '@/shared/controller'
import { createSessionRng, pickByRng, randomInt, shuffleByRng } from '@/shared/utils/sessionRandom'

const sessionRng = createSessionRng()
function createStateFromSeed () {
  return {
    ready: false,
    loading: false,
    error: '',

    orgName: utilityOutageSeed.orgName,
    operator: utilityOutageSeed.operator,
    hotline: utilityOutageSeed.hotline,
    refreshedAt: utilityOutageSeed.refreshedAt,
    workbench: cloneUoValue(utilityOutageSeed.workbench),

    repairProgressViewed: false,

    tickets: cloneUoValue(utilityOutageSeed.tickets),
    selectedTicketId: utilityOutageSeed.tickets[0]?.id || '',

    assets: cloneUoValue(utilityOutageSeed.assets),
    impactTemplates: cloneUoValue(utilityOutageSeed.impactTemplates),
    selectedAssetIds: [],

    resources: cloneUoValue(utilityOutageSeed.resources),
    dispatchOrders: cloneUoValue(utilityOutageSeed.dispatchOrders),

    broadcast: cloneUoValue(utilityOutageSeed.broadcast),

    // Drafts
    ticketDraft: {
      title: '',
      utility: 'Electric',
      location: '',
      severity: 'Normal',
      reporter: 'Manual Entry',
      notes: '',
    },
    impactDraft: {
      selectedAssetIds: [],
      templateId: '',
    },
    dispatchDraft: {
      crewId: '',
      vehicles: [],
      materials: [],
      eta: '',
      memo: '',
    },
    broadcastDraft: {
      ticketId: utilityOutageSeed.tickets[0]?.id || '',
      templateId: utilityOutageSeed.broadcast.templates[0]?.id || '',
      channels: [],
      audience: 'Users in affected area',
      vars: {
        org: utilityOutageSeed.orgName,
        hotline: utilityOutageSeed.hotline,
        ticketId: utilityOutageSeed.tickets[0]?.id || '',
        area: 'Xinqiao District',
        etaArrive: '',
        etaRestore: '',
        restoredAt: '',
        measure: 'Isolate fault section',
      },
    },
    restorationDraft: {
      ticketId: '',
      confirmedAt: '',
      confirmer: '',
      method: '',
      notes: '',
      checklist: {
        scadaNormal: false,
        linePatrolDone: false,
        customerCallback: false,
        loadStable15m: false,
      },
      evidenceNote: '',
      evidenceType: 'On-site photo',
      evidenceName: '',
    },

    actionFeed: [],
  }
}

function pushFeed (store, title, detail) {
  store.actionFeed.unshift({
    id: uoMakeId('feed'),
    title,
    detail,
    time: uoNowStamp(),
  })
  store.actionFeed = store.actionFeed.slice(0, 12)
}

function nextInFlow (flow, status) {
  const idx = flow.indexOf(status)
  if (idx === -1) {
    return status
  }
  return flow[Math.min(flow.length - 1, idx + 1)]
}

function canAdvance (status) {
  return status !== 'Closed'
}

function getTicketById (tickets, id) {
  return tickets.find(t => t.id === id) || null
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

export const useUtilityOutageStore = defineStore('utility-outage', {
  state: () => createStateFromSeed(),
  getters: {
    statusFlow () {
      return uoTicketStatusFlow
    },
    selectedTicket (state) {
      return state.tickets.find(t => t.id === state.selectedTicketId) || state.tickets[0] || null
    },
    ticketsByStatus (state) {
      return state.tickets.reduce((acc, t) => {
        acc[t.status] = acc[t.status] || []
        acc[t.status].push(t)
        return acc
      }, {})
    },
    openTicketCount (state) {
      return state.tickets.filter(t => t.status !== 'Closed').length
    },
    impactedAssetsForSelected () {
      const ticket = this.selectedTicket
      if (!ticket?.impact_asset_ids) {
        return []
      }
      return this.assets.filter(a => ticket.impact_asset_ids.includes(a.id))
    },
    impactedStatsForSelected () {
      const impacted = this.impactedAssetsForSelected
      const byType = impacted.reduce((acc, a) => {
        acc[a.type] = (acc[a.type] || 0) + 1
        return acc
      }, {})
      const byPriority = impacted.reduce((acc, a) => {
        acc[a.priority] = (acc[a.priority] || 0) + 1
        return acc
      }, {})
      const loadKw = impacted.reduce((sum, a) => sum + (Number(a.loadKw) || 0), 0)
      return {
        count: impacted.length,
        loadKw,
        byType,
        byPriority,
      }
    },
    dispatchOrdersForSelected () {
      const ticket = this.selectedTicket
      if (!ticket) {
        return []
      }
      return this.dispatchOrders.filter(o => o.ticketId === ticket.id)
    },
    crewById (state) {
      const map = new Map()
      for (const c of state.resources.crews) {
        map.set(c.id, c)
      }
      return map
    },
    materialById (state) {
      const map = new Map()
      for (const m of state.resources.materials) {
        map.set(m.id, m)
      }
      return map
    },
    vehicleById (state) {
      const map = new Map()
      for (const v of state.resources.vehicles) {
        map.set(v.id, v)
      }
      return map
    },
    availableCrews (state) {
      return state.resources.crews.filter(c => c.status === 'Available' || c.status === 'Standby')
    },
    broadcastTemplates (state) {
      return state.broadcast.templates || []
    },
    broadcastPushesForSelected () {
      const id = this.selectedTicket?.id || ''
      return this.broadcast.pushes.filter(p => p.ticketId === id)
    },
    nextStatusForSelected () {
      const t = this.selectedTicket
      if (!t) {
        return ''
      }
      return nextInFlow(this.statusFlow, t.status)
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
      pushFeed(this, 'Loading local mock', 'Work orders, impact areas, dispatch resources, broadcast templates and restoration confirmation drafts have been initialized.')
      eventBus.emit('apps:utility-outage:view_home', {
        ticketCount: this.tickets.length,
        openTicketCount: this.openTicketCount,
      })
    },
    resetDemo () {
      this.ready = false
      this.bootstrap({ force: true })
    },
    refreshStamp () {
      this.refreshedAt = uoNowStamp()
      pushFeed(this, 'Refresh situation time', `Refresh time has been updated to ${this.refreshedAt}.`)
      eventBus.emit('apps:utility-outage:refresh_stamp', {
        refreshedAt: this.refreshedAt,
      })
    },
    selectTicket (id) {
      if (!id) {
        return
      }
      this.selectedTicketId = id
      this.broadcastDraft.ticketId = id
      this.broadcastDraft.vars.ticketId = id
      const ticket = this.selectedTicket
      if (ticket?.location) {
        this.broadcastDraft.vars.area = ticket.location
      }
      pushFeed(this, 'Select work order', `Selected ${id}.`)
      eventBus.emit('apps:utility-outage:select_ticket', {
        ticketId: id,
      })
    },
    setTicketDraft (patch = {}) {
      this.ticketDraft = { ...this.ticketDraft, ...patch }
    },
    createTicket () {
      const title = String(this.ticketDraft.title || '').trim()
      const location = String(this.ticketDraft.location || '').trim()
      if (!title || !location) {
        this.error = 'Please fill in work order title and fault location.'
        return
      }
      this.error = ''
      const id = `TCK-${new Date().toISOString().slice(2, 10).replace(/-/g, '')}-${String(this.tickets.length + 1).padStart(3, '0')}`
      const now = uoNowStamp()
      const ticket = {
        id,
        title,
        utility: String(this.ticketDraft.utility || 'Electric'),
        reporter: String(this.ticketDraft.reporter || 'Manual Entry'),
        location,
        createdAt: now,
        updatedAt: now,
        severity: String(this.ticketDraft.severity || 'Normal'),
        status: 'To Dispatch',
        impact_asset_ids: [],
        notes: String(this.ticketDraft.notes || ''),
        timeline: [
          { time: now, action: 'Work order created', detail: 'Source: manual entry (local mock).' },
        ],
        dispatch: { orderIds: [] },
        restoration: {
          confirmedAt: '',
          confirmer: '',
          method: '',
          notes: '',
          checklist: {
            scadaNormal: false,
            linePatrolDone: false,
            customerCallback: false,
            loadStable15m: false,
          },
          evidence: [],
        },
      }
      this.tickets.unshift(ticket)
      this.selectedTicketId = ticket.id
      this.ticketDraft = {
        title: '',
        utility: 'Electric',
        location: '',
        severity: 'Normal',
        reporter: 'Manual Entry',
        notes: '',
      }
      pushFeed(this, 'New work order', `${ticket.id} created, status: To Dispatch.`)
      eventBus.emit('apps:utility-outage:create_ticket', {
        ticketId: ticket.id,
        severity: ticket.severity,
      })
    },
    appendTimeline (ticketId, action, detail) {
      const t = getTicketById(this.tickets, ticketId)
      if (!t) {
        return
      }
      t.timeline = t.timeline || []
      t.timeline.unshift({
        time: uoNowStamp(),
        action: String(action || '').trim() || 'Record',
        detail: String(detail || '').trim(),
      })
      t.updatedAt = uoNowStamp()
      eventBus.emit('apps:utility-outage:append_timeline', {
        ticketId,
        action,
      })
    },
    advanceSelectedTicket () {
      const t = this.selectedTicket
      if (!t) {
        this.error = 'Please select a work order first.'
        return
      }
      if (!canAdvance(t.status)) {
        this.error = 'Work order is closed and cannot advance status.'
        return
      }
      const next = nextInFlow(this.statusFlow, t.status)
      if (next === t.status) {
        this.error = 'Work order is already in final state.'
        return
      }
      this.error = ''
      t.status = next
      t.updatedAt = uoNowStamp()
      this.appendTimeline(t.id, 'Status advance', `Status flow: ${t.status}.`)
      pushFeed(this, 'Status advance', `${t.id} -> ${t.status}.`)
      eventBus.emit('apps:utility-outage:advance_ticket', {
        ticketId: t.id,
        status: t.status,
      })
    },
    setImpactDraft (patch = {}) {
      this.impactDraft = { ...this.impactDraft, ...patch }
    },
    clearImpactDraft () {
      this.impactDraft = { selectedAssetIds: [], templateId: '' }
    },
    toggleAssetSelection (assetId) {
      const idx = this.impactDraft.selectedAssetIds.indexOf(assetId)
      this.impactDraft.selectedAssetIds = idx === -1 ? [...this.impactDraft.selectedAssetIds, assetId] : this.impactDraft.selectedAssetIds.filter(id => id !== assetId)
      eventBus.emit('apps:utility-outage:assets-selected', {
        assetId,
        selectedCount: this.impactDraft.selectedAssetIds.length,
      })
    },
    selectAllAssets () {
      this.impactDraft.selectedAssetIds = this.assets.map(a => a.id)
    },
    clearAllAssets () {
      this.impactDraft.selectedAssetIds = []
    },
    applyTemplate (templateId) {
      const template = this.impactTemplates.find(t => t.id === templateId)
      if (template) {
        this.impactDraft.selectedAssetIds = [...template.asset_ids]
        this.impactDraft.templateId = templateId
      }
    },
    associateAssetsToTicket ({ linkToSelected = true } = {}) {
      const assetIds = this.impactDraft.selectedAssetIds || []
      if (assetIds.length === 0) {
        this.error = 'Please select at least one asset.'
        return
      }
      this.error = ''
      if (linkToSelected && this.selectedTicket) {
        this.linkAssetsToTicket(this.selectedTicket.id, assetIds)
      }
      this.clearImpactDraft()
      pushFeed(this, 'Assets associated', `${assetIds.length} assets have been associated to the work order.`)
      eventBus.emit('apps:utility-outage:assets-associated', {
        ticketId: this.selectedTicket?.id,
        assetCount: assetIds.length,
      })
    },
    linkAssetsToTicket (ticketId, assetIds) {
      const t = getTicketById(this.tickets, ticketId)
      if (!t) {
        return
      }
      t.impact_asset_ids = [...assetIds]
      t.updatedAt = uoNowStamp()
      const stats = this.assets.filter(a => assetIds.includes(a.id))
      const loadKw = stats.reduce((sum, a) => sum + (Number(a.loadKw) || 0), 0)
      this.appendTimeline(ticketId, 'Associated impact assets', `Associated ${stats.length} assets, total load ${Math.round(loadKw)}kW.`)
      pushFeed(this, 'Associated impact assets', `${ticketId} associated ${stats.length} assets.`)
      eventBus.emit('apps:utility-outage:assets-associated', {
        ticketId,
        assetCount: stats.length,
        loadKw,
      })
    },
    setDispatchDraft (patch = {}) {
      this.dispatchDraft = { ...this.dispatchDraft, ...patch }
    },
    toggleDispatchMaterial (materialId, qty) {
      const list = Array.isArray(this.dispatchDraft.materials) ? this.dispatchDraft.materials : []
      const idx = list.findIndex(i => i.materialId === materialId)
      const nextQty = Math.max(0, Math.floor(Number(qty) || 0))
      if (idx === -1) {
        if (nextQty > 0) {
          this.dispatchDraft.materials = [...list, { materialId, qty: nextQty }]
        }
      } else if (nextQty === 0) {
        this.dispatchDraft.materials = list.filter(i => i.materialId !== materialId)
      } else {
        this.dispatchDraft.materials = list.map(i => i.materialId === materialId ? { ...i, qty: nextQty } : i)
      }
    },
    async createDispatchForSelected () {
      const t = this.selectedTicket
      if (!t) {
        return
      }
      if (t.status !== 'To Dispatch' && t.status !== 'Dispatched') {
        this.error = 'Current work order is not in dispatchable state (To Dispatch/Dispatched).'
        return
      }
      const crewId = String(this.dispatchDraft.crewId || '').trim()
      if (!crewId) {
        this.error = 'Please select a repair crew.'
        return
      }

      this.error = ''
      this.loading = true
      await mockLatency()
      this.loading = false

      const now = uoNowStamp()
      const order = {
        id: `DSP-${new Date().toISOString().slice(2, 10).replace(/-/g, '')}-${String(this.dispatchOrders.length + 1).padStart(3, '0')}`,
        ticketId: t.id,
        createdAt: now,
        crewId,
        vehicles: cloneUoValue(this.dispatchDraft.vehicles || []),
        materials: cloneUoValue(this.dispatchDraft.materials || []),
        eta: String(this.dispatchDraft.eta || ''),
        memo: String(this.dispatchDraft.memo || ''),
        status: 'Vehicle dispatched',
      }

      // Material stock deduction (mock)
      for (const pick of order.materials) {
        const material = this.resources.materials.find(m => m.id === pick.materialId)
        if (material) {
          material.stock = Math.max(0, Number(material.stock || 0) - Number(pick.qty || 0))
        }
      }

      const crew = this.resources.crews.find(c => c.id === crewId)
      if (crew) {
        crew.status = 'En route'
        crew.last = t.location
      }
      for (const vid of order.vehicles) {
        const v = this.resources.vehicles.find(vv => vv.id === vid)
        if (v) {
          v.status = 'En route'
        }
      }

      this.dispatchOrders.unshift(order)
      t.dispatch = t.dispatch || { orderIds: [] }
      t.dispatch.orderIds = t.dispatch.orderIds || []
      t.dispatch.orderIds.unshift(order.id)
      t.status = 'Dispatched'
      t.updatedAt = now
      this.appendTimeline(t.id, 'Dispatch complete', `Dispatched to ${crew?.name || crewId}, dispatch order ${order.id}.`)
      pushFeed(this, 'Dispatch complete', `${t.id} dispatched: ${crew?.name || crewId}.`)
      eventBus.emit('apps:utility-outage:create_dispatch', {
        ticketId: t.id,
        orderId: order.id,
        crewId,
      })

      this.dispatchDraft = {
        crewId: '',
        vehicles: [],
        materials: [],
        eta: '',
        memo: '',
      }
    },
    markSelectedRepairStart () {
      const t = this.selectedTicket
      if (!t) {
        this.error = 'Please select a work order first.'
        return
      }
      if (t.status !== 'Dispatched') {
        this.error = 'Only dispatched work orders can enter repair in progress.'
        return
      }
      this.error = ''
      t.status = 'Repair in progress'
      t.updatedAt = uoNowStamp()
      this.appendTimeline(t.id, 'Enter repair', 'Arrived and tested, starting defect elimination.')
      pushFeed(this, 'Enter repair', `${t.id} has entered repair in progress.`)
      eventBus.emit('apps:utility-outage:mark_repair_start', {
        ticketId: t.id,
      })
    },
    markSelectedReadyForRestore () {
      const t = this.selectedTicket
      if (!t) {
        this.error = 'Please select a work order first.'
        return
      }
      if (t.status !== 'Repair in progress') {
        this.error = 'Only work orders in repair can enter awaiting restoration.'
        return
      }
      this.error = ''
      t.status = 'Awaiting restoration'
      t.updatedAt = uoNowStamp()
      this.appendTimeline(t.id, 'Awaiting restoration', 'Defect elimination complete, ready for restoration, awaiting confirmation.')
      pushFeed(this, 'Enter awaiting restoration', `${t.id} has entered awaiting restoration.`)
      eventBus.emit('apps:utility-outage:mark_ready_restore', {
        ticketId: t.id,
      })
    },
    setBroadcastDraft (patch = {}) {
      const next = { ...this.broadcastDraft, ...patch }
      if (patch?.vars) {
        next.vars = { ...this.broadcastDraft.vars, ...patch.vars }
      }
      this.broadcastDraft = next
    },
    renderBroadcast (templateBody, vars) {
      const body = String(templateBody || '')
      const v = vars || {}
      return body.replace(/\{(\w+)\}/g, (_, key) => {
        const val = v[key]
        return val == null ? '' : String(val)
      })
    },
    async sendBroadcast () {
      const ticketId = String(this.broadcastDraft.ticketId || this.selectedTicket?.id || '').trim()
      const templateId = String(this.broadcastDraft.templateId || '').trim()
      const template = this.broadcast.templates.find(t => t.id === templateId)
      if (!ticketId || !template) {
        this.error = 'Please select work order and broadcast template.'
        return
      }
      const channels = (this.broadcastDraft.channels?.length ? this.broadcastDraft.channels : template.channels) || []
      if (channels.length === 0) {
        this.error = 'Please select push channels.'
        return
      }

      this.error = ''
      this.loading = true
      await mockLatency({ min: 240, max: 780 })
      this.loading = false

      const now = uoNowStamp()
      const renderedVars = {
        ...this.broadcastDraft.vars,
        org: this.orgName,
        hotline: this.hotline,
        ticketId,
      }
      const content = this.renderBroadcast(template.body, renderedVars)
      const impacted = this.selectedTicket?.id === ticketId ? this.impactedStatsForSelected.count : 0
      const targetCount = Math.max(120, impacted * 120)
      const deliveredCount = Math.max(0, Math.floor(targetCount * (0.92 + Math.random() * 0.06)))

      const push = {
        id: uoMakeId('push'),
        ticketId,
        templateId,
        createdAt: now,
        channels: cloneUoValue(channels),
        vars: cloneUoValue(renderedVars),
        audience: String(this.broadcastDraft.audience || 'Users in affected area'),
        targetCount,
        deliveredCount,
        operator: String(this.operator || 'Dispatch station'),
        content,
        contentPreview: content.slice(0, 38) + (content.length > 38 ? '...' : ''),
      }
      this.broadcast.pushes.unshift(push)
      this.appendTimeline(ticketId, 'Broadcast push', `Using template ${template.name}, channels: ${channels.join(' / ')}.`)
      pushFeed(this, 'Broadcast pushed', `${ticketId} pushed ${channels.join(' / ')}, coverage ${deliveredCount}/${targetCount}.`)
      eventBus.emit('apps:utility-outage:send_broadcast', {
        pushId: push.id,
        ticketId,
        templateId,
        channels,
        vars: cloneUoValue(renderedVars),
        targetCount,
        deliveredCount,
      })
    },
    setRestorationDraft (patch = {}) {
      const next = { ...this.restorationDraft, ...patch }
      if (patch?.checklist) {
        next.checklist = { ...this.restorationDraft.checklist, ...patch.checklist }
      }
      this.restorationDraft = next
    },
    primeRestorationDraftForSelected () {
      const t = this.selectedTicket
      if (!t) {
        return
      }
      this.restorationDraft = {
        ...this.restorationDraft,
        ticketId: t.id,
        confirmedAt: uoNowStamp(),
        confirmer: String(this.operator || ''),
      }
    },
    addEvidenceToSelectedTicket () {
      const t = this.selectedTicket
      if (!t) {
        return
      }
      const name = String(this.restorationDraft.evidenceName || '').trim()
      if (!name) {
        this.error = 'Please fill in evidence file name/description.'
        return
      }
      this.error = ''
      t.restoration = t.restoration || { evidence: [], checklist: {} }
      t.restoration.evidence = t.restoration.evidence || []
      t.restoration.evidence.unshift({
        id: uoMakeId('ev'),
        type: String(this.restorationDraft.evidenceType || 'On-site photo'),
        name,
        time: uoNowStamp(),
        note: String(this.restorationDraft.evidenceNote || ''),
      })
      this.restorationDraft.evidenceName = ''
      this.restorationDraft.evidenceNote = ''
      pushFeed(this, 'New evidence', `${t.id} added evidence: ${name}.`)
      eventBus.emit('apps:utility-outage:add_evidence', {
        ticketId: t.id,
        name,
      })
    },
    confirmRestorationForSelected () {
      const t = this.selectedTicket
      if (!t) {
        return
      }
      if (t.status !== 'Awaiting restoration') {
        this.error = 'Only work orders awaiting restoration can confirm restoration and close.'
        return
      }
      const confirmedAt = String(this.restorationDraft.confirmedAt || '').trim()
      const confirmer = String(this.restorationDraft.confirmer || '').trim()
      const method = String(this.restorationDraft.method || '').trim()
      if (!confirmedAt || !confirmer || !method) {
        this.error = 'Please fill in restoration confirmation time, confirmer, and restoration method.'
        return
      }
      const checklist = this.restorationDraft.checklist || {}
      const checklistOk = Object.values(checklist).every(Boolean)
      if (!checklistOk) {
        this.error = 'Pre-restoration checklist not all checked.'
        return
      }

      this.error = ''
      t.restoration = t.restoration || {}
      t.restoration.confirmedAt = confirmedAt
      t.restoration.confirmer = confirmer
      t.restoration.method = method
      t.restoration.notes = String(this.restorationDraft.notes || '')
      t.restoration.checklist = cloneUoValue(checklist)
      t.status = 'Closed'
      t.updatedAt = uoNowStamp()
      this.appendTimeline(t.id, 'Restoration confirmed', `Restored and closed. Confirmed by: ${confirmer}.`)
      pushFeed(this, 'Work order closed', `${t.id} closed.`)
      eventBus.emit('apps:utility-outage:confirm_restoration', {
        ticketId: t.id,
        confirmer,
      })
    },
    viewImpactArea () {
      pushFeed(this, 'View impact area', 'Navigated to impact area page.')
      eventBus.emit('apps:utility-outage:view_impact_area', { target: 'impact_area' })
    },
    viewDispatch () {
      this.repairProgressViewed = true
      pushFeed(this, 'View dispatch', 'Navigated to dispatch page.')
      eventBus.emit('apps:utility-outage:view_dispatch', { target: 'dispatch' })
    },
    viewFaultTickets () {
      pushFeed(this, 'View fault tickets', 'Navigated to fault tickets page.')
      eventBus.emit('apps:utility-outage:view_fault_tickets', { target: 'fault_tickets' })
    },
    viewBroadcast () {
      pushFeed(this, 'View broadcast', 'Navigated to broadcast page.')
      eventBus.emit('apps:utility-outage:view_broadcast', { target: 'broadcast' })
    },
    viewEvents () {
      pushFeed(this, 'View events', 'Navigated to events timeline page.')
      eventBus.emit('apps:utility-outage:view_events', { target: 'events' })
    },
    viewRestoration () {
      pushFeed(this, 'View restoration', 'Navigated to restoration confirm page.')
    },
  },
})

eventBus.on('controller:collect', payload => {
  const store = useUtilityOutageStore()
  if (payload?.app && payload.app !== 'utility-outage') {
    return
  }
  eventBus.emit('task:collected', {
    ...payload,
    app: 'utility-outage',
    state: snapshotStoreState(store),
  })
})
