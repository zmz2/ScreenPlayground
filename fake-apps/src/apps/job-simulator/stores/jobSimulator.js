import { defineStore } from 'pinia'
import { eventBus } from '@/shared/controller'
import { createSessionRng, pickByRng } from '@/shared/utils/sessionRandom'

const batchPrefixes = ['Job Progress', 'Sprint Progress', 'Review Record', 'Screening Progress', 'Job Cycle', 'Follow-up Cycle']
const batchSuffixes = ['Ink Blue', 'Cold Cyan', 'Dawn Gold', 'Mist Gray', 'Night Voyage', 'Star Chart']

let activeSessionRng = Math.random

function resetSessionRng () {
  activeSessionRng = createSessionRng()
}

function roll () {
  return activeSessionRng()
}

function cloneState (value) {
  try {
    return JSON.parse(JSON.stringify(value ?? null))
  } catch {
    return null
  }
}

function makeHistoryId (prefix = 'history') {
  return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`
}

function makeBatchTag () {
  const prefix = pickByRng(batchPrefixes, roll)
  const suffix = pickByRng(batchSuffixes, roll)
  const serial = randomInt(11, 99)
  return `${prefix}-${suffix}-${serial}`
}

function getOfferPayload (job = null) {
  if (!job) {
    return null
  }
  const baseSalary = Number(job.salaryMax || job.salaryMin || 18)
  return {
    annualPackageK: baseSalary * sample([13, 14, 15]),
    growthScore: randomInt(62, 91),
    stabilityScore: randomInt(55, 94),
    commuteScore: randomInt(48, 90),
    flexibilityScore: randomInt(52, 88),
    note: sample([
      'Team is stable with mature mentoring system, suitable for continuous growth.',
      'Fast-paced business, but you will quickly access core projects.',
      'Large growth potential with clear probation goals.',
      'High intensity but more aggressive promotion and bonus opportunities.',
    ]),
  }
}

function buildOfferCompareScore (offer = {}, weights = {}) {
  const weightSalary = Number(weights.salary ?? 35)
  const weightGrowth = Number(weights.growth ?? 25)
  const weightStability = Number(weights.stability ?? 20)
  const weightCommute = Number(weights.commute ?? 20)
  const totalWeight = Math.max(1, weightSalary + weightGrowth + weightStability + weightCommute)
  const salaryScore = Math.min(100, Math.round(Number(offer.annualPackageK || 0) / 6))
  const weighted = (
    salaryScore * weightSalary
    + Number(offer.growthScore || 0) * weightGrowth
    + Number(offer.stabilityScore || 0) * weightStability
    + Number(offer.commuteScore || 0) * weightCommute
  ) / totalWeight
  return Math.round(weighted)
}

function emitJobEvent (name, payload = {}) {
  eventBus.emit(`apps:job-simulator:${name}`, payload)
}

function uid (prefix = 'id') {
  return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`
}

function sample (list = []) {
  if (!Array.isArray(list) || list.length === 0) {
    return ''
  }
  return list[Math.floor(roll() * list.length)]
}

function sampleMany (list = [], count = 1) {
  const clone = [...list]
  const output = []
  while (clone.length > 0 && output.length < count) {
    const index = Math.floor(roll() * clone.length)
    output.push(clone[index])
    clone.splice(index, 1)
  }
  return output
}

function randomInt (min, max) {
  const low = Math.ceil(min)
  const high = Math.floor(max)
  return Math.floor(roll() * (high - low + 1)) + low
}

function nowText () {
  return new Date().toLocaleString('en-US', { hour12: false })
}

function addDays (date, days) {
  const copy = new Date(date)
  copy.setDate(copy.getDate() + Number(days || 0))
  return copy
}

