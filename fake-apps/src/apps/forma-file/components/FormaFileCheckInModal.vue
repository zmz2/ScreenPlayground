<template>
  <section v-if="modelValue" class="modal-mask" data-testid="alley-checkin-modal">
    <article class="modal-panel">
      <header class="modal-head">
        <h3>Check-in</h3>
        <button class="ghost" type="button" @click="close">Close</button>
      </header>

      <form class="form" @submit.prevent="submit">
        <label>
          Check-in Property
          <select v-model="form.propertyId" required>
            <option value="">Select</option>
            <option v-for="item in store.properties" :key="item.id" :value="item.id">
              {{ item.name }}
            </option>
          </select>
        </label>
        <label>
          Tenant Name
          <input v-model="form.tenantName" required type="text">
        </label>
        <label>
          Phone Number
          <input v-model="form.phone" required type="tel">
        </label>
        <label>
          Check-in Date
          <input v-model="form.checkInDate" required type="date">
        </label>
        <label>
          Contract End Date
          <input v-model="form.endDate" required type="date">
        </label>
        <label>
          Monthly Rent
          <input
            v-model.number="form.rent"
            min="0"
            required
            step="0.01"
            type="number"
          >
        </label>
        <label>
          Deposit
          <input v-model.number="form.deposit" min="0" step="0.01" type="number">
        </label>
        <label>
          Payment Cycle
          <select v-model="form.payCycle">
            <option value="Monthly">Monthly</option>
            <option value="Quarterly">Quarterly</option>
            <option value="Yearly">Yearly</option>
          </select>
        </label>
        <label>
          First Rent Due Date
          <input v-model="form.firstDueDate" required type="date">
        </label>
        <label class="span-full">
          Notes
          <input v-model="form.notes" placeholder="e.g. contract file location, number of keys" type="text">
        </label>

        <div class="actions">
          <button data-testid="alley-checkin-save" type="submit">Save Check-in</button>
          <button class="ghost" type="button" @click="close">Cancel</button>
        </div>
      </form>
    </article>
  </section>
</template>

<script setup>
  import { reactive, watch } from 'vue'
  import { useFormaFileStore } from '@/apps/forma-file/stores/formaFile'
  import { addMonths, todayText } from '@/apps/forma-file/utils/ui'

  const props = defineProps({
    modelValue: {
      type: Boolean,
      default: false,
    },
    propertyId: {
      type: String,
      default: '',
    },
  })

  const emit = defineEmits(['update:modelValue', 'success'])

  const store = useFormaFileStore()

  const form = reactive({
    propertyId: '',
    tenantName: '',
    phone: '',
    occupation: '',
    idCard: '',
    emergencyContact: '',
    checkInDate: todayText(),
    endDate: addMonths(todayText(), 12),
    rent: 0,
    deposit: 0,
    payCycle: 'Monthly',
    firstDueDate: addMonths(todayText(), 1),
    notes: '',
  })

  watch(
    () => props.modelValue,
    visible => {
      if (!visible) return
      resetForm(props.propertyId)
    },
    { immediate: true },
  )

  watch(
    () => props.propertyId,
    propertyId => {
      if (!props.modelValue) return
      resetForm(propertyId)
    },
  )

  function resetForm (propertyId = '') {
    const selectedId = String(propertyId || '')
    const property = store.properties.find(item => item.id === selectedId) || null
    form.propertyId = selectedId
    form.tenantName = ''
    form.phone = ''
    form.occupation = ''
    form.idCard = ''
    form.emergencyContact = ''
    form.checkInDate = todayText()
    form.endDate = addMonths(todayText(), 12)
    form.rent = property?.monthlyRent || 0
    form.deposit = property?.monthlyRent || 0
    form.payCycle = 'Monthly'
    form.firstDueDate = addMonths(todayText(), 1)
    form.notes = ''
  }

  function close () {
    emit('update:modelValue', false)
  }

  function submit () {
    const result = store.createCheckIn({
      propertyId: form.propertyId,
      tenantName: form.tenantName,
      phone: form.phone,
      occupation: form.occupation,
      idCard: form.idCard,
      emergencyContact: form.emergencyContact,
      checkInDate: form.checkInDate,
      endDate: form.endDate,
      rent: form.rent,
      deposit: form.deposit,
      payCycle: form.payCycle,
      firstDueDate: form.firstDueDate,
      notes: form.notes,
    })
    if (!result.ok) return
    emit('success', result)
    close()
  }
</script>

<style scoped>
.modal-mask {
  position: fixed;
  inset: 0;
  background: rgba(12, 20, 30, 0.5);
  z-index: 40;
  display: grid;
  place-items: center;
  padding: 16px;
  backdrop-filter: blur(4px);
}

.modal-panel {
  width: min(800px, 100%);
  max-height: 92vh;
  overflow: auto;
  border-radius: 16px;
  border: 1px solid #d6dfe9;
  background: #ffffff;
  box-shadow: 0 20px 40px rgba(10, 30, 52, 0.3);
  padding: 16px;
}

.modal-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  margin-bottom: 14px;
  padding-bottom: 12px;
  border-bottom: 1px solid #e2e8f0;
}

.modal-head h3 {
  margin: 0;
  font-size: 20px;
  color: #1a2b3d;
  font-weight: 700;
}

.form {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
}

label {
  display: grid;
  gap: 8px;
  font-size: 13px;
  color: #41526a;
  font-weight: 500;
}

label input,
label select {
  border: 1px solid #ccd7e4;
  border-radius: 10px;
  min-height: 44px;
  padding: 0 14px;
  font-size: 14px;
  background: #fff;
  transition: border-color 0.2s ease, box-shadow 0.2s ease, transform 0.2s ease;
}

label input:hover,
label select:hover {
  border-color: #99f6e4;
}

label input:focus,
label select:focus {
  outline: none;
  border-color: #0d9488;
  box-shadow: 0 0 0 3px rgba(13, 148, 136, 0.12);
  transform: translateY(-1px);
}

.span-full {
  grid-column: span 2;
}

.actions {
  grid-column: span 2;
  display: flex;
  gap: 10px;
  margin-top: 4px;
}

button {
  height: 44px;
  border: 1px solid #0d9488;
  background: linear-gradient(135deg, #0d9488, #0f766e);
  color: #ffffff;
  border-radius: 10px;
  font-size: 14px;
  cursor: pointer;
  padding: 0 20px;
  font-weight: 600;
  transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
  position: relative;
  overflow: hidden;
}

button::after {
  content: '';
  position: absolute;
  inset: 0;
  background: linear-gradient(135deg, rgba(255,255,255,0.15), transparent);
  opacity: 0;
  transition: opacity 0.25s ease;
}

button:focus-visible {
  outline: 2.5px solid #0d9488;
  outline-offset: 2px;
  box-shadow: 0 0 0 4px rgba(13, 148, 136, 0.15);
}

button:hover {
  background: linear-gradient(135deg, #14b8a6, #0d9488);
  box-shadow: 0 4px 16px rgba(13, 148, 136, 0.3);
  transform: translateY(-2px);
}

button:hover::after {
  opacity: 1;
}

button:active {
  transform: scale(0.97);
}

.ghost {
  border-color: #99f6e4;
  background: #ffffff;
  color: #0d9488;
}

.ghost:hover {
  background: #f0fdfb;
  border-color: #5eead4;
}

@media (max-width: 720px) {
  .form {
    grid-template-columns: 1fr;
  }

  .span-full,
  .actions {
    grid-column: span 1;
  }
}
</style>
