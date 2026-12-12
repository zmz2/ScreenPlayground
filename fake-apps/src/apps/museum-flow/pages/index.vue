<template>
  <MuseumFlowShell title="Operations Overview">
    <v-row dense>
      <v-col cols="12" lg="8">
        <v-card class="mf-surface" elevation="0" rounded="xl">
          <v-card-title class="mf-title">
            Overview KPI
            <span class="mf-sub">Key Metrics and Quick Navigation</span>
          </v-card-title>
          <v-card-text>
            <v-row dense>
              <v-col
                v-for="kpi in store.kpiTiles"
                :key="kpi.id"
                cols="12"
                md="4"
                sm="6"
              >
                <TechKpiTile
                  :hint="kpi.hint"
                  :label="kpi.label"
                  :tone="kpi.tone"
                  :value="kpi.value"
                  @click="router.push(kpi.to)"
                />
              </v-col>
            </v-row>

            <v-divider class="my-4" />

            <div class="quick">
              <div class="quick-left">
                <div class="quick-title">Todo Overview</div>
                <div class="quick-metrics">
                  <div class="metric">
                    <div class="k">Open</div>
                    <div class="v">{{ store.todoOpen.length }}</div>
                    <div class="h">Sorted by severity</div>
                  </div>
                  <div class="metric">
                    <div class="k">Capacity Alerts</div>
                    <div class="v">{{ store.zoneAlerts.length }}</div>
                    <div class="h">Zones exceeding threshold</div>
                  </div>
                  <div class="metric">
                    <div class="k">Exhibit Faults</div>
                    <div class="v">{{ store.exhibitHealthCounts['Fault'] || 0 }}</div>
                    <div class="h">Requires immediate attention</div>
                  </div>
                  <div class="metric">
                    <div class="k">Open Work Orders</div>
                    <div class="v">{{ store.openWorkOrderCount }}</div>
                    <div class="h">Pending/Processing/Pending Review</div>
                  </div>
                </div>
              </div>
              <div class="quick-right">
                <div class="quick-title">Quick Access</div>
                <div class="quick-buttons">
                  <v-btn color="primary" variant="flat" @click="router.push('/apps/museum-flow/capacity')">Capacity Thresholds</v-btn>
                  <v-btn color="primary" variant="tonal" @click="router.push('/apps/museum-flow/tour-batch')">Tour Batches</v-btn>
                  <v-btn color="primary" variant="tonal" @click="router.push('/apps/museum-flow/exhibit-health')">Exhibit Health</v-btn>
                  <v-btn color="warning" variant="tonal" @click="router.push('/apps/museum-flow/drill-score')">Drill Rectification</v-btn>
                </div>
              </div>
            </div>
          </v-card-text>
        </v-card>
      </v-col>

      <v-col cols="12" lg="4">
        <v-card class="mf-surface" elevation="0" rounded="xl">
          <v-card-title class="mf-title">
            Todo and Alerts
            <span class="mf-sub">Push things forward from here</span>
            <v-spacer />
            <v-btn color="primary" size="small" variant="tonal" data-testid="mf-add-todo-btn" @click="showAddForm = true">+ Add</v-btn>
          </v-card-title>
          <v-card-text>
            <div v-if="showAddForm" class="todo-form">
              <h4>Add Todo</h4>
              <div class="form-grid">
                <label class="form-field">
                  <span>Title</span>
                  <input v-model="form.title" placeholder="e.g. Check Zone B display cabinet" type="text" data-testid="mf-todo-title">
                </label>
                <label class="form-field">
                  <span>Due Date</span>
                  <input v-model="form.dueAt" type="date" data-testid="mf-todo-due">
                </label>
                <label class="form-field">
                  <span>Severity</span>
                  <select v-model="form.severity" data-testid="mf-todo-severity">
                    <option value="info">Info</option>
                    <option value="warning">Warning</option>
                    <option value="critical">Critical</option>
                  </select>
                </label>
                <label class="form-field">
                  <span>Action Label</span>
                  <input v-model="form.action" placeholder="e.g. Handle immediately" type="text" data-testid="mf-todo-action">
                </label>
                <label class="form-field form-field--wide">
                  <span>Tags (comma-separated)</span>
                  <input v-model="form.tags" placeholder="e.g. safety,inspection" type="text" data-testid="mf-todo-tags">
                </label>
              </div>
              <div class="form-actions">
                <v-btn size="small" variant="tonal" @click="showAddForm = false">Cancel</v-btn>
                <v-btn color="primary" size="small" variant="flat" data-testid="mf-todo-create" @click="createTodo">Create</v-btn>
              </div>
            </div>

            <div v-if="store.todoTop.length > 0" class="todo">
              <div v-for="item in store.todoTop.slice(0, 7)" :key="item.id" class="todo-item">
                <div class="todo-main">
                  <div class="todo-title">{{ item.title }}</div>
                  <div class="todo-meta">
                    <StatusPill :tone="pillTone(item.severity)">{{ labelFor(item.severity) }}</StatusPill>
                    <span class="due">{{ item.dueAt }}</span>
                    <v-chip
                      v-for="tag in item.tags"
                      :key="tag"
                      class="mf-chip"
                      size="x-small"
                      variant="flat"
                    >{{ tag }}</v-chip>
                  </div>
                </div>
                <div class="todo-actions">
                  <v-btn
                    color="primary"
                    :loading="markingId === item.id"
                    size="small"
                    variant="flat"
                    @click="router.push(item.path)"
                  >{{ item.action }}</v-btn>
                  <v-btn :loading="markingId === item.id" size="small" variant="tonal" @click="handleMarkDone(item.id)">Done</v-btn>
                </div>
              </div>
            </div>
            <div v-else class="empty">
              No todos currently, or you have completed all of them.
            </div>

            <v-divider class="my-4" />

            <div class="feed-title">Latest Updates</div>
            <div class="feed">
              <div v-for="line in (store.activity || []).slice(0, 8)" :key="line.id" class="feed-line">
                <span class="time mono">{{ line.at }}</span>
                <span class="badge" :class="`b-${line.level}`" />
                <span class="text">{{ line.text }}</span>
              </div>
            </div>
          </v-card-text>
        </v-card>
      </v-col>
    </v-row>
  </MuseumFlowShell>
