<template>
  <v-main
    class="app-main"
    :class="{
      'readonly-main': system.isReadOnly && showDeveloperChrome,
      'app-main--with-devtools': showDeveloperChrome,
    }"
  >
    <router-view />
    <div v-if="system.isReadOnly && showDeveloperChrome" class="readonly-banner-wrap">
      <v-alert
        class="readonly-alert"
        density="comfortable"
        type="warning"
        variant="tonal"
      >
        当前处于只读保护，已暂停编辑操作。需要时可在内部工具里切换权限。
      </v-alert>
    </div>
  </v-main>

  <AppFooter v-if="showDeveloperChrome" />
  <SystemSettingsDrawer v-if="showDeveloperChrome" />
  <GlobalActionLogDrawer v-if="showDeveloperChrome" />
  <Monkey v-if="enableMonkey" />
</template>

<script setup>
  import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
  import AppFooter from '@/shared/components/AppFooter.vue'
  import GlobalActionLogDrawer from '@/shared/components/GlobalActionLogDrawer.vue'
  import Monkey from '@/shared/components/Monkey.vue'
  import SystemSettingsDrawer from '@/shared/components/SystemSettingsDrawer.vue'
  import { useSystemSettingsStore } from '@/shared/stores/systemSettings'

  const system = useSystemSettingsStore()
  const showDeveloperChrome = ref(false)
  const enableMonkey = computed(() => {
    return false
  })

  function syncDeveloperChrome () {
    if (typeof window === 'undefined') return
    const url = new URL(window.location.href)
    const queryEnabled = url.searchParams.get('devtools') === '1'
    const globalEnabled = window.__FAKE_APPS_DEVTOOLS__ === true
    showDeveloperChrome.value = queryEnabled || globalEnabled
  }

  onMounted(() => {
    system.attachEventBridge()
    syncDeveloperChrome()
    if (typeof window !== 'undefined') {
      window.addEventListener('storage', syncDeveloperChrome)
    }
  })

  onBeforeUnmount(() => {
    if (typeof window !== 'undefined') {
      window.removeEventListener('storage', syncDeveloperChrome)
    }
  })
</script>

<style scoped>
.readonly-main {
  position: relative;
}

.app-main {
  padding-bottom: 0;
}

.app-main--with-devtools {
  --app-footer-safe-bottom: 56px;
  padding-bottom: var(--app-footer-safe-bottom);
}

.readonly-banner-wrap {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  z-index: 25;
  display: flex;
  align-items: flex-start;
  justify-content: center;
  pointer-events: none;
  padding: 1rem 1rem 0;
}

.readonly-alert {
  min-width: 360px;
  max-width: min(720px, calc(100vw - 2rem));
  pointer-events: auto;
}

@media (max-width: 959px) {
  .app-main--with-devtools {
    --app-footer-safe-bottom: 72px;
    padding-bottom: var(--app-footer-safe-bottom);
  }
}
</style>
