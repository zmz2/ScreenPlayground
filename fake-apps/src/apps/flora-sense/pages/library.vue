<template>
  <section class="library-page" data-testid="flora-library-page">
    <!-- Brand header -->
    <header class="brand-header">
      <div aria-hidden="true" class="brand-logo">
        <svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg">
          <circle
            cx="24"
            cy="24"
            fill="none"
            r="22"
            stroke="rgba(125,217,158,0.3)"
            stroke-width="2"
          />
          <path d="M24 6 C14 14, 8 26, 12 36 C16 44, 32 46, 38 38 C44 30, 42 18, 34 12 C30 8, 26 4, 24 6Z" fill="rgba(125,217,158,0.25)" stroke="rgba(125,217,158,0.6)" stroke-width="1.5" />
          <path d="M24 10 L24 40" stroke="rgba(125,217,158,0.5)" stroke-linecap="round" stroke-width="1.8" />
          <path
            d="M24 18 C18 20, 14 24, 13 28"
            fill="none"
            stroke="rgba(125,217,158,0.4)"
            stroke-linecap="round"
            stroke-width="1.2"
          />
          <path
            d="M24 26 C30 28, 34 32, 35 36"
            fill="none"
            stroke="rgba(125,217,158,0.4)"
            stroke-linecap="round"
            stroke-width="1.2"
          />
          <circle cx="24" cy="24" fill="rgba(168,236,200,0.5)" r="3" />
        </svg>
      </div>
      <div class="brand-title">
        <h1 class="app-name">Flora Sense</h1>
        <p class="app-tagline">Plant Encyclopedia</p>
      </div>
    </header>

    <header class="card page-head">
      <div>
        <p class="eyebrow">Plant Library</p>
        <h1>My Plant Collection</h1>
      </div>
      <span class="muted">{{ store.sortedPlants.length }} plants</span>
    </header>

    <section class="card stats-card">
      <div class="stats-grid">
        <div class="stat-item">
          <span class="stat-icon">🌿</span>
          <span class="stat-num">{{ store.sortedPlants.length }}</span>
          <span class="stat-label">Total</span>
        </div>
        <div class="stat-item">
          <span class="stat-icon">📍</span>
          <span class="stat-num">{{ store.locations.length }}</span>
          <span class="stat-label">Locations</span>
        </div>
        <div class="stat-item" :class="{ alert: store.riskyPlantCount > 0 }">
          <span class="stat-icon">⚠️</span>
          <span class="stat-num">{{ store.riskyPlantCount }}</span>
          <span class="stat-label">Attention</span>
        </div>
        <div class="stat-item">
          <span class="stat-icon">⭐</span>
          <span class="stat-num">{{ store.pinnedCount }}</span>
          <span class="stat-label">Priority</span>
        </div>
      </div>
    </section>

    <section
      v-for="location in groupedPlants"
      :key="location.name"
      class="card location-group"
    >
      <div class="section-head">
        <div>
          <h2>{{ location.name }}</h2>
          <p>{{ location.plants.length }} plants</p>
        </div>
      </div>

      <div class="plant-grid">
        <article
          v-for="plant in location.plants"
          :key="plant.id"
          class="plant-item"
          :class="healthClass(plant.healthScore)"
          @click="openPlant(plant.id)"
        >
          <div class="plant-item-icon">
            <span>{{ healthIcon(plant.healthScore) }}</span>
          </div>
          <div class="plant-item-info">
            <h3>{{ plant.name }}</h3>
            <p>{{ plant.species }}</p>
          </div>
          <div class="plant-item-badge" :class="riskClass(plant.waterState)">
            <span>💧</span>
          </div>
        </article>
      </div>
    </section>

    <p v-if="store.sortedPlants.length === 0" class="card empty-state">
      <span aria-hidden="true" class="empty-illustration">
        <svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
          <path d="M50 80 L50 50" stroke="rgba(125,217,158,0.5)" stroke-linecap="round" stroke-width="3" />
          <path d="M50 50 C35 48, 25 38, 30 25 C38 15, 55 25, 50 50Z" fill="rgba(162,231,184,0.3)" stroke="rgba(162,231,184,0.5)" stroke-width="1.5" />
          <path d="M50 40 C65 38, 75 28, 70 15 C62 5, 45 15, 50 40Z" fill="rgba(125,217,158,0.25)" stroke="rgba(125,217,158,0.45)" stroke-width="1.5" />
          <ellipse
            cx="50"
            cy="82"
            fill="rgba(125,217,158,0.2)"
            rx="18"
            ry="5"
            stroke="rgba(125,217,158,0.35)"
            stroke-width="1.2"
          />
        </svg>
      </span>
      <span class="empty-message">
        <strong>No plants yet</strong>
        <span>Go to Home to add your first plant!</span>
      </span>
    </p>

    <FloraBottomNav />
  </section>
