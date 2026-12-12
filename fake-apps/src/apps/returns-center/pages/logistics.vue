<template>
  <section class="logistics-page" data-testid="logistics-page-root">
    <header class="page-header">
      <div>
        <p class="eyebrow">Logistics Tracking</p>
        <h1>Return Logistics</h1>
        <p class="subtitle">Track all return logistics status, quickly identify abnormal and timeout items</p>
      </div>
    </header>

    <div v-if="summary" class="summary-strip">
      <article class="summary-card" data-testid="logistics-summary-total">
        <span class="summary-label">All</span>
        <strong>{{ summary.total }}</strong>
      </article>
      <article class="summary-card transit" data-testid="logistics-summary-transit">
        <span class="summary-label">In Transit</span>
        <strong>{{ summary.inTransit }}</strong>
      </article>
      <article class="summary-card signed" data-testid="logistics-summary-signed">
        <span class="summary-label">Signed</span>
        <strong>{{ summary.signed }}</strong>
      </article>
      <article class="summary-card abnormal" data-testid="logistics-summary-abnormal">
        <span class="summary-label">Abnormal</span>
        <strong>{{ summary.abnormal }}</strong>
      </article>
      <article class="summary-card timeout" data-testid="logistics-summary-timeout">
        <span class="summary-label">Timeout</span>
        <strong>{{ summary.timeout }}</strong>
      </article>
    </div>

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
        data-testid="logistics-search"
        placeholder="Search buyer name or tracking number..."
        type="text"
      >
    </div>

    <div v-if="loading" class="loading-box">Loading...</div>

    <div v-else-if="logisticsList.length === 0" class="empty-box">
      No logistics tracking data yet.
    </div>

    <div v-else class="logistics-list">
      <article
        v-for="record in logisticsList"
        :key="record.logisticsId"
        class="logistics-card"
        :class="{ 'card-abnormal': record.status === 'ABNORMAL' || record.status === 'TIMEOUT' }"
      >
        <div class="card-header">
          <div class="card-header-left">
            <span class="buyer-name">{{ record.buyerName }}</span>
            <span class="item-name">{{ record.itemNames }}</span>
          </div>
          <div class="card-header-right">
            <span class="refund-amount">&#165;{{ record.refundAmount }}</span>
            <span class="status-badge" :class="`status-${record.status}`">{{ record.statusLabel }}</span>
          </div>
        </div>

        <button class="expand-btn" @click="toggleExpand(record.logisticsId)">
          {{ expandedId === record.logisticsId ? '&#9650; Collapse' : '&#9660; Expand' }}
        </button>

        <LogisticsTimeline
          v-if="expandedId === record.logisticsId && record.events"
          :carrier="record.carrier"
          :events="record.events"
          :status="record.status"
          :status-label="record.statusLabel"
          :tracking-no="record.trackingNo"
        />
      </article>
    </div>
  </section>
</template>

<script setup>
  import { computed, onMounted, ref } from 'vue'
  import LogisticsTimeline from '@/apps/returns-center/components/LogisticsTimeline.vue'
  import {
    fetchReturnLogistics,
    getLogisticsStatusSummary,
  } from '@/apps/returns-center/services/mockApi'

  const logisticsList = ref([])
  const summary = ref(null)
  const loading = ref(false)
  const activeFilter = ref('all')
  const searchText = ref('')
  const expandedId = ref('')

  const statusFilters = [
    { label: 'All', value: 'all' },
    { label: 'In Transit', value: 'IN_TRANSIT' },
    { label: 'Signed', value: 'SIGNED' },
    { label: 'Abnormal', value: 'ABNORMAL' },
    { label: 'Timeout', value: 'TIMEOUT' },
  ]

  onMounted(async () => {
    await loadLogistics()
    await loadSummary()
  })

  async function loadLogistics () {
    loading.value = true
    try {
      logisticsList.value = await fetchReturnLogistics({ statusFilter: activeFilter.value })
    } catch (error) {
      console.error('Failed to load logistics:', error)
    } finally {
      loading.value = false
    }
  }

  async function loadSummary () {
    try {
      summary.value = await getLogisticsStatusSummary()
    } catch (error) {
      console.error('Failed to load summary:', error)
    }
  }

  function toggleExpand (id) {
    expandedId.value = expandedId.value === id ? '' : id
  }
</script>

