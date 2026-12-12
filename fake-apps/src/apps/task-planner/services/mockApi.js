import { createSessionRng, pickByRng, randomInt } from '@/shared/utils/sessionRandom'

const sessionRng = createSessionRng()
let cachedInitialState = null

const priorities = ['High', 'Medium', 'Low']
const statuses = ['backlog', 'doing', 'done']
const dueOptions = ['Today', 'Tomorrow', 'This Week', 'Next Week']
const sampleTitles = [
  'Clarify requirements scope', 'Sync test checklist', 'Complete interaction review', 'Organize review notes', 'Add task breakdown', 'Calibrate test version',
  'Code review', 'Fix bugs', 'Write documentation', 'Performance optimization', 'Security check', 'Deploy to production',
  'User interviews', 'Data analysis', 'Solution design', 'Technical research', 'Meeting notes', 'Weekly report update',
  'Module refactoring', 'Unit testing', 'Integration testing', 'Regression testing', 'Launch checklist', 'Version release',
]
const snapshotPrefixes = ['Morning plan', 'Afternoon plan', 'Evening plan', 'Sprint plan', 'Check plan', 'Review plan', 'Today\'s tasks', 'Work arrangement']

function wait (ms) {
  return new Promise(resolve => setTimeout(resolve, ms))
}

async function withLatency (payload) {
  const delay = 200 + randomInt(0, 200, sessionRng)
  await wait(delay)
  return payload
}

function makeId (prefix = 'task') {
  return `${prefix}-${Date.now()}-${randomInt(0, 65_535, sessionRng).toString(16).slice(2)}`
}

function makeSubtasks () {
  const size = randomInt(0, 3, sessionRng)
  return Array.from({ length: size }).map((_, index) => ({
    id: makeId('sub'),
    text: `Subtask ${index + 1}`,
    done: randomInt(0, 100, sessionRng) < 40,
  }))
}

function makeSeedTask (index = 0, overrides = {}) {
  const status = overrides.status || pickByRng(statuses, sessionRng)
  const done = status === 'done' || !!overrides.done
  return {
    id: makeId('task'),
    title: overrides.title || pickByRng(sampleTitles, sessionRng),
    priority: overrides.priority || pickByRng(priorities, sessionRng),
    done,
    status: done ? 'done' : status,
    due: overrides.due || pickByRng(dueOptions, sessionRng),
    effort: overrides.effort || randomInt(1, 3, sessionRng),
    reminder: typeof overrides.reminder === 'boolean' ? overrides.reminder : randomInt(0, 100, sessionRng) > 65,
    recurring: typeof overrides.recurring === 'boolean' ? overrides.recurring : randomInt(0, 100, sessionRng) > 75,
    labels: [],
    assigneeId: '',
    comments: [],
    subtasks: Array.isArray(overrides.subtasks) ? overrides.subtasks : makeSubtasks(),
    createdAt: Date.now() - index * 3_600_000,
    completedAt: done ? Date.now() - index * 1_800_000 : null,
  }
}

function seedTasks () {
  const totalCount = 6 + randomInt(0, 5, sessionRng)
  const requiredSeeds = [
    makeSeedTask(0, { title: 'Clarify requirements scope', priority: 'High', status: 'doing', due: 'Today', reminder: true }),
    makeSeedTask(1, { title: 'Sync test checklist', priority: 'Medium', status: 'backlog', due: 'Tomorrow', reminder: false, recurring: false }),
    makeSeedTask(2, { title: 'Complete interaction review', priority: 'High', status: 'done', due: 'Today', done: true, recurring: false }),
  ]
  const remainingCount = Math.max(0, totalCount - requiredSeeds.length)
  const remaining = Array.from({ length: remainingCount }).map((_, idx) => makeSeedTask(idx + requiredSeeds.length))
  return [...requiredSeeds.slice(0, totalCount), ...remaining].slice(0, totalCount)
}

function buildSnapshotTag (tasks = []) {
  const focusTitle = String(tasks[0]?.title || 'Task list').slice(0, 4)
  const prefix = pickByRng(snapshotPrefixes, sessionRng)
  const suffix = randomInt(100, 999, sessionRng)
  return `${prefix} · ${focusTitle}-${suffix}`
}

function buildInitialState () {
  const tasks = seedTasks()
  return {
    tasks,
    snapshotTag: buildSnapshotTag(tasks),
  }
}

function getInitialState () {
  if (!cachedInitialState) {
    cachedInitialState = buildInitialState()
  }
  return cachedInitialState
}

export async function fetchBoard () {
  const state = getInitialState()
  return withLatency({
    tasks: state.tasks.map(t => ({ ...t })),
    snapshotTag: state.snapshotTag,
  })
}

export async function createTask (payload = {}) {
  const title = String(payload.title || '').trim()
  if (!title) {
    throw new Error('missing-title')
  }
  const task = {
    id: makeId('task'),
    title,
    priority: payload.priority || 'Medium',
    done: false,
    status: 'backlog',
    due: payload.due || 'This Week',
    effort: 1,
    reminder: false,
    recurring: false,
    labels: [],
    assigneeId: '',
    comments: [],
    subtasks: [],
    createdAt: Date.now(),
    completedAt: null,
  }
  return withLatency(task)
}

export async function saveTask (task) {
  return withLatency({ ...task })
}
