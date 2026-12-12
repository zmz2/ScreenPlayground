<template>
  <section class="plant-detail" data-testid="flora-detail-page">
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
        <p class="eyebrow">Plant Details</p>
        <h1>{{ plant?.name || 'Plant not found' }}</h1>
      </div>
      <div class="page-actions">
        <button class="btn ghost" type="button" @click="goEdit">
          <span class="btn-icon">✏️</span>
          Edit
        </button>
        <button class="btn ghost" type="button" @click="confirmDelete">
          <span class="btn-icon">🗑️</span>
          Delete
        </button>
        <button class="btn ghost" type="button" @click="goHistory">Care Timeline</button>
      </div>
    </header>

    <section v-if="!plant" class="card missing-card">
      <h2>This plant does not exist or has been deleted</h2>
      <p>Go back to the list and select another plant to continue.</p>
      <button class="btn primary" type="button" @click="goHome">Back to Home</button>
    </section>

    <template v-else>
      <!-- Celebration overlay -->
      <transition name="celebration">
        <div v-if="showCelebration" class="celebration-overlay" @click="showCelebration = false">
          <div class="celebration-content">
            <span class="celebration-icon">{{ celebrationIcon }}</span>
            <p class="celebration-text">{{ celebrationMessage }}</p>
            <div class="confetti-container">
              <span v-for="i in 12" :key="i" class="confetti" :style="confettiStyle(i)">🌿</span>
            </div>
          </div>
        </div>
      </transition>

      <section class="card summary-card">
        <!-- Plant health visualization with enhanced design -->
        <div class="health-visual">
          <div class="health-circle" :class="healthClass(plant.healthScore)">
            <svg class="health-ring-large" viewBox="0 0 80 80">
              <!-- Background glow -->
              <circle
                cx="40"
                cy="40"
                fill="none"
                r="35"
                stroke="rgba(168,236,200,0.08)"
                stroke-width="8"
              />
              <circle
                cx="40"
                cy="40"
                fill="none"
                r="35"
                stroke="rgba(168,236,200,0.12)"
                stroke-width="5"
              />
              <circle
                class="health-ring-progress"
                cx="40"
                cy="40"
                fill="none"
                r="35"
                :stroke="healthColor(plant.healthScore)"
                :stroke-dasharray="`${healthPercent(plant.healthScore)} 100`"
                stroke-linecap="round"
                stroke-width="5"
                transform="rotate(-90 40 40)"
              />
            </svg>
            <div class="health-center">
              <span class="health-icon">{{ healthIcon(plant.healthScore) }}</span>
              <span class="health-number">{{ Math.round(plant.healthScore) }}</span>
              <span class="health-label">Health Score</span>
            </div>
          </div>
          <div class="health-info">
            <p class="species">{{ plant.name }}</p>
            <p class="species-latin">{{ plant.species }}</p>
            <div class="plant-location-badge">
              <span class="location-icon">📍</span>
              <span>{{ plant.location }}</span>
            </div>
            <p class="health-tip" :class="healthClass(plant.healthScore)">
              {{ healthTip(plant.healthScore) }}
            </p>
          </div>
        </div>
        <div class="status-row">
          <span class="pill" :class="stateClass(plant.waterState)">
            <span class="pill-icon">💧</span>
            Water {{ careStateText(plant.waterState) }}
          </span>
          <span class="pill" :class="stateClass(plant.fertilizerState)">
            <span class="pill-icon">🌱</span>
            Fertilize {{ careStateText(plant.fertilizerState) }}
          </span>
          <span class="pill" :class="stateClass(plant.lightState)">
            <span class="pill-icon">☀️</span>
            Light {{ lightStateText(plant.lightState) }}
          </span>
        </div>
      </section>

      <section class="card action-card">
        <div class="section-head">
          <div>
            <h2>What to Do Today</h2>
            <p>Click to quickly record, your plant will thank you for the care</p>
          </div>
          <button class="btn" type="button" @click="goRecord">Open Record Page</button>
        </div>
        <div class="action-grid">
          <button
            class="btn primary action-btn-water"
            :class="{ 'btn-loading': waterLoading }"
            data-testid="flora-detail-water"
            :disabled="waterLoading"
            type="button"
            @click="waterNow"
          >
            <span v-if="waterLoading" class="loading-spinner">⟳</span>
            <span v-else class="btn-emoji">💧</span>
            <span>{{ waterLoading ? 'Watering...' : 'Complete Watering' }}</span>
          </button>
          <button
            class="btn primary action-btn-fertilize"
            :class="{ 'btn-loading': fertilizeLoading }"
            data-testid="flora-detail-fertilize"
            :disabled="fertilizeLoading"
            type="button"
            @click="fertilizeNow"
          >
            <span v-if="fertilizeLoading" class="loading-spinner">⟳</span>
            <span v-else class="btn-emoji">🌱</span>
            <span>{{ fertilizeLoading ? 'Fertilizing...' : 'Complete Fertilizing' }}</span>
          </button>
          <button class="btn ghost" data-testid="flora-detail-open-record" type="button" @click="goRecord">
            <span class="btn-emoji">📝</span>
            <span>Record Environment</span>
          </button>
          <button class="btn ghost" data-testid="flora-detail-open-history" type="button" @click="goHistory">
            <span class="btn-emoji">📜</span>
            <span>View History</span>
          </button>
        </div>
        <p v-if="actionFeedback" class="feedback" :class="feedbackClass">
          <span class="feedback-icon">{{ feedbackIcon }}</span>
          {{ actionFeedback }}
        </p>
      </section>

      <section class="card cadence-card">
        <div class="section-head">
          <h2>Care Rhythm</h2>
          <span>Current light {{ Math.round(store.meter.lux) }} lux</span>
        </div>
        <div class="cadence-grid">
          <article>
            <p class="label">Watering</p>
            <strong>{{ dueText(plant.waterRemaining) }}</strong>
            <p>Every {{ plant.waterCycleDays }} days</p>
          </article>
          <article>
            <p class="label">Fertilizing</p>
            <strong>{{ dueText(plant.fertilizerRemaining) }}</strong>
            <p>Every {{ plant.fertilizeCycleDays }} days</p>
          </article>
          <article>
            <p class="label">Recommended Light</p>
            <strong>{{ plant.lightRange.min }} ~ {{ plant.lightRange.max }} lux</strong>
            <p>{{ plant.lightNeed }}</p>
          </article>
        </div>
      </section>

      <section class="card traits-card">
        <div class="section-head">
          <h2>Plant Traits</h2>
        </div>
        <div class="traits-grid">
          <article class="trait-item">
            <p class="label">Temperature Range</p>
            <strong>{{ plant.tempMin }}℃ ~ {{ plant.tempMax }}℃</strong>
          </article>
          <article class="trait-item">
            <p class="label">Humidity Needs</p>
            <strong>{{ plant.humidityMin }}% ~ {{ plant.humidityMax }}%</strong>
          </article>
          <article class="trait-item">
            <p class="label">Soil Type</p>
            <strong>{{ plant.soilType }}</strong>
          </article>
          <article class="trait-item">
            <p class="label">Toxicity Info</p>
            <strong class="toxicity-badge" :class="toxicityClass(plant.toxicity)">{{ plant.toxicity }}</strong>
          </article>
          <article class="trait-item">
            <p class="label">Growth Rate</p>
            <strong>{{ plant.growthRate }}</strong>
          </article>
        </div>
      </section>

      <section class="card location-card">
        <div class="section-head">
          <h2>Placement</h2>
          <button class="btn plain" type="button" @click="store.togglePin(plant.id)">
            {{ plant.pinned ? 'Remove Priority' : 'Set as Priority' }}
          </button>
        </div>
        <div class="location-controls">
          <label>
            Current Location
            <select :value="plant.location" @change="updateLocation($event)">
              <option v-for="location in store.locations" :key="location" :value="location">{{ location }}</option>
            </select>
          </label>
          <label>
            New Location (optional)
            <input v-model="customLocation" placeholder="e.g.: North window shelf" type="text">
          </label>
          <button class="btn" type="button" @click="saveCustomLocation">Save New Location</button>
        </div>
      </section>

      <section class="card history-card">
        <div class="section-head">
          <h2>Recent Records</h2>
          <button class="btn ghost" type="button" @click="goHistory">View All History</button>
        </div>
        <ul v-if="plantEntries.length > 0" class="entry-list">
          <li v-for="entry in plantEntries" :key="entry.id">
            <div class="entry-head">
              <span>{{ actionLabel(entry.action) }}</span>
              <span>{{ formatAt(entry.at) }}</span>
            </div>
            <p>{{ entry.note }}</p>
          </li>
        </ul>
        <p v-else class="empty-text">No records yet, go record some care notes!</p>
      </section>
    </template>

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

  const actionFeedback = ref('')
  const customLocation = ref('')
  const showCelebration = ref(false)
  const celebrationIcon = ref('')
  const celebrationMessage = ref('')
  const waterLoading = ref(false)
  const fertilizeLoading = ref(false)
  const showDeleteConfirm = ref(false)

  const plantId = computed(() => String(route.params.id || ''))

  const plant = computed(() => {
    return store.sortedPlants.find(item => item.id === plantId.value) || null
  })

  const plantEntries = computed(() => {
    if (!plant.value) return []
    return store.journalEntries.filter(item => item.plantId === plant.value.id).slice(0, 5)
  })

  watch(
    () => route.params.id,
    () => {
      actionFeedback.value = ''
      syncPlant()
    },
  )

  onMounted(async () => {
    await store.bootstrap()
    syncPlant()
  })

  function syncPlant () {
    if (!plantId.value) return
    store.openPlant(plantId.value)
  }

  function goHome () {
    router.push('/apps/flora-sense')
  }

  function goEdit () {
    if (plant.value) {
      router.push(`/apps/flora-sense/edit/${plant.value.id}`)
    }
  }

  function confirmDelete () {
    if (!plant.value) return
    if (window.confirm(`Are you sure you want to delete "${plant.value.name}"? This cannot be undone.`)) {
      deletePlant()
    }
  }

  function deletePlant () {
    if (!plant.value) return
    const ok = store.deletePlant(plant.value.id)
    if (ok) {
      showToast('Plant deleted', 'success')
      setTimeout(() => {
        router.push('/apps/flora-sense')
      }, 1000)
    } else {
      showToast('Delete failed, please retry', 'info')
    }
  }

  function showToast (message, type = 'success') {
    const toast = document.createElement('div')
    toast.className = `flora-toast toast-${type}`
    toast.textContent = message
    document.body.append(toast)
    setTimeout(() => {
      toast.remove()
    }, 2500)
  }

  function goHistory () {
    if (plant.value) {
      router.push(`/apps/flora-sense/journal?plantId=${encodeURIComponent(plant.value.id)}`)
      return
    }
    router.push('/apps/flora-sense/journal')
  }

  function goRecord () {
    if (plant.value) {
      router.push(`/apps/flora-sense/meter?plantId=${encodeURIComponent(plant.value.id)}`)
      return
    }
    router.push('/apps/flora-sense/meter')
  }

  function waterNow () {
    if (!plant.value || waterLoading.value) return
    waterLoading.value = true
    const ok = store.quickWater(plant.value.id)
    if (!ok) {
      waterLoading.value = false
      return
    }
    celebrationIcon.value = '💧'
    celebrationMessage.value = 'Watering done! Plant is so happy'
    showCelebration.value = true
    setTimeout(() => {
      showCelebration.value = false
    }, 2000)
    actionFeedback.value = 'Great! Watering recorded, plant will thank you!'
    setTimeout(() => {
      waterLoading.value = false
    }, 500)
  }

  function fertilizeNow () {
    if (!plant.value || fertilizeLoading.value) return
    fertilizeLoading.value = true
    const ok = store.quickFertilize(plant.value.id)
    if (!ok) {
      fertilizeLoading.value = false
      return
    }
    celebrationIcon.value = '🌱'
    celebrationMessage.value = 'Fertilizing done! Plant will thrive'
    showCelebration.value = true
    setTimeout(() => {
      showCelebration.value = false
    }, 2000)
    actionFeedback.value = 'Great! Fertilizing recorded, plant will grow better!'
    setTimeout(() => {
      fertilizeLoading.value = false
    }, 500)
  }

  function confettiStyle (i) {
    const angle = (i / 12) * 360
    const delay = (i * 0.1) % 1
    return {
      '--angle': angle + 'deg',
      'animationDelay': delay + 's',
    }
  }

  function healthIcon (score) {
    const value = Number(score || 0)
    if (value >= 80) return '🌟'
    if (value >= 60) return '💚'
    return '🌱'
  }

  function healthTip (score) {
    const value = Number(score || 0)
    if (value >= 90) return 'Plant is in excellent condition, keep it up!'
    if (value >= 80) return 'Very healthy, remember to care regularly'
    if (value >= 70) return 'Doing well, could be even better'
    if (value >= 60) return 'Needs more care'
    if (value >= 50) return 'Plant needs your help'
    return 'Come check on this plant'
  }

  const feedbackIcon = computed(() => {
    if (actionFeedback.value.includes('Watering')) return '💧'
    if (actionFeedback.value.includes('Fertilizing')) return '🌱'
    return '✨'
  })

  const feedbackClass = computed(() => {
    if (actionFeedback.value.includes('Great')) return 'feedback-success'
    return ''
  })

  function updateLocation (event) {
    if (!plant.value) return
    const location = String(event?.target?.value || '').trim()
    if (!location) return
    store.updatePlantLocation(plant.value.id, location)
  }

  function saveCustomLocation () {
    if (!plant.value) return
    const value = customLocation.value.trim()
    if (!value) return
    store.addLocation(value)
    store.updatePlantLocation(plant.value.id, value)
    customLocation.value = ''
  }

  function dueText (value) {
    const days = Number(value || 0)
    if (days <= 0) return 'Today'
    if (days === 1) return 'Tomorrow'
    return `${days} days`
  }

  function careStateText (state) {
    const map = {
      optimal: 'OK',
      overdue: 'Low',
      overcare: 'High',
    }
    return map[state] || 'OK'
  }

  function lightStateText (state) {
    const map = {
      optimal: 'OK',
      low: 'Low',
      high: 'High',
    }
    return map[state] || 'OK'
  }

  function stateClass (state) {
    if (state === 'optimal') return 'ok'
    if (state === 'overdue' || state === 'low') return 'due'
    return 'warn'
  }

  function healthClass (score) {
    const value = Number(score || 0)
    if (value >= 80) return 'healthy'
    if (value >= 60) return 'warning'
    return 'alert'
  }

  function healthColor (score) {
    const value = Number(score || 0)
    if (value >= 80) return '#7dd99e'
    if (value >= 60) return '#f5c542'
    return '#ff9f7a'
  }

  function healthPercent (score) {
    return Math.max(5, Math.min(97, Number(score || 0)))
  }

  function toxicityClass (toxicity) {
    const map = {
      'Non-toxic': 'safe',
      'Mildly Toxic': 'warning',
      'Toxic': 'danger',
      'Highly Toxic': 'critical',
    }
    return map[toxicity] || 'safe'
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
.plant-detail {
  min-height: calc(100vh - 24px);
  padding: 18px;
  color: #e8f8ef;
  font-family: 'Avenir Next', 'Segoe UI', 'PingFang SC', sans-serif;
  background:
    radial-gradient(ellipse 80% 60% at 15% 8%, rgba(122, 210, 158, 0.5) 0%, transparent 50%),
    radial-gradient(ellipse 60% 50% at 82% 22%, rgba(162, 231, 184, 0.35) 0%, transparent 45%),
    radial-gradient(ellipse 50% 40% at 55% 90%, rgba(98, 188, 134, 0.25) 0%, transparent 40%),
    linear-gradient(156deg, #2d5a3f 0%, #3a7a52 38%, #5a9468 68%, #4a7a58 100%);
  display: grid;
  gap: 12px;
  position: relative;
  overflow: hidden;
}

/* Organic leaf decorations */
.plant-detail::before,
.plant-detail::after {
  content: '';
  position: absolute;
  pointer-events: none;
  opacity: 0.1;
}

.plant-detail::before {
  top: -15px;
  left: -20px;
  width: 160px;
  height: 160px;
  background: radial-gradient(ellipse at center, rgba(82, 199, 136, 0.9) 0%, transparent 70%);
  border-radius: 50% 20% 50% 20%;
  transform: rotate(20deg);
}

.plant-detail::after {
  bottom: 5%;
  right: -25px;
  width: 140px;
  height: 140px;
  background: radial-gradient(ellipse at center, rgba(162, 231, 184, 0.7) 0%, transparent 70%);
  border-radius: 30% 60% 40% 50%;
  transform: rotate(-30deg);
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
  border: 1px solid rgba(168, 236, 200, 0.3);
  border-radius: 20px;
  background: linear-gradient(145deg, rgba(255, 255, 255, 0.12) 0%, rgba(255, 255, 255, 0.05) 100%);
  box-shadow:
    0 18px 36px rgba(20, 50, 32, 0.26),
    inset 0 1px 0 rgba(255, 255, 255, 0.12),
    inset 0 -1px 0 rgba(0, 0, 0, 0.06);
  backdrop-filter: blur(12px) saturate(180%);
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

/* Subtle top glow on cards */
.card::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 1px;
  background: linear-gradient(90deg, transparent 0%, rgba(162, 231, 184, 0.35) 50%, transparent 100%);
}

/* Health visualization */
.health-visual {
  display: flex;
  align-items: center;
  gap: 18px;
  margin-bottom: 14px;
}

.health-circle {
  width: 88px;
  height: 88px;
  flex-shrink: 0;
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
}

.health-ring-large {
  width: 100%;
  height: 100%;
  position: absolute;
  top: 0;
  left: 0;
}

.health-ring-progress {
  transition: stroke-dasharray 0.6s ease, stroke 0.3s ease;
}

.health-circle.healthy .health-ring-progress {
  filter: drop-shadow(0 0 8px rgba(125, 217, 158, 0.6));
}

.health-center {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  z-index: 1;
}

.health-icon {
  font-size: 16px;
  margin-bottom: 2px;
  animation: gentle-float 3s ease-in-out infinite;
}

.health-number {
  font-size: 26px;
  font-weight: 700;
  line-height: 1;
  color: #e8f8ef;
}

.health-circle.healthy .health-number {
  color: #7dd99e;
  text-shadow: 0 0 12px rgba(125, 217, 158, 0.5);
}

.health-circle.warning .health-number {
  color: #f5c542;
  text-shadow: 0 0 12px rgba(245, 197, 66, 0.5);
}

.health-circle.alert .health-number {
  color: #ff9f7a;
  text-shadow: 0 0 12px rgba(255, 159, 122, 0.5);
}

.health-label {
  font-size: 10px;
  color: rgba(200, 248, 220, 0.8);
  margin-top: 3px;
}

.health-info {
  flex: 1;
}

.health-info .species {
  margin: 0;
  font-size: 18px;
  font-weight: 600;
  color: #dcfce8;
}

.health-info .species-latin {
  margin: 4px 0 0;
  font-size: 13px;
  font-style: italic;
  color: rgba(200, 248, 220, 0.7);
}

.plant-location-badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  margin-top: 8px;
  padding: 4px 10px;
  background: rgba(125, 217, 158, 0.12);
  border-radius: 12px;
  font-size: 12px;
  color: rgba(200, 248, 220, 0.85);
}

.location-icon {
  font-size: 11px;
}

.health-tip {
  margin: 8px 0 0;
  font-size: 12px;
  font-style: italic;
  transition: all 0.3s ease;
}

.health-tip.healthy {
  color: rgba(125, 217, 158, 0.9);
}

.health-tip.warning {
  color: rgba(245, 197, 66, 0.85);
}

.health-tip.alert {
  color: rgba(255, 159, 122, 0.85);
}

/* Organic breathing animation */
@keyframes gentle-pulse {
  0%, 100% { transform: scale(1); opacity: 0.9; }
  50% { transform: scale(1.02); opacity: 1; }
}

.health-circle.healthy {
  animation: gentle-pulse 3s ease-in-out infinite;
}

.page-head {
  padding: 14px 16px;
  display: grid;
  grid-template-columns: auto 1fr auto;
  gap: 12px;
  align-items: center;
}

.page-actions {
  display: flex;
  gap: 8px;
  align-items: center;
}

.btn-icon {
  margin-right: 4px;
  font-size: 14px;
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
  font-size: clamp(22px, 4vw, 32px);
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

.btn.primary {
  background: linear-gradient(135deg, rgba(122, 210, 158, 0.42) 0%, rgba(98, 188, 134, 0.32) 100%);
  border-color: rgba(168, 236, 200, 0.62);
  box-shadow:
    0 4px 14px rgba(82, 183, 136, 0.22),
    inset 0 1px 0 rgba(255, 255, 255, 0.15);
}

.btn.btn-loading {
  opacity: 0.75;
  cursor: wait;
}

.btn.btn-loading:active {
  transform: none;
}

.loading-spinner {
  font-size: 18px;
  animation: spin 0.8s linear infinite;
  display: inline-block;
}

@keyframes spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

.btn.primary:hover {
  background: linear-gradient(135deg, rgba(142, 225, 173, 0.48) 0%, rgba(112, 202, 148, 0.38) 100%);
  box-shadow:
    0 6px 18px rgba(82, 183, 136, 0.32),
    inset 0 1px 0 rgba(255, 255, 255, 0.2);
}

.btn.ghost {
  background: rgba(255, 255, 255, 0.07);
}

.btn.ghost:hover {
  background: rgba(255, 255, 255, 0.14);
}

.btn.plain {
  background: transparent;
}

.summary-card,
.action-card,
.cadence-card,
.location-card,
.history-card,
.missing-card {
  padding: 16px;
}

/* Celebration Overlay */
.celebration-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(45, 90, 63, 0.85);
  backdrop-filter: blur(8px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  cursor: pointer;
}

.celebration-content {
  text-align: center;
  animation: celebration-pop 0.5s cubic-bezier(0.34, 1.56, 0.64, 1);
}

@keyframes celebration-pop {
  from { transform: scale(0.5); opacity: 0; }
  to { transform: scale(1); opacity: 1; }
}

.celebration-icon {
  font-size: 64px;
  display: block;
  margin-bottom: 12px;
  animation: celebration-bounce 0.8s ease-in-out infinite;
}

@keyframes celebration-bounce {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-15px); }
}

