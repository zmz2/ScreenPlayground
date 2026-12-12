<template>
  <v-card class="uo-asset-tree" rounded="xl">
    <v-card-title class="uo-title">
      Asset Selection
      <span class="sub">Hierarchical tree browsing + device list multi-select</span>
    </v-card-title>
    <v-card-text>
      <div class="toolbar">
        <v-text-field
          v-model="searchQuery"
          class="search-field"
          density="compact"
          hide-details
          label="Search Assets"
          placeholder="Enter name, type..."
          prepend-inner-icon="mdi-magnify"
          variant="outlined"
        />
        <v-btn-group class="ml-2" density="compact" variant="outlined">
          <v-btn @click="selectAll">Select All</v-btn>
          <v-btn @click="clearAll">Clear</v-btn>
        </v-btn-group>
      </div>

      <div class="tree-container">
        <div class="hierarchy-tree">
          <div class="tree-header">
            <strong>Area Hierarchy</strong>
          </div>
          <div v-for="(group, street) in groupedAssets" :key="street" class="tree-node">
            <div class="node-header" @click="toggleGroup(street)">
              <v-icon :icon="expandedGroups.has(street) ? 'mdi-chevron-down' : 'mdi-chevron-right'" size="small" />
              <span class="node-label">{{ street }}</span>
              <span class="node-count">{{ group.length }}</span>
            </div>
            <div v-show="expandedGroups.has(street)" class="node-children">
              <div
                v-for="asset in group"
                :key="asset.id"
                :class="['asset-item', { selected: isSelected(asset.id) }]"
                @click="toggleAsset(asset.id)"
              >
                <v-checkbox
                  class="asset-checkbox"
                  density="compact"
                  hide-details
                  :model-value="isSelected(asset.id)"
                  @click.stop="toggleAsset(asset.id)"
                />
                <div class="asset-info">
                  <div class="asset-name">{{ asset.name }}</div>
                  <div class="asset-meta">
                    <v-chip :class="['priority-chip', asset.priority]" size="x-small" variant="tonal">
                      {{ asset.priority }}
                    </v-chip>
                    <span class="asset-type">{{ asset.type }}</span>
                  </div>
                </div>
                <div class="asset-load">{{ Math.round(asset.loadKw) }}kW</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="selection-summary">
        <div class="summary-item">
          <span class="label">Selected Assets:</span>
          <span class="value">{{ selectedCount }}</span>
        </div>
        <div class="summary-item">
          <span class="label">Total Load:</span>
          <span class="value">{{ Math.round(selectedLoadKw) }}kW</span>
        </div>
        <div class="summary-item">
          <span class="label">Critical:</span>
          <span class="value critical">{{ selectedByPriority['Critical'] || 0 }}</span>
        </div>
        <div class="summary-item">
          <span class="label">Important:</span>
          <span class="value important">{{ selectedByPriority['Important'] || 0 }}</span>
        </div>
      </div>
    </v-card-text>
  </v-card>
</template>

<script setup>
  import { computed, ref } from 'vue'

  const props = defineProps({
    assets: { type: Array, default: () => [] },
    selectedAssetIds: { type: Array, default: () => [] },
  })

  const emit = defineEmits(['update:selectedAssetIds', 'select-all', 'clear-all'])

  const searchQuery = ref('')
  const expandedGroups = ref(new Set())

  const filteredAssets = computed(() => {
    if (!searchQuery.value.trim()) {
      return props.assets
    }
    const query = searchQuery.value.toLowerCase()
    return props.assets.filter(a =>
      a.name.toLowerCase().includes(query)
      || a.type.toLowerCase().includes(query)
      || a.priority.toLowerCase().includes(query),
    )
  })

  const groupedAssets = computed(() => {
    const groups = {}
    for (const asset of filteredAssets.value) {
      const street = asset.location_hierarchy?.[0] || 'Unclassified'
      if (!groups[street]) {
        groups[street] = []
      }
      groups[street].push(asset)
    }
    // Auto-expand the first group on initial load
    const keys = Object.keys(groups)
    if (expandedGroups.value.size === 0 && keys.length > 0) {
      expandedGroups.value = new Set([keys[0]])
    }
    return groups
  })

  function toggleGroup (street) {
    if (expandedGroups.value.has(street)) {
      expandedGroups.value.delete(street)
    } else {
      expandedGroups.value.add(street)
    }
    expandedGroups.value = new Set(expandedGroups.value)
  }

  function isSelected (assetId) {
    return props.selectedAssetIds.includes(assetId)
  }

  function toggleAsset (assetId) {
    emit('update:selectedAssetIds', assetId)
  }

  function selectAll () {
    emit('select-all')
  }

  function clearAll () {
    emit('clear-all')
  }

  const selectedAssets = computed(() => {
    return props.assets.filter(a => props.selectedAssetIds.includes(a.id))
  })

  const selectedCount = computed(() => props.selectedAssetIds.length)

  const selectedLoadKw = computed(() => {
    return selectedAssets.value.reduce((sum, a) => sum + (Number(a.loadKw) || 0), 0)
  })

  const selectedByPriority = computed(() => {
    return selectedAssets.value.reduce((acc, a) => {
      acc[a.priority] = (acc[a.priority] || 0) + 1
      return acc
    }, {})
  })
