<template>
  <section class="sketch-page">
    <header class="page-header"><h1>Recipe Journal</h1><p>Record your culinary creations in journal style</p></header>
    <div class="meal-plan-section">
      <h3>Weekly Meal Plan</h3>
      <div class="week-grid">
        <div v-for="day in weekDays" :key="day.name" class="day-card">
          <strong>{{ day.name }}</strong>
          <div v-for="meal in day.meals" :key="meal" class="meal-item">{{ meal }}</div>
          <button class="add-meal-btn" @click="addMeal(day)">+</button>
        </div>
      </div>
    </div>
    <div class="cooking-tips">
      <h3>Cooking Tips</h3>
      <div class="tips-list">
        <article v-for="tip in tips" :key="tip.id" class="tip-card">
          <span class="tip-emoji">{{ tip.emoji }}</span>
          <div><strong>{{ tip.title }}</strong><p>{{ tip.content }}</p></div>
        </article>
      </div>
    </div>
  </section>
</template>

<script setup>
  const weekDays = ref([
    { name: 'Monday', meals: ['Tomato Eggs', 'Seaweed Egg Soup'] },
    { name: 'Tuesday', meals: ['Braised Pork Ribs', 'Cucumber Salad'] },
    { name: 'Wednesday', meals: ['Mapo Tofu', 'Garlic Broccoli'] },
    { name: 'Thursday', meals: ['Steamed Fish', 'Stir-fried Vegetables'] },
    { name: 'Friday', meals: ['Curry Chicken', 'Fried Rice'] },
    { name: 'Saturday', meals: ['Hot Pot', 'Fruit Platter'] },
    { name: 'Sunday', meals: ['Soup', 'Roasted Wings'] },
  ])
  const tips = ref([
    { id: 1, emoji: '🔪', title: 'Knife Skills', content: 'Chill onions 10 min before cutting to avoid tears' },
    { id: 2, emoji: '🧂', title: 'Seasoning Secret', content: 'Marinate meat with egg white and starch for tenderness' },
    { id: 3, emoji: '🍳', title: 'Perfect Fried Eggs', content: 'Sprinkle salt in the pan before cracking eggs' },
    { id: 4, emoji: '🥩', title: 'Steak Doneness', content: 'Press with finger: soft=rare, bouncy=medium, firm=well done' },
  ])
  function addMeal (day) {
    const meal = prompt('Enter dish name'); if (meal) day.meals.push(meal)
  }
</script>

<style scoped>
.sketch-page { --bg: #fdf6e3; --card: #fffef8; --accent: #d4a373; --text: #3d3d3d; --text2: #7a7a7a; min-height: calc(100vh - 24px); padding: 16px 16px 100px; color: var(--text); background: var(--bg); }
.page-header { margin-bottom: 18px; }
.page-header h1 { margin: 0 0 4px; font-size: 20px; font-weight: 700; }
.page-header p { margin: 0; font-size: 13px; color: var(--text2); }
.meal-plan-section { margin-bottom: 18px; }
.meal-plan-section h3 { margin: 0 0 10px; font-size: 16px; }
.week-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(140px,1fr)); gap: 8px; }
.day-card { padding: 12px; border-radius: 12px; background: var(--card); border: 2px dashed rgba(212,163,115,0.3); }
.day-card strong { display: block; margin-bottom: 8px; font-size: 14px; color: var(--accent); }
.meal-item { font-size: 12px; padding: 4px 0; border-bottom: 1px dotted rgba(212,163,115,0.2); }
.add-meal-btn { margin-top: 8px; width: 100%; padding: 4px; border-radius: 6px; background: rgba(212,163,115,0.1); border: 1px dashed rgba(212,163,115,0.3); color: var(--accent); cursor: pointer; }
.cooking-tips h3 { margin: 0 0 10px; font-size: 16px; }
.tips-list { display: grid; gap: 10px; }
.tip-card { display: flex; gap: 12px; padding: 12px; border-radius: 12px; background: var(--card); border: 1px solid rgba(212,163,115,0.15); }
.tip-emoji { font-size: 24px; }
.tip-card strong { display: block; font-size: 14px; }
.tip-card p { margin: 4px 0 0; font-size: 12px; color: var(--text2); }
</style>
