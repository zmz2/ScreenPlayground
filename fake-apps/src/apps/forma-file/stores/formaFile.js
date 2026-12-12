import { defineStore } from 'pinia'
import {
  fetchAlleyRentalState,
  getDemoRentalState,
  persistAlleyRentalState,
} from '@/apps/forma-file/services/mockApi'
import { eventBus } from '@/shared/controller'
import { createSessionRng, pickByRng, randomInt, shuffleByRng } from '@/shared/utils/sessionRandom'

const sessionRng = createSessionRng()
let persistTimer = null

function clone (value) {
  return JSON.parse(JSON.stringify(value))
}

function toText (value, fallback = '') {
  const text = String(value || '').trim()
  return text || fallback
}

function toNumber (value, fallback = 0) {
  const number = Number(value)
  return Number.isFinite(number) ? number : fallback
}

function toDateText (value, fallback = '') {
  const text = toText(value, fallback)
  if (!text) {
    return ''
  }
  const parsed = new Date(text)
  if (Number.isNaN(parsed.getTime())) {
    return fallback
  }
  return text.slice(0, 10)
}

function makeId (prefix = 'id') {
  return `${prefix}-${Date.now()}-${randomInt(0, 0xFF_FF_FF, sessionRng).toString(16).slice(2, 8)}`
}

function todayText () {
  return new Date().toISOString().slice(0, 10)
}

function monthKey (value = '') {
  const text = toDateText(value, '')
  return text ? text.slice(0, 7) : ''
}

function createMonthTimeline (size = 6) {
  const months = []
  const cursor = new Date()
  cursor.setDate(1)
  for (let i = size - 1; i >= 0; i -= 1) {
    const copy = new Date(cursor)
    copy.setMonth(copy.getMonth() - i)
    const key = copy.toISOString().slice(0, 7)
    months.push({
      key,
      label: `${copy.getMonth() + 1} months`,
    })
  }
  return months
}

function getCycleMonths (payCycle = 'Monthly') {
  if (payCycle === 'Quarterly') {
    return 3
  }
  if (payCycle === 'Yearly') {
    return 12
  }
  return 1
}

function addMonths (dateText, months = 1) {
  const safe = toDateText(dateText, '')
  if (!safe) {
    return ''
  }
  const date = new Date(`${safe}T00:00:00`)
  if (Number.isNaN(date.getTime())) {
    return ''
  }
  date.setMonth(date.getMonth() + months)
  return date.toISOString().slice(0, 10)
}

function computeBillStatus (bill = {}, today = todayText()) {
  if (bill.status === 'Received') {
    return 'Received'
  }
  const dueDate = toDateText(bill.dueDate, '')
  if (!dueDate) {
    return 'Pending'
  }
  return dueDate < today ? 'Overdue' : 'Pending'
}

function normalizeProperty (input = {}) {
  return {
    id: toText(input.id, makeId('prop')),
    name: toText(input.name, 'Unnamed Property'),
    address: toText(input.address, ''),
    layout: toText(input.layout, ''),
    area: Math.max(0, toNumber(input.area, 0)),
    facilities: toText(input.facilities, ''),
    photoPaths: Array.isArray(input.photoPaths)
      ? input.photoPaths.map(item => toText(item)).filter(Boolean)
      : [],
    status: ['Rented', 'Vacant', 'Maintenance'].includes(input.status) ? input.status : 'Vacant',
    monthlyRent: Math.max(0, toNumber(input.monthlyRent, 0)),
    nextRentDate: toDateText(input.nextRentDate, ''),
    createdAt: toText(input.createdAt, new Date().toISOString()),
  }
}

function normalizeTenant (input = {}) {
  return {
    id: toText(input.id, makeId('tenant')),
    name: toText(input.name, 'Unnamed Tenant'),
    phone: toText(input.phone, ''),
    idCard: toText(input.idCard, ''),
    occupation: toText(input.occupation, ''),
    emergencyContact: toText(input.emergencyContact, ''),
    propertyId: toText(input.propertyId, ''),
    checkInDate: toDateText(input.checkInDate, ''),
    contractId: toText(input.contractId, ''),
    archived: Boolean(input.archived),
    moveOutDate: toDateText(input.moveOutDate, ''),
    moveOutSettle: toText(input.moveOutSettle, ''),
  }
}

function normalizeContract (input = {}) {
  return {
    id: toText(input.id, makeId('contract')),
    propertyId: toText(input.propertyId, ''),
    tenantId: toText(input.tenantId, ''),
    startDate: toDateText(input.startDate, ''),
    endDate: toDateText(input.endDate, ''),
    rent: Math.max(0, toNumber(input.rent, 0)),
    deposit: Math.max(0, toNumber(input.deposit, 0)),
    payCycle: ['Monthly', 'Quarterly', 'Yearly'].includes(input.payCycle) ? input.payCycle : 'Monthly',
    contractFiles: Array.isArray(input.contractFiles)
      ? input.contractFiles.map(item => toText(item)).filter(Boolean)
      : [],
    notes: toText(input.notes, ''),
    status: toText(input.status, 'Active'),
  }
}

