<template>
  <div class="planning-stack">
    <div v-if="desk.store.validationMessage" class="validation-alert">
      <svg height="16" viewBox="0 0 24 24" width="16" xmlns="http://www.w3.org/2000/svg">
        <circle
          cx="12"
          cy="12"
          fill="none"
          r="10"
          stroke="currentColor"
          stroke-width="2"
        />
        <path d="M12 8v4M12 16h.01" stroke="currentColor" stroke-linecap="round" stroke-width="2" />
      </svg>
      {{ desk.store.validationMessage }}
    </div>
    <article class="stage-card">
      <div class="card-head">
        <div>
          <p class="kicker">Budget Planning Page</p>
          <h2>Budget Allocation and Bill Scheduling</h2>
          <p class="subline">Get this month's budget and pending payments stable first.</p>
        </div>
        <button class="ghost-btn" data-testid="budget-view-bill-risk" @click="desk.store.viewBillRisk()">Refresh Bill Risk</button>
      </div>

      <div class="action-grid">
        <section class="action-box">
          <h3>Add Budget to Category</h3>
          <p>When a category is close to overspending, add budget here first.</p>
          <select v-model="desk.envelopeForm.category" data-testid="budget-envelope-category">
            <option v-for="cat in desk.categoryOptions" :key="cat" :value="cat">{{ cat }}</option>
          </select>
          <input
            v-model.number="desk.envelopeForm.amount"
            class="mt-2"
            data-testid="budget-envelope-amount"
            min="0"
            placeholder="How much to add"
            type="number"
          >
          <button class="solid-btn mt-3" data-testid="budget-assign-envelope" :disabled="assigning || !desk.envelopeForm.category || Number(desk.envelopeForm.amount || 0) <= 0" @click="handleAssignEnvelope">
            <span v-if="assigning">Allocating...</span>
            <span v-else>Allocate Budget</span>
          </button>
        </section>

        <section class="action-box">
          <h3>Move Budget Between Categories</h3>
          <p>Move unused budget to categories that need it more.</p>
          <div class="grid-two">
            <select v-model="desk.moveForm.fromCategory" data-testid="budget-move-from">
              <option v-for="cat in desk.categoryOptions" :key="`from-${cat}`" :value="cat">From {{ cat }}</option>
            </select>
            <select v-model="desk.moveForm.toCategory" data-testid="budget-move-to">
              <option v-for="cat in desk.categoryOptions" :key="`to-${cat}`" :value="cat">To {{ cat }}</option>
            </select>
          </div>
          <input
            v-model.number="desk.moveForm.amount"
            class="mt-2"
            data-testid="budget-move-amount"
            min="0"
            placeholder="How much to move"
            type="number"
          >
          <button class="mini-btn mt-3" data-testid="budget-move-envelope" :disabled="moving || !desk.canMoveEnvelope" @click="handleMoveEnvelope">
            <span v-if="moving">Moving...</span>
            <span v-else>Confirm Move</span>
          </button>
        </section>

      </div>
    </article>

    <article class="stage-card">
      <div class="card-head">
        <div>
          <p class="kicker">Budget Progress</p>
          <h2>Category Usage Status</h2>
        </div>
        <button class="mini-btn" @click="desk.goTo('/apps/budget/ledger')">Go Review Transactions</button>
      </div>
      <div class="rows">
        <article v-for="row in desk.store.envelopeRows" :key="row.category" class="row-card">
          <div class="row-head">
            <strong>{{ row.category }}</strong>
            <span :class="row.available >= 0 ? 'tone-good' : 'tone-bad'">Remaining ¥{{ row.available.toFixed(0) }}</span>
          </div>
          <div class="meter">
            <div class="fill" :style="{ width: `${Math.min(Math.max(row.burn, 0), 140)}%` }" />
          </div>
          <small>Used ¥{{ row.spent.toFixed(0) }} / Assigned ¥{{ row.assigned.toFixed(0) }} / Limit ¥{{ row.cap.toFixed(0) }}</small>
        </article>
      </div>
    </article>

    <article class="stage-card">
      <div class="card-head">
        <div>
          <p class="kicker">Bill List</p>
          <h2>Due and Payment Status</h2>
        </div>
        <span class="pill">Pending {{ desk.store.plannedBillsDueCount }} items</span>
      </div>
      <div class="action-grid" style="grid-template-columns: 1fr; margin-bottom: 14px;">
        <section class="action-box">
          <h3>Add Bill Plan</h3>
          <p>Create a new recurring bill plan with name, amount, and due day.</p>
          <div class="grid-two">
            <input v-model="desk.billForm.name" data-testid="budget-bill-name" placeholder="Bill name, e.g. Rent">
            <input v-model.number="desk.billForm.amount" data-testid="budget-bill-amount" min="0" placeholder="Amount" type="number">
          </div>
          <input v-model.number="desk.billForm.dueDay" class="mt-2" data-testid="budget-bill-due-day" max="31" min="1" placeholder="Due day (1-31)" type="number">
          <button class="solid-btn mt-3" data-testid="budget-add-bill" :disabled="!desk.canAddBill" @click="handleAddBill">
            <span v-if="addingBill">Adding...</span>
            <span v-else>Add Bill Plan</span>
          </button>
        </section>
      </div>
      <div class="rows">
        <article v-for="bill in desk.store.billPlans" :key="bill.id" class="row-card bill-card">
          <div>
            <strong>{{ bill.name }}</strong>
            <p>Every {{ bill.dueDay }}th · ¥{{ Number(bill.amount || 0).toFixed(0) }}</p>
          </div>
          <button class="mini-btn" :data-testid="`budget-pay-bill-${bill.id}`" :disabled="bill.paid || payingBillId === bill.id" @click="handlePayBill(bill.id)">
            <span v-if="payingBillId === bill.id">Paying...</span>
            <span v-else-if="bill.paid">Paid</span>
            <span v-else>Pay</span>
          </button>
        </article>
      </div>
    </article>

    <article class="stage-card">
      <div class="card-head">
        <div>
          <p class="kicker">Budget Tools</p>
          <h2>Limit, Caps, Subscriptions &amp; Recurring</h2>
        </div>
      </div>
      <div class="action-grid">
        <section class="action-box">
          <h3>Set Monthly Limit</h3>
          <input
            v-model.number="limitForm.value"
            class="mt-2"
            min="0"
            placeholder="Monthly budget limit"
            type="number"
            data-testid="budget-limit-input"
          >
          <button class="solid-btn mt-3" data-testid="budget-set-limit" @click="desk.store.setMonthlyLimit(limitForm.value)">
            Set Limit
          </button>
        </section>

        <section class="action-box">
          <h3>Set Category Cap</h3>
          <select v-model="capForm.category" data-testid="budget-cap-category-select" class="mt-2">
            <option v-for="cat in desk.categoryOptions" :key="cat" :value="cat">{{ cat }}</option>
          </select>
          <input
            v-model.number="capForm.value"
            class="mt-2"
            min="0"
            placeholder="Category cap amount"
            type="number"
            data-testid="budget-cap-input"
          >
          <button class="solid-btn mt-3" data-testid="budget-set-category-cap" @click="desk.store.setCategoryCap(capForm.category, capForm.value)">
            Set Cap
          </button>
        </section>

        <section class="action-box">
          <h3>Subscriptions &amp; Recurring</h3>
          <p>Detect recurring subscriptions and post backfill transactions.</p>
          <button class="mini-btn mt-3" data-testid="budget-detect-subscriptions" @click="desk.store.detectSubscriptions()">
            Detect Subscriptions
          </button>
          <button class="mini-btn mt-2" data-testid="budget-post-recurring" @click="desk.store.postRecurringTxn({ note: 'Backfilled recurring', amount: 30, category: 'Other' })">
            Post Recurring Txn
          </button>
          <button class="mini-btn mt-2" data-testid="budget-view-envelope" @click="desk.store.viewBudgetEnvelope()">
            View Budget Envelope
          </button>
        </section>
      </div>
    </article>

    <article class="stage-card">
      <div class="card-head">
        <div>
          <p class="kicker">Version Management</p>
          <h2>Save &amp; Restore Ledger Snapshots</h2>
        </div>
        <button class="solid-btn" data-testid="budget-save-version" @click="desk.saveVersion">Save Version</button>
      </div>
      <div class="rows">
        <article v-for="(item, index) in desk.store.ledgerVersions" :key="item.id" class="row-card">
          <div>
            <strong>{{ item.label || `Version ${index + 1}` }}</strong>
            <p>{{ item.note || '' }} · {{ desk.formatTime(item.at) }}</p>
          </div>
          <button class="mini-btn" :data-testid="`budget-restore-version-${index}`" @click="desk.store.restoreLedgerVersion(item.id)">Restore</button>
        </article>
        <div v-if="desk.store.ledgerVersions.length === 0" class="empty-hint">No saved versions yet. Save a snapshot to restore later.</div>
      </div>
    </article>
  </div>
