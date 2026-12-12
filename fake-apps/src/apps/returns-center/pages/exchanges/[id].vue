<template>
  <section v-if="exchange" class="exchange-detail-page">
    <header class="page-header">
      <div>
        <button class="back-btn" @click="router.push('/apps/returns-center/exchanges')">&larr; Back to Exchange List</button>
        <h1>Exchange Detail</h1>
        <p class="subtitle">Exchange ID: {{ exchange.exchangeId }}</p>
      </div>
      <div class="status-header">
        <span class="status-badge" :class="`status-${exchange.status}`">{{ exchange.statusLabel }}</span>
        <span v-if="exchange.slaHoursLeft > 0" class="sla-badge">SLA: {{ exchange.slaHoursLeft }}h</span>
      </div>
    </header>

    <div class="detail-grid">
      <div class="detail-panel">
        <h3>Original Order Info</h3>
        <div class="info-section">
          <div class="info-row">
            <span class="label">Order ID</span>
            <span>{{ exchange.orderId }}</span>
          </div>
          <div class="info-row">
            <span class="label">Buyer</span>
            <span>{{ exchange.buyerName }}</span>
          </div>
          <div class="info-row">
            <span class="label">Applied At</span>
            <span>{{ exchange.appliedAt }}</span>
          </div>
          <div class="info-row">
            <span class="label">Reason</span>
            <span>{{ exchange.exchangeReason }}</span>
          </div>
          <div v-if="exchange.remark" class="info-row">
            <span class="label">Remark</span>
            <span>{{ exchange.remark }}</span>
          </div>
        </div>
      </div>

      <div class="detail-panel">
        <h3>Product Info</h3>
        <div class="info-section">
          <div class="compare-row">
            <div class="compare-col">
              <span class="col-label">Return Item</span>
              <div class="item-card">
                <strong>{{ exchange.returnItem.name }}</strong>
                <p>SKU: {{ exchange.returnItem.skuLabel || '-' }}</p>
                <p>Color: {{ exchange.returnItem.color }} / Size: {{ exchange.returnItem.size }}</p>
              </div>
            </div>
            <div class="arrow-icon">&#8594;</div>
            <div class="compare-col">
              <span class="col-label">Exchange Item</span>
              <div class="item-card">
                <strong>{{ exchange.exchangeItem.name }}</strong>
                <p>SKU: {{ exchange.exchangeItem.skuLabel || '-' }}</p>
                <p>Color: {{ exchange.exchangeItem.color }} / Size: {{ exchange.exchangeItem.size }}</p>
              </div>
            </div>
          </div>
          <div class="price-diff" :class="{ positive: exchange.priceDiff > 0, negative: exchange.priceDiff < 0 }">
            Diff: {{ exchange.priceDiff > 0 ? 'Buyer pays' : 'Refund to buyer' }} ¥{{ Math.abs(exchange.priceDiff) }}
          </div>
        </div>
      </div>

      <div class="detail-panel">
        <h3>Return Logistics</h3>
        <div class="info-section">
          <div v-if="exchange.returnTracking.trackingNo" class="info-row">
            <span class="label">Carrier</span>
            <span>{{ exchange.returnTracking.carrier }}</span>
          </div>
          <div v-if="exchange.returnTracking.trackingNo" class="info-row">
            <span class="label">Tracking No</span>
            <span class="tracking-no">{{ exchange.returnTracking.trackingNo }}</span>
          </div>
          <div v-else class="empty-hint">Waiting for buyer to ship item back</div>
        </div>
      </div>

      <div class="detail-panel">
        <h3>Exchange Outbound</h3>
        <div class="info-section">
          <template v-if="exchange.outboundTracking.trackingNo">
            <div class="info-row">
              <span class="label">Carrier</span>
              <span>{{ exchange.outboundTracking.carrier }}</span>
            </div>
            <div class="info-row">
              <span class="label">Tracking No</span>
              <span class="tracking-no">{{ exchange.outboundTracking.trackingNo }}</span>
            </div>
          </template>
          <template v-else>
            <div v-if="exchange.status === 'EXCHANGE_RECEIPT'" class="outbound-form">
              <div class="form-group">
                <label>Carrier</label>
                <select v-model="outboundForm.carrier">
                  <option v-for="c in carriers" :key="c" :value="c">{{ c }}</option>
                </select>
              </div>
              <div class="form-group">
                <label>Tracking No</label>
                <input v-model="outboundForm.trackingNo" placeholder="Enter tracking number" type="text">
              </div>
              <button class="submit-btn" @click="handleCreateOutbound">Create Outbound</button>
            </div>
            <div v-else-if="exchange.status === 'EXCHANGE_SHIPPING'" class="outbound-actions">
              <button class="submit-btn" @click="handleShipExchange">Confirm Shipped</button>
            </div>
            <div v-else class="empty-hint">Waiting to create outbound</div>
          </template>
        </div>
      </div>
    </div>

    <div v-if="exchange.status === 'EXCHANGE_PENDING'" class="action-panel">
      <h3>Review Actions</h3>
      <div class="action-buttons">
        <button class="action-btn approve" @click="handleReview('approve')">Approve</button>
        <button class="action-btn reject" @click="handleReview('reject')">Reject</button>
      </div>
    </div>

    <div v-if="exchange.status === 'EXCHANGE_RETURNING'" class="action-panel">
      <h3>Confirm Receipt</h3>
      <p class="action-copy">Buyer has shipped item back. Please inspect and confirm receipt.</p>
      <button class="submit-btn" @click="handleConfirmReceipt">Confirm Receipt & Inspect</button>
    </div>

    <div v-if="showReviewDialog" class="dialog-overlay" @click.self="showReviewDialog = false">
      <div class="dialog-content">
        <h3>Review Exchange Request</h3>
        <p>Are you sure you want to {{ reviewAction === 'approve' ? 'approve' : 'reject' }} this exchange?</p>
        <div v-if="reviewAction === 'reject'" class="form-group">
          <label>Rejection Reason</label>
          <select v-model="rejectReason">
            <option value="">Please select</option>
            <option v-for="reason in rejectReasons" :key="reason" :value="reason">{{ reason }}</option>
          </select>
        </div>
        <div class="dialog-actions">
          <button class="cancel-btn" @click="showReviewDialog = false">Cancel</button>
          <button class="submit-btn" @click="confirmReview">Confirm</button>
        </div>
      </div>
    </div>
  </section>

  <div v-else class="loading-page">
    <p>Loading...</p>
  </div>
