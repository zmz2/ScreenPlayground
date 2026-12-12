<template>
  <section class="record-page" data-testid="flora-record-page">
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
        <p class="eyebrow">Record Page</p>
        <h1>Care & Environment Record</h1>
      </div>
      <button class="btn ghost" data-testid="flora-record-go-history" type="button" @click="goHistory">History</button>
    </header>

    <section class="card pick-card">
      <div class="section-head">
        <div>
          <h2>Current Plant</h2>
          <p>Select a plant to record for this session.</p>
        </div>
        <button class="btn" type="button" @click="goDetail">Go to Details</button>
      </div>
      <label class="line-label">
        Current Plant
        <select v-model="selectedPlantId" data-testid="flora-record-plant">
          <option v-for="plant in store.sortedPlants" :key="plant.id" :value="plant.id">{{ plant.name }} · {{ plant.location }}</option>
        </select>
      </label>
    </section>

    <section class="card action-card">
      <div class="section-head">
        <div>
          <h2>Care Actions</h2>
          <p>Watering or fertilizing will be recorded in history and update the schedule.</p>
        </div>
        <span class="muted">{{ selectedPlant?.name || 'None selected' }}</span>
      </div>
      <div class="action-grid">
        <button
          class="btn primary action-btn-water"
          :class="{ 'btn-loading': waterLoading }"
          data-testid="flora-record-water"
          :disabled="waterLoading"
          type="button"
          @click="quickWater"
        >
          <span v-if="waterLoading" class="loading-spinner">⟳</span>
          <span v-else class="btn-emoji">💧</span>
          <span>{{ waterLoading ? 'Watering...' : 'Complete Watering' }}</span>
        </button>
        <button
          class="btn primary action-btn-fertilize"
          :class="{ 'btn-loading': fertilizeLoading }"
          data-testid="flora-record-fertilize"
          :disabled="fertilizeLoading"
          type="button"
          @click="quickFertilize"
        >
          <span v-if="fertilizeLoading" class="loading-spinner">⟳</span>
          <span v-else class="btn-emoji">🌱</span>
          <span>{{ fertilizeLoading ? 'Fertilizing...' : 'Complete Fertilizing' }}</span>
        </button>
      </div>
      <p v-if="actionFeedback" class="feedback" :class="{ 'feedback-success': actionFeedback.includes('Great') }">
        <span class="feedback-icon">{{ actionFeedback.includes('Water') ? '💧' : '🌱' }}</span>
        {{ actionFeedback }}
      </p>
    </section>

    <!-- Advanced Options Toggle -->
    <section class="card advanced-toggle">
      <button class="btn ghost toggle-btn" type="button" @click="showAdvanced = !showAdvanced">
        <span class="toggle-icon">{{ showAdvanced ? '▲' : '▼' }}</span>
        {{ showAdvanced ? 'Collapse Advanced' : 'Expand Advanced (Env Data/Observation Notes)' }}
      </button>
    </section>

    <section v-show="showAdvanced" class="card meter-card">
      <div class="section-head">
        <div>
          <h2>Environment Data</h2>
          <p>Adjust and record the current light reading.</p>
        </div>
        <span class="muted">{{ store.luxStatus }}</span>
      </div>

      <div class="meter-core">
        <p class="meter-label">Current Light</p>
        <div class="lux-display">
          <strong data-testid="flora-lux-reading">{{ Math.round(store.meter.lux) }}</strong>
          <span>lux</span>
        </div>
        <p class="lux-status" :class="luxStatusClass">{{ luxStatusText }}</p>
      </div>

      <input
        v-model.number="luxInput"
        class="slider"
        data-testid="flora-lux-range"
        max="1600"
        min="80"
        step="10"
        type="range"
      >
      <input
        v-model.number="luxInput"
        class="number-input"
        data-testid="flora-lux-slider"
        max="1600"
        min="80"
        step="10"
        type="number"
      >

      <div class="preset-row">
        <button class="btn ghost" data-testid="flora-preset-shade" type="button" @click="store.applyLuxPreset('shade')">Low Light</button>
        <button class="btn ghost" data-testid="flora-preset-ambient" type="button" @click="store.applyLuxPreset('ambient')">Indoor Normal</button>
        <button class="btn ghost" data-testid="flora-preset-bright" type="button" @click="store.applyLuxPreset('bright')">Window Bright</button>
      </div>
    </section>

    <section v-show="showAdvanced" class="card note-card">
      <div class="section-head">
        <div>
          <h2>Observation Notes</h2>
          <p>You can record observations, repotting, or pruning.</p>
        </div>
      </div>

      <div class="form-grid">
        <label class="line-label">
          Record Type
          <select v-model="noteAction" data-testid="flora-record-action">
            <option value="observation">Observation</option>
            <option value="repotting">Repotting</option>
            <option value="pruning">Pruning</option>
          </select>
        </label>
      </div>

      <label class="line-label">
        Note Content
        <textarea
          v-model="noteDraft"
          data-testid="flora-record-note"
          placeholder="e.g.: Leaves are upright, soil moisture is normal, plan to recheck in three days."
          rows="4"
        />
      </label>

      <div class="note-actions">
        <button class="btn" type="button" @click="fillTemplate">Fill Template</button>
        <button
          class="btn primary"
          data-testid="flora-record-save-note"
          :disabled="!canSaveNote"
          type="button"
          @click="saveNote"
        >
          Save Note
        </button>
      </div>
      <p v-if="noteFeedback" class="feedback">{{ noteFeedback }}</p>
    </section>

    <FloraBottomNav />
  </section>