</template>

<script setup>
  import { reactive, ref } from 'vue'

  const props = defineProps({
    desk: {
      type: Object,
      required: true,
    },
  })

  const assigning = ref(false)
  const moving = ref(false)
  const payingBillId = ref(null)
  const addingBill = ref(false)
  const limitForm = reactive({ value: 8000 })
  const capForm = reactive({ category: 'Dining', value: 1000 })

  async function handleAssignEnvelope () {
    if (assigning.value) return
    assigning.value = true
    try {
      await props.desk.handleAssignEnvelope()
    } finally {
      setTimeout(() => {
        assigning.value = false
      }, 400)
    }
  }

  async function handleMoveEnvelope () {
    if (moving.value) return
    moving.value = true
    try {
      await props.desk.handleMoveEnvelope()
    } finally {
      setTimeout(() => {
        moving.value = false
      }, 400)
    }
  }

  async function handlePayBill (billId) {
    if (payingBillId.value) return
    payingBillId.value = billId
    try {
      await props.desk.store.payBill(billId, props.desk.transferForm.to || 'card')
    } finally {
      setTimeout(() => {
        payingBillId.value = null
      }, 400)
    }
  }

  async function handleAddBill () {
    if (addingBill.value) return
    addingBill.value = true
    try {
      await props.desk.handleAddBill()
    } finally {
      setTimeout(() => {
        addingBill.value = false
      }, 400)
    }
  }
