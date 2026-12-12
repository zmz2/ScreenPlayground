<template>
  <v-dialog v-model="visible" max-width="560" persistent>
    <v-card class="qa-dialog">
      <v-card-title class="qa-dialog-title">
        <v-icon class="mr-2" color="primary" icon="mdi-wrench-clock-outline" size="22" />
        New Corrective Action Plan (CAPA)
      </v-card-title>
      <v-card-text>
        <v-form ref="formRef" @submit.prevent="handleCreate">
          <v-select
            v-model="form.ncId"
            density="compact"
            :items="ncOptions"
            label="Linked Nonconformity"
            required
            :rules="[v => !!v || 'Please select linked NC']"
            variant="outlined"
          />
          <v-select
            v-model="form.planOwner"
            density="compact"
            :items="ownerOptions"
            label="Plan Owner"
            required
            :rules="[v => !!v || 'Please select owner']"
            variant="outlined"
          />
          <v-text-field
            v-model="form.planDue"
            density="compact"
            label="Due Date"
            required
            :rules="[v => !!v || 'Please select due date']"
            type="date"
            variant="outlined"
          />
          <v-textarea
            v-model="form.rootCause"
            density="compact"
            label="Root Cause Analysis"
            required
            rows="2"
            :rules="[v => !!v || 'Please enter root cause analysis']"
            variant="outlined"
          />
          <v-textarea
            v-model="form.correctiveAction"
            density="compact"
            label="Corrective Actions"
            required
            rows="2"
            :rules="[v => !!v || 'Please enter corrective actions']"
            variant="outlined"
          />
          <v-textarea
            v-model="form.preventiveAction"
            density="compact"
            label="Preventive Measure"
            rows="2"
            variant="outlined"
          />
        </v-form>
      </v-card-text>
      <v-card-actions class="qa-dialog-actions">
        <v-spacer />
        <v-btn variant="text" @click="visible = false">Cancel</v-btn>
        <v-btn color="primary" variant="flat" @click="handleCreate">Create</v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>

<script setup>
  import { computed, ref, watch } from 'vue'
  import { qaDate, qaStamp } from '@/apps/quality-audit/data/qualityAuditMock'
  import { useQualityAuditStore } from '@/apps/quality-audit/stores/qualityAudit'

  const props = defineProps({ modelValue: Boolean })
  const emit = defineEmits(['update:modelValue', 'created'])

  const store = useQualityAuditStore()
  const visible = ref(false)
  const formRef = ref(null)
  const form = ref({
    ncId: '',
    planOwner: '',
    planDue: '',
    rootCause: '',
    correctiveAction: '',
    preventiveAction: '',
  })

  const ncOptions = computed(() =>
    store.nonconformities.map(nc => ({ title: `${nc.code} - ${nc.description.slice(0, 30)}`, value: nc.id })),
  )

  const ownerOptions = [
    { title: 'Zhou Yu', value: 'Zhou Yu' },
    { title: 'Lisa Qian', value: 'Lisa Qian' },
    { title: 'Jia Liu', value: 'Jia Liu' },
    { title: 'Chen Mo', value: 'Chen Mo' },
  ]

  watch(() => props.modelValue, val => {
    visible.value = val
    if (val) {
      form.value = { ncId: '', planOwner: '', planDue: '', rootCause: '', correctiveAction: '', preventiveAction: '' }
    }
  })

  watch(visible, val => {
    emit('update:modelValue', val)
  })

  function handleCreate () {
    if (!formRef.value?.validate()) return
    const today = new Date()
    emit('created', {
      ncId: form.value.ncId,
      planOwner: form.value.planOwner,
      planDue: form.value.planDue,
      planStatus: 'In Progress',
      rootCause: form.value.rootCause,
      correctiveAction: form.value.correctiveAction,
      preventiveAction: form.value.preventiveAction,
      createdAt: qaStamp(today),
      timeline: [{ time: qaStamp(today), title: 'Scheduling', note: `Assigned to ${form.value.planOwner}` }],
    })
    visible.value = false
  }
</script>

<style scoped>
.qa-dialog {
  border-radius: 18px;
  overflow: hidden;
}

.qa-dialog-title {
  font-weight: 800;
  letter-spacing: -0.02em;
  padding: 20px 24px 16px;
}

.qa-dialog-actions {
  padding: 12px 24px 20px;
}
</style>
