<template>
  <section class="alley-shell" data-testid="alley-shell">
    <header class="top-bar">
      <nav aria-label="Main Navigation" class="route-nav">
        <button
          v-for="item in tabs"
          :key="item.id"
          class="nav-btn"
          :class="{ active: item.id === activeTab }"
          :data-testid="`alley-nav-${item.id}`"
          type="button"
          @click="go(item.path)"
        >
          {{ item.label }}
        </button>
      </nav>
      <p class="status-text" data-testid="alley-status">{{ store.lastActionText }}</p>
    </header>

    <main class="page-body">
      <slot />
    </main>
  </section>
</template>

<script setup>
  import { onMounted } from 'vue'
  import { useRoute, useRouter } from 'vue-router'
  import { useFormaFileStore } from '@/apps/forma-file/stores/formaFile'

  defineProps({
    activeTab: {
      type: String,
      default: 'dashboard',
    },
  })

  const router = useRouter()
  const route = useRoute()
  const store = useFormaFileStore()

  const tabs = [
    { id: 'dashboard', label: 'Home', path: '/apps/forma-file' },
    { id: 'properties', label: 'Properties', path: '/apps/forma-file/properties' },
    { id: 'bills', label: 'Bills', path: '/apps/forma-file/bills' },
    { id: 'expenses', label: 'Expenses', path: '/apps/forma-file/expenses' },
    { id: 'more', label: 'More', path: '/apps/forma-file/more' },
  ]

  onMounted(async () => {
    await store.hydrate()
    store.recalculateBillStatuses(true)
  })

  function go (path) {
    if (route.path === path) return
    router.push(path)
  }
</script>

<style scoped>
.alley-shell {
  --bg: #f0f5f7;
  --card: #ffffff;
  --ink: #1f2b3d;
  --muted: #4a5d73;
  --line: #d0d9e2;

  min-height: calc(100vh - 24px);
  color: var(--ink);
  background:
    radial-gradient(circle at 100% -10%, rgba(13, 148, 136, 0.12), transparent 28%),
    radial-gradient(circle at 0% 10%, rgba(13, 148, 136, 0.08), transparent 24%),
    var(--bg);
  font-family: 'Source Han Sans SC', 'PingFang SC', 'Microsoft YaHei', sans-serif;
  padding: 14px 14px 28px;
}

.top-bar {
  border: 1px solid var(--line);
  border-radius: 14px;
  background: var(--card);
  box-shadow: 0 4px 16px rgba(21, 38, 58, 0.08);
  padding: 10px;
  position: relative;
  overflow: hidden;
}

.top-bar::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 2px;
  background: linear-gradient(90deg, #0d9488, #14b8a6, #5eead4);
  opacity: 0.6;
}

.route-nav {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(86px, 1fr));
  gap: 8px;
}

.nav-btn {
  height: 44px;
  min-height: 44px;
  border: 1px solid var(--line);
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.9);
  color: #2a3a50;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
  position: relative;
  overflow: hidden;
}

.nav-btn::after {
  content: '';
  position: absolute;
  inset: 0;
  background: linear-gradient(135deg, rgba(255,255,255,0.1), transparent);
  opacity: 0;
  transition: opacity 0.25s ease;
}

.nav-btn:focus-visible {
  outline: 2.5px solid #0d9488;
  outline-offset: 2px;
  box-shadow: 0 0 0 4px rgba(13, 148, 136, 0.15);
}

.nav-btn:hover {
  background: linear-gradient(135deg, #f0fdfb, #ecfeff);
  border-color: #99f6e4;
  color: #0d9488;
}

.nav-btn:hover::after {
  opacity: 1;
}

.nav-btn.active {
  border-color: #0d9488;
  background: linear-gradient(135deg, #0d9488, #0f766e);
  color: #ffffff;
  box-shadow: 0 4px 12px rgba(13, 148, 136, 0.25);
}

.status-text {
  margin: 8px 0 0;
  color: var(--muted);
  font-size: 12px;
  padding-left: 2px;
}

.page-body {
  margin-top: 12px;
  display: grid;
  gap: 12px;
}
</style>
