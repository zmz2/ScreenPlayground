import { defineStore } from 'pinia'
import {
  batchRefundApplies,
  batchReviewApplies,
  confirmReceipt,
  exportApplies,
  fetchCostAnalysis,
  fetchInsightsMetrics,
  fetchReturnReasonDistribution,
  fetchReturnsList,
  fetchReturnTrends,
  fetchServiceDesk,
  fetchStatsByRange,
  fetchTodayStats,
  handleDispute,
  processRefund,
  resetReturnsCenterMockSession,
  returnsMeta,
  reviewReturnApply,
} from '@/apps/returns-center/services/mockApi'
import { eventBus } from '@/shared/controller'
import { createSessionRng, pickByRng, randomInt, shuffleByRng } from '@/shared/utils/sessionRandom'

const sessionRng = createSessionRng()
const browserStateKey = 'fakeapps:returns-center:session'

function clone (value) {
  return JSON.parse(JSON.stringify(value ?? null))
}

function nowText (ts = Date.now()) {
  return new Date(ts).toLocaleString('en-US', { hour12: false })
}

function makeId (prefix = 'returns') {
  return `${prefix}-${Date.now()}-${randomInt(0, 0xFF_FF_FF, sessionRng).toString(16).slice(2, 8)}`
}

function currency (value) {
  return Number((Number(value || 0)).toFixed(2))
}

function readBrowserState () {
  if (typeof window === 'undefined') {
    return null
  }
  try {
    return JSON.parse(window.sessionStorage.getItem(browserStateKey) || 'null')
  } catch {
    return null
  }
}

function clearBrowserState () {
  if (typeof window === 'undefined') {
    return
  }
  try {
    window.sessionStorage.removeItem(browserStateKey)
  } catch {}
}

function normalizeReturnApply (ret = {}) {
  return {
    applyId: String(ret.applyId || makeId('ret')),
    orderId: String(ret.orderId || ''),
    orderNo: String(ret.orderNo || ''),
    buyerName: String(ret.buyerName || 'Anonymous User'),
    applyType: String(ret.applyType || 'Return & Refund'),
    status: String(ret.status || 'PENDING_REVIEW'),
    statusLabel: String(ret.statusLabel || 'Pending Review'),
    buyerReason: String(ret.buyerReason || ''),
    refundAmount: currency(ret.refundAmount || 0),
    itemCount: Number(ret.itemCount || 0),
    itemNames: String(ret.itemNames || ''),
    appliedAt: String(ret.appliedAt || nowText()),
    nextStep: String(ret.nextStep || ''),
    slaHoursLeft: Math.max(0, Number(ret.slaHoursLeft || 0)),
    riskLevel: String(ret.riskLevel || 'low'),
    trackingNo: String(ret.trackingNo || ''),
    carrier: String(ret.carrier || ''),
    rejectReason: String(ret.rejectReason || ''),
    disputeReason: String(ret.disputeReason || ''),
    note: String(ret.note || ''),
  }
}

function serializeSnapshot (store) {
  return clone({
    sessionActive: store.sessionActive,
    sessionTag: String(store.sessionTag || ''),
    returns: store.returns,
    selectedApplyId: store.selectedApplyId,
    actionHistory: store.actionHistory,
    activityFeed: store.activityFeed,
    lastActionText: store.lastActionText,
  })
}

function writeBrowserState (store) {
  if (typeof window === 'undefined') {
    return
  }
  try {
    window.sessionStorage.setItem(browserStateKey, JSON.stringify(serializeSnapshot(store)))
  } catch {}
}

function restoreSnapshot (store, snapshot = {}) {
  const source = clone(snapshot) || {}
  store.sessionActive = !!source.sessionActive
  store.sessionTag = String(source.sessionTag || '')
  store.returns = Array.isArray(source.returns) ? source.returns.map(normalizeReturnApply) : []
  store.selectedApplyId = String(source.selectedApplyId || '')
  store.actionHistory = Array.isArray(source.actionHistory) ? source.actionHistory.map(item => clone(item)) : []
  store.activityFeed = Array.isArray(source.activityFeed) ? source.activityFeed.map(item => clone(item)) : []
  store.lastActionText = String(source.lastActionText || '')
}

