<template>
  <AcousticZenWindow
    :active-preset-label="store.activeRecipeLabel"
    active-view="cook"
    :remaining-label="store.remainingLabel"
    stage-hint="Timer, export, and plating check"
    stage-title="Cooking Progress"
    :status-text="store.error || (store.loading ? 'Loading...' : 'Ready')"
  >
    <section class="timer-grid">
      <article class="card timer-main">
        <div class="row-head">
          <div>
            <h2>Cooking Timer</h2>
            <p v-if="currentPhase">
              Current Phase: {{ currentPhase.label }}
            </p>
            <p v-else>
              Select a recipe to start timing.
            </p>
          </div>
          <RouterLink class="pill-btn ghost" to="/apps/acoustic-zen/mix">Back to Recipe Editor</RouterLink>
        </div>

        <div class="timer-display">
          <div v-if="phases.length > 0" class="timeline-progress-bar">
            <div class="timeline-track-bar">
              <div
                v-for="(phase, index) in phases"
                :key="phase.id"
                class="timeline-segment"
                :class="{
                  'timeline-segment--complete': index < currentPhaseIndex,
                  'timeline-segment--active': index === currentPhaseIndex,
                }"
                :style="{ width: (phase.minutes / totalMinutes * 100) + '%' }"
              >
                <span class="timeline-segment-label">{{ phase.label }}</span>
              </div>
              <div
                class="timeline-cursor"
                :style="{ left: (elapsedRatio * 100) + '%' }"
              >
                <div class="timeline-cursor-dot" />
                <span class="timeline-cursor-time">{{ currentElapsedLabel }}</span>
              </div>
            </div>
            <div class="timeline-time-labels">
              <span>0:00</span>
              <span>{{ totalMinutesLabel }}</span>
            </div>
          </div>

          <div class="timer-circle">
            <svg class="progress-ring" viewBox="0 0 120 120">
              <defs>
                <linearGradient
                  id="gradient"
                  x1="0%"
                  x2="100%"
                  y1="0%"
                  y2="100%"
                >
                  <stop offset="0%" stop-color="#d97c5e" />
                  <stop offset="100%" stop-color="#c4604e" />
                </linearGradient>
              </defs>
              <circle
                class="progress-ring-bg"
                cx="60"
                cy="60"
                r="52"
              />
              <circle
                class="progress-ring-fill"
                cx="60"
                cy="60"
                r="52"
                :stroke-dasharray="circumference"
                :stroke-dashoffset="strokeOffset"
              />
            </svg>
            <div class="timer-text">
              <div class="timer-digits">{{ displayTime }}</div>
              <div class="timer-label">{{ currentPhase ? currentPhase.label : 'Ready to Start' }}</div>
            </div>
          </div>

          <div v-if="phases.length > 0" class="phase-dots">
            <div
              v-for="(phase, index) in phases"
              :key="phase.id"
              class="phase-dot"
              :class="{
                'phase-dot--active': index === currentPhaseIndex,
                'phase-dot--complete': index < currentPhaseIndex,
              }"
            >
              <span class="phase-dot-label">{{ phase.label }}</span>
              <span class="phase-dot-time">{{ phase.minutes }} min</span>
            </div>
          </div>
        </div>

        <div class="timer-controls">
          <label class="minutes-input">
            <span>Cooking Minutes</span>
            <input
              v-model.number="inputMinutes"
              class="minutes-field"
              data-testid="acoustic-timer-minutes-input"
              max="120"
              min="5"
              step="1"
              type="number"
              @blur="onMinutesBlur"
              @keydown.enter="onMinutesEnter"
            >
          </label>

          <div class="action-buttons">
            <button
              class="pill-btn primary"
              :class="{ loading: loadingTimerStart }"
              data-testid="acoustic-timer-start"
              type="button"
              @click="handleTimerStart"
            >
              <span v-if="loadingTimerStart" class="btn-spinner" />
              {{ store.timer.running ? 'Running' : 'Start Cooking' }}
            </button>
            <button
              class="pill-btn ghost"
              :class="{ loading: loadingTimerPause }"
              data-testid="acoustic-timer-pause"
              :disabled="!store.timer.running"
              type="button"
              @click="handleTimerPause"
            >
              <span v-if="loadingTimerPause" class="btn-spinner" />
              Pause
            </button>
            <button
              class="pill-btn ghost"
              :class="{ loading: loadingTimerReset }"
              data-testid="acoustic-timer-reset"
              type="button"
              @click="handleTimerReset"
            >
              <span v-if="loadingTimerReset" class="btn-spinner" />
              Reset
            </button>
          </div>
        </div>

        <div v-if="phases.length > 0" class="phase-timeline">
          <h3>Cooking Phases</h3>
          <div class="timeline-track">
            <div
              v-for="(phase, index) in phases"
              :key="phase.id"
              class="timeline-phase"
              :class="{
                'timeline-phase--active': index === currentPhaseIndex,
                'timeline-phase--complete': index < currentPhaseIndex,
              }"
            >
              <div class="timeline-phase-header">
                <span class="timeline-phase-number">{{ index + 1 }}</span>
                <span class="timeline-phase-name">{{ phase.label }}</span>
              </div>
              <div class="timeline-phase-bar">
                <div
                  class="timeline-phase-fill"
                  :style="{ width: getPhaseProgress(index) + '%' }"
                />
              </div>
              <div class="timeline-phase-time">{{ phase.minutes }} min</div>
            </div>
          </div>
        </div>
      </article>

      <article class="card export-box">
        <div class="row-head compact">
          <h3>Export / Backup</h3>
        </div>
        <p>Export saved recipes as JSON for long-term archival.</p>
        <button class="pill-btn" :class="{ loading: loadingExport }" type="button" @click="exportRecipes">
          <span v-if="loadingExport" class="btn-spinner" />{{ loadingExport ? 'Exporting...' : 'Export Recipes (JSON)' }}
        </button>
        <p class="export-note">{{ store.recipeCount }} saved recipes currently.</p>
      </article>
    </section>

    <MultiTimer />

    <section class="card library-card">
      <div class="row-head">
        <div>
          <h3>Recipe Library</h3>
          <p>Save, load, rename, or delete recipes here.</p>
        </div>
        <strong data-testid="acoustic-scene-count">{{ store.recipeCount }}</strong>
      </div>

      <div class="scene-form">
        <input
          v-model="sceneName"
          class="scene-input"
          data-testid="acoustic-save-recipe-name"
          placeholder="Enter recipe name to save"
          type="text"
        >
        <button class="pill-btn" :class="{ loading: loadingSaveRecipe }" data-testid="acoustic-save-recipe-btn" type="button" @click="saveRecipe">
          <span v-if="loadingSaveRecipe" class="btn-spinner" />{{ loadingSaveRecipe ? 'Saving...' : 'Save Recipe' }}
        </button>
        <button class="pill-btn ghost" data-testid="acoustic-create-empty-recipe" type="button" @click="createEmptyRecipe">
          + New Recipe
        </button>
      </div>

      <div class="recipe-list" data-testid="acoustic-recipe-list">
        <article
          v-for="(recipe, rIndex) in store.savedRecipes"
          :key="recipe.id"
          class="recipe-row"
          :class="{ active: recipe.id === store.activeSavedRecipeId }"
        >
          <button
            class="recipe-main"
            :data-testid="`acoustic-recipe-row-${rIndex}`"
            type="button"
            @click="loadRecipe(recipe.id)"
          >
            <input
              v-if="editingRecipeId === recipe.id"
              v-model="editingRecipeName"
              class="recipe-name-input"
              :data-testid="`acoustic-recipe-name-input-${rIndex}`"
              type="text"
              @blur="commitRecipeRename"
              @keydown.enter.prevent="commitRecipeRename"
            >
            <template v-else>
              <span class="recipe-name">{{ recipe.name }}</span>
              <small>{{ recipe.ingredients.length }} items · {{ recipeTotalAmount(recipe) }}g · {{ recipe.timerMinutes }} Min</small>
            </template>
          </button>

          <div class="recipe-tools">
            <label class="time-picker">
              <span>Time</span>
              <select
                class="time-select"
                :data-testid="`acoustic-recipe-time-${rIndex}`"
                :value="recipe.timerMinutes"
                @change.stop="onRecipeTimeChange(recipe.id, $event)"
              >
                <option
                  v-for="minute in recipeTimeOptions(recipe)"
                  :key="`saved-${recipe.id}-${minute}`"
                  :value="minute"
                >
                  {{ minute }} Min
                </option>
              </select>
            </label>
            <button
              class="icon-btn"
              :data-testid="`acoustic-rename-recipe-${rIndex}`"
              title="Edit Recipe"
              type="button"
              @click.stop="startRecipeRename(recipe.id, recipe.name)"
            >
              ✏️
            </button>
            <button
              class="icon-btn"
              :class="{ loading: loadingDelete === recipe.id }"
              :data-testid="`acoustic-delete-recipe-${rIndex}`"
              title="Delete Recipe"
              type="button"
              @click.stop="removeRecipe(recipe.id)"
            >
              <span v-if="loadingDelete === recipe.id" class="btn-spinner-sm" />
              <template v-else>🗑️</template>
            </button>
          </div>
        </article>
        <p v-if="store.savedRecipes.length === 0" class="empty-line">No saved recipes yet. Save a mix result first.</p>
      </div>
    </section>
  </AcousticZenWindow>
