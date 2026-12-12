<template>
  <section class="addresses-page">
    <header class="page-header">
      <div>
        <p class="eyebrow">Address Management</p>
        <h1>Warehouse Addresses</h1>
        <p class="subtitle">Manage warehouse addresses for receiving returns. The nearest or default address is automatically assigned when buyers request returns.</p>
      </div>
      <button class="solid-btn" @click="openAddDialog">+ Add Address</button>
    </header>

    <div class="search-bar">
      <input
        v-model="searchText"
        class="search-input"
        data-testid="addresses-search"
        placeholder="Search warehouse name or contact..."
        type="text"
      >
    </div>

    <div v-if="loading" class="loading-box">Loading...</div>

    <div v-else-if="filteredAddresses.length === 0" class="empty-box">
      No return addresses yet. Click 'Add Address' in the top right to add.
    </div>

    <div v-else class="address-grid">
      <article
        v-for="addr in filteredAddresses"
        :key="addr.id"
        class="address-card"
        :class="{ 'is-default': addr.isDefault }"
      >
        <div class="card-header">
          <div class="warehouse-name">
            <span class="icon">&#127970;</span>
            <strong>{{ addr.warehouseName }}</strong>
          </div>
          <span v-if="addr.isDefault" class="default-badge">Default</span>
        </div>

        <div class="card-body">
          <div class="info-row">
            <span class="label">Contact</span>
            <span>{{ addr.contactName }}</span>
          </div>
          <div class="info-row">
            <span class="label">Phone</span>
            <span>{{ addr.contactPhone }}</span>
          </div>
          <div class="info-row">
            <span class="label">Region</span>
            <span>{{ addr.province }} {{ addr.city }} {{ addr.district }}</span>
          </div>
          <div class="info-row">
            <span class="label">Address</span>
            <span>{{ addr.detail }}</span>
          </div>
          <div v-if="addr.zipCode" class="info-row">
            <span class="label">Zip Code</span>
            <span>{{ addr.zipCode }}</span>
          </div>
        </div>

        <div class="card-footer">
          <div class="return-count">
            <span class="count-number">{{ addr.returnCount }}</span>
            <span class="count-label">Linked Returns</span>
          </div>
          <div class="card-actions">
            <button class="action-btn" @click="openEditDialog(addr)">Edit</button>
            <button
              v-if="!addr.isDefault"
              class="action-btn primary"
              @click="handleSetDefault(addr.id)"
            >Set as Default</button>
            <button class="action-btn danger" @click="handleDelete(addr)">Delete</button>
          </div>
        </div>
      </article>
    </div>

    <AddressFormDialog
      :edit-data="editData"
      :visible="showFormDialog"
      @close="closeFormDialog"
      @save="handleSave"
    />

    <div v-if="showDeleteConfirm" class="confirm-overlay" @click.self="showDeleteConfirm = false">
      <div class="confirm-dialog">
        <h3>Confirm Delete Address</h3>
        <p>Are you sure you want to delete "{{ deleteTarget?.warehouseName }}"?</p>
        <p v-if="deleteTarget?.returnCount > 0" class="warning-text">
          This address has {{ deleteTarget.returnCount }} ongoing returns. Deleting it may affect the return process.
        </p>
        <div class="confirm-actions">
          <button class="cancel-btn" @click="showDeleteConfirm = false">Cancel</button>
          <button class="confirm-btn danger" @click="confirmDelete">Confirm Delete</button>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup>
  import { computed, onMounted, ref } from 'vue'
  import AddressFormDialog from '@/apps/returns-center/components/AddressFormDialog.vue'
  import {
    createReturnAddress,
    deleteReturnAddress,
    fetchReturnAddresses,
    setDefaultAddress,
    updateReturnAddress,
  } from '@/apps/returns-center/services/mockApi'

  const addresses = ref([])
  const loading = ref(false)
  const searchText = ref('')
  const showFormDialog = ref(false)
  const editData = ref(null)
  const showDeleteConfirm = ref(false)
  const deleteTarget = ref(null)

  const filteredAddresses = computed(() => {
    if (!searchText.value) return addresses.value
    const text = searchText.value.toLowerCase()
    return addresses.value.filter(
      addr =>
        addr.warehouseName.toLowerCase().includes(text)
        || addr.contactName.toLowerCase().includes(text),
    )
  })

  onMounted(async () => {
    await loadAddresses()
  })

  async function loadAddresses () {
    loading.value = true
    try {
      addresses.value = await fetchReturnAddresses()
    } catch (error) {
      console.error('Failed to load addresses:', error)
    } finally {
      loading.value = false
    }
  }

  function openAddDialog () {
    editData.value = null
    showFormDialog.value = true
  }

  function openEditDialog (addr) {
    editData.value = { ...addr }
    showFormDialog.value = true
  }

  function closeFormDialog () {
    showFormDialog.value = false
    editData.value = null
  }

  async function handleSave (formData) {
    await (editData.value ? updateReturnAddress(editData.value.id, formData) : createReturnAddress(formData))
    await loadAddresses()
    closeFormDialog()
  }

  async function handleSetDefault (id) {
    await setDefaultAddress(id)
    await loadAddresses()
  }

  function handleDelete (addr) {
    deleteTarget.value = addr
    showDeleteConfirm.value = true
  }

  async function confirmDelete () {
    await deleteReturnAddress(deleteTarget.value.id)
    showDeleteConfirm.value = false
    deleteTarget.value = null
    await loadAddresses()
  }
