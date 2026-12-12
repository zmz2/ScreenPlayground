<template>
  <div class="credit-page">
    <div class="page-title">Credit Card Management</div>
    <div class="credit-overview">
      <div class="card-visual">
        <div class="card-header"><span class="bank-name">Online Banking</span><span class="card-type">CREDIT</span></div>
        <div class="card-number">**** **** **** {{ store.credit.tail }}</div>
        <div class="card-footer">
          <div><div class="label">Limit</div><div class="value">{{ formatMoney(store.credit.limit) }}</div></div>
          <div><div class="label">Available</div><div class="value">{{ formatMoney(store.creditAvailable) }}</div></div>
          <div><div class="label">Used</div><div class="value warn">{{ formatMoney(store.credit.owed) }}</div></div>
        </div>
        <div class="usage-bar">
          <v-progress-linear color="warning" height="6" :model-value="Number(utilization)" rounded />
          <span class="usage-text">Used {{ utilization }}%</span>
        </div>
      </div>
    </div>
    <div class="section">
      <div class="section-title">Quick Repay</div>
      <v-card class="repay-card">
        <v-card-text>
          <div class="repay-info"><span>Due Amount:</span><span class="amount">{{ formatMoney(store.credit.owed) }}</span></div>
          <div class="repay-info"><span>Due Date:</span><span>{{ store.credit.dueDate }}</span></div>
          <div class="repay-info"><span>Auto Repay:</span><v-chip :color="store.credit.autoRepay ? 'success' : 'grey'" size="small">{{ store.credit.autoRepay ? 'Enabled' : 'Disabled' }}</v-chip></div>
          <v-text-field
            v-model="repayAmount"
            density="comfortable"
            label="Repay Amount"
            :prefix="'￥'"
            :rules="[v => !v || v <= store.deposit.balance || 'Insufficient balance']"
            type="number"
            variant="outlined"
          />
          <div class="balance-hint">Available Balance: {{ formatMoney(store.deposit.balance) }}</div>
          <div class="quick-amounts">
            <v-btn :disabled="100>store.credit.owed" size="small" variant="outlined" @click="repayAmount=100">100</v-btn>
            <v-btn :disabled="500>store.credit.owed" size="small" variant="outlined" @click="repayAmount=500">500</v-btn>
            <v-btn :disabled="store.credit.owed<2" size="small" variant="outlined" @click="repayAmount=Math.floor(store.credit.owed/2)">Half</v-btn>
            <v-btn color="success" size="small" variant="tonal" @click="repayAmount=store.credit.owed">Full Amount Repay</v-btn>
          </div>
        </v-card-text>
      </v-card>
      <v-btn
        block
        class="repay-btn"
        color="success"
        :disabled="!canRepay"
        size="large"
        @click="handleRepay"
      >Confirm Repay</v-btn>
    </div>
    <div class="section">
      <div class="section-header"><span>Installment Plan</span></div>
      <v-card class="mb-2" variant="outlined">
        <v-card-text>
          <v-text-field
            v-model.number="installAmount"
            density="compact"
            label="Installment Amount"
            :rules="[v => !v || v >= 100 || 'No less than 100 CNY']"
            type="number"
            variant="outlined"
          />
          <div class="period-btns">
            <v-btn
              v-for="p in [3,6,12]"
              :key="p"
              :color="installPeriod === p ? 'primary' : undefined"
              size="small"
              variant="outlined"
              @click="installPeriod=p"
            >{{ p }} periods (fee rate {{ [2,4,6][[3,6,12].indexOf(p)] }}%)</v-btn>
          </div>
          <v-btn
            block
            class="mt-2"
            color="warning"
            :disabled="!canInstall"
            variant="tonal"
            @click="handleInstallment"
          >Apply Installment</v-btn>
        </v-card-text>
      </v-card>
    </div>
    <div class="section">
      <div class="section-title">Recent Bills</div>
      <div class="bill-list">
        <div v-for="tx in creditTransactions" :key="tx.id" class="bill-item">
          <div><div class="bill-type">{{ tx.type }}</div><div class="bill-date">{{ tx.date }}</div></div>
          <div class="bill-amount" :class="tx.amount > 0 ? 'income' : 'expense'">{{ tx.amount > 0 ? '+' : '-' }}{{ formatMoney(Math.abs(tx.amount)) }}</div>
        </div>
      </div>
    </div>
    <v-snackbar v-model="store.toast.show" :color="store.toast.type === 'error' ? 'error' : 'success'" timeout="2500" top>{{ store.toast.message }}</v-snackbar>
    <BottomNav />
  </div>
