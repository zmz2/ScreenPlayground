<template>
  <section class="exchanges-page">
    <header class="page-header">
      <div>
        <p class="eyebrow">Exchange Management</p>
        <h1>Exchange Orders</h1>
        <p class="subtitle">Process buyer exchange requests, track exchange logistics and shipping status</p>
      </div>
    </header>

    <div class="filters-bar">
      <div class="filter-group">
        <button
          v-for="status in statusFilters"
          :key="status.value"
          class="filter-btn"
          :class="{ active: activeFilter === status.value }"
          @click="activeFilter = status.value"
        >
          {{ status.label }}
        </button>
      </div>
      <input
        v-model="searchText"
        class="search-input"
        data-testid="exchanges-search"
        placeholder="Search buyer name or exchange ID..."
        type="text"
      >
    </div>

    <div v-if="loading" class="loading-box">Loading...</div>

    <div v-else-if="filteredExchanges.length === 0" class="empty-box">
      No exchange order data yet.
    </div>

    <div v-else class="exchange-table">
      <div class="table-header">
        <span class="col-id">Exchange ID</span>
        <span class="col-buyer">Buyer</span>
        <span class="col-item">Exchange Item</span>
        <span class="col-reason">Reason</span>
        <span class="col-status">Status</span>
        <span class="col-time">Applied At</span>
        <span class="col-action">Action</span>
      </div>

      <div
        v-for="ex in filteredExchanges"
        :key="ex.exchangeId"
        class="table-row"
        :class="`status-${ex.status}`"
      >
        <span class="col-id">{{ ex.exchangeId }}</span>
        <span class="col-buyer">{{ ex.buyerName }}</span>
        <span class="col-item">{{ ex.exchangeItem.name }} ({{ ex.exchangeItem.color }}/{{ ex.exchangeItem.size }})</span>
        <span class="col-reason">{{ ex.exchangeReason }}</span>
        <span class="col-status">
          <span class="status-badge" :class="`status-${ex.status}`">{{ ex.statusLabel }}</span>
          <span v-if="ex.slaHoursLeft > 0 && ex.status === 'EXCHANGE_PENDING'" class="sla-warning">
            {{ ex.slaHoursLeft }}h
          </span>
        </span>
        <span class="col-time">{{ ex.appliedAt }}</span>
        <span class="col-action">
          <button class="action-btn primary" @click="viewDetail(ex.exchangeId)">View Detail</button>
        </span>
      </div>
    </div>

    <div v-if="showReviewDialog" class="dialog-overlay" @click.self="showReviewDialog = false">
      <div class="dialog-content">
        <h3>Review Exchange Request</h3>
        <p>Are you sure you want to {{ reviewAction === 'approve' ? 'approve' : 'reject' }} buyer {{ reviewTarget?.buyerName }}'s exchange request?</p>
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
</template>

<script setup>
  import { computed, onMounted, ref } from 'vue'
  import { useRouter } from 'vue-router'
  import {
    exchangesMeta,
    fetchExchangeList,
    reviewExchange,
  } from '@/apps/returns-center/services/mockApi'

  const router = useRouter()

  const exchanges = ref([])
  const loading = ref(false)
  const activeFilter = ref('ALL')
  const searchText = ref('')

  const showReviewDialog = ref(false)
  const reviewTarget = ref(null)
  const reviewAction = ref('approve')
  const rejectReason = ref('')

  const rejectReasons = ['Does not meet exchange conditions', 'Product discontinued', 'Insufficient stock', 'Exchange period exceeded']

  const statusFilters = [
    { label: 'All', value: 'ALL' },
    { label: 'Pending Review', value: 'EXCHANGE_PENDING' },
    { label: 'Buyer Returning', value: 'EXCHANGE_RETURNING' },
    { label: 'Awaiting Receipt', value: 'EXCHANGE_RECEIPT' },
    { label: 'Shipping', value: 'EXCHANGE_SHIPPING' },
    { label: 'Completed', value: 'EXCHANGE_COMPLETE' },
  ]

  const filteredExchanges = computed(() => {
    let result = exchanges.value

    if (activeFilter.value !== 'ALL') {
      result = result.filter(ex => ex.status === activeFilter.value)
    }

    if (searchText.value) {
      const text = searchText.value.toLowerCase()
      result = result.filter(ex =>
        ex.buyerName.toLowerCase().includes(text)
        || ex.exchangeId.toLowerCase().includes(text),
      )
    }

    return result
  })

  onMounted(async () => {
    await loadExchanges()
  })

  async function loadExchanges () {
    loading.value = true
    try {
      exchanges.value = await fetchExchangeList()
    } catch (error) {
      console.error('Failed to load exchanges:', error)
    } finally {
      loading.value = false
    }
  }

  function viewDetail (exchangeId) {
    router.push(`/apps/returns-center/exchanges/${exchangeId}`)
  }

  async function handleReview (exchange, action) {
    reviewTarget.value = exchange
    reviewAction.value = action
    rejectReason.value = ''
    showReviewDialog.value = true
  }

  async function confirmReview () {
    if (reviewAction.value === 'reject' && !rejectReason.value) {
      return
    }
    await reviewExchange(reviewTarget.value.exchangeId, reviewAction.value, rejectReason.value)
    showReviewDialog.value = false
    await loadExchanges()
  }
