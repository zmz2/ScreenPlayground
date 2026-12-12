import { chance, createSessionRng, pickByRng, randomFloat, randomInt, shuffleByRng } from '@/shared/utils/sessionRandom'

const sessionRng = createSessionRng(Date.now())

const CITY_THEMES = [
  {
    id: 'harbor-dusk',
    sessionLabel: 'Harbor Dusk Route',
    cityLabel: 'Bridge Harbor City',
    accent: '#c46f43',
    ink: '#4a352b',
    paper: '#f8efdf',
    guideLine: 'Review this week\'s most complete harbor route first, then decide which wishlist place to convert to a real check-in.',
    routeHeadline: 'Tidal embankment is best for linking coffee, old books and dusk walks.',
    memoryPrompt: 'Today is good for completing a citywalk journal with harbor breeze and neon.',
    zones: [
      { id: 'quay', name: 'Old Harbor Slope', mark: 'Q1', x: 18, y: 58 },
      { id: 'booklane', name: 'Wind Stack Book Street', mark: 'B2', x: 46, y: 34 },
      { id: 'market', name: 'Glass Market', mark: 'M3', x: 68, y: 62 },
      { id: 'ridge', name: 'North Bay Embankment', mark: 'R4', x: 84, y: 28 },
      { id: 'studio', name: 'Tide Line Workshop', mark: 'S5', x: 36, y: 76 },
    ],
  },
  {
    id: 'rain-bookwalk',
    sessionLabel: 'Rainy Night Bookwalk',
    cityLabel: 'Misty City',
    accent: '#66758f',
    ink: '#27364b',
    paper: '#edf1f6',
    guideLine: 'This round is better for reviewing tags and comments in a light rain scene, handle places you most want to revisit first.',
    routeHeadline: 'Old street book-rain line links two bookstores, an exhibition corner and a late-night snack stall into complete memories.',
    memoryPrompt: 'Today is good for reorganizing tags like quiet, solitude and good night views into stories.',
    zones: [
      { id: 'arcade', name: 'Rain Awning Arcade', mark: 'A1', x: 22, y: 52 },
      { id: 'alley', name: 'Old Paper Alley', mark: 'L2', x: 44, y: 30 },
      { id: 'station', name: 'Bridge Station Front', mark: 'T3', x: 72, y: 44 },
      { id: 'river', name: 'Gray Bridge Pier', mark: 'R4', x: 64, y: 74 },
      { id: 'cinema', name: 'Stack Lamp Shadow Lane', mark: 'C5', x: 30, y: 74 },
    ],
  },
  {
    id: 'hill-afternoon',
    sessionLabel: 'Hill Town Afternoon Route',
    cityLabel: 'Slope Light Hill Town',
    accent: '#9a6b4f',
    ink: '#47372e',
    paper: '#f6ebdf',
    guideLine: 'Prioritize checking if the flow between ramps, markets and galleries is smooth, then supplement the wishlist.',
    routeHeadline: 'Stair afternoon line is better for slow walks, focus on elevation changes and rest points.',
    memoryPrompt: 'Today is good for completing an afternoon roam between ramps, galleries and markets.',
    zones: [
      { id: 'stairs', name: 'Slope Stairs', mark: 'S1', x: 18, y: 40 },
      { id: 'market', name: 'Hill Market', mark: 'M2', x: 42, y: 62 },
      { id: 'gallery', name: 'White Wall Exhibition', mark: 'G3', x: 68, y: 34 },
      { id: 'lookout', name: 'Cloud Terrace Viewpoint', mark: 'L4', x: 84, y: 58 },
      { id: 'teahouse', name: 'Corner Tea House', mark: 'T5', x: 32, y: 76 },
    ],
  },
  {
    id: 'riverside-weekend',
    sessionLabel: 'Riverside Weekend Route',
    cityLabel: 'Clear Harbor Weekend City',
    accent: '#4f8a7a',
    ink: '#20463d',
    paper: '#eef7f2',
    guideLine: 'This round focuses on the intersection of riverside and market lines, several wishlist items are suitable for weekend completion.',
    routeHeadline: 'Pier slow walk line links market, cafe, park and night bridge into the most complete day.',
    memoryPrompt: 'Today is good for reviewing slow walk, recharge and friend gathering tags for the weekend.',
    zones: [
      { id: 'wharf', name: 'Clear Harbor Pier', mark: 'W1', x: 20, y: 62 },
      { id: 'park', name: 'Willow Bay Park', mark: 'P2', x: 50, y: 30 },
      { id: 'bridge', name: 'Fold Bridge Night Shore', mark: 'B3', x: 78, y: 56 },
      { id: 'market', name: 'Weekend Market', mark: 'M4', x: 44, y: 70 },
      { id: 'yard', name: 'Old Factory Yard', mark: 'Y5', x: 72, y: 24 },
    ],
  },
]

