<template>
  <v-footer app class="px-3 py-2 app-footer" height="auto">
    <div class="footer-wrap text-caption">
      <div class="footer-bar">
        <div class="summary-line">
          <v-chip color="secondary" size="x-small" variant="tonal">内部工具</v-chip>
          <strong>{{ state.templateId || '未开始' }}</strong>
          <span class="text-medium-emphasis">App {{ state.app || '-' }}</span>
          <span class="text-medium-emphasis">步骤 {{ state.steps }}</span>
          <span class="text-medium-emphasis">评分 {{ state.reward.toFixed(2) }}</span>
          <v-chip v-if="state.done" color="success" size="x-small" variant="flat">完成</v-chip>
        </div>

        <div class="summary-actions">
          <v-btn
            :prepend-icon="expanded ? 'mdi-chevron-down' : 'mdi-chevron-up'"
            size="x-small"
            variant="text"
            @click="expanded = !expanded"
          >
            {{ expanded ? '收起' : '更多' }}
          </v-btn>
          <v-btn prepend-icon="mdi-cog" size="x-small" variant="text" @click="openSettings">工具</v-btn>
        </div>
      </div>

      <v-expand-transition>
        <v-card v-if="expanded" class="footer-panel" elevation="8">
          <div class="detail-row">
            <v-chip size="x-small" variant="outlined">角色 {{ roleLabel }}</v-chip>
            <v-chip size="x-small" variant="outlined">权限 {{ permissionLabel }}</v-chip>
            <v-chip size="x-small" variant="outlined">数据 {{ dataModeLabel }}</v-chip>
            <v-chip :color="syncChipColor" size="x-small" variant="outlined">同步 {{ syncLabel }}</v-chip>
            <v-btn prepend-icon="mdi-history" size="x-small" variant="text" @click="openActionLog">
              日志
            </v-btn>
          </div>

          <div class="detail-copy">
            <strong>当前说明</strong>
            <p>{{ state.instruction || '尚未触发内部任务。' }}</p>
          </div>
        </v-card>
      </v-expand-transition>
    </div>
  </v-footer>
</template>

<script setup>
  import { computed, ref } from 'vue'
  import { useRLStateStore } from '@/shared/stores/index.js'
  import { useSystemSettingsStore } from '@/shared/stores/systemSettings'

  const state = useRLStateStore()
  const system = useSystemSettingsStore()
  const expanded = ref(false)

  const roleLabelMap = {
    guest: '游客',
    user: '用户',
    manager: '管理者',
    admin: '管理员',
  }

  const permissionLabelMap = {
    readonly: '只读',
    edit: '可编辑',
    manage: '管理',
  }

  const roleLabel = computed(() => roleLabelMap[system.role] || system.role)
  const permissionLabel = computed(() => permissionLabelMap[system.permissionMode] || system.permissionMode)
  const dataModeLabel = computed(() => (system.dataMode === 'cloud' ? '在线' : '本地'))
  const syncLabel = computed(() => {
    if (system.syncStatus === 'syncing') return '同步中'
    if (system.syncStatus === 'success') return '成功'
    if (system.syncStatus === 'failed') return '失败'
    return '等待'
  })
  const syncChipColor = computed(() => {
    if (system.syncStatus === 'syncing') return 'info'
    if (system.syncStatus === 'success') return 'success'
    if (system.syncStatus === 'failed') return 'error'
    return 'grey'
  })

  function openSettings () {
    system.openSettings()
  }

  function openActionLog () {
    system.openActionLog()
  }
</script>

<style scoped>
.app-footer {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 40;
  border-top: 1px solid rgba(148, 163, 184, 0.16);
  background: rgba(255, 255, 255, 0.92);
  backdrop-filter: blur(10px);
  box-shadow: 0 -4px 18px rgba(15, 23, 42, 0.06);
}

.footer-wrap {
  width: 100%;
  position: relative;
}

.footer-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.summary-line {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  min-width: 0;
}

.summary-actions {
  display: flex;
  align-items: center;
  gap: 4px;
  flex-shrink: 0;
}

.footer-panel {
  position: absolute;
  right: 0;
  bottom: calc(100% + 8px);
  width: min(640px, calc(100vw - 1.5rem));
  border: 1px solid rgba(148, 163, 184, 0.24);
  background: rgba(255, 255, 255, 0.98);
  padding: 12px;
}

.detail-row {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.detail-copy {
  margin-top: 10px;
}

.detail-copy p {
  margin: 6px 0 0;
  color: rgba(15, 23, 42, 0.72);
}

@media (max-width: 959px) {
  .app-footer {
    padding-bottom: calc(0.5rem + env(safe-area-inset-bottom));
  }

  .footer-bar {
    align-items: flex-start;
    flex-direction: column;
  }

  .summary-actions {
    width: 100%;
    justify-content: space-between;
  }

  .footer-panel {
    left: 0;
    width: auto;
  }
}
</style>
