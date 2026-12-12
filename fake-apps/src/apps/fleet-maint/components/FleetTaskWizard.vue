<template>
  <v-dialog v-model="store.wizardOpen" max-width="860" persistent>
    <v-card class="wizard-card" rounded="xl">
      <v-card-title class="wizard-title">
        <div>
          <p class="kicker">Task Wizard</p>
          <strong>Maintenance Scheduling & Task Creation</strong>
        </div>
        <v-spacer />
        <v-btn icon="mdi-close" variant="text" @click="store.closeWizard()" />
      </v-card-title>

      <v-divider />

      <v-card-text class="wizard-body">
        <div aria-label="Task Wizard Steps" class="step-rail" role="tablist">
          <button
            class="step"
            :class="{ active: store.wizardStep === 1, done: store.wizardStep > 1 }"
            type="button"
            @click="store.wizardStep = 1"
          >
            <span class="num">01</span>
            <span class="label">Select Object</span>
            <small class="hint">Vehicle / Type</small>
          </button>
          <button
            class="step"
            :class="{ active: store.wizardStep === 2, done: store.wizardStep > 2 }"
            type="button"
            @click="store.wizardStep = 2"
          >
            <span class="num">02</span>
            <span class="label">Scheduling Info</span>
            <small class="hint">Date / Time Window</small>
          </button>
          <button
            class="step"
            :class="{ active: store.wizardStep === 3 }"
            type="button"
            @click="store.wizardStep = 3"
          >
            <span class="num">03</span>
            <span class="label">Confirm & Submit</span>
            <small class="hint">Assignment / Notes</small>
          </button>
        </div>

        <v-window v-model="store.wizardStep">
          <v-window-item :value="1">
            <div class="form-grid">
              <div class="field-group">
                <v-select
                  density="comfortable"
                  item-title="label"
                  item-value="id"
                  :items="vehicleOptions"
                  label="Vehicle"
                  :model-value="store.wizardDraft.vehicleId"
                  variant="solo"
                  @update:model-value="store.patchWizardDraft({ vehicleId: $event })"
                />
                <v-tooltip text="Select the vehicle for maintenance, search by plate or depot in the list">
                  <template #activator="{ props }">
                    <v-icon class="field-tip" icon="mdi-help-circle-outline" size="16" v-bind="props" />
                  </template>
                </v-tooltip>
              </div>
              <div class="field-group">
                <v-select
                  density="comfortable"
                  :items="store.taskTypes"
                  label="Task Type"
                  :model-value="store.wizardDraft.taskType"
                  variant="solo"
                  @update:model-value="store.patchWizardDraft({ taskType: $event })"
                />
                <v-tooltip text="Level 1/2 maintenance are scheduled; fault repair is for sudden issues; others are special inspections">
                  <template #activator="{ props }">
                    <v-icon class="field-tip" icon="mdi-help-circle-outline" size="16" v-bind="props" />
                  </template>
                </v-tooltip>
              </div>
              <v-text-field
                density="comfortable"
                label="Task Title"
                :model-value="store.wizardDraft.title"
                placeholder="Can be left blank, system will auto-generate"
                variant="solo"
                @update:model-value="store.patchWizardDraft({ title: $event })"
              />
              <div class="field-group">
                <v-select
                  density="comfortable"
                  :items="store.priorityLevels"
                  label="Priority"
                  :model-value="store.wizardDraft.priority"
                  variant="solo"
                  @update:model-value="store.patchWizardDraft({ priority: $event })"
                />
                <v-tooltip text="High priority tasks appear at the top of the task pool; recommend setting fault repairs to High">
                  <template #activator="{ props }">
                    <v-icon class="field-tip" icon="mdi-help-circle-outline" size="16" v-bind="props" />
                  </template>
                </v-tooltip>
              </div>
            </div>
          </v-window-item>

          <v-window-item :value="2">
            <div class="form-grid">
              <v-text-field
                density="comfortable"
                label="Schedule Date"
                :model-value="store.wizardDraft.scheduledDate"
                type="date"
                variant="solo"
                @update:model-value="store.patchWizardDraft({ scheduledDate: $event })"
              />
              <v-text-field
                density="comfortable"
                label="Time Window"
                :model-value="store.wizardDraft.window"
                placeholder="e.g. 09:00-11:30"
                variant="solo"
                @update:model-value="store.patchWizardDraft({ window: $event })"
              />
              <v-text-field
                density="comfortable"
                label="Assignee Team"
                :model-value="store.wizardDraft.assignee"
                variant="solo"
                @update:model-value="store.patchWizardDraft({ assignee: $event })"
              />
              <v-text-field
                density="comfortable"
                label="Source"
                :model-value="store.wizardDraft.source"
                variant="solo"
                @update:model-value="store.patchWizardDraft({ source: $event })"
              />
            </div>
            <div class="hint-row">
              <v-icon icon="mdi-information-outline" size="18" />
              <span>Maintenance tasks go to the task pool after creation, accessible from dashboard, parts alerts, and other entry points.</span>
            </div>
          </v-window-item>

          <v-window-item :value="3">
            <div class="review">
              <v-alert
                v-if="store.error"
                border="start"
                class="mb-4"
                type="error"
                variant="tonal"
              >
                {{ store.error }}
              </v-alert>

              <div class="review-grid">
                <div class="review-card">
                  <p class="kicker">Object</p>
                  <strong>{{ selectedVehicleLabel }}</strong>
                  <p class="muted">{{ store.wizardDraft.taskType }} · Priority {{ store.wizardDraft.priority }}</p>
                </div>
                <div class="review-card">
                  <p class="kicker">Schedule</p>
                  <strong>{{ store.wizardDraft.scheduledDate }}</strong>
                  <p class="muted">{{ store.wizardDraft.window }} · {{ store.wizardDraft.assignee }}</p>
                </div>
                <div class="review-card">
                  <p class="kicker">Title</p>
                  <strong>{{ store.wizardDraft.title || autoTitle }}</strong>
                  <p class="muted">Source: {{ store.wizardDraft.source }}</p>
                </div>
              </div>

              <v-textarea
                density="comfortable"
                label="Notes"
                :model-value="store.wizardDraft.note"
                rows="4"
                variant="solo"
                @update:model-value="store.patchWizardDraft({ note: $event })"
              />
            </div>
          </v-window-item>
        </v-window>
      </v-card-text>

      <v-divider />

      <v-card-actions class="wizard-actions">
        <v-btn :disabled="store.wizardStep === 1" variant="text" @click="store.prevWizardStep()">
          Previous
        </v-btn>
        <v-spacer />
        <v-btn color="info" :disabled="store.wizardStep === 3" variant="tonal" @click="store.nextWizardStep()">
          Next
        </v-btn>
        <v-btn
          color="warning"
          :disabled="store.wizardStep !== 3 || !store.wizardDraft.vehicleId"
          :loading="store.wizardBusy"
          variant="flat"
          @click="submit"
        >
          Create Task
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>

