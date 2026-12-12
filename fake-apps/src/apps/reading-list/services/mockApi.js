import { createSessionRng, pickByRng, randomInt, shuffleByRng } from '@/shared/utils/sessionRandom'

const titlePool = [
  'A History of Space',
  'Product Reflections',
  'Strategy Memos',
  'Frontend Practice Guide',
  'Slow Thinking on System Design',
  'Cognitive Upgrade Path',
  'Introduction to Statistical Learning',
  'Growth Lab',
  'Clean Code Principles',
  'Observations on Complex Systems',
  'Cities and Algorithms',
  'The Skeleton of Writing',
  'Long-termism in Practice',
  'Organization Collaboration Map',
  'Design Decision Field Notes',
]

const authorPool = ['Zhang Yu', 'Lily', 'Alex', 'Joy', 'Mason', 'Echo', 'Lu Chen', 'Annie', 'Zhou Xu', 'Lin Jian']
const tagPool = ['Science', 'Product', 'Career', 'Frontend', 'Management', 'Data', 'Business', 'Writing', 'Design', 'Organization']
const shelfPool = ['Morning Reads', 'Late Night Sessions', 'This Week', 'Review References', 'Inspiration Collection']
const themePool = [
  {
    id: 'morning-notes',
    label: 'Morning Reading Notes',
    tone: 'Great for morning light sessions — record key quotes along with page numbers.',
    localModeMessage: 'Your shelf is ready. Perfect time to complete a light session and capture some quotes.',
  },
  {
    id: 'weekend-longread',
    label: 'Weekend Long Read',
    tone: 'Long-form reading takes priority. Focus on session duration, remaining pages, and completion ETA.',
    localModeMessage: 'Currently in long-form mode. High-priority books will be displayed first.',
  },
  {
    id: 'research-shelf',
    label: 'Research Reference Shelf',
    tone: 'Better for quotes, tag organization, and thematic review — no need to finish in one sitting.',
    localModeMessage: 'Currently in research mode. Prioritize organizing quotes and tags.',
  },
  {
    id: 'commute-pocket',
    label: 'Commute Reading Pocket',
    tone: 'Short sessions and light reviews work best here. Focus on quick resume and review stream.',
    localModeMessage: 'Currently in bite-size reading mode. Use short sessions to maintain continuity.',
  },
]
const summaryTemplates = [
  'This book focuses on the underlying principles of {topic}, best tackled through segmented reading sessions.',
  'The author breaks {topic} down into actionable principles — great for taking notes as you go.',
  'This is a case-study heavy book on {topic}. Perfect for reading while noting "how to apply this next".',
  'If you are building your understanding of {topic}, this book functions like a roadmap you can revisit again and again.',
]
const reasonTemplates = [
  'You have been consistently exploring {tag} topics, so the system has pushed this book to your reading desk today.',
  'Your reading progress is at a decision point in this chapter — a great time to continue with 25 minutes.',
  'Recent quotes and reviews lean toward {tag}. Continuing this book keeps your knowledge context intact.',
  'It complements other books on your shelf. Push it forward first, then review later.',
]
const nextStepTemplates = [
  'Start with an 18-25 minute session, then add a quote with a clear page number.',
  'Read 12 more pages in the current chapter, then decide whether to adjust priority.',
  'Finish this section first, then write a short review to revisit in the activity feed.',
  'Extract the key signals from this chapter — it will make themed reviews much easier later.',
]
const noteTemplates = [
  'This passage breaks down well into an actionable checklist.',
  'This example can map to recent projects.',
  'Before resuming, revisit the last quote you captured.',
  'This chapter is dense — save it for a weekend long session.',
  'Today focus on core concepts only, no need to finish the whole chapter.',
]
const quoteTemplates = [
  'Truly valuable reading is not about memorizing conclusions, but knowing which page to open next.',
  'A passage you revisit often gets you closer to understanding than one you finish in one sitting.',
  'When progress, quotes, and action items connect, reading starts compounding.',
  'Do not treat your bookshelf as a warehouse — treat it as a future decision notebook.',
  'Long-form reading is maintained by rhythm; bite-size reading is maintained by review.',
  'The moment you write a note, knowledge begins migrating from the page to your own mind.',
]
const reviewTemplates = [
  'The chapters in "{title}" are well-organized, great for phased reading.',
  '"{title}" makes excellent weekend review material.',
  '"{title}" is full of case studies — best read with annotations.',
  '"{title}" is dense with insights, great for a 20-minute morning read.',
  'Halfway through "{title}" it already offers new decision-making frameworks.',
]
const coverPalette = [
  ['#d8c3a5', '#6a4e42'],
  ['#b8c9d9', '#355070'],
  ['#d9b99b', '#7b4b3a'],
  ['#c2d4c6', '#365f4a'],
  ['#d8d0b8', '#5e5436'],
  ['#c4b5d1', '#4b3f72'],
]
const userPool = [
  { id: 'reader-mia', name: 'Mia' },
  { id: 'reader-lee', name: 'Lee' },
  { id: 'reader-zhou', name: 'Zhou' },
  { id: 'reader-yan', name: 'Yann' },
]