</template>

<script setup>
  import { computed, onMounted } from 'vue'
  import { useRouter } from 'vue-router'
  import FloraBottomNav from '@/apps/flora-sense/components/FloraBottomNav.vue'
  import { useFloraSenseStore } from '@/apps/flora-sense/stores/floraSense'

  const router = useRouter()
  const store = useFloraSenseStore()

  const groupedPlants = computed(() => {
    const groups = {}
    for (const plant of store.sortedPlants) {
      const loc = plant.location || 'Unassigned'
      if (!groups[loc]) {
        groups[loc] = { name: loc, plants: [] }
      }
      groups[loc].plants.push(plant)
    }
    return Object.values(groups)
  })

  onMounted(async () => {
    await store.bootstrap()
    store.markLibraryViewed()
  })

  function openPlant (plantId) {
    if (!store.openPlant(plantId)) return
    router.push(`/apps/flora-sense/plant/${encodeURIComponent(plantId)}`)
  }

  function healthIcon (score) {
    const value = Number(score || 0)
    if (value >= 80) return '🌟'
    if (value >= 60) return '💚'
    return '🌱'
  }

  function healthClass (score) {
    const value = Number(score || 0)
    if (value >= 80) return 'healthy'
    if (value >= 60) return 'warning'
    return 'alert'
  }

  function riskClass (state) {
    if (state === 'optimal') return 'ok'
    if (state === 'overdue' || state === 'low') return 'due'
    return 'warn'
  }
</script>

<style scoped>
.library-page {
  min-height: calc(100vh - 24px);
  padding: 18px;
  padding-bottom: calc(70px + env(safe-area-inset-bottom, 0px));
  color: #1a3d2a;
  font-family: 'Avenir Next', 'Segoe UI', 'PingFang SC', sans-serif;
  background:
    radial-gradient(ellipse 80% 40% at 20% 5%, rgba(122, 210, 158, 0.35) 0%, transparent 50%),
    radial-gradient(ellipse 60% 40% at 80% 10%, rgba(162, 231, 184, 0.25) 0%, transparent 45%),
    #e8f5e9;
  display: grid;
  gap: 14px;
  position: relative;
  overflow: hidden;
}

.brand-header {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 12px 16px;
  background: linear-gradient(135deg, rgba(255,255,255,0.92) 0%, rgba(255,255,255,0.85) 100%);
  border-radius: 18px;
  border: 1px solid rgba(122, 210, 158, 0.35);
  box-shadow: 0 2px 12px rgba(30, 100, 60, 0.1);
  position: relative;
  overflow: hidden;
}

.brand-header::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 1px;
  background: linear-gradient(90deg, transparent 0%, rgba(82,183,136,0.7) 50%, transparent 100%);
}

.brand-logo {
  width: 42px;
  height: 42px;
  flex-shrink: 0;
}

.brand-logo svg {
  width: 100%;
  height: 100%;
}

.brand-title {
  flex: 1;
}

