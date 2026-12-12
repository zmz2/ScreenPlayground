<template>
  <CarbonOpsShell>
    <div class="page-collaboration">
      <div class="page-header">
        <h2 class="section-title">Collaboration Escort</h2>
        <v-spacer />
        <v-btn color="cyan" size="small" variant="outlined" @click="showTaskDialog = true">Assign Task</v-btn>
      </div>

      <div class="card mb-3">
        <div class="card-title">Role Workshop</div>
        <v-row dense>
          <v-col v-for="role in roles" :key="role.name" cols="12" md="4">
            <div class="role-card" :class="'role-' + role.role">
              <div class="role-header">
                <v-avatar :color="role.color" size="32"><v-icon color="white" size="18">{{ role.icon }}</v-icon></v-avatar>
                <div class="role-info">
                  <div class="role-name">{{ role.name }}</div>
                  <div class="role-title">{{ role.title }}</div>
                </div>
              </div>
              <div class="role-stats">
                <div class="rs-item">
                  <span class="rs-label">Pending</span>
                  <span class="rs-value" :class="role.role === 'verifier' ? 'text-amber' : 'text-cyan'">{{ role.pending }}</span>
                </div>
                <div class="rs-item">
                  <span class="rs-label">Completed</span>
                  <span class="rs-value text-green">{{ role.completed }}</span>
                </div>
                <div class="rs-item">
                  <span class="rs-label">Overdue</span>
                  <span class="rs-value text-red">{{ role.overdue }}</span>
                </div>
              </div>
            </div>
          </v-col>
        </v-row>
      </div>

      <div class="card mb-3">
        <div class="card-title">Task Board</div>
        <v-table class="cn-table" density="compact">
          <thead>
            <tr><th>Task ID</th><th>Title</th><th>Assignee</th><th>Priority</th><th>Due Date</th><th>Status</th></tr>
          </thead>
          <tbody>
            <tr v-for="task in tasks" :key="task.id">
              <td class="mono">{{ task.id }}</td>
              <td>{{ task.title }}</td>
              <td>{{ task.assignee }}</td>
              <td><v-chip :color="priorityColor(task.priority)" size="x-small" variant="flat">{{ task.priority }}</v-chip></td>
              <td class="mono">{{ task.dueDate }}</td>
              <td><v-chip :color="taskStatusColor(task.status)" size="x-small" variant="flat">{{ task.status }}</v-chip></td>
            </tr>
            <tr v-if="tasks.length === 0">
              <td class="empty-cell" colspan="6">No tasks</td>
            </tr>
          </tbody>
        </v-table>
      </div>

      <div class="card">
        <div class="card-title">Collaboration Log</div>
        <v-list density="compact" max-height="300" style="overflow-y:auto;">
          <v-list-item v-for="(entry, idx) in collabLog" :key="idx" :subtitle="entry.message">
            <template #prepend>
              <v-avatar :color="entry.type === 'task' ? 'cyan' : entry.type === 'status' ? 'amber' : 'green'" size="24">
                <v-icon color="white" size="14">{{ entry.type === 'task' ? 'mdi-plus' : entry.type === 'status' ? 'mdi-alert' : 'mdi-check' }}</v-icon>
              </v-avatar>
            </template>
            <v-list-item-title class="text-caption">{{ entry.ts }}</v-list-item-title>
          </v-list-item>
          <v-list-item v-if="collabLog.length === 0" subtitle="No logs" />
        </v-list>
      </div>

      <v-dialog v-model="showTaskDialog" max-width="450">
        <v-card>
          <v-card-title class="text-cyan">Assign New Task</v-card-title>
          <v-card-text>
            <v-text-field v-model="taskForm.title" density="compact" label="Task Title" />
            <v-select v-model="taskForm.assignee" density="compact" :items="roleNames" label="Assign to" />
            <v-select v-model="taskForm.priority" density="compact" :items="['High', 'Medium', 'Low']" label="Priority" />
            <v-text-field v-model="taskForm.dueDate" density="compact" label="Due Date" type="date" />
          </v-card-text>
          <v-card-actions>
            <v-spacer /><v-btn text @click="showTaskDialog = false">Cancel</v-btn>
            <v-btn color="cyan" @click="createTask">Assign</v-btn>
          </v-card-actions>
        </v-card>
      </v-dialog>
    </div>
  </CarbonOpsShell>
