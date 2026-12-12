<template>
  <v-dialog v-model="show" max-width="680" persistent>
    <v-card class="onboard-card" rounded="xl">
      <div class="onboard-header">
        <div class="brand-mark">
          <span class="mark-line" />
          <span class="mark-line short" />
        </div>
        <div>
          <p class="kicker">fleet-maint</p>
          <strong>Fleet Maintenance Hub · First Launch Guide</strong>
        </div>
        <v-spacer />
        <v-btn data-testid="close-onboarding" icon="mdi-close" variant="text" @click="dismiss" />
      </div>

      <v-divider />

      <v-card-text class="onboard-body">
        <!-- Step indicator -->
        <div class="step-dots">
          <span
            v-for="n in totalSteps"
            :key="n"
            class="dot"
            :class="{ active: n === currentStep, done: n < currentStep }"
          />
        </div>

        <!-- Step 1: Feature Overview -->
        <div v-if="currentStep === 1" class="step-content">
          <h3 class="step-title">&#128227; Four Core Features</h3>
          <p class="step-desc">This system manages fleet health scores, maintenance scheduling, downtime closure, and parts alerts.</p>
          <div class="feature-cards">
            <div class="feature-card">
              <span class="feature-icon">&#128155;</span>
              <strong>Health Score</strong>
              <p>Multi-dimensional scoring for each vehicle, with colors indicating risk levels at a glance.</p>
            </div>
            <div class="feature-card">
              <span class="feature-icon">&#128197;</span>
              <strong>Maintenance Schedule</strong>
              <p>Calendar view of scheduled tasks, with one-click task creation from parts alerts.</p>
            </div>
            <div class="feature-card">
              <span class="feature-icon">&#128686;</span>
              <strong>Downtime Closure</strong>
              <p>Tracks the full process from pending repair to returned to service, with advance and retreat support.</p>
            </div>
            <div class="feature-card">
              <span class="feature-icon">&#9889;</span>
              <strong>Parts Alert</strong>
              <p>Real-time monitoring of parts lifespan, auto-triggers red alert when below 25%.</p>
            </div>
          </div>
        </div>

        <!-- Step 2: Color System -->
        <div v-if="currentStep === 2" class="step-content">
          <h3 class="step-title">&#127917; Health Score Color System</h3>
          <p class="step-desc">Higher scores are greener, lower scores are redder — instantly assess vehicle condition.</p>
          <div class="color-legend">
            <div class="legend-item">
              <v-chip color="success" size="large" variant="flat">≥ 85 pts</v-chip>
              <div>
                <strong>Healthy</strong>
                <p>Excellent condition, normal maintenance is sufficient</p>
              </div>
            </div>
            <div class="legend-item">
              <v-chip color="info" size="large" variant="flat">70-84 pts</v-chip>
              <div>
                <strong>Stable</strong>
                <p>Good condition, keep an eye on the next service window</p>
              </div>
            </div>
            <div class="legend-item">
              <v-chip color="warning" size="large" variant="flat">50-69 pts</v-chip>
              <div>
                <strong>Attention</strong>
                <p>Potential issues, schedule repairs soon</p>
              </div>
            </div>
            <div class="legend-item">
              <v-chip color="error" size="large" variant="flat">&lt; 50 pts</v-chip>
              <div>
                <strong>High Risk</strong>
                <p>Abnormal condition, arrange fault repair immediately</p>
              </div>
            </div>
          </div>
        </div>

        <!-- Step 3: Quick Start -->
        <div v-if="currentStep === 3" class="step-content">
          <h3 class="step-title">&#128104;&#127995;&#8607; Three Steps to Get Started</h3>
          <p class="step-desc">Start from the dashboard and explore each module step by step.</p>
          <div class="quick-steps">
            <div class="qs-item">
              <span class="qs-num">1</span>
              <div>
                <strong>Dashboard Overview</strong>
                <p>The first view shows the overview panel with fleet health average, pending tasks, downtime cases, and parts alerts.</p>
              </div>
            </div>
            <div class="qs-item">
              <span class="qs-num">2</span>
              <div>
                <strong>View Health Score</strong>
                <p>Click on a vehicle card to see dimension details, fault causes, and maintenance suggestions.</p>
              </div>
            </div>
            <div class="qs-item">
              <span class="qs-num">3</span>
              <div>
                <strong>Create Task from Alert</strong>
                <p>In parts alerts, click "Create Task" and the system auto-fills vehicle, type, and notes.</p>
              </div>
            </div>
          </div>
        </div>
      </v-card-text>

      <v-divider />

      <v-card-actions class="onboard-actions">
        <v-btn v-if="currentStep > 1" variant="text" @click="prevStep">
          Previous
        </v-btn>
        <v-spacer />
        <v-chip class="step-chip" size="small" variant="tonal">
          {{ currentStep }} / {{ totalSteps }}
        </v-chip>
        <v-spacer />
        <v-btn v-if="currentStep < totalSteps" color="info" variant="tonal" @click="nextStep">
          Next
        </v-btn>
        <v-btn v-else color="warning" variant="flat" @click="dismiss">
          Start Using
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>

