<template>
  <section class="redirect-page">
    <div class="redirect-box">
      <p>&#8592;</p>
      <strong>This feature has been moved to the merchant dashboard home page</strong>
      <p>After-sales review, receipt confirmation, refund payment and other operations should be completed on the home page.</p>
      <button @click="router.push('/apps/returns-center')">Back to Home</button>
    </div>
  </section>
</template>

<script setup>
  import { onMounted } from 'vue'
  import { useRouter } from 'vue-router'
  import { useReturnsCenterStore } from '@/apps/returns-center/stores/returnsCenter'

  const router = useRouter()
  const store = useReturnsCenterStore()

  onMounted(async () => {
    if (!store.sessionActive) {
      await store.startSession()
    }
  })
</script>

<style scoped>
.redirect-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(180deg, #f8fafc 0%, #edf3f8 100%);
}
.redirect-box {
  text-align: center;
  padding: 40px;
  border-radius: 20px;
  background: rgba(255, 255, 255, 0.92);
  border: 1px solid rgba(23, 50, 75, 0.12);
  box-shadow: 0 16px 36px rgba(23, 50, 75, 0.07);
  max-width: 400px;
}
.redirect-box p:first-child {
  font-size: 32px;
  margin-bottom: 8px;
}
.redirect-box strong {
  display: block;
  font-size: 16px;
  margin-bottom: 8px;
}
.redirect-box p:last-of-type {
  color: #6b8092;
  font-size: 13px;
  margin-bottom: 16px;
}
.redirect-box button {
  padding: 10px 20px;
  border-radius: 10px;
  border: none;
  background: linear-gradient(135deg, #2a6fd2, #4da2f0);
  color: #fff;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
}
</style>
