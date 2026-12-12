import { faker } from '@faker-js/faker'
import { createSessionRng, randomInt } from '@/shared/utils/sessionRandom'
import { analyzeSymptom, recommendDoctors } from './llmService.js'

const sessionRng = createSessionRng()

function wait (min = 220, max = 380) {
  return new Promise(resolve => setTimeout(resolve, faker.number.int({ min, max })))
}

const specialties = ['Internal Medicine', 'Dermatology', 'Pediatrics', 'Dental', 'Orthopedics', 'Ophthalmology', 'ENT']
const hospitals = ['Renhe Hospital', 'Haitang Clinic', 'Boyao Medical Center', 'Huaqi Health Hub', 'Tongji Medical Alliance']
const titles = ['Chief Physician', 'Associate Chief Physician', 'Attending Physician']
const languages = ['Mandarin', 'English', 'Cantonese']
const districtLabels = ['Jing\'an North', 'Lingang New Town', 'Xuhui Hengfu', 'Pudong Jinqiao', 'Hongqiao Hub']
const modeBias = {
  'Internal Medicine': ['Online', 'In-Person'],
  'Dermatology': ['Online', 'In-Person'],
  'Pediatrics': ['In-Person'],
  'Dental': ['In-Person'],
  'Orthopedics': ['In-Person'],
  'Ophthalmology': ['In-Person'],
  'ENT': ['Online', 'In-Person'],
}

const symptomProfiles = {
  'Cough': {
    recommendedSpecialties: ['Internal Medicine', 'ENT'],
    tips: ['Compare same-day availability first, then distance.', 'If worse at night or with fever, prioritize doctors available today.', 'Bringing recent medication and temperature records improves consultation efficiency.'],
    redFlags: ['Fever above 39°C for more than 48 hours', 'Noticeable shortness of breath', 'Chest pain'],
    prep: ['Bring temperature log', 'Log cough frequency for the past 3 days', 'Prepare recent chest X-ray/lab results'],
    question: 'Is it worse at night? Any change in sputum color?',
  },
  'Skin Itching': {
    recommendedSpecialties: ['Dermatology'],
    tips: ['Check triggers and recurrence history first, then compare fees.', 'Online follow-up suits recurring issues; first outbreak prefers in-person.', 'Photograph the affected area before the visit to help the doctor assess.'],
    redFlags: ['Large weeping area or fever', 'Rapid spread in short time', 'Breathing discomfort'],
    prep: ['Prepare allergy history', 'Bring photos of recent topical medications', 'Record onset timeline'],
    question: 'Have you recently changed skincare products, detergents, or diet?',
  },
  'Toothache': {
    recommendedSpecialties: ['Dental'],
    tips: ['Focus on comparing earliest availability and hospital distance.', 'X-rays require in-person visits.', 'Prepare recent dental X-rays or past treatment records.'],
    redFlags: ['Facial swelling', 'Pain unrelieved at night', 'Fever'],
    prep: ['Record pain location', 'Avoid going on an empty stomach', 'Prepare past filling/root canal records'],
    question: 'Does pain worsen significantly with hot or cold?',
  },
  'Headache': {
    recommendedSpecialties: ['Internal Medicine', 'Ophthalmology'],
    tips: ['Compare consultation mode, fees, and commute together.', 'With eye fatigue, also check ophthalmology fit.', 'If recent sleep is poor, prioritize doctors supporting online follow-up.'],
    redFlags: ['Sudden severe headache', 'Limb numbness', 'Persistent vomiting'],
    prep: ['Bring blood pressure log', 'Record when headache started', 'Prepare recent screen time data'],
    question: 'Is the headache more like pressure, throbbing, or stabbing?',
  },
  'Eye Fatigue': {
    recommendedSpecialties: ['Ophthalmology'],
    tips: ['Include distance and evening slots in the same comparison.', 'Online suits inquiries; first exam recommends in-person.', 'Prepare myopia prescription or optometry results in advance.'],
    redFlags: ['Double vision', 'Significant light sensitivity', 'Eye pain with tearing'],
    prep: ['Prepare myopia degree', 'Bring optometry results', 'Log peak screen time periods'],
    question: 'Blurry near vision or nighttime glare recently?',
  },
  'Digestive Discomfort': {
    recommendedSpecialties: ['Internal Medicine'],
    tips: ['Compare fasting requirements and hospital time first.', 'For follow-up prescription adjustments, prioritize online.', 'Prepare recent diet and sleep changes.'],
    redFlags: ['Black stool', 'Persistent vomiting', 'Severe abdominal pain'],
    prep: ['Log dietary triggers', 'Prepare lab results', 'Avoid overeating before the visit'],
    question: 'Is discomfort more like bloating, acid reflux, or abdominal pain?',
  },
}

