<template>
  <section class="not-found-page">
    <div class="not-found-content">
      <h1>404</h1>
      <p>Page not found</p>
      <button class="primary" type="button" @click="router.push('/apps/eshop')">Back to Home</button>
    </div>
  </section>
</template>

<script setup>
  import { useRouter } from 'vue-router'
  const router = useRouter()
</script>

<style scoped>
.not-found-page {
  min-height: 80vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #f5f5f5;
}
.not-found-content {
  text-align: center;
}
.not-found-content h1 {
  font-size: 6rem;
  margin: 0;
  color: #ee5a24;
}
.not-found-content p {
  font-size: 1.4rem;
  color: #999;
  margin: 10px 0 24px;
}
button.primary {
  background: linear-gradient(135deg, #ff6b6b, #ee5a24);
  border: none;
  border-radius: 12px;
  padding: 10px 24px;
  cursor: pointer;
  font-size: 1rem;
  color: #fff;
  min-height: 44px;
}
</style>
