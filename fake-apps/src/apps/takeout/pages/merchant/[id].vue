<template>
  <div class="merchant-page" data-testid="takeout-merchant-root" :style="store.pageVars">
    <section class="merchant-hero">
      <div class="merchant-copy">
        <button class="back-link" data-testid="takeout-merchant-back-home" type="button" @click="goHome">← Restaurant List</button>
        <div class="merchant-meta-row">
          <p class="section-kicker">Restaurant Menu</p>
          <h1>{{ merchant?.name || 'Restaurant Menu' }}</h1>
          <span>{{ merchant?.delivery?.eta }} min · {{ merchant?.delivery?.fee }} delivery fee</span>
        </div>
      </div>
      <div class="merchant-actions">
        <button
          class="primary-btn"
          data-testid="takeout-merchant-header-checkout"
          :disabled="!store.cartItemCount"
          type="button"
          @click="goCheckout"
        >
          Go to Checkout
        </button>
        <button class="ghost-btn" data-testid="takeout-merchant-open-order" type="button" @click="openActiveOrder">View Order</button>
      </div>
    </section>

    <section class="merchant-layout">
      <aside class="category-rail">
        <div class="rail-card">
          <p class="section-kicker">Menu Sections</p>
          <button
            v-for="category in categories"
            :key="category.id"
            class="category-btn"
            :class="{ active: store.selectedCategoryId === category.id }"
            type="button"
            @click="store.setCategory(category.id)"
          >
            <span>{{ category.name }}</span>
            <small>{{ category.products.length }} items</small>
          </button>
        </div>
      </aside>

      <section class="menu-column">
        <article v-for="category in categories" :id="category.id" :key="category.id" class="menu-section">
          <div class="section-head">
            <div>
              <p class="section-kicker">{{ category.name }}</p>
              <h2>{{ category.name }} Menu</h2>
            </div>
          </div>
          <div class="product-list">
            <article v-for="product in category.products" :key="product.id" class="product-card">
              <div class="product-copy">
                <p class="chip-line">{{ product.moodLine }}</p>
                <h3>{{ product.name }}</h3>
                <p>{{ product.subtitle }}</p>
                <div class="product-meta">
                  <span>{{ product.rating }} rating</span>
                  <span>{{ product.monthlySales }} monthly sales</span>
                  <span>{{ product.slogan }}</span>
                </div>
                <div v-if="product.options?.length" class="option-row">
                  <span v-for="option in product.options" :key="option.id" class="option-pill">
                    {{ option.name }}: default {{ firstOptionLabel(option) }}
                  </span>
                </div>
              </div>
              <div class="product-actions">
                <div class="sku-list">
                  <button
                    v-for="sku in product.skus"
                    :key="sku.id"
                    class="ghost-btn small wide-btn"
                    :data-testid="`takeout-add-${product.id}-${sku.id}`"
                    type="button"
                    @click="store.addProduct(product.id, sku.id)"
                  >
                    <span>{{ sku.spec }}</span>
                    <strong>¥{{ sku.price }}</strong>
                  </button>
                </div>
              </div>
            </article>
          </div>
        </article>
      </section>

      <aside class="cart-column">
        <div class="cart-card" data-testid="takeout-cart-summary">
          <div class="section-head compact">
            <div>
              <p class="section-kicker">Cart</p>
              <h3>{{ store.cartItemCount }} items</h3>
            </div>
            <button class="ghost-btn small" :disabled="!store.cartItemCount" type="button" @click="store.clearCart">Clear</button>
          </div>
          <div v-if="store.cartItems.length === 0" class="empty-card">Cart is empty. Add dishes and the full price breakdown will be displayed here.</div>
          <div v-else class="cart-items">
            <article v-for="item in store.cartItems" :key="item.key" class="cart-item">
              <div>
                <strong>{{ item.name }}</strong>
                <p>{{ item.spec }}<span v-if="item.options?.length"> · {{ item.options.map(opt => `${opt.label}:${opt.value}`).join(' / ') }}</span></p>
              </div>
              <div class="qty-box">
                <button class="qty-btn" type="button" @click="store.updateCartQty(item.key, item.qty - 1)">−</button>
                <span>{{ item.qty }}</span>
                <button class="qty-btn" type="button" @click="store.updateCartQty(item.key, item.qty + 1)">+</button>
              </div>
            </article>
          </div>
          <div class="price-box">
            <div><span>Subtotal</span><strong>¥{{ store.cartSummary.subtotal.toFixed(2) }}</strong></div>
            <div><span>Package Fee</span><strong>¥{{ store.cartSummary.packageFee.toFixed(2) }}</strong></div>
            <div><span>Delivery Fee</span><strong>¥{{ store.cartSummary.deliveryFee.toFixed(2) }}</strong></div>
            <div><span>Total Discount</span><strong>-¥{{ (store.cartSummary.promotionDiscount + store.cartSummary.couponDiscount).toFixed(2) }}</strong></div>
          </div>
          <div class="cart-footer">
            <div>
              <p>Est. {{ store.cartSummary.etaText }}</p>
              <strong>Total Due ¥{{ store.cartSummary.total.toFixed(2) }}</strong>
            </div>
            <button
              class="primary-btn"
              data-testid="takeout-merchant-go-checkout"
              :disabled="!store.cartItemCount"
              type="button"
              @click="goCheckout"
            >
              Go to Checkout
            </button>
          </div>
        </div>
      </aside>
    </section>
  </div>
