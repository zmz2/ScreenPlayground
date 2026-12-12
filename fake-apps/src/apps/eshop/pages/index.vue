<template>
  <div class="eshop-home">
    <!-- Toast -->
    <div v-if="store.toastText" class="toast" :class="`toast-${store.toastType}`">
      <span>{{ store.toastText }}</span>
    </div>

    <!-- Header -->
    <header class="home-header">
      <div class="search-bar" @click="goSearch">
        <span class="search-icon">🔍</span>
        <span class="search-placeholder">Search products, brands</span>
      </div>
      <div class="header-icons">
        <span class="icon-btn" @click="router.push('/apps/eshop/cart')">🛒<span v-if="store.cart.length > 0" class="cart-badge">{{ store.cart.length }}</span></span>
      </div>
    </header>

    <!-- Banners -->
    <div class="banner-swiper">
      <div class="banner-track" :style="{ transform: `translateX(-${currentBanner * 100}%)` }">
        <div v-for="banner in store.banners" :key="banner.id" class="banner-slide" :style="{ background: banner.color }">
          <h2>{{ banner.text }}</h2>
          <p>Curated picks, limited-time deals</p>
        </div>
      </div>
      <div class="banner-dots">
        <span v-for="(_, i) in store.banners" :key="i" :class="{ active: i === currentBanner }" @click="currentBanner = i" />
      </div>
    </div>

    <!-- Categories -->
    <div class="category-scroll">
      <div v-for="cat in store.categories.slice(0, 8)" :key="cat.id" class="cat-item" @click="goSearchCat(cat.id)">
        <span class="cat-emoji">{{ cat.emoji }}</span>
        <span class="cat-name">{{ cat.name }}</span>
      </div>
    </div>

    <!-- Flash Sale -->
    <section class="section flash-section">
      <div class="section-header">
        <div>
          <h3 class="section-title">⚡ Flash Sale</h3>
          <p class="section-sub">Top deals, don't miss out</p>
        </div>
        <a class="section-more" @click="goFlashSale">More ›</a>
      </div>
      <div class="flash-list">
        <div v-for="item in store.flashSale.slice(0, 4)" :key="item.id" class="flash-card" @click="goDetail(item.id)">
          <div class="flash-img" :style="{ background: item.photoTone }">
            <span class="flash-emoji">{{ item.categoryEmoji }}</span>
          </div>
          <div class="flash-price">
            <span class="price-now">¥{{ item.flashPrice }}</span>
            <span class="price-was">¥{{ item.price }}</span>
          </div>
          <div class="flash-progress">
            <div class="progress-bar" :style="{ width: `${(item.flashSold / item.flashStock) * 100}%` }" />
          </div>
          <span class="flash-remain">Claimed {{ item.flashSold }}/{{ item.flashStock }}</span>
        </div>
      </div>
    </section>

    <!-- Products -->
    <section class="section">
      <div class="section-header">
        <h3 class="section-title">Recommended for You</h3>
      </div>
      <div class="product-grid">
        <div v-for="p in displayProducts" :key="p.id" class="product-card" @click="goDetail(p.id)">
          <div class="product-img" :style="{ background: p.photoTone }">
            <span class="product-emoji">{{ p.categoryEmoji }}</span>
          </div>
          <div class="product-info">
            <h4 class="product-name">{{ p.name }}</h4>
            <div class="product-price-row">
              <span class="product-price">¥{{ p.price }}</span>
              <span v-if="p.price < p.origPrice" class="product-orig">¥{{ p.origPrice }}</span>
            </div>
            <div class="product-meta">
              <span>{{ p.sales }}+ buyers</span>
              <span>⭐ {{ p.rating }}</span>
            </div>
          </div>
        </div>
      </div>
      <div class="load-more">
        <button v-if="loadCount < store.products.length" @click="loadCount += 10">Load More</button>
        <span v-else>— That's all —</span>
      </div>
    </section>

    <!-- Bottom Nav -->
    <nav class="bottom-nav">
      <div class="nav-item active" @click="router.push('/apps/eshop')"><span>🏠</span><span>Home</span></div>
      <div class="nav-item" @click="goSearch"><span>🔍</span><span>Categories</span></div>
      <div class="nav-item" @click="router.push('/apps/eshop/cart')"><span>🛒</span><span>Cart</span></div>
      <div class="nav-item" @click="router.push('/apps/eshop/profile')"><span>👤</span><span>Profile</span></div>
    </nav>
  </div>
</template>

<script setup>
  import { computed, onMounted, onUnmounted, ref } from 'vue'
  import { useRouter } from 'vue-router'
  import { useEshopStore } from '@/apps/eshop/stores/eshop'
  import { eventBus } from '@/shared/controller'

  const router = useRouter()
  const store = useEshopStore()
  const currentBanner = ref(0)
  const loadCount = ref(10)
  let bannerTimer = null

  const displayProducts = computed(() => store.products.slice(0, loadCount.value))

  function goDetail (id) {
    router.push(`/apps/eshop/product/${id}`)
  }
  function goSearch () {
    router.push('/apps/eshop/search')
  }
  function goSearchCat (catId) {
    store.filterCategory = catId; router.push('/apps/eshop/search')
  }
  function goFlashSale () {
    eventBus.emit('apps:eshop:navigate_to_flash_sale', { action: 'navigate_to_flash_sale' })
    router.push('/apps/eshop/flash-sale')
  }

  onMounted(() => {
    store.initApp()
    bannerTimer = setInterval(() => {
      currentBanner.value = (currentBanner.value + 1) % store.banners.length
    }, 3000)
  })

  onUnmounted(() => {
    if (bannerTimer) clearInterval(bannerTimer)
  })
