import { chance, createSessionRng, pickByRng, randomInt, shuffleByRng } from '@/shared/utils/sessionRandom'

const categories = ['Tech', 'Design', 'Product', 'Operations', 'Data']
const levels = ['Beginner', 'Intermediate', 'Advanced']
const studyPaths = ['System Improvement', 'Skill Sprint', 'Practical Application']
const sessionPrefixes = ['Learning List', 'Review List', 'Progress List', 'Mastery List']
const sessionSuffixes = ['Cyan Mist', 'Warm Glow', 'Sea Fog', 'Morning Sand', 'Cold Fir', 'Blue Shine']
const challengeTemplates = [
  { type: 'modules', label: 'Complete 1 module this week', target: 1, reward: 'Mastery +8' },
  { type: 'reviews', label: 'Complete 1 review this week', target: 1, reward: 'Review debt clearance coupon' },
  { type: 'quiz', label: 'Pass the quiz this week', target: 1, reward: 'Hard question pass' },
  { type: 'streak', label: 'Achieve 1-day learning streak', target: 1, reward: 'Streak freeze card x1' },
]
const blueprintPool = [
  {
    id: 'course-1',
    title: 'Structured Writing and Expression',
    subtitle: 'Break requirements into goals, constraints and acceptance criteria',
    category: 'Tech',
    theme: 'Dialogue Systems',
    pathBias: 'Practical Application',
    tags: ['Prompt', 'Structured', 'Practical'],
  },
  {
    id: 'course-2',
    title: 'Product Solution Design',
    subtitle: 'From hypothesis to metrics, establish verifiable solutions',
    category: 'Product',
    theme: 'Solution Methods',
    pathBias: 'System Improvement',
    tags: ['Solution', 'Metrics', 'Growth'],
  },
  {
    id: 'course-3',
    title: 'Growth Analysis Fundamentals',
    subtitle: 'Explain problems using funnels, retention and segmentation',
    category: 'Operations',
    theme: 'Growth Analysis',
    pathBias: 'System Improvement',
    tags: ['Retention', 'Funnel', 'Data'],
  },
  {
    id: 'course-4',
    title: 'Interface Systems and Hierarchy',
    subtitle: 'Build interface skeleton that explains information priority',
    category: 'Design',
    theme: 'Visual Systems',
    pathBias: 'Skill Sprint',
    tags: ['Typography', 'Interface', 'Components'],
  },
  {
    id: 'course-5',
    title: 'Data Storytelling',
    subtitle: 'Turn analysis results into credible narratives',
    category: 'Data',
    theme: 'Data Expression',
    pathBias: 'Practical Application',
    tags: ['Charts', 'Expression', 'Persuasion'],
  },
  {
    id: 'course-6',
    title: 'Service Process Orchestration',
    subtitle: 'Connect actions, checks and reviews into a stable closed loop',
    category: 'Operations',
    theme: 'Process Orchestration',
    pathBias: 'Advanced',
    tags: ['Process Orchestration', 'Automation', 'Collaboration'],
  },
  {
    id: 'course-7',
    title: 'User Research Interview',
    subtitle: 'From problem design to insight induction',
    category: 'Product',
    theme: 'User Research',
    pathBias: 'System Improvement',
    tags: ['Interview', 'Insight', 'Research'],
  },
  {
    id: 'course-8',
    title: 'Service Operations Rhythm',
    subtitle: 'Make daily operations into a predictable system',
    category: 'Operations',
    theme: 'Service Operations',
    pathBias: 'Skill Sprint',
    tags: ['SLA', 'Rhythm', 'Coordination'],
  },
  {
    id: 'course-9',
    title: 'Information Architecture Training',
    subtitle: 'Make page navigation and content layering more understandable',
    category: 'Design',
    theme: 'Information Architecture',
    pathBias: 'Practical Application',
    tags: ['Navigation', 'Content Hierarchy', 'Layout'],
  },
  {
    id: 'course-10',
    title: 'Metrics Page Diagnosis',
    subtitle: 'Identify metric distortion and abnormal fluctuations',
    category: 'Data',
    theme: 'Metrics Diagnosis',
    pathBias: 'Skill Sprint',
    tags: ['Metrics', 'Monitoring', 'Diagnosis'],
  },
]
const modulePhrasePool = [
  'Build knowledge map',
  'Break down key concepts',
  'Complete case deduction',
  'Take a mini quiz for feedback',
  'Organize wrong answers and notes',
  'Write down transfer plan',
  'Complete scenario practice',
  'Generate review cards',
]
const suggestionTemplates = [
  'Handle pending review modules first, then move to new content to reduce forgetting rebound.',
  'Your continuous learning rhythm is good. Next step is suitable for a 5-question mini quiz.',
  'Prioritize returning to modules with lowest mastery to raise overall completion faster.',
  'Today\'s recommendation: keep within 25 minutes, close a small loop first.',
]
const cohortLabels = ['Same-path learners', 'Same-path peers', 'Sprint group average', 'Steady group baseline']

