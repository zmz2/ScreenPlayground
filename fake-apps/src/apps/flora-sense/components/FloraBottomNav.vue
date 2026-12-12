<template>
  <nav aria-label="Plant Care Navigation" class="flora-bottom-nav">
    <router-link
      v-for="tab in tabs"
      :key="tab.to"
      class="nav-tab"
      :class="{ 'nav-tab--active': isActive(tab.to) }"
      :to="tab.to"
    >
      <span class="nav-icon">{{ tab.emoji }}</span>
      <span class="nav-tab-label">{{ tab.label }}</span>
      <span v-if="tab.hint" class="nav-tab-hint">{{ tab.hint }}</span>
    </router-link>
  </nav>
</template>

<script setup>
  import { useRoute } from 'vue-router'

  const route = useRoute()

  const tabs = [
    {
      to: '/apps/flora-sense',
      label: 'Home',
      emoji: '🏠',
      hint: null,
    },
    {
      to: '/apps/flora-sense/library',
      label: 'Plant Library',
      emoji: '🌿',
      hint: null,
    },
    {
      to: '/apps/flora-sense/meter',
      label: 'Record',
      emoji: '✏️',
      hint: null,
    },
    {
      to: '/apps/flora-sense/journal',
      label: 'History',
      emoji: '📖',
      hint: null,
    },
  ]

  function isActive (path) {
    if (path === '/apps/flora-sense') {
      return route.path === '/apps/flora-sense' || route.path.startsWith('/apps/flora-sense/plant')
    }
    return route.path.startsWith(path)
  }
</script>

<style scoped>
.flora-bottom-nav {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  z-index: 200;
  display: flex;
  background: linear-gradient(180deg, rgba(30, 58, 42, 0.97) 0%, rgba(25, 50, 38, 0.98) 100%);
  backdrop-filter: blur(16px) saturate(180%);
  border-top: 1px solid rgba(122, 210, 158, 0.2);
  box-shadow:
    0 -4px 24px rgba(0, 0, 0, 0.3),
    0 -1px 0 rgba(255, 255, 255, 0.06),
    inset 0 1px 0 rgba(122, 210, 158, 0.12);
  padding-bottom: env(safe-area-inset-bottom, 0);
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
  color: rgba(168, 220, 190, 0.6);
  transition: color 0.25s ease, background-color 0.25s ease;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
  position: relative;
  min-height: 48px;
}

.nav-tab:focus-visible {
  outline: 2px solid #7dd99e;
  outline-offset: -2px;
  background: rgba(82, 183, 136, 0.12);
  box-shadow: inset 0 0 14px rgba(125, 217, 158, 0.18);
}

.nav-tab::before {
  content: '';
  position: absolute;
  top: 0;
  left: 50%;
  transform: translateX(-50%) scaleX(0);
  width: 40px;
  height: 3px;
  background: linear-gradient(90deg, #7dd99e, #52b788, #a8f0c4, #7dd99e);
  border-radius: 0 0 3px 3px;
  transition: transform 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
  box-shadow: 0 0 14px rgba(82, 183, 136, 0.5);
}

.nav-tab:hover {
  color: #a8f0c4;
  background: rgba(82, 183, 136, 0.08);
}

.nav-tab--active {
  color: #7dd99e;
}

.nav-tab--active::before {
  transform: translateX(-50%) scaleX(1);
}

.nav-tab--active .nav-tab-label {
  font-weight: 700;
  text-shadow: 0 0 14px rgba(82, 183, 136, 0.4);
}

.nav-tab--active .nav-icon {
  animation: nav-icon-bounce 0.5s ease-out;
}

@keyframes nav-icon-bounce {
  0% { transform: scale(1); }
  50% { transform: scale(1.3); }
  100% { transform: scale(1.1); }
}

.nav-tab-label {
  font-size: 11px;
  letter-spacing: 0.02em;
  line-height: 1;
}

.nav-tab-hint {
  position: absolute;
  top: 6px;
  right: calc(50% - 20px);
  font-size: 9px;
  padding: 1px 5px;
  background: rgba(255, 159, 122, 0.8);
  color: #fff;
  border-radius: 8px;
  animation: hint-pulse 2s ease-in-out infinite;
}

@keyframes hint-pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.7; }
}

.nav-icon {
  font-size: 22px;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: transform 0.25s ease;
}

.nav-tab--active .nav-icon {
  transform: scale(1.1);
}
</style>
