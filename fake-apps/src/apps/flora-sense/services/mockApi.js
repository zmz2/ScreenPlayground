import { chance, createSessionRng, pickByRng, randomInt } from '@/shared/utils/sessionRandom'

const STORAGE_KEY = 'flora-sense-local-v1'

const seedState = {
  plants: [
    {
      id: 'monstera-01',
      name: 'Monstera',
      species: 'Monstera Deliciosa',
      lightNeed: 'Indirect Light',
      location: 'Living Room Window',
      waterCycleDays: 5,
      fertilizeCycleDays: 21,
      lastWateredAt: '2026-02-24T08:00:00.000Z',
      lastFertilizedAt: '2026-02-10T08:00:00.000Z',
      health: 86,
      pinned: true,
      photoTone: 'emerald',
    },
    {
      id: 'ficus-02',
      name: 'Fiddle Leaf Fig',
      species: 'Ficus Lyrata',
      lightNeed: 'Bright Light',
      location: 'East Balcony',
      waterCycleDays: 7,
      fertilizeCycleDays: 28,
      lastWateredAt: '2026-02-20T08:00:00.000Z',
      lastFertilizedAt: '2026-02-01T08:00:00.000Z',
      health: 73,
      pinned: false,
      photoTone: 'amber',
    },
    {
      id: 'aloe-03',
      name: 'Aloe Vera',
      species: 'Aloe Vera',
      lightNeed: 'Full Sun',
      location: 'East Balcony',
      waterCycleDays: 10,
      fertilizeCycleDays: 35,
      lastWateredAt: '2026-02-25T08:00:00.000Z',
      lastFertilizedAt: '2026-01-31T08:00:00.000Z',
      health: 91,
      pinned: false,
      photoTone: 'jade',
    },
    {
      id: 'calathea-04',
      name: 'Prayer Plant',
      species: 'Calathea Orbifolia',
      lightNeed: 'Low Light',
      location: 'Study Corner',
      waterCycleDays: 4,
      fertilizeCycleDays: 18,
      lastWateredAt: '2026-02-26T08:00:00.000Z',
      lastFertilizedAt: '2026-02-14T08:00:00.000Z',
      health: 78,
      pinned: false,
      photoTone: 'mint',
    },
  ],
  journalEntries: [
    {
      id: 'j-01',
      plantId: 'monstera-01',
      action: 'watering',
      note: 'Stable condition after leaf spray.',
      lux: 560,
      at: '2026-02-26T07:35:00.000Z',
      photoTone: 'emerald',
    },
    {
      id: 'j-02',
      plantId: 'ficus-02',
      action: 'fertilizing',
      note: 'Slow-release fertilizer applied, no root issues.',
      lux: 760,
      at: '2026-02-25T09:10:00.000Z',
      photoTone: 'amber',
    },
    {
      id: 'j-03',
      plantId: 'calathea-04',
      action: 'observation',
      note: 'Leaf edges slightly curled, planning to increase humidity.',
      lux: 300,
      at: '2026-02-24T20:15:00.000Z',
      photoTone: 'mint',
    },
  ],
  meter: {
    lux: 520,
    trend: [460, 490, 515, 530, 545, 520],
    updatedAt: '2026-02-28T10:20:00.000Z',
  },
  locations: ['Living Room Window', 'East Balcony', 'Study Corner', 'Bedroom'],
  reminderSettings: {
    enabled: true,
    leadDays: 1,
    overcareAlert: true,
    snoozedUntil: '',
  },
  personalization: {
    layoutMode: 'cascade',
    highlightRisk: true,
  },
}

function wait (ms = 120) {
  return new Promise(resolve => setTimeout(resolve, ms))
}

function clone (value) {
  return structuredClone(value)
}

const lightNeedPool = ['Indirect Light', 'Bright Light', 'Low Light', 'Soft Morning Light', 'Full Sun']
const locationPool = ['Living Room Window', 'East Balcony', 'Study Corner', 'Bedroom', 'Entryway Cabinet', 'South-facing Desk']
const tonePool = ['emerald', 'amber', 'jade', 'mint', 'sage', 'olive']
const journalNotePool = [
  'Leaves spread out, stable condition.',
  'Top soil slightly dry, watering arranged.',
  'New leaf unfolding, continue monitoring.',
  'More even light today, leaves looking brighter.',
  'Soil aeration good, no obvious waterlogging.',
]
const sessionRng = createSessionRng()
let cachedInitialState = null

function recentIso (daysAgo = 0, hour = 8) {
  const date = new Date()
  date.setHours(hour, randomInt(0, 55, sessionRng), 0, 0)
  date.setDate(date.getDate() - daysAgo)
  return date.toISOString()
}

