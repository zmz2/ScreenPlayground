<template>
  <section class="reconciliation-page" data-testid="reconciliation-root">
    <header class="page-header">
      <div>
        <p class="eyebrow">Finance Reconciliation</p>
        <h1>Refund Reconciliation</h1>
        <p class="subtitle">Compare refund records with payment transactions, discover abnormal refunds</p>
      </div>
      <div class="header-actions">
        <button class="export-btn" type="button" @click="handleExport">
          <span class="export-icon">&#128190;</span> Export Report
        </button>
      </div>
    </header>

    <section class="summary-strip">
      <article class="summary-card">
        <span class="summary-label">Total Refund</span>
        <strong class="summary-value primary">¥{{ summary.totalRefund }}</strong>
      </article>
      <article class="summary-card matched">
        <span class="summary-label">Matched</span>
        <strong class="summary-value">{{ summary.matchedCount }} <small>items</small></strong>
      </article>
      <article class="summary-card unmatched">
        <span class="summary-label">Unmatched</span>
        <strong class="summary-value">{{ summary.unmatchedCount }} <small>items</small></strong>
      </article>
      <article class="summary-card diff">
        <span class="summary-label">Difference</span>
        <strong class="summary-value">¥{{ summary.diffAmount }}</strong>
        <span class="diff-count">{{ summary.diffCount }} differences</span>
      </article>
    </section>

    <section class="filter-bar">
      <div class="filter-group">
        <label>Status</label>
        <div class="filter-chips">
          <button
            v-for="opt in statusOptions"
            :key="opt.value"
            class="filter-chip"
            :class="{ active: statusFilter === opt.value }"
            @click="statusFilter = opt.value"
          >{{ opt.label }}</button>
        </div>
      </div>
      <div class="date-group">
        <label>Date Range</label>
        <div class="date-inputs">
          <input v-model="dateStart" class="date-input" type="date">
          <span class="date-sep">to</span>
          <input v-model="dateEnd" class="date-input" type="date">
        </div>
      </div>
    </section>

    <section class="table-panel panel">
      <div v-if="records.length > 0" class="table-wrapper">
        <table class="recon-table">
          <thead>
            <tr>
              <th>Reconcile ID</th>
              <th>Buyer</th>
              <th>After-Sales ID</th>
              <th>Refund</th>
              <th>Original Payment</th>
              <th>Diff</th>
              <th>Status</th>
              <th>Refund Time</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="rec in records"
              :key="rec.reconcileId"
              class="table-row"
              :class="{ 'row-anomaly': rec.status === 'diff' || rec.status === 'unmatched' }"
            >
              <td class="cell-id">{{ rec.reconcileId }}</td>
              <td>{{ rec.buyerName }}</td>
              <td class="cell-small">{{ rec.applyId }}</td>
              <td class="cell-amount">¥{{ rec.refundAmount }}</td>
              <td class="cell-amount">¥{{ rec.originalPayment.amount }}</td>
              <td>
                <span v-if="rec.diffAmount > 0" class="diff-value">¥{{ rec.diffAmount }}</span>
                <span v-else class="no-diff">-</span>
              </td>
              <td>
                <span class="status-pill" :class="`status-${rec.status}`">{{ rec.statusLabel }}</span>
              </td>
              <td class="cell-small">{{ rec.refundRecord.refundedAt }}</td>
              <td class="cell-actions">
                <template v-if="rec.status === 'matched'">
                  <span class="done-text">Reconciled</span>
                </template>
                <template v-else-if="rec.status === 'diff'">
                  <button class="action-sm" @click="openMarkDialog(rec, 'anomaly')">Mark Resolved</button>
                </template>
                <template v-else>
                  <button class="action-sm" @click="openMarkDialog(rec, 'reconciled')">Mark Reconciled</button>
                </template>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <div v-else class="empty-box">
        No reconciliation records.
      </div>
    </section>

    <div v-if="showMarkDialog" class="dialog-overlay" @click.self="showMarkDialog = false">
      <div class="mark-dialog">
        <h3>{{ dialogTitle }}</h3>
        <p class="dialog-hint">Reconcile ID: {{ currentRecord?.reconcileId }}</p>
        <div class="form-group">
          <label>Remark</label>
          <textarea v-model="markRemark" placeholder="Enter remark..." rows="3" />
        </div>
        <div class="dialog-actions">
          <button class="dialog-cancel" @click="showMarkDialog = false">Cancel</button>
          <button class="dialog-confirm" :disabled="!markRemark.trim()" @click="confirmMark">Confirm</button>
        </div>
      </div>
    </div>

    <div v-if="exporting" class="export-toast">
      <span class="spinner" /> Exporting report...
    </div>
  </section>
</template>

