<template>
  <div class="mf-pro-shell">
    <ParticleBackground :health-score="globalHealthScore" />

    <v-app-bar class="mf-pro-bar" color="transparent" density="compact" elevation="0">
      <template #prepend>
        <v-app-bar-nav-icon @click="drawer = !drawer" />
      </template>
      <v-app-bar-title class="mf-pro-title">
        <div class="bar-label">{{ title }}</div>
        <div class="bar-sub">{{ store.meta.venueName }}</div>
      </v-app-bar-title>
      <template #append>
        <v-btn icon size="small" title="Command Palette (Ctrl+K)" data-testid="mf-command-palette-btn" @click="openPalette">
          <v-icon icon="mdi-magnify" size="20" />
        </v-btn>
        <v-badge v-if="notificationCount > 0" color="error" :content="notificationCount > 9 ? '9+' : notificationCount" inline>
          <v-btn icon size="small" title="Notifications">
            <v-icon icon="mdi-bell-outline" size="20" />
          </v-btn>
        </v-badge>
      </template>
    </v-app-bar>

    <v-navigation-drawer
      v-model="drawer"
      class="mf-pro-drawer"
      :permanent="!isMobile"
      :rail="rail"
      :temporary="isMobile"
      @update:rail="rail = $event"
    >
      <div class="drawer-hdr">
        <div class="venue">{{ store.meta.venueName }}</div>
        <div class="op">{{ store.meta.operator }}</div>
      </div>
      <v-divider />
      <v-list class="drawer-list" density="compact" nav>
        <v-list-item
          v-for="(item, i) in navItems"
          :key="item.id"
          :active="item.path === currentPath"
          class="nav-item"
          :data-testid="`mf-nav-${item.id}`"
          rounded="lg"
          :to="item.path"
          :value="item.id"
        >
          <template #prepend><v-icon :icon="item.icon" size="20" /></template>
          <v-list-item-title>{{ item.label }}</v-list-item-title>
          <template #append>
            <v-badge
              v-if="navBadges[item.id] > 0"
              color="error"
              :content="navBadges[item.id]"
              inline
              size="small"
            />
          </template>
        </v-list-item>
      </v-list>
      <template #append>
        <v-list-item density="compact" :title="rail ? 'Expand Navigation' : 'Collapse Navigation'" @click="rail = !rail">
          <template #prepend><v-icon :icon="rail ? 'mdi-chevron-right' : 'mdi-chevron-left'" size="18" /></template>
        </v-list-item>
      </template>
    </v-navigation-drawer>

    <v-main class="mf-pro-main">
      <v-container class="mf-pro-container" fluid>
        <slot />
      </v-container>
    </v-main>

    <v-snackbar v-model="store.toastState.visible" :color="store.toastState.color" location="top" timeout="3000">
      {{ store.toastState.message }}
    </v-snackbar>

    <CommandPalette />
  </div>
</template>

<script setup>
  import { computed, onMounted, onUnmounted, ref } from 'vue'
  import { useRoute } from 'vue-router'
  import CommandPalette from '@/apps/museum-flow/components/CommandPalette.vue'
  import ParticleBackground from '@/apps/museum-flow/components/ParticleBackground.vue'
  import { museumFlowNav } from '@/apps/museum-flow/data/museumFlowMock'
  import { useMuseumFlowProStore } from '@/apps/museum-flow/stores/museumFlowPro'

  defineProps({ title: { type: String, default: 'Museum Operations Pro' } })

  const store = useMuseumFlowProStore()
  const route = useRoute()
  const drawer = ref(true)
  const rail = ref(false)
  const isMobile = ref(false)
  const navItems = museumFlowNav
  const currentPath = computed(() => route.path)
  const navBadges = computed(() => store.navBadges)
  const notificationCount = computed(() => navBadges.value.capacity + navBadges.value.exhibit)
  const globalHealthScore = computed(() => store.globalHealthScore)

  function openPalette () {
    store.toggleCommandPalette(true)
  }

  function handleKeyDown (e) {
    if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
      e.preventDefault(); store.toggleCommandPalette()
    }
  }
  function checkMobile () {
    isMobile.value = window.innerWidth < 960
    if (isMobile.value) {
      drawer.value = false; rail.value = false
    } else {
      drawer.value = true
    }
  }

  onMounted(() => {
    checkMobile(); window.addEventListener('keydown', handleKeyDown); window.addEventListener('resize', checkMobile)
  })
  onUnmounted(() => {
    window.removeEventListener('keydown', handleKeyDown); window.removeEventListener('resize', checkMobile)
  })
</script>

<style>
:root {
  --mf-pro-bg: linear-gradient(135deg, #0f1724 0%, #1a1a2e 50%, #16213e 100%);
  --mf-pro-surface: rgba(22, 33, 62, 0.85);
  --mf-pro-surface-hover: rgba(26, 42, 78, 0.9);
  --mf-pro-border: rgba(42, 109, 255, 0.15);
  --mf-pro-blue: #2A6DFF;
  --mf-pro-orange: #FF8C42;
  --mf-pro-green: #00C853;
  --mf-pro-red: #FF5252;
  --mf-pro-text: rgba(224, 231, 255, 0.92);
  --mf-pro-text-secondary: rgba(176, 190, 218, 0.7);
  --mf-pro-glass: blur(12px);
}
</style>

<style scoped>
.mf-pro-shell {
  min-height: 100vh;
  background: var(--mf-pro-bg);
  position: relative;
  z-index: 1;
}

.mf-pro-bar {
  backdrop-filter: var(--mf-pro-glass);
  -webkit-backdrop-filter: var(--mf-pro-glass);
  border-bottom: 1px solid rgba(42, 109, 255, 0.1);
  background: rgba(15, 23, 36, 0.8) !important;
}

.mf-pro-title { display: flex; flex-direction: column; }
.bar-label { font-weight: 900; font-size: 14px; color: var(--mf-pro-text); }
.bar-sub { font-size: 11px; color: var(--mf-pro-text-secondary); margin-top: -2px; }

.drawer-hdr {
  padding: 16px;
  background: linear-gradient(135deg, rgba(42, 109, 255, 0.15), rgba(0, 200, 83, 0.08));
}
.venue { font-weight: 800; font-size: 15px; color: var(--mf-pro-text); }
.op { font-size: 11px; color: var(--mf-pro-text-secondary); margin-top: 2px; }

.drawer-list { padding: 8px; }
.nav-item { margin-bottom: 2px; }

.mf-pro-main { background: transparent; }
.mf-pro-container { padding: 16px; }

@media (max-width: 960px) {
  .mf-pro-container { padding: 12px; }
}
</style>
