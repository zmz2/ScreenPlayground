<template>
  <v-container class="clinic-home" data-testid="clinic-shell" fluid>
    <!-- Toast Notification -->
    <div v-if="toastText" class="clinic-toast" :class="`toast-${toastType}`">
      <span>{{ toastText }}</span>
    </div>
    <!-- Step Indicator -->
    <div class="step-indicator">
      <div class="step-item active">
        <span class="step-num">1</span>
        <span class="step-label">Triage</span>
      </div>
      <div class="step-line" />
      <div class="step-item" :class="{ active: !!store.selectedDoctorId }">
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

    <!-- Elder: Appointment Progress Status Bar -->
    <div class="progress-status-bar" :class="{ 'has-booking': !!store.booking?.bookingId }">
      <div class="progress-status-inner">
        <svg fill="currentColor" height="16" viewBox="0 0 24 24" width="16">
          <path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-5 14H7v-2h7v2zm3-4H7v-2h10v2zm0-4H7V7h10v2z" />
        </svg>
        <span v-if="store.booking?.bookingId">
          Current booking: {{ store.booking.bookingId }} | {{ store.selectedDoctor?.name || '' }} | {{ store.selectedSlot?.datetime || '' }}
        </span>
        <span v-else-if="store.selectedSlotId">
          Progress: Doctor selected → Time selected → Confirm booking
        </span>
        <span v-else-if="store.selectedDoctorId">
          Progress: Doctor selected → Selecting time
        </span>
        <span v-else>
          Progress: Choose direction → Select doctor → Select time → Confirm booking
        </span>
      </div>
    </div>

    <!-- Newbie: Feature Introduction Banner -->
    <div v-if="!introDismissed" class="feature-intro-banner">
      <div class="feature-intro-inner">
        <div class="feature-intro-icon">
          <svg fill="currentColor" height="20" viewBox="0 0 24 24" width="20">
            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z" />
          </svg>
        </div>
        <div class="feature-intro-content">
          <strong>New User Guide</strong>
          <p>1. Select symptom or directly choose a doctor → 2. View doctor details and select time → 3. Fill in info and confirm booking → 4. Reschedule or cancel on management page</p>
        </div>
        <button class="feature-intro-close" @click="dismissIntro">Got it</button>
      </div>
    </div>

    <section class="home-bar">
      <div>
        <h1>Choose Consultation Direction</h1>
        <p class="muted">{{ store.triageAdvice ? store.triageAdvice.summaryLine : 'Select a symptom first, and the system will recommend suitable doctors.' }}</p>
      </div>
      <div class="bar-actions">
        <v-btn color="secondary" variant="text" @click="router.push('/apps/clinic-visit/manage')">
          Booking Management
        </v-btn>
        <v-btn color="secondary" data-testid="clinic-open-history" variant="text" @click="router.push('/apps/clinic-visit/history')">
          History
        </v-btn>
      </div>
    </section>

    <v-alert v-if="store.error" class="mt-3" type="error" variant="tonal">
      {{ store.error }}
    </v-alert>

    <v-alert v-if="store.booking?.bookingId" class="mt-3" type="info" variant="tonal">
      You have a booking {{ store.booking.bookingId }} ({{ store.booking.status }}). Go to management page to reschedule or cancel.
    </v-alert>

    <v-row align="stretch" class="mt-2">
      <v-col cols="12" lg="4">
        <section class="panel">
          <div class="panel-head">
            <h2>Symptom Triage</h2>
            <p>Select symptoms and consultation preferences to generate recommendations.</p>
          </div>

          <TriagePanel
            :symptom-options="symptomOptions"
            :triage="store.triage"
            @update:mode="store.setMode"
            @update:preferred-time="store.setPreferredTime"
            @update:severity="store.setSeverity"
            @update:symptom="store.setSymptom"
          />

          <div class="triage-actions">
            <v-btn
              block
              class="btn-primary-action"
              data-testid="clinic-generate-triage"
              :disabled="!store.triage.symptom || triageLoading"
              :loading="triageLoading"
              size="large"
              @click="handleLoadTriageAdvice"
            >
              Generate Consultation Advice
            </v-btn>
            <v-btn block color="secondary" variant="tonal" @click="completeQuestionnaire">
              Complete Symptom Questionnaire
            </v-btn>
          </div>

          <div class="mini-actions">
            <v-btn color="secondary" size="small" variant="text" @click="handleLogSymptom">
              Log Symptom Change
            </v-btn>
            <v-btn color="secondary" size="small" variant="text" @click="handleViewAlternative">
              Same-Specialty Alternatives
            </v-btn>
          </div>

          <v-select
            v-model="familyProfile"
            class="mt-3"
            data-testid="clinic-family-profile"
            density="compact"
            hide-details
            :items="['Self', 'Parents', 'Children']"
            label="Patient"
            @update:model-value="store.switchFamilyProfile"
          />
        </section>
      </v-col>

      <v-col cols="12" lg="8">
        <section class="panel">
          <div class="panel-head row-head">
            <div>
              <h2>Doctor List</h2>
              <p>Filter by specialty, then go to details page to lock in a time slot.</p>
            </div>
            <div class="filter-row">
              <FilterChips
                :items="['all', ...meta.specialties]"
                :selected="store.filters.specialty"
                @select="setSpecialty"
              />
              <v-select
                v-model="rating"
                class="rating-select"
                density="compact"
                hide-details
                :items="[0, 4.2, 4.4, 4.6, 4.8]"
                label="Min Rating"
                @update:model-value="setRating"
              />
            </div>
          </div>

          <v-alert
            v-if="store.triageAdvice"
            class="mb-3"
            data-testid="clinic-triage-summary"
            type="info"
            variant="tonal"
          >
            <strong>{{ store.triageAdvice.urgency }}</strong> · {{ store.triageAdvice.summaryLine }}
          </v-alert>

          <div v-if="doctorCandidates.length > 0" class="doctor-list">
            <article
              v-for="doctor in doctorCandidates"
              :key="doctor.id"
              class="doctor-card"
              :data-testid="`clinic-recommendation-${doctor.id}`"
            >
              <div class="doctor-avatar" :style="{ background: getAvatarColor(doctor.name) }">
                <span class="avatar-initial">{{ doctor.name.slice(0, 1) }}</span>
              </div>
              <div class="doctor-main">
                <div class="doctor-header-row">
                  <div class="doctor-name-wrap">
                    <h3>{{ doctor.name }}</h3>
                    <div class="doctor-rating">
                      <svg
                        v-for="i in 5"
                        :key="i"
                        :fill="i <= Math.round(doctor.rating) ? '#f59e0b' : '#d1d5db'"
                        height="14"
                        viewBox="0 0 24 24"
                        width="14"
                      >
                        <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                      </svg>
                      <span class="rating-num">{{ doctor.rating }}</span>
                    </div>
                  </div>
                  <div v-if="isTopDoctor(doctor.id)" class="recommend-badge">
                    <svg fill="currentColor" height="14" viewBox="0 0 24 24" width="14">
                      <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                    </svg>
                    Recommended
                  </div>
                </div>
                <div class="doctor-meta">
                  <span class="doctor-title">{{ doctor.title }}</span>
                  <span class="meta-divider">·</span>
                  <span class="doctor-specialty">{{ doctor.specialty }}</span>
                  <span class="meta-divider">·</span>
                  <span class="doctor-hospital">{{ doctor.hospital }}</span>
                </div>
                <div class="doctor-stats">
                  <div class="stat-item">
                    <svg fill="currentColor" height="14" viewBox="0 0 24 24" width="14">
                      <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z" />
                    </svg>
                    <span>Rating</span>
                    <strong>{{ doctor.rating }}</strong>
                  </div>
                  <div class="stat-item">
                    <svg fill="currentColor" height="14" viewBox="0 0 24 24" width="14">
                      <path d="M11.8 10.9c-2.27-.59-3-1.2-3-2.15 0-1.09 1.01-1.85 2.7-1.85 1.78 0 2.44.85 2.5 2.1h2.21c-.07-1.72-1.12-3.3-3.21-3.81V3h-3v2.16c-1.94.42-3.5 1.68-3.5 3.61 0 2.31 1.91 3.46 4.7 4.13 2.5.6 3 1.48 3 2.41 0 .69-.49 1.79-2.7 1.79-2.06 0-2.87-.92-2.98-2.1h-2.2c.12 2.19 1.76 3.42 3.68 3.83V21h3v-2.15c1.95-.37 3.5-1.5 3.5-3.55 0-2.84-2.43-3.81-4.7-4.4z" />
                    </svg>
                    <span>Fee</span>
                    <strong>¥{{ doctor.fee }}</strong>
                  </div>
                  <div class="stat-item">
                    <svg fill="currentColor" height="14" viewBox="0 0 24 24" width="14">
                      <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z" />
                    </svg>
                    <span>Distance</span>
                    <strong>{{ doctor.distanceKm }} km</strong>
                  </div>
                </div>
                <div class="trust-indicators">
                  <div class="trust-badge certified">
                    <svg fill="currentColor" height="12" viewBox="0 0 24 24" width="12">
                      <path d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4zm-2 16l-4-4 1.41-1.41L10 14.17l6.59-6.59L18 9l-8 8z" />
                    </svg>
                    Verified
                  </div>
                  <div class="trust-badge satisfaction">
                    <svg fill="currentColor" height="12" viewBox="0 0 24 24" width="12">
                      <path d="M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2zM12 20c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8zm3.5-9c.83 0 1.5-.67 1.5-1.5S16.33 8 15.5 8 14 8.67 14 9.5s.67 1.5 1.5 1.5zm-7 0c.83 0 1.5-.67 1.5-1.5S9.33 8 8.5 8 7 8.67 7 9.5 7.67 11 8.5 11zm3.5 6.5c2.33 0 4.31-1.46 5.11-3.5H6.89c.8 2.04 2.78 3.5 5.11 3.5z" />
                    </svg>
                    Satisfaction {{ doctor.onTimeRate }}%
                  </div>
                  <div class="trust-badge volume">
                    <svg fill="currentColor" height="12" viewBox="0 0 24 24" width="12">
                      <path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-5 14H7v-2h7v2zm3-4H7v-2h10v2zm0-4H7V7h10v2z" />
                    </svg>
                    {{ doctor.reviewCount }}+ seen
                  </div>
                </div>
                <p class="reason">{{ doctorReason(doctor.id) }}</p>
              </div>
              <div class="doctor-actions">
                <v-btn
                  color="primary"
                  :data-testid="`clinic-open-doctor-${doctor.id}`"
                  :loading="doctorLoading"
                  size="small"
                  variant="flat"
                  @click="openDoctor(doctor.id)"
                >
                  View Details
                </v-btn>
                <v-btn
                  color="secondary"
                  :data-testid="`clinic-compare-${doctor.id}`"
                  :loading="compareLoading"
                  size="small"
                  variant="outlined"
                  @click="handleCompareDoctor(doctor.id)"
                >
                  {{ store.comparedDoctorIds.includes(doctor.id) ? 'Remove from Comparison' : 'Add to Comparison' }}
                </v-btn>
              </div>
            </article>
          </div>

          <div v-else class="empty-state">
            <div class="empty-icon">
              <svg fill="none" height="80" viewBox="0 0 80 80" width="80">
                <circle
                  cx="40"
                  cy="40"
                  fill="#e8f4f8"
                  r="36"
                  stroke="#b8dce6"
                  stroke-width="2"
                />
                <path d="M40 20 L40 44 M28 32 L52 32" stroke="#1a7a9c" stroke-linecap="round" stroke-width="3" />
                <circle cx="40" cy="52" fill="#1a7a9c" r="4" />
              </svg>
            </div>
            <h3>No matching doctors found</h3>
            <p>Adjust filter criteria, or complete the symptom questionnaire<br>The system will intelligently recommend the most suitable doctor for you</p>
            <div class="empty-actions">
              <v-btn
                class="btn-primary-action"
                size="large"
                variant="flat"
                @click="completeQuestionnaire"
              >
                Start Symptom Questionnaire
              </v-btn>
              <v-btn
                color="secondary"
                size="large"
                variant="outlined"
                @click="store.setFilter({ specialty: 'all', rating: 0 })"
              >
                View All Doctors
              </v-btn>
            </div>
          </div>
        </section>
      </v-col>
    </v-row>
  </v-container>
