<template>
  <v-container class="clinic-manage" data-testid="clinic-manage-page" fluid>
    <section class="page-top">
      <div class="page-title-group">
        <button class="back-btn" title="Back to Home" @click="router.push('/apps/clinic-visit')">
          <svg fill="currentColor" height="20" viewBox="0 0 24 24" width="20">
            <path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z" />
          </svg>
        </button>
        <div>
          <h1>Booking Management</h1>
          <p>Reschedule, cancel, or review recent booking progress here.</p>
        </div>
      </div>
      <div class="top-actions">
        <v-btn
          color="primary"
          data-testid="clinic-manage-open-history"
          size="small"
          variant="tonal"
          @click="router.push('/apps/clinic-visit/history')"
        >
          Booking Progress
        </v-btn>
      </div>
    </section>

    <div v-if="!store.booking" class="empty-state">
      <div class="empty-icon">
        <svg fill="currentColor" height="64" viewBox="0 0 24 24" width="64">
          <path d="M19 3h-4.18C14.4 1.84 13.3 1 12 1c-1.3 0-2.4.84-2.82 2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-7 0c.55 0 1 .45 1 1s-.45 1-1 1-1-.45-1-1 .45-1 1-1zm7 16H5v-.23c0-.62.28-1.2.76-1.58C7.47 15.82 9.64 15 12 15s4.53.82 6.24 2.19c.48.38.76.97.76 1.58V19zM12 13c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2z" />
        </svg>
      </div>
      <h2>No Bookings</h2>
      <p>You don't have any booking records yet</p>
      <v-btn
        color="primary"
        size="large"
        variant="flat"
        @click="router.push('/apps/clinic-visit')"
      >
        Book Now
      </v-btn>
    </div>

    <v-row v-else align="stretch">
      <v-col cols="12" lg="8">
        <section class="panel">
          <div class="booking-bar">
            <div>
              <span class="label">Booking ID</span>
              <h2 data-testid="clinic-manage-booking-id">{{ store.booking.bookingId }}</h2>
              <p data-testid="clinic-manage-booking-status">
                {{ store.booking.status }} · {{ currentSlot?.datetime || '--' }}
              </p>
            </div>
            <div class="booking-meta">
              <span>{{ store.selectedDoctor?.name || '--' }}</span>
              <span>{{ store.selectedDoctor?.specialty || '--' }}</span>
              <span>{{ store.selectedSlot?.mode || '--' }}</span>
            </div>
          </div>

          <section class="slot-section">
            <div class="section-head">
              <h3>Reschedule Time</h3>
              <v-btn color="secondary" size="small" variant="text" @click="store.viewWaitTimeEstimate()">
                View Wait Time Estimate
              </v-btn>
            </div>
            <div class="slot-grid">
              <button
                v-for="slot in store.slots"
                :key="slot.id"
                class="slot-option"
                :class="[{ selected: slot.id === newSlotId }, `heat-${slot.heat}`]"
                :data-testid="`clinic-manage-slot-${slot.id}`"
                :disabled="slot.remaining === 0"
                type="button"
                @click="newSlotId = slot.id"
              >
                <strong>{{ slot.dateLabel }} {{ slot.time }}</strong>
                <span>{{ slot.mode }} · Available {{ slot.remaining }}</span>
              </button>
            </div>
          </section>

          <div class="action-row">
            <v-btn
              color="primary"
              data-testid="clinic-manage-reschedule"
              :disabled="!newSlotId || rescheduling"
              @click="handleReschedule"
            >
              {{ rescheduling ? 'Rescheduling...' : 'Confirm Reschedule' }}
            </v-btn>
            <v-btn
              color="error"
              data-testid="clinic-manage-cancel"
              :disabled="cancelling"
              variant="tonal"
              @click="handleCancel"
            >
              {{ cancelling ? 'Cancelling...' : 'Cancel Booking' }}
            </v-btn>
            <v-btn
              color="secondary"
              :loading="rebooking"
              size="small"
              variant="text"
              @click="rebookFromHistory"
            >
              Generate Rebooking Suggestion
            </v-btn>
            <v-btn
              color="secondary"
              data-testid="clinic-manage-complete-care-plan"
              size="small"
              variant="text"
              @click="store.completeCarePlan(3)"
            >
              Complete Care Plan
            </v-btn>
          </div>

          <v-alert v-if="errorMessage" class="mt-2" type="error" variant="tonal">
            {{ errorMessage }}
          </v-alert>
          <v-alert v-if="message" class="mt-2" type="success" variant="tonal">
            {{ message }}
          </v-alert>
        </section>
      </v-col>

      <v-col cols="12" lg="4">
        <section class="panel side-stack">
          <article class="side-card">
            <span class="label">Reschedule Policy</span>
            <p>{{ store.booking.changePolicy || 'Free rescheduling up to 12 hours before appointment.' }}</p>
          </article>
          <article class="side-card">
            <span class="label">Next Step Reminders</span>
            <ul>
              <li v-for="item in store.booking.nextActions || []" :key="item">{{ item }}</li>
            </ul>
          </article>
          <article class="side-card">
            <span class="label">History Actions</span>
            <p>Rebooking suggestion triggered {{ store.historyRebookCount }} times.</p>
            <p>Reminder status: {{ store.reminderEnabled ? 'Enabled' : 'Disabled' }}.</p>
          </article>
        </section>
      </v-col>
    </v-row>
  </v-container>
</template>

