<template>
  <div class="patient-form">
    <div class="form-header">
      <svg fill="currentColor" height="16" viewBox="0 0 24 24" width="16">
        <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z" />
      </svg>
      <span>Patient Information</span>
    </div>
    <v-text-field
      data-testid="clinic-patient-name"
      density="comfortable"
      :error-messages="nameError ? [nameError] : []"
      label="Name"
      :model-value="info.name"
      :success-messages="nameSuccessMessage"
      @update:model-value="emitUpdate('name', $event)"
    />
    <v-text-field
      data-testid="clinic-patient-phone"
      density="comfortable"
      :error-messages="phoneError ? [phoneError] : []"
      label="Phone Number"
      :model-value="info.phone"
      :success-messages="phoneSuccessMessage"
      @update:model-value="emitUpdate('phone', $event)"
    />
    <v-textarea
      data-testid="clinic-patient-note"
      density="comfortable"
      label="Notes"
      :model-value="info.note"
      @update:model-value="emitUpdate('note', $event)"
    />
  </div>
</template>

<script setup>
  import { computed } from 'vue'

  const props = defineProps({
    info: {
      type: Object,
      required: true,
    },
    nameError: {
      type: String,
      default: '',
    },
    phoneError: {
      type: String,
      default: '',
    },
    nameTouched: {
      type: Boolean,
      default: false,
    },
    phoneTouched: {
      type: Boolean,
      default: false,
    },
  })

  const emit = defineEmits(['update'])

  const phonePattern = /^1[3-9]\d{9}$/
  const normalizedPhone = computed(() => (props.info.phone || '').trim())
  const isPhoneValid = computed(() => phonePattern.test(normalizedPhone.value))
  const normalizedName = computed(() => (props.info.name || '').trim())

  const nameSuccessMessage = computed(() => {
    if (!props.nameTouched || !normalizedName.value || props.nameError) return ''
    return 'Filled'
  })

  const phoneSuccessMessage = computed(() => {
    if (!props.phoneTouched || !normalizedPhone.value || props.phoneError) return ''
    if (isPhoneValid.value) return 'Format correct'
    return ''
  })

  function emitUpdate (key, value) {
    emit('update', { ...props.info, [key]: value })
  }
</script>

<style scoped>
.patient-form {
  padding: 16px;
  border-radius: 14px;
  background: linear-gradient(160deg, #f7faf9 0%, #f0f5f7 100%);
  border: 1px solid rgba(45, 107, 114, 0.1);
  box-shadow: 0 2px 8px rgba(45, 107, 114, 0.06);
}

.form-header {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 14px;
  padding-bottom: 10px;
  border-bottom: 1px solid rgba(45, 107, 114, 0.1);
  color: #1a5f7a;
  font-weight: 700;
  font-size: 0.95rem;
}

.form-header svg {
  color: #2d6b72;
}
</style>
