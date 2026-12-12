<template>
  <div id="transfer-page" class="transfer-page">
    <div id="transfer-title" class="page-title">Transfer / Remittance</div>

    <div id="recent-payees" class="section">
      <div class="section-title">Recent Payees</div>
      <div class="payee-list">
        <div v-for="p in store.recentPayees" :key="p.name" class="payee-item" @click="fillPayee(p)">
          <v-avatar class="mr-2" color="primary" size="36">
            <span class="text-white text-subtitle-2">{{ p.name[0] }}</span>
          </v-avatar>
          <div class="payee-info">
            <div class="payee-name">{{ p.name }}</div>
            <div class="payee-bank">{{ p.bank }} · {{ p.account }}</div>
          </div>
        </div>
      </div>
    </div>

    <div id="transfer-form" class="section">
      <v-card class="form-card">
        <v-card-text>
          <v-select
            id="payee-select"
            v-model="form.payee"
            density="comfortable"
            :items="store.recentPayees.map(p => p.name)"
            label="Payee"
            variant="outlined"
          />
          <v-text-field
            id="account-input"
            v-model="form.account"
            density="comfortable"
            label="Payee Account"
            placeholder="Enter payee account"
            variant="outlined"
          />
          <v-select
            id="bank-select"
            v-model="form.bank"
            density="comfortable"
            :items="banks"
            label="Payee Bank"
            variant="outlined"
          />
          <v-text-field
            id="amount-input"
            v-model.number="form.amount"
            density="comfortable"
            label="Transfer Amount"
            prefix="￥"
            :rules="[v => v > 0 || 'Amount must be greater than 0', v => v <= store.deposit.balance || 'Insufficient balance']"
            type="number"
            variant="outlined"
          />
          <div class="balance-hint">Available Balance: {{ formatMoney(store.deposit.balance) }}</div>
          <v-text-field
            id="note-input"
            v-model="form.note"
            density="comfortable"
            label="Note"
            placeholder="Optional"
            variant="outlined"
          />
        </v-card-text>
      </v-card>
    </div>

    <v-btn
      id="btn-confirm-transfer"
      block
      class="submit-btn"
      color="primary"
      :disabled="!canSubmit"
      size="large"
      @click="handleTransfer"
    >
      Confirm Transfer
    </v-btn>

    <v-dialog v-model="confirmDialog" max-width="400">
      <v-card>
        <v-card-title>Confirm Transfer Information</v-card-title>
        <v-card-text>
          <v-list density="compact">
            <v-list-item><v-list-item-title>Payee</v-list-item-title><v-list-item-subtitle>{{ form.payee }}</v-list-item-subtitle></v-list-item>
            <v-list-item><v-list-item-title>Account</v-list-item-title><v-list-item-subtitle>{{ form.account }}</v-list-item-subtitle></v-list-item>
            <v-list-item><v-list-item-title>Bank</v-list-item-title><v-list-item-subtitle>{{ form.bank }}</v-list-item-subtitle></v-list-item>
            <v-list-item><v-list-item-title>Amount</v-list-item-title><v-list-item-subtitle class="text-primary font-weight-bold">￥{{ formatMoney(form.amount) }}</v-list-item-subtitle></v-list-item>
          </v-list>
        </v-card-text>
        <v-card-actions>
          <v-btn id="btn-cancel-transfer" variant="text" @click="confirmDialog = false">Cancel</v-btn>
          <v-btn id="btn-final-confirm" color="primary" @click="confirmTransfer">Confirm</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <v-snackbar v-model="store.toast.show" :color="store.toast.type === 'error' ? 'error' : 'success'" timeout="2500" top>
      {{ store.toast.message }}
    </v-snackbar>

    <div id="transfer-bottom-nav"><BottomNav /></div>
  </div>
</template>

<script setup>
  import { computed, ref } from 'vue'
  import { useRouter } from 'vue-router'
  import BottomNav from '@/apps/online-banking/components/BottomNav.vue'
  import { BANKS } from '@/apps/online-banking/data/mockData'
  import { useBankingStore } from '@/apps/online-banking/stores/banking'

  const store = useBankingStore()
  const router = useRouter()
  const confirmDialog = ref(false)

  const form = ref({
    payee: '',
    account: '',
    bank: '',
    amount: '',
    note: '',
  })

  const banks = BANKS

  const canSubmit = computed(() => {
    return form.value.payee && form.value.account && form.value.bank && form.value.amount > 0 && form.value.amount <= store.deposit.balance
  })

  function formatMoney (n) {
    return Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  }

  function fillPayee (p) {
    form.value.payee = p.name
    form.value.account = p.account
    form.value.bank = p.bank
  }

  function handleTransfer () {
    if (!canSubmit.value) return
    confirmDialog.value = true
  }

  function confirmTransfer () {
    confirmDialog.value = false
    const ok = store.transfer({
      payee: form.value.payee,
      account: form.value.account,
      bank: form.value.bank,
      amount: Number(form.value.amount),
      note: form.value.note,
    })
    if (ok) {
      setTimeout(() => router.push('/apps/online-banking'), 1000)
    }
  }
</script>

<style scoped>
.transfer-page { padding: 16px 16px 80px; max-width: 600px; margin: 0 auto; }
.page-title { font-size: 20px; font-weight: 700; margin-bottom: 16px; }
.section { margin-bottom: 16px; }
.section-title { font-size: 14px; font-weight: 600; margin-bottom: 8px; color: #666; }
.payee-list { display: flex; gap: 12px; overflow-x: auto; padding-bottom: 8px; }
.payee-item { display: flex; align-items: center; min-width: 180px; background: #fff; border-radius: 12px; padding: 12px; cursor: pointer; border: 1px solid #eee; }
.payee-item:hover { border-color: #1976d2; }
.payee-info { flex: 1; }
.payee-name { font-weight: 600; font-size: 14px; }
.payee-bank { font-size: 12px; color: #999; margin-top: 2px; }
.form-card { border-radius: 12px; }
.balance-hint { font-size: 12px; color: #999; margin-bottom: 8px; }
.submit-btn { margin-top: 8px; border-radius: 8px; }
</style>
