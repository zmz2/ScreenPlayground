<template>
  <section class="wealth-shell">
    <header class="wealth-hero">
      <div>
        <p class="eyebrow">Net Worth Change</p>
        <h1>Net Worth View</h1>
      </div>
      <button class="hero-btn" data-testid="budget-back-home" @click="router.push('/apps/budget')">Back to Budget</button>
    </header>

    <section class="wealth-grid">
      <article class="wealth-card metric-card">
        <span>Total Assets</span>
        <strong data-testid="budget-total-assets">¥{{ totalAssets.toFixed(0) }}</strong>
        <small>Cash and savings accounts are linked with homepage transfers.</small>
      </article>
      <article class="wealth-card metric-card">
        <span>Total Liabilities</span>
        <strong>¥{{ totalLiabilities.toFixed(0) }}</strong>
        <small>This will decrease after paying bills.</small>
      </article>
      <article class="wealth-card metric-card">
        <span>Net Worth</span>
        <strong :class="store.netWorth >= 0 ? 'tone-good' : 'tone-bad'">¥{{ store.netWorth.toFixed(0) }}</strong>
        <small>{{ store.scenario.persona }} · {{ store.scenario.reviewDayLabel }}</small>
      </article>
    </section>

    <section class="wealth-board">
      <article class="wealth-card form-card">
        <div class="card-head">
          <div>
            <p class="eyebrow">Asset Entry</p>
            <h2>Add New Asset</h2>
          </div>
          <span>Will immediately increase net worth</span>
        </div>
        <input v-model="assetForm.name" data-testid="budget-asset-name" placeholder="Asset Name">
        <input
          v-model.number="assetForm.value"
          class="mt-3"
          data-testid="budget-asset-value"
          min="0"
          placeholder="Asset Amount"
          type="number"
        >
        <button class="hero-btn mt-3" data-testid="budget-add-asset" :disabled="!assetForm.name.trim() || Number(assetForm.value || 0) <= 0" @click="handleAddAsset">Add Asset</button>
      </article>

      <article class="wealth-card form-card alt">
        <div class="card-head">
          <div>
            <p class="eyebrow">Liability Entry</p>
            <h2>Add New Liability</h2>
          </div>
          <span>Will immediately decrease net worth</span>
        </div>
        <input v-model="liabilityForm.name" data-testid="budget-liability-name" placeholder="Liability Name">
        <input
          v-model.number="liabilityForm.value"
          class="mt-3"
          data-testid="budget-liability-value"
          min="0"
          placeholder="Liability Amount"
          type="number"
        >
        <button class="ghost-btn mt-3" data-testid="budget-add-liability" :disabled="!liabilityForm.name.trim() || Number(liabilityForm.value || 0) <= 0" @click="handleAddLiability">Add Liability</button>
      </article>

      <article class="wealth-card list-card">
        <div class="card-head">
          <div>
            <p class="eyebrow">Asset List</p>
            <h2>Asset Composition</h2>
          </div>
          <span>{{ store.assets.length }} items</span>
        </div>
        <div class="list-panel">
          <article v-for="item in store.assets" :key="item.id" class="list-row">
            <span>{{ item.name }}</span>
            <strong>¥{{ Number(item.value || 0).toFixed(0) }}</strong>
          </article>
        </div>
      </article>

      <article class="wealth-card list-card">
        <div class="card-head">
          <div>
            <p class="eyebrow">Liability List</p>
            <h2>Liability Composition</h2>
          </div>
          <span>{{ store.liabilities.length }} items</span>
        </div>
        <div class="list-panel">
          <article v-for="item in store.liabilities" :key="item.id" class="list-row">
            <span>{{ item.name }}</span>
            <strong>¥{{ Number(item.value || 0).toFixed(0) }}</strong>
          </article>
        </div>
      </article>
    </section>

    <article class="wealth-card snapshot-card">
      <div class="card-head">
        <div>
          <p class="eyebrow">Net Worth Archive</p>
          <h2>Net Worth Archive</h2>
        </div>
        <div class="snapshot-actions">
          <button class="hero-btn" data-testid="budget-capture-networth" @click="store.captureNetWorthSnapshot()">Record Snapshot</button>
          <button class="ghost-btn" data-testid="budget-export-weekly-snapshot" @click="store.exportWeeklySnapshot()">Export Weekly Snapshot</button>
        </div>
      </div>
      <div class="snapshot-list">
        <article v-for="item in store.netWorthSnapshots.slice(0, 10)" :key="item.id" class="snapshot-row">
          <div>
            <strong>{{ formatTime(item.at) }}</strong>
            <p>Assets ¥{{ item.assets.toFixed(0) }} · Liabilities ¥{{ item.liabilities.toFixed(0) }}</p>
          </div>
          <span :class="item.netWorth >= 0 ? 'tone-good' : 'tone-bad'">¥{{ item.netWorth.toFixed(0) }}</span>
        </article>
        <div v-if="store.netWorthSnapshots.length === 0" class="empty-box">No snapshot records yet. Record a net worth anchor first to track trends later.</div>
      </div>
    </article>

    <article class="wealth-card savings-card">
      <div class="card-head">
        <div>
          <p class="eyebrow">Savings Plan</p>
          <h2>Savings Goal & Buckets</h2>
        </div>
        <span>Set target and allocate ratios</span>
      </div>
      <div class="savings-form">
        <input v-model.number="savingsGoalForm.value" data-testid="budget-savings-goal-input" min="0" placeholder="Savings Goal Amount" type="number">
        <button class="hero-btn" data-testid="budget-set-savings-goal" :disabled="Number(savingsGoalForm.value || 0) <= 0" @click="store.setSavingsGoal(savingsGoalForm.value)">Set Savings Goal</button>
      </div>
      <div class="bucket-grid">
        <label class="bucket-field">
          <span>Emergency (%)</span>
          <input v-model.number="bucketForm.emergency" data-testid="budget-bucket-emergency" max="100" min="0" type="number">
        </label>
        <label class="bucket-field">
          <span>Invest (%)</span>
          <input v-model.number="bucketForm.invest" data-testid="budget-bucket-invest" max="100" min="0" type="number">
        </label>
        <label class="bucket-field">
          <span>Lifestyle (%)</span>
          <input v-model.number="bucketForm.lifestyle" data-testid="budget-bucket-lifestyle" max="100" min="0" type="number">
        </label>
      </div>
      <button class="ghost-btn mt-3" data-testid="budget-apply-saving-buckets" :disabled="bucketTotal !== 100" @click="store.applySavingBuckets({ emergency: bucketForm.emergency, invest: bucketForm.invest, lifestyle: bucketForm.lifestyle })">Apply Saving Buckets (Total: {{ bucketTotal }}%)</button>
    </article>
  </section>
