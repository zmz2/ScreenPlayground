<template>
  <FormaFileAppFrame active-tab="dashboard">
    <!-- Toast Notification -->
    <div v-if="toastText" class="forma-toast" :class="`toast-${toastType}`">
      <span>{{ toastText }}</span>
    </div>

    <section class="dashboard" data-testid="alley-tab-dashboard">
      <!-- Brand Header -->
      <div class="brand-header">
        <div class="brand-icon">
          <svg fill="none" viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">
            <rect
              height="20"
              rx="3"
              stroke="currentColor"
              stroke-width="2"
              width="28"
              x="2"
              y="6"
            />
            <path d="M8 12h16M8 16h12M8 20h8" stroke="currentColor" stroke-linecap="round" stroke-width="2" />
            <circle
              cx="24"
              cy="20"
              fill="currentColor"
              opacity="0.2"
              r="4"
            />
            <path d="M22 20h4M24 18v4" stroke="currentColor" stroke-linecap="round" stroke-width="1.5" />
          </svg>
        </div>
        <div class="brand-text">
          <h1>FormaFile</h1>
          <span>Professional Property Management</span>
        </div>
        <div class="brand-decoration">
          <div class="decoration-dot" />
          <div class="decoration-dot" />
          <div class="decoration-dot" />
        </div>
      </div>

      <article class="card stage">
        <div class="stage-badge">
          <svg
            fill="none"
            stroke="currentColor"
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="2"
            viewBox="0 0 24 24"
          >
            <circle cx="12" cy="12" r="10" />
            <polyline points="12 6 12 12 16 14" />
          </svg>
          <span>Today's Todo</span>
        </div>
        <header>
          <h2>{{ primaryTask?.title || 'No urgent tasks, regular inspection is enough' }}</h2>
          <p>{{ primaryTask?.desc || 'Current todos are synced, you can handle them in the corresponding pages.' }}</p>
        </header>
        <div class="stage-actions">
          <button class="primary" type="button" @click="goPrimaryTask">
            {{ primaryTask ? 'Handle Now' : 'Open Bills Page' }}
          </button>
          <button class="ghost" data-testid="alley-quick-checkin" type="button" @click="openCheckIn('')">
            <svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" /><polyline points="10 17 15 12 10 7" /><line x1="15" x2="3" y1="12" y2="12" /></svg>
            Check-in
          </button>
          <button class="ghost" data-testid="alley-quick-collect" type="button" @click="goBills">
            <svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><rect
              height="16"
              rx="2"
              width="22"
              x="1"
              y="4"
            /><line x1="1" x2="23" y1="10" y2="10" /></svg>
            Collect Rent
          </button>
          <button class="ghost" data-testid="alley-quick-expense" type="button" @click="goExpenses">
            <svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><line x1="12" x2="12" y1="1" y2="23" /><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" /></svg>
            Record Expense
          </button>
          <button class="ghost" data-testid="alley-quick-repair" type="button" @click="goRepairs">
            <svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" /></svg>
            View Repairs
          </button>
        </div>
      </article>

      <article class="card metrics">
        <div class="card-header">
          <h3>Property Overview</h3>
          <span class="refresh-hint">
            <svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M21 2v6h-6" /><path d="M3 12a9 9 0 0 1 15-6.7L21 8" /><path d="M3 22v-6h6" /><path d="M21 12a9 9 0 0 1-15 6.7L3 16" /></svg>
          </span>
        </div>
        <div class="metric-grid">
          <div class="metric-card">
            <div class="metric-icon total">
              <svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /><polyline points="9 22 9 12 15 12 15 22" /></svg>
            </div>
            <div class="metric-content">
              <span>Total Properties</span>
              <strong data-testid="alley-total-properties">{{ store.totalProperties }}</strong>
            </div>
          </div>
          <div class="metric-card">
            <div class="metric-icon rented">
              <svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" /><polyline points="22 4 12 14.01 9 11.01" /></svg>
            </div>
            <div class="metric-content">
              <span>Rented</span>
              <strong data-testid="alley-rented-properties">{{ store.rentedProperties }}</strong>
            </div>
          </div>
          <div class="metric-card">
            <div class="metric-icon vacant">
              <svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" /><line x1="12" x2="12" y1="8" y2="12" /><line x1="12" x2="12.01" y1="16" y2="16" /></svg>
            </div>
            <div class="metric-content">
              <span>Vacant</span>
              <strong data-testid="alley-vacant-properties">{{ store.vacantProperties }}</strong>
            </div>
          </div>
          <div class="metric-card" :class="{ 'has-overdue': store.overdueBills.length > 0 }">
            <div class="metric-icon overdue">
              <svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" /></svg>
            </div>
            <div class="metric-content">
              <span>Overdue Bills</span>
              <strong data-testid="alley-overdue-count">{{ store.overdueBills.length }}</strong>
            </div>
          </div>
        </div>
      </article>

      <article class="card flow">
        <div class="card-header">
          <h3>Start Here Today</h3>
        </div>
        <div class="flow-grid">
          <button class="flow-item" type="button" @click="goProperties">
            <div class="flow-icon properties">
              <svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /><polyline points="9 22 9 12 15 12 15 22" /></svg>
            </div>
            <div class="flow-text">
              <strong>Property Arrangements</strong>
              <span>Add properties, view tenants, handle check-in and check-out.</span>
            </div>
            <div class="flow-arrow">
              <svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M9 18l6-6-6-6" /></svg>
            </div>
          </button>
          <button class="flow-item" type="button" @click="goBills">
            <div class="flow-icon bills">
              <svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><rect
                height="16"
                rx="2"
                width="22"
                x="1"
                y="4"
              /><line x1="1" x2="23" y1="10" y2="10" /></svg>
            </div>
            <div class="flow-text">
              <strong>Collect Rent Today</strong>
              <span>Filter pending bills, complete rent collection, next period will be auto-generated.</span>
            </div>
            <div class="flow-arrow">
              <svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M9 18l6-6-6-6" /></svg>
            </div>
          </button>
          <button class="flow-item" type="button" @click="goMore">
            <div class="flow-icon more">
              <svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><circle cx="12" cy="12" r="1" /><circle cx="19" cy="12" r="1" /><circle cx="5" cy="12" r="1" /></svg>
            </div>
            <div class="flow-text">
              <strong>Expenses and Repairs</strong>
              <span>Low-frequency items go to the next step, don't mix with homepage todos.</span>
            </div>
            <div class="flow-arrow">
              <svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M9 18l6-6-6-6" /></svg>
            </div>
          </button>
        </div>
      </article>

      <article v-if="store.lastActionText" class="card resume">
        <div class="resume-header">
          <div class="resume-icon">
            <svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><polyline points="9 11 12 14 22 4" /><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" /></svg>
          </div>
          <div>
            <h3>Recent Actions</h3>
            <p>{{ store.lastActionText }}</p>
          </div>
        </div>
        <small>After handling properties, bills or repairs, you can continue from here.</small>
      </article>

      <!-- Empty State Guide -->
      <article v-if="store.totalProperties === 0" class="card empty-state">
        <div class="empty-illustration">
          <svg fill="none" viewBox="0 0 120 100" xmlns="http://www.w3.org/2000/svg">
            <rect
              height="50"
              rx="6"
              stroke="currentColor"
              stroke-width="2.5"
              width="60"
              x="10"
              y="20"
            />
            <path d="M20 35h40M20 45h30M20 55h20" stroke="currentColor" stroke-linecap="round" stroke-width="2" />
            <circle
              cx="90"
              cy="75"
              fill="currentColor"
              opacity="0.1"
              r="20"
            />
            <path d="M82 75h16M90 67v16" stroke="currentColor" stroke-linecap="round" stroke-width="2.5" />
            <path
              d="M30 10l10 10M40 5l-5 15"
              opacity="0.5"
              stroke="currentColor"
              stroke-linecap="round"
              stroke-width="2"
            />
          </svg>
        </div>
        <h3>Welcome to FormaFile</h3>
        <p>Start managing your property assets by adding your first property</p>
        <button class="primary" type="button" @click="goProperties">
          <svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><line x1="12" x2="12" y1="5" y2="19" /><line x1="5" x2="19" y1="12" y2="12" /></svg>
          Add Your First Property
        </button>
      </article>
    </section>

    <FormaFileCheckInModal
      v-model="checkIn.visible"
      :property-id="checkIn.propertyId"
      @success="onCheckInSuccess"
    />
  </FormaFileAppFrame>
