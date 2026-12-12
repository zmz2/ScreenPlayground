import { defineStore } from 'pinia'
import {
  createCustomCourse,
  fetchCourseDetail,
  fetchDiscussionTopics,
  fetchLearningDashboard,
  fetchQuiz,
  postDiscussionReply,
  postDiscussionTopic,
  resetLearningHubMockSession,
  saveProgress,
  submitChallenge,
} from '@/apps/learning-hub/services/mockApi'
import { eventBus } from '@/shared/controller'
import { createSessionRng, pickByRng, randomInt, shuffleByRng } from '@/shared/utils/sessionRandom'

const sessionRng = createSessionRng()
function clone (value) {
  return JSON.parse(JSON.stringify(value ?? null))
}

function makeHistoryId (prefix = 'learning-history') {
  return `${prefix}-${Date.now()}-${randomInt(0, 0xFF_FF_FF, sessionRng).toString(16).slice(2, 8)}`
}

function nowText () {
  return new Date().toLocaleString('en-US', { hour12: false })
}

function totalCompletedModules (courses = []) {
  return (courses || []).reduce((sum, course) => sum + (course.modules || []).filter(module => module.status === 'done').length, 0)
}

function totalModules (courses = []) {
  return (courses || []).reduce((sum, course) => sum + (course.modules || []).length, 0)
}

function summarizeCourse (course = null) {
  if (!course) {
    return 'No course selected'
  }
  return `${course.title} · ${course.progress || 0}% · ${course.reviewBacklog || 0} pending review`
}

function computeAverageProgress (courses = []) {
  if (courses.length === 0) {
    return 0
  }
  return Math.round(courses.reduce((sum, course) => sum + Number(course.progress || 0), 0) / courses.length)
}

function computeAverageMastery (courses = []) {
  if (courses.length === 0) {
    return 0
  }
  return Math.round(courses.reduce((sum, course) => sum + Number(course.mastery || 0), 0) / courses.length)
}

function buildChallengeChecklist (challenge = {}, store = {}) {
  const completedModules = totalCompletedModules(store.courses || [])
  const doneReviews = (store.reviewQueue || []).filter(item => item.status === 'done').length
  const pendingReviews = (store.reviewQueue || []).filter(item => item.status !== 'done').length
  return [
    {
      id: 'challenge-progress',
      label: challenge.type === 'modules'
        ? `Modules completed ${completedModules}/${challenge.target}`
        : challenge.type === 'reviews'
          ? `Reviews completed ${doneReviews}/${challenge.target}`
          : challenge.type === 'quiz'
            ? `Current highest quiz score ${store.quiz.score == null ? '--' : store.quiz.score}/${challenge.target}`
            : `Current streak ${store.streakDays || 0}/${challenge.target} days`,
      done: Number(challenge.progress || 0) >= Number(challenge.target || 0),
    },
    {
      id: 'review-backlog',
      label: pendingReviews > 0 ? `${pendingReviews} reviews pending (does not affect challenge completion)` : 'Review queue cleared, you can proceed to new modules',
      done: false, // Review backlog is optional, doesn't block challenge
    },
    {
      id: 'path-focus',
      label: `Current study path: ${store.studyPath || 'Not set'}`,
      done: !!store.studyPath,
    },
  ]
}

function createPeerBenchmark (store = {}) {
  const progress = computeAverageProgress(store.courses || [])
  const mastery = computeAverageMastery(store.courses || [])
  const userScore = Math.min(98, Math.round(progress * 0.55 + mastery * 0.3 + Number(store.streakDays || 0) * 2 + Number(store.reviewCompletedCount || 0) * 3))
  const peerScore = Math.max(35, Math.min(96, userScore - 4 + ((store.peerBenchmarkViewed || 0) % 3) * 2))
  return {
    label: store.peerBenchmark?.label || 'Same Path Peers',
    studyPath: store.studyPath,
    userScore,
    peerScore,
    delta: userScore - peerScore,
    hint: userScore >= peerScore
      ? 'You are above the average for your path. You can try a hard quiz.'
      : 'Clear today\'s reviews first, then continue with the current path for better stability.',
  }
}

function createGuideCards (store = {}) {
  const focus = (store.courses || []).find(course => course.id === store.focusCourseId) || store.courses?.[0] || null
  const pendingReview = (store.reviewQueue || []).find(item => item.status !== 'done') || null
  return [
    {
      id: 'guide-next',
      title: 'Next Step',
      detail: focus ? `Continue ${focus.title}, prioritize completing ${focus.modules?.find(item => item.status !== 'done')?.title || 'current module'}` : 'Start a course to build progress.',
    },
    {
      id: 'guide-review',
      title: 'Today\'s Review',
      detail: pendingReview ? `${pendingReview.title} · ${pendingReview.reason}` : 'Review queue is empty, you can proceed to new modules.',
    },
    {
      id: 'guide-challenge',
      title: 'Challenge Reminder',
      detail: store.challenge ? `${store.challenge.label}, current ${store.challenge.progress}/${store.challenge.target}` : 'Weekly challenge pending.',
    },
  ]
}

function sortCoursesByPath (courses = [], studyPath = '') {
  return [...courses].sort((left, right) => {
    const leftPath = left.path === studyPath ? 1 : 0
    const rightPath = right.path === studyPath ? 1 : 0
    if (leftPath !== rightPath) {
      return rightPath - leftPath
    }
    const leftScore = Number(left.reviewBacklog || 0) * 4 + (100 - Number(left.progress || 0))
    const rightScore = Number(right.reviewBacklog || 0) * 4 + (100 - Number(right.progress || 0))
    return rightScore - leftScore
  })
}

