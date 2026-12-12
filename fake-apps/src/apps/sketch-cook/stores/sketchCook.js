import { defineStore } from 'pinia'
import {
  buildImportedOcrRecipe,
  fetchSketchCookSession,
  resetSketchCookMockSession,
  restoreSketchCookMockSession,
} from '@/apps/sketch-cook/services/mockApi'
import { registerSketchCookTasks } from '@/apps/sketch-cook/services/tasks'
import { eventBus, RLController } from '@/shared/controller'
import { createSessionRng, pickByRng, randomInt, shuffleByRng } from '@/shared/utils/sessionRandom'

const sessionRng = createSessionRng()
registerSketchCookTasks(RLController)

const paneOptions = new Set(['home', 'cook', 'grocery', 'history'])
const browserStateKey = 'fakeapps:sketch-cook:session'

function clone (value) {
  return JSON.parse(JSON.stringify(value ?? null))
}

function makeId (prefix = 'sketch-cook') {
  return `${prefix}-${Date.now()}-${randomInt(0, 0xFF_FF_FF, sessionRng).toString(16).slice(2, 8)}`
}

function readBrowserState () {
  if (typeof window === 'undefined') {
    return null
  }
  try {
    return JSON.parse(window.sessionStorage.getItem(browserStateKey) || 'null')
  } catch {
    return null
  }
}

function clearBrowserState () {
  if (typeof window === 'undefined') {
    return
  }
  try {
    window.sessionStorage.removeItem(browserStateKey)
  } catch {
    // Ignore storage cleanup failures.
  }
}

function nowText (ts = Date.now()) {
  return new Date(ts).toLocaleString('zh-CN', { hour12: false })
}

function toText (value, fallback = '') {
  const text = String(value || '').trim()
  return text || fallback
}

function toNumber (value, fallback = 0) {
  const num = Number(value)
  return Number.isFinite(num) ? num : fallback
}

function round (value, digits = 1) {
  const factor = 10 ** digits
  return Math.round(Number(value || 0) * factor) / factor
}

function createBaseState () {
  return {
    sessionActive: false,
    loading: false,
    error: '',
    sessionMeta: {
      sessionTag: '',
      themeLabel: '',
      openedAt: '',
      deskNote: '',
      pantryTip: '',
      accent: '#8d4f3f',
      featuredRecipeId: '',
      nextSuggestion: '',
    },
    currentPane: 'home',
    recipes: [],
    selectedRecipeIds: [],
    mealPlan: [],
    groceryList: [],
    inspirationBoard: [],
    reviews: [],
    activeRecipeId: '',
    activeStepIndex: 0,
    actionHistory: [],
    activityFeed: [],
    lastActionText: '',
    restoredCount: 0,
    binderViewCount: 0,
    cookViewCount: 0,
    groceryViewCount: 0,
    historyViewCount: 0,
    addRecipeCount: 0,
    ocrImportCount: 0,
    favoriteToggleCount: 0,
    openCookModeCount: 0,
    nextStepCount: 0,
    servingScaleCount: 0,
    generateGroceryCount: 0,
    groceryToggleCount: 0,
    customGroceryAddCount: 0,
    completeCookCount: 0,
    rebuildKitchenCount: 0,
  }
}

function normalizeIngredient (input = {}, index = 0, recipeId = '') {
  const amount = round(Math.max(0, toNumber(input.amount, input.baseAmount || 0)), 1)
  const baseAmount = round(Math.max(0, toNumber(input.baseAmount, amount)), 1)
  return {
    id: toText(input.id, `${recipeId || 'ing'}-${index + 1}`),
    name: toText(input.name, `Ingredient ${index + 1}`),
    amount,
    baseAmount,
    unit: toText(input.unit, ''),
    category: toText(input.category, 'Other'),
  }
}

function normalizeStep (input = {}, index = 0, recipeId = '') {
  return {
    id: toText(input.id, `${recipeId || 'step'}-${index + 1}`),
    title: toText(input.title, `Step ${index + 1}`),
    body: toText(input.body, 'Add current step description.'),
    durationMin: Math.max(1, Math.round(toNumber(input.durationMin, 3))),
    tip: toText(input.tip, 'Leave some space by the pan to observe.'),
    order: Math.max(1, Math.round(toNumber(input.order, index + 1))),
  }
}

function normalizeRecipe (input = {}, index = 0) {
  const recipeId = toText(input.id, `recipe-${index + 1}`)
  const servings = Math.max(1, Math.round(toNumber(input.servings, 2)))
  const baseServings = Math.max(1, Math.round(toNumber(input.baseServings, servings)))
  const ingredients = Array.isArray(input.ingredients)
    ? input.ingredients.map((item, ingredientIndex) => normalizeIngredient(item, ingredientIndex, recipeId))
    : []
  const steps = Array.isArray(input.steps)
    ? input.steps.map((item, stepIndex) => normalizeStep(item, stepIndex, recipeId))
    : []

  return {
    id: recipeId,
    title: toText(input.title, `Untitled Recipe ${index + 1}`),
    subtitle: toText(input.subtitle, 'Add a reminder for yourself to reference when recreating.'),
    cuisine: toText(input.cuisine, 'Home Cooking'),
    mealSlot: toText(input.mealSlot, 'Dinner'),
    difficulty: toText(input.difficulty, 'Easy'),
    minutes: Math.max(8, Math.round(toNumber(input.minutes, 20))),
    servings,
    baseServings,
    favoriteLevel: Math.max(0, Math.min(3, Math.round(toNumber(input.favoriteLevel, 0)))),
    tags: Array.isArray(input.tags) ? input.tags.map(tag => toText(tag)).filter(Boolean).slice(0, 6) : [],
    fromOcr: Boolean(input.fromOcr),
    ingredients,
    steps: steps.length > 0 ? steps : [normalizeStep({}, 0, recipeId)],
    note: toText(input.note),
    originLabel: toText(input.originLabel, 'Journal Organization'),
    inspirationText: toText(input.inspirationText, 'From a note or a meal memory, organize it into a reproducible recipe.'),
    boardColor: toText(input.boardColor, '#f3dccb'),
    accentColor: toText(input.accentColor, '#8d4f3f'),
    coverMark: toText(input.coverMark, 'NOTE'),
    reviewSummary: toText(input.reviewSummary, 'No review yet. You can generate one after completing this cooking session.'),
    lastCookedLabel: toText(input.lastCookedLabel, 'Not recreated yet'),
    createdAt: toText(input.createdAt, new Date().toISOString()),
  }
}