const PLACE_TYPES = [
  { id: 'cafe', name: 'Cafe', emoji: '☕' },
  { id: 'bookstore', name: 'Bookstore', emoji: '📚' },
  { id: 'gallery', name: 'Gallery', emoji: '🖼️' },
  { id: 'market', name: 'Market', emoji: '🧺' },
  { id: 'park', name: 'Park', emoji: '🌿' },
  { id: 'late-night', name: 'Late Night', emoji: '🌙' },
  { id: 'craft', name: 'Craft Shop', emoji: '🪡' },
  { id: 'other', name: 'Other Place', emoji: '📍' },
]

const MOOD_OPTIONS = ['Solitude', 'Stroll', 'Recharge', 'Photo', 'Friends', 'Rainy Night']
const TAG_POOL = ['Quiet', 'Good for work', 'Good night view', 'Photogenic', 'Good for solitude', 'Good with friends', 'Strong recharge', 'Stable service', 'Smooth route', 'Worth revisit']
const PHOTO_TONES = ['Film Orange', 'Moist Blue', 'Leather Brown', 'Glass Gray', 'Mint Green']

const SPOT_BLUEPRINTS = [
  { name: 'Tide Bridge Bean House', typeId: 'cafe', comments: ['Two rows of window lights are steady, good for slow sitting.', 'Clean coffee aroma, good for writing short notes.'], tags: ['Quiet', 'Good for work', 'Good for solitude'] },
  { name: 'Old Paper Pages Book House', typeId: 'bookstore', comments: ['Book selection is small but curation is precise.', 'The wooden chairs in the back are especially good for zoning out.'], tags: ['Quiet', 'Photogenic', 'Good for solitude'] },
  { name: 'Half Slope Exhibition', typeId: 'gallery', comments: ['Small exhibitions are light and nimble, 20 minutes is just right.', 'The handling of exhibition display and lighting is very restrained.'], tags: ['Photogenic', 'Smooth route', 'Worth revisit'] },
  { name: 'Morning Mist Market', typeId: 'market', comments: ['Stalls are not big, but the food line is complete.', 'Coming earlier would be more comfortable.'], tags: ['Strong recharge', 'Smooth route', 'Stable service'] },
  { name: 'Embankment Wind Field', typeId: 'park', comments: ['Evening wind is just right, good for a quick walk.', 'The bench by the bridge is perfect for a 5-minute stop.'], tags: ['Stroll', 'Good night view', 'Good with friends'] },
  { name: 'Drop Light Cafeteria', typeId: 'late-night', comments: ['More atmospheric at night than daytime.', 'Food is ordinary but the environment is relaxed.'], tags: ['Friends', 'Strong recharge', 'Good night view'] },
  { name: 'Needle Thread Workshop', typeId: 'craft', comments: ['Counter and walls are great for close-up shots.', 'Good for filling an hour gap to look around.'], tags: ['Photogenic', 'Worth revisit', 'Good with friends'] },
  { name: 'Under Bridge Film House', typeId: 'gallery', comments: ['Space is small but the exhibition mood is strong.', 'Good for dodging rain on a rainy day.'], tags: ['Rainy Night', 'Photogenic', 'Good for solitude'] },
  { name: 'Fork Road Hot Soup Shop', typeId: 'late-night', comments: ['Soup is steady, good for recharging.', 'Food comes out fast, perfect for the end of a route.'], tags: ['Strong recharge', 'Smooth route', 'Stable service'] },
  { name: 'Wind Stack Old Record Store', typeId: 'other', comments: ['Owner casually recommends whatever is playing.', 'Small but not crowded, good for one person to browse slowly.'], tags: ['Quiet', 'Good for solitude', 'Worth revisit'] },
  { name: 'Fold Bridge Photo Booth', typeId: 'other', comments: ['Atmosphere suddenly completes after lights come on at night.', 'Good for taking a relaxed group photo with friends.'], tags: ['Photogenic', 'Friends', 'Good night view'] },
  { name: 'Slope Tea House', typeId: 'cafe', comments: ['Tea and desserts are light, good for afternoon rest.', 'Window side offers view of the entire stair section.'], tags: ['Stroll', 'Quiet', 'Smooth route'] },
  { name: 'Pier Small Book Stall', typeId: 'bookstore', comments: ['Books are not many, but the reading rhythm is comfortable.', 'Good to visit after a riverside walk.'], tags: ['Good for solitude', 'Stroll', 'Worth revisit'] },
]

function clone (value) {
  return JSON.parse(JSON.stringify(value ?? null))
}

function makeId (prefix = 'roam') {
  return `${prefix}-${Date.now()}-${randomInt(0, 0xFF_FF_FF).toString(16).padStart(6, '0')}`
}

