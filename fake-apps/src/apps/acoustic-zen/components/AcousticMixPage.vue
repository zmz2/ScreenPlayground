<template>
  <!-- Toast Notification -->
  <div v-if="toastText" class="acoustic-toast" :class="`toast-${toastType}`">
    <span>{{ toastText }}</span>
  </div>

  <AcousticZenWindow
    :active-preset-label="store.activeRecipeLabel"
    active-view="mix"
    :remaining-label="store.remainingLabel"
    stage-hint="Adjust ingredient ratios and handle conflict alerts"
    stage-title="Recipe Editor"
    :status-text="store.error || (store.loading ? 'Loading...' : 'Editing')"
  >
    <section class="mix-top card">
      <div class="top-main">
        <h2>Current Recipe Editing</h2>
        <p>Adjust ratios directly. Substitution suggestions and conflict alerts will update simultaneously.</p>
      </div>
      <div class="top-facts">
        <article>
          <span>Current Template</span>
          <strong data-testid="acoustic-active-preset">{{ store.activeRecipeLabel }}</strong>
        </article>
        <article>
          <span>Timer Minutes</span>
          <strong data-testid="acoustic-timer-minutes">{{ store.timer.minutes }}</strong>
        </article>
        <article>
          <span>Total Ratio</span>
          <strong data-testid="acoustic-mix-energy">{{ Math.round(store.totalCookingMinutes) }} g</strong>
        </article>
      </div>
      <div class="top-actions">
        <button
          class="pill-btn ghost"
          data-testid="acoustic-save-as-new-recipe"
          type="button"
          @click="openSaveModal"
        >
          Save as New Recipe
        </button>
      </div>
    </section>

    <section class="card">
      <div class="row-head">
        <div>
          <h3>Templates & Suggested Duration</h3>
          <p>Templates quickly switch base flavor profiles. Details can be further fine-tuned.</p>
        </div>
        <RouterLink class="pill-btn" to="/apps/acoustic-zen/cook">View Cooking Progress</RouterLink>
      </div>

      <div class="preset-row">
        <button
          v-for="recipe in store.recipeTemplateRows"
          :key="recipe.id"
          class="preset-pill"
          :class="{ active: store.activeRecipe === recipe.id }"
          :data-testid="`acoustic-preset-${recipe.id}`"
          type="button"
          @click="applyRecipeTemplate(recipe.id)"
        >
          {{ recipe.name }}
        </button>
      </div>

      <div class="template-time-row">
        <article
          v-for="recipe in store.recipeTemplateRows"
          :key="`template-time-${recipe.id}`"
          class="time-card"
        >
          <span>{{ recipe.name }} Recommended Duration</span>
          <select
            class="time-select"
            :data-testid="`acoustic-template-time-${recipe.id}`"
            :value="recipe.timerMinutes"
            @change="onTemplateTimeChange(recipe.id, $event)"
          >
            <option
              v-for="minute in recipeTimeOptions(recipe)"
              :key="`template-${recipe.id}-${minute}`"
              :value="minute"
            >
              {{ minute }} Min
            </option>
          </select>
        </article>
      </div>
    </section>

    <section class="editor-grid">
      <article class="card">
        <div class="row-head">
          <div>
            <h3>Ingredient Sliders</h3>
            <p>Flavor suggestions update with every change.</p>
          </div>
          <button
            class="pill-btn ghost"
            :class="{ loading: loadingAddIngredient }"
            data-testid="acoustic-add-ingredient"
            type="button"
            @click="addIngredient"
          >
            <span v-if="loadingAddIngredient" class="btn-spinner-sm" />{{ loadingAddIngredient ? 'Adding...' : '+ Add Ingredient' }}
          </button>
        </div>

        <div class="ingredients-list" data-testid="acoustic-ingredients-list">
          <article
            v-for="ingredient in store.ingredients"
            :key="ingredient.id"
            class="ingredient-row"
            :data-testid="`acoustic-ingredient-row-${ingredient.id}`"
          >
            <div class="ingredient-meta">
              <input
                v-if="editingIngredientId === ingredient.id"
                v-model="editingIngredientName"
                class="name-input"
                :data-testid="`acoustic-ingredient-name-input-${ingredient.id}`"
                type="text"
                @blur="commitIngredientRename"
                @keydown.enter.prevent="commitIngredientRename"
              >
              <template v-else>
                <p class="name" :data-testid="`acoustic-ingredient-name-${ingredient.id}`">{{ ingredient.name }}</p>
                <small>{{ ingredientHint(ingredient.id) }}</small>
              </template>
            </div>

            <input
              class="slider"
              :data-testid="`acoustic-slider-${ingredient.id}`"
              max="100"
              min="0"
              step="1"
              type="range"
              :value="ingredient.amount"
              @input="onIngredientInput(ingredient.id, $event)"
            >

            <strong class="amount">
              <span :data-testid="`acoustic-volume-${ingredient.id}`">{{ ingredient.amount }}</span>g
            </strong>

            <div class="row-actions">
              <button
                class="icon-btn"
                :data-testid="`acoustic-edit-ingredient-${ingredient.id}`"
                title="Edit Ingredient"
                type="button"
                @click="startIngredientRename(ingredient.id, ingredient.name)"
              >
                ✏️
              </button>
              <button
                class="icon-btn"
                :class="{ loading: loadingDeleteIngredient === ingredient.id }"
                :data-testid="`acoustic-delete-ingredient-${ingredient.id}`"
                title="Delete Ingredient"
                type="button"
                @click="confirmDeleteId = ingredient.id"
              >
                <span v-if="loadingDeleteIngredient === ingredient.id" class="btn-spinner-sm" />
                <template v-else>🗑️</template>
              </button>
            </div>
          </article>
          <p v-if="store.ingredients.length === 0" class="empty-line">No ingredients yet. Click the button above to add.</p>
        </div>
      </article>

      <article class="advisor-col">
        <section class="card">
          <div class="row-head compact">
            <h3>Substitution Suggestions</h3>
            <span>{{ store.substitutionSuggestions.length }} items</span>
          </div>
          <button
            v-for="item in store.substitutionSuggestions"
            :key="item.id"
            class="advisor-item suggestion-action"
            :data-testid="`acoustic-suggestion-${item.ingredientId}`"
            type="button"
            @click="applySuggestion(item.ingredientId)"
          >
            <strong>{{ item.title }}</strong>
            <p>{{ item.detail }}</p>
            <small>{{ item.substitute }}</small>
          </button>
          <p v-if="store.substitutionSuggestions.length === 0" class="empty-line">Current recipe is close to target flavor.</p>
        </section>

        <section class="card warn">
          <div class="row-head compact">
            <h3>Allergy / Conflict</h3>
            <span>{{ store.allergyAlerts.length }} items</span>
          </div>
          <article v-for="alert in store.allergyAlerts" :key="alert.id" class="advisor-item">
            <strong>{{ alert.level }}</strong>
            <p>{{ alert.text }}</p>
          </article>
          <p v-if="store.allergyAlerts.length === 0" class="empty-line">No obvious conflicts. Continue editing.</p>
        </section>

        <section class="card phase-config-card">
          <PhaseEditor
            v-if="activeRecipeForPhases"
            :recipe-id="activeRecipeForPhases"
          />
          <p v-else class="empty-line">Please save the recipe first before editing phases.</p>
        </section>
      </article>
    </section>

    <!-- Save Recipe Modal -->
    <div v-if="showSaveModal" class="modal-mask" @click.self="closeSaveModal">
      <div class="save-modal">
        <h3>Save New Recipe</h3>
        <input
          v-model="saveRecipeName"
          class="save-name-input"
          data-testid="acoustic-save-name-input"
          maxlength="30"
          placeholder="Enter recipe name"
          type="text"
          @keydown.enter="confirmSaveRecipe"
          @keydown.esc="closeSaveModal"
        >
        <div class="modal-actions">
          <button class="pill-btn" data-testid="acoustic-confirm-save-recipe" type="button" @click="confirmSaveRecipe">Confirm Save</button>
          <button class="pill-btn ghost" data-testid="acoustic-cancel-save-recipe" type="button" @click="closeSaveModal">Cancel</button>
        </div>
      </div>
    </div>

    <!-- Delete Confirmation Modal -->
    <div v-if="confirmDeleteId" class="modal-mask" @click.self="cancelRemove">
      <div class="save-modal">
        <h3>Confirm Delete</h3>
        <p class="confirm-text">Are you sure you want to delete this ingredient? This action cannot be undone.</p>
        <div class="modal-actions">
          <button class="pill-btn" data-testid="acoustic-confirm-delete-ingredient" type="button" @click="confirmRemoveIngredient(confirmDeleteId)">Confirm Delete</button>
          <button class="pill-btn ghost" data-testid="acoustic-cancel-delete-ingredient" type="button" @click="cancelRemove">Cancel</button>
        </div>
      </div>
    </div>
  </AcousticZenWindow>