</template>
<script setup>
  import { computed, onMounted, ref } from 'vue'
  import BottomNav from '@/apps/online-banking/components/BottomNav.vue'
  import { useBankingStore } from '@/apps/online-banking/stores/banking'
  const store = useBankingStore()
  const repayAmount = ref(''), installAmount = ref(''), installPeriod = ref(3)
  const utilization = computed(() => store.credit.limit ? ((store.credit.owed / store.credit.limit) * 100).toFixed(1) : '0.0')
  const creditTransactions = computed(() => store.transactions.filter(t => t.counterparty === 'Credit CardRepay' || t.counterparty?.includes('Installment Plan')).slice(0, 10))
  const canRepay = computed(() => Number(repayAmount.value) > 0 && Number(repayAmount.value) <= store.credit.owed && Number(repayAmount.value) <= store.deposit.balance)
  const canInstall = computed(() => installAmount.value >= 100 && installAmount.value <= store.credit.owed)
  function formatMoney (n) {
    return Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  }
  function handleRepay () {
    if (!canRepay.value) return; store.repayCreditCard(Number(repayAmount.value)); repayAmount.value = ''
  }
  function handleInstallment () {
    if (!canInstall.value) return; store.installmentBill(Number(installAmount.value), installPeriod.value)
  }
  onMounted(() => {
    store.navigateToCreditCards()
    store.viewStatement()
  })
</script>
<style scoped>
.credit-page { padding: 16px 16px 80px; max-width: 600px; margin: 0 auto; }
.page-title { font-size: 20px; font-weight: 700; margin-bottom: 16px; }
.credit-overview { margin-bottom: 16px; }
.card-visual { background: linear-gradient(135deg, #1a237e, #283593); color: #fff; border-radius: 16px; padding: 24px; }
.card-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 30px; }
.bank-name { font-size: 16px; font-weight: 600; }
.card-type { font-size: 12px; opacity: 0.7; letter-spacing: 2px; }
.card-number { font-size: 22px; letter-spacing: 4px; margin-bottom: 20px; }
.card-footer { display: flex; justify-content: space-between; }
.card-footer .label { font-size: 10px; opacity: 0.6; }
.card-footer .value { font-size: 14px; font-weight: 600; margin-top: 2px; }
.card-footer .value.warn { color: #ffca28; }
.usage-bar { margin-top: 16px; }
.usage-text { font-size: 11px; opacity: 0.7; margin-top: 4px; }
.section { margin-bottom: 16px; }
.section-title { font-size: 14px; font-weight: 600; margin-bottom: 8px; color: #666; }
.section-header { font-weight: 600; margin-bottom: 8px; }
.repay-card { border-radius: 12px; }
.repay-info { font-size: 14px; margin-bottom: 8px; display: flex; align-items: center; gap: 8px; }
.repay-info .amount { font-size: 20px; font-weight: 700; color: #ff7043; }
.balance-hint { font-size: 12px; color: #999; margin-bottom: 8px; }
.quick-amounts { display: flex; gap: 8px; margin-top: 8px; flex-wrap: wrap; }
.repay-btn { margin-top: 8px; border-radius: 8px; }
.period-btns { display: flex; gap: 8px; margin-top: 8px; }
.bill-list { background: #fff; border-radius: 12px; overflow: hidden; }
.bill-item { display: flex; justify-content: space-between; padding: 12px 16px; border-bottom: 1px solid #f0f0f0; }
.bill-type { font-weight: 600; font-size: 14px; }
.bill-date { font-size: 12px; color: #999; }
.bill-amount { font-weight: 700; }
.bill-amount.income { color: #4caf50; }
.bill-amount.expense { color: #f44336; }
</style>
