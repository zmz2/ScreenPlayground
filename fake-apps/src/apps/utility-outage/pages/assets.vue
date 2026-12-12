<script setup>
  import { computed, ref } from 'vue'
  import { useRoute, useRouter } from 'vue-router'
  import { useUtilityOutageStore } from '@/apps/utility-outage/stores/utilityOutage'

  const route = useRoute()
  const router = useRouter()
  const store = useUtilityOutageStore()
  store.bootstrap()

  const currentTicketId = computed(() => {
    return route.query.ticketId || store.selectedTicket?.id || ''
  })

  const searchQuery = ref('')
  const filterType = ref('')
  const filterStatus = ref('')
  const showCreateDialog = ref(false)
  const showEditDialog = ref(false)
  const editingAsset = ref(null)

  const newAsset = ref({
    name: '',
    type: 'residents',
    priority: 'generally',
    location_hierarchy: [', '],
    status: 'Normal',
    loadKw: 0,
  })

  const filteredAssets = computed(() => {
    let result = store.assets

    if (searchQuery.value) {
      const q = searchQuery.value.toLowerCase()
      result = result.filter(a =>
        a.name.toLowerCase().includes(q)
        || a.type.toLowerCase().includes(q)
        || a.location_hierarchy.some(h => h.toLowerCase().includes(q)),
      )
    }

    if (filterType.value) {
      result = result.filter(a => a.type === filterType.value)
    }

    if (filterStatus.value) {
      result = result.filter(a => a.status === filterStatus.value)
    }

    return result
  })

  const assetTypes = computed(() => {
    const types = new Set(store.assets.map(a => a.type))
    return ['', ...Array.from(types)]
  })

  const assetStatuses = ['Normal', 'Power Outage', 'maintenanceMed', 'backup']

  function goHome () {
    router.push('/apps/utility-outage')
  }

  function openCreateDialog () {
    newAsset.value = {
      name: '',
      type: 'residents',
      priority: 'generally',
      location_hierarchy: [', '],
      status: 'Normal',
      loadKw: 0,
    }
    showCreateDialog.value = true
  }

  function createAsset () {
    if (!newAsset.value.name) {
      store.error = 'Please fill asset name'
      return
    }
    store.createAsset({
      ...newAsset.value,
      location_hierarchy: newAsset.value.location_hierarchy.filter(Boolean),
    })
    showCreateDialog.value = false
  }

  function openEditDialog (asset) {
    editingAsset.value = { ...asset, location_hierarchy: [...asset.location_hierarchy] }
    while (editingAsset.value.location_hierarchy.length < 2) {
      editingAsset.value.location_hierarchy.push('')
    }
    showEditDialog.value = true
  }

  function updateAsset () {
    if (!editingAsset.value.name) {
      store.error = 'Please fill asset name'
      return
    }
    store.updateAsset(editingAsset.value.id, {
      ...editingAsset.value,
      location_hierarchy: editingAsset.value.location_hierarchy.filter(Boolean),
    })
    showEditDialog.value = false
  }

  function deleteAsset (asset) {
    if (confirm(`Confirm to delete asset "${asset.name}" ?`)) {
      store.deleteAsset(asset.id)
    }
  }
</script>

