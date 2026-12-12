<template>
  <section class="price-protection-page">
    <header class="page-header">
      <div>
        <p class="eyebrow">Price Protection</p>
        <h1>Price Protection Applications</h1>
        <p class="subtitle">Process buyer price protection requests, refund price differences</p>
      </div>
      <button class="ghost-btn" type="button" @click="loadData">Refresh</button>
    </header>

    <section class="filter-bar">
      <div class="filter-tabs">
        <button
          v-for="tab in statusTabs"
          :key="tab.value"
          class="filter-tab"
          :class="{ active: activeFilter === tab.value }"
          @click="switchFilter(tab.value)"
        >
          {{ tab.label }}
        </button>
      </div>
    </section>

    <div v-if="loading" class="loading-box">Loading...</div>

    <div v-else-if="priceList.length === 0" class="empty-box">
      No price protection applications
    </div>

    <div v-else class="price-list">
      <article
        v-for="pp in priceList"
        :key="pp.priceProtectId"
        class="price-card"
        :class="{ 'urgent-card': pp.daysRemaining <= 3 && pp.status === 'PENDING_REVIEW' }"
      >
        <div class="price-info">
          <div class="price-buyer">
            <strong>{{ pp.buyerName }}</strong>
            <span class="status-badge" :class="`status-${pp.status}`">{{ pp.statusLabel }}</span>
          </div>
          <p class="price-item">{{ pp.itemName }}</p>
          <div class="price-meta">
            <span>SKU: {{ pp.sku }}</span>
            <span>Purchase: {{ pp.purchaseDate }}</span>
          </div>
        </div>
        <div class="price-amounts">
          <div class="amount-row">
            <span>Original</span>
            <strong class="original-price">¥{{ pp.originalPrice }}</strong>
          </div>
          <div class="amount-row">
            <span>Current</span>
            <strong class="current-price">¥{{ pp.currentPrice }}</strong>
          </div>
          <div class="amount-row highlight">
            <span>Refund</span>
            <strong class="diff-amount">¥{{ pp.diffAmount }}</strong>
          </div>
        </div>
        <div class="price-actions">
          <span v-if="pp.daysRemaining > 0" class="countdown" :class="{ urgent: pp.daysRemaining <= 3 }">
            &#9201; {{ pp.daysRemaining }} days left
          </span>
          <span v-else class="countdown expired">&#10060; Expired</span>

          <div v-if="pp.status === 'PENDING_REVIEW'" class="action-buttons">
            <button class="action-btn approve" @click="approvePP(pp.priceProtectId)">Approve</button>
            <button class="action-btn reject" @click="rejectPP(pp.priceProtectId)">Reject</button>
          </div>
          <div v-else-if="pp.status === 'APPROVED'" class="action-buttons">
            <button class="action-btn refund" @click="refundPP(pp.priceProtectId)">Confirm Refund</button>
          </div>
          <div v-else class="action-buttons">
            <span class="status-done">{{ pp.statusLabel }}</span>
          </div>
        </div>
      </article>
    </div>

    <!-- Reject Dialog -->
    <div v-if="showRejectDialog" class="reject-dialog-overlay" @click.self="showRejectDialog = false">
      <div class="reject-dialog">
        <h3>Reject Price Protection</h3>
        <p class="reject-hint">Please enter the rejection reason</p>
        <textarea v-model="rejectReason" class="reject-input" placeholder="Enter rejection reason..." />
        <div class="reject-actions">
          <button class="reject-cancel" @click="showRejectDialog = false">Cancel</button>
          <button class="reject-confirm" :disabled="!rejectReason.trim()" @click="confirmReject">Confirm Reject</button>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup>
  import { computed, onMounted, ref } from 'vue'
  import {
    fetchPriceProtectionList,
    processPriceProtectionRefund,
    reviewPriceProtection,
  } from '@/apps/returns-center/services/mockApi'
  import { useReturnsCenterStore } from '@/apps/returns-center/stores/returnsCenter'

  const store = useReturnsCenterStore()

  const loading = ref(false)
  const priceList = ref([])
  const activeFilter = ref('all')
  const showRejectDialog = ref(false)
  const rejectReason = ref('')
  const currentRejectId = ref('')

  const statusTabs = [
    { label: 'All', value: 'all' },
    { label: 'Pending', value: 'PENDING_REVIEW' },
    { label: 'Approved', value: 'APPROVED' },
    { label: 'Refunded', value: 'REFUNDED' },
    { label: 'Rejected', value: 'REJECTED' },
  ]

  async function loadData () {
    loading.value = true
    try {
      const data = await fetchPriceProtectionList({ statusFilter: activeFilter.value })
      priceList.value = data
    } finally {
      loading.value = false
    }
  }

  function switchFilter (filter) {
    activeFilter.value = filter
    loadData()
  }

  async function approvePP (id) {
    await reviewPriceProtection(id, 'approve')
    await loadData()
    store.activityFeed.unshift({
      id: `feed-${Date.now()}`,
      time: new Date().toLocaleString('zh-CN', { hour12: false }),
      tone: 'success',
      text: 'Price protection approved, awaiting refund confirmation.',
    })
  }

  async function refundPP (id) {
    await processPriceProtectionRefund(id)
    await loadData()
    store.activityFeed.unshift({
      id: `feed-${Date.now()}`,
      time: new Date().toLocaleString('zh-CN', { hour12: false }),
      tone: 'success',
      text: 'Price protection refund executed, process completed.',
    })
  }

  function rejectPP (id) {
    currentRejectId.value = id
    rejectReason.value = ''
    showRejectDialog.value = true
  }

  async function confirmReject () {
    if (!rejectReason.value.trim() || !currentRejectId.value) return
    await reviewPriceProtection(currentRejectId.value, 'reject', rejectReason.value)
    showRejectDialog.value = false
    rejectReason.value = ''
    currentRejectId.value = ''
    await loadData()
    store.activityFeed.unshift({
      id: `feed-${Date.now()}`,
      time: new Date().toLocaleString('zh-CN', { hour12: false }),
      tone: 'warning',
      text: 'Price protection application rejected.',
    })
  }

  onMounted(async () => {
    if (!store.sessionActive) {
      await store.startSession()
    }
    await loadData()
  })
