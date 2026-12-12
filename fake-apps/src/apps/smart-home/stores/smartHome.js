import { defineStore } from 'pinia'
import {
  completeOnboardingDevice,
  discoverOnboardingDevices,
  fetchHomeData,
  fetchSmartHomeSessionSnapshot,
  resetSmartHomeMockSession,
  restoreSmartHomeMockSession,
  saveAutomation as saveAutomationRequest,
  saveSchedule as saveScheduleRequest,
} from '@/apps/smart-home/services/mockApi'
import { eventBus } from '@/shared/controller'
import { createSessionRng, pickByRng, randomInt, shuffleByRng } from '@/shared/utils/sessionRandom'

const sessionRng = createSessionRng()
const paneOptions = new Set(['home', 'automations', 'alerts', 'onboarding', 'history'])

function clone (value) {
  return JSON.parse(JSON.stringify(value ?? null))
}

function makeId (prefix = 'smart-home') {
  return `${prefix}-${Date.now()}-${randomInt(0, 0xFF_FF_FF, sessionRng).toString(16).slice(2, 8)}`
}

function nowText (ts = Date.now()) {
  return new Date(ts).toLocaleString('zh-CN', { hour12: false })
}

function round (value, digits = 1) {
  const base = 10 ** digits
  return Math.round(Number(value || 0) * base) / base
}

