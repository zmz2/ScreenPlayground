import { defineStore } from 'pinia'
import { createHabit, fetchHabits } from '@/apps/habit/services/mockApi'
import { eventBus } from '@/shared/controller'
import { createSessionRng, pickByRng, randomInt, shuffleByRng } from '@/shared/utils/sessionRandom'

const sessionRng = createSessionRng()
function makeId (prefix = 'mood') {
  return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2)}`
}

// Get local date string YYYY-MM-DD
function getLocalDateStr (date = new Date()) {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export const useHabitStore = defineStore('habit-app', {
  state: () => ({
    habits: [],
    focus: '',
    dayTag: new Date().toDateString(),
    reminderWindow: '19:00-21:00',
    freezeLeft: 2,
    recoverCount: 0,
    duplicateBlockCount: 0,
    cooldownBlockCount: 0,
    moodLogs: [],
    failReasons: {},
    templateAppliedCount: 0,
    checkinTimeBuckets: { morning: 0, noon: 0, evening: 0 },
    pausedHabitIds: [],
    topFailReason: '',
    recoveryPlanViewedCount: 0,
    stackCount: 0,
    missReasonCount: 0,
    adaptiveReminderAdjustments: 0,
    heatmapViewedCount: 0,
    accountabilityCheckins: 0,
    recoveryWizardRuns: 0,
    pointTotal: 0,
    unlockedBadges: [],
    habitTypeMap: {},
    activeDaysMap: {},
    autoSourceMap: {},
    autoCheckinCount: 0,
    rituals: [],
    ritualReflectionCount: 0,
    insightCards: [],
    insightViewCount: 0,
    insightApplyCount: 0,
    pointsUpdateCount: 0,
    habitsCreated: 0,
    completedCheckins: 0,
    loading: false,
    error: '',
    validationMessage: '',
    challenge: {
      weekTarget: 4,
      completed: false,
      checklist: [
        { id: 'c1', text: 'Complete 4 check-ins this week', checked: false },
        { id: 'c2', text: 'Log at least 1 mood entry', checked: false },
        { id: 'c3', text: 'Set 1 reminder window', checked: false },
      ],
    },
    actionHistory: [],
  }),
  getters: {
    doneToday: state => state.habits.filter(h => h.doneToday).length,
    groupStats: state =>
      state.habits.reduce((acc, cur) => {
        acc[cur.group || 'Lifestyle'] = (acc[cur.group || 'Lifestyle'] || 0) + 1
        return acc
      }, {}),
    moodDistribution: state =>
      state.moodLogs.reduce((acc, cur) => {
        acc[cur.mood] = (acc[cur.mood] || 0) + 1
        return acc
      }, {}),
    challengeProgress (state) {
      const checked = state.challenge.checklist.filter(item => item.checked).length
      return Math.round((checked / state.challenge.checklist.length) * 100)
    },
    failReasonCount: state => Object.keys(state.failReasons || {}).length,
    level (state) {
      return Math.max(1, Math.floor(Number(state.pointTotal || 0) / 100) + 1)
    },
  },
  actions: {
    pushHistory (type = 'info', text = '', habitId = '') {
      const message = String(text || '').trim()
      if (!message) {
        return
      }
      this.actionHistory = [
        {
          id: makeId('history'),
          type: String(type || 'info'),
          text: message,
          habitId: String(habitId || ''),
          ts: Date.now(),
        },
        ...this.actionHistory,
      ].slice(0, 120)
    },
    async loadHabits () {
      this.loading = true
      this.error = ''
      try {
        const data = await fetchHabits()
        this.habits = data.habits || []
        this.habitTypeMap = this.habits.reduce((acc, item) => {
          acc[item.id] = item.type || 'positive'
          return acc
        }, {})
        this.activeDaysMap = this.habits.reduce((acc, item) => {
          acc[item.id] = [1, 2, 3, 4, 5, 6, 0]
          return acc
        }, {})
      } catch {
        this.error = 'Failed to load habit data, please try again later.'
      } finally {
        this.loading = false
      }
    },
    async reset () {
      await this.loadHabits()
      this.focus = ''
      this.freezeLeft = 2
      this.recoverCount = 0
      this.duplicateBlockCount = 0
      this.cooldownBlockCount = 0
      this.moodLogs = []
      this.failReasons = {}
      this.templateAppliedCount = 0
      this.checkinTimeBuckets = { morning: 0, noon: 0, evening: 0 }
      this.pausedHabitIds = []
      this.topFailReason = ''
      this.recoveryPlanViewedCount = 0
      this.stackCount = 0
      this.missReasonCount = 0
      this.adaptiveReminderAdjustments = 0
      this.heatmapViewedCount = 0
      this.accountabilityCheckins = 0
      this.recoveryWizardRuns = 0
      this.pointTotal = 0
      this.unlockedBadges = []
      this.habitTypeMap = {}
      this.activeDaysMap = {}
      this.autoSourceMap = {}
      this.autoCheckinCount = 0
      this.rituals = []
      this.ritualReflectionCount = 0
      this.insightCards = []
      this.insightViewCount = 0
      this.insightApplyCount = 0
      this.pointsUpdateCount = 0
      this.reminderWindow = '19:00-21:00'
      this.challenge.completed = false
      this.challenge.checklist = this.challenge.checklist.map(item => ({ ...item, checked: false }))
      this.actionHistory = []
    },
    async addHabit (name, target = 4, note = '', time = 'All Day', group = 'Lifestyle') {
      const title = (name || '').trim()
      if (!title) {
        this.validationMessage = 'Habit name cannot be empty.'
        eventBus.emit('apps:habit:validation_error', { field: 'name', reason: 'required' })
        return false
      }
      const habit = await createHabit({ name: title, target, note, time, group }).catch(() => null)
      if (!habit) {
        return false
      }
      this.habits.unshift(habit)
      this.habitsCreated += 1
      this.habitTypeMap = { ...this.habitTypeMap, [habit.id]: 'positive' }
      this.activeDaysMap = { ...this.activeDaysMap, [habit.id]: [1, 2, 3, 4, 5, 6, 0] }
      this.pushHistory('create', `Created habit: ${habit.name}`, habit.id)
      eventBus.emit('apps:habit:create_habit', { id: habit.id, name: habit.name })
      return true
    },
    setHabitType (id, type = 'positive') {
      const habit = this.habits.find(item => item.id === id)
      if (!habit) {
        return false
      }
      this.habitTypeMap = { ...this.habitTypeMap, [id]: type }
      eventBus.emit('apps:habit:set_type', { id, type })
      return true
    },
    updatePoints (delta = 0, reason = 'manual') {
      const value = Number(delta || 0)
      if (!value) {
        return this.pointTotal
      }
      this.pointTotal = Math.max(0, this.pointTotal + value)
      this.pointsUpdateCount += 1
      eventBus.emit('apps:habit:update_points', {
        delta: value,
        total: this.pointTotal,
        reason,
      })
      return this.pointTotal
    },
    unlockBadge (name = '') {
      const badge = String(name || '').trim()
      if (!badge || this.unlockedBadges.includes(badge)) {
        return false
      }
      this.unlockedBadges = [...this.unlockedBadges, badge]
      eventBus.emit('apps:habit:unlock_badge', {
        name: badge,
        count: this.unlockedBadges.length,
      })
      return true
    },
    setTaskDays (id, days = []) {
      const habit = this.habits.find(item => item.id === id)
      if (!habit) {
        return false
      }
      const normalized = Array.isArray(days)
        ? days.map(Number).filter(item => item >= 0 && item <= 6)
        : []
      this.activeDaysMap = { ...this.activeDaysMap, [id]: normalized }
      eventBus.emit('apps:habit:set_task_days', {
        id,
        days: normalized,
      })
      return true
    },
    connectAutoSource (id, payload = {}) {
      const habit = this.habits.find(item => item.id === id)
      if (!habit) {
        return false
      }
      const source = {
        provider: payload.provider || 'healthkit',
        metric: payload.metric || 'steps',
        threshold: Math.max(1, Number(payload.threshold || 5000)),
      }
      this.autoSourceMap = { ...this.autoSourceMap, [id]: source }
      eventBus.emit('apps:habit:connect_auto_source', {
        id,
        ...source,
      })
      return true
    },
    autoCheckin (id, metricValue = 0) {
      const source = this.autoSourceMap[id]
      if (!source) {
        return false
      }
      if (Number(metricValue || 0) < Number(source.threshold || 0)) {
        return false
      }
      const ok = this.completeHabit(id)
      if (!ok) {
        return false
      }
      this.autoCheckinCount += 1
      eventBus.emit('apps:habit:auto_checkin', {
        id,
        metricValue: Number(metricValue || 0),
        count: this.autoCheckinCount,
      })
      return true
    },
    calcRealStreak (habit) {
      // Calculate real streak based on check-in history
      if (!habit.checkinHistory || habit.checkinHistory.length === 0) {
        return 0
      }
      // Sort by date (descending, newest first)
      const dates = [...habit.checkinHistory].sort((a, b) => new Date(b) - new Date(a))
      const today = new Date()
      today.setHours(0, 0, 0, 0)
      const yesterday = new Date(today)
      yesterday.setDate(yesterday.getDate() - 1)

      // Check if latest check-in is today or yesterday
      const latestDate = new Date(dates[0])
      latestDate.setHours(0, 0, 0, 0)
      if (latestDate.getTime() !== today.getTime() && latestDate.getTime() !== yesterday.getTime()) {
        // Latest check-in not today or yesterday, streak broken
        return 0
      }

      // Count consecutive days from newest date
      let streak = 1
      let currentDate = latestDate

      for (let i = 1; i < dates.length; i++) {
        const prevDate = new Date(dates[i])
        prevDate.setHours(0, 0, 0, 0)
        const expectedPrev = new Date(currentDate)
        expectedPrev.setDate(expectedPrev.getDate() - 1)

        if (prevDate.getTime() === expectedPrev.getTime()) {
          streak++
          currentDate = prevDate
        } else {
          break
        }
      }

      return streak
    },
    completeHabit (id) {
      const habit = this.habits.find(item => item.id === id)
      if (!habit) {
        return
      }
      const activeDays = this.activeDaysMap[id]
      if (Array.isArray(activeDays) && activeDays.length > 0) {
        const weekDay = new Date().getDay()
        if (!activeDays.includes(weekDay)) {
          this.validationMessage = 'Today is not a scheduled day for this habit.'
          eventBus.emit('apps:habit:blocked_submit', { action: 'task_day_blocked', id })
          return false
        }
      }
      if (this.pausedHabitIds.includes(id)) {
        this.validationMessage = 'This habit is currently paused.'
        eventBus.emit('apps:habit:blocked_submit', { action: 'paused_habit', id })
        return false
      }
      if (habit.doneToday) {
        this.validationMessage = 'Already checked in today, no need to submit again.'
        this.duplicateBlockCount += 1
        this.cooldownBlockCount += 1
        eventBus.emit('apps:habit:blocked_duplicate_checkin', { id, name: habit.name })
        eventBus.emit('apps:habit:cooldown_block', { id, name: habit.name })
        return false
      }

      // Record check-in date
      const todayStr = getLocalDateStr()
      if (!habit.checkinHistory) {
        habit.checkinHistory = []
      }
      habit.checkinHistory.push(todayStr)

      // Calculate streak based on actual check-in record
      habit.streak = this.calcRealStreak(habit)
      habit.doneToday = true
      habit.lastCompletedAt = Date.now()
      const hour = new Date().getHours()
      if (hour < 11) {
        this.checkinTimeBuckets.morning += 1
      } else if (hour < 17) {
        this.checkinTimeBuckets.noon += 1
      } else {
        this.checkinTimeBuckets.evening += 1
      }
      const type = this.habitTypeMap[id] || 'positive'
      let delta = 10
      switch (type) {
        case 'negative': {
          delta = 4

          break
        }
        case 'one-off': {
          delta = 12

          break
        }
        case 'periodic': {
          delta = 8

          break
        }
      // No default
      }
      this.updatePoints(delta, `complete:${type}`)
      if (habit.streak >= 7) {
        this.unlockBadge('7 Day Streak')
      }
      if (this.pointTotal >= 100) {
        this.unlockBadge('Lv2 Growth')
      }
      this.pushHistory('complete', `Check-in completed: ${habit.name}`, habit.id)
      eventBus.emit('apps:habit:complete_checkin', { id, name: habit.name, streak: habit.streak })
      this.completedCheckins += 1
      return true
    },
    uncompleteHabit (id) {
      const habit = this.habits.find(item => item.id === id)
      if (!habit) {
        return false
      }
      if (!habit.doneToday) {
        return false
      }
      // Remove today's check-in record
      const todayStr = getLocalDateStr()
      if (habit.checkinHistory && habit.checkinHistory.includes(todayStr)) {
        habit.checkinHistory = habit.checkinHistory.filter(d => d !== todayStr)
      }
      // Recalculate streak
      habit.streak = this.calcRealStreak(habit)
      habit.doneToday = false
      this.pushHistory('uncomplete', `Undone: ${habit.name}`, habit.id)
      eventBus.emit('apps:habit:uncomplete', { id, name: habit.name, streak: habit.streak })
      return true
    },
    resetToday () {
      this.habits = this.habits.map(h => ({ ...h, doneToday: false }))
    },
    setFocus (id) {
      this.focus = id
      const habit = this.habits.find(h => h.id === id)
      if (habit) {
        this.pushHistory('focus', `Set as today's focus: ${habit.name}`, id)
      }
      eventBus.emit('apps:habit:set_focus', { id, name: habit?.name })
    },
    updateTarget (id, target) {
      const habit = this.habits.find(h => h.id === id)
      if (!habit) {
        return
      }
      habit.target = Math.max(1, Number(target) || habit.target)
      eventBus.emit('apps:habit:update_target', { id, name: habit.name, target: habit.target })
    },
    updateNote (id, note = '') {
      const habit = this.habits.find(h => h.id === id)
      if (!habit) {
        return
      }
      habit.note = note
      eventBus.emit('apps:habit:update_note', { id, name: habit.name })
    },
    ensureNewDay () {
      const today = new Date().toDateString()
      if (this.dayTag !== today) {
        this.dayTag = today
        this.resetToday()
        // Reset freeze cards daily
        this.freezeLeft = 2
      }
    },
    renameHabit (id, name) {
      const habit = this.habits.find(h => h.id === id)
      if (!habit) {
        return
      }
      const clean = (name || '').trim()
      if (!clean) {
        return
      }
      habit.name = clean
      eventBus.emit('apps:habit:rename', { id, name: habit.name })
    },
    setTime (id, time) {
      const habit = this.habits.find(h => h.id === id)
      if (!habit) {
        return
      }
      habit.time = time || 'All Day'
      this.pushHistory('reminder', `${habit.name} reminder changed to ${habit.time}`, id)
      eventBus.emit('apps:habit:set_time', { id, time: habit.time })
    },
    snooze (id) {
      const habit = this.habits.find(h => h.id === id)
      if (!habit) {
        return
      }
      habit.snoozed = !habit.snoozed
      eventBus.emit('apps:habit:snooze', { id, snoozed: habit.snoozed })
    },
    setGroup (id, group) {
      const habit = this.habits.find(item => item.id === id)
      if (!habit || !group) {
        return
      }
      habit.group = group
      eventBus.emit('apps:habit:set_group', { id, group })
    },
    applyTemplate (type = 'Learning') {
      const templates = {
        Health: ['Morning stretch', 'Evening walk'],
        Learning: ['Read for 20 minutes', 'Review notes'],
        Focus: ['Deep focus for 25 minutes', 'Turn off notifications'],
      }
      const picked = templates[type] || templates['Learning']
      for (const name of picked) {
        this.habits.unshift({
          id: makeId('habit'),
          name,
          target: 4,
          note: 'Generated from template',
          time: 'All Day',
          group: type,
          streak: 0,
          doneToday: false,
          misses: 0,
          snoozed: false,
          lastCompletedAt: null,
          type: 'positive',
        })
      }
      this.templateAppliedCount += 1
      eventBus.emit('apps:habit:apply_template', {
        type,
        count: this.templateAppliedCount,
      })
      return picked.length
    },
    viewCheckinDistribution () {
      eventBus.emit('apps:habit:view_checkin_distribution', {
        ...this.checkinTimeBuckets,
      })
      return { ...this.checkinTimeBuckets }
    },
    pauseHabit (id) {
      if (!id) {
        return false
      }
      const exists = this.pausedHabitIds.includes(id)
      this.pausedHabitIds = exists
        ? this.pausedHabitIds.filter(item => item !== id)
        : [...this.pausedHabitIds, id]
      eventBus.emit('apps:habit:pause_habit', { id, paused: !exists })
      return true
    },
    markFailReason (id, reason = '') {
      const habit = this.habits.find(item => item.id === id)
      const text = String(reason || '').trim()
      if (!habit || !text) {
        return false
      }
      this.failReasons = { ...this.failReasons, [id]: text }
      this.pushHistory('fail_reason', `${habit.name} fail reason: ${text}`, id)
      eventBus.emit('apps:habit:mark_fail_reason', { id, reason: text })
      return true
    },
    viewFailReasonStats () {
      const stats = Object.values(this.failReasons).reduce((acc, cur) => {
        acc[cur] = (acc[cur] || 0) + 1
        return acc
      }, {})
      const top = Object.entries(stats).toSorted((a, b) => b[1] - a[1])[0]?.[0] || 'None'
      this.topFailReason = top
      eventBus.emit('apps:habit:view_fail_reason_stats', { top })
      return top
    },
    viewRecoveryPlan () {
      this.recoveryPlanViewedCount += 1
      eventBus.emit('apps:habit:view_recovery_plan', {
        count: this.recoveryPlanViewedCount,
      })
      return this.recoveryPlanViewedCount
    },
    createHabitStack (group = 'Learning') {
      const targets = this.habits.filter(item => item.group === group)
      if (targets.length === 0) {
        return 0
      }
      for (const item of targets) {
        item.stack = true
      }
      this.stackCount += targets.length
      eventBus.emit('apps:habit:create_habit_stack', {
        group,
        count: targets.length,
      })
      return targets.length
    },
    createRitual (name = 'Morning Ritual', steps = [], mode = 'progressive') {
      const title = String(name || '').trim()
      if (!title) {
        return false
      }
      const ritual = {
        id: makeId('ritual'),
        name: title,
        steps: (steps || []).map((item, index) => ({
          id: makeId('step'),
          text: String(item || `Step ${index + 1}`).trim(),
          done: false,
        })),
        mode,
        reflection: '',
      }
      this.rituals.unshift(ritual)
      eventBus.emit('apps:habit:create_ritual', {
        ritualId: ritual.id,
        count: ritual.steps.length,
      })
      return ritual.id
    },
    completeRitualStep (ritualId = '', stepId = '') {
      const ritual = this.rituals.find(item => item.id === ritualId)
      if (!ritual) {
        return false
      }
      const step = ritual.steps.find(item => item.id === stepId)
      if (!step || step.done) {
        return false
      }
      step.done = true
      this.updatePoints(6, 'ritual_step')
      eventBus.emit('apps:habit:complete_ritual_step', {
        ritualId,
        stepId,
      })
      return true
    },
    submitRitualReflection (ritualId = '', text = '') {
      const ritual = this.rituals.find(item => item.id === ritualId)
      const body = String(text || '').trim()
      if (!ritual || !body) {
        return false
      }
      ritual.reflection = body
      this.ritualReflectionCount += 1
      eventBus.emit('apps:habit:submit_ritual_reflection', {
        ritualId,
        count: this.ritualReflectionCount,
      })
      return true
    },
    buildInsightCards () {
      const byTime = this.checkinTimeBuckets
      const weakBucket = Object.entries(byTime).toSorted((a, b) => a[1] - b[1])[0]?.[0] || 'evening'
      const topReason = this.topFailReason || 'Time conflict'
      this.insightCards = [
        {
          id: makeId('insight'),
          title: `Low completion period: ${weakBucket}`,
          reason: `Current ${weakBucket} has fewer check-ins, consider earlier reminder window`,
          action: 'apply_adaptive_reminder',
        },
        {
          id: makeId('insight'),
          title: `Main fail reason: ${topReason}`,
          reason: 'Consider breaking into smaller steps and lowering initial target',
          action: 'run_recovery_wizard',
        },
      ]
      eventBus.emit('apps:habit:build_insight_cards', { count: this.insightCards.length })
      return this.insightCards
    },
    logMood (mood = 'Steady', note = '') {
      const entry = {
        id: makeId('mood'),
        mood: String(mood || 'Steady').trim(),
        note: String(note || '').trim(),
        at: Date.now(),
      }
      this.moodLogs = [entry, ...this.moodLogs]
      this.pushHistory('mood', `Mood logged: ${entry.mood}`, '')
      eventBus.emit('apps:habit:log_mood_entry', { mood: entry.mood, count: this.moodLogs.length })
      return entry
    },
    setReminderWindow (window = '19:00-21:00') {
      const value = String(window || '').trim()
      if (!value) return false
      this.reminderWindow = value
      this.pushHistory('reminder', `Reminder window set to ${value}`, '')
      eventBus.emit('apps:habit:set_reminder_window', { window: value })
      return true
    },
    reviewChallengeChecklist () {
      const items = this.challenge.checklist.map(item => ({ ...item }))
      eventBus.emit('apps:habit:review_challenge_checklist', { items: items.length })
      return items
    },
    completeRequiredCheckins () {
      const required = this.challenge.weekTarget
      const done = this.doneToday
      eventBus.emit('apps:habit:complete_required_checkins', { done, required })
      return { done, required }
    },
    viewInsightCard (insightId = '') {
      const insight = this.insightCards.find(item => item.id === insightId)
      if (!insight) {
        return false
      }
      this.insightViewCount += 1
      eventBus.emit('apps:habit:view_insight_card', {
        insightId,
        count: this.insightViewCount,
      })
      return true
    },
    applyInsightSuggestion (insightId = '') {
      const insight = this.insightCards.find(item => item.id === insightId)
      if (!insight) {
        return false
      }
      if (insight.action === 'apply_adaptive_reminder') {
        this.applyAdaptiveReminder()
      }
      if (insight.action === 'run_recovery_wizard') {
        this.runRecoveryWizard()
      }
      this.insightApplyCount += 1
      eventBus.emit('apps:habit:apply_insight_suggestion', {
        insightId,
        count: this.insightApplyCount,
      })
      return true
    },
    applyAllInsights () {
      const cards = [...this.insightCards]
      let applied = 0
      for (const card of cards) {
        this.viewInsightCard(card.id)
        this.applyInsightSuggestion(card.id)
        applied += 1
      }
      eventBus.emit('apps:habit:apply_all_insights', { applied, total: cards.length })
      return applied
    },
    logMissReason (id, reason = '') {
      const ok = this.markFailReason(id, reason)
      if (!ok) {
        return false
      }
      this.missReasonCount = this.failReasonCount
      eventBus.emit('apps:habit:log_miss_reason', {
        id,
        reason,
        missReasonCount: this.missReasonCount,
      })
      return true
    },
    applyAdaptiveReminder () {
      const nextWindow = this.doneToday >= Math.max(1, Math.floor(this.habits.length / 2))
        ? '20:00-21:00'
        : '18:30-20:30'
      this.reminderWindow = nextWindow
      this.adaptiveReminderAdjustments += 1
      eventBus.emit('apps:habit:apply_adaptive_reminder', {
        window: nextWindow,
        count: this.adaptiveReminderAdjustments,
      })
      return nextWindow
    },
    viewMonthHeatmap () {
      this.heatmapViewedCount += 1
      eventBus.emit('apps:habit:view_month_heatmap', {
        count: this.heatmapViewedCount,
        streak: this.habits.reduce((sum, item) => sum + Number(item.streak || 0), 0),
      })
      return this.heatmapViewedCount
    },
    checkinAccountability (id = '') {
      if (!id) {
        return 0
      }
      const habit = this.habits.find(item => item.id === id)
      if (!habit) {
        return 0
      }
      this.accountabilityCheckins += 1
      eventBus.emit('apps:habit:checkin_accountability', {
        id,
        name: habit.name,
        count: this.accountabilityCheckins,
      })
      return this.accountabilityCheckins
    },
    runRecoveryWizard () {
      this.recoveryWizardRuns += 1
      const next = this.freezeLeft > 0 ? 'You can use freeze cards to avoid breaking streak' : 'Good time to recover from a lower-threshold habit'
      this.validationMessage = next
      eventBus.emit('apps:habit:run_recovery_wizard', {
        count: this.recoveryWizardRuns,
        suggestion: next,
      })
      return next
    },
    recoverMiss (id, dateStr = '') {
      const habit = this.habits.find(item => item.id === id)
      if (!habit) {
        return { success: false, message: 'Habit not found' }
      }

      // Initialize check-in history
      if (!habit.checkinHistory) {
        habit.checkinHistory = []
      }

      const targetDate = dateStr ? new Date(dateStr) : new Date()
      const today = new Date()
      today.setHours(0, 0, 0, 0)
      targetDate.setHours(0, 0, 0, 0)

      // Cannot make up future dates
      if (targetDate > today) {
        return { success: false, message: 'Cannot make up check-ins for future dates' }
      }

      // Check if already made up this date
      if (habit.checkinHistory.includes(dateStr)) {
        return { success: false, message: `Already checked in for ${dateStr}` }
      }

      // Make up today's check-in
      if (targetDate.getTime() === today.getTime()) {
        if (habit.doneToday) {
          return { success: false, message: 'Today check-in already completed, no need to make up' }
        }
        // Record check-in date
        habit.checkinHistory.push(dateStr)
        // Recalculate streak
        habit.streak = this.calcRealStreak(habit)
        habit.doneToday = true
        habit.lastCompletedAt = Date.now()
        this.recoverCount += 1
        this.pushHistory('recover', `Made up today's check-in: ${habit.name}`, id)
        eventBus.emit('apps:habit:recover_miss', { id, recoverCount: this.recoverCount })
        return { success: true, message: `Made up today's check-in for "${habit.name}", ${habit.streak} day streak` }
      }

      // Make up past check-in - add to history and recalculate streak
      habit.checkinHistory.push(dateStr)
      habit.streak = this.calcRealStreak(habit)
      this.recoverCount += 1
      this.pushHistory('recover', `Made up check-in: ${habit.name} (${dateStr})`, id)
      eventBus.emit('apps:habit:recover_miss', { id, recoverCount: this.recoverCount })
      return { success: true, message: `Made up ${dateStr} check-in for "${habit.name}", ${habit.streak} day streak` }
    },
    toggleChallengeCheck (id) {
      const target = this.challenge.checklist.find(item => item.id === id)
      if (!target) {
        return
      }
      target.checked = !target.checked
    },
    submitChallenge () {
      const allDone = this.challenge.checklist.every(item => item.checked)
      if (!allDone) {
        eventBus.emit('apps:habit:blocked_submit', { action: 'submit_challenge' })
        return false
      }
      this.challenge.completed = true
      eventBus.emit('apps:habit:submit_challenge', { completed: true, progress: this.challengeProgress })
      return true
    },
  },
})

