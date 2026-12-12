<template>
  <section class="grocery-shell" data-testid="sketch-grocery-shell">
    <header class="top-bar panel">
      <button class="ghost-btn" data-testid="sketch-grocery-back" type="button" @click="backBinder">Back to Recipes</button>
      <div class="top-actions">
        <button class="ink-btn" type="button" @click="refreshGrocery">Organize Today's List</button>
      </div>
      <div class="meta-row">
        <span data-testid="sketch-grocery-count">Total: {{ store.groceryCount }}</span>
        <span data-testid="sketch-grocery-checked-count">Checked: {{ store.checkedGroceryCount }}</span>
        <span>Linked recipes: {{ store.selectedRecipeIds.length }}</span>
      </div>
    </header>

    <main class="grocery-layout">
      <section class="list-card panel">
        <div class="card-head">
          <div>
            <p class="eyebrow">Shopping List</p>
            <h1>Buy These Before You Go</h1>
          </div>
          <p class="hint-text">Get everything for today's meal first, then pick up things running low at home.</p>
        </div>

        <div class="toolbar">
          <input
            v-model="customItem"
            data-testid="sketch-custom-grocery-input"
            placeholder="Add item, e.g. paper towels"
            type="text"
            @keydown.enter.prevent="addCustomItem"
          >
          <button class="ink-btn" data-testid="sketch-add-custom-grocery" type="button" @click="addCustomItem">Add</button>
          <button class="ink-btn" data-testid="sketch-clear-checked-grocery" type="button" @click="clearChecked">Clear Checked</button>
        </div>

        <div v-if="store.groceryList.length > 0" class="group-list">
          <section v-for="group in store.groupedGrocery" :key="group.category" class="group-card">
            <div class="group-head">
              <strong>{{ group.category }}</strong>
              <small>{{ group.items.length }} items</small>
            </div>
            <article
              v-for="item in group.items"
              :key="item.id"
              class="grocery-item"
              :class="{ checked: item.checked }"
              :data-testid="`sketch-grocery-item-${item.id}`"
            >
              <button class="toggle-box" :data-testid="`sketch-grocery-toggle-${item.id}`" type="button" @click="store.toggleGroceryItem(item.id)">
                {{ item.checked ? '✓' : '' }}
              </button>
              <div class="item-main">
                <strong>{{ item.name }}</strong>
                <small>{{ item.amount }} {{ item.unit || 'portion' }}</small>
                <p>Source: {{ formatSources(item.sourceTitles) }}</p>
              </div>
            </article>
          </section>
        </div>
        <div v-else class="empty-card">
          List is empty. Go back to recipes, link some dishes, and update the shopping list.
        </div>

        <p class="status-text" data-testid="sketch-grocery-status">{{ statusText }}</p>
      </section>

      <aside class="side-card panel">
        <p class="eyebrow">Quick Reminders</p>
        <h2>Don't Miss These</h2>
        <ul>
          <li>Grab main ingredients and staples first, then stock up on seasonings and consumables.</li>
          <li>Check off items as you put them in the basket for easier unpacking at home.</li>
          <li>Add any last-minute items above — no need to go back to the home page.</li>
        </ul>
        <div class="tip-box">
          <strong>Kitchen Tip</strong>
          <p>{{ store.sessionMeta.pantryTip }}</p>
        </div>
      </aside>
    </main>
  </section>
</template>

<script setup>
  import { onMounted, ref } from 'vue'
  import { onBeforeRouteLeave, useRouter } from 'vue-router'
  import { useSketchCookStore } from '@/apps/sketch-cook/stores/sketchCook'

  const router = useRouter()
  const store = useSketchCookStore()
  const customItem = ref('')
  const statusText = ref('Organize the list before you leave. Follow it at the store.')

  onMounted(async () => {
    await store.startSession()
    store.markGroceryViewed()
  })

  onBeforeRouteLeave(to => {
    if (!String(to.path || '').startsWith('/apps/sketch-cook')) {
      store.endSession()
    }
  })

  function formatSources (sourceTitles = []) {
    const list = Array.isArray(sourceTitles) ? sourceTitles.filter(Boolean) : []
    if (list.length === 0) return 'Manual entry'
    return list.length > 2 ? `${list[0]} and ${list.length} more dishes` : list.join(', ')
  }

  function addCustomItem () {
    const raw = customItem.value.trim()
    const ok = store.addCustomGroceryItem(raw)
    if (!raw) {
      statusText.value = 'Please enter an item name.'
      return
    }
    if (!ok) {
      statusText.value = 'Failed to add. Please try again.'
      return
    }
    statusText.value = `Added "${raw}". Total: ${store.groceryCount} items.`
    if (ok) customItem.value = ''
  }

  function refreshGrocery () {
    const ok = store.generateGrocery()
    if (!ok) {
      statusText.value = 'Select some dishes on the home page or add them to today\'s plan first.'
      return
    }
    statusText.value = `Organized today's shopping list. Total: ${store.groceryCount} items.`
  }

  function clearChecked () {
    const removed = store.clearCheckedGrocery()
    statusText.value = removed > 0 ? `Cleared ${removed} items.` : 'No checked items to clear.'
  }

  function backBinder () {
    router.push('/apps/sketch-cook')
  }