<script setup>
  import { computed, onMounted, ref } from 'vue'
  import { useRouter } from 'vue-router'
  import { useClinicVisitStore } from '@/apps/clinic-visit/stores/clinicVisit'

  const store = useClinicVisitStore()
  const router = useRouter()
  const newSlotId = ref('')
  const rescheduling = ref(false)
  const cancelling = ref(false)
  const rebooking = ref(false)
  const message = ref('')
  const errorMessage = ref('')

  const currentSlot = computed(() => store.slots.find(item => item.id === store.selectedSlotId) || null)

  async function load () {
    if (!store.sessionActive || store.doctors.length === 0) await store.initSession()
    if (!store.booking || !store.selectedDoctorId) return
    if (store.booking.doctorId && store.selectedDoctorId !== store.booking.doctorId) {
      store.selectedDoctorId = store.booking.doctorId
    }
    if (store.booking.slotId && !store.selectedSlotId) {
      store.selectedSlotId = store.booking.slotId
    }
    await store.loadSlots()
    newSlotId.value = store.selectedSlotId || store.booking.slotId || ''
  }

  async function handleReschedule () {
    if (!newSlotId.value) {
      errorMessage.value = 'Please select a new time slot first.'
      return
    }
    rescheduling.value = true
    errorMessage.value = ''
    const result = await store.rescheduleCurrentBooking(newSlotId.value)
    rescheduling.value = false
    if (result) {
      message.value = `Reschedule successful, current status: ${result.status}`
    } else {
      errorMessage.value = 'Reschedule failed, please try again later.'
    }
  }

  async function handleCancel () {
    cancelling.value = true
    errorMessage.value = ''
    const result = await store.cancelCurrentBooking()
    cancelling.value = false
    if (result) {
      message.value = `Booking cancelled, current status: ${result.status}`
    } else {
      errorMessage.value = 'Cancellation failed, please try again later.'
    }
  }

  function rebookFromHistory () {
    if (!store.booking?.bookingId) return
    rebooking.value = true
    store.rebookFromHistory(store.booking.bookingId)
    rebooking.value = false
    message.value = 'Rebooking suggestion generated based on recent booking progress'
  }

  onMounted(async () => {
    store.navigateToManage()
    await load()
  })
</script>

<style scoped>
.clinic-manage {
  min-height: 100%;
  padding: 20px;
  background: #f8fafb;
}

.page-top {
  display: flex;
  justify-content: space-between;
  gap: 14px;
  margin-bottom: 14px;
  flex-wrap: wrap;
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

.page-top h1 {
  margin: 0;
  font-size: 1.3rem;
  font-weight: 700;
  color: #1e293b;
}

.page-top p {
  margin: 6px 0 0;
  color: #64748b;
  font-size: 0.88rem;
}

.top-actions {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.panel {
  border-radius: 16px;
  background: #ffffff;
  border: 1px solid #e2e8f0;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04);
  padding: 18px;
}

.booking-bar {
  display: flex;
  justify-content: space-between;
  gap: 14px;
  flex-wrap: wrap;
  padding-bottom: 14px;
  border-bottom: 1px solid #e2e8f0;
}

.label {
  font-size: 11px;
  color: #0891b2;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.booking-bar h2 {
  margin: 6px 0 0;
  color: #1e293b;
  font-size: 1rem;
  font-weight: 700;
}

.booking-bar p {
  margin: 4px 0 0;
  color: #64748b;
  font-size: 0.85rem;
}

.booking-meta {
  display: flex;
  flex-direction: column;
  gap: 6px;
  color: #0891b2;
  font-weight: 600;
  font-size: 0.88rem;
}

.slot-section {
  margin-top: 14px;
}

.section-head {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  align-items: center;
}

.section-head h3 {
  margin: 0;
  font-size: 1rem;
  color: #1e293b;
  font-weight: 700;
}

.slot-grid {
  margin-top: 10px;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.slot-option {
  border: 0;
  padding: 12px;
  border-radius: 10px;
  text-align: left;
  display: flex;
  flex-direction: column;
  gap: 4px;
  cursor: pointer;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  transition: box-shadow 0.2s ease;
}

.slot-option:hover:not(:disabled) {
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.05);
}

.slot-option.selected {
  outline: 2px solid #0891b2;
  background: #f0f9fa;
}

.slot-option:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.heat-hot {
  background: #fef2f2;
}

.heat-warm {
  background: #fffbeb;
}

.heat-cool {
  background: #f0fdf4;
}

.action-row {
  margin-top: 14px;
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}

.action-row :deep(.v-btn) {
  min-height: 40px;
  border-radius: 8px;
  font-weight: 600;
}

.side-stack {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.side-card {
  border-radius: 12px;
  padding: 14px;
  background: #ffffff;
  border: 1px solid #e2e8f0;
}

.side-card p {
  margin: 6px 0 0;
  color: #64748b;
  font-size: 0.88rem;
}

.side-card ul {
  margin: 6px 0 0;
  padding-left: 16px;
  color: #64748b;
  line-height: 1.7;
  font-size: 0.88rem;
}

@media (max-width: 960px) {
  .clinic-manage {
    padding: 14px;
  }

  .slot-grid {
    grid-template-columns: 1fr;
  }
}

.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 60px 24px;
  text-align: center;
  background: #ffffff;
  border-radius: 16px;
  border: 1px solid #e2e8f0;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04);
}

.empty-icon {
  color: #0891b2;
  opacity: 0.6;
  margin-bottom: 20px;
}

.empty-state h2 {
  margin: 0 0 8px;
  font-size: 1.4rem;
  font-weight: 700;
  color: #1e293b;
}

.empty-state p {
  margin: 0 0 24px;
  font-size: 0.95rem;
  color: #64748b;
}

.empty-state .v-btn {
  min-height: 48px;
  border-radius: 12px;
  font-weight: 700;
  background: linear-gradient(135deg, #0891b2, #0e7490) !important;
  box-shadow: 0 4px 12px rgba(8, 145, 178, 0.3);
}
</style>
