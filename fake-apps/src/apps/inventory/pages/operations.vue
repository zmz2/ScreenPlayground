<template>
  <v-container class="py-6 inventory-operations" data-testid="inventory-operations-root">
    <section class="page-top mb-5">
      <div>
        <h1 class="text-h5 font-weight-bold mb-1">First Verify Discrepancies, Then Decide How to Replace</h1>
        <p class="text-body-2 text-medium-emphasis mb-0">Handle account-reality discrepancies here first; if temporarily out of stock today, do a replacement.</p>
      </div>
      <div class="d-flex flex-wrap gap-2">
        <v-btn color="secondary" variant="text" @click="router.push('/apps/inventory')">Back to Home</v-btn>
        <v-btn color="secondary" variant="text" @click="router.push('/apps/inventory/orders')">Restock Orders</v-btn>
        <v-btn color="secondary" variant="text" @click="router.push('/apps/inventory/history')">Recent Records</v-btn>
      </div>
    </section>

    <v-alert v-if="store.validationMessage" class="mb-3" type="warning" variant="tonal">{{ store.validationMessage }}</v-alert>

    <section class="guide-grid mb-4">
      <v-card class="pa-4 h-100" elevation="1">
        <div class="text-caption text-medium-emphasis">Step 1: Stocktake Correction</div>
        <div class="text-subtitle-1 font-weight-bold mt-1">Verify if records match physical count</div>
        <div class="text-body-2 text-medium-emphasis mt-2">When quantity is recorded wrong, physical count doesn't match, or goods just received not yet posted, correct on the right first.</div>
      </v-card>
      <v-card class="pa-4 h-100" elevation="1">
        <div class="text-caption text-medium-emphasis">When Temporary Replenishment Is Needed</div>
        <div class="text-subtitle-1 font-weight-bold mt-1">Borrow from items with surplus to meet urgent needs</div>
        <div class="text-body-2 text-medium-emphasis mt-2">When an item runs short today, do a temporary replenishment first, then later create a restock order.</div>
      </v-card>
    </section>

    <v-row dense>
      <v-col cols="12" md="6">
        <v-card class="pa-4 h-100" elevation="2">
          <h2 class="text-subtitle-1 font-weight-bold mb-3">Temporary Transfer</h2>
          <p class="text-body-2 text-medium-emphasis mb-3">First identify which item has surplus stock, then transfer to the item in more urgent need.</p>
          <v-select
            v-model="transferForm.fromId"
            density="compact"
            item-title="name"
            item-value="id"
            :items="itemOptions"
            label="Borrow from which item"
          />
          <v-select
            v-model="transferForm.toId"
            density="compact"
            item-title="name"
            item-value="id"
            :items="itemOptions"
            label="Transfer to which item"
          />
          <v-text-field
            v-model.number="transferForm.qty"
            density="compact"
            label="How many to transfer"
            min="1"
            type="number"
          />
          <div class="d-flex gap-2 mt-2 flex-wrap">
            <v-btn color="primary" data-testid="inventory-transfer-submit" variant="tonal" @click="handleTransfer">Confirm Transfer</v-btn>
            <v-btn color="secondary" data-testid="inventory-simulate-shortage" variant="text" @click="store.simulateReplenishment(7)">View Next 7 Days</v-btn>
            <v-btn color="secondary" data-testid="inventory-simulate-14day" variant="text" @click="handleSim14Day">View Next 14 Days</v-btn>
          </div>
          <div class="text-caption text-medium-emphasis mt-2">
            {{ store.transferCount }} transfers done recently. {{ store.forecastShortageCount }} items expected to need attention in the next 7 days.
          </div>
        </v-card>
      </v-col>

      <v-col cols="12" md="6">
        <v-card class="pa-4 h-100" elevation="2">
          <h2 class="text-subtitle-1 font-weight-bold mb-3">Stocktake Correction</h2>
          <p class="text-body-2 text-medium-emphasis mb-3">After physical count, directly correct the quantity. Notes are for the next person handling.</p>
          <v-select
            v-model="stocktakeForm.itemId"
            density="compact"
            item-title="name"
            item-value="id"
            :items="itemOptions"
            label="Which item was just counted"
          />
          <v-text-field
            v-model.number="stocktakeForm.actual"
            density="compact"
            label="Actual counted quantity"
            min="0"
            type="number"
          />
          <v-text-field v-model="stocktakeNote" density="compact" label="Additional notes (optional)" />
          <div class="d-flex gap-2 mt-2 flex-wrap">
            <v-btn color="primary" data-testid="inventory-stocktake-submit" variant="tonal" @click="handleStocktake">Save Stocktake</v-btn>
            <v-btn color="secondary" data-testid="inventory-apply-safety" variant="text" @click="store.applySafetyRecommendation()">Replenish to Safety Level</v-btn>
            <v-btn color="secondary" data-testid="inventory-recalc-reorder" variant="text" @click="handleRecalcReorder">Recalc Reorder Points</v-btn>
            <v-btn color="secondary" data-testid="inventory-create-supplier" variant="text" @click="handleCreateSupplier">Create Supplier Profile</v-btn>
            <v-btn color="secondary" data-testid="inventory-view-supplier-score" variant="text" @click="handleViewSupplierScore">View Supplier Score</v-btn>
          </div>
          <div class="text-caption text-medium-emphasis mt-2">
            Cumulative stocktake variance: {{ store.stocktakeVariance }}, stocktake records: {{ store.stocktakeReviewCount }}.
          </div>
        </v-card>
      </v-col>
    </v-row>

    <v-card class="pa-4 mt-4" elevation="1">
      <div class="text-subtitle-1 font-weight-bold mb-2">Items suitable for priority verification</div>
      <v-table density="compact">
        <thead>
          <tr>
            <th>Product</th>
            <th>Stock / Safety</th>
            <th>Suggested Action</th>
            <th>Quick Actions</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="item in focusItems" :key="item.id">
            <td>{{ item.name }}</td>
            <td>{{ item.stock }} / {{ item.threshold }}</td>
            <td>{{ item.stock < item.threshold ? 'Restock or transfer' : 'Monitor' }}</td>
            <td>
              <v-btn color="secondary" size="x-small" variant="text" @click="openItem(item.id)">Details</v-btn>
              <v-btn color="primary" size="x-small" variant="text" @click="store.createPO(item.id, recommendQty(item))">Create Restock</v-btn>
            </td>
          </tr>
          <tr v-if="focusItems.length === 0">
            <td class="text-medium-emphasis" colspan="4">No items currently need processing.</td>
          </tr>
        </tbody>
      </v-table>
    </v-card>

    <v-snackbar v-model="snack.open" :color="snack.color" timeout="2200">
      {{ snack.text }}
    </v-snackbar>
  </v-container>
