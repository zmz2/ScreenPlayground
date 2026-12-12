import { computed, onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useBudgetStore } from '@/apps/budget/stores/budget'
import { eventBus } from '@/shared/controller'

const SCENE_TABS = [
  {
    id: 'overview',
    label: 'Overview',
    note: 'Record income/expense and monthly focus',
    path: '/apps/budget',
    role: 'Complete entry first, then decide next budget action.',
  },
  {
    id: 'ledger',
    label: 'Ledger',
    note: 'Filter, paginate, review each entry',
    path: '/apps/budget/ledger',
    role: 'Focus on checking records, handle anomalies and classification issues.',
  },
  {
    id: 'planning',
    label: 'Budget',
    note: 'Allocate budget and bill scheduling',
    path: '/apps/budget/planning',
    role: 'Budget allocation, transfer, and bill processing on separate page.',
  },
  {
    id: 'autopilot',
    label: 'Automation',
    note: 'Suggestions, subscriptions, savings ratio',
    path: '/apps/budget/autopilot',
    role: 'Let system handle repetitive tasks, human only confirms.',
  },
]
const QUEUE_STAGE_MAP = {
  critical: 'ledger',
  warning: 'planning',
  calm: 'overview',
}

const TYPE_OPTIONS = [
  { label: 'Expense', value: 'expense' },
  { label: 'Income', value: 'income' },
]

const CATEGORY_OPTIONS = ['Dining', 'Transit', 'Learning', 'Fun', 'Home', 'Part-time', 'Salary', 'Other']

const ACCOUNT_OPTIONS = [
  { label: 'Cash', value: 'cash' },
  { label: 'Bank Card', value: 'card' },
  { label: 'Savings', value: 'savings' },
]

const SORT_OPTIONS = [
  { title: 'Recent', value: 'recent' },
  { title: 'Amount', value: 'amount' },
]

const CATEGORY_ID_MAP = {
  'Dining': 'dining',
  'Transit': 'transit',
  'Learning': 'learning',
  'Fun': 'fun',
  'Home': 'home',
  'Other': 'other',
  'Salary': 'salary',
  'Part-time': 'parttime',
}

const QUICK_DRAFTS = [
  { type: 'expense', note: 'Morning coffee', amount: 18, category: 'Dining' },
  { type: 'expense', note: 'Subway commute', amount: 8, category: 'Transit' },
  { type: 'expense', note: 'Cloud storage renewal', amount: 25, category: 'Learning' },
  { type: 'income', note: 'Part-time income', amount: 200, category: 'Part-time' },
]

const ENTRY_DRAFTS = [
  { type: 'expense', amount: 58, category: 'Dining', note: 'Weekday lunch', recurring: false },
  { type: 'expense', amount: 36, category: 'Transit', note: 'Taxi return', recurring: false },
  { type: 'income', amount: 220, category: 'Part-time', note: 'Weekend part-time income', recurring: false },
]