<style scoped>
.logistics-page {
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

.summary-strip {
  margin-top: 16px;
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 12px;
}

.summary-card {
  padding: 14px 16px;
  border-radius: 20px;
  background: rgba(255, 255, 255, 0.92);
  border: 1px solid rgba(23, 50, 75, 0.12);
  box-shadow: 0 16px 36px rgba(23, 50, 75, 0.07);
  text-align: center;
}

.summary-label {
  display: block;
  font-size: 12px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: #6b8092;
}

.summary-card strong {
  display: block;
  margin-top: 8px;
  font-size: 26px;
  color: #17324b;
}

.summary-card.transit {
  background: linear-gradient(135deg, rgba(42, 111, 210, 0.08), rgba(255, 255, 255, 0.92));
}

.summary-card.transit strong {
  color: #2a6fd2;
}

.summary-card.signed {
  background: linear-gradient(135deg, rgba(76, 175, 80, 0.08), rgba(255, 255, 255, 0.92));
}

.summary-card.signed strong {
  color: #388e3c;
}

.summary-card.abnormal {
  background: linear-gradient(135deg, rgba(206, 74, 89, 0.12), rgba(255, 255, 255, 0.92));
  border-color: rgba(206, 74, 89, 0.2);
}

.summary-card.abnormal strong {
  color: #ce4a59;
}

.summary-card.timeout {
  background: linear-gradient(135deg, rgba(255, 152, 0, 0.12), rgba(255, 255, 255, 0.92));
  border-color: rgba(255, 152, 0, 0.2);
}

.summary-card.timeout strong {
  color: #f57c00;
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

.logistics-list {
  margin-top: 16px;
  display: grid;
  gap: 12px;
}

.logistics-card {
  padding: 16px 18px;
  border-radius: 20px;
  background: rgba(255, 255, 255, 0.92);
  border: 1px solid rgba(23, 50, 75, 0.12);
  box-shadow: 0 16px 36px rgba(23, 50, 75, 0.07);
  transition: all 0.2s;
}

.logistics-card:hover {
  box-shadow: 0 20px 44px rgba(23, 50, 75, 0.1);
}

.logistics-card.card-abnormal {
  border-color: rgba(206, 74, 89, 0.3);
  background: linear-gradient(135deg, rgba(206, 74, 89, 0.04), rgba(255, 255, 255, 0.92));
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}

.card-header-left {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
  min-width: 0;
}

.buyer-name {
  font-size: 15px;
  font-weight: 700;
  color: #17324b;
}

.item-name {
  font-size: 13px;
  color: #587086;
}

.card-header-right {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-shrink: 0;
}

.refund-amount {
  font-size: 16px;
  font-weight: 700;
  color: #17324b;
}

.status-badge {
  padding: 3px 10px;
  border-radius: 6px;
  font-size: 11px;
  font-weight: 600;
}

.status-IN_TRANSIT {
  background: rgba(42, 111, 210, 0.12);
  color: #2a6fd2;
}

.status-SIGNED {
  background: rgba(76, 175, 80, 0.12);
  color: #388e3c;
}

.status-ABNORMAL {
  background: rgba(206, 74, 89, 0.12);
  color: #ce4a59;
}

.status-TIMEOUT {
  background: rgba(255, 152, 0, 0.12);
  color: #f57c00;
}

.expand-btn {
  margin-top: 12px;
  padding: 6px 14px;
  border-radius: 8px;
  border: 1px solid rgba(23, 50, 75, 0.16);
  background: rgba(255, 255, 255, 0.8);
  font-size: 12px;
  font-weight: 600;
  color: #17324b;
  cursor: pointer;
  transition: all 0.15s;
}

.expand-btn:hover {
  background: rgba(42, 111, 210, 0.08);
  border-color: rgba(42, 111, 210, 0.3);
}

@media (max-width: 1024px) {
  .summary-strip {
    grid-template-columns: repeat(3, 1fr);
  }
}

@media (max-width: 760px) {
  .logistics-page {
    padding: 16px;
  }
  .summary-strip {
    grid-template-columns: repeat(2, 1fr);
  }
  .filters-bar {
    flex-direction: column;
    align-items: stretch;
  }
  .card-header {
    flex-direction: column;
    align-items: flex-start;
  }
  .card-header-right {
    width: 100%;
    justify-content: space-between;
  }
}
</style>
