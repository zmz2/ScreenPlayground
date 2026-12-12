<template>
  <section class="inspection-page">
    <header class="page-header">
      <div>
        <p class="eyebrow">Smart Inspection</p>
        <h1>Inspection Management</h1>
        <p class="subtitle">Handle returned product quality inspection, evaluate product condition and resale ability</p>
      </div>
      <div class="header-stats">
        <span class="stat-badge pending">{{ statistics.pendingCount }} Pending</span>
        <span class="stat-badge processing">{{ statistics.inProgressCount }} Inspecting</span>
        <span class="stat-badge complete">{{ statistics.completeCount }} Complete</span>
        <span class="stat-badge abnormal">{{ statistics.abnormalCount }} Abnormal</span>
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
        placeholder="Search buyer name or inspection ID..."
        type="text"
      >
    </div>

    <div v-if="loading" class="loading-box">Loading...</div>

    <div v-else-if="filteredInspections.length === 0" class="empty-box">
      No inspection records yet.
    </div>

    <div v-else class="inspection-table">
      <div class="table-header">
        <span class="col-id">ID</span>
        <span class="col-buyer">Buyer</span>
        <span class="col-item">Item</span>
        <span class="col-score">Score</span>
        <span class="col-status">Status</span>
        <span class="col-time">Created</span>
        <span class="col-action">Action</span>
      </div>

      <div
        v-for="item in filteredInspections"
        :key="item.inspectionId"
        class="table-row"
        :class="`status-${item.status}`"
      >
        <span class="col-id">{{ item.inspectionId }}</span>
        <span class="col-buyer">{{ item.buyerName }}</span>
        <span class="col-item">{{ item.itemName }} ({{ item.itemColor }}/{{ item.itemSize }})</span>
        <span class="col-score">
          <span v-if="item.appearanceScore > 0" class="score-stars">
            <span v-for="star in 5" :key="star" class="star" :class="{ filled: star <= item.appearanceScore }">&#9733;</span>
          </span>
          <span v-else class="score-empty">-</span>
        </span>
        <span class="col-status">
          <span class="status-badge" :class="`status-${item.status}`">{{ item.statusLabel }}</span>
        </span>
        <span class="col-time">{{ item.createdAt }}</span>
        <span class="col-action">
          <button class="action-btn primary" @click="viewDetail(item.inspectionId)">
            {{ item.status === 'INSPECTION_PENDING' ? 'Start Inspection' : 'View Detail' }}
          </button>
        </span>
      </div>
    </div>
  </section>
</template>

<script setup>
  import { computed, onMounted, ref } from 'vue'
  import { useRouter } from 'vue-router'
  import {
    fetchInspectionList,
    getInspectionStatistics,
    inspectionMeta,
  } from '@/apps/returns-center/services/mockApi'

  const router = useRouter()

  const inspections = ref([])
  const statistics = ref({
    pendingCount: 0,
    inProgressCount: 0,
    completeCount: 0,
    abnormalCount: 0,
  })
  const loading = ref(false)
  const activeFilter = ref('ALL')
  const searchText = ref('')

  const statusFilters = [
    { label: 'All', value: 'ALL' },
    { label: 'Pending', value: 'INSPECTION_PENDING' },
    { label: 'Inspecting', value: 'INSPECTION_IN_PROGRESS' },
    { label: 'Complete', value: 'INSPECTION_COMPLETE' },
    { label: 'Abnormal', value: 'INSPECTION_ABNORMAL' },
  ]

  const filteredInspections = computed(() => {
    let result = inspections.value

    if (activeFilter.value !== 'ALL') {
      result = result.filter(item => item.status === activeFilter.value)
    }

    if (searchText.value) {
      const text = searchText.value.toLowerCase()
      result = result.filter(item =>
        item.buyerName.toLowerCase().includes(text)
        || item.inspectionId.toLowerCase().includes(text)
        || item.itemName.toLowerCase().includes(text),
      )
    }

    return result
  })

  onMounted(async () => {
    await loadData()
  })

  async function loadData () {
    loading.value = true
    try {
      const [list, stats] = await Promise.all([
        fetchInspectionList(),
        getInspectionStatistics(),
      ])
      inspections.value = list
      statistics.value = stats
    } catch (error) {
      console.error('Failed to load inspections:', error)
    } finally {
      loading.value = false
    }
  }

  function viewDetail (inspectionId) {
    router.push(`/apps/returns-center/quality-inspection/${inspectionId}`)
  }
</script>

<style scoped>
.inspection-page {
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

.header-stats {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.stat-badge {
  padding: 6px 12px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 600;
}

.stat-badge.pending {
  background: rgba(255, 152, 0, 0.1);
  color: #f57c00;
}

.stat-badge.processing {
  background: rgba(42, 111, 210, 0.1);
  color: #2a6fd2;
}

.stat-badge.complete {
  background: rgba(76, 175, 80, 0.12);
  color: #388e3c;
}

.stat-badge.abnormal {
  background: rgba(206, 74, 89, 0.12);
  color: #ce4a59;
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

.inspection-table {
  margin-top: 16px;
  border-radius: 20px;
  background: rgba(255, 255, 255, 0.92);
  border: 1px solid rgba(23, 50, 75, 0.12);
  box-shadow: 0 16px 36px rgba(23, 50, 75, 0.07);
  overflow: hidden;
}

.table-header {
  display: grid;
  grid-template-columns: 100px 80px 1fr 80px 100px 140px 100px;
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
  grid-template-columns: 100px 80px 1fr 80px 100px 140px 100px;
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

.score-stars {
  display: inline-flex;
  gap: 2px;
}

.star {
  color: #d0d5dd;
  font-size: 14px;
}

.star.filled {
  color: #f59e0b;
}

.score-empty {
  color: #6b8092;
}

.status-badge {
  padding: 3px 8px;
  border-radius: 6px;
  font-size: 11px;
  font-weight: 600;
}

.status-INSPECTION_PENDING {
  background: rgba(255, 152, 0, 0.12);
  color: #f57c00;
}

.status-INSPECTION_IN_PROGRESS {
  background: rgba(42, 111, 210, 0.12);
  color: #2a6fd2;
}

.status-INSPECTION_COMPLETE {
  background: rgba(76, 175, 80, 0.12);
  color: #388e3c;
}

.status-INSPECTION_ABNORMAL {
  background: rgba(206, 74, 89, 0.12);
  color: #ce4a59;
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

@media (max-width: 1024px) {
  .table-header,
  .table-row {
    grid-template-columns: 90px 70px 1fr 70px 90px 120px 90px;
  }
}

@media (max-width: 760px) {
  .inspection-page {
    padding: 16px;
  }
  .page-header {
    flex-direction: column;
  }
  .filters-bar {
    flex-direction: column;
    align-items: stretch;
  }
}
</style>
