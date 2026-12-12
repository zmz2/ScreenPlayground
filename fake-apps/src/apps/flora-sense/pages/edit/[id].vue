<template>
  <section class="edit-plant-page">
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
        <p class="app-tagline">Edit Plant</p>
      </div>
    </header>

    <header class="card page-head">
      <button class="btn ghost" type="button" @click="goBack">Cancel</button>
      <div>
        <p class="eyebrow">Edit Plant Info</p>
        <h1>{{ plant?.name || 'Plant' }}</h1>
      </div>
      <button class="btn primary" :disabled="!formValid || saving" type="button" @click="handleSave">
        {{ saving ? 'Saving...' : 'Save' }}
      </button>
    </header>

    <v-form v-if="plant" ref="formRef" v-model="formValid" class="edit-form">
      <section class="form-grid">
        <article class="form-card form-card--wide">
          <h2>
            <span class="emoji">🏷️</span>
            Basic Info
          </h2>
          <div class="form-row">
            <v-text-field
              v-model="form.name"
              density="comfortable"
              hide-details="auto"
              label="Plant Nickname *"
              placeholder="e.g.: Greeny, Leafy"
              :rules="[v => !!v || 'Please enter plant nickname']"
              variant="outlined"
            />
          </div>
          <div class="form-row">
            <v-text-field
              v-model="form.species"
              density="comfortable"
              hide-details="auto"
              label="Scientific Name *"
              placeholder="e.g.: Monstera Deliciosa"
              :rules="[v => !!v || 'Please enter scientific name']"
              variant="outlined"
            />
          </div>
        </article>

        <article class="form-card">
          <h2>
            <span class="emoji">☀️</span>
            Light Needs
          </h2>
          <div class="form-row">
            <v-select
              v-model="form.lightNeed"
              density="comfortable"
              hide-details="auto"
              :items="lightNeedOptions"
              label="Light Needs *"
              :rules="[v => !!v || 'Please select light needs']"
              variant="outlined"
            />
          </div>
          <p class="form-hint">Choose a suitable location based on home lighting conditions</p>
        </article>

        <article class="form-card">
          <h2>
            <span class="emoji">📍</span>
            Placement
          </h2>
          <div class="form-row">
            <v-select
              v-model="form.location"
              density="comfortable"
              hide-details="auto"
              :items="locationOptions"
              label="Placement *"
              :rules="[v => !!v || 'Please select placement']"
              variant="outlined"
            />
          </div>
          <p class="form-hint">Select the plant's usual location</p>
        </article>

        <article class="form-card">
          <h2>
            <span class="emoji">💧</span>
            Watering Cycle
          </h2>
          <div class="form-row">
            <v-text-field
              v-model.number="form.waterCycleDays"
              density="comfortable"
              hide-details="auto"
              hint="Water once every X days"
              label="Watering Cycle (days) *"
              :max="30"
              :min="1"
              :rules="[v => !!v || 'Please enter watering cycle', v => v >= 1 || 'At least 1 day']"
              type="number"
              variant="outlined"
            />
          </div>
          <p class="form-hint">Set watering frequency based on plant habits</p>
        </article>

        <article class="form-card">
          <h2>
            <span class="emoji">🌱</span>
            Fertilizing Cycle
          </h2>
          <div class="form-row">
            <v-text-field
              v-model.number="form.fertilizeCycleDays"
              density="comfortable"
              hide-details="auto"
              hint="Fertilize once every X days"
              label="Fertilizing Cycle (days) *"
              :max="90"
              :min="7"
              :rules="[v => !!v || 'Please enter fertilizing cycle', v => v >= 7 || 'At least 7 days']"
              type="number"
              variant="outlined"
            />
          </div>
          <p class="form-hint">You can increase frequency during growing season</p>
        </article>

        <article class="form-card">
          <h2>
            <span class="emoji">🌡️</span>
            Temperature Range
          </h2>
          <div class="form-row form-row--double">
            <v-text-field
              v-model.number="form.tempMin"
              density="comfortable"
              hide-details="auto"
              hint="Min temperature"
              label="Min Temp (℃)"
              :max="40"
              :min="-10"
              type="number"
              variant="outlined"
            />
            <v-text-field
              v-model.number="form.tempMax"
              density="comfortable"
              hide-details="auto"
              hint="Max temperature"
              label="Max Temp (℃)"
              :max="50"
              :min="0"
              type="number"
              variant="outlined"
            />
          </div>
          <p class="form-hint">Suitable temperature range for plant growth</p>
        </article>

        <article class="form-card">
          <h2>
            <span class="emoji">💨</span>
            Humidity Needs
          </h2>
          <div class="form-row form-row--double">
            <v-text-field
              v-model.number="form.humidityMin"
              density="comfortable"
              hide-details="auto"
              hint="Min humidity"
              label="Min Humidity (%)"
              :max="100"
              :min="0"
              type="number"
              variant="outlined"
            />
            <v-text-field
              v-model.number="form.humidityMax"
              density="comfortable"
              hide-details="auto"
              hint="Max humidity"
              label="Max Humidity (%)"
              :max="100"
              :min="0"
              type="number"
              variant="outlined"
            />
          </div>
          <p class="form-hint">Suitable air humidity range for the plant</p>
        </article>

        <article class="form-card">
          <h2>
            <span class="emoji">🪴</span>
            Soil Type
          </h2>
          <div class="form-row">
            <v-select
              v-model="form.soilType"
              density="comfortable"
              hide-details="auto"
              :items="soilTypeOptions"
              label="Soil Type"
              variant="outlined"
            />
          </div>
          <p class="form-hint">Choose soil suitable for the plant</p>
        </article>

        <article class="form-card">
          <h2>
            <span class="emoji">⚠️</span>
            Toxicity Info
          </h2>
          <div class="form-row">
            <v-select
              v-model="form.toxicity"
              density="comfortable"
              hide-details="auto"
              :items="toxicityOptions"
              label="Toxicity Level"
              variant="outlined"
            />
          </div>
          <p class="form-hint">Families with pets or children should take note</p>
        </article>

        <article class="form-card">
          <h2>
            <span class="emoji">📈</span>
            Growth Rate
          </h2>
          <div class="form-row">
            <v-select
              v-model="form.growthRate"
              density="comfortable"
              hide-details="auto"
              :items="growthRateOptions"
              label="Growth Rate"
              variant="outlined"
            />
          </div>
          <p class="form-hint">Affects pruning and repotting frequency</p>
        </article>
      </section>

      <!-- Preview Card -->
      <article class="preview-card">
        <h2>
          <span class="emoji">👁️</span>
          Configuration Preview
        </h2>
        <div class="preview-content">
          <div class="preview-item">
            <span class="preview-label">Plant Nickname</span>
            <span class="preview-value">{{ form.name || 'Not set' }}</span>
          </div>
          <div class="preview-item">
            <span class="preview-label">Species Name</span>
            <span class="preview-value">{{ form.species || 'Not set' }}</span>
          </div>
          <div class="preview-item">
            <span class="preview-label">Light Needs</span>
            <span class="preview-value preview-tag">{{ form.lightNeed || 'Not set' }}</span>
          </div>
          <div class="preview-item">
            <span class="preview-label">Location</span>
            <span class="preview-value">{{ form.location || 'Not set' }}</span>
          </div>
          <div class="preview-item">
            <span class="preview-label">Water Cycle</span>
            <span class="preview-value">{{ form.waterCycleDays }} days</span>
          </div>
          <div class="preview-item">
            <span class="preview-label">Fertilize Cycle</span>
            <span class="preview-value">{{ form.fertilizeCycleDays }} days</span>
          </div>
          <div class="preview-item">
            <span class="preview-label">Temperature Range</span>
            <span class="preview-value">{{ form.tempMin }}℃ ~ {{ form.tempMax }}℃</span>
          </div>
          <div class="preview-item">
            <span class="preview-label">Humidity Needs</span>
            <span class="preview-value">{{ form.humidityMin }}% ~ {{ form.humidityMax }}%</span>
          </div>
          <div class="preview-item">
            <span class="preview-label">Soil Type</span>
            <span class="preview-value preview-tag">{{ form.soilType || 'Not set' }}</span>
          </div>
          <div class="preview-item">
            <span class="preview-label">Toxicity Info</span>
            <span class="preview-value preview-tag">{{ form.toxicity || 'Not set' }}</span>
          </div>
          <div class="preview-item">
            <span class="preview-label">Growth Rate</span>
            <span class="preview-value preview-tag">{{ form.growthRate || 'Not set' }}</span>
          </div>
        </div>
      </article>
    </v-form>

    <section v-else class="card missing-card">
      <h2>Plant does not exist or has been deleted</h2>
      <p>Go back to list and select a plant again.</p>
      <button class="btn primary" type="button" @click="goHome">Back to Home</button>
    </section>

    <!-- Toast Notification -->
    <div v-if="toastText" class="flora-toast" :class="toastClass">
      <span>{{ toastText }}</span>
    </div>
  </section>
