<template>
  <div id="online-banking-home" class="home-page">
    <div id="banking-header" class="header">
      <div class="user-greeting">
        <span id="user-name">Hi, {{ store.user.name }}</span>
        <v-chip class="ml-2" :color="store.levelColor" size="x-small">{{ store.membershipLabel }}</v-chip>
      </div>
      <div id="total-assets" class="total-assets">
        <div class="label">Net Assets (CNY)</div>
        <div id="net-assets-amount" class="amount">{{ formatMoney(store.netAssets) }}</div>
        <div class="sub-label">Total Assets {{ formatMoney(store.totalAssets) }} · Loans {{ store.loan ? formatMoney(store.loan.outstanding) : 'None' }}</div>
      </div>
    </div>

    <div id="account-cards" class="accounts-grid">
      <div id="deposit-card" class="account-card deposit-card" @click="showDepositDetail">
        <div class="card-title">Checking Deposits</div>
        <div id="deposit-amount" class="card-amount">{{ formatMoney(store.deposit.balance) }}</div>
      </div>
      <div id="credit-card" class="account-card credit-card" @click="$router.push('/apps/online-banking/credit')">
        <div class="card-title">Credit Card (Last digits {{ store.credit.tail }})</div>
        <div class="card-row">
          <div><div class="card-label">Limit</div><div class="card-value">{{ formatMoney(store.credit.limit) }}</div></div>
          <div><div class="card-label">Due</div><div class="card-value warn">{{ formatMoney(store.credit.owed) }}</div></div>
        </div>
        <div class="card-row">
          <div><div class="card-label">Available</div><div class="card-value">{{ formatMoney(store.creditAvailable) }}</div></div>
          <div><div class="card-label">Points</div><div class="card-value">{{ store.credit.points }}</div></div>
        </div>
      </div>
    </div>

    <div id="quick-actions" class="quick-actions">
      <v-btn
        id="btn-transfer"
        color="primary"
        prepend-icon="mdi-send"
        variant="tonal"
        @click="$router.push('/apps/online-banking/transfer')"
      >Transfer</v-btn>
      <v-btn
        id="btn-credit"
        color="success"
        prepend-icon="mdi-credit-card"
        variant="tonal"
        @click="$router.push('/apps/online-banking/credit')"
      >Credit Card</v-btn>
      <v-btn
        id="btn-funds-wealth"
        color="info"
        prepend-icon="mdi-chart-line"
        variant="tonal"
        @click="$router.push('/apps/online-banking/wealth')"
      >Funds Wealth</v-btn>
    </div>

    <div v-if="store.fixed" id="fixed-deposit-section" class="section">
      <v-card class="fixed-card" variant="outlined">
        <v-card-text class="d-flex align-center justify-space-between">
          <div>
            <div class="fw-600">Fixed Deposit</div>
            <div class="text-caption text-grey">Matures {{ store.fixed.maturityDate }}</div>
          </div>
          <div class="text-right">
            <div class="fw-600 text-h6">{{ formatMoney(store.fixed.amount) }}</div>
            <v-btn color="primary" size="small" variant="text" @click="store.fixedToDeposit()">Withdraw</v-btn>
          </div>
        </v-card-text>
      </v-card>
    </div>

    <div v-if="store.loan" id="loan-section" class="section">
      <v-card class="loan-card" variant="outlined">
        <v-card-text class="d-flex align-center justify-space-between">
          <div>
            <div class="fw-600">Consumer Loan</div>
            <div class="text-caption text-grey">Monthly {{ formatMoney(store.loan.monthly) }} · Matures {{ store.loan.dueDate }}</div>
          </div>
          <div class="text-right">
            <div class="fw-600 text-h6 text-error">{{ formatMoney(store.loan.outstanding) }}</div>
            <v-btn color="primary" size="small" variant="text" @click="$router.push('/apps/online-banking/loan')">Repay</v-btn>
          </div>
        </v-card-text>
      </v-card>
    </div>

    <div id="transaction-section" class="section">
      <div class="section-header">
        <span>Transaction History</span>
        <v-btn id="btn-view-all-tx" size="small" variant="text" @click="$router.push('/apps/online-banking/transactions')">View All</v-btn>
      </div>
      <div class="filter-bar">
        <v-btn-toggle
          v-model="filterType"
          density="compact"
          divided
          mandatory
          rounded="lg"
          variant="outlined"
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
      <div id="tx-list" class="tx-list">
        <div v-for="tx in filteredTransactions.slice(0, 5)" :key="tx.id" class="tx-item" @click="showDetail(tx)">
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
        <div v-if="filteredTransactions.length === 0" class="empty-tx">No transactions found</div>
      </div>
    </div>

    <div id="bar-chart-section" class="section">
      <div class="section-header"><span>7-Day Income & Expense Trend</span></div>
      <div id="bar-chart" ref="barChartRef" class="chart-container" style="height:200px;" />
    </div>

    <div id="pie-chart-section" class="section">
      <div class="section-header"><span>Expense Category</span></div>
      <div id="pie-chart" ref="pieChartRef" class="chart-container" style="height:250px;" />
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
          </v-list>
        </v-card-text>
        <v-card-actions><v-spacer /><v-btn variant="text" @click="detailDialog=false">Close</v-btn></v-card-actions>
      </v-card>
    </v-dialog>

    <v-dialog v-model="depositDialog" max-width="500">
      <v-card>
        <v-card-title>Checking Deposits Detail</v-card-title>
        <v-card-text>
          <v-list density="compact">
            <v-list-item><v-list-item-title>Account Type</v-list-item-title><v-list-item-subtitle>Checking Deposits</v-list-item-subtitle></v-list-item>
            <v-list-item><v-list-item-title>Current Balance</v-list-item-title><v-list-item-subtitle class="text-h6 text-success">{{ formatMoney(store.deposit.balance) }} CNY</v-list-item-subtitle></v-list-item>
            <v-list-item><v-list-item-title>Account Number</v-list-item-title><v-list-item-subtitle>{{ store.deposit.accountNumber || '****' + store.deposit.cardNumber?.slice(-4) }}</v-list-item-subtitle></v-list-item>
            <v-list-item><v-list-item-title>Bank</v-list-item-title><v-list-item-subtitle>{{ store.deposit.bankName || 'Demo Bank' }}</v-list-item-subtitle></v-list-item>
          </v-list>
        </v-card-text>
        <v-card-actions><v-spacer /><v-btn variant="text" @click="depositDialog=false">Close</v-btn></v-card-actions>
      </v-card>
    </v-dialog>

    <v-snackbar v-model="store.toast.show" :color="store.toast.type === 'error' ? 'error' : 'success'" timeout="2500" top>{{ store.toast.message }}</v-snackbar>
    <div id="bottom-nav-container"><BottomNav /></div>
  </div>