let mockSession = null

function clone (value) {
  return JSON.parse(JSON.stringify(value ?? null))
}

function makeId (prefix = 'clinic') {
  return `${prefix}-${Date.now()}-${randomInt(0, 0xFF_FF_FF).toString(16).padStart(6, '0')}`
}

function pick (list = []) {
  return faker.helpers.arrayElement(list)
}

function numberRange (min, max, digits = 1) {
  return Number(faker.number.float({ min, max, fractionDigits: digits }).toFixed(digits))
}

function specialtyKeywords (specialty = '') {
  if (specialty === 'Dermatology') {
    return ['Rash', 'Recurrence', 'Allergen']
  }
  if (specialty === 'Dental') {
    return ['X-ray', 'Bite', 'Night Pain']
  }
  if (specialty === 'Ophthalmology') {
    return ['Optometry', 'Night Glare', 'Eye Fatigue']
  }
  if (specialty === 'ENT') {
    return ['Night Cough', 'Sore Throat', 'Postnasal Drip']
  }
  if (specialty === 'Pediatrics') {
    return ['Pediatric Medication', 'Family Record', 'Follow-up Reminder']
  }
  if (specialty === 'Orthopedics') {
    return ['In-Person Exam', 'Imaging Data', 'Activity Limits']
  }
  return ['Chronic Disease Management', 'Follow-up Efficiency', 'Long-term Tracking']
}

function createDoctor (index = 0) {
  const specialty = pick(specialties)
  const consultModes = modeBias[specialty] || ['Online', 'In-Person']
  const distanceKm = numberRange(0.8, 15.2, 1)
  const fee = faker.number.int({ min: 68, max: 260 })
  const rating = numberRange(4.2, 5, 1)
  const sameDayAvailable = faker.datatype.boolean(0.55)
  const onTimeRate = faker.number.int({ min: 81, max: 99 })
  const responseMinutes = faker.number.int({ min: 6, max: 38 })
  const reviewCount = faker.number.int({ min: 160, max: 1400 })
  const primaryKeyword = pick(specialtyKeywords(specialty))
  const insuranceFriendly = faker.datatype.boolean(0.7)
  return {
    id: `doc-${index + 1}`,
    name: faker.person.fullName(),
    title: pick(titles),
    specialty,
    rating,
    hospital: pick(hospitals),
    languages: faker.helpers.arrayElements(languages, 2),
    fee,
    distanceKm,
    consultModes,
    sameDayAvailable,
    onTimeRate,
    responseMinutes,
    reviewCount,
    insuranceFriendly,
    roomLabel: `${faker.helpers.arrayElement(['Building A', 'Building B', 'Complex C'])}-${faker.number.int({ min: 2, max: 9 })}F`,
    trustSignals: [
      `${reviewCount}+ reviews in the past 6 months`,
      `On-time rate ${onTimeRate}%`,
      sameDayAvailable ? 'Still available today' : 'Recommend booking 1-2 days ahead',
    ],
    strengths: [
      `Explains ${primaryKeyword} clearly`,
      consultModes.includes('Online') ? 'Efficient online follow-ups' : 'Clear in-person exam process',
      fee <= 120 ? 'More affordable' : 'Suitable for complex assessments',
    ],
    prepFocus: [
      `Prepare records related to "${primaryKeyword}"`,
      insuranceFriendly ? 'Can pre-check insurance coverage' : 'Can confirm self-pay items',
      distanceKm > 8 ? 'Allow commute time' : 'Good for quick after-work visits',
    ],
    nextOpenWindow: sameDayAvailable ? `Today ${pick(['14:30', '16:00', '18:20'])}` : `Tomorrow ${pick(['09:10', '10:40', '15:20'])}`,
    bio: `Specializes in building actionable pre-visit assessments around ${primaryKeyword}, with focus on explanation, follow-up planning, and preparation reminders.`,
    riskNote: sameDayAvailable ? 'Currently available, but popular slots sell out fast.' : 'Today is tight; consider locking an alternative slot.',
    fallbackHint: consultModes.includes('Online') ? 'If in-person is full, start with online consultation then do in-person exam.' : 'If preferred doctor is full, switch to same-specialty alternatives.',
  }
}

