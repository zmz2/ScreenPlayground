<template>
  <div class="runbooks-page">
    <div class="page-header">
      <div class="header-left">
        <h1>Response Playbook Library</h1>
        <p class="subtitle">Standardized emergency response procedures, can load dispatch nodes and tasks by selecting an event</p>
      </div>
      <div class="header-right">
        <span class="current-event-label">Current Event:</span>
        <span class="current-event-name">{{ store.selectedEvent?.title || 'Not Selected' }}</span>
      </div>
    </div>

    <div class="runbook-grid">
      <div v-for="r in store.runbooks" :key="r.id" class="runbook-card">
        <div class="card-top">
          <div class="severity-chip" :class="severityClass(r.severity)">{{ r.severityLabel }}</div>
          <h2 class="runbook-title">{{ r.title }}</h2>
        </div>
        <p class="runbook-desc">{{ r.desc }}</p>

        <div class="runbook-section">
          <h4>Operation Steps ({{ r.steps.length }})</h4>
          <ol class="step-list">
            <li v-for="(step, i) in r.steps" :key="i">{{ step }}</li>
          </ol>
        </div>

        <div v-if="r.taskTemplates && r.taskTemplates.length > 0" class="runbook-section">
          <h4>Task Templates ({{ r.taskTemplates.length }})</h4>
          <div class="task-template-list">
            <div v-for="(tpl, i) in r.taskTemplates" :key="i" class="task-tpl">
              <span class="prio-badge-small" :class="`prio-${tpl.priority.toLowerCase()}`">{{ tpl.priority }}</span>
              <span class="tpl-title">{{ tpl.title }}</span>
              <span class="tpl-owner">{{ tpl.owner }} · {{ tpl.channel }}</span>
            </div>
          </div>
        </div>

        <div class="runbook-actions">
          <v-btn
            color="warning"
            :disabled="!store.selectedEvent"
            size="small"
            variant="flat"
            @click="loadRunbook(r)"
          >
            {{ store.selectedEvent ? 'Load to Current Event Dispatch' : 'Please Select Event First' }}
          </v-btn>
          <v-btn
            size="small"
            variant="outlined"
            @click="showStepsDialog(r)"
          >
            View Details
          </v-btn>
        </div>
      </div>

      <div v-if="store.runbooks.length === 0" class="empty-state">
        <p>No response playbooks available</p>
      </div>
    </div>

    <v-dialog v-model="stepsDialog" max-width="680">
      <v-card rounded="xl">
        <v-card-title class="dialog-title">{{ activeRunbook?.title }}</v-card-title>
        <v-card-text>
          <p class="dialog-desc">{{ activeRunbook?.desc }}</p>
          <div class="dialog-steps">
            <h4>Operation Steps</h4>
            <ol>
              <li v-for="(step, i) in activeRunbook?.steps" :key="i">{{ step }}</li>
            </ol>
          </div>
          <div v-if="activeRunbook?.taskTemplates" class="dialog-templates">
            <h4>Task Templates</h4>
            <div v-for="(tpl, i) in activeRunbook.taskTemplates" :key="i" class="dialog-tpl-item">
              <span class="prio-badge-small" :class="`prio-${tpl.priority.toLowerCase()}`">{{ tpl.priority }}</span>
              <span>{{ tpl.title }} —— {{ tpl.owner }} · {{ tpl.channel }}</span>
            </div>
          </div>
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn variant="tonal" @click="stepsDialog = false">Close</v-btn>
          <v-btn
            v-if="activeRunbook"
            color="warning"
            :disabled="!store.selectedEvent"
            variant="flat"
            @click="loadRunbook(activeRunbook); stepsDialog = false"
          >
            Load to Dispatch
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </div>
</template>

<script setup>
  import { ref } from 'vue'
  import { useIncidentCommandStore } from '@/apps/incident-command/stores/incidentCommand'

  const emit = defineEmits(['load-runbook'])
  const store = useIncidentCommandStore()
  const stepsDialog = ref(false)
  const activeRunbook = ref(null)

  function severityClass (sev) {
    return { I: 'sev-I', II: 'sev-II', III: 'sev-III', IV: 'sev-IV' }[sev] || 'sev-IV'
  }

  function showStepsDialog (r) {
    activeRunbook.value = r
    stepsDialog.value = true
  }

  function loadRunbook (r) {
    if (!store.selectedEvent) {
      store.error = 'Please select an event in the top bar first.'
      return
    }
    store.loadRunbookIntoDispatch(r.id)
    emit('load-runbook')
  }
</script>