</template>

<script setup>
  import { computed, onMounted, reactive, ref } from 'vue'
  import { useRouter } from 'vue-router'
  import { useBudgetStore } from '@/apps/budget/stores/budget'

  const router = useRouter()
  const store = useBudgetStore()

  const assetDrafts = [
    { name: 'Emergency Fund', value: 3000 },
    { name: 'Travel Fund', value: 5200 },
    { name: 'Year-end Bonus Pending', value: 8800 },
  ]
  const liabilityDrafts = [
    { name: 'Credit Card Balance', value: 860 },
    { name: 'Appliance Installment', value: 1500 },
    { name: 'Education Loan', value: 2400 },
  ]

  const assetDraftCursor = ref(0)
  const liabilityDraftCursor = ref(0)
  const assetForm = reactive({ ...assetDrafts[0] })
  const liabilityForm = reactive({ ...liabilityDrafts[0] })
  const savingsGoalForm = reactive({ value: 2000 })
  const bucketForm = reactive({ emergency: 50, invest: 30, lifestyle: 20 })

  const bucketTotal = computed(() =>
    Number(bucketForm.emergency || 0) + Number(bucketForm.invest || 0) + Number(bucketForm.lifestyle || 0),
  )

  onMounted(() => {
    store.viewNetWorth()
  })

  const totalAssets = computed(() =>
    store.assets.reduce((sum, item) => sum + Number(item.value || 0), 0),
  )
  const totalLiabilities = computed(() =>
    store.liabilities.reduce((sum, item) => sum + Number(item.value || 0), 0),
  )

  function handleAddAsset () {
    const ok = store.addAsset(assetForm.name, assetForm.value)
    if (!ok) return
    applyAssetDraft(assetDraftCursor.value + 1)
  }

  function handleAddLiability () {
    const ok = store.addLiability(liabilityForm.name, liabilityForm.value)
    if (!ok) return
    applyLiabilityDraft(liabilityDraftCursor.value + 1)
  }

  function applyAssetDraft (nextCursor = assetDraftCursor.value) {
    const index = nextCursor % assetDrafts.length
    const draft = assetDrafts[index]
    assetDraftCursor.value = index
    assetForm.name = draft.name
    assetForm.value = draft.value
  }

  function applyLiabilityDraft (nextCursor = liabilityDraftCursor.value) {
    const index = nextCursor % liabilityDrafts.length
    const draft = liabilityDrafts[index]
    liabilityDraftCursor.value = index
    liabilityForm.name = draft.name
    liabilityForm.value = draft.value
  }

  function formatTime (ts) {
    const d = new Date(ts)
    return `${d.getMonth() + 1}/${d.getDate()} ${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')}`
  }
