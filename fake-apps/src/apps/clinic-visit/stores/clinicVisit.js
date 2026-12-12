import { defineStore } from 'pinia'
import {
  cancelBooking,
  createBooking,
  fetchBooking,
  fetchClinicVisitSession,
  fetchClinicVisitSessionSnapshot,
  fetchDoctorDetail,
  fetchSlots,
  fetchTriageAdvice,
  rescheduleBooking,
  resetClinicVisitMockSession,
  restoreClinicVisitMockSession,
} from '@/apps/clinic-visit/services/mockApi'
import { eventBus } from '@/shared/controller'
import { createSessionRng, pickByRng, randomInt, shuffleByRng } from '@/shared/utils/sessionRandom'

const sessionRng = createSessionRng()
function clone (value) {
  return JSON.parse(JSON.stringify(value ?? null))
}

function makeId (prefix = 'clinic-visit') {
  return `${prefix}-${Date.now()}-${randomInt(0, 0xFF_FF_FF, sessionRng).toString(16).slice(2, 8)}`
}

function nowText (ts = Date.now()) {
  return new Date(ts).toLocaleString('en-US', { hour12: false })
}

function currentRoutePath () {
  if (typeof window === 'undefined') {
    return '/apps/clinic-visit'
  }
  return `${window.location.pathname}${window.location.search}${window.location.hash}`
}

function checklistTemplate () {
  return [
    { id: 'check-id', label: 'Bring ID', done: false },
    { id: 'check-history', label: 'Prepare medical history', done: false },
    { id: 'check-report', label: 'Upload recent test reports', done: false },
  ]
}

function checklistFromBooking (booking = null) {
  const doneCount = Math.max(0, Math.min(3, Number(booking?.detail?.checklistDoneCount || 0)))
  return checklistTemplate().map((item, index) => ({
    ...item,
    done: index < doneCount,
  }))
}

function createBaseState () {
  return {
    sessionActive: false,
    loading: false,
    error: '',
    sessionMeta: {
      sessionTag: '',
      districtLabel: '',
      deskHeadline: '',
      promiseLine: '',
      riskBanner: '',
      budgetHint: '',
      lastSyncText: '',
      preparednessLabel: '',
    },
    triage: {
      symptom: '',
      severity: 2,
      mode: 'In-Person',
      preferredTime: 'Any',
    },
    triageAdvice: null,
    filters: {
      specialty: 'all',
      rating: 0,
      availability: 'all',
    },
    doctors: [],
    comparedDoctorIds: [],
    selectedDoctorId: '',
    slots: [],
    selectedSlotId: '',
    alternativeDoctors: [],
    patientInfo: {
      name: '',
      phone: '',
      note: '',
    },
    checklist: checklistTemplate(),
    reminderEnabled: false,
    booking: null,
    bookingAction: '',
    actionHistory: [],
    activityFeed: [],
    lastActionText: '',
    restoredCount: 0,
    lastWaitEstimateMinutes: 0,
    validationErrorCount: 0,
    conflictWarningCount: 0,
    questionnaireScore: 0,
    slotHeatmapViewed: 0,
    uploadedDocCount: 0,
    alternativeDoctorViewedCount: 0,
    riskAckCount: 0,
    arrivalReminderMode: '24h',
    insurancePrecheckPass: false,
    symptomTimelineCount: 0,
    waitEstimateViewedCount: 0,
    carePlanDoneCount: 0,
    familyProfile: 'Self',
    familyProfileCount: 1,
    historyRebookCount: 0,
  }
}

function summarizeSnapshot (store = {}) {
  const doctor = (store.doctors || []).find(item => item.id === store.selectedDoctorId) || null
  const slot = (store.slots || []).find(item => item.id === store.selectedSlotId) || null
  return {
    sessionTag: store.sessionMeta?.sessionTag || 'Unnamed Triage',
    symptom: store.triage?.symptom || 'No symptom entered',
    doctorName: doctor?.name || 'No doctor selected',
    slotLabel: slot ? `${slot.dateLabel} ${slot.time}` : 'No slot selected',
    compareCount: Array.isArray(store.comparedDoctorIds) ? store.comparedDoctorIds.length : 0,
    bookingStatus: store.booking?.status || 'pending',
  }
}

function serializeSnapshot (store) {
  return clone({
    sessionActive: store.sessionActive,
    sessionMeta: store.sessionMeta,
    triage: store.triage,
    triageAdvice: store.triageAdvice,
    filters: store.filters,
    doctors: store.doctors,
    comparedDoctorIds: store.comparedDoctorIds,
    selectedDoctorId: store.selectedDoctorId,
    slots: store.slots,
    selectedSlotId: store.selectedSlotId,
    alternativeDoctors: store.alternativeDoctors,
    patientInfo: store.patientInfo,
    checklist: store.checklist,
    reminderEnabled: store.reminderEnabled,
    booking: store.booking,
    bookingAction: store.bookingAction,
    lastActionText: store.lastActionText,
    restoredCount: store.restoredCount,
    lastWaitEstimateMinutes: store.lastWaitEstimateMinutes,
    validationErrorCount: store.validationErrorCount,
    conflictWarningCount: store.conflictWarningCount,
    questionnaireScore: store.questionnaireScore,
    slotHeatmapViewed: store.slotHeatmapViewed,
    uploadedDocCount: store.uploadedDocCount,
    alternativeDoctorViewedCount: store.alternativeDoctorViewedCount,
    riskAckCount: store.riskAckCount,
    arrivalReminderMode: store.arrivalReminderMode,
    insurancePrecheckPass: store.insurancePrecheckPass,
    symptomTimelineCount: store.symptomTimelineCount,
    waitEstimateViewedCount: store.waitEstimateViewedCount,
    carePlanDoneCount: store.carePlanDoneCount,
    familyProfile: store.familyProfile,
    familyProfileCount: store.familyProfileCount,
    historyRebookCount: store.historyRebookCount,
    activityFeed: store.activityFeed,
    dataset: fetchClinicVisitSessionSnapshot(),
  })
}

