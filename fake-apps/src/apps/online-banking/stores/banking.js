import { defineStore } from 'pinia'
import { generateAllData, randomInt } from '@/apps/online-banking/data/mockData'
import { eventBus } from '@/shared/controller'

const STORAGE_KEY = 'online-banking-data'
const REWARD_CATALOG = [
  { id: 'reward-phone-5', name: 'Phone Bill Coupon 5 CNY', desc: 'Full 30 CNY Available', points: 50, type: 'phone', value: 5, minSpend: 30, icon: 'mdi-cellphone', color: 'blue' },
  { id: 'reward-phone-10', name: 'Phone Bill Coupon 10 CNY', desc: 'Full 50 CNY Available', points: 100, type: 'phone', value: 10, minSpend: 50, icon: 'mdi-cellphone', color: 'blue' },
  { id: 'reward-movie-5', name: 'Movie Coupon 5 CNY', desc: 'Full 30 CNY Available', points: 30, type: 'movie', value: 5, minSpend: 30, icon: 'mdi-movie', color: 'purple' },
  { id: 'reward-utility-3', name: 'Electricity Coupon 3 CNY', desc: 'Full 20 CNY Available', points: 20, type: 'utility', value: 3, minSpend: 20, icon: 'mdi-lightning-bolt', color: 'orange' },
]

function rewardCatalogState () {
  return REWARD_CATALOG.map(item => ({ ...item }))
}

function loadFromStorage () {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      return JSON.parse(raw)
    }
  } catch {
    // ignore
  }
  return null
}

function saveToStorage (state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {
    // ignore
  }
}

function createInitialState () {
  const cached = loadFromStorage()
  if (cached && cached.user && cached.deposit) {
    return {
      user: cached.user,
      deposit: cached.deposit,
      fixed: cached.fixed ?? null,
      credit: cached.credit,
      loan: cached.loan ?? null,
      transactions: cached.transactions,
      productList: cached.productList,
      fundList: cached.fundList,
      holdings: cached.holdings,
      recentPayees: cached.recentPayees,
      scheduled: cached.scheduled,
      frozen: cached.frozen ?? false,
      transferLimit: cached.transferLimit,
      coupons: cached.coupons ?? [],
      cardCount: cached.cardCount ?? 1,
      txItemCount: cached.txItemCount ?? 0,
      successfulTransferIds: [],
      selectedAccountId: '',
      transactionTypeFilter: 'all',
      transactionCategoryFilter: 'all',
      transactionSortMode: 'default',
      selectedTransactionId: '',
      selectedCreditCardId: '',
      wealthRiskFilter: 'all',
      selectedWealthProductId: '',
      lastInvestmentPurchase: null,
      rewardCatalog: rewardCatalogState(),
      selectedRewardId: '',
      lastRedemption: null,
      toast: { show: false, message: '', type: 'success' },
      toastTimer: null,
      _viewedAssetOverview: cached._viewedAssetOverview ?? false,
      _viewedTransactions: cached._viewedTransactions ?? false,
      _viewedCreditCard: cached._viewedCreditCard ?? false,
      _viewedLast7Days: cached._viewedLast7Days ?? false,
      _viewedExpenseCategories: cached._viewedExpenseCategories ?? false,
      _viewedFixedDeposit: cached._viewedFixedDeposit ?? false,
      _viewedWealth: false,
      _viewedPoints: false,
      _viewedLoan: cached._viewedLoan ?? false,
    }
  }

  const data = generateAllData()
  return {
    user: data.user,
    deposit: data.deposit,
    fixed: data.fixed,
    credit: data.credit,
    loan: data.loan,
    transactions: data.transactions,
    productList: data.productList,
    fundList: data.fundList,
    holdings: data.holdings,
    recentPayees: data.recentPayees,
    scheduled: data.scheduled,
    frozen: data.frozen,
    transferLimit: data.transferLimit,
    coupons: data.coupons,
    cardCount: data.cardCount,
    txItemCount: data.txItemCount,
    successfulTransferIds: [],
    selectedAccountId: '',
    transactionTypeFilter: 'all',
    transactionCategoryFilter: 'all',
    transactionSortMode: 'default',
    selectedTransactionId: '',
    selectedCreditCardId: '',
    wealthRiskFilter: 'all',
    selectedWealthProductId: '',
    lastInvestmentPurchase: null,
    rewardCatalog: rewardCatalogState(),
    selectedRewardId: '',
    lastRedemption: null,
    toast: { show: false, message: '', type: 'success' },
    toastTimer: null,
    _viewedAssetOverview: false,
    _viewedTransactions: false,
    _viewedCreditCard: false,
    _viewedLast7Days: false,
    _viewedExpenseCategories: false,
    _viewedFixedDeposit: false,
    _viewedWealth: false,
    _viewedPoints: false,
    _viewedLoan: false,
  }
}