.celebration-text {
  font-size: 20px;
  font-weight: 600;
  color: #e8f8ef;
  text-shadow: 0 2px 10px rgba(0, 0, 0, 0.3);
}

.confetti-container {
  position: absolute;
  top: 50%;
  left: 50%;
  width: 200px;
  height: 200px;
  transform: translate(-50%, -50%);
}

.confetti {
  position: absolute;
  font-size: 16px;
  animation: confetti-fall 2s ease-out forwards;
}

@keyframes confetti-fall {
  0% {
    transform: rotate(var(--angle)) translateY(-80px) scale(0);
    opacity: 1;
  }
  100% {
    transform: rotate(var(--angle)) translateY(100px) scale(1);
    opacity: 0;
  }
}

.celebration-enter-active,
.celebration-leave-active {
  transition: opacity 0.3s ease;
}

.celebration-enter-from,
.celebration-leave-to {
  opacity: 0;
}

.species {
  margin: 0;
  font-size: 13px;
  color: #dcfce8;
}

.meta {
  margin: 5px 0 0;
  font-size: 13px;
  color: #dcfce8;
}

.status-row {
  margin-top: 10px;
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.pill {
  font-size: 12px;
  border-radius: 999px;
  border: 1px solid rgba(168, 236, 200, 0.25);
  padding: 6px 14px;
  background: rgba(255, 255, 255, 0.08);
  transition: all 0.2s ease;
  display: inline-flex;
  align-items: center;
  gap: 5px;
}

.pill:hover {
  background: rgba(255, 255, 255, 0.12);
  border-color: rgba(168, 236, 200, 0.4);
  transform: translateY(-1px);
}

.pill:active {
  background: rgba(255, 255, 255, 0.15);
}

.pill-icon {
  font-size: 13px;
}

.pill.ok {
  background: linear-gradient(135deg, rgba(122, 210, 158, 0.32) 0%, rgba(98, 188, 134, 0.22) 100%);
  border-color: rgba(122, 210, 158, 0.55);
  color: #b8f5d0;
  box-shadow: 0 0 12px rgba(125, 217, 158, 0.25);
}

.pill.due {
  background: linear-gradient(135deg, rgba(255, 159, 122, 0.38) 0%, rgba(255, 140, 100, 0.28) 100%);
  border-color: rgba(255, 159, 122, 0.55);
  color: #ffd4c4;
  box-shadow: 0 0 12px rgba(255, 159, 122, 0.25);
  animation: pill-alert-pulse 2s ease-in-out infinite;
}

@keyframes pill-alert-pulse {
  0%, 100% { box-shadow: 0 0 12px rgba(255, 159, 122, 0.25); }
  50% { box-shadow: 0 0 18px rgba(255, 159, 122, 0.4); }
}

.pill.warn {
  background: linear-gradient(135deg, rgba(245, 197, 66, 0.38) 0%, rgba(235, 180, 50, 0.28) 100%);
  border-color: rgba(245, 197, 66, 0.55);
  color: #ffe8a8;
  box-shadow: 0 0 12px rgba(245, 197, 66, 0.25);
}

.section-head {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  align-items: flex-start;
}

.section-head p {
  margin: 4px 0 0;
  font-size: 13px;
  color: #c8f8dc;
}

.action-grid {
  margin-top: 12px;
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
  gap: 12px;
}

.action-grid .btn {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  padding: 14px 16px;
  min-height: 60px;
}

.btn-emoji {
  font-size: 22px;
  line-height: 1;
}

.feedback {
  margin: 12px 0 0;
  font-size: 13px;
  color: rgba(200, 248, 220, 0.95);
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 14px;
  background: rgba(125, 217, 158, 0.1);
  border-radius: 10px;
  animation: feedback-fade-in 0.3s ease-out;
}

@keyframes feedback-fade-in {
  from { opacity: 0; transform: translateY(-5px); }
  to { opacity: 1; transform: translateY(0); }
}

.feedback-icon {
  font-size: 16px;
}

.feedback-success {
  background: rgba(125, 217, 158, 0.15);
  border: 1px solid rgba(125, 217, 158, 0.25);
}

.cadence-grid {
  margin-top: 10px;
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
  gap: 10px;
}

.cadence-grid article {
  border: 1px solid rgba(168, 236, 200, 0.2);
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.06);
  padding: 12px;
  transition: all 0.2s ease;
  position: relative;
  overflow: hidden;
}

