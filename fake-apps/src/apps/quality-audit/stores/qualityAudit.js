import { defineStore } from 'pinia'
import {
  cloneQualityAuditValue,
  qaStamp,
  qualityAuditSeed,
} from '@/apps/quality-audit/data/qualityAuditMock'
import { eventBus } from '@/shared/controller'
import { createSessionRng, pickByRng, randomInt } from '@/shared/utils/sessionRandom'

const sessionRng = createSessionRng()

function makeId (prefix) {
  return `${prefix}-${Date.now()}-${randomInt(0, 0xFF_FF_FF, sessionRng).toString(16).slice(2, 8)}`
}

function createEvidenceFilters () {
  return { q: '', type: 'all', tag: 'all' }
}

function createStateFromSeed () {
  const randInt = (min, max) => randomInt(min, max, sessionRng)
  const randPick = arr => pickByRng(arr, sessionRng)
  const now = Date.now()
  const dayOffset = randInt(0, 6)
  eventBus.emit('apps:quality-audit:sort_records_by_date', { sort: 'sort_records_by_date' })
  const lotNum = randInt(20_260_101, 20_261_231)
  const batchSuffix = String.fromCharCode(65 + randInt(0, 5))
  const batchNum = randInt(100, 999)
  const refreshedOffset = randInt(5, 120)
  eventBus.emit('apps:quality-audit:filter_in_progress_tasks', { filter: 'filter_in_progress_tasks' })

  return {
    ready: false,
    loading: false,
    error: '',
    orgName: qualityAuditSeed.orgName,
    siteName: qualityAuditSeed.siteName,
    productLine: qualityAuditSeed.productLine,
    refreshedAt: qaStamp(new Date(now - refreshedOffset * 60 * 1000)),
    batchLabel: `LOT-${lotNum}-${batchNum}-${batchSuffix}`,
    inspections: cloneQualityAuditValue(qualityAuditSeed.inspections),
    nonconformities: cloneQualityAuditValue(qualityAuditSeed.nonconformities),
    correctiveActions: cloneQualityAuditValue(qualityAuditSeed.correctiveActions),
    evidences: cloneQualityAuditValue(qualityAuditSeed.evidences),
    releases: cloneQualityAuditValue(qualityAuditSeed.releases),
    spcData: cloneQualityAuditValue(qualityAuditSeed.spcData),
    suppliers: cloneQualityAuditValue(qualityAuditSeed.suppliers),
    complaints: cloneQualityAuditValue(qualityAuditSeed.complaints),
    selectedInspectionId: qualityAuditSeed.inspections[0]?.id || '',
    selectedNcId: qualityAuditSeed.nonconformities[0]?.id || '',
    selectedEvidenceId: qualityAuditSeed.evidences[0]?.id || '',
    selectedReleaseId: qualityAuditSeed.releases[0]?.id || '',
    selectedSpcId: qualityAuditSeed.spcData?.[0]?.id || '',
    selectedSupplierId: qualityAuditSeed.suppliers?.[0]?.id || '',
    selectedComplaintId: qualityAuditSeed.complaints?.[0]?.id || '',
    evidenceFilters: createEvidenceFilters(),
    actionFeed: [],
  }
}

function pushFeed (store, title, detail) {
  store.actionFeed.unshift({
    id: makeId('feed'),
    title,
    detail,
    time: qaStamp(),
  })
  store.actionFeed = store.actionFeed.slice(0, 10)
}

function ncNextStatus (status) {
  const flow = [
    'Draft',
    'Submitted',
    'Assigned',
    'In Progress',
    'Pending Verification',
    'Verified',
    'Closed',
  ]
  const idx = flow.indexOf(status)
  return idx !== -1 && idx < flow.length - 1 ? flow[idx + 1] : status
}

function ncPrevStatus (status) {
  const flow = [
    'Draft',
    'Submitted',
    'Assigned',
    'In Progress',
    'Pending Verification',
    'Verified',
    'Closed',
  ]
  const idx = flow.indexOf(status)
  return idx > 0 ? flow[idx - 1] : status
}

