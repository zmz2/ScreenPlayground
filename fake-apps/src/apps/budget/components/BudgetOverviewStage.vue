<template>
  <div class="overview-stack">
    <article class="stage-card task-card">
      <div class="card-head">
        <div>
          <p class="kicker">Today's Priorities</p>
          <h2>{{ heroTitle }}</h2>
          <p class="subline">{{ heroSubline }}</p>
        </div>
        <button class="ghost-btn" data-testid="budget-view-ledger" @click="desk.goTo('/apps/budget/ledger')">View Ledger</button>
      </div>

      <div class="entry-grid">
        <section class="entry-box quick-box">
          <div class="box-head">
            <div>
              <h3>Quick Recording</h3>
              <p>Daily small expenses, done in 3 seconds.</p>
            </div>
            <span class="pill" :class="desk.quickForm.type === 'income' ? 'pill-income' : 'pill-expense'">{{ desk.quickForm.type === 'income' ? 'Income' : 'Expense' }}</span>
          </div>
          <input v-model="desk.quickForm.note" data-testid="budget-quick-note" placeholder="e.g. Breakfast Coffee">
          <div class="grid-three mt-3">
            <select v-model="desk.quickForm.type" data-testid="budget-quick-type">
              <option v-for="item in desk.typeOptions" :key="item.value" :value="item.value">{{ item.label }}</option>
            </select>
            <input v-model.number="desk.quickForm.amount" data-testid="budget-quick-amount" min="0" placeholder="Amount" type="number">
            <select v-model="desk.quickForm.category" data-testid="budget-quick-category">
              <option v-for="cat in desk.categoryOptions" :key="cat" :value="cat">{{ cat }}</option>
            </select>
          </div>
          <div class="row-actions mt-3">
            <button class="solid-btn" data-testid="budget-quick-add" :disabled="Number(desk.quickForm.amount || 0) <= 0" @click="desk.handleQuickAdd">Quickly record one</button>
            <button class="mini-btn" data-testid="budget-confirm-large-expense" @click="desk.store.confirmLargeExpense()">Confirm Large Expense</button>
            <button class="mini-btn" @click="desk.loadNoteSuggestions">Get note suggestions</button>
          </div>
          <div v-if="desk.noteSuggestions.length > 0" class="chip-row mt-3">
            <button v-for="item in desk.noteSuggestions" :key="item" class="chip-btn" @click="desk.applySuggestion(item)">{{ item }}</button>
          </div>
        </section>

        <section class="entry-box formal-box">
          <div class="box-head">
            <div>
              <h3>Formal Recording</h3>
              <p>Income, expense, recurring transactions all in one place.</p>
            </div>
            <span class="pill">{{ desk.entryForm.type === 'income' ? 'Income' : 'Expense' }}</span>
          </div>
          <textarea v-model="desk.entryForm.note" data-testid="budget-entry-note" placeholder="What is this money for" rows="2" />
          <div class="grid-two mt-3">
            <select v-model="desk.entryForm.type" data-testid="budget-entry-type">
              <option v-for="item in desk.typeOptions" :key="item.value" :value="item.value">{{ item.label }}</option>
            </select>
            <input v-model.number="desk.entryForm.amount" data-testid="budget-entry-amount" min="0" placeholder="Amount" type="number">
          </div>
          <div class="grid-two mt-3">
            <select v-model="desk.entryForm.category" data-testid="budget-entry-category">
              <option v-for="cat in desk.categoryOptions" :key="cat" :value="cat">{{ cat }}</option>
            </select>
            <label class="toggle-box">
              <input v-model="desk.entryForm.recurring" type="checkbox">
              <span>This is a monthly recurring transaction</span>
            </label>
          </div>
          <button class="solid-btn mt-3" data-testid="budget-submit-entry" :disabled="!desk.canSubmitEntry || desk.store.submitting" @click="desk.handleSubmitEntry">Record one</button>
        </section>
      </div>

      <section class="transfer-box">
        <div class="box-head">
          <div>
            <h3>Account Transfer</h3>
            <p>Clearly record changes between cash, bank card, and savings.</p>
          </div>
          <span class="pill">{{ desk.accountSummary }}</span>
        </div>
        <div class="grid-three">
          <select v-model="desk.transferForm.from">
            <option v-for="item in desk.accountOptions" :key="item.value" :value="item.value">Transfer out {{ item.label }}</option>
          </select>
          <select v-model="desk.transferForm.to">
            <option v-for="item in desk.accountOptions" :key="item.value" :value="item.value">Transfer in {{ item.label }}</option>
          </select>
          <input v-model.number="desk.transferForm.amount" min="0" placeholder="Transfer Amount" type="number">
        </div>
        <div class="row-actions mt-3">
          <button class="mini-btn" data-testid="budget-confirm-transfer" :disabled="!desk.canTransfer || desk.store.submitting" @click="desk.handleTransfer">Confirm Transfer</button>
          <button class="ghost-btn" data-testid="budget-go-planning" @click="desk.goTo('/apps/budget/planning')">Go to Adjust Budget</button>
        </div>
      </section>
    </article>

    <article class="stage-card flow-card">
      <div class="card-head">
        <div>
          <p class="kicker">Monthly Trend</p>
          <h2>Cash Flow Changes</h2>
        </div>
        <button class="mini-btn" data-testid="budget-view-envelope" @click="desk.store.viewBudgetEnvelope()">View daily available amount</button>
      </div>
      <div class="week-grid">
        <article v-for="bucket in desk.store.monthlyFlow" :key="bucket.id" class="week-card">
          <div class="week-head">
            <strong>{{ bucket.label }}</strong>
            <span :class="bucket.net >= 0 ? 'tone-good' : 'tone-bad'">{{ bucket.net >= 0 ? '+' : '' }}¥{{ bucket.net.toFixed(0) }}</span>
          </div>
          <div class="bar-stack">
            <div class="bar income" :style="desk.barStyle(bucket.income)" />
            <div class="bar expense" :style="desk.barStyle(bucket.expense)" />
          </div>
          <p>Income ¥{{ bucket.income.toFixed(0) }} · Expense ¥{{ bucket.expense.toFixed(0) }}</p>
          <small>{{ bucket.notes.join(' · ') || 'No representative transactions this week' }}</small>
        </article>
      </div>
    </article>
  </div>
