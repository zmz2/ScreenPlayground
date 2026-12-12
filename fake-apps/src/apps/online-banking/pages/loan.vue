<template>
  <div class="loan-page">
    <div class="page-title">Consumer Loan</div>

    <template v-if="store.loan">
      <v-card class="loan-overview" variant="outlined">
        <v-card-text>
          <div class="loan-row"><span class="label">Loan Principal</span><span class="value">{{ formatMoney(store.loan.principal) }}</span></div>
          <div class="loan-row"><span class="label">Remaining Due</span><span class="value text-error">{{ formatMoney(store.loan.outstanding) }}</span></div>
          <div class="loan-row"><span class="label">Monthly Repay</span><span class="value">{{ formatMoney(store.loan.monthly) }}</span></div>
          <div class="loan-row"><span class="label">Due Date</span><span class="value">{{ store.loan.dueDate }}</span></div>
        </v-card-text>
      </v-card>

      <div class="section">
        <div class="section-title">Repay</div>
        <v-text-field
          v-model.number="repayAmount"
          density="comfortable"
          label="Repay Amount"
          prefix="￥"
          :rules="[v => v > 0 || 'Amount must be greater than 0']"
          type="number"
          variant="outlined"
        />
        <div class="quick-amounts">
          <v-btn size="small" variant="outlined" @click="repayAmount=store.loan.monthly">Monthly {{ formatMoney(store.loan.monthly) }}</v-btn>
          <v-btn color="success" size="small" variant="tonal" @click="repayAmount=store.loan.outstanding">Full Payoff</v-btn>
        </div>
        <v-btn
          block
          class="mt-2"
          color="primary"
          :disabled="!canRepay"
          size="large"
          @click="handleRepay"
        >Confirm Repay</v-btn>
      </div>
    </template>

    <template v-else>
      <v-card class="apply-card">
        <v-card-text class="text-center">
          <v-icon color="primary" icon="mdi-cash-plus" size="64" />
          <div class="mt-4 text-h6">Apply Consumer Loan</div>
          <div class="text-caption text-grey mt-2">Limit 5,000 ~ 80,000 CNYRandomly generated</div>
          <v-btn
            block
            class="mt-4"
            color="primary"
            size="large"
            @click="handleApply"
          >Apply Now</v-btn>
        </v-card-text>
      </v-card>
    </template>

    <div class="section mt-4">
      <div class="section-title">Loan Related Transactions</div>
      <div class="tx-list">
        <div v-for="tx in loanTransactions" :key="tx.id" class="tx-item">
          <div class="tx-icon" :class="tx.amount > 0 ? 'income' : 'expense'">
            <v-icon :icon="tx.amount > 0 ? 'mdi-arrow-down-bold' : 'mdi-arrow-up-bold'" size="small" />
          </div>
          <div class="tx-info">
            <div class="tx-type">{{ tx.type }}</div>
            <div class="tx-date">{{ tx.date }} · {{ tx.counterparty }}</div>
          </div>
          <div class="tx-amount" :class="tx.amount > 0 ? 'income' : 'expense'">
            {{ tx.amount>0?'+' : '-' }}{{ formatMoney(Math.abs(tx.amount)) }}
          </div>
        </div>
        <div v-if="loanTransactions.length===0" class="empty">No loan transaction records</div>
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
  const repayAmount = ref('')
  const loanTransactions = computed(() => store.transactions.filter(t => t.counterparty.includes('Loan') || t.category === 'Loan').slice(0, 10))
  const canRepay = computed(() => Number(repayAmount.value) > 0 && Number(repayAmount.value) <= store.deposit.balance)
  function formatMoney (n) {
    return Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  }
  function handleApply () {
    store.applyLoan()
  }
  function handleRepay () {
    if (!canRepay.value || !store.loan) return; store.repayLoan(Number(repayAmount.value)); repayAmount.value = ''
  }
</script>
<style scoped>
.loan-page { padding: 16px 16px 80px; max-width: 600px; margin: 0 auto; }
.page-title { font-size: 20px; font-weight: 700; margin-bottom: 16px; }
.loan-overview { border-radius: 12px; }
.loan-row { display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #f0f0f0; }
.loan-row:last-child { border-bottom: none; }
.loan-row .label { color: #666; }
.loan-row .value { font-weight: 600; }
.section { margin-bottom: 16px; }
.section-title { font-size: 14px; font-weight: 600; margin-bottom: 8px; color: #666; }
.quick-amounts { display: flex; gap: 8px; margin-top: 8px; }
.apply-card { border-radius: 12px; }
.tx-list { background: #fff; border-radius: 12px; overflow: hidden; }
.tx-item { display: flex; align-items: center; padding: 12px 16px; border-bottom: 1px solid #f0f0f0; }
.tx-item:last-child { border-bottom: none; }
.tx-icon { width: 36px; height: 36px; border-radius: 50%; display: flex; align-items: center; justify-content: center; margin-right: 12px; }
.tx-icon.income { background: #e8f5e9; color: #4caf50; }
.tx-icon.expense { background: #ffebee; color: #f44336; }
.tx-info { flex: 1; }
.tx-type { font-weight: 600; font-size: 14px; }
.tx-date { font-size: 12px; color: #999; margin-top: 2px; }
.tx-amount { font-weight: 700; font-size: 15px; }
.tx-amount.income { color: #4caf50; }
.tx-amount.expense { color: #f44336; }
.empty { text-align: center; padding: 20px; color: #999; }
</style>
