import { faker } from '@faker-js/faker'
import { createSessionRng, pickByRng, randomInt } from '@/shared/utils/sessionRandom'

const sessionRng = createSessionRng()
let cachedData = null

const SURNAMES = ['Smith', 'Johnson', 'Williams', 'Brown', 'Jones', 'Garcia', 'Miller', 'Davis', 'Week', 'Moore', 'Taylor', 'Anderson', 'Thomas', 'Jackson', 'White', 'Harris', 'Martin', 'High', 'Martinez', 'Robinson']
const NAMES = ['Anna', 'Robert', 'Sophia', 'David', 'Emily', 'Michael', 'Lily', 'James', 'Grace', 'Daniel', 'Emma', 'Olivia', 'William', 'Chloe', 'Benjamin', 'Mia', 'Ethan', 'Ava', 'Alexander', 'Isabella']
const BANKS = ['ICBC', 'China Construction Bank', 'China Merchants Bank', 'Agricultural Bank', 'Bank of China', 'Bank of Communications', 'CITIC Bank', 'Minsheng Bank']
const CATEGORIES_EXPENSE = ['Dining', 'Shopping', 'Transportation', 'Entertainment', 'Utilities', 'Healthcare', 'Education', 'Housing', 'Telecom', 'Groceries']
const CATEGORIES_INCOME = ['Salary', 'Transfer', 'Investment Income', 'Refund', 'Bonus', 'Part-time', 'Bonus Payment', 'Investment Return']

const INCOME_COUNTERPARTIES = ['Company Finance', 'System Settlement', 'Wealth Platform', 'FriendTransfer', 'Platform Cashback']
const EXPENSE_COUNTERPARTIES = ['Food Delivery', 'Online Mall', 'Ride Hailing', 'Power Grid', 'Streaming Service', 'E-Commerce Store', 'HeThomasFresh', 'Coffee Shop', 'Gas Station', 'Telecom Provider']

const RECENT_PAYEES = [
  { name: 'Williams Wei', account: '6222 0836 **** 4521', bank: 'ICBC' },
  { name: 'Johnson Na', account: '6225 7712 **** 8834', bank: 'China Merchants Bank' },
  { name: 'Smith Fang', account: '6228 4801 **** 3367', bank: 'Agricultural Bank' },
  { name: 'Miller Min', account: '6217 0023 **** 9901', bank: 'China Construction Bank' },
  { name: 'Jones Hao', account: '6222 0231 **** 6655', bank: 'ICBC' },
]

const WEALTH_PRODUCTS = [
  { id: 'wp_a', name: 'StableGain A', rate: '2.85%', riskLevel: 'Low', term: '30 Days', price: 5000 },
  { id: 'wp_b', name: 'GrowthPlus B', rate: '3.45%', riskLevel: 'Medium', term: '90 Days', price: 5000 },
  { id: 'wp_c', name: 'SafeYield C', rate: '4.12%', riskLevel: 'Low', term: '180 Days', price: 5000 },
]

function randomNV (base) {
  return Number((base + (sessionRng() - 0.5) * 0.4).toFixed(4))
}

function randomFloat (min, max, fixed = 2) {
  return Number((sessionRng() * (max - min) + min).toFixed(fixed))
}

function generateCardNo () {
  const prefix = pickByRng(['6222 02', '6225 77', '6228 48', '6217 00', '6214 83'], sessionRng)
  const suffix = String(randomInt(1000, 9999, sessionRng))
  return { full: `${prefix} **** **** ${suffix}`, tail: suffix }
}

function generateUser (points) {
  const surname = pickByRng(SURNAMES, sessionRng)
  const name = pickByRng(NAMES, sessionRng)
  const levels = ['Standard', 'Davis Jin', 'Platinum', 'Diamond']
  const level = pickByRng(levels, sessionRng)
  const phone = `1${pickByRng(['38', '39', '58', '59', '86', '87', '88', '89'], sessionRng)}${String(randomInt(10_000_000, 99_999_999, sessionRng))}`
  faker.seed(Math.floor(sessionRng() * 1_000_000))
  const email = `${faker.internet.username()}@${pickByRng(['163.com', 'qq.com', 'gmail.com', 'outlook.com'], sessionRng)}`
  return { name: `${surname}${name}`, level, phone, email, points }
}

