<template>
  <FormaFileAppFrame active-tab="properties">
    <section class="properties-page" data-testid="alley-tab-properties">
      <article class="card">
        <header class="row">
          <h2>Property List</h2>
          <span data-testid="alley-property-count">{{ store.propertyCards.length }} Properties Total</span>
        </header>

        <div class="toolbar">
          <input
            data-testid="alley-property-search"
            placeholder="Search by name, address or layout"
            type="search"
            :value="store.propertySearch"
            @input="onPropertySearch"
          >
          <button data-testid="alley-add-property-btn" type="button" @click="openPropertyEditor()">
            + Add Property
          </button>
        </div>

        <form
          v-if="propertyEditor.visible"
          class="inline-form"
          data-testid="alley-property-form"
          @submit.prevent="submitPropertyEditor"
        >
          <div class="form-grid">
            <label>
              Property Name
              <input v-model="propertyEditor.name" data-testid="alley-property-name-input" required type="text">
            </label>
            <label>
              Address
              <input v-model="propertyEditor.address" data-testid="alley-property-address-input" required type="text">
            </label>
            <label>
              Layout
              <input v-model="propertyEditor.layout" data-testid="alley-property-layout-input" placeholder="e.g. 2BR 1LR" type="text">
            </label>
            <label>
              Area (㎡)
              <input
                v-model.number="propertyEditor.area"
                data-testid="alley-property-area-input"
                min="0"
                step="0.1"
                type="number"
              >
            </label>
            <label>
              Monthly Rent
              <input
                v-model.number="propertyEditor.monthlyRent"
                data-testid="alley-property-rent-input"
                min="0"
                step="0.01"
                type="number"
              >
            </label>
            <label>
              Status
              <select v-model="propertyEditor.status" data-testid="alley-property-status-select">
                <option value="Rented">Rented</option>
                <option value="Vacant">Vacant</option>
                <option value="Pending Repair">Pending Repair</option>
              </select>
            </label>
            <label>
              Next Rent Date
              <input v-model="propertyEditor.nextRentDate" type="date">
            </label>
            <label class="span-full">
              Facilities
              <textarea v-model="propertyEditor.facilities" placeholder="e.g. AC, washer, water heater" rows="2" />
            </label>
          </div>
          <div class="form-actions">
            <button data-testid="alley-property-save-btn" type="submit">Save Property</button>
            <button class="ghost" type="button" @click="closePropertyEditor">Cancel</button>
          </div>
        </form>

        <div class="property-list">
          <article
            v-for="item in store.propertyCards"
            :key="item.id"
            class="property-card"
            :class="{ active: item.id === store.selectedPropertyId }"
            :data-testid="`alley-property-${item.id}`"
            @click="selectProperty(item.id)"
          >
            <div>
              <h3>{{ item.name }}</h3>
              <p>{{ item.address }}</p>
              <p>{{ item.layout || '--' }} · {{ item.area || 0 }}㎡ · {{ formatMoney(item.monthlyRent) }}</p>
              <small>Current Tenant: {{ item.tenantName }}</small>
            </div>
            <div class="side">
              <span class="status" :class="statusClass(item.status)">{{ item.status }}</span>
              <small>Next Rent: {{ item.nextRentDate || '--' }}</small>
              <div class="actions" @click.stop>
                <button :data-testid="`alley-property-edit-${item.id}`" type="button" @click="openPropertyEditor(item)">Edit</button>
                <button :data-testid="`alley-property-delete-${item.id}`" type="button" @click="askDeleteProperty(item)">Delete</button>
                <button :data-testid="`alley-property-detail-${item.id}`" type="button" @click="selectProperty(item.id)">Details</button>
              </div>
            </div>
          </article>
          <div v-if="store.propertyCards.length === 0" class="empty">
            <div class="empty-illustration">
              <svg fill="none" viewBox="0 0 80 80" xmlns="http://www.w3.org/2000/svg">
                <rect
                  height="38"
                  rx="5"
                  stroke="currentColor"
                  stroke-width="2.5"
                  width="48"
                  x="12"
                  y="20"
                />
                <path d="M22 30h28M22 38h20M22 46h14" stroke="currentColor" stroke-linecap="round" stroke-width="2" />
                <circle
                  cx="56"
                  cy="56"
                  fill="currentColor"
                  opacity="0.15"
                  r="12"
                />
                <path d="M52 56h8M56 52v8" stroke="currentColor" stroke-linecap="round" stroke-width="2" />
                <path
                  d="M28 10l8 8M40 4l-4 14"
                  opacity="0.4"
                  stroke="currentColor"
                  stroke-linecap="round"
                  stroke-width="2"
                />
              </svg>
            </div>
            <span class="empty-title">No property records yet</span>
            <span class="empty-hint">Click "+ Add Property" above to add your first property and start your digital management journey</span>
            <button class="primary-sm" type="button" @click="openPropertyEditor()">
              <svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><line x1="12" x2="12" y1="5" y2="19" /><line x1="5" x2="19" y1="12" y2="12" /></svg>
              Add Your First Property
            </button>
          </div>
        </div>
      </article>

      <article v-if="selectedProperty" class="card" data-testid="alley-property-detail-panel">
        <header class="row">
          <h2>{{ selectedProperty.name }}</h2>
          <span>Property Details and Rental Process</span>
        </header>

        <div class="detail-grid">
          <div class="detail-block">
            <h4>Property Information</h4>
            <p><strong>Address: </strong>{{ selectedProperty.address }}</p>
            <p><strong>Layout: </strong>{{ selectedProperty.layout || '--' }}</p>
            <p><strong>Area: </strong>{{ selectedProperty.area || 0 }}㎡</p>
            <p><strong>Facilities: </strong>{{ selectedProperty.facilities || 'Not provided' }}</p>
          </div>
          <div class="detail-block">
            <h4>Rental Status</h4>
            <p><strong>Current Tenant: </strong>{{ activeTenantForSelected?.name || 'None' }}</p>
            <p><strong>Phone: </strong>{{ activeTenantForSelected?.phone || '--' }}</p>
            <p>
              <strong>Contract: </strong>
              {{ activeContractForSelected?.startDate || '--' }}
              to
              {{ activeContractForSelected?.endDate || '--' }}
            </p>
            <div class="flow-actions">
              <button type="button" @click="openCheckIn(selectedProperty.id)">Check-in</button>
              <button class="ghost" :disabled="!activeTenantForSelected" type="button" @click="askCheckoutTenant">
                Check-out
              </button>
            </div>
          </div>
        </div>

        <div class="subsection">
          <h4>Recent Repair Records</h4>
          <ul>
            <li v-for="repair in selectedPropertyRepairs" :key="repair.id">
              <span>{{ repair.reportDate }} · {{ repair.problem }}</span>
              <em>{{ repair.status }}</em>
            </li>
            <li v-if="selectedPropertyRepairs.length === 0" class="empty">No repair records</li>
          </ul>
        </div>

        <div class="subsection">
          <h4>Tenant History</h4>
          <ul>
            <li v-for="tenant in selectedPropertyArchivedTenants" :key="tenant.id">
              <span>{{ tenant.name }} ({{ tenant.moveOutDate || '--' }} check-out)</span>
              <em>{{ tenant.moveOutSettle || 'No settlement notes' }}</em>
            </li>
            <li v-if="selectedPropertyArchivedTenants.length === 0" class="empty">No tenant history</li>
          </ul>
        </div>
      </article>
    </section>

    <FormaFileCheckInModal
      v-model="checkIn.visible"
      :property-id="checkIn.propertyId"
      @success="onCheckInSuccess"
    />
    <FormaFileConfirmModal
      :message="confirm.message"
      :title="confirm.title"
      :visible="confirm.visible"
      @cancel="closeConfirm"
      @confirm="runConfirm"
    />
  </FormaFileAppFrame>
