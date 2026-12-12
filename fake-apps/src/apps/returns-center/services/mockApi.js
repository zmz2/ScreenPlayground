import { faker } from '@faker-js/faker'
import { createSessionRng, pickByRng, randomInt } from '@/shared/utils/sessionRandom'

const sessionRng = createSessionRng()
let cachedSession = null

function wait (min = 120, max = 260) {
  const delay = randomInt(min, max, sessionRng)
  return new Promise(resolve => setTimeout(resolve, delay))
}

const rejectReasons = [
  'Product intact, no impact on resale',
  'Return period exceeded',
  'Buyer did not ship as agreed',
  'Returned item does not match shipped item',
  'Customized items not eligible for return',
  'Product packaging opened and used',
]

const applyTypes = ['Refund Only', 'Return & Refund', 'Exchange']

const buyerReasons = ['Size not fit', 'Color mismatch', 'Quality issue', 'Shipping damage', 'No longer needed', 'Ordered wrong']

const returnStatusLabels = {
  PENDING_REVIEW: 'Pending Review',
  BUYER_SHIPPING: 'Buyer Shipping',
  PENDING_RECEIPT: 'Pending Receipt',
  PENDING_REFUND: 'Pending Refund',
  COMPLETED: 'Completed',
  REJECTED: 'Rejected',
  DISPUTED: 'In Dispute',
}

const statusTransitions = {
  PENDING_REVIEW: ['BUYER_SHIPPING', 'REJECTED'],
  BUYER_SHIPPING: ['PENDING_RECEIPT'],
  PENDING_RECEIPT: ['PENDING_REFUND', 'REJECTED'],
  PENDING_REFUND: ['COMPLETED'],
  COMPLETED: [],
  REJECTED: [],
  DISPUTED: ['PENDING_REFUND', 'REJECTED'],
}

const disputeReasons = [
  'Seller rejection unreasonable',
  'Refund amount disputed',
  'Product quality dispute',
  'Return logistics lost',
]

function clone (value) {
  return JSON.parse(JSON.stringify(value ?? null))
}

function formatDate (value) {
  return new Date(value).toLocaleString('en-US', { hour12: false })
}

function currency (value) {
  return Number((Number(value || 0)).toFixed(2))
}

const buyerNames = ['Lin Che', 'Zhou Lan', 'Xu Yuan', 'Song You', 'Han Qi', 'Ye Qi', 'Bai Yu', 'Fu Yin']

const itemCatalog = [
  { name: 'Cloud Run Shoes', category: 'Footwear', sizes: ['39', '40', '41', '42'], colors: ['Mist Gray', 'Deep Blue', 'Warm White'] },
  { name: 'Noise-Canceling Headphones', category: 'Electronics', sizes: ['Standard'], colors: ['Graphite', 'Cream', 'Lake Blue'] },
  { name: 'Constant Temp Kettle', category: 'Home', sizes: ['1.5L'], colors: ['Cream White', 'Mist Gold'] },
  { name: 'Lightweight Jacket', category: 'Footwear', sizes: ['S', 'M', 'L'], colors: ['Obsidian Black', 'Moss Green', 'Sand Brown'] },
  { name: 'Eye-Care Desk Lamp', category: 'Home', sizes: ['Desktop'], colors: ['Moon White', 'Rock Gray'] },
  { name: 'Massage Gun', category: 'Sports', sizes: ['Standard'], colors: ['Silver Gray', 'Deep Green'] },
  { name: 'Coffee Pour-Over Kettle', category: 'Home', sizes: ['600ml'], colors: ['Warm Sand', 'Ink Green'] },
  { name: 'Travel Backpack', category: 'Travel', sizes: ['20L', '28L'], colors: ['Navy Blue', 'Ink Black', 'Caramel'] },
]

faker.seed(Math.floor(sessionRng() * 1_000_000))

function makeOrderItem (orderId, index) {
  const template = pickByRng(itemCatalog, sessionRng)
  const price = randomInt(89, 899, sessionRng)
  return {
    id: `${orderId}-item-${index + 1}`,
    name: template.name,
    category: template.category,
    color: pickByRng(template.colors, sessionRng),
    size: pickByRng(template.sizes, sessionRng),
    price,
    skuLabel: `${template.category}-${faker.string.alphanumeric(4).toUpperCase()}`,
  }
}

