<template>
  <div class="sync-status-bar">
    <v-alert
      border="start"
      class="px-4"
      density="compact"
      rounded="0"
      :type="alertType"
      variant="tonal"
    >
      <div class="d-flex align-center flex-wrap ga-3">
        <strong>系统状态</strong>
        <v-chip size="x-small" variant="flat">模式：{{ dataModeLabel }}</v-chip>
        <v-chip :color="chipColor" size="x-small" variant="flat">同步：{{ syncLabel }}</v-chip>
        <span class="text-caption">上次同步：{{ store.lastSyncText }}</span>
        <v-chip
          v-if="store.isReadOnly"
          color="warning"
          size="x-small"
          variant="flat"
        >
          只读模式
        </v-chip>
        <v-spacer />
        <v-btn
          :loading="store.syncing"
          prepend-icon="mdi-sync"
          size="small"
          variant="text"
          @click="store.manualSync"
        >
          立即同步
        </v-btn>
      </div>
    </v-alert>
  </div>
</template>

<script setup>
  import { computed } from 'vue'
  import { useSystemSettingsStore } from '@/shared/stores/systemSettings'

  const store = useSystemSettingsStore()

  const dataModeLabel = computed(() => (store.dataMode === 'cloud' ? '模拟云端' : '本地数据'))

  const syncLabel = computed(() => {
    if (store.syncStatus === 'syncing') return '同步中'
    if (store.syncStatus === 'success') return '成功'
    if (store.syncStatus === 'failed') return '失败'
    return '等待中'
  })

  const chipColor = computed(() => {
    if (store.syncStatus === 'syncing') return 'info'
    if (store.syncStatus === 'success') return 'success'
    if (store.syncStatus === 'failed') return 'error'
    return 'grey'
  })

  const alertType = computed(() => {
    if (store.syncStatus === 'failed') return 'error'
    if (store.syncStatus === 'syncing') return 'info'
    if (store.syncStatus === 'success') return 'success'
    return 'warning'
  })
</script>

<style scoped>
.sync-status-bar {
  position: sticky;
  top: 0;
  z-index: 20;
}
</style>
