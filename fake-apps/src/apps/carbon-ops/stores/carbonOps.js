import { defineStore } from 'pinia'
import { carbonOpsSeed, cloneCarbonOpsValue } from '@/apps/carbon-ops/data/carbonOpsMock'
import { eventBus } from '@/shared/controller'
import { createSessionRng, pickByRng, randomInt, shuffleByRng } from '@/shared/utils/sessionRandom'

const sessionRng = createSessionRng()
const STORAGE_KEY_TIMELINE = 'carbon-ops-action-timeline'
const STORAGE_KEY_PREFERENCES = 'carbon-ops-prefs'

function nowStamp () {
  return new Date().toLocaleString('en-US', { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false })
}

function loadFromStorage (key, fallback) {
  try {
    const raw = localStorage.getItem(key)
    if (raw) {
      return JSON.parse(raw)
    }
  } catch {}
  return fallback
}

function saveToStorage (key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {}
}

function addTimelineEntry (entry) {
  const timeline = loadFromStorage(STORAGE_KEY_TIMELINE, [])
  timeline.unshift({ ...entry, ts: entry.ts || nowStamp() })
  saveToStorage(STORAGE_KEY_TIMELINE, timeline.slice(0, 200))
  return timeline
}

function createStateFromSeed () {
  const randInt = (min, max) => randomInt(min, max, sessionRng)
  const randFloat = (min, max, dec) => Number.parseFloat(((randomInt(Math.round(min * 10), Math.round(max * 10), sessionRng) / 10)).toFixed(dec || 1))
  const randPick = arr => pickByRng(arr, sessionRng)

  const seed = cloneCarbonOpsValue(carbonOpsSeed)
  const savedTimeline = loadFromStorage(STORAGE_KEY_TIMELINE, [])
  const prefs = loadFromStorage(STORAGE_KEY_PREFERENCES, { sidebarCollapsed: false })

  // Randomize emission trend values
  seed.emissionTrend = seed.emissionTrend.map(v => randFloat(v * 0.7, v * 1.3))

  // Randomize ledger entry emission tons
  seed.ledgerEntries = seed.ledgerEntries.map(entry => ({
    ...entry,
    emissionTons: randFloat(entry.emissionTons * 0.6, entry.emissionTons * 1.4),
  }))

  // Randomize period label
  const quarters = ['Q1', 'Q2', 'Q3', 'Q4']
  const years = [2024, 2025, 2026]
  seed.periodLabel = `${randPick(years)} ${randPick(quarters)}`
  seed.refreshedAt = nowStamp()

  seed.projects = (seed.projects || []).map(pj => {
    const linkedEmissions = (pj.linkedLedgerIds || [])
      .map(id => seed.ledgerEntries.find(e => e.id === id))
      .filter(Boolean)
      .reduce((sum, e) => sum + Number(e.emissionTons || 0), 0)
    return { ...pj, actualReduction: Math.max(0, pj.baselineEmission - linkedEmissions) }
  })

  return {
    ready: false,
    orgName: seed.orgName,
    siteName: seed.siteName,
    periodLabel: seed.periodLabel,
    refreshedAt: seed.refreshedAt,
    emissionTrend: seed.emissionTrend,
    complianceCalendar: seed.complianceCalendar,
    thresholds: seed.thresholds,
    ledgerEntries: seed.ledgerEntries,
    factorVersions: seed.factorVersions,
    projects: seed.projects,
    verification: seed.verification,
    corrections: seed.corrections,
    sidebarCollapsed: prefs.sidebarCollapsed,
    selectedLedgerIds: [],
    selectedFactorLeftId: seed.factorVersions[1]?.id || seed.factorVersions[0]?.id || '',
    selectedFactorRightId: seed.factorVersions[2]?.id || seed.factorVersions[0]?.id || '',
    selectedProjectId: seed.projects[0]?.id || '',
    ledgerFilters: { keyword: '', status: 'all', scope: '' },
    actionTimeline: savedTimeline,
    correctionForm: { ledgerId: '', originalEmission: 0, correctedEmission: 0, reason: '', comment: '' },
    showCorrectionPanel: false,
    showQuickFix: false,
    impactAlert: null,
    selectedCorrectionId: '',
    supportTab: 'factor',
    currentUser: { name: 'Admin', role: 'admin' },
    // Carbon Nexus new fields
    verificationStageIndex: 0,
    collabTasks: [
      { id: 'T-001', title: 'Review Jan Ledger', assignee: 'Verifier', priority: 'High', dueDate: '2025-04-15', status: 'In Progress' },
      { id: 'T-002', title: 'Update Emission Factors', assignee: 'Admin', priority: 'Medium', dueDate: '2025-04-20', status: 'Pending' },
      { id: 'T-003', title: 'Submit Verification Application', assignee: 'Data Entry', priority: 'High', dueDate: '2025-04-10', status: 'Completed' },
    ],
    collabLog: [
      { type: 'task', message: 'Task T-001 assigned: Review Jan Ledger → Verifier', ts: '2025/04/01 09:00' },
      { type: 'status', message: 'Ledger L-003 correction approved', ts: '2025/04/02 14:30' },
      { type: 'log', message: 'Verifier advanced to on-site verification stage', ts: '2025/04/03 10:00' },
    ],
  }
}

