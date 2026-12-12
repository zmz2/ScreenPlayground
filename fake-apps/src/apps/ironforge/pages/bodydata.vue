<template>
  <section class="bodydata-page">
    <header class="bodydata-header">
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
        <h1>Body Metrics</h1>
        <p class="subline">Track weight, body fat, and measurements</p>
      </div>
      <button class="icon-btn" type="button" @click="showAddForm = !showAddForm">
        <svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
          <line x1="12" x2="12" y1="5" y2="19" />
          <line x1="5" x2="19" y1="12" y2="12" />
        </svg>
      </button>
    </header>

    <section v-if="latestRecord" class="current-stats">
      <article class="stat-pill">
        <p>Weight</p>
        <strong>{{ latestRecord.weight }} kg</strong>
      </article>
      <article class="stat-pill">
        <p>Body Fat</p>
        <strong>{{ latestRecord.bodyFat }}%</strong>
      </article>
      <article class="stat-pill">
        <p>Chest</p>
        <strong>{{ latestRecord.chest }} cm</strong>
      </article>
      <article class="stat-pill">
        <p>Waist</p>
        <strong>{{ latestRecord.waist }} cm</strong>
      </article>
    </section>

    <section v-if="showAddForm" class="form-card">
      <h2>Log New Data</h2>
      <div class="form-grid">
        <div class="form-field">
          <label>Date</label>
          <input v-model="formData.date" class="form-input" type="date">
        </div>
        <div class="form-field">
          <label>Weight (kg)</label>
          <input
            v-model.number="formData.weight"
            class="form-input"
            placeholder="75.0"
            step="0.1"
            type="number"
          >
        </div>
        <div class="form-field">
          <label>Body Fat (%)</label>
          <input
            v-model.number="formData.bodyFat"
            class="form-input"
            placeholder="15.0"
            step="0.1"
            type="number"
          >
        </div>
        <div class="form-field">
          <label>Chest (cm)</label>
          <input
            v-model.number="formData.chest"
            class="form-input"
            placeholder="100"
            step="0.5"
            type="number"
          >
        </div>
        <div class="form-field">
          <label>Waist (cm)</label>
          <input
            v-model.number="formData.waist"
            class="form-input"
            placeholder="80"
            step="0.5"
            type="number"
          >
        </div>
        <div class="form-field">
          <label>Hip (cm)</label>
          <input
            v-model.number="formData.hip"
            class="form-input"
            placeholder="98"
            step="0.5"
            type="number"
          >
        </div>
        <div class="form-field">
          <label>Arm (cm)</label>
          <input
            v-model.number="formData.arm"
            class="form-input"
            placeholder="36"
            step="0.5"
            type="number"
          >
        </div>
        <div class="form-field">
          <label>Thigh (cm)</label>
          <input
            v-model.number="formData.thigh"
            class="form-input"
            placeholder="56"
            step="0.5"
            type="number"
          >
        </div>
        <div class="form-field">
          <label>Calf (cm)</label>
          <input
            v-model.number="formData.calf"
            class="form-input"
            placeholder="38"
            step="0.5"
            type="number"
          >
        </div>
        <div class="form-field full">
          <label>Notes</label>
          <input v-model="formData.note" class="form-input" placeholder="Optional" type="text">
        </div>
      </div>
      <div class="form-actions">
        <button class="primary-btn" :disabled="saving" type="button" @click="saveRecord">
          <span v-if="saving" class="btn-spinner" />
          {{ saving ? 'Saving...' : 'Save' }}
        </button>
        <button class="ghost-btn" type="button" @click="showAddForm = false">Cancel</button>
      </div>
    </section>

    <section class="chart-card">
      <h2>Weight Trend (Last 10 Records)</h2>
      <div class="mini-chart">
        <div v-for="(record, idx) in recentRecords" :key="record.date" class="chart-bar-wrap">
          <div
            class="chart-bar"
            :style="{ height: barHeight(record.weight) + '%' }"
          />
          <span class="bar-label">{{ record.date.slice(5) }}</span>
          <span class="bar-value">{{ record.weight }}</span>
        </div>
      </div>
    </section>

    <section class="records-list">
      <h2>History</h2>
      <article v-for="record in records" :key="record.date" class="record-row">
        <div class="record-date">{{ record.date }}</div>
        <div class="record-metrics">
          <span class="metric"><strong>{{ record.weight }}</strong> kg</span>
          <span v-if="record.bodyFat" class="metric"><strong>{{ record.bodyFat }}%</strong> BF</span>
          <span v-if="record.chest" class="metric"><strong>{{ record.chest }}</strong> chest</span>
          <span v-if="record.waist" class="metric"><strong>{{ record.waist }}</strong> waist</span>
          <span v-if="record.arm" class="metric"><strong>{{ record.arm }}</strong> arm</span>
        </div>
        <div v-if="record.note" class="record-note">{{ record.note }}</div>
      </article>
    </section>

    <div v-if="toastText" class="ironforge-toast">{{ toastText }}</div>
  </section>
</template>

