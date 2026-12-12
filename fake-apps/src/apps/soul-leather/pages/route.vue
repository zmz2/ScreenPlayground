<template>
  <section class="route-shell" data-testid="city-route-shell" :style="pageVars">
    <header class="route-header">
      <div>
        <p class="eyebrow">TRIP PLANNER</p>
        <h1>Trip Planner</h1>
        <p>Review each route's stops first, then decide on the main route for this session.</p>
      </div>
      <div class="header-actions">
        <button data-testid="city-route-back-home" type="button" @click="router.push('/apps/soul-leather')">Back to fragment list</button>
        <button type="button" @click="router.push('/apps/soul-leather/memories')">Go to memories</button>
        <button data-testid="city-route-open-history" type="button" @click="router.push('/apps/soul-leather/history')">View recent updates</button>
      </div>
    </header>

    <section class="route-board">
      <aside class="route-list">
        <article
          v-for="routeCard in store.routeCards"
          :key="routeCard.id"
          class="route-card"
          :class="{ active: routeCard.id === selectedRoute?.id }"
          :data-testid="`city-route-card-${routeCard.id}`"
          @click="store.selectRoute(routeCard.id)"
        >
          <div class="card-top">
            <div>
              <p class="eyebrow">{{ routeCard.themeLabel }}</p>
              <h2>{{ routeCard.title }}</h2>
            </div>
            <span class="pill">{{ routeCard.stopCount }} stops</span>
          </div>
          <p>{{ routeCard.note }}</p>
          <small>{{ routeCard.coverLine }}</small>
          <strong v-if="routeCard.featured" data-testid="city-route-featured-flag">Current main route</strong>
        </article>
      </aside>

      <main v-if="selectedRoute" class="route-detail">
        <section class="map-card">
          <div class="section-head">
            <div>
              <p class="eyebrow">Route Distribution</p>
              <h2 data-testid="city-route-selected-title">{{ selectedRoute.title }}</h2>
            </div>
            <button data-testid="city-route-pin" type="button" @click="pinRoute">Set as current main route</button>
          </div>

          <div class="map-stage" data-testid="city-route-map">
            <div
              v-for="zone in store.zones"
              :key="zone.id"
              class="zone-dot"
              :class="{ selected: zone.id === selectedRoute.zoneId }"
              :style="{ left: `${zone.x}%`, top: `${zone.y}%` }"
            >
              <span>{{ zone.mark }}</span>
              <small>{{ zone.name }}</small>
            </div>
            <div v-for="(stop, index) in selectedStops" :key="stop.id" class="route-stop" :style="stopStyle(stop, index)">
              {{ index + 1 }}
            </div>
          </div>
        </section>

        <section class="stop-card">
          <div class="section-head compact">
            <div>
              <p class="eyebrow">Stop List</p>
              <h2>Stops</h2>
            </div>
            <span data-testid="city-route-stop-count">{{ selectedStops.length }} stops</span>
          </div>
          <div class="stop-list">
            <article v-for="stop in selectedStops" :key="stop.id" class="stop-item">
              <div>
                <strong>{{ stop.name }}</strong>
                <p>{{ stop.zoneName }} · {{ stop.date }}</p>
              </div>
              <span>{{ stop.mood }}</span>
            </article>
            <article v-if="selectedStops.length === 0" class="stop-item empty">
              This route has no stops yet. Go to fragment list to add new ones, or convert wishlist to real check-ins in memories.
            </article>
          </div>
        </section>
      </main>
    </section>
  </section>
</template>

<script setup>
  import { computed, onMounted } from 'vue'
  import { onBeforeRouteLeave, useRouter } from 'vue-router'
  import { useSoulLeatherStore } from '@/apps/soul-leather/stores/soulLeather'

  const router = useRouter()
  const store = useSoulLeatherStore()

  const pageVars = computed(() => ({
    '--city-accent': store.sessionMeta.accent || '#c46f43',
    '--city-ink': store.sessionMeta.ink || '#4a352b',
  }))
  const selectedRoute = computed(() => store.routeCards.find(item => item.id === store.selectedRouteId) || store.routeCards[0] || null)
  const selectedStops = computed(() => selectedRoute.value?.stops || [])

  onMounted(async () => {
    await store.startSession()
    store.markRoutesViewed(typeof window !== 'undefined' && window.innerWidth <= 768 ? 'mobile' : 'desktop')
  })

  onBeforeRouteLeave(to => {
    if (!String(to.path || '').startsWith('/apps/soul-leather')) {
      store.endSession()
    }
  })

  function stopStyle (stop, index) {
    const zone = store.zoneMap[stop.zoneId]
    const x = zone?.x || 20 + index * 12
    const y = zone?.y || 30 + index * 10
    return {
      left: `calc(${x}% + ${index * 6}px)`,
      top: `calc(${y}% + ${index * 4}px)`,
    }
  }

  function pinRoute () {
    if (!selectedRoute.value) return
    store.pinRoute(selectedRoute.value.id)
  }
