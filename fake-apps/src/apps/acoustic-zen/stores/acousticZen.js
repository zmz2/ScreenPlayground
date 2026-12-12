import { defineStore } from 'pinia'
import { fetchAcousticZenState, persistAcousticZenState } from '@/apps/acoustic-zen/services/mockApi'
import { eventBus } from '@/shared/controller'
import { createSessionRng, pickByRng, randomInt, shuffleByRng } from '@/shared/utils/sessionRandom'

const sessionRng = createSessionRng()
let timerHandle = null
let multiTimerHandles = {}

function createTimerId () {
  return `multi-timer-${Date.now()}-${randomSuffix(5)}`
}

const DEFAULT_INGREDIENTS = [
  {
    id: 'tomato',
    name: 'Tomato',
    amount: 60,
    color: '#9ab5d6',
  },
  {
    id: 'egg',
    name: 'Egg',
    amount: 54,
    color: '#d7ab83',
  },
  {
    id: 'onion',
    name: 'Onion',
    amount: 36,
    color: '#9ec8b2',
  },
  {
    id: 'garlic',
    name: 'Garlic',
    amount: 24,
    color: '#c7b3a0',
  },
  {
    id: 'olive-oil',
    name: 'Olive Oil',
    amount: 42,
    color: '#8ebccc',
  },
  {
    id: 'salt',
    name: 'Salt',
    amount: 12,
    color: '#b8c8df',
  },
]

const LEGACY_TRACK_MAP = {
  rain: { id: 'tomato', name: 'Tomato' },
  fire: { id: 'egg', name: 'Egg' },
  wind: { id: 'onion', name: 'Onion' },
  cafe: { id: 'garlic', name: 'Garlic' },
  river: { id: 'olive-oil', name: 'Olive Oil' },
}

const RECIPE_TEMPLATE_ORDER = ['chinese', 'western', 'dessert', 'garlic-butter']
const COOK_TIME_OPTIONS = [10, 15, 20, 25, 30, 35, 40, 45, 50, 60, 75, 90, 120]

const PHASE_TEMPLATES = {
  chinese: {
    name: 'Chinese Recipe Template',
    phases: [
      { id: 'prep', label: 'Prep', minutes: 5, description: 'Wash and cut ingredients, heat wok with cold oil' },
      { id: 'stir', label: 'Stir-Fry', minutes: 8, description: 'High heat stir-fry until fragrant' },
      { id: 'simmer', label: 'Simmer', minutes: 12, description: 'Medium-low heat slow cook to absorb flavors' },
      { id: 'finish', label: 'Reduce', minutes: 5, description: 'High heat reduce sauce, plate and serve' },
    ],
  },
  western: {
    name: 'Western Recipe Template',
    phases: [
      { id: 'prep', label: 'Prepare', minutes: 8, description: 'Preheat oven, prepare ingredients' },
      { id: 'sear', label: 'Sear', minutes: 10, description: 'Sear both sides until golden' },
      { id: 'bake', label: 'Bake', minutes: 20, description: 'Slow bake in oven' },
      { id: 'rest', label: 'Rest', minutes: 7, description: 'Rest to lock in juices' },
    ],
  },
  dessert: {
    name: 'Dessert Recipe Template',
    phases: [
      { id: 'mix', label: 'Mix', minutes: 8, description: 'Mix all ingredients thoroughly' },
      { id: 'bake', label: 'Bake', minutes: 15, description: 'Low temperature slow bake to set' },
      { id: 'cool', label: 'Cool', minutes: 7, description: 'Room temperature cool until set' },
    ],
  },
  general: {
    name: 'General Recipe Template',
    phases: [
      { id: 'prep', label: 'Prepare', minutes: 5, description: 'Preparation work' },
      { id: 'cook', label: 'Cook', minutes: 20, description: 'Main cooking phase' },
      { id: 'finish', label: 'Finish', minutes: 5, description: 'Final plating' },
    ],
  },
}

const RECIPE_TEMPLATE_CATALOG = {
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
  'garlic-butter': {
    id: 'garlic-butter',
    name: 'Garlic Butter',
    timerMinutes: 38,
    ingredients: [
      { id: 'garlic', name: 'Garlic', amount: 52, color: '#c7b3a0' },
      { id: 'onion', name: 'Onion', amount: 40, color: '#9ec8b2' },
      { id: 'tomato', name: 'Tomato', amount: 28, color: '#9ab5d6' },
      { id: 'olive-oil', name: 'Olive Oil', amount: 66, color: '#8ebccc' },
      { id: 'salt', name: 'Salt', amount: 8, color: '#b8c8df' },
      { id: 'egg', name: 'Egg', amount: 30, color: '#d7ab83' },
    ],
  },
}

const FLAVOR_DIMENSIONS = [
  { id: 'umami', label: 'Umami' },
  { id: 'richness', label: 'Richness' },
  { id: 'brightness', label: 'Brightness' },
  { id: 'sweet', label: 'Sweetness' },
  { id: 'spice', label: 'Spice' },
  { id: 'crisp', label: 'Layering' },
]

const INGREDIENT_META = {
  'tomato': {
    substitute: 'Roasted Bell Pepper Puree',
    watch: 'High acidity suppresses dairy sweetness and aftertaste',
  },
  'egg': {
    substitute: 'Silken Tofu',
    watch: 'Strong egg flavor shifts texture from light to heavy',
    allergy: 'Contains eggs, suggest replacement on first screen',
  },
  'onion': {
    substitute: 'Caramelized Onion Bits',
    watch: 'Sweetness and crispness rise together, easily covering refreshment',
  },
  'garlic': {
    substitute: 'Herb Oil',
    watch: 'Pungency pushes flavor center toward late-night snack vibe',
  },
  'olive-oil': {
    substitute: 'Butter Foam',
    watch: 'When fat aroma rises, tomato and herbs become supporting notes',
  },
  'salt': {
    substitute: 'Kelp Powder',
    watch: 'High sodium reduces other flavor interpretations',
    allergy: 'High sodium alert, suggest salt reduction alternatives',
  },
}

const FLAVOR_GOALS = [
  {
    id: 'comfort',
    name: 'Comfort Hot Bowl',
    summary: 'Maximize wok aroma, umami and fat flavor for a late-night hot bowl feel.',
    narrative: 'Perfect for stir-fry and late-night meals, prioritizing tomato, egg and spice layers.',
    timerMinutes: 28,
    targets: {
      'tomato': 78,
      'egg': 84,
      'onion': 36,
      'garlic': 32,
      'olive-oil': 30,
      'salt': 14,
    },
    profile: {
      umami: 84,
      richness: 72,
      brightness: 44,
      sweet: 22,
      spice: 48,
      crisp: 28,
    },
  },
  {
    id: 'garden-pop',
    name: 'Bright Garden',
    summary: 'Let tomato, onion and herb flavors take the lead, reducing heavy finish.',
    narrative: 'Perfect for light lunch and quick hot/cold platters, emphasizing brightness, crispness and high-recognition top notes.',
    timerMinutes: 18,
    targets: {
      'tomato': 82,
      'egg': 38,
      'onion': 58,
      'garlic': 16,
      'olive-oil': 22,
      'salt': 8,
    },
    profile: {
      umami: 58,
      richness: 34,
      brightness: 86,
      sweet: 42,
      spice: 22,
      crisp: 68,
    },
  },
  {
    id: 'silk-dessert',
    name: 'Silky Sweet Finish',
    summary: 'Smooth texture, rounded aroma, perfect for sweet or pudding-like endings.',
    narrative: 'Perfect for dessert or semi-sweet routes, reducing spice and elevating egg flavor and smoothness.',
    timerMinutes: 32,
    targets: {
      'tomato': 12,
      'egg': 76,
      'onion': 6,
      'garlic': 0,
      'olive-oil': 20,
      'salt': 4,
    },
    profile: {
      umami: 36,
      richness: 64,
      brightness: 18,
      sweet: 62,
      spice: 6,
      crisp: 14,
    },
  },
]

