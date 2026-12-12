<template>
  <section class="cook-shell" data-testid="sketch-cook-shell">
    <header class="top-bar panel">
      <button class="ghost-btn" data-testid="sketch-back-binder" type="button" @click="backBinder">Back to Recipes</button>
      <div class="top-actions">
        <button class="ghost-btn" data-testid="sketch-open-grocery" type="button" @click="goGrocery">Grocery</button>
      </div>
    </header>

    <article v-if="recipe" class="cook-layout">
      <section class="cook-main">
        <article class="recipe-card panel" :style="heroStyle">
          <p class="eyebrow">Single Recipe Cooking</p>
          <h1>{{ recipe.title }}</h1>
          <p>{{ recipe.subtitle }}</p>
          <div class="meta-row">
            <span>{{ recipe.minutes }} min</span>
            <span data-testid="sketch-serving-value">Current: {{ recipe.servings }} servings</span>
            <span>{{ recipe.mealSlot }}</span>
            <span>{{ recipe.difficulty }}</span>
          </div>
        </article>

        <article class="step-card panel">
          <div class="card-head">
            <div>
              <p class="eyebrow">Steps</p>
              <h2 data-testid="sketch-step-index">{{ stepLabel }}</h2>
            </div>
            <strong>{{ store.activeStepTitle }}</strong>
          </div>
          <p class="step-text" data-testid="sketch-current-step-text">{{ store.activeStepText }}</p>
          <small class="hint-text">Tip: {{ currentStep?.tip || 'Follow the current step. Continue to the next step after completing.' }}</small>
          <div class="step-actions">
            <button class="ink-btn" data-testid="sketch-prev-step" type="button" @click="handlePrevStep">Previous</button>
            <button class="ink-btn primary" data-testid="sketch-next-step" type="button" @click="handleNextStep">Next</button>
          </div>
        </article>

        <article class="ingredient-card panel" data-testid="sketch-ingredient-list">
          <div class="card-head">
            <div>
              <p class="eyebrow">Servings</p>
              <h2>Ingredient Conversion</h2>
            </div>
          </div>
          <label class="serving-range">
            Target Servings
            <input
              data-testid="sketch-serving-input"
              max="8"
              min="1"
              step="1"
              type="range"
              :value="recipe.servings"
              @input="onServingInput"
            >
          </label>

          <div class="ingredient-list">
            <article
              v-for="(ingredient, index) in recipe.ingredients"
              :key="ingredient.id"
              class="ingredient-row"
              :data-testid="`sketch-ingredient-row-${index}`"
            >
              <span>{{ ingredient.name }}</span>
              <strong>{{ ingredient.amount }} {{ ingredient.unit || 'portion' }}</strong>
            </article>
          </div>
        </article>
      </section>

      <aside class="cook-side">
        <article class="action-card panel">
          <p class="eyebrow">After Cooking</p>
          <h3>Wrap Up Today's Meal</h3>
          <p class="hint-text">Add items you need to buy to the list. When done, leave a cooking record.</p>
          <div class="action-list">
            <button
              class="ink-btn primary"
              data-testid="sketch-add-current-to-grocery"
              :disabled="groceryLoading"
              type="button"
              @click="appendCurrentToGrocery"
            >
              <span v-if="groceryLoading" class="btn-spinner" />
              {{ groceryLoading ? 'Syncing...' : 'Sync to Grocery List' }}
            </button>
            <button
              class="ink-btn primary"
              data-testid="sketch-complete-cook"
              :disabled="completeLoading"
              type="button"
              @click="completeCook"
            >
              <span v-if="completeLoading" class="btn-spinner" />
              {{ completeLoading ? 'Finishing...' : 'Finish This Dish' }}
            </button>
            <button
              class="ink-btn"
              data-testid="sketch-cook-save-checkpoint"
              :disabled="checkpointLoading"
              type="button"
              @click="saveCheckpoint"
            >
              <span v-if="checkpointLoading" class="btn-spinner" />
              {{ checkpointLoading ? 'Saving...' : 'Save Progress' }}
            </button>
          </div>
          <p class="status-text">{{ statusText }}</p>
        </article>

        <article class="timeline-card panel">
          <p class="eyebrow">Recent Activity</p>
          <h3>What Was Just Cooking</h3>
          <ul v-if="timelineEntries.length > 0">
            <li v-for="entry in timelineEntries" :key="entry.id">
              <strong>{{ entry.createdAt }}</strong>
              <span>{{ entry.title }}</span>
            </li>
          </ul>
          <p v-else class="hint-text">No records yet. After finishing this dish, it will appear here first.</p>
        </article>
      </aside>
    </article>

    <article v-else class="empty-card panel">
      <h1>Recipe Not Found</h1>
      <p>The data may have been refreshed. Go back to the home page and select again.</p>
      <button class="ink-btn primary" type="button" @click="backBinder">Back to Recipes</button>
    </article>
  </section>
