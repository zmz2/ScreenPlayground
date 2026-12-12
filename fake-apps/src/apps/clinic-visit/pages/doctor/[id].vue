<template>
  <v-container class="clinic-doctor" data-testid="clinic-doctor-shell" fluid>
    <!-- Step Indicator -->
    <div class="step-indicator">
      <div class="step-item completed">
        <span class="step-num">1</span>
        <span class="step-label">Triage</span>
      </div>
      <div class="step-line" />
      <div class="step-item active">
        <span class="step-num">2</span>
        <span class="step-label">Select Doctor</span>
      </div>
      <div class="step-line" />
      <div class="step-item" :class="{ active: !!store.selectedSlotId }">
        <span class="step-num">3</span>
        <span class="step-label">Select Time</span>
      </div>
      <div class="step-line" />
      <div class="step-item" :class="{ active: !!store.booking?.bookingId }">
        <span class="step-num">4</span>
        <span class="step-label">Confirm</span>
      </div>
    </div>

    <section class="page-top">
      <div class="page-title-group">
        <button class="back-btn" title="Back to Home" @click="router.push('/apps/clinic-visit')">
          <svg fill="currentColor" height="20" viewBox="0 0 24 24" width="20">
            <path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z" />
          </svg>
        </button>
        <div>
          <h1 class="page-title">Doctor Details</h1>
          <p class="page-subtitle">{{ doctor?.name || 'Loading...' }}</p>
        </div>
      </div>
      <v-btn
        v-if="store.selectedSlotId"
        color="primary"
        data-testid="clinic-doctor-go-confirm-top"
        variant="flat"
        @click="goConfirm"
      >
        Go to Confirm Booking
      </v-btn>
    </section>

    <v-alert v-if="store.error" class="mb-3" type="error" variant="tonal">
      {{ store.error }}
    </v-alert>

    <v-row align="stretch">
      <v-col cols="12" lg="8">
        <section class="panel">
          <div class="doctor-profile">
            <div class="doctor-avatar-lg" :style="{ background: getAvatarColor(doctor?.name || '') }">
              <span class="avatar-initial">{{ (doctor?.name || '?').slice(0, 1) }}</span>
            </div>
            <div class="doctor-info">
              <h1>{{ doctor?.name || 'Doctor Details' }}</h1>
              <p class="doctor-meta">
                {{ doctor?.title || '--' }} · {{ doctor?.specialty || '--' }} · {{ doctor?.hospital || '--' }}
              </p>
              <div class="doctor-quick-stats">
                <span>Rating {{ doctor?.rating || '--' }}</span>
                <span>Fee ¥{{ doctor?.fee || '--' }}</span>
                <span>Distance {{ doctor?.distanceKm || '--' }} km</span>
              </div>
            </div>
          </div>

          <div class="tip-block">
            <strong>Why I recommend this doctor</strong>
            <p>{{ recommendationReason }}</p>
            <p>{{ recommendationTradeoff }}</p>
          </div>

          <div class="mode-row">
            <v-select
              v-model="mode"
              class="mode-select"
              density="compact"
              hide-details
              :items="doctor?.consultModes || ['Online', 'In-Person']"
              label="Consultation Mode"
              @update:model-value="changeMode"
            />
            <v-btn
              color="secondary"
              :loading="compareLoading"
              size="small"
              variant="text"
              @click="toggleCompare"
            >
              {{ compared ? 'Remove from Comparison' : 'Add to Comparison' }}
            </v-btn>
          </div>

          <v-alert
            v-if="store.conflictWarningCount > 0"
            class="mb-3"
            density="compact"
            type="warning"
            variant="tonal"
          >
            You changed the time slot on the same day just now. Please double-check if there is a time conflict before submitting.
          </v-alert>

          <section v-if="slotGroups.length > 0" class="slot-groups">
            <div class="slot-groups-head">
              <h3>Available Time Slots</h3>
              <v-btn
                color="secondary"
                data-testid="clinic-doctor-view-heatmap"
                size="small"
                variant="text"
                @click="store.viewSlotHeatmap()"
              >
                View Slot Heatmap
              </v-btn>
              <v-btn
                color="secondary"
                data-testid="clinic-doctor-view-wait-time"
                size="small"
                variant="text"
                @click="store.viewWaitTimeEstimate()"
              >
                View Wait Time Estimate
              </v-btn>
            </div>
            <article v-for="group in slotGroups" :key="group.dateKey" class="slot-day">
              <header>
                <strong>{{ group.dateLabel }}</strong>
                <span>{{ group.items.filter(item => item.remaining > 0).length }} available</span>
              </header>
              <button
                v-for="slot in group.items"
                :key="slot.id"
                class="slot-item"
                :class="[`heat-${slot.heat}`, { selected: slot.id === store.selectedSlotId }]"
                :data-testid="`clinic-doctor-slot-${slot.id}`"
                :disabled="slot.remaining === 0"
                type="button"
                @click="selectSlot(slot.id)"
              >
                <div>
                  <strong>{{ slot.time }}</strong>
                  <p>{{ slot.mode }} · Wait time approx. {{ slot.waitMinutes }} min</p>
                </div>
                <span>Available {{ slot.remaining }}</span>
              </button>
            </article>
          </section>
          <section v-else class="empty-box">
            <h2>Schedule not available</h2>
            <p>Try switching the consultation mode, or go back to the home page to select another doctor.</p>
          </section>
        </section>
      </v-col>

      <v-col cols="12" lg="4">
        <section class="panel side-stack">
          <article class="side-card">
            <span class="side-label">Selected Time</span>
            <h3>
              {{ store.selectedSlot ? `${store.selectedSlot.dateLabel} ${store.selectedSlot.time}` : 'Not Selected' }}
            </h3>
            <p>
              {{ store.selectedSlot ? `${store.selectedSlot.mode} · Wait time approx. ${store.selectedSlot.waitMinutes} min` : 'Please select a time slot on the left.' }}
            </p>
            <v-btn
              block
              color="primary"
              data-testid="clinic-go-confirm"
              :disabled="!store.selectedSlotId"
              @click="goConfirm"
            >
              Continue to Booking Information
            </v-btn>
            <v-btn
              block
              class="mt-2"
              color="secondary"
              data-testid="clinic-doctor-save-snapshot"
              variant="text"
              @click="saveSnapshot"
            >
              Save Current Selection
            </v-btn>
          </article>

          <article class="side-card">
            <span class="side-label">Same Specialty Alternatives</span>
            <div v-if="store.alternativeDoctors.length > 0" class="alt-list">
              <button
                v-for="alt in store.alternativeDoctors"
                :key="alt.id"
                class="alt-item"
                type="button"
                @click="openAlternative(alt.id)"
              >
                <strong>{{ alt.name }}</strong>
                <span>{{ alt.specialty }} · ¥{{ alt.fee }} · {{ alt.distanceKm }} km</span>
              </button>
            </div>
            <p v-else>No alternative doctors available. You can go back to the home page to reselect your consultation direction.</p>
          </article>

          <article class="side-card">
            <span class="side-label">Comparison & Reminders</span>
            <p>{{ store.comparedDoctorIds.length }} doctors added to comparison.</p>
          </article>
        </section>
      </v-col>
    </v-row>
  </v-container>