function buildReturnApply (applyId, order, itemIds, applyType, status) {
  const selectedItem = order.items.find(item => itemIds.includes(item.id))
  const refundAmount = itemIds.reduce((sum, id) => sum + Number(order.items.find(i => i.id === id)?.price || 0), 0)
  const buyerReason = pickByRng(buyerReasons, sessionRng)
  const nextStep = status === 'PENDING_REVIEW'
    ? 'Please review buyer application'
    : status === 'BUYER_SHIPPING'
      ? 'Waiting for buyer to ship item'
      : status === 'PENDING_RECEIPT'
        ? 'Please confirm receipt and inspect'
        : status === 'PENDING_REFUND'
          ? 'Please confirm refund'
          : status === 'COMPLETED'
            ? 'Process completed'
            : status === 'REJECTED'
              ? 'Application rejected'
              : 'Waiting for platform intervention'

  return {
    applyId,
    orderId: order.id,
    orderNo: order.orderLabel,
    buyerName: order.customerName,
    buyerAvatar: faker.image.avatar(),
    applyType,
    status,
    statusLabel: returnStatusLabels[status] || status,
    buyerReason,
    refundAmount: currency(refundAmount),
    itemCount: itemIds.length,
    itemNames: itemIds.map(id => order.items.find(i => i.id === id)?.name || '').join(', '),
    appliedAt: formatDate(Date.now() - randomInt(1, 72, sessionRng) * 60 * 60 * 1000),
    nextStep,
    slaHoursLeft: status === 'PENDING_REVIEW'
      ? randomInt(6, 24, sessionRng)
      : randomInt(12, 72, sessionRng),
    riskLevel: status === 'DISPUTED' ? 'high' : (status === 'PENDING_REFUND' ? 'medium' : pickByRng(['low', 'medium'], sessionRng)),
    trackingNo: status === 'BUYER_SHIPPING' || status === 'PENDING_RECEIPT'
      ? `SF${faker.string.numeric(12)}`
      : '',
    carrier: status === 'BUYER_SHIPPING' || status === 'PENDING_RECEIPT'
      ? pickByRng(['SF Express', 'ZTO Express', 'YTO Express', 'Yunda Express'], sessionRng)
      : '',
    rejectReason: status === 'REJECTED' ? pickByRng(rejectReasons, sessionRng) : '',
    disputeReason: status === 'DISPUTED' ? pickByRng(disputeReasons, sessionRng) : '',
    note: pickByRng([
      'Buyer has good reputation, recommend quick processing',
      'This product has high return rate, please monitor',
      'Historical disputes with this buyer',
      'New product launch, recommend priority processing',
    ], sessionRng),
  }
}

function buildOrder (index) {
  const id = `ord-${index + 1}`
  const itemCount = randomInt(2, 4, sessionRng)
  const items = Array.from({ length: itemCount }).map((_, itemIndex) => makeOrderItem(id, itemIndex))
  const totalPaid = items.reduce((sum, item) => sum + item.price, 0)
  const deliveredAt = faker.date.recent({ days: 15 })

  return {
    id,
    customerName: buyerNames[index % buyerNames.length],
    deliveredAt: formatDate(deliveredAt),
    totalPaid: currency(totalPaid),
    items,
    orderLabel: `#RC-${randomInt(1000, 9999, sessionRng)}`,
  }
}

function buildSession () {
  const orderCount = randomInt(6, 8, sessionRng)
  const orders = Array.from({ length: orderCount }).map((_, i) => buildOrder(i))
  const returns = []

  const shuffledOrders = [...orders].sort(() => sessionRng() - 0.5)
  const seededOrders = shuffledOrders.slice(0, 4)
  const workflowStatuses = ['PENDING_REVIEW', 'PENDING_RECEIPT', 'PENDING_REFUND', 'DISPUTED']
  for (const [index, order] of seededOrders.entries()) {
    const eligible = order.items.slice(0, Math.min(order.items.length, randomInt(1, 2, sessionRng)))
    const itemIds = eligible.map(item => item.id)
    const applyType = pickByRng(applyTypes, sessionRng)
    const status = workflowStatuses[index]
    returns.push(buildReturnApply(`ret-${index + 1}`, order, itemIds, applyType, status))
  }

  return {
    orderCount,
    orders,
    returns,
    statusLabels: returnStatusLabels,
  }
}

export async function fetchReturnsCenterSession () {
  if (!cachedSession) {
    cachedSession = buildSession()
  }
  return clone(cachedSession)
}