</template>

<script setup>
  import { computed, onMounted, ref, watch } from 'vue'
  import { useRoute, useRouter } from 'vue-router'
  import FloraBottomNav from '@/apps/flora-sense/components/FloraBottomNav.vue'
  import { useFloraSenseStore } from '@/apps/flora-sense/stores/floraSense'

  const route = useRoute()
  const router = useRouter()
  const store = useFloraSenseStore()

  const selectedPlantId = ref('')
  const showAdvanced = ref(false)
  const noteAction = ref('observation')
  const noteDraft = ref('')
  const actionFeedback = ref('')
  const noteFeedback = ref('')
  const waterLoading = ref(false)
  const fertilizeLoading = ref(false)

  const selectedPlant = computed(() => {
    return store.sortedPlants.find(item => item.id === selectedPlantId.value) || null
  })

  const canSaveNote = computed(() => String(noteDraft.value || '').trim().length >= 2)

  const luxInput = computed({
    get: () => Number(store.meter.lux || 0),
    set: value => {
      store.setLux(value, 'record_page_slider')
    },
  })

  const luxStatusClass = computed(() => {
    const value = Number(store.meter.lux || 0)
    if (value < 280) return 'status-low'
    if (value < 680) return 'status-good'
    return 'status-bright'
  })

  const luxStatusText = computed(() => {
    const value = Number(store.meter.lux || 0)
    if (value < 280) return 'Low · Consider supplemental light'
    if (value < 680) return 'Good · Suitable for most plants'
    return 'Sufficient · Protect from excessive light'
  })

  watch(selectedPlantId, value => {
    actionFeedback.value = ''
    noteFeedback.value = ''
    if (!value) return
    store.openPlant(value)
  })

  watch(
    () => route.query.plantId,
    value => {
      const next = String(value || '')
      if (!next) return
      selectedPlantId.value = next
    },
  )

  onMounted(async () => {
    await store.bootstrap()
    store.markMeterViewed()
    const fromQuery = String(route.query.plantId || '')
    selectedPlantId.value = fromQuery || store.selectedPlantId || store.sortedPlants[0]?.id || ''
    if (selectedPlantId.value) {
      store.openPlant(selectedPlantId.value)
    }
  })

  function ensurePlant () {
    const plantId = selectedPlantId.value || store.selectedPlantId || store.sortedPlants[0]?.id
    if (!plantId) return ''
    selectedPlantId.value = plantId
    return plantId
  }

  function quickWater () {
    const plantId = ensurePlant()
    if (!plantId || waterLoading.value) return
    waterLoading.value = true
    if (!store.quickWater(plantId)) {
      waterLoading.value = false
      return
    }
    actionFeedback.value = 'Great! Watering recorded, keep it up!'
    setTimeout(() => {
      waterLoading.value = false
    }, 500)
  }

  function quickFertilize () {
    const plantId = ensurePlant()
    if (!plantId || fertilizeLoading.value) return
    fertilizeLoading.value = true
    if (!store.quickFertilize(plantId)) {
      fertilizeLoading.value = false
      return
    }
    actionFeedback.value = 'Great! Fertilizing recorded, plants will be healthier!'
    setTimeout(() => {
      fertilizeLoading.value = false
    }, 500)
  }

  function fillTemplate () {
    const name = selectedPlant.value?.name || 'Plant'
    noteDraft.value = `${name} today has light of approximately ${Math.round(store.meter.lux)} lux, leaves are stable, plan to recheck in two days.`
  }

  function saveNote () {
    const plantId = ensurePlant()
    if (!plantId || !canSaveNote.value) return
    const saved = store.addJournalEntry({
      plantId,
      action: noteAction.value,
      note: noteDraft.value.trim(),
    })
    if (!saved) return
    noteFeedback.value = 'Note saved, observation notes are important!'
    noteDraft.value = ''
  }

  function goHome () {
    router.push('/apps/flora-sense')
  }

  function goDetail () {
    const plantId = ensurePlant()
    if (!plantId) return
    router.push(`/apps/flora-sense/plant/${encodeURIComponent(plantId)}`)
  }

  function goHistory () {
    const plantId = ensurePlant()
    if (plantId) {
      router.push(`/apps/flora-sense/journal?plantId=${encodeURIComponent(plantId)}`)
      return
    }
    router.push('/apps/flora-sense/journal')
  }
