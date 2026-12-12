<template>
  <v-theme-provider theme="dark">
    <div class="uo-app">
      <div class="uo-hero">
        <div aria-hidden="true" class="uo-hero-bg" />
        <div class="uo-hero-inner">
          <div class="uo-brand">
            <div class="uo-mark">
              <v-icon icon="mdi-flash-alert" size="18" />
            </div>
            <div class="uo-title">
              <div class="name">Utility Outage</div>
              <div class="sub">
                {{ store.orgName }} · {{ store.workbench.shift }} · Refreshed {{ store.refreshedAt }}
              </div>
            </div>
            <h1 class="sr-only">{{ props.title || 'Utility Outage' }}</h1>
          </div>

          <div class="uo-actions">
            <v-btn
              class="uo-btn"
              size="small"
              variant="tonal"
              @click="store.refreshStamp()"
            >
              <v-icon icon="mdi-refresh" start />
              Refresh Situation
            </v-btn>
          </div>
        </div>
      </div>

      <v-container class="uo-container" fluid>
        <v-row dense>
          <v-col cols="12">
            <v-card class="uo-nav" rounded="xl">
              <v-card-text class="uo-nav-inner">
                <div class="uo-nav-left">
                  <div class="uo-ticket">
                    <div class="label">Current Work Order</div>
                    <div class="value">
                      <span class="mono">{{ store.selectedTicket?.id || 'Not Selected' }}</span>
                      <UoStatusPill v-if="store.selectedTicket" :status="store.selectedTicket.status" />
                    </div>
                    <div v-if="store.selectedTicket" class="meta">
                      <span class="muted">{{ store.selectedTicket.title }}</span>
                      <span aria-hidden="true" class="dot" />
                      <span class="muted">{{ store.selectedTicket.location }}</span>
                    </div>
                  </div>
                </div>

                <div class="uo-nav-mid">
                  <v-btn
                    v-for="item in nav"
                    :key="item.to"
                    class="nav-btn"
                    size="small"
                    :to="item.to"
                    variant="tonal"
                  >
                    <v-icon :icon="item.icon" start />
                    {{ item.label }}
                  </v-btn>
                </div>

                <div class="uo-nav-right">
                  <div class="kpi">
                    <div class="k">Open</div>
                    <div class="v">{{ store.openTicketCount }}</div>
                  </div>
                  <div class="kpi">
                    <div class="k">Impact Targets</div>
                    <div class="v">{{ store.impactedStatsForSelected.count }}</div>
                  </div>
                </div>
              </v-card-text>
            </v-card>
          </v-col>
        </v-row>

        <slot />
      </v-container>

      <v-snackbar v-model="snack" color="error" timeout="2400">
        {{ store.error }}
      </v-snackbar>

      <v-snackbar v-model="toastOpen" :color="toastType" timeout="2200">
        {{ toastText }}
      </v-snackbar>
    </div>
  </v-theme-provider>
</template>

<script setup>
  import { computed, onMounted, ref, watch } from 'vue'
  import UoStatusPill from '@/apps/utility-outage/components/UoStatusPill.vue'
  import { useUtilityOutageStore } from '@/apps/utility-outage/stores/utilityOutage'
  import { eventBus } from '@/shared/controller'

  const toastText = ref('')
  const toastType = ref('success')
  let toastTimer = null

  function showToast (message, type = 'success', duration = 2500) {
    if (toastTimer) clearTimeout(toastTimer)
    toastText.value = message
    toastType.value = type
    toastTimer = setTimeout(() => {
      toastText.value = ''
    }, duration)
  }

  onMounted(() => {
    eventBus.on('apps:utility-outage:toast', ({ message, type }) => {
      showToast(message, type || 'success')
    })
  })

  const props = defineProps({
    title: { type: String, default: '' },
  })

  const store = useUtilityOutageStore()
  store.bootstrap()

  const nav = computed(() => ([
    { label: 'Overview', to: '/apps/utility-outage', icon: 'mdi-view-dashboard-outline' },
    { label: 'Work Orders', to: '/apps/utility-outage/fault-tickets', icon: 'mdi-ticket-confirmation-outline' },
    { label: 'Impact Zone', to: '/apps/utility-outage/impact-area', icon: 'mdi-tree-outline' },
    { label: 'Dispatch', to: '/apps/utility-outage/dispatch', icon: 'mdi-truck-fast-outline' },
    { label: 'Broadcast', to: '/apps/utility-outage/broadcast', icon: 'mdi-bullhorn-outline' },
    { label: 'Restoration', to: '/apps/utility-outage/restoration', icon: 'mdi-check-decagram-outline' },
    { label: 'Events', to: '/apps/utility-outage/events', icon: 'mdi-timeline-clock-outline' },
  ]))

  const snack = computed({
    get: () => Boolean(store.error),
    set: v => {
      if (!v) {
        store.error = ''
      }
    },
  })

  const toastOpen = computed({
    get: () => Boolean(toastText.value),
    set: v => {
      if (!v) toastText.value = ''
    },
  })

  watch(
    () => props.title,
    title => {
      if (title) {
        document.title = `${title} · Utility Outage`
      }
    },
    { immediate: true },
  )