<script setup>
  import { computed, onMounted, ref } from 'vue'
  import {
    exportReconciliationReport,
    fetchReconciliationRecords,
    fetchReconciliationSummary,
    markAnomalyHandled,
    markReconciled,
  } from '@/apps/returns-center/services/mockApi'

  const records = ref([])
  const summary = ref({
    totalRefund: 0,
    matchedCount: 0,
    unmatchedCount: 0,
    diffCount: 0,
    diffAmount: 0,
    totalCount: 0,
  })
  const statusFilter = ref('all')
  const dateStart = ref('')
  const dateEnd = ref('')

  const statusOptions = [
    { label: 'All', value: 'all' },
    { label: 'Matched', value: 'matched' },
    { label: 'Unmatched', value: 'unmatched' },
    { label: 'Diff', value: 'diff' },
  ]

  const showMarkDialog = ref(false)
  const currentRecord = ref(null)
  const markType = ref('')
  const markRemark = ref('')
  const exporting = ref(false)

  const dialogTitle = computed(() => {
    if (markType.value === 'anomaly') return 'Mark Anomaly Resolved'
    return 'Mark Reconciled'
  })

  async function loadData () {
    const [recs, sum] = await Promise.all([
      fetchReconciliationRecords({ statusFilter: statusFilter.value }),
      fetchReconciliationSummary(),
    ])
    records.value = recs
    summary.value = sum
  }

  function openMarkDialog (rec, type) {
    currentRecord.value = rec
    markType.value = type
    markRemark.value = ''
    showMarkDialog.value = true
  }

  async function confirmMark () {
    if (!currentRecord.value || !markRemark.value.trim()) return
    try {
      await (markType.value === 'anomaly' ? markAnomalyHandled(currentRecord.value.reconcileId, markRemark.value) : markReconciled(currentRecord.value.reconcileId, markRemark.value))
      showMarkDialog.value = false
      currentRecord.value = null
      await loadData()
    } catch (error) {
      alert(error.message)
    }
  }

  async function handleExport () {
    exporting.value = true
    try {
      await exportReconciliationReport()
      alert('Report exported successfully!')
    } finally {
      exporting.value = false
    }
  }

  onMounted(loadData)
</script>

<style scoped>
.reconciliation-page {
  min-height: 100vh;
  padding: 24px;
  background: linear-gradient(180deg, #f8fafc 0%, #edf3f8 100%);
  color: #17324b;
}

.page-header {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  align-items: flex-start;
  padding: 20px;
  border: 1px solid rgba(23, 50, 75, 0.12);
  border-radius: 20px;
  background: rgba(255, 255, 255, 0.92);
  box-shadow: 0 16px 36px rgba(23, 50, 75, 0.07);
}

.page-header h1 {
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

.export-btn {
  border-radius: 999px;
  border: 1px solid rgba(23, 50, 75, 0.16);
  padding: 9px 14px;
  font: inherit;
  cursor: pointer;
  background: rgba(255, 255, 255, 0.82);
  color: #17324b;
  display: flex;
  align-items: center;
  gap: 6px;
  font-weight: 600;
}

.export-icon {
  font-size: 14px;
}

.summary-strip {
  margin-top: 14px;
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
}

.summary-card {
  padding: 14px 16px;
  border: 1px solid rgba(23, 50, 75, 0.12);
  border-radius: 20px;
  background: rgba(255, 255, 255, 0.92);
  box-shadow: 0 16px 36px rgba(23, 50, 75, 0.07);
}

.summary-card.matched {
  background: linear-gradient(135deg, rgba(76, 175, 80, 0.08), rgba(255, 255, 255, 0.9));
}

.summary-card.unmatched {
  background: linear-gradient(135deg, rgba(255, 152, 0, 0.08), rgba(255, 255, 255, 0.9));
}

.summary-card.diff {
  background: linear-gradient(135deg, rgba(206, 74, 89, 0.08), rgba(255, 255, 255, 0.9));
}

.summary-label {
  display: block;
  font-size: 12px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: #6b8092;
}

.summary-value {
  display: block;
  margin-top: 8px;
  font-size: 26px;
}

.summary-value.primary {
  color: #2a6fd2;
}

.summary-value small {
  font-size: 14px;
  font-weight: 600;
  color: #6b8092;
}

.diff-count {
  display: block;
  margin-top: 4px;
  font-size: 12px;
  color: #ce4a59;
}

.filter-bar {
  margin-top: 14px;
  display: flex;
  gap: 20px;
  align-items: flex-end;
  flex-wrap: wrap;
}

.filter-group label,
.date-group label {
  display: block;
  font-size: 12px;
  font-weight: 600;
  color: #6b8092;
  margin-bottom: 6px;
}

.filter-chips {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
}

.filter-chip {
  padding: 6px 14px;
  border-radius: 999px;
  border: 1px solid rgba(23, 50, 75, 0.14);
  background: rgba(255, 255, 255, 0.8);
  font-size: 13px;
  cursor: pointer;
  transition: all 0.15s;
  color: #17324b;
}

.filter-chip.active {
  background: #2a6fd2;
  color: #fff;
  border-color: #2a6fd2;
}

.date-inputs {
  display: flex;
  align-items: center;
  gap: 8px;
}

.date-input {
  padding: 6px 10px;
  border: 1px solid rgba(23, 50, 75, 0.14);
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.9);
  font-size: 13px;
  color: #17324b;
}

.date-sep {
  color: #6b8092;
  font-size: 12px;
}

.panel {
  padding: 16px;
  border: 1px solid rgba(23, 50, 75, 0.12);
  border-radius: 20px;
  background: rgba(255, 255, 255, 0.92);
  box-shadow: 0 16px 36px rgba(23, 50, 75, 0.07);
}

.table-wrapper {
  overflow-x: auto;
}

.recon-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 13px;
}