<template>
  <div>
    <div v-if="currentTicketId" class="context-banner">
      <span class="context-label">Previous ticket: </span>
      <span class="context-id">#{{ currentTicketId }}</span>
      <span v-if="store.selectedTicket" class="context-title">- {{ store.selectedTicket.title }}</span>
    </div>

    <div class="top-bar">
      <v-btn prepend-icon="mdi-arrow-left" size="small" variant="tonal" @click="goHome">
        Back
      </v-btn>
      <v-spacer />
      <span class="page-title">Asset Units</span>
    </div>

    <v-card class="uo-card" rounded="xl">
      <v-card-title>Asset list</v-card-title>
      <v-divider />
      <v-card-text>
        <div class="toolbar">
          <v-text-field
            v-model="searchQuery"
            class="search-field"
            clearable
            density="compact"
            label="Search assets"
            prepend-inner-icon="mdi-magnify"
          />
          <v-select
            v-model="filterType"
            class="filter-field"
            clearable
            density="compact"
            :items="assetTypes"
            label="Type filter"
          />
          <v-select
            v-model="filterStatus"
            class="filter-field"
            clearable
            density="compact"
            :items="assetStatuses"
            label="Status filter"
          />
          <v-btn color="cyan" prepend-icon="mdi-plus" variant="flat" @click="openCreateDialog">
            New Asset
          </v-btn>
        </div>

        <v-data-table
          class="uo-table"
          density="compact"
          :headers="[
            { title: 'Asset Name', key: 'name' },
            { title: 'Type', key: 'type' },
            { title: 'Priority', key: 'priority' },
            { title: 'Hierarchy', key: 'location_hierarchy' },
            { title: 'Status', key: 'status' },
            { title: 'Load', key: 'loadKw', align: 'end' },
            { title: 'Action', key: 'actions', width: 150 },
          ]"
          :items="filteredAssets"
        >
          <template #item.priority="{ item }">
            <v-chip
              :color="item.priority === 'key' ? 'red' : item.priority === 'important' ? 'orange' : 'grey'"
              size="x-small"
            >
              {{ item.priority }}
            </v-chip>
          </template>

          <template #item.location_hierarchy="{ item }">
            <span class="hierarchy-text">{{ (item.location_hierarchy || []).join(' / ') }}</span>
          </template>

          <template #item.status="{ item }">
            <v-chip
              :color="item.status === 'Normal' ? 'green' : item.status === 'Power Outage' ? 'red' : item.status === 'maintenanceMed' ? 'orange' : 'grey'"
              size="x-small"
            >
              {{ item.status }}
            </v-chip>
          </template>

          <template #item.actions="{ item }">
            <v-btn icon="mdi-pencil" size="small" variant="text" @click="openEditDialog(item)" />
            <v-btn
              color="red"
              icon="mdi-delete"
              size="small"
              variant="text"
              @click="deleteAsset(item)"
            />
          </template>
        </v-data-table>
      </v-card-text>
    </v-card>

    <v-dialog v-model="showCreateDialog" max-width="500">
      <v-card class="dialog-card">
        <v-card-title>New Asset</v-card-title>
        <v-divider />
        <v-card-text>
          <v-text-field
            v-model="newAsset.name"
            density="compact"
            label="Asset Name"
          />
          <v-select
            v-model="newAsset.type"
            density="compact"
            :items="['residents', 'Commercial', 'hospital', 'School', 'transportation', 'government affairs', 'IDC', 'Water utility', 'municipal', 'construction', 'other']"
            label="Type"
          />
          <v-select
            v-model="newAsset.priority"
            density="compact"
            :items="['generally', 'important', 'key']"
            label="Priority"
          />
          <v-text-field
            v-model="newAsset.location_hierarchy[0]"
            density="compact"
            label="Zone"
          />
          <v-text-field
            v-model="newAsset.location_hierarchy[1]"
            density="compact"
            label="Sub-zone"
          />
          <v-select
            v-model="newAsset.status"
            density="compact"
            :items="assetStatuses"
            label="Status"
          />
          <v-text-field
            v-model.number="newAsset.loadKw"
            density="compact"
            label="Load (kW)"
            type="number"
          />
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn variant="tonal" @click="showCreateDialog = false">Cancel</v-btn>
          <v-btn color="cyan" variant="flat" @click="createAsset">Create</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <v-dialog v-model="showEditDialog" max-width="500">
      <v-card v-if="editingAsset" class="dialog-card">
        <v-card-title>Edit Asset</v-card-title>
        <v-divider />
        <v-card-text>
          <v-text-field
            v-model="editingAsset.name"
            density="compact"
            label="Asset Name"
          />
          <v-select
            v-model="editingAsset.type"
            density="compact"
            :items="['residents', 'Commercial', 'hospital', 'School', 'transportation', 'government affairs', 'IDC', 'Water utility', 'municipal', 'construction', 'other']"
            label="Type"
          />
          <v-select
            v-model="editingAsset.priority"
            density="compact"
            :items="['generally', 'important', 'key']"
            label="Priority"
          />
          <v-text-field
            v-model="editingAsset.location_hierarchy[0]"
            density="compact"
            label="Zone"
          />
          <v-text-field
            v-model="editingAsset.location_hierarchy[1]"
            density="compact"
            label="Sub-zone"
          />
          <v-select
            v-model="editingAsset.status"
            density="compact"
            :items="assetStatuses"
            label="Status"
          />
          <v-text-field
            v-model.number="editingAsset.loadKw"
            density="compact"
            label="Load (kW)"
            type="number"
          />
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn variant="tonal" @click="showEditDialog = false">Cancel</v-btn>
          <v-btn color="cyan" variant="flat" @click="updateAsset">Save</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </div>
