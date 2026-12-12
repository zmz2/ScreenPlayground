<template>
  <section class="pest-page" data-testid="flora-diagnosis-page">
    <header class="page-header"><h1>Pest & Disease Diagnosis</h1><p>Identify plant pests and diseases, get treatment plans</p></header>
    <div class="symptom-selector">
      <h3>Select Symptoms</h3>
      <div class="symptom-grid">
        <button
          v-for="s in symptoms"
          :key="s.id"
          class="symptom-btn"
          :class="{ selected: selectedSymptoms.includes(s.id) }"
          :data-testid="`flora-symptom-${s.id}`"
          @click="toggleSymptom(s.id)"
        >{{ s.emoji }} {{ s.name }}</button>
      </div>
    </div>
    <button class="diagnose-btn" data-testid="flora-diagnose-btn" :disabled="selectedSymptoms.length === 0" @click="diagnose">Start Diagnosis</button>
    <div v-if="result" class="result-card">
      <div class="result-header">
        <span class="result-emoji">{{ result.emoji }}</span>
        <div><h3>{{ result.name }}</h3><span class="severity" :class="result.severity">{{ result.severityLabel }}</span></div>
      </div>
      <div class="treatment">
        <h4>Treatment Plan</h4>
        <ol class="steps-list">
          <li v-for="(step, i) in result.steps" :key="i" class="step-item">{{ step }}</li>
        </ol>
      </div>
      <div class="prevention">
        <h4>Prevention Measures</h4>
        <p>{{ result.prevention }}</p>
      </div>
    </div>

    <FloraBottomNav />
  </section>
</template>

<script setup>
  import { computed, onMounted, ref } from 'vue'
  import { useRouter } from 'vue-router'
  import FloraBottomNav from '@/apps/flora-sense/components/FloraBottomNav.vue'
  import { useFloraSenseStore } from '@/apps/flora-sense/stores/floraSense'
  const router = useRouter()
  const store = useFloraSenseStore()
  const symptoms = ref([
    { id: 'yellow', name: 'Yellowing leaves', emoji: '🟡' },
    { id: 'spot', name: 'Spots', emoji: '🟤' },
    { id: 'wilt', name: 'Wilted', emoji: '🥀' },
    { id: 'bug', name: 'Pests', emoji: '🐛' },
    { id: 'mold', name: 'Mold', emoji: '🦠' },
    { id: 'drop', name: 'Leaf drop', emoji: '🍂' },
  ])
  const selectedSymptoms = ref([])
  const result = ref(null)

  onMounted(() => {
    store.markDiagnosisViewed()
  })

  function syncSymptoms () {
    store.selectSymptoms([...selectedSymptoms.value])
  }

  function toggleSymptom (id) {
    const idx = selectedSymptoms.value.indexOf(id)
    if (idx === -1) {
      selectedSymptoms.value.push(id)
    } else {
      selectedSymptoms.value.splice(idx, 1)
    }
    syncSymptoms()
  }

  function diagnose () {
    const results = [
      { emoji: '🐛', name: 'Aphid Infestation', severity: 'high', severityLabel: 'Severe', steps: ['Isolate infected plant', 'Spray leaves with soapy water or neem oil', 'Repeat treatment weekly for 2-3 weeks', 'Introduce natural predators like ladybugs'], prevention: 'Regularly check undersides of new leaves, maintain ventilation, avoid over-fertilizing' },
      { emoji: '🦠', name: 'Powdery Mildew', severity: 'medium', severityLabel: 'Moderate', steps: ['Remove severely infected leaves', 'Spray with baking soda solution (1 tsp/liter water)', 'Increase plant spacing to improve airflow', 'Avoid watering in the evening'], prevention: 'Maintain good ventilation, avoid humid environments, regularly spray preventive fungicide' },
      { emoji: '🟡', name: 'Nutrient Deficiency', severity: 'low', severityLabel: 'Mild', steps: ['Check soil pH levels', 'Apply balanced liquid fertilizer', 'Supplement micronutrients like iron/magnesium', 'Monitor recovery over 2-4 weeks'], prevention: 'Regular fertilization, use quality potting soil, test soil nutrients quarterly' },
    ]
    result.value = results[Math.floor(Math.random() * results.length)]
    store.setDiagnosisResult(result.value)
  }
</script>

<style scoped>
.pest-page { --bg: #0a1a0f; --card: rgba(15,30,20,0.9); --green: #2ecc71; --red: #e74c3c; --orange: #f39c12; --text: #e4ecf7; --text2: #7a90a8; min-height: calc(100vh - 24px); padding: 16px 16px 100px; color: var(--text); background: var(--bg); }
.page-header { margin-bottom: 18px; }
.page-header h1 { margin: 0 0 4px; font-size: 20px; font-weight: 700; }
.page-header p { margin: 0; font-size: 13px; color: var(--text2); }
.symptom-selector h3 { margin: 0 0 10px; font-size: 15px; }
.symptom-grid { display: grid; grid-template-columns: repeat(3,1fr); gap: 8px; margin-bottom: 16px; }
.symptom-btn { padding: 12px; border-radius: 10px; border: 1px solid rgba(46,204,113,0.15); background: var(--card); color: var(--text); font-size: 13px; cursor: pointer; }
.symptom-btn.selected { background: rgba(46,204,113,0.2); border-color: var(--green); }
.diagnose-btn { width: 100%; padding: 14px; border-radius: 12px; background: var(--green); border: none; color: #fff; font-size: 15px; font-weight: 700; cursor: pointer; }
.diagnose-btn:disabled { opacity: 0.4; cursor: not-allowed; }
.result-card { margin-top: 16px; border-radius: 16px; background: var(--card); border: 1px solid rgba(46,204,113,0.15); padding: 16px; }
.result-header { display: flex; gap: 12px; align-items: center; margin-bottom: 16px; }
.result-emoji { font-size: 32px; }
.result-header h3 { margin: 0 0 4px; font-size: 16px; }
.severity { font-size: 12px; padding: 2px 8px; border-radius: 6px; font-weight: 600; }
.severity.high { background: rgba(231,76,60,0.15); color: var(--red); }
.severity.medium { background: rgba(243,156,18,0.15); color: var(--orange); }
.severity.low { background: rgba(46,204,113,0.15); color: var(--green); }
.treatment h4, .prevention h4 { margin: 0 0 8px; font-size: 14px; color: var(--green); }
.steps-list { padding-left: 20px; margin: 0 0 16px; }
.step-item { margin-bottom: 6px; font-size: 13px; line-height: 1.5; }
.prevention { padding: 12px; border-radius: 10px; background: rgba(46,204,113,0.06); }
.prevention p { margin: 0; font-size: 13px; line-height: 1.5; }
</style>