</script>

<style scoped>
.exchanges-page {
  min-height: 100vh;
  padding: 24px;
  background: linear-gradient(180deg, #f8fafc 0%, #edf3f8 100%);
  color: #17324b;
}

.page-header {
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
  margin: 10px 0 0;
  color: #5f7488;
}

.eyebrow {
  font-size: 12px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: #6b8092;
}

.filters-bar {
  margin-top: 16px;
  display: flex;
  gap: 16px;
  align-items: center;
  flex-wrap: wrap;
}

.filter-group {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.filter-btn {
  padding: 8px 16px;
  border-radius: 999px;
  border: 1px solid rgba(23, 50, 75, 0.16);
  background: rgba(255, 255, 255, 0.82);
  color: #17324b;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.15s;
}

.filter-btn.active {
  background: linear-gradient(135deg, #2a6fd2, #4da2f0);
  color: #fff;
  border-color: transparent;
}

.search-input {
  padding: 10px 16px;
  border-radius: 14px;
  border: 1px solid rgba(23, 50, 75, 0.12);
  background: rgba(255, 255, 255, 0.92);
  font-size: 14px;
  color: #17324b;
  outline: none;
  flex: 1;
  min-width: 200px;
}

.search-input:focus {
  border-color: #2a6fd2;
}

.loading-box,
.empty-box {
  margin-top: 20px;
  padding: 40px;
  text-align: center;
  border-radius: 20px;
  background: rgba(255, 255, 255, 0.92);
  border: 1px solid rgba(23, 50, 75, 0.12);
  color: #5f7488;
}

.exchange-table {
  margin-top: 16px;
  border-radius: 20px;
  background: rgba(255, 255, 255, 0.92);
  border: 1px solid rgba(23, 50, 75, 0.12);
  box-shadow: 0 16px 36px rgba(23, 50, 75, 0.07);
  overflow: hidden;
}

.table-header {
  display: grid;
  grid-template-columns: 100px 80px 1fr 120px 120px 140px 100px;
  gap: 12px;
  padding: 14px 20px;
  background: rgba(23, 50, 75, 0.04);
  font-size: 12px;
  font-weight: 600;
  color: #6b8092;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.table-row {
  display: grid;
  grid-template-columns: 100px 80px 1fr 120px 120px 140px 100px;
  gap: 12px;
  padding: 14px 20px;
  border-top: 1px solid rgba(23, 50, 75, 0.08);
  align-items: center;
  font-size: 13px;
  transition: background 0.15s;
}

.table-row:hover {
  background: rgba(42, 111, 210, 0.04);
}

.status-badge {
  padding: 3px 8px;
  border-radius: 6px;
  font-size: 11px;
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

.sla-warning {
  display: inline-block;
  margin-left: 6px;
  font-size: 11px;
  color: #ce4a59;
  font-weight: 600;
}

.action-btn {
  padding: 6px 12px;
  border-radius: 8px;
  border: 1px solid rgba(23, 50, 75, 0.16);
  background: rgba(255, 255, 255, 0.82);
  color: #17324b;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.15s;
}

.action-btn.primary {
  background: linear-gradient(135deg, #2a6fd2, #4da2f0);
  color: #fff;
  border: none;
}

.action-btn:hover {
  transform: translateY(-1px);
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

.form-group label {
  display: block;
  font-size: 13px;
  font-weight: 600;
  margin-bottom: 6px;
}

.form-group select {
  width: 100%;
  padding: 10px;
  border-radius: 10px;
  border: 1px solid rgba(23, 50, 75, 0.16);
  font-size: 14px;
  background: #fff;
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

.submit-btn {
  padding: 10px 20px;
  border-radius: 10px;
  border: none;
  background: linear-gradient(135deg, #2a6fd2, #4da2f0);
  color: #fff;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
}

@media (max-width: 1024px) {
  .table-header,
  .table-row {
    grid-template-columns: 80px 70px 1fr 100px 100px 100px;
  }
  .col-action {
    display: none;
  }
}

@media (max-width: 760px) {
  .exchanges-page {
    padding: 16px;
  }
  .filters-bar {
    flex-direction: column;
    align-items: stretch;
  }
}
</style>