function normalizeBill (input = {}) {
  const status = ['Pending', 'Received', 'Overdue'].includes(input.status) ? input.status : 'Pending'
  return {
    id: toText(input.id, makeId('bill')),
    propertyId: toText(input.propertyId, ''),
    tenantId: toText(input.tenantId, ''),
    contractId: toText(input.contractId, ''),
    receivableAmount: Math.max(0, toNumber(input.receivableAmount, 0)),
    receivedAmount: Math.max(0, toNumber(input.receivedAmount, 0)),
    dueDate: toDateText(input.dueDate, ''),
    receivedDate: toDateText(input.receivedDate, ''),
    paymentMethod: toText(input.paymentMethod, ''),
    status,
    notes: toText(input.notes, ''),
  }
}

function normalizeExpense (input = {}) {
  return {
    id: toText(input.id, makeId('exp')),
    date: toDateText(input.date, todayText()),
    type: ['Property', 'Utilities', 'Repair', 'Cleaning', 'Other'].includes(input.type) ? input.type : 'Other',
    amount: Math.max(0, toNumber(input.amount, 0)),
    propertyId: toText(input.propertyId, ''),
    note: toText(input.note, ''),
    receiptPaths: Array.isArray(input.receiptPaths)
      ? input.receiptPaths.map(item => toText(item)).filter(Boolean)
      : [],
  }
}

function normalizeRepair (input = {}) {
  return {
    id: toText(input.id, makeId('repair')),
    propertyId: toText(input.propertyId, ''),
    reportDate: toDateText(input.reportDate, todayText()),
    problem: toText(input.problem, ''),
    status: ['Pending', 'In Progress', 'Completed'].includes(input.status) ? input.status : 'Pending',
    handleDate: toDateText(input.handleDate, ''),
    cost: Math.max(0, toNumber(input.cost, 0)),
    note: toText(input.note, ''),
  }
}

function normalizeState (payload = {}) {
  return {
    properties: Array.isArray(payload.properties) ? payload.properties.map(item => normalizeProperty(item)) : [],
    tenants: Array.isArray(payload.tenants) ? payload.tenants.map(item => normalizeTenant(item)) : [],
    contracts: Array.isArray(payload.contracts) ? payload.contracts.map(item => normalizeContract(item)) : [],
    bills: Array.isArray(payload.bills) ? payload.bills.map(item => normalizeBill(item)) : [],
    expenses: Array.isArray(payload.expenses) ? payload.expenses.map(item => normalizeExpense(item)) : [],
    repairs: Array.isArray(payload.repairs) ? payload.repairs.map(item => normalizeRepair(item)) : [],
  }
}

function quoteCsv (value) {
  const text = String(value ?? '')
  if (text.includes(',') || text.includes('"') || text.includes('\n')) {
    return `"${text.replace(/"/g, '""')}"`
  }
  return text
}

function toCsv (headers = [], rows = []) {
  const head = headers.map(quoteCsv).join(',')
  const body = rows.map(row => row.map(quoteCsv).join(',')).join('\n')
  return body ? `${head}\n${body}` : `${head}\n`
}

function triggerDownload ({ fileName = 'export.txt', content = '', type = 'text/plain;charset=utf-8' }) {
  if (typeof document === 'undefined') {
    return { ok: false, reason: 'no_document' }
  }

  const blob = new Blob([content], { type })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = fileName
  anchor.style.display = 'none'
  document.body.append(anchor)
  anchor.click()
  anchor.remove()
  URL.revokeObjectURL(url)
  return { ok: true, fileName, size: blob.size }
}

function schedulePersist (store, delay = 120) {
  if (persistTimer) {
    clearTimeout(persistTimer)
  }

  persistTimer = setTimeout(() => {
    store.persist().catch(() => {})
  }, delay)
}

let checkInTimer = null
let rentTimer = null