</script>

<style scoped>
.wealth-shell {
  min-height: 100vh;
  padding: 28px;
  background: linear-gradient(180deg, #f4f7fb 0%, #e8eef5 100%);
  color: #13263d;
}

.wealth-hero,
.wealth-card {
  background: rgba(255, 255, 255, 0.92);
  border: 1px solid rgba(19, 38, 61, 0.1);
  box-shadow: 0 18px 38px rgba(19, 38, 61, 0.08);
}

.wealth-hero {
  display: flex;
  align-items: end;
  justify-content: space-between;
  gap: 16px;
  padding: 24px;
  border-radius: 24px;
}

.wealth-hero h1,
.card-head h2 {
  margin: 0;
  font-family: Georgia, 'Times New Roman', serif;
}

.eyebrow {
  margin: 0 0 8px;
  font-size: 0.76rem;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  color: #607086;
}

.wealth-grid,
.wealth-board {
  display: grid;
  gap: 16px;
  margin-top: 18px;
}

.wealth-grid {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}

.wealth-board {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.wealth-card {
  border-radius: 22px;
  padding: 18px;
  border-top: 3px solid transparent;
  transition: box-shadow 0.25s ease, transform 0.25s ease, border-color 0.25s ease;
}

.wealth-card:hover {
  box-shadow: 0 12px 32px rgba(19, 38, 61, 0.16);
  transform: translateY(-3px);
  border-top-color: #305f8f;
}

.metric-card strong,
.list-row strong,
.snapshot-row span {
  display: block;
  margin-top: 10px;
  font-size: 2rem;
  font-family: 'SFMono-Regular', Menlo, monospace;
  letter-spacing: -0.02em;
  line-height: 1.1;
}

.card-head {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 14px;
}

.hero-btn,
.ghost-btn {
  border: none;
  border-radius: 14px;
  padding: 12px 16px;
  cursor: pointer;
  min-height: 44px;
  transition: all 0.2s ease;
}

.hero-btn {
  background: #305f8f;
  color: white;
}

.hero-btn:hover {
  background: #3d6fa3;
  box-shadow: 0 4px 16px rgba(48, 95, 143, 0.25);
  transform: translateY(-1px);
}

.hero-btn:active {
  transform: scale(0.97);
}

.hero-btn:focus-visible {
  outline: 2px solid #305f8f;
  outline-offset: 2px;
  box-shadow: 0 0 0 4px rgba(48, 95, 143, 0.2);
}

.ghost-btn {
  background: rgba(48, 95, 143, 0.12);
  color: #305f8f;
}

.ghost-btn:hover {
  background: rgba(48, 95, 143, 0.2);
  box-shadow: 0 4px 12px rgba(48, 95, 143, 0.12);
  transform: translateY(-1px);
}

.ghost-btn:active {
  transform: scale(0.97);
}

.ghost-btn:focus-visible {
  outline: 2px solid #305f8f;
  outline-offset: 2px;
  box-shadow: 0 0 0 4px rgba(48, 95, 143, 0.15);
}

input {
  width: 100%;
  border-radius: 14px;
  padding: 12px 14px;
  border: 1px solid rgba(19, 38, 61, 0.12);
  background: rgba(248, 251, 255, 0.94);
}

.list-panel,
.snapshot-list {
  display: grid;
  gap: 12px;
}

.list-row,
.snapshot-row {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  padding: 14px;
  border-radius: 18px;
  background: rgba(248, 251, 255, 0.9);
  border: 1px solid rgba(19, 38, 61, 0.08);
}

.snapshot-card {
  margin-top: 18px;
}

.empty-box {
  padding: 14px;
  border-radius: 18px;
  background: rgba(48, 95, 143, 0.08);
  color: #607086;
}

.tone-good {
  color: #1d6a53;
}

.tone-bad {
  color: #a3422f;
}

.mt-3 {
  margin-top: 12px;
}

.snapshot-actions {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}

.savings-card {
  margin-top: 18px;
}

.savings-form {
  display: grid;
  grid-template-columns: 1fr auto;
  gap: 12px;
  margin-top: 12px;
}

.bucket-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
  margin-top: 14px;
}

.bucket-field {
  display: grid;
  gap: 6px;
  font-size: 0.8rem;
  color: #607086;
}

.bucket-field input {
  width: 100%;
}

@media (max-width: 920px) {
  .wealth-shell {
    padding: 18px;
  }

  .wealth-hero,
  .wealth-grid,
  .wealth-board {
    grid-template-columns: 1fr;
    display: grid;
  }
}
</style>
