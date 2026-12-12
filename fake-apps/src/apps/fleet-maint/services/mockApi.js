import { FLEET_STATUS_FLOW } from '@/apps/fleet-maint/constants'
import { createSessionRng, randomInt } from '@/shared/utils/sessionRandom'

const sessionRng = createSessionRng()
const WAIT_MS = 120

let workspaceDb = null

function clone (value) {
  return JSON.parse(JSON.stringify(value ?? null))
}

function wait (ms = WAIT_MS) {
  return new Promise(resolve => setTimeout(resolve, ms))
}

function uid (prefix = 'fleet') {
  return `${prefix}-${Date.now()}-${randomInt(0, 999_999, sessionRng).toString(16)}`
}

function nowText (ts = Date.now()) {
  return new Date(ts).toLocaleString('en-US', { hour12: false })
}

function dayText (offsetDays = 0) {
  const date = new Date()
  date.setDate(date.getDate() + Number(offsetDays || 0))
  return date.toISOString().slice(0, 10)
}

function shiftText (offsetDays = 0, hour = 9, minute = 0) {
  const date = new Date()
  date.setDate(date.getDate() + Number(offsetDays || 0))
  date.setHours(hour, minute, 0, 0)
  return date.toLocaleString('en-US', { hour12: false })
}

function createWorkspace () {
  const vehicles = [
    {
      id: 'veh-1',
      plate: 'SuA·F2031',
      name: 'East City Cold Chain 18T',
      type: 'Heavy Truck',
      depot: 'Jiangning North Yard',
      mileage: 126_800,
      status: 'Stable Operation',
      score: 86,
      nextServiceAt: '2026-04-15',
      summary: 'Brakes and tires entering maintenance window, overall still under control.',
      dimensions: [
        { key: 'Powertrain', label: 'Powertrain', score: 90, note: 'Idle smooth, temperature control normal' },
        { key: 'Brake System', label: 'Brake System', score: 84, note: 'Front brake pads entering warning line' },
        { key: 'Tires & Chassis', label: 'Tires & Chassis', score: 76, note: 'Right front tire wear faster than expected' },
        { key: 'Electrical System', label: 'Electrical System', score: 88, note: 'Wiring harness in stable condition' },
      ],
      faultHistory: [
        { date: '2026-03-21', title: 'Oil Pressure Fluctuation', detail: 'Restored after filter replacement, re-inspection passed.' },
        { date: '2026-02-09', title: 'Right Side Marker Light Loose', detail: 'Secured light housing and added insulation treatment.' },
      ],
      suggestions: [
        'Schedule front brake inspection within this week to avoid peak-hour cascading downtime.',
        'Check right front tire pressure and sidewall wear during next supplementary inspection.',
      ],
      tags: ['High Frequency Dispatch', 'Cold Chain'],
    },
    {
      id: 'veh-2',
      plate: 'SuA·M8827',
      name: 'South Port Van 12T',
      type: 'Van',
      depot: 'South Port Yard 2',
      mileage: 143_200,
      status: 'Needs Attention',
      score: 72,
      nextServiceAt: '2026-04-11',
      summary: 'Brake and suspension scores declining, needs to enter scheduling queue.',
      dimensions: [
        { key: 'Powertrain', label: 'Powertrain', score: 76, note: 'Slight idle vibration' },
        { key: 'Brake System', label: 'Brake System', score: 68, note: 'Brake pedal travel slightly long' },
        { key: 'Tires & Chassis', label: 'Tires & Chassis', score: 81, note: 'Tire pressure normal, toe needs recheck' },
        { key: 'Electrical System', label: 'Electrical System', score: 63, note: 'Wiring harness has slight oxidation traces' },
      ],
      faultHistory: [
        { date: '2026-03-29', title: 'Front Wheel Abnormal Noise', detail: 'Calipers cleaned, recommend continued monitoring.' },
        { date: '2026-03-10', title: 'Parking Light Flickering', detail: 'Restored after connector re-crimping.' },
      ],
      suggestions: [
        'Prioritize brake inspection, confirm if brake pads need replacement.',
        'Coordinate with electrical inspection to avoid unstable night dispatch.',
      ],
      tags: ['Urban Delivery', 'Night Shift'],
    },
    {
      id: 'veh-3',
      plate: 'SuA·R1145',
      name: 'City Distribution Refrigerated 6T',
      type: 'Refrigerated Truck',
      depot: 'Hexi Service Point',
      mileage: 167_400,
      status: 'Out of Service',
      score: 58,
      nextServiceAt: '2026-04-06',
      summary: 'Out-of-service case triggered, need to complete repair and acceptance first.',
      dimensions: [
        { key: 'Powertrain', label: 'Powertrain', score: 61, note: 'Cold start coordination delay' },
        { key: 'Brake System', label: 'Brake System', score: 55, note: 'Brake response slightly soft' },
        { key: 'Tires & Chassis', label: 'Tires & Chassis', score: 66, note: 'Shock absorbers have slight oil seepage' },
        { key: 'Electrical System', label: 'Electrical System', score: 49, note: 'Condenser control circuit abnormal' },
      ],
      faultHistory: [
        { date: '2026-04-04', title: 'Condenser Abnormal Vibration', detail: 'Stored at yard, waiting for mechanical repair.' },
        { date: '2026-03-15', title: 'Temperature Control Occasional High', detail: 'Sensor reset and recorded.' },
      ],
      suggestions: [
        'First repair condenser mounting bracket, then recheck temperature control circuit.',
        'After acceptance, run at least one short test run before returning to service.',
      ],
      tags: ['Cold Chain', 'Out of Service'],
    },
    {
      id: 'veh-4',
      plate: 'SuA·B3096',
      name: 'Binjiang Box Truck 9T',
      type: 'Medium Truck',
      depot: 'Binjiang West Yard',
      mileage: 101_300,
      status: 'Healthy',
      score: 91,
      nextServiceAt: '2026-04-24',
      summary: 'Overall performance stable, suitable as daily dispatch main vehicle.',
      dimensions: [
        { key: 'Powertrain', label: 'Powertrain', score: 95, note: 'No abnormal noise' },
        { key: 'Brake System', label: 'Brake System', score: 89, note: 'Brake pedal feel stable' },
        { key: 'Tires & Chassis', label: 'Tires & Chassis', score: 90, note: 'Tire wear even' },
        { key: 'Electrical System', label: 'Electrical System', score: 88, note: 'Lights and sensors normal' },
      ],
      faultHistory: [
        { date: '2026-02-14', title: 'Wiper Aging', detail: 'Full set replaced, follow-up observation.' },
      ],
      suggestions: [
        'Continue scheduled maintenance, prioritize long-distance tasks.',
      ],
      tags: ['Steady State', 'Long Distance'],
    },
    {
      id: 'veh-5',
      plate: 'SuA·Q5521',
      name: 'Park Commuter 19-Seater',
      type: 'Bus',
      depot: 'East Station Parking',
      mileage: 196_500,
      status: 'High Risk',
      score: 47,
      nextServiceAt: '2026-04-07',
      summary: 'Air conditioning and steering system dual warning, need to enter workshop ASAP.',
      dimensions: [
        { key: 'Powertrain', label: 'Powertrain', score: 54, note: 'Cold start delay' },
        { key: 'Brake System', label: 'Brake System', score: 44, note: 'Brakes soft with noise' },
        { key: 'Tires & Chassis', label: 'Tires & Chassis', score: 52, note: 'Left rear tire wear exceeded limit' },
        { key: 'Electrical System', label: 'Electrical System', score: 39, note: 'Air conditioning compressor control unstable' },
      ],
      faultHistory: [
        { date: '2026-04-03', title: 'AC Intermittent Shutdown', detail: 'Filter cleaned but not fully restored.' },
        { date: '2026-03-22', title: 'Power Steering Heavy', detail: 'Oil added, recommend observation.' },
      ],
      suggestions: [
        'Prioritize AC system and steering system repair.',
        'If cannot be fixed same day, recommend adding to out-of-service queue.',
      ],
      tags: ['Passenger Transport', 'High Risk'],
    },
    {
      id: 'veh-6',
      plate: 'SuA·V7009',
      name: 'North Ring Pickup 4WD',
      type: 'Pickup',
      depot: 'North Ring Field Team',
      mileage: 88_200,
      status: 'Pending Schedule',
      score: 79,
      nextServiceAt: '2026-04-19',
      summary: 'High field dispatch frequency, suspension and tires need continuous monitoring.',
      dimensions: [
        { key: 'Powertrain', label: 'Powertrain', score: 82, note: 'Low speed torque normal' },
        { key: 'Brake System', label: 'Brake System', score: 77, note: 'No obvious abnormalities' },
        { key: 'Tires & Chassis', label: 'Tires & Chassis', score: 70, note: 'Rear tire wear faster than expected' },
        { key: 'Electrical System', label: 'Electrical System', score: 87, note: 'Field work lights normal' },
      ],
      faultHistory: [
        { date: '2026-03-18', title: 'Rear Suspension Abnormal Noise', detail: 'Temporarily restored after tightening.' },
      ],
      suggestions: [
        'Prioritize tire and suspension clearance check at next maintenance.',
      ],
      tags: ['Field Work', '4WD'],
    },
  ]

  const tasks = [
    {
      id: 'task-1',
      vehicleId: 'veh-2',
      vehicleName: 'South Port Van 12T',
      type: 'Fault Repair',
      title: 'Replace front brake pads and recheck brake fluid',
      priority: 'High',
      status: 'In Progress',
      scheduleDate: dayText(0),
      window: '09:00-11:30',
      assignee: 'Mechanic Team 1',
      source: 'Scheduling',
      note: 'Prioritize processing to avoid peak hours continued dispatch.',
      createdAt: nowText(Date.now() - 4 * 60 * 60 * 1000),
      progress: [
        { status: 'Pending', at: nowText(Date.now() - 4 * 60 * 60 * 1000), note: 'Task generated.' },
        { status: 'In Progress', at: nowText(Date.now() - 2 * 60 * 60 * 1000), note: 'Work started.' },
      ],
    },
    {
      id: 'task-2',
      vehicleId: 'veh-5',
      vehicleName: 'Park Commuter 19-Seater',
      type: 'Circuit Inspection',
      title: 'AC compressor control circuit troubleshooting',
      priority: 'High',
      status: 'Pending',
      scheduleDate: dayText(1),
      window: '13:00-15:00',
      assignee: 'Electrical Team',
      source: 'System Recommendation',
      note: 'Recommend inspecting together with power steering.',
      createdAt: nowText(Date.now() - 2 * 60 * 60 * 1000),
      progress: [
        { status: 'Pending', at: nowText(Date.now() - 2 * 60 * 60 * 1000), note: 'Task generated, waiting for assignment.' },
      ],
    },
    {
      id: 'task-3',
      vehicleId: 'veh-3',
      vehicleName: 'City Distribution Refrigerated 6T',
      type: 'Fault Repair',
      title: 'Condenser bracket repair and test drive',
      priority: 'High',
      status: 'In Repair',
      scheduleDate: dayText(0),
      window: '10:00-12:00',
      assignee: 'Refrigeration Team',
      source: 'Out-of-Service Closure',
      note: 'Test run required after completion before acceptance.',
      createdAt: nowText(Date.now() - 6 * 60 * 60 * 1000),
      progress: [
        { status: 'Pending', at: nowText(Date.now() - 6 * 60 * 60 * 1000), note: 'Task generated.' },
        { status: 'In Repair', at: nowText(Date.now() - 3 * 60 * 60 * 1000), note: 'Repair in progress.' },
      ],
    },
    {
      id: 'task-4',
      vehicleId: 'veh-1',
      vehicleName: 'East City Cold Chain 18T',
      type: 'Level 1 Maintenance',
      title: 'Front brake pad and tire inspection',
      priority: 'Medium',
      status: 'Pending',
      scheduleDate: dayText(2),
      window: '08:30-10:00',
      assignee: 'Maintenance Team 2',
      source: 'Planned',
      note: 'Record wear values first, then decide if replacement needed.',
      createdAt: nowText(Date.now() - 9 * 60 * 60 * 1000),
      progress: [
        { status: 'Pending', at: nowText(Date.now() - 9 * 60 * 60 * 1000), note: 'Task scheduled.' },
      ],
    },
    {
      id: 'task-5',
      vehicleId: 'veh-6',
      vehicleName: 'North Ring Pickup 4WD',
      type: 'Tire Inspection',
      title: 'Rear tire wear and suspension clearance inspection',
      priority: 'Medium',
      status: 'Completed',
      scheduleDate: dayText(-1),
      window: '16:00-17:00',
      assignee: 'Field Team',
      source: 'Return Visit',
      note: 'Records completed, recommend recheck next month.',
      createdAt: nowText(Date.now() - 20 * 60 * 60 * 1000),
      progress: [
        { status: 'Pending', at: nowText(Date.now() - 20 * 60 * 60 * 1000), note: 'Task generated.' },
        { status: 'Completed', at: nowText(Date.now() - 19 * 60 * 60 * 1000), note: 'Task completed and closed.' },
      ],
    },
    {
      id: 'task-6',
      vehicleId: 'veh-4',
      vehicleName: 'Binjiang Box Truck 9T',
      type: 'Level 2 Maintenance',
      title: 'Routine level 2 maintenance and chassis inspection',
      priority: 'Low',
      status: 'Pending',
      scheduleDate: dayText(4),
      window: '14:00-16:30',
      assignee: 'Maintenance Team 3',
      source: 'Periodic Task',
      note: 'Healthy vehicle maintain rhythm as usual.',
      createdAt: nowText(Date.now() - 28 * 60 * 60 * 1000),
      progress: [
        { status: 'Pending', at: nowText(Date.now() - 28 * 60 * 60 * 1000), note: 'Periodic task scheduled.' },
      ],
    },
  ]

  const downtimeCases = [
    {
      id: 'down-1',
      vehicleId: 'veh-3',
      vehicleName: 'City Distribution Refrigerated 6T',
      issue: 'Condenser abnormal vibration',
      statusIndex: 0,
      status: FLEET_STATUS_FLOW[0],
      assignee: 'Mechanic Team 2',
      createdAt: nowText(Date.now() - 8 * 60 * 60 * 1000),
      updatedAt: nowText(Date.now() - 8 * 60 * 60 * 1000),
      timeline: [
        { status: FLEET_STATUS_FLOW[0], at: nowText(Date.now() - 8 * 60 * 60 * 1000), note: 'Driver returned to yard and reported issue, vehicle stored.' },
      ],
      rootCause: 'Pending repair',
      actionPlan: 'First check mounting bracket and refrigeration system linkage circuit.',
      eta: '4 hours',
      closedAt: '',
      linkedTaskId: 'task-3',
    },
    {
      id: 'down-2',
      vehicleId: 'veh-5',
      vehicleName: 'Park Commuter 19-Seater',
      issue: 'AC control unstable',
      statusIndex: 1,
      status: FLEET_STATUS_FLOW[1],
      assignee: 'Electrical Team',
      createdAt: nowText(Date.now() - 24 * 60 * 60 * 1000),
      updatedAt: nowText(Date.now() - 2 * 60 * 60 * 1000),
      timeline: [
        { status: FLEET_STATUS_FLOW[0], at: nowText(Date.now() - 24 * 60 * 60 * 1000), note: 'AC intermittent shutdown found, returned to yard for inspection.' },
        { status: FLEET_STATUS_FLOW[1], at: nowText(Date.now() - 2 * 60 * 60 * 1000), note: 'Compressor control circuit disassembled for inspection.' },
      ],
      rootCause: 'Compressor control circuit poor contact',
      actionPlan: 'Complete wiring organization then retest temperature control.',
      eta: 'Pending acceptance',
      closedAt: '',
      linkedTaskId: 'task-2',
    },
    {
      id: 'down-3',
      vehicleId: 'veh-2',
      vehicleName: 'South Port Van 12T',
      issue: 'Front brake pad wear exceeded limit',
      statusIndex: 2,
      status: FLEET_STATUS_FLOW[2],
      assignee: 'Mechanic Team 1',
      createdAt: nowText(Date.now() - 3 * 24 * 60 * 60 * 1000),
      updatedAt: nowText(Date.now() - 5 * 60 * 60 * 1000),
      timeline: [
        { status: FLEET_STATUS_FLOW[0], at: nowText(Date.now() - 3 * 24 * 60 * 60 * 1000), note: 'Brake pedal feel found soft.' },
        { status: FLEET_STATUS_FLOW[1], at: nowText(Date.now() - 2 * 24 * 60 * 60 * 1000), note: 'Disassembly confirmed front brake pads thin.' },
        { status: FLEET_STATUS_FLOW[2], at: nowText(Date.now() - 5 * 60 * 60 * 1000), note: 'Replacement completed, waiting for acceptance.' },
      ],
      rootCause: 'Front brake pads wear faster than expected',
      actionPlan: 'Arrange 30km test run after acceptance.',
      eta: 'Pending return to service',
      closedAt: '',
      linkedTaskId: 'task-1',
    },
    {
      id: 'down-4',
      vehicleId: 'veh-6',
      vehicleName: 'North Ring Pickup 4WD',
      issue: 'Rear suspension loose',
      statusIndex: 4,
      status: FLEET_STATUS_FLOW[4],
      assignee: 'Field Team',
      createdAt: nowText(Date.now() - 7 * 24 * 60 * 60 * 1000),
      updatedAt: nowText(Date.now() - 30 * 60 * 1000),
      timeline: [
        { status: FLEET_STATUS_FLOW[0], at: nowText(Date.now() - 7 * 24 * 60 * 60 * 1000), note: 'Abnormal noise initially reported, vehicle returned to garage.' },
        { status: FLEET_STATUS_FLOW[1], at: nowText(Date.now() - 6 * 24 * 60 * 60 * 1000), note: 'Suspension connectors tightened.' },
        { status: FLEET_STATUS_FLOW[2], at: nowText(Date.now() - 5 * 24 * 60 * 60 * 1000), note: 'Test drive no obvious abnormal noise.' },
        { status: FLEET_STATUS_FLOW[3], at: nowText(Date.now() - 2 * 24 * 60 * 60 * 1000), note: 'Pre-return inspection completed.' },
        { status: FLEET_STATUS_FLOW[4], at: nowText(Date.now() - 30 * 60 * 1000), note: 'Service resumed, entering observation period.' },
      ],
      rootCause: 'Rear suspension connectors loose',
      actionPlan: 'Closed loop, recheck next day.',
      eta: 'Returned to service',
      closedAt: nowText(Date.now() - 30 * 60 * 1000),
      linkedTaskId: 'task-5',
    },
  ]

  const parts = [
    {
      id: 'part-1',
      vehicleId: 'veh-1',
      vehicleName: 'East City Cold Chain 18T',
      name: 'Front Brake Pads',
      category: 'Brake',
      remainingKm: 820,
      remainingDays: 12,
      remainingPercent: 22,
      warnLevel: 'high',
      lastChanged: '2025-11-26',
      recommendedAction: 'Recommend completing replacement this week to avoid peak hour cascading outages.',
      note: 'Wear faster under high-frequency dispatch.',
      linkedTaskId: '',
    },
    {
      id: 'part-2',
      vehicleId: 'veh-2',
      vehicleName: 'South Port Van 12T',
      name: 'Brake Fluid',
      category: 'Brake',
      remainingKm: 1200,
      remainingDays: 18,
      remainingPercent: 35,
      warnLevel: 'medium',
      lastChanged: '2025-12-18',
      recommendedAction: 'Inspect together with front brake pads, confirm if fluid top-up needed.',
      note: 'Coordinate with brake inspection.',
      linkedTaskId: 'task-1',
    },
    {
      id: 'part-3',
      vehicleId: 'veh-3',
      vehicleName: 'City Distribution Refrigerated 6T',
      name: 'Refrigeration Belt',
      category: 'Refrigeration',
      remainingKm: 460,
      remainingDays: 8,
      remainingPercent: 16,
      warnLevel: 'high',
      lastChanged: '2025-10-16',
      recommendedAction: 'Recommend direct replacement during out-of-service closure.',
      note: 'Strongly related to out-of-service case.',
      linkedTaskId: 'task-3',
    },
    {
      id: 'part-4',
      vehicleId: 'veh-4',
      vehicleName: 'Binjiang Box Truck 9T',
      name: 'Air Filter',
      category: 'Powertrain',
      remainingKm: 2700,
      remainingDays: 45,
      remainingPercent: 72,
      warnLevel: 'low',
      lastChanged: '2025-12-29',
      recommendedAction: 'Can continue using for now, monthly inspection is sufficient.',
      note: 'Regular maintenance for healthy vehicle.',
      linkedTaskId: '',
    },
    {
      id: 'part-5',
      vehicleId: 'veh-5',
      vehicleName: 'Park Commuter 19-Seater',
      name: 'AC Compressor Belt',
      category: 'Electrical',
      remainingKm: 540,
      remainingDays: 10,
      remainingPercent: 18,
      warnLevel: 'high',
      lastChanged: '2025-09-08',
      recommendedAction: 'Prioritize coordinating with AC control repair to reduce secondary outages.',
      note: 'Must handle before summer.',
      linkedTaskId: 'task-2',
    },
    {
      id: 'part-6',
      vehicleId: 'veh-6',
      vehicleName: 'North Ring Pickup 4WD',
      name: 'Rear Shock Absorber',
      category: 'Chassis',
      remainingKm: 1900,
      remainingDays: 27,
      remainingPercent: 48,
      warnLevel: 'medium',
      lastChanged: '2025-11-02',
      recommendedAction: 'Continue observing abnormal noise, arrange recheck within this month.',
      note: 'Focus monitoring for field work vehicle.',
      linkedTaskId: 'task-5',
    },
  ]

  return {
    vehicles,
    tasks,
    downtimeCases,
    parts,
    lastActionText: 'Maintenance ledger loaded.',
    updatedAt: nowText(),
  }
}

