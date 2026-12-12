<template>
  <div class="ic-layout">
    <!-- Sidebar Navigation -->
    <aside class="ic-sidebar" :class="{ collapsed: sidebarDismissd }">
      <div class="ic-sidebar-header">
        <span v-if="!sidebarDismissd" class="ic-sidebar-logo">⚡</span>
        <span v-if="!sidebarDismissd" class="ic-sidebar-title">EmergencyCoordination</span>
      </div>

      <nav class="ic-sidebar-nav">
        <div
          v-for="(item, idx) in navItems"
          :key="item.id"
          class="ic-nav-item"
          :class="{ active: activeNav === item.id }"
          @click="handleNavClick(item)"
        >
          <span class="ic-nav-icon">{{ item.icon }}</span>
          <span v-if="!sidebarDismissd" class="ic-nav-label">{{ item.label }}</span>
          <span v-if="item.badge" class="ic-nav-badge">{{ item.badge }}</span>
        </div>
      </nav>

      <div class="ic-sidebar-footer">
        <div v-if="!sidebarDismissd" class="ic-shortcuts">
          <div class="shortcut-item"><span class="key">Alt+1</span> Overview</div>
          <div class="shortcut-item"><span class="key">Alt+2</span> Event</div>
          <div class="shortcut-item"><span class="key">Alt+3</span> Collaboration</div>
          <div class="shortcut-item"><span class="key">Alt+4</span> Dispatch</div>
          <div class="shortcut-item"><span class="key">Alt+5</span> Shift</div>
          <div class="shortcut-item"><span class="key">Alt+6</span> Runbook</div>
        </div>
        <button class="ic-collapse-btn" @click="sidebarDismissd = !sidebarDismissd">
          {{ sidebarDismissd ? '▶ ' : '◀' }}
        </button>
      </div>
    </aside>

    <!-- Main Area -->
    <div class="ic-main">
      <!-- Top Status Bar -->
      <header class="ic-topbar">
        <div class="ic-topbar-left">
          <span class="ic-topbar-org">{{ store.orgName }}</span>
          <span class="ic-topbar-divider">|</span>
          <span class="ic-topbar-mode">CommandConsole</span>
        </div>
        <div class="ic-topbar-right">
          <span class="ic-topbar-operator">Commander:  {{ store.operator }}</span>
          <span class="ic-topbar-divider">|</span>
          <span class="ic-topbar-shift">{{ store.currentShift?.label || '-' }} ({{ store.currentShift?.status || '-' }})</span>
          <span class="ic-topbar-divider">|</span>
          <span class="ic-topbar-time">{{ currentTime }}</span>
        </div>
      </header>

      <!-- BreadcrumbsNavigation -->
      <nav v-if="breadcrumb" class="ic-breadcrumb">
        <span v-for="(crumb, i) in breadcrumb" :key="i" class="breadcrumb-item">
          <template v-if="crumb.path">
            <router-link :to="crumb.path">{{ crumb.label }}</router-link>
          </template>
          <template v-else>
            <span class="breadcrumb-current">{{ crumb.label }}</span>
          </template>
          <span v-if="i < breadcrumb.length - 1" class="breadcrumb-sep">/</span>
        </span>
      </nav>

      <!-- Content -->
      <div
        class="ic-content"
        :class="{ "
        has-timeline:
        timelineOpen
        }"
      >
        <slot />
      </div>
    </div>

    <!-- Actions Timeline Drawer Button -->
    <button class="timeline-toggle" @click="timelineOpen = !timelineOpen">
      {{ timelineOpen ? '✕ ' : '📜' }}
      <span class="timeline-toggle-label">{{ timelineOpen ? 'Close ' : 'ActionsTimeline' }}</span>
    </button>

    <!-- Actions Timeline Drawer -->
    <aside class="timeline-drawer" :class="{ open: timelineOpen }">
      <div class="timeline-header">
        <h3>📜 ActionsTimeline</h3>
        <span class="timeline-count">{{ store.operationTimeline.length }} </span>
      </div>
      <div class="timeline-body">
        <div v-for="(item, idx) in store.operationTimeline" :key="idx" class="timeline-entry">
          <div class="entry-time">{{ item.time || '-' }}</div>
          <div class="entry-dot">{{ item.sourceIcon }}</div>
          <div class="entry-body">
            <div class="entry-label">{{ item.label }}</div>
            <div class="entry-detail muted">{{ item.detail }}</div>
          </div>
        </div>
        <div v-if="store.operationTimeline.length === 0" class="timeline-empty muted">NoneActionsRecord</div>
      </div>
    </aside>
  </div>
</template>

