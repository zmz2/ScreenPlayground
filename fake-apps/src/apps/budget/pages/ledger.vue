<template>
  <section class="ledger-page">
    <!-- Toast Notification -->
    <div v-if="toastText" class="budget-toast" :class="`toast-${toastType}`">
      <span>{{ toastText }}</span>
    </div>
    <header class="ledger-header">
      <div>
        <div class="location-badge">
          <span class="location-dot" />
          <span>Recording Process</span>
        </div>
        <p class="kicker">Transaction Entry and Review</p>
        <h1>First enter, then filter and review</h1>
      </div>
      <div class="header-actions">
        <span class="count-pill" data-testid="budget-entry-count">{{ desk.store.filteredEntries.length }} entries</span>
        <button class="ghost-btn" type="button" @click="desk.goTo('/apps/budget')">This Month's Home</button>
        <button class="ghost-btn" type="button" @click="desk.goTo('/apps/budget/planning')">Go to Budget Page</button>
        <button class="solid-btn" data-testid="budget-open-networth" type="button" @click="desk.goTo('/apps/budget/net-worth')">Net Worth View</button>
      </div>
    </header>

    <section class="composer-grid">
      <article class="composer-card">
        <header>
          <strong>Quick Recording</strong>
          <span data-testid="budget-quick-entry-count">{{ desk.store.quickEntryCount }} quick entries</span>
        </header>
        <input v-model="desk.quickForm.note" data-testid="budget-quick-note" placeholder="Note, e.g. Breakfast Coffee">
        <div class="grid-two mt-2">
          <input v-model.number="desk.quickForm.amount" data-testid="budget-quick-amount" min="0" placeholder="Amount" type="number">
          <select v-model="desk.quickForm.category" data-testid="budget-quick-category">
            <option v-for="cat in desk.categoryOptions" :key="cat" :value="cat">{{ cat }}</option>
          </select>
        </div>
        <select v-model="desk.quickForm.type" data-testid="budget-quick-type" class="mt-2">
          <option v-for="item in desk.typeOptions" :key="item.value" :value="item.value">{{ item.label }}</option>
        </select>
        <div class="row-actions mt-3">
          <button
            class="solid-btn"
            data-testid="budget-quick-add"
            :disabled="quickAdding || Number(desk.quickForm.amount || 0) <= 0"
            type="button"
            @click="handleQuickAdd"
          >
            <span v-if="quickAdding">Recording...</span>
            <span v-else>Quickly record one</span>
          </button>
          <button class="ghost-btn" data-testid="budget-confirm-large-expense" type="button" @click="desk.store.confirmLargeExpense()">Confirm Large Expense</button>
          <button class="ghost-btn" type="button" @click="desk.loadNoteSuggestions">Note suggestions</button>
        </div>
        <div v-if="desk.noteSuggestions.length > 0" class="chip-row mt-2">
          <button
            v-for="item in desk.noteSuggestions"
            :key="item"
            class="chip-btn"
            type="button"
            @click="desk.applySuggestion(item)"
          >{{ item }}</button>
        </div>
      </article>

      <article class="composer-card">
        <header>
          <strong>Formal Recording and Transfer</strong>
          <span>{{ desk.entryForm.type === 'income' ? 'Income' : 'Expense' }}</span>
        </header>
        <textarea v-model="desk.entryForm.note" data-testid="budget-entry-note" placeholder="Note / Purpose" rows="2" />
        <div class="grid-two mt-2">
          <select v-model="desk.entryForm.type" data-testid="budget-entry-type">
            <option v-for="item in desk.typeOptions" :key="item.value" :value="item.value">{{ item.label }}</option>
          </select>
          <input v-model.number="desk.entryForm.amount" data-testid="budget-entry-amount" min="0" placeholder="Amount" type="number">
        </div>
        <div class="grid-two mt-2">
          <select v-model="desk.entryForm.category" data-testid="budget-entry-category">
            <option v-for="cat in desk.categoryOptions" :key="cat" :value="cat">{{ cat }}</option>
          </select>
          <label class="toggle-box">
            <input v-model="desk.entryForm.recurring" type="checkbox">
            <span>Recurring Transaction</span>
          </label>
        </div>
        <button
          class="solid-btn mt-3"
          data-testid="budget-submit-entry"
          :disabled="!desk.canSubmitEntry || submittingEntry"
          type="button"
          @click="desk.handleSubmitEntry"
        >
          <span v-if="submittingEntry">Submitting...</span>
          <span v-else>Record one</span>
        </button>

        <div class="divider" />
        <div class="grid-two">
          <select v-model="desk.transferForm.from" data-testid="budget-transfer-from">
            <option v-for="item in desk.accountOptions" :key="item.value" :value="item.value">Transfer out {{ item.label }}</option>
          </select>
          <select v-model="desk.transferForm.to" data-testid="budget-transfer-to">
            <option v-for="item in desk.accountOptions" :key="item.value" :value="item.value">Transfer in {{ item.label }}</option>
          </select>
        </div>
        <div class="row-actions mt-2">
          <input v-model.number="desk.transferForm.amount" data-testid="budget-transfer-amount" min="0" placeholder="Transfer Amount" type="number">
          <button class="ghost-btn" data-testid="budget-confirm-transfer" :disabled="!desk.canTransfer || transferring" type="button" @click="handleTransfer">
            <span v-if="transferring">Transferring...</span>
            <span v-else>Confirm Transfer</span>
          </button>
        </div>
      </article>
    </section>

    <BudgetLedgerStage :desk="desk" />
  </section>
