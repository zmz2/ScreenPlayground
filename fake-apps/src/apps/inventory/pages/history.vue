<template>
  <v-container class="py-6 inventory-history" data-testid="inventory-history-root">
    <section class="page-top mb-5">
      <div>
        <h1 class="text-h5 font-weight-bold mb-1">Inventory Changes</h1>
        <p class="text-body-2 text-medium-emphasis mb-0">Review recent inventory changes, undo recent mistakes if necessary.</p>
      </div>
      <div class="d-flex flex-wrap gap-2">
        <v-btn color="secondary" variant="text" @click="router.push('/apps/inventory')">Back to Home</v-btn>
        <v-btn color="secondary" variant="text" @click="router.push('/apps/inventory/operations')">Transfers & Counting</v-btn>
        <v-btn color="secondary" variant="text" @click="router.push('/apps/inventory/orders')">Restock Orders</v-btn>
      </div>
    </section>

    <v-alert v-if="store.validationMessage" class="mb-3" type="warning" variant="tonal">{{ store.validationMessage }}</v-alert>

    <v-row class="mb-4" dense>
      <v-col cols="12" md="4">
        <v-card class="pa-4 h-100" elevation="1">
          <div class="text-caption text-medium-emphasis">Recent Operations</div>
          <div class="text-h6 mt-1">{{ store.stockLogs.length }}</div>
        </v-card>
      </v-col>
      <v-col cols="12" md="4">
        <v-card class="pa-4 h-100" elevation="1">
          <div class="text-caption text-medium-emphasis">Undoable Stock Changes</div>
          <div class="text-h6 mt-1">{{ store.undoStockCount }}</div>
          <div class="text-caption mt-2">Records the number of reversions you have performed.</div>
        </v-card>
      </v-col>
      <v-col cols="12" md="4">
        <v-card class="pa-4 h-100" elevation="1">
          <div class="text-caption text-medium-emphasis">Transfer Count</div>
          <div class="text-h6 mt-1">{{ store.transferCount }}</div>
        </v-card>
      </v-col>
    </v-row>

    <v-card class="pa-4 mb-4 recovery-card" elevation="2">
      <div class="d-flex align-center justify-space-between flex-wrap gap-2">
        <div>
          <div class="text-subtitle-1 font-weight-bold">Correct Recent Mistakes</div>
          <div class="text-body-2 text-medium-emphasis mt-1">If you just entered inventory incorrectly, you can directly undo the last entry here.</div>
        </div>
        <v-btn color="primary" data-testid="inventory-history-undo" variant="tonal" @click="store.undoLastStockChange()">
          Undo Last
        </v-btn>
      </div>
    </v-card>

    <v-card class="pa-4" elevation="2">
      <div class="text-subtitle-1 font-weight-bold mb-3">Recent Activity</div>
      <v-alert v-if="store.stockLogs.length === 0" type="info" variant="tonal">No inventory activity yet.</v-alert>
      <v-timeline v-else density="compact" side="end">
        <v-timeline-item
          v-for="(log, index) in store.stockLogs.slice(0, 20)"
          :key="log.id"
          dot-color="primary"
          size="x-small"
        >
          <div class="text-body-2 font-weight-medium">
            {{ log.name }}：{{ log.before }} → {{ log.after }}
          </div>
          <div class="text-caption text-medium-emphasis">
            {{ formatReason(log.reason) }} · {{ formatDateTime(log.at) }} · #{{ index + 1 }}
          </div>
          <v-btn
            class="mt-1"
            color="secondary"
            size="x-small"
            variant="text"
            @click="openItem(log.itemId)"
          >
            Open Item
          </v-btn>
        </v-timeline-item>
      </v-timeline>
    </v-card>
  </v-container>
</template>

<script setup>
  import { onMounted } from 'vue'
  import { useRouter } from 'vue-router'
  import { useInventoryStore } from '@/apps/inventory/stores/inventory'

  const router = useRouter()
  const store = useInventoryStore()

  onMounted(() => {
    if (store.items.length === 0) {
      store.loadInventory()
    }
    store.navigateToHistory()
    store.viewStockLog()
  })

  function openItem (itemId) {
    if (!itemId) return
    store.markItemVisited(itemId)
    router.push(`/apps/inventory/item/${itemId}`)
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
      apply_safety_recommendation: 'Apply Safety Stock Recommendation',
      receive_po: 'Restock Order Received',
      stocktake: 'Stocktake Correction',
      undo_stock_change: 'Undo Stock Change',
    }
    return map[reason] || reason
  }
</script>

<style scoped>
.inventory-history {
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

.recovery-card {
  border: 1px solid rgba(3, 105, 161, 0.26);
  background: linear-gradient(140deg, rgba(3, 105, 161, 0.1), rgba(3, 105, 161, 0.02));
}

@media (max-width: 960px) {
  .page-top {
    flex-direction: column;
  }
}
</style>