let sessionSeed = 0
let sessionRng = createSessionRng()
let sessionCache = null

function wait (min = 180, max = 320) {
  const delay = randomInt(min, max, sessionRng)
  return new Promise(resolve => setTimeout(resolve, delay))
}

function clone (value) {
  return JSON.parse(JSON.stringify(value))
}

function makeSessionTag () {
  return `${pickByRng(sessionPrefixes, sessionRng)}-${pickByRng(sessionSuffixes, sessionRng)}-${randomInt(12, 98, sessionRng)}`
}

function makeModuleTitle (courseTitle = '', index = 0) {
  const phrase = pickByRng(modulePhrasePool, sessionRng)
  return `${index + 1}. ${phrase}`.replace('knowledge', courseTitle.includes('Data') ? 'metrics' : 'knowledge')
}

function buildModules (course = {}) {
  const count = randomInt(4, 6, sessionRng)
  const activeIndex = randomInt(0, Math.max(0, count - 1), sessionRng)
  return Array.from({ length: count }).map((_, index) => {
    const done = index < activeIndex && chance(0.7, sessionRng)
    const inProgress = !done && index === activeIndex
    const status = done ? 'done' : (inProgress ? 'in_progress' : 'todo')
    const mastery = done
      ? randomInt(72, 96, sessionRng)
      : (inProgress
          ? randomInt(48, 76, sessionRng)
          : randomInt(28, 62, sessionRng))
    return {
      id: `${course.id}-module-${index + 1}`,
      title: makeModuleTitle(course.title, index),
      duration: randomInt(10, 32, sessionRng),
      status,
      bookmarked: chance(0.25, sessionRng),
      mastery,
      noteHint: `${course.theme || course.category} · Point ${index + 1}`,
      quizFocus: `${course.tags?.[0] || course.category} scenario judgment`,
      notesCount: done ? randomInt(1, 3, sessionRng) : 0,
      reviewDue: !done && chance(0.5, sessionRng),
    }
  })
}

function buildQuizBank (course = {}, modules = []) {
  const sourceModules = Array.isArray(modules) && modules.length > 0 ? modules : buildModules(course)
  return sourceModules.slice(0, 5).map((module, index) => {
    const right = `Best next step for ${module.title}`
    const distractors = shuffleByRng([
      `Skip ${module.title} first`,
      `Directly enter the next module`,
      `Only read summary without practice`,
      `Leave this module for weekend unified processing`,
      right,
    ], sessionRng).slice(0, 4)
    if (!distractors.includes(right)) {
      distractors[0] = right
    }
    return {
      id: `${course.id}-quiz-${index + 1}`,
      text: `${course.title} | ${module.title}: If you want to push mastery from ${module.mastery}% upward, what is the most reasonable action?`,
      options: distractors,
      answer: right,
      explanation: `${module.title} is currently more suitable for "practice + review" rather than indiscriminate skipping. First turn key concepts into an actionable chain that can be reviewed.`,
      moduleId: module.id,
      difficulty: module.mastery >= 75 ? 'hard' : (module.mastery >= 55 ? 'normal' : 'easy'),
    }
  })
}

