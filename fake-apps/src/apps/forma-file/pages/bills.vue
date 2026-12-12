<template>
  <FormaFileAppFrame active-tab="bills">
    <section class="bills-page" data-testid="alley-tab-bills">
      <article class="card">
        <header class="row">
          <h2>Rent Collection</h2>
          <span>This Month's Collection Rate {{ store.monthFinance.rate.toFixed(1) }}%</span>
        </header>

        <div class="focus" data-testid="alley-bill-focus">
          <div>
            <p class="focus-kicker">Pending and Overdue Overview</p>
            <h3>{{ pendingBillCount }} Pending, {{ overdueBillCount }} Overdue</h3>
            <p>Next period bill will be auto-generated after payment.</p>
          </div>
          <div class="focus-actions">
            <button class="primary" type="button" @click="setPendingFilter">Pending Only</button>
            <button class="ghost" type="button" @click="openBillEditor">Add Bill</button>
          </div>
        </div>

        <div class="metrics-row">
          <div>
            <span>Receivable</span>
            <strong data-testid="alley-bill-receivable">{{ formatMoney(store.monthFinance.receivable) }}</strong>
          </div>
          <div>
            <span>Received</span>
            <strong data-testid="alley-bill-received">{{ formatMoney(store.monthFinance.received) }}</strong>
          </div>
          <div>
            <span>Overdue Amount</span>
            <strong data-testid="alley-bill-overdue">{{ formatMoney(store.monthFinance.overdue) }}</strong>
          </div>
          <div>
            <span>Collection Rate</span>
            <strong data-testid="alley-bill-rate">{{ store.monthFinance.rate.toFixed(1) }}%</strong>
          </div>
        </div>

        <div class="filter-row" data-testid="alley-bill-filter-row">
          <button
            v-for="item in billFilterOptions"
            :key="item.value"
            :class="{ active: store.billFilter === item.label }"
            :data-testid="`alley-bill-filter-${item.value}`"
            type="button"
            @click="store.setBillFilter(item.label)"
          >
            {{ item.label }}
          </button>
        </div>

        <form v-if="billEditor.visible" class="inline-form" data-testid="alley-bill-form" @submit.prevent="submitBillEditor">
          <div class="form-grid">
            <label>
              Property
              <select v-model="billEditor.propertyId" data-testid="alley-bill-property-select" @change="onBillPropertyChange">
                <option value="">Select</option>
                <option v-for="item in store.properties" :key="item.id" :value="item.id">{{ item.name }}</option>
              </select>
            </label>
            <label>
              Tenant
              <select v-model="billEditor.tenantId" data-testid="alley-bill-tenant-select">
                <option value="">Select</option>
                <option v-for="item in activeTenants" :key="item.id" :value="item.id">{{ item.name }}</option>
              </select>
            </label>
            <label>
              Contract
              <select v-model="billEditor.contractId">
                <option value="">Select</option>
                <option v-for="item in availableContractsForBill" :key="item.id" :value="item.id">{{ item.id }}</option>
              </select>
            </label>
            <label>
              Amount Due
              <input
                v-model.number="billEditor.receivableAmount"
                data-testid="alley-bill-amount-input"
                min="0"
                required
                step="0.01"
                type="number"
              >
            </label>
            <label>
              Due Date
              <input v-model="billEditor.dueDate" data-testid="alley-bill-due-input" required type="date">
            </label>
            <label class="span-full">
              Notes
              <input v-model="billEditor.notes" placeholder="e.g. utilities separate or discount notes" type="text">
            </label>
          </div>
          <div class="form-actions">
            <button :disabled="loadingState.saveBill" type="submit">
              {{ loadingState.saveBill ? 'Saving...' : 'Save Bill' }}
            </button>
            <button class="ghost" type="button" @click="billEditor.visible = false">Cancel</button>
          </div>
        </form>

        <div class="toolbar end">
          <button data-testid="alley-add-bill-btn" type="button" @click="openBillEditor">+ Add Bill</button>
        </div>

        <div class="bill-list" data-testid="alley-bill-list">
          <article
            v-for="bill in store.filteredBills"
            :key="bill.id"
            class="bill-card"
            :class="{
              active: bill.id === store.selectedBillId,
            }"
            :data-testid="`alley-bill-${bill.id}`"
            @click="selectBill(bill.id)"
          >
            <div class="bill-info">
              <div class="bill-header">
                <h3>{{ bill.propertyName }}</h3>
                <span class="status-badge" :class="bill.status === 'Overdue' ? 'overdue' : bill.status === 'Received' ? 'paid' : 'pending'">{{ bill.status }}</span>
              </div>
              <p>{{ bill.tenantName }}</p>
              <p>Due {{ formatMoney(bill.receivableAmount) }} · Due Date {{ bill.dueDate || '--' }}</p>
            </div>
            <div class="bill-actions" @click.stop>
              <button
                v-if="bill.status !== 'Received'"
                :data-testid="`alley-bill-collect-${bill.id}`"
                :disabled="loadingState.collectRent"
                type="button"
                @click="collectRentQuick(bill)"
              >
                {{ loadingState.collectRent ? 'Processing...' : 'Quick Collect' }}
              </button>
              <button class="ghost" type="button" @click="selectBill(bill.id)">Details</button>
              <button class="ghost danger" :disabled="loadingState.deleteBill" type="button" @click="askDeleteBill(bill)">
                {{ loadingState.deleteBill ? 'Deleting...' : 'Delete' }}
              </button>
            </div>
          </article>
          <div v-if="store.filteredBills.length === 0" class="empty">
            <div class="empty-illustration">
              <svg fill="none" viewBox="0 0 80 80" xmlns="http://www.w3.org/2000/svg">
                <rect
                  height="40"
                  rx="6"
                  stroke="currentColor"
                  stroke-width="2.5"
                  width="50"
                  x="10"
                  y="18"
                />
                <path d="M20 30h40M20 40h30M20 50h20" stroke="currentColor" stroke-linecap="round" stroke-width="2" />
                <circle
                  cx="65"
                  cy="18"
                  fill="currentColor"
                  opacity="0.15"
                  r="12"
                />
                <path d="M61 18h8M65 14v8" stroke="currentColor" stroke-linecap="round" stroke-width="2" />
                <path
                  d="M25 8l6 6M35 3l-4 11"
                  opacity="0.4"
                  stroke="currentColor"
                  stroke-linecap="round"
                  stroke-width="2"
                />
              </svg>
            </div>
            <span class="empty-title">No bills in current filter</span>
            <span class="empty-hint">Change filter or add a new bill to start managing rent collection</span>
            <div class="empty-actions">
              <button class="ghost-sm" type="button" @click="store.setBillFilter('All')">View All</button>
              <button class="primary-sm" type="button" @click="openBillEditor">Add Bill</button>
            </div>
          </div>
        </div>
      </article>

      <article v-if="selectedBill" class="card detail">
        <header class="row">
          <h2>Bill Details</h2>
          <span>{{ selectedBill.id }}</span>
        </header>
        <div class="detail-grid">
          <div>
            <p><strong>Property: </strong>{{ selectedBill.propertyName }}</p>
            <p><strong>Tenant: </strong>{{ selectedBill.tenantName }}</p>
            <p><strong>Due Date: </strong>{{ selectedBill.dueDate || '--' }}</p>
            <p><strong>Amount Due: </strong>{{ formatMoney(selectedBill.receivableAmount) }}</p>
          </div>
          <div>
            <p><strong>Received: </strong>{{ formatMoney(selectedBill.receivedAmount) }}</p>
            <p><strong>Payment Date: </strong>{{ selectedBill.receivedDate || '--' }}</p>
            <p><strong>Payment Method: </strong>{{ selectedBill.paymentMethod || '--' }}</p>
            <p><strong>Notes: </strong>{{ selectedBill.notes || '--' }}</p>
          </div>
        </div>
      </article>
    </section>

    <!-- Toast Notification -->
    <div v-if="toastText" class="forma-toast" :class="`toast-${toastType}`">
      <span>{{ toastText }}</span>
    </div>

    <FormaFileConfirmModal
      :message="confirm.message"
      :title="confirm.title"
      :visible="confirm.visible"
      @cancel="closeConfirm"
      @confirm="runConfirm"
    />
  </FormaFileAppFrame>
