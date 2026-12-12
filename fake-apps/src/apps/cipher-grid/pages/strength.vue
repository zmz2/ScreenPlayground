<template>
  <section class="strength-page">
    <header class="page-header">
      <h1>Password Strength Detection</h1>
      <p>Check password strength for all credentials</p>
    </header>

    <div class="stats-row">
      <div class="stat-card stat-strong">
        <span class="stat-num">{{ strongCount }}</span>
        <span class="stat-label">Strong</span>
      </div>
      <div class="stat-card stat-medium">
        <span class="stat-num">{{ mediumCount }}</span>
        <span class="stat-label">Medium</span>
      </div>
      <div class="stat-card stat-weak">
        <span class="stat-num">{{ weakCount }}</span>
        <span class="stat-label">Weak</span>
      </div>
    </div>

    <div class="filter-bar">
      <button
        v-for="f in filters"
        :key="f.value"
        class="filter-btn"
        :class="{ active: activeFilter === f.value }"
        @click="activeFilter = f.value"
      >{{ f.label }}</button>
    </div>

    <div class="entry-list">
      <article v-for="e in filteredEntries" :key="e.id" class="entry-card" :class="`strength-${e.strength}`">
        <div class="entry-info">
          <div class="entry-icon" :class="`icon-${e.strength}`">
            <svg
              v-if="e.strength === 'strong'"
              fill="none"
              height="20"
              stroke="currentColor"
              stroke-width="2"
              viewBox="0 0 24 24"
              width="20"
            ><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /></svg>
            <svg
              v-else-if="e.strength === 'medium'"
              fill="none"
              height="20"
              stroke="currentColor"
              stroke-width="2"
              viewBox="0 0 24 24"
              width="20"
            ><circle cx="12" cy="12" r="10" /><line x1="12" x2="12" y1="8" y2="12" /><line x1="12" x2="12.01" y1="16" y2="16" /></svg>
            <svg
              v-else
              fill="none"
              height="20"
              stroke="currentColor"
              stroke-width="2"
              viewBox="0 0 24 24"
              width="20"
            ><path d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
          </div>
          <div>
            <strong>{{ e.title }}</strong>
            <span class="entry-group">{{ e.groupName }}</span>
          </div>
        </div>
        <div class="strength-meter">
          <div class="meter-bar">
            <div class="meter-fill" :class="`fill-${e.strength}`" :style="{ width: e.score + '%' }" />
          </div>
          <span class="meter-label">{{ e.strengthLabel }}</span>
        </div>
        <div class="entry-meta">
          <span>Length: {{ e.passwordLength }}</span>
          <span>Last updated: {{ e.updatedAt }}</span>
        </div>
      </article>
    </div>
  </section>
</template>

<script setup>
  const activeFilter = ref('all')
  const filters = [
    { value: 'all', label: 'All' },
    { value: 'strong', label: 'Strong' },
    { value: 'medium', label: 'Medium' },
    { value: 'weak', label: 'Weak' },
  ]

  const entries = ref([])
  const loading = ref(true)

  onMounted(async () => {
    const { fetchPasswordStrengthList } = await import('@/apps/cipher-grid/services/mockApi.js')
    entries.value = await fetchPasswordStrengthList()
    loading.value = false
  })

  const filteredEntries = computed(() => {
    if (activeFilter.value === 'all') return entries.value
    return entries.value.filter(e => e.strength === activeFilter.value)
  })

  const strongCount = computed(() => entries.value.filter(e => e.strength === 'strong').length)
  const mediumCount = computed(() => entries.value.filter(e => e.strength === 'medium').length)
  const weakCount = computed(() => entries.value.filter(e => e.strength === 'weak').length)
</script>

<style scoped>
.strength-page {
  --bg-dark: #070d1a;
  --bg-card: rgba(10, 18, 32, 0.9);
  --accent-gold: #c9973a;
  --accent-teal: #1aab6e;
  --accent-red: #d45050;
  --text-primary: #e4ecf7;
  --text-secondary: #7a90a8;
  min-height: calc(100vh - 24px);
  padding: 16px 16px 100px;
  color: var(--text-primary);
  background: var(--bg-dark);
}
.page-header { margin-bottom: 18px; }
.page-header h1 { margin: 0 0 4px; font-size: 20px; font-weight: 700; }
.page-header p { margin: 0; font-size: 13px; color: var(--text-secondary); }
.stats-row { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin-bottom: 16px; }
.stat-card { border-radius: 14px; padding: 16px; text-align: center; }
.stat-strong { background: rgba(26,171,110,0.12); border: 1px solid rgba(26,171,110,0.2); }
.stat-medium { background: rgba(201,151,58,0.12); border: 1px solid rgba(201,151,58,0.2); }
.stat-weak { background: rgba(212,80,80,0.12); border: 1px solid rgba(212,80,80,0.2); }
.stat-num { display: block; font-size: 28px; font-weight: 800; }
.stat-strong .stat-num { color: #3dd49e; }
.stat-medium .stat-num { color: var(--accent-gold-light, #e8b95c); }
.stat-weak .stat-num { color: var(--accent-red); }
.stat-label { font-size: 12px; color: var(--text-secondary); }
.filter-bar { display: flex; gap: 8px; margin-bottom: 14px; }
.filter-btn { flex: 1; padding: 8px; border-radius: 10px; border: 1px solid rgba(201,151,58,0.15); background: var(--bg-card); color: var(--text-secondary); font-size: 13px; cursor: pointer; }
.filter-btn.active { background: rgba(201,151,58,0.15); border-color: rgba(201,151,58,0.35); color: var(--accent-gold-light, #e8b95c); }
.entry-list { display: grid; gap: 10px; }
.entry-card { border-radius: 14px; background: var(--bg-card); border: 1px solid rgba(201,151,58,0.1); padding: 14px; }
.entry-info { display: flex; align-items: center; gap: 12px; margin-bottom: 10px; }
.entry-icon { width: 36px; height: 36px; border-radius: 10px; display: flex; align-items: center; justify-content: center; }
.icon-strong { background: rgba(26,171,110,0.15); color: #3dd49e; }
.icon-medium { background: rgba(201,151,58,0.15); color: var(--accent-gold-light, #e8b95c); }
.icon-weak { background: rgba(212,80,80,0.15); color: var(--accent-red); }
.entry-info strong { display: block; font-size: 14px; }
.entry-group { font-size: 11px; color: var(--text-secondary); }
.strength-meter { display: flex; align-items: center; gap: 10px; margin-bottom: 8px; }
.meter-bar { flex: 1; height: 6px; border-radius: 3px; background: rgba(255,255,255,0.06); overflow: hidden; }
.meter-fill { height: 100%; border-radius: 3px; }
.fill-strong { background: linear-gradient(90deg, #1aab6e, #3dd49e); }
.fill-medium { background: linear-gradient(90deg, #c9973a, #e8b95c); }
.fill-weak { background: linear-gradient(90deg, #d45050, #e07070); }
.meter-label { font-size: 11px; color: var(--text-secondary); min-width: 40px; }
.entry-meta { display: flex; justify-content: space-between; font-size: 11px; color: var(--text-secondary); }
</style>
