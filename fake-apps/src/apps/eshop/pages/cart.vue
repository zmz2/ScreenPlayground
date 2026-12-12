<template>
  <div class="cart-page">
    <div v-if="store.toastText" class="toast"><span>{{ store.toastText }}</span></div>

    <header class="cart-header">
      <button class="back-btn" @click="router.back()">‹</button>
      <h2>Shopping Cart ({{ store.cartValidItems.length }})</h2>
    </header>

    <!-- Invalid items -->
    <div v-if="store.cartInvalidItems.length > 0" class="invalid-section">
      <div class="invalid-header">
        <span>Invalid Items ({{ store.cartInvalidItems.length }})</span>
        <button class="clear-btn" @click="store.clearInvalidCart">Clear Invalid</button>
      </div>
      <div v-for="item in store.cartInvalidItems" :key="item.id" class="cart-item invalid">
        <div class="item-img" :style="{ background: '#eee' }">
          <span>❌</span>
        </div>
        <div class="item-info">
          <h4>Product Unavailable</h4>
          <span class="invalid-tag">This product has been removed or updated</span>
        </div>
        <button class="delete-btn" @click="store.removeFromCart(item.id)">Delete</button>
      </div>
    </div>

    <!-- Valid items -->
    <div v-if="store.cartValidItems.length > 0" class="cart-list">
      <div v-for="item in store.cartValidItems" :key="item.id" class="cart-item">
        <input :checked="selected.includes(item.id)" type="checkbox" @change="toggleSelect(item.id)">
        <div class="item-img" :style="{ background: item.product.photoTone }" @click="goDetail(item.productId)">
          <span>{{ item.product.categoryEmoji }}</span>
        </div>
        <div class="item-info" @click="goDetail(item.productId)">
          <h4>{{ item.product.name }}</h4>
          <p class="item-specs">{{ formatSpecs(item.specs) }}</p>
          <div class="item-bottom">
            <span class="item-price">¥{{ item.product.price }}</span>
            <div class="qty-control">
              <button @click.stop="store.updateCartQty(item.id, item.qty - 1)">−</button>
              <span>{{ item.qty }}</span>
              <button @click.stop="store.updateCartQty(item.id, item.qty + 1)">+</button>
            </div>
          </div>
        </div>
        <button class="delete-btn" @click="store.removeFromCart(item.id)">Delete</button>
      </div>
    </div>

    <p v-if="store.cart.length === 0" class="empty-tip">Your cart is empty. Let's go shopping!</p>

    <!-- Bottom bar -->
    <div v-if="store.cartValidItems.length > 0" class="cart-footer">
      <label><input :checked="allSelected" type="checkbox" @change="toggleAll"> Select All</label>
      <div class="checkout-info">
        <span>Total: <strong>¥{{ selectedTotal }}</strong></span>
      </div>
      <button class="checkout-btn" :disabled="selected.length === 0" @click="goCheckout">Checkout({{ selected.length }})</button>
    </div>

    <!-- Bottom nav -->
    <nav class="bottom-nav">
      <div class="nav-item" @click="router.push('/apps/eshop')"><span>🏠</span><span>Home</span></div>
      <div class="nav-item" @click="router.push('/apps/eshop/search')"><span>🔍</span><span>Categories</span></div>
      <div class="nav-item active" @click="router.push('/apps/eshop/cart')"><span>🛒</span><span>Cart</span></div>
      <div class="nav-item" @click="router.push('/apps/eshop/profile')"><span>👤</span><span>Profile</span></div>
    </nav>
  </div>
</template>