</template>

<script setup>
  import { computed, onMounted, reactive, ref } from 'vue'
  import { useRoute, useRouter } from 'vue-router'
  import { useFloraSenseStore } from '@/apps/flora-sense/stores/floraSense'

  const route = useRoute()
  const router = useRouter()
  const store = useFloraSenseStore()

  const formRef = ref(null)
  const formValid = ref(false)
  const saving = ref(false)
  const toastText = ref('')
  const toastClass = ref('')
  let toastTimer = null

  function showToast (message, type = 'success', duration = 2500) {
    if (toastTimer) clearTimeout(toastTimer)
    toastText.value = message
    toastClass.value = `toast-${type}`
    toastTimer = setTimeout(() => {
      toastText.value = ''
    }, duration)
  }

  const plantId = computed(() => String(route.params.id || ''))
  const plant = computed(() => store.sortedPlants.find(item => item.id === plantId.value) || null)

  const form = reactive({
    name: '',
    species: '',
    lightNeed: 'Indirect Light',
    location: 'Living Room Window',
    waterCycleDays: 5,
    fertilizeCycleDays: 21,
    tempMin: 15,
    tempMax: 28,
    humidityMin: 40,
    humidityMax: 70,
    soilType: 'Neutral',
    toxicity: 'Non-toxic',
    growthRate: 'Medium',
  })

  const lightNeedOptions = ['Low Light', 'Indirect Light', 'Bright Light', 'Full Sun']
  const soilTypeOptions = ['Acidic', 'Neutral', 'Alkaline', 'Sandy', 'Humus']
  const toxicityOptions = ['Non-toxic', 'Mildly Toxic', 'Toxic', 'Highly Toxic']
  const growthRateOptions = ['Slow', 'Medium', 'Fast']
  const locationOptions = store.locations.length > 0 ? store.locations : ['Living Room Window', 'East Balcony', 'Study Corner', 'Bedroom']

  onMounted(async () => {
    await store.bootstrap()
    if (plant.value) {
      form.name = plant.value.name
      form.species = plant.value.species
      form.lightNeed = plant.value.lightNeed
      form.location = plant.value.location
      form.waterCycleDays = plant.value.waterCycleDays
      form.fertilizeCycleDays = plant.value.fertilizeCycleDays
      form.tempMin = plant.value.tempMin
      form.tempMax = plant.value.tempMax
      form.humidityMin = plant.value.humidityMin
      form.humidityMax = plant.value.humidityMax
      form.soilType = plant.value.soilType
      form.toxicity = plant.value.toxicity
      form.growthRate = plant.value.growthRate
    }
  })

  function goBack () {
    if (plant.value) {
      router.push(`/apps/flora-sense/plant/${plant.value.id}`)
      return
    }
    router.back()
  }

  function goHome () {
    router.push('/apps/flora-sense')
  }

  async function handleSave () {
    if (!formValid.value || saving.value || !plant.value) return

    if (!form.name.trim()) {
      showToast('Please enter plant nickname', 'info')
      return
    }

    if (!form.species.trim()) {
      showToast('Please enter species name', 'info')
      return
    }

    saving.value = true
    try {
      const updated = store.updatePlant(plantId.value, {
        name: form.name.trim(),
        species: form.species.trim(),
        lightNeed: form.lightNeed,
        location: form.location,
        waterCycleDays: Number(form.waterCycleDays),
        fertilizeCycleDays: Number(form.fertilizeCycleDays),
        tempMin: Number(form.tempMin),
        tempMax: Number(form.tempMax),
        humidityMin: Number(form.humidityMin),
        humidityMax: Number(form.humidityMax),
        soilType: form.soilType,
        toxicity: form.toxicity,
        growthRate: form.growthRate,
      })
      if (updated) {
        showToast('Plant information updated', 'success')
        setTimeout(() => {
          router.push(`/apps/flora-sense/plant/${plantId.value}`)
        }, 1000)
      } else {
        showToast('Update failed, please retry', 'info')
      }
    } catch (error) {
      showToast('Update failed: ' + (error.message || 'Unknown error'), 'info')
    } finally {
      saving.value = false
    }
  }
