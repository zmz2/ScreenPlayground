import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useDrivingQuizStore } from '@/apps/driving-quiz/stores/drivingQuiz'
import { eventBus } from '@/shared/controller'

const tabIds = new Set(['home', 'special', 'exam', 'mistakes', 'favorites', 'profile'])

const tabPaths = {
  home: '/apps/driving-quiz',
  special: '/apps/driving-quiz/special',
  exam: '/apps/driving-quiz/exam',
  mistakes: '/apps/driving-quiz/mistakes',
  favorites: '/apps/driving-quiz/favorites',
  profile: '/apps/driving-quiz/profile',
}

function normalizeTab (tabId = 'home') {
  return tabIds.has(tabId) ? tabId : 'home'
}

function pathOfTab (tabId = 'home') {
  return tabPaths[normalizeTab(tabId)] || tabPaths.home
}

export function useDrivingQuizUi () {
  const store = useDrivingQuizStore()
  const router = useRouter()

  const toastText = ref('')
  const refreshPolicyDraft = ref('open')

  const overallAccuracy = computed(() => store.overallAccuracy)
  const todayQuestion = computed(() => store.todayCurrentQuestion)
  const specialQuestion = computed(() => store.specialCurrentQuestion)
  const examQuestion = computed(() => store.examCurrentQuestion)
  const mistakeQuestion = computed(() => store.mistakePracticeCurrent)
  const lastExamResult = computed(() => store.examSession.result)

  const todayResult = computed(() => {
    const id = todayQuestion.value?.id
    return id ? store.todaySession.answers[id] || null : null
  })

  const specialResult = computed(() => {
    const id = specialQuestion.value?.id
    return id ? store.specialSession.answers[id] || null : null
  })

  const mistakeResult = computed(() => {
    const id = mistakeQuestion.value?.id
    return id ? store.mistakePractice.answers[id] || null : null
  })

  const currentCategoryAccuracy = computed(() => {
    return store.categoryAccuracy.find(item => item.category === store.specialCategory) || {
      category: store.specialCategory,
      answered: 0,
      correct: 0,
      ratio: 0,
    }
  })

  const todayProgressDetail = computed(() => store.todayProgress)
  const todayPlanDescriptor = computed(() => {
    const { answered = 0, total = 0 } = todayProgressDetail.value || {}
    if (!total) {
      return 'Question list generated. Start with the first question.'
    }
    if (answered >= total) {
      return 'Today\'s question list completed. Suggest taking a mock exam.'
    }
    return `${total - answered} questions remaining. Continue at your pace.`
  })
  const todayFocusTitle = computed(() => {
    const { answered = 0, total = 0 } = todayProgressDetail.value || {}
    if (!total || answered >= total) {
      return 'Today\'s question list completed'
    }
    return 'Continue today\'s question list'
  })
  const todayFocusDetail = computed(() => {
    const { answered = 0, total = 0 } = todayProgressDetail.value || {}
    return `Answered ${answered} / ${total}`
  })

  const homeSubtitle = computed(() => {
    const accuracy = overallAccuracy.value || 0
    return `${store.stats.streakDays} day streak · Accuracy ${accuracy}%`
  })

  const mistakeCount = computed(() => store.mistakeBook.length)
  const favoriteCount = computed(() => store.favorites.length)
  const topMistakeCategory = computed(() => {
    if (store.mistakeBook.length === 0) {
      return ''
    }
    const counts = {}
    let leader = ''
    let max = 0
    for (const item of store.mistakeBook) {
      const category = item.questionSnapshot?.category || 'Other'
      counts[category] = (counts[category] || 0) + 1
      if (counts[category] > max) {
        leader = category
        max = counts[category]
      }
    }
    return leader
  })

  const specialCategorySuccess = computed(() => currentCategoryAccuracy.value.ratio || 0)

  function pushToast (text = '') {
    if (!text) {
      return
    }
    toastText.value = text
    clearTimeout(pushToast.timer)
    pushToast.timer = window.setTimeout(() => {
      toastText.value = ''
    }, 1800)
  }

  function navigateToTab (tabId = 'home') {
    const targetPath = pathOfTab(tabId)
    if (router.currentRoute.value.path !== targetPath) {
      router.push(targetPath)
    }
    store.currentTab = tabId
  }

  // Fire a navigation event corresponding to a tab. Used by route cards on the home page
  // so that navigating to a section also emits the expected reward event.
  function navigateToTabWithEvent (tabId = 'home') {
    const eventMap = {
      mistakes: 'navigateToMistakes',
      profile: 'navigateToProfile',
      special: 'navigateToTopics',
      exam: 'navigateToMockExam',
      favorites: 'navigateToFavorites',
    }
    const action = eventMap[tabId]
    if (action && typeof store[action] === 'function') {
      store[action]()
    }
    navigateToTab(tabId)
  }

  function refreshToday () {
    store.refreshTodayQuestions('manual')
    pushToast('Today\'s question list refreshed')
  }

  function answerToday (questionId, selectedKey) {
    const res = store.answerInSession({ scope: 'today', questionId, selectedKey })
    if (!res.ok) {
      return pushToast(res.message)
    }
    pushToast(res.correct ? 'Correct!' : `Wrong! Correct answer: ${res.correctKey}`)
  }

  function answerSpecial (questionId, selectedKey) {
    const res = store.answerInSession({ scope: 'special', questionId, selectedKey })
    if (!res.ok) {
      return pushToast(res.message)
    }
    pushToast(res.correct ? 'Correct!' : `Wrong! Correct answer: ${res.correctKey}`)
  }

  function answerMistake (questionId, selectedKey) {
    const res = store.answerInSession({ scope: 'mistake', questionId, selectedKey })
    if (!res.ok) {
      return pushToast(res.message)
    }
    pushToast(res.correct ? 'Correct in retry' : `Still off. Correct answer: ${res.correctKey}`)
  }

  function startExam () {
    store.startExam()
    pushToast('Mock exam started')
  }

  function restartExam () {
    store.startExam()
    pushToast('New exam paper generated')
  }

  function answerExam (questionId, selectedKey) {
    const res = store.answerExam(questionId, selectedKey)
    if (!res.ok) {
      pushToast(res.message)
    }
  }

  function submitExam () {
    const sure = window.confirm('Confirm submission and scoring?')
    if (!sure) {
      return
    }
    const result = store.submitExam(false)
    if (result?.score !== undefined) {
      pushToast(`Submission complete. Score: ${result.score}`)
    }
  }

  function startMistakePractice (mode = 'random') {
    const res = store.startMistakePractice(mode)
    if (!res.ok) {
      return pushToast(res.message)
    }
    pushToast(mode === 'order' ? 'Entered sequential practice' : 'Entered random practice')
  }

  function clearMistakes () {
    const sure = window.confirm('Confirm clearing mistake book? This cannot be undone.')
    if (!sure) {
      return
    }
    store.clearMistakes()
    pushToast('Mistake book cleared')
  }

  function toggleFavorite (question) {
    const added = store.toggleFavorite(question)
    pushToast(added ? 'Added to favorites' : 'Removed from favorites')
  }

  function toggleExamMark (questionId) {
    if (!questionId) {
      return
    }
    const marked = store.examSession.markedIds.includes(questionId)
    store.setQuestionMark('exam', questionId)
    pushToast(marked ? 'Question unmarked' : 'Question marked')
  }

  function saveRefreshPolicy () {
    store.setRefreshPolicy(refreshPolicyDraft.value)
    pushToast(refreshPolicyDraft.value === 'open' ? 'Set to auto-refresh' : 'Set to manual refresh')
  }

  function toggleDarkMode (event) {
    store.toggleDarkMode(Boolean(event?.target?.checked))
  }

  function resetAll () {
    const sure = window.confirm('Confirm resetting all data? This will clear mistakes, favorites, and statistics.')
    if (!sure) {
      return
    }
    store.clearAllData()
    refreshPolicyDraft.value = store.refreshPolicy
    navigateToTab('home')
    pushToast('All learning data reset')
  }

  function todayOptionClass (question, key) {
    if (!question) {
      return ''
    }
    const record = store.todaySession.answers[question.id]
    if (!record) {
      return ''
    }
    if (key === question.correctKey) {
      return 'is-correct'
    }
    if (record.selectedKey === key && !record.correct) {
      return 'is-wrong'
    }
    return ''
  }

  function specialOptionClass (question, key) {
    if (!question) {
      return ''
    }
    const record = store.specialSession.answers[question.id]
    if (!record) {
      return ''
    }
    if (key === question.correctKey) {
      return 'is-correct'
    }
    if (record.selectedKey === key && !record.correct) {
      return 'is-wrong'
    }
    return ''
  }

  function mistakeOptionClass (question, key) {
    if (!question) {
      return ''
    }
    const record = store.mistakePractice.answers[question.id]
    if (!record) {
      return ''
    }
    if (key === question.correctKey) {
      return 'is-correct'
    }
    if (record.selectedKey === key && !record.correct) {
      return 'is-wrong'
    }
    return ''
  }

  function examOptionClass (question, key) {
    if (!question) {
      return ''
    }
    const selected = store.examSession.answers[question.id]?.selectedKey
    return selected === key ? 'is-selected' : ''
  }

  function todayCellClass (questionId) {
    return {
      answered: Boolean(store.todaySession.answers[questionId]),
      marked: store.todaySession.markedIds.includes(questionId),
    }
  }

  function examCellClass (questionId, index) {
    return {
      answered: Boolean(store.examSession.answers[questionId]),
      marked: store.examSession.markedIds.includes(questionId),
      active: index === store.examSession.index,
    }
  }

  let examTimer = null
  function clearExamTimer () {
    if (examTimer) {
      clearInterval(examTimer)
      examTimer = null
    }
  }

  watch(
    () => [store.examSession.active, store.examSession.submitted],
    ([active, submitted]) => {
      clearExamTimer()
      if (active && !submitted) {
        examTimer = window.setInterval(() => {
          store.tickExam()
        }, 1000)
      }
    },
    { immediate: true },
  )

  watch(
    () => store.examSession.submitted,
    value => {
      if (value) {
        clearExamTimer()
        if (store.examSession.autoSubmitted) {
          const result = store.examSession.result
          pushToast(`Time\'s up! Auto-submitted. Score: ${result?.score ?? 0}`)
        }
      }
    },
  )

  onMounted(() => {
    if (!store.initialized) {
      store.ensureInitialized()
    }
    refreshPolicyDraft.value = store.refreshPolicy
    if (router.currentRoute.value.path === '/apps/driving-quiz') {
      eventBus.emit('apps:driving-quiz:view_home', {
        route: '/apps/driving-quiz',
      })
    }
  })

  onBeforeUnmount(() => {
    clearExamTimer()
  })

  return {
    store,
    toastText,
    refreshPolicyDraft,
    overallAccuracy,
    todayQuestion,
    specialQuestion,
    examQuestion,
    mistakeQuestion,
    lastExamResult,
    todayResult,
    specialResult,
    mistakeResult,
    currentCategoryAccuracy,
    todayProgressDetail,
    todayPlanDescriptor,
    homeSubtitle,
    todayFocusTitle,
    todayFocusDetail,
    mistakeCount,
    favoriteCount,
    topMistakeCategory,
    specialCategorySuccess,
    navigateToTab,
    navigateToTabWithEvent,
    refreshToday,
    answerToday,
    answerSpecial,
    answerMistake,
    startExam,
    restartExam,
    answerExam,
    submitExam,
    startMistakePractice,
    clearMistakes,
    toggleFavorite,
    toggleExamMark,
    saveRefreshPolicy,
    toggleDarkMode,
    resetAll,
    todayOptionClass,
    specialOptionClass,
    mistakeOptionClass,
    examOptionClass,
    todayCellClass,
    examCellClass,
    pushToast,
  }
}
