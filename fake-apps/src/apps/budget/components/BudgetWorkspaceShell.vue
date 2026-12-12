<template>
  <section class="budget-shell" data-testid="budget-shell">
    <header class="hero-panel">
      <div class="hero-copy">
        <p class="eyebrow">{{ desk.store.scenario.monthLabel }} · {{ desk.store.scenario.householdName }}</p>
        <h1>How much can I spend this month</h1>
        <p class="hero-brief">{{ desk.store.scenario.focusGoal }}</p>
      </div>

      <div class="hero-stats">
        <article v-for="item in desk.heroStats" :key="item.label" class="hero-stat">
          <span>{{ item.label }}</span>
          <strong :class="item.tone">{{ item.value }}</strong>
          <small>{{ item.note }}</small>
        </article>
      </div>

      <div class="hero-actions">
        <span class="badge" data-testid="budget-entry-count">Total {{ desk.store.filteredEntries.length }} entries</span>
        <button class="ghost-btn" data-testid="budget-save-version" @click="desk.saveVersion">Save a monthly snapshot</button>
        <button class="ghost-btn" @click="desk.store.rolloverMonth()">Simulate month-end rollover</button>
        <button class="solid-btn" data-testid="budget-open-networth" @click="desk.goTo('/apps/budget/net-worth')">Net Worth View</button>
      </div>
    </header>

    <section v-if="desk.primaryQueueItem" class="primary-focus-panel">
      <div>
        <p class="kicker">Current priority</p>
        <h2>{{ desk.primaryQueueItem.title }}</h2>
        <p>{{ desk.primaryQueueItem.detail }}</p>
      </div>
      <div class="focus-actions">
        <span class="badge" :class="desk.primaryQueueItem.severity">{{ desk.severityLabel(desk.primaryQueueItem.severity) }}</span>
        <div class="focus-buttons">
          <button class="mini-btn" @click="desk.goToQueueScene()">View transaction flow</button>
          <button class="mini-btn muted" @click="desk.goTo('/apps/budget/insights')">Go to Insights</button>
        </div>
      </div>
    </section>

    <v-alert v-if="desk.store.error" class="mt-4" type="error" variant="tonal">{{ desk.store.error }}</v-alert>
    <v-alert v-if="desk.store.validationMessage" class="mt-4" type="warning" variant="tonal">{{ desk.store.validationMessage }}</v-alert>
    <v-alert v-if="desk.store.budgetAlertCount > 0" class="mt-4" type="warning" variant="tonal">
      You have {{ desk.store.budgetAlertCount }} items to handle. Check the risk queue on the left first, then decide if you want to record new transactions.
    </v-alert>

    <nav aria-label="Budget page navigation" class="scene-strip">
      <button
        v-for="item in desk.sceneTabs"
        :key="item.id"
        :class="['scene-pill', { active: activeScene === item.id }]"
        @click="desk.openScene(item.id)"
      >
        <div>
          <span>{{ item.label }}</span>
          <small>{{ item.note }}</small>
        </div>
      </button>
    </nav>

    <section class="desk-grid">
      <aside class="left-rail">
        <article class="panel queue-panel">
          <div class="panel-head">
            <div>
              <p class="kicker">Priority queue</p>
              <h2>Current focus items</h2>
            </div>
            <span class="badge">{{ desk.store.decisionQueue.length }} items</span>
          </div>
          <div class="queue-list">
            <article
              v-for="item in desk.store.decisionQueue"
              :key="item.id"
              :class="['queue-card', item.severity]"
            >
              <div>
                <strong>{{ item.title }}</strong>
                <p>{{ item.detail }}</p>
              </div>
              <span>{{ desk.severityLabel(item.severity) }}</span>
            </article>
          </div>
        </article>

        <article class="panel versions-panel">
          <div class="panel-head">
            <div>
              <p class="kicker">Monthly snapshot</p>
              <h2>This month's archives</h2>
            </div>
            <span class="badge">{{ desk.store.versionCount }} items</span>
          </div>
          <div class="version-form">
            <input v-model="desk.versionForm.label" maxlength="20" placeholder="Snapshot name">
            <textarea v-model="desk.versionForm.note" maxlength="80" placeholder="Describe what this snapshot records" rows="2" />
          </div>
          <div class="version-list">
            <article v-for="(item, index) in desk.store.ledgerVersions" :key="item.id" class="version-item">
              <div>
                <strong>{{ item.label }}</strong>
                <p>{{ item.note }}</p>
                <small>{{ desk.formatTime(item.createdAt) }}</small>
              </div>
              <button class="mini-btn" :data-testid="`budget-restore-version-${index}`" @click="desk.store.restoreLedgerVersion(item.id)">Restore</button>
            </article>
          </div>
        </article>

        <article class="panel feed-panel">
          <div class="panel-head">
            <div>
              <p class="kicker">Recent changes</p>
              <h2>What just changed</h2>
            </div>
            <span class="badge">{{ desk.store.activityLog.length }} items</span>
          </div>
          <div class="feed-list">
            <article v-for="item in desk.store.activityPreview" :key="item.id" class="feed-item">
              <div>
                <strong>{{ item.title }}</strong>
                <p>{{ item.detail }}</p>
              </div>
              <small>{{ desk.formatTime(item.createdAt) }}</small>
            </article>
          </div>
        </article>
      </aside>

      <main class="center-stage">
        <slot />
      </main>

      <aside class="right-rail">
        <article class="panel action-stack-panel">
          <div class="panel-head">
            <div>
              <p class="kicker">Common actions</p>
              <h2>Quick actions at your fingertips</h2>
            </div>
            <span class="badge">Frequent operations</span>
          </div>
          <div class="action-details">
            <details open>
              <summary>Quick Entry · Quick Capture</summary>
              <div class="detail-body quick-body">
                <div>
                  <p class="kicker">Quick recording</p>
                  <h2>3-second Quick Entry</h2>
                </div>
                <span class="badge" data-testid="budget-quick-entry-count">Quick entries {{ desk.store.quickEntryCount }} times</span>
                <input v-model="desk.quickForm.note" placeholder="Note, e.g. Breakfast Coffee">
                <div class="grid-two mt-3">
                  <input v-model.number="desk.quickForm.amount" min="0" placeholder="Amount" type="number">
                  <select v-model="desk.quickForm.category">
                    <option v-for="cat in desk.categoryOptions" :key="cat" :value="cat">{{ cat }}</option>
                  </select>
                </div>
                <div class="row-actions mt-3">
                  <button class="solid-btn" data-testid="budget-quick-add" :disabled="Number(desk.quickForm.amount || 0) <= 0" @click="desk.handleQuickAdd">Quick add entry</button>
                  <button class="mini-btn" @click="desk.loadNoteSuggestions">Note suggestions</button>
                </div>
                <div class="chip-row mt-3">
                  <button v-for="item in desk.noteSuggestions" :key="item" class="chip-btn" @click="desk.applySuggestion(item)">{{ item }}</button>
                </div>
              </div>
            </details>

            <details open>
              <summary>Formal Entry · Account Sync</summary>
              <div class="detail-body composer-detail">
                <div class="detail-head">
                  <div>
                    <p class="kicker">Account entry</p>
                    <h2>Formal Recording</h2>
                  </div>
                  <span class="badge">{{ desk.entryForm.type === 'income' ? 'Income' : 'Expense' }}</span>
                </div>
                <textarea v-model="desk.entryForm.note" placeholder="Note / Purpose" rows="2" />
                <div class="grid-two mt-3">
                  <select v-model="desk.entryForm.type">
                    <option v-for="item in desk.typeOptions" :key="item.value" :value="item.value">{{ item.label }}</option>
                  </select>
                  <input v-model.number="desk.entryForm.amount" min="0" placeholder="Amount" type="number">
                </div>
                <div class="grid-two mt-3">
                  <select v-model="desk.entryForm.category">
                    <option v-for="cat in desk.categoryOptions" :key="cat" :value="cat">{{ cat }}</option>
                  </select>
                  <label class="toggle-box">
                    <input v-model="desk.entryForm.recurring" type="checkbox">
                    <span>Mark as recurring transaction</span>
                  </label>
                </div>
                <button class="solid-btn mt-3" data-testid="budget-submit-entry" :disabled="!desk.canSubmitEntry || desk.store.submitting" @click="desk.handleSubmitEntry">Record entry</button>
                <div class="detail-divider" />
                <div>
                  <div class="detail-head">
                    <div>
                      <p class="kicker">Fund transfer</p>
                      <h2>Account Transfer</h2>
                    </div>
                    <span class="badge">{{ desk.accountSummary }}</span>
                  </div>
                  <div class="grid-two">
                    <select v-model="desk.transferForm.from">
                      <option v-for="item in desk.accountOptions" :key="item.value" :value="item.value">Transfer out {{ item.label }}</option>
                    </select>
                    <select v-model="desk.transferForm.to">
                      <option v-for="item in desk.accountOptions" :key="item.value" :value="item.value">Transfer in {{ item.label }}</option>
                    </select>
                  </div>
                  <input
                    v-model.number="desk.transferForm.amount"
                    class="mt-3"
                    min="0"
                    placeholder="Transfer amount"
                    type="number"
                  >
                  <button class="mini-btn mt-3" :disabled="!desk.canTransfer || desk.store.submitting" @click="desk.handleTransfer">Confirm Transfer</button>
                </div>
              </div>
            </details>

            <details open>
              <summary>Budget Scheduling · Bill Review</summary>
              <div class="detail-body planner-detail">
                <div class="detail-head">
                  <div>
                    <p class="kicker">Budget adjustment</p>
                    <h2>Allocation & Movement</h2>
                  </div>
                  <span class="badge">Allocated ¥{{ desk.store.envelopeAssignedTotal.toFixed(0) }}</span>
                </div>
                <div class="planner-section">
                  <label>Allocate budget</label>
                  <select v-model="desk.envelopeForm.category">
                    <option v-for="cat in desk.categoryOptions" :key="cat" :value="cat">{{ cat }}</option>
                  </select>
                  <input
                    v-model.number="desk.envelopeForm.amount"
                    class="mt-2"
                    min="0"
                    placeholder="Allocation amount"
                    type="number"
                  >
                  <button class="mini-btn mt-2" data-testid="budget-assign-envelope" :disabled="!desk.envelopeForm.category || Number(desk.envelopeForm.amount || 0) <= 0" @click="desk.handleAssignEnvelope">Allocate budget</button>
                </div>
                <div class="planner-section">
                  <label>Category movement</label>
                  <div class="grid-two mt-1">
                    <select v-model="desk.moveForm.fromCategory">
                      <option v-for="cat in desk.categoryOptions" :key="`from-${cat}`" :value="cat">From {{ cat }}</option>
                    </select>
                    <select v-model="desk.moveForm.toCategory">
                      <option v-for="cat in desk.categoryOptions" :key="`to-${cat}`" :value="cat">To {{ cat }}</option>
                    </select>
                  </div>
                  <input
                    v-model.number="desk.moveForm.amount"
                    class="mt-2"
                    min="0"
                    placeholder="Movement amount"
                    type="number"
                  >
                  <button class="mini-btn mt-2" data-testid="budget-move-envelope" :disabled="!desk.canMoveEnvelope" @click="desk.handleMoveEnvelope">Move category</button>
                </div>
                <div class="planner-section">
                  <div class="detail-head">
                    <div>
                      <p class="kicker">Bill arrangement</p>
                      <h2>Bill plan</h2>
                    </div>
                    <span class="badge">Pending {{ desk.store.plannedBillsDueCount }} items</span>
                  </div>
                  <input v-model="desk.billForm.name" data-testid="budget-bill-name" placeholder="Plan name, e.g. Utilities">
                  <div class="grid-two mt-2">
                    <input v-model.number="desk.billForm.amount" data-testid="budget-bill-amount" min="1" placeholder="Amount" type="number">
                    <input
                      v-model.number="desk.billForm.dueDay"
                      data-testid="budget-bill-due-day"
                      max="31"
                      min="1"
                      placeholder="Due date"
                      type="number"
                    >
                  </div>
                  <div class="row-actions mt-3">
                    <button class="mini-btn" data-testid="budget-add-bill" :disabled="!desk.canAddBill || desk.store.submitting" @click="desk.handleAddBill">Add plan</button>
                    <button class="mini-btn" data-testid="budget-pay-next-bill" :disabled="!desk.store.nextDueBill" @click="desk.handlePayNextBill">Pay next bill</button>
                  </div>
                </div>
              </div>
            </details>
          </div>
        </article>
      </aside>
    </section>
  </section>