</script>

<style scoped>
.edit-plant-page {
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

.brand-header {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 10px 14px;
  background: linear-gradient(135deg, rgba(255,255,255,0.12) 0%, rgba(255,255,255,0.06) 100%);
  border-radius: 18px;
  border: 1px solid rgba(168, 236, 200, 0.25);
  backdrop-filter: blur(16px) saturate(200%);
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

.card {
  border: 1px solid rgba(168, 236, 200, 0.3);
  border-radius: 20px;
  background: linear-gradient(145deg, rgba(255, 255, 255, 0.12) 0%, rgba(255, 255, 255, 0.05) 100%);
  box-shadow: 0 18px 36px rgba(20, 50, 32, 0.26), inset 0 1px 0 rgba(255, 255, 255, 0.12), inset 0 -1px 0 rgba(0, 0, 0, 0.06);
  backdrop-filter: blur(12px) saturate(180%);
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
  font-size: clamp(18px, 3.5vw, 24px);
  font-weight: 600;
  letter-spacing: -0.02em;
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
  min-height: 44px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.btn:hover {
  background: rgba(255, 255, 255, 0.18);
  border-color: rgba(168, 236, 200, 0.55);
}

.btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.btn.primary {
  background: linear-gradient(135deg, rgba(122, 210, 158, 0.42) 0%, rgba(98, 188, 134, 0.32) 100%);
  border-color: rgba(168, 236, 200, 0.62);
  box-shadow: 0 4px 14px rgba(82, 183, 136, 0.22), inset 0 1px 0 rgba(255, 255, 255, 0.15);
}

.btn.primary:hover:not(:disabled) {
  background: linear-gradient(135deg, rgba(142, 225, 173, 0.48) 0%, rgba(112, 202, 148, 0.38) 100%);
  box-shadow: 0 6px 18px rgba(82, 183, 136, 0.32), inset 0 1px 0 rgba(255, 255, 255, 0.2);
}

.btn.ghost {
  background: rgba(255, 255, 255, 0.07);
}

.missing-card {
  padding: 24px;
  text-align: center;
}

.missing-card h2 {
  margin: 0 0 8px;
  font-size: 18px;
  color: #e8f8ef;
}

.missing-card p {
  margin: 0 0 16px;
  color: rgba(200, 248, 220, 0.8);
}

.edit-form {
  margin-top: 4px;
}

.form-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: 14px;
  margin-bottom: 14px;
}

.form-card {
  padding: 16px;
}

.form-card--wide {
  grid-column: 1 / -1;
}

.form-card h2 {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 0 0 16px;
  font-size: 15px;
  font-weight: 600;
  color: #e8f8ef;
}

.emoji {
  font-size: 18px;
}

.form-row {
  margin-bottom: 12px;
}

.form-row--double {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}

.form-hint {
  margin: 6px 0 0;
  font-size: 11px;
  color: rgba(200, 248, 220, 0.7);
  font-style: italic;
}

/* Preview Card */
.preview-card {
  padding: 16px;
  margin-top: 4px;
}

.preview-card h2 {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 0 0 16px;
  font-size: 15px;
  font-weight: 600;
  color: #e8f8ef;
}

.preview-content {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
  gap: 12px;
}

.preview-item {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 12px;
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(168, 236, 200, 0.2);
}

.preview-label {
  font-size: 11px;
  font-weight: 600;
  color: rgba(200, 248, 220, 0.7);
  text-transform: uppercase;
  letter-spacing: 0.06em;
}

.preview-value {
  font-size: 15px;
  font-weight: 600;
  color: #e8f8ef;
}

.preview-tag {
  display: inline-block;
  padding: 2px 8px;
  border-radius: 999px;
  background: rgba(125, 217, 158, 0.2);
  border: 1px solid rgba(125, 217, 158, 0.3);
  font-size: 12px;
}

/* Toast */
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

.toast-success {
  background: linear-gradient(145deg, #7dd99e 0%, #52b788 100%);
  color: #fff;
  border: 1px solid rgba(168, 236, 200, 0.4);
}

.toast-info {
  background: linear-gradient(145deg, #3d7bbf 0%, #2a5a8c 100%);
  color: #fff;
  border: 1px solid rgba(106, 176, 240, 0.3);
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

@media (max-width: 600px) {
  .page-head {
    grid-template-columns: 1fr;
  }

  .form-grid {
    grid-template-columns: 1fr;
  }
}
</style>
