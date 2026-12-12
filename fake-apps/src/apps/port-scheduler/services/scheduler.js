import { createSessionRng, pickByRng, randomInt, shuffleByRng } from '@/shared/utils/sessionRandom'

const MINUTE = 60 * 1000

const sessionRng = createSessionRng()
function clamp (n, min, max) {
  return Math.max(min, Math.min(max, n))
}

function roundToStep (value, step) {
  if (!step) {
    return value
  }
  return Math.round(value / step) * step
}

export function minutesToMs (minutes) {
  return minutes * MINUTE
}

export function msToMinutes (ms) {
  return Math.round(ms / MINUTE)
}

export function makeId (prefix = 'port-scheduler') {
  return `${prefix}-${Date.now()}-${randomInt(0, 0xFF_FF_FF, sessionRng).toString(16).slice(2, 8)}`
}

export function clone (value) {
  return JSON.parse(JSON.stringify(value ?? null))
}

export function formatHm (ts) {
  try {
    return new Date(ts).toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit' })
  } catch {
    return ''
  }
}

export function computeAssignmentConflicts (assignments = [], horizon = null) {
  const byBerth = new Map()
  for (const item of assignments) {
    const berthId = item.berthId || ''
    if (!byBerth.has(berthId)) {
      byBerth.set(berthId, [])
    }
    byBerth.get(berthId).push(item)
  }

  const conflicts = []

  for (const [berthId, list] of byBerth.entries()) {
    const sorted = list
      .slice()
      .sort((a, b) => (a.startMs ?? 0) - (b.startMs ?? 0))

    for (let i = 0; i < sorted.length; i += 1) {
      const a = sorted[i]
      const aStart = a.startMs ?? 0
      const aEnd = a.endMs ?? aStart
      for (let j = i + 1; j < sorted.length; j += 1) {
        const b = sorted[j]
        const bStart = b.startMs ?? 0
        const bEnd = b.endMs ?? bStart
        if (bStart >= aEnd) {
          break
        }
        const overlapStart = Math.max(aStart, bStart)
        const overlapEnd = Math.min(aEnd, bEnd)
        if (overlapEnd > overlapStart) {
          conflicts.push({
            id: makeId('conflict'),
            type: 'berth_overlap',
            severity: 'high',
            berthId,
            assignmentIds: [a.id, b.id],
            startMs: overlapStart,
            endMs: overlapEnd,
            note: 'Same berth time window overlap',
          })
        }
      }
    }
  }

  if (horizon?.startMs != null && horizon?.endMs != null) {
    for (const item of assignments) {
      if (item.startMs < horizon.startMs || item.endMs > horizon.endMs) {
        conflicts.push({
          id: makeId('conflict'),
          type: 'outside_horizon',
          severity: 'medium',
          berthId: item.berthId,
          assignmentIds: [item.id],
          startMs: clamp(item.startMs, horizon.startMs, horizon.endMs),
          endMs: clamp(item.endMs, horizon.startMs, horizon.endMs),
          note: 'Outside planning window',
        })
      }
    }
  }

  return conflicts
}

export function computeEquipmentLoad (equipment = [], assignments = [], options = {}) {
  const {
    horizonStartMs = null,
    horizonEndMs = null,
  } = options

  const equipmentById = new Map((equipment || []).map(item => [item.id, item]))
  const load = new Map()

  for (const item of (equipment || [])) {
    load.set(item.id, {
      equipmentId: item.id,
      label: item.label,
      type: item.type,
      capacity: item.capacity ?? 1,
      used: 0,
      utilization: 0,
      risk: 'ok',
      assignmentIds: [],
    })
  }

  for (const a of (assignments || [])) {
    const ids = Array.isArray(a.equipmentIds) ? a.equipmentIds : []
    const start = a.startMs ?? 0
    const end = a.endMs ?? start
    const clippedStart = horizonStartMs == null ? start : Math.max(start, horizonStartMs)
    const clippedEnd = horizonEndMs == null ? end : Math.min(end, horizonEndMs)
    const durMin = Math.max(0, (clippedEnd - clippedStart) / MINUTE)

    for (const eqId of ids) {
      if (!load.has(eqId)) {
        continue
      }
      const item = load.get(eqId)
      item.used += durMin
      item.assignmentIds.push(a.id)
    }
  }

  const horizonMinutes = (horizonStartMs != null && horizonEndMs != null)
    ? Math.max(1, (horizonEndMs - horizonStartMs) / MINUTE)
    : 24 * 60

  for (const [eqId, item] of load.entries()) {
    const cap = Math.max(1, item.capacity ?? 1)
    // Used minutes spread across capacity lanes.
    const util = item.used / (horizonMinutes * cap)
    item.utilization = util
    item.risk = util >= 1.05 ? 'over' : (util >= 0.85 ? 'hot' : 'ok')
    item.meta = equipmentById.get(eqId) || null
  }

  return Array.from(load.values()).sort((a, b) => (b.utilization ?? 0) - (a.utilization ?? 0))
}