function generateTransactions (targetBalance) {
  const count = randomInt(10, 15, sessionRng)
  const txs = []
  let currentBalance = targetBalance

  for (let i = 0; i < count; i++) {
    const daysAgo = randomInt(1, 30, sessionRng)
    const date = new Date()
    date.setDate(date.getDate() - daysAgo)
    const isIncome = sessionRng() < 0.35
    const category = isIncome ? pickByRng(CATEGORIES_INCOME, sessionRng) : pickByRng(CATEGORIES_EXPENSE, sessionRng)
    const amount = isIncome ? randomInt(500, 20_000, sessionRng) : randomInt(10, 2000, sessionRng)
    const counterparty = isIncome ? pickByRng(INCOME_COUNTERPARTIES, sessionRng) : pickByRng(EXPENSE_COUNTERPARTIES, sessionRng)
    const type = isIncome ? 'Income' : 'Expense'
    const balanceAfter = currentBalance
    if (isIncome) {
      currentBalance -= amount
    } else {
      currentBalance += amount
    }
    txs.push({
      id: `tx_${Date.now()}_${i}_${randomInt(0, 999_999, sessionRng).toString(36).slice(2, 8)}`,
      date: date.toISOString().split('T')[0],
      dateShort: `${date.getMonth() + 1}-${date.getDate()}`,
      type, counterparty, amount: isIncome ? amount : -amount,
      category, balanceAfter,
    })
  }
  txs.sort((a, b) => new Date(b.date) - new Date(a.date))
  return txs
}

const FUND_LIST = [
  { id: 'fund_a', name: 'Steady Growth A', netValue: randomNV(1.2), type: 'Mixed' },
  { id: 'fund_b', name: 'Tech Pioneer B', netValue: randomNV(1.8), type: 'Equity' },
  { id: 'fund_c', name: 'Bond Select C', netValue: randomNV(1.05), type: 'Bond' },
  { id: 'fund_d', name: 'Global Allocation D', netValue: randomNV(1.5), type: 'QDII' },
]

function generateFunds () {
  const count = sessionRng() < 0.6 ? randomInt(1, 3, sessionRng) : 0
  const holdings = []
  const available = [...FUND_LIST]
  for (let i = 0; i < count && available.length > 0; i++) {
    const idx = randomInt(0, available.length - 1, sessionRng)
    const fund = available.splice(idx, 1)[0]
    const shares = randomFloat(100, 5000, 2)
    holdings.push({ fundId: fund.id, fundName: fund.name, fundType: fund.type, shares, buyNetValue: fund.netValue, buyDate: new Date().toISOString().split('T')[0] })
  }
  return holdings
}

function generateScheduled () {
  if (sessionRng() < 0.5) {
    return []
  }
  return [
    { id: `sch_${Date.now()}`, type: 'Auto-Invest', target: 'Steady Growth A', amount: randomInt(500, 3000, sessionRng), frequency: 'Monthly', day: randomInt(1, 28, sessionRng), active: true },
  ]
}

function clone (value) {
  return JSON.parse(JSON.stringify(value))
}

export function generateAllData () {
  if (cachedData) {
    return clone(cachedData)
  }

  const balance = randomInt(5000, 200_000, sessionRng)
  const limit = randomInt(20_000, 100_000, sessionRng)
  const owed = Math.floor(limit * randomFloat(0, 0.6))
  const creditCard = generateCardNo()
  const points = randomInt(20, 500, sessionRng)
  const user = generateUser(points)
  const transactions = generateTransactions(balance)

  const creditDueDate = new Date()
  creditDueDate.setDate(creditDueDate.getDate() + randomInt(5, 25, sessionRng))

  const hasFixed = sessionRng() < 0.4
  const fixed = hasFixed
    ? {
        amount: randomInt(5000, 50_000, sessionRng),
        term: pickByRng(['3 Months', '6 Months', '1 Year'], sessionRng),
        maturityDate: (() => {
          const d = new Date(); d.setMonth(d.getMonth() + randomInt(1, 12, sessionRng)); return d.toISOString().split('T')[0]
        })(),
      }
    : null

  const hasLoan = sessionRng() < 0.3
  const loan = hasLoan
    ? {
        principal: randomInt(5000, 80_000, sessionRng),
        outstanding: randomInt(5000, 80_000, sessionRng),
        monthly: randomInt(500, 5000, sessionRng),
        dueDate: (() => {
          const d = new Date(); d.setDate(d.getDate() + randomInt(5, 25, sessionRng)); return d.toISOString().split('T')[0]
        })(),
      }
    : null

  cachedData = {
    user,
    deposit: { balance },
    fixed,
    credit: { cardNo: creditCard.full, tail: creditCard.tail, limit, owed, points, autoRepay: sessionRng() < 0.3, dueDate: creditDueDate.toISOString().split('T')[0] },
    loan,
    transactions,
    holdings: generateFunds(),
    productList: WEALTH_PRODUCTS,
    fundList: FUND_LIST,
    recentPayees: RECENT_PAYEES,
    scheduled: generateScheduled(),
    frozen: false,
    transferLimit: { single: 50_000, daily: 200_000, usedToday: 0 },
    coupons: [],
    cardCount: 1,
    txItemCount: transactions.length,
  }

  return clone(cachedData)
}

export { BANKS, randomFloat }
export { randomInt } from '@/shared/utils/sessionRandom'
