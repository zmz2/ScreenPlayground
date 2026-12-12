<template>
  <GrantReviewShell subtitle="Expert Information Maintenance and Assignment Management" title="Expert Library">
    <main class="grant-review-content" data-testid="grant-review-experts">
      <!-- Toolbar -->
      <section class="grant-review-card">
        <div class="experts-toolbar">
          <div class="toolbar-left">
            <input
              v-model="keyword"
              class="grant-review-input"
              data-testid="gr-experts-search"
              placeholder="Search by name, field or institution"
              type="text"
            >
            <select v-model="statusFilter" class="grant-review-select" data-testid="gr-experts-status-filter">
              <option value="all">All Status</option>
              <option value="normal">Normal</option>
              <option value="avoiding">Avoiding</option>
              <option value="busy">Busy</option>
            </select>
          </div>
          <button
            class="grant-review-btn grant-review-btn--primary"
            data-testid="gr-experts-add"
            @click="showAddDialog = true"
          >
            Add Expert
          </button>
        </div>

        <!-- Expert List -->
        <div class="experts-table-wrapper">
          <table class="experts-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Name</th>
                <th>Field</th>
                <th>Institution</th>
                <th>Title</th>
                <th>Current Load</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="expert in filteredExperts"
                :key="expert.id"
                :class="{ active: expert.id === store.selectedExpertId }"
                :data-testid="`gr-expert-row-${expert.id}`"
                @click="store.selectExpert(expert.id)"
              >
                <td class="mono">{{ expert.id }}</td>
                <td><strong>{{ expert.name }}</strong></td>
                <td>{{ expertFields(expert).join(' / ') }}</td>
                <td>{{ expert.institution }}</td>
                <td>{{ expert.title }}</td>
                <td>
                  <span class="load-badge" :class="{ 'load-high': expert.currentLoad >= 3 }">
                    {{ expert.currentLoad }}
                  </span>
                </td>
                <td>
                  <span class="status-tag" :class="`status-${expert.status}`">
                    {{ statusLabel(expert.status) }}
                  </span>
                </td>
                <td class="actions">
                  <button class="grant-review-btn grant-review-btn--small" @click.stop="editExpert(expert)">Edit</button>
                  <button class="grant-review-btn grant-review-btn--danger grant-review-btn--small" @click.stop="confirmDelete(expert)">Delete</button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div v-if="filteredExperts.length === 0" class="empty-state">
          <p>No matching expert records</p>
        </div>
      </section>

      <!-- Add/Edit Expert Dialog -->
      <div v-if="showAddDialog" class="dialog-overlay" @click.self="closeDialog">
        <div class="dialog-content">
          <h3>{{ editingExpert ? 'Edit Expert' : 'Add Expert' }}</h3>
          <form @submit.prevent="submitExpert">
            <div class="form-grid">
              <div class="form-field">
                <label>Name</label>
                <input v-model="expertForm.name" class="grant-review-input" data-testid="gr-expert-form-name" required type="text">
              </div>
              <div class="form-field">
                <label>Field</label>
                <input v-model="expertForm.field" class="grant-review-input" data-testid="gr-expert-form-field" required type="text">
              </div>
              <div class="form-field">
                <label>Institution</label>
                <input v-model="expertForm.institution" class="grant-review-input" data-testid="gr-expert-form-institution" required type="text">
              </div>
              <div class="form-field">
                <label>Title</label>
                <select v-model="expertForm.title" class="grant-review-select" required>
                  <option value="Professor">Professor</option>
                  <option value="Associate Professor">Associate Professor</option>
                  <option value="Researcher">Researcher</option>
                  <option value="Associate Researcher">Associate Researcher</option>
                </select>
              </div>
              <div class="form-field full-width">
                <label>Research Focus</label>
                <textarea v-model="expertForm.researchFocus" class="grant-review-input" rows="2" />
              </div>
            </div>
            <div class="dialog-actions">
              <button class="grant-review-btn" type="button" @click="closeDialog">Cancel</button>
              <button class="grant-review-btn grant-review-btn--primary" data-testid="gr-expert-form-save" type="submit">Save</button>
            </div>
          </form>
        </div>
      </div>
    </main>
  </GrantReviewShell>
</template>

