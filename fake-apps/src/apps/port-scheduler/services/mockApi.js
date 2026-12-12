import { clone, makeId, minutesToMs } from '@/apps/port-scheduler/services/scheduler'
import { createSessionRng, pickByRng, randomInt } from '@/shared/utils/sessionRandom'

const sessionRng = createSessionRng()
const STORAGE_KEY = 'port-scheduler:mockSession:v1'
let cachedSession = null

function nowBaseDay () {
  const d = new Date()
  d.setHours(6, 0, 0, 0)
  return d.getTime()
}

function pick (list, idx) {
  if (!list?.length) {
    return null
  }
  const safe = ((idx % list.length) + list.length) % list.length
  return list[safe]
}

function textHm (ts) {
  return new Date(ts).toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit' })
}

function hoursToMs (hours) {
  return hours * 60 * 60 * 1000
}

function buildSession () {
  const base = nowBaseDay()
  const horizon = {
    startMs: base,
    endMs: base + minutesToMs(24 * 60),
    slotMinutes: 30,
  }

  function generateDepthSchedule (baseTime) {
    const schedule = []
    const baseDepth = 12 + randomInt(0, 30, sessionRng) / 10
    const tideRange = 2 + randomInt(0, 20, sessionRng) / 10

    for (let h = 0; h < 24; h += 0.5) {
      const timeMs = baseTime + hoursToMs(h)
      const tideFactor = Math.sin((h - 6) * Math.PI / 12)
      const depth = baseDepth + tideFactor * tideRange / 2
      schedule.push({
        time: timeMs,
        depth: Math.round(depth * 10) / 10,
      })
    }

    return schedule
  }

  const berths = [
    { id: 'B1', label: 'B1 North Outer Berth', side: 'N', lengthM: 310, depthM: 14.5 },
    { id: 'B2', label: 'B2 North Inner Berth', side: 'N', lengthM: 260, depthM: 13.8 },
    { id: 'C1', label: 'C1 Central Control Berth', side: 'C', lengthM: 330, depthM: 15 },
    { id: 'S1', label: 'S1 South Outer Berth', side: 'S', lengthM: 280, depthM: 14 },
    { id: 'S2', label: 'S2 South Inner Berth', side: 'S', lengthM: 240, depthM: 13.2 },
  ].map(b => ({
    ...b,
    depthSchedule: generateDepthSchedule(base),
    safetyMargin: 0.5,
  }))

  const vesselNames = ['Sea Haze', 'Far Tide', 'Blue Harbor', 'Ripple Star', 'Zhou Mu', 'Sea Lantern', 'Star Anchor', 'Clear Sea', 'Blue Whale', 'Sharp Voyage', 'Sky Harbor']
  const services = ['Container', 'Bulk', 'RoRo', 'Cold Chain']
  const priorities = ['urgent', 'high', 'medium', 'low']

  const calls = Array.from({ length: 10 }, (_, i) => {
    const etaOffset = randomInt(30, 18 * 60, sessionRng)
    const workMin = randomInt(180, 520, sessionRng)
    const slack = randomInt(20, 120, sessionRng)
    const etaMs = horizon.startMs + minutesToMs(etaOffset)
    const startMs = etaMs + minutesToMs(randomInt(20, 80, sessionRng))
    const endMs = startMs + minutesToMs(workMin)
    return {
      id: `V${i + 1}`,
      name: `${pick(vesselNames, i)}-${randomInt(30, 98, sessionRng)}`,
      service: pick(services, i) || 'Container',
      etaMs,
      etdMs: endMs + minutesToMs(slack),
      sizeTEU: randomInt(800, 3000, sessionRng),
      priority: pick(priorities, i),
      status: sessionRng() < 0.12 ? 'late' : 'ok',
      efficiency: 25 + randomInt(-5, 10, sessionRng),
      draft: 8 + randomInt(0, 50, sessionRng) / 10,
    }
  })

  const craneCount = 8
  const truckCount = 10
  const equipment = [
    ...Array.from({ length: craneCount }, (_, i) => ({
      id: `QC${i + 1}`,
      type: 'qc',
      label: `QC Crane ${String(i + 1).padStart(2, '0')}`,
      capacity: 1,
    })),
    ...Array.from({ length: truckCount }, (_, i) => ({
      id: `YT${i + 1}`,
      type: 'yt',
      label: `Truck ${String(i + 1).padStart(2, '0')}`,
      capacity: 1,
    })),
  ]

  const assignments = []
  for (const [idx, call] of calls.entries()) {
    const berth = pick(berths, idx + randomInt(0, 2, sessionRng))
    const baseStart = call.etaMs + minutesToMs(randomInt(20, 90, sessionRng))
    const dur = randomInt(180, 520, sessionRng)
    const startMs = baseStart
    const endMs = startMs + minutesToMs(dur)
    const qc = randomInt(1, 3, sessionRng)
    const yt = randomInt(2, 4, sessionRng)
    const qcIds = Array.from({ length: qc }, () => `QC${randomInt(1, craneCount, sessionRng)}`)
    const ytIds = Array.from({ length: yt }, () => `YT${randomInt(1, truckCount, sessionRng)}`)
    const equipmentIds = Array.from(new Set([...qcIds, ...ytIds]))
    assignments.push({
      id: makeId('asg'),
      callId: call.id,
      berthId: berth.id,
      startMs,
      endMs,
      equipmentIds,
      craneAssignments: qcIds,
      craneCount: qc,
      isPreemptible: call.priority !== 'urgent',
      planTag: 'current',
      note: sessionRng() < 0.25 ? 'Tight time window' : '',
    })
  }

  if (assignments.length >= 4) {
    const a = assignments[1]
    const b = assignments[2]
    b.berthId = a.berthId
    b.startMs = a.startMs + minutesToMs(randomInt(40, 120, sessionRng))
    b.endMs = b.startMs + minutesToMs(260)
  }
  if (assignments.length >= 7) {
    const a = assignments[5]
    const b = assignments[6]
    b.berthId = a.berthId
    b.startMs = a.startMs + minutesToMs(randomInt(30, 90, sessionRng))
    b.endMs = b.startMs + minutesToMs(240)
  }

  const session = {
    version: 1,
    sessionId: makeId('session'),
    sessionMeta: {
      portName: 'East Sea Container Terminal',
      shift: 'Day Shift',
      operator: 'Dispatcher 02',
      dayLabel: new Date(base).toLocaleDateString('en-US'),
      lastSyncText: `${textHm(Date.now())} synced`,
    },
    horizon,
    berths,
    calls,
    assignments,
    equipment,
    activity: [
      { id: makeId('log'), atMs: Date.now() - minutesToMs(25), level: 'info', text: 'Scheduling data loaded' },
      { id: makeId('log'), atMs: Date.now() - minutesToMs(10), level: 'warn', text: 'Time window overlap detected at B2 Berth, recommend rerouting or pushing' },
    ],
  }

  return session
}

function readSession () {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) {
      return null
    }
    const parsed = JSON.parse(raw)
    if (!parsed?.sessionId) {
      return null
    }
    return parsed
  } catch {
    return null
  }
}

function writeSession (session) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(session))
  } catch {
    // ignore
  }
}

export async function fetchPortSchedulerSession () {
  const restored = readSession()
  if (restored) {
    return clone(restored)
  }
  if (!cachedSession) {
    cachedSession = buildSession()
  }
  writeSession(cachedSession)
  return clone(cachedSession)
}

export async function savePortSchedulerSession (patch) {
  const current = readSession() || cachedSession || buildSession()
  const merged = { ...current, ...clone(patch) }
  merged.sessionMeta = { ...current.sessionMeta, ...patch.sessionMeta }
  writeSession(merged)
  return clone(merged)
}

export async function resetPortSchedulerMockSession () {
  try {
    localStorage.removeItem(STORAGE_KEY)
  } catch {
    // ignore
  }
  cachedSession = buildSession()
  return clone(cachedSession)
}
