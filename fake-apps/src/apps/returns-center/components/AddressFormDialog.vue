<template>
  <div v-if="visible" class="dialog-overlay" @click.self="$emit('close')">
    <div class="dialog-content">
      <h3>{{ isEdit ? 'Edit Address' : 'Add Return Address' }}</h3>

      <div class="form-grid">
        <div class="form-group">
          <label>Warehouse Name <span class="required">*</span></label>
          <input
            v-model="form.warehouseName"
            :class="{ error: errors.warehouseName }"
            placeholder="Enter warehouse name"
            type="text"
          >
          <span v-if="errors.warehouseName" class="error-msg">{{ errors.warehouseName }}</span>
        </div>

        <div class="form-group">
          <label>Contact Person <span class="required">*</span></label>
          <input
            v-model="form.contactName"
            :class="{ error: errors.contactName }"
            placeholder="Enter contact name"
            type="text"
          >
          <span v-if="errors.contactName" class="error-msg">{{ errors.contactName }}</span>
        </div>

        <div class="form-group">
          <label>Phone <span class="required">*</span></label>
          <input
            v-model="form.contactPhone"
            :class="{ error: errors.contactPhone }"
            maxlength="11"
            placeholder="Enter 11-digit phone number"
            type="tel"
          >
          <span v-if="errors.contactPhone" class="error-msg">{{ errors.contactPhone }}</span>
        </div>

        <div class="form-group">
          <label>Zip Code</label>
          <input
            v-model="form.zipCode"
            :class="{ error: errors.zipCode }"
            maxlength="6"
            placeholder="Enter zip code"
            type="text"
          >
          <span v-if="errors.zipCode" class="error-msg">{{ errors.zipCode }}</span>
        </div>

        <div class="form-group">
          <label>Province <span class="required">*</span></label>
          <input
            v-model="form.province"
            :class="{ error: errors.province }"
            placeholder="e.g. Guangdong Province"
            type="text"
          >
          <span v-if="errors.province" class="error-msg">{{ errors.province }}</span>
        </div>

        <div class="form-group">
          <label>City <span class="required">*</span></label>
          <input
            v-model="form.city"
            :class="{ error: errors.city }"
            placeholder="e.g. Shenzhen City"
            type="text"
          >
          <span v-if="errors.city" class="error-msg">{{ errors.city }}</span>
        </div>

        <div class="form-group">
          <label>District <span class="required">*</span></label>
          <input
            v-model="form.district"
            :class="{ error: errors.district }"
            placeholder="e.g. Nanshan District"
            type="text"
          >
          <span v-if="errors.district" class="error-msg">{{ errors.district }}</span>
        </div>

        <div class="form-group full-width">
          <label>Detailed Address <span class="required">*</span></label>
          <textarea
            v-model="form.detail"
            :class="{ error: errors.detail }"
            placeholder="Enter street, house number, etc."
            rows="2"
          />
          <span v-if="errors.detail" class="error-msg">{{ errors.detail }}</span>
        </div>

        <div class="form-group full-width">
          <label class="checkbox-label">
            <input v-model="form.isDefault" type="checkbox">
            Set as default address
          </label>
        </div>
      </div>

      <div class="dialog-actions">
        <button class="cancel-btn" @click="$emit('close')">Cancel</button>
        <button class="submit-btn" :disabled="submitting" @click="handleSubmit">
          {{ submitting ? 'Saving...' : (isEdit ? 'Save Changes' : 'Add Address') }}
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
  import { computed, reactive, ref, watch } from 'vue'

  const props = defineProps({
    visible: { type: Boolean, default: false },
    editData: { type: Object, default: null },
  })

  const emit = defineEmits(['close', 'save'])

  const submitting = ref(false)

  const form = reactive({
    warehouseName: '',
    contactName: '',
    contactPhone: '',
    province: '',
    city: '',
    district: '',
    detail: '',
    zipCode: '',
    isDefault: false,
  })

  const errors = reactive({})

  const isEdit = computed(() => !!props.editData)

  watch(
    () => props.visible,
    val => {
      if (val) {
        if (props.editData) {
          Object.assign(form, props.editData)
        } else {
          resetForm()
        }
        clearErrors()
      }
    },
  )

  function resetForm () {
    form.warehouseName = ''
    form.contactName = ''
    form.contactPhone = ''
    form.province = ''
    form.city = ''
    form.district = ''
    form.detail = ''
    form.zipCode = ''
    form.isDefault = false
  }

  function clearErrors () {
    for (const key of Object.keys(errors)) delete errors[key]
  }

  function validate () {
    clearErrors()
    let valid = true

    if (!form.warehouseName.trim()) {
      errors.warehouseName = 'Please enter warehouse name'
      valid = false
    }

    if (!form.contactName.trim()) {
      errors.contactName = 'Please enter contact name'
      valid = false
    }

    const phoneRegex = /^1[3-9]\d{9}$/
    if (!form.contactPhone) {
      errors.contactPhone = 'Please enter phone number'
      valid = false
    } else if (!phoneRegex.test(form.contactPhone)) {
      errors.contactPhone = 'Please enter valid 11-digit phone number'
      valid = false
    }

    if (!form.province.trim()) {
      errors.province = 'Please enter province'
      valid = false
    }
    if (!form.city.trim()) {
      errors.city = 'Please enter city'
      valid = false
    }
    if (!form.district.trim()) {
      errors.district = 'Please enter district'
      valid = false
    }
    if (!form.detail.trim()) {
      errors.detail = 'Please enter detailed address'
      valid = false
    }

    if (form.zipCode) {
      const zipRegex = /^\d{6}$/
      if (!zipRegex.test(form.zipCode)) {
        errors.zipCode = 'Invalid zip code format'
        valid = false
      }
    }

    return valid
  }

  async function handleSubmit () {
    if (!validate()) return

    submitting.value = true
    try {
      emit('save', { ...form })
    } finally {
      submitting.value = false
    }
  }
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
  width: 520px;
  max-width: 90vw;
  max-height: 90vh;
  overflow-y: auto;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.2);
  animation: slideUp 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
}

@keyframes slideUp {
  from { opacity: 0; transform: translateY(20px); }
  to { opacity: 1; transform: translateY(0); }
}

.dialog-content h3 {
  margin: 0 0 20px;
  font-size: 18px;
}

.form-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
}

.form-group {
  display: flex;
  flex-direction: column;
}

.form-group.full-width {
  grid-column: 1 / -1;
}

.form-group label {
  font-size: 13px;
  font-weight: 600;
  color: #17324b;
  margin-bottom: 6px;
}

.required {
  color: #ce4a59;
}

.form-group input,
.form-group textarea {
  padding: 10px 12px;
  border-radius: 10px;
  border: 1px solid rgba(23, 50, 75, 0.16);
  font-size: 14px;
  color: #17324b;
  background: #fff;
  outline: none;
  transition: border-color 0.2s;
}

.form-group input:focus,
.form-group textarea:focus {
  border-color: #2a6fd2;
}

.form-group input.error,
.form-group textarea.error {
  border-color: #ce4a59;
}

.error-msg {
  font-size: 12px;
  color: #ce4a59;
  margin-top: 4px;
}

.checkbox-label {
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
}

.checkbox-label input {
  width: 16px;
  height: 16px;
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
  transition: opacity 0.2s;
}

.submit-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}
</style>
