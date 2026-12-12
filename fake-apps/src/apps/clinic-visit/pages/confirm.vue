<template>
  <v-container class="clinic-confirm" data-testid="clinic-confirm-page" fluid>
    <!-- Step Indicator -->
    <div class="step-indicator">
      <div class="step-item" :class="{ active: true, completed: false }">
        <span class="step-num">1</span>
        <span class="step-label">Triage</span>
      </div>
      <div class="step-line" />
      <div class="step-item" :class="{ active: true, completed: false }">
        <span class="step-num">2</span>
        <span class="step-label">Select Doctor</span>
      </div>
      <div class="step-line" />
      <div class="step-item" :class="{ active: true, completed: false }">
        <span class="step-num">3</span>
        <span class="step-label">Select Time</span>
      </div>
      <div class="step-line" />
      <div class="step-item active">
        <span class="step-num">4</span>
        <span class="step-label">Confirm</span>
      </div>
    </div>

    <!-- Toast Notification -->
    <div v-if="toastText" class="clinic-toast" :class="`toast-${toastType}`">
      <span>{{ toastText }}</span>
    </div>

    <!-- Confirmation Dialog -->
    <v-dialog v-model="showConfirmDialog" max-width="420">
      <v-card class="confirm-dialog-card">
        <v-card-title class="dialog-title">
          <svg fill="currentColor" height="24" viewBox="0 0 24 24" width="24">
            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z" />
          </svg>
          Confirm Booking Information
        </v-card-title>
        <v-card-text class="dialog-content">
          <div class="dialog-info-row">
            <span class="dialog-label">Doctor:</span>
            <span class="dialog-value">{{ store.selectedDoctor?.name || 'Not Selected' }}</span>
          </div>
          <div class="dialog-info-row">
            <span class="dialog-label">Time:</span>
            <span class="dialog-value">{{ store.selectedSlot?.datetime || 'Not Selected' }}</span>
          </div>
          <div class="dialog-info-row">
            <span class="dialog-label">Patient:</span>
            <span class="dialog-value">{{ store.patientInfo.name || 'Not Provided' }}</span>
          </div>
          <div class="dialog-info-row">
            <span class="dialog-label">Phone:</span>
            <span class="dialog-value">{{ store.patientInfo.phone || 'Not Provided' }}</span>
          </div>
          <p class="dialog-note">Once confirmed, the booking will be submitted directly. Continue?</p>
        </v-card-text>
        <v-card-actions class="dialog-actions">
          <v-btn variant="text" @click="showConfirmDialog = false">Go Back</v-btn>
          <v-btn color="primary" variant="flat" @click="confirmSubmit">Confirm Submit</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
    <section class="page-top">
      <div class="page-title-group">
        <button
          class="back-btn"
          title="Back"
          @click="router.push(store.selectedDoctorId ? `/apps/clinic-visit/doctor/${store.selectedDoctorId}` : '/apps/clinic-visit')"
        >
          <svg fill="currentColor" height="20" viewBox="0 0 24 24" width="20">
            <path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z" />
          </svg>
        </button>
        <div>
          <h1 class="page-title">Confirm Booking</h1>
          <p class="page-subtitle">Review information and submit booking</p>
        </div>
      </div>
      <v-btn color="secondary" size="small" variant="tonal" @click="router.push('/apps/clinic-visit/history')">
        View Booking Progress
      </v-btn>
    </section>

    <v-row align="stretch">
      <v-col cols="12" lg="7">
        <section class="panel">
          <h2>Confirm Booking Information</h2>
          <p class="lead-copy">Review patient information and preparation items, then submit.</p>

          <section class="summary-strip">
            <article class="summary-card">
              <span class="summary-label">Doctor</span>
              <strong data-testid="clinic-confirm-doctor-name">{{ store.selectedDoctor?.name || 'Not Selected' }}</strong>
              <p data-testid="clinic-confirm-doctor-meta">{{ store.selectedDoctor?.specialty || '-' }} · {{ store.selectedDoctor?.hospital || '-' }}</p>
            </article>
            <article class="summary-card">
              <span class="summary-label">Time</span>
              <strong data-testid="clinic-confirm-slot-datetime">{{ store.selectedSlot?.datetime || 'Not Selected' }}</strong>
              <p data-testid="clinic-confirm-slot-meta">{{ store.selectedSlot?.mode || '-' }} · Fee ¥{{ store.selectedDoctor?.fee || '-' }}</p>
            </article>
          </section>

          <PatientForm
            :info="store.patientInfo"
            :name-error="nameError"
            :name-touched="nameTouched"
            :phone-error="phoneError"
            :phone-touched="phoneTouched"
            @update="handlePatientUpdate"
          />

          <section class="prep-grid">
            <article class="prep-card">
              <h2>Pre-visit Preparation</h2>
              <v-checkbox
                v-for="item in store.checklist"
                :key="item.id"
                density="comfortable"
                hide-details
                :label="item.label"
                :model-value="item.done"
                @update:model-value="store.toggleChecklist(item.id)"
              />
              <v-switch
                color="primary"
                density="comfortable"
                label="Enable Arrival Reminder"
                :model-value="store.reminderEnabled"
                @update:model-value="store.setReminder"
              />
              <v-select
                v-model="arrivalReminderMode"
                data-testid="clinic-arrival-reminder-mode"
                density="compact"
                hide-details
                :items="[{ title: '48 hours before', value: '48h' }, { title: '24 hours before', value: '24h' }, { title: '2 hours before', value: '2h' }]"
                label="Reminder Time"
                @update:model-value="store.setArrivalReminder"
              />
            </article>

            <article class="prep-card">
              <h2>Documents & Risk Confirmation</h2>
              <div class="prep-actions">
                <v-btn
                  color="secondary"
                  data-testid="clinic-confirm-upload-doc"
                  size="small"
                  variant="tonal"
                  @click="store.uploadPrecheckDoc()"
                >
                  Upload Documents
                </v-btn>
                <v-btn
                  color="warning"
                  data-testid="clinic-confirm-risk-ack"
                  size="small"
                  variant="tonal"
                  @click="store.ackBookingRisk()"
                >
                  I have read the risk notice
                </v-btn>
                <v-btn
                  color="primary"
                  data-testid="clinic-confirm-run-precheck"
                  size="small"
                  variant="tonal"
                  @click="runInsurancePrecheck"
                >
                  Insurance Precheck
                </v-btn>
              </div>
              <p class="muted">Documents uploaded {{ store.uploadedDocCount }} times · Risk acknowledged {{ store.riskAckCount }} times</p>
              <p class="muted">Insurance precheck: {{ store.insurancePrecheckPass ? 'Passed' : 'Pending' }}</p>
              <v-btn
                color="secondary"
                data-testid="clinic-confirm-save-snapshot"
                size="small"
                variant="text"
                @click="saveSnapshot"
              >
                Save Current State
              </v-btn>
            </article>
          </section>

          <v-btn
            block
            color="primary"
            data-testid="clinic-confirm-submit"
            :disabled="submitting || !!booking"
            size="large"
            @click="handleSubmitClick"
          >
            <template v-if="submitting">
              <svg
                class="spinner"
                fill="none"
                height="20"
                viewBox="0 0 24 24"
                width="20"
              >
                <circle
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  stroke-dasharray="31.4 31.4"
                  stroke-linecap="round"
                  stroke-width="3"
                />
              </svg>
              Submitting...
            </template>
            <template v-else>
              Confirm and Submit Booking
            </template>
          </v-btn>

          <v-alert v-if="!canSubmit && hasAttemptedSubmit" class="mt-2" type="warning" variant="tonal">
            Cannot submit yet, please complete: {{ missingFields.length > 0 ? missingFields.join(', ') : 'required information' }}.
          </v-alert>

          <v-alert v-if="booking" class="mt-3" type="success" variant="tonal">
            Booking successful, booking ID {{ booking.bookingId }}.
          </v-alert>
        </section>
      </v-col>

      <v-col cols="12" lg="5">
        <section class="panel side-stack">
          <article class="side-card">
            <span class="side-label">Current Progress</span>
            <h3>{{ bookingStatusLabel }}</h3>
            <p>{{ progressCopy }}</p>
          </article>

          <article class="side-card">
            <span class="side-label">Pre-submission Reminders</span>
            <ul>
              <li>Please ensure your phone number can receive reminders.</li>
              <li>It is recommended to complete at least 2 pre-visit preparation items.</li>
              <li>If the time slot is not suitable, you can go back and select a different one before submitting.</li>
            </ul>
          </article>

          <v-btn
            v-if="booking?.bookingId"
            color="primary"
            data-testid="clinic-go-manage"
            variant="flat"
            @click="router.push('/apps/clinic-visit/manage')"
          >
            Go to Manage Booking (Reschedule/Cancel)
          </v-btn>
        </section>
      </v-col>
    </v-row>
  </v-container>