function createSlotsForDoctor (doctor = {}, mode = 'In-Person') {
  const today = new Date()
  const slotTimes = mode === 'Online' ? ['09:30', '11:00', '14:00', '17:00', '19:30'] : ['08:40', '10:10', '13:40', '15:20', '18:10']
  const slots = []
  for (let day = 0; day < 5; day += 1) {
    const date = new Date(today)
    date.setDate(today.getDate() + day)
    const dateKey = date.toISOString().slice(0, 10)
    const dateLabel = `${date.getMonth() + 1}/${date.getDate()}`
    for (const [index, time] of slotTimes.entries()) {
      const remaining = day === 0 && index < 2
        ? faker.number.int({ min: 0, max: 2 })
        : faker.number.int({ min: 0, max: 6 })
      const waitMinutes = Math.max(6, Math.round((doctor.responseMinutes || 10) + (6 - remaining) * 7 + day * 3))
      const crowdLevel = remaining <= 1 ? 'Crowded' : (remaining <= 3 ? 'Moderate' : 'Available')
      slots.push({
        id: `slot-${doctor.id}-${mode}-${day}-${index}`,
        datetime: `${dateKey} ${time}`,
        dateKey,
        dateLabel,
        time,
        mode,
        remaining,
        waitMinutes,
        crowdLevel,
        heat: remaining <= 1 ? 'hot' : (remaining <= 3 ? 'warm' : 'cool'),
        feeDelta: mode === 'Online' ? -20 : 0,
        travelHint: mode === 'Online'
          ? 'Online consultation, no travel needed'
          : (doctor.distanceKm > 8
              ? `Est. commute ${Math.round(doctor.distanceKm * 4)} min`
              : 'Good option for after-work visit'),
      })
    }
  }
  if (slots.length > 0) {
    const fixSlot = (slot) => {
      slot.remaining = 1
      slot.crowdLevel = 'Moderate'
      slot.heat = 'warm'
    }
    // Ensure the earliest slot (slots[0], lowest datetime) is always available
    // so the "select earliest slot" task is completable via UI interaction.
    if (slots[0].remaining === 0) fixSlot(slots[0])
    // Ensure the latest slot (last slot, highest datetime) is always available
    // so the "select latest slot" task is completable via UI interaction.
    const lastIdx = slots.length - 1
    if (slots[lastIdx].remaining === 0) fixSlot(slots[lastIdx])
    // Ensure the max-capacity slot is available (pick the one with highest remaining;
    // if all are 0 except fixed ones, ensure at least one has remaining > 0)
    let maxRemaining = -1
    let maxIdx = -1
    for (let i = 0; i < slots.length; i++) {
      if (slots[i].remaining > maxRemaining) {
        maxRemaining = slots[i].remaining
        maxIdx = i
      }
    }
    if (maxRemaining === 0 && maxIdx >= 0) fixSlot(slots[maxIdx])
    // Ensure at least one slot is available overall
    if (!slots.some(slot => slot.remaining > 0)) fixSlot(slots[0])
  }
  return slots
}

function buildSessionMeta (doctors = []) {
  const focus = doctors[0]
  const districtLabel = pick(districtLabels)
  const sessionTag = `Triage-${faker.number.int({ min: 1000, max: 9999 })}`
  return {
    sessionTag,
    districtLabel,
    deskHeadline: 'Triage, comparison, and booking are completed in one continuous flow.',
    promiseLine: 'Put symptoms, time, fees, and distance on the same decision table.',
    riskBanner: focus?.sameDayAvailable ? 'Still available today, but popular slots are running out.' : 'Popular doctors are tight today; alternative options are ready.',
    budgetHint: `Typical consultation fee range: ¥${Math.min(...doctors.map(item => item.fee))} - ¥${Math.max(...doctors.map(item => item.fee))}`,
    lastSyncText: `${districtLabel} schedule heatmap updated`,
    preparednessLabel: pick(['Confirm symptom severity first', 'Prioritize comparing time windows', 'Check hospital cost before deciding']),
  }
}

function createSession () {
  const doctors = Array.from({ length: 12 }).map((_, index) => createDoctor(index))
  doctors.sort((a, b) => b.rating - a.rating || a.fee - b.fee)
  return {
    sessionMeta: buildSessionMeta(doctors),
    doctors,
    slotMap: {},
    bookings: [],
    createdAt: new Date().toISOString(),
  }
}

function ensureSession ({ reset = false } = {}) {
  if (reset || !mockSession) {
    mockSession = createSession()
  }
  return mockSession
}