</template>

<script setup>
  import { computed, onMounted, ref, watch } from 'vue'
  import { useRoute, useRouter } from 'vue-router'
  import { useClinicVisitStore } from '@/apps/clinic-visit/stores/clinicVisit'

  const store = useClinicVisitStore()
  const route = useRoute()
  const router = useRouter()
  const mode = ref(store.triage.mode)
  const compareLoading = ref(false)

  const doctorId = computed(() => String(route.params.id || ''))
  const doctor = computed(() => store.selectedDoctor)
  const compared = computed(() => store.comparedDoctorIds.includes(doctorId.value))
  const recommendationReason = computed(() => {
    return store.triageAdvice?.reasons?.[doctorId.value] || 'This doctor matches your current symptom direction.'
  })
  const recommendationTradeoff = computed(() => {
    return store.triageAdvice?.tradeoffs?.[doctorId.value] || doctor.value?.fallbackHint || 'It is recommended to consider the time slot and fee before deciding.'
  })

  const slotGroups = computed(() => {
    const groups = new Map()
    for (const slot of store.slots) {
      if (!groups.has(slot.dateKey)) {
        groups.set(slot.dateKey, { dateKey: slot.dateKey, dateLabel: slot.dateLabel, items: [] })
      }
      groups.get(slot.dateKey).items.push(slot)
    }
    return Array.from(groups.values())
  })

  const avatarColors = [
    '#3b82f6',
    '#0891b2',
    '#059669',
    '#6366f1',
    '#8b5cf6',
    '#ec4899',
  ]
  function getAvatarColor (name) {
    return avatarColors[name.charCodeAt?.(0) % avatarColors.length] || '#0891b2'
  }

  async function init () {
    if (!store.sessionActive || store.doctors.length === 0) await store.initSession()
    if (!doctorId.value) return
    if (store.selectedDoctorId !== doctorId.value) {
      store.selectDoctor(doctorId.value)
    }
    await store.loadDoctorDetail(doctorId.value)
    await store.loadSlots()
    mode.value = store.triage.mode
  }

  async function changeMode (value) {
    store.setMode(value)
    await store.loadSlots()
  }

  function toggleCompare () {
    compareLoading.value = true
    store.toggleCompareDoctor(doctorId.value)
    compareLoading.value = false
  }

  function selectSlot (slotId) {
    store.selectSlot(slotId)
  }

  function goConfirm () {
    if (!store.selectedSlotId) return
    router.push('/apps/clinic-visit/confirm')
  }

  function saveSnapshot () {
    store.saveDecisionSnapshot('Doctor detail page - time slot selected')
  }

  async function openAlternative (id) {
    await router.push(`/apps/clinic-visit/doctor/${id}`)
  }

  onMounted(init)
  watch(doctorId, init)
