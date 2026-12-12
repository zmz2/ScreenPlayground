<template>
  <section class="history-page" data-testid="flora-history-page">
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
        <p class="app-tagline">Smart Plant Care</p>
      </div>
    </header>

    <header class="card page-head">
      <button class="btn ghost" type="button" @click="goHome">Back to List</button>
      <div>
        <p class="eyebrow">Care Records</p>
        <h1>Care Timeline</h1>
      </div>
      <button class="btn ghost" type="button" @click="goRecord">Go to Record Page</button>
    </header>

    <section class="card filter-card">
      <div class="section-head">
        <div>
          <h2>Filter</h2>
          <p>View history by plant or action, supports jumping to details to continue processing.</p>
        </div>
        <span class="muted">{{ filteredEntries.length }} results</span>
      </div>
      <div class="filter-grid">
        <label>
          Plant
          <select v-model="plantFilter" data-testid="flora-history-filter-plant">
            <option value="all">All Plants</option>
            <option v-for="plant in store.sortedPlants" :key="plant.id" :value="plant.id">{{ plant.name }}</option>
          </select>
        </label>
        <label>
          Action
          <select v-model="actionFilter" data-testid="flora-history-filter-action">
            <option value="all">All Actions</option>
            <option value="observation">Observation</option>
            <option value="watering">Watering</option>
            <option value="fertilizing">Fertilizing</option>
            <option value="repotting">Repotting</option>
            <option value="pruning">Pruning</option>
          </select>
        </label>
      </div>
    </section>

    <section class="card resume-card">
      <div class="resume-content">
        <div v-if="latestEntry" class="resume-icon">📖</div>
        <div v-else class="resume-icon resume-icon--empty">🌱</div>
        <div class="resume-text">
          <h2>Latest Care Record</h2>
          <p v-if="latestEntry" class="resume-detail">
            <span class="resume-plant">{{ plantName(latestEntry.plantId) }}</span>
            <span class="resume-action-badge">{{ actionLabel(latestEntry.action) }}</span>
            <span class="resume-time">{{ formatAt(latestEntry.at) }}</span>
          </p>
          <p v-else class="empty-text">
            <strong>No records yet</strong>
            <span class="empty-hint">Start recording your first care! Every step deserves to be remembered.</span>
          </p>
        </div>
      </div>
      <div class="resume-actions">
        <button class="btn" :disabled="!latestEntry" type="button" @click="openPlant(latestEntry?.plantId || '')">
          <span class="btn-icon">🌿</span>
          Go to Plant
        </button>
        <button class="btn ghost" :disabled="!latestEntry" type="button" @click="openRecord(latestEntry?.plantId || '')">
          <span class="btn-icon">✏️</span>
          Go to Record
        </button>
      </div>
    </section>

    <section class="card timeline-card">
      <ul v-if="filteredEntries.length > 0" class="timeline-list">
        <li v-for="entry in filteredEntries" :key="entry.id" class="timeline-item">
          <div class="timeline-connector">
            <div class="timeline-dot" :class="actionClass(entry.action)" />
            <div class="timeline-line" />
          </div>
          <div class="timeline-content">
            <div class="timeline-head">
              <span class="timeline-plant">{{ plantName(entry.plantId) }}</span>
              <span class="timeline-action-badge" :class="actionClass(entry.action)">
                {{ actionIcon(entry.action) }} {{ actionLabel(entry.action) }}
              </span>
            </div>
            <p class="timeline-note">{{ entry.note }}</p>
            <div class="timeline-meta">
              <span class="timeline-time">{{ formatAt(entry.at) }}</span>
            </div>
            <div class="timeline-actions">
              <button class="btn ghost" type="button" @click="openPlant(entry.plantId)">
                <span class="btn-icon">🌿</span>
                Details
              </button>
              <button class="btn ghost" type="button" @click="openRecord(entry.plantId)">
                <span class="btn-icon">✏️</span>
                Continue
              </button>
            </div>
          </div>
        </li>
      </ul>
      <p v-else class="empty-text">
        <span aria-hidden="true" class="empty-illustration">
          <svg viewBox="0 0 80 80" xmlns="http://www.w3.org/2000/svg">
            <!-- Funnel/filter body -->
            <path
              d="M18 22 L62 22 L50 40 H30 L18 22Z"
              fill="rgba(122,210,158,0.12)"
              stroke="rgba(122,210,158,0.35)"
              stroke-linejoin="round"
              stroke-width="1.5"
            />
            <path
              d="M24 40 L56 40 L52 54 H28 L24 40Z"
              fill="rgba(122,210,158,0.08)"
              stroke="rgba(122,210,158,0.25)"
              stroke-linejoin="round"
              stroke-width="1.2"
            />
            <!-- Decorative leaves -->
            <path d="M40 58 L40 70" stroke="rgba(125,217,158,0.5)" stroke-linecap="round" stroke-width="2.5" />
            <path d="M40 66 C34 64, 28 60, 31 53 C36 47, 46 52, 40 66Z" fill="rgba(162,231,184,0.32)" stroke="rgba(162,231,184,0.45)" stroke-width="1.2" />
            <path d="M40 62 C46 60, 52 56, 49 49 C45 43, 35 48, 40 62Z" fill="rgba(125,217,158,0.25)" stroke="rgba(125,217,158,0.38)" stroke-width="1.2" />
            <!-- Filter arrow -->
            <path
              d="M40 30 L40 34 M36 32 L40 36 L44 32"
              fill="none"
              stroke="rgba(125,217,158,0.45)"
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="1.5"
            />
          </svg>
        </span>
        <span class="empty-message">
          <strong>No matching results</strong>
          <span class="empty-hint">Try switching filter conditions!</span>
        </span>
      </p>
    </section>

    <FloraBottomNav />
  </section>
