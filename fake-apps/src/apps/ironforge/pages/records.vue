<template>
  <section class="records-page">
    <header class="records-header">
      <button class="icon-btn" type="button" @click="goBack">
        <svg
          fill="none"
          stroke="currentColor"
          stroke-linecap="round"
          stroke-linejoin="round"
          stroke-width="2.5"
          viewBox="0 0 24 24"
        >
          <polyline points="15 18 9 12 15 6" />
        </svg>
      </button>
      <div class="header-center">
        <h1>Personal Records</h1>
        <p class="subline">Your strength milestones</p>
      </div>
      <button class="icon-btn" type="button" @click="showAddForm = !showAddForm">
        <svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
          <line x1="12" x2="12" y1="5" y2="19" />
          <line x1="5" x2="19" y1="12" y2="12" />
        </svg>
      </button>
    </header>

    <section class="pr-strip">
      <div v-for="pr in topPRs" :key="pr.exerciseId" class="pr-pill">
        <span class="pr-icon">🏆</span>
        <strong>{{ pr.isBodyweight ? pr.reps + ' reps' : pr.weight + ' kg' }}</strong>
        <span>{{ pr.exerciseName }}</span>
      </div>
    </section>

    <section v-if="showAddForm" class="form-card">
      <h2>Add New Record</h2>
      <div class="form-grid">
        <div class="form-field">
          <label>Exercise Name</label>
          <input v-model="formData.exerciseName" class="form-input" placeholder="Deadlift" type="text">
        </div>
        <div class="form-field">
          <label>Weight (kg)</label>
          <input
            v-model.number="formData.weight"
            class="form-input"
            placeholder="100"
            step="0.5"
            type="number"
          >
        </div>
        <div class="form-field">
          <label>Reps</label>
          <input v-model.number="formData.reps" class="form-input" placeholder="5" type="number">
        </div>
        <div class="form-field">
          <label>Date</label>
          <input v-model="formData.date" class="form-input" type="date">
        </div>
        <div class="form-field">
          <label>Notes</label>
          <input v-model="formData.note" class="form-input" placeholder="Easily completed" type="text">
        </div>
        <div class="form-field">
          <label>Bodyweight Exercise</label>
          <select v-model="formData.isBodyweight" class="form-input">
            <option :value="false">No</option>
            <option :value="true">Yes</option>
          </select>
        </div>
      </div>
      <div class="form-actions">
        <button class="primary-btn" :disabled="saving" type="button" @click="savePR">
          <span v-if="saving" class="btn-spinner" />
          {{ saving ? 'Saving...' : 'Save Record' }}
        </button>
        <button class="ghost-btn" type="button" @click="showAddForm = false">Cancel</button>
      </div>
    </section>

    <section class="pr-list">
      <article v-for="pr in records" :key="pr.exerciseId" class="pr-card">
        <div class="pr-left">
          <div class="pr-badge">
            <span class="pr-trophy">🏆</span>
          </div>
          <div class="pr-info">
            <h3>{{ pr.exerciseName }}</h3>
            <p class="pr-value">
              <template v-if="pr.isBodyweight">
                {{ pr.reps }} reps
              </template>
              <template v-else>
                {{ pr.weight }} kg × {{ pr.reps }} reps
              </template>
            </p>
            <p class="pr-date">{{ pr.date }} <span v-if="pr.note">· {{ pr.note }}</span></p>
          </div>
        </div>
        <div class="pr-right">
          <span v-if="pr.oneRM" class="one-rm-tag">{{ pr.oneRM }} kg 1RM</span>
        </div>
      </article>
    </section>

    <div v-if="toastText" class="ironforge-toast">{{ toastText }}</div>
  </section>
</template>

