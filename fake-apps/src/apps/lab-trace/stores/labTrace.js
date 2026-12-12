import { defineStore } from 'pinia'
import {
  batchQcOptions,

  fetchLabTraceWorkspace,
  resetLabTraceWorkspaceSnapshot,
  reviewActions,
  stageDefinitions,
} from '@/apps/lab-trace/services/mockApi'
import { eventBus } from '@/shared/controller'
import { createSessionRng, pickByRng, randomInt, shuffleByRng } from '@/shared/utils/sessionRandom'

const sessionRng = createSessionRng()
const STORAGE_KEY = 'fakeapps:lab-trace:workspace'
const STAGE_ORDER = stageDefinitions.map(item => item.label)
const ACTIVE_STAGES = ['Collection', 'Receive', 'Prepare', 'Allocate', 'Test', 'Audit', 'Store', 'Destroy']

function clone (value) {
  return JSON.parse(JSON.stringify(value ?? null))
}

function makeId (prefix = 'lab') {
  return `${prefix}-${Date.now()}-${randomInt(0, 0xFF_FF_FF, sessionRng).toString(16).slice(2, 8)}`
}

function nowText (ts = Date.now()) {
  return new Date(ts).toLocaleString('zh-CN', { hour12: false })
}

function safeReadStorage () {
  if (typeof window === 'undefined') {
    return null
  }
  try {
    return JSON.parse(window.localStorage.getItem(STORAGE_KEY) || 'null')
  } catch {
    return null
  }
}

function safeWriteStorage (snapshot) {
  if (typeof window === 'undefined') {
    return
  }
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot))
  } catch {
    // Ignore storage failures in the mock shell.
  }
}

function safeClearStorage () {
  if (typeof window === 'undefined') {
    return
  }
  try {
    window.localStorage.removeItem(STORAGE_KEY)
  } catch {
    // Ignore storage failures in the mock shell.
  }
}

function stageIndexOf (stage = '') {
  return Math.max(0, STAGE_ORDER.indexOf(stage))
}

function nextStageOf (stage = '') {
  const index = stageIndexOf(stage)
  return STAGE_ORDER[Math.min(STAGE_ORDER.length - 1, index + 1)] || stage
}

function initialHistoryEntry (title, detail, tone = 'safe') {
  return {
    id: makeId('activity'),
    time: nowText(),
    title,
    detail,
    tone,
  }
}

function buildChainTimeline (sample = null) {
  if (!sample) {
    return []
  }
  return stageDefinitions.map((stage, index) => {
    const record = (sample.chain || []).find(entry => entry.stage === stage.label) || null
    const status = index < sample.stageIndex ? 'done' : (index === sample.stageIndex ? 'current' : 'pending')
    return {
      id: stage.id,
      label: stage.label,
      tone: stage.tone,
      actor: stage.actor,
      status,
      note: record?.note || (status === 'done' ? `${stage.label} completed` : `${stage.label} pending`),
      time: record?.time || '',
      signerText: record?.signerText || '',
      stage,
    }
  })
}

function normalizeSample (sample = {}) {
  const stage = String(sample.stage || 'Collection')
  const stageIndex = Math.max(0, Number.isFinite(sample.stageIndex) ? Number(sample.stageIndex) : stageIndexOf(stage))
  return {
    id: String(sample.id || makeId('sample')),
    code: String(sample.code || `LT-${Date.now()}`),
    specimenType: String(sample.specimenType || 'Unnamed Sample'),
    patient: String(sample.patient || 'Anonymous'),
    department: String(sample.department || 'Unknown Dept'),
    priority: String(sample.priority || 'Routine'),
    stage,
    stageIndex,
    batchNo: String(sample.batchNo || ''),
    batchId: String(sample.batchId || ''),
    qcStatus: String(sample.qcStatus || 'Normal'),
    reviewStatus: String(sample.reviewStatus || 'Pending Review'),
    destructionStatus: String(sample.destructionStatus || 'Not Applied'),
    note: String(sample.note || ''),
    flagged: !!sample.flagged,
    signedBy: {
      from: String(sample.signedBy?.from || ''),
      to: String(sample.signedBy?.to || ''),
    },
    chain: Array.isArray(sample.chain) && sample.chain.length > 0 ? clone(sample.chain) : [],
    reviewId: String(sample.reviewId || ''),
    destructionId: String(sample.destructionId || ''),
    closed: !!sample.closed,
  }
}

