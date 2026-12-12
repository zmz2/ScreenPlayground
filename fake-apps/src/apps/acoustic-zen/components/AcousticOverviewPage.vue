<template>
  <!-- Toast Notification -->
  <div v-if="toastText" class="acoustic-toast" :class="`toast-${toastType}`">
    <span>{{ toastText }}</span>
  </div>

  <AcousticZenWindow
    :active-preset-label="store.activeRecipeLabel"
    active-view="overview"
    :remaining-label="store.remainingLabel"
    stage-hint="View flavor goals, recipe volume, and current progress"
    stage-title="Today's Plan"
    :status-text="store.error || (store.loading ? 'Loading...' : 'Ready')"
  >
    <section class="summary-grid">
      <article class="card primary">
        <p class="card-kicker">Today's Flavor Goal</p>
        <h2 data-testid="acoustic-active-goal">{{ store.activeFlavorGoalLabel }}</h2>
        <p data-testid="acoustic-goal-summary">{{ store.goalNarrative }}</p>
        <div class="goal-actions">
          <RouterLink class="pill-btn" to="/apps/acoustic-zen/mix">Go to Recipe Editor</RouterLink>
          <RouterLink class="pill-btn ghost" to="/apps/acoustic-zen/cook">View Cooking Progress</RouterLink>
        </div>
      </article>

      <article class="card metrics">
        <h3>Current Preparation Status</h3>
        <div class="metric-list">
          <div>
            <span>Current Recipe</span>
            <strong data-testid="acoustic-active-preset">{{ store.activeRecipeLabel }}</strong>
          </div>
          <div>
            <span>Total Mix Volume</span>
            <strong data-testid="acoustic-mix-energy">{{ Math.round(store.totalCookingMinutes) }} g</strong>
          </div>
          <div>
            <span>Ingredient Count</span>
            <strong data-testid="acoustic-ingredient-count">{{ store.ingredientCount }} items</strong>
          </div>
          <div>
            <span>Saved Recipes</span>
            <strong data-testid="acoustic-scene-count">{{ store.recipeCount }}</strong>
          </div>
        </div>
      </article>
    </section>

    <section class="card compact-goals">
      <div class="row-head">
        <div>
          <p class="card-kicker">Flavor Direction</p>
          <h3>Switch Flavor Goal</h3>
        </div>
      </div>
      <div class="goal-pills">
        <button
          v-for="goal in store.flavorGoalRows"
          :key="goal.id"
          class="goal-pill"
          :class="{ active: goal.active }"
          :data-testid="`acoustic-goal-${goal.id}`"
          type="button"
          @click="applyFlavorGoal(goal.id)"
        >
          {{ goal.name }}
        </button>
      </div>
    </section>

    <section class="card">
      <div class="row-head">
        <div>
          <p class="card-kicker">Recently Saved</p>
          <h3>Recent Recipes</h3>
        </div>
        <RouterLink class="pill-btn ghost" to="/apps/acoustic-zen/cook">Enter Cooking Progress</RouterLink>
      </div>
      <div v-if="store.savedRecipes.length > 0" class="recent-grid">
        <article
          v-for="recipe in recentRecipes"
          :key="recipe.id"
          class="recent-card"
        >
          <strong>{{ recipe.name }}</strong>
          <small>{{ formatRecipeDate(recipe.createdAt) }} · {{ recipe.ingredients.length }} ingredients · {{ recipe.timerMinutes }} min</small>
          <button class="pill-btn" type="button" @click="loadRecipe(recipe.id)">Continue with this recipe</button>
        </article>
      </div>
      <div v-else class="empty-state">
        <div aria-hidden="true" class="empty-illustration">
          <svg fill="none" viewBox="0 0 80 60" xmlns="http://www.w3.org/2000/svg">
            <ellipse
              cx="40"
              cy="50"
              fill="#e0d8d0"
              opacity="0.6"
              rx="28"
              ry="6"
            />
            <circle
              cx="40"
              cy="30"
              r="20"
              stroke="#c8b8a8"
              stroke-dasharray="3 2.5"
              stroke-width="2"
            />
            <circle
              cx="40"
              cy="30"
              r="10"
              stroke="#d4a090"
              stroke-dasharray="2 2"
              stroke-width="1.5"
            />
            <circle cx="40" cy="30" fill="#d97c5e" r="3" />
            <path d="M40 10 Q44 16 40 18 Q36 16 40 10Z" fill="#c8b8a8" opacity="0.7" />
          </svg>
        </div>
        <p class="empty-title">No saved recipes yet</p>
        <p class="empty-desc">Mix flavors in the recipe editor first. After saving, you can quickly load them here.</p>
        <RouterLink class="pill-btn" to="/apps/acoustic-zen/mix">Go to Recipe Editor</RouterLink>
      </div>
    </section>
  </AcousticZenWindow>
