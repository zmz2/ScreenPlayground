<template>
  <section class="breach-monitor-page">
    <header class="page-header">
      <button class="back-btn" type="button" @click="router.back()">
        <svg
          fill="none"
          height="20"
          stroke="currentColor"
          stroke-width="2"
          viewBox="0 0 24 24"
          width="20"
        ><path d="M19 12H5M12 19l-7-7 7-7" /></svg>
      </button>
      <h1>Breach Monitor</h1>
    </header>

    <section v-if="breachedAccounts.length > 0" class="alert-banner">
      <span class="alert-icon">⚠️</span>
      <div>
        <strong>{{ breachedAccounts.length }} accounts may have been compromised</strong>
        <p>Recommend changing passwords for these accounts immediately</p>
      </div>
    </section>

    <section class="monitor-cards">
      <article v-for="b in breachedAccounts" :key="b.id" class="breach-card">
        <div class="breach-header">
          <strong>{{ b.account }}</strong>
          <span class="breach-date">{{ b.date }}</span>
        </div>
        <p class="breach-source">Leak source: {{ b.source }}</p>
        <div class="breach-data">
          <span v-for="d in b.dataLeaked" :key="d" class="data-tag">{{ d }}</span>
        </div>
        <button class="action-btn" type="button" @click="markResolved(b.id)">Mark Resolved</button>
      </article>
    </section>

    <section class="safe-section">
      <h3>Secure Accounts</h3>
      <p class="safe-count">✅ {{ safeCount }} accounts no breach found</p>
    </section>
  </section>
</template>

<script setup>
  const router = useRouter()

  const breachedAccounts = ref([
    { id: 1, account: 'lane.cipher@icloud.com', date: '2026-01-15', source: 'A social platform', dataLeaked: ['Email', 'Password', 'Phone'], resolved: false },
    { id: 2, account: 'lane.travel@email.com', date: '2025-11-20', source: 'A travel website', dataLeaked: ['Email', 'Name'], resolved: false },
  ])

  const safeCount = computed(() => 12 - breachedAccounts.value.length)

  function markResolved (id) {
    breachedAccounts.value = breachedAccounts.value.filter(b => b.id !== id)
  }
</script>

<style scoped>
.breach-monitor-page { min-height: calc(100vh - 24px); padding: 18px; padding-bottom: 80px; background: linear-gradient(180deg, #070d1a, #0c1526 48%, #e2e8ee 48%, #edf1f5 100%); color: #e4ecf7; }
.page-header { display: flex; align-items: center; gap: 12px; margin-bottom: 20px; }
.back-btn { background: none; border: none; cursor: pointer; color: #c9973a; }
.page-header h1 { margin: 0; font-size: 20px; }

.alert-banner { display: flex; align-items: center; gap: 12px; background: rgba(212,80,80,0.15); border: 1px solid rgba(212,80,80,0.3); border-radius: 14px; padding: 16px; margin-bottom: 16px; }
.alert-icon { font-size: 28px; }
.alert-banner strong { font-size: 15px; color: #ffb3b3; }
.alert-banner p { margin: 4px 0 0; font-size: 12px; color: #7a90a8; }

.monitor-cards { display: grid; gap: 12px; margin-bottom: 16px; }
.breach-card { background: rgba(10,18,32,0.9); border-radius: 14px; padding: 16px; border: 1px solid rgba(212,80,80,0.2); }
.breach-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; }
.breach-date { color: #7a90a8; font-size: 12px; }
.breach-source { margin: 0 0 10px; font-size: 13px; color: #7a90a8; }
.breach-data { display: flex; gap: 6px; flex-wrap: wrap; margin-bottom: 12px; }
.data-tag { background: rgba(212,80,80,0.12); color: #ffb3b3; padding: 3px 8px; border-radius: 6px; font-size: 11px; }
.action-btn { background: rgba(201,151,58,0.15); border: 1px solid rgba(201,151,58,0.25); color: #e8b95c; border-radius: 10px; padding: 8px 14px; cursor: pointer; font-size: 12px; }

.safe-section { background: rgba(26,171,110,0.08); border: 1px solid rgba(26,171,110,0.2); border-radius: 14px; padding: 16px; }
.safe-section h3 { margin: 0 0 8px; }
.safe-count { margin: 0; font-size: 14px; }
</style>