function buildInitialState () {
  const state = clone(seedState)
  state.plants = state.plants.map((plant, index) => ({
    ...plant,
    lightNeed: pickByRng(lightNeedPool, sessionRng) || plant.lightNeed,
    location: locationPool[(index + randomInt(0, locationPool.length - 1, sessionRng)) % locationPool.length],
    waterCycleDays: Math.max(3, plant.waterCycleDays + randomInt(-2, 2, sessionRng)),
    fertilizeCycleDays: Math.max(12, plant.fertilizeCycleDays + randomInt(-6, 6, sessionRng)),
    lastWateredAt: recentIso(randomInt(0, Math.max(2, plant.waterCycleDays), sessionRng), 7 + index),
    lastFertilizedAt: recentIso(randomInt(6, Math.max(12, plant.fertilizeCycleDays + 8), sessionRng), 9 + index),
    health: Math.max(55, Math.min(98, plant.health + randomInt(-12, 10, sessionRng))),
    pinned: index === 0 ? true : chance(0.35, sessionRng),
    photoTone: pickByRng(tonePool, sessionRng) || plant.photoTone,
  }))

  state.journalEntries = state.plants.slice(0, 3).map((plant, index) => ({
    id: `j-${index + 1}`,
    plantId: plant.id,
    action: pickByRng(['watering', 'fertilizing', 'observation', 'rotation'], sessionRng) || 'observation',
    note: pickByRng(journalNotePool, sessionRng) || 'Record updated.',
    lux: randomInt(220, 880, sessionRng),
    at: recentIso(index + 1, 7 + index),
    photoTone: plant.photoTone,
  }))

  const meterBase = randomInt(320, 720, sessionRng)
  state.meter = {
    lux: meterBase,
    trend: Array.from({ length: 6 }, (_, index) => Math.max(120, meterBase + randomInt(-90, 95, sessionRng) + index * randomInt(-12, 16, sessionRng))),
    updatedAt: recentIso(0, 10),
  }
  state.locations = Array.from(new Set(state.plants.map(item => item.location).concat(locationPool.slice(0, 2))))
  state.reminderSettings.leadDays = randomInt(1, 3, sessionRng)
  state.reminderSettings.overcareAlert = chance(0.6, sessionRng)
  state.personalization.layoutMode = pickByRng(['cascade', 'grid', 'focus'], sessionRng) || 'cascade'
  state.personalization.highlightRisk = chance(0.7, sessionRng)
  return state
}

function getInitialState () {
  if (!cachedInitialState) {
    cachedInitialState = buildInitialState()
  }
  return clone(cachedInitialState)
}

function readStorage () {
  if (typeof window === 'undefined' || !window.localStorage) {
    return null
  }
  const raw = window.localStorage.getItem(STORAGE_KEY)
  if (!raw) {
    return null
  }
  try {
    return JSON.parse(raw)
  } catch {
    return null
  }
}

function writeStorage (value) {
  if (typeof window === 'undefined' || !window.localStorage) {
    return
  }
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(value))
}

export async function fetchFloraSenseState () {
  await wait(160)
  const local = readStorage()
  if (local) {
    return clone(local)
  }
  const seeded = getInitialState()
  writeStorage(seeded)
  return seeded
}

export async function persistFloraSenseState (state) {
  await wait(90)
  const safeState = clone(state)
  writeStorage(safeState)
  return { ok: true, updatedAt: new Date().toISOString() }
}

export async function updatePlantData (plantId, updates) {
  await wait(150)
  const state = readStorage() || getInitialState()
  const plant = state.plants.find(p => p.id === plantId)
  if (!plant) {
    throw new Error('Plant not found')
  }
  Object.assign(plant, updates)
  writeStorage(state)
  return { ok: true, plant }
}

export async function deletePlantData (plantId) {
  await wait(150)
  const state = readStorage() || getInitialState()
  const index = state.plants.findIndex(p => p.id === plantId)
  if (index === -1) {
    throw new Error('Plant not found')
  }
  const deleted = state.plants.splice(index, 1)[0]
  writeStorage(state)
  return { ok: true, deleted }
}

