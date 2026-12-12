import { chance, createSessionRng, pickByRng, randomInt } from '@/shared/utils/sessionRandom'

const STORAGE_KEY = 'fakeapps:alley-rental-manager:v1'

const PROPERTY_STATUS = new Set(['Rented', 'Vacant', 'Maintenance'])
const BILL_STATUS = new Set(['Pending', 'Received', 'Overdue'])
const REPAIR_STATUS = new Set(['Pending', 'In Progress', 'Completed'])
const EXPENSE_TYPES = new Set(['Property', 'Utilities', 'Repair', 'Cleaning', 'Other'])
const PAY_CYCLE = new Set(['Monthly', 'Quarterly', 'Yearly'])

const seedState = {
  properties: [
    {
      id: 'prop-a201',
      name: 'Wutongli A-201',
      address: '88 Binhe Road, Wutongli A Building, Unit 201',
      layout: '2BR 1LR',
      area: 78,
      facilities: 'AC, Refrigerator, Washer, Water Heater, Bed, Wardrobe',
      photoPaths: ['local://photos/prop-a201-living.jpg'],
      status: 'Rented',
      monthlyRent: 4200,
      nextRentDate: '2026-03-08',
      createdAt: '2026-01-01T10:00:00.000Z',
    },
    {
      id: 'prop-b302',
      name: 'Qinghe Lane 5-302',
      address: 'Qinghe Lane 5, Unit 302',
      layout: '1BR 1LR',
      area: 52,
      facilities: 'AC, Water Heater, Range Hood, Bed, Desk',
      photoPaths: ['local://photos/prop-b302-bedroom.jpg'],
      status: 'Vacant',
      monthlyRent: 3200,
      nextRentDate: '',
      createdAt: '2026-01-05T09:00:00.000Z',
    },
    {
      id: 'prop-c1104',
      name: 'South City Apartment 1-1104',
      address: '66 South Avenue, Building 1, Unit 1104',
      layout: '3BR 1LR',
      area: 96,
      facilities: 'AC, Refrigerator, Washer, Sofa, TV, Gas Stove',
      photoPaths: ['local://photos/prop-c1104-hall.jpg'],
      status: 'Maintenance',
      monthlyRent: 5600,
      nextRentDate: '',
      createdAt: '2026-01-10T11:00:00.000Z',
    },
  ],
  tenants: [
    {
      id: 'tenant-li',
      name: 'Li Jiacheng',
      phone: '13800001234',
      idCard: '440101199112120031',
      occupation: 'Product Manager',
      emergencyContact: 'Li Li 13900001111',
      propertyId: 'prop-a201',
      checkInDate: '2025-12-08',
      contractId: 'contract-li-a201',
      archived: false,
    },
    {
      id: 'tenant-zhao',
      name: 'Zhao Min',
      phone: '13700004567',
      idCard: '',
      occupation: 'Graphic Designer',
      emergencyContact: 'Zhao Hui 13600008888',
      propertyId: 'prop-old-archive',
      checkInDate: '2025-07-10',
      contractId: 'contract-zhao-old',
      archived: true,
    },
  ],
  contracts: [
    {
      id: 'contract-li-a201',
      propertyId: 'prop-a201',
      tenantId: 'tenant-li',
      startDate: '2025-12-08',
      endDate: '2026-12-07',
      rent: 4200,
      deposit: 4200,
      payCycle: 'Monthly',
      contractFiles: ['local://contracts/contract-li-a201.pdf'],
      notes: 'Rent due before the 8th of each month.',
      status: 'Active',
    },
    {
      id: 'contract-zhao-old',
      propertyId: 'prop-old-archive',
      tenantId: 'tenant-zhao',
      startDate: '2025-07-10',
      endDate: '2026-01-09',
      rent: 3000,
      deposit: 3000,
      payCycle: 'Monthly',
      contractFiles: [],
      notes: 'Tenant moved out and archived.',
      status: 'Ended',
    },
  ],
  bills: [
    {
      id: 'bill-a201-2026-02',
      propertyId: 'prop-a201',
      tenantId: 'tenant-li',
      contractId: 'contract-li-a201',
      receivableAmount: 4200,
      receivedAmount: 4200,
      dueDate: '2026-02-08',
      receivedDate: '2026-02-07',
      paymentMethod: 'Bank Transfer',
      status: 'Received',
      notes: '',
    },
    {
      id: 'bill-a201-2026-03',
      propertyId: 'prop-a201',
      tenantId: 'tenant-li',
      contractId: 'contract-li-a201',
      receivableAmount: 4200,
      receivedAmount: 0,
      dueDate: '2026-03-08',
      receivedDate: '',
      paymentMethod: '',
      status: 'Pending',
      notes: '',
    },
    {
      id: 'bill-a201-2026-01-overdue',
      propertyId: 'prop-a201',
      tenantId: 'tenant-li',
      contractId: 'contract-li-a201',
      receivableAmount: 4200,
      receivedAmount: 0,
      dueDate: '2026-01-08',
      receivedDate: '',
      paymentMethod: '',
      status: 'Overdue',
      notes: 'Tenant traveling, payment delayed.',
    },
  ],
  expenses: [
    {
      id: 'exp-a201-jan-maintain',
      date: '2026-01-14',
      type: 'Repair',
      amount: 680,
      propertyId: 'prop-a201',
      note: 'Replaced kitchen faucet',
      receiptPaths: ['local://receipts/exp-a201-jan-maintain.jpg'],
    },
    {
      id: 'exp-common-feb-property',
      date: '2026-02-03',
      type: 'Property',
      amount: 1200,
      propertyId: '',
      note: 'Combined property fee for three units',
      receiptPaths: [],
    },
  ],
  repairs: [
    {
      id: 'repair-c1104-pipe',
      propertyId: 'prop-c1104',
      reportDate: '2026-03-01',
      problem: 'Bathroom drain slow, suspected pipe blockage',
      status: 'Pending',
      handleDate: '',
      cost: 0,
      note: 'Waiting to contact repair technician.',
    },
    {
      id: 'repair-a201-lock',
      propertyId: 'prop-a201',
      reportDate: '2026-02-10',
      problem: 'Bedroom door lock loose',
      status: 'Completed',
      handleDate: '2026-02-11',
      cost: 120,
      note: 'Lock cylinder replaced.',
    },
  ],
}

