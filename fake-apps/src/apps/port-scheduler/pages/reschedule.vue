<template>
  <PortSchedulerLayout page-title="Reschedule Comparison">
    <div class="reschedule-page">
      <div class="page-header">
        <h2 class="page-title">⚖️ Reschedule Comparison</h2>
        <div class="header-actions">
          <button class="action-btn" data-testid="ps-generate-preemption-btn" @click="generatePreemption">⚡ Generate Preemption</button>
          <button class="action-btn" data-testid="ps-apply-preemption-btn" @click="applyPreemption">✅ Apply Preemption</button>
          <button class="action-btn" data-testid="ps-resolve-crane-btn" @click="resolveCraneConflict">🏗️ Resolve Crane Conflict</button>
        </div>
      </div>

      <div class="reschedule-content">
        <!-- Control Area -->
        <div class="control-section">
          <div class="control-item">
            <label class="control-label">Delay Simulation (minutes)</label>
            <input
              v-model="delayMinutes"
              class="range-input"
              data-testid="ps-delay-minutes"
              max="120"
              min="0"
              step="5"
              type="range"
            >
            <div class="control-value">{{ delayMinutes }} min</div>
          </div>
          <button class="generate-btn" data-testid="ps-generate-proposal-btn" @click="generateProposal">🔄 Generate New Plan</button>
        </div>

        <!-- Comparison Area -->
        <div class="comparison-section">
          <div class="comparison-col">
            <h3 class="col-title">Current Plan</h3>
            <div class="comparison-info">
              <div class="info-item">
                <span class="info-label">Operations</span>
                <span class="info-value">{{ store.assignments.length }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">Conflicts</span>
                <span class="info-value">{{ store.conflicts.length }}</span>
              </div>
            </div>
          </div>

          <div class="comparison-col">
            <h3 class="col-title">Suggested Plan</h3>
            <div class="comparison-info">
              <div v-if="store.proposal" class="info-item">
                <span class="info-label">Expected Improvement</span>
                <span class="info-value success">{{ store.proposal.improvement || 0 }}%</span>
              </div>
              <div v-else class="info-placeholder">
                Click "Generate New Plan" to view comparison
              </div>
            </div>
          </div>
        </div>

        <!-- Actions -->
        <div v-if="store.proposal" class="action-section">
          <button class="apply-btn" data-testid="ps-apply-proposal-btn" @click="applyProposal">✅ Apply New Plan</button>
        </div>
      </div>
    </div>
  </PortSchedulerLayout>
</template>

<script setup>
  import { ref } from 'vue'
  import PortSchedulerLayout from '@/apps/port-scheduler/components/PortSchedulerLayout.vue'
  import { usePortSchedulerStore } from '@/apps/port-scheduler/stores/portScheduler'

  const store = usePortSchedulerStore()
  const delayMinutes = ref(30)

  function generateProposal () {
    store.generateProposal({ delayMinutes: Number(delayMinutes.value) })
  }

  async function applyProposal () {
    await store.applyProposal()
    delayMinutes.value = 0
  }

  function generatePreemption () {
    store.generatePreemption()
  }

  function applyPreemption () {
    store.applyPreemption()
  }

  function resolveCraneConflict () {
    store.resolveCraneConflict()
  }
</script>

<style scoped>
.reschedule-page {
  display: flex;
  flex-direction: column;
  height: 100%;
  padding: 16px;
  gap: 16px;
  overflow: auto;
}

.page-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-shrink: 0;
}

.header-actions {
  display: flex;
  gap: 8px;
}

.action-btn {
  padding: 8px 16px;
  border-radius: 6px;
  border: none;
  background: linear-gradient(135deg, #3498db, #2980b9);
  color: #fff;
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
  transition: transform 0.15s;
}

.action-btn:hover {
  transform: translateY(-1px);
}

.page-title {
  margin: 0;
  font-size: 20px;
  font-weight: 800;
  color: #333;
}

.reschedule-content {
  display: flex;
  flex-direction: column;
  gap: 16px;
  flex: 1;
}

.control-section {
  background: #fff;
  border-radius: 10px;
  padding: 20px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
  display: flex;
  align-items: center;
  gap: 20px;
}

.control-item {
  flex: 1;
}

.control-label {
  display: block;
  font-size: 13px;
  font-weight: 600;
  color: #333;
  margin-bottom: 8px;
}

.range-input {
  width: 100%;
  height: 6px;
  border-radius: 3px;
  background: #e0e0e0;
  outline: none;
  -webkit-appearance: none;
}

.range-input::-webkit-slider-thumb {
  -webkit-appearance: none;
  width: 20px;
  height: 20px;
  border-radius: 50%;
  background: #3498db;
  cursor: pointer;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.2);
}

.control-value {
  margin-top: 6px;
  font-size: 14px;
  font-weight: 700;
  color: #3498db;
}

.generate-btn {
  padding: 12px 24px;
  border-radius: 8px;
  border: none;
  background: linear-gradient(135deg, #3498db, #2980b9);
  color: #fff;
  font-size: 14px;
  font-weight: 700;
  cursor: pointer;
  transition: transform 0.15s;
}

.generate-btn:hover {
  transform: translateY(-1px);
}

.comparison-section {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
  flex: 1;
}

.comparison-col {
  background: #fff;
  border-radius: 10px;
  padding: 20px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
}

.col-title {
  margin: 0 0 16px;
  font-size: 16px;
  font-weight: 700;
  color: #333;
}

.comparison-info {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.info-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px;
  background: #f8f9fa;
  border-radius: 8px;
}

.info-label {
  font-size: 13px;
  color: #666;
}

.info-value {
  font-size: 18px;
  font-weight: 700;
  color: #333;
}

.info-value.success {
  color: #2ecc71;
}

.info-placeholder {
  text-align: center;
  color: #999;
  font-size: 13px;
  padding: 40px 20px;
}

.action-section {
  display: flex;
  justify-content: flex-end;
}

.apply-btn {
  padding: 12px 32px;
  border-radius: 8px;
  border: none;
  background: linear-gradient(135deg, #2ecc71, #27ae60);
  color: #fff;
  font-size: 14px;
  font-weight: 700;
  cursor: pointer;
  transition: transform 0.15s;
}

.apply-btn:hover {
  transform: translateY(-1px);
}
</style>
