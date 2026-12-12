<template>
  <div class="budget-page">
    <div class="page-title">Budget Management</div>

    <div class="budget-overview">
      <div class="overview-card">
        <div class="overview-header">
          <span class="overview-title">Monthly Budget</span>
          <v-chip :color="getBudgetStatusColor" size="small">{{ getBudgetStatus }}</v-chip>
        </div>
        <div class="overview-amount">
          <span class="currency">¥</span>
          <span class="amount">{{ formatMoney(store.budget.limit) }}</span>
        </div>
        <div class="progress-section">
          <v-progress-linear
            :color="getProgressColor"
            height="10"
            :model-value="Number(store.budgetUtilization)"
            rounded
          />
          <div class="progress-label">
            <span>{{ store.budgetUtilization }}% used</span>
            <span>{{ formatMoney(store.budgetSpent) }} / {{ formatMoney(store.budget.limit) }}</span>
          </div>
        </div>
        <div class="overview-stats">
          <div class="stat-item">
            <div class="stat-label">Spent</div>
            <div class="stat-value expense">{{ formatMoney(store.budgetSpent) }}</div>
          </div>
          <div class="stat-item">
            <div class="stat-label">Remaining</div>
            <div class="stat-value success">{{ formatMoney(store.budgetRemaining) }}</div>
          </div>
        </div>
      </div>
    </div>

    <div class="section">
      <div class="section-header">
        <span>Set Budget Limit</span>
      </div>
      <v-card class="set-budget-card">
        <v-card-text>
          <v-text-field
            v-model.number="newBudgetLimit"
            density="comfortable"
            label="Monthly Budget Limit"
            prefix="¥"
            type="number"
            variant="outlined"
          />
          <div class="quick-amounts">
            <v-btn
              v-for="a in [3000, 5000, 8000, 10000, 15000]"
              :key="a"
              :color="newBudgetLimit === a ? 'primary' : undefined"
              size="small"
              variant="outlined"
              @click="newBudgetLimit = a"
            >{{ formatMoney(a) }}</v-btn>
          </div>
          <v-btn
            block
            class="mt-3"
            color="primary"
            :disabled="!newBudgetLimit || newBudgetLimit <= 0"
            variant="tonal"
            @click="handleSetBudget"
          >
            <v-icon start>mdi-check</v-icon>Set Budget
          </v-btn>
        </v-card-text>
      </v-card>
    </div>

    <div class="section">
      <div class="section-header">
        <span>Spending by Category</span>
      </div>
      <v-card class="category-card">
        <v-card-text>
          <div v-if="store.budgetByCategory.length === 0" class="empty-category">
            <v-icon color="grey" icon="mdi-chart-pie" size="32" />
            <div class="empty-text">No spending this month</div>
          </div>
          <div v-else class="category-list">
            <div v-for="cat in store.budgetByCategory" :key="cat.name" class="category-item">
              <div class="cat-header">
                <span class="cat-name">{{ cat.name }}</span>
                <span class="cat-amount">{{ formatMoney(cat.value) }}</span>
              </div>
              <v-progress-linear
                :color="getCategoryColor(cat.value)"
                height="6"
                :model-value="getCategoryPercent(cat.value)"
                rounded
              />
            </div>
          </div>
        </v-card-text>
      </v-card>
    </div>

    <div class="section">
      <div class="section-header">
        <span>Recent Transactions This Month</span>
      </div>
      <div class="tx-list">
        <div v-for="tx in monthlyTransactions.slice(0, 10)" :key="tx.id" class="tx-item">
          <div class="tx-icon expense">
            <v-icon icon="mdi-arrow-up-bold" size="small" />
          </div>
          <div class="tx-info">
            <div class="tx-type">{{ tx.counterparty }}</div>
            <div class="tx-date">{{ tx.date }} · {{ tx.category || tx.type }}</div>
          </div>
          <div class="tx-amount expense">-{{ formatMoney(Math.abs(tx.amount)) }}</div>
        </div>
        <div v-if="monthlyTransactions.length === 0" class="empty-tx">
          <v-icon color="grey" icon="mdi-receipt-text-outline" size="32" />
          <div class="empty-text">No transactions this month</div>
        </div>
      </div>
    </div>

    <v-snackbar v-model="store.toast.show" :color="store.toast.type === 'error' ? 'error' : 'success'" timeout="2500" top>{{ store.toast.message }}</v-snackbar>
    <BottomNav />
  </div>
</template>