<script setup>
  import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
  import { useRoute, useRouter } from 'vue-router'
  import { useIncidentCommandStore } from '@/apps/incident-command/stores/incidentCommand'

  const props = defineProps({
    title: { type: String, default: 'Overview' },
    subtitle: { type: String, default: 'Situation Summary' },
  })

  const store = useIncidentCommandStore()
  const route = useRoute()
  const router = useRouter()
  const sidebarDismissd = ref(false)
  const timelineOpen = ref(false)
  const activeNav = computed(() => route.meta.navId || 'index')
  const currentTime = ref('')

  // NavigationConfig
  const navItems = computed(() => [
    { id: 'index', label: 'Overview', icon: '📊', path: '/apps/incident-command' },
    { id: 'events', label: 'Event', icon: '🚨', path: '/apps/incident-command/events' },
    { id: 'collaboration', label: 'Collaboration', icon: '🤝', path: '/apps/incident-command/collaboration', badge: store.taskCounts['Pending'] || 0 },
    { id: 'dispatch', label: 'Dispatch', icon: '📡', path: '/apps/incident-command/dispatch' },
    { id: 'shifts', label: 'Shift', icon: '🔄', path: '/apps/incident-command/shifts' },
    { id: 'runbooks', label: 'Runbook', icon: '📘', path: '/apps/incident-command/runbooks' },
  ])

  // Breadcrumbs
  const breadcrumb = computed(() => {
    const base = [{ label: 'Overview', path: '/apps/incident-command' }]
    const navItem = navItems.value.find(n => n.id === activeNav.value)
    if (activeNav.value === 'index') return [{ label: 'Overview' }]
    if (navItem) base.push({ label: navItem.label })
    return base
  })

  // hr
  let clockInterval = null
  onMounted(() => {
    const updateClock = () => {
      currentTime.value = new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })
    }
    updateClock()
    clockInterval = setInterval(updateClock, 1000)

    // Alt+number workspace shortcuts
    const handleCriticaldown = e => {
      if (e.altKey && e.key >= '1' && e.key <= '6') {
        e.preventDefault()
        const idx = Number.parseInt(e.key) - 1
        if (navItems.value[idx]) {
          handleNavClick(navItems.value[idx])
        }
      }
    }
    window.addEventListener('keydown', handleCriticaldown)
    onUnmounted(() => {
      clearInterval(clockInterval)
      window.removeEventListener('keydown', handleCriticaldown)
    })
  })

  function handleNavClick (item) {
    router.push(item.path)
  }
</script>

<style scoped>
.ic-layout {
  display: flex;
  min-height: calc(100vh - 24px);
  color: rgba(240, 247, 255, 0.95);
  font-family: 'SF Pro Display', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
}

/* ===== Sidebar Navigation ===== */
.ic-sidebar {
  width: 260px;
  background: linear-gradient(180deg, rgba(8, 18, 36, 0.98) 0%, rgba(12, 28, 48, 0.95) 100%);
  border-right: 1px solid rgba(255, 255, 255, 0.06);
  display: flex;
  flex-direction: column;
  transition: width 300ms ease;
  position: relative;
  overflow: hidden;
}

.ic-sidebar.collapsed {
  width: 64px;
}

.ic-sidebar-header {
  height: 64px;
  display: flex;
  align-items: center;
  padding: 0 20px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);
}

.ic-sidebar-logo {
  font-size: 1.4rem;
  margin-right: 10px;
}

.ic-sidebar-title {
  font-size: 1.1rem;
  font-weight: 900;
  letter-spacing: -0.02em;
  color: #f0f7ff;
}

.ic-sidebar-nav {
  flex: 1;
  padding: 16px 12px;
  display: grid;
  gap: 6px;
}

.ic-nav-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px 16px;
  border-radius: 12px;
  cursor: pointer;
  transition: all 200ms ease;
  position: relative;
}

.ic-nav-item:hover {
  background: rgba(255, 255, 255, 0.08);
  transform: translateX(4px);
}

.ic-nav-item.active {
  background: linear-gradient(135deg, rgba(255, 122, 24, 0.25) 0%, rgba(255, 80, 20, 0.12) 100%);
  border: 1px solid rgba(255, 140, 60, 0.4);
  box-shadow: 0 4px 16px rgba(255, 122, 24, 0.3);
}

.ic-nav-item.active::before {
  content: '';
  position: absolute;
  left: 0;
  top: 50%;
  transform: translateY(-50%);
  width: 3px;
  height: 60%;
  background: linear-gradient(180deg, rgba(255, 140, 60, 1), rgba(255, 100, 40, 0.8));
  border-radius: 2px;
}

.ic-nav-icon {
  font-size: 1.2rem;
  flex-shrink: 0;
}

