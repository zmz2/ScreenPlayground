<template>
  <section class="port-page">
    <header class="page-header"><h1>Vessel Tracking</h1><p>Real-time port vessel monitoring</p></header>
    <div class="vessel-list">
      <article v-for="v in vessels" :key="v.id" class="vessel-card" :class="`status-${v.status}`">
        <div class="vessel-icon">🚢</div>
        <div class="vessel-info">
          <strong>{{ v.name }}</strong>
          <p>📍 {{ v.berth }} · 🚩 {{ v.flag }}</p>
          <p>⏱ ETA: {{ v.eta }}</p>
        </div>
        <span class="vessel-status">{{ v.statusLabel }}</span>
      </article>
    </div>
  </section>
</template>

<script setup>
  const vessels = ref([
    { id: 1, name: 'COSCO SHANGHAI', berth: 'A3 Berth', flag: 'China', eta: '2026-04-29 14:00', status: 'docked', statusLabel: 'Docked' },
    { id: 2, name: 'MAERSK SEOUL', berth: 'B7 Berth', flag: 'Denmark', eta: '2026-04-29 18:30', status: 'arriving', statusLabel: 'Arriving' },
    { id: 3, name: 'EVER GIVEN', berth: 'C2 Berth', flag: 'Panama', eta: '2026-04-30 06:00', status: 'anchored', statusLabel: 'Anchored/Waiting' },
    { id: 4, name: 'MSC LONDON', berth: 'A1 Berth', flag: 'Switzerland', eta: '2026-05-01 10:00', status: 'scheduled', statusLabel: 'Scheduled' },
  ])
</script>

<style scoped>
.port-page { --bg: #0a1628; --card: rgba(16,30,50,0.9); --accent: #00b4d8; --text: #e0e0e0; --text2: #8899aa; min-height: calc(100vh - 24px); padding: 16px 16px 100px; color: var(--text); background: var(--bg); }
.page-header { margin-bottom: 18px; }
.page-header h1 { margin: 0 0 4px; font-size: 20px; font-weight: 700; }
.page-header p { margin: 0; font-size: 13px; color: var(--text2); }
.vessel-list { display: grid; gap: 10px; }
.vessel-card { display: flex; gap: 12px; align-items: center; padding: 14px; border-radius: 12px; background: var(--card); border: 1px solid rgba(0,180,216,0.1); }
.vessel-card.status-docked { border-left: 3px solid #00b4d8; }
.vessel-card.status-arriving { border-left: 3px solid #f39c12; }
.vessel-icon { font-size: 28px; }
.vessel-info { flex: 1; }
.vessel-info strong { display: block; font-size: 15px; }
.vessel-info p { margin: 4px 0 0; font-size: 12px; color: var(--text2); }
.vessel-status { padding: 4px 10px; border-radius: 6px; font-size: 11px; font-weight: 600; background: rgba(0,180,216,0.15); color: var(--accent); }
</style>
