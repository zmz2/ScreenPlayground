<template>
  <FormaFileAppFrame active-tab="expenses">
    <section class="expenses-page" data-testid="alley-tab-expenses">
      <article class="card">
        <header class="row">
          <h2>Expense Records</h2>
          <span>This Month's Expenses {{ formatMoney(store.monthExpenseTotal) }}</span>
        </header>

        <div class="toolbar end">
          <button data-testid="alley-add-expense-btn" type="button" @click="expenseForm.visible = !expenseForm.visible">
            + Record Expense
          </button>
        </div>

        <form v-if="expenseForm.visible" class="inline-form" data-testid="alley-expense-form" @submit.prevent="submitExpense">
          <div class="form-grid">
            <label>
              Date
              <input v-model="expenseForm.date" data-testid="alley-expense-date-input" required type="date">
            </label>
            <label>
              Type
              <select v-model="expenseForm.type" data-testid="alley-expense-type-select">
                <option value="Property">Property</option>
                <option value="Utilities">Utilities</option>
                <option value="Repair">Repair</option>
                <option value="Cleaning">Cleaning</option>
                <option value="Other">Other</option>
              </select>
            </label>
            <label>
              Amount
              <input
                v-model.number="expenseForm.amount"
                data-testid="alley-expense-amount-input"
                min="0"
                required
                step="0.01"
                type="number"
              >
            </label>
            <label>
              Related Property (Optional)
              <select v-model="expenseForm.propertyId" data-testid="alley-expense-property-select">
                <option value="">Common Expense</option>
                <option v-for="item in store.properties" :key="item.id" :value="item.id">{{ item.name }}</option>
              </select>
            </label>
            <label class="span-full">
              Notes
              <input v-model="expenseForm.note" data-testid="alley-expense-note-input" placeholder="e.g. repair materials cost" type="text">
            </label>
          </div>
          <div class="form-actions">
            <button data-testid="alley-expense-save" :disabled="loadingState.saveExpense" type="submit">
              {{ loadingState.saveExpense ? 'Saving...' : 'Save Expense' }}
            </button>
            <button class="ghost" type="button" @click="expenseForm.visible = false">Cancel</button>
          </div>
        </form>

        <div class="expense-bars">
          <div v-for="item in store.expenseByType" :key="item.type" class="expense-row">
            <span>{{ item.type }}</span>
            <div class="track">
              <i :style="{ width: expenseWidth(item.amount) }" />
            </div>
            <strong>{{ formatMoney(item.amount) }}</strong>
          </div>
          <p v-if="store.expenseByType.length === 0" class="empty">No expense category data yet.</p>
        </div>

        <ul class="record-list">
          <li v-for="item in store.latestExpenses" :key="item.id" :data-testid="`alley-expense-item-${item.id}`">
            <div>
              <p>{{ item.date }} · {{ item.type }} · {{ item.propertyName }}</p>
              <small>{{ item.note || 'No notes' }}</small>
            </div>
            <div class="actions">
              <strong>{{ formatMoney(item.amount) }}</strong>
              <button class="ghost danger" :disabled="loadingState.deleteExpense" type="button" @click="askDeleteExpense(item)">
                {{ loadingState.deleteExpense ? 'Deleting...' : 'Delete' }}
              </button>
            </div>
          </li>
          <li v-if="store.latestExpenses.length === 0" class="empty">
            <svg fill="none" viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">
              <circle
                cx="32"
                cy="32"
                r="24"
                stroke="#0d9488"
                stroke-width="2.5"
              />
              <path
                d="M32 20v14l8 4"
                stroke="#14b8a6"
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2.5"
              />
              <circle cx="32" cy="32" fill="#5eead4" r="3" />
            </svg>
            <span class="empty-title">No expense records yet</span>
            <span class="empty-hint">Record every expense to track cash flow</span>
            <button class="ghost-sm" type="button" @click="expenseForm.visible = true">Start Recording</button>
          </li>
        </ul>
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
  import { computed, reactive, ref } from 'vue'
  import FormaFileAppFrame from '@/apps/forma-file/components/FormaFileAppFrame.vue'
  import FormaFileConfirmModal from '@/apps/forma-file/components/FormaFileConfirmModal.vue'
  import { useFormaFileStore } from '@/apps/forma-file/stores/formaFile'
  import { formatMoney, todayText } from '@/apps/forma-file/utils/ui'

  const store = useFormaFileStore()

  const toastText = ref('')
  const toastType = ref('success')
  let toastTimer = null
  function clearToastTimer () {
    if (toastTimer) clearTimeout(toastTimer)
  }

  // Loading states for async operations
  const loadingState = reactive({
    saveExpense: false,
    deleteExpense: false,
  })

  const expenseForm = reactive({
    visible: false,
    id: '',
    date: todayText(),
    type: 'Property',
    amount: 0,
    propertyId: '',
    note: '',
  })

  const confirm = reactive({
    visible: false,
    title: '',
    message: '',
    action: null,
  })

  const expenseMaxValue = computed(() => Math.max(1, ...store.expenseByType.map(item => item.amount)))

  function expenseWidth (amount = 0) {
    const ratio = Number(amount || 0) / expenseMaxValue.value
    return `${Math.max(6, Math.round(ratio * 100))}%`
  }

  function submitExpense () {
    loadingState.saveExpense = true
    try {
      store.saveExpense({
        id: expenseForm.id,
        date: expenseForm.date,
        type: expenseForm.type,
        amount: expenseForm.amount,
        propertyId: expenseForm.propertyId,
        note: expenseForm.note,
      })
      toastText.value = 'Expense saved'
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
      loadingState.saveExpense = false
    }
    expenseForm.visible = false
    expenseForm.id = ''
    expenseForm.date = todayText()
    expenseForm.type = 'Property'
    expenseForm.amount = 0
    expenseForm.propertyId = ''
    expenseForm.note = ''
  }

  function askDeleteExpense (item) {
    openConfirm(
      'Delete Expense',
      `Confirm delete ${item.type} ${formatMoney(item.amount)} record?`,
      () => {
        loadingState.deleteExpense = true
        try {
          const ok = store.deleteExpense(item.id)
          if (ok) {
            toastText.value = 'Expense record deleted'
            toastType.value = 'success'
          } else {
            toastText.value = 'Delete failed, record may already be deleted'
            toastType.value = 'error'
          }
        } catch {
          toastText.value = 'Delete operation error, please retry'
          toastType.value = 'error'
        } finally {
          loadingState.deleteExpense = false
          clearToastTimer()
          toastTimer = setTimeout(() => {
            toastText.value = ''
          }, 2500)
        }
      },
    )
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
.expenses-page {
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

.row span {
  color: #62748a;
  font-size: 14px;
}

.toolbar.end {
  display: flex;
  justify-content: flex-end;
  margin-bottom: 14px;
}

button {
  min-height: 46px;
  border: 1px solid #0d9488;
  border-radius: 12px;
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

.inline-form {
  border: 1px solid #d8e1ec;
  border-radius: 16px;
  background: linear-gradient(145deg, #f7fbff 0%, #f0fdfb 100%);
  padding: 18px;
  margin-bottom: 14px;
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

.expense-bars {
  display: grid;
  gap: 10px;
  margin-bottom: 14px;
}

.expense-row {
  display: grid;
  grid-template-columns: 90px minmax(0, 1fr) 130px;
  gap: 12px;
  align-items: center;
}

.expense-row span {
  color: #4c5f77;
  font-size: 14px;
  font-weight: 500;
}

.track {
  border: 1px solid #d9e2ed;
  border-radius: 999px;
  background: #f2f7fb;
  overflow: hidden;
  height: 16px;
}

.track i {
  display: block;
  height: 100%;
  background: linear-gradient(90deg, #0d9488, #14b8a6);
  border-radius: 999px;
  transition: width 0.4s ease;
}

.expense-row strong {
  text-align: right;
  color: #30455f;
  font-size: 15px;
  font-weight: 600;
}

.record-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 12px;
}

.record-list li {
  border: 1px solid #d9e2ed;
  border-radius: 14px;
  background: #fcfeff;
  padding: 14px 16px;
  display: flex;
  justify-content: space-between;
  gap: 16px;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  position: relative;
  overflow: hidden;
}

.record-list li::before {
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

.record-list li:hover {
  border-color: #99f6e4;
  background: linear-gradient(145deg, #f0fdfb 0%, #ecfeff 100%);
  box-shadow: 0 6px 18px rgba(13, 148, 136, 0.12);
  transform: translateY(-3px);
}

.record-list li:hover::before {
  opacity: 1;
}

.record-list p,
.record-list small {
  margin: 0;
  color: #50637a;
  line-height: 1.6;
}

.actions {
  display: grid;
  gap: 8px;
  align-content: start;
  justify-items: end;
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
  gap: 14px;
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

.empty svg {
  width: 80px;
  height: 80px;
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
  max-width: 300px;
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

@media (max-width: 980px) {
  .form-grid {
    grid-template-columns: 1fr;
  }

  .span-full {
    grid-column: span 1;
  }

  .expense-row {
    grid-template-columns: 1fr;
  }

  .record-list li {
    display: grid;
  }

  .actions {
    justify-items: start;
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
