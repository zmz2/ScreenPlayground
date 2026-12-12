<template>
  <div class="phase-editor">
    <div class="phase-header">
      <h4>Cooking Phase Config</h4>
      <div class="phase-actions">
        <select v-model="selectedTemplate" @change="applyTemplate">
          <option value="">Apply Template...</option>
          <option value="chinese">Chinese Recipe Template</option>
          <option value="western">Western Recipe Template</option>
          <option value="dessert">Dessert Recipe Template</option>
          <option value="general">General Recipe Template</option>
        </select>
        <button class="phase-add-btn" type="button" @click="addPhase">+ Add Phase</button>
      </div>
    </div>

    <div class="phase-total">
      <span>Total Duration: </span>
      <strong>{{ totalMinutes }} min</strong>
    </div>

    <div class="phase-list">
      <article v-for="(phase, index) in phases" :key="phase.id" class="phase-item">
        <div class="phase-number">{{ index + 1 }}</div>
        <div class="phase-fields">
          <div class="phase-field-row">
            <label class="phase-field">
              <span>Name</span>
              <input v-model="phase.label" placeholder="Phase name" type="text" @input="updatePhase(phase)">
            </label>
            <label class="phase-field phase-field--minutes">
              <span>Minutes</span>
              <input
                v-model.number="phase.minutes"
                max="120"
                min="1"
                type="number"
                @input="updatePhase(phase)"
              >
            </label>
          </div>
          <label class="phase-field phase-field--desc">
            <span>Description</span>
            <input v-model="phase.description" placeholder="Phase description (optional)" type="text" @input="updatePhase(phase)">
          </label>
        </div>
        <button class="phase-delete-btn" :disabled="phases.length <= 1" type="button" @click="deletePhase(phase.id)">
          ✕
        </button>
      </article>
    </div>

    <div v-if="phases.length === 0" class="phase-empty">
      No phases configured yet. Add a phase or apply a template
    </div>
  </div>
</template>

<script setup>
  import { computed, onMounted, ref, watch } from 'vue'
  import { useAcousticZenStore } from '@/apps/acoustic-zen/stores/acousticZen'

  const props = defineProps({
    recipeId: {
      type: String,
      required: true,
    },
  })

  const store = useAcousticZenStore()
  const phases = ref([])
  const selectedTemplate = ref('')

  const totalMinutes = computed(() => {
    return phases.value.reduce((sum, p) => sum + Number(p.minutes || 0), 0)
  })

  onMounted(() => {
    const recipe = store.savedRecipes.find(r => r.id === props.recipeId)
    if (recipe) {
      phases.value = Array.isArray(recipe.phases)
        ? JSON.parse(JSON.stringify(recipe.phases))
        : []
      selectedTemplate.value = recipe.templateType || ''
    }
  })

  watch(phases, () => {
    if (phases.value.length > 0) {
      store.updatePhaseConfig(props.recipeId, phases.value, totalMinutes.value)
    }
  }, { deep: true })

  function addPhase () {
    phases.value.push({
      id: `phase-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`,
      label: 'New Phase',
      minutes: 5,
      description: '',
    })
  }

  function updatePhase (phase) {
    phase.minutes = Math.max(1, Math.min(120, Number(phase.minutes) || 1))
  }

  function deletePhase (phaseId) {
    if (phases.value.length <= 1) return
    phases.value = phases.value.filter(p => p.id !== phaseId)
  }

  function applyTemplate () {
    if (!selectedTemplate.value) return

    const template = store.phaseTemplates[selectedTemplate.value]
    if (template) {
      phases.value = template.phases.map(p => ({
        id: `phase-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`,
        label: p.label,
        minutes: p.minutes,
        description: p.description,
      }))
    }
  }
</script>

<style scoped>
.phase-editor {
  margin-top: 12px;
  padding: 14px;
  border-radius: 16px;
  background: linear-gradient(145deg, #f2ece4, #e6dfd6);
}

.phase-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}

.phase-header h4 {
  margin: 0;
  font-size: 15px;
  color: #3a2e28;
}

.phase-actions {
  display: flex;
  gap: 8px;
  align-items: center;
}

.phase-actions select {
  border: 0;
  border-radius: 10px;
  padding: 6px 10px;
  background: #f5f0ea;
  color: #3a2e28;
  font-size: 12px;
  cursor: pointer;
}

.phase-add-btn {
  border: 0;
  border-radius: 10px;
  padding: 8px 14px;
  background: linear-gradient(145deg, #d97c5e, #c4604e);
  color: #fff;
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
  min-height: 36px;
}

.phase-total {
  margin-bottom: 12px;
  padding: 8px 12px;
  border-radius: 10px;
  background: rgba(217, 124, 94, 0.1);
  color: #3a2e28;
  font-size: 14px;
}

.phase-total strong {
  font-size: 16px;
  color: #d97c5e;
}

.phase-list {
  display: grid;
  gap: 10px;
}

.phase-item {
  display: flex;
  gap: 10px;
  align-items: flex-start;
  padding: 12px;
  border-radius: 12px;
  background: #f5f0ea;
  position: relative;
}

.phase-number {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  background: linear-gradient(145deg, #d97c5e, #c4604e);
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 13px;
  font-weight: 700;
  flex-shrink: 0;
}

.phase-fields {
  flex: 1;
  display: grid;
  gap: 8px;
}

.phase-field-row {
  display: grid;
  grid-template-columns: 1fr auto;
  gap: 8px;
}

.phase-field {
  display: grid;
  gap: 4px;
}

.phase-field span {
  font-size: 11px;
  color: #7a6a5a;
  font-weight: 600;
}

.phase-field input {
  border: 0;
  border-radius: 8px;
  padding: 6px 8px;
  background: #ede5dd;
  color: #3a2e28;
  font: inherit;
  font-size: 13px;
}

.phase-field input:focus {
  outline: none;
  box-shadow: 0 0 0 2px rgba(217, 124, 94, 0.2);
}

.phase-field--minutes input {
  width: 60px;
}

.phase-field--desc {
  grid-column: 1 / -1;
}

.phase-delete-btn {
  position: absolute;
  top: 8px;
  right: 8px;
  border: 0;
  border-radius: 6px;
  width: 28px;
  height: 28px;
  background: transparent;
  color: #8a7a70;
  font-size: 14px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s ease;
}

.phase-delete-btn:hover:not(:disabled) {
  background: rgba(231, 76, 60, 0.15);
  color: #e74c3c;
}

.phase-delete-btn:disabled {
  opacity: 0.3;
  cursor: not-allowed;
}

.phase-empty {
  text-align: center;
  padding: 24px;
  color: #8a7a70;
  font-size: 14px;
}
</style>
