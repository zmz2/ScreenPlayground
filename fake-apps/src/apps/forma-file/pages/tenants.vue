<template>
  <section class="forma-page">
    <header class="page-header"><h1>Tenant Management</h1><p>Manage tenant information, contracts and bills</p></header>
    <div class="stats-row">
      <div class="stat-card"><span class="stat-num">{{ totalTenants }}</span><span class="stat-label">Total Tenants</span></div>
      <div class="stat-card stat-active"><span class="stat-num">{{ activeTenants }}</span><span class="stat-label">Rented</span></div>
      <div class="stat-card stat-overdue"><span class="stat-num">{{ overdueCount }}</span><span class="stat-label">Overdue</span></div>
    </div>
    <div class="tenant-list">
      <article v-for="t in tenants" :key="t.id" class="tenant-card" :class="{ overdue: t.overdue }">
        <div class="tenant-avatar">{{ t.name[0] }}</div>
        <div class="tenant-info">
          <strong>{{ t.name }}</strong>
          <p class="tenant-meta">📍 {{ t.unit }} · 📅 Expires {{ t.endDate }}</p>
          <p class="tenant-rent">Monthly Rent ¥{{ t.rent }}</p>
        </div>
        <span class="tenant-status" :class="t.status">{{ t.statusLabel }}</span>
      </article>
    </div>
  </section>
</template>

<script setup>
  const tenants = ref([
    { id: 1, name: 'Zhang Wei', unit: 'Building A-1201', endDate: '2027-03-15', rent: '3800', status: 'active', statusLabel: 'Rented', overdue: false },
    { id: 2, name: 'Li Na', unit: 'Building A-1503', endDate: '2026-12-01', rent: '4200', status: 'active', statusLabel: 'Rented', overdue: true },
    { id: 3, name: 'Wang Fang', unit: 'Building B-0802', endDate: '2027-01-20', rent: '3500', status: 'active', statusLabel: 'Rented', overdue: false },
    { id: 4, name: 'Liu Qiang', unit: 'Building B-1105', endDate: '2026-05-01', rent: '3200', status: 'expiring', statusLabel: 'Expiring Soon', overdue: false },
    { id: 5, name: 'Chen Jing', unit: 'Building C-0603', endDate: '2026-03-01', rent: '2800', status: 'expired', statusLabel: 'Checked Out', overdue: false },
  ])
  const totalTenants = computed(() => tenants.value.length)
  const activeTenants = computed(() => tenants.value.filter(t => t.status === 'active').length)
  const overdueCount = computed(() => tenants.value.filter(t => t.overdue).length)
</script>

<style scoped>
.forma-page { --bg: #f8f9fa; --card: #fff; --accent: #495057; --green: #28a745; --red: #dc3545; --text: #212529; --text2: #6c757d; min-height: calc(100vh - 24px); padding: 16px 16px 100px; color: var(--text); background: var(--bg); }
.page-header { margin-bottom: 18px; }
.page-header h1 { margin: 0 0 4px; font-size: 20px; font-weight: 700; }
.page-header p { margin: 0; font-size: 13px; color: var(--text2); }
.stats-row { display: grid; grid-template-columns: repeat(3,1fr); gap: 10px; margin-bottom: 14px; }
.stat-card { border-radius: 12px; padding: 14px; text-align: center; background: var(--card); border: 1px solid #dee2e6; }
.stat-num { display: block; font-size: 24px; font-weight: 800; color: var(--accent); }
.stat-active .stat-num { color: var(--green); }
.stat-overdue { border-color: rgba(220,53,69,0.3); }
.stat-overdue .stat-num { color: var(--red); }
.stat-label { font-size: 11px; color: var(--text2); }
.tenant-list { display: grid; gap: 10px; }
.tenant-card { display: flex; gap: 12px; align-items: center; padding: 14px; border-radius: 12px; background: var(--card); border: 1px solid #dee2e6; }
.tenant-card.overdue { border-color: rgba(220,53,69,0.3); background: rgba(220,53,69,0.03); }
.tenant-avatar { width: 44px; height: 44px; border-radius: 50%; background: var(--accent); color: #fff; display: flex; align-items: center; justify-content: center; font-size: 18px; font-weight: 700; }
.tenant-info { flex: 1; }
.tenant-info strong { display: block; font-size: 15px; }
.tenant-meta { margin: 4px 0 0; font-size: 12px; color: var(--text2); }
.tenant-rent { margin: 4px 0 0; font-size: 14px; font-weight: 600; color: var(--accent); }
.tenant-status { padding: 4px 10px; border-radius: 6px; font-size: 11px; font-weight: 600; }
.tenant-status.active { background: rgba(40,167,69,0.1); color: var(--green); }
.tenant-status.expiring { background: rgba(255,193,7,0.15); color: #856404; }
.tenant-status.expired { background: rgba(108,117,125,0.1); color: var(--text2); }
</style>