const statusPool = ['Rented', 'Vacant', 'Maintenance']
const repairStatusPool = ['Pending', 'In Progress', 'Completed']
const billStatusPool = ['Pending', 'Received', 'Overdue']
const payMethodPool = ['Bank Transfer', 'Platform Auto-Deduct', 'Cash', 'Alipay']
const sessionRng = createSessionRng()
let cachedInitialState = null

function sleep (ms = 80) {
  return new Promise(resolve => setTimeout(resolve, ms))
}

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
  const random = randomInt(0, 0xff_ff_ff, sessionRng).toString(16).padStart(6, '0')
  return `${prefix}-${Date.now()}-${random}`
}

function ymdOffset (days = 0) {
  const date = new Date()
  date.setDate(date.getDate() + days)
  return date.toISOString().slice(0, 10)
}

function recentIso (daysAgo = 0, hour = 10) {
  const date = new Date()
  date.setDate(date.getDate() - daysAgo)
  date.setHours(hour, randomInt(0, 55, sessionRng), 0, 0)
  return date.toISOString()
}

function buildInitialState () {
  const state = clone(seedState)
  state.properties = state.properties.map((property, index) => {
    const status = index === 0 ? 'Rented' : pickByRng(statusPool, sessionRng) || property.status
    const monthlyRent = Math.max(2200, property.monthlyRent + randomInt(-400, 900, sessionRng))
    return {
      ...property,
      status,
      monthlyRent,
      nextRentDate: status === 'Rented' ? ymdOffset(randomInt(2, 18, sessionRng)) : '',
      createdAt: recentIso(20 + index * 2, 9 + index),
    }
  })
  state.contracts = state.contracts.map(contract => ({
    ...contract,
    rent: Math.max(2200, contract.rent + randomInt(-300, 700, sessionRng)),
    deposit: Math.max(2000, contract.deposit + randomInt(-300, 600, sessionRng)),
    endDate: ymdOffset(randomInt(120, 320, sessionRng)),
    notes: `${contract.notes} Archive ref ${randomInt(11, 39, sessionRng)}.`,
  }))
  state.bills = state.bills.map((bill, index) => {
    const status = pickByRng(billStatusPool, sessionRng) || bill.status
    const receivableAmount = Math.max(1800, bill.receivableAmount + randomInt(-200, 600, sessionRng))
    const receivedAmount = status === 'Received' ? receivableAmount : (status === 'Overdue' ? 0 : randomInt(0, receivableAmount, sessionRng))
    return {
      ...bill,
      receivableAmount,
      receivedAmount,
      dueDate: ymdOffset(index * 6 - randomInt(0, 18, sessionRng)),
      receivedDate: status === 'Received' ? ymdOffset(-randomInt(1, 5, sessionRng)) : '',
      paymentMethod: status === 'Received' ? (pickByRng(payMethodPool, sessionRng) || 'Bank Transfer') : '',
      status,
    }
  })
  state.expenses = state.expenses.map((expense, index) => ({
    ...expense,
    date: ymdOffset(-(index + 5 + randomInt(0, 8, sessionRng))),
    amount: Math.max(80, expense.amount + randomInt(-120, 260, sessionRng)),
  }))
  state.repairs = state.repairs.map((repair, index) => {
    const status = pickByRng(repairStatusPool, sessionRng) || repair.status
    return {
      ...repair,
      reportDate: ymdOffset(-(index + 2 + randomInt(0, 5, sessionRng))),
      status,
      handleDate: status === 'Completed' ? ymdOffset(-randomInt(0, 2, sessionRng)) : '',
      cost: status === 'Completed' ? Math.max(80, repair.cost + randomInt(0, 180, sessionRng)) : Math.max(0, repair.cost),
      note: `${repair.note} Inspection ref ${randomInt(2, 9, sessionRng)}.`,
    }
  })
  return state
}