</template>

<script setup>
  defineProps({
    desk: {
      type: Object,
      required: true,
    },
    activeScene: {
      type: String,
      default: 'overview',
    },
  })
</script>

<style>
.budget-shell {
  --bg: #f4efe3;
  --paper: rgba(255, 251, 242, 0.92);
  --paper-strong: #fff7eb;
  --ink: #163229;
  --muted: #5a7168;
  --line: rgba(22, 50, 41, 0.12);
  --accent: #1f7a5a;
  --accent-soft: rgba(31, 122, 90, 0.14);
  --warn: #c96b2c;
  --danger: #a73f2e;
  --shadow: 0 22px 54px rgba(37, 43, 31, 0.12);
  min-height: 100vh;
  padding: 28px;
  background:
    radial-gradient(circle at top left, rgba(247, 199, 125, 0.26), transparent 24%),
    radial-gradient(circle at top right, rgba(31, 122, 90, 0.18), transparent 28%),
    linear-gradient(180deg, #f7f1e5 0%, #efe5d4 100%);
  color: var(--ink);
}

.hero-panel,
.panel {
  background: var(--paper);
  border: 1px solid var(--line);
  box-shadow: var(--shadow);
  backdrop-filter: blur(12px);
}

.hero-panel {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  gap: 14px;
  padding: 16px;
  border-radius: 22px;
}

.hero-copy {
  min-width: 220px;
  max-width: 320px;
}

.hero-copy h1,
.panel-head h2,
.stage-panel h3 {
  margin: 0;
  font-family: Georgia, 'Times New Roman', serif;
}

.hero-copy h1 {
  font-size: clamp(1.5rem, 2.2vw, 1.9rem);
}

.eyebrow,
.kicker {
  margin: 0 0 8px;
  font-size: 0.76rem;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  color: var(--muted);
}

.hero-brief,
.panel-head p,
.queue-card p,
.feed-item p,
.version-item p,
.week-card p,
.week-card small,
.bill-row p,
.spotlight-meta small,
.plan-row small,
.ledger-item p,
.split-hint,
.scene-pill small,
.autopilot-grid small {
  color: var(--muted);
}

.hero-brief {
  margin: 6px 0 0;
  font-size: 0.94rem;
  line-height: 1.5;
}

.hero-stats {
  flex: 1 1 360px;
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 10px;
}

.hero-stat {
  padding: 12px;
  border-radius: 16px;
  background: var(--paper-strong);
  border: 1px solid rgba(22, 50, 41, 0.08);
}

.hero-stat span,
.hero-stat small,
.badge,
.pill,
.week-head span,
.spotlight-title span,
.plan-title span,
.feed-item small,
.version-item small {
  font-size: 0.82rem;
}

.hero-stat strong,
.ledger-amount,
.week-head span,
.badge {
  display: block;
  margin-top: 8px;
  font-family: 'SFMono-Regular', 'Menlo', monospace;
}

.hero-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  align-self: auto;
}