<script setup>
  import { computed, ref } from 'vue'
  import BottomNav from '@/apps/online-banking/components/BottomNav.vue'
  import { useBankingStore } from '@/apps/online-banking/stores/banking'

  const store = useBankingStore()
  const newBudgetLimit = ref(store.budget.limit)

  const monthlyTransactions = computed(() => {
    const now = new Date()
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0]
    return store.transactions
      .filter(t => t.date >= monthStart && t.amount < 0)
      .sort((a, b) => new Date(b.date) - new Date(a.date))
  })

  const getBudgetStatusColor = computed(() => {
    const util = Number(store.budgetUtilization)
    if (util >= 100) return 'error'
    if (util >= 80) return 'warning'
    return 'success'
  })

  const getBudgetStatus = computed(() => {
    const util = Number(store.budgetUtilization)
    if (util >= 100) return 'Over Budget'
    if (util >= 80) return 'Warning'
    return 'On Track'
  })

  const getProgressColor = computed(() => {
    const util = Number(store.budgetUtilization)
    if (util >= 100) return 'error'
    if (util >= 80) return 'warning'
    return 'success'
  })

  function formatMoney (n) {
    return Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  }

  function getCategoryPercent (value) {
    if (!store.budget.limit) return 0
    return Math.min((value / store.budget.limit) * 100, 100)
  }

  function getCategoryColor (value) {
    const percent = getCategoryPercent(value)
    if (percent >= 80) return 'error'
    if (percent >= 50) return 'warning'
    return 'info'
  }

  function handleSetBudget () {
    if (!newBudgetLimit.value || newBudgetLimit.value <= 0) return
    store.setBudget(newBudgetLimit.value)
  }
</script>

<style scoped>
.budget-page { padding: 16px 16px 80px; max-width: 600px; margin: 0 auto; }
.page-title { font-size: 20px; font-weight: 700; margin-bottom: 16px; }
.budget-overview { margin-bottom: 20px; }
.overview-card { background: linear-gradient(135deg, #1976d2, #1565c0); color: #fff; border-radius: 16px; padding: 20px; }
.overview-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; }
.overview-title { font-size: 14px; opacity: 0.9; }
.overview-amount { display: flex; align-items: baseline; gap: 4px; margin-bottom: 16px; }
.overview-amount .currency { font-size: 20px; opacity: 0.8; }
.overview-amount .amount { font-size: 32px; font-weight: 700; }
.progress-section { margin-bottom: 16px; }
.progress-label { display: flex; justify-content: space-between; font-size: 12px; opacity: 0.8; margin-top: 6px; }
.overview-stats { display: flex; gap: 20px; }
.stat-item { flex: 1; }
.stat-label { font-size: 12px; opacity: 0.7; }
.stat-value { font-size: 18px; font-weight: 700; margin-top: 4px; }
.stat-value.expense { color: #ff8a80; }
.stat-value.success { color: #b9f6ca; }
.section { margin-bottom: 20px; }
.section-header { font-size: 14px; font-weight: 600; margin-bottom: 8px; color: #666; }
.set-budget-card { border-radius: 12px; }
.quick-amounts { display: flex; gap: 8px; margin-top: 8px; flex-wrap: wrap; }
.category-card { border-radius: 12px; }
.category-list { display: flex; flex-direction: column; gap: 12px; }
.category-item { }
.cat-header { display: flex; justify-content: space-between; margin-bottom: 6px; }
.cat-name { font-weight: 600; font-size: 14px; }
.cat-amount { font-weight: 700; font-size: 14px; color: #f44336; }
.empty-category { text-align: center; padding: 20px; }
.empty-text { margin-top: 8px; color: #999; font-size: 14px; }
.tx-list { background: #fff; border-radius: 12px; overflow: hidden; }
.tx-item { display: flex; align-items: center; padding: 12px 16px; border-bottom: 1px solid #f0f0f0; }
.tx-item:last-child { border-bottom: none; }
.tx-icon { width: 36px; height: 36px; border-radius: 50%; display: flex; align-items: center; justify-content: center; margin-right: 12px; }
.tx-icon.expense { background: #ffebee; color: #f44336; }
.tx-info { flex: 1; }
.tx-type { font-weight: 600; font-size: 14px; }
.tx-date { font-size: 12px; color: #999; margin-top: 2px; }
.tx-amount { font-weight: 700; font-size: 15px; color: #f44336; }
.empty-tx { text-align: center; padding: 32px; }
</style>
