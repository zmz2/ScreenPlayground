<template>
  <section class="home-shell" data-testid="sketch-home-root">
    <!-- Toast Notification -->
    <div v-if="toastText" class="sketch-toast" :class="`toast-${toastType}`">
      <span>{{ toastText }}</span>
    </div>

    <header class="page-header">
      <div>
        <p class="section-label">This Week's Meal Plan</p>
        <h1>Decide What to Cook Today</h1>
        <p class="subtle-text">Pick a dish first, then decide whether to go grocery shopping or start cooking.</p>
      </div>
      <article class="session-card">
        <span>This Week's Theme</span>
        <strong data-testid="sketch-session-tag">{{ store.sessionMeta.sessionTag }}</strong>
        <small>{{ store.sessionMeta.themeLabel }}</small>
      </article>
    </header>

    <section class="metrics-row">
      <article class="metric-card" data-testid="sketch-recipe-count">
        <span>Recipes</span>
        <strong>{{ store.recipeCount }}</strong>
      </article>
      <article class="metric-card" data-testid="sketch-selected-count">
        <span>Selected for Grocery</span>
        <strong>{{ store.selectedRecipeIds.length }}</strong>
      </article>
      <article class="metric-card" data-testid="sketch-grocery-count">
        <span>Grocery Items</span>
        <strong>{{ store.groceryCount }}</strong>
      </article>
      <article class="metric-card" data-testid="sketch-review-count">
        <span>Cooking Records</span>
        <strong>{{ store.reviewCount }}</strong>
      </article>
    </section>

    <section class="today-panel panel" data-testid="sketch-main-task">
      <div class="panel-head">
        <div>
          <p class="section-label">Today's Focus</p>
          <h2>Start With This Meal</h2>
        </div>
        <div class="head-actions">
          <button class="ghost-btn" data-testid="sketch-nav-grocery" type="button" @click="goGrocery">Grocery</button>
          <button class="ghost-btn" type="button" @click="toggleAddForm">{{ showAddForm ? 'Collapse' : 'Add Recipe' }}</button>
        </div>
      </div>

      <div class="today-grid">
        <article v-if="featuredRecipe" class="today-card" data-testid="sketch-featured-card" :style="featureStyle">
          <p class="section-label">Cook This First</p>
          <h3 data-testid="sketch-featured-title">{{ featuredRecipe.title }}</h3>
          <p>{{ featuredRecipe.subtitle }}</p>
          <div class="meta-row">
            <span>{{ featuredRecipe.minutes }} min</span>
            <span>{{ featuredRecipe.servings }} servings</span>
            <span>{{ featuredRecipe.mealSlot }}</span>
            <span>{{ featuredRecipe.difficulty }}</span>
          </div>
          <div class="today-actions">
            <button class="ink-btn primary" data-testid="sketch-open-featured" type="button" @click="openCookMode(featuredRecipe.id)">
              Start Cooking
            </button>
            <button class="ink-btn" type="button" @click="planFeatured">Add to Today's Plan</button>
            <button class="ink-btn" data-testid="sketch-open-grocery" type="button" @click="goGrocery">Shop for Today</button>
          </div>
        </article>

        <article class="today-list">
          <div class="today-list-head">
            <strong>Today's Dishes</strong>
            <span>{{ store.mealPlanCount }} items</span>
          </div>
          <div v-if="todayPlans.length > 0" class="plan-list">
            <article
              v-for="plan in todayPlans"
              :key="plan.id"
              class="plan-item"
              :data-testid="`sketch-plan-card-${plan.recipeId}`"
            >
              <div>
                <strong>{{ plan.mealLabel }}</strong>
                <p>{{ plan.recipeTitle }}</p>
              </div>
              <div class="plan-meta">
                <small>{{ plan.servings }} servings</small>
                <small>{{ planStatus(plan.status) }}</small>
              </div>
            </article>
          </div>
          <p v-else class="subtle-text">No meals planned yet. Add from the recipe list below.</p>
        </article>
      </div>
    </section>

    <section class="tool-row panel">
      <div class="support-copy">
        <p class="section-label">Quick Add</p>
        <h2>{{ showAddForm ? 'Complete This Recipe' : 'Add a Recipe You Remember' }}</h2>
        <p class="subtle-text">Add your regular dishes or import from old screenshots here. No need to fill in every time.</p>
      </div>
      <div class="tool-actions">
        <button class="ink-btn primary" data-testid="sketch-open-add-form" type="button" @click="toggleAddForm">
          {{ showAddForm ? 'Collapse' : 'Add Recipe' }}
        </button>
        <button
          class="ink-btn"
          data-testid="sketch-import-ocr"
          :disabled="importLoading"
          type="button"
          @click="handleImportOcr"
        >
          <span v-if="importLoading" class="btn-spinner" />
          {{ importLoading ? 'Importing...' : 'Import Screenshot' }}
        </button>
        <button class="ghost-btn" data-testid="sketch-open-history" type="button" @click="goHistory">Recent History</button>
      </div>
      <p class="tool-status" data-testid="sketch-result-text">{{ resultText }}</p>
    </section>

    <section v-if="showAddForm" class="form-sheet panel">
      <div class="panel-head compact">
        <div>
          <p class="section-label">Add Recipe</p>
          <h2>Add Your Regular Dishes</h2>
        </div>
      </div>

      <div class="form-grid">
        <label>
          Name
          <input v-model="form.title" data-testid="sketch-input-title" placeholder="e.g. Scallion Tofu Rice Bowl" type="text">
        </label>
        <label>
          Time (minutes)
          <input
            v-model.number="form.minutes"
            data-testid="sketch-input-minutes"
            min="8"
            step="1"
            type="number"
          >
        </label>
        <label>
          Servings
          <input
            v-model.number="form.servings"
            data-testid="sketch-input-servings"
            min="1"
            step="1"
            type="number"
          >
        </label>
      </div>

      <label>
        Ingredients (comma-separated)
        <textarea
          v-model="form.ingredientsText"
          data-testid="sketch-input-ingredients"
          placeholder="Tofu 1 block, Green pepper 2, Soy sauce 15 ml"
          rows="2"
        />
      </label>

      <label>
        Steps (semicolon or newline-separated)
        <textarea
          v-model="form.stepsText"
          data-testid="sketch-input-steps"
          placeholder="Cut and prep;Heat oil;Simmer and reduce;Plate and serve"
          rows="3"
        />
      </label>

      <div class="form-actions">
        <button
          class="ink-btn primary"
          data-testid="sketch-save-recipe"
          :disabled="saveLoading"
          type="button"
          @click="handleSaveRecipe"
        >
          <span v-if="saveLoading" class="btn-spinner" />
          {{ saveLoading ? 'Saving...' : 'Save Recipe' }}
        </button>
      </div>
    </section>

    <section class="recipes-panel panel">
      <div class="panel-head">
        <div>
          <p class="section-label">Recipe List</p>
          <h2>What to Cook Tonight</h2>
        </div>
        <div class="search-row">
          <input v-model.trim="keyword" placeholder="Filter by name or tag" type="text">
          <button class="ghost-btn" type="button" @click="keyword = ''">Clear</button>
        </div>
      </div>

      <div v-if="filteredRecipes.length > 0" class="recipe-grid" data-testid="sketch-recipe-grid">
        <article
          v-for="recipe in filteredRecipes"
          :key="recipe.id"
          class="recipe-card"
          :class="{ 'recipe-selected': store.selectedRecipeIds.includes(recipe.id) }"
          :data-testid="`sketch-recipe-card-${recipe.id}`"
          :style="{ '--card-accent': recipe.accentColor, '--card-bg': recipe.boardColor }"
        >
          <div class="recipe-main">
            <div>
              <h3>{{ recipe.title }}</h3>
              <p>{{ recipe.subtitle }}</p>
            </div>
            <div class="meta-row">
              <span>{{ recipe.minutes }} min</span>
              <span>{{ recipe.servings }} servings</span>
              <span>{{ recipe.mealSlot }}</span>
              <span>{{ recipe.difficulty }}</span>
            </div>
            <div class="tag-row">
              <span v-for="tag in recipe.tags" :key="`${recipe.id}-${tag}`">#{{ tag }}</span>
            </div>
          </div>

          <div class="recipe-actions">
            <label class="selector">
              <input
                :checked="store.selectedRecipeIds.includes(recipe.id)"
                :data-testid="`sketch-select-recipe-${recipe.id}`"
                type="checkbox"
                @change="toggleSelection(recipe.id)"
              >
              Buy today
            </label>
            <button class="ink-btn mini" :data-testid="`sketch-plan-recipe-${recipe.id}`" type="button" @click="planRecipe(recipe.id)">
              Add to Plan
            </button>
            <button class="ink-btn mini" :data-testid="`sketch-toggle-favorite-${recipe.id}`" type="button" @click="toggleFavorite(recipe.id)">
              Favorite {{ heartText(recipe.favoriteLevel) }}
            </button>
            <button class="ink-btn mini primary" :data-testid="`sketch-open-cook-${recipe.id}`" type="button" @click="openCookMode(recipe.id)">
              Cook This
            </button>
          </div>
        </article>
      </div>
      <div v-else class="empty-card">
        No matching results. Try clearing the filter or add a new recipe.
      </div>
    </section>
  </section>
