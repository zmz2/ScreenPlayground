<template>
  <section class="agri-page">
    <header class="page-header"><h1>Farm Digital Twin</h1><p>Real-time farm operations monitoring</p></header>
    <div class="farm-overview">
      <div class="farm-card">
        <span class="farm-icon">🌡️</span>
        <div><strong>Soil Temperature</strong><p>24.5°C</p></div>
      </div>
      <div class="farm-card">
        <span class="farm-icon">💧</span>
        <div><strong>Soil Moisture</strong><p>68%</p></div>
      </div>
      <div class="farm-card">
        <span class="farm-icon">☀️</span>
        <div><strong>Light Intensity</strong><p>1250 lux</p></div>
      </div>
      <div class="farm-card">
        <span class="farm-icon">🌬️</span>
        <div><strong>Wind Speed</strong><p>3.2 m/s</p></div>
      </div>
    </div>
    <div class="crop-section">
      <h3>Crop Status</h3>
      <div class="crop-list">
        <article v-for="c in crops" :key="c.id" class="crop-card">
          <span class="crop-emoji">{{ c.emoji }}</span>
          <div class="crop-info">
            <strong>{{ c.name }}</strong>
            <p>Area: {{ c.area }} · Est. Yield: {{ c.yield }}</p>
            <div class="crop-progress">
              <div class="crop-fill" :style="{ width: c.progress + '%' }" />
            </div>
            <span class="crop-stage">{{ c.stage }} ({{ c.progress }}%)</span>
          </div>
        </article>
      </div>
    </div>
  </section>
</template>

<script setup>
  const crops = ref([
    { id: 1, emoji: '🌾', name: 'Wheat', area: '50 mu', yield: '25 t', progress: 75, stage: 'Grain Filling' },
    { id: 2, emoji: '🌽', name: 'Corn', area: '80 mu', yield: '40 t', progress: 45, stage: 'Tasseling' },
    { id: 3, emoji: '🍅', name: 'Tomato', area: '20 mu', yield: '15 t', progress: 60, stage: 'Fruiting' },
    { id: 4, emoji: '🥬', name: 'Vegetables', area: '15 mu', yield: '8 t', progress: 85, stage: 'Harvesting' },
  ])
</script>

<style scoped>
.agri-page { --bg: #1a3a1a; --card: rgba(30,60,30,0.9); --accent: #4caf50; --text: #e0e0e0; --text2: #889988; min-height: calc(100vh - 24px); padding: 16px 16px 100px; color: var(--text); background: var(--bg); }
.page-header { margin-bottom: 18px; }
.page-header h1 { margin: 0 0 4px; font-size: 20px; font-weight: 700; }
.page-header p { margin: 0; font-size: 13px; color: var(--text2); }
.farm-overview { display: grid; grid-template-columns: repeat(2,1fr); gap: 10px; margin-bottom: 18px; }
.farm-card { display: flex; gap: 10px; align-items: center; padding: 14px; border-radius: 12px; background: var(--card); border: 1px solid rgba(76,175,80,0.15); }
.farm-icon { font-size: 24px; }
.farm-card strong { display: block; font-size: 14px; }
.farm-card p { margin: 4px 0 0; font-size: 16px; font-weight: 700; color: var(--accent); }
.crop-section h3 { margin: 0 0 12px; font-size: 16px; }
.crop-list { display: grid; gap: 10px; }
.crop-card { display: flex; gap: 12px; align-items: center; padding: 14px; border-radius: 12px; background: var(--card); border: 1px solid rgba(76,175,80,0.1); }
.crop-emoji { font-size: 28px; }
.crop-info { flex: 1; }
.crop-info strong { display: block; font-size: 15px; }
.crop-info p { margin: 4px 0 0; font-size: 12px; color: var(--text2); }
.crop-progress { margin-top: 8px; height: 6px; border-radius: 3px; background: rgba(76,175,80,0.1); overflow: hidden; }
.crop-fill { height: 100%; border-radius: 3px; background: var(--accent); }
.crop-stage { display: block; margin-top: 4px; font-size: 11px; color: var(--text2); }
</style>