.recon-table thead th {
  padding: 10px 12px;
  text-align: left;
  font-weight: 600;
  color: #6b8092;
  font-size: 12px;
  border-bottom: 2px solid rgba(23, 50, 75, 0.1);
  white-space: nowrap;
}

.recon-table tbody td {
  padding: 10px 12px;
  border-bottom: 1px solid rgba(23, 50, 75, 0.06);
  vertical-align: middle;
}

.table-row.row-anomaly {
  background: rgba(206, 74, 89, 0.06);
}

.cell-id {
  font-weight: 600;
  font-family: monospace;
}

.cell-small {
  font-size: 12px;
  color: #5f7488;
}

.cell-amount {
  font-weight: 600;
  font-family: monospace;
}

.diff-value {
  color: #ce4a59;
  font-weight: 700;
}

.no-diff {
  color: #6b8092;
}

.status-pill {
  padding: 2px 10px;
  border-radius: 6px;
  font-size: 11px;
  font-weight: 600;
  display: inline-block;
}

.status-matched {
  background: rgba(76, 175, 80, 0.12);
  color: #388e3c;
}

.status-unmatched {
  background: rgba(255, 152, 0, 0.12);
  color: #f57c00;
}

.status-diff {
  background: rgba(206, 74, 89, 0.12);
  color: #ce4a59;
}

.cell-actions {
  white-space: nowrap;
}

.action-sm {
  padding: 4px 10px;
  border-radius: 6px;
  border: 1px solid rgba(42, 111, 210, 0.3);
  background: rgba(42, 111, 210, 0.08);
  color: #2a6fd2;
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.15s;
}

.action-sm:hover {
  background: rgba(42, 111, 210, 0.15);
}

.done-text {
  font-size: 12px;
  color: #388e3c;
}

.empty-box {
  padding: 30px;
  text-align: center;
  color: #6b8092;
  font-size: 14px;
}

.dialog-overlay {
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

.mark-dialog {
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

.mark-dialog h3 {
  margin: 0 0 8px;
  font-size: 18px;
}

.dialog-hint {
  margin: 0 0 16px;
  color: #6b8092;
  font-size: 13px;
}

.form-group {
  margin-bottom: 20px;
}

.form-group label {
  display: block;
  font-size: 13px;
  font-weight: 600;
  margin-bottom: 6px;
  color: #17324b;
}

.form-group textarea {
  width: 100%;
  padding: 10px 12px;
  border: 1px solid rgba(23, 50, 75, 0.14);
  border-radius: 10px;
  font: inherit;
  font-size: 14px;
  resize: vertical;
}

.dialog-actions {
  display: flex;
  gap: 10px;
  justify-content: flex-end;
}

.dialog-cancel {
  padding: 10px 20px;
  border-radius: 10px;
  border: 1px solid rgba(23, 50, 75, 0.16);
  background: #fff;
  color: #17324b;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
}

.dialog-confirm {
  padding: 10px 20px;
  border-radius: 10px;
  border: none;
  background: linear-gradient(135deg, #2a6fd2, #4da2f0);
  color: #fff;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
}

.dialog-confirm:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.export-toast {
  position: fixed;
  bottom: 30px;
  left: 50%;
  transform: translateX(-50%);
  background: rgba(23, 50, 75, 0.9);
  color: #fff;
  padding: 12px 24px;
  border-radius: 12px;
  font-size: 14px;
  font-weight: 600;
  z-index: 200;
  display: flex;
  align-items: center;
  gap: 8px;
}

.spinner {
  width: 16px;
  height: 16px;
  border: 2px solid rgba(255, 255, 255, 0.3);
  border-top-color: #fff;
  border-radius: 50%;
  animation: spin 0.6s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

@media (max-width: 1024px) {
  .summary-strip {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (max-width: 760px) {
  .reconciliation-page {
    padding: 16px;
  }

  .page-header {
    flex-direction: column;
  }

  .summary-strip {
    grid-template-columns: 1fr;
  }

  .filter-bar {
    flex-direction: column;
    align-items: flex-start;
  }

  .recon-table {
    font-size: 12px;
  }
}
</style>
