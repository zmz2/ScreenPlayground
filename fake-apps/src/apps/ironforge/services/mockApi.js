import { createSessionRng, pickByRng, randomInt } from '@/shared/utils/sessionRandom'

const sessionRng = createSessionRng()

const seedWorkouts = [
  {
    id: 'deadlift',
    name: 'Deadlift',
    targetSets: 5,
    targetReps: 5,
    defaultWeight: 120,
    todaySets: 0,
    personalBest: 185,
    restDurationSec: 120,
    history: [
      { date: '2026-02-23', topWeight: 170, totalSets: 5 },
      { date: '2026-02-24', topWeight: 172.5, totalSets: 5 },
      { date: '2026-02-25', topWeight: 175, totalSets: 5 },
      { date: '2026-02-26', topWeight: 177.5, totalSets: 4 },
      { date: '2026-02-27', topWeight: 180, totalSets: 5 },
      { date: '2026-02-28', topWeight: 182.5, totalSets: 5 },
    ],
  },
  {
    id: 'squat',
    name: 'Squat',
    targetSets: 4,
    targetReps: 8,
    defaultWeight: 95,
    todaySets: 0,
    personalBest: 150,
    restDurationSec: 90,
    history: [
      { date: '2026-02-23', topWeight: 135, totalSets: 4 },
      { date: '2026-02-24', topWeight: 137.5, totalSets: 4 },
      { date: '2026-02-25', topWeight: 140, totalSets: 4 },
      { date: '2026-02-26', topWeight: 140, totalSets: 3 },
      { date: '2026-02-27', topWeight: 142.5, totalSets: 4 },
      { date: '2026-02-28', topWeight: 145, totalSets: 4 },
    ],
  },
  {
    id: 'bench',
    name: 'Bench Press',
    targetSets: 5,
    targetReps: 6,
    defaultWeight: 80,
    todaySets: 0,
    personalBest: 122.5,
    restDurationSec: 90,
    history: [
      { date: '2026-02-23', topWeight: 105, totalSets: 5 },
      { date: '2026-02-24', topWeight: 107.5, totalSets: 5 },
      { date: '2026-02-25', topWeight: 110, totalSets: 4 },
      { date: '2026-02-26', topWeight: 112.5, totalSets: 5 },
      { date: '2026-02-27', topWeight: 115, totalSets: 5 },
      { date: '2026-02-28', topWeight: 117.5, totalSets: 5 },
    ],
  },
]

const batchPrefixes = ['Heat Cycle', 'Strength Cycle', 'Sprint Cycle', 'Review Cycle', 'Calibration Cycle', 'Main Phase']
const batchSuffixes = ['Crimson Iron', 'Obsidian', 'Cobalt', 'Copper Engraved', 'Forge Fire', 'Resonance']

let cachedSession = null

function wait (ms = 120) {
  return new Promise(resolve => setTimeout(resolve, ms))
}

function cloneWorkouts (list = []) {
  return list.map(item => ({
    ...item,
    history: Array.isArray(item.history) ? item.history.map(row => ({ ...row })) : [],
  }))
}

function cloneSession (session = null) {
  if (!session) {
    return null
  }
  return {
    sessionTag: session.sessionTag,
    workouts: cloneWorkouts(session.workouts),
  }
}

function formatDay (date = new Date()) {
  return date.toISOString().slice(0, 10)
}

function makeSessionTag (rng) {
  const prefix = pickByRng(batchPrefixes, rng)
  const suffix = pickByRng(batchSuffixes, rng)
  const serial = randomInt(11, 99, rng)
  return `${prefix}-${suffix}-${serial}`
}

function buildInitialWorkouts (rng) {
  const today = new Date()
  return cloneWorkouts(seedWorkouts).map((workout, index) => {
    const personalBest = Math.max(
      workout.defaultWeight + 20,
      workout.personalBest + randomInt(-7, 12, rng),
    )
    const defaultWeight = Math.max(20, workout.defaultWeight + randomInt(-10, 10, rng))
    const history = Array.from({ length: 6 }, (_, rowIndex) => {
      const date = new Date(today)
      date.setDate(today.getDate() - (rowIndex + 1))
      return {
        date: formatDay(date),
        topWeight: Math.max(
          defaultWeight - 15,
          defaultWeight + rowIndex * randomInt(2, 6, rng) + randomInt(-4, 5, rng),
        ),
        totalSets: Math.max(3, workout.targetSets + randomInt(-1, 1, rng)),
      }
    }).reverse()

    return {
      ...workout,
      targetSets: Math.max(3, workout.targetSets + randomInt(-1, 1, rng)),
      targetReps: Math.max(4, workout.targetReps + randomInt(-1, 2, rng)),
      defaultWeight,
      todaySets: index === 0 ? randomInt(0, 2, rng) : randomInt(0, 1, rng),
      personalBest,
      history,
    }
  })
}

