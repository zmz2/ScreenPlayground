<template>
  <div class="security-page">
    <div class="page-title">Security Center</div>

    <v-card class="mb-4">
      <v-card-text>
        <div class="section-title">Account Status</div>
        <v-alert class="mb-2" :type="store.frozen ? 'error' : 'success'" variant="tonal">
          {{ store.frozen ? 'Account Frozen ' : 'Account Normal' }}
        </v-alert>
        <v-btn block :color="store.frozen ? 'success' : 'error'" variant="tonal" @click="store.toggleFreeze()">
          {{ store.frozen ? 'Unfreeze Account ' : 'Freeze Account' }}
        </v-btn>
      </v-card-text>
    </v-card>

    <v-card class="mb-4">
      <v-card-text>
        <div class="section-title">Transfer Limit</div>
        <v-text-field
          v-model.number="singleLimit"
          density="comfortable"
          label="Single Limit (CNY)"
          type="number"
          variant="outlined"
        />
        <v-text-field
          v-model.number="dailyLimit"
          density="comfortable"
          label="Daily Cumulative Limit (CNY)"
          type="number"
          variant="outlined"
        />
        <div class="limit-info">Today Used: {{ formatMoney(store.transferLimit.usedToday) }} / {{ formatMoney(store.transferLimit.daily) }}</div>
        <v-btn block color="primary" variant="tonal" @click="store.setTransferLimit(singleLimit, dailyLimit)">Save Limits</v-btn>
      </v-card-text>
    </v-card>

    <v-card>
      <v-card-text>
        <div class="section-title">Device Management</div>
        <div v-for="d in devices" :key="d.name" class="device-item">
          <v-icon class="mr-2" icon="mdi-cellphone" size="small" />
          <div class="device-info">
            <div class="device-name">{{ d.name }}</div>
            <div class="device-time">{{ d.time }}</div>
          </div>
          <v-chip :color="d.current ? 'success' : 'grey'" size="small">{{ d.current ? 'Current' : '' }}</v-chip>
        </div>
      </v-card-text>
    </v-card>

    <v-snackbar v-model="store.toast.show" :color="store.toast.type === 'error' ? 'error' : 'success'" timeout="2500" top>{{ store.toast.message }}</v-snackbar>
    <BottomNav />
  </div>
</template>
<script setup>
  import { ref } from 'vue'
  import BottomNav from '@/apps/online-banking/components/BottomNav.vue'
  import { useBankingStore } from '@/apps/online-banking/stores/banking'
  const store = useBankingStore()
  const singleLimit = ref(store.transferLimit.single)
  const dailyLimit = ref(store.transferLimit.daily)
  const devices = ref([
    { name: 'iPhone 15 Pro', time: '2024-01-15 10:30', current: true },
    { name: 'MacBook Pro', time: '2024-01-10 08:15', current: false },
  ])
  function formatMoney (n) {
    return Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  }
</script>
<style scoped>
.security-page { padding: 16px 16px 80px; max-width: 600px; margin: 0 auto; }
.page-title { font-size: 20px; font-weight: 700; margin-bottom: 16px; }
.section-title { font-weight: 600; margin-bottom: 8px; }
.limit-info { font-size: 12px; color: #666; margin-bottom: 8px; }
.device-item { display: flex; align-items: center; padding: 12px 0; border-bottom: 1px solid #f0f0f0; }
.device-item:last-child { border-bottom: none; }
.device-info { flex: 1; }
.device-name { font-weight: 600; font-size: 14px; }
.device-time { font-size: 12px; color: #999; }
</style>
