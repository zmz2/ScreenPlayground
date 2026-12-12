import { createSessionRng, pickByRng, randomFloat, randomInt, shuffleByRng } from '@/shared/utils/sessionRandom'

const cuisineThemes = [
  {
    id: 'weekday-comfort',
    label: 'Weekday Warm Pan Night',
    accent: '#d07c4a',
    deskNote: 'Tonight prioritize dishes that can be cooked within 30 minutes. Link portions with grocery list first.',
    pantryTip: 'Half box of butter and a bag of spinach in fridge. Items expiring soon are pinned to top.',
    focusWords: ['Hot pan', 'Reduce sauce', 'Prep ahead', 'Final seasoning'],
  },
  {
    id: 'weekend-brunch',
    label: 'Weekend Brunch',
    accent: '#b85d56',
    deskNote: 'This round focuses more on plating and review notes. Good for adding inspiration stickers while cooking.',
    pantryTip: 'Butter, honey, and lemon in baking drawer. Good for a sweet-savory pairing.',
    focusWords: ['Low temp sear', 'Step timing', 'Plating', 'Marinate ahead'],
  },
  {
    id: 'meal-prep',
    label: 'Meal Prep Plan',
    accent: '#5d7f68',
    deskNote: 'This round prioritizes recipes that reheat well. Focus on portion conversion and grocery summary consistency.',
    pantryTip: 'Chicken thighs and corn in freezer. Good for two-day meal prep.',
    focusWords: ['Portion', 'Reheat', 'Make two meals at once', 'Leave some crunch'],
  },
  {
    id: 'garden-light',
    label: 'Light Garden Table',
    accent: '#72845b',
    deskNote: 'Better for light vegetables and low-oil cooking. Focus on correspondence between inspiration board and recipe cards.',
    pantryTip: 'Avocado, pumpkin, and cherry tomatoes in fruit basket. Try to keep color variety in the list.',
    focusWords: ['Keep crunch', 'Light toss', 'Fresh herbs', 'Top with nuts at end'],
  },
]

const palettePool = [
  ['#f3dccb', '#8d4f3f'],
  ['#f0dfb5', '#8b6a2d'],
  ['#d7e7d4', '#476b4f'],
  ['#dbe5ef', '#4e6484'],
  ['#eed8df', '#9b586f'],
  ['#e5dac8', '#725844'],
]

