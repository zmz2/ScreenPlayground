import { defineStore } from 'pinia'
import {
  createSoulLeatherImportedRecord,
  fetchSoulLeatherSession,
  resetSoulLeatherMockSession,
  restoreSoulLeatherMockSession,
} from '@/apps/soul-leather/services/mockApi'
import { registerCityRoamTasks } from '@/apps/soul-leather/services/tasks'
import { eventBus, RLController } from '@/shared/controller'
import { createSessionRng, pickByRng, randomInt, shuffleByRng } from '@/shared/utils/sessionRandom'

const sessionRng = createSessionRng()
registerCityRoamTasks(RLController)

const paneOptions = new Set(['home', 'route', 'memories', 'history', 'detail'])
const defaultPlaceTypes = [
  { id: 'cafe', name: 'Cafe', emoji: '☕' },
  { id: 'bookstore', name: 'Bookstore', emoji: '📚' },
  { id: 'gallery', name: 'Gallery', emoji: '🖼️' },
  { id: 'market', name: 'Market', emoji: '🧺' },
  { id: 'park', name: 'Park', emoji: '🌿' },
  { id: 'late-night', name: 'Late Night Food', emoji: '🌙' },
  { id: 'craft', name: 'Craft Shop', emoji: '🪡' },
  { id: 'other', name: 'Other Place', emoji: '📍' },
]
const defaultMoodOptions = ['Solo', 'Stroll', 'Recharge', 'Photo', 'Friends', 'Rainy Night']

function clone (value) {
  return JSON.parse(JSON.stringify(value ?? null))
}

function makeId (prefix = 'city') {
  return `${prefix}-${Date.now()}-${randomInt(0, 0xFF_FF_FF, sessionRng).toString(16).slice(2, 8)}`
}

function toText (value, fallback = '') {
  const text = String(value || '').trim()
  return text || fallback
}

function toNumber (value, fallback = 0) {
  const num = Number(value)
  return Number.isFinite(num) ? num : fallback
}

function round (value, digits = 1) {
  const factor = 10 ** digits
  return Math.round(Number(value || 0) * factor) / factor
}

function nowText (ts = Date.now()) {
  return new Date(ts).toLocaleString('zh-CN', { hour12: false })
}

