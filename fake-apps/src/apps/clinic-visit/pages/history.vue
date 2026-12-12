<template>
  <v-container class="clinic-history" data-testid="clinic-history-page" fluid>
    <section class="page-top">
      <div class="page-title-group">
        <button class="back-btn" title="Back to Home" @click="router.push('/apps/clinic-visit')">
          <svg fill="currentColor" height="20" viewBox="0 0 24 24" width="20">
            <path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z" />
          </svg>
        </button>
        <div>
          <h1>History</h1>
          <p>View all historical booking and visit records for tracking and continued operations.</p>
        </div>
      </div>
      <div class="top-actions">
        <v-btn color="secondary" size="small" variant="tonal" @click="router.push('/apps/clinic-visit/manage')">
          Back to Booking Management
        </v-btn>
      </div>
    </section>

    <section class="summary-row">
      <article class="summary-card">
        <span>Record Count</span>
        <strong>{{ historyEntries.length }}</strong>
      </article>
      <article class="summary-card">
        <span>Last Viewed</span>
        <strong>{{ store.lastActionText || 'None' }}</strong>
      </article>
      <article class="summary-card">
        <span>Last Opened</span>
        <strong>{{ historyEntries[0]?.label || 'None' }}</strong>
      </article>
    </section>

    <section class="history-list">
      <article
        v-for="entry in historyEntries"
        :key="entry.id"
        class="history-card"
        :data-testid="`clinic-history-card-${entry.id}`"
      >
        <div class="card-copy">
          <div>
            <h2>{{ entry.label }}</h2>
            <p>{{ entry.summary?.doctorName || 'No Doctor Selected' }} · {{ entry.summary?.slotLabel || 'No Time Selected' }}</p>
          </div>
          <small>{{ entry.createdAt }}</small>
        </div>
        <div class="card-meta">
          <span>Symptom: {{ entry.summary?.symptom || 'Not Provided' }}</span>
          <span>Status: {{ entry.summary?.bookingStatus || 'pending' }}</span>
          <span>Comparison count: {{ entry.summary?.compareCount || 0 }}</span>
        </div>
        <v-btn color="primary" size="small" @click="restoreEntry(entry.id)">
          View This Arrangement
        </v-btn>
      </article>

      <article v-if="historyEntries.length === 0" class="empty-box">
        <h2>No records yet</h2>
        <p>Complete a booking or reschedule, and your recent arrangements will appear here.</p>
      </article>
    </section>
  </v-container>
</template>

<script setup>
  import { computed } from 'vue'
  import { useRouter } from 'vue-router'
  import { useClinicVisitStore } from '@/apps/clinic-visit/stores/clinicVisit'

  const router = useRouter()
  const store = useClinicVisitStore()
  const historyEntries = computed(() => store.actionHistory || [])

  function restoreEntry (snapshotId = '') {
    const route = store.restoreAction(snapshotId)
    router.push(route || '/apps/clinic-visit')
  }
</script>

<style scoped>
.clinic-history {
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

.summary-row {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
}

.summary-card {
  border-radius: 12px;
  padding: 14px;
  background: #ffffff;
  border: 1px solid #e2e8f0;
}

.summary-card span {
  color: #0891b2;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}

.summary-card strong {
  display: block;
  margin-top: 6px;
  color: #1e293b;
  font-size: 0.95rem;
  font-weight: 700;
}

.history-list {
  margin-top: 14px;
  display: grid;
  gap: 12px;
}

.history-card,
.empty-box {
  border-radius: 12px;
  padding: 16px;
  background: #ffffff;
  border: 1px solid #e2e8f0;
}

.card-copy {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}

.card-copy h2,
.empty-box h2 {
  margin: 0;
  font-size: 1rem;
  color: #1e293b;
  font-weight: 700;
}

.card-copy p,
.empty-box p {
  margin: 4px 0 0;
  color: #64748b;
  font-size: 0.88rem;
}

.card-meta {
  margin: 10px 0;
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
  color: #0891b2;
  font-size: 13px;
  font-weight: 600;
}

.history-card :deep(.v-btn) {
  min-height: 36px;
  border-radius: 8px;
  font-weight: 600;
}

@media (max-width: 960px) {
  .clinic-history {
    padding: 14px;
  }

  .summary-row {
    grid-template-columns: 1fr;
  }
}
</style>
