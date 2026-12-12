<template>
  <div class="transactions-page">
    <div class="page-title">Transaction Details</div>

    <div class="filter-bar">
      <v-btn-toggle
        v-model="filterType"
        data-testid="bank-transaction-type-filter"
        density="compact"
        divided
        mandatory
        rounded="lg"
        variant="outlined"
        @update:model-value="applyTypeFilter"
      >
        <v-btn size="small" value="all">All</v-btn>
        <v-btn size="small" value="income">Income</v-btn>
        <v-btn size="small" value="expense">Expense</v-btn>
      </v-btn-toggle>
      <v-text-field
        v-model="searchKeyword"
        class="search-field"
        density="compact"
        hide-details
        placeholder="Search counterparty or type"
        prepend-inner-icon="mdi-magnify"
        variant="outlined"
      />
    </div>

    <div class="analysis-filter">
      <v-select
        v-model="categoryFilter"
        data-testid="bank-transaction-category-filter"
        density="compact"
        hide-details
        :items="categoryOptions"
        label="Category"
        variant="outlined"
        @update:model-value="applyCategoryFilter"
      />
      <v-select
        v-model="sortMode"
        data-testid="bank-transaction-sort"
        density="compact"
        hide-details
        item-title="title"
        item-value="value"
        :items="sortOptions"
        label="Order"
        variant="outlined"
        @update:model-value="applySortMode"
      />
    </div>

    <div class="date-filter">
      <v-text-field
        v-model="dateFrom"
        class="date-input"
        density="compact"
        hide-details
        label="Start Date"
        type="date"
        variant="outlined"
      />
      <v-text-field
        v-model="dateTo"
        class="date-input"
        density="compact"
        hide-details
        label="End Date"
        type="date"
        variant="outlined"
      />
    </div>

    <div class="tx-list">
      <div v-for="tx in filteredTransactions" :key="tx.id" class="tx-item" @click="showDetail(tx)">
        <div class="tx-icon" :class="tx.amount > 0 ? 'income' : 'expense'">
          <v-icon :icon="tx.amount > 0 ? 'mdi-arrow-down-bold' : 'mdi-arrow-up-bold'" size="small" />
        </div>
        <div class="tx-info">
          <div class="tx-type">{{ tx.type }}</div>
          <div class="tx-date">{{ tx.date }} · {{ tx.counterparty }}</div>
        </div>
        <div class="tx-amount" :class="tx.amount > 0 ? 'income' : 'expense'">
          {{ tx.amount > 0 ? '+ ' : '-' }}{{ formatMoney(Math.abs(tx.amount)) }}
        </div>
      </div>
      <div v-if="filteredTransactions.length === 0" class="empty-state">No matching transaction records</div>
    </div>

    <v-dialog v-model="detailDialog" max-width="500">
      <v-card v-if="selectedTx">
        <v-card-title>Transaction Details</v-card-title>
        <v-card-text>
          <v-list density="compact">
            <v-list-item><v-list-item-title>Date</v-list-item-title><v-list-item-subtitle>{{ selectedTx.date }}</v-list-item-subtitle></v-list-item>
            <v-list-item><v-list-item-title>Type</v-list-item-title><v-list-item-subtitle>{{ selectedTx.type }}</v-list-item-subtitle></v-list-item>
            <v-list-item><v-list-item-title>Counterparty</v-list-item-title><v-list-item-subtitle>{{ selectedTx.counterparty }}</v-list-item-subtitle></v-list-item>
            <v-list-item><v-list-item-title>Category</v-list-item-title><v-list-item-subtitle>{{ selectedTx.category || selectedTx.type }}</v-list-item-subtitle></v-list-item>
            <v-list-item><v-list-item-title>Amount</v-list-item-title><v-list-item-subtitle :class="selectedTx.amount > 0 ? 'text-success' : 'text-error'">{{ selectedTx.amount > 0 ? '+ ' : '-' }}{{ formatMoney(Math.abs(selectedTx.amount)) }}</v-list-item-subtitle></v-list-item>
            <v-list-item><v-list-item-title>Balance After Transaction</v-list-item-title><v-list-item-subtitle>{{ formatMoney(selectedTx.balanceAfter) }}</v-list-item-subtitle></v-list-item>
            <v-list-item v-if="selectedTx.note"><v-list-item-title>Note</v-list-item-title><v-list-item-subtitle>{{ selectedTx.note }}</v-list-item-subtitle></v-list-item>
            <v-list-item v-if="selectedTx.bank"><v-list-item-title>Bank</v-list-item-title><v-list-item-subtitle>{{ selectedTx.bank }}</v-list-item-subtitle></v-list-item>
          </v-list>
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn variant="text" @click="detailDialog = false">Close</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <BottomNav />
  </div>