<script setup>
  import { computed, onMounted, ref } from 'vue'
  import { useRouter } from 'vue-router'
  import { fetchBodyData, saveBodyRecord } from '@/apps/ironforge/services/mockApi'
  import { useIronforgeStore } from '@/apps/ironforge/stores/ironforge'

  const router = useRouter()
  const store = useIronforgeStore()

  const records = ref([])
  const showAddForm = ref(false)
  const saving = ref(false)
  const toastText = ref('')
  let toastTimer = null

  const formData = ref({
    date: new Date().toISOString().slice(0, 10),
    weight: '',
    bodyFat: '',
    chest: '',
    waist: '',
    hip: '',
    arm: '',
    thigh: '',
    calf: '',
    note: '',
  })

  const latestRecord = computed(() => records.value.at(-1) || null)
  const recentRecords = computed(() => records.value.slice(-10))

  const minWeight = computed(() => {
    if (recentRecords.value.length === 0) return 70
    return Math.min(...recentRecords.value.map(r => r.weight)) - 2
  })
  const maxWeight = computed(() => {
    if (recentRecords.value.length === 0) return 85
    return Math.max(...recentRecords.value.map(r => r.weight)) + 2
  })

  function barHeight (weight) {
    const range = maxWeight.value - minWeight.value
    if (range === 0) return 50
    return Math.max(10, Math.min(100, ((weight - minWeight.value) / range) * 80 + 10))
  }

  function showToast (msg) {
    if (toastTimer) clearTimeout(toastTimer)
    toastText.value = msg
    toastTimer = setTimeout(() => {
      toastText.value = ''
    }, 2500)
  }

  async function saveRecord () {
    if (saving.value) return
    if (!formData.value.weight) {
      showToast('Please enter at least weight')
      return
    }
    saving.value = true
    try {
      const res = await saveBodyRecord(formData.value)
      if (res.ok) {
        records.value.push(res.record)
        showToast('Record saved')
        showAddForm.value = false
        formData.value = {
          date: new Date().toISOString().slice(0, 10),
          weight: '', bodyFat: '', chest: '', waist: '', hip: '',
          arm: '', thigh: '', calf: '', note: '',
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
    const res = await fetchBodyData()
    records.value = res.records || []
  })
</script>

<style scoped>
.bodydata-page {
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

.bodydata-header {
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

.bodydata-header::before {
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

.current-stats {
  margin-top: 18px;
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 10px;
}

.stat-pill {
  background: linear-gradient(145deg, #0d1520 0%, #080c14 100%);
  box-shadow: var(--shadow-card);
  padding: 14px 10px;
  border-radius: var(--radius-md);
  border: 1px solid rgba(61, 123, 191, 0.15);
  text-align: center;
}

.stat-pill p {
  margin: 0;
  font-size: 10px;
  color: var(--text-muted);
  text-transform: uppercase;
}

.stat-pill strong {
  font-size: clamp(18px, 3vw, 24px);
  font-weight: 800;
  color: var(--brand-glow);
  font-family: var(--font-numeric);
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
  grid-template-columns: repeat(3, 1fr);
  gap: 12px;
}

.form-field {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.form-field.full {
  grid-column: 1 / -1;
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
  font-family: var(--font-numeric);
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

.chart-card {
  margin-top: 18px;
  background: linear-gradient(145deg, #0d1520 0%, #080c14 100%);
  box-shadow: var(--shadow-card);
  padding: 20px;
  border-radius: var(--radius-lg);
  border: 1px solid rgba(61, 123, 191, 0.15);
  position: relative;
  overflow: hidden;
}

.chart-card::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 3px;
  background: linear-gradient(90deg, var(--brand-ember), var(--brand-spark));
}

.chart-card h2 {
  margin: 0 0 16px;
  font-size: 16px;
  font-weight: 700;
}

.mini-chart {
  display: flex;
  align-items: flex-end;
  gap: 8px;
  height: 120px;
  padding-top: 8px;
}

.chart-bar-wrap {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  height: 100%;
  justify-content: flex-end;
}

.chart-bar {
  width: 100%;
  min-height: 8px;
  border-radius: 4px 4px 0 0;
  background: linear-gradient(180deg, var(--brand-glow), var(--brand-ember));
  transition: height 0.4s ease;
}

.bar-label {
  font-size: 9px;
  color: var(--text-muted);
  white-space: nowrap;
}

.bar-value {
  font-size: 10px;
  font-weight: 700;
  color: var(--brand-glow);
  font-family: var(--font-numeric);
}

.records-list {
  margin-top: 18px;
}

.records-list h2 {
  margin: 0 0 12px;
  font-size: 16px;
  font-weight: 700;
}

.record-row {
  background: linear-gradient(145deg, #0d1520 0%, #080c14 100%);
  box-shadow: var(--shadow-card);
  padding: 14px;
  border-radius: var(--radius-md);
  border: 1px solid rgba(61, 123, 191, 0.1);
  margin-bottom: 8px;
}

.record-date {
  font-size: 12px;
  color: var(--text-muted);
  margin-bottom: 6px;
}

.record-metrics {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}

.metric {
  font-size: 13px;
  color: var(--text-secondary);
}

.metric strong {
  color: var(--brand-glow);
  font-family: var(--font-numeric);
  font-weight: 700;
}

.record-note {
  margin-top: 6px;
  font-size: 11px;
  color: var(--text-muted);
  font-style: italic;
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
  .current-stats {
    grid-template-columns: repeat(2, 1fr);
  }
  .form-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}
</style>