</script>

<style scoped>
.grocery-shell {
  min-height: 100vh;
  padding: 22px 18px 32px;
  color: #31251d;
  font-family: 'Trebuchet MS', 'Avenir Next', 'Gill Sans', sans-serif;
  background:
    radial-gradient(circle at 10% 10%, rgba(245, 222, 184, 0.4), transparent 28%),
    radial-gradient(circle at 84% 18%, rgba(206, 228, 199, 0.26), transparent 30%),
    linear-gradient(180deg, #f7ecdd 0%, #ece0cf 100%);
}

.panel {
  border-radius: 20px;
  border: 1px solid rgba(78, 55, 40, 0.16);
  background: rgba(255, 252, 246, 0.86);
  box-shadow: 0 18px 38px rgba(87, 60, 38, 0.1);
}

.top-bar {
  padding: 12px;
  display: grid;
  grid-template-columns: auto auto 1fr;
  align-items: center;
  gap: 10px;
  margin-bottom: 12px;
}

.top-actions {
  display: flex;
  gap: 8px;
}

.meta-row {
  display: flex;
  gap: 8px;
  justify-content: flex-end;
  flex-wrap: wrap;
}

.meta-row span {
  padding: 7px 12px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.7);
  font-size: 0.9rem;
}

.grocery-layout {
  display: grid;
  grid-template-columns: minmax(0, 1.5fr) 320px;
  gap: 12px;
}

.list-card,
.side-card {
  padding: 16px;
}

.card-head {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  align-items: start;
  margin-bottom: 10px;
}

.eyebrow {
  margin: 0;
  font-size: 11px;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  opacity: 0.72;
}

h1,
h2 {
  margin: 0;
  font-family: 'Iowan Old Style', 'Palatino Linotype', serif;
}

h1 {
  margin-top: 8px;
  font-size: clamp(1.8rem, 3.2vw, 2.4rem);
}

.hint-text,
.status-text,
.tip-box p,
li,
.item-main p {
  line-height: 1.6;
}

.toolbar {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto auto;
  gap: 8px;
  margin-bottom: 12px;
}

input {
  border: 1px solid rgba(78, 55, 40, 0.18);
  border-radius: 999px;
  padding: 10px 12px;
  font: inherit;
  color: inherit;
  background: rgba(255, 255, 255, 0.84);
}

.group-list {
  display: grid;
  gap: 10px;
}

.group-card {
  padding: 12px;
  border-radius: 16px;
  background: rgba(255, 255, 255, 0.76);
}

.group-head {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 2px;
}

.grocery-item {
  display: flex;
  gap: 10px;
  align-items: start;
  padding: 10px 0;
  border-bottom: 1px dashed rgba(78, 55, 40, 0.16);
}

.grocery-item:last-child {
  border-bottom: none;
  padding-bottom: 0;
}

.grocery-item.checked .item-main strong,
.grocery-item.checked .item-main p,
.grocery-item.checked .item-main small {
  text-decoration: line-through;
  opacity: 0.68;
}

.toggle-box {
  width: 34px;
  height: 34px;
  border: 1px solid rgba(78, 55, 40, 0.2);
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.9);
  font: inherit;
  cursor: pointer;
}

.item-main {
  display: grid;
  gap: 3px;
}

.item-main p,
.item-main small {
  margin: 0;
}

.empty-card,
.tip-box {
  border-radius: 14px;
  padding: 14px;
  background: rgba(255, 255, 255, 0.74);
}

.side-card ul {
  margin: 8px 0 0;
  padding-left: 20px;
  display: grid;
  gap: 8px;
}

.tip-box {
  margin-top: 12px;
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
  background: rgba(255, 255, 255, 0.66);
}

@media (max-width: 1080px) {
  .top-bar {
    grid-template-columns: 1fr;
  }

  .meta-row {
    justify-content: flex-start;
  }

  .grocery-layout {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 760px) {
  .grocery-shell {
    padding: 16px 12px 24px;
  }

  .toolbar {
    grid-template-columns: 1fr;
  }
}
</style>
