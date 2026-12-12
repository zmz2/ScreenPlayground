import { createSessionRng, pickByRng, randomInt } from '@/shared/utils/sessionRandom'

const sessionRng = createSessionRng()
let cachedHabits = null

const groups = ['Health', 'Learning', 'Focus', 'Lifestyle', 'Exercise', 'Meditation', 'Social']
const habits = [
  'Morning Stretch', 'Read for 30 Minutes', 'Drink 8 Glasses of Water', '10-Minute Review', 'Code Practice',
  '5km Morning Run', '15-Minute Meditation', 'Write 500 Words', 'Learn 20 Words', 'Listen to Podcast',
  '30-Minute Yoga', 'Eat Fruits', 'Sleep Before 11 PM', 'Tidy Room', 'Learn English',
  'Practice Handwriting 20 Min', 'Drink 2L Water', 'Walk 10,000 Steps', '50 Squats', '30 Push-ups',
  'Journal Writing', 'Take a Walk', 'Deep Breathing', 'Review Daily Goals', 'Learn New Skill',
  'Call a Friend', 'Organize Workspace', 'Drink Green Tea', 'Stretch Before Bed', 'Track Expenses',
]
const times = ['Morning', 'Afternoon', 'Evening', 'All Day']

function wait (ms) {
  return new Promise(resolve => setTimeout(resolve, ms))
}

async function withLatency (payload) {
  const delay = 200 + randomInt(0, 200, sessionRng)
  await wait(delay)
  return payload
}

function makeId (prefix = 'habit') {
  return `${prefix}-${Date.now()}-${randomInt(0, 65_535, sessionRng).toString(16).slice(2)}`
}

function getLocalDateStr (date = new Date()) {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function buildHabits () {
  const count = randomInt(5, 8, sessionRng)
  const shuffledHabits = [...habits].sort(() => sessionRng() - 0.5)
  const usedHabits = shuffledHabits.slice(0, count)
  const shuffledGroups = [...groups].sort(() => sessionRng() - 0.5)
  const shuffledTimes = [...times].sort(() => sessionRng() - 0.5)

  const today = new Date()
  const data = usedHabits.map((name, index) => {
    const streak = randomInt(0, 14, sessionRng)
    const checkinHistory = []
    if (streak > 0) {
      for (let i = 0; i < streak; i++) {
        const date = new Date(today)
        date.setDate(date.getDate() - i)
        checkinHistory.push(getLocalDateStr(date))
      }
    }
    const doneToday = checkinHistory.includes(getLocalDateStr(today))

    return {
      id: makeId(),
      name,
      target: randomInt(2, 6, sessionRng),
      streak,
      doneToday,
      checkinHistory,
      note: 'Keep the rhythm, check in consistently',
      lastCompletedAt: null,
      time: shuffledTimes[index % shuffledTimes.length],
      snoozed: false,
      group: shuffledGroups[index % shuffledGroups.length],
      type: 'positive',
      misses: randomInt(0, 3, sessionRng),
    }
  })
  return data
}

export async function fetchHabits () {
  if (!cachedHabits) {
    cachedHabits = buildHabits()
  }
  return withLatency({ habits: cachedHabits.map(h => ({ ...h })) })
}

export async function createHabit (payload = {}) {
  const name = String(payload.name || '').trim()
  if (!name) {
    throw new Error('missing-name')
  }
  return withLatency({
    id: makeId(),
    name,
    target: Math.max(1, Number(payload.target || 3)),
    streak: 0,
    doneToday: false,
    checkinHistory: [],
    note: payload.note || '',
    lastCompletedAt: null,
    time: payload.time || 'All Day',
    snoozed: false,
    group: payload.group || 'Lifestyle',
    type: payload.type || 'positive',
    misses: 0,
  })
}
