import { addresses, coupons, merchantMenus, merchants } from '@/apps/takeout/data/mockData'
import { chance, createSessionRng, pickByRng, randomFloat, randomInt, shuffleByRng } from '@/shared/utils/sessionRandom'

const wait = (ms = 180) => new Promise(resolve => setTimeout(resolve, ms))

const rushThemes = [
  {
    label: 'Lunch Rush Hours',
    neighborhood: 'Guiyu Quarter',
    weatherLine: 'Overcast to Light Rain 19°C',
    guideLine: 'During peak hours, check delivery fee and ETA first, then decide to order alone or group.',
    accent: '#d95f29',
    surface: '#fff4ec',
  },
  {
    label: 'Dinner Supply Hours',
    neighborhood: 'Xiaoqiao North',
    weatherLine: 'Evening Breeze 23°C',
    guideLine: 'Dinner orders are rising, prioritize merchants with stable fulfillment.',
    accent: '#b8473d',
    surface: '#fff6f3',
  },
  {
    label: 'Late Night Speed Hours',
    neighborhood: 'Yunqi Street',
    weatherLine: 'Clear 21°C',
    guideLine: 'Late night is perfect for low min-order, fast delivery light combos.',
    accent: '#7a3e2f',
    surface: '#fff7f0',
  },
  {
    label: 'Rainy Day Compensation Hours',
    neighborhood: 'Haitong Lane',
    weatherLine: 'Showers 17°C',
    guideLine: 'Rain boosts delivery fees, but discounts and compensation coupons become more generous.',
    accent: '#5a5f8c',
    surface: '#f2f4ff',
  },
]

const moodTags = ['Office Fuel', 'Solo Treat', 'Duo Split', 'Overtime Fuel', 'Late Night Calories']
const courierNames = ['Cheng Ye', 'Lin Ce', 'Zhou Yu', 'Gu Xiao', 'Xu Lan', 'Shen Yi']
const addressSuffixes = ['Near Metro', 'Office Building North Gate', 'Community East Gate', 'Parking Lot Side', 'Garden Corridor']
const orderStages = ['Order Submitted', 'Restaurant Preparing', 'Rider Picked Up', 'Out for Delivery', 'Delivered']

let sessionRng = createSessionRng()
let cachedSessionData = null

function clone (value) {
  return JSON.parse(JSON.stringify(value ?? null))
}

function nowText (ts = Date.now()) {
  return new Date(ts).toLocaleString('zh-CN', { hour12: false })
}

function makeId (prefix = 'takeout') {
  return `${prefix}-${Date.now()}-${randomInt(0, 999_999, sessionRng).toString(16).slice(2, 8)}`
}

function parseAverage (text = '') {
  const matched = String(text || '').match(/(\d+)/)
  return matched ? Number(matched[1]) : 28
}

function buildTimeline ({ stageIndex = 1, etaText = '34-42 min', merchantName = '', riderName = '' } = {}) {
  const baseLines = [
    'Order has entered the delivery queue.',
    `${merchantName || 'Merchant'} confirmed receipt, kitchen starting preparation.`,
    `${riderName || 'Rider'} has picked up from store, ready to depart.`,
    'Rider is heading to delivery address.',
    'Order safely delivered.',
  ]
  return orderStages.map((label, index) => ({
    id: `step-${index}`,
    label,
    detail: baseLines[index],
    complete: index <= stageIndex,
    active: index === stageIndex,
    time: nowText(Date.now() - (orderStages.length - index) * 6 * 60 * 1000),
    etaText,
  }))
}

