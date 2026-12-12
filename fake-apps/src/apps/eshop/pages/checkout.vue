<template>
  <div class="checkout-page">
    <div v-if="store.toastText" class="toast"><span>{{ store.toastText }}</span></div>

    <header class="checkout-header">
      <button class="back-btn" @click="router.back()">‹</button>
      <h2>Confirm Order</h2>
    </header>

    <!-- Address -->
    <div class="section address-section">
      <div v-if="address" class="address-card">
        <strong>{{ address.name }} {{ address.phone }}</strong>
        <p>{{ address.province }} {{ address.city }} {{ address.district }} {{ address.detail }}</p>
      </div>
      <div v-else class="address-empty">
        <span>📍</span>
        <p>Please select a delivery address</p>
        <button @click="router.push('/apps/eshop/addresses')">Add Address</button>
      </div>
    </div>

    <!-- Items -->
    <div class="section items-section">
      <h3>Product List</h3>
      <div v-for="item in items" :key="item.id" class="checkout-item">
        <div class="item-img" :style="{ background: item.product?.photoTone || '#eee' }">
          <span>{{ item.product?.categoryEmoji || '📦' }}</span>
        </div>
        <div class="item-detail">
          <h4>{{ item.product?.name || 'Product' }}</h4>
          <p class="item-specs">{{ formatSpecs(item.specs) }}</p>
          <div class="item-row">
            <span class="item-price">¥{{ item.product?.price || 0 }}</span>
            <span class="item-qty">×{{ item.qty }}</span>
          </div>
        </div>
      </div>
    </div>

    <!-- Coupon -->
    <div class="section coupon-section">
      <div class="section-row">
        <span>Coupon</span>
        <select v-model="selectedCoupon" class="coupon-select" @change="onCouponChange">
          <option value="">Do not use</option>
          <option v-for="c in usableCoupons" :key="c.id" :value="c.id">{{ c.label }}</option>
        </select>
      </div>
    </div>

    <!-- Note -->
    <div class="section note-section">
      <input v-model="note" maxlength="100" placeholder="Order notes (optional)">
    </div>

    <!-- Summary -->
    <div class="section summary-section">
      <div class="summary-row"><span>Subtotal</span><span>¥{{ subtotal }}</span></div>
      <div class="summary-row"><span>Shipping</span><span>{{ shipping === 0 ? 'Free shipping' : `¥${shipping}` }}</span></div>
      <div class="summary-row discount"><span>Discount</span><span>-¥{{ discount }}</span></div>
      <div class="summary-row total"><span>Total Amount</span><span class="total-price">¥{{ total }}</span></div>
    </div>

    <!-- Submit -->
    <div class="submit-bar">
      <span>Total: <strong>¥{{ total }}</strong></span>
      <button class="submit-btn" :disabled="!canSubmit || submitting" @click="handleSubmit">
        {{ submitting ? 'Submitting…' : 'Submit Order' }}
      </button>
    </div>
  </div>
</template>

<script setup>
  import { computed, onMounted, ref } from 'vue'
  import { useRoute, useRouter } from 'vue-router'
  import { useEshopStore } from '@/apps/eshop/stores/eshop'
  import { eventBus } from '@/shared/controller'

  const router = useRouter()
  const route = useRoute()
  const store = useEshopStore()
  const note = ref('')
  const selectedCoupon = ref('')
  const submitting = ref(false)
  const orderIds = ref([])

  const items = computed(() => {
    const productMap = new Map(store.products.map(p => [p.id, p]))
    return store.cart.filter(c => orderIds.value.includes(c.id)).map(c => ({ ...c, product: productMap.get(c.productId) }))
  })

  const address = computed(() => store.addresses.find(a => a.isDefault) || store.addresses[0] || null)

  const subtotal = computed(() => items.value.reduce((a, i) => a + (i.product?.price || 0) * i.qty, 0))
  const shipping = computed(() => subtotal.value >= 99 ? 0 : 6)

  const usableCoupons = computed(() => {
    const now = Date.now()
    return store.coupons.filter(c => !c.used && new Date(c.expireAt).getTime() > now && subtotal.value >= (c.threshold || 0))
  })

  const discount = computed(() => {
    if (!selectedCoupon.value) return 0
    return store.getCouponDiscount(selectedCoupon.value, subtotal.value)
  })

  const total = computed(() => Math.max(0, subtotal.value + shipping.value - discount.value))

  const canSubmit = computed(() => items.value.length > 0 && address.value && !submitting.value)

  function formatSpecs (specs) {
    if (!specs) return ''
    return Object.entries(specs).map(([k, v]) => `${k}: ${v}`).join(', ')
  }

  function onCouponChange () {
    if (!selectedCoupon.value) return
    eventBus.emit('apps:eshop:apply_coupon', { couponId: selectedCoupon.value })
    let bestCoupon = null
    let bestDiscount = 0
    for (const c of usableCoupons.value) {
      const d = store.getCouponDiscount(c.id, subtotal.value)
      if (d > bestDiscount) {
        bestDiscount = d
        bestCoupon = c
      }
    }
    if (bestCoupon && bestCoupon.id === selectedCoupon.value) {
      eventBus.emit('apps:eshop:apply_best_coupon', { couponId: bestCoupon.id, discount: bestDiscount })
      eventBus.emit('apps:eshop:apply_best_coupon_on_reorder', { couponId: bestCoupon.id, discount: bestDiscount })
    }
  }

  async function handleSubmit () {
    if (!canSubmit.value) return
    if (!address.value) {
      store.showToast('Please select a delivery address', 'error'); return
    }
    submitting.value = true
    const order = store.createOrder({
      selectedCartIds: orderIds.value,
      addressId: address.value.id,
      couponId: selectedCoupon.value || undefined,
      note: note.value,
    })
    submitting.value = false
    if (order) router.push(`/apps/eshop/pay/${order.id}`)
  }

  onMounted(() => {
    store.initApp()
    const ids = route.query.ids ? String(route.query.ids).split(',') : []
    orderIds.value = ids.filter(Boolean)
    if (orderIds.value.length === 0) router.back()
  })