function normalizePlan (input = {}, recipes = [], index = 0) {
  const recipeId = toText(input.recipeId, recipes[index]?.id || recipes[0]?.id || '')
  const recipe = recipes.find(item => item.id === recipeId)
  return {
    id: toText(input.id, `plan-${index + 1}`),
    recipeId,
    recipeTitle: toText(input.recipeTitle, recipe?.title || 'Untitled Recipe'),
    mealLabel: toText(input.mealLabel, `Plan ${index + 1}`),
    dayLabel: toText(input.dayLabel, 'This Week'),
    servings: Math.max(1, Math.round(toNumber(input.servings, recipe?.servings || 2))),
    status: toText(input.status, 'planned'),
  }
}

function normalizeGrocery (input = {}, index = 0) {
  return {
    id: toText(input.id, `grocery-${index + 1}`),
    kind: toText(input.kind, 'auto'),
    category: toText(input.category, 'Other'),
    name: toText(input.name, `Pending Ingredient ${index + 1}`),
    amount: round(Math.max(0, toNumber(input.amount, 0)), 1),
    unit: toText(input.unit, ''),
    checked: Boolean(input.checked),
    sources: Array.isArray(input.sources) ? input.sources.map(item => toText(item)).filter(Boolean) : [],
    sourceTitles: Array.isArray(input.sourceTitles) ? input.sourceTitles.map(item => toText(item)).filter(Boolean) : [],
  }
}

function normalizeReview (input = {}, index = 0) {
  return {
    id: toText(input.id, `review-${index + 1}`),
    recipeId: toText(input.recipeId, ''),
    recipeTitle: toText(input.recipeTitle, 'Untitled Recipe'),
    rating: Math.max(1, Math.min(5, Math.round(toNumber(input.rating, 4)))),
    resultNote: toText(input.resultNote, 'This session went smoothly. Suggest keeping current step order.'),
    adjustment: toText(input.adjustment, 'Next time you can prepare ingredients earlier.'),
    createdAt: toText(input.createdAt, new Date().toISOString()),
  }
}

function normalizePin (input = {}, index = 0) {
  return {
    id: toText(input.id, `pin-${index + 1}`),
    title: toText(input.title, `Inspiration Note ${index + 1}`),
    caption: toText(input.caption, 'Save visual and flavor ideas here. It will be easier to get started next time.'),
    linkedRecipeId: toText(input.linkedRecipeId, ''),
    palette: toText(input.palette, '#f3dccb'),
    stamp: toText(input.stamp, 'Pin'),
  }
}

function normalizeSessionPayload (payload = {}) {
  const recipes = Array.isArray(payload.recipes)
    ? payload.recipes.map((item, index) => normalizeRecipe(item, index))
    : []

  const mealPlan = Array.isArray(payload.mealPlan)
    ? payload.mealPlan.map((item, index) => normalizePlan(item, recipes, index))
    : []

  return {
    sessionMeta: {
      ...createBaseState().sessionMeta,
      ...payload.sessionMeta,
    },
    recipes,
    selectedRecipeIds: Array.isArray(payload.selectedRecipeIds)
      ? payload.selectedRecipeIds.map(item => toText(item)).filter(Boolean)
      : [],
    mealPlan,
    groceryList: Array.isArray(payload.groceryList)
      ? payload.groceryList.map((item, index) => normalizeGrocery(item, index))
      : [],
    inspirationBoard: Array.isArray(payload.inspirationBoard)
      ? payload.inspirationBoard.map((item, index) => normalizePin(item, index))
      : [],
    reviews: Array.isArray(payload.reviews)
      ? payload.reviews.map((item, index) => normalizeReview(item, index))
      : [],
  }
}

function routeForStore (store, pane = '') {
  const target = paneOptions.has(pane) ? pane : store.currentPane
  if (target === 'cook' && store.activeRecipeId) {
    return `/apps/sketch-cook/cook/${store.activeRecipeId}`
  }
  if (target === 'grocery') {
    return '/apps/sketch-cook/grocery'
  }
  if (target === 'history') {
    return '/apps/sketch-cook/history'
  }
  return '/apps/sketch-cook'
}

function datasetFromStore (store) {
  return clone({
    sessionMeta: store.sessionMeta,
    recipes: store.recipes,
    selectedRecipeIds: store.selectedRecipeIds,
    mealPlan: store.mealPlan,
    groceryList: store.groceryList,
    inspirationBoard: store.inspirationBoard,
    reviews: store.reviews,
  })
}

function writeBrowserState (store) {
  if (typeof window === 'undefined') {
    return
  }
  try {
    window.sessionStorage.setItem(browserStateKey, JSON.stringify(serializeBrowserState(store)))
  } catch {
    // Ignore persistence failures in constrained environments.
  }
}

function syncMockSession (store) {
  restoreSketchCookMockSession(datasetFromStore(store))
  writeBrowserState(store)
}

function pushActivity (store, text, tone = 'info') {
  store.activityFeed = [
    {
      id: makeId('sketch-feed'),
      time: nowText(),
      tone,
      text,
    },
    ...(store.activityFeed || []),
  ].slice(0, 18)
}

function summarizeSnapshot (store = {}) {
  const recipe = (store.recipes || []).find(item => item.id === store.activeRecipeId)
    || (store.recipes || []).find(item => (store.selectedRecipeIds || []).includes(item.id))
    || (store.recipes || [])[0]
    || null

  return {
    sessionTag: store.sessionMeta?.sessionTag || 'Untitled Menu',
    recipeTitle: recipe?.title || 'No recipe selected',
    servings: Number(recipe?.servings || 0),
    selectedCount: Number(store.selectedRecipeIds?.length || 0),
    groceryCount: Number(store.groceryList?.length || 0),
    reviewCount: Number(store.reviews?.length || 0),
    mealPlanCount: Number(store.mealPlan?.length || 0),
  }
}