function scoreDoctor (doc, triage = {}) {
  const symptom = triage?.symptom || 'Digestive Discomfort'
  const severity = Number(triage?.severity || 2)
  const mode = triage?.mode || 'In-Person'
  const preferredTime = triage?.preferredTime || 'Any'
  const profile = symptomProfiles[symptom] || symptomProfiles['Digestive Discomfort']
  let score = 40
  if (profile.recommendedSpecialties.includes(doc.specialty)) {
    score += 24
  }
  if (doc.consultModes.includes(mode)) {
    score += 12
  }
  if (doc.sameDayAvailable) {
    score += severity >= 4 ? 12 : 6
  }
  if (doc.distanceKm <= 5) {
    score += mode === 'In-Person' ? 10 : 4
  }
  if (doc.fee <= 120) {
    score += 6
  }
  if (doc.onTimeRate >= 92) {
    score += 5
  }
  if (preferredTime === 'Evening' && doc.sameDayAvailable) {
    score += 4
  }
  score += Math.round((doc.rating - 4) * 10)
  return score
}

function buildDoctorReason (doc, triage = {}) {
  const symptom = triage?.symptom || 'Digestive Discomfort'
  const mode = triage?.mode || 'In-Person'
  const profile = symptomProfiles[symptom] || symptomProfiles['Digestive Discomfort']
  const segments = []
  if (profile.recommendedSpecialties.includes(doc.specialty)) {
    segments.push(`Matches recommended specialty for "${symptom}"`)
  }
  if (doc.consultModes.includes(mode)) {
    segments.push(`${mode} available`)
  }
  if (doc.sameDayAvailable) {
    segments.push('Available today')
  }
  if (doc.distanceKm <= 5) {
    segments.push('Low commute burden')
  }
  return segments.slice(0, 3).join(' · ') || 'Well-balanced overall, good to add for comparison.'
}

function buildTradeoff (doc, triage = {}) {
  const mode = triage?.mode || 'In-Person'
  if (!doc.consultModes.includes(mode)) {
    return `${mode} is not supported, needs to use ${doc.consultModes[0]}.`
  }
  if (doc.fee >= 180) {
    return 'Higher cost, but better for comprehensive assessments.'
  }
  if (doc.distanceKm >= 10) {
    return 'Long distance, good to lock in advance.'
  }
  if (!doc.sameDayAvailable) {
    return 'Strong reputation, but requires next-day or later slot.'
  }
  return 'Well-balanced overall cost, good to lock and decide later.'
}

export async function fetchClinicVisitSession ({ reset = false } = {}) {
  await wait()
  const session = ensureSession({ reset })
  return clone({
    sessionMeta: session.sessionMeta,
    doctors: session.doctors,
    bookings: session.bookings,
  })
}

export function fetchClinicVisitSessionSnapshot () {
  return clone(ensureSession())
}

export function restoreClinicVisitMockSession (snapshot) {
  mockSession = clone(snapshot) || createSession()
  return clone(mockSession)
}

export function resetClinicVisitMockSession () {
  mockSession = null
}

export async function fetchDoctors () {
  await wait()
  return clone(ensureSession().doctors)
}

export async function fetchDoctorDetail (id) {
  await wait()
  const doctor = ensureSession().doctors.find(item => item.id === id)
  if (!doctor) {
    return null
  }
  return clone(doctor)
}

export async function fetchSlots (doctorId, mode = 'In-Person') {
  await wait()
  const session = ensureSession()
  const doctor = session.doctors.find(item => item.id === doctorId)
  if (!doctor) {
    return []
  }
  const key = `${doctorId}-${mode}`
  if (!session.slotMap[key]) {
    session.slotMap[key] = createSlotsForDoctor(doctor, mode)
  }
  return clone(session.slotMap[key])
}