const recipeBlueprints = [
  {
    id: 'caramel-chicken',
    cuisine: 'Home Style Western',
    mealSlots: ['Dinner', 'Lunch box'],
    difficultyOptions: ['Easy', 'Standard'],
    titleVariants: ['Caramelized Onion Chicken Leg Rice', 'Onion Chicken Leg Pan Rice'],
    subtitlePool: ['One-pan dish, perfect for quick dinner after work.', 'Softer onions first, then add chicken legs for extra sweetness.'],
    tags: ['One-pan', 'Lunch box', 'Chicken'],
    notePool: ['Next time try replacing rice with potato cubes for more texture.', 'Onions extra 2 minutes, sweetness will be more pronounced.'],
    originPool: ['Handwritten note organization', 'Friend dinner inspiration', 'Weekend batch prep'],
    inspirationPool: ['Caramelized pan sauce vibe', 'Great with a cup of oolong tea', 'Leave some sauce in the bento box'],
    ingredientDefs: [
      { name: 'Chicken Leg', unit: 'pc', category: 'Protein', min: 2, max: 4, digits: 0 },
      { name: 'Onion', unit: 'pc', category: 'Vegetable', min: 1, max: 2, digits: 0 },
      { name: 'Rice', unit: 'bowl', category: 'Main', min: 2, max: 4, digits: 0 },
      { name: 'Soy Sauce', unit: 'ml', category: 'Condiment', min: 18, max: 28, digits: 0 },
      { name: 'Honey', unit: 'g', category: 'Condiment', min: 8, max: 16, digits: 0 },
    ],
    steps: [
      { title: 'Prep & Layout', body: 'Pat chicken legs dry, season with salt and pepper. Slice onions into thin strips.', duration: [4, 6] },
      { title: 'Sauté Onions', body: 'Cook onions until golden edges, leave some sweetness in the pan.', duration: [6, 8] },
      { title: 'Sear Chicken & Reduce', body: 'Sear chicken legs on both sides, add soy sauce and honey, simmer to coat.', duration: [8, 10] },
      { title: 'Plate & Finish', body: 'Slice chicken and arrange on rice, drizzle remaining sauce from pan.', duration: [2, 4] },
    ],
  },
  {
    id: 'miso-salmon',
    cuisine: 'Light Japanese',
    mealSlots: ['Dinner', 'Weekend'],
    difficultyOptions: ['Standard'],
    titleVariants: ['Yuzu Miso Salmon', 'Miso Yuzu Peel Grilled Salmon'],
    subtitlePool: ['Great as a weekend main dish, can also be split into bento sides.', 'Works in oven or air fryer, focus on crispy top.', 'Great for weekend large portions, can also be split into bento sides.'],
    tags: ['Oven', 'Fish', 'Weekend'],
    notePool: ['Do not spread miso too thick, or color will be too dark.', 'Yuzu peel can be added after baking for cleaner aroma.'],
    originPool: ['Weekend table notes', 'Oven batch cooking', 'Fish review card'],
    inspirationPool: ['Caramelized edges vs yuzu aroma contrast', 'Great with creamy mashed potatoes', 'Rest 2 min before cutting after baking'],
    ingredientDefs: [
      { name: 'Salmon', unit: 'pc', category: 'Protein', min: 2, max: 3, digits: 0 },
      { name: 'White Miso', unit: 'g', category: 'Condiment', min: 22, max: 34, digits: 0 },
      { name: 'Honey', unit: 'g', category: 'Condiment', min: 10, max: 18, digits: 0 },
      { name: 'Yuzu Peel', unit: 'g', category: 'Spice', min: 4, max: 8, digits: 0 },
      { name: 'Asparagus', unit: 'stalk', category: 'Vegetable', min: 6, max: 10, digits: 0 },
    ],
    steps: [
      { title: 'Mix Miso Sauce', body: 'Mix white miso and honey, add a touch of yuzu peel at end.', duration: [3, 5] },
      { title: 'Coat Fish', body: 'Spread sauce evenly on salmon, leave some edges for browning.', duration: [4, 5] },
      { title: 'High Temp Roast', body: 'Roast with asparagus until surface is slightly charred and edges are bubbling.', duration: [10, 13] },
      { title: 'Rest & Finish', body: 'Rest after baking, add more yuzu peel and sea salt.', duration: [2, 3] },
    ],
  },
  {
    id: 'mushroom-pasta',
    cuisine: 'Creamy Italian',
    mealSlots: ['Dinner', 'Lunch'],
    difficultyOptions: ['Easy', 'Standard'],
    titleVariants: ['Mushroom Cream Pasta', 'Pan Mushroom Cream Pasta'],
    subtitlePool: ['Light cream flavor, Mushroom browning is more important.', 'Great for using up leftover mushrooms and cream.'],
    tags: ['Pasta', 'Creamy', 'Quick'],
    notePool: ['Save some pasta water, needed for adjusting consistency.', 'Black pepper can be added in two batches for better aroma at end.'],
    originPool: ['Weeknight dinner draft', 'Cream leftover rescue', 'Quick comfort dish'],
    inspirationPool: ['Leave black pepper texture on white plate', 'Great with crispy lettuce', 'Mushroom must be seared until releasing water first'],
    ingredientDefs: [
      { name: 'Pasta', unit: 'g', category: 'Main', min: 180, max: 260, digits: 0 },
      { name: 'Mushroom', unit: 'g', category: 'Vegetable', min: 180, max: 280, digits: 0 },
      { name: 'Cream', unit: 'ml', category: 'Dairy', min: 90, max: 150, digits: 0 },
      { name: 'Garlic', unit: 'clove', category: 'Spice', min: 2, max: 4, digits: 0 },
      { name: 'Parmesan', unit: 'g', category: 'Dairy', min: 16, max: 28, digits: 0 },
    ],
    steps: [
      { title: 'Cook Pasta', body: 'Cook pasta until al dente, save a cup of pasta water.', duration: [8, 10] },
      { title: 'Brown Mushroom', body: 'Do not flip mushroom too soon, sear until golden then add garlic.', duration: [6, 8] },
      { title: 'Emulsify Cream', body: 'Add cream and pasta water, whisk sauce until smooth.', duration: [3, 5] },
      { title: 'Toss & Finish', body: 'Return pasta to pan, toss with parmesan, add black pepper at end.', duration: [2, 4] },
    ],
  },
  {
    id: 'tofu-stew',
    cuisine: 'Light Stew',
    mealSlots: ['Dinner', 'Light'],
    difficultyOptions: ['Easy'],
    titleVariants: ['Tomato Tofu Stew', 'Basil Tomato Tofu Pot'],
    subtitlePool: ['Slightly sweet and sour, great with crusty bread.', 'Cut tofu in large chunks for more satisfaction after reducing.'],
    tags: ['Vegetarian', 'Stew', 'Tomato'],
    notePool: ['Add basil at the end to preserve color and aroma.', 'If tomatoes are too sour, add a bit of sugar to balance.'],
    originPool: ['Fridge clearing plan', 'Light dinner card', 'Vegetarian notes'],
    inspirationPool: ['Tomato red should show at pan edges', 'Wooden spoon and clay pot make better visuals', 'Great with garlic bread'],
    ingredientDefs: [
      { name: 'Firm Tofu', unit: 'block', category: 'Protein', min: 1, max: 2, digits: 0 },
      { name: 'Tomato', unit: 'pc', category: 'Vegetable', min: 3, max: 5, digits: 0 },
      { name: 'Basil Leaves', unit: 'leaf', category: 'Spice', min: 6, max: 12, digits: 0 },
      { name: 'Garlic', unit: 'clove', category: 'Spice', min: 2, max: 4, digits: 0 },
      { name: 'Olive Oil', unit: 'ml', category: 'Condiment', min: 12, max: 20, digits: 0 },
    ],
    steps: [
      { title: 'Prepare Tomato Base', body: 'Sauté garlic first, add chopped tomatoes and cook until releasing juice.', duration: [5, 7] },
      { title: 'Add Tofu', body: 'Gently add tofu, do not over-stir, keep edges intact.', duration: [4, 5] },
      { title: 'Slow Simmer', body: 'Let tomato sauce slowly coat tofu over low heat, add salt at end.', duration: [7, 10] },
      { title: 'Herb Finish', body: 'Tear basil leaves before turning off heat, cover and steep 1 min.', duration: [1, 2] },
    ],
  },
  {
    id: 'pumpkin-salad',
    cuisine: 'Salad Bowl',
    mealSlots: ['Lunch', 'Light'],
    difficultyOptions: ['Easy'],
    titleVariants: ['Herb Roasted Pumpkin Salad', 'Pumpkin Kale Warm Salad'],
    subtitlePool: ['Great for a colorful light dish platter.', 'Roast pumpkin until edges caramelize for pronounced flavor.'],
    tags: ['Salad', 'Roasted Veg', 'Light'],
    notePool: ['Add nuts at the end to prevent sogginess.', 'Do not mix dressing into leafy greens too early.'],
    originPool: ['Garden light food page', 'Low-effort dinner', 'Color palette practice'],
    inspirationPool: ['Warm orange should contrast with dark green', 'Great with honey mustard dressing', 'Arrange greens first, then hot pumpkin'],
    ingredientDefs: [
      { name: 'Pumpkin', unit: 'g', category: 'Vegetable', min: 280, max: 420, digits: 0 },
      { name: 'Kale', unit: 'g', category: 'Vegetable', min: 90, max: 160, digits: 0 },
      { name: 'Feta Cheese', unit: 'g', category: 'Dairy', min: 30, max: 52, digits: 0 },
      { name: 'Walnuts', unit: 'g', category: 'Dry Goods', min: 18, max: 32, digits: 0 },
      { name: 'Honey Mustard Dressing', unit: 'ml', category: 'Condiment', min: 22, max: 36, digits: 0 },
    ],
    steps: [
      { title: 'Roast Pumpkin', body: 'Toss pumpkin cubes with oil and salt, roast until edges are lightly charred.', duration: [14, 18] },
      { title: 'Prep Greens', body: 'Massage kale first to soften, leave some volume for plate structure.', duration: [2, 4] },
      { title: 'Assemble', body: 'Place hot pumpkin on greens, sprinkle cheese and walnuts.', duration: [3, 4] },
      { title: 'Drizzle at End', body: 'Drizzle dressing around edges, leave some white space on plate.', duration: [1, 2] },
    ],
  },
  {
    id: 'sesame-cold-noodle',
    cuisine: 'Cold Noodles',
    mealSlots: ['Lunch', 'Late Night'],
    difficultyOptions: ['Easy'],
    titleVariants: ['Sesame Cold Noodle Bowl', 'Sesame Cold Noodle Journal Version'],
    subtitlePool: ['Add sauce in two batches when mixing for even coating.', 'Very suitable as a low-barrier main dish on hot days.'],
    tags: ['Cold Noodles', 'Quick', 'Low Oil'],
    notePool: ['Cut cucumber into thin strips for fresher taste.', 'Do not add peanuts too early, preserving crunch is more important.'],
    originPool: ['Summer notes page', 'Cold noodle inspiration card', 'Quick lunch page'],
    inspirationPool: ['Sauce should cling to noodle folds', 'Great with a soft-boiled egg', 'Make cucumber strips stand up for photos'],
    ingredientDefs: [
      { name: 'Alkaline Noodles', unit: 'g', category: 'Main', min: 180, max: 260, digits: 0 },
      { name: 'Cucumber', unit: 'pc', category: 'Vegetable', min: 1, max: 2, digits: 0 },
      { name: 'Sesame Paste', unit: 'g', category: 'Condiment', min: 28, max: 42, digits: 0 },
      { name: 'Peanut Crumbles', unit: 'g', category: 'Dry Goods', min: 14, max: 24, digits: 0 },
      { name: 'Rice Vinegar', unit: 'ml', category: 'Condiment', min: 12, max: 18, digits: 0 },
    ],
    steps: [
      { title: 'Cook & Shock', body: 'Cook noodles, immediately rinse cold to keep elasticity and freshness.', duration: [7, 9] },
      { title: 'Mix Sesame Sauce', body: 'Gradually dilute sesame paste with warm water, add vinegar and a bit of sugar.', duration: [3, 4] },
      { title: 'Toss Noodles', body: 'Toss with half the sauce first, add second batch as needed to avoid too thick.', duration: [2, 4] },
      { title: 'Arrange Toppings', body: 'Add cucumber strips and peanuts last for clearer top layers.', duration: [1, 2] },
    ],
  },
]