</template>

<script setup>
  import { computed, reactive, ref, watch } from 'vue'
  import { useRoute } from 'vue-router'
  import FormaFileAppFrame from '@/apps/forma-file/components/FormaFileAppFrame.vue'
  import FormaFileConfirmModal from '@/apps/forma-file/components/FormaFileConfirmModal.vue'
  import { useFormaFileStore } from '@/apps/forma-file/stores/formaFile'
  import { formatMoney, todayText } from '@/apps/forma-file/utils/ui'

  const route = useRoute()
  const store = useFormaFileStore()

  const toastText = ref('')
  const toastType = ref('success')
  let toastTimer = null
  function clearToastTimer () {
    if (toastTimer) clearTimeout(toastTimer)
  }

  // Loading states for async operations
  const loadingState = reactive({
    collectRent: false,
    saveBill: false,
    deleteBill: false,
  })

  const billFilterOptions = [
    { value: 'all', label: 'All' },
    { value: 'pending', label: 'Pending' },
    { value: 'paid', label: 'Paid' },
    { value: 'overdue', label: 'Overdue' },
  ]

  const billEditor = reactive({
    visible: false,
    id: '',
    propertyId: '',
    tenantId: '',
    contractId: '',
    receivableAmount: 0,
    dueDate: todayText(),
    notes: '',
  })

  const confirm = reactive({
    visible: false,
    title: '',
    message: '',
    action: null,
  })

  const activeTenants = computed(() => store.tenants.filter(item => !item.archived))

  const availableContractsForBill = computed(() => {
    if (!billEditor.propertyId) {
      return store.contracts.filter(item => item.status !== 'Ended')
    }
    return store.contracts.filter(item => item.propertyId === billEditor.propertyId && item.status !== 'Ended')
  })

  const selectedBill = computed(() => {
    if (!store.selectedBillId) return store.filteredBills[0] || null
    return store.decoratedBills.find(item => item.id === store.selectedBillId) || store.filteredBills[0] || null
  })

  const pendingBillCount = computed(() => store.decoratedBills.filter(item => item.status === 'Pending').length)
  const overdueBillCount = computed(() => store.overdueBills.length)

  watch(
    () => route.query.filter,
    filter => {
      if (filter === 'pending') {
        store.setBillFilter('Pending')
        return
      }
      if (filter === 'overdue') {
        store.setBillFilter('Overdue')
        return
      }
      if (filter === 'paid') {
        store.setBillFilter('Received')
      }
    },
    { immediate: true },
  )

  function setPendingFilter () {
    store.setBillFilter('Pending')
  }

  function openBillEditor () {
    billEditor.visible = true
    billEditor.id = ''
    billEditor.propertyId = ''
    billEditor.tenantId = ''
    billEditor.contractId = ''
    billEditor.receivableAmount = 0
    billEditor.dueDate = todayText()
    billEditor.notes = ''
  }

  function onBillPropertyChange () {
    const contract = store.contracts.find(item => item.propertyId === billEditor.propertyId && item.status !== 'Ended') || null
    billEditor.contractId = contract?.id || ''
    billEditor.tenantId = contract?.tenantId || ''
    billEditor.receivableAmount = contract?.rent || 0
  }

  function submitBillEditor () {
    loadingState.saveBill = true
    try {
      store.saveBill({
        id: billEditor.id,
        propertyId: billEditor.propertyId,
        tenantId: billEditor.tenantId,
        contractId: billEditor.contractId,
        receivableAmount: billEditor.receivableAmount,
        dueDate: billEditor.dueDate,
        notes: billEditor.notes,
        receivedAmount: 0,
        status: 'Pending',
      })
      toastText.value = 'Bill saved'
      toastType.value = 'success'
      clearToastTimer()
      toastTimer = setTimeout(() => {
        toastText.value = ''
      }, 2500)
    } catch {
      toastText.value = 'Save failed, please retry'
      toastType.value = 'error'
      clearToastTimer()
      toastTimer = setTimeout(() => {
        toastText.value = ''
      }, 2500)
    } finally {
      loadingState.saveBill = false
    }
    billEditor.visible = false
  }

  function selectBill (billId = '') {
    store.selectedBillId = billId
  }

  function collectRentQuick (bill) {
    loadingState.collectRent = true
    try {
      const ok = store.registerRentReceipt(bill.id, {
        receivedAmount: bill.receivableAmount,
        receivedDate: todayText(),
        paymentMethod: 'Bank Transfer',
      })
      if (ok) {
        toastText.value = `Collected ${bill.propertyName} rent ¥${Number(bill.receivableAmount || 0).toFixed(2)}`
        toastType.value = 'success'
      } else {
        toastText.value = 'Rent registration failed, please retry'
        toastType.value = 'error'
      }
    } catch {
      toastText.value = 'Rent operation error, please retry'
      toastType.value = 'error'
    } finally {
      loadingState.collectRent = false
      clearToastTimer()
      toastTimer = setTimeout(() => {
        toastText.value = ''
      }, 2500)
    }
  }

  function askDeleteBill (bill) {
    openConfirm('Delete Bill', `Confirm delete bill ${bill.id}?`, () => {
      loadingState.deleteBill = true
      try {
        const ok = store.deleteBill(bill.id)
        if (ok) {
          toastText.value = 'Bill deleted'
          toastType.value = 'success'
        } else {
          toastText.value = 'Delete failed, bill may already be deleted'
          toastType.value = 'error'
        }
      } catch {
        toastText.value = 'Delete operation error, please retry'
        toastType.value = 'error'
      } finally {
        loadingState.deleteBill = false
        clearToastTimer()
        toastTimer = setTimeout(() => {
          toastText.value = ''
        }, 2500)
      }
    })
  }

  function openConfirm (title = 'Confirm', message = '', action = null) {
    confirm.visible = true
    confirm.title = title
    confirm.message = message
    confirm.action = action
  }

  function closeConfirm () {
    confirm.visible = false
    confirm.title = ''
    confirm.message = ''
    confirm.action = null
  }

  async function runConfirm () {
    const action = confirm.action
    closeConfirm()
    if (typeof action === 'function') {
      await action()
    }
  }
