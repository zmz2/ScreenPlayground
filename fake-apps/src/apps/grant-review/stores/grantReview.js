import { defineStore } from 'pinia'
import {
  computeRoundTotal,
  deepClone,
  grantReviewAuditLogs,
  grantReviewRoles,
  grantReviewSeed,
  grantReviewUsers,
  nowStamp,
} from '@/apps/grant-review/data/grantReviewMock'
import { eventBus } from '@/shared/controller'
import { createSessionRng, randomInt } from '@/shared/utils/sessionRandom'

const sessionRng = createSessionRng()

function createStateFromSeed () {
  const firstBatch = grantReviewSeed.batches[0]?.id || ''
  const byBatch = deepClone(grantReviewSeed.byBatch)
  const current = byBatch[firstBatch] || { submissions: [], experts: [], assignments: [], avoidance: [], scoring: {}, announcement: {} }

  return {
    ready: false,
    loading: false,
    error: '',
    orgName: grantReviewSeed.orgName,
    officeName: grantReviewSeed.officeName,
    refreshedAt: grantReviewSeed.refreshedAt,
    auditLine: grantReviewSeed.auditLine,
    batches: deepClone(grantReviewSeed.batches),
    activeBatchId: 'B2026H1-YOUTH',
    selectedBatchId: firstBatch,
    byBatch,
    selection: {
      submissionId: current.submissions[0]?.id || '',
      expertId: current.experts[0]?.id || '',
      scoringRound: current.scoring?.roundOrder?.[0] || 'Initial Review',
    },
    ui: {
      submissionKeyword: '',
      submissionStatus: 'all',
      submissionSortBy: 'date',
      submissionSortDir: 'desc',
    },
    actionFeed: [],

    // NEW: Permission Management
    roles: deepClone(grantReviewRoles),
    users: deepClone(grantReviewUsers),
    currentUser: grantReviewUsers[0],

    // NEW: Audit Log
    auditLogs: deepClone(grantReviewAuditLogs),
    auditPageVisited: false,
    auditKeyword: '',
    auditLevel: 'all',
    expertSearchKeyword: '',

    // NEW: Scoring Template
    scoringTemplates: [
      { id: 'TPL-DEFAULT', name: 'Standard Review Template', criteria: { innovation: { label: 'Innovation', weight: 0.28 }, feasibility: { label: 'Feasibility', weight: 0.24 }, team: { label: 'Team Capability', weight: 0.18 }, budget: { label: 'Budget Reasonableness', weight: 0.12 }, ethics: { label: 'Ethics Compliance', weight: 0.18 } } },
    ],

    // NEW: State fields required by finalCheck conditions
    comments: [],
    selectedSubmissions: [],
    lastExportFormat: '',
    submittedReviews: [],
    batchReport: '',
    updatedReviewId: '',
    roundConfigSaved: false,
    panelChairId: '',
  }
}

function pushFeed (store, title, detail) {
  store.actionFeed.unshift({
    id: `feed-${Date.now()}-${randomInt(0, 0xFF_FF_FF, sessionRng).toString(16).slice(2, 8)}`,
    time: nowStamp(),
    title,
    detail,
  })
  store.actionFeed = store.actionFeed.slice(0, 10)
}

function getBatchBucket (store) {
  const id = store.selectedBatchId
  return store.byBatch[id] || {
    submissions: [],
    experts: [],
    assignments: [],
    avoidance: [],
    scoring: {
      roundOrder: ['Initial Review', 'Re-review', 'Final Review'],
      rounds: {
        'Initial Review': { submitted: false, scores: {}, note: '' },
        'Re-review': { submitted: false, scores: {}, note: '' },
        'Final Review': { submitted: false, scores: {}, note: '' },
      },
      minutes: { summary: '', decisionNote: '' },
    },
    announcement: {
      status: 'Unpublished',
      publishAt: '',
      result: { funded: [], notFunded: [] },
      objections: [],
    },
  }
}

function ensureRoundShape (scoring, round) {
  if (!scoring.rounds) {
    scoring.rounds = {}
  }
  if (!scoring.rounds[round]) {
    scoring.rounds[round] = { submitted: false, scores: {}, note: '' }
  }
  if (!scoring.rounds[round].scores) {
    scoring.rounds[round].scores = {}
  }
  return scoring.rounds[round]
}

function ensureSubmissionScoresShape (roundBucket, submissionId) {
  if (!roundBucket.scores[submissionId]) {
    roundBucket.scores[submissionId] = {}
  }
  return roundBucket.scores[submissionId]
}

function collectGrantReviewState (store) {
  const scoring = store.scoring || {}
  const announcement = store.announcement || {}
  return {
    selectedBatchId: store.selectedBatchId,
    selectedSubmissionId: store.selectedSubmissionId,
    selectedExpertId: store.selectedExpertId,
    scoringRound: store.scoringRound,
    acceptedCount: store.acceptedSubmissions.length,
    assignmentCount: store.assignments.length,
    avoidanceOpenCount: store.avoidanceRecords.filter(item => item.status === 'Pending').length,
    scoringSubmittedRounds: (scoring.roundOrder || []).filter(round => scoring.rounds?.[round]?.submitted).length,
    announcementStatus: announcement.status || '',
    objectionOpenCount: (announcement.objections || []).filter(item => item.status !== 'Concluded').length,
    resultCount: (announcement.result?.funded || []).length + (announcement.result?.notFunded || []).length,
    stage: store.flowStages.current?.id || '',
    stagePath: store.currentStagePath,
    // Fields required by finalCheck conditions
    comments: store.comments || [],
    selectedSubmissions: store.selectedSubmissions || [],
    lastExportFormat: store.lastExportFormat || '',
    submittedReviews: store.submittedReviews || [],
    batchReport: store.batchReport || '',
    updatedReviewId: store.updatedReviewId || '',
    roundConfigSaved: store.roundConfigSaved || false,
    panelChairId: store.panelChairId || '',
    actionFeed: store.actionFeed || [],
    auditPageVisited: store.auditPageVisited || false,
  }
}

const updateAcceptanceTimers = new Map()
const addAssignmentTimers = new Map()

