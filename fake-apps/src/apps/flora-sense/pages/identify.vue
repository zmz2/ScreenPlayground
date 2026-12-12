<template>
  <section class="identify-page">
    <header class="page-header">
      <h1>Plant Identification</h1>
      <p>Take a photo to identify plants and get care suggestions</p>
    </header>

    <div class="upload-area" @click="simulateIdentify">
      <svg
        fill="none"
        height="48"
        stroke="currentColor"
        stroke-width="1.5"
        viewBox="0 0 24 24"
        width="48"
      ><path d="M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2z" /><circle cx="12" cy="13" r="4" /></svg>
      <p>{{ identifying ? 'Identifying...' : 'Click to take photo or upload plant photo' }}</p>
    </div>

    <div v-if="result" class="result-card">
      <div class="result-header">
        <div class="plant-img" :style="{ backgroundImage: `url(${result.image})` }" />
        <div class="result-info">
          <h2>{{ result.name }}</h2>
          <span class="confidence">{{ result.confidence }}% Match</span>
          <span class="plant-family">{{ result.family }}</span>
        </div>
      </div>
      <div class="care-tips">
        <h3>Care Tips</h3>
        <div class="tips-grid">
          <div v-for="tip in result.tips" :key="tip.label" class="tip-item">
            <span class="tip-icon">{{ tip.icon }}</span>
            <div><strong>{{ tip.label }}</strong><p>{{ tip.value }}</p></div>
          </div>
        </div>
      </div>
      <button class="add-btn" @click="addToCollection">Add to My Collection</button>
    </div>

    <div v-if="history.length > 0" class="history-section">
      <h3>Identification History</h3>
      <div class="history-list">
        <article v-for="h in history" :key="h.id" class="history-item">
          <div class="history-thumb" :style="{ backgroundImage: `url(${h.image})` }" />
          <div><strong>{{ h.name }}</strong><span>{{ h.date }}</span></div>
        </article>
      </div>
    </div>
  </section>
</template>

<script setup>
  import { ref } from 'vue'
  import { useRouter } from 'vue-router'
  const router = useRouter()
  const identifying = ref(false)
  const result = ref(null)
  const history = ref([
    { id: 1, name: 'Pothos', date: '2026-04-25', image: 'https://picsum.photos/seed/plant1/100/100' },
    { id: 2, name: 'Monstera', date: '2026-04-22', image: 'https://picsum.photos/seed/plant2/100/100' },
    { id: 3, name: 'Succulents', date: '2026-04-18', image: 'https://picsum.photos/seed/plant3/100/100' },
  ])

  function simulateIdentify () {
    identifying.value = true
    setTimeout(() => {
      identifying.value = false
      result.value = {
        name: 'Fiddle Leaf Fig',
        family: 'Moraceae Ficus genus',
        confidence: 94,
        image: 'https://picsum.photos/seed/fiddle/200/200',
        tips: [
          { icon: '💧', label: 'Watering', value: '1-2 times per week, keep soil slightly moist' },
          { icon: '☀️', label: 'Light', value: 'Bright indirect light, avoid direct sun' },
          { icon: '🌡️', label: 'Temperature', value: '18-28°C, avoid cold drafts' },
          { icon: '🌱', label: 'Fertilizing', value: 'Diluted liquid fertilizer once a month' },
        ],
      }
    }, 1500)
  }

  function addToCollection () {
    alert('Added to collection!')
  }
</script>

<style scoped>
.identify-page { --bg: #0a1a0f; --card: rgba(15,30,20,0.9); --green: #2ecc71; --green-light: #58d68d; --text: #e4ecf7; --text2: #7a90a8; min-height: calc(100vh - 24px); padding: 16px 16px 100px; color: var(--text); background: var(--bg); }
.page-header { margin-bottom: 18px; }
.page-header h1 { margin: 0 0 4px; font-size: 20px; font-weight: 700; }
.page-header p { margin: 0; font-size: 13px; color: var(--text2); }
.upload-area { border: 2px dashed rgba(46,204,113,0.3); border-radius: 16px; padding: 32px; text-align: center; color: var(--text2); cursor: pointer; transition: all 0.2s; }
.upload-area:hover { border-color: var(--green); background: rgba(46,204,113,0.05); }
.upload-area p { margin: 8px 0 0; font-size: 14px; }
.result-card { margin-top: 16px; border-radius: 16px; background: var(--card); border: 1px solid rgba(46,204,113,0.15); padding: 16px; }
.result-header { display: flex; gap: 14px; margin-bottom: 16px; }
.plant-img { width: 80px; height: 80px; border-radius: 12px; background-size: cover; background-position: center; flex-shrink: 0; }
.result-info h2 { margin: 0 0 4px; font-size: 18px; }
.confidence { display: block; font-size: 13px; color: var(--green); font-weight: 600; }
.plant-family { font-size: 12px; color: var(--text2); }
.care-tips h3 { margin: 0 0 10px; font-size: 15px; }
.tips-grid { display: grid; gap: 10px; }
.tip-item { display: flex; gap: 10px; padding: 10px; border-radius: 10px; background: rgba(46,204,113,0.06); }
.tip-icon { font-size: 20px; }
.tip-item strong { display: block; font-size: 13px; }
.tip-item p { margin: 2px 0 0; font-size: 12px; color: var(--text2); }
.add-btn { width: 100%; margin-top: 14px; padding: 12px; border-radius: 12px; background: rgba(46,204,113,0.15); border: 1px solid rgba(46,204,113,0.3); color: var(--green-light); font-size: 14px; font-weight: 600; cursor: pointer; }
.history-section { margin-top: 18px; }
.history-section h3 { margin: 0 0 10px; font-size: 15px; }
.history-list { display: grid; gap: 8px; }
.history-item { display: flex; gap: 12px; align-items: center; padding: 10px; border-radius: 10px; background: var(--card); }
.history-thumb { width: 40px; height: 40px; border-radius: 8px; background-size: cover; }
.history-item strong { display: block; font-size: 13px; }
.history-item span { font-size: 11px; color: var(--text2); }
</style>