</template>

<script setup>
  import { computed, onMounted, watch } from 'vue'
  import { useRoute, useRouter } from 'vue-router'
  import { useTakeoutStore } from '@/apps/takeout/stores/takeout'

  const route = useRoute()
  const router = useRouter()
  const store = useTakeoutStore()

  const merchantId = computed(() => String(route.params.id || ''))
  const merchant = computed(() => store.selectedMerchant)
  const categories = computed(() => store.categories)

  onMounted(async () => {
    await store.startSession()
    store.selectMerchant(merchantId.value)
  })

  watch(
    merchantId,
    value => {
      if (value) store.selectMerchant(value)
    },
  )

  function firstOptionLabel (option = {}) {
    const first = Array.isArray(option.values) ? option.values[0] : ''
    return typeof first === 'object' ? first.name : first
  }

  function goHome () {
    router.push('/apps/takeout')
    store.markHomeViewed()
  }

  function goCheckout () {
    if (!store.cartItemCount) return
    store.markCheckoutViewed()
    router.push('/apps/takeout/checkout')
  }

  function toggleFavorite () {
    if (!merchant.value?.id) return
    store.toggleFavorite(merchant.value.id)
  }

  function openActiveOrder () {
    const target = store.activeOrders[0]?.orderId || store.orders[0]?.orderId || ''
    if (!target) return
    if (!store.openOrder(target)) return
    router.push(`/apps/takeout/order/${target}`)
  }
</script>

