<template>
  <v-dialog v-model="visible" max-width="560" persistent>
    <v-card class="qa-dialog">
      <v-card-title class="qa-dialog-title">
        <v-icon class="mr-2" color="error" icon="mdi-message-alert" size="22" />
        New Customer Complaint
      </v-card-title>
      <v-card-text>
        <v-form ref="formRef" @submit.prevent="handleCreate">
          <v-text-field
            v-model="form.customer"
            density="compact"
            label="Customer Name"
            required
            :rules="[v => !!v || 'Please enter customer name']"
            variant="outlined"
          />
          <v-text-field
            v-model="form.product"
            density="compact"
            label="Product Name"
            required
            :rules="[v => !!v || 'Please enter product name']"
            variant="outlined"
          />
          <v-text-field
            v-model="form.lot"
            density="compact"
            label="Related Lot"
            required
            :rules="[v => !!v || 'Please enter lot number']"
            variant="outlined"
          />
          <v-select
            v-model="form.category"
            density="compact"
            :items="categoryOptions"
            label="Complaint Category"
            required
            :rules="[v => !!v || 'Please select category']"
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
          <v-text-field
            v-model="form.handler"
            density="compact"
            label="Owner"
            required
            :rules="[v => !!v || 'Please enter owner']"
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
        <v-btn color="error" variant="flat" @click="handleCreate">Create</v-btn>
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
    customer: '',
    product: '',
    lot: '',
    category: '',
    severity: '',
    handler: '',
    description: '',
  })

  const categoryOptions = [
    { title: 'Dimensional Deviation', value: 'Dimensional Deviation' },
    { title: 'Appearance Defect', value: 'Appearance Defect' },
    { title: 'Performance Issues', value: 'Performance Issues' },
    { title: 'Documentation Issue', value: 'Documentation Issue' },
    { title: 'Delivery Delayed', value: 'Delivery Delayed' },
  ]

  const severityOptions = [
    { title: 'Critical', value: 'Critical' },
    { title: 'Major', value: 'Major' },
    { title: 'Minor', value: 'Minor' },
  ]

  watch(() => props.modelValue, val => {
    visible.value = val
    if (val) {
      form.value = { customer: '', product: '', lot: '', category: '', severity: '', handler: '', description: '' }
    }
  })

  watch(visible, val => {
    emit('update:modelValue', val)
  })

  function handleCreate () {
    if (!formRef.value?.validate()) return
    const today = new Date()
    const now = Date.now()
    const code = `COMP-${now.toString().slice(-6)}-${String(Math.floor(Math.random() * 1000)).padStart(3, `0`)}`
    emit('created', {
      code,
      customer: form.value.customer,
      product: form.value.product,
      lot: form.value.lot,
      category: form.value.category,
      severity: form.value.severity,
      handler: form.value.handler,
      description: form.value.description,
      status: 'In Progress',
      receivedAt: qaStamp(today),
      dueDate: qaDate(new Date(now + 1000 * 60 * 60 * 24 * 7)),
      timeline: [{ time: qaStamp(today), title: 'Registered', note: 'Customer complaint registered.' }],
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
