<template>
  <section class="flora-home" data-testid="flora-home-page">
    <!-- Toast Notification -->
    <div v-if="toastText" class="flora-toast" :class="`toast-${toastType}`">
      <span>{{ toastText }}</span>
    </div>

    <!-- Newbie Guide Strip (Non-blocking) -->
    <div v-if="showGuide" class="flora-guide-strip">
      <div class="guide-strip-inner">
        <span class="guide-strip-icon">&#127793;</span>
        <div class="guide-strip-content">
          <strong>Flora Sense: Add Plant → Set Watering Schedule → Record Care → Track Growth</strong>
          <small>Current: {{ currentGuideStep }} | Low water=Blue | Low fertilizer=Yellow | Pest=Red</small>
        </div>
        <button class="guide-strip-btn" type="button" @click="dismissGuide">Collapse</button>
      </div>
    </div>

    <!-- Brand header with prominent logo -->
    <header class="brand-header">
      <div aria-hidden="true" class="brand-logo">
        <svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg">
          <!-- Outer leaf ring with warm glow -->
          <circle
            cx="24"
            cy="24"
            fill="none"
            r="22"
            stroke="rgba(125,217,158,0.4)"
            stroke-width="2.5"
          />
          <!-- Warm sun rays -->
          <g class="sun-rays" opacity="0.6">
            <path d="M24 2 L24 6 M24 42 L24 46 M2 24 L6 24 M42 24 L46 24 M8 8 L11 11 M37 37 L40 40 M8 40 L11 37 M37 11 L40 8" stroke="rgba(245,197,66,0.5)" stroke-linecap="round" stroke-width="1.5" />
          </g>
          <!-- Main leaf shape with warmth -->
          <path d="M24 6 C14 14, 8 26, 12 36 C16 44, 32 46, 38 38 C44 30, 42 18, 34 12 C30 8, 26 4, 24 6Z" fill="rgba(125,217,158,0.35)" stroke="rgba(125,217,158,0.75)" stroke-width="1.5" />
          <!-- Leaf vein with gradient -->
          <path d="M24 10 L24 40" stroke="rgba(125,217,158,0.6)" stroke-linecap="round" stroke-width="1.8" />
          <path
            d="M24 18 C18 20, 14 24, 13 28"
            fill="none"
            stroke="rgba(125,217,158,0.5)"
            stroke-linecap="round"
            stroke-width="1.2"
          />
          <path
            d="M24 26 C30 28, 34 32, 35 36"
            fill="none"
            stroke="rgba(125,217,158,0.5)"
            stroke-linecap="round"
            stroke-width="1.2"
          />
          <!-- Center droplet with heart -->
          <circle cx="24" cy="24" fill="rgba(168,236,200,0.7)" r="3" />
          <path d="M24 22 C22 20, 20 21, 21 23 C22 25, 24 26, 24 26 C24 26, 26 25, 27 23 C28 21, 26 20, 24 22Z" fill="rgba(255,159,122,0.6)" />
        </svg>
      </div>
      <div class="brand-title">
        <h1 class="app-name">Flora Sense</h1>
        <p class="app-tagline">Every plant deserves gentle care</p>
      </div>
      <!-- Decorative roots -->
      <div aria-hidden="true" class="brand-root-accent">
        <svg viewBox="0 0 50 60" xmlns="http://www.w3.org/2000/svg">
          <path d="M25 5 C20 15, 12 25, 8 40 C5 50, 15 55, 25 55 C35 55, 45 50, 42 40 C38 25, 30 15, 25 5Z" fill="rgba(125,217,158,0.15)" stroke="rgba(125,217,158,0.3)" stroke-width="1" />
          <path
            d="M25 15 L25 50 M20 25 C15 28, 10 32, 8 38 M30 30 C35 33, 38 38, 40 45 M18 35 C14 38, 12 42, 10 48 M32 40 C36 43, 38 46, 42 52"
            fill="none"
            stroke="rgba(125,217,158,0.25)"
            stroke-linecap="round"
            stroke-width="1.2"
          />
        </svg>
      </div>
    </header>

    <!-- Warm greeting banner -->
    <div v-if="store.sortedPlants.length > 0" class="greeting-banner">
      <span class="greeting-icon">🌱</span>
      <span class="greeting-text">{{ greetingMessage }}</span>
    </div>

    <!-- Status summary bar -->
    <div class="status-bar">
      <div class="status-item">
        <span class="status-icon">🌿</span>
        <span class="status-num">{{ store.sortedPlants.length }}</span>
        <span class="status-label">Plants</span>
      </div>
      <div class="status-divider" />
      <div class="status-item" :class="{ alert: store.needWaterCount > 0 }">
        <span class="status-icon">💧</span>
        <span class="status-num">{{ store.needWaterCount }}</span>
        <span class="status-label">To Water</span>
      </div>
      <div class="status-divider" />
      <div class="status-item" :class="{ warn: store.needFertilizeCount > 0 }">
        <span class="status-icon">🌱</span>
        <span class="status-num">{{ store.needFertilizeCount }}</span>
        <span class="status-label">To Fertilize</span>
      </div>
      <div class="status-divider" />
      <div class="status-item">
        <span class="status-icon">☀️</span>
        <span class="status-num">{{ store.luxStatus }}</span>
        <span class="status-label">Light</span>
      </div>
    </div>

    <header class="card page-head">
      <div>
        <p class="eyebrow">{{ todayLabel }}</p>
        <h2 class="page-title">{{ healthSummaryTitle }}</h2>
        <p class="subtitle">{{ healthSummarySubtitle }}</p>
      </div>
      <div class="head-actions">
        <button class="btn primary" type="button" @click="goAddPlant">
          <span class="btn-icon">➕</span>
          Add Plant
        </button>
        <button class="btn ghost" type="button" @click="goHistory">History</button>
      </div>
    </header>

    <section class="card today-reminders">
      <div class="section-head">
        <div>
          <h2>Today's Reminders</h2>
          <p>Upcoming tasks and risk alerts appear here.</p>
        </div>
        <button class="btn plain" type="button" @click="toggleAddPanel">
          {{ addPlantOpen ? 'Collapse' : 'Add Plant' }}
        </button>
      </div>

      <ul v-if="urgentReminders.length > 0" class="reminder-list">
        <li
          v-for="item in urgentReminders"
          :key="item.id"
          class="reminder-item"
          :class="`sev-${item.severity}`"
        >
          <div>
            <p class="reminder-title">{{ item.message }}</p>
            <p class="reminder-meta">{{ plantLocation(item.plantId) }}</p>
          </div>
          <button
            class="btn primary"
            :data-testid="`flora-reminder-open-${item.plantId}`"
            type="button"
            @click="openPlant(item.plantId)"
          >
            View
          </button>
        </li>
      </ul>
      <p v-else class="empty-state">
        <span aria-hidden="true" class="empty-illustration">
          <svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
            <!-- Flower pot base -->
            <path d="M30 70 L33 88 H67 L70 70 Z" fill="rgba(125,217,158,0.25)" stroke="rgba(125,217,158,0.4)" stroke-width="1.5" />
            <ellipse
              cx="50"
              cy="70"
              fill="rgba(125,217,158,0.3)"
              rx="20"
              ry="5"
            />
            <!-- Soil -->
            <ellipse
              cx="50"
              cy="71"
              fill="rgba(82,140,100,0.35)"
              rx="16"
              ry="4"
            />
            <!-- Main stem -->
            <path d="M50 68 L50 38" stroke="rgba(125,217,158,0.7)" stroke-linecap="round" stroke-width="3" />
            <!-- Left large leaf -->
            <path d="M50 52 C38 50, 28 42, 32 32 C38 24, 52 34, 50 52Z" fill="rgba(162,231,184,0.4)" stroke="rgba(162,231,184,0.55)" stroke-width="1.5" />
            <!-- Right large leaf -->
            <path d="M50 42 C62 40, 72 32, 68 22 C62 14, 48 24, 50 42Z" fill="rgba(125,217,158,0.35)" stroke="rgba(125,217,158,0.5)" stroke-width="1.5" />
            <!-- Top small leaf -->
            <path d="M50 38 C44 32, 40 24, 46 18 C52 12, 58 18, 54 26 C52 30, 50 34, 50 38Z" fill="rgba(168,236,200,0.45)" stroke="rgba(168,236,200,0.6)" stroke-width="1.2" />
            <!-- Sunlight halo -->
            <circle
              cx="75"
              cy="22"
              fill="rgba(245,197,66,0.12)"
              r="10"
              stroke="rgba(245,197,66,0.25)"
              stroke-width="1.2"
            />
            <path d="M75 8 L75 14 M75 30 L75 36 M63 22 L69 22 M81 22 L87 22 M66 11 L70 15 M80 25 L84 29 M66 33 L70 29 M80 19 L84 15" stroke="rgba(245,197,66,0.3)" stroke-linecap="round" stroke-width="1.2" />
            <!-- Ground light spot -->
            <ellipse
              cx="25"
              cy="85"
              fill="rgba(245,197,66,0.08)"
              rx="8"
              ry="3"
            />
            <ellipse
              cx="78"
              cy="82"
              fill="rgba(245,197,66,0.06)"
              rx="6"
              ry="2"
            />
          </svg>
        </span>
        <span class="empty-message">
          <strong>Great job!</strong> All plants are doing well, no urgent care needed today.
        </span>
      </p>

      <section v-if="addPlantOpen" class="add-plant">
        <div class="section-head compact">
          <h3>Add Plant</h3>
          <button class="btn plain" type="button" @click="addPlantOpen = false">Close</button>
        </div>

        <div class="form-grid">
          <label>
            Name
            <input
              v-model="plantDraft.name"
              data-testid="flora-add-plant-name"
              placeholder="e.g.: Peace Lily"
              type="text"
            >
          </label>
          <label>
            Scientific Name
            <input
              v-model="plantDraft.species"
              data-testid="flora-add-plant-species"
              placeholder="Spathiphyllum"
              type="text"
            >
          </label>
          <label>
            Location
            <select v-model="plantDraft.location" data-testid="flora-add-plant-location">
              <option v-for="location in store.locations" :key="location" :value="location">{{ location }}</option>
            </select>
          </label>
          <label>
            Custom Location
            <input
              v-model="customLocation"
              data-testid="flora-add-plant-custom-location"
              placeholder="e.g.: Living room corner"
              type="text"
            >
          </label>
          <label>
            Light Needs
            <select v-model="plantDraft.lightNeed">
              <option value="Low Light">Low Light</option>
              <option value="Indirect">Indirect</option>
              <option value="Bright">Bright</option>
              <option value="Full Sun">Full Sun</option>
            </select>
          </label>
          <label>
            Watering Cycle (days)
            <input v-model.number="plantDraft.waterCycleDays" max="20" min="2" type="number">
          </label>
        </div>

        <div class="form-actions">
          <button class="btn" type="button" @click="addPlantOpen = false">Cancel</button>
          <button class="btn primary" data-testid="flora-save-plant" type="button" @click="savePlant">Save Plant</button>
        </div>
      </section>
    </section>

    <section class="card plant-list">
      <div class="section-head">
        <div>
          <h2>Plant List</h2>
          <p>View care schedules, risk status, and locations for each plant.</p>
        </div>
        <span class="muted">{{ store.sortedPlants.length }} plants total</span>
      </div>

      <article
        v-for="plant in store.sortedPlants"
        :key="plant.id"
        class="plant-card"
        :class="healthClass(plant.healthScore)"
        :data-testid="`flora-home-plant-${plant.id}`"
      >
        <!-- Health status indicator bar with gradient -->
        <div class="health-bar" :class="healthClass(plant.healthScore)">
          <div class="health-bar-fill" :style="{ width: healthPercent(plant.healthScore) + '%' }" />
          <div class="health-bar-glow" />
        </div>

        <!-- Decorative corner leaves -->
        <div aria-hidden="true" class="card-decor-leaf card-decor-leaf--tl">
          <svg viewBox="0 0 30 30"><path d="M5 25 Q15 15, 25 5 Q20 15, 15 20 Q10 25, 5 25Z" fill="rgba(125,217,158,0.08)" /></svg>
        </div>
        <div aria-hidden="true" class="card-decor-leaf card-decor-leaf--br">
          <svg viewBox="0 0 30 30"><path d="M25 5 Q15 15, 5 25 Q10 15, 15 10 Q20 5, 25 5Z" fill="rgba(125,217,158,0.06)" /></svg>
        </div>

        <div class="plant-card-main">
          <!-- Large health indicator with plant icon -->
          <div class="health-badge" :class="healthClass(plant.healthScore)" :title="`Health ${Math.round(plant.healthScore)}`">
            <span class="health-badge-icon">{{ healthIcon(plant.healthScore) }}</span>
            <span class="health-badge-num">{{ Math.round(plant.healthScore) }}</span>
            <span class="health-badge-label">{{ healthLabel(plant.healthScore) }}</span>
          </div>

          <div class="plant-info">
            <div class="plant-header">
              <h3 class="plant-name">{{ plant.name }}</h3>
              <span v-if="plant.pinned" class="pin-badge" title="Priority">⭐</span>
              <span class="plant-stage-badge" :title="growthStage(plant.healthScore)">{{ growthStageEmoji(plant.healthScore) }}</span>
            </div>
            <p class="plant-species">{{ plant.species }}</p>
            <div class="plant-location">
              <svg class="location-icon" fill="none" viewBox="0 0 16 16">
                <path d="M8 1 C5 1, 2.5 3.5, 2.5 6.5 C2.5 10 8 14 8 14 C8 14, 13.5 10, 13.5 6.5 C13.5 3.5, 11 1, 8 1Z" fill="none" stroke="currentColor" stroke-width="1.2" />
                <circle cx="8" cy="6" fill="currentColor" r="1.5" />
              </svg>
              <span>{{ plant.location }}</span>
            </div>
            <!-- Health encouragement message -->
            <p class="plant-encouragement" :class="healthClass(plant.healthScore)">
              {{ healthMessage(plant.healthScore) }}
            </p>
          </div>

          <!-- Status pills with icons -->
          <div class="status-pills">
            <div class="status-pill" :class="riskClass(plant.waterState)">
              <span class="pill-icon">💧</span>
              <span class="pill-text">{{ relativeDay(plant.waterRemaining) }}</span>
              <span class="pill-sublabel">{{ waterLabel(plant.waterState) }}</span>
            </div>
            <div class="status-pill" :class="riskClass(plant.fertilizerState)">
              <span class="pill-icon">🌱</span>
              <span class="pill-text">{{ relativeDay(plant.fertilizerRemaining) }}</span>
              <span class="pill-sublabel">{{ fertilizeLabel(plant.fertilizerState) }}</span>
            </div>
          </div>

          <button
            class="btn action-btn"
            :data-testid="`flora-open-plant-${plant.id}`"
            type="button"
            @click="openPlant(plant.id)"
          >
            <span class="btn-icon">🌿</span>
            Details
          </button>
        </div>

        <!-- Risk indicators row with animated dots -->
        <div class="risk-indicators">
          <span class="risk-tag" :class="riskClass(plant.waterState)">
            <span class="risk-dot" :class="riskClass(plant.waterState)" />
            Water {{ careLabel(plant.waterState) }}
          </span>
          <span class="risk-tag" :class="riskClass(plant.fertilizerState)">
            <span class="risk-dot" :class="riskClass(plant.fertilizerState)" />
            Fertilize {{ careLabel(plant.fertilizerState) }}
          </span>
          <span class="risk-tag" :class="riskClass(plant.lightState)">
            <span class="risk-dot" :class="riskClass(plant.lightState)" />
            Light {{ lightLabel(plant.lightState) }}
          </span>
        </div>
      </article>
    </section>

    <section class="card resume-card">
      <div>
        <h2>Recently Recorded</h2>
        <p v-if="latestEntry">
          {{ formatAt(latestEntry.at) }} · {{ plantName(latestEntry.plantId) }} · {{ actionLabel(latestEntry.action) }}
        </p>
        <p v-else class="empty-text-small">No care records yet. Go record your first care!</p>
      </div>
      <div class="head-actions">
        <button
          class="btn ghost"
          :disabled="!latestEntry"
          type="button"
          @click="latestEntry && openPlant(latestEntry.plantId)"
        >
          Go to Plant
        </button>
        <button class="btn" type="button" @click="goHistory">Open History</button>
      </div>
    </section>

    <section class="card features-grid">
      <h2>More Features</h2>
      <div class="features-row">
        <button class="feature-btn" type="button" @click="router.push('/apps/flora-sense/identify')">
          <span class="feature-icon">📸</span>
          <strong>Plant ID</strong>
          <small>Photo recognition</small>
        </button>
        <button class="feature-btn" type="button" @click="router.push('/apps/flora-sense/reminders')">
          <span class="feature-icon">💧</span>
          <strong>Watering Reminder</strong>
          <small>{{ store.needWaterCount }} pending</small>
        </button>
        <button class="feature-btn" type="button" @click="router.push('/apps/flora-sense/pest-diagnosis')">
          <span class="feature-icon">🔬</span>
          <strong>Pest Diagnosis</strong>
          <small>AI detection</small>
        </button>
        <button class="feature-btn" type="button" @click="router.push('/apps/flora-sense/plant-community')">
          <span class="feature-icon">👥</span>
          <strong>Plant Community</strong>
          <small>Share experiences</small>
        </button>
        <button class="feature-btn" type="button" @click="router.push('/apps/flora-sense/care-calendar')">
          <span class="feature-icon">📅</span>
          <strong>Care Calendar</strong>
          <small>Monthly plan</small>
        </button>
      </div>
    </section>

    <FloraBottomNav />
  </section>
