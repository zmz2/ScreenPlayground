<template>
  <section class="planning-page">
    <header class="planning-header">
      <div>
        <div class="location-badge">
          <span class="location-dot" />
          <span>Budget Process</span>
        </div>
        <p class="kicker">Budget Planning</p>
        <h1>Budget, Bills and Credit Management</h1>
      </div>
      <div class="header-actions">
        <button class="ghost-btn" type="button" @click="desk.goTo('/apps/budget')">This Month's Home</button>
        <button class="ghost-btn" type="button" @click="desk.goTo('/apps/budget/ledger')">Go to Ledger</button>
      </div>
    </header>

    <BudgetPlanningStage :desk="desk" />
  </section>
</template>

<script setup>
  import BudgetPlanningStage from '@/apps/budget/components/BudgetPlanningStage.vue'
  import { useBudgetWorkspace } from '@/apps/budget/composables/useBudgetWorkspace'

  const desk = useBudgetWorkspace()
</script>

<style scoped>
.planning-page {
  min-height: 100vh;
  padding: 20px;
  background: linear-gradient(180deg, #f4f9f4 0%, #e9f1e8 100%);
  color: #173126;
  display: grid;
  gap: 12px;
}

.planning-header {
  border: 1px solid rgba(23, 49, 38, 0.12);
  border-radius: 16px;
  background: rgba(255, 255, 255, 0.94);
  padding: 14px;
  display: flex;
  justify-content: space-between;
  gap: 10px;
  align-items: flex-start;
}

.kicker {
  margin: 0;
  color: #5b6f65;
  text-transform: uppercase;
  letter-spacing: 0.12em;
  font-size: 0.78rem;
}

.location-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 6px;
  padding: 4px 10px;
  border-radius: 999px;
  background: rgba(13, 148, 136, 0.08);
  border: 1px solid rgba(13, 148, 136, 0.15);
  font-size: 0.72rem;
  font-weight: 600;
  color: #0d9488;
  letter-spacing: 0.05em;
}

.location-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #0d9488;
  animation: location-pulse 2s ease-in-out infinite;
}

@keyframes location-pulse {
  0%, 100% { opacity: 1; transform: scale(1); }
  50% { opacity: 0.5; transform: scale(0.8); }
}

.planning-header h1 {
  margin: 6px 0 0;
  font-size: 1.3rem;
}

.header-actions {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.ghost-btn {
  border: 1px solid rgba(23, 49, 38, 0.16);
  border-radius: 11px;
  padding: 10px 12px;
  background: #fff;
  color: #173126;
  cursor: pointer;
  min-height: 44px;
  transition: all 0.2s ease;
}

.ghost-btn:hover {
  background: #f0f7f4;
  border-color: rgba(43, 109, 172, 0.3);
  color: #2b6dac;
  transform: translateY(-1px);
  box-shadow: 0 4px 12px rgba(23, 49, 38, 0.08);
}

.ghost-btn:active {
  transform: scale(0.97);
}

.ghost-btn:focus-visible {
  outline: 2px solid #2b6dac;
  outline-offset: 2px;
  box-shadow: 0 0 0 4px rgba(43, 109, 172, 0.15);
}

@media (max-width: 760px) {
  .planning-page {
    padding: 14px;
  }

  .planning-header {
    flex-direction: column;
  }
}
</style>
