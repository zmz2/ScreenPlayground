<template>
  <section class="policy-log-table">
    <header class="table-header-bar">
      <h3>Policy Execution Log</h3>
      <div class="header-actions">
        <select v-model="filterPolicy" class="filter-select">
          <option value="">All Policies</option>
          <option v-for="policy in policies" :key="policy.policyId" :value="policy.policyId">
            {{ policy.name }}
          </option>
        </select>
        <button class="refresh-btn" @click="loadLogs">Refresh</button>
      </div>
    </header>

    <div v-if="loading" class="loading-box">Loading...</div>

    <table v-else class="log-table">
      <thead>
        <tr>
          <th>Trigger Time</th>
          <th>Return ID</th>
          <th>Buyer</th>
          <th>Matched Policy</th>
          <th>Action</th>
          <th>Amount</th>
          <th>Status</th>
          <th>Operation</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="log in logs" :key="log.logId" :class="{ undone: log.undone }">
          <td>{{ log.triggeredAt }}</td>
          <td>{{ log.applyId }}</td>
          <td>{{ log.buyerName }}</td>
          <td>{{ log.policyName }}</td>
          <td>
            <span class="action-badge" :class="`action-${log.action}`">
              {{ log.actionLabel }}
            </span>
          </td>
          <td>¥{{ log.amount }}</td>
          <td>
            <span v-if="log.undone" class="status-undone">Revoked</span>
            <span v-else class="status-active">Executed</span>
          </td>
          <td>
            <button
              v-if="!log.undone"
              class="undo-btn"
              @click="$emit('undo', log.logId)"
            >Undo</button>
          </td>
        </tr>
      </tbody>
    </table>

    <div v-if="logs.length === 0 && !loading" class="empty-box">
      No policy execution logs yet.
    </div>
  </section>
</template>

<script setup>
  import { onMounted, ref, watch } from 'vue'
  import { fetchPolicyLogs } from '@/apps/returns-center/services/mockApi'

  const props = defineProps({
    policies: { type: Array, default: () => [] },
  })

  const emit = defineEmits(['undo'])

  const logs = ref([])
  const loading = ref(false)
  const filterPolicy = ref('')

  onMounted(async () => {
    await loadLogs()
  })

  watch(filterPolicy, async () => {
    await loadLogs()
  })

  async function loadLogs () {
    loading.value = true
    try {
      logs.value = await fetchPolicyLogs(filterPolicy.value || undefined)
    } catch (error) {
      console.error('Failed to load policy logs:', error)
    } finally {
      loading.value = false
    }
  }
</script>

<style scoped>
.policy-log-table {
  margin-top: 20px;
  padding: 20px;
  border-radius: 20px;
  background: rgba(255, 255, 255, 0.92);
  border: 1px solid rgba(23, 50, 75, 0.12);
  box-shadow: 0 16px 36px rgba(23, 50, 75, 0.07);
}

.table-header-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}

.table-header-bar h3 {
  margin: 0;
  font-size: 16px;
}

.header-actions {
  display: flex;
  gap: 10px;
  align-items: center;
}

.filter-select {
  padding: 8px 12px;
  border-radius: 10px;
  border: 1px solid rgba(23, 50, 75, 0.16);
  font-size: 13px;
  background: #fff;
}

.refresh-btn {
  padding: 8px 16px;
  border-radius: 10px;
  border: 1px solid rgba(23, 50, 75, 0.16);
  background: #fff;
  color: #17324b;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
}

.loading-box {
  text-align: center;
  padding: 40px;
  color: #5f7488;
}

.log-table {
  width: 100%;
  border-collapse: collapse;
}

.log-table thead {
  background: rgba(23, 50, 75, 0.04);
}

.log-table th {
  padding: 12px 16px;
  text-align: left;
  font-size: 12px;
  font-weight: 600;
  color: #6b8092;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.log-table td {
  padding: 12px 16px;
  font-size: 13px;
  border-top: 1px solid rgba(23, 50, 75, 0.08);
}

.log-table tr.undone {
  opacity: 0.5;
}

.action-badge {
  padding: 3px 8px;
  border-radius: 6px;
  font-size: 11px;
  font-weight: 600;
}

.action-auto_approve {
  background: rgba(76, 175, 80, 0.12);
  color: #388e3c;
}

.action-auto_reject {
  background: rgba(206, 74, 89, 0.12);
  color: #ce4a59;
}

.status-active {
  color: #388e3c;
  font-weight: 600;
}

.status-undone {
  color: #ce4a59;
  font-weight: 600;
}

.undo-btn {
  padding: 4px 10px;
  border-radius: 6px;
  border: 1px solid rgba(206, 74, 89, 0.3);
  background: rgba(206, 74, 89, 0.08);
  color: #ce4a59;
  font-size: 11px;
  cursor: pointer;
}

.empty-box {
  text-align: center;
  padding: 40px;
  color: #5f7488;
}

@media (max-width: 1024px) {
  .log-table {
    font-size: 12px;
  }
  .log-table th,
  .log-table td {
    padding: 8px 10px;
  }
}
</style>