function serializeSnapshot (store) {
  return clone({
    sessionActive: store.sessionActive,
    sessionMeta: store.sessionMeta,
    currentPane: store.currentPane,
    recipes: store.recipes,
    selectedRecipeIds: store.selectedRecipeIds,
    mealPlan: store.mealPlan,
    groceryList: store.groceryList,
    inspirationBoard: store.inspirationBoard,
    reviews: store.reviews,
    activeRecipeId: store.activeRecipeId,
    activeStepIndex: store.activeStepIndex,
    activityFeed: store.activityFeed,
    lastActionText: store.lastActionText,
    restoredCount: store.restoredCount,
    binderViewCount: store.binderViewCount,
    cookViewCount: store.cookViewCount,
    groceryViewCount: store.groceryViewCount,
    historyViewCount: store.historyViewCount,
    addRecipeCount: store.addRecipeCount,
    ocrImportCount: store.ocrImportCount,
    favoriteToggleCount: store.favoriteToggleCount,
    openCookModeCount: store.openCookModeCount,
    nextStepCount: store.nextStepCount,
    servingScaleCount: store.servingScaleCount,
    generateGroceryCount: store.generateGroceryCount,
    groceryToggleCount: store.groceryToggleCount,
    customGroceryAddCount: store.customGroceryAddCount,
    completeCookCount: store.completeCookCount,
    rebuildKitchenCount: store.rebuildKitchenCount,
    dataset: datasetFromStore(store),
  })
}

function serializeBrowserState (store) {
  return clone({
    ...serializeSnapshot(store),
    actionHistory: store.actionHistory,
  })
}

function restoreSnapshot (store, snapshot = {}) {
  const source = clone(snapshot) || {}
  if (source.dataset) {
    restoreSketchCookMockSession(source.dataset)
  }
  store.sessionActive = Boolean(source.sessionActive)
  store.sessionMeta = { ...createBaseState().sessionMeta, ...source.sessionMeta }
  store.currentPane = paneOptions.has(source.currentPane) ? source.currentPane : 'home'
  store.recipes = Array.isArray(source.recipes) ? source.recipes.map((item, index) => normalizeRecipe(item, index)) : []
  store.selectedRecipeIds = Array.isArray(source.selectedRecipeIds) ? source.selectedRecipeIds.map(item => toText(item)).filter(Boolean) : []
  store.mealPlan = Array.isArray(source.mealPlan) ? source.mealPlan.map((item, index) => normalizePlan(item, store.recipes, index)) : []
  store.groceryList = Array.isArray(source.groceryList) ? source.groceryList.map((item, index) => normalizeGrocery(item, index)) : []
  store.inspirationBoard = Array.isArray(source.inspirationBoard) ? source.inspirationBoard.map((item, index) => normalizePin(item, index)) : []
  store.reviews = Array.isArray(source.reviews) ? source.reviews.map((item, index) => normalizeReview(item, index)) : []
  store.activeRecipeId = toText(source.activeRecipeId, store.recipes[0]?.id || '')
  store.activeStepIndex = Math.max(0, Math.round(toNumber(source.activeStepIndex, 0)))
  if (Array.isArray(source.actionHistory)) {
    store.actionHistory = source.actionHistory.map(item => clone(item))
  }
  store.activityFeed = Array.isArray(source.activityFeed) ? source.activityFeed.map(item => clone(item)) : []
  store.lastActionText = toText(source.lastActionText)
  store.restoredCount = Math.max(0, Math.round(toNumber(source.restoredCount, 0)))
  store.binderViewCount = Math.max(0, Math.round(toNumber(source.binderViewCount, 0)))
  store.cookViewCount = Math.max(0, Math.round(toNumber(source.cookViewCount, 0)))
  store.groceryViewCount = Math.max(0, Math.round(toNumber(source.groceryViewCount, 0)))
  store.historyViewCount = Math.max(0, Math.round(toNumber(source.historyViewCount, 0)))
  store.addRecipeCount = Math.max(0, Math.round(toNumber(source.addRecipeCount, 0)))
  store.ocrImportCount = Math.max(0, Math.round(toNumber(source.ocrImportCount, 0)))
  store.favoriteToggleCount = Math.max(0, Math.round(toNumber(source.favoriteToggleCount, 0)))
  store.openCookModeCount = Math.max(0, Math.round(toNumber(source.openCookModeCount, 0)))
  store.nextStepCount = Math.max(0, Math.round(toNumber(source.nextStepCount, 0)))
  store.servingScaleCount = Math.max(0, Math.round(toNumber(source.servingScaleCount, 0)))
  store.generateGroceryCount = Math.max(0, Math.round(toNumber(source.generateGroceryCount, 0)))
  store.groceryToggleCount = Math.max(0, Math.round(toNumber(source.groceryToggleCount, 0)))
  store.customGroceryAddCount = Math.max(0, Math.round(toNumber(source.customGroceryAddCount, 0)))
  store.completeCookCount = Math.max(0, Math.round(toNumber(source.completeCookCount, 0)))
  store.rebuildKitchenCount = Math.max(0, Math.round(toNumber(source.rebuildKitchenCount, 0)))
  syncMockSession(store)
}

function recordHistory (store, { reason = '', title = '', detail = '', pane = '', route = '' } = {}) {
  const entry = {
    id: makeId('sketch-history'),
    reason,
    title,
    detail,
    pane: paneOptions.has(pane) ? pane : store.currentPane,
    route: route || routeForStore(store, pane || store.currentPane),
    createdAt: nowText(),
    summary: summarizeSnapshot(store),
    state: serializeSnapshot(store),
  }
  store.actionHistory = [entry, ...(store.actionHistory || [])].slice(0, 28)
  writeBrowserState(store)
  return entry
}

function groceryKey (item = {}) {
  return `${toText(item.category)}::${toText(item.name)}::${toText(item.unit)}`
}

function buildAutoGroceryFromRecipes (recipes = []) {
  const bucket = new Map()
  for (const recipe of recipes) {
    for (const ingredient of recipe.ingredients) {
      const key = `${ingredient.category}::${ingredient.name}::${ingredient.unit}`
      const current = bucket.get(key)
      if (current) {
        current.amount = round(current.amount + Number(ingredient.amount || 0), 1)
        current.sources = [...new Set([...current.sources, recipe.id])]
        current.sourceTitles = [...new Set([...current.sourceTitles, recipe.title])]
      } else {
        bucket.set(key, {
          id: makeId('grocery'),
          kind: 'auto',
          category: toText(ingredient.category, 'Other'),
          name: toText(ingredient.name),
          amount: round(Number(ingredient.amount || 0), 1),
          unit: toText(ingredient.unit),
          checked: false,
          sources: [recipe.id],
          sourceTitles: [recipe.title],
        })
      }
    }
  }
  return [...bucket.values()]
}

