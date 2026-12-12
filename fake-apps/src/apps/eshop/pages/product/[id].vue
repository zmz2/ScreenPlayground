<template>
  <div class="product-detail">
    <!-- Toast -->
    <div v-if="store.toastText" class="toast"><span>{{ store.toastText }}</span></div>

    <div v-if="product">
      <!-- Photo Carousel -->
      <div class="product-carousel" :style="{ background: product.photoTone }">
        <span class="carousel-emoji">{{ product.categoryEmoji }}</span>
        <button class="back-btn" @click="router.back()">‹</button>
      </div>

      <!-- Price & Title -->
      <div class="detail-info">
        <div class="price-block">
          <span class="current-price">¥{{ product.price }}</span>
          <span v-if="product.price < product.origPrice" class="orig-price">¥{{ product.origPrice }}</span>
        </div>
        <h1 class="product-title">{{ product.name }}</h1>
        <div class="product-stats">
          <span>{{ product.sales }} sold</span>
          <span>{{ product.reviews }} reviews</span>
          <span>⭐ {{ product.rating }}</span>
        </div>
      </div>

      <!-- Specs -->
      <div class="specs-section">
        <h3 class="specs-title">Select Specifications</h3>
        <div v-for="spec in product.specs" :key="spec.label" class="spec-group">
          <span class="spec-label">{{ spec.label }}</span>
          <div class="spec-options">
            <span
              v-for="v in spec.values"
              :key="v"
              class="spec-opt"
              :class="{ active: selectedSpecs[spec.label] === v }"
              @click="selectedSpecs[spec.label] = v"
            >{{ v }}</span>
          </div>
        </div>
      </div>

      <!-- Quantity -->
      <div class="qty-section">
        <div class="qty-label">Quantity</div>
        <div class="qty-control">
          <button @click="qty = Math.max(1, qty - 1)">−</button>
          <span>{{ qty }}</span>
          <button @click="qty = Math.min(product.stock, qty + 1)">+</button>
        </div>
        <span class="stock-hint" :class="{ 'out-of-stock': product.stock < qty }">
          {{ product.stock < 1 ? 'Out of stock' : `${product.stock} in stock` }}
        </span>
      </div>

      <!-- Reviews -->
      <div class="reviews-section">
        <h3 class="reviews-title">Product Reviews</h3>
        <div v-for="rv in reviews" :key="rv.text" class="review-item">
          <div class="review-header">
            <span class="review-user">{{ rv.user }}</span>
            <span class="review-stars">{{ '⭐'.repeat(rv.rating) }}</span>
            <span class="review-date">{{ rv.date }}</span>
          </div>
          <p class="review-text">{{ rv.text }}</p>
        </div>
      </div>

      <!-- Description -->
      <div class="desc-section">
        <h3>Product Description</h3>
        <p>{{ product.desc }}</p>
        <div class="tags">
          <span v-for="tag in product.tags" :key="tag" class="tag">{{ tag }}</span>
        </div>
      </div>

      <!-- Related -->
      <div v-if="related.length > 0" class="related-section">
        <h3>More from This Category</h3>
        <div class="related-grid">
          <div v-for="r in related" :key="r.id" class="related-card" @click="goDetail(r.id)">
            <div class="related-img" :style="{ background: r.photoTone }">
              <span>{{ r.categoryEmoji }}</span>
            </div>
            <h4>{{ r.name }}</h4>
            <span class="related-price">¥{{ r.price }}</span>
          </div>
        </div>
      </div>
    </div>

    <!-- Bottom Action -->
    <div class="bottom-action">
      <span class="fav-btn" :class="{ active: store.isFavorite(productId) }" @click="onToggleFav">
        {{ store.isFavorite(productId) ? '❤️' : '🤍' }}
      </span>
      <button class="action-btn add-cart" :disabled="product?.stock < 1" @click="handleAddCart">Add to Cart</button>
      <button class="action-btn buy-now" :disabled="product?.stock < 1" @click="handleBuyNow">Buy Now</button>
    </div>
  </div>
</template>