</template>

<script setup>
  import { computed, onMounted, reactive, ref } from 'vue'
  import { useRouter } from 'vue-router'
  import { useInventoryStore } from '@/apps/inventory/stores/inventory'

  const router = useRouter()
  const store = useInventoryStore()

  const snack = reactive({ open: false, text: '', color: 'success' })

  function showSnack (text, color = 'success') {
    snack.text = text
    snack.color = color
    snack.open = true
  }

  const transferForm = reactive({
    fromId: '',
    toId: '',
    qty: 1,
  })

  const stocktakeForm = reactive({
    itemId: '',
    actual: 0,
  })

  const stocktakeNote = ref('')

  onMounted(() => {
    if (store.items.length === 0) {
      store.loadInventory()
    }
    store.navigateToOperations()
  })

  const itemOptions = computed(() =>
    store.items.map(item => ({
      id: item.id,
      name: `${item.name} (stock: ${item.stock})`,
    })),
  )

  const focusItems = computed(() =>
    [...store.items]
      .sort((a, b) => (a.stock - a.threshold) - (b.stock - b.threshold))
      .slice(0, 8),
  )

  function recommendQty (item) {
    const shortage = Math.max(0, item.threshold - item.stock)
    return Math.max(shortage, Math.ceil((item.velocity || 1) * (item.leadTime || 1)))
  }

  function handleTransfer () {
    const ok = store.executeStockTransfer(transferForm.fromId, transferForm.toId, transferForm.qty)
    if (ok) {
      showSnack('Transfer successful, stock updated')
      transferForm.qty = 1
    } else {
      showSnack(store.validationMessage || 'Transfer failed, please check input', 'error')
    }
  }

  function handleStocktake () {
    if (!stocktakeForm.itemId) {
      showSnack('Please select an item to stocktake first', 'error')
      return
    }
    const ok = store.runStocktake(stocktakeForm.itemId, stocktakeForm.actual)
    if (ok) {
      store.createStocktakeReview(stocktakeForm.itemId, stocktakeNote.value)
      showSnack('Stocktake saved, variance corrected')
      stocktakeNote.value = ''
    } else {
      showSnack('Failed to save stocktake', 'error')
    }
  }

  function openItem (itemId) {
    store.markItemVisited(itemId)
    router.push(`/apps/inventory/item/${itemId}`)
  }

  function handleSim14Day () {
    store.simulateReplenishment(14)
    store.compareSimulationResults(14, 7)
    showSnack('14-day simulation complete')
  }

  function handleRecalcReorder () {
    const count = store.recalcReorderPointsForShortage(14)
    store.simulateReplenishment(7)
    store.compareSimulationResults(14, 7)
    showSnack(`Recalculated reorder points for ${count} items`)
  }

  function handleCreateSupplier () {
    const firstItem = store.items[0]
    if (firstItem) {
      store.createSupplierProfile(firstItem.supplier, firstItem.leadTime || 3)
      showSnack('Supplier profile created')
    }
  }

  function handleViewSupplierScore () {
    store.viewSupplierScore()
    showSnack(`Supplier score: ${store.supplierScore}`)
  }
</script>

<style scoped>
.inventory-operations {
  max-width: 1320px;
}

.guide-grid {
  display: grid;
  gap: 12px;
  grid-template-columns: repeat(2, minmax(0, 1fr));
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
  .guide-grid {
    grid-template-columns: 1fr;
  }

  .page-top {
    flex-direction: column;
  }
}
</style>