</template>

<script setup>
  import { computed, reactive, onMounted } from 'vue'
  import FormaFileAppFrame from '@/apps/forma-file/components/FormaFileAppFrame.vue'
  import FormaFileCheckInModal from '@/apps/forma-file/components/FormaFileCheckInModal.vue'
  import FormaFileConfirmModal from '@/apps/forma-file/components/FormaFileConfirmModal.vue'
  import { useFormaFileStore } from '@/apps/forma-file/stores/formaFile'
  import { formatMoney, statusClass } from '@/apps/forma-file/utils/ui'

  const store = useFormaFileStore()

  onMounted(() => {
    store.markViewed()
  })

  const propertyEditor = reactive({
    visible: false,
    id: '',
    name: '',
    address: '',
    layout: '',
    area: 0,
    facilities: '',
    status: 'Vacant',
    monthlyRent: 0,
    nextRentDate: '',
  })

  const checkIn = reactive({
    visible: false,
    propertyId: '',
  })

  const confirm = reactive({
    visible: false,
    title: '',
    message: '',
    action: null,
  })

  const selectedProperty = computed(() => store.properties.find(item => item.id === store.selectedPropertyId) || null)

  const activeContractForSelected = computed(() => {
    if (!selectedProperty.value) return null
    return store.contracts.find(item => item.propertyId === selectedProperty.value.id && item.status !== 'Ended') || null
  })

  const activeTenantForSelected = computed(() => {
    if (!activeContractForSelected.value) return null
    return store.tenants.find(item => item.id === activeContractForSelected.value.tenantId) || null
  })

  const selectedPropertyRepairs = computed(() => {
    if (!selectedProperty.value) return []
    return store.repairs
      .filter(item => item.propertyId === selectedProperty.value.id)
      .sort((a, b) => String(b.reportDate).localeCompare(String(a.reportDate)))
      .slice(0, 8)
  })

  const selectedPropertyArchivedTenants = computed(() => {
    if (!selectedProperty.value) return []
    return store.tenants
      .filter(item => item.archived)
      .filter(item => {
        const contract = store.contracts.find(contractItem => contractItem.id === item.contractId)
        return contract?.propertyId === selectedProperty.value.id
      })
  })

  function onPropertySearch (event) {
    store.setPropertySearch(event?.target?.value || '')
  }

  function resetPropertyEditor () {
    propertyEditor.visible = false
    propertyEditor.id = ''
    propertyEditor.name = ''
    propertyEditor.address = ''
    propertyEditor.layout = ''
    propertyEditor.area = 0
    propertyEditor.facilities = ''
    propertyEditor.status = 'Vacant'
    propertyEditor.monthlyRent = 0
    propertyEditor.nextRentDate = ''
  }

  function openPropertyEditor (property = null) {
    if (!property) {
      resetPropertyEditor()
      propertyEditor.visible = true
      return
    }
    propertyEditor.visible = true
    propertyEditor.id = property.id
    propertyEditor.name = property.name
    propertyEditor.address = property.address
    propertyEditor.layout = property.layout
    propertyEditor.area = property.area
    propertyEditor.facilities = property.facilities
    propertyEditor.status = property.status
    propertyEditor.monthlyRent = property.monthlyRent
    propertyEditor.nextRentDate = property.nextRentDate
  }

  function closePropertyEditor () {
    resetPropertyEditor()
  }

  function submitPropertyEditor () {
    const id = store.saveProperty({
      id: propertyEditor.id,
      name: propertyEditor.name,
      address: propertyEditor.address,
      layout: propertyEditor.layout,
      area: propertyEditor.area,
      facilities: propertyEditor.facilities,
      status: propertyEditor.status,
      monthlyRent: propertyEditor.monthlyRent,
      nextRentDate: propertyEditor.nextRentDate,
    })
    store.selectedPropertyId = id
    resetPropertyEditor()
  }

  function selectProperty (propertyId = '') {
    store.selectedPropertyId = propertyId
  }

  function openCheckIn (propertyId = '') {
    checkIn.visible = true
    checkIn.propertyId = propertyId
  }

  function onCheckInSuccess (result) {
    store.selectedPropertyId = result.propertyId
  }

  function askDeleteProperty (property) {
    openConfirm(
      'Delete Property',
      `Confirm delete "${property.name}"? Related bills, contracts, repairs and expenses will also be removed.`,
      () => store.deleteProperty(property.id),
    )
  }

  function askCheckoutTenant () {
    if (!activeTenantForSelected.value) return
    openConfirm(
      'Handle Check-out',
      `Confirm check-out for tenant "${activeTenantForSelected.value.name}"?`,
      () =>
        store.checkoutTenant(activeTenantForSelected.value.id, {
          moveOutDate: new Date().toISOString().slice(0, 10),
          settle: 'Check-out settlement recorded',
        }),
    )
  }

  function openConfirm (title = 'Confirm', message = '', action = null) {
    confirm.visible = true
    confirm.title = title
    confirm.message = message
    confirm.action = action
  }

  function closeConfirm () {
    confirm.visible = false
    confirm.title = ''
    confirm.message = ''
    confirm.action = null
  }

  async function runConfirm () {
    const action = confirm.action
    closeConfirm()
    if (typeof action === 'function') {
      await action()
    }
  }
