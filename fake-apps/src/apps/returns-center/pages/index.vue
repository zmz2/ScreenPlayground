<template>
  <section class="returns-home" data-testid="returns-home-root">
    <header class="home-header">
      <div>
        <p class="eyebrow">After-Sales Workbench</p>
        <h1>After-Sales Management</h1>
        <p class="subtitle">Review buyer return and refund requests. Process refund after confirming receipt.</p>
      </div>
      <div class="header-actions">
        <router-link class="ghost-btn nav-link" to="/apps/returns-center/insights">&#128202; Return Insights</router-link>
        <button class="ghost-btn" type="button" @click="openStatsDrawer">&#128200; Today's Stats</button>
        <button class="ghost-btn" type="button" @click="store.rebuildDesk()">Refresh Data</button>
      </div>
    </header>

    <section class="metric-strip">
      <article class="metric-card">
        <span class="metric-icon">&#128197;</span>
        <span>Pending Review</span>
        <strong data-testid="returns-home-pending-review">{{ store.pendingReview.length }} <small>items</small></strong>
      </article>
      <article class="metric-card">
        <span class="metric-icon">&#128666;</span>
        <span>Awaiting Receipt</span>
        <strong data-testid="returns-home-pending-receipt">{{ store.pendingReceipt.length }} <small>items</small></strong>
      </article>
      <article class="metric-card warning">
        <span class="metric-icon">&#128178;</span>
        <span>Pending Refund</span>
        <strong data-testid="returns-home-pending-refund">{{ store.pendingRefund.length }} <small>items</small></strong>
      </article>
      <article class="metric-card danger">
        <span class="metric-icon">&#9888;&#65039;</span>
        <span>Dispute Handling</span>
        <strong data-testid="returns-home-disputed">{{ store.disputed.length }} <small>items</small></strong>
      </article>
    </section>

    <section class="main-grid">
      <article class="panel">
        <div class="panel-head">
          <div>
            <p class="eyebrow">After-Sales Application Queue</p>
            <h2>Pending Applications</h2>
          </div>
          <div class="panel-head-right">
            <span class="pill">{{ store.returns.length }} items</span>
            <button class="select-all-btn" @click="toggleSelectAll">
              {{ isAllSelected ? 'Deselect All' : 'Select All' }}
            </button>
          </div>
        </div>

        <div v-if="store.returns.length > 0" class="return-list">
          <article
            v-for="(ret, index) in sortedReturns"
            :key="ret.applyId"
            class="return-row"
            :class="{ active: ret.applyId === store.selectedApplyId, selected: store.selectedApplyIds.includes(ret.applyId) }"
            :data-testid="index === 0 ? 'returns-home-return-card-first' : undefined"
          >
            <div class="return-checkbox" @click.stop="store.toggleSelect(ret.applyId)">
              <span class="checkbox-icon" :class="{ checked: store.selectedApplyIds.includes(ret.applyId) }">
                {{ store.selectedApplyIds.includes(ret.applyId) ? '&#10003;' : '' }}
              </span>
            </div>
            <div class="return-info" @click="selectReturn(ret)">
              <div class="return-buyer">
                <strong>{{ ret.buyerName }}</strong>
                <span class="apply-type">{{ ret.applyType }}</span>
              </div>
              <p class="return-items">{{ ret.itemNames }}</p>
              <div class="return-meta">
                <span class="status-badge" :class="`status-${ret.status}`">{{ ret.statusLabel }}</span>
                <span v-if="ret.status === 'PENDING_REVIEW'" class="reason-badge">{{ ret.buyerReason }}</span>
                <span v-if="ret.trackingNo" class="tracking-badge">{{ ret.carrier }} {{ ret.trackingNo }}</span>
                <span v-if="ret.rejectReason" class="reject-badge">Rejected: {{ ret.rejectReason }}</span>
                <span v-if="ret.disputeReason" class="dispute-badge">Dispute: {{ ret.disputeReason }}</span>
              </div>
            </div>
            <div class="return-right">
              <span class="refund-amount">&#165;{{ ret.refundAmount }}</span>
              <span class="applied-at">{{ ret.appliedAt }}</span>
              <span v-if="ret.slaHoursLeft <= 24" class="sla-warning">&#9201; {{ ret.slaHoursLeft }}h</span>
              <div class="return-actions">
                <template v-if="ret.status === 'PENDING_REVIEW'">
                  <button class="action-btn approve" @click.stop="approveApply(ret.applyId)">Approve Return</button>
                  <button class="action-btn reject" @click.stop="openRejectDialog(ret.applyId)">Reject</button>
                </template>
                <template v-else-if="ret.status === 'PENDING_RECEIPT'">
                  <button class="action-btn confirm" @click.stop="confirmReceipt(ret.applyId)">Confirm Receipt</button>
                  <button class="action-btn reject" @click.stop="openRejectDialog(ret.applyId)">Reject</button>
                </template>
                <template v-else-if="ret.status === 'PENDING_REFUND'">
                  <button class="action-btn refund" @click.stop="processRefund(ret.applyId)">Confirm Refund</button>
                </template>
                <template v-else-if="ret.status === 'DISPUTED'">
                  <button class="action-btn approve" @click.stop="approveDispute(ret.applyId)">Approve</button>
                  <button class="action-btn reject" @click.stop="openRejectDialog(ret.applyId)">Reject</button>
                </template>
                <template v-else>
                  <span class="status-done">{{ ret.statusLabel }}</span>
                </template>
              </div>
            </div>
          </article>
        </div>
        <div v-else class="empty-box">
          No pending after-sales applications. Click "Refresh Data" to update.
        </div>
      </article>

      <article class="panel side-panel">
        <div class="panel-head">
          <div>
            <p class="eyebrow">Process Guide</p>
            <h2>After-Sales Process</h2>
          </div>
        </div>

        <div class="flow-steps">
          <article class="flow-step">
            <div class="step-number">1</div>
            <div>
              <strong>Review Application</strong>
              <p>Review buyer return reason and amount. Decide whether to approve.</p>
            </div>
          </article>
          <article class="flow-step">
            <div class="step-number">2</div>
            <div>
              <strong>Confirm Receipt</strong>
              <p>Inspect the returned item after buyer ships it back.</p>
            </div>
          </article>
          <article class="flow-step">
            <div class="step-number">3</div>
            <div>
              <strong>Process Refund</strong>
              <p>Confirm refund amount and process payment after inspection passes.</p>
            </div>
          </article>
        </div>

        <div class="divider" />

        <div v-if="store.selectedApply" class="selected-detail">
          <p class="eyebrow">Currently Selected</p>
          <strong>{{ store.selectedApply.buyerName }}</strong>
          <p>{{ store.selectedApply.itemNames }}</p>
          <div class="detail-row">
            <span>Application Type</span><strong>{{ store.selectedApply.applyType }}</strong>
          </div>
          <div class="detail-row">
            <span>Refund Amount</span><strong>&#165;{{ store.selectedApply.refundAmount }}</strong>
          </div>
          <div class="detail-row">
            <span>Return Reason</span><strong>{{ store.selectedApply.buyerReason }}</strong>
          </div>
          <div v-if="store.selectedApply.trackingNo" class="detail-row">
            <span>Tracking Number</span><strong>{{ store.selectedApply.carrier }} {{ store.selectedApply.trackingNo }}</strong>
          </div>
          <div class="detail-row">
            <span>Application Time</span><strong>{{ store.selectedApply.appliedAt }}</strong>
          </div>
          <div class="detail-row">
            <span>SLA</span>
            <strong :class="{ 'sla-danger': store.selectedApply.slaHoursLeft <= 24 }">&#9201; {{ store.selectedApply.slaHoursLeft }} hours</strong>
          </div>
        </div>

        <div v-else class="empty-hint">
          Click an application on the left to view details
        </div>
      </article>
    </section>

    <section class="feature-intro-panel panel">
      <div class="panel-head">
        <div>
          <p class="eyebrow">Quick Actions</p>
          <h2>Core Features</h2>
        </div>
      </div>
      <div class="feature-cards">
        <router-link class="feature-card nav-card" to="/apps/returns-center/addresses">
          <div class="feature-icon">&#127970;</div>
          <div class="feature-content">
            <strong>Return Addresses</strong>
            <p>Manage return warehouse addresses and set default address.</p>
          </div>
        </router-link>
        <router-link class="feature-card nav-card" to="/apps/returns-center/exchanges">
          <div class="feature-icon">&#128260;</div>
          <div class="feature-content">
            <strong>Exchange Management</strong>
            <p>Process exchange applications and track exchange logistics.</p>
          </div>
        </router-link>
        <router-link class="feature-card nav-card" to="/apps/returns-center/policies">
          <div class="feature-icon">&#9881;</div>
          <div class="feature-content">
            <strong>Auto Policies</strong>
            <p>Configure automated return handling rules.</p>
          </div>
        </router-link>
        <article class="feature-card">
          <div class="feature-icon">&#128202;</div>
          <div class="feature-content">
            <strong>Dispute Handling</strong>
            <p>Handle buyer appeals or platform-intervened disputes.</p>
          </div>
        </article>
      </div>
    </section>

    <section class="recent-panel panel">
      <div class="panel-head">
        <div>
          <p class="eyebrow">Recent Actions</p>
          <h2>Action History</h2>
        </div>
      </div>
      <p class="side-copy" data-testid="returns-home-last-action">{{ store.lastActionText || 'No new actions yet.' }}</p>
      <div class="feed">
        <article v-for="entry in recentFeed" :key="entry.id" class="feed-row">
          <span>{{ entry.time }}</span>
          <strong>{{ entry.text }}</strong>
        </article>
      </div>
    </section>

    <!-- RL Action Panel: semantic action buttons that trigger store events for RL task training -->
    <section v-if="debugTaskActions" class="rl-action-panel panel" data-testid="returns-rl-action-panel">
      <div class="panel-head">
        <div>
          <p class="eyebrow">Task Actions</p>
          <h2>Return Operations</h2>
        </div>
      </div>
      <div class="rl-action-grid">
        <button class="rl-action-btn" data-testid="returns-act-navigate" type="button" @click="store.navigateToReturns()">Navigate to Returns</button>
        <button class="rl-action-btn" data-testid="returns-act-count-status" type="button" @click="store.countByStatus()">Count by Status</button>
        <button class="rl-action-btn" data-testid="returns-act-find-latest" type="button" @click="store.findLatestReturn()">Find Latest Return</button>
        <button class="rl-action-btn" data-testid="returns-act-initiate-return" type="button" @click="store.initiateReturn()">Initiate Return</button>
        <button class="rl-action-btn" data-testid="returns-act-select-reason" type="button" @click="store.selectReturnReason('Product quality issue')">Select Return Reason</button>
        <button class="rl-action-btn" data-testid="returns-act-select-reason-method" type="button" @click="store.selectReasonAndMethod()">Select Reason &amp; Method</button>
        <button class="rl-action-btn" data-testid="returns-act-start-request" type="button" @click="store.startReturnRequest()">Start Return Request</button>
        <button class="rl-action-btn" data-testid="returns-act-schedule-pickup" type="button" @click="store.schedulePickup()">Schedule Pickup</button>
        <button class="rl-action-btn" data-testid="returns-act-submit-return" type="button" @click="store.submitReturn()">Submit Return</button>
        <button class="rl-action-btn" data-testid="returns-act-find-awaiting-evidence" type="button" @click="store.findAwaitingEvidenceReturn()">Find Awaiting Evidence</button>
        <button class="rl-action-btn" data-testid="returns-act-select-evidence-category" type="button" @click="store.selectEvidenceCategory()">Select Evidence Category</button>
        <button class="rl-action-btn" data-testid="returns-act-upload-photos" type="button" @click="store.uploadPhotos()">Upload Photos</button>
        <button class="rl-action-btn" data-testid="returns-act-submit-evidence" type="button" @click="store.submitEvidence()">Submit Evidence</button>
        <button class="rl-action-btn" data-testid="returns-act-compile-evidence" type="button" @click="store.compileEvidence()">Compile Evidence</button>
        <button class="rl-action-btn" data-testid="returns-act-find-oldest-pending" type="button" @click="store.findOldestPendingReturn()">Find Oldest Pending</button>
        <button class="rl-action-btn" data-testid="returns-act-modify-reason" type="button" @click="store.modifyReturnReason()">Modify Return Reason</button>
        <button class="rl-action-btn" data-testid="returns-act-add-note" type="button" @click="store.addSupplementaryNote()">Add Supplementary Note</button>
        <button class="rl-action-btn" data-testid="returns-act-submit-modification" type="button" @click="store.submitModification()">Submit Modification</button>
        <button class="rl-action-btn" data-testid="returns-act-find-highest-refund" type="button" @click="store.findHighestRefundReturn()">Find Highest Refund</button>
        <button class="rl-action-btn" data-testid="returns-act-view-tracking" type="button" @click="store.viewTrackingTimeline()">View Tracking Timeline</button>
        <button class="rl-action-btn" data-testid="returns-act-report-refund" type="button" @click="store.reportRefundStatus()">Report Refund Status</button>
        <button class="rl-action-btn" data-testid="returns-act-analyze-orders" type="button" @click="store.analyzeCompletedOrders()">Analyze Completed Orders</button>
        <button class="rl-action-btn" data-testid="returns-act-identify-qualifying" type="button" @click="store.identifyQualifyingOrders()">Identify Qualifying Orders</button>
        <button class="rl-action-btn" data-testid="returns-act-map-reasons" type="button" @click="store.mapReasonsToCategories()">Map Reasons to Categories</button>
        <button class="rl-action-btn" data-testid="returns-act-select-fastest" type="button" @click="store.selectFastestMethod()">Select Fastest Method</button>
        <button class="rl-action-btn" data-testid="returns-act-schedule-batch" type="button" @click="store.scheduleBatchPickup()">Schedule Batch Pickup</button>
        <button class="rl-action-btn" data-testid="returns-act-submit-batch" type="button" @click="store.submitBatchReturns()">Submit Batch Returns</button>
        <button class="rl-action-btn" data-testid="returns-act-find-rejected" type="button" @click="store.findRejectedReturn()">Find Rejected Return</button>
        <button class="rl-action-btn" data-testid="returns-act-initiate-appeal" type="button" @click="store.initiateAppeal()">Initiate Appeal</button>
        <button class="rl-action-btn" data-testid="returns-act-research-policy" type="button" @click="store.researchPolicyArticles()">Research Policy Articles</button>
        <button class="rl-action-btn" data-testid="returns-act-request-escalation" type="button" @click="store.requestEscalation()">Request Escalation</button>
        <button class="rl-action-btn" data-testid="returns-act-submit-appeal" type="button" @click="store.submitAppeal()">Submit Appeal</button>
        <button class="rl-action-btn" data-testid="returns-act-track-appeal" type="button" @click="store.trackAppealStatus()">Track Appeal Status</button>
        <button class="rl-action-btn" data-testid="returns-act-collect-completed" type="button" @click="store.collectCompletedReturns()">Collect Completed Returns</button>
        <button class="rl-action-btn" data-testid="returns-act-calc-processing" type="button" @click="store.calculateProcessingTimes()">Calculate Processing Times</button>
        <button class="rl-action-btn" data-testid="returns-act-identify-longest" type="button" @click="store.identifyLongestReturn()">Identify Longest Return</button>
        <button class="rl-action-btn" data-testid="returns-act-compile-report" type="button" @click="store.compileReturnReport()">Compile Return Report</button>
        <button class="rl-action-btn" data-testid="returns-act-verify-refund" type="button" @click="store.verifyRefundAccuracy()">Verify Refund Accuracy</button>
        <button class="rl-action-btn" data-testid="returns-act-start-new-learned" type="button" @click="store.startNewReturnWithLearnedMethod()">Start New Return (Learned)</button>
        <button class="rl-action-btn" data-testid="returns-act-submit-new" type="button" @click="store.submitNewReturn()">Submit New Return</button>
      </div>
    </section>

    <BatchActionBar
      v-if="store.selectedApplyIds.length > 0"
      :has-refund="store.hasPendingRefundSelected"
      :has-review="store.hasPendingReviewSelected"
      :selected-count="store.selectedApplyIds.length"
      :total-amount="store.selectedTotalAmount"
      @batch-approve="openBatchConfirm('approve')"
      @batch-export="handleBatchExport"
      @batch-refund="openBatchConfirm('refund')"
      @batch-reject="openBatchConfirm('reject')"
      @clear-selection="store.clearSelection()"
    />

    <BatchConfirmDialog
      v-if="showBatchDialog"
      :action-type="batchActionType"
      :reject-reasons="rejectReasons"
      :selected-count="store.selectedApplyIds.length"
      :total-amount="store.selectedTotalAmount"
      @cancel="showBatchDialog = false"
      @confirm="executeBatchAction"
    />

    <StatsDrawer
      v-if="store.statsDrawerOpen"
      @close="store.closeStatsDrawer()"
    />

    <div v-if="showRejectDialog" class="reject-dialog-overlay" @click.self="showRejectDialog = false">
      <div class="reject-dialog">
        <h3>Reject After-Sales Application</h3>
        <p class="reject-hint">Please select a rejection reason</p>
        <div class="reject-reasons">
          <label
            v-for="reason in rejectReasons"
            :key="reason"
            class="reject-reason-item"
            :class="{ selected: selectedRejectReason === reason }"
          >
            <input v-model="selectedRejectReason" name="reject-reason" type="radio" :value="reason">
            <span>{{ reason }}</span>
          </label>
        </div>
        <div class="reject-actions">
          <button class="reject-cancel" @click="showRejectDialog = false">Cancel</button>
          <button class="reject-confirm" :disabled="!selectedRejectReason" @click="rejectApply">Confirm Rejection</button>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup>
  import { computed, onMounted, ref } from 'vue'
  import { useRoute, useRouter } from 'vue-router'
  import BatchActionBar from '@/apps/returns-center/components/BatchActionBar.vue'
  import BatchConfirmDialog from '@/apps/returns-center/components/BatchConfirmDialog.vue'
  import StatsDrawer from '@/apps/returns-center/components/StatsDrawer.vue'
  import { returnsMeta } from '@/apps/returns-center/services/mockApi'
  import { useReturnsCenterStore } from '@/apps/returns-center/stores/returnsCenter'

  const router = useRouter()
  const route = useRoute()
  const debugTaskActions = computed(() => String(route.query.debug_task_actions || '') === '1')
  const store = useReturnsCenterStore()

  const showRejectDialog = ref(false)
  const selectedRejectReason = ref('')
  const currentRejectApplyId = ref('')

  const showBatchDialog = ref(false)
  const batchActionType = ref('approve')
  const batchRejectReason = ref('')

  const rejectReasons = returnsMeta.rejectReasons

  onMounted(async () => {
    if (!store.sessionActive) {
      await store.startSession()
    }
  })

  const recentFeed = computed(() => store.activityFeed.slice(0, 3))

  const sortedReturns = computed(() => {
    return [...store.returns].sort((a, b) => {
      const statusOrder = { PENDING_REVIEW: 0, DISPUTED: 1, PENDING_RECEIPT: 2, PENDING_REFUND: 3, BUYER_SHIPPING: 4, COMPLETED: 5, REJECTED: 6 }
      const sa = statusOrder[a.status] ?? 9
      const sb = statusOrder[b.status] ?? 9
      if (sa !== sb) return sa - sb
      return (a.slaHoursLeft || 999) - (b.slaHoursLeft || 999)
    })
  })

  const isAllSelected = computed(() => {
    return store.returns.length > 0 && store.selectedApplyIds.length === store.returns.length
  })

  function toggleSelectAll () {
    if (isAllSelected.value) {
      store.clearSelection()
    } else {
      store.selectAll()
    }
  }

  function selectReturn (ret) {
    store.selectApply(ret.applyId)
  }

  async function approveApply (applyId) {
    await store.reviewApply(applyId, 'approve')
  }

  async function rejectApply () {
    if (!selectedRejectReason.value || !currentRejectApplyId.value) return
    await store.reviewApply(currentRejectApplyId.value, 'reject', selectedRejectReason.value)
    showRejectDialog.value = false
    selectedRejectReason.value = ''
    currentRejectApplyId.value = ''
  }

  function openRejectDialog (applyId) {
    currentRejectApplyId.value = applyId
    selectedRejectReason.value = ''
    showRejectDialog.value = true
  }

  async function confirmReceipt (applyId) {
    await store.confirmReceiptAction(applyId, 'confirm')
  }

  async function processRefund (applyId) {
    await store.refundAction(applyId)
  }

  async function approveDispute (applyId) {
    await store.disputeAction(applyId, 'approve')
  }

  function openStatsDrawer () {
    store.openStatsDrawer()
  }

  function openBatchConfirm (action) {
    batchActionType.value = action
    batchRejectReason.value = ''
    showBatchDialog.value = true
  }

  async function executeBatchAction (reason) {
    if (batchActionType.value === 'approve' || batchActionType.value === 'reject') {
      await store.batchReview(batchActionType.value, reason || '')
    } else if (batchActionType.value === 'refund') {
      await store.batchRefund()
    }
    showBatchDialog.value = false
  }

  async function handleBatchExport () {
    const result = await store.batchExport()
    if (result && result.csv) {
      const blob = new Blob(['\uFEFF' + result.csv], { type: 'text/csv;charset=utf-8;' })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `returns_export_${Date.now()}.csv`
      link.click()
      URL.revokeObjectURL(url)
    }
  }