</template>

<script setup>
  import { computed, onMounted, ref } from 'vue'
  import { useRouter } from 'vue-router'
  import FilterChips from '@/apps/clinic-visit/components/FilterChips.vue'
  import TriagePanel from '@/apps/clinic-visit/components/TriagePanel.vue'
  import { clinicMeta as meta } from '@/apps/clinic-visit/services/mockApi'
  import { useClinicVisitStore } from '@/apps/clinic-visit/stores/clinicVisit'

  const store = useClinicVisitStore()
  const router = useRouter()
  const rating = ref(store.filters.rating)
  const familyProfile = ref(store.familyProfile)
  const symptomOptions = ['Cough', 'Skin Itching', 'Toothache', 'Headache', 'Eye Fatigue', 'Digestive Discomfort']
  const triageLoading = ref(false)
  const compareLoading = ref(false)
  const doctorLoading = ref(false)
  const toastText = ref('')
  const toastType = ref('info')
  const introDismissed = ref(false)
  let toastTimer = null

  const doctorCandidates = computed(() => store.filteredDoctors)

  const topDoctorIds = computed(() => store.triageAdvice?.doctorIds || [])

  function isTopDoctor (doctorId) {
    return topDoctorIds.value.includes(doctorId)
  }

  const avatarColors = [
    '#3b82f6',
    '#0891b2',
    '#059669',
    '#6366f1',
    '#8b5cf6',
    '#ec4899',
  ]
  function getAvatarColor (name) {
    return avatarColors[name.charCodeAt(0) % avatarColors.length]
  }

  function setSpecialty (value) {
    store.setFilter({ specialty: value })
  }

  function setRating (value) {
    rating.value = value
    store.setFilter({ rating: value })
  }

  function doctorReason (doctorId) {
    return store.triageAdvice?.reasons?.[doctorId] || 'Visit the detail page to check schedule, wait times, and reviews.'
  }

  function showToast (message, type = 'success', duration = 2000) {
    if (toastTimer) clearTimeout(toastTimer)
    toastText.value = message
    toastType.value = type
    toastTimer = setTimeout(() => {
      toastText.value = ''
    }, duration)
  }

  async function handleLoadTriageAdvice () {
    triageLoading.value = true
    showToast('Generating triage advice...', 'info', 1500)
    await store.loadTriageAdvice()
    triageLoading.value = false
    if (store.triageAdvice) {
      showToast('Triage advice generated', 'success')
    }
  }

  function completeQuestionnaire () {
    store.completeSymptomQuestionnaire(78)
    showToast('Questionnaire completed, your symptom information has been recorded', 'success')
  }

  function handleLogSymptom () {
    store.logSymptomTimeline()
    showToast('Symptom timeline recorded', 'success')
  }

  function handleViewAlternative () {
    store.viewAlternativeDoctors()
    showToast('Showing alternative doctors in the same specialty', 'success')
  }

  function handleCompareDoctor (doctorId) {
    compareLoading.value = true
    const doctor = store.doctors.find(d => d.id === doctorId)
    const isCompared = store.comparedDoctorIds.includes(doctorId)
    store.toggleCompareDoctor(doctorId)
    compareLoading.value = false
    if (isCompared) {
      showToast(`Removed ${doctor?.name || 'doctor'} from comparison`, 'info')
    } else {
      showToast(`Added ${doctor?.name || 'doctor'} to comparison`, 'success')
    }
  }

  async function openDoctor (doctorId) {
    doctorLoading.value = true
    store.selectDoctor(doctorId)
    await store.loadDoctorDetail(doctorId)
    doctorLoading.value = false
    router.push(`/apps/clinic-visit/doctor/${doctorId}`)
  }

  function dismissIntro () {
    introDismissed.value = true
  }

  onMounted(async () => {
    if (!store.sessionActive || store.doctors.length === 0) {
      await store.initSession()
    }
  })
