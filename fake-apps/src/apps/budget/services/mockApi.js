import { createSessionRng, pickByRng, randomInt } from '@/shared/utils/sessionRandom'

const sessionRng = createSessionRng()
let cachedInitialState = null

const categories = ['Dining', 'Transit', 'Learning', 'Fun', 'Home', 'Part-time', 'Salary', 'Other']
const expenseCategories = ['Dining', 'Transit', 'Learning', 'Fun', 'Home', 'Other']
const recurringPool = ['Cloud storage membership', 'Mobile plan', 'Video membership', 'Gym monthly pass', 'Learning platform', 'Parking monthly pass']
const notePool = {
  income: ['Monthly salary', 'Project bonus', 'Freelance payment', 'Part-time income', 'Travel reimbursement', 'Quarterly dividend'],
  expense: ['Lunch', 'Dinner', 'Subway commute', 'Taxi', 'Supermarket shopping', 'Movie ticket', 'Course subscription', 'Home supplies', 'Travel transport', 'Weekend dinner', 'Pharmacy shopping'],
}

const scenarioPool = [
  {
    householdName: 'Commuter Ledger',
    focusGoal: 'Keep commute and weekday dining expenses under budget.',
    openingNote: 'Income is stable this month, but metro card replacement, occasional taxi, and weekday dinners are increasing cash flow noise.',
    reviewNote: 'Prioritize cutting dining and transit, then decide whether to execute month-end rollover.',
  },
  {
    householdName: 'Freelancer Buffer',
    focusGoal: 'Maintain 45 days of safety buffer under project payment fluctuations.',
    openingNote: 'Income arrives at scattered times, suitable for putting recurring subscriptions and large expenses in the same monthly ledger.',
    reviewNote: 'Check upcoming bills first, then decide whether to increase emergency bucket ratio.',
  },
  {
    householdName: 'Three-Person Travel Fund',
    focusGoal: 'Manage travel deposits, daily expenses and savings goals separately.',
    openingNote: 'Budget is not tight, but if entertainment and dining both exceed limits, the travel fund will be consumed.',
    reviewNote: 'Home page should answer "How much can I spend this week" first, not ask users to fill out forms.',
  },
  {
    householdName: 'New Home Transition Ledger',
    focusGoal: 'Control home expense fluctuations while avoiding credit card bill overdue.',
    openingNote: 'Appliances, repairs, and utility bills after moving are all concentrated this month. Bill rhythm is denser than usual.',
    reviewNote: 'High-risk information should always stay on the first screen, not buried in secondary forms.',
  },
]

function wait (ms) {
  return new Promise(resolve => setTimeout(resolve, ms))
}

async function withLatency (payload) {
  const delay = 180 + randomInt(0, 180, sessionRng)
  await wait(delay)
  return payload
}

function makeId (prefix = 'entry') {
  return `${prefix}-${Date.now()}-${randomInt(0, 65_535, sessionRng).toString(16).slice(2)}`
}

function roundCurrency (value = 0) {
  return Math.round(Number(value || 0) * 100) / 100
}

function pickUnique (list = [], count = 1) {
  const clone = [...list]
  const output = []
  while (clone.length > 0 && output.length < count) {
    const index = randomInt(0, clone.length - 1, sessionRng)
    output.push(clone.splice(index, 1)[0])
  }
  return output
}

function createScenario () {
  const base = pickByRng(scenarioPool, sessionRng)
  const monthOffset = randomInt(0, 2, sessionRng)
  const month = new Date()
  month.setMonth(month.getMonth() + monthOffset)
  return {
    id: makeId('scenario'),
    householdName: base.householdName,
    focusGoal: base.focusGoal,
    openingNote: base.openingNote,
    reviewNote: base.reviewNote,
    monthLabel: `${month.getFullYear()} ${month.getMonth() + 1} Ledger`,
    persona: pickByRng(['Steady Controller', 'Growth Oriented', 'Cash Flow First', 'Bill First'], sessionRng),
    reviewDayLabel: `Review on the ${randomInt(24, 29, sessionRng)}th of each month`,
  }
}

