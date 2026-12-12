import { defineStore } from 'pinia'
import { createBillPlan, createEntry, createTransfer, fetchLedger } from '@/apps/budget/services/mockApi'
import { eventBus } from '@/shared/controller'
import { createSessionRng, pickByRng, randomInt, shuffleByRng } from '@/shared/utils/sessionRandom'

const sessionRng = createSessionRng()
const DEFAULT_CATEGORY_CAPS = {
  Dining: 900,
  Transport: 400,
  Learning: 700,
  Entertainment: 600,
  Household: 900,
  Other: 500,
}

const BUDGET_CATEGORIES = ['Dining', 'Transport', 'Learning', 'Entertainment', 'Household', 'Other']
const RESTORABLE_KEYS = [
  'entries',
  'transfers',
  'billPlans',
  'accountBalances',
  'filter',
  'categoryFilter',
  'sortBy',
  'monthlyLimit',
  'categoryCaps',
  'savingsGoal',
  'insightViews',
  'budgetAlertCount',
  'rolloverApplied',
  'dailyBudgetLeft',
  'autoCategorizedCount',
  'overdueBillCount',
  'savingBucketRatio',
  'largeExpenseConfirmedCount',
  'weeklySnapshotCount',
  'largeExpenseArmed',
  'recurringPostedCount',
  'debtOutstanding',
  'trendViewedCount',
  'filterHitCount',
  'csvExportCount',
  'quickEntryCount',
  'recentNotePool',
  'noteSuggestionViewCount',
  'noteSuggestionAcceptCount',
  'uncategorizedCount',
  'envelopePlan',
  'envelopeAssignedTotal',
  'envelopeMoveCount',
  'categorySuggestionShownCount',
  'categorySuggestionConfirmCount',
  'subscriptionDetectedCount',
  'subscriptions',
  'assets',
  'liabilities',
  'netWorthSnapshots',
  'netWorthViewCount',
  'scenario',
]

