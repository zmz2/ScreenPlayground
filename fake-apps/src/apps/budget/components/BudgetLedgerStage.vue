<template>
  <article class="stage-card">
    <div class="card-head">
      <div>
        <p class="kicker">Transaction Review Page</p>
        <h2>Check each transaction with filters and pagination</h2>
        <p class="subline">Complete filtering, error correction and marking here.</p>
      </div>
      <span class="pill" data-testid="budget-entry-count">Total {{ desk.store.filteredEntries.length }} entries</span>
    </div>

    <div class="filters-row">
      <div class="filter-group">
        <button v-for="item in desk.typeOptions" :key="item.value" :data-testid="`budget-filter-${item.value}`" :class="['tag-btn', { active: desk.store.filter === item.value }]" @click="desk.store.setFilter(item.value)">
          {{ item.label }}
        </button>
        <button data-testid="budget-filter-all" :class="['tag-btn', { active: desk.store.filter === 'all' }]" @click="desk.store.setFilter('all')">All</button>
      </div>
      <select data-testid="budget-category-filter" v-model="desk.store.categoryFilter" @change="desk.store.setCategoryFilter(desk.store.categoryFilter)">
        <option value="all">All Categories</option>
        <option v-for="cat in desk.categoryOptions" :key="cat" :value="cat">{{ cat }}</option>
      </select>
      <select data-testid="budget-sort-select" v-model="desk.store.sortBy" @change="desk.store.setSort(desk.store.sortBy)">
        <option v-for="item in desk.sortOptions" :key="item.value" :value="item.value">{{ item.title }}</option>
      </select>
      <button class="mini-btn" data-testid="budget-export-csv" @click="desk.store.exportCsv()">Export CSV</button>
      <button class="mini-btn" data-testid="budget-filter-transactions" @click="desk.store.filterTransactions({ filter: desk.store.filter, category: desk.store.categoryFilter })">Apply Filter</button>
    </div>

    <div class="ledger-pagination">
      <div>
        <strong>{{ totalEntries }} records</strong>
        <small>Showing {{ pageRangeLabel }} of {{ totalPages }} pages</small>
      </div>
      <div class="pagination-controls">
        <button class="mini-btn" :disabled="!canPrev" @click="goPrevPage">Previous</button>
        <span>Page {{ currentPage }} of {{ totalPages }}</span>
        <button class="mini-btn" :disabled="!canNext" @click="goNextPage">Next</button>
      </div>
    </div>

    <div v-if="totalEntries === 0" class="empty-state">
      <div class="empty-illustration">
        <svg height="80" viewBox="0 0 120 80" width="120" xmlns="http://www.w3.org/2000/svg">
          <circle cx="60" cy="40" fill="rgba(13, 148, 136, 0.08)" r="36" />
          <circle cx="60" cy="40" fill="rgba(13, 148, 136, 0.12)" r="24" />
          <circle cx="60" cy="40" fill="rgba(13, 148, 136, 0.2)" r="12" />
          <path d="M52 40h16M60 32v16" stroke="#0d9488" stroke-linecap="round" stroke-width="3" />
        </svg>
      </div>
      <p class="empty-title">No results for current filter</p>
      <p class="empty-desc">Go back to home to record an entry, or adjust filter conditions</p>
      <button class="mini-btn" @click="desk.goTo('/apps/budget')">Back to Home</button>
    </div>

    <!-- Delete Confirmation Dialog -->
    <div v-if="confirmDeleteId" class="confirm-overlay" @click.self="cancelDelete">
      <div class="confirm-dialog">
        <h3>Confirm Delete</h3>
        <p>Cannot recover after deletion. Are you sure you want to delete this entry?</p>
        <div class="confirm-actions">
          <button class="mini-btn" @click="cancelDelete">Cancel</button>
          <button class="mini-btn danger" data-testid="budget-confirm-delete" @click="confirmDelete">Confirm Delete</button>
        </div>
      </div>
    </div>

    <!-- Toast Notification -->
    <transition v-if="toastText" name="toast-fade">
      <aside class="toast">
        <svg height="16" viewBox="0 0 24 24" width="16" xmlns="http://www.w3.org/2000/svg">
          <path d="M9 12l2 2 4-4m5 2a9 9 0 11-18 0 9 9 0 0118 0z" fill="none" stroke="currentColor" stroke-width="2" />
        </svg>
        {{ toastText }}
      </aside>
    </transition>

    <div v-if="!toastText" class="ledger-list">
      <article v-for="entry in paginatedEntries" :key="entry.id" class="ledger-item">
        <div class="ledger-main">
          <div>
            <strong>{{ entry.note || 'No note' }}</strong>
            <p>{{ entry.category }} · {{ desk.formatTime(entry.createdAt) }}</p>
          </div>
          <div class="ledger-amount" :class="entry.type === 'income' ? 'tone-good' : 'tone-bad'">
            {{ entry.type === 'income' ? '+' : '-' }}¥{{ Number(entry.amount || 0).toFixed(2) }}
          </div>
        </div>
        <div class="ledger-tags">
          <span :class="['tag-pill', entry.reviewed ? 'good' : 'muted']">{{ entry.reviewed ? 'Reviewed' : 'Pending Review' }}</span>
          <span :class="['tag-pill', entry.recurring ? 'warn' : 'muted']">{{ entry.recurring ? 'Recurring' : 'One-time' }}</span>
          <span :class="['tag-pill', entry.anomaly ? 'bad' : 'muted']">{{ entry.anomaly ? 'Anomaly' : 'Normal' }}</span>
        </div>
        <div class="ledger-actions">
          <button class="mini-btn" :data-testid="`budget-toggle-reviewed-${entry.id}`" @click="desk.store.toggleReviewed(entry.id)">{{ entry.reviewed ? 'Cancel Review' : 'Mark as Reviewed' }}</button>
          <button class="mini-btn" :data-testid="`budget-more-actions-${entry.id}`" @click="handleMoreActions(entry.id)">More</button>
          <button class="mini-btn danger" :data-testid="`budget-delete-entry-${entry.id}`" @click="handleDeleteClick(entry.id)">Delete</button>
        </div>
        <div v-if="expandedActionsId === entry.id" class="ledger-actions more-actions">
          <button class="mini-btn" :data-testid="`budget-toggle-recurring-${entry.id}`" @click="desk.store.toggleRecurring(entry.id)">{{ entry.recurring ? 'Cancel Recurring' : 'Make Recurring' }}</button>
          <button class="mini-btn" :data-testid="`budget-flag-anomaly-${entry.id}`" @click="desk.store.flagAnomaly(entry.id)">{{ entry.anomaly ? 'Cancel Anomaly' : 'Mark as Anomaly' }}</button>
          <button class="mini-btn" :data-testid="`budget-split-entry-${entry.id}`" @click="desk.store.splitEntry(entry.id)">Split</button>
          <button class="mini-btn" :data-testid="`budget-category-suggestion-${entry.id}`" @click="handleCategorySuggestion(entry.id)">Suggest Category</button>
        </div>
        <small v-if="entry.splitChildren?.length" class="split-hint">Split result: {{ entry.splitChildren.map(item => item.amount).join(' / ') }}</small>
      </article>
    </div>
  </article>
