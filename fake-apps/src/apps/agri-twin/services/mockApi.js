import { chance, createSessionRng, pickByRng, randomInt } from '@/shared/utils/sessionRandom'

const STORAGE_KEY = 'agri-twin-local-v1'

function wait (ms = 140) {
  return new Promise(resolve => setTimeout(resolve, ms))
}

function clone (value) {
  return structuredClone(value)
}

function safeId (prefix = 'id') {
  if (crypto?.randomUUID) {
    return crypto.randomUUID()
  }
  return `${prefix}-${Date.now()}-${sessionRng().toString(16).slice(2)}`
}

const sessionRng = createSessionRng()
let cachedInitialState = null

const cropPool = [
  { crop: 'Corn', variety: 'Sweet Waxy 8', color: 'corn' },
  { crop: 'Rice', variety: 'Aromatic 17', color: 'rice' },
  { crop: 'Wheat', variety: 'Winter Wheat 12', color: 'wheat' },
  { crop: 'Tomato', variety: 'Cherry Red 3', color: 'tomato' },
  { crop: 'Potato', variety: 'Spud King 9', color: 'potato' },
]

const stagePool = ['Sowing', 'Seedling', 'Jointing', 'Tasseling', 'Grain Filling', 'Mature']
const pestPool = ['Planthopper', 'Corn Borer', 'Aphid', 'Powdery Mildew', 'Rust', 'Leaf Spot']
const taskPool = ['Field Survey', 'Bee Pollination', 'Seedling Supplement', 'Fertilizer Application', 'Pesticide Spray', 'Weeding', 'Pipeline Repair', 'Drone Survey']

function recentIso (daysAgo = 0, hour = 9) {
  const date = new Date()
  date.setHours(hour, randomInt(0, 58, sessionRng), 0, 0)
  date.setDate(date.getDate() - daysAgo)
  return date.toISOString()
}

function makePolygon (seedX, seedY) {
  const jitter = () => randomInt(-6, 6, sessionRng)
  // Normalized coordinates (0-100), rendered in SVG viewBox
  return [
    { x: seedX + jitter(), y: seedY + jitter() },
    { x: seedX + 18 + jitter(), y: seedY + 2 + jitter() },
    { x: seedX + 22 + jitter(), y: seedY + 16 + jitter() },
    { x: seedX + 10 + jitter(), y: seedY + 22 + jitter() },
    { x: seedX - 2 + jitter(), y: seedY + 12 + jitter() },
  ].map(p => ({
    x: Math.max(6, Math.min(94, p.x)),
    y: Math.max(6, Math.min(94, p.y)),
  }))
}

function polygonCenter (poly) {
  if (!Array.isArray(poly) || poly.length === 0) {
    return { x: 50, y: 50 }
  }
  const sum = poly.reduce((acc, p) => ({ x: acc.x + p.x, y: acc.y + p.y }), { x: 0, y: 0 })
  return { x: sum.x / poly.length, y: sum.y / poly.length }
}

