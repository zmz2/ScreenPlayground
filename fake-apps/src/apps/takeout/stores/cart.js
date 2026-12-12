import { defineStore } from 'pinia'
import { fetchCartSnapshot } from '@/apps/takeout/services/mockApi'

const optionPrice = option => (typeof option === 'object' ? option.price ?? 0 : 0)

export const useCartStore = defineStore('cart', {
  state: () => ({
    merchantId: null,
    items: [],
    packageFee: 0,
    deliveryFee: 0,
    promotions: [],
    loading: false,
  }),
  getters: {
    totalQuantity: state => state.items.reduce((acc, item) => acc + item.qty, 0),
    subtotal: state =>
      state.items.reduce((acc, item) => acc + item.price * item.qty, 0),
    discount (state) {
      const { promotions } = state
      const subtotal = this.subtotal
      const available = promotions
        .filter(item => subtotal >= item.threshold && item.discount)
        .sort((a, b) => b.discount - a.discount)
      return available[0]?.discount ?? 0
    },
    total (state) {
      return Math.max(
        this.subtotal + state.packageFee + state.deliveryFee - this.discount,
        0,
      )
    },
    reachThresholdHint (state) {
      if (!state.promotions?.length) {
        return ''
      }
      const subtotal = this.subtotal
      const next = [...state.promotions]
        .filter(item => item.threshold > subtotal)
        .sort((a, b) => a.threshold - b.threshold)[0]
      if (!next) {
        return ''
      }
      const diff = next.threshold - subtotal
      return `Add ${diff.toFixed(2)} more to get ${next.discount} off`
    },
  },
  actions: {
    async init () {
      this.loading = true
      try {
        const snapshot = await fetchCartSnapshot()
        this.items = snapshot.items
        this.merchantId = snapshot.merchantId
      } finally {
        this.loading = false
      }
    },
    bindMerchant (detail) {
      if (!detail) {
        return
      }
      this.merchantId = detail.id
      this.packageFee = detail.packageFee || 0
      this.deliveryFee = detail.delivery?.fee || 0
      this.promotions = detail.promotions || []
    },
    addItem ({
      product,
      sku,
      options = [],
      price,
    }) {
      if (!product || !sku) {
        return
      }
      if (this.merchantId && this.merchantId !== product.merchantId) {
        this.items = []
      }
      this.merchantId = product.merchantId
      const key = `${product.id}-${sku.id}-${options
        .map(o => (typeof o.value === 'object' ? o.value.name : o.value))
        .join('|')}`
      const existing = this.items.find(item => item.key === key)
      if (existing) {
        existing.qty += 1
      } else {
        this.items.push({
          key,
          productId: product.id,
          skuId: sku.id,
          name: product.name,
          spec: sku.spec,
          options,
          price,
          qty: 1,
        })
      }
      eventBus.emit('apps:takeout:add_menu_items_to_cart', { action: 'add_menu_items_to_cart' })
      eventBus.emit('apps:takeout:add_top3_items', { action: 'add_top3_items' })
      eventBus.emit('apps:takeout:modify_order_add_expensive_item', { action: 'modify_order_add_expensive_item' })
    },
    updateQuantity (key, qty) {
      const item = this.items.find(i => i.key === key)
      if (!item) {
        return
      }
      if (qty <= 0) {
        this.items = this.items.filter(i => i.key !== key)
        eventBus.emit('apps:takeout:select_optimal_restaurant', { event: 'select_optimal_restaurant' })
      } else {
        item.qty = qty
      }
    },
    clear () {
      this.items = []
    },
    buildLineItem (product, sku, selectedOptions) {
      const optionDetails = selectedOptions.map(option => {
        const price = optionPrice(option.value)
        return {
          label: option.option.name,
          value: typeof option.value === 'object' ? option.value.name : option.value,
          price,
        }
      })
      const optionPriceSum = optionDetails.reduce((acc, item) => acc + item.price, 0)
      const price = sku.price + optionPriceSum
      return {
        product,
        sku,
        options: optionDetails,
        price,
      }
    },
    navigateToRestaurants () {
      eventBus.emit('apps:takeout:navigate_to_restaurants', { target: 'restaurants' })
    },
    openNearestRestaurant () {
      eventBus.emit('apps:takeout:open_nearest_restaurant', { target: 'nearest_restaurant' })
    },
    performRestaurantSearch () {
      eventBus.emit('apps:takeout:perform_restaurant_search', { action: 'search' })
    },
    findHighestRatedRestaurant () {
      eventBus.emit('apps:takeout:find_highest_rated_restaurant', { action: 'find_highest_rated_restaurant' })
    },
    modifyCartQuantity () {
      eventBus.emit('apps:takeout:modify_cart_quantity', { action: 'modify_cart_quantity' })
    },
    placeOrder () {
      eventBus.emit('apps:takeout:place_order', { action: 'place_order' })
    },
    navigateToOrderHistory () {
      eventBus.emit('apps:takeout:navigate_to_order_history', { target: 'order_history' })
    },
    trackOrderStatus () {
      eventBus.emit('apps:takeout:track_order_status', { action: 'track_order_status' })
    },
    confirmReceipt () {
      eventBus.emit('apps:takeout:confirm_receipt', { action: 'confirm_receipt' })
    },
    findLatestCompletedOrder () {
      eventBus.emit('apps:takeout:find_latest_completed_order', { action: 'find_latest_completed_order' })
    },
    identifyRestaurant () {
      eventBus.emit('apps:takeout:identify_restaurant', { action: 'identify_restaurant' })
    },
    submitRating () {
      eventBus.emit('apps:takeout:submit_rating', { action: 'submit_rating' })
    },
    identifyCommonCuisine () {
      eventBus.emit('apps:takeout:identify_common_cuisine', { action: 'identify_common_cuisine' })
    },
    applyBestCoupon () {
      eventBus.emit('apps:takeout:apply_best_coupon', { action: 'apply_best_coupon' })
    },
    selectEarliestDelivery () {
      eventBus.emit('apps:takeout:select_earliest_delivery', { event: 'select_earliest_delivery' })
    },
    placeOptimizedOrder () {
      eventBus.emit('apps:takeout:place_optimized_order', { action: 'place_optimized_order' })
    },
    filterByDistanceAndRating () {
      eventBus.emit('apps:takeout:filter_by_distance_and_rating', { filter: 'filter_by_distance_and_rating' })
    },
    selectBestQualifyingRestaurant () {
      eventBus.emit('apps:takeout:select_best_qualifying_restaurant', { event: 'select_best_qualifying_restaurant' })
    },
    applyCouponWithinBudget () {
      eventBus.emit('apps:takeout:apply_coupon_within_budget', { action: 'apply_coupon_within_budget' })
    },
    scheduleDinnerDelivery () {
      eventBus.emit('apps:takeout:schedule_dinner_delivery', { event: 'schedule_dinner_delivery' })
    },
    placeAndVerifyOrder () {
      eventBus.emit('apps:takeout:place_and_verify_order', { action: 'place_and_verify_order' })
    },
    findLargestMenuRestaurant () {
      eventBus.emit('apps:takeout:find_largest_menu_restaurant', { action: 'find_largest_menu_restaurant' })
    },
    placeInitialOrder () {
      eventBus.emit('apps:takeout:place_initial_order', { action: 'place_initial_order' })
    },
    trackOrderProgress () {
      eventBus.emit('apps:takeout:track_order_progress', { action: 'track_order_progress' })
    },
    fileComplaint () {
      eventBus.emit('apps:takeout:file_complaint', { event: 'file_complaint' })
    },
    verifyComplaintStatus () {
      eventBus.emit('apps:takeout:verify_complaint_status', { action: 'verify_complaint_status' })
    },
  },
})