function mergeGroceryWithManual (previous = [], nextAuto = []) {
  const previousMap = new Map(previous.map(item => [groceryKey(item), item]))
  const manual = previous.filter(item => item.kind === 'manual').map(item => normalizeGrocery(item))
  const auto = nextAuto.map(item => {
    const existing = previousMap.get(groceryKey(item))
    return normalizeGrocery({
      ...item,
      id: existing?.kind === 'auto' ? existing.id : item.id,
      checked: existing?.kind === 'auto' ? Boolean(existing.checked) : false,
      kind: 'auto',
    })
  })
  return [...manual, ...auto]
}

function recipeIdsForGrocery (store) {
  const fromPlan = (store.mealPlan || []).map(item => item.recipeId)
  return [...new Set([...(store.selectedRecipeIds || []), ...fromPlan].filter(Boolean))]
}

function upsertMealPlan (store, recipe, mealLabel = 'Tonight\'s Main Dish') {
  const existing = store.mealPlan.find(item => item.recipeId === recipe.id)
  if (existing) {
    existing.mealLabel = mealLabel
    existing.recipeTitle = recipe.title
    existing.servings = recipe.servings
    existing.status = existing.status === 'cooked' ? 'cooked' : 'planned'
    return existing
  }
  const entry = normalizePlan({
    id: makeId('plan'),
    recipeId: recipe.id,
    recipeTitle: recipe.title,
    mealLabel,
    dayLabel: 'This Week',
    servings: recipe.servings,
    status: 'planned',
  }, store.recipes, store.mealPlan.length)
  store.mealPlan.unshift(entry)
  store.mealPlan = store.mealPlan.slice(0, 6)
  return entry
}

function buildManualRecipe (payload = {}) {
  const title = toText(payload.title)
  if (!title) {
    return null
  }
  const minutes = Math.max(8, Math.round(toNumber(payload.minutes, 20)))
  const servings = Math.max(1, Math.round(toNumber(payload.servings, 2)))

  const ingredientTexts = Array.isArray(payload.ingredients) ? payload.ingredients : []
  const ingredients = ingredientTexts
    .map((raw, index) => {
      const text = toText(raw)
      if (!text) {
        return null
      }
      const match = text.match(/^([^0-9.]+?)\s*([0-9.]+)?\s*([^0-9\s]*)$/)
      const name = toText(match?.[1] || text)
      const amount = Math.max(0, toNumber(match?.[2], 1))
      const unit = toText(match?.[3], 'serving')
      return normalizeIngredient({
        id: makeId('ing'),
        name,
        amount,
        baseAmount: amount,
        unit,
        category: ['Main', 'Protein', 'Vegetable', 'Condiment'][index % 4],
      }, index, title)
    })
    .filter(Boolean)

  const stepTexts = Array.isArray(payload.steps) ? payload.steps : []
  const steps = stepTexts
    .map((step, index) => {
      const body = toText(step)
      if (!body) {
        return null
      }
      return normalizeStep({
        id: makeId('step'),
        title: `Step ${index + 1}`,
        body,
        durationMin: Math.max(2, 3 + index * 2),
        tip: 'First ensure space in the pan, then decide whether to increase heat.',
        order: index + 1,
      }, index, title)
    })
    .filter(Boolean)

  const palette = [
    ['#f4dfd4', '#925341'],
    ['#dbe8da', '#55715d'],
    ['#e0e5ef', '#4d6689'],
  ][randomInt(0, 2, sessionRng)]

  return normalizeRecipe({
    id: makeId('recipe'),
    title,
    subtitle: toText(payload.subtitle, 'Manual entry to journal. Suitable for continuing to detail steps and servings.'),
    cuisine: toText(payload.cuisine, 'Manually Added'),
    mealSlot: 'Dinner',
    difficulty: 'Easy',
    minutes,
    servings,
    baseServings: servings,
    favoriteLevel: 1,
    tags: ['Manually Added', 'Journal Entry'],
    fromOcr: false,
    ingredients: ingredients.length > 0 ? ingredients : [normalizeIngredient({ name: 'Pending Ingredient', amount: 1, baseAmount: 1, unit: 'serving', category: 'Other' }, 0, title)],
    steps: steps.length > 0 ? steps : [normalizeStep({ body: 'Add cooking steps for this session.' }, 0, title)],
    note: toText(payload.note, 'After manually adding, suggest adding a review note immediately.'),
    originLabel: 'Manual Organization',
    inspirationText: 'Jot down ideas first, then refine later.',
    boardColor: palette[0],
    accentColor: palette[1],
    coverMark: 'SAVE',
    reviewSummary: 'Pending review: Suggest adding time and flavor feedback after completing.',
    lastCookedLabel: 'Not recreated yet',
    createdAt: new Date().toISOString(),
  })
}