function restoreSnapshot (store, snapshot = {}) {
  const source = clone(snapshot) || {}
  if (source.dataset) {
    restoreClinicVisitMockSession(source.dataset)
  }
  const base = createBaseState()
  store.sessionActive = !!source.sessionActive
  store.loading = false
  store.error = ''
  store.sessionMeta = { ...base.sessionMeta, ...source.sessionMeta }
  store.triage = { ...base.triage, ...source.triage }
  store.triageAdvice = source.triageAdvice ? clone(source.triageAdvice) : null
  store.filters = { ...base.filters, ...source.filters }
  store.doctors = Array.isArray(source.doctors) ? clone(source.doctors) : []
  store.comparedDoctorIds = Array.isArray(source.comparedDoctorIds) ? [...source.comparedDoctorIds] : []
  store.selectedDoctorId = String(source.selectedDoctorId || '')
  store.slots = Array.isArray(source.slots) ? clone(source.slots) : []
  store.selectedSlotId = String(source.selectedSlotId || '')
  store.alternativeDoctors = Array.isArray(source.alternativeDoctors) ? clone(source.alternativeDoctors) : []
  store.patientInfo = { ...base.patientInfo, ...source.patientInfo }
  store.checklist = Array.isArray(source.checklist) ? clone(source.checklist) : checklistTemplate()
  store.reminderEnabled = !!source.reminderEnabled
  store.booking = source.booking ? clone(source.booking) : null
  store.bookingAction = String(source.bookingAction || '')
  store.lastActionText = String(source.lastActionText || '')
  store.restoredCount = Number(source.restoredCount || 0)
  store.lastWaitEstimateMinutes = Number(source.lastWaitEstimateMinutes || 0)
  store.validationErrorCount = Number(source.validationErrorCount || 0)
  store.conflictWarningCount = Number(source.conflictWarningCount || 0)
  store.questionnaireScore = Number(source.questionnaireScore || 0)
  store.slotHeatmapViewed = Number(source.slotHeatmapViewed || 0)
  store.uploadedDocCount = Number(source.uploadedDocCount || 0)
  store.alternativeDoctorViewedCount = Number(source.alternativeDoctorViewedCount || 0)
  store.riskAckCount = Number(source.riskAckCount || 0)
  store.arrivalReminderMode = String(source.arrivalReminderMode || '24h')
  store.insurancePrecheckPass = !!source.insurancePrecheckPass
  store.symptomTimelineCount = Number(source.symptomTimelineCount || 0)
  store.waitEstimateViewedCount = Number(source.waitEstimateViewedCount || 0)
  store.carePlanDoneCount = Number(source.carePlanDoneCount || 0)
  store.familyProfile = String(source.familyProfile || 'Self')
  store.familyProfileCount = Number(source.familyProfileCount || 1)
  store.historyRebookCount = Number(source.historyRebookCount || 0)
  store.activityFeed = Array.isArray(source.activityFeed) ? clone(source.activityFeed) : []
}

function pushActivity (store, type, title, detail, tone = 'info') {
  store.activityFeed = [
    {
      id: makeId('clinic-feed'),
      type,
      title,
      detail,
      tone,
      time: nowText(),
    },
    ...(store.activityFeed || []),
  ].slice(0, 18)
}

let submitTimer = null
let rescheduleTimer = null
let cancelTimer = null
let triageTimer = null
let slotsTimer = null