function clearTimerHandle () {
  if (timerHandle) {
    clearInterval(timerHandle)
    timerHandle = null
  }
}

function clearMultiTimerHandle (timerId) {
  if (multiTimerHandles[timerId]) {
    clearInterval(multiTimerHandles[timerId])
    delete multiTimerHandles[timerId]
  }
}

function clearAllMultiTimers () {
  for (const handle of Object.values(multiTimerHandles)) {
    clearInterval(handle)
  }
  multiTimerHandles = {}
}

function clamp (value, min, max) {
  return Math.max(min, Math.min(max, Number(value || 0)))
}

function normalizeTimerMinutes (rawMinutes, fallback = 35) {
  const candidate = rawMinutes ?? fallback
  return clamp(candidate, 5, 120)
}

function asText (value, fallback = '') {
  const text = String(value || '').trim()
  return text || fallback
}

function normalizeCookTimeOptions (rows = []) {
  const source = Array.isArray(rows) && rows.length > 0 ? rows : COOK_TIME_OPTIONS
  const normalized = source
    .map(item => clamp(item, 5, 120))
    .filter(item => Number.isFinite(item))
  return Array.from(new Set(normalized)).sort((a, b) => a - b)
}

function randomSuffix (length = 6) {
  return Math.random().toString(16).slice(2, 2 + length)
}

function createIngredientId () {
  return `ingredient-${Date.now()}-${randomSuffix(4)}`
}

function createRecipeId () {
  return `recipe-${Date.now()}-${randomSuffix(5)}`
}

function createPhaseId () {
  return `phase-${Date.now()}-${randomSuffix(4)}`
}

function clonePhase (phase = {}) {
  return {
    id: asText(phase.id, createPhaseId()),
    label: asText(phase.label, 'New Phase'),
    minutes: clamp(phase.minutes, 1, 120),
    description: asText(phase.description, ''),
  }
}

function normalizePhases (phases = [], templateType = 'general') {
  if (Array.isArray(phases) && phases.length > 0) {
    return phases.map(p => clonePhase(p))
  }
  const template = PHASE_TEMPLATES[templateType] || PHASE_TEMPLATES.general
  return template.phases.map(p => clonePhase(p))
}

function getTotalPhaseMinutes (phases = []) {
  return (Array.isArray(phases) ? phases : []).reduce((sum, p) => sum + Number(p.minutes || 0), 0)
}

function formatClock (totalSeconds = 0) {
  const safe = Math.max(0, Math.floor(Number(totalSeconds || 0)))
  const min = String(Math.floor(safe / 60)).padStart(2, '0')
  const sec = String(safe % 60).padStart(2, '0')
  return `${min}:${sec}`
}

function cloneIngredient (ingredient = {}) {
  return {
    id: asText(ingredient.id, createIngredientId()),
    name: asText(ingredient.name, 'New Ingredient'),
    amount: clamp(ingredient.amount, 0, 100),
    color: asText(ingredient.color, '#9ab5d6'),
  }
}

function normalizeIngredient (item = {}, fallback = {}, index = 0) {
  const amount = clamp(item.amount ?? item.volume ?? fallback.amount ?? fallback.volume ?? 50, 0, 100)
  return {
    id: asText(item.id, asText(fallback.id, `ingredient-${index + 1}`)),
    name: asText(item.name, asText(fallback.name, `Ingredient ${index + 1}`)),
    amount,
    color: asText(item.color, asText(fallback.color, '#9ab5d6')),
  }
}

function uniqueIngredientIds (rows = []) {
  const seen = new Set()
  return rows.map((item, index) => {
    let id = asText(item.id, createIngredientId())
    while (seen.has(id)) {
      id = `${id}-${index + 1}`
    }
    seen.add(id)
    return {
      ...item,
      id,
    }
  })
}

function fromLegacyVolumes (volumes = {}) {
  if (!volumes || typeof volumes !== 'object') {
    return []
  }
  return Object.entries(volumes).map(([trackId, amount], index) => {
    const mapped = LEGACY_TRACK_MAP[trackId]
    return {
      id: mapped?.id || `legacy-${trackId}-${index + 1}`,
      name: mapped?.name || `Ingredient ${index + 1}`,
      amount: clamp(amount, 0, 100),
    }
  })
}

function normalizeIngredients (rows = [], fallbackList = DEFAULT_INGREDIENTS, options = {}) {
  const allowEmpty = Boolean(options.allowEmpty)
  const source = Array.isArray(rows) ? rows : []

  if (source.length === 0) {
    if (allowEmpty) {
      return []
    }
    return fallbackList.map((item, index) => normalizeIngredient(item, fallbackList[index] || item, index))
  }

  const normalized = source.map((item, index) => {
    const fallback = fallbackList[index % fallbackList.length] || fallbackList[0] || {}
    return normalizeIngredient(item, fallback, index)
  })

  return uniqueIngredientIds(normalized).slice(0, 48)
}

function normalizeRecipeTemplate (templateId = '', source = {}, defaults = {}) {
  const inputIngredients = Array.isArray(source.ingredients) && source.ingredients.length > 0
    ? source.ingredients
    : fromLegacyVolumes(source.volumes)

  const fallbackIngredients = Array.isArray(defaults.ingredients) && defaults.ingredients.length > 0
    ? defaults.ingredients
    : DEFAULT_INGREDIENTS

  return {
    id: templateId,
    name: asText(source.name, defaults.name),
    timerMinutes: normalizeTimerMinutes(source.timerMinutes, defaults.timerMinutes),
    ingredients: normalizeIngredients(inputIngredients, fallbackIngredients),
  }
}

function normalizeRecipeTemplates (input = {}) {
  const next = {}
  for (const recipeId of RECIPE_TEMPLATE_ORDER) {
    const defaults = RECIPE_TEMPLATE_CATALOG[recipeId]
    const source = input?.[recipeId] || {}
    next[recipeId] = normalizeRecipeTemplate(recipeId, source, defaults)
  }
  return next
}

function normalizeRecipe (recipe = {}, fallbackIndex = 0) {
  const inputIngredients = Array.isArray(recipe.ingredients) && recipe.ingredients.length > 0
    ? recipe.ingredients
    : fromLegacyVolumes(recipe.volumes)

  const templateType = recipe.templateType || (recipe.id && PHASE_TEMPLATES[recipe.id] ? recipe.id : 'general')
  const phases = normalizePhases(recipe.phases, templateType)
  const totalMinutes = getTotalPhaseMinutes(phases) || normalizeTimerMinutes(recipe.timerMinutes, 35)

  return {
    id: asText(recipe.id, createRecipeId()),
    name: asText(recipe.name, `New Recipe ${fallbackIndex + 1}`),
    timerMinutes: normalizeTimerMinutes(recipe.timerMinutes, totalMinutes),
    phases,
    templateType,
    ingredients: normalizeIngredients(inputIngredients, DEFAULT_INGREDIENTS, { allowEmpty: true }),
    createdAt: asText(recipe.createdAt, new Date().toISOString()),
  }
}

function normalizeSavedRecipes (rows = []) {
  const source = Array.isArray(rows) ? rows : []
  const normalized = source.map((item, index) => normalizeRecipe(item, index))
  const seen = new Set()
  const deduped = []

  for (const recipe of normalized) {
    if (seen.has(recipe.id)) {
      continue
    }
    seen.add(recipe.id)
    deduped.push(recipe)
  }

  return deduped.slice(0, 32)
}

function ingredientAmountMap (ingredients = []) {
  return (Array.isArray(ingredients) ? ingredients : []).reduce((acc, item) => {
    acc[item.id] = Number(item.amount || 0)
    return acc
  }, {})
}

function resolveIngredientName (ingredients = [], ingredientId = '') {
  const currentName = (Array.isArray(ingredients) ? ingredients : []).find(item => item.id === ingredientId)?.name
  if (currentName) {
    return currentName
  }
  return DEFAULT_INGREDIENTS.find(item => item.id === ingredientId)?.name || ingredientId
}