function ensureWorkspace () {
  if (!workspaceDb) {
    workspaceDb = createWorkspace()
  }
  return workspaceDb
}

function findVehicle (db, vehicleId = '') {
  return db.vehicles.find(vehicle => vehicle.id === vehicleId) || null
}

function findPart (db, partId = '') {
  return db.parts.find(part => part.id === partId) || null
}

function findDowntimeCase (db, caseId = '') {
  return db.downtimeCases.find(item => item.id === caseId) || null
}

function makeTaskFromPayload (db, payload = {}) {
  const vehicle = findVehicle(db, payload.vehicleId || db.vehicles[0]?.id)
  const part = payload.partId ? findPart(db, payload.partId) : null
  const type = payload.taskType || payload.type || 'Level 1 Maintenance'
  const scheduledDate = payload.scheduledDate || dayText(1)
  const task = {
    id: uid('task'),
    vehicleId: vehicle?.id || '',
    vehicleName: vehicle?.name || 'Unknown Vehicle',
    plate: vehicle?.plate || '',
    type,
    title: payload.title || `${vehicle?.name || 'Vehicle'} · ${type}`,
    priority: payload.priority || 'Medium',
    status: 'Pending',
    scheduleDate: scheduledDate,
    window: payload.window || '09:00-11:30',
    assignee: payload.assignee || 'Maintenance Team 1',
    source: payload.source || 'Manual Creation',
    note: payload.note || part?.recommendedAction || 'To be added.',
    partId: part?.id || '',
    createdAt: nowText(),
    createdAtTs: Date.now(),
    progress: [
      { status: 'Pending', at: nowText(), note: 'Task generated, waiting for assignment.' },
    ],
  }
  db.tasks.unshift(task)
  if (part) {
    part.linkedTaskId = task.id
  }
  db.lastActionText = `Task "${task.title}" created.`
  db.updatedAt = nowText()
  return task
}