</template>

<script setup>
  import { computed, onMounted, ref } from 'vue'
  import { useRouter } from 'vue-router'
  import PatientForm from '@/apps/clinic-visit/components/PatientForm.vue'
  import { useClinicVisitStore } from '@/apps/clinic-visit/stores/clinicVisit'
  import { eventBus } from '@/shared/controller'

  const store = useClinicVisitStore()
  const router = useRouter()
  const submitting = ref(false)
  const booking = ref(null)
  const hasAttemptedSubmit = ref(false)
  const arrivalReminderMode = ref(store.arrivalReminderMode)
  const phonePattern = /^1[3-9]\d{9}$/
  const toastText = ref('')
  const toastType = ref('success')
  const showConfirmDialog = ref(false)
  const nameTouched = ref(false)
  const phoneTouched = ref(false)
  let toastTimer = null

  function showToast (message, type = 'success', duration = 2500) {
    if (toastTimer) clearTimeout(toastTimer)
    toastText.value = message
    toastType.value = type
    toastTimer = setTimeout(() => {
      toastText.value = ''
    }, duration)
  }

  const normalizedName = computed(() => (store.patientInfo.name || '').trim())
  const normalizedPhone = computed(() => (store.patientInfo.phone || '').trim())
  const isPhoneValid = computed(() => phonePattern.test(normalizedPhone.value))
  const nameError = computed(() => {
    if (!hasAttemptedSubmit.value) return ''
    return normalizedName.value ? '' : 'Please enter your name'
  })
  const phoneError = computed(() => {
    if (!normalizedPhone.value) return hasAttemptedSubmit.value ? 'Please enter your phone number' : ''
    if (!isPhoneValid.value) return 'Please enter a valid 11-digit phone number'
    return ''
  })

  const canSubmit = computed(() => {
    return !!normalizedName.value && isPhoneValid.value && !!store.selectedDoctor && !!store.selectedSlot && !booking.value
  })

  const missingFields = computed(() => {
    const missing = []
    if (!normalizedName.value) missing.push('Name')
    if (!normalizedPhone.value || !isPhoneValid.value) missing.push('Phone Number')
    if (!store.selectedDoctor) missing.push('Doctor')
    if (!store.selectedSlot) missing.push('Time Slot')
    return missing
  })

  const bookingStatusLabel = computed(() => {
    if (booking.value?.bookingId || store.booking?.status === 'confirmed') return 'Booking Submitted'
    if (!store.selectedSlotId) return 'Awaiting Time Selection'
    return 'Awaiting Submission'
  })

  const progressCopy = computed(() => {
    if (booking.value?.bookingId) return 'You can reschedule, cancel or check reminder settings on the management page.'
    return `Completed ${store.checklistDoneCount}/${store.checklist.length} preparation items. Please review once more before submitting.`
  })

  function getBlockedReason () {
    if (!normalizedName.value) return 'missing_name'
    if (!normalizedPhone.value || !isPhoneValid.value) return 'invalid_phone'
    if (!store.selectedDoctor) return 'missing_doctor'
    if (!store.selectedSlot) return 'missing_slot'
    return 'unknown'
  }

  function handlePatientUpdate (info) {
    nameTouched.value = true
    phoneTouched.value = true
    store.updatePatient(info)
  }

  function handleSubmitClick () {
    hasAttemptedSubmit.value = true
    if (!canSubmit.value) {
      eventBus.emit('apps:clinic-visit:blocked_submit', { reason: getBlockedReason() })
      store.recordValidationSummary(missingFields.value)
      showToast('Please complete all required fields', 'error')
      return
    }
    showConfirmDialog.value = true
  }

  async function confirmSubmit () {
    showConfirmDialog.value = false
    submitting.value = true
    booking.value = await store.submitBooking()
    submitting.value = false
    if (booking.value?.bookingId) {
      showToast('Booking submitted successfully!', 'success')
    } else {
      showToast('Submission failed, please try again', 'error')
    }
  }

  async function submit () {
    hasAttemptedSubmit.value = true
    if (!canSubmit.value) {
      eventBus.emit('apps:clinic-visit:blocked_submit', { reason: getBlockedReason() })
      store.recordValidationSummary(missingFields.value)
      showToast('Please complete all required fields', 'error')
      return
    }
    submitting.value = true
    booking.value = await store.submitBooking()
    submitting.value = false
    if (booking.value?.bookingId) {
      showToast('Booking submitted successfully!', 'success')
    } else {
      showToast('Submission failed, please try again', 'error')
    }
  }

  function runInsurancePrecheck () {
    store.runInsurancePrecheck()
  }

  function saveSnapshot () {
    store.saveDecisionSnapshot('Confirmation page preparation completed')
  }

  onMounted(async () => {
    if (!store.sessionActive || store.doctors.length === 0) await store.initSession()
    if (store.selectedDoctorId && store.slots.length === 0) await store.loadSlots()
  })