</template>

<script setup>
  import { computed, onMounted, reactive, ref } from 'vue'
  import { onBeforeRouteLeave, useRouter } from 'vue-router'
  import { useSketchCookStore } from '@/apps/sketch-cook/stores/sketchCook'

  const router = useRouter()
  const store = useSketchCookStore()
  const showAddForm = ref(false)
  const keyword = ref('')
  const resultText = ref('Select recipes and plan today\'s meals, and the grocery list will update automatically.')
  const toastText = ref('')
  const toastType = ref('success')
  let toastTimer = null

  // Loading states for anxious users (buttons need feedback)
  const saveLoading = ref(false)
  const importLoading = ref(false)
  const rebuildLoading = ref(false)

  function showToast (message, type = 'success', duration = 2500) {
    if (toastTimer) clearTimeout(toastTimer)
    toastText.value = message
    toastType.value = type
    toastTimer = setTimeout(() => {
      toastText.value = ''
    }, duration)
  }

  const form = reactive({
    title: '',
    minutes: 20,
    servings: 2,
    ingredientsText: '',
    stepsText: '',
  })

  const featuredRecipe = computed(() => store.featuredRecipe)
  const todayPlans = computed(() => store.mealPlan.slice(0, 4))
  const filteredRecipes = computed(() => {
    const query = keyword.value.trim().toLowerCase()
    if (!query) return store.recipes
    return store.recipes.filter(recipe => {
      const joined = [
        recipe.title,
        recipe.subtitle,
        recipe.mealSlot,
        recipe.difficulty,
        ...(recipe.tags || []),
      ]
        .join(' ')
        .toLowerCase()
      return joined.includes(query)
    })
  })

  const featureStyle = computed(() => ({
    '--feature-bg': featuredRecipe.value?.boardColor || '#f3dccb',
    '--feature-accent': featuredRecipe.value?.accentColor || '#8d4f3f',
  }))

  const parsedIngredients = computed(() => form.ingredientsText.split(/[，,]/).map(item => item.trim()).filter(Boolean))
  const parsedSteps = computed(() => form.stepsText.split(/[；;\n]/).map(item => item.trim()).filter(Boolean))

  onMounted(async () => {
    await store.startSession()
    store.markBinderViewed()
  })

  onBeforeRouteLeave(to => {
    if (!String(to.path || '').startsWith('/apps/sketch-cook')) {
      store.endSession()
    }
  })

  function heartText (level = 0) {
    const count = Math.max(0, Math.min(3, Number(level || 0)))
    return '♥'.repeat(count || 1)
  }

  function planStatus (status = 'planned') {
    if (status === 'cooked') return 'Done'
    if (status === 'prep') return 'To Prep'
    if (status === 'idea') return 'Idea'
    return 'Planned'
  }

  function resetForm () {
    form.title = ''
    form.minutes = 20
    form.servings = 2
    form.ingredientsText = ''
    form.stepsText = ''
  }

  function toggleAddForm () {
    showAddForm.value = !showAddForm.value
  }

  async function handleSaveRecipe () {
    if (saveLoading.value) return
    if (!form.title.trim()) {
      resultText.value = 'Failed to add: recipe name is required.'
      showToast('Failed to add: recipe name is required.', 'error')
      return
    }
    saveLoading.value = true
    try {
      // Simulate a brief async save (e.g., validation or network)
      await new Promise(resolve => setTimeout(resolve, 600))
      const recipe = store.addRecipe({
        title: form.title,
        minutes: form.minutes,
        servings: form.servings,
        ingredients: parsedIngredients.value,
        steps: parsedSteps.value,
      })
      if (!recipe) {
        resultText.value = 'Failed to add: recipe name is required.'
        showToast('Failed to add: recipe name is required.', 'error')
        return
      }
      resultText.value = `Added "${recipe.title}". You can start cooking it directly next time.`
      showToast(`"${recipe.title}" added!`, 'success')
      showAddForm.value = false
      resetForm()
    } finally {
      saveLoading.value = false
    }
  }

  async function handleImportOcr () {
    if (importLoading.value) return
    importLoading.value = true
    try {
      // Simulate brief OCR processing
      await new Promise(resolve => setTimeout(resolve, 800))
      const recipe = store.importOcrRecipe()
      resultText.value = `Imported "${recipe.title}" from old screenshot. You can organize the details later.`
      showToast(`"${recipe.title}" imported!`, 'success')
    } finally {
      importLoading.value = false
    }
  }

  async function handleRebuildKitchen () {
    if (rebuildLoading.value) return
    rebuildLoading.value = true
    try {
      await store.rebuildKitchen()
      resultText.value = `Shuffled this week's menu: ${store.sessionMeta.sessionTag}.`
      showToast(`Refreshed this week's theme: ${store.sessionMeta.sessionTag}`, 'success')
    } finally {
      rebuildLoading.value = false
    }
  }

  function toggleSelection (recipeId) {
    const ok = store.toggleRecipeSelection(recipeId)
    if (!ok) {
      resultText.value = 'Recipe not found'
      showToast('Recipe not found. Operation failed.', 'error')
      return
    }
    resultText.value = `Today's grocery list updated. Now ${store.selectedRecipeIds.length} recipes selected.`
  }

  function toggleFavorite (recipeId) {
    const ok = store.toggleFavorite(recipeId)
    if (!ok) {
      resultText.value = 'Recipe not found'
      showToast('Recipe not found. Operation failed.', 'error')
      return
    }
    const recipe = store.recipes.find(item => item.id === recipeId)
    resultText.value = `Adjusted favorite level for "${recipe?.title || 'current recipe'}".`
  }

  function planRecipe (recipeId) {
    const ok = store.planRecipe(recipeId)
    if (!ok) {
      resultText.value = 'Recipe not found'
      showToast('Recipe not found. Cannot add to meal plan.', 'error')
      return
    }
    const recipe = store.recipes.find(item => item.id === recipeId)
    resultText.value = `Added "${recipe?.title || 'current recipe'}" to today's meal plan.`
    showToast(`"${recipe?.title || 'current recipe'}" added to meal plan!`, 'success')
  }

  function planFeatured () {
    if (!featuredRecipe.value) return
    planRecipe(featuredRecipe.value.id)
  }

  function openCookMode (recipeId) {
    const ok = store.openCookMode(recipeId)
    if (!ok) {
      resultText.value = 'Recipe not found. Cannot enter cooking mode.'
      showToast('Recipe not found. Cannot enter cooking mode.', 'error')
      return
    }
    router.push(`/apps/sketch-cook/cook/${recipeId}`)
  }

  function goGrocery () {
    router.push('/apps/sketch-cook/grocery')
  }

  function goHistory () {
    router.push('/apps/sketch-cook/history')
  }