function deriveFlavorProfile (ingredients = []) {
  const amounts = ingredientAmountMap(ingredients)
  const tomato = amounts.tomato || 0
  const egg = amounts.egg || 0
  const onion = amounts.onion || 0
  const garlic = amounts.garlic || 0
  const oliveOil = amounts['olive-oil'] || 0
  const salt = amounts.salt || 0

  return {
    umami: clamp(Math.round(tomato * 0.34 + egg * 0.41 + garlic * 0.12 + salt * 0.18), 0, 100),
    richness: clamp(Math.round(egg * 0.28 + oliveOil * 0.72 + garlic * 0.08), 0, 100),
    brightness: clamp(Math.round(tomato * 0.66 + onion * 0.24 + oliveOil * 0.06), 0, 100),
    sweet: clamp(Math.round(onion * 0.46 + tomato * 0.22 + egg * 0.08), 0, 100),
    spice: clamp(Math.round(garlic * 0.68 + onion * 0.18 + salt * 0.1), 0, 100),
    crisp: clamp(Math.round(onion * 0.54 + tomato * 0.18 + garlic * 0.1), 0, 100),
  }
}

function goalDistance (profile = {}, goal = {}) {
  return FLAVOR_DIMENSIONS.reduce((sum, dimension) => {
    const current = Number(profile[dimension.id] || 0)
    const target = Number(goal.profile?.[dimension.id] || 0)
    return sum + Math.abs(current - target)
  }, 0)
}

function nearestFlavorGoalId (ingredients = []) {
  const profile = deriveFlavorProfile(ingredients)
  return FLAVOR_GOALS
    .map(goal => ({
      id: goal.id,
      distance: goalDistance(profile, goal),
    }))
    .sort((a, b) => a.distance - b.distance)[0]
    ?.id || FLAVOR_GOALS[0].id
}

function buildRecommendationReasons (profile = {}, goal = FLAVOR_GOALS[0]) {
  return FLAVOR_DIMENSIONS
    .map(dimension => {
      const current = Number(profile[dimension.id] || 0)
      const target = Number(goal.profile?.[dimension.id] || 0)
      const delta = target - current
      const direction = delta > 8 ? 'Needs boost' : (delta < -8 ? 'Needs reduction' : 'Near target')
      const note = delta > 8
        ? `${Math.abs(delta)} points to go, recommend prioritizing this layer.`
        : (delta < -8
            ? `Exceeds by ${Math.abs(delta)} points, recommend reducing to avoid overpowering.`
            : 'Within usable range, can shift attention to other dimensions.')
      return {
        id: dimension.id,
        label: dimension.label,
        current,
        target,
        direction,
        note,
      }
    })
    .sort((a, b) => Math.abs(b.target - b.current) - Math.abs(a.target - a.current))
    .slice(0, 3)
}

function buildSubstitutionSuggestions (ingredients = [], goal = FLAVOR_GOALS[0], profile = {}) {
  const amounts = ingredientAmountMap(ingredients)
  const suggestions = []

  for (const [ingredientId, targetAmount] of Object.entries(goal.targets || {})) {
    const current = Number(amounts[ingredientId] || 0)
    const delta = Math.round(targetAmount - current)
    if (Math.abs(delta) < 10) {
      continue
    }
    const meta = INGREDIENT_META[ingredientId] || {}
    const ingredientName = resolveIngredientName(ingredients, ingredientId)
    suggestions.push({
      id: `suggestion-${ingredientId}`,
      ingredientId,
      title: delta > 0 ? `Boost ${ingredientName}` : `Reduce ${ingredientName}`,
      detail: delta > 0
        ? `To approach “${goal.name}”, recommend increasing ${ingredientName} by about ${Math.abs(delta)}g.`
        : `Current ${ingredientName} is too high, recommend reducing by ${Math.abs(delta)}g to avoid overpowering the main melody.`,
      substitute: meta.substitute ? `Substitute: ${meta.substitute}` : 'Substitute: None',
    })
  }

  if ((profile.richness || 0) > 70 && (profile.brightness || 0) < 35) {
    suggestions.push({
      id: 'suggestion-balance',
      ingredientId: 'tomato',
      title: 'Boost brightness layer',
      detail: 'Richness is established but brightness is insufficient. Recommend increasing tomato or onion to expand top notes.',
      substitute: 'Substitute: Tomato juice / Caramelized onion bits',
    })
  }

  return suggestions.slice(0, 4)
}

function buildAllergyAlerts (ingredients = [], profile = {}) {
  const amounts = ingredientAmountMap(ingredients)
  const alerts = []

  if ((amounts.egg || 0) >= 45) {
    alerts.push({
      id: 'allergy-egg',
      level: 'High Alert',
      text: 'Egg presence is currently high. If creating a shared recipe, recommend providing silken tofu as a substitute.',
    })
  }

  if ((amounts.salt || 0) >= 16) {
    alerts.push({
      id: 'allergy-salt',
      level: 'Medium Alert',
      text: 'Salt has entered high sodium zone. Recommend using kelp powder or acid to partially replace saltiness.',
    })
  }

  if ((profile.spice || 0) >= 48) {
    alerts.push({
      id: 'allergy-spice',
      level: 'Medium Alert',
      text: 'Spice layer is too forward. Garlic will overpower the “flavor goal” recognition. Recommend mild alternatives.',
    })
  }

  return alerts
}

function buildCookTimeline (minutes = 35, goal = FLAVOR_GOALS[0], progress = 0) {
  const plan = [
    {
      id: 'prep',
      label: 'Flavor Calibration',
      ratio: 0.18,
      description: `First calibrate aroma and brightness to target based on “${goal.name}”.`,
    },
    {
      id: 'mix',
      label: 'Ingredient Mixing',
      ratio: 0.34,
      description: 'Use sliders to adjust main ingredient ratios, resolving conflict warnings first.',
    },
    {
      id: 'cook',
      label: 'Heat Progression',
      ratio: 0.32,
      description: 'When timer enters main cooking phase, focus on sauce reduction and thickness changes.',
    },
    {
      id: 'finish',
      label: 'Plate & Review',
      ratio: 0.16,
      description: 'Finally confirm if version is worth saving and leave markers for future recognition.',
    },
  ]

  let cursor = 0
  return plan.map((item, index) => {
    const start = cursor
    const end = index === plan.length - 1 ? 1 : cursor + item.ratio
    cursor = end
    return {
      ...item,
      minutes: Math.max(2, Math.round(minutes * item.ratio)),
      active: progress >= start && progress <= end,
      complete: progress > end,
    }
  })
}

function goalForRecipe (recipeId = '') {
  if (recipeId === 'chinese') {
    return 'comfort'
  }
  if (recipeId === 'western') {
    return 'garden-pop'
  }
  if (recipeId === 'dessert') {
    return 'silk-dessert'
  }
  return nearestFlavorGoalId(DEFAULT_INGREDIENTS)
}