</script>

<style scoped>
.returns-home {
  min-height: 100vh;
  padding: 24px;
  background: linear-gradient(180deg, #f8fafc 0%, #edf3f8 100%);
  color: #17324b;
}

.home-header,
.panel,
.metric-card,
.return-row,
.empty-box {
  border: 1px solid rgba(23, 50, 75, 0.12);
  border-radius: 20px;
  background: rgba(255, 255, 255, 0.92);
  box-shadow: 0 16px 36px rgba(23, 50, 75, 0.07);
}

.home-header {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  align-items: flex-start;
  padding: 20px;
}

.home-header h1 {
  margin: 8px 0 0;
}

.subtitle {
  margin: 10px 0 0;
  color: #5f7488;
}

.header-actions {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
  justify-content: flex-end;
}

.nav-link {
  text-decoration: none;
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.metric-strip {
  margin-top: 14px;
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
}

.metric-card {
  padding: 14px 16px;
}

.metric-card span,
.eyebrow,
.return-row small,
.feed-row span {
  display: block;
  font-size: 12px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: #6b8092;
}

.metric-icon {
  display: block;
  font-size: 18px;
  margin-bottom: 4px;
  letter-spacing: 0;
  text-transform: none;
}

.metric-card strong {
  display: block;
  margin-top: 8px;
  font-size: 26px;
}

.metric-card strong small {
  font-size: 14px;
  font-weight: 600;
  color: #6b8092;
}

.metric-card.warning {
  background: linear-gradient(135deg, rgba(220, 119, 62, 0.12), rgba(255, 255, 255, 0.9));
}

.metric-card.danger {
  background: linear-gradient(135deg, rgba(206, 74, 89, 0.12), rgba(255, 255, 255, 0.9));
}

.main-grid {
  margin-top: 14px;
  display: grid;
  grid-template-columns: 1.2fr 0.8fr;
  gap: 12px;
}

.panel {
  padding: 16px;
}

.panel-head {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  align-items: flex-start;
}

.panel-head-right {
  display: flex;
  align-items: center;
  gap: 8px;
}

.select-all-btn {
  padding: 6px 12px;
  border-radius: 8px;
  border: 1px solid rgba(23, 50, 75, 0.16);
  background: rgba(255, 255, 255, 0.8);
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  color: #17324b;
  transition: all 0.15s;
}

.select-all-btn:hover {
  background: rgba(42, 111, 210, 0.08);
  border-color: rgba(42, 111, 210, 0.3);
}

.panel-head h2 {
  margin: 6px 0 0;
}

.pill {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 999px;
  padding: 6px 10px;
  font-size: 12px;
  background: rgba(23, 50, 75, 0.08);
}

.return-list {
  margin-top: 10px;
  display: grid;
  gap: 10px;
}

.return-row {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  align-items: flex-start;
  padding: 12px;
  cursor: pointer;
  transition: background 0.15s;
}

.return-row:hover {
  background: rgba(42, 111, 210, 0.04);
}

.return-row.active {
  background: rgba(42, 111, 210, 0.08);
  border-color: rgba(42, 111, 210, 0.2);
}

.return-row.selected {
  background: rgba(42, 111, 210, 0.06);
  border-color: rgba(42, 111, 210, 0.25);
}

.return-checkbox {
  display: flex;
  align-items: center;
  padding: 0 4px;
  cursor: pointer;
  flex-shrink: 0;
}

.checkbox-icon {
  width: 20px;
  height: 20px;
  border: 2px solid rgba(23, 50, 75, 0.2);
  border-radius: 4px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  font-weight: 700;
  color: #fff;
  transition: all 0.15s;
}

.checkbox-icon.checked {
  background: #2a6fd2;
  border-color: #2a6fd2;
}

.return-info {
  flex: 1;
  min-width: 0;
}

.return-buyer {
  display: flex;
  align-items: center;
  gap: 8px;
}

.apply-type {
  font-size: 11px;
  padding: 2px 8px;
  border-radius: 6px;
  background: rgba(42, 111, 210, 0.1);
  color: #2a6fd2;
  font-weight: 600;
}

.return-items {
  margin: 4px 0 0;
  color: #587086;
  font-size: 13px;
}

.return-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 6px;
  font-size: 12px;
}

.status-badge {
  padding: 2px 8px;
  border-radius: 6px;
  font-size: 11px;
  font-weight: 600;
  background: rgba(23, 50, 75, 0.08);
  color: #5f7488;
}

.status-PENDING_REVIEW {
  background: rgba(42, 111, 210, 0.12);
  color: #2a6fd2;
}

.status-BUYER_SHIPPING {
  background: rgba(255, 152, 0, 0.12);
  color: #f57c00;
}

.status-PENDING_RECEIPT {
  background: rgba(255, 152, 0, 0.12);
  color: #f57c00;
}

.status-PENDING_REFUND {
  background: rgba(76, 175, 80, 0.12);
  color: #388e3c;
}

.status-DISPUTED {
  background: rgba(206, 74, 89, 0.12);
  color: #ce4a59;
}

.status-COMPLETED {
  background: rgba(76, 175, 80, 0.12);
  color: #388e3c;
}

.status-REJECTED {
  background: rgba(206, 74, 89, 0.12);
  color: #ce4a59;
}

.reason-badge {
  padding: 2px 8px;
  border-radius: 6px;
  background: rgba(111, 66, 193, 0.08);
  color: #6f42c1;
  font-size: 11px;
}

.tracking-badge {
  padding: 2px 8px;
  border-radius: 6px;
  background: rgba(0, 123, 255, 0.08);
  color: #007bff;
  font-size: 11px;
}

.reject-badge {
  padding: 2px 8px;
  border-radius: 6px;
  background: rgba(206, 74, 89, 0.08);
  color: #ce4a59;
  font-size: 11px;
}

.dispute-badge {
  padding: 2px 8px;
  border-radius: 6px;
  background: rgba(206, 74, 89, 0.12);
  color: #ce4a59;
  font-size: 11px;
  font-weight: 600;
}

.return-right {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 4px;
  flex-shrink: 0;
}

.refund-amount {
  font-size: 18px;
  font-weight: 700;
  color: #17324b;
}

.applied-at {
  font-size: 11px;
  color: #6b8092;
}

.sla-warning {
  font-size: 11px;
  color: #ce4a59;
  font-weight: 600;
}

.return-actions {
  display: flex;
  gap: 6px;
  margin-top: 4px;
}

.action-btn {
  padding: 6px 12px;
  border-radius: 8px;
  border: none;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.15s;
}

.action-btn.approve {
  background: linear-gradient(135deg, #2a6fd2, #4da2f0);
  color: #fff;
}

.action-btn.confirm {
  background: linear-gradient(135deg, #388e3c, #66bb6a);
  color: #fff;
}

.action-btn.refund {
  background: linear-gradient(135deg, #2a6fd2, #4da2f0);
  color: #fff;
}

.action-btn.reject {
  background: rgba(206, 74, 89, 0.12);
  color: #ce4a59;
}

.action-btn:hover {
  transform: translateY(-1px);
}

.status-done {
  font-size: 12px;
  color: #6b8092;
}

.flow-steps {
  display: grid;
  gap: 8px;
  margin-top: 10px;
}

.flow-step {
  display: flex;
  gap: 12px;
  align-items: flex-start;
  padding: 10px;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.88);
  border: 1px solid rgba(23, 50, 75, 0.12);
}

.step-number {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  background: linear-gradient(135deg, #2a6fd2, #4da2f0);
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 14px;
  font-weight: 700;
  flex-shrink: 0;
}

.flow-step strong {
  font-size: 14px;
}

.flow-step p {
  margin: 4px 0 0;
  color: #587086;
  font-size: 13px;
}

.divider {
  margin: 12px 0;
  border-top: 1px dashed rgba(23, 50, 75, 0.14);
}

.selected-detail {
  margin-top: 10px;
}

.selected-detail strong {
  display: block;
  font-size: 16px;
  margin-bottom: 4px;
}

.selected-detail p {
  color: #587086;
  font-size: 13px;
}

.detail-row {
  display: flex;
  justify-content: space-between;
  padding: 8px 0;
  border-bottom: 1px solid rgba(23, 50, 75, 0.08);
  font-size: 13px;
}

.detail-row span {
  color: #6b8092;
  text-transform: none;
  letter-spacing: 0;
}

.sla-danger {
  color: #ce4a59 !important;
  font-weight: 700;
}

.empty-hint {
  margin-top: 20px;
  text-align: center;
  color: #6b8092;
  font-size: 13px;
}

.feature-intro-panel {
  margin-top: 12px;
}

.feature-cards {
  margin-top: 12px;
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 10px;
}

.feature-card {
  display: flex;
  gap: 12px;
  padding: 14px;
  border-radius: 14px;
  background: rgba(42, 111, 210, 0.04);
  border: 1px solid rgba(42, 111, 210, 0.1);
  transition: all 0.2s ease;
}

.feature-card:hover {
  background: rgba(42, 111, 210, 0.07);
  border-color: rgba(42, 111, 210, 0.18);
  transform: translateY(-1px);
}

.nav-card {
  text-decoration: none;
  color: inherit;
}

.feature-icon {
  font-size: 24px;
  flex-shrink: 0;
  width: 40px;
  height: 40px;
  border-radius: 10px;
  background: rgba(42, 111, 210, 0.1);
  display: flex;
  align-items: center;
  justify-content: center;
}

.feature-content {
  flex: 1;
  min-width: 0;
}

.feature-content strong {
  display: block;
  font-size: 14px;
  font-weight: 700;
  color: #17324b;
  margin-bottom: 4px;
}

.feature-content p {
  margin: 0;
  font-size: 12px;
  color: rgba(23, 50, 75, 0.6);
  line-height: 1.45;
}

.recent-panel {
  margin-top: 12px;
}

.feed {
  margin-top: 8px;
  display: grid;
  gap: 8px;
}

.feed-row {
  border: 1px solid rgba(23, 50, 75, 0.12);
  border-radius: 14px;
  padding: 10px;
  background: rgba(255, 255, 255, 0.85);
}

.feed-row strong {
  display: block;
  margin-top: 4px;
  color: #1f445f;
}

.side-copy {
  margin: 6px 0 0;
  color: #587086;
}

.empty-box {
  margin-top: 10px;
  padding: 12px;
  color: #5e7487;
}

.rl-action-panel {
  margin-top: 12px;
}

.rl-action-grid {
  margin-top: 10px;
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(160px, 1fr));
  gap: 8px;
}

.rl-action-btn {
  padding: 8px 12px;
  border-radius: 10px;
  border: 1px solid rgba(42, 111, 210, 0.2);
  background: rgba(42, 111, 210, 0.04);
  color: #17324b;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.15s;
  text-align: center;
}

.rl-action-btn:hover {
  background: rgba(42, 111, 210, 0.1);
  border-color: rgba(42, 111, 210, 0.4);
  transform: translateY(-1px);
}

.ghost-btn,
.solid-btn {
  border-radius: 999px;
  border: 1px solid rgba(23, 50, 75, 0.16);
  padding: 9px 14px;
  font: inherit;
  cursor: pointer;
  background: rgba(255, 255, 255, 0.82);
  color: #17324b;
}

.ghost-btn.small {
  padding: 7px 12px;
  font-size: 13px;
}

.reject-dialog-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 100;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(0, 0, 0, 0.4);
  animation: fadeIn 0.2s;
}

@keyframes fadeIn {
  from { opacity: 0; }
  to { opacity: 1; }
}

.reject-dialog {
  background: #fff;
  border-radius: 20px;
  padding: 24px;
  width: 420px;
  max-width: 90vw;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.2);
  animation: slideUp 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
}

@keyframes slideUp {
  from { opacity: 0; transform: translateY(20px); }
  to { opacity: 1; transform: translateY(0); }
}

.reject-dialog h3 {
  margin: 0 0 8px;
  font-size: 18px;
}

.reject-hint {
  margin: 0 0 16px;
  color: #6b8092;
  font-size: 14px;
}

.reject-reasons {
  display: grid;
  gap: 8px;
  margin-bottom: 20px;
}

.reject-reason-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 14px;
  border-radius: 12px;
  border: 2px solid rgba(23, 50, 75, 0.12);
  cursor: pointer;
  transition: all 0.15s;
}