</template>

<script setup>
  import { computed, onMounted, reactive, ref } from 'vue'
  import FloraBottomNav from '@/apps/flora-sense/components/FloraBottomNav.vue'
  import { useFloraSenseStore } from '@/apps/flora-sense/stores/floraSense'

  const router = useRouter()
  const store = useFloraSenseStore()

  const addPlantOpen = ref(false)
  const toastText = ref('')
  const toastType = ref('success')
  const showGuide = ref(false)
  let toastTimer = null

  const currentGuideStep = computed(() => {
    if (store.sortedPlants.length === 0) return 'Add Plant'
    return 'View Care Status'
  })

  function showToast (message, type = 'success', duration = 2500) {
    if (toastTimer) clearTimeout(toastTimer)
    toastText.value = message
    toastType.value = type
    toastTimer = setTimeout(() => {
      toastText.value = ''
    }, duration)
  }

  const customLocation = ref('')

  const plantDraft = reactive({
    name: '',
    species: '',
    location: '',
    lightNeed: 'Indirect',
    waterCycleDays: 6,
    fertilizeCycleDays: 24,
    photoTone: 'emerald',
  })

  const urgentReminders = computed(() => (store.activeReminders || []).slice(0, 5))
  const latestEntry = computed(() => store.journalEntries[0] || null)

  const healthSummaryTitle = computed(() => {
    const plants = store.sortedPlants
    if (plants.length === 0) return 'Add your first plant'
    const healthy = plants.filter(p => p.healthScore >= 70).length
    if (healthy === plants.length) return 'All plants are healthy'
    return `${healthy}/${plants.length} plants healthy`
  })

  const healthSummarySubtitle = computed(() => {
    const plants = store.sortedPlants
    if (plants.length === 0) return 'Start your plant care journey'
    const risky = store.riskyPlantCount
    if (risky === 0) return 'Keep up the great care routine'
    return `${risky} plants need attention`
  })

  const todayLabel = computed(() => {
    const now = new Date()
    const week = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
    return `${now.getMonth() + 1}/${now.getDate()} ${week[now.getDay()]}`
  })

  const greetingMessage = computed(() => {
    const hour = new Date().getHours()
    const plantCount = store.sortedPlants.length
    const needWater = store.needWaterCount
    const needFertilize = store.needFertilizeCount

    // Plant-specific messages take priority when relevant
    if (plantCount === 0) return 'Add your first plant'
    if (needWater > 0 && needFertilize > 0) return `${needWater} plants need water, ${needFertilize} need fertilizer, hang in there!`
    if (needWater > 0) return `${needWater} plants are waiting for water`
    if (needFertilize > 0) return `${needFertilize} plants need fertilizer care`

    // Time-of-day greetings as fallback
    if (hour < 6) return 'It\'s late, plants are sleeping'
    if (hour < 9) return 'Good morning! The sun is gentle today'
    if (hour < 12) return 'Good morning! Check on your plants'
    if (hour < 14) return 'Good afternoon! Don\'t forget your plant friends'
    if (hour < 18) return 'Good afternoon! Plants are waiting for your care'
    if (hour < 21) return 'Evening time, water your plants'
    return 'Good evening! Plants look forward to tomorrow'
  })

  onMounted(async () => {
    await store.bootstrap()
    store.markGreenhouseViewed()
    if (!plantDraft.location) {
      plantDraft.location = store.locations[0] || ''
    }
    // Show guide for new users
    if (store.sortedPlants.length === 0) {
      showGuide.value = true
    }
  })

  function dismissGuide () {
    showGuide.value = false
  }

  function toggleAddPanel () {
    addPlantOpen.value = !addPlantOpen.value
    if (addPlantOpen.value && !plantDraft.location) {
      plantDraft.location = store.locations[0] || ''
    }
  }

  function savePlant () {
    // Validate required fields
    const name = plantDraft.name?.trim()
    const species = plantDraft.species?.trim()

    if (!name) {
      showToast('Please enter plant name', 'error')
      return
    }

    if (!species) {
      showToast('Please enter scientific name', 'error')
      return
    }

    const custom = customLocation.value.trim()
    if (custom) {
      store.addLocation(custom)
      plantDraft.location = custom
      customLocation.value = ''
    }

    const created = store.addPlant({
      ...plantDraft,
      name,
      species,
      location: plantDraft.location || store.locations[0] || 'Unassigned',
    })
    if (!created) {
      showToast('Failed to add, please retry', 'error')
      return
    }

    // Reset form
    plantDraft.name = ''
    plantDraft.species = ''
    plantDraft.location = store.locations[0] || created.location
    plantDraft.lightNeed = 'Indirect'
    plantDraft.waterCycleDays = 6
    plantDraft.fertilizeCycleDays = 24
    addPlantOpen.value = false
    showToast(`${created.name} added successfully`, 'success')
    openPlant(created.id)
  }

  function openPlant (plantId) {
    if (!store.openPlant(plantId)) return
    router.push(`/apps/flora-sense/plant/${encodeURIComponent(plantId)}`)
  }

  function goRecord () {
    const targetId = store.selectedPlantId || store.sortedPlants[0]?.id
    if (targetId) {
      store.openPlant(targetId)
      router.push(`/apps/flora-sense/meter?plantId=${encodeURIComponent(targetId)}`)
      return
    }
    router.push('/apps/flora-sense/meter')
  }

  function goHistory () {
    router.push('/apps/flora-sense/journal')
  }

  function goAddPlant () {
    router.push('/apps/flora-sense/add-plant')
  }

  function relativeDay (days) {
    const value = Number(days || 0)
    if (value <= 0) return 'Today'
    if (value === 1) return 'Tomorrow'
    return `${value} days`
  }

  function careLabel (state) {
    const map = {
      optimal: 'OK',
      overdue: 'Low',
      overcare: 'High',
    }
    return map[state] || 'OK'
  }

  function lightLabel (state) {
    const map = {
      optimal: 'OK',
      low: 'Low',
      high: 'High',
    }
    return map[state] || 'OK'
  }

  function waterLabel (state) {
    const map = {
      optimal: 'Sufficient',
      overdue: 'Needed',
      overcare: 'Excess',
    }
    return map[state] || 'Sufficient'
  }

  function fertilizeLabel (state) {
    const map = {
      optimal: 'Sufficient',
      overdue: 'Needed',
      overcare: 'Excess',
    }
    return map[state] || 'Sufficient'
  }

  function healthIcon (score) {
    const value = Number(score || 0)
    if (value >= 80) return '🌟'
    if (value >= 60) return '💚'
    return '🌱'
  }

  function healthLabel (score) {
    const value = Number(score || 0)
    if (value >= 80) return 'Healthy'
    if (value >= 60) return 'Fair'
    return 'Needs Attention'
  }

  function healthMessage (score) {
    const value = Number(score || 0)
    if (value >= 90) return 'Amazing! Plant is in excellent condition'
    if (value >= 80) return 'Plant is doing great, keep it up'
    if (value >= 70) return 'Doing well, could be even better'
    if (value >= 60) return 'Needs a bit more care'
    if (value >= 50) return 'Plant needs your help'
    return 'Come check on this plant'
  }

  function growthStage (score) {
    const value = Number(score || 0)
    if (value >= 90) return 'Mature'
    if (value >= 70) return 'Growing'
    if (value >= 50) return 'Seedling'
    return 'New'
  }

  function growthStageEmoji (score) {
    const value = Number(score || 0)
    if (value >= 90) return '🌳'
    if (value >= 70) return '🌿'
    if (value >= 50) return '🌱'
    return '🌰'
  }

  function riskClass (state) {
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

  function plantName (plantId) {
    return store.sortedPlants.find(item => item.id === plantId)?.name || 'Plant'
  }

  function plantLocation (plantId) {
    return store.sortedPlants.find(item => item.id === plantId)?.location || 'Unassigned'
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
/* ===== Base Layout ===== */
.flora-home {
  min-height: calc(100vh - 24px);
  padding: 18px;
  padding-bottom: calc(70px + env(safe-area-inset-bottom, 0px));
  color: #1a3d2a;
  font-family: 'Avenir Next', 'Segoe UI', 'PingFang SC', sans-serif;
  background:
    radial-gradient(ellipse 80% 40% at 20% 5%, rgba(125, 217, 158, 0.2) 0%, transparent 50%),
    radial-gradient(ellipse 60% 40% at 80% 10%, rgba(168, 236, 200, 0.15) 0%, transparent 45%),
    #f8faf6;
  display: grid;
  gap: 14px;
  position: relative;
  overflow: hidden;
}

/* Background decorative elements */
.flora-home::before {
  content: '';
  position: absolute;
  top: -30px;
  right: -20px;
  width: 280px;
  height: 280px;
  background: radial-gradient(ellipse at center, rgba(82, 199, 136, 0.12) 0%, transparent 70%);
  border-radius: 50% 20% 50% 20%;
  transform: rotate(-15deg);
  pointer-events: none;
}

.flora-home::after {
  content: '';
  position: absolute;
  bottom: 5%;
  left: -50px;
  width: 200px;
  height: 200px;
  background: radial-gradient(ellipse at center, rgba(162, 231, 184, 0.08) 0%, transparent 70%);
  border-radius: 30% 60% 40% 50%;
  transform: rotate(25deg);
  pointer-events: none;
}

/* ===== Brand Header ===== */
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
  width: 52px;
  height: 52px;
  flex-shrink: 0;
  animation: gentle-float 4s ease-in-out infinite;
  filter: drop-shadow(0 0 8px rgba(82, 183, 136, 0.25));
}

.brand-logo svg {
  width: 100%;
  height: 100%;
}

.brand-logo .sun-rays {
  animation: sun-rotate 20s linear infinite;
  transform-origin: 24px 24px;
}

@keyframes sun-rotate {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

.brand-title {
  flex: 1;
}

.app-name {
  margin: 0;
  font-size: 22px;
  font-weight: 700;
  letter-spacing: -0.02em;
  background: linear-gradient(135deg, #2d6a4f 0%, #40916c 50%, #52b788 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.app-tagline {
  margin: 3px 0 0;
  font-size: 12px;
  color: rgba(45, 106, 79, 0.75);
  letter-spacing: 0.08em;
}

.brand-leaf-accent {
  width: 40px;
  height: 52px;
  opacity: 0.6;
  animation: gentle-sway 5s ease-in-out infinite;
}

.brand-leaf-accent svg {
  width: 100%;
  height: 100%;
}

.brand-root-accent {
  width: 36px;
  height: 48px;
  opacity: 0.5;
  animation: root-pulse 6s ease-in-out infinite;
}

.brand-root-accent svg {
  width: 100%;
  height: 100%;
}

@keyframes root-pulse {
  0%, 100% { opacity: 0.4; transform: scale(1); }
  50% { opacity: 0.6; transform: scale(1.05); }
}

/* ===== Greeting Banner ===== */
.greeting-banner {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 16px;
  background: linear-gradient(135deg, rgba(232,168,124,0.2) 0%, rgba(245,197,66,0.15) 100%);
  border-radius: 12px;
  border: 1px solid rgba(232,168,124,0.35);
  animation: greeting-fade-in 0.6s ease-out;
}

@keyframes greeting-fade-in {
  from { opacity: 0; transform: translateY(-10px); }
  to { opacity: 1; transform: translateY(0); }
}

.greeting-icon {
  font-size: 18px;
  animation: gentle-bounce 2s ease-in-out infinite;
}

@keyframes gentle-bounce {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-3px); }
}

.greeting-text {
  font-size: 13px;
  color: #1a3d2a;
  font-weight: 500;
}

/* ===== Status Bar ===== */
.status-bar {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0;
  padding: 14px 16px;
  background: #ffffff;
  border-radius: 14px;
  border: 1px solid rgba(232, 168, 124, 0.25);
  box-shadow: 0 2px 12px rgba(45, 106, 79, 0.08), 0 1px 3px rgba(45, 106, 79, 0.05);
}

.status-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 3px;
  padding: 0 16px;
  transition: transform 0.2s ease;
}