</script>

<style scoped>
.home-shell {
  min-height: 100vh;
  padding: 24px 20px 34px;
  color: #2f241c;
  font-family: 'Trebuchet MS', 'Avenir Next', 'Gill Sans', sans-serif;
  background:
    radial-gradient(circle at 8% 8%, rgba(241, 201, 168, 0.35), transparent 24%),
    radial-gradient(circle at 88% 16%, rgba(199, 219, 195, 0.28), transparent 28%),
    linear-gradient(180deg, #f5ead8 0%, #eddfcc 100%);
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: start;
  gap: 14px;
  margin-bottom: 12px;
}

h1,
h2,
h3 {
  margin: 0;
  font-family: 'Iowan Old Style', 'Palatino Linotype', serif;
}

h1 {
  margin-top: 6px;
  font-size: clamp(1.75rem, 2.5vw, 2.2rem);
}

h2 {
  font-size: clamp(1.35rem, 2vw, 1.8rem);
}

h3 {
  margin-top: 6px;
  font-size: 1.28rem;
}

.section-label {
  margin: 0;
  font-size: 11px;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  opacity: 0.72;
}

.subtle-text {
  margin: 6px 0 0;
  line-height: 1.6;
  color: #5b4637;
}

.session-card {
  display: grid;
  gap: 2px;
  padding: 12px 14px;
  border-radius: 16px;
  background: rgba(255, 255, 255, 0.74);
  border: 1px solid rgba(78, 55, 40, 0.14);
  min-width: 182px;
}

.session-card span {
  font-size: 0.84rem;
}

.session-card strong {
  font-size: 1.04rem;
}

.metrics-row {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 10px;
  margin-bottom: 12px;
}

.metric-card {
  display: grid;
  gap: 6px;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.74);
  border: 1px solid rgba(78, 55, 40, 0.12);
  padding: 11px 12px;
}

