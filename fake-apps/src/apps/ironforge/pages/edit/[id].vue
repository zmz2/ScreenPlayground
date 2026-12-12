<template>
  <section class="edit-page">
    <!-- Breadcrumb navigation -->
    <nav aria-label="Page navigation" class="breadcrumb-nav">
      <button class="breadcrumb-item" type="button" @click="goProjects">Project List</button>
      <span class="breadcrumb-sep">›</span>
      <button class="breadcrumb-item" type="button" @click="goProjectDetail">{{ workout?.name || 'Project' }}</button>
      <span class="breadcrumb-sep">›</span>
      <span class="breadcrumb-current">Edit Config</span>
    </nav>

    <header class="edit-header">
      <div class="header-center">
        <h1>Edit Training Project</h1>
        <p class="subline">Customize all training parameters to build your personalized plan</p>
      </div>
    </header>

    <p v-if="store.validationMessage" class="notice">{{ store.validationMessage }}</p>

    <v-form v-if="workout" ref="formRef" v-model="formValid" class="edit-form">
      <section class="edit-grid">
        <article class="edit-card edit-card--wide">
          <h2>
            <svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
              <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
              <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
            </svg>
            Basic Info
          </h2>
          <div class="form-row">
            <v-text-field
              v-model="form.name"
              density="comfortable"
              hide-details="auto"
              label="Project Name *"
              placeholder="e.g., Deadlift, Squat, Bench Press"
              :rules="[v => !!v || 'Please enter project name']"
              variant="outlined"
            />
          </div>
        </article>

        <article class="edit-card">
          <h2>
            <svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
              <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
            </svg>
            Goal Settings
          </h2>
          <div class="form-row">
            <v-text-field
              v-model.number="form.targetSets"
              density="comfortable"
              hide-details="auto"
              hint="Number of sets to complete daily"
              label="Target Sets *"
              :max="20"
              :min="1"
              :rules="[v => !!v || 'Please enter target sets', v => v >= 1 || 'Minimum 1 set']"
              type="number"
              variant="outlined"
            />
          </div>
          <div class="form-row">
            <v-text-field
              v-model.number="form.targetReps"
              density="comfortable"
              hide-details="auto"
              hint="Reps planned per set"
              label="Target Reps *"
              :max="30"
              :min="1"
              :rules="[v => !!v || 'Please enter target reps', v => v >= 1 || 'Minimum 1 rep']"
              type="number"
              variant="outlined"
            />
          </div>
        </article>

        <article class="edit-card">
          <h2>
            <svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
              <circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" />
            </svg>
            Weight Settings
          </h2>
          <div class="form-row">
            <v-text-field
              v-model.number="form.defaultWeight"
              density="comfortable"
              hide-details="auto"
              hint="Recommended starting weight"
              label="Default Weight (kg) *"
              :max="500"
              :min="0"
              :rules="[v => v !== '' || 'Please enter weight', v => v >= 0 || 'Weight cannot be negative']"
              step="0.5"
              type="number"
              variant="outlined"
            />
          </div>
          <div class="form-row">
            <v-text-field
              v-model.number="form.personalBest"
              density="comfortable"
              hide-details="auto"
              hint="Should not be less than default weight"
              label="Personal Best (kg)"
              :max="500"
              :min="0"
              :rules="[v => v >= form.defaultWeight || 'Personal best should not be less than default weight']"
              step="0.5"
              type="number"
              variant="outlined"
            />
          </div>
        </article>

        <article class="edit-card">
          <h2>
            <svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
              <path d="M12 2v20M2 12h20" />
            </svg>
            Rest Settings
          </h2>
          <div class="form-row">
            <v-text-field
              v-model.number="form.restDurationSec"
              density="comfortable"
              hide-details="auto"
              hint="Rest time between sets"
              label="Rest Between Sets (sec)"
              :max="240"
              :min="30"
              :rules="[v => v >= 30 || 'Minimum 30 seconds']"
              step="5"
              type="number"
              variant="outlined"
            />
          </div>
        </article>
      </section>

      <!-- Preview Card -->
      <article class="preview-card">
        <h2>
          <svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
            <circle cx="12" cy="12" r="3" />
          </svg>
          Config Preview
        </h2>
        <div class="preview-content">
          <div class="preview-item">
            <span class="preview-label">Project Name</span>
            <span class="preview-value">{{ form.name || 'Not Set' }}</span>
          </div>
          <div class="preview-item">
            <span class="preview-label">Training Plan</span>
            <span class="preview-value">{{ form.targetSets }} sets × {{ form.targetReps }} reps</span>
          </div>
          <div class="preview-item">
            <span class="preview-label">Suggested Weight</span>
            <span class="preview-value">{{ form.defaultWeight }} kg</span>
          </div>
          <div class="preview-item">
            <span class="preview-label">Personal Best</span>
            <span class="preview-value">{{ form.personalBest }} kg</span>
          </div>
          <div class="preview-item">
            <span class="preview-label">Rest Between Sets</span>
            <span class="preview-value">{{ form.restDurationSec }} sec</span>
          </div>
        </div>
      </article>

      <!-- Action Buttons -->
      <div class="action-row">
        <button class="ghost-btn" type="button" @click="goBack">
          Cancel
        </button>
        <button
          class="primary-btn"
          :disabled="!formValid || saving"
          :loading="saving"
          type="button"
          @click="handleSave"
        >
          <span v-if="saving" class="btn-spinner" />
          {{ saving ? 'Saving...' : 'Save Config' }}
        </button>
      </div>
    </v-form>

    <!-- Toast Notification -->
    <div v-if="toastText" class="ironforge-toast" :class="toastClass">
      <span>{{ toastText }}</span>
    </div>
  </section>