function advanceCaseStatus (db, downtimeCase) {
  if (!downtimeCase || downtimeCase.statusIndex >= FLEET_STATUS_FLOW.length - 1) {
    return downtimeCase
  }
  downtimeCase.statusIndex += 1
  downtimeCase.status = FLEET_STATUS_FLOW[downtimeCase.statusIndex]
  downtimeCase.updatedAt = nowText()
  const noteMap = {
    'In Repair': 'Entered repair station, started disassembly.',
    'Pending Acceptance': 'Repair completed, waiting for quality inspection.',
    'Pending Return': 'Acceptance passed, preparing road test for return.',
    'Returned to Service': 'Return completed, back in dispatch queue.',
  }
  downtimeCase.timeline.push({
    status: downtimeCase.status,
    at: nowText(),
    note: noteMap[downtimeCase.status] || 'Status advanced.',
  })
  downtimeCase.rootCause = downtimeCase.rootCause || 'Fault located'
  downtimeCase.actionPlan = downtimeCase.actionPlan || 'Process according to established plan.'
  downtimeCase.eta = downtimeCase.statusIndex === FLEET_STATUS_FLOW.length - 1 ? 'Returned to Service' : 'Continue advancing'
  if (downtimeCase.status === 'Returned to Service') {
    downtimeCase.closedAt = nowText()
  }
  db.lastActionText = `Downtime process for ${downtimeCase.vehicleName} advanced to ${downtimeCase.status}.`
  db.updatedAt = nowText()
  return downtimeCase
}

