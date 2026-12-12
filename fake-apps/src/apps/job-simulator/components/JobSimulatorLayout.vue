<template>
  <div class="job-simulator-layout" :class="{ dark: store.darkMode }">
    <!-- Top Bar -->
    <header class="top-bar">
      <button class="menu-btn" type="button" @click="drawerOpen = true">
        <v-icon icon="mdi-menu" size="22" />
      </button>
      <div class="top-bar-center">
        <h1 class="top-bar-title">Career Simulator</h1>
        <p class="top-bar-subtitle">{{ currentPageLabel }}</p>
      </div>
      <button class="bell-btn" type="button" @click="goTo('/apps/job-simulator/messages')">
        <v-icon icon="mdi-bell" size="22" />
        <span v-if="unreadCount > 0" class="unread-badge">{{ unreadCount > 9 ? '9+' : unreadCount }}</span>
      </button>
    </header>

    <!-- Content Area -->
    <main class="content-area">
      <slot />
    </main>

    <!-- Bottom Navigation -->
    <nav class="bottom-nav">
      <button
        v-for="item in BOTTOM_NAV_ITEMS"
        :key="item.key"
        class="nav-item"
        :class="{ active: item.key === currentPage }"
        type="button"
        @click="goTo(item.route)"
      >
        <v-icon :icon="item.icon" size="20" />
        <span>{{ item.label }}</span>
        <span v-if="item.key === 'delivery' && totalApplications > 0" class="nav-dot">{{ totalApplications }}</span>
      </button>
    </nav>

    <!-- Drawer Overlay -->
    <Transition name="fade">
      <div v-if="drawerOpen" class="drawer-overlay" @click.self="drawerOpen = false" />
    </Transition>

    <!-- Drawer Menu -->
    <Transition name="slide-left">
      <aside v-if="drawerOpen" class="drawer">
        <div class="drawer-header">
          <div class="drawer-user">
            <v-avatar :color="store.darkMode ? '#4a6fa5 ' : '#e8f0fe'" size="48">
              <span style="font-size: 20px;">🎯</span>
            </v-avatar>
            <div>
              <strong>Job Target</strong>
              <p>{{ store.intent.role || 'Set target position first' }}</p>
              <p>{{ store.intent.industry }} · {{ store.intent.city }} · {{ store.intent.salary }}</p>
            </div>
          </div>
          <button class="drawer-close" type="button" @click="drawerOpen = false">
            <v-icon icon="mdi-close" size="20" />
          </button>
        </div>

        <div class="drawer-content">
          <div v-for="group in DRAWER_GROUPS" :key="group.title" class="drawer-group">
            <h3 class="drawer-group-title">{{ group.title }}</h3>
            <button
              v-for="item in group.items"
              :key="item.key"
              class="drawer-item"
              :class="{ active: item.key === currentPage }"
              type="button"
              @click="goToAndClose(item.route)"
            >
              <v-icon :icon="item.icon" size="20" start />
              <span>{{ item.label }}</span>
              <span v-if="item.key === 'messages' && unreadCount > 0" class="item-badge">{{ unreadCount }}</span>
            </button>
          </div>

          <!-- Settings Area -->
          <div class="drawer-group">
            <h3 class="drawer-group-title">Settings</h3>
            <button class="drawer-item" type="button" @click="toggleDarkMode">
              <v-icon :icon="store.darkMode ? 'mdi-weather-sunny' : 'mdi-weather-night'" size="20" start />
              <span>{{ store.darkMode ? 'Light Mode' : 'Dark Mode' }}</span>
            </button>
            <button class="drawer-item" type="button" @click="toggleNotifications">
              <v-icon :icon="store.notificationsEnabled ? 'mdi-bell-ring' : 'mdi-bell-off'" size="20" start />
              <span>{{ store.notificationsEnabled ? 'Notifications On' : 'Notifications Off' }}</span>
            </button>
          </div>
        </div>
      </aside>
    </Transition>
  </div>
</template>

<script setup>
  import { computed, ref } from 'vue'
  import { useRouter } from 'vue-router'
  import { BOTTOM_NAV_ITEMS, DRAWER_GROUPS } from '@/apps/job-simulator/components/navigation'
  import { useJobSimulatorStore } from '@/apps/job-simulator/stores/jobSimulator'

  const props = defineProps({
    currentPage: { type: String, default: 'discover' },
  })

  const store = useJobSimulatorStore()
  const router = useRouter()
  const drawerOpen = ref(false)

  const PAGE_LABELS = {
    'discover': 'Job Discovery',
    'delivery': 'Application Progress',
    'resume': 'Resume Management',
    'interview': 'Interview Prep',
    'offer': 'Offer Comparison',
    'messages': 'Messages',
    'referral': 'Referral Board',
    'network': 'Professional Network',
    'dashboard': 'Career Dashboard',
    'history': 'History',
    'skill-matching': 'Skill Matching',
  }

  const currentPageLabel = computed(() => PAGE_LABELS[props.currentPage] || 'Job Discovery')
  const totalApplications = computed(() => store.applications?.length || 0)
  const unreadCount = computed(() => store.messages?.filter(m => !m.read).length || 0)

  function goTo (route) {
    router.push(route)
  }

  function goToAndClose (route) {
    drawerOpen.value = false
    router.push(route)
  }

  function toggleDarkMode () {
    store.toggleDarkMode()
  }

  function toggleNotifications () {
    store.notificationsEnabled = !store.notificationsEnabled
  }

  function resetAll () {
    if (confirm('Are you sure you want to reset all data? This action cannot be undone.')) {
      store.resetAllData()
      drawerOpen.value = false
    }
  }
</script>