</script>

<style scoped>
.route-shell {
  min-height: 100%;
  padding: 22px;
  color: var(--city-ink);
  background:
    linear-gradient(135deg, color-mix(in srgb, var(--city-accent) 18%, #122127 82%) 0%, #172229 100%),
    #172229;
}

.route-header,
.route-card,
.map-card,
.stop-card {
  border-radius: 30px;
  background: rgba(249, 244, 236, 0.92);
  box-shadow: 0 22px 42px rgba(5, 8, 11, 0.24);
}

.route-header,
.header-actions,
.route-board,
.card-top,
.section-head,
.stop-item,
.map-stage {
  display: flex;
}

.route-header {
  justify-content: space-between;
  gap: 18px;
  padding: 24px;
}

.eyebrow,
.route-header p,
.route-card p,
.route-card small,
.stop-item p {
  margin: 0;
}

.route-header h1,
.route-card h2,
.section-head h2 {
  margin: 0;
}

.header-actions {
  gap: 10px;
  align-content: start;
  flex-wrap: wrap;
}

.header-actions button,
.section-head button {
  border: none;
  cursor: pointer;
  border-radius: 999px;
  padding: 12px 16px;
  font-weight: 600;
  color: #fff9f1;
  background: linear-gradient(135deg, var(--city-accent), color-mix(in srgb, var(--city-accent) 54%, #17373c 46%));
}

.route-board {
  gap: 18px;
  margin-top: 18px;
  align-items: start;
}

.route-list {
  width: 360px;
  display: grid;
  gap: 14px;
}

.route-card {
  padding: 18px;
  cursor: pointer;
}

.route-card.active {
  outline: 2px solid color-mix(in srgb, var(--city-accent) 56%, #ffffff 44%);
}

.card-top,
.section-head,
.stop-item {
  justify-content: space-between;
  gap: 12px;
  align-items: start;
}

.pill,
.route-card strong,
.stop-item span {
  border-radius: 999px;
  padding: 8px 12px;
  background: rgba(70, 57, 49, 0.08);
}

.route-detail {
  flex: 1;
  display: grid;
  gap: 16px;
}

.map-card,
.stop-card {
  padding: 20px;
}

.map-stage {
  position: relative;
  min-height: 360px;
  margin-top: 18px;
  overflow: hidden;
  border-radius: 26px;
  background:
    linear-gradient(90deg, rgba(42, 67, 74, 0.08) 1px, transparent 1px),
    linear-gradient(180deg, rgba(42, 67, 74, 0.08) 1px, transparent 1px),
    linear-gradient(180deg, rgba(239, 246, 242, 0.98) 0%, rgba(228, 239, 235, 0.92) 100%);
  background-size: 56px 56px, 56px 56px, auto;
}

.zone-dot,
.route-stop {
  position: absolute;
  transform: translate(-50%, -50%);
}

.zone-dot span,
.route-stop {
  display: grid;
  place-items: center;
  width: 48px;
  height: 48px;
  border-radius: 999px;
}

.zone-dot span {
  color: #fff9f1;
  background: rgba(32, 66, 72, 0.82);
}

.zone-dot small {
  display: block;
  margin-top: 8px;
  text-align: center;
  color: #38545c;
}

.zone-dot.selected span {
  background: linear-gradient(135deg, var(--city-accent), #34676b);
}

.route-stop {
  color: #fff9f1;
  background: linear-gradient(135deg, #34676b, var(--city-accent));
  box-shadow: 0 12px 20px rgba(34, 74, 81, 0.2);
}

.stop-list {
  display: grid;
  gap: 12px;
  margin-top: 16px;
}

.stop-item {
  padding: 14px;
  border-radius: 20px;
  background: rgba(75, 93, 99, 0.08);
}

.stop-item.empty {
  display: block;
}

@media (max-width: 980px) {
  .route-board,
  .route-header {
    flex-direction: column;
  }

  .route-list {
    width: 100%;
  }
}
</style>
