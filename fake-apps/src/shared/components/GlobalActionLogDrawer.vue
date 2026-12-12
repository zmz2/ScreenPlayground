<template>
  <v-navigation-drawer
    v-model="store.actionLogOpen"
    location="right"
    temporary
    width="460"
  >
    <v-card class="h-100 d-flex flex-column" flat>
      <v-card-title class="d-flex align-center justify-space-between">
        <span>最近事件记录</span>
        <div class="d-flex align-center ga-1">
          <v-btn
            :disabled="store.actionLogs.length === 0"
            prepend-icon="mdi-delete-outline"
            size="small"
            variant="text"
            @click="store.clearActionLog"
          >
            清空
          </v-btn>
          <v-btn icon="mdi-close" variant="text" @click="store.closeActionLog" />
        </div>
      </v-card-title>
      <v-divider />
      <v-card-text class="flex-grow-1 overflow-y-auto pa-0">
        <v-list lines="two">
          <v-list-item
            v-for="item in store.actionLogs"
            :key="item.id"
            class="py-2"
          >
            <template #prepend>
              <v-avatar color="blue-grey-lighten-4" size="28">
                <span class="text-caption">{{ item.app.slice(0, 2).toUpperCase() }}</span>
              </v-avatar>
            </template>
            <v-list-item-title class="d-flex align-center ga-2">
              <span>{{ item.action }}</span>
              <v-chip :color="statusColor(item.status)" size="x-small" variant="flat">
                {{ statusText(item.status) }}
              </v-chip>
              <v-chip
                v-if="item.rolledBack"
                color="amber-darken-2"
                size="x-small"
                variant="flat"
              >
                已标记回滚
              </v-chip>
            </v-list-item-title>
            <v-list-item-subtitle class="mt-1">
              <div>{{ item.summary || '无摘要' }}</div>
              <div class="text-caption mt-1">{{ formatTime(item.ts) }}</div>
              <div class="mt-2">
                <v-btn
                  :disabled="item.rolledBack || item.status === 'failed'"
                  prepend-icon="mdi-undo"
                  size="small"
                  variant="text"
                  @click="store.rollbackAction(item.id)"
                >
                  标记已处理
                </v-btn>
              </div>
            </v-list-item-subtitle>
          </v-list-item>
          <v-list-item v-if="store.actionLogs.length === 0">
            <v-list-item-title>暂时没有记录</v-list-item-title>
            <v-list-item-subtitle>发生新的业务动作后会自动补充到这里。</v-list-item-subtitle>
          </v-list-item>
        </v-list>
      </v-card-text>
      <v-divider />
      <v-card-actions class="px-4 py-3">
        <v-btn
          :disabled="store.actionLogs.length === 0"
          prepend-icon="mdi-delete-outline"
          variant="text"
          @click="store.clearActionLog"
        >
          清空
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-navigation-drawer>
</template>

<script setup>
  import { useSystemSettingsStore } from '@/shared/stores/systemSettings'

  const store = useSystemSettingsStore()

  function statusColor (status = '') {
    if (status === 'done') return 'success'
    if (status === 'failed') return 'error'
    if (status === 'blocked') return 'warning'
    if (status === 'rolled_back') return 'amber-darken-2'
    return 'grey'
  }

  function statusText (status = '') {
    if (status === 'done') return '成功'
    if (status === 'failed') return '失败'
    if (status === 'blocked') return '已阻断'
    if (status === 'rolled_back') return '已回滚'
    return '未知'
  }

  function formatTime (ts = 0) {
    if (!ts) return '--'
    return new Date(ts).toLocaleString('zh-CN', { hour12: false })
  }
</script>