export const useFormaFileStore = defineStore('forma-file-app', {
  state: () => ({
    loading: false,
    hydrated: false,

    properties: [],
    tenants: [],
    contracts: [],
    bills: [],
    expenses: [],
    repairs: [],

    propertySearch: '',
    billFilter: 'All',
    selectedPropertyId: '',
    selectedBillId: '',

    viewCount: 0,
    collectRentCount: 0,
    exportCount: 0,
    backupCount: 0,
    restoreCount: 0,
    resetCount: 0,
    quickCheckInCount: 0,
    expenseAddCount: 0,
    repairAddCount: 0,
    propertyAddCount: 0,
    checkoutCount: 0,

    lastActionText: 'Ready',
  }),
  getters: {
    propertyMap (state) {
      const items = Array.isArray(state.properties) ? state.properties : []
      return new Map(items.map(item => [item.id, item]))
    },
    tenantMap (state) {
      const items = Array.isArray(state.tenants) ? state.tenants : []
      return new Map(items.map(item => [item.id, item]))
    },
    contractMap (state) {
      const items = Array.isArray(state.contracts) ? state.contracts : []
      return new Map(items.map(item => [item.id, item]))
    },
    totalProperties (state) {
      const items = Array.isArray(state.properties) ? state.properties : []
      return items.length
    },
    rentedProperties (state) {
      const items = Array.isArray(state.properties) ? state.properties : []
      return items.filter(item => item.status === 'Rented').length
    },
    vacantProperties (state) {
      const items = Array.isArray(state.properties) ? state.properties : []
      return items.filter(item => item.status === 'Vacant').length
    },
    maintenanceProperties (state) {
      const items = Array.isArray(state.properties) ? state.properties : []
      return items.filter(item => item.status === 'Maintenance').length
    },
    occupancyRate () {
      if (!this.totalProperties) {
        return 0
      }
      return Math.round((this.rentedProperties / this.totalProperties) * 100)
    },
    filteredProperties (state) {
      const query = String(state.propertySearch || '').trim().toLowerCase()
      if (!query) {
        return [...state.properties].sort((a, b) => String(a.name).localeCompare(String(b.name), 'zh'))
      }
      return state.properties
        .filter(item => {
          const text = `${item.name}|${item.address}|${item.layout}`.toLowerCase()
          return text.includes(query)
        })
        .sort((a, b) => String(a.name).localeCompare(String(b.name), 'zh'))
    },
    propertyCards () {
      return this.filteredProperties.map(property => {
        const activeContract = this.contracts.find(item => item.propertyId === property.id && item.status !== 'Ended') || null
        const tenant = activeContract ? this.tenantMap.get(activeContract.tenantId) : null
        return {
          ...property,
          tenantName: tenant?.name || '--',
          contractId: activeContract?.id || '',
        }
      })
    },
    decoratedBills (state) {
      const today = todayText()
      return state.bills
        .map(item => {
          const status = computeBillStatus(item, today)
          const property = this.propertyMap.get(item.propertyId)
          const tenant = this.tenantMap.get(item.tenantId)
          return {
            ...item,
            status,
            propertyName: property?.name || 'Unknown Property',
            tenantName: tenant?.name || 'Unknown Tenant',
            isOverdue: status === 'Overdue',
          }
        })
        .sort((a, b) => String(a.dueDate).localeCompare(String(b.dueDate)))
    },
    filteredBills (state) {
      if (state.billFilter === 'All') {
        return this.decoratedBills
      }
      return this.decoratedBills.filter(item => item.status === state.billFilter)
    },
    overdueBills () {
      return this.decoratedBills.filter(item => item.status === 'Overdue')
    },
    monthFinance () {
      const currentMonth = monthKey(todayText())
      const receivable = this.decoratedBills
        .filter(item => monthKey(item.dueDate) === currentMonth)
        .reduce((sum, item) => sum + Number(item.receivableAmount || 0), 0)

      const received = this.decoratedBills
        .filter(item => monthKey(item.receivedDate) === currentMonth)
        .reduce((sum, item) => sum + Number(item.receivedAmount || 0), 0)

      const overdue = this.decoratedBills
        .filter(item => item.status === 'Overdue')
        .reduce((sum, item) => sum + Number(item.receivableAmount || 0), 0)

      const rate = receivable > 0 ? (received / receivable) * 100 : 0
      return {
        receivable,
        received,
        overdue,
        rate,
      }
    },
    expiringContracts (state) {
      const today = Date.now()
      const threshold = new Date()
      threshold.setDate(threshold.getDate() + 30)
      const max = threshold.getTime()

      return state.contracts
        .filter(item => item.status !== 'Ended')
        .filter(item => {
          const end = new Date(item.endDate).getTime()
          return Number.isFinite(end) && end >= today && end <= max
        })
        .map(item => {
          const property = this.propertyMap.get(item.propertyId)
          const tenant = this.tenantMap.get(item.tenantId)
          return {
            ...item,
            propertyName: property?.name || 'Unknown Property',
            tenantName: tenant?.name || 'Unknown Tenant',
          }
        })
        .sort((a, b) => String(a.endDate).localeCompare(String(b.endDate)))
    },
    pendingRepairs () {
      return this.repairs
        .filter(item => item.status !== 'Completed')
        .map(item => ({
          ...item,
          propertyName: this.propertyMap.get(item.propertyId)?.name || 'Unknown Property',
        }))
        .sort((a, b) => String(a.reportDate).localeCompare(String(b.reportDate)))
    },
    staleRepairs () {
      const threshold = new Date()
      threshold.setDate(threshold.getDate() - 7)
      const thresholdText = threshold.toISOString().slice(0, 10)
      return this.pendingRepairs.filter(item => toDateText(item.reportDate, '') <= thresholdText)
    },
    todoItems () {
      const items = []
      for (const contract of this.expiringContracts) {
        items.push({
          id: `todo-contract-${contract.id}`,
          type: 'Contract Expiring',
          title: `${contract.propertyName} · ${contract.tenantName}`,
          desc: `Contract expiring on ${contract.endDate}`,
          level: 'Reminder',
        })
      }
      for (const bill of this.overdueBills) {
        items.push({
          id: `todo-bill-${bill.id}`,
          type: 'Overdue Bill',
          title: `${bill.propertyName} · ${bill.tenantName}`,
          desc: `Receivable ¥${Number(bill.receivableAmount || 0).toFixed(2)}, due ${bill.dueDate}`,
          level: 'Urgent',
        })
      }
      for (const repair of this.staleRepairs) {
        items.push({
          id: `todo-repair-${repair.id}`,
          type: 'Repair Pending',
          title: repair.propertyName,
          desc: `${repair.problem} (Report date ${repair.reportDate})`,
          level: 'Reminder',
        })
      }
      return items.slice(0, 12)
    },
    monthExpenseTotal () {
      const currentMonth = monthKey(todayText())
      return this.expenses
        .filter(item => monthKey(item.date) === currentMonth)
        .reduce((sum, item) => sum + Number(item.amount || 0), 0)
    },
    monthIncomeTotal () {
      const currentMonth = monthKey(todayText())
      return this.decoratedBills
        .filter(item => monthKey(item.receivedDate) === currentMonth)
        .reduce((sum, item) => sum + Number(item.receivedAmount || 0), 0)
    },
    expenseByType () {
      const map = new Map()
      for (const item of this.expenses) {
        const type = toText(item.type, 'Other')
        map.set(type, (map.get(type) || 0) + Number(item.amount || 0))
      }
      return [...map.entries()]
        .map(([type, amount]) => ({ type, amount }))
        .sort((a, b) => b.amount - a.amount)
    },
    monthlyTrend () {
      const timeline = createMonthTimeline(6)
      return timeline.map(item => {
        const income = this.decoratedBills
          .filter(bill => monthKey(bill.receivedDate) === item.key)
          .reduce((sum, bill) => sum + Number(bill.receivedAmount || 0), 0)
        const expense = this.expenses
          .filter(exp => monthKey(exp.date) === item.key)
          .reduce((sum, exp) => sum + Number(exp.amount || 0), 0)
        return {
          ...item,
          income,
          expense,
        }
      })
    },
    latestExpenses () {
      return [...this.expenses]
        .sort((a, b) => String(b.date).localeCompare(String(a.date)))
        .slice(0, 12)
        .map(item => ({
          ...item,
          propertyName: this.propertyMap.get(item.propertyId)?.name || 'Common Expense',
        }))
    },
    latestRepairs () {
      return [...this.repairs]
        .sort((a, b) => String(b.reportDate).localeCompare(String(a.reportDate)))
        .slice(0, 12)
        .map(item => ({
          ...item,
          propertyName: this.propertyMap.get(item.propertyId)?.name || 'Unknown Property',
        }))
    },
  },
  actions: {
    setPropertySearch (value = '') {
      this.propertySearch = String(value || '')
      eventBus.emit('apps:forma-file:search_property', {
        query: this.propertySearch,
      })
    },
    setBillFilter (filter = 'All') {
      const allowed = ['All', 'Pending', 'Received', 'Overdue']
      this.billFilter = allowed.includes(filter) ? filter : 'All'
      eventBus.emit('apps:forma-file:set_bill_filter', {
        filter: this.billFilter,
      })
    },
    markViewed () {
      this.viewCount += 1
      eventBus.emit('apps:forma-file:view', {
        count: this.viewCount,
      })
      eventBus.emit('apps:forma-file:view_property_list', { target: 'property_list' })
      eventBus.emit('apps:forma-file:view_property_detail', { target: 'property_detail' })
    },
    replaceState (payload = {}) {
      const normalized = normalizeState(payload)
      this.properties = normalized.properties
      this.tenants = normalized.tenants
      this.contracts = normalized.contracts
      this.bills = normalized.bills
      this.expenses = normalized.expenses
      this.repairs = normalized.repairs
      this.recalculateBillStatuses(false)

      if (!this.selectedBillId || !this.bills.some(item => item.id === this.selectedBillId)) {
        this.selectedBillId = this.bills[0]?.id || ''
      }
    },
    async hydrate (force = false) {
      if (this.loading) {
        return
      }
      if (this.hydrated && !force) {
        return
      }

      this.loading = true
      try {
        const payload = await fetchAlleyRentalState()
        this.replaceState(payload)
        this.hydrated = true
        this.lastActionText = 'Synchronized, to-do items ready.'
      } finally {
        this.loading = false
      }
    },
    async persist () {
      try {
        const saved = await persistAlleyRentalState({
          properties: clone(this.properties),
          tenants: clone(this.tenants),
          contracts: clone(this.contracts),
          bills: clone(this.bills),
          expenses: clone(this.expenses),
          repairs: clone(this.repairs),
        })
        this.replaceState(saved)
        return saved
      } catch {
        this.lastActionText = 'Save failed, please check network and retry'
        return null
      }
    },
    recalculateBillStatuses (shouldPersist = true) {
      const today = todayText()
      let changed = 0

      this.bills = this.bills.map(item => {
        const nextStatus = computeBillStatus(item, today)
        if (nextStatus === item.status) {
          return item
        }
        changed += 1
        return {
          ...item,
          status: nextStatus,
        }
      })

      if (changed > 0 && shouldPersist) {
        schedulePersist(this)
      }
      return changed
    },
    saveProperty (payload = {}) {
      const normalized = normalizeProperty(payload)
      const index = this.properties.findIndex(item => item.id === normalized.id)
      if (index === -1) {
        this.properties.unshift(normalized)
        this.selectedPropertyId = normalized.id
        this.propertyAddCount += 1
        this.lastActionText = `Property added: ${normalized.name}`
      } else {
        this.properties.splice(index, 1, normalized)
        this.lastActionText = `Property updated: ${normalized.name}`
      }

      schedulePersist(this)
      eventBus.emit('apps:forma-file:save_property', {
        id: normalized.id,
        status: normalized.status,
      })
      return normalized.id
    },
    deleteProperty (propertyId = '') {
      const id = toText(propertyId)
      if (!id) {
        return false
      }

      const property = this.properties.find(item => item.id === id)
      if (!property) {
        return false
      }

      this.properties = this.properties.filter(item => item.id !== id)
      this.contracts = this.contracts.filter(item => item.propertyId !== id)
      this.bills = this.bills.filter(item => item.propertyId !== id)
      this.expenses = this.expenses.filter(item => item.propertyId !== id)
      this.repairs = this.repairs.filter(item => item.propertyId !== id)
      this.tenants = this.tenants.map(item => {
        if (item.propertyId !== id) {
          return item
        }
        return {
          ...item,
          archived: true,
          moveOutDate: todayText(),
          moveOutSettle: item.moveOutSettle || 'Auto-archive after property deletion',
          propertyId: '',
        }
      })

      if (this.selectedPropertyId === id) {
        this.selectedPropertyId = this.properties[0]?.id || ''
      }

      this.lastActionText = `Property deleted: ${property.name}`
      schedulePersist(this)
      eventBus.emit('apps:forma-file:delete_property', {
        id,
      })
      return true
    },
    saveTenant (payload = {}) {
      const normalized = normalizeTenant(payload)
      const index = this.tenants.findIndex(item => item.id === normalized.id)
      if (index === -1) {
        this.tenants.unshift(normalized)
      } else {
        this.tenants.splice(index, 1, normalized)
      }

      this.lastActionText = `Tenant profile saved: ${normalized.name}`
      schedulePersist(this)
      eventBus.emit('apps:forma-file:save_tenant', {
        id: normalized.id,
      })
      return normalized.id
    },
    saveContract (payload = {}) {
      const normalized = normalizeContract(payload)
      const index = this.contracts.findIndex(item => item.id === normalized.id)
      if (index === -1) {
        this.contracts.unshift(normalized)
      } else {
        this.contracts.splice(index, 1, normalized)
      }

      const property = this.properties.find(item => item.id === normalized.propertyId)
      if (property) {
        property.monthlyRent = normalized.rent
        property.status = normalized.status === 'Ended' ? 'Vacant' : 'Rented'
        property.nextRentDate = this.findNextRentDateByContract(normalized.id)
      }

      this.lastActionText = `Contract saved: ${normalized.id}`
      schedulePersist(this)
      eventBus.emit('apps:forma-file:save_contract', {
        id: normalized.id,
      })
      return normalized.id
    },
    findNextRentDateByContract (contractId = '') {
      const contract = this.contracts.find(item => item.id === contractId)
      if (!contract) {
        return ''
      }
      const unpaid = this.decoratedBills
        .filter(item => item.contractId === contractId && item.status !== 'Received')
        .sort((a, b) => String(a.dueDate).localeCompare(String(b.dueDate)))[0]
      if (unpaid?.dueDate) {
        return unpaid.dueDate
      }
      return addMonths(todayText(), getCycleMonths(contract.payCycle))
    },
    createCheckIn (payload = {}) {
      if (checkInTimer) {
        return { ok: false, reason: 'busy' }
      }
      checkInTimer = setTimeout(() => {
        checkInTimer = null
      }, 800)
      const propertyId = toText(payload.propertyId)
      const property = this.properties.find(item => item.id === propertyId)
      if (!property) {
        return { ok: false, reason: 'missing_property' }
      }

      const tenantId = makeId('tenant')
      const contractId = makeId('contract')
      const billId = makeId('bill')
      const checkInDate = toDateText(payload.checkInDate, todayText())
      const payCycle = ['Monthly', 'Quarterly', 'Yearly'].includes(payload.payCycle) ? payload.payCycle : 'Monthly'
      const rent = Math.max(0, toNumber(payload.rent, property.monthlyRent || 0))
      const dueDate = toDateText(payload.firstDueDate, addMonths(checkInDate, getCycleMonths(payCycle)))

      const tenant = normalizeTenant({
        id: tenantId,
        name: payload.tenantName,
        phone: payload.phone,
        idCard: payload.idCard,
        occupation: payload.occupation,
        emergencyContact: payload.emergencyContact,
        propertyId,
        checkInDate,
        contractId,
        archived: false,
      })

      const contract = normalizeContract({
        id: contractId,
        propertyId,
        tenantId,
        startDate: checkInDate,
        endDate: payload.endDate,
        rent,
        deposit: payload.deposit,
        payCycle,
        notes: payload.notes,
        status: 'Active',
      })

      const bill = normalizeBill({
        id: billId,
        propertyId,
        tenantId,
        contractId,
        receivableAmount: rent,
        receivedAmount: 0,
        dueDate,
        receivedDate: '',
        paymentMethod: '',
        status: computeBillStatus({ dueDate, status: 'Pending' }),
        notes: 'Auto-generated at check-in',
      })

      this.tenants.unshift(tenant)
      this.contracts.unshift(contract)
      this.bills.unshift(bill)

      property.status = 'Rented'
      property.monthlyRent = rent
      property.nextRentDate = dueDate

      this.quickCheckInCount += 1
      this.lastActionText = `Check-in completed: ${tenant.name} -> ${property.name}`
      schedulePersist(this)
      eventBus.emit('apps:forma-file:check_in', {
        propertyId,
        tenantId,
        contractId,
      })
      return { ok: true, propertyId, tenantId, contractId, billId }
    },
    saveBill (payload = {}) {
      const normalized = normalizeBill(payload)
      normalized.status = computeBillStatus(normalized)
      const index = this.bills.findIndex(item => item.id === normalized.id)
      if (index === -1) {
        this.bills.unshift(normalized)
      } else {
        this.bills.splice(index, 1, normalized)
      }
      if (normalized.propertyId) {
        const property = this.properties.find(item => item.id === normalized.propertyId)
        if (property && normalized.status !== 'Received') {
          property.nextRentDate = normalized.dueDate
        }
      }

      this.lastActionText = `Bill saved: ${normalized.id}`
      schedulePersist(this)
      eventBus.emit('apps:forma-file:save_bill', {
        id: normalized.id,
        status: normalized.status,
      })
      return normalized.id
    },
    registerRentReceipt (billId = '', payload = {}) {
      if (rentTimer) {
        return false
      }
      rentTimer = setTimeout(() => {
        rentTimer = null
      }, 800)
      const target = this.bills.find(item => item.id === billId)
      if (!target) {
        return false
      }

      const receivedDate = toDateText(payload.receivedDate, todayText())
      const receivedAmount = Math.max(0, toNumber(payload.receivedAmount, target.receivableAmount || 0))
      const paymentMethod = toText(payload.paymentMethod, 'Bank Transfer')

      target.receivedAmount = receivedAmount
      target.receivedDate = receivedDate
      target.paymentMethod = paymentMethod
      target.status = 'Received'

      const contract = this.contracts.find(item => item.id === target.contractId)
      if (contract) {
        const cycle = getCycleMonths(contract.payCycle)
        const nextDueDate = addMonths(target.dueDate, cycle)
        if (nextDueDate && (!contract.endDate || nextDueDate <= contract.endDate)) {
          const exists = this.bills.some(item => item.contractId === contract.id && item.dueDate === nextDueDate)
          if (!exists) {
            const newBill = normalizeBill({
              id: makeId('bill'),
              propertyId: target.propertyId,
              tenantId: target.tenantId,
              contractId: target.contractId,
              receivableAmount: contract.rent,
              receivedAmount: 0,
              dueDate: nextDueDate,
              receivedDate: '',
              paymentMethod: '',
              status: computeBillStatus({ dueDate: nextDueDate, status: 'Pending' }),
              notes: 'Auto-generate next period after rent collection',
            })
            this.bills.unshift(newBill)
          }
          const property = this.properties.find(item => item.id === target.propertyId)
          if (property) {
            property.nextRentDate = nextDueDate
            property.status = 'Rented'
          }
        }
      }

      this.collectRentCount += 1
      this.selectedBillId = target.id
      this.lastActionText = `Rent collection registered: ${billId}`
      schedulePersist(this)
      eventBus.emit('apps:forma-file:collect_rent', {
        billId,
        receivedAmount,
      })
      return true
    },
    deleteBill (billId = '') {
      const before = this.bills.length
      this.bills = this.bills.filter(item => item.id !== billId)
      if (before === this.bills.length) {
        return false
      }
      this.lastActionText = 'Bill deleted'
      schedulePersist(this)
      eventBus.emit('apps:forma-file:delete_bill', {
        billId,
      })
      return true
    },
    saveExpense (payload = {}) {
      const normalized = normalizeExpense(payload)
      const index = this.expenses.findIndex(item => item.id === normalized.id)
      if (index === -1) {
        this.expenses.unshift(normalized)
        this.expenseAddCount += 1
      } else {
        this.expenses.splice(index, 1, normalized)
      }

      this.lastActionText = `Expense recorded: ${normalized.type} ¥${normalized.amount.toFixed(2)}`
      schedulePersist(this)
      eventBus.emit('apps:forma-file:save_expense', {
        id: normalized.id,
        type: normalized.type,
        amount: normalized.amount,
      })
      return normalized.id
    },
    deleteExpense (expenseId = '') {
      const before = this.expenses.length
      this.expenses = this.expenses.filter(item => item.id !== expenseId)
      if (before === this.expenses.length) {
        return false
      }
      this.lastActionText = 'Expense record deleted'
      schedulePersist(this)
      eventBus.emit('apps:forma-file:delete_expense', {
        expenseId,
      })
      return true
    },
    saveRepair (payload = {}) {
      const normalized = normalizeRepair(payload)
      const index = this.repairs.findIndex(item => item.id === normalized.id)
      if (index === -1) {
        this.repairs.unshift(normalized)
        this.repairAddCount += 1
      } else {
        this.repairs.splice(index, 1, normalized)
      }

      // Sync property status: set to "Pending Repair" when there are pending work orders, restore to rented/vacant when all completed
      if (normalized.propertyId) {
        const property = this.properties.find(item => item.id === normalized.propertyId)
        if (property) {
          if (normalized.status !== 'Completed') {
            property.status = 'Pending Repair'
          }
          if (normalized.status === 'Completed') {
            const hasPending = this.repairs.some(item => item.propertyId === property.id && item.status !== 'Completed')
            if (!hasPending) {
              const hasActiveContract = this.contracts.some(item => item.propertyId === property.id && item.status !== 'Ended')
              property.status = hasActiveContract ? 'Rented' : 'Vacant'
            }
          }
        }
      }

      this.lastActionText = `Repair work order saved: ${normalized.problem || normalized.id}`
      schedulePersist(this)
      eventBus.emit('apps:forma-file:save_repair', {
        id: normalized.id,
        status: normalized.status,
      })
      return normalized.id
    },
    updateRepairStatus (repairId = '', status = 'Pending') {
      const target = this.repairs.find(item => item.id === repairId)
      if (!target) {
        return false
      }
      const allowed = ['Pending', 'In Progress', 'Completed']
      const next = allowed.includes(status) ? status : 'Pending'
      target.status = next
      if (next === 'Completed' && !target.handleDate) {
        target.handleDate = todayText()
      }

      // Sync property status: set to "Pending Repair" when there are pending work orders, restore to rented/vacant when all completed
      if (target.propertyId) {
        const property = this.properties.find(item => item.id === target.propertyId)
        if (property) {
          if (next !== 'Completed') {
            property.status = 'Pending Repair'
          }
          if (next === 'Completed') {
            const hasPending = this.repairs.some(item => item.propertyId === property.id && item.status !== 'Completed')
            if (!hasPending) {
              const hasActiveContract = this.contracts.some(item => item.propertyId === property.id && item.status !== 'Ended')
              property.status = hasActiveContract ? 'Rented' : 'Vacant'
            }
          }
        }
      }

      this.lastActionText = `Repair status updated: ${next}`
      schedulePersist(this)
      eventBus.emit('apps:forma-file:update_repair_status', {
        repairId,
        status: next,
      })
      return true
    },
    deleteRepair (repairId = '') {
      const target = this.repairs.find(item => item.id === repairId)
      const propertyId = target?.propertyId || ''
      const before = this.repairs.length
      this.repairs = this.repairs.filter(item => item.id !== repairId)
      if (before === this.repairs.length) {
        return false
      }

      // Sync property status: after deleting work order, check if there are other incomplete work orders
      if (propertyId) {
        const property = this.properties.find(item => item.id === propertyId)
        if (property && property.status === 'Pending Repair') {
          const hasPending = this.repairs.some(item => item.propertyId === propertyId && item.status !== 'Completed')
          if (!hasPending) {
            const hasActiveContract = this.contracts.some(item => item.propertyId === propertyId && item.status !== 'Ended')
            property.status = hasActiveContract ? 'Rented' : 'Vacant'
          }
        }
      }

      this.lastActionText = 'Repair work order deleted'
      schedulePersist(this)
      eventBus.emit('apps:forma-file:delete_repair', {
        repairId,
      })
      return true
    },
    checkoutTenant (tenantId = '', payload = {}) {
      const tenant = this.tenants.find(item => item.id === tenantId)
      if (!tenant) {
        return false
      }

      tenant.archived = true
      tenant.moveOutDate = toDateText(payload.moveOutDate, todayText())
      tenant.moveOutSettle = toText(payload.settle, '')

      const contract = this.contracts.find(item => item.id === tenant.contractId)
      if (contract) {
        contract.status = 'Ended'
        if (tenant.moveOutDate) {
          contract.endDate = tenant.moveOutDate
        }
      }

      const property = this.properties.find(item => item.id === tenant.propertyId)
      if (property) {
        property.status = 'Vacant'
        property.nextRentDate = ''
      }

      tenant.propertyId = ''
      this.lastActionText = `Move-out processed: ${tenant.name}`
      this.checkoutCount += 1
      schedulePersist(this)
      eventBus.emit('apps:forma-file:checkout', {
        tenantId,
      })
      return true
    },
    exportCsvReport () {
      const sections = []
      sections.push('# Alley Manager Data Export (CSV)')
      sections.push(`Export Time,${new Date().toISOString()}`, '')

      const propertyCsv = toCsv(
        ['id', 'Name', 'Address', 'Layout', 'Area', 'Status', 'Monthly Rent', 'Next Rent Date', 'Facilities'],
        this.properties.map(item => [
          item.id,
          item.name,
          item.address,
          item.layout,
          item.area,
          item.status,
          item.monthlyRent,
          item.nextRentDate,
          item.facilities,
        ]),
      )

      const tenantCsv = toCsv(
        ['id', 'Name', 'Phone', 'ID Card', 'Occupation', 'Emergency Contact', 'Property ID', 'Check-in Date', 'Contract ID', 'Archived'],
        this.tenants.map(item => [
          item.id,
          item.name,
          item.phone,
          item.idCard,
          item.occupation,
          item.emergencyContact,
          item.propertyId,
          item.checkInDate,
          item.contractId,
          item.archived ? 'Yes' : 'No',
        ]),
      )

      const contractCsv = toCsv(
        ['id', 'Property ID', 'Tenant ID', 'Start Date', 'End Date', 'Rent', 'Deposit', 'Pay Cycle', 'Status', 'Notes'],
        this.contracts.map(item => [
          item.id,
          item.propertyId,
          item.tenantId,
          item.startDate,
          item.endDate,
          item.rent,
          item.deposit,
          item.payCycle,
          item.status,
          item.notes,
        ]),
      )

      const billCsv = toCsv(
        ['id', 'Property ID', 'Tenant ID', 'Contract ID', 'Receivable Amount', 'Received Amount', 'Due Date', 'Received Date', 'Status', 'Payment Method', 'Notes'],
        this.decoratedBills.map(item => [
          item.id,
          item.propertyId,
          item.tenantId,
          item.contractId,
          item.receivableAmount,
          item.receivedAmount,
          item.dueDate,
          item.receivedDate,
          item.status,
          item.paymentMethod,
          item.notes,
        ]),
      )

      const expenseCsv = toCsv(
        ['id', 'Date', 'Type', 'Amount', 'Property ID', 'Notes'],
        this.expenses.map(item => [
          item.id,
          item.date,
          item.type,
          item.amount,
          item.propertyId,
          item.note,
        ]),
      )

      const repairCsv = toCsv(
        ['id', 'Property ID', 'Report Date', 'Problem Description', 'Status', 'Handle Date', 'Cost', 'Notes'],
        this.repairs.map(item => [
          item.id,
          item.propertyId,
          item.reportDate,
          item.problem,
          item.status,
          item.handleDate,
          item.cost,
          item.note,
        ]),
      )

      sections.push('[Properties]', propertyCsv, '', '[Tenants]', tenantCsv, '', '[Contracts]', contractCsv, '', '[Bills]', billCsv, '', '[Expenses]', expenseCsv, '', '[Repairs]', repairCsv)

      const content = `${sections.join('\n')}\n`
      const fileName = `AlleyManager-DataExport-${todayText()}.csv`
      const result = triggerDownload({
        fileName,
        content,
        type: 'text/csv;charset=utf-8',
      })

      if (result.ok) {
        this.exportCount += 1
        this.lastActionText = `CSV exported: ${fileName}`
        eventBus.emit('apps:forma-file:export_csv', {
          count: this.exportCount,
          fileName,
        })
      }
      return result
    },
    exportBackupJson () {
      const payload = {
        exportedAt: new Date().toISOString(),
        app: 'Alley Manager',
        version: 1,
        state: {
          properties: this.properties,
          tenants: this.tenants,
          contracts: this.contracts,
          bills: this.bills,
          expenses: this.expenses,
          repairs: this.repairs,
        },
      }
      const content = `${JSON.stringify(payload, null, 2)}\n`
      const fileName = `AlleyManager-Backup-${todayText()}.json`
      const result = triggerDownload({
        fileName,
        content,
        type: 'application/json;charset=utf-8',
      })

      if (result.ok) {
        this.backupCount += 1
        this.lastActionText = `Backup exported: ${fileName}`
        eventBus.emit('apps:forma-file:export_backup', {
          count: this.backupCount,
          fileName,
        })
      }
      return result
    },
    async restoreFromBackupText (text = '') {
      try {
        const parsed = JSON.parse(String(text || '{}'))
        const payload = parsed?.state || parsed
        const saved = await persistAlleyRentalState(payload)
        this.replaceState(saved)
        this.restoreCount += 1
        this.lastActionText = 'Backup restored successfully'
        eventBus.emit('apps:forma-file:restore_backup', {
          count: this.restoreCount,
        })
        return { ok: true }
      } catch {
        return { ok: false, reason: 'invalid_json' }
      }
    },
    async resetAllData () {
      const demo = getDemoRentalState()
      const saved = await persistAlleyRentalState(demo)
      this.replaceState(saved)
      this.resetCount += 1
      this.lastActionText = 'Ledger data reset to initial state'
      eventBus.emit('apps:forma-file:reset_data', {
        count: this.resetCount,
      })
    },
  },
})

