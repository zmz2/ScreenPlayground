<template>
  <section class="budget-home-hub" data-testid="budget-home-hub">
    <!-- Elder Context: Key metrics persistence bar -->
    <div class="elder-context-bar">
      <div class="ctx-item">
        <span class="ctx-icon">💰</span>
        <span class="ctx-label">Remaining Budget</span>
        <span class="ctx-value" :class="initialRemainingBudget >= 0 ? 'tone-good' : 'tone-bad'">¥{{ initialRemainingBudget.toFixed(0) }}</span>
      </div>
      <div class="ctx-divider" />
      <div class="ctx-item">
        <span class="ctx-icon">📊</span>
        <span class="ctx-label">Monthly Net Flow</span>
        <span class="ctx-value" :class="initialMonthDelta >= 0 ? 'tone-good' : 'tone-bad'">{{ initialMonthDelta >= 0 ? '+' : '' }}¥{{ initialMonthDelta.toFixed(0) }}</span>
      </div>
      <div class="ctx-divider" />
      <div class="ctx-item">
        <span class="ctx-icon">🎯</span>
        <span class="ctx-label">Total Budget</span>
        <span class="ctx-value">¥{{ desk.store.monthlyLimit.toFixed(0) }}</span>
      </div>
    </div>

    <!-- Onboarding Guide -->
    <div v-if="showOnboarding" class="onboarding-guide">
      <div class="onboarding-header">
        <span class="onboarding-badge">Beginner Guide</span>
        <button class="onboarding-close" type="button" @click="showOnboarding = false">×</button>
      </div>
      <h3 class="onboarding-title">Three Steps to Budget Management</h3>
      <p class="onboarding-desc">Break down budget management into three stages: Recording → Planning → Review</p>
      <div class="onboarding-steps">
        <div class="onboarding-step">
          <div class="step-num">1</div>
          <div class="step-info">
            <strong>First, record today's transactions</strong>
            <span>Record a few expenses from today first</span>
          </div>
        </div>
        <div class="onboarding-step">
          <div class="step-num">2</div>
          <div class="step-info">
            <strong>Adjust category budgets</strong>
            <span>Reallocate budget according to account changes</span>
          </div>
        </div>
        <div class="onboarding-step">
          <div class="step-num">3</div>
          <div class="step-info">
            <strong>Check fixed charges</strong>
            <span>View upcoming bills and recurring expenses</span>
          </div>
        </div>
      </div>
      <button class="onboarding-cta" type="button" @click="startBudget">
        Start Recording
        <span class="cta-arrow">→</span>
      </button>
    </div>

    <header class="hub-header">
      <div class="header-brand">
        <div class="brand-icon">
          <svg
            height="40"
            viewBox="0 0 48 48"
            width="40"
            xmlns="http://www.w3.org/2000/svg"
            xmlns:xlink="http://www.w3.org/1999/xlink"
          >
            <circle
              cx="24"
              cy="24"
              fill="none"
              r="22"
              stroke="#0d9488"
              stroke-width="2"
            />
            <path d="M24 8v6M24 34v6M8 24h6M34 24h6" stroke="#0d9488" stroke-linecap="round" stroke-width="2" />
            <circle cx="24" cy="24" fill="#0d9488" r="8" />
            <path d="M20 24h8M24 20v8" stroke="#fff" stroke-linecap="round" stroke-width="2" />
          </svg>
        </div>
        <div class="brand-text">
          <p class="kicker">
            <span class="kicker-dot" />
            This Month's Account Book
          </p>
          <h1>First, get a clear picture of where your money flows</h1>
          <p class="header-note">First record, then adjust budget, finally check fixed charges.</p>
        </div>
      </div>
      <div class="header-actions">
        <button class="ghost-btn" :disabled="rolloverLoading" type="button" @click="handleRollover">
          <svg height="18" viewBox="0 0 24 24" width="18" xmlns="http://www.w3.org/2000/svg">
            <rect
              fill="none"
              height="18"
              rx="3"
              stroke="currentColor"
              stroke-width="2"
              width="18"
              x="3"
              y="3"
            />
            <path
              d="M8 7v5l3 3 3-3V7"
              fill="none"
              stroke="currentColor"
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
            />
          </svg>
          Calculate end-of-month balance
        </button>
      </div>
    </header>

    <section class="section-divider">
      <span class="divider-line" />
      <span class="divider-label">Get Started</span>
      <span class="divider-line" />
    </section>

    <section class="entry-grid">
      <article v-for="item in entryCards" :key="item.path" class="entry-card">
        <div class="entry-icon">
          <svg
            v-if="item.step === 'Step 1'"
            height="24"
            viewBox="0 0 24 24"
            width="24"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path d="M12 2v20M2 12h20" stroke="#0d9488" stroke-linecap="round" stroke-width="2" />
          </svg>
          <svg
            v-else-if="item.step === 'Step 2'"
            height="24"
            viewBox="0 0 24 24"
            width="24"
            xmlns="http://www.w3.org/2000/svg"
          >
            <circle
              cx="12"
              cy="12"
              fill="none"
              r="9"
              stroke="#0d9488"
              stroke-width="2"
            />
            <path
              d="M12 6v6l4 2"
              fill="none"
              stroke="#0d9488"
              stroke-linecap="round"
              stroke-width="2"
            />
          </svg>
          <svg
            v-else
            height="24"
            viewBox="0 0 24 24"
            width="24"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path d="M9 12l2 2 4-4m5 2a9 9 0 11-18 0 9 9 0 0118 0z" fill="none" stroke="#0d9488" stroke-width="2" />
          </svg>
        </div>
        <p class="entry-step">{{ item.step }}</p>
        <strong>{{ item.label }}</strong>
        <p>{{ item.detail }}</p>
        <button
          class="solid-btn"
          :data-testid="item.testid"
          type="button"
          @click="desk.goTo(item.path)"
        >
          {{ item.action }}
          <svg height="16" viewBox="0 0 24 24" width="16" xmlns="http://www.w3.org/2000/svg">
            <path
              d="M5 12h14M12 5l7 7-7 7"
              fill="none"
              stroke="currentColor"
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
            />
          </svg>
        </button>
      </article>
    </section>

    <section class="section-divider">
      <span class="divider-line" />
      <span class="divider-label">Monthly Overview</span>
      <span class="divider-line" />
    </section>

    <section class="stats-grid">
      <article v-for="item in localHeroStats" :key="item.label" class="stat-card">
        <div class="stat-accent" />
        <small>{{ item.label }}</small>
        <strong :class="item.tone">{{ item.value }}</strong>
        <p>{{ item.note }}</p>
      </article>
    </section>

    <section class="section-divider">
      <span class="divider-line" />
      <span class="divider-label">Quick Access</span>
      <span class="divider-line" />
    </section>

    <section class="route-grid">
      <button
        v-for="item in routeCards"
        :key="item.path"
        class="route-card"
        :data-testid="item.testid"
        type="button"
        @click="desk.goTo(item.path)"
      >
        <div class="route-indicator" />
        <span>{{ item.label }}</span>
        <p>{{ item.detail }}</p>
        <svg
          class="route-arrow"
          height="16"
          viewBox="0 0 24 24"
          width="16"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M9 18l6-6-6-6"
            fill="none"
            stroke="currentColor"
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="2"
          />
        </svg>
      </button>
    </section>

    <section class="queue-panel">
      <header>
        <div class="panel-title">
          <svg height="20" viewBox="0 0 24 24" width="20" xmlns="http://www.w3.org/2000/svg">
            <path
              d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
              fill="none"
              stroke="#0d9488"
              stroke-linecap="round"
              stroke-width="2"
            />
            <path
              d="M9 12l2 2 4-4"
              fill="none"
              stroke="#0d9488"
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
            />
          </svg>
          <strong>Priority This Week</strong>
        </div>
        <span class="queue-count">{{ desk.store.decisionQueue.length }} items</span>
      </header>
      <div v-if="desk.store.decisionQueue.length === 0" class="queue-empty">
        <div class="empty-illustration">
          <svg
            height="80"
            viewBox="0 0 120 80"
            width="120"
            xmlns="http://www.w3.org/2000/svg"
            xmlns:xlink="http://www.w3.org/1999/xlink"
          >
            <circle cx="60" cy="40" fill="rgba(13, 148, 136, 0.08)" r="36" />
            <circle cx="60" cy="40" fill="rgba(13, 148, 136, 0.12)" r="24" />
            <circle cx="60" cy="40" fill="rgba(13, 148, 136, 0.2)" r="12" />
            <path d="M52 40h16M60 32v16" stroke="#0d9488" stroke-linecap="round" stroke-width="3" />
          </svg>
        </div>
        <p class="empty-title">No priority items this week</p>
        <p class="empty-desc">All category budgets are in the safe zone, keep it up</p>
        <div class="empty-hint">
          <svg height="16" viewBox="0 0 24 24" width="16" xmlns="http://www.w3.org/2000/svg">
            <circle
              cx="12"
              cy="12"
              fill="none"
              r="10"
              stroke="#0d9488"
              stroke-width="2"
            />
            <path d="M12 16v-4M12 8h.01" stroke="#0d9488" stroke-linecap="round" stroke-width="2" />
          </svg>
          <small>The system will automatically generate priority items after recording</small>
        </div>
      </div>
      <div v-else class="queue-list">
        <article v-for="item in desk.store.decisionQueue.slice(0, 6)" :key="item.id" class="queue-item">
          <div class="queue-badge" />
          <div class="queue-content">
            <strong>{{ item.title }}</strong>
            <p>{{ item.detail }}</p>
          </div>
        </article>
      </div>
    </section>
  </section>
