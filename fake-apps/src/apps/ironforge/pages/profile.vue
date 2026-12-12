<template>
  <section class="profile-page">
    <header class="profile-header">
      <div class="header-flame">
        <svg viewBox="0 0 40 40">
          <path class="flame" d="M20 4 C14 12, 8 16, 12 26 C6 20, 2 24, 6 34 C12 26, 16 30, 20 36 C24 30, 28 26, 34 34 C38 24, 34 20, 28 26 C32 16, 26 12, 20 4Z" />
        </svg>
      </div>
      <button class="icon-btn" data-testid="ironforge-nav-dashboard" type="button" @click="goProjects">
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
        <h1>Profile</h1>
        <p>Manage training preferences and goals</p>
      </div>
      <div class="header-glow" />
    </header>

    <section class="profile-showcase">
      <div class="profile-avatar">
        <div class="avatar-ring">
          <svg viewBox="0 0 80 80">
            <defs>
              <linearGradient
                id="avatarGrad"
                x1="0%"
                x2="100%"
                y1="0%"
                y2="100%"
              >
                <stop offset="0%" stop-color="#e85a1b" />
                <stop offset="50%" stop-color="#ff7a3d" />
                <stop offset="100%" stop-color="#ffd93d" />
              </linearGradient>
            </defs>
            <circle
              cx="40"
              cy="40"
              fill="none"
              r="36"
              stroke="url(#avatarGrad)"
              stroke-width="4"
            />
          </svg>
          <div class="avatar-icon">
            <svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
              <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
              <circle cx="12" cy="7" r="4" />
            </svg>
          </div>
        </div>
      </div>
      <div class="profile-info">
        <h2>Ironforge Trainee</h2>
        <p>Strength training for {{ trainingDays }} days</p>
      </div>
    </section>

    <section class="stats-summary">
      <article class="stat-card">
        <div class="stat-icon">
          <svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
            <polyline points="20 6 9 17 4 12" />
          </svg>
        </div>
        <div class="stat-data">
          <strong>{{ store.totalTodaySets }}</strong>
          <span>Today's Sets</span>
        </div>
      </article>
      <article class="stat-card">
        <div class="stat-icon">
          <svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
            <path d="M12 2v20M2 12h20" />
          </svg>
        </div>
        <div class="stat-data">
          <strong>{{ store.totalVolume }}</strong>
          <span>Total Volume</span>
        </div>
      </article>
      <article class="stat-card accent">
        <div class="stat-icon">
          <svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
            <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
          </svg>
        </div>
        <div class="stat-data">
          <strong>{{ store.topPersonalBest }}</strong>
          <span>Best PR (kg)</span>
        </div>
      </article>
    </section>

    <section class="settings-card">
      <h2>
        <svg
          class="section-icon"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          viewBox="0 0 24 24"
        >
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
        </svg>
        Training Preferences
      </h2>
      <div class="setting-row">
        <div class="setting-label">
          <span class="setting-title">Default Rest Duration</span>
          <span class="setting-value">{{ store.session.restDurationSec }} sec</span>
        </div>
        <div class="rest-adjust">
          <button class="ghost-btn small" :disabled="adjustingRest" type="button" @click="handleRestAdjust(-15)">
            <span v-if="adjustingRest" class="btn-spinner-sm" />{{ adjustingRest ? '' : '-15' }}
          </button>
          <button class="ghost-btn small" :disabled="adjustingRest" type="button" @click="handleRestAdjust(15)">
            <span v-if="adjustingRest" class="btn-spinner-sm" />{{ adjustingRest ? '' : '+15' }}
          </button>
        </div>
      </div>
      <div class="setting-row">
        <div class="setting-label">
          <span class="setting-title">Weight Increment</span>
          <span class="setting-value">2.5 kg</span>
        </div>
      </div>
      <div class="setting-row">
        <div class="setting-label">
          <span class="setting-title">Reps Increment</span>
          <span class="setting-value">1 rep</span>
        </div>
      </div>
    </section>

    <section class="actions-card">
      <h2>
        <svg
          class="section-icon"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          viewBox="0 0 24 24"
        >
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <polyline points="14 2 14 8 20 8" />
        </svg>
        Actions
      </h2>
      <div class="action-buttons">
        <button class="ghost-btn full-width" type="button" @click="goHistory">
          <svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
            <circle cx="12" cy="12" r="10" />
            <polyline points="12 6 12 12 16 14" />
          </svg>
          Training History
        </button>
        <button class="ghost-btn full-width" type="button" @click="goStats">
          <svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
            <line x1="18" x2="18" y1="20" y2="10" />
            <line x1="12" x2="12" y1="20" y2="4" />
            <line x1="6" x2="6" y1="20" y2="14" />
          </svg>
          Statistics
        </button>
        <button class="danger-btn full-width" type="button" @click="confirmReset">
          <svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
            <polyline points="3 6 5 6 21 6" />
            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
          </svg>
          Reset Today's Progress
        </button>
      </div>
    </section>

    <div v-if="showConfirmReset" class="confirm-overlay" @click.self="cancelReset">
      <div class="confirm-box">
        <div class="confirm-icon">
          <svg fill="none" viewBox="0 0 48 48">
            <circle
              cx="24"
              cy="24"
              opacity="0.3"
              r="20"
              stroke="currentColor"
              stroke-width="3"
            />
            <path d="M24 14v12M24 32v4" stroke="currentColor" stroke-linecap="round" stroke-width="3" />
          </svg>
        </div>
        <h3>Confirm Reset</h3>
        <p>Are you sure you want to clear all training progress for today? This action cannot be undone.</p>
        <div class="confirm-actions">
          <button class="ghost-btn" type="button" @click="cancelReset">Cancel</button>
          <button class="danger-btn" :disabled="resetting" type="button" @click="doReset">
            <span v-if="resetting" class="btn-spinner" />{{ resetting ? 'Resetting...' : 'Confirm Reset' }}
          </button>
        </div>
      </div>
    </div>

    <IronforgeBottomNav />
  </section>