const ocrBlueprints = [
  {
    title: 'Handwritten Tofu Skin Rolls',
    tags: ['OCR', 'Handwritten'],
    note: 'OCR recognized: 2 suspicious units found, recommend verifying rolling time.',
    ingredients: [
      { name: 'Tofu Skin', amount: 2, unit: 'sheet', category: 'Protein' },
      { name: 'Shiitake', amount: 8, unit: 'pc', category: 'Vegetable' },
      { name: 'Carrot', amount: 1, unit: 'pc', category: 'Vegetable' },
      { name: 'Soy Sauce', amount: 18, unit: 'ml', category: 'Condiment' },
    ],
    steps: [
      { title: 'Prep Filling', body: 'Cut shiitake and carrots into thin strips, sauté with a small amount of seasoning first.', durationMin: 6, tip: 'Filling should not be too wet.' },
      { title: 'Roll Tofu Skin', body: 'Spread filling on tofu skin, roll tightly from one side.', durationMin: 4, tip: 'Brush some starch water on edges to seal.' },
      { title: 'Pan Fry to Set', body: 'Pan fry until surface is crispy, add a bit more sauce to finish.', durationMin: 6, tip: 'Medium heat is enough, do not rush.' },
    ],
  },
  {
    title: 'Handwritten Yogurt Oat Bowl',
    tags: ['OCR', 'Breakfast'],
    note: 'OCR recognized: "g" and "ml" were written too close on paper, system automatically separated them.',
    ingredients: [
      { name: 'Oatmeal', amount: 60, unit: 'g', category: 'Main' },
      { name: 'Yogurt', amount: 180, unit: 'ml', category: 'Dairy' },
      { name: 'Blueberry', amount: 80, unit: 'g', category: 'Fruit' },
      { name: 'Honey', amount: 12, unit: 'g', category: 'Condiment' },
    ],
    steps: [
      { title: 'Base Layer', body: 'Mix oatmeal with yogurt, let sit briefly.', durationMin: 2, tip: 'Resting makes texture softer.' },
      { title: 'Arrange Fruit', body: 'Arrange blueberries and other fruits from outer rim inward.', durationMin: 3, tip: 'More color layers look better.' },
      { title: 'Drizzle Honey Last', body: 'Drizzle honey in a circle from center outward.', durationMin: 1, tip: 'Do not overuse.' },
    ],
  },
]