</script>

<style scoped>
.planning-stack {
  display: grid;
  gap: 14px;
}

.stage-card {
  border-radius: 20px;
  border: 1px solid rgba(13, 148, 136, 0.1);
  background: rgba(255, 255, 255, 0.95);
  box-shadow: 0 12px 32px rgba(13, 148, 136, 0.06);
  padding: 18px;
}

.card-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 12px;
}

.kicker {
  margin: 0 0 6px;
  color: #0d9488;
  text-transform: uppercase;
  letter-spacing: 0.12em;
  font-size: 0.72rem;
  font-weight: 600;
}

.card-head h2,
.action-box h3 {
  margin: 0;
  font-family: Georgia, 'Times New Roman', serif;
  font-size: 1.25rem;
  color: #142a3d;
}

.subline,
.action-box p,
.row-card small,
.bill-card p {
  color: #5f7385;
}

.subline {
  margin: 8px 0 0;
  font-size: 0.88rem;
}

.action-grid {
  margin-top: 14px;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14px;
}

.action-box,
.row-card {
  border-radius: 16px;
  border: 1px solid rgba(13, 148, 136, 0.1);
  background: rgba(255, 255, 255, 0.9);
  padding: 14px;
  transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
}

.action-box:hover {
  box-shadow: 0 10px 28px rgba(13, 148, 136, 0.1);
  transform: translateY(-3px);
  border-color: rgba(13, 148, 136, 0.15);
}

.action-box h3 {
  font-size: 1.05rem;
  margin-bottom: 6px;
}

.action-box p {
  font-size: 0.85rem;
  margin-bottom: 10px;
}