function buildCourse (base = {}, studyPath = 'System Improvement') {
  const path = chance(0.55, sessionRng) ? studyPath : pickByRng(studyPaths, sessionRng)
  const modules = buildModules(base)
  const completedModules = modules.filter(item => item.status === 'done').length
  const progress = Math.round((completedModules / Math.max(1, modules.length)) * 100)
  const mastery = Math.round(modules.reduce((sum, item) => sum + Number(item.mastery || 0), 0) / Math.max(1, modules.length))
  const reviewBacklog = modules.filter(item => item.reviewDue || item.status === 'in_progress').length
  const totalMinutes = modules.reduce((sum, item) => sum + Number(item.duration || 0), 0)
  return {
    ...base,
    category: base.category || pickByRng(categories, sessionRng),
    level: pickByRng(levels, sessionRng),
    path,
    progress,
    mastery,
    estimatedMinutes: totalMinutes,
    reviewBacklog,
    noteCount: modules.reduce((sum, item) => sum + Number(item.notesCount || 0), 0),
    peerPercent: randomInt(Math.max(35, progress - 12), Math.min(95, progress + 18), sessionRng),
    streakBoost: randomInt(0, 4, sessionRng),
    modules,
    quizBank: buildQuizBank(base, modules),
    dueLabel: reviewBacklog > 0 ? `${reviewBacklog} modules pending review` : 'Path can continue',
    checkpoint: pickByRng(['Case Practice', 'Targeted Review', '5-Question Mini Quiz', 'Flashcard Consolidation'], sessionRng),
    expectedOutcome: `${base.theme || base.category} skills can be stably applied in real scenarios`,
  }
}

function buildHeatmap () {
  const values = Array.from({ length: 28 }).map((_, index) => ({
    day: index + 1,
    value: randomInt(0, 4, sessionRng),
  }))
  values.at(-1).value = randomInt(1, 4, sessionRng)
  values.at(-2).value = randomInt(1, 4, sessionRng)
  return values
}

function computeStreakFromHeatmap (heatmap = []) {
  let streak = 0
  for (let index = heatmap.length - 1; index >= 0; index -= 1) {
    if (Number(heatmap[index]?.value || 0) > 0) {
      streak += 1
    } else {
      break
    }
  }
  return streak
}

function buildReviewQueue (courses = []) {
  const items = []
  for (const course of courses) {
    for (const module of course.modules) {
      if (module.status === 'done') {
        continue
      }
      if (!module.reviewDue && module.status !== 'in_progress' && !chance(0.2, sessionRng)) {
        continue
      }
      items.push({
        id: `review-${module.id}`,
        courseId: course.id,
        moduleId: module.id,
        title: `${course.title} · ${module.title}`,
        reason: module.status === 'in_progress' ? 'Continue current module' : 'Do a consolidation review',
        priority: module.status === 'in_progress' ? 'high' : pickByRng(['high', 'medium', 'medium'], sessionRng),
        status: chance(0.15, sessionRng) ? 'done' : 'todo',
        dueLabel: pickByRng(['Today', 'Tonight', 'Within 24 hours', 'This week'], sessionRng),
      })
    }
  }
  return items.slice(0, randomInt(4, 7, sessionRng))
}