export async function resetReturnsCenterMockSession () {
  cachedSession = buildSession()
  return clone(cachedSession)
}

export async function batchRefundApplies (applyIds) {
  const success = applyIds.length
  return { success, failed: 0 }
}

export async function batchReviewApplies (applyIds) {
  return { reviewed: applyIds.length }
}

export async function confirmReceipt (applyId) {
  return { applyId, status: 'PENDING_REFUND' }
}

export async function exportApplies (applyIds) {
  return { count: applyIds.length }
}

export async function fetchCostAnalysis () {
  return { cost: 0, trend: [] }
}

export async function fetchInsightsMetrics () {
  return { metrics: [] }
}

export async function fetchReturnReasonDistribution () {
  return { distribution: [] }
}

export async function fetchReturnsList () {
  return clone(cachedSession?.returns || [])
}

export async function fetchReturnTrends () {
  return { trends: [] }
}

export async function fetchServiceDesk () {
  if (!cachedSession) {
    cachedSession = buildSession()
  }
  return { returns: clone(cachedSession.returns), orders: clone(cachedSession.orders) }
}

export async function fetchStatsByRange () {
  return { stats: [] }
}

export async function fetchTodayStats () {
  return { total: 0, processed: 0, pending: 0 }
}

export async function handleDispute (applyId) {
  return { applyId, status: 'DISPUTED' }
}

export async function processRefund (applyId) {
  return { applyId, status: 'COMPLETED' }
}

export async function reviewReturnApply (applyId) {
  return { applyId, reviewed: true }
}

export const returnsMeta = { returnStatusLabels, rejectReasons }

const warehouseNames = ['Main Warehouse', 'East Distribution Center', 'West Hub', 'South Storage', 'North Depot']
const provinces = ['California', 'New York', 'Texas', 'Florida', 'Illinois']
const cities = ['Los Angeles', 'New York City', 'Houston', 'Miami', 'Chicago']
const districts = ['Downtown', 'Midtown', 'Uptown', 'Suburb', 'Industrial']

let cachedAddresses = null

function buildAddress (index) {
  return {
    id: `addr-${index + 1}`,
    warehouseName: warehouseNames[index % warehouseNames.length],
    contactName: faker.person.fullName(),
    contactPhone: faker.phone.number(),
    province: provinces[index % provinces.length],
    city: cities[index % cities.length],
    district: districts[index % districts.length],
    detail: faker.location.streetAddress(),
    zipCode: faker.location.zipCode(),
    isDefault: index === 0,
    returnCount: randomInt(0, 8, sessionRng),
  }
}

function buildAddressSession () {
  const count = randomInt(3, 5, sessionRng)
  return Array.from({ length: count }).map((_, i) => buildAddress(i))
}

export async function fetchReturnAddresses () {
  if (!cachedAddresses) {
    cachedAddresses = buildAddressSession()
  }
  return clone(cachedAddresses)
}

export async function createReturnAddress (data) {
  const newAddr = {
    id: `addr-${Date.now()}`,
    warehouseName: data.warehouseName || 'New Warehouse',
    contactName: data.contactName || '',
    contactPhone: data.contactPhone || '',
    province: data.province || '',
    city: data.city || '',
    district: data.district || '',
    detail: data.detail || '',
    zipCode: data.zipCode || '',
    isDefault: false,
    returnCount: 0,
  }
  if (cachedAddresses) {
    cachedAddresses.push(newAddr)
  }
  return clone(newAddr)
}

export async function updateReturnAddress (id, data) {
  if (cachedAddresses) {
    const idx = cachedAddresses.findIndex(a => a.id === id)
    if (idx !== -1) {
      cachedAddresses[idx] = { ...cachedAddresses[idx], ...data }
    }
  }
  return { ok: true }
}

export async function deleteReturnAddress (id) {
  if (cachedAddresses) {
    cachedAddresses = cachedAddresses.filter(a => a.id !== id)
  }
  return { ok: true }
}

export async function setDefaultAddress (id) {
  if (cachedAddresses) {
    for (const a of cachedAddresses) {
      a.isDefault = a.id === id
    }
  }
  return { ok: true }
}

const exchangeStatuses = ['Pending', 'Processing', 'Completed', 'Cancelled']
let cachedExchanges = null