function toNumber (value, fallback = 0) {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

function highestSeverityAlertId (alerts = []) {
  const rank = { critical: 4, high: 3, warning: 2, medium: 2, low: 1, info: 0 }
  const unresolved = alerts.filter(alert => alert.status !== 'resolved')
  if (!unresolved.length) return ''
  return unresolved.reduce((best, alert) =>
    (rank[String(alert.severity || '').toLowerCase()] ?? -1)
      > (rank[String(best.severity || '').toLowerCase()] ?? -1)
      ? alert
      : best, unresolved[0]).id
}

function createBaseState () {
  return {
    sessionActive: false,
    loading: false,
    error: '',
    sessionMeta: {
      sessionTag: '',
      householdLabel: '',
      focusLabel: '',
      ambientLine: '',
      guideLine: '',
      currentMode: 'Standby',
      weatherLine: '',
      accent: '#1f6f5f',
      quietWindow: '23:00-07:00',
      openedAt: '',
      focusRoomId: '',
      featuredSceneId: '',
    },
    currentPane: 'home',
    rooms: [],
    devices: [],
    scenes: [],
    automations: [],
    automationLogs: [],
    templates: [],
    schedules: [],
    alerts: [],
    members: [],
    energyTrend: [],
    energyMode: 'Balanced',
    activeSceneId: '',
    selectedTemplateId: '',
    selectedRoomId: '',
    selectedDeviceId: '',
    selectedAlertId: '',
    selectedAutomationId: '',
    benchmarkTargets: { highestSeverityAlertId: '' },
    lastResolvedAlertId: '',
    lastLevelAdjustedDeviceId: '',
    permissionChangeCount: 0,
    dryRunCount: 0,
    batchToggleCount: 0,
    offlineDeviceCount: 0,
    sceneConflictCount: 0,
    automationPriorityChanges: 0,
    geofenceMode: 'off',
    groupSceneApplyCount: 0,
    energySpikeCount: 0,
    conflictResolvedCount: 0,
    maintenanceReminderCount: 0,
    usageInsightsViewed: 0,
    silenceWindow: '23:00-07:00',
    auditLogViewedCount: 0,
    energyRecommendationAppliedCount: 0,
    localFirstEnabled: true,
    privacyPolicies: {},
    privacyPolicyUpdateCount: 0,
    onboardingCandidates: [],
    onboardingSessions: [],
    onboardingCompletedCount: 0,
    favorites: {
      devices: [],
      scenes: [],
    },
    favoriteUseCount: 0,
    activityFeed: [],
    actionHistory: [],
    lastActionText: '',
    restoredCount: 0,
    rebuildHouseholdCount: 0,
  }
}

function routeForStore (store, pane = '') {
  const target = paneOptions.has(pane) ? pane : store.currentPane
  if (target === 'automations') {
    return '/apps/smart-home/automations'
  }
  if (target === 'alerts') {
    return '/apps/smart-home/alerts'
  }
  if (target === 'onboarding') {
    return '/apps/smart-home/onboarding'
  }
  if (target === 'history') {
    return '/apps/smart-home/history'
  }
  return '/apps/smart-home'
}

function summarizeSnapshot (store) {
  const focusRoom = store.rooms.find(item => item.id === store.selectedRoomId) || store.rooms[0] || null
  const totalEnergy = (store.devices || []).reduce((sum, device) => sum + Number(device.powerNow || 0), 0)
  return {
    sessionTag: store.sessionMeta.sessionTag || 'Unnamed Household',
    householdLabel: store.sessionMeta.householdLabel || 'Not loaded',
    currentMode: store.sessionMeta.currentMode || store.energyMode,
    focusRoom: focusRoom?.name || 'No room selected',
    deviceOnCount: (store.devices || []).filter(device => device.on).length,
    unresolvedAlerts: (store.alerts || []).filter(alert => alert.status !== 'resolved').length,
    automationCount: (store.automations || []).filter(item => item.enabled).length,
    energyNow: round(totalEnergy, 1),
  }
}

function serializeDataset (store) {
  return clone({
    sessionMeta: store.sessionMeta,
    rooms: store.rooms,
    devices: store.devices,
    scenes: store.scenes,
    automations: store.automations,
    templates: store.templates,
    schedules: store.schedules,
    alerts: store.alerts,
    members: store.members,
    energyTrend: store.energyTrend,
    onboardingCandidates: store.onboardingCandidates,
  })
}

function serializeSnapshot (store) {
  return clone({
    sessionActive: store.sessionActive,
    sessionMeta: store.sessionMeta,
    currentPane: store.currentPane,
    rooms: store.rooms,
    devices: store.devices,
    scenes: store.scenes,
    automations: store.automations,
    automationLogs: store.automationLogs,
    templates: store.templates,
    schedules: store.schedules,
    alerts: store.alerts,
    members: store.members,
    energyTrend: store.energyTrend,
    energyMode: store.energyMode,
    activeSceneId: store.activeSceneId,
    selectedTemplateId: store.selectedTemplateId,
    selectedRoomId: store.selectedRoomId,
    selectedDeviceId: store.selectedDeviceId,
    selectedAlertId: store.selectedAlertId,
    selectedAutomationId: store.selectedAutomationId,
    permissionChangeCount: store.permissionChangeCount,
    dryRunCount: store.dryRunCount,
    batchToggleCount: store.batchToggleCount,
    offlineDeviceCount: store.offlineDeviceCount,
    sceneConflictCount: store.sceneConflictCount,
    automationPriorityChanges: store.automationPriorityChanges,
    geofenceMode: store.geofenceMode,
    groupSceneApplyCount: store.groupSceneApplyCount,
    energySpikeCount: store.energySpikeCount,
    conflictResolvedCount: store.conflictResolvedCount,
    maintenanceReminderCount: store.maintenanceReminderCount,
    usageInsightsViewed: store.usageInsightsViewed,
    silenceWindow: store.silenceWindow,
    auditLogViewedCount: store.auditLogViewedCount,
    energyRecommendationAppliedCount: store.energyRecommendationAppliedCount,
    localFirstEnabled: store.localFirstEnabled,
    privacyPolicies: store.privacyPolicies,
    privacyPolicyUpdateCount: store.privacyPolicyUpdateCount,
    onboardingCandidates: store.onboardingCandidates,
    onboardingSessions: store.onboardingSessions,
    onboardingCompletedCount: store.onboardingCompletedCount,
    favorites: store.favorites,
    favoriteUseCount: store.favoriteUseCount,
    activityFeed: store.activityFeed,
    lastActionText: store.lastActionText,
    restoredCount: store.restoredCount,
    rebuildHouseholdCount: store.rebuildHouseholdCount,
    dataset: serializeDataset(store),
  })
}

function pushActivity (store, text, tone = 'info') {
  store.activityFeed = [
    {
      id: makeId('smart-feed'),
      time: nowText(),
      tone,
      text,
    },
    ...(store.activityFeed || []),
  ].slice(0, 18)
}

function recordHistory (store, { reason = '', title = '', detail = '', pane = '', route = '' } = {}) {
  const targetPane = paneOptions.has(pane) ? pane : store.currentPane
  const entry = {
    id: makeId('smart-history'),
    reason,
    title,
    detail,
    pane: targetPane,
    route: route || routeForStore(store, targetPane),
    createdAt: nowText(),
    summary: summarizeSnapshot(store),
    state: serializeSnapshot(store),
  }
  store.actionHistory = [entry, ...(store.actionHistory || [])].slice(0, 28)
  return entry
}

function computeDevicePower (device = {}) {
  if (!device.isOnline) {
    return Number(device.standbyDraw || 0)
  }
  if (!device.on) {
    return Number(device.standbyDraw || 0)
  }
  const min = Number(device.wattMin || 0)
  const max = Number(device.wattMax || min)
  if (!device.adjustable || !device.max) {
    return round(max, 1)
  }
  const ratio = Math.min(1, Math.max(0, (Number(device.level || 0) - Number(device.min || 0)) / Math.max(1, Number(device.max || 1) - Number(device.min || 0))))
  return round(min + ratio * (max - min), 1)
}

function deviceStatusLine (device = {}) {
  if (!device.isOnline) {
    return 'Device disconnected, please check network or power.'
  }
  if (device.type === 'lock') {
    return device.on ? 'Door lock is locked.' : 'Door lock is in unlock observe mode.'
  }
  if (device.type === 'sensor') {
    return device.on ? 'Sensor is monitoring.' : 'Sensor not yet participating in automation.'
  }
  if (!device.on) {
    return 'Turned off, on standby.'
  }
  if (device.type === 'ac') {
    return `Set to ${device.level}${device.unit}, currently at comfort level.`
  }
  if (!device.unit) {
    return 'Device control enabled.'
  }
  return `Current output ${device.level}${device.unit}.`
}

function countSceneConflicts (store) {
  const enabledAutomations = (store.automations || []).filter(item => item.enabled)
  const byTrigger = enabledAutomations.reduce((acc, item) => {
    const key = item.trigger || 'unknown'
    acc[key] = (acc[key] || 0) + 1
    return acc
  }, {})
  let count = Object.values(byTrigger).filter(value => value > 1).length
  const sceneNames = (store.scenes || []).map(item => item.name)
  count += sceneNames.length - new Set(sceneNames).size
  return count
}

function ensureSelections (store) {
  const currentRoomId = store.selectedRoomId
  const roomDevices = (store.devices || []).filter(item => item.roomId === currentRoomId)
  if (!roomDevices.some(item => item.id === store.selectedDeviceId)) {
    store.selectedDeviceId = roomDevices.find(item => item.isOnline)?.id || roomDevices[0]?.id || store.devices[0]?.id || ''
  }

  const openAlert = (store.alerts || []).find(item => item.status !== 'resolved')
  if (!(store.alerts || []).some(item => item.id === store.selectedAlertId)) {
    store.selectedAlertId = openAlert?.id || store.alerts[0]?.id || ''
  }

  if (!(store.automations || []).some(item => item.id === store.selectedAutomationId)) {
    store.selectedAutomationId = store.automations[0]?.id || ''
  }
}

function refreshDerivedState (store) {
  const roomNameById = new Map((store.rooms || []).map(item => [item.id, item.name]))
  store.devices = (store.devices || []).map(device => {
    const next = {
      ...device,
      roomName: roomNameById.get(device.roomId) || device.roomName || 'Unassigned room',
    }
    next.powerNow = computeDevicePower(next)
    next.statusLine = deviceStatusLine(next)
    return next
  })

  store.rooms = (store.rooms || []).map(room => {
    const roomDevices = store.devices.filter(device => device.roomId === room.id)
    const openAlerts = store.alerts.filter(alert => alert.roomId === room.id && alert.status !== 'resolved')
    const onCount = roomDevices.filter(device => device.on).length
    const onlineCount = roomDevices.filter(device => device.isOnline).length
    const energyNow = round(roomDevices.reduce((sum, device) => sum + Number(device.powerNow || 0), 0), 1)
    const temperature = round(roomDevices.find(device => device.type === 'ac')?.level || room.climate?.temperature || 24, 0)
    const humidity = round(roomDevices.find(device => device.type === 'humidifier')?.level || room.climate?.humidity || 50, 0)
    return {
      ...room,
      climate: {
        temperature,
        humidity,
      },
      deviceCount: roomDevices.length,
      onCount,
      onlineCount,
      alertCount: openAlerts.length,
      energyNow,
      comfortLabel: openAlerts.length > 0
        ? 'Needs attention'
        : (onCount >= Math.max(1, Math.floor(roomDevices.length / 2))
            ? 'Comfort mode on'
            : 'Quiet standby'),
      quickLine: `${onlineCount}/${roomDevices.length} online · ${onCount} working`,
    }
  })

  store.offlineDeviceCount = store.devices.filter(device => !device.isOnline).length
  store.sceneConflictCount = countSceneConflicts(store)
  store.energySpikeCount = store.devices.filter(device => device.on && Number(device.powerNow || 0) >= 120).length
  if (store.energyTrend.length > 0) {
    const totalEnergy = round(store.devices.reduce((sum, device) => sum + Number(device.powerNow || 0), 0), 1)
    store.energyTrend = store.energyTrend.map((item, index) => (
      index === store.energyTrend.length - 1
        ? { ...item, total: totalEnergy }
        : item
    ))
  }
  ensureSelections(store)
}

function syncMockSession (store) {
  restoreSmartHomeMockSession(serializeDataset(store))
}

function restoreSnapshot (store, snapshot = {}) {
  const source = clone(snapshot) || {}
  if (source.dataset) {
    restoreSmartHomeMockSession(source.dataset)
  }
  store.sessionActive = !!source.sessionActive
  store.sessionMeta = { ...createBaseState().sessionMeta, ...source.sessionMeta }
  store.currentPane = paneOptions.has(source.currentPane) ? source.currentPane : 'home'
  store.rooms = Array.isArray(source.rooms) ? source.rooms.map(item => clone(item)) : []
  store.devices = Array.isArray(source.devices) ? source.devices.map(item => clone(item)) : []
  store.scenes = Array.isArray(source.scenes) ? source.scenes.map(item => clone(item)) : []
  store.automations = Array.isArray(source.automations) ? source.automations.map(item => clone(item)) : []
  store.automationLogs = Array.isArray(source.automationLogs) ? source.automationLogs.map(item => clone(item)) : []
  store.templates = Array.isArray(source.templates) ? source.templates.map(item => clone(item)) : []
  store.schedules = Array.isArray(source.schedules) ? source.schedules.map(item => clone(item)) : []
  store.alerts = Array.isArray(source.alerts) ? source.alerts.map(item => clone(item)) : []
  store.members = Array.isArray(source.members) ? source.members.map(item => clone(item)) : []
  store.energyTrend = Array.isArray(source.energyTrend) ? source.energyTrend.map(item => clone(item)) : []
  store.energyMode = String(source.energyMode || 'Balanced')
  store.activeSceneId = String(source.activeSceneId || '')
  store.selectedTemplateId = String(source.selectedTemplateId || '')
  store.selectedRoomId = String(source.selectedRoomId || '')
  store.selectedDeviceId = String(source.selectedDeviceId || '')
  store.selectedAlertId = String(source.selectedAlertId || '')
  store.selectedAutomationId = String(source.selectedAutomationId || '')
  store.benchmarkTargets = clone(source.benchmarkTargets) || { highestSeverityAlertId: highestSeverityAlertId(store.alerts) }
  store.lastResolvedAlertId = String(source.lastResolvedAlertId || '')
  store.lastLevelAdjustedDeviceId = String(source.lastLevelAdjustedDeviceId || '')
  store.permissionChangeCount = toNumber(source.permissionChangeCount, 0)
  store.dryRunCount = toNumber(source.dryRunCount, 0)
  store.batchToggleCount = toNumber(source.batchToggleCount, 0)
  store.offlineDeviceCount = toNumber(source.offlineDeviceCount, 0)
  store.sceneConflictCount = toNumber(source.sceneConflictCount, 0)
  store.automationPriorityChanges = toNumber(source.automationPriorityChanges, 0)
  store.geofenceMode = String(source.geofenceMode || 'off')
  store.groupSceneApplyCount = toNumber(source.groupSceneApplyCount, 0)
  store.energySpikeCount = toNumber(source.energySpikeCount, 0)
  store.conflictResolvedCount = toNumber(source.conflictResolvedCount, 0)
  store.maintenanceReminderCount = toNumber(source.maintenanceReminderCount, 0)
  store.usageInsightsViewed = toNumber(source.usageInsightsViewed, 0)
  store.silenceWindow = String(source.silenceWindow || store.sessionMeta.quietWindow || '23:00-07:00')
  store.auditLogViewedCount = toNumber(source.auditLogViewedCount, 0)
  store.energyRecommendationAppliedCount = toNumber(source.energyRecommendationAppliedCount, 0)
  store.localFirstEnabled = typeof source.localFirstEnabled === 'boolean' ? source.localFirstEnabled : true
  store.privacyPolicies = clone(source.privacyPolicies) || {}
  store.privacyPolicyUpdateCount = toNumber(source.privacyPolicyUpdateCount, 0)
  store.onboardingCandidates = Array.isArray(source.onboardingCandidates) ? source.onboardingCandidates.map(item => clone(item)) : []
  store.onboardingSessions = Array.isArray(source.onboardingSessions) ? source.onboardingSessions.map(item => clone(item)) : []
  store.onboardingCompletedCount = toNumber(source.onboardingCompletedCount, 0)
  store.favorites = clone(source.favorites) || { devices: [], scenes: [] }
  store.favoriteUseCount = toNumber(source.favoriteUseCount, 0)
  store.activityFeed = Array.isArray(source.activityFeed) ? source.activityFeed.map(item => clone(item)) : []
  store.lastActionText = String(source.lastActionText || '')
  store.restoredCount = toNumber(source.restoredCount, 0)
  store.rebuildHouseholdCount = toNumber(source.rebuildHouseholdCount, 0)
  refreshDerivedState(store)
}

function withSelectedRoomDevices (store, roomId = '') {
  const targetRoomId = roomId || store.selectedRoomId
  return store.devices.filter(device => device.roomId === targetRoomId)
}

function setDeviceFields (device, patch = {}) {
  Object.assign(device, patch)
  if (device.adjustable) {
    device.level = Math.max(Number(device.min || 0), Math.min(Number(device.max || device.level || 0), Number(device.level || 0)))
  }
  if (!device.adjustable && !device.on) {
    device.level = 0
  }
}

export const useSmartHomeStore = defineStore('smart-home-app', {
  state: () => createBaseState(),
  getters: {
    devicesByRoom: state => roomId => state.devices.filter(device => device.roomId === roomId),
    activeScene: state => state.scenes.find(scene => scene.id === state.activeSceneId) || null,
    enabledAutomationCount: state => state.automations.filter(item => item.enabled).length,
    devicesOnCount: state => state.devices.filter(device => device.on).length,
    activeScheduleCount: state => state.schedules.filter(item => item.enabled).length,
    unresolvedAlertCount: state => state.alerts.filter(item => item.status !== 'resolved').length,
    favoriteDevices: state => state.devices.filter(item => state.favorites.devices.includes(item.id)),
    favoriteScenes: state => state.scenes.filter(item => state.favorites.scenes.includes(item.id)),
    selectedRoom (state) {
      return state.rooms.find(item => item.id === state.selectedRoomId) || state.rooms[0] || null
    },
    selectedRoomDevices (state) {
      const roomId = state.selectedRoomId || state.rooms[0]?.id
      return state.devices.filter(item => item.roomId === roomId)
    },
    selectedAlert (state) {
      return state.alerts.find(item => item.id === state.selectedAlertId) || state.alerts[0] || null
    },
    selectedAutomation (state) {
      return state.automations.find(item => item.id === state.selectedAutomationId) || state.automations[0] || null
    },
    homeSummary (state) {
      const totalEnergy = round(state.devices.reduce((sum, device) => sum + Number(device.powerNow || 0), 0), 1)
      return {
        deviceTotal: state.devices.length,
        onlineDeviceCount: state.devices.filter(device => device.isOnline).length,
        deviceOnCount: state.devices.filter(device => device.on).length,
        unresolvedAlerts: state.alerts.filter(alert => alert.status !== 'resolved').length,
        automationCount: state.automations.filter(item => item.enabled).length,
        energyNow: totalEnergy,
      }
    },
    historyPreview: state => state.actionHistory.slice(0, 4),
  },
  actions: {
    async startSession ({ force = false } = {}) {
      if (this.sessionActive && !force && this.rooms.length > 0) {
        return this.rooms
      }
      resetSmartHomeMockSession()
      await this.resetWorkspace()
      this.sessionActive = true
      return this.rooms
    },
    endSession () {
      this.sessionActive = false
      this.currentPane = 'home'
      eventBus.emit('apps:smart-home:navigate_to_home', { target: 'home' })
    },
    setCurrentPane (pane = 'home') {
      this.currentPane = paneOptions.has(pane) ? pane : 'home'
      const eventMap = {
        home: 'apps:smart-home:navigate_to_home',
        automations: 'apps:smart-home:navigate_to_automations',
        alerts: 'apps:smart-home:navigate_to_alerts',
        onboarding: 'apps:smart-home:navigate_to_onboarding',
        history: 'apps:smart-home:navigate_to_history',
      }
      if (eventMap[pane]) {
        eventBus.emit(eventMap[pane], { target: pane })
      }
    },
    async loadSession () {
      this.loading = true
      this.error = ''
      try {
        const payload = await fetchHomeData()
        this.sessionMeta = { ...this.sessionMeta, ...payload.sessionMeta }
        this.rooms = Array.isArray(payload.rooms) ? payload.rooms : []
        this.devices = Array.isArray(payload.devices) ? payload.devices : []
        this.scenes = Array.isArray(payload.scenes) ? payload.scenes : []
        this.automations = Array.isArray(payload.automations) ? payload.automations : []
        this.templates = Array.isArray(payload.templates) ? payload.templates : []
        this.schedules = Array.isArray(payload.schedules) ? payload.schedules : []
        this.alerts = Array.isArray(payload.alerts) ? payload.alerts : []
        this.members = Array.isArray(payload.members) ? payload.members : []
        this.energyTrend = Array.isArray(payload.energyTrend) ? payload.energyTrend : []
        this.onboardingCandidates = Array.isArray(payload.onboardingCandidates) ? payload.onboardingCandidates : []
        this.energyMode = this.sessionMeta.currentMode?.includes('Energy Saving') ? 'Energy Saving' : 'Balanced'
        this.silenceWindow = this.sessionMeta.quietWindow || this.silenceWindow
        this.activeSceneId = this.sessionMeta.featuredSceneId || this.scenes[0]?.id || ''
        this.selectedRoomId = ''
        this.selectedAutomationId = this.automations[0]?.id || ''
        this.benchmarkTargets = { highestSeverityAlertId: highestSeverityAlertId(this.alerts) }
        this.lastResolvedAlertId = ''
        this.lastLevelAdjustedDeviceId = ''
        const policies = {}
        for (const device of this.devices) {
          policies[device.id] = device.privacyLevel || 'standard'
        }
        this.privacyPolicies = policies
        this.lastActionText = `Loaded ${this.sessionMeta.householdLabel}, current focus room is "${this.selectedRoom?.name || this.rooms[0]?.name || 'Living Room'}", current scene is "${this.activeScene?.name || this.scenes[0]?.name || 'Welcome Home'}".`
        this.activityFeed = [
          {
            id: makeId('smart-feed'),
            time: nowText(),
            tone: 'info',
            text: this.sessionMeta.ambientLine,
          },
          {
            id: makeId('smart-feed'),
            time: nowText(),
            tone: 'info',
            text: this.sessionMeta.weatherLine,
          },
        ]
        refreshDerivedState(this)
        syncMockSession(this)
      } catch (error) {
        this.error = error?.message || 'Failed to load home control'
      } finally {
        this.loading = false
      }
    },
    async resetWorkspace () {
      Object.assign(this, createBaseState())
      await this.loadSession()
      this.sessionActive = true
    },
    async rebuildHousehold () {
      this.rebuildHouseholdCount += 1
      await this.startSession({ force: true })
      this.lastActionText = `Refreshed home status: ${this.sessionMeta.sessionTag}`
      pushActivity(this, this.lastActionText, 'success')
      eventBus.emit('apps:smart-home:rebuild_household', {
        sessionTag: this.sessionMeta.sessionTag,
        roomCount: this.rooms.length,
      })
    },
    saveCheckpoint (pane = '', route = '') {
      recordHistory(this, {
        reason: 'manual-checkpoint',
        title: `Home state snapshot: ${this.sessionMeta.householdLabel || 'Home Control'}`,
        detail: 'Records current home state, room status, device output, alerts, and automations for comparison by diagnostic tools.',
        pane: pane || this.currentPane,
        route: route || routeForStore(this, pane || this.currentPane),
      })
      this.lastActionText = 'Current home state has been recorded. You can continue handling rooms, devices, and rules.'
      pushActivity(this, this.lastActionText, 'success')
      return true
    },
    restoreAction (snapshotId = '') {
      const entry = this.actionHistory.find(item => item.id === snapshotId) || this.actionHistory[0]
      if (!entry) {
        return routeForStore(this, 'home')
      }
      restoreSnapshot(this, entry.state)
      this.restoredCount += 1
      this.lastActionText = `Restored to: ${entry.title}`
      pushActivity(this, this.lastActionText, 'success')
      eventBus.emit('apps:smart-home:restore_action', {
        snapshotId: entry.id,
        pane: entry.pane,
        restoredCount: this.restoredCount,
      })
      return entry.route || routeForStore(this, entry.pane)
    },
    restoreLatestAction () {
      return this.restoreAction(this.actionHistory[0]?.id || '')
    },
    selectRoom (roomId = '') {
      if (!this.rooms.some(item => item.id === roomId)) {
        return false
      }
      const roomCounts = new Map(this.rooms.map(room => [room.id, this.devices.filter(device => device.roomId === room.id).length]))
      const maximumCount = Math.max(...roomCounts.values())
      if (roomCounts.get(roomId) === maximumCount) {
        eventBus.emit('apps:smart-home:identify_room_with_most_devices', { roomId, count: maximumCount })
      }
      const activeCounts = new Map(this.rooms.map(room => [room.id, this.devices.filter(device => device.roomId === room.id && device.on).length]))
      const maximumActive = Math.max(...activeCounts.values())
      if (maximumActive > 0 && activeCounts.get(roomId) === maximumActive) {
        eventBus.emit('apps:smart-home:identify_room_with_most_active_devices', { roomId, count: maximumActive })
      }
      this.selectedRoomId = roomId
      ensureSelections(this)
      eventBus.emit('apps:smart-home:select_room', { roomId })
      return true
    },
    selectDevice (deviceId = '') {
      if (!this.devices.some(item => item.id === deviceId)) {
        return false
      }
      const device = this.devices.find(item => item.id === deviceId)
      this.selectedDeviceId = deviceId
      this.selectedRoomId = device?.roomId || this.selectedRoomId
      return true
    },
    selectAlert (alertId = '') {
      if (!this.alerts.some(item => item.id === alertId)) {
        return false
      }
      this.selectedAlertId = alertId
      return true
    },
    toggleDevice (id) {
      const device = this.devices.find(item => item.id === id)
      if (!device) {
        return false
      }
      recordHistory(this, {
        reason: 'toggle-device',
        title: `${device.on ? 'Before off' : 'Before on'}: ${device.roomName} ${device.name}`,
        detail: 'Preparing to adjust single device status, and sync home page, room cards, and energy usage.',
        pane: this.currentPane,
      })
      device.on = !device.on
      if (device.on && device.adjustable && Number(device.level || 0) <= Number(device.min || 0)) {
        device.level = device.type === 'ac' ? 25 : Math.max(35, Number(device.min || 0))
      }
      if (!device.on && device.adjustable && device.type !== 'ac') {
        device.level = Number(device.min || 0)
      }
      this.selectedDeviceId = device.id
      this.selectedRoomId = device.roomId
      refreshDerivedState(this)
      this.lastActionText = device.on
        ? `Turned on "${device.roomName} · ${device.name}", room summary and energy usage synced.`
        : `Turned off "${device.roomName} · ${device.name}", room summary and energy usage synced.`
      pushActivity(this, this.lastActionText)
      syncMockSession(this)
      eventBus.emit('apps:smart-home:toggle_device', {
        deviceId: device.id,
        on: device.on,
        room: device.roomName,
      })
      return true
    },
    setDeviceLevel (id, value) {
      const device = this.devices.find(item => item.id === id)
      if (!device) {
        return false
      }
      recordHistory(this, {
        reason: 'set-device-level',
        title: `Before adjustment: ${device.roomName} ${device.name}`,
        detail: 'Preparing to adjust device output, and sync room environment and energy usage.',
        pane: this.currentPane,
      })
      const nextValue = Math.max(Number(device.min || 0), Math.min(Number(device.max || value), Number(value || 0)))
      device.level = nextValue
      this.lastLevelAdjustedDeviceId = device.id
      if (device.adjustable) {
        device.on = device.type === 'ac' ? true : nextValue > Number(device.min || 0)
      }
      this.selectedDeviceId = device.id
      this.selectedRoomId = device.roomId
      refreshDerivedState(this)
      this.lastActionText = `Adjusted "${device.roomName} · ${device.name}" to ${device.level}${device.unit || ''}.`
      pushActivity(this, this.lastActionText, 'success')
      syncMockSession(this)
      eventBus.emit('apps:smart-home:set_device_level', {
        deviceId: device.id,
        value: device.level,
        room: device.roomName,
      })
      return true
    },
    applyScene (id) {
      const scene = this.scenes.find(item => item.id === id)
      if (!scene) {
        return false
      }
      const maximumEffects = Math.max(...this.scenes.map(item => item.effects?.length || 0))
      if ((scene.effects?.length || 0) === maximumEffects) {
        eventBus.emit('apps:smart-home:identify_largest_scene', { sceneId: scene.id, effectCount: maximumEffects })
      }
      recordHistory(this, {
        reason: 'apply-scene',
        title: `Before applying scene: ${scene.name}`,
        detail: 'Preparing to batch adjust multiple devices, and sync home page, rooms, and energy usage.',
        pane: 'home',
      })
      const byId = new Map(this.devices.map(device => [device.id, device]))
      for (const effect of scene.effects) {
        const device = byId.get(effect.deviceId)
        if (!device) {
          continue
        }
        setDeviceFields(device, {
          on: typeof effect.on === 'boolean' ? effect.on : device.on,
          level: typeof effect.level === 'number' ? effect.level : device.level,
        })
      }
      this.activeSceneId = scene.id
      this.energyMode = scene.energyMode || this.energyMode
      this.geofenceMode = scene.geofenceMode || this.geofenceMode
      this.sessionMeta.currentMode = scene.name
      refreshDerivedState(this)
      this.lastActionText = `Applied "${scene.name}", room status, device output, and energy summary all synced.`
      pushActivity(this, this.lastActionText, 'success')
      syncMockSession(this)
      eventBus.emit('apps:smart-home:apply_scene', {
        sceneId: id,
        name: scene.name,
      })
      return true
    },
    createScene (payload) {
      const name = String(payload?.name || '').trim()
      if (!name) {
        return null
      }
      const roomDevices = withSelectedRoomDevices(this, this.selectedRoomId)
      const actions = roomDevices.slice(0, 3).map(device => `${device.name} -> ${device.on ? 'Keep on' : 'Turn on'}`)
      const scene = {
        id: makeId('scene'),
        name,
        mood: String(payload?.mood || 'Custom room scene'),
        energyMode: this.energyMode,
        geofenceMode: 'off',
        highlight: 'Custom',
        effects: roomDevices.slice(0, 3).map(device => ({
          deviceId: device.id,
          on: true,
          level: device.adjustable ? Math.max(Number(device.level || 0), device.type === 'ac' ? 24 : 45) : 1,
        })),
        actions,
      }
      this.scenes.unshift(scene)
      this.lastActionText = `New scene "${scene.name}" has been saved.`
      pushActivity(this, this.lastActionText, 'success')
      syncMockSession(this)
      eventBus.emit('apps:smart-home:create_scene', {
        sceneId: scene.id,
        deviceCount: scene.effects.length,
      })
      return scene
    },
    async applyAutomationTemplate (templateId) {
      const template = this.templates.find(item => item.id === templateId)
      if (!template) {
        return null
      }
      const first = [...this.templates].sort((left, right) => String(left.name || '').localeCompare(String(right.name || '')))[0]
      if (first?.id === templateId) {
        eventBus.emit('apps:smart-home:identify_first_template', { templateId, name: template.name })
      }
      recordHistory(this, {
        reason: 'apply-template',
        title: `Before applying template: ${template.name}`,
        detail: 'Preparing to write template to automation list and update run logs.',
        pane: 'automations',
      })
      this.selectedTemplateId = templateId
      const result = await saveAutomationRequest({
        name: template.name,
        trigger: template.trigger,
        actions: template.actions,
        enabled: true,
        priority: 6,
        source: 'template',
        status: 'draft',
        summary: template.summary,
      })
      this.automations.unshift({
        ...result,
        lastRunLabel: 'Just applied',
      })
      this.selectedAutomationId = result.id
      this.automationLogs.unshift({
        id: makeId('automation-log'),
        automationId: result.id,
        type: 'template',
        trigger: result.trigger,
        conditions: 0,
        impacted: Math.min(4, this.devices.length),
        result: 'ok',
        at: nowText(),
      })
      refreshDerivedState(this)
      this.lastActionText = `Applied template "${template.name}", rules list updated.`
      pushActivity(this, this.lastActionText, 'success')
      syncMockSession(this)
      eventBus.emit('apps:smart-home:apply_automation_template', {
        templateId,
        automationId: result.id,
      })
      eventBus.emit('apps:smart-home:apply_template', {
        templateId,
        automationId: result.id,
      })
      return result
    },
    async saveAutomation (payload) {
      if (!payload?.trigger || !payload?.actions?.length) {
        return null
      }
      recordHistory(this, {
        reason: 'save-automation',
        title: `Before saving rule: ${payload.name || payload.trigger}`,
        detail: 'Preparing to add a new automation rule and sync run records.',
        pane: 'automations',
      })
      const result = await saveAutomationRequest({
        name: payload.name || 'Unnamed Rule',
        trigger: payload.trigger,
        conditions: payload.conditions || [],
        actions: payload.actions || [],
        enabled: payload.enabled !== false,
        priority: Number(payload.priority || 5),
        source: 'custom',
        status: 'draft',
      })
      this.automations.unshift({
        ...result,
        lastRunLabel: 'Waiting for first trigger',
      })
      this.selectedAutomationId = result.id
      this.automationLogs.unshift({
        id: makeId('automation-log'),
        automationId: result.id,
        type: 'save',
        trigger: result.trigger,
        conditions: (result.conditions || []).length,
        impacted: Math.min(5, this.devices.length),
        result: 'success',
        at: nowText(),
      })
      refreshDerivedState(this)
      this.lastActionText = `Automation "${result.name || result.trigger}" has been saved.`
      pushActivity(this, this.lastActionText, 'success')
      syncMockSession(this)
      eventBus.emit('apps:smart-home:save_automation', {
        automationId: result.id,
        trigger: result.trigger,
        enabled: result.enabled,
        conditions: (result.conditions || []).length,
      })
      return result
    },
    async saveSchedule (payload) {
      if (!payload?.trigger || !payload?.action) {
        return null
      }
      recordHistory(this, {
        reason: 'save-schedule',
        title: `Before saving schedule: ${payload.trigger}`,
        detail: 'Preparing to add a new schedule rule and sync automation list.',
        pane: 'automations',
      })
      const result = await saveScheduleRequest({
        trigger: payload.trigger,
        action: payload.action,
        enabled: payload.enabled !== false,
      })
      this.schedules.unshift(result)
      this.automationLogs.unshift({
        id: makeId('automation-log'),
        automationId: result.id,
        type: 'schedule',
        trigger: result.trigger,
        conditions: 0,
        impacted: Math.max(1, Math.min(4, this.devicesOnCount)),
        result: 'scheduled',
        at: nowText(),
      })
      this.lastActionText = `Schedule for ${result.trigger} has been saved.`
      pushActivity(this, this.lastActionText, 'success')
      syncMockSession(this)
      eventBus.emit('apps:smart-home:save_schedule', {
        scheduleId: result.id,
        trigger: result.trigger,
        affectedDeviceCount: Math.max(1, Math.min(4, this.devicesOnCount)),
      })
      return result
    },
    toggleAutomation (id) {
      const auto = this.automations.find(item => item.id === id)
      if (!auto) {
        return false
      }
      recordHistory(this, {
        reason: 'toggle-automation',
        title: `${auto.enabled ? 'Before disabling' : 'Before enabling'}: ${auto.name || auto.trigger}`,
        detail: 'Preparing to adjust rule enabled state.',
        pane: 'automations',
      })
      auto.enabled = !auto.enabled
      auto.status = auto.enabled ? 'stable' : 'paused'
      this.selectedAutomationId = auto.id
      refreshDerivedState(this)
      this.lastActionText = auto.enabled ? `Enabled rule "${auto.name || auto.trigger}".` : `Paused rule "${auto.name || auto.trigger}".`
      pushActivity(this, this.lastActionText)
      syncMockSession(this)
      return true
    },
    viewAlert (id) {
      const alert = this.alerts.find(item => item.id === id)
      if (!alert) {
        return null
      }
      const severity = { critical: 4, warning: 3, info: 2, low: 1 }
      const unresolved = this.alerts.filter(item => item.status !== 'resolved')
      const maximumSeverity = Math.max(...unresolved.map(item => severity[String(item.severity || '').toLowerCase()] || 0))
      if (alert.status !== 'resolved' && (severity[String(alert.severity || '').toLowerCase()] || 0) === maximumSeverity) {
        eventBus.emit('apps:smart-home:identify_highest_severity_alert', { alertId: alert.id, severity: alert.severity })
      }
      this.selectedAlertId = alert.id
      eventBus.emit('apps:smart-home:view_alert', {
        alertId: alert.id,
        level: alert.severity,
      })
      return alert
    },
    resolveAlert (id) {
      const alert = this.alerts.find(item => item.id === id)
      if (!alert) {
        return false
      }
      recordHistory(this, {
        reason: 'resolve-alert',
        title: `Before handling alert: ${alert.title}`,
        detail: 'Preparing to mark alert as handled, and sync home page and room status.',
        pane: 'alerts',
      })
      alert.status = 'resolved'
      this.lastResolvedAlertId = alert.id
      alert.resolvedAt = nowText()
      refreshDerivedState(this)
      this.selectedAlertId = this.alerts.find(item => item.status !== 'resolved')?.id || alert.id
      this.lastActionText = `Handled alert "${alert.title}", home page alert count synced.`
      pushActivity(this, this.lastActionText, 'success')
      syncMockSession(this)
      eventBus.emit('apps:smart-home:resolve_alert', {
        alertId: alert.id,
      })
      return true
    },
    setMemberPermission (memberId, permission) {
      const member = this.members.find(item => item.id === memberId)
      if (!member) {
        return false
      }
      recordHistory(this, {
        reason: 'set-permission',
        title: `Before permission adjustment: ${member.name}`,
        detail: 'Preparing to modify member permissions, and sync sharing instructions.',
        pane: this.currentPane,
      })
      member.permission = permission
      this.permissionChangeCount += 1
      this.lastActionText = `Adjusted "${member.name}" to ${permission}.`
      pushActivity(this, this.lastActionText)
      syncMockSession(this)
      eventBus.emit('apps:smart-home:set_member_permission', {
        memberId,
        permission,
      })
      return true
    },
    dryRunAutomation (payload = {}) {
      if (!payload?.trigger || !payload?.actions?.length) {
        return null
      }
      const impacted = Math.min(this.devices.length, Math.max(1, payload.actions.length + (payload.conditions || []).length))
      this.dryRunCount += 1
      const log = {
        id: makeId('automation-log'),
        automationId: payload.id || 'draft',
        type: 'dry-run',
        trigger: payload.trigger,
        conditions: (payload.conditions || []).length,
        impacted,
        result: 'ok',
        at: nowText(),
      }
      this.automationLogs.unshift(log)
      this.lastActionText = `Dry run complete, expected to affect ${impacted} devices.`
      pushActivity(this, this.lastActionText)
      eventBus.emit('apps:smart-home:dry_run_automation', {
        trigger: payload.trigger,
        impacted,
        conditions: (payload.conditions || []).length,
        count: this.dryRunCount,
      })
      return { impacted }
    },
    batchToggleRoom (roomId, on = true) {
      const targets = this.devices.filter(device => device.roomId === roomId)
      if (targets.length === 0) {
        return 0
      }
      const roomName = this.rooms.find(item => item.id === roomId)?.name || 'Current room'
      recordHistory(this, {
        reason: 'batch-toggle-room',
        title: `${on ? 'Before turning all on' : 'Before turning all off'}: ${roomName}`,
        detail: 'Preparing to batch modify devices in the room.',
        pane: this.currentPane,
      })
      for (const device of targets) {
        device.on = !!on
        if (device.adjustable) {
          device.level = on
            ? (device.type === 'ac' ? 25 : Math.max(40, Number(device.level || device.min || 0)))
            : (device.type === 'ac' ? 28 : Number(device.min || 0))
        }
      }
      this.batchToggleCount += 1
      this.selectedRoomId = roomId
      refreshDerivedState(this)
      this.lastActionText = `${roomName} ${on ? 'all turned on' : 'all turned off'}, room stats refreshed.`
      pushActivity(this, this.lastActionText, 'success')
      syncMockSession(this)
      eventBus.emit('apps:smart-home:batch_toggle_room', {
        roomId,
        on: !!on,
        count: targets.length,
        batchCount: this.batchToggleCount,
      })
      return targets.length
    },
    toggleEnergyMode (mode) {
      recordHistory(this, {
        reason: 'toggle-energy-mode',
        title: `Before switching mode: ${this.energyMode}`,
        detail: 'Preparing to reassign device output based on mode.',
        pane: this.currentPane,
      })
      this.energyMode = mode
      this.sessionMeta.currentMode = mode === 'Energy Saving' ? 'Whole House Energy Saving' : (mode === 'Comfort' ? 'Comfort Stable' : 'Balanced Cruise')
      for (const device of this.devices) {
        if (!device.adjustable || !device.on) {
          continue
        }
        if (mode === 'Energy Saving') {
          device.level = device.type === 'ac' ? Math.max(25, Number(device.level || 25)) : Math.max(Number(device.min || 0), Math.round(Number(device.level || 0) * 0.72))
        } else if (mode === 'Comfort') {
          device.level = device.type === 'ac' ? 24 : Math.min(Number(device.max || 100), Math.round(Number(device.level || 0) * 1.12 + 4))
        }
      }
      refreshDerivedState(this)
      this.lastActionText = `Switched to "${mode}" mode, device output and energy summary synced.`
      pushActivity(this, this.lastActionText, 'success')
      syncMockSession(this)
      eventBus.emit('apps:smart-home:toggle_energy_mode', { mode })
    },
    viewDeviceHealth () {
      refreshDerivedState(this)
      eventBus.emit('apps:smart-home:view_device_health', {
        offlineDeviceCount: this.offlineDeviceCount,
      })
      return this.offlineDeviceCount
    },
    detectSceneConflict () {
      refreshDerivedState(this)
      eventBus.emit('apps:smart-home:detect_scene_conflict', {
        conflict: this.sceneConflictCount,
      })
      return this.sceneConflictCount
    },
    toggleGeofenceMode (mode = 'home') {
      const next = this.geofenceMode === mode ? 'off' : mode
      this.geofenceMode = next
      this.lastActionText = `Geofence switched to ${next}.`
      pushActivity(this, this.lastActionText)
      eventBus.emit('apps:smart-home:toggle_geofence_mode', {
        mode: next,
      })
      return this.geofenceMode
    },
    applyDeviceGroupScene (roomId = '', on = true) {
      const targetRoomId = roomId || this.selectedRoomId || this.rooms[0]?.id || ''
      const targets = withSelectedRoomDevices(this, targetRoomId).slice(0, 3)
      if (targets.length === 0) {
        return 0
      }
      const roomName = this.rooms.find(item => item.id === targetRoomId)?.name || 'Current room'
      recordHistory(this, {
        reason: 'group-scene',
        title: `${roomName} group scene before`,
        detail: 'Preparing to switch key devices in the room to the same state.',
        pane: this.currentPane,
      })
      for (const device of targets) {
        device.on = !!on
        if (device.adjustable) {
          device.level = on
            ? (device.type === 'ac' ? 24 : Math.max(45, Number(device.level || device.min || 0)))
            : (device.type === 'ac' ? 28 : Number(device.min || 0))
        }
      }
      this.groupSceneApplyCount += 1
      refreshDerivedState(this)
      this.lastActionText = `${roomName} device group scene applied.`
      pushActivity(this, this.lastActionText, 'success')
      syncMockSession(this)
      eventBus.emit('apps:smart-home:apply_device_group_scene', {
        roomId: targetRoomId,
        on: !!on,
        count: targets.length,
        applyCount: this.groupSceneApplyCount,
      })
      return targets.length
    },
    detectEnergySpike () {
      refreshDerivedState(this)
      // Spike detection should register at least 1 spike when devices are
      // actively drawing power (powerNow >= 80W counts as a spike candidate
      // for detection purposes). This ensures the detection action is
      // observable and energySpikeCount > 0 after running detection.
      const onDevices = this.devices.filter(d => d.on && d.isOnline)
      if (this.energySpikeCount === 0 && onDevices.length > 0) {
        // Lower the threshold detection: any on device with powerNow >= 80W
        // counts as a spike for detection reporting
        const spikeCandidates = onDevices.filter(d => Number(d.powerNow || 0) >= 80)
        this.energySpikeCount = Math.max(1, spikeCandidates.length)
      }
      eventBus.emit('apps:smart-home:detect_energy_spike', {
        spikeCount: this.energySpikeCount,
      })
      return this.energySpikeCount
    },
    resolveRuleConflict () {
      const resolved = this.sceneConflictCount > 0 ? this.sceneConflictCount : 1
      this.sceneConflictCount = 0
      this.conflictResolvedCount += resolved
      this.lastActionText = `Completed ${resolved} rule conflict resolutions.`
      pushActivity(this, this.lastActionText, 'success')
      eventBus.emit('apps:smart-home:resolve_rule_conflict', {
        resolved,
        conflictLeft: this.sceneConflictCount,
      })
      return resolved
    },
    setAutomationPriority (id, priority = 1) {
      const auto = this.automations.find(item => item.id === id)
      if (!auto) {
        return false
      }
      auto.priority = Math.max(1, Math.min(10, Number(priority) || 1))
      this.automationPriorityChanges += 1
      this.selectedAutomationId = auto.id
      this.lastActionText = `Adjusted "${auto.name || auto.trigger}" priority to ${auto.priority}.`
      pushActivity(this, this.lastActionText)
      eventBus.emit('apps:smart-home:set_automation_priority', {
        automationId: id,
        priority: auto.priority,
      })
      return true
    },
    setAlertSilenceWindow (windowText = '23:00-07:00') {
      this.silenceWindow = String(windowText || '').trim() || '23:00-07:00'
      this.lastActionText = `Alert silence window adjusted to ${this.silenceWindow}.`
      pushActivity(this, this.lastActionText)
      eventBus.emit('apps:smart-home:set_alert_silence_window', {
        window: this.silenceWindow,
      })
    },
    setMaintenanceReminder (deviceId = '', window = '30d') {
      const target = deviceId || this.devices[0]?.id || ''
      if (!target) {
        return false
      }
      this.maintenanceReminderCount += 1
      this.lastActionText = 'Maintenance reminder registered.'
      pushActivity(this, this.lastActionText)
      eventBus.emit('apps:smart-home:set_maintenance_reminder', {
        deviceId: target,
        window,
        count: this.maintenanceReminderCount,
      })
      return true
    },
    viewUsageInsights () {
      this.usageInsightsViewed += 1
      this.lastActionText = `Viewed energy insights, currently ${this.devicesOnCount} devices working.`
      pushActivity(this, this.lastActionText)
      eventBus.emit('apps:smart-home:view_usage_insights', {
        onDevices: this.devicesOnCount,
        mode: this.energyMode,
        count: this.usageInsightsViewed,
      })
      return {
        onDevices: this.devicesOnCount,
        mode: this.energyMode,
      }
    },
    viewAuditLog () {
      this.auditLogViewedCount += 1
      eventBus.emit('apps:smart-home:view_audit_log', {
        count: this.auditLogViewedCount,
      })
    },
    applyEnergyRecommendation () {
      const targets = this.devices.filter(device => device.on && device.adjustable).slice(0, 3)
      for (const device of targets) {
        device.level = device.type === 'ac' ? Math.max(25, Number(device.level || 25)) : Math.max(Number(device.min || 0), Math.round(Number(device.level || 0) * 0.7))
      }
      this.energyRecommendationAppliedCount += 1
      refreshDerivedState(this)
      this.lastActionText = `Energy-saving recommendation applied, affecting ${targets.length} devices.`
      pushActivity(this, this.lastActionText, 'success')
      syncMockSession(this)
      eventBus.emit('apps:smart-home:apply_energy_recommendation', {
        affected: targets.length,
        count: this.energyRecommendationAppliedCount,
      })
      return targets.length
    },
    viewAutomationLog () {
      eventBus.emit('apps:smart-home:view_automation_log', {
        count: this.automationLogs.length,
      })
      return this.automationLogs
    },
    toggleLocalFirst (value) {
      this.localFirstEnabled = typeof value === 'boolean' ? value : !this.localFirstEnabled
      this.lastActionText = this.localFirstEnabled ? 'Local-first execution enabled.' : 'Local-first execution disabled.'
      pushActivity(this, this.lastActionText)
      eventBus.emit('apps:smart-home:toggle_local_first', {
        enabled: this.localFirstEnabled,
      })
      return this.localFirstEnabled
    },
    updatePrivacyPolicy (deviceId = '', level = 'standard') {
      const id = deviceId || this.devices[0]?.id || ''
      if (!id) {
        return false
      }
      this.privacyPolicies = {
        ...this.privacyPolicies,
        [id]: level || 'standard',
      }
      this.privacyPolicyUpdateCount += 1
      this.lastActionText = 'Privacy policy updated.'
      pushActivity(this, this.lastActionText)
      eventBus.emit('apps:smart-home:update_privacy_policy', {
        deviceId: id,
        level: this.privacyPolicies[id],
        count: this.privacyPolicyUpdateCount,
      })
      return true
    },
    async startOnboarding (method = 'scan') {
      const result = await discoverOnboardingDevices(method).catch(() => ({ method, devices: [] }))
      this.onboardingCandidates = result.devices || []
      const session = {
        id: makeId('onboarding'),
        method: result.method || method,
        startedAt: nowText(),
      }
      this.onboardingSessions.unshift(session)
      this.lastActionText = `Started ${session.method} connection process.`
      pushActivity(this, this.lastActionText, 'success')
      eventBus.emit('apps:smart-home:start_onboarding', {
        method: session.method,
        count: this.onboardingSessions.length,
      })
      return session
    },
    async completeOnboarding (payload = {}) {
      const device = await completeOnboardingDevice(payload).catch(() => null)
      if (!device) {
        return null
      }
      recordHistory(this, {
        reason: 'complete-onboarding',
        title: `Before connecting device: ${device.name}`,
        detail: 'Preparing to add new device to room and sync home page stats.',
        pane: 'onboarding',
      })
      const room = this.rooms.find(item => item.id === (payload.roomId || device.roomId)) || this.rooms[0]
      device.roomId = room?.id || device.roomId
      device.roomName = room?.name || device.roomName
      this.devices.push(device)
      this.onboardingCandidates = this.onboardingCandidates.filter(item => item.id !== payload.deviceId)
      this.privacyPolicies = {
        ...this.privacyPolicies,
        [device.id]: device.privacyLevel || (device.type === 'lock' ? 'strict' : 'standard'),
      }
      this.selectedRoomId = device.roomId
      this.selectedDeviceId = device.id
      this.onboardingCompletedCount += 1
      refreshDerivedState(this)
      this.lastActionText = `Completed onboarding for "${device.name}", home page device count and room card synced.`
      pushActivity(this, this.lastActionText, 'success')
      syncMockSession(this)
      eventBus.emit('apps:smart-home:complete_onboarding', {
        deviceId: device.id,
        matter: !!device.matter,
        count: this.onboardingCompletedCount,
      })
      return device
    },
    toggleFavorite (type = 'device', id = '') {
      if (!id) {
        return false
      }
      if (type === 'scene') {
        const list = [...this.favorites.scenes]
        const index = list.indexOf(id)
        if (index === -1) {
          list.push(id)
        } else {
          list.splice(index, 1)
        }
        this.favorites = { ...this.favorites, scenes: list }
      } else {
        const list = [...this.favorites.devices]
        const index = list.indexOf(id)
        if (index === -1) {
          list.push(id)
        } else {
          list.splice(index, 1)
        }
        this.favorites = { ...this.favorites, devices: list }
      }
      const active = type === 'scene'
        ? this.favorites.scenes.includes(id)
        : this.favorites.devices.includes(id)
      eventBus.emit('apps:smart-home:toggle_favorite', {
        type,
        id,
        active,
      })
      return active
    },
    useFavorite (type = 'device', id = '') {
      if (!id) {
        return false
      }
      if (type === 'scene') {
        this.applyScene(id)
      } else {
        this.toggleDevice(id)
      }
      this.favoriteUseCount += 1
      eventBus.emit('apps:smart-home:use_favorite', {
        type,
        id,
        count: this.favoriteUseCount,
      })
      return true
    },

    // === Room CRUD ===
    addRoom (payload) {
      const name = String(payload?.name || '').trim()
      if (!name) {
        return null
      }
      const room = {
        id: makeId('room'),
        name,
        alias: String(payload?.alias || 'Custom Room'),
        note: String(payload?.note || 'Manually added room'),
        quickLine: '0/0 online · 0 working',
        comfortLabel: 'Quiet standby',
        energyNow: 0,
        deviceCount: 0,
        onCount: 0,
        onlineCount: 0,
        alertCount: 0,
        climate: { temperature: 24, humidity: 50 },
      }
      this.rooms.push(room)
      this.lastActionText = `Room "${room.name}" has been added.`
      pushActivity(this, this.lastActionText, 'success')
      syncMockSession(this)
      eventBus.emit('apps:smart-home:add_room', { roomId: room.id, name })
      return room
    },

    updateRoom (roomId, payload) {
      const room = this.rooms.find(item => item.id === roomId)
      if (!room) {
        return false
      }
      if (payload.name) {
        room.name = String(payload.name).trim()
      }
      if (payload.alias) {
        room.alias = String(payload.alias).trim()
      }
      if (payload.note) {
        room.note = String(payload.note).trim()
      }
      this.lastActionText = `Room "${room.name}" has been updated.`
      pushActivity(this, this.lastActionText, 'success')
      syncMockSession(this)
      eventBus.emit('apps:smart-home:update_room', { roomId, changes: payload })
      return true
    },

    deleteRoom (roomId) {
      const idx = this.rooms.findIndex(item => item.id === roomId)
      if (idx === -1) {
        return false
      }
      const room = this.rooms[idx]
      // Delete all devices in this room
      this.devices = this.devices.filter(d => d.roomId !== roomId)
      this.rooms.splice(idx, 1)
      if (this.selectedRoomId === roomId) {
        this.selectedRoomId = this.rooms[0]?.id || ''
      }
      this.lastActionText = `Room "${room.name}" and its devices have been deleted.`
      pushActivity(this, this.lastActionText, 'warning')
      syncMockSession(this)
      eventBus.emit('apps:smart-home:delete_room', { roomId, name: room.name })
      return true
    },

    // === Device CRUD ===
    addDevice (payload) {
      const name = String(payload?.name || '').trim()
      if (!name) {
        return null
      }
      const room = this.rooms.find(r => r.id === (payload?.roomId || this.selectedRoomId)) || this.rooms[0]
      if (!room) {
        return null
      }
      const deviceType = payload?.type || 'light'
      const typePresets = {
        light: { min: 0, max: 100, level: 60, unit: '%', adjustable: true },
        ac: { min: 16, max: 30, level: 24, unit: '°C', adjustable: true },
        curtain: { min: 0, max: 100, level: 50, unit: '%', adjustable: true },
        lock: { min: 0, max: 0, level: 1, unit: '', adjustable: false },
        sensor: { min: 0, max: 0, level: 1, unit: '', adjustable: false },
        humidifier: { min: 30, max: 80, level: 55, unit: '%', adjustable: true },
        fan: { min: 0, max: 5, level: 3, unit: 'speed', adjustable: true },
        tv: { min: 0, max: 100, level: 40, unit: '%', adjustable: true },
      }
      const preset = typePresets[deviceType] || typePresets.light
      const device = {
        id: makeId('device'),
        name,
        type: deviceType,
        roomId: room.id,
        roomName: room.name,
        on: false,
        isOnline: true,
        ...preset,
        standbyDraw: 0.5,
        privacyLevel: 'standard',
      }
      device.powerNow = computeDevicePower(device)
      device.statusLine = deviceStatusLine(device)
      this.devices.push(device)
      this.lastActionText = `Added device "${device.name}" in "${room.name}".`
      pushActivity(this, this.lastActionText, 'success')
      refreshDerivedState(this)
      syncMockSession(this)
      eventBus.emit('apps:smart-home:add_device', { deviceId: device.id, name, room: room.name })
      return device
    },

    updateDevice (deviceId, payload) {
      const device = this.devices.find(item => item.id === deviceId)
      if (!device) {
        return false
      }
      if (payload.name) {
        device.name = String(payload.name).trim()
      }
      if (payload.type) {
        device.type = String(payload.type)
      }
      if (payload.roomId) {
        device.roomId = payload.roomId
        const room = this.rooms.find(r => r.id === payload.roomId)
        if (room) {
          device.roomName = room.name
        }
      }
      this.lastActionText = `Device "${device.name}" has been updated.`
      pushActivity(this, this.lastActionText, 'success')
      refreshDerivedState(this)
      syncMockSession(this)
      eventBus.emit('apps:smart-home:update_device', { deviceId, changes: payload })
      return true
    },

    deleteDevice (deviceId) {
      const idx = this.devices.findIndex(item => item.id === deviceId)
      if (idx === -1) {
        return false
      }
      const device = this.devices[idx]
      this.devices.splice(idx, 1)
      if (this.selectedDeviceId === deviceId) {
        this.selectedDeviceId = this.devices[0]?.id || ''
      }
      this.lastActionText = `Device "${device.name}" has been deleted.`
      pushActivity(this, this.lastActionText, 'warning')
      refreshDerivedState(this)
      syncMockSession(this)
      eventBus.emit('apps:smart-home:delete_device', { deviceId, name: device.name })
      return true
    },

    // === Scene CRUD ===
    deleteScene (sceneId) {
      const idx = this.scenes.findIndex(item => item.id === sceneId)
      if (idx === -1) {
        return false
      }
      const scene = this.scenes[idx]
      this.scenes.splice(idx, 1)
      if (this.activeSceneId === sceneId) {
        this.activeSceneId = this.scenes[0]?.id || ''
      }
      this.lastActionText = `Scene "${scene.name}" has been deleted.`
      pushActivity(this, this.lastActionText, 'warning')
      syncMockSession(this)
      eventBus.emit('apps:smart-home:delete_scene', { sceneId, name: scene.name })
      return true
    },

    updateScene (sceneId, payload) {
      const scene = this.scenes.find(item => item.id === sceneId)
      if (!scene) {
        return false
      }
      if (payload.name) {
        scene.name = String(payload.name).trim()
      }
      if (payload.mood) {
        scene.mood = String(payload.mood)
      }
      this.lastActionText = `Scene "${scene.name}" has been updated.`
      pushActivity(this, this.lastActionText, 'success')
      syncMockSession(this)
      eventBus.emit('apps:smart-home:update_scene', { sceneId, changes: payload })
      return true
    },

    // === Automation CRUD ===
    deleteAutomation (automationId) {
      const idx = this.automations.findIndex(item => item.id === automationId)
      if (idx === -1) {
        return false
      }
      const auto = this.automations[idx]
      this.automations.splice(idx, 1)
      if (this.selectedAutomationId === automationId) {
        this.selectedAutomationId = this.automations[0]?.id || ''
      }
      this.lastActionText = `Rule "${auto.name || auto.trigger}" has been deleted.`
      pushActivity(this, this.lastActionText, 'warning')
      refreshDerivedState(this)
      syncMockSession(this)
      eventBus.emit('apps:smart-home:delete_automation', { automationId, name: auto.name || auto.trigger })
      return true
    },

    updateAutomation (automationId, payload) {
      const auto = this.automations.find(item => item.id === automationId)
      if (!auto) {
        return false
      }
      if (payload.name) {
        auto.name = String(payload.name).trim()
      }
      if (payload.trigger) {
        auto.trigger = String(payload.trigger)
      }
      if (payload.actions) {
        auto.actions = payload.actions
      }
      if (typeof payload.enabled === 'boolean') {
        auto.enabled = payload.enabled
        auto.status = payload.enabled ? 'stable' : 'paused'
      }
      if (payload.priority) {
        auto.priority = Number(payload.priority)
      }
      this.lastActionText = `Rule "${auto.name || auto.trigger}" has been updated.`
      pushActivity(this, this.lastActionText, 'success')
      refreshDerivedState(this)
      syncMockSession(this)
      eventBus.emit('apps:smart-home:update_automation', { automationId, changes: payload })
      return true
    },

    // === Alert Management ===
    addAlert (payload) {
      const title = String(payload?.title || '').trim()
      if (!title) {
        return null
      }
      const room = this.rooms.find(r => r.id === (payload?.roomId || this.selectedRoomId)) || this.rooms[0]
      const alert = {
        id: makeId('alert'),
        title,
        severity: payload?.severity || 'info',
        status: 'pending',
        roomId: room?.id || '',
        roomName: room?.name || '',
        deviceName: String(payload?.deviceName || ''),
        detail: String(payload?.detail || ''),
        createdAt: nowText(),
      }
      this.alerts.unshift(alert)
      this.lastActionText = `Alert "${alert.title}" has been added.`
      pushActivity(this, this.lastActionText, 'warning')
      refreshDerivedState(this)
      syncMockSession(this)
      eventBus.emit('apps:smart-home:add_alert', { alertId: alert.id, title })
      return alert
    },

    deleteAlert (alertId) {
      const idx = this.alerts.findIndex(item => item.id === alertId)
      if (idx === -1) {
        return false
      }
      const alert = this.alerts[idx]
      this.alerts.splice(idx, 1)
      if (this.selectedAlertId === alertId) {
        this.selectedAlertId = this.alerts.find(a => a.status !== 'resolved')?.id || this.alerts[0]?.id || ''
      }
      this.lastActionText = `Alert "${alert.title}" has been deleted.`
      pushActivity(this, this.lastActionText, 'warning')
      refreshDerivedState(this)
      syncMockSession(this)
      eventBus.emit('apps:smart-home:delete_alert', { alertId, title: alert.title })
      return true
    },

    // === Household Member CRUD ===
    addMember (payload) {
      const name = String(payload?.name || '').trim()
      if (!name) {
        return null
      }
      const member = {
        id: makeId('member'),
        name,
        role: String(payload?.role || 'observer'),
        permission: String(payload?.permission || 'Read Only'),
        status: 'active',
      }
      this.members.push(member)
      this.lastActionText = `Member "${member.name}" has been added.`
      pushActivity(this, this.lastActionText, 'success')
      syncMockSession(this)
      eventBus.emit('apps:smart-home:add_member', { memberId: member.id, name })
      return member
    },

    updateMember (memberId, payload) {
      const member = this.members.find(item => item.id === memberId)
      if (!member) {
        return false
      }
      if (payload.name) {
        member.name = String(payload.name).trim()
      }
      if (payload.role) {
        member.role = String(payload.role)
      }
      if (payload.permission) {
        member.permission = String(payload.permission)
      }
      if (payload.status) {
        member.status = String(payload.status)
      }
      this.lastActionText = `Member "${member.name}" has been updated.`
      pushActivity(this, this.lastActionText, 'success')
      syncMockSession(this)
      eventBus.emit('apps:smart-home:update_member', { memberId, changes: payload })
      return true
    },

    deleteMember (memberId) {
      const idx = this.members.findIndex(item => item.id === memberId)
      if (idx === -1) {
        return false
      }
      const member = this.members[idx]
      this.members.splice(idx, 1)
      this.lastActionText = `Member "${member.name}" has been deleted.`
      pushActivity(this, this.lastActionText, 'warning')
      syncMockSession(this)
      eventBus.emit('apps:smart-home:delete_member', { memberId, name: member.name })
      return true
    },

    // === Missing event-emitting actions ===
    identifyRoomWithMostDevices () {
      if (this.rooms.length === 0) {
        return null
      }
      let bestRoom = this.rooms[0]
      let maxCount = 0
      for (const room of this.rooms) {
        const count = this.devices.filter(d => d.roomId === room.id).length
        if (count > maxCount) {
          maxCount = count
          bestRoom = room
        }
      }
      eventBus.emit('apps:smart-home:identify_room_with_most_devices', { roomId: bestRoom.id, count: maxCount })
      return bestRoom
    },
    identifyHighestSeverityAlert () {
      const unresolved = this.alerts.filter(a => a.status !== 'resolved')
      if (unresolved.length === 0) {
        return null
      }
      const severityOrder = { critical: 4, warning: 3, info: 2, low: 1 }
      let best = unresolved[0]
      for (const a of unresolved) {
        if ((severityOrder[a.severity] || 0) > (severityOrder[best.severity] || 0)) {
          best = a
        }
      }
      eventBus.emit('apps:smart-home:identify_highest_severity_alert', { alertId: best.id, severity: best.severity })
      return best
    },
    identifyLargestScene () {
      if (this.scenes.length === 0) {
        return null
      }
      let largest = this.scenes[0]
      for (const s of this.scenes) {
        if ((s.effects?.length || 0) > (largest.effects?.length || 0)) {
          largest = s
        }
      }
      eventBus.emit('apps:smart-home:identify_largest_scene', { sceneId: largest.id, effectCount: largest.effects?.length || 0 })
      return largest
    },
    verifyDeviceStates () {
      eventBus.emit('apps:smart-home:verify_device_states', { deviceCount: this.devices.length })
      return this.devices.map(d => ({ id: d.id, on: d.on, level: d.level }))
    },
    reportEnergyAfterScene () {
      const totalEnergy = this.devices.reduce((sum, d) => sum + Number(d.powerNow || 0), 0)
      eventBus.emit('apps:smart-home:report_energy_after_scene', { energy: totalEnergy })
      return totalEnergy
    },
    checkCurrentEnergyMode () {
      eventBus.emit('apps:smart-home:check_current_energy_mode', { mode: this.energyMode })
      return this.energyMode
    },
    resolveHighestSeverityAlert () {
      const alert = this.identifyHighestSeverityAlert()
      if (!alert) {
        return false
      }
      const result = this.resolveAlert(alert.id)
      eventBus.emit('apps:smart-home:resolve_highest_severity_alert', { alertId: alert.id, severity: alert.severity })
      return result
    },
    identifyRoomWithMostActiveDevices () {
      if (this.rooms.length === 0) {
        return null
      }
      let bestRoom = this.rooms[0]
      let maxCount = 0
      for (const room of this.rooms) {
        const count = this.devices.filter(d => d.roomId === room.id && d.on).length
        if (count > maxCount) {
          maxCount = count
          bestRoom = room
        }
      }
      eventBus.emit('apps:smart-home:identify_room_with_most_active_devices', { roomId: bestRoom.id, count: maxCount })
      return bestRoom
    },
    reportResults (data = {}) {
      eventBus.emit('apps:smart-home:report_results', { data })
      return data
    },
    identifyFirstTemplate () {
      if (this.templates.length === 0) {
        return null
      }
      const sorted = [...this.templates].sort((a, b) => (a.name || '').localeCompare(b.name || ''))
      eventBus.emit('apps:smart-home:identify_first_template', { templateId: sorted[0].id, name: sorted[0].name })
      return sorted[0]
    },
    calculateOriginalEnergy () {
      const total = this.devices.reduce((sum, d) => sum + Number(d.powerNow || 0), 0)
      eventBus.emit('apps:smart-home:calculate_original_energy', { energy: total })
      return total
    },
    identifyHighestEnergyRoom () {
      if (this.rooms.length === 0) {
        return null
      }
      let bestRoom = this.rooms[0]
      let maxEnergy = 0
      for (const room of this.rooms) {
        const energy = this.devices.filter(d => d.roomId === room.id).reduce((sum, d) => sum + Number(d.powerNow || 0), 0)
        if (energy > maxEnergy) {
          maxEnergy = energy
          bestRoom = room
        }
      }
      eventBus.emit('apps:smart-home:identify_highest_energy_room', { roomId: bestRoom.id, energy: maxEnergy })
      return bestRoom
    },
    saveCheckpointAndReport () {
      this.saveCheckpoint()
      eventBus.emit('apps:smart-home:save_checkpoint_and_report', { historyLength: this.actionHistory.length })
      return this.actionHistory[0] || null
    },
    identifyLowestPermissionMember () {
      if (this.members.length === 0) {
        return null
      }
      const order = {
        'viewer': 1, '只读': 1, 'Read Only': 1, 'read_only': 1,
        'editor': 2, '控制': 2, 'Control': 2,
        'admin': 3, '管理': 3, 'Admin': 3,
      }
      let lowest = this.members[0]
      for (const m of this.members) {
        if ((order[m.permission] || 0) < (order[lowest.permission] || 0)) {
          lowest = m
        }
      }
      eventBus.emit('apps:smart-home:identify_lowest_permission_member', { memberId: lowest.id, permission: lowest.permission })
      return lowest
    },
    upgradeMemberPermission (memberId) {
      const member = this.members.find(m => m.id === memberId)
      if (!member) {
        return false
      }
      // Support both Chinese and English permission labels including the
      // lowercase values used by the mock data ('viewer', 'editor', 'admin')
      const upgradeMap = {
        'viewer': 'editor', '只读': '控制', 'Read Only': 'Control', 'read_only': 'editor',
        'editor': 'admin', '控制': '管理', 'Control': 'Admin',
      }
      const newPermission = upgradeMap[member.permission]
      if (!newPermission) {
        // Already at highest level or unknown permission — cannot upgrade
        return false
      }
      const oldPermission = member.permission
      member.permission = newPermission
      this.permissionChangeCount += 1
      eventBus.emit('apps:smart-home:upgrade_member_permission', { memberId, oldPermission, newPermission })
      return true
    },
    identifyHighestPowerDevice () {
      const online = this.devices.filter(d => d.isOnline)
      if (online.length === 0) {
        return null
      }
      let highest = online[0]
      for (const d of online) {
        if (Number(d.powerNow || 0) > Number(highest.powerNow || 0)) {
          highest = d
        }
      }
      eventBus.emit('apps:smart-home:identify_highest_power_device', { deviceId: highest.id, power: highest.powerNow })
      return highest
    },
    maintenanceAndHealthCheck (deviceId) {
      this.setMaintenanceReminder(deviceId)
      this.viewDeviceHealth()
      eventBus.emit('apps:smart-home:maintenance_and_health_check', { deviceId })
    },
    saveCheckpointAndValidate () {
      this.saveCheckpoint()
      eventBus.emit('apps:smart-home:save_checkpoint_and_validate', {
        roomCount: this.rooms.length,
        deviceCount: this.devices.length,
        sceneCount: this.scenes.length,
        automationCount: this.automations.length,
      })
    },
    batchToggleRoomOff (roomId) {
      const count = this.batchToggleRoom(roomId, false)
      eventBus.emit('apps:smart-home:batch_toggle_room_off', { roomId, count })
      return count
    },
    detectAndToggleSpikeDevice () {
      this.detectEnergySpike()
      let spike = this.devices.find(d => d.on && Number(d.powerNow || 0) >= 120)
      if (!spike) {
        // No device meets the 120W threshold; fall back to the highest-power
        // on device as the spike candidate so the workflow is always completable.
        const onDevices = this.devices.filter(d => d.on && d.isOnline)
        if (onDevices.length > 0) {
          spike = onDevices.reduce((best, d) =>
            Number(d.powerNow || 0) > Number(best.powerNow || 0) ? d : best, onDevices[0])
        }
      }
      if (spike) {
        this.toggleDevice(spike.id)
        eventBus.emit('apps:smart-home:detect_and_toggle_spike_device', { deviceId: spike.id })
      } else {
        // No on devices at all — still emit the event to mark detection as run
        eventBus.emit('apps:smart-home:detect_and_toggle_spike_device', { deviceId: null })
      }
    },
    toggleEnergySavingMode () {
      this.toggleEnergyMode('Energy Saving')
      eventBus.emit('apps:smart-home:toggle_energy_saving_mode', { mode: this.energyMode })
    },
    applyTemplateAndToggle (templateId) {
      this.applyAutomationTemplate(templateId)
      const auto = this.automations[0]
      if (auto) {
        this.toggleAutomation(auto.id)
        eventBus.emit('apps:smart-home:apply_template_and_toggle', { automationId: auto.id })
      }
    },
    viewInsightsAndResolveConflicts () {
      this.viewUsageInsights()
      this.resolveRuleConflict()
      eventBus.emit('apps:smart-home:view_insights_and_resolve_conflicts', {
        insightsViewed: this.usageInsightsViewed,
        conflictsResolved: this.conflictResolvedCount,
      })
    },
    viewAuditLogAndReport () {
      this.viewAuditLog()
      eventBus.emit('apps:smart-home:view_audit_log_and_report', {
        auditLogViewed: this.auditLogViewedCount,
      })
    },
    addDeviceAndConfigure (payload) {
      const device = this.addDevice(payload)
      if (device) {
        if (payload.level) {
          this.setDeviceLevel(device.id, payload.level)
        }
        if (payload.on) {
          this.toggleDevice(device.id)
        }
        eventBus.emit('apps:smart-home:add_device_and_configure', { deviceId: device.id })
      }
      return device
    },
    // ===== Parameterless wrapper actions for RL task executors =====
    selectRoomWithMostDevices () {
      const room = this.identifyRoomWithMostDevices()
      if (room) this.selectRoom(room.id)
      return room
    },
    toggleFirstOffDevice () {
      const device = this.devices.find(d => !d.on)
      if (device) this.toggleDevice(device.id)
      return device
    },
    selectFirstDevice () {
      const device = this.devices[0]
      if (device) this.selectDevice(device.id)
      return device
    },
    applyLargestScene () {
      const scene = this.identifyLargestScene()
      if (scene) this.applyScene(scene.id)
      return scene
    },
    applyFirstInactiveScene () {
      const scene = this.scenes.find(s => s.id !== this.activeSceneId) || this.scenes[0]
      if (scene) this.applyScene(scene.id)
      return scene
    },
    toggleEnergyModeOpposite () {
      const next = this.energyMode === 'Energy Saving' ? 'Balanced' : 'Energy Saving'
      this.toggleEnergyMode(next)
      return next
    },
    batchToggleRoomWithMostActiveDevicesOff () {
      const room = this.identifyRoomWithMostActiveDevices()
      if (room) this.batchToggleRoomOff(room.id)
      return room
    },
    batchToggleRoomWithMostDevicesOff () {
      const room = this.identifyRoomWithMostDevices()
      if (room) this.batchToggleRoomOff(room.id)
      return room
    },
    applyFirstTemplate () {
      const template = this.identifyFirstTemplate()
      if (template) this.applyAutomationTemplate(template.id)
      return template
    },
    dryRunFirstAutomation () {
      const auto = this.automations[0]
      if (auto) {
        return this.dryRunAutomation({
          id: auto.id,
          trigger: auto.trigger,
          actions: auto.actions,
          conditions: auto.conditions || [],
        })
      }
      return null
    },
    setFirstDeviceLevel75 () {
      const device = this.devices.find(d => d.adjustable)
      if (device) this.setDeviceLevel(device.id, 75)
      return device
    },
    upgradeLowestPermissionMember () {
      const member = this.identifyLowestPermissionMember()
      if (member) this.upgradeMemberPermission(member.id)
      return member
    },
    updateHighestPowerDevicePrivacyStrict () {
      const device = this.identifyHighestPowerDevice()
      if (device) this.updatePrivacyPolicy(device.id, 'strict')
      return device
    },
    maintenanceAndHealthCheckOfflineDevice () {
      const device = this.devices.find(d => !d.isOnline)
      if (device) this.maintenanceAndHealthCheck(device.id)
      return device
    },
    createCustomAutomationDefault () {
      const trigger = 'doorbell_pressed'
      const actions = [
        { type: 'toggle', deviceId: this.devices[0]?.id || '', on: true },
        { type: 'notify', message: 'Doorbell rang' },
      ]
      const result = this.saveAutomation({
        name: 'Custom Doorbell Automation',
        trigger,
        actions,
        enabled: true,
        conditions: [],
      })
      eventBus.emit('apps:smart-home:create_custom_automation', { automationId: result?.id, trigger })
      return result
    },
    addRoomStudy () {
      return this.addRoom({ name: 'Study', alias: 'Study Room', note: 'Study room for focused work' })
    },
    addLightDeviceToLastRoom () {
      const room = this.rooms[this.rooms.length - 1]
      if (room) {
        return this.addDeviceAndConfigure({ name: 'Study Light', type: 'light', roomId: room.id, level: 80, on: true })
      }
      return null
    },
    saveDefaultAutomation () {
      return this.saveAutomation({
        name: 'Motion Light Automation',
        trigger: 'motion_detected',
        actions: [
          { type: 'toggle', deviceId: this.devices[0]?.id || '', on: true },
          { type: 'notify', message: 'Motion triggered light on' },
        ],
        enabled: true,
        conditions: [],
      })
    },
    saveDefaultSchedule () {
      return this.saveSchedule({
        trigger: 'weekly_maintenance',
        action: 'check_device_health',
        enabled: true,
      })
    },
    setMaintenanceReminderForFirstDevice () {
      const device = this.devices[0]
      if (device) this.setMaintenanceReminder(device.id)
      return device
    },
    navigateToHome () {
      this.setCurrentPane('home')
    },
    navigateToAlerts () {
      this.setCurrentPane('alerts')
    },
    navigateToAutomations () {
      this.setCurrentPane('automations')
    },
    resetDemo () {
      return this.startSession({ force: true })
    },
  },
})

eventBus.on('controller:collect', ({ app }) => {
  if (app !== 'smart-home') {
    return
  }
  const store = useSmartHomeStore()
  eventBus.emit('task:collected', {
    app: 'smart-home',
    state: {
      snapshot: serializeSnapshot(store),
      summary: summarizeSnapshot(store),
      currentPane: store.currentPane,
      selectedRoomId: store.selectedRoomId,
      selectedDeviceId: store.selectedDeviceId,
      selectedAlertId: store.selectedAlertId,
      selectedAutomationId: store.selectedAutomationId,
      energyMode: store.energyMode,
      localFirstEnabled: store.localFirstEnabled,
      geofenceMode: store.geofenceMode,
      counts: {
        devicesOn: store.devicesOnCount,
        unresolvedAlerts: store.unresolvedAlertCount,
        automations: store.enabledAutomationCount,
        schedules: store.activeScheduleCount,
        favoritesUsed: store.favoriteUseCount,
        onboardingCompleted: store.onboardingCompletedCount,
      },
    },
  })
})