</template>

<script setup>
  import { computed } from 'vue'

  const props = defineProps({
    desk: {
      type: Object,
      required: true,
    },
  })

  const desk = props.desk

  const heroTitle = computed(() => {
    const primary = desk.primaryQueueItem
    if (primary?.title) return primary.title
    const scenarioName = desk.store.scenario?.householdName || 'Household Budget'
    const monthLabel = desk.store.scenario?.monthLabel || 'Current Period'
    return `${scenarioName} · ${monthLabel}`
  })

  const heroSubline = computed(() => {
    const primary = desk.primaryQueueItem
    if (primary?.detail) return primary.detail
    return desk.store.scenario?.focusGoal || 'Control every transaction, keep cash flow aligned with goals.'
  })
</script>

<style scoped>
.overview-stack {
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
.box-head h3 {
  margin: 0;
  font-family: Georgia, 'Times New Roman', serif;
  font-size: 1.25rem;
  color: #142a3d;
}

.subline {
  margin: 8px 0 0;
  color: #5f7385;
  font-size: 0.88rem;
}

.entry-grid {
  margin-top: 14px;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
}

.entry-box,
.transfer-box {
  border-radius: 16px;
  border: 1px solid rgba(13, 148, 136, 0.1);
  background: rgba(255, 255, 255, 0.9);
  padding: 14px;
  transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
}

.entry-box:hover,
.transfer-box:hover {
  box-shadow: 0 8px 24px rgba(13, 148, 136, 0.08);
  border-color: rgba(13, 148, 136, 0.15);
}

.transfer-box {
  margin-top: 14px;
}

.box-head {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  align-items: flex-start;
}

.box-head p {
  margin: 6px 0 0;
  color: #5f7385;
  font-size: 0.85rem;
}

.box-head h3 {
  font-size: 1.1rem;
}

.pill {
  border-radius: 999px;
  padding: 6px 12px;
  background: linear-gradient(135deg, rgba(13, 148, 136, 0.1), rgba(13, 148, 136, 0.15));
  color: #0d9488;
  font-size: 0.78rem;
  font-weight: 600;
  white-space: nowrap;
}

.pill-income {
  background: linear-gradient(135deg, rgba(13, 148, 136, 0.15), rgba(13, 148, 136, 0.25));
  color: #0d9488;
}

.pill-expense {
  background: linear-gradient(135deg, rgba(220, 107, 74, 0.12), rgba(220, 107, 74, 0.22));
  color: #dc6b4a;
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

.grid-three {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
}

.row-actions {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}

.toggle-box {
  border-radius: 12px;
  border: 1px solid rgba(20, 42, 61, 0.12);
  background: rgba(255, 255, 255, 0.98);
  min-height: 44px;
  padding: 0 14px;
  display: flex;
  gap: 10px;
  align-items: center;
  cursor: pointer;
  transition: all 0.2s ease;
}

.toggle-box:hover {
  border-color: rgba(13, 148, 136, 0.3);
}

.toggle-box input {
  width: auto;
  margin: 0;
  padding: 0;
  cursor: pointer;
}

.toggle-box span {
  font-size: 0.88rem;
  color: #173126;
}

.solid-btn,
.mini-btn,
.ghost-btn,
.chip-btn {
  border: none;
  border-radius: 12px;
  font: inherit;
  cursor: pointer;
  transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
}

.solid-btn,
.mini-btn,
.ghost-btn {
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

.chip-row {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.chip-btn {
  padding: 8px 12px;
  min-height: 38px;
  border: 1px solid rgba(13, 148, 136, 0.15);
  background: rgba(255, 255, 255, 0.95);
  color: #0d9488;
  font-size: 0.85rem;
  transition: all 0.2s ease;
}

.solid-btn:hover {
  background: linear-gradient(135deg, #14b8a6, #0d9488);
  box-shadow: 0 6px 20px rgba(13, 148, 136, 0.3);
  transform: translateY(-2px);
}

.mini-btn:hover,
.ghost-btn:hover,
.chip-btn:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(13, 148, 136, 0.1);
  border-color: rgba(13, 148, 136, 0.25);
  color: #0d9488;
}

.solid-btn:active,
.mini-btn:active,
.ghost-btn:active,
.chip-btn:active {
  transform: scale(0.97) translateY(0);
}

.solid-btn:focus-visible,
.mini-btn:focus-visible,
.ghost-btn:focus-visible,
.chip-btn:focus-visible {
  outline: 2px solid #0d9488;
  outline-offset: 2px;
  box-shadow: 0 0 0 4px rgba(13, 148, 136, 0.15);
}

.solid-btn:disabled,
.mini-btn:disabled,
.ghost-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
  transform: none;
  box-shadow: none;
}

.week-grid {
  margin-top: 14px;
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
}

.week-card {
  border-radius: 16px;
  border: 1px solid rgba(13, 148, 136, 0.1);
  background: rgba(255, 255, 255, 0.9);
  padding: 12px;
  transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
}

.week-card:hover {
  box-shadow: 0 8px 24px rgba(13, 148, 136, 0.1);
  transform: translateY(-3px);
  border-color: rgba(13, 148, 136, 0.15);
}

.week-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.week-head strong {
  font-size: 0.9rem;
  color: #142a3d;
}

.bar-stack {
  margin: 12px 0 10px;
  display: grid;
  gap: 6px;
}

.bar {
  height: 8px;
  border-radius: 999px;
}

.bar.income {
  background: linear-gradient(90deg, #0d9488, #14b8a6);
}

.bar.expense {
  background: linear-gradient(90deg, #dc6b4a, #e8927a);
}

.week-card p,
.week-card small {
  margin: 0;
  color: #5f7385;
  font-size: 0.8rem;
}

.tone-good {
  color: #0d9488;
  font-weight: 700;
}

.tone-bad {
  color: #dc6b4a;
  font-weight: 700;
}

@media (max-width: 1120px) {
  .entry-grid,
  .grid-three,
  .week-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
