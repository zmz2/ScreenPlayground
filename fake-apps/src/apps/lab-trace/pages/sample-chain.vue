<template>
  <section class="lab-page">
    <header class="page-header"><h1>Sample Chain Tracking</h1><p>Full Lifecycle Management of Laboratory Samples</p></header>
    <div class="sample-list">
      <article v-for="s in samples" :key="s.id" class="sample-card" :class="`status-${s.status}`">
        <div class="sample-id">{{ s.id }}</div>
        <div class="sample-info">
          <strong>{{ s.name }}</strong>
          <p>Source: {{ s.source }} · Type: {{ s.type }}</p>
        </div>
        <div class="sample-status">
          <span class="status-badge" :class="s.status">{{ s.statusLabel }}</span>
          <span class="location">📍 {{ s.location }}</span>
        </div>
      </article>
    </div>
    <div class="chain-section">
      <h3>Sample Transfer Chain</h3>
      <div class="chain-timeline">
        <div v-for="(step, i) in chainSteps" :key="i" class="chain-step">
          <div class="chain-dot" :class="{ completed: step.completed }" />
          <div><strong>{{ step.title }}</strong><span>{{ step.time }}</span><span v-if="step.person"> - {{ step.person }}</span></div>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup>
  const samples = ref([
    { id: 'SMP-2026-001', name: 'Blood Sample A', source: 'Outpatient 3F', type: 'Blood', status: 'testing', statusLabel: 'Testing', location: 'Lab B2' },
    { id: 'SMP-2026-002', name: 'Urine Sample B', source: 'Health Check Center', type: 'Urine', status: 'received', statusLabel: 'Received', location: 'Storage A1' },
    { id: 'SMP-2026-003', name: 'Tissue Sample C', source: 'Operating Room', type: 'Tissue', status: 'completed', statusLabel: 'Completed', location: 'Archive' },
    { id: 'SMP-2026-004', name: 'Sputum Sample D', source: 'Respiratory Dept', type: 'Sputum', status: 'processing', statusLabel: 'Processing', location: 'Lab A1' },
  ])
  const chainSteps = ref([
    { title: 'Sample Collection', time: '08:30', person: 'Nurse Zhang', completed: true },
    { title: 'Sample Registration', time: '08:45', person: 'Admin Li', completed: true },
    { title: 'Sample Transport', time: '09:00', person: 'Courier Wang', completed: true },
    { title: 'Sample Receipt', time: '09:30', person: 'Lab Tech Zhao', completed: true },
    { title: 'Sample Testing', time: 'In Progress', person: 'Lab Tech Zhao', completed: false },
    { title: 'Result Review', time: 'Pending', person: 'Unassigned', completed: false },
    { title: 'Report Release', time: 'Pending', person: 'Unassigned', completed: false },
  ])
</script>

<style scoped>
.lab-page { --bg: #0f1923; --card: rgba(20,35,50,0.9); --accent: #00d4aa; --text: #e0e0e0; --text2: #8899aa; min-height: calc(100vh - 24px); padding: 16px 16px 100px; color: var(--text); background: var(--bg); }
.page-header { margin-bottom: 18px; }
.page-header h1 { margin: 0 0 4px; font-size: 20px; font-weight: 700; }
.page-header p { margin: 0; font-size: 13px; color: var(--text2); }
.sample-list { display: grid; gap: 10px; margin-bottom: 18px; }
.sample-card { display: flex; gap: 12px; align-items: center; padding: 14px; border-radius: 12px; background: var(--card); border: 1px solid rgba(0,212,170,0.1); }
.sample-id { font-family: monospace; font-size: 12px; color: var(--accent); }
.sample-info { flex: 1; }
.sample-info strong { display: block; font-size: 14px; }
.sample-info p { margin: 4px 0 0; font-size: 12px; color: var(--text2); }
.status-badge { padding: 3px 8px; border-radius: 6px; font-size: 11px; font-weight: 600; }
.status-badge.testing { background: rgba(0,212,170,0.15); color: var(--accent); }
.status-badge.received { background: rgba(0,123,255,0.15); color: #007bff; }
.status-badge.completed { background: rgba(40,167,69,0.15); color: #28a745; }
.status-badge.processing { background: rgba(255,193,7,0.15); color: #ffc107; }
.chain-section { margin-top: 18px; }
.chain-section h3 { margin: 0 0 12px; font-size: 16px; }
.chain-timeline { display: grid; gap: 8px; padding-left: 20px; border-left: 2px solid rgba(0,212,170,0.2); }
.chain-step { display: flex; gap: 12px; align-items: center; }
.chain-dot { width: 12px; height: 12px; border-radius: 50%; background: rgba(0,212,170,0.2); margin-left: -27px; }
.chain-dot.completed { background: var(--accent); }
.chain-step strong { display: block; font-size: 13px; }
.chain-step span { font-size: 11px; color: var(--text2); }
</style>
