import { defineStore } from 'pinia'
import { eventBus } from '@/shared/controller'
import { createSessionRng, pickByRng, randomInt, shuffleByRng } from '@/shared/utils/sessionRandom'

const sessionRng = createSessionRng()
const CATEGORIES = ['Traffic Signs', 'Traffic Regulations', 'Safety Knowledge', 'Emergency Handling', 'Traffic Police Gestures', 'Light Usage']
const LETTERS = ['A', 'B', 'C', 'D']

const signBank = [
  { name: 'No Parking', meaning: 'All vehicles prohibited from stopping temporarily or permanently' },
  { name: 'No Horn', meaning: 'Vehicles prohibited from honking in this section' },
  { name: 'Speed Limit 30', meaning: 'Maximum speed limit is 30km/h in this section' },
  { name: 'Speed Limit 40', meaning: 'Maximum speed limit is 40km/h in this section' },
  { name: 'Yield', meaning: 'Slow down and yield to oncoming traffic' },
  { name: 'Stop', meaning: 'Vehicles must stop and confirm safety before proceeding' },
  { name: 'Slow Down and Yield', meaning: 'Vehicles should slow down, observe and yield before passing' },
  { name: 'Roundabout', meaning: 'Approaching a roundabout, follow roundabout rules' },
  { name: 'Go Straight', meaning: 'This lane/direction only allows straight-through traffic' },
  { name: 'Turn Left', meaning: 'This direction allows left turns' },
  { name: 'Turn Right', meaning: 'This direction allows right turns' },
  { name: 'Pedestrian Crossing', meaning: 'Pedestrian crossing ahead, yield to pedestrians' },
  { name: 'Children Crossing', meaning: 'Children may be present, slow down with caution' },
  { name: 'Construction Zone', meaning: 'Construction ahead, slow down and follow instructions' },
  { name: 'Accident-Prone Area', meaning: 'Higher accident risk in this section, drive with caution' },
]

const gestureBank = [
  { diagram: 'Officer\'s left arm extended horizontally, right arm hanging naturally', meaning: 'Stop Signal' },
  { diagram: 'Officer\'s right arm extended horizontally, left arm hanging naturally', meaning: 'Stop Signal' },
  { diagram: 'Officer\'s both arms extended horizontally, palms facing forward', meaning: 'Go Straight Signal' },
  { diagram: 'Officer\'s left arm extended forward, right arm bent', meaning: 'Left Turn Waiting Signal' },
  { diagram: 'Officer\'s right arm extended forward, left arm bent', meaning: 'Right Turn Signal' },
  { diagram: 'Officer\'s right arm swinging to the left front', meaning: 'Left Turn Signal' },
]

const emergencyScenarios = [
  {
    stem: 'During high-speed driving, if a tire suddenly blows out, which action is safest?',
    answer: 'Grip the steering wheel firmly, gently release the gas and gradually slow down to pull over',
    wrong: ['Brake hard immediately and stop', 'Steer sharply to avoid', 'Continue accelerating to leave the current lane'],
    explain: 'Hard braking or sharp steering when a tire blows out can cause loss of control. Steady the wheel and slow down gradually.',
  },
  {
    stem: 'When a vehicle experiences slight skidding, what should the driver prioritize?',
    answer: 'Gently adjust steering in the direction of the skid and decelerate',
    wrong: ['Pull the handbrake immediately', 'Floor the accelerator', 'Continuously steer sharply in the opposite direction'],
    explain: 'When skidding, smoothly correct the steering direction and slow down to avoid secondary loss of control.',
  },
]

const safetyJudgements = [
  {
    stem: 'When meeting oncoming traffic at night, switch to low beams promptly to avoid dazzling the other driver.',
    correct: true,
    explain: 'Using low beams when meeting oncoming traffic at night is a basic safety requirement.',
  },
  {
    stem: 'Wearing a seatbelt while driving increases danger; it can be skipped on low-speed roads.',
    correct: false,
    explain: 'Seatbelts should be worn properly regardless of speed or road conditions.',
  },
  {
    stem: 'When passing through flooded sections, drive through slowly and steadily, avoiding stopping mid-way.',
    correct: true,
    explain: 'Driving slowly and steadily through standing water is safer and prevents engine stalling.',
  },
  {
    stem: 'Braking distance usually shortens in rain and snow.',
    correct: false,
    explain: 'Grip on wet or snowy roads decreases, so braking distance usually increases.',
  },
  {
    stem: 'Fatigue driving significantly increases reaction time and accident risk.',
    correct: true,
    explain: 'Fatigue reduces attention and reaction ability; fatigue driving should be avoided.',
  },
]

const lightRules = [
  {
    stem: 'Night driving on well-lit urban roads with street lights, which lights should be used?',
    answer: 'Low beams',
    wrong: ['High beams', 'Hazard warning flashers', 'Parking lights only'],
    explain: 'Use low beams on well-lit roads to avoid affecting others.',
  },
  {
    stem: 'When a vehicle breaks down temporarily and stops on the roadside, which lights should be turned on first?',
    answer: 'Hazard warning flashers',
    wrong: ['High beams', 'Low beams', 'Fog lights'],
    explain: 'When stopped due to a breakdown, turn on hazard warning flashers to alert vehicles behind.',
  },
  {
    stem: 'Before entering a tunnel with poor lighting, which lights should be turned on in advance?',
    answer: 'Low beams',
    wrong: ['High beams', 'Turn signals on continuously', 'Turn off all lights'],
    explain: 'Tunnel lighting changes significantly; turning on low beams in advance improves visibility.',
  },
]