function collectQualityAuditState (store) {
  const release = store.selectedRelease || {}
  return {
    selectedInspectionId: store.selectedInspectionId,
    selectedNcId: store.selectedNcId,
    selectedEvidenceId: store.selectedEvidenceId,
    selectedReleaseId: store.selectedReleaseId,
    inspectionStatus: store.selectedInspection?.status || '',
    ncStatus: store.selectedNc?.status || '',
    correctiveStatus: store.selectedCorrectiveAction?.verification?.result || '',
    releaseStatus: release.status || '',
    releaseDecision: release.decision?.result || '',
    openNcCount: store.openNcCount,
    overdueTaskCount: store.overdueTaskCount,
    evidenceCount: store.evidences.length,
    correctiveActionCount: store.correctiveActions.length,
    inspectionStats: {
      ...store.inspectionStats,
    },
  }
}

const checklistResultTimers = new Map()
const createNcTimers = new Map()
const advanceNcTimers = new Map()

export const useQualityAuditStore = defineStore('quality-audit', {
  state: () => createStateFromSeed(),
  getters: {
    inspectionStats (state) {
      const all = state.inspections.length
      const done = state.inspections.filter(item => item.status === 'Completed').length
      const running = state.inspections.filter(item => item.status === 'In Progress').length
      return { all, done, running }
    },
    openNcCount (state) {
      return state.nonconformities.filter(item => item.status !== 'Closed').length
    },
    overdueTaskCount (state) {
      const today = new Date().toISOString().slice(0, 10)
      return state.correctiveActions.reduce((sum, ca) => {
        const overdue = ca.tasks.filter(t => t.status !== 'Completed' && String(t.dueDate || '') < today).length
        return sum + overdue
      }, 0)
    },
    selectedInspection (state) {
      return state.inspections.find(item => item.id === state.selectedInspectionId) || state.inspections[0] || null
    },
    selectedInspectionChecklistStats () {
      const insp = this.selectedInspection
      if (!insp) {
        return { pass: 0, fail: 0, na: 0, total: 0 }
      }
      const total = insp.checklist.length
      const pass = insp.checklist.filter(i => i.result === 'PASS').length
      const fail = insp.checklist.filter(i => i.result === 'FAIL').length
      const na = insp.checklist.filter(i => i.result === 'NA').length
      return { pass, fail, na, total }
    },
    selectedNc (state) {
      return state.nonconformities.find(item => item.id === state.selectedNcId) || state.nonconformities[0] || null
    },
    selectedCorrectiveAction () {
      const nc = this.selectedNc
      if (!nc?.correctiveActionId) {
        return null
      }
      return this.correctiveActions.find(item => item.id === nc.correctiveActionId) || null
    },
    evidenceTags (state) {
      const set = new Set()
      for (const ev of state.evidences) {
        for (const tag of (ev.tags || [])) {
          set.add(tag)
        }
      }
      return ['all', ...Array.from(set).toSorted((a, b) => String(a).localeCompare(String(b)))]
    },
    filteredEvidences (state) {
      const q = String(state.evidenceFilters.q || '').trim().toLowerCase()
      return state.evidences.filter(ev => {
        const typeOk = state.evidenceFilters.type === 'all' || ev.type === state.evidenceFilters.type
        const tagOk = state.evidenceFilters.tag === 'all' || (ev.tags || []).includes(state.evidenceFilters.tag)
        const hay = [ev.name, ev.type, ev.source, ...(ev.tags || [])].join(' ').toLowerCase()
        const qOk = !q || hay.includes(q)
        return typeOk && tagOk && qOk
      })
    },
    selectedEvidence (state) {
      return state.evidences.find(item => item.id === state.selectedEvidenceId) || state.evidences[0] || null
    },
    selectedRelease (state) {
      return state.releases.find(item => item.id === state.selectedReleaseId) || state.releases[0] || null
    },
    selectedSpc (state) {
      return state.spcData.find(item => item.id === state.selectedSpcId) || state.spcData[0] || null
    },
    spcCpkStats (state) {
      return state.spcData.map(spc => {
        const allValues = spc.samples.flatMap(s => s.values)
        const n = allValues.length
        if (n === 0) {
          return { id: spc.id, characteristic: spc.characteristic, cpk: 0, mean: 0, sigma: 0, status: 'No Data' }
        }

        const mean = allValues.reduce((a, b) => a + b, 0) / n
        const variance = allValues.reduce((sum, v) => sum + Math.pow(v - mean, 2), 0) / (n - 1)
        const sigma = Math.sqrt(variance)

        const cpu = sigma > 0 ? (spc.usL - mean) / (3 * sigma) : 0
        const cpl = sigma > 0 ? (mean - spc.lsl) / (3 * sigma) : 0
        const cpk = Math.min(cpu, cpl)

        let status = 'Insufficient Capability'
        if (cpk >= 1.67) {
          status = 'Excellent Capability'
        } else if (cpk >= 1.33) {
          status = 'Sufficient Capability'
        } else if (cpk >= 1) {
          status = 'Barely Capable'
        }

        return { id: spc.id, characteristic: spc.characteristic, cpk: Math.round(cpk * 100) / 100, mean: Math.round(mean * 1000) / 1000, sigma: Math.round(sigma * 1000) / 1000, status }
      })
    },
    selectedSupplier (state) {
      return state.suppliers.find(item => item.id === state.selectedSupplierId) || state.suppliers[0] || null
    },
    supplierStats (state) {
      const total = state.suppliers.length
      const aCount = state.suppliers.filter(s => s.rating === 'A').length
      const bCount = state.suppliers.filter(s => s.rating === 'B').length
      const cCount = state.suppliers.filter(s => s.rating === 'C').length
      return { total, aCount, bCount, cCount, avgScore: total > 0 ? Math.round(state.suppliers.reduce((sum, s) => sum + s.score, 0) / total) : 0 }
    },
    selectedComplaint (state) {
      return state.complaints.find(item => item.id === state.selectedComplaintId) || state.complaints[0] || null
    },
    complaintStats (state) {
      const total = state.complaints.length
      const open = state.complaints.filter(c => c.status !== 'Closed').length
      const closed = state.complaints.filter(c => c.status === 'Closed').length
      const major = state.complaints.filter(c => c.severity === 'Major').length
      return { total, open, closed, major }
    },
    releaseGateReport () {
      const rel = this.selectedRelease
      if (!rel) {
        return { ok: false, hardFail: ['No release application selected'], checks: [] }
      }
      const lot = rel.lot
      const inspections = this.inspections.filter(i => i.lot === lot)
      const allChecklist = inspections.flatMap(i => i.checklist || [])
      const inspectedTotal = allChecklist.length
      const inspectedDone = allChecklist.filter(i => i.result !== '').length
      const coverage = inspectedTotal ? inspectedDone / inspectedTotal : 0
      const ncs = this.nonconformities.filter(nc => {
        const insp = this.inspections.find(i => i.id === nc.sourceInspectionId)
        return (insp?.lot || '') === lot
      })
      const open = ncs.filter(nc => nc.status !== 'Closed')
      const criticalOpen = open.filter(nc => String(nc.severity || '') === 'Critical')
      const majorOpen = open.filter(nc => String(nc.severity || '') === 'Major')
      const evidenceCoverage = ncs.length > 0
        ? ncs.filter(nc => (nc.evidenceIds || []).length > 0).length / ncs.length
        : 1

      const checks = [
        {
          id: 'coverage',
          label: 'Inspection Coverage',
          detail: `Coverage ${(coverage * 100).toFixed(0)}% (threshold 95%)`,
          ok: coverage >= 0.95,
          hard: true,
        },
        {
          id: 'critical',
          label: 'Critical NCs',
          detail: `${criticalOpen.length} open`,
          ok: criticalOpen.length === 0,
          hard: true,
        },
        {
          id: 'major',
          label: 'Major NCs',
          detail: `${majorOpen.length} open`,
          ok: majorOpen.length === 0 || rel.override?.enabled,
          hard: false,
        },
        {
          id: 'evidence',
          label: 'Evidence Completeness',
          detail: `Coverage ${(evidenceCoverage * 100).toFixed(0)}% (threshold 90%)`,
          ok: evidenceCoverage >= 0.9 || rel.override?.enabled,
          hard: false,
        },
      ]
      const hardFail = checks.filter(c => c.hard && !c.ok).map(c => `${c.label}: ${c.detail}`)
      const ok = hardFail.length === 0 && checks.every(c => c.ok || !c.hard)
      return { ok, hardFail, checks, coverage, openNc: open.length }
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
      pushFeed(this, 'Loading Demo Data', 'Synced inspections, NCs, CAs and evidence mock.')
      eventBus.emit('apps:quality-audit:view_home', {
        route: '/apps/quality-audit',
        selectedInspectionId: this.selectedInspectionId,
      })
    },
    resetDemo () {
      this.ready = false
      this.bootstrap({ force: true })
    },
    selectInspection (id) {
      if (!id) {
        return
      }
      this.selectedInspectionId = id
      eventBus.emit('apps:quality-audit:select_inspection', {
        inspectionId: id,
      })
    },
    setChecklistResult (inspectionId, checklistItemId, result) {
      const timer = checklistResultTimers.get(this.$id)
      if (timer) {
        return
      }
      const timeoutId = setTimeout(() => {
        checklistResultTimers.delete(this.$id)
      }, 500)
      checklistResultTimers.set(this.$id, timeoutId)
      const insp = this.inspections.find(i => i.id === inspectionId)
      if (!insp) {
        return
      }
      const row = insp.checklist.find(c => c.id === checklistItemId)
      if (!row) {
        return
      }
      row.result = result
      pushFeed(this, 'Updated Inspection Result', `${insp.title} · ${row.checkpoint} => ${result}`)
      eventBus.emit('apps:quality-audit:set_checklist_result', {
        inspectionId,
        checklistItemId,
        result,
      })
    },
    setChecklistRemark (inspectionId, checklistItemId, remark) {
      const insp = this.inspections.find(i => i.id === inspectionId)
      if (!insp) {
        return
      }
      const row = insp.checklist.find(c => c.id === checklistItemId)
      if (!row) {
        return
      }
      row.remark = remark
      eventBus.emit('apps:quality-audit:set_checklist_remark', {
        inspectionId,
        checklistItemId,
      })
    },
    createNcFromChecklist ({ inspectionId, checklistItemId } = {}) {
      const timer = createNcTimers.get(this.$id)
      if (timer) {
        return null
      }
      const timeoutId = setTimeout(() => {
        createNcTimers.delete(this.$id)
      }, 800)
      createNcTimers.set(this.$id, timeoutId)
      const insp = this.inspections.find(i => i.id === inspectionId)
      if (!insp) {
        return null
      }
      const row = insp.checklist.find(c => c.id === checklistItemId)
      if (!row) {
        return null
      }
      const existing = this.nonconformities.find(nc => nc.sourceInspectionId === inspectionId && nc.checklistItemId === checklistItemId)
      if (existing) {
        this.selectedNcId = existing.id
        pushFeed(this, 'NC Already Exists', `${existing.code} is already linked to this checkpoint.`)
        return existing
      }
      const ncId = makeId('nc')
      const caId = makeId('ca')
      const code = `NC-${new Date().getFullYear()}-${pad3(this.nonconformities.length + 1)}`
      const nc = {
        id: ncId,
        code,
        title: `${row.checkpoint} NC`,
        sourceInspectionId: inspectionId,
        checklistItemId,
        severity: row.result === 'FAIL' ? 'Major' : 'Minor',
        status: 'Draft',
        owner: 'Unassigned',
        dueDate: new Date(Date.now() + 1000 * 60 * 60 * 24 * 3).toISOString().slice(0, 10),
        clause: '',
        description: row.remark || row.requirement,
        disposition: 'Corrective Action',
        evidenceIds: [...(row.evidenceIds || [])],
        correctiveActionId: caId,
        timeline: [{ time: qaStamp(), title: 'Registered', note: 'Draft generated from inspection checkpoint.' }],
      }
      const ca = {
        id: caId,
        ncId,
        plan: '',
        tasks: [],
        extensions: [],
        verification: { result: 'Unverified', verifier: '', verifiedAt: '', note: '', evidenceIds: [] },
      }
      this.nonconformities.unshift(nc)
      this.correctiveActions.unshift(ca)
      this.selectedNcId = ncId
      pushFeed(this, 'NC Draft Created', `${code} created from inspection checkpoint.`)
      eventBus.emit('apps:quality-audit:create_nc_from_checklist', {
        inspectionId,
        checklistItemId,
        ncId,
      })
      return nc
    },
    selectNc (id) {
      if (!id) {
        return
      }
      this.selectedNcId = id
      eventBus.emit('apps:quality-audit:select_nc', {
        ncId: id,
      })
    },
    patchNc (id, patch = {}) {
      const nc = this.nonconformities.find(item => item.id === id)
      if (!nc) {
        return
      }
      Object.assign(nc, patch)
    },
    pushNcTimeline (id, title, note) {
      const nc = this.nonconformities.find(item => item.id === id)
      if (!nc) {
        return
      }
      nc.timeline = Array.isArray(nc.timeline) ? nc.timeline : []
      nc.timeline.push({ time: qaStamp(), title, note: note || '' })
    },
    advanceNcStatus (id) {
      const timer = advanceNcTimers.get(this.$id)
      if (timer) {
        return
      }
      const timeoutId = setTimeout(() => {
        advanceNcTimers.delete(this.$id)
      }, 800)
      advanceNcTimers.set(this.$id, timeoutId)
      const nc = this.nonconformities.find(item => item.id === id)
      if (!nc) {
        return
      }
      const next = ncNextStatus(nc.status)
      if (next === nc.status) {
        return
      }
      if (next === 'Assigned' && (!nc.owner || nc.owner === 'Unassigned')) {
        pushFeed(this, 'Cannot Advance Status', 'Please assign an owner to the NC first.')
        return
      }
      if (next === 'Pending Verification') {
        const ca = this.correctiveActions.find(item => item.id === nc.correctiveActionId)
        const hasPlan = Boolean(String(ca?.plan || '').trim())
        const hasDoneTask = (ca?.tasks || []).some(t => t.status === 'Completed')
        if (!hasPlan || !hasDoneTask) {
          pushFeed(this, 'Cannot Enter Verification', 'At least a CA plan is required, and 1 task must be completed.')
          return
        }
      }
      nc.status = next
      this.pushNcTimeline(id, 'Status Advanced', `Changed to ${next}`)
      pushFeed(this, 'NC Status Updated', `${nc.code} => ${next}`)
      eventBus.emit('apps:quality-audit:advance_nc_status', {
        ncId: id,
        status: next,
      })
    },
    rewindNcStatus (id) {
      const nc = this.nonconformities.find(item => item.id === id)
      if (!nc) {
        return
      }
      const prev = ncPrevStatus(nc.status)
      if (prev === nc.status) {
        return
      }
      nc.status = prev
      this.pushNcTimeline(id, 'Rewound', `Rewound to ${prev}`)
      pushFeed(this, 'NC Status Rewound', `${nc.code} => ${prev}`)
      eventBus.emit('apps:quality-audit:rewind_nc_status', {
        ncId: id,
        status: prev,
      })
    },
    closeNc (id) {
      const nc = this.nonconformities.find(item => item.id === id)
      if (!nc) {
        return
      }
      nc.status = 'Closed'
      this.pushNcTimeline(id, 'Closed', 'CA verification completed and archived.')
      pushFeed(this, 'NC Closed', `${nc.code} has been closed.`)
      eventBus.emit('apps:quality-audit:close_nc', {
        ncId: id,
      })
    },
    patchCorrectiveAction (id, patch = {}) {
      const ca = this.correctiveActions.find(item => item.id === id)
      if (!ca) {
        return
      }
      Object.assign(ca, patch)
    },
    addCorrectiveTask (caId, payload) {
      const ca = this.correctiveActions.find(item => item.id === caId)
      if (!ca) {
        return
      }
      const task = {
        id: makeId('task'),
        title: String(payload?.title || '').trim() || 'CA Task',
        owner: String(payload?.owner || '').trim() || 'Unassigned',
        dueDate: payload?.dueDate || new Date(Date.now() + 1000 * 60 * 60 * 24 * 2).toISOString().slice(0, 10),
        status: payload?.status || 'Pending',
      }
      ca.tasks = Array.isArray(ca.tasks) ? ca.tasks : []
      ca.tasks.unshift(task)
      pushFeed(this, 'New CA Task', `${task.title} · ${task.owner}`)
      eventBus.emit('apps:quality-audit:add_corrective_task', {
        caId,
        taskId: task.id,
        title: task.title,
        owner: task.owner,
        dueDate: task.dueDate,
        status: task.status,
      })
      return task
    },
    setTaskStatus (caId, taskId, status) {
      const ca = this.correctiveActions.find(item => item.id === caId)
      if (!ca) {
        return
      }
      const task = (ca.tasks || []).find(t => t.id === taskId)
      if (!task) {
        return
      }
      task.status = status
      pushFeed(this, 'Task Status Updated', `${task.title} => ${status}`)
      eventBus.emit('apps:quality-audit:set_task_status', {
        caId,
        taskId,
        status,
      })
    },
    requestExtension (caId, { days = 1, reason = '' } = {}) {
      const ca = this.correctiveActions.find(item => item.id === caId)
      if (!ca) {
        return
      }
      ca.extensions = Array.isArray(ca.extensions) ? ca.extensions : []
      ca.extensions.unshift({
        id: makeId('ex'),
        requestedAt: qaStamp(),
        days: Number(days || 0) || 1,
        reason: String(reason || '').trim(),
        status: 'Pending Approval',
      })
      pushFeed(this, 'Extension Request Submitted', `Extension ${days} days · ${String(reason || '').slice(0, 24)}`)
      eventBus.emit('apps:quality-audit:request_extension', {
        caId,
        days: Number(days || 0) || 1,
      })
    },
    verifyCorrectiveAction (caId, { result, verifier, note, evidenceIds } = {}) {
      const ca = this.correctiveActions.find(item => item.id === caId)
      if (!ca) {
        return
      }
      ca.verification = {
        result: result || 'Pass',
        verifier: verifier || 'Verifier',
        verifiedAt: qaStamp(),
        note: String(note || ''),
        evidenceIds: Array.isArray(evidenceIds) ? evidenceIds : [],
      }
      const nc = this.nonconformities.find(item => item.id === ca.ncId)
      if (nc) {
        nc.status = 'Verified'
        this.pushNcTimeline(nc.id, 'Verified', `${ca.verification.result} · ${ca.verification.verifier}`)
      }
      pushFeed(this, 'Verification Completed', `${result || 'Pass'} · Verification record written`)
      eventBus.emit('apps:quality-audit:verify_corrective_action', {
        caId,
        ncId: ca.ncId,
        result: ca.verification.result,
        verifier: ca.verification.verifier,
        note: ca.verification.note,
        evidenceIds: [...ca.verification.evidenceIds],
      })
      eventBus.emit('apps:quality-audit:verify_nc', { action: 'verify_nc' })
      eventBus.emit('apps:quality-audit:verify_exported_content', { action: 'verify_exported_content' })
      eventBus.emit('apps:quality-audit:verify_evidence_accessibility', { action: 'verify_evidence_accessibility' })
    },
    setEvidenceFilters (patch = {}) {
      this.evidenceFilters = { ...this.evidenceFilters, ...patch }
      eventBus.emit('apps:quality-audit:set_evidence_filters', {
        filters: { ...this.evidenceFilters },
      })
    },
    selectEvidence (id) {
      if (!id) {
        return
      }
      this.selectedEvidenceId = id
      eventBus.emit('apps:quality-audit:select_evidence', {
        evidenceId: id,
      })
    },
    addEvidence ({ name, type, tags, source } = {}) {
      const ev = {
        id: makeId('ev'),
        name: String(name || 'New Evidence').trim(),
        type: type || 'image',
        tags: Array.isArray(tags) ? tags.filter(Boolean) : [],
        uploadedAt: qaStamp(),
        source: String(source || 'Local Upload').trim(),
        relatedInspectionId: this.selectedInspectionId || '',
        relatedNcIds: this.selectedNcId ? [this.selectedNcId] : [],
      }
      this.evidences.unshift(ev)
      this.selectedEvidenceId = ev.id
      if (this.selectedNcId) {
        this.linkEvidenceToNc(ev.id, this.selectedNcId)
      }
      pushFeed(this, 'New Evidence Added', `${ev.name} (${ev.type})`)
      eventBus.emit('apps:quality-audit:add_evidence', {
        evidenceId: ev.id,
        type: ev.type,
      })
      return ev
    },
    linkEvidenceToNc (evidenceId, ncId) {
      const ev = this.evidences.find(item => item.id === evidenceId)
      const nc = this.nonconformities.find(item => item.id === ncId)
      if (!ev || !nc) {
        return
      }
      ev.relatedNcIds = Array.isArray(ev.relatedNcIds) ? ev.relatedNcIds : []
      if (!ev.relatedNcIds.includes(ncId)) {
        ev.relatedNcIds.push(ncId)
      }
      nc.evidenceIds = Array.isArray(nc.evidenceIds) ? nc.evidenceIds : []
      if (!nc.evidenceIds.includes(evidenceId)) {
        nc.evidenceIds.push(evidenceId)
      }
      pushFeed(this, 'Evidence Linked', `${nc.code} linked ${ev.name}`)
      eventBus.emit('apps:quality-audit:link_evidence_to_nc', {
        evidenceId,
        ncId,
      })
    },
    selectRelease (id) {
      if (!id) {
        return
      }
      this.selectedReleaseId = id
      eventBus.emit('apps:quality-audit:select_release', {
        releaseId: id,
      })
    },
    patchRelease (id, patch = {}) {
      const rel = this.releases.find(item => item.id === id)
      if (!rel) {
        return
      }
      Object.assign(rel, patch)
    },
    pushReleaseTrail (id, title, note) {
      const rel = this.releases.find(item => item.id === id)
      if (!rel) {
        return
      }
      rel.trail = Array.isArray(rel.trail) ? rel.trail : []
      rel.trail.push({ time: qaStamp(), title, note: note || '' })
    },
    submitRelease (id) {
      const rel = this.releases.find(item => item.id === id)
      if (!rel) {
        return
      }
      rel.status = 'Under Review'
      this.pushReleaseTrail(id, 'Submitted for Approval', `Approvers: ${(rel.approvers || []).join(', ')}`)
      pushFeed(this, 'Release Submitted', `${rel.lot} is now under review`)
      eventBus.emit('apps:quality-audit:submit_release', {
        releaseId: id,
        status: rel.status,
      })
      eventBus.emit('apps:quality-audit:submit_inspection_record', { action: 'submit_inspection_record' })
    },
    decideRelease (id, { result, decider, comment } = {}) {
      const rel = this.releases.find(item => item.id === id)
      if (!rel) {
        return
      }
      rel.decision = {
        result: result || 'Approved',
        decidedAt: qaStamp(),
        decider: decider || 'Quality Manager',
        comment: String(comment || ''),
      }
      rel.status = result === 'Rejected' ? 'Rejected' : 'Approved'
      this.pushReleaseTrail(id, 'Approval Decision', `${rel.decision.result} · ${rel.decision.decider}`)
      pushFeed(this, 'Release Decision Recorded', `${rel.lot} => ${rel.decision.result}`)
      eventBus.emit('apps:quality-audit:decide_release', {
        releaseId: id,
        result: rel.decision.result,
      })
    },
    decideRelease (id, result, decider, comment) {
      const rel = this.releases.find(item => item.id === id)
      if (!rel) {
        return
      }
      rel.decision = {
        result: result || 'Approved',
        decidedAt: qaStamp(),
        decider: decider || 'Quality Manager',
        comment: String(comment || ''),
      }
      rel.status = result === 'Rejected' ? 'Rejected' : 'Approved'
      this.pushReleaseTrail(id, 'Approval Decision', `${rel.decision.result} · ${rel.decision.decider}`)
      pushFeed(this, 'Release Decision Recorded', `${rel.lot} => ${rel.decision.result}`)
      eventBus.emit('apps:quality-audit:decide_release', {
        releaseId: id,
        result: rel.decision.result,
      })
    },
    navigateToInspectionList () {
      eventBus.emit('apps:quality-audit:navigate_to_inspection_list', { target: 'inspection_list' })
    },
    navigateToNonConformance () {
      eventBus.emit('apps:quality-audit:navigate_to_non_conformance', { target: 'non_conformance' })
    },
    identifyHighestSeverity () {
      eventBus.emit('apps:quality-audit:identify_highest_severity', {})
    },
    navigateToRectification () {
      eventBus.emit('apps:quality-audit:navigate_to_rectification', { target: 'rectification' })
    },
    identifyLowestCompletion () {
      eventBus.emit('apps:quality-audit:identify_lowest_completion', {})
    },
    navigateToCreateInspection () {
      eventBus.emit('apps:quality-audit:navigate_to_create_inspection', { target: 'create_inspection' })
    },
    fillLocationField () {
      eventBus.emit('apps:quality-audit:fill_location_field', {})
    },
    fillDateField () {
      eventBus.emit('apps:quality-audit:fill_date_field', {})
    },
    fillInspectorName () {
      eventBus.emit('apps:quality-audit:fill_inspector_name', {})
    },
    navigateToRectificationList () {
      eventBus.emit('apps:quality-audit:navigate_to_rectification_list', { target: 'rectification_list' })
    },
    uploadEvidence () {
      eventBus.emit('apps:quality-audit:upload_evidence', {})
    },
    markAsCompleted () {
      eventBus.emit('apps:quality-audit:mark_as_completed', {})
    },
    navigateToReleaseJudgment () {
      eventBus.emit('apps:quality-audit:navigate_to_release_judgment', { target: 'release_judgment' })
    },
    extractJudgmentDetails () {
      eventBus.emit('apps:quality-audit:extract_judgment_details', {})
    },
    navigateToAuditTracking () {
      eventBus.emit('apps:quality-audit:navigate_to_audit_tracking', { target: 'audit_tracking' })
    },
    searchByInspectionCode () {
      eventBus.emit('apps:quality-audit:search_by_inspection_code', {})
    },
    navigateAuditLog () {
      eventBus.emit('apps:quality-audit:navigate_audit_log', { target: 'audit_log' })
    },
    findMostRecentModification () {
      eventBus.emit('apps:quality-audit:find_most_recent_modification', {})
    },
    identifyHighestSeverityFinding () {
      eventBus.emit('apps:quality-audit:identify_highest_severity_finding', {})
    },
    assignResponsiblePerson () {
      eventBus.emit('apps:quality-audit:assign_responsible_person', {})
    },
    monitorNcStatus () {
      eventBus.emit('apps:quality-audit:monitor_nc_status', {})
    },
    reviewRectificationEvidence () {
      eventBus.emit('apps:quality-audit:review_rectification_evidence', {})
    },
    updateInspectionToClosed () {
      eventBus.emit('apps:quality-audit:update_inspection_to_closed', {})
    },
    navigateToReportModule () {
      eventBus.emit('apps:quality-audit:navigate_to_report_module', { target: 'report_module' })
    },
    generateSummaryStatistics () {
      eventBus.emit('apps:quality-audit:generate_summary_statistics', {})
    },
    exportReport () {
      eventBus.emit('apps:quality-audit:export_report', {})
    },
    previewReportCompleteness () {
      eventBus.emit('apps:quality-audit:preview_report_completeness', {})
    },
    navigateToEvidenceCenter () {
      eventBus.emit('apps:quality-audit:navigate_to_evidence_center', { target: 'evidence_center' })
    },
    listAllEvidenceFiles () {
      eventBus.emit('apps:quality-audit:list_all_evidence_files', {})
    },
    crossReferenceAuditTrail () {
      eventBus.emit('apps:quality-audit:cross_reference_audit_trail', {})
    },
    identifyOrphanedEvidence () {
      eventBus.emit('apps:quality-audit:identify_orphaned_evidence', {})
    },
    findInspectionMaxEvidence () {
      eventBus.emit('apps:quality-audit:find_inspection_max_evidence', {})
    },
    generateDiscrepancyReport () {
      eventBus.emit('apps:quality-audit:generate_discrepancy_report', {})
    },
    attemptOrphanedFileLinking () {
      eventBus.emit('apps:quality-audit:attempt_orphaned_file_linking', {})
    },
  },
})

function pad3 (n) {
  return String(n).padStart(3, '0')
}

eventBus.on('controller:collect', ({ app }) => {
  if (app !== 'quality-audit') {
    return
  }
  const store = useQualityAuditStore()
  eventBus.emit('task:collected', {
    app: 'quality-audit',
    state: collectQualityAuditState(store),
  })
})