.cadence-grid article::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 2px;
  background: linear-gradient(90deg, rgba(125, 217, 158, 0.4) 0%, rgba(98, 188, 134, 0.2) 100%);
}

.cadence-grid article:hover {
  background: rgba(255, 255, 255, 0.1);
  border-color: rgba(168, 236, 200, 0.32);
}

.traits-card {
  padding: 16px;
}

.traits-grid {
  margin-top: 10px;
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
  gap: 10px;
}

.trait-item {
  border: 1px solid rgba(168, 236, 200, 0.2);
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.06);
  padding: 12px;
  transition: all 0.2s ease;
  position: relative;
  overflow: hidden;
}

.trait-item::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 2px;
  background: linear-gradient(90deg, rgba(125, 217, 158, 0.4) 0%, rgba(98, 188, 134, 0.2) 100%);
}

.trait-item:hover {
  background: rgba(255, 255, 255, 0.1);
  border-color: rgba(168, 236, 200, 0.32);
}

.toxicity-badge {
  display: inline-block;
  padding: 2px 10px;
  border-radius: 999px;
}

.toxicity-badge.safe {
  background: rgba(125, 217, 158, 0.2);
  color: #7dd99e;
}

.toxicity-badge.warning {
  background: rgba(245, 197, 66, 0.2);
  color: #f5c542;
}