function buildGuideCards (courses = [], reviewQueue = [], challenge = null) {
  const focus = courses[0] || null
  const reviewItem = reviewQueue.find(item => item.status !== 'done') || null
  return [
    {
      id: 'guide-next',
      title: 'Most cost-effective next step',
      detail: focus ? `Continue ${focus.title}, finish ${focus.checkpoint}.` : 'Generate a sample course first.',
    },
    {
      id: 'guide-review',
      title: 'Must handle today',
      detail: reviewItem ? `${reviewItem.title} · ${reviewItem.reason}` : 'Review queue temporarily empty, can proceed to new modules.',
    },
    {
      id: 'guide-challenge',
      title: 'Weekly challenge reminder',
      detail: challenge ? `${challenge.label}, current ${challenge.progress}/${challenge.target}` : pickByRng(suggestionTemplates, sessionRng),
    },
  ]
}

function buildPeerBenchmark (courses = [], streakDays = 0, studyPath = 'System Improvement') {
  const averageProgress = courses.length > 0
    ? Math.round(courses.reduce((sum, course) => sum + Number(course.progress || 0), 0) / courses.length)
    : 0
  const userScore = Math.min(96, averageProgress + streakDays * 2 + randomInt(0, 8, sessionRng))
  const peerScore = Math.max(35, Math.min(94, userScore + randomInt(-9, 11, sessionRng)))
  return {
    label: pickByRng(cohortLabels, sessionRng),
    studyPath,
    userScore,
    peerScore,
    delta: userScore - peerScore,
    hint: userScore >= peerScore
      ? 'Your progress is ahead of the same-path average. Suitable for adding a hard difficulty mini quiz.'
      : 'You are slightly behind the same-path average. Complete today\'s reviews first before proceeding to new modules.',
  }
}

function buildChallenge (courses = [], reviewQueue = [], streakDays = 0) {
  const template = pickByRng(challengeTemplates, sessionRng)
  const completedModules = courses.reduce((sum, course) => sum + course.modules.filter(module => module.status === 'done').length, 0)
  const completedReviews = reviewQueue.filter(item => item.status === 'done').length
  let progress = 0
  if (template.type === 'modules') {
    progress = Math.min(template.target, completedModules % (template.target + 1))
  }
  if (template.type === 'reviews') {
    progress = Math.min(template.target, completedReviews)
  }
  if (template.type === 'quiz') {
    progress = randomInt(58, 88, sessionRng)
  }
  if (template.type === 'streak') {
    progress = Math.min(template.target, streakDays)
  }
  return {
    id: `challenge-${sessionSeed}`,
    ...template,
    progress,
    daysLeft: randomInt(2, 6, sessionRng),
    status: progress >= template.target ? 'ready' : 'pending',
  }
}

function buildSession () {
  const sessionTag = makeSessionTag()
  const studyPath = pickByRng(studyPaths, sessionRng)
  const picked = shuffleByRng(blueprintPool, sessionRng).slice(0, randomInt(6, 8, sessionRng))
  const courses = picked.map(item => buildCourse(item, studyPath))
  courses.sort((left, right) => {
    const leftScore = Number(left.reviewBacklog || 0) * 3 + (100 - Number(left.progress || 0))
    const rightScore = Number(right.reviewBacklog || 0) * 3 + (100 - Number(right.progress || 0))
    return rightScore - leftScore
  })
  const heatmap = buildHeatmap()
  const streakDays = computeStreakFromHeatmap(heatmap)
  const reviewQueue = buildReviewQueue(courses)
  const challenge = buildChallenge(courses, reviewQueue, streakDays)
  const peerBenchmark = buildPeerBenchmark(courses, streakDays, studyPath)
  return {
    sessionTag,
    sessionSeed,
    localModeMessage: 'Today\'s learning list is ready: courses, peer comparison, challenges and suggestions are all prepared.',
    studyPath,
    goal: randomInt(50, 120, sessionRng),
    categories,
    levels,
    studyPaths,
    courses,
    heatmap,
    streakDays,
    reviewQueue,
    challenge,
    peerBenchmark,
    guideCards: buildGuideCards(courses, reviewQueue, challenge),
    roadmapSeedTasks: shuffleByRng(['Complete 2 modules', 'Complete 1 review', 'Take 5-question quiz', 'Organize 1 note', 'Generate flashcards'], sessionRng).slice(0, 4),
    flashcardCount: randomInt(3, 8, sessionRng),
    weekPlan: [],
    notes: {},
    activityFeed: [
      {
        id: `feed-${sessionSeed}-1`,
        title: `${courses.length} courses prepared`,
        detail: `${sessionTag} · Path ${studyPath}`,
        at: Date.now() - 1000 * 60 * randomInt(10, 25, sessionRng),
      },
      {
        id: `feed-${sessionSeed}-2`,
        title: 'Daily suggestions refreshed',
        detail: pickByRng(suggestionTemplates, sessionRng),
        at: Date.now() - 1000 * 60 * randomInt(2, 8, sessionRng),
      },
    ],
  }
}