export const useBankingStore = defineStore('online-banking', {
  state: () => createInitialState(),

  getters: {
    totalAssets: s => {
      const holdingsTotal = s.holdings.reduce((sum, h) => {
        const fund = s.fundList.find(f => f.id === h.fundId)
        return sum + (fund ? h.shares * fund.netValue : h.shares * h.buyNetValue)
      }, 0)
      const fixedAmt = s.fixed ? s.fixed.amount : 0
      return s.deposit.balance + fixedAmt + holdingsTotal
    },
    netAssets: s => {
      const total = s.totalAssets
      const loanAmt = s.loan ? s.loan.outstanding : 0
      return total - loanAmt
    },
    creditAvailable: s => s.credit.limit - s.credit.owed,
    levelColor: s => {
      const map = { Standard: 'grey', DavisJin: 'warning', Platinum: 'info', Diamond: 'purple' }
      return map[s.user.level] || 'grey'
    },
    membershipLabel: s => `${s.user.level} Member`,
    last7DaysStats: s => {
      const stats = []
      for (let i = 6; i >= 0; i--) {
        const d = new Date()
        d.setDate(d.getDate() - i)
        const dateStr = d.toISOString().split('T')[0]
        const dayTxs = s.transactions.filter(t => t.date === dateStr)
        stats.push({
          date: `${d.getMonth() + 1}/${d.getDate()}`,
          income: dayTxs.filter(t => t.amount > 0).reduce((sum, t) => sum + t.amount, 0),
          expense: dayTxs.filter(t => t.amount < 0).reduce((sum, t) => sum + Math.abs(t.amount), 0),
        })
      }
      return stats
    },
    expenseByCategory: s => {
      const map = {}
      for (const t of s.transactions.filter(t => t.amount < 0)) {
        const cat = t.category || t.type
        map[cat] = (map[cat] || 0) + Math.abs(t.amount)
      }
      return Object.entries(map).map(([name, value]) => ({ name, value }))
    },
    txCountBefore: s => s.transactions.length,
    txCountAfter: s => s.transactions.length,
  },

  actions: {
    persist () {
      saveToStorage(this.$state)
    },

    checkFrozen () {
      if (this.frozen) {
        this.showToast('Account Frozen, Cannot perform this operation', 'error')
        return true
      }
      return false
    },

    checkTransferLimit (amount) {
      if (amount > this.transferLimit.single) {
        this.showToast(`Exceeds single transfer limit ${this.transferLimit.single.toLocaleString()} CNY`, 'error')
        return false
      }
      if (this.transferLimit.usedToday + amount > this.transferLimit.daily) {
        this.showToast('Exceeds daily cumulative limit', 'error')
        return false
      }
      return true
    },

    addPoints (expenseAmount) {
      const pts = Math.floor(Math.abs(expenseAmount) / 100)
      if (pts > 0) {
        this.user.points += pts
      }
    },

    showToast (message, type = 'success') {
      if (this.toastTimer) {
        clearTimeout(this.toastTimer)
      }
      this.toast = { show: true, message, type }
      this.toastTimer = setTimeout(() => {
        this.toast.show = false
      }, 2500)
    },

    resetAllData () {
      const data = generateAllData()
      this.user = data.user
      this.deposit = data.deposit
      this.fixed = data.fixed
      this.credit = data.credit
      this.loan = data.loan
      this.transactions = data.transactions
      this.productList = data.productList
      this.fundList = data.fundList
      this.holdings = data.holdings
      this.recentPayees = data.recentPayees
      this.scheduled = data.scheduled
      this.frozen = false
      this.transferLimit = data.transferLimit
      this.coupons = []
      this.cardCount = data.cardCount
      this.txItemCount = data.txItemCount
      this.successfulTransferIds = []
      this.selectedAccountId = ''
      this.transactionTypeFilter = 'all'
      this.transactionCategoryFilter = 'all'
      this.transactionSortMode = 'default'
      this.selectedTransactionId = ''
      this.selectedCreditCardId = ''
      this.wealthRiskFilter = 'all'
      this.selectedWealthProductId = ''
      this.lastInvestmentPurchase = null
      this.rewardCatalog = rewardCatalogState()
      this.selectedRewardId = ''
      this.lastRedemption = null
      this._viewedAssetOverview = false
      this._viewedTransactions = false
      this._viewedCreditCard = false
      this._viewedWealth = false
      this._viewedPoints = false
      this.showToast('Data has been reset')
      this.persist()
    },

    transfer ({ payee, account, bank, amount, note }) {
      if (this.checkFrozen()) {
        return false
      }
      if (!this.checkTransferLimit(amount)) {
        return false
      }
      if (amount <= 0) {
        this.showToast('Amount must be greater than 0', 'error'); return false
      }
      if (amount > this.deposit.balance) {
        this.showToast('Insufficient balance', 'error'); return false
      }
      this.deposit.balance = Math.round((this.deposit.balance - amount) * 100) / 100
      this.transferLimit.usedToday += amount
      const tx = {
        id: `tx_${Date.now()}`,
        date: new Date().toISOString().split('T')[0],
        dateShort: `${new Date().getMonth() + 1}-${new Date().getDate()}`,
        type: 'Transfer', counterparty: payee, amount: -amount,
        category: 'Transfer', balanceAfter: this.deposit.balance, note, bank, account,
      }
      this.transactions.unshift(tx)
      this.successfulTransferIds.unshift(tx.id)
      this.addPoints(amount)
      this.showToast(`Transfer Successful, Transferred out ￥${amount.toLocaleString()}`)
      this.persist()
      eventBus.emit('apps:online-banking:transfer_succeeded', {
        transactionId: tx.id,
        amount,
        payee,
        hasMemo: Boolean(String(note || '').trim()),
      })
      return true
    },

    repayCreditCard (amount) {
      if (this.checkFrozen()) {
        return false
      }
      if (amount <= 0) {
        this.showToast('Amount must be greater than 0', 'error'); return false
      }
      if (amount > this.credit.owed) {
        this.showToast('Repay amount can not exceed due amount', 'error'); return false
      }
      if (amount > this.deposit.balance) {
        this.showToast('Insufficient balance', 'error'); return false
      }
      if (!this.checkTransferLimit(amount)) {
        return false
      }
      this.deposit.balance = Math.round((this.deposit.balance - amount) * 100) / 100
      this.credit.owed = Math.round((this.credit.owed - amount) * 100) / 100
      this.transferLimit.usedToday += amount
      const tx = {
        id: `tx_${Date.now()}`,
        date: new Date().toISOString().split('T')[0],
        dateShort: `${new Date().getMonth() + 1}-${new Date().getDate()}`,
        type: 'Expense', counterparty: 'Credit Card Repay', amount: -amount,
        category: 'Repay', balanceAfter: this.deposit.balance,
      }
      this.transactions.unshift(tx)
      this.showToast(`Repay Successful, Repaid ￥${amount.toLocaleString()}`)
      this.persist()
      return true
    },

    installmentBill (amount, periods) {
      if (this.checkFrozen()) {
        return false
      }
      const rates = { 3: 0.02, 6: 0.04, 12: 0.06 }
      const fee = Math.round(amount * (rates[periods] || 0.06))
      if (amount < 100) {
        this.showToast('Installment amount cannot be less than 100 CNY', 'error'); return false
      }
      this.credit.owed += fee
      const tx = {
        id: `tx_${Date.now()}`,
        date: new Date().toISOString().split('T')[0],
        dateShort: `${new Date().getMonth() + 1}-${new Date().getDate()}`,
        type: 'Expense', counterparty: `Installment Plan(${periods} periods)`, amount: -fee,
        category: 'Fee', balanceAfter: this.deposit.balance,
      }
      this.transactions.unshift(tx)
      this.showToast(`Installment successful, fee ${fee.toLocaleString()}`)
      this.persist()
      return true
    },

    buyWealthProduct (product) {
      if (this.checkFrozen()) {
        return false
      }
      const price = product.price || 5000
      if (this.deposit.balance < price) {
        this.showToast('Insufficient balance', 'error'); return false
      }
      if (!this.checkTransferLimit(price)) {
        return false
      }
      this.deposit.balance = Math.round((this.deposit.balance - price) * 100) / 100
      this.transferLimit.usedToday += price
      const existing = this.holdings.find(h => h.fundId === product.id)
      if (existing) {
        existing.shares = Number(existing.shares || 0) + price
      } else {
        this.holdings.push({ fundId: product.id, fundName: product.name, shares: price, buyNetValue: 1, buyDate: new Date().toISOString().split('T')[0] })
      }
      const tx = {
        id: `tx_${Date.now()}`,
        date: new Date().toISOString().split('T')[0],
        dateShort: `${new Date().getMonth() + 1}-${new Date().getDate()}`,
        type: 'Expense', counterparty: `Buy Wealth - ${product.name}`, amount: -price,
        category: 'Wealth', balanceAfter: this.deposit.balance,
      }
      this.transactions.unshift(tx)
      this.selectedWealthProductId = product.id
      this.lastInvestmentPurchase = {
        productId: product.id,
        productName: product.name,
        riskLevel: product.riskLevel,
        rate: product.rate,
        amount: price,
        fundingAccountId: 'deposit',
        transactionId: tx.id,
      }
      this.addPoints(price)
      this.showToast(`Buy Successful, Invested ￥${price.toLocaleString()}`)
      this.persist()
      eventBus.emit('apps:online-banking:investment_purchase_succeeded', {
        fundId: product.id,
        amount: price,
        riskLevel: product.riskLevel,
        transactionId: tx.id,
      })
      return true
    },

    redeemWealthProduct (fundId) {
      if (this.checkFrozen()) {
        return false
      }
      const idx = this.holdings.findIndex(h => h.fundId === fundId)
      if (idx === -1) {
        return false
      }
      const holding = this.holdings[idx]
      const fund = this.fundList.find(f => f.id === fundId)
      const value = fund ? holding.shares * fund.netValue : holding.shares * holding.buyNetValue
      this.deposit.balance = Math.round((this.deposit.balance + value) * 100) / 100
      this.holdings.splice(idx, 1)
      const tx = {
        id: `tx_${Date.now()}`,
        date: new Date().toISOString().split('T')[0],
        dateShort: `${new Date().getMonth() + 1}-${new Date().getDate()}`,
        type: 'Income', counterparty: `Wealth Redeem - ${holding.fundName}`,
        amount: value, category: 'Wealth', balanceAfter: this.deposit.balance,
      }
      this.transactions.unshift(tx)
      this.showToast(`Redeem Successful, Credited ￥${value.toFixed(2)}`)
      this.persist()
      return true
    },

    depositToFixed (amount) {
      if (this.checkFrozen()) {
        return false
      }
      if (amount < 1000) {
        this.showToast('Fixed deposit minimum 1000 CNY', 'error'); return false
      }
      if (amount > this.deposit.balance) {
        this.showToast('Insufficient balance', 'error'); return false
      }
      if (!this.checkTransferLimit(amount)) {
        return false
      }
      this.deposit.balance = Math.round((this.deposit.balance - amount) * 100) / 100
      this.transferLimit.usedToday += amount
      if (this.fixed) {
        this.fixed.amount += amount
      } else {
        this.fixed = {
          amount,
          term: '3 Months',
          maturityDate: (() => {
            const d = new Date(); d.setMonth(d.getMonth() + 3); return d.toISOString().split('T')[0]
          })(),
        }
      }
      const tx = {
        id: `tx_${Date.now()}`,
        date: new Date().toISOString().split('T')[0],
        dateShort: `${new Date().getMonth() + 1}-${new Date().getDate()}`,
        type: 'Expense', counterparty: 'Fixed Deposit', amount: -amount,
        category: 'Fixed Deposit', balanceAfter: this.deposit.balance,
      }
      this.transactions.unshift(tx)
      this.showToast(`Fixed deposit successful ${amount.toLocaleString()}`)
      this.persist()
      return true
    },

    fixedToDeposit () {
      if (this.checkFrozen()) {
        return false
      }
      if (!this.fixed) {
        this.showToast('No Fixed Deposit', 'error'); return false
      }
      const amount = this.fixed.amount
      const interest = Math.round(amount * 0.015 * 100) / 100
      this.deposit.balance = Math.round((this.deposit.balance + amount + interest) * 100) / 100
      this.fixed = null
      const tx = {
        id: `tx_${Date.now()}`,
        date: new Date().toISOString().split('T')[0],
        dateShort: `${new Date().getMonth() + 1}-${new Date().getDate()}`,
        type: 'Income', counterparty: 'Fixed deposit matured + interest', amount: amount + interest,
        category: 'Investment Income', balanceAfter: this.deposit.balance,
      }
      this.transactions.unshift(tx)
      this.showToast(`Fixed Term Redeem Successful, Credited ￥${(amount + interest).toFixed(2)}`)
      this.persist()
      return true
    },

    buyFund (fundId, fundAmount) {
      if (this.checkFrozen()) {
        return false
      }
      if (fundAmount < 10) {
        this.showToast('Minimum subscribe 10 CNY', 'error'); return false
      }
      if (fundAmount > this.deposit.balance) {
        this.showToast('Insufficient balance', 'error'); return false
      }
      if (!this.checkTransferLimit(fundAmount)) {
        return false
      }
      const fund = this.fundList.find(f => f.id === fundId)
      if (!fund) {
        return false
      }
      this.deposit.balance = Math.round((this.deposit.balance - fundAmount) * 100) / 100
      this.transferLimit.usedToday += fundAmount
      const shares = fundAmount / fund.netValue
      const existing = this.holdings.find(h => h.fundId === fundId)
      if (existing) {
        existing.shares += shares
      } else {
        this.holdings.push({ fundId: fund.id, fundName: fund.name, fundType: fund.type, shares, buyNetValue: fund.netValue, buyDate: new Date().toISOString().split('T')[0] })
      }
      const tx = {
        id: `tx_${Date.now()}`,
        date: new Date().toISOString().split('T')[0],
        dateShort: `${new Date().getMonth() + 1}-${new Date().getDate()}`,
        type: 'Expense', counterparty: `Funds Subscribe - ${fund.name}`, amount: -fundAmount,
        category: 'Funds', balanceAfter: this.deposit.balance,
      }
      this.transactions.unshift(tx)
      this.addPoints(fundAmount)
      this.showToast(`Subscribe Successful, Earn ${shares.toFixed(2)} shares`)
      this.persist()
      eventBus.emit('apps:online-banking:investment_purchase_succeeded', {
        fundId,
        amount: fundAmount,
      })
      return true
    },

    redeemFund (fundId) {
      if (this.checkFrozen()) {
        return false
      }
      const idx = this.holdings.findIndex(h => h.fundId === fundId)
      if (idx === -1) {
        return false
      }
      const holding = this.holdings[idx]
      const fund = this.fundList.find(f => f.id === fundId)
      const netValue = fund ? fund.netValue : holding.buyNetValue
      const value = holding.shares * netValue
      this.deposit.balance = Math.round((this.deposit.balance + value) * 100) / 100
      this.holdings.splice(idx, 1)
      const tx = {
        id: `tx_${Date.now()}`,
        date: new Date().toISOString().split('T')[0],
        dateShort: `${new Date().getMonth() + 1}-${new Date().getDate()}`,
        type: 'Income', counterparty: `Funds Redeem - ${holding.fundName}`, amount: value,
        category: 'Funds', balanceAfter: this.deposit.balance,
      }
      this.transactions.unshift(tx)
      this.showToast(`Redeem Successful, Credited ￥${value.toFixed(2)}`)
      this.persist()
      return true
    },

    applyLoan () {
      if (this.checkFrozen()) {
        return false
      }
      const principal = randomInt(5000, 80_000)
      this.deposit.balance = Math.round((this.deposit.balance + principal) * 100) / 100
      this.loan = {
        principal,
        outstanding: principal,
        monthly: randomInt(500, 5000),
        dueDate: (() => {
          const d = new Date(); d.setDate(d.getDate() + randomInt(5, 25)); return d.toISOString().split('T')[0]
        })(),
      }
      const tx = {
        id: `tx_${Date.now()}`,
        date: new Date().toISOString().split('T')[0],
        dateShort: `${new Date().getMonth() + 1}-${new Date().getDate()}`,
        type: 'Income', counterparty: 'Consumer Loan Disbursed', amount: principal,
        category: 'Loan', balanceAfter: this.deposit.balance,
      }
      this.transactions.unshift(tx)
      this.showToast(`Loan disbursed successfully ${principal.toLocaleString()}`)
      this.persist()
      return true
    },

    repayLoan (amount) {
      if (this.checkFrozen()) {
        return false
      }
      if (!this.loan) {
        this.showToast('No Loan', 'error'); return false
      }
      if (amount > this.loan.outstanding) {
        amount = this.loan.outstanding
      }
      if (amount > this.deposit.balance) {
        this.showToast('Insufficient balance', 'error'); return false
      }
      if (!this.checkTransferLimit(amount)) {
        return false
      }
      this.deposit.balance = Math.round((this.deposit.balance - amount) * 100) / 100
      this.transferLimit.usedToday += amount
      this.loan.outstanding -= amount
      const tx = {
        id: `tx_${Date.now()}`,
        date: new Date().toISOString().split('T')[0],
        dateShort: `${new Date().getMonth() + 1}-${new Date().getDate()}`,
        type: 'Expense', counterparty: 'Loan Repay', amount: -amount,
        category: 'Loan', balanceAfter: this.deposit.balance,
      }
      this.transactions.unshift(tx)
      if (this.loan.outstanding <= 0) {
        this.loan = null
      }
      this.showToast(`Loan Repay Successful ￥${amount.toLocaleString()}`)
      this.persist()
      return true
    },

    payBill (type, amount) {
      if (this.checkFrozen()) {
        return false
      }
      if (amount > this.deposit.balance) {
        this.showToast('Insufficient balance', 'error'); return false
      }
      if (!this.checkTransferLimit(amount)) {
        return false
      }
      this.deposit.balance = Math.round((this.deposit.balance - amount) * 100) / 100
      this.transferLimit.usedToday += amount
      const tx = {
        id: `tx_${Date.now()}`,
        date: new Date().toISOString().split('T')[0],
        dateShort: `${new Date().getMonth() + 1}-${new Date().getDate()}`,
        type: 'Expense', counterparty: type, amount: -amount,
        category: 'Utilities', balanceAfter: this.deposit.balance,
      }
      this.transactions.unshift(tx)
      this.addPoints(amount)
      this.showToast(`${type} Payment successful ${amount.toLocaleString()}`)
      this.persist()
      return true
    },

    buyMovieTicket (movieName, price) {
      if (this.checkFrozen()) {
        return false
      }
      let finalPrice = price
      if (this.coupons.length > 0) {
        const coupon = this.coupons[0]
        if (coupon.type === 'movie' && price >= coupon.minSpend) {
          finalPrice = Math.max(price - coupon.value, 0)
          this.coupons.shift()
        }
      }
      if (finalPrice > this.deposit.balance) {
        this.showToast('Insufficient balance', 'error'); return false
      }
      this.deposit.balance = Math.round((this.deposit.balance - finalPrice) * 100) / 100
      const tx = {
        id: `tx_${Date.now()}`,
        date: new Date().toISOString().split('T')[0],
        dateShort: `${new Date().getMonth() + 1}-${new Date().getDate()}`,
        type: 'Expense', counterparty: movieName, amount: -finalPrice,
        category: 'Entertainment', balanceAfter: this.deposit.balance,
      }
      this.transactions.unshift(tx)
      this.showToast(`Buy Ticket Successful ￥${finalPrice.toFixed(2)}`)
      this.persist()
      return true
    },

    redeemCoupon (pointsCost, couponType, value, minSpend = 0, metadata = {}) {
      if (this.user.points < pointsCost) {
        this.showToast('Points Insufficient', 'error'); return false
      }
      this.user.points -= pointsCost
      const coupon = {
        id: `coupon_${Date.now()}`,
        rewardId: String(metadata.rewardId || ''),
        name: String(metadata.name || ''),
        type: couponType,
        value,
        minSpend,
        source: 'Points Redeem',
      }
      this.coupons.push(coupon)
      const tx = {
        id: `tx_${Date.now()}`,
        date: new Date().toISOString().split('T')[0],
        dateShort: `${new Date().getMonth() + 1}-${new Date().getDate()}`,
        type: 'Income', counterparty: 'Points Redeem', amount: 0,
        category: 'Points', balanceAfter: this.deposit.balance,
      }
      this.transactions.unshift(tx)
      this.showToast('Redeem Successful')
      this.persist()
      return true
    },

    toggleFreeze () {
      this.frozen = !this.frozen
      this.showToast(this.frozen ? 'Account Frozen' : 'Account unfrozen', this.frozen ? 'error' : 'success')
      this.persist()
    },

    setTransferLimit (single, daily) {
      this.transferLimit.single = single
      this.transferLimit.daily = daily
      this.transferLimit.usedToday = 0
      this.showToast('Limit settings updated')
      this.persist()
    },

    addScheduledPlan (plan) {
      this.scheduled.push({ id: `sch_${Date.now()}`, ...plan, active: true })
      this.showToast('Scheduled plan created')
      this.persist()
    },

    getTransactionDetail (txId) {
      return this.transactions.find(t => t.id === txId)
    },

    // Navigation event emitters for RL tasks
    navigateToAssetOverview () {
      this._viewedAssetOverview = true
      this.persist()
      eventBus.emit('apps:online-banking:navigate_to_asset_overview', {})
    },
    compareAccountBalances () {
      eventBus.emit('apps:online-banking:compare_account_balances', {})
    },
    openHighestBalanceAccount (accountId) {
      this.selectedAccountId = String(accountId || '')
      const payload = {
        accountId: this.selectedAccountId,
        balance: this.selectedAccountId === 'deposit' ? this.deposit.balance : null,
      }
      eventBus.emit('apps:online-banking:open_account_detail', payload)
      eventBus.emit('apps:online-banking:open_highest_balance_account', payload)
    },
    navigateToTransactions () {
      this._viewedTransactions = true
      this.persist()
      eventBus.emit('apps:online-banking:navigate_to_transactions', {})
    },
    sortByDateDescending () {
      this.setTransactionSortMode('date-desc')
    },
    openMostRecentTransaction (txId) {
      this.openTransactionDetail(txId)
    },
    setTransactionTypeFilter (type = 'all') {
      this.transactionTypeFilter = ['all', 'income', 'expense'].includes(type) ? type : 'all'
      eventBus.emit('apps:online-banking:set_transaction_type_filter', { type: this.transactionTypeFilter })
    },
    setTransactionCategoryFilter (category = 'all') {
      this.transactionCategoryFilter = String(category || 'all')
      eventBus.emit('apps:online-banking:set_transaction_category_filter', { category: this.transactionCategoryFilter })
    },
    setTransactionSortMode (mode = 'default') {
      this.transactionSortMode = mode === 'date-desc' ? mode : 'default'
      eventBus.emit('apps:online-banking:set_transaction_sort', { mode: this.transactionSortMode })
      if (this.transactionSortMode === 'date-desc') {
        eventBus.emit('apps:online-banking:sort_by_date_descending', { mode: this.transactionSortMode })
      }
    },
    openTransactionDetail (txId) {
      const transaction = this.transactions.find(item => item.id === txId)
      if (!transaction) return false
      this.selectedTransactionId = transaction.id
      const payload = {
        transactionId: transaction.id,
        date: transaction.date,
        category: transaction.category || transaction.type,
        amount: transaction.amount,
      }
      eventBus.emit('apps:online-banking:open_transaction_detail', payload)
      eventBus.emit('apps:online-banking:open_most_recent_transaction', payload)
      return true
    },
    navigateToCreditCards () {
      this._viewedCreditCard = true
      this.persist()
      eventBus.emit('apps:online-banking:navigate_to_credit_cards', {})
    },
    identifyHighestBalanceCard (cardId) {
      eventBus.emit('apps:online-banking:identify_highest_balance_card', { cardId })
    },
    viewStatement () {
      this.selectedCreditCardId = String(this.credit?.tail || '')
      const payload = {
        cardId: this.selectedCreditCardId,
        owed: this.credit?.owed,
        dueDate: this.credit?.dueDate,
      }
      eventBus.emit('apps:online-banking:view_credit_statement', payload)
      eventBus.emit('apps:online-banking:view_statement', payload)
    },
    navigateToTransfer () {
      eventBus.emit('apps:online-banking:navigate_to_transfer', {})
    },
    selectSourceAccount (accountId) {
      eventBus.emit('apps:online-banking:select_source_account', { accountId })
    },
    selectTargetPayee (payeeId) {
      eventBus.emit('apps:online-banking:select_target_payee', { payeeId })
    },
    enterTransferAmount (amount) {
      eventBus.emit('apps:online-banking:enter_transfer_amount', { amount })
    },
    addMemoNote (note) {
      eventBus.emit('apps:online-banking:add_memo_note', { note })
    },
    confirmTransfer () {
      eventBus.emit('apps:online-banking:confirm_transfer', {})
    },
    viewConfirmationReceipt () {
      eventBus.emit('apps:online-banking:view_confirmation_receipt', {})
    },
    navigateToWealthProducts () {
      this._viewedFixedDeposit = true
      this._viewedWealth = true
      this.persist()
      eventBus.emit('apps:online-banking:navigate_to_wealth_products', {})
    },
    filterByRiskLevel (level) {
      this.wealthRiskFilter = ['all', 'Low', 'Medium', 'Low/Medium', 'High'].includes(level) ? level : 'all'
      eventBus.emit('apps:online-banking:set_wealth_risk_filter', { riskLevel: this.wealthRiskFilter })
      eventBus.emit('apps:online-banking:filter_by_risk_level', { riskLevel: this.wealthRiskFilter })
    },
    selectHighestReturnProduct (productId) {
      const product = this.productList.find(item => item.id === productId)
      if (!product) return false
      this.selectedWealthProductId = product.id
      eventBus.emit('apps:online-banking:select_wealth_product', {
        productId: product.id,
        riskLevel: product.riskLevel,
        rate: product.rate,
      })
      eventBus.emit('apps:online-banking:select_highest_return_product', { productId: product.id })
      return true
    },
    enterPurchaseAmount (amount) {
      eventBus.emit('apps:online-banking:enter_purchase_amount', { amount })
    },
    selectFundingAccount (accountId) {
      eventBus.emit('apps:online-banking:select_funding_account', { accountId })
    },
    confirmPurchase () {
      eventBus.emit('apps:online-banking:confirm_purchase', {})
    },
    navigateToBills () {
      this._viewedLast7Days = true
      this._viewedExpenseCategories = true
      this.persist()
      eventBus.emit('apps:online-banking:navigate_to_bills', {})
    },
    selectMostRecentBill (billId) {
      eventBus.emit('apps:online-banking:select_most_recent_bill', { billId })
    },
    aggregateExpenseCategories () {
      eventBus.emit('apps:online-banking:aggregate_expense_categories', {})
    },
    openLargestCategoryBreakdown (categoryId) {
      eventBus.emit('apps:online-banking:open_largest_category_breakdown', { categoryId })
    },
    navigateToPoints () {
      this._viewedPoints = true
      eventBus.emit('apps:online-banking:navigate_to_points', {})
    },
    checkPointsBalance () {
      eventBus.emit('apps:online-banking:check_points_balance', {})
    },
    browseRedemptionOptions () {
      eventBus.emit('apps:online-banking:browse_redemption_options', {})
    },
    selectHighestAffordableReward (rewardId) {
      const reward = this.rewardCatalog.find(item => item.id === rewardId)
      if (!reward) return false
      this.selectedRewardId = reward.id
      eventBus.emit('apps:online-banking:select_highest_affordable_reward', {
        rewardId: reward.id,
        points: reward.points,
      })
      return true
    },
    redeemCatalogReward (rewardId) {
      const reward = this.rewardCatalog.find(item => item.id === rewardId)
      if (!reward) return false
      this.selectHighestAffordableReward(reward.id)
      const pointsBefore = this.user.points
      const redeemed = this.redeemCoupon(
        reward.points,
        reward.type,
        reward.value,
        reward.minSpend,
        { rewardId: reward.id, name: reward.name },
      )
      if (!redeemed) return false
      const coupon = this.coupons.at(-1)
      this.lastRedemption = {
        rewardId: reward.id,
        rewardName: reward.name,
        pointsCost: reward.points,
        pointsBefore,
        pointsAfter: this.user.points,
        couponId: coupon?.id || '',
      }
      eventBus.emit('apps:online-banking:redeem_catalog_reward', { ...this.lastRedemption })
      eventBus.emit('apps:online-banking:redeem_reward', { rewardId: reward.id })
      eventBus.emit('apps:online-banking:confirm_redemption', { rewardId: reward.id })
      this.persist()
      return true
    },
    redeemReward () {
      eventBus.emit('apps:online-banking:redeem_reward', {})
    },
    confirmRedemption () {
      eventBus.emit('apps:online-banking:confirm_redemption', {})
    },
    navigateToLoans () {
      this._viewedLoan = true
      this.persist()
      eventBus.emit('apps:online-banking:navigate_to_loans', {})
    },
    reviewPreApprovedOffers () {
      eventBus.emit('apps:online-banking:review_pre_approved_offers', {})
    },
    selectLowestRateProduct (productId) {
      eventBus.emit('apps:online-banking:select_lowest_rate_product', { productId })
    },
    startLoanApplication () {
      eventBus.emit('apps:online-banking:start_loan_application', {})
    },
    fillPersonalInformation (data) {
      eventBus.emit('apps:online-banking:fill_personal_information', { data })
    },
    uploadRequiredDocuments () {
      eventBus.emit('apps:online-banking:upload_required_documents', {})
    },
    reviewApplicationSummary () {
      eventBus.emit('apps:online-banking:review_application_summary', {})
    },
    submitApplication () {
      eventBus.emit('apps:online-banking:submit_application', {})
    },
    captureReferenceNumber () {
      eventBus.emit('apps:online-banking:capture_reference_number', {})
    },
    listAllAccounts () {
      eventBus.emit('apps:online-banking:list_all_accounts', {})
    },
    retrieveCurrentMonthTransactions () {
      eventBus.emit('apps:online-banking:retrieve_current_month_transactions', {})
    },
    crossReferenceTransfers () {
      eventBus.emit('apps:online-banking:cross_reference_transfers', {})
    },
    identifyAnomalies () {
      eventBus.emit('apps:online-banking:identify_anomalies', {})
    },
    gatherAnomalyDetails (anomalyIds) {
      eventBus.emit('apps:online-banking:gather_anomaly_details', { anomalyIds })
    },
    calculateTotalAnomalousValue (total) {
      eventBus.emit('apps:online-banking:calculate_total_anomalous_value', { total })
    },
    generateReconciliationReport () {
      eventBus.emit('apps:online-banking:generate_reconciliation_report', {})
    },
    flagHighValueAnomalies (threshold) {
      eventBus.emit('apps:online-banking:flag_high_value_anomalies', { threshold })
    },
    exportReport () {
      eventBus.emit('apps:online-banking:export_report', {})
    },

    // Additional RL task actions (emit event + set state for finalCheck)
    toggleDarkMode () {
      this.darkMode = true
      this.persist()
      eventBus.emit('apps:online-banking:toggle_dark_mode', {})
    },
    viewNotifications () {
      this.viewedNotifications = true
      this.persist()
      eventBus.emit('apps:online-banking:view_notifications', {})
    },
    markNotificationRead () {
      this.markedNotificationRead = true
      this.persist()
      eventBus.emit('apps:online-banking:mark_notification_read', {})
    },
    enterInvestmentsPage () {
      this.currentPage = 'funds'
      this.persist()
      eventBus.emit('apps:online-banking:enter_investments_page', {})
    },
    viewFundOverview () {
      eventBus.emit('apps:online-banking:view_fund_overview', {})
    },
    viewStockHoldings () {
      this.viewedStockHoldings = true
      this.persist()
      eventBus.emit('apps:online-banking:view_stock_holdings', {})
    },
    viewLoanDetails () {
      this.viewedLoanDetails = true
      this.persist()
      eventBus.emit('apps:online-banking:view_loan_details', {})
    },
    openAccountDetail () {
      this.openedAccountDetail = true
      this.persist()
      eventBus.emit('apps:online-banking:open_account_detail', {})
    },
    enterBillPayPage () {
      eventBus.emit('apps:online-banking:enter_bill_pay_page', {})
    },
    selectBiller (billerId) {
      eventBus.emit('apps:online-banking:select_biller', { billerId })
    },
    enterBillAmount (amount) {
      eventBus.emit('apps:online-banking:enter_bill_amount', { amount })
    },
    submitBillPay () {
      this.submittedBillPay = true
      this.persist()
      eventBus.emit('apps:online-banking:submit_bill_pay', {})
    },
    enterTransferPage () {
      eventBus.emit('apps:online-banking:enter_transfer_page', {})
    },
    selectFromAccount (accountId) {
      eventBus.emit('apps:online-banking:select_from_account', { accountId })
    },
    selectToAccount (accountId) {
      eventBus.emit('apps:online-banking:select_to_account', { accountId })
    },
    submitTransfer () {
      this.submittedTransfer = true
      this.persist()
      eventBus.emit('apps:online-banking:submit_transfer', {})
    },
    navigateToCreditCard () {
      eventBus.emit('apps:online-banking:navigate_to_credit_card', {})
    },
    viewCreditCardBalance () {
      this.viewedCreditCardBalance = true
      this.persist()
      eventBus.emit('apps:online-banking:view_credit_card_balance', {})
    },
    retrieveThreeMonthsData () {
      eventBus.emit('apps:online-banking:retrieve_three_months_data', {})
    },
    categorizeAndAggregateSpending () {
      eventBus.emit('apps:online-banking:categorize_and_aggregate_spending', {})
    },
    identifyTop3Categories () {
      eventBus.emit('apps:online-banking:identify_top_3_categories', {})
    },
    findLargestTransaction () {
      eventBus.emit('apps:online-banking:find_largest_transaction', {})
    },
    createBudgetPlan () {
      eventBus.emit('apps:online-banking:create_budget_plan', {})
    },
    setSpendingAlerts () {
      eventBus.emit('apps:online-banking:set_spending_alerts', {})
    },
    generateBudgetReport () {
      eventBus.emit('apps:online-banking:generate_budget_report', {})
    },
    saveReport () {
      eventBus.emit('apps:online-banking:save_report', {})
    },
  },
})
