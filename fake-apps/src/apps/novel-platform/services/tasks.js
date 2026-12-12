import { faker } from '@faker-js/faker'
import { createSessionRng, randomInt, pickByRng, shuffleByRng } from '@/shared/utils/sessionRandom'


const sessionRng = createSessionRng()
function pick (list) {
  return pickByRng(list, sessionRng)
}

const genres = ['Fantasy', 'Romance', 'Sci-Fi', 'Mystery', 'Adventure', 'History']
const fontSizes = ['small', 'medium', 'large', 'xlarge']

export const novelPlatformTasks = [
  {
    id: 'novel_browse_bookstore',
    app: 'novel-platform',
    difficulty: 'easy',
    generateParams: () => ({}),
    renderDescription: () => 'Open the bookstore and browse the available novels.',
    rewardRules: [
      {
        id: 'view_bookstore',
        trigger: 'event',
        event_name: 'apps:novel-platform:view_bookstore',
        once: true,
        compute: () => 1,
      },
    ],
  },
  {
    id: 'novel_add_to_bookshelf',
    app: 'novel-platform',
    difficulty: 'easy',
    generateParams: () => ({}),
    renderDescription: () => 'Find a novel you like and add it to your bookshelf.',
    rewardRules: [
      {
        id: 'add_to_bookshelf',
        trigger: 'event',
        event_name: 'apps:novel-platform:add_to_bookshelf',
        once: true,
        compute: () => 1,
      },
    ],
  },
  {
    id: 'novel_search_book',
    app: 'novel-platform',
    difficulty: 'easy',
    generateParams: () => ({ keyword: faker.word.noun() }),
    renderDescription: ({ keyword }) => `Search for novels with "${keyword}" in the title or author name.`,
    rewardRules: [
      {
        id: 'search_book',
        trigger: 'event',
        event_name: 'apps:novel-platform:search_book',
        once: true,
        compute: () => 1,
      },
    ],
  },
  {
    id: 'novel_read_chapter',
    app: 'novel-platform',
    difficulty: 'medium`,
    generateParams: () => ({ fontSize: pick(fontSizes) }),
    renderDescription: ({ fontSize }) => `Open a novel, read at least one chapter, and adjust the font size to ${fontSize}.`,
    rewardRules: [
      {
        id: 'open_reader',
        trigger: 'event',
        event_name: 'apps:novel-platform:open_reader',
        once: true,
        compute: () => 0.5,
      },
      {
        id: 'set_chapter',
        trigger: 'event',
        event_name: 'apps:novel-platform:set_chapter',
        once: true,
        compute: () => 0.5,
      },
      {
        id: 'set_font_size',
        trigger: 'event',
        event_name: 'apps:novel-platform:set_font_size',
        once: true,
        compute: () => 0.5,
      },
    ],
  },
  {
    id: 'novel_filter_and_sort',
    app: 'novel-platform',
    difficulty: 'medium',
    generateParams: () => ({ genre: pick(genres), sortBy: pick(['hot', 'rating', 'words']) }),
    renderDescription: ({ genre, sortBy }) => `Filter novels by "${genre}" genre and sort by ${sortBy}.`,
    rewardRules: [
      {
        id: 'filter_genre',
        trigger: 'event',
        event_name: 'apps:novel-platform:filter_genre',
        once: true,
        compute: () => 0.8,
      },
      {
        id: 'sort_books',
        trigger: 'event',
        event_name: 'apps:novel-platform:sort_books',
        once: true,
        compute: ({ params, event }) => (event.payload?.sortBy === params.sortBy ? 1.2 : 0.3),
      },
    ],
  },
  {
    id: 'novel_write_review',
    app: 'novel-platform',
    difficulty: 'medium`,
    generateParams: () => ({ rating: faker.number.int({ min: 3, max: 5 }) }),
    renderDescription: ({ rating }) => `Write a review for a novel with a rating of ${rating} stars.`,
    rewardRules: [
      {
        id: 'add_review',
        trigger: 'event',
        event_name: 'apps:novel-platform:add_review',
        once: true,
        compute: () => 1.5,
      },
    ],
  },
  {
    id: 'novel_add_note',
    app: 'novel-platform',
    difficulty: 'medium',
    generateParams: () => ({}),
    renderDescription: () => 'While reading a novel, add a reading note for a chapter.',
    rewardRules: [
      {
        id: 'add_note',
        trigger: 'event',
        event_name: 'apps:novel-platform:add_note',
        once: true,
        compute: () => 1.5,
      },
    ],
  },
  {
    id: 'novel_create_work',
    app: 'novel-platform',
    difficulty: 'hard',
    generateParams: () => ({ chapterCount: faker.number.int({ min: 2, max: 4 }) }),
    renderDescription: ({ chapterCount }) => `Create a new original novel, write at least ${chapterCount} chapters, and save your work.`,
    rewardRules: [
      {
        id: 'create_work',
        trigger: 'event',
        event_name: 'apps:novel-platform:create_work',
        once: true,
        compute: () => 0.5,
      },
      {
        id: 'add_chapter',
        trigger: 'event',
        event_name: 'apps:novel-platform:add_chapter',
        compute: ({ params, state }) => {
          state.chapters = (state.chapters || 0) + 1
          return state.chapters <= params.chapterCount ? 0.6 : 0.2
        },
      },
    ],
  },
  {
    id: 'novel_reading_session',
    app: 'novel-platform',
    difficulty: 'hard',
    generateParams: () => ({ chaptersToRead: faker.number.int({ min: 3, max: 5 }) }),
    renderDescription: ({ chaptersToRead }) => `Read through at least ${chaptersToRead} consecutive chapters of a novel, navigating between chapters and adjusting reading settings.`,
    rewardRules: [
      {
        id: 'next_chapter',
        trigger: 'event',
        event_name: 'apps:novel-platform:next_chapter',
        compute: ({ params, state }) => {
          state.nextCh = (state.nextCh || 0) + 1
          return state.nextCh < params.chaptersToRead ? 0.5 : 0.2
        },
      },
      {
        id: 'toggle_night_mode',
        trigger: 'event',
        event_name: 'apps:novel-platform:toggle_night_mode',
        once: true,
        compute: () => 0.5,
      },
      {
        id: 'record_history',
        trigger: 'event',
        event_name: 'apps:novel-platform:record_history',
        once: true,
        compute: () => 1,
      },
    ],
  },
  {
    id: 'novel_full_creation',
    app: 'novel-platform',
    difficulty: 'hard',
    generateParams: () => ({}),
    renderDescription: () => 'Create a new novel, add chapters, change its status to completed, and write a review for another novel.',
    rewardRules: [
      {
        id: 'full_create_work',
        trigger: 'event',
        event_name: 'apps:novel-platform:create_work',
        once: true,
        compute: () => 0.4,
      },
      {
        id: 'full_toggle_status',
        trigger: 'event',
        event_name: 'apps:novel-platform:toggle_work_status',
        once: true,
        compute: () => 0.8,
      },
      {
        id: 'full_add_review',
        trigger: 'event',
        event_name: 'apps:novel-platform:add_review',
        once: true,
        compute: () => 1.5,
      },
    ],
  },
]

export function registerNovelPlatformTasks (RLController) {
  RLController.registerTemplates('novel-platform', novelPlatformTasks)
}
