<template>
  <div class="port-scheduler-layout">
    <!-- Top Bar -->
    <header class="app-header">
      <div class="header-left">
        <span class="header-logo">⚓</span>
        <h1 class="header-title">Port Intelligent Scheduling System</h1>
      </div>

      <div class="header-center">
        <span class="header-info">{{ portInfo }}</span>
        <span class="header-divider">|</span>
        <span class="header-time">{{ currentTime }}</span>
        <span class="header-divider">|</span>
        <select :value="store.currentWaterwayId" class="waterway-selector" data-testid="ps-waterway-selector" @change="handleWaterwayChange">
          <option v-for="waterway in store.waterways" :key="waterway.id" :value="waterway.id">
            {{ waterway.name }}
          </option>
        </select>
      </div>

      <div class="header-right">
        <div class="save-indicator" :class="saveStatus">
          <span class="save-dot" />
          {{ saveStatus === 'saved' ? 'Saved' : 'Unsaved' }}
        </div>
        <button class="header-btn" data-testid="ps-conflicts-btn" title="Conflicts" @click="goToConflicts">
          🔔
          <span v-if="highConflictCount > 0" class="badge">{{ highConflictCount }}</span>
        </button>
        <span class="user-avatar">👤</span>
      </div>
    </header>

    <div class="layout-body">
      <!-- Left Navigation -->
      <nav class="sidebar-nav">
        <div
          v-for="item in navItems"
          :key="item.path"
          class="nav-item"
          :class="{ active: currentPath === item.path }"
          :data-testid="`ps-nav-${item.id}`"
          @click="navigate(item.path)"
        >
          <span class="nav-icon">{{ item.emoji }}</span>
          <span class="nav-text">{{ item.title }}</span>
        </div>
      </nav>

      <!-- Main Content Area -->
      <main class="main-content">
        <slot />
      </main>
    </div>
  </div>
</template>