</template>

<script setup>
  import { computed, onMounted, ref } from 'vue'
  import { onBeforeRouteLeave, useRouter } from 'vue-router'
  import AcousticZenWindow from '@/apps/acoustic-zen/components/AcousticZenWindow.vue'
  import { useAcousticZenStore } from '@/apps/acoustic-zen/stores/acousticZen'

  const store = useAcousticZenStore()
  const router = useRouter()

  const toastText = ref('')
  const toastType = ref('success')
  let toastTimer = null

  function showToast (message, type = 'success', duration = 2500) {
    if (toastTimer) clearTimeout(toastTimer)
    toastText.value = message
    toastType.value = type
    toastTimer = setTimeout(() => {
      toastText.value = ''
    }, duration)
  }

  const dateFormatter = new Intl.DateTimeFormat('en', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })

  const recentRecipes = computed(() => store.savedRecipes.slice(0, 4))

  onMounted(async () => {
    if (!store.ready) {
      await store.bootstrap()
    }
    store.markBoardViewed()
  })

  onBeforeRouteLeave(to => {
    if (!String(to.path || '').startsWith('/apps/acoustic-zen')) {
      store.teardown()
    }
  })

  function applyFlavorGoal (goalId = '') {
    if (!goalId) return
    const goal = store.flavorGoalRows.find(g => g.id === goalId)
    store.applyFlavorGoal(goalId)
    if (goal) {
      showToast(`Switched to "${goal.name}" flavor goal`, 'success')
    }
  }

  function loadRecipe (recipeId = '') {
    if (!recipeId) return
    const ok = store.loadRecipe(recipeId)
    if (ok) {
      showToast('Recipe loaded, navigating to editor...', 'success')
      router.push('/apps/acoustic-zen/mix')
    } else {
      showToast('Failed to load recipe', 'error')
    }
  }

  function formatRecipeDate (iso = '') {
    const parsed = new Date(iso)
    if (Number.isNaN(parsed.getTime())) return 'Unknown time'
    return dateFormatter.format(parsed)
  }
</script>

<style scoped>
.summary-grid {
  display: grid;
  gap: 10px;
  grid-template-columns: 1.1fr 0.9fr;
}

