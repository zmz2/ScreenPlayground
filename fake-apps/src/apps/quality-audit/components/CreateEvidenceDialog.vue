<template>
  <v-dialog v-model="visible" max-width="500" persistent>
    <v-card class="qa-dialog">
      <v-card-title class="qa-dialog-title">
        <v-icon class="mr-2" color="info" icon="mdi-folder-search-outline" size="22" />
        New evidence record created
      </v-card-title>
      <v-card-text>
        <v-form ref="formRef" @submit.prevent="handleCreate">
          <v-select
            v-model="form.type"
            density="compact"
            :items="typeOptions"
            label="Evidence Type"
            required
            :rules="[v => !!v || 'Please select type']"
            variant="outlined"
          />
          <v-text-field
            v-model="form.label"
            density="compact"
            label="Tag"
            required
            :rules="[v => !!v || 'Please enter tag']"
            variant="outlined"
          />
          <v-select
            v-model="form.isCritical"
            density="compact"
            :items="criticalOptions"
            label="Critical Evidence"
            variant="outlined"
          />
          <v-textarea
            v-model="form.description"
            density="compact"
            label="Description"
            rows="2"
            variant="outlined"
          />
        </v-form>
      </v-card-text>
      <v-card-actions class="qa-dialog-actions">
        <v-spacer />
        <v-btn variant="text" @click="visible = false">Cancel</v-btn>
        <v-btn color="info" variant="flat" @click="handleCreate">Create</v-btn>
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
    type: '',
    label: '',
    isCritical: false,
    description: '',
  })

  const typeOptions = [
    { title: 'Checklist', value: 'checklist' },
    { title: 'Photo', value: 'photo' },
    { title: 'Document', value: 'document' },
    { title: 'Report', value: 'report' },
  ]

  const criticalOptions = [
    { title: 'Yes', value: true },
    { title: 'No', value: false },
  ]

  watch(() => props.modelValue, val => {
    visible.value = val
    if (val) {
      form.value = { type: '', label: '', isCritical: false, description: '' }
    }
  })

  watch(visible, val => {
    emit('update:modelValue', val)
  })

  function handleCreate () {
    if (!formRef.value?.validate()) return
    emit('created', {
      type: form.value.type,
      label: form.value.label,
      isCritical: form.value.isCritical,
      description: form.value.description,
      ncId: '',
      previewUrl: '',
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
