<template>
  <section class="rail-app-page" data-testid="rail-passengers-shell">
    <RailStageHeader
      current="passengers"
      subtitle="Maintain frequent passengers, select passengers for this trip"
      title="Passenger Management"
    />

    <main class="rail-stage-layout">
      <section class="rail-page-grid">
        <article class="rail-panel passenger-main">
          <h2>Frequent Passengers</h2>
          <p>Select passengers for this trip, or manage personal info</p>

          <div v-if="store.passengers.length === 0" class="rail-empty">
            <p>No frequent passengers</p>
            <p class="empty-hint">You can add passenger info on the right</p>
          </div>

          <div v-else class="rail-list">
            <article
              v-for="item in store.passengers"
              :key="item.id"
              class="rail-card passenger-card"
              :class="{ active: store.selectedPassengerIds.includes(item.id) }"
            >
              <div class="passenger-info">
                <div class="passenger-avatar">{{ item.name.charAt(0) }}</div>
                <div class="passenger-detail">
                  <div class="title-row">
                    <strong>{{ item.name }}</strong>
                    <span class="preference-tag">{{ item.preference }}</span>
                  </div>
                  <p class="detail-row">{{ item.certType }} · {{ item.certNo }}</p>
                  <p class="detail-row">{{ item.phone }}</p>
                </div>
              </div>

              <div class="rail-button-row">
                <button class="rail-btn" :class="store.selectedPassengerIds.includes(item.id) ? 'primary' : 'ghost'" type="button" @click="store.togglePassenger(item.id)">
                  {{ store.selectedPassengerIds.includes(item.id) ? 'Selected for this trip' : 'Select for this trip' }}
                </button>
                <button class="rail-btn ghost" type="button" @click="startEdit(item)">Edit</button>
                <button class="rail-btn warn" type="button" @click="removePassenger(item.id)">Delete</button>
              </div>
            </article>
          </div>
        </article>

        <article class="rail-panel passenger-side">
          <h2>{{ editingId ? 'Edit Passenger' : 'Add Passenger' }}</h2>
          <p>Info can be used for booking after update</p>

          <div class="rail-input-grid">
            <label>
              Name
              <input v-model="form.name" placeholder="e.g., Zhang Chen" type="text">
            </label>
            <label>
              ID Type
              <select v-model="form.certType">
                <option value="ID Card">ID Card</option>
                <option value="Passport">Passport</option>
                <option value="HK/Macau Permit">HK/Macau Permit</option>
              </select>
            </label>
            <label>
              ID Number
              <input v-model="form.certNo" placeholder="Enter ID number" type="text">
            </label>
            <label>
              Phone
              <input v-model="form.phone" placeholder="Enter phone number" type="text">
            </label>
            <label>
              Seat Preference
              <select v-model="form.preference">
                <option value="Window Seat">Window Seat</option>
                <option value="Aisle Seat">Aisle Seat</option>
                <option value="Lower Berth Priority">Lower Berth Priority</option>
                <option value="Far from Restroom">Far from Restroom</option>
              </select>
            </label>
          </div>

          <div class="rail-button-row">
            <button v-if="!editingId" class="rail-btn primary" type="button" @click="createPassenger">Add Passenger</button>
            <button v-else class="rail-btn primary" type="button" @click="savePassenger">Save Changes</button>
            <button class="rail-btn ghost" type="button" @click="resetForm">Clear</button>
          </div>

          <p v-if="message" class="rail-message">{{ message }}</p>

          <h3 class="summary-title">Selected Passengers for This Trip</h3>
          <div v-if="store.selectedPassengers.length === 0" class="rail-empty compact">
            <p>No passengers selected yet</p>
          </div>
          <ul v-else class="selected-list">
            <li v-for="item in store.selectedPassengers" :key="item.id">{{ item.name }} · {{ item.phone }}</li>
          </ul>

          <div class="rail-button-row" style="margin-top: 16px;">
            <RouterLink class="rail-btn" to="/apps/rail-travel/search">Find Trains</RouterLink>
            <RouterLink v-if="store.pendingPayment" class="rail-btn primary" to="/apps/rail-travel/checkout">Go to Payment</RouterLink>
          </div>
        </article>
      </section>
    </main>
  </section>
</template>

<script setup>
  import { onMounted, ref } from 'vue'
  import RailStageHeader from '@/apps/rail-travel/components/RailStageHeader.vue'
  import { useRailTravelStore } from '@/apps/rail-travel/stores/railTravel'
  import '@/apps/rail-travel/components/rail-travel-pages.css'

  const store = useRailTravelStore()
  const message = ref('')
  const editingId = ref('')
  const form = ref({
    name: '',
    certType: 'ID Card',
    certNo: '',
    phone: '',
    preference: 'Window Seat',
  })

  function resetForm () {
    editingId.value = ''
    form.value = { name: '', certType: 'ID Card', certNo: '', phone: '', preference: 'Window Seat' }
  }

  function startEdit (item) {
    editingId.value = item.id
    form.value = {
      name: item.name,
      certType: item.certType,
      certNo: item.certNo,
      phone: item.phone,
      preference: item.preference,
    }
  }

  function createPassenger () {
    const result = store.addPassenger(form.value)
    message.value = result.message
    if (result.ok) resetForm()
  }

  function savePassenger () {
    const result = store.updatePassenger(editingId.value, form.value)
    message.value = result.message
    if (result.ok) resetForm()
  }

  function removePassenger (id) {
    const exists = store.passengers.some(p => p.id === id)
    if (!exists) {
      message.value = 'Passenger not found'
      return
    }
    const result = store.removePassenger(id)
    message.value = result.message
  }

  onMounted(() => {
    store.prepareEntry()
    store.setActivePane('passengers')
  })
</script>

<style scoped>
.passenger-main {
  grid-column: span 7;
}

.passenger-side {
  grid-column: span 5;
}

h2 {
  margin: 0 0 6px;
  font-size: 18px;
  color: #1a2744;
}

p {
  color: #64748b;
  font-size: 14px;
  margin: 0 0 14px;
}

.passenger-card {
  display: block;
  gap: 0;
}

.passenger-info {
  display: flex;
  gap: 14px;
  margin-bottom: 12px;
}

.passenger-avatar {
  width: 44px;
  height: 44px;
  border-radius: 50%;
  background: #1a4fc8;
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 600;
  font-size: 18px;
  flex-shrink: 0;
}

.passenger-detail {
  flex: 1;
  min-width: 0;
}

.title-row {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 8px;
}

.title-row strong {
  font-size: 16px;
  color: #1a2744;
}

.preference-tag {
  font-size: 11px;
  padding: 2px 8px;
  border-radius: 4px;
  background: #e2e8f0;
  color: #475569;
}

.detail-row {
  color: #64748b;
  font-size: 13px;
  margin: 2px 0 0;
}

.summary-title {
  margin: 20px 0 10px;
  font-size: 15px;
  color: #475569;
  font-weight: 500;
}

.selected-list {
  margin: 0;
  padding-left: 18px;
  color: #475569;
  display: grid;
  gap: 6px;
  font-size: 14px;
}

.rail-empty.compact {
  padding: 20px 14px;
}

.rail-empty.compact p {
  margin: 0;
}

@media (max-width: 1100px) {
  .passenger-main,
  .passenger-side {
    grid-column: span 12;
  }
}
</style>