</template>

<script setup>
  import { computed, onMounted, ref } from 'vue'
  import { useRouter } from 'vue-router'
  import IronforgeBottomNav from '@/apps/ironforge/components/IronforgeBottomNav.vue'
  import { useIronforgeStore } from '@/apps/ironforge/stores/ironforge'

  const router = useRouter()
  const store = useIronforgeStore()
  const showConfirmReset = ref(false)
  const resetting = ref(false)
  const adjustingRest = ref(false)
  let restTimer = null

  function handleRestAdjust (delta) {
    if (adjustingRest.value) return
    adjustingRest.value = true
    store.setRestDuration(store.session.restDurationSec + delta)
    clearTimeout(restTimer)
    restTimer = setTimeout(() => {
      adjustingRest.value = false
    }, 300)
  }

  const trainingDays = computed(() => {
    return Math.max(1, store.actionHistory.length + 1)
  })

  onMounted(async () => {
    await store.bootstrap()
  })

  function goProjects () {
    router.push('/apps/ironforge')
  }

  function goStats () {
    router.push('/apps/ironforge/stats')
  }

  function goHistory () {
    router.push('/apps/ironforge/history')
  }

  function adjustRest (delta) {
    store.setRestDuration(store.session.restDurationSec + delta)
  }

  function confirmReset () {
    showConfirmReset.value = true
  }

  function cancelReset () {
    showConfirmReset.value = false
  }

  async function doReset () {
    if (resetting.value) return
    resetting.value = true
    try {
      await store.resetToday()
      showConfirmReset.value = false
    } finally {
      resetting.value = false
    }
  }
</script>