function buildOrderRecord ({ merchant, items, address, stageIndex = 1, couponTitle = '', source = 'current', createdAt = Date.now(), rng = sessionRng } = {}) {
  const itemLines = (items || []).map(item => ({
    id: makeId('takeout-line'),
    productId: item.productId,
    skuId: item.skuId,
    name: item.name,
    spec: item.spec,
    qty: item.qty,
    price: item.price,
    options: clone(item.options || []),
  }))
  const subtotal = itemLines.reduce((sum, item) => sum + Number(item.price || 0) * Number(item.qty || 0), 0)
  const packageFee = Number(merchant?.packageFee || 0)
  const deliveryFee = Math.max(1, Number(merchant?.delivery?.fee || 3)) + Number(address?.deliveryFeeDelta || 0)
  const discount = couponTitle ? randomInt(4, 14, rng) : randomInt(0, 8, rng)
  const total = Math.max(0, subtotal + packageFee + deliveryFee - discount)
  const etaStart = Math.max(18, Number(String(merchant?.delivery?.eta || '30-40').split('-')[0] || 30) + Number(address?.etaBias || 0))
  const etaEnd = etaStart + randomInt(8, 14, rng)
  const riderName = pickByRng(courierNames, rng)
  return {
    orderId: makeId('takeout-order'),
    merchantId: merchant?.id || '',
    merchantName: merchant?.name || 'Unknown Merchant',
    statusIndex: stageIndex,
    statusLabel: orderStages[stageIndex] || orderStages[0],
    deliveryWave: pickByRng(moodTags, rng),
    etaText: `${etaStart}-${etaEnd} min`,
    createdAt: nowText(createdAt),
    createdAtTs: createdAt,
    riderName,
    riderLine: `${riderName} · ${pickByRng(['Electric Bike', 'Walking Delivery', 'Scooter'], rng)}`,
    addressId: address?.id || '',
    addressLabel: `${address?.label || 'Address'} · ${address?.detail || ''}`,
    phoneTail: address?.phone?.slice(-4) || '1289',
    paymentMethod: pickByRng(['Online Payment', 'Quick Pay', 'Corporate Meal Subsidy'], rng),
    couponTitle,
    note: pickByRng(['Less spicy less oily', 'Extra napkins please', 'Leave at front desk', 'Call when arriving'], rng),
    items: itemLines,
    totals: {
      subtotal,
      packageFee,
      deliveryFee,
      discount,
      total,
    },
    timeline: buildTimeline({ stageIndex, etaText: `${etaStart}-${etaEnd} min`, merchantName: merchant?.name, riderName }),
    source,
    canAdvance: stageIndex < orderStages.length - 1,
  }
}