<style scoped>
.runbooks-page {
  padding: 4px;
}
.page-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 20px;
}
.header-left h1 {
  font-size: 1.3rem;
  font-weight: 800;
  color: #f0f7ff;
  margin: 0;
}
.subtitle {
  font-size: 0.84rem;
  color: #8a9fb5;
  margin: 4px 0 0;
}
.header-right {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 0.84rem;
}
.current-event-label { color: #8a9fb5; }
.current-event-name { color: #ffd493; font-weight: 700; }
.runbook-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(380px, 1fr));
  gap: 16px;
}
.runbook-card {
  border-radius: 14px;
  border: 1px solid rgba(255,255,255,0.08);
  background: rgba(12,28,48,0.85);
  padding: 20px;
  transition: all 0.2s;
}
.runbook-card:hover {
  border-color: rgba(255,122,24,0.3);
  box-shadow: 0 8px 30px rgba(0,0,0,0.3);
}
.card-top {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 10px;
}
.severity-chip {
  padding: 3px 10px;
  border-radius: 999px;
  font-size: 0.72rem;
  font-weight: 800;
  white-space: nowrap;
}
.sev-I { background: rgba(220,38,38,0.2); color: #ff6b6b; border: 1px solid rgba(220,38,38,0.3); }
.sev-II { background: rgba(255,122,24,0.2); color: #ffa726; border: 1px solid rgba(255,122,24,0.3); }
.sev-III { background: rgba(255,193,7,0.2); color: #ffd54f; border: 1px solid rgba(255,193,7,0.3); }
.sev-IV { background: rgba(33,150,243,0.2); color: #64b5f6; border: 1px solid rgba(33,150,243,0.3); }
.runbook-title {
  font-size: 1rem;
  font-weight: 800;
  color: #f0f7ff;
  margin: 0;
}
.runbook-desc {
  font-size: 0.82rem;
  color: #8a9fb5;
  margin: 0 0 14px;
  line-height: 1.5;
}
.runbook-section {
  margin-bottom: 14px;
}
.runbook-section h4 {
  font-size: 0.76rem;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: rgba(215,235,255,0.95);
  margin: 0 0 8px;
  font-weight: 900;
}
.step-list {
  padding-left: 20px;
  margin: 0;
}
.step-list li {
  font-size: 0.82rem;
  color: #c8ddf0;
  margin-bottom: 6px;
  line-height: 1.5;
}
.task-template-list {
  display: grid;
  gap: 6px;
}
.task-tpl {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 10px;
  border-radius: 8px;
  background: rgba(255,255,255,0.04);
  font-size: 0.8rem;
}
.prio-badge-small {
  font-size: 0.65rem;
  padding: 1px 6px;
  border-radius: 4px;
  font-weight: 800;
}
.prio-p0 { background: rgba(220,38,38,0.7); color: #fff; }
.prio-p1 { background: rgba(255,152,0,0.7); color: #fff; }
.prio-p2 { background: rgba(33,150,243,0.5); color: #fff; }
.prio-p3 { background: rgba(158,158,158,0.5); color: #fff; }
.tpl-title { font-weight: 600; color: #f0f7ff; }
.tpl-owner { color: #8a9fb5; margin-left: auto; font-size: 0.72rem; }
.runbook-actions {
  display: flex;
  gap: 8px;
  margin-top: 4px;
}
.empty-state {
  text-align: center;
  padding: 60px 0;
  color: #8a9fb5;
  grid-column: 1 / -1;
}

:deep(.v-dialog .v-card) {
  background: rgba(12,28,48,0.98) !important;
  border: 1px solid rgba(255,255,255,0.1);
}
.dialog-title {
  font-weight: 900 !important;
  color: #f0f7ff !important;
  padding: 18px 20px 10px !important;
}
.dialog-desc {
  color: #8a9fb5;
  font-size: 0.84rem;
  margin: 0 0 16px;
}
.dialog-steps h4, .dialog-templates h4 {
  font-size: 0.76rem;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: rgba(215,235,255,0.95);
  margin: 0 0 8px;
  font-weight: 900;
}
.dialog-steps ol {
  padding-left: 20px;
  margin: 0 0 16px;
}
.dialog-steps li {
  font-size: 0.84rem;
  color: #c8ddf0;
  margin-bottom: 8px;
  line-height: 1.6;
}
.dialog-tpl-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 0;
  font-size: 0.82rem;
  color: #f0f7ff;
  border-bottom: 1px solid rgba(255,255,255,0.06);
}
@media (max-width: 768px) {
  .runbooks-grid { grid-template-columns: 1fr; }
  .runbook-card { padding: 12px; }
  .runbook-card__title { font-size: 14px; }
  .runbook-card__desc { font-size: 11px; }
  .runbook-card__actions { flex-direction: column; }
  .dialog-steps ol { padding-left: 16px; }
}
@media (max-width: 375px) {
  .runbook-card { padding: 8px; }
  .runbook-card__title { font-size: 12px; }
  .runbook-card__desc { font-size: 10px; }
  .runbook-card__actions { gap: 4px; }
  .runbook-card__actions button { font-size: 11px; padding: 6px 10px; }
}
</style>