</template>

<script setup>
  import { computed, onMounted, onUnmounted, ref } from 'vue'
  import { useRouter } from 'vue-router'
  import { useBudgetWorkspace } from '@/apps/budget/composables/useBudgetWorkspace'
  import { eventBus } from '@/shared/controller'

  const router = useRouter()
  const desk = useBudgetWorkspace()
  const showOnboarding = ref(true)
  const rolloverLoading = ref(false)

  // Capture initial values when data is ready - these should NOT update after app entry
  const initialMonthDelta = ref(0)
  const initialRemainingBudget = ref(0)

  function handleInitialDataReady ({ monthDelta, remainingBudget }) {
    initialMonthDelta.value = monthDelta
    initialRemainingBudget.value = remainingBudget
  }

  onMounted(() => {
    // If store already has data (e.g., returning from another page), capture values immediately
    if (desk.store.entries.length > 0) {
      initialMonthDelta.value = desk.store.monthDelta
      initialRemainingBudget.value = desk.store.remainingBudget
    }
    // Listen for initial data ready event from useBudgetWorkspace
    eventBus.on('apps:budget:initial_data_ready', handleInitialDataReady)
  })

  onUnmounted(() => {
    eventBus.off('apps:budget:initial_data_ready', handleInitialDataReady)
  })

  async function handleRollover () {
    rolloverLoading.value = true
    await desk.store.rolloverMonth()
    setTimeout(() => {
      rolloverLoading.value = false
    }, 800)
  }

  function startBudget () {
    showOnboarding.value = false
    router.push('/apps/budget/ledger')
  }

  const entryCards = computed(() => ([
    {
      step: 'Step 1',
      label: 'First, record today\'s transactions',
      detail: 'Record a few expenses from today first, then make subsequent budget decisions.',
      action: 'Go to Recording',
      path: '/apps/budget/ledger',
      testid: 'budget-open-ledger-home',
    },
    {
      step: 'Step 2',
      label: 'Adjust category budgets',
      detail: 'Reallocate budget according to account changes, prevent overspending items in advance.',
      action: 'Go to Budget Page',
      path: '/apps/budget/planning',
      testid: 'budget-open-planning-home',
    },
  ]))

  // Local heroStats using initial captured values - won't update after rollover
  const localHeroStats = computed(() => [
    {
      label: 'Monthly Net Flow',
      value: `¥${initialMonthDelta.value.toFixed(0)}`,
      note: initialMonthDelta.value >= 0 ? 'Still have carryover space' : 'Need to tighten spending immediately',
      tone: initialMonthDelta.value >= 0 ? 'tone-good' : 'tone-bad',
    },
    {
      label: 'Remaining Total Budget',
      value: `¥${initialRemainingBudget.value.toFixed(0)}`,
      note: initialRemainingBudget.value >= 0 ? 'Defend this number first' : 'Already in overspend zone',
      tone: initialRemainingBudget.value >= 0 ? 'tone-good' : 'tone-bad',
    },
    {
      label: 'Net Worth',
      value: `¥${desk.store.netWorth.toFixed(0)}`,
      note: `${desk.store.scenario.persona} · ${desk.store.scenario.reviewDayLabel}`,
      tone: desk.store.netWorth >= 0 ? 'tone-good' : 'tone-bad',
    },
  ])

  const routeCards = computed(() => ([
    {
      label: 'Recording and Reconciliation',
      detail: 'Fill in missed transactions, check for anomalies, handle recent changes.',
      path: '/apps/budget/ledger',
      testid: 'budget-open-ledger-route',
    },
    {
      label: 'Budget Planning',
      detail: 'Adjust category budgets, schedule upcoming bills.',
      path: '/apps/budget/planning',
      testid: 'budget-open-planning-route',
    },
    {
      label: 'Monthly Changes',
      detail: 'Review risk hotspots, recent large expenses and account fluctuations.',
      path: '/apps/budget/insights',
      testid: 'budget-open-insights-home',
    },
    {
      label: 'Total Account Balance',
      detail: 'See how much remains from assets minus liabilities to decide adjustments for the month.',
      path: '/apps/budget/net-worth',
      testid: 'budget-open-networth',
    },
  ]))
