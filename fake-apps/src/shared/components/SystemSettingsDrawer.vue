<template>
  <v-navigation-drawer
    v-model="store.settingsOpen"
    location="right"
    temporary
    width="380"
  >
    <v-card class="h-100 d-flex flex-column" flat>
      <v-card-title class="d-flex align-center justify-space-between">
        <span>内部演示设置</span>
        <div class="d-flex align-center ga-1">
          <v-btn
            :loading="store.syncing"
            prepend-icon="mdi-sync"
            size="small"
            variant="text"
            @click="store.manualSync"
          >
            刷新状态
          </v-btn>
          <v-btn
            prepend-icon="mdi-history"
            size="small"
            variant="text"
            @click="openActionLog"
          >
            事件记录
          </v-btn>
          <v-btn icon="mdi-close" variant="text" @click="store.closeSettings" />
        </div>
      </v-card-title>
      <v-divider />
      <v-card-text class="flex-grow-1 overflow-y-auto">
        <v-alert
          class="mb-4"
          density="comfortable"
          type="info"
          variant="tonal"
        >
          这部分仅用于内部演示与调试，不会在客户视图中默认展示。
        </v-alert>

        <v-text-field
          v-model="identity"
          density="compact"
          hint="例如：游客 / 普通用户 / 管理员"
          label="显示身份"
          persistent-hint
          variant="outlined"
        />

        <v-select
          v-model="role"
          class="mt-3"
          density="compact"
          :items="roleOptions"
          label="角色"
          variant="outlined"
        />

        <v-select
          v-model="permissionMode"
          class="mt-3"
          density="compact"
          :items="permissionOptions"
          label="访问权限"
          variant="outlined"
        />

        <v-select
          v-model="dataMode"
          class="mt-3"
          density="compact"
          :items="dataModeOptions"
          label="数据来源"
          variant="outlined"
        />

        <v-switch
          v-model="notificationsEnabled"
          class="mt-1"
          color="primary"
          inset
          label="开启通知提醒"
        />

        <v-select
          v-model="notificationFrequency"
          class="mt-1"
          density="compact"
          :disabled="!notificationsEnabled"
          :items="frequencyOptions"
          label="通知频率"
          variant="outlined"
        />

        <v-switch
          v-model="betaEnabled"
          class="mt-1"
          color="deep-orange"
          inset
          label="启用试验功能"
        />

        <v-alert
          class="mt-4"
          density="comfortable"
          :type="syncAlertType"
          variant="tonal"
        >
          <div class="d-flex flex-column ga-1">
            <span>连接状态：{{ store.syncMessage }}</span>
            <span class="text-caption">最近刷新：{{ store.lastSyncText }}</span>
          </div>
        </v-alert>
      </v-card-text>
      <v-divider />
      <v-card-actions class="px-4 py-3">
        <v-btn
          color="primary"
          :loading="store.syncing"
          prepend-icon="mdi-sync"
          variant="flat"
          @click="store.manualSync"
        >
          刷新状态
        </v-btn>
        <v-spacer />
        <v-btn
          prepend-icon="mdi-history"
          variant="text"
          @click="openActionLog"
        >
          事件记录
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-navigation-drawer>
</template>

<script setup>
  import { computed } from 'vue'
  import { useSystemSettingsStore } from '@/shared/stores/systemSettings'

  const store = useSystemSettingsStore()

  const roleOptions = [
    { title: '游客', value: 'guest' },
    { title: '普通用户', value: 'user' },
    { title: '管理者', value: 'manager' },
    { title: '管理员', value: 'admin' },
  ]

  const permissionOptions = [
    { title: '只读', value: 'readonly' },
    { title: '可编辑', value: 'edit' },
    { title: '管理权限', value: 'manage' },
  ]

  const dataModeOptions = [
    { title: '本地缓存', value: 'local' },
    { title: '在线数据', value: 'cloud' },
  ]

  const frequencyOptions = [
    { title: '低频', value: 'low' },
    { title: '标准', value: 'normal' },
    { title: '高频', value: 'high' },
  ]

  const identity = computed({
    get: () => store.identity,
    set: value => {
      store.identity = String(value || '').trim() || '游客'
    },
  })

  const role = computed({
    get: () => store.role,
    set: value => store.setRole(value),
  })

  const permissionMode = computed({
    get: () => store.permissionMode,
    set: value => store.setPermissionMode(value),
  })

  const dataMode = computed({
    get: () => store.dataMode,
    set: value => store.setDataMode(value),
  })

  const notificationsEnabled = computed({
    get: () => store.notificationsEnabled,
    set: value => store.setNotificationsEnabled(value),
  })

  const notificationFrequency = computed({
    get: () => store.notificationFrequency,
    set: value => store.setNotificationFrequency(value),
  })

  const betaEnabled = computed({
    get: () => store.betaEnabled,
    set: value => store.setBetaEnabled(value),
  })

  const syncAlertType = computed(() => {
    if (store.syncStatus === 'failed') return 'error'
    if (store.syncStatus === 'syncing') return 'info'
    if (store.syncStatus === 'success') return 'success'
    return 'warning'
  })

  function openActionLog () {
    store.closeSettings()
    store.openActionLog()
  }
</script>
