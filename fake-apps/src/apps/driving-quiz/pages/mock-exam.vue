<template>
  <section class="driving-page">
    <header class="page-header"><h1>Mock Exam</h1><p>Full simulation of Subject 1 / Subject 4 exams</p></header>
    <div class="exam-options">
      <div class="exam-card" @click="startExam('subject1')">
        <span class="exam-icon">📝</span>
        <div><h3>Subject 1 Mock</h3><p>100 questions · 45 minutes · 90 to pass</p></div>
      </div>
      <div class="exam-card" @click="startExam('subject4')">
        <span class="exam-icon">📋</span>
        <div><h3>Subject 4 Mock</h3><p>50 questions · 30 minutes · 90 to pass</p></div>
      </div>
    </div>
    <div class="exam-history">
      <h3>Exam History</h3>
      <div class="exam-list">
        <div v-for="e in exams" :key="e.id" class="exam-item" :class="{ passed: e.passed }">
          <span class="exam-type">{{ e.type }}</span>
          <span class="exam-score">{{ e.score }} pts</span>
          <span class="exam-result">{{ e.passed ? '✅ Passed' : '❌ Failed' }}</span>
          <span class="exam-date">{{ e.date }}</span>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup>
  const exams = ref([
    { id: 1, type: 'Subject 1', score: 95, passed: true, date: '2026-04-25' },
    { id: 2, type: 'Subject 1', score: 88, passed: false, date: '2026-04-23' },
    { id: 3, type: 'Subject 4', score: 92, passed: true, date: '2026-04-20' },
    { id: 4, type: 'Subject 4', score: 85, passed: false, date: '2026-04-18' },
  ])
  function startExam (type) {
    alert(`Starting ${type === 'subject1' ? 'Subject 1' : 'Subject 4'} mock exam`)
  }
</script>

<style scoped>
.driving-page { --bg: #0a192f; --card: rgba(20,40,70,0.9); --accent: #64ffda; --text: #ccd6f6; --text2: #8892b0; min-height: calc(100vh - 24px); padding: 16px 16px 100px; color: var(--text); background: var(--bg); }
.page-header { margin-bottom: 18px; }
.page-header h1 { margin: 0 0 4px; font-size: 20px; font-weight: 700; }
.page-header p { margin: 0; font-size: 13px; color: var(--text2); }
.exam-options { display: grid; gap: 12px; margin-bottom: 18px; }
.exam-card { display: flex; gap: 14px; align-items: center; padding: 16px; border-radius: 14px; background: var(--card); border: 1px solid rgba(100,255,218,0.1); cursor: pointer; }
.exam-card:hover { border-color: rgba(100,255,218,0.3); }
.exam-icon { font-size: 32px; }
.exam-card h3 { margin: 0 0 4px; font-size: 16px; }
.exam-card p { margin: 0; font-size: 12px; color: var(--text2); }
.exam-history h3 { margin: 0 0 10px; font-size: 15px; }
.exam-list { display: grid; gap: 8px; }
.exam-item { display: flex; gap: 10px; align-items: center; padding: 12px; border-radius: 10px; background: var(--card); font-size: 13px; }
.exam-item.passed { border-left: 3px solid var(--accent); }
.exam-type { font-weight: 600; }
.exam-score { margin-left: auto; color: var(--accent); font-weight: 700; }
.exam-result { font-size: 12px; }
.exam-date { font-size: 11px; color: var(--text2); }
</style>
