<template>
  <GrantReviewShell subtitle="Role Configuration and User Permission Management" title="Permission Management">
    <main class="grant-review-content">
      <!-- Current User Switch -->
      <section class="grant-review-card">
        <h3>Current User</h3>
        <div class="current-user-bar">
          <select v-model="currentUserId" class="grant-review-select" @change="switchUser">
            <option v-for="user in store.users" :key="user.id" :value="user.id">
              {{ user.name }} ({{ getRoleLabel(user.role) }})
            </option>
          </select>
          <span class="user-info-badge">
            Role: <strong>{{ getRoleLabel(store.currentUser?.role) }}</strong>
          </span>
          <span class="user-info-badge">
            Email: {{ store.currentUser?.email }}
          </span>
        </div>
      </section>

      <!-- User Management -->
      <section class="grant-review-card">
        <div class="section-header">
          <h3>User List</h3>
          <button class="grant-review-btn grant-review-btn--primary" @click="showUserDialog = true">
            Add User
          </button>
        </div>

        <div class="users-table-wrapper">
          <table class="users-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Username</th>
                <th>Name</th>
                <th>Role</th>
                <th>Email</th>
                <th>Status</th>
                <th>Last Login</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="user in store.users" :key="user.id" :class="{ 'current-row': user.id === store.currentUser?.id }">
                <td class="mono">{{ user.id }}</td>
                <td>{{ user.username }}</td>
                <td><strong>{{ user.name }}</strong></td>
                <td>
                  <span class="role-badge">{{ getRoleLabel(user.role) }}</span>
                </td>
                <td>{{ user.email }}</td>
                <td>
                  <span class="status-dot" :class="user.status === 'active' ? 'active' : 'inactive'">
                    {{ user.status === 'active' ? 'Active' : 'Disabled' }}
                  </span>
                </td>
                <td>{{ user.loginAt || 'Not logged in' }}</td>
                <td class="actions">
                  <button class="grant-review-btn grant-review-btn--small" @click="editUser(user)">Edit</button>
                  <button class="grant-review-btn grant-review-btn--danger grant-review-btn--small" @click="deleteUser(user)">Delete</button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <!-- Role Permission Matrix -->
      <section class="grant-review-card">
        <h3>Role Permission Matrix</h3>
        <div class="permission-matrix">
          <table class="matrix-table">
            <thead>
              <tr>
                <th>Permission / Role</th>
                <th v-for="role in store.roles" :key="role.id">{{ role.label }}</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="perm in allPermissions" :key="perm.id">
                <td>{{ perm.label }}</td>
                <td v-for="role in store.roles" :key="role.id">
                  <span class="perm-check" :class="{ granted: role.permissions.includes(perm.id) }">
                    {{ role.permissions.includes(perm.id) ? '✓' : '—' }}
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <!-- Add/Edit User Dialog -->
      <div v-if="showUserDialog" class="dialog-overlay" @click.self="closeUserDialog">
        <div class="dialog-content">
          <h3>{{ editingUser ? 'Edit User' : 'Add User' }}</h3>
          <form @submit.prevent="submitUser">
            <div class="form-grid">
              <div class="form-field">
                <label>Username</label>
                <input v-model="userForm.username" class="grant-review-input" required type="text">
              </div>
              <div class="form-field">
                <label>Name</label>
                <input v-model="userForm.name" class="grant-review-input" required type="text">
              </div>
              <div class="form-field">
                <label>Role</label>
                <select v-model="userForm.role" class="grant-review-select" required>
                  <option v-for="role in store.roles" :key="role.id" :value="role.id">
                    {{ role.label }}
                  </option>
                </select>
              </div>
              <div class="form-field">
                <label>Email</label>
                <input v-model="userForm.email" class="grant-review-input" required type="email">
              </div>
            </div>
            <div class="dialog-actions">
              <button class="grant-review-btn" type="button" @click="closeUserDialog">Cancel</button>
              <button class="grant-review-btn grant-review-btn--primary" type="submit">Save</button>
            </div>
          </form>
        </div>
      </div>
    </main>
  </GrantReviewShell>
</template>

