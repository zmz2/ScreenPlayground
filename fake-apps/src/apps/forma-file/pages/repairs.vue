<template>
  <FormaFileAppFrame active-tab="repairs">
    <section class="repairs-page" data-testid="alley-tab-repairs">
      <article class="card">
        <header class="row">
          <h2>Repair Orders</h2>
          <span>{{ store.pendingRepairs.length }} Pending</span>
        </header>

        <div class="toolbar end">
          <button data-testid="alley-add-repair-btn" type="button" @click="repairForm.visible = !repairForm.visible">
            + Create Order
          </button>
        </div>

        <form v-if="repairForm.visible" class="inline-form" data-testid="alley-repair-form" @submit.prevent="submitRepair">
          <div class="form-grid">
            <label>
              Property
              <select v-model="repairForm.propertyId" data-testid="alley-repair-property-select" required>
                <option value="">Select</option>
                <option v-for="item in store.properties" :key="item.id" :value="item.id">{{ item.name }}</option>
              </select>
            </label>
            <label>
              Report Date
              <input v-model="repairForm.reportDate" data-testid="alley-repair-date-input" required type="date">
            </label>
            <label>
              Repair Cost
              <input
                v-model.number="repairForm.cost"
                data-testid="alley-repair-cost-input"
                min="0"
                step="0.01"
                type="number"
              >
            </label>
            <label>
              Status
              <select v-model="repairForm.status" data-testid="alley-repair-status-select">
                <option value="Pending">Pending</option>
                <option value="In Progress">In Progress</option>
                <option value="Completed">Completed</option>
              </select>
            </label>
            <label class="span-full">
              Problem Description
              <textarea v-model="repairForm.problem" data-testid="alley-repair-problem-input" required rows="2" />
            </label>
            <label class="span-full">
              Notes
              <input v-model="repairForm.note" placeholder="e.g. technician contact or follow-up arrangement" type="text">
            </label>
          </div>
          <div class="form-actions">
            <button data-testid="alley-repair-save" :disabled="loadingState.saveRepair" type="submit">
              {{ loadingState.saveRepair ? 'Saving...' : 'Save Order' }}
            </button>
            <button class="ghost" type="button" @click="repairForm.visible = false">Cancel</button>
          </div>
        </form>

        <ul class="record-list" data-testid="alley-repair-list">
          <li v-for="item in store.latestRepairs" :key="item.id" :data-testid="`alley-repair-item-${item.id}`">
            <div>
              <p>{{ item.reportDate }} · {{ item.propertyName }}</p>
              <small>{{ item.problem }}</small>
            </div>
            <div class="actions">
              <span class="status" :class="statusClass(item.status)">{{ item.status }}</span>
              <button class="ghost" type="button" @click="cycleRepairStatus(item)">Change Status</button>
              <button class="ghost danger" :disabled="loadingState.deleteRepair" type="button" @click="askDeleteRepair(item)">
                {{ loadingState.deleteRepair ? 'Deleting...' : 'Delete' }}
              </button>
            </div>
          </li>
          <li v-if="store.latestRepairs.length === 0" class="empty">
            <svg fill="none" viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">
              <path
                d="M40 12l-4 4-4-4"
                stroke="#0d9488"
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2.5"
              />
              <path d="M36 16v16" stroke="#14b8a6" stroke-linecap="round" stroke-width="2.5" />
              <rect
                height="26"
                rx="4"
                stroke="#0d9488"
                stroke-width="2.5"
                width="32"
                x="16"
                y="24"
              />
              <path d="M24 34h16M24 42h10" stroke="#5eead4" stroke-linecap="round" stroke-width="2" />
            </svg>
            <span class="empty-title">No repair orders yet</span>
            <span class="empty-hint">Property repair requests will appear here</span>
            <button class="ghost-sm" type="button" @click="repairForm.visible = true">Create Order</button>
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
  import { reactive, ref } from 'vue'
  import FormaFileAppFrame from '@/apps/forma-file/components/FormaFileAppFrame.vue'
  import FormaFileConfirmModal from '@/apps/forma-file/components/FormaFileConfirmModal.vue'
  import { useFormaFileStore } from '@/apps/forma-file/stores/formaFile'
  import { statusClass, todayText } from '@/apps/forma-file/utils/ui'

  const store = useFormaFileStore()

  const toastText = ref('')
  const toastType = ref('success')
  let toastTimer = null
  function clearToastTimer () {
    if (toastTimer) clearTimeout(toastTimer)
  }

  // Loading states for async operations
  const loadingState = reactive({
    saveRepair: false,
    deleteRepair: false,
  })

  const repairForm = reactive({
    visible: false,
    id: '',
    propertyId: '',
    reportDate: todayText(),
    problem: '',
    status: 'Pending',
    cost: 0,
    note: '',
  })

  const confirm = reactive({
    visible: false,
    title: '',
    message: '',
    action: null,
  })

  function submitRepair () {
    loadingState.saveRepair = true
    try {
      store.saveRepair({
        id: repairForm.id,
        propertyId: repairForm.propertyId,
        reportDate: repairForm.reportDate,
        problem: repairForm.problem,
        status: repairForm.status,
        cost: repairForm.cost,
        note: repairForm.note,
        handleDate: repairForm.status === 'Completed' ? todayText() : '',
      })
      toastText.value = 'Order saved'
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
      loadingState.saveRepair = false
    }
    repairForm.visible = false
    repairForm.id = ''
    repairForm.propertyId = ''
    repairForm.reportDate = todayText()
    repairForm.problem = ''
    repairForm.status = 'Pending'
    repairForm.cost = 0
    repairForm.note = ''
  }

  function cycleRepairStatus (item) {
    const order = ['Pending', 'In Progress', 'Completed']
    const currentIndex = order.indexOf(item.status)
    const next = order[(currentIndex + 1) % order.length]
    store.updateRepairStatus(item.id, next)
    toastText.value = `Status updated to: ${next}`
    toastType.value = 'success'
    clearToastTimer()
    toastTimer = setTimeout(() => {
      toastText.value = ''
    }, 2500)
  }

  function askDeleteRepair (item) {
    openConfirm('Delete Repair Order', `Confirm delete order "${item.problem}"?`, () => {
      loadingState.deleteRepair = true
      try {
        const ok = store.deleteRepair(item.id)
        if (ok) {
          toastText.value = 'Order deleted'
          toastType.value = 'success'
        } else {
          toastText.value = 'Delete failed, order may already be deleted'
          toastType.value = 'error'
        }
      } catch {
        toastText.value = 'Delete operation error, please retry'
        toastType.value = 'error'
      } finally {
        loadingState.deleteRepair = false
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
.repairs-page {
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
  background: linear-gradient(90deg, #d97706, #f59e0b, #fbbf24);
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
  background: linear-gradient(145deg, #fffbeb 0%, #fef3c7 100%);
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
  background: linear-gradient(90deg, #d97706, #f59e0b, #fbbf24);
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
label select,
label textarea {
  min-height: 46px;
  border: 1px solid #ccd8e4;
  border-radius: 12px;
  background: #ffffff;
  padding: 0 16px;
  font-size: 14px;
  transition: border-color 0.25s ease, box-shadow 0.25s ease, transform 0.25s ease;
}

label input:hover,
label select:hover,
label textarea:hover {
  border-color: #fcd34d;
}

label input:focus,
label select:focus,
label textarea:focus {
  outline: none;
  border-color: #d97706;
  box-shadow: 0 0 0 4px rgba(217, 119, 6, 0.12);
  transform: translateY(-2px);
}

label textarea {
  padding: 12px 16px;
  min-height: 90px;
}

.span-full {
  grid-column: span 2;
}

.form-actions {
  margin-top: 14px;
  display: flex;
  gap: 12px;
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
  background: linear-gradient(180deg, #d97706, #f59e0b);
  opacity: 0;
  transition: opacity 0.3s ease;
}

.record-list li:hover {
  border-color: #fcd34d;
  background: linear-gradient(145deg, #fffbeb 0%, #fef3c7 100%);
  box-shadow: 0 6px 18px rgba(217, 119, 6, 0.12);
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

.status {
  border: 1px solid transparent;
  border-radius: 999px;
  font-size: 12px;
  padding: 5px 14px;
  font-weight: 600;
  display: inline-flex;
  align-items: center;
  gap: 5px;
}

.status.ok {
  color: #166534;
  background: #dcfce7;
  border-color: #bbf7d0;
}

.status.ok::before {
  content: '';
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #22c55e;
}

.status.warn {
  color: #9a3412;
  background: #ffedd5;
  border-color: #fed7aa;
}

.status.warn::before {
  content: '';
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #f97316;
}

.status.mid {
  color: #92400e;
  background: #fef3c7;
  border-color: #fde68a;
}

.status.mid::before {
  content: '';
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #f59e0b;
}

.status.idle {
  color: #475569;
  background: #f1f5f9;
  border-color: #e2e8f0;
}

.status.idle::before {
  content: '';
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #94a3b8;
}

.empty {
  margin: 0;
  border: 2px dashed #fcd34d;
  border-radius: 18px;
  padding: 48px 28px;
  text-align: center;
  background: linear-gradient(145deg, #fffbeb 0%, #fef3c7 100%);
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
  background: linear-gradient(90deg, #d97706, #f59e0b, #fbbf24);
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
  border: 1px solid rgba(217, 119, 6, 0.3);
  background: rgba(255, 255, 255, 0.95);
  color: #d97706;
  padding: 0 20px;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s ease;
  box-shadow: 0 2px 8px rgba(0,0,0,0.04);
  margin-top: 6px;
}

.ghost-sm:hover {
  background: linear-gradient(135deg, #fffbeb, #fef3c7);
  border-color: #fcd34d;
  color: #d97706;
  box-shadow: 0 6px 16px rgba(217, 119, 6, 0.18);
  transform: translateY(-2px);
}

@media (max-width: 980px) {
  .form-grid {
    grid-template-columns: 1fr;
  }

  .span-full {
    grid-column: span 1;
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
