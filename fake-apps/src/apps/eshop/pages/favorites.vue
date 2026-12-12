<template>
  <div class="favorites-page">
    <header class="fav-header">
      <button class="back-btn" @click="router.back()">‹</button>
      <h2>My Favorites</h2>
    </header>

    <div class="fav-list">
      <div v-for="fav in store.favoritesValid" :key="fav.productId" class="fav-card" :class="{ 'fav-invalid': !fav.isValid }">
        <div class="fav-img" :style="{ background: fav.product?.photoTone || '#eee' }" @click="goDetail(fav.productId)">
          <span>{{ fav.product?.categoryEmoji || '📦' }}</span>
        </div>
        <div class="fav-info" @click="goDetail(fav.productId)">
          <h4>{{ fav.product?.name || 'Product Unavailable' }}</h4>
          <span v-if="fav.product" class="fav-price">¥{{ fav.product.price }}</span>
          <span v-if="!fav.isValid" class="invalid-tag">This product has been removed</span>
        </div>
        <div class="fav-actions">
          <button v-if="fav.isValid" class="fav-btn" @click="addToCartFromFav(fav)">Add to Cart</button>
          <button class="fav-btn remove" @click="onRemoveFav(fav)">Remove</button>
        </div>
      </div>
    </div>

    <p v-if="store.favorites.length === 0" class="empty-tip">No favorites yet</p>
  </div>
</template>

<script setup>
  import { onMounted } from 'vue'
  import { useRouter } from 'vue-router'
  import { useEshopStore } from '@/apps/eshop/stores/eshop'
  import { eventBus } from '@/shared/controller'

  const router = useRouter()
  const store = useEshopStore()

  function goDetail (id) {
    router.push(`/apps/eshop/product/${id}`)
  }
  function addToCartFromFav (fav) {
    if (fav.product) store.addToCart(fav.productId, fav.product.specs ? {} : {}, 1)
  }
  function onRemoveFav (fav) {
    if (store.favorites.length > 0) {
      const cheapest = [...store.favorites].sort((a, b) => (a.price || 0) - (b.price || 0))[0]
      if (cheapest && cheapest.productId === fav.productId) {
        eventBus.emit('apps:eshop:remove_cheapest_from_favorites', { productId: fav.productId })
      }
    }
    store.toggleFavorite(fav.productId)
  }

  onMounted(() => {
    store.initApp()
  })
</script>

<style scoped>
.favorites-page { min-height: 100vh; background: #f5f5f5; }
.fav-header { display: flex; align-items: center; gap: 10px; padding: 12px 14px; background: #fff; }
.back-btn { width: 32px; height: 32px; border-radius: 999px; background: #f0f0f0; border: none; font-size: 20px; cursor: pointer; }
.fav-header h2 { margin: 0; font-size: 1.1rem; }

.fav-list { padding: 8px; }
.fav-card { display: flex; gap: 10px; background: #fff; border-radius: 12px; padding: 12px; margin-bottom: 8px; align-items: center; }
.fav-invalid { opacity: 0.6; }
.fav-img { width: 80px; height: 80px; border-radius: 8px; display: flex; align-items: center; justify-content: center; cursor: pointer; }
.fav-img span { font-size: 36px; }
.fav-info { flex: 1; cursor: pointer; }
.fav-info h4 { font-size: 0.88rem; margin: 0 0 4px; }
.fav-price { color: #ee5a24; font-weight: 600; }
.invalid-tag { color: #e74c3c; font-size: 0.78rem; }
.fav-actions { display: flex; flex-direction: column; gap: 6px; }
.fav-btn { padding: 6px 12px; border-radius: 8px; font-size: 0.78rem; cursor: pointer; border: 1px solid #e0e0e0; background: #fff; }
.fav-btn.remove { color: #999; }
.empty-tip { text-align: center; padding: 40px; color: #999; }
</style>