</template>

<style scoped>
  .uo-card {
    background: #0f172a;
    border: 1px solid #1e293b;
  }
  .uo-card :deep(.v-card-title) {
    color: rgba(240, 248, 255, 0.95) !important;
    font-weight: 800;
  }
  .uo-card :deep(.v-card) {
    background: #0f172a !important;
  }
  .uo-card :deep(.v-field__field .v-label) {
    color: rgba(226, 232, 240, 0.95) !important;
  }
  .uo-card :deep(.v-label) {
    color: rgba(226, 232, 240, 0.95) !important;
  }
  .uo-card :deep(input) {
    color: rgba(240, 248, 255, 0.95) !important;
  }
  .uo-card :deep(input::placeholder) {
    color: rgba(226, 232, 240, 0.75) !important;
  }
  .uo-card :deep(.v-btn__content) {
    color: rgba(240, 248, 255, 0.95) !important;
  }

  .uo-table :deep(.v-data-table__td) {
    color: rgba(240, 248, 255, 0.95) !important;
  }
  .uo-table :deep(tr) {
    background: #0f172a !important;
  }
  .uo-table :deep(tr:hover) {
    background: rgba(30, 41, 59, 0.8) !important;
  }

  .dialog-card {
    background: #0f172a;
  }
  .dialog-card :deep(.v-card-title) {
    color: rgba(240, 248, 255, 0.95) !important;
  }
  .dialog-card :deep(.v-card-text) {
    color: rgba(240, 248, 255, 0.9) !important;
  }

  .toolbar {
    display: flex;
    gap: 12px;
    margin-bottom: 16px;
    flex-wrap: wrap;
  }
  .search-field {
    flex: 1;
    min-width: 200px;
  }
  .filter-field {
    width: 140px;
  }

  .hierarchy-text {
    color: rgba(226, 232, 240, 0.85);
    font-size: 0.85rem;
  }

  .context-banner {
    background: rgba(15, 23, 42, 0.85);
    border: 1px solid #1e3a5f;
    border-radius: 8px;
    padding: 8px 14px;
    margin-bottom: 12px;
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 0.85rem;
  }
  .context-label {
    color: rgba(226, 232, 240, 0.5);
    font-weight: 600;
  }
  .context-id {
    font-family: ui-monospace, 'Cascadia Code', Menlo, Consolas, monospace;
    color: #1ee3ff;
    font-weight: 700;
  }
  .context-title {
    color: rgba(240, 248, 255, 0.85);
  }

  .top-bar {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-bottom: 12px;
    padding: 10px 14px;
  }
  .page-title {
    font-size: 1.1rem;
    font-weight: 800;
    color: rgba(240, 248, 255, 0.92);
  }
</style>
