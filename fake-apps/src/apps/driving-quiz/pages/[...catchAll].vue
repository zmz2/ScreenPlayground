<template>
  <section class="not-found-page">
    <div class="not-found-content">
      <h1>404</h1>
      <p>Page not found</p>
      <button class="primary" type="button" @click="router.push('/apps/driving-quiz')">Back to Home</button>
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
  background: linear-gradient(180deg, #fffdf8 0%, #f6f9fc 100%);
}
.not-found-content {
  text-align: center;
}
.not-found-content h1 {
  font-size: 6rem;
  margin: 0;
  color: #156dd8;
}
.not-found-content p {
  font-size: 1.4rem;
  color: #5c748f;
  margin: 10px 0 24px;
}
button.primary {
  background: #156dd8;
  border-color: #156dd8;
  color: #ffffff;
  border: 1px solid #156dd8;
  border-radius: 10px;
  padding: 10px 24px;
  cursor: pointer;
  font-size: 1rem;
  min-height: 44px;
}
</style>
