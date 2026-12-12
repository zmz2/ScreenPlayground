import { createSessionRng, pickByRng, randomInt } from '@/shared/utils/sessionRandom'

const STORAGE_KEY = 'flavor-zen-local-v1'

const seedState = {
  ingredients: [
    {
      id: 'tomato',
      name: 'Tomato',
      amount: 66,
      color: '#9ab5d6',
    },
    {
      id: 'egg',
      name: 'Egg',
      amount: 58,
      color: '#d7ab83',
    },
    {
      id: 'onion',
      name: 'Onion',
      amount: 40,
      color: '#9ec8b2',
    },
    {
      id: 'garlic',
      name: 'Garlic',
      amount: 22,
      color: '#c7b3a0',
    },
    {
      id: 'olive-oil',
      name: 'Olive Oil',
      amount: 36,
      color: '#8ebccc',
    },
    {
      id: 'salt',
      name: 'Salt',
      amount: 10,
      color: '#b8c8df',
    },
  ],
  recipeTemplates: {
    chinese: {
      id: 'chinese',
      name: 'Chinese',
      timerMinutes: 35,
      ingredients: [
        { id: 'tomato', name: 'Tomato', amount: 70, color: '#9ab5d6' },
        { id: 'egg', name: 'Egg', amount: 78, color: '#d7ab83' },
        { id: 'onion', name: 'Onion', amount: 46, color: '#9ec8b2' },
        { id: 'garlic', name: 'Garlic', amount: 26, color: '#c7b3a0' },
        { id: 'olive-oil', name: 'Olive Oil', amount: 28, color: '#8ebccc' },
        { id: 'salt', name: 'Salt', amount: 12, color: '#b8c8df' },
      ],
    },
    western: {
      id: 'western',
      name: 'Western',
      timerMinutes: 45,
      ingredients: [
        { id: 'tomato', name: 'Tomato', amount: 55, color: '#9ab5d6' },
        { id: 'egg', name: 'Egg', amount: 34, color: '#d7ab83' },
        { id: 'onion', name: 'Onion', amount: 50, color: '#9ec8b2' },
        { id: 'garlic', name: 'Garlic', amount: 24, color: '#c7b3a0' },
        { id: 'olive-oil', name: 'Olive Oil', amount: 62, color: '#8ebccc' },
        { id: 'salt', name: 'Salt', amount: 9, color: '#b8c8df' },
      ],
    },
    dessert: {
      id: 'dessert',
      name: 'Dessert',
      timerMinutes: 30,
      ingredients: [
        { id: 'tomato', name: 'Tomato', amount: 8, color: '#9ab5d6' },
        { id: 'egg', name: 'Egg', amount: 62, color: '#d7ab83' },
        { id: 'onion', name: 'Onion', amount: 5, color: '#9ec8b2' },
        { id: 'garlic', name: 'Garlic', amount: 0, color: '#c7b3a0' },
        { id: 'olive-oil', name: 'Olive Oil', amount: 24, color: '#8ebccc' },
        { id: 'salt', name: 'Salt', amount: 4, color: '#b8c8df' },
      ],
    },
  },
  activeRecipe: 'chinese',
  savedRecipes: [
    {
      id: 'recipe-scrambled-tomato',
      name: 'Tomato Scrambled Eggs',
      timerMinutes: 28,
      ingredients: [
        { id: 'tomato', name: 'Tomato', amount: 72, color: '#9ab5d6' },
        { id: 'egg', name: 'Egg', amount: 76, color: '#d7ab83' },
        { id: 'onion', name: 'Onion', amount: 26, color: '#9ec8b2' },
        { id: 'garlic', name: 'Garlic', amount: 18, color: '#c7b3a0' },
        { id: 'olive-oil', name: 'Olive Oil', amount: 24, color: '#8ebccc' },
        { id: 'salt', name: 'Salt', amount: 12, color: '#b8c8df' },
      ],
      createdAt: '2026-03-01T09:00:00.000Z',
    },
    {
      id: 'recipe-garlic-cream',
      name: 'Garlic Cream Pasta',
      timerMinutes: 32,
      ingredients: [
        { id: 'tomato', name: 'Tomato', amount: 24, color: '#9ab5d6' },
        { id: 'egg', name: 'Egg', amount: 42, color: '#d7ab83' },
        { id: 'onion', name: 'Onion', amount: 38, color: '#9ec8b2' },
        { id: 'garlic', name: 'Garlic', amount: 56, color: '#c7b3a0' },
        { id: 'olive-oil', name: 'Olive Oil', amount: 68, color: '#8ebccc' },
        { id: 'salt', name: 'Salt', amount: 8, color: '#b8c8df' },
      ],
      createdAt: '2026-03-02T10:30:00.000Z',
    },
    {
      id: 'recipe-basil-veggie',
      name: 'Basil Veggie Platter',
      timerMinutes: 18,
      ingredients: [
        { id: 'tomato', name: 'Tomato', amount: 78, color: '#9ab5d6' },
        { id: 'egg', name: 'Egg', amount: 12, color: '#d7ab83' },
        { id: 'onion', name: 'Onion', amount: 62, color: '#9ec8b2' },
        { id: 'garlic', name: 'Garlic', amount: 8, color: '#c7b3a0' },
        { id: 'olive-oil', name: 'Olive Oil', amount: 34, color: '#8ebccc' },
        { id: 'salt', name: 'Salt', amount: 6, color: '#b8c8df' },
      ],
      createdAt: '2026-03-03T08:15:00.000Z',
    },
  ],
  timer: {
    minutes: 35,
    remainingSeconds: 35 * 60,
    running: false,
    lastStartedAt: '',
  },
}