<script setup>
  import { computed, onMounted, ref, watch } from 'vue'
  import GrantReviewShell from '@/apps/grant-review/components/GrantReviewShell.vue'
  import { useGrantReviewStore } from '@/apps/grant-review/stores/grantReview'

  const store = useGrantReviewStore()
  const keyword = ref('')
  const statusFilter = ref('all')
  const showAddDialog = ref(false)
  const editingExpert = ref(null)
  const expertForm = ref({
    name: '',
    field: '',
    institution: '',
    title: 'Professor',
    researchFocus: '',
  })

  const filteredExperts = computed(() => {
    const kw = keyword.value.toLowerCase()
    return store.experts.filter(e => {
      const matchesStatus = statusFilter.value === 'all' || e.status === statusFilter.value
      const haystack = [e.name, ...expertFields(e), e.institution, e.researchFocus].join(' ').toLowerCase()
      const matchesKeyword = !kw || haystack.includes(kw)
      return matchesStatus && matchesKeyword
    })
  })

  function statusLabel (status) {
    const map = { normal: 'Normal', avoiding: 'Avoiding', busy: 'Busy' }
    return map[status] || status
  }

  function expertFields (expert) {
    return Array.isArray(expert?.fields) && expert.fields.length > 0
      ? expert.fields
      : [expert?.field].filter(Boolean)
  }

  watch(keyword, value => {
    store.searchExperts(value)
  })

  function editExpert (expert) {
    editingExpert.value = expert
    expertForm.value = { ...expert }
    showAddDialog.value = true
  }

  function confirmDelete (expert) {
    if (confirm(`Are you sure you want to delete expert ${expert.name}?`)) {
      store.deleteExpert(expert.id)
    }
  }

  function closeDialog () {
    showAddDialog.value = false
    editingExpert.value = null
    expertForm.value = {
      name: '',
      field: '',
      institution: '',
      title: 'Professor',
      researchFocus: '',
    }
  }

  function submitExpert () {
    if (editingExpert.value) {
      store.updateExpert(editingExpert.value.id, { ...expertForm.value })
    } else {
      store.addExpert({ ...expertForm.value, currentLoad: 0 })
    }
    closeDialog()
  }

  onMounted(() => {
    store.bootstrap()
    store.navigateToExpertDatabase()
  })
</script>

<style scoped>
.experts-toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  margin-bottom: 16px;
}
.toolbar-left {
  display: flex;
  gap: 12px;
  flex: 1;
}
.toolbar-left input {
  flex: 1;
}
.experts-table-wrapper {
  overflow-x: auto;
}
.experts-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 14px;
}
.experts-table th,
.experts-table td {
  padding: 10px 12px;
  border-bottom: 1px solid #e8e8e8;
  text-align: left;
}
.experts-table th {
  background: #f5f5f5;
  font-weight: 600;
  color: #333;
}
.experts-table tbody tr:hover {
  background: #fafafa;
}
.experts-table tbody tr.active {
  background: #eef4ff;
}
.mono {
  font-family: monospace;
}
.load-badge {
  display: inline-block;
  padding: 2px 8px;
  border-radius: 12px;
  background: #e3f2fd;
  color: #1976d2;
  font-size: 12px;
}
.load-high {
  background: #ffebee;
  color: #d32f2f;
}
.status-tag {
  display: inline-block;
  padding: 2px 8px;
  border-radius: 4px;
  font-size: 12px;
}
.status-normal {
  background: #e8f5e9;
  color: #388e3c;
}
.status-avoiding {
  background: #fff3e0;
  color: #f57c00;
}
.status-busy {
  background: #ffebee;
  color: #d32f2f;
}
.actions {
  display: flex;
  gap: 8px;
}
.empty-state {
  padding: 40px;
  text-align: center;
  color: #888;
}
.dialog-overlay {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 100;
}
.dialog-content {
  background: white;
  padding: 24px;
  border-radius: 8px;
  width: 100%;
  max-width: 600px;
  max-height: 90vh;
  overflow-y: auto;
}
.dialog-content h3 {
  margin-bottom: 16px;
}
.form-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
}
.form-field {
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.form-field label {
  font-size: 14px;
  font-weight: 500;
  color: #333;
}
.form-field.full-width {
  grid-column: span 2;
}
.dialog-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 24px;
}
</style>