</template>

<script setup>
  import { onMounted, ref } from 'vue'
  import { useRouter } from 'vue-router'
  import MuseumFlowShell from '@/apps/museum-flow/components/MuseumFlowShell.vue'
  import StatusPill from '@/apps/museum-flow/components/StatusPill.vue'
  import TechKpiTile from '@/apps/museum-flow/components/TechKpiTile.vue'
  import { useMuseumFlowProStore } from '@/apps/museum-flow/stores/museumFlowPro'

  const store = useMuseumFlowProStore()
  const router = useRouter()
  const markingId = ref(null)
  const showAddForm = ref(false)
  const form = ref({
    title: '',
    dueAt: '',
    severity: 'warning',
    action: 'Handle immediately',
    tags: '',
    path: '/apps/museum-flow/drill-score',
  })

  function createTodo () {
    if (!form.value.title.trim()) {
      store.toast('Please fill in the title', 'warning')
      return
    }

    store.createTodo({
      title: form.value.title.trim(),
      dueAt: form.value.dueAt || 'This week',
      severity: form.value.severity,
      action: form.value.action || 'Handle',
      tags: form.value.tags
        .split(/[,，]/)
        .map(t => t.trim())
        .filter(Boolean),
      path: form.value.path,
    })

    showAddForm.value = false
    form.value = {
      title: '',
      dueAt: '',
      severity: 'warning',
      action: 'Handle immediately',
      tags: '',
      path: '/apps/museum-flow/drill-score',
    }
    store.toast('Todo created', 'success')
  }

  function pillTone (sev) {
    if (sev === 'critical') return 'critical'
    if (sev === 'warning') return 'warning'
    if (sev === 'info') return 'info'
    return 'ok'
  }

  function labelFor (sev) {
    if (sev === 'critical') return 'Critical'
    if (sev === 'warning') return 'Warning'
    if (sev === 'info') return 'Info'
    return 'Normal'
  }

  function handleMarkDone (todoId) {
    markingId.value = todoId
    const result = store.markTodoDone(todoId, true)
    if (result === undefined) {
      store.toast('Todo item not found', 'error')
    }
    setTimeout(() => {
      markingId.value = null
    }, 400)
  }

  onMounted(() => {
    store.bootstrap()
    store.viewOverview()
  })
</script>

<style scoped>
.mf-surface {
  border: 1px solid rgba(42, 109, 255, 0.12);
  background: rgba(22, 33, 62, 0.72);
  backdrop-filter: blur(12px);
}

.mf-title {
  font-weight: 900;
  color: rgba(224, 231, 255, 0.95);
  display: flex;
  align-items: baseline;
  gap: 10px;
}

.mf-sub {
  font-size: 12px;
  font-weight: 600;
  color: rgba(176, 190, 218, 0.7);
}

.quick {
  display: grid;
  grid-template-columns: 1.6fr 1fr;
  gap: 14px;
}

.quick-title {
  font-size: 12px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: rgba(176, 190, 218, 0.7);
  margin-bottom: 8px;
}