.metric-card span {
  font-size: 0.86rem;
  color: #5b4637;
}

.metric-card strong {
  font-size: 1.3rem;
}

.panel {
  border: 1px solid rgba(78, 55, 40, 0.14);
  border-radius: 20px;
  background: rgba(255, 253, 249, 0.84);
  box-shadow: 0 14px 28px rgba(87, 60, 38, 0.1);
  margin-bottom: 12px;
}

.today-panel {
  padding: 16px;
}

.panel-head {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  align-items: start;
  margin-bottom: 10px;
}

.panel-head.compact {
  margin-bottom: 12px;
}

.head-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.today-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.45fr) 280px;
  gap: 12px;
}

.today-card {
  --feature-bg: #f3dccb;
  --feature-accent: #8d4f3f;
  border-radius: 18px;
  padding: 14px;
  border: 1px solid rgba(78, 55, 40, 0.14);
  background:
    linear-gradient(135deg, rgba(255, 255, 255, 0.42), rgba(255, 255, 255, 0.08)),
    linear-gradient(135deg, var(--feature-bg), #fff6ec 88%);
}

.today-card p {
  margin: 8px 0 0;
  line-height: 1.55;
}

.meta-row {
  margin-top: 10px;
  display: flex;
  flex-wrap: wrap;
  gap: 7px;
}

.meta-row span {
  padding: 5px 10px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.74);
  font-size: 0.84rem;
}