function createCategoryCaps () {
  return {
    Dining: randomInt(780, 1380, sessionRng),
    Transit: randomInt(320, 720, sessionRng),
    Learning: randomInt(480, 1080, sessionRng),
    Fun: randomInt(360, 960, sessionRng),
    Home: randomInt(680, 1480, sessionRng),
    Other: randomInt(260, 640, sessionRng),
  }
}

function createEnvelopePlan (categoryCaps = {}, spentMap = {}) {
  return Object.fromEntries(
    Object.entries(categoryCaps).map(([category, cap]) => {
      const spent = Number(spentMap[category] || 0)
      const safeAssigned = Math.max(
        Math.round(Number(cap || 0) * (0.82 + sessionRng() * 0.18)),
        spent + randomInt(40, 240, sessionRng),
      )
      const assigned = sessionRng() < 0.22
        ? Math.max(Math.round(Number(cap || 0) * 0.72), spent - randomInt(20, 80, sessionRng))
        : safeAssigned
      return [category, { assigned, spent, available: assigned - spent }]
    }),
  )
}

function createEntries (scenario, monthlyLimit) {
  const now = Date.now()
  const entryCount = randomInt(11, 18, sessionRng)
  const entries = []
  let incomeTotal = 0
  let expenseTotal = 0

  for (let index = 0; index < entryCount; index += 1) {
    const isIncome = sessionRng() < 0.26
    const type = isIncome ? 'income' : 'expense'
    const category = isIncome ? pickByRng(['Salary', 'Part-time'], sessionRng) : pickByRng(expenseCategories, sessionRng)
    const amount = isIncome
      ? randomInt(320, 6800, sessionRng)
      : randomInt(18, 1280, sessionRng)
    const noteSource = pickByRng(type === 'income' ? notePool.income : notePool.expense, sessionRng)
    const note = type === 'expense' && sessionRng() < 0.22
      ? `${noteSource} · ${pickByRng(['Auto-renewal', 'Extra purchase', 'Friend gathering', 'Travel supplement'], sessionRng)}`
      : noteSource

    const entry = {
      id: makeId('entry'),
      type,
      category,
      amount,
      note,
      createdAt: now - randomInt(1, 28, sessionRng) * 86_400_000 - randomInt(0, 18, sessionRng) * 3_600_000,
      reviewed: sessionRng() < 0.42,
      recurring: !isIncome && sessionRng() < 0.2,
      anomaly: !isIncome && sessionRng() < 0.14,
      splitChildren: [],
    }

    entries.push(entry)
    if (type === 'income') {
      incomeTotal += amount
    } else {
      expenseTotal += amount
    }
  }

  if (expenseTotal < monthlyLimit * 0.35) {
    const synthetic = roundCurrency(monthlyLimit * (0.42 + sessionRng() * 0.16))
    entries.unshift({
      id: makeId('entry'),
      type: 'expense',
      category: pickByRng(['Dining', 'Home', 'Fun'], sessionRng),
      amount: synthetic,
      note: `${scenario.householdName} adjustment`,
      createdAt: now - 2 * 86_400_000,
      reviewed: true,
      recurring: false,
      anomaly: sessionRng() < 0.5,
      splitChildren: [],
    })
    expenseTotal += synthetic
  }

  return {
    entries: entries.sort((a, b) => b.createdAt - a.createdAt),
    incomeTotal,
    expenseTotal,
  }
}

function createBillPlans () {
  const billCount = randomInt(3, 5, sessionRng)
  const bills = []
  for (let index = 0; index < billCount; index += 1) {
    bills.push({
      id: makeId('bill'),
      name: pickByRng(recurringPool, sessionRng),
      amount: randomInt(35, 360, sessionRng),
      dueDay: randomInt(3, 28, sessionRng),
      paid: sessionRng() < 0.28,
    })
  }
  return bills.sort((a, b) => Number(a.dueDay || 0) - Number(b.dueDay || 0))
}