</script>

<style scoped>
.budget-home-hub {
  min-height: 100vh;
  padding: 22px;
  background: linear-gradient(180deg, #f8fcfb 0%, #edf6f5 50%, #e8f4f3 100%);
  color: #142a3d;
}

.hub-header,
.stat-card,
.route-card,
.queue-panel,
.queue-item {
  border: 1px solid rgba(20, 42, 61, 0.08);
  border-radius: 20px;
  background: rgba(255, 255, 255, 0.96);
  transition: box-shadow 0.3s cubic-bezier(0.4, 0, 0.2, 1), transform 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}

.stat-card:hover,
.route-card:hover {
  box-shadow: 0 16px 40px rgba(13, 148, 136, 0.12);
  transform: translateY(-4px);
}

.hub-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 16px;
  padding: 20px;
  border: 1px solid rgba(13, 148, 136, 0.12);
  background: linear-gradient(135deg, rgba(255, 255, 255, 0.98), rgba(240, 253, 251, 0.95));
}

.header-brand {
  display: flex;
  gap: 16px;
  align-items: flex-start;
}

.brand-icon {
  flex-shrink: 0;
  width: 56px;
  height: 56px;
  background: linear-gradient(135deg, rgba(13, 148, 136, 0.08), rgba(13, 148, 136, 0.16));
  border-radius: 16px;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 1px solid rgba(13, 148, 136, 0.15);
}