function buildExchange (index) {
  const order = cachedSession?.orders?.[index % (cachedSession?.orders?.length || 1)]
  return {
    id: `exc-${index + 1}`,
    applyId: `ret-${index + 1}`,
    orderId: order?.id || `ord-${index + 1}`,
    orderNo: order?.orderLabel || `#RC-${randomInt(1000, 9999, sessionRng)}`,
    buyerName: order?.customerName || faker.person.fullName(),
    status: pickByRng(exchangeStatuses, sessionRng),
    itemName: pickByRng(itemCatalog, sessionRng).name,
    originalItem: pickByRng(itemCatalog, sessionRng).name,
    reason: pickByRng(buyerReasons, sessionRng),
    createdAt: formatDate(Date.now() - randomInt(1, 48, sessionRng) * 60 * 60 * 1000),
    nextStep: 'Process exchange request',
    slaHoursLeft: randomInt(12, 48, sessionRng),
  }
}

function buildExchangeSession () {
  const count = randomInt(4, 7, sessionRng)
  return Array.from({ length: count }).map((_, i) => buildExchange(i))
}

export async function fetchExchangeList () {
  if (!cachedExchanges) {
    cachedExchanges = buildExchangeSession()
  }
  return clone(cachedExchanges)
}

export async function reviewExchange (id) {
  return { id, reviewed: true }
}

export const exchangesMeta = { exchangeStatuses }

const ticketStatuses = ['Open', 'In Progress', 'Resolved', 'Closed']
let cachedTickets = null

function buildTicket (index) {
  return {
    id: `ticket-${index + 1}`,
    title: faker.lorem.sentence(6),
    status: pickByRng(ticketStatuses, sessionRng),
    priority: pickByRng(['Low', 'Medium', 'High', 'Urgent'], sessionRng),
    createdBy: faker.person.fullName(),
    createdAt: formatDate(Date.now() - randomInt(1, 168, sessionRng) * 60 * 60 * 1000),
    assignee: faker.person.fullName(),
    description: faker.lorem.paragraph(),
  }
}

function buildTicketSession () {
  const count = randomInt(5, 10, sessionRng)
  return Array.from({ length: count }).map((_, i) => buildTicket(i))
}

export async function fetchTicketList () {
  if (!cachedTickets) {
    cachedTickets = buildTicketSession()
  }
  return clone(cachedTickets)
}

export const ticketsMeta = { ticketStatuses }

export async function fetchTicketDetail (id) {
  if (!cachedTickets) {
    await fetchTicketList()
  }
  return clone(cachedTickets?.find(t => t.id === id) || null)
}

export async function updateTicket (id, data) {
  if (cachedTickets) {
    const idx = cachedTickets.findIndex(t => t.id === id)
    if (idx !== -1) {
      cachedTickets[idx] = { ...cachedTickets[idx], ...data }
    }
  }
  return { ok: true }
}

export async function createTicket (data) {
  const newTicket = {
    id: `ticket-${Date.now()}`,
    title: data.title || 'New Ticket',
    status: 'Open',
    priority: data.priority || 'Medium',
    createdBy: faker.person.fullName(),
    createdAt: formatDate(Date.now()),
    assignee: '',
    description: data.description || '',
  }
  if (cachedTickets) {
    cachedTickets.push(newTicket)
  }
  return clone(newTicket)
}

export async function fetchReturnList () {
  return clone(cachedSession?.returns || [])
}

export async function fetchReturnDetail (id) {
  if (!cachedSession) {
    await fetchReturnsCenterSession()
  }
  return clone(cachedSession?.returns?.find(r => r.applyId === id) || null)
}

export async function fetchOrderDetail (id) {
  if (!cachedSession) {
    await fetchReturnsCenterSession()
  }
  return clone(cachedSession?.orders?.find(o => o.id === id) || null)
}

export async function fetchPolicies () {
  return {
    policies: [
      { id: 'policy-1', title: 'Return Policy', content: 'Items can be returned within 30 days of delivery.' },
      { id: 'policy-2', title: 'Exchange Policy', content: 'Exchanges are allowed within 14 days of delivery.' },
      { id: 'policy-3', title: 'Refund Policy', content: 'Refunds are processed within 5-7 business days.' },
    ],
  }
}

export async function fetchExchangeDetail (id) {
  if (!cachedExchanges) {
    await fetchExchangeList()
  }
  return clone(cachedExchanges?.find(e => e.id === id) || null)
}

export async function shipExchange (id) {
  return { id, shipped: true }
}

export async function createExchangeOutbound (id) {
  return { id, outbound: true }
}

