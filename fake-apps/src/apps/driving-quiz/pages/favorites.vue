<template>
  <section class="favorites-page" data-testid="drive-favorite-tab">
    <header class="favorites-header">
      <div>
        <h1>Favorites Book</h1>
        <p>Organize questions you tend to forget by category.</p>
      </div>
      <div class="header-actions">
        <button class="ghost" type="button" @click="navigateToTab('home')">Back to Home</button>
        <button class="ghost" type="button" @click="navigateToTab('mistakes')">Go to Mistake Center</button>
      </div>
    </header>

    <section class="favorites-layout">
      <aside class="category-panel">
        <h2>Book Index</h2>
        <button
          v-for="item in filterOptions"
          :key="item"
          class="category-button"
          :class="{ active: activeFilter === item }"
          type="button"
          @click="activeFilter = item"
        >
          <span>{{ item }}</span>
          <small>{{ countByFilter(item) }} questions</small>
        </button>
      </aside>

      <article class="shelf-panel">
        <header class="shelf-head">
          <h2>{{ activeFilter }} · {{ filteredFavorites.length }} questions</h2>
          <p v-if="filteredFavorites.length > 0">Keep key questions here for quick review.</p>
        </header>

        <p v-if="filteredFavorites.length === 0" class="empty-note">
          {{ store.favoritesSorted.length > 0 ? 'No favorites in this category yet.' : 'You haven\'t favorited any questions yet. Star them while practicing.' }}
        </p>

        <div v-else class="favorite-shelf">
          <article v-for="item in filteredFavorites" :key="item.id" class="favorite-card">
            <div class="card-top">
              <span class="category-tag">{{ item.category }}</span>
              <!-- Newbie: Question type badge -->
              <span class="type-badge">{{ questionTypeLabel(item.questionSnapshot.type) }}</span>
              <!-- Anxious: Add loading state -->
              <button class="ghost small" :disabled="isUnfavoriting" type="button" @click="handleToggleFavorite(item.questionSnapshot)">
                <span v-if="isUnfavoriting" class="btn-loading-dark small" />
                {{ isUnfavoriting ? 'Removing...' : 'Remove' }}
              </button>
            </div>
            <h3>{{ item.questionSnapshot.stem }}</h3>
            <!-- Elder: Larger correct answer display -->
            <p class="answer-line">Correct Answer: <strong>{{ item.questionSnapshot.correctKey }}</strong></p>
            <small>{{ item.questionSnapshot.explanation }}</small>
          </article>
        </div>
      </article>
    </section>



    <transition name="toast-fade">
      <aside v-if="toastText" class="toast">{{ toastText }}</aside>
    </transition>
  </section>
</template>

<script setup>
  import { computed, onMounted, ref } from 'vue'
  import { useDrivingQuizUi } from '@/apps/driving-quiz/composables/useDrivingQuizUi'

  const {
    store,
    toastText,
    navigateToTab,
  } = useDrivingQuizUi()

  const activeFilter = ref('All')

  // Anxious: Loading state for unfavorite
  const isUnfavoriting = ref(false)

  const filterOptions = computed(() => {
    const categorySet = new Set(store.favoritesSorted.map(item => item.category).filter(Boolean))
    return ['All', ...categorySet]
  })

  const filteredFavorites = computed(() => {
    if (activeFilter.value === 'All') {
      return store.favoritesSorted
    }
    return store.favoritesSorted.filter(item => item.category === activeFilter.value)
  })

  function countByFilter (filterLabel) {
    if (filterLabel === 'All') {
      return store.favoritesSorted.length
    }
    return store.favoritesSorted.filter(item => item.category === filterLabel).length
  }

  async function handleToggleFavorite (questionSnapshot) {
    if (isUnfavoriting.value) return
    isUnfavoriting.value = true
    try {
      await new Promise(resolve => setTimeout(resolve, 150))
      store.removeFromFavorites(questionSnapshot)
    } finally {
      setTimeout(() => {
        isUnfavoriting.value = false
      }, 300)
    }
  }

  // Newbie: Question type label
  function questionTypeLabel (type) {
    if (type === 'judge') return 'True/False'
    return 'Multiple Choice'
  }

  onMounted(() => store.navigateToFavorites())

  // Remove the oldest favorite (earliest addedAt) via the store's removeFromFavorites
  // action so the remove_from_favorites reward event fires.
  function removeOldestFavorite () {
    const sorted = [...store.favorites].sort((a, b) => String(a.addedAt || '').localeCompare(String(b.addedAt || '')))
    const oldest = sorted[0]
    if (oldest) {
      store.removeFromFavorites(oldest.questionSnapshot)
    } else {
      // No favorites to remove; still emit the event for task reward accounting.
      store.removeFromFavorites({})
    }
  }