</script>

<style scoped>
.record-page {
  min-height: calc(100vh - 24px);
  padding: 18px;
  color: #e8f8ef;
  font-family: 'Avenir Next', 'Segoe UI', 'PingFang SC', sans-serif;
  background:
    radial-gradient(ellipse 80% 60% at 20% 10%, rgba(122, 210, 158, 0.48) 0%, transparent 50%),
    radial-gradient(ellipse 60% 50% at 78% 20%, rgba(162, 231, 184, 0.35) 0%, transparent 45%),
    radial-gradient(ellipse 50% 40% at 50% 88%, rgba(98, 188, 134, 0.26) 0%, transparent 40%),
    linear-gradient(156deg, #2d5a3f 0%, #3a7a52 38%, #5a9468 68%, #4a7a58 100%);
  display: grid;
  gap: 12px;
  position: relative;
  overflow: hidden;
}

.record-page::before,
.record-page::after {
  content: '';
  position: absolute;
  pointer-events: none;
  opacity: 0.1;
}

.record-page::before {
  top: -20px;
  right: -15px;
  width: 170px;
  height: 170px;
  background: radial-gradient(ellipse at center, rgba(82, 199, 136, 0.9) 0%, transparent 70%);
  border-radius: 50% 20% 50% 20%;
  transform: rotate(-10deg);
}

.record-page::after {
  bottom: 8%;
  left: -25px;
  width: 130px;
  height: 130px;
  background: radial-gradient(ellipse at center, rgba(162, 231, 184, 0.7) 0%, transparent 70%);
  border-radius: 30% 60% 40% 50%;
  transform: rotate(15deg);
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

@keyframes gentle-sway {
  0%, 100% { transform: rotate(-3deg) translateY(0); }
  50% { transform: rotate(3deg) translateY(-2px); }
}

@keyframes gentle-float {
  0%, 100% { transform: translateY(0) rotate(0deg); }
  50% { transform: translateY(-3px) rotate(2deg); }
}

.card {
  border-radius: 20px;
  border: 1px solid rgba(168, 236, 200, 0.3);
  background: linear-gradient(145deg, rgba(255, 255, 255, 0.12) 0%, rgba(255, 255, 255, 0.05) 100%);
  backdrop-filter: blur(12px) saturate(180%);
  box-shadow:
    0 18px 36px rgba(20, 50, 32, 0.26),
    inset 0 1px 0 rgba(255, 255, 255, 0.12),
    inset 0 -1px 0 rgba(0, 0, 0, 0.06);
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
  gap: 12px;
  align-items: center;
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

.btn.primary {
  background: linear-gradient(135deg, rgba(122, 210, 158, 0.45) 0%, rgba(98, 188, 134, 0.35) 100%);
  border-color: rgba(168, 236, 200, 0.65);
  box-shadow:
    0 4px 14px rgba(82, 183, 136, 0.25),
    inset 0 1px 0 rgba(255, 255, 255, 0.18);
  position: relative;
  overflow: hidden;
}

.btn.primary::before {
  content: '';
  position: absolute;
  top: 0;
  left: -100%;
  width: 100%;
  height: 100%;
  background: linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.15) 50%, transparent 100%);
  transition: left 0.5s ease;
}

.btn.primary:hover::before {
  left: 100%;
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
  background: linear-gradient(135deg, rgba(142, 225, 173, 0.5) 0%, rgba(112, 202, 148, 0.4) 100%);
  box-shadow:
    0 6px 18px rgba(82, 183, 136, 0.35),
    inset 0 1px 0 rgba(255, 255, 255, 0.22);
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

.line-label {
  display: grid;
  gap: 5px;
  margin-top: 10px;
  font-size: 12px;
  color: #c8f8dc;
}

select,
input,
textarea {
  border-radius: 10px;
  border: 1px solid rgba(168, 236, 200, 0.3);
  background: rgba(20, 50, 35, 0.4);
  color: #e8f8ef;
  padding: 9px 11px;
  transition: all 0.2s ease;
}

select:focus,
input:focus,
textarea:focus {
  border-color: rgba(168, 236, 200, 0.52);
  background: rgba(20, 50, 35, 0.5);
  box-shadow: 0 0 0 3px rgba(122, 210, 158, 0.15);
  outline: none;
}

select:focus-visible,
input:focus-visible,
textarea:focus-visible {
  outline: 2px solid #7dd99e;
  outline-offset: 2px;
}

textarea::placeholder {
  color: rgba(200, 248, 220, 0.65);
}

.action-grid {
  margin-top: 12px;
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(130px, 1fr));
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
  font-size: 24px;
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

.meter-core {
  margin-top: 10px;
  text-align: center;
  display: grid;
  gap: 4px;
}

.meter-label {
  margin: 0;
  font-size: 12px;
  color: #c8f8dc;
}

.lux-display {
  display: flex;
  align-items: baseline;
  justify-content: center;
  gap: 6px;
}

.meter-core strong {
  font-size: 42px;
  line-height: 1;
  font-weight: 700;
  background: linear-gradient(135deg, #a8f0c4 0%, #7dd99e 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  animation: gentle-pulse 3s ease-in-out infinite;
}

.meter-core span {
  font-size: 16px;
  color: rgba(200, 248, 220, 0.7);
}

.lux-status {
  margin: 4px 0 0;
  font-size: 12px;
  color: #c8f8dc;
}

.lux-status.status-low {
  color: #ff9f7a;
}

.lux-status.status-good {
  color: #7dd99e;
}

.lux-status.status-bright {
  color: #f5c542;
}

@keyframes gentle-pulse {
  0%, 100% { opacity: 0.9; transform: scale(1); }
  50% { opacity: 1; transform: scale(1.02); }
}

.slider,
.number-input {
  margin-top: 10px;
}

.preset-row {
  margin-top: 10px;
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.form-grid {
  margin-top: 10px;
  display: grid;
  gap: 8px;
  grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
}

.advanced-toggle {
  padding: 10px 14px;
}

.toggle-btn {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  font-size: 13px;
}

.toggle-icon {
  font-size: 10px;
  opacity: 0.7;
}

.note-actions {
  margin-top: 10px;
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.note-card {
  margin-bottom: calc(88px + env(safe-area-inset-bottom, 0px));
  scroll-margin-bottom: calc(88px + env(safe-area-inset-bottom, 0px));
}

@media (max-width: 780px) {
  .page-head {
    grid-template-columns: 1fr;
  }
}
</style>