<script setup>
  import { computed, onMounted, ref } from 'vue'
  import GrantReviewShell from '@/apps/grant-review/components/GrantReviewShell.vue'
  import { useGrantReviewStore } from '@/apps/grant-review/stores/grantReview'

  const store = useGrantReviewStore()
  const currentUserId = ref('')
  const showUserDialog = ref(false)
  const editingUser = ref(null)
  const userForm = ref({
    username: '',
    name: '',
    role: 'observer',
    email: '',
  })

  const allPermissions = computed(() => {
    const permMap = new Map()
    for (const role of store.roles) {
      for (const perm of role.permissions) {
        if (!permMap.has(perm)) {
          const labels = {
            manage_batches: 'Manage Batches',
            manage_experts: 'Manage Experts',
            manage_roles: 'Manage Roles',
            manage_submissions: 'Manage Submissions',
            manage_assignments: 'Manage Assignments',
            manage_scoring: 'Manage Scoring',
            manage_announcements: 'Manage Announcements',
            view_audit_logs: 'View Audit Logs',
            view_assigned_submissions: 'View Assigned Projects',
            submit_scores: 'Submit Scores',
            view_own_assignments: 'View Own Assignments',
            view_progress: 'View Progress',
            view_results: 'View Results',
          }
          permMap.set(perm, { id: perm, label: labels[perm] || perm })
        }
      }
    }
    return Array.from(permMap.values())
  })

  function getRoleLabel (roleId) {
    const role = store.roles.find(r => r.id === roleId)
    return role?.label || roleId
  }

  function switchUser () {
    store.switchUser(currentUserId.value)
  }

  function editUser (user) {
    editingUser.value = user
    userForm.value = { ...user }
    showUserDialog.value = true
  }

  function deleteUser (user) {
    if (user.id === store.currentUser?.id) {
      alert('Cannot delete current logged-in user')
      return
    }
    if (confirm(`Are you sure you want to delete user ${user.name}?`)) {
      store.deleteUser(user.id)
    }
  }

  function closeUserDialog () {
    showUserDialog.value = false
    editingUser.value = null
    userForm.value = { username: '', name: '', role: 'observer', email: '' }
  }

  function submitUser () {
    if (editingUser.value) {
      store.updateUser(editingUser.value.id, { ...userForm.value })
    } else {
      store.addUser({ ...userForm.value })
    }
    closeUserDialog()
  }

  onMounted(() => {
    store.bootstrap()
    currentUserId.value = store.currentUser?.id
  })
</script>

<style scoped>
.current-user-bar {
  display: flex;
  align-items: center;
  gap: 16px;
  flex-wrap: wrap;
}
.user-info-badge {
  font-size: 14px;
  color: #555;
}
.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}
.users-table-wrapper {
  overflow-x: auto;
}
.users-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 14px;
}
.users-table th,
.users-table td {
  padding: 10px 12px;
  border-bottom: 1px solid #e8e8e8;
  text-align: left;
}
.users-table th {
  background: #f5f5f5;
  font-weight: 600;
}
.users-table tbody tr:hover {
  background: #fafafa;
}
.users-table .current-row {
  background: #e3f2fd;
}
.mono {
  font-family: monospace;
}
.role-badge {
  display: inline-block;
  padding: 2px 8px;
  border-radius: 4px;
  background: #f3e5f5;
  color: #7b1fa2;
  font-size: 12px;
}
.status-dot {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
}
.status-dot::before {
  content: '';
  width: 8px;
  height: 8px;
  border-radius: 50%;
}
.status-dot.active::before {
  background: #4caf50;
}
.status-dot.inactive::before {
  background: #f44336;
}
.actions {
  display: flex;
  gap: 8px;
}
.permission-matrix {
  overflow-x: auto;
}
.matrix-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 14px;
}
.matrix-table th,
.matrix-table td {
  padding: 10px;
  border-bottom: 1px solid #e8e8e8;
  text-align: center;
}
.matrix-table th:first-child,
.matrix-table td:first-child {
  text-align: left;
  background: #f5f5f5;
}
.perm-check {
  font-weight: bold;
  color: #999;
}
.perm-check.granted {
  color: #4caf50;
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
}
.dialog-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 24px;
}
</style>