export const useSketchCookStore = defineStore('sketch-cook-app', {
  state: () => createBaseState(),
  getters: {
    recipeCount: state => state.recipes.length,
    activeRecipe: state => state.recipes.find(item => item.id === state.activeRecipeId) || null,
    featuredRecipe: state => state.recipes.find(item => item.id === state.sessionMeta.featuredRecipeId) || state.recipes[0] || null,
    selectedRecipes (state) {
      const set = new Set(state.selectedRecipeIds)
      return state.recipes.filter(item => set.has(item.id))
    },
    activeStepText (state) {
      const recipe = state.recipes.find(item => item.id === state.activeRecipeId)
      return recipe?.steps[state.activeStepIndex]?.body || recipe?.steps[0]?.body || ''
    },
    activeStepTitle (state) {
      const recipe = state.recipes.find(item => item.id === state.activeRecipeId)
      return recipe?.steps[state.activeStepIndex]?.title || recipe?.steps[0]?.title || ''
    },
    groceryCount: state => state.groceryList.length,
    checkedGroceryCount: state => state.groceryList.filter(item => item.checked).length,
    pendingGroceryCount: state => state.groceryList.filter(item => !item.checked).length,
    reviewCount: state => state.reviews.length,
    inspirationCount: state => state.inspirationBoard.length,
    historyCount: state => state.actionHistory.length,
    mealPlanCount: state => state.mealPlan.length,
    totalFavoriteScore: state => state.recipes.reduce((sum, recipe) => sum + Number(recipe.favoriteLevel || 0), 0),
    historyPreview: state => state.actionHistory.slice(0, 4),
    groupedGrocery (state) {
      const groups = new Map()
      for (const item of state.groceryList) {
        const category = item.category || 'Other'
        if (!groups.has(category)) {
          groups.set(category, [])
        }
        groups.get(category).push(item)
      }
      return [...groups.entries()].map(([category, items]) => ({ category, items }))
    },
  },
  actions: {
    async startSession ({ force = false } = {}) {
      if (this.sessionActive && !force && this.recipes.length > 0) {
        return this.recipes
      }
      if (!force) {
        const persisted = readBrowserState()
        if (persisted?.sessionActive && Array.isArray(persisted.recipes) && persisted.recipes.length > 0) {
          Object.assign(this, createBaseState())
          restoreSnapshot(this, persisted)
          this.sessionActive = true
          writeBrowserState(this)
          return this.recipes
        }
      }
      resetSketchCookMockSession()
      clearBrowserState()
      await this.resetWorkspace()
      this.sessionActive = true
      writeBrowserState(this)
      return this.recipes
    },
    endSession () {
      this.sessionActive = false
      this.currentPane = 'home'
      eventBus.emit('apps:sketch-cook:navigate_to_recipes', { target: 'recipes' })
      clearBrowserState()
    },
    setCurrentPane (pane = 'home') {
      this.currentPane = paneOptions.has(pane) ? pane : 'home'
      eventBus.emit('apps:sketch-cook:navigate_to_shopping_lists', { target: 'shopping_lists' })
      writeBrowserState(this)
    },
    async loadSession () {
      this.loading = true
      this.error = ''
      try {
        const raw = await fetchSketchCookSession()
        const normalized = normalizeSessionPayload(raw)
        this.sessionMeta = normalized.sessionMeta
        this.recipes = normalized.recipes
        this.selectedRecipeIds = normalized.selectedRecipeIds
        this.mealPlan = normalized.mealPlan
        this.groceryList = normalized.groceryList
        this.inspirationBoard = normalized.inspirationBoard
        this.reviews = normalized.reviews
        this.activeRecipeId = this.sessionMeta.featuredRecipeId || this.recipes[0]?.id || ''
        this.activeStepIndex = 0
        this.lastActionText = `Loaded ${this.sessionMeta.themeLabel}. Current focus is "${this.featuredRecipe?.title || 'Tonight\'s Main Dish'}".`
        this.activityFeed = [
          {
            id: makeId('sketch-feed'),
            time: nowText(),
            tone: 'info',
            text: this.sessionMeta.deskNote,
          },
        ]
        syncMockSession(this)
      } catch {
        this.error = 'Recipe journal failed to load. Please try again later.'
      } finally {
        this.loading = false
      }
    },
    async resetWorkspace () {
      Object.assign(this, createBaseState())
      await this.loadSession()
      this.sessionActive = true
      writeBrowserState(this)
    },
    async rebuildKitchen () {
      this.rebuildKitchenCount += 1
      await this.startSession({ force: true })
      this.lastActionText = `Refreshed today's kitchen theme: ${this.sessionMeta.sessionTag}`
      pushActivity(this, this.lastActionText, 'success')
      writeBrowserState(this)
      eventBus.emit('apps:sketch-cook:rebuild_kitchen', {
        sessionTag: this.sessionMeta.sessionTag,
        recipeCount: this.recipeCount,
      })
    },
    markBinderViewed () {
      this.binderViewCount += 1
      this.currentPane = 'home'
      writeBrowserState(this)
      eventBus.emit('apps:sketch-cook:navigate_to_recipes', {
        target: 'recipes',
        recipeCount: this.recipeCount,
      })
      eventBus.emit('apps:sketch-cook:view_binder', {
        count: this.binderViewCount,
        recipeCount: this.recipeCount,
      })
    },
    markCookViewed (recipeId = '') {
      this.cookViewCount += 1
      this.currentPane = 'cook'
      writeBrowserState(this)
      eventBus.emit('apps:sketch-cook:view_cook_mode', {
        count: this.cookViewCount,
        recipeId,
      })
    },
    markGroceryViewed () {
      this.groceryViewCount += 1
      this.currentPane = 'grocery'
      writeBrowserState(this)
      eventBus.emit('apps:sketch-cook:view_grocery', {
        count: this.groceryViewCount,
        groceryCount: this.groceryCount,
      })
    },
    markHistoryViewed () {
      this.historyViewCount += 1
      this.currentPane = 'history'
      writeBrowserState(this)
      eventBus.emit('apps:sketch-cook:view_history', {
        count: this.historyViewCount,
        historyCount: this.historyCount,
      })
      eventBus.emit('apps:sketch-cook:view_note_content', { target: 'note_content' })
    },
    saveCheckpoint (pane = '', route = '') {
      recordHistory(this, {
        reason: 'manual-checkpoint',
        title: `Progress Record: ${this.featuredRecipe?.title || this.activeRecipe?.title || 'Recipe Journal'}`,
        detail: 'Record current recipe, plan, grocery list, and review status for easy continuation.',
        pane: pane || this.currentPane,
        route: route || routeForStore(this, pane || this.currentPane),
      })
      this.lastActionText = 'Recorded current kitchen progress. You can continue processing groceries and reviews.'
      pushActivity(this, this.lastActionText, 'success')
      syncMockSession(this)
      return true
    },
    restoreAction (snapshotId = '') {
      const entry = this.actionHistory.find(item => item.id === snapshotId) || this.actionHistory[0]
      if (!entry) {
        return routeForStore(this, 'home')
      }
      restoreSnapshot(this, entry.state)
      this.restoredCount += 1
      this.lastActionText = `Restored to: ${entry.title}`
      pushActivity(this, this.lastActionText, 'success')
      syncMockSession(this)
      eventBus.emit('apps:sketch-cook:restore_action', {
        snapshotId: entry.id,
        pane: entry.pane,
        restoredCount: this.restoredCount,
      })
      return entry.route || routeForStore(this, entry.pane)
    },
    restoreLatestAction () {
      return this.restoreAction(this.actionHistory[0]?.id || '')
    },
    setActiveRecipe (recipeId = '') {
      const recipe = this.recipes.find(item => item.id === recipeId)
      if (!recipe) {
        return false
      }
      const stepCounts = this.recipes.map(r => ({ id: r.id, title: r.title, steps: (r.steps || []).length }))
      eventBus.emit('apps:sketch-cook:compare_step_counts', { recipeId, stepCounts })
      this.activeRecipeId = recipe.id
      this.activeStepIndex = 0
      eventBus.emit('apps:sketch-cook:open_recipe_detail', { recipeId, title: recipe.title, steps: (recipe.steps || []).length })
      return true
    },
    toggleRecipeSelection (recipeId = '') {
      const recipe = this.recipes.find(item => item.id === recipeId)
      if (!recipe) {
        return false
      }
      recordHistory(this, {
        reason: 'toggle-selection',
        title: `${this.selectedRecipeIds.includes(recipeId) ? 'Remove' : 'Add'}from grocery before: ${recipe.title}`,
        detail: 'Preparing to adjust the recipe collection linked to current groceries.',
        pane: this.currentPane,
      })
      const set = new Set(this.selectedRecipeIds)
      if (set.has(recipeId)) {
        set.delete(recipeId)
      } else {
        set.add(recipeId)
      }
      this.selectedRecipeIds = [...set]
      if (this.groceryList.length > 0) {
        const recipes = this.recipes.filter(item => recipeIdsForGrocery(this).includes(item.id))
        this.groceryList = mergeGroceryWithManual(this.groceryList, buildAutoGroceryFromRecipes(recipes))
      }
      this.lastActionText = this.selectedRecipeIds.includes(recipeId)
        ? `Added "${recipe.title}" to grocery list.`
        : `Removed "${recipe.title}" from grocery list.`
      pushActivity(this, this.lastActionText)
      syncMockSession(this)
      eventBus.emit('apps:sketch-cook:toggle_recipe_selection', {
        recipeId: recipe.id,
        selectedCount: this.selectedRecipeIds.length,
      })
      return true
    },
    toggleFavorite (recipeId = '') {
      const recipe = this.recipes.find(item => item.id === recipeId)
      if (!recipe) {
        return false
      }
      recordHistory(this, {
        reason: 'toggle-favorite',
        title: `Before favorite: ${recipe.title}`,
        detail: 'Preparing to adjust the favorite status of this dish.',
        pane: this.currentPane,
      })
      recipe.favoriteLevel = (Number(recipe.favoriteLevel || 0) + 1) % 4
      this.favoriteToggleCount += 1
      this.lastActionText = `Adjusted favorite status for "${recipe.title}".`
      pushActivity(this, this.lastActionText)
      syncMockSession(this)
      eventBus.emit('apps:sketch-cook:toggle_favorite', {
        recipeId: recipe.id,
        favoriteLevel: recipe.favoriteLevel,
      })
      return true
    },
    planRecipe (recipeId = '', mealLabel = 'Tonight\'s Main Dish') {
      const recipe = this.recipes.find(item => item.id === recipeId)
      if (!recipe) {
        return false
      }
      recordHistory(this, {
        reason: 'plan-recipe',
        title: `Before meal plan: ${recipe.title}`,
        detail: 'Preparing to add this dish to This Week menu and sync servings.',
        pane: 'home',
      })
      upsertMealPlan(this, recipe, mealLabel)
      if (!this.selectedRecipeIds.includes(recipe.id)) {
        this.selectedRecipeIds = [...this.selectedRecipeIds, recipe.id]
      }
      if (this.groceryList.length > 0) {
        const recipes = this.recipes.filter(item => recipeIdsForGrocery(this).includes(item.id))
        this.groceryList = mergeGroceryWithManual(this.groceryList, buildAutoGroceryFromRecipes(recipes))
      }
      this.lastActionText = `Added "${recipe.title}" to ${mealLabel}. Grocery list synced.`
      pushActivity(this, this.lastActionText, 'success')
      syncMockSession(this)
      eventBus.emit('apps:sketch-cook:plan_recipe', {
        recipeId: recipe.id,
        mealLabel,
        mealPlanCount: this.mealPlanCount,
      })
      return true
    },
    addRecipe (payload = {}) {
      const recipe = buildManualRecipe(payload)
      if (!recipe) {
        return null
      }
      recordHistory(this, {
        reason: 'add-recipe',
        title: `Before adding recipe: ${recipe.title}`,
        detail: 'Preparing to add a Manual Organization recipe to journal.',
        pane: 'home',
      })
      this.recipes.unshift(recipe)
      this.inspirationBoard.unshift(normalizePin({
        id: makeId('pin'),
        title: `${recipe.title} Inspiration Note`,
        caption: 'Just entered recipe. You can continue adding step details and plating ideas.',
        linkedRecipeId: recipe.id,
        palette: recipe.boardColor,
        stamp: 'Clip',
      }))
      this.inspirationBoard = this.inspirationBoard.slice(0, 6)
      this.activeRecipeId = recipe.id
      this.activeStepIndex = 0
      this.addRecipeCount += 1
      this.lastActionText = `Added "${recipe.title}". You can now meal plan or enter cooking mode.`
      pushActivity(this, this.lastActionText, 'success')
      syncMockSession(this)
      eventBus.emit('apps:sketch-cook:add_recipe', {
        recipeId: recipe.id,
        title: recipe.title,
        ingredientCount: recipe.ingredients.length,
      })
      return recipe
    },
    importOcrRecipe () {
      const recipe = normalizeRecipe(buildImportedOcrRecipe(), this.recipes.length)
      recordHistory(this, {
        reason: 'import-ocr',
        title: `Before OCR import: ${recipe.title}`,
        detail: 'Preparing to convert an OCR draft into a reproducible recipe.',
        pane: 'home',
      })
      this.recipes.unshift(recipe)
      this.inspirationBoard.unshift(normalizePin({
        id: makeId('pin'),
        title: `${recipe.title} OCR Inspiration Note`,
        caption: 'Fields have been converted to structured recipe. You can continue checking units and step order.',
        linkedRecipeId: recipe.id,
        palette: recipe.boardColor,
        stamp: 'Tape',
      }))
      this.inspirationBoard = this.inspirationBoard.slice(0, 6)
      this.activeRecipeId = recipe.id
      this.activeStepIndex = 0
      this.ocrImportCount += 1
      this.lastActionText = `OCR imported "${recipe.title}". You can continue meal planning or adding groceries.`
      pushActivity(this, this.lastActionText, 'success')
      syncMockSession(this)
      eventBus.emit('apps:sketch-cook:import_ocr_recipe', {
        recipeId: recipe.id,
        title: recipe.title,
      })
      return recipe
    },
    openCookMode (recipeId = '') {
      const ok = this.setActiveRecipe(recipeId)
      if (!ok) {
        return false
      }
      this.currentPane = 'cook'
      this.openCookModeCount += 1
      this.lastActionText = `Opened cooking page for "${this.activeRecipe?.title || 'Current Recipe'}".`
      writeBrowserState(this)
      eventBus.emit('apps:sketch-cook:open_cook_mode', {
        recipeId: this.activeRecipeId,
        steps: this.activeRecipe?.steps.length || 0,
      })
      return true
    },
    nextCookStep () {
      const recipe = this.activeRecipe
      if (!recipe) {
        return 0
      }
      this.activeStepIndex = (this.activeStepIndex + 1) % recipe.steps.length
      this.nextStepCount += 1
      writeBrowserState(this)
      eventBus.emit('apps:sketch-cook:next_cook_step', {
        recipeId: recipe.id,
        stepIndex: this.activeStepIndex,
      })
      return this.activeStepIndex
    },
    prevCookStep () {
      const recipe = this.activeRecipe
      if (!recipe) {
        return 0
      }
      const total = recipe.steps.length
      this.activeStepIndex = (this.activeStepIndex - 1 + total) % total
      writeBrowserState(this)
      eventBus.emit('apps:sketch-cook:prev_cook_step', {
        recipeId: recipe.id,
        stepIndex: this.activeStepIndex,
      })
      return this.activeStepIndex
    },
    scaleServings (recipeId = '', targetServings = 2) {
      const recipe = this.recipes.find(item => item.id === recipeId)
      if (!recipe) {
        return false
      }
      const nextServings = Math.max(1, Math.round(toNumber(targetServings, recipe.servings)))
      if (nextServings === recipe.servings) {
        return true
      }
      recordHistory(this, {
        reason: 'scale-servings',
        title: `Before scaling servings: ${recipe.title}`,
        detail: 'Preparing to sync recipe ingredients, meal plan servings, and grocery summary.',
        pane: 'cook',
      })
      const ratio = nextServings / Math.max(1, Number(recipe.baseServings || 1))
      recipe.servings = nextServings
      recipe.ingredients = recipe.ingredients.map((ingredient, index) => normalizeIngredient({
        ...ingredient,
        amount: round(Number(ingredient.baseAmount || ingredient.amount || 0) * ratio, 1),
      }, index, recipe.id))
      this.mealPlan = this.mealPlan.map(item => item.recipeId === recipe.id
        ? { ...item, servings: nextServings }
        : item)

      // FIXED: When serving amount changes, correctly update grocery items related to this recipe
      if (recipeIdsForGrocery(this).includes(recipe.id) && this.groceryList.length > 0) {
        // First remove old ingredients of this recipe
        this.groceryList = this.groceryList.filter(item => {
          if (item.kind === 'manual') {
            return true
          }
          return !item.sources.includes(recipe.id)
        })
        // Add new ingredients calculated from serving amount
        const recipeGrocery = buildAutoGroceryFromRecipes([recipe])
        this.groceryList = mergeGroceryWithManual(this.groceryList, recipeGrocery)
      }

      this.servingScaleCount += 1
      this.lastActionText = `Adjusted ${recipe.title} to ${nextServings} servings. Grocery amount synced.`
      pushActivity(this, this.lastActionText, 'success')
      syncMockSession(this)
      eventBus.emit('apps:sketch-cook:scale_servings', {
        recipeId: recipe.id,
        servings: nextServings,
      })
      return true
    },
    generateGrocery (recipeIds = []) {
      const ids = Array.isArray(recipeIds) && recipeIds.length > 0 ? recipeIds : recipeIdsForGrocery(this)
      const sources = this.recipes.filter(item => ids.includes(item.id))
      if (sources.length === 0) {
        return false
      }
      recordHistory(this, {
        reason: 'generate-grocery',
        title: 'Before generating grocery list',
        detail: 'Preparing to aggregate selected recipes and meal plan into a new grocery list.',
        pane: this.currentPane,
      })
      this.groceryList = mergeGroceryWithManual(this.groceryList, buildAutoGroceryFromRecipes(sources))
      this.generateGroceryCount += 1
      this.lastActionText = `Grocery list regenerated for ${sources.length} dishes. Total ${this.groceryCount} items.`
      pushActivity(this, this.lastActionText, 'success')
      syncMockSession(this)
      eventBus.emit('apps:sketch-cook:generate_grocery', {
        recipeCount: sources.length,
        count: this.groceryCount,
      })
      return true
    },
    syncRecipeToGrocery (recipeId = '') {
      const recipe = this.recipes.find(item => item.id === recipeId)
      if (!recipe) {
        return false
      }
      if (!this.selectedRecipeIds.includes(recipe.id)) {
        this.selectedRecipeIds = [...this.selectedRecipeIds, recipe.id]
      }
      if (!this.mealPlan.some(item => item.recipeId === recipe.id)) {
        upsertMealPlan(this, recipe, 'Temp Add')
      }

      // FIXED: Only update grocery items related to current recipe, not regenerate all recipe lists
      // This ensures the target serving amount of current recipe is correctly reflected in the grocery list
      const recipeGrocery = buildAutoGroceryFromRecipes([recipe])

      // Remove old ingredients of this recipe from existing list
      this.groceryList = this.groceryList.filter(item => {
        // Keep manually added items
        if (item.kind === 'manual') {
          return true
        }
        // Keep auto items not belonging to current recipe
        return !item.sources.includes(recipe.id)
      })

      // Merge newly calculated ingredients (using current recipe target servings)
      this.groceryList = mergeGroceryWithManual(this.groceryList, recipeGrocery)

      this.generateGroceryCount += 1
      this.lastActionText = `Synced to current servings for "${recipe.title}". Grocery has ${this.groceryCount} items.`
      pushActivity(this, this.lastActionText, 'success')
      syncMockSession(this)
      eventBus.emit('apps:sketch-cook:sync_recipe_to_grocery', {
        recipeId: recipe.id,
        servings: recipe.servings,
        groceryCount: this.groceryCount,
      })
      return true
    },
    toggleGroceryItem (itemId = '') {
      const item = this.groceryList.find(row => row.id === itemId)
      if (!item) {
        return false
      }
      recordHistory(this, {
        reason: 'toggle-grocery',
        title: `${item.checked ? 'Uncheck' : 'Check'}list before: ${item.name}`,
        detail: 'Preparing to adjust completion status of this grocery item.',
        pane: 'grocery',
      })
      item.checked = !item.checked
      this.groceryToggleCount += 1
      this.lastActionText = item.checked ? `Crossed out "${item.name}".` : `Restored "${item.name}" to pending.`
      pushActivity(this, this.lastActionText)
      syncMockSession(this)
      eventBus.emit('apps:sketch-cook:toggle_grocery_item', {
        itemId: item.id,
        checked: item.checked,
        checkedCount: this.checkedGroceryCount,
      })
      return true
    },
    addCustomGroceryItem (name = '') {
      const label = toText(name)
      if (!label) {
        return false
      }
      recordHistory(this, {
        reason: 'add-custom-grocery',
        title: `Before adding custom item: ${label}`,
        detail: 'Preparing to add a manually entered grocery item to current list.',
        pane: 'grocery',
      })
      this.groceryList.unshift(normalizeGrocery({
        id: makeId('grocery'),
        kind: 'manual',
        category: 'Supplement',
        name: label,
        amount: 1,
        unit: 'serving',
        checked: false,
        sources: ['manual'],
        sourceTitles: ['Manual Entry'],
      }))
      this.customGroceryAddCount += 1
      this.lastActionText = `Supplemented manual entry "${label}".`
      pushActivity(this, this.lastActionText, 'success')
      syncMockSession(this)
      eventBus.emit('apps:sketch-cook:add_custom_grocery_item', {
        name: label,
        groceryCount: this.groceryCount,
      })
      return true
    },
    clearCheckedGrocery () {
      const checkedItems = this.groceryList.filter(item => item.checked)
      if (checkedItems.length === 0) {
        return 0
      }
      recordHistory(this, {
        reason: 'clear-checked-grocery',
        title: 'Before clearing crossed items',
        detail: 'Preparing to remove completed items from grocery list.',
        pane: 'grocery',
      })
      this.groceryList = this.groceryList.filter(item => !item.checked)
      this.lastActionText = `Cleared ${checkedItems.length} crossed grocery items.`
      pushActivity(this, this.lastActionText, 'success')
      syncMockSession(this)
      eventBus.emit('apps:sketch-cook:clear_checked_grocery', {
        removed: checkedItems.length,
        groceryCount: this.groceryCount,
      })
      return checkedItems.length
    },
    completeCook (recipeId = '', rating = 4) {
      const recipe = this.recipes.find(item => item.id === recipeId)
      if (!recipe) {
        return false
      }
      recordHistory(this, {
        reason: 'complete-cook',
        title: `Before completing cooking: ${recipe.title}`,
        detail: 'Preparing to generate a review record and update meal plan status to completed.',
        pane: 'cook',
      })
      const review = normalizeReview({
        id: makeId('review'),
        recipeId: recipe.id,
        recipeTitle: recipe.title,
        rating,
        resultNote: `After making "${recipe.title}", the overall rhythm was smooth. Suggest keeping current step structure.`,
        adjustment: `Next time, pay more attention to the step "${recipe.steps[this.activeStepIndex]?.title || 'Finishing'}".`,
        createdAt: new Date().toISOString(),
      }, this.reviews.length)
      this.reviews.unshift(review)
      recipe.reviewSummary = review.resultNote
      recipe.lastCookedLabel = 'Just recreated'
      this.mealPlan = this.mealPlan.map(item => item.recipeId === recipe.id
        ? { ...item, status: 'cooked', servings: recipe.servings }
        : item)
      this.completeCookCount += 1
      this.lastActionText = `Completed "${recipe.title}" and generated review. Home and meal plan synced.`
      pushActivity(this, this.lastActionText, 'success')
      syncMockSession(this)
      eventBus.emit('apps:sketch-cook:complete_cook', {
        recipeId: recipe.id,
        reviewCount: this.reviewCount,
      })
      return true
    },
  },
})