function wait (ms = 120) {
  return new Promise(resolve => setTimeout(resolve, ms))
}

function clone (value) {
  return JSON.parse(JSON.stringify(value ?? null))
}

function makeId (prefix = 'sketch-cook') {
  return `${prefix}-${Date.now()}-${Math.floor(sessionRng() * 0xff_ff_ff).toString(16).padStart(6, '0')}`
}

function recentIso (offsetHours = 0) {
  return new Date(Date.now() - offsetHours * 60 * 60 * 1000).toISOString()
}

function createSessionTag (theme, rng) {
  const prefix = pickByRng(['Journal Picks', 'Kitchen Picks', 'Meal Prep', 'Dinner Plan'], rng) || 'Journal Picks'
  const suffix = pickByRng(['Amber', 'Sage', 'Cream', 'Terra Cotta', 'Lemon'], rng) || 'Amber'
  return `${prefix}-${suffix}-${randomInt(12, 96, rng)}`
}

function round (value, digits = 1) {
  const factor = 10 ** digits
  return Math.round(Number(value || 0) * factor) / factor
}

function buildIngredient (definition, rng, recipeId) {
  const digits = Number(definition.digits || 0)
  const amount = digits > 0
    ? randomFloat(definition.min, definition.max, rng, digits)
    : randomInt(definition.min, definition.max, rng)
  return {
    id: makeId(`ing-${recipeId}`),
    name: definition.name,
    amount,
    baseAmount: amount,
    unit: definition.unit,
    category: definition.category,
  }
}