</script>

<style scoped>
.clinic-confirm {
  min-height: 100%;
  padding: 20px;
  background: #f8fafb;
}

/* ===== Step Indicator ===== */
.step-indicator {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0;
  margin-bottom: 20px;
  padding: 14px 20px;
  background: #ffffff;
  border-radius: 12px;
  border: 1px solid #e2e8f0;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04);
}

.step-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  opacity: 0.5;
  transition: all 0.3s ease;
}

.step-item.active {
  opacity: 1;
}

.step-item.completed {
  opacity: 0.7;
}

.step-num {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  font-weight: 700;
  background: #e2e8f0;
  color: #64748b;
  transition: all 0.3s ease;
}

.step-item.active .step-num {
  background: linear-gradient(135deg, #0891b2, #0e7490);
  color: #ffffff;
  box-shadow: 0 2px 8px rgba(8, 145, 178, 0.3);
}

.step-item.completed .step-num {
  background: #10b981;
  color: #ffffff;
}

.step-label {
  font-size: 11px;
  font-weight: 600;
  color: #64748b;
  white-space: nowrap;
}

.step-item.active .step-label {
  color: #0891b2;
}

.step-line {
  flex: 1;
  max-width: 48px;
  height: 2px;
  background: #e2e8f0;
  margin: 0 4px;
  margin-bottom: 18px;
}

/* ===== Dialog Styles ===== */
.confirm-dialog-card {
  border-radius: 16px !important;
  padding: 8px;
}

.dialog-title {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 16px 20px !important;
  font-size: 1.1rem !important;
  font-weight: 700 !important;
  color: #1e293b;
  border-bottom: 1px solid #e2e8f0;
}

.dialog-title svg {
  color: #0891b2;
}

.dialog-content {
  padding: 16px 20px !important;
}

.dialog-info-row {
  display: flex;
  gap: 8px;
  padding: 8px 0;
  border-bottom: 1px solid #f1f5f9;
}

.dialog-info-row:last-of-type {
  border-bottom: none;
}

.dialog-label {
  color: #64748b;
  font-size: 0.88rem;
  flex-shrink: 0;
}

.dialog-value {
  color: #1e293b;
  font-size: 0.88rem;
  font-weight: 600;
}

.dialog-note {
  margin: 14px 0 0;
  padding: 12px;
  background: #f8fafc;
  border-radius: 8px;
  color: #475569;
  font-size: 0.85rem;
  line-height: 1.5;
}

.dialog-actions {
  padding: 12px 16px !important;
  gap: 8px;
  justify-content: flex-end;
}

/* ===== Spinner Animation ===== */
.spinner {
  animation: spin 0.8s linear infinite;
  margin-right: 8px;
}

@keyframes spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

.page-top {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  margin-bottom: 14px;
  align-items: flex-start;
}

.page-title-group {
  display: flex;
  align-items: flex-start;
  gap: 10px;
}

.back-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  border-radius: 10px;
  background: #0891b2;
  color: #ffffff;
  border: none;
  cursor: pointer;
  flex-shrink: 0;
  margin-top: 2px;
  transition: background 0.2s ease;
}