eventBus.on('controller:collect', ({ app }) => {
  if (app !== 'sketch-cook') {
    return
  }
  const store = useSketchCookStore()
  eventBus.emit('task:collected', {
    app: 'sketch-cook',
    state: {
      sessionTag: store.sessionMeta.sessionTag,
      recipeCount: store.recipeCount,
      selectedRecipeCount: store.selectedRecipeIds.length,
      groceryCount: store.groceryCount,
      checkedGroceryCount: store.checkedGroceryCount,
      mealPlanCount: store.mealPlanCount,
      reviewCount: store.reviewCount,
      activeRecipeId: store.activeRecipeId,
      activeStepIndex: store.activeStepIndex,
      historyCount: store.historyCount,
      restoredCount: store.restoredCount,
      totalFavoriteScore: store.totalFavoriteScore,
      binderViewCount: store.binderViewCount,
      cookViewCount: store.cookViewCount,
      groceryViewCount: store.groceryViewCount,
      historyViewCount: store.historyViewCount,
      addRecipeCount: store.addRecipeCount,
      ocrImportCount: store.ocrImportCount,
      favoriteToggleCount: store.favoriteToggleCount,
      openCookModeCount: store.openCookModeCount,
      nextStepCount: store.nextStepCount,
      servingScaleCount: store.servingScaleCount,
      generateGroceryCount: store.generateGroceryCount,
      groceryToggleCount: store.groceryToggleCount,
      customGroceryAddCount: store.customGroceryAddCount,
      completeCookCount: store.completeCookCount,
      rebuildKitchenCount: store.rebuildKitchenCount,
    },
  })
})
