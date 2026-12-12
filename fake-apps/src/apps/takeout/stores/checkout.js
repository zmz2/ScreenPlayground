import { defineStore } from 'pinia'
import { createOrder, fetchAddresses, fetchCoupons } from '@/apps/takeout/services/mockApi'
import { useCartStore } from './cart'

export const useCheckoutStore = defineStore('checkout', {
  state: () => ({
    addresses: [],
    coupons: [],
    selectedAddressId: '',
    selectedCouponId: '',
    deliveryType: 'immediate',
    reserveSlot: null,
    payment: 'online',
    invoiceNeeded: false,
    remark: '',
    riderNote: '',
    loading: false,
    submitting: false,
    orderResult: null,
    error: '',
  }),
  getters: {
    selectedAddress (state) {
      return state.addresses.find(item => item.id === state.selectedAddressId) || null
    },
    selectedCoupon (state) {
      return state.coupons.find(item => item.id === state.selectedCouponId) || null
    },
    discountValue () {
      const cart = useCartStore()
      const promotionDiscount = cart.discount
      const coupon = this.selectedCoupon
      const couponDiscount = coupon && (!coupon.threshold || cart.subtotal >= coupon.threshold)
        ? coupon.discount
        : 0
      return promotionDiscount + couponDiscount
    },
    finalTotal () {
      const cart = useCartStore()
      return Math.max(cart.subtotal + cart.packageFee + cart.deliveryFee - this.discountValue, 0)
    },
    canSubmit () {
      const cart = useCartStore()
      return !!this.selectedAddress && cart.totalQuantity > 0
    },
  },
  actions: {
    async bootstrap (merchantId) {
      this.loading = true
      try {
        const [addresses, coupons] = await Promise.all([
          fetchAddresses(),
          fetchCoupons(merchantId),
        ])
        this.addresses = addresses
        this.selectedAddressId = addresses[0]?.id ?? ''
        this.coupons = coupons
      } catch (error) {
        this.error = error.message || 'Failed to load checkout info'
      } finally {
        this.loading = false
      }
    },
    selectCoupon (id) {
      this.selectedCouponId = id
    },
    selectAddress (id) {
      this.selectedAddressId = id
    },
    setDeliveryType (type) {
      this.deliveryType = type
    },
    setReserveSlot (slot) {
      this.reserveSlot = slot
    },
    setPayment (payment) {
      this.payment = payment
    },
    setInvoiceNeeded (value) {
      this.invoiceNeeded = value
    },
    setRemark (value) {
      this.remark = value
    },
    setRiderNote (value) {
      this.riderNote = value
    },
    async submitOrder () {
      if (this.submitting) {
        return
      }
      const cart = useCartStore()
      if (!this.canSubmit) {
        return
      }
      this.submitting = true
      this.error = ''
      try {
        const payload = {
          merchantId: cart.merchantId,
          items: cart.items.map(item => ({
            skuId: item.skuId,
            qty: item.qty,
            options: item.options.map(option => option.value),
          })),
          addressId: this.selectedAddressId,
          delivery: {
            type: this.deliveryType,
            reserveSlot: this.deliveryType === 'reserve' ? this.reserveSlot : null,
            riderNote: this.riderNote,
          },
          couponId: this.selectedCouponId || null,
          invoice: {
            need: this.invoiceNeeded,
          },
          remark: this.remark,
          priceSnapshot: {
            subtotal: cart.subtotal,
            packageFee: cart.packageFee,
            deliveryFee: cart.deliveryFee,
            discount: this.discountValue,
            total: this.finalTotal,
          },
        }
        const result = await createOrder(payload)
        this.orderResult = result
        cart.clear()
      } catch (error) {
        this.error = error.message || 'Failed to place order'
      } finally {
        this.submitting = false
      }
    },
    reset () {
      this.orderResult = null
      this.selectedCouponId = ''
      this.invoiceNeeded = false
      this.remark = ''
      this.riderNote = ''
    },
  },
})