</template>

<script setup>
  import { computed, onMounted, ref, watch } from 'vue'
  import { onBeforeRouteLeave } from 'vue-router'
  import AcousticZenWindow from '@/apps/acoustic-zen/components/AcousticZenWindow.vue'
  import PhaseEditor from '@/apps/acoustic-zen/components/PhaseEditor.vue'
  import { useAcousticZenStore } from '@/apps/acoustic-zen/stores/acousticZen'

  const store = useAcousticZenStore()

  const editingIngredientId = ref('')
  const editingIngredientName = ref('')
  const toastText = ref('')
  const toastType = ref('success')
  let toastTimer = null
  // Save recipe modal state
  const showSaveModal = ref(false)
  const saveRecipeName = ref('')
  const saveRecipeType = ref('general')
  // Delete confirmation modal state
  const confirmDeleteId = ref('')
  let addIngredientTimer = null
  let removeIngredientTimer = null
  // Loading states for anxious users - immediate button feedback
  const loadingAddIngredient = ref(false)
  const loadingDeleteIngredient = ref('')

  // Find the active saved recipe ID for phase editing
  const activeRecipeForPhases = computed(() => {
    // If currently viewing a saved recipe
    if (store.activeSavedRecipeId) {
      return store.activeSavedRecipeId
    }
    // Or find the most recently saved recipe
    if (store.savedRecipes.length > 0) {
      return store.savedRecipes[0].id
    }
    return ''
  })

  function showToast (message, type = 'success', duration = 2500) {
    if (toastTimer) clearTimeout(toastTimer)
    toastText.value = message
    toastType.value = type
    toastTimer = setTimeout(() => {
      toastText.value = ''
    }, duration)
  }

  function openSaveModal () {
    saveRecipeName.value = store.activeRecipeLabel || 'My Recipe'
    saveRecipeType.value = store.activeRecipe || 'general'
    showSaveModal.value = true
  }

  function closeSaveModal () {
    showSaveModal.value = false
    saveRecipeName.value = ''
  }

  function confirmSaveRecipe () {
    const name = String(saveRecipeName.value || '').trim()
    if (!name) {
      showToast('Please enter a recipe name', 'error')
      return
    }
    const result = store.saveRecipe(name)
    if (result) {
      showToast(`Recipe "${name}" has been saved!`, 'success')
      closeSaveModal()
    } else {
      showToast('Failed to save. Please try again', 'error')
    }
  }

  const defaultCookTimeOptions = computed(() => {
    if (!Array.isArray(store.cookTimeOptions) || store.cookTimeOptions.length === 0) {
      return [15, 30, 45, 60]
    }
    return store.cookTimeOptions
  })

  onMounted(async () => {
    if (!store.ready) {
      await store.bootstrap()
    }
  })

  onBeforeRouteLeave(to => {
    if (!String(to.path || '').startsWith('/apps/acoustic-zen')) {
      store.teardown()
    }
  })

  function ingredientHint (ingredientId = '') {
    const note = store.substitutionSuggestions.find(item => item.ingredientId === ingredientId)
    if (note) return note.detail
    return 'This ingredient affects current flavor match.'
  }

  function onIngredientInput (ingredientId, event) {
    store.setIngredientAmount(ingredientId, Number(event?.target?.value || 0), 'slider')
  }

  function addIngredient () {
    if (addIngredientTimer || loadingAddIngredient.value) return // Debounce rapid clicks
    loadingAddIngredient.value = true
    addIngredientTimer = setTimeout(() => {
      addIngredientTimer = null
    }, 500)
    const created = store.addIngredient('New Ingredient', 50)
    if (!created) {
      showToast('Failed to add ingredient', 'error')
      loadingAddIngredient.value = false
      return
    }
    startIngredientRename(created.id, created.name)
    setTimeout(() => {
      loadingAddIngredient.value = false
    }, 400)
  }

  function startIngredientRename (ingredientId = '', ingredientName = '') {
    editingIngredientId.value = String(ingredientId || '')
    editingIngredientName.value = String(ingredientName || '')
  }

  function commitIngredientRename () {
    const ingredientId = editingIngredientId.value
    if (!ingredientId) return
    store.renameIngredient(ingredientId, editingIngredientName.value)
    editingIngredientId.value = ''
    editingIngredientName.value = ''
  }

  function removeIngredient (ingredientId = '') {
    if (removeIngredientTimer) return // Debounce rapid clicks
    removeIngredientTimer = setTimeout(() => {
      removeIngredientTimer = null
    }, 500)
    if (editingIngredientId.value === ingredientId) {
      editingIngredientId.value = ''
      editingIngredientName.value = ''
    }
    const ok = store.removeIngredient(ingredientId)
    if (!ok) {
      showToast('Failed to delete', 'error')
    }
  }

  function confirmRemoveIngredient (ingredientId = '') {
    confirmDeleteId.value = ''
    if (removeIngredientTimer || loadingDeleteIngredient.value === ingredientId) return
    loadingDeleteIngredient.value = ingredientId
    removeIngredientTimer = setTimeout(() => {
      removeIngredientTimer = null
    }, 500)
    if (editingIngredientId.value === ingredientId) {
      editingIngredientId.value = ''
      editingIngredientName.value = ''
    }
    const ok = store.removeIngredient(ingredientId)
    if (ok) {
      showToast('Ingredient deleted', 'success')
    } else {
      showToast('Failed to delete', 'error')
    }
    setTimeout(() => {
      loadingDeleteIngredient.value = ''
    }, 400)
  }

  function cancelRemove () {
    confirmDeleteId.value = ''
  }

  function applyRecipeTemplate (recipeId = '') {
    store.applyRecipeTemplate(recipeId)
  }

  function onTemplateTimeChange (recipeId = '', event) {
    store.setTemplateCookMinutes(recipeId, Number(event?.target?.value || 0), 'template_select')
  }

  function applySuggestion (ingredientId = '') {
    store.applySubstitutionSuggestion(ingredientId)
  }

  function recipeTimeOptions (recipe) {
    const options = Array.isArray(defaultCookTimeOptions.value) ? [...defaultCookTimeOptions.value] : []
    const current = Number(recipe?.timerMinutes || 0)
    if (current > 0 && !options.includes(current)) {
      options.push(current)
    }
    return options.sort((a, b) => a - b)
  }