<style scoped>
.profile-page {
  --bg: #080c14;
  --bg-card: #0d1520;
  --ink: #f0f4ff;
  --ink-secondary: #c8d4e8;
  --line: rgba(61, 123, 191, 0.1);
  --brand-ember: #c94000;
  --brand-flame: #e85a1b;
  --brand-glow: #ffb380;
  --brand-spark: #ff7a3d;
  --accent: var(--brand-flame);
  --accent-light: #1a1208;
  --card-bg: #0d1520;
  --forge-glow: rgba(232, 90, 27, 0.25);
  --text-secondary: #8a9bbf;
  --text-muted: #5a6a8a;
  --text-on-dark: #f0f4ff;
  --font-numeric: 'SF Mono', 'Roboto Mono', 'Consolas', monospace;
  --radius-sm: 8px;
  --radius-md: 12px;
  --radius-lg: 16px;
  --radius-xl: 20px;
  --shadow-card: 0 4px 20px rgba(0, 0, 0, 0.5), 0 2px 8px rgba(61, 123, 191, 0.06);
  --shadow-card-hover: 0 8px 32px rgba(0, 0, 0, 0.6), 0 4px 16px rgba(232, 90, 27, 0.15);
  min-height: calc(100vh - 24px);
  background: var(--bg);
  background-image:
    radial-gradient(ellipse at 20% 0%, rgba(61, 123, 191, 0.08) 0%, transparent 50%),
    radial-gradient(ellipse at 80% 100%, rgba(232, 90, 27, 0.06) 0%, transparent 50%);
  color: var(--ink);
  padding: 16px;
  padding-bottom: 80px;
  font-family: 'Segoe UI', 'PingFang SC', 'Microsoft YaHei', sans-serif;
  line-height: 1.5;
}

.profile-header {
  background: linear-gradient(160deg, #0a0f1a 0%, #0d1520 40%, #0a1018 100%);
  color: var(--text-on-dark);
  box-shadow: 0 8px 40px rgba(0, 0, 0, 0.7), 0 2px 12px rgba(61, 123, 191, 0.1);
  padding: 18px 20px;
  display: grid;
  grid-template-columns: auto 1fr auto;
  align-items: center;
  gap: 14px;
  border-radius: var(--radius-xl);
  position: relative;
  overflow: hidden;
  border: 1px solid rgba(61, 123, 191, 0.3);
}

.profile-header::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 4px;
  background: linear-gradient(90deg, var(--brand-steel), var(--brand-flame), var(--brand-glow), var(--brand-flame), var(--brand-steel));
  background-size: 200% 100%;
  animation: shimmer 2.5s ease-in-out infinite;
}

@keyframes shimmer {
  0%, 100% { background-position: 0% 50%; }
  50% { background-position: 100% 50%; }
}

.header-flame {
  position: absolute;
  left: 50%;
  top: 50%;
  transform: translate(-50%, -50%);
  width: 100px;
  height: 100px;
  opacity: 0.1;
  pointer-events: none;
}

.header-flame svg {
  width: 100%;
  height: 100%;
}

.flame {
  fill: var(--brand-flame);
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
  position: relative;
  z-index: 1;
}

.icon-btn:hover {
  background: rgba(232, 124, 58, 0.15);
  border-color: rgba(232, 124, 58, 0.4);
  color: #ffd493;
  transform: scale(1.05);
  box-shadow: 0 4px 14px rgba(212, 69, 16, 0.3);
}

.icon-btn:active {
  transform: scale(0.95);
}

.icon-btn svg {
  width: 22px;
  height: 22px;
}

.header-center {
  display: grid;
  justify-items: center;
  gap: 4px;
  position: relative;
  z-index: 1;
}