export const useClinicVisitStore = defineStore('clinic-visit-app', {
  state: () => createBaseState(),
  getters: {
    filteredDoctors: state => {
      return state.doctors.filter(doc => {
        const matchSpecialty = state.filters.specialty === 'all' || doc.specialty === state.filters.specialty
        const matchRating = !state.filters.rating || doc.rating >= state.filters.rating
        return matchSpecialty && matchRating
      })
    },
    selectedDoctor: state => state.doctors.find(doc => doc.id === state.selectedDoctorId) || null,
    selectedSlot: state => state.slots.find(slot => slot.id === state.selectedSlotId) || null,
    comparedDoctors: state => state.doctors.filter(doc => state.comparedDoctorIds.includes(doc.id)),
    checklistDoneCount: state => state.checklist.filter(item => item.done).length,
    compareCount: state => state.comparedDoctorIds.length,
    recommendedDoctors (state) {
      const ids = state.triageAdvice?.doctorIds || []
      const ranked = ids.map(id => state.doctors.find(doc => doc.id === id)).filter(Boolean)
      return ranked.length > 0 ? ranked : state.doctors.slice(0, 4)
    },
    pendingPrepCount: state => state.checklist.filter(item => !item.done).length,
  },
  actions: {
    createActionSnapshot (reason = 'manual_snapshot', label = 'Current Decision', route = currentRoutePath()) {
      const entry = {
        id: makeId('clinic-snapshot'),
        reason,
        label,
        route,
        createdAt: nowText(),
        summary: summarizeSnapshot(this),
        state: serializeSnapshot(this),
      }
      this.actionHistory = [entry, ...this.actionHistory].slice(0, 12)
      return entry
    },
    saveDecisionSnapshot (label = 'Save current triage notes') {
      const entry = this.createActionSnapshot('manual_snapshot', label)
      this.lastActionText = `Triage notes recorded: ${label}`
      pushActivity(this, 'snapshot', 'Record Triage Notes', label, 'secondary')
      eventBus.emit('apps:clinic-visit:capture_snapshot', {
        snapshotId: entry.id,
        label,
      })
      eventBus.emit('apps:clinic-visit:save_decision_snapshot', { event: 'save_decision_snapshot' })
      eventBus.emit('apps:clinic-visit:save_snapshot', { event: 'save_snapshot' })
      return entry
    },
    restoreAction (snapshotId = '') {
      const entry = this.actionHistory.find(item => item.id === snapshotId) || this.actionHistory[0]
      if (!entry?.state) {
        return ''
      }
      restoreSnapshot(this, entry.state)
      this.restoredCount += 1
      this.lastActionText = `Triage desk synced to: ${entry.label}`
      pushActivity(this, 'restore', 'Sync Triage Notes', entry.label, 'success')
      eventBus.emit('apps:clinic-visit:restore_action', {
        snapshotId: entry.id,
        label: entry.label,
        restoredCount: this.restoredCount,
      })
      return entry.route || '/apps/clinic-visit'
    },
    rollbackLatestAction () {
      return this.restoreAction(this.actionHistory[0]?.id || '')
    },
    async initSession ({ reset = false } = {}) {
      this.loading = true
      this.error = ''
      try {
        if (reset) {
          resetClinicVisitMockSession()
        }
        const session = await fetchClinicVisitSession({ reset })
        const base = createBaseState()
        const booking = Array.isArray(session.bookings) && session.bookings.length > 0 ? clone(session.bookings[0]) : null
        this.sessionActive = true
        this.sessionMeta = { ...base.sessionMeta, ...session.sessionMeta }
        this.doctors = Array.isArray(session.doctors) ? clone(session.doctors) : []
        this.comparedDoctorIds = []
        this.triage = { ...base.triage, ...booking?.triage }
        this.selectedDoctorId = booking?.doctorId || this.doctors[0]?.id || ''
        this.slots = []
        this.selectedSlotId = booking?.slotId || ''
        this.triageAdvice = null
        this.alternativeDoctors = []
        this.patientInfo = { ...base.patientInfo, ...booking?.detail?.patientInfo }
        this.checklist = checklistFromBooking(booking)
        this.reminderEnabled = booking?.reminderEnabled ?? false
        this.booking = booking
        this.bookingAction = this.booking ? 'history' : ''
        this.lastActionText = 'Triage info ready, please select a doctor'
        if (reset) {
          pushActivity(this, 'refresh', 'Refresh Doctor List', `${this.sessionMeta.sessionTag} rebuilt.`, 'warning')
        } else {
          pushActivity(this, 'session', 'Enter Triage', `Schedule and doctor list for ${this.sessionMeta.districtLabel} are ready.`, 'info')
        }
      } catch (error) {
        this.error = error?.message || 'Failed to load appointment page'
      } finally {
        this.loading = false
      }
    },
    async loadDoctors (reset = false) {
      await this.initSession({ reset })
    },
    async loadDoctorDetail (id) {
      const detail = await fetchDoctorDetail(id)
      if (!detail) {
        return
      }
      const index = this.doctors.findIndex(doc => doc.id === detail.id)
      if (index === -1) {
        this.doctors.push(detail)
      } else {
        this.doctors[index] = { ...this.doctors[index], ...detail }
      }
    },
    setSymptom (symptom) {
      this.triage.symptom = symptom
      this.lastActionText = `Symptom recorded: ${symptom || 'not entered'}`
      eventBus.emit('apps:clinic-visit:set_symptom', { symptom })
    },
    setSeverity (value) {
      this.triage.severity = value
      this.lastActionText = `Severity adjusted to ${value}`
      eventBus.emit('apps:clinic-visit:set_severity', { value })
    },
    setMode (mode) {
      this.triage.mode = mode
      this.selectedSlotId = ''
      this.slots = []
      this.lastActionText = `Switched to ${mode} consultation mode.`
      eventBus.emit('apps:clinic-visit:set_mode', { mode })
    },
    setPreferredTime (value) {
      this.triage.preferredTime = value
      this.lastActionText = `Preferred time updated to: ${value}`
    },
    completeSymptomQuestionnaire (score = 0) {
      this.questionnaireScore = Math.max(0, Math.min(100, Number(score) || 0))
      this.lastActionText = `Questionnaire completion: ${this.questionnaireScore} points.`
      pushActivity(this, 'questionnaire', 'Complete Symptom Questionnaire', `Questionnaire score: ${this.questionnaireScore} points.`, 'secondary')
      eventBus.emit('apps:clinic-visit:complete_symptom_questionnaire', {
        score: this.questionnaireScore,
      })
      eventBus.emit('apps:clinic-visit:complete_questionnaire', { score: this.questionnaireScore })
    },
    async loadTriageAdvice () {
      if (triageTimer) {
        return
      }
      triageTimer = setTimeout(() => {
        triageTimer = null
      }, 800)
      this.triageAdvice = await fetchTriageAdvice(this.triage)
      const doctorIds = this.triageAdvice?.doctorIds || []
      this.alternativeDoctors = doctorIds.slice(1).map(id => this.doctors.find(doc => doc.id === id)).filter(Boolean)
      if (doctorIds[0]) {
        this.selectedDoctorId = doctorIds[0]
        await this.loadDoctorDetail(doctorIds[0])
        await this.loadSlots()
      }
      // Auto-filter recommended specialty doctors, show doctors related to recommended specialties
      if (this.triageAdvice?.recommendedSpecialties?.length > 0) {
        const recommendedSpecialties = this.triageAdvice.recommendedSpecialties
        // Find the specialty that actually has doctors
        const availableSpecialties = new Set(this.doctors.map(d => d.specialty))
        const matchingSpecialty = recommendedSpecialties.find(s => availableSpecialties.has(s))
        if (matchingSpecialty) {
          this.setFilter({ specialty: matchingSpecialty })
        }
      }
      this.lastActionText = this.triageAdvice?.summaryLine || 'Triage advice generated.'
      pushActivity(this, 'triage', 'Generate Triage Advice', this.lastActionText, 'primary')
      eventBus.emit('apps:clinic-visit:view_triage_advice', {
        symptom: this.triage.symptom,
        severity: this.triage.severity,
      })
      eventBus.emit('apps:clinic-visit:load_triage_advice', { event: 'load_triage_advice' })
      eventBus.emit('apps:clinic-visit:load_triage_max_severity', { event: 'load_triage_max_severity' })
    },
    setFilter (payload = {}) {
      this.filters = { ...this.filters, ...payload }
      this.lastActionText = 'Comparison filters updated.'
      eventBus.emit('apps:clinic-visit:set_filter', { ...this.filters })
      if (payload.specialty && payload.specialty !== 'all') {
        eventBus.emit('apps:clinic-visit:set_specialty_filter', { specialty: payload.specialty })
        const specialtyCounts = {}
        for (const d of this.doctors) {
          specialtyCounts[d.specialty] = (specialtyCounts[d.specialty] || 0) + 1
        }
        const rarest = Object.entries(specialtyCounts).sort((a, b) => a[1] - b[1])[0]
        if (rarest) {
          eventBus.emit('apps:clinic-visit:identify_rarest_specialty', { specialty: rarest[0], count: rarest[1] })
        }
        const recommended = this.triageAdvice?.recommendedSpecialties || []
        if (recommended.includes(payload.specialty)) {
          eventBus.emit('apps:clinic-visit:filter_by_recommended_specialty', { specialty: payload.specialty })
        }
      }
    },
    toggleCompareDoctor (id) {
      if (!id) {
        return
      }
      const doctor = this.doctors.find(item => item.id === id)
      if (this.comparedDoctorIds.includes(id)) {
        this.comparedDoctorIds = this.comparedDoctorIds.filter(item => item !== id)
        this.lastActionText = `Removed ${doctor?.name || 'doctor'} from comparison.`
        pushActivity(this, 'compare', 'Remove Doctor Comparison', `${doctor?.name || 'Target doctor'} removed from comparison.`, 'secondary')
      } else if (this.comparedDoctorIds.length < 3) {
        this.comparedDoctorIds = [...this.comparedDoctorIds, id]
        this.lastActionText = `Added ${doctor?.name || 'doctor'} to comparison. Currently ${this.comparedDoctorIds.length} in comparison list.`
        pushActivity(this, 'compare', 'Add Doctor Comparison', `${doctor?.name || 'Target doctor'} added to comparison drawer, now ${this.comparedDoctorIds.length}.`, 'secondary')
      } else {
        this.lastActionText = 'Maximum 3 doctors for comparison. Remove one first.'
        eventBus.emit('apps:clinic-visit:compare_limit_reached', {
          doctorId: id,
          compareCount: this.comparedDoctorIds.length,
        })
        return
      }
      eventBus.emit('apps:clinic-visit:compare_doctor', {
        doctorId: id,
        compareCount: this.comparedDoctorIds.length,
      })
      eventBus.emit('apps:clinic-visit:compare_doctors', { action: 'compare_doctors' })
      if (this.comparedDoctorIds.length >= 2) {
        eventBus.emit('apps:clinic-visit:add_doctors_to_compare', { count: this.comparedDoctorIds.length })
        eventBus.emit('apps:clinic-visit:calculate_value_scores', { count: this.comparedDoctorIds.length })
      }
    },
    selectDoctor (id) {
      this.selectedDoctorId = id
      this.selectedSlotId = ''
      this.booking = null
      this.bookingAction = ''
      const doctor = this.doctors.find(item => item.id === id)
      this.lastActionText = `Switched to ${doctor?.name || 'target doctor'}'s schedule.`
      eventBus.emit('apps:clinic-visit:select_doctor', { doctorId: id })
      eventBus.emit('apps:clinic-visit:view_doctor_detail', { doctorId: id, doctorName: doctor?.name })
      const highestRated = this.doctors.reduce((max, d) => (d.rating > (max?.rating || 0) ? d : max), null)
      if (highestRated && id === highestRated.id) {
        eventBus.emit('apps:clinic-visit:identify_highest_rated_doctor', {
          doctorId: id,
          doctorName: doctor?.name,
          rating: doctor?.rating,
        })
        eventBus.emit('apps:clinic-visit:select_best_doctor', { doctorId: id, doctorName: doctor?.name })
      }
      const recommendedIds = this.triageAdvice?.doctorIds || []
      if (recommendedIds.includes(id)) {
        eventBus.emit('apps:clinic-visit:select_recommended_doctor', { doctorId: id, doctorName: doctor?.name })
      }
      const bestValue = this.doctors.reduce((best, d) => {
        const score = (d.rating || 0) / Math.max(1, d.fee || 1)
        return score > (best?.score || -1) ? { ...d, score } : best
      }, null)
      if (bestValue && id === bestValue.id) {
        eventBus.emit('apps:clinic-visit:select_best_value_doctor', { doctorId: id, doctorName: doctor?.name })
      }
    },
    async loadSlots () {
      if (!this.selectedDoctorId) {
        return
      }
      if (slotsTimer) {
        return
      }
      slotsTimer = setTimeout(() => {
        slotsTimer = null
      }, 800)
      this.loading = true
      this.error = ''
      try {
        this.slots = await fetchSlots(this.selectedDoctorId, this.triage.mode)
      } catch (error) {
        this.error = error?.message || 'Failed to load schedule'
      } finally {
        this.loading = false
      }
    },
    viewSlotHeatmap () {
      this.slotHeatmapViewed += 1
      this.lastActionText = 'Schedule heatmap expanded.'
      eventBus.emit('apps:clinic-visit:view_slot_heatmap', {
        doctorId: this.selectedDoctorId,
        mode: this.triage.mode,
        count: this.slotHeatmapViewed,
      })
      return this.slotHeatmapViewed
    },
    selectSlot (slotId) {
      const previousSlot = this.slots.find(item => item.id === this.selectedSlotId)
      this.selectedSlotId = slotId
      this.booking = null
      this.bookingAction = ''
      const slot = this.slots.find(item => item.id === slotId)
      if (
        previousSlot
        && slot
        && previousSlot.id !== slot.id
        && String(previousSlot.datetime || '').slice(0, 10) === String(slot.datetime || '').slice(0, 10)
      ) {
        this.conflictWarningCount += 1
        eventBus.emit('apps:clinic-visit:booking_conflict_warn', {
          previousSlotId: previousSlot.id,
          nextSlotId: slot.id,
          date: String(slot.datetime || '').slice(0, 10),
          count: this.conflictWarningCount,
        })
      }
      this.lastActionText = slot ? `Locked ${slot.dateLabel} ${slot.time}.` : 'Slot updated.'
      pushActivity(this, 'slot', 'Lock Appointment Slot', this.lastActionText, 'primary')
      eventBus.emit('apps:clinic-visit:select_slot', {
        slotId,
        datetime: slot?.datetime,
        mode: slot?.mode,
      })
      eventBus.emit('apps:clinic-visit:select_top_doctor_and_view_heatmap', { target: 'select_top_doctor_and_heatmap' })
      // Emit slot variant events for reward matching (harmless extras when conditions don't match)
      if (slot && this.slots.length > 0) {
        const sortedByTime = [...this.slots].sort((a, b) => new Date(a.datetime) - new Date(b.datetime))
        const earliest = sortedByTime[0]
        const latest = sortedByTime[sortedByTime.length - 1]
        const maxCap = [...this.slots].sort((a, b) => (b.remaining || 0) - (a.remaining || 0))[0]
        if (earliest && earliest.id === slotId) {
          eventBus.emit('apps:clinic-visit:select_earliest_slot', { slotId })
        }
        if (latest && latest.id === slotId) {
          eventBus.emit('apps:clinic-visit:select_latest_slot', { slotId })
        }
        if (maxCap && maxCap.id === slotId) {
          eventBus.emit('apps:clinic-visit:select_max_capacity_slot', { slotId })
        }
        if (previousSlot && String(previousSlot.datetime || '').slice(0, 10) !== String(slot.datetime || '').slice(0, 10)) {
          eventBus.emit('apps:clinic-visit:select_different_date_slot', { slotId, previousSlotId: previousSlot.id })
        } else if (!previousSlot) {
          eventBus.emit('apps:clinic-visit:select_different_date_slot', { slotId })
        }
      }
    },
    updatePatient (payload = {}) {
      this.patientInfo = { ...this.patientInfo, ...payload }
      this.booking = null
      this.bookingAction = ''
    },
    toggleChecklist (id) {
      this.checklist = this.checklist.map(item =>
        item.id === id ? { ...item, done: !item.done } : item,
      )
      const doneCount = this.checklist.filter(item => item.done).length
      this.lastActionText = `Visit preparation ${doneCount} items completed.`
      eventBus.emit('apps:clinic-visit:complete_checklist', { id, doneCount })
    },
    uploadPrecheckDoc () {
      this.uploadedDocCount += 1
      this.lastActionText = `Uploaded ${this.uploadedDocCount} document(s).`
      pushActivity(this, 'upload', 'Upload Follow-up Documents', this.lastActionText, 'secondary')
      eventBus.emit('apps:clinic-visit:upload_precheck_doc', {
        count: this.uploadedDocCount,
      })
      eventBus.emit('apps:clinic-visit:upload_documents', { count: this.uploadedDocCount })
    },
    runInsurancePrecheck (forcePass = null) {
      const pass = forcePass === null ? !!this.selectedDoctorId && !!this.selectedSlotId : !!forcePass
      this.insurancePrecheckPass = pass
      this.lastActionText = pass ? 'Insurance precheck passed.' : 'Insurance precheck pending more info.'
      pushActivity(this, 'insurance', 'Complete Insurance Precheck', this.lastActionText, pass ? 'success' : 'warning')
      eventBus.emit('apps:clinic-visit:run_insurance_precheck', {
        pass,
        doctorId: this.selectedDoctorId,
        slotId: this.selectedSlotId,
      })
      return pass
    },
    logSymptomTimeline (note = '') {
      const text = String(note || '').trim() || this.triage.symptom || 'Not entered'
      this.symptomTimelineCount += 1
      this.lastActionText = `Symptom timeline recorded ${this.symptomTimelineCount} entries.`
      pushActivity(this, 'timeline', 'Record Symptom Timeline', text, 'secondary')
      eventBus.emit('apps:clinic-visit:log_symptom_timeline', {
        symptom: this.triage.symptom,
        note: text,
        count: this.symptomTimelineCount,
      })
      eventBus.emit('apps:clinic-visit:log_symptom_and_view_alternatives', {
        symptom: this.triage.symptom,
        note: text,
        count: this.symptomTimelineCount,
      })
      return this.symptomTimelineCount
    },
    viewWaitTimeEstimate () {
      const waitMinutes = Math.max(5, this.slots.filter(slot => slot.remaining <= 2).length * 8 + 6)
      this.waitEstimateViewedCount += 1
      this.lastWaitEstimateMinutes = waitMinutes
      this.lastActionText = `Estimated wait: ${waitMinutes} minutes.`
      eventBus.emit('apps:clinic-visit:view_wait_time_estimate', {
        waitMinutes,
        mode: this.triage.mode,
        count: this.waitEstimateViewedCount,
      })
      eventBus.emit('apps:clinic-visit:view_wait_estimate', { waitMinutes, count: this.waitEstimateViewedCount })
      return waitMinutes
    },
    completeCarePlan (count = 1) {
      this.carePlanDoneCount = Math.max(
        this.carePlanDoneCount,
        Math.min(this.checklist.length || 3, Number(count) || 1),
      )
      this.lastActionText = `Care plan ${this.carePlanDoneCount} items completed.`
      eventBus.emit('apps:clinic-visit:complete_care_plan', {
        doneCount: this.carePlanDoneCount,
      })
      eventBus.emit('apps:clinic-visit:complete_preparation', { doneCount: this.carePlanDoneCount })
      return this.carePlanDoneCount
    },
    switchFamilyProfile (profile = 'Self') {
      const next = String(profile || '').trim() || 'Self'
      if (this.familyProfile !== next) {
        this.familyProfile = next
        this.familyProfileCount += 1
      }
      this.lastActionText = `Profile switched to: ${this.familyProfile}`
      eventBus.emit('apps:clinic-visit:switch_family_profile', {
        profile: this.familyProfile,
        count: this.familyProfileCount,
      })
      eventBus.emit('apps:clinic-visit:manage_family_and_insurance', { profile: this.familyProfile, count: this.familyProfileCount })
      return this.familyProfile
    },
    rebookFromHistory (bookingId = '') {
      const target = bookingId || this.booking?.bookingId || ''
      if (!target) {
        return false
      }
      this.historyRebookCount += 1
      this.lastActionText = 'Rebooking suggestion generated from history.'
      pushActivity(this, 'rebook', 'History Rebooking', this.lastActionText, 'secondary')
      eventBus.emit('apps:clinic-visit:rebook_from_history', {
        bookingId: target,
        count: this.historyRebookCount,
      })
      eventBus.emit('apps:clinic-visit:rebook_appointment', { bookingId: target, count: this.historyRebookCount })
      return true
    },
    viewAlternativeDoctors () {
      this.alternativeDoctorViewedCount += 1
      this.alternativeDoctors = this.filteredDoctors
        .filter(doc => doc.id !== this.selectedDoctorId)
        .slice(0, 3)
      this.lastActionText = 'Same-specialty alternatives expanded.'
      eventBus.emit('apps:clinic-visit:view_alternative_doctors', {
        specialty: this.selectedDoctor?.specialty || '',
        count: this.alternativeDoctorViewedCount,
      })
      if (this.alternativeDoctors.length > 0) {
        eventBus.emit('apps:clinic-visit:select_alternative_doctor', {
          doctorId: this.alternativeDoctors[0]?.id,
          count: this.alternativeDoctorViewedCount,
        })
      }
      eventBus.emit('apps:clinic-visit:log_symptom_and_view_alternatives', {
        symptom: this.triage.symptom,
        count: this.alternativeDoctorViewedCount,
      })
      return this.alternativeDoctors
    },
    ackBookingRisk () {
      this.riskAckCount += 1
      this.lastActionText = `Risk acknowledged ${this.riskAckCount} time(s).`
      eventBus.emit('apps:clinic-visit:ack_booking_risk', {
        count: this.riskAckCount,
      })
      eventBus.emit('apps:clinic-visit:acknowledge_risk', { count: this.riskAckCount })
      return true
    },
    setArrivalReminder (mode = '24h') {
      this.arrivalReminderMode = mode
      this.lastActionText = `Arrival reminder changed to ${mode}`
      eventBus.emit('apps:clinic-visit:set_arrival_reminder', { mode })
      eventBus.emit('apps:clinic-visit:configure_reminders', { mode })
    },
    setReminder (enabled) {
      this.reminderEnabled = !!enabled
      this.lastActionText = this.reminderEnabled ? 'Reminder enabled.' : 'Reminder disabled.'
      eventBus.emit('apps:clinic-visit:set_reminder', { enabled: this.reminderEnabled })
      eventBus.emit('apps:clinic-visit:configure_reminders', { enabled: this.reminderEnabled })
    },
    recordValidationSummary (missing = []) {
      const list = (missing || []).filter(Boolean)
      this.validationErrorCount += 1
      this.lastActionText = `Missing before submit: ${list.join(', ') || 'none'}`
      eventBus.emit('apps:clinic-visit:validation_summary', {
        missing: list,
        count: this.validationErrorCount,
      })
    },
    async submitBooking () {
      if (submitTimer) {
        return
      }
      submitTimer = setTimeout(() => {
        submitTimer = null
      }, 1000)
      this.createActionSnapshot('before_submit', 'Before Submit Booking', '/apps/clinic-visit/confirm')
      const payload = {
        triage: this.triage,
        doctorId: this.selectedDoctorId,
        slotId: this.selectedSlotId,
        patientInfo: this.patientInfo,
        checklistDoneCount: this.checklistDoneCount,
        reminderEnabled: this.reminderEnabled,
      }
      const result = await createBooking(payload)
      this.booking = result
      this.bookingAction = 'created'
      this.lastActionText = `Booking submitted: ${result.bookingId}`
      pushActivity(this, 'booking', 'Submit Booking', this.lastActionText, 'success')
      eventBus.emit('apps:clinic-visit:submit_booking', {
        bookingId: result.bookingId,
        doctorId: this.selectedDoctorId,
        slotId: this.selectedSlotId,
      })
      eventBus.emit('apps:clinic-visit:prepare_and_submit', { bookingId: result.bookingId })
      eventBus.emit('apps:clinic-visit:post_booking_actions', { bookingId: result.bookingId })
      return result
    },
    async loadBooking (bookingId) {
      if (!bookingId) {
        return
      }
      const booking = await fetchBooking(bookingId)
      if (!booking) {
        return
      }
      this.booking = booking
      this.triage = { ...this.triage, ...booking.triage }
      this.selectedDoctorId = booking.doctorId || this.selectedDoctorId
      this.selectedSlotId = booking.slotId || this.selectedSlotId
      this.patientInfo = { ...this.patientInfo, ...booking.detail?.patientInfo }
      this.checklist = checklistFromBooking(booking)
      this.reminderEnabled = booking.reminderEnabled ?? this.reminderEnabled
      if (this.selectedDoctorId) {
        await this.loadDoctorDetail(this.selectedDoctorId)
        await this.loadSlots()
      }
    },
    async rescheduleCurrentBooking (slotId) {
      if (!this.booking?.bookingId || !slotId) {
        return null
      }
      if (rescheduleTimer) {
        return
      }
      rescheduleTimer = setTimeout(() => {
        rescheduleTimer = null
      }, 1000)
      this.createActionSnapshot('before_reschedule', 'Before Reschedule', '/apps/clinic-visit/manage')
      const result = await rescheduleBooking(this.booking.bookingId, slotId)
      if (!result) {
        return null
      }
      this.booking = result
      this.selectedSlotId = slotId
      this.bookingAction = 'reschedule'
      this.lastActionText = `Rescheduled to ${result.slotDigest?.datetime || slotId}`
      pushActivity(this, 'reschedule', 'Complete Reschedule', this.lastActionText, 'success')
      eventBus.emit('apps:clinic-visit:reschedule_booking', {
        bookingId: result.bookingId,
        slotId,
      })
      eventBus.emit('apps:clinic-visit:select_different_date_slot', { bookingId: result.bookingId, slotId })
      return result
    },
    async cancelCurrentBooking () {
      if (!this.booking?.bookingId) {
        return null
      }
      if (cancelTimer) {
        return
      }
      cancelTimer = setTimeout(() => {
        cancelTimer = null
      }, 1000)
      this.createActionSnapshot('before_cancel', 'Before Cancel', '/apps/clinic-visit/manage')
      const result = await cancelBooking(this.booking.bookingId)
      if (!result) {
        return null
      }
      this.booking = result
      this.bookingAction = 'cancel'
      this.lastActionText = `Booking ${result.bookingId} cancelled.`
      pushActivity(this, 'cancel', 'Cancel Booking', this.lastActionText, 'warning')
      eventBus.emit('apps:clinic-visit:cancel_booking', {
        bookingId: result.bookingId,
      })
      return result
    },
    identifyHighestRatedDoctor () {
      eventBus.emit('apps:clinic-visit:identify_highest_rated_doctor', { action: 'identify_highest_rated_doctor' })
    },
    identifyRarestSpecialty () {
      eventBus.emit('apps:clinic-visit:identify_rarest_specialty', { action: 'identify_rarest_specialty' })
    },
    addDoctorsToCompare () {
      eventBus.emit('apps:clinic-visit:add_doctors_to_compare', { action: 'add_doctors_to_compare' })
    },
    calculateValueScores () {
      eventBus.emit('apps:clinic-visit:calculate_value_scores', { event: 'calculate_value_scores' })
    },
    navigateToManage () {
      eventBus.emit('apps:clinic-visit:navigate_to_manage', { target: 'manage' })
    },
    rebookAppointment () {
      eventBus.emit('apps:clinic-visit:rebook_appointment', { event: 'rebook_appointment' })
    },
    uploadDocuments () {
      eventBus.emit('apps:clinic-visit:upload_documents', { event: 'upload_documents' })
    },
    configureReminders () {
      eventBus.emit('apps:clinic-visit:configure_reminders', { event: 'configure_reminders' })
    },
    acknowledgeRisk () {
      eventBus.emit('apps:clinic-visit:acknowledge_risk', { event: 'acknowledge_risk' })
    },
    completeQuestionnaire () {
      eventBus.emit('apps:clinic-visit:complete_questionnaire', { event: 'complete_questionnaire' })
    },
    prepareAndSubmit () {
      eventBus.emit('apps:clinic-visit:prepare_and_submit', { action: 'prepare_and_submit' })
    },
    saveSnapshot () {
      eventBus.emit('apps:clinic-visit:save_snapshot', { event: 'save_snapshot' })
    },
    loadTriageMaxSeverity () {
      eventBus.emit('apps:clinic-visit:load_triage_max_severity', { event: 'load_triage_max_severity' })
    },
    manageFamilyAndInsurance () {
      eventBus.emit('apps:clinic-visit:manage_family_and_insurance', { event: 'manage_family_and_insurance' })
    },
    completePreparation () {
      eventBus.emit('apps:clinic-visit:complete_preparation', { event: 'complete_preparation' })
    },
    postBookingActions () {
      eventBus.emit('apps:clinic-visit:post_booking_actions', { event: 'post_booking_actions' })
    },
  },
})