function deriveFocusCourseId (courses = []) {
  const focus = courses[0] || null
  return focus?.id || ''
}

function upsertReviewItem (queue = [], item = {}) {
  const exists = queue.find(entry => entry.id === item.id)
  if (exists) {
    return queue.map(entry => (entry.id === item.id ? { ...entry, ...item } : entry))
  }
  return [item, ...queue]
}

function sanitizeCourses (courses = []) {
  return (courses || []).map(course => {
    const modules = (course.modules || []).map(module => ({ ...module }))
    const completed = modules.filter(module => module.status === 'done').length
    const progress = Math.round((completed / Math.max(1, modules.length)) * 100)
    const mastery = Math.round(modules.reduce((sum, module) => sum + Number(module.mastery || 0), 0) / Math.max(1, modules.length))
    const reviewBacklog = modules.filter(module => module.reviewDue || module.status === 'in_progress').length
    return {
      ...course,
      modules,
      completedModules: completed,
      progress,
      mastery,
      reviewBacklog,
      noteCount: Number(course.noteCount || 0),
    }
  })
}

function serializeSnapshot (store) {
  return clone({
    sessionTag: store.sessionTag,
    sessionSeed: store.sessionSeed,
    localModeMessage: store.localModeMessage,
    sessionReady: store.sessionReady,
    courses: store.courses,
    activeCourseId: store.activeCourseId,
    focusCourseId: store.focusCourseId,
    studyPath: store.studyPath,
    goal: store.goal,
    notes: store.notes,
    reviewQueue: store.reviewQueue,
    reviewCompletedCount: store.reviewCompletedCount,
    heatmap: store.heatmap,
    streakDays: store.streakDays,
    explanationViewedCount: store.explanationViewedCount,
    challengeStatus: store.challengeStatus,
    challenge: store.challenge,
    retryWrongCount: store.retryWrongCount,
    suggestionViewedCount: store.suggestionViewedCount,
    studySuggestion: store.studySuggestion,
    weekPlan: store.weekPlan,
    roadmapTaskCount: store.roadmapTaskCount,
    flashcardCount: store.flashcardCount,
    adaptiveQuizRuns: store.adaptiveQuizRuns,
    spacedPlanMode: store.spacedPlanMode,
    peerBenchmarkViewed: store.peerBenchmarkViewed,
    peerBenchmark: store.peerBenchmark,
    freezeTokenUsed: store.freezeTokenUsed,
    retryDifficulty: store.retryDifficulty,
    appliedSuggestionCount: store.appliedSuggestionCount,
    masteryByModule: store.masteryByModule,
    reviewIntervalMode: store.reviewIntervalMode,
    challengeReportViewed: store.challengeReportViewed,
    quiz: store.quiz,
    guideCards: store.guideCards,
    lastActionText: store.lastActionText,
    activityFeed: store.activityFeed,
    validationMessage: store.validationMessage,
  })
}

function restoreSnapshot (store, snapshot = {}) {
  const source = clone(snapshot || {})
  store.sessionTag = source.sessionTag || ''
  store.sessionSeed = source.sessionSeed || 0
  store.localModeMessage = source.localModeMessage || ''
  store.sessionReady = !!source.sessionReady
  store.courses = sanitizeCourses(source.courses || [])
  store.activeCourseId = source.activeCourseId || store.courses[0]?.id || ''
  store.focusCourseId = source.focusCourseId || store.courses[0]?.id || ''
  store.studyPath = source.studyPath || 'System Improvement'
  store.goal = Number(source.goal || 60)
  store.notes = source.notes || {}
  store.reviewQueue = source.reviewQueue || []
  store.reviewCompletedCount = Number(source.reviewCompletedCount || 0)
  store.heatmap = source.heatmap || []
  store.streakDays = Number(source.streakDays || 0)
  store.explanationViewedCount = Number(source.explanationViewedCount || 0)
  store.challengeStatus = source.challengeStatus || 'pending'
  store.challenge = source.challenge || null
  store.retryWrongCount = Number(source.retryWrongCount || 0)
  store.suggestionViewedCount = Number(source.suggestionViewedCount || 0)
  store.studySuggestion = source.studySuggestion || ''
  store.weekPlan = source.weekPlan || []
  store.roadmapTaskCount = Number(source.roadmapTaskCount || 0)
  store.flashcardCount = Number(source.flashcardCount || 0)
  store.adaptiveQuizRuns = Number(source.adaptiveQuizRuns || 0)
  store.spacedPlanMode = source.spacedPlanMode || '3d'
  store.peerBenchmarkViewed = Number(source.peerBenchmarkViewed || 0)
  store.peerBenchmark = source.peerBenchmark || null
  store.freezeTokenUsed = Number(source.freezeTokenUsed || 0)
  store.retryDifficulty = source.retryDifficulty || 'normal'
  store.appliedSuggestionCount = Number(source.appliedSuggestionCount || 0)
  store.masteryByModule = source.masteryByModule || {}
  store.reviewIntervalMode = source.reviewIntervalMode || '3d'
  store.challengeReportViewed = Number(source.challengeReportViewed || 0)
  store.quiz = source.quiz || {
    questions: [],
    answers: {},
    score: 0,
    loaded: false,
    explanationViewed: {},
  }
  store.guideCards = source.guideCards || []
  store.lastActionText = source.lastActionText || ''
  store.activityFeed = source.activityFeed || []
  store.validationMessage = source.validationMessage || ''
}