</script>

<style scoped>
.bills-page {
  display: grid;
  gap: 14px;
}

.card {
  border: 1px solid #d6dfe9;
  border-radius: 18px;
  background: #ffffff;
  box-shadow: 0 2px 12px rgba(16, 34, 55, 0.05), 0 4px 20px rgba(16, 34, 55, 0.06);
  padding: 16px;
  position: relative;
  overflow: hidden;
  transition: box-shadow 0.4s cubic-bezier(0.4, 0, 0.2, 1), transform 0.4s cubic-bezier(0.4, 0, 0.2, 1);
}

.card::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 4px;
  background: linear-gradient(90deg, #0d9488, #14b8a6, #5eead4);
  opacity: 0;
  transition: opacity 0.4s ease;
}

.card:hover {
  box-shadow: 0 12px 32px rgba(16, 34, 55, 0.1), 0 6px 16px rgba(16, 34, 55, 0.08);
  transform: translateY(-4px);
}

.card:hover::before {
  opacity: 1;
}

.card.detail {
  border-left: 4px solid #0d9488;
}

.row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  margin-bottom: 14px;
}

h2 {
  margin: 0;
  font-size: 22px;
  color: #1a2b3d;
  font-weight: 700;
}

h3 {
  margin: 8px 0;
  font-size: 22px;
  color: #1a2b3d;
  font-weight: 700;
}