function dateKey (date) {
  const d = new Date(date)
  const year = d.getFullYear()
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function toMoneyK (value) {
  const n = Number(value || 0)
  return `${Math.round(n)}k`
}

function salaryText (min, max, monthCount = 12) {
  return `${toMoneyK(min)}-${toMoneyK(max)}·${monthCount} months`
}

function parseExpectedSalary (raw = '') {
  const text = String(raw || '')
  const match = text.match(/(\d+(?:\.\d+)?)\s*k/i)
  if (match) {
    return Number(match[1]) || 0
  }
  return Number(text.replace(/[^\d.]/g, '')) || 0
}

function ensureArray (value) {
  return Array.isArray(value) ? value : []
}

function stageToStatus (stage = '') {
  if (stage === 'Offer Received') {
    return 'Offer Received'
  }
  if (stage === 'Rejected') {
    return 'Rejected'
  }
  if (stage === 'Interview Invitation' || stage === 'Pending Result') {
    return 'Interview Invitation'
  }
  return 'Initial Screening'
}

function progressTemplates () {
  return ['Application Sent', 'Resume Viewed', 'Screening Passed', 'Interview Invitation', 'Pending Result', 'Offer Received', 'Rejected']
}

const industryPool = ['Internet', 'Finance', 'Education', 'Manufacturing', 'Healthcare', 'Retail', 'Gaming', 'New Energy', 'Consulting']
const cityPool = ['Shanghai', 'Beijing', 'Shenzhen', 'Guangzhou', 'Hangzhou', 'Chengdu', 'Nanjing', 'Suzhou', 'Wuhan', 'Xian']
const rolePool = ['Frontend Engineer', 'Backend Engineer', 'Product Manager', 'Data Analyst', 'Marketing Specialist', 'Operations Specialist', 'QA Engineer', 'UI Designer', 'Algorithm Engineer', 'Sales Consultant', 'HR Specialist']
const educationPool = ['College', 'Bachelor', 'Master', 'Any']
const expPool = ['Any', 'Fresh Graduate', '1-3 years', '3-5 years', '5+ years']
const jobTypePool = ['Full-time', 'Internship', 'Part-time']
const interviewModePool = ['Phone', 'Video', 'In-person']
const benefitPool = ['Social Insurance', 'Extended Insurance', 'Flexible Work', 'Weekend Off', 'Meal Allowance', 'Transportation Subsidy', 'Annual Checkup', 'Paid Leave', 'Growth Training', 'Quarterly Bonus']
const rejectionReasons = ['Experience mismatch', 'Position closed', 'Overall evaluation not matching', 'Direction inconsistent with team needs']

const companyPrefix = ['Aurora', 'CloudTech', 'Red', 'StarCore', 'SmartLink', 'GreenHorizon', 'SkyRise', 'MorningLight', 'Zeyuan', 'NewDomain', 'BlueShore', 'Pilot']
const companySuffix = ['Technology', 'Future', 'Consulting', 'Capital', 'AI', 'Software', 'Industry', 'Education', 'Data', 'Network']

function buildRoleSalary (role = '') {
  if (role.includes('Algorithm')) {
    return [28, 45]
  }
  if (role.includes('Backend')) {
    return [20, 34]
  }
  if (role.includes('Frontend')) {
    return [18, 30]
  }
  if (role.includes('Product')) {
    return [20, 36]
  }
  if (role.includes('Data')) {
    return [18, 32]
  }
  if (role.includes('QA') || role.includes('Test')) {
    return [14, 24]
  }
  if (role.includes('Design')) {
    return [15, 26]
  }
  if (role.includes('Sales')) {
    return [10, 22]
  }
  return [12, 24]
}

function createCompanies (count = 56) {
  const companies = []
  for (let i = 0; i < count; i += 1) {
    const name = `${sample(companyPrefix)}${sample(companySuffix)}`
    companies.push({
      id: uid('co'),
      name: `${name}${i % 3 === 0 ? '' : ' Group'}`,
      size: sample(['50-150 employees', '150-500 employees', '500-2000 employees', '2000+ employees']),
      industry: sample(industryPool),
      benefits: sampleMany(benefitPool, randomInt(3, 5)),
      desc: sample(['Focus on enterprise digital transformation', 'Innovative team in high-growth phase', 'Emphasis on talent development and long-term growth', 'Focus on collaboration and engineering quality']),
    })
  }
  return companies
}

function createJobs (companies = []) {
  const jobs = []
  for (const company of ensureArray(companies)) {
    const count = randomInt(2, 5)
    const pickedRoles = sampleMany(rolePool, Math.min(count, rolePool.length))
    for (const role of pickedRoles) {
      const [baseMin, baseMax] = buildRoleSalary(role)
      const min = Math.max(6, baseMin + randomInt(-2, 3))
      const max = Math.max(min + 2, baseMax + randomInt(-3, 4))
      const monthCount = sample([12, 13, 14])
      const city = sample(cityPool)
      jobs.push({
        id: uid('job'),
        companyId: company.id,
        companyName: company.name,
        companyIndustry: company.industry,
        companySize: company.size,
        benefits: sampleMany(company.benefits, Math.min(3, company.benefits.length)),
        title: role,
        salaryMin: min,
        salaryMax: max,
        salaryText: salaryText(min, max, monthCount),
        city,
        education: sample(educationPool),
        expRequirement: sample(expPool),
        jobType: sample(jobTypePool),
        tags: sampleMany(['Undervalued Growth', 'High-potential Team', 'Stable Business', 'Tech-driven', 'Learning Organization', 'High Autonomy', 'Cross-team Collaboration'], 3),
        responsibilities: sampleMany([
          'Participate in business requirements analysis and solution design',
          'Drive module development and ensure delivery quality',
          'Collaborate efficiently with product, design and QA',
          'Optimize system performance and improve maintainability',
          'Document best practices and technical specifications',
        ], 3),
        qualifications: sampleMany([
          'Solid professional foundation',
          'Good communication and collaboration skills',
          'Ability to independently identify and solve problems',
          'Sensitivity to business objectives',
          'Related project experience preferred',
        ], 3),
        salaryDetail: `${monthCount} months salary, including performance and project allowances`,
        mapLabel: `${city} · ${sample(['Xuhui District', 'Haidian District', 'Nanshan District', 'Tianhe District', 'Binjiang District', 'High-Tech Zone'])}`,
        postedAt: dateKey(addDays(new Date(), -(jobs.length % 30))),
      })
    }
  }
  return jobs
}

function createDefaultResumes () {
  return [
    {
      id: uid('cv'),
      name: 'General Product Resume',
      avatar: 'Local Avatar A',
      template: 'Simple',
      intent: 'Product Manager',
      education: 'Bachelor · Information Management',
      work: '2 years of internet product experience',
      project: 'Growth projects, membership system redesign',
      skills: ['Requirements Analysis', 'Prototyping', 'Data Analysis'],
      summary: 'Focus on user value and business growth, skilled at cross-team collaboration to drive execution.',
    },
    {
      id: uid('cv'),
      name: 'Data Analysis Resume',
      avatar: 'Local Avatar B',
      template: 'Professional',
      intent: 'Data Analyst',
      education: 'Bachelor · Statistics',
      work: '1 year of business analysis experience',
      project: 'Channel attribution analysis, retention improvement',
      skills: ['SQL', 'Python', 'Visualization'],
      summary: 'Data-driven business decisions, focused on metric system building.',
    },
    {
      id: uid('cv'),
      name: 'Creative Position Resume',
      avatar: 'Local Avatar C',
      template: 'Creative',
      intent: 'UI Designer',
      education: 'Bachelor · Visual Communication',
      work: '1 year of design internship experience',
      project: 'E-commerce campaign pages, design system components',
      skills: ['Figma', 'Interaction Design', 'Visual Design'],
      summary: 'Balances aesthetics and usability, values design-development collaboration efficiency.',
    },
  ]
}

function resumeCompletion (resume) {
  if (!resume) {
    return 0
  }
  const checks = [
    ['avatar', 10],
    ['name', 10],
    ['intent', 14],
    ['education', 14],
    ['work', 14],
    ['project', 14],
    ['skills', 14],
    ['summary', 10],
  ]
  let score = 0
  for (const [key, weight] of checks) {
    const value = resume[key]
    if (Array.isArray(value)) {
      if (value.length > 0) {
        score += weight
      }
    } else if (String(value || '').trim()) {
      score += weight
    }
  }
  return Math.min(100, score)
}

function formatTimelineItem (stage, note = '') {
  return {
    id: uid('line'),
    stage,
    note,
    at: nowText(),
  }
}

function createInitialMessages () {
  return [
    {
      id: uid('msg'),
      type: 'System Notification',
      title: 'Welcome to Career Assistant',
      content: 'Jobs, feedback and interview process are ready for you to start.',
      at: nowText(),
      read: false,
    },
  ]
}

function buildTimelineForStage (stage = 'Application Sent', companyName = '') {
  const timeline = [formatTimelineItem('Application Sent', 'Applied with default resume')]
  if (['Resume Viewed', 'Screening Passed', 'Interview Invitation', 'Pending Result', 'Offer Received', 'Rejected'].includes(stage)) {
    timeline.push(formatTimelineItem('Resume Viewed', 'HR has viewed your resume.'))
  }
  if (['Screening Passed', 'Interview Invitation', 'Pending Result', 'Offer Received', 'Rejected'].includes(stage)) {
    timeline.push(formatTimelineItem('Screening Passed', 'Passed screening, moving to next round.'))
  }
  if (['Interview Invitation', 'Pending Result', 'Offer Received'].includes(stage)) {
    timeline.push(formatTimelineItem('Interview Invitation', 'Interview invitation sent, awaiting confirmation.'))
  }
  if (['Pending Result', 'Offer Received'].includes(stage)) {
    timeline.push(formatTimelineItem('Pending Result', 'Interview completed, awaiting final result.'))
  }
  if (stage === 'Offer Received') {
    timeline.push(formatTimelineItem('Offer Received', `${companyName} has sent an Offer.`))
  }
  if (stage === 'Rejected') {
    timeline.push(formatTimelineItem('Rejected', sample(rejectionReasons)))
  }
  return timeline
}

function buildSeedScenario (jobs = [], resumes = []) {
  const [jobA, jobB, jobC, jobD] = sampleMany(jobs, Math.min(4, jobs.length))
  const primaryResume = resumes[0]?.id || ''
  const fallbackResume = resumes[1]?.id || primaryResume
  const applications = []
  const interviews = []
  const chatsByApplication = {}
  const messages = createInitialMessages()
  const favorites = []

  function pushApplication (job, stage, extra = {}) {
    if (!job) {
      return null
    }
    const app = {
      id: uid('app'),
      jobId: job.id,
      resumeId: extra.resumeId || primaryResume,
      companyName: job.companyName,
      title: job.title,
      salaryText: job.salaryText,
      city: job.city,
      status: stageToStatus(stage),
      stage,
      appliedAt: nowText(),
      timeline: buildTimelineForStage(stage, job.companyName),
      offer: stage === 'Offer Received' ? getOfferPayload(job) : null,
      rejectReason: extra.rejectReason || '',
      interviewId: '',
    }
    if (stage === 'Rejected') {
      app.rejectReason = extra.rejectReason || app.timeline.at(-1)?.note || sample(rejectionReasons)
    }
    applications.push(app)
    chatsByApplication[app.id] = [
      {
        id: uid('chat'),
        from: 'hr',
        text: `Hello, this is ${job.companyName}, thank you for applying for ${job.title}.`,
        at: nowText(),
      },
    ]
    return app
  }

  function attachInterview (application, offsetDays = 1, result = 'Pending') {
    if (!application) {
      return null
    }
    const date = dateKey(addDays(new Date(), offsetDays))
    const interview = {
      id: uid('itv'),
      applicationId: application.id,
      companyName: application.companyName,
      title: application.title,
      date,
      slot: sample(['Morning 09:30', 'Afternoon 14:00', 'Evening 19:00']),
      mode: sample(interviewModePool),
      result,
      questions: sampleMany([
        'Please give a 1-minute self-introduction.',
        'What project are you most proud of recently?',
        'If the team disagrees, how would you drive decision-making?',
        'Why did you choose our company?',
        'What are your career plans for the next 1-3 years?',
      ], randomInt(3, 4)),
      answers: result === 'Pending' ? [] : ['Prepared project case studies', 'Highlight matching points with position'],
    }
    interviews.push(interview)
    application.interviewId = interview.id
    application.timeline = application.timeline.map(item => {
      if (item.stage === 'Interview Invitation') {
        return { ...item, note: `Interview scheduled: ${interview.date} ${interview.slot}` }
      }
      return item
    })
    chatsByApplication[application.id].push({
      id: uid('chat'),
      from: 'hr',
      text: `${application.companyName} invites you to a ${interview.mode} interview on ${interview.date} ${interview.slot}.`,
      at: nowText(),
    })
    return interview
  }

  const interviewApp = pushApplication(jobA, 'Interview Invitation')
  const waitingApp = pushApplication(jobB, 'Pending Result', { resumeId: fallbackResume })
  const offerApp = pushApplication(jobC, 'Offer Received')
  const rejectApp = pushApplication(jobD, 'Rejected', { rejectReason: sample(rejectionReasons) })

  const interviewA = attachInterview(interviewApp, randomInt(1, 3), 'Pending')
  const interviewB = attachInterview(waitingApp, randomInt(0, 2), 'Pending Result')
  const interviewC = attachInterview(offerApp, randomInt(-1, 1), 'Passed')

  if (interviewApp) {
    messages.unshift({
      id: uid('msg'),
      type: 'Interview Reminder',
      title: 'Received Interview Invitation',
      content: `${interviewApp.companyName} invites you to interview for ${interviewApp.title}`,
      at: nowText(),
      read: false,
    })
  }
  if (offerApp) {
    messages.unshift({
      id: uid('msg'),
      type: 'Offer Message',
      title: 'Congratulations on Offer',
      content: `${offerApp.companyName} has sent an official Offer`,
      at: nowText(),
      read: false,
    })
  }
  if (rejectApp) {
    messages.unshift({
      id: uid('msg'),
      type: 'System Notification',
      title: 'Application Status Update',
      content: `${rejectApp.companyName} feedback: ${rejectApp.rejectReason}`,
      at: nowText(),
      read: true,
    })
  }

  return {
    favorites,
    applications,
    interviews,
    messages,
    chatsByApplication,
    selectedApplicationId: interviewApp?.id || waitingApp?.id || applications[0]?.id || '',
    selectedInterviewId: interviewA?.id || interviewB?.id || interviewC?.id || '',
    selectedDate: interviewA?.date || interviewB?.date || dateKey(new Date()),
    lastActionText: applications.length > 0 ? `${applications.length} application records prepared.` : 'Welcome to view your current job search progress.',
  }
}

function createReferralWall () {
  const roles = ['Frontend Engineer', 'Backend Engineer', 'Product Manager', 'Data Analyst', 'UI Designer']
  const posters = ['Alice', 'Bob', 'Carol', 'David', 'Eve']
  const contents = [
    'Great opportunity with growing team, looking for referral candidates.',
    'Hiring push this quarter, referral bonus available for successful hires.',
    'Stable project with mature mentoring, good for career growth.',
    'Fast-paced business with high autonomy, referral welcome.',
  ]
  const wall = []
  for (let i = 0; i < 5; i += 1) {
    const company = `${sample(companyPrefix)}${sample(companySuffix)}`
    wall.push({
      id: uid('ref'),
      poster: sample(posters),
      title: sample(roles),
      company,
      role: sample(roles),
      content: sample(contents),
      level: randomInt(1, 5),
      applicants: randomInt(0, 12),
      successRate: randomInt(40, 95),
      applied: false,
      isUserCreated: false,
      createdAt: nowText(),
    })
  }
  return wall
}

function buildInitialState () {
  resetSessionRng()
  const companies = createCompanies(52)
  const jobs = createJobs(companies)
  const resumes = createDefaultResumes()
  const seedScenario = buildSeedScenario(jobs, resumes)
  return {
    initialized: true,
    sessionActive: true,
    batchTag: makeBatchTag(),
    darkMode: false,
    notificationsEnabled: true,
    companies,
    jobs,
    resumes,
    selectedResumeId: resumes[0]?.id || '',
    selectedJobId: jobs[0]?.id || '',
    favorites: seedScenario.favorites,
    applications: seedScenario.applications,
    interviews: seedScenario.interviews,
    messages: seedScenario.messages,
    chatsByApplication: seedScenario.chatsByApplication,
    offerCelebrateToken: 0,
    offerWeights: {
      salary: 35,
      growth: 25,
      stability: 20,
      commute: 20,
    },
    lastOfferDecision: null,
    actionHistory: [],
    restoredCount: 0,
    comparisonViewOpen: false,
    sortMode: 'default',
    matchDetailsJobId: '',
    referralWall: createReferralWall(),
    influenceScore: 10,
    userReferrals: [],
    competitivenessIndex: 45,
    abilityRadar: {
      communication: 40,
      logic: 50,
      professional: 35,
      stress: 45,
      english: 30,
    },
    growthHistory: [],
    strategySuggestions: [
      'Improve project experience in resume',
      'Add relevant skills for target positions',
      'Increase application volume to improve interview rate',
    ],
    mentorNetwork: [
      { id: uid('mentor'), name: 'Sarah Chen', avatar: 'SC', title: 'Senior HR', experience: '8 years', industry: 'Internet', expertise: ['Recruitment', 'Career Planning'], rating: 4.8, sessions: 120, available: true },
      { id: uid('mentor'), name: 'Mike Wang', avatar: 'MW', title: 'Tech Lead', experience: '10 years', industry: 'Internet', expertise: ['Technical Interview', 'Resume Review'], rating: 4.9, sessions: 200, available: true },
      { id: uid('mentor'), name: 'Lisa Zhang', avatar: 'LZ', title: 'Hiring Manager', experience: '12 years', industry: 'Finance', expertise: ['Behavioral Interview', 'Offer Negotiation'], rating: 4.7, sessions: 95, available: false },
    ],
    mentorSessions: [],
    selectedMentorId: '',
    resumeReviews: [],
    activeNegotiation: null,
    referralCodes: [],
    referralStats: { totalClicks: 0, totalSignups: 0, totalRewards: 0 },
    lastActionText: seedScenario.lastActionText,
    intent: {
      role: 'Product Manager',
      industry: 'Internet',
      salary: '20k',
      city: 'Shanghai',
    },
    filters: {
      keyword: '',
      industry: 'All',
      salary: 'All',
      jobType: 'All',
      exp: 'All',
    },
    ui: {
      selectedApplicationId: seedScenario.selectedApplicationId,
      selectedInterviewId: seedScenario.selectedInterviewId,
      selectedDate: seedScenario.selectedDate,
      activeTab: 'discover',
      showFilters: false,
      chatApplicationId: seedScenario.selectedApplicationId,
    },
  }
}

function summarizeSnapshot (storeState = {}) {
  const applications = ensureArray(storeState.applications)
  const interviews = ensureArray(storeState.interviews)
  const favorites = ensureArray(storeState.favorites)
  const offers = applications.filter(item => item.stage === 'Offer Received').length
  const selectedApplication = applications.find(item => item.id === storeState?.ui?.selectedApplicationId)
  return {
    applicationCount: applications.length,
    interviewCount: interviews.length,
    favoriteCount: favorites.length,
    offerCount: offers,
    selectedApplicationTitle: selectedApplication ? `${selectedApplication.companyName} · ${selectedApplication.title}` : 'No application selected',
  }
}

function buildActionSnapshot (store, reason = 'manual', label = 'Job Search Milestone') {
  const state = {
    batchTag: String(store.batchTag || ''),
    darkMode: !!store.darkMode,
    notificationsEnabled: !!store.notificationsEnabled,
    companies: cloneState(store.companies) || [],
    jobs: cloneState(store.jobs) || [],
    resumes: cloneState(store.resumes) || [],
    selectedResumeId: String(store.selectedResumeId || ''),
    selectedJobId: String(store.selectedJobId || ''),
    favorites: cloneState(store.favorites) || [],
    applications: cloneState(store.applications) || [],
    interviews: cloneState(store.interviews) || [],
    messages: cloneState(store.messages) || [],
    chatsByApplication: cloneState(store.chatsByApplication) || {},
    offerCelebrateToken: Number(store.offerCelebrateToken || 0),
    offerWeights: cloneState(store.offerWeights) || {},
    lastOfferDecision: cloneState(store.lastOfferDecision),
    sortMode: String(store.sortMode || 'default'),
    matchDetailsJobId: String(store.matchDetailsJobId || ''),
    lastActionText: String(store.lastActionText || ''),
    intent: cloneState(store.intent) || {},
    filters: cloneState(store.filters) || {},
    ui: cloneState(store.ui) || {},
  }

  return {
    id: makeHistoryId(),
    reason,
    label,
    at: Date.now(),
    summary: summarizeSnapshot(state),
    state,
  }
}

function applyActionSnapshot (store, snapshotState = {}) {
  store.batchTag = String(snapshotState.batchTag || '')
  store.darkMode = !!snapshotState.darkMode
  store.notificationsEnabled = !!snapshotState.notificationsEnabled
  store.companies = cloneState(snapshotState.companies) || []
  store.jobs = cloneState(snapshotState.jobs) || []
  store.resumes = cloneState(snapshotState.resumes) || []
  store.selectedResumeId = String(snapshotState.selectedResumeId || '')
  store.selectedJobId = String(snapshotState.selectedJobId || '')
  store.favorites = cloneState(snapshotState.favorites) || []
  store.applications = cloneState(snapshotState.applications) || []
  store.interviews = cloneState(snapshotState.interviews) || []
  store.messages = cloneState(snapshotState.messages) || []
  store.chatsByApplication = cloneState(snapshotState.chatsByApplication) || {}
  store.offerCelebrateToken = Number(snapshotState.offerCelebrateToken || 0)
  store.offerWeights = cloneState(snapshotState.offerWeights) || {
    salary: 35,
    growth: 25,
    stability: 20,
    commute: 20,
  }
  store.lastOfferDecision = cloneState(snapshotState.lastOfferDecision)
  store.sortMode = String(snapshotState.sortMode || 'default')
  store.matchDetailsJobId = String(snapshotState.matchDetailsJobId || '')
  store.lastActionText = String(snapshotState.lastActionText || '')
  store.intent = cloneState(snapshotState.intent) || {}
  store.filters = cloneState(snapshotState.filters) || {}
  store.ui = cloneState(snapshotState.ui) || {
    selectedApplicationId: '',
    selectedInterviewId: '',
    selectedDate: dateKey(new Date()),
    activeTab: 'discover',
    showFilters: false,
    chatApplicationId: '',
    competitivenessIndex: 45,
    abilityRadar: {
      communication: 40,
      logic: 50,
      professional: 35,
      stress: 45,
      english: 30,
    },
    growthHistory: [],
    strategySuggestions: [
      'Improve project experience in resume',
      'Add relevant skills for target positions',
      'Increase application volume to improve interview rate',
    ],
    mentorSessions: [],
    selectedMentorId: '',
    referralCodes: [],
    referralStats: {
      totalClicks: 0,
      totalSignups: 0,
      totalRewards: 0,
    },
    userReferrals: [],
    referralWall: [],
    influenceScore: 0,
  }
}

function statusBucket () {
  return {
    'Initial Screening': [],
    'Interview Invitation': [],
    'Rejected': [],
    'Offer Received': [],
  }
}

export const useJobSimulatorStore = defineStore('job-simulator-app', {
  state: () => ({
    ...buildInitialState(),
  }),
  getters: {
    selectedResume (state) {
      return state.resumes.find(item => item.id === state.selectedResumeId) || null
    },
    selectedJob (state) {
      return state.jobs.find(item => item.id === state.selectedJobId) || null
    },
    selectedApplication (state) {
      return state.applications.find(item => item.id === state.ui.selectedApplicationId) || null
    },
    selectedInterview (state) {
      return state.interviews.find(item => item.id === state.ui.selectedInterviewId) || null
    },
    unreadCount (state) {
      return state.messages.filter(item => !item.read).length
    },
    favoriteJobs (state) {
      const set = new Set(state.favorites)
      return state.jobs.filter(job => set.has(job.id))
    },
    appliedJobIds (state) {
      return new Set(state.applications.map(item => item.jobId))
    },
    resumeCompletionMap (state) {
      return state.resumes.reduce((acc, item) => {
        acc[item.id] = resumeCompletion(item)
        return acc
      }, {})
    },
    filteredJobs (state) {
      const keyword = String(state.filters.keyword || '').trim().toLowerCase()
      const filtered = state.jobs.filter(job => {
        if (keyword) {
          const hay = `${job.title} ${job.companyName} ${job.city} ${job.companyIndustry}`.toLowerCase()
          if (!hay.includes(keyword)) {
            return false
          }
        }
        if (state.filters.industry !== 'All' && job.companyIndustry !== state.filters.industry) {
          return false
        }
        if (state.filters.jobType !== 'All' && job.jobType !== state.filters.jobType) {
          return false
        }
        if (state.filters.exp !== 'All' && job.expRequirement !== state.filters.exp) {
          return false
        }
        const salary = state.filters.salary
        if (salary === 'Below 10k' && job.salaryMax > 10) {
          return false
        }
        if (salary === '10k-20k' && (job.salaryMin < 10 || job.salaryMax > 20)) {
          return false
        }
        if (salary === '20k-30k' && (job.salaryMin < 20 || job.salaryMax > 30)) {
          return false
        }
        if (salary === 'Above 30k' && job.salaryMax < 30) {
          return false
        }
        return true
      })
      if (state.sortMode === 'salary-desc') {
        return [...filtered].sort((left, right) => Number(right.salaryMax || 0) - Number(left.salaryMax || 0))
      }
      if (state.sortMode === 'posted-desc') {
        return [...filtered].sort((left, right) => Date.parse(right.postedAt || 0) - Date.parse(left.postedAt || 0))
      }
      return filtered
    },
    recommendedJobs (state) {
      const expectedSalary = parseExpectedSalary(state.intent.salary)
      const scored = state.jobs.map(job => {
        let score = 0
        if (state.intent.role && job.title.includes(state.intent.role)) {
          score += 5
        }
        if (state.intent.industry && job.companyIndustry === state.intent.industry) {
          score += 4
        }
        if (state.intent.city && job.city === state.intent.city) {
          score += 3
        }
        if (expectedSalary && job.salaryMax >= expectedSalary) {
          score += 2
        }
        if (job.expRequirement === 'Any' || job.expRequirement === 'Fresh Graduate') {
          score += 1
        }
        return {
          ...job,
          matchScore: score,
        }
      })
      return scored
        .sort((a, b) => b.matchScore - a.matchScore)
        .slice(0, 8)
    },
    selectedJobRecommendation () {
      return this.recommendedJobs.find(item => item.id === this.selectedJobId) || null
    },
    similarJobs (state) {
      const current = state.jobs.find(item => item.id === state.selectedJobId)
      if (!current) {
        return []
      }
      return state.jobs
        .filter(item => item.id !== current.id && (item.title === current.title || item.companyIndustry === current.companyIndustry))
        .slice(0, 3)
    },
    applicationBuckets (state) {
      const bucket = statusBucket()
      for (const app of state.applications) {
        const key = stageToStatus(app.stage)
        if (!bucket[key]) {
          bucket[key] = []
        }
        bucket[key].push(app)
      }
      return bucket
    },
    stats (state) {
      const total = state.applications.length
      const interviewCount = state.applications.filter(item => stageToStatus(item.stage) === 'Interview Invitation' || item.stage === 'Offer Received').length
      const offerCount = state.applications.filter(item => item.stage === 'Offer Received').length
      const interviewRate = total ? Math.round((interviewCount / total) * 1000) / 10 : 0
      const offerRate = total ? Math.round((offerCount / total) * 1000) / 10 : 0
      return {
        total,
        interviewCount,
        offerCount,
        interviewRate,
        offerRate,
      }
    },
    focusCard () {
      const interviewFirst = this.applications.find(item => item.stage === 'Interview Invitation' || item.stage === 'Pending Result')
      if (interviewFirst) {
        return {
          title: `${interviewFirst.companyName} · ${interviewFirst.title}`,
          summary: `${interviewFirst.stage} is now in focus. You can add interview time and prepare key points.`,
          actionTab: interviewFirst.stage === 'Interview Invitation' || interviewFirst.stage === 'Pending Result' ? 'interview' : 'delivery',
        }
      }
      const offerFirst = this.applications.find(item => item.stage === 'Offer Received')
      if (offerFirst) {
        return {
          title: `${offerFirst.companyName} · Offer`,
          summary: 'Entered offer comparison stage. You can continue evaluation on the offer comparison page.',
          actionTab: 'offer',
        }
      }
      const recommend = this.recommendedJobs[0]
      return recommend
        ? {
            title: `${recommend.companyName} · ${recommend.title}`,
            summary: 'High match rate. You can view details and decide whether to apply.',
            actionTab: 'discover',
          }
        : {
            title: 'Refresh Job List',
            summary: 'No jobs to progress. You can refresh and start a new round of applications.',
            actionTab: 'discover',
          }
    },
    upcomingInterviews () {
      return [...this.interviews]
        .sort((a, b) => `${a.date} ${a.slot}`.localeCompare(`${b.date} ${b.slot}`))
        .slice(0, 3)
    },
    offerApplications () {
      return this.applications
        .filter(item => item.stage === 'Offer Received' && item.offer)
        .map(item => {
          const job = this.jobs.find(jobItem => jobItem.id === item.jobId)
          return {
            ...item,
            companyIndustry: job?.companyIndustry || 'Unknown Industry',
            offerScore: buildOfferCompareScore(item.offer, this.offerWeights),
          }
        })
        .sort((a, b) => b.offerScore - a.offerScore)
    },
    historyPreview (state) {
      return state.actionHistory.slice(0, 6)
    },
    interviewsByDate (state) {
      return state.interviews.reduce((acc, item) => {
        if (!acc[item.date]) {
          acc[item.date] = []
        }
        acc[item.date].push(item)
        return acc
      }, {})
    },
    messagesSorted (state) {
      return [...state.messages].sort((a, b) => String(b.at).localeCompare(String(a.at)))
    },
    selectedChat (state) {
      return state.messages.find(item => item.id === state.ui.selectedChatId) || null
    },
    offers () {
      return this.applications
        .filter(item => item.stage === 'Offer Received' && item.offer)
        .map(item => {
          const job = this.jobs.find(j => j.id === item.jobId)
          return {
            id: item.id,
            jobId: item.jobId,
            jobTitle: job?.title || item.title,
            companyName: item.companyName || job?.companyName || 'Unknown Company',
            city: job?.city || '-',
            salaryText: item.offer?.salaryText || job?.salaryText || '-',
            benefits: job?.benefits || [],
            status: item.offer?.status || 'Pending Confirmation',
          }
        })
    },
    selectedChatMessages (state) {
      const key = state.ui.selectedApplicationId
      return state.chatsByApplication[key] || []
    },
  },
  actions: {
    ensureInitialized () {
      if (this.initialized && this.sessionActive) {
        return
      }
      this.startSession()
    },
    emitProgressEvent (name, payload = {}) {
      emitJobEvent(name, payload)
    },
    startSession ({ force = false } = {}) {
      if (this.sessionActive && !force && this.initialized) {
        return
      }
      Object.assign(this, buildInitialState())
      this.actionHistory = []
      this.restoredCount = 0
      this.sessionActive = true
      emitJobEvent('start_session', {
        batchTag: this.batchTag,
        jobCount: this.jobs.length,
      })
    },
    endSession () {
      this.sessionActive = false
    },
    captureSnapshot (reason = 'manual', label = 'Job Search Milestone') {
      const snapshot = buildActionSnapshot(this, reason, label)
      this.actionHistory = [snapshot, ...this.actionHistory].slice(0, 24)
      return snapshot
    },
    restoreAction (snapshotId = '') {
      const snapshot = this.actionHistory.find(item => item.id === snapshotId) || this.actionHistory[0]
      if (!snapshot) {
        this.lastActionText = 'No job search milestone records available.'
        return false
      }
      applyActionSnapshot(this, snapshot.state)
      this.restoredCount += 1
      this.lastActionText = `Opened record: ${snapshot.label}`
      emitJobEvent('restore_action', {
        snapshotId: snapshot.id,
        label: snapshot.label,
        restoredCount: this.restoredCount,
      })
      return true
    },
    restoreLatestAction () {
      return this.restoreAction(this.actionHistory[0]?.id || '')
    },
    updateOfferWeights (payload = {}) {
      this.captureSnapshot('update_offer_weights', 'Adjust Offer Comparison Weights')
      this.offerWeights = {
        ...this.offerWeights,
        ...payload,
      }
      this.lastActionText = 'Offer comparison weights updated.'
      emitJobEvent('update_offer_weights', cloneState(this.offerWeights))
    },
    captureOfferDecision () {
      const topOffer = this.offerApplications[0]
      if (!topOffer) {
        this.lastActionText = 'No offer is available to record.'
        return null
      }
      const label = `Decided to follow up on ${topOffer.companyName} Offer`
      this.captureSnapshot('offer_decision', label)
      this.lastOfferDecision = {
        offerId: topOffer.id,
        jobId: topOffer.jobId,
        companyName: topOffer.companyName,
        offerScore: topOffer.offerScore,
        weights: cloneState(this.offerWeights),
        at: Date.now(),
      }
      this.lastActionText = label
      emitJobEvent('capture_offer_decision', cloneState(this.lastOfferDecision))
      return cloneState(this.lastOfferDecision)
    },
    resetAllData () {
      this.captureSnapshot('reset_all', 'Reset All Job Search Data')
      Object.assign(this, buildInitialState())
      this.actionHistory = []
      this.restoredCount = 0
      this.sessionActive = true
      this.lastActionText = 'All data reset. New job search progress generated.'
      emitJobEvent('reset_all', {
        batchTag: this.batchTag,
        jobCount: this.jobs.length,
      })
    },
    clearApplicationsOnly () {
      this.captureSnapshot('clear_pipeline', 'Clear Application Pipeline')
      this.applications = []
      this.interviews = []
      this.chatsByApplication = {}
      this.messages = createInitialMessages()
      this.ui.selectedApplicationId = ''
      this.ui.selectedInterviewId = ''
      this.offerCelebrateToken += 1
      this.lastActionText = 'Application records, interviews, and messages cleared.'
      emitJobEvent('clear_pipeline', {
        messageCount: this.messages.length,
      })
    },
    updateDashboard () {
      const totalApplications = this.applications.length
      const interviewCount = this.applications.filter(a => a.stage === 'Interview Invited' || a.stage === 'Awaiting Result' || a.stage === 'Offer Received').length
      const offerCount = this.applications.filter(a => a.stage === 'Offer Received').length
      this.competitivenessIndex = Math.min(100, Math.round((interviewCount / Math.max(1, totalApplications)) * 50 + offerCount * 10 + 20))
      if (this.applications.length > 0) {
        const interviewResults = this.applications.filter(a => a.stage === 'Offer Received').length
        const radarKeys = ['communication', 'logic', 'professional', 'stress', 'english']
        for (const key of radarKeys) {
          const current = this.abilityRadar[key]
          const delta = interviewResults > 0 ? randomInt(1, 5, sessionRng) : 0
          this.abilityRadar[key] = Math.min(100, current + delta)
        }
        this.growthHistory.push({
          timestamp: Date.now(),
          index: this.competitivenessIndex,
        })
        if (this.growthHistory.length > 20) {
          this.growthHistory = this.growthHistory.slice(-20)
        }
      }
    },
    toggleDarkMode () {
      this.captureSnapshot('toggle_dark', this.darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode')
      this.darkMode = !this.darkMode
      emitJobEvent('toggle_dark_mode', { darkMode: this.darkMode })
    },
    setIntent (payload = {}) {
      this.captureSnapshot('set_intent', 'Update Job Search Intent')
      this.intent = {
        ...this.intent,
        ...payload,
      }
      this.lastActionText = 'Job search intent updated. Recommendations refreshed.'
      emitJobEvent('set_intent', cloneState(this.intent))
    },
    setFilters (payload = {}) {
      this.filters = {
        ...this.filters,
        ...payload,
      }
      emitJobEvent('set_filters', { filters: cloneState(this.filters) })
      const keyword = String(this.filters.keyword || '').trim().toLowerCase()
      if (keyword) {
        emitJobEvent('search_jobs_keyword', { filters: cloneState(this.filters) })
        emitJobEvent('search_target_job', { filters: cloneState(this.filters) })
      }
      if (keyword.includes('engineer')) {
        emitJobEvent('search_jobs_engineer', { filters: cloneState(this.filters) })
      }
    },
    setSortMode (mode = 'default') {
      const allowed = new Set(['default', 'salary-desc', 'posted-desc'])
      const next = allowed.has(mode) ? mode : 'default'
      this.sortMode = next
      emitJobEvent('set_job_sort', { mode: next })
      if (next === 'salary-desc') {
        emitJobEvent('sort_jobs_by_salary', { mode: next })
      }
      if (next === 'posted-desc') {
        emitJobEvent('sort_by_posting_date', { mode: next })
      }
    },
    resetFilters () {
      this.filters = {
        keyword: '',
        industry: 'All',
        salary: 'All',
        jobType: 'All',
        exp: 'All',
      }
      this.sortMode = 'default'
    },
    setSelectedJob (jobId = '') {
      this.selectedJobId = String(jobId || '')
      this.matchDetailsJobId = ''
      emitJobEvent('view_job', { jobId: this.selectedJobId })
      emitJobEvent('select_job', { jobId: this.selectedJobId })
      emitJobEvent('view_job_detail', { jobId: this.selectedJobId })
    },
    viewMatchDetails (jobId = '') {
      const targetId = String(jobId || this.selectedJobId || '')
      const recommendation = this.recommendedJobs.find(item => item.id === targetId)
      if (!recommendation) {
        return false
      }
      this.selectedJobId = targetId
      this.matchDetailsJobId = targetId
      emitJobEvent('view_skill_match_details', {
        jobId: targetId,
        matchScore: recommendation.matchScore,
      })
      emitJobEvent('review_matched_and_missing', {
        jobId: targetId,
        matchScore: recommendation.matchScore,
      })
      return true
    },
    setSelectedResume (resumeId = '') {
      this.selectedResumeId = String(resumeId || '')
      emitJobEvent('view_resume', { resumeId: this.selectedResumeId })
    },
    setSelectedApplication (appId = '') {
      this.ui.selectedApplicationId = String(appId || '')
      const current = this.applications.find(item => item.id === this.ui.selectedApplicationId)
      if (current?.interviewId) {
        this.ui.selectedInterviewId = current.interviewId
        const interview = this.interviews.find(item => item.id === current.interviewId)
        if (interview?.date) {
          this.ui.selectedDate = interview.date
        }
      } else {
        this.ui.selectedInterviewId = ''
      }
      emitJobEvent('view_application', { applicationId: this.ui.selectedApplicationId })
      emitJobEvent('verify_application_status', { applicationId: this.ui.selectedApplicationId })
      emitJobEvent('find_submitted_application', { applicationId: this.ui.selectedApplicationId })
      emitJobEvent('check_delivery_tracking', { applicationId: this.ui.selectedApplicationId })
      emitJobEvent('verify_delivery_and_record_id', { applicationId: this.ui.selectedApplicationId })
      emitJobEvent('check_all_application_statuses', { applicationId: this.ui.selectedApplicationId })
      emitJobEvent('identify_stale_applications', { applicationId: this.ui.selectedApplicationId })
      emitJobEvent('record_tracking_ids', { applicationId: this.ui.selectedApplicationId })
    },
    setSelectedDate (date = '') {
      this.ui.selectedDate = String(date || dateKey(new Date()))
      emitJobEvent('view_interview_date', { date: this.ui.selectedDate })
    },
    selectInterview (interviewId = '') {
      const target = this.interviews.find(item => item.id === interviewId)
      if (!target) {
        return false
      }
      this.ui.selectedInterviewId = target.id
      this.ui.selectedApplicationId = target.applicationId
      this.ui.selectedDate = target.date
      emitJobEvent('select_interview', {
        interviewId: target.id,
        applicationId: target.applicationId,
        date: target.date,
        slot: target.slot,
      })
      return true
    },
    markMessageRead (messageId) {
      const target = this.messages.find(item => item.id === messageId)
      if (target) {
        target.read = true
      }
    },
    markAllMessagesRead () {
      this.captureSnapshot('mark_messages_read', 'Mark All Messages as Read')
      for (const item of this.messages) {
        item.read = true
      }
      emitJobEvent('mark_all_messages_read', { count: this.messages.length })
    },
    toggleNotifications (value) {
      this.notificationsEnabled = value === undefined ? !this.notificationsEnabled : Boolean(value)
    },
    toggleFavorite (jobId = '') {
      const id = String(jobId || '')
      if (!id) {
        return false
      }
      this.captureSnapshot('toggle_favorite', this.favorites.includes(id) ? 'Remove Job from Favorites' : 'Add Job to Favorites')
      if (this.favorites.includes(id)) {
        this.favorites = this.favorites.filter(item => item !== id)
        emitJobEvent('toggle_favorite', { jobId: id, favorited: false })
        return false
      }
      this.favorites = [...this.favorites, id]
      emitJobEvent('toggle_favorite', { jobId: id, favorited: true })
      emitJobEvent('add_to_favorites', { jobId: id, favorited: true })
      return true
    },
    createResume (template = 'Simple') {
      this.captureSnapshot('create_resume', 'Create new resume')
      const resume = {
        id: uid('cv'),
        name: `New Resume ${this.resumes.length + 1}`,
        avatar: '',
        template,
        intent: this.intent.role || '',
        education: '',
        work: '',
        project: '',
        skills: [],
        summary: '',
      }
      this.resumes.unshift(resume)
      this.selectedResumeId = resume.id
      this.lastActionText = 'New resume created. You can customize it for different positions.'
      emitJobEvent('create_resume', { resumeId: resume.id, template: resume.template })
      return resume
    },
    switchResumeTemplate (resumeId, template) {
      const target = this.resumes.find(item => item.id === resumeId)
      if (!target) {
        return
      }
      this.captureSnapshot('switch_resume_template', `Switch resume template to ${template || 'Simple'}`)
      target.template = template || 'Simple'
      this.lastActionText = `Switched to ${target.template} template.`
      emitJobEvent('switch_resume_template', { resumeId, template: target.template })
    },
    updateResumeSkill (resumeId, text = '') {
      const target = this.resumes.find(item => item.id === resumeId)
      if (!target) {
        return
      }
      const tags = String(text || '')
        .split(/[，,]/)
        .map(item => item.trim())
        .filter(Boolean)
      target.skills = tags
    },
    removeResume (resumeId) {
      if (this.resumes.length <= 1) {
        return false
      }
      this.captureSnapshot('remove_resume', 'Delete Resume')
      this.resumes = this.resumes.filter(item => item.id !== resumeId)
      if (!this.resumes.find(item => item.id === this.selectedResumeId)) {
        this.selectedResumeId = this.resumes[0]?.id || ''
      }
      emitJobEvent('remove_resume', { resumeId })
      return true
    },
    pushMessage (type, title, content, ext = {}) {
      if (!this.notificationsEnabled && type === 'System Notification') {
        return
      }
      this.messages.unshift({
        id: uid('msg'),
        type,
        title,
        content,
        at: nowText(),
        read: false,
        ...ext,
      })
    },
    quickApply (jobId, resumeId = '') {
      const job = this.jobs.find(item => item.id === jobId)
      if (!job) {
        return { ok: false, message: 'Position does not exist or has been removed.' }
      }
      if (this.applications.find(item => item.jobId === job.id)) {
        return { ok: false, message: 'You can only apply to each position once.' }
      }
      const selectedResume = this.resumes.find(item => item.id === (resumeId || this.selectedResumeId)) || this.selectedResume
      if (!selectedResume) {
        return { ok: false, message: 'Please create a resume before applying.' }
      }
      const completion = resumeCompletion(selectedResume)
      if (completion < 60) {
        return { ok: false, message: 'Resume completion is below 60%. Please improve before applying.' }
      }

      this.captureSnapshot('quick_apply', `Apply to ${job.companyName} · ${job.title}`)
      const appId = uid('app')
      const application = {
        id: appId,
        jobId: job.id,
        resumeId: selectedResume.id,
        companyName: job.companyName,
        title: job.title,
        salaryText: job.salaryText,
        city: job.city,
        status: 'Initial Screening',
        stage: 'Application Sent',
        appliedAt: nowText(),
        timeline: [formatTimelineItem('Application Sent', 'Applied with default resume')],
        offer: null,
        rejectReason: '',
        interviewId: '',
      }
      this.applications.unshift(application)
      this.ui.selectedApplicationId = application.id

      this.chatsByApplication = {
        ...this.chatsByApplication,
        [appId]: [
          {
            id: uid('chat'),
            from: 'hr',
            text: `Hello, this is ${job.companyName}. We have received your resume and will provide feedback soon.`,
            at: nowText(),
          },
        ],
      }

      this.pushMessage('Application Update', 'Application Sent', `You applied to ${job.companyName} · ${job.title}`)
      this.lastActionText = `Applied to ${job.companyName} · ${job.title}`
      emitJobEvent('quick_apply', {
        applicationId: application.id,
        jobId: job.id,
        resumeId: selectedResume.id,
      })
      emitJobEvent('navigate_to_application', { applicationId: application.id, jobId: job.id })
      emitJobEvent('navigate_to_application_form', { applicationId: application.id, jobId: job.id })
      emitJobEvent('write_cover_letter', { applicationId: application.id, jobId: job.id })
      emitJobEvent('write_tailored_cover_letter', { applicationId: application.id, jobId: job.id })
      emitJobEvent('write_custom_cover_letter', { applicationId: application.id, jobId: job.id })
      emitJobEvent('review_application', { applicationId: application.id, jobId: job.id })
      emitJobEvent('upload_resume', { applicationId: application.id, resumeId: selectedResume.id })
      emitJobEvent('submit_application', { applicationId: application.id, jobId: job.id })
      emitJobEvent('submit_tailored_application', { applicationId: application.id, jobId: job.id })
      emitJobEvent('submit_referral_application', { applicationId: application.id, jobId: job.id })
      emitJobEvent('submit_complete_application', { applicationId: application.id, jobId: job.id })
      return { ok: true, message: 'Application sent successfully' }
    },
    appendTimeline (application, stage, note = '') {
      application.timeline.push(formatTimelineItem(stage, note))
      application.stage = stage
      application.status = stageToStatus(stage)
    },
    createInterview (application, payload = {}) {
      const options = ['Tomorrow Morning 09:30', 'Tomorrow Afternoon 14:00', 'Day After Tomorrow 10:00']
      const selected = payload.slot || sample(options)
      const [dateText, timeText] = selected.split(' ')
      const date = payload.date || dateKey(addDays(new Date(), randomInt(1, 5)))
      const mode = payload.mode || sample(interviewModePool)
      const interview = {
        id: uid('itv'),
        applicationId: application.id,
        companyName: application.companyName,
        title: application.title,
        date,
        slot: payload.slot || `${dateText || 'TBD'} ${timeText || '09:30'}`,
        mode,
        result: 'Pending',
        questions: sampleMany([
          'Please give a 1-minute self-introduction.',
          'What project are you most proud of recently?',
          'How do you handle frequently changing requirements?',
          'If the team disagrees, how would you drive decision-making?',
          'How do you measure if your work is valuable?',
          'Why did you choose our company?',
          'What are your career plans for the next 1-3 years?',
        ], randomInt(3, 5)),
        answers: [],
      }
      this.interviews.unshift(interview)
      application.interviewId = interview.id
      this.ui.selectedInterviewId = interview.id
      this.ui.selectedDate = interview.date
      this.pushMessage('Interview Reminder', 'Interview Invitation Received', `${application.companyName} invites you to a ${interview.mode} interview`)
      return interview
    },
    advanceApplication (applicationId, source = 'manual') {
      const app = this.applications.find(item => item.id === applicationId)
      if (!app) {
        return { ok: false, message: 'Application record not found.' }
      }
      if (app.stage === 'Offer Received' || app.stage === 'Rejected') {
        return { ok: false, message: 'This application has ended.' }
      }

      this.captureSnapshot('advance_application', `Advance ${app.companyName} · ${app.title}`)
      switch (app.stage) {
        case 'Application Sent': {
          this.appendTimeline(app, 'Resume Viewed', 'HR has viewed your resume.')

          break
        }
        case 'Resume Viewed': {
          if (roll() < 0.28) {
            this.appendTimeline(app, 'Rejected', sample(rejectionReasons))
            app.rejectReason = app.timeline.at(-1).note
          } else {
            this.appendTimeline(app, 'Screening Passed', 'Screening passed, waiting for interview arrangement.')
          }

          break
        }
        case 'Screening Passed': {
          this.appendTimeline(app, 'Interview Invitation', 'Entering interview scheduling phase.')
          this.createInterview(app)

          break
        }
        case 'Interview Invitation': {
          if (!app.interviewId) {
            this.createInterview(app)
          }
          this.appendTimeline(app, 'Pending Result', 'Interview completed, awaiting result.')

          break
        }
        case 'Pending Result': {
          const outcomeRoll = roll()
          if (outcomeRoll < 0.5) {
            this.appendTimeline(app, 'Offer Received', 'Congratulations! You passed all stages and received an Offer!')
            app.offer = app.offer || getOfferPayload(this.jobs.find(item => item.id === app.jobId))
            this.offerCelebrateToken += 1
            this.pushMessage('Offer Notification', 'Congratulations on Your Offer', `${app.companyName} has sent you an Offer`)
          } else if (outcomeRoll < 0.87) {
            const reason = sample(rejectionReasons)
            this.appendTimeline(app, 'Rejected', reason)
            app.rejectReason = reason
          } else {
            this.appendTimeline(app, 'Pending Result', 'Feedback delayed, please be patient.')
          }

          break
        }
      // No default
      }

      this.lastActionText = source === 'refresh'
        ? `Progress refreshed: ${app.companyName} · ${app.stage}`
        : `Progress advanced: ${app.companyName} · ${app.stage}`
      emitJobEvent('advance_application', {
        applicationId,
        stage: app.stage,
        source,
      })
      return { ok: true, message: app.stage }
    },
    refreshStatuses () {
      const candidates = this.applications.filter(item => item.stage !== 'Offer Received' && item.stage !== 'Rejected')
      if (candidates.length === 0) {
        this.lastActionText = 'No applications available to advance.'
        return 0
      }
      const count = Math.min(candidates.length, randomInt(1, 3))
      const picks = sampleMany(candidates, count)
      for (const item of picks) {
        this.advanceApplication(item.id, 'refresh')
      }
      return picks.length
    },
    scheduleInterview (applicationId, payload = {}) {
      const app = this.applications.find(item => item.id === applicationId)
      if (!app) {
        return { ok: false, message: 'Application not found.' }
      }
      if (app.stage !== 'Interview Invitation' && app.stage !== 'Pending Result') {
        return { ok: false, message: 'No interview needs to be scheduled at this stage.' }
      }

      this.captureSnapshot('schedule_interview', `Schedule interview for ${app.companyName}`)
      let interview = this.interviews.find(item => item.id === app.interviewId)
      if (interview) {
        interview.date = payload.date || interview.date
        interview.slot = payload.slot || interview.slot
        interview.mode = payload.mode || interview.mode
        this.ui.selectedInterviewId = interview.id
        this.ui.selectedDate = interview.date
      } else {
        interview = this.createInterview(app, payload)
      }
      this.appendTimeline(app, 'Interview Invitation', `Interview scheduled: ${interview.date} ${interview.slot}`)
      this.lastActionText = `Interview scheduled: ${interview.companyName} ${interview.date}`
      emitJobEvent('schedule_interview', {
        applicationId,
        interviewId: interview.id,
        date: interview.date,
      })
      emitJobEvent('navigate_to_preparation', { applicationId, interviewId: interview.id })
      return { ok: true, interviewId: interview.id }
    },
    saveInterviewAnswers (interviewId, answers = []) {
      const target = this.interviews.find(item => item.id === interviewId)
      if (!target) {
        return false
      }
      target.answers = Array.isArray(answers) ? answers : []
      const answerCount = target.answers.length
      const nonEmptyCount = target.answers.filter(answer => String(answer || '').trim()).length
      emitJobEvent('save_interview_answers', {
        interviewId,
        applicationId: target.applicationId,
        answerCount,
        nonEmptyCount,
      })
      if (answerCount === target.questions.length && nonEmptyCount === target.questions.length) {
        emitJobEvent('complete_interview_preparation', {
          interviewId,
          applicationId: target.applicationId,
          questionCount: target.questions.length,
        })
      }
      return true
    },
    setInterviewResult (interviewId, result = 'Pending') {
      const interview = this.interviews.find(item => item.id === interviewId)
      if (!interview) {
        return { ok: false, message: 'Interview not found.' }
      }
      const app = this.applications.find(item => item.id === interview.applicationId)
      if (!app) {
        return { ok: false, message: 'Associated application not found.' }
      }

      this.captureSnapshot('set_interview_result', `Update ${app.companyName} interview result to ${result}`)
      interview.result = result
      if (result === 'Passed') {
        this.appendTimeline(app, 'Offer Received', 'Interview passed, Offer sent.')
        app.offer = app.offer || getOfferPayload(this.jobs.find(item => item.id === app.jobId))
        this.offerCelebrateToken += 1
        this.pushMessage('Offer Notification', 'Interview Passed', `${app.companyName} has sent you an Offer`)
      } else if (result === 'Failed') {
        const reason = sample(rejectionReasons)
        this.appendTimeline(app, 'Rejected', reason)
        app.rejectReason = reason
      } else {
        this.appendTimeline(app, 'Pending Result', 'Interview feedback pending, please follow up.')
      }
      this.lastActionText = `Interview result updated: ${app.companyName} ${result}`
      emitJobEvent('set_interview_result', {
        interviewId,
        applicationId: app.id,
        result,
      })
      emitJobEvent('complete_prep_modules', { interviewId, applicationId: app.id })
      emitJobEvent('complete_all_prep_modules', { interviewId, applicationId: app.id })
      return { ok: true }
    },
    withdrawApplication (applicationId = '') {
      const app = this.applications.find(item => item.id === applicationId)
      if (!app) {
        return { ok: false, message: 'Application record not found.' }
      }
      this.captureSnapshot('withdraw_application', `Withdraw ${app.companyName} · ${app.title}`)
      app.withdrawn = true
      app.status = 'Withdrawn'
      app.stage = 'Withdrawn'
      app.timeline.push(formatTimelineItem('Withdrawn', 'Application withdrawn by candidate.'))
      this.lastActionText = `Application withdrawn: ${app.companyName} · ${app.title}`
      emitJobEvent('withdraw_application', { applicationId })
      return { ok: true, message: 'Application withdrawn successfully' }
    },
    createReferralPost (payload = {}) {
      this.captureSnapshot('create_referral_post', 'Create Referral Post')
      const post = {
        id: uid('ref'),
        poster: 'Me',
        title: payload.title || 'Referral Request',
        company: payload.company || '',
        role: payload.role || '',
        content: payload.content || '',
        level: Number(payload.level) || 1,
        applicants: 0,
        successRate: 0,
        applied: false,
        isUserCreated: true,
        createdAt: nowText(),
      }
      this.referralWall = [post, ...this.referralWall]
      this.lastActionText = 'Referral post created.'
      emitJobEvent('send_referral_request', {
        postId: post.id,
        company: post.company,
        role: post.role,
        content: post.content,
      })
      return { ok: true, post }
    },
    applyForReferral (postId = '') {
      const post = this.referralWall.find(item => item.id === postId)
      if (!post) {
        return { ok: false, message: 'Referral post not found.' }
      }
      if (post.applied) {
        return { ok: false, message: 'Already applied for this referral.' }
      }
      post.applied = true
      post.applicants += 1
      this.userReferrals = [...this.userReferrals, { postId, at: nowText() }]
      this.lastActionText = `Applied for referral: ${post.title}`
      emitJobEvent('apply_for_referral', { postId })
      emitJobEvent('submit_referral_application', { postId })
      return { ok: true, message: 'Referral application submitted.' }
    },
    awardInfluencePoints (points = 1) {
      this.influenceScore += Number(points) || 1
      return { ok: true, influenceScore: this.influenceScore }
    },
    startMentorSession (mentorId = '') {
      const mentor = this.mentorNetwork.find(item => item.id === mentorId)
      if (!mentor) {
        return { ok: false, message: 'Mentor not found.' }
      }
      if (!mentor.available) {
        return { ok: false, message: 'Mentor is currently busy.' }
      }
      this.selectedMentorId = mentorId
      const session = {
        id: uid('msession'),
        mentorId,
        mentorName: mentor.name,
        messages: [{ id: uid('mmsg'), from: 'mentor', text: `Hello! I'm ${mentor.name}. How can I help you?`, at: nowText() }],
      }
      this.mentorSessions = [session, ...this.mentorSessions]
      return { ok: true, message: `Connected to ${mentor.name}`, session }
    },
    sendMentorMessage (sessionId = '', text = '') {
      const session = this.mentorSessions.find(item => item.id === sessionId)
      if (!session) {
        return { ok: false, message: 'Session not found.' }
      }
      session.messages.push({ id: uid('mmsg'), from: 'user', text, at: nowText() })
      session.messages.push({ id: uid('mmsg'), from: 'mentor', text: 'Thanks for sharing. Let me think about that.', at: nowText() })
      return { ok: true }
    },
    requestResumeReview () {
      const reviews = [
        { id: uid('rev'), reviewer: 'HR Alice', role: 'Senior Recruiter', experience: '8 years', rating: 4, comments: 'Solid background, consider highlighting quantified achievements.', suggestions: 'Add metrics to project descriptions.' },
        { id: uid('rev'), reviewer: 'HR Bob', role: 'Hiring Manager', experience: '10 years', rating: 5, comments: 'Well-structured resume, clear career trajectory.', suggestions: 'Emphasize leadership experience.' },
        { id: uid('rev'), reviewer: 'HR Carol', role: 'Talent Director', experience: '12 years', rating: 4, comments: 'Good skill coverage, needs more industry-specific keywords.', suggestions: 'Tailor skills to target industry.' },
      ]
      this.resumeReviews = reviews
      return { ok: true, message: 'Resume review received from 3 HRs.', reviews }
    },
    startNegotiation (offerId = '') {
      const app = this.applications.find(item => item.id === offerId)
      if (!app || app.stage !== 'Offer Received') {
        return { ok: false, message: 'No offer found for negotiation.' }
      }
      this.activeNegotiation = {
        offerId,
        companyName: app.companyName,
        currentRound: 0,
        completed: false,
        history: [],
        scenarios: [
          { topic: 'Base Salary', options: ['Accept current offer', 'Request 10% increase', 'Request 20% increase'] },
          { topic: 'Benefits', options: ['Accept current benefits', 'Request additional PTO', 'Request signing bonus'] },
          { topic: 'Start Date', options: ['Accept proposed date', 'Request 2-week delay', 'Request immediate start'] },
        ],
      }
      return { ok: true, message: `Started negotiation with ${app.companyName}` }
    },
    negotiateRound (scenarioIndex = 0, optionIndex = 0) {
      if (!this.activeNegotiation) {
        return { ok: false, message: 'No active negotiation.' }
      }
      const scenario = this.activeNegotiation.scenarios[scenarioIndex]
      if (!scenario) {
        return { ok: false, message: 'Invalid scenario.' }
      }
      const userChoice = scenario.options[optionIndex] || scenario.options[0]
      const hrResponse = 'Noted, we will consider your request.'
      this.activeNegotiation.history.push({ round: scenarioIndex + 1, topic: scenario.topic, userChoice, hrResponse })
      this.activeNegotiation.currentRound = scenarioIndex + 1
      if (this.activeNegotiation.currentRound >= this.activeNegotiation.scenarios.length) {
        this.activeNegotiation.completed = true
      }
      return { ok: true, completed: this.activeNegotiation.completed }
    },
    viewJobList () {
      eventBus.emit('apps:job-simulator:view_job_list', { target: 'job_list' })
    },
    viewJobDetail () {
      eventBus.emit('apps:job-simulator:view_job_detail', { target: 'job_detail' })
    },
    viewSkillsSection () {
      eventBus.emit('apps:job-simulator:view_skills_section', { target: 'skills_section' })
    },
    viewExperienceSection () {
      eventBus.emit('apps:job-simulator:view_experience_section', { target: 'experience_section' })
    },
    viewSkillMatchDetails () {
      eventBus.emit('apps:job-simulator:view_skill_match_details', { target: 'skill_match_details' })
    },
    viewProfileSkills () {
      eventBus.emit('apps:job-simulator:view_profile_skills', { target: 'profile_skills' })
    },
    sendChatReply (applicationId, replyType = 'ok') {
      const app = this.applications.find(item => item.id === applicationId)
      if (!app) {
        return false
      }

      this.captureSnapshot('send_chat_reply', `Reply to ${app.companyName} HR`)
      const chat = this.chatsByApplication[applicationId] || []
      const replyMap = {
        ok: 'Yes, the time works for me. I will attend on time.',
        reschedule: 'Hope to reschedule to the day after tomorrow morning, is that okay?',
        thanks: 'Got it, thank you.',
      }
      const userText = replyMap[replyType] || replyMap.ok
      chat.push({
        id: uid('chat'),
        from: 'you',
        text: userText,
        at: nowText(),
      })

      let hrText = 'Got it, received.'
      switch (replyType) {
        case 'reschedule': {
          const interview = this.interviews.find(item => item.id === app.interviewId)
          if (interview) {
            interview.date = dateKey(addDays(new Date(interview.date), 1))
            interview.slot = 'Day After Tomorrow 10:00'
            this.ui.selectedInterviewId = interview.id
            this.ui.selectedDate = interview.date
            hrText = `Sure, I have rescheduled it to ${interview.date} ${interview.slot}.`
            this.appendTimeline(app, 'Interview Invitation', `HR agreed to reschedule: ${interview.date} ${interview.slot}`)
          } else {
            hrText = 'Can reschedule, please select a new time slot on the interview page first.'
          }

          break
        }
        case 'ok': {
          hrText = 'Great, looking forward to meeting with you.'

          break
        }
        case 'thanks': {
          hrText = 'You are welcome, good luck with your interview.'

          break
        }
      // No default
      }

      chat.push({
        id: uid('chat'),
        from: 'hr',
        text: hrText,
        at: nowText(),
      })

      this.chatsByApplication = {
        ...this.chatsByApplication,
        [applicationId]: chat,
      }
      this.lastActionText = `Reply sent: ${app.companyName}`
      emitJobEvent('send_chat_reply', {
        applicationId,
        replyType,
      })
      emitJobEvent('send_follow_up', { applicationId, replyType })
      emitJobEvent('check_application_feedback', { applicationId, replyType })
      return true
    },
  },
})

eventBus.on('controller:collect', ({ app }) => {
  if (app !== 'job-simulator') {
    return
  }
  const store = useJobSimulatorStore()
  eventBus.emit('task:collected', {
    app: 'job-simulator',
    state: {
      batchTag: store.batchTag,
      jobCount: store.jobs.length,
      applicationCount: store.applications.length,
      interviewCount: store.interviews.length,
      unreadCount: store.unreadCount,
      favoriteCount: store.favorites.length,
      offerCount: store.offerApplications.length,
      selectedJobId: store.selectedJobId,
      selectedApplicationId: store.ui.selectedApplicationId,
      selectedInterviewId: store.ui.selectedInterviewId,
      activeTab: store.ui.activeTab,
      actionHistoryCount: store.actionHistory.length,
      restoredCount: store.restoredCount,
      lastActionText: store.lastActionText,
    },
  })
})
