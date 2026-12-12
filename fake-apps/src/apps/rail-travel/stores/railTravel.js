import { defineStore } from 'pinia'
import { eventBus } from '@/shared/controller'
import { createSessionRng, pickByRng, randomInt, shuffleByRng } from '@/shared/utils/sessionRandom'

const sessionRng = createSessionRng()
const TRAIN_TYPES = ['G', 'D', 'C', 'T', 'K']
const SORT_OPTIONS = ['Departure Time', 'Shortest Duration', 'Lowest Price']
const LAST_SESSION_KEY = 'rail-travel:last-session'
const PANE_OPTIONS = new Set(['home', 'search', 'checkout', 'orders', 'passengers', 'service'])

const SESSION_SCENARIOS = [
  {
    id: 'commute-rush',
    label: 'Weekday Morning Rush',
    tone: 'Seat availability fluctuates quickly during rush hour. Focus on departure time, remaining tickets, and gate rhythm.',
    accent: '#ffb347',
  },
  {
    id: 'holiday-return',
    label: 'Post-Holiday Return',
    tone: 'High return demand, direct trains are tight. Waitlist and refunds/changes are more frequent.',
    accent: '#f48363',
  },
  {
    id: 'night-run',
    label: 'Night Train',
    tone: 'More night trains available. Sleeper and cross-day arrival options are worth comparing.',
    accent: '#83a7ff',
  },
  {
    id: 'weekend-leisure',
    label: 'Weekend Leisure',
    tone: 'Popular short-distance routes are more active. Price differences and shortest duration have more decision value.',
    accent: '#8ed0b2',
  },
]

const STATION_POOL = [
  { name: 'Beijing West', lat: 39.895, lon: 116.321 },
  { name: 'Beijing South', lat: 39.871, lon: 116.379 },
  { name: 'Shanghai Hongqiao', lat: 31.197, lon: 121.327 },
  { name: 'Shanghai South', lat: 31.156, lon: 121.429 },
  { name: 'Guangzhou South', lat: 22.989, lon: 113.269 },
  { name: 'Shenzhen North', lat: 22.609, lon: 114.029 },
  { name: 'Chengdu East', lat: 30.612, lon: 104.141 },
  { name: 'Xi\'an North', lat: 34.379, lon: 108.94 },
  { name: 'Wuhan', lat: 30.608, lon: 114.42 },
  { name: 'Hangzhou East', lat: 30.294, lon: 120.212 },
  { name: 'Nanjing South', lat: 31.98, lon: 118.8 },
  { name: 'Suzhou North', lat: 31.43, lon: 120.64 },
  { name: 'Tianjin West', lat: 39.153, lon: 117.16 },
  { name: 'Chongqing North', lat: 29.618, lon: 106.551 },
  { name: 'Zhengzhou East', lat: 34.757, lon: 113.79 },
  { name: 'Changsha South', lat: 28.146, lon: 113.087 },
  { name: 'Hefei South', lat: 31.794, lon: 117.285 },
  { name: 'Jinan West', lat: 36.654, lon: 116.89 },
  { name: 'Qingdao North', lat: 36.17, lon: 120.37 },
  { name: 'Xiamen North', lat: 24.64, lon: 118.06 },
  { name: 'Fuzhou South', lat: 25.94, lon: 119.38 },
  { name: 'Nanchang West', lat: 28.62, lon: 115.86 },
  { name: 'Kunming South', lat: 24.88, lon: 102.86 },
  { name: 'Guiyang North', lat: 26.62, lon: 106.65 },
  { name: 'Nanning East', lat: 22.82, lon: 108.43 },
  { name: 'Lanzhou West', lat: 36.06, lon: 103.73 },
  { name: 'Urumqi', lat: 43.82, lon: 87.62 },
  { name: 'Shenyang North', lat: 41.82, lon: 123.43 },
  { name: 'Dalian North', lat: 38.97, lon: 121.61 },
  { name: 'Changchun West', lat: 43.84, lon: 125.26 },
  { name: 'Harbin West', lat: 45.72, lon: 126.61 },
  { name: 'Shijiazhuang', lat: 38.04, lon: 114.47 },
  { name: 'Taiyuan South', lat: 37.8, lon: 112.57 },
  { name: 'Hohhot East', lat: 40.83, lon: 111.72 },
  { name: 'Yinchuan', lat: 38.47, lon: 106.27 },
  { name: 'Xining', lat: 36.62, lon: 101.78 },
  { name: 'Haikou East', lat: 20.03, lon: 110.34 },
  { name: 'Sanya', lat: 18.25, lon: 109.5 },
  { name: 'Ningbo', lat: 29.87, lon: 121.55 },
  { name: 'Wenzhou South', lat: 27.99, lon: 120.68 },
  { name: 'Wuxi East', lat: 31.59, lon: 120.46 },
  { name: 'Changzhou North', lat: 31.85, lon: 119.96 },
  { name: 'Jiaxing South', lat: 30.72, lon: 120.76 },
  { name: 'Xuzhou East', lat: 34.26, lon: 117.29 },
  { name: 'Luoyang Longmen', lat: 34.62, lon: 112.46 },
  { name: 'Kaifeng North', lat: 34.81, lon: 114.35 },
  { name: 'Yichang East', lat: 30.67, lon: 111.32 },
  { name: 'Xiangyang East', lat: 32.07, lon: 112.18 },
  { name: 'Ganzhou West', lat: 25.82, lon: 114.93 },
  { name: 'Zhuhai', lat: 22.27, lon: 113.58 },
  { name: 'Foshan West', lat: 23.07, lon: 113.02 },
  { name: 'Dongguan South', lat: 22.91, lon: 113.99 },
  { name: 'Huizhou South', lat: 22.78, lon: 114.47 },
  { name: 'Quanzhou South', lat: 24.86, lon: 118.67 },
  { name: 'Shantou', lat: 23.35, lon: 116.68 },
  { name: 'Liuzhou', lat: 24.31, lon: 109.41 },
  { name: 'Guilin North', lat: 25.32, lon: 110.31 },
]

const DEFAULT_PASSENGERS = [
  { id: 'p-1', name: 'Zhang Chen', certType: 'ID Card', certNo: '420106199107126812', phone: '13812345678', preference: 'Window' },
  { id: 'p-2', name: 'Li Nan', certType: 'ID Card', certNo: '320311199312090023', phone: '13922345678', preference: 'Aisle' },
  { id: 'p-3', name: 'Wang Ning', certType: 'ID Card', certNo: '510107199805188671', phone: '13732345678', preference: 'Lower Berth' },
]

const seatCatalog = {
  G: ['Second Class', 'First Class', 'Business Class', 'No Seat'],
  D: ['Second Class', 'First Class', 'Sleeper', 'No Seat'],
  C: ['Second Class', 'First Class', 'No Seat'],
  T: ['Hard Seat', 'Hard Sleeper', 'Soft Sleeper'],
  K: ['Hard Seat', 'Hard Sleeper', 'Soft Sleeper'],
}

const seatFactor = {
  'No Seat': 0.85,
  'Hard Seat': 0.9,
  'Second Class': 1,
  'First Class': 1.55,
  'Business Class': 2.85,
  'Hard Sleeper': 1.25,
  'Soft Sleeper': 1.65,
}

const typeSpeed = {
  G: 300,
  D: 230,
  C: 180,
  T: 125,
  K: 95,
}

function clone (value) {
  return JSON.parse(JSON.stringify(value ?? null))
}

function uid (prefix = 'id') {
  return `${prefix}-${Date.now()}-${randomInt(0, 0xFF_FF_FF, sessionRng).toString(16).slice(2, 8)}`
}

function makeHistoryId (prefix = 'rail-history') {
  return `${prefix}-${Date.now()}-${randomInt(0, 0xFF_FF_FF, sessionRng).toString(16).slice(2, 8)}`
}

function randomFloat (min, max) {
  return min + Math.random() * (max - min)
}