.status-item:hover {
  transform: scale(1.05);
}

.status-icon {
  font-size: 16px;
  margin-bottom: 2px;
}

.status-item.alert .status-icon {
  animation: pulse-icon 1.5s ease-in-out infinite;
}

.status-item.warn .status-icon {
  animation: pulse-icon 2s ease-in-out infinite;
}

@keyframes pulse-icon {
  0%, 100% { transform: scale(1); }
  50% { transform: scale(1.15); }
}

.status-item.alert .status-num {
  color: #e85d3b;
}

.status-item.warn .status-num {
  color: #d4a017;
}

.status-num {
  font-size: 24px;
  font-weight: 700;
  color: #1a3d2a;
}

.status-label {
  font-size: 11px;
  color: rgba(45, 106, 79, 0.7);
  letter-spacing: 0.05em;
}

.status-divider {
  width: 1px;
  height: 40px;
  background: linear-gradient(180deg, transparent 0%, rgba(232, 168, 124, 0.3) 50%, transparent 100%);
}

/* ===== Card Base ===== */
.card {
  border: 1px solid rgba(122, 210, 158, 0.25);
  border-radius: 20px;
  background: #ffffff;
  box-shadow:
    0 2px 8px rgba(30, 70, 45, 0.08),
    0 8px 24px rgba(30, 70, 45, 0.06);
  position: relative;
  overflow: hidden;
  transition: transform 0.25s ease, box-shadow 0.25s ease;
}