<script setup>
  import { computed, onMounted, onUnmounted, ref } from 'vue'
  import { useRoute, useRouter } from 'vue-router'
  import { usePortSchedulerStore } from '@/apps/port-scheduler/stores/portScheduler'

  const props = defineProps({
    pageTitle: {
      type: String,
      default: '',
    },
  })

  const store = usePortSchedulerStore()
  const route = useRoute()
  const router = useRouter()

  const currentPath = computed(() => route.path)
  const saveStatus = computed(() => store._lastSaveStatus || 'saved')
  const highConflictCount = computed(() => store.conflicts.filter(c => c.severity === 'high').length)

  const portInfo = computed(() => {
    if (store.berths.length === 0) return 'Port Scheduling'
    return `${store.berths.length} Berths · ${store.calls.length} Vessels`
  })

  const currentTime = ref('')
  function updateTime () {
    const now = new Date()
    const h = String(now.getHours()).padStart(2, '0')
    const m = String(now.getMinutes()).padStart(2, '0')
    currentTime.value = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} ${h}:${m}`
  }

  const navItems = [
    { id: 'dashboard', title: 'Scheduling Dashboard', emoji: '🚢', path: '/apps/port-scheduler' },
    { id: 'conflicts', title: 'Conflict Monitor', emoji: '🔥', path: '/apps/port-scheduler/conflicts' },
    { id: 'equipment', title: 'Equipment Load', emoji: '🏗️', path: '/apps/port-scheduler/equipment' },
    { id: 'reschedule', title: 'Reschedule Comparison', emoji: '⚖️', path: '/apps/port-scheduler/reschedule' },
  ]

  function navigate (path) {
    if (currentPath.value !== path) {
      router.push(path)
    }
  }

  function goToConflicts () {
    router.push('/apps/port-scheduler/conflicts')
  }

  function handleWaterwayChange (event) {
    const waterwayId = event.target.value
    store.switchWaterway(waterwayId)
  }

  let timer = null

  onMounted(() => {
    updateTime()
    timer = setInterval(() => {
      updateTime()
      if (store.lastSaveAt) {
        const diff = Math.round((Date.now() - store.lastSaveAt) / 1000)
        store._lastSaveStatus = diff < 10 ? 'saved' : 'unsaved'
      }
    }, 3000)

    if (store.berths.length === 0 || store.calls.length === 0) {
      store.loadSession()
    }
  })

  onUnmounted(() => {
    if (timer) clearInterval(timer)
  })
</script>

<style scoped>
.port-scheduler-layout {
  display: flex;
  flex-direction: column;
  height: 100vh;
  overflow: hidden;
  background: #f0f2f5;
}

/* Top bar */
.app-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 56px;
  padding: 0 20px;
  background: linear-gradient(135deg, #0A2F6C 0%, #1a4a8a 100%);
  color: #fff;
  flex-shrink: 0;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
}

.header-left {
  display: flex;
  align-items: center;
  gap: 12px;
}

.header-logo {
  font-size: 28px;
}

.header-title {
  margin: 0;
  font-size: 18px;
  font-weight: 800;
  letter-spacing: 0.05em;
}

.header-center {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 13px;
  color: rgba(255, 255, 255, 0.85);
}

.header-info {
  font-weight: 600;
}

.header-divider {
  color: rgba(255, 255, 255, 0.3);
}

.header-time {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
}

.waterway-selector {
  padding: 4px 8px;
  border-radius: 4px;
  border: 1px solid rgba(255, 255, 255, 0.3);
  background: rgba(255, 255, 255, 0.15);
  color: #fff;
  font-size: 13px;
  cursor: pointer;
  outline: none;
  min-width: 100px;
}

.waterway-selector:hover {
  background: rgba(255, 255, 255, 0.25);
  border-color: rgba(255, 255, 255, 0.5);
}

.waterway-selector:focus {
  border-color: #fff;
}

.waterway-selector option {
  background: #1a4a8a;
  color: #fff;
}

.header-right {
  display: flex;
  align-items: center;
  gap: 16px;
}

.save-indicator {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  padding: 4px 10px;
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.1);
}

.save-indicator.saved {
  color: #2ecc71;
}

.save-indicator.unsaved {
  color: #f39c12;
}

.save-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: currentColor;
}

.header-btn {
  position: relative;
  font-size: 20px;
  cursor: pointer;
  background: none;
  border: none;
  padding: 0;
  color: #fff;
}

.badge {
  position: absolute;
  top: -6px;
  right: -6px;
  min-width: 16px;
  height: 16px;
  padding: 0 4px;
  font-size: 10px;
  font-weight: 700;
  color: #fff;
  background: #e74c3c;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.user-avatar {
  font-size: 24px;
  cursor: pointer;
}

/* Body layout */
.layout-body {
  display: flex;
  flex: 1;
  min-height: 0;
  overflow: hidden;
}

/* Left navigation */
.sidebar-nav {
  width: 200px;
  flex-shrink: 0;
  background: #1a1a2e;
  padding: 12px 8px;
  overflow-y: auto;
  border-right: 1px solid rgba(255, 255, 255, 0.05);
}

.nav-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 14px;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.15s;
  margin-bottom: 4px;
  color: rgba(255, 255, 255, 0.7);
  white-space: nowrap;
}

.nav-item:hover {
  background: rgba(255, 255, 255, 0.08);
  color: #fff;
}

.nav-item.active {
  background: linear-gradient(135deg, #0A2F6C, #1a4a8a);
  color: #fff;
  font-weight: 600;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.2);
}

.nav-icon {
  font-size: 18px;
  width: 24px;
  text-align: center;
  flex-shrink: 0;
}

.nav-text {
  font-size: 14px;
}

/* Main content area */
.main-content {
  flex: 1;
  overflow: auto;
  background: #f0f2f5;
  min-width: 0;
}
</style>
