<template>
  <section class="tickets-page" data-testid="tickets-root">
    <header class="page-header">
      <div>
        <p class="eyebrow">After-Sales Support</p>
        <h1>After-Sales Tickets</h1>
        <p class="subtitle">Handle buyer after-sales issue tickets, track resolution progress</p>
      </div>
      <div class="header-stats">
        <span class="stat-badge pending">{{ ticketSummary.pending }} Pending</span>
        <span class="stat-badge processing">{{ ticketSummary.processing }} Processing</span>
      </div>
    </header>

    <section class="filter-bar">
      <div class="filter-group">
        <label>Type</label>
        <div class="filter-chips">
          <button
            v-for="opt in typeOptions"
            :key="opt.value"
            class="filter-chip"
            :class="{ active: typeFilter === opt.value }"
            @click="typeFilter = opt.value"
          >{{ opt.label }}</button>
        </div>
      </div>
      <div class="filter-group">
        <label>Status</label>
        <div class="filter-chips">
          <button
            v-for="opt in statusOptions"
            :key="opt.value"
            class="filter-chip"
            :class="{ active: statusFilter === opt.value }"
            @click="statusFilter = opt.value"
          >{{ opt.label }}</button>
        </div>
      </div>
    </section>

    <section class="tickets-panel panel">
      <div v-if="tickets.length > 0" class="ticket-list">
        <article
          v-for="ticket in tickets"
          :key="ticket.ticketId"
          class="ticket-card"
          @click="goToDetail(ticket.ticketId)"
        >
          <div class="ticket-head">
            <span class="priority-badge" :class="`priority-${ticket.priority}`">{{ ticket.priorityLabel }} Priority</span>
            <span class="type-badge">{{ ticket.type }}</span>
            <span class="status-pill-ticket" :class="`ticket-status-${ticket.status}`">{{ ticket.status }}</span>
          </div>
          <div class="ticket-body">
            <h3 class="ticket-title">{{ ticket.title }}</h3>
            <p class="ticket-desc">{{ ticket.description }}</p>
            <div class="ticket-footer">
              <span class="ticket-buyer">{{ ticket.buyerName }}</span>
              <span class="ticket-time">{{ ticket.updatedAt }}</span>
            </div>
          </div>
          <div class="ticket-arrow">&#8250;</div>
        </article>
      </div>
      <div v-else class="empty-box">
        No tickets yet.
      </div>
    </section>
  </section>
</template>

<script setup>
  import { onMounted, ref } from 'vue'
  import { useRouter } from 'vue-router'
  import { fetchTicketList, ticketsMeta } from '@/apps/returns-center/services/mockApi'

  const router = useRouter()
  const tickets = ref([])
  const ticketSummary = ref({ pending: 0, processing: 0 })
  const typeFilter = ref('all')
  const statusFilter = ref('all')

  const typeOptions = [
    { label: 'All', value: 'all' },
    ...ticketsMeta.ticketTypes.map(t => ({ label: t, value: t })),
  ]

  const statusOptions = [
    { label: 'All', value: 'all' },
    ...ticketsMeta.ticketStatusFlow.map(s => ({ label: s, value: s })),
  ]

  async function loadData () {
    const result = await fetchTicketList({
      typeFilter: typeFilter.value,
      statusFilter: statusFilter.value,
    })
    tickets.value = result
    const summary = {
      pending: result.filter(t => t.status === 'Pending').length,
      processing: result.filter(t => t.status === 'Processing').length,
    }
    ticketSummary.value = summary
  }

  function goToDetail (id) {
    router.push(`/apps/returns-center/tickets/${id}`)
  }

  onMounted(loadData)
</script>

