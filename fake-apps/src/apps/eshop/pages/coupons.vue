<template>
  <div class="coupons-page">
    <header class="cp-header">
      <button class="back-btn" @click="router.back()">‹</button>
      <h2>My Coupons</h2>
    </header>

    <div class="claim-section">
      <button class="claim-btn" @click="store.claimCoupon">🎫 Claim Daily Coupon</button>
    </div>

    <div class="coupon-list">
      <div v-for="c in store.coupons" :key="c.id" class="coupon-card" :class="{ 'coupon-used': c.used || isExpired(c) }">
        <div class="coupon-left">
          <span class="coupon-value">{{ c.type === 'fixed' ? `¥${c.value}` : `${c.value * 10}0% off` }}</span>
          <span class="coupon-condition">{{ c.label }}</span>
        </div>
        <div class="coupon-right">
          <div class="coupon-status">{{ c.used ? 'Used' : isExpired(c) ? 'Expired' : 'Available' }}</div>
          <div class="coupon-expire">Valid until {{ formatDate(c.expireAt) }}</div>
        </div>
      </div>
    </div>

    <p v-if="store.coupons.length === 0" class="empty-tip">No coupons yet</p>
  </div>
</template>

<script setup>
  import { onMounted } from 'vue'
  import { useRouter } from 'vue-router'
  import { useEshopStore } from '@/apps/eshop/stores/eshop'

  const router = useRouter()
  const store = useEshopStore()

  function isExpired (c) {
    return new Date(c.expireAt).getTime() < Date.now()
  }
  function formatDate (iso) {
    return new Date(iso).toLocaleDateString('zh-CN')
  }

  onMounted(() => {
    store.initApp()
  })
</script>

<style scoped>
.coupons-page { min-height: 100vh; background: #f5f5f5; }
.cp-header { display: flex; align-items: center; gap: 10px; padding: 12px 14px; background: #fff; }
.back-btn { width: 32px; height: 32px; border-radius: 999px; background: #f0f0f0; border: none; font-size: 20px; cursor: pointer; }
.cp-header h2 { margin: 0; font-size: 1.1rem; }

.claim-section { padding: 12px; text-align: center; }
.claim-btn { padding: 12px 24px; background: linear-gradient(135deg, #ff6b6b, #ee5a24); color: #fff; border: none; border-radius: 999px; font-size: 0.95rem; font-weight: 600; cursor: pointer; }

.coupon-list { padding: 0 12px; }
.coupon-card { display: flex; background: #fff; border-radius: 12px; margin-bottom: 8px; overflow: hidden; border: 1px solid #ffe0d0; }
.coupon-used { opacity: 0.5; border-color: #e0e0e0; }
.coupon-left { flex: 1; padding: 16px; display: flex; flex-direction: column; justify-content: center; align-items: center; border-right: 1px dashed #ffe0d0; }
.coupon-value { font-size: 1.4rem; font-weight: 700; color: #ee5a24; }
.coupon-used .coupon-value { color: #999; }
.coupon-condition { font-size: 0.8rem; color: #999; margin-top: 4px; }
.coupon-right { padding: 16px; display: flex; flex-direction: column; justify-content: center; gap: 6px; }
.coupon-status { font-size: 0.85rem; font-weight: 600; }
.coupon-expire { font-size: 0.75rem; color: #999; }
.empty-tip { text-align: center; padding: 40px; color: #999; }
</style>