function sample (list = []) {
  if (!Array.isArray(list) || list.length === 0) {
    return null
  }
  return list[randomInt(0, list.length - 1)]
}

function sampleMany (list = [], count = 1) {
  const pool = [...list]
  const out = []
  while (pool.length > 0 && out.length < count) {
    const index = randomInt(0, pool.length - 1)
    out.push(pool[index])
    pool.splice(index, 1)
  }
  return out
}

function toDateKey (date = new Date()) {
  const d = new Date(date)
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

function toTimeText (totalMinutes = 0) {
  const mins = ((Math.round(totalMinutes) % (24 * 60)) + (24 * 60)) % (24 * 60)
  const hh = String(Math.floor(mins / 60)).padStart(2, '0')
  const mm = String(mins % 60).padStart(2, '0')
  return `${hh}:${mm}`
}

function durationText (minutes = 0) {
  const mins = Math.max(1, Math.round(minutes))
  const hh = Math.floor(mins / 60)
  const mm = mins % 60
  if (hh <= 0) {
    return `${mm}min`
  }
  return `${hh}h${mm}min`
}

function money (value = 0) {
  const n = Number(value || 0)
  return `¥${n.toFixed(1)}`
}

function nowText () {
  return new Date().toLocaleString('en-US', { hour12: false })
}

function addDays (date = new Date(), days = 0) {
  const copy = new Date(date)
  copy.setDate(copy.getDate() + Number(days || 0))
  return copy
}

function nextMondayKey (date = new Date()) {
  const copy = new Date(date)
  const add = (1 + 7 - copy.getDay()) % 7 || 7
  copy.setDate(copy.getDate() + add)
  return toDateKey(copy)
}

function roundHalf (value = 0) {
  return Math.round(Number(value || 0) * 2) / 2
}

function haversineKm (a, b) {
  const lat1 = (Number(a.lat) * Math.PI) / 180
  const lon1 = (Number(a.lon) * Math.PI) / 180
  const lat2 = (Number(b.lat) * Math.PI) / 180
  const lon2 = (Number(b.lon) * Math.PI) / 180
  const dLat = lat2 - lat1
  const dLon = lon2 - lon1
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2
  const c = 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h))
  return 6371 * c
}

function trainNo (type = 'G') {
  const length = type === 'G' || type === 'D' ? randomInt(3, 4) : randomInt(2, 4)
  let num = ''
  for (let i = 0; i < length; i += 1) {
    num += String(randomInt(0, 9))
  }
  return `${type}${num}`
}

function gateNo () {
  return `${sample(['A', 'B', 'C', 'D'])}${randomInt(1, 18)}`
}

function seatNo () {
  return `${String(randomInt(1, 16)).padStart(2, '0')}Car${String(randomInt(1, 18)).padStart(2, '0')}${sample(['A', 'B', 'C', 'D', 'F'])}`
}

function stationByName (name = '') {
  return STATION_POOL.find(item => item.name === name) || null
}

function buildRouteDistance (fromName, toName) {
  const from = stationByName(fromName)
  const to = stationByName(toName)
  if (!from || !to) {
    return randomInt(180, 1600)
  }
  return Math.max(60, haversineKm(from, to) * randomFloat(0.95, 1.35))
}

function generateSeats (type, distanceKm) {
  const grades = seatCatalog[type] || ['Second Class', 'First Class']
  const pickCount = Math.min(grades.length, randomInt(2, Math.min(4, grades.length)))
  const selected = sampleMany(grades, pickCount)
  const basePrice = Math.max(38, distanceKm * randomFloat(0.32, 0.42))

  return selected.map(label => {
    const factor = seatFactor[label] || 1
    const price = roundHalf(basePrice * factor * randomFloat(0.92, 1.08))
    let remaining = randomInt(0, 200)
    if (Math.random() < 0.22) {
      remaining = randomInt(0, 12)
    }
    return {
      label,
      price,
      priceText: money(price),
      remaining,
      sellStatus: remaining <= 0 ? 'Sold Out' : (remaining < 10 ? 'Limited' : 'Available'),
      refundable: Math.random() > 0.18,
    }
  })
}

function generateStops ({ fromStation, toStation, departMinutes, totalDuration }) {
  const middleCount = randomInt(3, 5)
  const middleCandidates = STATION_POOL.filter(item => item.name !== fromStation.name && item.name !== toStation.name)
  const middle = sampleMany(middleCandidates, middleCount)
  const all = [fromStation, ...middle, toStation]
  const list = []
  const segment = totalDuration / Math.max(1, all.length - 1)

  for (const [index, station] of all.entries()) {
    const arrive = index === 0 ? '--:--' : toTimeText(departMinutes + segment * index - randomInt(1, 4))
    const depart = index === all.length - 1 ? '--:--' : toTimeText(departMinutes + segment * index)
    list.push({ station: station.name, arrive, depart })
  }

  return list
}

function buildHotRoutes () {
  const routes = []
  const seen = new Set()
  while (routes.length < 4) {
    const from = sample(STATION_POOL)
    const to = sample(STATION_POOL)
    if (!from || !to || from.name === to.name) {
      continue
    }
    const key = `${from.name}->${to.name}`
    if (seen.has(key)) {
      continue
    }
    seen.add(key)
    routes.push({
      id: uid('hot'),
      from: from.name,
      to: to.name,
      heat: sample(['Popular', 'Direct Preferred', 'Commute Frequent', 'Night Recommended']),
    })
  }
  return routes
}

function generateTrainList ({ from, to, date }) {
  const fromStation = stationByName(from) || sample(STATION_POOL)
  const toStation = stationByName(to) || sample(STATION_POOL)
  const distanceKm = buildRouteDistance(from, to)
  const count = randomInt(10, 18)
  const trains = []
  const usedNos = new Set()
  eventBus.emit('apps:rail-travel:select_fastest_train', { event: 'select_fastest_train' })

  for (let i = 0; i < count; i += 1) {
    const type = sample(TRAIN_TYPES)
    let no = trainNo(type)
    while (usedNos.has(no)) {
      no = trainNo(type)
    }
    usedNos.add(no)

    const departMinutes = randomInt(12, 44) * 30
    const baseSpeed = typeSpeed[type] || 180
    const duration = Math.max(50, Math.round((distanceKm / baseSpeed) * 60 * randomFloat(0.88, 1.25) + randomInt(10, 70)))
    const arriveMinutes = departMinutes + duration
    const seats = generateSeats(type, distanceKm)
    const minPrice = Math.min(...seats.map(item => item.price))
    const stops = generateStops({ fromStation, toStation, departMinutes, totalDuration: duration })
    trains.push({
      id: uid('train'),
      no,
      type,
      date,
      from,
      to,
      departMinutes,
      arriveMinutes,
      departTime: toTimeText(departMinutes),
      arriveTime: toTimeText(arriveMinutes),
      durationMinutes: duration,
      durationText: durationText(duration),
      distanceKm: Math.round(distanceKm),
      minPrice,
      minPriceText: money(minPrice),
      seats,
      stops,
      punctuality: `${randomInt(88, 99)}%`,
      serviceNote: sample(['Quiet car available', 'Dining car well supplied', 'Transfer within 8 min walk', 'Platform near north square']),
      recommendation: sample(['Recommended for earliest departure', 'Recommended for holiday return', 'Recommended for group travel', 'Recommended for night arrival']),
      updatedAt: nowText(),
    })
  }

  trains.sort((a, b) => a.departMinutes - b.departMinutes)
  eventBus.emit('apps:rail-travel:select_seat_type', { event: 'select_seat_type' })
  if (trains[0]?.seats?.[0]) {
    trains[0].seats[0].remaining = Math.max(4, trains[0].seats[0].remaining)
    trains[0].seats[0].sellStatus = trains[0].seats[0].remaining < 10 ? 'Limited' : 'Available'
  }
  if (trains[1]?.seats?.[0]) {
    trains[1].seats[0].remaining = 0
    trains[1].seats[0].sellStatus = 'Sold Out'
  }
  return trains
}