export function resetLearningHubMockSession (seed = Date.now()) {
  sessionSeed = Number(seed) || Date.now()
  sessionRng = createSessionRng(sessionSeed)
  sessionCache = buildSession()
  return clone(sessionCache)
}

function ensureSession () {
  if (!sessionCache) {
    resetLearningHubMockSession()
  }
  return sessionCache
}

export async function fetchLearningDashboard () {
  await wait()
  return clone(ensureSession())
}

export async function fetchCourses () {
  await wait()
  return clone(ensureSession().courses)
}

export async function fetchCourseDetail (id) {
  await wait()
  const session = ensureSession()
  return clone(session.courses.find(course => course.id === id) || null)
}

export async function fetchReviewQueue () {
  await wait()
  return clone(ensureSession().reviewQueue)
}

export async function fetchHeatmap () {
  await wait()
  return clone(ensureSession().heatmap)
}

export async function fetchQuiz (courseId) {
  await wait()
  const session = ensureSession()
  const course = session.courses.find(item => item.id === courseId)
  return clone(course?.quizBank || [])
}

export async function saveProgress (payload) {
  await wait(120, 220)
  return { status: 'ok', detail: clone(payload || {}) }
}

export async function submitChallenge (payload) {
  await wait(140, 240)
  return {
    status: payload?.completed ? 'passed' : 'pending',
    detail: clone(payload || {}),
  }
}

const discussionTopics = [
  {
    id: 'topic-1',
    courseId: 'course-1',
    courseTitle: 'Structured Writing and Expression',
    title: 'What are the three key elements of Prompt structuring?',
    content: 'During learning, I found structured expression of Prompts very important. What do you think are the three most key elements? My personal view: clear goals, clear context, specific constraints.',
    author: { name: 'Zhang Student', avatar: 'Z', level: 'L5' },
    createdAt: Date.now() - 1000 * 60 * 60 * 2,
    views: 156,
    replies: [
      { id: 'reply-1-1', content: 'Agreed! I also want to add: good examples are also one of the key factors', author: { name: 'Li Student', avatar: 'L', level: 'L3' }, createdAt: Date.now() - 1000 * 60 * 45, likes: 12 },
      { id: 'reply-1-2', content: 'Constraints are indeed very important. Writing Prompts before was always too vague resulting in poor effects', author: { name: 'Wang Student', avatar: 'W', level: 'L4' }, createdAt: Date.now() - 1000 * 60 * 30, likes: 8 },
      { id: 'reply-1-3', content: 'Sharing my template: role+task+format requirements+examples, works very well', author: { name: 'Zhao Student', avatar: 'Z', level: 'L6' }, createdAt: Date.now() - 1000 * 60 * 15, likes: 23 },
    ],
    tags: ['Prompt', 'Structured', 'Discussion'],
    isPinned: true,
  },
  {
    id: 'topic-2',
    courseId: 'course-3',
    courseTitle: 'Growth Analysis Fundamentals',
    title: 'Discussion on retention rate calculation methods',
    content: 'The course mentioned concepts like next-day retention, 7-day retention, etc. How do you calculate and analyze them in actual work? Any good tool recommendations?',
    author: { name: 'Chen Student', avatar: 'C', level: 'L4' },
    createdAt: Date.now() - 1000 * 60 * 60 * 5,
    views: 89,
    replies: [
      { id: 'reply-2-1', content: 'Recommend using SQL to pull data directly, paired with Metabase for visualization, very efficient', author: { name: 'Sun Student', avatar: 'S', level: 'L5' }, createdAt: Date.now() - 1000 * 60 * 120, likes: 5 },
    ],
    tags: ['Retention', 'Tools', 'Practical'],
    isPinned: false,
  },
  {
    id: 'topic-3',
    courseId: 'course-4',
    courseTitle: 'Interface Systems and Hierarchy',
    title: 'How to implement information priority in actual projects?',
    content: 'Theory is easy to understand, but in actual projects I often encounter too much information. How do you do information layering?',
    author: { name: 'Zhou Student', avatar: 'Z', level: 'L3' },
    createdAt: Date.now() - 1000 * 60 * 60 * 8,
    views: 67,
    replies: [],
    tags: ['Design', 'Practical', 'Help'],
    isPinned: false,
  },
]