</template>

<script setup>
  import { onMounted, reactive, ref } from 'vue'
  import { useRoute, useRouter } from 'vue-router'
  import {
    confirmExchangeReceipt,
    createExchangeOutbound,
    exchangesMeta,
    fetchExchangeDetail,
    reviewExchange,
    shipExchange,
  } from '@/apps/returns-center/services/mockApi'

  const router = useRouter()
  const route = useRoute()

  const exchange = ref(null)
  const showReviewDialog = ref(false)
  const reviewAction = ref('approve')
  const rejectReason = ref('')
  const rejectReasons = ['Does not meet exchange conditions', 'Product discontinued', 'Insufficient stock', 'Exchange period exceeded']
  const carriers = exchangesMeta.carriers

  const outboundForm = reactive({
    carrier: 'SF Express',
    trackingNo: '',
  })

  onMounted(async () => {
    await loadDetail()
  })

  async function loadDetail () {
    try {
      exchange.value = await fetchExchangeDetail(route.params.id)
    } catch (error) {
      console.error('Failed to load exchange detail:', error)
    }
  }

  async function handleReview (action) {
    reviewAction.value = action
    rejectReason.value = ''
    showReviewDialog.value = true
  }

  async function confirmReview () {
    if (reviewAction.value === 'reject' && !rejectReason.value) return
    await reviewExchange(exchange.value.exchangeId, reviewAction.value, rejectReason.value)
    showReviewDialog.value = false
    await loadDetail()
  }

  async function handleConfirmReceipt () {
    await confirmExchangeReceipt(exchange.value.exchangeId)
    await loadDetail()
  }

  async function handleCreateOutbound () {
    if (!outboundForm.trackingNo) return
    await createExchangeOutbound(exchange.value.exchangeId, outboundForm)
    await loadDetail()
  }

  async function handleShipExchange () {
    await shipExchange(exchange.value.exchangeId, outboundForm)
    await loadDetail()
  }
</script>