</script>

<style scoped>
.price-protection-page {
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
  margin-bottom: 14px;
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

.filter-bar {
  margin-bottom: 14px;
  padding: 12px 16px;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.88);
  border: 1px solid rgba(23, 50, 75, 0.12);
}

.filter-tabs {
  display: flex;
  gap: 8px;
}

.filter-tab {
  padding: 8px 16px;
  border-radius: 10px;
  border: 1px solid rgba(23, 50, 75, 0.14);
  background: rgba(255, 255, 255, 0.8);
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  color: #5f7488;
}

.filter-tab.active {
  background: linear-gradient(135deg, #2a6fd2, #4da2f0);
  color: #fff;
  border-color: transparent;
}

.loading-box,
.empty-box {
  text-align: center;
  padding: 40px;
  color: #6b8092;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.85);
  border: 1px solid rgba(23, 50, 75, 0.12);
}

.price-list {
  display: grid;
  gap: 12px;
}

.price-card {
  display: grid;
  grid-template-columns: 1fr auto auto;
  gap: 16px;
  align-items: center;
  padding: 16px;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.92);
  border: 1px solid rgba(23, 50, 75, 0.12);
  box-shadow: 0 4px 16px rgba(23, 50, 75, 0.05);
}

.urgent-card {
  border-color: rgba(206, 74, 89, 0.3);
  background: rgba(206, 74, 89, 0.04);
}

.price-buyer {
  display: flex;
  align-items: center;
  gap: 8px;
}

.price-item {
  margin: 4px 0 0;
  color: #587086;
  font-size: 13px;
}

.price-meta {
  display: flex;
  gap: 12px;
  margin-top: 6px;
  font-size: 12px;
  color: #6b8092;
}

.price-amounts {
  display: flex;
  flex-direction: column;
  gap: 6px;
  align-items: flex-end;
}

.amount-row {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
}

.amount-row span {
  color: #6b8092;
}

.original-price {
  text-decoration: line-through;
  color: #999;
}

.current-price {
  color: #17324b;
}

.highlight {
  font-size: 15px;
}

.diff-amount {
  color: #2a6fd2;
  font-size: 16px;
}

.price-actions {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 8px;
}

.countdown {
  font-size: 12px;
  color: #6b8092;
}

.countdown.urgent {
  color: #ce4a59;
  font-weight: 700;
}

.countdown.expired {
  color: #999;
}

.action-buttons {
  display: flex;
  gap: 6px;
}

.action-btn {
  padding: 8px 14px;
  border-radius: 8px;
  border: none;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}

.action-btn.approve {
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

.status-done {
  font-size: 12px;
  color: #6b8092;
}

.status-badge {
  padding: 2px 8px;
  border-radius: 6px;
  font-size: 11px;
  font-weight: 600;
}

.status-PENDING_REVIEW {
  background: rgba(42, 111, 210, 0.12);
  color: #2a6fd2;
}

.status-APPROVED {
  background: rgba(76, 175, 80, 0.12);
  color: #388e3c;
}

.status-REFUNDED {
  background: rgba(76, 175, 80, 0.18);
  color: #2e7d32;
}

.status-REJECTED {
  background: rgba(206, 74, 89, 0.12);
  color: #ce4a59;
}

/* Reject Dialog */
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
}

.reject-dialog {
  background: #fff;
  border-radius: 20px;
  padding: 24px;
  width: 420px;
  max-width: 90vw;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.2);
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

.reject-input {
  width: 100%;
  min-height: 80px;
  padding: 12px;
  border-radius: 10px;
  border: 1px solid rgba(23, 50, 75, 0.16);
  font-size: 14px;
  margin-bottom: 16px;
  resize: vertical;
  font-family: inherit;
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
  font-size: 14px;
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

.ghost-btn {
  border-radius: 999px;
  border: 1px solid rgba(23, 50, 75, 0.16);
  padding: 9px 14px;
  font: inherit;
  cursor: pointer;
  background: rgba(255, 255, 255, 0.82);
  color: #17324b;
}

@media (max-width: 900px) {
  .price-card {
    grid-template-columns: 1fr;
  }
  .price-amounts,
  .price-actions {
    align-items: flex-start;
  }
}
</style>
