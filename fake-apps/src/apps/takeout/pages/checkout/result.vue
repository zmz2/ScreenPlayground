<template>
  <div class="compat-page">
    <div class="compat-card">
      <h1>Redirecting to order tracking page...</h1>
      <p>Order submitted. You can now view delivery status and restaurant receipt directly.</p>
      <button type="button" @click="goTarget">Go Now</button>
    </div>
  </div>
</template>

<script setup>
  import { computed, onMounted } from 'vue'
  import { useRoute, useRouter } from 'vue-router'
  import { useTakeoutStore } from '@/apps/takeout/stores/takeout'

  const route = useRoute()
  const router = useRouter()
  const store = useTakeoutStore()

  const fallbackTarget = computed(() => {
    const queryOrderId = String(route.query.orderId || '')
    if (queryOrderId) return `/apps/takeout/order/${queryOrderId}`
    if (store.selectedOrderId) return `/apps/takeout/order/${store.selectedOrderId}`
    return '/apps/takeout'
  })

  onMounted(async () => {
    await store.startSession()
    goTarget()
  })

  function goTarget () {
    router.replace(fallbackTarget.value)
  }
</script>

<style scoped>
.compat-page {
  min-height: 100vh;
  display: grid;
  place-items: center;
  padding: 24px;
  background: #fff7f1;
}

.compat-card {
  max-width: 520px;
  border-radius: 26px;
  padding: 28px;
  background: white;
  border: 1px solid rgba(112, 61, 32, 0.12);
  box-shadow: 0 20px 48px rgba(121, 62, 37, 0.08);
  color: #2d170f;
}

button {
  margin-top: 16px;
  border: 0;
  border-radius: 999px;
  padding: 12px 18px;
  background: #d95f29;
  color: white;
  cursor: pointer;
}
</style>