const sessionRng = createSessionRng()
let cachedLibrary = null
let cachedFeed = null

function wait (ms) {
  return new Promise(resolve => setTimeout(resolve, ms))
}

async function withLatency (payload) {
  const delay = randomInt(180, 400, sessionRng)
  await wait(delay)
  return payload
}

function makeId (prefix = 'book') {
  return `${prefix}-${Date.now()}-${randomInt(0, 999_999, sessionRng).toString(16).slice(2)}`
}

function clone (data) {
  return JSON.parse(JSON.stringify(data))
}

function dateText (offsetHours = 0) {
  return new Date(Date.now() - offsetHours * 60 * 60 * 1000).toLocaleString('en-US', { hour12: false })
}

function createSessionTag (theme, rng) {
  const prefix = pickByRng(['Reading Session', 'Slow Read Plan', 'Review Session', 'Quote Collection'], rng)
  const suffix = pickByRng(['Misty', 'Ink Blue', 'Bronze', 'Teal Gray', 'Sand Gold'], rng)
  return `${prefix}-${suffix}-${randomInt(11, 96, rng)}`
}

export function resetReadingMockSession () {
  cachedLibrary = null
  cachedFeed = null
}

function buildSessionLibrary () {
  const now = Date.now()
  const theme = pickByRng(themePool, sessionRng)
  const topic = pickByRng(tagPool, sessionRng)
  const sessionTag = createSessionTag(theme, sessionRng)
  const pickedTitles = shuffleByRng(titlePool, sessionRng).slice(0, randomInt(6, 9, sessionRng))

  const books = pickedTitles.map((title, index) => {
    const totalPages = randomInt(180, 560, sessionRng)
    const cover = pickByRng(coverPalette, sessionRng)
    let status = 'todo'
    let progress = 0
    if (index === 0 || sessionRng() < 0.38) {
      status = 'reading'
      progress = randomInt(12, 76, sessionRng)
    }
    if (sessionRng() < 0.22) {
      status = 'done'
      progress = 100
    }
    if (sessionRng() < 0.12 && status !== 'done') {
      status = 'paused'
      progress = randomInt(8, 42, sessionRng)
    }
    const pagesRead = Math.round((progress / 100) * totalPages)
    const tags = shuffleByRng(tagPool, sessionRng).slice(0, randomInt(1, 3, sessionRng))
    const summary = pickByRng(summaryTemplates, sessionRng).replaceAll('{topic}', pickByRng(tags, sessionRng) || topic)
    const reason = pickByRng(reasonTemplates, sessionRng).replaceAll('{tag}', pickByRng(tags, sessionRng) || topic)
    const nextStep = pickByRng(nextStepTemplates, sessionRng)
    const estimatedMinutes = randomInt(55, 220, sessionRng)
    return {
      id: makeId('seed-book'),
      title,
      author: pickByRng(authorPool, sessionRng),
      status,
      rating: status === 'done' ? randomInt(4, 5, sessionRng) : (status === 'reading' ? randomInt(3, 5, sessionRng) : randomInt(0, 3, sessionRng)),
      progress,
      totalPages,
      pagesRead,
      tags,
      priority: index + 1,
      shelf: pickByRng(shelfPool, sessionRng),
      summary,
      reason,
      nextStep,
      estimatedMinutes,
      coverTone: cover[0],
      spineTone: cover[1],
      createdAt: now - index * randomInt(18, 90, sessionRng) * 60 * 1000,
      lastTouchedAt: dateText(randomInt(3, 72, sessionRng)),
    }
  })

  const sessions = []
  const quoteRecords = []
  for (const book of books) {
    const sessionCount = randomInt(book.status === 'reading' ? 1 : 0, book.status === 'done' ? 4 : 2, sessionRng)
    for (let i = 0; i < sessionCount; i += 1) {
      sessions.push({
        id: makeId('seed-session'),
        bookId: book.id,
        bookTitle: book.title,
        minutes: randomInt(12, 42, sessionRng),
        note: pickByRng(noteTemplates, sessionRng),
        at: now - randomInt(6, 120, sessionRng) * 60 * 60 * 1000,
      })
    }
    const quoteCount = randomInt(book.status === 'todo' ? 0 : 1, book.status === 'reading' ? 3 : 2, sessionRng)
    for (let i = 0; i < quoteCount; i += 1) {
      quoteRecords.push({
        id: makeId('seed-quote'),
        bookId: book.id,
        bookTitle: book.title,
        text: pickByRng(quoteTemplates, sessionRng),
        at: now - randomInt(3, 160, sessionRng) * 60 * 60 * 1000,
        tags: shuffleByRng(tagPool, sessionRng).slice(0, randomInt(1, 2, sessionRng)),
        position: `Page ${Math.max(1, randomInt(8, Math.max(20, book.totalPages - 12), sessionRng))}`,
      })
    }
  }

  sessions.sort((a, b) => b.at - a.at)
  quoteRecords.sort((a, b) => b.at - a.at)

  const feedCount = randomInt(4, 7, sessionRng)
  const feed = []
  for (let i = 0; i < feedCount; i += 1) {
    const book = pickByRng(books, sessionRng)
    const reviewer = pickByRng(userPool, sessionRng)
    const template = pickByRng(reviewTemplates, sessionRng)
    feed.push({
      id: makeId('feed'),
      type: 'review',
      userId: reviewer.id,
      userName: reviewer.name,
      bookId: book.id,
      bookTitle: book.title,
      text: template.replace('{title}', book.title),
      rating: randomInt(3, 5, sessionRng),
      at: now - randomInt(2, 72, sessionRng) * 60 * 60 * 1000,
    })
  }

  cachedLibrary = {
    sessionMeta: {
      sessionTag,
      scenarioLabel: theme.label,
      tone: theme.tone,
      localModeMessage: theme.localModeMessage,
      deskNote: `${theme.label} is ready: your shelf has ${books.length} books, ${sessions.length} sessions, and ${quoteRecords.length} quotes.`,
    },
    books,
    sessions,
    quotes: quoteRecords,
  }
  cachedFeed = feed.sort((a, b) => b.at - a.at)
}

