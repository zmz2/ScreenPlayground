<template>
  <section class="audit-page">
    <header class="page-header">
      <h1>Security Audit Report</h1>
      <p>Comprehensive detection of account security risks</p>
    </header>

    <div v-if="loading" class="loading-box">Scanning...</div>

    <template v-else>
      <div class="score-card">
        <svg class="score-ring" viewBox="0 0 100 100">
          <circle
            cx="50"
            cy="50"
            fill="none"
            r="42"
            stroke="rgba(255,255,255,0.06)"
            stroke-width="8"
          />
          <circle
            cx="50"
            cy="50"
            fill="none"
            r="42"
            :stroke="scoreColor"
            :stroke-dasharray="scoreDash"
            stroke-linecap="round"
            stroke-width="8"
            transform="rotate(-90 50 50)"
          />
        </svg>
        <div class="score-text">
          <span class="score-num">{{ securityScore }}</span>
          <span class="score-label">Security Score</span>
        </div>
      </div>

      <div class="issues-section">
        <h2>Detected Issues</h2>

        <article v-for="issue in issues" :key="issue.type" class="issue-card" :class="`issue-${issue.severity}`">
          <div class="issue-icon" :class="`icon-${issue.severity}`">
            <svg
              v-if="issue.severity === 'critical'"
              fill="none"
              height="20"
              stroke="currentColor"
              stroke-width="2"
              viewBox="0 0 24 24"
              width="20"
            ><path d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
            <svg
              v-else-if="issue.severity === 'warning'"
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
            ><circle cx="12" cy="12" r="10" /></svg>
          </div>
          <div class="issue-content">
            <h3>{{ issue.title }}</h3>
            <p>{{ issue.description }}</p>
            <div class="issue-stats">
              <span class="issue-count">{{ issue.count }} items</span>
              <span class="issue-action">{{ issue.action }}</span>
            </div>
          </div>
        </article>
      </div>

      <div class="recommendations">
        <h2>Security Recommendations</h2>
        <ul class="rec-list">
          <li v-for="rec in recommendations" :key="rec" class="rec-item">
            <svg
              fill="none"
              height="16"
              stroke="#3dd49e"
              stroke-width="2"
              viewBox="0 0 24 24"
              width="16"
            ><path d="M22 11.08V12a10 10 0 11-5.93-9.14" /><polyline points="22 4 12 14.01 9 11.01" /></svg>
            <span>{{ rec }}</span>
          </li>
        </ul>
      </div>
    </template>
  </section>
</template>

<script setup>
  const loading = ref(true)
  const securityScore = ref(0)
  const issues = ref([])
  const recommendations = ref([])

  onMounted(async () => {
    const { fetchSecurityAudit } = await import('@/apps/cipher-grid/services/mockApi.js')
    const data = await fetchSecurityAudit()
    securityScore.value = data.score
    issues.value = data.issues
    recommendations.value = data.recommendations
    loading.value = false
  })

  const scoreColor = computed(() => {
    if (securityScore.value >= 80) return '#3dd49e'
    if (securityScore.value >= 60) return '#e8b95c'
    return '#d45050'
  })

  const scoreDash = computed(() => {
    const circumference = 2 * Math.PI * 42
    return `${(securityScore.value / 100) * circumference} ${circumference}`
  })
</script>

<style scoped>
.audit-page {
  --bg-dark: #070d1a; --bg-card: rgba(10,18,32,0.9); --accent-gold: #c9973a; --accent-teal: #1aab6e; --accent-red: #d45050;
  --text-primary: #e4ecf7; --text-secondary: #7a90a8;
  min-height: calc(100vh - 24px); padding: 16px 16px 100px; color: var(--text-primary); background: var(--bg-dark);
}
.page-header { margin-bottom: 18px; }
.page-header h1 { margin: 0 0 4px; font-size: 20px; font-weight: 700; }
.page-header p { margin: 0; font-size: 13px; color: var(--text-secondary); }
.loading-box { text-align: center; padding: 40px; color: var(--text-secondary); }
.score-card { display: flex; flex-direction: column; align-items: center; padding: 24px; background: var(--bg-card); border-radius: 16px; border: 1px solid rgba(201,151,58,0.1); margin-bottom: 18px; position: relative; }
.score-ring { width: 140px; height: 140px; }
.score-text { position: absolute; display: flex; flex-direction: column; align-items: center; }
.score-num { font-size: 36px; font-weight: 800; }
.score-label { font-size: 12px; color: var(--text-secondary); }
.issues-section h2 { font-size: 16px; margin: 0 0 12px; }
.issues-section { margin-bottom: 18px; }
.issue-card { display: flex; gap: 14px; padding: 14px; border-radius: 14px; background: var(--bg-card); border: 1px solid rgba(201,151,58,0.08); margin-bottom: 10px; }
.issue-icon { width: 40px; height: 40px; border-radius: 10px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
.icon-critical { background: rgba(212,80,80,0.15); color: var(--accent-red); }
.icon-warning { background: rgba(201,151,58,0.15); color: #e8b95c; }
.icon-info { background: rgba(26,171,110,0.15); color: #3dd49e; }
.issue-content h3 { margin: 0 0 4px; font-size: 14px; }
.issue-content p { margin: 0 0 8px; font-size: 12px; color: var(--text-secondary); line-height: 1.5; }
.issue-stats { display: flex; gap: 12px; font-size: 12px; }
.issue-count { font-weight: 600; color: var(--accent-red); }
.issue-action { color: var(--text-secondary); }
.recommendations h2 { font-size: 16px; margin: 0 0 12px; }
.rec-list { list-style: none; padding: 0; margin: 0; display: grid; gap: 8px; }
.rec-item { display: flex; align-items: center; gap: 10px; padding: 10px 14px; background: rgba(26,171,110,0.08); border-radius: 10px; font-size: 13px; color: var(--text-primary); }
</style>
