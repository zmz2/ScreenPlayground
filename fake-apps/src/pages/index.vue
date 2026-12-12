<template>
  <v-container class="py-8">
    <v-row align="center" class="mb-6" justify="space-between">
      <div>
        <h1 class="text-h4 font-weight-bold mb-2">选择一个场景开始</h1>
        <p class="text-body-1 text-medium-emphasis">
          先按你要处理的事情进入页面，不需要先理解整套仓库结构。
        </p>
      </div>
    </v-row>

    <v-row dense>
      <v-col
        v-for="app in apps"
        :key="app.id"
        cols="12"
        lg="4"
        md="6"
      >
        <v-card class="pa-4" elevation="2">
          <v-icon
            v-if="app.icon"
            class="text-primary mb-3"
            :icon="app.icon"
            size="36"
          />
          <h2 class="text-h5 mb-2">{{ app.name }}</h2>
          <p class="text-body-2 text-medium-emphasis mb-4">
            {{ app.description }}
          </p>

          <v-btn
            block
            color="primary"
            :to="app.entryPath"
          >
            进入应用
          </v-btn>
        </v-card>
      </v-col>
    </v-row>
  </v-container>
</template>

<script setup>
  import { appsRegistry } from '@/apps/registry'

  const apps = appsRegistry
</script>

<style scoped>
.merchant-grid {
  display: grid;
  gap: 16px;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
}
</style>
