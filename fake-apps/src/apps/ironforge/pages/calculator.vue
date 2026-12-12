<template>
  <section class="calculator-page">
    <header class="calc-header">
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
        <h1>1RM Calculator</h1>
        <p class="subline">Estimate your maximum single-rep weight based on weight and reps</p>
      </div>
      <div class="header-spacer" />
    </header>

    <section class="input-card">
      <h2>Input Data</h2>
      <div class="input-row">
        <label class="input-label">Weight (kg)</label>
        <input
          v-model.number="weight"
          class="numeric-input"
          max="500"
          min="0"
          placeholder="100"
          type="number"
        >
      </div>
      <div class="input-row">
        <label class="input-label">Reps</label>
        <input
          v-model.number="reps"
          class="numeric-input"
          max="30"
          min="1"
          placeholder="5"
          type="number"
        >
      </div>
      <div class="input-row">
        <label class="input-label">Formula</label>
        <select v-model="formula" class="select-input">
          <option value="epley">Epley (Most Common)</option>
          <option value="brzycki">Brzycki</option>
          <option value="lander">Lander</option>
          <option value="mayhew">Mayhew</option>
        </select>
      </div>
      <button
        class="calc-btn"
        :disabled="!canCalc || calculating"
        type="button"
        @click="calculate"
      >
        <span v-if="calculating" class="btn-spinner" />
        {{ calculating ? 'Calculating...' : 'Calculate 1RM' }}
      </button>
    </section>

    <section v-if="result" class="result-section">
      <div class="one-rm-display">
        <p class="result-label">Predicted 1RM</p>
        <strong class="one-rm-value">{{ result.oneRM }}</strong>
        <span class="unit">kg</span>
        <p class="formula-label">{{ formulaLabel }}</p>
      </div>

      <div class="percent-table">
        <h3>Training Percentage Guide</h3>
        <table class="table">
          <thead>
            <tr>
              <th>Percentage</th>
              <th>Weight (kg)</th>
              <th>Suggested Use</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="pct in result.percentages" :key="pct.percentage">
              <td class="pct-cell">{{ pct.percentage }}%</td>
              <td class="weight-cell">{{ pct.weight }}</td>
              <td class="usage-cell">{{ getUsage(pct.percentage) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  </section>
</template>

<script setup>
  import { computed, onMounted, ref } from 'vue'
  import { useRouter } from 'vue-router'
  import { calculate1RM } from '@/apps/ironforge/services/mockApi'
  import { useIronforgeStore } from '@/apps/ironforge/stores/ironforge'

  const router = useRouter()
  const store = useIronforgeStore()

  const weight = ref(100)
  const reps = ref(5)
  const formula = ref('epley')
  const result = ref(null)
  const calculating = ref(false)

  const canCalc = computed(() => weight.value > 0 && reps.value > 0 && reps.value <= 30)

  const formulaLabel = computed(() => {
    const map = { epley: 'Epley', brzycki: 'Brzycki', lander: 'Lander', mayhew: 'Mayhew' }
    return map[formula.value] || 'Epley'
  })

  function getUsage (pct) {
    if (pct >= 90) return 'Max testing'
    if (pct >= 85) return 'Strength training'
    if (pct >= 80) return 'Strength/Hypertrophy'
    if (pct >= 75) return 'Hypertrophy'
    if (pct >= 70) return 'Hypertrophy/Endurance'
    if (pct >= 65) return 'Skill training'
    if (pct >= 60) return 'Warm-up/Skill'
    return 'Warm-up'
  }

  async function calculate () {
    if (!canCalc.value || calculating.value) return
    calculating.value = true
    try {
      result.value = await calculate1RM(weight.value, reps.value, formula.value)
    } finally {
      calculating.value = false
    }
  }

  function goBack () {
    router.push('/apps/ironforge')
  }

  onMounted(async () => {
    await store.bootstrap()
  })
</script>

<style scoped>
.calculator-page {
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

.calc-header {
  background: linear-gradient(160deg, #0a0f1a 0%, #0d1520 40%, #0a1018 100%);
  border: 1px solid rgba(61, 123, 191, 0.3);
  box-shadow: 0 8px 40px rgba(0, 0, 0, 0.7), 0 2px 12px rgba(61, 123, 191, 0.1);
  padding: 14px 18px;
  display: grid;
  grid-template-columns: auto 1fr auto;
  align-items: center;
  gap: 12px;
  border-radius: var(--radius-xl);
  position: relative;
  overflow: hidden;
}

.calc-header::before {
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

.header-spacer {
  width: 44px;
}

.input-card {
  margin-top: 18px;
  background: linear-gradient(145deg, #0d1520 0%, #080c14 100%);
  box-shadow: var(--shadow-card);
  padding: 20px;
  border-radius: var(--radius-lg);
  border: 1px solid rgba(61, 123, 191, 0.15);
  position: relative;
  overflow: hidden;
}

.input-card::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 3px;
  background: linear-gradient(90deg, var(--brand-ember), var(--brand-spark), var(--brand-glow));
}

.input-card h2 {
  margin: 0 0 16px;
  font-size: 18px;
  font-weight: 700;
  color: var(--ink);
}

.input-row {
  margin-bottom: 14px;
}

.input-label {
  display: block;
  font-size: 12px;
  font-weight: 600;
  color: var(--text-muted);
  margin-bottom: 6px;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.numeric-input,
.select-input {
  width: 100%;
  padding: 12px 14px;
  border-radius: var(--radius-md);
  border: 1px solid rgba(61, 123, 191, 0.2);
  background: rgba(26, 18, 8, 0.9);
  color: var(--ink);
  font-family: var(--font-numeric);
  font-size: 18px;
  font-weight: 700;
  transition: border-color 0.2s ease;
  min-height: 48px;
}

.select-input {
  font-family: inherit;
  font-size: 14px;
  font-weight: 600;
}

.numeric-input:focus,
.select-input:focus {
  outline: none;
  border-color: var(--brand-spark);
  box-shadow: 0 0 0 3px rgba(255, 122, 61, 0.15);
}

.calc-btn {
  width: 100%;
  padding: 14px;
  border-radius: var(--radius-md);
  background: linear-gradient(145deg, #ff6b35 0%, #e85a1b 40%, #c94000 100%);
  color: #fff;
  border: 1px solid rgba(255, 179, 128, 0.3);
  font-family: inherit;
  font-size: 16px;
  font-weight: 700;
  cursor: pointer;
  transition: all 0.25s ease;
  min-height: 48px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  box-shadow: 0 4px 16px rgba(232, 90, 27, 0.35);
}

.calc-btn:hover:not(:disabled) {
  box-shadow: 0 12px 40px rgba(255, 107, 53, 0.65);
  transform: translateY(-2px);
}

.calc-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.result-section {
  margin-top: 18px;
  display: grid;
  gap: 18px;
}

.one-rm-display {
  background: linear-gradient(145deg, #0d1520 0%, #080c14 100%);
  box-shadow: var(--shadow-card);
  padding: 28px 20px;
  border-radius: var(--radius-lg);
  border: 1px solid rgba(232, 124, 58, 0.3);
  text-align: center;
  position: relative;
  overflow: hidden;
}

.one-rm-display::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 3px;
  background: linear-gradient(90deg, var(--brand-ember), var(--brand-glow), var(--brand-spark));
}

.result-label {
  margin: 0;
  font-size: 12px;
  color: var(--text-muted);
  text-transform: uppercase;
  letter-spacing: 0.1em;
}

.one-rm-value {
  display: block;
  font-size: clamp(48px, 10vw, 72px);
  font-weight: 900;
  color: var(--brand-glow);
  font-family: var(--font-numeric);
  line-height: 1.1;
  text-shadow: 0 0 24px rgba(255, 179, 128, 0.3);
}

.unit {
  font-size: 18px;
  color: var(--text-secondary);
  font-weight: 600;
}

.formula-label {
  margin: 8px 0 0;
  font-size: 12px;
  color: var(--text-muted);
}

.percent-table {
  background: linear-gradient(145deg, #0d1520 0%, #080c14 100%);
  box-shadow: var(--shadow-card);
  padding: 20px;
  border-radius: var(--radius-lg);
  border: 1px solid rgba(61, 123, 191, 0.15);
  position: relative;
  overflow: hidden;
}

.percent-table::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 3px;
  background: linear-gradient(90deg, var(--brand-ember), var(--brand-spark));
}

.percent-table h3 {
  margin: 0 0 14px;
  font-size: 16px;
  font-weight: 700;
  color: var(--ink);
}

.table {
  width: 100%;
  border-collapse: collapse;
}

.table th {
  font-size: 11px;
  font-weight: 600;
  color: var(--text-muted);
  text-transform: uppercase;
  letter-spacing: 0.05em;
  padding: 8px 6px;
  text-align: left;
  border-bottom: 1px solid rgba(61, 123, 191, 0.15);
}

.table td {
  padding: 10px 6px;
  font-size: 14px;
  border-bottom: 1px solid rgba(61, 123, 191, 0.08);
}

.pct-cell {
  font-weight: 700;
  color: var(--brand-glow);
  font-family: var(--font-numeric);
}

.weight-cell {
  font-weight: 700;
  color: var(--ink);
  font-family: var(--font-numeric);
}

.usage-cell {
  color: var(--text-secondary);
  font-size: 12px;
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
</style>