<style scoped>
.merchant-page {
  min-height: 100vh;
  padding: 24px 24px 48px;
  background: linear-gradient(180deg, color-mix(in srgb, var(--takeout-surface) 74%, white) 0%, #fff 100%);
  color: #2d170f;
}

.merchant-hero,
.merchant-layout {
  max-width: 1380px;
  margin: 0 auto;
}

.merchant-hero {
  display: grid;
  grid-template-columns: 1.2fr 0.8fr;
  gap: 20px;
}

.merchant-copy,
.merchant-summary-card,
.rail-card,
.menu-section,
.product-card,
.cart-card {
  border-radius: 26px;
  border: 1px solid rgba(112, 61, 32, 0.12);
  background: rgba(255, 252, 248, 0.94);
  box-shadow: 0 20px 46px rgba(121, 62, 37, 0.08);
}

.merchant-copy {
  padding: 28px;
}

.merchant-meta-row {
  display: grid;
  gap: 4px;
  margin-top: 8px;
}

.merchant-meta-row span {
  color: rgba(45, 23, 15, 0.72);
}

.back-link {
  border: 0;
  background: transparent;
  padding: 0;
  color: var(--takeout-accent);
  cursor: pointer;
}

.eyebrow,
.section-kicker,
.chip-line {
  margin: 0;
  font-size: 0.8rem;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: color-mix(in srgb, var(--takeout-accent) 78%, #5d3a29);
}

.merchant-copy h1,
.section-head h2,
.section-head h3,
.product-card h3,
.merchant-summary-card strong {
  font-family: 'Avenir Next', 'PingFang SC', sans-serif;
}

.merchant-copy h1 {
  margin: 14px 0 6px;
  font-size: clamp(1.5rem, 2.4vw, 2.2rem);
}

.lead,
.product-copy p,
.merchant-summary-card p,
.empty-card {
  color: rgba(45, 23, 15, 0.72);
}

.hero-tags,
.hero-actions,
.metric-row,
.badge-row,
.product-meta,
.option-row,
.sku-list {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.pill,
.mini-pill,
.option-pill {
  border-radius: 999px;
  padding: 8px 12px;
  font-size: 0.88rem;
  background: rgba(255, 255, 255, 0.88);
  border: 1px solid rgba(112, 61, 32, 0.12);
}

.pill.subtle {
  background: color-mix(in srgb, var(--takeout-surface) 72%, white);
}

button {
  font: inherit;
}

.primary-btn,
.ghost-btn,
.qty-btn {
  border-radius: 999px;
  border: 0;
  cursor: pointer;
  transition: transform 0.16s ease;
}

.primary-btn {
  padding: 12px 18px;
  background: var(--takeout-accent);
  color: white;
}

.ghost-btn {
  padding: 12px 18px;
  background: rgba(255, 255, 255, 0.92);
  color: #4b2415;
  border: 1px solid rgba(112, 61, 32, 0.14);
}

.small {
  padding: 10px 14px;
  font-size: 0.92rem;
}

.wide-btn {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  width: 100%;
}

.merchant-side {
  display: grid;
  gap: 16px;
}

.merchant-summary-card {
  padding: 20px;
}

.muted-card {
  background: color-mix(in srgb, var(--takeout-surface) 56%, white);
}

.merchant-layout {
  display: grid;
  grid-template-columns: 260px 1fr 340px;
  gap: 20px;
  margin-top: 22px;
}

.rail-card,
.cart-card,
.menu-section {
  padding: 20px;
}

.category-btn {
  width: 100%;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  margin-top: 12px;
  border-radius: 18px;
  border: 1px solid rgba(112, 61, 32, 0.12);
  padding: 14px 16px;
  background: rgba(255, 255, 255, 0.92);
  cursor: pointer;
}

.category-btn.active {
  background: color-mix(in srgb, var(--takeout-surface) 68%, white);
  border-color: color-mix(in srgb, var(--takeout-accent) 36%, rgba(112, 61, 32, 0.16));
}

.product-list {
  display: grid;
  gap: 14px;
  margin-top: 14px;
}

.product-card {
  display: grid;
  grid-template-columns: 1fr 240px;
  gap: 16px;
  padding: 18px;
}

.cart-column {
  position: sticky;
  top: 20px;
  align-self: start;
}

.cart-items {
  display: grid;
  gap: 12px;
  margin-top: 14px;
}

.cart-item {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  align-items: center;
  border-radius: 18px;
  padding: 12px 14px;
  background: rgba(255, 248, 242, 0.92);
  border: 1px solid rgba(112, 61, 32, 0.08);
}

.qty-box {
  display: inline-flex;
  align-items: center;
  gap: 10px;
}

.qty-btn {
  width: 30px;
  height: 30px;
  background: rgba(255, 255, 255, 0.95);
  border: 1px solid rgba(112, 61, 32, 0.14);
}

.price-box {
  display: grid;
  gap: 10px;
  margin-top: 16px;
  padding: 14px 0;
  border-top: 1px dashed rgba(112, 61, 32, 0.14);
  border-bottom: 1px dashed rgba(112, 61, 32, 0.14);
}

.price-box div,
.cart-footer,
.section-head,
.hero-actions {
  display: flex;
  justify-content: space-between;
  gap: 14px;
  align-items: center;
}

.empty-card {
  border-radius: 18px;
  border: 1px dashed rgba(112, 61, 32, 0.18);
  padding: 16px;
  margin-top: 14px;
  background: rgba(255, 248, 242, 0.85);
}

@media (max-width: 1180px) {
  .merchant-hero,
  .merchant-layout,
  .product-card {
    grid-template-columns: 1fr;
  }

  .cart-column {
    position: static;
  }
}

@media (max-width: 720px) {
  .merchant-page {
    padding: 18px 16px 36px;
  }

  .merchant-copy,
  .merchant-summary-card,
  .rail-card,
  .menu-section,
  .product-card,
  .cart-card {
    border-radius: 22px;
  }
}
</style>
