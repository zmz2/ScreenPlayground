<template>
  <div class="flash-sale-page">
    <div v-if="store.toastText" class="toast"><span>{{ store.toastText }}</span></div>

    <header class="fs-header">
      <button class="back-btn" @click="router.back()">‹</button>
      <h2>⚡ Flash Sale</h2>
      <span class="fs-count">{{ store.flashSale.length }} items</span>
    </header>

    <div class="flash-grid">
      <div v-for="item in store.flashSale" :key="item.id" class="flash-card" @click="goDetail(item.id)">
        <div class="flash-img" :style="{ background: item.photoTone }">
          <span class="flash-emoji">{{ item.categoryEmoji }}</span>
        </div>
        <div class="flash-info">
          <h4>{{ item.name }}</h4>
          <div class="flash-prices">
            <span class="fs-now">¥{{ item.flashPrice }}</span>
            <span class="fs-was">¥{{ item.price }}</span>
          </div>
          <div class="flash-progress">
            <div class="progress-bar" :style="{ width: `${(item.flashSold / item.flashStock) * 100}%` }" />
          </div>
          <span class="fs-remain">Claimed {{ item.flashSold }}/{{ item.flashStock }}</span>
        </div>
        <button class="flash-btn" :disabled="item.flashStock <= item.flashSold" @click.stop="flashAddCart(item)">
          {{ item.flashStock <= item.flashSold ? 'Sold out' : 'Buy Now' }}
        </button>
      </div>
    </div>

    <p v-if="store.flashSale.length === 0" class="empty-tip">No flash sale events at the moment</p>
  </div>
</template>

<script setup>
  import { onMounted } from 'vue'
  import { useRouter } from 'vue-router'
  import { useEshopStore } from '@/apps/eshop/stores/eshop'
  import { eventBus } from '@/shared/controller'

  const router = useRouter()
  const store = useEshopStore()

  function bestFlashIndex () {
    let bestIdx = 0
    let bestDiscount = -1
    for (let i = 0; i < store.flashSale.length; i++) {
      const fs = store.flashSale[i]
      // Skip sold-out items — they cannot be purchased, so the "best deal"
      // should be the best AVAILABLE deal the user can actually act on.
      if (fs.flashStock && fs.flashSold >= fs.flashStock) continue
      const orig = fs.price
      if (orig && fs.flashPrice) {
        const d = (orig - fs.flashPrice) / orig
        if (d > bestDiscount) {
          bestDiscount = d
          bestIdx = i
        }
      }
    }
    return bestIdx
  }

  function goDetail (id) {
    const idx = store.flashSale.findIndex(f => f.id === id)
    if (idx !== -1 && idx === bestFlashIndex()) {
      eventBus.emit('apps:eshop:identify_best_flash_sale_deal', { index: idx })
    }
    router.push(`/apps/eshop/product/${id}`)
  }
  function flashAddCart (item) {
    if (!store.isLoggedIn) {
      router.push('/apps/eshop/login'); return
    }
    const ok = store.addToCart(item.id, {}, 1)
    if (ok) {
      const idx = store.flashSale.findIndex(f => f.id === item.id)
      eventBus.emit('apps:eshop:add_flash_sale_to_cart', { productId: item.id, flashSaleIndex: idx, flashPrice: item.flashPrice })
      if (idx !== -1 && idx === bestFlashIndex()) {
        eventBus.emit('apps:eshop:identify_best_flash_sale_deal', { index: idx })
      }
    }
  }

  onMounted(() => {
    store.initApp()
  })
</script>

<style scoped>
.flash-sale-page { min-height: 100vh; background: #f5f5f5; }
.toast { position: fixed; top: 20px; left: 50%; transform: translateX(-50%); z-index: 9999; padding: 10px 24px; border-radius: 999px; font-size: 14px; font-weight: 600; background: rgba(0,0,0,0.75); color: #fff; }

.fs-header { display: flex; align-items: center; gap: 10px; padding: 12px 14px; background: #fff; }
.back-btn { width: 32px; height: 32px; border-radius: 999px; background: #f0f0f0; border: none; font-size: 20px; cursor: pointer; }
.fs-header h2 { margin: 0; font-size: 1.1rem; }
.fs-count { margin-left: auto; font-size: 0.85rem; color: #999; }

.flash-grid { padding: 8px; display: grid; gap: 10px; }
.flash-card { display: flex; gap: 12px; background: #fff; border-radius: 12px; padding: 12px; cursor: pointer; align-items: center; }
.flash-img { width: 100px; height: 100px; border-radius: 10px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
.flash-emoji { font-size: 44px; }
.flash-info { flex: 1; }
.flash-info h4 { font-size: 0.88rem; margin: 0 0 6px; }
.flash-prices { display: flex; gap: 6px; align-items: baseline; }
.fs-now { color: #ee5a24; font-weight: 700; font-size: 1rem; }
.fs-was { color: #999; text-decoration: line-through; font-size: 0.8rem; }
.flash-progress { height: 6px; background: #ffe0d0; border-radius: 999px; margin: 6px 0; overflow: hidden; }
.progress-bar { height: 100%; background: linear-gradient(90deg, #ff6b6b, #ee5a24); border-radius: 999px; }
.fs-remain { font-size: 0.75rem; color: #999; }
.flash-btn { padding: 8px 14px; background: linear-gradient(135deg, #ff6b6b, #ee5a24); color: #fff; border: none; border-radius: 999px; font-size: 0.82rem; font-weight: 600; cursor: pointer; flex-shrink: 0; }
.flash-btn:disabled { opacity: 0.5; cursor: not-allowed; }
.empty-tip { text-align: center; padding: 40px; color: #999; }
</style>