</template>

<script setup>
  import { computed, ref, watch } from 'vue'

  const props = defineProps({
    desk: {
      type: Object,
      required: true,
    },
  })

  const desk = props.desk
  const entriesPerPage = 8
  const currentPage = ref(1)
  const confirmDeleteId = ref(null)
  const expandedActionsId = ref(null)
  const toastText = ref('')
  let toastTimer = null

  function showToast (message, duration = 2500) {
    if (toastTimer) clearTimeout(toastTimer)
    toastText.value = message
    toastTimer = setTimeout(() => {
      toastText.value = ''
    }, duration)
  }

  function handleDeleteClick (id) {
    confirmDeleteId.value = id
  }

  function confirmDelete () {
    if (confirmDeleteId.value) {
      desk.store.removeEntry(confirmDeleteId.value)
      showToast('Entry deleted')
      confirmDeleteId.value = null
    }
  }

  function cancelDelete () {
    confirmDeleteId.value = null
  }

  function handleMoreActions (entryId) {
    expandedActionsId.value = expandedActionsId.value === entryId ? null : entryId
  }

  function handleCategorySuggestion (entryId) {
    const suggestion = desk.store.showCategorySuggestion(entryId)
    if (suggestion) {
      desk.store.confirmCategorySuggestion(suggestion.entryId, suggestion.suggestedCategory)
      showToast(`Category suggested: ${suggestion.suggestedCategory}`)
    }
  }

  const totalEntries = computed(() => desk.store.filteredEntries.length)
  const totalPages = computed(() => Math.max(1, Math.ceil(totalEntries.value / entriesPerPage)))
  const paginatedEntries = computed(() => {
    const start = (currentPage.value - 1) * entriesPerPage
    return desk.store.filteredEntries.slice(start, start + entriesPerPage)
  })
  const pageRangeLabel = computed(() => {
    if (totalEntries.value === 0) return '0'
    const start = (currentPage.value - 1) * entriesPerPage + 1
    const end = Math.min(totalEntries.value, currentPage.value * entriesPerPage)
    return `${start}-${end}`
  })
  const canPrev = computed(() => currentPage.value > 1)
  const canNext = computed(() => currentPage.value < totalPages.value)

  watch(
    () => [desk.store.filter, desk.store.categoryFilter, desk.store.sortBy],
    () => {
      currentPage.value = 1
    },
  )

  watch(
    () => totalPages.value,
    newPages => {
      if (currentPage.value > newPages) {
        currentPage.value = newPages
      }
    },
  )

  function goPrevPage () {
    if (canPrev.value) {
      currentPage.value -= 1
    }
  }

  function goNextPage () {
    if (canNext.value) {
      currentPage.value += 1
    }
  }
