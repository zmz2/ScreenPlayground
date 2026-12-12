<template>
  <div class="profile-page">
    <div class="page-title">Account Center</div>
    <div class="profile-header">
      <v-avatar :color="store.levelColor" size="64">
        <span class="text-h4 text-white">{{ store.user.name[0] }}</span>
      </v-avatar>
      <div class="profile-info">
        <div class="name">{{ store.user.name }}</div>
        <v-chip :color="store.levelColor" size="small">{{ store.membershipLabel }}</v-chip>
        <div class="points-badge mt-1"><v-icon color="warning" icon="mdi-star" size="small" />{{ store.user.points }} Points</div>
      </div>
    </div>
    <v-card class="info-card">
      <v-list>
        <v-list-item prepend-icon="mdi-phone"><v-list-item-title>Phone Number</v-list-item-title><v-list-item-subtitle>{{ store.user.phone }}</v-list-item-subtitle></v-list-item>
        <v-divider />
        <v-list-item prepend-icon="mdi-email"><v-list-item-title>Email</v-list-item-title><v-list-item-subtitle>{{ store.user.email }}</v-list-item-subtitle></v-list-item>
        <v-divider />
        <v-list-item prepend-icon="mdi-wallet"><v-list-item-title>Checking Balance</v-list-item-title><v-list-item-subtitle>{{ formatMoney(store.deposit.balance) }}</v-list-item-subtitle></v-list-item>
        <v-divider />
        <v-list-item prepend-icon="mdi-lock"><v-list-item-title>Account Status</v-list-item-title><v-list-item-subtitle>{{ store.frozen ? 'Frozen ' : 'Normal' }}</v-list-item-subtitle></v-list-item>
        <v-divider />
        <v-list-item prepend-icon="mdi-cash-multiple"><v-list-item-title>Points</v-list-item-title><v-list-item-subtitle>{{ store.user.points }}</v-list-item-subtitle></v-list-item>
      </v-list>
    </v-card>

    <div class="section mt-4">
      <v-btn
        block
        class="mb-2"
        color="primary"
        size="large"
        variant="tonal"
        @click="$router.push('/apps/online-banking/points')"
      >
        <v-icon start>mdi-gift</v-icon>Rewards Mall
      </v-btn>
      <v-btn
        block
        color="info"
        size="large"
        variant="tonal"
        @click="$router.push('/apps/online-banking/security')"
      >
        <v-icon start>mdi-shield-check</v-icon>Security Center
      </v-btn>
    </div>
    <v-snackbar v-model="store.toast.show" color="success" timeout="2500" top>{{ store.toast.message }}</v-snackbar>
    <BottomNav />
  </div>
</template>
<script setup>
  import BottomNav from '@/apps/online-banking/components/BottomNav.vue'
  import { useBankingStore } from '@/apps/online-banking/stores/banking'
  const store = useBankingStore()
  function formatMoney (n) {
    return Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  }
</script>
<style scoped>
.profile-page { padding: 16px 16px 80px; max-width: 600px; margin: 0 auto; }
.page-title { font-size: 20px; font-weight: 700; margin-bottom: 16px; }
.profile-header { display: flex; align-items: center; gap: 16px; padding: 20px; background: #fff; border-radius: 12px; margin-bottom: 16px; }
.profile-info .name { font-size: 18px; font-weight: 700; }
.points-badge { font-size: 12px; display: flex; align-items: center; gap: 4px; }
.info-card { border-radius: 12px; margin-bottom: 16px; }
.section { margin-bottom: 12px; }
</style>