.scene-role-caption {
  font-size: 0.85rem;
  margin-top: 8px;
  color: var(--muted);
  font-style: italic;
}

.primary-focus-panel {
  margin-top: 14px;
  border-radius: 20px;
  border: 1px solid rgba(22, 50, 41, 0.12);
  background: rgba(255, 255, 255, 0.85);
  padding: 16px;
  display: flex;
  justify-content: space-between;
  gap: 12px;
  align-items: center;
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.6);
}

.focus-actions {
  display: flex;
  align-items: center;
  gap: 12px;
}

.focus-buttons {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
}

.scene-role-tag {
  font-size: 0.7rem;
  color: var(--muted);
  opacity: 0.9;
}

.budget-shell button,
.budget-shell input,
.budget-shell select,
.budget-shell textarea {
  border: none;
  font: inherit;
}

.budget-shell input,
.budget-shell select,
.budget-shell textarea {
  width: 100%;
  border-radius: 14px;
  padding: 12px 14px;
  background: rgba(255, 255, 255, 0.9);
  border: 1px solid rgba(22, 50, 41, 0.12);
  color: var(--ink);
}

.budget-shell textarea {
  resize: vertical;
}

.ghost-btn,
.solid-btn,
.mini-btn,
.tag-btn,
.scene-pill,
.chip-btn {
  cursor: pointer;
  transition: transform 0.18s ease, box-shadow 0.18s ease, background 0.18s ease;
}