.quick-metrics {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.metric {
  border-radius: 14px;
  padding: 12px 12px 10px;
  border: 1px solid rgba(42, 109, 255, 0.1);
  background: linear-gradient(135deg, rgba(26, 42, 78, 0.8), rgba(22, 33, 62, 0.9));
  backdrop-filter: blur(8px);
}

.metric .k {
  font-size: 12px;
  color: rgba(176, 190, 218, 0.75);
  margin-bottom: 6px;
}

.metric .v {
  font-size: 22px;
  font-weight: 900;
  color: rgba(224, 231, 255, 0.95);
  line-height: 1.1;
}

.metric .h {
  font-size: 12px;
  color: rgba(176, 190, 218, 0.6);
  margin-top: 6px;
}

.quick-buttons {
  display: grid;
  gap: 8px;
}

.todo {
  display: grid;
  gap: 10px;
}

.todo-item {
  border-radius: 16px;
  border: 1px solid rgba(42, 109, 255, 0.1);
  padding: 12px;
  background: linear-gradient(135deg, rgba(26, 42, 78, 0.75), rgba(22, 33, 62, 0.85));
  backdrop-filter: blur(8px);
  position: relative;
  transition: border-color 120ms ease, box-shadow 120ms ease;
}

.todo-item::before {
  content: '';
  position: absolute;
  left: 0;
  top: 50%;
  transform: translateY(-50%);
  width: 4px;
  height: 0;
  background: var(--mf-pro-blue, #2A6DFF);
  border-radius: 0 3px 3px 0;
  transition: height 120ms ease;
}

.todo-item:hover::before {
  height: 60%;
}

.todo-item.done {
  opacity: 0.55;
}

.todo-item.done .todo-title {
  text-decoration: line-through;
}

.todo-title {
  font-weight: 800;
  color: rgba(224, 231, 255, 0.92);
  font-size: 13px;
  line-height: 1.35;
}

.todo-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
  margin-top: 10px;
}

.due {
  font-size: 12px;
  color: rgba(176, 190, 218, 0.65);
}

.mf-chip {
  background: rgba(42, 109, 255, 0.15);
  color: rgba(176, 190, 218, 0.8);
}

.todo-actions {
  margin-top: 10px;
  display: flex;
  gap: 8px;
}

.empty {
  padding: 14px 2px;
  color: rgba(176, 190, 218, 0.6);
  font-size: 13px;
}

.feed-title {
  font-weight: 900;
  color: rgba(224, 231, 255, 0.88);
  margin-bottom: 10px;
}

.feed {
  display: grid;
  gap: 8px;
}

.feed-line {
  display: grid;
  grid-template-columns: auto auto 1fr;
  align-items: center;
  gap: 10px;
  padding: 8px 10px;
  border-radius: 12px;
  border: 1px solid rgba(42, 109, 255, 0.08);
  background: rgba(22, 33, 62, 0.6);
}

.mono {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace;
}

.time {
  font-size: 12px;
  color: rgba(176, 190, 218, 0.6);
}

.badge {
  width: 10px;
  height: 10px;
  border-radius: 3px;
  background: var(--mf-pro-blue, #2A6DFF);
}

.b-warning {
  background: var(--mf-pro-orange, #FF8C42);
}

.b-critical {
  background: var(--mf-pro-red, #FF5252);
}

.text {
  font-size: 12px;
  color: rgba(176, 190, 218, 0.8);
}

.todo-form {
  border-radius: 16px;
  padding: 14px;
  margin-bottom: 12px;
  border: 1px dashed rgba(42, 109, 255, 0.25);
  background: rgba(42, 109, 255, 0.06);
}

.todo-form h4 {
  margin: 0 0 12px;
  font-size: 15px;
  font-weight: 800;
  color: rgba(224, 231, 255, 0.9);
}

.form-grid {
  display: grid;
  gap: 10px;
  grid-template-columns: 1fr 1fr;
}

.form-field {
  display: grid;
  gap: 4px;
}

.form-field--wide {
  grid-column: 1 / -1;
}

.form-field span {
  font-size: 12px;
  color: rgba(176, 190, 218, 0.7);
  font-weight: 600;
}

.form-field input,
.form-field select {
  border: 1px solid rgba(42, 109, 255, 0.15);
  border-radius: 10px;
  padding: 8px 10px;
  background: rgba(15, 23, 36, 0.7);
  color: rgba(224, 231, 255, 0.9);
  font: inherit;
  font-size: 13px;
}

.form-field input:focus,
.form-field select:focus {
  outline: none;
  border-color: var(--mf-pro-blue, #2A6DFF);
  box-shadow: 0 0 0 2px rgba(42, 109, 255, 0.2);
}

.form-actions {
  display: flex;
  gap: 8px;
  justify-content: flex-end;
  margin-top: 12px;
}

@media (max-width: 600px) {
  .form-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 960px) {
  .quick {
    grid-template-columns: 1fr;
  }
}
</style>
