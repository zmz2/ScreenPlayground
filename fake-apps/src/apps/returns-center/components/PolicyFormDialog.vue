<template>
  <div v-if="visible" class="dialog-overlay" @click.self="$emit('close')">
    <div class="dialog-content">
      <header class="dialog-header">
        <h3>{{ isEdit ? 'Edit Policy' : 'Create Auto Policy' }}</h3>
        <button class="close-btn" @click="$emit('close')">&times;</button>
      </header>

      <div class="steps-indicator">
        <div
          v-for="(step, index) in steps"
          :key="step.key"
          class="step-item"
          :class="{ active: currentStep === index, completed: currentStep > index }"
        >
          <span class="step-number">{{ currentStep > index ? '&#10003;' : (index + 1) }}</span>
          <span class="step-label">{{ step.label }}</span>
        </div>
      </div>

      <div class="step-content">
        <div v-if="currentStep === 0" class="step-panel">
          <h4>Select Rule Type</h4>
          <div class="rule-type-grid">
            <button
              v-for="rule in ruleTypes"
              :key="rule.type"
              class="rule-type-btn"
              :class="{ active: form.conditions.type === rule.type }"
              @click="form.conditions.type = rule.type"
            >
              <strong>{{ rule.label }}</strong>
              <p>Auto-process returns based on {{ rule.label }}</p>
            </button>
          </div>
        </div>

        <div v-if="currentStep === 1" class="step-panel">
          <h4>Configure Rule Conditions</h4>
          <div class="form-section">
            <div class="form-group">
              <label>Operator</label>
              <select v-model="form.conditions.operator">
                <option v-for="op in currentOperators" :key="op" :value="op">{{ op }}</option>
              </select>
            </div>
            <div class="form-group">
              <label>Condition Value</label>
              <input
                v-if="form.conditions.type !== 'time_period'"
                v-model="form.conditions.value"
                :placeholder="valuePlaceholder"
                type="text"
              >
              <input
                v-else
                v-model="form.conditions.value"
                placeholder="e.g. 18:00-09:00"
                type="text"
              >
            </div>
          </div>
        </div>

        <div v-if="currentStep === 2" class="step-panel">
          <h4>Select Action</h4>
          <div class="action-grid">
            <button
              v-for="act in actions"
              :key="act.value"
              class="action-btn"
              :class="{ active: form.action === act.value }"
              @click="form.action = act.value"
            >
              <strong>{{ act.label }}</strong>
            </button>
          </div>
        </div>

        <div v-if="currentStep === 3" class="step-panel">
          <h4>Set Priority and Status</h4>
          <div class="form-section">
            <div class="form-group">
              <label>Policy Name</label>
              <input v-model="form.name" placeholder="e.g. Auto-approve small amounts" type="text">
            </div>
            <div class="form-group">
              <label>Priority (lower number = higher priority)</label>
              <input v-model.number="form.priority" min="1" type="number">
            </div>
            <div class="form-group">
              <label class="checkbox-label">
                <input v-model="form.enabled" type="checkbox">
                Enable Policy
              </label>
            </div>
          </div>
        </div>
      </div>

      <div class="dialog-actions">
        <button v-if="currentStep > 0" class="cancel-btn" @click="currentStep--">Previous</button>
        <button v-if="currentStep < 3" class="submit-btn" @click="nextStep">Next</button>
        <button v-else class="submit-btn" @click="handleSave">
          {{ submitting ? 'Saving...' : (isEdit ? 'Save Changes' : 'Create') }}
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
  import { computed, reactive, ref, watch } from 'vue'
  import { policiesMeta } from '@/apps/returns-center/services/mockApi'

  const props = defineProps({
    visible: { type: Boolean, default: false },
    editData: { type: Object, default: null },
  })

  const emit = defineEmits(['close', 'save'])

  const currentStep = ref(0)
  const submitting = ref(false)

  const steps = [
    { key: 'type', label: 'Select Rule' },
    { key: 'condition', label: 'Configure Condition' },
    { key: 'action', label: 'Select Action' },
    { key: 'priority', label: 'Priority' },
  ]

  const ruleTypes = policiesMeta.ruleTypes
  const actions = policiesMeta.actions

  const form = reactive({
    name: '',
    conditions: {
      type: 'amount_threshold',
      operator: '<=',
      value: '',
    },
    action: 'auto_approve',
    priority: 1,
    enabled: true,
  })

  const isEdit = computed(() => !!props.editData)

  const currentOperators = computed(() => {
    const rule = ruleTypes.find(r => r.type === form.conditions.type)
    return rule ? rule.operators : []
  })

  const valuePlaceholder = computed(() => {
    switch (form.conditions.type) {
      case 'amount_threshold': { return 'e.g. 50'
      }
      case 'buyer_level': { return 'e.g. 4'
      }
      case 'return_count': { return 'e.g. 3'
      }
      case 'reason_filter': { return 'e.g. Quality issue'
      }
      case 'category': { return 'e.g. Shoes & Clothing'
      }
      default: { return ''
      }
    }
  })

  function nextStep () {
    if (currentStep.value === 0 && !form.conditions.type) return
    if (currentStep.value === 1 && !form.conditions.value) return
    if (currentStep.value === 2 && !form.action) return
    if (currentStep.value === 3 && !form.name) return
    currentStep.value++
  }

  function handleSave () {
    if (!form.name) return
    submitting.value = true
    try {
      emit('save', { ...form })
    } finally {
      submitting.value = false
    }
  }

  watch(
    () => props.visible,
    val => {
      if (val) {
        currentStep.value = 0
        if (props.editData) {
          Object.assign(form, JSON.parse(JSON.stringify(props.editData)))
        } else {
          form.name = ''
          form.conditions = { type: 'amount_threshold', operator: '<=', value: '' }
          form.action = 'auto_approve'
          form.priority = 1
          form.enabled = true
        }
      }
    },
  )