function buildSession () {
  const rng = createSessionRng()
  return {
    sessionTag: makeSessionTag(rng),
    workouts: buildInitialWorkouts(rng),
  }
}

function getSession () {
  if (!cachedSession) {
    cachedSession = buildSession()
  }
  return cloneSession(cachedSession)
}

export function resetIronforgeMockSession () {
  cachedSession = null
}

export async function fetchWorkoutPlans () {
  await wait(140)
  return getSession()
}

export async function updateWorkoutConfig (workoutId, config) {
  await wait(200, 400)
  const session = getSession()
  const workout = session.workouts.find(w => w.id === workoutId)
  if (!workout) {
    throw new Error('Workout not found')
  }
  Object.assign(workout, config)
  cachedSession = session
  return { status: 'ok', workout }
}

export async function addNewWorkout (workoutData) {
  await wait(200, 400)
  const session = getSession()
  const id = `custom-${Date.now()}-${randomInt(100_000, 999_999, sessionRng)}`
  const newWorkout = {
    id,
    name: workoutData?.name || 'New Project',
    targetSets: Number(workoutData?.targetSets || 5),
    targetReps: Number(workoutData?.targetReps || 5),
    defaultWeight: Number(workoutData?.defaultWeight || 60),
    todaySets: 0,
    personalBest: Number(workoutData?.personalBest || workoutData?.defaultWeight || 80),
    lastLoggedWeight: Number(workoutData?.defaultWeight || 60),
    restDurationSec: Number(workoutData?.restDurationSec || 90),
    history: [],
  }
  session.workouts.push(newWorkout)
  cachedSession = session
  return newWorkout
}

export async function persistWorkoutSnapshot (workouts = []) {
  await wait(60)
  if (!cachedSession) {
    cachedSession = buildSession()
  }
  cachedSession.workouts = cloneWorkouts(workouts)
  return { ok: true }
}

