// Use a plain seed state isolated from Vue reactivity
let _mfSeed = 20_260_406

function seededRand () {
  // Deterministic LCG to keep mock IDs stable across reloads.
  _mfSeed = (_mfSeed * 1_664_525 + 1_013_904_223) % 4_294_967_296
  return _mfSeed / 4_294_967_296
}

export function mfMakeId (prefix = 'id') {
  return `${prefix}-${Date.now().toString(36)}-${Math.floor(seededRand() * 1e9).toString(16)}`
}

function toPlainCloneable (value, seen = new WeakMap()) {
  if (value == null || typeof value !== 'object') {
    return value
  }

  if (value instanceof Date) {
    return new Date(value)
  }

  if (seen.has(value)) {
    return seen.get(value)
  }

  if (Array.isArray(value)) {
    const arr = []
    seen.set(value, arr)
    for (const item of value) {
      arr.push(toPlainCloneable(item, seen))
    }
    return arr
  }

  const plain = {}
  seen.set(value, plain)
  for (const [key, nested] of Object.entries(value)) {
    plain[key] = toPlainCloneable(nested, seen)
  }
  return plain
}

export function mfClone (value) {
  const normalized = toPlainCloneable(value)
  if (typeof structuredClone === 'function') {
    try {
      return structuredClone(normalized)
    } catch {
      // Fall back for reactive UI state and browser clone edge cases.
    }
  }
  return JSON.parse(JSON.stringify(normalized))
}

export function mfNowStamp () {
  return new Date().toLocaleString('en-US', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })
}

export function mfShortStamp () {
  return new Date().toLocaleString('en-US', {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })
}

export function mfClamp (v, min, max) {
  const n = Number(v)
  if (Number.isNaN(n)) {
    return min
  }
  return Math.min(max, Math.max(min, n))
}

export function mfPct (numerator, denom, digits = 0) {
  const n = Number(numerator) || 0
  const d = Number(denom) || 0
  if (d <= 0) {
    return 0
  }
  const p = (n / d) * 100
  const pow = 10 ** Math.max(0, digits)
  return Math.round(p * pow) / pow
}

export const museumFlowNav = [
  { id: 'index', label: 'Overview', icon: 'mdi-view-dashboard-outline', path: '/apps/museum-flow', note: 'KPIs and todos' },
  { id: 'capacity', label: 'Capacity', icon: 'mdi-account-group-outline', path: '/apps/museum-flow/capacity', note: 'Threshold alerts' },
  { id: 'tour-batch', label: 'Tour Batches', icon: 'mdi-map-marker-path', path: '/apps/museum-flow/tour-batch', note: 'List and details' },
  { id: 'exhibit-health', label: 'Exhibit Health', icon: 'mdi-robot-industrial-outline', path: '/apps/museum-flow/exhibit-health', note: 'Health and work orders' },
  { id: 'exhibition-switch', label: 'Exhibition Switch', icon: 'mdi-calendar-sync-outline', path: '/apps/museum-flow/exhibition-switch', note: 'Scheduling and tasks' },
  { id: 'drill-score', label: 'Drill Score', icon: 'mdi-clipboard-pulse-outline', path: '/apps/museum-flow/drill-score', note: 'Scores and rectifications' },
]

function makeTrend ({ base = 380, amp = 120, points = 24 } = {}) {
  const out = []
  for (let i = 0; i < points; i += 1) {
    const wobble = Math.sin(i / 3.2) * amp * 0.6 + Math.cos(i / 1.7) * amp * 0.4
    const noise = (seededRand() - 0.5) * amp * 0.35
    out.push(Math.max(0, Math.round(base + wobble + noise)))
  }
  return out
}