function normalizeBatch (batch = {}) {
  return {
    id: String(batch.id || makeId('batch')),
    batchNo: String(batch.batchNo || `B-${Date.now()}`),
    sampleIds: Array.isArray(batch.sampleIds) ? batch.sampleIds.map(String) : [],
    assay: String(batch.assay || 'Unnamed Assay'),
    instrument: String(batch.instrument || 'Unspecified Instrument'),
    operator: String(batch.operator || 'Unassigned'),
    qcStatus: String(batch.qcStatus || 'Pending Entry'),
    controlStatus: String(batch.controlStatus || 'Pending Entry'),
    resultText: String(batch.resultText || ''),
    recordedAt: String(batch.recordedAt || ''),
    note: String(batch.note || ''),
    status: String(batch.status || 'Pending Entry'),
    reviewId: String(batch.reviewId || ''),
  }
}

function normalizeReview (review = {}) {
  return {
    id: String(review.id || makeId('review')),
    sampleId: String(review.sampleId || ''),
    sampleCode: String(review.sampleCode || ''),
    batchNo: String(review.batchNo || ''),
    issue: String(review.issue || ''),
    source: String(review.source || 'Batch QC'),
    suggestedAction: String(review.suggestedAction || 'Confirm Valid'),
    status: String(review.status || 'Pending Review'),
    reviewer: String(review.reviewer || ''),
    decidedAt: String(review.decidedAt || ''),
    note: String(review.note || ''),
  }
}

function normalizeDestruction (entry = {}) {
  return {
    id: String(entry.id || makeId('destroy')),
    sampleId: String(entry.sampleId || ''),
    sampleCode: String(entry.sampleCode || ''),
    applicant: String(entry.applicant || ''),
    approver: String(entry.approver || ''),
    executor: String(entry.executor || ''),
    witness: String(entry.witness || ''),
    recorder: String(entry.recorder || ''),
    reason: String(entry.reason || ''),
    status: String(entry.status || 'Applying'),
    createdAt: String(entry.createdAt || nowText()),
    approvedAt: String(entry.approvedAt || ''),
    executedAt: String(entry.executedAt || ''),
    witnessedAt: String(entry.witnessedAt || ''),
    recordedAt: String(entry.recordedAt || ''),
    note: String(entry.note || ''),
  }
}

function createDefaultState () {
  return {
    sessionActive: false,
    loading: false,
    error: '',
    workspaceName: 'Lab Sample Chain',
    workspaceNote: 'Local mock demo, covering full closed loop from collection to destruction.',
    sessionTag: '',
    selectedSampleId: '',
    selectedBatchId: '',
    selectedReviewId: '',
    selectedDestructionId: '',
    sampleFilter: 'all',
    batchFilter: 'all',
    reviewFilter: 'all',
    destructionFilter: 'all',
    samples: [],
    batches: [],
    reviewQueue: [],
    destructions: [],
    activityLog: [],
    lastActionText: '',
    restoredCount: 0,
    handoffCount: 0,
  }
}

function writeSampleChain (sample, label, note, tone = 'safe', signerText = '') {
  const chain = Array.isArray(sample.chain) ? [...sample.chain] : []
  chain.push({
    id: makeId('chain'),
    stage: label,
    label,
    tone,
    note,
    signerText,
    time: nowText(),
    status: 'done',
  })
  sample.chain = chain
}

