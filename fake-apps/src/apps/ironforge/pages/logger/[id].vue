<template>
  <section class="redirect-page">
    <p>Entering training log page...</p>
  </section>
</template>

<script setup>
  const route = useRoute()
  const router = useRouter()

  onMounted(() => {
    const id = String(route.params.id || '')
    if (!id) {
      router.replace('/apps/ironforge')
      return
    }
    router.replace(`/apps/ironforge/delivery/${id}`)
  })
</script>

<style scoped>
.redirect-page {
  min-height: calc(100vh - 24px);
  display: grid;
  place-items: center;
  font-family: 'Segoe UI', 'PingFang SC', 'Microsoft YaHei', sans-serif;
  background: #080c14;
  color: #f0f4ff;
}

.redirect-page p {
  margin: 0;
  background: linear-gradient(145deg, #0d1520 0%, #080c14 100%);
  border: 1px solid rgba(61, 123, 191, 0.3);
  box-shadow: 0 4px 24px rgba(0, 0, 0, 0.5);
  padding: 14px 18px;
  font-size: 14px;
  border-radius: 12px;
  color: #ffb380;
}
</style>