</script>

<style scoped>
.eshop-home { padding-bottom: 60px; background: #f5f5f5; min-height: 100vh; }

.toast {
  position: fixed; top: 20px; left: 50%; transform: translateX(-50%); z-index: 9999;
  padding: 10px 24px; border-radius: 999px; font-size: 14px; font-weight: 600;
  background: rgba(0,0,0,0.75); color: #fff; box-shadow: 0 4px 16px rgba(0,0,0,0.2);
}

.home-header {
  position: sticky; top: 0; z-index: 100; display: flex; align-items: center; gap: 10px;
  padding: 10px 14px; background: #fff; box-shadow: 0 2px 8px rgba(0,0,0,0.06);
}
.search-bar {
  flex: 1; display: flex; align-items: center; gap: 8px; padding: 8px 14px;
  background: #f0f0f0; border-radius: 999px; cursor: pointer;
}
.search-icon { font-size: 16px; }
.search-placeholder { color: #999; font-size: 14px; }
.icon-btn { font-size: 22px; position: relative; cursor: pointer; }
.cart-badge {
  position: absolute; top: -6px; right: -8px; background: #ee5a24; color: #fff;
  font-size: 10px; padding: 2px 6px; border-radius: 999px; font-weight: 700;
}

.banner-swiper { overflow: hidden; border-radius: 0; position: relative; margin: 0; }
.banner-track { display: flex; transition: transform 0.5s ease; }
.banner-slide {
  min-width: 100%; padding: 40px 24px; color: #fff;
}
.banner-slide h2 { font-size: 1.4rem; margin: 0 0 8px; }
.banner-slide p { margin: 0; opacity: 0.8; }
.banner-dots {
  position: absolute; bottom: 12px; left: 50%; transform: translateX(-50%);
  display: flex; gap: 6px;
}
.banner-dots span {
  width: 8px; height: 8px; border-radius: 999px; background: rgba(255,255,255,0.5); cursor: pointer;
}
.banner-dots span.active { background: #fff; }

.category-scroll {
  display: grid; grid-template-columns: repeat(8, 1fr); gap: 8px;
  padding: 16px 12px; background: #fff; margin-bottom: 8px;
}
.cat-item { display: flex; flex-direction: column; align-items: center; gap: 4px; cursor: pointer; }
.cat-emoji { font-size: 28px; }
.cat-name { font-size: 10px; color: #666; text-align: center; }

.section { background: #fff; margin-bottom: 8px; padding: 16px 12px; }
.section-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; }
.section-title { margin: 0; font-size: 1.1rem; color: #333; }
.section-sub { margin: 2px 0 0; font-size: 0.75rem; color: #999; }
.section-more { color: #ee5a24; font-size: 0.85rem; cursor: pointer; text-decoration: none; }

.flash-list { display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; }
.flash-card { cursor: pointer; border-radius: 12px; overflow: hidden; background: #fafafa; }
.flash-img { height: 120px; display: flex; align-items: center; justify-content: center; }
.flash-emoji { font-size: 48px; }
.flash-price { padding: 8px 10px 4px; }
.price-now { color: #ee5a24; font-weight: 700; font-size: 1rem; }
.price-was { color: #999; text-decoration: line-through; font-size: 0.8rem; margin-left: 6px; }
.flash-progress { height: 6px; background: #ffe0d0; border-radius: 999px; margin: 0 10px; overflow: hidden; }
.progress-bar { height: 100%; background: linear-gradient(90deg, #ff6b6b, #ee5a24); border-radius: 999px; }
.flash-remain { display: block; padding: 4px 10px 8px; font-size: 0.7rem; color: #999; }

.product-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; }
.product-card { background: #fff; border-radius: 12px; overflow: hidden; cursor: pointer; box-shadow: 0 2px 8px rgba(0,0,0,0.04); }
.product-img { height: 160px; display: flex; align-items: center; justify-content: center; }
.product-emoji { font-size: 56px; }
.product-info { padding: 10px; }
.product-name { font-size: 0.88rem; margin: 0 0 6px; color: #333; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.product-price-row { display: flex; align-items: baseline; gap: 6px; }
.product-price { color: #ee5a24; font-weight: 700; font-size: 1rem; }
.product-orig { color: #999; text-decoration: line-through; font-size: 0.75rem; }
.product-meta { display: flex; justify-content: space-between; font-size: 0.72rem; color: #999; margin-top: 4px; }

.load-more { text-align: center; padding: 16px; color: #999; font-size: 0.85rem; }
.load-more button {
  padding: 10px 30px; border: 1px solid #e0e0e0; border-radius: 999px;
  background: #fff; cursor: pointer; font-size: 0.85rem; color: #666;
}

.bottom-nav {
  position: fixed; bottom: 0; left: 0; right: 0; display: flex; background: #fff;
  box-shadow: 0 -2px 10px rgba(0,0,0,0.06); z-index: 100;
}
.nav-item {
  flex: 1; display: flex; flex-direction: column; align-items: center; padding: 8px 0;
  font-size: 10px; color: #999; cursor: pointer; gap: 2px;
}
.nav-item span:first-child { font-size: 20px; }
.nav-item.active { color: #ee5a24; }
</style>