export function computeHeatMatrix (conflicts = [], berths = [], horizon = null, options = {}) {
  const slotMinutes = options.slotMinutes ?? 60
  const slots = options.slots ?? 12

  const startMs = horizon?.startMs ?? Date.now()
  const matrix = (berths || []).map(b => ({
    berthId: b.id,
    berthLabel: b.label,
    cells: Array.from({ length: slots }, (_, idx) => ({
      slot: idx,
      startMs: startMs + idx * slotMinutes * MINUTE,
      endMs: startMs + (idx + 1) * slotMinutes * MINUTE,
      score: 0,
      high: 0,
      medium: 0,
      low: 0,
    })),
  }))

  const rowByBerth = new Map(matrix.map(row => [row.berthId, row]))
  for (const c of (conflicts || [])) {
    const row = rowByBerth.get(c.berthId)
    if (!row) {
      continue
    }
    const cStart = c.startMs ?? startMs
    const cEnd = c.endMs ?? cStart
    for (const cell of row.cells) {
      if (cEnd <= cell.startMs || cStart >= cell.endMs) {
        continue
      }
      const sev = c.severity || 'low'
      const add = sev === 'high' ? 6 : (sev === 'medium' ? 3 : 1)
      cell.score += add
      if (sev === 'high') {
        cell.high += 1
      } else if (sev === 'medium') {
        cell.medium += 1
      } else {
        cell.low += 1
      }
    }
  }

  return { slotMinutes, slots, startMs, rows: matrix }
}

export function moveAssignmentWithinHorizon (assignment, horizon, options = {}) {
  const snapMinutes = options.snapMinutes ?? 5
  const minGapMinutes = options.minGapMinutes ?? 0

  if (!assignment || !horizon) {
    return assignment
  }
  const durationMs = Math.max(0, (assignment.endMs ?? assignment.startMs) - (assignment.startMs ?? 0))
  const proposedStart = assignment.startMs
  const snapped = roundToStep(proposedStart, snapMinutes * MINUTE)

  const startMs = clamp(snapped, horizon.startMs, Math.max(horizon.startMs, horizon.endMs - durationMs))
  const endMs = startMs + durationMs

  return {
    ...assignment,
    startMs: startMs + minGapMinutes * MINUTE,
    endMs: endMs + minGapMinutes * MINUTE,
  }
}