.ghost-btn,
.mini-btn,
.tag-btn,
.chip-btn {
  padding: 10px 14px;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.78);
  border: 1px solid rgba(22, 50, 41, 0.12);
  color: var(--ink);
}

.solid-btn {
  padding: 12px 16px;
  border-radius: 16px;
  background: linear-gradient(135deg, #1f7a5a 0%, #2f9772 100%);
  color: white;
  box-shadow: 0 12px 22px rgba(31, 122, 90, 0.22);
}

.solid-btn.muted {
  background: linear-gradient(135deg, #274e67 0%, #366f90 100%);
}

.mini-btn.danger {
  color: var(--danger);
}

.budget-shell button:hover {
  transform: translateY(-1px);
}

.budget-shell button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
  transform: none;
}

.scene-strip {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
  margin: 22px 0 18px;
}

.scene-pill {
  text-align: left;
  padding: 14px 16px;
  border-radius: 20px;
  background: rgba(255, 248, 237, 0.9);
  border: 1px solid rgba(22, 50, 41, 0.12);
}

.scene-pill.active {
  background: linear-gradient(135deg, rgba(31, 122, 90, 0.16), rgba(247, 199, 125, 0.28));
  border-color: rgba(31, 122, 90, 0.3);
}

.scene-pill span {
  display: block;
  font-weight: 700;
}

.desk-grid {
  display: grid;
  grid-template-columns: 320px minmax(0, 1fr) 320px;
  gap: 18px;
  align-items: start;
}

.left-rail,
.right-rail,
.center-stage {
  display: grid;
  gap: 18px;
}

.panel {
  border-radius: 24px;
  padding: 18px;
}

.stage-panel {
  padding: 20px;
}

.panel-head {
  display: flex;
  align-items: start;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 16px;
}

.badge {
  padding: 6px 10px;
  border-radius: 999px;
  background: var(--accent-soft);
  color: var(--accent);
}

.action-stack-panel .action-details {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.action-stack-panel details {
  border-radius: 18px;
  border: 1px solid rgba(22, 50, 41, 0.12);
  background: rgba(255, 255, 255, 0.92);
  padding: 12px 14px;
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.5);
}

.action-stack-panel summary {
  font-weight: 600;
  cursor: pointer;
  list-style: none;
  margin-bottom: 8px;
  display: inline-block;
  color: var(--ink);
}

.action-stack-panel summary::-webkit-details-marker,
.action-stack-panel summary::marker {
  display: none;
}

.detail-body {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.detail-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.detail-divider {
  border-top: 1px solid rgba(22, 50, 41, 0.12);
  margin: 14px 0;
}

.planner-section {
  border-radius: 14px;
  border: 1px solid rgba(22, 50, 41, 0.08);
  background: rgba(255, 255, 255, 0.92);
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.queue-list,
.version-list,
.feed-list,
.ledger-list,
.spotlight-list {
  display: grid;
  gap: 12px;
}

.queue-card,
.version-item,
.feed-item,
.ledger-item,
.bill-row,
.plan-row,
.spotlight-row {
  border-radius: 18px;
  padding: 14px;
  background: rgba(255, 255, 255, 0.72);
  border: 1px solid rgba(22, 50, 41, 0.08);
}

.queue-card {
  display: flex;
  justify-content: space-between;
  gap: 12px;
}

.queue-card.warning {
  border-color: rgba(201, 107, 44, 0.25);
}

.queue-card.critical {
  border-color: rgba(167, 63, 46, 0.28);
}

.queue-card span {
  font-size: 0.76rem;
  color: var(--muted);
}

.version-form,
.grid-two,
.row-actions,
.planning-columns,
.autopilot-grid,
.week-grid,
.filters-row,
.chip-row {
  display: grid;
  gap: 12px;
}

.grid-two,
.planning-columns,
.autopilot-grid {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.autopilot-grid {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}

.filters-row {
  grid-template-columns: 1.6fr 1fr 1fr;
  margin-bottom: 16px;
}

.filter-group,
.ledger-tags,
.ledger-actions,
.row-actions,
.chip-row {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}

.tag-btn.active,
.pill.good,
.pill.warn,
.pill.bad {
  color: white;
}

.tag-btn.active,
.pill.good {
  background: var(--accent);
}

.pill.warn {
  background: var(--warn);
}

.pill.bad {
  background: var(--danger);
}

.pill.muted {
  background: rgba(22, 50, 41, 0.08);
  color: var(--muted);
}

.week-grid {
  grid-template-columns: repeat(4, minmax(0, 1fr));
}

.week-card {
  border-radius: 20px;
  padding: 16px;
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.88), rgba(248, 239, 224, 0.72));
  border: 1px solid rgba(22, 50, 41, 0.08);
}

.week-head,
.spotlight-title,
.plan-title,
.ledger-main {
  display: flex;
  justify-content: space-between;
  gap: 12px;
}

.bar-stack,
.spotlight-meter,
.plan-meter {
  position: relative;
  height: 12px;
  margin: 12px 0;
  border-radius: 999px;
  overflow: hidden;
  background: rgba(22, 50, 41, 0.08);
}

.bar,
.spotlight-fill,
.plan-fill {
  position: absolute;
  inset: 0 auto 0 0;
  border-radius: inherit;
}

.bar.income {
  background: rgba(31, 122, 90, 0.75);
}

.bar.expense {
  background: rgba(201, 107, 44, 0.72);
  top: 6px;
  height: 6px;
}

.spotlight-fill,
.plan-fill {
  background: linear-gradient(90deg, rgba(31, 122, 90, 0.78), rgba(247, 199, 125, 0.82));
}

.ledger-item {
  display: grid;
  gap: 10px;
}

.ledger-amount {
  font-size: 1rem;
}

.version-item,
.feed-item,
.bill-row {
  display: flex;
  justify-content: space-between;
  gap: 12px;
}

.toggle-box {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 12px;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.88);
  border: 1px solid rgba(22, 50, 41, 0.12);
}

.slider-row {
  display: grid;
  gap: 8px;
  margin-top: 10px;
}

.hint-box {
  padding: 12px 14px;
  border-radius: 16px;
  background: rgba(31, 122, 90, 0.08);
  color: var(--muted);
}

.tone-good {
  color: var(--accent);
}

.tone-bad {
  color: var(--danger);
}

.tone-neutral {
  color: #355d6d;
}

.mt-3 {
  margin-top: 12px;
}

.mt-4 {
  margin-top: 16px;
}

@media (max-width: 1260px) {
  .desk-grid {
    grid-template-columns: 280px minmax(0, 1fr);
  }

  .right-rail {
    grid-column: 1 / -1;
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 920px) {
  .budget-shell {
    padding: 18px;
  }

  .desk-grid,
  .scene-strip,
  .week-grid,
  .planning-columns,
  .autopilot-grid,
  .right-rail,
  .filters-row,
  .grid-two,
  .hero-stats {
    grid-template-columns: 1fr;
  }
}
</style>