export async function fetchLibrary () {
  if (!cachedLibrary) {
    buildSessionLibrary()
  }
  return withLatency(clone(cachedLibrary))
}

export async function createBook (payload = {}) {
  const title = String(payload.title || '').trim()
  if (!title) {
    throw new Error('missing-title')
  }
  const cover = pickByRng(coverPalette, sessionRng)
  return withLatency({
    id: makeId('book'),
    title,
    author: payload.author || 'Anonymous',
    status: payload.status || 'todo',
    rating: 0,
    progress: payload.status === 'done' ? 100 : 0,
    totalPages: Math.max(120, Math.round(Number(payload.totalPages || 320))),
    pagesRead: payload.status === 'done' ? Math.max(120, Math.round(Number(payload.totalPages || 320))) : 0,
    tags: [],
    priority: 5,
    shelf: pickByRng(shelfPool, sessionRng),
    summary: `"${title}" has been added to your shelf. Continue building its summary and quotes in upcoming reading sessions.`,
    reason: 'You manually added this book, so it will appear on your reading desk immediately.',
    nextStep: 'Schedule a 20-minute session first, then decide whether to move it to high priority.',
    estimatedMinutes: randomInt(70, 180, sessionRng),
    coverTone: cover[0],
    spineTone: cover[1],
    createdAt: Date.now(),
    lastTouchedAt: dateText(0),
  })
}

export async function fetchCommunityFeed () {
  if (!cachedFeed) {
    buildSessionLibrary()
  }
  return withLatency({ items: clone(cachedFeed) })
}
