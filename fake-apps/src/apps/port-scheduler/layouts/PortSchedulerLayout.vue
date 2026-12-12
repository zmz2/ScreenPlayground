<template>
  <div class="scheduler-layout">
    <!-- Top Bar -->
    <header class="top-bar">
      <div class="top-left">
        <div class="logo-icon">⚓</div>
        <h1 class="system-name">Port Intelligent Scheduling System</h1>
      </div>

      <div class="top-center">
        <span class="port-info">{{ portInfo }}</span>
        <span class="divider">|</span>
        <span class="date-info">{{ dateInfo }}</span>
      </div>

      <div class="top-right">
        <div class="save-status" :class="saveStatus">
          <span class="status-dot" />
          {{ saveStatus === 'saved' ? 'Saved' : 'Unsaved' }}
        </div>
        <button class="notif-btn" title="Conflict Monitor" @click="goToConflicts">
          🔔
          <span v-if="highConflictCount > 0" class="notif-badge">{{ highConflictCount }}</span>
        </button>
        <div class="user-avatar">👤</div>
      </div>
    </header>

    <div class="body">
      <!-- Left Navigation Menu -->
      <nav class="sidebar">
        <div
          v-for="item in navItems"
          :key="item.path"
          class="nav-item"
          :class="{ active: currentPath === item.path }"
          @click="go(item.path)"
        >
          <span class="nav-emoji">{{ item.emoji }}</span>
          <span class="nav-label">{{ item.title }}</span>
        </div>
      </nav>

      <!-- Right Content Area -->
      <main class="content">
        <router-view />
      </main>
    </div>
  </div>
</template>

<script setup>
  import { computed, onMounted, onUnmounted, ref } from 'vue'
  import { useRoute, useRouter } from 'vue-router'
  import { usePortSchedulerStore } from '@/apps/port-scheduler/stores/portScheduler'

  const store = usePortSchedulerStore()
  const router = useRouter()
  const route = useRoute()

  const currentPath = computed(() => route.path)
  const saveStatus = computed(() => store._lastSaveStatus || 'saved')
  const highConflictCount = computed(() => store.conflicts.filter(c => c.severity === 'high').length)

  const portInfo = computed(() => {
    if (store.berths.length === 0) return 'Port Scheduling'
    return `${store.berths.length} Berths · ${store.calls.length} Vessels`
  })

  const dateInfo = ref('')
  function updateDateInfo () {
    const now = new Date()
    const h = String(now.getHours()).padStart(2, '0')
    const m = String(now.getMinutes()).padStart(2, '0')
    dateInfo.value = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} ${h}:${m}`
  }

  const navItems = [
    { title: 'Scheduling Dashboard', emoji: '🚢', path: '/apps/port-scheduler' },
    { title: 'Conflict Monitor', emoji: '🔥', path: '/apps/port-scheduler/conflicts' },
    { title: 'Equipment Load', emoji: '🏗️', path: '/apps/port-scheduler/equipment' },
    { title: 'Reschedule Comparison', emoji: '⚖️', path: '/apps/port-scheduler/reschedule' },
  ]

  function go (path) {
    if (currentPath.value !== path) {
      router.push(path)
    }
  }

  function goToConflicts () {
    router.push('/apps/port-scheduler/conflicts')
  }

  let tickTimer = null

  onMounted(async () => {
    updateDateInfo()
    tickTimer = setInterval(() => {
      updateDateInfo()
      if (store.lastSaveAt) {
        const diff = Math.round((Date.now() - store.lastSaveAt) / 1000)
        store._lastSaveStatus = diff < 10 ? 'saved' : 'unsaved'
      }
    }, 3000)

    // Load data if empty
    if (store.berths.length === 0 || store.calls.length === 0) {
      try {
        await store.loadSession()
      } catch (error) {
        console.error('Failed to load port scheduler data:', error)
      }
    }
  })

  onUnmounted(() => {
    if (tickTimer) clearInterval(tickTimer)
  })
</script>

<style scoped>
.scheduler-layout {
  display: flex;
  flex-direction: column;
  height: 100vh;
  overflow: hidden;
  background: #f0f2f5;
}

/* Top bar */
.top-bar {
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

.top-left {
  display: flex;
  align-items: center;
  gap: 12px;
}

.logo-icon {
  font-size: 28px;
}

.system-name {
  font-size: 18px;
  font-weight: 800;
  letter-spacing: 0.05em;
  margin: 0;
}

.top-center {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 13px;
  color: rgba(255, 255, 255, 0.85);
}

.port-info {
  font-weight: 600;
}

.divider {
  color: rgba(255, 255, 255, 0.3);
}

.date-info {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
}

.top-right {
  display: flex;
  align-items: center;
  gap: 16px;
}

.save-status {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  padding: 4px 10px;
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.1);
}

.save-status.saved {
  color: #2ecc71;
}

.save-status.unsaved {
  color: #f39c12;
}

.status-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: currentColor;
}

.notif-btn {
  position: relative;
  font-size: 20px;
  cursor: pointer;
  background: none;
  border: none;
  padding: 0;
}

.notif-badge {
  position: absolute;
  top: -4px;
  right: -4px;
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
.body {
  display: flex;
  flex: 1;
  min-height: 0;
  overflow: hidden;
}

/* Left navigation */
.sidebar {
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

.nav-emoji {
  font-size: 18px;
  width: 24px;
  text-align: center;
  flex-shrink: 0;
}

.nav-label {
  font-size: 14px;
}

/* Right content area */
.content {
  flex: 1;
  overflow: auto;
  background: #f0f2f5;
  min-width: 0;
}
</style>