<style scoped>
.tickets-page {
  min-height: 100vh;
  padding: 24px;
  background: linear-gradient(180deg, #f8fafc 0%, #edf3f8 100%);
  color: #17324b;
}

.page-header {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  align-items: flex-start;
  padding: 20px;
  border: 1px solid rgba(23, 50, 75, 0.12);
  border-radius: 20px;
  background: rgba(255, 255, 255, 0.92);
  box-shadow: 0 16px 36px rgba(23, 50, 75, 0.07);
}

.page-header h1 {
  margin: 8px 0 0;
}

.subtitle {
  margin: 10px 0 0;
  color: #5f7488;
}

.header-stats {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.stat-badge {
  padding: 6px 12px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 600;
}

.stat-badge.pending {
  background: rgba(206, 74, 89, 0.1);
  color: #ce4a59;
}

.stat-badge.processing {
  background: rgba(42, 111, 210, 0.1);
  color: #2a6fd2;
}

.filter-bar {
  margin-top: 14px;
  display: flex;
  gap: 20px;
  align-items: flex-start;
  flex-wrap: wrap;
}

.filter-group label {
  display: block;
  font-size: 12px;
  font-weight: 600;
  color: #6b8092;
  margin-bottom: 6px;
}

.filter-chips {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
}

.filter-chip {
  padding: 6px 14px;
  border-radius: 999px;
  border: 1px solid rgba(23, 50, 75, 0.14);
  background: rgba(255, 255, 255, 0.8);
  font-size: 13px;
  cursor: pointer;
  transition: all 0.15s;
  color: #17324b;
}

.filter-chip.active {
  background: #2a6fd2;
  color: #fff;
  border-color: #2a6fd2;
}

.panel {
  padding: 16px;
  border: 1px solid rgba(23, 50, 75, 0.12);
  border-radius: 20px;
  background: rgba(255, 255, 255, 0.92);
  box-shadow: 0 16px 36px rgba(23, 50, 75, 0.07);
  margin-top: 14px;
}

.ticket-list {
  display: grid;
  gap: 10px;
}

.ticket-card {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 14px;
  border-radius: 14px;
  border: 1px solid rgba(23, 50, 75, 0.1);
  background: rgba(255, 255, 255, 0.8);
  cursor: pointer;
  transition: all 0.15s;
}

.ticket-card:hover {
  background: rgba(42, 111, 210, 0.04);
  border-color: rgba(42, 111, 210, 0.2);
}

.ticket-head {
  display: flex;
  gap: 6px;
  align-items: center;
  flex-wrap: wrap;
  flex-shrink: 0;
  min-width: 200px;
}

.priority-badge {
  padding: 2px 8px;
  border-radius: 6px;
  font-size: 11px;
  font-weight: 700;
}

.priority-high {
  background: rgba(206, 74, 89, 0.15);
  color: #ce4a59;
}

.priority-medium {
  background: rgba(255, 152, 0, 0.15);
  color: #f57c00;
}

.priority-low {
  background: rgba(76, 175, 80, 0.12);
  color: #388e3c;
}

.type-badge {
  padding: 2px 8px;
  border-radius: 6px;
  font-size: 11px;
  background: rgba(111, 66, 193, 0.1);
  color: #6f42c1;
  font-weight: 600;
}

.status-pill-ticket {
  padding: 2px 8px;
  border-radius: 6px;
  font-size: 11px;
  font-weight: 600;
}

.ticket-status-Pending {
  background: rgba(206, 74, 89, 0.1);
  color: #ce4a59;
}

.ticket-status-InProgress {
  background: rgba(42, 111, 210, 0.1);
  color: #2a6fd2;
}

.ticket-status-Resolved {
  background: rgba(76, 175, 80, 0.12);
  color: #388e3c;
}

.ticket-status-Closed {
  background: rgba(107, 128, 146, 0.1);
  color: #6b8092;
}

.ticket-body {
  flex: 1;
  min-width: 0;
}

.ticket-title {
  margin: 0;
  font-size: 14px;
  font-weight: 700;
  color: #17324b;
}

.ticket-desc {
  margin: 4px 0 0;
  color: #587086;
  font-size: 13px;
  line-height: 1.4;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.ticket-footer {
  margin-top: 8px;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.ticket-buyer {
  font-size: 12px;
  color: #6b8092;
  font-weight: 600;
}

.ticket-time {
  font-size: 11px;
  color: #6b8092;
}

.ticket-arrow {
  font-size: 20px;
  color: #6b8092;
  flex-shrink: 0;
  line-height: 1;
}

.empty-box {
  padding: 30px;
  text-align: center;
  color: #6b8092;
  font-size: 14px;
}

@media (max-width: 760px) {
  .tickets-page {
    padding: 16px;
  }

  .page-header {
    flex-direction: column;
  }

  .ticket-head {
    min-width: auto;
  }
}
</style>
