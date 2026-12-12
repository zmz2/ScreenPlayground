<template>
  <section class="shopping-page">
    <header class="page-header"><h1>Shopping List</h1><p>Generate ingredient list from recipes</p></header>
    <div class="add-bar">
      <input v-model="newItem" placeholder="Add ingredient..." type="text" @keyup.enter="addItem">
      <button class="add-btn" @click="addItem">Add</button>
    </div>
    <div class="shopping-list">
      <article v-for="item in items" :key="item.id" class="shopping-item" :class="{ done: item.done }">
        <div class="item-check" @click="toggleItem(item.id)">
          <svg
            v-if="item.done"
            fill="none"
            height="18"
            stroke="#3dd49e"
            stroke-width="2.5"
            viewBox="0 0 24 24"
            width="18"
          ><path d="M20 6L9 17l-5-5" /></svg>
          <svg
            v-else
            fill="none"
            height="18"
            stroke="currentColor"
            stroke-width="2"
            viewBox="0 0 24 24"
            width="18"
          ><rect
            height="18"
            rx="3"
            ry="3"
            width="18"
            x="3"
            y="3"
          /></svg>
        </div>
        <div class="item-info">
          <strong>{{ item.name }}</strong>
          <span class="item-qty">{{ item.qty }}</span>
        </div>
        <button class="item-delete" @click="deleteItem(item.id)">
          <svg
            fill="none"
            height="14"
            stroke="currentColor"
            stroke-width="2"
            viewBox="0 0 24 24"
            width="14"
          ><line x1="18" x2="6" y1="6" y2="18" /><line x1="6" x2="18" y1="6" y2="18" /></svg>
        </button>
      </article>
    </div>
    <div class="list-footer">
      <span>Completed {{ doneCount }}/{{ items.length }}</span>
      <button class="clear-btn" @click="clearDone">Clear Completed</button>
    </div>
  </section>
</template>

<script setup>
  const newItem = ref('')
  const items = ref([
    { id: 1, name: 'Pork Belly', qty: '500g', done: false },
    { id: 2, name: 'Light Soy Sauce', qty: '2 tbsp', done: true },
    { id: 3, name: 'Dark Soy Sauce', qty: '1 tbsp', done: false },
    { id: 4, name: 'Rock Sugar', qty: '30g', done: false },
    { id: 5, name: 'Ginger', qty: '3 slices', done: true },
    { id: 6, name: 'Green Onion', qty: '2 stalks', done: false },
    { id: 7, name: 'Cooking Wine', qty: '2 tbsp', done: false },
  ])
  const doneCount = computed(() => items.value.filter(i => i.done).length)
  function addItem () {
    if (!newItem.value.trim()) return; items.value.push({ id: Date.now(), name: newItem.value, qty: 'As needed', done: false }); newItem.value = ''
  }
  function toggleItem (id) {
    const item = items.value.find(i => i.id === id); if (item) item.done = !item.done
  }
  function deleteItem (id) {
    items.value = items.value.filter(i => i.id !== id)
  }
  function clearDone () {
    items.value = items.value.filter(i => !i.done)
  }
</script>

<style scoped>
.shopping-page { --bg: #1a1a2e; --card: rgba(30,30,60,0.9); --accent: #e94560; --text: #eaeaea; --text2: #8892b0; min-height: calc(100vh - 24px); padding: 16px 16px 100px; color: var(--text); background: var(--bg); }
.page-header { margin-bottom: 18px; }
.page-header h1 { margin: 0 0 4px; font-size: 20px; font-weight: 700; }
.page-header p { margin: 0; font-size: 13px; color: var(--text2); }
.add-bar { display: flex; gap: 8px; margin-bottom: 14px; }
.add-bar input { flex: 1; padding: 10px 14px; border-radius: 10px; border: 1px solid rgba(233,69,96,0.2); background: var(--card); color: var(--text); font-size: 14px; }
.add-btn { padding: 10px 16px; border-radius: 10px; background: var(--accent); border: none; color: #fff; font-size: 13px; font-weight: 600; cursor: pointer; }
.shopping-list { display: grid; gap: 8px; }
.shopping-item { display: flex; gap: 12px; align-items: center; padding: 12px; border-radius: 10px; background: var(--card); border: 1px solid rgba(233,69,96,0.06); }
.shopping-item.done { opacity: 0.5; }
.shopping-item.done strong { text-decoration: line-through; }
.item-check { cursor: pointer; color: var(--text2); }
.item-info { flex: 1; }
.item-info strong { display: block; font-size: 14px; }
.item-qty { font-size: 12px; color: var(--text2); }
.item-delete { background: none; border: none; color: var(--text2); cursor: pointer; padding: 4px; }
.list-footer { display: flex; justify-content: space-between; align-items: center; margin-top: 14px; font-size: 13px; color: var(--text2); }
.clear-btn { padding: 6px 12px; border-radius: 8px; background: rgba(233,69,96,0.1); border: 1px solid rgba(233,69,96,0.2); color: var(--accent); font-size: 12px; cursor: pointer; }
</style>