export const useAcousticZenStore = defineStore('acoustic-zen-app', {
  state: () => ({
    ready: false,
    loading: false,
    error: '',
    ingredients: normalizeIngredients([]),
    recipeTemplates: normalizeRecipeTemplates(RECIPE_TEMPLATE_CATALOG),
    cookTimeOptions: normalizeCookTimeOptions([]),
    activeRecipe: 'chinese',
    activeSavedRecipeId: '',
    activeFlavorGoal: 'comfort',
    activeView: 'overview',
    savedRecipes: [],
    timer: {
      minutes: 35,
      remainingSeconds: 35 * 60,
      running: false,
      lastStartedAt: '',
      lastTickAt: '',
      currentPhaseIndex: 0,
      currentPhaseSeconds: 0,
      phaseCookingStarted: false,
    },
    multiTimers: [],
    boardViewCount: 0,
    recipeApplyCount: 0,
    recipeSaveCount: 0,
    recipeLoadCount: 0,
    recipeRenameCount: 0,
    recipeDeleteCount: 0,
    recipeCreateCount: 0,
    ingredientAddCount: 0,
    ingredientRenameCount: 0,
    ingredientDeleteCount: 0,
    ingredientAdjustCount: 0,
    timerStartCount: 0,
    timerPauseCount: 0,
    timerResetCount: 0,
    timerFinishCount: 0,
  }),
  getters: {
    recipeTemplateRows (state) {
      return Object.keys(state.recipeTemplates)
        .map(id => state.recipeTemplates[id])
        .filter(Boolean)
    },
    totalCookingMinutes (state) {
      return Math.round(
        state.ingredients.reduce((sum, item) => sum + Number(item.amount || 0), 0),
      )
    },
    activeRecipeLabel (state) {
      if (state.activeRecipe === 'custom') {
        return 'Custom Recipe'
      }
      if (state.activeRecipe === 'saved') {
        return 'Saved Recipe'
      }
      return state.recipeTemplates[state.activeRecipe]?.name || 'Custom Recipe'
    },
    recipeCount (state) {
      return state.savedRecipes.length
    },
    ingredientCount (state) {
      return state.ingredients.length
    },
    remainingLabel (state) {
      return formatClock(state.timer.remainingSeconds)
    },
    flavorGoalRows (state) {
      return FLAVOR_GOALS.map(goal => ({
        ...goal,
        active: goal.id === state.activeFlavorGoal,
      }))
    },
    activeFlavorGoalConfig (state) {
      return FLAVOR_GOALS.find(goal => goal.id === state.activeFlavorGoal) || FLAVOR_GOALS[0]
    },
    activeFlavorGoalLabel () {
      return this.activeFlavorGoalConfig?.name || 'Comfort Hot Bowl'
    },
    goalNarrative () {
      return this.activeFlavorGoalConfig?.narrative || ''
    },
    flavorProfile (state) {
      return deriveFlavorProfile(state.ingredients)
    },
    flavorRadarRows () {
      const current = this.flavorProfile || {}
      const goal = this.activeFlavorGoalConfig || FLAVOR_GOALS[0]
      return FLAVOR_DIMENSIONS.map(dimension => ({
        id: dimension.id,
        label: dimension.label,
        current: Number(current[dimension.id] || 0),
        target: Number(goal.profile?.[dimension.id] || 0),
      }))
    },
    recommendationReasons () {
      return buildRecommendationReasons(this.flavorProfile, this.activeFlavorGoalConfig)
    },
    substitutionSuggestions (state) {
      return buildSubstitutionSuggestions(state.ingredients, this.activeFlavorGoalConfig, this.flavorProfile)
    },
    allergyAlerts (state) {
      return buildAllergyAlerts(state.ingredients, this.flavorProfile)
    },
    cookTimeline () {
      const total = Math.max(1, Number(this.timer.minutes || 0) * 60)
      const spent = total - Number(this.timer.remainingSeconds || 0)
      const progress = clamp(spent / total, 0, 1)
      return buildCookTimeline(this.timer.minutes, this.activeFlavorGoalConfig, progress)
    },
    currentCookPhase () {
      return this.cookTimeline.find(item => item.active) || this.cookTimeline[0] || null
    },
    simmerFactor (state) {
      if (!state.timer.running) {
        return 1
      }
      const remaining = Number(state.timer.remainingSeconds || 0)
      if (remaining <= 0) {
        return 0
      }
      if (remaining >= 300) {
        return 1
      }
      return Math.max(0, remaining / 300)
    },
    dominantIngredient (state) {
      return state.ingredients.reduce((best, current) => {
        if (!best) {
          return current
        }
        return Number(current.amount || 0) > Number(best.amount || 0) ? current : best
      }, null)
    },
    timerProgress (state) {
      const total = Math.max(1, Number(state.timer.minutes || 0) * 60)
      return clamp((Number(state.timer.remainingSeconds || 0) / total) * 100, 0, 100)
    },
    activeRecipePhases (state) {
      if (state.activeRecipe === 'saved' && state.activeSavedRecipeId) {
        const recipe = state.savedRecipes.find(r => r.id === state.activeSavedRecipeId)
        if (recipe && Array.isArray(recipe.phases) && recipe.phases.length > 0) {
          return recipe.phases
        }
      }
      const template = PHASE_TEMPLATES[state.activeRecipe] || PHASE_TEMPLATES.general
      return template.phases
    },
    currentPhaseInfo () {
      const phases = this.activeRecipePhases
      if (!phases || phases.length === 0) {
        return null
      }
      const index = this.timer.currentPhaseIndex || 0
      return phases[index] || phases[0]
    },
    phaseProgress () {
      if (!this.currentPhaseInfo) {
        return 0
      }
      const total = this.currentPhaseInfo.minutes * 60
      const current = this.timer.currentPhaseSeconds || 0
      return total > 0 ? clamp(((total - current) / total) * 100, 0, 100) : 0
    },
    phaseTemplates () {
      return PHASE_TEMPLATES
    },
  },
  actions: {
    async bootstrap () {
      if (this.ready || this.loading) {
        return
      }

      this.loading = true
      this.error = ''

      try {
        const data = await fetchAcousticZenState()

        const rawIngredients = Array.isArray(data.ingredients)
          ? data.ingredients
          : (Array.isArray(data.tracks)
              ? data.tracks.map(item => ({
                  id: item?.id,
                  name: item?.name,
                  amount: item?.amount ?? item?.volume,
                  color: item?.color,
                }))
              : [])

        this.ingredients = normalizeIngredients(rawIngredients)
        this.recipeTemplates = normalizeRecipeTemplates(data.recipeTemplates || data.presets || RECIPE_TEMPLATE_CATALOG)
        this.cookTimeOptions = normalizeCookTimeOptions(data.cookTimeOptions)

        const requestedRecipe = asText(data.activeRecipe ?? data.activePreset, 'chinese')
        const hasRecipe = Boolean(this.recipeTemplates[requestedRecipe])
        this.activeRecipe = hasRecipe ? requestedRecipe : 'chinese'
        const requestedGoal = asText(data.activeFlavorGoal, '')
        this.activeFlavorGoal = FLAVOR_GOALS.some(goal => goal.id === requestedGoal)
          ? requestedGoal
          : goalForRecipe(this.activeRecipe)

        const fallbackMinutes = clamp(
          data.timer?.minutes ?? this.recipeTemplates[this.activeRecipe]?.timerMinutes ?? 35,
          5,
          120,
        )

        this.timer.minutes = fallbackMinutes
        this.timer.remainingSeconds = clamp(
          data.timer?.remainingSeconds ?? fallbackMinutes * 60,
          0,
          fallbackMinutes * 60,
        )
        this.timer.running = false
        this.timer.lastStartedAt = ''
        this.timer.lastTickAt = ''

        // CRITICAL: Always reset phase state on bootstrap to prevent stale state
        // This ensures that after page reload, user always starts from phase 1
        this.timer.currentPhaseIndex = 0
        this.timer.currentPhaseSeconds = 0
        this.timer.phaseCookingStarted = false

        const rawSavedRecipes = Array.isArray(data.savedRecipes)
          ? data.savedRecipes
          : (Array.isArray(data.customScenes)
              ? data.customScenes
              : [])

        this.savedRecipes = normalizeSavedRecipes(rawSavedRecipes)
        const activeSavedRecipeId = asText(data.activeSavedRecipeId, '')
        this.activeSavedRecipeId = this.savedRecipes.some(item => item.id === activeSavedRecipeId) ? activeSavedRecipeId : ''
        this.ready = true
      } catch {
        this.error = 'FlavorZen recipe data failed to load.'
      } finally {
        this.loading = false
      }
    },
    async persist () {
      await persistAcousticZenState({
        ingredients: this.ingredients,
        recipeTemplates: this.recipeTemplates,
        cookTimeOptions: this.cookTimeOptions,
        activeRecipe: this.activeRecipe,
        activeSavedRecipeId: this.activeSavedRecipeId,
        activeFlavorGoal: this.activeFlavorGoal,
        savedRecipes: this.savedRecipes,
        timer: this.timer,
      }).catch(() => {})
    },
    resetToState (snapshot) {
      clearTimerHandle()
      clearAllMultiTimers()
      const data = snapshot || {}
      this.ingredients = normalizeIngredients(Array.isArray(data.ingredients) ? data.ingredients : [])
      this.recipeTemplates = normalizeRecipeTemplates(data.recipeTemplates || RECIPE_TEMPLATE_CATALOG)
      this.cookTimeOptions = normalizeCookTimeOptions(data.cookTimeOptions)
      this.activeRecipe = asText(data.activeRecipe, 'chinese')
      this.activeFlavorGoal = FLAVOR_GOALS.some(g => g.id === data.activeFlavorGoal) ? data.activeFlavorGoal : goalForRecipe(this.activeRecipe)
      this.savedRecipes = normalizeSavedRecipes(Array.isArray(data.savedRecipes) ? data.savedRecipes : [])
      this.activeSavedRecipeId = this.savedRecipes.some(r => r.id === data.activeSavedRecipeId) ? data.activeSavedRecipeId : ''
      this.activeView = 'overview'
      this.timer = {
        minutes: clamp(data.timer?.minutes ?? 35, 5, 120),
        remainingSeconds: clamp(data.timer?.remainingSeconds ?? (data.timer?.minutes ?? 35) * 60, 0, (data.timer?.minutes ?? 35) * 60),
        running: false,
        lastStartedAt: '',
        lastTickAt: '',
        currentPhaseIndex: 0,
        currentPhaseSeconds: 0,
        phaseCookingStarted: false,
      }
      this.multiTimers = []
      this.error = ''
      this.loading = false
      this.ready = true
      this.ingredientAddCount = 0
      this.ingredientDeleteCount = 0
      this.ingredientAdjustCount = 0
      this.recipeSaveCount = 0
      this.recipeLoadCount = 0
      this.recipeCreateCount = 0
      this.recipeRenameCount = 0
      this.recipeDeleteCount = 0
      this.timerStartCount = 0
      this.timerPauseCount = 0
      this.timerResetCount = 0
      this.timerFinishCount = 0
      this.multiTimerAddCount = 0
      this.multiTimerStartCount = 0
      this.multiTimerPauseCount = 0
      this.multiTimerResetCount = 0
      this.flavorGoalApplyCount = 0
      this.templateApplyCount = 0
      this.timerMinutesSetCount = 0
      persistAcousticZenState({
        ingredients: this.ingredients,
        recipeTemplates: this.recipeTemplates,
        cookTimeOptions: this.cookTimeOptions,
        activeRecipe: this.activeRecipe,
        activeSavedRecipeId: this.activeSavedRecipeId,
        activeFlavorGoal: this.activeFlavorGoal,
        savedRecipes: this.savedRecipes,
        timer: this.timer,
      }).catch(() => {})
    },
    markBoardViewed () {
      this.boardViewCount += 1
      eventBus.emit('apps:acoustic-zen:view_recipe_mixer', {
        count: this.boardViewCount,
      })
    },
    setActiveView (view = 'overview') {
      this.activeView = view
      eventBus.emit('apps:acoustic-zen:view_switched', { view })
    },
    recordEvent (eventName = '', payload = {}) {
      if (!eventName) {
        return false
      }
      const fullName = eventName.startsWith('apps:acoustic-zen:')
        ? eventName
        : `apps:acoustic-zen:${eventName}`
      eventBus.emit(fullName, payload)
      return true
    },
    setIngredientAmount (ingredientId = '', rawAmount = 0, source = 'manual') {
      const target = this.ingredients.find(item => item.id === ingredientId)
      if (!target) {
        return null
      }

      const amount = clamp(rawAmount, 0, 100)
      if (amount === target.amount) {
        return target.amount
      }

      target.amount = amount
      this.activeRecipe = 'custom'
      this.ingredientAdjustCount += 1

      eventBus.emit('apps:acoustic-zen:set_ingredient_amount', {
        ingredientId,
        amount,
        source,
      })

      this.persist()
      return amount
    },
    applyFlavorGoal (goalId = 'comfort') {
      const goal = FLAVOR_GOALS.find(item => item.id === goalId)
      if (!goal) {
        return false
      }

      const existingById = new Map(this.ingredients.map(item => [item.id, item]))
      this.ingredients = Object.entries(goal.targets).map(([ingredientId, amount], index) => {
        const fallback = DEFAULT_INGREDIENTS.find(item => item.id === ingredientId) || DEFAULT_INGREDIENTS[index] || {}
        const current = existingById.get(ingredientId) || fallback
        return normalizeIngredient({
          ...current,
          id: ingredientId,
          amount,
        }, fallback, index)
      })

      this.activeFlavorGoal = goal.id
      this.activeRecipe = 'custom'
      this.activeSavedRecipeId = ''
      this.timer.minutes = normalizeTimerMinutes(goal.timerMinutes, this.timer.minutes)
      if (!this.timer.running) {
        this.timer.remainingSeconds = this.timer.minutes * 60
      }

      eventBus.emit('apps:acoustic-zen:apply_flavor_goal', {
        goalId: goal.id,
        minutes: this.timer.minutes,
      })

      this.persist()
      return true
    },
    addIngredient (rawName = 'New Ingredient', rawAmount = 50) {
      const ingredient = {
        id: createIngredientId(),
        name: asText(rawName, 'New Ingredient'),
        amount: clamp(rawAmount, 0, 100),
        color: '#9ab5d6',
      }

      this.ingredients.push(ingredient)
      this.activeRecipe = 'custom'
      this.ingredientAddCount += 1

      eventBus.emit('apps:acoustic-zen:add_ingredient', {
        ingredientId: ingredient.id,
        name: ingredient.name,
        amount: ingredient.amount,
      })

      this.persist()
      return ingredient
    },
    renameIngredient (ingredientId = '', rawName = '') {
      const target = this.ingredients.find(item => item.id === ingredientId)
      if (!target) {
        return false
      }

      const name = asText(rawName)
      if (!name || name === target.name) {
        return false
      }

      target.name = name
      this.activeRecipe = 'custom'
      this.ingredientRenameCount += 1

      eventBus.emit('apps:acoustic-zen:rename_ingredient', {
        ingredientId,
        name,
      })

      this.persist()
      return true
    },
    removeIngredient (ingredientId = '') {
      const before = this.ingredients.length
      this.ingredients = this.ingredients.filter(item => item.id !== ingredientId)

      if (before === this.ingredients.length) {
        return false
      }

      this.activeRecipe = 'custom'
      this.ingredientDeleteCount += 1

      eventBus.emit('apps:acoustic-zen:remove_ingredient', {
        ingredientId,
      })

      this.persist()
      return true
    },
    applyRecipeTemplate (recipeId = '') {
      const recipe = this.recipeTemplates[recipeId]
      if (!recipe) {
        return false
      }

      this.ingredients = normalizeIngredients(recipe.ingredients, DEFAULT_INGREDIENTS)
      this.activeRecipe = recipe.id
      this.activeSavedRecipeId = ''
      this.activeFlavorGoal = goalForRecipe(recipe.id)
      this.timer.minutes = normalizeTimerMinutes(recipe.timerMinutes, this.timer.minutes)
      if (!this.timer.running) {
        this.timer.remainingSeconds = this.timer.minutes * 60
      }

      this.recipeApplyCount += 1

      eventBus.emit('apps:acoustic-zen:apply_recipe_template', {
        recipeId: recipe.id,
        timerMinutes: this.timer.minutes,
      })

      this.persist()
      return true
    },
    setTemplateCookMinutes (recipeId = '', rawMinutes = 35, source = 'template_option') {
      const recipe = this.recipeTemplates[recipeId]
      if (!recipe) {
        return null
      }

      const minutes = normalizeTimerMinutes(rawMinutes, recipe.timerMinutes)
      if (minutes === recipe.timerMinutes) {
        return minutes
      }

      recipe.timerMinutes = minutes

      if (this.activeRecipe === recipeId) {
        this.timer.minutes = minutes
        this.timer.remainingSeconds = this.timer.running
          ? clamp(this.timer.remainingSeconds, 0, minutes * 60)
          : minutes * 60
      }

      eventBus.emit('apps:acoustic-zen:set_template_timer_option', {
        recipeId,
        minutes,
        source,
      })

      this.persist()
      return minutes
    },
    setTimerMinutes (rawMinutes = 35, source = 'dial') {
      const minutes = clamp(rawMinutes, 5, 120)
      if (minutes === this.timer.minutes && !this.timer.running) {
        return minutes
      }

      const oldTotalSeconds = this.timer.minutes * 60
      const elapsedSeconds = oldTotalSeconds - this.timer.remainingSeconds
      const elapsedRatio = clamp(elapsedSeconds / oldTotalSeconds, 0, 1)

      this.timer.minutes = minutes
      const newTotalSeconds = minutes * 60
      const newRemainingSeconds = clamp(newTotalSeconds - Math.round(elapsedRatio * newTotalSeconds), 0, newTotalSeconds)
      this.timer.remainingSeconds = newRemainingSeconds

      let phases = null
      if (this.activeSavedRecipeId) {
        const recipe = this.savedRecipes.find(r => r.id === this.activeSavedRecipeId)
        if (recipe && Array.isArray(recipe.phases) && recipe.phases.length > 0) {
          phases = recipe.phases
        }
      }
      if (!phases) {
        const template = PHASE_TEMPLATES[this.activeRecipe] || PHASE_TEMPLATES.general
        if (template && template.phases && template.phases.length > 0) {
          phases = template.phases
        }
      }

      if (phases && phases.length > 0) {
        const newElapsedSeconds = newTotalSeconds - newRemainingSeconds
        let cursor = 0
        let foundPhase = false
        for (const [i, phase] of phases.entries()) {
          const phaseSeconds = phase.minutes * 60
          if (newElapsedSeconds < cursor + phaseSeconds) {
            this.timer.currentPhaseIndex = i
            this.timer.currentPhaseSeconds = phaseSeconds - (newElapsedSeconds - cursor)
            foundPhase = true
            break
          }
          cursor += phaseSeconds
        }
        if (!foundPhase) {
          this.timer.currentPhaseIndex = phases.length - 1
          this.timer.currentPhaseSeconds = 0
        }
      }

      eventBus.emit('apps:acoustic-zen:set_timer_minutes', {
        minutes,
        source,
        running: this.timer.running,
      })

      this.persist()
      return minutes
    },
    startTimer () {
      if (this.timer.running) {
        return false
      }

      if (this.timer.remainingSeconds <= 0) {
        this.timer.remainingSeconds = this.timer.minutes * 60
      }

      this.timer.running = true
      this.timer.lastStartedAt = new Date().toISOString()
      this.timer.lastTickAt = this.timer.lastStartedAt
      this.timerStartCount += 1

      eventBus.emit('apps:acoustic-zen:start_cook_timer', {
        minutes: this.timer.minutes,
        remainingSeconds: this.timer.remainingSeconds,
      })

      clearTimerHandle()
      timerHandle = setInterval(() => {
        this.onTimerTick()
      }, 1000)

      this.persist()
      return true
    },
    pauseTimer () {
      if (!this.timer.running) {
        return false
      }

      this.timer.running = false
      this.timerPauseCount += 1
      clearTimerHandle()

      eventBus.emit('apps:acoustic-zen:pause_cook_timer', {
        remainingSeconds: this.timer.remainingSeconds,
      })

      this.persist()
      return true
    },
    resetTimer () {
      this.timer.running = false
      this.timer.remainingSeconds = this.timer.minutes * 60
      this.timer.lastTickAt = new Date().toISOString()
      // Reset phase tracking when timer is reset
      this.timer.currentPhaseIndex = 0
      this.timer.currentPhaseSeconds = 0
      this.timer.phaseCookingStarted = false
      this.timerResetCount += 1
      clearTimerHandle()

      eventBus.emit('apps:acoustic-zen:reset_cook_timer', {
        minutes: this.timer.minutes,
      })

      this.persist()
      return true
    },
    onTimerTick () {
      if (!this.timer.running) {
        return
      }

      const next = Math.max(0, Number(this.timer.remainingSeconds || 0) - 1)
      this.timer.remainingSeconds = next
      this.timer.lastTickAt = new Date().toISOString()

      if (next === 300) {
        eventBus.emit('apps:acoustic-zen:simmer_zone_enter', {
          remainingSeconds: next,
        })
      }

      if (next <= 0) {
        this.timer.running = false
        this.timerFinishCount += 1
        clearTimerHandle()

        eventBus.emit('apps:acoustic-zen:cook_timer_finished', {
          at: new Date().toISOString(),
        })

        this.persist()
      }
    },
    saveRecipe (rawName = '') {
      const name = asText(rawName)
      if (!name) {
        return null
      }

      const recipe = {
        id: createRecipeId(),
        name,
        timerMinutes: this.timer.minutes,
        ingredients: this.ingredients.map(item => cloneIngredient(item)),
        createdAt: new Date().toISOString(),
      }

      this.savedRecipes.unshift(recipe)
      this.savedRecipes = normalizeSavedRecipes(this.savedRecipes)
      this.activeRecipe = 'saved'
      this.activeSavedRecipeId = recipe.id
      this.recipeSaveCount += 1

      eventBus.emit('apps:acoustic-zen:save_recipe', {
        recipeId: recipe.id,
        name: recipe.name,
        ingredientCount: recipe.ingredients.length,
      })

      this.persist()
      return recipe
    },
    setRecipeCookMinutes (recipeId = '', rawMinutes = 35, source = 'recipe_option') {
      const target = this.savedRecipes.find(item => item.id === recipeId)
      if (!target) {
        return null
      }

      const minutes = normalizeTimerMinutes(rawMinutes, target.timerMinutes)
      if (minutes === target.timerMinutes) {
        return minutes
      }

      target.timerMinutes = minutes

      const shouldSyncTimer = this.activeRecipe === 'saved' && this.activeSavedRecipeId === target.id
      if (shouldSyncTimer) {
        this.timer.minutes = minutes
        this.timer.remainingSeconds = this.timer.running
          ? clamp(this.timer.remainingSeconds, 0, minutes * 60)
          : minutes * 60
      }

      eventBus.emit('apps:acoustic-zen:set_recipe_timer_option', {
        recipeId: target.id,
        minutes,
        source,
      })

      this.persist()
      return minutes
    },
    createEmptyRecipe (rawName = 'New Recipe') {
      const recipe = {
        id: createRecipeId(),
        name: asText(rawName, 'New Recipe'),
        timerMinutes: this.timer.minutes,
        ingredients: [],
        createdAt: new Date().toISOString(),
      }

      this.savedRecipes.unshift(recipe)
      this.savedRecipes = normalizeSavedRecipes(this.savedRecipes)
      this.recipeCreateCount += 1

      eventBus.emit('apps:acoustic-zen:create_empty_recipe', {
        recipeId: recipe.id,
        name: recipe.name,
      })

      this.persist()
      return recipe
    },
    loadRecipe (recipeId = '') {
      const target = this.savedRecipes.find(item => item.id === recipeId)
      if (!target) {
        return false
      }

      this.ingredients = normalizeIngredients(target.ingredients, DEFAULT_INGREDIENTS, { allowEmpty: true })
      this.timer.minutes = normalizeTimerMinutes(target.timerMinutes, this.timer.minutes)
      if (!this.timer.running) {
        this.timer.remainingSeconds = this.timer.minutes * 60
      }

      // Reset phase state when loading a new recipe
      // Set currentPhaseSeconds to 0 to trigger fresh start in startPhaseCooking
      this.timer.currentPhaseIndex = 0
      this.timer.currentPhaseSeconds = 0
      this.timer.phaseCookingStarted = false

      this.activeRecipe = 'saved'
      this.activeSavedRecipeId = target.id
      this.activeFlavorGoal = nearestFlavorGoalId(this.ingredients)
      this.recipeLoadCount += 1

      eventBus.emit('apps:acoustic-zen:load_recipe', {
        recipeId: target.id,
        ingredientCount: this.ingredients.length,
      })

      this.persist()
      return true
    },
    renameRecipe (recipeId = '', rawName = '') {
      const target = this.savedRecipes.find(item => item.id === recipeId)
      if (!target) {
        return false
      }

      const name = asText(rawName)
      if (!name || name === target.name) {
        return false
      }

      target.name = name
      this.recipeRenameCount += 1

      eventBus.emit('apps:acoustic-zen:rename_recipe', {
        recipeId,
        name,
      })

      this.persist()
      return true
    },
    deleteRecipe (recipeId = '') {
      const before = this.savedRecipes.length
      this.savedRecipes = this.savedRecipes.filter(item => item.id !== recipeId)
      if (before === this.savedRecipes.length) {
        return false
      }

      if (this.activeSavedRecipeId === recipeId) {
        this.activeSavedRecipeId = ''
        if (this.activeRecipe === 'saved') {
          this.activeRecipe = 'custom'
        }
      }

      this.recipeDeleteCount += 1

      eventBus.emit('apps:acoustic-zen:delete_recipe', {
        recipeId,
      })

      this.persist()
      return true
    },
    teardown () {
      this.timer.running = false
      clearTimerHandle()
      this.stopAllMultiTimers()
    },
    addMultiTimer (label = 'New Timer', rawMinutes = 5) {
      const minutes = clamp(rawMinutes, 1, 120)
      const newTimer = {
        id: createTimerId(),
        label,
        minutes,
        remainingSeconds: minutes * 60,
        running: false,
        createdAt: new Date().toISOString(),
      }
      this.multiTimers.push(newTimer)
      eventBus.emit('apps:acoustic-zen:add_multi_timer', {
        timerId: newTimer.id,
        label: newTimer.label,
        minutes: newTimer.minutes,
      })
      this.persist()
      return newTimer
    },
    startMultiTimer (timerId) {
      const timer = this.multiTimers.find(t => t.id === timerId)
      if (!timer || timer.running) {
        return false
      }
      if (timer.remainingSeconds <= 0) {
        timer.remainingSeconds = timer.minutes * 60
      }
      timer.running = true
      timer.lastStartedAt = new Date().toISOString()
      multiTimerHandles[timerId] = setInterval(() => {
        this.tickMultiTimer(timerId)
      }, 1000)
      eventBus.emit('apps:acoustic-zen:start_multi_timer', { timerId })
      this.persist()
      return true
    },
    pauseMultiTimer (timerId) {
      const timer = this.multiTimers.find(t => t.id === timerId)
      if (!timer || !timer.running) {
        return false
      }
      timer.running = false
      clearMultiTimerHandle(timerId)
      eventBus.emit('apps:acoustic-zen:pause_multi_timer', { timerId })
      this.persist()
      return true
    },
    resetMultiTimer (timerId) {
      const timer = this.multiTimers.find(t => t.id === timerId)
      if (!timer) {
        return false
      }
      timer.running = false
      timer.remainingSeconds = timer.minutes * 60
      clearMultiTimerHandle(timerId)
      eventBus.emit('apps:acoustic-zen:reset_multi_timer', { timerId })
      this.persist()
      return true
    },
    tickMultiTimer (timerId) {
      const timer = this.multiTimers.find(t => t.id === timerId)
      if (!timer || !timer.running) {
        return
      }
      timer.remainingSeconds = Math.max(0, timer.remainingSeconds - 1)
      if (timer.remainingSeconds <= 0) {
        timer.running = false
        clearMultiTimerHandle(timerId)
        eventBus.emit('apps:acoustic-zen:multi_timer_finished', {
          timerId,
          label: timer.label,
          at: new Date().toISOString(),
        })
        this.persist()
      }
    },
    removeMultiTimer (timerId) {
      const before = this.multiTimers.length
      this.multiTimers = this.multiTimers.filter(t => t.id !== timerId)
      if (before !== this.multiTimers.length) {
        clearMultiTimerHandle(timerId)
        eventBus.emit('apps:acoustic-zen:remove_multi_timer', { timerId })
        this.persist()
        return true
      }
      return false
    },
    updateMultiTimerLabel (timerId, newLabel) {
      const timer = this.multiTimers.find(t => t.id === timerId)
      if (!timer) {
        return false
      }
      timer.label = newLabel
      this.persist()
      return true
    },
    updateMultiTimerMinutes (timerId, newMinutes) {
      const timer = this.multiTimers.find(t => t.id === timerId)
      if (!timer) {
        return false
      }
      timer.minutes = clamp(newMinutes, 1, 120)
      if (!timer.running) {
        timer.remainingSeconds = timer.minutes * 60
      }
      this.persist()
      return true
    },
    stopAllMultiTimers () {
      for (const timer of this.multiTimers) {
        timer.running = false
      }
      clearAllMultiTimers()
      this.persist()
    },

    // ===== Phase Management =====
    addPhase (recipeId = '', phaseData = {}) {
      const recipe = this.savedRecipes.find(r => r.id === recipeId)
      if (!recipe) {
        return null
      }

      if (!Array.isArray(recipe.phases)) {
        recipe.phases = []
      }

      const newPhase = {
        id: createPhaseId(),
        label: asText(phaseData.label, 'New Phase'),
        minutes: clamp(phaseData.minutes, 1, 120),
        description: asText(phaseData.description, ''),
      }

      recipe.phases.push(newPhase)
      recipe.timerMinutes = getTotalPhaseMinutes(recipe.phases)
      eventBus.emit('apps:acoustic-zen:add_phase', {
        recipeId,
        phaseId: newPhase.id,
        label: newPhase.label,
      })
      this.persist()
      return newPhase
    },

    removePhase (recipeId = '', phaseId = '') {
      const recipe = this.savedRecipes.find(r => r.id === recipeId)
      if (!recipe || !Array.isArray(recipe.phases)) {
        return false
      }

      const before = recipe.phases.length
      recipe.phases = recipe.phases.filter(p => p.id !== phaseId)

      if (before === recipe.phases.length) {
        return false
      }

      recipe.timerMinutes = getTotalPhaseMinutes(recipe.phases)
      this.persist()
      return true
    },

    updatePhase (recipeId = '', phaseId = '', patch = {}) {
      const recipe = this.savedRecipes.find(r => r.id === recipeId)
      if (!recipe || !Array.isArray(recipe.phases)) {
        return null
      }

      const phase = recipe.phases.find(p => p.id === phaseId)
      if (!phase) {
        return null
      }

      if (patch.label !== undefined) {
        phase.label = asText(patch.label, phase.label)
      }
      if (patch.minutes !== undefined) {
        phase.minutes = clamp(patch.minutes, 1, 120)
      }
      if (patch.description !== undefined) {
        phase.description = asText(patch.description, phase.description)
      }

      recipe.timerMinutes = getTotalPhaseMinutes(recipe.phases)
      eventBus.emit('apps:acoustic-zen:update_phase', {
        recipeId,
        phaseId,
        patch,
      })
      this.persist()
      return phase
    },

    updatePhaseConfig (recipeId = '', phases = [], totalMinutes = 0) {
      const recipe = this.savedRecipes.find(r => r.id === recipeId)
      if (!recipe) {
        return false
      }

      recipe.phases = phases.map(p => clonePhase(p))
      recipe.timerMinutes = totalMinutes || getTotalPhaseMinutes(recipe.phases)
      eventBus.emit('apps:acoustic-zen:update_phase_config', {
        recipeId,
        phaseCount: recipe.phases.length,
      })
      this.persist()
      return true
    },

    applyPhaseTemplate (recipeId = '', templateType = 'general') {
      const recipe = this.savedRecipes.find(r => r.id === recipeId)
      if (!recipe) {
        return false
      }

      const template = PHASE_TEMPLATES[templateType]
      if (!template) {
        return false
      }

      recipe.phases = template.phases.map(p => clonePhase(p))
      recipe.templateType = templateType
      recipe.timerMinutes = getTotalPhaseMinutes(recipe.phases)
      if (!this.timer.running) {
        this.timer.remainingSeconds = recipe.timerMinutes * 60
      }
      eventBus.emit('apps:acoustic-zen:apply_phase_template', {
        recipeId,
        templateType,
        phaseCount: recipe.phases.length,
      })
      this.persist()
      return true
    },

    startCookingWithPhases (recipeId = '') {
      const recipe = this.savedRecipes.find(r => r.id === recipeId)
      if (!recipe || !Array.isArray(recipe.phases) || recipe.phases.length === 0) {
        return false
      }

      this.loadRecipe(recipeId)

      this.timer.minutes = recipe.timerMinutes
      this.timer.remainingSeconds = recipe.timerMinutes * 60
      this.timer.running = false
      this.timer.currentPhaseIndex = 0
      this.timer.currentPhaseSeconds = recipe.phases[0].minutes * 60

      this.persist()
      return true
    },

    advanceToNextPhase () {
      const recipe = this.savedRecipes.find(r => r.id === this.activeSavedRecipeId)
      if (!recipe || !Array.isArray(recipe.phases)) {
        return false
      }

      const nextIndex = (this.timer.currentPhaseIndex || 0) + 1
      if (nextIndex >= recipe.phases.length) {
        this.timer.running = false
        this.timer.currentPhaseIndex = recipe.phases.length - 1
        this.timer.currentPhaseSeconds = 0
        return false
      }

      this.timer.currentPhaseIndex = nextIndex
      this.timer.currentPhaseSeconds = recipe.phases[nextIndex].minutes * 60
      this.persist()
      return true
    },

    onCookTimerTick () {
      if (!this.timer.running) {
        return
      }

      this.timer.remainingSeconds = Math.max(0, this.timer.remainingSeconds - 1)
      this.timer.currentPhaseSeconds = Math.max(0, (this.timer.currentPhaseSeconds || 0) - 1)

      if (this.timer.currentPhaseSeconds <= 0) {
        // Get phases from saved recipe or template
        let phases = null

        if (this.activeSavedRecipeId) {
          const recipe = this.savedRecipes.find(r => r.id === this.activeSavedRecipeId)
          if (recipe && Array.isArray(recipe.phases)) {
            phases = recipe.phases
          }
        }

        if (!phases) {
          const template = PHASE_TEMPLATES[this.activeRecipe] || PHASE_TEMPLATES.general
          if (template && template.phases) {
            phases = template.phases
          }
        }

        if (phases && Array.isArray(phases)) {
          const currentIndex = this.timer.currentPhaseIndex || 0
          if (currentIndex < phases.length - 1) {
            this.timer.currentPhaseIndex = currentIndex + 1
            this.timer.currentPhaseSeconds = phases[currentIndex + 1].minutes * 60
            this.persist()
            eventBus.emit('apps:acoustic-zen:phase_advanced', {
              phaseIndex: this.timer.currentPhaseIndex,
              phaseLabel: phases[this.timer.currentPhaseIndex]?.label,
            })
          } else {
            this.timer.running = false
            this.timerFinishCount += 1
            clearTimerHandle()
            eventBus.emit('apps:acoustic-zen:cook_timer_finished', {
              at: new Date().toISOString(),
            })
            this.persist()
            return
          }
        }
      }

      if (this.timer.remainingSeconds <= 0) {
        this.timer.running = false
        this.timerFinishCount += 1
        clearTimerHandle()
        eventBus.emit('apps:acoustic-zen:cook_timer_finished', {
          at: new Date().toISOString(),
        })
        this.persist()
      }
    },

    startPhaseCooking () {
      if (this.timer.running) {
        return false
      }

      // Get phases from saved recipe or template
      let phases = null
      let recipeName = 'Recipe'

      if (this.activeSavedRecipeId) {
        const recipe = this.savedRecipes.find(r => r.id === this.activeSavedRecipeId)
        if (recipe && Array.isArray(recipe.phases) && recipe.phases.length > 0) {
          phases = recipe.phases
          recipeName = recipe.name
        }
      }

      // Fallback to template phases
      if (!phases) {
        const template = PHASE_TEMPLATES[this.activeRecipe] || PHASE_TEMPLATES.general
        if (template && template.phases && template.phases.length > 0) {
          phases = template.phases
          recipeName = template.name
        }
      }

      // If no phases available, fallback to regular timer
      if (!phases || phases.length === 0) {
        return this.startTimer()
      }

      // CRITICAL FIX: Determine if this is a fresh start or a resume after pause
      const isFreshStart = !this.timer.phaseCookingStarted
        || this.timer.currentPhaseSeconds === 0
        || this.timer.currentPhaseIndex < 0
        || this.timer.currentPhaseIndex >= phases.length

      // For fresh starts, ALWAYS initialize to the first phase
      if (isFreshStart) {
        this.timer.currentPhaseIndex = 0
        this.timer.currentPhaseSeconds = phases[0].minutes * 60
        this.timer.phaseCookingStarted = true
      }

      if (this.timer.remainingSeconds <= 0) {
        this.timer.remainingSeconds = this.timer.minutes * 60
      }

      this.timer.running = true
      this.timer.lastStartedAt = new Date().toISOString()
      this.timer.lastTickAt = this.timer.lastStartedAt
      this.timerStartCount += 1

      eventBus.emit('apps:acoustic-zen:start_phase_cooking', {
        recipeName,
        totalPhases: phases.length,
        currentPhaseIndex: this.timer.currentPhaseIndex,
      })
      eventBus.emit('apps:acoustic-zen:start_cook_timer', {
        minutes: this.timer.minutes,
        remainingSeconds: this.timer.remainingSeconds,
      })

      clearTimerHandle()
      timerHandle = setInterval(() => {
        this.onCookTimerTick()
      }, 1000)

      this.persist()
      return true
    },
  },
})

