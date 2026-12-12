<template>
  <section class="policies-page">
    <header class="page-header">
      <div>
        <p class="eyebrow">Auto Return Policies</p>
        <h1>Policy Management</h1>
        <p class="subtitle">Configure automation rules. System automatically processes matching return requests.</p>
      </div>
      <button class="solid-btn" @click="openAddDialog">+ New Policy</button>
    </header>

    <div v-if="loading" class="loading-box">Loading...</div>

    <div v-else-if="policies.length === 0" class="empty-box">
      No auto policies yet. Click "New Policy" in the top right to add.
    </div>

    <div v-else class="policies-grid">
      <article
        v-for="policy in policies"
        :key="policy.policyId"
        class="policy-card"
        :class="{ disabled: !policy.enabled }"
      >
        <div class="card-header">
          <div class="policy-title">
            <strong>{{ policy.name }}</strong>
            <span class="priority-badge">Priority {{ policy.priority }}</span>
          </div>
          <label class="toggle-switch" :class="{ active: policy.enabled }">
            <input :checked="policy.enabled" type="checkbox" @change="handleToggle(policy.policyId)">
            <span class="toggle-slider" />
          </label>
        </div>

        <div class="card-body">
          <div class="rule-display">
            <span class="rule-label">Rule</span>
            <div class="rule-content">
              <span class="rule-type">{{ policy.conditions.typeLabel }}</span>
              <span class="rule-operator">{{ policy.conditions.operator }}</span>
              <span class="rule-value">{{ policy.conditions.value }}</span>
            </div>
          </div>
          <div class="action-display">
            <span class="action-label">Action</span>
            <span class="action-badge" :class="`action-${policy.action}`">{{ policy.actionLabel }}</span>
          </div>
        </div>

        <div class="card-footer">
          <div class="trigger-stat">
            <span class="trigger-count">{{ policy.triggerCount }}</span>
            <span class="trigger-label">Triggers</span>
          </div>
          <div class="policy-meta">
            <span>Created {{ policy.createdAt }}</span>
          </div>
          <div class="card-actions">
            <button class="action-btn" @click="openEditDialog(policy)">Edit</button>
            <button class="action-btn view-logs" @click="showPolicyLogs(policy)">Logs</button>
            <button class="action-btn danger" @click="handleDelete(policy.policyId)">Delete</button>
          </div>
        </div>
      </article>
    </div>

    <PolicyFormDialog
      :edit-data="editData"
      :visible="showFormDialog"
      @close="closeFormDialog"
      @save="handleSave"
    />

    <div v-if="showDeleteConfirm" class="confirm-overlay" @click.self="showDeleteConfirm = false">
      <div class="confirm-dialog">
        <h3>Confirm Delete Policy</h3>
        <p>Are you sure you want to delete this policy? After deletion, the system will no longer automatically process related return requests.</p>
        <div class="confirm-actions">
          <button class="cancel-btn" @click="showDeleteConfirm = false">Cancel</button>
          <button class="confirm-btn danger" @click="confirmDelete">Confirm Delete</button>
        </div>
      </div>
    </div>

    <PolicyLogTable
      v-if="selectedPolicyForLogs"
      :policies="policies"
      @undo="handleUndoLog"
    />
  </section>
</template>

