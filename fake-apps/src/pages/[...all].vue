<template>
  <div class="not-found-page">
    <v-container class="fill-height" fluid>
      <v-row align="center" justify="center">
        <v-col class="text-center" cols="12">
          <div class="not-found-content">
            <h1 class="not-found-title">404</h1>
            <h2 class="not-found-subtitle">页面不存在</h2>
            <p class="not-found-text">您请求的页面不存在或已被移除。</p>
            <v-btn
              color="primary"
              size="large"
              variant="flat"
              @click="router.push('/')"
            >
              返回首页
            </v-btn>
          </div>
        </v-col>
      </v-row>
    </v-container>
  </div>
</template>

<script setup>
  import { useRouter } from 'vue-router'
  const router = useRouter()
</script>

<style scoped>
.not-found-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #f5f5f7;
}

.not-found-content {
  padding: 40px;
}

.not-found-title {
  font-size: 6rem;
  font-weight: 900;
  color: #1a237e;
  margin: 0;
  line-height: 1;
}

.not-found-subtitle {
  font-size: 1.5rem;
  color: #333;
  margin: 16px 0 8px;
}

.not-found-text {
  color: #666;
  font-size: 1rem;
  margin-bottom: 24px;
}
</style>