function emitDrivingQuizEvent (name, payload = {}) {
  eventBus.emit(`apps:driving-quiz:${name}`, payload)
}

function uid (prefix = 'id') {
  return `${prefix}-${Date.now()}-${randomInt(0, 0xFF_FF_FF, sessionRng).toString(16).slice(2, 8)}`
}

function nowText () {
  return new Date().toLocaleString('zh-CN', { hour12: false })
}

function dateKey (date = new Date()) {
  const d = new Date(date)
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

function clone (value) {
  return JSON.parse(JSON.stringify(value ?? null))
}

function sample (list = []) {
  if (!Array.isArray(list) || list.length === 0) {
    return null
  }
  return list[randomInt(0, list.length - 1)]
}

function sampleMany (list = [], count = 1) {
  const pool = [...list]
  const out = []
  while (pool.length > 0 && out.length < count) {
    const index = randomInt(0, pool.length - 1)
    out.push(pool[index])
    pool.splice(index, 1)
  }
  return out
}

function shuffle (list = []) {
  const output = [...list]
  for (let i = output.length - 1; i > 0; i -= 1) {
    const j = randomInt(0, i)
    const temp = output[i]
    output[i] = output[j]
    output[j] = temp
  }
  return output
}

function formatTimer (totalSec = 0) {
  const n = Math.max(0, Number(totalSec) || 0)
  const mm = String(Math.floor(n / 60)).padStart(2, '0')
  const ss = String(n % 60).padStart(2, '0')
  return `${mm}:${ss}`
}

function createChoiceQuestion ({ category, stem, answer, wrong, explanation }) {
  const wrongs = Array.isArray(wrong) ? wrong.slice(0, 3) : []
  const baseOptions = [answer, ...wrongs]
  while (baseOptions.length < 2) {
    baseOptions.push('No correct option')
  }
  const optionsText = shuffle(baseOptions).slice(0, 4)
  const options = optionsText.map((text, index) => ({
    key: LETTERS[index],
    text,
  }))
  const correctOption = options.find(item => item.text === answer)
  const fingerprint = `${category}|${stem}|${options.map(item => item.text).sort((a, b) => a.localeCompare(b)).join('|')}`
  return {
    id: uid('q'),
    category,
    type: 'single',
    stem,
    options,
    correctKey: correctOption?.key || 'A',
    explanation,
    fingerprint,
    createdAt: nowText(),
  }
}

function createJudgeQuestion ({ category, stem, correct, explanation }) {
  const options = [
    { key: 'A', text: 'Correct' },
    { key: 'B', text: 'Incorrect' },
  ]
  const fingerprint = `${category}|${stem}|judge`
  return {
    id: uid('q'),
    category,
    type: 'judge',
    stem,
    options,
    correctKey: correct ? 'A' : 'B',
    explanation,
    fingerprint,
    createdAt: nowText(),
  }
}

function generateSignQuestion () {
  const target = sample(signBank)
  const wrong = sampleMany(signBank.filter(item => item.name !== target.name), 3).map(item => item.meaning)
  const area = sample(['school zone', 'near hospital', 'residential area intersection', 'commercial street'])
  return createChoiceQuestion({
    category: 'Traffic Signs',
    stem: `When approaching a ${area} and seeing "${target.name}" sign, what does it mean?`,
    answer: target.meaning,
    wrong,
    explanation: `This sign means: ${target.meaning}.`,
  })
}

function generateLawQuestion () {
  const mode = randomInt(1, 3)
  if (mode === 1) {
    const speed = sample([90, 100, 110, 120])
    const correct = speed > 100 ? 100 : 50
    const wrongValues = shuffle([correct - 20, correct - 10, correct + 30, correct + 40].filter(item => item > 0)).slice(0, 3)
    return createChoiceQuestion({
      category: 'Traffic Regulations',
      stem: `When driving in the same lane on the highway at approximately ${speed}km/h, what is the minimum safe distance to maintain from the vehicle ahead?`,
      answer: `${correct} meters`,
      wrong: wrongValues.map(item => `${item} meters`),
      explanation: 'Maintain sufficient safe distance when driving at high speed; higher speed requires greater distance.',
    })
  }

  if (mode === 2) {
    const citySpeed = sample([40, 50, 60])
    const wrongValues = shuffle([30, 40, 50, 60, 70].filter(item => item !== citySpeed)).slice(0, 3)
    return createChoiceQuestion({
      category: 'Traffic Regulations',
      stem: 'On urban roads without speed limit signs or markings, what is the general maximum speed limit for motor vehicles?',
      answer: `${citySpeed} km/h`,
      wrong: wrongValues.map(item => `${item} km/h`),
      explanation: 'Must comply with speed limits based on road type and regulations.',
    })
  }

  const laneDistance = sample([50, 70, 100])
  const wrongValues = shuffle([30, 40, 60, 80, 120].filter(item => item !== laneDistance)).slice(0, 3)
  return createChoiceQuestion({
    category: 'Traffic Regulations',
    stem: 'After a breakdown and parking on the highway at night, how many meters beyond the vehicle should warning signs be placed?',
    answer: `${laneDistance} meters`,
    wrong: wrongValues.map(item => `${item} meters`),
    explanation: 'Place warning signs outside safe distance to improve recognition by vehicles behind.',
  })
}

function generateSafetyQuestion () {
  const model = sample(safetyJudgements)
  return createJudgeQuestion({
    category: 'Safety Knowledge',
    stem: model.stem,
    correct: model.correct,
    explanation: model.explain,
  })
}

function generateEmergencyQuestion () {
  const model = sample(emergencyScenarios)
  return createChoiceQuestion({
    category: 'Emergency Handling',
    stem: model.stem,
    answer: model.answer,
    wrong: model.wrong,
    explanation: model.explain,
  })
}

function generateGestureQuestion () {
  const target = sample(gestureBank)
  const wrong = sampleMany(gestureBank.filter(item => item.meaning !== target.meaning), 3).map(item => item.meaning)
  return createChoiceQuestion({
    category: 'Traffic Police Gestures',
    stem: `Gesture description: ${target.diagram}. What command does this gesture indicate?`,
    answer: target.meaning,
    wrong,
    explanation: `This gesture corresponds to "${target.meaning}".`,
  })
}

function generateLightQuestion () {
  const model = sample(lightRules)
  return createChoiceQuestion({
    category: 'Light Usage',
    stem: model.stem,
    answer: model.answer,
    wrong: model.wrong,
    explanation: model.explain,
  })
}

function generateQuestionByCategory (category = '') {
  if (category === 'Traffic Signs') {
    return generateSignQuestion()
  }
  if (category === 'Traffic Regulations') {
    return generateLawQuestion()
  }
  if (category === 'Safety Knowledge') {
    return generateSafetyQuestion()
  }
  if (category === 'Emergency Handling') {
    return generateEmergencyQuestion()
  }
  if (category === 'Traffic Police Gestures') {
    return generateGestureQuestion()
  }
  if (category === 'Light Usage') {
    return generateLightQuestion()
  }

  const pick = sample(CATEGORIES)
  return generateQuestionByCategory(pick)
}

function generateQuestionSet ({ count = 20, category = '', excludeFingerprints = [] } = {}) {
  const target = Math.max(1, Number(count) || 20)
  const excluded = new Set(excludeFingerprints)
  const set = []
  const fingerprints = new Set()

  let guard = 0
  while (set.length < target && guard < target * 40) {
    guard += 1
    const question = generateQuestionByCategory(category)
    if (!question) {
      continue
    }
    if (excluded.has(question.fingerprint)) {
      continue
    }
    if (fingerprints.has(question.fingerprint)) {
      continue
    }
    fingerprints.add(question.fingerprint)
    set.push(question)
  }

  return set
}

function defaultCategoryStats () {
  return {}
}

function createQuestionSession (questions = []) {
  return {
    index: 0,
    answers: {},
    markedIds: [],
    submitted: false,
  }
}

function buildSeedReviewState ({ todayQuestions = [], specialQuestions = [] } = {}) {
  const favoriteTargets = [...todayQuestions.slice(0, 2), ...specialQuestions.slice(0, 1)]
  const mistakeTargets = [...specialQuestions.slice(0, 2)]
  const categoryStats = defaultCategoryStats()
  let answeredTotal = 0
  let correctTotal = 0

  for (const question of favoriteTargets) {
    if (!question) {
      continue
    }
    if (!categoryStats[question.category]) {
      categoryStats[question.category] = { answered: 0, correct: 0 }
    }
    answeredTotal += 1
    correctTotal += 1
    categoryStats[question.category].answered += 1
    categoryStats[question.category].correct += 1
  }

  for (const question of mistakeTargets) {
    if (!question) {
      continue
    }
    if (!categoryStats[question.category]) {
      categoryStats[question.category] = { answered: 0, correct: 0 }
    }
    answeredTotal += 1
    categoryStats[question.category].answered += 1
  }

  return {
    favorites: favoriteTargets.filter(Boolean).map(question => ({
      id: uid('fav'),
      fingerprint: question.fingerprint,
      category: question.category,
      addedAt: nowText(),
      questionSnapshot: clone(question),
    })),
    mistakeBook: mistakeTargets.filter(Boolean).map((question, index) => {
      const wrongOptions = (question.options || []).map(item => item.key).filter(key => key !== question.correctKey)
      return {
        id: uid('wrong'),
        fingerprint: question.fingerprint,
        questionSnapshot: clone(question),
        lastSelectedKey: wrongOptions[index % Math.max(1, wrongOptions.length)] || 'Unanswered',
        wrongAt: nowText(),
        wrongCount: 1 + index,
      }
    }),
    answeredTotal,
    correctTotal,
    streakDays: randomInt(2, 8),
    lastPracticeDate: dateKey(new Date()),
    categoryStats,
  }
}

function buildSeedExamHistory () {
  // Seed a few historical exam attempts so the Exam History page is populated
  // and stats.examCount > 0 is satisfied for history-related tasks.
  const dates = ['2026-04-25', '2026-04-23', '2026-04-20', '2026-04-18']
  const scores = [95, 88, 92, 85]
  return dates.map((date, i) => {
    const score = scores[i]
    const total = 100
    const correctCount = Math.round((score / 100) * total)
    const wrongCount = total - correctCount
    const wrongDetails = []
    for (let j = 0; j < wrongCount; j += 1) {
      const q = generateQuestionByCategory(CATEGORIES[j % CATEGORIES.length])
      wrongDetails.push({
        questionId: q.id,
        category: q.category,
        stem: q.stem,
        selectedKey: q.options.find(o => o.key !== q.correctKey)?.key || 'A',
        correctKey: q.correctKey,
        explanation: q.explanation,
        options: q.options,
      })
    }
    const categoryBreakdown = {}
    for (const cat of CATEGORIES) {
      categoryBreakdown[cat] = { correct: Math.floor(correctCount / CATEGORIES.length), total: Math.floor(total / CATEGORIES.length) }
    }
    return {
      id: uid('exam'),
      date,
      score,
      total,
      correctCount,
      wrongCount,
      pass: score >= 90,
      wrongDetails,
      categoryBreakdown,
      autoSubmitted: false,
    }
  })
}

function buildInitialState () {
  const todayQuestions = generateQuestionSet({ count: 20 })
  const specialCategory = 'Traffic Signs'
  const specialQuestions = generateQuestionSet({ count: 20, category: specialCategory })
  const seedReviewState = buildSeedReviewState({ todayQuestions, specialQuestions })
  const seedExamHistory = buildSeedExamHistory()

  return {
    initialized: true,
    darkMode: false,
    refreshPolicy: 'open',
    todayQuestions,
    todaySession: createQuestionSession(todayQuestions),
    specialCategory,
    specialQuestions,
    specialSession: createQuestionSession(specialQuestions),
    examSession: {
      active: false,
      submitted: false,
      durationSec: 45 * 60,
      remainingSec: 45 * 60,
      index: 0,
      questions: [],
      answers: {},
      markedIds: [],
      result: null,
      startedAt: '',
      finishedAt: '',
      autoSubmitted: false,
    },
    examHistory: seedExamHistory,
    mistakeBook: seedReviewState.mistakeBook,
    mistakePractice: {
      active: false,
      mode: 'random',
      questions: [],
      index: 0,
      answers: {},
    },
    favorites: seedReviewState.favorites,
    stats: {
      answeredTotal: seedReviewState.answeredTotal,
      correctTotal: seedReviewState.correctTotal,
      examCount: seedExamHistory.length,
      streakDays: seedReviewState.streakDays,
      lastPracticeDate: seedReviewState.lastPracticeDate,
    },
    categoryStats: seedReviewState.categoryStats,
    lastActionText: 'Random question set, wrong answers, and favorites generated. Ready to start learning.',
    currentTab: 'home',
  }
}

function compareByTimeDesc (a, b, field = 'at') {
  return String(b?.[field] || '').localeCompare(String(a?.[field] || ''))
}

let answerTimer = null

export const useDrivingQuizStore = defineStore('driving-quiz-app', {
  state: () => ({
    ...buildInitialState(),
  }),
  getters: {
    categories () {
      return CATEGORIES
    },
    todayCurrentQuestion (state) {
      return state.todayQuestions[state.todaySession.index] || null
    },
    todayProgress (state) {
      return {
        current: state.todaySession.index + 1,
        total: state.todayQuestions.length,
        answered: Object.keys(state.todaySession.answers).length,
      }
    },
    specialCurrentQuestion (state) {
      return state.specialQuestions[state.specialSession.index] || null
    },
    specialProgress (state) {
      return {
        current: state.specialSession.index + 1,
        total: state.specialQuestions.length,
        answered: Object.keys(state.specialSession.answers).length,
      }
    },
    examCurrentQuestion (state) {
      return state.examSession.questions[state.examSession.index] || null
    },
    examProgress (state) {
      const answered = Object.keys(state.examSession.answers || {}).length
      const total = state.examSession.questions.length
      return {
        current: state.examSession.index + 1,
        total,
        answered,
        unAnswered: Math.max(0, total - answered),
        marked: (state.examSession.markedIds || []).length,
      }
    },
    examTimerText (state) {
      return formatTimer(state.examSession.remainingSec)
    },
    overallAccuracy (state) {
      if (!state.stats.answeredTotal) {
        return 0
      }
      return Math.round((state.stats.correctTotal / state.stats.answeredTotal) * 1000) / 10
    },
    categoryAccuracy (state) {
      return CATEGORIES.map(category => {
        const stat = state.categoryStats[category] || { answered: 0, correct: 0 }
        const ratio = stat.answered ? Math.round((stat.correct / stat.answered) * 1000) / 10 : 0
        return {
          category,
          answered: stat.answered,
          correct: stat.correct,
          ratio,
        }
      })
    },
    mistakesSorted (state) {
      return [...state.mistakeBook].sort((a, b) => compareByTimeDesc(a, b, 'wrongAt'))
    },
    favoritesSorted (state) {
      return [...state.favorites].sort((a, b) => compareByTimeDesc(a, b, 'addedAt'))
    },
    examHistorySorted (state) {
      const history = Array.isArray(state.examHistory) ? state.examHistory : []
      return [...history].sort((a, b) => String(b?.date || '').localeCompare(String(a?.date || '')))
    },
    mistakePracticeCurrent (state) {
      return state.mistakePractice.questions[state.mistakePractice.index] || null
    },
    mistakePracticeProgress (state) {
      const total = state.mistakePractice.questions.length
      return {
        current: state.mistakePractice.index + 1,
        total,
        answered: Object.keys(state.mistakePractice.answers || {}).length,
      }
    },
  },
  actions: {
    ensureInitialized () {
      if (this.initialized) {
        if (this.refreshPolicy === 'open') {
          this.refreshTodayQuestions('open')
        }
        return
      }
      Object.assign(this, buildInitialState())
    },
    setRefreshPolicy (value = 'open') {
      const next = value === 'manual' ? 'manual' : 'open'
      this.refreshPolicy = next
      this.lastActionText = next === 'open' ? 'Set to automatically refresh today\'s questions on open.' : 'Set to manually refresh today\'s questions.'
      emitDrivingQuizEvent('set_refresh_policy', {
        policy: next,
      })
    },
    toggleDarkMode (force) {
      this.darkMode = force === undefined ? !this.darkMode : Boolean(force)
      emitDrivingQuizEvent('toggle_dark_mode', {
        darkMode: this.darkMode,
      })
    },
    registerPractice (category, isCorrect) {
      const today = dateKey(new Date())
      if (this.stats.lastPracticeDate !== today) {
        if (this.stats.lastPracticeDate) {
          const prev = new Date(this.stats.lastPracticeDate)
          const diff = Math.round((new Date(today) - prev) / (24 * 60 * 60 * 1000))
          this.stats.streakDays = diff === 1 ? this.stats.streakDays + 1 : 1
        } else {
          this.stats.streakDays = 1
        }
        this.stats.lastPracticeDate = today
      }

      this.stats.answeredTotal += 1
      if (isCorrect) {
        this.stats.correctTotal += 1
      }

      if (!this.categoryStats[category]) {
        this.categoryStats[category] = { answered: 0, correct: 0 }
      }
      this.categoryStats[category].answered += 1
      if (isCorrect) {
        this.categoryStats[category].correct += 1
      }
    },
    setQuestionMark (scope, questionId) {
      const id = String(questionId || '')
      if (!id) {
        return
      }
      let ref = null
      if (scope === 'today') {
        ref = this.todaySession
      }
      if (scope === 'special') {
        ref = this.specialSession
      }
      if (scope === 'exam') {
        ref = this.examSession
      }
      if (!ref) {
        return
      }

      const set = new Set(ref.markedIds || [])
      if (set.has(id)) {
        set.delete(id)
      } else {
        set.add(id)
      }
      ref.markedIds = [...set]
    },
    answerInSession ({ scope, questionId, selectedKey }) {
      if (answerTimer) {
        return { ok: false, message: 'Operation too frequent, please try again later.' }
      }
      answerTimer = setTimeout(() => {
        answerTimer = null
      }, 500)
      const id = String(questionId || '')
      const key = String(selectedKey || '')
      if (!id || !key) {
        return { ok: false, message: 'Invalid question or option.' }
      }

      let session = null
      let questions = []
      switch (scope) {
        case 'today': {
          session = this.todaySession
          questions = this.todayQuestions

          break
        }
        case 'special': {
          session = this.specialSession
          questions = this.specialQuestions

          break
        }
        case 'mistake': {
          session = this.mistakePractice
          questions = this.mistakePractice.questions

          break
        }
      // No default
      }

      if (!session) {
        return { ok: false, message: 'Unknown practice session.' }
      }
      const question = questions.find(item => item.id === id)
      if (!question) {
        return { ok: false, message: 'Question does not exist.' }
      }

      const existing = session.answers[id]
      if (existing) {
        return { ok: true, ...existing, repeated: true }
      }

      const correct = key === question.correctKey
      const answerRecord = {
        selectedKey: key,
        correct,
        correctKey: question.correctKey,
        explanation: question.explanation,
      }
      session.answers = {
        ...session.answers,
        [id]: answerRecord,
      }
      emitDrivingQuizEvent(
        scope === 'today'
          ? 'answer_today_question'
          : (scope === 'special'
              ? 'answer_special_question'
              : 'answer_mistake_question'),
        {
          scope,
          questionId: id,
          selectedKey: key,
          correct,
          category: question.category,
        },
      )

      this.registerPractice(question.category, correct)
      if (!correct) {
        this.addMistake(question, key)
      }

      return {
        ok: true,
        ...answerRecord,
        repeated: false,
      }
    },
    refreshTodayQuestions (reason = 'manual') {
      this.todayQuestions = generateQuestionSet({ count: 20 })
      this.todaySession = createQuestionSession(this.todayQuestions)
      this.lastActionText = reason === 'open' ? 'Auto-refreshed today\'s question set per settings.' : 'Manually refreshed today\'s random practice questions.'
      emitDrivingQuizEvent('refresh_today_questions', {
        reason,
        count: this.todayQuestions.length,
      })
    },
    jumpToday (index = 0) {
      const i = Math.max(0, Math.min(Number(index) || 0, this.todayQuestions.length - 1))
      this.todaySession.index = i
    },
    nextToday () {
      this.jumpToday(this.todaySession.index + 1)
    },
    prevToday () {
      this.jumpToday(this.todaySession.index - 1)
    },
    setSpecialCategory (category = 'Traffic Signs') {
      const value = CATEGORIES.includes(category) ? category : CATEGORIES[0]
      this.specialCategory = value
      this.specialQuestions = generateQuestionSet({ count: 20, category: value })
      this.specialSession = createQuestionSession(this.specialQuestions)
      this.lastActionText = `Switched to "${value}" special practice.`
      emitDrivingQuizEvent('set_special_category', {
        category: value,
        count: this.specialQuestions.length,
      })
    },
    refreshSpecialQuestions () {
      this.specialQuestions = generateQuestionSet({ count: 20, category: this.specialCategory })
      this.specialSession = createQuestionSession(this.specialQuestions)
      this.lastActionText = `Refreshed "${this.specialCategory}" special question set.`
      emitDrivingQuizEvent('refresh_special_questions', {
        category: this.specialCategory,
        count: this.specialQuestions.length,
      })
    },
    jumpSpecial (index = 0) {
      const i = Math.max(0, Math.min(Number(index) || 0, this.specialQuestions.length - 1))
      this.specialSession.index = i
    },
    nextSpecial () {
      this.jumpSpecial(this.specialSession.index + 1)
    },
    prevSpecial () {
      this.jumpSpecial(this.specialSession.index - 1)
    },
    startExam () {
      const questions = generateQuestionSet({ count: 100 })
      this.examSession = {
        active: true,
        submitted: false,
        durationSec: 45 * 60,
        remainingSec: 45 * 60,
        index: 0,
        questions,
        answers: {},
        markedIds: [],
        result: null,
        startedAt: nowText(),
        finishedAt: '',
        autoSubmitted: false,
      }
      this.stats.examCount += 1
      this.lastActionText = 'Mock exam started, 45-minute timer.'
      emitDrivingQuizEvent('start_exam', {
        count: questions.length,
        examCount: this.stats.examCount,
      })
    },
    tickExam () {
      if (!this.examSession.active || this.examSession.submitted) {
        return
      }
      this.examSession.remainingSec = Math.max(0, this.examSession.remainingSec - 1)
      if (this.examSession.remainingSec <= 0) {
        this.submitExam(true)
      }
    },
    jumpExam (index = 0) {
      const total = this.examSession.questions.length
      if (!total) {
        return
      }
      const i = Math.max(0, Math.min(Number(index) || 0, total - 1))
      this.examSession.index = i
    },
    nextExam () {
      this.jumpExam(this.examSession.index + 1)
    },
    prevExam () {
      this.jumpExam(this.examSession.index - 1)
    },
    answerExam (questionId, selectedKey) {
      if (!this.examSession.active || this.examSession.submitted) {
        return { ok: false, message: 'Not currently in answering state.' }
      }
      const id = String(questionId || '')
      const key = String(selectedKey || '')
      if (!id || !key) {
        return { ok: false, message: 'Invalid question or option.' }
      }

      this.examSession.answers = {
        ...this.examSession.answers,
        [id]: {
          selectedKey: key,
          answeredAt: nowText(),
        },
      }
      emitDrivingQuizEvent('answer_exam_question', {
        questionId: id,
        selectedKey: key,
        answeredCount: Object.keys(this.examSession.answers).length,
      })
      return { ok: true }
    },
    submitExam (auto = false) {
      if (!this.examSession.active || this.examSession.submitted) {
        return this.examSession.result || { ok: false }
      }

      const questions = this.examSession.questions || []
      const answers = this.examSession.answers || {}

      let correctCount = 0
      const wrongDetails = []

      for (const question of questions) {
        const selectedKey = answers[question.id]?.selectedKey || ''
        const isCorrect = selectedKey === question.correctKey
        this.registerPractice(question.category, isCorrect)

        if (isCorrect) {
          correctCount += 1
        } else {
          this.addMistake(question, selectedKey || 'Unanswered')
          wrongDetails.push({
            questionId: question.id,
            category: question.category,
            stem: question.stem,
            selectedKey: selectedKey || 'Unanswered',
            correctKey: question.correctKey,
            explanation: question.explanation,
          })
        }
      }

      const total = questions.length
      const wrongCount = total - correctCount
      const score = Math.round((correctCount / Math.max(1, total)) * 100)
      const result = {
        score,
        total,
        correctCount,
        wrongCount,
        pass: score >= 90,
        wrongDetails,
      }

      this.examSession.submitted = true
      this.examSession.finishedAt = nowText()
      this.examSession.autoSubmitted = Boolean(auto)
      this.examSession.result = result
      // Also push to exam history so the history page reflects this attempt
      if (!Array.isArray(this.examHistory)) {
        this.examHistory = []
      }
      this.examHistory.unshift({
        id: uid('exam'),
        date: dateKey(new Date()),
        score,
        total,
        correctCount,
        wrongCount,
        pass: result.pass,
        wrongDetails,
        categoryBreakdown: (() => {
          const breakdown = {}
          for (const cat of CATEGORIES) {
            breakdown[cat] = { correct: 0, total: 0 }
          }
          for (const q of questions) {
            const cat = q.category || 'Other'
            if (!breakdown[cat]) breakdown[cat] = { correct: 0, total: 0 }
            breakdown[cat].total += 1
            const selectedKey = answers[q.id]?.selectedKey || ''
            if (selectedKey === q.correctKey) {
              breakdown[cat].correct += 1
            }
          }
          return breakdown
        })(),
        autoSubmitted: Boolean(auto),
      })
      this.lastActionText = auto
        ? `Exam timed out, auto-submitted. Score: ${score}.`
        : `Exam submitted. Score: ${score}.`
      emitDrivingQuizEvent('submit_exam', {
        auto: Boolean(auto),
        score,
        pass: result.pass,
        wrongCount,
      })

      return result
    },
    addMistake (question, selectedKey) {
      const fp = String(question?.fingerprint || '')
      if (!fp) {
        return
      }
      const target = this.mistakeBook.find(item => item.fingerprint === fp)

      if (target) {
        target.lastSelectedKey = selectedKey
        target.wrongAt = nowText()
        target.wrongCount += 1
        return
      }

      this.mistakeBook.unshift({
        id: uid('wrong'),
        fingerprint: fp,
        questionSnapshot: clone(question),
        lastSelectedKey: selectedKey,
        wrongAt: nowText(),
        wrongCount: 1,
      })
    },
    removeMistake (mistakeId) {
      const target = this.mistakeBook.find(item => item.id === mistakeId)
      if (!target) {
        return false
      }
      this.mistakeBook = this.mistakeBook.filter(item => item.id !== mistakeId)
      emitDrivingQuizEvent('remove_mistake', {
        mistakeId,
        category: target.questionSnapshot?.category || '',
        remainingCount: this.mistakeBook.length,
      })
      return true
    },
    clearMistakes () {
      this.mistakeBook = []
      this.mistakePractice = {
        active: false,
        mode: 'random',
        questions: [],
        index: 0,
        answers: {},
      }
      this.lastActionText = 'Mistake book cleared.'
      emitDrivingQuizEvent('clear_mistakes', {
        count: this.mistakeBook.length,
      })
    },
    startMistakePractice (mode = 'random') {
      if (this.mistakeBook.length === 0) {
        return { ok: false, message: 'No mistakes to practice yet.' }
      }

      const raw = this.mistakeBook.map(item => clone(item.questionSnapshot))
      const questions = mode === 'order' ? raw : shuffle(raw)
      this.mistakePractice = {
        active: true,
        mode: mode === 'order' ? 'order' : 'random',
        questions,
        index: 0,
        answers: {},
      }
      this.lastActionText = `Started mistake review (${this.mistakePractice.mode === 'order' ? 'sequential' : 'random'}).`
      emitDrivingQuizEvent('start_mistake_practice', {
        mode: this.mistakePractice.mode,
        count: questions.length,
      })
      return { ok: true }
    },
    jumpMistakePractice (index = 0) {
      const total = this.mistakePractice.questions.length
      if (!total) {
        return
      }
      const i = Math.max(0, Math.min(Number(index) || 0, total - 1))
      this.mistakePractice.index = i
    },
    nextMistakePractice () {
      this.jumpMistakePractice(this.mistakePractice.index + 1)
    },
    stopMistakePractice () {
      this.mistakePractice.active = false
      this.lastActionText = 'Exited mistake practice mode.'
      emitDrivingQuizEvent('stop_mistake_practice', {
        answeredCount: Object.keys(this.mistakePractice.answers || {}).length,
      })
    },
    toggleFavorite (question) {
      const fp = String(question?.fingerprint || '')
      if (!fp) {
        return false
      }
      const exists = this.favorites.find(item => item.fingerprint === fp)
      if (exists) {
        this.favorites = this.favorites.filter(item => item.fingerprint !== fp)
        emitDrivingQuizEvent('toggle_favorite', {
          fingerprint: fp,
          favorite: false,
          count: this.favorites.length,
        })
        return false
      }

      this.favorites.unshift({
        id: uid('fav'),
        fingerprint: fp,
        category: question.category,
        addedAt: nowText(),
        questionSnapshot: clone(question),
      })
      emitDrivingQuizEvent('toggle_favorite', {
        fingerprint: fp,
        favorite: true,
        count: this.favorites.length,
      })
      return true
    },
    isFavorite (question) {
      const fp = String(question?.fingerprint || '')
      if (!fp) {
        return false
      }
      return this.favorites.some(item => item.fingerprint === fp)
    },
    clearAllData () {
      Object.assign(this, buildInitialState())
      this.lastActionText = 'All learning data has been reset.'
      emitDrivingQuizEvent('clear_all_data', {
        answeredTotal: this.stats.answeredTotal,
      })
    },
    navigateToPractice () {
      eventBus.emit('apps:driving-quiz:navigate_to_practice', { target: 'practice' })
    },
    startDailyPractice () {
      eventBus.emit('apps:driving-quiz:start_daily_practice', {})
    },
    navigateToMistakes () {
      eventBus.emit('apps:driving-quiz:navigate_to_mistakes', { target: 'mistakes' })
    },
    viewWrongAnswers () {
      eventBus.emit('apps:driving-quiz:view_wrong_answers', { target: 'wrong_answers' })
    },
    navigateToProfile () {
      eventBus.emit('apps:driving-quiz:navigate_to_profile', { target: 'profile' })
    },
    viewStatistics () {
      eventBus.emit('apps:driving-quiz:view_statistics', { target: 'statistics' })
    },
    navigateToTopics () {
      eventBus.emit('apps:driving-quiz:navigate_to_topics', { target: 'topics' })
    },
    answerAllTopicQuestions () {
      eventBus.emit('apps:driving-quiz:answer_all_topic_questions', {})
    },
    viewTopicScore () {
      eventBus.emit('apps:driving-quiz:view_topic_score', { target: 'topic_score' })
    },
    navigateToMockExam () {
      eventBus.emit('apps:driving-quiz:navigate_to_mock_exam', { target: 'mock_exam' })
    },
    startMockExam () {
      // Actually start a real exam so examCount increments and examSession becomes active.
      this.startExam()
      eventBus.emit('apps:driving-quiz:start_mock_exam', {})
    },
    answerAllExamQuestions () {
      eventBus.emit('apps:driving-quiz:answer_all_exam_questions', {})
    },
    viewExamResults () {
      eventBus.emit('apps:driving-quiz:view_exam_results', { target: 'exam_results' })
    },
    navigateToFavorites () {
      eventBus.emit('apps:driving-quiz:navigate_to_favorites', { target: 'favorites' })
    },
    reviewQuestionAndAnswer () {
      eventBus.emit('apps:driving-quiz:review_question_and_answer', {})
    },
    navigateToExamHistory () {
      eventBus.emit('apps:driving-quiz:navigate_to_exam_history', { target: 'exam_history' })
    },
    viewExamBreakdown (examId = '') {
      const exam = this.examHistory.find(item => item.id === examId)
      if (!exam) {
        return false
      }
      eventBus.emit('apps:driving-quiz:view_exam_breakdown', {
        target: 'exam_breakdown',
        examId: exam.id,
        score: exam.score,
        total: exam.total,
        correctCount: exam.correctCount,
        wrongCount: exam.wrongCount,
      })
      return true
    },
    analyzeWrongAnswerTopics () {
      eventBus.emit('apps:driving-quiz:analyze_wrong_answer_topics', {})
    },
    navigateToTopicTraining () {
      eventBus.emit('apps:driving-quiz:navigate_to_topic_training', { target: 'topic_training' })
    },
    completeTargetTopicTraining () {
      eventBus.emit('apps:driving-quiz:complete_target_topic_training', {})
    },
    navigateToDailyPractice () {
      eventBus.emit('apps:driving-quiz:navigate_to_daily_practice', { target: 'daily_practice' })
    },
    startDailySession () {
      eventBus.emit('apps:driving-quiz:start_daily_session', {})
    },
    navigateToProfileStats () {
      eventBus.emit('apps:driving-quiz:navigate_to_profile_stats', { target: 'profile_stats' })
    },
    checkAccuracyRate () {
      eventBus.emit('apps:driving-quiz:check_accuracy_rate', {})
    },
    crossReferenceFavAndMistakes () {
      eventBus.emit('apps:driving-quiz:cross_reference_fav_and_mistakes', {})
    },
    reanswerOverlappingQuestions () {
      eventBus.emit('apps:driving-quiz:reanswer_overlapping_questions', {})
    },
    takeFullMockExam () {
      eventBus.emit('apps:driving-quiz:take_full_mock_exam', {})
    },
    calculateHistoricalAverage () {
      eventBus.emit('apps:driving-quiz:calculate_historical_average', {})
    },
    compareMockVsAverage () {
      eventBus.emit('apps:driving-quiz:compare_mock_vs_average', {})
    },
    completeAllTopicTrainings () {
      eventBus.emit('apps:driving-quiz:complete_all_topic_trainings', {})
    },
    calculateTopicAccuracies () {
      eventBus.emit('apps:driving-quiz:calculate_topic_accuracies', {})
    },
    batchFavoriteTop3 () {
      eventBus.emit('apps:driving-quiz:batch_favorite_top3', {})
    },
    takeMockExam () {
      eventBus.emit('apps:driving-quiz:take_mock_exam', {})
    },
    compareWithHistoricalBest () {
      eventBus.emit('apps:driving-quiz:compare_with_historical_best', {})
    },
    identifyLargestTopic () {
      eventBus.emit('apps:driving-quiz:identify_largest_topic', {})
    },
    selectTopic (topicId = '') {
      eventBus.emit('apps:driving-quiz:select_topic', { topicId })
    },
    submitMockExam () {
      this.submitExam(false)
      eventBus.emit('apps:driving-quiz:submit_mock_exam', {})
    },
    sortFavoritesByDate () {
      eventBus.emit('apps:driving-quiz:sort_favorites_by_date', {})
    },
    identifyOldestFavorite () {
      eventBus.emit('apps:driving-quiz:identify_oldest_favorite', {})
    },
    removeFromFavorites (question) {
      this.toggleFavorite(question)
      eventBus.emit('apps:driving-quiz:remove_from_favorites', {})
    },
    sortHistoryByScore () {
      eventBus.emit('apps:driving-quiz:sort_history_by_score', {})
    },
    identifyBestExam () {
      eventBus.emit('apps:driving-quiz:identify_best_exam', {})
    },
    verifyScoreMatch () {
      eventBus.emit('apps:driving-quiz:verify_score_match', {})
    },
    identifyWeakestTopic () {
      eventBus.emit('apps:driving-quiz:identify_weakest_topic', {})
    },
    addHighestPointWrongToFavorites () {
      eventBus.emit('apps:driving-quiz:add_highest_point_wrong_to_favorites', {})
    },
    filterWrongByTopic (topic = '') {
      eventBus.emit('apps:driving-quiz:filter_wrong_by_topic', { topic })
    },
  },
})

eventBus.on('controller:collect', ({ app }) => {
  if (app !== 'driving-quiz') {
    return
  }

  const store = useDrivingQuizStore()
  eventBus.emit('task:collected', {
    app: 'driving-quiz',
    state: {
      refreshPolicy: store.refreshPolicy,
      darkMode: store.darkMode,
      todayCount: store.todayQuestions.length,
      specialCategory: store.specialCategory,
      specialCount: store.specialQuestions.length,
      examActive: store.examSession.active,
      examSubmitted: store.examSession.submitted,
      examScore: store.examSession.result?.score || 0,
      favoriteCount: store.favorites.length,
      mistakeCount: store.mistakeBook.length,
      mistakePracticeActive: store.mistakePractice.active,
      answeredTotal: store.stats.answeredTotal,
      correctTotal: store.stats.correctTotal,
      examCount: store.stats.examCount,
      streakDays: store.stats.streakDays,
      lastActionText: store.lastActionText,
    },
  })
})