function summarizeSnapshot (store = {}) {
  const selected = (store.returns || []).find(item => item.applyId === store.selectedApplyId) || store.returns?.[0] || null
  return {
    tag: store.sessionTag || 'Unnamed Session',
    apply: selected?.buyerName || 'No application selected',
    status: selected?.statusLabel || 'Pending',
  }
}

function pushActivity (store, text, tone = 'info') {
  store.activityFeed = [
    { id: makeId('returns-feed'), time: nowText(), text, tone },
    ...(store.activityFeed || []),
  ].slice(0, 14)
}

function recordHistory (store, { reason = '', title = '', detail = '', route = '/apps/returns-center' } = {}) {
  const entry = {
    id: makeId('returns-history'),
    reason,
    title,
    detail,
    route,
    createdAt: nowText(),
    summary: summarizeSnapshot(store),
    state: serializeSnapshot(store),
  }
  store.actionHistory = [entry, ...(store.actionHistory || [])].slice(0, 24)
  writeBrowserState(store)
  return entry
}

function upsertReturn (store, ret) {
  const index = store.returns.findIndex(item => item.applyId === String(ret?.applyId || ''))
  const existing = index >= 0 ? store.returns[index] : null
  const merged = { ...(existing || {}), ...(ret || {}) }
  if (ret?.status && !ret?.statusLabel) {
    merged.statusLabel = returnsMeta.returnStatusLabels[ret.status] || ret.status
  }
  const normalized = normalizeReturnApply(merged)
  if (index === -1) {
    store.returns.unshift(normalized)
  } else {
    store.returns.splice(index, 1, normalized)
  }
  return normalized
}

function createBaseState () {
  return {
    sessionActive: false,
    sessionTag: '',
    returns: [],
    selectedApplyId: '',
    loading: false,
    error: '',
    actionHistory: [],
    activityFeed: [],
    lastActionText: '',
    selectedApplyIds: [],
    insightsMetrics: null,
    reasonDistribution: [],
    returnTrends: [],
    costAnalysis: [],
    insightsTimeRange: '30d',
    todayStats: null,
    statsRangeData: null,
    statsRange: '7d',
    statsDrawerOpen: false,
    // Custom finalCheck fields (set by RL action panel buttons)
    currentPage: undefined,
    statusCounts: undefined,
    latestReturnId: undefined,
    viewedReturnId: undefined,
    returnInitiated: undefined,
    selectedReason: undefined,
    returnRequestStarted: undefined,
    returnSubmitted: undefined,
    evidenceCompiled: undefined,
    appealSubmitted: undefined,
  }
}

