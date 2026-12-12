<template>
  <section class="favorites-page">
    <header class="page-header"><h1>My Favorites</h1><p>Saved recipes and pairing plans</p></header>
    <div class="filter-bar">
      <button
        v-for="f in filters"
        :key="f.value"
        class="filter-btn"
        :class="{ active: activeFilter === f.value }"
        @click="activeFilter = f.value"
      >{{ f.label }}</button>
    </div>
    <div class="favorites-list">
      <article v-for="fav in filteredFavorites" :key="fav.id" class="fav-card">
        <div class="fav-cover" :style="{ backgroundImage: `url(${fav.image})` }" />
        <div class="fav-info">
          <h3>{{ fav.name }}</h3>
          <p class="fav-meta"><span>⏱ {{ fav.time }}</span><span>👤 {{ fav.servings }} servings</span><span>🔥 {{ fav.calories }}kcal</span></p>
          <div class="fav-tags"><span v-for="t in fav.tags" :key="t" class="fav-tag">{{ t }}</span></div>
        </div>
        <button class="fav-unfav" @click="removeFav(fav.id)">
          <svg fill="currentColor" height="18" viewBox="0 0 24 24" width="18"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" /></svg>
        </button>
      </article>
    </div>
  </section>
</template>

<script setup>
  const filters = [{ value: 'all', label: 'All' }, { value: 'recipe', label: 'Recipes' }, { value: 'mix', label: 'Combos' }]
  const activeFilter = ref('all')
  const favorites = ref([
    { id: 1, name: 'Braised Pork', time: '45 min', servings: 4, calories: 380, tags: ['Chinese', 'Meat'], type: 'recipe', image: 'https://picsum.photos/seed/fav1/100/100' },
    { id: 2, name: 'Tomato Pasta', time: '20 min', servings: 2, calories: 320, tags: ['Western', 'Pasta'], type: 'recipe', image: 'https://picsum.photos/seed/fav2/100/100' },
    { id: 3, name: 'Latte + Croissant', time: '10 min', servings: 1, calories: 450, tags: ['Breakfast', 'Combo'], type: 'mix', image: 'https://picsum.photos/seed/fav3/100/100' },
    { id: 4, name: 'Kung Pao Chicken', time: '25 min', servings: 3, calories: 280, tags: ['Chinese', 'Sichuan'], type: 'recipe', image: 'https://picsum.photos/seed/fav4/100/100' },
    { id: 5, name: 'Sushi + Miso Soup', time: '30 min', servings: 2, calories: 350, tags: ['Japanese', 'Combo'], type: 'mix', image: 'https://picsum.photos/seed/fav5/100/100' },
  ])
  const filteredFavorites = computed(() => {
    if (activeFilter.value === 'all') return favorites.value
    return favorites.value.filter(f => f.type === activeFilter.value)
  })
  function removeFav (id) {
    favorites.value = favorites.value.filter(f => f.id !== id)
  }
</script>

<style scoped>
.favorites-page { --bg: #1a1a2e; --card: rgba(30,30,60,0.9); --accent: #e94560; --text: #eaeaea; --text2: #8892b0; min-height: calc(100vh - 24px); padding: 16px 16px 100px; color: var(--text); background: var(--bg); }
.page-header { margin-bottom: 18px; }
.page-header h1 { margin: 0 0 4px; font-size: 20px; font-weight: 700; }
.page-header p { margin: 0; font-size: 13px; color: var(--text2); }
.filter-bar { display: flex; gap: 8px; margin-bottom: 14px; }
.filter-btn { flex: 1; padding: 8px; border-radius: 10px; border: 1px solid rgba(233,69,96,0.15); background: var(--card); color: var(--text2); font-size: 13px; cursor: pointer; }
.filter-btn.active { background: rgba(233,69,96,0.15); border-color: rgba(233,69,96,0.3); color: var(--accent); }
.favorites-list { display: grid; gap: 10px; }
.fav-card { display: flex; gap: 12px; align-items: center; padding: 12px; border-radius: 14px; background: var(--card); border: 1px solid rgba(233,69,96,0.08); }
.fav-cover { width: 60px; height: 60px; border-radius: 10px; background-size: cover; flex-shrink: 0; }
.fav-info { flex: 1; }
.fav-info h3 { margin: 0 0 4px; font-size: 14px; }
.fav-meta { margin: 0 0 6px; font-size: 11px; color: var(--text2); display: flex; gap: 8px; }
.fav-tags { display: flex; gap: 4px; }
.fav-tag { padding: 2px 6px; border-radius: 4px; background: rgba(233,69,96,0.1); color: var(--accent); font-size: 10px; }
.fav-unfav { background: none; border: none; color: var(--accent); cursor: pointer; padding: 8px; }
</style>