</template>

<script setup>
  import { computed, onMounted, ref, watch } from 'vue'
  import { onBeforeRouteLeave, useRoute, useRouter } from 'vue-router'
  import { useSketchCookStore } from '@/apps/sketch-cook/stores/sketchCook'

  const route = useRoute()
  const router = useRouter()
  const store = useSketchCookStore()
  const statusText = ref('After adjusting servings, missing ingredients will be added to the list.')

  // Loading states for anxious users
  const groceryLoading = ref(false)
  const completeLoading = ref(false)
  const checkpointLoading = ref(false)

  const recipeId = computed(() => String(route.params.id || ''))
  const recipe = computed(() => store.activeRecipe)
  const currentStep = computed(() => recipe.value?.steps[store.activeStepIndex] || null)
  const stepLabel = computed(() => {
    if (!recipe.value) return 'Step 0/0'
    return `Step ${store.activeStepIndex + 1}/${recipe.value.steps.length}`
  })
  const timelineEntries = computed(() => store.actionHistory.slice(0, 4))
  const heroStyle = computed(() => ({
    '--hero-bg': recipe.value?.boardColor || '#f3dccb',
    '--hero-accent': recipe.value?.accentColor || '#8d4f3f',
  }))

  onMounted(async () => {
    await store.startSession()
    syncRecipeByRoute()
  })

  onBeforeRouteLeave(to => {
    if (!String(to.path || '').startsWith('/apps/sketch-cook')) {
      store.endSession()
    }
  })

  watch(() => recipeId.value, () => {
    syncRecipeByRoute()
  })

  function syncRecipeByRoute () {
    const ok = store.openCookMode(recipeId.value)
    if (ok) store.markCookViewed(recipeId.value)
  }

  function handlePrevStep () {
    store.prevCookStep()
    statusText.value = 'Back to previous step. Just continue following it.'
  }

  function handleNextStep () {
    store.nextCookStep()
    statusText.value = 'Moved to next step. Keep cooking.'
  }

  function onServingInput (event) {
    const target = Number(event?.target?.value || recipe.value?.servings || 1)
    if (!recipe.value) return
    const ok = store.scaleServings(recipe.value.id, target)
    if (ok) {
      statusText.value = `Servings changed to ${recipe.value.servings}.`
    }
  }

  function appendCurrentToGrocery () {
    if (!recipe.value || groceryLoading.value) return
    groceryLoading.value = true
    const ok = store.syncRecipeToGrocery(recipe.value.id)
    groceryLoading.value = false
    statusText.value = ok ? `Synced "${recipe.value.title}". Current grocery: ${store.groceryCount} items.` : 'Sync failed. Please try again.'
  }

  function completeCook () {
    if (!recipe.value || completeLoading.value) return
    completeLoading.value = true
    const ok = store.completeCook(recipe.value.id)
    completeLoading.value = false
    statusText.value = ok ? `"${recipe.value.title}" is ready. It's been recorded in recent activity.` : 'Completion failed. Please try again.'
  }

  function saveCheckpoint () {
    if (checkpointLoading.value) return
    checkpointLoading.value = true
    const ok = store.saveCheckpoint('cook', route.fullPath)
    checkpointLoading.value = false
    statusText.value = ok ? 'Saved here. You can continue later.' : 'Save failed. Please try again.'
  }

  function backBinder () {
    router.push('/apps/sketch-cook')
  }

  function goGrocery () {
    router.push('/apps/sketch-cook/grocery')
  }