</template>

<script setup>
  import { computed, onMounted, ref } from 'vue'
  import CarbonOpsShell from '@/apps/carbon-ops/components/CarbonOpsShell.vue'
  import { useCarbonOpsStore } from '@/apps/carbon-ops/stores/carbonOps'

  const store = useCarbonOpsStore()
  const showTaskDialog = ref(false)
  const taskForm = ref({ title: '', assignee: 'Data Entry', priority: 'Medium', dueDate: '' })

  const roles = computed(() => [
    { name: 'Data Entry', title: 'Responsible for ledger entry and correction submission', role: 'entry', color: 'cyan', icon: 'mdi-pencil', pending: 3, completed: 12, overdue: 0 },
    { name: 'Verifier', title: 'Responsible for ledger verification and nonconformity handling', role: 'verifier', color: 'amber', icon: 'mdi-shield-check', pending: 2, completed: 8, overdue: 1 },
    { name: 'Admin', title: 'Responsible for factor management and approval', role: 'admin', color: 'purple', icon: 'mdi-cog', pending: 1, completed: 15, overdue: 0 },
  ])

  const roleNames = computed(() => roles.value.map(r => r.name))

  const tasks = computed(() => store.collabTasks || [])
  const collabLog = computed(() => store.collabLog || [])

  function priorityColor (p) {
    return { High: 'red', Medium: 'amber', Low: 'green' }[p] || 'grey'
  }
  function taskStatusColor (s) {
    return { 'Pending': 'blue', 'In Progress': 'amber', 'Completed': 'green', 'Closed': 'grey' }[s] || 'grey'
  }

  function createTask () {
    const task = {
      id: 'T-' + String((tasks.value.length + 1)).padStart(3, '0'),
      title: taskForm.value.title,
      assignee: taskForm.value.assignee,
      priority: taskForm.value.priority,
      dueDate: taskForm.value.dueDate,
      status: 'Pending',
    }
    if (!store.collabTasks) store.collabTasks = []
    store.collabTasks.push(task)
    if (!store.collabLog) store.collabLog = []
    store.collabLog.unshift({
      type: 'task',
      message: `Task ${task.id} assigned: ${task.title} → ${task.assignee}`,
      ts: new Date().toLocaleString('en-US'),
    })
    showTaskDialog.value = false
    taskForm.value = { title: '', assignee: 'Data Entry', priority: 'Medium', dueDate: '' }
  }

  onMounted(() => store.bootstrap())
</script>

<style scoped>
.page-collaboration { max-width: 1200px; margin: 0 auto; }
.page-header { display: flex; align-items: center; margin-bottom: 16px; }
.section-title { font-size: 18px; font-weight: 800; color: #E2E8F0; margin: 0; }
.card { background: #161B22; border: 1px solid rgba(45,212,191,0.1); border-radius: 10px; padding: 14px; }
.mb-3 { margin-bottom: 12px; }
.card-title { font-size: 13px; font-weight: 700; color: #2DD4BF; margin-bottom: 10px; }
.role-card { background: #0D1117; border: 1px solid #21262D; border-radius: 8px; padding: 12px; }
.role-header { display: flex; align-items: center; gap: 10px; margin-bottom: 10px; }
.role-info { flex: 1; }
.role-name { font-size: 13px; font-weight: 700; color: #E2E8F0; }
.role-title { font-size: 11px; color: #6B7280; }
.role-stats { display: flex; gap: 12px; }
.rs-item { flex: 1; text-align: center; background: #161B22; border-radius: 6px; padding: 6px; }
.rs-label { font-size: 10px; color: #6B7280; display: block; }
.rs-value { font-size: 14px; font-weight: 700; }
.mono { font-family: 'JetBrains Mono', monospace; font-size: 12px; }
.cn-table { color: #C9D1D9; }
.cn-table :deep(thead th) { color: #8B949E !important; font-size: 11px; font-weight: 600; background: #0D1117; }
.cn-table :deep(tbody td) { font-size: 12px; border-color: #21262D; }
.empty-cell { color: #6B7280; text-align: center; padding: 20px !important; }
.text-cyan { color: #2DD4BF; } .text-green { color: #4ADE80; } .text-amber { color: #F59E0B; } .text-red { color: #EF4444; } .text-purple { color: #A855F7; }
</style>