// ===== Training Templates =====
const seedTemplates = [
  {
    id: 'push-day',
    name: 'Push Day',
    category: 'push-pull-legs',
    description: 'Chest, shoulders, and triceps compound training',
    duration: 60,
    exercises: [
      { id: 'bench-press', name: 'Barbell Bench Press', sets: 5, reps: '5', rest: 120, note: 'Main movement' },
      { id: 'ohp', name: 'Overhead Press', sets: 4, reps: '6-8', rest: 90, note: '' },
      { id: 'incline-db', name: 'Incline Dumbbell Press', sets: 3, reps: '8-10', rest: 90, note: '' },
      { id: 'lateral-raise', name: 'Lateral Raise', sets: 3, reps: '12-15', rest: 60, note: 'Light weight control' },
      { id: 'tricep-pushdown', name: 'Tricep Pushdown', sets: 3, reps: '10-12', rest: 60, note: '' },
    ],
  },
  {
    id: 'pull-day',
    name: 'Pull Day',
    category: 'push-pull-legs',
    description: 'Back and biceps compound training',
    duration: 60,
    exercises: [
      { id: 'deadlift', name: 'Deadlift', sets: 5, reps: '5', rest: 120, note: 'Main movement' },
      { id: 'barbell-row', name: 'Barbell Row', sets: 4, reps: '6-8', rest: 90, note: '' },
      { id: 'pull-up', name: 'Pull-up', sets: 4, reps: '6-10', rest: 90, note: '' },
      { id: 'face-pull', name: 'Face Pull', sets: 3, reps: '12-15', rest: 60, note: 'Rear delt warmup' },
      { id: 'barbell-curl', name: 'Barbell Curl', sets: 3, reps: '10-12', rest: 60, note: '' },
    ],
  },
  {
    id: 'leg-day',
    name: 'Leg Day',
    category: 'push-pull-legs',
    description: 'Quadriceps, hamstrings, and calves',
    duration: 70,
    exercises: [
      { id: 'squat', name: 'Barbell Squat', sets: 5, reps: '5', rest: 120, note: 'Main movement' },
      { id: 'rdl', name: 'Romanian Deadlift', sets: 4, reps: '8', rest: 90, note: '' },
      { id: 'leg-press', name: 'Leg Press', sets: 3, reps: '10-12', rest: 90, note: '' },
      { id: 'leg-curl', name: 'Leg Curl', sets: 3, reps: '10-12', rest: 60, note: '' },
      { id: 'calf-raise', name: 'Calf Raise', sets: 4, reps: '15-20', rest: 45, note: '' },
    ],
  },
  {
    id: 'full-body-a',
    name: 'Full Body A',
    category: 'full-body',
    description: 'Three big lifts compound full body training',
    duration: 55,
    exercises: [
      { id: 'squat', name: 'Barbell Squat', sets: 4, reps: '6', rest: 120, note: '' },
      { id: 'bench-press', name: 'Barbell Bench Press', sets: 4, reps: '6', rest: 120, note: '' },
      { id: 'barbell-row', name: 'Barbell Row', sets: 4, reps: '8', rest: 90, note: '' },
      { id: 'lateral-raise', name: 'Lateral Raise', sets: 3, reps: '12', rest: 60, note: '' },
      { id: 'plank', name: 'Plank', sets: 3, reps: '30-60s', rest: 45, note: 'Core' },
    ],
  },
  {
    id: 'full-body-b',
    name: 'Full Body B',
    category: 'full-body',
    description: 'Full body variation training',
    duration: 55,
    exercises: [
      { id: 'deadlift', name: 'Deadlift', sets: 3, reps: '5', rest: 120, note: '' },
      { id: 'ohp', name: 'Overhead Press', sets: 4, reps: '6', rest: 90, note: '' },
      { id: 'pull-up', name: 'Pull-up', sets: 4, reps: '6-10', rest: 90, note: '' },
      { id: 'db-lunge', name: 'Dumbbell Lunge', sets: 3, reps: '10/side', rest: 90, note: '' },
      { id: 'face-pull', name: 'Face Pull', sets: 3, reps: '12', rest: 60, note: 'Rear delt warmup' },
    ],
  },
  {
    id: 'upper-body',
    name: 'Upper Body',
    category: 'upper-lower',
    description: 'Upper body comprehensive training',
    duration: 65,
    exercises: [
      { id: 'bench-press', name: 'Barbell Bench Press', sets: 4, reps: '6', rest: 120, note: '' },
      { id: 'barbell-row', name: 'Barbell Row', sets: 4, reps: '6', rest: 120, note: '' },
      { id: 'ohp', name: 'Overhead Press', sets: 3, reps: '8', rest: 90, note: '' },
      { id: 'pull-up', name: 'Pull-up', sets: 3, reps: '8-10', rest: 90, note: '' },
      { id: 'db-curl', name: 'Dumbbell Curl', sets: 3, reps: '10', rest: 60, note: '' },
      { id: 'tricep-pushdown', name: 'Tricep Pushdown', sets: 3, reps: '10', rest: 60, note: '' },
    ],
  },
  {
    id: 'lower-body',
    name: 'Lower Body',
    category: 'upper-lower',
    description: 'Lower body comprehensive training',
    duration: 60,
    exercises: [
      { id: 'squat', name: 'Barbell Squat', sets: 4, reps: '6', rest: 120, note: '' },
      { id: 'rdl', name: 'Romanian Deadlift', sets: 4, reps: '8', rest: 90, note: '' },
      { id: 'leg-press', name: 'Leg Press', sets: 3, reps: '10', rest: 90, note: '' },
      { id: 'leg-curl', name: 'Leg Curl', sets: 3, reps: '10', rest: 60, note: '' },
      { id: 'calf-raise', name: 'Calf Raise', sets: 4, reps: '15', rest: 45, note: '' },
      { id: 'plank', name: 'Plank', sets: 3, reps: '45s', rest: 45, note: 'Core' },
    ],
  },
]

export async function fetchTemplates () {
  await wait(100)
  return {
    templates: seedTemplates.map(t => ({ ...t, exercises: t.exercises.map(e => ({ ...e })) })),
  }
}

export async function applyTemplate (templateId = '') {
  await wait(80)
  const template = seedTemplates.find(t => t.id === templateId)
  if (!template) {
    return { ok: false, error: 'Template not found' }
  }
  return { ok: true, template: { ...template, exercises: template.exercises.map(e => ({ ...e })) } }
}