</template>

<script setup>
  import { computed, nextTick, onMounted, ref, watch } from 'vue'
  import BottomNav from '@/apps/online-banking/components/BottomNav.vue'
  import { useBankingStore } from '@/apps/online-banking/stores/banking'

  const store = useBankingStore()
  const filterType = ref('all'), searchKeyword = ref(''), detailDialog = ref(false), selectedTx = ref(null)
  const depositDialog = ref(false)
  const barChartRef = ref(null), pieChartRef = ref(null)

  const filteredTransactions = computed(() => {
    let list = store.transactions
    if (filterType.value === 'income') list = list.filter(t => t.amount > 0)
    if (filterType.value === 'expense') list = list.filter(t => t.amount < 0)
    if (searchKeyword.value) {
      const kw = searchKeyword.value.toLowerCase(); list = list.filter(t => t.counterparty.toLowerCase().includes(kw) || t.type.toLowerCase().includes(kw))
    }
    return list
  })

  function formatMoney (n) {
    return Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  }
  function showDetail (tx) {
    store.openTransactionDetail(tx.id)
    selectedTx.value = tx; detailDialog.value = true
  }
  function showDepositDetail () {
    store.navigateToAssetOverview()
    store.openHighestBalanceAccount('deposit')
    depositDialog.value = true
  }

  async function renderBarChart () {
    await nextTick(); if (!barChartRef.value) return
    try {
      const echarts = await import('echarts'); const stats = store.last7DaysStats
      const chart = echarts.init(barChartRef.value)
      chart.setOption({
        tooltip: { trigger: 'axis' }, legend: { data: ['Income', 'Expense'], bottom: 0 },
        grid: { top: 10, right: 10, bottom: 30, left: 45 },
        xAxis: { type: 'category', data: stats.map(s => s.date), axisLabel: { fontSize: 10 } },
        yAxis: { type: 'value', axisLabel: { fontSize: 10 } },
        series: [
          { name: 'Income', type: 'bar', data: stats.map(s => s.income), itemStyle: { color: '#4caf50' } },
          { name: 'Expense', type: 'bar', data: stats.map(s => s.expense), itemStyle: { color: '#f44336' } },
        ],
      })
    } catch {
      barChartRef.value.innerHTML = '<div style="display:flex;align-items:center;justify-content:center;height:100%;color:#999;">Chart failed to load</div>'
    }
  }

  async function renderPieChart () {
    await nextTick(); if (!pieChartRef.value) return
    try {
      const echarts = await import('echarts'); const data = store.expenseByCategory
      const chart = echarts.init(pieChartRef.value)
      chart.setOption({
        tooltip: { trigger: 'item', formatter: '{b}: ¥{c} ({d}%)' },
        legend: { orient: 'vertical', left: 10, top: 'center', textStyle: { fontSize: 11 } },
        series: [{ type: 'pie', radius: ['30%', '70%'], center: ['65%', '50%'], avoidLabelOverlap: false, itemStyle: { borderRadius: 6, borderColor: '#fff', borderWidth: 2 }, data }],
      })
    } catch {
      pieChartRef.value.innerHTML = '<div style="display:flex;align-items:center;justify-content:center;height:100%;color:#999;">Chart failed to load</div>'
    }
  }

  onMounted(() => {
    store.compareAccountBalances()
    renderBarChart(); renderPieChart()
  })
  watch(() => store.transactions, () => {
    renderBarChart(); renderPieChart()
  }, { deep: true })