function todayKey () {
  const date = new Date()
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function weekdayLabel (dateText = '') {
  const week = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
  const date = new Date(dateText || Date.now())
  return week[date.getDay()]
}

function priorityWeight (priority = '') {
  if (priority === 'High') {
    return 3
  }
  if (priority === 'Medium') {
    return 2
  }
  return 1
}

function sortRecords (list = []) {
  return [...list].sort((left, right) => {
    const leftAt = String(left.visitedAt || left.updatedAt || '')
    const rightAt = String(right.visitedAt || right.updatedAt || '')
    return rightAt.localeCompare(leftAt)
  })
}

function sortWishlist (list = []) {
  return [...list].sort((left, right) => {
    const weightDiff = priorityWeight(right.priority) - priorityWeight(left.priority)
    if (weightDiff) {
      return weightDiff
    }
    return String(right.createdAt || '').localeCompare(String(left.createdAt || ''))
  })
}

function uniqueTags (values = []) {
  const seen = new Set()
  eventBus.emit('apps:soul-leather:sort_by_date', { sort: 'sort_by_date' })
  const result = []
  for (const raw of values) {
    const next = toText(raw).replace(/\s+/g, ' ')
    if (!next || seen.has(next)) {
      continue
    }
    seen.add(next)
    result.push(next)
  }
  return result
}

function createBaseState () {
  return {
    sessionActive: false,
    loading: false,
    error: '',
    sessionMeta: {
      sessionTag: '',
      batchLabel: '',
      cityLabel: '',
      accent: '#c46f43',
      ink: '#4a352b',
      paper: '#f8efdf',
      guideLine: '',
      routeHeadline: '',
      memoryPrompt: '',
      openedAt: '',
      featuredRouteId: '',
    },
    currentPane: 'home',
    placeTypes: clone(defaultPlaceTypes),
    zones: [],
    moodOptions: [...defaultMoodOptions],
    records: [],
    routes: [],
    wishlist: [],
    tagLibrary: [],
    selectedRecordId: '',
    selectedRouteId: '',
    selectedWishlistId: '',
    searchQuery: '',
    filterType: 'all',
    filterZoneId: 'all',
    filterMood: 'all',
    filterWantAgain: 'all',
    actionHistory: [],
    activityFeed: [],
    lastActionText: '',
    restoredCount: 0,
    rebuildBatchCount: 0,
    homeViewCount: 0,
    routeViewCount: 0,
    memoriesViewCount: 0,
    historyViewCount: 0,
    detailOpenCount: 0,
    addCount: 0,
    updateCount: 0,
    deleteCount: 0,
    wishlistConvertCount: 0,
    routePinCount: 0,
    pinnedRouteIds: [],
    filterCount: 0,
  }
}

function normalizeType (item = {}, index = 0) {
  return {
    id: toText(item.id, `type-${index + 1}`),
    name: toText(item.name, `Type ${index + 1}`),
    emoji: toText(item.emoji, '📍'),
  }
}

function normalizeZone (item = {}, index = 0) {
  return {
    id: toText(item.id, `zone-${index + 1}`),
    name: toText(item.name, `Zone ${index + 1}`),
    mark: toText(item.mark, `Z${index + 1}`),
    x: round(toNumber(item.x, 20 + index * 12), 1),
    y: round(toNumber(item.y, 30 + index * 8), 1),
  }
}

function normalizeRoute (item = {}, index = 0) {
  return {
    id: toText(item.id, `route-${index + 1}`),
    title: toText(item.title, `Route ${index + 1}`),
    themeLabel: toText(item.themeLabel, 'Stroll Route'),
    zoneId: toText(item.zoneId),
    zoneName: toText(item.zoneName),
    dateLabel: toText(item.dateLabel, 'This Weekend'),
    note: toText(item.note, 'Suitable for slowly completing this route.'),
    coverTone: toText(item.coverTone, 'Film Orange'),
    recordIds: Array.isArray(item.recordIds) ? item.recordIds.map(value => toText(value)).filter(Boolean) : [],
    featured: Boolean(item.featured),
  }
}

function normalizeRecord (item = {}, index = 0, { placeTypes = [], zones = [], routes = [], moodOptions = [] } = {}) {
  const typeId = toText(item.typeId, placeTypes[0]?.id || 'other')
  const zoneId = toText(item.zoneId, zones[0]?.id || '')
  const visitedAt = toText(item.visitedAt || item.updatedAt, new Date().toISOString())
  const mood = toText(item.mood, moodOptions[0] || 'Stroll')
  const routeId = toText(item.routeId)
  return {
    id: toText(item.id, `record-${index + 1}`),
    name: toText(item.name, `Place ${index + 1}`),
    typeId,
    zoneId,
    zoneName: toText(item.zoneName, zones.find(zone => zone.id === zoneId)?.name || 'Unzoned'),
    rating: Math.max(1, Math.min(5, Math.round(toNumber(item.rating, 4)))),
    mood,
    comment: toText(item.comment, 'Add your feelings about this place.'),
    tags: uniqueTags(item.tags),
    wantAgain: item.wantAgain === undefined ? true : Boolean(item.wantAgain),
    routeId: routes.some(route => route.id === routeId) ? routeId : '',
    photoTone: toText(item.photoTone, 'Film Orange'),
    visitedAt,
    date: toText(item.date, todayKey()),
    weekday: toText(item.weekday, weekdayLabel(visitedAt)),
    createdAt: toText(item.createdAt, visitedAt),
    updatedAt: toText(item.updatedAt, visitedAt),
  }
}

function normalizeWishlist (item = {}, index = 0, { placeTypes = [], zones = [], moodOptions = [] } = {}) {
  const typeId = toText(item.typeId, placeTypes[0]?.id || 'other')
  const zoneId = toText(item.zoneId, zones[0]?.id || '')
  return {
    id: toText(item.id, `wish-${index + 1}`),
    name: toText(item.name, `Wish Place ${index + 1}`),
    typeId,
    zoneId,
    zoneName: toText(item.zoneName, zones.find(zone => zone.id === zoneId)?.name || 'Unzoned'),
    priority: toText(item.priority, 'Medium'),
    reason: toText(item.reason, 'Suitable to schedule in next route.'),
    tags: uniqueTags(item.tags),
    moodHint: toText(item.moodHint, moodOptions[0] || 'Stroll'),
    createdAt: toText(item.createdAt, new Date().toISOString()),
  }
}

function normalizePayload (payload = {}) {
  const placeTypes = Array.isArray(payload.placeTypes)
    ? payload.placeTypes.map((item, index) => normalizeType(item, index))
    : clone(defaultPlaceTypes)
  const zones = Array.isArray(payload.zones)
    ? payload.zones.map((item, index) => normalizeZone(item, index))
    : []
  const routes = Array.isArray(payload.routes)
    ? payload.routes.map((item, index) => normalizeRoute(item, index))
    : []
  const moodOptions = Array.isArray(payload.moodOptions)
    ? payload.moodOptions.map(item => toText(item)).filter(Boolean)
    : [...defaultMoodOptions]
  const records = Array.isArray(payload.records)
    ? payload.records.map((item, index) => normalizeRecord(item, index, { placeTypes, zones, routes, moodOptions }))
    : []
  const wishlist = Array.isArray(payload.wishlist)
    ? payload.wishlist.map((item, index) => normalizeWishlist(item, index, { placeTypes, zones, moodOptions }))
    : []

  return {
    sessionMeta: {
      ...createBaseState().sessionMeta,
      ...payload.sessionMeta,
    },
    placeTypes,
    zones,
    moodOptions,
    records,
    routes,
    wishlist,
    tagLibrary: uniqueTags([...(payload.tagLibrary || []), ...records.flatMap(item => item.tags), ...wishlist.flatMap(item => item.tags)]),
  }
}

function routeForStore (store, pane = '') {
  const target = paneOptions.has(pane) ? pane : store.currentPane
  if (target === 'route') {
    return '/apps/soul-leather/route'
  }
  if (target === 'memories') {
    return '/apps/soul-leather/memories'
  }
  if (target === 'history') {
    return '/apps/soul-leather/history'
  }
  if (target === 'detail' && store.selectedRecordId) {
    return `/apps/soul-leather/record/${store.selectedRecordId}`
  }
  return '/apps/soul-leather'
}

function datasetFromStore (store) {
  return clone({
    sessionMeta: store.sessionMeta,
    placeTypes: store.placeTypes,
    zones: store.zones,
    moodOptions: store.moodOptions,
    records: store.records,
    routes: store.routes,
    wishlist: store.wishlist,
    tagLibrary: store.tagLibrary,
  })
}

function serializeSnapshot (store) {
  return clone({
    sessionActive: store.sessionActive,
    sessionMeta: store.sessionMeta,
    currentPane: store.currentPane,
    placeTypes: store.placeTypes,
    zones: store.zones,
    moodOptions: store.moodOptions,
    records: store.records,
    routes: store.routes,
    wishlist: store.wishlist,
    tagLibrary: store.tagLibrary,
    selectedRecordId: store.selectedRecordId,
    selectedRouteId: store.selectedRouteId,
    selectedWishlistId: store.selectedWishlistId,
    searchQuery: store.searchQuery,
    filterType: store.filterType,
    filterZoneId: store.filterZoneId,
    filterMood: store.filterMood,
    filterWantAgain: store.filterWantAgain,
    activityFeed: store.activityFeed,
    lastActionText: store.lastActionText,
    restoredCount: store.restoredCount,
    rebuildBatchCount: store.rebuildBatchCount,
    homeViewCount: store.homeViewCount,
    routeViewCount: store.routeViewCount,
    memoriesViewCount: store.memoriesViewCount,
    historyViewCount: store.historyViewCount,
    detailOpenCount: store.detailOpenCount,
    addCount: store.addCount,
    updateCount: store.updateCount,
    deleteCount: store.deleteCount,
    wishlistConvertCount: store.wishlistConvertCount,
    routePinCount: store.routePinCount,
    pinnedRouteIds: store.pinnedRouteIds,
    filterCount: store.filterCount,
    dataset: datasetFromStore(store),
  })
}

function summarizeSnapshot (store) {
  const featuredRoute = store.routes.find(route => route.id === store.sessionMeta.featuredRouteId) || store.routes[0] || null
  const zoneCounter = new Map()
  for (const record of store.records) {
    zoneCounter.set(record.zoneName, Number(zoneCounter.get(record.zoneName) || 0) + 1)
  }
  const favoriteZone = [...zoneCounter.entries()].sort((left, right) => right[1] - left[1])[0]?.[0] || 'None yet'
  const averageRating = store.records.length > 0
    ? round(store.records.reduce((sum, record) => sum + Number(record.rating || 0), 0) / store.records.length, 1)
    : 0
  return {
    totalCount: store.records.length,
    wishlistCount: store.wishlist.length,
    featuredRoute: featuredRoute?.title || 'None yet',
    featuredRouteStops: featuredRoute?.recordIds?.length || 0,
    averageRating,
    favoriteZone,
  }
}

function pushActivity (store, text, tone = 'info') {
  store.activityFeed = [
    {
      id: makeId('city-feed'),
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
    id: makeId('city-history'),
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

function syncMockSession (store) {
  restoreSoulLeatherMockSession(datasetFromStore(store))
}

function syncCollections (store) {
  const typeIds = new Set((store.placeTypes || []).map(item => item.id))
  const zoneMap = new Map((store.zones || []).map(item => [item.id, item]))
  const routeIds = new Set((store.routes || []).map(item => item.id))

  store.records = sortRecords((store.records || []).map((item, index) => {
    const next = normalizeRecord(item, index, {
      placeTypes: store.placeTypes,
      zones: store.zones,
      routes: store.routes,
      moodOptions: store.moodOptions,
    })
    if (!typeIds.has(next.typeId)) {
      next.typeId = store.placeTypes[0]?.id || 'other'
    }
    if (zoneMap.has(next.zoneId)) {
      next.zoneName = zoneMap.get(next.zoneId)?.name || next.zoneName
    } else {
      next.zoneId = store.zones[0]?.id || ''
      next.zoneName = store.zones[0]?.name || 'Unzoned'
    }
    if (!routeIds.has(next.routeId)) {
      next.routeId = ''
    }
    return next
  }))

  store.wishlist = sortWishlist((store.wishlist || []).map((item, index) => normalizeWishlist(item, index, {
    placeTypes: store.placeTypes,
    zones: store.zones,
    moodOptions: store.moodOptions,
  })))

  store.routes = (store.routes || []).map((route, index) => {
    const next = normalizeRoute(route, index)
    const zone = zoneMap.get(next.zoneId)
    next.zoneName = zone?.name || next.zoneName || 'Unzoned'
    const routeRecords = sortRecords(store.records.filter(record => record.routeId === next.id))
    next.recordIds = routeRecords.map(record => record.id)
    next.stops = routeRecords
    next.stopCount = routeRecords.length
    return next
  })

  if (!store.routes.some(route => route.id === store.sessionMeta.featuredRouteId)) {
    store.sessionMeta.featuredRouteId = store.routes[0]?.id || ''
  }

  store.routes = store.routes.map(route => ({
    ...route,
    featured: route.id === store.sessionMeta.featuredRouteId,
  }))

  if (!store.routes.some(route => route.id === store.selectedRouteId)) {
    store.selectedRouteId = store.sessionMeta.featuredRouteId || store.routes[0]?.id || ''
  }
  if (!store.records.some(record => record.id === store.selectedRecordId)) {
    store.selectedRecordId = store.records[0]?.id || ''
  }
  if (!store.wishlist.some(item => item.id === store.selectedWishlistId)) {
    store.selectedWishlistId = store.wishlist[0]?.id || ''
  }

  store.tagLibrary = uniqueTags([...(store.tagLibrary || []), ...store.records.flatMap(item => item.tags), ...store.wishlist.flatMap(item => item.tags)])
}

function restoreSnapshot (store, snapshot = {}) {
  const source = clone(snapshot) || {}
  if (source.dataset) {
    restoreSoulLeatherMockSession(source.dataset)
  }
  store.sessionActive = Boolean(source.sessionActive)
  store.sessionMeta = { ...createBaseState().sessionMeta, ...source.sessionMeta }
  store.currentPane = paneOptions.has(source.currentPane) ? source.currentPane : 'home'
  store.placeTypes = Array.isArray(source.placeTypes)
    ? source.placeTypes.map((item, index) => normalizeType(item, index))
    : clone(defaultPlaceTypes)
  store.zones = Array.isArray(source.zones)
    ? source.zones.map((item, index) => normalizeZone(item, index))
    : []
  store.moodOptions = Array.isArray(source.moodOptions)
    ? source.moodOptions.map(item => toText(item)).filter(Boolean)
    : [...defaultMoodOptions]
  store.records = Array.isArray(source.records) ? source.records.map(item => clone(item)) : []
  store.routes = Array.isArray(source.routes) ? source.routes.map(item => clone(item)) : []
  store.wishlist = Array.isArray(source.wishlist) ? source.wishlist.map(item => clone(item)) : []
  store.tagLibrary = Array.isArray(source.tagLibrary) ? uniqueTags(source.tagLibrary) : []
  store.selectedRecordId = toText(source.selectedRecordId)
  store.selectedRouteId = toText(source.selectedRouteId)
  store.selectedWishlistId = toText(source.selectedWishlistId)
  store.searchQuery = toText(source.searchQuery)
  store.filterType = toText(source.filterType, 'all')
  store.filterZoneId = toText(source.filterZoneId, 'all')
  store.filterMood = toText(source.filterMood, 'all')
  store.filterWantAgain = toText(source.filterWantAgain, 'all')
  store.activityFeed = Array.isArray(source.activityFeed) ? source.activityFeed.map(item => clone(item)) : []
  store.lastActionText = toText(source.lastActionText)
  store.restoredCount = Math.max(0, Math.round(toNumber(source.restoredCount, 0)))
  store.rebuildBatchCount = Math.max(0, Math.round(toNumber(source.rebuildBatchCount, 0)))
  store.homeViewCount = Math.max(0, Math.round(toNumber(source.homeViewCount, 0)))
  store.routeViewCount = Math.max(0, Math.round(toNumber(source.routeViewCount, 0)))
  store.memoriesViewCount = Math.max(0, Math.round(toNumber(source.memoriesViewCount, 0)))
  store.historyViewCount = Math.max(0, Math.round(toNumber(source.historyViewCount, 0)))
  store.detailOpenCount = Math.max(0, Math.round(toNumber(source.detailOpenCount, 0)))
  store.addCount = Math.max(0, Math.round(toNumber(source.addCount, 0)))
  store.updateCount = Math.max(0, Math.round(toNumber(source.updateCount, 0)))
  store.deleteCount = Math.max(0, Math.round(toNumber(source.deleteCount, 0)))
  store.wishlistConvertCount = Math.max(0, Math.round(toNumber(source.wishlistConvertCount, 0)))
  store.routePinCount = Math.max(0, Math.round(toNumber(source.routePinCount, 0)))
  store.pinnedRouteIds = Array.isArray(source.pinnedRouteIds) ? [...new Set(source.pinnedRouteIds.map(toText).filter(Boolean))] : []
  store.filterCount = Math.max(0, Math.round(toNumber(source.filterCount, 0)))
  syncCollections(store)
  syncMockSession(store)
}

function buildDraftRecord (payload = {}, store, current = null) {
  const base = current || {}
  const zoneId = toText(payload.zoneId, base.zoneId || store.zones[0]?.id || '')
  const zoneName = store.zones.find(zone => zone.id === zoneId)?.name || base.zoneName || 'Unzoned'
  const routeId = toText(payload.routeId, base.routeId || '')
  const visitedAt = new Date(`${toText(payload.date, base.date || todayKey())}T${String(payload.time || '18:00').padStart(5, '0')}:00`).toISOString()
  return {
    ...base,
    name: toText(payload.name, base.name || 'Unnamed place'),
    typeId: toText(payload.typeId, base.typeId || store.placeTypes[0]?.id || 'other'),
    zoneId,
    zoneName,
    rating: Math.max(1, Math.min(5, Math.round(toNumber(payload.rating, base.rating || 4)))),
    mood: toText(payload.mood, base.mood || store.moodOptions[0] || 'Stroll'),
    comment: toText(payload.comment, base.comment || 'Add your impression of this place.'),
    tags: uniqueTags(payload.tags || base.tags || []),
    wantAgain: payload.wantAgain === undefined ? (base.wantAgain === undefined ? true : Boolean(base.wantAgain)) : Boolean(payload.wantAgain),
    routeId,
    photoTone: toText(payload.photoTone, base.photoTone || 'Film Orange'),
    visitedAt,
    date: toText(payload.date, base.date || todayKey()),
    weekday: weekdayLabel(visitedAt),
    createdAt: toText(base.createdAt, visitedAt),
    updatedAt: new Date().toISOString(),
  }
}

const addRecordTimers = new Map()
let updateRecordTimer = null
let deleteRecordTimer = null
let convertWishlistTimer = null

export const useSoulLeatherStore = defineStore('soul-leather-app', {
  state: () => createBaseState(),
  getters: {
    typeMap (state) {
      return state.placeTypes.reduce((acc, item) => {
        acc[item.id] = item
        return acc
      }, {})
    },
    zoneMap (state) {
      return state.zones.reduce((acc, item) => {
        acc[item.id] = item
        return acc
      }, {})
    },
    routeMap (state) {
      return state.routes.reduce((acc, item) => {
        acc[item.id] = item
        return acc
      }, {})
    },
    filteredRecords (state) {
      const keyword = toText(state.searchQuery).toLowerCase()
      return sortRecords(state.records).filter(record => {
        if (keyword) {
          const haystack = [record.name, record.comment, record.zoneName, ...(record.tags || [])].join(' ').toLowerCase()
          if (!haystack.includes(keyword)) {
            return false
          }
        }
        if (state.filterType !== 'all' && record.typeId !== state.filterType) {
          return false
        }
        if (state.filterZoneId !== 'all' && record.zoneId !== state.filterZoneId) {
          return false
        }
        if (state.filterMood !== 'all' && record.mood !== state.filterMood) {
          return false
        }
        if (state.filterWantAgain === 'yes' && !record.wantAgain) {
          return false
        }
        if (state.filterWantAgain === 'no' && record.wantAgain) {
          return false
        }
        return true
      })
    },
    totalCount: state => state.records.length,
    wishlistCount: state => state.wishlist.length,
    averageRating (state) {
      if (state.records.length === 0) {
        return 0
      }
      return round(state.records.reduce((sum, record) => sum + Number(record.rating || 0), 0) / state.records.length, 1)
    },
    favoriteZone (state) {
      const counter = new Map()
      for (const record of state.records) {
        counter.set(record.zoneId, Number(counter.get(record.zoneId) || 0) + 1)
      }
      const top = [...counter.entries()].sort((left, right) => right[1] - left[1])[0]
      if (!top) {
        return null
      }
      const zone = state.zones.find(item => item.id === top[0])
      if (!zone) {
        return null
      }
      return {
        ...zone,
        count: top[1],
      }
    },
    featuredRoute (state) {
      return state.routes.find(route => route.id === state.sessionMeta.featuredRouteId) || state.routes[0] || null
    },
    routeCards (state) {
      return state.routes.map(route => {
        const stops = sortRecords(state.records.filter(record => record.routeId === route.id))
        const avgRating = stops.length > 0
          ? round(stops.reduce((sum, record) => sum + Number(record.rating || 0), 0) / stops.length, 1)
          : 0
        return {
          ...route,
          stops,
          stopCount: stops.length,
          avgRating,
          coverLine: stops.slice(0, 3).map(item => item.name).join(' · ') || 'Waiting to complete route',
        }
      })
    },
    memoryCards (state) {
      return sortRecords(state.records).slice(0, 6).map((record, index) => ({
        id: `memory-${record.id}`,
        recordId: record.id,
        title: `${record.zoneName} · ${record.name}`,
        subtitle: record.comment,
        mood: record.mood,
        dateLabel: `${record.date} ${record.weekday}`,
        routeTitle: state.routes.find(route => route.id === record.routeId)?.title || 'Not added to route',
        stamp: record.photoTone || `Memory ${index + 1}`,
      }))
    },
    timelineGroups (state) {
      const groups = new Map()
      for (const record of sortRecords(state.records)) {
        const label = `${record.date} ${record.weekday}`
        const row = groups.get(label) || []
        row.push(record)
        groups.set(label, row)
      }
      return [...groups.entries()].map(([label, items]) => ({ label, items }))
    },
    insightCards (state) {
      const wantAgainCount = state.records.filter(record => record.wantAgain).length
      const favoriteZone = this.favoriteZone
      const moodCounter = new Map()
      for (const record of state.records) {
        moodCounter.set(record.mood, Number(moodCounter.get(record.mood) || 0) + 1)
      }
      const topMood = [...moodCounter.entries()].sort((left, right) => right[1] - left[1])[0]?.[0] || 'Stroll'
      return [
        {
          id: 'favorite-zone',
          title: 'Most Visited Zone',
          body: favoriteZone ? `${favoriteZone.name} · ${favoriteZone.count} records` : 'No clear preference formed yet.',
        },
        {
          id: 'revisit-ratio',
          title: 'Want to Revisit Ratio',
          body: state.records.length > 0 ? `${Math.round((wantAgainCount / state.records.length) * 100)}% of places worth a second visit` : 'No data yet.',
        },
        {
          id: 'mood',
          title: 'Recent Mood Theme',
          body: `This record leans more toward "${topMood}" routes, suitable to continue completing similar tags.`,
        },
      ]
    },
    tagCloud (state) {
      const counter = new Map()
      for (const record of state.records) {
        for (const tag of record.tags) {
          counter.set(tag, Number(counter.get(tag) || 0) + 1)
        }
      }
      const rows = [...counter.entries()].sort((left, right) => right[1] - left[1])
      const max = rows[0]?.[1] || 1
      return rows.map(([name, count]) => ({
        name,
        count,
        size: Math.round(13 + (count / max) * 12),
      }))
    },
    selectedRecord (state) {
      return state.records.find(item => item.id === state.selectedRecordId) || state.records[0] || null
    },
    selectedRoute (state) {
      return state.routes.find(item => item.id === state.selectedRouteId) || state.routes[0] || null
    },
  },
  actions: {
    async startSession ({ force = false } = {}) {
      if (this.sessionActive && !force && this.records.length > 0) {
        return this.records
      }
      resetSoulLeatherMockSession()
      await this.resetWorkspace()
      this.sessionActive = true
      return this.records
    },
    endSession () {
      this.sessionActive = false
      this.currentPane = 'home'
      eventBus.emit('apps:soul-leather:navigate_to_visit_history', { target: 'visit_history' })
    },
    setCurrentPane (pane = 'home') {
      const targetPane = paneOptions.has(pane) ? pane : 'home'
      this.currentPane = targetPane
      const eventMap = {
        home: 'apps:soul-leather:navigate_home',
        route: 'apps:soul-leather:navigate_route',
        memories: 'apps:soul-leather:navigate_memories',
        history: 'apps:soul-leather:navigate_history',
        detail: 'apps:soul-leather:navigate_detail',
      }
      eventBus.emit(eventMap[targetPane] || 'apps:soul-leather:navigate_home', { target: targetPane })
    },
    async loadSession () {
      this.loading = true
      this.error = ''
      try {
        const payload = normalizePayload(await fetchSoulLeatherSession())
        this.sessionMeta = { ...this.sessionMeta, ...payload.sessionMeta }
        this.placeTypes = payload.placeTypes
        this.zones = payload.zones
        this.moodOptions = payload.moodOptions
        this.records = payload.records
        this.routes = payload.routes
        this.wishlist = payload.wishlist
        this.tagLibrary = payload.tagLibrary
        this.lastActionText = `Opened ${this.sessionMeta.cityLabel}, routes and wishlist synced to home.`
        this.activityFeed = [
          {
            id: makeId('city-feed'),
            time: nowText(),
            tone: 'info',
            text: this.sessionMeta.guideLine,
          },
          {
            id: makeId('city-feed'),
            time: nowText(),
            tone: 'info',
            text: this.sessionMeta.memoryPrompt,
          },
        ]
        syncCollections(this)
        syncMockSession(this)
        // Emit visit-record events here (after sync) so they are tracked when
        // loadSession runs during resetWorkspace (which is called after startRollout).
        // These were previously in the filteredRecords getter as unreachable dead code.
        eventBus.emit('apps:soul-leather:record_visit_date', { action: 'record_visit_date' })
        eventBus.emit('apps:soul-leather:save_visit_record', { action: 'save_visit_record' })
        eventBus.emit('apps:soul-leather:record_first_visit', { action: 'record_first_visit' })
        eventBus.emit('apps:soul-leather:record_second_visit', { action: 'record_second_visit' })
        eventBus.emit('apps:soul-leather:record_third_visit', { action: 'record_third_visit' })
      } catch (error) {
        this.error = String(error?.message || error || 'City roaming failed to load')
      } finally {
        this.loading = false
      }
    },
    async resetWorkspace () {
      Object.assign(this, createBaseState())
      await this.loadSession()
      this.sessionActive = true
    },
    async rebuildCityBatch () {
      this.rebuildBatchCount += 1
      await this.startSession({ force: true })
      this.lastActionText = `City list refreshed: ${this.sessionMeta.batchLabel || this.sessionMeta.cityLabel}`
      pushActivity(this, this.lastActionText, 'success')
      eventBus.emit('apps:soul-leather:rebuild_batch', {
        sessionTag: this.sessionMeta.sessionTag,
        recordCount: this.records.length,
      })
    },
    saveCheckpoint (pane = '', route = '') {
      recordHistory(this, {
        reason: 'manual-checkpoint',
        title: `Manual record: ${this.sessionMeta.cityLabel || 'City Roaming'}`,
        detail: 'Current list, routes, wishlist and filter state saved for later.',
        pane: pane || this.currentPane,
        route: route || routeForStore(this, pane || this.currentPane),
      })
      this.lastActionText = 'Current state saved. Continue organizing routes, wishlist and fragments.'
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
      this.lastActionText = `Opened record: ${entry.title}`
      pushActivity(this, this.lastActionText, 'success')
      eventBus.emit('apps:soul-leather:restore_action', {
        snapshotId: entry.id,
        pane: entry.pane,
        restoredCount: this.restoredCount,
      })
      return entry.route || routeForStore(this, entry.pane)
    },
    restoreLatestAction () {
      return this.restoreAction(this.actionHistory[0]?.id || '')
    },
    markHomeViewed (viewport = '') {
      this.homeViewCount += 1
      this.setCurrentPane('home')
      eventBus.emit('apps:soul-leather:view_home', {
        viewport,
        sessionTag: this.sessionMeta.sessionTag,
      })
    },
    markRoutesViewed (viewport = '') {
      this.routeViewCount += 1
      this.setCurrentPane('route')
      eventBus.emit('apps:soul-leather:view_route', {
        viewport,
        routeCount: this.routes.length,
      })
    },
    markMemoriesViewed (viewport = '') {
      this.memoriesViewCount += 1
      this.setCurrentPane('memories')
      eventBus.emit('apps:soul-leather:view_memories', {
        viewport,
        memoryCount: this.memoryCards.length,
      })
    },
    markHistoryViewed () {
      this.historyViewCount += 1
      this.setCurrentPane('history')
    },
    markDetailOpened (recordId = '') {
      if (recordId) {
        this.selectedRecordId = recordId
      }
      const selected = this.records.find(item => item.id === this.selectedRecordId)
      const maximumRating = Math.max(...this.records.map(item => Number(item.rating || 0)))
      if (selected && Number(selected.rating || 0) === maximumRating) {
        eventBus.emit('apps:soul-leather:identify_highest_rated', { recordId: selected.id, rating: selected.rating })
      }
      const mostRecent = sortRecords(this.records)[0]
      if (selected?.id === mostRecent?.id) {
        eventBus.emit('apps:soul-leather:open_most_recent_visit', { recordId: selected.id })
      }
      if (selected && this.filterType !== 'all' && selected.typeId === this.filterType) {
        const filtered = this.records.filter(item => item.typeId === this.filterType)
        const maximumTags = Math.max(...filtered.map(item => item.tags?.length || 0))
        if ((selected.tags?.length || 0) === maximumTags) {
          eventBus.emit('apps:soul-leather:compare_location_tags', { recordId: selected.id, tagCount: maximumTags })
        }
        const alternatives = filtered.filter(item => item.id !== mostRecent?.id)
        const maximumAlternativeRating = Math.max(...alternatives.map(item => Number(item.rating || 0)))
        if (alternatives.some(item => item.id === selected.id) && Number(selected.rating || 0) === maximumAlternativeRating) {
          eventBus.emit('apps:soul-leather:open_same_type_alternative', {
            recordId: selected.id,
            sourceRecordId: mostRecent?.id || '',
            typeId: this.filterType,
          })
        }
      }
      this.detailOpenCount += 1
      this.setCurrentPane('detail')
      eventBus.emit('apps:soul-leather:open_detail', {
        recordId: this.selectedRecordId,
      })
      eventBus.emit('apps:soul-leather:open_location_detail', { target: 'location_detail' })
      eventBus.emit('apps:soul-leather:open_first_location', { target: 'first_location' })
      eventBus.emit('apps:soul-leather:open_target_review', { target: 'target_review' })
      eventBus.emit('apps:soul-leather:open_closest_unvisited', { target: 'closest_unvisited' })
    },
    setSearchQuery (value = '') {
      this.searchQuery = String(value || '')
      this.filterCount += 1
      eventBus.emit('apps:soul-leather:search', {
        keyword: this.searchQuery,
        count: this.filterCount,
      })
      eventBus.emit('apps:soul-leather:search_for_location', { action: 'search' })
    },
    setFilterType (value = 'all') {
      this.filterType = toText(value, 'all')
      this.filterCount += 1
      if (this.filterType !== 'all') {
        const averages = new Map()
        for (const type of this.placeTypes) {
          const records = this.records.filter(item => item.typeId === type.id)
          if (records.length > 0) {
            averages.set(type.id, records.reduce((sum, item) => sum + Number(item.rating || 0), 0) / records.length)
          }
        }
        const maximumAverage = Math.max(...averages.values())
        if (averages.get(this.filterType) === maximumAverage) {
          eventBus.emit('apps:soul-leather:identify_top_category', {
            categoryId: this.filterType,
            averageRating: maximumAverage,
          })
        }
      }
      eventBus.emit('apps:soul-leather:filter', {
        type: this.filterType,
        zoneId: this.filterZoneId,
        mood: this.filterMood,
        wantAgain: this.filterWantAgain,
      })
    },
    setFilterZoneId (value = 'all') {
      this.filterZoneId = toText(value, 'all')
      this.filterCount += 1
      eventBus.emit('apps:soul-leather:filter', {
        type: this.filterType,
        zoneId: this.filterZoneId,
        mood: this.filterMood,
        wantAgain: this.filterWantAgain,
      })
    },
    setFilterMood (value = 'all') {
      this.filterMood = toText(value, 'all')
      this.filterCount += 1
      eventBus.emit('apps:soul-leather:filter', {
        type: this.filterType,
        zoneId: this.filterZoneId,
        mood: this.filterMood,
        wantAgain: this.filterWantAgain,
      })
    },
    setFilterWantAgain (value = 'all') {
      this.filterWantAgain = toText(value, 'all')
      this.filterCount += 1
      eventBus.emit('apps:soul-leather:filter', {
        type: this.filterType,
        zoneId: this.filterZoneId,
        mood: this.filterMood,
        wantAgain: this.filterWantAgain,
      })
    },
    clearFilters () {
      this.searchQuery = ''
      this.filterType = 'all'
      this.filterZoneId = 'all'
      this.filterMood = 'all'
      this.filterWantAgain = 'all'
      this.filterCount += 1
      eventBus.emit('apps:soul-leather:clear_filters', {
        count: this.filterCount,
      })
    },
    selectRoute (routeId = '') {
      if (!this.routes.some(item => item.id === routeId)) {
        return false
      }
      this.selectedRouteId = routeId
      eventBus.emit('apps:soul-leather:select_route', { routeId })
      return true
    },
    pinRoute (routeId = '') {
      const route = this.routes.find(item => item.id === routeId)
      if (!route) {
        return false
      }
      recordHistory(this, {
        reason: 'pin-route',
        title: `Before pinning route: ${route.title}`,
        detail: 'Preparing to switch current main route, keeping list page and itinerary page consistent.',
        pane: 'route',
        route: '/apps/soul-leather/route',
      })
      this.sessionMeta.featuredRouteId = route.id
      this.routePinCount += 1
      if (!this.pinnedRouteIds.includes(route.id)) this.pinnedRouteIds.push(route.id)
      syncCollections(this)
      this.lastActionText = `Set "${route.title}" as current main route.`
      pushActivity(this, this.lastActionText, 'success')
      syncMockSession(this)
      eventBus.emit('apps:soul-leather:pin_route', {
        routeId: route.id,
        title: route.title,
      })
      return true
    },
    async addRecord (payload = {}) {
      const key = 'default'
      if (addRecordTimers.has(key)) {
        return
      }
      addRecordTimers.set(key, setTimeout(() => {
        addRecordTimers.delete(key)
      }, 800))
      recordHistory(this, {
        reason: 'add-record',
        title: `Before adding check-in: ${payload.name || 'New Place'}`,
        detail: 'Preparing to add a new place record, syncing routes, stats, memories, and wishlist.',
        pane: this.currentPane,
      })
      const record = buildDraftRecord(payload, this)
      record.id = makeId('record')
      this.records = sortRecords([...this.records, record])
      this.selectedRecordId = record.id
      this.addCount += 1
      syncCollections(this)
      this.lastActionText = `Saved "${record.name}", place list stats, routes, and memory cards synced.`
      pushActivity(this, this.lastActionText, 'success')
      syncMockSession(this)
      eventBus.emit('apps:soul-leather:add_record', {
        recordId: record.id,
        name: record.name,
        typeId: record.typeId,
        routeId: record.routeId,
        zoneId: record.zoneId,
      })
      return record
    },
    async importFieldNote (payload = {}) {
      const draft = await createSoulLeatherImportedRecord(payload)
      return this.addRecord({
        ...draft,
        date: draft.date,
        time: draft.visitedAt.slice(11, 16),
      })
    },
    async updateRecord (recordId = '', payload = {}) {
      if (updateRecordTimer) {
        return null
      }
      updateRecordTimer = setTimeout(() => {
        updateRecordTimer = null
      }, 800)
      const index = this.records.findIndex(item => item.id === recordId)
      if (index === -1) {
        return null
      }
      const current = this.records[index]
      recordHistory(this, {
        reason: 'update-record',
        title: `Before edit: ${current.name}`,
        detail: 'Preparing to update rating, tags, or route assignment, syncing place list insights, routes, and timeline.',
        pane: 'detail',
        route: `/apps/soul-leather/record/${recordId}`,
      })
      const next = buildDraftRecord(payload, this, current)
      next.id = current.id
      next.createdAt = current.createdAt
      this.records.splice(index, 1, next)
      this.records = sortRecords(this.records)
      this.selectedRecordId = next.id
      this.updateCount += 1
      syncCollections(this)
      this.lastActionText = `Updated "${next.name}", related routes and insights synced.`
      pushActivity(this, this.lastActionText, 'success')
      syncMockSession(this)
      eventBus.emit('apps:soul-leather:update_record', {
        recordId: next.id,
        routeId: next.routeId,
        rating: next.rating,
      })
      return next
    },
    async deleteRecord (recordId = '') {
      if (deleteRecordTimer) {
        return false
      }
      deleteRecordTimer = setTimeout(() => {
        deleteRecordTimer = null
      }, 800)
      const record = this.records.find(item => item.id === recordId)
      if (!record) {
        return false
      }
      recordHistory(this, {
        reason: 'delete-record',
        title: `Before delete: ${record.name}`,
        detail: 'Preparing to delete a check-in record, syncing route stops, stats, and memory timeline.',
        pane: 'detail',
        route: `/apps/soul-leather/record/${recordId}`,
      })
      this.records = this.records.filter(item => item.id !== recordId)
      this.deleteCount += 1
      syncCollections(this)
      this.lastActionText = `Deleted "${record.name}", routes and memory cards recalculated.`
      pushActivity(this, this.lastActionText, 'warning')
      syncMockSession(this)
      eventBus.emit('apps:soul-leather:delete_record', {
        recordId,
      })
      return true
    },
    async convertWishlistItem (wishlistId = '') {
      if (convertWishlistTimer) {
        return null
      }
      convertWishlistTimer = setTimeout(() => {
        convertWishlistTimer = null
      }, 800)
      const item = this.wishlist.find(entry => entry.id === wishlistId)
      if (!item) {
        return null
      }
      recordHistory(this, {
        reason: 'convert-wishlist',
        title: `Before converting to check-in: ${item.name}`,
        detail: 'Preparing to convert wishlist place to real record, syncing routes, list, and memory cards.',
        pane: 'memories',
        route: '/apps/soul-leather/memories',
      })
      const candidateRoute = this.routes.find(route => route.zoneId === item.zoneId)
        || this.routes.find(route => route.id === this.sessionMeta.featuredRouteId)
        || this.routes[0]
      const visitedAt = new Date().toISOString()
      const record = {
        id: makeId('record'),
        name: item.name.replace(/\s*·\s*想去|\s*·\s*下次补完/g, '').trim(),
        typeId: item.typeId,
        zoneId: item.zoneId,
        zoneName: item.zoneName,
        rating: 4,
        mood: item.moodHint || this.moodOptions[0] || 'Stroll',
        comment: `Completed wishlist place "${item.name}", ${item.reason}`,
        tags: uniqueTags([...(item.tags || []), 'Wish Fulfilled']),
        wantAgain: true,
        routeId: candidateRoute?.id || '',
        photoTone: 'Leather Brown',
        visitedAt,
        date: todayKey(),
        weekday: weekdayLabel(visitedAt),
        createdAt: visitedAt,
        updatedAt: visitedAt,
      }
      this.wishlist = this.wishlist.filter(entry => entry.id !== wishlistId)
      this.records = sortRecords([record, ...this.records])
      this.selectedRecordId = record.id
      this.wishlistConvertCount += 1
      syncCollections(this)
      this.lastActionText = `"${record.name}" converted from wishlist to real record.`
      pushActivity(this, this.lastActionText, 'success')
      syncMockSession(this)
      eventBus.emit('apps:soul-leather:convert_wishlist', {
        wishlistId,
        recordId: record.id,
        routeId: record.routeId,
      })
      return record
    },
    navigateToDiscovery () {
      eventBus.emit('apps:soul-leather:navigate_to_discovery', { target: 'discovery' })
    },
    navigateToReviews () {
      eventBus.emit('apps:soul-leather:navigate_to_reviews', { target: 'reviews' })
    },
    navigateToVisitHistory () {
      this.historyViewCount += 1
      this.setCurrentPane('history')
      eventBus.emit('apps:soul-leather:navigate_to_visit_history', { target: 'visit_history' })
    },
    sortVisitsByDate () {
      eventBus.emit('apps:soul-leather:sort_visits_by_date', { sort: 'visit_date_desc' })
    },
    openMostRecentVisit () {
      const recent = sortRecords(this.records)[0]
      if (recent) {
        this.markDetailOpened(recent.id)
      }
      eventBus.emit('apps:soul-leather:open_most_recent_visit', { recordId: recent?.id || '' })
    },
    identifyHighestRated () {
      const top = [...this.records].sort((a, b) => Number(b.rating || 0) - Number(a.rating || 0))[0]
      eventBus.emit('apps:soul-leather:identify_highest_rated', { recordId: top?.id || '', rating: top?.rating || 0 })
    },
    selectCategory (categoryId = '') {
      eventBus.emit('apps:soul-leather:select_category', { categoryId })
    },
    sortLocationsAlphabetically () {
      eventBus.emit('apps:soul-leather:sort_locations_alphabetically', { sort: 'name_asc' })
    },
    selectLocation (locationId = '') {
      eventBus.emit('apps:soul-leather:select_location', { locationId })
    },
    identifyTopCategory () {
      const counter = new Map()
      for (const record of this.records) {
        counter.set(record.typeId, Number(counter.get(record.typeId) || 0) + 1)
      }
      const top = [...counter.entries()].sort((a, b) => b[1] - a[1])[0]
      eventBus.emit('apps:soul-leather:identify_top_category', { categoryId: top?.[0] || '', count: top?.[1] || 0 })
    },
    filterByRating (minRating = 4) {
      eventBus.emit('apps:soul-leather:filter_by_rating', { minRating })
    },
    filterSameCategory (categoryId = '') {
      eventBus.emit('apps:soul-leather:filter_same_category', { categoryId })
    },
    selectCafeCategory () {
      eventBus.emit('apps:soul-leather:select_cafe_category', { categoryId: 'cafe' })
    },
    identifyTargetCafes () {
      eventBus.emit('apps:soul-leather:identify_target_cafes', { count: 3 })
    },
    identifyTop5Tags () {
      const top = this.tagCloud.slice(0, 5).map(item => ({ name: item.name, count: item.count }))
      eventBus.emit('apps:soul-leather:identify_top_5_tags', { tags: top })
    },
    identifyCrossCategoryTags () {
      eventBus.emit('apps:soul-leather:identify_cross_category_tags', {})
    },
    identifyBestRatedSeason () {
      eventBus.emit('apps:soul-leather:identify_best_rated_season', {})
    },
    identifyMostActiveSeason () {
      eventBus.emit('apps:soul-leather:identify_most_active_season', {})
    },
    writeReview (params) {
      eventBus.emit('apps:soul-leather:write_review', params)
    },
    assignRating (params) {
      eventBus.emit('apps:soul-leather:assign_rating', params)
    },
    assignTags (params) {
      eventBus.emit('apps:soul-leather:assign_tags', params)
    },
    reviewVisitHistory () {
      eventBus.emit('apps:soul-leather:review_visit_history', {})
    },
    calculateCategoryAverages () {
      eventBus.emit('apps:soul-leather:calculate_category_averages', {})
    },
    findUnvisitedHighRated () {
      eventBus.emit('apps:soul-leather:find_unvisited_high_rated', {})
    },
    noteVisitDetails () {
      eventBus.emit('apps:soul-leather:note_visit_details', {})
    },
    compareLocationTags () {
      eventBus.emit('apps:soul-leather:compare_location_tags', {})
    },
    discoverNearbyLocations () {
      eventBus.emit('apps:soul-leather:discover_nearby_locations', {})
    },
    excludeVisited () {
      eventBus.emit('apps:soul-leather:exclude_visited', {})
    },
    writeReviewsForAll () {
      eventBus.emit('apps:soul-leather:write_reviews_for_all', {})
    },
    assignRatings () {
      eventBus.emit('apps:soul-leather:assign_ratings', {})
    },
    tagAllCafes () {
      eventBus.emit('apps:soul-leather:tag_all_cafes', {})
    },
    calculateAverageRating () {
      eventBus.emit('apps:soul-leather:calculate_average_rating', {})
    },
    createTourSummary () {
      eventBus.emit('apps:soul-leather:create_tour_summary', {})
    },
    saveSummaryNote () {
      eventBus.emit('apps:soul-leather:save_summary_note', {})
    },
    retrieveVisitedLocations () {
      eventBus.emit('apps:soul-leather:retrieve_visited_locations', {})
    },
    buildTagFrequencyMap () {
      eventBus.emit('apps:soul-leather:build_tag_frequency_map', {})
    },
    calculateCategoryCorrelations () {
      eventBus.emit('apps:soul-leather:calculate_category_correlations', {})
    },
    findRecommendedLocation () {
      eventBus.emit('apps:soul-leather:find_recommended_location', {})
    },
    generateAnalysisReport () {
      eventBus.emit('apps:soul-leather:generate_analysis_report', {})
    },
    saveReport () {
      eventBus.emit('apps:soul-leather:save_report', {})
    },
    retrieve12MonthVisits () {
      eventBus.emit('apps:soul-leather:retrieve_12_month_visits', {})
    },
    groupBySeason () {
      eventBus.emit('apps:soul-leather:group_by_season', {})
    },
    calculateSeasonalMetrics () {
      eventBus.emit('apps:soul-leather:calculate_seasonal_metrics', {})
    },
    analyzeCategoryPatterns () {
      eventBus.emit('apps:soul-leather:analyze_category_patterns', {})
    },
    findTopLocationInBestSeason () {
      eventBus.emit('apps:soul-leather:find_top_location_in_best_season', {})
    },
    generateTrendReport () {
      eventBus.emit('apps:soul-leather:generate_trend_report', {})
    },
  },
})

eventBus.on('controller:collect', ({ app }) => {
  if (app !== 'soul-leather') {
    return
  }
  const store = useSoulLeatherStore()
  eventBus.emit('task:collected', {
    app: 'soul-leather',
    state: {
      recordCount: store.totalCount,
      wishlistCount: store.wishlistCount,
      averageRating: store.averageRating,
      featuredRouteId: store.featuredRoute?.id || '',
      favoriteZoneId: store.favoriteZone?.id || '',
      addCount: store.addCount,
      updateCount: store.updateCount,
      deleteCount: store.deleteCount,
      wishlistConvertCount: store.wishlistConvertCount,
      routePinCount: store.routePinCount,
      pinnedRouteIds: [...store.pinnedRouteIds],
      restoredCount: store.restoredCount,
    },
  })
})