</template>

<script setup>
  import { computed, reactive } from 'vue'
  import { useRouter } from 'vue-router'
  import FormaFileAppFrame from '@/apps/forma-file/components/FormaFileAppFrame.vue'
  import FormaFileCheckInModal from '@/apps/forma-file/components/FormaFileCheckInModal.vue'
  import { useFormaFileStore } from '@/apps/forma-file/stores/formaFile'

  const store = useFormaFileStore()
  const router = useRouter()
  const toastText = ref('')
  const toastType = ref('success')
  let toastTimer = null

  function showToast (message, type = 'success', duration = 2500) {
    if (toastTimer) clearTimeout(toastTimer)
    toastText.value = message
    toastType.value = type
    toastTimer = setTimeout(() => {
      toastText.value = ''
    }, duration)
  }

  const checkIn = reactive({
    visible: false,
    propertyId: '',
  })

  const primaryTask = computed(() => {
    if (store.todoItems.length === 0) return null
    return store.todoItems.find(item => item.level === 'Urgent') || store.todoItems[0]
  })

  function goProperties () {
    router.push('/apps/forma-file/properties')
  }

  function goBills () {
    store.setBillFilter('Pending')
    router.push('/apps/forma-file/bills?filter=pending')
  }

  function goMore () {
    router.push('/apps/forma-file/more')
  }

  function goExpenses () {
    router.push('/apps/forma-file/expenses')
  }

  function goRepairs () {
    router.push('/apps/forma-file/repairs')
  }

  function openCheckIn (propertyId = '') {
    checkIn.visible = true
    checkIn.propertyId = propertyId
  }

  function onCheckInSuccess (result) {
    showToast('Check-in successful!', 'success')
    store.selectedPropertyId = result.propertyId
    router.push('/apps/forma-file/properties')
  }

  function goPrimaryTask () {
    const task = primaryTask.value
    if (!task) {
      goBills()
      return
    }
    if (/Bill|Received|Overdue/.test(task.type)) {
      goBills()
      return
    }
    if (/Repair/.test(task.type)) {
      goRepairs()
      return
    }
    goProperties()
  }