function retreatCaseStatus (db, downtimeCase) {
  if (!downtimeCase || downtimeCase.statusIndex <= 0) {
    return downtimeCase
  }
  downtimeCase.statusIndex -= 1
  downtimeCase.status = FLEET_STATUS_FLOW[downtimeCase.statusIndex]
  downtimeCase.updatedAt = nowText()
  const noteMap = {
    'Pending Repair': 'Retreated to pending repair status.',
    'In Repair': 'Retreated to in-repair status.',
    'Pending Acceptance': 'Retreated to pending acceptance status.',
    'Pending Return': 'Retreated to pending return status.',
  }
  downtimeCase.timeline.push({
    status: downtimeCase.status,
    at: nowText(),
    note: noteMap[downtimeCase.status] || 'Status retreated.',
  })
  downtimeCase.closedAt = ''
  db.lastActionText = `Downtime process for ${downtimeCase.vehicleName} retreated to ${downtimeCase.status}.`
  db.updatedAt = nowText()
  return downtimeCase
}

export async function fetchFleetWorkspace () {
  await wait()
  return clone(ensureWorkspace())
}

export async function createMaintenanceTask (payload = {}) {
  await wait()
  const db = ensureWorkspace()
  const task = makeTaskFromPayload(db, payload)
  return clone(task)
}

