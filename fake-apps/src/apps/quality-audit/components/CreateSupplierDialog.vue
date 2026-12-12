<template>
  <v-dialog v-model="visible" max-width="520" persistent>
    <v-card class="qa-dialog">
      <v-card-title class="qa-dialog-title">
        <v-icon class="mr-2" color="success" icon="mdi-factory" size="22" />
        New Supplier
      </v-card-title>
      <v-card-text>
        <v-form ref="formRef" @submit.prevent="handleCreate">
          <v-text-field
            v-model="form.code"
            density="compact"
            label="Supplier Code"
            required
            :rules="[v => !!v || 'Please enter code']"
            variant="outlined"
          />
          <v-text-field
            v-model="form.name"
            density="compact"
            label="Supplier Name"
            required
            :rules="[v => !!v || 'Please enter name']"
            variant="outlined"
          />
          <v-select
            v-model="form.category"
            density="compact"
            :items="categoryOptions"
            label="Category"
            variant="outlined"
          />
          <v-text-field
            v-model="form.contact"
            density="compact"
            label="Contact"
            variant="outlined"
          />
          <v-text-field
            v-model="form.phone"
            density="compact"
            label="Phone"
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
    code: '',
    name: '',
    category: '',
    contact: '',
    phone: '',
  })

  const categoryOptions = [
    { title: 'Machining', value: 'Machining' },
    { title: 'Raw Materials', value: 'Raw Materials' },
    { title: 'Seals', value: 'Seals' },
    { title: 'Electronic Components', value: 'Electronic Components' },
    { title: 'Packaging', value: 'Packaging' },
  ]

  watch(() => props.modelValue, val => {
    visible.value = val
    if (val) {
      form.value = { code: '', name: '', category: '', contact: '', phone: '' }
    }
  })

  watch(visible, val => {
    emit('update:modelValue', val)
  })

  function handleCreate () {
    if (!formRef.value?.validate()) return
    const today = new Date()
    emit('created', {
      code: form.value.code,
      name: form.value.name,
      category: form.value.category,
      contact: form.value.contact,
      phone: form.value.phone,
      rating: 'C',
      score: 0,
      metrics: { quality: 0, delivery: 0, cost: 0, service: 0 },
      history: [{ date: qaStamp(today), event: 'New', result: 'New', detail: 'New supplier registered' }],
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