function buildRecipe (blueprint, index, rng, theme) {
  const recipeId = `${blueprint.id}-${index + 1}`
  const palette = pickByRng(palettePool, rng) || palettePool[0]
  const servings = randomInt(2, 5, rng)
  const title = pickByRng(blueprint.titleVariants, rng) || blueprint.titleVariants[0]
  return {
    id: recipeId,
    title,
    subtitle: pickByRng(blueprint.subtitlePool, rng) || '',
    cuisine: blueprint.cuisine,
    mealSlot: pickByRng(blueprint.mealSlots, rng) || blueprint.mealSlots[0] || 'Dinner',
    difficulty: pickByRng(blueprint.difficultyOptions, rng) || blueprint.difficultyOptions[0] || 'Easy',
    minutes: randomInt(18, 48, rng),
    servings,
    baseServings: servings,
    favoriteLevel: randomInt(0, 3, rng),
    tags: shuffleByRng([...blueprint.tags, theme.label.replace('Plan', '').replace('Table', ''), pickByRng(['Pan', 'Reheatable', 'Prep Ahead', 'Timed'], rng)], rng).slice(0, 4),
    fromOcr: false,
    ingredients: blueprint.ingredientDefs.map(definition => buildIngredient(definition, rng, recipeId)),
    steps: blueprint.steps.map((step, stepIndex) => ({
      id: makeId(`step-${recipeId}`),
      title: step.title,
      body: `${step.body} Today focus: ${pickByRng(theme.focusWords, rng) || 'Reduce sauce'}.`,
      durationMin: randomInt(step.duration[0], step.duration[1], rng),
      tip: pickByRng(['Do not overfill the pan edges.', 'Smell the noodle aroma first before deciding on seasoning.', 'If too much liquid, turn up heat for 20 seconds at end.', 'Wipe the plate edges clean before taking photos.'], rng),
      order: stepIndex + 1,
    })),
    note: pickByRng(blueprint.notePool, rng) || '',
    originLabel: pickByRng(blueprint.originPool, rng) || 'Inspiration Board',
    inspirationText: pickByRng(blueprint.inspirationPool, rng) || '',
    boardColor: palette[0],
    accentColor: palette[1],
    coverMark: pickByRng(['SKETCH', 'DINNER', 'SAVE', 'NOTE'], rng) || 'NOTE',
    reviewSummary: pickByRng(['Last review: sauce layers were good.', 'Last review: portion was small, can add one more main.', 'Last review: steps went smoothly, great for weeknight dinner.'], rng),
    lastCookedLabel: `Remade ${randomInt(1, 6, rng)} days ago`,
    createdAt: recentIso(index * 7 + randomInt(2, 12, rng)),
  }
}