function buildSessionData () {
  const theme = pickByRng(rushThemes, sessionRng)
  const shuffledMerchants = shuffleByRng(clone(merchants), sessionRng)
  const merchantList = shuffledMerchants.map((merchant, index) => {
    const rating = Number(Math.min(5, Math.max(4.2, merchant.rating + randomInt(-2, 3, sessionRng) / 10)).toFixed(1))
    const distance = Number(Math.max(0.6, merchant.distance + randomInt(-7, 11, sessionRng) / 10).toFixed(1))
    const fee = Number(Math.max(1.5, merchant.delivery.fee + randomInt(-8, 12, sessionRng) / 10).toFixed(1))
    const etaMin = Math.max(16, Number(String(merchant.delivery.eta).split('-')[0] || 28) + randomInt(-5, 7, sessionRng))
    const etaMax = etaMin + randomInt(8, 14, sessionRng)
    const minOrder = Math.max(16, merchant.price.minOrder + randomInt(-6, 8, sessionRng))
    const average = Math.max(20, parseAverage(merchant.price.average) + randomInt(-6, 10, sessionRng))
    return {
      ...merchant,
      rating,
      monthlySales: Math.max(220, merchant.monthlySales + randomInt(-360, 540, sessionRng)),
      distance,
      open: index === 0 ? true : chance(0.82, sessionRng),
      rushLabel: pickByRng(['Stable Output', 'Peak Rush', 'Rider Scarcity', 'Subsidy Boost'], sessionRng),
      delivery: {
        ...merchant.delivery,
        fee,
        eta: `${etaMin}-${etaMax}`,
        mode: pickByRng(['Platform Delivery', 'Merchant Self-Delivery', 'Express Crowdsource'], sessionRng),
      },
      price: {
        minOrder,
        average: `Avg ${average}`,
      },
      badges: shuffleByRng(merchant.badges || [], sessionRng).slice(0, 2),
      tags: shuffleByRng(merchant.tags || [], sessionRng).slice(0, 3),
      featuredDish: pickByRng(['Must-Try Warming Soup', 'Dinner Combo', 'Light Combo', 'Late Night Fuel'], sessionRng),
      moodTag: pickByRng(moodTags, sessionRng),
      accent: pickByRng(['#b8473d', '#d95f29', '#6f6db2', '#3f7d6b', '#a0572d'], sessionRng),
      shippingHint: pickByRng(['Scheduled delivery available', 'Invoice available', 'Merchant discounts stack with coupons', 'Pre-meal phone contact supported'], sessionRng),
    }
  })

  const menuMap = Object.fromEntries(Object.entries(clone(merchantMenus)).map(([merchantId, detail]) => {
    const merchant = merchantList.find(item => item.id === merchantId)
    const packageFee = Number(Math.max(1, detail.packageFee + randomInt(-4, 8, sessionRng) / 10).toFixed(1))
    return [merchantId, {
      ...detail,
      id: merchantId,
      merchantId,
      packageFee,
      delivery: {
        ...detail.delivery,
        fee: merchant?.delivery?.fee ?? detail.delivery.fee,
        eta: merchant?.delivery?.eta ?? detail.delivery.eta,
        mode: merchant?.delivery?.mode ?? detail.delivery.mode,
      },
      description: `${detail.description} · ${pickByRng(['Stable output', 'Peak pricing includes fluctuation', 'Great for group orders'], sessionRng)}`,
      promotions: detail.promotions.map(item => ({
        ...item,
        threshold: Math.max(0, Number(item.threshold || 0) + randomInt(-6, 10, sessionRng)),
        discount: Math.max(0, Number(item.discount || 0) + randomInt(-3, 6, sessionRng)),
      })),
      categories: detail.categories.map(category => ({
        ...category,
        products: category.products.map(product => ({
          ...product,
          merchantId,
          monthlySales: Math.max(60, product.monthlySales + randomInt(-90, 180, sessionRng)),
          rating: Math.max(88, Math.min(99, product.rating + randomInt(-4, 3, sessionRng))),
          moodLine: pickByRng(['Great for solo', 'Safe to split', 'After work fuel', 'Stable output during peak'], sessionRng),
          skus: product.skus.map(sku => ({
            ...sku,
            price: Math.max(12, sku.price + randomInt(-3, 8, sessionRng)),
          })),
        })),
      })),
    }]
  }))

  const addressList = clone(addresses).map((address, index) => ({
    ...address,
    label: `${address.label || ['Office', 'Home', 'Friend'][index % 3]} Station`,
    detail: `${address.detail} ${addressSuffixes[index % addressSuffixes.length]}`,
    etaBias: randomInt(-2, 8, sessionRng),
    deliveryFeeDelta: randomFloat(0, 2.5, sessionRng, 1),
    slotHints: shuffleByRng(['Deliver ASAP', 'Deliver by 18:30', 'Deliver after 20:00', 'Leave at front desk'], sessionRng).slice(0, 2),
  }))

  const couponList = clone(coupons).map((coupon, index) => ({
    ...coupon,
    threshold: Math.max(0, Number(coupon.threshold || 0) + randomInt(-6, 10, sessionRng)),
    discount: Math.max(2, Number(coupon.discount || 0) + randomInt(-2, 5, sessionRng)),
    title: coupon.title || `${['Lunch Subsidy', 'Late Night Return', 'Split Discount'][index % 3]} ${randomInt(1, 9, sessionRng)}`,
    merchantId: coupon.merchantId || pickByRng([null, ...merchantList.map(item => item.id)], sessionRng),
    expiresLine: pickByRng(['Valid until 22:00 tonight', 'Valid during current business hours', 'Current rush period only'], sessionRng),
  }))
  couponList.unshift({
    id: makeId('takeout-wave-coupon'),
    title: `${theme.label} Subsidy Coupon`,
    description: 'Valid at all merchants during current hours',
    threshold: 42,
    discount: randomInt(8, 14, sessionRng),
    merchantId: null,
    expiresLine: 'Valid during current period, recommended to use before ordering.',
  })

  const favorites = shuffleByRng(merchantList.map(item => item.id), sessionRng).slice(0, 2)
  const seededOrders = merchantList.slice(0, 2).map((merchant, index) => {
    const detail = menuMap[merchant.id]
    const firstProduct = detail?.categories?.[0]?.products?.[0]
    const firstSku = firstProduct?.skus?.[0]
    const address = addressList[index % addressList.length]
    return buildOrderRecord({
      merchant: { ...merchant, packageFee: detail?.packageFee || 0 },
      items: [{
        productId: firstProduct?.id,
        skuId: firstSku?.id,
        name: firstProduct?.name,
        spec: firstSku?.spec,
        qty: index === 0 ? 1 : 2,
        price: firstSku?.price || 0,
        options: [],
      }],
      address,
      stageIndex: index === 0 ? 3 : 4,
      couponTitle: index === 0 ? couponList[0]?.title || '' : '',
      source: 'seeded',
      createdAt: Date.now() - (index + 1) * 32 * 60 * 1000,
      rng: sessionRng,
    })
  })

  const notifications = seededOrders.map((order, index) => ({
    id: makeId('takeout-notice'),
    tone: index === 0 ? 'warn' : 'info',
    title: index === 0 ? `${order.merchantName} order arriving soon` : `${order.merchantName} completed and signed`,
    detail: index === 0 ? `Current ETA ${order.etaText}, please note rider phone ending in ${order.phoneTail}.` : `Historical order ${order.orderId.slice(-6)} can reorder with one click.`,
    createdAt: nowText(Date.now() - (index + 1) * 9 * 60 * 1000),
    orderId: order.orderId,
  }))

  const featuredMerchantId = merchantList[0]?.id || ''
  const themeLabel = pickByRng(['Check hot items first, then delivery', 'Today good for low min-order fast delivery', 'Note discount-address combination'], sessionRng)

  return {
    sessionMeta: {
      sessionTag: `${theme.label}-${randomInt(10, 99, sessionRng)}`,
      rushLabel: theme.label,
      neighborhood: theme.neighborhood,
      weatherLine: theme.weatherLine,
      guideLine: theme.guideLine,
      accent: theme.accent,
      surface: theme.surface,
      openedAt: nowText(),
      themeLabel,
      featuredMerchantId,
    },
    merchants: merchantList,
    merchantMenus: menuMap,
    addresses: addressList,
    coupons: couponList,
    orders: seededOrders,
    notifications,
    favorites,
  }
}

function getSessionData () {
  if (!cachedSessionData) {
    cachedSessionData = buildSessionData()
  }
  return clone(cachedSessionData)
}

export function fetchTakeoutSessionSnapshot () {
  return getSessionData()
}

export async function fetchTakeoutSession () {
  await wait(220)
  return getSessionData()
}

export async function submitTakeoutOrder (payload = {}) {
  await wait(260)
  const session = getSessionData()
  const merchant = session.merchants.find(item => item.id === payload.merchantId)
  const detail = session.merchantMenus[payload.merchantId]
  const address = session.addresses.find(item => item.id === payload.addressId) || session.addresses[0]
  const order = buildOrderRecord({
    merchant: { ...merchant, packageFee: detail?.packageFee || 0 },
    items: payload.items || [],
    address,
    stageIndex: 1,
    couponTitle: payload.couponTitle || '',
    source: 'current',
    createdAt: Date.now(),
    rng: sessionRng,
  })
  return order
}

export function resetTakeoutMockSession () {
  sessionRng = createSessionRng()
  cachedSessionData = null
}

export function restoreTakeoutMockSession (snapshot = null) {
  cachedSessionData = clone(snapshot)
}