.today-actions {
  margin-top: 12px;
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.today-list {
  border-radius: 18px;
  padding: 12px;
  border: 1px solid rgba(78, 55, 40, 0.12);
  background: rgba(255, 255, 255, 0.72);
}

.today-list-head {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 8px;
}

.plan-list {
  display: grid;
  gap: 8px;
}

.plan-item {
  padding: 10px;
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.82);
  border: 1px solid rgba(78, 55, 40, 0.1);
  display: flex;
  justify-content: space-between;
  gap: 10px;
}

.plan-item p,
.plan-item strong,
.plan-item small {
  margin: 0;
}

.plan-meta {
  display: grid;
  justify-items: end;
  gap: 4px;
  color: #5b4637;
}

.tool-row {
  padding: 12px;
  display: grid;
  gap: 8px;
}

.support-copy {
  display: grid;
  gap: 4px;
}

.tool-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.tool-status {
  margin: 0;
  font-size: 0.95rem;
  color: #5b4637;
  line-height: 1.6;
}

.form-sheet {
  padding: 14px;
}

.form-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
  margin-bottom: 10px;
}

label {
  display: grid;
  gap: 6px;
  font-size: 0.92rem;
}

input,
textarea {
  border: 1px solid rgba(78, 55, 40, 0.16);
  border-radius: 12px;
  padding: 10px 12px;
  font: inherit;
  color: inherit;
  background: rgba(255, 255, 255, 0.85);
}

textarea {
  resize: vertical;
}

.form-actions {
  margin-top: 10px;
}

.recipes-panel {
  padding: 14px;
}

.search-row {
  display: flex;
  gap: 8px;
}

.search-row input {
  min-width: 220px;
}

.recipe-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
  gap: 10px;
}