function buildInspirationBoard (recipes, rng) {
  return recipes.slice(0, 4).map((recipe, index) => ({
    id: makeId('pin'),
    title: `${recipe.title} Inspiration Pin`,
    caption: pickByRng([
      'Keep a bit of that magazine feel, making recipes look more like journal entries.',
      'When plating, prioritize contrast between main color and accent color.',
      'If remaking, start optimizing from the step that took the most time.',
      'This dish can be paired with a soup or salad for a complete table.',
    ], rng),
    linkedRecipeId: recipe.id,
    palette: recipe.boardColor,
    stamp: ['Tape', 'Pin', 'Clip', 'Corner'][index % 4],
  }))
}

function buildMealPlan (recipes, featuredRecipeId, rng) {
  const featured = recipes.find(item => item.id === featuredRecipeId) || recipes[0]
  const others = recipes.filter(item => item.id !== featured?.id)
  const picked = [featured, ...shuffleByRng(others, rng).slice(0, 2)].filter(Boolean)
  const labels = ['Tonight Main', 'Lunch Prep', 'Weekend Add-on']
  return picked.map((recipe, index) => ({
    id: makeId('plan'),
    recipeId: recipe.id,
    recipeTitle: recipe.title,
    mealLabel: labels[index] || `Plan ${index + 1}`,
    dayLabel: ['Monday', 'Wednesday', 'Weekend'][index] || 'This Week',
    servings: recipe.servings,
    status: index === 0 ? 'planned' : (index === 1 ? 'prep' : 'idea'),
  }))
}

function buildAutoGrocery (recipes) {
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
          category: ingredient.category,
          name: ingredient.name,
          amount: round(Number(ingredient.amount || 0), 1),
          unit: ingredient.unit,
          checked: false,
          sources: [recipe.id],
          sourceTitles: [recipe.title],
        })
      }
    }
  }
  return [...bucket.values()]
}

function buildInitialReviews (recipes, rng) {
  return recipes.slice(0, 2).map(recipe => ({
    id: makeId('review'),
    recipeId: recipe.id,
    recipeTitle: recipe.title,
    rating: randomInt(3, 5, rng),
    resultNote: pickByRng(['Flavor is balanced, worth keeping.', 'Next time can add a bit more main for better fullness.', 'Timing was well controlled, plate was cleaner than last time.'], rng),
    adjustment: pickByRng(['Prep ingredients 10 minutes ahead.', 'Add herbs at the end.', 'Change portion to 4 servings is more appropriate.'], rng),
    createdAt: recentIso(randomInt(12, 48, rng)),
  }))
}