</script>

<style scoped>
.dashboard {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
}

/* Brand Header */
.brand-header {
  grid-column: span 2;
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 18px 20px;
  background: linear-gradient(135deg, #ffffff 0%, #f0fdfb 100%);
  border: 1px solid #d5e8e4;
  border-radius: 18px;
  box-shadow: 0 4px 20px rgba(13, 148, 136, 0.1);
  position: relative;
  overflow: hidden;
}

.brand-header::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 4px;
  background: linear-gradient(90deg, #0d9488, #14b8a6, #5eead4, #0d9488);
  background-size: 200% 100%;
  animation: brandShimmer 3s ease-in-out infinite;
}

.brand-header::after {
  content: '';
  position: absolute;
  top: -50%;
  right: -5%;
  width: 140px;
  height: 140px;
  background: radial-gradient(circle, rgba(13, 148, 136, 0.1), transparent 70%);
  pointer-events: none;
}

@keyframes brandShimmer {
  0%, 100% { background-position: 0% 50%; }
  50% { background-position: 100% 50%; }
}

.brand-icon {
  width: 56px;
  height: 56px;
  border-radius: 16px;
  background: linear-gradient(135deg, #0d9488, #14b8a6);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  box-shadow: 0 6px 18px rgba(13, 148, 136, 0.35);
  position: relative;
  z-index: 1;
}

.brand-icon svg {
  width: 30px;
  height: 30px;
  color: #ffffff;
}

.brand-text h1 {
  margin: 0;
  font-size: 22px;
  font-weight: 700;
  color: #1a2b3d;
  letter-spacing: -0.02em;
}

.brand-text span {
  margin-top: 3px;
  display: block;
  font-size: 13px;
  color: #0d9488;
  font-weight: 500;
  letter-spacing: 0.02em;
}

.brand-decoration {
  margin-left: auto;
  display: flex;
  gap: 8px;
}

.decoration-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: linear-gradient(135deg, #0d9488, #5eead4);
  opacity: 0.5;
}

.decoration-dot:nth-child(2) {
  animation: pulse 2s ease-in-out infinite;
}

.decoration-dot:nth-child(3) {
  animation: pulse 2s ease-in-out infinite 0.3s;
}

@keyframes pulse {
  0%, 100% { opacity: 0.5; transform: scale(1); }
  50% { opacity: 1; transform: scale(1.3); }
}

/* Card Base */
.card {
  border: 1px solid #d5dee9;
  border-radius: 18px;
  background: #ffffff;
  box-shadow: 0 2px 12px rgba(18, 35, 54, 0.05), 0 4px 20px rgba(18, 35, 54, 0.06);
  padding: 18px;
  position: relative;
  overflow: hidden;
  transition: box-shadow 0.4s cubic-bezier(0.4, 0, 0.2, 1), transform 0.4s cubic-bezier(0.4, 0, 0.2, 1), border-color 0.4s ease;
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
  box-shadow: 0 16px 40px rgba(18, 35, 54, 0.12), 0 8px 20px rgba(18, 35, 54, 0.08);
  transform: translateY(-5px);
  border-color: #b8e0d8;
}

.card:hover::before {
  opacity: 1;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}

.card-header h3 {
  margin: 0;
  font-size: 16px;
  color: #1a2b3d;
  font-weight: 600;
}

.refresh-hint {
  width: 34px;
  height: 34px;
  border-radius: 10px;
  background: #f5f9fd;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #0d9488;
  cursor: pointer;
  transition: all 0.3s ease;
}

.refresh-hint svg {
  width: 18px;
  height: 18px;
}

.refresh-hint:hover {
  background: #f0fdfb;
  transform: rotate(60deg);
  box-shadow: 0 4px 12px rgba(13, 148, 136, 0.15);
}

/* Stage Card */
.stage {
  grid-column: span 2;
  background: linear-gradient(145deg, #ffffff 0%, #f0fdfb 100%);
  border-color: #c8e0d8;
}

.stage-badge {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 12px;
  padding: 8px 14px;
  background: linear-gradient(135deg, #f0fdfb, #ecfeff);
  border: 1px solid #99f6e4;
  border-radius: 24px;
  color: #0d9488;
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.02em;
}

.stage-badge svg {
  width: 15px;
  height: 15px;
}

h2 {
  margin: 0 0 8px;
  font-size: 24px;
  color: #1a2b3d;
  font-weight: 700;
  letter-spacing: -0.01em;
}

h3 {
  margin: 0;
  font-size: 17px;
  color: #1a2b3d;
  font-weight: 600;
}

p {
  margin: 0;
  color: #4a5d75;
  line-height: 1.7;
}

.stage-actions {
  margin-top: 18px;
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}

/* Buttons */
button {
  min-height: 46px;
  min-width: 46px;
  border-radius: 14px;
  border: 1px solid #c9d5e4;
  background: #f7faff;
  color: #2f4258;
  padding: 0 20px;
  font-size: 14px;
  cursor: pointer;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  position: relative;
  overflow: hidden;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  font-weight: 500;
  box-shadow: 0 2px 8px rgba(0,0,0,0.04);
}

button svg {
  width: 18px;
  height: 18px;
  flex-shrink: 0;
}

button::after {
  content: '';
  position: absolute;
  inset: 0;
  background: linear-gradient(135deg, rgba(255,255,255,0.2), transparent);
  opacity: 0;
  transition: opacity 0.3s ease;
}

button:focus-visible {
  outline: 3px solid #0d9488;
  outline-offset: 2px;
  box-shadow: 0 0 0 5px rgba(13, 148, 136, 0.2);
}

button:hover::after {
  opacity: 1;
}

button.primary {
  border-color: #0d9488;
  background: linear-gradient(135deg, #0d9488, #0f766e);
  color: #ffffff;
  box-shadow: 0 6px 18px rgba(13, 148, 136, 0.3);
  font-weight: 600;
}

button.primary:hover {
  background: linear-gradient(135deg, #14b8a6, #0d9488);
  box-shadow: 0 8px 24px rgba(13, 148, 136, 0.4);
  transform: translateY(-3px);
}

button.ghost {
  background: #ffffff;
}

button.ghost:hover {
  background: linear-gradient(135deg, #f0fdfb, #ecfeff);
  border-color: #99f6e4;
  color: #0d9488;
  box-shadow: 0 6px 16px rgba(13, 148, 136, 0.15);
}

button:active {
  transform: scale(0.97);
}

/* Metric Grid */
.metric-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
}

.metric-card {
  border: 1px solid #dde5ef;
  border-radius: 16px;
  background: linear-gradient(145deg, #f9fcff, #f4f9fd);
  padding: 16px;
  display: flex;
  align-items: center;
  gap: 14px;
  transition: all 0.35s cubic-bezier(0.4, 0, 0.2, 1);
  position: relative;
  overflow: hidden;
}

.metric-card::before {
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

.metric-card:hover {
  background: linear-gradient(145deg, #f0fdfb, #ecfeff);
  border-color: #99f6e4;
  transform: translateY(-4px);
  box-shadow: 0 12px 28px rgba(13, 148, 136, 0.14);
}

.metric-card:hover::before {
  opacity: 1;
}

.metric-card.has-overdue {
  border-color: #fecaca;
  background: linear-gradient(145deg, #fff5f5, #fef2f2);
}

.metric-card.has-overdue::before {
  background: linear-gradient(180deg, #ef4444, #f87171);
  opacity: 1;
}

.metric-icon {
  width: 48px;
  height: 48px;
  border-radius: 14px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  box-shadow: 0 4px 12px rgba(0,0,0,0.08);
}

.metric-icon svg {
  width: 22px;
  height: 22px;
}

.metric-icon.total {
  background: linear-gradient(145deg, #e0f2fe, #bae6fd);
  color: #0369a1;
}

.metric-icon.rented {
  background: linear-gradient(145deg, #dcfce7, #bbf7d0);
  color: #15803d;
}

.metric-icon.vacant {
  background: linear-gradient(145deg, #fef3c7, #fde68a);
  color: #92400e;
}

.metric-icon.overdue {
  background: linear-gradient(145deg, #fee2e2, #fecaca);
  color: #b91c1c;
}

.metric-content {
  display: grid;
  gap: 5px;
}

.metric-content span {
  color: #5a6b7a;
  font-size: 13px;
  font-weight: 500;
}

.metric-content strong {
  font-size: 28px;
  color: #1a2b3d;
  font-weight: 700;
  letter-spacing: -0.02em;
}

/* Flow Grid */
.flow-grid {
  display: grid;
  gap: 14px;
}

.flow-item {
  text-align: left;
  display: flex;
  align-items: center;
  gap: 16px;
  background: linear-gradient(145deg, #f8fafc, #f1f5f9);
  border: 1px solid #e2e8f0;
  border-radius: 16px;
  padding: 18px;
  transition: all 0.35s cubic-bezier(0.4, 0, 0.2, 1);
  cursor: pointer;
}

.flow-item:hover {
  background: linear-gradient(145deg, #f0fdfb, #ecfeff);
  border-color: #99f6e4;
  box-shadow: 0 12px 32px rgba(13, 148, 136, 0.14);
  transform: translateY(-4px);
}

.flow-item:focus-visible {
  border-color: #0d9488;
  box-shadow: 0 0 0 4px rgba(13, 148, 136, 0.2);
}

.flow-icon {
  width: 50px;
  height: 50px;
  border-radius: 14px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  box-shadow: 0 4px 12px rgba(0,0,0,0.06);
}

.flow-icon svg {
  width: 24px;
  height: 24px;
}

.flow-icon.properties {
  background: linear-gradient(145deg, #e0f2fe, #bae6fd);
  color: #0369a1;
}

.flow-icon.bills {
  background: linear-gradient(145deg, #dcfce7, #bbf7d0);
  color: #15803d;
}

.flow-icon.more {
  background: linear-gradient(145deg, #fef3c7, #fde68a);
  color: #92400e;
}

.flow-text {
  flex: 1;
  display: grid;
  gap: 5px;
}

.flow-text strong {
  font-size: 16px;
  color: #1a2b3d;
  font-weight: 600;
}

.flow-text span {
  color: #64748b;
  font-size: 13px;
  line-height: 1.5;
}

.flow-arrow {
  width: 32px;
  height: 32px;
  border-radius: 10px;
  background: #ffffff;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #94a3b8;
  transition: all 0.3s ease;
  box-shadow: 0 2px 8px rgba(0,0,0,0.06);
}

.flow-arrow svg {
  width: 18px;
  height: 18px;
}

.flow-item:hover .flow-arrow {
  color: #0d9488;
  transform: translateX(5px);
  box-shadow: 0 4px 12px rgba(13, 148, 136, 0.15);
}

/* Resume Card */
.resume {
  border-style: dashed;
  border-color: #c8d8e4;
  background: linear-gradient(145deg, #f8fafc, #f1f5f9);
}

.resume-header {
  display: flex;
  align-items: center;
  gap: 14px;
  margin-bottom: 10px;
}

.resume-icon {
  width: 40px;
  height: 40px;
  border-radius: 12px;
  background: linear-gradient(135deg, #dcfce7, #bbf7d0);
  display: flex;
  align-items: center;
  justify-content: center;
  color: #15803d;
  box-shadow: 0 4px 12px rgba(21, 128, 61, 0.15);
}

.resume-icon svg {
  width: 20px;
  height: 20px;
}

.resume-header h3 {
  font-size: 15px;
  margin-bottom: 3px;
}

.resume-header p {
  font-size: 14px;
  color: #0d9488;
  font-weight: 500;
}

.resume small {
  display: block;
  margin-top: 8px;
  color: #64748b;
  font-size: 12px;
}

/* Empty State */
.empty-state {
  grid-column: span 2;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  padding: 48px 28px;
  background: linear-gradient(145deg, #f0fdfb, #ecfeff);
  border: 2px dashed #99f6e4;
}

.empty-illustration {
  width: 140px;
  height: 110px;
  margin-bottom: 20px;
  color: #0d9488;
  opacity: 0.85;
}

.empty-state h3 {
  font-size: 20px;
  margin-bottom: 10px;
}

.empty-state p {
  color: #64748b;
  font-size: 14px;
  margin-bottom: 24px;
  max-width: 300px;
}

.empty-state button {
  min-width: 200px;
}

@media (max-width: 900px) {
  .dashboard {
    grid-template-columns: 1fr;
  }

  .stage,
  .brand-header,
  .empty-state {
    grid-column: span 1;
  }

  .brand-header {
    flex-wrap: wrap;
  }

  .brand-decoration {
    display: none;
  }
}

/* ===== Toast Notification ===== */
.forma-toast {
  position: fixed;
  top: 80px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 9999;
  padding: 12px 24px;
  border-radius: 999px;
  font-size: 14px;
  font-weight: 600;
  animation: forma-toast-in 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.2);
  text-align: center;
  max-width: 90vw;
}

.toast-success {
  background: linear-gradient(145deg, #2e8bc0 0%, #1a5f7a 100%);
  color: #fff;
  border: 1px solid rgba(46, 139, 192, 0.4);
}

@keyframes forma-toast-in {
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