.brand-icon svg {
  animation: brand-pulse 3s ease-in-out infinite;
}

@keyframes brand-pulse {
  0%, 100% { transform: scale(1); opacity: 1; }
  50% { transform: scale(1.05); opacity: 0.9; }
}

.brand-text {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.kicker {
  margin: 0;
  color: #0d9488;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  font-size: 0.75rem;
  font-weight: 600;
  display: flex;
  align-items: center;
  gap: 8px;
}

.kicker-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #0d9488;
  animation: dot-pulse 2s ease-in-out infinite;
}

@keyframes dot-pulse {
  0%, 100% { opacity: 1; transform: scale(1); }
  50% { opacity: 0.6; transform: scale(0.8); }
}

.hub-header h1 {
  margin: 4px 0 0;
  font-size: 1.5rem;
  font-weight: 700;
  background: linear-gradient(135deg, #142a3d 0%, #1a3a4d 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.header-note {
  margin: 6px 0 0;
  color: #5f7385;
  font-size: 0.9rem;
}

.header-actions {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}

.ghost-btn {
  border: 1px solid rgba(20, 42, 61, 0.12);
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.95);
  padding: 10px 16px;
  cursor: pointer;
  min-height: 44px;
  font-size: 0.9rem;
  font-weight: 500;
  color: #173126;
  display: flex;
  align-items: center;
  gap: 8px;
  transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
}