export async function createTaskFromPart (partId = '', overrides = {}) {
  await wait()
  const db = ensureWorkspace()
  const part = findPart(db, partId)
  if (!part) {
    throw new Error('Part not found')
  }
  const task = makeTaskFromPayload(db, {
    vehicleId: part.vehicleId,
    partId: part.id,
    taskType: overrides.taskType || 'Parts Replacement',
    title: overrides.title || `${part.vehicleName} · ${part.name} Replacement Task`,
    priority: overrides.priority || part.warnLevel === 'high' ? 'High' : 'Medium',
    scheduledDate: overrides.scheduledDate || dayText(part.warnLevel === 'high' ? 0 : 1),
    window: overrides.window || '10:00-12:00',
    assignee: overrides.assignee || 'Maintenance Team 1',
    note: overrides.note || part.recommendedAction,
    source: overrides.source || 'Parts Alert',
  })
  part.linkedTaskId = task.id
  part.remainingPercent = Math.max(8, part.remainingPercent - 2)
  return clone(task)
}

export async function advanceDowntimeCase (caseId = '') {
  await wait()
  const db = ensureWorkspace()
  const downtimeCase = findDowntimeCase(db, caseId)
  if (!downtimeCase) {
    throw new Error('Downtime record not found')
  }
  advanceCaseStatus(db, downtimeCase)
  return clone(downtimeCase)
}

export async function retreatDowntimeCase (caseId = '') {
  await wait()
  const db = ensureWorkspace()
  const downtimeCase = findDowntimeCase(db, caseId)
  if (!downtimeCase) {
    throw new Error('Downtime record not found')
  }
  retreatCaseStatus(db, downtimeCase)
  return clone(downtimeCase)
}

export async function markTaskComplete (taskId = '') {
  await wait()
  const db = ensureWorkspace()
  const task = db.tasks.find(item => item.id === taskId)
  if (!task) {
    throw new Error('Task not found')
  }
  task.status = 'Completed'
  if (!Array.isArray(task.progress)) {
    task.progress = []
  }
  task.progress.push({ status: 'Completed', at: nowText(), note: 'Task completed and closed.' })
  db.lastActionText = `Task "${task.title}" completed.`
  db.updatedAt = nowText()
  return clone(task)
}

export async function resetFleetWorkspace () {
  await wait(60)
  workspaceDb = createWorkspace()
  return clone(workspaceDb)
}