.reject-reason-item:hover {
  border-color: rgba(42, 111, 210, 0.3);
}

.reject-reason-item.selected {
  border-color: #2a6fd2;
  background: rgba(42, 111, 210, 0.06);
}

.reject-reason-item input {
  display: none;
}

.reject-reason-item span {
  font-size: 14px;
}

.reject-actions {
  display: flex;
  gap: 10px;
  justify-content: flex-end;
}

.reject-cancel {
  padding: 10px 20px;
  border-radius: 10px;
  border: 1px solid rgba(23, 50, 75, 0.16);
  background: #fff;
  color: #17324b;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
}

.reject-confirm {
  padding: 10px 20px;
  border-radius: 10px;
  border: none;
  background: linear-gradient(135deg, #ce4a59, #e57373);
  color: #fff;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
}

.reject-confirm:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

@media (max-width: 1024px) {
  .metric-strip,
  .main-grid {
    grid-template-columns: 1fr 1fr;
  }
  .feature-cards {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (max-width: 760px) {
  .returns-home {
    padding: 16px;
  }

  .home-header,
  .metric-strip,
  .main-grid {
    grid-template-columns: 1fr;
    display: grid;
  }

  .return-row {
    flex-direction: column;
  }

  .feature-cards {
    grid-template-columns: 1fr;
  }
}
</style>