.back-btn:hover {
  background: #0e7490;
}

.page-title {
  margin: 0;
  font-size: 1.2rem;
  font-weight: 700;
  color: #1e293b;
}

.page-subtitle {
  margin: 4px 0 0;
  color: #64748b;
  font-size: 0.88rem;
}

.panel {
  border-radius: 16px;
  background: #ffffff;
  border: 1px solid #e2e8f0;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04);
  padding: 20px;
}

.panel h1,
.panel h2 {
  margin: 0;
  font-size: 1.1rem;
  font-weight: 700;
  color: #1e293b;
}

.lead-copy {
  margin: 8px 0 0;
  color: #64748b;
  font-size: 0.88rem;
}

.summary-strip {
  margin: 16px 0;
  display: grid;
  gap: 12px;
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.summary-card {
  border-radius: 12px;
  padding: 14px;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
}

.summary-label {
  font-size: 11px;
  color: #0891b2;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.summary-card strong {
  display: block;
  margin-top: 6px;
  font-size: 1.1rem;
  color: #1e293b;
  font-weight: 700;
}

.summary-card p {
  margin: 4px 0 0;
  color: #64748b;
  font-size: 0.85rem;
}

.prep-grid {
  margin: 16px 0;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.prep-card {
  border-radius: 12px;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  padding: 14px;
}

.prep-card h2 {
  margin: 0 0 10px;
  font-size: 0.95rem;
}

.prep-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.prep-actions :deep(.v-btn) {
  min-height: 40px;
  border-radius: 8px;
}

.muted {
  margin: 8px 0 0;
  color: #94a3b8;
  font-size: 12px;
}

.side-stack {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.side-card {
  border-radius: 12px;
  background: #ffffff;
  border: 1px solid #e2e8f0;
  padding: 14px;
}

.side-label {
  font-size: 11px;
  color: #0891b2;
  font-weight: 700;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}

.side-card h3 {
  margin: 8px 0 0;
  color: #1e293b;
  font-size: 0.95rem;
  font-weight: 700;
}

.side-card p {
  margin: 6px 0 0;
  color: #64748b;
  font-size: 0.88rem;
}

.side-card ul {
  margin: 8px 0 0;
  padding-left: 16px;
  color: #64748b;
  line-height: 1.7;
  font-size: 0.88rem;
}

@media (max-width: 960px) {
  .clinic-confirm {
    padding: 14px;
  }

  .summary-strip,
  .prep-grid {
    grid-template-columns: 1fr;
  }

  .step-indicator {
    padding: 12px 16px;
  }

  .step-label {
    font-size: 10px;
  }
}

/* ===== Toast Notification ===== */
.clinic-toast {
  position: fixed;
  top: 80px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 9999;
  padding: 12px 24px;
  border-radius: 8px;
  font-size: 13px;
  font-weight: 600;
  animation: clinic-toast-in 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.2);
  text-align: center;
  max-width: 90vw;
}

.clinic-toast.toast-success {
  background: linear-gradient(145deg, #1a5f7a 0%, #2e8bc0 100%);
  color: #fff;
  border: 1px solid rgba(26, 95, 122, 0.4);
}

.clinic-toast.toast-error {
  background: linear-gradient(145deg, #dc3545 0%, #a71d2a 100%);
  color: #fff;
  border: 1px solid rgba(220, 53, 69, 0.4);
}

@keyframes clinic-toast-in {
  from {
    opacity: 0;
    transform: translateX(-50%) translateY(-20px);
  }
  to {
    opacity: 1;
    transform: translateX(-50%) translateY(0);
  }
}
</style>