export async function confirmExchangeReceipt (id) {
  return { id, received: true }
}

export async function replyTicket (id) {
  return { id, replied: true }
}

export async function resolveTicket (id) {
  if (cachedTickets) {
    const ticket = cachedTickets.find(t => t.id === id)
    if (ticket) {
      ticket.status = 'Resolved'
    }
  }
  return { ok: true }
}

export async function closeTicket (id) {
  if (cachedTickets) {
    const ticket = cachedTickets.find(t => t.id === id)
    if (ticket) {
      ticket.status = 'Closed'
    }
  }
  return { ok: true }
}

export async function transferTicket (id) {
  return { id, transferred: true }
}

const logisticsStatuses = ['IN_TRANSIT', 'SIGNED', 'ABNORMAL', 'TIMEOUT']
const logisticsStatusLabels = {
  IN_TRANSIT: 'In Transit',
  SIGNED: 'Signed',
  ABNORMAL: 'Abnormal',
  TIMEOUT: 'Timeout',
}

let cachedLogistics = null

function buildLogistics (index) {
  const order = cachedSession?.orders?.[index % (cachedSession?.orders?.length || 1)]
  const status = pickByRng(logisticsStatuses, sessionRng)
  const events = []
  const now = Date.now()

  switch (status) {
    case 'IN_TRANSIT': {
      events.push(
        { time: formatDate(now - 3 * 24 * 60 * 60 * 1000), location: 'Warehouse', status: 'Package received at origin' },
        { time: formatDate(now - 2 * 24 * 60 * 60 * 1000), location: 'In Transit', status: 'Package in transit' },
        { time: formatDate(now - 1 * 24 * 60 * 60 * 1000), location: 'Distribution Center', status: 'Arrived at distribution center' },
      )

      break
    }
    case 'SIGNED': {
      events.push(
        { time: formatDate(now - 4 * 24 * 60 * 60 * 1000), location: 'Warehouse', status: 'Package received at origin' },
        { time: formatDate(now - 3 * 24 * 60 * 60 * 1000), location: 'In Transit', status: 'Package in transit' },
        { time: formatDate(now - 2 * 24 * 60 * 60 * 1000), location: 'Distribution Center', status: 'Out for delivery' },
        { time: formatDate(now - 1 * 24 * 60 * 60 * 1000), location: 'Delivery', status: 'Delivered and signed' },
      )

      break
    }
    case 'ABNORMAL': {
      events.push(
        { time: formatDate(now - 3 * 24 * 60 * 60 * 1000), location: 'Warehouse', status: 'Package received at origin' },
        { time: formatDate(now - 2 * 24 * 60 * 60 * 1000), location: 'In Transit', status: 'Package delayed due to weather' },
        { time: formatDate(now - 1 * 24 * 60 * 60 * 1000), location: 'Exception', status: 'Address issue - contact required' },
      )

      break
    }
    default: {
      events.push(
        { time: formatDate(now - 5 * 24 * 60 * 60 * 1000), location: 'Warehouse', status: 'Package received at origin' },
        { time: formatDate(now - 4 * 24 * 60 * 60 * 1000), location: 'In Transit', status: 'Package in transit' },
        { time: formatDate(now - 3 * 24 * 60 * 60 * 1000), location: 'Exception', status: 'Delivery timeout - rescheduled' },
      )
    }
  }

  return {
    logisticsId: `log-${index + 1}`,
    applyId: `ret-${index + 1}`,
    orderId: order?.id || `ord-${index + 1}`,
    buyerName: order?.customerName || faker.person.fullName(),
    itemNames: order?.items?.[0]?.productName || pickByRng(itemCatalog, sessionRng).name,
    carrier: pickByRng(['SF Express', 'YTO', 'ZTO', 'STO', 'Yunda'], sessionRng),
    trackingNo: `SF${randomInt(1_000_000_000, 9_999_999_999, sessionRng)}`,
    status,
    statusLabel: logisticsStatusLabels[status],
    refundAmount: randomInt(50, 500, sessionRng),
    events,
  }
}

function buildLogisticsSession () {
  const count = randomInt(5, 10, sessionRng)
  return Array.from({ length: count }).map((_, i) => buildLogistics(i))
}

export async function fetchReturnLogistics () {
  if (!cachedLogistics) {
    cachedLogistics = buildLogisticsSession()
  }
  return clone(cachedLogistics)
}