h1 {
  margin: 0;
  font-size: clamp(22px, 4vw, 28px);
  font-weight: 800;
  background: linear-gradient(135deg, #ffffff 0%, #f0f4ff 40%, #ffb380 100%);
  background-size: 200% 100%;
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  animation: textShine 4s ease-in-out infinite;
  letter-spacing: 0.02em;
}

@keyframes textShine {
  0%, 100% { background-position: 0% 50%; }
  50% { background-position: 100% 50%; }
}

.profile-header p {
  margin: 4px 0 0;
  font-size: 11px;
  letter-spacing: 0.04em;
  color: var(--text-secondary);
}

.profile-showcase {
  margin-top: 16px;
  background: linear-gradient(145deg, #0d1520 0%, #080c14 100%);
  border-radius: var(--radius-xl);
  padding: 24px;
  box-shadow: var(--shadow-card);
  border: 1px solid rgba(61, 123, 191, 0.15);
  display: flex;
  align-items: center;
  gap: 20px;
  position: relative;
  overflow: hidden;
}

.profile-showcase::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 3px;
  background: linear-gradient(90deg, var(--brand-ember), var(--brand-spark), var(--brand-glow));
}

.profile-avatar {
  flex-shrink: 0;
}

.avatar-ring {
  width: 80px;
  height: 80px;
  position: relative;
  filter: drop-shadow(0 4px 12px rgba(232, 90, 27, 0.4));
}

.avatar-ring svg {
  position: absolute;
  inset: 0;
}

.avatar-icon {
  position: absolute;
  inset: 8px;
  background: linear-gradient(135deg, var(--brand-ember) 0%, var(--brand-flame) 100%);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 4px 16px rgba(232, 104, 48, 0.4);
}

.avatar-icon svg {
  width: 32px;
  height: 32px;
  color: #fff;
}

.profile-info h2 {
  margin: 0;
  font-size: 22px;
  font-weight: 800;
  color: var(--ink);
}

.profile-info p {
  margin: 4px 0 0;
  font-size: 13px;
  color: var(--text-secondary);
}

.stats-summary {
  margin-top: 16px;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
}

.stat-card {
  background: linear-gradient(145deg, #0d1520 0%, #080c14 100%);
  box-shadow: var(--shadow-card);
  padding: 16px 14px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  border-radius: var(--radius-lg);
  position: relative;
  overflow: hidden;
  border: 1px solid rgba(61, 123, 191, 0.15);
  transition: transform 0.2s ease, box-shadow 0.2s ease;
}

.stat-card::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  width: 4px;
  height: 100%;
  background: linear-gradient(180deg, var(--brand-flame), var(--brand-glow));
}

/* Metallic right edge accent */
.stat-card::after {
  content: '';
  position: absolute;
  top: 10px;
  right: 0;
  bottom: 10px;
  width: 2px;
  background: linear-gradient(180deg, transparent 0%, rgba(255, 212, 147, 0.15) 50%, transparent 100%);
  opacity: 0;
  transition: opacity 0.25s ease;
}

.stat-card:hover::after {
  opacity: 1;
}

.stat-card:hover {
  transform: translateY(-2px);
  box-shadow: var(--shadow-card-hover);
}

.stat-card.accent {
  border-color: rgba(232, 104, 48, 0.2);
}

.stat-icon {
  width: 44px;
  height: 44px;
  border-radius: var(--radius-md);
  background: linear-gradient(135deg, rgba(232, 104, 48, 0.15) 0%, rgba(184, 48, 0, 0.08) 100%);
  display: flex;
  align-items: center;
  justify-content: center;
}

.stat-icon svg {
  width: 22px;
  height: 22px;
  color: var(--brand-flame);
}

.stat-data {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
}

.stat-data strong {
  font-size: clamp(22px, 4vw, 28px);
  font-weight: 800;
  color: var(--brand-glow);
  line-height: 1;
  font-family: var(--font-numeric);
  text-shadow: 0 0 16px rgba(255, 212, 147, 0.3);
}

.stat-data span {
  font-size: 11px;
  color: var(--text-muted);
  letter-spacing: 0.02em;
}

.settings-card,
.actions-card {
  margin-top: 16px;
  background: linear-gradient(145deg, #0d1520 0%, #080c14 100%);
  box-shadow: var(--shadow-card);
  padding: 20px 18px;
  border-radius: var(--radius-lg);
  border: 1px solid rgba(61, 123, 191, 0.15);
  transition: transform 0.2s ease, box-shadow 0.2s ease;
  position: relative;
  overflow: hidden;
}

/* Metallic top left corner accent */
.settings-card::before,
.actions-card::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  width: 80px;
  height: 2px;
  background: linear-gradient(90deg, var(--brand-ember), transparent 100%);
  opacity: 0.5;
}

.settings-card:hover,
.actions-card:hover {
  box-shadow: var(--shadow-card-hover);
}

.settings-card h2,
.actions-card h2 {
  margin: 0;
  font-size: 18px;
  font-weight: 700;
  color: var(--ink);
  padding-bottom: 14px;
  border-bottom: 1px solid var(--line);
  display: flex;
  align-items: center;
  gap: 12px;
}

.section-icon {
  width: 22px;
  height: 22px;
  color: var(--brand-flame);
}

.setting-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 14px 0;
  border-bottom: 1px solid rgba(232, 124, 48, 0.08);
}

