import { createSessionRng, pickByRng, randomInt, shuffleByRng } from '@/shared/utils/sessionRandom'

/**
 * Port Scheduling Enhanced Features Module
 * Includes three core functions:
 * 1. QC crane allocation and automatic operation duration calculation
 * 2. Tide and water depth constraints
 * 3. Priority preemption and automatic rescheduling
 */

import { makeId } from './scheduler'

/**
 * Calculate operation duration (hours)
 * @param {number} teu - Vessel TEU count
 * @param {number} craneCount - Number of QC cranes
 * @param {number} efficiencyPerCrane - Efficiency per crane (TEU/hour)
 * @returns {number} Operation duration (hours)
 */
export function calculateDurationHours (teu, craneCount, efficiencyPerCrane = 25) {
  if (!teu || !craneCount || craneCount <= 0) {
    return 0
  }
  return Math.ceil(teu / (craneCount * efficiencyPerCrane))
}

/**
 * Validate water depth constraint
 * @param {Array} depthSchedule - Time - depth array [{time: ms, depth: m}]
 * @param {number} shipDraft - Vessel draft
 * @param {number} safetyMargin - Safety margin (default 0.5m)
 * @param {number} startTime - Start timestamp
 * @param {number} endTime - End timestamp
 * @returns {{ok: boolean, warnings: Array, critical: Array}}
 */
export function validateDepthConstraint (depthSchedule, shipDraft, safetyMargin = 0.5, startTime, endTime) {
  const requiredDepth = shipDraft + safetyMargin
  const warnings = []
  const critical = []

  if (!depthSchedule || depthSchedule.length === 0) {
    return { ok: true, warnings: [], critical: [] }
  }

  for (const point of depthSchedule) {
    if (point.time >= startTime && point.time <= endTime && point.depth < requiredDepth) {
      if (point.depth < requiredDepth - 0.5) {
        critical.push({
          time: point.time,
          depth: point.depth,
          required: requiredDepth,
          deficit: requiredDepth - point.depth,
        })
      } else {
        warnings.push({
          time: point.time,
          depth: point.depth,
          required: requiredDepth,
          deficit: requiredDepth - point.depth,
        })
      }
    }
  }

  return {
    ok: critical.length === 0,
    warnings,
    critical,
  }
}

/**
 * Check QC crane conflicts
 * @param {Array} assignments - All operation assignments
 * @param {string} craneId - QC crane ID
 * @param {string} excludeAssignmentId - Assignment ID to exclude (current operation target)
 * @param {number} startTime - Start time
 * @param {number} endTime - End time
 * @returns {Array} Conflict list
 */
export function checkCraneConflicts (assignments, craneId, excludeAssignmentId, startTime, endTime) {
  const conflicts = []

  for (const assignment of assignments) {
    if (assignment.id === excludeAssignmentId) {
      continue
    }
    if (!assignment.craneAssignments || !assignment.craneAssignments.includes(craneId)) {
      continue
    }

    // Check time overlap
    const hasOverlap = !(endTime <= assignment.startMs || startTime >= assignment.endMs)
    if (hasOverlap) {
      conflicts.push({
        assignmentId: assignment.id,
        craneId,
        overlapStart: Math.max(startTime, assignment.startMs),
        overlapEnd: Math.min(endTime, assignment.endMs),
      })
    }
  }

  return conflicts
}

/**
 * Generate preemption rescheduling proposal
 * @param {Object} params
 * @returns {Object} Rescheduling proposal
 */
export function generatePreemptionProposal ({
  newAssignment,
  conflictingAssignments,
  allAssignments,
  allBerths,
  allCalls,
}) {
  const proposal = {
    id: makeId('preempt'),
    createdAt: Date.now(),
    newAssignment,
    displacedAssignments: [],
    craneReassignments: [],
    totalImprovement: 0,
    feasible: true,
    warnings: [],
  }

  // Find new positions for each displaced assignment
  for (const displaced of conflictingAssignments) {
    if (!displaced.isPreemptible) {
      proposal.feasible = false
      proposal.warnings.push(`Assignment ${displaced.id} marked as non-preemptible`)
      continue
    }

    // Try to move later
    const newStartMs = newAssignment.endMs
    const newEndMs = newStartMs + (displaced.endMs - displaced.startMs)

    // Check if new position is available
    const hasConflict = allAssignments.some(a =>
      a.id !== displaced.id
      && a.berthId === displaced.berthId
      && !(newEndMs <= a.startMs || newStartMs >= a.endMs),
    )

    if (hasConflict) {
      // Try alternative berth
      const alternativeBerth = findAlternativeBerth(
        displaced,
        allBerths,
        allAssignments,
        newAssignment,
      )

      if (alternativeBerth) {
        proposal.displacedAssignments.push({
          assignmentId: displaced.id,
          action: 'relocate',
          from: {
            berthId: displaced.berthId,
            startMs: displaced.startMs,
            endMs: displaced.endMs,
          },
          to: {
            berthId: alternativeBerth.id,
            startMs: displaced.startMs,
            endMs: displaced.endMs,
          },
        })
      } else {
        proposal.feasible = false
        proposal.warnings.push(`Cannot find suitable alternative berth for assignment ${displaced.id}`)
      }
    } else {
      proposal.displacedAssignments.push({
        assignmentId: displaced.id,
        action: 'reschedule',
        from: {
          berthId: displaced.berthId,
          startMs: displaced.startMs,
          endMs: displaced.endMs,
        },
        to: {
          berthId: displaced.berthId,
          startMs: newStartMs,
          endMs: newEndMs,
        },
      })
    }
  }

  return proposal
}

/**
 * Find alternative berth
 */
function findAlternativeBerth (assignment, allBerths, allAssignments, excludeAssignment) {
  const duration = assignment.endMs - assignment.startMs

  for (const berth of allBerths) {
    if (berth.id === assignment.berthId) {
      continue
    }

    // Check if the berth has available time slots
    const berthAssignments = allAssignments.filter(
      a => a.berthId === berth.id && a.id !== excludeAssignment.id,
    )

    // Simple check: is there enough gap
    const hasSpace = !berthAssignments.some(a =>
      !(assignment.endMs <= a.startMs || assignment.startMs >= a.endMs),
    )

    if (hasSpace) {
      return berth
    }
  }

  return null
}

/**
 * Smart recommendation of QC crane count
 */
export function recommendCraneCount (teu, availableWindowHours, maxCranes = 4, efficiencyPerCrane = 25) {
  if (!availableWindowHours || availableWindowHours <= 0) {
    return 1
  }

  const requiredCapacity = teu / availableWindowHours
  let recommended = Math.ceil(requiredCapacity / efficiencyPerCrane)

  // Limit to reasonable range
  recommended = Math.max(1, Math.min(maxCranes, recommended))

  return recommended
}

/**
 * Validate priority preemption rules
 */
export function canPreempt (preemptorPriority, targetPriority, targetIsPreemptible = true, lockThreshold = 3) {
  // P1=1, P2=2, P3=3, P4=4 (smaller number means higher priority)
  if (!targetIsPreemptible) {
    return {
      allowed: false,
      reason: 'Target assignment marked as non-preemptible',
    }
  }

  if (preemptorPriority >= targetPriority) {
    return {
      allowed: false,
      reason: 'Preemptor priority not higher than target',
    }
  }

  if (preemptorPriority > lockThreshold) {
    return {
      allowed: false,
      reason: `Assignments with priority lower than P${lockThreshold} are not allowed to preempt`,
    }
  }

  return {
    allowed: true,
    reason: 'Preemption allowed',
  }
}