<script setup>
  import { onMounted, ref } from 'vue'
  import PolicyFormDialog from '@/apps/returns-center/components/PolicyFormDialog.vue'
  import PolicyLogTable from '@/apps/returns-center/components/PolicyLogTable.vue'
  import {
    createAutoPolicy,
    deleteAutoPolicy,
    fetchAutoPolicies,
    toggleAutoPolicy,
    undoPolicyLog,
    updateAutoPolicy,
  } from '@/apps/returns-center/services/mockApi'

  const policies = ref([])
  const loading = ref(false)
  const showFormDialog = ref(false)
  const editData = ref(null)
  const showDeleteConfirm = ref(false)
  const deleteTargetId = ref('')
  const selectedPolicyForLogs = ref(null)

  onMounted(async () => {
    await loadPolicies()
  })

  async function loadPolicies () {
    loading.value = true
    try {
      policies.value = await fetchAutoPolicies()
    } catch (error) {
      console.error('Failed to load policies:', error)
    } finally {
      loading.value = false
    }
  }

  function openAddDialog () {
    editData.value = null
    showFormDialog.value = true
  }

  function openEditDialog (policy) {
    editData.value = { ...policy }
    showFormDialog.value = true
  }

  function closeFormDialog () {
    showFormDialog.value = false
    editData.value = null
  }

  async function handleSave (formData) {
    await (editData.value ? updateAutoPolicy(editData.value.policyId, formData) : createAutoPolicy(formData))
    await loadPolicies()
    closeFormDialog()
  }

  async function handleToggle (id) {
    await toggleAutoPolicy(id)
    await loadPolicies()
  }

  function handleDelete (id) {
    deleteTargetId.value = id
    showDeleteConfirm.value = true
  }

  async function confirmDelete () {
    await deleteAutoPolicy(deleteTargetId.value)
    showDeleteConfirm.value = false
    deleteTargetId.value = ''
    await loadPolicies()
  }

  function showPolicyLogs (policy) {
    selectedPolicyForLogs.value = policy
  }

  async function handleUndoLog (logId) {
    await undoPolicyLog(logId)
    await loadPolicies()
  }
</script>

<style scoped>
.policies-page {
  min-height: 100vh;
  padding: 24px;
  background: linear-gradient(180deg, #f8fafc 0%, #edf3f8 100%);
  color: #17324b;
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  padding: 20px;
  border-radius: 20px;
  background: rgba(255, 255, 255, 0.92);
  border: 1px solid rgba(23, 50, 75, 0.12);
  box-shadow: 0 16px 36px rgba(23, 50, 75, 0.07);
}

.page-header h1 {
  margin: 8px 0 0;
}

.subtitle {
  margin: 10px 0 0;
  color: #5f7488;
}

.eyebrow {
  font-size: 12px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: #6b8092;
}

.loading-box,
.empty-box {
  margin-top: 20px;
  padding: 40px;
  text-align: center;
  border-radius: 20px;
  background: rgba(255, 255, 255, 0.92);
  border: 1px solid rgba(23, 50, 75, 0.12);
  color: #5f7488;
}

.policies-grid {
  margin-top: 16px;
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(380px, 1fr));
  gap: 16px;
}

.policy-card {
  border-radius: 20px;
  background: rgba(255, 255, 255, 0.92);
  border: 1px solid rgba(23, 50, 75, 0.12);
  box-shadow: 0 16px 36px rgba(23, 50, 75, 0.07);
  overflow: hidden;
  transition: transform 0.2s, box-shadow 0.2s;
}

.policy-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 20px 48px rgba(23, 50, 75, 0.12);
}

.policy-card.disabled {
  opacity: 0.6;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 20px 12px;
  border-bottom: 1px solid rgba(23, 50, 75, 0.08);
}

.policy-title {
  display: flex;
  align-items: center;
  gap: 10px;
}

.policy-title strong {
  font-size: 16px;
}

.priority-badge {
  padding: 3px 8px;
  border-radius: 6px;
  background: rgba(23, 50, 75, 0.08);
  color: #6b8092;
  font-size: 11px;
  font-weight: 600;
}

.toggle-switch {
  position: relative;
  display: inline-block;
  width: 48px;
  height: 24px;
}

.toggle-switch input {
  opacity: 0;
  width: 0;
  height: 0;
}

.toggle-slider {
  position: absolute;
  cursor: pointer;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(23, 50, 75, 0.2);
  border-radius: 999px;
  transition: 0.3s;
}

.toggle-slider:before {
  position: absolute;
  content: "";
  height: 18px;
  width: 18px;
  left: 3px;
  bottom: 3px;
  background-color: #fff;
  border-radius: 50%;
  transition: 0.3s;
}

