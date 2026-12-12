import { createSessionRng, pickByRng, randomInt, shuffleByRng } from '@/shared/utils/sessionRandom'

const sessionRng = createSessionRng()

function uoPad2 (value) {
  return String(value).padStart(2, '0')
}

function uoNowStamp () {
  const now = new Date()
  return `${now.getFullYear()}-${uoPad2(now.getMonth() + 1)}-${uoPad2(now.getDate())} ${uoPad2(now.getHours())}:${uoPad2(now.getMinutes())}:${uoPad2(now.getSeconds())}`
}

function uoMakeId (prefix = 'uo') {
  return `${prefix}-${Date.now()}-${randomInt(0, 0xFF_FF_FF, sessionRng).toString(16).slice(2, 8)}`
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
  for (const [key, val] of Object.entries(value)) {
    plain[key] = toPlainCloneable(val, seen)
  }
  return plain
}

export function cloneUoValue (value) {
  return toPlainCloneable(value)
}

// Status flow must match store expectations exactly:
// To Dispatch -> Dispatched -> Repair in progress -> Awaiting restoration -> Closed
const uoTicketStatusFlow = ['To Dispatch', 'Dispatched', 'Repair in progress', 'Awaiting restoration', 'Closed']

const nowStamp = uoNowStamp()