.row-card:hover {
  box-shadow: 0 8px 20px rgba(13, 148, 136, 0.08);
  transform: translateY(-2px);
  border-color: rgba(13, 148, 136, 0.12);
}

.rows {
  margin-top: 14px;
  display: grid;
  gap: 10px;
}

.bill-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.row-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
}

.row-head strong {
  color: #142a3d;
  font-size: 0.95rem;
}

.meter {
  margin: 10px 0;
  height: 10px;
  border-radius: 999px;
  overflow: hidden;
  background: rgba(13, 148, 136, 0.08);
}

.fill {
  height: 100%;
  background: linear-gradient(90deg, #0d9488, #14b8a6);
  border-radius: 999px;
  transition: width 0.3s ease;
}

textarea,
input,
select {
  width: 100%;
  border-radius: 12px;
  border: 1px solid rgba(20, 42, 61, 0.12);
  padding: 11px 14px;
  font: inherit;
  font-size: 0.9rem;
  color: inherit;
  background: rgba(255, 255, 255, 0.98);
  transition: all 0.2s ease;
}

textarea:focus,
input:focus,
select:focus {
  outline: none;
  border-color: rgba(13, 148, 136, 0.4);
  box-shadow: 0 0 0 3px rgba(13, 148, 136, 0.1);
}

.grid-two {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.row-actions {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}

.solid-btn,
.mini-btn,
.ghost-btn {
  border: none;
  border-radius: 12px;
  font: inherit;
  cursor: pointer;
  transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
  padding: 10px 14px;
  min-height: 44px;
  font-weight: 600;
  font-size: 0.9rem;
}

.solid-btn {
  background: linear-gradient(135deg, #0d9488, #0f766e);
  color: #fff;
  box-shadow: 0 4px 14px rgba(13, 148, 136, 0.25);
}

.mini-btn,
.ghost-btn {
  border: 1px solid rgba(20, 42, 61, 0.12);
  background: rgba(255, 255, 255, 0.95);
  color: #173126;
}

.pill {
  border-radius: 999px;
  padding: 6px 12px;
  background: linear-gradient(135deg, rgba(38, 98, 177, 0.1), rgba(38, 98, 177, 0.15));
  color: #1f4f8f;
  font-size: 0.78rem;
  font-weight: 600;
}

.solid-btn:hover {
  background: linear-gradient(135deg, #14b8a6, #0d9488);
  box-shadow: 0 6px 20px rgba(13, 148, 136, 0.3);
  transform: translateY(-2px);
}

.mini-btn:hover,
.ghost-btn:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(13, 148, 136, 0.1);
  border-color: rgba(13, 148, 136, 0.25);
  color: #0d9488;
}

.solid-btn:active,
.mini-btn:active,
.ghost-btn:active {
  transform: scale(0.97) translateY(0);
}

.solid-btn:focus-visible,
.mini-btn:focus-visible,
.ghost-btn:focus-visible {
  outline: 2px solid #0d9488;
  outline-offset: 2px;
  box-shadow: 0 0 0 4px rgba(13, 148, 136, 0.15);
}

.solid-btn:disabled,
.mini-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
  transform: none;
  box-shadow: none;
}

.empty-hint {
  padding: 14px;
  border-radius: 14px;
  background: rgba(13, 148, 136, 0.06);
  color: #5f7385;
  font-size: 0.88rem;
  text-align: center;
}

.tone-good {
  color: #0d9488;
  font-weight: 700;
}

.tone-bad {
  color: #dc6b4a;
  font-weight: 700;
}

.validation-alert {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 16px;
  border-radius: 12px;
  background: rgba(220, 53, 69, 0.08);
  border: 1px solid rgba(220, 53, 69, 0.2);
  color: #a3422f;
  font-size: 0.88rem;
  font-weight: 500;
  animation: alert-in 0.25s ease;
}

@keyframes alert-in {
  from { opacity: 0; transform: translateY(-8px); }
  to { opacity: 1; transform: translateY(0); }
}

@media (max-width: 1120px) {
  .action-grid,
  .grid-two {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
