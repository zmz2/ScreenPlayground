<template>
  <form class="automation-builder" @submit.prevent="save">
    <div>
      <p class="builder-label">Rule Draft</p>
      <h3>New Automation</h3>
      <p>Fill in trigger, additional conditions, and actions. After saving, it will be added to the rules list.</p>
    </div>

    <label>
      <span>Rule Name</span>
      <input v-model="name" data-testid="smart-automation-name" placeholder="e.g.: Evening Arrival Light Automation" type="text">
    </label>

    <label>
      <span>Trigger</span>
      <select v-model="trigger" data-testid="smart-automation-trigger">
        <option v-for="item in triggerOptions" :key="item" :value="item">{{ item }}</option>
      </select>
    </label>

    <label>
      <span>Additional Condition</span>
      <select v-model="conditionDraft" data-testid="smart-automation-condition">
        <option value="">None</option>
        <option v-for="item in conditionOptions" :key="item" :value="item">{{ item }}</option>
      </select>
    </label>

    <div class="chip-row">
      <button class="ghost-btn" data-testid="smart-add-automation-condition" type="button" @click="appendCondition">Add Condition</button>
      <span v-for="item in conditions" :key="item" class="condition-chip">{{ item }}</span>
    </div>

    <label>
      <span>Action</span>
      <select v-model="actionDraft" data-testid="smart-automation-action">
        <option v-for="item in actionOptions" :key="item" :value="item">{{ item }}</option>
      </select>
    </label>

    <div class="chip-row" data-testid="smart-automation-actions">
      <button
        class="ghost-btn"
        data-testid="smart-add-automation-action"
        :disabled="!actionDraft || actions.includes(actionDraft)"
        type="button"
        @click="appendAction"
      >
        Add Action
      </button>
      <span v-for="item in actions" :key="item" class="action-chip">
        {{ item }}
        <button :aria-label="`Remove ${item}`" :title="`Remove ${item}`" type="button" @click="removeAction(item)">×</button>
      </span>
    </div>

    <label class="inline-row">
      <input v-model="enabled" type="checkbox">
      <span>Enable immediately after saving</span>
    </label>

    <button class="primary-btn" data-testid="smart-save-automation" :disabled="!canSave" type="submit">Save Rule</button>
  </form>
</template>

<script setup>
  import { computed, ref } from 'vue'

  const props = defineProps({
    triggerOptions: {
      type: Array,
      default: () => [],
    },
    actionOptions: {
      type: Array,
      default: () => [],
    },
    conditionOptions: {
      type: Array,
      default: () => [],
    },
  })

  const emit = defineEmits(['save'])
  const name = ref('')
  const trigger = ref(props.triggerOptions[0] || '')
  const conditionDraft = ref(props.conditionOptions[0] || '')
  const conditions = ref([])
  const actionDraft = ref(props.actionOptions[0] || '')
  const actions = ref([])
  const enabled = ref(true)
  const canSave = computed(() => !!trigger.value && actions.value.length > 0)

  function appendCondition () {
    if (!conditionDraft.value) return
    if (!conditions.value.includes(conditionDraft.value)) conditions.value.push(conditionDraft.value)
  }

  function appendAction () {
    if (!actionDraft.value || actions.value.includes(actionDraft.value)) return
    actions.value.push(actionDraft.value)
    actionDraft.value = props.actionOptions.find(item => !actions.value.includes(item)) || ''
  }

  function removeAction (item) {
    actions.value = actions.value.filter(action => action !== item)
    if (!actionDraft.value) actionDraft.value = item
  }

  function save () {
    if (!canSave.value) return
    emit('save', {
      name: name.value.trim(),
      trigger: trigger.value,
      conditions: conditions.value,
      actions: [...actions.value],
      enabled: enabled.value,
    })
    name.value = ''
    conditions.value = []
    actions.value = []
    actionDraft.value = props.actionOptions[0] || ''
  }
</script>

<style scoped>
.automation-builder {
  border-radius: 28px;
  padding: 22px;
  background: linear-gradient(180deg, rgba(251, 248, 242, 0.96), rgba(244, 238, 228, 0.96));
  border: 1px solid rgba(128, 96, 55, 0.18);
  display: grid;
  gap: 14px;
}

.builder-label {
  margin: 0 0 6px;
  font-size: 0.72rem;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: rgba(117, 83, 40, 0.72);
}

h3 {
  margin: 0;
}

p {
  margin: 8px 0 0;
  line-height: 1.55;
  color: rgba(46, 38, 27, 0.76);
}

label {
  display: grid;
  gap: 6px;
}

label span {
  font-size: 0.9rem;
  color: rgba(57, 46, 34, 0.78);
}

input[type='text'],
select {
  width: 100%;
  border-radius: 14px;
  border: 1px solid rgba(120, 92, 52, 0.2);
  background: rgba(255, 255, 255, 0.92);
  padding: 12px 14px;
  font: inherit;
}

.inline-row {
  display: flex;
  align-items: center;
  gap: 10px;
}

.chip-row {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.condition-chip,
.action-chip,
.ghost-btn,
.primary-btn {
  border-radius: 999px;
  padding: 10px 14px;
  font: inherit;
}

.ghost-btn {
  border: 0;
  cursor: pointer;
  background: rgba(139, 104, 56, 0.12);
  color: #7a5630;
}

.condition-chip,
.action-chip {
  background: rgba(139, 104, 56, 0.1);
  color: #7a5630;
}

.action-chip {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

.action-chip button {
  border: 0;
  background: transparent;
  color: inherit;
  cursor: pointer;
  font: inherit;
  line-height: 1;
  padding: 0;
}

.primary-btn {
  border: 0;
  cursor: pointer;
  background: #7a5630;
  color: #fff;
}

.primary-btn:disabled {
  cursor: not-allowed;
  opacity: 0.55;
}
</style>