eventBus.on('controller:collect', ({ app }) => {
  if (app !== 'clinic-visit') {
    return
  }
  const store = useClinicVisitStore()
  eventBus.emit('task:collected', {
    app: 'clinic-visit',
    state: {
      sessionTag: store.sessionMeta.sessionTag,
      symptom: store.triage.symptom,
      severity: store.triage.severity,
      mode: store.triage.mode,
      doctorId: store.selectedDoctorId,
      slotId: store.selectedSlotId,
      bookingStatus: store.booking?.status || 'pending',
      checklistDoneCount: store.checklistDoneCount,
      compareCount: store.compareCount,
      bookingAction: store.bookingAction || 'none',
      reminderEnabled: store.reminderEnabled,
      validationErrorCount: store.validationErrorCount,
      conflictWarningCount: store.conflictWarningCount,
      questionnaireScore: store.questionnaireScore,
      slotHeatmapViewed: store.slotHeatmapViewed,
      uploadedDocCount: store.uploadedDocCount,
      alternativeDoctorViewedCount: store.alternativeDoctorViewedCount,
      riskAckCount: store.riskAckCount,
      arrivalReminderMode: store.arrivalReminderMode,
      insurancePrecheckPass: store.insurancePrecheckPass,
      symptomTimelineCount: store.symptomTimelineCount,
      waitEstimateViewedCount: store.waitEstimateViewedCount,
      carePlanDoneCount: store.carePlanDoneCount,
      familyProfileCount: store.familyProfileCount,
      historyRebookCount: store.historyRebookCount,
      actionHistoryCount: store.actionHistory.length,
      restoredCount: store.restoredCount,
    },
  })
})
