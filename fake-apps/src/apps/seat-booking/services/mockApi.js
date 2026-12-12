import { createSessionRng, pickByRng, randomInt, shuffleByRng } from '@/shared/utils/sessionRandom'

const sessionRng = createSessionRng()
const SESSION_STORAGE_KEY = 'seat-booking:mockSession:v2'
const NETWORK_DELAY = [120, 240]

const GENRES = ['Sci-Fi Adventure', 'Mystery Thriller', 'Urban Romance', 'Anime Action', 'Historical Epic', 'Family Comedy', 'Fantasy Adventure']
const FORMATS = ['2D', '3D', 'IMAX', 'Dolby']
const DATE_LABELS = ['Today', 'Tomorrow', 'Day After', 'Weekend']
const SESSION_THEMES = [
  { accent: '#d2693e', venueLabel: 'Stellar Cinema', businessLabel: 'Golden Session Day', deskNote: 'Upcoming sessions need attention on remaining seats and package conversion.', marquee: 'Golden Night' },
  { accent: '#7d2f53', venueLabel: 'Twilight Theater', businessLabel: 'Night Marathon Day', deskNote: 'Night sessions have higher occupancy. Keep adjacent seat and waitlist guidance smooth.', marquee: 'Night Reel' },
  { accent: '#2b6777', venueLabel: 'Coastal Film Bureau', businessLabel: 'Weekend Family Day', deskNote: 'Many family orders. Make package and double-seat descriptions clearer.', marquee: 'Weekend Matinee' },
  { accent: '#9d7c2f', venueLabel: 'Shimmer Theater', businessLabel: 'Premiere Event Day', deskNote: 'Popular films fluctuate more. Remaining seats and queue prompts must be prominent.', marquee: 'Premiere Desk' },
]

const TITLE_HEADS = ['Stellar', 'Backlight', 'Tide', 'Mirror City', 'Polar Night', 'Silver Shards', 'Flowing Fire', 'Mist Harbor', 'Distant Peak', 'Burn Point']
const TITLE_TAILS = ['Clouds', 'Route', 'Movement', 'Return', 'Disorder', 'Undercurrent', 'Plan', 'Pilgrimage', 'Transition', 'Echo']
const MOODS = ['Great for couples night out', 'Great for friend groups', 'Great for weekend relaxation', 'Great for family viewing', 'Great for IMAX experience']
const SYNOPSIS_BITS = ['Revolves around an out-of-control livestream', 'About old friends reuniting and urban memories', 'Triggering a chain of mysteries in a border town', 'Interweaving stage spotlights with secret deals', 'Depicting the cost behind a cross-sea operation']
const FORMAT_NOTES = ['Best central sound field', 'Strongest front-row visual impact', 'Most balanced rear seating experience', 'Easiest aisle access']

const SNACK_LIBRARY = [
  { id: 'snack-popcorn', name: 'Caramel Popcorn Bucket', price: 24, tag: 'Most Popular', desc: 'Large size, perfect for sharing.' },
  { id: 'snack-cola', name: 'Iced Cola Duo', price: 18, tag: 'Refreshing', desc: 'Two-cup set, great for night sessions.' },
  { id: 'snack-hotdog', name: 'Hot Dog Roll', price: 20, tag: 'Filling', desc: 'Great for long films.' },
  { id: 'snack-nacho', name: 'Cheese Nachos', price: 26, tag: 'Recommended Add-on', desc: 'Served with cheese sauce and jalapenos.' },
  { id: 'snack-coffee', name: 'Night Espresso', price: 16, tag: 'Energizing', desc: 'More common during premieres and long films.' },
  { id: 'snack-kids', name: 'Family Pack', price: 28, tag: 'Family', desc: 'Includes juice, mini popcorn, and stickers.' },
]

const BUNDLE_LIBRARY = [
  { id: 'bundle-flex', name: 'Flexible Reschedule Package', fee: 12, discount: 8, desc: 'Reschedule once on show day. Good for uncertain plans.', badge: 'Peace of Mind' },
  { id: 'bundle-snack', name: 'Movie Enjoyment Package', fee: 18, discount: 10, desc: 'Includes drink voucher and snack discount. Great for couples night.', badge: 'Save Money' },
  { id: 'bundle-vip', name: 'Stellar VIP Package', fee: 28, discount: 18, desc: 'Priority entry, commemorative ticket stub, and seat discount.', badge: 'Premiere' },
  { id: 'bundle-family', name: 'Family Friendly Package', fee: 16, discount: 12, desc: 'Priority for family sessions. Includes kids add-on coupon.', badge: 'Family' },
]