</template>

<script setup>
  import { ref } from 'vue'
  import BudgetLedgerStage from '@/apps/budget/components/BudgetLedgerStage.vue'
  import { useBudgetWorkspace } from '@/apps/budget/composables/useBudgetWorkspace'

  const desk = useBudgetWorkspace()
  const toastText = ref('')
  const toastType = ref('success')
  const quickAdding = ref(false)
  const submittingEntry = ref(false)
  const transferring = ref(false)
  let toastTimer = null

  function showToast (message, type = 'success', duration = 2500) {
    if (toastTimer) clearTimeout(toastTimer)
    toastText.value = message
    toastType.value = type
    toastTimer = setTimeout(() => {
      toastText.value = ''
    }, duration)
  }

  // Override desk handlers to add toast feedback
  const origHandleQuickAdd = desk.handleQuickAdd
  async function handleQuickAdd (...args) {
    if (quickAdding.value) return
    quickAdding.value = true
    try {
      const result = await origHandleQuickAdd.apply(desk, args)
      if (result?.ok) {
        showToast('Recording successful', 'success')
      } else if (result?.reason) {
        showToast(desk.store.validationMessage || 'Recording failed', 'error')
      }
      return result
    } finally {
      setTimeout(() => {
        quickAdding.value = false
      }, 400)
    }
  }

  const origHandleSubmitEntry = desk.handleSubmitEntry
  desk.handleSubmitEntry = async function (...args) {
    if (submittingEntry.value) return
    submittingEntry.value = true
    try {
      const result = await origHandleSubmitEntry.apply(this, args)
      if (result?.ok) {
        showToast('Recording successful', 'success')
      } else if (result?.reason) {
        showToast(desk.store.validationMessage || 'Recording failed', 'error')
      }
      return result
    } finally {
      setTimeout(() => {
        submittingEntry.value = false
      }, 400)
    }
  }

  const origHandleTransfer = desk.handleTransfer
  async function handleTransfer (...args) {
    if (transferring.value) return
    transferring.value = true
    try {
      const result = await origHandleTransfer.apply(desk, args)
      if (result?.ok) {
        showToast('Transfer successful', 'success')
      } else if (result?.reason) {
        showToast(desk.store.validationMessage || 'Transfer failed', 'error')
      }
      return result
    } finally {
      setTimeout(() => {
        transferring.value = false
      }, 400)
    }
  }
</script>

<style scoped>
.ledger-page {
  min-height: 100vh;
  padding: 20px;
  background: linear-gradient(180deg, #f2f7fb 0%, #e9eff5 100%);
  color: #173126;
  display: grid;
  gap: 12px;
}

.ledger-header,
.composer-card {
  border: 1px solid rgba(23, 49, 38, 0.12);
  border-radius: 16px;
  background: rgba(255, 255, 255, 0.94);
  transition: box-shadow 0.25s ease, transform 0.25s ease;
}

.composer-card:hover {
  box-shadow: 0 8px 24px rgba(23, 49, 38, 0.1);
  transform: translateY(-2px);
}

.ledger-header {
  padding: 14px;
  display: flex;
  justify-content: space-between;
  gap: 12px;
  align-items: flex-start;
}

.kicker {
  margin: 0;
  color: #5b6f65;
  text-transform: uppercase;
  letter-spacing: 0.12em;
  font-size: 0.78rem;
}

.location-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 6px;
  padding: 4px 10px;
  border-radius: 999px;
  background: rgba(43, 109, 172, 0.08);
  border: 1px solid rgba(43, 109, 172, 0.15);
  font-size: 0.72rem;
  font-weight: 600;
  color: #1f4f8f;
  letter-spacing: 0.05em;
}

.location-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #2b6dac;
  animation: location-pulse 2s ease-in-out infinite;
}

@keyframes location-pulse {
  0%, 100% { opacity: 1; transform: scale(1); }
  50% { opacity: 0.5; transform: scale(0.8); }
}

.ledger-header h1 {
  margin: 6px 0 0;
  font-size: 1.35rem;
}

