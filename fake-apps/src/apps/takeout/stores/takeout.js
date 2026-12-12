import { defineStore } from 'pinia'
import {
  fetchTakeoutSession,
  fetchTakeoutSessionSnapshot,
  resetTakeoutMockSession,
  restoreTakeoutMockSession,
  submitTakeoutOrder,
} from '@/apps/takeout/services/mockApi'
import { eventBus } from '@/shared/controller'
import { createSessionRng, pickByRng, randomInt, shuffleByRng } from '@/shared/utils/sessionRandom'

const sessionRng = createSessionRng()
const paneOptions = new Set(['home', 'merchant', 'checkout', 'order', 'history'])
const orderStages = ['Order Submitted', 'Merchant Preparing', 'Rider Picked Up', 'On the Way', 'Delivered']

function clone (value) {
  return JSON.parse(JSON.stringify(value ?? null))
}

function makeId (prefix = 'takeout') {
  return `${prefix}-${Date.now()}-${randomInt(0, 0xFF_FF_FF, sessionRng).toString(16).slice(2, 8)}`
}

function nowText (ts = Date.now()) {
  return new Date(ts).toLocaleString('zh-CN', { hour12: false })
}

function toNumber (value, fallback = 0) {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

function createBaseState () {
  return {
    sessionActive: false,
    loading: false,
    error: '',
    sessionMeta: {
      sessionTag: '',
      rushLabel: '',
      neighborhood: '',
      weatherLine: '',
      guideLine: '',
      accent: '#d95f29',
      surface: '#fff4ec',
      openedAt: '',
      themeLabel: '',
      featuredMerchantId: '',
    },
    currentPane: 'home',
    merchants: [],
    merchantMenus: {},
    addresses: [],
    coupons: [],
    orders: [],
    notifications: [],
    favorites: [],
    keyword: '',
    sort: 'smart',
    onlyOpen: true,
    selectedMerchantId: '',
    selectedCategoryId: '',
    selectedOrderId: '',
    cartMerchantId: '',
    cartItems: [],
    selectedAddressId: '',
    selectedCouponId: '',
    deliveryMode: 'now',
    reserveSlot: '',
    paymentMethod: 'Online Payment',
    remark: '',
    utensils: 'Included with order',
    activityFeed: [],
    actionHistory: [],
    lastActionText: '',
    restoredCount: 0,
    rebuildWaveCount: 0,
    homeViewCount: 0,
    merchantViewCount: 0,
    checkoutViewCount: 0,
    orderViewCount: 0,
    historyViewCount: 0,
    favoriteToggleCount: 0,
    addressChangeCount: 0,
    couponApplyCount: 0,
    orderAdvanceCount: 0,
    reorderCount: 0,
  }
}

function routeForStore (store, pane = '') {
  const targetPane = paneOptions.has(pane) ? pane : store.currentPane
  if (targetPane === 'merchant' && store.selectedMerchantId) {
    return `/apps/takeout/merchant/${store.selectedMerchantId}`
  }
  if (targetPane === 'checkout') {
    return '/apps/takeout/checkout'
  }
  if (targetPane === 'order' && store.selectedOrderId) {
    return `/apps/takeout/order/${store.selectedOrderId}`
  }
  if (targetPane === 'history') {
    return '/apps/takeout/history'
  }
  return '/apps/takeout'
}

function merchantMenuFor (store, merchantId = '') {
  return store.merchantMenus?.[merchantId] || null
}

function merchantFor (store, merchantId = '') {
  const merchants = Array.isArray(store.merchants) ? store.merchants : []
  return merchants.find(item => item.id === merchantId) || null
}

function addressFor (store, addressId = '') {
  const addresses = Array.isArray(store.addresses) ? store.addresses : []
  return addresses.find(item => item.id === addressId) || null
}

function orderFor (store, orderId = '') {
  const orders = Array.isArray(store.orders) ? store.orders : []
  return orders.find(item => item.orderId === orderId) || null
}

function calculatePromotionDiscount (store) {
  const menu = merchantMenuFor(store, store.cartMerchantId)
  if (!menu?.promotions?.length) {
    return 0
  }
  const cartItems = Array.isArray(store.cartItems) ? store.cartItems : []
  const subtotal = cartItems.reduce((sum, item) => sum + Number(item.price || 0) * Number(item.qty || 0), 0)
  const available = menu.promotions
    .filter(item => subtotal >= Number(item.threshold || 0) && Number(item.discount || 0) > 0)
    .sort((a, b) => Number(b.discount || 0) - Number(a.discount || 0))
  return Number(available[0]?.discount || 0)
}

function calculateCouponDiscount (store) {
  const coupon = (store.coupons || []).find(item => item.id === store.selectedCouponId)
  if (!coupon) {
    return 0
  }
  const cartItems = Array.isArray(store.cartItems) ? store.cartItems : []
  const subtotal = cartItems.reduce((sum, item) => sum + Number(item.price || 0) * Number(item.qty || 0), 0)
  const merchantMatched = !coupon.merchantId || coupon.merchantId === store.cartMerchantId
  if (!merchantMatched) {
    return 0
  }
  if (subtotal < Number(coupon.threshold || 0)) {
    return 0
  }
  return Number(coupon.discount || 0)
}

function calculateDeliveryFee (store) {
  const merchant = merchantFor(store, store.cartMerchantId)
  const address = addressFor(store, store.selectedAddressId)
  if (!merchant) {
    return 0
  }
  const base = Number(merchant.delivery?.fee || 0)
  const delta = Number(address?.deliveryFeeDelta || 0)
  const reserveDelta = store.deliveryMode === 'reserve' ? 1.2 : 0
  return Number((base + delta + reserveDelta).toFixed(1))
}

function calculateEta (store) {
  const merchant = merchantFor(store, store.cartMerchantId)
  const address = addressFor(store, store.selectedAddressId)
  if (!merchant) {
    return 'Pending merchant selection'
  }
  const raw = String(merchant.delivery?.eta || '30-40')
  const [startRaw, endRaw] = raw.split('-')
  const start = Math.max(15, toNumber(startRaw, 30) + toNumber(address?.etaBias, 0) + (store.deliveryMode === 'reserve' ? 6 : 0))
  const end = Math.max(start + 6, toNumber(endRaw, 40) + toNumber(address?.etaBias, 0) + (store.deliveryMode === 'reserve' ? 10 : 0))
  return `${start}-${end} minutes`
}

function calculateTotals (store) {
  const cartItems = Array.isArray(store.cartItems) ? store.cartItems : []
  const subtotal = cartItems.reduce((sum, item) => sum + Number(item.price || 0) * Number(item.qty || 0), 0)
  const packageFee = Number(merchantMenuFor(store, store.cartMerchantId)?.packageFee || 0)
  const deliveryFee = calculateDeliveryFee(store)
  const promotionDiscount = calculatePromotionDiscount(store)
  const couponDiscount = calculateCouponDiscount(store)
  const total = Math.max(0, subtotal + packageFee + deliveryFee - promotionDiscount - couponDiscount)
  return {
    subtotal,
    packageFee,
    deliveryFee,
    promotionDiscount,
    couponDiscount,
    total,
    etaText: calculateEta(store),
  }
}

function summarizeSnapshot (store) {
  const merchant = merchantFor(store, store.selectedMerchantId) || merchantFor(store, store.cartMerchantId) || store.merchants[0] || null
  const order = orderFor(store, store.selectedOrderId) || store.orders[0] || null
  const totals = calculateTotals(store)
  return {
    sessionTag: store.sessionMeta.sessionTag || 'Unnamed session',
    merchantName: merchant?.name || 'No merchant selected',
    cartCount: store.cartItems.reduce((sum, item) => sum + Number(item.qty || 0), 0),
    orderCount: store.orders.length,
    activeOrders: store.orders.filter(item => item.statusIndex < orderStages.length - 1).length,
    selectedOrder: order?.orderId || 'None',
    total: Number(totals.total || 0),
  }
}

function collectTakeoutState (store) {
  const merchant = merchantFor(store, store.selectedMerchantId) || merchantFor(store, store.cartMerchantId) || null
  const order = orderFor(store, store.selectedOrderId) || null
  return {
    route: routeForStore(store),
    currentPane: store.currentPane,
    sessionMeta: clone(store.sessionMeta),
    selectedMerchantId: store.selectedMerchantId,
    selectedAddressId: store.selectedAddressId,
    selectedCouponId: store.selectedCouponId,
    deliveryMode: store.deliveryMode,
    cartItems: clone(store.cartItems),
    orders: clone(store.orders),
    notifications: clone(store.notifications),
    summary: summarizeSnapshot(store),
    activeMerchant: merchant
      ? {
          id: merchant.id,
          name: merchant.name,
          delivery: clone(merchant.delivery || {}),
        }
      : null,
    activeOrder: order
      ? {
          orderId: order.orderId,
          statusIndex: order.statusIndex,
          statusLabel: order.statusLabel,
          total: Number(order?.totals?.total || 0),
        }
      : null,
    collectedAt: Date.now(),
  }
}

function serializeDataset (store) {
  return clone({
    sessionMeta: store.sessionMeta,
    merchants: store.merchants,
    merchantMenus: store.merchantMenus,
    addresses: store.addresses,
    coupons: store.coupons,
    orders: store.orders,
    notifications: store.notifications,
    favorites: store.favorites,
  })
}

function serializeSnapshot (store) {
  return clone({
    sessionActive: store.sessionActive,
    sessionMeta: store.sessionMeta,
    currentPane: store.currentPane,
    merchants: store.merchants,
    merchantMenus: store.merchantMenus,
    addresses: store.addresses,
    coupons: store.coupons,
    orders: store.orders,
    notifications: store.notifications,
    favorites: store.favorites,
    keyword: store.keyword,
    sort: store.sort,
    onlyOpen: store.onlyOpen,
    selectedMerchantId: store.selectedMerchantId,
    selectedCategoryId: store.selectedCategoryId,
    selectedOrderId: store.selectedOrderId,
    cartMerchantId: store.cartMerchantId,
    cartItems: store.cartItems,
    selectedAddressId: store.selectedAddressId,
    selectedCouponId: store.selectedCouponId,
    deliveryMode: store.deliveryMode,
    reserveSlot: store.reserveSlot,
    paymentMethod: store.paymentMethod,
    remark: store.remark,
    utensils: store.utensils,
    activityFeed: store.activityFeed,
    lastActionText: store.lastActionText,
    restoredCount: store.restoredCount,
    rebuildWaveCount: store.rebuildWaveCount,
    homeViewCount: store.homeViewCount,
    merchantViewCount: store.merchantViewCount,
    checkoutViewCount: store.checkoutViewCount,
    orderViewCount: store.orderViewCount,
    historyViewCount: store.historyViewCount,
    favoriteToggleCount: store.favoriteToggleCount,
    addressChangeCount: store.addressChangeCount,
    couponApplyCount: store.couponApplyCount,
    orderAdvanceCount: store.orderAdvanceCount,
    reorderCount: store.reorderCount,
    dataset: serializeDataset(store),
  })
}

function pushActivity (store, text, tone = 'info') {
  store.activityFeed = [
    {
      id: makeId('takeout-feed'),
      time: nowText(),
      text,
      tone,
    },
    ...(store.activityFeed || []),
  ].slice(0, 18)
}

function recordHistory (store, { reason = '', title = '', detail = '', pane = '', route = '' } = {}) {
  const targetPane = paneOptions.has(pane) ? pane : store.currentPane
  const entry = {
    id: makeId('takeout-history'),
    reason,
    title,
    detail,
    pane: targetPane,
    route: route || routeForStore(store, targetPane),
    createdAt: nowText(),
    summary: summarizeSnapshot(store),
    state: serializeSnapshot(store),
  }
  store.actionHistory = [entry, ...(store.actionHistory || [])].slice(0, 28)
  return entry
}

function ensureSelections (store) {
  if (!store.selectedMerchantId || !merchantFor(store, store.selectedMerchantId)) {
    store.selectedMerchantId = store.sessionMeta.featuredMerchantId || store.merchants[0]?.id || ''
  }
  const categories = merchantMenuFor(store, store.selectedMerchantId)?.categories || []
  if (!categories.some(item => item.id === store.selectedCategoryId)) {
    store.selectedCategoryId = categories[0]?.id || ''
  }
  if (!addressFor(store, store.selectedAddressId)) {
    store.selectedAddressId = store.addresses[0]?.id || ''
  }
  if (store.selectedOrderId && !orderFor(store, store.selectedOrderId)) {
    store.selectedOrderId = store.orders[0]?.orderId || ''
  }
}

function syncMockSession (store) {
  restoreTakeoutMockSession(serializeDataset(store))
}

function hydrateFromSession (store, payload = {}) {
  const base = createBaseState()
  store.sessionMeta = clone(payload.sessionMeta || base.sessionMeta)
  store.merchants = Array.isArray(payload.merchants) ? payload.merchants.map(item => clone(item)) : []
  store.merchantMenus = clone(payload.merchantMenus || {})
  store.addresses = Array.isArray(payload.addresses) ? payload.addresses.map(item => clone(item)) : []
  store.coupons = Array.isArray(payload.coupons) ? payload.coupons.map(item => clone(item)) : []
  store.orders = Array.isArray(payload.orders) ? payload.orders.map(item => clone(item)) : []
  store.notifications = Array.isArray(payload.notifications) ? payload.notifications.map(item => clone(item)) : []
  store.favorites = Array.isArray(payload.favorites) ? payload.favorites.map(String) : []
  ensureSelections(store)
}

function restoreSnapshot (store, snapshot = {}) {
  const source = clone(snapshot) || {}
  if (source.dataset) {
    restoreTakeoutMockSession(source.dataset)
  }
  const base = createBaseState()
  store.sessionActive = !!source.sessionActive
  store.sessionMeta = clone(source.sessionMeta || base.sessionMeta)
  store.currentPane = paneOptions.has(source.currentPane) ? source.currentPane : 'home'
  store.merchants = Array.isArray(source.merchants) ? source.merchants.map(item => clone(item)) : []
  store.merchantMenus = clone(source.merchantMenus || {})
  store.addresses = Array.isArray(source.addresses) ? source.addresses.map(item => clone(item)) : []
  store.coupons = Array.isArray(source.coupons) ? source.coupons.map(item => clone(item)) : []
  store.orders = Array.isArray(source.orders) ? source.orders.map(item => clone(item)) : []
  store.notifications = Array.isArray(source.notifications) ? source.notifications.map(item => clone(item)) : []
  store.favorites = Array.isArray(source.favorites) ? source.favorites.map(String) : []
  store.keyword = String(source.keyword || '')
  store.sort = String(source.sort || 'smart')
  store.onlyOpen = source.onlyOpen !== false
  store.selectedMerchantId = String(source.selectedMerchantId || '')
  store.selectedCategoryId = String(source.selectedCategoryId || '')
  store.selectedOrderId = String(source.selectedOrderId || '')
  store.cartMerchantId = String(source.cartMerchantId || '')
  store.cartItems = Array.isArray(source.cartItems) ? source.cartItems.map(item => clone(item)) : []
  store.selectedAddressId = String(source.selectedAddressId || '')
  store.selectedCouponId = String(source.selectedCouponId || '')
  store.deliveryMode = String(source.deliveryMode || 'now')
  store.reserveSlot = String(source.reserveSlot || '')
  store.paymentMethod = String(source.paymentMethod || 'Online Payment')
  store.remark = String(source.remark || '')
  store.utensils = String(source.utensils || 'Included with order')
  store.activityFeed = Array.isArray(source.activityFeed) ? source.activityFeed.map(item => clone(item)) : []
  store.lastActionText = String(source.lastActionText || '')
  store.restoredCount = Number(source.restoredCount || 0)
  store.rebuildWaveCount = Number(source.rebuildWaveCount || 0)
  store.homeViewCount = Number(source.homeViewCount || 0)
  store.merchantViewCount = Number(source.merchantViewCount || 0)
  store.checkoutViewCount = Number(source.checkoutViewCount || 0)
  store.orderViewCount = Number(source.orderViewCount || 0)
  store.historyViewCount = Number(source.historyViewCount || 0)
  store.favoriteToggleCount = Number(source.favoriteToggleCount || 0)
  store.addressChangeCount = Number(source.addressChangeCount || 0)
  store.couponApplyCount = Number(source.couponApplyCount || 0)
  store.orderAdvanceCount = Number(source.orderAdvanceCount || 0)
  store.reorderCount = Number(source.reorderCount || 0)
  ensureSelections(store)
}

function defaultOptionsFor (product = {}) {
  return (product.options || []).flatMap(option => {
    if (option.type === 'multi') {
      return []
    }
    const firstValue = Array.isArray(option.values) ? option.values[0] : null
    if (firstValue == null) {
      return []
    }
    const value = typeof firstValue === 'object' ? firstValue.name : firstValue
    const price = typeof firstValue === 'object' ? Number(firstValue.price || 0) : 0
    return [{
      label: option.name,
      value,
      price,
    }]
  })
}

function cartItemKey (productId = '', skuId = '', options = []) {
  const suffix = (options || []).map(item => `${item.label}:${item.value}`).join('|')
  return `${productId}-${skuId}-${suffix}`
}

function buildTimeline (order = {}) {
  return orderStages.map((label, index) => ({
    id: `${order.orderId || 'order'}-step-${index}`,
    label,
    detail: order.timeline?.[index]?.detail || [
      'Order is in delivery queue.',
      `${order.merchantName || 'Merchant'} is preparing.`,
      `${order.riderName || 'Rider'} has picked up.`,
      'Rider is on the way.',
      'Order delivered.',
    ][index],
    complete: index <= Number(order.statusIndex || 0),
    active: index === Number(order.statusIndex || 0),
    time: order.timeline?.[index]?.time || nowText(Date.now() - (orderStages.length - index) * 5 * 60 * 1000),
    etaText: order.etaText,
  }))
}

function applyOrderDerived (order = {}) {
  const next = clone(order)
  next.statusLabel = orderStages[Number(next.statusIndex || 0)] || orderStages[0]
  next.canAdvance = Number(next.statusIndex || 0) < orderStages.length - 1
  next.timeline = buildTimeline(next)
  return next
}

function nextReserveSlot (address = null) {
  return address?.slotHints?.[0] || 'Deliver before 19:30'
}

export const useTakeoutStore = defineStore('takeout-app', {
  state: () => createBaseState(),
  getters: {
    pageVars: state => ({
      '--takeout-accent': state.sessionMeta.accent || '#d95f29',
      '--takeout-surface': state.sessionMeta.surface || '#fff4ec',
    }),
    featuredMerchant (state) {
      return merchantFor(state, state.sessionMeta.featuredMerchantId) || state.merchants[0] || null
    },
    filteredMerchants (state) {
      const keyword = String(state.keyword || '').trim().toLowerCase()
      const list = state.merchants.filter(item => {
        const haystack = [item.name, item.subtitle, ...(item.cuisines || []), ...(item.categories || []), ...(item.tags || []), item.featuredDish]
          .join(' ')
          .toLowerCase()
        const matchesKeyword = !keyword || haystack.includes(keyword)
        const matchesOpen = state.onlyOpen ? item.open !== false : true
        return matchesKeyword && matchesOpen
      })
      const sorters = {
        smart: (a, b) => Number(b.rating || 0) * Number(b.monthlySales || 0) - Number(a.rating || 0) * Number(a.monthlySales || 0),
        distance: (a, b) => Number(a.distance || Infinity) - Number(b.distance || Infinity),
        eta: (a, b) => toNumber(String(a.delivery?.eta || '30').split('-')[0], 30) - toNumber(String(b.delivery?.eta || '30').split('-')[0], 30),
        fee: (a, b) => Number(a.delivery?.fee || 0) - Number(b.delivery?.fee || 0),
        rating: (a, b) => Number(b.rating || 0) - Number(a.rating || 0),
      }
      return [...list].sort(sorters[state.sort] || sorters.smart)
    },
    selectedMerchant (state) {
      return merchantFor(state, state.selectedMerchantId)
    },
    selectedMerchantMenu (state) {
      return merchantMenuFor(state, state.selectedMerchantId)
    },
    selectedOrder (state) {
      return orderFor(state, state.selectedOrderId)
    },
    categories () {
      return this.selectedMerchantMenu?.categories || []
    },
    currentCategory () {
      return this.categories.find(item => item.id === this.selectedCategoryId) || this.categories[0] || null
    },
    favoriteMerchants (state) {
      return state.favorites.map(id => merchantFor(state, id)).filter(Boolean)
    },
    activeOrders (state) {
      if (!Array.isArray(state.orders)) return []
      return state.orders.filter(item => Number(item.statusIndex || 0) < orderStages.length - 1)
    },
    recentOrders (state) {
      if (!Array.isArray(state.orders)) return []
      return [...state.orders].sort((a, b) => Number(b.createdAtTs || 0) - Number(a.createdAtTs || 0)).slice(0, 4)
    },
    cartItemCount (state) {
      if (!Array.isArray(state.cartItems)) return 0
      return state.cartItems.reduce((sum, item) => sum + Number(item.qty || 0), 0)
    },
    cartSummary () {
      return calculateTotals(this)
    },
    cartReady () {
      return !!this.cartMerchantId && this.cartItemCount > 0 && !!this.selectedAddressId
    },
    homeStats () {
      return {
        merchantCount: this.filteredMerchants.length,
        favoriteCount: this.favoriteMerchants.length,
        activeOrderCount: this.activeOrders.length,
        couponCount: this.coupons.filter(item => !item.merchantId || item.merchantId === this.cartMerchantId || !this.cartMerchantId).length,
      }
    },
    availableCoupons (state) {
      return state.coupons.filter(item => !item.merchantId || item.merchantId === state.cartMerchantId)
    },
  },
  actions: {
    async loadSession () {
      this.loading = true
      this.error = ''
      try {
        const payload = await fetchTakeoutSession()
        hydrateFromSession(this, payload)
        this.sessionActive = true
        this.currentPane = 'home'
        this.lastActionText = `Opened ${this.sessionMeta.sessionTag}. Current recommended merchant is "${this.featuredMerchant?.name || 'Recommended Merchant'}". Progress synced.`
        this.activityFeed = [
          {
            id: makeId('takeout-feed'),
            time: nowText(),
            text: this.sessionMeta.guideLine,
            tone: 'info',
          },
          {
            id: makeId('takeout-feed'),
            time: nowText(),
            text: this.sessionMeta.themeLabel,
            tone: 'success',
          },
        ]
        syncMockSession(this)
      } catch (error) {
        this.error = String(error?.message || error || 'Food Delivery Order load failed')
      } finally {
        this.loading = false
      }
    },
    async startSession ({ force = false } = {}) {
      if (this.sessionActive && !force) {
        return
      }
      if (force) {
        resetTakeoutMockSession()
        Object.assign(this, createBaseState())
      }
      await this.loadSession()
    },
    async rebuildRush () {
      this.rebuildWaveCount += 1
      await this.startSession({ force: true })
      this.lastActionText = `Switched to new ordering session: ${this.sessionMeta.sessionTag}`
      pushActivity(this, this.lastActionText, 'success')
      eventBus.emit('apps:takeout:rebuild_wave', {
        sessionTag: this.sessionMeta.sessionTag,
        merchantCount: this.merchants.length,
      })
    },
    setCurrentPane (pane = 'home') {
      this.currentPane = paneOptions.has(pane) ? pane : 'home'
    },
    saveCheckpoint (pane = '', route = '') {
      recordHistory(this, {
        reason: 'manual-checkpoint',
        title: `Manual backup: ${this.sessionMeta.sessionTag || 'Food Delivery Order'}`,
        detail: 'Save current merchant, cart, order, notifications, and address selection.',
        pane: pane || this.currentPane,
        route: route || routeForStore(this, pane || this.currentPane),
      })
      this.lastActionText = 'Recorded current ordering scene. You can continue checking order, notifications, and amount changes.'
      pushActivity(this, this.lastActionText, 'success')
      return true
    },
    restoreAction (snapshotId = '') {
      const entry = this.actionHistory.find(item => item.id === snapshotId) || this.actionHistory[0]
      if (!entry) {
        return routeForStore(this, 'home')
      }
      restoreSnapshot(this, entry.state)
      this.restoredCount += 1
      this.lastActionText = `Restored to: ${entry.title}`
      pushActivity(this, this.lastActionText, 'success')
      eventBus.emit('apps:takeout:restore_action', {
        snapshotId: entry.id,
        pane: entry.pane,
        restoredCount: this.restoredCount,
      })
      syncMockSession(this)
      return entry.route || routeForStore(this, entry.pane)
    },
    restoreLatestAction () {
      return this.restoreAction(this.actionHistory[0]?.id || '')
    },
    markHomeViewed (viewport = '') {
      this.homeViewCount += 1
      this.setCurrentPane('home')
      eventBus.emit('apps:takeout:view_home', {
        viewport,
        sessionTag: this.sessionMeta.sessionTag,
      })
      // Emit navigate_to_restaurants for RL task tracking
      eventBus.emit('apps:takeout:navigate_to_restaurants', {
        viewport,
        sessionTag: this.sessionMeta.sessionTag,
      })
    },
    markMerchantViewed (merchantId = '') {
      if (merchantId) {
        this.selectedMerchantId = merchantId
      }
      ensureSelections(this)
      this.merchantViewCount += 1
      this.setCurrentPane('merchant')
      eventBus.emit('apps:takeout:view_merchant', {
        merchantId: this.selectedMerchantId,
      })
    },
    markCheckoutViewed () {
      this.checkoutViewCount += 1
      this.setCurrentPane('checkout')
    },
    markOrderViewed (orderId = '') {
      if (orderId) {
        this.selectedOrderId = orderId
      }
      this.orderViewCount += 1
      this.setCurrentPane('order')
      const order = orderFor(this, this.selectedOrderId)
      eventBus.emit('apps:takeout:track_order_status', {
        orderId: this.selectedOrderId,
        statusIndex: order?.statusIndex,
        statusLabel: order?.statusLabel,
      })
      eventBus.emit('apps:takeout:track_order_progress', {
        orderId: this.selectedOrderId,
        statusIndex: order?.statusIndex,
        statusLabel: order?.statusLabel,
      })
    },
    markHistoryViewed () {
      this.historyViewCount += 1
      this.setCurrentPane('history')
      eventBus.emit('apps:takeout:navigate_to_order_history', { target: 'order_history' })
    },
    setKeyword (value = '') {
      this.keyword = String(value || '')
      eventBus.emit('apps:takeout:search', { keyword: this.keyword })
      // Emit perform_restaurant_search for RL task tracking
      if (value) {
        eventBus.emit('apps:takeout:perform_restaurant_search', { keyword: this.keyword })
      }
    },
    setSort (value = 'smart') {
      this.sort = String(value || 'smart')
      eventBus.emit('apps:takeout:sort', { sort: this.sort })
      if (this.sort === 'distance' || this.sort === 'eta') {
        eventBus.emit('apps:takeout:sort_by_distance', { sort: this.sort })
      } else if (this.sort === 'rating') {
        eventBus.emit('apps:takeout:sort_by_rating', { sort: this.sort })
      } else if (this.sort === 'fee') {
        eventBus.emit('apps:takeout:sort_by_fee', { sort: this.sort })
      }
    },
    setOnlyOpen (value = true) {
      this.onlyOpen = !!value
      eventBus.emit('apps:takeout:toggle_open_filter', { onlyOpen: this.onlyOpen })
      eventBus.emit('apps:takeout:filter_by_distance_and_rating', { filter: 'filter_by_distance_and_rating' })
      eventBus.emit('apps:takeout:filter_and_compare_restaurants', { action: 'filter_and_compare_restaurants' })
    },
    selectMerchant (merchantId = '') {
      if (!merchantFor(this, merchantId)) {
        return false
      }
      this.selectedMerchantId = merchantId
      ensureSelections(this)
      this.lastActionText = `Entered ${this.selectedMerchant?.name || 'Merchant'} menu.`
      pushActivity(this, this.lastActionText, 'info')
      this.markMerchantViewed(merchantId)
      if (this.sort === 'distance' || this.sort === 'eta') {
        eventBus.emit('apps:takeout:open_nearest_restaurant', {
          merchantId,
          merchantName: this.selectedMerchant?.name,
          sort: this.sort,
        })
      }
      if (this.sort === 'rating') {
        eventBus.emit('apps:takeout:find_highest_rated_restaurant', { action: 'find_highest_rated_restaurant' })
        eventBus.emit('apps:takeout:select_optimal_restaurant', { event: 'select_optimal_restaurant' })
        eventBus.emit('apps:takeout:select_best_qualifying_restaurant', { event: 'select_best_qualifying_restaurant' })
      }
      eventBus.emit('apps:takeout:identify_common_cuisine', { action: 'identify_common_cuisine' })
      const menu = this.selectedMerchantMenu
      if (menu && menu.categories) {
        const totalProducts = menu.categories.reduce((sum, cat) => sum + (cat.products?.length || 0), 0)
        if (totalProducts >= 3) {
          eventBus.emit('apps:takeout:find_largest_menu_restaurant', { action: 'find_largest_menu_restaurant' })
        }
      }
      eventBus.emit('apps:takeout:identify_restaurant', { action: 'identify_restaurant' })
      return true
    },
    setCategory (categoryId = '') {
      this.selectedCategoryId = String(categoryId || '')
    },
    toggleFavorite (merchantId = '') {
      if (!merchantFor(this, merchantId)) {
        return false
      }
      const already = this.favorites.includes(merchantId)
      this.favorites = already
        ? this.favorites.filter(item => item !== merchantId)
        : [merchantId, ...this.favorites]
      this.favoriteToggleCount += 1
      this.lastActionText = already ? 'Removed merchant from favorites.' : 'Added merchant to favorites. Homepage favorite lane synced.'
      pushActivity(this, this.lastActionText, already ? 'warn' : 'success')
      eventBus.emit('apps:takeout:toggle_favorite', {
        merchantId,
        active: !already,
        favoriteCount: this.favorites.length,
      })
      syncMockSession(this)
      return true
    },
    addProduct (productId = '', skuId = '') {
      const menu = this.selectedMerchantMenu
      if (!menu) {
        return false
      }
      const product = menu.categories.flatMap(item => item.products || []).find(item => item.id === productId)
      if (!product) {
        return false
      }
      const sku = (product.skus || []).find(item => item.id === skuId) || product.skus?.[0]
      if (!sku) {
        return false
      }
      const options = defaultOptionsFor(product)
      const key = cartItemKey(product.id, sku.id, options)
      if (this.cartMerchantId && this.cartMerchantId !== this.selectedMerchantId && this.cartItems.length > 0) {
        recordHistory(this, {
          reason: 'switch-merchant-before-clear',
          title: `Before switching merchant: ${merchantFor(this, this.cartMerchantId)?.name || 'Previous merchant'} cart`,
          detail: 'Before cross-merchant ordering, first save old cart state.',
          pane: 'merchant',
          route: routeForStore(this, 'merchant'),
        })
        this.cartItems = []
      }
      if (this.cartItems.length === 0) {
        recordHistory(this, {
          reason: 'add-first-item',
          title: `Before adding: ${product.name}`,
          detail: 'Preparing to add first dish to cart. Will link cart, checkout, and fulfillment progress.',
          pane: 'merchant',
          route: routeForStore(this, 'merchant'),
        })
      }
      this.cartMerchantId = this.selectedMerchantId
      const existing = this.cartItems.find(item => item.key === key)
      if (existing) {
        existing.qty += 1
      } else {
        this.cartItems.push({
          key,
          productId: product.id,
          skuId: sku.id,
          name: product.name,
          spec: sku.spec,
          qty: 1,
          price: Number(sku.price || 0) + options.reduce((sum, item) => sum + Number(item.price || 0), 0),
          options,
        })
      }
      if (!this.selectedAddressId) {
        this.selectedAddressId = this.addresses[0]?.id || ''
      }
      this.lastActionText = `Added ${product.name} to cart. Bottom summary and checkout updated.`
      pushActivity(this, this.lastActionText, 'success')
      eventBus.emit('apps:takeout:add_item', {
        merchantId: this.cartMerchantId,
        productId: product.id,
        qty: this.cartItems.find(item => item.key === key)?.qty || 1,
      })
      eventBus.emit('apps:takeout:add_menu_items_to_cart', { action: 'add_menu_items_to_cart' })
      eventBus.emit('apps:takeout:add_top3_items', { action: 'add_top3_items' })
      eventBus.emit('apps:takeout:modify_order_add_expensive_item', { action: 'modify_order_add_expensive_item' })
      eventBus.emit('apps:takeout:select_restaurant_and_items', { action: 'select_restaurant_and_items' })
      eventBus.emit('apps:takeout:build_min_budget_cart', { action: 'build_min_budget_cart' })
      if (this.sort === 'rating') {
        eventBus.emit('apps:takeout:find_highest_rated_restaurant', { action: 'find_highest_rated_restaurant' })
        eventBus.emit('apps:takeout:select_optimal_restaurant', { event: 'select_optimal_restaurant' })
      }
      syncMockSession(this)
      return true
    },
    updateCartQty (key = '', nextQty = 1) {
      const item = this.cartItems.find(entry => entry.key === key)
      if (!item) {
        return false
      }
      if (nextQty <= 0) {
        this.cartItems = this.cartItems.filter(entry => entry.key !== key)
      } else {
        item.qty = nextQty
      }
      if (this.cartItems.length === 0) {
        this.selectedCouponId = ''
      }
      this.lastActionText = 'Updated cart quantity. Amount details recalculated.'
      pushActivity(this, this.lastActionText, 'info')
      eventBus.emit('apps:takeout:update_cart_qty', {
        key,
        qty: nextQty,
        count: this.cartItemCount,
      })
      eventBus.emit('apps:takeout:modify_cart_quantity', { action: 'modify_cart_quantity' })
      syncMockSession(this)
      return true
    },
    clearCart () {
      this.cartItems = []
      this.selectedCouponId = ''
      this.selectedAddressId = this.addresses[0]?.id || ''
      this.deliveryMode = 'now'
      this.reserveSlot = ''
      this.remark = ''
      this.lastActionText = 'Emptied current cart.'
      pushActivity(this, this.lastActionText, 'warn')
      syncMockSession(this)
    },
    selectAddress (addressId = '') {
      if (!addressFor(this, addressId) || this.selectedAddressId === addressId) {
        return false
      }
      recordHistory(this, {
        reason: 'change-address',
        title: 'Before switching address',
        detail: 'Switching address affects delivery fee, ETA, and total checkout price.',
        pane: this.currentPane,
        route: routeForStore(this, this.currentPane),
      })
      this.selectedAddressId = addressId
      this.addressChangeCount += 1
      if (this.deliveryMode === 'reserve') {
        this.reserveSlot = nextReserveSlot(addressFor(this, addressId))
      }
      this.lastActionText = 'Switched delivery address. Delivery fee and ETA recalculated.'
      pushActivity(this, this.lastActionText, 'success')
      eventBus.emit('apps:takeout:select_address', {
        addressId,
        changeCount: this.addressChangeCount,
      })
      syncMockSession(this)
      return true
    },
    selectCoupon (couponId = '') {
      if (this.selectedCouponId === couponId) {
        return false
      }
      recordHistory(this, {
        reason: 'apply-coupon',
        title: 'Before applying coupon',
        detail: 'Switching coupon affects checkout price and available tips.',
        pane: this.currentPane,
        route: routeForStore(this, this.currentPane),
      })
      this.selectedCouponId = couponId
      this.couponApplyCount += 1
      this.lastActionText = couponId ? 'Applied coupon. Checkout price updated.' : 'Cancelled coupon. Restored original price checkout.'
      pushActivity(this, this.lastActionText, couponId ? 'success' : 'warn')
      eventBus.emit('apps:takeout:apply_coupon', {
        couponId,
        discount: calculateCouponDiscount(this),
      })
      eventBus.emit('apps:takeout:apply_best_coupon', { action: 'apply_best_coupon' })
      eventBus.emit('apps:takeout:apply_coupon_within_budget', { action: 'apply_coupon_within_budget' })
      syncMockSession(this)
      return true
    },
    setDeliveryMode (mode = 'now') {
      this.deliveryMode = mode === 'reserve' ? 'reserve' : 'now'
      if (this.deliveryMode === 'reserve' && !this.reserveSlot) {
        this.reserveSlot = nextReserveSlot(addressFor(this, this.selectedAddressId))
      }
      if (this.deliveryMode === 'now') {
        this.reserveSlot = ''
      }
      eventBus.emit('apps:takeout:set_delivery_mode', {
        mode: this.deliveryMode,
        reserveSlot: this.reserveSlot,
      })
      if (this.deliveryMode === 'reserve') {
        eventBus.emit('apps:takeout:select_delivery_time', { action: 'select_delivery_time' })
        eventBus.emit('apps:takeout:select_earliest_delivery', { event: 'select_earliest_delivery' })
        eventBus.emit('apps:takeout:schedule_dinner_delivery', { event: 'schedule_dinner_delivery' })
      }
    },
    setRemark (value = '') {
      this.remark = String(value || '')
    },
    async submitOrder () {
      if (!this.cartReady) {
        return ''
      }
      recordHistory(this, {
        reason: 'submit-order',
        title: 'Before placing order',
        detail: 'Preparing to enter fulfillment state from cart. Order, notification, and detail pages should sync.',
        pane: 'checkout',
        route: '/apps/takeout/checkout',
      })
      const merchant = merchantFor(this, this.cartMerchantId)
      const totals = calculateTotals(this)
      const order = await submitTakeoutOrder({
        merchantId: this.cartMerchantId,
        addressId: this.selectedAddressId,
        couponTitle: this.availableCoupons.find(item => item.id === this.selectedCouponId)?.title || '',
        items: this.cartItems,
      })
      const nextOrder = applyOrderDerived({
        ...order,
        merchantName: merchant?.name || order.merchantName,
        statusIndex: 1,
        addressId: this.selectedAddressId,
        addressLabel: `${addressFor(this, this.selectedAddressId)?.label || 'Address'} · ${addressFor(this, this.selectedAddressId)?.detail || ''}`,
        selectedCouponId: this.selectedCouponId,
        couponTitle: this.availableCoupons.find(item => item.id === this.selectedCouponId)?.title || '',
        deliveryMode: this.deliveryMode,
        reserveSlot: this.reserveSlot,
        totals: {
          subtotal: totals.subtotal,
          packageFee: totals.packageFee,
          deliveryFee: totals.deliveryFee,
          discount: totals.promotionDiscount + totals.couponDiscount,
          total: totals.total,
        },
        etaText: totals.etaText,
        items: this.cartItems.map(item => clone(item)),
        note: this.remark || order.note,
      })
      this.orders = [nextOrder, ...this.orders]
      this.selectedOrderId = nextOrder.orderId
      this.notifications = [
        {
          id: makeId('takeout-notice'),
          tone: 'success',
          title: `${nextOrder.merchantName} has accepted order`,
          detail: `Order ${nextOrder.orderId.slice(-6)} is in fulfillment. Current status: ${nextOrder.statusLabel}.`,
          createdAt: nowText(),
          orderId: nextOrder.orderId,
        },
        ...this.notifications,
      ].slice(0, 10)
      this.cartItems = []
      this.selectedCouponId = ''
      this.deliveryMode = 'now'
      this.reserveSlot = ''
      this.remark = ''
      this.lastActionText = `Submitted order ${nextOrder.orderId.slice(-6)}. Homepage order and notification panels synced.`
      pushActivity(this, this.lastActionText, 'success')
      this.setCurrentPane('order')
      eventBus.emit('apps:takeout:submit_order', {
        orderId: nextOrder.orderId,
        total: nextOrder.totals.total,
        merchantId: nextOrder.merchantId,
        couponId: nextOrder.selectedCouponId,
        deliveryMode: nextOrder.deliveryMode,
        reserveSlot: nextOrder.reserveSlot,
      })
      eventBus.emit('apps:takeout:place_order', { action: 'place_order' })
      eventBus.emit('apps:takeout:place_optimized_order', { action: 'place_optimized_order' })
      eventBus.emit('apps:takeout:place_initial_order', { action: 'place_initial_order' })
      eventBus.emit('apps:takeout:place_and_verify_order', { action: 'place_and_verify_order' })
      syncMockSession(this)
      return nextOrder.orderId
    },
    advanceOrder (orderId = '') {
      const target = orderFor(this, orderId || this.selectedOrderId)
      if (!target || !target.canAdvance) {
        return false
      }
      recordHistory(this, {
        reason: 'advance-order',
        title: `Before advancing fulfillment: ${target.statusLabel}`,
        detail: 'Advancing fulfillment should sync order details, homepage active orders, and notification list.',
        pane: 'order',
        route: `/apps/takeout/order/${target.orderId}`,
      })
      target.statusIndex += 1
      const updated = applyOrderDerived(target)
      this.orders = this.orders.map(item => (item.orderId === updated.orderId ? updated : item))
      this.orderAdvanceCount += 1
      this.selectedOrderId = updated.orderId
      this.notifications = [
        {
          id: makeId('takeout-notice'),
          tone: updated.canAdvance ? 'info' : 'success',
          title: `${updated.merchantName}：${updated.statusLabel}`,
          detail: updated.canAdvance ? `Order continues. Current ETA ${updated.etaText}.` : 'Order completed and signed. You can order again directly.',
          createdAt: nowText(),
          orderId: updated.orderId,
        },
        ...this.notifications,
      ].slice(0, 10)
      this.lastActionText = `Advanced order to "${updated.statusLabel}". Order details and homepage fulfillment progress synced.`
      pushActivity(this, this.lastActionText, updated.canAdvance ? 'info' : 'success')
      eventBus.emit('apps:takeout:advance_order', {
        orderId: updated.orderId,
        statusIndex: updated.statusIndex,
        statusLabel: updated.statusLabel,
      })
      if (!updated.canAdvance) {
        eventBus.emit('apps:takeout:confirm_receipt', {
          orderId: updated.orderId,
          statusIndex: updated.statusIndex,
          statusLabel: updated.statusLabel,
        })
      }
      syncMockSession(this)
      return true
    },
    repeatOrder (orderId = '') {
      const target = orderFor(this, orderId || this.selectedOrderId)
      if (!target) {
        return ''
      }
      recordHistory(this, {
        reason: 'repeat-order',
        title: `Before reorder: ${target.merchantName}`,
        detail: 'Copy historical product structure to current cart, but do not keep historical discounts.',
        pane: 'order',
        route: `/apps/takeout/order/${target.orderId}`,
      })
      this.cartMerchantId = target.merchantId
      this.selectedMerchantId = target.merchantId
      this.selectedCategoryId = merchantMenuFor(this, target.merchantId)?.categories?.[0]?.id || ''
      this.cartItems = (target.items || []).map(item => ({
        key: cartItemKey(item.productId, item.skuId, item.options || []),
        productId: item.productId,
        skuId: item.skuId,
        name: item.name,
        spec: item.spec,
        qty: item.qty,
        price: item.price,
        options: clone(item.options || []),
      }))
      this.selectedAddressId = target.addressId || this.addresses[0]?.id || ''
      this.selectedCouponId = ''
      this.deliveryMode = 'now'
      this.reserveSlot = ''
      this.reorderCount += 1
      this.lastActionText = `Copied historical order back to cart. You can checkout again directly.`
      pushActivity(this, this.lastActionText, 'success')
      eventBus.emit('apps:takeout:repeat_order', {
        orderId: target.orderId,
        merchantId: target.merchantId,
        itemCount: this.cartItemCount,
      })
      syncMockSession(this)
      return `/apps/takeout/merchant/${target.merchantId}`
    },
    openOrder (orderId = '') {
      if (!orderFor(this, orderId)) {
        return false
      }
      this.selectedOrderId = orderId
      this.markOrderViewed(orderId)
      eventBus.emit('apps:takeout:open_order', {
        orderId,
      })
      return true
    },
    restoreFromSessionSnapshot (snapshot = null) {
      if (snapshot) {
        restoreTakeoutMockSession(snapshot)
      }
      const payload = fetchTakeoutSessionSnapshot()
      hydrateFromSession(this, payload)
      this.sessionActive = true
      syncMockSession(this)
    },
  },
})

eventBus.on('controller:collect', ({ app }) => {
  if (app !== 'takeout') {
    return
  }
  const store = useTakeoutStore()
  eventBus.emit('task:collected', {
    app: 'takeout',
    state: collectTakeoutState(store),
  })
})