eventBus.on('controller:collect', ({ app }) => {
  if (app !== 'forma-file') {
    return
  }
  const store = useFormaFileStore()

  eventBus.emit('task:collected', {
    app: 'forma-file',
    state: {
      totalProperties: store.totalProperties,
      rentedProperties: store.rentedProperties,
      vacantProperties: store.vacantProperties,
      maintenanceProperties: store.maintenanceProperties,
      occupancyRate: store.occupancyRate,
      receivableMonth: Number(store.monthFinance.receivable.toFixed(2)),
      receivedMonth: Number(store.monthFinance.received.toFixed(2)),
      overdueTotal: Number(store.monthFinance.overdue.toFixed(2)),
      collectionRate: Number(store.monthFinance.rate.toFixed(2)),
      overdueCount: store.overdueBills.length,
      pendingRepairs: store.pendingRepairs.length,
      todoCount: store.todoItems.length,
      expenseCount: store.expenses.length,
      repairCount: store.repairs.length,
      billCount: store.bills.length,
      contractCount: store.contracts.length,
      tenantCount: store.tenants.length,
      currentBillFilter: store.billFilter,
      propertySearchActive: Boolean(store.propertySearch.trim()),
      viewCount: store.viewCount,
      collectRentCount: store.collectRentCount,
      exportCount: store.exportCount,
      backupCount: store.backupCount,
      restoreCount: store.restoreCount,
      resetCount: store.resetCount,
      quickCheckInCount: store.quickCheckInCount,
      expenseAddCount: store.expenseAddCount,
      repairAddCount: store.repairAddCount,
      propertyAddCount: store.propertyAddCount,
      checkoutCount: store.checkoutCount,
    },
  })
})