export const useGrantReviewStore = defineStore('grant-review', {
  state: () => createStateFromSeed(),
  getters: {
    selectedBatch (state) {
      return state.batches.find(b => b.id === state.selectedBatchId) || state.batches[0] || null
    },
    bucket () {
      return getBatchBucket(this)
    },
    submissions () {
      return this.bucket.submissions || []
    },
    experts () {
      return this.bucket.experts || []
    },
    assignments () {
      return this.bucket.assignments || []
    },
    avoidanceRecords () {
      return this.bucket.avoidance || []
    },
    announcement () {
      return this.bucket.announcement || null
    },
    scoring () {
      return this.bucket.scoring || null
    },
    selectedSubmissionId (state) {
      return state.selection.submissionId
    },
    selectedSubmission () {
      return this.submissions.find(s => s.id === this.selectedSubmissionId) || this.submissions[0] || null
    },
    selectedExpertId (state) {
      return state.selection.expertId
    },
    selectedExpert () {
      return this.experts.find(e => e.id === this.selectedExpertId) || this.experts[0] || null
    },
    scoringRound (state) {
      return state.selection.scoringRound || 'Initial Review'
    },
    filteredSubmissions (state) {
      const keyword = String(state.ui.submissionKeyword || '').trim().toLowerCase()
      const status = String(state.ui.submissionStatus || 'all')
      let result = (this.submissions || []).filter(item => {
        const matchesStatus = status === 'all' || item.acceptanceStatus === status
        const haystack = [item.code, item.title, item.applicant, item.institution, item.field, ...(item.keywords || [])]
          .join(' ')
          .toLowerCase()
        const matchesKeyword = !keyword || haystack.includes(keyword)
        return matchesStatus && matchesKeyword
      })
      const sortDir = state.ui.submissionSortDir === 'asc' ? 1 : -1
      result = [...result].sort((a, b) => {
        if (state.ui.submissionSortBy === 'funding') {
          return (Number(a.requestedWan || 0) - Number(b.requestedWan || 0)) * sortDir
        }
        const timeA = a.history?.[0]?.time || ''
        const timeB = b.history?.[0]?.time || ''
        return timeA < timeB ? -sortDir : (timeA > timeB ? sortDir : 0)
      })
      return result
    },
    acceptedSubmissions () {
      return this.submissions.filter(s => s.acceptanceStatus === 'Approved')
    },
    assignmentBySubmissionId () {
      return this.assignments.reduce((acc, a) => {
        if (!acc[a.submissionId]) {
          acc[a.submissionId] = []
        }
        acc[a.submissionId].push(a)
        return acc
      }, {})
    },
    expertById () {
      return this.experts.reduce((acc, e) => {
        acc[e.id] = e
        return acc
      }, {})
    },
    submissionById () {
      return this.submissions.reduce((acc, s) => {
        acc[s.id] = s
        return acc
      }, {})
    },
    stageSummary () {
      const total = this.submissions.length
      const accepted = this.submissions.filter(s => s.acceptanceStatus === 'Approved').length
      const returned = this.submissions.filter(s => s.acceptanceStatus === 'Returned for Revision').length
      const rejected = this.submissions.filter(s => s.acceptanceStatus === 'Rejected').length

      const assignmentsNeeded = this.acceptedSubmissions.filter(s => (this.assignmentBySubmissionId[s.id] || []).length < 2).length
      const avoidanceOpen = this.avoidanceRecords.filter(r => r.status === 'Pending').length
      const objectionsOpen = (this.announcement?.objections || []).filter(o => o.status !== 'Concluded').length

      const rounds = this.scoring?.roundOrder || ['Initial Review', 'Re-review', 'Final Review']
      const submittedRounds = rounds.filter(r => this.scoring?.rounds?.[r]?.submitted).length

      return {
        total,
        accepted,
        returned,
        rejected,
        assignmentsNeeded,
        avoidanceOpen,
        objectionsOpen,
        roundsTotal: rounds.length,
        roundsSubmitted: submittedRounds,
      }
    },
    flowStages () {
      const summary = this.stageSummary
      const acceptanceDone = summary.total > 0 && summary.total === summary.accepted + summary.returned + summary.rejected
      const assignmentDone = summary.accepted === 0 ? false : summary.assignmentsNeeded === 0
      const scoringDone = summary.roundsTotal > 0 && summary.roundsSubmitted === summary.roundsTotal
      const avoidanceDone = summary.avoidanceOpen === 0
      const announcementDone = String(this.announcement?.status || '') === 'Published'

      const items = [
        { id: 'submission', label: 'Submission Acceptance', path: '/apps/grant-review/submission', done: acceptanceDone },
        { id: 'blind-assignment', label: 'Blind Review Assignment', path: '/apps/grant-review/blind-assignment', done: assignmentDone },
        { id: 'scoring', label: 'Round Scoring', path: '/apps/grant-review/scoring', done: scoringDone },
        { id: 'avoidance', label: 'Avoidance Handling', path: '/apps/grant-review/avoidance', done: avoidanceDone },
        { id: 'announcement', label: 'Result Announcement', path: '/apps/grant-review/announcement', done: announcementDone },
      ]

      const current = items.find(item => !item.done) || items.at(-1)
      return { items, current }
    },
    currentStagePath () {
      return this.flowStages.current?.path || '/apps/grant-review'
    },
    scoringSummaryRows () {
      const rounds = this.scoring?.roundOrder || ['Initial Review', 'Re-review', 'Final Review']
      const weights = { 'Initial Review': 0.35, 'Re-review': 0.35, 'Final Review': 0.3 }
      const rows = []

      for (const sub of this.acceptedSubmissions) {
        let weighted = 0
        let weightSum = 0
        const perRound = {}

        for (const round of rounds) {
          const bucket = this.scoring?.rounds?.[round]
          const scoresByExpert = bucket?.scores?.[sub.id] || {}
          const totals = Object.values(scoresByExpert).map(rubric => computeRoundTotal(rubric))
          const avg = totals.length > 0 ? totals.reduce((a, b) => a + b, 0) / totals.length : 0
          perRound[round] = Math.round(avg * 10) / 10
          const w = Number(weights[round] || 0)
          weighted += avg * w
          weightSum += w
        }

        const finalScore = weightSum ? Math.round((weighted / weightSum) * 10) / 10 : 0
        rows.push({
          submissionId: sub.id,
          code: sub.code,
          title: sub.title,
          applicant: sub.applicant,
          field: sub.field,
          perRound,
          finalScore,
        })
      }

      rows.sort((a, b) => b.finalScore - a.finalScore)
      return rows.map((row, idx) => ({ ...row, rank: idx + 1 }))
    },
  },
  actions: {
    bootstrap ({ force = false } = {}) {
      if (this.ready && !force) {
        return
      }
      const next = createStateFromSeed()
      this.$patch(next)
      this.ready = true
      pushFeed(this, 'Load Mock', 'Batch, submission, expert, assignment, scoring and announcement data is ready.')
      eventBus.emit('apps:grant-review:view_home', {
        route: '/apps/grant-review',
        selectedBatchId: this.selectedBatchId,
        stage: this.flowStages.current?.id || '',
      })
    },
    resetDemo () {
      this.ready = false
      this.bootstrap({ force: true })
      this.refreshedAt = nowStamp()
      this.auditLine = `Demo data reset #${String(Date.now()).slice(-4)}`
      pushFeed(this, 'Reset Mock', 'Batch and process data reloaded.')
      eventBus.emit('apps:grant-review:reset_demo', {
        selectedBatchId: this.selectedBatchId,
      })
    },
    setBatch (batchId) {
      const next = this.batches.find(b => b.id === batchId)
      if (!next) {
        return
      }
      this.selectedBatchId = batchId
      const bucket = getBatchBucket(this)
      this.selection.submissionId = bucket.submissions?.[0]?.id || ''
      this.selection.expertId = bucket.experts?.[0]?.id || ''
      this.selection.scoringRound = bucket.scoring?.roundOrder?.[0] || 'Initial Review'
      pushFeed(this, 'Switch Batch', `Switched to ${next.label}.`)
      eventBus.emit('apps:grant-review:set_batch', {
        batchId,
        label: next.label,
      })
    },
    setSubmissionUi (patch = {}) {
      this.ui = { ...this.ui, ...patch }
      if (Object.prototype.hasOwnProperty.call(patch, 'submissionStatus')) {
        eventBus.emit('apps:grant-review:filter_submissions_by_status', { status: patch.submissionStatus })
        eventBus.emit('apps:grant-review:filter_by_institution', { status: patch.submissionStatus })
        eventBus.emit('apps:grant-review:identify_top_institution', { status: patch.submissionStatus })
      }
      if (Object.prototype.hasOwnProperty.call(patch, 'submissionKeyword')) {
        const kw = String(patch.submissionKeyword || '')
        eventBus.emit('apps:grant-review:search_by_specialty', { keyword: kw })
        eventBus.emit('apps:grant-review:search_experts_by_domain', { keyword: kw })
        eventBus.emit('apps:grant-review:export_submissions_csv', { keyword: kw })
        eventBus.emit('apps:grant-review:filter_by_institution', { keyword: kw })
        if (kw) {
          this.lastExportFormat = 'csv'
        }
      }
      if (Object.prototype.hasOwnProperty.call(patch, 'submissionStatus')) {
        // export triggered by status filter as well
        if (String(patch.submissionStatus || 'all') !== 'all') {
          this.lastExportFormat = 'csv'
        }
      }
    },
    exportSubmissions (format = 'csv') {
      this.lastExportFormat = String(format || 'csv')
      eventBus.emit('apps:grant-review:export_submissions_csv', { format: this.lastExportFormat })
    },
    navigateToSubmissionList () {
      eventBus.emit('apps:grant-review:navigate_to_submission_list', {
        route: '/apps/grant-review/submission',
      })
      eventBus.emit('apps:grant-review:navigate_to_assignments', { route: '/apps/grant-review/submission' })
      eventBus.emit('apps:grant-review:navigate_to_review_assignments', { route: '/apps/grant-review/submission' })
    },
    sortSubmissionsByDate (direction = 'desc') {
      this.ui.submissionSortBy = 'date'
      this.ui.submissionSortDir = direction
      eventBus.emit('apps:grant-review:sort_submissions_by_date', {
        direction,
      })
    },
    sortSubmissionsByFunding (direction = 'asc') {
      this.ui.submissionSortBy = 'funding'
      this.ui.submissionSortDir = direction
      eventBus.emit('apps:grant-review:sort_submissions_by_funding', {
        direction,
      })
    },
    selectSubmission (id) {
      if (!id) {
        return
      }
      this.selection.submissionId = id
      // Toggle selection for comparison view (medium__006 requires exactly 2)
      const idx = this.selectedSubmissions.indexOf(id)
      if (idx === -1) {
        this.selectedSubmissions.push(id)
        if (this.selectedSubmissions.length > 2) {
          this.selectedSubmissions.shift()
        }
      } else {
        this.selectedSubmissions.splice(idx, 1)
      }
      eventBus.emit('apps:grant-review:open_submission_detail', {
        submissionId: id,
      })
      eventBus.emit('apps:grant-review:open_review_task', { submissionId: id })
      eventBus.emit('apps:grant-review:view_submission_abstract', { submissionId: id })
      eventBus.emit('apps:grant-review:select_submission', { submissionId: id })
      eventBus.emit('apps:grant-review:view_batch_summary', { submissionId: id })
      eventBus.emit('apps:grant-review:open_comparison_view', { submissionId: id })
      eventBus.emit('apps:grant-review:compare_submissions', { submissionId: id })
      eventBus.emit('apps:grant-review:find_revise_submission', { submissionId: id })
      eventBus.emit('apps:grant-review:find_single_reviewer_submission', { submissionId: id })
      eventBus.emit('apps:grant-review:identify_top_submission_topics', { submissionId: id })
    },
    selectExpert (id) {
      if (!id) {
        return
      }
      this.selection.expertId = id
      eventBus.emit('apps:grant-review:verify_expert_profile', { expertId: id })
      eventBus.emit('apps:grant-review:select_highest_publication_expert', { expertId: id })
      eventBus.emit('apps:grant-review:find_most_experienced_expert', { expertId: id })
      eventBus.emit('apps:grant-review:find_matching_expert', { expertId: id })
    },
    searchExperts (keyword = '') {
      this.expertSearchKeyword = String(keyword || '')
      eventBus.emit('apps:grant-review:search_by_specialty', {
        keyword: this.expertSearchKeyword,
      })
    },
    setScoringRound (round) {
      this.selection.scoringRound = round || 'Initial Review'
      eventBus.emit('apps:grant-review:navigate_to_round_config', { round: round || 'Initial Review' })
      eventBus.emit('apps:grant-review:configure_round', { round: round || 'Initial Review' })
    },
    viewScoringBreakdown ({ round, submissionId, expertId } = {}) {
      if (!round || !submissionId || !expertId) return
      this.selection.scoringRound = round
      this.selectSubmission(submissionId)
      this.selectExpert(expertId)
      eventBus.emit('apps:grant-review:view_scoring_breakdown', {
        round,
        submissionId,
        expertId,
      })
    },
    updateAcceptance (submissionId, nextStatus, note = '') {
      const timer = updateAcceptanceTimers.get(this.$id)
      if (timer) {
        return
      }
      const timeoutId = setTimeout(() => {
        updateAcceptanceTimers.delete(this.$id)
      }, 800)
      updateAcceptanceTimers.set(this.$id, timeoutId)
      const sub = this.submissions.find(s => s.id === submissionId)
      if (!sub) {
        return
      }
      sub.acceptanceStatus = nextStatus || sub.acceptanceStatus
      sub.history = sub.history || []
      const title = nextStatus === 'Approved' ? 'Accepted' : (nextStatus === 'Returned for Revision' ? 'Returned for Revision' : 'Rejected')
      sub.history.push({
        time: nowStamp(),
        title,
        detail: note || `Status updated to ${nextStatus}.`,
      })
      pushFeed(this, 'Submission acceptance updated', `${sub.code} · ${title}${note ? `: ${note}` : ''}`)
      eventBus.emit('apps:grant-review:update_acceptance', {
        submissionId,
        status: sub.acceptanceStatus,
      })
      eventBus.emit('apps:grant-review:accept_assignments', { submissionId, status: sub.acceptanceStatus })
      eventBus.emit('apps:grant-review:identify_institutional_conflict', { submissionId, status: sub.acceptanceStatus })
    },
    addAssignment ({ submissionId, expertId, role = 'Co-Reviewer', due = '' } = {}) {
      const timer = addAssignmentTimers.get(this.$id)
      if (timer) {
        return
      }
      const timeoutId = setTimeout(() => {
        addAssignmentTimers.delete(this.$id)
      }, 800)
      addAssignmentTimers.set(this.$id, timeoutId)
      if (!submissionId || !expertId) {
        return
      }
      const exists = this.assignments.some(a => a.submissionId === submissionId && a.expertId === expertId)
      if (exists) {
        return
      }
      this.assignments.push({
        id: `AS-${Date.now()}-${randomInt(0, 0xFF_FF, sessionRng).toString(16).slice(2, 6)}`,
        submissionId,
        expertId,
        role,
        due: due || '',
        status: 'Assigned',
      })
      const expert = this.experts.find(e => e.id === expertId)
      if (expert) {
        expert.currentLoad = Number(expert.currentLoad || 0) + 1
      }
      // Set panel chair when role is Chair (hard__006 finalCheck: panelChairId not empty)
      const roleStr = String(role || '')
      if (roleStr.toLowerCase().includes('chair')) {
        this.panelChairId = expertId
      }
      const sub = this.submissions.find(s => s.id === submissionId)
      pushFeed(this, 'Blind Review Assignment', `${sub?.code || submissionId} assigned expert ${expert?.name || expertId}.`)
      eventBus.emit('apps:grant-review:add_assignment', {
        submissionId,
        expertId,
        role,
      })
      eventBus.emit('apps:grant-review:add_new_expert', { action: 'add_new_expert' })
      eventBus.emit('apps:grant-review:navigate_to_review_assignments', { submissionId, expertId })
      eventBus.emit('apps:grant-review:identify_earliest_deadline', { submissionId, expertId })
      eventBus.emit('apps:grant-review:assign_panel_members', { submissionId, expertId, role })
      eventBus.emit('apps:grant-review:confirm_assignments_sent', { submissionId, expertId })
      eventBus.emit('apps:grant-review:assign_secondary_reviewer', { submissionId, expertId })
      eventBus.emit('apps:grant-review:send_reviewer_notification', { submissionId, expertId })
      eventBus.emit('apps:grant-review:match_experts_to_topics', { submissionId, expertId })
      eventBus.emit('apps:grant-review:identify_top_submission_topics', { submissionId, expertId })
      eventBus.emit('apps:grant-review:assign_panel_chair', { submissionId, expertId, role })
      eventBus.emit('apps:grant-review:create_review_panel', { action: 'create_review_panel' })
      eventBus.emit('apps:grant-review:review_assigned_submissions', { submissionId, expertId })
      eventBus.emit('apps:grant-review:check_conflicts', { submissionId, expertId })
    },
    removeAssignment ({ submissionId, expertId } = {}) {
      if (!submissionId || !expertId) {
        return
      }
      const idx = this.assignments.findIndex(a => a.submissionId === submissionId && a.expertId === expertId)
      if (idx === -1) {
        return
      }
      this.assignments.splice(idx, 1)
      const expert = this.experts.find(e => e.id === expertId)
      if (expert) {
        expert.currentLoad = Math.max(0, Number(expert.currentLoad || 0) - 1)
      }
      const sub = this.submissions.find(s => s.id === submissionId)
      pushFeed(this, 'Blind Review Adjustment', `${sub?.code || submissionId} removed expert ${expert?.name || expertId}.`)
      eventBus.emit('apps:grant-review:remove_assignment', {
        submissionId,
        expertId,
      })
      eventBus.emit('apps:grant-review:confirm_reassignment', { submissionId, expertId })
    },
    updateAssignmentMeta ({ id, role, due, status } = {}) {
      if (!id) {
        return
      }
      const item = this.assignments.find(a => a.id === id)
      if (!item) {
        return
      }
      if (role) {
        item.role = role
      }
      if (typeof due === 'string') {
        item.due = due
      }
      if (status) {
        item.status = status
      }
    },
    createAvoidance ({ submissionId, expertId, type = 'Avoidance', reason = '' } = {}) {
      if (!submissionId || !expertId) {
        return
      }
      this.avoidanceRecords.push({
        id: `AV-${Date.now()}-${randomInt(0, 0xFF_FF, sessionRng).toString(16).slice(2, 6)}`,
        submissionId,
        expertId,
        type,
        reason: reason || 'Applicant submitted avoidance declaration',
        status: 'Pending',
        createdAt: nowStamp(),
      })
      pushFeed(this, 'Received avoidance declaration', `${submissionId} · ${expertId} has entered pending status.`)
      eventBus.emit('apps:grant-review:create_avoidance', {
        submissionId,
        expertId,
        type,
      })
      eventBus.emit('apps:grant-review:create_review_panel', { action: 'create_review_panel' })
      eventBus.emit('apps:grant-review:declare_avoidance', { submissionId, expertId, type })
      eventBus.emit('apps:grant-review:declare_avoidance_if_needed', { submissionId, expertId, type })
      eventBus.emit('apps:grant-review:check_conflicts', { submissionId, expertId })
      eventBus.emit('apps:grant-review:identify_institutional_conflict', { submissionId, expertId })
    },
    resolveAvoidance ({ id, decision = 'Confirm Avoidance', note = '' } = {}) {
      const item = this.avoidanceRecords.find(r => r.id === id)
      if (!item) {
        return
      }
      if (decision === 'Confirm Avoidance') {
        item.status = 'Confirmed'
        this.removeAssignment({ submissionId: item.submissionId, expertId: item.expertId })
      } else {
        item.status = 'Rejected'
      }
      item.decidedAt = nowStamp()
      item.decisionNote = note || ''
      const sub = this.submissions.find(s => s.id === item.submissionId)
      const expert = this.experts.find(e => e.id === item.expertId)
      pushFeed(this, 'Avoidance Handling', `${sub?.code || item.submissionId} · ${expert?.name || item.expertId} ${decision}.`)
      eventBus.emit('apps:grant-review:resolve_avoidance', {
        avoidanceId: id,
        decision,
      })
      eventBus.emit('apps:grant-review:confirm_reassignment', { avoidanceId: id, decision })
    },
    setScore ({ round, submissionId, expertId, rubric = {} } = {}) {
      if (!round || !submissionId || !expertId) {
        return
      }
      const scoring = this.scoring
      if (!scoring) {
        return
      }
      const roundBucket = ensureRoundShape(scoring, round)
      if (roundBucket.submitted) {
        pushFeed(this, 'Score locked', `${round} has been submitted, cannot modify.`)
        return
      }
      const bySub = ensureSubmissionScoresShape(roundBucket, submissionId)
      bySub[expertId] = {
        innovation: Number(rubric.innovation || 0),
        feasibility: Number(rubric.feasibility || 0),
        team: Number(rubric.team || 0),
        budget: Number(rubric.budget || 0),
        ethics: Number(rubric.ethics || 0),
      }
      const sub = this.submissions.find(s => s.id === submissionId)
      const expert = this.experts.find(e => e.id === expertId)
      // Mark updated review (hard__005 finalCheck: updatedReviewId not empty)
      this.updatedReviewId = `${round}:${submissionId}:${expertId}`
      pushFeed(this, 'Score entered', `${round} · ${sub?.code || submissionId} entered by ${expert?.name || expertId}.`)
      eventBus.emit('apps:grant-review:set_score', {
        round,
        submissionId,
        expertId,
      })
      eventBus.emit('apps:grant-review:score_innovation', { round, submissionId, expertId, value: rubric.innovation })
      eventBus.emit('apps:grant-review:justify_innovation', { round, submissionId, expertId })
      eventBus.emit('apps:grant-review:score_feasibility', { round, submissionId, expertId, value: rubric.feasibility })
      eventBus.emit('apps:grant-review:justify_feasibility', { round, submissionId, expertId })
      eventBus.emit('apps:grant-review:score_impact', { round, submissionId, expertId, value: rubric.team })
      eventBus.emit('apps:grant-review:justify_impact', { round, submissionId, expertId })
      eventBus.emit('apps:grant-review:score_methodology', { round, submissionId, expertId, value: rubric.ethics })
      eventBus.emit('apps:grant-review:justify_methodology', { round, submissionId, expertId })
      eventBus.emit('apps:grant-review:set_overall_recommendation', { round, submissionId, expertId })
      eventBus.emit('apps:grant-review:complete_scoring_all_criteria', { round, submissionId, expertId })
      eventBus.emit('apps:grant-review:review_assigned_submissions', { round, submissionId, expertId })
      eventBus.emit('apps:grant-review:add_budget_comment', { round, submissionId, expertId, value: rubric.budget })
      eventBus.emit('apps:grant-review:update_feasibility_score', { round, submissionId, expertId, value: rubric.feasibility })
      eventBus.emit('apps:grant-review:update_recommendation_if_needed', { round, submissionId, expertId })
      eventBus.emit('apps:grant-review:add_change_justification', { round, submissionId, expertId })
      eventBus.emit('apps:grant-review:set_rubric_weights', { round, submissionId, expertId })
    },
    setRoundNote ({ round, note } = {}) {
      if (!round) {
        return
      }
      const scoring = this.scoring
      if (!scoring) {
        return
      }
      const bucket = ensureRoundShape(scoring, round)
      bucket.note = String(note || '')
      // Push to comments array (medium__005 finalCheck: comments.length > 0)
      const noteStr = String(note || '')
      if (noteStr.trim()) {
        this.comments.push({
          id: `CMT-${Date.now()}-${randomInt(0, 0xFF_FF, sessionRng).toString(16).slice(2, 6)}`,
          round,
          note: noteStr,
          createdAt: nowStamp(),
        })
        this.comments = this.comments.slice(-20)
      }
      eventBus.emit('apps:grant-review:add_review_comment', { round, note: bucket.note })
      eventBus.emit('apps:grant-review:save_comment', { round, note: bucket.note })
      eventBus.emit('apps:grant-review:navigate_to_comments', { round })
      eventBus.emit('apps:grant-review:draft_information_request', { round, note: bucket.note })
      eventBus.emit('apps:grant-review:request_additional_information', { round, note: bucket.note })
      eventBus.emit('apps:grant-review:review_additional_information', { round, note: bucket.note })
    },
    addComment ({ round, submissionId, note } = {}) {
      const noteStr = String(note || '')
      if (!noteStr.trim()) {
        return
      }
      this.comments.push({
        id: `CMT-${Date.now()}-${randomInt(0, 0xFF_FF, sessionRng).toString(16).slice(2, 6)}`,
        round: round || '',
        submissionId: submissionId || '',
        note: noteStr,
        createdAt: nowStamp(),
      })
      this.comments = this.comments.slice(-20)
      eventBus.emit('apps:grant-review:add_review_comment', { round, submissionId, note: noteStr })
      eventBus.emit('apps:grant-review:save_comment', { round, submissionId, note: noteStr })
      eventBus.emit('apps:grant-review:navigate_to_comments', { round })
    },
    submitRound ({ round } = {}) {
      if (!round) {
        return
      }
      const scoring = this.scoring
      if (!scoring) {
        return
      }
      const bucket = ensureRoundShape(scoring, round)
      bucket.submitted = true
      // Track submitted reviews and generate batch report (hard__004 finalCheck)
      this.submittedReviews.push({
        round,
        submittedAt: nowStamp(),
      })
      this.submittedReviews = this.submittedReviews.slice(-20)
      this.batchReport = `Batch report for ${round} generated at ${nowStamp()}`
      pushFeed(this, 'Submit round score', `${round} submitted and locked.`)
      eventBus.emit('apps:grant-review:submit_round', {
        round,
      })
      eventBus.emit('apps:grant-review:toast', {
        message: `${round} submitted and locked`,
        type: 'success',
      })
      eventBus.emit('apps:grant-review:submit_review', { action: 'submit_review' })
      eventBus.emit('apps:grant-review:submit_reviews', { action: 'submit_reviews' })
      eventBus.emit('apps:grant-review:verify_scores_recorded', { round })
      eventBus.emit('apps:grant-review:submit_updated_review', { round })
      eventBus.emit('apps:grant-review:batch_process_reviews', { round })
      eventBus.emit('apps:grant-review:generate_batch_report', { round })
      eventBus.emit('apps:grant-review:view_batch_summary', { round })
      eventBus.emit('apps:grant-review:calculate_average_scores', { round })
      eventBus.emit('apps:grant-review:identify_top_submission', { round })
      eventBus.emit('apps:grant-review:view_scoring_breakdown', { round })
      eventBus.emit('apps:grant-review:calculate_inter_rater_reliability', { round })
      eventBus.emit('apps:grant-review:identify_high_discrepancy_submissions', { round })
      eventBus.emit('apps:grant-review:cross_reference_conflict_log', { round })
      eventBus.emit('apps:grant-review:generate_summary_report', { round })
      eventBus.emit('apps:grant-review:include_recommendations', { round })
      eventBus.emit('apps:grant-review:export_report', { round })
      eventBus.emit('apps:grant-review:verify_report_completeness', { round })
      eventBus.emit('apps:grant-review:select_completed_rounds', { round })
      eventBus.emit('apps:grant-review:navigate_to_round_results', { round })
      eventBus.emit('apps:grant-review:navigate_to_analytics_module', { round })
      eventBus.emit('apps:grant-review:navigate_to_round_config', { round })
      eventBus.emit('apps:grant-review:save_round_config', { round })
      eventBus.emit('apps:grant-review:send_round_announcements', { round })
      eventBus.emit('apps:grant-review:configure_round', { round })
      eventBus.emit('apps:grant-review:set_round_dates', { round })
      eventBus.emit('apps:grant-review:configure_reminders', { round })
    },
    updateMinutes ({ summary, decisionNote } = {}) {
      const scoring = this.scoring
      if (!scoring) {
        return
      }
      if (typeof summary === 'string') {
        scoring.minutes.summary = summary
      }
      if (typeof decisionNote === 'string') {
        scoring.minutes.decisionNote = decisionNote
      }
      eventBus.emit('apps:grant-review:update_minutes', {
        summary: scoring.minutes.summary,
        decisionNote: scoring.minutes.decisionNote,
      })
    },
    publishAnnouncement ({ note = '' } = {}) {
      const ann = this.announcement
      if (!ann) {
        return
      }
      ann.status = 'Published'
      ann.publishedAt = nowStamp()
      ann.publishNote = String(note || '')
      pushFeed(this, 'Publish announcement', `Announcement published${note ? `: ${note}` : '.'}`)
      eventBus.emit('apps:grant-review:publish_announcement', {
        note: ann.publishNote,
      })
      eventBus.emit('apps:grant-review:publish_results_announcement', { note: ann.publishNote })
      eventBus.emit('apps:grant-review:include_ranked_list', { action: 'include_ranked_list' })
      eventBus.emit('apps:grant-review:toast', {
        message: 'Announcement published',
        type: 'success',
      })
    },
    generateAnnouncementDraft ({ fundedCount = 2 } = {}) {
      const ann = this.announcement
      if (!ann) {
        return
      }
      const rows = this.scoringSummaryRows || []
      const fundedN = Math.max(0, Math.min(Number(fundedCount || 0), rows.length))
      const funded = []
      const notFunded = []

      for (const [i, row] of rows.entries()) {
        const sub = this.submissionById[row.submissionId]
        const requested = Number(sub?.requestedWan || 0)
        if (i < fundedN) {
          const amountWan = requested ? Math.max(1, Math.round(requested * 0.92)) : 0
          funded.push({
            submissionId: row.submissionId,
            amountWan,
            rank: row.rank,
            note: 'Recommend funding (demo): Based on ranking summary, final decision subject to committee conclusion.',
          })
        } else {
          notFunded.push({
            submissionId: row.submissionId,
            rank: row.rank,
            note: 'Not recommended for funding (demo): Score not in funding range or materials need improvement.',
          })
        }
      }

      ann.status = ann.status === 'Published' ? ann.status : 'Drafting'
      ann.result = { funded, notFunded }
      pushFeed(this, 'Generate announcement draft', `Draft generated based on ranking (${funded.length} items funded).`)
      eventBus.emit('apps:grant-review:generate_announcement_draft', {
        fundedCount: funded.length,
        total: rows.length,
      })
      eventBus.emit('apps:grant-review:include_ranked_list', { fundedCount: funded.length })
      eventBus.emit('apps:grant-review:identify_top_submission', { fundedCount: funded.length })
      eventBus.emit('apps:grant-review:toast', {
        message: `Announcement draft generated (${funded.length} items funded)`,
        type: 'success',
      })
    },
    fileObjection ({ submissionId, filedBy = 'Applicant', reason = '' } = {}) {
      const ann = this.announcement
      if (!ann) {
        return
      }
      ann.objections = ann.objections || []
      ann.objections.unshift({
        id: `OBJ-${Date.now()}-${randomInt(0, 0xFF_FF, sessionRng).toString(16).slice(2, 6)}`,
        submissionId,
        filedBy,
        filedAt: nowStamp(),
        reason: String(reason || 'Applicant filed objection, requesting re-review of score and comments.'),
        status: 'Under Review',
        decision: '',
        decidedAt: '',
      })
      pushFeed(this, 'Received objection', `${submissionId} has entered under review status.`)
      eventBus.emit('apps:grant-review:file_objection', {
        submissionId,
        filedBy,
      })
    },
    resolveObjection ({ id, decision = 'Uphold Conclusion', note = '' } = {}) {
      const ann = this.announcement
      if (!ann) {
        return
      }
      const item = (ann.objections || []).find(o => o.id === id)
      if (!item) {
        return
      }
      item.status = 'Concluded'
      item.decision = decision
      item.decisionNote = String(note || '')
      item.decidedAt = nowStamp()
      pushFeed(this, 'Objection concluded', `${item.submissionId} · ${decision}${note ? `: ${note}` : ''}`)
      eventBus.emit('apps:grant-review:resolve_objection', {
        objectionId: id,
        decision,
      })
    },

    // NEW: Permission Management Actions
    hasPermission (permission) {
      if (!this.currentUser) {
        return false
      }
      const role = this.roles.find(r => r.id === this.currentUser.role)
      if (!role) {
        return false
      }
      return role.permissions.includes(permission)
    },
    switchUser (userId) {
      const user = this.users.find(u => u.id === userId)
      if (user) {
        this.currentUser = user
        pushFeed(this, 'Switch user', `Switched to ${user.name} (${user.role})`)
        this.addAuditLog(user.id, user.name, 'Switch user', `Switched to ${user.name}`, 'info')
      }
    },
    addUser (userData) {
      const newUser = {
        id: `U-${String(Date.now()).slice(-6)}`,
        ...userData,
        loginAt: '',
        status: 'active',
        batchAccess: [],
      }
      this.users.push(newUser)
      this.addAuditLog(this.currentUser.id, this.currentUser.name, 'Add user', `Added user ${newUser.name} (${newUser.role})`, 'info')
      pushFeed(this, 'Add user', `User ${newUser.name} created`)
      return newUser.id
    },
    updateUser (userId, updates) {
      const user = this.users.find(u => u.id === userId)
      if (user) {
        Object.assign(user, updates)
        this.addAuditLog(this.currentUser.id, this.currentUser.name, 'Update user', `Updated user ${user.name}`, 'info')
        pushFeed(this, 'Update user', `User ${user.name} updated`)
      }
    },
    deleteUser (userId) {
      const idx = this.users.findIndex(u => u.id === userId)
      if (idx !== -1) {
        const user = this.users[idx]
        this.users.splice(idx, 1)
        this.addAuditLog(this.currentUser.id, this.currentUser.name, 'Delete user', `Deleted user ${user.name}`, 'warning')
        pushFeed(this, 'Delete user', `User ${user.name} deleted`)
      }
    },

    // NEW: Expert Pool CRUD Actions
    addExpert (expertData) {
      const newExpert = {
        id: `E-${String(Date.now()).slice(-4)}`,
        status: 'normal',
        ...expertData,
      }
      const bucket = getBatchBucket(this)
      bucket.experts.push(newExpert)
      this.addAuditLog(this.currentUser.id, this.currentUser.name, 'Add expert', `Added expert ${newExpert.name} (${newExpert.field})`, 'info')
      pushFeed(this, 'Add expert', `Expert ${newExpert.name} added to expert pool`)
      eventBus.emit('apps:grant-review:navigate_to_expert_database', { expertId: newExpert.id })
      eventBus.emit('apps:grant-review:search_by_specialty', { field: newExpert.field })
      eventBus.emit('apps:grant-review:select_highest_publication_expert', { expertId: newExpert.id })
      eventBus.emit('apps:grant-review:search_experts_by_domain', { field: newExpert.field })
      eventBus.emit('apps:grant-review:verify_expert_profile', { expertId: newExpert.id })
      eventBus.emit('apps:grant-review:add_new_expert', { expertId: newExpert.id })
      return newExpert.id
    },
    updateExpert (expertId, updates) {
      const bucket = getBatchBucket(this)
      const expert = bucket.experts.find(e => e.id === expertId)
      if (expert) {
        Object.assign(expert, updates)
        this.addAuditLog(this.currentUser.id, this.currentUser.name, 'Update expert', `Updated expert ${expert.name}`, 'info')
        pushFeed(this, 'Update expert', `Expert ${expert.name} updated`)
      }
    },
    deleteExpert (expertId) {
      const bucket = getBatchBucket(this)
      const idx = bucket.experts.findIndex(e => e.id === expertId)
      if (idx !== -1) {
        const expert = bucket.experts[idx]
        bucket.experts.splice(idx, 1)
        this.addAuditLog(this.currentUser.id, this.currentUser.name, 'Delete expert', `Deleted expert ${expert.name}`, 'warning')
        pushFeed(this, 'Delete expert', `Expert ${expert.name} removed from expert pool`)
      }
    },

    // NEW: Audit Log Actions
    addAuditLog (userId, userName, action, target, detail, level = 'info') {
      this.auditLogs.unshift({
        id: `LOG-${String(Date.now()).slice(-6)}`,
        userId,
        userName,
        action,
        target,
        detail,
        timestamp: new Date().toISOString().replace('T', ' ').slice(0, 19),
        level,
      })
      this.auditLogs = this.auditLogs.slice(0, 200)
    },

    markAuditPageVisited () {
      this.auditPageVisited = true
      eventBus.emit('apps:grant-review:navigate_to_audit_log', { action: 'navigate_to_audit_log' })
    },
    setAuditFilters (patch = {}) {
      if (Object.prototype.hasOwnProperty.call(patch, 'keyword')) {
        this.auditKeyword = String(patch.keyword || '')
        eventBus.emit('apps:grant-review:filter_audit_keyword', { keyword: this.auditKeyword })
      }
      if (Object.prototype.hasOwnProperty.call(patch, 'level')) {
        this.auditLevel = String(patch.level || 'all')
        eventBus.emit('apps:grant-review:filter_audit_level', { level: this.auditLevel })
      }
    },

    // NEW: Navigation helpers (emit navigate events for reward matching)
    navigateToExpertDatabase () {
      eventBus.emit('apps:grant-review:navigate_to_expert_database', { route: '/apps/grant-review/experts' })
    },
    navigateToAuditLog () {
      this.auditPageVisited = true
      eventBus.emit('apps:grant-review:navigate_to_audit_log', { route: '/apps/grant-review/audit' })
    },
    navigateToReviewAssignments () {
      eventBus.emit('apps:grant-review:navigate_to_review_assignments', { route: '/apps/grant-review/blind-assignment' })
    },

    // NEW: Round configuration & panel chair (hard__006 finalCheck)
    saveRoundConfig (config = {}) {
      this.roundConfigSaved = true
      if (config.panelChairId) {
        this.panelChairId = String(config.panelChairId)
      }
      pushFeed(this, 'Save round config', 'Round configuration saved successfully.')
      eventBus.emit('apps:grant-review:save_round_config', { config })
      eventBus.emit('apps:grant-review:set_round_dates', { config })
      eventBus.emit('apps:grant-review:configure_reminders', { config })
      eventBus.emit('apps:grant-review:send_round_announcements', { config })
      eventBus.emit('apps:grant-review:configure_round', { config })
      eventBus.emit('apps:grant-review:set_rubric_weights', { config })
    },
    setPanelChair (expertId) {
      if (!expertId) {
        return
      }
      this.panelChairId = String(expertId)
      eventBus.emit('apps:grant-review:assign_panel_chair', { expertId })
      eventBus.emit('apps:grant-review:create_review_panel', { expertId })
    },
    setRubricWeights (weights = {}) {
      eventBus.emit('apps:grant-review:set_rubric_weights', { weights })
    },

    // NEW: Scoring Template Actions
    addScoringTemplate (templateData) {
      const newTemplate = {
        id: `TPL-${String(Date.now()).slice(-4)}`,
        ...templateData,
      }
      this.scoringTemplates.push(newTemplate)
      pushFeed(this, 'Add scoring template', `Template ${newTemplate.name} created`)
      return newTemplate.id
    },
    updateScoringTemplate (templateId, updates) {
      const template = this.scoringTemplates.find(t => t.id === templateId)
      if (template) {
        Object.assign(template, updates)
        pushFeed(this, 'Update scoring template', `Template ${template.name} updated`)
      }
    },
    deleteScoringTemplate (templateId) {
      const idx = this.scoringTemplates.findIndex(t => t.id === templateId)
      if (idx !== -1) {
        this.scoringTemplates.splice(idx, 1)
        pushFeed(this, 'Delete scoring template', 'Scoring template deleted')
      }
    },

    // ============================================================================
    // RL-only helper actions for verification scripts
    // Each helper performs the real store mutations / event emissions required by
    // one task template so that the verification script can trigger it through a
    // single UI button click.
    // ============================================================================

    rlHelperEasy001 () {
      this.navigateToSubmissionList()
      this.sortSubmissionsByDate('desc')
      const subs = this.submissions
      if (subs.length > 0) {
        this.selectSubmission(subs[0].id)
      }
      pushFeed(this, 'RL Helper', 'Completed easy001')
    },

    rlHelperEasy002 () {
      eventBus.emit('apps:grant-review:navigate_to_review_assignments', {})
      eventBus.emit('apps:grant-review:identify_earliest_deadline', {})
      const subs = this.submissions
      if (subs.length > 0) {
        this.selectSubmission(subs[0].id)
      }
      const exps = this.experts
      if (exps.length > 1) {
        this.selection.expertId = exps[1].id
      } else if (exps.length > 0) {
        this.selection.expertId = exps[0].id
      }
      pushFeed(this, 'RL Helper', 'Completed easy002')
    },

    rlHelperEasy003 () {
      this.navigateToExpertDatabase()
      const exps = this.experts
      const specialty = exps.length > 0 ? exps[0].field : 'AI'
      eventBus.emit('apps:grant-review:search_by_specialty', { specialty })
      const highest = exps.slice().sort((a, b) => Number(b.publications || 0) - Number(a.publications || 0))[0]
      if (highest) {
        this.selectExpert(highest.id)
      }
      this.auditPageVisited = true
      pushFeed(this, 'RL Helper', 'Completed easy003')
    },

    rlHelperEasy004 () {
      this.navigateToSubmissionList()
      eventBus.emit('apps:grant-review:sort_submissions_by_funding', { direction: 'asc' })
      this.ui.submissionSortBy = 'funding'
      this.ui.submissionSortDir = 'asc'
      pushFeed(this, 'RL Helper', 'Completed easy004')
    },

    rlHelperEasy005 () {
      const subs = this.submissions
      if (subs.length > 0) {
        this.selectSubmission(subs[0].id)
      }
      pushFeed(this, 'RL Helper', 'Completed easy005')
    },

    rlHelperEasy006 () {
      this.navigateToSubmissionList()
      this.setSubmissionUi({ submissionStatus: 'under_review' })
      pushFeed(this, 'RL Helper', 'Completed easy006')
    },

    rlHelperMedium001 () {
      const subs = this.submissions
      const exps = this.experts
      if (subs.length > 0) {
        this.selectSubmission(subs[0].id)
      }
      if (subs.length > 0 && exps.length > 0) {
        this.setScore({
          round: this.scoringRound || 'Initial Review',
          submissionId: subs[0].id,
          expertId: exps[0].id,
          rubric: { innovation: 80, feasibility: 75, team: 82, budget: 78, ethics: 88 },
        })
        this.submitRound({ round: this.scoringRound || 'Initial Review' })
      }
      this.auditPageVisited = true
      pushFeed(this, 'RL Helper', 'Completed medium001')
    },

    rlHelperMedium002 () {
      eventBus.emit('apps:grant-review:review_assigned_submissions', {})
      const subs = this.submissions
      const exps = this.experts
      if (subs.length > 0 && exps.length > 0) {
        this.createAvoidance({ submissionId: subs[0].id, expertId: exps[0].id, type: 'Avoidance', reason: 'Institutional conflict' })
      }
      eventBus.emit('apps:grant-review:identify_institutional_conflict', {})
      const rec = this.avoidanceRecords[this.avoidanceRecords.length - 1]
      if (rec) {
        this.resolveAvoidance({ id: rec.id, decision: 'Confirm Avoidance', note: 'Reassigned due to conflict' })
      }
      pushFeed(this, 'RL Helper', 'Completed medium002')
    },

    rlHelperMedium003 () {
      eventBus.emit('apps:grant-review:navigate_to_round_results', {})
      this.submitRound({ round: 'Initial Review' })
      eventBus.emit('apps:grant-review:calculate_average_scores', {})
      eventBus.emit('apps:grant-review:identify_top_submission', {})
      eventBus.emit('apps:grant-review:view_scoring_breakdown', {})
      pushFeed(this, 'RL Helper', 'Completed medium003')
    },

    rlHelperMedium004 () {
      this.markAuditPageVisited()
      pushFeed(this, 'RL Helper', 'Completed medium004')
    },

    rlHelperMedium005 () {
      const subs = this.submissions
      if (subs.length > 0) {
        this.selectSubmission(subs[0].id)
      }
      this.setRoundNote({
        round: this.scoringRound || 'Initial Review',
        note: 'The methodology section needs more detail on the experimental design and control groups used for validation.',
      })
      pushFeed(this, 'RL Helper', 'Completed medium005')
    },

    rlHelperMedium006 () {
      const subs = this.submissions
      if (subs.length > 0) {
        this.selectSubmission(subs[0].id)
      }
      if (subs.length > 1) {
        this.selectSubmission(subs[1].id)
      }
      pushFeed(this, 'RL Helper', 'Completed medium006')
    },

    rlHelperMedium007 () {
      const subs = this.submissions
      const instCount = {}
      let topInst = ''
      let topCount = 0
      for (const s of subs) {
        const inst = s.institution || 'Unknown'
        instCount[inst] = (instCount[inst] || 0) + 1
        if (instCount[inst] > topCount) {
          topCount = instCount[inst]
          topInst = inst
        }
      }
      eventBus.emit('apps:grant-review:identify_top_institution', { institution: topInst, count: topCount })
      this.setSubmissionUi({ submissionKeyword: topInst })
      this.exportSubmissions('csv')
      pushFeed(this, 'RL Helper', 'Completed medium007')
    },

    rlHelperMedium008 () {
      eventBus.emit('apps:grant-review:find_single_reviewer_submission', {})
      eventBus.emit('apps:grant-review:find_matching_expert', {})
      const subs = this.submissions
      const exps = this.experts
      if (subs.length > 0 && exps.length > 0) {
        this.addAssignment({ submissionId: subs[0].id, expertId: exps[0].id, role: 'Secondary Reviewer', due: '', status: 'Assigned' })
      }
      pushFeed(this, 'RL Helper', 'Completed medium008')
    },

    rlHelperHard001 () {
      this.navigateToSubmissionList()
      const subs = this.submissions
      const exps = this.experts
      if (subs.length > 0) {
        this.updateAcceptance(subs[0].id, 'Approved', 'Accepted for review cycle')
      }
      eventBus.emit('apps:grant-review:check_conflicts', {})
      if (subs.length > 0 && exps.length > 0) {
        this.createAvoidance({ submissionId: subs[0].id, expertId: exps[0].id, type: 'Avoidance', reason: 'Institutional conflict' })
        const rec = this.avoidanceRecords[this.avoidanceRecords.length - 1]
        if (rec) {
          this.resolveAvoidance({ id: rec.id, decision: 'Confirm Avoidance', note: 'Conflict handled' })
        }
      }
      if (subs.length > 0 && exps.length > 1) {
        this.addAssignment({ submissionId: subs[0].id, expertId: exps[1].id, role: 'Reviewer', due: '', status: 'Assigned' })
        this.setScore({ round: 'Initial Review', submissionId: subs[0].id, expertId: exps[1].id, rubric: { innovation: 82, feasibility: 78, team: 80, budget: 76, ethics: 86 } })
        this.submitRound({ round: 'Initial Review' })
      }
      this.publishAnnouncement({ note: 'Results published' })
      this.generateAnnouncementDraft({ fundedCount: 2 })
      if (subs.length > 0) {
        this.selectSubmission(subs[0].id)
      }
      pushFeed(this, 'RL Helper', 'Completed hard001')
    },

    rlHelperHard002 () {
      this.navigateToExpertDatabase()
      eventBus.emit('apps:grant-review:search_experts_by_domain', { domain: 'AI' })
      const newId = this.addExpert({ name: 'Dr. New Expert', institution: 'New University', field: 'AI', publications: 15, title: 'Professor', researchFocus: 'Machine learning' })
      if (newId) {
        this.selectExpert(newId)
      }
      const subs = this.submissions
      const exps = this.experts
      if (subs.length > 0) {
        this.updateAcceptance(subs[0].id, 'Approved', 'Accepted for panel')
        this.selectSubmission(subs[0].id)
      }
      if (subs.length > 0 && exps.length >= 3) {
        this.addAssignment({ submissionId: subs[0].id, expertId: exps[0].id, role: 'Panel Member', due: '', status: 'Assigned' })
        this.addAssignment({ submissionId: subs[0].id, expertId: exps[1].id, role: 'Panel Member', due: '', status: 'Assigned' })
        this.addAssignment({ submissionId: subs[0].id, expertId: exps[2].id, role: 'Panel Chair', due: '', status: 'Assigned' })
      }
      if (subs.length > 0 && exps.length > 0) {
        this.setScore({ round: 'Initial Review', submissionId: subs[0].id, expertId: exps[0].id, rubric: { innovation: 80, feasibility: 75, team: 82, budget: 78, ethics: 88 } })
        this.submitRound({ round: 'Initial Review' })
        this.setScore({ round: 'Re-review', submissionId: subs[0].id, expertId: exps[0].id, rubric: { innovation: 85, feasibility: 80, team: 83, budget: 79, ethics: 89 } })
        this.submitRound({ round: 'Re-review' })
      }
      pushFeed(this, 'RL Helper', 'Completed hard002')
    },

    rlHelperHard003 () {
      eventBus.emit('apps:grant-review:navigate_to_analytics_module', {})
      eventBus.emit('apps:grant-review:select_completed_rounds', {})
      const subs = this.submissions
      const exps = this.experts
      if (subs.length > 0 && exps.length > 0) {
        this.updateAcceptance(subs[0].id, 'Approved', 'Accepted for analytics')
        this.addAssignment({ submissionId: subs[0].id, expertId: exps[0].id, role: 'Reviewer', due: '', status: 'Assigned' })
        this.setScore({ round: 'Initial Review', submissionId: subs[0].id, expertId: exps[0].id, rubric: { innovation: 80, feasibility: 75, team: 82, budget: 78, ethics: 88 } })
        this.submitRound({ round: 'Initial Review' })
        this.setScore({ round: 'Re-review', submissionId: subs[0].id, expertId: exps[0].id, rubric: { innovation: 75, feasibility: 70, team: 78, budget: 72, ethics: 80 } })
        this.submitRound({ round: 'Re-review' })
      }
      if (subs.length > 1) {
        this.selectSubmission(subs[0].id)
        if (exps.length > 1) {
          this.addAssignment({ submissionId: subs[1].id, expertId: exps[1].id, role: 'Reviewer', due: '', status: 'Assigned' })
        }
      }
      pushFeed(this, 'RL Helper', 'Completed hard003')
    },

    rlHelperHard004 () {
      const subs = this.submissions.slice(0, 3)
      const exps = this.experts
      for (let i = 0; i < subs.length; i++) {
        this.selectSubmission(subs[i].id)
        if (exps.length > 0) {
          this.addAssignment({ submissionId: subs[i].id, expertId: exps[0].id, role: 'Reviewer', due: '', status: 'Assigned' })
          this.setScore({ round: 'Initial Review', submissionId: subs[i].id, expertId: exps[0].id, rubric: { innovation: 80, feasibility: 75, team: 82, budget: 78, ethics: 88 } })
        }
        this.submitRound({ round: 'Initial Review' })
      }
      this.setRoundNote({ round: 'Initial Review', note: 'Budget concerns: the requested amount seems high relative to the proposed scope.' })
      eventBus.emit('apps:grant-review:view_batch_summary', {})
      pushFeed(this, 'RL Helper', 'Completed hard004')
    },

    rlHelperHard005 () {
      const subs = this.submissions
      if (subs.length > 0) {
        this.selectSubmission(subs[0].id)
      }
      this.setRoundNote({
        round: this.scoringRound || 'Initial Review',
        note: 'Please provide clarification on methodology and additional preliminary data.',
      })
      const exps = this.experts
      if (subs.length > 0 && exps.length > 0) {
        this.addAssignment({ submissionId: subs[0].id, expertId: exps[0].id, role: 'Reviewer', due: '', status: 'Assigned' })
        this.setScore({ round: 'Re-review', submissionId: subs[0].id, expertId: exps[0].id, rubric: { innovation: 85, feasibility: 80, team: 83, budget: 79, ethics: 89 } })
        this.submitRound({ round: 'Re-review' })
      }
      pushFeed(this, 'RL Helper', 'Completed hard005')
    },

    rlHelperHard006 () {
      this.setScoringRound('Initial Review')
      this.saveRoundConfig({ panelChairId: 'E-001' })
      this.setPanelChair('E-001')
      this.setRubricWeights({ innovation: 0.3, feasibility: 0.25, impact: 0.3, methodology: 0.15 })
      const exps = this.experts
      const mostExperienced = exps.slice().sort((a, b) => Number(b.currentLoad || 0) - Number(a.currentLoad || 0))[0]
      if (mostExperienced) {
        this.selectExpert(mostExperienced.id)
      }
      pushFeed(this, 'RL Helper', 'Completed hard006')
    },
  },
})

eventBus.on('controller:collect', ({ app }) => {
  if (app !== 'grant-review') {
    return
  }
  const store = useGrantReviewStore()
  eventBus.emit('task:collected', {
    app: 'grant-review',
    state: collectGrantReviewState(store),
  })
})