function captureHistorySummary (store = {}, route = '/apps/learning-hub') {
  const focus = (store.courses || []).find(course => course.id === store.focusCourseId) || store.courses?.[0] || null
  return {
    route,
    focusTitle: focus?.title || 'No course selected',
    focusProgress: Number(focus?.progress || 0),
    pendingReviews: (store.reviewQueue || []).filter(item => item.status !== 'done').length,
    completedModules: totalCompletedModules(store.courses || []),
    challengeProgress: store.challenge ? `${store.challenge.progress}/${store.challenge.target}` : '0/0',
    quizScore: Number(store.quiz?.score || 0),
  }
}

function pushActivity (store, title, detail) {
  const entry = {
    id: `learning-feed-${Date.now()}-${randomInt(0, 0xFF_FF_FF, sessionRng).toString(16).slice(2, 6)}`,
    title,
    detail,
    at: Date.now(),
  }
  store.activityFeed = [entry, ...(store.activityFeed || [])].slice(0, 10)
}

function syncDerivedState (store) {
  store.courses = sanitizeCourses(sortCoursesByPath(store.courses || [], store.studyPath))
  store.focusCourseId = deriveFocusCourseId(store.courses)
  if (!store.activeCourseId) {
    store.activeCourseId = store.focusCourseId
  }
  if (!store.courses.find(course => course.id === store.activeCourseId)) {
    store.activeCourseId = store.focusCourseId
  }
  store.peerBenchmark = createPeerBenchmark(store)
  if (store.challenge) {
    if (store.challenge.type === 'modules') {
      store.challenge.progress = Math.min(store.challenge.target, totalCompletedModules(store.courses || []))
    }
    if (store.challenge.type === 'reviews') {
      store.challenge.progress = Math.min(store.challenge.target, (store.reviewQueue || []).filter(item => item.status === 'done').length)
    }
    if (store.challenge.type === 'quiz') {
      store.challenge.progress = Math.min(store.challenge.target, Number(store.quiz?.score || 0))
    }
    if (store.challenge.type === 'streak') {
      store.challenge.progress = Math.min(store.challenge.target, Number(store.streakDays || 0))
    }
    store.challenge.status = Number(store.challenge.progress || 0) >= Number(store.challenge.target || 0)
      ? 'ready'
      : 'pending'
    store.challenge.checklist = buildChallengeChecklist(store.challenge, store)
  }
  store.guideCards = createGuideCards(store)
}

function recordSnapshot (store, { title, detail, route = '/apps/learning-hub', eventName = '' } = {}) {
  const snapshot = serializeSnapshot(store)
  const entry = {
    id: makeHistoryId(),
    title,
    detail,
    route,
    at: Date.now(),
    before: snapshot,
    summary: captureHistorySummary(store, route),
  }
  store.actionHistory = [entry, ...(store.actionHistory || [])].slice(0, 20)
  if (eventName) {
    eventBus.emit(eventName, {
      title,
      route,
      count: store.actionHistory.length,
    })
  }
  return entry
}