</script>

<style scoped>
.clinic-doctor {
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
  margin-bottom: 16px;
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
  max-width: 40px;
  height: 2px;
  background: #e2e8f0;
  margin: 0 4px;
  margin-bottom: 18px;
}

.page-top {
  display: flex;
  justify-content: space-between;
  gap: 14px;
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

.doctor-profile {
  display: flex;
  gap: 16px;
  align-items: flex-start;
}

.doctor-avatar-lg {
  width: 72px;
  height: 72px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.avatar-initial {
  color: #ffffff;
  font-size: 1.6rem;
  font-weight: 700;
}

.doctor-info h1 {
  margin: 0;
  font-size: 1.4rem;
  font-weight: 700;
  color: #1e293b;
}

.doctor-meta {
  margin: 6px 0 0;
  color: #64748b;
  font-size: 0.9rem;
}

.doctor-quick-stats {
  display: flex;
  gap: 14px;
  margin-top: 8px;
  color: #475569;
  font-size: 0.85rem;
  font-weight: 600;
}

.tip-block {
  margin-top: 16px;
  padding: 14px;
  border-radius: 12px;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
}

.tip-block strong {
  color: #1e293b;
  font-size: 0.9rem;
}

.tip-block p {
  margin: 8px 0 0;
  color: #475569;
  font-size: 0.88rem;
  line-height: 1.5;
}

.mode-row {
  margin-top: 14px;
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
  align-items: center;
}

.mode-select {
  max-width: 140px;
}

.slot-groups {
  margin-top: 14px;
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: 12px;
}

.slot-day {
  padding: 14px;
  border-radius: 12px;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
}

.slot-day header {
  display: flex;
  justify-content: space-between;
  margin-bottom: 10px;
  gap: 10px;
  color: #0891b2;
  font-weight: 700;
  font-size: 0.9rem;
}

.slot-item {
  width: 100%;
  margin-top: 8px;
  border: 0;
  border-radius: 10px;
  text-align: left;
  padding: 12px;
  display: flex;
  justify-content: space-between;
  gap: 10px;
  background: #ffffff;
  cursor: pointer;
  transition: box-shadow 0.2s ease;
  border: 1px solid #e2e8f0;
  min-height: 52px;
}

.slot-item:hover:not(:disabled) {
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
}

.slot-item:focus-visible {
  outline: 2px solid #0891b2;
  outline-offset: 2px;
}

.slot-item p {
  margin: 4px 0 0;
  color: #64748b;
  font-size: 13px;
}

.slot-item.selected {
  outline: 2px solid #0891b2;
  background: #f0f9fa;
}

.slot-item:disabled {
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

.empty-box {
  margin-top: 14px;
  border-radius: 12px;
  padding: 14px;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
}

.empty-box h2 {
  margin: 0;
  font-size: 1rem;
  color: #1e293b;
}

.empty-box p {
  margin: 6px 0 0;
  color: #64748b;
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
  font-size: 1rem;
  font-weight: 700;
}

.side-card p {
  margin: 6px 0 0;
  color: #64748b;
  font-size: 0.88rem;
}

.alt-list {
  display: grid;
  gap: 8px;
  margin-top: 10px;
}

.alt-item {
  border: 0;
  border-radius: 10px;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  text-align: left;
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 4px;
  cursor: pointer;
  transition: box-shadow 0.2s ease;
}

.alt-item:hover {
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.05);
}

.alt-item:focus-visible {
  outline: 2px solid #0891b2;
  outline-offset: 2px;
}

.alt-item span {
  color: #64748b;
  font-size: 13px;
}

@media (max-width: 960px) {
  .clinic-doctor {
    padding: 14px;
  }

  .doctor-profile {
    flex-direction: column;
  }

  .doctor-avatar-lg {
    width: 60px;
    height: 60px;
  }
}
</style>