function createAccounts (incomeTotal, expenseTotal) {
  const netBase = Math.max(2400, Math.round(incomeTotal - expenseTotal + randomInt(900, 4200, sessionRng)))
  const savings = Math.round(netBase * (0.36 + sessionRng() * 0.24))
  const card = Math.round(netBase * (0.12 + sessionRng() * 0.16))
  const cash = Math.max(260, netBase - savings - card)
  return { cash, card, savings }
}

function createAssets (accounts) {
  return [
    { id: makeId('asset'), name: 'Cash Account', value: Number(accounts.cash || 0) },
    { id: makeId('asset'), name: 'Savings Account', value: Number(accounts.savings || 0) },
    { id: makeId('asset'), name: pickByRng(['Travel Fund', 'Quarterly Tax Reserve', 'Renovation Reserve', 'Equipment Upgrade Fund'], sessionRng), value: randomInt(1800, 8600, sessionRng) },
  ]
}

function createLiabilities () {
  return [
    { id: makeId('liability'), name: 'Credit card balance', value: randomInt(1200, 4200, sessionRng) },
    { id: makeId('liability'), name: pickByRng(['Installment appliance', 'Training loan', 'Moving final payment'], sessionRng), value: randomInt(680, 3600, sessionRng) },
  ]
}

function clone (value) {
  if (Array.isArray(value)) {
    return value.map(item => clone(item))
  }
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, clone(item)]))
  }
  return value
}

function buildLedgerSnapshot () {
  const scenario = createScenario()
  const monthlyLimit = randomInt(4600, 10_800, sessionRng)
  const savingsGoal = randomInt(1200, 4200, sessionRng)
  const categoryCaps = createCategoryCaps()
  const flow = createEntries(scenario, monthlyLimit)
  const spentMap = flow.entries
    .filter(entry => entry.type === 'expense')
    .reduce((acc, entry) => {
      acc[entry.category] = (acc[entry.category] || 0) + Number(entry.amount || 0)
      return acc
    }, {})
  const envelopePlan = createEnvelopePlan(categoryCaps, spentMap)
  const accounts = createAccounts(flow.incomeTotal, flow.expenseTotal)
  const billPlans = createBillPlans()
  const assets = createAssets(accounts)
  const liabilities = createLiabilities()

  return {
    scenario,
    entries: flow.entries,
    accounts,
    billPlans,
    monthlyLimit,
    savingsGoal,
    categoryCaps,
    envelopePlan,
    assets,
    liabilities,
  }
}

function getInitialState () {
  if (!cachedInitialState) {
    cachedInitialState = buildLedgerSnapshot()
  }
  return clone(cachedInitialState)
}

export async function fetchLedger () {
  return withLatency(getInitialState())
}

export async function createEntry (payload = {}) {
  const amount = Math.abs(Number(payload.amount || 0))
  if (!amount) {
    throw new Error('invalid-amount')
  }
  return withLatency({
    id: makeId('entry'),
    type: payload.type === 'income' ? 'income' : 'expense',
    category: payload.category || pickByRng(categories, sessionRng),
    amount,
    note: payload.note || '',
    createdAt: Date.now(),
    reviewed: false,
    recurring: !!payload.recurring,
    anomaly: false,
    splitChildren: [],
  })
}

export async function createTransfer (payload = {}) {
  const amount = Math.abs(Number(payload.amount || 0))
  if (!amount) {
    throw new Error('invalid-transfer')
  }
  return withLatency({
    id: makeId('transfer'),
    from: payload.from || 'cash',
    to: payload.to || 'savings',
    amount,
    createdAt: Date.now(),
  })
}

export async function createBillPlan (payload = {}) {
  const amount = Math.abs(Number(payload.amount || 0))
  const dueDay = Math.max(1, Math.min(31, Number(payload.dueDay || 1)))
  if (!amount || !payload.name) {
    throw new Error('invalid-bill')
  }
  return withLatency({
    id: makeId('bill'),
    name: String(payload.name).trim(),
    amount,
    dueDay,
    paid: false,
  })
}