</template>

<script setup>
  import { computed, onMounted, ref, watch } from 'vue'
  import { onBeforeRouteLeave } from 'vue-router'
  import AcousticZenWindow from '@/apps/acoustic-zen/components/AcousticZenWindow.vue'
  import MultiTimer from '@/apps/acoustic-zen/components/MultiTimer.vue'
  import { useAcousticZenStore } from '@/apps/acoustic-zen/stores/acousticZen'

  const store = useAcousticZenStore()

  const sceneName = ref('')
  const editingRecipeId = ref('')
  const editingRecipeName = ref('')
  const loadingTimerStart = ref(false)
  const loadingTimerPause = ref(false)
  const loadingTimerReset = ref(false)
  const loadingSaveRecipe = ref(false)
  const loadingExport = ref(false)
  const loadingDelete = ref('')
  const inputMinutes = ref(35)

  const circumference = 2 * Math.PI * 52

  const phases = computed(() => {
    if (store.activeSavedRecipeId) {
      const recipe = store.savedRecipes.find(r => r.id === store.activeSavedRecipeId)
      if (recipe && Array.isArray(recipe.phases) && recipe.phases.length > 0) {
        return recipe.phases
      }
    }
    const template = store.phaseTemplates[store.activeRecipe]
    if (template && template.phases && template.phases.length > 0) {
      return template.phases
    }
    return []
  })

  const currentPhaseIndex = computed(() => {
    return store.timer.currentPhaseIndex || 0
  })

  const currentPhase = computed(() => {
    if (phases.value.length === 0) return null
    return phases.value[currentPhaseIndex.value] || phases.value[0]
  })

  const currentPhaseSeconds = computed(() => {
    return store.timer.currentPhaseSeconds || 0
  })

  const displayTime = computed(() => {
    const seconds = currentPhaseSeconds.value
    const min = Math.floor(seconds / 60)
    const sec = seconds % 60
    return `${String(min).padStart(2, '0')}:${String(sec).padStart(2, '0')}`
  })

  const strokeOffset = computed(() => {
    if (!currentPhase.value) return circumference
    const total = currentPhase.value.minutes * 60
    const current = currentPhaseSeconds.value
    const progress = total > 0 ? current / total : 1
    return circumference * progress
  })

  const totalMinutes = computed(() => {
    return phases.value.reduce((sum, phase) => sum + phase.minutes, 0)
  })

  const totalElapsedSeconds = computed(() => {
    let elapsed = 0
    for (let i = 0; i < currentPhaseIndex.value; i++) {
      elapsed += phases.value[i].minutes * 60
    }
    elapsed += (phases.value[currentPhaseIndex.value]?.minutes * 60 || 0) - currentPhaseSeconds.value
    return elapsed
  })

  const elapsedRatio = computed(() => {
    const total = totalMinutes.value * 60
    return total > 0 ? Math.min(totalElapsedSeconds.value / total, 1) : 0
  })

  const currentElapsedLabel = computed(() => {
    const seconds = totalElapsedSeconds.value
    const min = Math.floor(seconds / 60)
    const sec = seconds % 60
    return `${min}:${String(sec).padStart(2, '0')}`
  })

  const totalMinutesLabel = computed(() => {
    const min = totalMinutes.value
    return `${min}:00`
  })

  watch(() => store.timer.minutes, newMinutes => {
    inputMinutes.value = newMinutes
  })

  watch(() => store.activeSavedRecipeId, () => {
    if (phases.value.length > 0) {
      store.timer.currentPhaseIndex = 0
      store.timer.currentPhaseSeconds = phases.value[0].minutes * 60
    }
  })

  onMounted(async () => {
    if (!store.ready) {
      await store.bootstrap()
    }
    inputMinutes.value = store.timer.minutes
    if (phases.value.length > 0 && store.timer.currentPhaseSeconds === 0) {
      store.timer.currentPhaseIndex = 0
      store.timer.currentPhaseSeconds = phases.value[0].minutes * 60
    }
  })

  onBeforeRouteLeave(to => {
    if (!String(to.path || '').startsWith('/apps/acoustic-zen')) {
      store.teardown()
    }
  })

  function getPhaseProgress (phaseIndex) {
    if (phaseIndex < currentPhaseIndex.value) return 100
    if (phaseIndex > currentPhaseIndex.value) return 0
    if (!currentPhase.value) return 0
    const total = currentPhase.value.minutes * 60
    const current = currentPhaseSeconds.value
    return total > 0 ? ((total - current) / total) * 100 : 0
  }

  function handleTimerStart () {
    loadingTimerStart.value = true
    setTimeout(() => {
      loadingTimerStart.value = false
    }, 400)
    if (phases.value.length > 0) {
      store.startPhaseCooking()
    } else {
      store.startTimer()
    }
  }

  function handleTimerPause () {
    loadingTimerPause.value = true
    setTimeout(() => {
      loadingTimerPause.value = false
    }, 300)
    store.pauseTimer()
  }

  function handleTimerReset () {
    loadingTimerReset.value = true
    setTimeout(() => {
      loadingTimerReset.value = false
    }, 300)
    store.resetTimer()
  }

  function onMinutesBlur () {
    setMinutes()
  }

  function onMinutesEnter () {
    setMinutes()
  }

  function setMinutes () {
    const minutes = Math.max(5, Math.min(120, inputMinutes.value || 35))
    inputMinutes.value = minutes
    store.setTimerMinutes(minutes, 'input')
  }

  function saveRecipe () {
    if (loadingSaveRecipe.value) return
    loadingSaveRecipe.value = true
    const created = store.saveRecipe(sceneName.value)
    if (!created) {
      loadingSaveRecipe.value = false
      return
    }
    sceneName.value = ''
    setTimeout(() => {
      loadingSaveRecipe.value = false
    }, 500)
  }

  function createEmptyRecipe () {
    const created = store.createEmptyRecipe('New Recipe')
    if (!created) return
    startRecipeRename(created.id, created.name)
  }

  function loadRecipe (recipeId = '') {
    if (!recipeId) return
    store.loadRecipe(recipeId)
  }

  function onRecipeTimeChange (recipeId = '', event) {
    store.setRecipeCookMinutes(recipeId, Number(event?.target?.value || 0), 'recipe_select')
  }

  function startRecipeRename (recipeId = '', recipeName = '') {
    editingRecipeId.value = String(recipeId || '')
    editingRecipeName.value = String(recipeName || '')
  }

  function commitRecipeRename () {
    const recipeId = editingRecipeId.value
    if (!recipeId) return
    store.renameRecipe(recipeId, editingRecipeName.value)
    editingRecipeId.value = ''
    editingRecipeName.value = ''
  }

  function removeRecipe (recipeId = '') {
    if (loadingDelete.value === recipeId) return
    loadingDelete.value = recipeId
    if (editingRecipeId.value === recipeId) {
      editingRecipeId.value = ''
      editingRecipeName.value = ''
    }
    store.deleteRecipe(recipeId)
    setTimeout(() => {
      loadingDelete.value = ''
    }, 400)
  }

  function recipeTotalAmount (recipe) {
    return Math.round(
      (Array.isArray(recipe?.ingredients) ? recipe.ingredients : []).reduce(
        (sum, item) => sum + Number(item?.amount || 0),
        0,
      ),
    )
  }

  function recipeTimeOptions (recipe) {
    const options = [10, 15, 20, 25, 30, 35, 40, 45, 50, 60, 75, 90, 120]
    const current = Number(recipe?.timerMinutes || 0)
    if (current > 0 && !options.includes(current)) {
      options.push(current)
    }
    return options.sort((a, b) => a - b)
  }

  function exportRecipes () {
    if (loadingExport.value) return
    loadingExport.value = true
    const payload = {
      exportedAt: new Date().toISOString(),
      recipes: store.savedRecipes,
    }

    let exported = false
    if (typeof window !== 'undefined' && typeof document !== 'undefined') {
      try {
        const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' })
        const url = window.URL.createObjectURL(blob)
        const link = document.createElement('a')
        const stamp = new Date().toISOString().replace(/[:.]/g, '-')
        link.href = url
        link.download = `acoustic-zen-recipes-${stamp}.json`
        document.body.append(link)
        link.click()
        link.remove()
        window.URL.revokeObjectURL(url)
        exported = true
      } catch {
        exported = false
      }
    }

    store.error = exported ? '' : 'Export failed. Please try again later.'
    setTimeout(() => {
      loadingExport.value = false
    }, 500)
  }
