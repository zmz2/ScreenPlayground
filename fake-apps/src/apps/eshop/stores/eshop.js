import { defineStore } from 'pinia'
import { categoryList, genBanners, genCoupons, genFlashSale, genProducts, genReviews, uid } from '@/apps/eshop/services/dataGenerator'
import { eventBus } from '@/shared/controller'
import { createSessionRng, pickByRng, randomInt, shuffleByRng } from '@/shared/utils/sessionRandom'

const sessionRng = createSessionRng()
function lsGet (key, fallback) {
  try {
    const v = localStorage.getItem(`eshop_${key}`); return v ? JSON.parse(v) : fallback
  } catch {
    return fallback
  }
}
function lsSet (key, val) {
  try {
    localStorage.setItem(`eshop_${key}`, JSON.stringify(val))
  } catch {}
}

export const useEshopStore = defineStore('eshop', {
  state: () => ({
    products: [],
    flashSale: [],
    banners: [],
    categories: categoryList,
    searchQuery: '',
    filterCategory: 'all',
    filterPriceMin: '',
    filterPriceMax: '',
    sortBy: 'comprehensive',
    toastText: '',
    toastType: 'success',
    toastTimer: null,
    user: lsGet('user', null),
    addresses: lsGet('addresses', []),
    cart: lsGet('cart', []),
    orders: lsGet('orders', []),
    favorites: lsGet('favorites', []),
    coupons: lsGet('coupons', []),
    orderAutoCancelTimers: {},
    currentPage: 'home',
  }),
  getters: {
    isLoggedIn: s => !!s.user,
    memberLevel (s) {
      const totalSpent = s.orders.filter(o => o.status === 'completed').reduce((a, o) => a + (o.total || 0), 0)
      if (totalSpent > 5000) {
        return { name: 'Diamond Member', color: '#e67e22' }
      }
      if (totalSpent > 2000) {
        return { name: 'Gold Member', color: '#f39c12' }
      }
      if (totalSpent > 500) {
        return { name: 'Silver Member', color: '#95a5a6' }
      }
      return { name: 'Regular Member', color: '#bdc3c7' }
    },
    filteredProducts (s) {
      let list = [...s.products]
      if (s.searchQuery) {
        const q = s.searchQuery.toLowerCase()
        list = list.filter(p => p.name.toLowerCase().includes(q) || (p.brand && p.brand.toLowerCase().includes(q)))
      }
      if (s.filterCategory !== 'all') {
        list = list.filter(p => p.categoryId === s.filterCategory)
      }
      if (s.filterPriceMin) {
        list = list.filter(p => p.price >= Number(s.filterPriceMin))
      }
      if (s.filterPriceMax) {
        list = list.filter(p => p.price <= Number(s.filterPriceMax))
      }
      switch (s.sortBy) {
        case 'sales': { list.sort((a, b) => b.sales - a.sales); break }
        case 'price_asc': { list.sort((a, b) => a.price - b.price); break }
        case 'price_desc': { list.sort((a, b) => b.price - a.price); break }
        default: { break }
      }
      return list
    },
    cartValidItems (s) {
      const productMap = new Map(s.products.map(p => [p.id, p]))
      return s.cart.map(c => ({ ...c, product: productMap.get(c.productId), isValid: !!productMap.get(c.productId) })).filter(c => c.isValid)
    },
    cartInvalidItems (s) {
      const productMap = new Map(s.products.map(p => [p.id, p]))
      return s.cart.map(c => ({ ...c, product: productMap.get(c.productId), isValid: !!productMap.get(c.productId) })).filter(c => !c.isValid)
    },
    favoritesValid (s) {
      const productMap = new Map(s.products.map(p => [p.id, p]))
      return s.favorites.map(f => ({ ...f, product: productMap.get(f.productId), isValid: !!productMap.get(f.productId) }))
    },
    availableCoupons (s) {
      const now = Date.now()
      return s.coupons.filter(c => !c.used && new Date(c.expireAt).getTime() > now)
    },
    orderStats (s) {
      const stats = { all: s.orders.length, pending: 0, shipping: 0, completed: 0, cancelled: 0 }
      for (const o of s.orders) {
        switch (o.status) {
          case 'pending': { stats.pending++; break
          }
          case 'shipping': { stats.shipping++; break
          }
          case 'completed': { stats.completed++; break
          }
          case 'cancelled': { stats.cancelled++; break
          }
        }
      }
      return stats
    },
  },
  actions: {
    showToast (text, type = 'success', duration = 2000) {
      if (this.toastTimer) {
        clearTimeout(this.toastTimer)
      }
      this.toastText = text
      this.toastType = type
      this.toastTimer = setTimeout(() => {
        this.toastText = ''
      }, duration)
    },
    persist (key) {
      lsSet(key, this[key])
    },
    initApp () {
      if (this.products.length === 0) {
        const count = randomInt(40, 60, sessionRng)
        this.products = genProducts(count)
        this.flashSale = genFlashSale(this.products, 4)
        this.banners = genBanners()
      }
      if (this.coupons.length === 0) {
        this.coupons = genCoupons(2)
      }
      this.checkOrderTimeouts()
    },
    login (phone, password) {
      this.user = { phone, password, nickname: phone.replace(/(\d{3})\d{4}(\d{4})/, '$1****$2'), avatar: '', gender: '', birthday: '', totalSpent: 0 }
      this.persist('user')
      this.showToast('Login successful')
    },
    register (phone, password) {
      this.user = { phone, password, nickname: `User${phone.slice(-4)}`, avatar: '', gender: '', birthday: '', totalSpent: 0 }
      this.persist('user')
      this.showToast('Registration successful')
    },
    logout () {
      this.user = null
      lsSet('user', null)
      this.showToast('Logged out')
    },
    updateProfile (data) {
      this.user = { ...this.user, ...data }
      this.persist('user')
      this.showToast('Profile updated')
    },
    navigateTo (page) {
      this.currentPage = page
      const eventMap = {
        products: 'apps:eshop:navigate_to_products',
        orders: 'apps:eshop:navigate_to_orders',
        checkout: 'apps:eshop:navigate_to_checkout',
        addresses: 'apps:eshop:navigate_to_addresses',
        flash_sale: 'apps:eshop:navigate_to_flash_sale',
        cart: 'apps:eshop:navigate_to_cart',
        favorites: 'apps:eshop:navigate_to_favorites',
        home: 'apps:eshop:navigate_to_home',
      }
      const eventName = eventMap[page]
      if (eventName) {
        eventBus.emit(eventName, { target: page })
      }
    },
    addAddress (addr) {
      if (this.addresses.length >= 10) {
        this.showToast('Maximum 10 addresses can be added', 'error'); return
      }
      addr.id = uid()
      if (addr.isDefault) {
        for (const a of this.addresses) {
          a.isDefault = false
        }
      }
      this.addresses.push(addr)
      this.persist('addresses')
      this.showToast('Address added')
      eventBus.emit('apps:eshop:add_address', { action: 'add_address' })
    },
    setDefaultAddress (id) {
      for (const a of this.addresses) {
        a.isDefault = (a.id === id)
      }
      this.persist('addresses')
      this.showToast('Default address updated')
      eventBus.emit('apps:eshop:set_default_address', { action: 'set_default_address' })
    },
    updateAddress (id, data) {
      const idx = this.addresses.findIndex(a => a.id === id)
      if (idx !== -1) {
        if (data.isDefault) {
          for (const a of this.addresses) {
            a.isDefault = false
          }
        }
        this.addresses[idx] = { ...this.addresses[idx], ...data }
        this.persist('addresses')
        this.showToast('Address updated')
      }
    },
    deleteAddress (id) {
      this.addresses = this.addresses.filter(a => a.id !== id)
      this.persist('addresses')
      this.showToast('Address deleted')
    },
    performSearch (query) {
      this.searchQuery = query
      eventBus.emit('apps:eshop:search_performed', { query })
      eventBus.emit('apps:eshop:perform_search', { query })
    },
    applyCategoryFilter (categoryId) {
      this.filterCategory = categoryId
      eventBus.emit('apps:eshop:apply_category_filter', { categoryId })
    },
    applyPriceFilter (min, max) {
      this.filterPriceMin = min
      this.filterPriceMax = max
      eventBus.emit('apps:eshop:apply_category_and_price_filters', { min, max })
    },
    applySort (sortBy) {
      this.sortBy = sortBy
      eventBus.emit('apps:eshop:apply_sort', { sortBy })
      if (sortBy === 'sales') {
        eventBus.emit('apps:eshop:sort_by_sales', { sortBy })
      }
    },
    addToCart (productId, specs, qty = 1) {
      if (!this.isLoggedIn) {
        this.showToast('Please log in first', 'error'); return false
      }
      const existing = this.cart.find(c => c.productId === productId && JSON.stringify(c.specs) === JSON.stringify(specs))
      if (existing) {
        existing.qty += qty
      } else {
        const product = this.products.find(p => p.id === productId)
        if (!product) {
          this.showToast('Product does not exist', 'error'); return false
        }
        if (product.stock < qty) {
          this.showToast('Insufficient stock', 'error'); return false
        }
        this.cart.push({ id: uid(), productId, specs, qty, addedAt: Date.now() })
      }
      this.persist('cart')
      this.showToast('Added to cart')
      eventBus.emit('apps:eshop:add_to_cart', { productId, qty })
      return true
    },
    addCheapestToCart () {
      if (this.products.length === 0) {
        return false
      }
      const cheapest = [...this.products].sort((a, b) => a.price - b.price)[0]
      const ok = this.addToCart(cheapest.id, {}, 1)
      if (ok) {
        eventBus.emit('apps:eshop:add_cheapest_to_cart', { productId: cheapest.id, price: cheapest.price })
      }
      return ok
    },
    addCheapestRegularProduct () {
      if (this.products.length === 0) {
        return false
      }
      const flashIds = new Set(this.flashSale.map(f => f.productId))
      const regular = [...this.products].filter(p => !flashIds.has(p.id)).sort((a, b) => a.price - b.price)[0]
      if (!regular) {
        return false
      }
      const ok = this.addToCart(regular.id, {}, 1)
      if (ok) {
        eventBus.emit('apps:eshop:add_cheapest_regular_product', { productId: regular.id, price: regular.price })
      }
      return ok
    },
    addMultipleToCart (productIds) {
      let added = 0
      for (const pid of productIds) {
        if (this.addToCart(pid, {}, 1)) {
          added++
        }
      }
      if (added > 0) {
        eventBus.emit('apps:eshop:add_multiple_to_cart', { count: added })
      }
      return added > 0
    },
    addFlashSaleToCart (flashSaleIndex) {
      const item = this.flashSale[flashSaleIndex]
      if (!item) {
        return false
      }
      const productId = item.productId || item.id
      const ok = this.addToCart(productId, {}, 1)
      if (ok) {
        eventBus.emit('apps:eshop:add_flash_sale_to_cart', { productId, flashSaleIndex, flashPrice: item.flashPrice })
      }
      return ok
    },
    identifyBestFlashSaleDeal () {
      if (this.flashSale.length === 0) {
        return null
      }
      let bestIdx = 0
      let bestDiscount = 0
      for (let i = 0; i < this.flashSale.length; i++) {
        const fs = this.flashSale[i]
        const product = this.products.find(p => p.id === (fs.productId || fs.id))
        if (product && product.price && fs.flashPrice) {
          const discount = (product.price - fs.flashPrice) / product.price
          if (discount > bestDiscount) {
            bestDiscount = discount
            bestIdx = i
          }
        }
      }
      eventBus.emit('apps:eshop:identify_best_flash_sale_deal', { index: bestIdx, discount: bestDiscount })
      return bestIdx
    },
    updateCartQty (cartId, qty) {
      const item = this.cart.find(c => c.id === cartId)
      if (item) {
        item.qty = Math.max(1, qty); this.persist('cart')
        eventBus.emit('apps:eshop:update_cart', { cartId, qty })
      }
    },
    removeFromCart (cartId) {
      this.cart = this.cart.filter(c => c.id !== cartId)
      this.persist('cart')
      this.showToast('Removed')
      eventBus.emit('apps:eshop:remove_from_cart', { cartId })
    },
    clearInvalidCart () {
      const productMap = new Map(this.products.map(p => [p.id, p]))
      this.cart = this.cart.filter(c => productMap.has(c.productId))
      this.persist('cart')
      this.showToast('Invalid items cleared')
    },
    getCartSelectedTotal (selectedIds) {
      const productMap = new Map(this.products.map(p => [p.id, p]))
      let total = 0
      for (const c of this.cart.filter(c => selectedIds.includes(c.id))) {
        const p = productMap.get(c.productId)
        if (p) {
          total += p.price * c.qty
        }
      }
      return Math.round(total * 100) / 100
    },
    createOrder ({ selectedCartIds, addressId, couponId, note }) {
      if (!this.isLoggedIn) {
        this.showToast('Please log in first', 'error'); return null
      }
      const productMap = new Map(this.products.map(p => [p.id, p]))
      const items = this.cart.filter(c => selectedCartIds.includes(c.id)).map(c => {
        const p = productMap.get(c.productId)
        return { productId: c.productId, name: p?.name || c.name || 'Product', price: p?.price || 0, qty: c.qty, specs: c.specs, photoTone: p?.photoTone || '', categoryEmoji: p?.categoryEmoji || '📦' }
      })
      if (items.length === 0) {
        this.showToast('Please select products', 'error'); return null
      }
      const subtotal = items.reduce((a, i) => a + i.price * i.qty, 0)
      const shipping = subtotal >= 99 ? 0 : 6
      let discount = 0
      if (couponId) {
        const coupon = this.coupons.find(c => c.id === couponId)
        if (coupon && !coupon.used) {
          if (coupon.type === 'fixed' && subtotal >= coupon.threshold) {
            discount = coupon.value
          } else if (coupon.type === 'percent' && subtotal >= coupon.threshold) {
            discount = Math.round(subtotal * (1 - coupon.value) * 100) / 100
          }
        }
      }
      const total = subtotal + shipping - discount
      const address = this.addresses.find(a => a.id === addressId)
      const order = {
        id: `ORD${Date.now()}`,
        items,
        address: address ? { ...address } : null,
        subtotal,
        shipping,
        discount,
        couponId,
        total,
        note: note || '',
        status: 'pending',
        createdAt: new Date().toISOString(),
        paidAt: null,
        autoCancelAt: Date.now() + 15 * 60 * 1000,
      }
      this.orders.unshift(order)
      this.persist('orders')
      this.cart = this.cart.filter(c => !selectedCartIds.includes(c.id))
      this.persist('cart')
      this.startAutoCancelTimer(order.id)
      eventBus.emit('apps:eshop:order_created', { orderId: order.id })
      eventBus.emit('apps:eshop:create_first_order', { orderId: order.id })
      return order
    },
    payOrder (orderId) {
      const order = this.orders.find(o => o.id === orderId)
      if (!order) {
        return false
      }
      order.status = 'shipping'
      order.paidAt = new Date().toISOString()
      for (const i of order.items) {
        const p = this.products.find(pr => pr.id === i.productId)
        if (p) {
          p.stock = Math.max(0, p.stock - i.qty)
        }
      }
      if (order.couponId) {
        const coupon = this.coupons.find(c => c.id === order.couponId)
        if (coupon) {
          coupon.used = true
        }
        this.persist('coupons')
      }
      this.persist('orders')
      this.clearAutoCancelTimer(orderId)
      this.showToast('Payment successful')
      eventBus.emit('apps:eshop:order_paid', { orderId })
      eventBus.emit('apps:eshop:pay_first_order', { orderId })
      return true
    },
    createAndPayOrder ({ selectedCartIds, addressId, couponId, note }) {
      const order = this.createOrder({ selectedCartIds, addressId, couponId, note })
      if (!order) {
        return false
      }
      const paid = this.payOrder(order.id)
      if (paid) {
        eventBus.emit('apps:eshop:create_and_pay_order', { orderId: order.id })
      }
      return paid
    },
    cancelOrder (orderId, silent = false) {
      const order = this.orders.find(o => o.id === orderId)
      if (order) {
        order.status = 'cancelled'; this.persist('orders'); if (!silent) {
          this.showToast('Order cancelled')
        } this.clearAutoCancelTimer(orderId)
        eventBus.emit('apps:eshop:order_cancelled', { orderId })
        eventBus.emit('apps:eshop:find_and_cancel_order', { orderId })
      }
    },
    confirmReceive (orderId) {
      const order = this.orders.find(o => o.id === orderId)
      if (order) {
        order.status = 'completed'; this.persist('orders'); this.showToast('Receipt confirmed')
        eventBus.emit('apps:eshop:order_confirmed', { orderId })
        eventBus.emit('apps:eshop:confirm_receipt', { orderId })
      }
    },
    deleteOrder (orderId) {
      this.orders = this.orders.filter(o => o.id !== orderId)
      this.persist('orders')
      this.showToast('Order deleted')
    },
    buyAgain (orderId) {
      const order = this.orders.find(o => o.id === orderId)
      if (!order) {
        return
      }
      for (const i of order.items) {
        const existing = this.cart.find(c => c.productId === i.productId && JSON.stringify(c.specs) === JSON.stringify(i.specs))
        if (existing) {
          existing.qty += i.qty
        } else {
          this.cart.push({ id: uid(), productId: i.productId, specs: i.specs, qty: i.qty, addedAt: Date.now() })
        }
      }
      this.persist('cart')
      this.showToast('Added to cart')
      eventBus.emit('apps:eshop:buy_again_executed', { orderId })
      eventBus.emit('apps:eshop:buy_again_after_cancel', { orderId })
    },
    findLatestCompletedOrder () {
      const completed = this.orders.filter(o => o.status === 'completed')
      if (completed.length === 0) {
        return null
      }
      completed.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      eventBus.emit('apps:eshop:find_latest_completed_order', { orderId: completed[0].id })
      return completed[0]
    },
    createAndPaySecondOrder ({ selectedCartIds, addressId, couponId, note }) {
      const order = this.createOrder({ selectedCartIds, addressId, couponId, note })
      if (!order) {
        return false
      }
      const paid = this.payOrder(order.id)
      if (paid) {
        eventBus.emit('apps:eshop:create_and_pay_second_order', { orderId: order.id })
      }
      return paid
    },
    toggleFavorite (productId) {
      if (!this.isLoggedIn) {
        this.showToast('Please log in first', 'error'); return
      }
      const idx = this.favorites.findIndex(f => f.productId === productId)
      if (idx === -1) {
        const p = this.products.find(pr => pr.id === productId)
        if (p) {
          this.favorites.push({ productId, name: p.name, price: p.price, photoTone: p.photoTone, categoryEmoji: p.categoryEmoji, addedAt: Date.now() }); this.showToast('Added to favorites')
          eventBus.emit('apps:eshop:toggle_favorite', { productId, favorited: true })
        }
      } else {
        this.favorites.splice(idx, 1); this.showToast('Removed from favorites')
        eventBus.emit('apps:eshop:toggle_favorite', { productId, favorited: false })
      }
      this.persist('favorites')
    },
    addTop3ToFavorites (productIds) {
      for (const pid of productIds) {
        const idx = this.favorites.findIndex(f => f.productId === pid)
        if (idx === -1) {
          const p = this.products.find(pr => pr.id === pid)
          if (p) {
            this.favorites.push({ productId: pid, name: p.name, price: p.price, photoTone: p.photoTone, categoryEmoji: p.categoryEmoji, addedAt: Date.now() })
          }
        }
      }
      this.persist('favorites')
      eventBus.emit('apps:eshop:add_top3_to_favorites', { count: productIds.length })
    },
    removeCheapestFromFavorites () {
      if (this.favorites.length === 0) {
        return
      }
      const cheapest = [...this.favorites].sort((a, b) => a.price - b.price)[0]
      const idx = this.favorites.findIndex(f => f.productId === cheapest.productId)
      if (idx !== -1) {
        this.favorites.splice(idx, 1)
        this.persist('favorites')
        eventBus.emit('apps:eshop:remove_cheapest_from_favorites', { productId: cheapest.productId })
      }
    },
    isFavorite (productId) {
      return this.favorites.some(f => f.productId === productId)
    },
    getCouponDiscount (couponId, subtotal) {
      const coupon = this.coupons.find(c => c.id === couponId)
      if (!coupon || coupon.used) {
        return 0
      }
      if (coupon.type === 'fixed' && subtotal >= coupon.threshold) {
        return coupon.value
      }
      if (coupon.type === 'percent' && subtotal >= coupon.threshold) {
        return Math.round(subtotal * (1 - coupon.value) * 100) / 100
      }
      return 0
    },
    claimCoupon () {
      const newCoupons = genCoupons(1)
      this.coupons.push(newCoupons[0])
      this.persist('coupons')
      this.showToast('Coupon claimed')
      eventBus.emit('apps:eshop:claim_coupon', { action: 'claim_coupon' })
    },
    applyCoupon (couponId) {
      eventBus.emit('apps:eshop:apply_coupon', { couponId })
    },
    applyBestCoupon (subtotal) {
      let bestCoupon = null
      let bestDiscount = 0
      for (const coupon of this.availableCoupons) {
        const discount = this.getCouponDiscount(coupon.id, subtotal)
        if (discount > bestDiscount) {
          bestDiscount = discount
          bestCoupon = coupon
        }
      }
      if (bestCoupon) {
        eventBus.emit('apps:eshop:apply_best_coupon', { couponId: bestCoupon.id, discount: bestDiscount })
      }
      return bestCoupon
    },
    applyBestCouponOnReorder (subtotal) {
      let bestCoupon = null
      let bestDiscount = 0
      for (const coupon of this.availableCoupons) {
        const discount = this.getCouponDiscount(coupon.id, subtotal)
        if (discount > bestDiscount) {
          bestDiscount = discount
          bestCoupon = coupon
        }
      }
      if (bestCoupon) {
        eventBus.emit('apps:eshop:apply_best_coupon_on_reorder', { couponId: bestCoupon.id, discount: bestDiscount })
      }
      return bestCoupon
    },
    startAutoCancelTimer (orderId) {
      const order = this.orders.find(o => o.id === orderId)
      if (!order || order.status !== 'pending') {
        return
      }
      const remaining = (order.autoCancelAt || Date.now() + 15 * 60 * 1000) - Date.now()
      if (remaining <= 0) {
        this.cancelOrder(orderId, true); return
      }
      this.orderAutoCancelTimers[orderId] = setTimeout(() => this.cancelOrder(orderId, true), remaining)
    },
    clearAutoCancelTimer (orderId) {
      if (this.orderAutoCancelTimers[orderId]) {
        clearTimeout(this.orderAutoCancelTimers[orderId]); delete this.orderAutoCancelTimers[orderId]
      }
    },
    checkOrderTimeouts () {
      for (const o of this.orders) {
        if (o.status === 'pending' && Date.now() > (o.autoCancelAt || Infinity)) {
          this.cancelOrder(o.id, true)
        } else if (o.status === 'pending') {
          this.startAutoCancelTimer(o.id)
        }
      }
    },
    getProductReviews () {
      return genReviews(4)
    },
  },
})