.setting-row:last-child {
  border-bottom: none;
  padding-bottom: 0;
}

.setting-label {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.setting-title {
  font-size: 15px;
  font-weight: 600;
  color: var(--ink);
}

.setting-value {
  font-size: 13px;
  color: var(--text-secondary);
  font-family: var(--font-numeric);
}

.rest-adjust {
  display: flex;
  gap: 8px;
}

.action-buttons {
  margin-top: 14px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

/* ===== Button Spinner ===== */
.btn-spinner {
  display: inline-block;
  width: 16px;
  height: 16px;
  border: 2px solid rgba(255, 255, 255, 0.3);
  border-top-color: #fff;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
  margin-right: 6px;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.primary-btn,
.ghost-btn,
.danger-btn {
  font-family: inherit;
  cursor: pointer;
  min-height: 48px;
  min-width: 48px;
  border-radius: var(--radius-md);
  font-size: 15px;
  font-weight: 700;
  transition: all 0.25s cubic-bezier(0.34, 1.56, 0.64, 1), transform 0.15s ease;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
}

.primary-btn {
  background: linear-gradient(145deg, #ff6b35 0%, #e85a1b 40%, #c94000 100%);
  color: #fff;
  border: 1px solid rgba(255, 179, 128, 0.3);
  box-shadow: 0 4px 16px rgba(232, 90, 27, 0.35);
}

.primary-btn:hover {
  box-shadow: 0 6px 20px rgba(212, 69, 16, 0.45);
}

.ghost-btn {
  background: rgba(61, 123, 191, 0.08);
  color: var(--brand-steel-light);
  border: 1.5px solid rgba(106, 176, 240, 0.35);
  box-shadow: none;
}

.ghost-btn:hover {
  background: rgba(232, 124, 58, 0.12);
  color: var(--brand-glow);
  border-color: rgba(232, 124, 58, 0.5);
  transform: translateY(-1px);
  box-shadow: 0 4px 16px rgba(232, 104, 48, 0.2);
}

.ghost-btn:active {
  background: rgba(212, 72, 26, 0.08);
  transform: translateY(0);
}

.ghost-btn:focus-visible {
  outline: none;
  background: rgba(232, 124, 58, 0.2);
  border-color: var(--brand-glow);
  color: var(--brand-glow);
  box-shadow: 0 0 0 3px rgba(255, 212, 147, 0.2), 0 4px 16px rgba(232, 104, 48, 0.2);
  transform: translateY(-1px);
}

.ghost-btn.small {
  min-height: 40px;
  padding: 10px 14px;
  font-size: 13px;
  border-radius: var(--radius-sm);
}

.ghost-btn.full-width {
  width: 100%;
}

.ghost-btn svg {
  width: 20px;
  height: 20px;
}

.danger-btn {
  background: rgba(211, 47, 47, 0.1);
  color: #ef5350;
  border: 2px solid rgba(211, 47, 47, 0.4);
  box-shadow: none;
}

.danger-btn:hover {
  background: rgba(211, 47, 47, 0.15);
  border-color: #ef5350;
  box-shadow: 0 4px 16px rgba(211, 47, 47, 0.2);
}

.danger-btn svg {
  width: 20px;
  height: 20px;
}

.confirm-overlay {
  position: fixed;
  inset: 0;
  background: rgba(13, 9, 5, 0.85);
  display: grid;
  place-items: center;
  z-index: 60;
  backdrop-filter: blur(4px);
}

.confirm-box {
  background: linear-gradient(145deg, #0d1520 0%, #080c14 100%);
  box-shadow: 0 16px 48px rgba(0, 0, 0, 0.6), 0 0 40px rgba(61, 123, 191, 0.1);
  padding: 32px;
  min-width: 300px;
  max-width: 340px;
  text-align: center;
  display: grid;
  gap: 16px;
  border-radius: var(--radius-xl);
  border: 1px solid rgba(61, 123, 191, 0.3);
}

.confirm-icon {
  width: 64px;
  height: 64px;
  margin: 0 auto;
  color: #ef5350;
}

.confirm-icon svg {
  width: 100%;
  height: 100%;
}

.confirm-box h3 {
  margin: 0;
  font-size: 22px;
  font-weight: 700;
  color: var(--ink);
}

.confirm-box p {
  margin: 0;
  font-size: 15px;
  color: var(--text-secondary);
  line-height: 1.6;
}

.confirm-actions {
  display: flex;
  gap: 12px;
  justify-content: center;
  margin-top: 8px;
}

.confirm-actions .ghost-btn,
.confirm-actions .danger-btn {
  flex: 1;
}

@media (max-width: 768px) {
  .profile-header {
    grid-template-columns: 1fr;
    padding: 16px 18px;
  }

  .header-center {
    justify-items: flex-start;
  }

  .stats-summary {
    grid-template-columns: 1fr;
  }

  .profile-showcase {
    flex-direction: column;
    text-align: center;
  }

  .setting-row {
    flex-direction: column;
    gap: 12px;
    align-items: flex-start;
  }

  .rest-adjust {
    width: 100%;
    justify-content: flex-end;
  }
}

/* ===== Disabled Button States ===== */
.primary-btn:disabled,
.ghost-btn:disabled,
.danger-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
  pointer-events: none;
  transform: none !important;
  box-shadow: none !important;
}

.primary-btn:disabled {
  background: linear-gradient(145deg, #6b3a2a 0%, #4a2820 100%);
  color: rgba(255, 255, 255, 0.5);
}

.ghost-btn:disabled {
  background: rgba(255, 255, 255, 0.02);
  color: rgba(201, 122, 62, 0.45);
  border-color: rgba(232, 124, 58, 0.2);
}

.danger-btn:disabled {
  background: rgba(211, 47, 47, 0.05);
  color: rgba(239, 83, 80, 0.45);
  border-color: rgba(211, 47, 47, 0.2);
}

/* ===== Skeleton Loading Animation ===== */
@keyframes skeletonShimmer {
  0% { background-position: -200% 0; }
  100% { background-position: 200% 0; }
}

.skeleton {
  background: linear-gradient(
    90deg,
    rgba(26, 18, 8, 0.6) 0%,
    rgba(42, 26, 10, 0.8) 25%,
    rgba(61, 38, 15, 0.6) 50%,
    rgba(42, 26, 10, 0.8) 75%,
    rgba(26, 18, 8, 0.6) 100%
  );
  background-size: 200% 100%;
  animation: skeletonShimmer 1.8s ease-in-out infinite;
  border-radius: var(--radius-sm);
}

.skeleton-card {
  background: linear-gradient(145deg, #1a1208 0%, #0d0905 100%);
  box-shadow: var(--shadow-card);
  padding: 18px;
  border-radius: var(--radius-lg);
  border: 1px solid var(--line);
}

.skeleton-line {
  height: 14px;
  margin-bottom: 12px;
  border-radius: 6px;
}

.skeleton-line.short { width: 40%; }
.skeleton-line.medium { width: 65%; }
.skeleton-line.long { width: 85%; }
.skeleton-line.full { width: 100%; }

/* ===== Anxious: Loading Spinner (small) ===== */
.btn-spinner-sm {
  display: inline-block;
  width: 12px;
  height: 12px;
  border: 2px solid rgba(255, 255, 255, 0.3);
  border-top-color: #fff;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}
</style>