export function suggestReschedule (state, options = {}) {
  const delayMinutes = Math.max(0, options.delayMinutes ?? 0)
  const focusAssignmentId = options.focusAssignmentId || state?.selected?.assignmentId || ''

  const horizon = state?.horizon || null
  const assignments = clone(state?.assignments || [])
  const baseConflicts = computeAssignmentConflicts(assignments, horizon)

  const focus = assignments.find(a => a.id === focusAssignmentId) || assignments[0] || null
  if (!focus) {
    return {
      proposalId: makeId('proposal'),
      baseConflicts,
      changes: [],
      assignments,
      note: 'No available plan',
    }
  }

  // Apply delay to focus assignment and then push downstream assignments on same berth to clear overlaps.
  const changes = []
  const focusDuration = Math.max(0, focus.endMs - focus.startMs)
  const newFocusStart = focus.startMs + delayMinutes * MINUTE
  const newFocusEnd = newFocusStart + focusDuration

  focus.startMs = newFocusStart
  focus.endMs = newFocusEnd
  changes.push({ assignmentId: focus.id, kind: 'delay', deltaMinutes: delayMinutes })

  const sameBerth = assignments
    .filter(a => a.berthId === focus.berthId)
    .sort((a, b) => a.startMs - b.startMs)

  // Sweep line: ensure no overlap by pushing forward minimally.
  let cursor = null
  for (const a of sameBerth) {
    cursor = cursor == null ? a.endMs : Math.max(cursor, a.startMs)

    const dur = Math.max(0, a.endMs - a.startMs)
    if (a.startMs < cursor) {
      const oldStart = a.startMs
      a.startMs = cursor
      a.endMs = cursor + dur
      const delta = msToMinutes(a.startMs - oldStart)
      if (delta) {
        changes.push({ assignmentId: a.id, kind: 'push', deltaMinutes: delta })
      }
    }
    cursor = a.endMs
  }

  // Horizon clamp (soft): keep inside window but mark as risk if clipped.
  if (horizon) {
    for (const a of assignments) {
      const dur = Math.max(0, a.endMs - a.startMs)
      if (a.startMs < horizon.startMs) {
        a.startMs = horizon.startMs
        a.endMs = horizon.startMs + dur
      }
      if (a.endMs > horizon.endMs) {
        a.endMs = horizon.endMs
        a.startMs = horizon.endMs - dur
      }
    }
  }

  const conflicts = computeAssignmentConflicts(assignments, horizon)

  return {
    proposalId: makeId('proposal'),
    baseConflicts,
    conflicts,
    changes,
    assignments,
    note: delayMinutes ? 'Pushed subsequent plans for the same berth based on delay' : 'Comparison plan generated',
  }
}

export function balanceEquipment (state, options = {}) {
  const horizonStartMs = state?.horizon?.startMs ?? null
  const horizonEndMs = state?.horizon?.endMs ?? null

  const equipment = clone(state?.equipment || [])
  const assignments = clone(state?.assignments || [])

  const loads = computeEquipmentLoad(equipment, assignments, { horizonStartMs, horizonEndMs })
  if (loads.length === 0) {
    return { equipment, assignments, moves: [], loads }
  }

  const maxMoves = options.maxMoves ?? 12
  const moves = []

  // Build a map of which assignments can move equipment label-wise.
  const eqByType = new Map()
  for (const eq of equipment) {
    if (!eqByType.has(eq.type)) {
      eqByType.set(eq.type, [])
    }
    eqByType.get(eq.type).push(eq)
  }

  for (let step = 0; step < maxMoves; step += 1) {
    const current = computeEquipmentLoad(equipment, assignments, { horizonStartMs, horizonEndMs })
    const over = current.find(x => x.risk === 'over') || current.find(x => x.risk === 'hot')
    const under = current.slice().reverse().find(x => (x.utilization ?? 0) < 0.65)
    if (!over || !under) {
      break
    }
    if (over.equipmentId === under.equipmentId) {
      break
    }

    const overEq = equipment.find(e => e.id === over.equipmentId)
    const underEq = equipment.find(e => e.id === under.equipmentId)
    if (!overEq || !underEq) {
      break
    }
    if (overEq.type !== underEq.type) {
      // Find an underloaded equipment of the same type.
      const candidate = current
        .slice()
        .reverse()
        .map(item => equipment.find(e => e.id === item.equipmentId))
        .find(eq => eq && eq.type === overEq.type && (equipment.find(e => e.id === eq.id)))
      if (!candidate) {
        break
      }
    }

    const targetUnder = current
      .slice()
      .reverse()
      .find(item => (equipment.find(e => e.id === item.equipmentId)?.type === overEq.type) && (item.utilization ?? 0) < 0.72)
    if (!targetUnder) {
      break
    }
    const targetEq = equipment.find(e => e.id === targetUnder.equipmentId)
    if (!targetEq) {
      break
    }

    const candidateAssignment = assignments.find(a => Array.isArray(a.equipmentIds) && a.equipmentIds.includes(overEq.id))
    if (!candidateAssignment) {
      break
    }

    candidateAssignment.equipmentIds = candidateAssignment.equipmentIds.map(id => (id === overEq.id ? targetEq.id : id))
    moves.push({ assignmentId: candidateAssignment.id, fromEquipmentId: overEq.id, toEquipmentId: targetEq.id })
  }

  const finalLoads = computeEquipmentLoad(equipment, assignments, { horizonStartMs, horizonEndMs })
  return { equipment, assignments, moves, loads: finalLoads }
}
