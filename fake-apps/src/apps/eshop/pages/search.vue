<template>
  <div class="search-page">
    <header class="search-header">
      <button class="back-btn" @click="router.back()">‹</button>
      <input v-model="query" class="search-input" placeholder="Search products, brands" @input="onSearch">
      <button v-if="query" class="clear-btn" @click="query=''; onSearch()">✕</button>
    </header>

    <div class="filter-bar">
      <select v-model="store.filterCategory" @change="onCategoryChange">
        <option value="all">All Categories</option>
        <option v-for="cat in store.categories" :key="cat.id" :value="cat.id">{{ cat.emoji }} {{ cat.name }}</option>
      </select>
      <select v-model="store.sortBy" @change="onSortChange">
        <option value="comprehensive">Comprehensive</option>
        <option value="sales">Sales</option>
        <option value="price_asc">Price ↑</option>
        <option value="price_desc">Price ↓</option>
      </select>
    </div>

    <div class="price-range">
      <input v-model="store.filterPriceMin" placeholder="Min price" type="number" @input="onPriceChange">
      <span>—</span>
      <input v-model="store.filterPriceMax" placeholder="Max price" type="number" @input="onPriceChange">
    </div>

    <div class="search-results">
      <div v-for="p in store.filteredProducts" :key="p.id" class="result-card" @click="router.push(`/apps/eshop/product/${p.id}`)">
        <div class="result-img" :style="{ background: p.photoTone }">
          <span>{{ p.categoryEmoji }}</span>
        </div>
        <div class="result-info">
          <h4>{{ p.name }}</h4>
          <div class="result-price">¥{{ p.price }}</div>
          <div class="result-meta"><span>{{ p.sales }} sold</span><span>⭐{{ p.rating }}</span></div>
        </div>
      </div>
      <p v-if="store.filteredProducts.length === 0" class="empty-tip">No related products found</p>
    </div>
  </div>
</template>

<script setup>
  import { onMounted, ref, watch } from 'vue'
  import { useRoute, useRouter } from 'vue-router'
  import { useEshopStore } from '@/apps/eshop/stores/eshop'
  import { eventBus } from '@/shared/controller'

  const route = useRoute()
  const router = useRouter()
  const store = useEshopStore()
  const query = ref('')

  function onSearch () {
    store.searchQuery = query.value
    if (query.value) {
      eventBus.emit('apps:eshop:search_performed', { query: query.value })
      eventBus.emit('apps:eshop:perform_search', { query: query.value })
    }
  }
  function onCategoryChange () {
    if (store.filterCategory && store.filterCategory !== 'all') {
      eventBus.emit('apps:eshop:apply_category_filter', { categoryId: store.filterCategory })
    }
  }
  function onSortChange () {
    eventBus.emit('apps:eshop:apply_sort', { sortBy: store.sortBy })
    if (store.sortBy === 'sales') {
      eventBus.emit('apps:eshop:sort_by_sales', { sortBy: store.sortBy })
    }
  }
  function onPriceChange () {
    const min = store.filterPriceMin
    const max = store.filterPriceMax
    if (min !== '' || max !== '') {
      eventBus.emit('apps:eshop:apply_category_and_price_filters', { min, max })
    }
  }

  watch(() => store.filterCategory, () => {})

  onMounted(() => {
    store.initApp()
    if (route.query.q) {
      query.value = route.query.q
      store.searchQuery = route.query.q
    }
  })

  watch(() => route.query.q, newQ => {
    if (newQ !== undefined) {
      query.value = newQ
      store.searchQuery = newQ
    }
  })
</script>

<style scoped>
.search-page { min-height: 100vh; background: #f5f5f5; }
.search-header { display: flex; align-items: center; gap: 8px; padding: 10px 14px; background: #fff; }
.back-btn { width: 32px; height: 32px; border-radius: 999px; background: #f0f0f0; border: none; font-size: 20px; cursor: pointer; }
.search-input { flex: 1; padding: 8px 12px; border: none; background: #f0f0f0; border-radius: 999px; font-size: 14px; outline: none; }
.clear-btn { border: none; background: none; font-size: 18px; color: #999; cursor: pointer; }

.filter-bar { display: flex; gap: 8px; padding: 10px 14px; background: #fff; margin-bottom: 1px; }
.filter-bar select { flex: 1; padding: 8px; border: 1px solid #e0e0e0; border-radius: 8px; font-size: 0.85rem; }

.price-range { display: flex; align-items: center; gap: 8px; padding: 10px 14px; background: #fff; margin-bottom: 8px; }
.price-range input { flex: 1; padding: 8px; border: 1px solid #e0e0e0; border-radius: 8px; font-size: 0.85rem; }

.search-results { padding: 0 14px; }
.result-card { display: flex; gap: 12px; background: #fff; border-radius: 12px; margin-bottom: 8px; cursor: pointer; overflow: hidden; padding: 10px; }
.result-img { width: 90px; height: 90px; border-radius: 8px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
.result-img span { font-size: 40px; }
.result-info { flex: 1; }
.result-info h4 { font-size: 0.88rem; margin: 0 0 6px; color: #333; }
.result-price { color: #ee5a24; font-weight: 700; font-size: 1rem; }
.result-meta { display: flex; gap: 12px; font-size: 0.75rem; color: #999; margin-top: 4px; }
.empty-tip { text-align: center; color: #999; padding: 40px 0; }
</style>