function makeId (prefix = 'split') {
  return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2)}`
}

function cloneValue (value) {
  if (typeof structuredClone === 'function') {
    try {
      return structuredClone(value)
    } catch {
      // fall through
    }
  }
  return JSON.parse(JSON.stringify(value))
}

function toText (value = '', fallback = '') {
  const text = String(value || '').trim()
  return text || fallback
}

function toNumber (value, fallback = 0) {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

function defaultScenario () {
  return {
    id: 'scenario-default',
    householdName: 'Budget Command Center',
    focusGoal: 'Place cash flow, budget limits, and next bill in the same decision surface.',
    openingNote: 'First check how much you can safely spend this month, then decide whether to record new transactions.',
    reviewNote: 'High-risk information should appear before the entry form.',
    monthLabel: 'Current Month Ledger',
    persona: 'Cash Flow First',
    reviewDayLabel: 'Review on the 28th of each month',
  }
}

function cloneRestorableState (state = {}) {
  const snapshot = {}
  for (const key of RESTORABLE_KEYS) {
    snapshot[key] = cloneValue(state[key])
  }
  return snapshot
}

function applyRestorableState (store, snapshot = {}) {
  for (const key of RESTORABLE_KEYS) {
    if (Object.prototype.hasOwnProperty.call(snapshot, key)) {
      store[key] = cloneValue(snapshot[key])
    }
  }
}

export const useBudgetStore = defineStore('budget-app', {
  state: () => ({
    entries: [],
    transfers: [],
    billPlans: [],
    accountBalances: {
      cash: 0,
      card: 0,
      savings: 0,
    },
    filter: 'all',
    categoryFilter: 'all',
    sortBy: 'recent',
    monthlyLimit: 5000,
    categoryCaps: { ...DEFAULT_CATEGORY_CAPS },
    savingsGoal: 1500,
    loading: false,
    submitting: false,
    error: '',
    validationMessage: '',
    insightViews: 0,
    budgetAlertCount: 0,
    rolloverApplied: false,
    dailyBudgetLeft: 0,
    autoCategorizedCount: 0,
    overdueBillCount: 0,
    savingBucketRatio: {
      emergency: 40,
      invest: 35,
      lifestyle: 25,
    },
    largeExpenseConfirmedCount: 0,
    weeklySnapshotCount: 0,
    largeExpenseArmed: false,
    recurringPostedCount: 0,
    debtOutstanding: 1800,
    trendViewedCount: 0,
    filterHitCount: 0,
    csvExportCount: 0,
    quickEntryCount: 0,
    recentNotePool: [],
    noteSuggestionViewCount: 0,
    noteSuggestionAcceptCount: 0,
    uncategorizedCount: 0,
    envelopePlan: {},
    envelopeAssignedTotal: 0,
    envelopeMoveCount: 0,
    categorySuggestionShownCount: 0,
    categorySuggestionConfirmCount: 0,
    subscriptionDetectedCount: 0,
    subscriptions: [],
    assets: [],
    liabilities: [],
    netWorthSnapshots: [],
    netWorthViewCount: 0,
    scenario: defaultScenario(),
    ledgerVersions: [],
    activityLog: [],
    restoredVersionCount: 0,
  }),
  getters: {
    totalIncome: state =>
      state.entries
        .filter(entry => entry.type === 'income')
        .reduce((sum, entry) => sum + Number(entry.amount || 0), 0),
    totalExpense: state =>
      state.entries
        .filter(entry => entry.type === 'expense')
        .reduce((sum, entry) => sum + Number(entry.amount || 0), 0),
    balance () {
      return this.totalIncome - this.totalExpense
    },
    expenseByCategory: state =>
      state.entries
        .filter(entry => entry.type === 'expense')
        .reduce((acc, entry) => {
          acc[entry.category] = (acc[entry.category] || 0) + Number(entry.amount || 0)
          return acc
        }, {}),
    filteredEntries: state => {
      const base = state.entries.filter(entry => {
        const matchType = state.filter === 'all' || entry.type === state.filter
        const matchCategory = state.categoryFilter === 'all' || entry.category === state.categoryFilter
        return matchType && matchCategory
      })
      if (state.sortBy === 'amount') {
        return [...base].sort((a, b) => Number(b.amount || 0) - Number(a.amount || 0))
      }
      if (state.sortBy === 'recent') {
        return [...base].sort((a, b) => Number(b.createdAt || 0) - Number(a.createdAt || 0))
      }
      return base
    },
    plannedBillsDueCount: state => state.billPlans.filter(item => !item.paid).length,
    splitEntryCount: state => state.entries.reduce((sum, item) => sum + (item.splitChildren?.length || 0), 0),
    anomalyCount: state => state.entries.filter(item => item.anomaly).length,
    monthDelta () {
      return this.totalIncome - this.totalExpense
    },
    overBudgetCategories () {
      return Object.entries(this.categoryCaps)
        .filter(([category, cap]) => Number(cap || 0) > 0 && Number(this.expenseByCategory[category] || 0) > Number(cap || 0))
        .map(([category]) => category)
    },
    netWorth (state) {
      const assets = state.assets.reduce((sum, item) => sum + Number(item.value || 0), 0)
      const liabilities = state.liabilities.reduce((sum, item) => sum + Number(item.value || 0), 0)
      return assets - liabilities
    },
    remainingBudget () {
      // Remaining budget = total budget + this month's net flow (income - expenses)
      return Number(this.monthlyLimit || 0) + this.monthDelta
    },
    nextDueBill (state) {
      return [...state.billPlans]
        .filter(item => !item.paid)
        .sort((a, b) => Number(a.dueDay || 0) - Number(b.dueDay || 0))[0] || null
    },
    overdueBills (state) {
      const today = new Date().getDate()
      return state.billPlans.filter(item => !item.paid && Number(item.dueDay || 0) < today)
    },
    envelopeRows (state) {
      const categories = new Set([
        ...BUDGET_CATEGORIES,
        ...Object.keys(state.envelopePlan || {}),
        ...Object.keys(this.expenseByCategory || {}),
      ])
      return Array.from(categories)
        .map(category => {
          const assigned = Number(state.envelopePlan[category]?.assigned || 0)
          const spent = Number(state.envelopePlan[category]?.spent || this.expenseByCategory[category] || 0)
          const available = Number(state.envelopePlan[category]?.available ?? (assigned - spent))
          const cap = Number(state.categoryCaps[category] || 0)
          const burn = assigned > 0 ? Math.round((spent / assigned) * 100) : 0
          return { category, assigned, spent, available, cap, burn }
        })
        .filter(row => row.assigned > 0 || row.spent > 0 || row.cap > 0)
        .sort((a, b) => b.spent - a.spent)
    },
    decisionQueue () {
      const queue = []
      if (this.remainingBudget < 0) {
        queue.push({
          id: 'remaining-negative',
          severity: 'critical',
          title: 'Monthly budget exceeded',
          detail: `You are ¥${Math.abs(this.remainingBudget).toFixed(0)} over budget. Flexible spending has become the main pressure point.`,
        })
      } else {
        queue.push({
          id: 'remaining-safe',
          severity: this.remainingBudget < this.monthlyLimit * 0.18 ? 'warning' : 'calm',
          title: 'Remaining budget available',
          detail: `You have ¥${this.remainingBudget.toFixed(0)} left this month. Upcoming expenses will focus on ${this.nextDueBill?.name || 'upcoming bills'}.`,
        })
      }
      if (this.overBudgetCategories.length > 0) {
        queue.push({
          id: 'category-overrun',
          severity: 'warning',
          title: 'Category budget exceeded',
          detail: `${this.overBudgetCategories.join(' / ')} has exceeded its limit. Check if you need to reallocate budget.`,
        })
      }
      if (this.overdueBills.length > 0) {
        queue.push({
          id: 'overdue-bills',
          severity: 'critical',
          title: 'Overdue bill reminder',
          detail: `${this.overdueBills.length} unpaid bills have become overdue.`,
        })
      }
      if (this.uncategorizedCount > 0) {
        queue.push({
          id: 'uncategorized',
          severity: 'warning',
          title: 'Entries need categorization',
          detail: `${this.uncategorizedCount} entries are still uncategorized. This will affect budget analysis.`,
        })
      }
      if (this.anomalyCount > 0) {
        queue.push({
          id: 'anomaly',
          severity: 'warning',
          title: 'Anomalous expenses flagged',
          detail: `${this.anomalyCount} expenses have been flagged as anomalous. Go to transactions to review.`,
        })
      }
      return queue.slice(0, 5)
    },
    monthlyFlow (state) {
      const buckets = Array.from({ length: 4 }, (_, index) => ({
        id: `week-${index + 1}`,
        label: `Week ${index + 1}`,
        income: 0,
        expense: 0,
        notes: [],
      }))
      for (const entry of state.entries) {
        const date = new Date(entry.createdAt || Date.now())
        const weekIndex = Math.max(0, Math.min(3, Math.floor((date.getDate() - 1) / 7)))
        const bucket = buckets[weekIndex]
        if (!bucket) {
          continue
        }
        if (entry.type === 'income') {
          bucket.income += Number(entry.amount || 0)
        } else {
          bucket.expense += Number(entry.amount || 0)
        }
        if (entry.note && bucket.notes.length < 2) {
          bucket.notes.push(entry.note)
        }
      }
      return buckets.map(bucket => ({
        ...bucket,
        net: bucket.income - bucket.expense,
      }))
    },
    versionCount (state) {
      return state.ledgerVersions.length
    },
    activityPreview (state) {
      return state.activityLog.slice(0, 8)
    },
  },
  actions: {
    pushActivity (kind = 'note', title = '', detail = '', payload = {}) {
      const entry = {
        id: makeId('activity'),
        kind,
        title: toText(title, 'Ledger updated'),
        detail: toText(detail),
        createdAt: Date.now(),
        payload: cloneValue(payload),
      }
      this.activityLog = [entry, ...this.activityLog].slice(0, 24)
      return entry
    },
    recordLedgerVersion (label = 'Manual ledger version', note = '', source = 'manual', options = {}) {
      const version = {
        id: makeId('version'),
        label: toText(label, 'Manual ledger version'),
        note: toText(note, 'Save current cash flow, budget and net worth state.'),
        source,
        createdAt: Date.now(),
        state: cloneRestorableState(this.$state),
      }
      this.ledgerVersions = [version, ...this.ledgerVersions].slice(0, 10)
      eventBus.emit('apps:budget:save_version', {
        id: version.id,
        source,
        count: this.ledgerVersions.length,
      })
      if (!options.silent) {
        this.pushActivity('version', `Recorded ledger version: ${version.label}`, version.note, { source })
      }
      return version
    },
    restoreLedgerVersion (versionId = '') {
      const target = this.ledgerVersions.find(item => item.id === versionId)
      if (!target) {
        return false
      }
      applyRestorableState(this, target.state)
      this.validationMessage = `Restored ledger version "${target.label}".`
      this.restoredVersionCount += 1
      this.recomputeDerivedState()
      this.pushActivity('restore', `Restored ledger version: ${target.label}`, target.note, { source: target.source })
      eventBus.emit('apps:budget:restore_version', {
        id: target.id,
        label: target.label,
        restoredCount: this.restoredVersionCount,
      })
      return true
    },
    syncBalanceAssets () {
      if (!Array.isArray(this.assets) || this.assets.length === 0) {
        return
      }
      this.assets = this.assets.map(item => {
        if (item.name === 'Cash Account') {
          return { ...item, value: Number(this.accountBalances.cash || 0) }
        }
        if (item.name === 'Savings Account') {
          return { ...item, value: Number(this.accountBalances.savings || 0) }
        }
        return item
      })
    },
    syncEnvelopeSpend () {
      const spentMap = this.entries
        .filter(entry => entry.type === 'expense')
        .reduce((acc, entry) => {
          acc[entry.category] = (acc[entry.category] || 0) + Number(entry.amount || 0)
          return acc
        }, {})

      const categories = new Set([
        ...BUDGET_CATEGORIES,
        ...Object.keys(this.categoryCaps || {}),
        ...Object.keys(this.envelopePlan || {}),
        ...Object.keys(spentMap),
      ])

      const nextPlan = {}
      let assignedTotal = 0
      for (const category of categories) {
        const assigned = Number(this.envelopePlan[category]?.assigned || 0)
        const spent = Number(spentMap[category] || 0)
        nextPlan[category] = {
          assigned,
          spent,
          available: assigned - spent,
        }
        assignedTotal += assigned
      }
      this.envelopePlan = nextPlan
      this.envelopeAssignedTotal = assignedTotal
    },
    recomputeDerivedState () {
      this.syncBalanceAssets()
      this.syncEnvelopeSpend()
      this.overdueBillCount = this.overdueBills.length
      this.refreshBudgetAlerts()
    },
    refreshBudgetAlerts () {
      const overMonthly = this.totalExpense > this.monthlyLimit
      const overCategories = this.overBudgetCategories
      const overdueCount = this.overdueBills.length
      const nextCount = Number(overMonthly) + overCategories.length + overdueCount
      this.budgetAlertCount = nextCount
      if (nextCount > 0) {
        eventBus.emit('apps:budget:budget_alert', {
          count: nextCount,
          overMonthly,
          categories: overCategories,
          overdueCount,
        })
      }
    },
    applyLedgerData (data = {}) {
      this.entries = Array.isArray(data.entries) ? data.entries : []
      this.transfers = []
      this.billPlans = Array.isArray(data.billPlans) ? data.billPlans : []
      this.accountBalances = data.accounts || { cash: 0, card: 0, savings: 0 }
      this.filter = 'all'
      this.categoryFilter = 'all'
      this.sortBy = 'recent'
      this.monthlyLimit = Number(data.monthlyLimit || 5000)
      this.categoryCaps = { ...DEFAULT_CATEGORY_CAPS, ...data.categoryCaps }
      this.savingsGoal = Number(data.savingsGoal || 1500)
      this.error = ''
      this.validationMessage = ''
      this.insightViews = 0
      this.budgetAlertCount = 0
      this.rolloverApplied = false
      this.dailyBudgetLeft = 0
      this.autoCategorizedCount = 0
      this.overdueBillCount = 0
      this.savingBucketRatio = {
        emergency: 40,
        invest: 35,
        lifestyle: 25,
      }
      this.largeExpenseConfirmedCount = 0
      this.weeklySnapshotCount = 0
      this.largeExpenseArmed = false
      this.recurringPostedCount = 0
      this.debtOutstanding = (data.liabilities || []).reduce((sum, item) => sum + Number(item.value || 0), 0)
      this.trendViewedCount = 0
      this.filterHitCount = 0
      this.csvExportCount = 0
      this.quickEntryCount = 0
      this.recentNotePool = []
      this.noteSuggestionViewCount = 0
      this.noteSuggestionAcceptCount = 0
      this.uncategorizedCount = this.entries.filter(item => item.category === 'Uncategorized').length
      this.envelopePlan = cloneValue(data.envelopePlan || {})
      this.envelopeAssignedTotal = 0
      this.envelopeMoveCount = 0
      this.categorySuggestionShownCount = 0
      this.categorySuggestionConfirmCount = 0
      this.subscriptionDetectedCount = 0
      this.subscriptions = []
      this.assets = Array.isArray(data.assets) ? data.assets : []
      this.liabilities = Array.isArray(data.liabilities) ? data.liabilities : []
      this.netWorthSnapshots = []
      this.netWorthViewCount = 0
      this.scenario = data.scenario || defaultScenario()
      this.ledgerVersions = []
      this.activityLog = []
      this.restoredVersionCount = 0
      this.recomputeDerivedState()
      this.recordLedgerVersion('Starting ledger', 'Randomly generated new ledger scenario. You can restore this version at any time.', 'seed', { silent: true })
      this.pushActivity('seed', 'Loaded random ledger', `${this.scenario.householdName} · ${this.scenario.focusGoal}`)
    },
    async loadLedger () {
      this.loading = true
      this.error = ''
      try {
        const data = await fetchLedger()
        this.applyLedgerData(data)
      } catch {
        this.error = 'Failed to load ledger. Please try again later.'
      } finally {
        this.loading = false
      }
    },
    async reset () {
      await this.loadLedger()
    },
    async addEntry (payload = {}) {
      const amount = Math.abs(Number(payload.amount || 0))
      if (!amount) {
        this.validationMessage = 'Amount must be greater than 0.'
        eventBus.emit('apps:budget:validation_error', { field: 'amount', reason: 'invalid' })
        return { ok: false, reason: 'invalid_amount' }
      }
      if ((payload.type || 'expense') === 'expense' && amount >= 1000 && !payload.confirmed && !this.largeExpenseArmed) {
        this.validationMessage = 'Large expense requires confirmation before submitting.'
        eventBus.emit('apps:budget:blocked_submit', { action: 'confirm_large_expense' })
        return { ok: false, reason: 'confirm_large_expense' }
      }
      if (this.submitting) {
        return { ok: false, reason: 'submitting' }
      }
      this.submitting = true
      this.validationMessage = ''
      try {
        const normalized = { ...payload }
        if (!normalized.category) {
          normalized.category = 'Uncategorized'
          this.uncategorizedCount += 1
        } else if (normalized.category === 'Other' && normalized.type !== 'income') {
          normalized.category = this.autoCategorizeByNote(normalized.note || '')
        }
        const entry = await createEntry(normalized)
        this.entries.unshift(entry)
        this.largeExpenseArmed = false
        this.pushActivity(
          'entry',
          normalized.type === 'income' ? 'New income entry' : 'New expense entry',
          `${entry.note || 'No note'} · ${entry.category} · ¥${Number(entry.amount || 0).toFixed(0)}`,
          { category: entry.category },
        )
        eventBus.emit(entry.type === 'income' ? 'apps:budget:record_income' : 'apps:budget:record_expense', {
          id: entry.id,
          type: entry.type,
          amount: entry.amount,
          category: entry.category,
          recurring: entry.recurring,
        })
        this.recomputeDerivedState()
        return { ok: true, id: entry.id }
      } catch {
        this.validationMessage = 'Failed to record entry. Please try again later.'
        return { ok: false, reason: 'api_error' }
      } finally {
        this.submitting = false
      }
    },
    async quickAddEntry (payload = {}) {
      const result = await this.addEntry(payload)
      if (!result?.ok) {
        return result
      }
      this.quickEntryCount += 1
      if (payload.note) {
        const note = String(payload.note).trim()
        if (note && !this.recentNotePool.includes(note)) {
          this.recentNotePool = [note, ...this.recentNotePool].slice(0, 8)
        }
      }
      this.pushActivity('quick', 'Completed quick entry', `${payload.note || 'No note'} · ¥${Number(payload.amount || 0).toFixed(0)}`)
      eventBus.emit('apps:budget:quick_add_entry', {
        count: this.quickEntryCount,
        id: result.id,
      })
      return result
    },
    viewNoteSuggestions (category = 'Other') {
      const suggestions = this.recentNotePool.filter(Boolean).slice(0, 5)
      this.noteSuggestionViewCount += 1
      this.pushActivity('note', 'Viewed note suggestions', `${category} category returned ${suggestions.length} suggestions.`)
      eventBus.emit('apps:budget:view_note_suggestion', {
        category,
        count: this.noteSuggestionViewCount,
        size: suggestions.length,
      })
      return suggestions
    },
    acceptNoteSuggestion (text = '') {
      const note = String(text || '').trim()
      if (!note) {
        return false
      }
      this.noteSuggestionAcceptCount += 1
      this.pushActivity('note', 'Accepted note suggestion', note)
      eventBus.emit('apps:budget:accept_note_suggestion', {
        text: note,
        count: this.noteSuggestionAcceptCount,
      })
      return true
    },
    assignEnvelope (category = '', amount = 0) {
      const target = String(category || '').trim()
      const value = Math.max(0, Number(amount) || 0)
      if (!target || !value) {
        eventBus.emit('apps:budget:blocked_submit', {
          action: 'assign_envelope',
          reason: 'invalid_input',
        })
        return false
      }
      const current = Number(this.envelopePlan[target]?.assigned || 0)
      this.envelopePlan = {
        ...this.envelopePlan,
        [target]: {
          assigned: current + value,
          spent: Number(this.expenseByCategory[target] || 0),
          available: current + value - Number(this.expenseByCategory[target] || 0),
        },
      }
      this.syncEnvelopeSpend()
      this.pushActivity('plan', 'Allocated budget envelope', `${target} +¥${value.toFixed(0)}`)
      eventBus.emit('apps:budget:assign_envelope', {
        category: target,
        amount: value,
      })
      return true
    },
    moveEnvelope (fromCategory = '', toCategory = '', amount = 0) {
      const from = String(fromCategory || '').trim()
      const to = String(toCategory || '').trim()
      const value = Math.max(0, Number(amount) || 0)
      if (!from || !to || from === to || !value) {
        eventBus.emit('apps:budget:blocked_submit', {
          action: 'move_envelope',
          reason: 'invalid_input',
        })
        return false
      }
      const fromAssigned = Number(this.envelopePlan[from]?.assigned || 0)
      const toAssigned = Number(this.envelopePlan[to]?.assigned || 0)
      if (fromAssigned < value) {
        eventBus.emit('apps:budget:blocked_submit', {
          action: 'move_envelope',
          reason: 'insufficient_source',
        })
        return false
      }
      this.envelopePlan = {
        ...this.envelopePlan,
        [from]: {
          assigned: fromAssigned - value,
          spent: Number(this.expenseByCategory[from] || 0),
          available: fromAssigned - value - Number(this.expenseByCategory[from] || 0),
        },
        [to]: {
          assigned: toAssigned + value,
          spent: Number(this.expenseByCategory[to] || 0),
          available: toAssigned + value - Number(this.expenseByCategory[to] || 0),
        },
      }
      this.envelopeMoveCount += 1
      this.syncEnvelopeSpend()
      this.pushActivity('plan', 'Moved budget envelope', `${from} -> ${to} · ¥${value.toFixed(0)}`)
      eventBus.emit('apps:budget:move_envelope', {
        fromCategory: from,
        toCategory: to,
        amount: value,
      })
      return true
    },
    showCategorySuggestion (entryId = '') {
      const entry = this.entries.find(item => item.id === entryId)
      if (!entry) {
        return null
      }
      const suggestedCategory = this.autoCategorizeByNote(entry.note || '')
      const suggestion = {
        entryId,
        suggestedCategory,
        confidence: 0.72,
        reason: 'merchant_pattern',
      }
      this.categorySuggestionShownCount += 1
      this.pushActivity('suggest', 'Generated category suggestion', `${entry.note || 'No note'} -> ${suggestedCategory}`)
      eventBus.emit('apps:budget:category_suggestion_shown', suggestion)
      return suggestion
    },
    confirmCategorySuggestion (entryId = '', category = '') {
      const entry = this.entries.find(item => item.id === entryId)
      if (!entry || !category) {
        return false
      }
      const previousCategory = entry.category
      entry.category = category
      if (previousCategory === 'Uncategorized' && category !== 'Uncategorized') {
        this.uncategorizedCount = Math.max(0, this.uncategorizedCount - 1)
      }
      this.categorySuggestionConfirmCount += 1
      this.recomputeDerivedState()
      this.pushActivity('suggest', 'Confirmed category suggestion', `${previousCategory} -> ${category}`)
      eventBus.emit('apps:budget:confirm_category_suggestion', {
        entryId,
        category,
        count: this.categorySuggestionConfirmCount,
      })
      return true
    },
    detectSubscriptions () {
      const recurring = this.entries.filter(item => !!item.recurring)
      this.subscriptions = recurring.map(item => ({
        id: item.id,
        note: item.note || 'Recurring bill',
        amount: Number(item.amount || 0),
      }))
      this.subscriptionDetectedCount = this.subscriptions.length
      this.pushActivity('autopilot', 'Scanned for auto-charges', `Detected ${this.subscriptionDetectedCount} recurring expenses.`)
      eventBus.emit('apps:budget:detect_subscription', {
        count: this.subscriptionDetectedCount,
      })
      return this.subscriptions
    },
    addAsset (name = '', value = 0) {
      const title = String(name || '').trim()
      const amount = Math.max(0, Number(value) || 0)
      if (!title || !amount) {
        return false
      }
      this.assets.push({ id: makeId('asset'), name: title, value: amount })
      this.pushActivity('asset', 'Added asset', `${title} · ¥${amount.toFixed(0)}`)
      return true
    },
    addLiability (name = '', value = 0) {
      const title = String(name || '').trim()
      const amount = Math.max(0, Number(value) || 0)
      if (!title || !amount) {
        return false
      }
      this.liabilities.push({ id: makeId('liability'), name: title, value: amount })
      this.debtOutstanding += amount
      this.pushActivity('liability', 'Added liability', `${title} · ¥${amount.toFixed(0)}`)
      return true
    },
    captureNetWorthSnapshot () {
      const snapshot = {
        id: makeId('nw'),
        at: Date.now(),
        assets: this.assets.reduce((sum, item) => sum + Number(item.value || 0), 0),
        liabilities: this.liabilities.reduce((sum, item) => sum + Number(item.value || 0), 0),
        netWorth: this.netWorth,
      }
      this.netWorthSnapshots.unshift(snapshot)
      this.pushActivity('snapshot', 'Recorded net worth snapshot', `Current net worth ¥${snapshot.netWorth.toFixed(0)}`)
      eventBus.emit('apps:budget:capture_net_worth_snapshot', {
        id: snapshot.id,
        netWorth: snapshot.netWorth,
      })
      return snapshot
    },
    viewNetWorth () {
      this.netWorthViewCount += 1
      eventBus.emit('apps:budget:view_net_worth', {
        count: this.netWorthViewCount,
        netWorth: this.netWorth,
      })
      return this.netWorth
    },
    setFilter (filter = 'all') {
      this.filter = filter
      eventBus.emit('apps:budget:set_filter', { filter })
    },
    setCategoryFilter (category = 'all') {
      this.categoryFilter = category
      eventBus.emit('apps:budget:set_category', { category })
    },
    setSort (sortBy = 'recent') {
      this.sortBy = sortBy
      eventBus.emit('apps:budget:set_sort', { sortBy })
    },
    toggleReviewed (id) {
      const found = this.entries.find(entry => entry.id === id)
      if (!found) {
        return
      }
      found.reviewed = !found.reviewed
      this.pushActivity('review', found.reviewed ? 'Marked as reviewed' : 'Unmarked review', found.note || 'No note')
      eventBus.emit('apps:budget:mark_review', { id, reviewed: found.reviewed })
    },
    removeEntry (id) {
      const index = this.entries.findIndex(item => item.id === id)
      if (index === -1) {
        return
      }
      const [removed] = this.entries.splice(index, 1)
      if (removed?.category === 'Uncategorized') {
        this.uncategorizedCount = Math.max(0, this.uncategorizedCount - 1)
      }
      this.recomputeDerivedState()
      this.pushActivity('entry', 'Deleted entry', `${removed?.note || 'No note'} · ¥${Number(removed?.amount || 0).toFixed(0)}`)
      eventBus.emit('apps:budget:delete_entry', { id, type: removed?.type, amount: removed?.amount })
    },
    setMonthlyLimit (limit) {
      const value = Math.max(0, Number(limit) || 0)
      this.monthlyLimit = value
      this.refreshBudgetAlerts()
      this.pushActivity('limit', 'Adjusted monthly budget', `New total budget is ¥${value.toFixed(0)}`)
      eventBus.emit('apps:budget:set_limit', { limit: value })
    },
    setCategoryCap (category, cap) {
      if (!category) {
        return
      }
      const value = Math.max(0, Number(cap) || 0)
      this.categoryCaps = { ...this.categoryCaps, [category]: value }
      this.refreshBudgetAlerts()
      this.pushActivity('limit', 'Adjusted category cap', `${category} cap changed to ¥${value.toFixed(0)}`)
      eventBus.emit('apps:budget:set_category_cap', { category, cap: value })
    },
    toggleRecurring (id) {
      const entry = this.entries.find(item => item.id === id)
      if (!entry) {
        return
      }
      entry.recurring = !entry.recurring
      this.pushActivity('autopilot', entry.recurring ? 'Enabled recurring entry' : 'Disabled recurring entry', entry.note || 'No note')
      eventBus.emit('apps:budget:toggle_recurring', { id, recurring: entry.recurring })
    },
    setSavingsGoal (goal) {
      const value = Math.max(0, Number(goal) || 0)
      this.savingsGoal = value
      this.pushActivity('goal', 'Adjusted savings goal', `New savings goal is ¥${value.toFixed(0)}`)
      eventBus.emit('apps:budget:set_goal', { goal: value })
    },
    allocateSavingBucket (bucket, ratio) {
      if (!['emergency', 'invest', 'lifestyle'].includes(bucket)) {
        return false
      }
      return this.applySavingBuckets({
        ...this.savingBucketRatio,
        [bucket]: Math.max(0, Math.min(100, Number(ratio) || 0)),
      })
    },
    applySavingBuckets (payload = {}) {
      const next = {
        emergency: Math.max(0, Math.min(100, Number(payload.emergency ?? this.savingBucketRatio.emergency) || 0)),
        invest: Math.max(0, Math.min(100, Number(payload.invest ?? this.savingBucketRatio.invest) || 0)),
        lifestyle: Math.max(0, Math.min(100, Number(payload.lifestyle ?? this.savingBucketRatio.lifestyle) || 0)),
      }
      const total = next.emergency + next.invest + next.lifestyle
      if (total !== 100) {
        return false
      }
      this.savingBucketRatio = next
      this.pushActivity('bucket', 'Applied savings buckets', `Emergency ${next.emergency}% / Invest ${next.invest}% / Lifestyle ${next.lifestyle}%`)
      eventBus.emit('apps:budget:allocate_saving_bucket', {
        ...this.savingBucketRatio,
      })
      return true
    },
    async createTransfer (payload = {}) {
      const from = payload.from || ''
      const to = payload.to || ''
      const amount = Math.abs(Number(payload.amount || 0))
      if (!from || !to || from === to || !amount) {
        const reason = !from || !to
          ? 'Please select transfer-out and transfer-in accounts.'
          : (from === to
              ? 'Transfer-out and transfer-in accounts cannot be the same.'
              : 'Transfer amount must be greater than 0.')
        this.validationMessage = reason
        eventBus.emit('apps:budget:blocked_submit', { action: 'create_transfer', reason })
        return { ok: false, reason: 'invalid_transfer' }
      }
      if (this.submitting) {
        return { ok: false, reason: 'submitting' }
      }
      this.submitting = true
      try {
        const transfer = await createTransfer({ from, to, amount })
        this.transfers.unshift(transfer)
        this.accountBalances = {
          ...this.accountBalances,
          [from]: Math.max(0, Number(this.accountBalances[from] || 0) - amount),
          [to]: Number(this.accountBalances[to] || 0) + amount,
        }
        this.syncBalanceAssets()
        this.pushActivity('transfer', 'Completed account transfer', `${from} -> ${to} · ¥${amount.toFixed(0)}`)
        eventBus.emit('apps:budget:create_transfer', { id: transfer.id, from, to, amount })
        return { ok: true }
      } finally {
        this.submitting = false
      }
    },
    async addBillPlan (payload = {}) {
      const name = String(payload.name || '').trim()
      const amount = Math.abs(Number(payload.amount || 0))
      const dueDay = Math.max(1, Math.min(31, Number(payload.dueDay || 1)))
      if (!name || !amount) {
        this.validationMessage = 'Bill plan requires name and amount.'
        eventBus.emit('apps:budget:validation_error', { field: 'bill_plan', reason: 'required' })
        return { ok: false, reason: 'invalid_bill' }
      }
      if (this.submitting) {
        return { ok: false, reason: 'submitting' }
      }
      this.submitting = true
      try {
        const bill = await createBillPlan({ name, amount, dueDay })
        this.billPlans.unshift(bill)
        this.viewBillRisk()
        this.pushActivity('bill', 'Added bill plan', `${bill.name} · Every ${bill.dueDay}th · ¥${bill.amount.toFixed(0)}`)
        eventBus.emit('apps:budget:add_bill_plan', { id: bill.id, amount: bill.amount, dueDay: bill.dueDay })
        return { ok: true }
      } finally {
        this.submitting = false
      }
    },
    payBill (id, from = 'card') {
      const plan = this.billPlans.find(item => item.id === id)
      if (!plan || plan.paid) {
        return false
      }
      const amount = Number(plan.amount || 0)
      if (Number(this.accountBalances[from] || 0) < amount) {
        this.validationMessage = 'Insufficient account balance to pay bill.'
        eventBus.emit('apps:budget:blocked_submit', { action: 'pay_bill', id })
        return false
      }
      plan.paid = true
      this.accountBalances = {
        ...this.accountBalances,
        [from]: Number(this.accountBalances[from] || 0) - amount,
      }
      this.liabilities = this.liabilities.map((item, index) => {
        if (index === 0) {
          return { ...item, value: Math.max(0, Number(item.value || 0) - amount) }
        }
        return item
      })
      this.debtOutstanding = Math.max(0, this.debtOutstanding - amount)
      this.recomputeDerivedState()
      this.pushActivity('bill', 'Paid bill', `${plan.name} · ¥${amount.toFixed(0)} · ${from}`)
      eventBus.emit('apps:budget:pay_bill', { id, from, amount })
      return true
    },
    splitEntry (id, rules = [0.6, 0.4]) {
      const entry = this.entries.find(item => item.id === id)
      if (!entry || Number(entry.amount || 0) <= 0) {
        return false
      }
      const amount = Number(entry.amount || 0)
      const children = rules.map((ratio, index) => ({
        id: makeId('split'),
        amount: Math.round(amount * ratio),
        index: index + 1,
      }))
      entry.splitChildren = children
      this.pushActivity('entry', 'Split entry', `${entry.note || 'No note'} -> ${children.map(item => item.amount).join(' / ')}`)
      eventBus.emit('apps:budget:split_entry', { id, count: children.length, amount })
      return true
    },
    flagAnomaly (id) {
      const entry = this.entries.find(item => item.id === id)
      if (!entry) {
        return
      }
      entry.anomaly = !entry.anomaly
      this.pushActivity('risk', entry.anomaly ? 'Flagged anomalous expense' : 'Removed anomaly flag', entry.note || 'No note')
      eventBus.emit('apps:budget:flag_anomaly', { id, anomaly: entry.anomaly })
    },
    viewInsight () {
      this.insightViews += 1
      eventBus.emit('apps:budget:view_insight', { count: this.insightViews })
    },
    viewBudgetEnvelope () {
      const today = new Date()
      const daysInMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate()
      const remaining = Math.max(1, daysInMonth - today.getDate() + 1)
      const left = Number(this.monthlyLimit || 0) - Number(this.totalExpense || 0)
      this.dailyBudgetLeft = Math.round((left / remaining) * 100) / 100
      this.pushActivity('forecast', 'Viewed daily available budget', `Current daily available ¥${this.dailyBudgetLeft.toFixed(2)}`)
      eventBus.emit('apps:budget:view_budget_envelope', {
        dailyBudgetLeft: this.dailyBudgetLeft,
        remainingDays: remaining,
      })
      return this.dailyBudgetLeft
    },
    autoCategorizeByNote (note = '') {
      const text = String(note || '').toLowerCase()
      let category = 'Other'
      if (/subway|bus|taxi|parking/.test(text)) {
        category = 'Transit'
      } else if (/delivery|restaurant|coffee|bubble tea|supermarket/.test(text)) {
        category = 'Dining'
      } else if (/course|book|training|study/.test(text)) {
        category = 'Learning'
      } else if (/movie|game|travel|show/.test(text)) {
        category = 'Fun'
      } else if (/rent|home|electricity|water|repair|pharmacy/.test(text)) {
        category = 'Home'
      }
      this.autoCategorizedCount += 1
      eventBus.emit('apps:budget:auto_categorize', {
        note,
        category,
        count: this.autoCategorizedCount,
      })
      return category
    },
    viewBillRisk () {
      this.overdueBillCount = this.overdueBills.length
      this.pushActivity('risk', 'Viewed bill risk', `${this.overdueBillCount} bills at risk of overdue.`)
      eventBus.emit('apps:budget:view_bill_risk', {
        overdueBillCount: this.overdueBillCount,
      })
      return this.overdueBillCount
    },
    confirmLargeExpense () {
      this.largeExpenseArmed = true
      this.largeExpenseConfirmedCount += 1
      this.pushActivity('guard', 'Confirmed large expense', 'Next expense over 1000 is now unlocked for submission.')
      eventBus.emit('apps:budget:confirm_large_expense', {
        count: this.largeExpenseConfirmedCount,
      })
      return true
    },
    exportWeeklySnapshot () {
      this.weeklySnapshotCount += 1
      this.pushActivity('snapshot', 'Exported weekly snapshot', `Export #${this.weeklySnapshotCount}.`)
      eventBus.emit('apps:budget:export_weekly_snapshot', {
        count: this.weeklySnapshotCount,
      })
      return {
        income: this.totalIncome,
        expense: this.totalExpense,
        balance: this.balance,
        weekIndex: this.weeklySnapshotCount,
      }
    },
    rolloverMonth () {
      const carry = Math.max(0, Number(this.balance || 0))
      if (carry <= 0) {
        this.validationMessage = 'No balance available for rollover.'
        eventBus.emit('apps:budget:blocked_submit', { action: 'rollover_month', reason: 'no_balance' })
        return false
      }
      this.accountBalances = {
        ...this.accountBalances,
        savings: Number(this.accountBalances.savings || 0) + carry,
      }
      this.entries.unshift({
        id: makeId('rollover'),
        type: 'income',
        amount: carry,
        category: 'Carryover',
        note: 'Month-end rollover',
        createdAt: Date.now(),
        reviewed: true,
        recurring: false,
        anomaly: false,
        splitChildren: [],
      })
      this.rolloverApplied = true
      this.recomputeDerivedState()
      this.recordLedgerVersion('After month-end rollover', 'Transferred positive balance to savings account.', 'rollover', { silent: true })
      this.pushActivity('rollover', 'Executed month-end rollover', `Carried over ¥${carry.toFixed(0)} to savings account.`)
      eventBus.emit('apps:budget:rollover_month', { carry })
      return true
    },
    async postRecurringTxn (payload = {}) {
      const body = {
        type: payload.type || 'expense',
        amount: Math.max(1, Number(payload.amount || 30)),
        category: payload.category || 'Other',
        note: payload.note || 'Recurring bill',
        account: payload.account || 'card',
        recurring: true,
        confirmed: true,
      }
      const result = await this.addEntry(body)
      if (result?.ok) {
        this.recurringPostedCount += 1
        this.pushActivity('autopilot', 'Backfilled recurring entry', `${body.note} · ¥${body.amount.toFixed(0)}`)
        eventBus.emit('apps:budget:post_recurring_txn', {
          count: this.recurringPostedCount,
          amount: body.amount,
        })
      }
      return result
    },
    trackDebtPayment (amount = 0) {
      const payment = Math.max(0, Number(amount) || 0)
      if (!payment) {
        return this.debtOutstanding
      }
      this.debtOutstanding = Math.max(0, this.debtOutstanding - payment)
      eventBus.emit('apps:budget:track_debt_payment', {
        payment,
        debtOutstanding: this.debtOutstanding,
      })
      return this.debtOutstanding
    },
    viewCategoryTrend (category = '') {
      const target = category || this.categoryFilter || 'all'
      const amount = target === 'all'
        ? this.totalExpense
        : Number(this.expenseByCategory[target] || 0)
      this.trendViewedCount += 1
      this.pushActivity('trend', 'Viewed category trend', `${target} cumulative ¥${amount.toFixed(0)}`)
      eventBus.emit('apps:budget:view_category_trend', {
        category: target,
        amount,
        count: this.trendViewedCount,
      })
      return { category: target, amount }
    },
    filterTransactions (payload = {}) {
      const nextFilter = payload.filter || this.filter || 'all'
      const nextCategory = payload.category || this.categoryFilter || 'all'
      this.filter = nextFilter
      this.categoryFilter = nextCategory
      this.filterHitCount = this.filteredEntries.length
      eventBus.emit('apps:budget:filter_transactions', {
        filter: nextFilter,
        category: nextCategory,
        hits: this.filterHitCount,
      })
      return this.filterHitCount
    },
    exportCsv () {
      this.csvExportCount += 1
      const rows = this.filteredEntries.length
      this.pushActivity('export', 'Exported entries', `Exported ${rows} rows.`)
      eventBus.emit('apps:budget:export_csv', {
        rows,
        count: this.csvExportCount,
      })
      return rows
    },
  },
})