const customCoursesStore = []

export async function fetchDiscussionTopics () {
  await wait()
  return clone(discussionTopics)
}

export async function postDiscussionTopic (payload) {
  await wait(140, 240)
  return {
    status: 'ok',
    topic: { id: `topic-${Date.now()}`, title: payload?.title || '', content: payload?.content || '' },
  }
}

export async function postDiscussionReply (payload) {
  await wait(120, 200)
  return {
    status: 'ok',
    reply: { id: `reply-${Date.now()}`, content: payload?.content || '', likes: 0 },
  }
}

export async function createCustomCourse (payload) {
  await wait(200, 400)
  const course = {
    id: `custom-${Date.now()}-${randomInt(0, 99_999_999, sessionRng).toString(36)}`,
    title: payload?.title || 'New Course',
    subtitle: payload?.subtitle || '',
    category: payload?.category || 'Tech',
    level: payload?.level || 'Beginner',
    path: payload?.path || 'System Improvement',
    theme: payload?.theme || '',
    tags: payload?.tags || [],
    progress: 0,
    mastery: 0,
    estimatedMinutes: 0,
    reviewBacklog: 0,
    noteCount: 0,
    peerPercent: 0,
    streakBoost: 0,
    modules: (payload?.modules || []).map((m, idx) => ({
      id: `custom-mod-${Date.now()}-${idx}`,
      title: m.title || `Module ${idx + 1}`,
      duration: Number(m.duration) || 15,
      status: idx === 0 ? 'in_progress' : 'todo',
      bookmarked: false,
      mastery: 0,
      notesCount: 0,
      reviewDue: false,
      quizFocus: 'Comprehensive understanding',
    })),
    quizBank: [],
    dueLabel: 'Ready to start learning',
    checkpoint: 'Case Practice',
    expectedOutcome: payload?.expectedOutcome || 'After completing this course, you can master core knowledge points',
    isCustom: true,
    createdAt: Date.now(),
  }
  const completed = course.modules.filter(m => m.status === 'done').length
  course.progress = Math.round((completed / Math.max(1, course.modules.length)) * 100)
  course.mastery = Math.round(course.modules.reduce((s, m) => s + m.mastery, 0) / Math.max(1, course.modules.length))
  course.reviewBacklog = course.modules.filter(m => m.reviewDue || m.status === 'in_progress').length
  customCoursesStore.push(course)
  return { status: 'ok', course }
}

export function getCustomCourses () {
  return clone(customCoursesStore)
}

export function clearCustomCourses () {
  customCoursesStore.length = 0
}

export const learningMeta = { categories, levels, studyPaths }