.app-name {
  margin: 0;
  font-size: 18px;
  font-weight: 700;
  letter-spacing: -0.02em;
  background: linear-gradient(135deg, #2d6a4f 0%, #40916c 50%, #52b788 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.app-tagline {
  margin: 2px 0 0;
  font-size: 10px;
  color: rgba(45, 106, 79, 0.7);
  letter-spacing: 0.1em;
}

.card {
  border: 1px solid rgba(122, 210, 158, 0.25);
  border-radius: 20px;
  background: #ffffff;
  box-shadow: 0 2px 8px rgba(30, 70, 45, 0.08);
  position: relative;
  overflow: hidden;
}

.page-head {
  padding: 14px 16px;
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 12px;
}

.eyebrow {
  margin: 0;
  font-size: 11px;
  letter-spacing: 0.14em;
  color: rgba(45, 106, 79, 0.65);
  text-transform: uppercase;
}

h1 {
  margin: 3px 0 0;
  font-size: clamp(20px, 4vw, 26px);
  font-weight: 600;
  letter-spacing: -0.02em;
  color: #1a3d2a;
}

.muted {
  font-size: 12px;
  color: rgba(45, 106, 79, 0.65);
}

.stats-card {
  padding: 14px;
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 10px;
}

.stat-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  padding: 12px 8px;
  background: #f8fdf9;
  border-radius: 12px;
  border: 1px solid rgba(82, 183, 136, 0.15);
  transition: all 0.2s ease;
}

.stat-item:hover {
  background: #f0faf2;
  transform: translateY(-2px);
}

.stat-item.alert .stat-num {
  color: #e85d3b;
}

.stat-icon {
  font-size: 18px;
}

.stat-num {
  font-size: 22px;
  font-weight: 700;
  color: #1a3d2a;
  line-height: 1;
}

.stat-label {
  font-size: 10px;
  color: rgba(45, 106, 79, 0.6);
}

.section-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 10px;
}

.section-head h2 {
  margin: 0;
  font-size: 16px;
  font-weight: 600;
  color: #1a3d2a;
}

.section-head p {
  margin: 4px 0 0;
  font-size: 12px;
  color: rgba(45, 106, 79, 0.6);
}

.location-group {
  padding: 14px;
}

.plant-grid {
  margin-top: 10px;
  display: grid;
  gap: 8px;
}

.plant-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px;
  background: #f8fdf9;
  border-radius: 12px;
  border: 1px solid rgba(82, 183, 136, 0.15);
  cursor: pointer;
  transition: all 0.2s ease;
}

.plant-item:hover {
  background: #f0faf2;
  border-color: rgba(82, 183, 136, 0.35);
  transform: translateX(4px);
}

.plant-item-icon {
  width: 40px;
  height: 40px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #ffffff;
  border-radius: 10px;
  border: 1px solid rgba(82, 183, 136, 0.2);
  font-size: 20px;
}

.plant-item-info {
  flex: 1;
}

.plant-item-info h3 {
  margin: 0;
  font-size: 15px;
  font-weight: 600;
  color: #1a3d2a;
}

.plant-item-info p {
  margin: 2px 0 0;
  font-size: 11px;
  color: rgba(45, 106, 79, 0.6);
  font-style: italic;
}

.plant-item-badge {
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 8px;
  font-size: 16px;
}

.plant-item-badge.ok {
  background: rgba(82, 183, 136, 0.1);
}

.plant-item-badge.due {
  background: rgba(232, 93, 59, 0.1);
  animation: pulse-dot 1.5s ease-in-out infinite;
}

.plant-item-badge.warn {
  background: rgba(212, 160, 23, 0.1);
}

@keyframes pulse-dot {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.6; }
}

.empty-state {
  margin: 0;
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 24px;
  color: rgba(45, 106, 79, 0.8);
}

.empty-illustration {
  width: 64px;
  height: 64px;
  flex-shrink: 0;
}

.empty-illustration svg {
  width: 100%;
  height: 100%;
}

.empty-message {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.empty-message strong {
  color: #2d6a4f;
  font-size: 15px;
  font-weight: 600;
}

.empty-message span {
  font-size: 12px;
  color: rgba(45, 106, 79, 0.6);
}

@media (max-width: 600px) {
  .stats-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}
</style>