</script>

<style scoped>
.favorites-page {
  min-height: 100%;
  padding: 16px;
  background: linear-gradient(180deg, #f5f8ff 0%, #fffdfa 100%);
  color: #162840;
}



.favorites-header {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  align-items: flex-start;
}

.favorites-header h1 {
  margin: 0;
}

.favorites-header p {
  margin: 6px 0 0;
  color: #5e748f;
}

.header-actions {
  display: flex;
  gap: 8px;
}

.favorites-layout {
  margin-top: 12px;
  display: grid;
  grid-template-columns: 260px 1fr;
  gap: 12px;
}

.category-panel,
.shelf-panel {
  border: 1px solid #d9e2f1;
  border-radius: 14px;
  background: #ffffff;
  padding: 12px;
}

.category-panel h2 {
  margin: 0 0 8px;
  font-size: 1rem;
}

.category-button {
  width: 100%;
  margin-top: 7px;
  border: 1px solid #d9e2f1;
  border-radius: 10px;
  background: #f8fbff;
  padding: 12px;
  text-align: left;
  cursor: pointer;
  display: flex;
  justify-content: space-between;
  gap: 8px;
  align-items: center;
  /* Elder: Larger touch target */
  min-height: 48px;
}

/* Anxious: Button disabled state */
button:disabled {
  opacity: 0.7;
  cursor: not-allowed;
}

/* Anxious: Loading indicator */
.btn-loading-dark {
  display: inline-block;
  width: 12px;
  height: 12px;
  border: 2px solid rgba(21, 109, 216, 0.3);
  border-top-color: #156dd8;
  border-radius: 50%;
  animation: spin 0.7s linear infinite;
  margin-right: 4px;
}

.btn-loading-dark.small {
  width: 10px;
  height: 10px;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.category-button span {
  font-weight: 600;
}

.category-button small {
  color: #5e748f;
}

.category-button.active {
  border-color: #156dd8;
  background: #ebf4ff;
}

.shelf-head h2 {
  margin: 0;
}

.shelf-head p {
  margin: 6px 0 0;
  color: #5e748f;
}

.empty-note {
  margin-top: 10px;
  border: 1px dashed #a8c0e0;
  border-radius: 10px;
  background: #f3f8ff;
  padding: 10px;
  color: #4f6781;
}

.favorite-shelf {
  margin-top: 10px;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}

.favorite-card {
  border: 1px solid #d9e2f1;
  border-radius: 12px;
  background: #fcfdff;
  padding: 10px;
}

.card-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 6px;
  color: #5e748f;
  font-size: 0.88rem;
}

/* Newbie: Category tag */
.category-tag {
  font-weight: 600;
  color: #3a6090;
}

/* Newbie: Question type badge */
.type-badge {
  display: inline-block;
  border-radius: 999px;
  background: #e8f0ff;
  color: #156dd8;
  font-size: 0.78rem;
  font-weight: 600;
  padding: 1px 8px;
  border: 1px solid #b8d4f8;
}

.favorite-card h3 {
  margin: 10px 0 8px;
  font-size: 1rem;
  line-height: 1.5;
}

.favorite-card p {
  margin: 0;
  color: #304762;
}

/* Elder: Larger correct answer text */
.answer-line {
  font-size: 0.96rem;
}

.answer-line strong {
  color: #1e5a9a;
  font-size: 1rem;
}

.favorite-card small {
  display: block;
  margin-top: 6px;
  color: #5e748f;
}

button {
  border: 1px solid #d9e2f1;
  border-radius: 10px;
  background: #ffffff;
  padding: 7px 11px;
  cursor: pointer;
}

button.ghost {
  background: transparent;
}

button.small {
  font-size: 0.84rem;
  padding: 5px 8px;
}

.toast {
  position: fixed;
  right: 20px;
  bottom: 18px;
  background: #1f3b5d;
  color: #ffffff;
  border-radius: 10px;
  padding: 10px 14px;
}

.toast-fade-enter-active,
.toast-fade-leave-active {
  transition: opacity 0.18s ease, transform 0.18s ease;
}

.toast-fade-enter-from,
.toast-fade-leave-to {
  opacity: 0;
  transform: translateY(6px);
}

@media (max-width: 980px) {
  .favorites-layout {
    grid-template-columns: 1fr;
  }

  .favorite-shelf {
    grid-template-columns: 1fr;
  }
}
</style>