function buildSeedState () {
  const farmName = pickByRng(['Rice Wave Farm', 'South Wind Cooperative', 'Creek Side Trial Field', 'Cloud Ridge Farm', 'Green Spike Base'], sessionRng) || 'Digital Farm'
  const seasonLabel = pickByRng(['Early Spring', 'Mid Summer', 'Autumn Harvest'], sessionRng) || 'Mid Summer'
  const plotSeeds = [
    { x: 18, y: 18 },
    { x: 48, y: 16 },
    { x: 72, y: 26 },
    { x: 22, y: 52 },
    { x: 52, y: 56 },
    { x: 76, y: 62 },
  ]

  const plots = plotSeeds.map((seed, index) => {
    const crop = pickByRng(cropPool, sessionRng) || cropPool[index % cropPool.length]
    const geometry = makePolygon(seed.x, seed.y)
    const center = polygonCenter(geometry)
    const areaHa = Number((0.8 + randomInt(0, 22, sessionRng) / 10).toFixed(2))
    const moisture = randomInt(18, 54, sessionRng)
    const vigor = randomInt(58, 92, sessionRng)
    const stress = Math.max(6, Math.min(88, 96 - vigor + randomInt(-8, 10, sessionRng)))
    const stageIdx = randomInt(1, stagePool.length - 1, sessionRng)

    return {
      id: `plot-${index + 1}`,
      name: `Plot ${String.fromCharCode(65 + index)}`,
      crop: crop.crop,
      variety: crop.variety,
      cropTone: crop.color,
      stage: stagePool[stageIdx],
      areaHa,
      geometry,
      center,
      soil: {
        moisture,
        ec: Number((0.6 + randomInt(0, 14, sessionRng) / 10).toFixed(1)),
        tempC: randomInt(19, 34, sessionRng),
      },
      canopy: {
        ndvi: Number((0.42 + randomInt(0, 38, sessionRng) / 100).toFixed(2)),
        vigor,
        stress,
      },
      irrigation: {
        zoneId: `zone-${(index % 2) + 1}`,
        valveIds: [`valve-${(index % 4) + 1}`, `valve-${((index + 1) % 4) + 1}`],
        lastAppliedAt: recentIso(randomInt(0, 6, sessionRng), 6 + (index % 3)),
      },
      pest: {
        risk: randomInt(6, 68, sessionRng),
        lastScanAt: recentIso(randomInt(0, 3, sessionRng), 10),
      },
    }
  })

  const valves = Array.from({ length: 4 }, (_, idx) => {
    const id = `valve-${idx + 1}`
    const open = chance(0.35, sessionRng)
    return {
      id,
      label: `Valve ${idx + 1}`,
      status: open ? 'open' : 'closed',
      flowLpm: open ? randomInt(22, 48, sessionRng) : 0,
      pressureKpa: randomInt(108, 190, sessionRng),
      lastActAt: recentIso(randomInt(0, 4, sessionRng), 7 + idx),
      suggestion: {
        targetMm: randomInt(6, 26, sessionRng),
        confidence: Number((0.62 + randomInt(0, 32, sessionRng) / 100).toFixed(2)),
        reason: pickByRng(
          [
            'Soil moisture low, recommend supplemental irrigation in two stages.',
            'Evapotranspiration high in past 24h, recommend starting 6 hours early.',
            'Rain expected in 48h, recommend halving irrigation to prevent waterlogging.',
            'Irrigation pressure adequate, prioritize high-stress plots.',
          ],
          sessionRng,
        ) || 'Recommend zone-based irrigation according to water deficit.',
      },
    }
  })

  const zones = [
    { id: 'zone-1', name: 'North Section', valveIds: ['valve-1', 'valve-2'] },
    { id: 'zone-2', name: 'South Section', valveIds: ['valve-3', 'valve-4'] },
  ]

  const heatPoints = Array.from({ length: 16 }, (_, idx) => {
    const x = randomInt(10, 90, sessionRng)
    const y = randomInt(10, 90, sessionRng)
    const intensity = Number((0.15 + randomInt(0, 85, sessionRng) / 100).toFixed(2))
    return { id: `hp-${idx + 1}`, x, y, intensity }
  })

  const alerts = Array.from({ length: 5 }, (_, idx) => {
    const plot = plots[idx % plots.length]
    const pest = pickByRng(pestPool, sessionRng) || pestPool[0]
    const risk = randomInt(40, 92, sessionRng)
    const trend = pickByRng(['rising', 'steady', 'falling'], sessionRng) || 'steady'
    const etaHours = randomInt(8, 60, sessionRng)
    const cx = Math.max(10, Math.min(90, Math.round(plot.center.x + randomInt(-10, 10, sessionRng))))
    const cy = Math.max(10, Math.min(90, Math.round(plot.center.y + randomInt(-10, 10, sessionRng))))
    const points = Array.from({ length: 6 }, (_, pIdx) => ({
      id: `ap-${idx + 1}-${pIdx + 1}`,
      x: Math.max(8, Math.min(92, cx + randomInt(-12, 12, sessionRng))),
      y: Math.max(8, Math.min(92, cy + randomInt(-12, 12, sessionRng))),
      intensity: Number((0.28 + randomInt(0, 65, sessionRng) / 100).toFixed(2)),
    }))
    return {
      id: `alert-${idx + 1}`,
      plotId: plot.id,
      type: pest,
      risk,
      trend,
      etaHours,
      lastSeenAt: recentIso(randomInt(0, 2, sessionRng), 11),
      status: chance(0.15, sessionRng) ? 'ack' : 'active',
      recommended: [
        'Prioritize leaf back and field ridge windward areas',
        'If rising for two consecutive scans, arrange localized pesticide',
        'Check traps and pest light records simultaneously',
      ],
      points,
    }
  })

  const crews = [
    { id: 'crew-1', name: 'Field Team 1', skills: ['Field Survey', 'Seedling Supplement', 'Weeding'], capacityHours: 28 },
    { id: 'crew-2', name: 'Crop Protection 2', skills: ['Pesticide Spray', 'Field Survey', 'Pipeline Repair'], capacityHours: 24 },
    { id: 'crew-3', name: 'Machine Operator 3', skills: ['Pipeline Repair', 'Fertilizer Application'], capacityHours: 20 },
  ].map(item => ({
    ...item,
    usedHours: randomInt(6, Math.max(8, item.capacityHours - 4), sessionRng),
  }))

  const drones = [
    { id: 'drone-1', name: 'GreenSpike-Survey 01', batteryPct: randomInt(58, 96, sessionRng), payloadKg: 12, status: chance(0.2, sessionRng) ? 'maintenance' : 'ready' },
    { id: 'drone-2', name: 'GreenSpike-Protection 02', batteryPct: randomInt(48, 92, sessionRng), payloadKg: 18, status: chance(0.3, sessionRng) ? 'busy' : 'ready' },
  ]

  const machines = [
    { id: 'mach-1', name: 'Rotary Tiller A', status: chance(0.25, sessionRng) ? 'busy' : 'ready' },
    { id: 'mach-2', name: 'Sprinkler Pump B', status: 'ready' },
    { id: 'mach-3', name: 'Tractor C', status: chance(0.22, sessionRng) ? 'maintenance' : 'ready' },
  ]

  const tasks = Array.from({ length: 9 }, (_, idx) => {
    const plot = plots[(idx + 1) % plots.length]
    const type = pickByRng(taskPool, sessionRng) || 'Field Survey'
    const priority = pickByRng(['P0', 'P1', 'P2'], sessionRng) || 'P1'
    const estimateHours = randomInt(2, 8, sessionRng)
    const dueAt = recentIso(-randomInt(0, 2, sessionRng), 15 + (idx % 3))
    return {
      id: `task-${idx + 1}`,
      type,
      plotId: plot.id,
      plotName: plot.name,
      priority,
      estimateHours,
      dueAt,
      status: chance(0.18, sessionRng) ? 'done' : 'open',
      assigned: {
        crewId: chance(0.55, sessionRng) ? pickByRng(crews, sessionRng)?.id || '' : '',
        droneId: type.includes('Drone') ? pickByRng(drones, sessionRng)?.id || '' : '',
        machineId: type.includes('Repair') ? pickByRng(machines, sessionRng)?.id || '' : '',
      },
      note: pickByRng(
        [
          'Prioritize windward side of field, record anomaly locations.',
          'Plan route for 2 round trips, avoid cross-zone movement.',
          'Upload photos after completion and sync to plot records.',
          'If waterlogging encountered, report to irrigation team.',
        ],
        sessionRng,
      ) || 'Execute according to standard procedure.',
    }
  })

  const yieldBaseline = Array.from({ length: 10 }, (_, idx) => {
    const week = idx + 1
    const base = 100 + idx * 22 + randomInt(-8, 12, sessionRng)
    return { week, value: base }
  })

  return {
    meta: {
      farmName,
      seasonLabel,
      lastSyncAt: recentIso(0, 10),
    },
    ui: {
      selectedPlotId: '',
      selectedPestAlertId: alerts.find(a => a.status === 'active')?.id || alerts[0]?.id || '',
      selectedTaskId: tasks.find(t => t.status === 'open')?.id || tasks[0]?.id || '',
    },
    plots,
    irrigation: {
      zones,
      valves,
      lastPlanAt: recentIso(randomInt(0, 2, sessionRng), 8),
    },
    pest: {
      heatPoints,
      alerts,
      lastRadarAt: recentIso(0, 11),
    },
    dispatch: {
      resources: {
        crews,
        drones,
        machines,
      },
      tasks,
    },
    yield: {
      baseline: yieldBaseline,
      whatIf: {
        irrigationBoost: 0, // -1..+1
        nutritionBoost: 0, // -1..+1
        pestPressure: 0, // 0..1
        plantingDensity: 0, // -0.4..+0.4
      },
      lastRunAt: recentIso(randomInt(0, 3, sessionRng), 12),
      savedScenarios: [],
    },
  }
}

function getInitialState () {
  if (!cachedInitialState) {
    cachedInitialState = buildSeedState()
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

export async function fetchAgriTwinState () {
  await wait(180)
  const local = readStorage()
  if (local) {
    return clone(local)
  }
  const seeded = getInitialState()
  writeStorage(seeded)
  return seeded
}

export async function persistAgriTwinState (state) {
  await wait(110)
  const safe = clone(state)
  writeStorage(safe)
  return { ok: true, updatedAt: new Date().toISOString() }
}

export function createAgriTwinScenario ({ name = 'Unnamed Scenario', base, deltas }) {
  return {
    id: safeId('scenario'),
    name: String(name || 'Unnamed Scenario'),
    createdAt: new Date().toISOString(),
    base: clone(base || {}),
    deltas: clone(deltas || {}),
  }
}
