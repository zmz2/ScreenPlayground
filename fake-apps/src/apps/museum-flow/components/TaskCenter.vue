<template>
  <div class="task-center">
    <div class="task-header">
      <h3 class="task-title">Task Center</h3>
      <div class="task-tabs">
        <span
          v-for="tab in tabs"
          :key="tab.key"
          class="tab"
          :class="{ active: activeTab === tab.key }"
          @click="activeTab = tab.key"
        >
          {{ tab.label }}
          <span v-if="tab.count" class="tab-badge">{{ tab.count }}</span>
        </span>
      </div>
    </div>

    <div class="task-list">
      <div v-for="task in filteredTasks" :key="task.id" class="task-item" :class="task.type">
        <div class="task-main" @click="toggleTaskStatus(task)">
          <div class="task-status-dot" :class="task.status" />
          <div class="task-content">
            <div class="task-title-text">
              <span class="task-type-tag" :class="task.type">{{ typeLabel(task.type) }}</span>
              {{ task.title }}
            </div>
            <div class="task-meta">
              <span v-if="task.priority" class="priority-tag" :class="task.priority">{{ task.priority }}</span>
              <span v-if="task.owner" class="task-owner">{{ task.owner }}</span>
              <span v-if="task.dueAt" class="task-due">Due: {{ task.dueAt }}</span>
              <span v-for="tag in (task.tags || []).slice(0, 2)" :key="tag" class="task-tag">{{ tag }}</span>
            </div>
          </div>
        </div>
        <div class="task-actions">
          <v-btn
            v-if="task.status !== 'completed'"
            color="primary"
            size="small"
            variant="tonal"
            @click.stop="advanceTask(task)"
          >
            Advance
          </v-btn>
          <v-btn
            v-if="task.action && task.path"
            size="small"
            variant="text"
            @click.stop="router.push(task.path)"
          >
            {{ task.action }}
          </v-btn>
        </div>
      </div>

      <div v-if="filteredTasks.length === 0" class="task-empty">
        <v-icon color="success" icon="mdi-check-circle-outline" size="32" />
        <p>No tasks yet</p>
      </div>
    </div>
  </div>
</template>

<script setup>
  import { computed, ref } from 'vue'
  import { useRouter } from 'vue-router'
  import { useMuseumFlowProStore } from '@/apps/museum-flow/stores/museumFlowPro'

  const router = useRouter()
  const store = useMuseumFlowProStore()
  const activeTab = ref('all')

  const tabs = computed(() => {
    return [
      { key: 'all', label: 'All', count: store.unifiedTasks.filter(t => t.status !== 'completed').length },
      { key: 'todo', label: 'To Do', count: store.unifiedTasks.filter(t => t.type === 'todo' && t.status !== 'completed').length },
      { key: 'workOrder', label: 'Work Order', count: store.unifiedTasks.filter(t => t.type === 'workOrder' && t.status !== 'completed').length },
      { key: 'corrective', label: 'Rectification', count: store.unifiedTasks.filter(t => t.type === 'corrective' && t.status !== 'completed').length },
    ]
  })

  const filteredTasks = computed(() => {
    let tasks = store.unifiedTasks.filter(t => t.status !== 'completed')
    if (activeTab.value !== 'all') {
      tasks = tasks.filter(t => t.type === activeTab.value)
    }
    return tasks.sort((a, b) => {
      const severityOrder = { critical: 0, warning: 1, info: 2, success: 3 }
      return (severityOrder[a.severity] ?? 3) - (severityOrder[b.severity] ?? 3)
    }).slice(0, 10)
  })

  function typeLabel (type) {
    return { todo: 'To Do', workOrder: 'Work Order', corrective: 'Rectification' }[type] || type
  }

  function advanceTask (task) {
    switch (task.type) {
      case 'todo': {
        store.toggleTodo(task.id)

        break
      }
      case 'workOrder': {
        store.advanceWorkOrder(task.id)

        break
      }
      case 'corrective': {
        store.advanceRectification(task.id)

        break
      }
    // No default
    }
  }

  function toggleTaskStatus (task) {
    if (task.type === 'todo') {
      store.toggleTodo(task.id)
    }
  }