</template>

<script setup>
  import { computed, onMounted, reactive, ref } from 'vue'
  import { useRoute, useRouter } from 'vue-router'
  import { useIronforgeStore } from '@/apps/ironforge/stores/ironforge'

  const route = useRoute()
  const router = useRouter()
  const store = useIronforgeStore()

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

  const workoutId = computed(() => String(route.params.id || ''))
  const workout = computed(() => store.workouts.find(item => item.id === workoutId.value) || null)

  const form = reactive({
    name: '',
    targetSets: 5,
    targetReps: 5,
    defaultWeight: 100,
    personalBest: 150,
    restDurationSec: 90,
  })

  onMounted(async () => {
    await (store.sessionActive ? store.bootstrap() : store.startSession())
    if (!workout.value) {
      showToast('Project does not exist', 'info')
      setTimeout(() => {
        router.push('/apps/ironforge')
      }, 1000)
      return
    }
    // Load existing values
    form.name = workout.value.name
    form.targetSets = Number(workout.value.targetSets || 5)
    form.targetReps = Number(workout.value.targetReps || 5)
    form.defaultWeight = Number(workout.value.defaultWeight || 0)
    form.personalBest = Number(workout.value.personalBest || 0)
    form.restDurationSec = Number(workout.value.restDurationSec || 90)
  })

  function goBack () {
    router.back()
  }

  function goProjects () {
    router.push('/apps/ironforge')
  }

  function goProjectDetail () {
    if (workout.value) {
      router.push(`/apps/ironforge/project/${workout.value.id}`)
    } else {
      router.push('/apps/ironforge')
    }
  }

  async function handleSave () {
    if (!formValid.value || saving.value) return

    if (!form.name.trim()) {
      showToast('Please enter project name', 'info')
      return
    }

    // Logic validation
    if (form.personalBest < form.defaultWeight) {
      showToast('Personal best should not be less than default weight', 'info')
      return
    }

    saving.value = true
    try {
      await store.updateWorkout(workoutId.value, {
        name: form.name.trim(),
        targetSets: Number(form.targetSets),
        targetReps: Number(form.targetReps),
        defaultWeight: Number(form.defaultWeight),
        personalBest: Number(form.personalBest),
        restDurationSec: Number(form.restDurationSec),
      })
      showToast('Configuration saved', 'success')
      setTimeout(() => {
        router.push(`/apps/ironforge/project/${workoutId.value}`)
      }, 1000)
    } catch (error) {
      showToast('Save failed: ' + (error.message || 'Unknown error'), 'info')
    } finally {
      saving.value = false
    }
  }
</script>