function wait (ms = 120) {
  return new Promise(resolve => setTimeout(resolve, ms))
}

function clone (value) {
  if (typeof structuredClone === 'function') {
    return structuredClone(value)
  }
  if (Array.isArray(value)) {
    return value.map(item => clone(item))
  }
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, clone(item)]))
  }
  return value
}

const recipeNamePool = ['Tomato Egg Late Night Version', 'Garlic Cream Pan', 'Caramel Pudding Plan', 'Basil Veggie Platter']
const sessionRng = createSessionRng()
let cachedInitialState = null

function jitterAmount (amount = 0, min = 0, max = 100, delta = 12) {
  return Math.max(min, Math.min(max, Number(amount || 0) + randomInt(-delta, delta, sessionRng)))
}

function shiftIso (daysAgo = 0, hour = 9) {
  const date = new Date()
  date.setHours(hour, randomInt(0, 55, sessionRng), 0, 0)
  date.setDate(date.getDate() - daysAgo)
  return date.toISOString()
}

export function buildInitialState () {
  const state = clone(seedState)
  const activeRecipe = pickByRng(['chinese', 'western', 'dessert'], sessionRng) || 'chinese'

  state.ingredients = state.ingredients.map(item => ({
    ...item,
    amount: jitterAmount(item.amount, 0, 100, 18),
  }))

  for (const [index, recipe] of Object.values(state.recipeTemplates).entries()) {
    recipe.timerMinutes = Math.max(10, recipe.timerMinutes + randomInt(-8, 12, sessionRng))
    recipe.ingredients = recipe.ingredients.map(item => ({
      ...item,
      amount: jitterAmount(item.amount, 0, 100, index === 2 ? 10 : 16),
    }))
  }

  const savedRecipeCount = randomInt(1, 3, sessionRng)
  state.savedRecipes = Array.from({ length: savedRecipeCount }, (_, index) => {
    const templateKey = pickByRng(['chinese', 'western', 'dessert'], sessionRng) || 'chinese'
    const template = state.recipeTemplates[templateKey]
    return {
      id: `recipe-${Date.now()}-${index + 1}-${randomInt(100, 999, sessionRng)}`,
      name: pickByRng(recipeNamePool, sessionRng) || `Temporary Recipe ${index + 1}`,
      timerMinutes: Math.max(10, template.timerMinutes + randomInt(-6, 10, sessionRng)),
      ingredients: template.ingredients.map(item => ({
        ...item,
        amount: jitterAmount(item.amount, 0, 100, 8),
      })),
      createdAt: shiftIso(index + 1, 8 + index),
    }
  })

  state.activeRecipe = activeRecipe
  state.timer.minutes = state.recipeTemplates[activeRecipe]?.timerMinutes || state.timer.minutes
  state.timer.remainingSeconds = state.timer.minutes * 60
  state.timer.lastStartedAt = ''
  return state
}

function getInitialState () {
  if (!cachedInitialState) {
    cachedInitialState = buildInitialState()
  }
  return clone(cachedInitialState)
}

function readStorage () {
  if (typeof window === 'undefined' || !window.localStorage) {
    return null
  }

  const raw = window.localStorage.getItem(STORAGE_KEY)
  if (!raw) {
    return null
  }

  try {
    return JSON.parse(raw)
  } catch {
    return null
  }
}

function writeStorage (value) {
  if (typeof window === 'undefined' || !window.localStorage) {
    return
  }
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(value))
}

export async function fetchAcousticZenState () {
  await wait(140)
  const local = readStorage()
  if (local) {
    return clone(local)
  }

  const seeded = getInitialState()
  writeStorage(seeded)
  return seeded
}

export async function persistAcousticZenState (state) {
  await wait(80)
  const safeState = clone(state)
  writeStorage(safeState)
  return {
    ok: true,
    updatedAt: new Date().toISOString(),
  }
}