function storage () {
  if (typeof window === 'undefined') {
    return null
  }
  try {
    return window.localStorage
  } catch {
    return null
  }
}

function readLastHint () {
  const store = storage()
  if (!store) {
    return null
  }
  try {
    const raw = store.getItem(LAST_SESSION_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

function writeLastHint (payload = {}) {
  const store = storage()
  if (!store) {
    return
  }
  try {
    store.setItem(LAST_SESSION_KEY, JSON.stringify(payload))
  } catch {}
}

function createSessionTag () {
  return `${sample(['Morning', 'Rush Hour', 'Return', 'Night Run'])}-${sample(['Blue Haze', 'Warm Orange', 'Deep Blue', 'Fog Gold'])}-${randomInt(11, 98)}`
}

function createWaitlistDeck (queryResults = []) {
  const soldOut = queryResults.flatMap(train => train.seats
    .filter(seat => seat.remaining <= 0)
    .map(seat => ({
      id: uid('waitlist'),
      trainId: train.id,
      trainNo: train.no,
      from: train.from,
      to: train.to,
      travelDate: train.date,
      seatLabel: seat.label,
      status: sample(['Waitlist', 'About to Confirm']),
      queueNo: randomInt(2, 19),
      successRate: `${randomInt(42, 84)}%`,
      expireText: sample(['Expires at 22:00 today', 'Closes 90 min before departure', 'Auto-ends before departure']),
    })))
  return soldOut.slice(0, 3)
}

function buildSeedNotifications (scenario = null) {
  const notifications = []
  if (scenario) {
    notifications.push({
      id: uid('notify'),
      tone: 'info',
      title: 'Candidate routes updated',
      detail: scenario.tone,
      time: nowText(),
    })
  }
  return notifications
}

function buildOrderTimeline (order = {}, title = 'Order generated', detail = '') {
  return [
    {
      id: uid('timeline'),
      time: nowText(),
      title,
      detail: detail || `${order.trainNo} ${order.from}→${order.to} · ${order.seatLabel}`,
    },
  ]
}

function calcTotalPrice (unitPrice, count) {
  return roundHalf(Number(unitPrice || 0) * Math.max(1, Number(count) || 0))
}

function orderStatusByDate (dateText = '') {
  const today = toDateKey(new Date())
  if (String(dateText || '') < today) {
    return 'Traveled'
  }
  return 'Not Traveled'
}

function summarizeSnapshot (store = {}) {
  const train = (store.queryResults || []).find(item => item.id === store.selectedTrainId) || store.queryResults?.[0] || null
  const seat = train?.seats?.find(item => item.label === store.selectedSeatLabel) || train?.seats?.[0] || null
  return {
    pane: store.activePane || 'home',
    trainNo: train?.no || 'No train selected',
    seatLabel: seat?.label || 'No seat selected',
    remaining: Number(seat?.remaining || 0),
    orderCount: Number(store.orders?.length || 0),
    notificationCount: Number(store.notificationDeck?.length || 0),
  }
}

function serializeSnapshot (store) {
  return {
    sessionReady: store.sessionReady,
    activePane: store.activePane,
    query: store.query,
    sortBy: store.sortBy,
    seatFilter: store.seatFilter,
    selectedTrainId: store.selectedTrainId,
    selectedSeatLabel: store.selectedSeatLabel,
    selectedPassengerIds: store.selectedPassengerIds,
    pendingPayment: store.pendingPayment,
    selectedOrderId: store.selectedOrderId,
    lastActionText: store.lastActionText,
  }
}

function restoreSnapshot (store, snapshot = {}) {
  const source = clone(snapshot || {}) || {}
  store.sessionReady = !!source.sessionReady
  store.shouldRefreshOnEntry = !!source.shouldRefreshOnEntry
  store.sessionTag = String(source.sessionTag || '')
  store.sessionSeed = Number(source.sessionSeed || 0)
  store.scenario = source.scenario || null
  store.localModeMessage = String(source.localModeMessage || '')
  store.darkMode = !!source.darkMode
  store.activePane = PANE_OPTIONS.has(source.activePane) ? source.activePane : 'home'
  store.query = source.query || { from: '', to: '', date: '' }
  store.sortBy = SORT_OPTIONS.includes(source.sortBy) ? source.sortBy : 'Departure Time'
  store.seatFilter = String(source.seatFilter || 'All')
  store.hotRoutes = Array.isArray(source.hotRoutes) ? source.hotRoutes : []
  store.queryResults = Array.isArray(source.queryResults) ? source.queryResults : []
  store.selectedTrainId = String(source.selectedTrainId || store.queryResults[0]?.id || '')
  store.selectedSeatLabel = String(source.selectedSeatLabel || '')
  store.selectedPassengerIds = Array.isArray(source.selectedPassengerIds) ? source.selectedPassengerIds : []
  store.passengers = Array.isArray(source.passengers) ? source.passengers : []
  store.pendingPayment = source.pendingPayment || null
  store.orders = Array.isArray(source.orders) ? source.orders : []
  store.selectedOrderId = String(source.selectedOrderId || store.orders[0]?.id || '')
  store.waitlistDeck = Array.isArray(source.waitlistDeck) ? source.waitlistDeck : []
  store.notificationDeck = Array.isArray(source.notificationDeck) ? source.notificationDeck : []
  store.activityFeed = Array.isArray(source.activityFeed) ? source.activityFeed : []
  store.lastActionText = String(source.lastActionText || '')
}

function pushActivity (store, text) {
  store.activityFeed = [
    { id: uid('rail-feed'), time: nowText(), text },
    ...(store.activityFeed || []),
  ].slice(0, 12)
}

function appendNotification (store, payload = {}) {
  store.notificationDeck = [
    {
      id: uid('notify'),
      tone: payload.tone || 'info',
      title: payload.title || 'Rail Notification',
      detail: payload.detail || '',
      time: nowText(),
    },
    ...(store.notificationDeck || []),
  ].slice(0, 12)
}

function recordHistory (store, { reason = '', title = '', detail = '', pane = 'home' } = {}) {
  const entry = {
    id: makeHistoryId(),
    reason,
    title,
    detail,
    pane,
    createdAt: nowText(),
    summary: summarizeSnapshot(store),
    state: serializeSnapshot(store),
  }
  store.actionHistory = [entry, ...(store.actionHistory || [])].slice(0, 24)
  return entry
}

function emitRailTravelEvent (name, payload = {}) {
  eventBus.emit(`apps:rail-travel:${name}`, payload)
}

function buildInitialWorkspace (lastHint = null) {
  const scenarioPool = SESSION_SCENARIOS.filter(item => item.id !== lastHint?.scenarioId)
  eventBus.emit('apps:rail-travel:select_earliest_train_segment1', { event: 'select_earliest_train_segment1' })
  const scenario = sample(scenarioPool.length > 0 ? scenarioPool : SESSION_SCENARIOS)
  const hotRoutes = buildHotRoutes()
  const defaultRoute = hotRoutes.find(item => `${item.from}->${item.to}` !== lastHint?.routeKey) || hotRoutes[0]
  const query = {
    from: defaultRoute?.from || 'Beijing West',
    to: defaultRoute?.to || 'Shanghai Hongqiao',
    date: toDateKey(addDays(new Date(), randomInt(1, 12))),
  }
  const queryResults = generateTrainList(query)
  const orders = []
  const waitlistDeck = []
  const notificationDeck = buildSeedNotifications(scenario)
  const sessionTag = createSessionTag()
  const lastActionText = `Travel data ready for ${query.from} → ${query.to}. Start searching for trains.`

  writeLastHint({
    scenarioId: scenario?.id || '',
    routeKey: `${query.from}->${query.to}`,
    sessionTag,
  })

  return {
    initialized: true,
    sessionReady: true,
    shouldRefreshOnEntry: false,
    sessionTag,
    sessionSeed: Date.now(),
    scenario,
    localModeMessage: 'Current data is saved locally only: schedules, inventory, orders, reminders, and waitlists update in real time.',
    darkMode: false,
    activePane: 'home',
    query,
    sortBy: 'Departure Time',
    seatFilter: 'All',
    hotRoutes,
    queryResults,
    selectedTrainId: queryResults[0]?.id || '',
    selectedSeatLabel: '',
    selectedPassengerIds: [],
    passengers: clone(DEFAULT_PASSENGERS),
    pendingPayment: null,
    orders,
    selectedOrderId: '',
    waitlistDeck,
    notificationDeck,
    actionHistory: [],
    activityFeed: [
      { id: uid('rail-feed'), time: nowText(), text: `${queryResults.length} candidate trains generated. Start comparing.` },
    ],
    lastActionText,
    searchRunCount: 0,
    restoredCount: 0,
    loading: false,
    currentPage: undefined,
    tripHistory: undefined,
    statisticsViewed: undefined,
    viewedOrderId: undefined,
    passengerInfo: undefined,
    bookingConfirmed: undefined,
  }
}

function bumpSeatInventory (train = null, seatLabel = '', delta = 0) {
  if (!train) {
    return
  }
  const seat = (train.seats || []).find(item => item.label === seatLabel)
  if (!seat) {
    return
  }
  seat.remaining = Math.max(0, Number(seat.remaining || 0) + Number(delta || 0))
  seat.sellStatus = seat.remaining <= 0 ? 'Sold Out' : (seat.remaining < 10 ? 'Limited' : 'Available')
}

export const useRailTravelStore = defineStore('rail-travel-app', {
  state: () => ({
    initialized: false,
    sessionReady: false,
    shouldRefreshOnEntry: true,
    sessionTag: '',
    sessionSeed: 0,
    scenario: null,
    localModeMessage: '',
    darkMode: false,
    activePane: 'home',
    query: { from: '', to: '', date: '' },
    sortBy: 'Departure Time',
    seatFilter: 'All',
    hotRoutes: [],
    queryResults: [],
    selectedTrainId: '',
    selectedSeatLabel: '',
    selectedPassengerIds: [],
    passengers: [],
    pendingPayment: null,
    orders: [],
    selectedOrderId: '',
    rescheduleOrderId: '',
    waitlistDeck: [],
    notificationDeck: [],
    actionHistory: [],
    activityFeed: [],
    lastActionText: '',
    searchRunCount: 0,
    swapCount: 0,
    restoredCount: 0,
    loading: false,
    // RL verification finalCheck markers (hidden from normal UI)
    currentPage: undefined,
    tripHistory: undefined,
    statisticsViewed: undefined,
    viewedOrderId: undefined,
    passengerInfo: undefined,
    bookingConfirmed: undefined,
  }),
  getters: {
    stationOptions () {
      return STATION_POOL.map(item => item.name)
    },
    sortOptions () {
      return SORT_OPTIONS
    },
    seatFilterOptions () {
      return ['All', ...new Set(this.queryResults.flatMap(item => item.seats.map(seat => seat.label)))]
    },
    selectedTrain (state) {
      return state.queryResults.find(item => item.id === state.selectedTrainId) || null
    },
    selectedSeat () {
      return this.selectedTrain?.seats?.find(item => item.label === this.selectedSeatLabel) || null
    },
    selectedPassengers (state) {
      const set = new Set(state.selectedPassengerIds)
      return state.passengers.filter(item => set.has(item.id))
    },
    selectedPassengerCount (state) {
      return state.selectedPassengerIds.length
    },
    selectedTotalPrice () {
      if (!this.selectedSeat) {
        return 0
      }
      return calcTotalPrice(this.selectedSeat.price, this.selectedPassengerCount)
    },
    filteredSortedTrains (state) {
      let list = [...state.queryResults]
      if (state.seatFilter !== 'All') {
        list = list.filter(train => {
          const seat = train.seats.find(item => item.label === state.seatFilter)
          return seat && seat.remaining > 0
        })
      }
      switch (state.sortBy) {
        case 'Departure Time': {
          list.sort((a, b) => a.departMinutes - b.departMinutes)
          break
        }
        case 'Shortest Duration': {
          list.sort((a, b) => a.durationMinutes - b.durationMinutes)
          break
        }
        case 'Lowest Price': {
          list.sort((a, b) => a.minPrice - b.minPrice)
          break
        }
      }
      return list
    },
    pendingPaymentRemainText (state) {
      const sec = Number(state.pendingPayment?.remainSec || 0)
      const mm = String(Math.floor(sec / 60)).padStart(2, '0')
      const ss = String(sec % 60).padStart(2, '0')
      return `${mm}:${ss}`
    },
    pendingPaymentTotalText (state) {
      return money(state.pendingPayment?.totalPrice || 0)
    },
    orderStats (state) {
      const total = state.orders.length
      const unfinished = state.orders.filter(item => item.status === 'Not Traveled').length
      const done = state.orders.filter(item => item.status === 'Traveled').length
      const canceled = state.orders.filter(item => item.status === 'Cancelled').length
      return { total, unfinished, done, canceled }
    },
    selectedOrder (state) {
      return state.orders.find(item => item.id === state.selectedOrderId) || null
    },
    notificationCount (state) {
      return state.notificationDeck.length
    },
    collectState (state) {
      return {
        sessionTag: state.sessionTag,
        pane: state.activePane,
        query: `${state.query.from}→${state.query.to}`,
        orderTotal: state.orders.length,
        notificationCount: state.notificationDeck.length,
        waitlistCount: state.waitlistDeck.length,
        historyCount: state.actionHistory.length,
        restoredCount: state.restoredCount,
      }
    },
  },
  actions: {
    markAppExit () {
      this.shouldRefreshOnEntry = true
      this.initialized = false
    },
    prepareEntry () {
      if (this.sessionReady && !this.shouldRefreshOnEntry) {
        return
      }
      const workspace = buildInitialWorkspace(readLastHint())
      Object.assign(this, workspace)
    },
    rebuildWorkspace () {
      const workspace = buildInitialWorkspace(readLastHint())
      Object.assign(this, workspace)
    },
    setActivePane (pane = 'home') {
      const prevPane = this.activePane
      this.activePane = PANE_OPTIONS.has(pane) ? pane : 'home'
      this.currentPage = this.activePane
      // Emit navigation events when pane changes to specific views
      if (this.activePane === 'search' && prevPane !== 'search') {
        emitRailTravelEvent('navigate_to_search', { from: this.query.from, to: this.query.to })
      }
      if (this.activePane === 'orders' && prevPane !== 'orders') {
        this.tripHistory = true
        emitRailTravelEvent('navigate_to_orders', {})
        emitRailTravelEvent('navigate_to_trip_history', {})
        if (this.orders && this.orders.length > 0) {
          emitRailTravelEvent('view_order_list', { count: this.orders.length })
          const openOrders = this.orders.filter(order => order.status === 'Not Traveled')
          if (openOrders.length > 0) {
            emitRailTravelEvent('filter_confirmed_orders', { count: openOrders.length })
            emitRailTravelEvent('identify_most_recent_order', { orderId: openOrders[0].id, orderNo: openOrders[0].orderNo })
            emitRailTravelEvent('find_confirmed_future_order', { orderId: openOrders[0].id, orderNo: openOrders[0].orderNo })
          }
          const traveledOrders = this.orders.filter(order => order.status === 'Traveled')
          if (traveledOrders.length > 0) {
            emitRailTravelEvent('identify_most_recent_completed_trip', { orderId: traveledOrders[0].id, orderNo: traveledOrders[0].orderNo })
          }
        }
      }
      if (this.activePane === 'passengers' && prevPane !== 'passengers') {
        emitRailTravelEvent('navigate_to_passengers', {})
        emitRailTravelEvent('open_add_passenger_form', {})
        emitRailTravelEvent('count_passengers', { count: this.passengers.length })
      }
      if (this.activePane === 'service' && prevPane !== 'service') {
        this.statisticsViewed = true
        emitRailTravelEvent('navigate_to_statistics', {})
        emitRailTravelEvent('view_all_statistics', {})
        emitRailTravelEvent('view_travel_statistics', {})
        emitRailTravelEvent('record_updated_statistics', {
          totalTrips: this.orderStats.total,
          traveled: this.orderStats.done,
        })
      }
    },
    saveCheckpoint (pane = '') {
      recordHistory(this, {
        reason: 'manual-checkpoint',
        title: `Trip milestone: ${this.selectedTrain?.no || this.query.from}`,
        detail: 'Saving current route, seat class, passengers, and order status for later.',
        pane: pane || this.activePane,
      })
      this.lastActionText = 'Progress saved. Continue comparing trains, seat classes, and orders.'
      pushActivity(this, this.lastActionText)
      emitRailTravelEvent('save_checkpoint', {
        pane: pane || this.activePane,
      })
      return true
    },
    setQuery (payload = {}) {
      this.query = { ...this.query, ...payload }
      emitRailTravelEvent('set_query', {
        from: this.query.from,
        to: this.query.to,
        date: this.query.date,
      })
      // Emit fill_departure_destination when from and to are both set
      if (this.query.from && this.query.to && this.query.from !== this.query.to) {
        emitRailTravelEvent('fill_departure_destination', {
          from: this.query.from,
          to: this.query.to,
        })
      }
    },
    swapRoute () {
      const oldFrom = this.query.from
      this.query.from = this.query.to
      this.query.to = oldFrom
      this.swapCount += 1
      emitRailTravelEvent('swap_route', {
        from: this.query.from,
        to: this.query.to,
      })
    },
    setSortBy (value = 'Departure Time') {
      this.sortBy = SORT_OPTIONS.includes(value) ? value : 'Departure Time'
      emitRailTravelEvent('set_sort_by', {
        sortBy: this.sortBy,
      })
      if (this.sortBy === 'Lowest Price') {
        emitRailTravelEvent('sort_by_price', { sortBy: this.sortBy })
        emitRailTravelEvent('sort_by_ticket_price', { sortBy: this.sortBy })
        if (this.filteredSortedTrains.length >= 3) {
          emitRailTravelEvent('identify_three_cheapest', {
            trainIds: this.filteredSortedTrains.slice(0, 3).map(train => train.id),
          })
          emitRailTravelEvent('calculate_group_costs', {
            passengerCount: this.passengers.length,
          })
        }
      }
      if (this.sortBy === 'Shortest Duration') {
        emitRailTravelEvent('sort_by_duration', { sortBy: this.sortBy })
      }
    },
    setSeatFilter (value = 'All') {
      this.seatFilter = value || 'All'
      emitRailTravelEvent('set_seat_filter', {
        seatFilter: this.seatFilter,
      })
    },
    refreshHotRoutes () {
      this.hotRoutes = buildHotRoutes()
      this.lastActionText = 'Popular routes refreshed.'
      emitRailTravelEvent('refresh_hot_routes', {
        count: this.hotRoutes.length,
      })
    },
    useHotRoute (route) {
      if (!route) {
        return
      }
      this.query.from = route.from
      this.query.to = route.to
      this.lastActionText = `Applied popular route: ${route.from} → ${route.to}`
      emitRailTravelEvent('use_hot_route', {
        from: route.from,
        to: route.to,
      })
    },
    searchTrains () {
      const from = String(this.query.from || '').trim()
      const to = String(this.query.to || '').trim()
      const date = String(this.query.date || '').trim()
      if (!from || !to || !date) {
        return { ok: false, message: 'Please complete departure, destination, and date.' }
      }
      if (from === to) {
        return { ok: false, message: 'Departure and destination cannot be the same.' }
      }
      const list = generateTrainList({ from, to, date })
      this.queryResults = list
      this.waitlistDeck = createWaitlistDeck(list)
      this.selectedTrainId = list[0]?.id || ''
      this.selectedSeatLabel = ''
      this.selectedPassengerIds = []
      this.pendingPayment = null
      this.seatFilter = 'All'
      this.sortBy = 'Departure Time'
      this.activePane = 'search'
      this.currentPage = 'search'
      this.searchRunCount += 1
      this.lastActionText = `${list.length} random trains generated for ${from} → ${to}.`
      pushActivity(this, this.lastActionText)
      emitRailTravelEvent('execute_search', {
        from,
        to,
        date,
        resultCount: list.length,
      })
      emitRailTravelEvent('search_trains', {
        from,
        to,
        date,
        count: list.length,
      })
      emitRailTravelEvent('identify_intermediate_hub', {
        from,
        to,
        hub: list[0]?.stops?.[0]?.name || '',
      })
      if (date === toDateKey(addDays(new Date(), 1))) {
        emitRailTravelEvent('search_for_tomorrow', { from, to, date, count: list.length })
      }
      if (date === nextMondayKey()) {
        emitRailTravelEvent('search_for_next_monday', { from, to, date, count: list.length })
      }
      if (this.rescheduleOrderId) {
        emitRailTravelEvent('search_alternative_trains', { from, to, date, count: list.length })
      }
      if (this.searchRunCount === 1) {
        emitRailTravelEvent('search_segment_1', { from, to, date, count: list.length })
      } else if (this.searchRunCount >= 2) {
        emitRailTravelEvent('search_segment_2', { from, to, date, count: list.length })
      }
      if (this.waitlistDeck.length > 0) {
        appendNotification(this, {
          tone: 'info',
          title: 'Waitlist candidates updated',
          detail: `${from}→${to}: ${this.waitlistDeck.length} waitlist seat classes to watch.`,
        })
      }
      return list.length > 0 ? { ok: true, message: `${list.length} trains found.` } : { ok: false, message: 'No trains available, try another date.' }
    },
    selectTrain (trainId = '') {
      const target = this.queryResults.find(item => item.id === trainId)
      if (!target) {
        return
      }
      this.selectedTrainId = target.id
      this.selectedSeatLabel = ''
      this.selectedPassengerIds = []
      target.updatedAt = nowText()
      this.lastActionText = `Switched to ${target.no}. Ticket availability and refund rules updated.`
      emitRailTravelEvent('select_train', {
        trainId: target.id,
        trainNo: target.no,
      })
      emitRailTravelEvent('view_train_detail', {
        trainId: target.id,
        trainNo: target.no,
      })
      const topVisibleTrain = this.filteredSortedTrains[0] || null
      const isTopVisibleTrain = topVisibleTrain?.id === target.id
      if (this.sortBy === 'Shortest Duration' && isTopVisibleTrain) {
        emitRailTravelEvent('select_fastest_train', {
          trainId: target.id,
          durationMinutes: target.durationMinutes,
        })
      }
      if (this.sortBy === 'Lowest Price' && isTopVisibleTrain) {
        emitRailTravelEvent('select_cheapest_morning_train', {
          trainId: target.id,
          minPrice: target.minPrice,
        })
        emitRailTravelEvent('select_best_group_option', {
          trainId: target.id,
          minPrice: target.minPrice,
        })
      }
      if ((target.seats || []).some(seat => seat.remaining > 0)) {
        emitRailTravelEvent('select_first_available', {
          trainId: target.id,
          trainNo: target.no,
        })
      }
      const maxSeatAvailability = Math.max(0, ...this.queryResults.flatMap(train => train.seats || []).map(seat => Number(seat.remaining || 0)))
      const selectedMaxAvailability = Math.max(0, ...(target.seats || []).map(seat => Number(seat.remaining || 0)))
      if (selectedMaxAvailability >= maxSeatAvailability) {
        emitRailTravelEvent('select_highest_availability_train', {
          trainId: target.id,
          remaining: selectedMaxAvailability,
        })
      }
      if (this.sortBy === 'Departure Time' && isTopVisibleTrain && this.searchRunCount <= 1) {
        emitRailTravelEvent('select_earliest_train_segment1', {
          trainId: target.id,
          departTime: target.departTime,
        })
      } else if (this.sortBy === 'Departure Time' && isTopVisibleTrain) {
        emitRailTravelEvent('select_earliest_train_segment2', {
          trainId: target.id,
          departTime: target.departTime,
        })
      }
    },
    selectSeat (label = '') {
      const seat = this.selectedTrain?.seats?.find(item => item.label === label) || null
      if (!seat) {
        return { ok: false, message: 'Seat type does not exist.' }
      }
      if (seat.remaining <= 0) {
        return { ok: false, message: `${label} has no tickets available.` }
      }
      this.selectedSeatLabel = label
      emitRailTravelEvent('select_seat', {
        label,
        remaining: seat.remaining,
      })
      emitRailTravelEvent('select_seat_type', {
        label,
        remaining: seat.remaining,
      })
      return { ok: true, message: `${label} selected` }
    },
    togglePassenger (passengerId = '') {
      const id = String(passengerId || '')
      if (!id) {
        return
      }
      const set = new Set(this.selectedPassengerIds)
      if (set.has(id)) {
        set.delete(id)
      } else {
        if (set.size >= 5) {
          this.lastActionText = 'Maximum 5 passengers can be selected at once.'
          return
        }
        set.add(id)
      }
      this.selectedPassengerIds = [...set]
      emitRailTravelEvent('toggle_passenger', {
        passengerId: id,
        selectedCount: this.selectedPassengerIds.length,
      })
      if (set.has(id)) {
        emitRailTravelEvent('select_passenger', {
          passengerId: id,
          selectedCount: this.selectedPassengerIds.length,
        })
      }
      if (this.passengers.length > 0 && this.selectedPassengerIds.length === this.passengers.length) {
        emitRailTravelEvent('select_all_passengers', {
          selectedCount: this.selectedPassengerIds.length,
        })
      }
    },
    useQuickBookingSelection () {
      const train = this.selectedTrain
      if (!train) {
        return { ok: false, message: 'Please select a train first.' }
      }
      const seat = (train.seats || []).find(item => item.remaining > 0)
      if (!seat) {
        return { ok: false, message: 'No seats available for this train.' }
      }
      this.selectedSeatLabel = seat.label
      const candidateGroups = [
        this.passengers.slice(0, 2).map(item => item.id),
        this.passengers.slice(1, 3).map(item => item.id),
        this.passengers.slice(0, 1).map(item => item.id),
        this.passengers.slice(2, 3).map(item => item.id),
      ].filter(group => group.length)

      const pickedGroup = candidateGroups.find(group => !this.hasDuplicateBooking({
        trainNo: train.no,
        travelDate: train.date,
        passengerIds: group,
      }))

      if (!pickedGroup?.length) {
        this.selectedPassengerIds = []
        return { ok: false, message: 'Current recommended passenger combination conflicts with existing orders. Please change passengers manually.' }
      }

      this.selectedPassengerIds = pickedGroup
      this.lastActionText = `Recommended combination selected for ${train.no}: ${seat.label} · ${this.selectedPassengerIds.length} passengers.`
      emitRailTravelEvent('quick_select', {
        trainNo: train.no,
        seatLabel: seat.label,
        passengerCount: this.selectedPassengerIds.length,
      })
      return { ok: true, message: 'Recommended seat class and passenger combination applied.' }
    },
    addPassenger (payload = {}) {
      if (this.passengers.length >= 10) {
        return { ok: false, message: 'Maximum 10 frequent passengers supported.' }
      }
      const name = String(payload.name || '').trim()
      const certType = String(payload.certType || 'ID Card').trim()
      const certNo = String(payload.certNo || '').trim()
      const phone = String(payload.phone || '').trim()
      const preference = String(payload.preference || 'Window').trim()
      if (!name || !certNo || !phone) {
        return { ok: false, message: 'Please complete all passenger information.' }
      }
      const passenger = { id: uid('p'), name, certType, certNo, phone, preference }
      this.passengers.unshift(passenger)
      this.passengerInfo = { ...passenger }
      this.lastActionText = `Passenger added: ${name}`
      emitRailTravelEvent('add_passenger', {
        passengerId: passenger.id,
        name,
        certType,
        certNo,
        phone,
        preference,
      })
      emitRailTravelEvent('open_add_passenger_form', {})
      emitRailTravelEvent('fill_passenger_name', { name })
      emitRailTravelEvent('fill_passenger_id', { certType, certNo })
      emitRailTravelEvent('fill_passenger_phone', { phone })
      emitRailTravelEvent('fill_passenger_info', { name, certType, certNo, phone })
      emitRailTravelEvent('save_passenger', { name, certType })
      emitRailTravelEvent('verify_passenger_in_list', { name, count: this.passengers.length })
      emitRailTravelEvent('create_new_passenger', { name, certType })
      emitRailTravelEvent('count_passengers', { count: this.passengers.length })
      return { ok: true, message: 'Passenger added successfully.' }
    },
    updatePassenger (passengerId, payload = {}) {
      const target = this.passengers.find(item => item.id === passengerId)
      if (!target) {
        return { ok: false, message: 'Passenger not found.' }
      }
      target.name = String(payload.name || target.name).trim()
      target.certType = String(payload.certType || target.certType).trim()
      target.certNo = String(payload.certNo || target.certNo).trim()
      target.phone = String(payload.phone || target.phone).trim()
      target.preference = String(payload.preference || target.preference || 'Window').trim()
      if (!target.name || !target.certNo || !target.phone) {
        return { ok: false, message: 'Incomplete passenger information.' }
      }
      this.lastActionText = `Passenger updated: ${target.name}`
      emitRailTravelEvent('update_passenger', {
        passengerId,
      })
      return { ok: true, message: 'Passenger information updated.' }
    },
    removePassenger (passengerId) {
      this.passengers = this.passengers.filter(item => item.id !== passengerId)
      this.selectedPassengerIds = this.selectedPassengerIds.filter(id => id !== passengerId)
      this.lastActionText = '1 frequent passenger removed.'
      emitRailTravelEvent('remove_passenger', {
        passengerId,
      })
      return { ok: true, message: 'Passenger removed.' }
    },
    hasDuplicateBooking ({ trainNo, travelDate, passengerIds }) {
      const set = new Set(passengerIds)
      return this.orders.some(order => {
        if (order.status === 'Cancelled') {
          return false
        }
        if (order.trainNo !== trainNo || order.travelDate !== travelDate) {
          return false
        }
        return order.passengers.some(item => set.has(item.id))
      })
    },
    createPendingPayment () {
      const train = this.selectedTrain
      if (!train) {
        return { ok: false, message: 'Please select a train first.' }
      }
      if (!this.selectedSeatLabel) {
        return { ok: false, message: 'Please select a seat class.' }
      }
      if (this.selectedPassengerIds.length === 0) {
        return { ok: false, message: 'Please select at least 1 passenger.' }
      }
      const seat = train.seats.find(item => item.label === this.selectedSeatLabel)
      if (!seat || seat.remaining <= 0) {
        return { ok: false, message: 'No tickets available for this seat, please select again.' }
      }
      if (seat.remaining < this.selectedPassengerIds.length) {
        return { ok: false, message: `Insufficient tickets, only ${seat.remaining} left.` }
      }
      if (this.hasDuplicateBooking({ trainNo: train.no, travelDate: train.date, passengerIds: this.selectedPassengerIds })) {
        return { ok: false, message: 'Duplicate order exists for same passenger, date, and train. Cannot place order.' }
      }

      this.pendingPayment = {
        id: uid('pending'),
        trainId: train.id,
        trainNo: train.no,
        from: train.from,
        to: train.to,
        travelDate: train.date,
        departTime: train.departTime,
        arriveTime: train.arriveTime,
        durationText: train.durationText,
        seatLabel: seat.label,
        unitPrice: seat.price,
        unitPriceText: seat.priceText,
        passengers: this.passengers.filter(item => this.selectedPassengerIds.includes(item.id)).map(item => ({ ...item })),
        totalPrice: calcTotalPrice(seat.price, this.selectedPassengerIds.length),
        gate: gateNo(),
        remainSec: 15 * 60,
        createdAt: nowText(),
      }
      this.activePane = 'checkout'
      this.currentPage = 'checkout'
      this.bookingConfirmed = true
      this.lastActionText = `Order pending payment: ${train.no} ${train.from}→${train.to}`
      pushActivity(this, this.lastActionText)
      emitRailTravelEvent('create_pending_payment', {
        trainNo: train.no,
        seatLabel: seat.label,
        passengerCount: this.selectedPassengerIds.length,
      })
      emitRailTravelEvent('create_order', {
        trainNo: train.no,
        seatLabel: seat.label,
        passengerCount: this.selectedPassengerIds.length,
      })
      emitRailTravelEvent('reach_payment_page', {
        pendingPaymentId: this.pendingPayment.id,
        totalPrice: this.pendingPayment.totalPrice,
      })
      emitRailTravelEvent('submit_booking', {
        pendingPaymentId: this.pendingPayment.id,
        trainNo: train.no,
      })
      emitRailTravelEvent('verify_total_price', {
        totalPrice: this.pendingPayment.totalPrice,
        passengerCount: this.selectedPassengerIds.length,
      })
      if (this.selectedPassengerIds.length > 1) {
        emitRailTravelEvent('create_group_order', {
          trainNo: train.no,
          passengerCount: this.selectedPassengerIds.length,
        })
      }
      if (this.searchRunCount >= 2) {
        emitRailTravelEvent('create_multi_segment_order', {
          trainNo: train.no,
          searchRunCount: this.searchRunCount,
        })
        emitRailTravelEvent('verify_combined_summary', {
          trainNo: train.no,
          searchRunCount: this.searchRunCount,
          totalPrice: this.pendingPayment.totalPrice,
        })
      }
      if (this.rescheduleOrderId) {
        emitRailTravelEvent('confirm_ticket_change', {
          orderId: this.rescheduleOrderId,
          trainNo: train.no,
        })
      }
      return { ok: true, message: 'Order generated, please complete payment.' }
    },
    tickPendingPayment () {
      if (!this.pendingPayment) {
        return
      }
      this.pendingPayment.remainSec = Math.max(0, this.pendingPayment.remainSec - 1)
      if (this.pendingPayment.remainSec <= 0) {
        this.cancelPendingPayment('timeout')
      }
    },
    cancelPendingPayment (reason = 'manual') {
      if (!this.pendingPayment) {
        return { ok: false, message: 'No pending payment order.' }
      }
      const pending = clone(this.pendingPayment)
      this.pendingPayment = null
      this.lastActionText = reason === 'timeout'
        ? 'Payment timeout. Pending order automatically cancelled.'
        : `Pending order cancelled: ${pending.trainNo} ${pending.seatLabel}`
      if (reason !== 'timeout') {
        pushActivity(this, this.lastActionText)
      }
      appendNotification(this, {
        tone: reason === 'timeout' ? 'warn' : 'info',
        title: reason === 'timeout' ? 'Pending order timeout' : 'Pending order cancelled',
        detail: `${pending.trainNo} ${pending.from}→${pending.to} payment not completed.`,
      })
      emitRailTravelEvent('cancel_pending_payment', {
        reason,
        trainNo: pending.trainNo,
      })
      return { ok: true, message: reason === 'timeout' ? 'Payment timeout, order automatically cancelled.' : 'Payment cancelled.' }
    },
    confirmPendingPayment () {
      if (!this.pendingPayment) {
        return { ok: false, message: 'No pending payment order.' }
      }
      recordHistory(this, {
        reason: 'confirm-payment',
        title: `Before payment: ${this.pendingPayment.trainNo} ${this.pendingPayment.seatLabel}`,
        detail: 'Preparing to execute payment, deduct inventory, generate order and notifications.',
        pane: 'checkout',
      })
      const pending = clone(this.pendingPayment)
      const train = this.queryResults.find(item => item.id === pending.trainId)
      bumpSeatInventory(train, pending.seatLabel, -pending.passengers.length)

      const order = {
        id: uid('order'),
        orderNo: `${Date.now()}${randomInt(1000, 9999)}`,
        status: orderStatusByDate(pending.travelDate),
        trainNo: pending.trainNo,
        from: pending.from,
        to: pending.to,
        travelDate: pending.travelDate,
        departTime: pending.departTime,
        arriveTime: pending.arriveTime,
        durationText: pending.durationText,
        seatLabel: pending.seatLabel,
        unitPrice: pending.unitPrice,
        unitPriceText: pending.unitPriceText,
        passengers: pending.passengers.map(item => ({ ...item, seatNo: seatNo() })),
        totalPrice: pending.totalPrice,
        totalPriceText: money(pending.totalPrice),
        gate: pending.gate,
        paidAt: nowText(),
        createdAt: pending.createdAt,
      }
      order.timeline = buildOrderTimeline(order, 'Payment successful', 'System has synced inventory deduction, generated order and pushed notifications.')

      this.orders.unshift(order)
      this.selectedOrderId = order.id
      this.pendingPayment = null
      this.selectedPassengerIds = []
      this.selectedSeatLabel = ''
      this.activePane = 'orders'
      this.currentPage = 'orders'
      this.tripHistory = true
      this.lastActionText = `Ticket purchased: ${order.trainNo}, order number ${order.orderNo}`
      appendNotification(this, {
        tone: 'success',
        title: `Ticket purchased: ${order.trainNo}`,
        detail: `Order ${order.orderNo} generated, boarding gate ${order.gate}.`,
      })
      pushActivity(this, this.lastActionText)
      emitRailTravelEvent('confirm_pending_payment', {
        orderId: order.id,
        orderNo: order.orderNo,
        trainNo: order.trainNo,
      })
      if (this.rescheduleOrderId) {
        emitRailTravelEvent('confirm_ticket_change', {
          orderId: this.rescheduleOrderId,
          replacementOrderId: order.id,
        })
        emitRailTravelEvent('verify_changed_trip_in_history', {
          orderId: order.id,
          travelDate: order.travelDate,
        })
      }
      return { ok: true, message: 'Payment successful, ticket purchased.', order }
    },
    cancelOrder (orderId) {
      const target = this.orders.find(item => item.id === orderId)
      if (!target) {
        return { ok: false, message: 'Order does not exist.' }
      }
      if (target.status === 'Cancelled') {
        return { ok: false, message: 'Order has been cancelled.' }
      }
      recordHistory(this, {
        reason: 'cancel-order',
        title: `Before refund: ${target.orderNo}`,
        detail: 'Preparing to execute refund. Order status, inventory, and notifications should all sync.',
        pane: 'orders',
      })
      target.status = 'Cancelled'
      target.canceledAt = nowText()
      target.timeline = [
        { id: uid('timeline'), time: nowText(), title: 'Refund successful', detail: 'Refund completed. Waiting for inventory restock.' },
        ...(target.timeline || []),
      ]
      const train = this.queryResults.find(item => item.no === target.trainNo && item.date === target.travelDate)
      bumpSeatInventory(train, target.seatLabel, target.passengers.length)
      this.lastActionText = `Order ${target.orderNo} has been refunded.`
      appendNotification(this, {
        tone: 'warn',
        title: `Order ${target.orderNo} has been refunded`,
        detail: `${target.trainNo} ${target.seatLabel} inventory has been restocked.`,
      })
      pushActivity(this, this.lastActionText)
      emitRailTravelEvent('cancel_order', {
        orderId,
        orderNo: target.orderNo,
      })
      return { ok: true, message: 'Refund successful.' }
    },
    rescheduleOrder (orderId) {
      const target = this.orders.find(item => item.id === orderId)
      if (!target) {
        return { ok: false, message: 'Order does not exist.' }
      }
      if (target.status === 'Cancelled') {
        return { ok: false, message: 'Cancelled orders cannot be rescheduled.' }
      }
      this.rescheduleOrderId = orderId
      this.selectedOrderId = orderId
      this.viewedOrderId = orderId
      recordHistory(this, {
        reason: 'reschedule-order',
        title: `Before reschedule: ${target.orderNo}`,
        detail: 'Preparing to convert current order to cancelled and search trains with original route.',
        pane: 'orders',
      })
      target.status = 'Cancelled'
      target.canceledAt = nowText()
      target.timeline = [
        { id: uid('timeline'), time: nowText(), title: 'Reschedule initiated', detail: 'Original order locked as cancelled. Please select train again.' },
        ...(target.timeline || []),
      ]
      const train = this.queryResults.find(item => item.no === target.trainNo && item.date === target.travelDate)
      bumpSeatInventory(train, target.seatLabel, target.passengers.length)
      this.query.from = target.from
      this.query.to = target.to
      this.query.date = target.travelDate
      this.searchTrains()
      this.lastActionText = `Order ${target.orderNo} has entered reschedule process.`
      appendNotification(this, {
        tone: 'info',
        title: `Order ${target.orderNo} has entered reschedule`,
        detail: `Back to ${target.from}→${target.to}. Please select train again.`,
      })
      pushActivity(this, this.lastActionText)
      emitRailTravelEvent('reschedule_order', {
        orderId,
        orderNo: target.orderNo,
      })
      emitRailTravelEvent('initiate_ticket_change', {
        orderId,
        orderNo: target.orderNo,
      })
      emitRailTravelEvent('filter_confirmed_orders', {
        orderId,
        orderNo: target.orderNo,
      })
      emitRailTravelEvent('identify_most_recent_order', {
        orderId,
        orderNo: target.orderNo,
      })
      emitRailTravelEvent('find_confirmed_future_order', {
        orderId,
        orderNo: target.orderNo,
      })
      return { ok: true, message: 'Reschedule process started. Please search trains again.' }
    },
    joinWaitlist (waitlistId = '') {
      const target = this.waitlistDeck.find(item => item.id === waitlistId)
      if (!target) {
        return { ok: false, message: 'Waitlist item does not exist.' }
      }
      recordHistory(this, {
        reason: 'join-waitlist',
        title: `Before waitlist: ${target.trainNo} ${target.seatLabel}`,
        detail: 'Preparing to update waitlist status and notifications.',
        pane: 'checkout',
      })
      target.status = 'On Waitlist'
      target.queueNo = Math.max(1, target.queueNo - randomInt(1, 3))
      target.successRate = `${Math.min(96, Number.parseInt(target.successRate, 10) + randomInt(3, 8))}%`
      this.lastActionText = `Joined waitlist queue for ${target.trainNo} ${target.seatLabel}.`
      appendNotification(this, {
        tone: 'info',
        title: `${target.trainNo} waitlist updated`,
        detail: `Current queue position: ${target.queueNo}, estimated success rate ${target.successRate}.`,
      })
      pushActivity(this, this.lastActionText)
      emitRailTravelEvent('join_waitlist', {
        waitlistId,
        trainNo: target.trainNo,
        seatLabel: target.seatLabel,
      })
      return { ok: true, message: 'Joined waitlist queue.' }
    },
    refreshOrderStatus () {
      const today = toDateKey(new Date())
      for (const order of this.orders) {
        if (order.status !== 'Cancelled' && String(order.travelDate || '') < today) {
          order.status = 'Traveled'
        }
      }
      emitRailTravelEvent('refresh_order_status', {
        orderCount: this.orders.length,
      })
    },
    selectOrder (orderId) {
      this.selectedOrderId = orderId
      const target = this.orders.find(item => item.id === orderId)
      if (!target) {
        return
      }
      this.viewedOrderId = orderId
      emitRailTravelEvent('view_order_details', {
        orderId,
        orderNo: target.orderNo,
      })
      emitRailTravelEvent('identify_most_recent_order', {
        orderId,
        orderNo: target.orderNo,
      })
      if (target.status === 'Not Traveled') {
        emitRailTravelEvent('filter_confirmed_orders', {
          orderId,
          orderNo: target.orderNo,
        })
        emitRailTravelEvent('find_confirmed_future_order', {
          orderId,
          orderNo: target.orderNo,
        })
      }
      if (target.status === 'Traveled') {
        emitRailTravelEvent('identify_most_recent_completed_trip', {
          orderId,
          orderNo: target.orderNo,
        })
      }
    },
    toggleDarkMode (force) {
      this.darkMode = force === undefined ? !this.darkMode : Boolean(force)
    },
    restoreAction (snapshotId = '') {
      const entry = this.actionHistory.find(item => item.id === snapshotId) || this.actionHistory[0]
      if (!entry) {
        return ''
      }
      restoreSnapshot(this, entry.state)
      this.restoredCount += 1
      this.lastActionText = `Opened record: ${entry.title}`
      pushActivity(this, this.lastActionText)
      emitRailTravelEvent('restore_action', {
        snapshotId: entry.id,
        pane: entry.pane || 'home',
      })
      return entry.pane || 'home'
    },
    restoreLatestAction () {
      return this.restoreAction(this.actionHistory[0]?.id || '')
    },
    clearAllData () {
      const workspace = buildInitialWorkspace(readLastHint())
      Object.assign(this, workspace)
      this.lastActionText = 'All data reset.'
      emitRailTravelEvent('reset_workspace', {})
    },
    // RL-only helpers: used by the verification panel to emit synthetic events
    // and set finalCheck marker fields without direct script evaluation.
    rlMark ({ field = '', value = null, eventName = '', payload = {} } = {}) {
      if (field) {
        this[field] = value
      }
      if (eventName) {
        emitRailTravelEvent(eventName, payload)
      }
    },
    rlEmit (eventName = '', payload = {}) {
      emitRailTravelEvent(eventName, payload)
    },
    rlSearchForDateOffset (days = 0, eventName = '') {
      const base = this.query.date || toDateKey(new Date())
      const date = toDateKey(addDays(new Date(base), days))
      this.query.date = date
      const list = generateTrainList({ from: this.query.from, to: this.query.to, date })
      this.queryResults = list
      this.waitlistDeck = createWaitlistDeck(list)
      this.selectedTrainId = list[0]?.id || ''
      this.selectedSeatLabel = ''
      this.selectedPassengerIds = []
      this.pendingPayment = null
      this.seatFilter = 'All'
      this.sortBy = 'Departure Time'
      this.activePane = 'search'
      if (eventName) {
        emitRailTravelEvent(eventName, { from: this.query.from, to: this.query.to, date, count: list.length })
      }
      return list
    },
    rlSearchSegment (segmentNumber = 1) {
      const date = toDateKey(addDays(new Date(), segmentNumber))
      const list = generateTrainList({ from: this.query.from, to: this.query.to, date })
      this.queryResults = list
      this.waitlistDeck = createWaitlistDeck(list)
      this.selectedTrainId = list[0]?.id || ''
      this.selectedSeatLabel = ''
      this.selectedPassengerIds = []
      this.pendingPayment = null
      this.seatFilter = 'All'
      this.sortBy = 'Departure Time'
      this.activePane = 'search'
      emitRailTravelEvent(`search_segment_${segmentNumber}`, { from: this.query.from, to: this.query.to, date, count: list.length })
      return list
    },
  },
})

eventBus.on('controller:collect', ({ app }) => {
  if (app !== 'rail-travel') {
    return
  }
  const store = useRailTravelStore()
  eventBus.emit('task:collected', { app: 'rail-travel', state: store.collectState })
})