export function createMuseumFlowSeed () {
  const today = new Date()
  const day = today.toLocaleDateString('en-US', { year: 'numeric', month: '2-digit', day: '2-digit' })
  const operator = 'Operations On-duty · Lin Tang'

  const zones = [
    {
      id: 'z-entrance',
      name: 'Entrance Hall',
      capacity: 1200,
      current: 660,
      warnPct: 78,
      critPct: 90,
      trend: makeTrend({ base: 520, amp: 180, points: 24 }),
    },
    {
      id: 'z-hall-a',
      name: 'Permanent Exhibition Hall A',
      capacity: 900,
      current: 740,
      warnPct: 80,
      critPct: 92,
      trend: makeTrend({ base: 610, amp: 160, points: 24 }),
    },
    {
      id: 'z-hall-b',
      name: 'Permanent Exhibition Hall B',
      capacity: 760,
      current: 520,
      warnPct: 82,
      critPct: 94,
      trend: makeTrend({ base: 460, amp: 130, points: 24 }),
    },
    {
      id: 'z-special',
      name: 'Temporary Exhibition Hall',
      capacity: 680,
      current: 610,
      warnPct: 76,
      critPct: 90,
      trend: makeTrend({ base: 560, amp: 170, points: 24 }),
    },
    {
      id: 'z-shop',
      name: 'Cultural Shop',
      capacity: 320,
      current: 170,
      warnPct: 85,
      critPct: 95,
      trend: makeTrend({ base: 140, amp: 60, points: 24 }),
    },
  ]

  const tours = [
    {
      id: 'tour-2401',
      code: 'T-0426-01',
      routeName: 'Cyan Route · Museum Treasure',
      guide: 'Guide · Zhou Che',
      startAt: `${day} 10:00`,
      endAt: `${day} 11:20`,
      groupSize: 28,
      status: 'In Progress',
      steps: [
        { at: '10:00', label: 'Gathering and ticket check', zoneId: 'z-entrance', note: 'Verify audio guides and group list' },
        { at: '10:10', label: 'Hall A main entrance', zoneId: 'z-hall-a', note: 'Watch for crowded areas in the hall' },
        { at: '10:35', label: 'Key exhibit explanation', zoneId: 'z-hall-a', note: 'Keep passage clear around Exhibit E-014' },
        { at: '10:55', label: 'Hall B interactive area', zoneId: 'z-hall-b', note: 'Queue guidance needed, avoid reverse flow' },
        { at: '11:15', label: 'End and evacuation', zoneId: 'z-shop', note: 'Direct to shop and exit' },
      ],
      notes: 'Hall A is close to warning threshold. Please avoid staying in main corridors around 10:30.',
    },
    {
      id: 'tour-2402',
      code: 'T-0426-02',
      routeName: 'Orange Route · Temp Exhibition Express',
      guide: 'Guide · Song Lan',
      startAt: `${day} 11:00`,
      endAt: `${day} 12:00`,
      groupSize: 22,
      status: 'Pending',
      steps: [
        { at: '11:00', label: 'Gathering and ticket check', zoneId: 'z-entrance', note: 'Confirm temp exhibition reservation time' },
        { at: '11:10', label: 'Temp exhibition guide', zoneId: 'z-special', note: 'Ensure one-way crowd flow' },
        { at: '11:50', label: 'Exit diversion', zoneId: 'z-shop', note: 'Remind return time' },
      ],
      notes: 'Temp exhibition has two batches of reservations from 11:00-11:30. Recommend staggered entry.',
    },
    {
      id: 'tour-2403',
      code: 'T-0426-03',
      routeName: 'Star Route · Parent-Child Interactive',
      guide: 'Volunteer · He Xing',
      startAt: `${day} 14:30`,
      endAt: `${day} 15:25`,
      groupSize: 18,
      status: 'Pending',
      steps: [
        { at: '14:30', label: 'Gathering and safety tips', zoneId: 'z-entrance', note: 'Remind parents to supervise' },
        { at: '14:40', label: 'Hall B interactive area', zoneId: 'z-hall-b', note: 'Interactive equipment requires queue reservation' },
        { at: '15:10', label: 'Photo and end', zoneId: 'z-entrance', note: 'Avoid blocking entrance' },
      ],
      notes: 'Interactive equipment E-221 has been lagging recently. Pay attention to queue order.',
    },
  ]

  const exhibits = [
    {
      id: 'ex-014',
      code: 'E-014',
      name: 'Bronze Animal Pattern Ding',
      hall: 'Hall A',
      zoneId: 'z-hall-a',
      healthScore: 92,
      status: 'Healthy',
      lastCheckAt: `${day} 09:10`,
      sensors: { temp: 21.8, humidity: 48, vibration: 0.12, lux: 55 },
      healthTrend: makeTrend({ base: 90, amp: 6, points: 18 }).map(v => mfClamp(v, 70, 98)),
      notes: 'Environment stable, inspection passed.',
    },
    {
      id: 'ex-087',
      code: 'E-087',
      name: 'Lacquered Wood Painted Screen (Restoration Area)',
      hall: 'Hall A',
      zoneId: 'z-hall-a',
      healthScore: 78,
      status: 'Warning',
      lastCheckAt: `${day} 08:55`,
      sensors: { temp: 23.4, humidity: 56, vibration: 0.18, lux: 68 },
      healthTrend: makeTrend({ base: 82, amp: 10, points: 18 }).map(v => mfClamp(v, 60, 95)),
      notes: 'Humidity slightly high, recommend adjusting dehumidification and enclosure.',
    },
    {
      id: 'ex-221',
      code: 'E-221',
      name: 'Starry Sky Interactive Installation',
      hall: 'Hall B',
      zoneId: 'z-hall-b',
      healthScore: 64,
      status: 'Fault',
      lastCheckAt: `${day} 09:05`,
      sensors: { temp: 24, humidity: 49, vibration: 0.45, lux: 120 },
      healthTrend: makeTrend({ base: 70, amp: 12, points: 18 }).map(v => mfClamp(v, 45, 92)),
      notes: 'Touch response lag, suspected driver abnormality.',
    },
    {
      id: 'ex-305',
      code: 'E-305',
      name: 'Fiber Material Sample Wall',
      hall: 'Temp Exhibition Hall',
      zoneId: 'z-special',
      healthScore: 83,
      status: 'Monitor',
      lastCheckAt: `${day} 09:18`,
      sensors: { temp: 22.6, humidity: 52, vibration: 0.16, lux: 90 },
      healthTrend: makeTrend({ base: 86, amp: 8, points: 18 }).map(v => mfClamp(v, 55, 96)),
      notes: 'Brightness slightly high, recommend lowering spotlights.',
    },
  ]

  const workOrders = [
    {
      id: 'wo-1001',
      exhibitId: 'ex-221',
      title: 'Interactive device touch latency troubleshooting',
      priority: 'P1',
      status: 'In Progress',
      owner: 'Engineering Maintenance · Jiang Yu',
      createdAt: `${day} 09:20`,
      dueAt: `${day} 13:30`,
      steps: [
        { label: 'Reproduce problem and collect logs', done: true },
        { label: 'Update driver and restart controller', done: false },
        { label: 'On-site acceptance and regression test', done: false },
      ],
      logs: [
        { at: '09:25', text: 'Confirmed 300-600ms latency during high concurrent touch.' },
        { at: '09:40', text: 'Driver version and event queue backlog related.' },
      ],
    },
    {
      id: 'wo-1002',
      exhibitId: 'ex-087',
      title: 'Restoration area enclosure humidity control',
      priority: 'P2',
      status: 'Pending',
      owner: 'Environment Monitoring · Li Yu',
      createdAt: `${day} 09:05`,
      dueAt: `${day} 12:00`,
      steps: [
        { label: 'Check dehumidification equipment and return air', done: false },
        { label: 'Adjust thresholds and night mode', done: false },
      ],
      logs: [
        { at: '09:06', text: 'Humidity 56%, exceeds target 52%.' },
      ],
    },
  ]

  const switchPlans = [
    {
      id: 'sw-01',
      from: 'Temp Exh: Fiber Light',
      to: 'Temp Exh: Maritime Silk Road',
      windowStart: '2026-04-10',
      windowEnd: '2026-04-12',
      risk: 'Medium',
      owner: 'Exhibition Manager · Xu Wang',
      tasks: [
        { id: 'sw-01-t1', label: 'Exhibition wall demolition and packing list confirmation', owner: 'Exhibition Team', dueAt: '04-10 12:00', status: 'In Progress' },
        { id: 'sw-01-t2', label: 'New exhibit warehousing acceptance and temp/humidity adaptation', owner: 'Warehouse', dueAt: '04-10 18:00', status: 'Pending' },
        { id: 'sw-01-t3', label: 'Wayfinding update and emergency evacuation review', owner: 'Security', dueAt: '04-11 10:00', status: 'Pending' },
        { id: 'sw-01-t4', label: 'Media materials wall mounting and lighting debugging', owner: 'Multimedia', dueAt: '04-11 16:30', status: 'Pending' },
      ],
      notes: 'Switch window is adjacent to weekend reservation peak. Need to lock crowd diversion plan in advance.',
    },
    {
      id: 'sw-02',
      from: 'Temp Exh: Maritime Silk Road',
      to: 'Temp Exh: Echoes of Artifacts',
      windowStart: '2026-06-01',
      windowEnd: '2026-06-03',
      risk: 'Low',
      owner: 'Exhibition Manager · Xu Wang',
      tasks: [
        { id: 'sw-02-t1', label: 'Transport vehicle and time window lock', owner: 'General Support', dueAt: '05-20 17:00', status: 'Pending' },
        { id: 'sw-02-t2', label: 'Display case sealing and shock prevention check', owner: 'Conservation', dueAt: '05-25 11:00', status: 'Pending' },
      ],
      notes: 'Conduct drill two weeks in advance to avoid temporary exhibition closure.',
    },
  ]

  const drillSessions = [
    {
      id: 'dr-01',
      date: '2026-04-05',
      scenario: 'Peak visitor evacuation and zone flow limit drill',
      totalScore: 86,
      dims: { response: 88, coordination: 82, safety: 90, comms: 84 },
      summary: 'Temp exhibition one-way flow executed well, but entrance hall diversion guide needs to be clearer.',
      rectifications: [
        {
          id: 'rc-01',
          title: 'Entrance hall temporary guide sign supplement and placement standardization',
          owner: 'Security · Liang Mu',
          dueAt: '2026-04-09',
          status: 'In Progress',
          severity: 'warning',
          note: 'Add 6 guide signs, create placement diagram.',
        },
        {
          id: 'rc-02',
          title: 'Temp exhibition flow limit scope and broadcast script unification',
          owner: 'Guide Team · Zhou Che',
          dueAt: '2026-04-08',
          status: 'Pending',
          severity: 'info',
          note: 'Align flow limit thresholds with script templates.',
        },
        {
          id: 'rc-03',
          title: 'Interactive area queue railing supplement',
          owner: 'General Support · Jiang Yu',
          dueAt: '2026-04-11',
          status: 'Pending',
          severity: 'warning',
          note: 'Add 8 sets of railings and set up one-way entrance.',
        },
      ],
    },
    {
      id: 'dr-02',
      date: '2026-03-22',
      scenario: 'Exhibit fault emergency shutdown and information notification drill',
      totalScore: 79,
      dims: { response: 76, coordination: 80, safety: 86, comms: 74 },
      summary: 'Work order progression chain is clear, but external announcements and alternative guide routes are insufficient.',
      rectifications: [
        {
          id: 'rc-04',
          title: 'External announcement template completion (fault type)',
          owner: 'Operations · Lin Tang',
          dueAt: '2026-04-07',
          status: 'Pending Review',
          severity: 'warning',
          note: 'Complete bilingual Chinese-English and FAQ.',
        },
      ],
    },
  ]

  const todo = [
    {
      id: 'todo-01',
      title: 'Hall A visitor count approaching warning threshold, recommend starting one-way guidance',
      severity: 'warning',
      dueAt: 'Today before 10:30',
      path: '/apps/museum-flow/capacity',
      action: 'View capacity',
      tags: ['Visitors', 'Threshold'],
      done: false,
    },
    {
      id: 'todo-02',
      title: 'Interactive device E-221 work order in progress, need to accept by 13:30',
      severity: 'critical',
      dueAt: 'Today 13:30',
      path: '/apps/museum-flow/exhibit-health',
      action: 'Go to work order',
      tags: ['Work Order', 'Fault'],
      done: false,
    },
    {
      id: 'todo-03',
      title: 'Temp exhibition switch window approaching, need to review wayfinding and evacuation plan',
      severity: 'info',
      dueAt: '2026-04-10',
      path: '/apps/museum-flow/exhibition-switch',
      action: 'View schedule',
      tags: ['Temp Exh', 'Task'],
      done: false,
    },
    {
      id: 'todo-04',
      title: 'Drill rectification: Entrance hall guide sign placement standardization',
      severity: 'warning',
      dueAt: '2026-04-09',
      path: '/apps/museum-flow/drill-score',
      action: 'View rectification',
      tags: ['Drill', 'Rectification'],
      done: false,
    },
    {
      id: 'todo-05',
      title: 'Tour batch T-0426-02 starts at 11:00, confirm temp exhibition reservation stagger',
      severity: 'info',
      dueAt: 'Today 10:55',
      path: '/apps/museum-flow/tour-batch',
      action: 'View batch',
      tags: ['Tour', 'Temp Exh'],
      done: false,
    },
  ]

  return {
    meta: {
      venueName: 'Hailin City Museum',
      operator,
      dayLabel: day,
      refreshedAt: mfNowStamp(),
      subtitle: 'White tech-style demo · All data is local mock, can advance closed loop within page',
    },
    zones,
    tours,
    exhibits,
    workOrders,
    switchPlans,
    drillSessions,
    todo,
    activity: [
      { id: 'act-01', at: mfShortStamp(), level: 'info', text: 'Local mock loaded: capacity thresholds, tour batches, exhibit health, temp exhibition switches and drill scores initialized.' },
      { id: 'act-02', at: '04-06 09:22', level: 'warning', text: 'Hall A main corridor visitor flow increasing. Recommend enabling one-way guidance and temporary barriers.' },
    ],
  }
}