// ===== 1RM Calculator =====
export function calcOneRepMax (weight, reps, formula = 'epley') {
  const w = Number(weight)
  const r = Number(reps)
  if (w <= 0 || r <= 0) {
    return 0
  }
  if (r === 1) {
    return w
  }
  let result = 0
  switch (formula) {
    case 'brzycki': {
      result = w * (36 / (37 - r))
      break
    }
    case 'lander': {
      result = (100 * w) / (101.3 - 2.671_23 * r)
      break
    }
    case 'mayhew': {
      result = (100 * w) / (52.2 + 41.9 * Math.exp(-0.055 * r))
      break
    }
    case 'epley':
    default: {
      result = w * (1 + r / 30)
      break
    }
  }
  return Math.round(result * 10) / 10
}

export async function calculate1RM (weight, reps, formula = 'epley') {
  await wait(50)
  const oneRM = calcOneRepMax(weight, reps, formula)
  const percentages = [95, 90, 85, 80, 75, 70, 65, 60, 55, 50].map(pct => ({
    percentage: pct,
    weight: Math.round(oneRM * pct / 100 * 10) / 10,
    label: `${pct}%`,
  }))
  return { oneRM, percentages, formula }
}

// ===== Training Calendar =====
export async function fetchCalendarData (year, month) {
  await wait(100)
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const workoutDays = []
  const rng = createSessionRng()
  for (let day = 1; day <= daysInMonth; day++) {
    if (randomInt(0, 10, rng) > 4) {
      workoutDays.push({
        date: `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
        volume: randomInt(2000, 8000, rng),
        sets: randomInt(8, 25, rng),
        duration: randomInt(30, 90, rng),
        exercises: randomInt(3, 7, rng),
        intensity: pickByRng(['Low', 'Medium', 'High', 'Very High'], rng),
      })
    }
  }
  return { year, month, workoutDays, totalDays: daysInMonth }
}

// ===== Body Data Tracking =====
const seedBodyData = {
  records: [
    { date: '2026-02-23', weight: 75.5, bodyFat: 15.2, chest: 100, waist: 82, hip: 98, arm: 36, thigh: 56, calf: 38, note: '' },
    { date: '2026-02-28', weight: 75.8, bodyFat: 15, chest: 100.5, waist: 81.5, hip: 98, arm: 36.5, thigh: 56.5, calf: 38, note: 'Feeling good' },
    { date: '2026-03-05', weight: 76, bodyFat: 14.8, chest: 101, waist: 81, hip: 98.5, arm: 36.5, thigh: 57, calf: 38.5, note: '' },
    { date: '2026-03-10', weight: 76.2, bodyFat: 14.5, chest: 101, waist: 80.5, hip: 98.5, arm: 37, thigh: 57, calf: 38.5, note: 'Weight increased' },
    { date: '2026-03-15', weight: 76.5, bodyFat: 14.2, chest: 101.5, waist: 80, hip: 99, arm: 37, thigh: 57.5, calf: 39, note: '' },
    { date: '2026-03-20', weight: 76.8, bodyFat: 14, chest: 102, waist: 79.5, hip: 99, arm: 37.5, thigh: 57.5, calf: 39, note: 'Keep pushing' },
    { date: '2026-03-25', weight: 77, bodyFat: 13.8, chest: 102, waist: 79, hip: 99.5, arm: 37.5, thigh: 58, calf: 39, note: '' },
    { date: '2026-04-01', weight: 77.2, bodyFat: 13.5, chest: 102.5, waist: 78.5, hip: 99.5, arm: 38, thigh: 58, calf: 39.5, note: 'Strength growing' },
    { date: '2026-04-10', weight: 77.5, bodyFat: 13.2, chest: 103, waist: 78, hip: 100, arm: 38, thigh: 58.5, calf: 39.5, note: '' },
    { date: '2026-04-20', weight: 77.8, bodyFat: 13, chest: 103, waist: 77.5, hip: 100, arm: 38.5, thigh: 59, calf: 40, note: 'Continuous progress' },
  ],
  goals: { targetWeight: 80, targetBodyFat: 12, targetChest: 105, targetWaist: 75 },
  unit: 'metric',
}

export async function fetchBodyData () {
  await wait(120)
  return {
    records: seedBodyData.records.map(r => ({ ...r })),
    goals: { ...seedBodyData.goals },
    unit: seedBodyData.unit,
  }
}

export async function saveBodyRecord (record = {}) {
  await wait(80)
  const newRecord = {
    id: `body-${Date.now()}-${randomInt(0x10_00, 0xFF_FF, sessionRng).toString(16)}`,
    date: record.date || formatDay(),
    weight: Number(record.weight) || 0,
    bodyFat: Number(record.bodyFat) || 0,
    chest: Number(record.chest) || 0,
    waist: Number(record.waist) || 0,
    hip: Number(record.hip) || 0,
    arm: Number(record.arm) || 0,
    thigh: Number(record.thigh) || 0,
    calf: Number(record.calf) || 0,
    note: String(record.note || ''),
  }
  return { ok: true, record: newRecord }
}

export async function updateBodyGoals (goals = {}) {
  await wait(60)
  return { ok: true, goals: { ...seedBodyData.goals, ...goals } }
}

// ===== Personal Records =====
const seedPRs = [
  { exerciseId: 'deadlift', exerciseName: 'Deadlift', oneRM: 210, weight: 185, reps: 5, date: '2026-03-15', note: '5 reps easily' },
  { exerciseId: 'squat', exerciseName: 'Squat', oneRM: 175, weight: 150, reps: 5, date: '2026-03-20', note: '' },
  { exerciseId: 'bench', exerciseName: 'Bench Press', oneRM: 140, weight: 122.5, reps: 5, date: '2026-03-10', note: 'New PR!' },
  { exerciseId: 'ohp', exerciseName: 'Overhead Press', oneRM: 82, weight: 70, reps: 5, date: '2026-02-28', note: '' },
  { exerciseId: 'barbell-row', exerciseName: 'Barbell Row', oneRM: 120, weight: 100, reps: 5, date: '2026-03-05', note: '' },
  { exerciseId: 'pull-up', exerciseName: 'Pull-up', oneRM: 0, weight: 0, reps: 15, date: '2026-04-01', note: 'Bodyweight +10kg', isBodyweight: true },
]

export async function fetchPersonalRecords () {
  await wait(100)
  return { records: seedPRs.map(r => ({ ...r })) }
}

export async function updatePR (record = {}) {
  await wait(80)
  const updated = {
    exerciseId: record.exerciseId || '',
    exerciseName: record.exerciseName || '',
    oneRM: Number(record.oneRM) || 0,
    weight: Number(record.weight) || 0,
    reps: Number(record.reps) || 0,
    date: record.date || formatDay(),
    note: String(record.note || ''),
    isBodyweight: !!record.isBodyweight,
  }
  return { ok: true, record: updated }
}

// ===== Community / Social =====
const seedPosts = [
  {
    id: 'post-1',
    userId: 'user-1',
    userName: 'Forge Master Wang',
    userAvatar: '🔥',
    content: 'Deadlift 180kg 5x5 today, getting closer to 200kg! 💪',
    images: [],
    workoutId: 'deadlift',
    workoutName: 'Deadlift',
    weight: 180,
    sets: 5,
    reps: 5,
    timestamp: Date.now() - 3_600_000,
    likes: 24,
    comments: [
      { id: 'c1', userId: 'user-2', userName: 'Lifting Li', content: 'So strong! I\'m still struggling at 140', timestamp: Date.now() - 1_800_000 },
      { id: 'c2', userId: 'user-3', userName: 'Fitness Pro', content: 'Keep going, 200kg is within reach', timestamp: Date.now() - 900_000 },
    ],
    liked: false,
  },
  {
    id: 'post-2',
    userId: 'user-2',
    userName: 'Lifting Li',
    userAvatar: '💪',
    content: 'Finally broke 100kg on bench press! Thanks for the encouragement everyone',
    images: [],
    workoutId: 'bench',
    workoutName: 'Bench Press',
    weight: 100,
    sets: 3,
    reps: 5,
    timestamp: Date.now() - 7_200_000,
    likes: 18,
    comments: [
      { id: 'c3', userId: 'user-1', userName: 'Forge Master Wang', content: 'Congratulations!', timestamp: Date.now() - 3_600_000 },
    ],
    liked: true,
  },
  {
    id: 'post-3',
    userId: 'user-3',
    userName: 'Fitness Pro',
    userAvatar: '🏋️',
    content: 'Squat 160kg for sets, feeling good today, will try 165 next week',
    images: [],
    workoutId: 'squat',
    workoutName: 'Squat',
    weight: 160,
    sets: 4,
    reps: 6,
    timestamp: Date.now() - 14_400_000,
    likes: 32,
    comments: [],
    liked: false,
  },
]

const seedFriends = [
  { id: 'user-1', userName: 'Forge Master Wang', avatar: '🔥', trainingDays: 128, following: true, followers: 45 },
  { id: 'user-2', userName: 'Lifting Li', avatar: '💪', trainingDays: 86, following: true, followers: 32 },
  { id: 'user-3', userName: 'Fitness Pro', avatar: '🏋️', trainingDays: 256, following: false, followers: 120 },
  { id: 'user-4', userName: 'Squat Enthusiast', avatar: '🦵', trainingDays: 64, following: false, followers: 18 },
  { id: 'user-5', userName: 'Bench Press Fanatic', avatar: '🏆', trainingDays: 190, following: true, followers: 78 },
]

export async function fetchCommunityPosts (page = 1, limit = 10) {
  await wait(150)
  return {
    posts: seedPosts.map(p => ({ ...p, comments: [...p.comments] })),
    hasMore: false,
    total: seedPosts.length,
  }
}

export async function createPost (data = {}) {
  await wait(100)
  const newPost = {
    id: `post-${Date.now()}`,
    userId: 'current-user',
    userName: 'Me',
    userAvatar: '🔨',
    content: String(data.content || ''),
    images: [],
    workoutId: data.workoutId || '',
    workoutName: data.workoutName || '',
    weight: Number(data.weight) || 0,
    sets: Number(data.sets) || 0,
    reps: Number(data.reps) || 0,
    timestamp: Date.now(),
    likes: 0,
    comments: [],
    liked: false,
  }
  return { ok: true, post: newPost }
}

export async function toggleLikePost (postId = '') {
  await wait(60)
  const post = seedPosts.find(p => p.id === postId)
  if (!post) {
    return { ok: false }
  }
  post.liked = !post.liked
  post.likes += post.liked ? 1 : -1
  return { ok: true, liked: post.liked, likes: post.likes }
}

export async function addComment (postId = '', content = '') {
  await wait(80)
  const post = seedPosts.find(p => p.id === postId)
  if (!post) {
    return { ok: false }
  }
  const comment = {
    id: `c-${Date.now()}`,
    userId: 'current-user',
    userName: 'Me',
    content,
    timestamp: Date.now(),
  }
  post.comments.push(comment)
  return { ok: true, comment }
}

export async function fetchFriends () {
  await wait(100)
  return { friends: seedFriends.map(f => ({ ...f })) }
}

export async function toggleFollow (userId = '') {
  await wait(60)
  const friend = seedFriends.find(f => f.id === userId)
  if (!friend) {
    return { ok: false }
  }
  friend.following = !friend.following
  friend.followers += friend.following ? 1 : -1
  return { ok: true, following: friend.following, followers: friend.followers }
}

// ===== Enhanced Stats =====
export async function fetchWeeklyStats (weeks = 4) {
  await wait(120)
  const today = new Date()
  const weeklyData = []
  const rng = createSessionRng()
  for (let w = weeks - 1; w >= 0; w--) {
    const weekStart = new Date(today)
    weekStart.setDate(today.getDate() - w * 7)
    const weekLabel = `${weekStart.getMonth() + 1}/${weekStart.getDate()}`
    weeklyData.push({
      week: weekLabel,
      sessions: randomInt(2, 5, rng),
      volume: randomInt(12_000, 35_000, rng),
      sets: randomInt(40, 100, rng),
      reps: randomInt(200, 500, rng),
      duration: randomInt(120, 350, rng),
      personalRecords: randomInt(0, 2, rng),
    })
  }
  return { weeklyData }
}

export async function fetchExerciseStats (exerciseId = '') {
  await wait(100)
  const rng = createSessionRng()
  const history = Array.from({ length: 12 }, (_, i) => {
    const date = new Date()
    date.setDate(date.getDate() - (11 - i) * 3)
    return {
      date: formatDay(date),
      weight: 100 + i * 2 + randomInt(-3, 5, rng),
      sets: randomInt(3, 6, rng),
      reps: randomInt(4, 8, rng),
      volume: 0,
    }
  }).map(h => ({ ...h, volume: h.weight * h.sets * h.reps }))
  return { exerciseId, history }
}