export const useLearningHubStore = defineStore('learning-hub-app', {
  state: () => ({
    sessionTag: '',
    sessionSeed: 0,
    localModeMessage: '',
    sessionReady: false,
    refreshOnNextEntry: false,
    courses: [],
    activeCourseId: '',
    focusCourseId: '',
    studyPath: 'System Improvement',
    goal: 60,
    notes: {},
    reviewQueue: [],
    reviewCompletedCount: 0,
    heatmap: [],
    streakDays: 0,
    explanationViewedCount: 0,
    challengeStatus: 'pending',
    challenge: null,
    retryWrongCount: 0,
    suggestionViewedCount: 0,
    studySuggestion: '',
    weekPlan: [],
    roadmapTaskCount: 0,
    flashcardCount: 0,
    adaptiveQuizRuns: 0,
    spacedPlanMode: '3d',
    peerBenchmarkViewed: 0,
    peerBenchmark: null,
    freezeTokenUsed: 0,
    retryDifficulty: 'normal',
    appliedSuggestionCount: 0,
    masteryByModule: {},
    reviewIntervalMode: '3d',
    challengeReportViewed: 0,
    guideCards: [],
    lastActionText: '',
    activityFeed: [],
    validationMessage: '',
    actionHistory: [],
    restoredCount: 0,
    historyViewCount: 0,
    quiz: {
      questions: [],
      answers: {},
      score: 0,
      loaded: false,
      explanationViewed: {},
    },
    loading: false,
    error: '',
    discussionTopics: [],
    myNotes: [],
    calendarData: [],
    todayMinutes: 0,
  }),
  getters: {
    activeCourse: state => state.courses.find(course => course.id === state.activeCourseId) || null,
    focusCourse: state => state.courses.find(course => course.id === state.focusCourseId) || state.courses[0] || null,
    completedModules: state => {
      const course = state.courses.find(item => item.id === state.activeCourseId)
      return course ? course.modules.filter(module => module.status === 'done').length : 0
    },
    bookmarkCount: state => {
      const course = state.courses.find(item => item.id === state.activeCourseId)
      return course ? course.modules.filter(module => module.bookmarked).length : 0
    },
    pendingReviewCount: state => state.reviewQueue.filter(item => item.status !== 'done').length,
    historyPreview: state => state.actionHistory.slice(0, 6),
    studyHealth: state => ({
      progress: computeAverageProgress(state.courses),
      mastery: computeAverageMastery(state.courses),
      completedModules: totalCompletedModules(state.courses),
      totalModules: totalModules(state.courses),
    }),
  },
  actions: {
    markAppExit () {
      this.refreshOnNextEntry = true
    },
    async prepareEntry () {
      // Do not pass force:true, let initializeSession decide whether to refresh
      if (!this.sessionReady || this.refreshOnNextEntry) {
        await this.initializeSession()
      }
    },
    async initializeSession ({ force = false } = {}) {
      if (!force && this.sessionReady && !this.refreshOnNextEntry) {
        return
      }
      this.loading = true
      this.error = ''
      try {
        resetLearningHubMockSession()
        const dashboard = await fetchLearningDashboard()
        this.sessionTag = dashboard.sessionTag || ''
        this.sessionSeed = Number(dashboard.sessionSeed || 0)
        this.localModeMessage = dashboard.localModeMessage || ''
        this.studyPath = dashboard.studyPath || 'System Improvement'
        this.goal = Number(dashboard.goal || 60)
        this.courses = sanitizeCourses(dashboard.courses || [])
        this.focusCourseId = deriveFocusCourseId(this.courses)
        this.activeCourseId = this.focusCourseId
        this.notes = dashboard.notes || {}
        this.reviewQueue = dashboard.reviewQueue || []
        this.reviewCompletedCount = this.reviewQueue.filter(item => item.status === 'done').length
        this.heatmap = dashboard.heatmap || []
        this.streakDays = Number(dashboard.streakDays || 0)
        this.challengeStatus = dashboard.challenge?.status || 'pending'
        this.challenge = dashboard.challenge || null
        this.peerBenchmark = dashboard.peerBenchmark || null
        this.peerBenchmarkViewed = 0
        this.guideCards = dashboard.guideCards || []
        this.flashcardCount = Number(dashboard.flashcardCount || 0)
        this.weekPlan = dashboard.weekPlan || []
        this.roadmapTaskCount = this.weekPlan.length
        this.quiz = {
          questions: [],
          answers: {},
          score: 0,
          loaded: false,
          explanationViewed: {},
        }
        this.actionHistory = []
        this.restoredCount = 0
        this.historyViewCount = 0
        this.retryWrongCount = 0
        this.suggestionViewedCount = 0
        this.studySuggestion = ''
        this.flashcardCount = Number(dashboard.flashcardCount || 0)
        this.adaptiveQuizRuns = 0
        this.freezeTokenUsed = 0
        this.retryDifficulty = 'normal'
        this.appliedSuggestionCount = 0
        this.masteryByModule = {}
        this.reviewIntervalMode = '3d'
        this.spacedPlanMode = '3d'
        this.challengeReportViewed = 0
        this.lastActionText = `${this.sessionTag} loaded · ${nowText()}`
        this.activityFeed = dashboard.activityFeed || []
        this.validationMessage = ''
        this.sessionReady = true
        this.refreshOnNextEntry = false
        syncDerivedState(this)
        eventBus.emit('apps:learning-hub:load_courses', {
          sessionTag: this.sessionTag,
          courseCount: this.courses.length,
        })
      } catch (error) {
        this.error = error?.message || 'Failed to initialize learning hub'
      } finally {
        this.loading = false
      }
    },
    async loadCourses (options = {}) {
      await this.initializeSession({ force: options?.fresh !== false })
      eventBus.emit('apps:learning-hub:refresh_courses', {
        sessionTag: this.sessionTag,
      })
    },
    async loadCourseDetail (id) {
      if (!this.sessionReady) {
        await this.prepareEntry()
      }
      const current = this.courses.find(course => course.id === id)
      if (current?.modules?.length) {
        this.activeCourseId = id
        return current
      }
      const detail = await fetchCourseDetail(id)
      if (!detail) {
        return null
      }
      const exists = this.courses.findIndex(course => course.id === id)
      if (exists === -1) {
        this.courses = sanitizeCourses([...this.courses, detail])
      } else {
        this.courses[exists] = sanitizeCourses([detail])[0]
      }
      syncDerivedState(this)
      return this.activeCourse
    },
    startCourse (id) {
      this.activeCourseId = id
      if (!this.focusCourseId) {
        this.focusCourseId = id
      }
      eventBus.emit('apps:learning-hub:start_course', { courseId: id })
      eventBus.emit('apps:learning-hub:read_first_course', { courseId: id })
    },
    selectPath (path) {
      recordSnapshot(this, {
        title: `Switch study path to ${path}`,
        detail: 'Course sorting, focus course and suggestion cards will update accordingly.',
        route: '/apps/learning-hub',
      })
      this.studyPath = path
      syncDerivedState(this)
      this.lastActionText = `Switched to ${path}`
      pushActivity(this, 'Study path switched', `Current path: ${path}`)
      eventBus.emit('apps:learning-hub:select_path', { path })
    },
    completeModule (moduleId) {
      const course = this.activeCourse
      if (!course) {
        return false
      }
      const module = course.modules.find(item => item.id === moduleId)
      if (!module || module.status === 'done') {
        return false
      }
      recordSnapshot(this, {
        title: `Completed ${module.title}`,
        detail: 'Course progress, review queue and challenge progress will update accordingly.',
        route: `/apps/learning-hub/course/${course.id}`,
      })
      module.status = 'done'
      module.reviewDue = false
      module.mastery = Math.min(100, Math.max(72, Number(module.mastery || 0) + 18))
      course.noteCount = Number(course.noteCount || 0) + 1
      this.reviewQueue = upsertReviewItem(this.reviewQueue, {
        id: `review-${module.id}`,
        courseId: course.id,
        moduleId: module.id,
        title: `${course.title} · ${module.title}`,
        reason: 'Module completed, recommend a consolidation review',
        priority: 'high',
        dueLabel: 'Today',
        status: 'todo',
      })
      syncDerivedState(this)
      this.lastActionText = `Completed ${module.title}, 1 item added to review queue`
      pushActivity(this, 'Module completed', `${course.title} · ${module.title}`)
      eventBus.emit('apps:learning-hub:complete_module', { moduleId, courseId: course.id })
      if (course.modules.every(item => item.status === 'done')) {
        eventBus.emit('apps:learning-hub:complete_course_modules', {
          courseId: course.id,
          moduleIds: course.modules.map(item => item.id),
        })
      }
      return true
    },
    toggleBookmark (moduleId) {
      const course = this.activeCourse
      if (!course) {
        return false
      }
      const module = course.modules.find(item => item.id === moduleId)
      if (!module) {
        return false
      }
      recordSnapshot(this, {
        title: `${module.bookmarked ? 'Remove bookmark' : 'Bookmark'} ${module.title}`,
        detail: 'Module bookmark status affects subsequent reviews and flashcard generation.',
        route: `/apps/learning-hub/course/${course.id}`,
      })
      module.bookmarked = !module.bookmarked
      syncDerivedState(this)
      this.lastActionText = module.bookmarked ? `Bookmarked ${module.title}` : `Removed bookmark ${module.title}`
      pushActivity(this, module.bookmarked ? 'Module bookmarked' : 'Bookmark removed', `${course.title} · ${module.title}`)
      eventBus.emit('apps:learning-hub:toggle_bookmark', { moduleId, bookmarked: module.bookmarked })
      return true
    },
    addNote (moduleId, note) {
      const text = String(note || '').trim()
      if (!text) {
        return false
      }
      const course = this.activeCourse
      const module = course?.modules?.find(item => item.id === moduleId)
      recordSnapshot(this, {
        title: `Save note: ${module?.title || 'Current module'}`,
        detail: 'Notes affect flashcard generation and learning suggestions.',
        route: `/apps/learning-hub/course/${course?.id || ''}`,
      })
      this.notes = { ...this.notes, [moduleId]: text }
      if (module) {
        module.notesCount = Number(module.notesCount || 0) + 1
        course.noteCount = Number(course.noteCount || 0) + 1
      }
      syncDerivedState(this)
      this.lastActionText = `Note saved: ${module?.title || 'Current module'}`
      pushActivity(this, 'Learning note updated', text.slice(0, 28))
      eventBus.emit('apps:learning-hub:add_note', { moduleId })
      return true
    },
    setGoal (minutes) {
      this.goal = Number(minutes || 0)
      eventBus.emit('apps:learning-hub:set_goal', { minutes: this.goal })
    },
    completeReview (reviewId) {
      const target = this.reviewQueue.find(item => item.id === reviewId)
      if (!target || target.status === 'done') {
        return false
      }
      recordSnapshot(this, {
        title: `Complete review: ${target.title}`,
        detail: 'Completing review updates challenge progress and peer comparison.',
        route: '/apps/learning-hub',
      })
      this.reviewQueue = this.reviewQueue.map(item => (item.id === reviewId ? { ...item, status: 'done' } : item))
      this.reviewCompletedCount = this.reviewQueue.filter(item => item.status === 'done').length
      syncDerivedState(this)
      this.lastActionText = `Review completed: ${target.title}`
      pushActivity(this, 'Review item completed', target.title)
      eventBus.emit('apps:learning-hub:complete_review', {
        reviewId,
        courseId: target.courseId,
        count: this.reviewCompletedCount,
      })
      const remainingForCourse = this.reviewQueue.filter(item => item.courseId === target.courseId && item.status !== 'done')
      if (remainingForCourse.length === 0) {
        eventBus.emit('apps:learning-hub:complete_course_reviews', {
          courseId: target.courseId,
          completedReviewIds: this.reviewQueue.filter(item => item.courseId === target.courseId && item.status === 'done').map(item => item.id),
        })
      }
      return true
    },
    async loadQuiz (courseId) {
      if (!this.sessionReady) {
        await this.prepareEntry()
      }
      this.startCourse(courseId)
      this.quiz.loaded = false
      this.quiz.questions = await fetchQuiz(courseId)
      this.quiz.answers = {}
      this.quiz.score = 0
      this.quiz.explanationViewed = {}
      this.studySuggestion = ''
      this.quiz.loaded = true
    },
    buildWeekRoadmap (tasks = []) {
      const list = (tasks || []).filter(Boolean).slice(0, 7)
      recordSnapshot(this, {
        title: 'Generate weekly study roadmap',
        detail: 'Week plan, suggestion cards and challenge panel will refresh accordingly.',
        route: '/apps/learning-hub',
      })
      this.weekPlan = list
      this.roadmapTaskCount = list.length
      syncDerivedState(this)
      this.lastActionText = `${list.length} week plan items generated`
      pushActivity(this, 'Week plan updated', list.join(' / ') || 'Empty plan')
      eventBus.emit('apps:learning-hub:build_week_roadmap', {
        count: this.roadmapTaskCount,
      })
      return this.roadmapTaskCount
    },
    buildWeekPlan (tasks = []) {
      const count = this.buildWeekRoadmap(tasks)
      eventBus.emit('apps:learning-hub:build_week_plan', { count })
      return count
    },
    generateFlashcards (moduleIds = []) {
      const requestedModuleIds = [...new Set((moduleIds || []).filter(Boolean))]
      const count = Math.max(1, requestedModuleIds.length || this.completedModules || 1)
      recordSnapshot(this, {
        title: `Generate ${count} flashcards`,
        detail: 'Flashcard count and suggestion cards will update accordingly.',
        route: `/apps/learning-hub/course/${this.activeCourseId}`,
      })
      this.flashcardCount += count
      syncDerivedState(this)
      this.lastActionText = `${count} flashcards generated`
      pushActivity(this, 'Flashcards generated', `Total: ${this.flashcardCount}`)
      eventBus.emit('apps:learning-hub:generate_flashcards', {
        count,
        total: this.flashcardCount,
        courseId: this.activeCourseId,
        moduleIds: requestedModuleIds,
      })
      return this.flashcardCount
    },
    runAdaptiveQuiz (level = 'normal') {
      this.adaptiveQuizRuns += 1
      this.retryDifficulty = level
      this.validationMessage = `Adaptive quiz started with ${level === 'hard' ? 'hard' : (level === 'easy' ? 'easy' : 'normal')} difficulty.`
      eventBus.emit('apps:learning-hub:run_adaptive_quiz', {
        level,
        count: this.adaptiveQuizRuns,
      })
      return this.adaptiveQuizRuns
    },
    setRetryDifficulty (level = 'normal') {
      this.retryDifficulty = level
      eventBus.emit('apps:learning-hub:set_retry_difficulty', { level })
    },
    answerQuestion (questionId, answer) {
      const question = this.quiz.questions.find(item => item.id === questionId)
      if (!question) {
        return false
      }
      this.quiz.answers = { ...this.quiz.answers, [questionId]: answer }
      eventBus.emit('apps:learning-hub:answer_question', {
        questionId,
        correct: question.answer === answer,
      })
      return true
    },
    viewExplanation (questionId) {
      if (!questionId || this.quiz.explanationViewed[questionId]) {
        return
      }
      this.quiz.explanationViewed = { ...this.quiz.explanationViewed, [questionId]: true }
      this.explanationViewedCount += 1
      eventBus.emit('apps:learning-hub:view_explanation', { questionId })
    },
    async submitQuiz () {
      if (!this.quiz.loaded) {
        return 0
      }
      recordSnapshot(this, {
        title: 'Submit course quiz',
        detail: 'Quiz score, learning suggestions and review queue will update accordingly.',
        route: `/apps/learning-hub/quiz/${this.activeCourseId}`,
      })
      const total = this.quiz.questions.length
      const correct = this.quiz.questions.filter(question => this.quiz.answers[question.id] === question.answer).length
      const score = total ? Math.round((correct / total) * 100) : 0
      this.quiz.score = score
      const wrongQuestions = this.quiz.questions.filter(question => this.quiz.answers[question.id] !== question.answer)
      for (const question of wrongQuestions) {
        const course = this.activeCourse
        this.reviewQueue = upsertReviewItem(this.reviewQueue, {
          id: `review-${question.id}`,
          courseId: course?.id || '',
          moduleId: question.moduleId || '',
          title: `${course?.title || 'Course'} · Wrong answer review`,
          reason: `Wrong: ${question.text.slice(0, 18)}...`,
          priority: 'high',
          dueLabel: 'Tonight',
          status: 'todo',
        })
      }
      this.studySuggestion
        = score >= 85
          ? 'Recommend continuing with hard difficulty questions and organizing current module into 3 flashcards.'
          : (score >= 60
              ? 'Go back to modules related to wrong answers, complete 1 targeted review before retesting for better stability.'
              : 'Better to review core modules first, then do a 5-question mini quiz. Do not rush through the full test.')
      await saveProgress({ courseId: this.activeCourseId, score })
      syncDerivedState(this)
      this.lastActionText = `Quiz submitted, score ${score}`
      pushActivity(this, 'Quiz completed', `Score: ${score}`)
      eventBus.emit('apps:learning-hub:submit_quiz', {
        score,
        courseId: this.activeCourseId,
        questionIds: this.quiz.questions.map(question => question.id),
        wrongQuestionIds: wrongQuestions.map(question => question.id),
        answerCount: Object.keys(this.quiz.answers).length,
      })
      return score
    },
    retryWrongQuestions (questionIds = []) {
      const ids = [...new Set(questionIds.filter(Boolean))]
      if (ids.length === 0) {
        return 0
      }
      recordSnapshot(this, {
        title: 'Enter wrong answer review',
        detail: 'Quiz questions will switch to wrong answer subset.',
        route: `/apps/learning-hub/quiz/${this.activeCourseId}`,
      })
      this.quiz.questions = this.quiz.questions.filter(question => ids.includes(question.id)).slice(0, this.retryDifficulty === 'hard' ? 8 : (this.retryDifficulty === 'easy' ? 3 : 5))
      this.quiz.answers = {}
      this.quiz.score = 0
      this.quiz.explanationViewed = {}
      this.retryWrongCount += 1
      this.lastActionText = `Wrong answer review started, ${this.quiz.questions.length} questions`
      pushActivity(this, 'Wrong answer review started', `Questions: ${this.quiz.questions.length}`)
      eventBus.emit('apps:learning-hub:retry_wrong_questions', {
        count: this.quiz.questions.length,
        retryCount: this.retryWrongCount,
        difficulty: this.retryDifficulty,
        courseId: this.activeCourseId,
        requestedQuestionIds: ids,
        questionIds: this.quiz.questions.map(question => question.id),
      })
      return this.quiz.questions.length
    },
    viewStudySuggestion () {
      if (!this.studySuggestion) {
        return ''
      }
      this.suggestionViewedCount += 1
      eventBus.emit('apps:learning-hub:view_study_suggestion', {
        count: this.suggestionViewedCount,
      })
      return this.studySuggestion
    },
    applyStudySuggestion () {
      if (!this.studySuggestion) {
        return false
      }
      recordSnapshot(this, {
        title: 'Apply learning suggestion',
        detail: 'Will automatically add 1 week plan item and update focus course.',
        route: `/apps/learning-hub/quiz/${this.activeCourseId}`,
      })
      this.appliedSuggestionCount += 1
      const suggestionTask = this.quiz.score >= 85 ? 'Challenge hard mini quiz' : 'Review wrong answers'
      this.weekPlan = [suggestionTask, ...this.weekPlan].slice(0, 7)
      this.roadmapTaskCount = this.weekPlan.length
      syncDerivedState(this)
      this.lastActionText = 'Learning suggestion applied to week plan'
      pushActivity(this, 'Learning suggestion applied', suggestionTask)
      eventBus.emit('apps:learning-hub:apply_study_suggestion', {
        count: this.appliedSuggestionCount,
      })
      return true
    },
    rateMastery (moduleId, score = 3) {
      if (!moduleId) {
        return false
      }
      const value = Math.max(1, Math.min(5, Number(score) || 3))
      this.masteryByModule = { ...this.masteryByModule, [moduleId]: value }
      eventBus.emit('apps:learning-hub:rate_mastery', {
        moduleId,
        score: value,
      })
      return true
    },
    setReviewInterval (mode = '3d') {
      this.reviewIntervalMode = mode
      this.setSpacedPlan(mode)
      eventBus.emit('apps:learning-hub:set_review_interval', { mode })
    },
    setSpacedPlan (mode = '3d') {
      this.spacedPlanMode = mode
      eventBus.emit('apps:learning-hub:set_spaced_plan', { mode })
    },
    viewPeerBenchmark () {
      this.peerBenchmarkViewed += 1
      this.peerBenchmark = createPeerBenchmark(this)
      eventBus.emit('apps:learning-hub:view_peer_benchmark', {
        score: this.quiz.score,
        streakDays: this.streakDays,
        count: this.peerBenchmarkViewed,
      })
      return this.peerBenchmark
    },
    useStreakFreeze () {
      recordSnapshot(this, {
        title: 'Use streak freeze card',
        detail: 'Only preserves streak, does not add extra progress or mastery.',
        route: '/apps/learning-hub/challenge',
      })
      this.freezeTokenUsed += 1
      this.validationMessage = 'Streak freeze card used: streak preserved, but no extra learning progress added.'
      pushActivity(this, 'Streak freeze card used', `Total: ${this.freezeTokenUsed} times`)
      eventBus.emit('apps:learning-hub:use_streak_freeze', {
        count: this.freezeTokenUsed,
      })
      return this.freezeTokenUsed
    },
    viewChallengeReport () {
      this.challengeReportViewed += 1
      eventBus.emit('apps:learning-hub:view_challenge_report', {
        count: this.challengeReportViewed,
      })
      return {
        status: this.challengeStatus,
        completed: totalCompletedModules(this.courses),
        quiz: this.quiz.score,
        reviews: this.reviewCompletedCount,
      }
    },
    async submitWeeklyChallenge (payload = {}) {
      recordSnapshot(this, {
        title: 'Submit weekly challenge',
        detail: 'Challenge status will refresh based on current actual progress.',
        route: '/apps/learning-hub/challenge',
      })
      const completed = Number(this.challenge?.progress || 0) >= Number(this.challenge?.target || 0)
      const result = await submitChallenge({
        ...payload,
        completed,
        challengeId: this.challenge?.id,
        sessionTag: this.sessionTag,
      })
      this.challengeStatus = result.status
      if (this.challenge) {
        this.challenge.status = completed ? 'passed' : 'pending'
      }
      this.lastActionText = completed ? 'Weekly challenge passed' : 'Weekly challenge not yet passed'
      pushActivity(this, 'Weekly challenge submitted', completed ? 'Result: Passed' : 'Result: Pending action')
      eventBus.emit('apps:learning-hub:submit_challenge', {
        status: result.status,
      })
      return result
    },
    viewHistory () {
      this.historyViewCount += 1
      eventBus.emit('apps:learning-hub:view_history', {
        count: this.historyViewCount,
      })
    },
    restoreAction (snapshotId = '') {
      const entry = this.actionHistory.find(item => item.id === snapshotId)
      if (!entry) {
        return ''
      }
      restoreSnapshot(this, entry.before)
      syncDerivedState(this)
      this.restoredCount += 1
      this.lastActionText = `Restored to: ${entry.title}`
      pushActivity(this, 'Learning session restored', entry.title)
      eventBus.emit('apps:learning-hub:restore_action', {
        snapshotId,
        restoredCount: this.restoredCount,
      })
      return entry.route || '/apps/learning-hub'
    },
    restoreLatestAction () {
      return this.restoreAction(this.actionHistory[0]?.id || '')
    },
    async enrollLearningPath (pathId) {
      // Function removed: learning paths feature has been deprecated
      console.warn('enrollLearningPath is deprecated')
    },
    async postDiscussion (payload) {
      const result = await postDiscussionTopic(payload)
      if (result.status === 'ok') {
        this.discussionTopics.unshift({
          id: result.topic.id,
          title: result.topic.title,
          content: result.topic.content,
          courseTitle: (this.courses.find(c => c.id === payload?.courseId) || {}).title || 'General',
          author: { name: 'Zhang San', avatar: 'Z', level: 'L4' },
          createdAt: Date.now(),
          views: 0,
          replies: [],
          tags: payload?.tags || ['New Topic'],
          isPinned: false,
        })
      }
      pushActivity(this, 'Discussion topic posted', payload?.title || '')
      eventBus.emit('apps:learning-hub:post_discussion', { topicId: result.topic?.id })
    },
    async postDiscussionReply (payload) {
      const result = await postDiscussionReply(payload)
      if (result.status === 'ok') {
        const topic = this.discussionTopics.find(t => t.id === payload?.topicId)
        if (topic) {
          topic.replies.push({
            id: result.reply.id,
            content: result.reply.content,
            author: { name: 'Zhang San', avatar: 'Z', level: 'L4' },
            createdAt: Date.now(),
            likes: result.reply.likes || 0,
          })
        }
      }
      eventBus.emit('apps:learning-hub:post_discussion_reply', { replyId: result.reply?.id })
    },
    addMyNote (payload) {
      const course = this.courses.find(c => c.id === payload?.courseId)
      const module = course?.modules?.find(m => m.id === payload?.moduleId)
      const note = {
        id: `note-${Date.now()}-${randomInt(0, 0xFF_FF_FF, sessionRng).toString(16).slice(2, 6)}`,
        courseId: payload?.courseId || '',
        moduleId: payload?.moduleId || '',
        courseTitle: course?.title || '',
        moduleTitle: module?.title || '',
        content: payload?.content || '',
        tags: payload?.tags || [],
        createdAt: Date.now(),
        highlighted: false,
      }
      this.myNotes.push(note)
      pushActivity(this, 'Note saved', note.content.slice(0, 28))
      eventBus.emit('apps:learning-hub:add_my_note', { noteId: note.id })
    },
    toggleNoteHighlight (noteId) {
      const note = this.myNotes.find(n => n.id === noteId)
      if (note) {
        note.highlighted = !note.highlighted
      }
      eventBus.emit('apps:learning-hub:toggle_note_highlight', { noteId })
    },
    deleteMyNote (noteId) {
      this.myNotes = this.myNotes.filter(n => n.id !== noteId)
      eventBus.emit('apps:learning-hub:delete_my_note', { noteId })
    },
    async claimCertificate (certId) {
      // Function removed: certificates feature has been deprecated
      console.warn('claimCertificate is deprecated')
    },
    async updateStudyPlanSetting (payload) {
      // Function removed: study plans feature has been deprecated
      console.warn('updateStudyPlanSetting is deprecated')
    },
    toggleWeeklyTarget (idx) {
      // Function removed: study plans feature has been deprecated
      console.warn('toggleWeeklyTarget is deprecated')
    },
    async addCustomCourse (payload) {
      const result = await createCustomCourse(payload)
      if (result.status === 'ok' && result.course) {
        this.courses = sanitizeCourses([result.course, ...this.courses])
        syncDerivedState(this)
        this.lastActionText = `Custom course created: ${result.course.title}`
        pushActivity(this, 'Custom course created', result.course.title)
        eventBus.emit('apps:learning-hub:add_custom_course', { courseId: result.course.id })
        return result.course
      }
      return null
    },
  },
})