export async function fetchTriageAdvice (triage) {
  await wait()
  const session = ensureSession()
  const symptom = triage?.symptom || 'Digestive Discomfort'
  const severity = Number(triage?.severity || 1)
  const mode = triage?.mode || 'In-Person'
  const preferredTime = triage?.preferredTime || 'Any'

  // Use LLM to analyze custom symptoms
  const llmAnalysis = analyzeSymptom(symptom)
  const recommendedSpecialties = llmAnalysis.recommendedSpecialties
  const profile = symptomProfiles[symptom] || null

  // If built-in symptom has preset data, use it; otherwise use LLM-generated general tips
  const tips = profile?.tips || ['Compare same-day availability first, then distance.', 'Bringing recent medication and symptom records improves consultation efficiency.']
  const redFlags = profile?.redFlags || ['Symptoms getting worse', 'New symptoms appearing', 'Regular medication not working']
  const prep = profile?.prep || ['Bring temperature log', 'Record symptom changes', 'Prepare recent medication list']
  const question = profile?.question || 'How long have the symptoms been present? Any obvious triggers?'

  // Recommend doctors based on LLM analysis results
  const recommendation = recommendDoctors(symptom, session.doctors)
  const topDoctors = recommendation.doctors.slice(0, 3)

  return {
    symptom,
    severity,
    mode,
    preferredTime,
    urgency: severity >= 4 ? 'Recommend handling today' : (severity === 3 ? 'Book within 48 hours' : 'Regular booking'),
    summaryLine: `First see ${recommendedSpecialties.join(' / ')}, then compare ${mode === 'In-Person' ? 'distance, fees, and availability' : 'response speed, fees, and follow-up convenience'}.`,
    tips,
    redFlags,
    prep,
    questionPrompt: question,
    recommendedSpecialties,
    doctorIds: topDoctors.map(item => item.id),
    reasons: Object.fromEntries(topDoctors.map(doc => [doc.id, `Matches recommended specialty for "${symptom}" · ${mode === 'In-Person' ? 'In-person available' : 'Fast online response'}`])),
    tradeoffs: Object.fromEntries(topDoctors.map(doc => [doc.id, doc.fee > 120 ? 'Higher cost but more experienced' : 'Affordable with more available slots'])),
    nextSteps: [
      'Lock 1 primary recommendation and 1 backup to avoid popular slots being taken.',
      'View fees, distance, and consultation mode together, not just ratings.',
      severity >= 4 ? 'If red flag symptoms appear, skip comparison and prioritize earliest available.' : 'If today\'s slots are tight, hold a next-day slot first.',
    ],
    failurePlan: [
      'When primary doctor is fully booked, automatically switch to same-specialty alternatives.',
      'When in-person slots conflict, check if online consultation can cover initial needs.',
      'If still uncertain, return to timeline to add symptom info then compare.',
    ],
  }
}

export async function createBooking (payload) {
  await wait(260, 420)
  const session = ensureSession()
  const doctor = session.doctors.find(item => item.id === payload.doctorId)
  const slot = Object.values(session.slotMap)
    .flat()
    .find(item => item.id === payload.slotId)
  const booking = {
    bookingId: `bk_${Date.now()}`,
    status: 'confirmed',
    createdAt: new Date().toISOString(),
    doctorId: payload.doctorId,
    slotId: payload.slotId,
    triage: clone(payload.triage),
    reminderEnabled: !!payload.reminderEnabled,
    detail: clone(payload),
    doctorDigest: doctor
      ? {
          name: doctor.name,
          specialty: doctor.specialty,
          hospital: doctor.hospital,
          fee: doctor.fee,
          distanceKm: doctor.distanceKm,
        }
      : null,
    slotDigest: slot
      ? {
          datetime: slot.datetime,
          mode: slot.mode,
          waitMinutes: slot.waitMinutes,
          remaining: slot.remaining,
        }
      : null,
    changePolicy: 'Free reschedule up to 12 hours before visit; manual confirmation required after.',
    prepChecklist: [
      'Confirm patient info and contact number',
      'Bring past medical records/imaging/lab results',
      payload.reminderEnabled ? 'Arrival reminder enabled, no need to set again' : 'If you need a reminder, please enable it on the management page',
    ],
    nextActions: ['Check schedule and hospital arrival tips', 'Reschedule to a less crowded slot if needed', 'Complete pre-visit material prep'],
  }
  session.bookings = [booking, ...session.bookings].slice(0, 8)
  return clone(booking)
}

export async function fetchBooking (bookingId) {
  await wait()
  const session = ensureSession()
  return clone(session.bookings.find(item => item.bookingId === bookingId) || null)
}

export async function rescheduleBooking (bookingId, slotId) {
  await wait()
  const session = ensureSession()
  const booking = session.bookings.find(item => item.bookingId === bookingId)
  const slot = Object.values(session.slotMap)
    .flat()
    .find(item => item.id === slotId)
  if (!booking || !slot) {
    return null
  }
  booking.slotId = slotId
  booking.status = 'rescheduled'
  booking.slotDigest = {
    datetime: slot.datetime,
    mode: slot.mode,
    waitMinutes: slot.waitMinutes,
    remaining: slot.remaining,
  }
  return clone(booking)
}

export async function cancelBooking (bookingId) {
  await wait()
  const session = ensureSession()
  const booking = session.bookings.find(item => item.bookingId === bookingId)
  if (!booking) {
    return null
  }
  booking.status = 'cancelled'
  return clone(booking)
}

export const clinicMeta = { specialties, titles }