</script>

<style scoped>
.addresses-page {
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

.search-bar {
  margin-top: 16px;
}

.search-input {
  width: 100%;
  padding: 12px 16px;
  border-radius: 14px;
  border: 1px solid rgba(23, 50, 75, 0.12);
  background: rgba(255, 255, 255, 0.92);
  font-size: 14px;
  color: #17324b;
  outline: none;
  transition: border-color 0.2s;
}

.search-input:focus {
  border-color: #2a6fd2;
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

.address-grid {
  margin-top: 16px;
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(340px, 1fr));
  gap: 16px;
}

.address-card {
  border-radius: 20px;
  background: rgba(255, 255, 255, 0.92);
  border: 1px solid rgba(23, 50, 75, 0.12);
  box-shadow: 0 16px 36px rgba(23, 50, 75, 0.07);
  overflow: hidden;
  transition: transform 0.2s, box-shadow 0.2s;
}

.address-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 20px 48px rgba(23, 50, 75, 0.12);
}

.address-card.is-default {
  border-color: rgba(42, 111, 210, 0.3);
  background: linear-gradient(135deg, rgba(42, 111, 210, 0.04), rgba(255, 255, 255, 0.95));
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 20px 12px;
  border-bottom: 1px solid rgba(23, 50, 75, 0.08);
}

.warehouse-name {
  display: flex;
  align-items: center;
  gap: 10px;
}

.warehouse-name .icon {
  font-size: 20px;
}

.warehouse-name strong {
  font-size: 16px;
}

.default-badge {
  padding: 4px 10px;
  border-radius: 999px;
  background: linear-gradient(135deg, #2a6fd2, #4da2f0);
  color: #fff;
  font-size: 11px;
  font-weight: 600;
}

.card-body {
  padding: 12px 20px;
}

.info-row {
  display: flex;
  padding: 6px 0;
  font-size: 13px;
}

.info-row .label {
  width: 70px;
  color: #6b8092;
  flex-shrink: 0;
}

.card-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 20px 16px;
  border-top: 1px solid rgba(23, 50, 75, 0.08);
}

.return-count {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.count-number {
  font-size: 22px;
  font-weight: 700;
  color: #2a6fd2;
}

.count-label {
  font-size: 11px;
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

.action-btn.primary {
  background: linear-gradient(135deg, #2a6fd2, #4da2f0);
  color: #fff;
  border: none;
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
  margin: 0 0 8px;
  color: #5f7488;
}

.warning-text {
  color: #ce4a59 !important;
  font-size: 13px;
  font-weight: 600;
}

.confirm-actions {
  display: flex;
  gap: 10px;
  justify-content: flex-end;
  margin-top: 20px;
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
  .addresses-page {
    padding: 16px;
  }
  .address-grid {
    grid-template-columns: 1fr;
  }
  .page-header {
    flex-direction: column;
    gap: 12px;
  }
}
</style>