.header-actions {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  justify-content: flex-end;
}

.count-pill {
  border-radius: 999px;
  padding: 8px 10px;
  background: rgba(43, 109, 172, 0.12);
  color: #1f4f8f;
  font-size: 0.84rem;
}

.composer-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.composer-card {
  padding: 12px;
}

.composer-card header {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  align-items: center;
  margin-bottom: 8px;
}

input,
select,
textarea {
  width: 100%;
  border: 1px solid rgba(23, 49, 38, 0.16);
  border-radius: 11px;
  padding: 10px 11px;
  background: #fff;
  min-height: 44px;
  box-sizing: border-box;
  transition: border-color 0.2s ease, box-shadow 0.2s ease;
}

input:focus-visible,
select:focus-visible,
textarea:focus-visible {
  outline: 2px solid #2b6dac;
  outline-offset: 2px;
  box-shadow: 0 0 0 4px rgba(43, 109, 172, 0.15);
  border-color: rgba(43, 109, 172, 0.4);
}

.toggle-box {
  min-height: 40px;
  border: 1px solid rgba(23, 49, 38, 0.16);
  border-radius: 11px;
  background: #fff;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 0 10px;
}

.toggle-box input {
  width: auto;
  margin: 0;
  padding: 0;
}

.grid-two {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}

.row-actions {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.row-actions input {
  flex: 1;
  min-width: 160px;
}

.ghost-btn,
.solid-btn,
.chip-btn {
  border: 1px solid rgba(23, 49, 38, 0.16);
  border-radius: 11px;
  cursor: pointer;
  padding: 10px 11px;
  background: #fff;
  color: #173126;
  min-height: 44px;
  transition: all 0.2s ease;
}

.ghost-btn:hover {
  background: #f0f7f4;
  border-color: rgba(43, 109, 172, 0.3);
  color: #2b6dac;
  transform: translateY(-1px);
  box-shadow: 0 4px 12px rgba(23, 49, 38, 0.08);
}

.ghost-btn:active {
  transform: scale(0.97);
}

.ghost-btn:focus-visible {
  outline: 2px solid #2b6dac;
  outline-offset: 2px;
  box-shadow: 0 0 0 4px rgba(43, 109, 172, 0.15);
}

.solid-btn {
  border-color: transparent;
  background: linear-gradient(135deg, #2b6dac 0%, #2b8c75 100%);
  color: #fff;
}

.solid-btn:hover {
  background: linear-gradient(135deg, #3a7fc4 0%, #2b8c75 100%);
  box-shadow: 0 4px 16px rgba(43, 109, 172, 0.25);
  transform: translateY(-1px);
}

.solid-btn:active {
  transform: scale(0.97);
}

.solid-btn:focus-visible {
  outline: 2px solid #2b6dac;
  outline-offset: 2px;
  box-shadow: 0 0 0 4px rgba(43, 109, 172, 0.2);
}

.solid-btn:disabled,
.ghost-btn:disabled,
.chip-btn:disabled {
  opacity: 0.46;
  cursor: not-allowed;
  transform: none;
}

.chip-row {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.chip-btn {
  padding: 8px 11px;
  min-height: 36px;
}

.chip-btn:hover {
  background: rgba(43, 109, 172, 0.08);
  border-color: rgba(43, 109, 172, 0.3);
  color: #2b6dac;
  transform: translateY(-1px);
}

.chip-btn:active {
  transform: scale(0.96);
}

.chip-btn:focus-visible {
  outline: 2px solid #2b6dac;
  outline-offset: 2px;
}

.divider {
  margin: 10px 0;
  border-top: 1px dashed rgba(23, 49, 38, 0.2);
}

@media (max-width: 980px) {
  .composer-grid,
  .grid-two {
    grid-template-columns: 1fr;
  }

  .ledger-header {
    flex-direction: column;
  }
}

@media (max-width: 700px) {
  .ledger-page {
    padding: 14px;
  }
}

/* ===== Toast Notification ===== */
.budget-toast {
  position: fixed;
  top: 80px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 9999;
  padding: 12px 24px;
  border-radius: 10px;
  font-size: 13px;
  font-weight: 600;
  animation: budget-toast-in 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
  box-shadow: 0 8px 24px rgba(23, 49, 38, 0.2);
  text-align: center;
  max-width: 90vw;
}

.budget-toast.toast-success {
  background: linear-gradient(145deg, #0d9488 0%, #0f766e 100%);
  color: #fff;
  border: 1px solid rgba(13, 148, 136, 0.4);
}

.budget-toast.toast-error {
  background: linear-gradient(145deg, #dc3545 0%, #a71d2a 100%);
  color: #fff;
  border: 1px solid rgba(220, 53, 69, 0.4);
}

@keyframes budget-toast-in {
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
