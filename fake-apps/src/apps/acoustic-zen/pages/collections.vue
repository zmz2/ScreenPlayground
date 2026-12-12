<template>
  <section class="collections-page">
    <header class="page-header"><h1>Recipe Collections</h1><p>Browse curated recipes by category</p></header>
    <div class="collections-grid">
      <article v-for="c in collections" :key="c.id" class="collection-card" @click="openCollection(c)">
        <div class="collection-cover" :style="{ backgroundImage: `linear-gradient(rgba(0,0,0,0.3), rgba(0,0,0,0.5)), url(${c.image})` }">
          <span class="collection-count">{{ c.count }} dishes</span>
        </div>
        <div class="collection-info">
          <h3>{{ c.name }}</h3>
          <p>{{ c.desc }}</p>
          <span class="collection-emoji">{{ c.emoji }}</span>
        </div>
      </article>
    </div>
  </section>
</template>

<script setup>
  const collections = ref([
    { id: 1, name: 'Chinese Classics', desc: 'Home cooking, classic dishes from eight cuisines', count: 28, emoji: '🥢', image: 'https://picsum.photos/seed/chinese/300/200' },
    { id: 2, name: 'Western Cuisine', desc: 'Pasta, steak, risotto and more', count: 22, emoji: '🍝', image: 'https://picsum.photos/seed/western/300/200' },
    { id: 3, name: 'Japanese Flavors', desc: 'Sushi, ramen, tempura', count: 18, emoji: '🍱', image: 'https://picsum.photos/seed/japanese/300/200' },
    { id: 4, name: 'Desserts & Baking', desc: 'Cakes, cookies, macarons', count: 35, emoji: '🧁', image: 'https://picsum.photos/seed/dessert/300/200' },
    { id: 5, name: 'Beverages', desc: 'Coffee, cocktails, juices', count: 15, emoji: '🍹', image: 'https://picsum.photos/seed/drinks/300/200' },
    { id: 6, name: 'Vegetarian Health', desc: 'Vegan, ovo-lacto, low-calorie dishes', count: 20, emoji: '🥗', image: 'https://picsum.photos/seed/vegan/300/200' },
    { id: 7, name: 'Quick Meals', desc: 'Simple dishes ready in 15 minutes', count: 42, emoji: '⚡', image: 'https://picsum.photos/seed/quick/300/200' },
    { id: 8, name: 'Holiday Feast', desc: 'Spring Festival, Christmas, Thanksgiving recipes', count: 12, emoji: '🎉', image: 'https://picsum.photos/seed/festival/300/200' },
  ])
  function openCollection (c) {
    alert(`Opening ${c.name} collection with ${c.count} dishes`)
  }
</script>

<style scoped>
.collections-page { --bg: #1a1a2e; --card: rgba(30,30,60,0.9); --accent: #e94560; --accent2: #0f3460; --text: #eaeaea; --text2: #8892b0; min-height: calc(100vh - 24px); padding: 16px 16px 100px; color: var(--text); background: var(--bg); }
.page-header { margin-bottom: 18px; }
.page-header h1 { margin: 0 0 4px; font-size: 20px; font-weight: 700; }
.page-header p { margin: 0; font-size: 13px; color: var(--text2); }
.collections-grid { display: grid; grid-template-columns: repeat(2,1fr); gap: 12px; }
.collection-card { border-radius: 14px; background: var(--card); border: 1px solid rgba(233,69,96,0.1); overflow: hidden; cursor: pointer; transition: transform 0.2s; }
.collection-card:hover { transform: translateY(-3px); }
.collection-cover { height: 100px; background-size: cover; background-position: center; position: relative; }
.collection-count { position: absolute; bottom: 8px; right: 8px; padding: 3px 8px; border-radius: 6px; background: rgba(0,0,0,0.6); font-size: 10px; color: #fff; }
.collection-info { padding: 12px; position: relative; }
.collection-info h3 { margin: 0 0 4px; font-size: 15px; }
.collection-info p { margin: 0; font-size: 12px; color: var(--text2); }
.collection-emoji { position: absolute; top: -20px; right: 12px; font-size: 28px; }
</style>