<script setup>
  import { computed } from 'vue'
  import { useFleetMaintStore } from '@/apps/fleet-maint/stores/fleetMaint'

  const store = useFleetMaintStore()

  const vehicleOptions = computed(() =>
    (store.vehicles || []).map(v => ({
      id: v.id,
      label: `${v.name} (${v.plate})`,
    })),
  )

  const selectedVehicleLabel = computed(() => {
    const found = vehicleOptions.value.find(item => item.id === store.wizardDraft.vehicleId)
    return found?.label || 'Not selected'
  })

  const autoTitle = computed(() => {
    const vehicle = store.vehicles.find(v => v.id === store.wizardDraft.vehicleId)
    if (!vehicle) return 'To be generated'
    return `${vehicle.name} · ${store.wizardDraft.taskType}`
  })

  async function submit () {
    if (!store.wizardDraft.vehicleId) return
    await store.submitWizard()
  }
</script>

<style scoped>
.wizard-card {
  border: 1px solid rgba(255, 255, 255, 0.10);
  background: rgba(12, 15, 18, 0.92);
}

.wizard-title {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 14px 16px 12px;
}

.wizard-body {
  padding: 14px 16px 10px;
}

.wizard-actions {
  padding: 12px 16px 14px;
}

.form-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.field-group {
  position: relative;
}

.field-tip {
  position: absolute;
  right: 10px;
  top: 50%;
  transform: translateY(-50%);
  color: rgba(245, 246, 248, 0.45);
  cursor: help;
  pointer-events: none;
  z-index: 1;
}

@media (max-width: 760px) {
  .form-grid {
    grid-template-columns: 1fr;
  }
}

.step-rail {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
  margin-bottom: 12px;
}

@media (max-width: 760px) {
  .step-rail {
    grid-template-columns: 1fr;
  }
}

.step {
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 18px;
  background: rgba(16, 19, 22, 0.55);
  padding: 10px 12px;
  text-align: left;
  color: inherit;
  cursor: pointer;
  display: grid;
  gap: 4px;
}

.step.active {
  border-color: rgba(245, 200, 76, 0.22);
  box-shadow: 0 0 0 3px rgba(245, 200, 76, 0.08);
}

.step.done {
  border-color: rgba(70, 211, 255, 0.18);
}

.num {
  font-size: 0.72rem;
  letter-spacing: 0.18em;
  color: rgba(245, 246, 248, 0.62);
}

.label {
  font-weight: 720;
  letter-spacing: 0.01em;
}

.hint {
  color: rgba(245, 246, 248, 0.58);
}

.hint-row {
  display: flex;
  gap: 8px;
  align-items: flex-start;
  margin-top: 10px;
  color: rgba(245, 246, 248, 0.68);
}

.review-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
  margin-bottom: 12px;
}

@media (max-width: 760px) {
  .review-grid {
    grid-template-columns: 1fr;
  }
}

.review-card {
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 18px;
  padding: 12px;
  background: rgba(16, 19, 22, 0.55);
}

.review-card strong {
  display: block;
  margin-top: 6px;
}

.muted {
  margin: 6px 0 0;
  color: rgba(245, 246, 248, 0.62);
}
</style>