.ic-nav-label {
  font-weight: 700;
  font-size: 0.95rem;
  color: rgba(220, 235, 255, 0.92);
}

.ic-nav-item.active .ic-nav-label {
  color: #f0f7ff;
}

.ic-nav-badge {
  margin-left: auto;
  background: rgba(248, 81, 73, 0.85);
  color: #fff;
  font-size: 0.7rem;
  font-weight: 900;
  padding: 2px 8px;
  border-radius: 10px;
  min-width: 20px;
  text-align: center;
}

.ic-sidebar-footer {
  padding: 12px;
  border-top: 1px solid rgba(255, 255, 255, 0.06);
}

.ic-shortcuts {
  font-size: 0.72rem;
  color: rgba(195, 210, 230, 0.65);
  margin-bottom: 8px;
}

.shortcut-item {
  margin-bottom: 3px;
}

.key {
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 4px;
  padding: 1px 6px;
  font-family: monospace;
  font-size: 0.68rem;
  color: rgba(220, 235, 255, 0.85);
  margin-right: 6px;
}

.ic-collapse-btn {
  width: 100%;
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 8px;
  color: rgba(220, 235, 255, 0.75);
  padding: 8px;
  cursor: pointer;
  font-size: 0.85rem;
  transition: all 200ms ease;
}

.ic-collapse-btn:hover {
  background: rgba(255, 255, 255, 0.12);
  color: #f0f7ff;
}

/* ===== Main Area ===== */
.ic-main {
  flex: 1;
  display: flex;
  flex-direction: column;
  background: radial-gradient(ellipse at 20% 0%, rgba(255, 122, 24, 0.04) 0%, transparent 60%);
}

/* Top Status Bar */
.ic-topbar {
  height: 56px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 24px;
  background: rgba(8, 18, 36, 0.6);
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);
  backdrop-filter: blur(10px);
}

.ic-topbar-left {
  display: flex;
  align-items: center;
  gap: 12px;
}

.ic-topbar-org {
  font-weight: 900;
  font-size: 1rem;
  color: #f0f7ff;
  letter-spacing: -0.01em;
}

.ic-topbar-mode {
  font-weight: 700;
  font-size: 0.85rem;
  color: rgba(255, 122, 24, 0.9);
  letter-spacing: 0.04em;
  text-transform: uppercase;
}

.ic-topbar-right {
  display: flex;
  align-items: center;
  gap: 10px;
}

.ic-topbar-operator,
.ic-topbar-shift {
  font-size: 0.82rem;
  font-weight: 600;
  color: rgba(220, 235, 255, 0.85);
}

.ic-topbar-time {
  font-family: 'SF Mono', 'Fira Code', monospace;
  font-size: 0.85rem;
  font-weight: 700;
  color: rgba(255, 140, 60, 0.95);
  letter-spacing: 0.05em;
}

.ic-topbar-divider {
  color: rgba(255, 255, 255, 0.15);
  font-weight: 300;
}

/* Breadcrumbs */
.ic-breadcrumb {
  padding: 10px 24px;
  background: rgba(8, 18, 36, 0.3);
  border-bottom: 1px solid rgba(255, 255, 255, 0.04);
  font-size: 0.8rem;
}

.breadcrumb-item {
  display: inline-flex;
  align-items: center;
}

.breadcrumb-item a {
  color: rgba(220, 235, 255, 0.7);
  text-decoration: none;
  transition: color 200ms ease;
}

.breadcrumb-item a:hover {
  color: rgba(255, 140, 60, 0.95);
}

.breadcrumb-current {
  color: #f0f7ff;
  font-weight: 700;
}

.breadcrumb-sep {
  margin: 0 8px;
  color: rgba(255, 255, 255, 0.2);
}

/* Content */
.ic-content {
  flex: 1;
  padding: 24px;
  overflow-y: auto;
  transition: margin-right 300ms ease;
}

.ic-content.has-timeline {
  margin-right: 320px;
}

/* ===== ActionsTimeline ===== */
.timeline-toggle {
  position: fixed;
  right: 0;
  top: 50%;
  transform: translateY(-50%);
  width: 48px;
  background: rgba(12, 28, 48, 0.9);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-right: none;
  border-radius: 8px 0 0 8px;
  padding: 12px 6px;
  cursor: pointer;
  color: #f0f7ff;
  font-size: 1rem;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  z-index: 100;
  transition: all 200ms ease;
}

.timeline-toggle:hover {
  background: rgba(255, 122, 24, 0.25);
  border-color: rgba(255, 140, 60, 0.4);
}

.timeline-toggle-label {
  font-size: 0.6rem;
  color: rgba(220, 235, 255, 0.7);
  writing-mode: horizontal-tb;
}