</script>

<style scoped>
.cook-shell {
  min-height: 100vh;
  padding: 22px 18px 30px;
  color: #31251d;
  font-family: 'Trebuchet MS', 'Avenir Next', 'Gill Sans', sans-serif;
  background:
    radial-gradient(circle at 10% 10%, rgba(236, 191, 160, 0.35), transparent 28%),
    radial-gradient(circle at 84% 18%, rgba(179, 211, 188, 0.24), transparent 28%),
    linear-gradient(180deg, #f7ecdd 0%, #efe0cd 100%);
}

.panel {
  border-radius: 20px;
  border: 1px solid rgba(78, 55, 40, 0.16);
  background: rgba(255, 252, 246, 0.84);
  box-shadow: 0 16px 34px rgba(87, 60, 38, 0.1);
}

.top-bar {
  padding: 12px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
  margin-bottom: 12px;
}

.top-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.cook-layout {
  display: grid;
  grid-template-columns: minmax(0, 1.4fr) 340px;
  gap: 12px;
}

.cook-main,
.cook-side {
  display: grid;
  gap: 12px;
}

.recipe-card,
.step-card,
.ingredient-card,
.action-card,
.timeline-card,
.empty-card {
  padding: 16px;
}

.recipe-card {
  --hero-bg: #f3dccb;
  --hero-accent: #8d4f3f;
  background:
    linear-gradient(135deg, rgba(255, 255, 255, 0.44), rgba(255, 255, 255, 0.08)),
    linear-gradient(135deg, var(--hero-bg), #fff5eb 88%);
}

.eyebrow {
  margin: 0;
  font-size: 11px;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  opacity: 0.72;
}

h1,
h2,
h3 {
  margin: 0;
  font-family: 'Iowan Old Style', 'Palatino Linotype', serif;
}

h1 {
  margin-top: 8px;
  font-size: clamp(1.7rem, 2.5vw, 2.3rem);
}

.recipe-card p,
.hint-text,
.step-text,
.status-text {
  line-height: 1.6;
}

.card-head {
  display: flex;
  justify-content: space-between;
  align-items: start;
  gap: 10px;
  margin-bottom: 8px;
}

.meta-row {
  margin-top: 10px;
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.meta-row span {
  padding: 6px 10px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.75);
  font-size: 0.85rem;
}

.step-text {
  margin: 0;
}

.step-actions {
  margin-top: 10px;
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.serving-range {
  display: grid;
  gap: 8px;
  font-size: 0.92rem;
}

input[type='range'] {
  accent-color: #7f4b3d;
}

.ingredient-list {
  margin-top: 10px;
  display: grid;
  gap: 8px;
}

.ingredient-row {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  padding: 10px 12px;
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.74);
}

.action-list {
  display: grid;
  gap: 8px;
  margin-top: 10px;
}

.timeline-card ul {
  list-style: none;
  padding: 0;
  margin: 8px 0 0;
  display: grid;
  gap: 8px;
}

.timeline-card li {
  display: grid;
  gap: 2px;
  padding: 8px 10px;
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.74);
}

.timeline-card strong {
  font-size: 0.86rem;
  color: #5d493b;
}

.ink-btn,
.ghost-btn {
  border: 1px solid rgba(78, 55, 40, 0.16);
  border-radius: 999px;
  padding: 10px 14px;
  font: inherit;
  color: inherit;
  cursor: pointer;
  background: rgba(255, 255, 255, 0.84);
}

.ghost-btn {
  background: rgba(255, 255, 255, 0.64);
}

.ink-btn.primary {
  background: rgba(127, 75, 61, 0.14);
}

.empty-card p {
  margin: 8px 0 12px;
}

@media (max-width: 1040px) {
  .cook-layout {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 760px) {
  .cook-shell {
    padding: 16px 12px 24px;
  }

  .top-bar,
  .card-head {
    flex-direction: column;
    align-items: stretch;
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