.card::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 1px;
  background: linear-gradient(90deg, transparent 0%, rgba(122, 210, 158, 0.4) 50%, transparent 100%);
}

.card:hover {
  transform: translateY(-2px);
  box-shadow:
    0 6px 20px rgba(30, 70, 45, 0.12),
    0 16px 40px rgba(30, 70, 45, 0.08);
}

/* ===== Page Header ===== */
.page-head {
  padding: 14px 16px;
  display: flex;
  justify-content: space-between;
  gap: 12px;
  align-items: flex-start;
}

.page-head::after {
  display: none;
}

.eyebrow {
  margin: 0;
  font-size: 11px;
  letter-spacing: 0.14em;
  color: rgba(45, 106, 79, 0.65);
  text-transform: uppercase;
}

.page-title {
  margin: 4px 0 0;
  font-size: clamp(18px, 3.5vw, 26px);
  font-weight: 600;
  letter-spacing: -0.02em;
  color: #1a3d2a;
}

.subtitle {
  margin: 4px 0 0;
  font-size: 13px;
  color: rgba(45, 106, 79, 0.7);
}

.head-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.btn-icon {
  margin-right: 4px;
  font-size: 14px;
}

/* ===== Buttons ===== */
.btn {
  border: 1px solid rgba(82, 183, 136, 0.45);
  background: #ffffff;
  color: #2d6a4f;
  border-radius: 999px;
  padding: 8px 16px;
  cursor: pointer;
  font-size: 12px;
  font-weight: 500;
  transition: all 0.22s ease;
  box-shadow: 0 2px 6px rgba(30, 70, 45, 0.1);
  min-height: 44px;
  min-width: 44px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.btn:focus-visible {
  outline: 2px solid #52b788;
  outline-offset: 2px;
  box-shadow: 0 0 0 4px rgba(82, 183, 136, 0.2);
}

.btn:hover {
  background: #f0faf2;
  border-color: rgba(82, 183, 136, 0.6);
  transform: translateY(-1px);
  box-shadow: 0 4px 12px rgba(30, 70, 45, 0.15);
}

.btn:active {
  transform: translateY(0);
  background: #e8f5e9;
}

.btn:disabled {
  opacity: 0.4;
  cursor: default;
  transform: none;
}

.btn.primary {
  background: linear-gradient(135deg, #40916c 0%, #2d6a4f 100%);
  border-color: #2d6a4f;
  color: #ffffff;
  box-shadow:
    0 4px 12px rgba(45, 106, 79, 0.3),
    inset 0 1px 0 rgba(255, 255, 255, 0.15);
}

.btn.primary:hover {
  background: linear-gradient(135deg, #52b788 0%, #40916c 100%);
  box-shadow:
    0 6px 18px rgba(45, 106, 79, 0.35),
    inset 0 1px 0 rgba(255, 255, 255, 0.2);
}

.btn.ghost {
  background: rgba(240, 250, 242, 0.8);
}

.btn.ghost:hover {
  background: #e8f5e9;
}

.btn.plain {
  background: transparent;
  color: #40916c;
}

/* ===== Section Headers ===== */
.today-reminders,
.plant-list,
.resume-card {
  padding: 14px;
}

.section-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 10px;
}

.section-head.compact {
  align-items: center;
}

h2 {
  margin: 0;
  font-size: 18px;
  font-weight: 600;
}

h3 {
  margin: 0;
  font-size: 16px;
}

.section-head p,
.muted {
  margin: 4px 0 0;
  font-size: 12px;
  color: rgba(45, 106, 79, 0.65);
}

/* ===== Reminder List ===== */
.reminder-list {
  margin: 12px 0 0;
  padding: 0;
  list-style: none;
  display: grid;
  gap: 10px;
}

.reminder-item {
  border: 1px solid rgba(82, 183, 136, 0.25);
  border-radius: 14px;
  padding: 12px;
  display: flex;
  justify-content: space-between;
  gap: 10px;
  align-items: center;
  background: #f8fdf9;
  transition: all 0.2s ease;
}

.reminder-item:hover {
  background: #f0faf2;
  border-color: rgba(82, 183, 136, 0.4);
  transform: translateX(4px);
}

.reminder-item.sev-warning {
  border-color: rgba(212, 160, 23, 0.4);
  background: rgba(212, 160, 23, 0.06);
}

.reminder-item.sev-due {
  border-color: rgba(232, 93, 59, 0.35);
  background: rgba(232, 93, 59, 0.05);
}

.reminder-title {
  margin: 0;
  font-size: 13px;
  color: #1a3d2a;
}

.reminder-meta {
  margin: 4px 0 0;
  font-size: 12px;
  color: rgba(45, 106, 79, 0.65);
}

/* ===== Empty State ===== */
.empty-state {
  margin: 10px 0 0;
  font-size: 13px;
  color: rgba(45, 106, 79, 0.8);
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 18px;
  background: #f8fdf9;
  border-radius: 16px;
  border: 1px dashed rgba(82, 183, 136, 0.35);
  transition: all 0.3s ease;
}

.empty-state:hover {
  background: #f0faf2;
  border-color: rgba(82, 183, 136, 0.5);
}

.empty-illustration {
  width: 76px;
  height: 76px;
  flex-shrink: 0;
  animation: soft-pulse 3s ease-in-out infinite;
  filter: drop-shadow(0 0 6px rgba(125, 217, 158, 0.2));
}

.empty-message {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.empty-message strong {
  color: #2d6a4f;
  font-size: 16px;
  font-weight: 600;
}

.empty-message span {
  font-size: 12px;
  color: rgba(45, 106, 79, 0.65);
}

.empty-illustration svg {
  width: 100%;
  height: 100%;
}

/* ===== Add Plant Form ===== */
.add-plant {
  margin-top: 12px;
  border-top: 1px solid rgba(168, 236, 200, 0.2);
  padding-top: 12px;
  display: grid;
  gap: 10px;
}

.form-grid {
  display: grid;
  gap: 10px;
  grid-template-columns: repeat(auto-fit, minmax(170px, 1fr));
}

label {
  font-size: 12px;
  color: rgba(45, 106, 79, 0.85);
  display: grid;
  gap: 5px;
}

input,
select,
textarea {
  border-radius: 10px;
  border: 1px solid rgba(82, 183, 136, 0.35);
  background: #ffffff;
  color: #1a3d2a;
  padding: 10px 12px;
  outline: none;
  transition: all 0.2s ease;
  font-size: 13px;
}

input:focus,
select:focus,
textarea:focus {
  border-color: rgba(82, 183, 136, 0.55);
  background: #ffffff;
  box-shadow: 0 0 0 3px rgba(82, 183, 136, 0.15);
}

input:focus-visible,
select:focus-visible,
textarea:focus-visible {
  outline: 2px solid #52b788;
  outline-offset: 2px;
}

input::placeholder,
textarea::placeholder {
  color: rgba(45, 106, 79, 0.45);
}

.form-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
}

/* ===== Plant List ===== */
.plant-list {
  display: grid;
  gap: 12px;
}

/* ===== Plant Card ===== */
.plant-card {
  border: 1px solid rgba(82, 183, 136, 0.25);
  border-radius: 18px;
  background: #ffffff;
  overflow: hidden;
  transition: all 0.3s ease;
  position: relative;
}

.plant-card:hover {
  background: #ffffff;
  border-color: rgba(82, 183, 136, 0.45);
  transform: translateY(-3px);
  box-shadow: 0 8px 24px rgba(30, 70, 45, 0.12);
}

.plant-card.healthy:hover {
  box-shadow: 0 8px 24px rgba(82, 183, 136, 0.15);
}

.plant-card.warning:hover {
  box-shadow: 0 8px 24px rgba(212, 160, 23, 0.15);
}

.plant-card.alert:hover {
  box-shadow: 0 8px 24px rgba(232, 93, 59, 0.12);
}

/* Decorative corner leaves */
.card-decor-leaf {
  position: absolute;
  width: 40px;
  height: 40px;
  pointer-events: none;
  opacity: 0.5;
  transition: opacity 0.3s ease;
}

.plant-card:hover .card-decor-leaf {
  opacity: 0.8;
}

.card-decor-leaf--tl {
  top: 0;
  left: 0;
  animation: leaf-float-tl 4s ease-in-out infinite;
}

.card-decor-leaf--br {
  bottom: 0;
  right: 0;
  animation: leaf-float-br 4s ease-in-out infinite reverse;
}

@keyframes leaf-float-tl {
  0%, 100% { transform: translate(0, 0) rotate(0deg); }
  50% { transform: translate(2px, 2px) rotate(3deg); }
}

@keyframes leaf-float-br {
  0%, 100% { transform: translate(0, 0) rotate(0deg); }
  50% { transform: translate(-2px, -2px) rotate(-3deg); }
}

/* Health bar at top of card */
.health-bar {
  height: 4px;
  background: rgba(82, 183, 136, 0.12);
  position: relative;
  overflow: hidden;
}

.health-bar-fill {
  height: 100%;
  transition: width 0.6s ease, background 0.3s ease;
  position: relative;
}

.health-bar-glow {
  position: absolute;
  top: -2px;
  right: 0;
  width: 20px;
  height: 8px;
  background: radial-gradient(ellipse at center, rgba(255,255,255,0.6) 0%, transparent 70%);
  animation: glow-sweep 2s ease-in-out infinite;
}

@keyframes glow-sweep {
  0% { transform: translateX(-20px); opacity: 0; }
  50% { opacity: 1; }
  100% { transform: translateX(100px); opacity: 0; }
}

.plant-card.healthy .health-bar-fill {
  background: linear-gradient(90deg, #52b788 0%, #7dd99e 50%, #a8f0c4 100%);
  box-shadow: 0 0 8px rgba(125, 217, 158, 0.5);
}

.plant-card.warning .health-bar-fill {
  background: linear-gradient(90deg, #e6b33e 0%, #f5c542 50%, #ffe082 100%);
  box-shadow: 0 0 8px rgba(245, 197, 66, 0.5);
}

.plant-card.alert .health-bar-fill {
  background: linear-gradient(90deg, #ff7f5a 0%, #ff9f7a 50%, #ffb899 100%);
  box-shadow: 0 0 8px rgba(255, 159, 122, 0.5);
  animation: alert-pulse 1.5s ease-in-out infinite;
}

@keyframes alert-pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.7; }
}

/* Plant card main content */
.plant-card-main {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 16px;
}

/* Health badge */
.health-badge {
  width: 72px;
  height: 72px;
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  border-radius: 20px;
  background: linear-gradient(145deg, #ffffff 0%, #f0faf2 100%);
  border: 1.5px solid rgba(82, 183, 136, 0.35);
  transition: all 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
  position: relative;
  overflow: hidden;
  box-shadow:
    0 4px 16px rgba(82, 183, 136, 0.12),
    inset 0 1px 0 rgba(255, 255, 255, 0.8);
}

.health-badge::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 2px;
  background: linear-gradient(90deg, transparent, rgba(82,183,136,0.6), transparent);
}

.health-badge:hover {
  transform: scale(1.08);
}

.health-badge.healthy {
  background: linear-gradient(135deg, rgba(125, 217, 158, 0.15) 0%, rgba(82, 183, 136, 0.1) 100%);
  border-color: rgba(82, 183, 136, 0.5);
  box-shadow: 0 0 16px rgba(82, 183, 136, 0.15);
}

.health-badge.warning {
  background: linear-gradient(135deg, rgba(212, 160, 23, 0.12) 0%, rgba(180, 140, 20, 0.08) 100%);
  border-color: rgba(212, 160, 23, 0.5);
  box-shadow: 0 0 16px rgba(212, 160, 23, 0.15);
}

.health-badge.alert {
  background: linear-gradient(135deg, rgba(232, 93, 59, 0.12) 0%, rgba(220, 80, 50, 0.08) 100%);
  border-color: rgba(232, 93, 59, 0.5);
  box-shadow: 0 0 16px rgba(232, 93, 59, 0.15);
  animation: badge-alert-pulse 2s ease-in-out infinite;
}

@keyframes badge-alert-pulse {
  0%, 100% { box-shadow: 0 0 20px rgba(255, 159, 122, 0.25); }
  50% { box-shadow: 0 0 28px rgba(255, 159, 122, 0.4); }
}

.health-badge-icon {
  font-size: 14px;
  margin-bottom: 1px;
}

.health-badge-num {
  font-size: 20px;
  font-weight: 700;
  color: #1a3d2a;
  line-height: 1;
}

.health-badge.healthy .health-badge-num {
  color: #2d6a4f;
}

.health-badge.warning .health-badge-num {
  color: #b8860b;
}

.health-badge.alert .health-badge-num {
  color: #e85d3b;
}

.health-badge-label {
  font-size: 9px;
  color: rgba(45, 106, 79, 0.65);
  letter-spacing: 0.05em;
  margin-top: 2px;
}

/* Plant info */
.plant-info {
  flex: 1;
  min-width: 0;
}

.plant-header {
  display: flex;
  align-items: center;
  gap: 8px;
}

.plant-name {
  font-size: 18px;
  font-weight: 700;
  color: #1a3d2a;
  margin: 0;
  letter-spacing: -0.01em;
}

.pin-badge {
  font-size: 12px;
}

.plant-stage-badge {
  font-size: 16px;
  margin-left: auto;
  animation: gentle-float 3s ease-in-out infinite;
}

.plant-species {
  margin: 4px 0 0;
  font-size: 13px;
  color: rgba(45, 106, 79, 0.65);
  font-style: italic;
}

.plant-location {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 6px;
  font-size: 13px;
  color: rgba(45, 106, 79, 0.75);
  font-weight: 500;
}

.location-icon {
  width: 14px;
  height: 14px;
  color: rgba(45, 106, 79, 0.55);
}

.plant-encouragement {
  margin: 6px 0 0;
  font-size: 11px;
  font-style: italic;
  transition: all 0.3s ease;
}

.plant-encouragement.healthy {
  color: rgba(45, 106, 79, 0.8);
}

.plant-encouragement.warning {
  color: rgba(180, 140, 20, 0.8);
}

.plant-encouragement.alert {
  color: rgba(220, 80, 50, 0.8);
}

/* Status pills */
.status-pills {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.status-pill {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 3px;
  padding: 8px 14px;
  border-radius: 12px;
  background: linear-gradient(145deg, #ffffff 0%, #f0faf2 100%);
  border: 1.5px solid rgba(82, 183, 136, 0.3);
  font-size: 12px;
  transition: all 0.25s cubic-bezier(0.34, 1.56, 0.64, 1);
  min-width: 56px;
  box-shadow: 0 2px 8px rgba(82, 183, 136, 0.08);
}

.status-pill:hover {
  transform: translateY(-2px);
}

.status-pill.ok {
  background: linear-gradient(135deg, rgba(125, 217, 158, 0.15) 0%, rgba(82, 183, 136, 0.1) 100%);
  border-color: rgba(82, 183, 136, 0.45);
}

.status-pill.due {
  background: linear-gradient(135deg, rgba(232, 93, 59, 0.1) 0%, rgba(220, 80, 50, 0.08) 100%);
  border-color: rgba(232, 93, 59, 0.4);
  animation: pill-due-pulse 2s ease-in-out infinite;
}

@keyframes pill-due-pulse {
  0%, 100% { box-shadow: none; }
  50% { box-shadow: 0 0 8px rgba(232, 93, 59, 0.2); }
}

.status-pill.warn {
  background: linear-gradient(135deg, rgba(212, 160, 23, 0.1) 0%, rgba(180, 140, 20, 0.08) 100%);
  border-color: rgba(212, 160, 23, 0.4);
}

.pill-icon {
  font-size: 14px;
}

.pill-text {
  color: #1a3d2a;
  font-weight: 600;
}

.pill-sublabel {
  font-size: 9px;
  color: rgba(45, 106, 79, 0.6);
}

/* Action button */
.action-btn {
  flex-shrink: 0;
  padding: 12px 22px;
  font-size: 14px;
  font-weight: 700;
  gap: 8px;
  border-radius: 14px;
  background: linear-gradient(145deg, #40916c 0%, #2d6a4f 100%);
  border: none;
  color: #ffffff;
  box-shadow:
    0 4px 16px rgba(45, 106, 79, 0.3),
    inset 0 1px 0 rgba(255, 255, 255, 0.15);
}

.action-btn:hover {
  background: linear-gradient(145deg, #52b788 0%, #40916c 100%);
  transform: translateY(-2px);
  box-shadow:
    0 6px 20px rgba(45, 106, 79, 0.35),
    inset 0 1px 0 rgba(255, 255, 255, 0.2);
}

.action-btn:active {
  transform: translateY(0);
}

.action-btn .btn-icon {
  font-size: 16px;
}

/* Risk indicators row */
.risk-indicators {
  display: flex;
  gap: 10px;
  padding: 14px 16px;
  background: linear-gradient(180deg, #f8fdf9 0%, #f0faf2 100%);
  border-top: 1px solid rgba(82, 183, 136, 0.15);
}

.risk-tag {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 11px;
  padding: 4px 10px;
  border-radius: 8px;
  background: rgba(240, 250, 242, 0.8);
  color: rgba(45, 106, 79, 0.7);
  transition: all 0.2s ease;
}

.risk-tag:hover {
  background: #e8f5e9;
}

.risk-tag.ok {
  color: #2d6a4f;
  background: rgba(82, 183, 136, 0.1);
}

.risk-tag.due {
  color: #c94a2a;
  background: rgba(232, 93, 59, 0.08);
}

.risk-tag.warn {
  color: #9a7b0a;
  background: rgba(212, 160, 23, 0.08);
}

.risk-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: currentColor;
}

.risk-tag.ok .risk-dot {
  background: #40916c;
}

.risk-tag.due .risk-dot {
  background: #e85d3b;
  animation: pulse-dot 1.5s ease-in-out infinite;
}

.risk-tag.warn .risk-dot {
  background: #d4a017;
}

/* ===== Resume Card ===== */
.resume-card {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
}

.resume-card p {
  margin: 6px 0 0;
  font-size: 13px;
  color: rgba(45, 106, 79, 0.8);
}

.empty-text-small {
  font-size: 13px;
  color: rgba(45, 106, 79, 0.6);
  font-style: italic;
}

/* ===== Animations ===== */
@keyframes gentle-sway {
  0%, 100% { transform: rotate(-3deg) translateY(0); }
  50% { transform: rotate(3deg) translateY(-2px); }
}
@keyframes gentle-float {
  0%, 100% { transform: translateY(0) rotate(0deg); }
  50% { transform: translateY(-3px) rotate(2deg); }
}
@keyframes soft-pulse {
  0%, 100% { opacity: 0.8; transform: scale(1); }
  50% { opacity: 1; transform: scale(1.02); }
}
@keyframes pulse-dot {
  0%, 100% { opacity: 1; transform: scale(1); }
  50% { opacity: 0.6; transform: scale(1.2); }
}

/* ===== Features Grid ===== */
.features-grid {
  padding: 16px;
}
.features-grid h2 {
  margin: 0 0 14px;
  font-size: 16px;
}
.features-row {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(120px, 1fr));
  gap: 12px;
}
.feature-btn {
  background: linear-gradient(145deg, rgba(125,217,158,0.12) 0%, rgba(82,183,136,0.06) 100%);
  border: 1px solid rgba(82,183,136,0.2);
  border-radius: 14px;
  padding: 14px 12px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  cursor: pointer;
  transition: all 0.2s ease;
}
.feature-btn:hover {
  transform: translateY(-3px);
  background: linear-gradient(145deg, rgba(125,217,158,0.18) 0%, rgba(82,183,136,0.12) 100%);
  box-shadow: 0 6px 20px rgba(30,70,45,0.08);
}
.feature-icon { font-size: 28px; }
.feature-btn strong { font-size: 13px; font-weight: 600; color: #1a3d2a; }
.feature-btn small { font-size: 11px; color: rgba(45,106,79,0.6); }

/* ===== Responsive ===== */
@media (max-width: 860px) {
  .page-head,
  .resume-card {
    flex-direction: column;
    align-items: stretch;
  }

  .head-actions,
  .form-actions {
    justify-content: flex-start;
  }

  .plant-card-main {
    flex-wrap: wrap;
  }

  .status-pills {
    flex-direction: row;
    width: 100%;
    justify-content: flex-start;
  }

  .risk-indicators {
    flex-wrap: wrap;
  }

  .brand-header {
    flex-wrap: wrap;
  }
}

/* ===== Toast Notification ===== */
.flora-toast {
  position: fixed;
  top: 80px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 9999;
  padding: 12px 24px;
  border-radius: 999px;
  font-size: 14px;
  font-weight: 600;
  animation: flora-toast-in 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
  box-shadow: 0 8px 32px rgba(30, 70, 45, 0.25);
  text-align: center;
  max-width: 90vw;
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

.toast-warning {
  background: linear-gradient(145deg, #f5c542 0%, #d4a017 100%);
  color: #1a3d2a;
  border: 1px solid rgba(245, 197, 66, 0.4);
}

@keyframes flora-toast-in {
  from {
    opacity: 0;
    transform: translateX(-50%) translateY(-20px);
  }
  to {
    opacity: 1;
    transform: translateX(-50%) translateY(0);
  }
}

/* ===== Newbie Guide (Non-blocking) ===== */
.flora-guide-strip {
  position: sticky;
  top: 0;
  z-index: 50;
  margin-bottom: 12px;
  border-radius: 12px;
  background: linear-gradient(135deg, rgba(232, 168, 124, 0.15) 0%, rgba(245, 197, 66, 0.1) 100%);
  border: 1px solid rgba(232, 168, 124, 0.3);
  box-shadow: 0 4px 14px rgba(180, 120, 80, 0.1);
}

.guide-strip-inner {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 14px 18px;
}

.guide-strip-icon {
  font-size: 24px;
  flex-shrink: 0;
}

.guide-strip-content {
  flex: 1;
}

.guide-strip-content strong {
  display: block;
  font-size: 18px;
  color: rgba(45, 106, 79, 0.95);
  font-weight: 700;
}

.guide-strip-content small {
  display: block;
  font-size: 14px;
  color: rgba(100, 130, 110, 0.75);
  margin-top: 2px;
}

.guide-strip-btn {
  border: 1px solid rgba(232, 168, 124, 0.4);
  border-radius: 10px;
  background: rgba(232, 168, 124, 0.12);
  color: #c9704a;
  padding: 8px 16px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  min-height: 44px;
  flex-shrink: 0;
  transition: all 0.2s ease;
}

.guide-strip-btn:hover {
  background: rgba(232, 168, 124, 0.25);
}
</style>