</script>

<style scoped>
.card {
  border-radius: 20px;
  padding: 20px;
  background: linear-gradient(155deg, #f2ece4 0%, #e6dfd6 50%, #ddd4ca 100%);
  box-shadow: 6px 6px 16px rgba(168, 158, 148, 0.4), -5px -5px 14px rgba(255, 252, 248, 0.9);
  position: relative;
  overflow: hidden;
}

.card.timer-main::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 3px;
  background: linear-gradient(90deg, #d97c5e, #c8765a, #c4604e);
}

.timer-grid {
  display: grid;
  gap: 16px;
  grid-template-columns: 1.2fr 0.8fr;
}

.row-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 12px;
  margin-bottom: 16px;
}

.row-head h2 {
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
  box-shadow: 4px 4px 10px rgba(170, 130, 115, 0.4), -3px -3px 8px rgba(255, 252, 248, 0.9);
  color: #fff;
  font: inherit;
  font-weight: 700;
  font-size: 14px;
  text-decoration: none;
  cursor: pointer;
  min-height: 44px;
  transition: all 0.2s ease;
}

.pill-btn:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: 6px 6px 14px rgba(170, 130, 115, 0.48), -4px -4px 10px rgba(255, 252, 248, 0.92);
}

.pill-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.pill-btn.ghost {
  background: linear-gradient(145deg, #f0ebe5, #e8e2db);
  color: #5a4540;
  border: 1px solid rgba(200, 185, 175, 0.3);
}

.pill-btn.ghost:hover:not(:disabled) {
  color: #c4604e;
}

.timer-display {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 24px;
  margin: 24px 0;
}

.timeline-progress-bar {
  width: 100%;
  max-width: 500px;
}

.timeline-track-bar {
  position: relative;
  height: 36px;
  display: flex;
  border-radius: 8px;
  overflow: hidden;
  background: #e0d5c8;
}

.timeline-segment {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #f5f0ea;
  transition: all 0.3s ease;
}

.timeline-segment--complete {
  background: linear-gradient(145deg, #d97c5e, #c4604e);
}

.timeline-segment--complete .timeline-segment-label {
  color: #fff;
}

.timeline-segment--active {
  background: linear-gradient(145deg, rgba(217, 124, 94, 0.4), rgba(196, 96, 78, 0.3));
  border-right: 2px solid #d97c5e;
}

.timeline-segment--active .timeline-segment-label {
  color: #3a2e28;
  font-weight: 700;
}

.timeline-segment-label {
  font-size: 11px;
  color: #7a6a5a;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  padding: 0 4px;
}

.timeline-cursor {
  position: absolute;
  top: -6px;
  transform: translateX(-50%);
  display: flex;
  flex-direction: column;
  align-items: center;
  pointer-events: none;
  transition: left 0.3s ease;
}

.timeline-cursor-dot {
  width: 14px;
  height: 14px;
  border-radius: 50%;
  background: #d97c5e;
  border: 3px solid #fff;
  box-shadow: 0 2px 6px rgba(217, 124, 94, 0.4);
}

.timeline-cursor-time {
  margin-top: 4px;
  font-size: 11px;
  font-weight: 700;
  color: #d97c5e;
  background: #fff;
  padding: 2px 6px;
  border-radius: 4px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
}

.timeline-time-labels {
  display: flex;
  justify-content: space-between;
  margin-top: 6px;
  font-size: 11px;
  color: #7a6a5a;
}

.timer-circle {
  position: relative;
  width: 200px;
  height: 200px;
}

.progress-ring {
  transform: rotate(-90deg);
}

.progress-ring-bg {
  fill: none;
  stroke: #e0d5c8;
  stroke-width: 8;
}

.progress-ring-fill {
  fill: none;
  stroke: url(#gradient);
  stroke-width: 8;
  stroke-linecap: round;
  transition: stroke-dashoffset 0.3s ease;
}

.timer-text {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  text-align: center;
}

.timer-digits {
  font-size: 36px;
  font-weight: 700;
  color: #3a2e28;
  font-variant-numeric: tabular-nums;
}

.timer-label {
  font-size: 14px;
  color: #7a6a5a;
  margin-top: 4px;
}

.phase-dots {
  display: flex;
  gap: 12px;
  justify-content: center;
  flex-wrap: wrap;
}

.phase-dot {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 8px 12px;
  border-radius: 12px;
  background: #f0ebe5;
  min-width: 70px;
  transition: all 0.3s ease;
}

.phase-dot--active {
  background: linear-gradient(145deg, #d97c5e, #c4604e);
  color: #fff;
  box-shadow: 0 4px 12px rgba(217, 124, 94, 0.3);
  transform: scale(1.05);
}

.phase-dot--complete {
  background: #c8bfb4;
  opacity: 0.6;
}

.phase-dot-label {
  font-size: 12px;
  font-weight: 600;
}

.phase-dot-time {
  font-size: 11px;
  margin-top: 2px;
}

.phase-dot--active .phase-dot-time {
  color: rgba(255, 255, 255, 0.9);
}

.timer-controls {
  display: flex;
  flex-direction: column;
  gap: 16px;
  align-items: center;
  margin: 20px 0;
}

.minutes-input {
  display: flex;
  align-items: center;
  gap: 8px;
  color: #7a6a5a;
}

.minutes-field {
  width: 80px;
  padding: 8px 12px;
  border: 2px solid #e0d5c8;
  border-radius: 10px;
  background: #fff;
  color: #3a2e28;
  font-size: 16px;
  font-weight: 600;
  text-align: center;
}

.minutes-field:focus {
  outline: none;
  border-color: #d97c5e;
}

.action-buttons {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
  justify-content: center;
}

.phase-timeline {
  margin-top: 20px;
}

.phase-timeline h3 {
  margin: 0 0 12px;
  color: #3a2e28;
  font-size: 15px;
}

.timeline-track {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.timeline-phase {
  padding: 10px 12px;
  border-radius: 10px;
  background: #f5f0ea;
  transition: all 0.3s ease;
}

.timeline-phase--active {
  background: linear-gradient(145deg, rgba(217, 124, 94, 0.15), rgba(196, 96, 78, 0.1));
  border-left: 3px solid #d97c5e;
}

.timeline-phase--complete {
  opacity: 0.6;
}

.timeline-phase-header {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 6px;
}

.timeline-phase-number {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  background: #e0d5c8;
  color: #7a6a5a;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  font-weight: 700;
}

.timeline-phase--active .timeline-phase-number {
  background: #d97c5e;
  color: #fff;
}

.timeline-phase--complete .timeline-phase-number {
  background: #a09688;
  color: #fff;
}

.timeline-phase-name {
  font-weight: 600;
  color: #3a2e28;
}

.timeline-phase-bar {
  height: 6px;
  background: #e0d5c8;
  border-radius: 3px;
  overflow: hidden;
  margin-bottom: 4px;
}

.timeline-phase-fill {
  height: 100%;
  background: linear-gradient(90deg, #d97c5e, #c4604e);
  transition: width 0.3s ease;
}

.timeline-phase--complete .timeline-phase-fill {
  width: 100%;
}

.timeline-phase-time {
  font-size: 12px;
  color: #7a6a5a;
}

.export-box p {
  margin: 8px 0 0;
  color: #7a6a5a;
  line-height: 1.5;
}

.export-note {
  margin-top: 10px;
  font-size: 12px;
  color: #8a7a70;
}

.library-card {
  margin-top: 4px;
}

.scene-form {
  margin-top: 12px;
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.scene-input {
  min-width: 200px;
  flex: 1;
  border: 0;
  border-radius: 12px;
  padding: 8px 10px;
  background: #f5f0ea;
  color: #3a2e28;
  font: inherit;
}

.scene-input:focus {
  outline: 3px solid #c4604e;
}

.recipe-list {
  margin-top: 12px;
  display: grid;
  gap: 8px;
  max-height: 400px;
  overflow: auto;
}

.recipe-row {
  border-radius: 14px;
  padding: 10px 12px;
  background: linear-gradient(145deg, #ece5dd, #e3dcd4);
  display: grid;
  gap: 8px;
}

.recipe-row.active {
  background: linear-gradient(145deg, #d97c5e 0%, #c4604e 100%);
  color: #fff;
}

.recipe-row.active small {
  color: rgba(255, 255, 255, 0.85);
}

.recipe-row.active .time-picker {
  color: rgba(255, 255, 255, 0.85);
}

.recipe-main {
  border: 0;
  text-align: left;
  background: transparent;
  color: inherit;
  padding: 0;
  cursor: pointer;
  display: grid;
  gap: 4px;
}

.recipe-name {
  font-weight: 700;
}

.recipe-main small {
  color: #8a7a70;
}

.recipe-name-input {
  border: 0;
  border-radius: 10px;
  padding: 7px 8px;
  background: #f5f0ea;
  color: #3a2e28;
  font: inherit;
}

.recipe-tools {
  display: flex;
  gap: 8px;
  align-items: center;
}

.time-picker {
  display: inline-flex;
  gap: 6px;
  align-items: center;
  font-size: 12px;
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

.icon-btn {
  border: 0;
  border-radius: 10px;
  width: 40px;
  height: 40px;
  background: linear-gradient(145deg, #f0ebe5, #e8e2db);
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 16px;
}

.empty-line {
  margin: 0;
  color: #8a7a70;
  text-align: center;
  padding: 20px;
}

@keyframes btn-spin {
  to { transform: rotate(360deg); }
}

.btn-spinner {
  display: inline-block;
  width: 14px;
  height: 14px;
  border: 2px solid rgba(255, 255, 255, 0.4);
  border-top-color: #fff;
  border-radius: 50%;
  animation: btn-spin 0.7s linear infinite;
  margin-right: 6px;
}

.btn-spinner-sm {
  display: inline-block;
  width: 12px;
  height: 12px;
  border: 2px solid rgba(90, 69, 64, 0.3);
  border-top-color: #5a4540;
  border-radius: 50%;
  animation: btn-spin 0.7s linear infinite;
}

.pill-btn.loading {
  opacity: 0.75;
  pointer-events: none;
}

@media (max-width: 1200px) {
  .timer-grid {
    grid-template-columns: 1fr;
  }
}
</style>