function getInitialState () {
  if (!cachedInitialState) {
    cachedInitialState = buildInitialState()
  }
  return clone(cachedInitialState)
}

function normalizeProperty (input = {}, index = 0) {
  const status = PROPERTY_STATUS.has(input.status) ? input.status : 'Vacant'
  return {
    id: toText(input.id, makeId('prop')),
    name: toText(input.name, `Property ${index + 1}`),
    address: toText(input.address, ''),
    layout: toText(input.layout, ''),
    area: Math.max(0, toNumber(input.area, 0)),
    facilities: toText(input.facilities, ''),
    photoPaths: Array.isArray(input.photoPaths) ? input.photoPaths.map(item => toText(item)).filter(Boolean) : [],
    status,
    monthlyRent: Math.max(0, toNumber(input.monthlyRent, 0)),
    nextRentDate: toDateText(input.nextRentDate, ''),
    createdAt: toText(input.createdAt, new Date().toISOString()),
  }
}

function normalizeTenant (input = {}, index = 0) {
  return {
    id: toText(input.id, makeId('tenant')),
    name: toText(input.name, `Tenant ${index + 1}`),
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
  const payCycle = PAY_CYCLE.has(input.payCycle) ? input.payCycle : 'Monthly'
  return {
    id: toText(input.id, makeId('contract')),
    propertyId: toText(input.propertyId, ''),
    tenantId: toText(input.tenantId, ''),
    startDate: toDateText(input.startDate, ''),
    endDate: toDateText(input.endDate, ''),
    rent: Math.max(0, toNumber(input.rent, 0)),
    deposit: Math.max(0, toNumber(input.deposit, 0)),
    payCycle,
    contractFiles: Array.isArray(input.contractFiles) ? input.contractFiles.map(item => toText(item)).filter(Boolean) : [],
    notes: toText(input.notes, ''),
    status: toText(input.status, 'Active'),
  }
}

function normalizeBill (input = {}) {
  const status = BILL_STATUS.has(input.status) ? input.status : 'Pending'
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
  const type = EXPENSE_TYPES.has(input.type) ? input.type : 'Other'
  return {
    id: toText(input.id, makeId('exp')),
    date: toDateText(input.date, ''),
    type,
    amount: Math.max(0, toNumber(input.amount, 0)),
    propertyId: toText(input.propertyId, ''),
    note: toText(input.note, ''),
    receiptPaths: Array.isArray(input.receiptPaths) ? input.receiptPaths.map(item => toText(item)).filter(Boolean) : [],
  }
}

function normalizeRepair (input = {}) {
  const status = REPAIR_STATUS.has(input.status) ? input.status : 'Pending'
  return {
    id: toText(input.id, makeId('repair')),
    propertyId: toText(input.propertyId, ''),
    reportDate: toDateText(input.reportDate, ''),
    problem: toText(input.problem, ''),
    status,
    handleDate: toDateText(input.handleDate, ''),
    cost: Math.max(0, toNumber(input.cost, 0)),
    note: toText(input.note, ''),
  }
}

function normalizeState (input = {}) {
  const properties = Array.isArray(input.properties)
    ? input.properties.map((item, index) => normalizeProperty(item, index))
    : seedState.properties.map((item, index) => normalizeProperty(item, index))

  const tenants = Array.isArray(input.tenants)
    ? input.tenants.map((item, index) => normalizeTenant(item, index))
    : seedState.tenants.map((item, index) => normalizeTenant(item, index))

  const contracts = Array.isArray(input.contracts)
    ? input.contracts.map(item => normalizeContract(item))
    : seedState.contracts.map(item => normalizeContract(item))

  const bills = Array.isArray(input.bills)
    ? input.bills.map(item => normalizeBill(item))
    : seedState.bills.map(item => normalizeBill(item))

  const expenses = Array.isArray(input.expenses)
    ? input.expenses.map(item => normalizeExpense(item))
    : seedState.expenses.map(item => normalizeExpense(item))

  const repairs = Array.isArray(input.repairs)
    ? input.repairs.map(item => normalizeRepair(item))
    : seedState.repairs.map(item => normalizeRepair(item))

  return {
    properties,
    tenants,
    contracts,
    bills,
    expenses,
    repairs,
  }
}

function getStorage () {
  try {
    if (typeof localStorage === 'undefined') {
      return null
    }
    return localStorage
  } catch {
    return null
  }
}

export function getDemoRentalState () {
  return clone(normalizeState(getInitialState()))
}

export async function fetchAlleyRentalState (latency = 100) {
  await sleep(latency)
  const storage = getStorage()
  if (!storage) {
    return getDemoRentalState()
  }

  const raw = storage.getItem(STORAGE_KEY)
  if (!raw) {
    const demo = getDemoRentalState()
    storage.setItem(STORAGE_KEY, JSON.stringify(demo))
    return clone(demo)
  }

  try {
    const parsed = JSON.parse(raw)
    const normalized = normalizeState(parsed)
    storage.setItem(STORAGE_KEY, JSON.stringify(normalized))
    return clone(normalized)
  } catch {
    const demo = getDemoRentalState()
    storage.setItem(STORAGE_KEY, JSON.stringify(demo))
    return clone(demo)
  }
}

export async function persistAlleyRentalState (payload = {}, latency = 60) {
  await sleep(latency)
  const normalized = normalizeState(payload)
  const storage = getStorage()
  if (storage) {
    storage.setItem(STORAGE_KEY, JSON.stringify(normalized))
  }
  return clone(normalized)
}