</script>

<style scoped>
.stage-card {
  border-radius: 20px;
  border: 1px solid rgba(13, 148, 136, 0.1);
  background: rgba(255, 255, 255, 0.95);
  box-shadow: 0 12px 32px rgba(13, 148, 136, 0.06);
  padding: 18px;
}

.card-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 12px;
}

.kicker {
  margin: 0 0 6px;
  color: #0d9488;
  text-transform: uppercase;
  letter-spacing: 0.12em;
  font-size: 0.72rem;
  font-weight: 600;
}

.card-head h2 {
  margin: 0;
  font-family: Georgia, 'Times New Roman', serif;
  font-size: 1.25rem;
  color: #142a3d;
}

.subline {
  margin: 8px 0 0;
  color: #5f7385;
  font-size: 0.88rem;
}

.pill {
  border-radius: 999px;
  padding: 6px 12px;
  background: linear-gradient(135deg, rgba(13, 148, 136, 0.1), rgba(13, 148, 136, 0.15));
  color: #0d9488;
  font-size: 0.78rem;
  font-weight: 600;
}

.filters-row {
  margin-top: 14px;
  display: grid;
  grid-template-columns: 1.3fr repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.filter-group {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

select {
  width: 100%;
  border-radius: 12px;
  border: 1px solid rgba(20, 42, 61, 0.12);
  padding: 11px 14px;
  font: inherit;
  font-size: 0.9rem;
  color: inherit;
  background: rgba(255, 255, 255, 0.98);
  transition: all 0.2s ease;
}

select:focus {
  outline: none;
  border-color: rgba(13, 148, 136, 0.4);
  box-shadow: 0 0 0 3px rgba(13, 148, 136, 0.1);
}

.tag-btn,
.mini-btn {
  border: none;
  border-radius: 12px;
  font: inherit;
  cursor: pointer;
  transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
}

.tag-btn {
  padding: 10px 14px;
  min-height: 44px;
  border: 1px solid rgba(20, 42, 61, 0.12);
  background: rgba(255, 255, 255, 0.95);
  color: #173126;
  font-weight: 500;
  font-size: 0.88rem;
}

.tag-btn.active {
  background: linear-gradient(135deg, #0d9488, #0f766e);
  border-color: transparent;
  color: #fff;
  font-weight: 600;
}

.mini-btn {
  padding: 10px 14px;
  min-height: 44px;
  border: 1px solid rgba(20, 42, 61, 0.12);
  background: rgba(255, 255, 255, 0.95);
  color: #173126;
  font-weight: 600;
  font-size: 0.88rem;
}

.mini-btn:hover,
.tag-btn:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(13, 148, 136, 0.1);
}

.tag-btn:not(.active):hover {
  border-color: rgba(13, 148, 136, 0.25);
  color: #0d9488;
}

.mini-btn:active,
.tag-btn:active {
  transform: scale(0.96) translateY(0);
}

.mini-btn:focus-visible,
.tag-btn:focus-visible {
  outline: 2px solid #0d9488;
  outline-offset: 2px;
  box-shadow: 0 0 0 4px rgba(13, 148, 136, 0.15);
}

.mini-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
  transform: none;
  box-shadow: none;
}

.ledger-pagination {
  margin-top: 14px;
  padding-top: 12px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-top: 1px dashed rgba(13, 148, 136, 0.15);
  gap: 12px;
}

.ledger-pagination small {
  display: block;
  color: #5a7168;
  font-size: 0.8rem;
}

.pagination-controls {
  display: flex;
  align-items: center;
  gap: 10px;
}

.pagination-controls span {
  font-size: 0.88rem;
  color: #173126;
  font-weight: 500;
}

.ledger-list {
  margin-top: 14px;
  display: grid;
  gap: 12px;
}

.ledger-item {
  border-radius: 16px;
  border: 1px solid rgba(13, 148, 136, 0.08);
  background: rgba(255, 255, 255, 0.92);
  padding: 14px;
  transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
}

.ledger-item:hover {
  box-shadow: 0 8px 24px rgba(13, 148, 136, 0.08);
  transform: translateY(-2px);
  border-color: rgba(13, 148, 136, 0.12);
}

.ledger-main {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 12px;
}

.ledger-main strong {
  font-size: 1rem;
  color: #142a3d;
}

.ledger-main p,
.split-hint {
  margin: 5px 0 0;
  color: #5b6f65;
  font-size: 0.82rem;
}

.ledger-amount {
  font-family: 'SFMono-Regular', Menlo, monospace;
  font-size: 1.1rem;
  font-weight: 600;
}

.ledger-tags,
.ledger-actions {
  margin-top: 12px;
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.ledger-actions.more-actions {
  margin-top: 6px;
  padding-top: 8px;
  border-top: 1px dashed rgba(13, 148, 136, 0.12);
}

.tag-pill {
  border-radius: 999px;
  padding: 5px 10px;
  font-size: 0.75rem;
  font-weight: 500;
}

.tag-pill.good {
  background: rgba(13, 148, 136, 0.12);
  color: #0d9488;
}

.tag-pill.warn {
  background: rgba(206, 138, 65, 0.18);
  color: #8a5822;
}

.tag-pill.bad {
  background: rgba(220, 107, 74, 0.14);
  color: #c4563a;
}

.tag-pill.muted {
  background: rgba(20, 42, 61, 0.06);
  color: #5f7385;
}

.mini-btn.danger {
  border-color: rgba(220, 107, 74, 0.35);
  color: #c4563a;
}

.mini-btn.danger:hover {
  background: rgba(220, 107, 74, 0.06);
  border-color: rgba(220, 107, 74, 0.5);
  color: #a33d28;
}

.empty-state {
  margin-top: 18px;
  padding: 24px;
  border-radius: 20px;
  border: 1px solid rgba(13, 148, 136, 0.1);
  background: linear-gradient(135deg, rgba(255, 255, 255, 0.95), rgba(240, 253, 251, 0.9));
  text-align: center;
  display: flex;
  flex-direction: column;
  gap: 10px;
  color: #2f4f43;
}

.empty-state p {
  margin: 0;
  font-size: 0.95rem;
  color: #4f657a;
}

.empty-state button {
  align-self: center;
  min-height: 44px;
  padding: 10px 20px;
  border-radius: 12px;
  border: 1px solid rgba(20, 42, 61, 0.12);
  background: rgba(255, 255, 255, 0.95);
  color: #173126;
  cursor: pointer;
  transition: all 0.2s ease;
  font-weight: 600;
  font-size: 0.9rem;
}

.empty-state button:hover {
  background: rgba(13, 148, 136, 0.06);
  border-color: rgba(13, 148, 136, 0.3);
  color: #0d9488;
  transform: translateY(-2px);
}

.empty-state button:focus-visible {
  outline: 2px solid #0d9488;
  outline-offset: 2px;
  box-shadow: 0 0 0 4px rgba(13, 148, 136, 0.15);
}

.tone-good {
  color: #0d9488;
}

.tone-bad {
  color: #dc6b4a;
}

/* Delete Confirmation Dialog */
.confirm-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(20, 42, 61, 0.4);
  backdrop-filter: blur(4px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 9999;
}

.confirm-dialog {
  background: white;
  border-radius: 20px;
  padding: 24px;
  max-width: 360px;
  width: 90%;
  box-shadow: 0 16px 48px rgba(20, 42, 61, 0.2);
}

.confirm-dialog h3 {
  margin: 0 0 12px;
  font-size: 1.1rem;
  color: #142a3d;
}

.confirm-dialog p {
  margin: 0 0 20px;
  color: #5f7385;
  font-size: 0.95rem;
}

.confirm-actions {
  display: flex;
  gap: 10px;
  justify-content: flex-end;
}

/* Toast Notification */
.toast {
  position: fixed;
  bottom: 24px;
  left: 50%;
  transform: translateX(-50%);
  background: linear-gradient(135deg, #0d9488, #0f766e);
  color: white;
  padding: 12px 20px;
  border-radius: 10px;
  font-size: 14px;
  font-weight: 500;
  display: flex;
  align-items: center;
  gap: 8px;
  box-shadow: 0 4px 16px rgba(13, 148, 136, 0.35);
  z-index: 9999;
}

.toast-fade-enter-active,
.toast-fade-leave-active {
  transition: opacity 0.25s ease, transform 0.25s ease;
}

.toast-fade-enter-from,
.toast-fade-leave-to {
  opacity: 0;
  transform: translateX(-50%) translateY(10px);
}

/* Empty State Enhancements */
.empty-state .empty-illustration {
  margin-bottom: 12px;
}

.empty-state .empty-title {
  font-size: 1rem;
  font-weight: 600;
  color: #142a3d;
  margin: 0 0 6px;
}

.empty-state .empty-desc {
  font-size: 0.9rem;
  color: #5f7385;
  margin: 0;
}

@media (max-width: 1120px) {
  .filters-row {
    grid-template-columns: minmax(0, 1fr);
  }

  .ledger-pagination {
    flex-direction: column;
    align-items: flex-start;
  }

  .pagination-controls {
    width: 100%;
    justify-content: space-between;
  }
}
</style>