function wait (ms = 120) {
  return new Promise(resolve => setTimeout(resolve, ms))
}

function isoFromOffset (days = 0, hour = 10) {
  const date = new Date()
  date.setDate(date.getDate() - days)
  date.setHours(hour, randomInt(0, 50), 0, 0)
  return date.toISOString()
}

function dateKeyFromIso (iso = new Date().toISOString()) {
  const date = new Date(iso)
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function weekdayLabel (iso = new Date().toISOString()) {
  const week = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
  return week[new Date(iso).getDay()]
}

function routeTitle (zoneName = '', rng = sessionRng) {
  const head = pickByRng(['Slow Walk', 'Book Rain', 'Dusk', 'Ramp', 'Recharge', 'Night Bridge'], rng) || 'Roam'
  return `${zoneName}${head}`
}

function createRecord (blueprint, zone, routeId, index, rng) {
  const visitedAt = isoFromOffset(index + randomInt(0, 4, rng), randomInt(9, 21, rng))
  const mood = pickByRng(MOOD_OPTIONS, rng) || MOOD_OPTIONS[0]
  const tags = shuffleByRng([...blueprint.tags, ...TAG_POOL], rng).slice(0, randomInt(2, 4, rng))
  return {
    id: `record-${index + 1}`,
    name: blueprint.name,
    typeId: blueprint.typeId,
    zoneId: zone.id,
    zoneName: zone.name,
    rating: randomInt(3, 5, rng),
    mood,
    comment: pickByRng(blueprint.comments, rng) || 'Good for staying and looking around slowly.',
    tags,
    wantAgain: chance(0.68, rng),
    routeId,
    photoTone: pickByRng(PHOTO_TONES, rng) || PHOTO_TONES[0],
    visitedAt,
    date: dateKeyFromIso(visitedAt),
    weekday: weekdayLabel(visitedAt),
    createdAt: visitedAt,
    updatedAt: visitedAt,
  }
}

function createWishlistItem (blueprint, zone, index, rng) {
  return {
    id: `wish-${index + 1}`,
    name: `${blueprint.name}${pickByRng(['', ' · Want to go', ' · Complete next time'], rng) || ''}`.replace(/\s+/g, ' ').trim(),
    typeId: blueprint.typeId,
    zoneId: zone.id,
    zoneName: zone.name,
    priority: pickByRng(['High', 'Medium', 'Low'], rng) || 'Medium',
    reason: pickByRng([
      'On the way of recent slow walk route, good for completing an entire line.',
      'Tags are close to your recent preferences for quiet/night views.',
      'Friend mentioned it once, good for converting to weekend candidate.',
      'Can form a closed loop with existing routes, won\'t be detoured.',
    ], rng) || 'Can be arranged into next citywalk.',
    tags: shuffleByRng([...blueprint.tags, ...TAG_POOL], rng).slice(0, 3),
    moodHint: pickByRng(MOOD_OPTIONS, rng) || 'Stroll',
    createdAt: isoFromOffset(index + 1, randomInt(10, 20, rng)),
  }
}

function buildRoutes (theme, rng) {
  const zonePool = shuffleByRng(theme.zones, rng)
  return zonePool.slice(0, 3).map((zone, index) => ({
    id: `route-${index + 1}`,
    title: routeTitle(zone.name, rng),
    themeLabel: pickByRng(['Weekend Stroll', 'Rainy Night Complete', 'Gallery Link', 'Recharge Short'], rng) || 'Weekend Stroll',
    zoneId: zone.id,
    zoneName: zone.name,
    dateLabel: `${pickByRng(['This Saturday', 'Sunday Evening', 'Weekday Night', 'This Afternoon'], rng) || 'This weekend'} · ${randomInt(2, 4, rng)} stops`,
    note: pickByRng([
      'Start from the quietest stop first, leave the recharge place for the end.',
      'This line is better for walking and shooting, don\'t rush the pace.',
      'Good for truly completing one point from the wishlist.',
      'Recommend reserving 15 minutes for the mid-section bookstore or gallery.',
    ], rng) || 'Good for slow completion.',
    coverTone: pickByRng(PHOTO_TONES, rng) || PHOTO_TONES[0],
    recordIds: [],
    featured: index === 0,
  }))
}

function ensureRoutesHaveStops (routes = [], records = [], rng = sessionRng) {
  const recordsByZone = routes.reduce((map, route) => {
    map[route.id] = records.filter(record => record.routeId === route.id)
    return map
  }, {})

  for (const route of routes) {
    const current = recordsByZone[route.id] || []
    if (current.length >= 2) {
      route.recordIds = current.map(item => item.id)
      continue
    }
    const candidates = records.filter(record => record.zoneId === route.zoneId && record.routeId !== route.id)
    for (const record of candidates.slice(0, 2 - current.length)) {
      record.routeId = route.id
    }
    route.recordIds = records.filter(record => record.routeId === route.id).map(item => item.id)
  }

  const idleRecords = records.filter(record => !record.routeId)
  for (const record of idleRecords) {
    const fallback = routes.find(route => route.zoneId === record.zoneId) || pickByRng(routes, rng) || routes[0]
    if (!fallback) {
      continue
    }
    record.routeId = fallback.id
    fallback.recordIds = [...new Set([...(fallback.recordIds || []), record.id])]
  }
}

function buildSessionState (seed = Date.now() ^ (Date.now() % 1e9)) {
  const rng = createSessionRng(seed)
  const theme = pickByRng(CITY_THEMES, rng) || CITY_THEMES[0]
  const routes = buildRoutes(theme, rng)
  const selectedSpots = shuffleByRng(SPOT_BLUEPRINTS, rng).slice(0, randomInt(6, 8, rng))
  const records = selectedSpots.map((spot, index) => {
    const zone = pickByRng(theme.zones, rng) || theme.zones[0]
    const candidateRoutes = routes.filter(route => route.zoneId === zone.id)
    const route = chance(0.7, rng) ? (pickByRng(candidateRoutes, rng) || pickByRng(routes, rng) || null) : null
    return createRecord(spot, zone, route?.id || '', index, rng)
  })

  ensureRoutesHaveStops(routes, records, rng)

  const usedNames = new Set(records.map(record => record.name))
  const wishlistBlueprints = shuffleByRng(SPOT_BLUEPRINTS.filter(item => !usedNames.has(item.name)), rng).slice(0, randomInt(3, 4, rng))
  const wishlist = wishlistBlueprints.map((spot, index) => createWishlistItem(spot, pickByRng(theme.zones, rng) || theme.zones[0], index, rng))
  const tagLibrary = [...new Set(records.flatMap(record => record.tags).concat(wishlist.flatMap(item => item.tags)).concat(TAG_POOL.slice(0, 4)))]
  const featuredRoute = routes.find(route => route.featured) || routes[0]

  return {
    sessionMeta: {
      sessionTag: `${theme.sessionLabel}-${randomInt(12, 98, rng)}`,
      batchLabel: theme.sessionLabel,
      cityLabel: theme.cityLabel,
      accent: theme.accent,
      ink: theme.ink,
      paper: theme.paper,
      guideLine: theme.guideLine,
      routeHeadline: theme.routeHeadline,
      memoryPrompt: theme.memoryPrompt,
      openedAt: isoFromOffset(0, randomInt(9, 21, rng)),
      featuredRouteId: featuredRoute?.id || '',
    },
    placeTypes: clone(PLACE_TYPES),
    zones: clone(theme.zones),
    moodOptions: [...MOOD_OPTIONS],
    records,
    routes,
    wishlist,
    tagLibrary,
  }
}

let sessionSeed = Date.now() ^ (Date.now() % 1e9)
let cachedSession = null

function ensureSession () {
  if (!cachedSession) {
    cachedSession = buildSessionState(sessionSeed)
  }
  return cachedSession
}

export function resetSoulLeatherMockSession (seed = Date.now() ^ (Date.now() % 1e9)) {
  sessionSeed = seed
  cachedSession = null
}

export function restoreSoulLeatherMockSession (snapshot = {}) {
  cachedSession = clone(snapshot)
}

export function fetchSoulLeatherSessionSnapshot () {
  return clone(ensureSession())
}

export async function fetchSoulLeatherSession () {
  await wait(120)
  return clone(ensureSession())
}

export async function createSoulLeatherImportedRecord (input = {}) {
  await wait(80)
  const session = ensureSession()
  const zone = pickByRng(session.zones, sessionRng) || session.zones[0]
  const route = session.routes.find(item => item.featured) || session.routes[0]
  return {
    id: makeId('record-imported'),
    name: String(input.name || `On-site note ${randomInt(12, 88)}`).trim(),
    typeId: String(input.typeId || 'other'),
    zoneId: zone?.id || '',
    zoneName: zone?.name || 'Unknown zone',
    rating: Number(input.rating || randomInt(3, 5)),
    mood: String(input.mood || pickByRng(MOOD_OPTIONS) || 'Stroll'),
    comment: String(input.comment || 'An on-site record completed from the wishlist.').trim(),
    tags: Array.isArray(input.tags) && input.tags.length > 0 ? [...input.tags] : shuffleByRng(TAG_POOL).slice(0, 3),
    wantAgain: true,
    routeId: route?.id || '',
    photoTone: pickByRng(PHOTO_TONES) || PHOTO_TONES[0],
    visitedAt: new Date().toISOString(),
    date: dateKeyFromIso(new Date().toISOString()),
    weekday: weekdayLabel(new Date().toISOString()),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  }
}
