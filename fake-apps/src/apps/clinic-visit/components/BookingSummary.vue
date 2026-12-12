<template>
  <div class="booking-summary">
    <div class="summary-header">
      <svg fill="currentColor" height="16" viewBox="0 0 24 24" width="16">
        <path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-5 14H7v-2h7v2zm3-4H7v-2h10v2zm0-4H7V7h10v2z" />
      </svg>
      <span>Booking Summary</span>
    </div>
    <div class="summary-row">
      <span class="summary-label">Doctor</span>
      <span class="summary-value">{{ doctor?.name || 'Not Selected' }}</span>
    </div>
    <div class="summary-row">
      <span class="summary-label">Specialty</span>
      <span class="summary-value">{{ doctor?.specialty || '-' }}</span>
    </div>
    <div class="summary-row">
      <span class="summary-label">Time</span>
      <span class="summary-value">{{ slot?.datetime || '-' }}</span>
    </div>
    <div class="summary-row">
      <span class="summary-label">Mode</span>
      <span class="summary-value">{{ slot?.mode || '-' }}</span>
    </div>
    <div class="summary-row summary-fee">
      <span class="summary-label">Fee</span>
      <span class="summary-value">¥{{ doctor?.fee || '-' }}</span>
    </div>
  </div>
</template>

<script setup>
  defineProps({
    doctor: Object,
    slot: Object,
  })
</script>

<style scoped>
.booking-summary {
  padding: 16px;
  border-radius: 14px;
  background: linear-gradient(160deg, #f7faf9 0%, #f0f5f7 100%);
  border: 1px solid rgba(45, 107, 114, 0.1);
  box-shadow: 0 2px 8px rgba(45, 107, 114, 0.06);
}

.summary-header {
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

.summary-header svg {
  color: #2d6b72;
}

.summary-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 6px 0;
  font-size: 0.88rem;
}

.summary-label {
  color: #5a6d70;
}

.summary-value {
  color: #1a3d42;
  font-weight: 600;
}

.summary-fee {
  margin-top: 6px;
  padding-top: 10px;
  border-top: 1px solid rgba(45, 107, 114, 0.1);
}

.summary-fee .summary-value {
  font-size: 1.1rem;
  color: #2d6b72;
  font-weight: 700;
}
</style>
