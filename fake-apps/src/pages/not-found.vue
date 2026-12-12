<template>
  <v-main class="not-found-page">
    <v-container class="fill-height" fluid>
      <v-row align="center" justify="center">
        <v-col class="text-center" cols="12" md="6" sm="8">
          <v-icon class="mb-4" color="primary" size="120">mdi-alert-circle-outline</v-icon>
          <h1 class="text-h3 font-weight-bold mb-4">404</h1>
          <p class="text-h6 mb-2">页面不存在</p>
          <p class="text-body-1 text-medium-emphasis mb-6">您访问的页面不存在或已被移除</p>
          <v-btn color="primary" size="large" @click="router.push('/')">返回首页</v-btn>
        </v-col>
      </v-row>
    </v-container>
  </v-main>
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
}
</style>