<style scoped>
.job-simulator-layout {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  background: #f5f8fc;
  color: #162236;
}

.job-simulator-layout.dark {
  background: #1a1f2e;
  color: #e0e6f0;
}

/* Top Bar */
.top-bar {
  position: sticky;
  top: 0;
  z-index: 100;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 16px;
  background: #fff;
  border-bottom: 1px solid #e8ecf4;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.04);
}

.dark .top-bar {
  background: #252b3b;
  border-color: #3a4258;
}

.menu-btn,
.bell-btn {
  border: 0;
  background: transparent;
  cursor: pointer;
  padding: 8px;
  border-radius: 8px;
  color: inherit;
  display: flex;
  align-items: center;
}

.menu-btn:hover,
.bell-btn:hover {
  background: #f0f4f8;
}

.dark .menu-btn:hover,
.dark .bell-btn:hover {
  background: #3a4258;
}

.top-bar-center {
  flex: 1;
  text-align: center;
}

.top-bar-title {
  margin: 0;
  font-size: 17px;
  font-weight: 700;
}

.top-bar-subtitle {
  margin: 2px 0 0;
  font-size: 12px;
  color: #5f6f86;
}

.dark .top-bar-subtitle {
  color: #8a9fb5;
}

/* Notification Bell */
.bell-btn {
  position: relative;
}

.unread-badge {
  position: absolute;
  top: 2px;
  right: 2px;
  min-width: 16px;
  height: 16px;
  padding: 0 4px;
  background: #ef4444;
  color: #fff;
  font-size: 10px;
  font-weight: 700;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
}

/* Content Area */
.content-area {
  flex: 1;
  padding-bottom: 72px;
  overflow-y: auto;
}

/* Bottom Navigation */
.bottom-nav {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  z-index: 99;
  display: flex;
  justify-content: space-around;
  padding: 8px 0;
  padding-bottom: max(8px, env(safe-area-inset-bottom));
  background: #fff;
  border-top: 1px solid #e8ecf4;
  box-shadow: 0 -1px 4px rgba(0, 0, 0, 0.04);
}

.dark .bottom-nav {
  background: #252b3b;
  border-color: #3a4258;
}

.nav-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  border: 0;
  background: transparent;
  padding: 6px 12px;
  cursor: pointer;
  color: #5f6f86;
  border-radius: 8px;
  position: relative;
  transition: color 0.2s;
}

.nav-item span {
  font-size: 11px;
  font-weight: 500;
}

.nav-item.active {
  color: #1e69ff;
}

.dark .nav-item {
  color: #8a9fb5;
}

.dark .nav-item.active {
  color: #4a9eff;
}

.nav-dot {
  position: absolute;
  top: 0;
  right: 4px;
  min-width: 16px;
  height: 16px;
  padding: 0 4px;
  background: #1e69ff;
  color: #fff;
  font-size: 10px;
  font-weight: 700;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
}

/* Drawer Mask */
.drawer-overlay {
  position: fixed;
  inset: 0;
  z-index: 199;
  background: rgba(0, 0, 0, 0.5);
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.3s;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

/* Drawer Menu */
.drawer {
  position: fixed;
  top: 0;
  left: 0;
  bottom: 0;
  z-index: 200;
  width: 300px;
  max-width: 85vw;
  background: #fff;
  display: flex;
  flex-direction: column;
  box-shadow: 2px 0 12px rgba(0, 0, 0, 0.15);
}

.dark .drawer {
  background: #1a1f2e;
}

.slide-left-enter-active,
.slide-left-leave-active {
  transition: transform 0.3s ease;
}

.slide-left-enter-from,
.slide-left-leave-to {
  transform: translateX(-100%);
}

.drawer-header {
  padding: 20px 16px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-bottom: 1px solid #e8ecf4;
}

.dark .drawer-header {
  border-color: #3a4258;
}

.drawer-user {
  display: flex;
  gap: 12px;
  align-items: center;
}

.drawer-user strong {
  display: block;
  font-size: 14px;
}

.drawer-user p {
  margin: 2px 0 0;
  font-size: 12px;
  color: #5f6f86;
}

.dark .drawer-user p {
  color: #8a9fb5;
}

.drawer-close {
  border: 0;
  background: transparent;
  cursor: pointer;
  padding: 8px;
  border-radius: 8px;
  color: inherit;
  display: flex;
}

.drawer-close:hover {
  background: #f0f4f8;
}

.dark .drawer-close:hover {
  background: #3a4258;
}

.drawer-content {
  flex: 1;
  overflow-y: auto;
  padding: 16px 0;
}

.drawer-group {
  margin-bottom: 16px;
}

.drawer-group-title {
  margin: 0;
  padding: 0 16px 8px;
  font-size: 12px;
  font-weight: 600;
  color: #5f6f86;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.dark .drawer-group-title {
  color: #8a9fb5;
}

.drawer-item {
  display: flex;
  align-items: center;
  width: 100%;
  border: 0;
  background: transparent;
  padding: 12px 16px;
  cursor: pointer;
  color: inherit;
  font-size: 14px;
  gap: 12px;
}

.drawer-item:hover {
  background: #f5f8fc;
}

.dark .drawer-item:hover {
  background: #252b3b;
}

.drawer-item.active {
  color: #1e69ff;
  background: #eef4ff;
}

.dark .drawer-item.active {
  color: #4a9eff;
  background: #2a3550;
}

.drawer-item.warn {
  color: #ef4444;
}

.item-badge {
  margin-left: auto;
  min-width: 20px;
  height: 20px;
  padding: 0 6px;
  background: #ef4444;
  color: #fff;
  font-size: 11px;
  font-weight: 700;
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
}
</style>