<style scoped>
.exchange-detail-page {
  min-height: 100vh;
  padding: 24px;
  background: linear-gradient(180deg, #f8fafc 0%, #edf3f8 100%);
  color: #17324b;
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  padding: 20px;
  border-radius: 20px;
  background: rgba(255, 255, 255, 0.92);
  border: 1px solid rgba(23, 50, 75, 0.12);
  box-shadow: 0 16px 36px rgba(23, 50, 75, 0.07);
}

.page-header h1 {
  margin: 8px 0 0;
}

.subtitle {
  margin: 4px 0 0;
  color: #5f7488;
  font-size: 13px;
}

.back-btn {
  background: none;
  border: none;
  color: #2a6fd2;
  font-size: 14px;
  cursor: pointer;
  padding: 0;
  margin-bottom: 8px;
}

.status-header {
  display: flex;
  gap: 8px;
  align-items: center;
}

.status-badge {
  padding: 6px 14px;
  border-radius: 999px;
  font-size: 13px;
  font-weight: 600;
}

.status-EXCHANGE_PENDING {
  background: rgba(42, 111, 210, 0.12);
  color: #2a6fd2;
}

.status-EXCHANGE_RETURNING {
  background: rgba(255, 152, 0, 0.12);
  color: #f57c00;
}

.status-EXCHANGE_RECEIPT {
  background: rgba(255, 152, 0, 0.12);
  color: #f57c00;
}

.status-EXCHANGE_SHIPPING {
  background: rgba(76, 175, 80, 0.12);
  color: #388e3c;
}

.status-EXCHANGE_COMPLETE {
  background: rgba(76, 175, 80, 0.12);
  color: #388e3c;
}

.status-REJECTED {
  background: rgba(206, 74, 89, 0.12);
  color: #ce4a59;
}

.sla-badge {
  padding: 4px 10px;
  border-radius: 999px;
  background: rgba(206, 74, 89, 0.12);
  color: #ce4a59;
  font-size: 12px;
  font-weight: 600;
}

.detail-grid {
  margin-top: 16px;
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 16px;
}

.detail-panel {
  padding: 20px;
  border-radius: 20px;
  background: rgba(255, 255, 255, 0.92);
  border: 1px solid rgba(23, 50, 75, 0.12);
  box-shadow: 0 16px 36px rgba(23, 50, 75, 0.07);
}

.detail-panel h3 {
  margin: 0 0 16px;
  font-size: 16px;
}

.info-section {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.info-row {
  display: flex;
  font-size: 13px;
}

.info-row .label {
  width: 80px;
  color: #6b8092;
  flex-shrink: 0;
}

.tracking-no {
  font-family: monospace;
  color: #2a6fd2;
}

.compare-row {
  display: flex;
  gap: 16px;
  align-items: center;
}

.compare-col {
  flex: 1;
}

.col-label {
  display: block;
  font-size: 12px;
  color: #6b8092;
  margin-bottom: 8px;
}

.item-card {
  padding: 12px;
  border-radius: 12px;
  background: rgba(23, 50, 75, 0.04);
  border: 1px solid rgba(23, 50, 75, 0.08);
}

.item-card strong {
  display: block;
  font-size: 14px;
  margin-bottom: 4px;
}

.item-card p {
  margin: 2px 0;
  color: #5f7488;
  font-size: 12px;
}

.arrow-icon {
  font-size: 24px;
  color: #2a6fd2;
}

.price-diff {
  margin-top: 12px;
  padding: 8px 12px;
  border-radius: 8px;
  font-size: 13px;
  font-weight: 600;
  text-align: center;
}

.price-diff.positive {
  background: rgba(255, 152, 0, 0.12);
  color: #f57c00;
}

.price-diff.negative {
  background: rgba(76, 175, 80, 0.12);
  color: #388e3c;
}

.empty-hint {
  color: #6b8092;
  font-size: 13px;
  text-align: center;
  padding: 16px;
}

.outbound-form {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.form-group {
  display: flex;
  flex-direction: column;
}

.form-group label {
  font-size: 13px;
  font-weight: 600;
  margin-bottom: 4px;
}

.form-group select,
.form-group input {
  padding: 8px 12px;
  border-radius: 10px;
  border: 1px solid rgba(23, 50, 75, 0.16);
  font-size: 14px;
  background: #fff;
}

.submit-btn {
  padding: 10px 20px;
  border-radius: 10px;
  border: none;
  background: linear-gradient(135deg, #2a6fd2, #4da2f0);
  color: #fff;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: transform 0.15s;
}

.submit-btn:hover {
  transform: translateY(-1px);
}

.action-panel {
  margin-top: 16px;
  padding: 20px;
  border-radius: 20px;
  background: rgba(255, 255, 255, 0.92);
  border: 1px solid rgba(23, 50, 75, 0.12);
  box-shadow: 0 16px 36px rgba(23, 50, 75, 0.07);
}

.action-panel h3 {
  margin: 0 0 12px;
}

.action-copy {
  margin: 0 0 16px;
  color: #5f7488;
  font-size: 14px;
}

.action-buttons {
  display: flex;
  gap: 12px;
}

.action-btn {
  padding: 10px 24px;
  border-radius: 10px;
  border: none;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: transform 0.15s;
}

.action-btn:hover {
  transform: translateY(-1px);
}

.action-btn.approve {
  background: linear-gradient(135deg, #2a6fd2, #4da2f0);
  color: #fff;
}

.action-btn.reject {
  background: rgba(206, 74, 89, 0.12);
  color: #ce4a59;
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

.dialog-content {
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

.dialog-content h3 {
  margin: 0 0 12px;
}

.dialog-content p {
  margin: 0 0 16px;
  color: #5f7488;
}

.form-group {
  margin-bottom: 16px;
}

.dialog-actions {
  display: flex;
  gap: 10px;
  justify-content: flex-end;
}

.cancel-btn {
  padding: 10px 20px;
  border-radius: 10px;
  border: 1px solid rgba(23, 50, 75, 0.16);
  background: #fff;
  color: #17324b;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
}

.loading-page {
  min-height: 60vh;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #5f7488;
}

@media (max-width: 760px) {
  .exchange-detail-page {
    padding: 16px;
  }
  .detail-grid {
    grid-template-columns: 1fr;
  }
  .page-header {
    flex-direction: column;
    gap: 12px;
  }
}
</style>