function clone (value) {
  return JSON.parse(JSON.stringify(value ?? null))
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

function uid (prefix = 'seat') {
  return `${prefix}-${Date.now()}-${randomInt(0, 999_999, sessionRng).toString(16).slice(2, 8)}`
}

function wait () {
  const [min, max] = NETWORK_DELAY
  const delay = randomInt(min, max, sessionRng)
  return new Promise(resolve => setTimeout(resolve, delay))
}

function sample (list = []) {
  if (!Array.isArray(list) || list.length === 0) {
    return null
  }
  return list[randomInt(0, list.length - 1, sessionRng)]
}

function sampleMany (list = [], count = 1) {
  const pool = [...list]
  const picked = []
  while (pool.length > 0 && picked.length < count) {
    const index = randomInt(0, pool.length - 1, sessionRng)
    picked.push(pool[index])
    pool.splice(index, 1)
  }
  return picked
}

function money (value = 0) {
  return Number(value || 0).toFixed(0)
}

function nowText (ts = Date.now()) {
  return new Date(ts).toLocaleString('en-US', { hour12: false })
}

function addDays (days = 0) {
  const date = new Date()
  date.setDate(date.getDate() + days)
  return date
}

function toDateKey (date = new Date()) {
  const d = new Date(date)
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

function weekdayText (date = new Date()) {
  const week = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
  return week[date.getDay()]
}

function createDateOptions () {
  return Array.from({ length: 4 }).map((_, index) => {
    const date = addDays(index)
    const key = toDateKey(date)
    const day = String(date.getDate()).padStart(2, '0')
    const month = String(date.getMonth() + 1).padStart(2, '0')
    return {
      key,
      label: `${DATE_LABELS[index] || weekdayText(date)} ${month}/${day}`,
      weekday: weekdayText(date),
      isToday: index === 0,
    }
  })
}

function seatLabel (row, col) {
  const rowText = String.fromCharCode(64 + row)
  return `${rowText}${String(col).padStart(2, '0')}`
}

function buildSeatMap (showtime = {}, baseDemand = 0.3) {
  const rows = 8
  const cols = 12
  const seats = []
  for (let row = 1; row <= rows; row += 1) {
    for (let col = 1; col <= cols; col += 1) {
      const middleBias = row >= 3 && row <= 6 && col >= 4 && col <= 9
      const premium = middleBias && row !== 1
      const soldChance = Math.min(0.72, baseDemand + (premium ? 0.12 : 0))
      const sold = sessionRng() < soldChance
      seats.push({
        id: `${showtime.id}-${row}-${col}`,
        row,
        col,
        label: seatLabel(row, col),
        zone: row <= 2 ? 'Front' : (row >= 7 ? 'Rear' : 'Center'),
        type: premium ? 'Premium' : 'Standard',
        status: sold ? 'sold' : 'available',
      })
    }
  }
  return { rows, cols, seats }
}

function summarizeSeatMap (seatMap = {}) {
  const seats = Array.isArray(seatMap.seats) ? seatMap.seats : []
  const available = seats.filter(seat => seat.status === 'available')
  const sold = seats.length - available.length
  return {
    capacity: seats.length,
    remainingSeats: available.length,
    soldSeats: sold,
    occupancyRate: seats.length > 0 ? Math.round((sold / seats.length) * 100) : 0,
  }
}

function syncShowtimeInventory (dataset, showtimeId = '') {
  const target = dataset.shows.flatMap(show => show.showtimes).find(item => item.id === showtimeId)
  if (!target) {
    return
  }
  const seatMap = dataset.seatMaps[showtimeId]
  const summary = summarizeSeatMap(seatMap)
  target.capacity = summary.capacity
  target.remainingSeats = summary.remainingSeats
  target.occupancyRate = summary.occupancyRate
  target.sellStatus = summary.remainingSeats <= 6 ? 'Selling Fast' : (summary.remainingSeats <= 18 ? 'Hot Selling' : 'Plenty Available')
}

function createShowtimes (showId, dateOptions = [], toneSeed = 0) {
  const timePool = ['10:40', '12:30', '14:20', '16:50', '18:40', '20:25', '22:05']
  const hallPool = ['Hall A · IMAX', 'Hall B · Surround', 'Hall C · Dolby', 'Hall D · Studio']
  let cursor = 0
  return dateOptions.flatMap((dateItem, dayIndex) => {
    const count = dayIndex === 0 ? 3 : 2 + (dayIndex % 2)
    const selectedTimes = sampleMany(timePool, count).sort()
    return selectedTimes.map((time, timeIndex) => {
      const format = FORMATS[(toneSeed + dayIndex + timeIndex) % FORMATS.length]
      const basePrice = 39 + dayIndex * 4 + timeIndex * 5 + toneSeed * 2
      const showtime = {
        id: `${showId}-st-${cursor}`,
        dateKey: dateItem.key,
        dateLabel: dateItem.label,
        weekday: dateItem.weekday,
        time,
        hall: hallPool[(dayIndex + timeIndex + toneSeed) % hallPool.length],
        format,
        basePrice,
        premiumDelta: 10 + (dayIndex % 2) * 2,
        moodNote: sample(FORMAT_NOTES),
        badge: sample(['Premiere Pick', 'Couple Friendly', 'Family Session', 'Powerful Sound', 'Seats Available']),
      }
      cursor += 1
      return showtime
    })
  })
}

const MOVIE_POSTER_IDS = [
  '1067', '1043', '1069', '1083', '1074', '1060', '1080', '1082', '1077', '1071',
  '1065', '1062', '1058', '1055', '1051', '1049', '1046', '1042', '1038', '1035',
  '1032', '1028', '1025', '1022', '1019', '1016', '1013', '1011', '1008', '1005',
  '1003', '1001', '1047', '1048', '1050', '1053', '1056', '1059', '1063', '1066',
  '1070', '1073', '1076', '1079', '1084', '1086', '1088', '1090', '1093', '1095',
]

const MOVIE_TITLES = [
  'Distant Peak Undercurrent', 'Tide Plan', 'Stellar Echo', 'Flowing Fire Clouds', 'Burn Point Plan',
  'Burn Point Return', 'Mist Harbor Route', 'Dark Surge Edge', 'Aurora Hunt', 'Mist Corridor',
  'Deep Divers', 'Backlight City', 'Dawn Moment', 'Silent Witness', 'Wind Whisperer',
  'Night Voyage', 'Floating World', 'Thousand Faces', 'Counterclockwise', 'Borderline',
  'Dark Matter', 'Zero Degrees', 'Quantum Mystery', 'Time Fold', 'Mirror Life',
  'Deep Sea Voyage', 'Under Aurora', 'Storm Chaser', 'Night Pursuit', 'Heavy Mist',
  'Silent Confession', 'Backlight Shadow', 'Abyss Gaze', 'Aurora Mystery', 'Mist Forest',
  'Night Walker', 'Time Rescue', 'Light Chaser', 'Mist City', 'Night Mystery',
  'Aurora City', 'Mist Chase', 'Night Aurora', 'Backlight Chase', 'Wind Chaser',
  'Deep Sea Chase', 'Mist Track', 'Aurora Track', 'Night Track', 'Backlight Track',
]

function createShows (dateOptions = []) {
  const shuffledTitles = shuffleByRng([...MOVIE_TITLES], sessionRng)

  return shuffledTitles.map((title, index) => ({
    id: `show-${index + 1}`,
    title,
    genre: GENRES[index % GENRES.length],
    duration: randomInt(94, 142, sessionRng),
    rating: (7.2 + sessionRng() * 2).toFixed(1),
    formats: sampleMany(FORMATS, randomInt(2, 3, sessionRng)),
    moodTag: sample(MOODS),
    synopsis: sample(SYNOPSIS_BITS),
    criticLine: sample(['Audience buzz rising', 'Great for big screen', 'High twist density in second half', 'Light pace, great for weekend screenings']),
    posterTone: sample(['ember', 'marine', 'velvet', 'copper', 'cobalt']),
    posterMark: title.slice(0, 2),
    posterUrl: `https://picsum.photos/id/${MOVIE_POSTER_IDS[index % MOVIE_POSTER_IDS.length]}/400/600`,
    showtimes: createShowtimes(`show-${index + 1}`, dateOptions, index),
  }))
}

function createSnackPool () {
  return sampleMany(SNACK_LIBRARY, 4).map(item => ({ ...item }))
}

function createBundlePool () {
  return sampleMany(BUNDLE_LIBRARY, 3).map(item => ({ ...item }))
}

function seatIdsForSeedOrder (seatMap = {}, count = 2) {
  const available = (seatMap.seats || [])
    .filter(seat => seat.status === 'available')
    .sort((a, b) => (a.row - b.row) || (a.col - b.col))
  return available.slice(0, count)
}

function createOrderRecord ({ dataset, show, showtime, seats, bundleId = '', snacks = [], coupon = '', totals = {}, status = 'Ticketed', note = 'Ticketing complete' }) {
  const bundle = dataset.bundleOptions.find(item => item.id === bundleId) || null
  const orderId = uid('seat-order')
  const createdAt = nowText()
  const qrSeed = String(orderId).slice(-8).toUpperCase()
  return {
    orderId,
    orderNo: `XM-${randomInt(100_000, 999_999, sessionRng)}`,
    status,
    createdAt,
    paidAt: createdAt,
    qrSeed,
    gate: sample(['Gate 1', 'Gate 2', 'VIP Lane', 'East Gate']),
    venueLabel: dataset.sessionMeta.venueLabel,
    showId: show.id,
    showTitle: show.title,
    showtimeId: showtime.id,
    dateKey: showtime.dateKey,
    dateLabel: showtime.dateLabel,
    weekday: showtime.weekday,
    time: showtime.time,
    hall: showtime.hall,
    format: showtime.format,
    seats: seats.map(item => ({ ...item })),
    seatText: seats.map(item => item.label).join(', '),
    snacks: snacks.map(item => ({ ...item })),
    snackText: snacks.length > 0 ? snacks.map(item => `${item.name} x${item.qty}`).join(', ') : 'No snacks',
    bundleId: bundle?.id || '',
    bundleName: bundle?.name || 'None selected',
    coupon: coupon || '',
    totals: {
      seatTotal: Number(totals.seatTotal || 0),
      snackTotal: Number(totals.snackTotal || 0),
      bundleFee: Number(totals.bundleFee || 0),
      discount: Number(totals.discount || 0),
      total: Number(totals.total || 0),
    },
    timeline: [
      { id: uid('timeline'), time: createdAt, title: 'Order Locked', detail: `${show.title} ${showtime.time} ${showtime.hall}` },
      { id: uid('timeline'), time: createdAt, title: 'Ticketing Complete', detail: note },
    ],
  }
}

function seedOrders (dataset) {
  const allShowtimes = dataset.shows.flatMap(show => show.showtimes.map(showtime => ({ show, showtime })))
  const first = allShowtimes[0]
  const second = allShowtimes[2]
  const seeded = []
  for (const [index, pair] of [first, second].entries()) {
    if (!pair) {
      continue
    }
    const seatMap = dataset.seatMaps[pair.showtime.id]
    const seats = seatIdsForSeedOrder(seatMap, index === 0 ? 2 : 1)
    if (seats.length === 0) {
      continue
    }
    for (const item of seats) {
      const target = seatMap.seats.find(seat => seat.id === item.id)
      if (target) {
        target.status = 'sold'
      }
    }
    syncShowtimeInventory(dataset, pair.showtime.id)
    const bundleId = dataset.bundleOptions[index]?.id || ''
    const order = createOrderRecord({
      dataset,
      show: pair.show,
      showtime: pair.showtime,
      seats,
      bundleId,
      snacks: index === 0 ? [{ ...dataset.snackOptions[0], qty: 1 }] : [],
      coupon: index === 0 ? 'MOVIE10' : '',
      totals: {
        seatTotal: seats.reduce((sum, item) => sum + pair.showtime.basePrice + (item.type === 'Premium' ? pair.showtime.premiumDelta : 0), 0),
        snackTotal: index === 0 ? Number(dataset.snackOptions[0]?.price || 0) : 0,
        bundleFee: Number(dataset.bundleOptions[index]?.fee || 0),
        discount: Number((index === 0 ? 10 : 0) + (dataset.bundleOptions[index]?.discount || 0)),
        total: 0,
      },
      status: index === 0 ? 'Ready to Enter' : 'Archived',
      note: index === 0 ? 'System preserved a recent order for homepage display and comparison.' : 'System preserved a historical order for detail page and timeline verification.',
    })
    order.totals.total = Math.max(0, order.totals.seatTotal + order.totals.snackTotal + order.totals.bundleFee - order.totals.discount)
    seeded.push(order)
  }
  dataset.orders = seeded.reverse()
}

function createNotices (dataset) {
  const notices = [
    {
      id: uid('notice'),
      tone: 'info',
      title: `Switched to "${dataset.sessionMeta.businessLabel}"`,
      detail: dataset.sessionMeta.deskNote,
      createdAt: nowText(),
    },
  ]
  for (const order of dataset.orders.slice(0, 2)) {
    notices.push({
      id: uid('notice'),
      tone: 'success',
      title: `${order.showTitle} ticket generated`,
      detail: `${order.dateLabel} ${order.time} · ${order.hall} · ${order.seatText}`,
      createdAt: nowText(),
    })
  }
  return notices
}

function createSessionDataset () {
  const theme = sample(SESSION_THEMES)
  const dateOptions = createDateOptions()
  const shows = createShows(dateOptions)
  const sessionMeta = {
    sessionTag: `${sample(['Morning', 'Night', 'Weekend', 'Premiere'])}-${sample(['Amber', 'Gold', 'Deep', 'Azure'])}-${randomInt(12, 96, sessionRng)}`,
    venueLabel: theme.venueLabel,
    businessLabel: theme.businessLabel,
    deskNote: theme.deskNote,
    marquee: theme.marquee,
    accent: theme.accent,
    openedAt: nowText(),
    dateOptions,
  }
  const snackOptions = createSnackPool()
  const bundleOptions = createBundlePool()
  const seatMaps = {}

  for (const show of shows) {
    for (const showtime of show.showtimes) {
      const demand = 0.18 + Number(show.rating) / 20 + sessionRng() * 0.12
      seatMaps[showtime.id] = buildSeatMap(showtime, demand)
      syncShowtimeInventory({ shows, seatMaps }, showtime.id)
    }
    show.hotScore = Math.max(...show.showtimes.map(item => 100 - Number(item.remainingSeats || 0)))
  }

  const dataset = {
    sessionMeta,
    shows,
    seatMaps,
    snackOptions,
    bundleOptions,
    orders: [],
    notices: [],
  }

  seedOrders(dataset)
  dataset.notices = createNotices(dataset)
  dataset.sessionMeta.featuredShowId = [...shows].sort((a, b) => (b.hotScore || 0) - (a.hotScore || 0))[0]?.id || shows[0]?.id || ''
  dataset.sessionMeta.hotlineText = sample(['Tonight 20:25 show occupancy rising', 'Couples night adjacent seats most popular', 'Family slots better for morning and afternoon'])
  return dataset
}

let dataset = null

function readStoredSession () {
  const store = storage()
  if (!store) {
    return null
  }
  try {
    const raw = store.getItem(SESSION_STORAGE_KEY)
    if (!raw) {
      return null
    }
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object') {
      return null
    }
    if (!parsed.sessionMeta || !Array.isArray(parsed.shows)) {
      return null
    }
    return parsed
  } catch {
    return null
  }
}

function writeStoredSession () {
  const store = storage()
  if (!store || !dataset) {
    return
  }
  try {
    store.setItem(SESSION_STORAGE_KEY, JSON.stringify(clone(dataset)))
  } catch {
    // ignore storage failures in mock mode
  }
}

function hydrateSession () {
  const stored = readStoredSession()
  if (!stored) {
    return false
  }
  dataset = clone(stored)
  return true
}

function ensureDataset () {
  if (!dataset) {
    if (!hydrateSession()) {
      dataset = createSessionDataset()
      writeStoredSession()
    }
  }
}

export function resetSeatBookingMockSession () {
  dataset = createSessionDataset()
  writeStoredSession()
  return clone(dataset)
}

export function restoreSeatBookingMockSession (snapshot = {}) {
  const next = clone(snapshot)
  if (!next || !next.sessionMeta || !Array.isArray(next.shows)) {
    return clone(dataset)
  }
  dataset = {
    sessionMeta: clone(next.sessionMeta),
    shows: Array.isArray(next.shows) ? next.shows.map(item => clone(item)) : [],
    seatMaps: clone(next.seatMaps || {}),
    snackOptions: Array.isArray(next.snackOptions) ? next.snackOptions.map(item => clone(item)) : [],
    bundleOptions: Array.isArray(next.bundleOptions) ? next.bundleOptions.map(item => clone(item)) : [],
    orders: Array.isArray(next.orders) ? next.orders.map(item => clone(item)) : [],
    notices: Array.isArray(next.notices) ? next.notices.map(item => clone(item)) : [],
  }
  writeStoredSession()
  return clone(dataset)
}

export function fetchSeatBookingSessionSnapshot () {
  ensureDataset()
  return clone(dataset)
}

export async function fetchSeatBookingSession () {
  ensureDataset()
  await wait()
  return clone({
    sessionMeta: dataset.sessionMeta,
    shows: dataset.shows,
    snackOptions: dataset.snackOptions,
    bundleOptions: dataset.bundleOptions,
    orders: dataset.orders,
    notices: dataset.notices,
  })
}

export async function fetchShows () {
  ensureDataset()
  await wait()
  return clone(dataset.shows)
}

export async function fetchShowDetail (id = '') {
  ensureDataset()
  await wait()
  return clone(dataset.shows.find(show => show.id === id) || null)
}

export async function fetchSeatMap (showtimeId = '') {
  ensureDataset()
  await wait()
  return clone(dataset.seatMaps[showtimeId] || { rows: 0, cols: 0, seats: [] })
}

export async function fetchSnacks () {
  ensureDataset()
  await wait()
  return clone(dataset.snackOptions)
}

export async function fetchBundles () {
  ensureDataset()
  await wait()
  return clone(dataset.bundleOptions)
}

export async function fetchOrders () {
  ensureDataset()
  await wait()
  return clone(dataset.orders)
}

export async function fetchNotices () {
  ensureDataset()
  await wait()
  return clone(dataset.notices)
}

export async function createOrder (payload = {}) {
  ensureDataset()
  await wait()

  const show = dataset.shows.find(item => item.id === payload.showId)
  const showtime = show?.showtimes?.find(item => item.id === payload.showtimeId)
  const seatMap = dataset.seatMaps[payload.showtimeId]
  const requestedSeats = Array.isArray(payload.seats) ? payload.seats : []

  if (!show || !showtime || !seatMap || requestedSeats.length === 0) {
    throw new Error('Order information incomplete. Cannot issue ticket.')
  }

  const resolvedSeats = requestedSeats.map(item => seatMap.seats.find(seat => seat.id === item.id)).filter(Boolean)
  if (resolvedSeats.length !== requestedSeats.length) {
    throw new Error('Some seats do not exist. Please select again.')
  }
  if (resolvedSeats.some(seat => seat.status !== 'available')) {
    throw new Error('Some seats are already taken. Please select again.')
  }

  for (const seat of resolvedSeats) {
    seat.status = 'sold'
  }
  syncShowtimeInventory(dataset, payload.showtimeId)

  const order = createOrderRecord({
    dataset,
    show,
    showtime,
    seats: resolvedSeats,
    bundleId: payload.bundleId,
    snacks: Array.isArray(payload.snacks) ? payload.snacks : [],
    coupon: payload.coupon || '',
    totals: payload.totals || {},
    status: 'Ready to Enter',
    note: 'Ticketing complete. Please use the electronic ticket code to enter before showtime.',
  })

  dataset.orders = [order, ...dataset.orders].slice(0, 12)
  dataset.notices = [
    {
      id: uid('notice'),
      tone: 'success',
      title: `${show.title} ticketed`,
      detail: `${showtime.dateLabel} ${showtime.time} · ${order.seatText} · Total $${money(order.totals.total)}`,
      createdAt: nowText(),
    },
    {
      id: uid('notice'),
      tone: 'warn',
      title: `${showtime.hall} Entry Reminder`,
      detail: `Please arrive at ${order.gate} 15 minutes before showtime and use your electronic ticket code to enter.`,
      createdAt: nowText(),
    },
    ...dataset.notices,
  ].slice(0, 10)

  writeStoredSession()
  return clone(order)
}

export async function fetchOrderDetail (orderId = '') {
  ensureDataset()
  await wait()
  return clone(dataset.orders.find(item => item.orderId === orderId) || null)
}

export const seatBookingMeta = {
  genres: GENRES,
  formats: FORMATS,
  couponHints: ['MOVIE10', 'VIP20'],
}