export const useReturnsCenterStore = defineStore('returns-center-app', {
  state: () => createBaseState(),
  getters: {
    pendingReview () {
      return this.returns.filter(item => item.status === 'PENDING_REVIEW')
    },
    buyerShipping () {
      return this.returns.filter(item => item.status === 'BUYER_SHIPPING')
    },
    pendingReceipt () {
      return this.returns.filter(item => item.status === 'PENDING_RECEIPT')
    },
    pendingRefund () {
      return this.returns.filter(item => item.status === 'PENDING_REFUND')
    },
    disputed () {
      return this.returns.filter(item => item.status === 'DISPUTED')
    },
    selectedApply () {
      return this.returns.find(item => item.applyId === this.selectedApplyId) || this.returns[0] || null
    },
    totalRefundAmount () {
      return this.returns.reduce((sum, item) => sum + Number(item.refundAmount || 0), 0)
    },
    collectState () {
      return {
        sessionTag: this.sessionTag,
        selectedApplyId: this.selectedApplyId,
        pendingReviewCount: this.pendingReview.length,
        pendingReceiptCount: this.pendingReceipt.length,
        pendingRefundCount: this.pendingRefund.length,
        disputedCount: this.disputed.length,
      }
    },
    selectedItems () {
      return this.returns.filter(r => this.selectedApplyIds.includes(r.applyId))
    },
    selectedTotalAmount () {
      return this.selectedItems.reduce((sum, r) => sum + Number(r.refundAmount || 0), 0)
    },
    hasPendingReviewSelected () {
      return this.selectedItems.some(r => r.status === 'PENDING_REVIEW' || r.status === 'DISPUTED')
    },
    hasPendingRefundSelected () {
      return this.selectedItems.some(r => r.status === 'PENDING_REFUND')
    },
  },
  actions: {
    async startSession ({ force = false } = {}) {
      if (this.sessionActive && !force && this.returns.length > 0) {
        return this.returns
      }
      if (!force) {
        const persisted = readBrowserState()
        if (persisted?.sessionActive && Array.isArray(persisted.returns) && persisted.returns.length > 0) {
          Object.assign(this, createBaseState())
          restoreSnapshot(this, persisted)
          this.sessionActive = true
          return this.returns
        }
      }
      resetReturnsCenterMockSession()
      clearBrowserState()
      Object.assign(this, createBaseState())
      await this.loadDesk()
      this.sessionActive = true
      writeBrowserState(this)
      return this.returns
    },
    endSession () {
      this.sessionActive = false
      this.selectedApplyId = ''
      clearBrowserState()
    },
    async loadDesk () {
      this.loading = true
      this.error = ''
      try {
        const desk = await fetchServiceDesk()
        this.sessionTag = 'After-Sales Shift'
        this.returns = Array.isArray(desk.returns) ? desk.returns.map(normalizeReturnApply) : []
        this.selectedApplyId = ''
        this.lastActionText = `${this.returns.length} after-sales applications loaded. Prioritizing pending reviews.`
        this.activityFeed = [
          {
            id: makeId('returns-feed'),
            time: nowText(),
            tone: 'info',
            text: this.lastActionText,
          },
        ]
        writeBrowserState(this)
      } catch (error) {
        this.error = error?.message || 'Failed to load after-sales data'
      } finally {
        this.loading = false
      }
    },
    async rebuildDesk () {
      await this.startSession({ force: true })
    },
    selectApply (applyId = '') {
      this.selectedApplyId = String(applyId || '')
      if (this.selectedApplyId) {
        this.viewedReturnId = this.selectedApplyId
      }
      eventBus.emit('apps:returns-center:select_apply', { applyId: this.selectedApplyId })
      eventBus.emit('apps:returns-center:view_progress_detail', { applyId: this.selectedApplyId })
    },
    async reviewApply (applyId, action, rejectReason = '') {
      recordHistory(this, {
        reason: action === 'approve' ? 'approve-apply' : 'reject-apply',
        title: `${action === 'approve' ? 'Approved' : 'Rejected'} return application: ${this.returns.find(r => r.applyId === applyId)?.buyerName || ''}`,
        detail: rejectReason || 'Review completed',
      })
      const result = await reviewReturnApply(applyId, action, rejectReason)
      const normalized = upsertReturn(this, {
        ...result,
        status: action === 'approve' ? 'BUYER_SHIPPING' : 'REJECTED',
        rejectReason: action === 'approve' ? '' : (rejectReason || 'Does not meet return conditions'),
      })
      this.selectedApplyId = normalized.applyId
      this.lastActionText = action === 'approve' ? `${normalized.buyerName}'s return approved. Awaiting buyer to ship item back.` : `${normalized.buyerName}'s application rejected: ${normalized.rejectReason}`
      pushActivity(this, this.lastActionText, action === 'approve' ? 'success' : 'warning')
      writeBrowserState(this)
      eventBus.emit('apps:returns-center:review_apply', {
        applyId: normalized.applyId,
        action,
        status: normalized.statusLabel,
      })
      return normalized
    },
    async confirmReceiptAction (applyId, action, rejectReason = '') {
      recordHistory(this, {
        reason: action === 'confirm' ? 'confirm-receipt' : 'reject-receipt',
        title: `${action === 'confirm' ? 'Confirm Receipt' : 'Reject Refund'}: ${this.returns.find(r => r.applyId === applyId)?.buyerName || ''}`,
        detail: rejectReason || 'Receipt confirmed',
      })
      const result = await confirmReceipt(applyId, action, rejectReason)
      const normalized = upsertReturn(this, {
        ...result,
        status: action === 'confirm' ? 'PENDING_REFUND' : 'REJECTED',
        rejectReason: action === 'confirm' ? '' : (rejectReason || 'Returned item did not pass inspection'),
      })
      this.selectedApplyId = normalized.applyId
      this.lastActionText = action === 'confirm' ? `${normalized.buyerName}'s return received. Please confirm the refund.` : `Inspection failed. Rejected ${normalized.buyerName}: ${normalized.rejectReason}`
      pushActivity(this, this.lastActionText, action === 'confirm' ? 'success' : 'warning')
      writeBrowserState(this)
      eventBus.emit('apps:returns-center:confirm_receipt', {
        applyId: normalized.applyId,
        action,
        status: normalized.statusLabel,
      })
      return normalized
    },
    async refundAction (applyId) {
      recordHistory(this, {
        reason: 'process-refund',
        title: `Refund processed: ${this.returns.find(r => r.applyId === applyId)?.buyerName || ''}`,
        detail: 'Refund operation executed',
      })
      const result = await processRefund(applyId)
      const normalized = upsertReturn(this, result)
      this.selectedApplyId = normalized.applyId
      this.lastActionText = `Refunded ${normalized.buyerName} ¥${normalized.refundAmount}. Process complete.`
      pushActivity(this, this.lastActionText, 'success')
      writeBrowserState(this)
      eventBus.emit('apps:returns-center:process_refund', {
        applyId: normalized.applyId,
        amount: normalized.refundAmount,
      })
      return normalized
    },
    async disputeAction (applyId, action, rejectReason = '') {
      recordHistory(this, {
        reason: action === 'approve' ? 'approve-dispute' : 'reject-dispute',
        title: `${action === 'approve' ? 'Approved appeal' : 'Rejected appeal'}: ${this.returns.find(r => r.applyId === applyId)?.buyerName || ''}`,
        detail: rejectReason || 'Processed',
      })
      const result = await handleDispute(applyId, action, rejectReason)
      const normalized = upsertReturn(this, {
        ...result,
        status: action === 'approve' ? 'PENDING_REFUND' : 'REJECTED',
        rejectReason: action === 'approve' ? '' : (rejectReason || 'Appeal rejected after review'),
      })
      this.selectedApplyId = normalized.applyId
      this.lastActionText = action === 'approve' ? `After platform ruling, please confirm refund for ${normalized.buyerName}.` : `${normalized.buyerName}'s appeal rejected: ${normalized.rejectReason}`
      pushActivity(this, this.lastActionText, action === 'approve' ? 'success' : 'warning')
      writeBrowserState(this)
      eventBus.emit('apps:returns-center:handle_dispute', {
        applyId: normalized.applyId,
        action,
        status: normalized.statusLabel,
      })
      return normalized
    },
    toggleSelect (applyId) {
      const idx = this.selectedApplyIds.indexOf(applyId)
      if (idx === -1) {
        this.selectedApplyIds.push(applyId)
      } else {
        this.selectedApplyIds.splice(idx, 1)
      }
    },
    selectAll () {
      this.selectedApplyIds = this.returns.map(r => r.applyId)
    },
    clearSelection () {
      this.selectedApplyIds = []
    },
    async batchReview (action, rejectReason = '') {
      if (this.selectedApplyIds.length === 0) {
        return null
      }
      const result = await batchReviewApplies(this.selectedApplyIds, action, rejectReason)
      const ids = this.selectedApplyIds
      this.selectedApplyIds = []
      for (const id of ids) {
        const ret = this.returns.find(r => r.applyId === id)
        if (ret) {
          if (action === 'approve' && (ret.status === 'PENDING_REVIEW' || ret.status === 'DISPUTED')) {
            ret.status = 'BUYER_SHIPPING'
            ret.statusLabel = returnsMeta.returnStatusLabels['BUYER_SHIPPING']
          } else if (action === 'reject') {
            ret.status = 'REJECTED'
            ret.statusLabel = returnsMeta.returnStatusLabels['REJECTED']
            ret.rejectReason = rejectReason || 'Does not meet return conditions'
          }
        }
      }
      pushActivity(this, `Batch ${action === 'approve' ? 'approved' : 'rejected'}: ${result.success} succeeded, ${result.failed} failed`, result.failed === 0 ? 'success' : 'warning')
      writeBrowserState(this)
      return result
    },
    async batchRefund () {
      if (this.selectedApplyIds.length === 0) {
        return null
      }
      const result = await batchRefundApplies(this.selectedApplyIds)
      const ids = this.selectedApplyIds
      this.selectedApplyIds = []
      for (const id of ids) {
        const ret = this.returns.find(r => r.applyId === id)
        if (ret && ret.status === 'PENDING_REFUND') {
          ret.status = 'COMPLETED'
          ret.statusLabel = returnsMeta.returnStatusLabels['COMPLETED']
          ret.nextStep = 'Process completed'
        }
      }
      pushActivity(this, `Batch refund: ${result.success} succeeded, ${result.failed} failed`, result.failed === 0 ? 'success' : 'warning')
      writeBrowserState(this)
      return result
    },
    async batchExport () {
      if (this.selectedApplyIds.length === 0) {
        return null
      }
      const result = await exportApplies(this.selectedApplyIds)
      pushActivity(this, `Exported ${result.count} after-sales records`, 'info')
      return result
    },
    async loadInsights (timeRange) {
      this.loading = true
      try {
        this.insightsTimeRange = timeRange || this.insightsTimeRange
        const [metrics, reasons, trends, costs] = await Promise.all([
          fetchInsightsMetrics(this.insightsTimeRange),
          fetchReturnReasonDistribution(this.insightsTimeRange),
          fetchReturnTrends(this.insightsTimeRange),
          fetchCostAnalysis(this.insightsTimeRange),
        ])
        this.insightsMetrics = metrics?.metrics && !Array.isArray(metrics.metrics)
          ? metrics.metrics
          : (Array.isArray(metrics?.metrics) ? {} : (metrics || {}))
        this.reasonDistribution = Array.isArray(reasons)
          ? reasons
          : (Array.isArray(reasons?.distribution) ? reasons.distribution : [])
        this.returnTrends = Array.isArray(trends)
          ? trends
          : (Array.isArray(trends?.trends) ? trends.trends : [])
        this.costAnalysis = Array.isArray(costs)
          ? costs
          : (Array.isArray(costs?.costs) ? costs.costs : [])
      } finally {
        this.loading = false
      }
    },
    setInsightsTimeRange (range) {
      this.insightsTimeRange = range
    },
    async loadTodayStats () {
      const stats = await fetchTodayStats()
      this.todayStats = stats
    },
    async loadStatsRange (range) {
      this.statsRange = range
      const data = await fetchStatsByRange(range)
      this.statsRangeData = data
    },
    openStatsDrawer () {
      this.statsDrawerOpen = true
    },
    closeStatsDrawer () {
      this.statsDrawerOpen = false
    },
    navigateToReturns () {
      this.currentPage = 'returns'
      eventBus.emit('apps:returns-center:navigate_to_returns', { target: 'returns' })
    },
    countByStatus () {
      const counts = {}
      for (const ret of this.returns) {
        const s = ret.status || 'UNKNOWN'
        counts[s] = (counts[s] || 0) + 1
      }
      this.statusCounts = counts
      eventBus.emit('apps:returns-center:count_by_status', {})
    },
    findLatestReturn () {
      if (this.returns.length > 0) {
        this.latestReturnId = this.returns[0].applyId
      }
      eventBus.emit('apps:returns-center:find_latest_return', {})
    },
    initiateReturn () {
      this.returnInitiated = true
      eventBus.emit('apps:returns-center:initiate_return', {})
    },
    startReturnRequest () {
      this.returnRequestStarted = true
      eventBus.emit('apps:returns-center:start_return_request', {})
    },
    selectReturnReason (reason = '') {
      this.selectedReason = reason || 'Product quality issue'
      eventBus.emit('apps:returns-center:select_return_reason', { reason })
    },
    selectReasonAndMethod () {
      eventBus.emit('apps:returns-center:select_reason_and_method', { reason: 'quality', method: 'pickup' })
    },
    schedulePickup () {
      eventBus.emit('apps:returns-center:schedule_pickup', {})
    },
    submitReturn () {
      this.returnSubmitted = true
      eventBus.emit('apps:returns-center:submit_return', {})
    },
    findAwaitingEvidenceReturn () {
      eventBus.emit('apps:returns-center:find_awaiting_evidence_return', {})
    },
    selectEvidenceCategory () {
      eventBus.emit('apps:returns-center:select_evidence_category', { category: 'quality' })
    },
    uploadPhotos () {
      eventBus.emit('apps:returns-center:upload_photos', {})
    },
    submitEvidence () {
      eventBus.emit('apps:returns-center:submit_evidence', {})
    },
    findOldestPendingReturn () {
      eventBus.emit('apps:returns-center:find_oldest_pending_return', {})
    },
    modifyReturnReason () {
      eventBus.emit('apps:returns-center:modify_return_reason', {})
    },
    addSupplementaryNote () {
      eventBus.emit('apps:returns-center:add_supplementary_note', {})
    },
    submitModification () {
      eventBus.emit('apps:returns-center:submit_modification', {})
    },
    findHighestRefundReturn () {
      eventBus.emit('apps:returns-center:find_highest_refund_return', {})
    },
    viewTrackingTimeline () {
      eventBus.emit('apps:returns-center:view_tracking_timeline', {})
    },
    reportRefundStatus () {
      eventBus.emit('apps:returns-center:report_refund_status', {})
    },
    analyzeCompletedOrders () {
      eventBus.emit('apps:returns-center:analyze_completed_orders', {})
    },
    identifyQualifyingOrders () {
      eventBus.emit('apps:returns-center:identify_qualifying_orders', {})
    },
    mapReasonsToCategories () {
      eventBus.emit('apps:returns-center:map_reasons_to_categories', {})
    },
    selectFastestMethod () {
      eventBus.emit('apps:returns-center:select_fastest_method', { method: 'fastest' })
    },
    scheduleBatchPickup () {
      eventBus.emit('apps:returns-center:schedule_batch_pickup', {})
    },
    submitBatchReturns () {
      eventBus.emit('apps:returns-center:submit_batch_returns', {})
    },
    findRejectedReturn () {
      eventBus.emit('apps:returns-center:find_rejected_return', {})
    },
    initiateAppeal () {
      eventBus.emit('apps:returns-center:initiate_appeal', {})
    },
    researchPolicyArticles () {
      eventBus.emit('apps:returns-center:research_policy_articles', {})
    },
    compileEvidence () {
      this.evidenceCompiled = true
      eventBus.emit('apps:returns-center:compile_evidence', {})
    },
    requestEscalation () {
      eventBus.emit('apps:returns-center:request_escalation', {})
    },
    submitAppeal () {
      this.appealSubmitted = true
      eventBus.emit('apps:returns-center:submit_appeal', {})
    },
    trackAppealStatus () {
      eventBus.emit('apps:returns-center:track_appeal_status', {})
    },
    collectCompletedReturns () {
      eventBus.emit('apps:returns-center:collect_completed_returns', {})
    },
    calculateProcessingTimes () {
      eventBus.emit('apps:returns-center:calculate_processing_times', {})
    },
    identifyLongestReturn () {
      eventBus.emit('apps:returns-center:identify_longest_return', {})
    },
    compileReturnReport () {
      eventBus.emit('apps:returns-center:compile_return_report', {})
    },
    verifyRefundAccuracy () {
      eventBus.emit('apps:returns-center:verify_refund_accuracy', {})
    },
    startNewReturnWithLearnedMethod () {
      eventBus.emit('apps:returns-center:start_new_return_with_learned_method', {})
    },
    submitNewReturn () {
      eventBus.emit('apps:returns-center:submit_new_return', {})
    },
  },
})

eventBus.on('controller:collect', ({ app }) => {
  if (app !== 'returns-center') {
    return
  }
  const store = useReturnsCenterStore()
  eventBus.emit('task:collected', {
    app: 'returns-center',
    state: store.collectState,
  })
})
