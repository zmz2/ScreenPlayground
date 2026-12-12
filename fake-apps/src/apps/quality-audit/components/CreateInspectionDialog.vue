<template>
  <v-dialog v-model="visible" max-width="560" persistent>
    <v-card class="qa-dialog">
      <v-card-title class="qa-dialog-title">
        <v-icon class="mr-2" color="primary" icon="mdi-clipboard-text-outline" size="22" />
        New Inspection Checklist
      </v-card-title>
      <v-card-text>
        <v-form ref="formRef" @submit.prevent="handleCreate">
          <v-select
            v-model="form.inspectorType"
            density="compact"
            :items="inspectorTypeOptions"
            label="Inspection Type"
            required
            :rules="[v => !!v || 'Please select inspection type']"
            variant="outlined"
          />
          <v-text-field
            v-model="form.station"
            density="compact"
            label="Workstation"
            required
            :rules="[v => !!v || 'Please enter workstation']"
            variant="outlined"
          />
          <v-text-field
            v-model="form.inspector"
            density="compact"
            label="Inspector"
            required
            :rules="[v => !!v || 'Please enter inspector']"
            variant="outlined"
          />
          <v-text-field
            v-model="form.batchLabel"
            density="compact"
            label="Lot Tag"
            required
            :rules="[v => !!v || 'Please enter lot tag']"
            variant="outlined"
          />
          <v-textarea
            v-model="form.note"
            density="compact"
            label="Remark"
            rows="2"
            variant="outlined"
          />
        </v-form>
      </v-card-text>
      <v-card-actions class="qa-dialog-actions">
        <v-spacer />
        <v-btn variant="text" @click="visible = false">Cancel</v-btn>
        <v-btn color="success" variant="flat" @click="handleCreate">Create</v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>

<script setup>
  import { ref, watch } from 'vue'
  import { qaStamp } from '@/apps/quality-audit/data/qualityAuditMock'

  const props = defineProps({ modelValue: Boolean })
  const emit = defineEmits(['update:modelValue', 'created'])

  const visible = ref(false)
  const formRef = ref(null)
  const form = ref({
    inspectorType: '',
    station: '',
    inspector: '',
    batchLabel: '',
    note: '',
  })

  const inspectorTypeOptions = [
    { title: 'IQC Incoming Inspection', value: 'IQC' },
    { title: 'IPQC In-Process Inspection', value: 'IPQC' },
    { title: 'OQC Outgoing Inspection', value: 'OQC' },
  ]

  watch(() => props.modelValue, val => {
    visible.value = val
    if (val) {
      form.value = { inspectorType: '', station: '', inspector: '', batchLabel: '', note: '' }
    }
  })

  watch(visible, val => {
    emit('update:modelValue', val)
  })

  function handleCreate () {
    if (!formRef.value?.validate()) return
    emit('created', {
      inspectorType: form.value.inspectorType,
      station: form.value.station,
      inspector: form.value.inspector,
      batchLabel: form.value.batchLabel,
      note: form.value.note,
      createdAt: qaStamp(new Date()),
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
