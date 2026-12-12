import { createSessionRng, pickByRng, randomFloat, randomInt, shuffleByRng } from '@/shared/utils/sessionRandom'

const sessionRng = createSessionRng()

export function getAvailableGenres () {
  return [
    'Fantasy', 'Urban', 'Sci-Fi', 'Romance', 'Mystery',
    'Historical', 'Martial Arts', 'Xianxia', 'Magic',
    'Supernatural', 'Military', 'Gaming', 'Sports',
    'Slice of Life', 'Light Novel', 'Fan Fiction',
  ]
}

const BOOK_TITLES = [
  'The Legendary Mechanic', 'Supreme Magus', 'The Great Ruler', 'Battle Through the Heavens',
  'Stellar Transformation', 'Desolate Era', 'I Have a Planetary Indestructible System',
  'My Cold and Elegant Female Teacher', 'The King\'s Avatar', 'Reverend Insanity',
  'Soul Land', 'Dragon Ball', 'One Piece', 'Attack on Titan', 'Demon Slayer',
  'My Hero Academia', 'Tokyo Ghoul', 'Sword Art Online', 'Re:Zero', 'Overlord',
  'The Wrong Way to the Enemy', 'The Legendary Master of the Hidden Sect',
  'Dragon Emperor', 'Heavenly Jewel Change', 'Tales of Demons and Gods',
]

const AUTHORS = [
  'Zhang Wei', 'Li Ming', 'Wang Feng', 'Liu Chen', 'Chen Ping',
  'Zhao Min', 'Yang Jun', 'Huang Yue', 'Zhou Tao', 'Wu Hao',
  'Xu Jing', 'Sun Lei', 'Ma Chao', 'Zhu Hua', 'Hu Bin',
]

const COVER_COLORS = [
  'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
  'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
  'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
  'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)',
  'linear-gradient(135deg, #fa709a 0%, #fee140 100%)',
  'linear-gradient(135deg, #a8edea 0%, #fed6e3 100%)',
  'linear-gradient(135deg, #d299c2 0%, #fef9d7 100%)',
  'linear-gradient(135deg, #89f7fe 0%, #66a6ff 100%)',
  'linear-gradient(135deg, #96fbc4 0%, #f9f586 100%)',
  'linear-gradient(135deg, #cd9cf2 0%, #f6f3ff 100%)',
]

const COVER_EMOJIS = [
  '📚', '📖', '✨', '🔥', '⚔️', '🧙', '🌟', '💫', '🎮', '🏆',
  '⚡', '🌙', '☀️', '🌊', '🏔️', '🌸', '🍃', '🎯', '💎', '🎭',
]

const INTROS = [
  'In a world where power determines everything, a young mechanic awakens to a legendary system.',
  'He was the supreme magus, feared by all, until he was reborn in a weak body.',
  'The Great Ruler governs all realms, but at what cost? A journey to find the truth.',
  'Battle through the heavens, defy the odds, and carve your name in the stars.',
  'When stellar energy meets human will, transformation becomes possible.',
]

function makeChapterTitle (index) {
  const templates = [
    `Chapter ${index}: The Beginning`,
    `Chapter ${index}: Unexpected Turn`,
    `Chapter ${index}: Hidden Truth`,
    `Chapter ${index}: New Discovery`,
    `Chapter ${index}: Rising Power`,
  ]
  return templates[index % templates.length]
}

function generateChapters (count) {
  return Array.from({ length: count }, (_, i) => ({
    id: `ch-${Date.now()}-${i}`,
    title: makeChapterTitle(i + 1),
    content: `Chapter ${i + 1} content goes here. This is a sample chapter with some story text.`.repeat(3),
    updatedAt: Date.now() - (count - i) * 86_400_000,
  }))
}

export function generateBookLibrary () {
  const genres = getAvailableGenres()
  const bookCount = randomInt(12, 18, sessionRng)
  const shuffledTitles = shuffleByRng([...BOOK_TITLES], sessionRng)
  const shuffledAuthors = shuffleByRng([...AUTHORS], sessionRng)

  return Array.from({ length: bookCount }, (_, i) => {
    const genre = pickByRng(genres, sessionRng)
    const title = shuffledTitles[i % shuffledTitles.length]
    const author = shuffledAuthors[i % shuffledAuthors.length]
    const isCompleted = sessionRng() > 0.6
    const chapterCount = isCompleted ? randomInt(150, 300, sessionRng) : randomInt(20, 80, sessionRng)
    const totalWords = chapterCount * randomInt(2000, 5000, sessionRng)
    const followers = randomInt(1000, 50_000, sessionRng)
    const rating = randomFloat(7.5, 9.8, sessionRng, 1)

    return {
      id: `book-${Date.now()}-${i}`,
      title: `${title} ${i > BOOK_TITLES.length - 1 ? Math.floor(i / BOOK_TITLES.length) + 1 : ''}`.trim(),
      author,
      cover: pickByRng(COVER_COLORS, sessionRng),
      coverEmoji: pickByRng(COVER_EMOJIS, sessionRng),
      genre,
      intro: pickByRng(INTROS, sessionRng),
      totalWords,
      totalWordsLabel: totalWords > 10_000 ? `${(totalWords / 10_000).toFixed(1)}k words` : `${totalWords} words`,
      rating,
      followers,
      isCompleted,
      statusLabel: isCompleted ? 'Completed' : 'Ongoing',
      chapters: generateChapters(chapterCount),
      tags: [genre, pickByRng(['Popular', 'Trending', 'New', 'Hot'], sessionRng)],
      lastUpdated: new Date(Date.now() - randomInt(0, 7, sessionRng) * 86_400_000).toISOString().split('T')[0],
    }
  })
}