</script>

<style scoped>
.checkout-page { min-height: 100vh; background: #f5f5f5; padding-bottom: 100px; }
.toast { position: fixed; top: 20px; left: 50%; transform: translateX(-50%); z-index: 9999; padding: 10px 24px; border-radius: 999px; font-size: 14px; font-weight: 600; background: rgba(0,0,0,0.75); color: #fff; }

.checkout-header { display: flex; align-items: center; gap: 10px; padding: 12px 14px; background: #fff; }
.back-btn { width: 32px; height: 32px; border-radius: 999px; background: #f0f0f0; border: none; font-size: 20px; cursor: pointer; }
.checkout-header h2 { margin: 0; font-size: 1.1rem; }

.section { background: #fff; margin-top: 8px; padding: 14px; }
.section h3 { margin: 0 0 12px; font-size: 0.95rem; }

.address-card { display: grid; gap: 6px; }
.address-card strong { font-size: 0.95rem; }
.address-card p { margin: 0; font-size: 0.85rem; color: #666; }
.address-empty { text-align: center; padding: 20px 0; }
.address-empty span { font-size: 32px; }
.address-empty p { color: #999; margin: 8px 0; }
.address-empty button { padding: 8px 20px; border: 1px solid #ee5a24; background: none; color: #ee5a24; border-radius: 999px; cursor: pointer; }

.checkout-item { display: flex; gap: 10px; padding: 8px 0; }
.item-img { width: 60px; height: 60px; border-radius: 8px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
.item-img span { font-size: 28px; }
.item-detail { flex: 1; }
.item-detail h4 { font-size: 0.85rem; margin: 0 0 4px; }
.item-specs { font-size: 0.75rem; color: #999; margin: 0 0 6px; }
.item-row { display: flex; justify-content: space-between; }
.item-price { color: #ee5a24; font-weight: 600; }
.item-qty { color: #999; font-size: 0.85rem; }

.section-row { display: flex; justify-content: space-between; align-items: center; font-size: 0.9rem; }
.coupon-select { padding: 6px 10px; border: 1px solid #e0e0e0; border-radius: 8px; font-size: 0.85rem; }

.note-section input { width: 100%; padding: 10px; border: 1px solid #e0e0e0; border-radius: 8px; font-size: 0.85rem; box-sizing: border-box; }

.summary-row { display: flex; justify-content: space-between; padding: 6px 0; font-size: 0.9rem; }
.summary-row.discount span:last-child { color: #ee5a24; }
.summary-row.total { font-weight: 700; border-top: 1px solid #f0f0f0; padding-top: 10px; margin-top: 6px; }
.total-price { color: #ee5a24; font-size: 1.2rem; }

.submit-bar { position: fixed; bottom: 0; left: 0; right: 0; display: flex; align-items: center; padding: 12px 14px; background: #fff; box-shadow: 0 -2px 10px rgba(0,0,0,0.06); gap: 14px; }
.submit-bar strong { color: #ee5a24; font-size: 1.2rem; }
.submit-btn { padding: 12px 28px; background: linear-gradient(135deg, #ff6b6b, #ee5a24); color: #fff; border: none; border-radius: 999px; font-size: 0.95rem; font-weight: 600; cursor: pointer; margin-left: auto; }
.submit-btn:disabled { opacity: 0.5; cursor: not-allowed; }
</style>