</script>

<style scoped>
.uo-asset-tree {
  border: 1px solid rgba(255, 255, 255, 0.12);
  background: rgba(8, 12, 22, 0.66);
  backdrop-filter: blur(10px);
}

.uo-title {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  font-weight: 950;
  letter-spacing: -0.02em;
}

.sub {
  color: rgba(226, 232, 240, 0.72);
  font-weight: 650;
  font-size: 0.85rem;
}

.toolbar {
  display: flex;
  gap: 8px;
  margin-bottom: 12px;
}

.search-field {
  flex: 1;
}

.tree-container {
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 12px;
  background: rgba(4, 7, 14, 0.55);
  max-height: 420px;
  overflow-y: auto;
}

.hierarchy-tree {
  padding: 8px;
}

.tree-header {
  padding: 8px 12px;
  font-weight: 800;
  color: rgba(226, 232, 240, 0.8);
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
  margin-bottom: 8px;
}

.tree-node {
  margin-bottom: 4px;
}

.node-header {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  border-radius: 8px;
  cursor: pointer;
  transition: background 120ms ease;
}

.node-header:hover {
  background: rgba(255, 255, 255, 0.05);
}

.node-label {
  flex: 1;
  font-weight: 700;
  color: rgba(226, 232, 240, 0.9);
}

.node-count {
  background: rgba(255, 255, 255, 0.1);
  padding: 2px 8px;
  border-radius: 999px;
  font-size: 0.75rem;
  font-weight: 700;
  color: rgba(226, 232, 240, 0.7);
}

.node-children {
  padding-left: 20px;
  padding-top: 4px;
}

.asset-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  margin: 4px 0;
  border-radius: 8px;
  cursor: pointer;
  transition: all 120ms ease;
  border: 1px solid transparent;
}

.asset-item:hover {
  background: rgba(255, 255, 255, 0.05);
}

.asset-item.selected {
  background: rgba(30, 227, 255, 0.08);
  border-color: rgba(30, 227, 255, 0.3);
}

.asset-checkbox {
  flex-shrink: 0;
}

.asset-info {
  flex: 1;
  min-width: 0;
}

.asset-name {
  font-weight: 700;
  color: rgba(226, 232, 240, 0.9);
  font-size: 0.9rem;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.asset-meta {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 4px;
}

.priority-chip {
  font-weight: 700;
}

.priority-chip.Critical {
  background: rgba(255, 115, 89, 0.2) !important;
  color: rgba(255, 115, 89, 0.9) !important;
}

.priority-chip.Important {
  background: rgba(255, 210, 74, 0.2) !important;
  color: rgba(255, 210, 74, 0.9) !important;
}

.priority-chip.General {
  background: rgba(110, 231, 183, 0.2) !important;
  color: rgba(110, 231, 183, 0.9) !important;
}

.asset-type {
  font-size: 0.75rem;
  color: rgba(226, 232, 240, 0.6);
  font-weight: 600;
}

.asset-load {
  font-size: 0.8rem;
  font-weight: 700;
  color: rgba(255, 210, 74, 0.8);
  min-width: 60px;
  text-align: right;
}

.selection-summary {
  display: flex;
  gap: 16px;
  margin-top: 12px;
  padding: 12px;
  background: rgba(10, 18, 33, 0.45);
  border-radius: 12px;
  border: 1px solid rgba(255, 255, 255, 0.08);
}

.summary-item {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.summary-item .label {
  font-size: 0.75rem;
  color: rgba(226, 232, 240, 0.6);
  font-weight: 600;
}

.summary-item .value {
  font-size: 1.1rem;
  font-weight: 900;
  color: rgba(226, 232, 240, 0.9);
}

.summary-item .value.critical {
  color: rgba(255, 115, 89, 0.9);
}

.summary-item .value.important {
  color: rgba(255, 210, 74, 0.9);
}
</style>