</script>

<style scoped>
.properties-page {
  display: grid;
  gap: 14px;
}

.card {
  border: 1px solid #d6dfe9;
  border-radius: 18px;
  background: #ffffff;
  box-shadow: 0 2px 12px rgba(16, 34, 55, 0.05), 0 4px 20px rgba(16, 34, 55, 0.06);
  padding: 16px;
  transition: box-shadow 0.4s cubic-bezier(0.4, 0, 0.2, 1), transform 0.4s cubic-bezier(0.4, 0, 0.2, 1);
  position: relative;
  overflow: hidden;
}

.card::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 4px;
  background: linear-gradient(90deg, #0d9488, #14b8a6, #5eead4);
  opacity: 0;
  transition: opacity 0.4s ease;
}

.card:hover {
  box-shadow: 0 12px 32px rgba(16, 34, 55, 0.1), 0 8px 20px rgba(16, 34, 55, 0.08);
  transform: translateY(-4px);
}

.card:hover::before {
  opacity: 1;
}

.row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  margin-bottom: 14px;
}

h2 {
  margin: 0;
  font-size: 22px;
  color: #1a2b3d;
  font-weight: 700;
}

h3 {
  margin: 0 0 5px;
  font-size: 17px;
  color: #1a2b3d;
  font-weight: 600;
}