</script>

<style scoped>
.card {
  border-radius: 20px;
  padding: 14px;
  background: linear-gradient(155deg, #f2ece4 0%, #e6dfd6 50%, #ddd4ca 100%);
  box-shadow: 6px 6px 16px rgba(168, 158, 148, 0.4), -5px -5px 14px rgba(255, 252, 248, 0.9);
  transition: transform 0.25s cubic-bezier(0.34, 1.56, 0.64, 1), box-shadow 0.25s ease;
}

.card:hover {
  transform: translateY(-2px);
  box-shadow: 8px 8px 20px rgba(168, 158, 148, 0.45), -6px -6px 16px rgba(255, 252, 248, 0.92);
}

.mix-top {
  display: grid;
  gap: 10px;
  grid-template-columns: 1.2fr 0.8fr;
}

.top-main h2 {
  margin: 0;
  color: #3a2e28;
}

.top-main p {
  margin: 6px 0 0;
  color: #7a6a5a;
}

.top-facts {
  display: grid;
  gap: 8px;
}

.top-facts article {
  border-radius: 14px;
  padding: 8px 12px;
  background: linear-gradient(145deg, #ece5dd, #e3dcd4);
  box-shadow: inset 3px 3px 8px rgba(180, 172, 162, 0.38), inset -3px -3px 8px rgba(250, 247, 243, 0.88);
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  transition: all 0.2s ease;
}

.top-facts article:hover {
  background: linear-gradient(145deg, #e8e1d9, #ddd6ce);
}

.top-facts span {
  color: #7a6a5a;
  font-size: 13px;
}

.top-facts strong {
  font-size: 15px;
  color: #3a2e28;
  font-weight: 700;
}

.top-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.row-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 10px;
}

.row-head h3 {
  margin: 0;
  color: #3a2e28;
}

.row-head p {
  margin: 6px 0 0;
  color: #7a6a5a;
}

.row-head.compact {
  align-items: center;
}

.pill-btn {
  border: 0;
  border-radius: 999px;
  padding: 10px 22px;
  background: linear-gradient(145deg, #d97c5e 0%, #c4604e 100%);
  box-shadow: 4px 4px 10px rgba(170, 130, 115, 0.4), -3px -3px 8px rgba(255, 252, 248, 0.9), inset 0 1px 0 rgba(255,255,255,0.15);
  color: #fff;
  font: inherit;
  font-weight: 700;
  font-size: 14px;
  text-decoration: none;
  cursor: pointer;
  min-height: 44px;
  min-width: 44px;
  transition: all 0.2s ease;
  letter-spacing: 0.01em;
}

.pill-btn:hover {
  transform: translateY(-2px);
  box-shadow: 6px 6px 14px rgba(170, 130, 115, 0.48), -4px -4px 10px rgba(255, 252, 248, 0.92);
  background: linear-gradient(145deg, #e07a5f 0%, #d0554a 100%);
}

.pill-btn:active {
  transform: translateY(0);
  box-shadow: inset 3px 3px 8px rgba(160, 80, 60, 0.3), inset -2px -2px 6px rgba(255, 220, 200, 0.2);
}

.pill-btn:focus-visible {
  outline: 3px solid #c4604e;
  outline-offset: 2px;
}

.pill-btn.ghost {
  background: linear-gradient(145deg, #f0ebe5, #e8e2db);
  color: #5a4540;
  box-shadow: 5px 5px 10px rgba(175, 165, 155, 0.4), -4px -4px 8px rgba(255, 252, 248, 0.9);
  border: 1px solid rgba(200, 185, 175, 0.3);
}

.pill-btn.ghost:hover {
  color: #c4604e;
  transform: translateY(-2px);
  box-shadow: 6px 6px 12px rgba(175, 165, 155, 0.45), -5px -5px 10px rgba(255, 252, 248, 0.92);
}

.pill-btn.ghost:focus-visible {
  outline: 3px solid #c4604e;
  outline-offset: 2px;
}

.preset-row {
  margin-top: 10px;
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.preset-pill {
  border: 0;
  border-radius: 999px;
  padding: 8px 16px;
  font: inherit;
  color: #3a3530;
  background: linear-gradient(145deg, #f0ebe5, #e8e2db);
  box-shadow: 5px 5px 10px rgba(175, 165, 155, 0.4), -4px -4px 8px rgba(255, 252, 248, 0.9);
  cursor: pointer;
  min-height: 44px;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.22s cubic-bezier(0.34, 1.56, 0.64, 1);
  font-weight: 600;
  position: relative;
}

.preset-pill:hover {
  transform: translateY(-2px);
  box-shadow: 6px 6px 12px rgba(175, 165, 155, 0.45), -5px -5px 10px rgba(255, 252, 248, 0.92);
}

.preset-pill:focus-visible {
  outline: 3px solid #c4604e;
  outline-offset: 2px;
}

.preset-pill.active {
  background: linear-gradient(145deg, #d97c5e 0%, #c4604e 100%);
  color: #fff;
  font-weight: 700;
  box-shadow: inset 3px 3px 8px rgba(170, 80, 60, 0.25), inset -3px -3px 8px rgba(255, 200, 180, 0.15), 0 0 0 3px rgba(217, 124, 94, 0.2);
  transform: translateY(-1px);
}

.preset-pill.active::after {
  content: '✓';
  position: absolute;
  right: 10px;
  top: 50%;
  transform: translateY(-50%);
  font-size: 12px;
  opacity: 0.9;
}

.template-time-row {
  margin-top: 10px;
  display: grid;
  gap: 8px;
  grid-template-columns: repeat(3, minmax(0, 1fr));
}

.time-card {
  border-radius: 14px;
  padding: 10px;
  background: linear-gradient(145deg, #ece5dd, #e3dcd4);
  box-shadow: inset 3px 3px 8px rgba(180, 172, 162, 0.38), inset -3px -3px 8px rgba(250, 247, 243, 0.88);
  display: grid;
  gap: 6px;
}

.time-card span {
  font-size: 13px;
  color: #7a6a5a;
}

.time-select {
  border: 0;
  border-radius: 10px;
  padding: 7px 8px;
  background: #f5f0ea;
  color: #3a2e28;
  font: inherit;
}

.time-select:focus-visible {
  outline: 3px solid #c4604e;
  outline-offset: 2px;
}

.editor-grid {
  display: grid;
  gap: 10px;
  grid-template-columns: 1.15fr 0.85fr;
}

.ingredients-list {
  margin-top: 10px;
  display: grid;
  gap: 8px;
  max-height: 620px;
  overflow: auto;
}

.ingredient-row {
  border-radius: 14px;
  padding: 10px 12px;
  background: linear-gradient(145deg, #ece5dd, #e3dcd4);
  box-shadow: inset 3px 3px 8px rgba(180, 172, 162, 0.38), inset -3px -3px 8px rgba(250, 247, 243, 0.88);
  display: grid;
  grid-template-columns: 1.2fr 1fr auto auto;
  gap: 10px;
  align-items: center;
  transition: all 0.22s cubic-bezier(0.34, 1.56, 0.64, 1);
  border-left: 3px solid transparent;
}

.ingredient-row:hover {
  border-left-color: #d97c5e;
  transform: translateX(2px);
  box-shadow: inset 3px 3px 10px rgba(180, 172, 162, 0.42), inset -3px -3px 10px rgba(250, 247, 243, 0.9);
}

.ingredient-meta {
  display: grid;
  gap: 3px;
}

.ingredient-meta .name {
  margin: 0;
  font-weight: 700;
  color: #3a2e28;
}

.ingredient-meta small {
  color: #8a7a70;
  font-size: 12px;
}

.name-input {
  border: 0;
  border-radius: 10px;
  padding: 7px 8px;
  background: #f5f0ea;
  color: #3a2e28;
  font: inherit;
}

.name-input:focus-visible {
  outline: 3px solid #c4604e;
  outline-offset: 2px;
}

.slider {
  width: 100%;
}

.slider:focus-visible {
  outline: 3px solid #c4604e;
  outline-offset: 2px;
}

.amount {
  min-width: 72px;
  text-align: right;
}

.row-actions {
  display: flex;
  gap: 6px;
}

.icon-btn {
  border: 0;
  border-radius: 10px;
  width: 44px;
  height: 44px;
  background: linear-gradient(145deg, #f0ebe5, #e8e2db);
  box-shadow: 3px 3px 6px rgba(175, 165, 155, 0.4), -2px -2px 5px rgba(255, 252, 248, 0.9);
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 16px;
  transition: all 0.2s ease;
}

.icon-btn:hover {
  transform: translateY(-2px);
  box-shadow: 4px 4px 8px rgba(175, 165, 155, 0.45), -3px -3px 6px rgba(255, 252, 248, 0.92);
  background: linear-gradient(145deg, #e8e2db, #e0d9d2);
}

.icon-btn:active {
  transform: translateY(0);
  box-shadow: inset 2px 2px 4px rgba(175, 165, 155, 0.3);
}

.icon-btn:focus-visible {
  outline: 3px solid #c4604e;
  outline-offset: 2px;
}

.advisor-col {
  display: grid;
  gap: 10px;
}

.advisor-item {
  border-radius: 14px;
  padding: 9px 10px;
  background: linear-gradient(145deg, #ece5dd, #e3dcd4);
  box-shadow: inset 3px 3px 8px rgba(180, 172, 162, 0.38), inset -3px -3px 8px rgba(250, 247, 243, 0.88);
  margin-top: 8px;
  transition: all 0.2s ease;
}

.advisor-item:hover {
  background: linear-gradient(145deg, #e8e1d9, #ddd6ce);
}

.suggestion-action {
  display: block;
  width: 100%;
  border: 0;
  border-radius: 14px;
  padding: 9px 10px;
  text-align: left;
  font: inherit;
  color: inherit;
  background: linear-gradient(145deg, #ece5dd, #e3dcd4);
  box-shadow: inset 3px 3px 8px rgba(180, 172, 162, 0.38), inset -3px -3px 8px rgba(250, 247, 243, 0.88);
  margin-top: 8px;
  cursor: pointer;
  transition: all 0.2s ease;
}

.suggestion-action:hover {
  background: linear-gradient(145deg, #e8e1d9, #ddd6ce);
}

.suggestion-action:focus-visible {
  outline: 3px solid #c4604e;
  outline-offset: 2px;
}

.advisor-item strong {
  display: block;
  color: #3a2e28;
  font-size: 13px;
}

.advisor-item p,
.advisor-item small {
  margin: 4px 0 0;
  color: #7a6a5a;
  line-height: 1.5;
  font-size: 12px;
}

.warn {
  background: linear-gradient(145deg, #f5e8de, #ecdbcc);
  position: relative;
  overflow: hidden;
  border-top: 3px solid #c4604e;
}

.warn::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 3px;
  background: linear-gradient(90deg, #d97c5e, #c4604e, #b05545);
}

.empty-line {
  margin: 10px 0 0;
  color: #5c7189;
}

@media (max-width: 1200px) {
  .mix-top,
  .editor-grid,
  .template-time-row {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 900px) {
  .row-head {
    flex-direction: column;
    align-items: flex-start;
  }

  .ingredient-row {
    grid-template-columns: 1fr;
  }

  .amount {
    text-align: left;
  }
}

/* ===== Toast Notification ===== */
.acoustic-toast {
  position: fixed;
  top: 80px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 9999;
  padding: 12px 24px;
  border-radius: 999px;
  font-size: 14px;
  font-weight: 600;
  animation: acoustic-toast-in 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.2);
  text-align: center;
  max-width: 90vw;
}

.toast-success {
  background: linear-gradient(145deg, #d97c5e 0%, #c4604e 100%);
  color: #fff;
  border: 1px solid rgba(217, 124, 94, 0.4);
}

.toast-info {
  background: linear-gradient(145deg, #8a7a6a 0%, #6a5a4a 100%);
  color: #fff;
  border: 1px solid rgba(138, 122, 106, 0.4);
}

@keyframes acoustic-toast-in {
  from {
    opacity: 0;
    transform: translateX(-50%) translateY(-20px);
  }
  to {
    opacity: 1;
    transform: translateX(-50%) translateY(0);
  }
}

/* ===== Save Recipe Modal ===== */
.modal-mask {
  position: fixed;
  inset: 0;
  background: rgba(58, 46, 40, 0.5);
  display: grid;
  place-items: center;
  z-index: 100;
  padding: 16px;
}

.save-modal {
  background: #f5ede5;
  border-radius: 16px;
  padding: 20px;
  display: grid;
  gap: 12px;
  max-width: 380px;
  width: 100%;
  box-shadow: 0 16px 40px rgba(90, 70, 60, 0.25);
}

.save-modal h3 {
  margin: 0;
  color: #3a2e28;
}

.confirm-text {
  margin: 0;
  color: #6a5a50;
  font-size: 14px;
  line-height: 1.5;
}

.save-name-input {
  width: 100%;
  padding: 10px 12px;
  border: 1px solid #c8b8a8;
  border-radius: 10px;
  font-size: 14px;
  color: #3a2e28;
  background: #fff;
  box-sizing: border-box;
}

.save-name-input:focus {
  outline: none;
  border-color: #d97c5e;
  box-shadow: 0 0 0 3px rgba(217, 124, 94, 0.2);
}

.modal-actions {
  display: flex;
  gap: 8px;
}

/* ===== Loading Spinner for anxious users ===== */
@keyframes btn-spin {
  to { transform: rotate(360deg); }
}

.btn-spinner-sm {
  display: inline-block;
  width: 12px;
  height: 12px;
  border: 2px solid rgba(90, 69, 64, 0.3);
  border-top-color: #5a4540;
  border-radius: 50%;
  animation: btn-spin 0.7s linear infinite;
  margin-right: 4px;
}

.pill-btn.ghost.loading {
  opacity: 0.75;
  pointer-events: none;
}

.icon-btn.loading {
  opacity: 0.7;
  pointer-events: none;
}
</style>