eventBus.on('controller:collect', ({ app }) => {
  if (app !== 'budget') {
    return
  }
  const store = useBudgetStore()
  eventBus.emit('task:collected', {
    app: 'budget',
    state: {
      balance: store.balance,
      income: store.totalIncome,
      expense: store.totalExpense,
      filter: store.filter,
      category: store.categoryFilter,
      sortBy: store.sortBy,
      limit: store.monthlyLimit,
      caps: store.categoryCaps,
      savingsGoal: store.savingsGoal,
      accountBalances: store.accountBalances,
      plannedBillsDueCount: store.plannedBillsDueCount,
      splitEntryCount: store.splitEntryCount,
      anomalyCount: store.anomalyCount,
      monthDelta: store.monthDelta,
      budgetAlertCount: store.budgetAlertCount,
      rolloverApplied: store.rolloverApplied,
      dailyBudgetLeft: store.dailyBudgetLeft,
      autoCategorizedCount: store.autoCategorizedCount,
      recurringPostedCount: store.recurringPostedCount,
      debtOutstanding: store.debtOutstanding,
      trendViewedCount: store.trendViewedCount,
      filterHitCount: store.filterHitCount,
      csvExportCount: store.csvExportCount,
      overdueBillCount: store.overdueBillCount,
      savingBucketRatio: store.savingBucketRatio,
      largeExpenseConfirmedCount: store.largeExpenseConfirmedCount,
      weeklySnapshotCount: store.weeklySnapshotCount,
      quickEntryCount: store.quickEntryCount,
      noteSuggestionViewCount: store.noteSuggestionViewCount,
      noteSuggestionAcceptCount: store.noteSuggestionAcceptCount,
      uncategorizedCount: store.uncategorizedCount,
      envelopeAssignedTotal: store.envelopeAssignedTotal,
      envelopeMoveCount: store.envelopeMoveCount,
      envelopePlan: store.envelopePlan,
      categorySuggestionShownCount: store.categorySuggestionShownCount,
      categorySuggestionConfirmCount: store.categorySuggestionConfirmCount,
      subscriptionDetectedCount: store.subscriptionDetectedCount,
      subscriptions: store.subscriptions.length,
      netWorth: store.netWorth,
      netWorthSnapshots: store.netWorthSnapshots.length,
      netWorthViewCount: store.netWorthViewCount,
      versionCount: store.versionCount,
      restoredVersionCount: store.restoredVersionCount,
      activityCount: store.activityLog.length,
      scenario: store.scenario.householdName,
    },
  })
})