</template>

<script setup>
  import { computed, onMounted, ref } from 'vue'
  import { useRoute, useRouter } from 'vue-router'
  import FloraBottomNav from '@/apps/flora-sense/components/FloraBottomNav.vue'
  import { useFloraSenseStore } from '@/apps/flora-sense/stores/floraSense'

  const route = useRoute()
  const router = useRouter()
  const store = useFloraSenseStore()

  const plantFilter = ref('all')
  const actionFilter = ref('all')

  const latestEntry = computed(() => store.journalEntries[0] || null)

  const filteredEntries = computed(() => {
    return store.journalEntries.filter(item => {
      const matchPlant = plantFilter.value === 'all' || item.plantId === plantFilter.value
      const matchAction = actionFilter.value === 'all' || item.action === actionFilter.value
      return matchPlant && matchAction
    })
  })

  onMounted(async () => {
    await store.bootstrap()
    store.markJournalViewed()
    const fromQuery = String(route.query.plantId || '')
    if (fromQuery && store.sortedPlants.some(item => item.id === fromQuery)) {
      plantFilter.value = fromQuery
      store.openPlant(fromQuery)
    }
  })

  function goHome () {
    router.push('/apps/flora-sense')
  }

  function goRecord () {
    const plantId = plantFilter.value === 'all'
      ? (store.selectedPlantId || store.sortedPlants[0]?.id || '')
      : plantFilter.value
    if (!plantId) {
      router.push('/apps/flora-sense/meter')
      return
    }
    router.push(`/apps/flora-sense/meter?plantId=${encodeURIComponent(plantId)}`)
  }

  function openPlant (plantId) {
    if (!plantId) return
    store.openPlant(plantId)
    router.push(`/apps/flora-sense/plant/${encodeURIComponent(plantId)}`)
  }

  function openRecord (plantId) {
    if (!plantId) return
    store.openPlant(plantId)
    router.push(`/apps/flora-sense/meter?plantId=${encodeURIComponent(plantId)}`)
  }

  function plantName (plantId) {
    return store.sortedPlants.find(item => item.id === plantId)?.name || 'Unknown plant'
  }

  function actionLabel (action) {
    const map = {
      observation: 'Observation',
      watering: 'Watering',
      fertilizing: 'Fertilizing',
      repotting: 'Repotting',
      pruning: 'Pruning',
    }
    return map[action] || 'Record'
  }

  function actionIcon (action) {
    const map = {
      observation: '👁️',
      watering: '💧',
      fertilizing: '🌱',
      repotting: '🪴',
      pruning: '✂️',
    }
    return map[action] || '📝'
  }

  function actionClass (action) {
    const map = {
      observation: 'action-observation',
      watering: 'action-watering',
      fertilizing: 'action-fertilizing',
      repotting: 'action-repotting',
      pruning: 'action-pruning',
    }
    return map[action] || ''
  }

  function formatAt (value) {
    if (!value) return '--'
    return new Date(value).toLocaleString('en-US', {
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    })
  }