</script>

<style scoped>
.clinic-home {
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

.home-bar {
  border-radius: 16px;
  border: 1px solid #e2e8f0;
  background: #ffffff;
  padding: 18px 22px;
  display: flex;
  justify-content: space-between;
  gap: 14px;
  align-items: flex-start;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04);
}

.home-bar h1 {
  margin: 0;
  font-size: 1.4rem;
  font-weight: 700;
  color: #1e293b;
}

.bar-actions {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.panel {
  height: 100%;
  border-radius: 16px;
  padding: 20px;
  background: #ffffff;
  border: 1px solid #e2e8f0;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04);
}

.panel-head h2 {
  margin: 0;
  font-size: 1.1rem;
  font-weight: 700;
  color: #1e293b;
}

.panel-head p {
  margin: 6px 0 0;
  color: #64748b;
  font-size: 0.88rem;
}

.row-head {
  display: flex;
  justify-content: space-between;
  gap: 14px;
  align-items: flex-start;
}

.filter-row {
  display: flex;
  flex-direction: column;
  gap: 8px;
  align-items: flex-end;
}

.rating-select {
  max-width: 130px;
}

.triage-actions,
.mini-actions {
  margin-top: 14px;
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.triage-actions :deep(.v-btn),
.mini-actions :deep(.v-btn),
.bar-actions :deep(.v-btn) {
  min-height: 44px;
  border-radius: 10px;
  font-weight: 600;
}

.btn-primary-action {
  background: #0891b2 !important;
  color: #ffffff !important;
  font-weight: 700 !important;
  font-size: 0.95rem !important;
  border-radius: 12px !important;
  min-height: 48px !important;
}

.btn-primary-action:hover:not(:disabled) {
  background: #0e7490 !important;
}

.btn-primary-action:disabled {
  background: #cbd5e1 !important;
}

.doctor-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.doctor-card {
  display: flex;
  gap: 16px;
  padding: 18px;
  border-radius: 14px;
  background: #ffffff;
  border: 1px solid #e2e8f0;
  transition: box-shadow 0.2s ease;
}

.doctor-card:hover {
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.06);
}

.doctor-avatar {
  width: 56px;
  height: 56px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.avatar-initial {
  color: #ffffff;
  font-size: 1.3rem;
  font-weight: 700;
}

.doctor-main {
  flex: 1;
  min-width: 0;
}

.doctor-header-row {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.doctor-name-wrap {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.doctor-name-wrap h3 {
  margin: 0;
  font-size: 1rem;
  font-weight: 700;
  color: #1e293b;
}

.doctor-rating {
  display: flex;
  align-items: center;
  gap: 2px;
}

.rating-num {
  margin-left: 6px;
  font-size: 0.85rem;
  font-weight: 600;
  color: #64748b;
}

.recommend-badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px 10px;
  background: #0891b2;
  color: #ffffff;
  font-size: 0.75rem;
  font-weight: 600;
  border-radius: 20px;
}

.doctor-meta {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 6px;
  flex-wrap: wrap;
  font-size: 0.85rem;
}

.doctor-title {
  font-weight: 600;
  color: #475569;
}

.doctor-specialty {
  color: #0891b2;
  font-weight: 600;
}

.doctor-hospital {
  color: #94a3b8;
}

.meta-divider {
  color: #cbd5e1;
}

.doctor-stats {
  display: flex;
  gap: 16px;
  margin-top: 10px;
  flex-wrap: wrap;
}

.stat-item {
  display: flex;
  align-items: center;
  gap: 5px;
  color: #64748b;
  font-size: 0.84rem;
}

.stat-item svg {
  color: #0891b2;
  flex-shrink: 0;
}

.stat-item strong {
  color: #1e293b;
  font-weight: 700;
}

.trust-indicators {
  display: flex;
  gap: 8px;
  margin-top: 10px;
  flex-wrap: wrap;
}

.trust-badge {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 5px 10px;
  border-radius: 8px;
  font-size: 0.8rem;
  font-weight: 600;
}

.trust-badge.certified {
  background: #ecfdf5;
  color: #059669;
}

.trust-badge.satisfaction {
  background: #eff6ff;
  color: #3b82f6;
}

.trust-badge.volume {
  background: #f8fafc;
  color: #64748b;
}

.trust-badge svg {
  flex-shrink: 0;
}

.reason {
  color: #475569;
  font-size: 0.85rem;
  padding: 8px 12px;
  background: #f8fafc;
  border-radius: 8px;
  border-left: 3px solid #0891b2;
  margin-top: 10px;
  line-height: 1.5;
}

.doctor-actions {
  display: flex;
  flex-direction: column;
  gap: 8px;
  justify-content: center;
  flex-shrink: 0;
}

.doctor-actions :deep(.v-btn) {
  min-height: 40px;
  border-radius: 8px;
  font-weight: 600;
}

.empty-state {
  margin-top: 16px;
  border-radius: 16px;
  padding: 48px 32px;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  text-align: center;
}

.empty-icon {
  margin-bottom: 20px;
}

.empty-state h3 {
  margin: 0;
  color: #1e293b;
  font-size: 1.1rem;
  font-weight: 700;
}

.empty-state p {
  margin: 10px auto 0;
  color: #64748b;
  font-size: 0.9rem;
  line-height: 1.6;
  max-width: 360px;
}

.empty-actions {
  margin-top: 24px;
  display: flex;
  gap: 12px;
  justify-content: center;
  flex-wrap: wrap;
}

.empty-actions :deep(.v-btn) {
  min-height: 46px;
  border-radius: 10px;
  font-weight: 600;
}

.muted {
  margin: 4px 0 0;
  color: #64748b;
  font-size: 0.88rem;
}

@media (max-width: 960px) {
  .clinic-home {
    padding: 14px;
  }

  .home-bar,
  .row-head {
    flex-direction: column;
  }

  .filter-row {
    align-items: stretch;
  }

  .doctor-card {
    flex-direction: column;
  }

  .doctor-avatar {
    width: 48px;
    height: 48px;
  }

  .doctor-actions {
    flex-direction: row;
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

.clinic-toast.toast-info {
  background: linear-gradient(145deg, #0d5a7b 0%, #1a7a9c 100%);
  color: #fff;
  border: 1px solid rgba(13, 90, 123, 0.4);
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

/* ===== Feature Introduction Banner (Newbie) ===== */
.feature-intro-banner {
  margin-bottom: 12px;
  padding: 0;
  border-radius: 12px;
  background: linear-gradient(135deg, #eff6ff 0%, #dbeafe 100%);
  border: 1px solid #bfdbfe;
  overflow: hidden;
  animation: slide-down 0.3s ease-out;
}

@keyframes slide-down {
  from {
    opacity: 0;
    transform: translateY(-10px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.feature-intro-inner {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 16px;
}

.feature-intro-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  border-radius: 10px;
  background: #3b82f6;
  color: #ffffff;
  flex-shrink: 0;
}

.feature-intro-content {
  flex: 1;
  min-width: 0;
}

.feature-intro-content strong {
  display: block;
  font-size: 0.88rem;
  font-weight: 700;
  color: #1e40af;
  margin-bottom: 2px;
}

.feature-intro-content p {
  margin: 0;
  font-size: 0.82rem;
  color: #3b82f6;
  line-height: 1.4;
}

.feature-intro-close {
  padding: 6px 14px;
  border-radius: 8px;
  background: #3b82f6;
  color: #ffffff;
  border: none;
  font-size: 0.82rem;
  font-weight: 600;
  cursor: pointer;
  flex-shrink: 0;
  transition: background 0.2s ease;
}

.feature-intro-close:hover {
  background: #2563eb;
}

/* ===== Progress Status Bar (Elder) ===== */
.progress-status-bar {
  margin-bottom: 12px;
  padding: 10px 16px;
  border-radius: 10px;
  background: #ffffff;
  border: 1px solid #e2e8f0;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04);
}

.progress-status-bar.has-booking {
  background: linear-gradient(135deg, #f0fdf4 0%, #dcfce7 100%);
  border-color: #86efac;
}

.progress-status-inner {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 0.88rem;
  font-weight: 600;
  color: #475569;
}

.progress-status-inner svg {
  color: #0891b2;
  flex-shrink: 0;
}

.progress-status-bar.has-booking .progress-status-inner svg {
  color: #22c55e;
}

.progress-status-bar.has-booking .progress-status-inner {
  color: #166534;
}
</style>