<style scoped>
.edit-page {
  --bg: #080c14;
  --bg-card: #0d1520;
  --ink: #f0f4ff;
  --ink-secondary: #c8d4e8;
  --line: rgba(61, 123, 191, 0.1);
  --brand-ember: #c94000;
  --brand-flame: #e85a1b;
  --brand-glow: #ffb380;
  --brand-spark: #ff7a3d;
  --brand-steel: #3d7bbf;
  --brand-steel-light: #6ab0f0;
  --accent: var(--brand-flame);
  --accent-light: #1a1208;
  --forge-glow: rgba(232, 90, 27, 0.3);
  --text-secondary: #8a9bbf;
  --text-muted: #5a6a8a;
  --text-on-dark: #f0f4ff;
  --font-numeric: 'SF Mono', 'Roboto Mono', 'Consolas', monospace;
  --radius-sm: 8px;
  --radius-md: 12px;
  --radius-lg: 16px;
  --radius-xl: 20px;
  --shadow-card: 0 4px 24px rgba(0, 0, 0, 0.6), 0 2px 12px rgba(61, 123, 191, 0.06);
  --shadow-card-hover: 0 12px 40px rgba(0, 0, 0, 0.7), 0 4px 16px rgba(232, 90, 27, 0.15);
  min-height: calc(100vh - 24px);
  background: var(--bg);
  background-image:
    radial-gradient(ellipse at 20% 0%, rgba(61, 123, 191, 0.08) 0%, transparent 50%),
    radial-gradient(ellipse at 80% 100%, rgba(232, 90, 27, 0.06) 0%, transparent 50%);
  color: var(--ink);
  padding: 18px;
  padding-bottom: 80px;
  font-family: 'Segoe UI', 'PingFang SC', 'Microsoft YaHei', sans-serif;
}

.breadcrumb-nav {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 10px;
  padding: 8px 12px;
  border-radius: 10px;
  background: rgba(61, 123, 191, 0.08);
  border: 1px solid rgba(61, 123, 191, 0.12);
  flex-wrap: wrap;
}

.breadcrumb-item {
  background: none;
  border: none;
  color: var(--brand-steel-light);
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  padding: 4px 8px;
  border-radius: 6px;
  transition: all 0.2s ease;
  font-family: inherit;
}

.breadcrumb-item:hover {
  background: rgba(61, 123, 191, 0.15);
  color: var(--ink);
}

.breadcrumb-sep {
  color: var(--text-muted);
  font-size: 14px;
}

.breadcrumb-current {
  font-size: 12px;
  font-weight: 700;
  color: var(--brand-glow);
  padding: 4px 8px;
}

.edit-header {
  background: linear-gradient(160deg, #0a0f1a 0%, #0d1520 40%, #0a1018 100%);
  border: 1px solid rgba(61, 123, 191, 0.3);
  box-shadow: 0 8px 40px rgba(0, 0, 0, 0.7), 0 2px 12px rgba(61, 123, 191, 0.1);
  padding: 14px 18px;
  display: flex;
  justify-content: center;
  border-radius: var(--radius-xl);
  position: relative;
  overflow: hidden;
  margin-bottom: 18px;
}

.edit-header::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 3px;
  background: linear-gradient(90deg, var(--brand-steel), var(--brand-flame), var(--brand-glow), var(--brand-flame), var(--brand-steel));
  background-size: 200% 100%;
  animation: shimmer 2.5s ease-in-out infinite;
}

@keyframes shimmer {
  0%, 100% { background-position: 0% 50%; }
  50% { background-position: 100% 50%; }
}

.header-center {
  display: grid;
  gap: 4px;
  text-align: center;
}

h1 {
  margin: 0;
  font-size: clamp(18px, 3.5vw, 26px);
  font-weight: 800;
  background: linear-gradient(135deg, #ffd493 0%, #ffffff 40%, #ffd493 100%);
  background-size: 200% 100%;
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  animation: textShine 4s ease-in-out infinite;
}

@keyframes textShine {
  0%, 100% { background-position: 0% 50%; }
  50% { background-position: 100% 50%; }
}

.subline {
  margin: 0;
  font-size: 11px;
  letter-spacing: 0.04em;
  color: var(--text-secondary);
}

.notice {
  margin: 14px 0 0;
  border: 1px solid rgba(212, 72, 26, 0.3);
  background: linear-gradient(135deg, rgba(26, 10, 0, 0.9) 0%, rgba(40, 18, 8, 0.9) 100%);
  box-shadow: 0 2px 12px rgba(212, 72, 26, 0.1);
  padding: 12px 14px;
  font-size: 13px;
  border-radius: var(--radius-md);
  color: var(--brand-glow);
}

.edit-form {
  margin-top: 18px;
}

.edit-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14px;
  margin-bottom: 14px;
}

.edit-card {
  background: linear-gradient(145deg, #0d1520 0%, #080c14 100%);
  box-shadow: var(--shadow-card);
  padding: 18px;
  border-radius: var(--radius-lg);
  border: 1px solid rgba(61, 123, 191, 0.15);
  transition: transform 0.2s ease, box-shadow 0.2s ease;
  position: relative;
  overflow: hidden;
}

.edit-card::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 3px;
  background: linear-gradient(90deg, var(--brand-ember), var(--brand-spark));
}

