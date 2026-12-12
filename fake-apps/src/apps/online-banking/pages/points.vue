<template>
  <div class="points-page">
    <div class="page-title">Rewards Mall</div>
    <div class="points-header">
      <v-icon color="warning" icon="mdi-star" size="large" />
      <div class="points-info">
        <div class="points-label">Profile Points</div>
        <div class="points-value">{{ store.user.points }}</div>
        <div class="points-hint">Every 100 CNY Earn 1 Points</div>
      </div>
    </div>

    <div class="section">
      <div class="section-title">Redeem Items</div>
      <v-card v-for="item in store.rewardCatalog" :key="item.id" class="product-card mb-2" :data-testid="`bank-reward-${item.id}`" variant="outlined">
        <v-card-text class="d-flex align-center">
          <v-icon class="mr-3" :color="item.color" :icon="item.icon" size="36" />
          <div class="flex-1">
            <div class="product-name">{{ item.name }}</div>
            <div class="text-caption">{{ item.desc }}</div>
          </div>
          <div class="text-right">
            <div class="product-cost">{{ item.points }}Points</div>
            <v-btn
              color="primary"
              :disabled="store.user.points < item.points"
              size="small"
              variant="tonal"
              @click="handleRedeem(item)"
            >Redeem</v-btn>
          </div>
        </v-card-text>
      </v-card>
    </div>

    <div v-if="store.coupons.length > 0" class="section">
      <div class="section-title">Profile Discount Coupon</div>
      <v-card v-for="(c,i) in store.coupons" :key="i" class="coupon-card mb-2" variant="outlined">
        <v-card-text class="d-flex align-center">
          <v-icon class="mr-3" color="orange" icon="mdi-ticket-percent" size="36" />
          <div class="flex-1">
            <div class="coupon-name">{{ c.type }} Coupon</div>
            <div class="text-caption">Min. spend {{ c.minSpend }} Available</div>
          </div>
          <div class="coupon-value">-￥{{ c.value }}</div>
        </v-card-text>
      </v-card>
    </div>

    <v-snackbar v-model="store.toast.show" color="success" timeout="2500" top>{{ store.toast.message }}</v-snackbar>
    <BottomNav />
  </div>
</template>
<script setup>
  import { onMounted } from 'vue'
  import BottomNav from '@/apps/online-banking/components/BottomNav.vue'
  import { useBankingStore } from '@/apps/online-banking/stores/banking'
  const store = useBankingStore()
  function handleRedeem (item) {
    store.redeemCatalogReward(item.id)
  }
  onMounted(() => {
    store.navigateToPoints()
  })
</script>
<style scoped>
.points-page { padding: 16px 16px 80px; max-width: 600px; margin: 0 auto; }
.page-title { font-size: 20px; font-weight: 700; margin-bottom: 16px; }
.points-header { display: flex; align-items: center; gap: 16px; padding: 20px; background: linear-gradient(135deg, #ff8f00, #f57c00); border-radius: 12px; color: #fff; margin-bottom: 16px; }
.points-label { font-size: 12px; opacity: 0.8; }
.points-value { font-size: 28px; font-weight: 700; }
.points-hint { font-size: 11px; opacity: 0.7; }
.section { margin-bottom: 16px; }
.section-title { font-size: 14px; font-weight: 600; margin-bottom: 8px; color: #666; }
.product-card { border-radius: 12px; }
.product-name { font-weight: 600; }
.product-cost { font-size: 14px; color: #ff8f00; font-weight: 600; }
.coupon-card { border-radius: 12px; border-color: #ff8f00 !important; }
.coupon-name { font-weight: 600; }
.coupon-value { font-size: 18px; font-weight: 700; color: #ff8f00; }
.flex-1 { flex: 1; }
</style>