.ghost-btn:hover {
  background: linear-gradient(135deg, rgba(13, 148, 136, 0.06), rgba(13, 148, 136, 0.1));
  border-color: rgba(13, 148, 136, 0.3);
  color: #0d9488;
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(13, 148, 136, 0.1);
}

.ghost-btn:active {
  transform: scale(0.97) translateY(0);
}

.ghost-btn:focus-visible {
  outline: 2px solid #0d9488;
  outline-offset: 2px;
  box-shadow: 0 0 0 4px rgba(13, 148, 136, 0.15);
}

.ghost-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
  transform: none;
}

.ghost-btn:disabled:hover {
  background: rgba(255, 255, 255, 0.95);
  border-color: rgba(20, 42, 61, 0.12);
  color: #173126;
  transform: none;
  box-shadow: none;
}

.section-divider {
  margin-top: 20px;
  display: flex;
  align-items: center;
  gap: 16px;
}

.divider-line {
  flex: 1;
  height: 1px;
  background: linear-gradient(90deg, transparent, rgba(13, 148, 136, 0.2), transparent);
}

.divider-label {
  color: #5f7385;
  font-size: 0.75rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.1em;
  white-space: nowrap;
}

.solid-btn {
  border: none;
  border-radius: 12px;
  padding: 10px 16px;
  cursor: pointer;
  background: linear-gradient(135deg, #0d9488, #0f766e);
  color: #fff;
  min-height: 44px;
  font-weight: 600;
  font-size: 0.9rem;
  box-shadow: 0 4px 14px rgba(13, 148, 136, 0.25);
  transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  position: relative;
  overflow: hidden;
}

.solid-btn::before {
  content: '';
  position: absolute;
  top: 0;
  left: -100%;
  width: 100%;
  height: 100%;
  background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.2), transparent);
  transition: left 0.5s ease;
}

.solid-btn:hover {
  background: linear-gradient(135deg, #14b8a6, #0d9488);
  box-shadow: 0 6px 20px rgba(13, 148, 136, 0.35);
  transform: translateY(-2px);
}

.solid-btn:hover::before {
  left: 100%;
}

.solid-btn:active {
  transform: scale(0.97) translateY(0);
}

.solid-btn:focus-visible {
  outline: 2px solid #0d9488;
  outline-offset: 2px;
  box-shadow: 0 0 0 4px rgba(13, 148, 136, 0.2);
}

.entry-grid {
  margin-top: 16px;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14px;
}

.entry-card {
  border: 1px solid rgba(20, 42, 61, 0.08);
  border-radius: 20px;
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.98), rgba(236, 253, 250, 0.92));
  padding: 18px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  position: relative;
  overflow: hidden;
}

.entry-card::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 3px;
  background: linear-gradient(90deg, #0d9488, #14b8a6, #0d9488);
  opacity: 0;
  transition: opacity 0.3s ease;
}