.card {
  border-radius: 20px;
  padding: 16px;
  background: linear-gradient(155deg, #f2ece4 0%, #e6dfd6 50%, #ddd4ca 100%);
  box-shadow: 6px 6px 16px rgba(168, 158, 148, 0.4), -5px -5px 14px rgba(255, 252, 248, 0.9);
  position: relative;
  overflow: hidden;
  transition: transform 0.25s cubic-bezier(0.34, 1.56, 0.64, 1), box-shadow 0.25s ease;
}

.card:hover {
  transform: translateY(-2px);
  box-shadow: 8px 8px 20px rgba(168, 158, 148, 0.45), -6px -6px 16px rgba(255, 252, 248, 0.92);
}

.card.primary::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 3px;
  background: linear-gradient(90deg, #d97c5e, #c8765a, #c4604e);
  border-radius: 20px 20px 0 0;
}

.card.primary {
  padding-top: 18px;
}

.card-kicker {
  margin: 0;
  font-size: 11px;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  color: #b89080;
  font-weight: 600;
}

.primary h2 {
  margin: 8px 0 0;
  font-size: clamp(22px, 2.1vw, 28px);
  color: #3a2e28;
  font-weight: 800;
  letter-spacing: -0.01em;
}

.primary p {
  margin: 6px 0 0;
  color: #7a6a5a;
  line-height: 1.55;
  font-size: 14px;
}

.goal-actions {
  margin-top: 12px;
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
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
  border-color: rgba(200, 150, 130, 0.2);
}

.pill-btn.ghost:focus-visible {
  outline: 3px solid #c4604e;
  outline-offset: 2px;
}

.metrics h3 {
  margin: 0;
  font-size: 15px;
  color: #3a2e28;
}

.metric-list {
  margin-top: 10px;
  display: grid;
  gap: 8px;
}

.metric-list div {
  border-radius: 14px;
  padding: 8px 12px;
  background: linear-gradient(145deg, #ece5dd, #e3dcd4);
  box-shadow: inset 3px 3px 8px rgba(180, 172, 162, 0.38), inset -3px -3px 8px rgba(250, 247, 243, 0.88);
  display: flex;
  justify-content: space-between;
  gap: 8px;
  align-items: center;
  transition: all 0.2s ease;
}

.metric-list div:hover {
  background: linear-gradient(145deg, #e8e1d9, #ddd6ce);
}

.metric-list span {
  color: #7a6a5a;
  font-size: 13px;
}

.metric-list strong {
  font-size: 15px;
  color: #3a2e28;
}

.row-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 10px;
}

.row-head h3 {
  margin: 6px 0 0;
  color: #3a2e28;
}

.goal-grid {
  margin-top: 10px;
  display: grid;
  gap: 8px;
  grid-template-columns: repeat(3, minmax(0, 1fr));
}

.goal-card {
  border: 0;
  border-radius: 16px;
  padding: 12px 14px;
  text-align: left;
  color: #3a3530;
  background: linear-gradient(155deg, #f2ece4, #e6dfd6);
  box-shadow: 5px 5px 10px rgba(175, 165, 155, 0.42), -4px -4px 8px rgba(255, 252, 248, 0.9);
  cursor: pointer;
  display: grid;
  gap: 6px;
  transition: all 0.22s cubic-bezier(0.34, 1.56, 0.64, 1);
  min-height: 44px;
  border: 1px solid rgba(200, 185, 175, 0.2);
}

.goal-card:hover {
  transform: translateY(-3px) scale(1.01);
  box-shadow: 7px 7px 14px rgba(175, 165, 155, 0.5), -5px -5px 12px rgba(255, 252, 248, 0.92);
}

.goal-card:focus-visible {
  outline: 3px solid #c4604e;
  outline-offset: 2px;
}

.goal-card.active {
  background: linear-gradient(145deg, #d97c5e 0%, #c4604e 100%);
  color: #fff;
  box-shadow: inset 3px 3px 8px rgba(170, 80, 60, 0.25), inset -3px -3px 8px rgba(255, 200, 180, 0.15), 0 0 0 3px rgba(217, 124, 94, 0.2);
  border-color: transparent;
  transform: translateY(-1px);
}

.goal-card.active small {
  color: rgba(255, 255, 255, 0.88);
}

.goal-card small {
  color: #8a7a70;
  line-height: 1.45;
  font-size: 12px;
}

.compact-goals {
  margin-top: 10px;
}

.goal-pills {
  margin-top: 10px;
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.goal-pill {
  border: 0;
  border-radius: 999px;
  padding: 8px 16px;
  font: inherit;
  color: #3a3530;
  background: linear-gradient(145deg, #f0ebe5, #e8e2db);
  box-shadow: 4px 4px 8px rgba(175, 165, 155, 0.38), -3px -3px 6px rgba(255, 252, 248, 0.9);
  cursor: pointer;
  min-height: 40px;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.22s cubic-bezier(0.34, 1.56, 0.64, 1);
  font-weight: 600;
  position: relative;
}

.goal-pill:hover {
  transform: translateY(-2px);
  box-shadow: 5px 5px 10px rgba(175, 165, 155, 0.45), -4px -4px 8px rgba(255, 252, 248, 0.92);
}

.goal-pill:focus-visible {
  outline: 3px solid #c4604e;
  outline-offset: 2px;
}

.goal-pill.active {
  background: linear-gradient(145deg, #d97c5e 0%, #c4604e 100%);
  color: #fff;
  box-shadow: inset 3px 3px 6px rgba(170, 80, 60, 0.25), inset -3px -3px 6px rgba(255, 200, 180, 0.15), 0 0 0 3px rgba(217, 124, 94, 0.2);
  font-weight: 700;
  transform: translateY(-1px);
}

.goal-pill.active::after {
  content: '✓';
  position: absolute;
  right: 10px;
  top: 50%;
  transform: translateY(-50%);
  font-size: 12px;
  opacity: 0.9;
}

.recent-grid {
  margin-top: 10px;
  display: grid;
  gap: 8px;
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.recent-card {
  border-radius: 16px;
  padding: 14px;
  background: linear-gradient(145deg, #ece5dd, #e3dcd4);
  box-shadow: inset 3px 3px 8px rgba(180, 172, 162, 0.38), inset -3px -3px 8px rgba(250, 247, 243, 0.88);
  display: grid;
  gap: 8px;
  transition: all 0.22s ease;
  border-left: 3px solid transparent;
}

.recent-card:hover {
  transform: translateY(-2px);
  box-shadow: 5px 5px 12px rgba(175, 165, 155, 0.45), -4px -4px 10px rgba(255, 252, 248, 0.92);
  border-left-color: #d97c5e;
}

.recent-card strong {
  font-size: 15px;
  color: #3a2e28;
}

.recent-card small {
  color: #8a7a70;
}

.empty-text {
  margin: 10px 0 0;
  color: #5b7089;
}

.empty-state {
  margin-top: 10px;
  display: grid;
  gap: 8px;
  align-items: center;
  text-align: center;
  padding: 24px 16px;
  background: linear-gradient(145deg, #f0e9e0, #e6dfd6);
  border-radius: 16px;
  box-shadow: inset 3px 3px 8px rgba(180, 170, 158, 0.32), inset -3px -3px 8px rgba(252, 248, 244, 0.88);
  border: 1px solid rgba(200, 185, 175, 0.2);
}

.empty-illustration {
  display: flex;
  justify-content: center;
  margin-bottom: 4px;
}

.empty-illustration svg {
  width: 80px;
  height: 60px;
}

.empty-title {
  margin: 0;
  font-size: 15px;
  font-weight: 700;
  color: #5a4540;
}

.empty-desc {
  margin: 0;
  font-size: 13px;
  color: #8a7a70;
  line-height: 1.5;
  max-width: 320px;
  justify-self: center;
}

.empty-state .pill-btn {
  justify-self: center;
  margin-top: 4px;
}

@media (max-width: 1100px) {
  .summary-grid,
  .goal-grid,
  .recent-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 900px) {
  .row-head,
  .goal-actions {
    flex-direction: column;
    align-items: flex-start;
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

.toast-error {
  background: linear-gradient(145deg, #c45050 0%, #a03030 100%);
  color: #fff;
  border: 1px solid rgba(196, 80, 80, 0.4);
}

@keyframes acoustic-toast-in {
  from {
    opacity: 0;
    transform: translateX(-50%) translateY(-16px);
  }
  to {
    opacity: 1;
    transform: translateX(-50%) translateY(0);
  }
}
</style>