function ensureSelectedId (store, key, collection) {
  const selectedId = store[key]
  if (selectedId && collection.some(item => item.id === selectedId)) {
    return
  }
  store[key] = collection[0]?.id || ''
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

export const useLabTraceStore = defineStore('lab-trace-app', {
  state: () => createDefaultState(),
  getters: {
    selectedSample: state => state.samples.find(item => item.id === state.selectedSampleId) || null,
    selectedBatch: state => state.batches.find(item => item.id === state.selectedBatchId) || null,
    selectedReview: state => state.reviewQueue.find(item => item.id === state.selectedReviewId) || null,
    selectedDestruction: state => state.destructions.find(item => item.id === state.selectedDestructionId) || null,
    selectedSampleTimeline: state => buildChainTimeline(state.samples.find(item => item.id === state.selectedSampleId) || null),
    filteredSamples: state => {
      if (state.sampleFilter === 'all') {
        return state.samples
      }
      if (state.sampleFilter === 'active') {
        return state.samples.filter(item => item.stage !== 'Destroy')
      }
      if (state.sampleFilter === 'review') {
        return state.samples.filter(item => ['Audit'].includes(item.stage) || item.reviewStatus !== 'Pending Review')
      }
      if (state.sampleFilter === 'store') {
        return state.samples.filter(item => item.stage === 'Store')
      }
      if (state.sampleFilter === 'destroy') {
        return state.samples.filter(item => item.stage === 'Destroy' || item.destructionStatus !== 'Not Applied')
      }
      return state.samples
    },
    filteredBatches: state => {
      if (state.batchFilter === 'all') {
        return state.batches
      }
      if (state.batchFilter === 'normal') {
        return state.batches.filter(item => item.qcStatus === 'Normal')
      }
      if (state.batchFilter === 'abnormal') {
        return state.batches.filter(item => item.qcStatus === 'Out of Control')
      }
      return state.batches
    },
    filteredReviews: state => {
      if (state.reviewFilter === 'all') {
        return state.reviewQueue
      }
      if (state.reviewFilter === 'pending') {
        return state.reviewQueue.filter(item => item.status === 'Pending Review')
      }
      if (state.reviewFilter === 'resolved') {
        return state.reviewQueue.filter(item => item.status !== 'Pending Review')
      }
      return state.reviewQueue
    },
    filteredDestructions: state => {
      if (state.destructionFilter === 'all') {
        return state.destructions
      }
      if (state.destructionFilter === 'pending') {
        return state.destructions.filter(item => item.status === 'Applying' || item.status === 'Approving')
      }
      if (state.destructionFilter === 'done') {
        return state.destructions.filter(item => item.status === 'Recorded')
      }
      return state.destructions
    },
    sampleStats: state => {
      const total = state.samples.length
      const active = state.samples.filter(item => item.stage !== 'Destroy').length
      const review = state.samples.filter(item => item.reviewStatus === 'Pending Review' || item.reviewStatus === 'Anomaly Review').length
      const storage = state.samples.filter(item => item.stage === 'Store').length
      const destroyed = state.samples.filter(item => item.stage === 'Destroy').length
      return { total, active, review, storage, destroyed }
    },
    batchStats: state => {
      const total = state.batches.length
      const normal = state.batches.filter(item => item.qcStatus === 'Normal').length
      const abnormal = state.batches.filter(item => item.qcStatus === 'Out of Control').length
      const pending = state.batches.filter(item => item.qcStatus === 'Pending Entry').length
      return { total, normal, abnormal, pending }
    },
    reviewStats: state => {
      const total = state.reviewQueue.length
      const pending = state.reviewQueue.filter(item => item.status === 'Pending Review').length
      const resolved = total - pending
      return { total, pending, resolved }
    },
    destructionStats: state => {
      const total = state.destructions.length
      const pending = state.destructions.filter(item => item.status === 'Applying' || item.status === 'Approving').length
      const completed = state.destructions.filter(item => item.status === 'Recorded').length
      return { total, pending, completed }
    },
    completionRate: state => {
      if (state.samples.length === 0) {
        return 0
      }
      return Math.round((state.samples.filter(item => item.stage === 'Destroy').length / state.samples.length) * 100)
    },
    dashboardKpis () {
      return [
        { label: 'Total Samples', value: String(this.sampleStats.total), tone: 'safe' },
        { label: 'Pending Review', value: String(this.reviewStats.pending), tone: 'warning' },
        { label: 'Out of Control', value: String(this.batchStats.abnormal), tone: 'danger' },
        { label: 'Closure Complete', value: `${this.completionRate}%`, tone: 'safe' },
      ]
    },
    eligibleDestructionSamples: state => state.samples.filter(item => ['Store', 'Destroy'].includes(item.stage) || item.destructionStatus !== 'Not Applied'),
    pendingBatchSamples: state => state.samples.filter(item => item.stage === 'Allocate' || item.stage === 'Test'),
  },
  actions: {
    persistWorkspace () {
      safeWriteStorage({
        sessionActive: this.sessionActive,
        workspaceName: this.workspaceName,
        workspaceNote: this.workspaceNote,
        sessionTag: this.sessionTag,
        selectedSampleId: this.selectedSampleId,
        selectedBatchId: this.selectedBatchId,
        selectedReviewId: this.selectedReviewId,
        selectedDestructionId: this.selectedDestructionId,
        sampleFilter: this.sampleFilter,
        batchFilter: this.batchFilter,
        reviewFilter: this.reviewFilter,
        destructionFilter: this.destructionFilter,
        samples: this.samples,
        batches: this.batches,
        reviewQueue: this.reviewQueue,
        destructions: this.destructions,
        activityLog: this.activityLog,
        lastActionText: this.lastActionText,
        restoredCount: this.restoredCount,
      })
    },
    restoreFromSnapshot (snapshot = {}) {
      this.sessionActive = !!snapshot.sessionActive
      this.workspaceName = String(snapshot.workspaceName || 'Lab Sample Chain')
      this.workspaceNote = String(snapshot.workspaceNote || 'Local mock demo, covering full closed loop from collection to destruction.')
      this.sessionTag = String(snapshot.sessionTag || '')
      this.selectedSampleId = String(snapshot.selectedSampleId || '')
      this.selectedBatchId = String(snapshot.selectedBatchId || '')
      this.selectedReviewId = String(snapshot.selectedReviewId || '')
      this.selectedDestructionId = String(snapshot.selectedDestructionId || '')
      this.sampleFilter = String(snapshot.sampleFilter || 'all')
      this.batchFilter = String(snapshot.batchFilter || 'all')
      this.reviewFilter = String(snapshot.reviewFilter || 'all')
      this.destructionFilter = String(snapshot.destructionFilter || 'all')
      this.samples = Array.isArray(snapshot.samples) ? snapshot.samples.map(normalizeSample) : []
      this.batches = Array.isArray(snapshot.batches) ? snapshot.batches.map(normalizeBatch) : []
      this.reviewQueue = Array.isArray(snapshot.reviewQueue) ? snapshot.reviewQueue.map(normalizeReview) : []
      this.destructions = Array.isArray(snapshot.destructions) ? snapshot.destructions.map(normalizeDestruction) : []
      this.activityLog = Array.isArray(snapshot.activityLog) ? clone(snapshot.activityLog) : []
      this.lastActionText = String(snapshot.lastActionText || '')
      this.restoredCount = Number(snapshot.restoredCount || 0)
      ensureSelectedId(this, 'selectedReviewId', this.reviewQueue)
      ensureSelectedId(this, 'selectedDestructionId', this.destructions)
    },
    async initWorkspace () {
      this.loading = true
      this.error = ''
      try {
        const saved = safeReadStorage()
        if (saved && Array.isArray(saved.samples)) {
          this.restoreFromSnapshot(saved)
          this.restoredCount += 1
          this.sessionActive = true
          this.lastActionText = 'Restored sample chain workbench from local cache.'
          this.persistWorkspace()
          eventBus.emit('apps:lab-trace:view_home', {
            sampleCount: this.samples.length,
            batchCount: this.batches.length,
          })
          eventBus.emit('apps:lab-trace:view_samples', {
            sampleCount: this.samples.length,
          })
          return
        }
        const seed = await fetchLabTraceWorkspace()
        this.restoreFromSnapshot(seed)
        this.sessionActive = true
        this.lastActionText = 'Loaded local mock sample pool.'
        this.persistWorkspace()
        eventBus.emit('apps:lab-trace:view_home', {
          sampleCount: this.samples.length,
          batchCount: this.batches.length,
        })
        eventBus.emit('apps:lab-trace:view_samples', {
          sampleCount: this.samples.length,
        })
      } catch {
        this.error = 'Sample chain workbench initialization failed, please retry.'
      } finally {
        this.loading = false
      }
    },
    async resetWorkspace () {
      this.loading = true
      this.error = ''
      try {
        const seed = resetLabTraceWorkspaceSnapshot()
        safeClearStorage()
        this.restoreFromSnapshot(seed)
        this.sessionActive = true
        this.lastActionText = 'Reset to initial mock data.'
        this.persistWorkspace()
        eventBus.emit('apps:lab-trace:view_home', {
          sampleCount: this.samples.length,
          batchCount: this.batches.length,
        })
        eventBus.emit('apps:lab-trace:view_samples', {
          sampleCount: this.samples.length,
        })
      } catch {
        this.error = 'Sample chain reset failed.'
      } finally {
        this.loading = false
      }
    },
    pushActivity (title, detail, tone = 'safe') {
      this.activityLog = [
        initialHistoryEntry(title, detail, tone),
        ...this.activityLog,
      ].slice(0, 30)
      this.lastActionText = detail
      this.persistWorkspace()
    },
    selectSample (id = '') {
      if (!this.samples.some(item => item.id === id)) {
        return
      }
      this.selectedSampleId = id
      this.persistWorkspace()
      eventBus.emit('apps:lab-trace:select_sample', {
        sampleId: id,
      })
    },
    selectBatch (id = '') {
      if (!this.batches.some(item => item.id === id)) {
        return
      }
      this.selectedBatchId = id
      this.persistWorkspace()
      eventBus.emit('apps:lab-trace:select_batch', {
        batchId: id,
      })
    },
    selectReview (id = '') {
      if (!this.reviewQueue.some(item => item.id === id)) {
        return
      }
      this.selectedReviewId = id
      this.persistWorkspace()
      eventBus.emit('apps:lab-trace:select_review', {
        reviewId: id,
      })
    },
    selectDestruction (id = '') {
      if (!this.destructions.some(item => item.id === id)) {
        return
      }
      this.selectedDestructionId = id
      this.persistWorkspace()
      eventBus.emit('apps:lab-trace:select_destruction', {
        destructionId: id,
      })
    },
    setSampleFilter (value = 'all') {
      this.sampleFilter = value
      this.persistWorkspace()
    },
    setBatchFilter (value = 'all') {
      this.batchFilter = value
      this.persistWorkspace()
    },
    setReviewFilter (value = 'all') {
      this.reviewFilter = value
      this.persistWorkspace()
      eventBus.emit('apps:lab-trace:set_review_filter', {
        filter: value,
      })
    },
    setDestructionFilter (value = 'all') {
      this.destructionFilter = value
      this.persistWorkspace()
    },
    createSample (payload = {}) {
      const sample = normalizeSample({
        code: payload.code || `LT-${Date.now()}`,
        specimenType: payload.specimenType || 'New Sample',
        patient: payload.patient || 'Anonymous',
        department: payload.department || 'Outpatient',
        priority: payload.priority || 'Routine',
        stage: 'Collection',
        note: payload.note || 'New sample added to pool.',
        chain: [],
      })
      writeSampleChain(sample, 'Collection', 'New sample added to pool.', 'safe', 'Collector → Receiver')
      this.samples.unshift(sample)
      this.selectedSampleId = sample.id
      this.pushActivity('New Sample', `${sample.code} entered Collection node.`, 'safe')
      eventBus.emit('apps:lab-trace:create_sample', {
        sampleId: sample.id,
        code: sample.code,
      })
      return sample
    },
    createBatchDraft (sampleIds = [], payload = {}) {
      const ids = sampleIds.filter(Boolean)
      if (ids.length === 0) {
        return null
      }
      const samples = this.samples.filter(item => ids.includes(item.id))
      if (samples.length === 0) {
        return null
      }
      const existing = this.batches.find(batch => batch.sampleIds.length === ids.length && batch.sampleIds.every(id => ids.includes(id)) && batch.status === 'Pending Entry')
      if (existing) {
        this.selectedBatchId = existing.id
        return existing
      }
      const first = samples[0]
      const batch = normalizeBatch({
        batchNo: payload.batchNo || `B-${Date.now()}`,
        sampleIds: ids,
        assay: payload.assay || `${first.specimenType} Test`,
        instrument: payload.instrument || 'Unspecified Instrument',
        operator: payload.operator || 'Pending Entry',
        qcStatus: 'Pending Entry',
        controlStatus: 'Pending Entry',
        resultText: payload.resultText || '',
        note: payload.note || 'Test batch pending entry.',
        status: 'Pending Entry',
      })
      this.batches.unshift(batch)
      this.selectedBatchId = batch.id
      this.persistWorkspace()
      eventBus.emit('apps:lab-trace:create_batch', {
        batchId: batch.id,
        batchNo: batch.batchNo,
        sampleCount: ids.length,
      })
      return batch
    },
    handoffSelectedSample ({ fromSigner = '', toSigner = '', note = '' } = {}) {
      const sample = this.selectedSample
      if (!sample) {
        return false
      }
      if (!fromSigner.trim() || !toSigner.trim()) {
        this.error = 'Please fill in both signer names.'
        eventBus.emit('apps:lab-trace:toast', { message: 'Please fill in both signer names.', type: 'error' })
        return false
      }
      if (fromSigner.trim() === toSigner.trim()) {
        this.error = 'Self-handoff is not allowed.'
        eventBus.emit('apps:lab-trace:toast', { message: 'Self-handoff is not allowed.', type: 'error' })
        return false
      }
      if (sample.stage === 'Destroy') {
        this.error = 'Destroyed samples cannot be handed off.'
        eventBus.emit('apps:lab-trace:toast', { message: 'Destroyed samples cannot be handed off.', type: 'error' })
        return false
      }
      const current = sample.stage
      const nextStage = nextStageOf(current)
      if (current === 'Audit' || current === 'Store') {
        this.error = 'Current node has entered later stage, please go to Review or Destruction page.'
        eventBus.emit('apps:lab-trace:toast', { message: 'Current node has entered later stage.', type: 'error' })
        return false
      }
      sample.signedBy = { from: fromSigner.trim(), to: toSigner.trim() }
      sample.note = note.trim() || sample.note
      sample.stage = nextStage
      sample.stageIndex = stageIndexOf(nextStage)
      writeSampleChain(
        sample,
        nextStage,
        note.trim() || `${current} dual signature handoff completed, entering ${nextStage}.`,
        nextStage === 'Allocate' ? 'warning' : 'safe',
        `${fromSigner.trim()} → ${toSigner.trim()}`,
      )

      if (current === 'Allocate') {
        const batch = this.createBatchDraft([sample.id], {
          assay: `${sample.specimenType} Test`,
          operator: toSigner.trim(),
          instrument: 'Fully Automated Testing Platform',
          note: 'Sample sent to test batch, waiting for entry.',
        })
        sample.batchId = batch?.id || sample.batchId
        sample.batchNo = batch?.batchNo || sample.batchNo
        sample.qcStatus = 'Pending Entry'
      }

      this.error = ''
      this.handoffCount++
      this.pushActivity('Sample Handoff', `${sample.code} advanced from ${current} to ${nextStage}.`, nextStage === 'Allocate' ? 'warning' : 'safe')
      eventBus.emit('apps:lab-trace:handoff_sample', {
        sampleId: sample.id,
        fromStage: current,
        toStage: nextStage,
      })
      return true
    },
    recordBatch ({ batchId = '', qcStatus = 'Normal', controlStatus = 'Normal', operator = '', assay = '', instrument = '', resultText = '', note = '' } = {}) {
      const batch = this.batches.find(item => item.id === batchId) || this.selectedBatch
      if (!batch) {
        this.error = 'Please select a batch.'
        return false
      }
      const sampleIds = batch.sampleIds.filter(Boolean)
      if (sampleIds.length === 0) {
        this.error = 'No samples in batch, cannot enter.'
        return false
      }
      if (!operator.trim()) {
        this.error = 'Please enter testing operator.'
        return false
      }
      if (!Array.isArray(batchQcOptions) || !batchQcOptions.includes(qcStatus)) {
        this.error = 'Please select Normal or Out of Control.'
        return false
      }

      batch.assay = assay.trim() || batch.assay
      batch.instrument = instrument.trim() || batch.instrument
      batch.operator = operator.trim()
      batch.qcStatus = qcStatus
      batch.controlStatus = controlStatus.trim() || qcStatus
      batch.resultText = resultText.trim() || (qcStatus === 'Normal' ? 'Results ready, pending audit.' : 'Control out of control, reporting paused.')
      batch.note = note.trim() || batch.note
      batch.recordedAt = nowText()
      batch.status = qcStatus === 'Normal' ? 'Pending Audit' : 'Abnormal'

      for (const sampleId of sampleIds) {
        const sample = this.samples.find(item => item.id === sampleId)
        if (!sample) {
          continue
        }
        sample.batchId = batch.id
        sample.batchNo = batch.batchNo
        sample.qcStatus = qcStatus
        sample.stage = 'Audit'
        sample.stageIndex = stageIndexOf('Audit')
        sample.reviewStatus = qcStatus === 'Normal' ? 'Pending Review' : 'Anomaly Review'
        sample.flagged = qcStatus === 'Out of Control'
        writeSampleChain(
          sample,
          'Test',
          qcStatus === 'Normal' ? 'Batch testing completed, entering audit.' : 'QC out of control, entering anomaly review.',
          qcStatus === 'Normal' ? 'safe' : 'danger',
          `${operator.trim()} · ${qcStatus}`,
        )

        const existingReview = this.reviewQueue.find(item => item.sampleId === sample.id && item.status === 'Pending Review')
        if (!existingReview) {
          const isOoc = qcStatus === 'Out of Control'
          const review = normalizeReview({
            sampleId: sample.id,
            sampleCode: sample.code,
            batchNo: batch.batchNo,
            issue: isOoc
              ? 'Batch QC out of control, anomaly review needed.'
              : 'Batch testing completed normally, pending review confirmation.',
            source: 'Batch Testing',
            suggestedAction: isOoc ? 'Suggest Retest' : 'Confirm Valid',
          })
          this.reviewQueue.unshift(review)
          sample.reviewId = review.id
          this.selectedReviewId = review.id
        }
      }

      this.selectedBatchId = batch.id
      this.error = ''
      this.pushActivity(
        'Batch Entry',
        `${batch.batchNo} entered as ${qcStatus}, covering ${sampleIds.length} samples.`,
        qcStatus === 'Normal' ? 'safe' : 'danger',
      )
      eventBus.emit('apps:lab-trace:record_batch', {
        batchId: batch.id,
        qcStatus,
        controlStatus,
      })
      return true
    },
    resolveReview (reviewId = '', action = 'Confirm Valid', reviewer = '', note = '') {
      const review = this.reviewQueue.find(item => item.id === reviewId) || this.selectedReview
      if (!review) {
        this.error = 'Please select a pending review record.'
        return false
      }
      if (!reviewActions.includes(action)) {
        this.error = 'Please select a valid review action.'
        return false
      }
      if (!reviewer.trim()) {
        this.error = 'Please enter reviewer name.'
        return false
      }

      const sample = this.samples.find(item => item.id === review.sampleId)
      if (!sample) {
        this.error = 'Corresponding sample not found.'
        return false
      }

      review.status = 'Processed'
      review.reviewer = reviewer.trim()
      review.decidedAt = nowText()
      review.note = note.trim() || review.note

      if (action === 'Confirm Valid') {
        sample.stage = 'Store'
        sample.stageIndex = stageIndexOf('Store')
        sample.reviewStatus = 'Confirmed'
        sample.flagged = false
        sample.destructionStatus = 'Pending Application'
        writeSampleChain(sample, 'Audit', 'Anomaly confirmed valid, entering storage.', 'safe', `${reviewer.trim()} · Confirm Valid`)
        this.pushActivity('Anomaly Review', `${sample.code} confirmed valid, entering storage node.`, 'safe')
      } else if (action === 'Suggest Retest') {
        sample.stage = 'Prepare'
        sample.stageIndex = stageIndexOf('Prepare')
        sample.reviewStatus = 'Retest'
        sample.flagged = false
        sample.batchId = ''
        sample.batchNo = ''
        sample.qcStatus = 'Pending Entry'
        writeSampleChain(sample, 'Audit', 'Review suggests retest, sample returns to Prepare.', 'warning', `${reviewer.trim()} · Suggest Retest`)
        this.pushActivity('Anomaly Review', `${sample.code} retest suggested, returning to Prepare node.`, 'warning')
      } else {
        sample.stage = 'Destroy'
        sample.stageIndex = stageIndexOf('Destroy')
        sample.reviewStatus = 'Invalid'
        sample.flagged = true
        const request = this.createDestructionRequest(sample.id, {
          applicant: reviewer.trim(),
          reason: note.trim() || 'Review marked invalid, entering destruction closure.',
        })
        sample.destructionId = request?.id || sample.destructionId
        sample.destructionStatus = request?.status || 'Applying'
        writeSampleChain(sample, 'Audit', 'Sample marked invalid, entering destruction application.', 'danger', `${reviewer.trim()} · Mark Invalid`)
        this.pushActivity('Anomaly Review', `${sample.code} marked invalid and destruction request auto-created.`, 'danger')
      }

      this.selectedReviewId = review.id
      this.error = ''
      this.persistWorkspace()
      eventBus.emit('apps:lab-trace:resolve_review', {
        reviewId: review.id,
        action,
      })
      return true
    },
    createDestructionRequest (sampleId = '', payload = {}) {
      const sample = this.samples.find(item => item.id === sampleId)
      if (!sample) {
        return null
      }
      const existing = this.destructions.find(item => item.sampleId === sample.id && item.status !== 'Recorded')
      if (existing) {
        this.selectedDestructionId = existing.id
        return existing
      }
      if (!['Store', 'Destroy'].includes(sample.stage)) {
        this.error = 'Only stored or invalid samples can apply for destruction.'
        return null
      }
      const request = normalizeDestruction({
        sampleId: sample.id,
        sampleCode: sample.code,
        applicant: String(payload.applicant || 'System'),
        reason: String(payload.reason || 'Sample applying for destruction after storage period complete.'),
        status: 'Applying',
      })
      this.destructions.unshift(request)
      sample.destructionId = request.id
      sample.destructionStatus = request.status
      this.selectedDestructionId = request.id
      this.persistWorkspace()
      eventBus.emit('apps:lab-trace:create_destruction', {
        destructionId: request.id,
        sampleId: sample.id,
      })
      return request
    },
    applyDestructionStep (requestId = '', step = 'approval', person = '', note = '') {
      const request = this.destructions.find(item => item.id === requestId) || this.selectedDestruction
      if (!request) {
        this.error = 'Please select a destruction request.'
        return false
      }
      const sample = this.samples.find(item => item.id === request.sampleId)
      if (!sample) {
        this.error = 'Destruction request associated sample does not exist.'
        return false
      }

      const personName = person.trim()
      if (!personName) {
        this.error = 'Please fill in operator name.'
        return false
      }

      switch (step) {
        case 'approval': {
          if (personName === request.applicant) {
            this.error = 'Approver and applicant cannot be the same person.'
            return false
          }
          request.approver = personName
          request.approvedAt = nowText()
          request.status = 'Approving'
          sample.destructionStatus = 'Approving'
          this.pushActivity('Destruction Approval', `${request.sampleCode} approval completed.`, 'warning')

          break
        }
        case 'execute': {
          if (!request.approver) {
            this.error = 'Please complete approval first.'
            return false
          }
          if (personName === request.approver || personName === request.applicant) {
            this.error = 'Executor cannot be the same as applicant or approver.'
            return false
          }
          request.executor = personName
          request.executedAt = nowText()
          request.status = 'Executing'
          sample.destructionStatus = 'Executing'
          this.pushActivity('Destruction Execution', `${request.sampleCode} destruction executed.`, 'danger')

          break
        }
        case 'witness': {
          if (!request.executor) {
            this.error = 'Please complete execution first.'
            return false
          }
          if (personName === request.executor || personName === request.approver || personName === request.applicant) {
            this.error = 'Witness cannot be the same as previous roles.'
            return false
          }
          request.witness = personName
          request.witnessedAt = nowText()
          request.status = 'Witnessing'
          sample.destructionStatus = 'Witnessing'
          this.pushActivity('Destruction Witness', `${request.sampleCode} witness completed.`, 'safe')

          break
        }
        case 'record': {
          if (!request.witness) {
            this.error = 'Please complete witness first.'
            return false
          }
          if (personName === request.witness || personName === request.executor || personName === request.approver || personName === request.applicant) {
            this.error = 'Recorder cannot be the same as previous roles.'
            return false
          }
          request.recorder = personName
          request.recordedAt = nowText()
          request.note = note.trim() || request.note
          request.status = 'Recorded'
          sample.stage = 'Destroy'
          sample.stageIndex = stageIndexOf('Destroy')
          sample.closed = true
          sample.destructionStatus = 'Recorded'
          writeSampleChain(sample, 'Destroy', 'Destruction record archived, sample closed loop complete.', 'danger', `${personName} · Recorded`)
          this.pushActivity('Destruction Archive', `${request.sampleCode} record completed and closed.`, 'safe')

          break
        }
      // No default
      }

      this.selectedDestructionId = request.id
      this.error = ''
      this.persistWorkspace()
      eventBus.emit('apps:lab-trace:apply_destruction_step', {
        destructionId: request.id,
        sampleId: sample.id,
        step,
      })
      return true
    },
    markSelectedAsDestroyed (note = '') {
      const sample = this.selectedSample
      if (!sample) {
        return false
      }
      const request = this.createDestructionRequest(sample.id, {
        applicant: 'System',
        reason: note || 'Sample has entered end of storage period.',
      })
      if (!request) {
        return false
      }
      sample.destructionId = request.id
      sample.destructionStatus = request.status
      this.pushActivity('Destruction Application', `${sample.code} destruction request generated.`, 'warning')
      eventBus.emit('apps:lab-trace:mark_destruction', {
        sampleId: sample.id,
        destructionId: request.id,
      })
      return true
    },
    reopenForRetest (sampleId = '') {
      const sample = this.samples.find(item => item.id === sampleId)
      if (!sample) {
        return false
      }
      sample.stage = 'Prepare'
      sample.stageIndex = stageIndexOf('Prepare')
      sample.reviewStatus = 'Retest'
      sample.flagged = false
      sample.batchId = ''
      sample.batchNo = ''
      sample.qcStatus = 'Pending Entry'
      writeSampleChain(sample, 'Audit', 'Retest opened, returning to Prepare.', 'warning', 'System · Retest')
      this.pushActivity('Suggest Retest', `${sample.code} returned to Prepare node.`, 'warning')
      this.persistWorkspace()
      eventBus.emit('apps:lab-trace:reopen_for_retest', {
        sampleId,
      })
      return true
    },
    markSampleForDestruction (sampleId = '', reason = '') {
      const sample = this.samples.find(item => item.id === sampleId)
      if (!sample) {
        return false
      }
      const request = this.createDestructionRequest(sample.id, {
        applicant: 'System',
        reason: reason || 'Sample triggered destruction application.',
      })
      if (!request) {
        return false
      }
      sample.destructionStatus = request.status
      this.pushActivity('Destruction Application', `${sample.code} entered destruction application queue.`, 'warning')
      return true
    },
    setLastActionText (text = '') {
      this.lastActionText = text
      this.persistWorkspace()
    },
  },
})

export { ACTIVE_STAGES }
export { batchQcOptions, destructionSteps, reviewActions, stageDefinitions } from '@/apps/lab-trace/services/mockApi'

eventBus.on('controller:collect', payload => {
  const store = useLabTraceStore()
  if (payload?.app && payload.app !== 'lab-trace') {
    return
  }
  eventBus.emit('task:collected', {
    ...payload,
    app: 'lab-trace',
    state: snapshotStoreState(store),
  })
})