.row span {
  color: #5a6b7a;
  font-size: 14px;
}

.focus {
  border: 1px solid #d1e8e4;
  border-radius: 18px;
  background: linear-gradient(135deg, #f0fdfb 0%, #ecfeff 100%);
  padding: 16px;
  display: flex;
  justify-content: space-between;
  gap: 18px;
  position: relative;
  overflow: hidden;
}

.focus::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  width: 5px;
  height: 100%;
  background: linear-gradient(180deg, #0d9488, #5eead4);
}

.focus-kicker {
  margin: 0 0 6px;
  color: #0d9488;
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.1em;
  text-transform: uppercase;
}

.focus p {
  margin: 0;
  color: #4a5d75;
  line-height: 1.6;
}

.focus-actions {
  display: grid;
  gap: 10px;
  align-content: start;
}

button {
  min-height: 46px;
  border-radius: 12px;
  border: 1px solid #0d9488;
  background: linear-gradient(135deg, #0d9488, #0f766e);
  color: #ffffff;
  padding: 0 20px;
  font-size: 14px;
  cursor: pointer;
  font-weight: 600;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  position: relative;
  overflow: hidden;
  box-shadow: 0 4px 14px rgba(13, 148, 136, 0.25);
}

button::after {
  content: '';
  position: absolute;
  inset: 0;
  background: linear-gradient(135deg, rgba(255,255,255,0.18), transparent);
  opacity: 0;
  transition: opacity 0.3s ease;
}

button:focus-visible {
  outline: 3px solid #0d9488;
  outline-offset: 2px;
  box-shadow: 0 0 0 5px rgba(13, 148, 136, 0.2);
}

button:hover {
  background: linear-gradient(135deg, #14b8a6, #0d9488);
  box-shadow: 0 6px 20px rgba(13, 148, 136, 0.35);
  transform: translateY(-3px);
}

button:hover::after {
  opacity: 1;
}

button:active {
  transform: scale(0.97);
}

.ghost {
  border-color: #99f6e4;
  background: #ffffff;
  color: #0d9488;
  box-shadow: 0 2px 8px rgba(0,0,0,0.06);
}

.ghost:hover {
  background: #f0fdfb;
  border-color: #5eead4;
  color: #0d9488;
  box-shadow: 0 4px 14px rgba(13, 148, 136, 0.12);
}

.danger {
  border-color: #f0c8bd;
  background: #ffffff;
  color: #9d3e2d;
}

.danger:hover {
  background: #fef7f5;
  border-color: #e4a090;
}

.metrics-row {
  margin-top: 14px;
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
}

.metrics-row > div {
  border: 1px solid #dce5ef;
  border-radius: 14px;
  background: #f9fcff;
  padding: 14px;
  display: grid;
  gap: 8px;
  transition: all 0.3s ease;
  position: relative;
  overflow: hidden;
}

.metrics-row > div::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  width: 4px;
  height: 100%;
  background: linear-gradient(180deg, #0d9488, #5eead4);
  opacity: 0;
  transition: opacity 0.3s ease;
}

.metrics-row > div:hover {
  background: linear-gradient(145deg, #f0fdfb, #ecfeff);
  border-color: #99f6e4;
  transform: translateY(-3px);
  box-shadow: 0 6px 16px rgba(13, 148, 136, 0.1);
}

.metrics-row > div:hover::before {
  opacity: 1;
}

.metrics-row span {
  font-size: 12px;
  color: #5a6b7a;
  font-weight: 500;
}

.metrics-row strong {
  font-size: 24px;
  color: #1a2b3d;
  font-weight: 700;
}

.filter-row {
  margin-top: 14px;
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.filter-row button {
  min-height: 42px;
  padding: 0 18px;
  border-color: #99f6e4;
  background: #ffffff;
  color: #0d9488;
  box-shadow: 0 2px 8px rgba(0,0,0,0.04);
}

.filter-row button.active {
  border-color: #0d9488;
  background: linear-gradient(135deg, #0d9488, #0f766e);
  color: #ffffff;
  box-shadow: 0 4px 14px rgba(13, 148, 136, 0.25);
}

.inline-form {
  margin-top: 14px;
  border: 1px solid #d8e1ec;
  border-radius: 16px;
  background: linear-gradient(145deg, #f7fbff 0%, #f0fdfb 100%);
  padding: 18px;
  position: relative;
}

.inline-form::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 3px;
  background: linear-gradient(90deg, #0d9488, #14b8a6, #5eead4);
  border-radius: 16px 16px 0 0;
}

.form-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
}

label {
  display: grid;
  gap: 8px;
  font-size: 13px;
  color: #42546c;
  font-weight: 600;
}

label input,
label select {
  min-height: 46px;
  border: 1px solid #ccd8e4;
  border-radius: 12px;
  background: #ffffff;
  padding: 0 16px;
  font-size: 14px;
  transition: border-color 0.25s ease, box-shadow 0.25s ease, transform 0.25s ease;
}

label input:hover,
label select:hover {
  border-color: #99f6e4;
}

label input:focus,
label select:focus {
  outline: none;
  border-color: #0d9488;
  box-shadow: 0 0 0 4px rgba(13, 148, 136, 0.12);
  transform: translateY(-2px);
}

.span-full {
  grid-column: span 2;
}

.form-actions {
  margin-top: 14px;
  display: flex;
  gap: 12px;
}

.toolbar.end {
  margin-top: 14px;
  display: flex;
  justify-content: flex-end;
}

.bill-list {
  margin-top: 14px;
  display: grid;
  gap: 12px;
}

.bill-card {
  border: 1px solid #d9e2ed;
  border-radius: 14px;
  background: #fcfeff;
  padding: 14px 16px;
  display: flex;
  justify-content: space-between;
  gap: 16px;
  cursor: pointer;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  position: relative;
  overflow: hidden;
}

.bill-card::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  width: 4px;
  height: 100%;
  background: linear-gradient(180deg, #0d9488, #5eead4);
  opacity: 0;
  transition: opacity 0.3s ease;
}

.bill-card:hover {
  border-color: #99f6e4;
  background: linear-gradient(145deg, #f0fdfb 0%, #ecfeff 100%);
  box-shadow: 0 6px 18px rgba(13, 148, 136, 0.12);
  transform: translateY(-3px);
}

.bill-card:hover::before {
  opacity: 1;
}

.bill-card.active {
  border-color: #0d9488;
  background: linear-gradient(145deg, #f0fdfb, #e6faf5);
  box-shadow: 0 8px 24px rgba(13, 148, 136, 0.18);
}

.bill-card.active::before {
  opacity: 1;
}

.bill-info {
  flex: 1;
  min-width: 0;
}

.bill-header {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 6px;
}

.bill-header h3 {
  margin: 0;
  font-size: 16px;
  color: #1a2b3d;
  font-weight: 600;
}

.status-badge {
  padding: 5px 14px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 600;
  display: inline-flex;
  align-items: center;
  gap: 5px;
}

.status-badge.pending {
  background: #e0f2fe;
  color: #0369a1;
  border: 1px solid #bae6fd;
}

.status-badge.pending::before {
  content: '';
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #0369a1;
}

.status-badge.overdue {
  background: #fee2e2;
  color: #b91c1c;
  border: 1px solid #fecaca;
}

.status-badge.overdue::before {
  content: '';
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #b91c1c;
}

.status-badge.paid {
  background: #dcfce7;
  color: #15803d;
  border: 1px solid #bbf7d0;
}

.status-badge.paid::before {
  content: '';
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #15803d;
}

.bill-card p,
.bill-card small {
  margin: 0;
  color: #50637a;
  line-height: 1.6;
}

.bill-actions {
  display: grid;
  gap: 8px;
  align-content: start;
}

.detail-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
}

.detail-grid p {
  margin: 0 0 10px;
  color: #4a5c73;
  font-size: 14px;
}

.empty {
  margin: 0;
  border: 2px dashed #b5d8d2;
  border-radius: 18px;
  padding: 48px 28px;
  text-align: center;
  background: linear-gradient(145deg, #f0fdfb 0%, #ecfeff 100%);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
  font-size: 14px;
  position: relative;
  overflow: hidden;
}

.empty::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 4px;
  background: linear-gradient(90deg, #0d9488, #14b8a6, #5eead4);
  border-radius: 18px 18px 0 0;
}

.empty-illustration {
  width: 90px;
  height: 90px;
  color: #0d9488;
  opacity: 0.9;
}

.empty-title {
  font-size: 18px;
  font-weight: 600;
  color: #1a2b3d;
  margin-top: 6px;
}

.empty-hint {
  color: #5a6b7a;
  font-size: 14px;
  line-height: 1.6;
  max-width: 320px;
}

.empty-actions {
  display: flex;
  gap: 12px;
  margin-top: 8px;
}

.ghost-sm {
  min-height: 38px;
  border-radius: 12px;
  border: 1px solid rgba(13, 148, 136, 0.3);
  background: rgba(255, 255, 255, 0.95);
  color: #0d9488;
  padding: 0 20px;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s ease;
  box-shadow: 0 2px 8px rgba(0,0,0,0.04);
  margin-top: 6px;
}

.ghost-sm:hover {
  background: linear-gradient(135deg, #f0fdf4, #ecfeff);
  border-color: #5eead4;
  color: #0d9488;
  box-shadow: 0 6px 16px rgba(13, 148, 136, 0.18);
  transform: translateY(-2px);
}

.primary-sm {
  min-height: 38px;
  border-radius: 12px;
  border: 1px solid #0d9488;
  background: linear-gradient(135deg, #0d9488, #0f766e);
  color: #ffffff;
  padding: 0 20px;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s ease;
  box-shadow: 0 4px 12px rgba(13, 148, 136, 0.25);
}

.primary-sm:hover {
  background: linear-gradient(135deg, #14b8a6, #0d9488);
  box-shadow: 0 6px 16px rgba(13, 148, 136, 0.35);
  transform: translateY(-2px);
}

.primary-sm:focus-visible {
  outline: 2px solid #0d9488;
  outline-offset: 2px;
  box-shadow: 0 0 0 5px rgba(13, 148, 136, 0.2);
}

@media (max-width: 980px) {
  .focus {
    display: grid;
  }

  .metrics-row,
  .form-grid,
  .detail-grid {
    grid-template-columns: 1fr;
  }

  .span-full {
    grid-column: span 1;
  }

  .bill-card {
    display: grid;
  }
}

/* ===== Toast Notification ===== */
.forma-toast {
  position: fixed;
  top: 80px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 9999;
  padding: 12px 24px;
  border-radius: 999px;
  font-size: 14px;
  font-weight: 600;
  animation: forma-toast-in 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.2);
  text-align: center;
  max-width: 90vw;
}

.toast-success {
  background: linear-gradient(145deg, #2e8bc0 0%, #1a5f7a 100%);
  color: #fff;
  border: 1px solid rgba(46, 139, 192, 0.4);
}

.toast-error {
  background: linear-gradient(145deg, #dc2626 0%, #b91c1c 100%);
  color: #fff;
  border: 1px solid rgba(220, 38, 38, 0.4);
}

@keyframes forma-toast-in {
  from {
    opacity: 0;
    transform: translateX(-50%) translateY(-20px);
  }
  to {
    opacity: 1;
    transform: translateX(-50%) translateY(0);
  }
}
</style>