</script>

<style scoped>
.dialog-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 100;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(0, 0, 0, 0.4);
  animation: fadeIn 0.2s;
}

@keyframes fadeIn {
  from { opacity: 0; }
  to { opacity: 1; }
}

.dialog-content {
  background: #fff;
  border-radius: 20px;
  padding: 24px;
  width: 600px;
  max-width: 90vw;
  max-height: 85vh;
  overflow-y: auto;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.2);
  animation: slideUp 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
}

@keyframes slideUp {
  from { opacity: 0; transform: translateY(20px); }
  to { opacity: 1; transform: translateY(0); }
}

.dialog-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}

.dialog-header h3 {
  margin: 0;
}

.close-btn {
  background: none;
  border: none;
  font-size: 24px;
  cursor: pointer;
  color: #6b8092;
}

.steps-indicator {
  display: flex;
  gap: 12px;
  margin-bottom: 24px;
}

.step-item {
  display: flex;
  align-items: center;
  gap: 8px;
  flex: 1;
}

.step-number {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  background: rgba(23, 50, 75, 0.08);
  color: #6b8092;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 13px;
  font-weight: 600;
}

.step-item.active .step-number {
  background: linear-gradient(135deg, #2a6fd2, #4da2f0);
  color: #fff;
}

.step-item.completed .step-number {
  background: linear-gradient(135deg, #388e3c, #66bb6a);
  color: #fff;
}

.step-label {
  font-size: 13px;
  color: #6b8092;
}

.step-item.active .step-label {
  color: #17324b;
  font-weight: 600;
}

.step-content h4 {
  margin: 0 0 16px;
  font-size: 16px;
}

.rule-type-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 12px;
}

.rule-type-btn {
  padding: 16px;
  border-radius: 14px;
  border: 2px solid rgba(23, 50, 75, 0.12);
  background: #fff;
  text-align: left;
  cursor: pointer;
  transition: all 0.15s;
}

.rule-type-btn:hover {
  border-color: rgba(42, 111, 210, 0.3);
}

.rule-type-btn.active {
  border-color: #2a6fd2;
  background: rgba(42, 111, 210, 0.06);
}

.rule-type-btn strong {
  display: block;
  font-size: 14px;
  margin-bottom: 4px;
}

.rule-type-btn p {
  margin: 0;
  font-size: 12px;
  color: #5f7488;
}

.action-grid {
  display: flex;
  gap: 12px;
}

.action-btn {
  flex: 1;
  padding: 16px;
  border-radius: 14px;
  border: 2px solid rgba(23, 50, 75, 0.12);
  background: #fff;
  cursor: pointer;
  transition: all 0.15s;
}

.action-btn:hover {
  border-color: rgba(42, 111, 210, 0.3);
}

.action-btn.active {
  border-color: #2a6fd2;
  background: rgba(42, 111, 210, 0.06);
}

.action-btn strong {
  display: block;
  font-size: 14px;
  text-align: center;
}

.form-section {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.form-group {
  display: flex;
  flex-direction: column;
}

.form-group label {
  font-size: 13px;
  font-weight: 600;
  margin-bottom: 6px;
}

.form-group input,
.form-group select {
  padding: 10px 12px;
  border-radius: 10px;
  border: 1px solid rgba(23, 50, 75, 0.16);
  font-size: 14px;
  background: #fff;
}

.form-group input:focus,
.form-group select:focus {
  border-color: #2a6fd2;
  outline: none;
}

.checkbox-label {
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
}

.dialog-actions {
  display: flex;
  gap: 10px;
  justify-content: flex-end;
  margin-top: 24px;
}

.cancel-btn {
  padding: 10px 20px;
  border-radius: 10px;
  border: 1px solid rgba(23, 50, 75, 0.16);
  background: #fff;
  color: #17324b;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
}

.submit-btn {
  padding: 10px 20px;
  border-radius: 10px;
  border: none;
  background: linear-gradient(135deg, #2a6fd2, #4da2f0);
  color: #fff;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
}

.submit-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}
</style>
