<template>
  <section class="quality-page">
    <header class="page-header"><h1>Quality Audit</h1><p>Full-process quality control and audit</p></header>
    <div class="stats-row">
      <div class="stat-card"><span class="stat-num">{{ totalAudits }}</span><span class="stat-label">Total Audits</span></div>
      <div class="stat-card stat-pass"><span class="stat-num">{{ passCount }}</span><span class="stat-label">Passed</span></div>
      <div class="stat-card stat-fail"><span class="stat-num">{{ failCount }}</span><span class="stat-label">Failed</span></div>
    </div>
    <div class="audit-list">
      <article v-for="a in audits" :key="a.id" class="audit-card" :class="`status-${a.status}`">
        <div class="audit-info">
          <strong>{{ a.title }}</strong>
          <p>Audit Type: {{ a.type }} · Auditor: {{ a.auditor }}</p>
          <p>Date: {{ a.date }} · Score: {{ a.score }}/100</p>
        </div>
        <span class="audit-result" :class="a.status">{{ a.statusLabel }}</span>
      </article>
    </div>
    <div class="nc-section">
      <h3>Nonconformity Tracking</h3>
      <div class="nc-list">
        <div v-for="nc in ncs" :key="nc.id" class="nc-item">
          <div class="nc-header">
            <strong>{{ nc.title }}</strong>
            <span class="nc-severity" :class="nc.severity">{{ nc.severityLabel }}</span>
          </div>
          <p class="nc-desc">{{ nc.description }}</p>
          <p class="nc-status">Status: {{ nc.status }}</p>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup>
  const totalAudits = ref(48)
  const passCount = ref(42)
  const failCount = computed(() => totalAudits.value - passCount.value)
  const audits = ref([
    { id: 1, title: 'Production Line A Quarterly Audit', type: 'Process Audit', auditor: 'Zhang Gong', date: '2026-04-25', score: 95, status: 'passed', statusLabel: 'Passed' },
    { id: 2, title: 'Supplier B Annual Audit', type: 'Supplier Audit', auditor: 'Li Gong', date: '2026-04-22', score: 88, status: 'passed', statusLabel: 'Passed' },
    { id: 3, title: 'Product Inspection C', type: 'Product Audit', auditor: 'Wang Gong', date: '2026-04-20', score: 72, status: 'failed', statusLabel: 'Failed' },
    { id: 4, title: 'Internal System Audit D', type: 'System Audit', auditor: 'Zhao Gong', date: '2026-04-18', score: 91, status: 'passed', statusLabel: 'Passed' },
  ])
  const ncs = ref([
    { id: 1, title: 'Label error rate exceeds standard', severity: 'major', severityLabel: 'Major', description: 'Label error rate reached 2.5%, exceeding 1% allowed limit', status: 'In Progress' },
    { id: 2, title: 'Temperature control records missing', severity: 'minor', severityLabel: 'Minor', description: '5 days of temperature control records not filled in March', status: 'Closed' },
  ])
</script>

<style scoped>
.quality-page { --bg: #f8f9fa; --card: #fff; --accent: #495057; --green: #28a745; --red: #dc3545; --text: #212529; --text2: #6c757d; min-height: calc(100vh - 24px); padding: 16px 16px 100px; color: var(--text); background: var(--bg); }
.page-header { margin-bottom: 18px; }
.page-header h1 { margin: 0 0 4px; font-size: 20px; font-weight: 700; }
.page-header p { margin: 0; font-size: 13px; color: var(--text2); }
.stats-row { display: grid; grid-template-columns: repeat(3,1fr); gap: 10px; margin-bottom: 14px; }
.stat-card { border-radius: 12px; padding: 14px; text-align: center; background: var(--card); border: 1px solid #dee2e6; }
.stat-num { display: block; font-size: 24px; font-weight: 800; color: var(--accent); }
.stat-pass .stat-num { color: var(--green); }
.stat-fail .stat-num { color: var(--red); }
.stat-label { font-size: 11px; color: var(--text2); }
.audit-list { display: grid; gap: 10px; margin-bottom: 18px; }
.audit-card { display: flex; gap: 12px; align-items: center; padding: 14px; border-radius: 12px; background: var(--card); border: 1px solid #dee2e6; }
.audit-card.status-failed { border-left: 3px solid var(--red); }
.audit-card.status-passed { border-left: 3px solid var(--green); }
.audit-info { flex: 1; }
.audit-info strong { display: block; font-size: 15px; }
.audit-info p { margin: 4px 0 0; font-size: 12px; color: var(--text2); }
.audit-result { padding: 4px 10px; border-radius: 6px; font-size: 11px; font-weight: 600; }
.audit-result.passed { background: rgba(40,167,69,0.1); color: var(--green); }
.audit-result.failed { background: rgba(220,53,69,0.1); color: var(--red); }
.nc-section h3 { margin: 0 0 12px; font-size: 16px; }
.nc-list { display: grid; gap: 8px; }
.nc-item { padding: 12px; border-radius: 10px; background: var(--card); border: 1px solid #dee2e6; }
.nc-header { display: flex; justify-content: space-between; margin-bottom: 6px; }
.nc-header strong { font-size: 14px; }
.nc-severity { padding: 2px 8px; border-radius: 6px; font-size: 11px; font-weight: 600; }
.nc-severity.major { background: rgba(220,53,69,0.1); color: var(--red); }
.nc-severity.minor { background: rgba(255,193,7,0.15); color: #856404; }
.nc-desc { margin: 0 0 6px; font-size: 12px; color: var(--text2); }
.nc-status { margin: 0; font-size: 12px; color: var(--accent); font-weight: 600; }
</style>
