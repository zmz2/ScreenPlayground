<template>
  <nav aria-label="Inventory Management Navigation" class="inventory-bottom-nav">
    <router-link
      v-for="tab in tabs"
      :key="tab.to"
      class="nav-tab"
      :class="{ 'nav-tab--active': isActive(tab.to) }"
      :to="tab.to"
    >
      <v-icon :icon="tab.icon" size="22" />
      <span class="nav-tab-label">{{ tab.label }}</span>
    </router-link>
  </nav>
</template>

<script setup>
  import { useRoute } from 'vue-router'

  const route = useRoute()

  const tabs = [
    { to: '/apps/inventory', label: 'Home', icon: 'mdi-home-outline' },
    { to: '/apps/inventory/orders', label: 'Reorder', icon: 'mdi-file-document-outline' },
    { to: '/apps/inventory/operations', label: 'Transfer', icon: 'mdi-swap-horizontal' },
    { to: '/apps/inventory/history', label: 'History', icon: 'mdi-history' },
  ]

  function isActive (path) {
    if (path === '/apps/inventory') {
      return route.path === '/apps/inventory' || route.path.startsWith('/apps/inventory/item')
    }
    return route.path.startsWith(path)
  }
</script>

<style scoped>
.inventory-bottom-nav {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  z-index: 200;
  display: flex;
  background: #ffffff;
  border-top: 1px solid rgba(14, 165, 233, 0.15);
  box-shadow: 0 -4px 20px rgba(14, 165, 233, 0.08), 0 -2px 8px rgba(0, 0, 0, 0.04);
  padding-bottom: env(safe-area-inset-bottom, 0);
}

.nav-tab {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 3px;
  padding: 10px 4px 12px;
  text-decoration: none;
  color: #64748b;
  transition: color 0.2s ease, background-color 0.2s ease;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
  position: relative;
}

.nav-tab::before {
  content: '';
  position: absolute;
  top: 0;
  left: 50%;
  transform: translateX(-50%) scaleX(0);
  width: 40px;
  height: 3px;
  background: linear-gradient(90deg, #0ea5e9, #06b6d4);
  border-radius: 0 0 3px 3px;
  transition: transform 0.2s ease;
}

.nav-tab:hover {
  color: #0ea5e9;
  background: rgba(14, 165, 233, 0.06);
}

.nav-tab--active {
  color: #0ea5e9;
}

.nav-tab--active::before {
  transform: translateX(-50%) scaleX(1);
}

.nav-tab--active .nav-tab-label {
  font-weight: 700;
}

.nav-tab-label {
  font-size: 11px;
  letter-spacing: 0.02em;
  line-height: 1;
}
</style>