.edit-card:hover {
  transform: translateY(-2px);
  box-shadow: var(--shadow-card-hover);
}

.edit-card--wide {
  grid-column: 1 / -1;
}

.edit-card h2 {
  display: flex;
  align-items: center;
  gap: 10px;
  margin: 0 0 16px;
  font-size: 14px;
  font-weight: 700;
  color: var(--brand-glow);
  text-transform: uppercase;
  letter-spacing: 0.08em;
}

.edit-card h2 svg {
  width: 20px;
  height: 20px;
}

.form-row {
  margin-bottom: 12px;
}

/* Preview Card */
.preview-card {
  background: linear-gradient(145deg, #0d1520 0%, #080c14 100%);
  box-shadow: var(--shadow-card);
  padding: 18px;
  border-radius: var(--radius-lg);
  border: 1px solid rgba(61, 123, 191, 0.15);
  margin-bottom: 18px;
}

.preview-card h2 {
  display: flex;
  align-items: center;
  gap: 10px;
  margin: 0 0 16px;
  font-size: 14px;
  font-weight: 700;
  color: var(--brand-glow);
  text-transform: uppercase;
  letter-spacing: 0.08em;
}

.preview-card h2 svg {
  width: 20px;
  height: 20px;
}

.preview-content {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: 12px;
}

.preview-item {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 12px;
  border-radius: var(--radius-sm);
  background: rgba(26, 18, 8, 0.6);
  border: 1px solid rgba(232, 124, 58, 0.12);
}

.preview-label {
  font-size: 11px;
  font-weight: 600;
  color: var(--text-muted);
  text-transform: uppercase;
  letter-spacing: 0.06em;
}

.preview-value {
  font-size: 16px;
  font-weight: 700;
  color: var(--brand-glow);
  font-family: var(--font-numeric);
}

.action-row {
  display: flex;
  gap: 12px;
  justify-content: flex-end;
}

.primary-btn,
.ghost-btn {
  font-family: inherit;
  cursor: pointer;
  padding: 14px 24px;
  border-radius: var(--radius-md);
  transition: all 0.25s cubic-bezier(0.34, 1.56, 0.64, 1);
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-height: 52px;
  font-size: 15px;
}

.primary-btn {
  background: linear-gradient(145deg, #ff6b35 0%, #e85a1b 40%, #c94000 100%);
  color: #fff;
  border: 1px solid rgba(255, 179, 128, 0.3);
  box-shadow: 0 4px 16px rgba(232, 90, 27, 0.4), inset 0 1px 0 rgba(255,255,255,0.25);
  position: relative;
  overflow: hidden;
}

.primary-btn::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 50%;
  background: linear-gradient(180deg, rgba(255,255,255,0.2) 0%, transparent 100%);
  pointer-events: none;
}

.primary-btn:hover {
  box-shadow: 0 12px 40px rgba(255, 107, 53, 0.65), 0 4px 12px rgba(0,0,0,0.2), inset 0 1px 0 rgba(255,255,255,0.3);
  transform: translateY(-3px);
}

.primary-btn:active {
  transform: translateY(2px) scale(0.96);
}

.primary-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
  pointer-events: none;
  transform: none !important;
  box-shadow: none !important;
}

.ghost-btn {
  background: rgba(61, 123, 191, 0.08);
  color: var(--brand-steel-light);
  border: 1.5px solid rgba(106, 176, 240, 0.35);
  box-shadow: none;
}

.ghost-btn:hover {
  background: rgba(74, 144, 217, 0.15);
  color: #fff;
  border-color: var(--brand-steel);
  transform: translateY(-2px);
  box-shadow: 0 6px 20px rgba(74, 144, 217, 0.2);
}

/* Toast */
.ironforge-toast {
  position: fixed;
  top: 80px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 9999;
  padding: 12px 24px;
  border-radius: var(--radius-md);
  font-size: 14px;
  font-weight: 600;
  animation: toastSlideIn 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.4);
  text-align: center;
  max-width: 90vw;
}

.toast-success {
  background: linear-gradient(145deg, #e86830 0%, #c94000 100%);
  color: #fff;
  border: 1px solid rgba(255, 179, 128, 0.3);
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

.btn-spinner {
  display: inline-block;
  width: 16px;
  height: 16px;
  border: 2px solid rgba(255, 255, 255, 0.3);
  border-top-color: #fff;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

@media (max-width: 900px) {
  .edit-grid {
    grid-template-columns: 1fr;
  }
}
</style>