.toxicity-badge.danger {
  background: rgba(255, 159, 122, 0.2);
  color: #ff9f7a;
}

.toxicity-badge.critical {
  background: rgba(239, 71, 111, 0.25);
  color: #ef476f;
}

.label {
  margin: 0;
  font-size: 12px;
  color: #c8f8dc;
}

strong {
  margin-top: 4px;
  display: block;
  font-size: 16px;
  color: #e8f8ef;
}

article p {
  margin: 4px 0 0;
  font-size: 12px;
  color: rgba(200, 248, 220, 0.82);
}

.location-controls {
  margin-top: 10px;
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: 10px;
  align-items: end;
}

label {
  display: grid;
  gap: 5px;
  font-size: 12px;
  color: rgba(200, 248, 220, 0.9);
}

input,
select {
  border-radius: 10px;
  border: 1px solid rgba(168, 236, 200, 0.3);
  background: rgba(20, 50, 35, 0.4);
  color: #e8f8ef;
  padding: 9px 11px;
  transition: all 0.2s ease;
}

input:focus,
select:focus {
  border-color: rgba(168, 236, 200, 0.52);
  background: rgba(20, 50, 35, 0.5);
  box-shadow: 0 0 0 3px rgba(122, 210, 158, 0.15);
  outline: none;
}

