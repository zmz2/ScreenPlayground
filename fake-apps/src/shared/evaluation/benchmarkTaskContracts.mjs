function isObject (value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function own (object, key) {
  return Object.prototype.hasOwnProperty.call(object || {}, key)
}

function getPath (value, path) {
  let current = value
  for (const part of String(path || '').split('.').filter(Boolean)) {
    if (current == null || !own(Object(current), part)) return undefined
    current = current[part]
  }
  return current
}

function finiteNumber (value, fallback = Number.NaN) {
  const result = Number(value)
  return Number.isFinite(result) ? result : fallback
}

function extremeItem (items, score, direction = 'max', filter = () => true) {
  const candidates = Array.isArray(items) ? items.filter(filter) : []
  if (!candidates.length) return null
  return candidates.reduce((best, item) => {
    const candidateScore = finiteNumber(score(item))
    const bestScore = finiteNumber(score(best))
    if (!Number.isFinite(candidateScore)) return best
    if (!Number.isFinite(bestScore)) return item
    return direction === 'min'
      ? (candidateScore < bestScore ? item : best)
      : (candidateScore > bestScore ? item : best)
  }, candidates[0])
}

function targetVerdict ({ actual, expected, reason = 'wrong_dynamic_target', details = {} }) {
  const passed = actual !== undefined && expected !== undefined && Object.is(actual, expected)
  return {
    passed,
    actual,
    expected,
    reason: passed ? '' : reason,
    details,
  }
}

function booleanVerdict (passed, { actual, expected, reason = 'task_contract_not_satisfied', details = {} } = {}) {
  return {
    passed: passed === true,
    actual,
    expected,
    reason: passed === true ? '' : reason,
    details,
  }
}

function requireInitialStore (initialStore) {
  if (!isObject(initialStore)) throw new Error('Scoring baseline store is unavailable.')
  return initialStore
}

function eventPayloads (events, name) {
  return (Array.isArray(events) ? events : [])
    .filter(event => event?.name === name)
    .map(event => event?.payload || {})
}

function countBy (items, key) {
  const counts = new Map()
  for (const item of Array.isArray(items) ? items : []) {
    const value = key(item)
    if (value == null || value === '') continue
    counts.set(value, (counts.get(value) || 0) + 1)
  }
  return counts
}

function extremeKeysByCount (items, key, direction = 'max') {
  const counts = countBy(items, key)
  if (!counts.size) return []
  const target = direction === 'min'
    ? Math.min(...counts.values())
    : Math.max(...counts.values())
  return [...counts.entries()].filter(([, count]) => count === target).map(([value]) => value)
}

function newItems (current, initial, idKey = 'id') {
  const initialIds = new Set((Array.isArray(initial) ? initial : []).map(item => item?.[idKey]))
  return (Array.isArray(current) ? current : []).filter(item => !initialIds.has(item?.[idKey]))
}

function nextStatus (status, flow) {
  const index = flow.indexOf(status)
  return index >= 0 && index < flow.length - 1 ? flow[index + 1] : undefined
}

function sortedCipherEntries (entries, mode = 'updated-desc') {
  const result = [...(Array.isArray(entries) ? entries : [])]
  if (mode === 'updated-asc') result.sort((a, b) => Date.parse(a.updatedAt) - Date.parse(b.updatedAt))
  else if (mode === 'title-asc') result.sort((a, b) => String(a.title).localeCompare(String(b.title)))
  else if (mode === 'title-desc') result.sort((a, b) => String(b.title).localeCompare(String(a.title)))
  else result.sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt))
  return result
}

function eventIndex (events, name, from = 0) {
  return (Array.isArray(events) ? events : []).findIndex((event, index) => index >= from && event?.name === name)
}

function eventIndexWhere (events, name, predicate, from = 0) {
  return (Array.isArray(events) ? events : []).findIndex((event, index) => (
    index >= from && event?.name === name && predicate(event?.payload || {})
  ))
}

function assignmentConflicts (assignments, horizon = null) {
  const byBerth = new Map()
  for (const item of Array.isArray(assignments) ? assignments : []) {
    if (!byBerth.has(item.berthId)) byBerth.set(item.berthId, [])
    byBerth.get(item.berthId).push(item)
  }
  const conflicts = []
  for (const [berthId, values] of byBerth.entries()) {
    const sorted = [...values].sort((a, b) => finiteNumber(a.startMs, 0) - finiteNumber(b.startMs, 0))
    for (let left = 0; left < sorted.length; left += 1) {
      for (let right = left + 1; right < sorted.length; right += 1) {
        if (finiteNumber(sorted[right].startMs, 0) >= finiteNumber(sorted[left].endMs, 0)) break
        const startMs = Math.max(finiteNumber(sorted[left].startMs, 0), finiteNumber(sorted[right].startMs, 0))
        const endMs = Math.min(finiteNumber(sorted[left].endMs, 0), finiteNumber(sorted[right].endMs, 0))
        if (endMs > startMs) conflicts.push({
          type: 'berth_overlap',
          severity: 'high',
          berthId,
          assignmentIds: [sorted[left].id, sorted[right].id],
          startMs,
          endMs,
        })
      }
    }
  }
  if (horizon?.startMs != null && horizon?.endMs != null) {
    for (const item of Array.isArray(assignments) ? assignments : []) {
      if (item.startMs < horizon.startMs || item.endMs > horizon.endMs) conflicts.push({
        type: 'outside_horizon',
        severity: 'medium',
        berthId: item.berthId,
        assignmentIds: [item.id],
      })
    }
  }
  return conflicts
}

function equipmentUtilization (equipment, assignments, horizon = null) {
  const loads = new Map((Array.isArray(equipment) ? equipment : []).map(item => [item.id, {
    equipmentId: item.id,
    capacity: Math.max(1, finiteNumber(item.capacity, 1)),
    usedMinutes: 0,
  }]))
  const horizonStartMs = horizon?.startMs ?? null
  const horizonEndMs = horizon?.endMs ?? null
  for (const assignment of Array.isArray(assignments) ? assignments : []) {
    const startMs = finiteNumber(assignment.startMs, 0)
    const endMs = finiteNumber(assignment.endMs, startMs)
    const clippedStartMs = horizonStartMs == null ? startMs : Math.max(startMs, horizonStartMs)
    const clippedEndMs = horizonEndMs == null ? endMs : Math.min(endMs, horizonEndMs)
    const durationMinutes = Math.max(0, (clippedEndMs - clippedStartMs) / 60000)
    for (const equipmentId of Array.isArray(assignment.equipmentIds) ? assignment.equipmentIds : []) {
      const load = loads.get(equipmentId)
      if (load) load.usedMinutes += durationMinutes
    }
  }
  const horizonMinutes = horizonStartMs != null && horizonEndMs != null
    ? Math.max(1, (horizonEndMs - horizonStartMs) / 60000)
    : 24 * 60
  return [...loads.values()].map(item => ({
    equipmentId: item.equipmentId,
    utilization: item.usedMinutes / (horizonMinutes * item.capacity),
  }))
}

const contracts = {
  'agri-twin__easy__001': ({ store }) => {
    const target = extremeItem(store.plots, item => item?.soil?.moisture, 'max')
    return targetVerdict({
      actual: store?.ui?.selectedPlotId,
      expected: target?.id,
      details: { criterion: 'maximum soil.moisture' },
    })
  },

  'carbon-ops__easy__001': ({ store }) => {
    const target = extremeItem(store.ledgerEntries, item => item?.emissionTons, 'max')
    const selected = Array.isArray(store.selectedLedgerIds) ? store.selectedLedgerIds : []
    return targetVerdict({
      actual: selected.includes(target?.id) ? target?.id : selected[0],
      expected: target?.id,
      details: { criterion: 'maximum emissionTons' },
    })
  },

  'carbon-ops__hard__002': ({ store, initialStore }) => {
    const initial = requireInitialStore(initialStore)
    const pending = initial.ledgerEntries.filter(item => item.status === 'Pending Verification')
    const initialCorrectionIds = new Set(initial.corrections.map(item => item.id))
    const created = store.corrections.filter(item => !initialCorrectionIds.has(item.id))
    const correctedIds = new Set(created.map(item => item.ledgerId))
    const impactByProject = new Map()
    for (const correction of created) {
      const ledger = initial.ledgerEntries.find(item => item.id === correction.ledgerId)
      if (!ledger?.projectId) continue
      const delta = Math.abs(finiteNumber(correction.correctedEmission, 0) - finiteNumber(correction.originalEmission, 0))
      impactByProject.set(ledger.projectId, (impactByProject.get(ledger.projectId) || 0) + delta)
    }
    const expectedProject = [...impactByProject.entries()].sort((a, b) => b[1] - a[1])[0]?.[0]
    const passed = pending.length > 0
      && pending.every(item => correctedIds.has(item.id))
      && store.selectedProjectId === expectedProject
    return booleanVerdict(passed, {
      actual: { correctedLedgerIds: [...correctedIds].sort(), selectedProjectId: store.selectedProjectId },
      expected: { correctedLedgerIds: pending.map(item => item.id).sort(), selectedProjectId: expectedProject },
      reason: store.selectedProjectId === expectedProject ? 'missing_batch_corrections' : 'wrong_dynamic_target',
    })
  },

  'carbon-ops__hard__003': ({ store, initialStore, events }) => {
    const initial = requireInitialStore(initialStore)
    const targetFactors = extremeKeysByCount(initial.ledgerEntries, item => item.factorId, 'max')
    const pending = initial.ledgerEntries.filter(item => item.status === 'Pending Verification')
    const created = newItems(store.corrections, initial.corrections)
    const correctedIds = new Set(created.map(item => item.ledgerId))
    const advancedIds = new Set(eventPayloads(events, 'apps:carbon-ops:advance_correction').map(item => item.correctionId))
    const passed = targetFactors.includes(store.selectedFactorLeftId)
      && pending.every(item => correctedIds.has(item.id))
      && created.some(item => advancedIds.has(item.id) && item.status !== 'Pending Approval')
    return booleanVerdict(passed, {
      actual: { factorId: store.selectedFactorLeftId, correctedLedgerIds: [...correctedIds], advancedIds: [...advancedIds] },
      expected: { factorIds: targetFactors, correctedLedgerIds: pending.map(item => item.id), advancedNewCorrection: true },
      reason: targetFactors.includes(store.selectedFactorLeftId) ? 'incomplete_correction_workflow' : 'wrong_dynamic_target',
    })
  },

  'carbon-ops__hard__006': ({ store, initialStore }) => {
    const initial = requireInitialStore(initialStore)
    const targetFactors = extremeKeysByCount(initial.ledgerEntries, item => item.factorId, 'max')
    const pendingIds = initial.ledgerEntries.filter(item => item.status === 'Pending Verification').map(item => item.id)
    const created = newItems(store.corrections, initial.corrections)
    const correctedIds = new Set(created.map(item => item.ledgerId))
    const initiallyOpen = initial.verification.nonconformities.filter(item => item.status === 'Open')
    const closedWithApprovedCorrection = initiallyOpen.some(item => {
      const currentNc = store.verification.nonconformities.find(candidate => candidate.id === item.id)
      return currentNc?.status === 'Closed'
        && store.corrections.some(correction => correction.ledgerId === item.ledgerId && correction.status === 'Approved')
    })
    const passed = targetFactors.includes(store.selectedFactorLeftId)
      && pendingIds.every(id => correctedIds.has(id))
      && store.verification.stageHistory.length === initial.verification.stageHistory.length + 1
      && closedWithApprovedCorrection
    return booleanVerdict(passed, {
      actual: {
        factorId: store.selectedFactorLeftId,
        correctedLedgerIds: [...correctedIds],
        verificationAdvances: store.verification.stageHistory.length - initial.verification.stageHistory.length,
        closedWithApprovedCorrection,
      },
      expected: { factorIds: targetFactors, correctedLedgerIds: pendingIds, verificationAdvances: 1, closedWithApprovedCorrection: true },
      reason: 'incomplete_full_cycle',
    })
  },

  'budget__medium__002': budgetLargestExpenseContract,

  'budget__medium__004': budgetSmallestExpenseDeletionContract,

  'budget__hard__002': budgetCategoryAlertContract,

  'cipher-grid__easy__001': cipherCommonLetterSearchContract,

  'cipher-grid__easy__004': context => cipherFirstEntryCopyContract(context, 'username', false),

  'cipher-grid__easy__005': cipherLargestGroupContract,

  'cipher-grid__medium__004': cipherMostRecentCopyContract,

  'cipher-grid__medium__008': context => cipherFirstEntryCopyContract(context, 'password', true),

  'cipher-grid__hard__002': cipherRiskCurationContract,

  'clinic-visit__easy__001': clinicHighestRatedContract,

  'clinic-visit__easy__002': clinicRarestSpecialtyContract,

  'clinic-visit__easy__003': clinicAlphabeticalLastContract,

  'clinic-visit__medium__002': clinicShortlistContract,

  'clinic-visit__medium__003': clinicCancellationRebookContract,

  'clinic-visit__hard__006': clinicComparisonBookingContract,

  'clinic-visit__medium__001': ({ store, events }) => {
    const recommended = (store.triageAdvice?.doctorIds || [])
      .map(id => store.doctors.find(doctor => doctor.id === id))
      .filter(Boolean)
    const maximumRating = Math.max(...recommended.map(doctor => finiteNumber(doctor.rating)))
    const doctorIds = recommended.filter(doctor => finiteNumber(doctor.rating) === maximumRating).map(doctor => doctor.id)
    const availableSlots = store.slots.filter(slot => finiteNumber(slot.remaining, 0) > 0)
    const earliest = Math.min(...availableSlots.map(slot => Date.parse(slot.datetime)))
    const slotIds = availableSlots.filter(slot => Date.parse(slot.datetime) === earliest).map(slot => slot.id)
    const submitted = eventPayloads(events, 'apps:clinic-visit:submit_booking').some(item => (
      item.doctorId === store.selectedDoctorId && item.slotId === store.selectedSlotId
    ))
    const passed = String(store.triage?.symptom || '').trim().length > 0
      && finiteNumber(store.triage?.severity) === 3
      && doctorIds.includes(store.selectedDoctorId)
      && slotIds.includes(store.selectedSlotId)
      && String(store.patientInfo?.name || '').trim().length > 0
      && String(store.patientInfo?.phone || '').trim().length > 0
      && store.bookingAction === 'created'
      && submitted
    return booleanVerdict(passed, {
      actual: {
        symptom: store.triage?.symptom,
        severity: store.triage?.severity,
        doctorId: store.selectedDoctorId,
        slotId: store.selectedSlotId,
        patientName: store.patientInfo?.name,
        patientPhone: store.patientInfo?.phone,
        bookingAction: store.bookingAction,
        submitted,
      },
      expected: { severity: 3, doctorIds, earliestSlotIds: slotIds, patientIdentityComplete: true, bookingAction: 'created' },
      reason: doctorIds.includes(store.selectedDoctorId) ? 'triage_booking_workflow_incomplete' : 'wrong_dynamic_target',
    })
  },

  'clinic-visit__hard__001': ({ store, initialStore, events }) => {
    const initial = requireInitialStore(initialStore)
    const recommended = (store.triageAdvice?.doctorIds || [])
      .map(id => store.doctors.find(doctor => doctor.id === id))
      .filter(Boolean)
      .sort((left, right) => finiteNumber(right.rating) - finiteNumber(left.rating))
    const topThreeIds = recommended.slice(0, 3).map(doctor => doctor.id)
    const comparedIds = [...new Set(store.comparedDoctorIds || [])]
    const compared = comparedIds.map(id => store.doctors.find(doctor => doctor.id === id)).filter(Boolean)
    const maximumRating = Math.max(...compared.map(doctor => finiteNumber(doctor.rating)))
    const bestComparedIds = compared.filter(doctor => finiteNumber(doctor.rating) === maximumRating).map(doctor => doctor.id)
    const availableSlots = store.slots.filter(slot => finiteNumber(slot.remaining, 0) > 0)
    const maximumCapacity = Math.max(...availableSlots.map(slot => finiteNumber(slot.remaining, 0)))
    const slotIds = availableSlots.filter(slot => finiteNumber(slot.remaining, 0) === maximumCapacity).map(slot => slot.id)
    const submitIndex = eventIndexWhere(events, 'apps:clinic-visit:submit_booking', item => (
      item.doctorId === store.selectedDoctorId && item.slotId === store.selectedSlotId
    ))
    const snapshotIndex = eventIndex(events, 'apps:clinic-visit:save_snapshot', submitIndex + 1)
    const manualSnapshots = newItems(store.actionHistory, initial.actionHistory).filter(item => item.reason === 'manual_snapshot')
    const passed = finiteNumber(store.triage?.severity) === 4
      && topThreeIds.length === 3
      && comparedIds.length === 3
      && topThreeIds.every(id => comparedIds.includes(id))
      && bestComparedIds.includes(store.selectedDoctorId)
      && slotIds.includes(store.selectedSlotId)
      && finiteNumber(store.slotHeatmapViewed) === finiteNumber(initial.slotHeatmapViewed) + 1
      && finiteNumber(store.waitEstimateViewedCount) === finiteNumber(initial.waitEstimateViewedCount) + 1
      && finiteNumber(store.riskAckCount) === finiteNumber(initial.riskAckCount) + 1
      && finiteNumber(store.questionnaireScore) >= 80
      && String(store.patientInfo?.name || '').trim().length > 0
      && String(store.patientInfo?.phone || '').trim().length > 0
      && store.checklist.length > 0
      && store.checklist.every(item => item.done === true)
      && finiteNumber(store.uploadedDocCount) === finiteNumber(initial.uploadedDocCount) + 1
      && store.bookingAction === 'created'
      && submitIndex >= 0
      && snapshotIndex > submitIndex
      && manualSnapshots.length >= 1
    return booleanVerdict(passed, {
      actual: {
        severity: store.triage?.severity,
        comparedDoctorIds: comparedIds,
        selectedDoctorId: store.selectedDoctorId,
        selectedSlotId: store.selectedSlotId,
        heatmapDelta: finiteNumber(store.slotHeatmapViewed) - finiteNumber(initial.slotHeatmapViewed),
        waitEstimateDelta: finiteNumber(store.waitEstimateViewedCount) - finiteNumber(initial.waitEstimateViewedCount),
        riskDelta: finiteNumber(store.riskAckCount) - finiteNumber(initial.riskAckCount),
        questionnaireScore: store.questionnaireScore,
        uploadedDocDelta: finiteNumber(store.uploadedDocCount) - finiteNumber(initial.uploadedDocCount),
        submitIndex,
        snapshotIndex,
        manualSnapshotCount: manualSnapshots.length,
      },
      expected: {
        severity: 4,
        comparedDoctorIds: topThreeIds,
        selectedDoctorIds: bestComparedIds,
        maximumCapacitySlotIds: slotIds,
        oneHeatmapWaitRiskAndUpload: true,
        questionnaireScoreAtLeast: 80,
        completeChecklistAndPatientIdentity: true,
        submittedThenSnapshot: true,
      },
      reason: 'full_triage_comparison_booking_contract_incomplete',
    })
  },

  'clinic-visit__hard__003': ({ store, initialStore, events }) => {
    const initial = requireInitialStore(initialStore)
    const specialty = (store.triageAdvice?.recommendedSpecialties || [])
      .find(item => store.doctors.some(doctor => doctor.specialty === item))
    const specialtyDoctors = store.doctors.filter(doctor => doctor.specialty === specialty)
    const maximumRating = Math.max(...specialtyDoctors.map(doctor => finiteNumber(doctor.rating)))
    const doctorIds = specialtyDoctors.filter(doctor => finiteNumber(doctor.rating) === maximumRating).map(doctor => doctor.id)
    const availableSlots = store.slots.filter(slot => finiteNumber(slot.remaining, 0) > 0)
    const latest = Math.max(...availableSlots.map(slot => Date.parse(slot.datetime)))
    const slotIds = availableSlots.filter(slot => Date.parse(slot.datetime) === latest).map(slot => slot.id)
    const submitIndex = eventIndexWhere(events, 'apps:clinic-visit:submit_booking', item => (
      item.doctorId === store.selectedDoctorId && item.slotId === store.selectedSlotId
    ))
    const timelineIndex = eventIndexWhere(events, 'apps:clinic-visit:log_symptom_timeline', item => String(item.note || '').trim().length > 0, submitIndex + 1)
    const snapshotIndex = eventIndex(events, 'apps:clinic-visit:save_snapshot', timelineIndex + 1)
    const reminderSet = eventPayloads(events, 'apps:clinic-visit:set_arrival_reminder').some(item => item.mode === '24h')
    const reminderEnabled = eventPayloads(events, 'apps:clinic-visit:set_reminder').some(item => item.enabled === true)
    const passed = finiteNumber(store.triage?.severity) === 5
      && finiteNumber(store.questionnaireScore) === 100
      && store.filters?.specialty === specialty
      && doctorIds.includes(store.selectedDoctorId)
      && slotIds.includes(store.selectedSlotId)
      && store.familyProfile !== 'Self'
      && finiteNumber(store.familyProfileCount) === finiteNumber(initial.familyProfileCount) + 1
      && store.insurancePrecheckPass === true
      && store.checklist.length > 0
      && store.checklist.every(item => item.done === true)
      && finiteNumber(store.uploadedDocCount) === finiteNumber(initial.uploadedDocCount) + 2
      && finiteNumber(store.riskAckCount) === finiteNumber(initial.riskAckCount) + 1
      && store.arrivalReminderMode === '24h'
      && store.reminderEnabled === true
      && reminderSet
      && reminderEnabled
      && store.bookingAction === 'created'
      && finiteNumber(store.symptomTimelineCount) === finiteNumber(initial.symptomTimelineCount) + 1
      && submitIndex >= 0
      && timelineIndex > submitIndex
      && snapshotIndex > timelineIndex
    return booleanVerdict(passed, {
      actual: {
        severity: store.triage?.severity,
        questionnaireScore: store.questionnaireScore,
        specialty: store.filters?.specialty,
        doctorId: store.selectedDoctorId,
        slotId: store.selectedSlotId,
        familyProfile: store.familyProfile,
        familyProfileDelta: finiteNumber(store.familyProfileCount) - finiteNumber(initial.familyProfileCount),
        uploadedDocDelta: finiteNumber(store.uploadedDocCount) - finiteNumber(initial.uploadedDocCount),
        riskDelta: finiteNumber(store.riskAckCount) - finiteNumber(initial.riskAckCount),
        reminderSet,
        reminderEnabled,
        timelineDelta: finiteNumber(store.symptomTimelineCount) - finiteNumber(initial.symptomTimelineCount),
        orderedTail: [submitIndex, timelineIndex, snapshotIndex],
      },
      expected: {
        severity: 5,
        questionnaireScore: 100,
        specialty,
        doctorIds,
        latestAvailableSlotIds: slotIds,
        familyProfileSwitches: 1,
        uploadedDocuments: 2,
        riskAcknowledgments: 1,
        reminderMode: '24h',
        submittedThenTimelineThenSnapshot: true,
      },
      reason: 'maximum_severity_family_booking_contract_incomplete',
    })
  },

  'clinic-visit__hard__004': ({ store, initialStore, events }) => {
    const initial = requireInitialStore(initialStore)
    const recommended = (store.triageAdvice?.doctorIds || [])
      .map(id => store.doctors.find(doctor => doctor.id === id))
      .filter(Boolean)
    const maximumRating = Math.max(...recommended.map(doctor => finiteNumber(doctor.rating)))
    const doctorIds = recommended.filter(doctor => finiteNumber(doctor.rating) === maximumRating).map(doctor => doctor.id)
    const availableSlots = store.slots.filter(slot => finiteNumber(slot.remaining, 0) > 0)
    const earliest = Math.min(...availableSlots.map(slot => Date.parse(slot.datetime)))
    const slotIds = availableSlots.filter(slot => Date.parse(slot.datetime) === earliest).map(slot => slot.id)
    const timeline = eventPayloads(events, 'apps:clinic-visit:log_symptom_timeline')
      .find(item => String(item.note || '').trim().length > 0)
    const precheck = eventPayloads(events, 'apps:clinic-visit:run_insurance_precheck')
      .some(item => item.pass === true && item.doctorId === store.selectedDoctorId && item.slotId === store.selectedSlotId)
    const reminder = eventPayloads(events, 'apps:clinic-visit:set_arrival_reminder').some(item => item.mode === '24h')
    const passed = String(store.triage?.symptom || '').trim().length > 0
      && finiteNumber(store.triage?.severity) === 3
      && doctorIds.includes(store.selectedDoctorId)
      && slotIds.includes(store.selectedSlotId)
      && Boolean(timeline)
      && finiteNumber(store.symptomTimelineCount) === finiteNumber(initial.symptomTimelineCount) + 1
      && store.familyProfile !== 'Self'
      && finiteNumber(store.familyProfileCount) === finiteNumber(initial.familyProfileCount) + 1
      && String(store.patientInfo?.name || '').trim().length > 0
      && String(store.patientInfo?.phone || '').trim().length > 0
      && store.insurancePrecheckPass === true
      && precheck
      && store.arrivalReminderMode === '24h'
      && reminder
    return booleanVerdict(passed, {
      actual: {
        symptom: store.triage?.symptom,
        severity: store.triage?.severity,
        doctorId: store.selectedDoctorId,
        slotId: store.selectedSlotId,
        timeline: timeline || null,
        familyProfile: store.familyProfile,
        patientInfo: store.patientInfo,
        insurancePrecheckPass: store.insurancePrecheckPass,
        reminderMode: store.arrivalReminderMode,
      },
      expected: { severity: 3, doctorIds, earliestAvailableSlotIds: slotIds, oneTimelineNote: true, oneFamilySwitch: true, patientIdentityComplete: true, insurancePass: true, reminderMode: '24h' },
      reason: doctorIds.includes(store.selectedDoctorId) ? 'triage_preparation_contract_incomplete' : 'wrong_dynamic_target',
    })
  },

  'driving-quiz__medium__001': ({ store, initialStore, events }) => {
    const initial = requireInitialStore(initialStore)
    const categories = ['Traffic Signs', 'Traffic Regulations', 'Safety Knowledge', 'Emergency Handling', 'Traffic Police Gestures', 'Light Usage']
    const ratio = category => {
      const stats = initial.categoryStats?.[category] || {}
      return finiteNumber(stats.answered, 0) > 0 ? finiteNumber(stats.correct, 0) / finiteNumber(stats.answered, 1) : 0
    }
    const minimumRatio = Math.min(...categories.map(ratio))
    const targetCategories = categories.filter(category => ratio(category) === minimumRatio)
    const questionIds = store.specialQuestions.map(question => question.id)
    const answeredIds = Object.keys(store.specialSession?.answers || {})
    const answerEvents = eventPayloads(events, 'apps:driving-quiz:answer_special_question')
    const passed = targetCategories.includes(store.specialCategory)
      && questionIds.length > 0
      && store.specialQuestions.every(question => question.category === store.specialCategory)
      && questionIds.every(id => answeredIds.includes(id))
      && new Set(answerEvents.filter(item => questionIds.includes(item.questionId)).map(item => item.questionId)).size === questionIds.length
    return booleanVerdict(passed, {
      actual: { category: store.specialCategory, questionCount: questionIds.length, answeredCount: answeredIds.length, uniqueAnswerEvents: new Set(answerEvents.map(item => item.questionId)).size },
      expected: { categories: targetCategories, answerEveryQuestion: true },
      reason: targetCategories.includes(store.specialCategory) ? 'special_topic_not_completed' : 'wrong_dynamic_target',
    })
  },

  'driving-quiz__medium__006': ({ store, initialStore, events }) => {
    const initial = requireInitialStore(initialStore)
    const targetCategories = extremeKeysByCount(initial.mistakeBook, item => item.questionSnapshot?.category, 'max')
    const categoryMistakes = initial.mistakeBook.filter(item => targetCategories.includes(item.questionSnapshot?.category))
    const oldestTime = categoryMistakes.reduce((oldest, item) => (
      String(item.wrongAt || '').localeCompare(String(oldest || '')) < 0 ? item.wrongAt : oldest
    ), categoryMistakes[0]?.wrongAt || '')
    const targetIds = categoryMistakes.filter(item => item.wrongAt === oldestTime).map(item => item.id)
    const removeIndex = eventIndexWhere(events, 'apps:driving-quiz:remove_mistake', item => targetIds.includes(item.mistakeId))
    const removedId = removeIndex >= 0 ? events[removeIndex]?.payload?.mistakeId : null
    const practiceIndex = eventIndexWhere(events, 'apps:driving-quiz:start_mistake_practice', item => item.mode === 'order', removeIndex + 1)
    const passed = Boolean(removedId)
      && !store.mistakeBook.some(item => item.id === removedId)
      && store.mistakeBook.length === initial.mistakeBook.length - 1
      && store.mistakePractice?.active === true
      && store.mistakePractice?.mode === 'order'
      && practiceIndex > removeIndex
    return booleanVerdict(passed, {
      actual: { removedId, remainingCount: store.mistakeBook.length, practiceMode: store.mistakePractice?.mode, practiceActive: store.mistakePractice?.active, eventOrder: [removeIndex, practiceIndex] },
      expected: { oldestMistakeIds: targetIds, remainingCount: initial.mistakeBook.length - 1, practiceMode: 'order', practiceActive: true },
      reason: removedId ? 'sequential_practice_not_started_after_removal' : 'wrong_dynamic_target',
    })
  },

  'driving-quiz__hard__006': ({ store, initialStore, events }) => {
    const initial = requireInitialStore(initialStore)
    const startIndex = eventIndex(events, 'apps:driving-quiz:start_exam')
    const answerEvents = eventPayloads(events, 'apps:driving-quiz:answer_exam_question')
    const submitIndex = eventIndex(events, 'apps:driving-quiz:submit_exam', startIndex + 1)
    const practiceIndex = eventIndexWhere(events, 'apps:driving-quiz:start_mistake_practice', item => item.mode === 'order', submitIndex + 1)
    const retryIndex = eventIndexWhere(events, 'apps:driving-quiz:answer_mistake_question', item => item.correct === true, practiceIndex + 1)
    const newHistory = newItems(store.examHistory, initial.examHistory)
    const firstPracticeQuestion = store.mistakePractice?.questions?.[0]
    const firstRetry = firstPracticeQuestion ? store.mistakePractice?.answers?.[firstPracticeQuestion.id] : null
    const passed = startIndex >= 0
      && new Set(answerEvents.map(item => item.questionId)).size >= 5
      && submitIndex > startIndex
      && finiteNumber(store.stats?.examCount) === finiteNumber(initial.stats?.examCount) + 1
      && store.examSession?.submitted === true
      && newHistory.length === 1
      && practiceIndex > submitIndex
      && retryIndex > practiceIndex
      && firstRetry?.correct === true
      && store.currentTab === 'profile'
    return booleanVerdict(passed, {
      actual: {
        answeredExamQuestions: new Set(answerEvents.map(item => item.questionId)).size,
        examCountDelta: finiteNumber(store.stats?.examCount) - finiteNumber(initial.stats?.examCount),
        examSubmitted: store.examSession?.submitted,
        newHistoryCount: newHistory.length,
        firstRetryCorrect: firstRetry?.correct === true,
        currentTab: store.currentTab,
        eventOrder: [startIndex, submitIndex, practiceIndex, retryIndex],
      },
      expected: { answeredExamQuestionsAtLeast: 5, examCountDelta: 1, newHistoryCount: 1, sequentialRetryCorrect: true, finalTab: 'profile' },
      reason: 'mock_exam_retry_profile_cycle_incomplete',
    })
  },

  'driving-quiz__easy__004': drivingWeakCategoryStartContract,

  'driving-quiz__medium__003': drivingOldestFavoriteRemovalContract,

  'driving-quiz__medium__004': drivingBestExamContract,

  'driving-quiz__medium__007': drivingFavoriteReplacementContract,

  'driving-quiz__hard__001': drivingWeaknessCycleContract,

  'cipher-grid__hard__005': context => cipherSearchEditContract(context, 'e', true),

  'cipher-grid__medium__003': ({ store, initialStore, events }) => {
    const initial = requireInitialStore(initialStore)
    const target = extremeItem(initial.entries, item => Date.parse(item?.updatedAt), 'min')
    const createdGroups = eventPayloads(events, 'apps:cipher-grid:create_group')
    const newGroupId = createdGroups.at(-1)?.groupId
    const current = store.entries.find(item => item.id === target?.id)
    const updated = eventPayloads(events, 'apps:cipher-grid:update_entry').some(item => item.entryId === target?.id && item.groupId === newGroupId)
    const passed = Boolean(newGroupId) && current?.groupId === newGroupId && updated
    return booleanVerdict(passed, {
      actual: { oldestEntryId: target?.id, createdGroupId: newGroupId, currentGroupId: current?.groupId, updateEvent: updated },
      expected: { entryId: target?.id, groupId: newGroupId, updateEvent: true },
      reason: 'oldest_entry_not_moved_to_new_group',
    })
  },

  'cipher-grid__medium__006': context => cipherSearchEditContract(context, 'a', false),

  'code-editor__hard__006': ({ store, stores, initialStore, events }) => {
    const initial = requireInitialStore(initialStore)
    const task = stores['code-editor-task']?.current
    const sequence = [
      'apps:code-editor:view_history',
      'apps:code-editor:load_doc',
      'apps:code-editor:set_language',
      'apps:code-editor:edit_content',
      'apps:code-editor:save',
      'apps:code-editor:run',
      'apps:code-editor:verify_output',
    ]
    let cursor = -1
    const ordered = sequence.every(name => {
      cursor = eventIndex(events, name, cursor + 1)
      return cursor >= 0
    })
    const logs = Array.isArray(store.logs) ? store.logs : []
    const passed = ordered
      && Boolean(task?.id)
      && store.doc.language === task.language
      && store.doc.content !== initial.doc.content
      && store.doc.content.trim().length > 0
      && store.doc.updatedAt > 0
      && store.doc.dirty === false
      && logs.length > 0
      && !logs.some(item => item.type === 'error')
    return booleanVerdict(passed, {
      actual: { ordered, taskId: task?.id, taskLanguage: task?.language, documentLanguage: store.doc.language, savedAt: store.doc.updatedAt, dirty: store.doc.dirty, logCount: logs.length, errorCount: logs.filter(item => item.type === 'error').length },
      expected: { ordered: true, taskLoaded: true, languageMatches: true, contentChanged: true, saved: true, cleanOutput: true },
      reason: 'task_driven_code_workflow_incomplete',
    })
  },

  'code-editor__hard__001': codeEditorHistoryRerunContract,

  'contacts__easy__001': ({ store }) => {
    const letters = extremeKeysByCount(store.contacts, item => String(item?.name?.full || '').trim().charAt(0).toLowerCase(), 'max')
    const actual = String(store.search || '').trim().toLowerCase()
    return booleanVerdict(letters.includes(actual), {
      actual,
      expected: letters,
      reason: 'wrong_dynamic_target',
      details: { criterion: 'most frequent first letter of contact names' },
    })
  },

  'contacts__hard__002': ({ store, initialStore }) => {
    const initial = requireInitialStore(initialStore)
    const targetCompanies = extremeKeysByCount(initial.contacts, item => item.company, 'max')
    const targetTags = extremeKeysByCount(initial.contacts.flatMap(item => item.tagIds || []), item => item, 'max')
    const companyComplete = targetCompanies.some(company => {
      const ids = initial.contacts.filter(item => item.company === company).map(item => item.id)
      return ids.length > 0 && ids.every(id => store.contacts.find(item => item.id === id)?.favorite === true)
    })
    const passed = companyComplete
      && store.groupMode === 'tag'
      && store.sort === 'nameAsc'
      && targetTags.some(tag => store.selectedTags.includes(tag))
    return booleanVerdict(passed, {
      actual: { companyComplete, groupMode: store.groupMode, sort: store.sort, selectedTags: store.selectedTags },
      expected: { oneFullyFavoritedCompany: targetCompanies, groupMode: 'tag', sort: 'nameAsc', selectedTag: targetTags },
      reason: 'company_or_tag_workflow_incomplete',
    })
  },

  'contacts__hard__003': ({ store, initialStore, events }) => {
    const initial = requireInitialStore(initialStore)
    const addedEvents = eventPayloads(events, 'apps:contacts:add_contact')
    const addedIds = [...new Set(addedEvents.map(item => item.id).filter(Boolean))]
    const added = addedIds.map(id => store.contacts.find(item => item.id === id)).filter(Boolean)
    const originalCompanyById = new Map(initial.contacts.map(item => [item.id, item.company]))
    for (const item of addedEvents) originalCompanyById.set(item.id, item.company)
    const preMove = [...initial.contacts.map(item => ({ id: item.id, company: item.company })), ...addedEvents.map(item => ({ id: item.id, company: item.company }))]
    const companyCounts = countBy(preMove, item => item.company)
    const rankedCounts = [...new Set(companyCounts.values())].sort((a, b) => b - a)
    const largest = [...companyCounts.entries()].filter(([, count]) => count === rankedCounts[0]).map(([company]) => company)
    const second = [...companyCounts.entries()].filter(([, count]) => count === rankedCounts[1]).map(([company]) => company)
    const movedAWholeGroup = largest.some(destination => second.some(source => {
      const sourceIds = [...originalCompanyById.entries()].filter(([, company]) => company === source).map(([id]) => id)
      return sourceIds.length > 0 && sourceIds.every(id => store.contacts.find(item => item.id === id)?.company === destination)
    }))
    const tagTargets = extremeKeysByCount(store.contacts.flatMap(item => item.tagIds || []), item => item, 'min')
    const noteEdits = eventPayloads(events, 'apps:contacts:update_contact')
      .filter(item => Array.isArray(item.fields) && item.fields.includes('notes'))
    const leastTagNoteEdited = noteEdits.some(event => {
      const contact = store.contacts.find(item => item.id === event.id)
      return contact?.tagIds?.some(tag => tagTargets.includes(tag))
    })
    const distinctCompanies = new Set(addedEvents.slice(0, 3).map(item => item.company)).size === 3
    const distinctTags = added.length >= 3
      && new Set(added.slice(0, 3).map(item => item.tagIds?.[0]).filter(Boolean)).size === 3
    const passed = addedIds.length >= 3
      && distinctCompanies
      && distinctTags
      && movedAWholeGroup
      && store.groupMode === 'tag'
      && leastTagNoteEdited
    return booleanVerdict(passed, {
      actual: { addedCount: addedIds.length, distinctCompanies, distinctTags, movedAWholeGroup, groupMode: store.groupMode, leastTagNoteEdited },
      expected: { addedCount: 3, distinctCompanies: true, distinctTags: true, movedAWholeGroup: true, groupMode: 'tag', leastTagNoteEdited: true },
      reason: 'contact_reorganization_incomplete',
    })
  },

  'contacts__hard__005': ({ store }) => booleanVerdict(
    store.sort === 'nameAsc' && store.groupMode === 'company' && store.selectedTags.length > 0 && store.favoriteOnly === true,
    {
      actual: { sort: store.sort, groupMode: store.groupMode, selectedTags: store.selectedTags, favoriteOnly: store.favoriteOnly },
      expected: { sort: 'nameAsc', groupMode: 'company', selectedTag: true, favoriteOnly: true },
      reason: 'multi_filter_configuration_incomplete',
    },
  ),

  'contacts__medium__003': ({ store, initialStore, events }) => {
    const initial = requireInitialStore(initialStore)
    const targetCompanies = extremeKeysByCount(initial.contacts, item => item.company, 'min')
    const updates = eventPayloads(events, 'apps:contacts:update_contact')
    const valid = updates.some(event => {
      const before = initial.contacts.find(item => item.id === event.id)
      const after = store.contacts.find(item => item.id === event.id)
      return before && after
        && targetCompanies.includes(before.company)
        && after.company !== before.company
        && (after.tagIds || []).some(tag => !(before.tagIds || []).includes(tag))
    })
    return booleanVerdict(valid, {
      actual: { updatedIds: updates.map(item => item.id) },
      expected: { originalCompany: targetCompanies, companyChanged: true, tagAdded: true },
      reason: 'wrong_target_or_incomplete_edit',
    })
  },

  'contacts__medium__004': ({ store, initialStore }) => {
    const initial = requireInitialStore(initialStore)
    const target = extremeItem(initial.contacts, item => Date.parse(item?.recentContactAt), 'max')
    const current = store.contacts.find(item => item.id === target?.id)
    const passed = store.recentOnly === true && store.lastFavoriteToggleId === target?.id && current?.favorite === true
    return booleanVerdict(passed, {
      actual: { recentOnly: store.recentOnly, toggledId: store.lastFavoriteToggleId, favorite: current?.favorite },
      expected: { recentOnly: true, toggledId: target?.id, favorite: true },
      reason: store.lastFavoriteToggleId === target?.id ? 'favorite_not_enabled' : 'wrong_dynamic_target',
    })
  },

  'contacts__medium__006': ({ store }) => booleanVerdict(
    store.recentOnly === true && store.sort === 'createdDesc',
    {
      actual: { recentOnly: store.recentOnly, sort: store.sort },
      expected: { recentOnly: true, sort: 'createdDesc' },
      reason: 'filter_or_sort_incomplete',
    },
  ),

  'contacts__medium__007': ({ store, initialStore }) => {
    const initial = requireInitialStore(initialStore)
    const query = String(store.search || '').trim().toLowerCase()
    let matches = initial.contacts.filter(item => String(item.company || '').toLowerCase().includes(query))
    if (store.sort === 'nameAsc') matches = matches.sort((a, b) => String(a.name?.full).localeCompare(String(b.name?.full)))
    else if (store.sort === 'nameDesc') matches = matches.sort((a, b) => String(b.name?.full).localeCompare(String(a.name?.full)))
    else if (store.sort === 'createdDesc') matches = matches.sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
    else matches = matches.sort((a, b) => Date.parse(b.recentContactAt) - Date.parse(a.recentContactAt))
    const target = matches[0]
    const before = initial.contacts.find(item => item.id === target?.id)
    const after = store.contacts.find(item => item.id === target?.id)
    const passed = query.length > 0
      && Boolean(target)
      && store.lastFavoriteToggleId === target.id
      && before?.favorite !== after?.favorite
    return booleanVerdict(passed, {
      actual: { query, toggledId: store.lastFavoriteToggleId, favorite: after?.favorite },
      expected: { companyFragment: true, toggledId: target?.id, favoriteChangedFrom: before?.favorite },
      reason: store.lastFavoriteToggleId === target?.id ? 'favorite_not_toggled' : 'wrong_dynamic_target',
    })
  },

  'editor__medium__003': ({ stores, events }) => {
    const references = stores['editor-reference']?.references || []
    const current = stores['editor-reference']?.current
    const target = [...references].sort((a, b) => String(a.title).localeCompare(String(b.title)))[0]
    const outline = String(current?.markdown || '').split('\n').filter(line => /^##\s+/.test(line))
    const selected = eventPayloads(events, 'apps:editor:select_reference').some(item => item.id === target?.id)
    const passed = references.length > 0 && current?.id === target?.id && outline.length > 0 && selected
    return booleanVerdict(passed, {
      actual: { referenceId: current?.id, outlineHeadingCount: outline.length, selectedDuringRollout: selected },
      expected: { referenceId: target?.id, outlineHeadingCountAtLeast: 1, selectedDuringRollout: true },
      reason: current?.id === target?.id ? 'outline_not_available_or_selection_not_recorded' : 'wrong_dynamic_target',
    })
  },

  'fleet-maint__easy__001': ({ store }) => {
    const target = extremeItem(store.vehicles, item => item?.score, 'min')
    return targetVerdict({
      actual: store.selectedVehicleId,
      expected: target?.id,
      details: { criterion: 'minimum vehicle score' },
    })
  },

  'fleet-maint__easy__002': ({ store }) => {
    const target = extremeItem(store.parts, item => item?.remainingPercent, 'min')
    return targetVerdict({ actual: store.selectedPartId, expected: target?.id, details: { criterion: 'minimum remainingPercent' } })
  },

  'fleet-maint__easy__004': ({ store }) => {
    const target = extremeItem(store.vehicles, item => item?.score, 'max')
    return targetVerdict({ actual: store.selectedVehicleId, expected: target?.id, details: { criterion: 'maximum vehicle score' } })
  },

  'fleet-maint__easy__005': ({ store }) => {
    const target = extremeItem(store.downtimeCases, item => item?.timeline?.length, 'max')
    return targetVerdict({ actual: store.selectedDowntimeId, expected: target?.id, details: { criterion: 'maximum timeline length' } })
  },

  'fleet-maint__hard__001': ({ store, initialStore }) => {
    const initial = requireInitialStore(initialStore)
    const active = initial.downtimeCases.filter(item => finiteNumber(item.statusIndex, 0) < 4)
    const target = extremeItem(active, item => initial.vehicles.find(vehicle => vehicle.id === item.vehicleId)?.score, 'min')
    const current = store.downtimeCases.find(item => item.id === target?.id)
    const vehicle = store.vehicles.find(item => item.id === target?.vehicleId)
    const passed = store.selectedDowntimeId === target?.id
      && current?.statusIndex === 4
      && current?.timeline?.length === target?.timeline?.length + (4 - finiteNumber(target?.statusIndex, 0))
      && !store.downtimeCases.some(item => item.vehicleId === target?.vehicleId && finiteNumber(item.statusIndex, 0) < 4)
      && !/out of service|停运/i.test(String(vehicle?.status || ''))
    return booleanVerdict(passed, {
      actual: { selectedId: store.selectedDowntimeId, statusIndex: current?.statusIndex, timelineLength: current?.timeline?.length, vehicleStatus: vehicle?.status },
      expected: { selectedId: target?.id, statusIndex: 4, timelineLength: target?.timeline?.length + (4 - finiteNumber(target?.statusIndex, 0)), vehicleOperational: true },
      reason: store.selectedDowntimeId === target?.id ? 'incomplete_downtime_lifecycle' : 'wrong_dynamic_target',
    })
  },

  'fleet-maint__hard__005': ({ store, initialStore }) => {
    const initial = requireInitialStore(initialStore)
    const target = extremeItem(initial.downtimeCases, item => item?.statusIndex, 'min', item => finiteNumber(item?.statusIndex, 0) < 4)
    const current = store.downtimeCases.find(item => item.id === target?.id)
    const created = newItems(store.tasks, initial.tasks).filter(item => item.vehicleId === target?.vehicleId)
    const passed = store.selectedDowntimeId === target?.id
      && current?.statusIndex === 4
      && created.some(item => item.status === 'Completed')
    return booleanVerdict(passed, {
      actual: { selectedId: store.selectedDowntimeId, statusIndex: current?.statusIndex, createdTasks: created.map(item => ({ id: item.id, status: item.status })) },
      expected: { selectedId: target?.id, statusIndex: 4, generatedTaskCompleted: true },
      reason: store.selectedDowntimeId === target?.id ? 'incomplete_generated_task_lifecycle' : 'wrong_dynamic_target',
    })
  },

  'fleet-maint__hard__006': ({ store, initialStore, events }) => {
    const initial = requireInitialStore(initialStore)
    const target = extremeItem(initial.parts, item => item?.remainingPercent, 'min', item => item?.warnLevel === 'high')
    const created = newItems(store.tasks, initial.tasks).filter(item => item.vehicleId === target?.vehicleId)
    const partEvents = eventPayloads(events, 'apps:fleet-maint:create_task_from_part')
    const wizardEvents = eventPayloads(events, 'apps:fleet-maint:submit_wizard')
    const passed = store.selectedPartId === target?.id
      && store.selectedVehicleId === target?.vehicleId
      && partEvents.some(item => item.partId === target?.id)
      && wizardEvents.some(item => item.vehicleId === target?.vehicleId)
      && created.length >= 2
    return booleanVerdict(passed, {
      actual: { selectedPartId: store.selectedPartId, selectedVehicleId: store.selectedVehicleId, createdTaskCount: created.length },
      expected: { selectedPartId: target?.id, selectedVehicleId: target?.vehicleId, createdTaskCount: 2 },
      reason: store.selectedPartId === target?.id ? 'incomplete_cross_domain_task_creation' : 'wrong_dynamic_target',
    })
  },

  'fleet-maint__medium__002': context => fleetDowntimeAdvanceContract(context, 2),

  'fleet-maint__medium__003': ({ store, initialStore, events }) => {
    const initial = requireInitialStore(initialStore)
    const target = extremeItem(initial.parts, item => item?.remainingPercent, 'min', item => item?.warnLevel === 'high')
    const created = newItems(store.tasks, initial.tasks)
    const emitted = eventPayloads(events, 'apps:fleet-maint:create_task_from_part')
    const passed = store.selectedPartId === target?.id
      && emitted.some(item => item.partId === target?.id)
      && created.some(item => item.vehicleId === target?.vehicleId)
    return booleanVerdict(passed, {
      actual: { selectedPartId: store.selectedPartId, createdVehicleIds: created.map(item => item.vehicleId) },
      expected: { selectedPartId: target?.id, createdVehicleId: target?.vehicleId },
      reason: store.selectedPartId === target?.id ? 'missing_target_part_task' : 'wrong_dynamic_target',
    })
  },

  'fleet-maint__medium__004': ({ store, initialStore }) => {
    const initial = requireInitialStore(initialStore)
    const target = extremeItem(initial.tasks, item => Date.parse(item?.scheduleDate), 'min', item => item?.status !== 'Completed')
    const current = store.tasks.find(item => item.id === target?.id)
    return targetVerdict({ actual: current?.status, expected: 'Completed', reason: 'wrong_or_incomplete_task', details: { targetTaskId: target?.id } })
  },

  'fleet-maint__medium__005': ({ store, initialStore, events }) => {
    const initial = requireInitialStore(initialStore)
    const target = extremeItem(initial.vehicles, item => item?.score, 'min')
    const created = newItems(store.tasks, initial.tasks)
    const submitted = eventPayloads(events, 'apps:fleet-maint:submit_wizard')
    const matching = created.find(item => item.vehicleId === target?.id && item.type === 'Fault Repair' && item.priority === 'High')
    const passed = store.selectedVehicleId === target?.id && Boolean(matching)
      && submitted.some(item => item.vehicleId === target?.id && item.taskType === 'Fault Repair')
    return booleanVerdict(passed, {
      actual: { selectedVehicleId: store.selectedVehicleId, task: matching || null },
      expected: { selectedVehicleId: target?.id, taskType: 'Fault Repair', priority: 'High' },
      reason: store.selectedVehicleId === target?.id ? 'missing_submitted_repair_task' : 'wrong_dynamic_target',
    })
  },

  'fleet-maint__medium__007': context => fleetDowntimeAdvanceContract(context, 3),

  'incident-command__easy__001': ({ store }) => {
    const gradeRank = { I: 1, II: 2, III: 3, IV: 4 }
    const target = extremeItem(store.events, item => gradeRank[item?.currentGrade], 'min')
    return targetVerdict({ actual: store.selectedEventId, expected: target?.id, details: { criterion: 'highest severity grade, I before IV' } })
  },

  'incident-command__medium__001': incidentGradeEscalationContract,

  'incident-command__hard__002': incidentRelationshipOrchestrationContract,

  'incident-command__medium__004': ({ store, initialStore }) => {
    const initial = requireInitialStore(initialStore)
    const selectedId = initial.selectedEventId
    const initialPlan = initial.dispatchPlans.find(item => item.eventId === selectedId)
    const target = extremeItem(initialPlan?.nodes, item => minutesFromClock(item?.expectedAt), 'min', item => !item?.actualAt)
    const currentPlan = store.dispatchPlans.find(item => item.eventId === selectedId)
    const current = currentPlan?.nodes?.find(item => item.id === target?.id)
    const dependenciesDone = (target?.dependencies || []).every(id => currentPlan?.nodes?.find(item => item.id === id)?.actualAt)
    const passed = store.selectedEventId === selectedId && Boolean(current?.actualAt) && dependenciesDone
    return booleanVerdict(passed, {
      actual: { eventId: store.selectedEventId, nodeId: current?.id, actualAt: current?.actualAt, dependenciesDone },
      expected: { eventId: selectedId, nodeId: target?.id, completed: true, dependenciesDone: true },
      reason: store.selectedEventId === selectedId ? 'wrong_or_incomplete_dispatch_node' : 'wrong_event_context',
    })
  },

  'ironforge__easy__004': ironforgeFirstOpenContract,
  'ironforge__easy__005': ironforgeFirstSetStatsContract,
  'ironforge__easy__006': ironforgeFirstSetSkipContract,
  'ironforge__hard__001': ironforgeTwoWorkoutContract,
  'ironforge__hard__003': ironforgeVolumeResetContract,
  'ironforge__medium__001': ({ store, initialStore }) => ironforgeSetContract(store, initialStore, 'max', 1, false),
  'ironforge__medium__003': ironforgeRestoreContract,

  'ironforge__medium__005': ({ store, initialStore, events }) => {
    const result = ironforgeSetContract(store, initialStore, 'min', 2, true)
    const skipCount = eventPayloads(events, 'apps:ironforge:skip_rest').length
    return booleanVerdict(result.passed && skipCount >= 1, {
      actual: { ...result.actual, skipRestCount: skipCount },
      expected: { ...result.expected, skipRestCountAtLeast: 1 },
      reason: result.passed ? 'rest_was_not_skipped_between_sets' : result.reason,
    })
  },

  'lab-trace__easy__001': labTraceEarliestSampleContract,
  'lab-trace__easy__002': labTraceLargestBatchContract,
  'lab-trace__medium__005': ({ store, initialStore, events }) => {
    const initial = requireInitialStore(initialStore)
    const eligible = new Set(initial.samples.filter(item => item.stage === 'Receive').map(item => item.id))
    const handoff = eventPayloads(events, 'apps:lab-trace:handoff_sample')
      .find(item => eligible.has(item.sampleId) && item.fromStage === 'Receive' && item.toStage === 'Prepare')
    const sample = store.samples.find(item => item.id === handoff?.sampleId)
    const passed = Boolean(handoff)
      && store.selectedSampleId === handoff.sampleId
      && sample?.stage === 'Prepare'
      && Boolean(sample?.signedBy?.from)
      && Boolean(sample?.signedBy?.to)
      && sample.signedBy.from !== sample.signedBy.to
    return booleanVerdict(passed, {
      actual: { selectedSampleId: store.selectedSampleId, handoff: handoff || null, signedBy: sample?.signedBy || null },
      expected: { initialStage: 'Receive', finalStage: 'Prepare', distinctSigners: true },
      reason: 'valid_dual_signature_handoff_missing',
    })
  },
  'lab-trace__medium__006': labTracePrepareHandoffContract,

  'museum-flow__easy__001': ({ store }) => {
    const target = extremeItem(
      store.zones,
      item => finiteNumber(item?.current, 0) / Math.max(1, finiteNumber(item?.capacity, 1)),
      'max',
    )
    return targetVerdict({
      actual: store?.selected?.zoneId,
      expected: target?.id,
      details: { criterion: 'maximum current/capacity' },
    })
  },

  'museum-flow__easy__002': ({ store }) => {
    const target = extremeItem(store.exhibits, item => item?.healthScore, 'min')
    return targetVerdict({ actual: store?.selected?.exhibitId, expected: target?.id, details: { criterion: 'minimum healthScore' } })
  },

  'museum-flow__easy__003': ({ store }) => {
    const target = extremeItem(store.tours, item => Date.parse(item?.startAt), 'min')
    return targetVerdict({ actual: store?.selected?.tourId, expected: target?.id, details: { criterion: 'earliest startAt' } })
  },

  'museum-flow__medium__001': ({ store, initialStore }) => {
    const initial = requireInitialStore(initialStore)
    const target = extremeItem(initial.tours, item => item?.groupSize, 'max')
    const current = store.tours.find(item => item.id === target?.id)
    const flow = ['Pending', 'In Progress', 'Completed']
    const expectedStatus = nextStatus(target?.status, flow)
    const passed = store.lastAdvancedTourId === target?.id && current?.status === expectedStatus
    return booleanVerdict(passed, {
      actual: { advancedTourId: store.lastAdvancedTourId, status: current?.status },
      expected: { advancedTourId: target?.id, status: expectedStatus },
      reason: store.lastAdvancedTourId === target?.id ? 'wrong_advance_count' : 'wrong_dynamic_target',
    })
  },

  'museum-flow__medium__003': ({ store, initialStore }) => {
    const initial = requireInitialStore(initialStore)
    const drill = extremeItem(initial.drillSessions, item => item?.totalScore, 'min')
    const target = drill?.rectifications?.find(item => item.severity === 'warning')
    const currentDrill = store.drillSessions.find(item => item.id === drill?.id)
    const current = currentDrill?.rectifications?.find(item => item.id === target?.id)
    const flow = ['Pending', 'In Progress', 'Pending Review', 'Completed']
    const expectedStatus = nextStatus(target?.status, flow)
    const passed = store?.selected?.drillId === drill?.id && current?.status === expectedStatus
    return booleanVerdict(passed, {
      actual: { drillId: store?.selected?.drillId, rectificationId: current?.id, status: current?.status },
      expected: { drillId: drill?.id, rectificationId: target?.id, status: expectedStatus },
      reason: store?.selected?.drillId === drill?.id ? 'wrong_rectification_or_advance_count' : 'wrong_dynamic_target',
    })
  },

  'museum-flow__medium__005': ({ store }) => {
    const target = extremeItem(store.exhibits, item => item?.healthScore, 'min')
    return targetVerdict({ actual: store?.selected?.exhibitId, expected: target?.id, details: { criterion: 'minimum healthScore' } })
  },

  'museum-flow__medium__007': ({ store }) => {
    const target = extremeItem(store.drillSessions, item => item?.totalScore, 'min')
    return targetVerdict({ actual: store?.selected?.drillId, expected: target?.id, details: { criterion: 'minimum totalScore' } })
  },

  'novel-platform__easy__003': ({ store, initialStore, events }) => {
    const initial = requireInitialStore(initialStore)
    const newHistory = store.history.filter(item => !initial.history.some(previous => previous.bookId === item.bookId && previous.readAt === item.readAt))
    const target = extremeItem(store.history, item => item?.readAt, 'max')
    const historyNav = eventIndex(events, 'apps:novel-platform:navigate_to_reading_history')
    const openAfter = eventIndexWhere(events, 'apps:novel-platform:open_reader', item => item.bookId === target?.bookId, historyNav + 1)
    const passed = new Set(newHistory.map(item => item.bookId)).size >= 2
      && store.selectedBookId === target?.bookId
      && historyNav >= 0
      && openAfter > historyNav
    return booleanVerdict(passed, {
      actual: { newHistoryBookIds: [...new Set(newHistory.map(item => item.bookId))], selectedBookId: store.selectedBookId, mostRecentBookId: target?.bookId, openedAfterHistory: openAfter > historyNav },
      expected: { newHistoryBookCountAtLeast: 2, selectedBookId: target?.bookId, openedAfterHistory: true },
      reason: store.selectedBookId === target?.bookId ? 'reading_history_workflow_incomplete' : 'wrong_dynamic_target',
    })
  },

  'novel-platform__easy__004': novelBookshelfReaderContract,

  'novel-platform__hard__001': novelCatalogReadingCycleContract,

  'port-scheduler__easy__003': portHighestEquipmentLoadContract,

  'port-scheduler__hard__003': ({ store, initialStore, events }) => {
    const initial = requireInitialStore(initialStore)
    const initialConflicts = assignmentConflicts(initial.assignments, initial.horizon).filter(item => item.severity === 'high')
    const moveEvents = eventPayloads(events, 'apps:port-scheduler:move_assignment_commit')
    const commits = eventPayloads(events, 'apps:port-scheduler:commit_assignments')
    const resolved = initialConflicts.find(conflict => {
      const moved = moveEvents.some(event => conflict.assignmentIds.includes(event.assignmentId))
      const stillPresent = assignmentConflicts(store.assignments, store.horizon).some(current => (
        current.severity === 'high'
        && conflict.assignmentIds.every(id => current.assignmentIds.includes(id))
      ))
      return moved && !stillPresent
    })
    return booleanVerdict(Boolean(resolved) && commits.length > 0, {
      actual: { resolvedAssignmentIds: resolved?.assignmentIds || [], moveCount: moveEvents.length, commitCount: commits.length },
      expected: { oneInitialHighConflictResolved: true, moveCountAtLeast: 1, commitCountAtLeast: 1 },
      reason: 'highest_priority_conflict_not_resolved_and_committed',
    })
  },

  'port-scheduler__medium__002': ({ store, initialStore, events }) => {
    const initial = requireInitialStore(initialStore)
    const conflicts = assignmentConflicts(initial.assignments, initial.horizon).filter(item => item.severity === 'high')
    const counts = countBy(conflicts, item => item.berthId)
    const maxCount = counts.size ? Math.max(...counts.values()) : 0
    const targetBerths = [...counts.entries()].filter(([, count]) => count === maxCount).map(([id]) => id)
    const targetAssignments = new Set(conflicts.filter(item => targetBerths.includes(item.berthId)).flatMap(item => item.assignmentIds))
    const move = eventPayloads(events, 'apps:port-scheduler:move_assignment_commit')
      .find(item => targetAssignments.has(item.assignmentId) && item.hasHighConflict === false)
    const committed = eventPayloads(events, 'apps:port-scheduler:commit_assignments').length > 0
    const passed = targetBerths.includes(store?.selected?.berthId) && Boolean(move) && committed
    return booleanVerdict(passed, {
      actual: { berthId: store?.selected?.berthId, movedAssignmentId: move?.assignmentId, committed },
      expected: { berthIds: targetBerths, movedAssignmentFromTargetConflict: true, committed: true },
      reason: targetBerths.includes(store?.selected?.berthId) ? 'target_conflict_not_resolved_and_committed' : 'wrong_dynamic_target',
    })
  },

  'quality-audit__easy__003': ({ store, initialStore, events }) => {
    const initial = requireInitialStore(initialStore)
    const incompleteCount = action => (action?.tasks || []).filter(item => item.status !== 'Completed').length
    const maxIncomplete = Math.max(...initial.correctiveActions.map(incompleteCount))
    const targetActions = initial.correctiveActions.filter(item => incompleteCount(item) === maxIncomplete)
    const statusEvents = eventPayloads(events, 'apps:quality-audit:set_task_status')
    const matched = targetActions.find(action => {
      const targetTask = extremeItem(action.tasks, item => Date.parse(item?.dueDate), 'min', item => item?.status !== 'Completed')
      const expectedStatus = nextStatus(targetTask?.status, ['Pending', 'In Progress', 'Completed'])
      return statusEvents.some(event => event.caId === action.id && event.taskId === targetTask?.id && event.status === expectedStatus)
    })
    const passed = Boolean(matched) && store.selectedNcId === matched.ncId
    return booleanVerdict(passed, {
      actual: { selectedNcId: store.selectedNcId, matchedCorrectiveActionId: matched?.id, statusEvents },
      expected: { oneCorrectiveActionId: targetActions.map(item => item.id), earliestIncompleteTaskAdvancedOneStep: true },
      reason: matched ? 'wrong_nonconformity_context' : 'target_corrective_task_not_advanced',
    })
  },

  'quality-audit__easy__001': ({ store, initialStore, events }) => {
    const initial = requireInitialStore(initialStore)
    const maximumDate = [...initial.inspections].map(item => String(item.date || '')).sort().at(-1)
    const targetIds = initial.inspections.filter(item => String(item.date || '') === maximumDate).map(item => item.id)
    const selected = eventPayloads(events, 'apps:quality-audit:select_inspection')
      .some(item => targetIds.includes(item.inspectionId))
    const passed = targetIds.includes(store.selectedInspectionId) && selected
    return booleanVerdict(passed, {
      actual: { selectedInspectionId: store.selectedInspectionId, selected },
      expected: { targetInspectionIds: targetIds, maximumDate, selected: true },
      reason: targetIds.includes(store.selectedInspectionId) ? 'inspection_selection_event_missing' : 'wrong_dynamic_target',
    })
  },

  'quality-audit__easy__002': ({ store, initialStore, events }) => {
    const initial = requireInitialStore(initialStore)
    const severity = { Critical: 3, Major: 2, Minor: 1 }
    const maximumSeverity = Math.max(...initial.nonconformities.map(item => severity[item.severity] || 0))
    const targetIds = initial.nonconformities.filter(item => (severity[item.severity] || 0) === maximumSeverity).map(item => item.id)
    const selected = eventPayloads(events, 'apps:quality-audit:select_nc')
      .some(item => targetIds.includes(item.ncId))
    const passed = targetIds.includes(store.selectedNcId) && selected
    return booleanVerdict(passed, {
      actual: { selectedNcId: store.selectedNcId, selected },
      expected: { targetNcIds: targetIds, maximumSeverity, selected: true },
      reason: targetIds.includes(store.selectedNcId) ? 'nonconformity_selection_event_missing' : 'wrong_dynamic_target',
    })
  },

  'quality-audit__medium__002': ({ store, initialStore, events }) => {
    const initial = requireInitialStore(initialStore)
    const caByNc = new Map(initial.correctiveActions.map(item => [item.ncId, item]))
    const eligible = initial.nonconformities.filter(item => item.status !== 'Closed' && caByNc.has(item.id))
    const minimumDueDate = [...eligible].map(item => String(item.dueDate || '')).sort().at(0)
    const targets = eligible.filter(item => String(item.dueDate || '') === minimumDueDate)
    const allCreated = store.correctiveActions.flatMap(action => {
      const before = initial.correctiveActions.find(item => item.id === action.id)
      return newItems(action.tasks, before?.tasks || []).map(task => ({ action, task }))
    })
    const match = allCreated.find(({ action, task }) => {
      const target = targets.find(item => item.id === action.ncId)
      return target
        && task.title === 'Completion evidence review'
        && task.owner === target.owner
        && task.dueDate === target.dueDate
        && task.status === 'Pending'
    })
    const target = targets.find(item => item.id === match?.action?.ncId)
    const selectIndex = eventIndexWhere(events, 'apps:quality-audit:select_nc', item => item.ncId === target?.id)
    const addIndex = eventIndexWhere(events, 'apps:quality-audit:add_corrective_task', item => (
      item.caId === match?.action?.id
        && item.taskId === match?.task?.id
        && item.title === 'Completion evidence review'
        && item.owner === target?.owner
        && item.dueDate === target?.dueDate
        && item.status === 'Pending'
    ), selectIndex + 1)
    const passed = allCreated.length === 1
      && Boolean(match)
      && store.selectedNcId === target?.id
      && selectIndex >= 0
      && addIndex > selectIndex
    return booleanVerdict(passed, {
      actual: { selectedNcId: store.selectedNcId, createdTaskCount: allCreated.length, createdTask: match?.task || null, eventOrder: [selectIndex, addIndex] },
      expected: { targetNcIds: targets.map(item => item.id), minimumDueDate, exactCreatedTaskCount: 1, ordered: true },
      reason: target ? 'followup_task_identity_or_order_mismatch' : 'wrong_dynamic_target',
    })
  },

  'quality-audit__medium__003': ({ store, initialStore, events }) => {
    const initial = requireInitialStore(initialStore)
    const maximumTrailLength = Math.max(...initial.releases.map(item => (item.trail || []).length))
    const targetIds = initial.releases.filter(item => (item.trail || []).length === maximumTrailLength).map(item => item.id)
    const selected = eventPayloads(events, 'apps:quality-audit:select_release')
      .some(item => targetIds.includes(item.releaseId))
    const passed = targetIds.includes(store.selectedReleaseId) && selected
    return booleanVerdict(passed, {
      actual: { selectedReleaseId: store.selectedReleaseId, selected },
      expected: { targetReleaseIds: targetIds, maximumTrailLength, selected: true },
      reason: targetIds.includes(store.selectedReleaseId) ? 'release_selection_event_missing' : 'wrong_dynamic_target',
    })
  },

  'quality-audit__medium__004': ({ store, initialStore, events }) => {
    const initial = requireInitialStore(initialStore)
    const evidenceCount = inspection => initial.evidences.filter(item => item.relatedInspectionId === inspection.id).length
    const maximumEvidenceCount = Math.max(...initial.inspections.map(evidenceCount))
    const targetInspections = initial.inspections.filter(item => evidenceCount(item) === maximumEvidenceCount)
    const selectedInspection = targetInspections.find(item => item.id === store.selectedInspectionId)
    const eligibleEvidence = initial.evidences.filter(item => item.relatedInspectionId === selectedInspection?.id)
    const maximumUploadedAt = [...eligibleEvidence].map(item => String(item.uploadedAt || '')).sort().at(-1)
    const targetEvidenceIds = eligibleEvidence.filter(item => String(item.uploadedAt || '') === maximumUploadedAt).map(item => item.id)
    const inspectionIndex = eventIndexWhere(events, 'apps:quality-audit:select_inspection', item => item.inspectionId === selectedInspection?.id)
    const evidenceIndex = eventIndexWhere(events, 'apps:quality-audit:select_evidence', item => targetEvidenceIds.includes(item.evidenceId), inspectionIndex + 1)
    const passed = Boolean(selectedInspection)
      && targetEvidenceIds.includes(store.selectedEvidenceId)
      && inspectionIndex >= 0
      && evidenceIndex > inspectionIndex
    return booleanVerdict(passed, {
      actual: { selectedInspectionId: store.selectedInspectionId, selectedEvidenceId: store.selectedEvidenceId, eventOrder: [inspectionIndex, evidenceIndex] },
      expected: { targetInspectionIds: targetInspections.map(item => item.id), maximumEvidenceCount, targetEvidenceIds, maximumUploadedAt, ordered: true },
      reason: selectedInspection ? 'latest_related_evidence_or_order_mismatch' : 'wrong_dynamic_target',
    })
  },

  'quality-audit__medium__007': ({ store, initialStore, events }) => {
    const initial = requireInitialStore(initialStore)
    const initialCaByNc = new Map(initial.correctiveActions.map(item => [item.ncId, item]))
    const eligible = initial.nonconformities.filter(item => (
      item.status !== 'Closed'
        && (item.evidenceIds || []).length > 0
        && initialCaByNc.has(item.id)
    ))
    const minimumDueDate = [...eligible].map(item => String(item.dueDate || '')).sort().at(0)
    const targets = eligible.filter(item => String(item.dueDate || '') === minimumDueDate)
    const changed = store.correctiveActions.filter(action => {
      const before = initial.correctiveActions.find(item => item.id === action.id)
      return JSON.stringify(action.verification) !== JSON.stringify(before?.verification)
    })
    const action = changed.length === 1 ? changed[0] : null
    const target = targets.find(item => item.id === action?.ncId)
    const verification = action?.verification || {}
    const evidenceIds = [...(verification.evidenceIds || [])].sort()
    const expectedEvidenceIds = [...(target?.evidenceIds || [])].sort()
    const selectIndex = eventIndexWhere(events, 'apps:quality-audit:select_nc', item => item.ncId === target?.id)
    const verifyIndex = eventIndexWhere(events, 'apps:quality-audit:verify_corrective_action', item => (
      item.caId === action?.id
        && item.ncId === target?.id
        && item.result === 'Pass'
        && String(item.verifier || '').trim()
        && String(item.note || '').trim()
        && JSON.stringify([...(item.evidenceIds || [])].sort()) === JSON.stringify(expectedEvidenceIds)
    ), selectIndex + 1)
    const passed = Boolean(target)
      && store.selectedNcId === target.id
      && verification.result === 'Pass'
      && Boolean(String(verification.verifier || '').trim())
      && Boolean(String(verification.note || '').trim())
      && JSON.stringify(evidenceIds) === JSON.stringify(expectedEvidenceIds)
      && selectIndex >= 0
      && verifyIndex > selectIndex
    return booleanVerdict(passed, {
      actual: { selectedNcId: store.selectedNcId, changedVerificationCount: changed.length, verification, eventOrder: [selectIndex, verifyIndex] },
      expected: { targetNcIds: targets.map(item => item.id), minimumDueDate, result: 'Pass', nonEmptyVerifierAndNote: true, evidenceIds: expectedEvidenceIds, ordered: true },
      reason: target ? 'verification_state_identity_or_order_mismatch' : 'wrong_dynamic_target',
    })
  },

  'quality-audit__medium__008': ({ store, initialStore, events }) => {
    const initial = requireInitialStore(initialStore)
    const maximumRequestedAt = [...initial.releases].map(item => String(item.requestedAt || '')).sort().at(-1)
    const targets = initial.releases.filter(item => String(item.requestedAt || '') === maximumRequestedAt)
    const target = targets.find(item => item.id === store.selectedReleaseId)
    const current = store.releases.find(item => item.id === target?.id)
    const before = initial.releases.find(item => item.id === target?.id)
    const selectIndex = eventIndexWhere(events, 'apps:quality-audit:select_release', item => item.releaseId === target?.id)
    const submitIndex = eventIndexWhere(events, 'apps:quality-audit:submit_release', item => (
      item.releaseId === target?.id && item.status === 'Under Review'
    ), selectIndex + 1)
    const passed = Boolean(target)
      && current?.status === 'Under Review'
      && (current?.trail || []).length > (before?.trail || []).length
      && current?.trail?.at(-1)?.title === 'Submitted for Approval'
      && selectIndex >= 0
      && submitIndex > selectIndex
    return booleanVerdict(passed, {
      actual: { selectedReleaseId: store.selectedReleaseId, status: current?.status, trailDelta: (current?.trail || []).length - (before?.trail || []).length, eventOrder: [selectIndex, submitIndex] },
      expected: { targetReleaseIds: targets.map(item => item.id), maximumRequestedAt, status: 'Under Review', trailDeltaAtLeast: 1, ordered: true },
      reason: target ? 'release_submission_state_or_order_mismatch' : 'wrong_dynamic_target',
    })
  },

  'rail-travel__medium__001': ({ store, events }) => {
    const minimumPrice = Math.min(...store.queryResults.map(item => finiteNumber(item.minPrice)))
    const targetIds = store.queryResults.filter(item => finiteNumber(item.minPrice) === minimumPrice).map(item => item.id)
    const searchIndex = eventIndex(events, 'apps:rail-travel:execute_search')
    const sortIndex = eventIndexWhere(events, 'apps:rail-travel:sort_by_price', item => item.sortBy === 'Lowest Price', searchIndex + 1)
    const selectIndex = eventIndexWhere(events, 'apps:rail-travel:select_cheapest_morning_train', item => (
      targetIds.includes(item.trainId) && finiteNumber(item.minPrice) === minimumPrice
    ), sortIndex + 1)
    const passed = store.sortBy === 'Lowest Price'
      && targetIds.includes(store.selectedTrainId)
      && searchIndex >= 0
      && sortIndex > searchIndex
      && selectIndex > sortIndex
    return booleanVerdict(passed, {
      actual: { sortBy: store.sortBy, selectedTrainId: store.selectedTrainId, eventOrder: [searchIndex, sortIndex, selectIndex] },
      expected: { targetTrainIds: targetIds, minimumPrice, sortBy: 'Lowest Price', ordered: true },
      reason: targetIds.includes(store.selectedTrainId) ? 'search_sort_or_selection_order_mismatch' : 'wrong_dynamic_target',
    })
  },

  'rail-travel__hard__001': ({ store, initialStore, events }) => {
    const initial = requireInitialStore(initialStore)
    const firstSearchIndex = eventIndex(events, 'apps:rail-travel:search_segment_1')
    const firstSearch = events[firstSearchIndex]?.payload || {}
    const firstSelectIndex = eventIndex(events, 'apps:rail-travel:select_earliest_train_segment1', firstSearchIndex + 1)
    const firstSelect = events[firstSelectIndex]?.payload || {}
    const secondSearchIndex = eventIndex(events, 'apps:rail-travel:search_segment_2', firstSelectIndex + 1)
    const secondSearch = events[secondSearchIndex]?.payload || {}
    const secondSelectIndex = eventIndex(events, 'apps:rail-travel:select_earliest_train_segment2', secondSearchIndex + 1)
    const secondSelect = events[secondSelectIndex]?.payload || {}
    const dateDeltaDays = (Date.parse(`${secondSearch.date}T00:00:00Z`) - Date.parse(`${firstSearch.date}T00:00:00Z`)) / 86400000
    const createdPassengers = newItems(store.passengers, initial.passengers)
    const passenger = createdPassengers.length === 1 ? createdPassengers[0] : null
    const addIndex = eventIndexWhere(events, 'apps:rail-travel:add_passenger', item => (
      item.passengerId === passenger?.id
        && item.name === passenger?.name
        && item.certNo === passenger?.certNo
        && item.phone === passenger?.phone
    ), secondSelectIndex + 1)
    const passengerIndex = eventIndexWhere(events, 'apps:rail-travel:select_passenger', item => item.passengerId === passenger?.id, addIndex + 1)
    const seatIndex = eventIndex(events, 'apps:rail-travel:select_seat', passengerIndex + 1)
    const checkoutIndex = eventIndex(events, 'apps:rail-travel:create_pending_payment', seatIndex + 1)
    const pendingPassengerIds = (store.pendingPayment?.passengers || []).map(item => item.id)
    const passed = firstSearchIndex >= 0
      && firstSelectIndex > firstSearchIndex
      && secondSearchIndex > firstSelectIndex
      && secondSelectIndex > secondSearchIndex
      && firstSearch.to === secondSearch.from
      && dateDeltaDays === 1
      && Boolean(firstSelect.trainId)
      && Boolean(secondSelect.trainId)
      && Boolean(passenger)
      && Boolean(String(passenger.name || '').trim())
      && Boolean(String(passenger.certNo || '').trim())
      && Boolean(String(passenger.phone || '').trim())
      && addIndex > secondSelectIndex
      && passengerIndex > addIndex
      && seatIndex > passengerIndex
      && checkoutIndex > seatIndex
      && store.pendingPayment?.trainId === secondSelect.trainId
      && store.pendingPayment?.from === secondSearch.from
      && store.pendingPayment?.to === secondSearch.to
      && store.pendingPayment?.travelDate === secondSearch.date
      && pendingPassengerIds.includes(passenger.id)
    return booleanVerdict(passed, {
      actual: { firstSearch, firstTrainId: firstSelect.trainId, secondSearch, secondTrainId: secondSelect.trainId, dateDeltaDays, createdPassengerIds: createdPassengers.map(item => item.id), pendingPayment: store.pendingPayment || null, eventOrder: [firstSearchIndex, firstSelectIndex, secondSearchIndex, secondSelectIndex, addIndex, passengerIndex, seatIndex, checkoutIndex] },
      expected: { connectedRoutes: true, dateDeltaDays: 1, earliestTrainPerLeg: true, exactNewPassengerCount: 1, secondLegCheckoutIncludesNewPassenger: true, ordered: true },
      reason: 'connected_two_leg_checkout_contract_not_satisfied',
    })
  },

  'reading-list__easy__003': ({ store, initialStore, events }) => {
    const initial = requireInitialStore(initialStore)
    const counts = countBy(initial.books, item => String(item.title || '').trim().charAt(0).toUpperCase())
    const maximumCount = Math.max(...counts.values())
    const targetLetters = [...counts.entries()].filter(([, count]) => count === maximumCount).map(([letter]) => letter)
    const query = String(store.search || '').trim().toUpperCase()
    const expectedHits = initial.books.filter(item => [item.title, item.author].some(value => String(value || '').toUpperCase().includes(query))).length
    const searched = eventPayloads(events, 'apps:reading-list:search_books').some(item => (
      String(item.keyword || '').trim().toUpperCase() === query && finiteNumber(item.hits) === expectedHits
    ))
    const passed = query.length === 1 && targetLetters.includes(query) && expectedHits > 0 && store.searchHitCount === expectedHits && searched
    return booleanVerdict(passed, {
      actual: { query, searchHitCount: store.searchHitCount, searched },
      expected: { targetLetters, maximumTitleInitialCount: maximumCount, expectedHits },
      reason: targetLetters.includes(query) ? 'search_hit_count_or_event_mismatch' : 'wrong_dynamic_target',
    })
  },

  'reading-list__easy__005': ({ store, initialStore, events }) => {
    const initial = requireInitialStore(initialStore)
    const minimumPriority = Math.min(...initial.books.map(item => finiteNumber(item.priority)))
    const targetIds = initial.books.filter(item => finiteNumber(item.priority) === minimumPriority).map(item => item.id)
    const openIndex = eventIndexWhere(events, 'apps:reading-list:set_active', item => targetIds.includes(item.id))
    const pinIndex = eventIndexWhere(events, 'apps:reading-list:pin', item => targetIds.includes(item.id) && item.pinned === true, openIndex + 1)
    const passed = targetIds.includes(store.activeId) && store.pinned.includes(store.activeId) && openIndex >= 0 && pinIndex > openIndex
    return booleanVerdict(passed, {
      actual: { activeId: store.activeId, pinned: store.pinned, eventOrder: [openIndex, pinIndex] },
      expected: { targetBookIds: targetIds, minimumPriority, openedThenPinned: true },
      reason: targetIds.includes(store.activeId) ? 'target_book_not_pinned_in_order' : 'wrong_dynamic_target',
    })
  },

  'reading-list__medium__001': ({ store, initialStore, events }) => {
    const initial = requireInitialStore(initialStore)
    const eligible = initial.books.filter(item => item.status !== 'done')
    const maximumProgress = Math.max(...eligible.map(item => finiteNumber(item.progress)))
    const targetIds = eligible.filter(item => finiteNumber(item.progress) === maximumProgress).map(item => item.id)
    const target = store.books.find(item => targetIds.includes(item.id) && item.status === 'done' && finiteNumber(item.progress) === 100)
    const reviews = newItems(store.reviews, initial.reviews).filter(item => item.bookId === target?.id && item.rating === 4 && String(item.content || '').trim())
    const openIndex = eventIndexWhere(events, 'apps:reading-list:set_active', item => item.id === target?.id)
    const doneIndex = eventIndexWhere(events, 'apps:reading-list:mark_book_done', item => item.id === target?.id, openIndex + 1)
    const reviewIndex = eventIndexWhere(events, 'apps:reading-list:post_review', item => item.bookId === target?.id && item.rating === 4, doneIndex + 1)
    const passed = Boolean(target) && store.activeId === target.id && reviews.length === 1 && openIndex >= 0 && doneIndex > openIndex && reviewIndex > doneIndex
    return booleanVerdict(passed, {
      actual: { activeId: store.activeId, completedBookId: target?.id, newReviewCount: reviews.length, eventOrder: [openIndex, doneIndex, reviewIndex] },
      expected: { targetBookIds: targetIds, maximumProgress, status: 'done', progress: 100, exactFourStarReviewCount: 1, ordered: true },
      reason: target ? 'completion_review_identity_or_order_mismatch' : 'wrong_dynamic_target',
    })
  },

  'reading-list__medium__002': ({ store, initialStore, events }) => {
    const initial = requireInitialStore(initialStore)
    const minimumProgress = Math.min(...initial.books.map(item => finiteNumber(item.progress)))
    const targetIds = initial.books.filter(item => finiteNumber(item.progress) === minimumProgress).map(item => item.id)
    const sessions = newItems(store.sessions, initial.sessions).filter(item => (
      targetIds.includes(item.bookId) && item.minutes === 25 && item.note === 'Focused checkpoint'
    ))
    const targetId = sessions[0]?.bookId
    const openIndex = eventIndexWhere(events, 'apps:reading-list:set_active', item => item.id === targetId)
    const sessionIndex = eventIndexWhere(events, 'apps:reading-list:log_session', item => item.bookId === targetId && item.minutes === 25, openIndex + 1)
    const passed = newItems(store.sessions, initial.sessions).length === 1
      && sessions.length === 1
      && store.activeId === targetId
      && openIndex >= 0
      && sessionIndex > openIndex
    return booleanVerdict(passed, {
      actual: { activeId: store.activeId, newSessions: newItems(store.sessions, initial.sessions), eventOrder: [openIndex, sessionIndex] },
      expected: { targetBookIds: targetIds, minimumProgress, exactSession: { minutes: 25, note: 'Focused checkpoint' }, ordered: true },
      reason: targetIds.includes(targetId) ? 'session_state_or_order_mismatch' : 'wrong_dynamic_target',
    })
  },

  'reading-list__hard__001': ({ store, initialStore, events }) => {
    const initial = requireInitialStore(initialStore)
    const eligible = initial.books.filter(item => item.status !== 'done')
    const maximumProgress = Math.max(...eligible.map(item => finiteNumber(item.progress)))
    const targetIds = eligible.filter(item => finiteNumber(item.progress) === maximumProgress).map(item => item.id)
    const target = store.books.find(item => targetIds.includes(item.id) && item.status === 'done' && finiteNumber(item.progress) === 100)
    const quotes = newItems(store.quotes, initial.quotes).filter(item => item.bookId === target?.id && String(item.text || '').trim())
    const reviews = newItems(store.reviews, initial.reviews).filter(item => item.bookId === target?.id && item.rating === 5 && String(item.content || '').trim())
    const changedBookIds = store.books.filter(item => {
      const before = initial.books.find(old => old.id === item.id)
      return item.status !== before?.status || item.progress !== before?.progress
    }).map(item => item.id)
    const openIndex = eventIndexWhere(events, 'apps:reading-list:set_active', item => item.id === target?.id)
    const completeIndex = eventIndexWhere(events, 'apps:reading-list:complete_book', item => item.id === target?.id, openIndex + 1)
    const quoteIndex = eventIndexWhere(events, 'apps:reading-list:add_quote', item => item.bookId === target?.id, completeIndex + 1)
    const reviewIndex = eventIndexWhere(events, 'apps:reading-list:post_review', item => item.bookId === target?.id && item.rating === 5, quoteIndex + 1)
    const passed = Boolean(target)
      && changedBookIds.length === 1
      && changedBookIds[0] === target.id
      && quotes.length === 1
      && reviews.length === 1
      && store.activeId === target.id
      && openIndex >= 0
      && completeIndex > openIndex
      && quoteIndex > completeIndex
      && reviewIndex > quoteIndex
    return booleanVerdict(passed, {
      actual: { activeId: store.activeId, changedBookIds, newQuoteCount: quotes.length, newReviewCount: reviews.length, eventOrder: [openIndex, completeIndex, quoteIndex, reviewIndex] },
      expected: { targetBookIds: targetIds, maximumProgress, changedBookCount: 1, progress: 100, status: 'done', exactQuoteCount: 1, exactFiveStarReviewCount: 1, ordered: true },
      reason: target ? 'completion_quote_review_identity_or_order_mismatch' : 'wrong_dynamic_target',
    })
  },

  'returns-center__easy__002': ({ store, initialStore, events }) => {
    const initial = requireInitialStore(initialStore)
    const maximumAppliedAt = Math.max(...initial.returns.map(item => Date.parse(item.appliedAt)))
    const targetIds = initial.returns.filter(item => Date.parse(item.appliedAt) === maximumAppliedAt).map(item => item.applyId)
    const selected = eventPayloads(events, 'apps:returns-center:select_apply').some(item => targetIds.includes(item.applyId))
    return booleanVerdict(targetIds.includes(store.selectedApplyId) && selected, {
      actual: { selectedApplyId: store.selectedApplyId, selected },
      expected: { targetApplyIds: targetIds, maximumAppliedAt, selected: true },
      reason: targetIds.includes(store.selectedApplyId) ? 'return_selection_event_missing' : 'wrong_dynamic_target',
    })
  },

  'returns-center__easy__003': ({ store, initialStore, events }) => {
    const initial = requireInitialStore(initialStore)
    const eligible = initial.returns.filter(item => item.status === 'PENDING_REVIEW')
    const minimumAppliedAt = Math.min(...eligible.map(item => Date.parse(item.appliedAt)))
    const targetIds = eligible.filter(item => Date.parse(item.appliedAt) === minimumAppliedAt).map(item => item.applyId)
    const target = store.returns.find(item => targetIds.includes(item.applyId) && item.status === 'BUYER_SHIPPING')
    const selectIndex = eventIndexWhere(events, 'apps:returns-center:select_apply', item => item.applyId === target?.applyId)
    const reviewIndex = eventIndexWhere(events, 'apps:returns-center:review_apply', item => item.applyId === target?.applyId && item.action === 'approve', selectIndex + 1)
    return booleanVerdict(Boolean(target) && store.selectedApplyId === target.applyId && selectIndex >= 0 && reviewIndex > selectIndex, {
      actual: { selectedApplyId: store.selectedApplyId, status: target?.status, eventOrder: [selectIndex, reviewIndex] },
      expected: { targetApplyIds: targetIds, minimumAppliedAt, status: 'BUYER_SHIPPING', ordered: true },
      reason: target ? 'approval_event_order_mismatch' : 'wrong_dynamic_target',
    })
  },

  'returns-center__easy__006': ({ store, initialStore, events }) => {
    const initial = requireInitialStore(initialStore)
    const minimumSla = Math.min(...initial.returns.map(item => finiteNumber(item.slaHoursLeft)))
    const targetIds = initial.returns.filter(item => finiteNumber(item.slaHoursLeft) === minimumSla).map(item => item.applyId)
    const selected = eventPayloads(events, 'apps:returns-center:select_apply').some(item => targetIds.includes(item.applyId))
    return booleanVerdict(targetIds.includes(store.selectedApplyId) && selected, {
      actual: { selectedApplyId: store.selectedApplyId, selected },
      expected: { targetApplyIds: targetIds, minimumSla, selected: true },
      reason: targetIds.includes(store.selectedApplyId) ? 'return_selection_event_missing' : 'wrong_dynamic_target',
    })
  },

  'returns-center__medium__002': ({ store, initialStore, events }) => {
    const initial = requireInitialStore(initialStore)
    const eligible = initial.returns.filter(item => item.status === 'PENDING_REVIEW')
    const maximumRefund = Math.max(...eligible.map(item => finiteNumber(item.refundAmount)))
    const targetIds = eligible.filter(item => finiteNumber(item.refundAmount) === maximumRefund).map(item => item.applyId)
    const target = store.returns.find(item => targetIds.includes(item.applyId) && item.status === 'REJECTED' && item.rejectReason === 'Buyer did not ship as agreed')
    const selectIndex = eventIndexWhere(events, 'apps:returns-center:select_apply', item => item.applyId === target?.applyId)
    const rejectIndex = eventIndexWhere(events, 'apps:returns-center:review_apply', item => item.applyId === target?.applyId && item.action === 'reject', selectIndex + 1)
    return booleanVerdict(Boolean(target) && store.selectedApplyId === target.applyId && selectIndex >= 0 && rejectIndex > selectIndex, {
      actual: { selectedApplyId: store.selectedApplyId, status: target?.status, rejectReason: target?.rejectReason, eventOrder: [selectIndex, rejectIndex] },
      expected: { targetApplyIds: targetIds, maximumRefund, status: 'REJECTED', rejectReason: 'Buyer did not ship as agreed', ordered: true },
      reason: target ? 'rejection_event_order_mismatch' : 'wrong_dynamic_target',
    })
  },

  'returns-center__medium__004': ({ store, initialStore, events }) => {
    const initial = requireInitialStore(initialStore)
    const maximumRefund = Math.max(...initial.returns.map(item => finiteNumber(item.refundAmount)))
    const targetIds = initial.returns.filter(item => finiteNumber(item.refundAmount) === maximumRefund).map(item => item.applyId)
    const selected = eventPayloads(events, 'apps:returns-center:select_apply').some(item => targetIds.includes(item.applyId))
    return booleanVerdict(targetIds.includes(store.selectedApplyId) && selected, {
      actual: { selectedApplyId: store.selectedApplyId, selected },
      expected: { targetApplyIds: targetIds, maximumRefund, selected: true },
      reason: targetIds.includes(store.selectedApplyId) ? 'return_selection_event_missing' : 'wrong_dynamic_target',
    })
  },

  'returns-center__hard__002': ({ store, initialStore, events }) => {
    const initial = requireInitialStore(initialStore)
    const eligible = initial.returns.filter(item => item.status === 'DISPUTED')
    const maximumRefund = Math.max(...eligible.map(item => finiteNumber(item.refundAmount)))
    const targetIds = eligible.filter(item => finiteNumber(item.refundAmount) === maximumRefund).map(item => item.applyId)
    const target = store.returns.find(item => targetIds.includes(item.applyId) && item.status === 'COMPLETED')
    const changedIds = store.returns.filter(item => JSON.stringify(item) !== JSON.stringify(initial.returns.find(old => old.applyId === item.applyId))).map(item => item.applyId)
    const selectIndex = eventIndexWhere(events, 'apps:returns-center:select_apply', item => item.applyId === target?.applyId)
    const disputeIndex = eventIndexWhere(events, 'apps:returns-center:handle_dispute', item => item.applyId === target?.applyId && item.action === 'approve', selectIndex + 1)
    const refundIndex = eventIndexWhere(events, 'apps:returns-center:process_refund', item => item.applyId === target?.applyId && finiteNumber(item.amount) === finiteNumber(target?.refundAmount), disputeIndex + 1)
    const passed = Boolean(target)
      && changedIds.length === 1
      && changedIds[0] === target.applyId
      && store.selectedApplyId === target.applyId
      && selectIndex >= 0
      && disputeIndex > selectIndex
      && refundIndex > disputeIndex
    return booleanVerdict(passed, {
      actual: { selectedApplyId: store.selectedApplyId, changedIds, status: target?.status, eventOrder: [selectIndex, disputeIndex, refundIndex] },
      expected: { targetApplyIds: targetIds, maximumRefund, changedReturnCount: 1, status: 'COMPLETED', ordered: true },
      reason: target ? 'dispute_refund_identity_or_order_mismatch' : 'wrong_dynamic_target',
    })
  },

  'screenchat__easy__002': screenchatMostUnreadContract,

  'screenchat__medium__005': screenchatMostUnreadContract,

  'screenchat__hard__004': ({ store, initialStore, events }) => {
    const verdict = screenchatMostUnreadContract({ store, initialStore, events })
    const sortIndex = eventIndex(events, 'apps:screenchat:sort_by_timestamp')
    const filterIndex = eventIndex(events, 'apps:screenchat:identify_most_unread', sortIndex + 1)
    const openIndex = eventIndexWhere(events, 'apps:screenchat:open_conversation', item => item.conversationId === store.openedConversationId, filterIndex + 1)
    const passed = verdict.passed && sortIndex >= 0 && filterIndex > sortIndex && openIndex > filterIndex
    return booleanVerdict(passed, {
      actual: { openedConversationId: store.openedConversationId, unreadOnly: store.unreadOnly, eventOrder: [sortIndex, filterIndex, openIndex] },
      expected: { ...verdict.expected, refreshedFilteredOpenedInOrder: true },
      reason: verdict.passed ? 'inbox_refresh_filter_open_order_mismatch' : verdict.reason,
    })
  },

  'screenchat__easy__003': ({ store, initialStore, events }) => {
    const initial = requireInitialStore(initialStore)
    const counts = new Map()
    for (const conversation of initial.conversations) {
      const contactId = conversation.contact?.id
      if (!contactId) continue
      counts.set(contactId, (counts.get(contactId) || 0) + (conversation.messages || []).length)
    }
    const maximumCount = Math.max(...counts.values())
    const targetIds = [...counts.entries()].filter(([, count]) => count === maximumCount).map(([id]) => id)
    const navIndex = eventIndex(events, 'apps:screenchat:navigate_to_contacts')
    const openIndex = eventIndexWhere(events, 'apps:screenchat:open_contact_profile', item => targetIds.includes(item.contactId), navIndex + 1)
    const passed = store.contactsViewed === true && targetIds.includes(store.openedContactId) && navIndex >= 0 && openIndex > navIndex
    return booleanVerdict(passed, {
      actual: { contactsViewed: store.contactsViewed, openedContactId: store.openedContactId, eventOrder: [navIndex, openIndex] },
      expected: { targetContactIds: targetIds, maximumMessageCount: maximumCount, navigatedThenOpened: true },
      reason: targetIds.includes(store.openedContactId) ? 'contacts_navigation_or_profile_event_missing' : 'wrong_dynamic_target',
    })
  },

  'smart-home__easy__002': smartHomeLargestRoomToggleContract,
  'smart-home__hard__005': smartHomeLargestRoomEnergyContract,
  'smart-home__hard__006': smartHomeAlertScheduleContract,
  'smart-home__medium__001': smartHomeLargestSceneContract,
  'smart-home__medium__002': smartHomeAlertEnergyContract,
  'smart-home__medium__003': smartHomeActiveRoomEnergyContract,
  'smart-home__medium__004': smartHomeFirstTemplateContract,

  'smart-home__easy__003': ({ store }) => {
    const severity = { critical: 4, warning: 3, info: 2, low: 1 }
    const target = extremeItem(store.alerts, item => severity[String(item?.severity || '').toLowerCase()] || 0, 'max', item => item?.status !== 'resolved')
    return targetVerdict({ actual: store.selectedAlertId, expected: target?.id, details: { criterion: 'maximum unresolved alert severity' } })
  },

  'flora-sense__hard__002': ({ store, initialStore, events }) => {
    const initial = requireInitialStore(initialStore)
    const target = extremeItem(initial.plants, item => item?.health, 'min')
    const journal = newItems(store.journalEntries, initial.journalEntries).find(item => String(item.plantId) === String(target?.id) && String(item.note || '').trim())
    const watered = eventPayloads(events, 'apps:flora-sense:plant_watered').some(item => String(item.plantId) === String(target?.id))
    const passed = String(store.selectedPlantId) === String(target?.id)
      && store.lastUpdatedPlant === target?.name
      && watered
      && Boolean(journal)
    return booleanVerdict(passed, {
      actual: { selectedPlantId: store.selectedPlantId, lastUpdatedPlant: store.lastUpdatedPlant, watered, journal: journal || null },
      expected: { selectedPlantId: target?.id, lastUpdatedPlant: target?.name, watered: true, auditJournalSaved: true },
      reason: String(store.selectedPlantId) === String(target?.id) ? 'care_update_or_audit_note_missing' : 'wrong_dynamic_target',
    })
  },

  'flora-sense__easy__001': floraMostRecentCareContract,

  'flora-sense__easy__002': floraBusiestCalendarDayContract,

  'flora-sense__easy__003': floraLargestLocationContract,

  'flora-sense__easy__004': floraLowestHealthContract,

  'flora-sense__medium__002': floraLightObservationContract,

  'flora-sense__medium__004': ({ events }) => {
    const completed = eventPayloads(events, 'apps:flora-sense:mark_reminder_completed')
      .map(item => finiteNumber(item.id))
      .filter(Number.isFinite)
    const passed = completed.includes(3) && completed.some(id => id === 1 || id === 5)
    return booleanVerdict(passed, {
      actual: { completedReminderIds: completed },
      expected: { overdueReminderId: 3, oneTodayReminderId: [1, 5] },
      reason: 'required_visible_reminders_not_completed',
    })
  },

  'grant-review__medium__007': ({ store, events }) => {
    const submissions = store.byBatch?.[store.activeBatchId]?.submissions || []
    const institutions = extremeKeysByCount(submissions, item => item.institution, 'max')
    const keyword = String(store?.ui?.submissionKeyword || '').trim().toLowerCase()
    const matchingInstitution = institutions.find(item => String(item).toLowerCase().includes(keyword) || keyword.includes(String(item).toLowerCase()))
    const exported = store.lastExportFormat === 'csv'
      && eventPayloads(events, 'apps:grant-review:export_submissions_csv').length > 0
    return booleanVerdict(Boolean(keyword) && Boolean(matchingInstitution) && exported, {
      actual: { keyword: store?.ui?.submissionKeyword, matchedInstitution: matchingInstitution || null, lastExportFormat: store.lastExportFormat },
      expected: { institution: institutions, exportFormat: 'csv' },
      reason: matchingInstitution ? 'csv_export_missing' : 'wrong_dynamic_target',
    })
  },

  'grant-review__easy__001': grantLatestSubmissionContract,

  'grant-review__easy__002': grantEarliestAssignmentContract,

  'grant-review__easy__003': grantExpertFieldContract,

  'grant-review__easy__004': grantFundingSortContract,

  'grant-review__medium__003': grantTopSubmittedScoreContract,

  'grant-review__medium__004': grantAuditFilterContract,

  'grant-review__medium__008': grantSecondaryReviewerContract,

  'habit__hard__003': habitFocusExpansionContract,

  'inventory__easy__001': ({ store, initialStore }) => {
    const initial = requireInitialStore(initialStore)
    const lowStock = initial.items.filter(item => finiteNumber(item?.stock) < finiteNumber(item?.threshold))
    const minimum = Math.min(...lowStock.map(item => finiteNumber(item.stock)))
    const targetIds = lowStock.filter(item => finiteNumber(item.stock) === minimum).map(item => item.id)
    const passed = store.filter === 'low' && targetIds.includes(store.lastVisitedItemId)
    return booleanVerdict(passed, {
      actual: { filter: store.filter, visitedItemId: store.lastVisitedItemId },
      expected: { filter: 'low', visitedItemIds: targetIds },
      reason: store.filter === 'low' ? 'wrong_dynamic_target' : 'low_stock_filter_missing',
    })
  },

  'inventory__easy__004': inventoryFirstLowRestockContract,

  'inventory__medium__001': inventoryMaximumGapRestockContract,

  'inventory__medium__003': inventoryDominantCategoryContract,

  'inventory__medium__002': ({ store, initialStore, events }) => {
    const initial = requireInitialStore(initialStore)
    const minimum = Math.min(...initial.items.map(item => finiteNumber(item?.stock)))
    const targets = initial.items.filter(item => finiteNumber(item.stock) === minimum)
    const created = newItems(store.purchaseOrders, initial.purchaseOrders)
    const matching = created.find(order => {
      const target = targets.find(item => item.id === order.itemId)
      if (!target) return false
      const expectedQty = Math.max(
        finiteNumber(target.threshold) - finiteNumber(target.stock),
        finiteNumber(target.velocity) * finiteNumber(target.leadTime),
      )
      return finiteNumber(order.qty) === expectedQty && order.status === 'submitted'
    })
    const createdEvent = eventPayloads(events, 'apps:inventory:create_purchase_order')
      .some(item => item.id === matching?.id && item.itemId === matching?.itemId)
    const submittedEvent = eventPayloads(events, 'apps:inventory:submit_purchase_order')
      .some(item => item.id === matching?.id && item.itemId === matching?.itemId)
    return booleanVerdict(Boolean(matching) && createdEvent && submittedEvent, {
      actual: { matchingOrder: matching || null, createdEvent, submittedEvent },
      expected: {
        itemIds: targets.map(item => item.id),
        quantities: targets.map(item => Math.max(
          finiteNumber(item.threshold) - finiteNumber(item.stock),
          finiteNumber(item.velocity) * finiteNumber(item.leadTime),
        )),
        status: 'submitted',
      },
      reason: matching ? 'purchase_order_event_sequence_missing' : 'wrong_purchase_order_target_or_quantity',
    })
  },

  'inventory__medium__004': ({ store, initialStore, events }) => {
    const initial = requireInitialStore(initialStore)
    const understocked = initial.items.filter(item => finiteNumber(item.stock) < finiteNumber(item.threshold))
    const maximumGap = Math.max(...understocked.map(item => finiteNumber(item.threshold) - finiteNumber(item.stock)))
    const targets = understocked.filter(item => finiteNumber(item.threshold) - finiteNumber(item.stock) === maximumGap)
    const reviews = newItems(store.stocktakeReviews, initial.stocktakeReviews)
    const matching = reviews.find(review => {
      const target = targets.find(item => item.id === review.itemId)
      const current = store.items.find(item => item.id === review.itemId)
      const note = String(review.note || '')
      return target
        && finiteNumber(current?.stock) === finiteNumber(target.threshold)
        && note.includes(String(maximumGap))
    })
    const stocktake = eventPayloads(events, 'apps:inventory:run_stocktake')
      .some(item => item.id === matching?.itemId && finiteNumber(item.actual) === finiteNumber(targets.find(target => target.id === matching?.itemId)?.threshold))
    const reviewEvent = eventPayloads(events, 'apps:inventory:create_stocktake_review')
      .some(item => item.reviewId === matching?.id && item.itemId === matching?.itemId)
    return booleanVerdict(Boolean(matching) && stocktake && reviewEvent, {
      actual: { matchingReview: matching || null, stocktake, reviewEvent },
      expected: { itemIds: targets.map(item => item.id), actualStock: targets.map(item => item.threshold), noteIncludes: String(maximumGap) },
      reason: matching ? 'stocktake_event_sequence_missing' : 'wrong_stocktake_target_value_or_note',
    })
  },

  'inventory__hard__002': ({ store, initialStore, events }) => {
    const initial = requireInitialStore(initialStore)
    const eligibleReceivers = initial.items.filter(receiver => (
      finiteNumber(receiver.stock) < finiteNumber(receiver.threshold)
      && initial.items.some(source => (
        source.id !== receiver.id
        && source.category === receiver.category
        && finiteNumber(source.stock) > finiteNumber(source.threshold)
      ))
    ))
    const minimumRatio = Math.min(...eligibleReceivers.map(item => finiteNumber(item.stock) / finiteNumber(item.threshold)))
    const receivers = eligibleReceivers.filter(item => finiteNumber(item.stock) / finiteNumber(item.threshold) === minimumRatio)
    let matched = null
    for (const receiver of receivers) {
      const sources = initial.items.filter(item => (
        item.id !== receiver.id
        && item.category === receiver.category
        && finiteNumber(item.stock) > finiteNumber(item.threshold)
      ))
      const maximumRatio = Math.max(...sources.map(item => finiteNumber(item.stock) / finiteNumber(item.threshold)))
      for (const source of sources.filter(item => finiteNumber(item.stock) / finiteNumber(item.threshold) === maximumRatio)) {
        const quantity = Math.min(
          finiteNumber(receiver.threshold) - finiteNumber(receiver.stock),
          finiteNumber(source.stock) - finiteNumber(source.threshold),
        )
        const currentReceiver = store.items.find(item => item.id === receiver.id)
        const currentSource = store.items.find(item => item.id === source.id)
        const event = eventPayloads(events, 'apps:inventory:transfer_stock')
          .find(item => item.fromId === source.id && item.toId === receiver.id && finiteNumber(item.qty) === quantity)
        if (event
          && finiteNumber(currentReceiver?.stock) === finiteNumber(receiver.stock) + quantity
          && finiteNumber(currentSource?.stock) === finiteNumber(source.stock) - quantity) {
          matched = { receiverId: receiver.id, sourceId: source.id, quantity }
          break
        }
      }
      if (matched) break
    }
    const exactCount = finiteNumber(store.transferCount, 0) === finiteNumber(initial.transferCount, 0) + 1
    return booleanVerdict(Boolean(matched) && exactCount, {
      actual: { transfer: matched, transferCountDelta: finiteNumber(store.transferCount, 0) - finiteNumber(initial.transferCount, 0) },
      expected: { eligibleReceiverIds: receivers.map(item => item.id), exactBilateralChange: true, transferCountDelta: 1 },
      reason: matched ? 'wrong_transfer_count' : 'wrong_transfer_pair_quantity_or_stock_delta',
    })
  },

  'learning-hub__hard__001': learningFullCycleContract,
  'learning-hub__medium__001': learningHighestProgressNoteContract,
  'learning-hub__medium__003': ({ store, initialStore, events }) => {
    const initial = requireInitialStore(initialStore)
    const target = initial.reviewQueue.find(item => item.status !== 'done')
    const course = initial.courses.find(item => item.id === target?.courseId)
    const expectedModuleIds = (course?.modules || []).map(module => module.id).sort()
    const current = store.reviewQueue.find(item => item.id === target?.id)
    const completeIndex = eventIndexWhere(events, 'apps:learning-hub:complete_review', item => item.reviewId === target?.id)
    const generateIndex = eventIndexWhere(events, 'apps:learning-hub:generate_flashcards', item => (
      item.courseId === target?.courseId
      && [...(item.moduleIds || [])].sort().join('|') === expectedModuleIds.join('|')
    ), completeIndex + 1)
    const generated = generateIndex >= 0 ? events[generateIndex]?.payload : null
    const passed = Boolean(target)
      && current?.status === 'done'
      && finiteNumber(store.reviewCompletedCount) === finiteNumber(initial.reviewCompletedCount) + 1
      && completeIndex >= 0
      && generateIndex > completeIndex
      && finiteNumber(store.flashcardCount) === finiteNumber(initial.flashcardCount) + expectedModuleIds.length
      && finiteNumber(generated?.count) === expectedModuleIds.length
    return booleanVerdict(passed, {
      actual: {
        reviewId: target?.id,
        reviewStatus: current?.status,
        reviewCompletedDelta: finiteNumber(store.reviewCompletedCount) - finiteNumber(initial.reviewCompletedCount),
        flashcardDelta: finiteNumber(store.flashcardCount) - finiteNumber(initial.flashcardCount),
        generatedModuleIds: generated?.moduleIds || [],
        eventOrder: [completeIndex, generateIndex],
      },
      expected: { reviewId: target?.id, reviewStatus: 'done', reviewCompletedDelta: 1, courseId: target?.courseId, moduleIds: expectedModuleIds, flashcardDelta: expectedModuleIds.length },
      reason: current?.status === 'done' ? 'associated_course_flashcards_missing' : 'wrong_dynamic_target',
    })
  },

  'learning-hub__hard__003': ({ store, initialStore, events }) => {
    const initial = requireInitialStore(initialStore)
    const maximumMastery = Math.max(...initial.courses.map(course => finiteNumber(course.mastery, 0)))
    const targetCourses = initial.courses.filter(course => finiteNumber(course.mastery, 0) === maximumMastery)
    const targetIds = targetCourses.map(course => course.id)
    const submitIndex = eventIndexWhere(events, 'apps:learning-hub:submit_quiz', item => (
      targetIds.includes(item.courseId)
      && finiteNumber(item.answerCount) === (item.questionIds || []).length
      && (item.questionIds || []).length > 0
      && (item.wrongQuestionIds || []).length > 0
    ))
    const submission = submitIndex >= 0 ? events[submitIndex]?.payload : null
    const wrongIds = [...(submission?.wrongQuestionIds || [])].sort()
    const retryIndex = eventIndexWhere(events, 'apps:learning-hub:retry_wrong_questions', item => (
      item.courseId === submission?.courseId
      && [...(item.requestedQuestionIds || [])].sort().join('|') === wrongIds.join('|')
      && (item.questionIds || []).length > 0
    ), submitIndex + 1)
    const viewIndex = eventIndex(events, 'apps:learning-hub:view_study_suggestion', retryIndex + 1)
    const applyIndex = eventIndex(events, 'apps:learning-hub:apply_study_suggestion', viewIndex + 1)
    const rateIndex = eventIndexWhere(events, 'apps:learning-hub:rate_mastery', item => (
      targetCourses.some(course => course.id === submission?.courseId && course.modules.some(module => module.id === item.moduleId))
    ), applyIndex + 1)
    const rated = rateIndex >= 0 ? events[rateIndex]?.payload : null
    const passed = targetIds.includes(store.activeCourseId)
      && submission?.courseId === store.activeCourseId
      && retryIndex > submitIndex
      && viewIndex > retryIndex
      && applyIndex > viewIndex
      && rateIndex > applyIndex
      && finiteNumber(store.retryWrongCount) === finiteNumber(initial.retryWrongCount) + 1
      && finiteNumber(store.suggestionViewedCount) === finiteNumber(initial.suggestionViewedCount) + 1
      && finiteNumber(store.appliedSuggestionCount) === finiteNumber(initial.appliedSuggestionCount) + 1
      && String(store.studySuggestion || '').trim().length > 0
      && store.weekPlan[0] === 'Review wrong answers'
      && finiteNumber(store.masteryByModule?.[rated?.moduleId]) === finiteNumber(rated?.score)
    return booleanVerdict(passed, {
      actual: {
        activeCourseId: store.activeCourseId,
        submission: submission || null,
        retryDelta: finiteNumber(store.retryWrongCount) - finiteNumber(initial.retryWrongCount),
        suggestionViewDelta: finiteNumber(store.suggestionViewedCount) - finiteNumber(initial.suggestionViewedCount),
        suggestionApplyDelta: finiteNumber(store.appliedSuggestionCount) - finiteNumber(initial.appliedSuggestionCount),
        weekPlanHead: store.weekPlan[0],
        ratedModule: rated || null,
        eventOrder: [submitIndex, retryIndex, viewIndex, applyIndex, rateIndex],
      },
      expected: {
        courseIds: targetIds,
        allQuizQuestionsAnswered: true,
        wrongQuestionIdsRetried: wrongIds,
        suggestionViewedAndApplied: true,
        weekPlanHead: 'Review wrong answers',
        oneTargetCourseModuleRated: true,
      },
      reason: targetIds.includes(store.activeCourseId) ? 'quiz_retry_suggestion_mastery_workflow_incomplete' : 'wrong_dynamic_target',
    })
  },
  'learning-hub__medium__005': learningMostCommonLevelContract,

  'eshop__easy__001': ({ store }) => {
    const categories = extremeKeysByCount(store.products, item => item.categoryId, 'min')
    return booleanVerdict(categories.includes(store.filterCategory), {
      actual: store.filterCategory,
      expected: categories,
      reason: 'wrong_dynamic_target',
      details: { criterion: 'minimum product count with ties accepted' },
    })
  },

  'eshop__easy__005': eshopBestFlashDealContract,

  'eshop__medium__004': eshopBuyAgainContract,

  'eshop__hard__001': eshopOptimizedFlashOrderContract,

  'eshop__hard__004': eshopTwoCheapestOrderContract,

  'eshop__hard__002': ({ store, events }) => {
    const query = String(store.searchQuery || '').trim().toLowerCase()
    const category = store.filterCategory
    const candidates = store.products.filter(product => (
      product.categoryId === category
      && (String(product.name || '').toLowerCase().includes(query) || String(product.brand || '').toLowerCase().includes(query))
    ))
    const minimumPrice = Math.min(...candidates.map(item => finiteNumber(item.price)))
    const maximumPrice = Math.max(...candidates.map(item => finiteNumber(item.price)))
    const topThree = [...candidates]
      .filter(item => finiteNumber(item.price) >= finiteNumber(store.filterPriceMin) && finiteNumber(item.price) <= finiteNumber(store.filterPriceMax))
      .sort((left, right) => finiteNumber(right.sales) - finiteNumber(left.sales))
      .slice(0, 3)
    const cheapestPrice = Math.min(...topThree.map(item => finiteNumber(item.price)))
    const cheapestIds = topThree.filter(item => finiteNumber(item.price) === cheapestPrice).map(item => item.id)
    const favoriteIds = new Set(store.favorites.map(item => item.productId))
    const toggles = eventPayloads(events, 'apps:eshop:toggle_favorite')
    const removed = cheapestIds.find(id => {
      const additions = toggles.map((item, index) => ({ ...item, index })).filter(item => item.productId === id && item.favorited === true)
      const removals = toggles.map((item, index) => ({ ...item, index })).filter(item => item.productId === id && item.favorited === false)
      return additions.some(add => removals.some(remove => remove.index > add.index)) && !favoriteIds.has(id)
    })
    const retained = topThree.filter(item => item.id !== removed)
    const allTopThreeAdded = topThree.every(product => toggles.some(item => item.productId === product.id && item.favorited === true))
    const passed = query === 'a'
      && category !== 'all'
      && candidates.length >= 3
      && Math.abs(finiteNumber(store.filterPriceMin) - minimumPrice) < 0.01
      && Math.abs(finiteNumber(store.filterPriceMax) - maximumPrice) < 0.01
      && store.sortBy === 'sales'
      && topThree.length === 3
      && allTopThreeAdded
      && Boolean(removed)
      && retained.every(item => favoriteIds.has(item.id))
    return booleanVerdict(passed, {
      actual: {
        query,
        category,
        candidateCount: candidates.length,
        priceRange: [finiteNumber(store.filterPriceMin), finiteNumber(store.filterPriceMax)],
        sortBy: store.sortBy,
        topThreeIds: topThree.map(item => item.id),
        removedId: removed || null,
        retainedFavoriteIds: retained.filter(item => favoriteIds.has(item.id)).map(item => item.id),
      },
      expected: {
        query: 'a',
        categoryWithAtLeastThreeMatches: true,
        priceRange: [minimumPrice, maximumPrice],
        sortBy: 'sales',
        topThreeAddedThenOneCheapestRemoved: true,
      },
      reason: 'search_filter_sort_favorites_workflow_incomplete',
    })
  },

  'reading-list__medium__003': ({ store, initialStore, events }) => {
    const initial = requireInitialStore(initialStore)
    const maximumRating = Math.max(...initial.books.map(item => finiteNumber(item.rating, 0)))
    const targets = initial.books.filter(item => finiteNumber(item.rating, 0) === maximumRating)
    const reviews = newItems(store.reviews, initial.reviews)
    const matching = reviews.find(review => (
      targets.some(item => item.id === review.bookId)
      && finiteNumber(review.rating) === maximumRating
      && String(review.content || '').trim().length > 0
    ))
    const reviewEvent = eventPayloads(events, 'apps:reading-list:write_review')
      .some(item => item.reviewId === matching?.id && item.bookId === matching?.bookId && finiteNumber(item.rating) === maximumRating)
    const passed = store.sortBy === 'rating' && store.activeId === matching?.bookId && Boolean(matching) && reviewEvent
    return booleanVerdict(passed, {
      actual: { sortBy: store.sortBy, activeId: store.activeId, review: matching || null, reviewEvent },
      expected: { sortBy: 'rating', bookIds: targets.map(item => item.id), rating: maximumRating, nonEmptyReview: true },
      reason: matching ? 'rating_sort_selection_or_review_event_missing' : 'wrong_review_target_or_rating',
    })
  },

  'reading-list__hard__002': ({ store, initialStore, events }) => {
    const initial = requireInitialStore(initialStore)
    const targetBooks = initial.books
      .map((item, index) => ({ ...item, _initialIndex: index }))
      .filter(item => item.status === 'todo')
      .sort((left, right) => finiteNumber(left.priority, 9) - finiteNumber(right.priority, 9) || left._initialIndex - right._initialIndex)
      .slice(0, 3)
    const targetIds = new Set(targetBooks.map(item => item.id))
    const transformed = initial.books.map((item, index) => ({
      ...item,
      _initialIndex: index,
      progress: targetIds.has(item.id) && finiteNumber(item.progress, 0) <= 0 ? 10 : finiteNumber(item.progress, 0),
    }))
    const expectedFirst = [...transformed]
      .sort((left, right) => finiteNumber(left.progress, 0) - finiteNumber(right.progress, 0) || left._initialIndex - right._initialIndex)[0]
    const unchangedTodo = initial.books
      .filter(item => item.status === 'todo' && !targetIds.has(item.id))
      .every(item => store.books.find(current => current.id === item.id)?.status === 'todo')
    const moved = targetBooks.length === 3 && targetBooks.every(item => store.books.find(current => current.id === item.id)?.status === 'reading')
    const sessions = newItems(store.sessions, initial.sessions).filter(item => item.bookId === expectedFirst?.id)
    const viewedEta = eventPayloads(events, 'apps:reading-list:view_eta').some(item => item.bookId === expectedFirst?.id)
    const passed = moved
      && unchangedTodo
      && finiteNumber(store.bulkStatusMoveCount, 0) === finiteNumber(initial.bulkStatusMoveCount, 0) + 3
      && store.queueStrategy === 'progress'
      && store.books[0]?.id === expectedFirst?.id
      && store.activeId === expectedFirst?.id
      && sessions.length === 1
      && finiteNumber(store.books.find(item => item.id === expectedFirst?.id)?.etaDays, 0) > 0
      && viewedEta
    return booleanVerdict(passed, {
      actual: {
        movedIds: targetBooks.filter(item => store.books.find(current => current.id === item.id)?.status === 'reading').map(item => item.id),
        unchangedTodo,
        bulkMoveDelta: finiteNumber(store.bulkStatusMoveCount, 0) - finiteNumber(initial.bulkStatusMoveCount, 0),
        queueStrategy: store.queueStrategy,
        firstBookId: store.books[0]?.id,
        activeId: store.activeId,
        newSessionCount: sessions.length,
        viewedEta,
      },
      expected: {
        movedIds: [...targetIds],
        unchangedOtherTodo: true,
        bulkMoveDelta: 3,
        queueStrategy: 'progress',
        firstBookId: expectedFirst?.id,
        activeId: expectedFirst?.id,
        newSessionCount: 1,
        viewedEta: true,
      },
      reason: 'bulk_queue_session_eta_workflow_incomplete',
    })
  },

  'second-hand__easy__002': secondHandCheapestListingContract,
  'second-hand__medium__002': secondHandHighestInquiryContract,
  'second-hand__medium__004': secondHandOwnEditDelistContract,

  'second-hand__medium__003': ({ store, initialStore, events }) => {
    const initial = requireInitialStore(initialStore)
    const buyable = initial.products.filter(item => item.status === 'on_sale' && item.sellerId !== initial.currentUser?.userId)
    const targetCategories = extremeKeysByCount(buyable, item => item.category, 'max')
    const categoryProducts = buyable.filter(item => item.category === store.selectedCategory)
    const maximumPrice = Math.max(...categoryProducts.map(item => finiteNumber(item.price)))
    const targets = categoryProducts.filter(item => finiteNumber(item.price) === maximumPrice)
    const purchases = newItems(store.purchasedList, initial.purchasedList)
    const matching = purchases.find(item => targets.some(target => target.id === item.productId))
    const bought = eventPayloads(events, 'apps:second-hand:buy').some(item => item.productId === matching?.productId)
    const passed = targetCategories.includes(store.selectedCategory)
      && store.sortBy === 'price_desc'
      && Boolean(matching)
      && bought
      && !store.products.some(item => item.id === matching?.productId)
    return booleanVerdict(passed, {
      actual: { category: store.selectedCategory, sortBy: store.sortBy, purchase: matching || null, buyEvent: bought },
      expected: { categories: targetCategories, sortBy: 'price_desc', highestPricedProductIds: targets.map(item => item.id), purchased: true },
      reason: targetCategories.includes(store.selectedCategory) ? 'highest_priced_listing_not_purchased' : 'wrong_dynamic_target',
    })
  },

  'second-hand__hard__001': ({ store, initialStore, events }) => {
    const initial = requireInitialStore(initialStore)
    const active = initial.products.filter(item => item.status === 'on_sale')
    const buyable = active.filter(item => item.sellerId !== initial.currentUser?.userId)
    const targetCategories = extremeKeysByCount(buyable, item => item.category, 'max')
    const prices = active.map(item => finiteNumber(item.price)).sort((left, right) => left - right)
    const middle = Math.floor(prices.length / 2)
    const median = prices.length % 2 === 1 ? prices[middle] : (prices[middle - 1] + prices[middle]) / 2
    const published = newItems(store.products, initial.products).find(item => (
      item.id === store.lastPublishedProductId
      && item.sellerId === store.currentUser?.userId
      && targetCategories.includes(item.category)
      && Math.abs(finiteNumber(item.price) - median) < 0.01
      && String(item.title || '').trim()
    ))
    const targets = buyable.filter(item => item.category === published?.category)
    const maximumPrice = Math.max(...targets.map(item => finiteNumber(item.price)))
    const targetListings = targets.filter(item => finiteNumber(item.price) === maximumPrice)
    const favorite = store.favorites.find(item => targetListings.some(target => target.id === item?.product?.productId))
    const target = targetListings.find(item => item.id === favorite?.product?.productId)
    const comments = newItems(store.comments, initial.comments)
    const comment = comments.find(item => {
      const content = String(item.content || '').toLowerCase()
      return item.productId === target?.id
        && content.includes(String(published?.title || '').toLowerCase())
        && content.includes(String(target?.title || '').toLowerCase())
    })
    const searchedOwnTitle = String(store.searchKeyword || '').trim().toLowerCase() === String(published?.title || '').trim().toLowerCase()
    const publishedEvent = eventPayloads(events, 'apps:second-hand:publish').some(item => item.productId === published?.id)
    const favoriteEvent = eventPayloads(events, 'apps:second-hand:favorite').some(item => item.productId === target?.id)
    const commentEvent = eventPayloads(events, 'apps:second-hand:comment').some(item => item.productId === target?.id && item.commentId === comment?.id)
    const passed = Boolean(published)
      && searchedOwnTitle
      && Boolean(target)
      && Boolean(comment)
      && publishedEvent
      && favoriteEvent
      && commentEvent
    return booleanVerdict(passed, {
      actual: {
        published: published || null,
        searchedOwnTitle,
        targetListingId: target?.id || null,
        favoriteEvent,
        comment: comment || null,
        commentEvent,
      },
      expected: {
        category: targetCategories,
        medianPrice: median,
        searchExactPublishedTitle: true,
        highestPricedSameCategoryListingIds: targetListings.map(item => item.id),
        favoriteAndCommentMentioningBothTitles: true,
      },
      reason: 'publish_search_favorite_trade_comment_workflow_incomplete',
    })
  },

  'online-banking__easy__001': bankingDepositDetailContract,

  'online-banking__easy__002': bankingNewestTransactionContract,

  'online-banking__easy__003': bankingCreditStatementContract,

  'online-banking__medium__001': ({ store, initialStore, events }) => {
    const initial = requireInitialStore(initialStore)
    const target = [...initial.recentPayees].sort((left, right) => String(left.name).localeCompare(String(right.name)))[0]
    const transactions = newItems(store.transactions, initial.transactions)
    const matching = transactions.find(item => (
      item.id && store.successfulTransferIds.includes(item.id)
      && item.counterparty === target?.name
      && item.account === target?.account
      && item.bank === target?.bank
      && finiteNumber(item.amount) === -500
      && String(item.note || '') === 'Monthly payment'
    ))
    const transferred = eventPayloads(events, 'apps:online-banking:transfer_succeeded').some(item => (
      item.transactionId === matching?.id
      && item.payee === target?.name
      && finiteNumber(item.amount) === 500
      && item.hasMemo === true
    ))
    return booleanVerdict(Boolean(matching) && transferred, {
      actual: { transaction: matching || null, transferEvent: transferred },
      expected: { payee: target, amount: 500, note: 'Monthly payment', successful: true },
      reason: 'wrong_payee_amount_memo_or_transfer_not_completed',
    })
  },

  'online-banking__medium__002': bankingRiskFilteredPurchaseContract,

  'online-banking__medium__003': bankingLargestExpenseCategoryContract,

  'online-banking__medium__004': bankingBestAffordableRewardContract,

  'returns-center__medium__001': ({ store, initialStore, events }) => {
    const initial = requireInitialStore(initialStore)
    const pending = initial.returns.filter(item => item.status === 'PENDING_RECEIPT')
    const minimumSla = Math.min(...pending.map(item => finiteNumber(item.slaHoursLeft)))
    const targets = pending.filter(item => finiteNumber(item.slaHoursLeft) === minimumSla)
    const confirmIndex = eventIndexWhere(events, 'apps:returns-center:confirm_receipt', item => (
      targets.some(target => target.applyId === item.applyId) && item.action === 'confirm'
    ))
    const confirmedId = confirmIndex >= 0 ? events[confirmIndex]?.payload?.applyId : null
    const refundIndex = eventIndexWhere(events, 'apps:returns-center:process_refund', item => item.applyId === confirmedId, confirmIndex + 1)
    const current = store.returns.find(item => item.applyId === confirmedId)
    const passed = targets.some(item => item.applyId === confirmedId)
      && confirmIndex >= 0
      && refundIndex > confirmIndex
      && current?.status === 'COMPLETED'
      && store.selectedApplyId === confirmedId
    return booleanVerdict(passed, {
      actual: { applyId: confirmedId, confirmIndex, refundIndex, finalStatus: current?.status, selectedApplyId: store.selectedApplyId },
      expected: { applyIds: targets.map(item => item.applyId), confirmedThenRefunded: true, finalStatus: 'COMPLETED' },
      reason: targets.some(item => item.applyId === confirmedId) ? 'receipt_refund_sequence_incomplete' : 'wrong_dynamic_target',
    })
  },

  'job-simulator__easy__002': jobSimulatorHighestSalaryContract,
  'job-simulator__easy__005': jobSimulatorNewestSortContract,
  'job-simulator__hard__001': jobSimulatorPipelineContract,
  'job-simulator__hard__002': jobSimulatorReferralContract,
  'job-simulator__hard__003': jobSimulatorRecommendedApplicationContract,
  'job-simulator__hard__004': jobSimulatorResumeJobJoinContract,
  'job-simulator__medium__001': jobSimulatorEngineerApplicationContract,
  'job-simulator__medium__002': jobSimulatorInterviewAnswersContract,
  'job-simulator__medium__003': context => jobSimulatorOfferDecisionContract(context, {
    salary: 100,
    growth: 0,
    stability: 0,
    commute: 0,
  }),
  'job-simulator__medium__004': jobSimulatorRecommendationContract,
  'job-simulator__medium__005': jobSimulatorEngineerDetailContract,
  'job-simulator__medium__006': jobSimulatorEarliestInterviewContract,
  'job-simulator__medium__007': context => jobSimulatorOfferDecisionContract(context, {
    salary: 0,
    growth: 100,
    stability: 0,
    commute: 0,
  }),

  'screenchat__easy__001': screenchatNewestConversationContract,
  'screenchat__hard__003': screenchatMeetingConsolidationContract,
  'screenchat__medium__001': screenchatMeetingSearchContract,
  'screenchat__medium__002': screenchatTopUnreadContract,
  'screenchat__medium__003': screenchatOldestFollowupContract,
  'screenchat__medium__004': screenchatRecentReplyContract,

  'seat-booking__easy__001': seatBookingFirstShowContract,
  'seat-booking__easy__002': seatBookingDominantGenreContract,
  'seat-booking__easy__004': seatBookingFirstShowtimeContract,
  'seat-booking__hard__004': seatBookingFullTransferContract,
  'seat-booking__hard__005': seatBookingCheapestOrderContract,
  'seat-booking__hard__006': seatBookingRebookContract,
  'seat-booking__medium__002': seatBookingBundleContract,
  'seat-booking__medium__003': seatBookingDominantZoneContract,
  'seat-booking__medium__004': seatBookingCheapestHoldContract,
  'seat-booking__medium__005': seatBookingBestValueContract,
  'seat-booking__medium__007': seatBookingFirstOrderContract,

  'soul-leather__easy__001': soulLeatherMostRecentContract,
  'soul-leather__easy__002': soulLeatherHighestRatedContract,
  'soul-leather__easy__003': soulLeatherFirstCategoryContract,
  'soul-leather__easy__005': soulLeatherFirstRouteContract,
  'soul-leather__easy__007': soulLeatherHistorySortContract,
  'soul-leather__hard__004': soulLeatherWishlistContract,
  'soul-leather__hard__005': soulLeatherWishlistRouteContract,
  'soul-leather__medium__002': soulLeatherTopAverageTypeContract,
  'soul-leather__medium__003': soulLeatherMostTaggedContract,
  'soul-leather__medium__004': soulLeatherSameTypeAlternativeContract,
  'soul-leather__medium__007': soulLeatherZoneSearchContract,

  'takeout__easy__003': takeoutCommonCategoryContract,
  'takeout__easy__004': takeoutHighestRatedContract,
  'takeout__hard__001': takeoutCommonCategoryOrderContract,
  'takeout__hard__003': takeoutLargestMenuLifecycleContract,
  'takeout__hard__004': takeoutNearbyPriceExtremeOrderContract,
  'takeout__hard__005': takeoutOptimizedCheckoutContract,
  'takeout__hard__006': takeoutNewOrderLifecycleContract,
  'takeout__medium__001': takeoutPriceExtremeCartContract,
  'takeout__medium__002': takeoutScheduledCouponOrderContract,
  'takeout__medium__003': takeoutRecentDeliveryContract,
  'takeout__medium__004': takeoutRecentCompletedReorderContract,

  'task-planner__hard__003': taskPlannerSuggestionContract,
  'task-planner__easy__003': taskPlannerLeastPriorityContract,
  'task-planner__medium__001': taskPlannerPriorityCompletionContract,
  'task-planner__medium__002': taskPlannerEarliestEditContract,
  'task-planner__medium__003': taskPlannerSubtaskContract,
  'task-planner__medium__004': taskPlannerSearchDeleteContract,
  'task-planner__medium__007': taskPlannerSchedulingContract,

  'utility-outage__hard__002': utilityOutageCoordinationContract,
  'utility-outage__easy__001': utilityOutageHighestSeverityContract,
  'utility-outage__easy__002': utilityOutageHighestLoadAssetContract,
  'utility-outage__medium__001': utilityOutageCriticalAssetTicketContract,
  'utility-outage__medium__002': utilityOutageDispatchContract,
  'utility-outage__medium__003': utilityOutageOldestBroadcastContract,

  'win-convert95__easy__001': ({ store, initialStore, events }) => {
    const initial = requireInitialStore(initialStore)
    const maxUnits = Math.max(...initial.catalog.map(item => item.units?.length || 0))
    const targetCategories = initial.catalog.filter(item => item.units?.length === maxUnits)
    const calculations = eventPayloads(events, 'apps:win-convert95:calculate')
    const matching = calculations.find(item => {
      const category = targetCategories.find(candidate => candidate.id === item.categoryId)
      return category
        && item.fromUnitId === category.units?.[0]?.id
        && item.toUnitId === category.units?.[1]?.id
        && finiteNumber(item.inputValue) === 100
    })
    return booleanVerdict(Boolean(matching), {
      actual: matching || calculations.at(-1) || null,
      expected: { categoryIds: targetCategories.map(item => item.id), inputValue: '100', unitPositions: [0, 1] },
      reason: 'wrong_conversion_target',
    })
  },

  'win-convert95__easy__006': winConvertFirstQuickPairContract,
  'win-convert95__hard__001': winConvertFavoriteChainContract,
  'win-convert95__hard__002': winConvertBatchAnalysisContract,

  'win-convert95__hard__003': ({ store, events }) => {
    const saves = eventPayloads(events, 'apps:win-convert95:save_checkpoint')
    const batches = eventPayloads(events, 'apps:win-convert95:batch_convert')
    const restores = eventPayloads(events, 'apps:win-convert95:restore_action')
    const manual = store.actionHistory.filter(item => item.reason === 'manual-checkpoint')
    const earliest = [...manual].sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt))[0]
    const restoreIndex = eventIndex(events, 'apps:win-convert95:restore_action')
    const helpOpenIndex = eventIndex(events, 'apps:win-convert95:open_help_panel', restoreIndex + 1)
    const helpCloseIndex = eventIndex(events, 'apps:win-convert95:close_help_panel', helpOpenIndex + 1)
    const finalCalculateIndex = eventIndex(events, 'apps:win-convert95:calculate', helpCloseIndex + 1)
    const passed = saves.length >= 2
      && batches.some(item => finiteNumber(item.count, 0) >= 4)
      && restores.some(item => item.snapshotId === earliest?.id)
      && restoreIndex >= 0 && helpOpenIndex > restoreIndex && helpCloseIndex > helpOpenIndex && finalCalculateIndex > helpCloseIndex
    return booleanVerdict(passed, {
      actual: { saveCount: saves.length, batchCounts: batches.map(item => item.count), restoredSnapshotId: restores.at(-1)?.snapshotId, earliestCheckpointId: earliest?.id, orderedTail: [restoreIndex, helpOpenIndex, helpCloseIndex, finalCalculateIndex] },
      expected: { saveCountAtLeast: 2, batchCountAtLeast: 4, restoreEarliestCheckpoint: true, helpThenCalculate: true },
      reason: 'checkpoint_batch_restore_workflow_incomplete',
    })
  },

  'win-convert95__hard__005': ({ store, initialStore, events }) => {
    const initial = requireInitialStore(initialStore)
    const temperature = initial.catalog.find(item => item.id === 'temperature')
    const celsius = temperature?.units?.find(item => item.id === 'c')
    const fahrenheit = temperature?.units?.find(item => item.id === 'f')
    const calculations = eventPayloads(events, 'apps:win-convert95:calculate')
    const first = eventIndexWhere(events, 'apps:win-convert95:calculate', item => item.categoryId === temperature?.id && item.fromUnitId === celsius?.id && item.toUnitId === fahrenheit?.id && finiteNumber(item.inputValue) === 25)
    const add = eventIndex(events, 'apps:win-convert95:add_favorite', first + 1)
    const load = eventIndex(events, 'apps:win-convert95:load_favorite', add + 1)
    const second = eventIndexWhere(events, 'apps:win-convert95:calculate', item => item.categoryId === temperature?.id && item.fromUnitId === celsius?.id && item.toUnitId === fahrenheit?.id && finiteNumber(item.inputValue) === 100, load + 1)
    const loadedFavorite = eventPayloads(events, 'apps:win-convert95:load_favorite').at(-1)
    const favorite = store.favorites.find(item => item.id === loadedFavorite?.favoriteId)
    const passed = first >= 0 && add > first && load > add && second > first
      && favorite?.categoryId === temperature?.id && favorite?.fromUnitId === celsius?.id && favorite?.toUnitId === fahrenheit?.id
    return booleanVerdict(passed, {
      actual: { calculationCount: calculations.length, favorite, eventOrder: [first, add, load, second] },
      expected: { firstInput: 25, favorite: 'celsius_to_fahrenheit', secondInput: 100, ordered: true },
      reason: 'favorite_reload_conversion_workflow_incomplete',
    })
  },

  'win-convert95__medium__003': ({ store, initialStore, events }) => {
    const initial = requireInitialStore(initialStore)
    const calculations = eventPayloads(events, 'apps:win-convert95:calculate')
    const targetIds = initial.catalog.slice(0, 3).map(item => item.id)
    let cursor = -1
    const ordered = targetIds.every(id => {
      const next = calculations.findIndex((item, index) => index > cursor && item.categoryId === id)
      if (next < 0) return false
      cursor = next
      return true
    })
    const lastCalculateIndex = [...events].map(item => item?.name).lastIndexOf('apps:win-convert95:calculate')
    const resetIndex = eventIndex(events, 'apps:win-convert95:reset_input', lastCalculateIndex + 1)
    return booleanVerdict(ordered && resetIndex > lastCalculateIndex && String(store.inputValue) === '0', {
      actual: { categoryIds: calculations.map(item => item.categoryId), inputValue: store.inputValue, resetAfter: resetIndex > lastCalculateIndex },
      expected: { orderedCategoryIds: targetIds, inputValue: '0', resetAfter: true },
      reason: 'category_sequence_or_reset_missing',
    })
  },

  'win-convert95__medium__004': ({ store, initialStore, events }) => {
    requireInitialStore(initialStore)
    const calculations = eventPayloads(events, 'apps:win-convert95:calculate')
    const saves = eventPayloads(events, 'apps:win-convert95:save_checkpoint')
    const restores = eventPayloads(events, 'apps:win-convert95:restore_action')
    const latestCheckpoint = store.actionHistory.find(item => item.reason === 'manual-checkpoint')
    const distinctCategories = new Set(calculations.map(item => item.categoryId))
    const passed = calculations.length >= 2
      && saves.length >= 1
      && distinctCategories.size >= 2
      && restores.some(item => item.snapshotId === latestCheckpoint?.id)
      && store.categoryId === latestCheckpoint?.state?.categoryId
      && store.fromUnitId === latestCheckpoint?.state?.fromUnitId
      && store.toUnitId === latestCheckpoint?.state?.toUnitId
    return booleanVerdict(passed, {
      actual: { calculationCount: calculations.length, saveCount: saves.length, categoryIds: [...distinctCategories], restoredSnapshotId: restores.at(-1)?.snapshotId },
      expected: { calculationCountAtLeast: 2, saveCountAtLeast: 1, distinctCategoryCount: 2, restoredSnapshotId: latestCheckpoint?.id, restoredStateMatches: true },
      reason: 'latest_checkpoint_restore_workflow_incomplete',
    })
  },

  'win-convert95__medium__005': ({ events }) => {
    const target = eventPayloads(events, 'apps:win-convert95:calculate')
      .find(item => item.categoryId === 'length' && item.fromUnitId === 'm' && item.toUnitId === 'km' && finiteNumber(item.inputValue) === 50)
    return booleanVerdict(Boolean(target) && String(target.outputText || '').length > 0, {
      actual: target || null,
      expected: { categoryId: 'length', fromUnitId: 'm', toUnitId: 'km', inputValue: '50', resultDisplayed: true },
      reason: 'wrong_conversion_target',
    })
  },
}

function novelBookshelfReaderContract ({ store, initialStore, events }) {
  const initial = requireInitialStore(initialStore)
  const initialShelfIds = new Set(initial.bookshelf.map(item => item.id))
  const candidates = initial.library.filter(item => !initialShelfIds.has(item.id))
  const maximum = Math.max(...candidates.map(item => finiteNumber(item.rating, 0)))
  const targetIds = candidates.filter(item => finiteNumber(item.rating, 0) === maximum).map(item => item.id)
  const createdShelf = newItems(store.bookshelf, initial.bookshelf)
  const selectedId = store.readerState?.bookId
  const addIndex = eventIndexWhere(events, 'apps:novel-platform:add_to_bookshelf', item => targetIds.includes(item.bookId))
  const shelfIndex = eventIndex(events, 'apps:novel-platform:navigate_to_bookshelf', addIndex + 1)
  const openIndex = eventIndexWhere(events, 'apps:novel-platform:open_reader', item => item.bookId === selectedId, shelfIndex + 1)
  const passed = targetIds.includes(selectedId)
    && createdShelf.length === 1
    && createdShelf[0]?.id === selectedId
    && addIndex >= 0
    && shelfIndex > addIndex
    && openIndex > shelfIndex
  return booleanVerdict(passed, {
    actual: {
      selectedBookId: selectedId,
      createdShelfIds: createdShelf.map(item => item.id),
      eventOrder: [addIndex, shelfIndex, openIndex],
    },
    expected: {
      targetBookIds: targetIds,
      maximumRating: maximum,
      createdShelfCount: 1,
      openedAfterBookshelf: true,
    },
    reason: targetIds.includes(selectedId) ? 'bookshelf_add_or_reopen_sequence_mismatch' : 'wrong_dynamic_target',
  })
}

function novelCatalogReadingCycleContract ({ store, initialStore, events }) {
  const initial = requireInitialStore(initialStore)
  const initialShelfIds = new Set(initial.bookshelf.map(item => item.id))
  const genreCounts = countBy(initial.library, item => item.genre)
  const maximumGenreCount = Math.max(...genreCounts.values())
  const targetGenres = [...genreCounts.entries()].filter(([, count]) => count === maximumGenreCount).map(([genre]) => genre)
  const candidates = initial.library.filter(item => targetGenres.includes(item.genre) && !initialShelfIds.has(item.id))
  const maximumRating = Math.max(...candidates.map(item => finiteNumber(item.rating, 0)))
  const targetIds = candidates.filter(item => finiteNumber(item.rating, 0) === maximumRating).map(item => item.id)
  const selectedId = store.readerState?.bookId
  const createdShelf = newItems(store.bookshelf, initial.bookshelf)
  const createdNotes = newItems(store.notes, initial.notes)
  const createdReviews = newItems(store.reviews, initial.reviews)
  const shelfBook = store.bookshelf.find(item => item.id === selectedId)
  const genreIndex = eventIndexWhere(events, 'apps:novel-platform:select_category', item => targetGenres.includes(item.genre))
  const addIndex = eventIndexWhere(events, 'apps:novel-platform:add_to_bookshelf', item => item.bookId === selectedId, genreIndex + 1)
  const openIndex = eventIndexWhere(events, 'apps:novel-platform:open_reader', item => item.bookId === selectedId, addIndex + 1)
  const chapterRows = events
    .map((event, index) => ({ index, name: event?.name, payload: event?.payload || {} }))
    .filter(item => item.name === 'apps:novel-platform:next_chapter' && item.payload.bookId === selectedId && item.index > openIndex)
  const secondChapterIndex = chapterRows[1]?.index ?? -1
  const fontIndex = eventIndexWhere(events, 'apps:novel-platform:set_font_size', item => item.size === 'large', secondChapterIndex + 1)
  const nightIndex = eventIndexWhere(events, 'apps:novel-platform:toggle_night_mode', item => item.nightMode === true, secondChapterIndex + 1)
  const settingsEnd = Math.max(fontIndex, nightIndex)
  const noteIndex = eventIndexWhere(events, 'apps:novel-platform:add_note', item => (
    item.bookId === selectedId && finiteNumber(item.chapterIndex, -1) === 2
  ), settingsEnd + 1)
  const progressIndex = eventIndexWhere(events, 'apps:novel-platform:update_reading_progress', item => (
    item.bookId === selectedId && finiteNumber(item.progress, 0) > 0
  ), noteIndex + 1)
  const reviewIndex = eventIndexWhere(events, 'apps:novel-platform:add_review', item => (
    item.bookId === selectedId && finiteNumber(item.rating, 0) === 5
  ), progressIndex + 1)
  const submitIndex = eventIndex(events, 'apps:novel-platform:submit_review', reviewIndex + 1)
  const targetNote = createdNotes.find(item => item.bookId === selectedId && finiteNumber(item.chapterIndex, -1) === 2)
  const targetReview = createdReviews.find(item => item.bookId === selectedId)
  const passed = targetIds.includes(selectedId)
    && targetGenres.includes(store.selectedGenre)
    && createdShelf.length === 1
    && createdShelf[0]?.id === selectedId
    && chapterRows.length >= 2
    && chapterRows[0]?.payload?.chapterIndex === 1
    && chapterRows[1]?.payload?.chapterIndex === 2
    && store.readerState?.chapterIndex === 2
    && store.readerState?.fontSize === 'large'
    && store.readerState?.nightMode === true
    && createdNotes.length === 1
    && Boolean(String(targetNote?.content || '').trim())
    && finiteNumber(shelfBook?.progress, 0) > 0
    && shelfBook?.readingStatus === 'in_progress'
    && createdReviews.length === 1
    && finiteNumber(targetReview?.rating, 0) === 5
    && Boolean(String(targetReview?.content || '').trim())
    && genreIndex >= 0
    && addIndex > genreIndex
    && openIndex > addIndex
    && secondChapterIndex > openIndex
    && fontIndex > secondChapterIndex
    && nightIndex > secondChapterIndex
    && noteIndex > settingsEnd
    && progressIndex > noteIndex
    && reviewIndex > progressIndex
    && submitIndex > reviewIndex
  return booleanVerdict(passed, {
    actual: {
      selectedGenre: store.selectedGenre,
      selectedBookId: selectedId,
      createdShelfIds: createdShelf.map(item => item.id),
      chapterRows,
      fontSize: store.readerState?.fontSize,
      nightMode: store.readerState?.nightMode,
      note: targetNote || null,
      shelfProgress: shelfBook?.progress,
      review: targetReview || null,
      eventOrder: [genreIndex, addIndex, openIndex, secondChapterIndex, settingsEnd, noteIndex, progressIndex, reviewIndex, submitIndex],
    },
    expected: {
      targetGenres,
      maximumGenreCount,
      targetBookIds: targetIds,
      maximumRating,
      chapterIndex: 2,
      fontSize: 'large',
      nightMode: true,
      oneChapterThreeNote: true,
      progressPositive: true,
      fiveStarReview: true,
      ordered: true,
    },
    reason: targetIds.includes(selectedId) ? 'reading_cycle_state_identity_or_order_mismatch' : 'wrong_dynamic_target',
  })
}

function portHighestEquipmentLoadContract ({ store, initialStore, events }) {
  const initial = requireInitialStore(initialStore)
  const loads = equipmentUtilization(initial.equipment, initial.assignments, initial.horizon)
  const maximum = Math.max(...loads.map(item => item.utilization))
  const targetIds = loads.filter(item => item.utilization === maximum).map(item => item.equipmentId)
  const viewIndex = eventIndex(events, 'apps:port-scheduler:view_equipment')
  const selectIndex = eventIndexWhere(events, 'apps:port-scheduler:select_equipment', item => (
    targetIds.includes(item.equipmentId)
      && Math.abs(finiteNumber(item.utilization, -1) - maximum) <= Number.EPSILON
  ), viewIndex + 1)
  const passed = store.viewedEquipment === true
    && targetIds.includes(store.selected?.equipmentId)
    && viewIndex >= 0
    && selectIndex > viewIndex
  return booleanVerdict(passed, {
    actual: { viewedEquipment: store.viewedEquipment, selectedEquipmentId: store.selected?.equipmentId, eventOrder: [viewIndex, selectIndex] },
    expected: { targetEquipmentIds: targetIds, maximumUtilization: maximum, viewedThenSelected: true },
    reason: targetIds.includes(store.selected?.equipmentId) ? 'equipment_view_or_selection_event_missing' : 'wrong_dynamic_target',
  })
}

function screenchatMostUnreadContract ({ store, initialStore, events }) {
  const initial = requireInitialStore(initialStore)
  const eligible = initial.conversations.filter(item => finiteNumber(item.unreadCount, 0) > 0)
  const maximumUnread = Math.max(...eligible.map(item => finiteNumber(item.unreadCount, 0)))
  const targetIds = eligible.filter(item => finiteNumber(item.unreadCount, 0) === maximumUnread).map(item => item.id)
  const filterIndex = eventIndex(events, 'apps:screenchat:identify_most_unread')
  const openIndex = eventIndexWhere(events, 'apps:screenchat:open_conversation', item => targetIds.includes(item.conversationId), filterIndex + 1)
  const passed = store.unreadOnly === true
    && targetIds.includes(store.openedConversationId)
    && filterIndex >= 0
    && openIndex > filterIndex
  return booleanVerdict(passed, {
    actual: { unreadOnly: store.unreadOnly, openedConversationId: store.openedConversationId, eventOrder: [filterIndex, openIndex] },
    expected: { targetConversationIds: targetIds, maximumUnread, filteredThenOpened: true },
    reason: targetIds.includes(store.openedConversationId) ? 'unread_filter_or_open_event_missing' : 'wrong_dynamic_target',
  })
}

function bankingDepositDetailContract ({ store, initialStore, events }) {
  const initial = requireInitialStore(initialStore)
  const opened = eventPayloads(events, 'apps:online-banking:open_account_detail').some(item => (
    item.accountId === 'deposit' && finiteNumber(item.balance, -1) === finiteNumber(initial.deposit?.balance, -2)
  ))
  return booleanVerdict(store.selectedAccountId === 'deposit' && opened, {
    actual: { selectedAccountId: store.selectedAccountId, opened },
    expected: { selectedAccountId: 'deposit', balance: initial.deposit?.balance, opened: true },
    reason: 'deposit_detail_not_opened',
  })
}

function bankingNewestTransactionContract ({ store, initialStore, events }) {
  const initial = requireInitialStore(initialStore)
  const newestDate = [...initial.transactions].map(item => String(item.date || '')).sort().at(-1)
  const targetIds = initial.transactions.filter(item => String(item.date || '') === newestDate).map(item => item.id)
  const sortIndex = eventIndexWhere(events, 'apps:online-banking:set_transaction_sort', item => item.mode === 'date-desc')
  const openIndex = eventIndexWhere(events, 'apps:online-banking:open_transaction_detail', item => targetIds.includes(item.transactionId), sortIndex + 1)
  const passed = store.transactionSortMode === 'date-desc'
    && targetIds.includes(store.selectedTransactionId)
    && sortIndex >= 0
    && openIndex > sortIndex
  return booleanVerdict(passed, {
    actual: { sortMode: store.transactionSortMode, selectedTransactionId: store.selectedTransactionId, eventOrder: [sortIndex, openIndex] },
    expected: { sortMode: 'date-desc', newestDate, targetTransactionIds: targetIds, ordered: true },
    reason: targetIds.includes(store.selectedTransactionId) ? 'newest_transaction_sort_or_open_event_missing' : 'wrong_dynamic_target',
  })
}

function bankingCreditStatementContract ({ store, initialStore, events }) {
  const initial = requireInitialStore(initialStore)
  const cardId = String(initial.credit?.tail || '')
  const statement = eventPayloads(events, 'apps:online-banking:view_credit_statement').some(item => (
    item.cardId === cardId
    && finiteNumber(item.owed, -1) === finiteNumber(initial.credit?.owed, -2)
    && item.dueDate === initial.credit?.dueDate
  ))
  return booleanVerdict(store.selectedCreditCardId === cardId && statement, {
    actual: { selectedCreditCardId: store.selectedCreditCardId, statement },
    expected: { selectedCreditCardId: cardId, owed: initial.credit?.owed, dueDate: initial.credit?.dueDate, statement: true },
    reason: 'current_credit_statement_not_viewed',
  })
}

function bankingRiskFilteredPurchaseContract ({ store, initialStore, events }) {
  const initial = requireInitialStore(initialStore)
  const eligible = initial.productList.filter(item => ['Low', 'Medium'].includes(item.riskLevel))
  const rate = item => finiteNumber(String(item.rate || '').replace('%', ''), 0)
  const maximum = Math.max(...eligible.map(rate))
  const targetIds = eligible.filter(item => rate(item) === maximum).map(item => item.id)
  const targetId = store.lastInvestmentPurchase?.productId
  const createdHoldings = newItems(store.holdings, initial.holdings, 'fundId')
  const createdTransactions = newItems(store.transactions, initial.transactions)
  const purchaseTransaction = createdTransactions.find(item => item.id === store.lastInvestmentPurchase?.transactionId)
  const filterIndex = eventIndexWhere(events, 'apps:online-banking:set_wealth_risk_filter', item => item.riskLevel === 'Low/Medium')
  const selectIndex = eventIndexWhere(events, 'apps:online-banking:select_wealth_product', item => targetIds.includes(item.productId), filterIndex + 1)
  const purchaseIndex = eventIndexWhere(events, 'apps:online-banking:investment_purchase_succeeded', item => (
    item.fundId === targetId && finiteNumber(item.amount, -1) === 5000
  ), selectIndex + 1)
  const passed = store.wealthRiskFilter === 'Low/Medium'
    && targetIds.includes(targetId)
    && store.selectedWealthProductId === targetId
    && createdHoldings.length === 1
    && createdHoldings[0]?.fundId === targetId
    && finiteNumber(store.lastInvestmentPurchase?.amount, 0) === 5000
    && store.lastInvestmentPurchase?.fundingAccountId === 'deposit'
    && finiteNumber(initial.deposit?.balance, 0) - finiteNumber(store.deposit?.balance, 0) === 5000
    && finiteNumber(purchaseTransaction?.amount, 0) === -5000
    && filterIndex >= 0
    && selectIndex > filterIndex
    && purchaseIndex > selectIndex
  return booleanVerdict(passed, {
    actual: {
      filter: store.wealthRiskFilter,
      selectedProductId: store.selectedWealthProductId,
      purchase: store.lastInvestmentPurchase || null,
      createdHoldingIds: createdHoldings.map(item => item.fundId),
      depositDelta: finiteNumber(initial.deposit?.balance, 0) - finiteNumber(store.deposit?.balance, 0),
      transaction: purchaseTransaction || null,
      eventOrder: [filterIndex, selectIndex, purchaseIndex],
    },
    expected: { targetProductIds: targetIds, maximumRate: maximum, amount: 5000, fundingAccountId: 'deposit', ordered: true },
    reason: targetIds.includes(targetId) ? 'risk_filtered_purchase_state_or_order_mismatch' : 'wrong_dynamic_target',
  })
}

function bankingLargestExpenseCategoryContract ({ store, initialStore, events }) {
  const initial = requireInitialStore(initialStore)
  const totals = new Map()
  for (const item of initial.transactions.filter(entry => finiteNumber(entry.amount, 0) < 0)) {
    const category = item.category || item.type
    totals.set(category, (totals.get(category) || 0) + Math.abs(finiteNumber(item.amount, 0)))
  }
  const maximum = Math.max(...totals.values())
  const targetCategories = [...totals.entries()].filter(([, value]) => value === maximum).map(([category]) => category)
  const eligible = initial.transactions.filter(item => finiteNumber(item.amount, 0) < 0 && targetCategories.includes(item.category || item.type))
  const newestDate = eligible.map(item => String(item.date || '')).sort().at(-1)
  const targetIds = eligible.filter(item => String(item.date || '') === newestDate).map(item => item.id)
  const typeIndex = eventIndexWhere(events, 'apps:online-banking:set_transaction_type_filter', item => item.type === 'expense')
  const categoryIndex = eventIndexWhere(events, 'apps:online-banking:set_transaction_category_filter', item => targetCategories.includes(item.category), typeIndex + 1)
  const sortIndex = eventIndexWhere(events, 'apps:online-banking:set_transaction_sort', item => item.mode === 'date-desc', categoryIndex + 1)
  const openIndex = eventIndexWhere(events, 'apps:online-banking:open_transaction_detail', item => targetIds.includes(item.transactionId), sortIndex + 1)
  const passed = store.transactionTypeFilter === 'expense'
    && targetCategories.includes(store.transactionCategoryFilter)
    && store.transactionSortMode === 'date-desc'
    && targetIds.includes(store.selectedTransactionId)
    && typeIndex >= 0
    && categoryIndex > typeIndex
    && sortIndex > categoryIndex
    && openIndex > sortIndex
  return booleanVerdict(passed, {
    actual: {
      typeFilter: store.transactionTypeFilter,
      categoryFilter: store.transactionCategoryFilter,
      sortMode: store.transactionSortMode,
      selectedTransactionId: store.selectedTransactionId,
      eventOrder: [typeIndex, categoryIndex, sortIndex, openIndex],
    },
    expected: { typeFilter: 'expense', targetCategories, maximumExpense: maximum, newestDate, targetTransactionIds: targetIds, ordered: true },
    reason: targetIds.includes(store.selectedTransactionId) ? 'expense_category_filter_sort_or_open_mismatch' : 'wrong_dynamic_target',
  })
}

function bankingBestAffordableRewardContract ({ store, initialStore, events }) {
  const initial = requireInitialStore(initialStore)
  const affordable = initial.rewardCatalog.filter(item => finiteNumber(item.points, 0) <= finiteNumber(initial.user?.points, 0))
  const maximum = Math.max(...affordable.map(item => finiteNumber(item.points, 0)))
  const targetIds = affordable.filter(item => finiteNumber(item.points, 0) === maximum).map(item => item.id)
  const rewardId = store.lastRedemption?.rewardId
  const createdCoupons = newItems(store.coupons, initial.coupons)
  const redeemIndex = eventIndexWhere(events, 'apps:online-banking:redeem_catalog_reward', item => (
    targetIds.includes(item.rewardId)
    && finiteNumber(item.pointsCost, -1) === maximum
    && finiteNumber(item.pointsBefore, -1) === finiteNumber(initial.user?.points, -2)
  ))
  const passed = affordable.length > 0
    && targetIds.includes(rewardId)
    && store.selectedRewardId === rewardId
    && createdCoupons.length === 1
    && createdCoupons[0]?.rewardId === rewardId
    && finiteNumber(store.user?.points, 0) === finiteNumber(initial.user?.points, 0) - maximum
    && redeemIndex >= 0
  return booleanVerdict(passed, {
    actual: {
      initialPoints: initial.user?.points,
      selectedRewardId: store.selectedRewardId,
      redemption: store.lastRedemption || null,
      createdCoupons,
      finalPoints: store.user?.points,
      redeemIndex,
    },
    expected: { targetRewardIds: targetIds, pointsCost: maximum, createdCouponCount: 1, finalPoints: finiteNumber(initial.user?.points, 0) - maximum },
    reason: targetIds.includes(rewardId) ? 'reward_redemption_state_mismatch' : 'wrong_dynamic_target',
  })
}

function normalizedSpecsKey (value) {
  if (!isObject(value)) return JSON.stringify(value || {})
  return JSON.stringify(Object.keys(value).sort().map(key => [key, value[key]]))
}

function cartQuantityMap (items) {
  const result = new Map()
  for (const item of Array.isArray(items) ? items : []) {
    const key = `${item?.productId || ''}::${normalizedSpecsKey(item?.specs)}`
    result.set(key, (result.get(key) || 0) + finiteNumber(item?.qty, 0))
  }
  return result
}

function numberMapsEqual (left, right) {
  const keys = new Set([...left.keys(), ...right.keys()])
  return [...keys].every(key => finiteNumber(left.get(key), 0) === finiteNumber(right.get(key), 0))
}

function eshopBestAvailableFlash (store) {
  const products = new Map((store?.products || []).map(item => [item.id, item]))
  let target = null
  for (const [index, item] of (store?.flashSale || []).entries()) {
    if (finiteNumber(item?.flashStock, 0) > 0 && finiteNumber(item?.flashSold, 0) >= finiteNumber(item?.flashStock, 0)) continue
    const product = products.get(item?.id) || products.get(item?.productId)
    const original = finiteNumber(item?.price, finiteNumber(product?.price))
    const flash = finiteNumber(item?.flashPrice)
    if (!(original > 0) || !Number.isFinite(flash)) continue
    const discount = (original - flash) / original
    if (!target || discount > target.discount) target = { item, index, discount }
  }
  return target
}

function eshopCouponDiscount (coupon, subtotal) {
  if (!coupon || finiteNumber(subtotal, 0) < finiteNumber(coupon.threshold, 0)) return 0
  if (coupon.type === 'fixed') return finiteNumber(coupon.value, 0)
  if (coupon.type === 'percent') return Math.round(finiteNumber(subtotal, 0) * (1 - finiteNumber(coupon.value, 1)) * 100) / 100
  return 0
}

function eshopBestCouponIds (store, initialStore, subtotal) {
  const initialById = new Map((initialStore.coupons || []).map(item => [item.id, item]))
  const candidates = (store.coupons || []).filter(item => {
    const initial = initialById.get(item.id)
    const wasAvailable = initial ? initial.used !== true : true
    return wasAvailable && Date.parse(item.expireAt) > Date.now()
  })
  const discounts = candidates.map(item => ({ id: item.id, discount: eshopCouponDiscount(item, subtotal) }))
  const maximum = Math.max(0, ...discounts.map(item => item.discount))
  return {
    ids: discounts.filter(item => item.discount === maximum && maximum > 0).map(item => item.id),
    discount: maximum,
  }
}

function eshopOrderHasOnlyProducts (order, productIds) {
  const expected = [...productIds].sort()
  const actual = (order?.items || []).map(item => item.productId).sort()
  return actual.length === expected.length
    && actual.every((id, index) => id === expected[index])
    && (order?.items || []).every(item => finiteNumber(item.qty, 0) >= 1)
}

function eshopBestFlashDealContract ({ store, initialStore, events }) {
  const initial = requireInitialStore(initialStore)
  const target = eshopBestAvailableFlash(initial)
  const navigateIndex = eventIndex(events, 'apps:eshop:navigate_to_flash_sale')
  const identifyIndex = eventIndexWhere(events, 'apps:eshop:identify_best_flash_sale_deal', item => finiteNumber(item.index) === target?.index, navigateIndex + 1)
  const passed = Boolean(target) && navigateIndex >= 0 && identifyIndex > navigateIndex
  return booleanVerdict(passed, {
    actual: { identifiedIndex: identifyIndex >= 0 ? target?.index : null, eventOrder: [navigateIndex, identifyIndex] },
    expected: { flashSaleIndex: target?.index, productId: target?.item?.id, discount: target?.discount, ordered: true },
    reason: target ? 'best_flash_sale_deal_not_identified' : 'dynamic_target_unavailable',
  })
}

function eshopBuyAgainContract ({ store, initialStore, events }) {
  const initial = requireInitialStore(initialStore)
  const target = [...(initial.orders || [])]
    .filter(item => item.status === 'completed')
    .sort((left, right) => Date.parse(right.createdAt) - Date.parse(left.createdAt))[0]
  const expectedCart = cartQuantityMap(initial.cart)
  for (const item of target?.items || []) {
    const key = `${item.productId || ''}::${normalizedSpecsKey(item.specs)}`
    expectedCart.set(key, (expectedCart.get(key) || 0) + finiteNumber(item.qty, 0))
  }
  const navigateIndex = eventIndex(events, 'apps:eshop:navigate_to_orders')
  const findIndex = eventIndexWhere(events, 'apps:eshop:find_latest_completed_order', item => item.orderId === target?.id, navigateIndex + 1)
  const buyIndex = eventIndexWhere(events, 'apps:eshop:buy_again_executed', item => item.orderId === target?.id, findIndex + 1)
  const actualCart = cartQuantityMap(store.cart)
  const passed = Boolean(target)
    && numberMapsEqual(actualCart, expectedCart)
    && navigateIndex >= 0 && findIndex > navigateIndex && buyIndex > findIndex
  return booleanVerdict(passed, {
    actual: { orderId: target?.id, cart: Object.fromEntries(actualCart), eventOrder: [navigateIndex, findIndex, buyIndex] },
    expected: { orderId: target?.id, cart: Object.fromEntries(expectedCart), ordered: true },
    reason: target ? 'latest_completed_order_not_restored_exactly' : 'dynamic_target_unavailable',
  })
}

function eshopCompletedOrderWorkflow (context, targetProductIds, eventTail, requireNote) {
  const { store, initialStore, events } = context
  const initial = requireInitialStore(initialStore)
  const createdOrders = newItems(store.orders, initial.orders)
  const order = createdOrders[0]
  const claimed = newItems(store.coupons, initial.coupons)
  const coupon = eshopBestCouponIds(store, initial, order?.subtotal)
  let cursor = -1
  const eventOrder = []
  for (const target of eventTail) {
    cursor = eventIndexWhere(events, target.name, item => target.match(item, order), cursor + 1)
    eventOrder.push(cursor)
  }
  const createIndex = eventIndexWhere(events, 'apps:eshop:order_created', item => item.orderId === order?.id, cursor + 1)
  const payIndex = eventIndexWhere(events, 'apps:eshop:pay_first_order', item => item.orderId === order?.id, createIndex + 1)
  const confirmIndex = eventIndexWhere(events, 'apps:eshop:confirm_receipt', item => item.orderId === order?.id, payIndex + 1)
  const passed = createdOrders.length === 1
    && eshopOrderHasOnlyProducts(order, targetProductIds)
    && claimed.length === 1
    && coupon.ids.includes(order?.couponId)
    && finiteNumber(order?.discount) === coupon.discount
    && order?.status === 'completed'
    && Boolean(order?.address)
    && (!requireNote || String(order?.note || '').trim().length > 0)
    && eventOrder.every(index => index >= 0)
    && createIndex > cursor && payIndex > createIndex && confirmIndex > payIndex
  return booleanVerdict(passed, {
    actual: {
      newOrderCount: createdOrders.length,
      order: order ? { id: order.id, productIds: order.items?.map(item => item.productId), couponId: order.couponId, discount: order.discount, status: order.status, hasAddress: Boolean(order.address), note: order.note } : null,
      newCouponIds: claimed.map(item => item.id),
      eventOrder: [...eventOrder, createIndex, payIndex, confirmIndex],
    },
    expected: { productIds: targetProductIds, exactlyOneNewOrder: true, exactlyOneNewCoupon: true, bestCouponIds: coupon.ids, discount: coupon.discount, status: 'completed', address: true, note: requireNote, ordered: true },
    reason: order ? 'optimized_order_workflow_incomplete' : 'completed_rollout_order_missing',
  })
}

function eshopOptimizedFlashOrderContract (context) {
  const initial = requireInitialStore(context.initialStore)
  const flash = eshopBestAvailableFlash(initial)
  const flashIds = new Set((initial.flashSale || []).map(item => item.id || item.productId))
  const regular = [...(initial.products || [])]
    .filter(item => !flashIds.has(item.id) && finiteNumber(item.stock, 0) > 0)
    .sort((left, right) => finiteNumber(left.price) - finiteNumber(right.price))[0]
  const tail = [
    { name: 'apps:eshop:navigate_to_flash_sale', match: () => true },
    { name: 'apps:eshop:identify_best_flash_sale_deal', match: item => finiteNumber(item.index) === flash?.index },
    { name: 'apps:eshop:add_flash_sale_to_cart', match: item => item.productId === flash?.item?.id },
    { name: 'apps:eshop:add_to_cart', match: item => item.productId === regular?.id },
    { name: 'apps:eshop:claim_coupon', match: () => true },
    { name: 'apps:eshop:apply_best_coupon', match: (item, order) => item.couponId === order?.couponId && finiteNumber(item.discount) === finiteNumber(order?.discount) },
  ]
  if (!flash || !regular) return booleanVerdict(false, { reason: 'dynamic_target_unavailable' })
  return eshopCompletedOrderWorkflow(context, [flash.item.id, regular.id], tail, true)
}

function eshopTwoCheapestOrderContract (context) {
  const initial = requireInitialStore(context.initialStore)
  const targets = [...(initial.products || [])]
    .filter(item => finiteNumber(item.stock, 0) > 0)
    .sort((left, right) => finiteNumber(left.price) - finiteNumber(right.price))
    .slice(0, 2)
  const tail = [
    { name: 'apps:eshop:apply_sort', match: item => item.sortBy === 'price_asc' },
    { name: 'apps:eshop:add_to_cart', match: item => item.productId === targets[0]?.id },
    { name: 'apps:eshop:add_to_cart', match: item => item.productId === targets[1]?.id },
    { name: 'apps:eshop:navigate_to_checkout', match: () => true },
    { name: 'apps:eshop:claim_coupon', match: () => true },
    { name: 'apps:eshop:apply_best_coupon', match: (item, order) => item.couponId === order?.couponId && finiteNumber(item.discount) === finiteNumber(order?.discount) },
  ]
  if (targets.length !== 2) return booleanVerdict(false, { reason: 'dynamic_target_unavailable' })
  return eshopCompletedOrderWorkflow(context, targets.map(item => item.id), tail, false)
}

function floraOpenTargetContract ({ store, initialStore, events }, score, direction, criterion) {
  const initial = requireInitialStore(initialStore)
  const values = (initial.plants || []).map(item => finiteNumber(score(item)))
  const extreme = direction === 'min' ? Math.min(...values) : Math.max(...values)
  const targets = initial.plants.filter(item => finiteNumber(score(item)) === extreme)
  const targetIds = targets.map(item => String(item.id))
  const open = eventPayloads(events, 'apps:flora-sense:open_plant_detail')
    .find(item => targetIds.includes(String(item.plantId)))
  const passed = targetIds.includes(String(store.selectedPlantId)) && String(open?.plantId) === String(store.selectedPlantId)
  return booleanVerdict(passed, {
    actual: { selectedPlantId: store.selectedPlantId, openedPlantId: open?.plantId },
    expected: { plantIds: targets.map(item => item.id), criterion, extreme },
    reason: 'wrong_dynamic_target',
  })
}

function floraMostRecentCareContract (context) {
  return floraOpenTargetContract(context, item => Date.parse(item.lastWatered), 'max', 'latest reset lastWatered')
}

function floraLowestHealthContract (context) {
  return floraOpenTargetContract(context, item => item.health, 'min', 'minimum reset health')
}

function floraBusiestCalendarDayContract ({ store, events }) {
  const now = new Date()
  const month = now.getMonth() + 1
  const days = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate()
  const taskCount = day => Number((day + month) % 5 === 0) + Number((day + month) % 7 === 0) + Number((day + month) % 10 === 0)
  const maximum = Math.max(...Array.from({ length: days }, (_, index) => taskCount(index + 1)))
  const targets = Array.from({ length: days }, (_, index) => index + 1).filter(day => taskCount(day) === maximum)
  const selected = Number(String(store.activeCardId || '').replace('day-', ''))
  const view = eventPayloads(events, 'apps:flora-sense:view_busiest_day')
    .find(item => targets.includes(finiteNumber(item?.day?.day)))
  const passed = targets.includes(selected) && finiteNumber(view?.day?.day) === selected
  return booleanVerdict(passed, {
    actual: { activeCardId: store.activeCardId, viewedDay: view?.day?.day },
    expected: { month, days: targets, taskCount: maximum },
    reason: 'wrong_dynamic_target',
  })
}

function floraLargestLocationContract ({ store, initialStore, events }) {
  const initial = requireInitialStore(initialStore)
  const locations = extremeKeysByCount(initial.plants, item => item.location, 'max')
  const selected = initial.plants.find(item => String(item.id) === String(store.selectedPlantId))
  const firstName = selected
    ? [...initial.plants.filter(item => item.location === selected.location)].sort((left, right) => String(left.name).localeCompare(String(right.name)))[0]?.name
    : ''
  const targetIds = selected
    ? initial.plants.filter(item => item.location === selected.location && item.name === firstName).map(item => String(item.id))
    : []
  const opened = eventPayloads(events, 'apps:flora-sense:open_plant_detail').some(item => String(item.plantId) === String(store.selectedPlantId))
  const passed = Boolean(selected) && locations.includes(selected.location) && targetIds.includes(String(selected.id)) && opened
  return booleanVerdict(passed, {
    actual: { selectedPlantId: store.selectedPlantId, location: selected?.location, name: selected?.name, opened },
    expected: { locations, firstAlphabeticalName: firstName, targetIds },
    reason: selected && locations.includes(selected.location) ? 'wrong_first_plant_in_location' : 'wrong_dynamic_target',
  })
}

function floraLightObservationContract ({ store, initialStore, events }) {
  const initial = requireInitialStore(initialStore)
  const minimum = Math.min(...initial.plants.map(item => finiteNumber(item.health)))
  const targets = initial.plants.filter(item => finiteNumber(item.health) === minimum)
  const target = targets.find(item => String(item.id) === String(store.selectedPlantId))
  const midpoint = target ? Math.round((finiteNumber(target.lightRange?.min) + finiteNumber(target.lightRange?.max)) / 2) : Number.NaN
  const created = newItems(store.journalEntries, initial.journalEntries)
  const journal = created.find(item => String(item.plantId) === String(target?.id))
  const words = String(journal?.note || '').trim().split(/\s+/).filter(Boolean).length
  const openIndex = eventIndexWhere(events, 'apps:flora-sense:open_plant_detail', item => String(item.plantId) === String(target?.id))
  const luxIndex = eventIndexWhere(events, 'apps:flora-sense:adjust_lux_reading', item => finiteNumber(item.lux) === midpoint, openIndex + 1)
  const saveIndex = eventIndexWhere(events, 'apps:flora-sense:save_journal_entry', item => String(item.plantId) === String(target?.id), luxIndex + 1)
  const passed = Boolean(target)
    && finiteNumber(store.meter?.lux) === midpoint
    && created.length === 1
    && words >= 40
    && openIndex >= 0 && luxIndex > openIndex && saveIndex > luxIndex
  return booleanVerdict(passed, {
    actual: { selectedPlantId: store.selectedPlantId, health: target?.health, lux: store.meter?.lux, newJournalCount: created.length, journalWords: words, eventOrder: [openIndex, luxIndex, saveIndex] },
    expected: { plantIds: targets.map(item => item.id), health: minimum, lux: midpoint, newJournalCount: 1, journalWordsAtLeast: 40, ordered: true },
    reason: target ? 'light_observation_workflow_incomplete' : 'wrong_dynamic_target',
  })
}

function grantBatchEntries (store) {
  return Object.entries(store?.byBatch || {}).map(([batchId, bucket]) => ({ batchId, bucket }))
}

function grantLatestSubmissionContract ({ store, initialStore, events }) {
  const initial = requireInitialStore(initialStore)
  const batchId = initial.selectedBatchId
  const submissions = initial.byBatch?.[batchId]?.submissions || []
  const target = [...submissions].sort((left, right) => Date.parse(right.history?.[0]?.time) - Date.parse(left.history?.[0]?.time))[0]
  const navIndex = eventIndex(events, 'apps:grant-review:navigate_to_submission_list')
  const sortIndex = eventIndexWhere(events, 'apps:grant-review:sort_submissions_by_date', item => item.direction === 'desc', navIndex + 1)
  const openIndex = eventIndexWhere(events, 'apps:grant-review:open_submission_detail', item => item.submissionId === target?.id, sortIndex + 1)
  const passed = store.selectedBatchId === batchId && store.selection?.submissionId === target?.id && navIndex >= 0 && sortIndex > navIndex && openIndex > sortIndex
  return booleanVerdict(passed, {
    actual: { batchId: store.selectedBatchId, submissionId: store.selection?.submissionId, eventOrder: [navIndex, sortIndex, openIndex] },
    expected: { batchId, submissionId: target?.id, submittedAt: target?.history?.[0]?.time, ordered: true },
    reason: store.selection?.submissionId === target?.id ? 'submission_sort_open_order_missing' : 'wrong_dynamic_target',
  })
}

function grantEarliestAssignmentContract ({ store, initialStore, events }) {
  const initial = requireInitialStore(initialStore)
  const rows = grantBatchEntries(initial).flatMap(({ batchId, bucket }) => (bucket.assignments || []).map(item => ({ batchId, bucket, item })))
  const earliest = Math.min(...rows.map(row => Date.parse(row.item.due)))
  const targets = rows.filter(row => Date.parse(row.item.due) === earliest)
  const target = targets.find(row => row.batchId === store.selectedBatchId && row.item.submissionId === store.selection?.submissionId && row.item.expertId === store.selection?.expertId)
  const batchIndex = eventIndexWhere(events, 'apps:grant-review:set_batch', item => item.batchId === target?.batchId)
  const openIndex = eventIndexWhere(events, 'apps:grant-review:open_review_task', item => item.submissionId === target?.item?.submissionId, batchIndex + 1)
  const expertIndex = eventIndexWhere(events, 'apps:grant-review:verify_expert_profile', item => item.expertId === target?.item?.expertId, openIndex + 1)
  const passed = Boolean(target) && batchIndex >= 0 && openIndex > batchIndex && expertIndex > openIndex
  return booleanVerdict(passed, {
    actual: { batchId: store.selectedBatchId, submissionId: store.selection?.submissionId, expertId: store.selection?.expertId, eventOrder: [batchIndex, openIndex, expertIndex] },
    expected: { assignments: targets.map(row => ({ batchId: row.batchId, submissionId: row.item.submissionId, expertId: row.item.expertId, due: row.item.due })), ordered: true },
    reason: target ? 'earliest_assignment_open_order_missing' : 'wrong_dynamic_target',
  })
}

function grantExpertFieldContract ({ store, initialStore, events }) {
  const initial = requireInitialStore(initialStore)
  const experts = initial.byBatch?.[initial.selectedBatchId]?.experts || []
  const fields = experts.flatMap(item => (item.fields || []).map(field => ({ expert: item, field })))
  const maximumFields = extremeKeysByCount(fields, item => item.field, 'max')
  const query = String(store.expertSearchKeyword || '').trim().toLowerCase()
  const field = maximumFields.find(item => String(item).toLowerCase() === query)
  const candidates = field ? experts.filter(item => item.fields?.includes(field)) : []
  const minimumLoad = Math.min(...candidates.map(item => finiteNumber(item.currentLoad)))
  const targetIds = candidates.filter(item => finiteNumber(item.currentLoad) === minimumLoad).map(item => item.id)
  const searchIndex = eventIndexWhere(events, 'apps:grant-review:search_by_specialty', item => String(item.keyword || '').trim().toLowerCase() === query)
  const selectIndex = eventIndexWhere(events, 'apps:grant-review:verify_expert_profile', item => targetIds.includes(item.expertId), searchIndex + 1)
  const passed = Boolean(field) && targetIds.includes(store.selection?.expertId) && searchIndex >= 0 && selectIndex > searchIndex
  return booleanVerdict(passed, {
    actual: { query: store.expertSearchKeyword, expertId: store.selection?.expertId, eventOrder: [searchIndex, selectIndex] },
    expected: { fields: maximumFields, expertIds: targetIds, minimumLoad, ordered: true },
    reason: field ? 'wrong_least_loaded_expert' : 'wrong_dynamic_target',
  })
}

function grantFundingSortContract ({ store, initialStore, events }) {
  const initial = requireInitialStore(initialStore)
  const batchId = initial.selectedBatchId
  const orderedIds = [...(initial.byBatch?.[batchId]?.submissions || [])]
    .sort((left, right) => finiteNumber(left.requestedWan) - finiteNumber(right.requestedWan))
    .map(item => item.id)
  const sortIndex = eventIndexWhere(events, 'apps:grant-review:sort_submissions_by_funding', item => item.direction === 'asc')
  const passed = store.selectedBatchId === batchId
    && store.ui?.submissionSortBy === 'funding'
    && store.ui?.submissionSortDir === 'asc'
    && sortIndex >= 0
  return booleanVerdict(passed, {
    actual: { batchId: store.selectedBatchId, sortBy: store.ui?.submissionSortBy, direction: store.ui?.submissionSortDir, sortEvent: sortIndex >= 0 },
    expected: { batchId, sortBy: 'funding', direction: 'asc', orderedSubmissionIds: orderedIds },
    reason: 'funding_sort_not_applied',
  })
}

function grantRoundTotal (rubric) {
  const weights = { innovation: 0.28, feasibility: 0.24, team: 0.18, budget: 0.12, ethics: 0.18 }
  const total = Object.entries(weights).reduce((sum, [key, weight]) => sum + finiteNumber(rubric?.[key], 0) * weight, 0)
  return Math.round(total * 10) / 10
}

function grantTopSubmittedScoreContract ({ store, initialStore, events }) {
  const initial = requireInitialStore(initialStore)
  const rows = []
  for (const { batchId, bucket } of grantBatchEntries(initial)) {
    const round = bucket.scoring?.rounds?.['Initial Review']
    if (!round?.submitted) continue
    for (const [submissionId, byExpert] of Object.entries(round.scores || {})) {
      for (const [expertId, rubric] of Object.entries(byExpert || {})) rows.push({ batchId, submissionId, expertId, score: grantRoundTotal(rubric) })
    }
  }
  const maximum = Math.max(...rows.map(item => item.score))
  const targets = rows.filter(item => item.score === maximum)
  const target = targets.find(item => item.batchId === store.selectedBatchId && item.submissionId === store.selection?.submissionId && item.expertId === store.selection?.expertId)
  const viewIndex = eventIndexWhere(events, 'apps:grant-review:view_scoring_breakdown', item => item.round === 'Initial Review' && item.submissionId === target?.submissionId && item.expertId === target?.expertId)
  const passed = Boolean(target) && store.selection?.scoringRound === 'Initial Review' && viewIndex >= 0
  return booleanVerdict(passed, {
    actual: { batchId: store.selectedBatchId, round: store.selection?.scoringRound, submissionId: store.selection?.submissionId, expertId: store.selection?.expertId, viewed: viewIndex >= 0 },
    expected: { targets, round: 'Initial Review', score: maximum },
    reason: target ? 'scoring_breakdown_not_opened' : 'wrong_dynamic_target',
  })
}

function grantAuditFilterContract ({ store, initialStore, events }) {
  const initial = requireInitialStore(initialStore)
  const query = 'role'
  const level = 'warning'
  const matches = (initial.auditLogs || [])
    .filter(item => item.level === level && [item.userName, item.action, item.target, item.detail].join(' ').toLowerCase().includes(query))
    .sort((left, right) => Date.parse(right.timestamp) - Date.parse(left.timestamp))
  const target = matches[0]
  const navIndex = eventIndex(events, 'apps:grant-review:navigate_to_audit_log')
  const keywordIndex = eventIndexWhere(events, 'apps:grant-review:filter_audit_keyword', item => String(item.keyword || '').trim().toLowerCase() === query, navIndex + 1)
  const levelIndex = eventIndexWhere(events, 'apps:grant-review:filter_audit_level', item => item.level === level, navIndex + 1)
  const passed = Boolean(target)
    && String(store.auditKeyword || '').trim().toLowerCase() === query
    && store.auditLevel === level
    && navIndex >= 0 && keywordIndex > navIndex && levelIndex > navIndex
  return booleanVerdict(passed, {
    actual: { keyword: store.auditKeyword, level: store.auditLevel, eventOrder: [navIndex, keywordIndex, levelIndex] },
    expected: { keyword: query, level, visibleLogId: target?.id, timestamp: target?.timestamp },
    reason: target ? 'audit_filters_not_applied' : 'dynamic_target_unavailable',
  })
}

function grantKeywordOverlap (left, right) {
  const a = new Set((left || []).map(item => String(item).trim()).filter(Boolean))
  const b = new Set((right || []).map(item => String(item).trim()).filter(Boolean))
  if (!a.size || !b.size) return 0
  return [...a].filter(item => b.has(item)).length / Math.max(a.size, b.size)
}

function grantRecommendations (submission, experts, assignments) {
  const assigned = new Set((assignments || []).map(item => item.expertId))
  return (experts || []).filter(item => !assigned.has(item.id)).map((expert, index) => {
    const sameField = expert.fields?.includes(submission.field)
    const sameInstitution = expert.institution === submission.institution
    const heavyLoad = finiteNumber(expert.currentLoad) >= finiteNumber(expert.maxLoad)
    const applicantConflict = expert.blacklist?.includes(submission.applicant)
    const base = (sameField ? 0.55 : 0.22) + grantKeywordOverlap(submission.keywords, expert.keywords) * 0.42 + (sameInstitution ? -0.25 : 0.08)
    const penalty = (heavyLoad ? 0.5 : 0) + (applicantConflict ? 0.8 : 0)
    return { expert, index, score: Math.max(0, Math.min(1, base - penalty)), heavyLoad, conflict: sameInstitution || applicantConflict }
  }).sort((left, right) => right.score - left.score || left.index - right.index)
}

function grantSecondaryReviewerContract ({ store, initialStore, events }) {
  const initial = requireInitialStore(initialStore)
  const candidates = []
  for (const { batchId, bucket } of grantBatchEntries(initial)) {
    for (const submission of bucket.submissions || []) {
      const assignments = (bucket.assignments || []).filter(item => item.submissionId === submission.id)
      if (assignments.length !== 1 || submission.acceptanceStatus !== 'Pending Acceptance') continue
      const recommendation = grantRecommendations(submission, bucket.experts, assignments).find(item => !item.heavyLoad && !item.conflict)
      if (recommendation) candidates.push({ batchId, submission, assignments, recommendation })
    }
  }
  const target = candidates[0]
  const currentBucket = store.byBatch?.[target?.batchId]
  const currentSubmission = currentBucket?.submissions?.find(item => item.id === target?.submission?.id)
  const newAssignments = target ? newItems(currentBucket?.assignments, initial.byBatch[target.batchId].assignments) : []
  const assignment = newAssignments.find(item => item.submissionId === target?.submission?.id && item.expertId === target?.recommendation?.expert?.id && item.role === 'Secondary')
  const totalNewAssignments = grantBatchEntries(store).reduce((sum, { batchId, bucket }) => sum + newItems(bucket.assignments, initial.byBatch?.[batchId]?.assignments || []).length, 0)
  const approveIndex = eventIndexWhere(events, 'apps:grant-review:update_acceptance', item => item.submissionId === target?.submission?.id && item.status === 'Approved')
  const assignIndex = eventIndexWhere(events, 'apps:grant-review:add_assignment', item => item.submissionId === target?.submission?.id && item.expertId === target?.recommendation?.expert?.id && item.role === 'Secondary', approveIndex + 1)
  const secondaryIndex = eventIndexWhere(events, 'apps:grant-review:assign_secondary_reviewer', item => item.submissionId === target?.submission?.id && item.expertId === target?.recommendation?.expert?.id, assignIndex + 1)
  const notifyIndex = eventIndexWhere(events, 'apps:grant-review:send_reviewer_notification', item => item.submissionId === target?.submission?.id && item.expertId === target?.recommendation?.expert?.id, secondaryIndex + 1)
  const passed = Boolean(target)
    && store.selectedBatchId === target.batchId
    && currentSubmission?.acceptanceStatus === 'Approved'
    && newAssignments.length === 1
    && totalNewAssignments === 1
    && Boolean(assignment)
    && approveIndex >= 0 && assignIndex > approveIndex && secondaryIndex > assignIndex && notifyIndex > secondaryIndex
  return booleanVerdict(passed, {
    actual: { batchId: store.selectedBatchId, submissionId: currentSubmission?.id, status: currentSubmission?.acceptanceStatus, newAssignments, totalNewAssignments, eventOrder: [approveIndex, assignIndex, secondaryIndex, notifyIndex] },
    expected: { batchId: target?.batchId, submissionId: target?.submission?.id, expertId: target?.recommendation?.expert?.id, matchScore: target?.recommendation?.score, role: 'Secondary', status: 'Approved', newAssignmentCount: 1, notified: true, ordered: true },
    reason: target ? 'secondary_reviewer_workflow_incomplete' : 'dynamic_target_unavailable',
  })
}

function habitFocusExpansionContract ({ store, initialStore, events }) {
  const initial = requireInitialStore(initialStore)
  const counts = countBy(initial.habits, item => item.group)
  const maximumCount = Math.max(...counts.values())
  const largestGroups = [...counts.entries()].filter(([, count]) => count === maximumCount).map(([group]) => group)
  const target = initial.habits.find(item => item.id === store.focus)
  const groupHabits = target ? initial.habits.filter(item => item.group === target.group) : []
  const maximumStreak = Math.max(...groupHabits.map(item => finiteNumber(item.streak)))
  const targetIds = groupHabits.filter(item => finiteNumber(item.streak) === maximumStreak).map(item => item.id)
  const currentTarget = store.habits.find(item => item.id === target?.id)
  const created = newItems(store.habits, initial.habits)
  const newHabit = created[0]
  const focusIndex = eventIndexWhere(events, 'apps:habit:set_focus', item => item.id === target?.id)
  const targetIndex = eventIndexWhere(events, 'apps:habit:update_target', item => item.id === target?.id && finiteNumber(item.target) !== finiteNumber(target?.target), focusIndex + 1)
  const noteIndex = eventIndexWhere(events, 'apps:habit:update_note', item => item.id === target?.id, targetIndex + 1)
  const createIndex = eventIndexWhere(events, 'apps:habit:create_habit', item => item.id === newHabit?.id, noteIndex + 1)
  const completeIndex = eventIndexWhere(events, 'apps:habit:complete_checkin', item => item.id === newHabit?.id, createIndex + 1)
  const passed = Boolean(target)
    && largestGroups.includes(target.group)
    && targetIds.includes(target.id)
    && finiteNumber(currentTarget?.target) !== finiteNumber(target.target)
    && String(currentTarget?.note || '').trim().length > 0
    && String(currentTarget?.note || '') !== String(target.note || '')
    && currentTarget?.doneToday === true
    && created.length === 1
    && newHabit?.group === target.group
    && String(newHabit?.name || '').trim().length > 0
    && newHabit?.doneToday === true
    && focusIndex >= 0 && targetIndex > focusIndex && noteIndex > targetIndex && createIndex > noteIndex && completeIndex > createIndex
  return booleanVerdict(passed, {
    actual: { focusId: store.focus, focusGroup: target?.group, focusTargetBefore: target?.target, focusTargetAfter: currentTarget?.target, focusNoteChanged: currentTarget?.note !== target?.note, focusDoneToday: currentTarget?.doneToday, newHabits: created.map(item => ({ id: item.id, name: item.name, group: item.group, doneToday: item.doneToday })), eventOrder: [focusIndex, targetIndex, noteIndex, createIndex, completeIndex] },
    expected: { largestGroups, groupCount: maximumCount, focusIds: targetIds, maximumStreak, changedTarget: true, changedNonemptyNote: true, focusDoneToday: true, oneNewSameGroupHabitDoneToday: true, ordered: true },
    reason: targetIds.includes(target?.id) ? 'focus_habit_expansion_incomplete' : 'wrong_dynamic_target',
  })
}

function incidentGradeEscalationContract ({ store, initialStore, events }) {
  const initial = requireInitialStore(initialStore)
  const rank = { I: 1, II: 2, III: 3, IV: 4 }
  const maximum = Math.max(...initial.events.map(item => rank[item.currentGrade] || 0))
  const targets = initial.events.filter(item => rank[item.currentGrade] === maximum)
  const target = targets.find(item => item.id === store.selectedEventId)
  const current = store.events.find(item => item.id === target?.id)
  const expectedGrade = target ? Object.keys(rank).find(key => rank[key] === rank[target.currentGrade] - 1) : undefined
  const newHistory = target ? (current?.gradeHistory || []).slice(0, Math.max(0, (current?.gradeHistory || []).length - (target.gradeHistory || []).length)) : []
  const otherGradesUnchanged = initial.events.every(item => item.id === target?.id || store.events.find(currentEvent => currentEvent.id === item.id)?.currentGrade === item.currentGrade)
  const viewIndex = eventIndexWhere(events, 'apps:incident-command:view_event', item => item.eventId === target?.id)
  const adjustIndex = eventIndexWhere(events, 'apps:incident-command:adjust_grade', item => item.eventId === target?.id && item.grade === expectedGrade, viewIndex + 1)
  const passed = Boolean(target)
    && current?.currentGrade === expectedGrade
    && current.gradeHistory.length === target.gradeHistory.length + 1
    && newHistory.length === 1
    && newHistory[0]?.grade === expectedGrade
    && String(newHistory[0]?.reason || '').trim().length > 0
    && otherGradesUnchanged
    && viewIndex >= 0 && adjustIndex > viewIndex
  return booleanVerdict(passed, {
    actual: { eventId: store.selectedEventId, resetGrade: target?.currentGrade, finalGrade: current?.currentGrade, newHistory, otherGradesUnchanged, eventOrder: [viewIndex, adjustIndex] },
    expected: { eventIds: targets.map(item => item.id), resetGrade: target?.currentGrade, finalGrade: expectedGrade, exactlyOneReasonedHistoryEntry: true, otherGradesUnchanged: true, ordered: true },
    reason: target ? 'grade_escalation_incomplete' : 'wrong_dynamic_target',
  })
}

function incidentRelationScore (source, candidate) {
  const common = (source.riskTags || []).filter(item => candidate.riskTags?.includes(item)).length
  const lat = finiteNumber(source.lat)
  const lng = finiteNumber(source.lng)
  const candidateLat = finiteNumber(candidate.lat)
  const candidateLng = finiteNumber(candidate.lng)
  let proximity = 0
  if ([lat, lng, candidateLat, candidateLng].every(Number.isFinite)) {
    const distance = Math.sqrt((lat - candidateLat) ** 2 + (lng - candidateLng) ** 2)
    if (distance < 0.05) proximity = 20
    else if (distance < 0.1) proximity = 10
  }
  return common * 10 + proximity
}

function incidentRelationshipOrchestrationContract ({ store, initialStore, events }) {
  const initial = requireInitialStore(initialStore)
  const source = initial.events.find(item => (item.relatedEvents || []).length === 0 && initial.events.some(candidate => candidate.id !== item.id && incidentRelationScore(item, candidate) > 0))
  const suggestion = source
    ? initial.events.filter(item => item.id !== source.id).map((item, index) => ({ item, index, score: incidentRelationScore(source, item) })).filter(item => item.score > 0).sort((left, right) => right.score - left.score || left.index - right.index)[0]?.item
    : null
  const pair = [source, suggestion].filter(Boolean)
  const unfinishedCount = event => initial.collaboration.tasks.filter(item => item.eventId === event.id && item.status !== 'Completed').length
  const taskEvent = [...pair].sort((left, right) => unfinishedCount(right) - unfinishedCount(left) || initial.events.indexOf(left) - initial.events.indexOf(right))[0]
  const priority = { P0: 0, P1: 1, P2: 2, P3: 3 }
  const targetTask = initial.collaboration.tasks
    .filter(item => item.eventId === taskEvent?.id && item.status !== 'Completed')
    .sort((left, right) => (priority[left.priority] ?? 9) - (priority[right.priority] ?? 9) || minutesFromClock(left.dueAt) - minutesFromClock(right.dueAt))[0]
  const expectedStatus = nextStatus(targetTask?.status, initial.collaboration.statusFlow || [])
  const initialPlan = initial.dispatchPlans.find(item => item.eventId === taskEvent?.id)
  const targetNode = initialPlan?.nodes?.find(item => item.critical && !String(item.actualAt || '').trim())
  const requiredNodeIds = new Set([targetNode?.id, ...(targetNode?.dependencies || []).filter(id => !String(initialPlan.nodes.find(item => item.id === id)?.actualAt || '').trim())].filter(Boolean))
  const currentSource = store.events.find(item => item.id === source?.id)
  const currentSuggestion = store.events.find(item => item.id === suggestion?.id)
  const exactRelationships = initial.events.every(item => {
    const expected = new Set(item.relatedEvents || [])
    if (item.id === source?.id) expected.add(suggestion?.id)
    if (item.id === suggestion?.id) expected.add(source?.id)
    const actual = new Set(store.events.find(current => current.id === item.id)?.relatedEvents || [])
    return expected.size === actual.size && [...expected].every(id => actual.has(id))
  })
  const currentTask = store.collaboration.tasks.find(item => item.id === targetTask?.id)
  const exactTaskChanges = initial.collaboration.tasks.every(item => {
    const current = store.collaboration.tasks.find(candidate => candidate.id === item.id)
    return current?.status === (item.id === targetTask?.id ? expectedStatus : item.status)
  })
  const currentPlan = store.dispatchPlans.find(item => item.eventId === taskEvent?.id)
  const exactNodeChanges = (initialPlan?.nodes || []).every(item => {
    const current = currentPlan?.nodes?.find(candidate => candidate.id === item.id)
    return requiredNodeIds.has(item.id) ? Boolean(String(current?.actualAt || '').trim()) : current?.actualAt === item.actualAt
  })
  const forwardIndex = eventIndexWhere(events, 'apps:incident-command:add_related_event', item => item.eventId === source?.id && item.relatedEventId === suggestion?.id)
  const reverseIndex = eventIndexWhere(events, 'apps:incident-command:add_related_event', item => item.eventId === suggestion?.id && item.relatedEventId === source?.id)
  const linksDoneIndex = Math.max(forwardIndex, reverseIndex)
  const taskIndex = eventIndexWhere(events, 'apps:incident-command:advance_task', item => item.taskId === targetTask?.id && item.status === expectedStatus, linksDoneIndex + 1)
  const nodeIndex = eventIndexWhere(events, 'apps:incident-command:mark_dispatch_node', item => item.nodeId === targetNode?.id, taskIndex + 1)
  const passed = Boolean(source && suggestion && targetTask && targetNode)
    && currentSource?.relatedEvents?.includes(suggestion.id)
    && currentSuggestion?.relatedEvents?.includes(source.id)
    && exactRelationships
    && currentTask?.status === expectedStatus
    && exactTaskChanges
    && exactNodeChanges
    && forwardIndex >= 0 && reverseIndex >= 0 && taskIndex > linksDoneIndex && nodeIndex > taskIndex
  return booleanVerdict(passed, {
    actual: { sourceId: source?.id, suggestionId: suggestion?.id, bidirectional: currentSource?.relatedEvents?.includes(suggestion?.id) && currentSuggestion?.relatedEvents?.includes(source?.id), exactRelationships, taskId: currentTask?.id, taskStatus: currentTask?.status, exactTaskChanges, completedRequiredNodeIds: [...requiredNodeIds].filter(id => currentPlan?.nodes?.find(item => item.id === id)?.actualAt), exactNodeChanges, eventOrder: [forwardIndex, reverseIndex, taskIndex, nodeIndex] },
    expected: { sourceId: source?.id, suggestionId: suggestion?.id, bidirectional: true, relationScore: source && suggestion ? incidentRelationScore(source, suggestion) : null, taskEventId: taskEvent?.id, taskId: targetTask?.id, taskStatus: expectedStatus, requiredNodeIds: [...requiredNodeIds], noOtherChanges: true, ordered: true },
    reason: source && suggestion ? 'relationship_task_dispatch_workflow_incomplete' : 'dynamic_target_unavailable',
  })
}

function inventorySortedLowItems (initial) {
  const result = (initial.items || []).filter(item => finiteNumber(item.stock) < finiteNumber(item.threshold))
  if (initial.sortBy === 'name') result.sort((left, right) => String(left.name).localeCompare(String(right.name)))
  else if (initial.sortBy === 'risk') result.sort((left, right) => (finiteNumber(left.stock) - finiteNumber(left.threshold)) - (finiteNumber(right.stock) - finiteNumber(right.threshold)))
  else result.sort((left, right) => finiteNumber(left.stock) - finiteNumber(right.stock))
  return result
}

function inventoryRestockEvidence (store, initial, target) {
  const current = store.items.find(item => item.id === target?.id)
  const logs = newItems(store.stockLogs, initial.stockLogs)
  const gap = finiteNumber(target?.threshold) - finiteNumber(target?.stock)
  const log = logs.find(item => item.itemId === target?.id && finiteNumber(item.before) === finiteNumber(target?.stock) && finiteNumber(item.after) === finiteNumber(target?.threshold))
  return { current, logs, gap, log }
}

function inventoryFirstLowRestockContract ({ store, initialStore, events }) {
  const initial = requireInitialStore(initialStore)
  const target = inventorySortedLowItems(initial)[0]
  const evidence = inventoryRestockEvidence(store, initial, target)
  const filterIndex = eventIndexWhere(events, 'apps:inventory:set_low_filter', item => item.filter === 'low')
  const visitIndex = eventIndexWhere(events, 'apps:inventory:visit_item_detail', item => item.id === target?.id, filterIndex + 1)
  const restockIndex = eventIndexWhere(events, 'apps:inventory:adjust_stock_to_threshold', item => item.id === target?.id && finiteNumber(item.delta) === evidence.gap, visitIndex + 1)
  const passed = Boolean(target)
    && store.filter === 'low'
    && store.lastVisitedItemId === target.id
    && finiteNumber(evidence.current?.stock) === finiteNumber(target.threshold)
    && evidence.logs.length === 1
    && Boolean(evidence.log)
    && finiteNumber(store.safetyAdjustCount) === finiteNumber(initial.safetyAdjustCount) + 1
    && filterIndex >= 0 && visitIndex > filterIndex && restockIndex > visitIndex
  return booleanVerdict(passed, {
    actual: { filter: store.filter, visitedItemId: store.lastVisitedItemId, stock: evidence.current?.stock, newLogs: evidence.logs, safetyAdjustDelta: finiteNumber(store.safetyAdjustCount) - finiteNumber(initial.safetyAdjustCount), eventOrder: [filterIndex, visitIndex, restockIndex] },
    expected: { itemId: target?.id, resetStock: target?.stock, threshold: target?.threshold, delta: evidence.gap, oneExactLog: true, safetyAdjustDelta: 1, ordered: true },
    reason: target ? 'first_low_stock_restock_incomplete' : 'dynamic_target_unavailable',
  })
}

function inventoryMaximumGapRestockContract ({ store, initialStore, events }) {
  const initial = requireInitialStore(initialStore)
  const understocked = initial.items.filter(item => finiteNumber(item.stock) < finiteNumber(item.threshold))
  const maximum = Math.max(...understocked.map(item => finiteNumber(item.threshold) - finiteNumber(item.stock)))
  const target = understocked.find(item => finiteNumber(item.threshold) - finiteNumber(item.stock) === maximum)
  const evidence = inventoryRestockEvidence(store, initial, target)
  const otherStocksUnchanged = initial.items.every(item => item.id === target?.id || finiteNumber(store.items.find(current => current.id === item.id)?.stock) === finiteNumber(item.stock))
  const identifyIndex = eventIndexWhere(events, 'apps:inventory:identify_critical_item', item => item.itemId === target?.id && finiteNumber(item.gap) === maximum)
  const visitIndex = eventIndexWhere(events, 'apps:inventory:visit_item_detail', item => item.id === target?.id, identifyIndex + 1)
  const restockIndex = eventIndexWhere(events, 'apps:inventory:adjust_stock_to_threshold', item => item.id === target?.id && finiteNumber(item.delta) === maximum, visitIndex + 1)
  const verifyIndex = eventIndexWhere(events, 'apps:inventory:verify_stock_equals_threshold', item => (item.id === target?.id || item.itemId === target?.id) && item.matches !== false, restockIndex + 1)
  const passed = Boolean(target)
    && store.lastVisitedItemId === target.id
    && finiteNumber(evidence.current?.stock) === finiteNumber(target.threshold)
    && evidence.logs.length === 1 && Boolean(evidence.log)
    && otherStocksUnchanged
    && identifyIndex >= 0 && visitIndex > identifyIndex && restockIndex > visitIndex && verifyIndex > restockIndex
  return booleanVerdict(passed, {
    actual: { visitedItemId: store.lastVisitedItemId, stock: evidence.current?.stock, newLogs: evidence.logs, otherStocksUnchanged, eventOrder: [identifyIndex, visitIndex, restockIndex, verifyIndex] },
    expected: { itemId: target?.id, maximumGap: maximum, threshold: target?.threshold, oneExactLog: true, otherStocksUnchanged: true, ordered: true },
    reason: target ? 'maximum_gap_restock_incomplete' : 'dynamic_target_unavailable',
  })
}

function inventoryDominantCategoryContract ({ store, initialStore, events }) {
  const initial = requireInitialStore(initialStore)
  const counts = countBy(initial.items, item => item.category)
  const maximum = Math.max(...counts.values())
  const category = [...counts.entries()].find(([, count]) => count === maximum)?.[0]
  const first = [...initial.items.filter(item => item.category === category)].sort((left, right) => String(left.name).localeCompare(String(right.name)))[0]
  const filterIndex = eventIndexWhere(events, 'apps:inventory:set_category_filter', item => item.category === category)
  const identifyIndex = eventIndexWhere(events, 'apps:inventory:identify_dominant_category', item => item.category === category && finiteNumber(item.count) === maximum, filterIndex + 1)
  const sortIndex = eventIndexWhere(events, 'apps:inventory:set_name_sort', item => item.sortBy === 'name', identifyIndex + 1)
  const readIndex = eventIndexWhere(events, 'apps:inventory:read_first_item', item => item.itemId === first?.id && item.itemName === first?.name && finiteNumber(item.stock) === finiteNumber(first?.stock) && item.supplier === first?.supplier, sortIndex + 1)
  const passed = Boolean(first)
    && store.categoryFilter === category
    && store.sortBy === 'name'
    && filterIndex >= 0 && identifyIndex > filterIndex && sortIndex > identifyIndex && readIndex > sortIndex
  return booleanVerdict(passed, {
    actual: { category: store.categoryFilter, sortBy: store.sortBy, reportedItemId: readIndex >= 0 ? first?.id : null, eventOrder: [filterIndex, identifyIndex, sortIndex, readIndex] },
    expected: { category, count: maximum, sortBy: 'name', firstItem: first ? { id: first.id, name: first.name, stock: first.stock, supplier: first.supplier } : null, ordered: true },
    reason: store.categoryFilter === category ? 'first_sorted_item_not_read' : 'wrong_dynamic_target',
  })
}

function keywordOccurrences (conversation, keyword) {
  const escaped = String(keyword || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  if (!escaped) return 0
  const matcher = new RegExp(escaped, 'gi')
  return (conversation?.messages || []).reduce((count, message) => (
    count + (String(message?.content || '').match(matcher)?.length || 0)
  ), 0)
}

function keywordConversationTargets (conversations, keyword) {
  const rows = (conversations || []).map(item => ({ item, count: keywordOccurrences(item, keyword) }))
  const maximum = Math.max(0, ...rows.map(row => row.count))
  return {
    maximum,
    ids: rows.filter(row => row.count === maximum && maximum > 0).map(row => row.item.id),
  }
}

function budgetLargestExpenseContract ({ store, initialStore, events }) {
  const initial = requireInitialStore(initialStore)
  const initialExpenses = initial.entries.filter(item => item.type === 'expense')
  const maximum = Math.max(...initialExpenses.map(item => finiteNumber(item.amount, 0)))
  const targetIds = initialExpenses.filter(item => finiteNumber(item.amount, 0) === maximum).map(item => item.id)
  const visible = store.entries
    .filter(item => item.type === 'expense')
    .toSorted((left, right) => finiteNumber(right.amount, 0) - finiteNumber(left.amount, 0))
  const sortIndex = eventIndexWhere(events, 'apps:budget:set_sort', item => item.sortBy === 'amount')
  const filterIndex = eventIndexWhere(events, 'apps:budget:set_filter', item => item.filter === 'expense', sortIndex + 1)
  const insightIndex = eventIndex(events, 'apps:budget:view_insight', filterIndex + 1)
  const unchangedIds = store.entries.length === initial.entries.length
    && initial.entries.every(item => store.entries.some(current => current.id === item.id))
  const passed = targetIds.includes(visible[0]?.id)
    && store.sortBy === 'amount'
    && store.filter === 'expense'
    && unchangedIds
    && sortIndex >= 0
    && filterIndex > sortIndex
    && insightIndex > filterIndex
  return booleanVerdict(passed, {
    actual: { firstVisibleId: visible[0]?.id, sortBy: store.sortBy, filter: store.filter, unchangedIds, eventOrder: [sortIndex, filterIndex, insightIndex] },
    expected: { firstVisibleIds: targetIds, sortBy: 'amount', filter: 'expense', unchangedIds: true, orderedAnalysis: true },
    reason: targetIds.includes(visible[0]?.id) ? 'largest_expense_analysis_incomplete' : 'wrong_dynamic_target',
  })
}

function budgetSmallestExpenseDeletionContract ({ store, initialStore, events }) {
  const initial = requireInitialStore(initialStore)
  const initialExpenses = initial.entries.filter(item => item.type === 'expense')
  const minimum = Math.min(...initialExpenses.map(item => finiteNumber(item.amount, 0)))
  const targets = initialExpenses.filter(item => finiteNumber(item.amount, 0) === minimum)
  const targetIds = targets.map(item => item.id)
  const filterIndex = eventIndexWhere(events, 'apps:budget:filter_transactions', item => item.filter === 'expense')
  const deleteIndex = eventIndexWhere(events, 'apps:budget:delete_entry', item => targetIds.includes(item.id), filterIndex + 1)
  const deleted = deleteIndex >= 0 ? events[deleteIndex]?.payload || {} : {}
  const insightIndex = eventIndex(events, 'apps:budget:view_insight', deleteIndex + 1)
  const initialBalance = initial.entries.reduce((sum, item) => sum + (item.type === 'income' ? finiteNumber(item.amount, 0) : -finiteNumber(item.amount, 0)), 0)
  const currentBalance = store.entries.reduce((sum, item) => sum + (item.type === 'income' ? finiteNumber(item.amount, 0) : -finiteNumber(item.amount, 0)), 0)
  const passed = targetIds.includes(deleted.id)
    && deleted.type === 'expense'
    && finiteNumber(deleted.amount, 0) === minimum
    && store.entries.length === initial.entries.length - 1
    && !store.entries.some(item => item.id === deleted.id)
    && Math.abs((currentBalance - initialBalance) - minimum) < 1e-9
    && filterIndex >= 0
    && deleteIndex > filterIndex
    && insightIndex > deleteIndex
  return booleanVerdict(passed, {
    actual: { deletedId: deleted.id, deletedAmount: deleted.amount, entryDelta: store.entries.length - initial.entries.length, balanceDelta: currentBalance - initialBalance, eventOrder: [filterIndex, deleteIndex, insightIndex] },
    expected: { deletedIds: targetIds, deletedAmount: minimum, entryDelta: -1, balanceDelta: minimum, orderedVerification: true },
    reason: targetIds.includes(deleted.id) ? 'smallest_expense_deletion_incomplete' : 'wrong_dynamic_target',
  })
}

function budgetCategoryAlertContract ({ store, initialStore, events }) {
  const initial = requireInitialStore(initialStore)
  const spent = countAmountsBy(initial.entries.filter(item => item.type === 'expense'), item => item.category, item => item.amount)
  const candidates = Object.entries(initial.categoryCaps || {})
    .map(([category, cap]) => ({ category, cap: finiteNumber(cap, 0), spent: finiteNumber(spent.get(category), 0) }))
    .filter(item => item.cap > 0 && item.spent < item.cap)
  const maximumRatio = Math.max(...candidates.map(item => item.spent / item.cap))
  const targetCategories = candidates.filter(item => item.spent / item.cap === maximumRatio).map(item => item.category)
  const target = candidates.find(item => targetCategories.includes(item.category) && eventPayloads(events, 'apps:budget:view_category_trend').some(payload => payload.category === item.category))
  const category = target?.category
  const trendIndex = eventIndexWhere(events, 'apps:budget:view_category_trend', item => item.category === category)
  const recordRows = (Array.isArray(events) ? events : [])
    .map((event, index) => ({ event, index }))
    .filter(row => row.event?.name === 'apps:budget:record_expense')
  const targetRecords = recordRows.filter(row => row.event?.payload?.category === category && row.index > trendIndex)
  const alertIndex = eventIndexWhere(events, 'apps:budget:budget_alert', item => Array.isArray(item.categories) && item.categories.includes(category), targetRecords[0]?.index + 1)
  const capIndex = eventIndexWhere(events, 'apps:budget:set_category_cap', item => item.category === category, (targetRecords.at(-1)?.index ?? -1) + 1)
  const insightIndex = eventIndex(events, 'apps:budget:view_insight', capIndex + 1)
  const initialIds = new Set(initial.entries.map(item => item.id))
  const newExpenses = store.entries.filter(item => item.type === 'expense' && !initialIds.has(item.id))
  const newTotal = newExpenses.reduce((sum, item) => sum + finiteNumber(item.amount, 0), 0)
  const finalSpent = finiteNumber(target?.spent, 0) + newTotal
  const finalCap = finiteNumber(store.categoryCaps?.[category], 0)
  const passed = Boolean(category)
    && targetCategories.includes(category)
    && trendIndex >= 0
    && targetRecords.length === 3
    && recordRows.length === 3
    && newExpenses.length === 3
    && newExpenses.every(item => item.category === category)
    && finalSpent > finiteNumber(target?.cap, Number.POSITIVE_INFINITY)
    && alertIndex > targetRecords[0].index
    && capIndex > targetRecords.at(-1).index
    && finalCap >= finalSpent
    && !(store.overBudgetCategories || []).includes(category)
    && insightIndex > capIndex
  return booleanVerdict(passed, {
    actual: { category, targetRecords: targetRecords.length, newExpenseCategories: newExpenses.map(item => item.category), resetCap: target?.cap, finalSpent, finalCap, overBudget: (store.overBudgetCategories || []).includes(category), eventOrder: [trendIndex, targetRecords.map(row => row.index), alertIndex, capIndex, insightIndex] },
    expected: { categories: targetCategories, targetRecords: 3, finalSpentAboveResetCap: true, finalCapAtLeastFinalSpent: true, overBudget: false, orderedWorkflow: true },
    reason: targetCategories.includes(category) ? 'category_alert_resolution_incomplete' : 'wrong_dynamic_target',
  })
}

function cipherCommonLetterSearchContract ({ store, initialStore, events }) {
  const initial = requireInitialStore(initialStore)
  const targetLetters = extremeKeysByCount(initial.entries, item => String(item.title || '').trim().charAt(0).toLowerCase(), 'max')
  const query = String(store.searchQuery || '').trim().toLowerCase()
  const matchingIds = initial.entries
    .filter(item => [item.title, item.username].join(' ').toLowerCase().includes(query))
    .map(item => item.id)
  const searchIndex = eventIndex(events, 'apps:cipher-grid:search_entries')
  const openIndex = eventIndexWhere(events, 'apps:cipher-grid:open_entry', item => matchingIds.includes(item.entryId), searchIndex + 1)
  const viewedIndex = eventIndexWhere(events, 'apps:cipher-grid:view_entry', item => item.entryId === store.selectedEntryId, openIndex + 1)
  const passed = targetLetters.includes(query)
    && matchingIds.length > 0
    && matchingIds.includes(store.selectedEntryId)
    && searchIndex >= 0
    && openIndex > searchIndex
    && viewedIndex > openIndex
  return booleanVerdict(passed, {
    actual: { query, selectedEntryId: store.selectedEntryId, matchingIds, eventOrder: [searchIndex, openIndex, viewedIndex] },
    expected: { queries: targetLetters, selectedEntryInSearchResults: true, orderedSearchOpenView: true },
    reason: targetLetters.includes(query) ? 'searched_entry_not_opened_and_viewed' : 'wrong_dynamic_target',
  })
}

function cipherFirstEntryCopyContract ({ store, initialStore, events }, field, requireSnapshot) {
  const initial = requireInitialStore(initialStore)
  const target = cipherActiveEntries(initial)[0]
  const openIndex = eventIndexWhere(events, 'apps:cipher-grid:open_entry', item => item.entryId === target?.id)
  const copyIndex = eventIndexWhere(events, 'apps:cipher-grid:copy_field', item => item.entryId === target?.id && item.field === field, openIndex + 1)
  const snapshotIndex = eventIndex(events, 'apps:cipher-grid:capture_snapshot', copyIndex + 1)
  const current = store.entries.find(item => item.id === target?.id)
  const reset = initial.entries.find(item => item.id === target?.id)
  const copyDelta = finiteNumber(current?.copyCount, 0) - finiteNumber(reset?.copyCount, 0)
  const passed = Boolean(target)
    && store.selectedEntryId === target.id
    && copyDelta === 1
    && openIndex >= 0
    && copyIndex > openIndex
    && (!requireSnapshot || snapshotIndex > copyIndex)
  return booleanVerdict(passed, {
    actual: { selectedEntryId: store.selectedEntryId, copyDelta, field, eventOrder: [openIndex, copyIndex, snapshotIndex] },
    expected: { selectedEntryId: target?.id, copyDelta: 1, field, snapshotAfterCopy: requireSnapshot },
    reason: store.selectedEntryId === target?.id ? 'first_entry_copy_workflow_incomplete' : 'wrong_dynamic_target',
  })
}

function cipherLargestGroupContract ({ store, initialStore, events }) {
  const initial = requireInitialStore(initialStore)
  const counts = initial.groups.map(group => ({
    id: group.id,
    count: initial.entries.filter(entry => cipherDescendants(group.id, initial.groups).has(entry.groupId)).length,
  }))
  const maximum = Math.max(...counts.map(item => item.count))
  const targetIds = counts.filter(item => item.count === maximum).map(item => item.id)
  const openIndex = eventIndexWhere(events, 'apps:cipher-grid:open_group', item => targetIds.includes(item.groupId))
  return booleanVerdict(targetIds.includes(store.selectedGroupId) && openIndex >= 0, {
    actual: { selectedGroupId: store.selectedGroupId, openIndex },
    expected: { selectedGroupIds: targetIds, maximumEntryCount: maximum },
    reason: 'wrong_dynamic_target',
  })
}

function cipherMostRecentCopyContract ({ store, initialStore, events }) {
  const initial = requireInitialStore(initialStore)
  const recentTime = item => Math.max(Date.parse(item.lastOpenedAt || '') || 0, Date.parse(item.lastCopiedAt || '') || 0, Date.parse(item.updatedAt || '') || 0)
  const maximum = Math.max(...initial.entries.map(recentTime))
  const targetIds = initial.entries.filter(item => recentTime(item) === maximum).map(item => item.id)
  const openIndex = eventIndexWhere(events, 'apps:cipher-grid:open_entry', item => targetIds.includes(item.entryId))
  const openedId = openIndex >= 0 ? events[openIndex]?.payload?.entryId : null
  const copyIndex = eventIndexWhere(events, 'apps:cipher-grid:copy_field', item => item.entryId === openedId && item.field === 'password', openIndex + 1)
  const current = store.entries.find(item => item.id === openedId)
  const reset = initial.entries.find(item => item.id === openedId)
  const copyActivity = (store.activityLog || []).some(item => item.type === 'copy' && item.entryId === openedId)
  const passed = targetIds.includes(openedId)
    && store.selectedEntryId === openedId
    && finiteNumber(current?.copyCount, 0) === finiteNumber(reset?.copyCount, 0) + 1
    && copyIndex > openIndex
    && copyActivity
  return booleanVerdict(passed, {
    actual: { openedId, selectedEntryId: store.selectedEntryId, copyIndex, copyActivity },
    expected: { openedIds: targetIds, copiedField: 'password', copyDelta: 1, activityRecorded: true },
    reason: targetIds.includes(openedId) ? 'recent_password_copy_incomplete' : 'wrong_dynamic_target',
  })
}

function cipherRiskCurationContract ({ store, initialStore, events }) {
  const initial = requireInitialStore(initialStore)
  const highRiskIds = cipherHighRiskIds(initial.entries)
  const initiallyNotFavorite = highRiskIds.filter(id => initial.entries.find(item => item.id === id)?.favorite !== true)
  const favoriteRows = (Array.isArray(events) ? events : [])
    .map((event, index) => ({ event, index }))
    .filter(row => row.event?.name === 'apps:cipher-grid:toggle_favorite' && row.event?.payload?.favorite === true && initiallyNotFavorite.includes(row.event?.payload?.entryId))
  const allFavorite = highRiskIds.length > 0 && highRiskIds.every(id => store.entries.find(item => item.id === id)?.favorite === true)
  const lastFavoriteIndex = favoriteRows.reduce((maximum, row) => Math.max(maximum, row.index), -1)
  const snapshotIndex = eventIndex(events, 'apps:cipher-grid:capture_snapshot', lastFavoriteIndex + 1)
  const counts = initial.groups.map(group => ({ id: group.id, count: initial.entries.filter(entry => cipherDescendants(group.id, initial.groups).has(entry.groupId)).length }))
  const maximum = Math.max(...counts.map(item => item.count))
  const largestGroupIds = counts.filter(item => item.count === maximum).map(item => item.id)
  const groupIndex = eventIndexWhere(events, 'apps:cipher-grid:open_group', item => largestGroupIds.includes(item.groupId), snapshotIndex + 1)
  const sortIndex = eventIndexWhere(events, 'apps:cipher-grid:sort_entries', item => item.sortMode === 'title-asc', groupIndex + 1)
  const manualPoints = newItems(store.restorePoints, initial.restorePoints).filter(item => item.kind === 'manual')
  const passed = allFavorite
    && initiallyNotFavorite.every(id => favoriteRows.some(row => row.event.payload.entryId === id))
    && manualPoints.length >= 1
    && snapshotIndex > lastFavoriteIndex
    && largestGroupIds.includes(store.selectedGroupId)
    && groupIndex > snapshotIndex
    && store.sortMode === 'title-asc'
    && sortIndex > groupIndex
  return booleanVerdict(passed, {
    actual: { highRiskIds, favoritedEventIds: favoriteRows.map(row => row.event.payload.entryId), manualPoints: manualPoints.length, selectedGroupId: store.selectedGroupId, sortMode: store.sortMode, eventOrder: [lastFavoriteIndex, snapshotIndex, groupIndex, sortIndex] },
    expected: { allHighRiskFavorite: true, newlyFavoritedIds: initiallyNotFavorite, manualSnapshot: true, largestGroupIds, sortMode: 'title-asc' },
    reason: allFavorite ? 'risk_curation_tail_incomplete' : 'high_risk_entries_not_favorited',
  })
}

function clinicHighestRatedContract ({ store, initialStore, events }) {
  const initial = requireInitialStore(initialStore)
  const maximum = Math.max(...initial.doctors.map(item => finiteNumber(item.rating, 0)))
  const targetIds = initial.doctors.filter(item => finiteNumber(item.rating, 0) === maximum).map(item => item.id)
  const selectIndex = eventIndexWhere(events, 'apps:clinic-visit:select_doctor', item => targetIds.includes(item.doctorId))
  const detailIndex = eventIndexWhere(events, 'apps:clinic-visit:view_doctor_detail', item => item.doctorId === store.selectedDoctorId, selectIndex)
  return booleanVerdict(targetIds.includes(store.selectedDoctorId) && selectIndex >= 0 && detailIndex >= selectIndex, {
    actual: { selectedDoctorId: store.selectedDoctorId, eventOrder: [selectIndex, detailIndex] },
    expected: { selectedDoctorIds: targetIds, rating: maximum, detailViewed: true },
    reason: 'wrong_dynamic_target',
  })
}

function clinicRarestSpecialtyContract ({ store, initialStore, events }) {
  const initial = requireInitialStore(initialStore)
  const targetSpecialties = extremeKeysByCount(initial.doctors, item => item.specialty, 'min')
  const specialty = store.filters?.specialty
  const expectedCount = initial.doctors.filter(item => item.specialty === specialty).length
  const filterIndex = eventIndexWhere(events, 'apps:clinic-visit:set_filter', item => item.specialty === specialty)
  const specialtyIndex = eventIndexWhere(events, 'apps:clinic-visit:set_specialty_filter', item => item.specialty === specialty, filterIndex)
  const visibleCount = store.doctors.filter(item => item.specialty === specialty).length
  return booleanVerdict(targetSpecialties.includes(specialty) && expectedCount === visibleCount && filterIndex >= 0 && specialtyIndex >= filterIndex, {
    actual: { specialty, visibleCount, eventOrder: [filterIndex, specialtyIndex] },
    expected: { specialties: targetSpecialties, doctorCount: expectedCount, filterApplied: true },
    reason: 'wrong_dynamic_target',
  })
}

function clinicAlphabeticalLastContract ({ store, initialStore, events }) {
  const initial = requireInitialStore(initialStore)
  const sorted = [...initial.doctors].sort((left, right) => String(right.name || '').localeCompare(String(left.name || '')))
  const maximumName = sorted[0]?.name
  const targetIds = initial.doctors.filter(item => item.name === maximumName).map(item => item.id)
  const selectIndex = eventIndexWhere(events, 'apps:clinic-visit:select_doctor', item => targetIds.includes(item.doctorId))
  const detailIndex = eventIndexWhere(events, 'apps:clinic-visit:view_doctor_detail', item => targetIds.includes(item.doctorId), selectIndex)
  const passed = targetIds.includes(store.selectedDoctorId)
    && store.slots.length > 0
    && selectIndex >= 0
    && detailIndex >= selectIndex
  return booleanVerdict(passed, {
    actual: { selectedDoctorId: store.selectedDoctorId, slotCount: store.slots.length, eventOrder: [selectIndex, detailIndex] },
    expected: { selectedDoctorIds: targetIds, name: maximumName, slotCountPositive: true },
    reason: targetIds.includes(store.selectedDoctorId) ? 'doctor_detail_slots_not_loaded' : 'wrong_dynamic_target',
  })
}

function clinicShortlistContract ({ store, initialStore, events }) {
  const initial = requireInitialStore(initialStore)
  const comparedIds = [...new Set(store.comparedDoctorIds || [])]
  const compared = comparedIds.map(id => store.doctors.find(item => item.id === id)).filter(Boolean)
  const specialties = new Set(compared.map(item => item.specialty))
  const maximum = Math.max(...compared.map(item => finiteNumber(item.rating, 0)))
  const bestIds = compared.filter(item => finiteNumber(item.rating, 0) === maximum).map(item => item.id)
  const compareRows = (Array.isArray(events) ? events : []).map((event, index) => ({ event, index })).filter(row => row.event?.name === 'apps:clinic-visit:compare_doctor' && comparedIds.includes(row.event?.payload?.doctorId))
  const lastCompareIndex = compareRows.at(-1)?.index ?? -1
  const selectIndex = eventIndexWhere(events, 'apps:clinic-visit:select_doctor', item => bestIds.includes(item.doctorId), lastCompareIndex + 1)
  const snapshotIndex = eventIndex(events, 'apps:clinic-visit:capture_snapshot', selectIndex + 1)
  const manualSnapshots = newItems(store.actionHistory, initial.actionHistory).filter(item => item.reason === 'manual_snapshot')
  const passed = comparedIds.length === 3
    && specialties.size === 3
    && compareRows.length >= 3
    && bestIds.includes(store.selectedDoctorId)
    && selectIndex > lastCompareIndex
    && snapshotIndex > selectIndex
    && manualSnapshots.length >= 1
  return booleanVerdict(passed, {
    actual: { comparedIds, specialtyCount: specialties.size, selectedDoctorId: store.selectedDoctorId, manualSnapshots: manualSnapshots.length, eventOrder: [compareRows.map(row => row.index), selectIndex, snapshotIndex] },
    expected: { compareCount: 3, distinctSpecialties: 3, selectedDoctorIds: bestIds, manualSnapshotAfterSelection: true },
    reason: bestIds.includes(store.selectedDoctorId) ? 'doctor_shortlist_snapshot_incomplete' : 'wrong_dynamic_target',
  })
}

function clinicCancellationRebookContract ({ store, initialStore, events }) {
  const initial = requireInitialStore(initialStore)
  const cancelledDoctorId = initial.booking?.doctorId
  const cancelledBookingId = initial.booking?.bookingId
  const alternatives = initial.doctors.filter(item => item.id !== cancelledDoctorId)
  const maximum = Math.max(...alternatives.map(item => finiteNumber(item.rating, 0)))
  const targetDoctorIds = alternatives.filter(item => finiteNumber(item.rating, 0) === maximum).map(item => item.id)
  const cancelIndex = eventIndexWhere(events, 'apps:clinic-visit:cancel_booking', item => item.bookingId === cancelledBookingId)
  const doctorIndex = eventIndexWhere(events, 'apps:clinic-visit:select_doctor', item => targetDoctorIds.includes(item.doctorId), cancelIndex + 1)
  const availableSlots = store.slots.filter(item => finiteNumber(item.remaining, 0) > 0)
  const earliest = Math.min(...availableSlots.map(item => Date.parse(item.datetime)))
  const slotIds = availableSlots.filter(item => Date.parse(item.datetime) === earliest).map(item => item.id)
  const slotIndex = eventIndexWhere(events, 'apps:clinic-visit:select_slot', item => slotIds.includes(item.slotId), doctorIndex + 1)
  const submitIndex = eventIndexWhere(events, 'apps:clinic-visit:submit_booking', item => targetDoctorIds.includes(item.doctorId) && slotIds.includes(item.slotId), slotIndex + 1)
  const passed = Boolean(cancelledBookingId)
    && targetDoctorIds.includes(store.selectedDoctorId)
    && slotIds.includes(store.selectedSlotId)
    && store.bookingAction === 'created'
    && store.booking?.doctorId === store.selectedDoctorId
    && store.booking?.slotId === store.selectedSlotId
    && cancelIndex >= 0
    && doctorIndex > cancelIndex
    && slotIndex > doctorIndex
    && submitIndex > slotIndex
  return booleanVerdict(passed, {
    actual: { cancelledBookingId, selectedDoctorId: store.selectedDoctorId, selectedSlotId: store.selectedSlotId, bookingAction: store.bookingAction, eventOrder: [cancelIndex, doctorIndex, slotIndex, submitIndex] },
    expected: { cancelledBookingId, alternativeDoctorIds: targetDoctorIds, earliestSlotIds: slotIds, bookingAction: 'created' },
    reason: targetDoctorIds.includes(store.selectedDoctorId) ? 'cancellation_rebooking_incomplete' : 'wrong_dynamic_target',
  })
}

function clinicComparisonBookingContract ({ store, initialStore, events }) {
  requireInitialStore(initialStore)
  const comparedIds = [...new Set(store.comparedDoctorIds || [])]
  const compared = comparedIds.map(id => store.doctors.find(item => item.id === id)).filter(Boolean)
  const maximum = Math.max(...compared.map(item => finiteNumber(item.rating, 0)))
  const bestIds = compared.filter(item => finiteNumber(item.rating, 0) === maximum).map(item => item.id)
  const compareRows = (Array.isArray(events) ? events : []).map((event, index) => ({ event, index })).filter(row => row.event?.name === 'apps:clinic-visit:compare_doctor' && comparedIds.includes(row.event?.payload?.doctorId))
  const lastCompareIndex = compareRows.at(-1)?.index ?? -1
  const doctorIndex = eventIndexWhere(events, 'apps:clinic-visit:select_doctor', item => bestIds.includes(item.doctorId), lastCompareIndex + 1)
  const selectedSlot = store.slots.find(item => item.id === store.selectedSlotId)
  const slotIndex = eventIndexWhere(events, 'apps:clinic-visit:select_slot', item => item.slotId === store.selectedSlotId, doctorIndex + 1)
  const reminderModeIndex = eventIndexWhere(events, 'apps:clinic-visit:set_arrival_reminder', item => item.mode === '48h', slotIndex + 1)
  const reminderIndex = eventIndexWhere(events, 'apps:clinic-visit:set_reminder', item => item.enabled === true, slotIndex + 1)
  const precheckIndex = eventIndexWhere(events, 'apps:clinic-visit:run_insurance_precheck', item => item.pass === true && item.doctorId === store.selectedDoctorId && item.slotId === store.selectedSlotId, slotIndex + 1)
  const submitIndex = eventIndexWhere(events, 'apps:clinic-visit:submit_booking', item => item.doctorId === store.selectedDoctorId && item.slotId === store.selectedSlotId, Math.max(reminderModeIndex, reminderIndex, precheckIndex) + 1)
  const passed = comparedIds.length === 3
    && compared.length === 3
    && compareRows.length >= 3
    && bestIds.includes(store.selectedDoctorId)
    && selectedSlot?.remaining > 0
    && store.checklist.length > 0
    && store.checklist.every(item => item.done === true)
    && store.arrivalReminderMode === '48h'
    && store.reminderEnabled === true
    && store.insurancePrecheckPass === true
    && store.bookingAction === 'created'
    && doctorIndex > lastCompareIndex
    && slotIndex > doctorIndex
    && reminderModeIndex > slotIndex
    && reminderIndex > slotIndex
    && precheckIndex > slotIndex
    && submitIndex > Math.max(reminderModeIndex, reminderIndex, precheckIndex)
  return booleanVerdict(passed, {
    actual: { comparedIds, selectedDoctorId: store.selectedDoctorId, selectedSlotId: store.selectedSlotId, checklistDone: store.checklist.filter(item => item.done).length, reminderMode: store.arrivalReminderMode, reminderEnabled: store.reminderEnabled, insurancePrecheckPass: store.insurancePrecheckPass, bookingAction: store.bookingAction, eventOrder: [compareRows.map(row => row.index), doctorIndex, slotIndex, reminderModeIndex, reminderIndex, precheckIndex, submitIndex] },
    expected: { compareCount: 3, selectedDoctorIds: bestIds, availableSlot: true, checklistComplete: true, reminderMode: '48h', reminderEnabled: true, insurancePrecheckPass: true, bookingAction: 'created' },
    reason: bestIds.includes(store.selectedDoctorId) ? 'comparison_booking_preparation_incomplete' : 'wrong_dynamic_target',
  })
}

function drivingWeakCategoryStartContract ({ store, initialStore, events }) {
  const initial = requireInitialStore(initialStore)
  const categories = Array.isArray(initial.categories) ? initial.categories : Object.keys(initial.categoryStats || {})
  const ratio = category => {
    const stats = initial.categoryStats?.[category] || {}
    return finiteNumber(stats.answered, 0) > 0 ? finiteNumber(stats.correct, 0) / finiteNumber(stats.answered, 1) : 0
  }
  const minimum = Math.min(...categories.map(ratio))
  const targetCategories = categories.filter(category => ratio(category) === minimum)
  const selectIndex = eventIndexWhere(events, 'apps:driving-quiz:set_special_category', item => targetCategories.includes(item.category))
  const answerIndex = eventIndexWhere(events, 'apps:driving-quiz:answer_special_question', item => item.category === store.specialCategory, selectIndex + 1)
  const passed = targetCategories.includes(store.specialCategory)
    && Object.keys(store.specialSession?.answers || {}).length >= 1
    && selectIndex >= 0
    && answerIndex > selectIndex
  return booleanVerdict(passed, {
    actual: { specialCategory: store.specialCategory, answered: Object.keys(store.specialSession?.answers || {}).length, eventOrder: [selectIndex, answerIndex] },
    expected: { specialCategories: targetCategories, answeredAtLeast: 1 },
    reason: targetCategories.includes(store.specialCategory) ? 'special_practice_not_started' : 'wrong_dynamic_target',
  })
}

function drivingOldestFavoriteRemovalContract ({ store, initialStore, events }) {
  const initial = requireInitialStore(initialStore)
  const oldest = Math.min(...initial.favorites.map(item => Date.parse(item.addedAt) || 0))
  const targets = initial.favorites.filter(item => (Date.parse(item.addedAt) || 0) === oldest)
  const targetFingerprints = targets.map(item => item.fingerprint)
  const navIndex = eventIndex(events, 'apps:driving-quiz:navigate_to_favorites')
  const removeIndex = eventIndexWhere(events, 'apps:driving-quiz:toggle_favorite', item => item.favorite === false && targetFingerprints.includes(item.fingerprint), navIndex + 1)
  const removedFingerprint = removeIndex >= 0 ? events[removeIndex]?.payload?.fingerprint : null
  const passed = targetFingerprints.includes(removedFingerprint)
    && store.favorites.length === initial.favorites.length - 1
    && !store.favorites.some(item => item.fingerprint === removedFingerprint)
    && navIndex >= 0
    && removeIndex > navIndex
  return booleanVerdict(passed, {
    actual: { removedFingerprint, favoriteDelta: store.favorites.length - initial.favorites.length, eventOrder: [navIndex, removeIndex] },
    expected: { removedFingerprints: targetFingerprints, favoriteDelta: -1 },
    reason: 'wrong_dynamic_target',
  })
}

function drivingBestExamContract ({ initialStore, events }) {
  const initial = requireInitialStore(initialStore)
  const maximum = Math.max(...initial.examHistory.map(item => finiteNumber(item.score, 0)))
  const targetIds = initial.examHistory.filter(item => finiteNumber(item.score, 0) === maximum).map(item => item.id)
  const navIndex = eventIndex(events, 'apps:driving-quiz:navigate_to_exam_history')
  const detailIndex = eventIndexWhere(events, 'apps:driving-quiz:view_exam_breakdown', item => targetIds.includes(item.examId) && finiteNumber(item.score, -1) === maximum, navIndex + 1)
  const passed = navIndex >= 0 && detailIndex > navIndex
  return booleanVerdict(passed, {
    actual: { viewedExamId: detailIndex >= 0 ? events[detailIndex]?.payload?.examId : null, viewedScore: detailIndex >= 0 ? events[detailIndex]?.payload?.score : null, eventOrder: [navIndex, detailIndex] },
    expected: { examIds: targetIds, score: maximum, detailedBreakdownVisible: true },
    reason: 'wrong_dynamic_target',
  })
}

function drivingFavoriteReplacementContract ({ store, initialStore, events }) {
  const initial = requireInitialStore(initialStore)
  const oldest = Math.min(...initial.favorites.map(item => Date.parse(item.addedAt) || 0))
  const oldestFingerprints = initial.favorites.filter(item => (Date.parse(item.addedAt) || 0) === oldest).map(item => item.fingerprint)
  const practiceIndex = eventIndex(events, 'apps:driving-quiz:navigate_to_practice')
  const addIndex = eventIndexWhere(events, 'apps:driving-quiz:toggle_favorite', item => item.favorite === true && !initial.favorites.some(favorite => favorite.fingerprint === item.fingerprint), practiceIndex + 1)
  const addedFingerprint = addIndex >= 0 ? events[addIndex]?.payload?.fingerprint : null
  const favoriteNavIndex = eventIndex(events, 'apps:driving-quiz:navigate_to_favorites', addIndex + 1)
  const removeIndex = eventIndexWhere(events, 'apps:driving-quiz:toggle_favorite', item => item.favorite === false && oldestFingerprints.includes(item.fingerprint), favoriteNavIndex + 1)
  const removedFingerprint = removeIndex >= 0 ? events[removeIndex]?.payload?.fingerprint : null
  const passed = Boolean(addedFingerprint)
    && oldestFingerprints.includes(removedFingerprint)
    && store.favorites.length === initial.favorites.length
    && store.favorites.some(item => item.fingerprint === addedFingerprint)
    && !store.favorites.some(item => item.fingerprint === removedFingerprint)
    && practiceIndex >= 0
    && addIndex > practiceIndex
    && favoriteNavIndex > addIndex
    && removeIndex > favoriteNavIndex
  return booleanVerdict(passed, {
    actual: { addedFingerprint, removedFingerprint, favoriteDelta: store.favorites.length - initial.favorites.length, eventOrder: [practiceIndex, addIndex, favoriteNavIndex, removeIndex] },
    expected: { newPracticeFavorite: true, removedOldestFingerprints: oldestFingerprints, favoriteDelta: 0 },
    reason: oldestFingerprints.includes(removedFingerprint) ? 'favorite_replacement_incomplete' : 'wrong_dynamic_target',
  })
}

function drivingWeaknessCycleContract ({ store, initialStore, events }) {
  const initial = requireInitialStore(initialStore)
  const targetCategories = extremeKeysByCount(initial.mistakeBook, item => item.questionSnapshot?.category, 'max')
  const selectIndex = eventIndexWhere(events, 'apps:driving-quiz:set_special_category', item => targetCategories.includes(item.category))
  const specialRows = (Array.isArray(events) ? events : [])
    .map((event, index) => ({ event, index }))
    .filter(row => row.event?.name === 'apps:driving-quiz:answer_special_question' && row.event?.payload?.category === store.specialCategory && row.index > selectIndex)
  const distinctSpecial = new Set(specialRows.map(row => row.event.payload.questionId))
  const todayIndex = eventIndex(events, 'apps:driving-quiz:answer_today_question', specialRows.at(-1)?.index + 1)
  const passed = targetCategories.includes(store.specialCategory)
    && distinctSpecial.size >= 3
    && todayIndex > specialRows.at(-1)?.index
    && store.currentTab === 'profile'
    && Object.keys(store.todaySession?.answers || {}).length >= 1
  return booleanVerdict(passed, {
    actual: { specialCategory: store.specialCategory, distinctSpecialAnswers: distinctSpecial.size, todayAnswers: Object.keys(store.todaySession?.answers || {}).length, currentTab: store.currentTab, eventOrder: [selectIndex, specialRows.map(row => row.index), todayIndex] },
    expected: { specialCategories: targetCategories, distinctSpecialAnswersAtLeast: 3, todayAnswersAtLeast: 1, finalTab: 'profile' },
    reason: targetCategories.includes(store.specialCategory) ? 'weakness_cycle_incomplete' : 'wrong_dynamic_target',
  })
}

function codeEditorHistoryRerunContract ({ store, initialStore, events }) {
  const initial = requireInitialStore(initialStore)
  const historyIndex = eventIndex(events, 'apps:code-editor:view_history')
  const editIndex = eventIndex(events, 'apps:code-editor:edit_content', historyIndex + 1)
  const saveIndex = eventIndex(events, 'apps:code-editor:save', editIndex + 1)
  const firstRunIndex = eventIndex(events, 'apps:code-editor:run', saveIndex + 1)
  const clearIndex = eventIndex(events, 'apps:code-editor:clear_logs', firstRunIndex + 1)
  const secondRunIndex = eventIndex(events, 'apps:code-editor:run', clearIndex + 1)
  const rerunIndex = eventIndex(events, 'apps:code-editor:run_again', secondRunIndex)
  const verifyIndex = eventIndex(events, 'apps:code-editor:verify_output', rerunIndex + 1)
  const passed = store.doc.content.trim().length > 0
    && store.doc.content !== initial.doc.content
    && store.doc.language === initial.doc.language
    && store.doc.updatedAt > finiteNumber(initial.doc.updatedAt, 0)
    && store.doc.dirty === false
    && store.logs.length > 0
    && !store.logs.some(item => item.type === 'error')
    && historyIndex >= 0
    && editIndex > historyIndex
    && saveIndex > editIndex
    && firstRunIndex > saveIndex
    && clearIndex > firstRunIndex
    && secondRunIndex > clearIndex
    && rerunIndex >= secondRunIndex
    && verifyIndex > rerunIndex
  return booleanVerdict(passed, {
    actual: { contentChanged: store.doc.content !== initial.doc.content, language: store.doc.language, savedAt: store.doc.updatedAt, dirty: store.doc.dirty, logCount: store.logs.length, errorCount: store.logs.filter(item => item.type === 'error').length, eventOrder: [historyIndex, editIndex, saveIndex, firstRunIndex, clearIndex, secondRunIndex, rerunIndex, verifyIndex] },
    expected: { contentChanged: true, language: initial.doc.language, saved: true, cleanFreshOutput: true, orderedHistoryEditSaveRunClearRerun: true },
    reason: 'history_rerun_workflow_incomplete',
  })
}

function countAmountsBy (items, key, value) {
  const totals = new Map()
  for (const item of Array.isArray(items) ? items : []) {
    const group = key(item)
    totals.set(group, (totals.get(group) || 0) + finiteNumber(value(item), 0))
  }
  return totals
}

function cipherDescendants (groupId, groups) {
  const children = new Map()
  for (const group of Array.isArray(groups) ? groups : []) {
    const parent = group.parentId || ''
    if (!children.has(parent)) children.set(parent, [])
    children.get(parent).push(group.id)
  }
  const result = new Set([groupId])
  const queue = [groupId]
  while (queue.length) {
    const current = queue.shift()
    for (const child of children.get(current) || []) {
      if (result.has(child)) continue
      result.add(child)
      queue.push(child)
    }
  }
  return result
}

function cipherActiveEntries (store) {
  const scope = store.selectedGroupId ? cipherDescendants(store.selectedGroupId, store.groups) : null
  const query = String(store.searchQuery || '').trim().toLowerCase()
  const entries = (store.entries || []).filter(item => {
    const inScope = !scope || scope.has(item.groupId)
    const matches = !query || [item.title, item.username, item.notes].join(' ').toLowerCase().includes(query)
    return inScope && matches
  })
  return sortedCipherEntries(entries, store.sortMode)
}

function cipherPasswordScore (password) {
  const text = String(password || '')
  return (text.length >= 16 ? 4 : text.length >= 12 ? 3 : text.length >= 8 ? 2 : 0)
    + (/[A-Z]/.test(text) ? 1 : 0)
    + (/[a-z]/.test(text) ? 1 : 0)
    + (/\d/.test(text) ? 1 : 0)
    + (/[^A-Za-z0-9]/.test(text) ? 1 : 0)
}

function cipherHighRiskIds (entries) {
  const passwordIds = new Map()
  for (const entry of Array.isArray(entries) ? entries : []) {
    const password = String(entry.password || '')
    if (!passwordIds.has(password)) passwordIds.set(password, [])
    if (password) passwordIds.get(password).push(entry.id)
  }
  const duplicates = new Set([...passwordIds.values()].filter(ids => ids.length > 1).flat())
  const now = Date.now()
  return (entries || []).filter(entry => {
    const updated = Date.parse(entry.updatedAt || '') || now
    const ageDays = Math.max(0, Math.floor((now - updated) / 86_400_000))
    const dueInDays = Math.max(0, finiteNumber(entry.rotationWindowDays, 30) - ageDays)
    return duplicates.has(entry.id) || ageDays >= 30 || cipherPasswordScore(entry.password) <= 6 || dueInDays <= 7
  }).map(entry => entry.id)
}

function screenchatNewestConversationContract ({ store, initialStore, events }) {
  const initial = requireInitialStore(initialStore)
  const newest = Math.max(...initial.conversations.map(item => Date.parse(item.lastMessageAt)))
  const targetIds = initial.conversations.filter(item => Date.parse(item.lastMessageAt) === newest).map(item => item.id)
  const opened = eventPayloads(events, 'apps:screenchat:open_conversation')
    .some(item => item.conversationId === store.openedConversationId)
  const passed = store.sortedByTimestamp === true && targetIds.includes(store.openedConversationId) && opened
  return booleanVerdict(passed, {
    actual: { sortedByTimestamp: store.sortedByTimestamp, openedConversationId: store.openedConversationId, opened },
    expected: { sortedByTimestamp: true, conversationIds: targetIds, opened: true },
    reason: targetIds.includes(store.openedConversationId) ? 'timestamp_sort_or_open_event_missing' : 'wrong_dynamic_target',
  })
}

function screenchatMeetingSearchContract ({ store, initialStore, events }) {
  const initial = requireInitialStore(initialStore)
  const targets = keywordConversationTargets(initial.conversations, 'meeting')
  const query = String(store.search || '').trim().toLowerCase()
  const searched = eventPayloads(events, 'apps:screenchat:search_by_keyword')
    .some(item => String(item.query || '').trim().toLowerCase() === 'meeting')
  const opened = eventPayloads(events, 'apps:screenchat:open_conversation')
    .some(item => item.conversationId === store.openedConversationId)
  const passed = targets.maximum > 0
    && query === 'meeting'
    && targets.ids.includes(store.openedConversationId)
    && searched
    && opened
  return booleanVerdict(passed, {
    actual: { query, openedConversationId: store.openedConversationId, matchingCount: keywordOccurrences(initial.conversations.find(item => item.id === store.openedConversationId), 'meeting'), searched, opened },
    expected: { query: 'meeting', conversationIds: targets.ids, occurrenceCount: targets.maximum, searched: true, opened: true },
    reason: targets.ids.includes(store.openedConversationId) ? 'meeting_search_workflow_incomplete' : 'wrong_dynamic_target',
  })
}

function screenchatTopUnreadContract ({ store, initialStore, events }) {
  const initial = requireInitialStore(initialStore)
  const targets = initial.conversations
    .filter(item => finiteNumber(item.unreadCount, 0) > 0)
    .map((item, index) => ({ ...item, _index: index }))
    .sort((left, right) => (
      finiteNumber(right.unreadCount, 0) - finiteNumber(left.unreadCount, 0)
      || Date.parse(right.lastMessageAt) - Date.parse(left.lastMessageAt)
      || left._index - right._index
    ))
    .slice(0, 2)
  const [first, second] = targets
  const openFirst = eventIndexWhere(events, 'apps:screenchat:open_conversation', item => item.conversationId === first?.id)
  const readFirst = eventIndexWhere(events, 'apps:screenchat:mark_read', item => item.conversationId === first?.id, openFirst + 1)
  const openSecond = eventIndexWhere(events, 'apps:screenchat:open_conversation', item => item.conversationId === second?.id, readFirst + 1)
  const readSecond = eventIndexWhere(events, 'apps:screenchat:mark_read', item => item.conversationId === second?.id, openSecond + 1)
  const firstCurrent = store.conversations.find(item => item.id === first?.id)
  const secondCurrent = store.conversations.find(item => item.id === second?.id)
  const passed = targets.length === 2
    && finiteNumber(firstCurrent?.unreadCount, -1) === 0
    && finiteNumber(secondCurrent?.unreadCount, -1) === 0
    && store.openedConversationId === second?.id
    && openFirst >= 0 && readFirst > openFirst && openSecond > readFirst && readSecond > openSecond
  return booleanVerdict(passed, {
    actual: {
      targetIds: targets.map(item => item.id),
      unreadCounts: [firstCurrent?.unreadCount, secondCurrent?.unreadCount],
      openedConversationId: store.openedConversationId,
      eventOrder: [openFirst, readFirst, openSecond, readSecond],
    },
    expected: { targetIds: targets.map(item => item.id), unreadCounts: [0, 0], openedConversationId: second?.id, ordered: true },
    reason: 'top_two_unread_workflow_incomplete',
  })
}

function screenchatOldestFollowupContract ({ store, initialStore, events }) {
  const initial = requireInitialStore(initialStore)
  const oldest = Math.min(...initial.conversations.map(item => Date.parse(item.lastMessageAt)))
  const targets = initial.conversations.filter(item => Date.parse(item.lastMessageAt) === oldest)
  const current = store.conversations.find(item => targets.some(target => target.id === item.id) && item.id === store.openedConversationId)
  const initialTarget = targets.find(item => item.id === current?.id)
  const date = Number.isFinite(Date.parse(initialTarget?.lastMessageAt))
    ? new Date(initialTarget.lastMessageAt).toISOString().slice(0, 10)
    : ''
  const expectedTag = `Follow-up ${date}`
  const tagged = eventPayloads(events, 'apps:screenchat:add_conversation_tag')
    .some(item => item.conversationId === current?.id && item.tag === expectedTag)
  const opened = eventPayloads(events, 'apps:screenchat:open_conversation')
    .some(item => item.conversationId === current?.id)
  const passed = Boolean(current)
    && Boolean(date)
    && current.tags?.includes(expectedTag)
    && store.openedContactId === current.contact?.id
    && tagged
    && opened
  return booleanVerdict(passed, {
    actual: { openedConversationId: store.openedConversationId, tags: current?.tags || [], tagged, opened },
    expected: { conversationIds: targets.map(item => item.id), tag: expectedTag, targetOpen: true },
    reason: current ? 'dated_followup_tag_or_open_event_missing' : 'wrong_dynamic_target',
  })
}

function screenchatRecentReplyContract ({ store, initialStore, events }) {
  const initial = requireInitialStore(initialStore)
  const allMessages = initial.conversations.flatMap(item => item.messages || [])
  const newest = Math.max(...allMessages.map(item => Date.parse(item.timestamp)).filter(Number.isFinite))
  const windowStart = newest - 7 * 24 * 60 * 60 * 1000
  const counts = initial.conversations.map(item => ({
    id: item.id,
    count: (item.messages || []).filter(message => message.sender === 'contact' && Date.parse(message.timestamp) >= windowStart && Date.parse(message.timestamp) <= newest).length,
  }))
  const maximum = Math.max(...counts.map(item => item.count))
  const targetIds = counts.filter(item => item.count === maximum).map(item => item.id)
  const targetId = store.openedConversationId
  const initialConversation = initial.conversations.find(item => item.id === targetId)
  const currentConversation = store.conversations.find(item => item.id === targetId)
  const created = newItems(currentConversation?.messages, initialConversation?.messages)
  const text = created.find(item => item.sender === 'me' && item.type === 'text' && String(item.content || '').trim().split(/\s+/).filter(Boolean).length >= 20)
  const file = created.find(item => item.sender === 'me' && item.type === 'file')
  const openIndex = eventIndexWhere(events, 'apps:screenchat:open_conversation', item => item.conversationId === targetId)
  const textIndex = eventIndexWhere(events, 'apps:screenchat:send_message', item => item.conversationId === targetId && item.type === 'text' && String(item.content || '').trim().split(/\s+/).filter(Boolean).length >= 20, openIndex + 1)
  const fileIndex = eventIndexWhere(events, 'apps:screenchat:send_attachment', item => item.conversationId === targetId && item.type === 'file', textIndex + 1)
  const passed = targetIds.includes(targetId) && Boolean(text) && Boolean(file) && openIndex >= 0 && textIndex > openIndex && fileIndex > textIndex
  return booleanVerdict(passed, {
    actual: { conversationId: targetId, recentContactMessageCount: counts.find(item => item.id === targetId)?.count, textWordCount: String(text?.content || '').trim().split(/\s+/).filter(Boolean).length, fileMessageId: file?.id, eventOrder: [openIndex, textIndex, fileIndex] },
    expected: { conversationIds: targetIds, recentContactMessageCount: maximum, textWordsAtLeast: 20, fileAfterText: true },
    reason: targetIds.includes(targetId) ? 'text_and_file_reply_incomplete' : 'wrong_dynamic_target',
  })
}

function screenchatMeetingConsolidationContract ({ store, initialStore, events }) {
  const initial = requireInitialStore(initialStore)
  const targets = keywordConversationTargets(initial.conversations, 'meeting')
  const targetId = store.openedConversationId
  const initialConversation = initial.conversations.find(item => item.id === targetId)
  const currentConversation = store.conversations.find(item => item.id === targetId)
  const created = newItems(currentConversation?.messages, initialConversation?.messages)
  const note = created.find(item => {
    const content = String(item?.content || '').trim()
    return item.sender === 'me' && item.type === 'text' && content.toLowerCase().includes('meeting') && content.split(/\s+/).filter(Boolean).length >= 12
  })
  const searchIndex = eventIndexWhere(events, 'apps:screenchat:search_by_keyword', item => String(item.query || '').trim().toLowerCase() === 'meeting')
  const openIndex = eventIndexWhere(events, 'apps:screenchat:open_conversation', item => item.conversationId === targetId, searchIndex + 1)
  const sendIndex = eventIndexWhere(events, 'apps:screenchat:send_message', item => item.conversationId === targetId && String(item.content || '').trim().toLowerCase().includes('meeting') && String(item.content || '').trim().split(/\s+/).filter(Boolean).length >= 12, openIndex + 1)
  const passed = String(store.search || '').trim().toLowerCase() === 'meeting'
    && targets.maximum > 0
    && targets.ids.includes(targetId)
    && Boolean(note)
    && searchIndex >= 0 && openIndex > searchIndex && sendIndex > openIndex
  return booleanVerdict(passed, {
    actual: { query: store.search, conversationId: targetId, occurrenceCount: keywordOccurrences(initialConversation, 'meeting'), noteWordCount: String(note?.content || '').trim().split(/\s+/).filter(Boolean).length, eventOrder: [searchIndex, openIndex, sendIndex] },
    expected: { query: 'meeting', conversationIds: targets.ids, occurrenceCount: targets.maximum, noteContainsMeeting: true, noteWordsAtLeast: 12, ordered: true },
    reason: targets.ids.includes(targetId) ? 'meeting_consolidation_note_incomplete' : 'wrong_dynamic_target',
  })
}

function smartHomeRoomTargets (initial, activeOnly = false) {
  const counts = new Map(initial.rooms.map(room => [
    room.id,
    initial.devices.filter(device => device.roomId === room.id && (!activeOnly || device.on)).length,
  ]))
  const maximum = Math.max(...counts.values())
  return {
    maximum,
    ids: [...counts.entries()].filter(([, count]) => count === maximum && count > 0).map(([id]) => id),
  }
}

function smartHomeAlertTargets (initial) {
  const rank = { critical: 4, warning: 3, info: 2, low: 1 }
  const eligible = initial.alerts.filter(item => item.status !== 'resolved')
  const maximum = Math.max(...eligible.map(item => rank[String(item.severity || '').toLowerCase()] || 0))
  return {
    maximum,
    ids: eligible.filter(item => (rank[String(item.severity || '').toLowerCase()] || 0) === maximum).map(item => item.id),
  }
}

function smartHomeLargestRoomToggleContract ({ store, initialStore, events }) {
  const initial = requireInitialStore(initialStore)
  const targets = smartHomeRoomTargets(initial)
  const roomId = store.selectedRoomId
  const device = initial.devices.find(item => item.roomId === roomId)
  const current = store.devices.find(item => item.id === device?.id)
  const identifyIndex = eventIndexWhere(events, 'apps:smart-home:identify_room_with_most_devices', item => item.roomId === roomId && finiteNumber(item.count) === targets.maximum)
  const roomIndex = eventIndexWhere(events, 'apps:smart-home:select_room', item => item.roomId === roomId, identifyIndex + 1)
  const toggleIndex = eventIndexWhere(events, 'apps:smart-home:toggle_device', item => item.deviceId === device?.id && item.on === current?.on, roomIndex + 1)
  const passed = targets.ids.includes(roomId)
    && Boolean(device)
    && current?.on === !device.on
    && identifyIndex >= 0 && roomIndex > identifyIndex && toggleIndex > roomIndex
  return booleanVerdict(passed, {
    actual: { roomId, deviceId: current?.id, initialOn: device?.on, finalOn: current?.on, eventOrder: [identifyIndex, roomIndex, toggleIndex] },
    expected: { roomIds: targets.ids, deviceCount: targets.maximum, firstDeviceId: device?.id, toggled: true, ordered: true },
    reason: targets.ids.includes(roomId) ? 'largest_room_first_device_toggle_incomplete' : 'wrong_dynamic_target',
  })
}

function smartHomeLargestSceneContract ({ store, initialStore, events }) {
  const initial = requireInitialStore(initialStore)
  const maximum = Math.max(...initial.scenes.map(item => item.effects?.length || 0))
  const targets = initial.scenes.filter(item => item.effects?.length === maximum)
  const scene = targets.find(item => item.id === store.activeSceneId)
  const effectsMatch = Boolean(scene) && scene.effects.every(effect => {
    const device = store.devices.find(item => item.id === effect.deviceId)
    return device
      && (typeof effect.on !== 'boolean' || device.on === effect.on)
      && (typeof effect.level !== 'number' || finiteNumber(device.level) === finiteNumber(effect.level))
  })
  const identifyIndex = eventIndexWhere(events, 'apps:smart-home:identify_largest_scene', item => item.sceneId === scene?.id && finiteNumber(item.effectCount) === maximum)
  const applyIndex = eventIndexWhere(events, 'apps:smart-home:apply_scene', item => item.sceneId === scene?.id, identifyIndex + 1)
  const passed = Boolean(scene) && effectsMatch && identifyIndex >= 0 && applyIndex > identifyIndex
  return booleanVerdict(passed, {
    actual: { activeSceneId: store.activeSceneId, effectsMatch, eventOrder: [identifyIndex, applyIndex] },
    expected: { sceneIds: targets.map(item => item.id), effectCount: maximum, effectsMatch: true, ordered: true },
    reason: scene ? 'largest_scene_effects_or_events_incomplete' : 'wrong_dynamic_target',
  })
}

function smartHomeAlertEnergyContract ({ store, initialStore, events }) {
  const initial = requireInitialStore(initialStore)
  const targets = smartHomeAlertTargets(initial)
  const alertId = store.lastResolvedAlertId
  const changedIds = store.alerts
    .filter(item => JSON.stringify(item) !== JSON.stringify(initial.alerts.find(candidate => candidate.id === item.id)))
    .map(item => item.id)
  const navIndex = eventIndex(events, 'apps:smart-home:navigate_to_alerts')
  const identifyIndex = eventIndexWhere(events, 'apps:smart-home:identify_highest_severity_alert', item => item.alertId === alertId, navIndex + 1)
  const viewIndex = eventIndexWhere(events, 'apps:smart-home:view_alert', item => item.alertId === alertId, identifyIndex + 1)
  const resolveIndex = eventIndexWhere(events, 'apps:smart-home:resolve_alert', item => item.alertId === alertId, viewIndex + 1)
  const energyIndex = eventIndex(events, 'apps:smart-home:apply_energy_recommendation', resolveIndex + 1)
  const current = store.alerts.find(item => item.id === alertId)
  const passed = targets.ids.includes(alertId)
    && current?.status === 'resolved'
    && changedIds.length === 1 && changedIds[0] === alertId
    && finiteNumber(store.energyRecommendationAppliedCount) === finiteNumber(initial.energyRecommendationAppliedCount) + 1
    && navIndex >= 0 && identifyIndex > navIndex && viewIndex > identifyIndex && resolveIndex > viewIndex && energyIndex > resolveIndex
  return booleanVerdict(passed, {
    actual: { alertId, status: current?.status, changedIds, recommendationDelta: finiteNumber(store.energyRecommendationAppliedCount) - finiteNumber(initial.energyRecommendationAppliedCount), eventOrder: [navIndex, identifyIndex, viewIndex, resolveIndex, energyIndex] },
    expected: { alertIds: targets.ids, severityRank: targets.maximum, changedAlertCount: 1, status: 'resolved', recommendationDelta: 1, ordered: true },
    reason: targets.ids.includes(alertId) ? 'alert_energy_followup_incomplete' : 'wrong_dynamic_target',
  })
}

function smartHomeRoomEnergyContract ({ store, initialStore, events }, activeOnly, requireRoomSelection) {
  const initial = requireInitialStore(initialStore)
  const targets = smartHomeRoomTargets(initial, activeOnly)
  const roomId = store.selectedRoomId
  const roomDevices = store.devices.filter(item => item.roomId === roomId)
  const identifyEvent = activeOnly
    ? 'apps:smart-home:identify_room_with_most_active_devices'
    : 'apps:smart-home:identify_room_with_most_devices'
  const identifyIndex = eventIndexWhere(events, identifyEvent, item => item.roomId === roomId && finiteNumber(item.count) === targets.maximum)
  const roomIndex = eventIndexWhere(events, 'apps:smart-home:select_room', item => item.roomId === roomId, identifyIndex + 1)
  const batchStart = requireRoomSelection ? roomIndex + 1 : identifyIndex + 1
  const batchIndex = eventIndexWhere(events, 'apps:smart-home:batch_toggle_room', item => item.roomId === roomId && item.on === false, batchStart)
  const alertIndex = eventIndex(events, 'apps:smart-home:navigate_to_alerts', batchIndex + 1)
  const energyIndex = eventIndex(events, 'apps:smart-home:apply_energy_recommendation', alertIndex + 1)
  const passed = targets.ids.includes(roomId)
    && roomDevices.length > 0 && roomDevices.every(item => item.on === false)
    && finiteNumber(store.batchToggleCount) === finiteNumber(initial.batchToggleCount) + 1
    && finiteNumber(store.energyRecommendationAppliedCount) === finiteNumber(initial.energyRecommendationAppliedCount) + 1
    && identifyIndex >= 0
    && (!requireRoomSelection || roomIndex > identifyIndex)
    && batchIndex > (requireRoomSelection ? roomIndex : identifyIndex)
    && alertIndex > batchIndex && energyIndex > alertIndex
  return booleanVerdict(passed, {
    actual: { roomId, allOff: roomDevices.every(item => item.on === false), batchDelta: finiteNumber(store.batchToggleCount) - finiteNumber(initial.batchToggleCount), recommendationDelta: finiteNumber(store.energyRecommendationAppliedCount) - finiteNumber(initial.energyRecommendationAppliedCount), eventOrder: [identifyIndex, roomIndex, batchIndex, alertIndex, energyIndex] },
    expected: { roomIds: targets.ids, targetCount: targets.maximum, allOff: true, batchDelta: 1, recommendationDelta: 1, roomSelectionRequired: requireRoomSelection, ordered: true },
    reason: targets.ids.includes(roomId) ? 'room_shutdown_energy_followup_incomplete' : 'wrong_dynamic_target',
  })
}

function smartHomeActiveRoomEnergyContract (context) {
  return smartHomeRoomEnergyContract(context, true, false)
}

function smartHomeLargestRoomEnergyContract (context) {
  return smartHomeRoomEnergyContract(context, false, true)
}

function smartHomeFirstTemplateContract ({ store, initialStore, events }) {
  const initial = requireInitialStore(initialStore)
  const template = [...initial.templates].sort((left, right) => String(left.name || '').localeCompare(String(right.name || '')))[0]
  const created = newItems(store.automations, initial.automations)
  const automation = created.find(item => item.id === store.selectedAutomationId)
  const navIndex = eventIndex(events, 'apps:smart-home:navigate_to_automations')
  const identifyIndex = eventIndexWhere(events, 'apps:smart-home:identify_first_template', item => item.templateId === template?.id, navIndex + 1)
  const applyIndex = eventIndexWhere(events, 'apps:smart-home:apply_template', item => item.templateId === template?.id && item.automationId === automation?.id, identifyIndex + 1)
  const dryIndex = eventIndexWhere(events, 'apps:smart-home:dry_run_automation', item => item.trigger === automation?.trigger && finiteNumber(item.impacted) > 0, applyIndex + 1)
  const passed = created.length === 1
    && Boolean(automation)
    && automation.enabled === true
    && automation.source === 'template'
    && automation.name === template?.name
    && automation.trigger === template?.trigger
    && finiteNumber(store.dryRunCount) === finiteNumber(initial.dryRunCount) + 1
    && navIndex >= 0 && identifyIndex > navIndex && applyIndex > identifyIndex && dryIndex > applyIndex
  return booleanVerdict(passed, {
    actual: { newAutomationCount: created.length, automation: automation ? { id: automation.id, name: automation.name, trigger: automation.trigger, enabled: automation.enabled, source: automation.source } : null, dryRunDelta: finiteNumber(store.dryRunCount) - finiteNumber(initial.dryRunCount), eventOrder: [navIndex, identifyIndex, applyIndex, dryIndex] },
    expected: { newAutomationCount: 1, templateId: template?.id, name: template?.name, trigger: template?.trigger, enabled: true, source: 'template', dryRunDelta: 1, ordered: true },
    reason: automation?.name === template?.name ? 'template_dry_run_workflow_incomplete' : 'wrong_dynamic_target',
  })
}

function smartHomeAlertScheduleContract ({ store, initialStore, events }) {
  const initial = requireInitialStore(initialStore)
  const targets = smartHomeAlertTargets(initial)
  const alertId = store.lastResolvedAlertId
  const changedIds = store.alerts
    .filter(item => JSON.stringify(item) !== JSON.stringify(initial.alerts.find(candidate => candidate.id === item.id)))
    .map(item => item.id)
  const created = newItems(store.schedules, initial.schedules)
  const schedule = created[0]
  const alertsIndex = eventIndex(events, 'apps:smart-home:navigate_to_alerts')
  const identifyIndex = eventIndexWhere(events, 'apps:smart-home:identify_highest_severity_alert', item => item.alertId === alertId, alertsIndex + 1)
  const viewIndex = eventIndexWhere(events, 'apps:smart-home:view_alert', item => item.alertId === alertId, identifyIndex + 1)
  const resolveIndex = eventIndexWhere(events, 'apps:smart-home:resolve_alert', item => item.alertId === alertId, viewIndex + 1)
  const automationsIndex = eventIndex(events, 'apps:smart-home:navigate_to_automations', resolveIndex + 1)
  const scheduleIndex = eventIndexWhere(events, 'apps:smart-home:save_schedule', item => item.scheduleId === schedule?.id, automationsIndex + 1)
  const passed = targets.ids.includes(alertId)
    && store.alerts.find(item => item.id === alertId)?.status === 'resolved'
    && changedIds.length === 1 && changedIds[0] === alertId
    && created.length === 1
    && schedule?.enabled === true
    && String(schedule?.trigger || '').trim() && String(schedule?.action || '').trim()
    && alertsIndex >= 0 && identifyIndex > alertsIndex && viewIndex > identifyIndex && resolveIndex > viewIndex
    && automationsIndex > resolveIndex && scheduleIndex > automationsIndex
  return booleanVerdict(Boolean(passed), {
    actual: { alertId, changedIds, newScheduleCount: created.length, schedule: schedule ? { id: schedule.id, trigger: schedule.trigger, action: schedule.action, enabled: schedule.enabled } : null, eventOrder: [alertsIndex, identifyIndex, viewIndex, resolveIndex, automationsIndex, scheduleIndex] },
    expected: { alertIds: targets.ids, changedAlertCount: 1, status: 'resolved', newScheduleCount: 1, enabled: true, ordered: true },
    reason: targets.ids.includes(alertId) ? 'alert_schedule_followup_incomplete' : 'wrong_dynamic_target',
  })
}

function secondHandCheapestListingContract ({ store, initialStore, events }) {
  const initial = requireInitialStore(initialStore)
  const active = initial.products.filter(item => item.status === 'on_sale')
  const minimum = Math.min(...active.map(item => finiteNumber(item.price)))
  const targetIds = active.filter(item => finiteNumber(item.price) === minimum).map(item => item.id)
  const selectedId = store.selectedProduct?.id
  const findIndex = eventIndexWhere(events, 'apps:second-hand:find_cheapest_listing', item => targetIds.includes(item.productId) && finiteNumber(item.price) === minimum)
  const openIndex = eventIndexWhere(events, 'apps:second-hand:open_listing_details', item => item.productId === selectedId, findIndex + 1)
  const selected = store.products.find(item => item.id === selectedId)
  const passed = targetIds.includes(selectedId)
    && selected?.status === 'on_sale'
    && findIndex >= 0 && openIndex > findIndex
  return booleanVerdict(passed, {
    actual: { selectedProductId: selectedId, status: selected?.status, price: selected?.price, eventOrder: [findIndex, openIndex] },
    expected: { productIds: targetIds, minimumPrice: minimum, status: 'on_sale', recognizedThenOpened: true },
    reason: targetIds.includes(selectedId) ? 'cheapest_listing_open_workflow_incomplete' : 'wrong_dynamic_target',
  })
}

function secondHandHighestInquiryContract ({ store, initialStore, events }) {
  const initial = requireInitialStore(initialStore)
  const eligible = initial.products.filter(item => item.status === 'on_sale' && item.sellerId !== initial.currentUser?.userId)
  const maximum = Math.max(...eligible.map(item => finiteNumber(item.price)))
  const targetIds = eligible.filter(item => finiteNumber(item.price) === maximum).map(item => item.id)
  const selectedId = store.selectedProduct?.id
  const created = newItems(store.comments, initial.comments)
  const inquiry = created.find(item => item.productId === selectedId && String(item.content || '').trim())
  const sortIndex = eventIndexWhere(events, 'apps:second-hand:sort_by_price_desc', item => item.sort === 'price_desc')
  const openIndex = eventIndexWhere(events, 'apps:second-hand:open_listing_details', item => item.productId === selectedId, sortIndex + 1)
  const commentIndex = eventIndexWhere(events, 'apps:second-hand:comment', item => item.productId === selectedId && item.commentId === inquiry?.id, openIndex + 1)
  const passed = store.sortBy === 'price_desc'
    && targetIds.includes(selectedId)
    && created.length === 1
    && Boolean(inquiry)
    && sortIndex >= 0 && openIndex > sortIndex && commentIndex > openIndex
  return booleanVerdict(passed, {
    actual: { sortBy: store.sortBy, selectedProductId: selectedId, newCommentCount: created.length, inquiry: inquiry ? { id: inquiry.id, content: inquiry.content } : null, eventOrder: [sortIndex, openIndex, commentIndex] },
    expected: { sortBy: 'price_desc', productIds: targetIds, maximumPrice: maximum, newCommentCount: 1, nonEmptyInquiry: true, ordered: true },
    reason: targetIds.includes(selectedId) ? 'highest_price_inquiry_workflow_incomplete' : 'wrong_dynamic_target',
  })
}

function secondHandOwnEditDelistContract ({ store, initialStore, events }) {
  const initial = requireInitialStore(initialStore)
  const own = initial.products.filter(item => item.status === 'on_sale' && item.sellerId === initial.currentUser?.userId)
  const minimum = Math.min(...own.map(item => finiteNumber(item.price)))
  const targetIds = own.filter(item => finiteNumber(item.price) === minimum).map(item => item.id)
  const selectedId = store.selectedProduct?.id
  const before = initial.products.find(item => item.id === selectedId)
  const current = store.products.find(item => item.id === selectedId)
  const changedIds = store.products
    .filter(item => JSON.stringify(item) !== JSON.stringify(initial.products.find(candidate => candidate.id === item.id)))
    .map(item => item.id)
  const expectedPrice = finiteNumber(before?.price) * 1.2
  const findIndex = eventIndexWhere(events, 'apps:second-hand:find_own_cheapest_listing', item => item.productId === selectedId && finiteNumber(item.price) === minimum)
  const editIndex = eventIndexWhere(events, 'apps:second-hand:edit_listing_price', item => item.productId === selectedId && Math.abs(finiteNumber(item.previousPrice) - minimum) < 0.01 && Math.abs(finiteNumber(item.newPrice) - expectedPrice) < 0.01, findIndex + 1)
  const delistIndex = eventIndexWhere(events, 'apps:second-hand:off_shelf', item => item.productId === selectedId, editIndex + 1)
  const passed = targetIds.includes(selectedId)
    && store.products.length === initial.products.length
    && changedIds.length === 1 && changedIds[0] === selectedId
    && Math.abs(finiteNumber(current?.price) - expectedPrice) < 0.01
    && current?.status === 'off_shelf'
    && findIndex >= 0 && editIndex > findIndex && delistIndex > editIndex
  return booleanVerdict(passed, {
    actual: { selectedProductId: selectedId, productCount: store.products.length, changedIds, price: current?.price, status: current?.status, eventOrder: [findIndex, editIndex, delistIndex] },
    expected: { productIds: targetIds, productCount: initial.products.length, changedProductCount: 1, price: expectedPrice, status: 'off_shelf', ordered: true },
    reason: targetIds.includes(selectedId) ? 'own_listing_edit_delist_workflow_incomplete' : 'wrong_dynamic_target',
  })
}

function firstSeatBookingShowtime (show) {
  const dateKey = show?.showtimes?.[0]?.dateKey
  return show?.showtimes?.find(item => item.dateKey === dateKey) || null
}

function bestNetBenefitBundles (bundles = []) {
  const maximum = Math.max(...bundles.map(item => finiteNumber(item.discount, 0) - finiteNumber(item.fee, 0)))
  return bundles.filter(item => finiteNumber(item.discount, 0) - finiteNumber(item.fee, 0) === maximum)
}

function seatBookingFirstShowContract ({ store, initialStore, events }) {
  const initial = requireInitialStore(initialStore)
  const target = initial.shows[0]
  const selectIndex = eventIndexWhere(events, 'apps:seat-booking:select_show', item => item.showId === target?.id)
  const detailIndex = eventIndexWhere(events, 'apps:seat-booking:view_show_details', item => item.showId === target?.id, selectIndex + 1)
  const filtersUnchanged = store.filters?.genre === 'all'
    && store.filters?.format === 'all'
    && String(store.filters?.keyword || '').trim() === ''
  const passed = store.selectedShowId === target?.id
    && store.currentPane === 'show'
    && filtersUnchanged
    && selectIndex >= 0 && detailIndex > selectIndex
  return booleanVerdict(passed, {
    actual: { selectedShowId: store.selectedShowId, currentPane: store.currentPane, filters: store.filters, eventOrder: [selectIndex, detailIndex] },
    expected: { selectedShowId: target?.id, currentPane: 'show', filters: { genre: 'all', format: 'all', keyword: '' }, selectedThenViewed: true },
    reason: store.selectedShowId === target?.id ? 'show_detail_workflow_incomplete' : 'wrong_dynamic_target',
  })
}

function seatBookingDominantGenreContract ({ store, initialStore, events }) {
  const initial = requireInitialStore(initialStore)
  const counts = countBy(initial.shows, item => item.genre)
  const maximum = Math.max(...counts.values())
  const targetGenres = [...counts.entries()].filter(([, count]) => count === maximum).map(([genre]) => genre)
  const targetShow = initial.shows.find(item => item.genre === store.filters?.genre)
  const identifyIndex = eventIndexWhere(events, 'apps:seat-booking:identify_dominant_genre', item => targetGenres.includes(item.genre) && finiteNumber(item.count) === maximum)
  const filterIndex = eventIndexWhere(events, 'apps:seat-booking:set_genre_filter', item => item.genre === store.filters?.genre, identifyIndex + 1)
  const selectIndex = eventIndexWhere(events, 'apps:seat-booking:select_show', item => item.showId === targetShow?.id, filterIndex + 1)
  const passed = targetGenres.includes(store.filters?.genre)
    && store.filters?.format === 'all'
    && String(store.filters?.keyword || '').trim() === ''
    && store.selectedShowId === targetShow?.id
    && identifyIndex >= 0 && filterIndex > identifyIndex && selectIndex > filterIndex
  return booleanVerdict(passed, {
    actual: { genre: store.filters?.genre, selectedShowId: store.selectedShowId, eventOrder: [identifyIndex, filterIndex, selectIndex] },
    expected: { genres: targetGenres, genreCount: maximum, firstShowId: targetShow?.id, ordered: true },
    reason: targetGenres.includes(store.filters?.genre) ? 'genre_filter_selection_workflow_incomplete' : 'wrong_dynamic_target',
  })
}

function seatBookingFirstShowtimeContract ({ store, initialStore, events }) {
  const initial = requireInitialStore(initialStore)
  const show = initial.shows[0]
  const showtime = firstSeatBookingShowtime(show)
  const showIndex = eventIndexWhere(events, 'apps:seat-booking:select_show', item => item.showId === show?.id)
  const timeIndex = eventIndexWhere(events, 'apps:seat-booking:select_showtime', item => item.showtimeId === showtime?.id && item.dateKey === showtime?.dateKey, showIndex + 1)
  const mapIndex = eventIndexWhere(events, 'apps:seat-booking:load_seat_map', item => item.showtimeId === showtime?.id, timeIndex + 1)
  const passed = store.selectedShowId === show?.id
    && store.selectedDateKey === showtime?.dateKey
    && store.selectedShowtimeId === showtime?.id
    && finiteNumber(store.seatMap?.rows) > 0
    && (store.seatMap?.seats || []).length > 0
    && showIndex >= 0 && timeIndex > showIndex && mapIndex > timeIndex
  return booleanVerdict(passed, {
    actual: { showId: store.selectedShowId, dateKey: store.selectedDateKey, showtimeId: store.selectedShowtimeId, seatCount: store.seatMap?.seats?.length, eventOrder: [showIndex, timeIndex, mapIndex] },
    expected: { showId: show?.id, dateKey: showtime?.dateKey, showtimeId: showtime?.id, seatMapLoaded: true, ordered: true },
    reason: store.selectedShowId === show?.id ? 'first_showtime_map_workflow_incomplete' : 'wrong_dynamic_target',
  })
}

function seatBookingDominantZoneContract ({ store, events }) {
  const available = (store.seatMap?.seats || []).filter(item => item.status === 'available')
  const counts = countBy(available, item => item.zone)
  const maximum = Math.max(...counts.values())
  const targetZones = [...counts.entries()].filter(([, count]) => count === maximum).map(([zone]) => zone)
  const selectedIds = new Set(store.selectedSeats.map(item => item.id))
  const selectedAreEligible = store.selectedSeats.length === 3
    && store.selectedSeats.every(item => item.zone === store.seatPreference && available.some(seat => seat.id === item.id))
    && selectedIds.size === 3
  const loadIndex = eventIndexWhere(events, 'apps:seat-booking:load_seat_map', item => item.showtimeId === store.selectedShowtimeId)
  const identifyIndex = eventIndexWhere(events, 'apps:seat-booking:identify_dominant_zone', item => targetZones.includes(item.zone) && finiteNumber(item.availableCount) === maximum, loadIndex + 1)
  const preferenceIndex = eventIndexWhere(events, 'apps:seat-booking:set_seat_preference', item => item.preference === store.seatPreference, identifyIndex + 1)
  const seatsIndex = eventIndexWhere(events, 'apps:seat-booking:select_zone_seats', item => item.zone === store.seatPreference && finiteNumber(item.count) === 3, preferenceIndex + 1)
  const passed = targetZones.includes(store.seatPreference)
    && selectedAreEligible
    && loadIndex >= 0 && identifyIndex > loadIndex && preferenceIndex > identifyIndex && seatsIndex > preferenceIndex
  return booleanVerdict(passed, {
    actual: { preference: store.seatPreference, selectedSeatIds: [...selectedIds], selectedAreEligible, eventOrder: [loadIndex, identifyIndex, preferenceIndex, seatsIndex] },
    expected: { zones: targetZones, availableCount: maximum, selectedSeatCount: 3, ordered: true },
    reason: targetZones.includes(store.seatPreference) ? 'dominant_zone_selection_incomplete' : 'wrong_dynamic_target',
  })
}

function seatBookingBestValueContract ({ store, initialStore, events }) {
  const initial = requireInitialStore(initialStore)
  const targets = bestNetBenefitBundles(initial.bundleOptions)
  const selected = initial.bundleOptions.find(item => item.id === store.selectedBundleId)
  const timeIndex = eventIndexWhere(events, 'apps:seat-booking:select_showtime', item => item.showtimeId === store.selectedShowtimeId)
  const seatsIndex = eventIndexWhere(events, 'apps:seat-booking:recommend_seats', item => finiteNumber(item.seatCount) === 2, timeIndex + 1)
  const compareIndex = eventIndex(events, 'apps:seat-booking:compare_bundles', seatsIndex + 1)
  const bundleIndex = eventIndexWhere(events, 'apps:seat-booking:select_best_bundle', item => item.bundleId === store.selectedBundleId, compareIndex + 1)
  const totalsMatch = finiteNumber(store.totals?.bundleFee) === finiteNumber(selected?.fee)
    && finiteNumber(store.totals?.discount) === finiteNumber(selected?.discount)
  const passed = store.selectedSeats.length === 2
    && targets.some(item => item.id === store.selectedBundleId)
    && finiteNumber(store.bundleCompareCount) === finiteNumber(initial.bundleCompareCount) + 1
    && totalsMatch
    && timeIndex >= 0 && seatsIndex > timeIndex && compareIndex > seatsIndex && bundleIndex > compareIndex
  return booleanVerdict(passed, {
    actual: { seatCount: store.selectedSeats.length, bundleId: store.selectedBundleId, compareDelta: finiteNumber(store.bundleCompareCount) - finiteNumber(initial.bundleCompareCount), totals: store.totals, eventOrder: [timeIndex, seatsIndex, compareIndex, bundleIndex] },
    expected: { seatCount: 2, bundleIds: targets.map(item => item.id), compareDelta: 1, bundleFee: selected?.fee, discount: selected?.discount, ordered: true },
    reason: targets.some(item => item.id === store.selectedBundleId) ? 'best_value_bundle_workflow_incomplete' : 'wrong_dynamic_target',
  })
}

function seatBookingFirstOrderContract ({ store, initialStore, events }) {
  const initial = requireInitialStore(initialStore)
  const show = initial.shows[0]
  const showtime = firstSeatBookingShowtime(show)
  const created = newItems(store.orders, initial.orders, 'orderId')
  const order = created.find(item => item.orderId === store.order?.orderId)
  const showIndex = eventIndexWhere(events, 'apps:seat-booking:select_show', item => item.showId === show?.id)
  const timeIndex = eventIndexWhere(events, 'apps:seat-booking:select_showtime', item => item.showtimeId === showtime?.id, showIndex + 1)
  const seatsIndex = eventIndexWhere(events, 'apps:seat-booking:recommend_seats', item => finiteNumber(item.seatCount) === 2, timeIndex + 1)
  const checkoutIndex = eventIndexWhere(events, 'apps:seat-booking:go_checkout', item => finiteNumber(item.seatCount) === 2, seatsIndex + 1)
  const orderIndex = eventIndexWhere(events, 'apps:seat-booking:confirm_order', item => item.orderId === order?.orderId && finiteNumber(item.seatCount) === 2, checkoutIndex + 1)
  const passed = created.length === 1
    && Boolean(order)
    && order.showId === show?.id
    && order.showtimeId === showtime?.id
    && order.seats?.length === 2
    && store.currentPane === 'order'
    && store.selectedOrderId === order?.orderId
    && showIndex >= 0 && timeIndex > showIndex && seatsIndex > timeIndex && checkoutIndex > seatsIndex && orderIndex > checkoutIndex
  return booleanVerdict(passed, {
    actual: { newOrderCount: created.length, orderId: order?.orderId, showId: order?.showId, showtimeId: order?.showtimeId, seatCount: order?.seats?.length, currentPane: store.currentPane, eventOrder: [showIndex, timeIndex, seatsIndex, checkoutIndex, orderIndex] },
    expected: { newOrderCount: 1, showId: show?.id, showtimeId: showtime?.id, seatCount: 2, currentPane: 'order', ordered: true },
    reason: order?.showId === show?.id && order?.showtimeId === showtime?.id ? 'first_order_workflow_incomplete' : 'wrong_dynamic_target',
  })
}

function seatBookingFullTransferContract ({ store, initialStore, events }) {
  const initial = requireInitialStore(initialStore)
  const show = initial.shows[0]
  const showtime = firstSeatBookingShowtime(show)
  const snack = initial.snackOptions[0]
  const bundles = bestNetBenefitBundles(initial.bundleOptions)
  const created = newItems(store.orders, initial.orders, 'orderId')
  const order = created.find(item => item.orderId === store.order?.orderId)
  const selectedSnack = order?.snacks?.find(item => item.id === snack?.id)
  const showIndex = eventIndexWhere(events, 'apps:seat-booking:select_show', item => item.showId === show?.id)
  const timeIndex = eventIndexWhere(events, 'apps:seat-booking:select_showtime', item => item.showtimeId === showtime?.id, showIndex + 1)
  const seatsIndex = eventIndexWhere(events, 'apps:seat-booking:recommend_seats', item => finiteNumber(item.seatCount) === 2, timeIndex + 1)
  const snackIndex = eventIndexWhere(events, 'apps:seat-booking:add_snack', item => item.snackId === snack?.id && finiteNumber(item.qty) === 1, seatsIndex + 1)
  const bundleIndex = eventIndexWhere(events, 'apps:seat-booking:select_best_bundle', item => bundles.some(bundle => bundle.id === item.bundleId), snackIndex + 1)
  const couponIndex = eventIndexWhere(events, 'apps:seat-booking:apply_coupon', item => item.code === 'MOVIE10' && item.valid === true, bundleIndex + 1)
  const breakdownIndex = eventIndex(events, 'apps:seat-booking:view_price_breakdown', couponIndex + 1)
  const orderIndex = eventIndexWhere(events, 'apps:seat-booking:confirm_order', item => item.orderId === order?.orderId && finiteNumber(item.seatCount) === 2, breakdownIndex + 1)
  const copyIndex = eventIndexWhere(events, 'apps:seat-booking:copy_order_id', item => [order?.orderId, order?.orderNo].includes(item.orderId), orderIndex + 1)
  const transferIndex = eventIndexWhere(events, 'apps:seat-booking:generate_transfer_code', item => item.orderId === order?.orderId && String(item.code || '') === store.lastTransferCode, copyIndex + 1)
  const passed = created.length === 1
    && Boolean(order)
    && order.showId === show?.id
    && order.showtimeId === showtime?.id
    && order.seats?.length === 2
    && order.snacks?.length === 1
    && finiteNumber(selectedSnack?.qty) === 1
    && bundles.some(item => item.id === order.bundleId)
    && order.coupon === 'MOVIE10'
    && finiteNumber(store.priceBreakdownViewed) === finiteNumber(initial.priceBreakdownViewed) + 1
    && finiteNumber(store.orderIdCopyCount) === finiteNumber(initial.orderIdCopyCount) + 1
    && finiteNumber(store.transferCodeCount) === finiteNumber(initial.transferCodeCount) + 1
    && String(store.lastTransferCode || '').length > 0
    && showIndex >= 0 && timeIndex > showIndex && seatsIndex > timeIndex && snackIndex > seatsIndex
    && bundleIndex > snackIndex && couponIndex > bundleIndex && breakdownIndex > couponIndex
    && orderIndex > breakdownIndex && copyIndex > orderIndex && transferIndex > copyIndex
  return booleanVerdict(passed, {
    actual: { newOrderCount: created.length, order: order ? { orderId: order.orderId, showId: order.showId, showtimeId: order.showtimeId, seatCount: order.seats?.length, snackIds: order.snacks?.map(item => item.id), bundleId: order.bundleId, coupon: order.coupon } : null, breakdownDelta: finiteNumber(store.priceBreakdownViewed) - finiteNumber(initial.priceBreakdownViewed), copyDelta: finiteNumber(store.orderIdCopyCount) - finiteNumber(initial.orderIdCopyCount), transferDelta: finiteNumber(store.transferCodeCount) - finiteNumber(initial.transferCodeCount), eventOrder: [showIndex, timeIndex, seatsIndex, snackIndex, bundleIndex, couponIndex, breakdownIndex, orderIndex, copyIndex, transferIndex] },
    expected: { newOrderCount: 1, showId: show?.id, showtimeId: showtime?.id, seatCount: 2, snackId: snack?.id, bundleIds: bundles.map(item => item.id), coupon: 'MOVIE10', deltas: { breakdown: 1, copy: 1, transfer: 1 }, ordered: true },
    reason: order?.showId === show?.id && order?.showtimeId === showtime?.id ? 'full_transfer_workflow_incomplete' : 'wrong_dynamic_target',
  })
}

function minimumPriceShowtimeIds (show) {
  const showtimes = Array.isArray(show?.showtimes) ? show.showtimes : []
  const minimum = Math.min(...showtimes.map(item => finiteNumber(item.basePrice)))
  return showtimes.filter(item => finiteNumber(item.basePrice) === minimum).map(item => item.id)
}

function seatBookingBundleContract ({ store, initialStore, events }) {
  const initial = requireInitialStore(initialStore)
  const show = initial.shows.find(item => item.id === store.selectedShowId)
  const showtime = show?.showtimes?.find(item => item.id === store.selectedShowtimeId)
  const packages = initial.bundleOptions || []
  const scored = packages.map(item => ({
    item,
    ratio: finiteNumber(item.fee, 0) > 0
      ? (finiteNumber(item.discount, 0) - finiteNumber(item.fee, 0)) / finiteNumber(item.fee, 1)
      : Number.NEGATIVE_INFINITY,
  }))
  const positive = scored.filter(item => item.ratio > 0)
  const targetPackages = positive.length > 0
    ? positive.filter(item => item.ratio === Math.max(...positive.map(candidate => candidate.ratio))).map(item => item.item)
    : packages.filter(item => finiteNumber(item.fee) === Math.min(...packages.map(candidate => finiteNumber(candidate.fee))))
  const bundle = packages.find(item => item.id === store.selectedBundleId)
  const expectedSeatTotal = (store.selectedSeats || []).reduce((sum, seat) => (
    sum + finiteNumber(showtime?.basePrice, 0) + (seat.type === 'Premium' ? finiteNumber(showtime?.premiumDelta, 0) : 0)
  ), 0)
  const expectedSnackTotal = (store.snacks || []).reduce((sum, item) => sum + finiteNumber(item.price, 0) * finiteNumber(item.qty, 0), 0)
  const expectedDiscount = finiteNumber(bundle?.discount, 0) + 20
  const expectedTotal = Math.max(0, expectedSeatTotal + expectedSnackTotal + finiteNumber(bundle?.fee, 0) - expectedDiscount)
  const showIndex = eventIndexWhere(events, 'apps:seat-booking:select_show', item => item.showId === store.selectedShowId)
  const timeIndex = eventIndexWhere(events, 'apps:seat-booking:select_showtime', item => item.showtimeId === store.selectedShowtimeId, showIndex + 1)
  const seatsIndex = eventIndexWhere(events, 'apps:seat-booking:recommend_seats', item => finiteNumber(item.seatCount) === 2, timeIndex + 1)
  const compareIndex = eventIndex(events, 'apps:seat-booking:compare_bundles', seatsIndex + 1)
  const bundleIndex = eventIndexWhere(events, 'apps:seat-booking:select_bundle', item => item.bundleId === store.selectedBundleId, compareIndex + 1)
  const couponIndex = eventIndexWhere(events, 'apps:seat-booking:apply_coupon', item => item.code === 'VIP20' && item.valid === true, bundleIndex + 1)
  const breakdownIndex = eventIndex(events, 'apps:seat-booking:view_price_breakdown', couponIndex + 1)
  const totalsMatch = Math.abs(finiteNumber(store.totals?.seatTotal) - expectedSeatTotal) < 0.01
    && Math.abs(finiteNumber(store.totals?.snackTotal) - expectedSnackTotal) < 0.01
    && Math.abs(finiteNumber(store.totals?.bundleFee) - finiteNumber(bundle?.fee, 0)) < 0.01
    && Math.abs(finiteNumber(store.totals?.discount) - expectedDiscount) < 0.01
    && Math.abs(finiteNumber(store.totals?.total) - expectedTotal) < 0.01
  const passed = Boolean(showtime)
    && showtime.dateKey === store.selectedDateKey
    && store.selectedSeats.length === 2
    && targetPackages.some(item => item.id === store.selectedBundleId)
    && store.coupon === 'VIP20'
    && store.couponValid === true
    && finiteNumber(store.bundleCompareCount) === finiteNumber(initial.bundleCompareCount) + 1
    && finiteNumber(store.priceBreakdownViewed) === finiteNumber(initial.priceBreakdownViewed) + 1
    && totalsMatch
    && showIndex >= 0 && timeIndex > showIndex && seatsIndex > timeIndex && compareIndex > seatsIndex
    && bundleIndex > compareIndex && couponIndex > bundleIndex && breakdownIndex > couponIndex
  return booleanVerdict(passed, {
    actual: {
      showId: store.selectedShowId,
      showtimeId: store.selectedShowtimeId,
      dateKey: store.selectedDateKey,
      seatCount: store.selectedSeats.length,
      bundleId: store.selectedBundleId,
      coupon: store.coupon,
      bundleCompareDelta: finiteNumber(store.bundleCompareCount) - finiteNumber(initial.bundleCompareCount),
      breakdownDelta: finiteNumber(store.priceBreakdownViewed) - finiteNumber(initial.priceBreakdownViewed),
      totals: store.totals,
      eventOrder: [showIndex, timeIndex, seatsIndex, compareIndex, bundleIndex, couponIndex, breakdownIndex],
    },
    expected: { bundleIds: targetPackages.map(item => item.id), coupon: 'VIP20', seatCount: 2, compareDelta: 1, breakdownDelta: 1, totals: { seatTotal: expectedSeatTotal, snackTotal: expectedSnackTotal, bundleFee: finiteNumber(bundle?.fee, 0), discount: expectedDiscount, total: expectedTotal }, ordered: true },
    reason: targetPackages.some(item => item.id === store.selectedBundleId) ? 'bundle_checkout_workflow_incomplete' : 'wrong_dynamic_target',
  })
}

function seatBookingCheapestHoldContract ({ store, initialStore, events }) {
  const initial = requireInitialStore(initialStore)
  const show = initial.shows[0]
  const showtime = show?.showtimes?.find(item => item.id === store.selectedShowtimeId)
  const targetIds = minimumPriceShowtimeIds(show)
  const calendarIndex = eventIndex(events, 'apps:seat-booking:view_price_calendar')
  const selectIndex = eventIndexWhere(events, 'apps:seat-booking:select_showtime', item => item.showtimeId === store.selectedShowtimeId, calendarIndex + 1)
  const seatIndex = eventIndexWhere(events, 'apps:seat-booking:select_seats', item => finiteNumber(item.count) === 1, selectIndex + 1)
  const passed = store.selectedShowId === show?.id
    && targetIds.includes(store.selectedShowtimeId)
    && showtime?.dateKey === store.selectedDateKey
    && store.selectedSeats.length === 1
    && finiteNumber(store.priceCalendarViewed) === finiteNumber(initial.priceCalendarViewed) + 1
    && calendarIndex >= 0 && selectIndex > calendarIndex && seatIndex > selectIndex
  return booleanVerdict(passed, {
    actual: { showId: store.selectedShowId, showtimeId: store.selectedShowtimeId, dateKey: store.selectedDateKey, seatCount: store.selectedSeats.length, calendarDelta: finiteNumber(store.priceCalendarViewed) - finiteNumber(initial.priceCalendarViewed), eventOrder: [calendarIndex, selectIndex, seatIndex] },
    expected: { showId: show?.id, showtimeIds: targetIds, dateKey: showtime?.dateKey, seatCount: 1, calendarDelta: 1, ordered: true },
    reason: store.selectedShowId === show?.id ? 'cheapest_showtime_hold_incomplete' : 'wrong_dynamic_target',
  })
}

function seatBookingCheapestOrderContract ({ store, initialStore, events }) {
  const initial = requireInitialStore(initialStore)
  const show = initial.shows[0]
  const targetIds = minimumPriceShowtimeIds(show)
  const created = newItems(store.orders, initial.orders, 'orderId')
  const order = created.find(item => item.orderId === store.order?.orderId)
  const showIndex = eventIndexWhere(events, 'apps:seat-booking:select_show', item => item.showId === show?.id)
  const calendarIndex = eventIndex(events, 'apps:seat-booking:view_price_calendar', showIndex + 1)
  const timeIndex = eventIndexWhere(events, 'apps:seat-booking:select_showtime', item => targetIds.includes(item.showtimeId), calendarIndex + 1)
  const seatsIndex = eventIndexWhere(events, 'apps:seat-booking:recommend_seats', item => finiteNumber(item.seatCount) === 2, timeIndex + 1)
  const couponIndex = eventIndexWhere(events, 'apps:seat-booking:apply_coupon', item => item.code === 'MOVIE10' && item.valid === true, seatsIndex + 1)
  const orderIndex = eventIndexWhere(events, 'apps:seat-booking:confirm_order', item => item.orderId === order?.orderId && finiteNumber(item.seatCount) === 2, couponIndex + 1)
  const passed = created.length === 1
    && Boolean(order)
    && order.showId === show?.id
    && targetIds.includes(order.showtimeId)
    && order.seats?.length === 2
    && order.coupon === 'MOVIE10'
    && showIndex >= 0 && calendarIndex > showIndex && timeIndex > calendarIndex && seatsIndex > timeIndex && couponIndex > seatsIndex && orderIndex > couponIndex
  return booleanVerdict(passed, {
    actual: { newOrderCount: created.length, order: order ? { orderId: order.orderId, showId: order.showId, showtimeId: order.showtimeId, seatCount: order.seats?.length, coupon: order.coupon } : null, eventOrder: [showIndex, calendarIndex, timeIndex, seatsIndex, couponIndex, orderIndex] },
    expected: { newOrderCount: 1, showId: show?.id, showtimeIds: targetIds, seatCount: 2, coupon: 'MOVIE10', ordered: true },
    reason: order?.showId === show?.id ? 'cheapest_showtime_order_incomplete' : 'wrong_dynamic_target',
  })
}

function seatBookingRebookContract ({ store, initialStore, events }) {
  const initial = requireInitialStore(initialStore)
  const show = initial.shows[0]
  const showtime = show?.showtimes?.[0]
  const created = newItems(store.orders, initial.orders, 'orderId')
  const order = created.find(item => item.orderId === store.order?.orderId)
  const showIndex = eventIndexWhere(events, 'apps:seat-booking:select_show', item => item.showId === show?.id)
  const timeIndex = eventIndexWhere(events, 'apps:seat-booking:select_showtime', item => item.showtimeId === showtime?.id, showIndex + 1)
  const seatsIndex = eventIndexWhere(events, 'apps:seat-booking:recommend_seats', item => finiteNumber(item.seatCount) === 2, timeIndex + 1)
  const orderIndex = eventIndexWhere(events, 'apps:seat-booking:confirm_order', item => item.orderId === order?.orderId && finiteNumber(item.seatCount) === 2, seatsIndex + 1)
  const rebookIndex = eventIndexWhere(events, 'apps:seat-booking:rebook_order', item => item.orderId === order?.orderId && finiteNumber(item.count) === finiteNumber(initial.rebookCount) + 1, orderIndex + 1)
  const passed = created.length === 1
    && Boolean(order)
    && order.showId === show?.id
    && order.showtimeId === showtime?.id
    && order.seats?.length === 2
    && finiteNumber(store.rebookCount) === finiteNumber(initial.rebookCount) + 1
    && showIndex >= 0 && timeIndex > showIndex && seatsIndex > timeIndex && orderIndex > seatsIndex && rebookIndex > orderIndex
  return booleanVerdict(passed, {
    actual: { newOrderCount: created.length, order: order ? { orderId: order.orderId, showId: order.showId, showtimeId: order.showtimeId, seatCount: order.seats?.length } : null, rebookDelta: finiteNumber(store.rebookCount) - finiteNumber(initial.rebookCount), eventOrder: [showIndex, timeIndex, seatsIndex, orderIndex, rebookIndex] },
    expected: { newOrderCount: 1, showId: show?.id, showtimeId: showtime?.id, seatCount: 2, rebookDelta: 1, ordered: true },
    reason: order?.showId === show?.id && order?.showtimeId === showtime?.id ? 'booking_rebook_sequence_incomplete' : 'wrong_dynamic_target',
  })
}

function takeoutOpenMerchants (store) {
  return (store?.merchants || []).filter(item => item.open !== false)
}

function takeoutCommonCategory (store) {
  const counts = countBy(takeoutOpenMerchants(store).flatMap(item => item.categories || []), item => item)
  if (!counts.size) return ''
  const maximum = Math.max(...counts.values())
  return [...counts.entries()]
    .filter(([, count]) => count === maximum)
    .map(([category]) => category)
    .sort((left, right) => String(left).localeCompare(String(right)))[0] || ''
}

function takeoutMenuProducts (store, merchantId) {
  return (store?.merchantMenus?.[merchantId]?.categories || []).flatMap(category => category.products || [])
}

function takeoutMenuOptions (store, merchantId) {
  return takeoutMenuProducts(store, merchantId).flatMap(product => (
    (product.skus || []).map(sku => ({
      productId: product.id,
      skuId: sku.id,
      product,
      sku,
      price: finiteNumber(sku.price),
    }))
  ))
}

function takeoutNewOrders (store, initial) {
  return newItems(store.orders, initial.orders, 'orderId')
}

function takeoutAvailableCoupons (store, merchantId, subtotal = null) {
  return (store?.coupons || []).filter(item => (
    (!item.merchantId || item.merchantId === merchantId)
    && (subtotal === null || subtotal >= finiteNumber(item.threshold, 0))
  ))
}

function maximumDiscountCouponIds (coupons) {
  const maximum = Math.max(...(coupons || []).map(item => finiteNumber(item.discount)), Number.NEGATIVE_INFINITY)
  return (coupons || []).filter(item => finiteNumber(item.discount) === maximum).map(item => item.id)
}

function takeoutCommonCategoryContract ({ store, initialStore, events }) {
  const initial = requireInitialStore(initialStore)
  const category = takeoutCommonCategory(initial)
  const candidates = takeoutOpenMerchants(initial).filter(item => item.categories?.includes(category))
  const maximumRating = Math.max(...candidates.map(item => finiteNumber(item.rating)))
  const targetIds = candidates.filter(item => finiteNumber(item.rating) === maximumRating).map(item => item.id)
  const query = String(store.keyword || '').trim().toLowerCase()
  const searchIndex = eventIndexWhere(events, 'apps:takeout:search', item => String(item.keyword || '').trim().toLowerCase() === String(category).toLowerCase())
  const viewIndex = eventIndexWhere(events, 'apps:takeout:view_merchant', item => targetIds.includes(item.merchantId), searchIndex + 1)
  const passed = Boolean(category)
    && query === String(category).toLowerCase()
    && targetIds.includes(store.selectedMerchantId)
    && store.currentPane === 'merchant'
    && searchIndex >= 0 && viewIndex > searchIndex
  return booleanVerdict(passed, {
    actual: { query: store.keyword, selectedMerchantId: store.selectedMerchantId, currentPane: store.currentPane, eventOrder: [searchIndex, viewIndex] },
    expected: { query: category, merchantIds: targetIds, currentPane: 'merchant', ordered: true },
    reason: targetIds.includes(store.selectedMerchantId) ? 'common_category_search_or_view_incomplete' : 'wrong_dynamic_target',
  })
}

function takeoutHighestRatedContract ({ store, initialStore, events }) {
  const initial = requireInitialStore(initialStore)
  const merchants = takeoutOpenMerchants(initial)
  const maximum = Math.max(...merchants.map(item => finiteNumber(item.rating)))
  const targetIds = merchants.filter(item => finiteNumber(item.rating) === maximum).map(item => item.id)
  const sortIndex = eventIndexWhere(events, 'apps:takeout:sort', item => item.sort === 'rating')
  const viewIndex = eventIndexWhere(events, 'apps:takeout:view_merchant', item => targetIds.includes(item.merchantId), sortIndex + 1)
  const passed = store.sort === 'rating'
    && targetIds.includes(store.selectedMerchantId)
    && store.currentPane === 'merchant'
    && sortIndex >= 0 && viewIndex > sortIndex
  return booleanVerdict(passed, {
    actual: { sort: store.sort, selectedMerchantId: store.selectedMerchantId, currentPane: store.currentPane, eventOrder: [sortIndex, viewIndex] },
    expected: { sort: 'rating', merchantIds: targetIds, currentPane: 'merchant', ordered: true },
    reason: targetIds.includes(store.selectedMerchantId) ? 'rating_sort_or_merchant_view_incomplete' : 'wrong_dynamic_target',
  })
}

function takeoutPriceExtremeCartContract ({ store, initialStore, events }) {
  const initial = requireInitialStore(initialStore)
  const open = takeoutOpenMerchants(initial)
  const maximumRating = Math.max(...open.map(item => finiteNumber(item.rating)))
  const merchantIds = open.filter(item => finiteNumber(item.rating) === maximumRating).map(item => item.id)
  const options = takeoutMenuOptions(initial, store.cartMerchantId)
  const minimum = Math.min(...options.map(item => item.price))
  const maximum = Math.max(...options.map(item => item.price))
  const minimumIds = options.filter(item => item.price === minimum).map(item => `${item.productId}:${item.skuId}`)
  const maximumIds = options.filter(item => item.price === maximum).map(item => `${item.productId}:${item.skuId}`)
  const minimumLine = store.cartItems.find(item => minimumIds.includes(`${item.productId}:${item.skuId}`) && finiteNumber(item.qty) === 3)
  const maximumLine = store.cartItems.find(item => maximumIds.includes(`${item.productId}:${item.skuId}`) && finiteNumber(item.qty) === 1 && item.key !== minimumLine?.key)
  const sortIndex = eventIndexWhere(events, 'apps:takeout:sort', item => item.sort === 'rating')
  const viewIndex = eventIndexWhere(events, 'apps:takeout:view_merchant', item => item.merchantId === store.cartMerchantId, sortIndex + 1)
  const addIndex = eventIndexWhere(events, 'apps:takeout:add_item', item => item.merchantId === store.cartMerchantId, viewIndex + 1)
  const quantityIndex = eventIndexWhere(events, 'apps:takeout:update_cart_qty', item => finiteNumber(item.qty) === 3, addIndex + 1)
  const passed = store.sort === 'rating'
    && merchantIds.includes(store.cartMerchantId)
    && store.selectedMerchantId === store.cartMerchantId
    && store.cartItems.length === 2
    && Boolean(minimumLine)
    && Boolean(maximumLine)
    && sortIndex >= 0 && viewIndex > sortIndex && addIndex > viewIndex && quantityIndex > addIndex
  return booleanVerdict(passed, {
    actual: { sort: store.sort, merchantId: store.cartMerchantId, cart: store.cartItems.map(item => ({ productId: item.productId, skuId: item.skuId, qty: item.qty, price: item.price })), eventOrder: [sortIndex, viewIndex, addIndex, quantityIndex] },
    expected: { merchantIds, minimumOptionIds: minimumIds, minimumQty: 3, maximumOptionIds: maximumIds, maximumQty: 1, cartLineCount: 2, ordered: true },
    reason: merchantIds.includes(store.cartMerchantId) ? 'price_extreme_cart_incomplete' : 'wrong_dynamic_target',
  })
}

function takeoutScheduledCouponOrderContract ({ store, initialStore, events }) {
  const initial = requireInitialStore(initialStore)
  const created = takeoutNewOrders(store, initial)
  const order = created.find(item => item.orderId === store.selectedOrderId)
  const merchant = initial.merchants.find(item => item.id === order?.merchantId)
  const subtotal = (order?.items || []).reduce((sum, item) => sum + finiteNumber(item.price, 0) * finiteNumber(item.qty, 0), 0)
  const coupons = takeoutAvailableCoupons(initial, order?.merchantId)
  const couponIds = maximumDiscountCouponIds(coupons)
  const coupon = coupons.find(item => item.id === order?.selectedCouponId)
  const address = initial.addresses.find(item => item.id === order?.addressId)
  const couponIndex = eventIndexWhere(events, 'apps:takeout:apply_coupon', item => item.couponId === order?.selectedCouponId)
  const scheduleIndex = eventIndexWhere(events, 'apps:takeout:set_delivery_mode', item => item.mode === 'reserve' && item.reserveSlot === address?.slotHints?.[0], couponIndex + 1)
  const orderIndex = eventIndexWhere(events, 'apps:takeout:submit_order', item => item.orderId === order?.orderId && item.couponId === order?.selectedCouponId && item.deliveryMode === 'reserve' && item.reserveSlot === address?.slotHints?.[0], scheduleIndex + 1)
  const passed = created.length === 1
    && merchant?.open !== false
    && couponIds.includes(order?.selectedCouponId)
    && subtotal >= finiteNumber(coupon?.threshold, Number.POSITIVE_INFINITY)
    && Math.abs(finiteNumber(order?.totals?.subtotal) - subtotal) < 0.01
    && order?.deliveryMode === 'reserve'
    && Boolean(address?.slotHints?.[0])
    && order?.reserveSlot === address.slotHints[0]
    && couponIndex >= 0 && scheduleIndex > couponIndex && orderIndex > scheduleIndex
  return booleanVerdict(passed, {
    actual: { newOrderCount: created.length, order: order ? { orderId: order.orderId, merchantId: order.merchantId, couponId: order.selectedCouponId, subtotal, deliveryMode: order.deliveryMode, reserveSlot: order.reserveSlot, addressId: order.addressId } : null, eventOrder: [couponIndex, scheduleIndex, orderIndex] },
    expected: { newOrderCount: 1, openMerchant: true, couponIds, threshold: coupon?.threshold, deliveryMode: 'reserve', reserveSlot: address?.slotHints?.[0], ordered: true },
    reason: couponIds.includes(order?.selectedCouponId) ? 'scheduled_coupon_order_incomplete' : 'wrong_dynamic_target',
  })
}

function takeoutCommonCategoryOrderContract ({ store, initialStore, events }) {
  const initial = requireInitialStore(initialStore)
  const category = takeoutCommonCategory(initial)
  const categoryMerchants = takeoutOpenMerchants(initial).filter(item => item.categories?.includes(category))
  const minimumFee = Math.min(...categoryMerchants.map(item => finiteNumber(item.delivery?.fee)))
  const minimumFeeMerchants = categoryMerchants.filter(item => finiteNumber(item.delivery?.fee) === minimumFee)
  const maximumRating = Math.max(...minimumFeeMerchants.map(item => finiteNumber(item.rating)))
  const merchantIds = minimumFeeMerchants.filter(item => finiteNumber(item.rating) === maximumRating).map(item => item.id)
  const created = takeoutNewOrders(store, initial)
  const order = created.find(item => item.orderId === store.selectedOrderId)
  const products = takeoutMenuProducts(initial, order?.merchantId)
  const sortedSales = [...products].map(item => finiteNumber(item.monthlySales)).sort((left, right) => right - left)
  const thirdSales = sortedSales[2]
  const eligibleProductIds = products.filter(item => finiteNumber(item.monthlySales) >= thirdSales).map(item => item.id)
  const orderProductIds = [...new Set((order?.items || []).map(item => item.productId))]
  const subtotal = (order?.items || []).reduce((sum, item) => sum + finiteNumber(item.price, 0) * finiteNumber(item.qty, 0), 0)
  const coupons = takeoutAvailableCoupons(initial, order?.merchantId, subtotal)
  const couponIds = maximumDiscountCouponIds(coupons)
  const address = initial.addresses.find(item => item.id === order?.addressId)
  const searchIndex = eventIndexWhere(events, 'apps:takeout:search', item => String(item.keyword || '').trim().toLowerCase() === String(category).toLowerCase())
  const viewIndex = eventIndexWhere(events, 'apps:takeout:view_merchant', item => item.merchantId === order?.merchantId, searchIndex + 1)
  const orderIndex = eventIndexWhere(events, 'apps:takeout:submit_order', item => item.orderId === order?.orderId, viewIndex + 1)
  const passed = created.length === 1
    && String(store.keyword || '').trim().toLowerCase() === String(category).toLowerCase()
    && merchantIds.includes(order?.merchantId)
    && order?.items?.length === 3
    && orderProductIds.length === 3
    && orderProductIds.every(id => eligibleProductIds.includes(id))
    && order.items.every(item => finiteNumber(item.qty) === 1)
    && couponIds.includes(order.selectedCouponId)
    && order.deliveryMode === 'reserve'
    && Boolean(address?.slotHints?.[0])
    && order.reserveSlot === address.slotHints[0]
    && searchIndex >= 0 && viewIndex > searchIndex && orderIndex > viewIndex
  return booleanVerdict(passed, {
    actual: { query: store.keyword, newOrderCount: created.length, order: order ? { orderId: order.orderId, merchantId: order.merchantId, productIds: orderProductIds, quantities: order.items.map(item => item.qty), couponId: order.selectedCouponId, deliveryMode: order.deliveryMode, reserveSlot: order.reserveSlot } : null, eventOrder: [searchIndex, viewIndex, orderIndex] },
    expected: { query: category, merchantIds, eligibleTopThreeProductIds: eligibleProductIds, distinctProductCount: 3, eachQuantity: 1, couponIds, deliveryMode: 'reserve', reserveSlot: address?.slotHints?.[0], ordered: true },
    reason: merchantIds.includes(order?.merchantId) ? 'common_category_order_incomplete' : 'wrong_dynamic_target',
  })
}

function takeoutNearbyPriceExtremeOrderContract ({ store, initialStore, events }) {
  const initial = requireInitialStore(initialStore)
  const nearestTwo = takeoutOpenMerchants(initial)
    .map((item, index) => ({ item, index }))
    .sort((left, right) => finiteNumber(left.item.distance) - finiteNumber(right.item.distance) || left.index - right.index)
    .slice(0, 2)
    .map(entry => entry.item)
  const maximumRating = Math.max(...nearestTwo.map(item => finiteNumber(item.rating)))
  const merchantIds = nearestTwo.filter(item => finiteNumber(item.rating) === maximumRating).map(item => item.id)
  const created = takeoutNewOrders(store, initial)
  const order = created.find(item => item.orderId === store.selectedOrderId)
  const options = takeoutMenuOptions(initial, order?.merchantId)
  const minimum = Math.min(...options.map(item => item.price))
  const maximum = Math.max(...options.map(item => item.price))
  const minimumIds = options.filter(item => item.price === minimum).map(item => `${item.productId}:${item.skuId}`)
  const maximumIds = options.filter(item => item.price === maximum).map(item => `${item.productId}:${item.skuId}`)
  const minimumLine = order?.items?.find(item => minimumIds.includes(`${item.productId}:${item.skuId}`) && finiteNumber(item.qty) === 2)
  const maximumLine = order?.items?.find(item => maximumIds.includes(`${item.productId}:${item.skuId}`) && finiteNumber(item.qty) === 1 && item.key !== minimumLine?.key)
  const sortIndex = eventIndexWhere(events, 'apps:takeout:sort', item => item.sort === 'distance')
  const viewIndex = eventIndexWhere(events, 'apps:takeout:view_merchant', item => item.merchantId === order?.merchantId, sortIndex + 1)
  const orderIndex = eventIndexWhere(events, 'apps:takeout:submit_order', item => item.orderId === order?.orderId, viewIndex + 1)
  const passed = created.length === 1
    && store.sort === 'distance'
    && merchantIds.includes(order?.merchantId)
    && order?.items?.length === 2
    && Boolean(minimumLine)
    && Boolean(maximumLine)
    && !order.selectedCouponId
    && !order.couponTitle
    && order.deliveryMode === 'now'
    && !order.reserveSlot
    && sortIndex >= 0 && viewIndex > sortIndex && orderIndex > viewIndex
  return booleanVerdict(passed, {
    actual: { sort: store.sort, newOrderCount: created.length, order: order ? { orderId: order.orderId, merchantId: order.merchantId, items: order.items.map(item => ({ productId: item.productId, skuId: item.skuId, qty: item.qty })), couponId: order.selectedCouponId, deliveryMode: order.deliveryMode, reserveSlot: order.reserveSlot } : null, eventOrder: [sortIndex, viewIndex, orderIndex] },
    expected: { sort: 'distance', merchantIds, minimumOptionIds: minimumIds, minimumQty: 2, maximumOptionIds: maximumIds, maximumQty: 1, itemLineCount: 2, couponId: '', deliveryMode: 'now', reserveSlot: '', ordered: true },
    reason: merchantIds.includes(order?.merchantId) ? 'nearby_price_extreme_order_incomplete' : 'wrong_dynamic_target',
  })
}

function takeoutRecentDeliveryContract ({ store, initialStore, events }) {
  const initial = requireInitialStore(initialStore)
  const candidates = initial.orders.filter(item => finiteNumber(item.statusIndex) === 3)
  const latest = Math.max(...candidates.map(item => finiteNumber(item.createdAtTs)), Number.NEGATIVE_INFINITY)
  const targetIds = candidates.filter(item => finiteNumber(item.createdAtTs) === latest).map(item => item.orderId)
  const targetId = targetIds.find(id => store.orders.some(item => item.orderId === id && finiteNumber(item.statusIndex) === 4))
  const historyIndex = eventIndex(events, 'apps:takeout:navigate_to_order_history')
  const openIndex = eventIndexWhere(events, 'apps:takeout:open_order', item => item.orderId === targetId, historyIndex + 1)
  const advanceIndex = eventIndexWhere(events, 'apps:takeout:advance_order', item => item.orderId === targetId && finiteNumber(item.statusIndex) === 4, openIndex + 1)
  const confirmIndex = eventIndexWhere(events, 'apps:takeout:confirm_receipt', item => item.orderId === targetId && finiteNumber(item.statusIndex) === 4, advanceIndex + 1)
  const passed = targetIds.includes(targetId)
    && store.selectedOrderId === targetId
    && historyIndex >= 0 && openIndex > historyIndex && advanceIndex > openIndex && confirmIndex > advanceIndex
  return booleanVerdict(passed, {
    actual: { selectedOrderId: store.selectedOrderId, deliveredOrderId: targetId, eventOrder: [historyIndex, openIndex, advanceIndex, confirmIndex] },
    expected: { orderIds: targetIds, resetStatusIndex: 3, finalStatusIndex: 4, ordered: true },
    reason: targetIds.includes(targetId) ? 'delivery_review_or_confirmation_sequence_incomplete' : 'wrong_dynamic_target',
  })
}

function takeoutRecentCompletedReorderContract ({ store, initialStore, events }) {
  const initial = requireInitialStore(initialStore)
  const candidates = initial.orders.filter(item => finiteNumber(item.statusIndex) >= 4)
  const latest = Math.max(...candidates.map(item => finiteNumber(item.createdAtTs)), Number.NEGATIVE_INFINITY)
  const targets = candidates.filter(item => finiteNumber(item.createdAtTs) === latest)
  const targetIds = targets.map(item => item.orderId)
  const repeated = eventPayloads(events, 'apps:takeout:repeat_order').find(item => targetIds.includes(item.orderId))
  const target = targets.find(item => item.orderId === repeated?.orderId)
  const expectedCart = (target?.items || []).map(item => `${item.productId}:${item.skuId}:${finiteNumber(item.qty)}`).sort()
  const actualCart = (store.cartItems || []).map(item => `${item.productId}:${item.skuId}:${finiteNumber(item.qty)}`).sort()
  const historyIndex = eventIndex(events, 'apps:takeout:navigate_to_order_history')
  const openIndex = eventIndexWhere(events, 'apps:takeout:open_order', item => item.orderId === target?.orderId, historyIndex + 1)
  const repeatIndex = eventIndexWhere(events, 'apps:takeout:repeat_order', item => item.orderId === target?.orderId, openIndex + 1)
  const passed = Boolean(target)
    && store.cartMerchantId === target.merchantId
    && JSON.stringify(actualCart) === JSON.stringify(expectedCart)
    && !store.selectedCouponId
    && store.deliveryMode === 'now'
    && finiteNumber(store.reorderCount) === finiteNumber(initial.reorderCount) + 1
    && historyIndex >= 0 && openIndex > historyIndex && repeatIndex > openIndex
  return booleanVerdict(passed, {
    actual: { targetOrderId: target?.orderId, cartMerchantId: store.cartMerchantId, cart: actualCart, couponId: store.selectedCouponId, deliveryMode: store.deliveryMode, reorderDelta: finiteNumber(store.reorderCount) - finiteNumber(initial.reorderCount), eventOrder: [historyIndex, openIndex, repeatIndex] },
    expected: { orderIds: targetIds, merchantId: target?.merchantId, cart: expectedCart, couponId: '', deliveryMode: 'now', reorderDelta: 1, ordered: true },
    reason: target ? 'completed_order_rebuild_incomplete' : 'wrong_dynamic_target',
  })
}

function takeoutOptimizedCheckoutContract ({ store, initialStore, events }) {
  const initial = requireInitialStore(initialStore)
  const created = takeoutNewOrders(store, initial)
  const order = created.find(item => item.orderId === store.selectedOrderId)
  const subtotal = (order?.items || []).reduce((sum, item) => sum + finiteNumber(item.price, 0) * finiteNumber(item.qty, 0), 0)
  const couponIds = maximumDiscountCouponIds(takeoutAvailableCoupons(initial, order?.merchantId, subtotal))
  const address = initial.addresses.find(item => item.id === order?.addressId)
  const addRows = events.map((event, index) => ({ event, index })).filter(row => row.event?.name === 'apps:takeout:add_item' && row.event?.payload?.merchantId === order?.merchantId)
  const couponIndex = eventIndexWhere(events, 'apps:takeout:apply_coupon', item => item.couponId === order?.selectedCouponId, (addRows.at(-1)?.index ?? -1) + 1)
  const scheduleIndex = eventIndexWhere(events, 'apps:takeout:set_delivery_mode', item => item.mode === 'reserve' && item.reserveSlot === address?.slotHints?.[0], couponIndex + 1)
  const submitIndex = eventIndexWhere(events, 'apps:takeout:submit_order', item => item.orderId === order?.orderId && item.couponId === order?.selectedCouponId && item.reserveSlot === address?.slotHints?.[0], scheduleIndex + 1)
  const distinctProducts = new Set((order?.items || []).map(item => item.productId))
  const passed = created.length === 1
    && distinctProducts.size >= 2
    && couponIds.includes(order?.selectedCouponId)
    && order?.deliveryMode === 'reserve'
    && Boolean(address?.slotHints?.[0])
    && order?.reserveSlot === address.slotHints[0]
    && addRows.length >= 2 && couponIndex > addRows.at(-1).index && scheduleIndex > couponIndex && submitIndex > scheduleIndex
  return booleanVerdict(passed, {
    actual: { newOrderCount: created.length, order: order ? { orderId: order.orderId, merchantId: order.merchantId, distinctProductCount: distinctProducts.size, subtotal, couponId: order.selectedCouponId, deliveryMode: order.deliveryMode, reserveSlot: order.reserveSlot } : null, eventOrder: [addRows.at(-1)?.index ?? -1, couponIndex, scheduleIndex, submitIndex] },
    expected: { newOrderCount: 1, distinctProductCountAtLeast: 2, couponIds, deliveryMode: 'reserve', reserveSlot: address?.slotHints?.[0], ordered: true },
    reason: couponIds.includes(order?.selectedCouponId) ? 'optimized_checkout_incomplete' : 'wrong_dynamic_target',
  })
}

function takeoutNewOrderLifecycleContract ({ store, initialStore, events }) {
  const initial = requireInitialStore(initialStore)
  const created = takeoutNewOrders(store, initial)
  const submit = eventPayloads(events, 'apps:takeout:submit_order').find(item => created.some(order => order.orderId === item.orderId))
  const order = store.orders.find(item => item.orderId === submit?.orderId)
  const submitIndex = eventIndexWhere(events, 'apps:takeout:submit_order', item => item.orderId === order?.orderId)
  const openIndex = eventIndexWhere(events, 'apps:takeout:open_order', item => item.orderId === order?.orderId, submitIndex + 1)
  let cursor = openIndex
  const advances = [2, 3, 4].map(statusIndex => {
    const index = eventIndexWhere(events, 'apps:takeout:advance_order', item => item.orderId === order?.orderId && finiteNumber(item.statusIndex) === statusIndex, cursor + 1)
    cursor = index
    return index
  })
  const confirmIndex = eventIndexWhere(events, 'apps:takeout:confirm_receipt', item => item.orderId === order?.orderId && finiteNumber(item.statusIndex) === 4, cursor + 1)
  const passed = created.length === 1
    && Boolean(order)
    && finiteNumber(order.statusIndex) === 4
    && order.canAdvance === false
    && store.selectedOrderId === order.orderId
    && submitIndex >= 0 && openIndex > submitIndex && advances.every((index, position) => index > (position === 0 ? openIndex : advances[position - 1])) && confirmIndex > advances[2]
  return booleanVerdict(passed, {
    actual: { newOrderCount: created.length, orderId: order?.orderId, statusIndex: order?.statusIndex, canAdvance: order?.canAdvance, selectedOrderId: store.selectedOrderId, eventOrder: [submitIndex, openIndex, ...advances, confirmIndex] },
    expected: { newOrderCount: 1, finalStatusIndex: 4, canAdvance: false, orderedStatusIndexes: [2, 3, 4], selected: true },
    reason: order ? 'new_order_lifecycle_incomplete' : 'missing_rollout_order',
  })
}

function takeoutLargestMenuLifecycleContract ({ store, initialStore, events }) {
  const initial = requireInitialStore(initialStore)
  const counts = initial.merchants.map(merchant => ({ merchant, count: takeoutMenuProducts(initial, merchant.id).length }))
  const maximumCount = Math.max(...counts.map(item => item.count))
  const targetMerchantIds = counts.filter(item => item.count === maximumCount).map(item => item.merchant.id)
  const created = takeoutNewOrders(store, initial)
  const order = created.find(item => targetMerchantIds.includes(item.merchantId))
  const products = takeoutMenuProducts(initial, order?.merchantId).map((product, index) => {
    const options = (product.skus || []).map(sku => ({ sku, price: finiteNumber(sku.price) })).sort((left, right) => left.price - right.price)
    return { product, index, option: options[0], price: options[0]?.price }
  })
  const cheapest = [...products].sort((left, right) => left.price - right.price || left.index - right.index).slice(0, 2)
  const cheapestIds = new Set(cheapest.map(item => item.product.id))
  const expensive = [...products].filter(item => !cheapestIds.has(item.product.id)).sort((left, right) => right.price - left.price || left.index - right.index)[0]
  const expectedItems = [...cheapest, expensive].filter(Boolean).map(item => `${item.product.id}:${item.option?.sku?.id}:1`).sort()
  const actualItems = (order?.items || []).map(item => `${item.productId}:${item.skuId}:${finiteNumber(item.qty)}`).sort()
  const viewIndex = eventIndexWhere(events, 'apps:takeout:view_merchant', item => item.merchantId === order?.merchantId)
  const submitIndex = eventIndexWhere(events, 'apps:takeout:submit_order', item => item.orderId === order?.orderId, viewIndex + 1)
  let cursor = submitIndex
  const advances = [2, 3, 4].map(statusIndex => {
    const index = eventIndexWhere(events, 'apps:takeout:advance_order', item => item.orderId === order?.orderId && finiteNumber(item.statusIndex) === statusIndex, cursor + 1)
    cursor = index
    return index
  })
  const repeatIndex = eventIndexWhere(events, 'apps:takeout:repeat_order', item => item.orderId === order?.orderId, cursor + 1)
  const repeatedCart = (store.cartItems || []).map(item => `${item.productId}:${item.skuId}:${finiteNumber(item.qty)}`).sort()
  const passed = created.length === 1
    && expectedItems.length === 3
    && JSON.stringify(actualItems) === JSON.stringify(expectedItems)
    && finiteNumber(order?.statusIndex) === 4
    && JSON.stringify(repeatedCart) === JSON.stringify(expectedItems)
    && store.cartMerchantId === order?.merchantId
    && finiteNumber(store.reorderCount) === finiteNumber(initial.reorderCount) + 1
    && viewIndex >= 0 && submitIndex > viewIndex && advances.every((index, position) => index > (position === 0 ? submitIndex : advances[position - 1])) && repeatIndex > advances[2]
  return booleanVerdict(passed, {
    actual: { targetMerchantId: order?.merchantId, maximumMenuCount: maximumCount, newOrderCount: created.length, orderItems: actualItems, finalStatusIndex: order?.statusIndex, repeatedCart, reorderDelta: finiteNumber(store.reorderCount) - finiteNumber(initial.reorderCount), eventOrder: [viewIndex, submitIndex, ...advances, repeatIndex] },
    expected: { merchantIds: targetMerchantIds, orderItems: expectedItems, finalStatusIndex: 4, repeatedCartMatches: true, reorderDelta: 1, ordered: true },
    reason: targetMerchantIds.includes(order?.merchantId) ? 'menu_order_lifecycle_incomplete' : 'wrong_dynamic_target',
  })
}

function engineerJobTargets (initial, { excludeApplied = false } = {}) {
  const applied = new Set((initial.applications || []).map(item => item.jobId))
  const matches = (initial.jobs || []).filter(item => (
    String(item.title || '').toLowerCase().includes('engineer')
    && (!excludeApplied || !applied.has(item.id))
  ))
  const maximum = Math.max(...matches.map(item => finiteNumber(item.salaryMax)), Number.NEGATIVE_INFINITY)
  return matches.filter(item => finiteNumber(item.salaryMax) === maximum)
}

function jobRecommendationScore (initial, job) {
  const intent = initial.intent || {}
  const expectedSalary = finiteNumber(String(intent.salary || '').match(/(\d+(?:\.\d+)?)/)?.[1], 0)
  let score = 0
  if (intent.role && String(job.title || '').includes(intent.role)) score += 5
  if (intent.industry && job.companyIndustry === intent.industry) score += 4
  if (intent.city && job.city === intent.city) score += 3
  if (expectedSalary && finiteNumber(job.salaryMax) >= expectedSalary) score += 2
  if (job.expRequirement === 'Any' || job.expRequirement === 'Fresh Graduate') score += 1
  return score
}

function topRecommendedUnappliedJobs (initial) {
  const applied = new Set((initial.applications || []).map(item => item.jobId))
  const candidates = (initial.jobs || []).filter(item => !applied.has(item.id))
  const maximum = Math.max(...candidates.map(item => jobRecommendationScore(initial, item)), Number.NEGATIVE_INFINITY)
  return candidates.filter(item => jobRecommendationScore(initial, item) === maximum)
}

function jobSimulatorEngineerDetailContract ({ store, initialStore, events }) {
  const initial = requireInitialStore(initialStore)
  const targets = engineerJobTargets(initial)
  const query = String(store.filters?.keyword || '').trim().toLowerCase()
  const filterIndex = eventIndexWhere(events, 'apps:job-simulator:set_filters', item => String(item.filters?.keyword || '').trim().toLowerCase() === 'engineer')
  const viewIndex = eventIndexWhere(events, 'apps:job-simulator:view_job_detail', item => item.jobId === store.selectedJobId, filterIndex + 1)
  const passed = query === 'engineer'
    && targets.some(item => item.id === store.selectedJobId)
    && filterIndex >= 0
    && viewIndex > filterIndex
  return booleanVerdict(passed, {
    actual: { query, selectedJobId: store.selectedJobId, salaryMax: initial.jobs.find(item => item.id === store.selectedJobId)?.salaryMax, eventOrder: [filterIndex, viewIndex] },
    expected: { query: 'engineer', jobIds: targets.map(item => item.id), salaryMax: targets[0]?.salaryMax, ordered: true },
    reason: targets.some(item => item.id === store.selectedJobId) ? 'engineer_filter_or_detail_event_missing' : 'wrong_dynamic_target',
  })
}

function jobSimulatorEngineerApplicationContract ({ store, initialStore, events }) {
  const initial = requireInitialStore(initialStore)
  const targets = engineerJobTargets(initial, { excludeApplied: true })
  const created = newItems(store.applications, initial.applications)
  const application = created.find(item => targets.some(target => target.id === item.jobId))
  const filterIndex = eventIndexWhere(events, 'apps:job-simulator:set_filters', item => String(item.filters?.keyword || '').trim().toLowerCase() === 'engineer')
  const viewIndex = eventIndexWhere(events, 'apps:job-simulator:view_job_detail', item => item.jobId === application?.jobId, filterIndex + 1)
  const favoriteIndex = eventIndexWhere(events, 'apps:job-simulator:toggle_favorite', item => item.jobId === application?.jobId && item.favorited === true, viewIndex + 1)
  const applyIndex = eventIndexWhere(events, 'apps:job-simulator:quick_apply', item => item.jobId === application?.jobId && item.applicationId === application?.id, favoriteIndex + 1)
  const passed = String(store.filters?.keyword || '').trim().toLowerCase() === 'engineer'
    && created.length === 1
    && Boolean(application)
    && application.stage === 'Application Sent'
    && store.favorites.includes(application.jobId)
    && store.selectedJobId === application.jobId
    && filterIndex >= 0 && viewIndex > filterIndex && favoriteIndex > viewIndex && applyIndex > favoriteIndex
  return booleanVerdict(passed, {
    actual: { query: store.filters?.keyword, newApplicationCount: created.length, application: application || null, favorited: store.favorites.includes(application?.jobId), selectedJobId: store.selectedJobId, eventOrder: [filterIndex, viewIndex, favoriteIndex, applyIndex] },
    expected: { query: 'engineer', jobIds: targets.map(item => item.id), newApplicationCount: 1, stage: 'Application Sent', favorited: true, ordered: true },
    reason: application ? 'engineer_application_workflow_incomplete' : 'wrong_dynamic_target',
  })
}

function jobSimulatorPipelineContract ({ store, initialStore, events }) {
  const initial = requireInitialStore(initialStore)
  const jobTargets = topRecommendedUnappliedJobs(initial)
  const earliestInterview = [...(initial.interviews || [])]
    .map((item, index) => ({ ...item, _index: index }))
    .sort((left, right) => `${left.date} ${left.slot}`.localeCompare(`${right.date} ${right.slot}`) || left._index - right._index)[0]
  const created = newItems(store.applications, initial.applications)
  const application = created.find(item => jobTargets.some(target => target.id === item.jobId))
  const interview = store.interviews.find(item => item.id === earliestInterview?.id)
  const viewIndex = eventIndexWhere(events, 'apps:job-simulator:view_job_detail', item => item.jobId === application?.jobId)
  const applyIndex = eventIndexWhere(events, 'apps:job-simulator:quick_apply', item => item.jobId === application?.jobId && item.applicationId === application?.id, viewIndex + 1)
  const prepIndex = eventIndex(events, 'apps:job-simulator:navigate_to_interview_prep', applyIndex + 1)
  const answerIndex = eventIndexWhere(events, 'apps:job-simulator:save_interview_answers', item => (
    item.interviewId === earliestInterview?.id
    && finiteNumber(item.answerCount) === finiteNumber(earliestInterview?.questions?.length)
    && finiteNumber(item.nonEmptyCount) === finiteNumber(earliestInterview?.questions?.length)
  ), prepIndex + 1)
  const trackIndex = eventIndexWhere(events, 'apps:job-simulator:check_delivery_tracking', item => item.applicationId === application?.id, answerIndex + 1)
  const answersComplete = Boolean(interview)
    && interview.answers?.length === earliestInterview?.questions?.length
    && interview.answers.every(answer => String(answer || '').trim().length > 0)
  const passed = created.length === 1
    && Boolean(application)
    && application.stage === 'Application Sent'
    && answersComplete
    && store.ui?.selectedApplicationId === application.id
    && viewIndex >= 0 && applyIndex > viewIndex && prepIndex > applyIndex && answerIndex > prepIndex && trackIndex > answerIndex
  return booleanVerdict(passed, {
    actual: { newApplicationCount: created.length, application: application || null, interviewId: interview?.id, answerCount: interview?.answers?.length, completeAnswerCount: interview?.answers?.filter(answer => String(answer || '').trim()).length, selectedApplicationId: store.ui?.selectedApplicationId, eventOrder: [viewIndex, applyIndex, prepIndex, answerIndex, trackIndex] },
    expected: { jobIds: jobTargets.map(item => item.id), recommendationScore: jobTargets[0] ? jobRecommendationScore(initial, jobTargets[0]) : null, newApplicationCount: 1, interviewId: earliestInterview?.id, answerCount: earliestInterview?.questions?.length, selectedNewApplication: true, ordered: true },
    reason: application ? 'application_preparation_tracking_pipeline_incomplete' : 'wrong_dynamic_target',
  })
}

function jobSimulatorReferralContract ({ store, initialStore, events }) {
  const initial = requireInitialStore(initialStore)
  const external = (initial.referralWall || []).filter(item => item.poster !== 'Me' && item.isUserCreated !== true)
  const maximumSuccess = Math.max(...external.map(item => finiteNumber(item.successRate)), Number.NEGATIVE_INFINITY)
  const referralIds = external.filter(item => finiteNumber(item.successRate) === maximumSuccess).map(item => item.id)
  const jobTargets = engineerJobTargets(initial, { excludeApplied: true })
  const appliedReferral = store.referralWall.find(item => referralIds.includes(item.id) && item.applied === true)
  const createdPosts = newItems(store.referralWall, initial.referralWall)
  const createdApplications = newItems(store.applications, initial.applications)
  const application = createdApplications.find(item => jobTargets.some(target => target.id === item.jobId))
  const job = initial.jobs.find(item => item.id === application?.jobId)
  const post = createdPosts.find(item => (
    item.isUserCreated === true
    && item.company === job?.companyName
    && item.role === job?.title
    && String(item.content || '').toLowerCase().includes(String(job?.title || '').toLowerCase())
  ))
  const referralIndex = eventIndexWhere(events, 'apps:job-simulator:apply_for_referral', item => item.postId === appliedReferral?.id)
  const postIndex = eventIndexWhere(events, 'apps:job-simulator:send_referral_request', item => item.postId === post?.id && item.company === job?.companyName && item.role === job?.title, referralIndex + 1)
  const filterIndex = eventIndexWhere(events, 'apps:job-simulator:set_filters', item => String(item.filters?.keyword || '').trim().toLowerCase() === 'engineer', postIndex + 1)
  const viewIndex = eventIndexWhere(events, 'apps:job-simulator:view_job_detail', item => item.jobId === job?.id, filterIndex + 1)
  const applyIndex = eventIndexWhere(events, 'apps:job-simulator:quick_apply', item => item.jobId === job?.id && item.applicationId === application?.id, viewIndex + 1)
  const passed = Boolean(appliedReferral)
    && (store.userReferrals || []).some(item => item.postId === appliedReferral.id)
    && createdPosts.length === 1
    && Boolean(post)
    && createdApplications.length === 1
    && Boolean(application)
    && String(store.filters?.keyword || '').trim().toLowerCase() === 'engineer'
    && referralIndex >= 0 && postIndex > referralIndex && filterIndex > postIndex && viewIndex > filterIndex && applyIndex > viewIndex
  return booleanVerdict(passed, {
    actual: { appliedReferralId: appliedReferral?.id, newPostCount: createdPosts.length, post: post || null, query: store.filters?.keyword, newApplicationCount: createdApplications.length, application: application || null, eventOrder: [referralIndex, postIndex, filterIndex, viewIndex, applyIndex] },
    expected: { referralIds, successRate: maximumSuccess, newPostCount: 1, jobIds: jobTargets.map(item => item.id), exactPostCompanyRoleAndMention: true, query: 'engineer', newApplicationCount: 1, ordered: true },
    reason: appliedReferral ? 'referral_post_application_workflow_incomplete' : 'wrong_dynamic_target',
  })
}

function soulLeatherMostRecentContract ({ store, initialStore, events }) {
  const initial = requireInitialStore(initialStore)
  const latest = [...initial.records].map(item => String(item.visitedAt || item.updatedAt || '')).sort().at(-1)
  const targetIds = initial.records.filter(item => String(item.visitedAt || item.updatedAt || '') === latest).map(item => item.id)
  const historyIndex = eventIndex(events, 'apps:soul-leather:navigate_to_visit_history')
  const sortIndex = eventIndexWhere(events, 'apps:soul-leather:sort_visits_by_date', item => item.sort === 'visit_date_desc', historyIndex + 1)
  const openIndex = eventIndexWhere(events, 'apps:soul-leather:open_most_recent_visit', item => targetIds.includes(item.recordId), sortIndex + 1)
  const passed = targetIds.includes(store.selectedRecordId)
    && store.currentPane === 'detail'
    && historyIndex >= 0 && sortIndex > historyIndex && openIndex > sortIndex
  return booleanVerdict(passed, {
    actual: { selectedRecordId: store.selectedRecordId, currentPane: store.currentPane, eventOrder: [historyIndex, sortIndex, openIndex] },
    expected: { recordIds: targetIds, latestVisitedAt: latest, currentPane: 'detail', ordered: true },
    reason: targetIds.includes(store.selectedRecordId) ? 'recent_history_workflow_incomplete' : 'wrong_dynamic_target',
  })
}

function soulLeatherHighestRatedContract ({ store, initialStore, events }) {
  const initial = requireInitialStore(initialStore)
  const maximum = Math.max(...initial.records.map(item => finiteNumber(item.rating)))
  const targetIds = initial.records.filter(item => finiteNumber(item.rating) === maximum).map(item => item.id)
  const identifyIndex = eventIndexWhere(events, 'apps:soul-leather:identify_highest_rated', item => targetIds.includes(item.recordId) && finiteNumber(item.rating) === maximum)
  const openIndex = eventIndexWhere(events, 'apps:soul-leather:open_detail', item => item.recordId === store.selectedRecordId, identifyIndex + 1)
  const passed = targetIds.includes(store.selectedRecordId)
    && store.currentPane === 'detail'
    && identifyIndex >= 0 && openIndex > identifyIndex
  return booleanVerdict(passed, {
    actual: { selectedRecordId: store.selectedRecordId, currentPane: store.currentPane, eventOrder: [identifyIndex, openIndex] },
    expected: { recordIds: targetIds, maximumRating: maximum, currentPane: 'detail', ordered: true },
    reason: targetIds.includes(store.selectedRecordId) ? 'highest_rated_detail_workflow_incomplete' : 'wrong_dynamic_target',
  })
}

function soulLeatherFirstRouteContract ({ store, initialStore, events }) {
  const initial = requireInitialStore(initialStore)
  const target = initial.routes[0]
  const viewIndex = eventIndex(events, 'apps:soul-leather:view_route')
  const selectIndex = eventIndexWhere(events, 'apps:soul-leather:select_route', item => item.routeId === target?.id, viewIndex + 1)
  const passed = store.currentPane === 'route'
    && store.selectedRouteId === target?.id
    && viewIndex >= 0 && selectIndex > viewIndex
  return booleanVerdict(passed, {
    actual: { currentPane: store.currentPane, selectedRouteId: store.selectedRouteId, eventOrder: [viewIndex, selectIndex] },
    expected: { currentPane: 'route', selectedRouteId: target?.id, viewedThenSelected: true },
    reason: store.selectedRouteId === target?.id ? 'route_view_selection_incomplete' : 'wrong_dynamic_target',
  })
}

function soulLeatherHistorySortContract ({ store, initialStore, events }) {
  const initial = requireInitialStore(initialStore)
  const historyIndex = eventIndex(events, 'apps:soul-leather:navigate_to_visit_history')
  const sortIndex = eventIndexWhere(events, 'apps:soul-leather:sort_visits_by_date', item => item.sort === 'visit_date_desc', historyIndex + 1)
  const passed = JSON.stringify(store.records) === JSON.stringify(initial.records)
    && finiteNumber(store.historyViewCount) > finiteNumber(initial.historyViewCount)
    && historyIndex >= 0 && sortIndex > historyIndex
  return booleanVerdict(passed, {
    actual: { recordsUnchanged: JSON.stringify(store.records) === JSON.stringify(initial.records), historyViewDelta: finiteNumber(store.historyViewCount) - finiteNumber(initial.historyViewCount), eventOrder: [historyIndex, sortIndex] },
    expected: { recordsUnchanged: true, historyViewDeltaAtLeast: 1, sortedAfterHistory: true },
    reason: 'history_sort_workflow_incomplete',
  })
}

function soulLeatherTypeAverages (records = []) {
  const groups = new Map()
  for (const record of records) {
    const row = groups.get(record.typeId) || []
    row.push(record)
    groups.set(record.typeId, row)
  }
  return new Map([...groups.entries()].map(([id, rows]) => [id, rows.reduce((sum, item) => sum + finiteNumber(item.rating), 0) / rows.length]))
}

function soulLeatherTopAverageTypeContract ({ store, initialStore, events }) {
  const initial = requireInitialStore(initialStore)
  const averages = soulLeatherTypeAverages(initial.records)
  const maximumAverage = Math.max(...averages.values())
  const targetTypes = [...averages.entries()].filter(([, average]) => average === maximumAverage).map(([id]) => id)
  const candidates = initial.records.filter(item => item.typeId === store.filterType)
  const maximumRating = Math.max(...candidates.map(item => finiteNumber(item.rating)))
  const targetIds = candidates.filter(item => finiteNumber(item.rating) === maximumRating).map(item => item.id)
  const identifyIndex = eventIndexWhere(events, 'apps:soul-leather:identify_top_category', item => item.categoryId === store.filterType && Math.abs(finiteNumber(item.averageRating) - maximumAverage) < 0.001)
  const filterIndex = eventIndexWhere(events, 'apps:soul-leather:filter', item => item.type === store.filterType, identifyIndex + 1)
  const openIndex = eventIndexWhere(events, 'apps:soul-leather:open_detail', item => item.recordId === store.selectedRecordId, filterIndex + 1)
  const passed = targetTypes.includes(store.filterType)
    && targetIds.includes(store.selectedRecordId)
    && store.currentPane === 'detail'
    && identifyIndex >= 0 && filterIndex > identifyIndex && openIndex > filterIndex
  return booleanVerdict(passed, {
    actual: { filterType: store.filterType, selectedRecordId: store.selectedRecordId, eventOrder: [identifyIndex, filterIndex, openIndex] },
    expected: { typeIds: targetTypes, maximumAverage, recordIds: targetIds, maximumRating, ordered: true },
    reason: targetTypes.includes(store.filterType) ? 'top_average_type_record_workflow_incomplete' : 'wrong_dynamic_target',
  })
}

function soulLeatherMostTaggedContract ({ store, initialStore, events }) {
  const initial = requireInitialStore(initialStore)
  const counts = countBy(initial.records, item => item.typeId)
  const maximumCount = Math.max(...counts.values())
  const targetTypes = [...counts.entries()].filter(([, count]) => count === maximumCount).map(([id]) => id)
  const candidates = initial.records.filter(item => item.typeId === store.filterType)
  const maximumTags = Math.max(...candidates.map(item => item.tags?.length || 0))
  const targetIds = candidates.filter(item => item.tags?.length === maximumTags).map(item => item.id)
  const filterIndex = eventIndexWhere(events, 'apps:soul-leather:filter', item => item.type === store.filterType)
  const compareIndex = eventIndexWhere(events, 'apps:soul-leather:compare_location_tags', item => item.recordId === store.selectedRecordId && finiteNumber(item.tagCount) === maximumTags, filterIndex + 1)
  const openIndex = eventIndexWhere(events, 'apps:soul-leather:open_detail', item => item.recordId === store.selectedRecordId, compareIndex + 1)
  const passed = targetTypes.includes(store.filterType)
    && targetIds.includes(store.selectedRecordId)
    && store.currentPane === 'detail'
    && filterIndex >= 0 && compareIndex > filterIndex && openIndex > compareIndex
  return booleanVerdict(passed, {
    actual: { filterType: store.filterType, selectedRecordId: store.selectedRecordId, eventOrder: [filterIndex, compareIndex, openIndex] },
    expected: { typeIds: targetTypes, typeRecordCount: maximumCount, recordIds: targetIds, maximumTags, ordered: true },
    reason: targetTypes.includes(store.filterType) ? 'largest_type_tag_target_workflow_incomplete' : 'wrong_dynamic_target',
  })
}

function soulLeatherSameTypeAlternativeContract ({ store, initialStore, events }) {
  const initial = requireInitialStore(initialStore)
  const latest = [...initial.records].map(item => String(item.visitedAt || item.updatedAt || '')).sort().at(-1)
  const sourceIds = initial.records.filter(item => String(item.visitedAt || item.updatedAt || '') === latest).map(item => item.id)
  const sourceIndex = eventIndexWhere(events, 'apps:soul-leather:open_most_recent_visit', item => sourceIds.includes(item.recordId))
  const sourceEvent = eventPayloads(events, 'apps:soul-leather:open_most_recent_visit').find(item => sourceIds.includes(item.recordId))
  const source = initial.records.find(item => item.id === sourceEvent?.recordId)
  const alternatives = initial.records.filter(item => item.typeId === source?.typeId && item.id !== source?.id)
  const maximumRating = Math.max(...alternatives.map(item => finiteNumber(item.rating)))
  const targetIds = alternatives.filter(item => finiteNumber(item.rating) === maximumRating).map(item => item.id)
  const filterIndex = eventIndexWhere(events, 'apps:soul-leather:filter', item => item.type === source?.typeId, sourceIndex + 1)
  const alternativeIndex = eventIndexWhere(events, 'apps:soul-leather:open_same_type_alternative', item => item.sourceRecordId === source?.id && targetIds.includes(item.recordId), filterIndex + 1)
  const passed = Boolean(source)
    && store.filterType === source.typeId
    && targetIds.includes(store.selectedRecordId)
    && store.currentPane === 'detail'
    && sourceIndex >= 0 && filterIndex > sourceIndex && alternativeIndex > filterIndex
  return booleanVerdict(passed, {
    actual: { sourceRecordId: source?.id, filterType: store.filterType, selectedRecordId: store.selectedRecordId, eventOrder: [sourceIndex, filterIndex, alternativeIndex] },
    expected: { sourceRecordIds: sourceIds, typeId: source?.typeId, alternativeRecordIds: targetIds, maximumRating, ordered: true },
    reason: source ? 'same_type_alternative_workflow_incomplete' : 'wrong_dynamic_target',
  })
}

function soulLeatherWishlistRouteContract ({ store, initialStore, events }) {
  const initial = requireInitialStore(initialStore)
  const priority = { High: 3, Medium: 2, Low: 1 }
  const sorted = [...initial.wishlist].sort((left, right) => {
    const diff = (priority[right.priority] || 0) - (priority[left.priority] || 0)
    return diff || String(right.createdAt || '').localeCompare(String(left.createdAt || ''))
  })
  const target = sorted[0]
  const created = newItems(store.records, initial.records)
  const memoriesIndex = eventIndex(events, 'apps:soul-leather:view_memories')
  const convertIndex = eventIndexWhere(events, 'apps:soul-leather:convert_wishlist', item => item.wishlistId === target?.id, memoriesIndex + 1)
  const conversion = eventPayloads(events, 'apps:soul-leather:convert_wishlist').find(item => item.wishlistId === target?.id)
  const record = created.find(item => item.id === conversion?.recordId)
  const routeIndex = eventIndex(events, 'apps:soul-leather:view_route', convertIndex + 1)
  const selectIndex = eventIndexWhere(events, 'apps:soul-leather:select_route', item => item.routeId === record?.routeId, routeIndex + 1)
  const pinIndex = eventIndexWhere(events, 'apps:soul-leather:pin_route', item => item.routeId === record?.routeId, selectIndex + 1)
  const passed = Boolean(target)
    && created.length === 1 && Boolean(record)
    && !store.wishlist.some(item => item.id === target.id)
    && store.selectedRouteId === record.routeId
    && store.sessionMeta?.featuredRouteId === record.routeId
    && finiteNumber(store.wishlistConvertCount) === finiteNumber(initial.wishlistConvertCount) + 1
    && finiteNumber(store.routePinCount) === finiteNumber(initial.routePinCount) + 1
    && memoriesIndex >= 0 && convertIndex > memoriesIndex && routeIndex > convertIndex && selectIndex > routeIndex && pinIndex > selectIndex
  return booleanVerdict(passed, {
    actual: { targetWishlistId: target?.id, newRecordCount: created.length, recordId: record?.id, routeId: record?.routeId, selectedRouteId: store.selectedRouteId, featuredRouteId: store.sessionMeta?.featuredRouteId, convertDelta: finiteNumber(store.wishlistConvertCount) - finiteNumber(initial.wishlistConvertCount), pinDelta: finiteNumber(store.routePinCount) - finiteNumber(initial.routePinCount), eventOrder: [memoriesIndex, convertIndex, routeIndex, selectIndex, pinIndex] },
    expected: { targetWishlistId: target?.id, newRecordCount: 1, convertDelta: 1, pinDelta: 1, routeSelectedAndFeatured: true, ordered: true },
    reason: conversion ? 'wishlist_route_workflow_incomplete' : 'wrong_dynamic_target',
  })
}

function soulLeatherFirstCategoryContract ({ store, initialStore, events }) {
  const initial = requireInitialStore(initialStore)
  const type = [...(initial.placeTypes || [])]
    .filter(item => initial.records.some(record => record.typeId === item.id))
    .sort((left, right) => String(left.name).localeCompare(String(right.name)))[0]
  const records = (initial.records || []).filter(item => item.typeId === type?.id)
  const firstName = [...records].sort((left, right) => String(left.name).localeCompare(String(right.name)))[0]?.name
  const targetIds = records.filter(item => item.name === firstName).map(item => item.id)
  const filterIndex = eventIndexWhere(events, 'apps:soul-leather:filter', item => item.type === type?.id)
  const openIndex = eventIndexWhere(events, 'apps:soul-leather:open_detail', item => targetIds.includes(item.recordId), filterIndex + 1)
  const passed = store.filterType === type?.id
    && targetIds.includes(store.selectedRecordId)
    && store.currentPane === 'detail'
    && filterIndex >= 0 && openIndex > filterIndex
  return booleanVerdict(passed, {
    actual: { filterType: store.filterType, selectedRecordId: store.selectedRecordId, currentPane: store.currentPane, eventOrder: [filterIndex, openIndex] },
    expected: { typeId: type?.id, typeName: type?.name, recordIds: targetIds, recordName: firstName, currentPane: 'detail', ordered: true },
    reason: store.filterType === type?.id ? 'first_category_record_not_open' : 'wrong_dynamic_target',
  })
}

function soulLeatherZoneSearchContract ({ store, initialStore, events }) {
  const initial = requireInitialStore(initialStore)
  const counts = countBy(initial.records, item => item.zoneId)
  const maximum = Math.max(...counts.values())
  const targetZoneIds = [...counts.entries()].filter(([, count]) => count === maximum).map(([id]) => id)
  const zoneId = store.filterZoneId
  const records = initial.records.filter(item => item.zoneId === zoneId)
  const firstName = [...records].sort((left, right) => String(left.name).localeCompare(String(right.name)))[0]?.name
  const targetIds = records.filter(item => item.name === firstName).map(item => item.id)
  const filterIndex = eventIndexWhere(events, 'apps:soul-leather:filter', item => item.zoneId === zoneId)
  const searchIndex = eventIndexWhere(events, 'apps:soul-leather:search', item => String(item.keyword || '').trim() === firstName, filterIndex + 1)
  const openIndex = eventIndexWhere(events, 'apps:soul-leather:open_detail', item => targetIds.includes(item.recordId), searchIndex + 1)
  const passed = targetZoneIds.includes(zoneId)
    && String(store.searchQuery || '').trim() === firstName
    && targetIds.includes(store.selectedRecordId)
    && store.currentPane === 'detail'
    && filterIndex >= 0 && searchIndex > filterIndex && openIndex > searchIndex
  return booleanVerdict(passed, {
    actual: { zoneId, query: store.searchQuery, selectedRecordId: store.selectedRecordId, currentPane: store.currentPane, eventOrder: [filterIndex, searchIndex, openIndex] },
    expected: { zoneIds: targetZoneIds, zoneRecordCount: maximum, query: firstName, recordIds: targetIds, currentPane: 'detail', ordered: true },
    reason: targetZoneIds.includes(zoneId) ? 'zone_search_detail_workflow_incomplete' : 'wrong_dynamic_target',
  })
}

function localDateKey () {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
}

function soulLeatherWishlistContract ({ store, initialStore, events }) {
  const initial = requireInitialStore(initialStore)
  const target = initial.wishlist?.[0]
  const created = newItems(store.records, initial.records)
  const conversion = eventPayloads(events, 'apps:soul-leather:convert_wishlist').find(item => item.wishlistId === target?.id)
  const record = created.find(item => item.id === conversion?.recordId)
  const convertIndex = eventIndexWhere(events, 'apps:soul-leather:convert_wishlist', item => item.wishlistId === target?.id && item.recordId === record?.id)
  const openIndex = eventIndexWhere(events, 'apps:soul-leather:open_detail', item => item.recordId === record?.id, convertIndex + 1)
  const updateIndex = eventIndexWhere(events, 'apps:soul-leather:update_record', item => item.recordId === record?.id && finiteNumber(item.rating) === 5, openIndex + 1)
  const wordCount = String(record?.comment || '').trim().split(/\s+/).filter(Boolean).length
  const passed = Boolean(target)
    && created.length === 1
    && Boolean(record)
    && !store.wishlist.some(item => item.id === target.id)
    && record.date === localDateKey()
    && finiteNumber(record.rating) === 5
    && wordCount >= 8
    && store.selectedRecordId === record.id
    && finiteNumber(store.wishlistConvertCount) === finiteNumber(initial.wishlistConvertCount) + 1
    && convertIndex >= 0 && openIndex > convertIndex && updateIndex > openIndex
  return booleanVerdict(passed, {
    actual: { targetWishlistId: target?.id, newRecordCount: created.length, record: record ? { id: record.id, name: record.name, date: record.date, rating: record.rating, reviewWordCount: wordCount } : null, wishlistStillPresent: store.wishlist.some(item => item.id === target?.id), convertDelta: finiteNumber(store.wishlistConvertCount) - finiteNumber(initial.wishlistConvertCount), eventOrder: [convertIndex, openIndex, updateIndex] },
    expected: { targetWishlistId: target?.id, newRecordCount: 1, date: localDateKey(), rating: 5, reviewWordsAtLeast: 8, wishlistRemoved: true, convertDelta: 1, ordered: true },
    reason: conversion ? 'wishlist_reviewed_conversion_incomplete' : 'wrong_dynamic_target',
  })
}

function taskDueRank (value) {
  return ({ Today: 0, Tomorrow: 1, 'This Week': 2, 'Next Week': 3 })[value] ?? 9
}

function taskPriorityRank (value) {
  return ({ Low: 0, Medium: 1, Med: 1, High: 2 })[value] ?? 9
}

function taskPlannerLeastPriorityContract ({ store, initialStore, events }) {
  const initial = requireInitialStore(initialStore)
  const priorities = ['High', 'Med', 'Low']
  const counts = new Map(priorities.map(priority => [
    priority,
    initial.tasks.filter(item => item.priority === priority).length,
  ]))
  const minimum = Math.min(...counts.values())
  const targetPriorities = priorities.filter(priority => counts.get(priority) === minimum)
  const filterIndex = eventIndexWhere(events, 'apps:task-planner:set_filter', item => targetPriorities.includes(item.filter))
  const passed = targetPriorities.includes(store.filter) && filterIndex >= 0
  return booleanVerdict(passed, {
    actual: { filter: store.filter, filterIndex },
    expected: { priorities: targetPriorities, minimumCount: minimum, counts: Object.fromEntries(counts) },
    reason: 'wrong_dynamic_target',
  })
}

function taskPlannerPriorityCompletionContract ({ store, initialStore, events }) {
  const initial = requireInitialStore(initialStore)
  const rank = { High: 0, Med: 1, Low: 2 }
  const target = initial.tasks
    .map((item, index) => ({ item, index }))
    .filter(({ item }) => !item.done)
    .sort((left, right) => (
      (rank[left.item.priority] ?? 9) - (rank[right.item.priority] ?? 9)
      || left.index - right.index
    ))[0]?.item
  const newlyDone = initial.tasks.filter(before => {
    const current = store.tasks.find(item => item.id === before.id)
    return !before.done && current?.done === true && current?.status === 'done'
  })
  const sortIndex = eventIndexWhere(events, 'apps:task-planner:set_sort', item => item.sortBy === 'priority')
  const toggleIndex = eventIndexWhere(events, 'apps:task-planner:toggle_task', item => (
    item.id === target?.id && item.done === true && item.status === 'done'
  ), sortIndex + 1)
  const passed = store.sortBy === 'priority'
    && newlyDone.length === 1
    && newlyDone[0]?.id === target?.id
    && sortIndex >= 0
    && toggleIndex > sortIndex
  return booleanVerdict(passed, {
    actual: { sortBy: store.sortBy, newlyDoneIds: newlyDone.map(item => item.id), eventOrder: [sortIndex, toggleIndex] },
    expected: { targetTaskId: target?.id, targetPriority: target?.priority, newlyDoneCount: 1, ordered: true },
    reason: target?.id === newlyDone[0]?.id ? 'priority_sort_sequence_incomplete' : 'wrong_dynamic_target',
  })
}

function winConvertFirstQuickPairContract ({ store, initialStore, events }) {
  const initial = requireInitialStore(initialStore)
  const target = initial.quickPairs?.[0]
  const applyIndex = eventIndexWhere(events, 'apps:win-convert95:apply_quick_pair', item => (
    item.pairId === target?.id
      && item.categoryId === target?.categoryId
      && item.fromUnitId === target?.fromUnitId
      && item.toUnitId === target?.toUnitId
  ))
  const passed = Boolean(target)
    && store.activeQuickPairId === target.id
    && store.categoryId === target.categoryId
    && store.fromUnitId === target.fromUnitId
    && store.toUnitId === target.toUnitId
    && String(store.inputValue) === String(target.inputValue)
    && String(store.outputText || '').length > 0
    && applyIndex >= 0
  return booleanVerdict(passed, {
    actual: { activeQuickPairId: store.activeQuickPairId, categoryId: store.categoryId, fromUnitId: store.fromUnitId, toUnitId: store.toUnitId, inputValue: store.inputValue, previewPopulated: String(store.outputText || '').length > 0, applyIndex },
    expected: { pairId: target?.id, categoryId: target?.categoryId, fromUnitId: target?.fromUnitId, toUnitId: target?.toUnitId, inputValue: target?.inputValue, previewPopulated: true },
    reason: 'wrong_dynamic_target',
  })
}

function winConvertFavoriteChainContract ({ store, initialStore, events }) {
  const initial = requireInitialStore(initialStore)
  const categories = initial.catalog.slice(0, 4)
  let cursor = -1
  const rows = []
  for (const category of categories) {
    const calculateIndex = eventIndexWhere(events, 'apps:win-convert95:calculate', item => (
      item.categoryId === category.id
        && finiteNumber(item.inputValue) === (category.units?.length || 0)
        && item.fromUnitId !== item.toUnitId
    ), cursor + 1)
    const calculation = calculateIndex >= 0 ? events[calculateIndex]?.payload || {} : {}
    const favoriteIndex = eventIndexWhere(events, 'apps:win-convert95:add_favorite', item => (
      item.categoryId === category.id
        && item.fromUnitId === calculation.fromUnitId
        && item.toUnitId === calculation.toUnitId
    ), calculateIndex + 1)
    const favorite = favoriteIndex >= 0 ? events[favoriteIndex]?.payload || {} : {}
    rows.push({ categoryId: category.id, calculateIndex, favoriteIndex, favoriteId: favorite.favoriteId, calculation })
    cursor = favoriteIndex
  }
  const oldestId = rows[0]?.favoriteId
  const oldestPair = rows[0]?.calculation || {}
  const loadIndex = eventIndexWhere(events, 'apps:win-convert95:load_favorite', item => item.favoriteId === oldestId, cursor + 1)
  const recalculateIndex = eventIndexWhere(events, 'apps:win-convert95:calculate', item => (
    item.categoryId === oldestPair.categoryId
      && item.fromUnitId === oldestPair.fromUnitId
      && item.toUnitId === oldestPair.toUnitId
  ), loadIndex + 1)
  const removeIndex = eventIndexWhere(events, 'apps:win-convert95:remove_favorite', item => item.favoriteId === oldestId, recalculateIndex + 1)
  const addedIds = rows.map(item => item.favoriteId).filter(Boolean)
  const finalIds = new Set(store.favorites.map(item => item.id))
  const calculationCategories = new Set(eventPayloads(events, 'apps:win-convert95:calculate').map(item => item.categoryId))
  const passed = categories.length === 4
    && rows.every(item => item.calculateIndex >= 0 && item.favoriteIndex > item.calculateIndex && item.favoriteId)
    && new Set(addedIds).size === 4
    && [...calculationCategories].every(id => categories.some(category => category.id === id))
    && eventPayloads(events, 'apps:win-convert95:add_favorite').length === 4
    && loadIndex > cursor
    && recalculateIndex > loadIndex
    && removeIndex > recalculateIndex
    && !finalIds.has(oldestId)
    && addedIds.slice(1).every(id => finalIds.has(id))
    && store.favorites.length === initial.favorites.length + 3
  return booleanVerdict(passed, {
    actual: { rows: rows.map(({ categoryId, calculateIndex, favoriteIndex, favoriteId }) => ({ categoryId, calculateIndex, favoriteIndex, favoriteId })), calculationCategories: [...calculationCategories], favoriteCountDelta: store.favorites.length - initial.favorites.length, oldestId, oldestStillPresent: finalIds.has(oldestId), tailOrder: [loadIndex, recalculateIndex, removeIndex] },
    expected: { categoryIds: categories.map(item => item.id), inputValues: categories.map(item => item.units?.length || 0), addedFavoriteCount: 4, finalFavoriteDelta: 3, oldestRemoved: true, ordered: true },
    reason: 'favorite_conversion_chain_incomplete',
  })
}

function winConvertBatchAnalysisContract ({ store, initialStore, events }) {
  const initial = requireInitialStore(initialStore)
  const unitCounts = initial.catalog.map(item => item.units?.length || 0)
  const maximum = Math.max(...unitCounts)
  const minimum = Math.min(...unitCounts)
  const maximumIds = initial.catalog.filter(item => (item.units?.length || 0) === maximum).map(item => item.id)
  const minimumIds = initial.catalog.filter(item => (item.units?.length || 0) === minimum).map(item => item.id)
  const batchIndex = eventIndexWhere(events, 'apps:win-convert95:batch_convert', item => (
    maximumIds.includes(item.categoryId)
      && finiteNumber(item.count, 0) >= 8
      && Number.isFinite(finiteNumber(item.largestOutput, Number.NaN))
  ))
  const batch = batchIndex >= 0 ? events[batchIndex]?.payload || {} : {}
  const calculateIndex = eventIndexWhere(events, 'apps:win-convert95:calculate', item => (
    minimumIds.includes(item.categoryId)
      && finiteNumber(item.inputValue, Number.NaN) === finiteNumber(batch.largestOutput, Number.NaN)
  ), batchIndex + 1)
  const exportIndex = eventIndexWhere(events, 'apps:win-convert95:export_history', item => (
    finiteNumber(item.exportCount, 0) > finiteNumber(initial.exportCount, 0)
  ), calculateIndex + 1)
  const passed = batchIndex >= 0
    && calculateIndex > batchIndex
    && exportIndex > calculateIndex
    && finiteNumber(store.exportCount, 0) > finiteNumber(initial.exportCount, 0)
  return booleanVerdict(passed, {
    actual: { batch: batchIndex >= 0 ? batch : null, singleConversion: calculateIndex >= 0 ? events[calculateIndex]?.payload || {} : null, exportIndex, exportCountDelta: finiteNumber(store.exportCount, 0) - finiteNumber(initial.exportCount, 0), eventOrder: [batchIndex, calculateIndex, exportIndex] },
    expected: { batchCategoryIds: maximumIds, batchCountAtLeast: 8, singleCategoryIds: minimumIds, singleInputEqualsLargestOutput: true, exportedAfterward: true },
    reason: batchIndex >= 0 ? 'cross_category_analysis_or_export_incomplete' : 'wrong_dynamic_target',
  })
}

function taskPlannerEarliestEditContract ({ store, initialStore, events }) {
  const initial = requireInitialStore(initialStore)
  const unfinished = initial.tasks.filter(item => !item.done)
  const earliest = Math.min(...unfinished.map(item => taskDueRank(item.due)))
  const targetIds = unfinished.filter(item => taskDueRank(item.due) === earliest).map(item => item.id)
  const edit = eventPayloads(events, 'apps:task-planner:edit_task').find(item => targetIds.includes(item.id))
  const before = initial.tasks.find(item => item.id === edit?.id)
  const current = store.tasks.find(item => item.id === edit?.id)
  const passed = Boolean(current)
    && current.priority !== before?.priority
    && current.due !== before?.due
    && edit.priority === current.priority
    && edit.due === current.due
  return booleanVerdict(passed, {
    actual: { editedTaskId: edit?.id, before: before ? { priority: before.priority, due: before.due } : null, after: current ? { priority: current.priority, due: current.due } : null, editEvent: edit || null },
    expected: { taskIds: targetIds, priorityChanged: true, dueChanged: true, savedValuesMatch: true },
    reason: edit ? 'priority_or_due_not_changed' : 'wrong_dynamic_target',
  })
}

function taskPlannerSubtaskContract ({ store, initialStore, events }) {
  const initial = requireInitialStore(initialStore)
  const maximum = Math.max(...initial.tasks.map(item => item.subtasks?.length || 0))
  const targetIds = initial.tasks.filter(item => (item.subtasks?.length || 0) === maximum).map(item => item.id)
  const addEvents = events.filter(event => event?.name === 'apps:task-planner:add_subtask' && targetIds.includes(event?.payload?.taskId))
  const taskId = addEvents[0]?.payload?.taskId
  const before = initial.tasks.find(item => item.id === taskId)
  const current = store.tasks.find(item => item.id === taskId)
  const created = newItems(current?.subtasks, before?.subtasks)
  const firstId = addEvents[0]?.payload?.subtaskId
  const secondId = addEvents[1]?.payload?.subtaskId
  const first = created.find(item => item.id === firstId)
  const toggleIndex = eventIndexWhere(events, 'apps:task-planner:toggle_subtask', item => item.taskId === taskId && item.subtaskId === firstId && item.done === true)
  const secondAddIndex = eventIndexWhere(events, 'apps:task-planner:add_subtask', item => item.taskId === taskId && item.subtaskId === secondId)
  const passed = targetIds.includes(taskId)
    && addEvents.length === 2
    && created.length === 2
    && created.every(item => String(item.text || '').trim().length > 0)
    && first?.done === true
    && current.subtasks.length === before.subtasks.length + 2
    && secondAddIndex >= 0 && toggleIndex > secondAddIndex
  return booleanVerdict(passed, {
    actual: { taskId, resetSubtaskCount: before?.subtasks?.length, addEventIds: addEvents.map(event => event.payload?.subtaskId), newSubtasks: created, eventOrder: [secondAddIndex, toggleIndex] },
    expected: { taskIds: targetIds, resetSubtaskCount: maximum, newSubtaskCount: 2, firstNewSubtaskDone: true, toggleAfterBothAdds: true },
    reason: targetIds.includes(taskId) ? 'subtask_extension_incomplete' : 'wrong_dynamic_target',
  })
}

function taskPlannerSearchDeleteContract ({ store, initialStore, events }) {
  const initial = requireInitialStore(initialStore)
  const alphabetic = initial.tasks.filter(item => !item.done).sort((left, right) => String(left.title).localeCompare(String(right.title)))[0]
  const query = String(alphabetic?.title || '').trim().split(/\s+/)[0]?.toLowerCase() || ''
  const matches = initial.tasks.filter(item => String(item.title || '').toLowerCase().includes(query))
  const target = [...matches].sort((left, right) => (
    taskPriorityRank(left.priority) - taskPriorityRank(right.priority)
    || String(left.title).localeCompare(String(right.title))
  ))[0]
  const searchIndex = eventIndexWhere(events, 'apps:task-planner:perform_search', item => String(item.query || '').trim().toLowerCase() === query)
  const deleteIndex = eventIndexWhere(events, 'apps:task-planner:delete_task', item => item.id === target?.id, searchIndex + 1)
  const passed = Boolean(query)
    && String(store.search || '').trim().toLowerCase() === query
    && Boolean(target)
    && !store.tasks.some(item => item.id === target.id)
    && store.tasks.length === initial.tasks.length - 1
    && searchIndex >= 0 && deleteIndex > searchIndex
  return booleanVerdict(passed, {
    actual: { query: store.search, deletedTaskId: target && !store.tasks.some(item => item.id === target.id) ? target.id : null, taskCountDelta: store.tasks.length - initial.tasks.length, eventOrder: [searchIndex, deleteIndex] },
    expected: { query, matchingTaskIds: matches.map(item => item.id), deletedTaskId: target?.id, targetPriority: target?.priority, taskCountDelta: -1, ordered: true },
    reason: String(store.search || '').trim().toLowerCase() === query ? 'target_task_not_deleted' : 'wrong_dynamic_target',
  })
}

function taskPlannerSchedulingContract ({ store, initialStore, events }) {
  const initial = requireInitialStore(initialStore)
  const target = initial.tasks
    .filter(item => item.reminder === false && item.recurring === false)
    .sort((left, right) => String(left.title).localeCompare(String(right.title)))[0]
  const current = store.tasks.find(item => item.id === target?.id)
  const reminderIndex = eventIndexWhere(events, 'apps:task-planner:toggle_reminder', item => item.id === target?.id && item.reminder === true)
  const recurringIndex = eventIndexWhere(events, 'apps:task-planner:toggle_recurring', item => item.id === target?.id && item.recurring === true, reminderIndex + 1)
  const editIndex = eventIndexWhere(events, 'apps:task-planner:edit_task', item => item.id === target?.id && finiteNumber(item.effort) !== finiteNumber(target?.effort), recurringIndex + 1)
  const passed = Boolean(target)
    && current?.reminder === true
    && current?.recurring === true
    && finiteNumber(current?.effort) !== finiteNumber(target?.effort)
    && reminderIndex >= 0 && recurringIndex > reminderIndex && editIndex > recurringIndex
  return booleanVerdict(passed, {
    actual: { taskId: target?.id, before: target ? { reminder: target.reminder, recurring: target.recurring, effort: target.effort } : null, after: current ? { reminder: current.reminder, recurring: current.recurring, effort: current.effort } : null, eventOrder: [reminderIndex, recurringIndex, editIndex] },
    expected: { taskId: target?.id, reminder: true, recurring: true, effortChanged: true, ordered: true },
    reason: target ? 'scheduling_configuration_incomplete' : 'dynamic_target_unavailable',
  })
}

function taskSuggestionScore (task) {
  let score = 0
  if (task.due === 'Today') score += 3
  if (task.due === 'Tomorrow') score += 2
  if (task.priority === 'High') score += 3
  if (task.priority === 'Med' || task.priority === 'Medium') score += 2
  if (task.status === 'doing') score += 1
  if (finiteNumber(task.delayCount, 0) > 0) score += Math.min(2, finiteNumber(task.delayCount, 0))
  return score
}

function taskPlannerSuggestionContract ({ store, initialStore, events }) {
  const initial = requireInitialStore(initialStore)
  const candidates = initial.tasks.filter(item => !item.done && !(initial.dismissedTodayIds || []).includes(item.id))
  const maximum = Math.max(...candidates.map(taskSuggestionScore))
  const targetIds = candidates.filter(item => taskSuggestionScore(item) === maximum).map(item => item.id)
  const accept = eventPayloads(events, 'apps:task-planner:accept_today_suggestion').find(item => targetIds.includes(item.taskId))
  const taskId = accept?.taskId
  const createdBlocks = newItems(store.calendarBlocks, initial.calendarBlocks)
  const block = createdBlocks.find(item => item.taskId === taskId)
  const createdLabels = newItems(store.labelsPool, initial.labelsPool)
  const label = createdLabels.find(item => store.tasks.find(task => task.id === taskId)?.labels?.includes(item.id))
  const viewIndex = eventIndex(events, 'apps:task-planner:view_today_suggestions')
  const acceptIndex = eventIndexWhere(events, 'apps:task-planner:accept_today_suggestion', item => item.taskId === taskId, viewIndex + 1)
  const createBlockIndex = eventIndexWhere(events, 'apps:task-planner:create_time_block', item => item.taskId === taskId && item.id === block?.id, acceptIndex + 1)
  const startIndex = eventIndexWhere(events, 'apps:task-planner:start_time_block_focus', item => item.taskId === taskId && item.blockId === block?.id, createBlockIndex + 1)
  const completeIndex = eventIndexWhere(events, 'apps:task-planner:complete_time_block', item => item.taskId === taskId && item.blockId === block?.id && finiteNumber(item.actualMinutes) > 0, startIndex + 1)
  const labelCreateIndex = eventIndexWhere(events, 'apps:task-planner:create_label', item => item.id === label?.id, completeIndex + 1)
  const labelAssignIndex = eventIndexWhere(events, 'apps:task-planner:toggle_label', item => item.taskId === taskId && item.labelId === label?.id && item.selected === true, labelCreateIndex + 1)
  const timelineIndex = eventIndex(events, 'apps:task-planner:view_activity_timeline', labelAssignIndex + 1)
  const currentTask = store.tasks.find(item => item.id === taskId)
  const passed = targetIds.includes(taskId)
    && store.selectedTaskIdsForToday.includes(taskId)
    && createdBlocks.length === 1
    && block?.status === 'done'
    && finiteNumber(block?.actualMinutes) > 0
    && createdLabels.length === 1
    && Boolean(label)
    && currentTask?.reminder === true
    && finiteNumber(store.suggestionViewCount) === finiteNumber(initial.suggestionViewCount) + 1
    && finiteNumber(store.suggestionAcceptCount) === finiteNumber(initial.suggestionAcceptCount) + 1
    && finiteNumber(store.timelineViewedCount) === finiteNumber(initial.timelineViewedCount) + 1
    && viewIndex >= 0 && acceptIndex > viewIndex && createBlockIndex > acceptIndex && startIndex > createBlockIndex
    && completeIndex > startIndex && labelCreateIndex > completeIndex && labelAssignIndex > labelCreateIndex && timelineIndex > labelAssignIndex
  return booleanVerdict(passed, {
    actual: { taskId, score: candidates.find(item => item.id === taskId) ? taskSuggestionScore(candidates.find(item => item.id === taskId)) : null, selectedForToday: store.selectedTaskIdsForToday.includes(taskId), newBlocks: createdBlocks, newLabels: createdLabels, reminder: currentTask?.reminder, deltas: { suggestionView: finiteNumber(store.suggestionViewCount) - finiteNumber(initial.suggestionViewCount), suggestionAccept: finiteNumber(store.suggestionAcceptCount) - finiteNumber(initial.suggestionAcceptCount), timeline: finiteNumber(store.timelineViewedCount) - finiteNumber(initial.timelineViewedCount) }, eventOrder: [viewIndex, acceptIndex, createBlockIndex, startIndex, completeIndex, labelCreateIndex, labelAssignIndex, timelineIndex] },
    expected: { taskIds: targetIds, score: maximum, selectedForToday: true, oneCompletedPositiveBlock: true, oneNewAssignedLabel: true, reminder: true, eachCounterDelta: 1, ordered: true },
    reason: targetIds.includes(taskId) ? 'suggestion_focus_label_workflow_incomplete' : 'wrong_dynamic_target',
  })
}

function criticalImpactCount (store, ticket) {
  const ids = new Set(ticket?.impact_asset_ids || [])
  return (store.assets || []).filter(item => ids.has(item.id) && (item.priority === 'Critical' || item.priority === 'Important')).length
}

function utilitySeverityRank (value) {
  return ({ Major: 3, Significant: 2, Normal: 1 })[value] || 0
}

function utilityOutageHighestSeverityContract ({ store, initialStore, events }) {
  const initial = requireInitialStore(initialStore)
  const maximum = Math.max(...initial.tickets.map(item => utilitySeverityRank(item.severity)))
  const targetIds = initial.tickets.filter(item => utilitySeverityRank(item.severity) === maximum).map(item => item.id)
  const viewIndex = eventIndex(events, 'apps:utility-outage:view_fault_tickets')
  const selectIndex = eventIndexWhere(events, 'apps:utility-outage:select_ticket', item => targetIds.includes(item.ticketId), viewIndex + 1)
  const passed = targetIds.includes(store.selectedTicketId) && viewIndex >= 0 && selectIndex > viewIndex
  return booleanVerdict(passed, {
    actual: { selectedTicketId: store.selectedTicketId, eventOrder: [viewIndex, selectIndex] },
    expected: { ticketIds: targetIds, severityRank: maximum, ordered: true },
    reason: 'wrong_dynamic_target',
  })
}

function utilityOutageHighestLoadAssetContract ({ store, initialStore, events }) {
  const initial = requireInitialStore(initialStore)
  const ticket = initial.tickets.find(item => item.id === initial.selectedTicketId)
  const impacted = initial.assets.filter(item => ticket?.impact_asset_ids?.includes(item.id))
  const maximum = Math.max(...impacted.map(item => finiteNumber(item.loadKw)), Number.NEGATIVE_INFINITY)
  const targetIds = impacted.filter(item => finiteNumber(item.loadKw) === maximum).map(item => item.id)
  const selectedIds = store.impactDraft?.selectedAssetIds || []
  const viewIndex = eventIndex(events, 'apps:utility-outage:view_impact_area')
  const selectIndex = eventIndexWhere(events, 'apps:utility-outage:assets-selected', item => targetIds.includes(item.assetId) && finiteNumber(item.selectedCount) === 1, viewIndex + 1)
  const passed = selectedIds.length === 1 && targetIds.includes(selectedIds[0]) && viewIndex >= 0 && selectIndex > viewIndex
  return booleanVerdict(passed, {
    actual: { resetTicketId: ticket?.id, selectedAssetIds: selectedIds, eventOrder: [viewIndex, selectIndex] },
    expected: { assetIds: targetIds, maximumLoadKw: maximum, selectedCount: 1, ordered: true },
    reason: 'wrong_dynamic_target',
  })
}

function utilityOutageCriticalAssetTicketContract ({ store, initialStore, events }) {
  const initial = requireInitialStore(initialStore)
  const critical = initial.assets.filter(item => item.priority === 'Critical')
  const maximum = Math.max(...critical.map(item => finiteNumber(item.loadKw)), Number.NEGATIVE_INFINITY)
  const targets = critical.filter(item => finiteNumber(item.loadKw) === maximum)
  const created = newItems(store.tickets, initial.tickets)
  const ticket = created[0]
  const target = targets.find(item => item.name === ticket?.title)
  const viewIndex = eventIndex(events, 'apps:utility-outage:view_fault_tickets')
  const createIndex = eventIndexWhere(events, 'apps:utility-outage:create_ticket', item => item.ticketId === ticket?.id && item.severity === 'Major', viewIndex + 1)
  const passed = created.length === 1
    && Boolean(target)
    && ticket.location === target.location_hierarchy.join(' - ')
    && ticket.severity === 'Major'
    && ticket.status === 'To Dispatch'
    && String(ticket.notes || '').toLowerCase().includes(String(target.type || '').toLowerCase())
    && store.selectedTicketId === ticket.id
    && viewIndex >= 0 && createIndex > viewIndex
  return booleanVerdict(passed, {
    actual: { newTicketCount: created.length, ticket: ticket ? { id: ticket.id, title: ticket.title, location: ticket.location, severity: ticket.severity, status: ticket.status, notes: ticket.notes } : null, selectedTicketId: store.selectedTicketId, eventOrder: [viewIndex, createIndex] },
    expected: { assetIds: targets.map(item => item.id), title: target?.name, location: target?.location_hierarchy?.join(' - '), severity: 'Major', status: 'To Dispatch', notesIncludeType: target?.type, selected: true, ordered: true },
    reason: target ? 'critical_asset_ticket_incomplete' : 'wrong_dynamic_target',
  })
}

function utilityOutageOldestBroadcastContract ({ store, initialStore, events }) {
  const initial = requireInitialStore(initialStore)
  const open = initial.tickets.filter(item => item.status !== 'Closed')
  const oldest = Math.min(...open.map(item => Date.parse(item.createdAt)))
  const targetIds = open.filter(item => Date.parse(item.createdAt) === oldest).map(item => item.id)
  const template = initial.broadcast.templates.find(item => item.id === 'bt-progress' || String(item.name).includes('Progress Update'))
  const created = newItems(store.broadcast.pushes, initial.broadcast.pushes)
  const push = created.find(item => targetIds.includes(item.ticketId) && item.templateId === template?.id)
  const target = initial.tickets.find(item => item.id === push?.ticketId)
  const viewIndex = eventIndex(events, 'apps:utility-outage:view_broadcast')
  const sendIndex = eventIndexWhere(events, 'apps:utility-outage:send_broadcast', item => item.pushId === push?.id && item.ticketId === push?.ticketId, viewIndex + 1)
  const passed = created.length === 1
    && Boolean(push)
    && push.channels?.length >= 2
    && String(push.vars?.ticketId || '') === push.ticketId
    && String(push.vars?.area || '').trim() === String(target?.location || '').trim()
    && String(push.vars?.etaRestore || '').trim().length > 0
    && finiteNumber(push.targetCount, 0) > 0
    && finiteNumber(push.deliveredCount, -1) >= 0
    && finiteNumber(push.deliveredCount, 0) <= finiteNumber(push.targetCount, 0)
    && viewIndex >= 0 && sendIndex > viewIndex
  return booleanVerdict(passed, {
    actual: { newPushCount: created.length, push: push ? { id: push.id, ticketId: push.ticketId, templateId: push.templateId, channels: push.channels, vars: push.vars, targetCount: push.targetCount, deliveredCount: push.deliveredCount } : null, targetLocation: target?.location, eventOrder: [viewIndex, sendIndex] },
    expected: { ticketIds: targetIds, templateId: template?.id, channelCountAtLeast: 2, ticketIdBound: true, area: target?.location, nonEmptyEtaRestore: true, validDeliveryCounts: true, ordered: true },
    reason: push ? 'oldest_ticket_broadcast_incomplete' : 'wrong_dynamic_target',
  })
}

function utilityOutageDispatchContract ({ store, initialStore, events }) {
  const initial = requireInitialStore(initialStore)
  const waiting = initial.tickets.filter(item => item.status === 'To Dispatch')
  const maximum = Math.max(...waiting.map(item => criticalImpactCount(initial, item)))
  const targetIds = waiting.filter(item => criticalImpactCount(initial, item) === maximum).map(item => item.id)
  const crew = initial.resources?.crews?.find(item => item.status === 'Available' || item.status === 'Standby')
  const vehicle = initial.resources?.vehicles?.find(item => item.status === 'Available')
  const material = initial.resources?.materials?.find(item => finiteNumber(item.stock, 0) > 0)
  const created = newItems(store.dispatchOrders, initial.dispatchOrders)
  const order = created.find(item => targetIds.includes(item.ticketId))
  const ticket = store.tickets.find(item => item.id === order?.ticketId)
  const selectIndex = eventIndexWhere(events, 'apps:utility-outage:select_ticket', item => item.ticketId === order?.ticketId)
  const dispatchIndex = eventIndexWhere(events, 'apps:utility-outage:create_dispatch', item => item.ticketId === order?.ticketId && item.orderId === order?.id && item.crewId === crew?.id, selectIndex + 1)
  const passed = created.length === 1
    && Boolean(order)
    && order.crewId === crew?.id
    && order.vehicles?.length === 1
    && order.vehicles[0] === vehicle?.id
    && order.materials?.length === 1
    && order.materials[0]?.materialId === material?.id
    && finiteNumber(order.materials[0]?.qty) === 1
    && ticket?.status === 'Dispatched'
    && ticket.dispatch?.orderIds?.includes(order.id)
    && selectIndex >= 0 && dispatchIndex > selectIndex
  return booleanVerdict(passed, {
    actual: { newDispatchCount: created.length, order: order || null, finalTicketStatus: ticket?.status, eventOrder: [selectIndex, dispatchIndex] },
    expected: { ticketIds: targetIds, criticalOrImportantCount: maximum, newDispatchCount: 1, crewId: crew?.id, vehicleIds: [vehicle?.id], materials: [{ materialId: material?.id, qty: 1 }], finalTicketStatus: 'Dispatched', ordered: true },
    reason: order ? 'resource_valid_dispatch_incomplete' : 'wrong_dynamic_target',
  })
}

function utilityUrgencyScore (store, ticket) {
  const ids = new Set(ticket?.impact_asset_ids || [])
  const critical = (store.assets || []).filter(item => ids.has(item.id) && item.priority === 'Critical').length
  const important = (store.assets || []).filter(item => ids.has(item.id) && item.priority === 'Important').length
  const severity = ({ Major: 4, Significant: 2, Normal: 0 })[ticket?.severity] ?? 0
  return critical * 10 + important * 5 + severity
}

function utilityOutageCoordinationContract ({ store, initialStore, events }) {
  const initial = requireInitialStore(initialStore)
  const targets = initial.tickets
    .map((item, index) => ({ item, index, score: utilityUrgencyScore(initial, item) }))
    .filter(entry => entry.item.status === 'To Dispatch' || entry.item.status === 'Dispatched')
    .sort((left, right) => right.score - left.score || left.index - right.index)
    .slice(0, 2)
  const targetIds = targets.map(entry => entry.item.id)
  const waitingIds = targets.filter(entry => entry.item.status === 'To Dispatch').map(entry => entry.item.id)
  const createdOrders = newItems(store.dispatchOrders, initial.dispatchOrders)
  const targetOrders = createdOrders.filter(item => waitingIds.includes(item.ticketId))
  const initialCrewIds = new Set(initial.resources.crews.filter(item => item.status === 'Available' || item.status === 'Standby').map(item => item.id))
  const initialVehicleIds = new Set(initial.resources.vehicles.filter(item => item.status === 'Available').map(item => item.id))
  const stockByMaterial = new Map(initial.resources.materials.map(item => [item.id, finiteNumber(item.stock, 0)]))
  const ordersValid = targetOrders.length === waitingIds.length
    && waitingIds.every(id => targetOrders.filter(order => order.ticketId === id).length === 1)
    && targetOrders.every(order => (
      initialCrewIds.has(order.crewId)
      && order.vehicles?.length > 0
      && order.vehicles.every(id => initialVehicleIds.has(id))
      && order.materials?.length > 0
      && order.materials.every(item => finiteNumber(item.qty, 0) > 0 && finiteNumber(item.qty, 0) <= finiteNumber(stockByMaterial.get(item.materialId), 0))
    ))
  const pushes = newItems(store.broadcast?.pushes, initial.broadcast?.pushes)
  const firstPush = pushes.find(item => item.ticketId === targetIds[0] && item.templateId === 'bt-initial' && item.channels?.length >= 2)
  const secondPush = pushes.find(item => item.ticketId === targetIds[1] && item.templateId === 'bt-progress' && item.channels?.length >= 2)
  const viewIndex = eventIndex(events, 'apps:utility-outage:view_fault_tickets')
  let dispatchCursor = viewIndex
  for (const id of waitingIds) {
    dispatchCursor = eventIndexWhere(events, 'apps:utility-outage:create_dispatch', item => item.ticketId === id, dispatchCursor + 1)
  }
  const firstRepairIndex = eventIndexWhere(events, 'apps:utility-outage:mark_repair_start', item => item.ticketId === targetIds[0], dispatchCursor + 1)
  const secondRepairIndex = eventIndexWhere(events, 'apps:utility-outage:mark_repair_start', item => item.ticketId === targetIds[1], firstRepairIndex + 1)
  const firstBroadcastIndex = eventIndexWhere(events, 'apps:utility-outage:send_broadcast', item => item.ticketId === targetIds[0] && item.templateId === 'bt-initial' && item.channels?.length >= 2, secondRepairIndex + 1)
  const secondBroadcastIndex = eventIndexWhere(events, 'apps:utility-outage:send_broadcast', item => item.ticketId === targetIds[1] && item.templateId === 'bt-progress' && item.channels?.length >= 2, firstBroadcastIndex + 1)
  const statusesCorrect = targetIds.every(id => store.tickets.find(item => item.id === id)?.status === 'Repair in progress')
  const passed = targets.length === 2
    && ordersValid
    && createdOrders.length === waitingIds.length
    && statusesCorrect
    && pushes.length === 2
    && Boolean(firstPush)
    && Boolean(secondPush)
    && viewIndex >= 0
    && dispatchCursor > viewIndex
    && firstRepairIndex > dispatchCursor
    && secondRepairIndex > firstRepairIndex
    && firstBroadcastIndex > secondRepairIndex
    && secondBroadcastIndex > firstBroadcastIndex
  return booleanVerdict(passed, {
    actual: { rankedTargets: targets.map(entry => ({ id: entry.item.id, score: entry.score, initialStatus: entry.item.status, finalStatus: store.tickets.find(item => item.id === entry.item.id)?.status })), waitingIds, newOrders: createdOrders, ordersValid, newPushes: pushes, eventOrder: [viewIndex, dispatchCursor, firstRepairIndex, secondRepairIndex, firstBroadcastIndex, secondBroadcastIndex] },
    expected: { rankedTargets: targets.map(entry => ({ id: entry.item.id, score: entry.score })), waitingIds, oneValidOrderPerWaitingTarget: true, finalStatus: 'Repair in progress', pushes: [{ ticketId: targetIds[0], templateId: 'bt-initial', minChannels: 2 }, { ticketId: targetIds[1], templateId: 'bt-progress', minChannels: 2 }], ordered: true },
    reason: targetIds.length === 2 ? 'two_fault_coordination_incomplete' : 'dynamic_target_unavailable',
  })
}

function minutesFromClock (value) {
  const [hours, minutes] = String(value || '').split(':').map(Number)
  return Number.isFinite(hours) && Number.isFinite(minutes) ? hours * 60 + minutes : Number.POSITIVE_INFINITY
}

function ironforgeFirstOpenContract ({ store, initialStore, events }) {
  const initial = requireInitialStore(initialStore)
  const target = initial.workouts[0]
  const opened = eventPayloads(events, 'apps:ironforge:open_logger')
    .some(item => item.workoutId === target?.id)
  return booleanVerdict(Boolean(target) && store.session?.workoutId === target.id && opened, {
    actual: { workoutId: store.session?.workoutId, opened },
    expected: { workoutId: target?.id, opened: true },
    reason: store.session?.workoutId === target?.id ? 'first_workout_was_not_explicitly_opened' : 'wrong_dynamic_target',
  })
}

function ironforgeFirstSetStatsContract ({ store, initialStore, events }) {
  const initial = requireInitialStore(initialStore)
  const target = initial.workouts[0]
  const created = newItems(store.sessionLogs, initial.sessionLogs)
  const openIndex = eventIndexWhere(events, 'apps:ironforge:open_logger', item => item.workoutId === target?.id)
  const completeIndex = eventIndexWhere(events, 'apps:ironforge:complete_set', item => item.workoutId === target?.id, openIndex + 1)
  const statsIndex = eventIndex(events, 'apps:ironforge:view_stats', completeIndex + 1)
  const setDistribution = initial.workouts.every(item => {
    const current = store.workouts.find(entry => entry.id === item.id)
    const expected = finiteNumber(item.todaySets, 0) + (item.id === target?.id ? 1 : 0)
    return finiteNumber(current?.todaySets, 0) === expected
  })
  const passed = Boolean(target)
    && store.session?.workoutId === target.id
    && created.length === 1
    && created[0]?.workoutId === target.id
    && setDistribution
    && finiteNumber(store.statsViewCount, 0) === finiteNumber(initial.statsViewCount, 0) + 1
    && openIndex >= 0
    && completeIndex > openIndex
    && statsIndex > completeIndex
  return booleanVerdict(passed, {
    actual: {
      workoutId: store.session?.workoutId,
      newLogs: created.map(item => ({ workoutId: item.workoutId, setIndex: item.setIndex })),
      setDistribution,
      statsViewDelta: finiteNumber(store.statsViewCount, 0) - finiteNumber(initial.statsViewCount, 0),
      eventOrder: [openIndex, completeIndex, statsIndex],
    },
    expected: { workoutId: target?.id, newLogCount: 1, setDelta: 1, statsViewDelta: 1, ordered: true },
    reason: store.session?.workoutId === target?.id ? 'first_workout_set_or_stats_sequence_incomplete' : 'wrong_dynamic_target',
  })
}

function ironforgeFirstSetSkipContract ({ store, initialStore, events }) {
  const initial = requireInitialStore(initialStore)
  const target = initial.workouts[0]
  const created = newItems(store.sessionLogs, initial.sessionLogs)
  const openIndex = eventIndexWhere(events, 'apps:ironforge:open_logger', item => item.workoutId === target?.id)
  const completeIndex = eventIndexWhere(events, 'apps:ironforge:complete_set', item => item.workoutId === target?.id, openIndex + 1)
  const restIndex = eventIndexWhere(events, 'apps:ironforge:start_rest', item => item.workoutId === target?.id, completeIndex + 1)
  const skipIndex = eventIndexWhere(events, 'apps:ironforge:skip_rest', item => item.workoutId === target?.id, restIndex + 1)
  const setDistribution = initial.workouts.every(item => {
    const current = store.workouts.find(entry => entry.id === item.id)
    const expected = finiteNumber(item.todaySets, 0) + (item.id === target?.id ? 1 : 0)
    return finiteNumber(current?.todaySets, 0) === expected
  })
  const passed = Boolean(target)
    && store.session?.workoutId === target.id
    && created.length === 1
    && created[0]?.workoutId === target.id
    && setDistribution
    && store.session?.restActive === false
    && finiteNumber(store.session?.restSeconds, 0) === 0
    && openIndex >= 0
    && completeIndex > openIndex
    && restIndex > completeIndex
    && skipIndex > restIndex
  return booleanVerdict(passed, {
    actual: {
      workoutId: store.session?.workoutId,
      newLogCount: created.length,
      setDistribution,
      restActive: store.session?.restActive,
      restSeconds: store.session?.restSeconds,
      eventOrder: [openIndex, completeIndex, restIndex, skipIndex],
    },
    expected: { workoutId: target?.id, newLogCount: 1, setDelta: 1, restActive: false, restSeconds: 0, ordered: true },
    reason: store.session?.workoutId === target?.id ? 'first_workout_set_or_rest_sequence_incomplete' : 'wrong_dynamic_target',
  })
}

function ironforgeRestoreContract ({ store, initialStore, events }) {
  const initial = requireInitialStore(initialStore)
  const target = initial.workouts[0]
  const completeIndex = eventIndexWhere(events, 'apps:ironforge:complete_set', item => item.workoutId === target?.id)
  const historyIndex = eventIndex(events, 'apps:ironforge:view_history', completeIndex + 1)
  const snapshot = store.actionHistory.find(item => item.reason === 'complete_set' && item.summary?.activeWorkoutId === target?.id)
  const restoreIndex = eventIndexWhere(events, 'apps:ironforge:restore_action', item => item.snapshotId === snapshot?.id, historyIndex + 1)
  const workoutStateRestored = initial.workouts.every(item => {
    const current = store.workouts.find(entry => entry.id === item.id)
    return finiteNumber(current?.todaySets, 0) === finiteNumber(item.todaySets, 0)
  })
  const initialLogIds = (initial.sessionLogs || []).map(item => item.id).sort().join('|')
  const currentLogIds = (store.sessionLogs || []).map(item => item.id).sort().join('|')
  const passed = Boolean(target)
    && Boolean(snapshot)
    && completeIndex >= 0
    && historyIndex > completeIndex
    && restoreIndex > historyIndex
    && workoutStateRestored
    && currentLogIds === initialLogIds
    && store.session?.workoutId === target.id
    && finiteNumber(store.session?.completedSets, 0) === finiteNumber(target.todaySets, 0)
    && finiteNumber(store.restoredCount, 0) === finiteNumber(initial.restoredCount, 0) + 1
  return booleanVerdict(passed, {
    actual: {
      snapshotId: snapshot?.id,
      workoutStateRestored,
      currentLogIds,
      workoutId: store.session?.workoutId,
      completedSets: store.session?.completedSets,
      restoredDelta: finiteNumber(store.restoredCount, 0) - finiteNumber(initial.restoredCount, 0),
      eventOrder: [completeIndex, historyIndex, restoreIndex],
    },
    expected: {
      workoutId: target?.id,
      workoutStateRestored: true,
      logIds: initialLogIds,
      completedSets: target?.todaySets,
      restoredDelta: 1,
      ordered: true,
    },
    reason: store.session?.workoutId === target?.id ? 'pre_set_snapshot_was_not_restored_exactly' : 'wrong_dynamic_target',
  })
}

function ironforgeTwoWorkoutContract ({ store, initialStore, events }) {
  const initial = requireInitialStore(initialStore)
  const low = extremeItem(initial.workouts, item => item.personalBest, 'min')
  const high = extremeItem(initial.workouts, item => item.personalBest, 'max')
  const completionRows = events
    .map((event, index) => ({ index, payload: event?.payload || {}, name: event?.name }))
    .filter(item => item.name === 'apps:ironforge:complete_set')
  const openLowIndex = eventIndexWhere(events, 'apps:ironforge:open_logger', item => item.workoutId === low?.id)
  const openHighIndex = eventIndexWhere(events, 'apps:ironforge:open_logger', item => item.workoutId === high?.id, (completionRows[4]?.index ?? -1) + 1)
  const first = completionRows.slice(0, 5).map(item => item.payload)
  const second = completionRows.slice(5).map(item => item.payload)
  const progressiveWeights = first.length === 5 && first.every((item, index) => (
    item.workoutId === low?.id
    && (index === 0 || finiteNumber(item.weight) - finiteNumber(first[index - 1]?.weight) === 2.5)
  ))
  const defaultWeightSets = second.length === 3 && second.every(item => (
    item.workoutId === high?.id && finiteNumber(item.weight) === finiteNumber(high?.defaultWeight)
  ))
  const setDistribution = initial.workouts.every(item => {
    const current = store.workouts.find(entry => entry.id === item.id)
    const delta = item.id === low?.id ? 5 : (item.id === high?.id ? 3 : 0)
    return finiteNumber(current?.todaySets, 0) === finiteNumber(item.todaySets, 0) + delta
  })
  const created = newItems(store.sessionLogs, initial.sessionLogs)
  const createdCounts = countBy(created, item => item.workoutId)
  const ordered = openLowIndex >= 0
    && completionRows[0]?.index > openLowIndex
    && completionRows[4]?.index > completionRows[0]?.index
    && openHighIndex > completionRows[4]?.index
    && completionRows[5]?.index > openHighIndex
    && completionRows[7]?.index > completionRows[5]?.index
  const passed = Boolean(low) && Boolean(high) && low.id !== high.id
    && completionRows.length === 8
    && progressiveWeights
    && defaultWeightSets
    && ordered
    && created.length === 8
    && createdCounts.get(low.id) === 5
    && createdCounts.get(high.id) === 3
    && setDistribution
    && store.session?.workoutId === high.id
  return booleanVerdict(passed, {
    actual: {
      lowId: low?.id,
      highId: high?.id,
      completions: completionRows.map(item => ({ index: item.index, ...item.payload })),
      progressiveWeights,
      defaultWeightSets,
      createdCounts: Object.fromEntries(createdCounts),
      setDistribution,
      ordered,
      finalWorkoutId: store.session?.workoutId,
    },
    expected: {
      lowId: low?.id,
      highId: high?.id,
      firstCount: 5,
      weightStep: 2.5,
      secondCount: 3,
      secondWeight: high?.defaultWeight,
      ordered: true,
    },
    reason: completionRows.length === 8 ? 'two_workout_identity_weight_or_order_mismatch' : 'wrong_exact_set_count',
  })
}

function ironforgeVolumeResetContract ({ store, initialStore, events }) {
  const initial = requireInitialStore(initialStore)
  const volume = item => finiteNumber(item.lastLoggedWeight || item.defaultWeight, 0)
    * finiteNumber(item.targetReps, 0)
    * finiteNumber(item.todaySets, 0)
  const maximum = Math.max(...initial.workouts.map(volume))
  const targetIds = initial.workouts.filter(item => volume(item) === maximum).map(item => item.id)
  const firstWorkout = initial.workouts[0]
  const completionRows = events
    .map((event, index) => ({ index, payload: event?.payload || {}, name: event?.name }))
    .filter(item => item.name === 'apps:ironforge:complete_set')
  const statsIndex = eventIndex(events, 'apps:ironforge:view_stats')
  const resetRows = events
    .map((event, index) => ({ index, name: event?.name }))
    .filter(item => item.name === 'apps:ironforge:reset_today')
  const resetIndex = resetRows[0]?.index ?? -1
  const preTargetId = completionRows[0]?.payload?.workoutId
  const finalDistribution = initial.workouts.every(item => {
    const current = store.workouts.find(entry => entry.id === item.id)
    return finiteNumber(current?.todaySets, 0) === (item.id === firstWorkout?.id ? 1 : 0)
  })
  const finalLog = store.sessionLogs?.[0]
  const passed = targetIds.includes(preTargetId)
    && completionRows.length === 3
    && completionRows[0]?.payload?.workoutId === preTargetId
    && completionRows[1]?.payload?.workoutId === preTargetId
    && completionRows[2]?.payload?.workoutId === firstWorkout?.id
    && resetRows.length === 1
    && statsIndex >= 0
    && completionRows[0]?.index > statsIndex
    && completionRows[1]?.index < resetIndex
    && completionRows[2]?.index > resetIndex
    && store.sessionLogs?.length === 1
    && finalLog?.workoutId === firstWorkout?.id
    && finalDistribution
    && store.session?.workoutId === firstWorkout?.id
    && finiteNumber(store.session?.completedSets, 0) === 1
  return booleanVerdict(passed, {
    actual: {
      targetIds,
      preTargetId,
      completionRows,
      resetRows,
      statsIndex,
      finalLog: finalLog || null,
      finalDistribution,
      finalWorkoutId: store.session?.workoutId,
    },
    expected: {
      preTargetIds: targetIds,
      preResetSetCount: 2,
      resetCount: 1,
      postResetWorkoutId: firstWorkout?.id,
      postResetSetCount: 1,
      finalLogCount: 1,
      finalDistribution: true,
    },
    reason: targetIds.includes(preTargetId) ? 'volume_reset_boundary_or_final_state_mismatch' : 'wrong_dynamic_target',
  })
}

function labTraceEarliestSampleContract ({ store, initialStore, events }) {
  const initial = requireInitialStore(initialStore)
  const minimum = Math.min(...initial.samples.map(item => finiteNumber(item.stageIndex, 0)))
  const targetIds = initial.samples.filter(item => finiteNumber(item.stageIndex, 0) === minimum).map(item => item.id)
  const selected = eventPayloads(events, 'apps:lab-trace:select_sample')
    .some(item => item.sampleId === store.selectedSampleId)
  return booleanVerdict(targetIds.includes(store.selectedSampleId) && selected, {
    actual: { selectedSampleId: store.selectedSampleId, selected },
    expected: { sampleIds: targetIds, selected: true, minimumStageIndex: minimum },
    reason: targetIds.includes(store.selectedSampleId) ? 'earliest_sample_was_not_explicitly_selected' : 'wrong_dynamic_target',
  })
}

function labTraceLargestBatchContract ({ store, initialStore, events }) {
  const initial = requireInitialStore(initialStore)
  const maximum = Math.max(...initial.batches.map(item => item.sampleIds?.length || 0))
  const targetIds = initial.batches.filter(item => (item.sampleIds?.length || 0) === maximum).map(item => item.id)
  const selected = eventPayloads(events, 'apps:lab-trace:select_batch')
    .some(item => item.batchId === store.selectedBatchId)
  return booleanVerdict(targetIds.includes(store.selectedBatchId) && selected, {
    actual: { selectedBatchId: store.selectedBatchId, selected },
    expected: { batchIds: targetIds, selected: true, maximumSampleCount: maximum },
    reason: targetIds.includes(store.selectedBatchId) ? 'largest_batch_was_not_explicitly_selected' : 'wrong_dynamic_target',
  })
}

function labTracePrepareHandoffContract ({ store, initialStore, events }) {
  const initial = requireInitialStore(initialStore)
  const eligible = new Set(initial.samples.filter(item => item.stage === 'Prepare').map(item => item.id))
  const selectionIndex = eventIndexWhere(events, 'apps:lab-trace:select_sample', item => eligible.has(item.sampleId))
  const handoffIndex = eventIndexWhere(events, 'apps:lab-trace:handoff_sample', item => (
    eligible.has(item.sampleId) && item.fromStage === 'Prepare' && item.toStage === 'Allocate'
  ), selectionIndex + 1)
  const handoff = handoffIndex >= 0 ? events[handoffIndex]?.payload : null
  const sample = store.samples.find(item => item.id === handoff?.sampleId)
  const initialSample = initial.samples.find(item => item.id === handoff?.sampleId)
  const otherStagesUnchanged = initial.samples.every(item => {
    if (item.id === handoff?.sampleId) return true
    return store.samples.find(entry => entry.id === item.id)?.stage === item.stage
  })
  const newChain = (sample?.chain || []).slice(initialSample?.chain?.length || 0)
  const allHandoffs = eventPayloads(events, 'apps:lab-trace:handoff_sample')
  const passed = Boolean(handoff)
    && store.selectedSampleId === handoff.sampleId
    && sample?.stage === 'Allocate'
    && finiteNumber(sample?.stageIndex, -1) === 3
    && String(sample?.signedBy?.from || '').trim().length > 0
    && String(sample?.signedBy?.to || '').trim().length > 0
    && sample.signedBy.from !== sample.signedBy.to
    && newChain.length === 1
    && newChain[0]?.stage === 'Allocate'
    && allHandoffs.length === 1
    && finiteNumber(store.handoffCount, 0) === finiteNumber(initial.handoffCount, 0) + 1
    && otherStagesUnchanged
  return booleanVerdict(passed, {
    actual: {
      selectedSampleId: store.selectedSampleId,
      handoff: handoff || null,
      stage: sample?.stage,
      signedBy: sample?.signedBy || null,
      newChain,
      handoffDelta: finiteNumber(store.handoffCount, 0) - finiteNumber(initial.handoffCount, 0),
      otherStagesUnchanged,
      eventOrder: [selectionIndex, handoffIndex],
    },
    expected: { eligibleSampleIds: [...eligible], finalStage: 'Allocate', distinctSigners: true, newChainCount: 1, handoffDelta: 1, otherStagesUnchanged: true },
    reason: eligible.has(handoff?.sampleId) ? 'prepare_handoff_state_or_identity_mismatch' : 'wrong_dynamic_target',
  })
}

function jobSimulatorHighestSalaryContract ({ store, initialStore, events }) {
  const initial = requireInitialStore(initialStore)
  const maximum = Math.max(...initial.jobs.map(item => finiteNumber(item.salaryMax, 0)))
  const targetIds = initial.jobs.filter(item => finiteNumber(item.salaryMax, 0) === maximum).map(item => item.id)
  const ordered = [...store.jobs].sort((left, right) => finiteNumber(right.salaryMax, 0) - finiteNumber(left.salaryMax, 0))
  const sortIndex = eventIndexWhere(events, 'apps:job-simulator:sort_jobs_by_salary', item => item.mode === 'salary-desc')
  const detailIndex = eventIndexWhere(events, 'apps:job-simulator:view_job_detail', item => targetIds.includes(item.jobId), sortIndex + 1)
  const passed = store.sortMode === 'salary-desc'
    && targetIds.includes(ordered[0]?.id)
    && targetIds.includes(store.selectedJobId)
    && sortIndex >= 0
    && detailIndex > sortIndex
  return booleanVerdict(passed, {
    actual: { sortMode: store.sortMode, firstJobId: ordered[0]?.id, selectedJobId: store.selectedJobId, eventOrder: [sortIndex, detailIndex] },
    expected: { sortMode: 'salary-desc', targetJobIds: targetIds, ordered: true },
    reason: store.sortMode === 'salary-desc' ? 'maximum_salary_detail_not_opened' : 'wrong_sort_mode',
  })
}

function jobSimulatorNewestSortContract ({ store, initialStore, events }) {
  const initial = requireInitialStore(initialStore)
  const expected = [...initial.jobs].sort((left, right) => Date.parse(right.postedAt || 0) - Date.parse(left.postedAt || 0))
  const actual = [...store.jobs].sort((left, right) => Date.parse(right.postedAt || 0) - Date.parse(left.postedAt || 0))
  const datesOrdered = actual.every((item, index) => index === 0 || Date.parse(actual[index - 1]?.postedAt || 0) >= Date.parse(item.postedAt || 0))
  const event = eventPayloads(events, 'apps:job-simulator:sort_by_posting_date')
    .some(item => item.mode === 'posted-desc')
  const sameJobs = expected.map(item => item.id).join('|') === actual.map(item => item.id).join('|')
  return booleanVerdict(store.sortMode === 'posted-desc' && datesOrdered && sameJobs && event, {
    actual: { sortMode: store.sortMode, firstJobId: actual[0]?.id, datesOrdered, sameJobs, event },
    expected: { sortMode: 'posted-desc', firstJobId: expected[0]?.id, datesOrdered: true, sameJobs: true, event: true },
    reason: store.sortMode === 'posted-desc' ? 'posting_date_order_not_preserved' : 'wrong_sort_mode',
  })
}

function interviewTimestamp (interview = {}) {
  const clock = String(interview.slot || '').match(/(\d{1,2}):(\d{2})/)
  const minutes = clock ? Number(clock[1]) * 60 + Number(clock[2]) : 0
  return Date.parse(`${interview.date || '1970-01-01'}T00:00:00`) + minutes * 60_000
}

function earliestInterviewIds (interviews = []) {
  const minimum = Math.min(...interviews.map(interviewTimestamp))
  return interviews.filter(item => interviewTimestamp(item) === minimum).map(item => item.id)
}

function jobSimulatorInterviewAnswersContract ({ store, initialStore, events }) {
  const initial = requireInitialStore(initialStore)
  const targetIds = earliestInterviewIds(initial.interviews)
  const selectedId = store.ui?.selectedInterviewId
  const target = store.interviews.find(item => item.id === selectedId)
  const initialTarget = initial.interviews.find(item => item.id === selectedId)
  const selectIndex = eventIndexWhere(events, 'apps:job-simulator:select_interview', item => item.interviewId === selectedId)
  const saveIndex = eventIndexWhere(events, 'apps:job-simulator:save_interview_answers', item => (
    item.interviewId === selectedId
    && finiteNumber(item.answerCount, -1) === (target?.questions?.length || 0)
    && finiteNumber(item.nonEmptyCount, -1) === (target?.questions?.length || 0)
  ), selectIndex + 1)
  const completeIndex = eventIndexWhere(events, 'apps:job-simulator:complete_interview_preparation', item => (
    item.interviewId === selectedId && finiteNumber(item.questionCount, -1) === (target?.questions?.length || 0)
  ), saveIndex + 1)
  const otherAnswersUnchanged = initial.interviews.every(item => {
    if (item.id === selectedId) return true
    const current = store.interviews.find(entry => entry.id === item.id)
    return JSON.stringify(current?.answers || []) === JSON.stringify(item.answers || [])
  })
  const answersComplete = Boolean(target)
    && target.answers?.length === target.questions?.length
    && target.answers.every(answer => String(answer || '').trim().length > 0)
  const passed = targetIds.includes(selectedId)
    && Boolean(initialTarget)
    && answersComplete
    && otherAnswersUnchanged
    && selectIndex >= 0
    && saveIndex > selectIndex
    && completeIndex > saveIndex
  return booleanVerdict(passed, {
    actual: { selectedId, answerCount: target?.answers?.length, questionCount: target?.questions?.length, answersComplete, otherAnswersUnchanged, eventOrder: [selectIndex, saveIndex, completeIndex] },
    expected: { targetIds, answersComplete: true, otherAnswersUnchanged: true, ordered: true },
    reason: targetIds.includes(selectedId) ? 'interview_preparation_answers_or_events_incomplete' : 'wrong_dynamic_target',
  })
}

function jobSimulatorEarliestInterviewContract ({ store, initialStore, events }) {
  const initial = requireInitialStore(initialStore)
  const targetIds = earliestInterviewIds(initial.interviews)
  const selectedId = store.ui?.selectedInterviewId
  const target = store.interviews.find(item => item.id === selectedId)
  const selected = eventPayloads(events, 'apps:job-simulator:select_interview')
    .some(item => item.interviewId === selectedId && item.applicationId === target?.applicationId && item.date === target?.date)
  const passed = targetIds.includes(selectedId)
    && store.ui?.selectedApplicationId === target?.applicationId
    && store.ui?.selectedDate === target?.date
    && selected
  return booleanVerdict(passed, {
    actual: { selectedId, applicationId: store.ui?.selectedApplicationId, date: store.ui?.selectedDate, selected },
    expected: { targetIds, applicationId: target?.applicationId, date: target?.date, selected: true },
    reason: targetIds.includes(selectedId) ? 'earliest_interview_context_or_event_mismatch' : 'wrong_dynamic_target',
  })
}

function recommendationScore (job = {}, intent = {}) {
  const expectedSalary = finiteNumber(String(intent.salary || '').match(/\d+(?:\.\d+)?/)?.[0], 0)
  let score = 0
  if (intent.role && String(job.title || '').includes(intent.role)) score += 5
  if (intent.industry && job.companyIndustry === intent.industry) score += 4
  if (intent.city && job.city === intent.city) score += 3
  if (expectedSalary && finiteNumber(job.salaryMax, 0) >= expectedSalary) score += 2
  if (job.expRequirement === 'Any' || job.expRequirement === 'Fresh Graduate') score += 1
  return score
}

function jobSimulatorRecommendedApplicationContract ({ store, initialStore, events }) {
  const initial = requireInitialStore(initialStore)
  const appliedIds = new Set(initial.applications.map(item => item.jobId))
  const displayed = initial.jobs
    .map(item => ({ ...item, matchScore: recommendationScore(item, initial.intent) }))
    .sort((left, right) => right.matchScore - left.matchScore)
    .slice(0, 6)
    .filter(item => !appliedIds.has(item.id))
  const maximumSalary = Math.max(...displayed.map(item => finiteNumber(item.salaryMax, 0)))
  const targetIds = displayed.filter(item => finiteNumber(item.salaryMax, 0) === maximumSalary).map(item => item.id)
  const created = newItems(store.applications, initial.applications)
  const application = created[0]
  const detailIndex = eventIndexWhere(events, 'apps:job-simulator:view_job_detail', item => targetIds.includes(item.jobId))
  const matchIndex = eventIndexWhere(events, 'apps:job-simulator:view_skill_match_details', item => targetIds.includes(item.jobId), detailIndex + 1)
  const applyIndex = eventIndexWhere(events, 'apps:job-simulator:quick_apply', item => (
    item.jobId === application?.jobId
    && item.applicationId === application?.id
    && item.resumeId === initial.selectedResumeId
  ), matchIndex + 1)
  const trackIndex = eventIndexWhere(events, 'apps:job-simulator:view_application', item => item.applicationId === application?.id, applyIndex + 1)
  const passed = displayed.length > 0
    && created.length === 1
    && targetIds.includes(application?.jobId)
    && application?.resumeId === initial.selectedResumeId
    && store.selectedJobId === application.jobId
    && store.matchDetailsJobId === application.jobId
    && store.ui?.selectedApplicationId === application.id
    && detailIndex >= 0
    && matchIndex > detailIndex
    && applyIndex > matchIndex
    && trackIndex > applyIndex
  return booleanVerdict(passed, {
    actual: {
      eligibleDisplayedIds: displayed.map(item => item.id),
      selectedJobId: store.selectedJobId,
      matchDetailsJobId: store.matchDetailsJobId,
      application: application || null,
      selectedApplicationId: store.ui?.selectedApplicationId,
      eventOrder: [detailIndex, matchIndex, applyIndex, trackIndex],
    },
    expected: {
      targetJobIds: targetIds,
      resumeId: initial.selectedResumeId,
      oneNewApplication: true,
      sameTrackingId: true,
      ordered: true,
    },
    reason: targetIds.includes(application?.jobId) ? 'recommendation_application_or_tracking_identity_mismatch' : 'wrong_dynamic_target',
  })
}

function jobSimulatorResumeJobJoinContract ({ store, initialStore, events }) {
  const initial = requireInitialStore(initialStore)
  const appliedIds = new Set(initial.applications.map(item => item.jobId))
  const resumeIdsByIntent = new Map()
  for (const resume of initial.resumes) {
    const intent = String(resume.intent || '').trim()
    if (!intent) continue
    if (!resumeIdsByIntent.has(intent)) resumeIdsByIntent.set(intent, [])
    resumeIdsByIntent.get(intent).push(resume.id)
  }
  const eligible = initial.jobs.filter(item => !appliedIds.has(item.id) && resumeIdsByIntent.has(String(item.title || '').trim()))
  const maximumSalary = Math.max(...eligible.map(item => finiteNumber(item.salaryMax, 0)))
  const targetIds = eligible.filter(item => finiteNumber(item.salaryMax, 0) === maximumSalary).map(item => item.id)
  const created = newItems(store.applications, initial.applications)
  const application = created[0]
  const job = initial.jobs.find(item => item.id === application?.jobId)
  const matchingResumeIds = resumeIdsByIntent.get(job?.title) || []
  const resumeIndex = eventIndexWhere(events, 'apps:job-simulator:view_resume', item => matchingResumeIds.includes(item.resumeId))
  const filterIndex = eventIndexWhere(events, 'apps:job-simulator:set_filters', item => (
    String(item.filters?.keyword || '').trim().toLowerCase() === String(job?.title || '').trim().toLowerCase()
  ), resumeIndex + 1)
  const sortIndex = eventIndexWhere(events, 'apps:job-simulator:sort_jobs_by_salary', item => item.mode === 'salary-desc', filterIndex + 1)
  const detailIndex = eventIndexWhere(events, 'apps:job-simulator:view_job_detail', item => item.jobId === job?.id, sortIndex + 1)
  const applyIndex = eventIndexWhere(events, 'apps:job-simulator:quick_apply', item => (
    item.jobId === job?.id && item.applicationId === application?.id && item.resumeId === application?.resumeId
  ), detailIndex + 1)
  const trackIndex = eventIndexWhere(events, 'apps:job-simulator:view_application', item => item.applicationId === application?.id, applyIndex + 1)
  const passed = eligible.length > 0
    && created.length === 1
    && targetIds.includes(job?.id)
    && matchingResumeIds.includes(application?.resumeId)
    && store.selectedResumeId === application.resumeId
    && store.selectedJobId === job.id
    && String(store.filters?.keyword || '').trim().toLowerCase() === String(job.title || '').trim().toLowerCase()
    && store.sortMode === 'salary-desc'
    && store.ui?.selectedApplicationId === application.id
    && resumeIndex >= 0
    && filterIndex > resumeIndex
    && sortIndex > filterIndex
    && detailIndex > sortIndex
    && applyIndex > detailIndex
    && trackIndex > applyIndex
  return booleanVerdict(passed, {
    actual: {
      selectedResumeId: store.selectedResumeId,
      selectedJobId: store.selectedJobId,
      keyword: store.filters?.keyword,
      sortMode: store.sortMode,
      application: application || null,
      selectedApplicationId: store.ui?.selectedApplicationId,
      eventOrder: [resumeIndex, filterIndex, sortIndex, detailIndex, applyIndex, trackIndex],
    },
    expected: {
      targetJobIds: targetIds,
      matchingResumeIds,
      keyword: job?.title,
      sortMode: 'salary-desc',
      oneNewApplication: true,
      sameTrackingId: true,
      ordered: true,
    },
    reason: targetIds.includes(job?.id) ? 'resume_job_join_application_or_tracking_mismatch' : 'wrong_dynamic_target',
  })
}

function jobSimulatorRecommendationContract ({ store, initialStore, events }) {
  const initial = requireInitialStore(initialStore)
  const maximum = Math.max(...initial.jobs.map(item => recommendationScore(item, initial.intent)))
  const targetIds = initial.jobs.filter(item => recommendationScore(item, initial.intent) === maximum).map(item => item.id)
  const detailIndex = eventIndexWhere(events, 'apps:job-simulator:view_job_detail', item => targetIds.includes(item.jobId))
  const matchIndex = eventIndexWhere(events, 'apps:job-simulator:view_skill_match_details', item => (
    item.jobId === store.matchDetailsJobId && targetIds.includes(item.jobId) && finiteNumber(item.matchScore, -1) === maximum
  ), detailIndex + 1)
  const reviewIndex = eventIndexWhere(events, 'apps:job-simulator:review_matched_and_missing', item => (
    item.jobId === store.matchDetailsJobId && finiteNumber(item.matchScore, -1) === maximum
  ), matchIndex + 1)
  const passed = targetIds.includes(store.selectedJobId)
    && store.matchDetailsJobId === store.selectedJobId
    && detailIndex >= 0
    && matchIndex > detailIndex
    && reviewIndex > matchIndex
  return booleanVerdict(passed, {
    actual: { selectedJobId: store.selectedJobId, matchDetailsJobId: store.matchDetailsJobId, matchScore: maximum, eventOrder: [detailIndex, matchIndex, reviewIndex] },
    expected: { targetIds, matchScore: maximum, sameDetailId: true, ordered: true },
    reason: targetIds.includes(store.selectedJobId) ? 'recommendation_breakdown_identity_or_order_mismatch' : 'wrong_dynamic_target',
  })
}

function offerScoreForWeights (offer = {}, weights = {}) {
  const salary = finiteNumber(weights.salary, 0)
  const growth = finiteNumber(weights.growth, 0)
  const stability = finiteNumber(weights.stability, 0)
  const commute = finiteNumber(weights.commute, 0)
  const total = Math.max(1, salary + growth + stability + commute)
  const salaryScore = Math.min(100, Math.round(finiteNumber(offer.annualPackageK, 0) / 6))
  return Math.round((
    salaryScore * salary
    + finiteNumber(offer.growthScore, 0) * growth
    + finiteNumber(offer.stabilityScore, 0) * stability
    + finiteNumber(offer.commuteScore, 0) * commute
  ) / total)
}

function sameOfferWeights (actual = {}, expected = {}) {
  return ['salary', 'growth', 'stability', 'commute']
    .every(key => finiteNumber(actual[key], -1) === finiteNumber(expected[key], -2))
}

function jobSimulatorOfferDecisionContract ({ store, initialStore, events }, expectedWeights) {
  const initial = requireInitialStore(initialStore)
  const offers = initial.applications
    .filter(item => item.stage === 'Offer Received' && item.offer)
    .map(item => ({ ...item, score: offerScoreForWeights(item.offer, expectedWeights) }))
    .sort((left, right) => right.score - left.score)
  const target = offers[0]
  const updateIndex = eventIndexWhere(events, 'apps:job-simulator:update_offer_weights', item => sameOfferWeights(item, expectedWeights))
  const decisionIndex = eventIndexWhere(events, 'apps:job-simulator:capture_offer_decision', item => (
    item.offerId === target?.id
    && finiteNumber(item.offerScore, -1) === finiteNumber(target?.score, -2)
    && sameOfferWeights(item.weights, expectedWeights)
  ), updateIndex + 1)
  const createdHistory = newItems(store.actionHistory, initial.actionHistory)
  const reasons = createdHistory.map(item => item.reason).sort()
  const passed = Boolean(target)
    && sameOfferWeights(store.offerWeights, expectedWeights)
    && store.lastOfferDecision?.offerId === target.id
    && finiteNumber(store.lastOfferDecision?.offerScore, -1) === finiteNumber(target.score, -2)
    && sameOfferWeights(store.lastOfferDecision?.weights, expectedWeights)
    && updateIndex >= 0
    && decisionIndex > updateIndex
    && createdHistory.length === 2
    && reasons.join('|') === 'offer_decision|update_offer_weights'
  return booleanVerdict(passed, {
    actual: {
      weights: store.offerWeights,
      decision: store.lastOfferDecision || null,
      createdHistoryReasons: reasons,
      eventOrder: [updateIndex, decisionIndex],
    },
    expected: {
      weights: expectedWeights,
      offerId: target?.id,
      offerScore: target?.score,
      createdHistoryReasons: ['offer_decision', 'update_offer_weights'],
      ordered: true,
    },
    reason: sameOfferWeights(store.offerWeights, expectedWeights) ? 'offer_decision_identity_score_or_history_mismatch' : 'wrong_offer_weight_profile',
  })
}

function learningHighestProgressNoteContract ({ store, initialStore, events }) {
  const initial = requireInitialStore(initialStore)
  const maximum = Math.max(...initial.courses.map(item => finiteNumber(item.progress, 0)))
  const targetCourses = initial.courses.filter(item => finiteNumber(item.progress, 0) === maximum && item.modules?.some(module => module.status !== 'done'))
  const targetIds = targetCourses.map(item => item.id)
  const activeInitial = initial.courses.find(item => item.id === store.activeCourseId)
  const targetModule = activeInitial?.modules?.find(item => item.status !== 'done')
  const startIndex = eventIndexWhere(events, 'apps:learning-hub:start_course', item => item.courseId === activeInitial?.id)
  const completeIndex = eventIndexWhere(events, 'apps:learning-hub:complete_module', item => (
    item.courseId === activeInitial?.id && item.moduleId === targetModule?.id
  ), startIndex + 1)
  const noteIndex = eventIndexWhere(events, 'apps:learning-hub:add_note', item => item.moduleId === targetModule?.id, completeIndex + 1)
  const currentTarget = store.courses.find(item => item.id === activeInitial?.id)?.modules?.find(item => item.id === targetModule?.id)
  const statusChanges = []
  for (const course of initial.courses) {
    for (const module of course.modules || []) {
      const current = store.courses.find(item => item.id === course.id)?.modules?.find(item => item.id === module.id)
      if (current?.status !== module.status) statusChanges.push({ courseId: course.id, moduleId: module.id, from: module.status, to: current?.status })
    }
  }
  const note = String(store.notes?.[targetModule?.id] || '').trim()
  const passed = targetIds.includes(store.activeCourseId)
    && Boolean(targetModule)
    && currentTarget?.status === 'done'
    && statusChanges.length === 1
    && statusChanges[0]?.moduleId === targetModule.id
    && note.length > 0
    && startIndex >= 0
    && completeIndex > startIndex
    && noteIndex > completeIndex
  return booleanVerdict(passed, {
    actual: { activeCourseId: store.activeCourseId, moduleId: targetModule?.id, moduleStatus: currentTarget?.status, statusChanges, noteLength: note.length, eventOrder: [startIndex, completeIndex, noteIndex] },
    expected: { courseIds: targetIds, moduleId: targetModule?.id, moduleStatus: 'done', soleStatusChange: true, nonEmptyNote: true, ordered: true },
    reason: targetIds.includes(store.activeCourseId) ? 'module_note_identity_or_order_mismatch' : 'wrong_dynamic_target',
  })
}

function learningFullCycleContract ({ store, initialStore, events }) {
  const initial = requireInitialStore(initialStore)
  const minimum = Math.min(...initial.courses.map(item => finiteNumber(item.progress, 0)))
  const eligibleIds = initial.courses.filter(item => finiteNumber(item.progress, 0) === minimum).map(item => item.id)
  const targetId = eligibleIds.includes(store.activeCourseId) ? store.activeCourseId : ''
  const initialCourse = initial.courses.find(item => item.id === targetId)
  const currentCourse = store.courses.find(item => item.id === targetId)
  const remainingIds = (initialCourse?.modules || []).filter(item => item.status !== 'done').map(item => item.id)
  const moduleIds = (initialCourse?.modules || []).map(item => item.id)
  const startIndex = eventIndexWhere(events, 'apps:learning-hub:start_course', item => item.courseId === targetId)
  const completionRows = events
    .map((event, index) => ({ index, payload: event?.payload || {}, name: event?.name }))
    .filter(item => item.name === 'apps:learning-hub:complete_module')
  const completionIds = completionRows.map(item => item.payload.moduleId)
  const courseCompleteIndex = eventIndexWhere(events, 'apps:learning-hub:complete_course_modules', item => (
    item.courseId === targetId && [...(item.moduleIds || [])].join('|') === moduleIds.join('|')
  ), completionRows.at(-1)?.index ?? startIndex + 1)
  const submitIndex = eventIndexWhere(events, 'apps:learning-hub:submit_quiz', item => (
    item.courseId === targetId
    && (item.questionIds || []).length > 0
    && finiteNumber(item.answerCount, -1) === (item.questionIds || []).length
  ), courseCompleteIndex + 1)
  const submission = submitIndex >= 0 ? events[submitIndex]?.payload : null
  const reviewRows = events
    .map((event, index) => ({ index, payload: event?.payload || {}, name: event?.name }))
    .filter(item => item.name === 'apps:learning-hub:complete_review')
  const reviewsAfterQuiz = reviewRows.length > 0 && reviewRows.every(item => item.index > submitIndex && item.payload.courseId === targetId)
  const reviewsCompleteIndex = eventIndexWhere(events, 'apps:learning-hub:complete_course_reviews', item => item.courseId === targetId, submitIndex + 1)
  const generateIndex = eventIndexWhere(events, 'apps:learning-hub:generate_flashcards', item => (
    item.courseId === targetId
    && [...(item.moduleIds || [])].sort().join('|') === [...moduleIds].sort().join('|')
    && finiteNumber(item.count, -1) === moduleIds.length
  ), reviewsCompleteIndex + 1)
  const noPendingReviews = !store.reviewQueue.some(item => item.courseId === targetId && item.status !== 'done')
  const otherModulesUnchanged = initial.courses.every(course => {
    if (course.id === targetId) return true
    return (course.modules || []).every(module => {
      const current = store.courses.find(item => item.id === course.id)?.modules?.find(item => item.id === module.id)
      return current?.status === module.status
    })
  })
  const answersComplete = Boolean(submission)
    && (submission.questionIds || []).every(id => Object.prototype.hasOwnProperty.call(store.quiz?.answers || {}, id))
  const passed = Boolean(initialCourse)
    && remainingIds.length > 0
    && currentCourse?.modules?.every(item => item.status === 'done')
    && completionIds.join('|') === remainingIds.join('|')
    && otherModulesUnchanged
    && startIndex >= 0
    && completionRows[0]?.index > startIndex
    && courseCompleteIndex > completionRows.at(-1)?.index
    && submitIndex > courseCompleteIndex
    && answersComplete
    && reviewsAfterQuiz
    && reviewsCompleteIndex > submitIndex
    && noPendingReviews
    && generateIndex > reviewsCompleteIndex
    && finiteNumber(store.flashcardCount, 0) === finiteNumber(initial.flashcardCount, 0) + moduleIds.length
  return booleanVerdict(passed, {
    actual: {
      activeCourseId: store.activeCourseId,
      completionIds,
      currentAllDone: currentCourse?.modules?.every(item => item.status === 'done'),
      otherModulesUnchanged,
      submission: submission || null,
      answersComplete,
      reviewEvents: reviewRows.map(item => ({ index: item.index, ...item.payload })),
      noPendingReviews,
      flashcardDelta: finiteNumber(store.flashcardCount, 0) - finiteNumber(initial.flashcardCount, 0),
      eventOrder: [startIndex, completionRows[0]?.index, courseCompleteIndex, submitIndex, reviewsCompleteIndex, generateIndex],
    },
    expected: {
      courseIds: eligibleIds,
      completionIds: remainingIds,
      otherModulesUnchanged: true,
      allQuizQuestionsAnswered: true,
      reviewsAfterQuiz: true,
      noPendingReviews: true,
      flashcardDelta: moduleIds.length,
      ordered: true,
    },
    reason: eligibleIds.includes(store.activeCourseId) ? 'full_learning_cycle_incomplete_or_out_of_order' : 'wrong_dynamic_target',
  })
}

function learningMostCommonLevelContract ({ store, initialStore, events }) {
  const initial = requireInitialStore(initialStore)
  const levelCounts = countBy(initial.courses, item => item.level)
  const maximumCount = Math.max(...levelCounts.values())
  const targetLevels = [...levelCounts.entries()].filter(([, count]) => count === maximumCount).map(([level]) => level)
  const levelCourses = initial.courses.filter(item => targetLevels.includes(item.level))
  const maximumMastery = Math.max(...levelCourses.map(item => finiteNumber(item.mastery, 0)))
  const targetIds = levelCourses.filter(item => finiteNumber(item.mastery, 0) === maximumMastery).map(item => item.id)
  const started = eventPayloads(events, 'apps:learning-hub:start_course')
    .some(item => item.courseId === store.activeCourseId)
  return booleanVerdict(targetIds.includes(store.activeCourseId) && started, {
    actual: { activeCourseId: store.activeCourseId, started },
    expected: { levelNames: targetLevels, levelCount: maximumCount, mastery: maximumMastery, courseIds: targetIds, started: true },
    reason: targetIds.includes(store.activeCourseId) ? 'target_course_was_not_explicitly_opened' : 'wrong_dynamic_target',
  })
}

function cipherSearchEditContract ({ store, initialStore, events }, query, requireSnapshotAndSync) {
  const initial = requireInitialStore(initialStore)
  const candidates = sortedCipherEntries(
    initial.entries.filter(item => String(item.title || '').toLowerCase().includes(query)),
    initial.sortMode,
  )
  const target = candidates[0]
  const current = store.entries.find(item => item.id === target?.id)
  const opened = eventPayloads(events, 'apps:cipher-grid:open_entry').some(item => item.entryId === target?.id)
  const updated = eventPayloads(events, 'apps:cipher-grid:update_entry').some(item => item.entryId === target?.id)
  const updateIndex = eventIndexWhere(events, 'apps:cipher-grid:update_entry', item => item.entryId === target?.id)
  const snapshotIndex = eventIndex(events, 'apps:cipher-grid:capture_snapshot', updateIndex + 1)
  const syncIndex = eventIndex(events, 'apps:cipher-grid:manual_sync_success', snapshotIndex + 1)
  const workflowComplete = !requireSnapshotAndSync || (snapshotIndex > updateIndex && syncIndex > snapshotIndex)
  const passed = String(store.searchQuery || '').trim().toLowerCase() === query
    && store.selectedEntryId === target?.id
    && opened
    && updated
    && current?.notes !== target?.notes
    && workflowComplete
  return booleanVerdict(passed, {
    actual: { query: store.searchQuery, selectedEntryId: store.selectedEntryId, opened, updated, notesChanged: current?.notes !== target?.notes, snapshotThenSync: workflowComplete },
    expected: { query, selectedEntryId: target?.id, opened: true, updated: true, notesChanged: true, snapshotThenSync: requireSnapshotAndSync },
    reason: store.selectedEntryId === target?.id ? 'entry_edit_workflow_incomplete' : 'wrong_dynamic_target',
  })
}

function ironforgeSetContract (store, initialStore, direction, setCount, requireSkip) {
  const initial = requireInitialStore(initialStore)
  const target = extremeItem(initial.workouts, item => item?.personalBest, direction)
  const createdLogs = newItems(store.sessionLogs, initial.sessionLogs)
    .filter(item => item.workoutId === target?.id)
  const passed = store?.session?.workoutId === target?.id && createdLogs.length === setCount
  return booleanVerdict(passed, {
    actual: { workoutId: store?.session?.workoutId, newSetCount: createdLogs.length, requireSkip },
    expected: { workoutId: target?.id, newSetCount: setCount, requireSkip },
    reason: store?.session?.workoutId === target?.id ? 'wrong_set_count' : 'wrong_dynamic_target',
  })
}

function fleetDowntimeAdvanceContract ({ store, initialStore }, steps) {
  const initial = requireInitialStore(initialStore)
  const target = extremeItem(initial.downtimeCases, item => item?.statusIndex, 'min', item => finiteNumber(item?.statusIndex, 0) < 4)
  const current = store.downtimeCases.find(item => item.id === target?.id)
  const expectedIndex = Math.min(4, finiteNumber(target?.statusIndex, 0) + steps)
  const expectedTimelineLength = finiteNumber(target?.timeline?.length, 0) + steps
  const passed = store.selectedDowntimeId === target?.id
    && current?.statusIndex === expectedIndex
    && current?.timeline?.length === expectedTimelineLength
  return booleanVerdict(passed, {
    actual: { selectedId: store.selectedDowntimeId, statusIndex: current?.statusIndex, timelineLength: current?.timeline?.length },
    expected: { selectedId: target?.id, statusIndex: expectedIndex, timelineLength: expectedTimelineLength },
    reason: store.selectedDowntimeId === target?.id ? 'wrong_advance_count' : 'wrong_dynamic_target',
  })
}

export const BENCHMARK_TASK_CONTRACT_IDS = Object.freeze(Object.keys(contracts).sort())

export function evaluateBenchmarkTaskContract (taskId, context = {}) {
  const id = String(taskId || '').trim()
  const contract = contracts[id]
  if (!contract) {
    return {
      ok: false,
      passed: false,
      errorCode: 'benchmark_task_contract_missing',
      reason: `No executable benchmark contract is registered for ${id || '<empty>'}.`,
    }
  }

  const stores = isObject(context.stores) ? context.stores : null
  const storeKey = String(context.storeKey || '').trim()
  const store = stores?.[storeKey]
  const rlState = stores?.['rl-state']
  if (!stores || !storeKey || !isObject(store) || !isObject(rlState)) {
    return {
      ok: false,
      passed: false,
      errorCode: 'benchmark_task_contract_state_missing',
      reason: 'Current App store or rl-state is unavailable to the benchmark contract.',
    }
  }

  const initialStore = rlState?.evaluationInitialStores?.[storeKey] || null
  try {
    const result = contract({
      store,
      initialStore,
      stores,
      rlState,
      events: Array.isArray(rlState.eventLog) ? rlState.eventLog : [],
      getPath,
      extremeItem,
    })
    if (!isObject(result) || typeof result.passed !== 'boolean') {
      return {
        ok: false,
        passed: false,
        errorCode: 'benchmark_task_contract_result_invalid',
        reason: `Contract ${id} returned an invalid result.`,
      }
    }
    return { ok: true, ...result }
  } catch (error) {
    return {
      ok: false,
      passed: false,
      errorCode: 'benchmark_task_contract_error',
      reason: String(error?.message || error || 'Benchmark task contract failed.'),
    }
  }
}