h4 {
  margin: 0 0 12px;
  font-size: 16px;
  color: #1a2b3d;
  font-weight: 600;
}

.row span {
  color: #62748a;
  font-size: 14px;
}

.toolbar {
  display: flex;
  gap: 12px;
  margin-bottom: 14px;
}

.toolbar input {
  flex: 1;
  min-height: 46px;
  border: 1px solid #ccd7e4;
  border-radius: 12px;
  padding: 0 16px;
  font-size: 14px;
  transition: border-color 0.25s ease, box-shadow 0.25s ease, transform 0.25s ease;
}

.toolbar input:hover {
  border-color: #99f6e4;
}

.toolbar input:focus {
  outline: none;
  border-color: #0d9488;
  box-shadow: 0 0 0 4px rgba(13, 148, 136, 0.12);
  transform: translateY(-2px);
}

button {
  min-height: 46px;
  min-width: 46px;
  border: 1px solid #0d9488;
  border-radius: 12px;
  background: linear-gradient(135deg, #0d9488, #0f766e);
  color: #ffffff;
  padding: 0 18px;
  font-size: 14px;
  cursor: pointer;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  font-weight: 600;
  position: relative;
  overflow: hidden;
  box-shadow: 0 4px 14px rgba(13, 148, 136, 0.25);
}

button::after {
  content: '';
  position: absolute;
  inset: 0;
  background: linear-gradient(135deg, rgba(255,255,255,0.18), transparent);
  opacity: 0;
  transition: opacity 0.3s ease;
}

button:focus-visible {
  outline: 3px solid #0d9488;
  outline-offset: 2px;
  box-shadow: 0 0 0 5px rgba(13, 148, 136, 0.2);
}

button:hover {
  background: linear-gradient(135deg, #14b8a6, #0d9488);
  box-shadow: 0 6px 20px rgba(13, 148, 136, 0.35);
  transform: translateY(-3px);
}

button:hover::after {
  opacity: 1;
}

.ghost {
  border-color: #cdd8e6;
  background: #ffffff;
  color: #3c4d63;
  font-weight: 500;
  box-shadow: 0 2px 8px rgba(0,0,0,0.06);
}

.ghost:hover {
  border-color: #99f6e4;
  background: #f0fdfb;
  color: #0d9488;
  box-shadow: 0 4px 14px rgba(13, 148, 136, 0.12);
}

.inline-form {
  border: 1px solid #d9e2ed;
  border-radius: 16px;
  background: linear-gradient(145deg, #f7fbff 0%, #f0fdfb 100%);
  padding: 18px;
  margin-bottom: 14px;
  position: relative;
}

.inline-form::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 3px;
  background: linear-gradient(90deg, #0d9488, #14b8a6, #5eead4);
  border-radius: 16px 16px 0 0;
}

.form-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
}

label {
  display: grid;
  gap: 8px;
  font-size: 13px;
  color: #42546c;
  font-weight: 600;
}

label input,
label select,
label textarea {
  border: 1px solid #ccd8e4;
  border-radius: 12px;
  min-height: 46px;
  padding: 0 16px;
  font-size: 14px;
  background: #fff;
  transition: border-color 0.25s ease, box-shadow 0.25s ease, transform 0.25s ease;
}

label input:hover,
label select:hover,
label textarea:hover {
  border-color: #99f6e4;
}

label input:focus,
label select:focus,
label textarea:focus {
  outline: none;
  border-color: #0d9488;
  box-shadow: 0 0 0 4px rgba(13, 148, 136, 0.12);
  transform: translateY(-2px);
}

label textarea {
  padding: 12px 16px;
  min-height: 90px;
}

.span-full {
  grid-column: span 2;
}

.form-actions {
  margin-top: 14px;
  display: flex;
  gap: 12px;
}

.property-list {
  display: grid;
  gap: 12px;
}

.property-card {
  border: 1px solid #e2eaf0;
  border-radius: 16px;
  padding: 16px 18px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 18px;
  background: linear-gradient(145deg, #fafcfd 0%, #f8fafb 100%);
  cursor: pointer;
  transition: all 0.35s cubic-bezier(0.4, 0, 0.2, 1);
  position: relative;
  overflow: hidden;
}

.property-card::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  width: 5px;
  height: 100%;
  background: linear-gradient(180deg, #0d9488, #5eead4);
  opacity: 0;
  transition: opacity 0.35s ease;
}

.property-card:hover {
  border-color: #99f6e4;
  background: linear-gradient(145deg, #f0fdfb 0%, #ecfeff 100%);
  box-shadow: 0 12px 32px rgba(13, 148, 136, 0.14);
  transform: translateY(-4px);
}

.property-card:hover::before {
  opacity: 1;
}

.property-card.active {
  border-color: #0d9488;
  background: linear-gradient(145deg, #f0fdfb 0%, #e6faf5 100%);
  box-shadow: 0 12px 40px rgba(13, 148, 136, 0.2);
}

.property-card.active::before {
  opacity: 1;
}

.property-card p,
.property-card small {
  margin: 0;
  color: #3d4a5c;
  line-height: 1.6;
}

.side {
  display: grid;
  gap: 8px;
  justify-items: end;
  min-width: 190px;
}

.status {
  padding: 5px 14px;
  border-radius: 999px;
  border: 1px solid transparent;
  font-size: 12px;
  font-weight: 600;
  display: inline-flex;
  align-items: center;
  gap: 5px;
}

.status.ok {
  color: #266f4d;
  background: #e8f5ed;
  border-color: #b7ddc4;
}

.status.ok::before {
  content: '';
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #22c55e;
}

.status.warn {
  color: #a24a35;
  background: #fdeeea;
  border-color: #f0c8bd;
}

.status.warn::before {
  content: '';
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #ef4444;
}

.status.mid {
  color: #8a5f17;
  background: #fef7e8;
  border-color: #f0ddb1;
}

.status.mid::before {
  content: '';
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #f59e0b;
}

.status.idle {
  color: #4b5d74;
  background: #eef3f8;
  border-color: #d7e0ea;
}

.status.idle::before {
  content: '';
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #94a3b8;
}

.actions {
  display: flex;
  gap: 8px;
}

.actions button {
  min-height: 34px;
  padding: 0 14px;
  font-size: 12px;
  border: 1px solid #e2eaf0;
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.9);
  color: #5a6b7a;
  transition: all 0.25s ease;
  box-shadow: 0 2px 6px rgba(0,0,0,0.04);
}

.actions button:hover {
  border-color: #0d9488;
  background: #f0fdfb;
  color: #0d9488;
  box-shadow: 0 4px 12px rgba(13, 148, 136, 0.12);
}

.detail-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
}

.detail-block {
  border: 1px solid #dce5ef;
  border-radius: 14px;
  background: #f9fcff;
  padding: 14px;
}

.detail-block p {
  margin: 0 0 10px;
  color: #4a5d75;
  font-size: 14px;
}

.flow-actions {
  margin-top: 12px;
  display: flex;
  gap: 12px;
}

.subsection {
  margin-top: 14px;
}

.subsection ul {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 10px;
}

.subsection li {
  border: 1px solid #dde5ef;
  border-radius: 12px;
  background: #fafcff;
  padding: 12px;
  display: flex;
  justify-content: space-between;
  gap: 12px;
  transition: all 0.25s ease;
}

.subsection li:hover {
  background: #f0fdfb;
  border-color: #99f6e4;
  box-shadow: 0 4px 12px rgba(13, 148, 136, 0.08);
}

.subsection em {
  color: #5d6f85;
  font-size: 12px;
}

.empty {
  margin: 0;
  border: 2px dashed #b5d8d2;
  border-radius: 18px;
  padding: 48px 28px;
  text-align: center;
  background: linear-gradient(145deg, #f0fdfb 0%, #ecfeff 100%);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
  font-size: 14px;
  position: relative;
  overflow: hidden;
}

.empty::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 4px;
  background: linear-gradient(90deg, #0d9488, #14b8a6, #5eead4);
  border-radius: 18px 18px 0 0;
}

.empty-illustration {
  width: 90px;
  height: 90px;
  color: #0d9488;
  opacity: 0.9;
}

.empty-title {
  font-size: 18px;
  font-weight: 600;
  color: #1a2b3d;
  margin-top: 6px;
}

.empty-hint {
  color: #5a6b7a;
  font-size: 14px;
  line-height: 1.6;
  max-width: 320px;
}

.ghost-sm {
  min-height: 38px;
  border-radius: 12px;
  border: 1px solid rgba(13, 148, 136, 0.3);
  background: rgba(255, 255, 255, 0.95);
  color: #0d9488;
  padding: 0 20px;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s ease;
  box-shadow: 0 2px 8px rgba(0,0,0,0.04);
  margin-top: 6px;
}

.ghost-sm:hover {
  background: linear-gradient(135deg, #f0fdf4, #ecfeff);
  border-color: #5eead4;
  color: #0d9488;
  box-shadow: 0 6px 16px rgba(13, 148, 136, 0.18);
  transform: translateY(-2px);
}

.primary-sm {
  min-height: 42px;
  border-radius: 14px;
  border: 1px solid #0d9488;
  background: linear-gradient(135deg, #0d9488, #0f766e);
  color: #ffffff;
  padding: 0 22px;
  font-size: 15px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s ease;
  box-shadow: 0 6px 16px rgba(13, 148, 136, 0.3);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
}

.primary-sm svg {
  width: 18px;
  height: 18px;
}

.primary-sm:hover {
  background: linear-gradient(135deg, #14b8a6, #0d9488);
  box-shadow: 0 8px 20px rgba(13, 148, 136, 0.35);
  transform: translateY(-3px);
}

.primary-sm:focus-visible {
  outline: 2px solid #0d9488;
  outline-offset: 2px;
  box-shadow: 0 0 0 5px rgba(13, 148, 136, 0.2);
}

@media (max-width: 960px) {
  .toolbar {
    display: grid;
    grid-template-columns: 1fr;
  }

  .form-grid,
  .detail-grid {
    grid-template-columns: 1fr;
  }

  .span-full {
    grid-column: span 1;
  }

  .property-card {
    display: grid;
  }

  .side {
    justify-items: start;
    min-width: 0;
  }
}
</style>