.entry-card:hover {
  box-shadow: 0 16px 40px rgba(13, 148, 136, 0.14);
  transform: translateY(-4px);
  border-color: rgba(13, 148, 136, 0.15);
}

.entry-card:hover::before {
  opacity: 1;
}

.entry-icon {
  width: 44px;
  height: 44px;
  border-radius: 12px;
  background: linear-gradient(135deg, rgba(13, 148, 136, 0.1), rgba(13, 148, 136, 0.18));
  display: flex;
  align-items: center;
  justify-content: center;
}

.entry-step {
  margin: 0;
  color: #5f7385;
  font-size: 0.72rem;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  font-weight: 600;
}

.entry-card strong {
  font-size: 1.05rem;
  color: #142a3d;
}

.entry-card p {
  margin: 0;
  color: #4f657a;
  font-size: 0.88rem;
  line-height: 1.5;
}

.stats-grid {
  margin-top: 16px;
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 14px;
}

.stat-card {
  padding: 18px 16px;
  border-top: 3px solid transparent;
  position: relative;
  overflow: hidden;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}

.stat-card::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  width: 4px;
  height: 100%;
  background: linear-gradient(180deg, #0d9488, #14b8a6);
  opacity: 0;
  transition: opacity 0.3s ease;
}

.stat-card:hover {
  border-top-color: transparent;
}

.stat-card:hover::before {
  opacity: 1;
}

.stat-accent {
  position: absolute;
  top: 0;
  right: 0;
  width: 60px;
  height: 60px;
  background: radial-gradient(circle at top right, rgba(13, 148, 136, 0.08), transparent);
  border-radius: 0 20px 0 0;
  pointer-events: none;
}

.stat-card small {
  color: #5f7385;
  font-size: 0.75rem;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  font-weight: 600;
}

.stat-card strong {
  display: block;
  margin-top: 10px;
  font-size: 2rem;
  font-family: 'SFMono-Regular', Menlo, monospace;
  letter-spacing: -0.02em;
  line-height: 1.1;
}

.stat-card p {
  margin: 8px 0 0;
  color: #5f7385;
  font-size: 0.85rem;
}

.route-grid {
  margin-top: 16px;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14px;
}

.route-card {
  border-radius: 16px;
  text-align: left;
  padding: 16px;
  cursor: pointer;
  min-height: 44px;
  background: linear-gradient(135deg, rgba(255, 255, 255, 0.98), rgba(248, 252, 251, 0.95));
  position: relative;
  overflow: hidden;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}

.route-indicator {
  position: absolute;
  left: 0;
  top: 50%;
  transform: translateY(-50%);
  width: 3px;
  height: 0;
  background: linear-gradient(180deg, #0d9488, #14b8a6);
  border-radius: 0 2px 2px 0;
  transition: height 0.3s ease;
}

.route-card:hover .route-indicator {
  height: 60%;
}

.route-card:focus-visible {
  outline: 2px solid #0d9488;
  outline-offset: 2px;
  box-shadow: 0 0 0 4px rgba(13, 148, 136, 0.15);
}

.route-card span {
  display: block;
  font-weight: 700;
  font-size: 1rem;
  color: #142a3d;
  position: relative;
}

.route-card p {
  margin: 8px 0 0;
  color: #4f657a;
  font-size: 0.88rem;
  line-height: 1.5;
}

.route-arrow {
  position: absolute;
  right: 16px;
  top: 50%;
  transform: translateY(-50%);
  color: #0d9488;
  opacity: 0;
  transition: opacity 0.25s ease, transform 0.25s ease;
}

.route-card:hover .route-arrow {
  opacity: 1;
  transform: translateY(-50%) translateX(4px);
}

.queue-panel {
  margin-top: 16px;
  padding: 20px;
  border: 1px solid rgba(13, 148, 136, 0.1);
  background: linear-gradient(135deg, rgba(255, 255, 255, 0.98), rgba(240, 253, 251, 0.94));
}

.queue-panel header {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  align-items: center;
}

.panel-title {
  display: flex;
  align-items: center;
  gap: 10px;
}

.panel-title strong {
  font-size: 1.05rem;
  color: #142a3d;
}

.queue-count {
  background: linear-gradient(135deg, rgba(13, 148, 136, 0.1), rgba(13, 148, 136, 0.15));
  color: #0d9488;
  padding: 6px 12px;
  border-radius: 999px;
  font-size: 0.8rem;
  font-weight: 600;
}

.queue-list {
  margin-top: 14px;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
}

.queue-item {
  padding: 14px;
  display: flex;
  gap: 12px;
  align-items: flex-start;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.8);
  border: 1px solid rgba(20, 42, 61, 0.06);
  transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
}