<script setup>
  import { computed, onMounted, ref } from 'vue'
  import { useRouter } from 'vue-router'
  import { fetchPersonalRecords, updatePR } from '@/apps/ironforge/services/mockApi'
  import { useIronforgeStore } from '@/apps/ironforge/stores/ironforge'

  const router = useRouter()
  const store = useIronforgeStore()

  const records = ref([])
  const showAddForm = ref(false)
  const saving = ref(false)
  const toastText = ref('')
  let toastTimer = null

  const formData = ref({
    exerciseName: '',
    weight: '',
    reps: '',
    date: new Date().toISOString().slice(0, 10),
    note: '',
    isBodyweight: false,
  })

  const topPRs = computed(() => records.value.slice(0, 4))

  function showToast (msg) {
    if (toastTimer) clearTimeout(toastTimer)
    toastText.value = msg
    toastTimer = setTimeout(() => {
      toastText.value = ''
    }, 2500)
  }

  async function savePR () {
    if (saving.value) return
    if (!formData.value.exerciseName || !formData.value.reps) {
      showToast('Please enter exercise name and reps')
      return
    }
    saving.value = true
    try {
      const res = await updatePR(formData.value)
      if (res.ok) {
        records.value.unshift(res.record)
        showToast('Personal record updated!')
        showAddForm.value = false
        formData.value = {
          exerciseName: '', weight: '', reps: '',
          date: new Date().toISOString().slice(0, 10), note: '', isBodyweight: false,
        }
      }
    } finally {
      saving.value = false
    }
  }

  function goBack () {
    router.push('/apps/ironforge')
  }

  onMounted(async () => {
    await store.bootstrap()
    const res = await fetchPersonalRecords()
    records.value = res.records || []
  })
</script>

<style scoped>
.records-page {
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
  --text-secondary: #8a9bbf;
  --text-muted: #5a6a8a;
  --font-numeric: 'SF Mono', 'Roboto Mono', 'Consolas', monospace;
  --radius-sm: 8px;
  --radius-md: 12px;
  --radius-lg: 16px;
  --radius-xl: 20px;
  --shadow-card: 0 4px 20px rgba(0, 0, 0, 0.5), 0 2px 8px rgba(61, 123, 191, 0.06);
  min-height: calc(100vh - 24px);
  padding: 18px;
  padding-bottom: 80px;
  color: var(--ink);
  background: var(--bg);
  background-image:
    radial-gradient(ellipse at 20% 0%, rgba(61, 123, 191, 0.08) 0%, transparent 50%),
    radial-gradient(ellipse at 80% 100%, rgba(232, 90, 27, 0.06) 0%, transparent 50%);
  font-family: 'Segoe UI', 'PingFang SC', 'Microsoft YaHei', sans-serif;
}

.records-header {
  background: linear-gradient(160deg, #0a0f1a 0%, #0d1520 40%, #0a1018 100%);
  border: 1px solid rgba(61, 123, 191, 0.3);
  box-shadow: 0 8px 40px rgba(0, 0, 0, 0.7);
  padding: 14px 18px;
  display: grid;
  grid-template-columns: auto 1fr auto;
  align-items: center;
  gap: 12px;
  border-radius: var(--radius-xl);
  position: relative;
  overflow: hidden;
}

.records-header::before {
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

.icon-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 44px;
  height: 44px;
  border-radius: var(--radius-md);
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(232, 124, 58, 0.25);
  color: rgba(247, 233, 191, 0.8);
  cursor: pointer;
  transition: all 0.2s ease;
  flex-shrink: 0;
}

.icon-btn:hover {
  background: rgba(232, 124, 58, 0.15);
  border-color: rgba(232, 124, 58, 0.4);
  color: #ffd493;
  transform: scale(1.05);
}

.icon-btn svg {
  width: 22px;
  height: 22px;
}

.header-center {
  display: grid;
  justify-items: center;
  gap: 4px;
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
  color: var(--text-secondary);
}

.pr-strip {
  margin-top: 18px;
  display: flex;
  gap: 10px;
  overflow-x: auto;
  padding-bottom: 4px;
}

.pr-pill {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  padding: 14px 18px;
  background: linear-gradient(145deg, rgba(42, 26, 10, 0.95) 0%, rgba(20, 14, 8, 0.98) 100%);
  border-radius: var(--radius-lg);
  border: 1px solid rgba(255, 212, 147, 0.2);
  min-width: 100px;
  flex-shrink: 0;
}

.pr-icon {
  font-size: 22px;
}

.pr-pill strong {
  font-size: 18px;
  font-weight: 800;
  color: var(--brand-glow);
  font-family: var(--font-numeric);
}

.pr-pill span {
  font-size: 11px;
  color: var(--text-muted);
}

.form-card {
  margin-top: 18px;
  background: linear-gradient(145deg, #0d1520 0%, #080c14 100%);
  box-shadow: var(--shadow-card);
  padding: 20px;
  border-radius: var(--radius-lg);
  border: 1px solid rgba(61, 123, 191, 0.15);
  position: relative;
  overflow: hidden;
}

.form-card::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 3px;
  background: linear-gradient(90deg, var(--brand-ember), var(--brand-spark), var(--brand-glow));
}

.form-card h2 {
  margin: 0 0 16px;
  font-size: 16px;
  font-weight: 700;
}

.form-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 12px;
}

