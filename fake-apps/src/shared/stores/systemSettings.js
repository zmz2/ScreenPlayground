import { defineStore } from 'pinia'
import { eventBus } from '@/shared/controller'

function sleep (ms) {
  return new Promise(resolve => setTimeout(resolve, ms))
}

function uid (prefix = 'action') {
  return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2)}`
}

const managerRoles = new Set(['manager', 'admin'])

let bridgeReady = false

export const useSystemSettingsStore = defineStore('system-settings', {
  state: () => ({
    identity: '游客',
    role: 'user',
    permissionMode: 'edit',
    dataMode: 'local',
    notificationsEnabled: true,
    notificationFrequency: 'normal',
    betaEnabled: false,
    syncStatus: 'idle',
    syncMessage: '等待同步',
    syncing: false,
    lastSyncAt: 0,
    settingsOpen: false,
    actionLogOpen: false,
    actionLogs: [],
    permissionBlockCount: 0,
    rollbackCount: 0,
  }),
  getters: {
    isReadOnly: state => state.permissionMode === 'readonly',
    lastSyncText (state) {
      if (!state.lastSyncAt) {
        return '尚未同步'
      }
      return new Date(state.lastSyncAt).toLocaleString('zh-CN', { hour12: false })
    },
  },
  actions: {
    setRole (role = 'user') {
      this.role = role
      eventBus.emit('system:settings_changed', { key: 'role', value: role })
    },
    setPermissionMode (mode = 'edit') {
      this.permissionMode = mode
      eventBus.emit('system:settings_changed', { key: 'permissionMode', value: mode })
    },
    setDataMode (mode = 'local') {
      this.dataMode = mode
      eventBus.emit('system:settings_changed', { key: 'dataMode', value: mode })
    },
    setNotificationsEnabled (value) {
      this.notificationsEnabled = !!value
      eventBus.emit('system:settings_changed', { key: 'notificationsEnabled', value: !!value })
    },
    setNotificationFrequency (value = 'normal') {
      this.notificationFrequency = value
      eventBus.emit('system:settings_changed', { key: 'notificationFrequency', value })
    },
    setBetaEnabled (value) {
      this.betaEnabled = !!value
      eventBus.emit('system:settings_changed', { key: 'betaEnabled', value: !!value })
    },
    openSettings () {
      this.settingsOpen = true
    },
    closeSettings () {
      this.settingsOpen = false
    },
    openActionLog () {
      this.actionLogOpen = true
    },
    closeActionLog () {
      this.actionLogOpen = false
    },
    clearActionLog () {
      this.actionLogs = []
    },
    pushAction (entry = {}) {
      const log = {
        id: uid('log'),
        ts: Date.now(),
        app: entry.app || 'system',
        action: entry.action || 'unknown',
        summary: entry.summary || '',
        status: entry.status || 'done',
        payload: entry.payload || {},
        rolledBack: false,
      }
      this.actionLogs = [log, ...this.actionLogs].slice(0, 120)
      return log
    },
    async runSync ({ app = 'system', action = 'manual_sync', run, payload = null } = {}) {
      this.syncing = true
      this.syncStatus = 'syncing'
      this.syncMessage = `正在同步 ${app}:${action}`
      eventBus.emit('system:sync_start', { app, action })
      const latency = 300 + Math.floor(Math.random() * 500)
      await sleep(latency)
      const shouldFail = this.dataMode === 'cloud' && Math.random() < 0.08
      if (shouldFail) {
        this.syncing = false
        this.syncStatus = 'failed'
        this.syncMessage = `同步失败（${app}:${action}）`
        eventBus.emit('system:sync_failed', { app, action, latency })
        this.pushAction({
          app,
          action,
          status: 'failed',
          summary: '模拟云端同步失败',
          payload: payload || {},
        })
        return { ok: false, reason: 'sync_failed' }
      }
      let result
      try {
        result = typeof run === 'function' ? await run() : undefined
      } catch (error) {
        this.syncing = false
        this.syncStatus = 'failed'
        this.syncMessage = `执行失败（${app}:${action}）`
        eventBus.emit('system:sync_failed', { app, action, latency, error: String(error) })
        this.pushAction({
          app,
          action,
          status: 'failed',
          summary: '动作执行失败',
          payload: { error: String(error) },
        })
        return { ok: false, reason: 'action_failed', error }
      }
      this.syncing = false
      this.syncStatus = 'success'
      this.syncMessage = `同步成功（${app}:${action}）`
      this.lastSyncAt = Date.now()
      eventBus.emit('system:sync_success', { app, action, latency })
      this.pushAction({
        app,
        action,
        status: 'done',
        summary: '同步并执行成功',
        payload: payload || {},
      })
      return { ok: true, result }
    },
    async manualSync () {
      return this.runSync({
        app: 'system',
        action: 'manual_refresh',
      })
    },
    rollbackAction (logId = '') {
      const target = this.actionLogs.find(item => item.id === logId)
      if (!target || target.rolledBack) {
        return false
      }
      target.rolledBack = true
      target.status = 'rolled_back'
      target.summary = target.summary
        ? `${target.summary}（已做日志回滚标记）`
        : '已做日志回滚标记'
      this.rollbackCount += 1
      eventBus.emit('system:action_rollback', {
        app: target.app,
        action: target.action,
        logId,
      })
      return true
    },
    attachEventBridge () {
      if (bridgeReady) {
        return
      }
      bridgeReady = true
      eventBus.on('*', (name, payload) => {
        const eventName = String(name || '')
        if (!eventName || eventName.startsWith('system:')) {
          return
        }
        if (eventName === 'controller:collect' || eventName === 'task:collected') {
          return
        }
        if (!eventName.startsWith('apps:')) {
          return
        }
        const [namespace, app] = eventName.split(':')
        if (namespace !== 'apps' || !app) {
          return
        }
        this.pushAction({
          app,
          action: eventName,
          summary: '收到业务动作事件',
          payload,
        })
        if (!this.syncing) {
          void this.runSync({ app, action: eventName, payload })
        }
      })
    },
    checkPermission (app = 'system', action = 'unknown', options = {}) {
      if (this.permissionMode === 'readonly') {
        this.permissionBlockCount += 1
        this.pushAction({
          app,
          action,
          status: 'blocked',
          summary: '只读模式阻止本次操作',
          payload: options,
        })
        eventBus.emit('system:permission_blocked', {
          app,
          action,
          reason: 'readonly',
        })
        return { ok: false, reason: 'readonly' }
      }
      if (options.requireManager && !managerRoles.has(this.role)) {
        this.permissionBlockCount += 1
        this.pushAction({
          app,
          action,
          status: 'blocked',
          summary: '当前角色无管理权限',
          payload: options,
        })
        eventBus.emit('system:permission_blocked', {
          app,
          action,
          reason: 'insufficient_role',
        })
        return { ok: false, reason: 'insufficient_role' }
      }
      return { ok: true }
    },
  },
})