.queue-item:hover {
  box-shadow: 0 8px 24px rgba(13, 148, 136, 0.1);
  transform: translateY(-2px);
  border-color: rgba(13, 148, 136, 0.12);
  background: rgba(255, 255, 255, 0.98);
}

.queue-badge {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: linear-gradient(135deg, #0d9488, #14b8a6);
  margin-top: 6px;
  flex-shrink: 0;
  animation: badge-pulse 2s ease-in-out infinite;
}

@keyframes badge-pulse {
  0%, 100% { box-shadow: 0 0 0 0 rgba(13, 148, 136, 0.4); }
  50% { box-shadow: 0 0 0 6px rgba(13, 148, 136, 0); }
}

.queue-content {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.queue-content strong {
  font-size: 0.95rem;
  color: #142a3d;
}

.queue-content p {
  margin: 0;
  font-size: 0.85rem;
  color: #4f657a;
}

.queue-empty {
  margin-top: 16px;
  padding: 32px 24px;
  border-radius: 20px;
  background: linear-gradient(135deg, rgba(255, 255, 255, 0.9), rgba(240, 253, 251, 0.85));
  border: 1px dashed rgba(13, 148, 136, 0.2);
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
}

.empty-illustration {
  margin-bottom: 8px;
  animation: float 3s ease-in-out infinite;
}

@keyframes float {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-6px); }
}

.empty-title {
  margin: 0;
  color: #142a3d;
  font-weight: 700;
  font-size: 1.05rem;
}

.empty-desc {
  margin: 0;
  color: #4f657a;
  font-size: 0.9rem;
}

.empty-hint {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 8px;
  padding: 10px 16px;
  background: rgba(13, 148, 136, 0.06);
  border-radius: 10px;
  border: 1px solid rgba(13, 148, 136, 0.1);
}

.empty-hint small {
  color: #5f7385;
  font-size: 0.82rem;
}

.tone-good {
  color: #0d9488;
  font-weight: 700;
}

.tone-bad {
  color: #dc6b4a;
  font-weight: 700;
}

@media (max-width: 1040px) {
  .entry-grid,
  .stats-grid,
  .route-grid,
  .queue-list {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 700px) {
  .budget-home-hub {
    padding: 14px;
  }

  .hub-header {
    flex-direction: column;
    padding: 16px;
  }

  .header-brand {
    flex-direction: column;
    align-items: flex-start;
    gap: 12px;
  }

  .brand-icon {
    width: 48px;
    height: 48px;
  }

  .entry-grid,
  .stats-grid,
  .route-grid,
  .queue-list {
    grid-template-columns: 1fr;
  }

  .header-actions {
    width: 100%;
  }

  .ghost-btn {
    flex: 1;
    justify-content: center;
  }
}

/* Elder Context Bar */
.elder-context-bar {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 12px 16px;
  margin-bottom: 16px;
  border-radius: 14px;
  background: linear-gradient(135deg, rgba(13, 148, 136, 0.1) 0%, rgba(240, 253, 251, 0.95) 60%);
  border: 1px solid rgba(13, 148, 136, 0.15);
  box-shadow: 0 4px 16px rgba(13, 148, 136, 0.08);
  flex-wrap: wrap;
}

.ctx-item {
  display: flex;
  align-items: center;
  gap: 8px;
}

.ctx-icon {
  font-size: 1rem;
}

.ctx-label {
  font-size: 0.75rem;
  font-weight: 600;
  color: #5f7385;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.ctx-value {
  font-size: 0.95rem;
  font-weight: 700;
  color: #142a3d;
}

.ctx-divider {
  width: 1px;
  height: 20px;
  background: rgba(13, 148, 136, 0.15);
}

/* Onboarding Guide */
.onboarding-guide {
  background: linear-gradient(145deg, rgba(255, 255, 255, 0.98), rgba(240, 253, 250, 0.95));
  border: 1px solid rgba(13, 148, 136, 0.2);
  border-radius: 20px;
  padding: 22px;
  margin-bottom: 20px;
  animation: onboarding-fade-in 0.4s cubic-bezier(0.34, 1.56, 0.64, 1);
}

@keyframes onboarding-fade-in {
  from { opacity: 0; transform: translateY(-10px); }
  to { opacity: 1; transform: translateY(0); }
}

.onboarding-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 14px;
}