.form-field {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.form-field label {
  font-size: 11px;
  font-weight: 600;
  color: var(--text-muted);
}

.form-input {
  padding: 10px 12px;
  border-radius: var(--radius-sm);
  border: 1px solid rgba(61, 123, 191, 0.2);
  background: rgba(26, 18, 8, 0.9);
  color: var(--ink);
  font-family: inherit;
  font-size: 14px;
  min-height: 44px;
}

.form-input:focus {
  outline: none;
  border-color: var(--brand-spark);
}

.form-actions {
  margin-top: 16px;
  display: flex;
  gap: 10px;
}

.primary-btn {
  font-family: inherit;
  cursor: pointer;
  padding: 12px 24px;
  min-height: 44px;
  font-size: 14px;
  font-weight: 600;
  border-radius: var(--radius-md);
  background: linear-gradient(145deg, #ff6b35 0%, #e85a1b 40%, #c94000 100%);
  color: #fff;
  border: 1px solid rgba(255, 179, 128, 0.3);
  box-shadow: 0 4px 16px rgba(232, 90, 27, 0.35);
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  flex: 1;
}

.primary-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.ghost-btn {
  font-family: inherit;
  cursor: pointer;
  padding: 12px 24px;
  min-height: 44px;
  font-size: 14px;
  font-weight: 600;
  border-radius: var(--radius-md);
  background: rgba(255, 255, 255, 0.05);
  color: var(--text-secondary);
  border: 1px solid rgba(232, 124, 58, 0.2);
}

.pr-list {
  margin-top: 18px;
  display: grid;
  gap: 12px;
}

.pr-card {
  background: linear-gradient(145deg, #0d1520 0%, #080c14 100%);
  box-shadow: var(--shadow-card);
  padding: 16px;
  border-radius: var(--radius-lg);
  border: 1px solid rgba(61, 123, 191, 0.15);
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  position: relative;
  overflow: hidden;
}

.pr-card::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  width: 4px;
  height: 100%;
  background: linear-gradient(180deg, var(--brand-glow), var(--brand-ember));
}

.pr-left {
  display: flex;
  align-items: center;
  gap: 14px;
  flex: 1;
}

.pr-badge {
  width: 48px;
  height: 48px;
  border-radius: var(--radius-md);
  background: linear-gradient(145deg, rgba(255, 212, 147, 0.15) 0%, rgba(232, 104, 48, 0.08) 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.pr-trophy {
  font-size: 24px;
}

.pr-info h3 {
  margin: 0;
  font-size: 16px;
  font-weight: 700;
  color: var(--ink);
}

.pr-value {
  margin: 2px 0 0;
  font-size: 18px;
  font-weight: 800;
  color: var(--brand-glow);
  font-family: var(--font-numeric);
}

.pr-date {
  margin: 2px 0 0;
  font-size: 11px;
  color: var(--text-muted);
}

.one-rm-tag {
  padding: 6px 12px;
  border-radius: 20px;
  background: rgba(61, 123, 191, 0.15);
  color: var(--brand-steel-light);
  font-size: 13px;
  font-weight: 700;
  font-family: var(--font-numeric);
  white-space: nowrap;
}

.btn-spinner {
  display: inline-block;
  width: 14px;
  height: 14px;
  border: 2.5px solid rgba(255, 255, 255, 0.3);
  border-top-color: #fff;
  border-radius: 50%;
  animation: spin 0.7s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.ironforge-toast {
  position: fixed;
  top: 80px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 9999;
  padding: 12px 24px;
  border-radius: 12px;
  font-size: 14px;
  font-weight: 600;
  background: linear-gradient(145deg, #e86830 0%, #c94000 100%);
  color: #fff;
  border: 1px solid rgba(255, 179, 128, 0.3);
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.4);
  animation: toastSlideIn 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
  max-width: 90vw;
}

@keyframes toastSlideIn {
  from { opacity: 0; transform: translateX(-50%) translateY(-20px); }
  to { opacity: 1; transform: translateX(-50%) translateY(0); }
}

@media (max-width: 600px) {
  .pr-strip {
    grid-template-columns: repeat(2, 1fr);
  }
  .form-grid {
    grid-template-columns: 1fr;
  }
  .pr-card {
    flex-direction: column;
    align-items: flex-start;
  }
  .pr-right {
    align-self: flex-end;
  }
}
</style>
