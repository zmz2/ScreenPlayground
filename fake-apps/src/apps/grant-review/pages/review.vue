<template>
  <section class="grant-page">
    <header class="page-header"><h1>Project Review</h1><p>Full-process Review Management for Research Projects</p></header>
    <div class="stats-row">
      <div class="stat-card"><span class="stat-num">{{ totalProjects }}</span><span class="stat-label">Total Projects</span></div>
      <div class="stat-card stat-reviewing"><span class="stat-num">{{ reviewingCount }}</span><span class="stat-label">Under Review</span></div>
      <div class="stat-card stat-approved"><span class="stat-num">{{ approvedCount }}</span><span class="stat-label">Approved</span></div>
    </div>
    <div class="project-list">
      <article v-for="p in projects" :key="p.id" class="project-card">
        <div class="project-info">
          <strong>{{ p.title }}</strong>
          <p>Applicant: {{ p.applicant }} · Institution: {{ p.institution }}</p>
          <p>Amount: ¥{{ p.amount }}K · Submit Date: {{ p.submitDate }}</p>
        </div>
        <div class="project-status">
          <span class="status-badge" :class="p.status">{{ p.statusLabel }}</span>
          <span class="review-score">Score: {{ p.score }}/100</span>
        </div>
      </article>
    </div>
    <div class="reviewer-section">
      <h3>Review Expert Library</h3>
      <div class="reviewer-list">
        <div v-for="r in reviewers" :key="r.id" class="reviewer-card">
          <div class="reviewer-avatar">{{ r.name[0] }}</div>
          <div class="reviewer-info">
            <strong>{{ r.name }}</strong>
            <p>{{ r.field }} · {{ r.title }}</p>
            <p>Projects Reviewed: {{ r.reviewedCount }}</p>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup>
  const totalProjects = ref(156)
  const reviewingCount = ref(32)
  const approvedCount = ref(98)
  const projects = ref([
    { id: 1, title: 'Next-gen Battery Materials Research', applicant: 'Prof. Zhang', institution: 'Tsinghua University', amount: '280', submitDate: '2026-04-20', status: 'reviewing', statusLabel: 'Under Review', score: 85 },
    { id: 2, title: 'AI Medical Imaging Diagnosis', applicant: 'Dr. Li', institution: 'Chinese Academy of Sciences', amount: '450', submitDate: '2026-04-18', status: 'approved', statusLabel: 'Approved', score: 92 },
    { id: 3, title: 'Quantum Communication Network', applicant: 'Prof. Wang', institution: 'USTC', amount: '600', submitDate: '2026-04-15', status: 'reviewing', statusLabel: 'Under Review', score: 78 },
    { id: 4, title: 'Deep Sea Detection Technology', applicant: 'Dr. Zhao', institution: 'Ocean Research Institute', amount: '380', submitDate: '2026-04-12', status: 'rejected', statusLabel: 'Not Passed', score: 55 },
  ])
  const reviewers = ref([
    { id: 1, name: 'Prof. Chen (Academician)', field: 'Materials Science', title: 'Professor', reviewedCount: 24 },
    { id: 2, name: 'Prof. Liu', field: 'Artificial Intelligence', title: 'PhD Supervisor', reviewedCount: 18 },
    { id: 3, name: 'Dr. Huang', field: 'Quantum Physics', title: 'Researcher', reviewedCount: 15 },
  ])
</script>

<style scoped>
.grant-page { --bg: #f8f9fa; --card: #fff; --accent: #6f42c1; --green: #28a745; --red: #dc3545; --text: #212529; --text2: #6c757d; min-height: calc(100vh - 24px); padding: 16px 16px 100px; color: var(--text); background: var(--bg); }
.page-header { margin-bottom: 18px; }
.page-header h1 { margin: 0 0 4px; font-size: 20px; font-weight: 700; }
.page-header p { margin: 0; font-size: 13px; color: var(--text2); }
.stats-row { display: grid; grid-template-columns: repeat(3,1fr); gap: 10px; margin-bottom: 14px; }
.stat-card { border-radius: 12px; padding: 14px; text-align: center; background: var(--card); border: 1px solid #dee2e6; }
.stat-num { display: block; font-size: 24px; font-weight: 800; color: var(--accent); }
.stat-reviewing .stat-num { color: #f39c12; }
.stat-approved .stat-num { color: var(--green); }
.stat-label { font-size: 11px; color: var(--text2); }
.project-list { display: grid; gap: 10px; margin-bottom: 18px; }
.project-card { display: flex; gap: 12px; align-items: center; padding: 14px; border-radius: 12px; background: var(--card); border: 1px solid #dee2e6; }
.project-info { flex: 1; }
.project-info strong { display: block; font-size: 15px; }
.project-info p { margin: 4px 0 0; font-size: 12px; color: var(--text2); }
.project-status { text-align: right; }
.status-badge { padding: 4px 10px; border-radius: 6px; font-size: 11px; font-weight: 600; display: block; margin-bottom: 4px; }
.status-badge.reviewing { background: rgba(243,156,18,0.15); color: #f39c12; }
.status-badge.approved { background: rgba(40,167,69,0.1); color: var(--green); }
.status-badge.rejected { background: rgba(220,53,69,0.1); color: var(--red); }
.review-score { font-size: 12px; color: var(--accent); font-weight: 600; }
.reviewer-section h3 { margin: 0 0 12px; font-size: 16px; }
.reviewer-list { display: grid; gap: 8px; }
.reviewer-card { display: flex; gap: 12px; align-items: center; padding: 12px; border-radius: 10px; background: var(--card); border: 1px solid #dee2e6; }
.reviewer-avatar { width: 44px; height: 44px; border-radius: 50%; background: var(--accent); color: #fff; display: flex; align-items: center; justify-content: center; font-size: 18px; font-weight: 700; }
.reviewer-info { flex: 1; }
.reviewer-info strong { display: block; font-size: 14px; }
.reviewer-info p { margin: 4px 0 0; font-size: 12px; color: var(--text2); }
</style>