export const useCarbonOpsStore = defineStore('carbon-ops', {
  state: () => createStateFromSeed(),

  getters: {
    totalEmission (state) {
      return state.ledgerEntries.reduce((sum, e) => sum + Number(e.emissionTons || 0), 0)
    },

    verifiedRatio (state) {
      const total = state.ledgerEntries.length
      if (total === 0) {
        return 0
      }
      const verified = state.ledgerEntries.filter(e => e.status === 'Verified' || e.status === 'Archived').length
      return Math.round((verified / total) * 100)
    },

    targetCompletion (state) {
      const totalTarget = state.projects.reduce((sum, p) => sum + Number(p.annualTarget || 0), 0)
      const totalActual = state.projects.reduce((sum, p) => sum + Number(p.actualReduction || 0), 0)
      if (totalTarget === 0) {
        return 0
      }
      return Math.round((totalActual / totalTarget) * 100)
    },

    pendingCount (state) {
      const pendingLedgers = state.ledgerEntries.filter(e => e.status === 'Pending Verification').length
      const openNc = (state.verification?.nonconformities || []).filter(nc => nc.status === 'Open').length
      const pendingCorrections = state.corrections.filter(c => c.status === 'Pending Approval').length
      return pendingLedgers + openNc + pendingCorrections
    },

    filteredLedgers (state) {
      const kw = String(state.ledgerFilters.keyword || '').trim().toLowerCase()
      return state.ledgerEntries.filter(item => {
        const matchStatus = state.ledgerFilters.status === 'all' || item.status === state.ledgerFilters.status
        const matchScope = !state.ledgerFilters.scope || item.scope === state.ledgerFilters.scope
        const haystack = [item.id, item.name, item.sourceType, item.scope, item.operator].join(' ').toLowerCase()
        const matchKw = !kw || haystack.includes(kw)
        return matchStatus && matchScope && matchKw
      })
    },

    selectedLedger (state) {
      if (!state.selectedLedgerIds || state.selectedLedgerIds.length === 0) {
        return null
      }
      const id = typeof state.selectedLedgerIds[0] === 'string' ? state.selectedLedgerIds[0] : state.selectedLedgerIds[0]?.id
      return state.ledgerEntries.find(e => e.id === id) || null
    },

    selectedFactorLeft (state) {
      return state.factorVersions.find(f => f.id === state.selectedFactorLeftId) || null
    },

    selectedFactorRight (state) {
      return state.factorVersions.find(f => f.id === state.selectedFactorRightId) || null
    },

    selectedProject (state) {
      return state.projects.find(p => p.id === state.selectedProjectId) || null
    },

    factorDiffRows (state) {
      const left = state.factorVersions.find(f => f.id === state.selectedFactorLeftId)
      const right = state.factorVersions.find(f => f.id === state.selectedFactorRightId)
      if (!left || !right) {
        return []
      }
      return [
        { label: 'Version', left: left.version, right: right.version, changed: left.version !== right.version },
        { label: 'Name', left: left.name, right: right.name, changed: left.name !== right.name },
        { label: 'Factor Value', left: `${left.factorValue} ${left.unit}`, right: `${right.factorValue} ${right.unit}`, changed: left.factorValue !== right.factorValue || left.unit !== right.unit },
        { label: 'Coverage', left: `${left.coverage}%`, right: `${right.coverage}%`, changed: left.coverage !== right.coverage },
        { label: 'Source', left: left.source, right: right.source, changed: left.source !== right.source },
      ]
    },

    factorImpactAnalysis (state) {
      const left = state.factorVersions.find(f => f.id === state.selectedFactorLeftId)
      const right = state.factorVersions.find(f => f.id === state.selectedFactorRightId)
      if (!left || !right) {
        return { count: 0, oldTotal: 0, newTotal: 0, diff: 0 }
      }

      const ledgersUsingLeft = state.ledgerEntries.filter(e => e.factorId === left.id)
      if (ledgersUsingLeft.length === 0) {
        return { count: 0, oldTotal: 0, newTotal: 0, diff: 0 }
      }

      let oldTotal = 0
      let newTotal = 0
      for (const ledger of ledgersUsingLeft) {
        oldTotal += Number(ledger.emissionTons || 0)
        newTotal += left.unit === right.unit ? Number(ledger.emissionTons || 0) * (right.factorValue / left.factorValue) : Number(ledger.emissionTons || 0)
      }
      return { count: ledgersUsingLeft.length, oldTotal: Math.round(oldTotal * 10) / 10, newTotal: Math.round(newTotal * 10) / 10, diff: Math.round((newTotal - oldTotal) * 10) / 10 }
    },

    verificationStageIndex (state) {
      const stages = state.verification?.stages || []
      const current = state.verification?.currentStage || ''
      return stages.indexOf(current)
    },

    riskAlerts (state) {
      const alerts = []
      const now = new Date()
      const stages = state.verification?.stages || []
      const stageHistory = state.verification?.stageHistory || []
      const stageIdx = stages.indexOf(state.verification?.currentStage || '')

      if (stageIdx >= 2 && stageIdx < stages.length - 1) {
        const currentStageEntry = stageHistory.find(h => h.stage === stages[stageIdx])
        if (currentStageEntry) {
          const stageDate = new Date(currentStageEntry.ts.replace(' ', 'T'))
          const diffDays = Math.floor((now - stageDate) / (1000 * 60 * 60 * 24))
          if (diffDays > state.thresholds.verificationStuckDays) {
            alerts.push({ type: 'verification_stuck', message: `Verification stuck at "${stages[stageIdx]}" for ${diffDays} days`, route: '/apps/carbon-ops/settings', severity: 'high' })
          }
        }
      }

      for (const c of state.corrections.filter(c => c.status === 'Pending Archive')) {
        const cDate = new Date(c.createdAt.replace(' ', 'T'))
        const diffDays = Math.floor((now - cDate) / (1000 * 60 * 60 * 24))
        if (diffDays > state.thresholds.correctionPendingArchiveDays) {
          alerts.push({ type: 'correction_pending_archive', message: `Correction ${c.id} pending archive for ${diffDays} days`, route: '/apps/carbon-ops/records', severity: 'medium' })
        }
      }

      for (const e of state.ledgerEntries.filter(e => e.status === 'Correction')) {
        const updateDate = new Date(e.updatedAt.replace(' ', 'T'))
        const diffDays = Math.floor((now - updateDate) / (1000 * 60 * 60 * 24))
        if (diffDays > state.thresholds.ledgerCorrectionStuckDays) {
          alerts.push({ type: 'ledger_correction_stuck', message: `Ledger "${e.name}" under correction for ${diffDays} days`, route: '/apps/carbon-ops/records', severity: 'low' })
        }
      }

      return alerts.slice(0, 3)
    },

    taskList (state) {
      const tasks = []
      for (const ledger of state.ledgerEntries.filter(e => e.status === 'Pending Verification')) {
        tasks.push({ id: `t-${ledger.id}`, type: 'todo', priority: 'high', title: `Verify Ledger ${ledger.id}`, description: `${ledger.name} - ${ledger.emissionTons} tCO2e`, action: 'verify', targetId: ledger.id })
      }
      for (const c of state.corrections.filter(c => c.status === 'Pending Approval')) {
        tasks.push({ id: `t-${c.id}`, type: 'todo', priority: 'high', title: `Approve Correction ${c.id}`, description: `Ledger ${c.ledgerId}: ${c.originalEmission} → ${c.correctedEmission} tCO2e`, action: 'approve_correction', targetId: c.id })
      }
      for (const nc of (state.verification?.nonconformities || []).filter(nc => nc.status === 'Open')) {
        tasks.push({ id: `t-${nc.id}`, type: 'todo', priority: 'medium', title: `Handle Non-conformity ${nc.id}`, description: nc.description, action: 'handle_nc', targetId: nc.id })
      }
      for (const cc of state.complianceCalendar || []) {
        const daysUntil = Math.floor((new Date(cc.date.replace(' ', 'T')) - Date.now()) / (1000 * 60 * 60 * 24))
        if (daysUntil <= 7) {
          tasks.push({ id: `t-${cc.id}`, type: 'calendar', priority: daysUntil <= 3 ? 'high' : 'medium', title: `Compliance reminder: ${cc.title}`, description: `${cc.date} - ${cc.description}`, action: 'view_calendar', targetId: cc.id })
        }
      }
      tasks.sort((a, b) => {
        const p = { high: 0, medium: 1, low: 2 }; return (p[a.priority] || 1) - (p[b.priority] || 1)
      })
      return tasks.slice(0, 10)
    },

    projectLedgerMap (state) {
      const map = {}
      for (const pj of state.projects) {
        map[pj.id] = (pj.linkedLedgerIds || []).map(id => state.ledgerEntries.find(e => e.id === id)).filter(Boolean)
      }
      return map
    },

    // Carbon Nexus new getters
    netZeroProgress (state) {
      const total = state.ledgerEntries.reduce((s, e) => s + Number(e.emissionTons || 0), 0)
      if (total === 0) {
        return 0
      }
      const target = state.thresholds?.scope1 + state.thresholds?.scope2 + state.thresholds?.scope3 || total * 2
      return Math.min(100, Math.max(0, Math.round((1 - total / target) * 100)))
    },

    carbonIntensity (state) {
      const total = state.ledgerEntries.reduce((s, e) => s + Number(e.emissionTons || 0), 0)
      return (total / 1000).toFixed(2)
    },

    riskAlerts (state) {
      const alerts = []
      for (const c of state.corrections) {
        if (c.status === 'Correction') {
          const days = Math.floor((Date.now() - new Date(c.createdAt.replace(' ', 'T')).getTime()) / (1000 * 60 * 60 * 24))
          if (days > 7) {
            alerts.push({ type: 'correction_overdue', message: `Correction ${c.id} overdue by ${days} days`, severity: 'high' })
          }
        }
      }
      for (const nc of (state.verification?.nonconformities || []).filter(nc => nc.status === 'Open')) {
        alerts.push({ type: 'nc_open', message: `Non-conformity ${nc.id} not closed`, severity: 'medium' })
      }
      return alerts
    },

    intelItems (state) {
      const items = []
      for (const alert of (state.riskAlerts || [])) {
        items.push({
          type: alert.severity === 'high' ? 'danger' : (alert.severity === 'medium' ? 'warning' : 'info'),
          message: alert.message,
          icon: alert.severity === 'high' ? 'mdi-alert' : 'mdi-information',
          color: alert.severity === 'high' ? 'red' : (alert.severity === 'medium' ? 'amber' : 'cyan'),
        })
      }
      const pending = state.corrections.filter(c => c.status === 'Pending Approval')
      if (pending.length > 0) {
        items.unshift({
          type: 'warning',
          message: `${pending.length} corrections pending approval`,
          icon: 'mdi-clock-alert',
          color: 'amber',
        })
      }
      return items.slice(0, 5)
    },

    affectedLedgerCount (state) {
      const left = state.factorVersions.find(f => f.id === state.selectedFactorLeftId)
      const right = state.factorVersions.find(f => f.id === state.selectedFactorRightId)
      if (!left || !right) {
        return 0
      }
      return state.ledgerEntries.filter(e => e.factorId === left.id || e.factorId === right.id).length
    },

    factorImpactAnalysis (state) {
      const left = state.factorVersions.find(f => f.id === state.selectedFactorLeftId)
      const right = state.factorVersions.find(f => f.id === state.selectedFactorRightId)
      if (!left || !right) {
        return { count: 0, oldTotal: 0, newTotal: 0, diff: 0 }
      }
      const affected = state.ledgerEntries.filter(e => e.factorId === left.id)
      const oldTotal = affected.reduce((s, e) => s + Number(e.emissionTons || 0), 0)
      const ratio = right.factorValue / left.factorValue
      const newTotal = oldTotal * ratio
      return {
        count: affected.length,
        oldTotal: Math.round(oldTotal * 1000) / 1000,
        newTotal: Math.round(newTotal * 1000) / 1000,
        diff: Math.round((newTotal - oldTotal) * 1000) / 1000,
      }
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
      eventBus.emit('apps:carbon-ops:view_home', { route: '/apps/carbon-ops' })
    },

    recalculateProjects () {
      for (const pj of this.projects) {
        const linkedEmissions = (pj.linkedLedgerIds || [])
          .map(id => this.ledgerEntries.find(e => e.id === id))
          .filter(Boolean)
          .reduce((sum, e) => sum + Number(e.emissionTons || 0), 0)
        pj.actualReduction = Math.max(0, pj.baselineEmission - linkedEmissions)
      }
    },

    addTimelineEntry (entry) {
      this.actionTimeline = addTimelineEntry(entry)
    },

    showImpactAlert (message) {
      this.impactAlert = { message, show: true }
      setTimeout(() => {
        this.impactAlert = null
      }, 5000)
    },

    dismissImpactAlert () {
      this.impactAlert = null
    },

    setLedgerFilters (patch = {}) {
      this.ledgerFilters = { ...this.ledgerFilters, ...patch }
      eventBus.emit('apps:carbon-ops:set_ledger_filters', { filters: { ...this.ledgerFilters } })
    },

    selectLedger (idOrIds) {
      if (Array.isArray(idOrIds)) {
        this.selectedLedgerIds = idOrIds
      } else if (idOrIds) {
        this.selectedLedgerIds = [idOrIds]
      }
      eventBus.emit('apps:carbon-ops:select_ledger', { ledgerIds: this.selectedLedgerIds })
    },

    updateLedgerStatus (id, nextStatus, operator = 'System') {
      const item = this.ledgerEntries.find(e => e.id === id)
      if (!item) {
        return
      }
      if (item.locked && nextStatus !== item.status) {
        return
      }

      const oldStatus = item.status
      item.status = nextStatus
      item.updatedAt = nowStamp()
      item.operator = operator
      item.auditLog.push({ ts: nowStamp(), operator, action: 'Status Change', from: oldStatus, to: nextStatus })

      this.addTimelineEntry({ type: 'ledger_status_change', message: `${operator} changed ledger #${id} from [${oldStatus}] to [${nextStatus}]`, route: '/apps/carbon-ops/records' })
      this.recalculateProjects()
      eventBus.emit('apps:carbon-ops:update_ledger_status', { ledgerId: id, status: nextStatus })
    },

    createCorrection (ledgerId, correctedEmission = 0, reason = 'Data Error', operator = 'System') {
      const ledger = this.ledgerEntries.find(e => e.id === ledgerId)
      if (!ledger) {
        return null
      }

      const existing = this.corrections.filter(c => c.ledgerId === ledgerId && !['Approved', 'Rejected'].includes(c.status))
      if (existing.length > 0) {
        return existing[0]
      }

      const correction = {
        id: `C-${String(this.corrections.length + 1).padStart(3, '0')}`,
        ledgerId,
        originalEmission: ledger.emissionTons,
        correctedEmission: correctedEmission || ledger.emissionTons,
        reason,
        status: 'Pending Approval',
        approvalComment: '',
        createdAt: nowStamp(),
        approver: '',
        auditLog: [{ ts: nowStamp(), operator, action: 'Created', detail: `Created correction from ledger ${ledgerId}, reason: ${reason}` }],
      }

      this.corrections.push(correction)
      this.updateLedgerStatus(ledgerId, 'Correction', operator)
      this.addTimelineEntry({ type: 'correction_created', message: `${operator} created correction ${correction.id} (linked ledger #${ledgerId})`, route: '/apps/carbon-ops/records' })

      eventBus.emit('apps:carbon-ops:create_correction', { correctionId: correction.id, ledgerId })
      this.recalculateProjects()
      return correction
    },

    batchCreateCorrections (ledgerIds, reason = 'Data Error', operator = 'System') {
      const results = []
      for (const id of ledgerIds) {
        const correction = this.createCorrection(id, 0, reason, operator)
        if (correction) {
          results.push(correction)
        }
      }
      return results
    },

    advanceCorrection (id, operator = 'System') {
      const c = this.corrections.find(x => x.id === id)
      if (!c) {
        return
      }
      const flow = { 'Pending Approval': 'Under Approval', 'Under Approval': 'Pending Archive', 'Pending Archive': 'Approved' }
      const next = flow[c.status]
      if (!next) {
        return
      }

      const oldStatus = c.status
      c.status = next
      c.approver = operator
      c.auditLog.push({ ts: nowStamp(), operator, action: 'Advanced', detail: `${oldStatus} → ${next}` })
      this.addTimelineEntry({ type: 'correction_stage_change', message: `${operator} advanced correction ${c.id} from [${oldStatus}] to [${next}]`, route: '/apps/carbon-ops/records' })

      if (next === 'Approved') {
        this.finalizeCorrection(c)
      }
      eventBus.emit('apps:carbon-ops:advance_correction', { correctionId: id, status: next })
    },

    rejectCorrection (id, comment = '', operator = 'System') {
      const c = this.corrections.find(x => x.id === id)
      if (!c) {
        return
      }
      const oldStatus = c.status
      c.status = 'Rejected'
      c.approvalComment = comment
      c.auditLog.push({ ts: nowStamp(), operator, action: 'Rejected', detail: `From ${oldStatus} rejected, reason: ${comment}` })
      this.updateLedgerStatus(c.ledgerId, 'Pending Verification', operator)
      this.addTimelineEntry({ type: 'correction_rejected', message: `${operator} rejected correction ${c.id}`, route: '/apps/carbon-ops/records' })
      eventBus.emit('apps:carbon-ops:reject_correction', { correctionId: id })
    },

    finalizeCorrection (correction) {
      const ledger = this.ledgerEntries.find(e => e.id === correction.ledgerId)
      if (!ledger) {
        return
      }
      const oldEmission = ledger.emissionTons
      ledger.emissionTons = correction.correctedEmission
      ledger.updatedAt = nowStamp()
      ledger.auditLog.push({ ts: nowStamp(), operator: 'System', action: 'Correction Archived', from: `${oldEmission} tCO2e`, to: `${correction.correctedEmission} tCO2e` })
      this.updateLedgerStatus(correction.ledgerId, 'Verified', 'System')
      this.recalculateProjects()
      this.addTimelineEntry({ type: 'correction_archived', message: `Correction ${correction.id} archived, ledger #${correction.ledgerId} emission ${oldEmission} → ${correction.correctedEmission} tCO2e`, route: '/apps/carbon-ops/records' })
    },

    selectFactorVersion (versionId, slot = 'left') {
      if (slot === 'right') {
        this.selectedFactorRightId = versionId
      } else {
        this.selectedFactorLeftId = versionId
      }
    },

    selectProject (id) {
      if (!id) {
        return
      }
      this.selectedProjectId = id
      eventBus.emit('apps:carbon-ops:select_project', { projectId: id })
    },

    selectCorrection (id) {
      if (!id) {
        return
      }
      this.selectedCorrectionId = id
    },

    refreshProjects () {
      this.recalculateProjects()
      eventBus.emit('apps:carbon-ops:refresh_projects', { ts: nowStamp() })
    },

    advanceVerificationStage (operator = 'System') {
      const stages = this.verification?.stages || []
      const currentIdx = this.verificationStageIndex
      if (currentIdx < 0 || currentIdx >= stages.length - 1) {
        return
      }

      const nextStage = stages[currentIdx + 1]
      if (nextStage === 'On-site Verification') {
        for (const ledgerId of this.verification.linkedLedgerIds || []) {
          const ledger = this.ledgerEntries.find(e => e.id === ledgerId)
          if (ledger && ledger.status === 'Pending Verification') {
            ledger.locked = true
            this.addTimelineEntry({ type: 'ledger_locked', message: `Ledger #${ledgerId} locked (verification entering on-site verification stage)`, route: '/apps/carbon-ops/records' })
          }
        }
      }

      if (nextStage === 'Conclusion') {
        for (const ledgerId of this.verification.linkedLedgerIds || []) {
          const ledger = this.ledgerEntries.find(e => e.id === ledgerId)
          if (ledger && ledger.locked) {
            ledger.locked = false
            this.updateLedgerStatus(ledgerId, 'Verified', 'System')
          }
        }
      }

      this.verification.currentStage = nextStage
      this.verification.stageHistory.push({ stage: nextStage, operator, ts: nowStamp() })
      this.addTimelineEntry({ type: 'verification_stage_change', message: `${operator} advanced verification to "${nextStage}" stage`, route: '/apps/carbon-ops/settings' })
      eventBus.emit('apps:carbon-ops:advance_verification', { stage: nextStage })
    },

    closeNonconformity (ncId, operator = 'System') {
      const nc = (this.verification?.nonconformities || []).find(n => n.id === ncId)
      if (!nc) {
        return { ok: false, message: 'Non-conformity does not exist' }
      }
      const relatedCorrections = this.corrections.filter(c => c.ledgerId === nc.ledgerId && c.status === 'Approved')
      if (relatedCorrections.length === 0 && nc.status === 'Open') {
        return { ok: false, message: 'Please complete related corrections first' }
      }
      nc.status = 'Closed'
      this.addTimelineEntry({ type: 'nonconformity_closed', message: `${operator} closed non-conformity ${ncId}`, route: '/apps/carbon-ops/settings' })
      eventBus.emit('apps:carbon-ops:close_nonconformity', { ncId })
      return { ok: true }
    },

    createCorrectionFromNonconformity (ncId, operator = 'System') {
      const nc = (this.verification?.nonconformities || []).find(n => n.id === ncId)
      if (!nc) {
        return null
      }
      const correction = this.createCorrection(nc.ledgerId, 0, `Non-conformity ${ncId}`, operator)
      if (correction) {
        correction.auditLog.push({ ts: nowStamp(), operator, action: 'Source', detail: `Created from non-conformity ${ncId}` })
        eventBus.emit('apps:carbon-ops:create_correction_from_nc', { ncId, correctionId: correction.id })
      }
      return correction
    },

    updateCorrectionForm (patch) {
      this.correctionForm = { ...this.correctionForm, ...patch }
    },

    submitCorrectionForm (operator = 'System') {
      const { ledgerId, correctedEmission, reason } = this.correctionForm
      if (!ledgerId) {
        return null
      }
      const existing = this.corrections.find(c => c.ledgerId === ledgerId && c.status === 'Pending Approval')
      if (existing) {
        existing.correctedEmission = correctedEmission
        existing.reason = reason || existing.reason
        return existing
      }
      const correction = this.createCorrection(ledgerId, correctedEmission, reason, operator)
      return correction
    },

    openCorrectionPanel () {
      this.showCorrectionPanel = true
    },

    closeCorrectionPanel () {
      this.showCorrectionPanel = false
    },

    openQuickFix () {
      this.showQuickFix = true
    },

    closeQuickFix () {
      this.showQuickFix = false
    },

    toggleSidebar () {
      this.sidebarCollapsed = !this.sidebarCollapsed
      saveToStorage(STORAGE_KEY_PREFERENCES, { sidebarCollapsed: this.sidebarCollapsed })
    },

    setSupportTab (tab) {
      this.supportTab = tab
    },

    updateProjectBaseline (projectId, newBaseline, operator = 'System') {
      const pj = this.projects.find(p => p.id === projectId)
      if (!pj) {
        return
      }
      const oldBaseline = pj.baselineEmission
      pj.baselineEmission = newBaseline
      this.recalculateProjects()
      this.addTimelineEntry({ type: 'baseline_update', message: `${operator} adjusted project ${pj.name} baseline emissions from ${oldBaseline} to ${newBaseline} tCO2e`, route: '/apps/carbon-ops/settings' })
    },

    unlockLedger (ledgerId, reason, operator = 'System') {
      const ledger = this.ledgerEntries.find(e => e.id === ledgerId)
      if (!ledger) {
        return
      }
      ledger.locked = false
      this.addTimelineEntry({ type: 'ledger_unlocked', message: `${operator} manually unlocked ledger #${ledgerId}, reason: ${reason}`, route: '/apps/carbon-ops/records' })
    },

    resetAll () {
      const next = createStateFromSeed()
      this.$patch(next)
    },

    // Carbon Nexus new actions
    selectFactorVersion (factorId, side) {
      if (side === 'left') {
        this.selectedFactorLeftId = factorId
      } else if (side === 'right') {
        this.selectedFactorRightId = factorId
      }
      eventBus.emit('apps:carbon-ops:select_factor', { factorId, side })
    },

    batchCreateCorrections (ledgerIds, reason, operator = 'System') {
      const created = []
      for (const ledgerId of ledgerIds) {
        const ledger = this.ledgerEntries.find(e => e.id === ledgerId)
        if (ledger) {
          const correction = this.createCorrection(ledgerId, ledger.emissionTons * 0.95, reason, operator)
          if (correction) {
            created.push(correction)
          }
        }
      }
      return created
    },

    batchSimulateCorrection () {
      const pending = this.ledgerEntries.filter(e => e.status === 'Pending Verification')
      this.batchCreateCorrectionsAndEmit(pending.map(e => e.id), 'Batch Simulation Correction')
    },

    selectCorrection (id) {
      this.selectedCorrectionId = id
      eventBus.emit('apps:carbon-ops:view_correction', { target: 'correction' })
    },

    batchCreateCorrectionsAndEmit (ledgerIds, reason) {
      this.batchCreateCorrections(ledgerIds, reason)
      eventBus.emit('apps:carbon-ops:batch_correction', { event: 'batch_correction' })
    },
  },
})

eventBus.on('controller:collect', ({ app }) => {
  if (app !== 'carbon-ops') {
    return
  }
  const store = useCarbonOpsStore()
  eventBus.emit('task:collected', {
    app: 'carbon-ops',
    state: { orgName: store.orgName, periodLabel: store.periodLabel, pendingLedgers: store.ledgerEntries.filter(e => ['Pending Verification', 'Correction'].includes(e.status)).length, openNonconformities: (store.verification?.nonconformities || []).filter(nc => nc.status === 'Open').length },
  })
})

export { formatCarbonDate, formatCarbonPercent, formatCarbonTons } from '@/apps/carbon-ops/data/carbonOpsMock'