</script>

<style scoped>
.uo-app {
  min-height: calc(100vh - 64px);
  color: rgba(240, 248, 255, 0.92);
  background: radial-gradient(1400px 420px at 15% 0%, rgba(30, 227, 255, 0.16), transparent 55%),
    radial-gradient(900px 480px at 85% 10%, rgba(255, 210, 74, 0.1), transparent 55%),
    linear-gradient(180deg, #050914 0%, #070d1b 40%, #050812 100%);
}

.uo-hero {
  position: relative;
  padding: 18px 18px 12px;
}

.uo-hero-bg {
  position: absolute;
  inset: 0;
  background:
    linear-gradient(90deg, rgba(30, 227, 255, 0.1), transparent 35%),
    linear-gradient(270deg, rgba(255, 115, 89, 0.08), transparent 40%),
    radial-gradient(1200px 240px at 50% 0%, rgba(255, 255, 255, 0.06), transparent 60%);
  filter: blur(0.2px);
  opacity: 1;
  pointer-events: none;
}

.uo-hero-inner {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  max-width: 1280px;
  margin: 0 auto;
}

.uo-brand {
  display: flex;
  align-items: center;
  gap: 12px;
}

.uo-mark {
  width: 36px;
  height: 36px;
  display: grid;
  place-items: center;
  border-radius: 12px;
  background: linear-gradient(135deg, rgba(30, 227, 255, 0.26), rgba(255, 210, 74, 0.18));
  border: 1px solid rgba(255, 255, 255, 0.12);
  box-shadow: 0 18px 44px rgba(0, 0, 0, 0.4);
}

.uo-title .name {
  font-weight: 950;
  letter-spacing: -0.02em;
  font-size: 1.08rem;
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}

.uo-title .sub {
  font-size: 0.85rem;
  color: rgba(226, 232, 240, 0.74);
  font-weight: 650;
}

.uo-actions {
  display: flex;
  align-items: center;
  gap: 10px;
}

.uo-btn {
  border: 1px solid rgba(255, 255, 255, 0.12);
  background: rgba(10, 18, 33, 0.55);
}

.uo-container {
  max-width: 1280px;
}

.uo-nav {
  border: 1px solid rgba(255, 255, 255, 0.12);
  background:
    radial-gradient(900px 260px at 5% 0%, rgba(30, 227, 255, 0.09), transparent 55%),
    radial-gradient(900px 260px at 95% 0%, rgba(255, 210, 74, 0.06), transparent 55%),
    rgba(7, 12, 24, 0.78);
  backdrop-filter: blur(10px);
}

.uo-nav-inner {
  display: grid;
  grid-template-columns: 1.25fr 2fr 0.9fr;
  gap: 14px;
  align-items: center;
}

.uo-ticket .label {
  font-size: 0.78rem;
  color: rgba(226, 232, 240, 0.72);
  font-weight: 700;
}

.uo-ticket .value {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-top: 4px;
}

.mono {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace;
  font-weight: 850;
  letter-spacing: 0.02em;
}

.uo-ticket .meta {
  margin-top: 6px;
  font-size: 0.85rem;
  color: rgba(226, 232, 240, 0.76);
  display: flex;
  gap: 8px;
  align-items: center;
  flex-wrap: wrap;
}

.muted {
  color: rgba(226, 232, 240, 0.72);
}

.dot {
  width: 4px;
  height: 4px;
  border-radius: 999px;
  background: rgba(226, 232, 240, 0.45);
}

.uo-nav-mid {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
  justify-content: center;
}

.nav-btn {
  border: 1px solid rgba(255, 255, 255, 0.12);
  background: rgba(10, 18, 33, 0.5);
  font-weight: 750;
}

.uo-nav-right {
  display: flex;
  gap: 14px;
  justify-content: flex-end;
}

.kpi {
  min-width: 92px;
  border-radius: 14px;
  padding: 10px 12px;
  border: 1px solid rgba(255, 255, 255, 0.12);
  background: rgba(10, 18, 33, 0.5);
}

.kpi .k {
  font-size: 0.78rem;
  color: rgba(226, 232, 240, 0.72);
  font-weight: 700;
}

.kpi .v {
  margin-top: 4px;
  font-size: 1.1rem;
  font-weight: 950;
  letter-spacing: -0.02em;
}

@media (max-width: 960px) {
  .uo-nav-inner {
    grid-template-columns: 1fr;
  }
  .uo-nav-mid {
    justify-content: flex-start;
  }
  .uo-nav-right {
    justify-content: flex-start;
  }
}
</style>