</script>

<style scoped>
.task-center {
  border: 1px solid rgba(17, 24, 39, 0.1);
  background: rgba(255, 255, 255, 0.9);
  border-radius: 16px;
  overflow: hidden;
}

.task-header {
  padding: 14px 16px;
  background: linear-gradient(180deg, rgba(248, 250, 252, 0.9), rgba(255, 255, 255, 0.95));
  border-bottom: 1px solid rgba(17, 24, 39, 0.08);
}

.task-title {
  margin: 0 0 10px;
  font-weight: 800;
  font-size: 14px;
  color: rgba(17, 24, 39, 0.9);
}

.task-tabs {
  display: flex;
  gap: 6px;
}

.tab {
  padding: 4px 10px;
  border-radius: 12px;
  font-size: 12px;
  cursor: pointer;
  color: rgba(17, 24, 39, 0.6);
  transition: all 150ms ease;
  display: flex;
  align-items: center;
  gap: 4px;
}

.tab:hover {
  background: rgba(30, 136, 229, 0.08);
}

.tab.active {
  background: rgba(30, 136, 229, 0.15);
  color: rgba(30, 136, 229, 0.95);
  font-weight: 700;
}

.tab-badge {
  background: rgba(255, 82, 82, 0.9);
  color: #fff;
  border-radius: 10px;
  padding: 1px 6px;
  font-size: 10px;
  font-weight: 700;
}

.task-list {
  max-height: 320px;
  overflow-y: auto;
  padding: 4px;
}

.task-item {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 10px;
  border-radius: 10px;
  transition: background 120ms ease;
  border-bottom: 1px solid rgba(17, 24, 39, 0.04);
}

.task-item:hover {
  background: rgba(248, 250, 252, 0.8);
}

.task-item:last-child {
  border-bottom: none;
}

.task-status-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  margin-top: 6px;
  flex-shrink: 0;
}

.task-status-dot.pending { background: #ff5252; }
.task-status-dot.inProgress { background: #ff9800; }
.task-status-dot.reviewing { background: #2196f3; }
.task-status-dot.completed { background: #4caf50; }

.task-content {
  flex: 1;
  min-width: 0;
}

.task-title-text {
  font-size: 13px;
  color: rgba(17, 24, 39, 0.85);
  font-weight: 600;
  margin-bottom: 4px;
}

.task-type-tag {
  display: inline-block;
  padding: 1px 6px;
  border-radius: 4px;
  font-size: 10px;
  font-weight: 700;
  margin-right: 6px;
}

.task-type-tag.todo { background: rgba(33, 150, 243, 0.15); color: #1976d2; }
.task-type-tag.workOrder { background: rgba(255, 152, 0, 0.15); color: #e65100; }
.task-type-tag.corrective { background: rgba(156, 39, 176, 0.15); color: #7b1fa2; }

.task-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  align-items: center;
  font-size: 11px;
  color: rgba(17, 24, 39, 0.5);
}

.priority-tag {
  padding: 1px 5px;
  border-radius: 3px;
  font-weight: 700;
  font-size: 10px;
}

.priority-tag.P0 { background: rgba(255, 82, 82, 0.2); color: #d32f2f; }
.priority-tag.P1 { background: rgba(255, 152, 0, 0.2); color: #e65100; }
.priority-tag.P2 { background: rgba(33, 150, 243, 0.15); color: #1976d2; }
.priority-tag.P3 { background: rgba(76, 175, 80, 0.15); color: #2e7d32; }

.task-tag {
  padding: 1px 4px;
  background: rgba(17, 24, 39, 0.06);
  border-radius: 3px;
  font-size: 10px;
}

.task-actions {
  display: flex;
  gap: 4px;
  flex-shrink: 0;
}

.task-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  padding: 24px;
  color: rgba(17, 24, 39, 0.5);
}

@media (max-width: 960px) {
  .task-item {
    flex-direction: column;
  }
  .task-actions {
    align-self: flex-end;
  }
}
</style>