</template>

<script setup>
  import { computed, onMounted, ref } from 'vue'
  import BottomNav from '@/apps/online-banking/components/BottomNav.vue'
  import { useBankingStore } from '@/apps/online-banking/stores/banking'

  const store = useBankingStore()
  const filterType = ref(store.transactionTypeFilter || 'all')
  const categoryFilter = ref(store.transactionCategoryFilter || 'all')
  const sortMode = ref(store.transactionSortMode || 'default')
  const searchKeyword = ref('')
  const dateFrom = ref('')
  const dateTo = ref('')
  const detailDialog = ref(false)
  const selectedTx = ref(null)
  const sortOptions = [
    { title: 'Default Order', value: 'default' },
    { title: 'Newest First', value: 'date-desc' },
  ]

  const categoryOptions = computed(() => [
    'all',
    ...new Set(store.transactions.filter(item => item.amount < 0).map(item => item.category || item.type)),
  ])

  const filteredTransactions = computed(() => {
    let list = [...store.transactions]
    if (filterType.value === 'income') list = list.filter(t => t.amount > 0)
    if (filterType.value === 'expense') list = list.filter(t => t.amount < 0)
    if (categoryFilter.value !== 'all') list = list.filter(t => (t.category || t.type) === categoryFilter.value)
    if (dateFrom.value) list = list.filter(t => t.date >= dateFrom.value)
    if (dateTo.value) list = list.filter(t => t.date <= dateTo.value)
    if (searchKeyword.value) {
      const kw = searchKeyword.value.toLowerCase()
      list = list.filter(t => t.counterparty.toLowerCase().includes(kw) || t.type.toLowerCase().includes(kw))
    }
    if (sortMode.value === 'date-desc') {
      list.sort((left, right) => String(right.date || '').localeCompare(String(left.date || '')))
    }
    return list
  })

  function formatMoney (n) {
    return Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  }

  function showDetail (tx) {
    store.openTransactionDetail(tx.id)
    selectedTx.value = tx
    detailDialog.value = true
  }

  function applyTypeFilter (value) {
    store.setTransactionTypeFilter(value)
  }

  function applyCategoryFilter (value) {
    store.setTransactionCategoryFilter(value)
  }

  function applySortMode (value) {
    store.setTransactionSortMode(value)
  }

  onMounted(() => {
    store.navigateToTransactions()
  })
</script>

<style scoped>
.transactions-page { padding: 16px 16px 80px; max-width: 600px; margin: 0 auto; }
.page-title { font-size: 20px; font-weight: 700; margin-bottom: 16px; }
.filter-bar { display: flex; gap: 8px; margin-bottom: 12px; align-items: center; }
.search-field { max-width: 200px; }
.date-filter { display: flex; gap: 12px; margin-bottom: 16px; }
.analysis-filter { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 16px; }
.date-input { flex: 1; }
.tx-list { background: #fff; border-radius: 12px; overflow: hidden; }
.tx-item { display: flex; align-items: center; padding: 12px 16px; border-bottom: 1px solid #f0f0f0; cursor: pointer; }
.tx-item:last-child { border-bottom: none; }
.tx-item:hover { background: #f5f5f5; }
.tx-icon { width: 36px; height: 36px; border-radius: 50%; display: flex; align-items: center; justify-content: center; margin-right: 12px; }
.tx-icon.income { background: #e8f5e9; color: #4caf50; }
.tx-icon.expense { background: #ffebee; color: #f44336; }
.tx-info { flex: 1; }
.tx-type { font-weight: 600; font-size: 14px; }
.tx-date { font-size: 12px; color: #999; margin-top: 2px; }
.tx-amount { font-weight: 700; font-size: 15px; }
.tx-amount.income { color: #4caf50; }
.tx-amount.expense { color: #f44336; }
.empty-state { text-align: center; padding: 32px; color: #999; }
</style>