.timeline-drawer {
  position: fixed;
  right: -320px;
  top: 0;
  bottom: 0;
  width: 320px;
  background: rgba(8, 18, 36, 0.95);
  border-left: 1px solid rgba(255, 255, 255, 0.08);
  backdrop-filter: blur(20px);
  display: flex;
  flex-direction: column;
  transition: right 300ms ease;
  z-index: 99;
}

.timeline-drawer.open {
  right: 0;
}

.timeline-header {
  padding: 16px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);
  background: rgba(8, 18, 36, 0.6);
}

.timeline-header h3 {
  margin: 0;
  font-size: 0.95rem;
  font-weight: 900;
  color: #f0f7ff;
}

.timeline-count {
  background: rgba(255, 122, 24, 0.2);
  color: rgba(255, 140, 60, 0.9);
  padding: 2px 8px;
  border-radius: 6px;
  font-size: 0.7rem;
  font-weight: 800;
}

.timeline-body {
  flex: 1;
  overflow-y: auto;
  padding: 12px;
}

.timeline-entry {
  display: flex;
  gap: 8px;
  padding: 8px 0;
  border-bottom: 1px solid rgba(255, 255, 255, 0.03);
}

.entry-time {
  width: 42px;
  font-size: 0.7rem;
  color: rgba(195, 210, 230, 0.6);
  font-weight: 700;
  flex-shrink: 0;
}

.entry-dot {
  font-size: 0.9rem;
  flex-shrink: 0;
  padding-top: 2px;
}

.entry-body {
  flex: 1;
}

.entry-label {
  font-size: 0.82rem;
  font-weight: 700;
  color: rgba(220, 235, 255, 0.88);
  margin-bottom: 2px;
}

.entry-detail {
  font-size: 0.72rem;
  line-height: 1.4;
}

.timeline-empty {
  padding: 20px;
  text-align: center;
  font-size: 0.8rem;
}

/* Generic Card */
:deep(.ic-surface) {
  border: 1px solid rgba(255, 255, 255, 0.07);
  background: rgba(12, 28, 48, 0.85);
  backdrop-filter: blur(20px);
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.4), inset 0 1px 0 rgba(255, 255, 255, 0.08);
  position: relative;
  overflow: hidden;
  transition: all 250ms ease;
}

:deep(.ic-surface::before) {
  content: '';
  position: absolute;
  top: 0; left: 0; right: 0;
  height: 3px;
  background: linear-gradient(90deg, rgba(220, 38, 38, 0.95), rgba(255, 100, 100, 0.75), rgba(220, 38, 38, 0.95));
  opacity: 1;
}

:deep(.ic-surface:hover) {
  box-shadow: 0 12px 44px rgba(0, 0, 0, 0.45), inset 0 1px 0 rgba(255, 255, 255, 0.1);
  border-color: rgba(255, 255, 255, 0.1);
}

:deep(.ic-title) {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  font-weight: 900;
  letter-spacing: -0.02em;
  color: #f0f7ff;
  font-size: 1.05rem;
  padding-bottom: 4px;
  border-bottom: 1px solid rgba(255, 122, 24, 0.18);
}

:deep(.ic-sub) {
  font-size: 0.84rem;
  font-weight: 600;
  color: rgba(220, 240, 255, 0.98);
  letter-spacing: 0.02em;
}

:deep(.block-title) {
  font-size: 0.76rem;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  font-weight: 900;
  color: rgba(215, 235, 255, 0.95);
}

:deep(.muted) {
  color: rgba(200, 215, 232, 0.92);
}

/* Dialog dark style */
:deep(.v-dialog .v-card) {
  background: rgba(12, 28, 48, 0.98) !important;
  border: 1px solid rgba(255, 255, 255, 0.1);
}

:deep(.v-dialog .v-card-title) {
  color: #f0f7ff !important;
}

:deep(.v-dialog .v-card-text) {
  color: rgba(220, 235, 255, 0.88) !important;
}

:deep(.v-dialog .v-field) {
  background: rgba(6, 19, 33, 0.65) !important;
  border-color: rgba(255, 255, 255, 0.1) !important;
}

:deep(.v-dialog .v-field__input) {
  color: rgba(240, 247, 255, 0.95) !important;
}

:deep(.v-dialog .v-label) {
  color: rgba(195, 208, 222, 0.78) !important;
}

:deep(.v-field) {
  background: rgba(6, 19, 33, 0.65) !important;
  border-radius: 14px;
  border-color: rgba(255, 255, 255, 0.1) !important;
}

:deep(.v-field__input) {
  color: rgba(240, 247, 255, 0.95) !important;
}

:deep(.v-label) {
  color: rgba(195, 208, 222, 0.78) !important;
}
</style>