export async function getLogisticsStatusSummary () {
  if (!cachedLogistics) {
    await fetchReturnLogistics()
  }
  const summary = {}
  for (const log of cachedLogistics) {
    summary[log.status] = (summary[log.status] || 0) + 1
  }
  return summary
}

export const logisticsMeta = { logisticsStatuses, logisticsStatusLabels }

const policyRuleTypes = [
  { value: 'refund_amount', label: 'Refund Amount' },
  { value: 'return_reason', label: 'Return Reason' },
  { value: 'buyer_level', label: 'Buyer Level' },
  { value: 'time_period', label: 'Time Period' },
  { value: 'item_category', label: 'Item Category' },
]

const policyActions = [
  { value: 'auto_approve', label: 'Auto Approve' },
  { value: 'auto_reject', label: 'Auto Reject' },
  { value: 'manual_review', label: 'Manual Review' },
  { value: 'escalate', label: 'Escalate' },
]

const policyConditionOperators = ['=', '>', '<', '>=', '<=', 'contains', 'not contains']

let cachedPolicies = null

function buildPolicy (index) {
  const ruleType = pickByRng(policyRuleTypes, sessionRng)
  return {
    policyId: `policy-${index + 1}`,
    name: `${ruleType.label} Auto Rule ${index + 1}`,
    enabled: index % 2 === 0,
    conditions: {
      type: ruleType.value,
      typeLabel: ruleType.label,
      operator: pickByRng(policyConditionOperators, sessionRng),
      value: ruleType.value === 'refund_amount' ? randomInt(100, 1000, sessionRng) : 'example_value',
    },
    action: pickByRng(policyActions, sessionRng).value,
    actionLabel: policyActions.find(a => a.value === pickByRng(policyActions, sessionRng).value)?.label || 'Manual Review',
    priority: randomInt(1, 10, sessionRng),
  }
}

function buildPolicySession () {
  const count = randomInt(5, 8, sessionRng)
  return Array.from({ length: count }).map((_, i) => buildPolicy(i))
}

export async function fetchAutoPolicies () {
  if (!cachedPolicies) {
    cachedPolicies = buildPolicySession()
  }
  return clone(cachedPolicies)
}

export async function createAutoPolicy (data) {
  const newPolicy = {
    policyId: `policy-${Date.now()}`,
    name: data.name || 'New Policy',
    enabled: data.enabled === undefined ? true : data.enabled,
    conditions: data.conditions || {},
    action: data.action || 'manual_review',
    actionLabel: policyActions.find(a => a.value === data.action)?.label || 'Manual Review',
    priority: data.priority || 5,
  }
  if (cachedPolicies) {
    cachedPolicies.push(newPolicy)
  }
  return clone(newPolicy)
}

export async function updateAutoPolicy (id, data) {
  if (cachedPolicies) {
    const idx = cachedPolicies.findIndex(p => p.policyId === id)
    if (idx !== -1) {
      cachedPolicies[idx] = { ...cachedPolicies[idx], ...data }
    }
  }
  return { ok: true }
}

export async function deleteAutoPolicy (id) {
  if (cachedPolicies) {
    cachedPolicies = cachedPolicies.filter(p => p.policyId !== id)
  }
  return { ok: true }
}

export async function toggleAutoPolicy (id) {
  if (cachedPolicies) {
    const policy = cachedPolicies.find(p => p.policyId === id)
    if (policy) {
      policy.enabled = !policy.enabled
    }
  }
  return { ok: true }
}

export async function undoPolicyLog (id) {
  return { id, undone: true }
}

export const policiesMeta = {
  ruleTypes: policyRuleTypes,
  actions: policyActions,
  conditionOperators: policyConditionOperators,
}

let cachedPolicyLogs = null

function buildPolicyLog (index) {
  return {
    logId: `log-${index + 1}`,
    policyId: `policy-${(index % 5) + 1}`,
    policyName: `Auto Rule ${(index % 5) + 1}`,
    appliedAt: formatDate(Date.now() - randomInt(1, 168, sessionRng) * 60 * 60 * 1000),
    returnId: `ret-${randomInt(1, 20, sessionRng)}`,
    buyerName: faker.person.fullName(),
    action: pickByRng(['APPROVED', 'REJECTED', 'ESCALATED'], sessionRng),
    matched: true,
  }
}

function buildPolicyLogSession () {
  const count = randomInt(10, 20, sessionRng)
  return Array.from({ length: count }).map((_, i) => buildPolicyLog(i))
}