.toggle-switch.active .toggle-slider {
  background: linear-gradient(135deg, #388e3c, #66bb6a);
}

.toggle-switch.active .toggle-slider:before {
  transform: translateX(24px);
}

.card-body {
  padding: 12px 20px;
}

.rule-display,
.action-display {
  margin-bottom: 10px;
}

.rule-label,
.action-label {
  display: block;
  font-size: 12px;
  color: #6b8092;
  margin-bottom: 4px;
}

.rule-content {
  display: flex;
  gap: 8px;
  align-items: center;
}

.rule-type {
  padding: 4px 8px;
  border-radius: 6px;
  background: rgba(42, 111, 210, 0.1);
  color: #2a6fd2;
  font-size: 12px;
  font-weight: 600;
}

.rule-operator {
  font-size: 13px;
  font-weight: 600;
}

.rule-value {
  font-size: 13px;
  color: #17324b;
}

.action-badge {
  padding: 4px 10px;
  border-radius: 6px;
  font-size: 12px;
  font-weight: 600;
}

.action-auto_approve {
  background: rgba(76, 175, 80, 0.12);
  color: #388e3c;
}

.action-auto_reject {
  background: rgba(206, 74, 89, 0.12);
  color: #ce4a59;
}

.card-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 20px 16px;
  border-top: 1px solid rgba(23, 50, 75, 0.08);
}

.trigger-stat {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.trigger-count {
  font-size: 22px;
  font-weight: 700;
  color: #2a6fd2;
}

.trigger-label {
  font-size: 11px;
  color: #6b8092;
}

.policy-meta {
  font-size: 12px;
  color: #6b8092;
}

.card-actions {
  display: flex;
  gap: 8px;
}

.action-btn {
  padding: 6px 12px;
  border-radius: 8px;
  border: 1px solid rgba(23, 50, 75, 0.16);
  background: rgba(255, 255, 255, 0.82);
  color: #17324b;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.15s;
}

.action-btn:hover {
  transform: translateY(-1px);
}

.action-btn.view-logs {
  background: rgba(42, 111, 210, 0.08);
  color: #2a6fd2;
  border-color: rgba(42, 111, 210, 0.2);
}

.action-btn.danger {
  background: rgba(206, 74, 89, 0.12);
  color: #ce4a59;
  border: none;
}

.solid-btn {
  border-radius: 999px;
  border: none;
  padding: 10px 20px;
  background: linear-gradient(135deg, #2a6fd2, #4da2f0);
  color: #fff;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: transform 0.15s;
}

.solid-btn:hover {
  transform: translateY(-1px);
}

.confirm-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 100;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(0, 0, 0, 0.4);
  animation: fadeIn 0.2s;
}

@keyframes fadeIn {
  from { opacity: 0; }
  to { opacity: 1; }
}

.confirm-dialog {
  background: #fff;
  border-radius: 20px;
  padding: 24px;
  width: 420px;
  max-width: 90vw;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.2);
  animation: slideUp 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
}

@keyframes slideUp {
  from { opacity: 0; transform: translateY(20px); }
  to { opacity: 1; transform: translateY(0); }
}

.confirm-dialog h3 {
  margin: 0 0 8px;
  font-size: 18px;
}

.confirm-dialog p {
  margin: 0 0 16px;
  color: #5f7488;
}

.confirm-actions {
  display: flex;
  gap: 10px;
  justify-content: flex-end;
}

.cancel-btn {
  padding: 10px 20px;
  border-radius: 10px;
  border: 1px solid rgba(23, 50, 75, 0.16);
  background: #fff;
  color: #17324b;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
}

.confirm-btn {
  padding: 10px 20px;
  border-radius: 10px;
  border: none;
  background: linear-gradient(135deg, #2a6fd2, #4da2f0);
  color: #fff;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
}

.confirm-btn.danger {
  background: linear-gradient(135deg, #ce4a59, #e57373);
}

@media (max-width: 760px) {
  .policies-page {
    padding: 16px;
  }
  .policies-grid {
    grid-template-columns: 1fr;
  }
  .page-header {
    flex-direction: column;
    gap: 12px;
  }
}
</style>