</script>

<style scoped>
.history-page {
  min-height: calc(100vh - 24px);
  padding: 18px;
  color: #e8f8ef;
  font-family: 'Avenir Next', 'Segoe UI', 'PingFang SC', sans-serif;
  background:
    radial-gradient(ellipse 80% 60% at 18% 10%, rgba(122, 210, 158, 0.48) 0%, transparent 50%),
    radial-gradient(ellipse 60% 50% at 80% 18%, rgba(162, 231, 184, 0.35) 0%, transparent 45%),
    radial-gradient(ellipse 50% 40% at 55% 92%, rgba(98, 188, 134, 0.26) 0%, transparent 40%),
    linear-gradient(156deg, #2d5a3f 0%, #3a7a52 38%, #5a9468 68%, #4a7a58 100%);
  display: grid;
  gap: 12px;
  position: relative;
  overflow: hidden;
}

.history-page::before,
.history-page::after {
  content: '';
  position: absolute;
  pointer-events: none;
  opacity: 0.1;
}

.history-page::before {
  top: -18px;
  left: -22px;
  width: 165px;
  height: 165px;
  background: radial-gradient(ellipse at center, rgba(82, 199, 136, 0.9) 0%, transparent 70%);
  border-radius: 50% 20% 50% 20%;
  transform: rotate(15deg);
}

.history-page::after {
  bottom: 6%;
  right: -20px;
  width: 135px;
  height: 135px;
  background: radial-gradient(ellipse at center, rgba(162, 231, 184, 0.7) 0%, transparent 70%);
  border-radius: 30% 60% 40% 50%;
  transform: rotate(-20deg);
}

/* Brand header */
.brand-header {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 10px 14px;
  background: linear-gradient(135deg, rgba(255,255,255,0.12) 0%, rgba(255,255,255,0.06) 100%);
  border-radius: 18px;
  border: 1px solid rgba(168, 236, 200, 0.25);
  backdrop-filter: blur(16px) saturate(200%);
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
  background: linear-gradient(90deg, transparent 0%, rgba(168,236,200,0.5) 50%, transparent 100%);
}

.brand-logo {
  width: 42px;
  height: 42px;
  flex-shrink: 0;
  animation: gentle-float 4s ease-in-out infinite;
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
  background: linear-gradient(135deg, #a8f0c4 0%, #7dd99e 50%, #52b788 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.app-tagline {
  margin: 2px 0 0;
  font-size: 10px;
  color: rgba(200, 248, 220, 0.75);
  letter-spacing: 0.1em;
}

@keyframes gentle-float {
  0%, 100% { transform: translateY(0) rotate(0deg); }
  50% { transform: translateY(-3px) rotate(2deg); }
}

.card {
  border-radius: 20px;
  border: 1px solid rgba(168, 236, 200, 0.3);
  background: linear-gradient(145deg, rgba(255, 255, 255, 0.12) 0%, rgba(255, 255, 255, 0.05) 100%);
  box-shadow:
    0 18px 36px rgba(20, 50, 32, 0.26),
    inset 0 1px 0 rgba(255, 255, 255, 0.12),
    inset 0 -1px 0 rgba(0, 0, 0, 0.06);
  backdrop-filter: blur(12px) saturate(180%);
  padding: 14px;
  position: relative;
  overflow: hidden;
  transition: transform 0.2s ease, box-shadow 0.2s ease;
}

.card:hover {
  transform: translateY(-2px);
  box-shadow:
    0 22px 44px rgba(20, 50, 32, 0.3),
    inset 0 1px 0 rgba(255, 255, 255, 0.15),
    inset 0 -1px 0 rgba(0, 0, 0, 0.08);
}

.card::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 1px;
  background: linear-gradient(90deg, transparent 0%, rgba(162, 231, 184, 0.35) 50%, transparent 100%);
}

.page-head {
  padding: 14px 16px;
  display: grid;
  grid-template-columns: auto 1fr auto;
  align-items: center;
  gap: 12px;
}

.eyebrow {
  margin: 0;
  font-size: 11px;
  letter-spacing: 0.14em;
  color: #c8f8dc;
  text-transform: uppercase;
}

h1 {
  margin: 3px 0 0;
  font-size: clamp(22px, 4vw, 30px);
  font-weight: 600;
  letter-spacing: -0.02em;
  text-shadow: 0 2px 8px rgba(0, 0, 0, 0.2);
}

h2 {
  margin: 0;
  font-size: 18px;
  font-weight: 600;
}

.btn {
  border: 1px solid rgba(168, 236, 200, 0.4);
  background: rgba(255, 255, 255, 0.1);
  color: #e8f8ef;
  border-radius: 999px;
  padding: 8px 14px;
  cursor: pointer;
  font-size: 12px;
  font-weight: 500;
  transition: all 0.22s ease;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  min-height: 44px;
  min-width: 44px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.btn:focus-visible {
  outline: 2px solid #7dd99e;
  outline-offset: 2px;
  box-shadow: 0 0 0 4px rgba(125, 217, 158, 0.25);
}

.btn:hover {
  background: rgba(255, 255, 255, 0.18);
  border-color: rgba(168, 236, 200, 0.55);
  transform: translateY(-1px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
}

.btn:active {
  transform: translateY(0);
  background: rgba(255, 255, 255, 0.25);
}

.btn:disabled {
  opacity: 0.4;
  cursor: default;
  transform: none;
}

.btn.ghost {
  background: rgba(255, 255, 255, 0.07);
}

.btn.ghost:hover {
  background: rgba(255, 255, 255, 0.14);
}

.section-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 10px;
}

.section-head p,
.muted {
  margin: 4px 0 0;
  font-size: 12px;
  color: #c8f8dc;
}

.filter-grid {
  margin-top: 10px;
  display: grid;
  gap: 10px;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
}

label {
  display: grid;
  gap: 5px;
  font-size: 12px;
  color: #c8f8dc;
}

select {
  border-radius: 10px;
  border: 1px solid rgba(168, 236, 200, 0.3);
  background: rgba(20, 50, 35, 0.4);
  color: #e8f8ef;
  padding: 9px 11px;
  transition: all 0.2s ease;
}

select:focus {
  border-color: rgba(168, 236, 200, 0.52);
  background: rgba(20, 50, 35, 0.5);
  box-shadow: 0 0 0 3px rgba(122, 210, 158, 0.15);
  outline: none;
}

select:focus-visible {
  outline: 2px solid #7dd99e;
  outline-offset: 2px;
}

.resume-card {
  display: flex;
  justify-content: space-between;
  gap: 14px;
  align-items: center;
}

.resume-content {
  display: flex;
  align-items: center;
  gap: 14px;
  flex: 1;
}

.resume-icon {
  font-size: 32px;
  width: 48px;
  height: 48px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(125, 217, 158, 0.12);
  border-radius: 12px;
  animation: gentle-float 3s ease-in-out infinite;
}

.resume-icon--empty {
  animation: none;
}

.resume-text h2 {
  margin: 0;
  font-size: 16px;
}

.resume-detail {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 6px 0 0;
  font-size: 13px;
  color: #dcfce8;
  flex-wrap: wrap;
}

.resume-plant {
  font-weight: 600;
  color: #e8f8ef;
}

.resume-action-badge {
  padding: 2px 8px;
  background: rgba(125, 217, 158, 0.2);
  border-radius: 8px;
  font-size: 11px;
}

.resume-time {
  color: rgba(200, 248, 220, 0.7);
  font-size: 12px;
}

.resume-actions {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.resume-actions .btn {
  display: flex;
  align-items: center;
  gap: 5px;
}

.btn-icon {
  font-size: 13px;
}

.timeline-list {
  margin: 0;
  padding: 0;
  list-style: none;
  display: grid;
  gap: 12px;
}

.timeline-item {
  display: flex;
  gap: 14px;
  padding: 14px;
  border: 1px solid rgba(168, 236, 200, 0.2);
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.06);
  transition: all 0.25s ease;
}

.timeline-item:hover {
  background: rgba(255, 255, 255, 0.1);
  border-color: rgba(168, 236, 200, 0.35);
  transform: translateX(4px);
}

.timeline-connector {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0;
  padding-top: 4px;
}

.timeline-dot {
  width: 12px;
  height: 12px;
  border-radius: 50%;
  background: #7dd99e;
  box-shadow: 0 0 8px rgba(125, 217, 158, 0.5);
  flex-shrink: 0;
}

.timeline-dot.action-watering {
  background: #64b5f6;
  box-shadow: 0 0 8px rgba(100, 181, 246, 0.5);
}

.timeline-dot.action-fertilizing {
  background: #81c784;
  box-shadow: 0 0 8px rgba(129, 199, 132, 0.5);
}

.timeline-dot.action-observation {
  background: #ffb74d;
  box-shadow: 0 0 8px rgba(255, 183, 77, 0.5);
}

.timeline-dot.action-repotting {
  background: #a1887f;
  box-shadow: 0 0 8px rgba(161, 136, 127, 0.5);
}

.timeline-dot.action-pruning {
  background: #e57373;
  box-shadow: 0 0 8px rgba(229, 115, 115, 0.5);
}

.timeline-line {
  width: 2px;
  flex: 1;
  min-height: 20px;
  background: linear-gradient(180deg, rgba(125, 217, 158, 0.4) 0%, rgba(125, 217, 158, 0.1) 100%);
  margin-top: 6px;
}

.timeline-item:last-child .timeline-line {
  display: none;
}

.timeline-content {
  flex: 1;
  min-width: 0;
}

.timeline-head {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  align-items: center;
  flex-wrap: wrap;
}

.timeline-plant {
  font-size: 14px;
  font-weight: 600;
  color: #e8f8ef;
}

.timeline-action-badge {
  font-size: 11px;
  padding: 3px 10px;
  border-radius: 10px;
  background: rgba(125, 217, 158, 0.15);
  color: rgba(200, 248, 220, 0.9);
}

.timeline-action-badge.action-watering {
  background: rgba(100, 181, 246, 0.15);
}

.timeline-action-badge.action-fertilizing {
  background: rgba(129, 199, 132, 0.15);
}

.timeline-note {
  margin: 8px 0 0;
  font-size: 13px;
  color: #dcfce8;
  line-height: 1.5;
}

.timeline-meta {
  margin-top: 6px;
}

.timeline-time {
  font-size: 11px;
  color: rgba(200, 248, 220, 0.6);
}

.timeline-actions {
  margin-top: 10px;
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.timeline-actions .btn {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 6px 12px;
  font-size: 11px;
}

.empty-text {
  margin: 0;
  font-size: 13px;
  color: #c8f8dc;
  display: flex;
  align-items: center;
  gap: 14px;
}

.empty-illustration {
  width: 64px;
  height: 64px;
  flex-shrink: 0;
}

.empty-illustration svg {
  width: 100%;
  height: 100%;
  animation: soft-pulse 3s ease-in-out infinite;
}

.empty-message {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.empty-message strong {
  color: #7dd99e;
  font-size: 15px;
  font-weight: 600;
}

.empty-hint {
  font-size: 12px;
  color: rgba(200, 248, 220, 0.7);
}

@keyframes soft-pulse {
  0%, 100% { opacity: 0.7; transform: scale(1); }
  50% { opacity: 1; transform: scale(1.03); }
}

@media (max-width: 780px) {
  .page-head {
    grid-template-columns: 1fr;
  }

  .resume-card {
    flex-direction: column;
    align-items: stretch;
  }

  .resume-content {
    flex-direction: column;
    text-align: center;
  }

  .timeline-item {
    flex-direction: column;
    gap: 10px;
  }

  .timeline-connector {
    flex-direction: row;
    padding-top: 0;
  }

  .timeline-line {
    width: auto;
    min-height: auto;
    height: 2px;
    min-width: 20px;
    flex: 1;
    margin-top: 0;
    margin-left: 6px;
    background: linear-gradient(90deg, rgba(125, 217, 158, 0.4) 0%, rgba(125, 217, 158, 0.1) 100%);
  }
}
</style>
