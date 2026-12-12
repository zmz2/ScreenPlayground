<template>
  <v-container class="py-6 inventory-item-detail" data-testid="inventory-item-detail-root">
    <section class="page-top mb-5">
      <div>
        <h1 class="text-h5 font-weight-bold mb-1">Item Details</h1>
        <p class="text-body-2 text-medium-emphasis mb-0">Confirm if this item needs restock, transfer, or stocktake.</p>
      </div>
      <div class="d-flex flex-wrap gap-2">
        <v-btn color="secondary" variant="text" @click="router.push('/apps/inventory')">Back to Home</v-btn>
        <v-btn color="secondary" variant="text" @click="router.push('/apps/inventory/operations')">Transfers & Stocktake</v-btn>
        <v-btn color="secondary" variant="text" @click="router.push('/apps/inventory/history')">Stock Changes</v-btn>
      </div>
    </section>

    <v-alert v-if="store.validationMessage" class="mb-3" type="warning" variant="tonal">{{ store.validationMessage }}</v-alert>
    <v-alert v-if="!item" type="info" variant="tonal">Item does not exist, it may have been deleted.</v-alert>

    <template v-if="item">
      <v-row class="mb-4" dense>
        <v-col cols="12" md="7">
          <v-card class="pa-4 h-100" elevation="2">
            <div class="d-flex align-center justify-space-between flex-wrap gap-2">
              <div>
                <div class="text-subtitle-1 font-weight-bold">{{ item.name }}</div>
                <div class="text-caption text-medium-emphasis">{{ item.category }} · {{ item.supplier }}</div>
              </div>
              <v-chip :color="item.stock < item.threshold ? 'error' : 'success'" variant="tonal">
                {{ item.stock < item.threshold ? 'Low Stock' : 'Stock Normal' }}
              </v-chip>
            </div>
            <v-divider class="my-3" />
            <v-row dense>
              <v-col cols="6" md="3">
                <div class="text-caption text-medium-emphasis">Current Stock</div>
                <div class="text-h6">{{ item.stock }}</div>
              </v-col>
              <v-col cols="6" md="3">
                <div class="text-caption text-medium-emphasis">Safety Level</div>
                <div class="text-h6">{{ item.threshold }}</div>
              </v-col>
              <v-col cols="6" md="3">
                <div class="text-caption text-medium-emphasis">Daily Usage</div>
                <div class="text-h6">{{ item.velocity || 1 }}</div>
              </v-col>
              <v-col cols="6" md="3">
                <div class="text-caption text-medium-emphasis">Lead Time</div>
                <div class="text-h6">{{ item.leadTime || 1 }} days</div>
              </v-col>
            </v-row>
            <div class="d-flex flex-wrap gap-2 mt-4">
              <v-btn color="secondary" size="small" variant="text" @click="store.adjustStock(item.id, -1)">-1</v-btn>
              <v-btn color="secondary" size="small" variant="text" @click="store.adjustStock(item.id, 1)">+1</v-btn>
              <v-btn color="primary" data-testid="inventory-item-restock" size="small" variant="tonal" @click="restockToThreshold">Restock to Safety</v-btn>
              <v-btn
                color="primary"
                data-testid="inventory-item-create-po"
                size="small"
                variant="text"
                @click="createPo"
              >
                Create Restock Order
              </v-btn>
            </div>
          </v-card>
        </v-col>

        <v-col cols="12" md="5">
          <v-card class="pa-4 h-100" elevation="2">
            <h2 class="text-subtitle-1 font-weight-bold mb-3">Parameter Adjustment</h2>
            <v-text-field
              v-model.number="thresholdValue"
              density="compact"
              label="Safety Level"
              min="1"
              type="number"
            />
            <v-text-field
              v-model.number="velocityValue"
              density="compact"
              label="Daily Usage"
              min="1"
              type="number"
            />
            <v-text-field
              v-model.number="leadTimeValue"
              density="compact"
              label="Lead Time (days)"
              min="1"
              type="number"
            />
            <v-text-field v-model="supplierValue" density="compact" label="Supplier" />
            <div class="d-flex gap-2 mt-2">
              <v-btn color="primary" size="small" variant="tonal" @click="saveTuning">Save Parameters</v-btn>
              <v-btn color="secondary" data-testid="inventory-item-recalc" size="small" variant="text" @click="store.recalcReorderPoint(item.id)">Recalculate Safety Level</v-btn>
            </div>
          </v-card>
        </v-col>
      </v-row>

      <v-card class="pa-4 mb-4" elevation="1">
        <h2 class="text-subtitle-1 font-weight-bold mb-3">Quick Stocktake</h2>
        <v-row dense>
          <v-col cols="12" md="3">
            <v-text-field
              v-model.number="stocktakeActual"
              density="compact"
              label="Actual Count"
              min="0"
              type="number"
            />
          </v-col>
          <v-col cols="12" md="6">
            <v-text-field v-model="stocktakeNote" density="compact" label="Notes (optional)" />
          </v-col>
          <v-col class="d-flex align-center" cols="12" md="3">
            <v-btn color="primary" data-testid="inventory-item-stocktake" variant="tonal" @click="runStocktake">Save Stocktake</v-btn>
          </v-col>
        </v-row>
      </v-card>

      <v-card class="pa-4" elevation="1">
        <h2 class="text-subtitle-1 font-weight-bold mb-3">Recent Activity for This Item</h2>
        <v-alert v-if="itemLogs.length === 0" type="info" variant="tonal">No change records for this item yet.</v-alert>
        <v-list v-else density="compact">
          <v-list-item v-for="log in itemLogs" :key="log.id">
            <template #title>{{ log.before }} → {{ log.after }}</template>
            <template #subtitle>{{ formatReason(log.reason) }} · {{ formatDateTime(log.at) }}</template>
          </v-list-item>
        </v-list>
      </v-card>
    </template>
  </v-container>