<script setup>
  import { computed, onMounted, ref } from 'vue'
  import { onBeforeRouteLeave, useRoute, useRouter } from 'vue-router'
  import { useEshopStore } from '@/apps/eshop/stores/eshop'
  import { eventBus } from '@/shared/controller'

  const route = useRoute()
  const router = useRouter()
  const store = useEshopStore()
  const qty = ref(1)
  const selectedSpecs = ref({})
  const reviews = ref([])

  const productId = computed(() => String(route.params.id || ''))
  const product = computed(() => store.products.find(p => p.id === productId.value))
  const related = computed(() => {
    if (!product.value) return []
    return store.products.filter(p => p.categoryId === product.value.categoryId && p.id !== product.value.id).slice(0, 4)
  })

  function goDetail (id) {
    router.push(`/apps/eshop/product/${id}`)
  }

  function emitCompositeCartEvents () {
    const p = product.value
    if (!p) return
    if (store.products.length > 0) {
      const cheapest = [...store.products].sort((a, b) => a.price - b.price)[0]
      if (cheapest && cheapest.id === p.id) {
        eventBus.emit('apps:eshop:add_cheapest_to_cart', { productId: p.id, price: p.price })
      }
    }
    const flashIds = new Set(store.flashSale.map(f => f.id))
    const regularProducts = store.products.filter(pr => !flashIds.has(pr.id))
    if (regularProducts.length > 0) {
      const cheapestRegular = [...regularProducts].sort((a, b) => a.price - b.price)[0]
      if (cheapestRegular && cheapestRegular.id === p.id) {
        eventBus.emit('apps:eshop:add_cheapest_regular_product', { productId: p.id, price: p.price })
      }
    }
    const distinctProductIds = new Set(store.cart.map(c => c.productId))
    if (distinctProductIds.size >= 2) {
      eventBus.emit('apps:eshop:add_multiple_to_cart', { count: distinctProductIds.size })
    }
  }

  function handleAddCart () {
    if (!store.isLoggedIn) {
      router.push('/apps/eshop/login'); return
    }
    const ok = store.addToCart(productId.value, selectedSpecs.value, qty.value)
    if (ok) emitCompositeCartEvents()
  }

  function handleBuyNow () {
    if (!store.isLoggedIn) {
      router.push('/apps/eshop/login'); return
    }
    if (store.addToCart(productId.value, selectedSpecs.value, qty.value)) {
      emitCompositeCartEvents()
      router.push('/apps/eshop/checkout')
    }
  }

  function onToggleFav () {
    const wasFavorited = store.isFavorite(productId.value)
    store.toggleFavorite(productId.value)
    if (!wasFavorited && store.favorites.length >= 3) {
      eventBus.emit('apps:eshop:add_top3_to_favorites', { count: store.favorites.length })
    }
  }

  onMounted(() => {
    store.initApp()
    reviews.value = store.getProductReviews()
    if (product.value) {
      for (const s of product.value.specs) {
        selectedSpecs.value[s.label] = s.values[0]
      }
    }
  })

  onBeforeRouteLeave(() => {})
</script>

