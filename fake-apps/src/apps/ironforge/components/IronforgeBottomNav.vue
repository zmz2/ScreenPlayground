<template>
  <nav v-if="showNav" aria-label="ironforge navigation" class="ironforge-bottom-nav">
    <router-link
      v-for="tab in tabs"
      :key="tab.to"
      class="nav-tab"
      :class="{ 'nav-tab--active': isActive(tab.to) }"
      :to="tab.to"
    >
      <span class="nav-icon" v-html="tab.icon" />
      <span class="nav-tab-label">{{ tab.label }}</span>
      <span v-if="tab.badge && tab.badge > 0" class="nav-badge">{{ tab.badge > 99 ? '99+' : tab.badge }}</span>
    </router-link>
  </nav>
</template>

<script setup>
  import { computed } from 'vue'
  import { useRoute } from 'vue-router'
  import { useIronforgeStore } from '@/apps/ironforge/stores/ironforge'

  const route = useRoute()
  const store = useIronforgeStore()

  const isProjectPage = computed(() =>
    route.path.startsWith('/apps/ironforge/project')
    || route.path.startsWith('/apps/ironforge/delivery')
    || route.path === '/apps/ironforge/history'
    || route.path === '/apps/ironforge/stats'
    || route.path === '/apps/ironforge/profile',
  )

  const showNav = computed(() => isProjectPage.value)

  const incompleteCount = computed(() =>
    store.workouts.filter(w => Number(w.todaySets || 0) < Number(w.targetSets || 0)).length,
  )

  const tabs = computed(() => [
    {
      to: '/apps/ironforge',
      label: 'Today\'s Workout',
      badge: incompleteCount.value,
      icon: `<svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6.5 6.5h11M6.5 17.5h11M3 12h18M4 6.5v11M20 6.5v11"/></svg>`,
    },
    {
      to: '/apps/ironforge/history',
      label: 'Training History',
      icon: `<svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>`,
    },
    {
      to: '/apps/ironforge/stats',
      label: 'Statistics',
      icon: `<svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>`,
    },
    {
      to: '/apps/ironforge/profile',
      label: 'Profile',
      icon: `<svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`,
    },
  ])

  function isActive (path) {
    if (path === '/apps/ironforge') {
      return route.path === '/apps/ironforge'
    }
    return route.path.startsWith(path)
  }
</script>

<style scoped>
.ironforge-bottom-nav {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  z-index: 200;
  display: flex;
  background: rgba(8, 12, 20, 0.97);
  backdrop-filter: blur(16px);
  border-top: 1px solid rgba(61, 123, 191, 0.2);
  box-shadow: 0 -8px 32px rgba(0, 0, 0, 0.5), 0 -2px 12px rgba(61, 123, 191, 0.08);
  padding-bottom: env(safe-area-inset-bottom, 0);
}

.ironforge-bottom-nav::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 1px;
  background: linear-gradient(90deg, transparent 0%, rgba(61, 123, 191, 0.6) 30%, rgba(255, 179, 128, 0.8) 50%, rgba(61, 123, 191, 0.6) 70%, transparent 100%);
}

.nav-tab {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4px;
  padding: 12px 4px 14px;
  text-decoration: none;
  color: #8a7260;
  transition: color 0.25s ease, background-color 0.25s ease;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
  position: relative;
  min-height: 60px;
}

.nav-tab--active::after {
  content: '';
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: 48px;
  height: 48px;
  background: radial-gradient(circle, rgba(232, 90, 27, 0.25) 0%, rgba(61, 123, 191, 0.1) 60%, transparent 70%);
  border-radius: 50%;
  pointer-events: none;
}

.nav-tab::before {
  content: '';
  position: absolute;
  top: 0;
  left: 50%;
  transform: translateX(-50%) scaleX(0);
  width: 36px;
  height: 3px;
  background: linear-gradient(90deg, #3d7bbf, #e85a1b, #ffb380);
  border-radius: 0 0 3px 3px;
  transition: transform 0.25s cubic-bezier(0.34, 1.56, 0.64, 1);
}

.nav-tab:hover {
  color: #ff9d5c;
  background: rgba(232, 124, 58, 0.06);
}

.nav-tab:focus-visible {
  outline: none;
  color: #ffd493;
  background: rgba(232, 124, 58, 0.1);
  box-shadow: inset 0 0 0 2px rgba(255, 212, 147, 0.3);
}

.nav-tab--active {
  color: #ffd493;
}

.nav-tab--active::before {
  transform: translateX(-50%) scaleX(1);
}

.nav-tab--active .nav-tab-label {
  font-weight: 700;
}

.nav-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  transition: transform 0.25s cubic-bezier(0.34, 1.56, 0.64, 1);
}

.nav-tab:hover .nav-icon {
  transform: scale(1.12);
}

.nav-tab-label {
  font-size: 11px;
  letter-spacing: 0.06em;
  line-height: 1;
  font-family: 'Segoe UI', 'PingFang SC', 'Microsoft YaHei', sans-serif;
  font-weight: 600;
}

.nav-badge {
  position: absolute;
  top: 6px;
  right: calc(50% - 18px);
  min-width: 18px;
  height: 18px;
  padding: 0 5px;
  background: linear-gradient(145deg, #ff6b35 0%, #c94000 100%);
  color: #fff;
  font-size: 10px;
  font-weight: 800;
  font-family: var(--font-numeric);
  border-radius: 9px;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 2px 8px rgba(232, 90, 27, 0.5);
  animation: badgePopIn 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
  z-index: 1;
}

@keyframes badgePopIn {
  from { opacity: 0; transform: scale(0.5); }
  to { opacity: 1; transform: scale(1); }
}
</style>