eventBus.on('controller:collect', ({ app }) => {
  if (app !== 'habit') {
    return
  }
  const store = useHabitStore()
  eventBus.emit('task:collected', {
    app: 'habit',
    state: {
      doneToday: store.doneToday,
      total: store.habits.length,
      focus: store.focus,
      dayTag: store.dayTag,
      groupStats: store.groupStats,
      freezeLeft: store.freezeLeft,
      recoverCount: store.recoverCount,
      duplicateBlockCount: store.duplicateBlockCount,
      cooldownBlockCount: store.cooldownBlockCount,
      templateAppliedCount: store.templateAppliedCount,
      checkinTimeBuckets: store.checkinTimeBuckets,
      pausedHabitCount: store.pausedHabitIds.length,
      stackCount: store.stackCount,
      missReasonCount: store.missReasonCount,
      adaptiveReminderAdjustments: store.adaptiveReminderAdjustments,
      heatmapViewedCount: store.heatmapViewedCount,
      accountabilityCheckins: store.accountabilityCheckins,
      recoveryWizardRuns: store.recoveryWizardRuns,
      topFailReason: store.topFailReason,
      recoveryPlanViewedCount: store.recoveryPlanViewedCount,
      moodDistribution: store.moodDistribution,
      challengeProgress: store.challengeProgress,
      failReasonCount: store.failReasonCount,
      pointTotal: store.pointTotal,
      level: store.level,
      unlockedBadges: store.unlockedBadges.length,
      habitTypeCount: Object.keys(store.habitTypeMap || {}).length,
      taskDaysConfiguredCount: Object.keys(store.activeDaysMap || {}).length,
      autoSourceCount: Object.keys(store.autoSourceMap || {}).length,
      autoCheckinCount: store.autoCheckinCount,
      ritualCount: store.rituals.length,
      ritualReflectionCount: store.ritualReflectionCount,
      insightCardCount: store.insightCards.length,
      insightViewCount: store.insightViewCount,
      insightApplyCount: store.insightApplyCount,
      pointsUpdateCount: store.pointsUpdateCount,
      actionHistoryCount: store.actionHistory.length,
    },
  })
})