const utilityOutageSeed = {
  orgName: 'City Power & Water Utility',
  operator: 'Duty Operator A-07',
  hotline: '400-800-6000',
  refreshedAt: nowStamp,
  workbench: {
    shift: 'Day Shift',
    stats: {
      openTickets: 4,
      inProgressTickets: 2,
      resolvedToday: 1,
      avgRestoreTime: `2h 35m`,
    },
    quickActions: ['Create Ticket', 'Dispatch Crew', 'Broadcast Alert', 'Impact Analysis'],
  },
  tickets: [
    {
      id: 'TCK-20260429-001',
      title: '10kV Zhaozhuang Line Cable Trench Flooding',
      utility: 'Electric',
      location: 'Xinqiao Zone - Zhaozhuang Road',
      severity: 'Major',
      status: 'To Dispatch',
      reporter: '95598 Auto Alert',
      createdAt: '2026-04-29 08:15:00',
      updatedAt: nowStamp,
      notes: 'Underground cable trench water ingress, multiple users without power.',
      impact_asset_ids: ['asset-1', 'asset-2'],
      timeline: [
        { time: '2026-04-29 08:15:00', action: 'Work order created', detail: 'Source: 95598 auto alert.' },
      ],
      dispatch: { orderIds: [] },
      restoration: {
        confirmedAt: '',
        confirmer: '',
        method: '',
        notes: '',
        checklist: {
          scadaNormal: false,
          linePatrolDone: false,
          customerCallback: false,
          loadStable15m: false,
        },
        evidence: [],
      },
    },
    {
      id: 'TCK-20260429-002',
      title: 'Hospital Backup Power Feeder Trip',
      utility: 'Electric',
      location: 'East Zone - Central Hospital',
      severity: 'Major',
      status: 'Dispatched',
      reporter: 'SCADA Alarm',
      createdAt: '2026-04-29 07:30:00',
      updatedAt: nowStamp,
      notes: 'Hospital backup feeder tripped, critical load at risk.',
      impact_asset_ids: ['asset-3', 'asset-5'],
      timeline: [
        { time: '2026-04-29 07:30:00', action: 'Work order created', detail: 'Source: SCADA alarm.' },
        { time: '2026-04-29 07:45:00', action: 'Dispatch complete', detail: 'Dispatched to Emergency Crew Alpha.' },
      ],
      dispatch: { orderIds: ['DSP-20260429-001'] },
      restoration: {
        confirmedAt: '',
        confirmer: '',
        method: '',
        notes: '',
        checklist: {
          scadaNormal: false,
          linePatrolDone: false,
          customerCallback: false,
          loadStable15m: false,
        },
        evidence: [],
      },
    },
    {
      id: 'TCK-20260429-003',
      title: 'Industrial Zone Transformer Fault',
      utility: 'Electric',
      location: 'West Zone - Industrial Park Block C',
      severity: 'Significant',
      status: 'Repair in progress',
      reporter: 'Patrol Report',
      createdAt: '2026-04-29 06:00:00',
      updatedAt: nowStamp,
      notes: 'Transformer overheating, repair team on site.',
      impact_asset_ids: ['asset-4'],
      timeline: [
        { time: '2026-04-29 06:00:00', action: 'Work order created', detail: 'Source: patrol report.' },
        { time: '2026-04-29 06:20:00', action: 'Dispatch complete', detail: 'Dispatched to Repair Crew Beta.' },
        { time: '2026-04-29 07:00:00', action: 'Enter repair', detail: 'Arrived and tested, starting defect elimination.' },
      ],
      dispatch: { orderIds: ['DSP-20260429-002'] },
      restoration: {
        confirmedAt: '',
        confirmer: '',
        method: '',
        notes: '',
        checklist: {
          scadaNormal: false,
          linePatrolDone: false,
          customerCallback: false,
          loadStable15m: false,
        },
        evidence: [],
      },
    },
    {
      id: 'TCK-20260428-004',
      title: 'Residential District Voltage Fluctuation',
      utility: 'Electric',
      location: 'South Zone - Riverside Residential',
      severity: 'Significant',
      status: 'Awaiting restoration',
      reporter: 'Citizen Report',
      createdAt: '2026-04-28 14:00:00',
      updatedAt: nowStamp,
      notes: 'Voltage fluctuation resolved, awaiting restoration confirmation.',
      impact_asset_ids: ['asset-2', 'asset-6'],
      timeline: [
        { time: '2026-04-28 14:00:00', action: 'Work order created', detail: 'Source: citizen report.' },
        { time: '2026-04-28 14:30:00', action: 'Dispatch complete', detail: 'Dispatched to Emergency Team.' },
        { time: '2026-04-28 15:00:00', action: 'Enter repair', detail: 'Arrived and tested, starting defect elimination.' },
        { time: '2026-04-28 16:30:00', action: 'Awaiting restoration', detail: 'Defect elimination complete, ready for restoration.' },
      ],
      dispatch: { orderIds: ['DSP-20260428-001'] },
      restoration: {
        confirmedAt: '',
        confirmer: '',
        method: '',
        notes: '',
        checklist: {
          scadaNormal: false,
          linePatrolDone: false,
          customerCallback: false,
          loadStable15m: false,
        },
        evidence: [],
      },
    },
    {
      id: 'TCK-20260427-005',
      title: 'Substation Breaker Replacement',
      utility: 'Electric',
      location: 'North Zone - North Substation',
      severity: 'Normal',
      status: 'Closed',
      reporter: 'Maintenance Log',
      createdAt: '2026-04-27 09:00:00',
      updatedAt: '2026-04-27 18:00:00',
      notes: 'Breaker replaced and tested, restoration confirmed.',
      impact_asset_ids: ['asset-5'],
      timeline: [
        { time: '2026-04-27 09:00:00', action: 'Work order created', detail: 'Source: maintenance log.' },
        { time: '2026-04-27 09:30:00', action: 'Dispatch complete', detail: 'Dispatched to Repair Crew Beta.' },
        { time: '2026-04-27 10:00:00', action: 'Enter repair', detail: 'Arrived and tested, starting defect elimination.' },
        { time: '2026-04-27 14:00:00', action: 'Awaiting restoration', detail: 'Defect elimination complete.' },
        { time: '2026-04-27 18:00:00', action: 'Restoration confirmed', detail: 'Restored and closed.' },
      ],
      dispatch: { orderIds: ['DSP-20260427-001'] },
      restoration: {
        confirmedAt: '2026-04-27 18:00:00',
        confirmer: 'Duty Operator A-07',
        method: 'Breaker replacement and load test',
        notes: 'All checks passed, load stable.',
        checklist: {
          scadaNormal: true,
          linePatrolDone: true,
          customerCallback: true,
          loadStable15m: true,
        },
        evidence: [
          { id: 'ev-001', type: 'SCADA screenshot', name: 'scada_restore_normal.png', time: '2026-04-27 17:55:00', note: 'SCADA shows normal telemetry.' },
        ],
      },
    },
  ],
  assets: [
    {
      id: 'asset-1',
      name: 'Xinqiao Zone Hospital Main Feeder',
      type: 'hospital',
      status: 'Power Outage',
      priority: 'Critical',
      loadKw: 850,
      location_hierarchy: ['Xinqiao Zone', 'Zhaozhuang Road'],
    },
    {
      id: 'asset-2',
      name: 'Riverside Residential Block A',
      type: 'residents',
      status: 'Power Outage',
      priority: 'Important',
      loadKw: 320,
      location_hierarchy: ['South Zone', 'Riverside'],
    },
    {
      id: 'asset-3',
      name: 'Central Hospital ICU Wing',
      type: 'hospital',
      status: 'Power Outage',
      priority: 'Critical',
      loadKw: 1200,
      location_hierarchy: ['East Zone', 'Central Hospital'],
    },
    {
      id: 'asset-4',
      name: 'Industrial Park Transformer C2',
      type: 'IDC',
      status: 'maintenanceMed',
      priority: 'Important',
      loadKw: 560,
      location_hierarchy: ['West Zone', 'Industrial Park'],
    },
    {
      id: 'asset-5',
      name: 'North Substation Breaker N1',
      type: 'municipal',
      status: 'Normal',
      priority: 'Critical',
      loadKw: 1500,
      location_hierarchy: ['North Zone', 'North Substation'],
    },
    {
      id: 'asset-6',
      name: 'Riverside Pumping Station',
      type: 'Water utility',
      status: 'Power Outage',
      priority: 'Critical',
      loadKw: 480,
      location_hierarchy: ['South Zone', 'Riverside'],
    },
  ],
  impactTemplates: [
    {
      id: 'tmpl-critical',
      name: 'Critical Infrastructure Impact',
      description: 'All critical priority assets (hospitals, substations, pumping stations)',
      asset_ids: ['asset-1', 'asset-3', 'asset-5', 'asset-6'],
    },
    {
      id: 'tmpl-residential',
      name: 'Residential Area Impact',
      description: 'Residential and important community assets',
      asset_ids: ['asset-2', 'asset-4'],
    },
    {
      id: 'tmpl-all',
      name: 'All Assets',
      description: 'Full impact scope covering all registered assets',
      asset_ids: ['asset-1', 'asset-2', 'asset-3', 'asset-4', 'asset-5', 'asset-6'],
    },
  ],
  resources: {
    crews: [
      {
        id: 'crew-alpha',
        name: 'Emergency Crew Alpha',
        status: 'Available',
        leader: 'Zhang Wei',
        phone: '138-0001-0001',
        skills: ['High Voltage', 'Cable Repair', 'SCADA'],
        last: 'North Substation',
      },
      {
        id: 'crew-beta',
        name: 'Repair Crew Beta',
        status: 'Available',
        leader: 'Li Ming',
        phone: '138-0001-0002',
        skills: ['Transformer', 'Breaker', 'Testing'],
        last: 'Industrial Park',
      },
      {
        id: 'crew-gamma',
        name: 'Emergency Team Gamma',
        status: 'Standby',
        leader: 'Wang Fang',
        phone: '138-0001-0003',
        skills: ['Underground Cable', 'Trench', 'Water Damage'],
        last: 'Depot',
      },
      {
        id: 'crew-delta',
        name: 'Repair Crew Delta',
        status: 'On Task',
        leader: 'Chen Yu',
        phone: '138-0001-0004',
        skills: ['Distribution', 'Line Patrol'],
        last: 'Riverside Residential',
      },
    ],
    vehicles: [
      { id: 'veh-101', name: 'Bucket Truck 101', type: 'Aerial Lift', status: 'Available' },
      { id: 'veh-102', name: 'Repair Van 102', type: 'Service Van', status: 'Available' },
      { id: 'veh-103', name: 'Cable Truck 103', type: 'Cable Truck', status: 'In Transit' },
      { id: 'veh-104', name: 'Test Truck 104', type: 'Test Vehicle', status: 'Available' },
    ],
    materials: [
      { id: 'mat-cable', name: 'XLPE Cable 10kV', stock: 120, unit: 'm' },
      { id: 'mat-breaker', name: 'Vacuum Breaker 10kV', stock: 4, unit: 'pcs' },
      { id: 'mat-fuse', name: 'Drop-out Fuse 100A', stock: 18, unit: 'pcs' },
      { id: 'mat-oil', name: 'Transformer Oil 25#', stock: 80, unit: 'L' },
      { id: 'mat-connector', name: 'Cable Connector Kit', stock: 12, unit: 'set' },
    ],
  },
  dispatchOrders: [
    {
      id: 'DSP-20260429-001',
      ticketId: 'TCK-20260429-002',
      createdAt: '2026-04-29 07:45:00',
      crewId: 'crew-alpha',
      vehicles: ['veh-101'],
      materials: [{ materialId: 'mat-cable', qty: 30 }],
      eta: '2026-04-29 08:00:00',
      memo: 'Priority dispatch for hospital backup feeder.',
      status: 'Vehicle dispatched',
    },
    {
      id: 'DSP-20260429-002',
      ticketId: 'TCK-20260429-003',
      createdAt: '2026-04-29 06:20:00',
      crewId: 'crew-beta',
      vehicles: ['veh-102', 'veh-104'],
      materials: [{ materialId: 'mat-oil', qty: 20 }, { materialId: 'mat-breaker', qty: 1 }],
      eta: '2026-04-29 06:40:00',
      memo: 'Transformer overheating, bring oil and spare breaker.',
      status: 'Vehicle dispatched',
    },
    {
      id: 'DSP-20260428-001',
      ticketId: 'TCK-20260428-004',
      createdAt: '2026-04-28 14:30:00',
      crewId: 'crew-gamma',
      vehicles: ['veh-103'],
      materials: [{ materialId: 'mat-cable', qty: 15 }, { materialId: 'mat-fuse', qty: 3 }],
      eta: '2026-04-28 15:00:00',
      memo: 'Voltage fluctuation investigation.',
      status: 'Vehicle dispatched',
    },
    {
      id: 'DSP-20260427-001',
      ticketId: 'TCK-20260427-005',
      createdAt: '2026-04-27 09:30:00',
      crewId: 'crew-beta',
      vehicles: ['veh-102'],
      materials: [{ materialId: 'mat-breaker', qty: 1 }],
      eta: '2026-04-27 10:00:00',
      memo: 'Breaker replacement at North Substation.',
      status: 'Vehicle dispatched',
    },
  ],
  broadcast: {
    templates: [
      {
        id: 'bt-initial',
        name: 'Initial Report (with Hotline)',
        channels: ['SMS', 'App Push'],
        body: '{org} notice: A power outage occurred in the {area} area at {etaArrive}. Repair is in progress. For inquiries call {hotline}. Work order: {ticketId}.',
      },
      {
        id: 'bt-progress',
        name: 'Progress Update (Repairing)',
        channels: ['SMS', 'App Push'],
        body: '{org} update: Repair work is in progress for the {area} area outage. Measure: {measure}. Estimated restoration: {etaRestore}. Work order: {ticketId}.',
      },
      {
        id: 'bt-restoration',
        name: 'Restoration Confirm (Done)',
        channels: ['SMS', 'App Push', 'Voice Outbound'],
        body: '{org} notice: Power has been restored in the {area} area at {restoredAt}. If you still experience issues, please call {hotline}. Work order: {ticketId}.',
      },
    ],
    pushes: [],
  },
}

export { uoMakeId, uoNowStamp, uoTicketStatusFlow, utilityOutageSeed }

export function generateUtilityOutageData () {
  return cloneUoValue(utilityOutageSeed)
}