.onboarding-badge {
  display: inline-block;
  padding: 5px 14px;
  background: linear-gradient(135deg, #0d9488, #0f766e);
  color: white;
  border-radius: 20px;
  font-size: 0.72rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.08em;
}

.onboarding-close {
  width: 32px;
  height: 32px;
  border: none;
  background: rgba(13, 148, 136, 0.08);
  border-radius: 50%;
  color: #64748b;
  font-size: 18px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s ease;
  padding: 0;
  line-height: 1;
}

.onboarding-close:hover {
  background: rgba(13, 148, 136, 0.15);
  color: #0d9488;
}

.onboarding-title {
  margin: 0 0 6px;
  font-size: 1.2rem;
  font-weight: 700;
  color: #142a3d;
}

.onboarding-desc {
  margin: 0 0 18px;
  font-size: 0.88rem;
  color: #5f7385;
}

.onboarding-steps {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 14px;
  margin-bottom: 20px;
}

.onboarding-step {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 14px;
  background: rgba(255, 255, 255, 0.85);
  border: 1px solid rgba(13, 148, 136, 0.12);
  border-radius: 14px;
  transition: all 0.25s ease;
}

.onboarding-step:hover {
  background: rgba(255, 255, 255, 0.98);
  border-color: rgba(13, 148, 136, 0.25);
  transform: translateY(-2px);
  box-shadow: 0 6px 20px rgba(13, 148, 136, 0.1);
}

.step-num {
  width: 28px;
  height: 28px;
  background: linear-gradient(135deg, #0d9488, #14b8a6);
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  font-size: 0.9rem;
  font-weight: 700;
  flex-shrink: 0;
}

.step-info {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.step-info strong {
  font-size: 0.9rem;
  color: #142a3d;
  font-weight: 600;
}

.step-info span {
  font-size: 0.78rem;
  color: #5f7385;
  line-height: 1.4;
}

.onboarding-cta {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 12px 24px;
  background: linear-gradient(135deg, #0d9488, #0f766e);
  color: white;
  border: none;
  border-radius: 12px;
  font-size: 0.95rem;
  font-weight: 600;
  cursor: pointer;
  box-shadow: 0 4px 14px rgba(13, 148, 136, 0.3);
  transition: all 0.25s ease;
  min-height: 44px;
}

.onboarding-cta:hover {
  background: linear-gradient(135deg, #14b8a6, #0d9488);
  transform: translateY(-2px);
  box-shadow: 0 6px 20px rgba(13, 148, 136, 0.35);
}

.onboarding-cta:active {
  transform: translateY(0);
}

.cta-arrow {
  transition: transform 0.2s ease;
}

.onboarding-cta:hover .cta-arrow {
  transform: translateX(4px);
}

@media (max-width: 768px) {
  .onboarding-steps {
    grid-template-columns: 1fr;
  }
}
</style>