export async function fetchPolicyLogs () {
  if (!cachedPolicyLogs) {
    cachedPolicyLogs = buildPolicyLogSession()
  }
  return clone(cachedPolicyLogs)
}

// Quality Inspection
const inspectionStatuses = ['PASS', 'FAIL', 'PENDING']
let cachedInspections = null

function buildInspection (index) {
  const ret = cachedSession?.returns?.[index % (cachedSession?.returns?.length || 1)]
  return {
    inspectionId: `insp-${index + 1}`,
    returnId: ret?.applyId || `ret-${index + 1}`,
    buyerName: ret?.buyerName || faker.person.fullName(),
    itemName: ret?.itemNames || pickByRng(itemCatalog, sessionRng).name,
    score: randomInt(60, 100, sessionRng),
    status: pickByRng(inspectionStatuses, sessionRng),
    createdAt: formatDate(Date.now() - randomInt(1, 72, sessionRng) * 60 * 60 * 1000),
    inspector: faker.person.fullName(),
    notes: faker.lorem.sentence(),
  }
}

function buildInspectionSession () {
  const count = randomInt(5, 10, sessionRng)
  return Array.from({ length: count }).map((_, i) => buildInspection(i))
}

export async function fetchQualityInspectionList () {
  if (!cachedInspections) {
    cachedInspections = buildInspectionSession()
  }
  return clone(cachedInspections)
}

export async function fetchQualityInspectionDetail (id) {
  if (!cachedInspections) {
    await fetchQualityInspectionList()
  }
  return clone(cachedInspections?.find(i => i.inspectionId === id) || null)
}

export const qualityInspectionMeta = { inspectionStatuses }

// Aliases for backward compatibility
export const inspectionMeta = qualityInspectionMeta
export const fetchInspectionList = fetchQualityInspectionList
export const fetchInspectionDetail = fetchQualityInspectionDetail

export async function getInspectionStatistics () {
  if (!cachedInspections) {
    await fetchQualityInspectionList()
  }
  const stats = { pendingCount: 0, inProgressCount: 0, completeCount: 0, abnormalCount: 0 }
  for (const insp of cachedInspections) {
    switch (insp.status) {
      case 'PENDING': {
        stats.pendingCount++
        break
      }
      case 'PASS': {
        stats.completeCount++
        break
      }
      case 'FAIL': {
        stats.abnormalCount++
        break
      }
      default: { stats.inProgressCount++
      }
    }
  }
  return stats
}

// Reconciliation
let cachedReconciliations = null

function buildReconciliation (index) {
  return {
    reconcileId: `recon-${index + 1}`,
    returnId: `ret-${index + 1}`,
    buyerName: faker.person.fullName(),
    refundAmount: randomInt(50, 800, sessionRng),
    status: pickByRng(['PENDING', 'COMPLETED', 'FAILED'], sessionRng),
    createdAt: formatDate(Date.now() - randomInt(1, 168, sessionRng) * 60 * 60 * 1000),
    completedAt: formatDate(Date.now() - randomInt(1, 24, sessionRng) * 60 * 60 * 1000),
  }
}

function buildReconciliationSession () {
  const count = randomInt(5, 10, sessionRng)
  return Array.from({ length: count }).map((_, i) => buildReconciliation(i))
}

export async function fetchReconciliationList () {
  if (!cachedReconciliations) {
    cachedReconciliations = buildReconciliationSession()
  }
  return clone(cachedReconciliations)
}

export const fetchReconciliationRecords = fetchReconciliationList

export async function fetchReconciliationSummary () {
  if (!cachedReconciliations) {
    await fetchReconciliationList()
  }
  let totalRefund = 0, matchedCount = 0, unmatchedCount = 0, diffCount = 0, diffAmount = 0
  for (const r of cachedReconciliations) {
    totalRefund += r.refundAmount
    if (r.status === 'COMPLETED') {
      matchedCount++
    } else if (r.status === 'FAILED') {
      unmatchedCount++
      diffCount++
      diffAmount += r.refundAmount
    }
  }
  return { totalRefund, matchedCount, unmatchedCount, diffCount, diffAmount, totalCount: cachedReconciliations.length }
}

export async function markReconciled (id) {
  if (cachedReconciliations) {
    const r = cachedReconciliations.find(x => x.reconcileId === id)
    if (r) {
      r.status = 'COMPLETED'
    }
  }
  return { ok: true }
}