<script setup>
  import { computed, onMounted, ref } from 'vue'
  import { useRouter } from 'vue-router'
  import { useEshopStore } from '@/apps/eshop/stores/eshop'
  import { eventBus } from '@/shared/controller'

  const router = useRouter()
  const store = useEshopStore()
  const selected = ref([])

  const allSelected = computed(() => store.cartValidItems.length > 0 && selected.value.length === store.cartValidItems.length)
  const selectedTotal = computed(() => store.getCartSelectedTotal(selected.value))

  function toggleSelect (id) {
    const idx = selected.value.indexOf(id)
    if (idx === -1) {
      selected.value.push(id)
    } else {
      selected.value.splice(idx, 1)
    }
  }
  function toggleAll () {
    selected.value = allSelected.value ? [] : store.cartValidItems.map(i => i.id)
  }
  function goDetail (id) {
    router.push(`/apps/eshop/product/${id}`)
  }
  function goCheckout () {
    if (selected.value.length === 0) return
    eventBus.emit('apps:eshop:navigate_to_checkout', { action: 'navigate_to_checkout' })
    router.push({ path: '/apps/eshop/checkout', query: { ids: selected.value.join(',') } })
  }
  function formatSpecs (specs) {
    if (!specs) return ''
    return Object.entries(specs).map(([k, v]) => `${k}: ${v}`).join(', ')
  }

  onMounted(() => {
    store.initApp()
    selected.value = store.cartValidItems.map(i => i.id)
  })
</script>

<style scoped>
.cart-page { min-height: 100vh; background: #f5f5f5; padding-bottom: 110px; }
.toast { position: fixed; top: 20px; left: 50%; transform: translateX(-50%); z-index: 9999; padding: 10px 24px; border-radius: 999px; font-size: 14px; font-weight: 600; background: rgba(0,0,0,0.75); color: #fff; }

.cart-header { display: flex; align-items: center; gap: 10px; padding: 12px 14px; background: #fff; }
.back-btn { width: 32px; height: 32px; border-radius: 999px; background: #f0f0f0; border: none; font-size: 20px; cursor: pointer; }
.cart-header h2 { margin: 0; font-size: 1.1rem; }

.invalid-section { margin-top: 8px; background: #fff; padding: 12px; }
.invalid-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; }
.invalid-header span { color: #999; font-size: 0.85rem; }
.clear-btn { border: none; background: none; color: #ee5a24; cursor: pointer; font-size: 0.85rem; }
.invalid { opacity: 0.5; }
.invalid-tag { font-size: 0.75rem; color: #e74c3c; }

.cart-list { padding: 8px; }
.cart-item { display: flex; align-items: center; gap: 10px; background: #fff; border-radius: 12px; padding: 12px; margin-bottom: 8px; }
.item-img { width: 80px; height: 80px; border-radius: 8px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
.item-img span { font-size: 36px; }
.item-info { flex: 1; min-width: 0; }
.item-info h4 { font-size: 0.88rem; margin: 0 0 4px; color: #333; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.item-specs { font-size: 0.75rem; color: #999; margin: 0 0 8px; }
.item-bottom { display: flex; justify-content: space-between; align-items: center; }
.item-price { color: #ee5a24; font-weight: 700; font-size: 0.95rem; }
.qty-control { display: flex; align-items: center; gap: 8px; }
.qty-control button { width: 26px; height: 26px; border: 1px solid #e0e0e0; border-radius: 6px; background: #fff; cursor: pointer; font-size: 14px; }
.qty-control span { font-size: 0.9rem; min-width: 20px; text-align: center; }
.delete-btn { border: none; background: none; color: #999; cursor: pointer; font-size: 0.85rem; }

.empty-tip { text-align: center; padding: 60px 0; color: #999; }

.cart-footer { position: fixed; bottom: 50px; left: 0; right: 0; display: flex; align-items: center; padding: 10px 14px; background: #fff; box-shadow: 0 -2px 10px rgba(0,0,0,0.06); gap: 10px; }
.checkout-info { flex: 1; text-align: right; }
.checkout-info strong { color: #ee5a24; font-size: 1.1rem; }
.checkout-btn { padding: 10px 24px; background: linear-gradient(135deg, #ff6b6b, #ee5a24); color: #fff; border: none; border-radius: 999px; font-size: 0.9rem; font-weight: 600; cursor: pointer; }
.checkout-btn:disabled { opacity: 0.5; cursor: not-allowed; }

.bottom-nav { position: fixed; bottom: 0; left: 0; right: 0; display: flex; background: #fff; box-shadow: 0 -2px 10px rgba(0,0,0,0.06); z-index: 100; }
.nav-item { flex: 1; display: flex; flex-direction: column; align-items: center; padding: 6px 0; font-size: 10px; color: #999; cursor: pointer; gap: 2px; }
.nav-item span:first-child { font-size: 20px; }
.nav-item.active { color: #ee5a24; }
</style>
