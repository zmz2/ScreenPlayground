<template>
  <section class="rail-page">
    <header class="page-header"><h1>Travel Guide</h1><p>Complete guide for high-speed rail travel</p></header>
    <div class="guide-grid">
      <article v-for="g in guides" :key="g.id" class="guide-card" @click="openGuide(g)">
        <span class="guide-icon">{{ g.icon }}</span>
        <div><strong>{{ g.title }}</strong><p>{{ g.desc }}</p></div>
      </article>
    </div>
  </section>
</template>

<script setup>
  const guides = ref([
    { id: 1, icon: '🎫', title: 'Ticket Guide', desc: '12306 booking tips and precautions' },
    { id: 2, icon: '🏠', title: 'Station Guide', desc: 'Navigation for major high-speed rail stations' },
    { id: 3, icon: '🍜', title: 'Onboard Dining', desc: 'Dining car menu recommendations' },
    { id: 4, icon: '🧳', title: 'Baggage Rules', desc: 'Size and weight restrictions for carry-on' },
    { id: 5, icon: '⚠️', title: 'FAQ', desc: 'Reschedule, refund, delay handling' },
    { id: 6, icon: '🌍', title: 'Travel Guide', desc: 'Popular attractions along high-speed rail routes' },
  ])
  function openGuide (g) {
    alert(`Open: ${g.title}`)
  }
</script>

<style scoped>
.rail-page { --bg: #003366; --card: rgba(0,60,120,0.9); --accent: #ff6b35; --text: #e8e8e8; --text2: #a0a0a0; min-height: calc(100vh - 24px); padding: 16px 16px 100px; color: var(--text); background: var(--bg); }
.page-header { margin-bottom: 18px; }
.page-header h1 { margin: 0 0 4px; font-size: 20px; font-weight: 700; }
.page-header p { margin: 0; font-size: 13px; color: var(--text2); }
.guide-grid { display: grid; grid-template-columns: repeat(2,1fr); gap: 12px; }
.guide-card { display: flex; gap: 12px; align-items: center; padding: 16px; border-radius: 12px; background: var(--card); border: 1px solid rgba(255,107,53,0.15); cursor: pointer; }
.guide-icon { font-size: 28px; }
.guide-card strong { display: block; font-size: 14px; }
.guide-card p { margin: 4px 0 0; font-size: 12px; color: var(--text2); }
</style>