export async function markAnomalyHandled (id) {
  return { id, handled: true }
}

export async function exportReconciliationReport () {
  return { exported: true, format: 'csv' }
}

// Price Protection
const priceProtectionStatuses = ['PENDING_REVIEW', 'APPROVED', 'REJECTED', 'COMPLETED']
let cachedPriceProtections = null

function buildPriceProtection (index) {
  const order = cachedSession?.orders?.[index % (cachedSession?.orders?.length || 1)]
  const currentPrice = randomInt(50, 500, sessionRng)
  const originalPrice = currentPrice + randomInt(10, 100, sessionRng)
  return {
    priceProtectId: `pp-${index + 1}`,
    orderId: order?.id || `ord-${index + 1}`,
    orderNo: order?.orderLabel || `#RC-${randomInt(1000, 9999, sessionRng)}`,
    buyerName: order?.customerName || faker.person.fullName(),
    itemName: pickByRng(itemCatalog, sessionRng).name,
    originalPrice,
    currentPrice,
    diffAmount: originalPrice - currentPrice,
    status: pickByRng(priceProtectionStatuses, sessionRng),
    daysRemaining: randomInt(1, 15, sessionRng),
    createdAt: formatDate(Date.now() - randomInt(1, 30, sessionRng) * 24 * 60 * 60 * 1000),
  }
}

function buildPriceProtectionSession () {
  const count = randomInt(5, 8, sessionRng)
  return Array.from({ length: count }).map((_, i) => buildPriceProtection(i))
}

export async function fetchPriceProtectionList () {
  if (!cachedPriceProtections) {
    cachedPriceProtections = buildPriceProtectionSession()
  }
  return clone(cachedPriceProtections)
}

export async function reviewPriceProtection (id, approved) {
  if (cachedPriceProtections) {
    const pp = cachedPriceProtections.find(p => p.priceProtectId === id)
    if (pp) {
      pp.status = approved ? 'APPROVED' : 'REJECTED'
    }
  }
  return { ok: true }
}

export async function processPriceProtectionRefund (id) {
  if (cachedPriceProtections) {
    const pp = cachedPriceProtections.find(p => p.priceProtectId === id)
    if (pp) {
      pp.status = 'COMPLETED'
    }
  }
  return { ok: true }
}

export const priceProtectionMeta = { statuses: priceProtectionStatuses }

// Reason Analysis
let cachedReasonAnalysis = null

function buildReasonAnalysis () {
  const reasons = ['Quality Issue', 'Wrong Item', 'Not as Described', 'Changed Mind', 'Late Delivery']
  const colors = ['#4CAF50', '#FF9800', '#F44336', '#2196F3', '#9C27B0']
  const distribution = reasons.map((reason, i) => ({
    reason,
    percentage: randomInt(5, 35, sessionRng),
    color: colors[i],
    offset: 25 * i,
  }))
  const total = distribution.reduce((sum, d) => sum + d.percentage, 0)
  for (const d of distribution) {
    d.percentage = Math.round((d.percentage / total) * 100)
  }

  return {
    distribution: {
      items: distribution,
    },
    trendData: Array.from({ length: 7 }).map((_, i) => ({
      date: formatDate(Date.now() - (6 - i) * 24 * 60 * 60 * 1000),
      count: randomInt(5, 30, sessionRng),
    })),
    topItems: itemCatalog.slice(0, 5).map(item => ({
      name: item.name,
      returnCount: randomInt(1, 10, sessionRng),
    })),
  }
}

export async function fetchReasonAnalysis () {
  if (!cachedReasonAnalysis) {
    cachedReasonAnalysis = buildReasonAnalysis()
  }
  return clone(cachedReasonAnalysis)
}

export async function fetchReasonTrends () {
  if (!cachedReasonAnalysis) {
    cachedReasonAnalysis = buildReasonAnalysis()
  }
  return clone(cachedReasonAnalysis.trendData)
}

export async function fetchTopReturnItems () {
  if (!cachedReasonAnalysis) {
    cachedReasonAnalysis = buildReasonAnalysis()
  }
  return clone(cachedReasonAnalysis.topItems)
}

export async function fetchBuyerInsights () {
  return {
    totalBuyers: randomInt(50, 200, sessionRng),
    returningBuyers: randomInt(10, 50, sessionRng),
    firstTimeBuyers: randomInt(20, 100, sessionRng),
  }
}
