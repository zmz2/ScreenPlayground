<template>
  <v-dialog v-model="visible" max-width="560" persistent>
    <v-card class="qa-dialog">
      <v-card-title class="qa-dialog-title">
        <v-icon class="mr-2" color="warning" icon="mdi-alert-octagon-outline" size="22" />
        New Nonconformity
      </v-card-title>
      <v-card-text>
        <v-form ref="formRef" @submit.prevent="handleCreate">
          <v-select
            v-model="form.source"
            density="compact"
            :items="sourceOptions"
            label="Source"
            required
            :rules="[v => !!v || 'Please select source']"
            variant="outlined"
          />
          <v-select
            v-model="form.severity"
            density="compact"
            :items="severityOptions"
            label="Severity Level"
            required
            :rules="[v => !!v || 'Please select severity level']"
            variant="outlined"
          />
          <v-select
            v-model="form.riskLevel"
            density="compact"
            :items="riskOptions"
            label="Risk Level"
            variant="outlined"
          />
          <v-text-field
            v-model="form.discoveryProcess"
            density="compact"
            label="Discovery Process Step"
            required
            :rules="[v => !!v || 'Please enter discovery process step']"
            variant="outlined"
          />
          <v-text-field
            v-model="form.owner"
            density="compact"
            label="Assignee"
            required
            :rules="[v => !!v || 'Please enter assignee']"
            variant="outlined"
          />
          <v-textarea
            v-model="form.description"
            density="compact"
            label="Issue Description"
            required
            rows="3"
            :rules="[v => !!v || 'Please enter issue description']"
            variant="outlined"
          />
        </v-form>
      </v-card-text>
      <v-card-actions class="qa-dialog-actions">
        <v-spacer />
        <v-btn variant="text" @click="visible = false">Cancel</v-btn>
        <v-btn color="warning" variant="flat" @click="handleCreate">Create</v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>

<script setup>
  import { ref, watch } from 'vue'
  import { qaDate, qaStamp } from '@/apps/quality-audit/data/qualityAuditMock'

  const props = defineProps({ modelValue: Boolean })
  const emit = defineEmits(['update:modelValue', 'created'])

  const visible = ref(false)
  const formRef = ref(null)
  const form = ref({
    source: '',
    severity: '',
    riskLevel: 'Medium',
    discoveryProcess: '',
    owner: '',
    description: '',
  })

  const sourceOptions = [
    { title: 'Inspection Found', value: 'Inspection Found' },
    { title: 'Customer Feedback', value: 'Customer Feedback' },
    { title: 'Internal Audit', value: 'Internal Audit' },
    { title: 'Supplier Incoming', value: 'Supplier Incoming' },
  ]

  const severityOptions = [
    { title: 'Critical', value: 'Critical' },
    { title: 'Major', value: 'Major' },
    { title: 'Minor', value: 'Minor' },
  ]

  const riskOptions = [
    { title: 'High Risk', value: 'High' },
    { title: 'Medium Risk', value: 'Medium' },
    { title: 'Low Risk', value: 'Low' },
  ]

  watch(() => props.modelValue, val => {
    visible.value = val
    if (val) {
      form.value = { source: '', severity: '', riskLevel: 'Medium', discoveryProcess: '', owner: '', description: '' }
    }
  })

  watch(visible, val => {
    emit('update:modelValue', val)
  })

  function handleCreate () {
    if (!formRef.value?.validate()) return
    const today = new Date()
    emit('created', {
      source: form.value.source,
      severity: form.value.severity,
      riskLevel: form.value.riskLevel,
      discoveryProcess: form.value.discoveryProcess,
      owner: form.value.owner,
      description: form.value.description,
      status: 'New',
      discoveryDate: qaDate(today),
      occurrenceDate: qaDate(today),
      createdAt: qaStamp(today),
      timeline: [{ time: qaStamp(today), title: 'Registered', note: 'Nonconformity record created.' }],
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