eventBus.on('controller:collect', ({ app }) => {
  if (app !== 'acoustic-zen') {
    return
  }

  const store = useAcousticZenStore()

  eventBus.emit('task:collected', {
    app: 'acoustic-zen',
    state: {
      ingredientCount: store.ingredientCount,
      totalCookingMinutes: store.totalCookingMinutes,
      activeRecipe: store.activeRecipe,
      activeFlavorGoal: store.activeFlavorGoal,
      timerMinutes: store.timer.minutes,
      timerRemainingSeconds: store.timer.remainingSeconds,
      timerRunning: store.timer.running,
      simmerFactor: Number(store.simmerFactor.toFixed(3)),
      currentCookPhaseId: store.currentCookPhase?.id || '',
      recipeCount: store.recipeCount,
      dominantIngredientId: store.dominantIngredient?.id || '',
      boardViewCount: store.boardViewCount,
      recipeApplyCount: store.recipeApplyCount,
      recipeSaveCount: store.recipeSaveCount,
      recipeLoadCount: store.recipeLoadCount,
      recipeRenameCount: store.recipeRenameCount,
      recipeDeleteCount: store.recipeDeleteCount,
      recipeCreateCount: store.recipeCreateCount,
      ingredientAddCount: store.ingredientAddCount,
      ingredientRenameCount: store.ingredientRenameCount,
      ingredientDeleteCount: store.ingredientDeleteCount,
      ingredientAdjustCount: store.ingredientAdjustCount,
      timerStartCount: store.timerStartCount,
      timerPauseCount: store.timerPauseCount,
      timerResetCount: store.timerResetCount,
      timerFinishCount: store.timerFinishCount,
    },
  })
})