<style scoped>
.product-detail { padding-bottom: 70px; background: #f5f5f5; min-height: 100vh; }

.toast {
  position: fixed; top: 20px; left: 50%; transform: translateX(-50%); z-index: 9999;
  padding: 10px 24px; border-radius: 999px; font-size: 14px; font-weight: 600;
  background: rgba(0,0,0,0.75); color: #fff; box-shadow: 0 4px 16px rgba(0,0,0,0.2);
}

.product-carousel {
  height: 300px; display: flex; align-items: center; justify-content: center; position: relative;
}
.carousel-emoji { font-size: 80px; }
.back-btn {
  position: absolute; top: 14px; left: 14px; width: 36px; height: 36px; border-radius: 999px;
  background: rgba(255,255,255,0.8); border: none; font-size: 24px; cursor: pointer; display: flex;
  align-items: center; justify-content: center;
}

.detail-info { background: #fff; padding: 16px; }
.price-block { display: flex; align-items: baseline; gap: 8px; }
.current-price { color: #ee5a24; font-size: 1.6rem; font-weight: 700; }
.orig-price { color: #999; text-decoration: line-through; font-size: 0.9rem; }
.product-title { font-size: 1.05rem; color: #333; margin: 10px 0 8px; line-height: 1.5; }
.product-stats { display: flex; gap: 16px; font-size: 0.8rem; color: #999; }

.specs-section { background: #fff; margin-top: 8px; padding: 16px; }
.specs-title { margin: 0 0 12px; font-size: 0.95rem; color: #333; }
.spec-group { margin-bottom: 12px; }
.spec-label { display: block; font-size: 0.85rem; color: #666; margin-bottom: 8px; }
.spec-options { display: flex; gap: 8px; flex-wrap: wrap; }
.spec-opt {
  padding: 8px 16px; border: 1px solid #e0e0e0; border-radius: 8px; cursor: pointer;
  font-size: 0.85rem; transition: all 0.2s;
}
.spec-opt.active { border-color: #ee5a24; background: #fff0eb; color: #ee5a24; }

.qty-section { background: #fff; margin-top: 8px; padding: 16px; display: flex; align-items: center; gap: 16px; }
.qty-label { flex: 1; font-size: 0.95rem; }
.qty-control { display: flex; align-items: center; gap: 12px; }
.qty-control button {
  width: 32px; height: 32px; border: 1px solid #e0e0e0; border-radius: 8px;
  background: #fff; cursor: pointer; font-size: 18px; display: flex;
  align-items: center; justify-content: center;
}
.qty-control span { font-size: 1rem; min-width: 24px; text-align: center; }
.stock-hint { font-size: 0.8rem; color: #999; }
.stock-hint.out-of-stock { color: #e74c3c; }

.reviews-section { background: #fff; margin-top: 8px; padding: 16px; }
.reviews-title { margin: 0 0 12px; font-size: 0.95rem; }
.review-item { padding: 12px 0; border-bottom: 1px solid #f0f0f0; }
.review-header { display: flex; justify-content: space-between; align-items: center; font-size: 0.8rem; color: #999; }
.review-user { font-weight: 600; color: #666; }
.review-stars { font-size: 0.7rem; }
.review-text { margin: 6px 0 0; font-size: 0.88rem; color: #333; line-height: 1.5; }

.desc-section { background: #fff; margin-top: 8px; padding: 16px; }
.desc-section h3 { margin: 0 0 10px; font-size: 0.95rem; }
.desc-section p { font-size: 0.88rem; color: #666; line-height: 1.6; margin: 0 0 10px; }
.tags { display: flex; gap: 6px; flex-wrap: wrap; }
.tag { padding: 4px 10px; background: #f0f0f0; border-radius: 999px; font-size: 0.75rem; color: #666; }

.related-section { background: #fff; margin-top: 8px; padding: 16px; }
.related-section h3 { margin: 0 0 12px; font-size: 0.95rem; }
.related-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; }
.related-card { cursor: pointer; border-radius: 12px; overflow: hidden; }
.related-img { height: 100px; display: flex; align-items: center; justify-content: center; }
.related-img span { font-size: 40px; }
.related-card h4 { font-size: 0.8rem; margin: 6px 0 4px; color: #333; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.related-price { color: #ee5a24; font-weight: 600; font-size: 0.85rem; }

.bottom-action {
  position: fixed; bottom: 0; left: 0; right: 0; display: flex; align-items: center;
  padding: 10px 14px; background: #fff; box-shadow: 0 -2px 10px rgba(0,0,0,0.06); gap: 10px; z-index: 100;
}
.fav-btn { font-size: 24px; cursor: pointer; }
.action-btn {
  flex: 1; padding: 12px; border: none; border-radius: 999px; font-size: 0.9rem;
  font-weight: 600; cursor: pointer;
}
.add-cart { background: #ff8c42; color: #fff; }
.buy-now { background: linear-gradient(135deg, #ff6b6b, #ee5a24); color: #fff; }
.action-btn:disabled { opacity: 0.5; cursor: not-allowed; }
</style>