function buildSessionState () {
  const rng = sessionRng
  const theme = pickByRng(cuisineThemes, rng) || cuisineThemes[0]
  const blueprints = shuffleByRng(recipeBlueprints, rng).slice(0, randomInt(4, 6, rng))
  const recipes = blueprints.map((blueprint, index) => buildRecipe(blueprint, index, rng, theme))
  const featuredRecipe = pickByRng(recipes, rng) || recipes[0]
  const mealPlan = buildMealPlan(recipes, featuredRecipe?.id, rng)
  const selectedRecipeIds = [...new Set(mealPlan.slice(0, 2).map(item => item.recipeId))]
  const selectedRecipes = recipes.filter(item => selectedRecipeIds.includes(item.id))
  const groceryList = buildAutoGrocery(selectedRecipes)
  const reviews = buildInitialReviews(recipes, rng)

  return {
    sessionMeta: {
      sessionTag: createSessionTag(theme, rng),
      themeLabel: theme.label,
      openedAt: recentIso(0),
      deskNote: theme.deskNote,
      pantryTip: theme.pantryTip,
      accent: theme.accent,
      featuredRecipeId: featuredRecipe?.id || recipes[0]?.id || '',
      nextSuggestion: `Currently linked with "${selectedRecipes[0]?.title || recipes[0]?.title || 'Tonight Main'}". It will sync updates to grocery list, meal plan, and review area.`,
    },
    recipes,
    selectedRecipeIds,
    mealPlan,
    groceryList,
    inspirationBoard: buildInspirationBoard(recipes, rng),
    reviews,
  }
}

let sessionSeed = Date.now()
let sessionRng = createSessionRng(sessionSeed)
let cachedSession = null

function ensureSession () {
  if (!cachedSession) {
    cachedSession = buildSessionState()
  }
  return cachedSession
}

export function resetSketchCookMockSession (seed = Date.now()) {
  sessionSeed = seed
  sessionRng = createSessionRng(seed)
  cachedSession = null
}

export function restoreSketchCookMockSession (snapshot = {}) {
  cachedSession = clone(snapshot)
}

export function fetchSketchCookSessionSnapshot () {
  return clone(ensureSession())
}

export async function fetchSketchCookSession () {
  await wait(120)
  return clone(ensureSession())
}

export function buildImportedOcrRecipe () {
  const rng = sessionRng
  const blueprint = pickByRng(ocrBlueprints, rng) || ocrBlueprints[0]
  const palette = pickByRng(palettePool, rng) || palettePool[0]
  const servings = randomInt(2, 4, rng)
  const recipeId = makeId('ocr-recipe')
  return {
    id: recipeId,
    title: `${blueprint.title} ${randomInt(12, 88, rng)}`,
    subtitle: 'From OCR draft, fields have been structured once.',
    cuisine: 'OCR Handwritten',
    mealSlot: pickByRng(['Dinner', 'Breakfast', 'Light'], rng) || 'Dinner',
    difficulty: pickByRng(['Easy', 'Standard'], rng) || 'Easy',
    minutes: randomInt(14, 32, rng),
    servings,
    baseServings: servings,
    favoriteLevel: 1,
    tags: [...blueprint.tags, 'Import Record'],
    fromOcr: true,
    ingredients: blueprint.ingredients.map(item => ({
      id: makeId(`ing-${recipeId}`),
      name: item.name,
      amount: item.amount,
      baseAmount: item.amount,
      unit: item.unit,
      category: item.category,
    })),
    steps: blueprint.steps.map((step, index) => ({
      id: makeId(`step-${recipeId}`),
      title: step.title,
      body: step.body,
      durationMin: step.durationMin,
      tip: step.tip,
      order: index + 1,
    })),
    note: blueprint.note,
    originLabel: 'OCR Import',
    inspirationText: 'First create draft with OCR, then supplement flavor notes and plating in journal.',
    boardColor: palette[0],
    accentColor: palette[1],
    coverMark: 'OCR',
    reviewSummary: 'Pending review: Please verify units after first import.',
    lastCookedLabel: 'Not yet remade',
    createdAt: recentIso(0),
  }
}