eventBus.on('controller:collect', ({ app }) => {
  if (app !== 'learning-hub') {
    return
  }
  const store = useLearningHubStore()
  eventBus.emit('task:collected', {
    app: 'learning-hub',
    state: {
      sessionTag: store.sessionTag,
      courseId: store.activeCourseId,
      focusCourseId: store.focusCourseId,
      completedModules: store.completedModules,
      bookmarkCount: store.bookmarkCount,
      goal: store.goal,
      quizScore: store.quiz.score,
      studyPath: store.studyPath,
      streakDays: store.streakDays,
      reviewCompletedCount: store.reviewCompletedCount,
      explanationViewedCount: store.explanationViewedCount,
      challengeStatus: store.challengeStatus,
      challengeProgress: store.challenge ? `${store.challenge.progress}/${store.challenge.target}` : '0/0',
      retryWrongCount: store.retryWrongCount,
      suggestionViewedCount: store.suggestionViewedCount,
      weekPlanTaskCount: store.weekPlan.length,
      roadmapTaskCount: store.roadmapTaskCount,
      flashcardCount: store.flashcardCount,
      adaptiveQuizRuns: store.adaptiveQuizRuns,
      spacedPlanMode: store.spacedPlanMode,
      peerBenchmarkViewed: store.peerBenchmarkViewed,
      peerBenchmarkDelta: Number(store.peerBenchmark?.delta || 0),
      freezeTokenUsed: store.freezeTokenUsed,
      retryDifficulty: store.retryDifficulty,
      appliedSuggestionCount: store.appliedSuggestionCount,
      masteryAverage: Object.keys(store.masteryByModule).length > 0
        ? Math.round(
          (Object.values(store.masteryByModule).reduce((sum, value) => sum + Number(value || 0), 0)
            / Object.keys(store.masteryByModule).length) * 100,
        ) / 100
        : 0,
      reviewIntervalMode: store.reviewIntervalMode,
      challengeReportViewed: store.challengeReportViewed,
      pendingReviewCount: store.pendingReviewCount,
      restoredCount: store.restoredCount,
      historyCount: store.actionHistory.length,
    },
  })
})