export function useBudgetWorkspace () {
  const router = useRouter()
  const store = useBudgetStore()

  let payBillTimer = null
  let assignEnvTimer = null
  let moveEnvTimer = null
  let saveVerTimer = null
  let suggestTimer = null

  const quickDraftCursor = ref(0)
  const entryDraftCursor = ref(0)
  const suggestEntryId = ref('')
  const lastSuggestion = ref(null)
  const noteSuggestions = ref([])
  const versionForm = reactive({
    label: 'Monthly Archive',
    note: 'Record current ledger state for month-end comparison.',
  })
  const quickForm = reactive({ ...QUICK_DRAFTS[0] })
  const entryForm = reactive({ ...ENTRY_DRAFTS[0] })
  const transferForm = reactive({ from: 'cash', to: 'savings', amount: 0 })
  const envelopeForm = reactive({ category: 'Dining', amount: 0 })
  const moveForm = reactive({ fromCategory: 'Dining', toCategory: 'Transit', amount: 0 })
  const billForm = reactive({ name: '', amount: 0, dueDay: 15 })
  const bucket = reactive({
    emergency: store.savingBucketRatio.emergency,
    invest: store.savingBucketRatio.invest,
    lifestyle: store.savingBucketRatio.lifestyle,
  })

  onMounted(async () => {
    if (store.entries.length === 0) {
      await store.loadLedger()
    }
    bucket.emergency = store.savingBucketRatio.emergency
    bucket.invest = store.savingBucketRatio.invest
    bucket.lifestyle = store.savingBucketRatio.lifestyle
    // Emit event when initial data is ready
    eventBus.emit('apps:budget:initial_data_ready', {
      monthDelta: store.monthDelta,
      remainingBudget: store.remainingBudget,
    })
  })

  const heroStats = computed(() => ([
    {
      label: 'Monthly Net Flow',
      value: `¥${store.monthDelta.toFixed(0)}`,
      note: store.monthDelta >= 0 ? 'Still room to carry over' : 'Need to tighten expenses immediately',
      tone: store.monthDelta >= 0 ? 'tone-good' : 'tone-bad',
    },
    {
      label: 'Remaining Total Budget',
      value: `¥${store.remainingBudget.toFixed(0)}`,
      note: store.remainingBudget >= 0 ? 'Hold this number first' : 'Already in over-budget zone',
      tone: store.remainingBudget >= 0 ? 'tone-good' : 'tone-bad',
    },
    {
      label: 'Next Bill',
      value: store.nextDueBill ? `${store.nextDueBill.name} · Day ${store.nextDueBill.dueDay}` : 'No pending bills',
      note: store.nextDueBill ? `Amount ¥${Number(store.nextDueBill.amount || 0).toFixed(0)}` : 'Can focus on savings goals',
      tone: 'tone-neutral',
    },
    {
      label: 'Net Worth',
      value: `¥${store.netWorth.toFixed(0)}`,
      note: `${store.scenario.persona} · ${store.scenario.reviewDayLabel}`,
      tone: store.netWorth >= 0 ? 'tone-good' : 'tone-bad',
    },
  ]))

  const envelopeSpotlight = computed(() => store.envelopeRows.slice(0, 4))
  const entryOptions = computed(() =>
    store.entries.slice(0, 20).map(item => ({
      id: item.id,
      title: `${item.note || 'No note'} · ${item.category} · ${item.amount}`,
    })),
  )
  const primaryQueueItem = computed(() => store.decisionQueue[0] || null)
  function sceneDescriptor (sceneId) {
    const scene = SCENE_TABS.find(item => item.id === sceneId)
    return scene?.role || ''
  }
  function goToQueueScene () {
    const severity = primaryQueueItem.value?.severity
    const targetId = QUEUE_STAGE_MAP[severity] || 'ledger'
    openScene(targetId)
  }
  const weekScale = computed(() => {
    const list = store.monthlyFlow.flatMap(item => [item.income, item.expense])
    return Math.max(...list, 1)
  })
  const canSubmitEntry = computed(() => Number(entryForm.amount || 0) > 0)
  const canTransfer = computed(() => {
    const amount = Number(transferForm.amount || 0)
    return transferForm.from && transferForm.to && transferForm.from !== transferForm.to && amount > 0
  })
  const canMoveEnvelope = computed(() => {
    const amount = Number(moveForm.amount || 0)
    return moveForm.fromCategory && moveForm.toCategory && moveForm.fromCategory !== moveForm.toCategory && amount > 0
  })
  const canAddBill = computed(() => String(billForm.name || '').trim() && Number(billForm.amount || 0) > 0)
  const bucketTotal = computed(() => Number(bucket.emergency || 0) + Number(bucket.invest || 0) + Number(bucket.lifestyle || 0))
  const accountSummary = computed(() => `Cash ¥${Number(store.accountBalances.cash || 0).toFixed(0)} / Savings ¥${Number(store.accountBalances.savings || 0).toFixed(0)}`)

  function goTo (path = '/apps/budget') {
    router.push(path)
  }

  function openScene (sceneId = 'overview') {
    const target = SCENE_TABS.find(item => item.id === sceneId)
    if (target) {
      goTo(target.path)
    }
  }

  function categoryTestId (category) {
    return CATEGORY_ID_MAP[category] || category
  }

  function severityLabel (severity) {
    if (severity === 'critical') {
      return 'Focus'
    }
    if (severity === 'warning') {
      return 'Check soon'
    }
    return 'Can wait'
  }

  function barStyle (value) {
    return {
      width: `${Math.max(10, Math.round((Number(value || 0) / weekScale.value) * 100))}%`,
    }
  }

  function saveVersion () {
    if (saveVerTimer) {
      return
    }
    saveVerTimer = setTimeout(() => {
      saveVerTimer = null
    }, 500)
    store.recordLedgerVersion(versionForm.label, versionForm.note, 'manual')
  }

  async function handleSubmitEntry () {
    const result = await store.addEntry({ ...entryForm, confirmed: store.largeExpenseArmed })
    if (!result?.ok) {
      return
    }
    applyEntryDraft(entryDraftCursor.value + 1)
  }

  async function handleQuickAdd () {
    const result = await store.quickAddEntry({
      type: quickForm.type || 'expense',
      amount: quickForm.amount,
      category: quickForm.category,
      note: quickForm.note,
      confirmed: true,
    })
    if (!result?.ok) {
      return
    }
    applyQuickDraft(quickDraftCursor.value + 1)
  }

  async function handleTransfer () {
    const result = await store.createTransfer(transferForm)
    if (!result?.ok) {
      return
    }
    transferForm.amount = 0
  }

  async function handleAddBill () {
    const result = await store.addBillPlan(billForm)
    if (!result?.ok) {
      return
    }
    billForm.name = ''
    billForm.amount = 0
  }

  function handleAssignEnvelope () {
    if (assignEnvTimer) {
      return
    }
    assignEnvTimer = setTimeout(() => {
      assignEnvTimer = null
    }, 500)
    const ok = store.assignEnvelope(envelopeForm.category, envelopeForm.amount)
    if (!ok) {
      store.validationMessage = 'Please enter valid category and amount.'
      return
    }
    envelopeForm.amount = 0
  }

  function handleMoveEnvelope () {
    if (moveEnvTimer) {
      return
    }
    moveEnvTimer = setTimeout(() => {
      moveEnvTimer = null
    }, 500)
    const ok = store.moveEnvelope(moveForm.fromCategory, moveForm.toCategory, moveForm.amount)
    if (!ok) {
      store.validationMessage = 'Move failed: Insufficient balance in source category or invalid input.'
      return
    }
    moveForm.amount = 0
  }

  function handleShowCategorySuggestion () {
    if (suggestTimer) {
      return
    }
    suggestTimer = setTimeout(() => {
      suggestTimer = null
    }, 500)
    const suggestion = store.showCategorySuggestion(suggestEntryId.value)
    if (!suggestion) {
      return
    }
    lastSuggestion.value = suggestion
    store.confirmCategorySuggestion(suggestion.entryId, suggestion.suggestedCategory)
  }

  function handlePayNextBill () {
    if (payBillTimer) {
      return
    }
    payBillTimer = setTimeout(() => {
      payBillTimer = null
    }, 500)
    if (!store.nextDueBill) {
      return
    }
    store.payBill(store.nextDueBill.id, transferForm.to || 'card')
  }

  function applyBucketRatio () {
    const ok = store.applySavingBuckets(bucket)
    if (!ok) {
      store.validationMessage = 'Bucket ratio total must equal 100%. Please adjust.'
      return
    }
    bucket.emergency = store.savingBucketRatio.emergency
    bucket.invest = store.savingBucketRatio.invest
    bucket.lifestyle = store.savingBucketRatio.lifestyle
  }

  function loadNoteSuggestions () {
    noteSuggestions.value = store.viewNoteSuggestions(quickForm.category)
  }

  function applySuggestion (text) {
    quickForm.note = text
    store.acceptNoteSuggestion(text)
  }

  function applyQuickDraft (nextCursor = quickDraftCursor.value) {
    const index = nextCursor % QUICK_DRAFTS.length
    const draft = QUICK_DRAFTS[index]
    quickDraftCursor.value = index
    quickForm.type = draft.type
    quickForm.note = draft.note
    quickForm.amount = draft.amount
    quickForm.category = draft.category
  }

  function applyEntryDraft (nextCursor = entryDraftCursor.value) {
    const index = nextCursor % ENTRY_DRAFTS.length
    const draft = ENTRY_DRAFTS[index]
    entryDraftCursor.value = index
    entryForm.type = draft.type
    entryForm.amount = draft.amount
    entryForm.category = draft.category
    entryForm.note = draft.note
    entryForm.recurring = draft.recurring
  }

  function formatTime (ts) {
    const date = new Date(ts)
    return `${date.getMonth() + 1}/${date.getDate()} ${date.getHours().toString().padStart(2, '0')}:${date
      .getMinutes()
      .toString()
      .padStart(2, '0')}`
  }

  return reactive({
    store,
    sceneTabs: SCENE_TABS,
    sceneDescriptor,
    typeOptions: TYPE_OPTIONS,
    categoryOptions: CATEGORY_OPTIONS,
    accountOptions: ACCOUNT_OPTIONS,
    sortOptions: SORT_OPTIONS,
    suggestEntryId,
    lastSuggestion,
    noteSuggestions,
    versionForm,
    quickForm,
    entryForm,
    transferForm,
    envelopeForm,
    moveForm,
    billForm,
    bucket,
    heroStats,
    envelopeSpotlight,
    entryOptions,
    canSubmitEntry,
    canTransfer,
    canMoveEnvelope,
    canAddBill,
    bucketTotal,
    accountSummary,
    primaryQueueItem,
    goTo,
    goToQueueScene,
    openScene,
    categoryTestId,
    severityLabel,
    barStyle,
    saveVersion,
    handleSubmitEntry,
    handleQuickAdd,
    handleTransfer,
    handleAddBill,
    handleAssignEnvelope,
    handleMoveEnvelope,
    handleShowCategorySuggestion,
    handlePayNextBill,
    applyBucketRatio,
    loadNoteSuggestions,
    applySuggestion,
    formatTime,
  })
}