</script>

<style scoped>
.home-page { padding: 16px 16px 80px; max-width: 600px; margin: 0 auto; }
.header { background: linear-gradient(135deg, #1976d2, #1565c0); color: #fff; border-radius: 12px; padding: 20px; margin-bottom: 16px; }
.user-greeting { font-size: 14px; opacity: 0.9; margin-bottom: 8px; display: flex; align-items: center; }
.total-assets .label { font-size: 12px; opacity: 0.8; }
.total-assets .amount { font-size: 28px; font-weight: 700; margin-top: 4px; }
.total-assets .sub-label { font-size: 11px; opacity: 0.7; margin-top: 4px; }
.accounts-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 16px; }
.account-card { border-radius: 12px; padding: 16px; color: #fff; }
.deposit-card { background: linear-gradient(135deg, #00bcd4, #0097a7); }
.credit-card { background: linear-gradient(135deg, #ff7043, #f4511e); }
.card-title { font-size: 12px; opacity: 0.85; margin-bottom: 6px; }
.card-amount { font-size: 18px; font-weight: 700; }
.card-row { display: flex; justify-content: space-between; margin-top: 8px; }
.card-label { font-size: 10px; opacity: 0.7; }
.card-value { font-size: 13px; font-weight: 600; }
.card-value.warn { color: #ffeb3b; }
.quick-actions { display: flex; gap: 8px; margin-bottom: 16px; }
.quick-actions .v-btn { flex: 1; }
.section { margin-bottom: 20px; }
.section-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; font-weight: 600; }
.filter-bar { display: flex; gap: 8px; margin-bottom: 12px; align-items: center; }
.search-field { max-width: 140px; }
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
.chart-container { background: #fff; border-radius: 12px; padding: 12px; }
.fixed-card, .loan-card { border-radius: 12px; }
.fw-600 { font-weight: 600; }
.empty-tx { text-align: center; padding: 20px; color: #999; }
</style>