input:focus-visible,
select:focus-visible {
  outline: 2px solid #7dd99e;
  outline-offset: 2px;
}

input::placeholder {
  color: rgba(200, 248, 220, 0.65);
}

.entry-list {
  margin: 10px 0 0;
  padding: 0;
  list-style: none;
  display: grid;
  gap: 8px;
}

.entry-list li {
  border: 1px solid rgba(168, 236, 200, 0.2);
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.06);
  padding: 10px 12px;
  transition: all 0.2s ease;
}

.entry-list li:hover {
  background: rgba(255, 255, 255, 0.1);
  border-color: rgba(168, 236, 200, 0.3);
}

.entry-head {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  font-size: 12px;
  color: rgba(200, 248, 220, 0.8);
}

.entry-list p,
.empty-text {
  margin: 5px 0 0;
  font-size: 13px;
  color: #dcfce8;
}

@media (max-width: 780px) {
  .page-head {
    grid-template-columns: 1fr;
  }
}

/* Toast Notifications */
.flora-toast {
  position: fixed;
  top: 80px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 9999;
  padding: 12px 24px;
  border-radius: 12px;
  font-size: 14px;
  font-weight: 600;
  animation: toastSlideIn 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.4);
  text-align: center;
}

@keyframes toastSlideIn {
  from {
    opacity: 0;
    transform: translateX(-50%) translateY(-20px);
  }
  to {
    opacity: 1;
    transform: translateX(-50%) translateY(0);
  }
}

.toast-success {
  background: linear-gradient(145deg, #52b788 0%, #40916c 100%);
  color: #fff;
  border: 1px solid rgba(125, 217, 158, 0.4);
}

.toast-error {
  background: linear-gradient(145deg, #ef476f 0%, #d62851 100%);
  color: #fff;
  border: 1px solid rgba(239, 71, 111, 0.4);
}

.toast-info {
  background: linear-gradient(145deg, #118ab2 0%, #07689f 100%);
  color: #fff;
  border: 1px solid rgba(17, 138, 178, 0.4);
}
</style>