.recipe-card {
  --card-accent: #8d4f3f;
  --card-bg: #f3dccb;
  border-radius: 16px;
  border: 1px solid rgba(78, 55, 40, 0.12);
  background: linear-gradient(150deg, color-mix(in srgb, var(--card-bg) 35%, #fff7ef), rgba(255, 255, 255, 0.9));
  padding: 12px;
  display: grid;
  gap: 10px;
  transition: border-color 0.25s ease, box-shadow 0.25s ease;
}

/* Elder highlight: selected recipe has prominent border + background tint */
.recipe-card.recipe-selected {
  border: 2.5px solid var(--card-accent, #8d4f3f);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--card-accent, #8d4f3f) 22%), 0 6px 18px rgba(87, 60, 38, 0.14);
}

.recipe-card.recipe-selected::before {
  content: '✓ Selected';
  display: inline-block;
  background: var(--card-accent, #8d4f3f);
  color: #fff;
  font-size: 0.72rem;
  font-weight: 700;
  padding: 3px 9px;
  border-radius: 999px;
  margin-bottom: 4px;
  letter-spacing: 0.04em;
}

.recipe-main p {
  margin: 8px 0 0;
  line-height: 1.55;
}

.tag-row {
  margin-top: 8px;
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.tag-row span {
  font-size: 0.78rem;
  border-radius: 999px;
  padding: 3px 8px;
  background: rgba(255, 255, 255, 0.72);
}

.recipe-actions {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}

.selector {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 0.88rem;
}

.ink-btn,
.ghost-btn {
  border: 1px solid rgba(78, 55, 40, 0.16);
  border-radius: 999px;
  padding: 9px 13px;
  font: inherit;
  color: inherit;
  cursor: pointer;
  background: rgba(255, 255, 255, 0.86);
}

.ghost-btn {
  background: rgba(255, 255, 255, 0.65);
}

.ink-btn.primary {
  border-color: color-mix(in srgb, var(--feature-accent, #8d4f3f) 40%, rgba(78, 55, 40, 0.16));
  background: color-mix(in srgb, var(--feature-accent, #8d4f3f) 16%, #ffffff);
}

.ink-btn.mini {
  padding: 7px 11px;
  font-size: 0.88rem;
}

.empty-card {
  border-radius: 14px;
  padding: 14px;
  border: 1px dashed rgba(78, 55, 40, 0.22);
  background: rgba(255, 255, 255, 0.72);
  line-height: 1.6;
}

@media (max-width: 1120px) {
  .metrics-row {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .today-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 780px) {
  .home-shell {
    padding: 18px 14px 26px;
  }

  .page-header,
  .panel-head {
    flex-direction: column;
  }

  .form-grid {
    grid-template-columns: 1fr;
  }

  .search-row {
    width: 100%;
  }

  .search-row input {
    min-width: 0;
    flex: 1;
  }

  .recipe-actions {
    grid-template-columns: 1fr;
  }
}

/* ===== Toast Notification ===== */
.sketch-toast {
  position: fixed;
  top: 80px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 9999;
  padding: 12px 24px;
  border-radius: 999px;
  font-size: 14px;
  font-weight: 600;
  animation: sketch-toast-in 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.2);
  text-align: center;
  max-width: 90vw;
}

.toast-success {
  background: linear-gradient(145deg, #d97c5e 0%, #c4604e 100%);
  color: #fff;
  border: 1px solid rgba(217, 124, 94, 0.4);
}

.toast-error {
  background: linear-gradient(145deg, #c0392b 0%, #962d22 100%);
  color: #fff;
  border: 1px solid rgba(192, 57, 43, 0.4);
}

@keyframes sketch-toast-in {
  from {
    opacity: 0;
    transform: translateX(-50%) translateY(-20px);
  }
  to {
    opacity: 1;
    transform: translateX(-50%) translateY(0);
  }
}

/* ===== Loading Spinner for anxious users ===== */
.btn-spinner {
  display: inline-block;
  width: 14px;
  height: 14px;
  border: 2px solid rgba(255, 255, 255, 0.4);
  border-top-color: #fff;
  border-radius: 50%;
  animation: btn-spin 0.7s linear infinite;
  margin-right: 6px;
  vertical-align: middle;
}

@keyframes btn-spin {
  to { transform: rotate(360deg); }
}

button:disabled {
  opacity: 0.65;
  cursor: not-allowed;
}
</style>