<script setup>
  import { computed, ref } from 'vue'
  import { useFleetMaintStore } from '@/apps/fleet-maint/stores/fleetMaint'

  const store = useFleetMaintStore()
  const totalSteps = 3
  const currentStep = ref(1)

  const show = computed({
    get: () => !store.onboardingDone,
    set: () => {},
  })

  function nextStep () {
    if (currentStep.value < totalSteps) {
      currentStep.value += 1
    }
  }

  function prevStep () {
    if (currentStep.value > 1) {
      currentStep.value -= 1
    }
  }

  function dismiss () {
    store.markOnboardingDone()
  }
</script>

<style scoped>
.onboard-card {
  border: 1px solid rgba(245, 200, 76, 0.20);
  background: rgba(12, 15, 18, 0.96);
}

.onboard-header {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 16px 18px 14px;
  flex-wrap: wrap;
}

.onboard-header strong {
  display: block;
  font-size: 1.05rem;
  margin-top: 4px;
}

.brand-mark {
  width: 18px;
  height: 18px;
  display: grid;
  gap: 4px;
  flex-shrink: 0;
}

.mark-line {
  height: 2px;
  background: linear-gradient(90deg, #46d3ff, #f5c84c);
  border-radius: 999px;
  box-shadow: 0 0 10px rgba(70, 211, 255, 0.3);
}

.mark-line.short {
  width: 12px;
  opacity: 0.9;
}

.kicker {
  margin: 0;
  font-size: 0.68rem;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  color: rgba(245, 246, 248, 0.55);
}

.onboard-body {
  padding: 18px 20px 16px;
}

.step-dots {
  display: flex;
  justify-content: center;
  gap: 10px;
  margin-bottom: 18px;
}

.dot {
  width: 8px;
  height: 8px;
  border-radius: 999px;
  background: rgba(245, 246, 248, 0.18);
  transition: all 0.3s ease;
}

.dot.active {
  width: 24px;
  background: rgba(245, 200, 76, 0.85);
  box-shadow: 0 0 8px rgba(245, 200, 76, 0.4);
}

.dot.done {
  background: rgba(70, 211, 255, 0.55);
}

.step-content {
  animation: fadeIn 0.25s ease;
}

@keyframes fadeIn {
  from { opacity: 0; transform: translateY(8px); }
  to { opacity: 1; transform: translateY(0); }
}

.step-title {
  margin: 0 0 10px;
  font-size: 1.18rem;
  color: rgba(245, 200, 76, 0.95);
}

.step-desc {
  margin: 0 0 16px;
  color: rgba(245, 246, 248, 0.72);
  line-height: 1.55;
}

.feature-cards {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.feature-card {
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 18px;
  background: rgba(16, 19, 22, 0.6);
  padding: 14px;
  display: grid;
  gap: 6px;
}

.feature-icon {
  font-size: 1.4rem;
}

.feature-card strong {
  font-size: 0.96rem;
  color: rgba(245, 200, 76, 0.92);
}

.feature-card p {
  margin: 0;
  font-size: 0.84rem;
  color: rgba(245, 246, 248, 0.68);
  line-height: 1.5;
}

.color-legend {
  display: grid;
  gap: 10px;
}

.legend-item {
  display: flex;
  align-items: center;
  gap: 14px;
  border: 1px solid rgba(255, 255, 255, 0.06);
  border-radius: 16px;
  background: rgba(16, 19, 22, 0.55);
  padding: 12px 14px;
}

.legend-item strong {
  display: block;
  font-size: 0.96rem;
  color: rgba(245, 246, 248, 0.92);
}

.legend-item p {
  margin: 4px 0 0;
  font-size: 0.84rem;
  color: rgba(245, 246, 248, 0.62);
}

.quick-steps {
  display: grid;
  gap: 10px;
}

.qs-item {
  display: flex;
  gap: 14px;
  align-items: flex-start;
  border: 1px solid rgba(255, 255, 255, 0.06);
  border-radius: 18px;
  background: rgba(16, 19, 22, 0.55);
  padding: 12px 14px;
}

.qs-num {
  width: 32px;
  height: 32px;
  border-radius: 999px;
  background: linear-gradient(135deg, rgba(245, 200, 76, 0.28), rgba(70, 211, 255, 0.14));
  border: 1px solid rgba(245, 200, 76, 0.22);
  display: grid;
  place-items: center;
  font-weight: 800;
  font-size: 0.92rem;
  color: rgba(245, 200, 76, 0.92);
  flex-shrink: 0;
}

.qs-item strong {
  display: block;
  font-size: 0.96rem;
  color: rgba(245, 246, 248, 0.92);
}

.qs-item p {
  margin: 6px 0 0;
  font-size: 0.84rem;
  color: rgba(245, 246, 248, 0.65);
  line-height: 1.5;
}

.onboard-actions {
  padding: 12px 18px 14px;
}

.step-chip {
  border-color: rgba(245, 200, 76, 0.18);
}
</style>
