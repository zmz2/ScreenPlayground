<template>
  <section class="museum-page">
    <header class="page-header"><h1>Museum Operations</h1><p>Museum Operations Data Dashboard</p></header>
    <div class="stats-row">
      <div class="stat-card"><span class="stat-num">{{ todayVisitors }}</span><span class="stat-label">Today's Visitors</span></div>
      <div class="stat-card stat-revenue"><span class="stat-num">{{ revenue }}</span><span class="stat-label">Revenue (10K)</span></div>
      <div class="stat-card stat-events"><span class="stat-num">{{ events }}</span><span class="stat-label">Events</span></div>
    </div>
    <div class="exhibition-list">
      <h3>Current Exhibitions</h3>
      <article v-for="e in exhibitions" :key="e.id" class="exhibition-card">
        <div class="exhibition-cover" :style="{ backgroundImage: `url(${e.image})` }" />
        <div class="exhibition-info">
          <strong>{{ e.name }}</strong>
          <p class="exhibition-dates">{{ e.startDate }} - {{ e.endDate }}</p>
          <p class="exhibition-visitors">Visitors Today: {{ e.todayVisitors }}</p>
          <div class="exhibition-progress">
            <span class="progress-label">Capacity</span>
            <div class="progress-bar"><div class="progress-fill" :style="{ width: e.capacity + '%' }" /></div>
            <span class="progress-value">{{ e.capacity }}%</span>
          </div>
        </div>
      </article>
    </div>
  </section>
</template>

<script setup>
  const todayVisitors = ref(1280)
  const revenue = ref(45.8)
  const events = ref(3)
  const exhibitions = ref([
    { id: 1, name: 'Ancient Civilization Special Exhibition', startDate: '2026-03-01', endDate: '2026-06-30', todayVisitors: 520, capacity: 78, image: 'https://picsum.photos/seed/exhibit1/200/150' },
    { id: 2, name: 'Modern Art Exhibition', startDate: '2026-04-01', endDate: '2026-07-31', todayVisitors: 380, capacity: 65, image: 'https://picsum.photos/seed/exhibit2/200/150' },
    { id: 3, name: 'Tech Interactive Exhibition', startDate: '2026-04-15', endDate: '2026-08-15', todayVisitors: 380, capacity: 92, image: 'https://picsum.photos/seed/exhibit3/200/150' },
  ])
</script>

<style scoped>
.museum-page { --bg: #1a1a2e; --card: rgba(30,30,60,0.9); --accent: #e0aaff; --text: #eaeaea; --text2: #8892b0; min-height: calc(100vh - 24px); padding: 16px 16px 100px; color: var(--text); background: var(--bg); }
.page-header { margin-bottom: 18px; }
.page-header h1 { margin: 0 0 4px; font-size: 20px; font-weight: 700; }
.page-header p { margin: 0; font-size: 13px; color: var(--text2); }
.stats-row { display: grid; grid-template-columns: repeat(3,1fr); gap: 10px; margin-bottom: 18px; }
.stat-card { border-radius: 12px; padding: 14px; text-align: center; background: var(--card); border: 1px solid rgba(224,170,255,0.15); }
.stat-num { display: block; font-size: 24px; font-weight: 800; color: var(--accent); }
.stat-revenue .stat-num { color: #3dd49e; }
.stat-events .stat-num { color: #f39c12; }
.stat-label { font-size: 11px; color: var(--text2); }
.exhibition-list h3 { margin: 0 0 12px; font-size: 16px; }
.exhibition-card { display: flex; gap: 14px; padding: 14px; border-radius: 14px; background: var(--card); border: 1px solid rgba(224,170,255,0.1); margin-bottom: 10px; }
.exhibition-cover { width: 80px; height: 80px; border-radius: 10px; background-size: cover; flex-shrink: 0; }
.exhibition-info { flex: 1; }
.exhibition-info strong { display: block; font-size: 15px; }
.exhibition-dates { margin: 4px 0 0; font-size: 12px; color: var(--text2); }
.exhibition-visitors { margin: 4px 0 0; font-size: 12px; color: var(--text2); }
.exhibition-progress { display: flex; align-items: center; gap: 8px; margin-top: 8px; }
.progress-label { font-size: 11px; color: var(--text2); }
.progress-bar { flex: 1; height: 6px; border-radius: 3px; background: rgba(224,170,255,0.1); overflow: hidden; }
.progress-fill { height: 100%; border-radius: 3px; background: var(--accent); }
.progress-value { font-size: 11px; color: var(--accent); font-weight: 600; }
</style>