// Plant identification mock
const plantDatabase = [
  { name: 'Monstera', species: 'Monstera Deliciosa', confidence: 96, tags: ['Indoor', 'Ornamental', 'Shade Tolerant'], waterNeed: 'Every 5 days', lightNeed: 'Indirect Light', tempNeed: '18-28°C' },
  { name: 'Fiddle Leaf Fig', species: 'Ficus Lyrata', confidence: 92, tags: ['Indoor', 'Ornamental', 'Sun Loving'], waterNeed: 'Every 7 days', lightNeed: 'Bright Light', tempNeed: '20-30°C' },
  { name: 'Pothos', species: 'Epipremnum Aureum', confidence: 98, tags: ['Indoor', 'Ornamental', 'Easy Care'], waterNeed: 'Every 4 days', lightNeed: 'Indirect Light', tempNeed: '15-25°C' },
  { name: 'Cactus', species: 'Cactaceae', confidence: 95, tags: ['Drought Tolerant', 'Sun Loving', 'Easy Care'], waterNeed: 'Every 14 days', lightNeed: 'Full Sun', tempNeed: '20-35°C' },
]

export async function identifyPlant (imageData) {
  await wait(2000)
  const result = plantDatabase[randomInt(0, plantDatabase.length - 1, sessionRng)]
  return { ...result, id: Date.now(), timestamp: new Date().toISOString() }
}

export async function fetchIdentifyHistory () {
  await wait(100)
  return [
    { id: 1, name: 'Monstera', confidence: 96, date: '2026-02-28' },
    { id: 2, name: 'Fiddle Leaf Fig', confidence: 92, date: '2026-02-25' },
    { id: 3, name: 'Pothos', confidence: 98, date: '2026-02-20' },
  ]
}

// Reminders mock
export async function fetchReminders () {
  await wait(100)
  return [
    { id: 1, plantName: 'Monstera', type: 'Watering', time: 'Today 08:00', status: 'due', daysUntil: 0 },
    { id: 2, plantName: 'Fiddle Leaf Fig', type: 'Watering', time: 'Tomorrow 08:00', status: 'upcoming', daysUntil: 1 },
    { id: 3, plantName: 'Aloe Vera', type: 'Fertilizing', time: 'In 3 days', status: 'upcoming', daysUntil: 3 },
    { id: 4, plantName: 'Prayer Plant', type: 'Watering', time: 'Yesterday 08:00', status: 'overdue', daysUntil: -1 },
  ]
}

export async function completeReminder (id) {
  await wait(100)
  return { ok: true, id, completedAt: new Date().toISOString() }
}

// Pest diagnosis mock
export async function diagnosePest (imageData) {
  await wait(2500)
  const diagnoses = [
    { name: 'Aphid Infestation', severity: 'warning', description: 'Obvious aphid infestation symptoms detected', symptoms: ['Leaf curling and deformation', 'Yellowing of young shoots', 'Sticky residue on surface'], treatment: ['Spray infected areas with soapy water', 'Introduce natural predators like ladybugs', 'Use imidacloprid for severe cases'] },
    { name: 'Powdery Mildew', severity: 'alert', description: 'Early powdery mildew symptoms detected', symptoms: ['White powder on leaves', 'Leaf wilting', 'Stunted growth'], treatment: ['Increase ventilation', 'Spray fungicide', 'Remove infected leaves'] },
  ]
  return diagnoses[randomInt(0, diagnoses.length - 1, sessionRng)]
}

// Community mock
export async function fetchCommunityPosts () {
  await wait(150)
  return [
    { id: 1, user: 'Plant Expert', time: '2 hours ago', content: 'My Monstera grew a new leaf today!', image: '🌿', likes: 128, comments: 34, liked: false },
    { id: 2, user: 'Balcony Garden', time: '5 hours ago', content: 'Fiddle Leaf Fig finally adapted to the new environment', image: '🌳', likes: 96, comments: 21, liked: false },
    { id: 3, user: 'Succulent Lover', time: '1 day ago', content: 'Sharing a succulent arrangement', image: '🌵', likes: 256, comments: 67, liked: true },
  ]
}

export async function likePost (postId) {
  await wait(80)
  return { ok: true, postId, likedAt: new Date().toISOString() }
}

// Calendar mock
export async function fetchCareCalendar (year, month) {
  await wait(120)
  const events = []
  const daysInMonth = new Date(year, month, 0).getDate()
  for (let d = 1; d <= daysInMonth; d++) {
    if ((d + month) % 5 === 0) {
      events.push({ day: d, type: 'water', plantName: 'Monstera', desc: 'Watering' })
    }
    if ((d + month) % 7 === 0) {
      events.push({ day: d, type: 'fertilize', plantName: 'Fiddle Leaf Fig', desc: 'Fertilizing' })
    }
    if ((d + month) % 10 === 0) {
      events.push({ day: d, type: 'prune', plantName: 'Pothos', desc: 'Pruning' })
    }
  }
  return { year, month, events }
}