</template>

<script setup>
  import { computed, onMounted, ref, watch } from 'vue'
  import { useRoute, useRouter } from 'vue-router'
  import { useInventoryStore } from '@/apps/inventory/stores/inventory'

  const route = useRoute()
  const router = useRouter()
  const store = useInventoryStore()

  const itemId = computed(() => String(route.params.id || ''))
  const item = computed(() => store.items.find(entry => entry.id === itemId.value) || null)

  const thresholdValue = ref(1)
  const velocityValue = ref(1)
  const leadTimeValue = ref(1)
  const supplierValue = ref('')

  const stocktakeActual = ref(0)
  const stocktakeNote = ref('')

  const itemLogs = computed(() =>
    store.stockLogs.filter(log => log.itemId === itemId.value).slice(0, 10),
  )

  onMounted(() => {
    if (store.items.length === 0) {
      store.loadInventory()
    }
  })

  watch(item, current => {
    if (!current) return
    store.markItemVisited(current.id)
    thresholdValue.value = current.threshold
    velocityValue.value = current.velocity || 1
    leadTimeValue.value = current.leadTime || 1
    supplierValue.value = current.supplier || ''
    stocktakeActual.value = current.stock
  }, { immediate: true })

  function recommendQty (currentItem) {
    const shortage = Math.max(0, currentItem.threshold - currentItem.stock)
    return Math.max(shortage, Math.ceil((currentItem.velocity || 1) * (currentItem.leadTime || 1)))
  }

  function restockToThreshold () {
    if (!item.value) return
    store.restockToThreshold(item.value.id)
  }

  function createPo () {
    if (!item.value) return
    store.createPO(item.value.id, recommendQty(item.value))
  }

  function saveTuning () {
    if (!item.value) return
    store.setThreshold(item.value.id, thresholdValue.value)
    store.setVelocity(item.value.id, velocityValue.value)
    store.setLeadTime(item.value.id, leadTimeValue.value)
    store.setSupplier(item.value.id, supplierValue.value)
  }

  function runStocktake () {
    if (!item.value) return
    const ok = store.runStocktake(item.value.id, stocktakeActual.value)
    if (!ok) return
    store.createStocktakeReview(item.value.id, stocktakeNote.value)
    stocktakeNote.value = ''
  }

  function formatDateTime (ts) {
    const d = new Date(ts)
    return `${d.getMonth() + 1}/${d.getDate()} ${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')}`
  }

  function formatReason (reason = '') {
    if (reason.startsWith('transfer_out')) return 'Transfer Out'
    if (reason.startsWith('transfer_in')) return 'Transfer In'
    const map = {
      manual_adjust: 'Manual Adjustment',
      bundle_restock: 'Batch Restock',
      apply_safety_recommendation: 'Apply Safety Recommendation',
      receive_po: 'Restock Order Received',
      stocktake: 'Stocktake Correction',
      undo_stock_change: 'Undo Stock Change',
    }
    return map[reason] || reason
  }
</script>

<style scoped>
.inventory-item-detail {
  max-width: 1320px;
}

.page-top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  padding-bottom: 14px;
  border-bottom: 1px solid rgba(148, 163, 184, 0.35);
}

@media (max-width: 960px) {
  .page-top {
    flex-direction: column;
  }
}
</style>
